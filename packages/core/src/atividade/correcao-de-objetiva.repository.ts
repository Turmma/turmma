import { and, asc, desc, eq, inArray, isNotNull, lt, lte, ne, sql } from 'drizzle-orm'
import { InvariantException, type DiagnosticoGravado, type MotivoDeDestaque, type OrigemDaCorrecao } from '@educa/shared'
import { requireEscolaId } from '../context/context-escola.js'
import { requireAnoEmCurso } from '../context/ano-em-curso.js'
import type { Database, DatabaseTransaction } from '../db/database.js'
import { artefato } from '../db/schema/artefato.js'
import { atividadeAplicada } from '../db/schema/atividade-aplicada.js'
import { correcao } from '../db/schema/correcao.js'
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

  /** Se a aplicação já tem lote que não foi rejeitado (pendente ou aprovado): é o que faz o segundo encerramento não corrigir de novo. */
  async hasLoteVigente(atividadeAplicadaId: string): Promise<boolean> {
    const [linha] = await this.banco
      .select({ id: entrega.id })
      .from(entrega)
      .where(and(this.#escopoDoLote(), eq(entrega.atividadeAplicadaId, atividadeAplicadaId), ne(entrega.estado, 'rejeitada')))
      .limit(1)
    return linha !== undefined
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
   * As correções dos alunos em lotes **aprovados** (antes de `antes`, se dito), na mesma disciplina, no ano em curso: até
   * `MAXIMO_DE_LOTES_NO_HISTORICO` por aluno, das mais novas para as mais antigas. Correção de lote pendente ou
   * rejeitado não entra: não é resultado que valha. Lê pelo índice `(escola_id, aluno_id, id)`.
   */
  async historicoAprovado(alunoIds: readonly string[], disciplinaId: string, antes?: Date): Promise<CorrecaoDoHistorico[]> {
    if (alunoIds.length === 0) return []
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
          eq(entrega.estado, 'aprovada'),
          antes === undefined ? undefined : lt(entrega.decididaEm, antes),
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
   * O lote e as correções dele, juntos: a entrega nasce `pendente`, da função `correcao_de_objetiva`, na turma da
   * aplicação. O índice único parcial (um lote não rejeitado por aplicação) é a segunda barreira contra o segundo lote.
   */
  async createLote(aplicacao: { readonly id: string; readonly turmaId: string }, correcoes: readonly NovaCorrecao[]): Promise<string> {
    const escolaId = requireEscolaId()
    const anoLetivoId = requireAnoEmCurso()
    const [criada] = await this.banco
      .insert(entrega)
      .values({ escolaId, anoLetivoId, turmaId: aplicacao.turmaId, funcao: 'correcao_de_objetiva', tipo: 'lote_de_correcao', atividadeAplicadaId: aplicacao.id })
      .returning({ id: entrega.id })
    if (criada === undefined) throw new InvariantException('lote não criado')
    await this.banco.insert(correcao).values(correcoes.map((nova) => ({ escolaId, anoLetivoId, entregaId: criada.id, atividadeAplicadaId: aplicacao.id, ...nova })))
    return criada.id
  }
}
