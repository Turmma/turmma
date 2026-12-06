import { and, asc, desc, eq, gt, inArray, isNotNull, isNull, lt, lte, ne, notExists, sql } from 'drizzle-orm'
import { alias } from 'drizzle-orm/pg-core'
import { InvariantException, type DiagnosticoGravado, type MotivoDeDestaque, type OrigemDaCorrecao } from '@educa/shared'
import { requireEscolaId } from '../context/context-escola.js'
import { requireAnoEmCurso } from '../context/ano-em-curso.js'
import type { Database, DatabaseTransaction } from '../db/database.js'
import { artefato } from '../db/schema/artefato.js'
import { atividadeAplicada } from '../db/schema/atividade-aplicada.js'
import { correcao } from '../db/schema/correcao.js'
import { correcaoDiscursiva } from '../db/schema/discursiva.js'
import { entrega } from '../db/schema/entrega.js'
import { respostaAtividade } from '../db/schema/resposta-atividade.js'
import { tentativaAtividade } from '../db/schema/tentativa-atividade.js'
import { ANULADA, MAXIMO_DE_LOTES_NO_HISTORICO, type RespostaDaQuestao, type RespostasDaTentativa } from './correcao-de-objetiva.js'

export interface NovaCorrecao {
  readonly alunoId: string
  readonly acertos: number
  readonly total: number
  readonly emBranco: number
  readonly porHabilidade: DiagnosticoGravado
  readonly destaques: MotivoDeDestaque[]
}

/** A correção de um aluno num lote aprovado: o histórico que explica o `fora_do_historico`. */
export interface CorrecaoDoHistorico {
  readonly alunoId: string
  readonly titulo: string
  readonly acertos: number
  readonly total: number
}

/** O lote vigente da aplicação, com o gabarito em que foi corrigido (`null` é o do artefato: o lote de antes da F6d) e o instante em que nasceu, que é o corte do histórico dele. */
export interface LoteVigente {
  readonly id: string
  readonly gabarito: number[] | null
  readonly criadaEm: Date
}

/** O que o lote guarda além das correções: o gabarito com que foi corrigido (todo lote novo o grava) e, no recorrigido, o aprovado que ele substitui. */
export interface ExtrasDoLote {
  readonly gabarito: readonly number[]
  readonly substituiId?: string
}

/** O corte do histórico: o lote só vê o que estava aprovado **antes** de `antes` (o instante em que ele nasceu), e nunca a própria aplicação. */
export interface CorteDoHistorico {
  readonly antes: Date
  readonly excetoAplicacaoId: string
}

/**
 * As quatro consultas da correção de objetiva que o encerramento e a leitura do lote usam (avaliacao-e-correcao, 6.0; Tech Spec §5.6, "Onde mora o miolo"): se a aplicação já tem lote, as
 * respostas de cada tentativa, o histórico aprovado e a criação do lote com as correções. Moraram em `apps/api` (`CorrecaoRepository`) até a rotina que encerra a prova vencida, que roda no
 * worker e não importa `apps/api`, precisar delas. **Escola e ano são os do contexto, em toda consulta** (regra 10, item 3), e nenhuma confere a professora: quem chama já achou a aplicação no
 * alcance dela (o `encerrar`) ou é a rotina do sistema, que corre sem pessoa. Nenhuma coluna daqui guarda nota, conceito nem texto sobre o aluno (D46, D55, D57).
 */
export class CorrecaoDeObjetivaRepository {
  constructor(private readonly banco: Database | DatabaseTransaction) {}

  #escopoDoLote() {
    return and(eq(entrega.escolaId, requireEscolaId()), eq(entrega.anoLetivoId, requireAnoEmCurso()), eq(entrega.tipo, 'lote_de_correcao'))
  }

  /**
   * Os lotes **vigentes** da aplicação: o pendente (o que espera a aprovação) e o aprovado (o que vale), que podem coexistir quando o pendente é o recorrigido. O rejeitado e o substituído não são vigentes.
   * **Trava na ordem da Tech Spec (seção 5.2: o pendente, depois o aprovado)**: o pendente em `for update`, de modo que a aprovação ou a rejeição em curso faça esta leitura esperar e depois reler o estado (o
   * lote que acabou de ser aprovado ou rejeitado deixa de ser o pendente); o aprovado em `for share`, que a FK do recorrigido já pediria. Só se chama com a aplicação travada.
   */
  async lotesVigentes(atividadeAplicadaId: string): Promise<{ readonly pendente?: LoteVigente; readonly aprovado?: LoteVigente }> {
    const colunas = { id: entrega.id, gabarito: entrega.gabarito, criadaEm: entrega.criadaEm }
    const [pendente] = await this.banco
      .select(colunas)
      .from(entrega)
      .where(and(this.#escopoDoLote(), eq(entrega.atividadeAplicadaId, atividadeAplicadaId), eq(entrega.estado, 'pendente')))
      .limit(1)
      .for('update')
    const [aprovado] = await this.banco
      .select(colunas)
      .from(entrega)
      .where(and(this.#escopoDoLote(), eq(entrega.atividadeAplicadaId, atividadeAplicadaId), eq(entrega.estado, 'aprovada')))
      .limit(1)
      .for('share')
    return { ...(pendente === undefined ? {} : { pendente }), ...(aprovado === undefined ? {} : { aprovado }) }
  }

  /** O instante da transação no relógio do banco: o mesmo que a `criada_em` do lote que nasce nela. É o corte do histórico do lote novo. */
  async agora(): Promise<Date> {
    // O relógio não tem escopo, mas só se lê com escola no contexto, como toda consulta deste repository (regra 10, item 3).
    requireEscolaId()
    const [linha] = await this.banco.select({ agora: sql<Date>`now()`.mapWith(entrega.criadaEm) }).from(sql`(select 1) as relogio`)
    if (linha === undefined) throw new InvariantException('relógio do banco sem resposta')
    return linha.agora
  }

  /**
   * As respostas de cada tentativa da aplicação, pelo aluno (ou só as de um aluno). A tentativa sem resposta entra, com o
   * mapa vazio: é a prova em branco. Uma consulta depois da outra: dentro de transação, a conexão é uma só.
   */
  async respostasPorAluno(atividadeAplicadaId: string, alunoId?: string): Promise<Map<string, RespostasDaTentativa>> {
    const escolaId = requireEscolaId()
    const anoLetivoId = requireAnoEmCurso()
    const tentativas = await this.banco
      .select({ alunoId: tentativaAtividade.alunoId })
      .from(tentativaAtividade)
      .where(and(eq(tentativaAtividade.escolaId, escolaId), eq(tentativaAtividade.anoLetivoId, anoLetivoId), eq(tentativaAtividade.atividadeAplicadaId, atividadeAplicadaId), alunoId === undefined ? undefined : eq(tentativaAtividade.alunoId, alunoId)))
      .orderBy(asc(tentativaAtividade.alunoId))
    const respostas = await this.banco
      .select({ alunoId: respostaAtividade.alunoId, questao: respostaAtividade.questao, alternativa: respostaAtividade.alternativa, anulada: respostaAtividade.anulada })
      .from(respostaAtividade)
      .where(and(eq(respostaAtividade.escolaId, escolaId), eq(respostaAtividade.anoLetivoId, anoLetivoId), eq(respostaAtividade.atividadeAplicadaId, atividadeAplicadaId), alunoId === undefined ? undefined : eq(respostaAtividade.alunoId, alunoId)))
    const porAluno = new Map<string, Map<number, RespostaDaQuestao>>(tentativas.map((tentativa) => [tentativa.alunoId, new Map<number, RespostaDaQuestao>()]))
    for (const resposta of respostas) {
      // A linha anulada da prova no papel (prova-no-papel, 7.0) é resposta, e errada: não é a questão sem linha.
      if (resposta.anulada) porAluno.get(resposta.alunoId)?.set(resposta.questao, ANULADA)
      // A linha sem alternativa e sem anulada é o branco lido ou lançado (prova-no-papel, 1.0): não marca nada, como a questão sem linha.
      else if (resposta.alternativa !== null) porAluno.get(resposta.alunoId)?.set(resposta.questao, resposta.alternativa)
    }
    return porAluno
  }

  /**
   * Como as respostas de cada aluno da aplicação **entraram** na prova no papel (RF16): a folha lida (`leitura`, com as questões que o professor conferiu na tela, na numeração original) ou o lançamento à mão (`manual`). Só os alunos com resposta de
   * origem (a online não tem) aparecem. Uma consulta, no escopo do contexto; só lê, e nada daqui soma por aluno entre provas nem por professor (AIA, N23): é a origem de **uma** aplicação, para o lote dela. O escopo de escola e de ano é o do contexto; **a aplicação ser da turma e da disciplina de quem pede não é daqui**: quem chama já a achou no alcance (o `lote` e o `lockLote` da correção), como as duas chamadas de hoje.
   */
  async origemPorAluno(atividadeAplicadaId: string, alunoId?: string): Promise<Map<string, OrigemDaCorrecao>> {
    const linhas = await this.banco
      .select({ alunoId: respostaAtividade.alunoId, questao: respostaAtividade.questao, origem: respostaAtividade.origem })
      .from(respostaAtividade)
      .where(
        and(
          eq(respostaAtividade.escolaId, requireEscolaId()),
          eq(respostaAtividade.anoLetivoId, requireAnoEmCurso()),
          eq(respostaAtividade.atividadeAplicadaId, atividadeAplicadaId),
          isNotNull(respostaAtividade.origem),
          alunoId === undefined ? undefined : eq(respostaAtividade.alunoId, alunoId),
        ),
      )
      .orderBy(asc(respostaAtividade.alunoId), asc(respostaAtividade.questao))
    const porAluno = new Map<string, { leitura: boolean; conferidas: number[]; manual: boolean }>()
    for (const { alunoId: aluno, questao, origem } of linhas) {
      const origemDoAluno = porAluno.get(aluno) ?? { leitura: false, conferidas: [], manual: false }
      if (origem === 'manual') origemDoAluno.manual = true
      else origemDoAluno.leitura = true
      if (origem === 'conferida') origemDoAluno.conferidas.push(questao)
      porAluno.set(aluno, origemDoAluno)
    }
    return porAluno
  }

  /**
   * As correções dos alunos em lotes **aprovados** na mesma disciplina, no ano em curso, **como estavam em `corte.antes`**: até `MAXIMO_DE_LOTES_NO_HISTORICO` por aluno, das mais novas para as mais antigas.
   * É um corte só, o mesmo no cálculo e na abertura do destaque (Tech Spec, seção 5.2): o lote aprovado naquele instante é o `aprovada` ou o `substituida` **decidido antes** do corte, menos o substituído
   * cujo substituto foi aprovado antes dele (o substituto só rejeitado não tira nada). A aplicação do próprio lote fica fora (`excetoAplicacaoId`): o recorrigido não se compara com a aplicação que ele
   * mesmo substitui, nem com a sua versão anterior. Correção de lote pendente ou rejeitado não entra: não é resultado que valha. Lê pelo índice `(escola_id, aluno_id, id)`.
   */
  async historicoAprovado(alunoIds: readonly string[], disciplinaId: string, corte: CorteDoHistorico): Promise<CorrecaoDoHistorico[]> {
    if (alunoIds.length === 0) return []
    return this.consultaDoHistorico(alunoIds, disciplinaId, corte)
  }

  /** A consulta do histórico, sem rodá-la: é o que o `EXPLAIN` do teste de integração lê (`.toSQL()`), como a `consultaDaLista`. */
  consultaDoHistorico(alunoIds: readonly string[], disciplinaId: string, corte: CorteDoHistorico) {
    const substituto = alias(entrega, 'substituto')
    const ordenadas = this.banco
      .select({
        alunoId: correcao.alunoId,
        titulo: artefato.titulo,
        acertos: correcao.acertos,
        total: correcao.total,
        correcaoId: correcao.id,
        posicao: sql<number>`row_number() over (partition by ${correcao.alunoId} order by ${correcao.id} desc)`.as('posicao'),
      })
      .from(correcao)
      .innerJoin(entrega, and(eq(entrega.escolaId, correcao.escolaId), eq(entrega.id, correcao.entregaId)))
      .innerJoin(atividadeAplicada, and(eq(atividadeAplicada.escolaId, correcao.escolaId), eq(atividadeAplicada.anoLetivoId, correcao.anoLetivoId), eq(atividadeAplicada.id, correcao.atividadeAplicadaId)))
      .innerJoin(artefato, and(eq(artefato.escolaId, atividadeAplicada.escolaId), eq(artefato.anoLetivoId, atividadeAplicada.anoLetivoId), eq(artefato.id, atividadeAplicada.artefatoId)))
      .where(
        and(
          eq(correcao.escolaId, requireEscolaId()),
          eq(correcao.anoLetivoId, requireAnoEmCurso()),
          inArray(correcao.alunoId, [...alunoIds]),
          inArray(entrega.estado, ['aprovada', 'substituida']),
          // O lote de `total = 0` (só discursivas) não é um resultado da função: fora da conta e da lista, e sem gastar uma das `MAXIMO_DE_LOTES_NO_HISTORICO` vagas (discursiva-e-redacao, 10.0; Tech Spec §7b(d)).
          gt(correcao.total, 0),
          lt(entrega.decididaEm, corte.antes),
          ne(correcao.atividadeAplicadaId, corte.excetoAplicacaoId),
          notExists(
            this.banco
              .select({ um: sql`1` })
              .from(substituto)
              .where(
                and(
                  eq(substituto.escolaId, entrega.escolaId),
                  eq(substituto.turmaId, entrega.turmaId),
                  eq(substituto.atividadeAplicadaId, entrega.atividadeAplicadaId),
                  eq(substituto.substituiId, entrega.id),
                  inArray(substituto.estado, ['aprovada', 'substituida']),
                  lt(substituto.decididaEm, corte.antes),
                ),
              ),
          ),
          eq(artefato.disciplinaId, disciplinaId),
        ),
      )
      .as('ordenadas')
    return this.banco
      .select({ alunoId: ordenadas.alunoId, titulo: ordenadas.titulo, acertos: ordenadas.acertos, total: ordenadas.total })
      .from(ordenadas)
      .where(lte(ordenadas.posicao, MAXIMO_DE_LOTES_NO_HISTORICO))
      .orderBy(asc(ordenadas.alunoId), desc(ordenadas.correcaoId))
  }

  /**
   * O lote e as correções dele, juntos: a entrega nasce `pendente`, da função `correcao_de_objetiva`, na turma da aplicação, **com o gabarito em que foi corrigido** (todo lote novo o grava) e, no
   * recorrigido, o aprovado que ele substitui. Os índices únicos parciais (um pendente e um aprovado por aplicação) são a segunda barreira contra o segundo lote.
   */
  async createLote(aplicacao: { readonly id: string; readonly turmaId: string }, correcoes: readonly NovaCorrecao[], extras: ExtrasDoLote): Promise<string> {
    const escolaId = requireEscolaId()
    const anoLetivoId = requireAnoEmCurso()
    const [criada] = await this.banco
      .insert(entrega)
      .values({ escolaId, anoLetivoId, turmaId: aplicacao.turmaId, funcao: 'correcao_de_objetiva', tipo: 'lote_de_correcao', atividadeAplicadaId: aplicacao.id, gabarito: [...extras.gabarito], substituiId: extras.substituiId ?? null })
      .returning({ id: entrega.id })
    if (criada === undefined) throw new InvariantException('lote não criado')
    await this.banco.insert(correcao).values(correcoes.map((nova) => ({ escolaId, anoLetivoId, entregaId: criada.id, atividadeAplicadaId: aplicacao.id, ...nova })))
    return criada.id
  }

  /**
   * Recalcula **no lugar** o lote pendente que ficou fora do gabarito efetivo: grava o gabarito novo e troca a conta de cada aluno (acertos, branco, habilidades, destaques). **As aberturas de destaque se
   * perdem** (a professora abriu a correção antiga, não esta) e o `substitui_id` fica como está. O lote é o pendente achado e travado por `lotesVigentes`: o `where` repete o estado, para que um lote que
   * deixou de ser pendente nunca seja mexido.
   *
   * **A premissa:** só regrava o aluno que já tem linha de correção no lote. Isso vale porque as respostas não mudam depois de encerrar (online, papel e segunda chamada em lote próprio): o conjunto de
   * alunos de `correcoes` é o mesmo das linhas que o lote já tem. Se um dia as respostas puderem mudar depois do encerramento, esta função precisa conferir a contagem.
   */
  async recalcularLote(entregaId: string, aplicacaoId: string, gabarito: readonly number[], correcoes: readonly NovaCorrecao[]): Promise<void> {
    const escolaId = requireEscolaId()
    const anoLetivoId = requireAnoEmCurso()
    const recalculados = await this.banco
      .update(entrega)
      .set({ gabarito: [...gabarito] })
      .where(and(this.#escopoDoLote(), eq(entrega.id, entregaId), eq(entrega.atividadeAplicadaId, aplicacaoId), eq(entrega.estado, 'pendente')))
      .returning({ id: entrega.id })
    if (recalculados.length === 0) throw new InvariantException('lote pendente não recalculado')
    for (const { alunoId, ...nova } of correcoes) {
      await this.banco
        .update(correcao)
        .set({ ...nova, destaqueAbertoEm: null, destaqueAbertoPor: null, corrigidaEm: sql`now()` })
        .where(and(eq(correcao.escolaId, escolaId), eq(correcao.anoLetivoId, anoLetivoId), eq(correcao.entregaId, entregaId), eq(correcao.alunoId, alunoId)))
    }
  }

  /**
   * Apaga as versões **pendentes** da correção das discursivas da aplicação e devolve quais eram, só o aluno, o número e a versão (nunca nível nem devolutiva): é o descarte do lote substituto rejeitado (discursiva-e-redacao, 9.0; Tech Spec §5.6).
   * A versão aprovada não sai: o `aprovada_em is null` a deixa, e o gatilho `correcao_discursiva_aprovada_imutavel` a recusaria. Mora aqui, e não em um repository da discursiva, porque é o repository do `core` que escreve o lote de correção (`createLote`, `lotesVigentes`) e o descarte é uma etapa da vida do lote; quem procura onde se apaga `correcao_discursiva` encontra o nome por `deleteDiscursivasPendentes` (a mudança de lugar espera uma tarefa que mexa nas leituras de `correcao_discursiva` no `core`, e está no `TODO.md`). Só se chama com a aplicação e o lote travados (`descartarDiscursivasPendentes`): apagar antes de travar o lote
   * é o `40P01` contra a aprovação. Escola e ano são os do contexto.
   */
  async deleteDiscursivasPendentes(atividadeAplicadaId: string): Promise<{ readonly alunoId: string; readonly numero: number; readonly versao: number }[]> {
    return this.banco
      .delete(correcaoDiscursiva)
      .where(
        and(
          eq(correcaoDiscursiva.escolaId, requireEscolaId()),
          eq(correcaoDiscursiva.anoLetivoId, requireAnoEmCurso()),
          eq(correcaoDiscursiva.atividadeAplicadaId, atividadeAplicadaId),
          isNull(correcaoDiscursiva.aprovadaEm),
        ),
      )
      .returning({ alunoId: correcaoDiscursiva.alunoId, numero: correcaoDiscursiva.numero, versao: correcaoDiscursiva.versao })
  }
}
