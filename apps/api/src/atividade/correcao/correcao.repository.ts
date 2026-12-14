import {
  artefato,
  atividadeAplicada,
  correcao,
  correcaoDiscursiva,
  discursivaEscrita,
  entrega,
  idDoLoteDaTela,
  requireAnoEmCurso,
  requireEscolaId,
  requestSessao,
  respostaDiscursiva,
  tentativaAtividade,
  usuario,
  validacaoDoLote,
  type Database,
  type DatabaseTransaction,
  type ModoDaAplicacao,
} from '@educa/core'
import type { DestaquesAbertos, CorrecaoDoLoteResponse, DiagnosticoGravado, EstadoDeEntrega, LoteApresentado, MotivoDeDestaque } from '@educa/shared'
import { and, asc, eq, inArray, isNull, notExists, sql, type SQL } from 'drizzle-orm'
import { InvariantException } from '@educa/shared'
import { comVinculoConfirmadoDoProfessor, disciplinaDaEntrega } from '../../assistente/turma-do-professor.repository.js'
import { alunosDaTurma } from '../atividade-aplicada/atividade-aplicada.repository.js'
import { semLancamento, type RespostaSemLancamento } from './lote.js'

/** Quantas respostas esperam o professor, pelo número da discursiva. */
type DiscursivasPendentes = NonNullable<CorrecaoDoLoteResponse['discursivasPendentes']>

const countPorNumero = (pendentes: readonly RespostaSemLancamento[]): Map<number, number> => pendentes.reduce((contagens, { numero }) => contagens.set(numero, (contagens.get(numero) ?? 0) + 1), new Map<number, number>())

/** Quantas respostas esperam lançamento em cada lote **no papel**, pelo id da aplicação. Cada lista é percorrida uma vez, e não uma por lote. */
function faltamNoPapel(
  lotes: readonly LoteNoPapel[],
  doLote: readonly { readonly entregaId: string; readonly alunoId: string }[],
  versoes: readonly { readonly atividadeAplicadaId: string; readonly alunoId: string; readonly numero: number }[],
): [atividadeAplicadaId: string, quantas: number][] {
  const alunosPorEntrega = new Map<string, string[]>(lotes.map(({ entregaId }) => [entregaId, []]))
  for (const { entregaId, alunoId } of doLote) alunosPorEntrega.get(entregaId)?.push(alunoId)
  const lancadasPorAplicacao = new Map<string, { alunoId: string; numero: number }[]>(lotes.map(({ atividadeAplicadaId }) => [atividadeAplicadaId, []]))
  for (const versao of versoes) lancadasPorAplicacao.get(versao.atividadeAplicadaId)?.push(versao)
  return lotes.map(({ entregaId, atividadeAplicadaId, numeros }) => [atividadeAplicadaId, semLancamento(alunosPorEntrega.get(entregaId) ?? [], numeros, lancadasPorAplicacao.get(atividadeAplicadaId) ?? []).length])
}

/** O lote de correção de uma atividade aplicada, com o que a professora precisa para ler, abrir destaque e aprovar. */
export interface LoteLido {
  readonly entregaId: string
  readonly estado: EstadoDeEntrega
  readonly criadaEm: Date
  readonly decididaEm: Date | null
  readonly decididaPor: string | null
  readonly nomeDeQuemDecidiu: string | null
  readonly justificativa: string | null
  readonly atividadeAplicadaId: string
  readonly turmaId: string
  readonly disciplinaId: string
  readonly titulo: string
  readonly conteudo: unknown
  /** O gabarito com que o lote foi corrigido; nulo no lote de antes da F6d, que leu o do artefato (`gabaritoDoLote`, do `core`). */
  readonly gabarito: number[] | null
  /** O lote aprovado que este substitui (`substitui_id`): só o recorrigido o tem. Nulo no lote que nasceu sem aprovado antes. */
  readonly substituiId: string | null
  /** Só a avaliativa tem prova online, e só nela o lote traz a coluna "Saiu da aba" (D70). */
  readonly avaliativa: boolean
  /** Só o lote da prova no papel traz a origem das respostas (prova-no-papel, 7.0; RF16). */
  readonly modo: ModoDaAplicacao
  readonly alunosDaTurma: number
}

/** Uma linha de `correcao` com o nome do aluno, que só a professora da turma recebe (D34). */
export interface CorrecaoLida {
  readonly alunoId: string
  readonly nome: string
  readonly acertos: number
  readonly total: number
  readonly emBranco: number
  readonly porHabilidade: DiagnosticoGravado
  readonly destaques: MotivoDeDestaque[]
  readonly destaqueAbertoEm: Date | null
  /**
   * Quantas vezes a aba da prova perdeu o foco **nesta tentativa** (`tentativa_atividade.saidas_da_aba`; D70). Só o lote da avaliativa a mostra (o service decide), e nada a leva para o
   * registro da validação nem para o resumo: é fato do professor da turma, sem consequência (D88).
   */
  readonly saidasDaAba: number
}

/** Uma resposta escrita de um aluno da aplicação: só quem e qual, nunca o texto (o `apresentado` só conta). */
export interface EscritaDaAplicacao {
  readonly alunoId: string
  readonly numero: number
}

/** A versão mais nova da correção de uma resposta, no que as contagens do `apresentado` leem: quem corrigiu, se o nome estava escondido e se há nível marcado (`emBranco` é a sem nenhum, a resposta em branco no papel). O nível em si e a devolutiva não saem. */
export interface UltimaCorrecaoDiscursiva {
  readonly alunoId: string
  readonly numero: number
  readonly cega: boolean
  readonly corrigidaPor: string
  readonly emBranco: boolean
}

/** O lote da prova no papel com discursiva, no que as pendentes precisam: a entrega (de onde vêm os alunos), a aplicação (de onde vêm os lançamentos) e os números das discursivas. */
export interface LoteNoPapel {
  readonly entregaId: string
  readonly atividadeAplicadaId: string
  readonly numeros: readonly number[]
}

/** O lote que o recorrigido substitui, no que a comparação precisa: o estado (aprovado até a decisão, substituído depois dela) e o gabarito com que foi corrigido. */
export interface LoteSubstituido {
  readonly entregaId: string
  readonly estado: EstadoDeEntrega
  readonly gabarito: number[] | null
}

export interface ValidacaoLida {
  readonly id: string
  readonly apresentado: unknown
  readonly aberto: unknown
  readonly confirmadaPor: string
  readonly nomeDeQuemConfirmou: string | null
  readonly confirmadaEm: Date
}

const artefatoDaAplicacao = and(eq(artefato.escolaId, atividadeAplicada.escolaId), eq(artefato.anoLetivoId, atividadeAplicada.anoLetivoId), eq(artefato.id, atividadeAplicada.artefatoId))
const aplicacaoDaEntrega = and(eq(atividadeAplicada.escolaId, entrega.escolaId), eq(atividadeAplicada.anoLetivoId, entrega.anoLetivoId), eq(atividadeAplicada.id, entrega.atividadeAplicadaId))

const colunasDoLote = {
  entregaId: entrega.id,
  estado: entrega.estado,
  criadaEm: entrega.criadaEm,
  decididaEm: entrega.decididaEm,
  decididaPor: entrega.decididaPor,
  nomeDeQuemDecidiu: usuario.nome,
  justificativa: entrega.justificativa,
  atividadeAplicadaId: atividadeAplicada.id,
  turmaId: entrega.turmaId,
  disciplinaId: artefato.disciplinaId,
  titulo: artefato.titulo,
  conteudo: artefato.conteudo,
  gabarito: entrega.gabarito,
  substituiId: entrega.substituiId,
  avaliativa: atividadeAplicada.avaliativa,
  modo: atividadeAplicada.modo,
  alunosDaTurma: alunosDaTurma(entrega),
}

/**
 * A correção de objetiva no banco (D33, D46, D56): o lote, as correções, a abertura dos destaques e a validação.
 *
 * **Leitura e decisão são da professora com vínculo `confirmado` na turma do lote e na disciplina do artefato**
 * (regra 10, itens 3 e 4): escola, ano e pessoa vêm do contexto, a turma e a disciplina, da própria linha. O que
 * grava correção (`createLote`) só é chamado de dentro do encerramento, depois de a aplicação ser achada no alcance e
 * travada.
 *
 * Nenhuma coluna daqui guarda nota, conceito ou texto sobre o aluno (D46, D55, D57).
 */
export class CorrecaoRepository {
  constructor(private readonly banco: Database | DatabaseTransaction) {}

  #escopo(): SQL | undefined {
    return and(eq(entrega.escolaId, requireEscolaId()), eq(entrega.anoLetivoId, requireAnoEmCurso()), eq(entrega.tipo, 'lote_de_correcao'))
  }

  #lotes(condicao: SQL | undefined) {
    return this.banco
      .select(colunasDoLote)
      .from(entrega)
      .innerJoin(atividadeAplicada, aplicacaoDaEntrega)
      .innerJoin(artefato, artefatoDaAplicacao)
      .leftJoin(usuario, and(eq(usuario.escolaId, entrega.escolaId), eq(usuario.id, entrega.decididaPor)))
      .where(and(this.#escopo(), comVinculoConfirmadoDoProfessor(this.banco, entrega, disciplinaDaEntrega(this.banco, entrega)), condicao))
  }

  /**
   * O lote da tela da atividade aplicada (`loteDaTela`, do `core`), no alcance da professora: o pendente, senão o aprovado,
   * senão o rejeitado mais novo, nunca o substituído. `travar` segura a linha da entrega em `for share` até o fim da transação: a aprovação,
   * que a trava em `for update`, espera a abertura de destaque em curso, e a abertura que chega depois relê o estado.
   */
  async loteDaAplicacao(atividadeAplicadaId: string, travar = false): Promise<LoteLido | undefined> {
    const consulta = this.#lotes(and(eq(entrega.atividadeAplicadaId, atividadeAplicadaId), eq(entrega.id, idDoLoteDaTela(atividadeAplicada)))).limit(1)
    const [linha] = await (travar ? consulta.for('share', { of: entrega }) : consulta)
    return linha
  }

  /**
   * O lote com esse id de entrega, no alcance, **travado para a decisão** (`for update`): o segundo clique em aprovar
   * espera o primeiro e relê a entrega já decidida (regra 80, item 7). A versão adaptada não é lote: não é achada.
   *
   * **A aplicação é travada antes do lote** (`for key share`, o que a FK da validação tomaria de qualquer jeito), que é a ordem do "Corrigir de novo" (aplicação, depois lote; correcao-e-atencao,
   * 4.0): quem trava o lote e só depois chega à aplicação fica preso entre o `encerrar`, que já tem a aplicação em `for update` e espera o lote, e a FK da validação, que espera a aplicação (`40P01`).
   * Agora a aprovação espera o `encerrar` terminar, e o `encerrar` espera a aprovação, nunca os dois um no outro.
   *
   * A leitura prévia, sem trava, existe só para achar a aplicação: quem decide é a releitura em `for update`, depois da trava da aplicação, e é ela que o chamador usa (a prévia nunca é devolvida).
   */
  async lockLote(entregaId: string): Promise<LoteLido | undefined> {
    const [previa] = await this.#lotes(eq(entrega.id, entregaId))
    if (previa === undefined) return undefined
    await this.banco
      .select({ id: atividadeAplicada.id })
      .from(atividadeAplicada)
      .where(and(eq(atividadeAplicada.escolaId, requireEscolaId()), eq(atividadeAplicada.anoLetivoId, requireAnoEmCurso()), eq(atividadeAplicada.id, previa.atividadeAplicadaId)))
      .for('key share')
    const [linha] = await this.#lotes(eq(entrega.id, entregaId)).for('update', { of: entrega })
    return linha
  }

  /** O lote com esse id, no alcance, sem travar: para devolver a entrega como ficou. */
  async lote(entregaId: string): Promise<LoteLido | undefined> {
    const [linha] = await this.#lotes(eq(entrega.id, entregaId))
    return linha
  }

  /**
   * As correções do lote (ou só a de um aluno), com o nome do aluno, em ordem de nome e, no nome repetido, de id. Não
   * confere quem pede: o service chama depois de achar o lote no alcance.
   */
  correcoesDoLote(entregaId: string, alunoId?: string): Promise<CorrecaoLida[]> {
    return this.banco
      .select({
        alunoId: correcao.alunoId,
        nome: usuario.nome,
        acertos: correcao.acertos,
        total: correcao.total,
        emBranco: correcao.emBranco,
        porHabilidade: correcao.porHabilidade,
        destaques: correcao.destaques,
        destaqueAbertoEm: correcao.destaqueAbertoEm,
        saidasDaAba: sql<number>`coalesce(${tentativaAtividade.saidasDaAba}, 0)::int`,
      })
      .from(correcao)
      .innerJoin(usuario, and(eq(usuario.escolaId, correcao.escolaId), eq(usuario.id, correcao.alunoId)))
      .leftJoin(
        tentativaAtividade,
        and(
          eq(tentativaAtividade.escolaId, correcao.escolaId),
          eq(tentativaAtividade.anoLetivoId, correcao.anoLetivoId),
          eq(tentativaAtividade.atividadeAplicadaId, correcao.atividadeAplicadaId),
          eq(tentativaAtividade.alunoId, correcao.alunoId),
        ),
      )
      .where(and(eq(correcao.escolaId, requireEscolaId()), eq(correcao.anoLetivoId, requireAnoEmCurso()), eq(correcao.entregaId, entregaId), alunoId === undefined ? undefined : eq(correcao.alunoId, alunoId)))
      .orderBy(asc(usuario.nome), asc(correcao.alunoId))
  }

  /**
   * @internal A consulta das pendentes, ainda sem rodar. **Pública só para o `EXPLAIN` de `encerrar-com-discursiva.int.test.ts`**, que lê o SQL montado. Uma consulta agregada (`count … group by numero`): a resposta **escrita** (`discursivaEscrita`: a em
   * branco e quem não abriu a prova ficam fora, pela falta da linha) a que nenhuma versão da correção, pendente ou aprovada, responde. Lê pela escola, pelo ano e pela aplicação (`resposta_discursiva_uma_por_numero`), e a correção pelo prefixo
   * `(escola, aplicação, aluno, número)` do índice único dela (o ano do contexto também vai na subconsulta, pelo padrão de escopo duplo, e a aplicação já o fixa). **A turma de hoje do aluno não entra**: o aluno transferido depois de escrever continua pendente na aplicação em que escreveu.
   */
  consultaDasPendentes(atividadeAplicadaId: string) {
    const jaCorrigida = this.banco
      .select({ um: sql`1` })
      .from(correcaoDiscursiva)
      .where(
        and(
          eq(correcaoDiscursiva.escolaId, requireEscolaId()),
          eq(correcaoDiscursiva.anoLetivoId, requireAnoEmCurso()),
          eq(correcaoDiscursiva.atividadeAplicadaId, atividadeAplicadaId),
          eq(correcaoDiscursiva.alunoId, respostaDiscursiva.alunoId),
          eq(correcaoDiscursiva.numero, respostaDiscursiva.numero),
        ),
      )
    return this.banco
      .select({ numero: respostaDiscursiva.numero, quantas: sql<number>`count(*)::int` })
      .from(respostaDiscursiva)
      .where(
        and(
          eq(respostaDiscursiva.escolaId, requireEscolaId()),
          eq(respostaDiscursiva.anoLetivoId, requireAnoEmCurso()),
          eq(respostaDiscursiva.atividadeAplicadaId, atividadeAplicadaId),
          discursivaEscrita,
          notExists(jaCorrigida),
        ),
      )
      .groupBy(respostaDiscursiva.numero)
  }

  /**
   * Quantas respostas esperam o professor em cada discursiva (RF11), **por número**: o de cada discursiva da atividade, com 0 onde não há pendente (a tela diz "nenhuma" em vez de sumir com a questão). Online são as escritas sem correção
   * (`consultaDasPendentes`); **no papel** (`entregaDoPapel`, o lote) são os alunos do lote sem lançamento no número (`pendentesNoPapel`). Só conta; nenhum texto, nenhum aluno sai daqui. Não confere quem pede: o service chama depois de achar o
   * lote no alcance.
   */
  async discursivasPendentes(atividadeAplicadaId: string, numeros: readonly number[], entregaDoPapel?: string): Promise<DiscursivasPendentes> {
    const contagens =
      entregaDoPapel === undefined
        ? new Map((await this.consultaDasPendentes(atividadeAplicadaId)).map(({ numero, quantas }) => [numero, quantas]))
        : countPorNumero(await this.pendentesNoPapel(atividadeAplicadaId, (await this.alunosDosLotes([entregaDoPapel])).map(({ alunoId }) => alunoId), numeros))
    return Object.fromEntries(numeros.map((numero) => [String(numero), contagens.get(numero) ?? 0]))
  }

  /**
   * @internal Os alunos dos lotes (a `correcao` de cada um), só o lote e o aluno, ainda sem rodar. **Pública só para o `EXPLAIN` de `lote-da-tela.int.test.ts`.** Uma tabela só, pela escola e pela entrega (`correcao_uma_por_aluno_no_lote`;
   * regra 80, item 8). Com **poucas** escolas na estatística, a que está fora dela é estimada em uma linha e o planejador pode escolher outro índice que começa pela escola: uma passada linear pela escola, uma vez por pedido. Não confere quem
   * pede.
   */
  consultaDosAlunosDosLotes(entregaIds: readonly string[]) {
    return this.banco
      .select({ entregaId: correcao.entregaId, alunoId: correcao.alunoId })
      .from(correcao)
      .where(and(eq(correcao.escolaId, requireEscolaId()), eq(correcao.anoLetivoId, requireAnoEmCurso()), inArray(correcao.entregaId, [...entregaIds])))
  }

  /** Os alunos de cada lote. Lista vazia não lê nada. */
  async alunosDosLotes(entregaIds: readonly string[]): Promise<{ entregaId: string; alunoId: string }[]> {
    return entregaIds.length === 0 ? [] : this.consultaDosAlunosDosLotes(entregaIds)
  }

  /**
   * O que a **prova no papel** ainda espera: cada aluno de `alunos` e número sem nenhuma versão lançada (`semLancamento`). Uma leitura de uma tabela, os lançamentos pela aplicação; os alunos vêm de quem chama (a `correcao` do lote, ou a
   * tentativa, na lista das folhas), que já achou a aplicação no alcance. Sem aluno não lê nada.
   */
  async pendentesNoPapel(atividadeAplicadaId: string, alunos: readonly string[], numeros: readonly number[]): Promise<RespostaSemLancamento[]> {
    return alunos.length === 0 ? [] : semLancamento(alunos, numeros, await this.corrigidasDasAplicacoes([atividadeAplicadaId]))
  }

  /**
   * @internal As respostas **escritas** (`discursivaEscrita`) das aplicações da página, só a aplicação, o aluno e o número, ainda sem rodar. **Pública só para o `EXPLAIN` de `entrega.int.test.ts`**, que lê o SQL montado. Uma tabela só, pelo
   * prefixo `(escola, ano, aplicação)` do índice `resposta_discursiva_uma_por_numero` (regra 80, item 8).
   */
  escritasDasAplicacoes(atividadeAplicadaIds: readonly string[]) {
    return this.banco
      .select({ atividadeAplicadaId: respostaDiscursiva.atividadeAplicadaId, alunoId: respostaDiscursiva.alunoId, numero: respostaDiscursiva.numero })
      .from(respostaDiscursiva)
      .where(and(eq(respostaDiscursiva.escolaId, requireEscolaId()), eq(respostaDiscursiva.anoLetivoId, requireAnoEmCurso()), inArray(respostaDiscursiva.atividadeAplicadaId, [...atividadeAplicadaIds]), discursivaEscrita))
  }

  /**
   * @internal As respostas **com alguma versão de correção** (pendente ou aprovada) nas aplicações da página, só a aplicação, o aluno e o número (a mesma resposta pode vir mais de uma vez, uma por versão: quem cruza junta), ainda sem rodar.
   * **Pública só para o `EXPLAIN` de `entrega.int.test.ts`.** Uma tabela só, **sem junção com a resposta**: a junção amarrada à linha de fora, com a escola nova fora da estatística, varria as correções da escola inteira por resposta (medido:
   * 523 ms e 3,25 milhões de buffers). Com a escola fora da estatística o planejador conta uma linha para ela e escolhe o índice da escola de menor tamanho (não há como mandar o índice), então esta leitura é uma passada linear pela escola,
   * e não uma por resposta: é o que o teto do `EXPLAIN` prova.
   */
  corrigidasDasAplicacoes(atividadeAplicadaIds: readonly string[]) {
    return this.banco
      .select({ atividadeAplicadaId: correcaoDiscursiva.atividadeAplicadaId, alunoId: correcaoDiscursiva.alunoId, numero: correcaoDiscursiva.numero })
      .from(correcaoDiscursiva)
      .where(and(eq(correcaoDiscursiva.escolaId, requireEscolaId()), eq(correcaoDiscursiva.anoLetivoId, requireAnoEmCurso()), inArray(correcaoDiscursiva.atividadeAplicadaId, [...atividadeAplicadaIds])))
  }

  /**
   * Quantas respostas esperam o professor em cada aplicação da lista, **somadas as discursivas** (14.0; RF11), **por leituras de uma tabela só, cruzadas em memória**. Online, a escrita que nenhuma versão da correção cobre, a mesma regra de
   * `consultaDasPendentes` (a em branco e quem não abriu a prova ficam fora; a turma de hoje do aluno não entra). **No papel** (`lotesDoPapel`), o aluno do lote sem lançamento no número (`semLancamento`): a aplicação não tem texto. A
   * aplicação sem pendente não vem no mapa. Lista vazia não lê nada. Só conta: nenhum texto e nenhuma correção sai daqui, e a leitura só traz ids. Não confere quem pede: o service chama com as aplicações das entregas que o professor já
   * alcançou (o `EntregaRepository` as filtrou pelo vínculo).
   */
  async pendentesPorAplicacao(atividadeAplicadaIds: readonly string[], lotesDoPapel: readonly LoteNoPapel[] = []): Promise<Map<string, number>> {
    const aplicacoes = [...new Set(atividadeAplicadaIds)]
    if (aplicacoes.length === 0) return new Map()
    const [escritas, corrigidas, doPapel] = await Promise.all([this.escritasDasAplicacoes(aplicacoes), this.corrigidasDasAplicacoes(aplicacoes), this.alunosDosLotes(lotesDoPapel.map(({ entregaId }) => entregaId))])
    const jaCorrigidas = new Set(corrigidas.map(({ atividadeAplicadaId, alunoId, numero }) => `${atividadeAplicadaId}:${alunoId}:${String(numero)}`))
    const pendentes = new Map<string, number>()
    const somar = (atividadeAplicadaId: string, quantas: number): void => {
      pendentes.set(atividadeAplicadaId, (pendentes.get(atividadeAplicadaId) ?? 0) + quantas)
    }
    for (const { atividadeAplicadaId, alunoId, numero } of escritas) {
      if (jaCorrigidas.has(`${atividadeAplicadaId}:${alunoId}:${String(numero)}`)) continue
      somar(atividadeAplicadaId, 1)
    }
    for (const [atividadeAplicadaId, quantas] of faltamNoPapel(lotesDoPapel, doPapel, corrigidas)) somar(atividadeAplicadaId, quantas)
    return pendentes
  }

  /**
   * As respostas **escritas** (`discursivaEscrita`) da aplicação, só o aluno e o número: é a base das contagens de `apresentado.discursivas`. Uma tabela só, pelo prefixo `(escola, ano, aplicação)` do índice `resposta_discursiva_uma_por_numero`
   * (regra 80, item 8): quem é do lote é o service que decide, cruzando em memória com os alunos de `correcoesDoLote`. Não confere quem pede: o service chama depois de achar o lote no alcance.
   */
  async escritasDaAplicacao(atividadeAplicadaId: string): Promise<EscritaDaAplicacao[]> {
    return this.banco
      .select({ alunoId: respostaDiscursiva.alunoId, numero: respostaDiscursiva.numero })
      .from(respostaDiscursiva)
      .where(and(eq(respostaDiscursiva.escolaId, requireEscolaId()), eq(respostaDiscursiva.anoLetivoId, requireAnoEmCurso()), eq(respostaDiscursiva.atividadeAplicadaId, atividadeAplicadaId), discursivaEscrita))
  }

  /** A versão mais nova (aprovada ou pendente) da correção de cada resposta da aplicação, a que o aluno passa a ler quando o lote é aprovado. Não confere quem pede. */
  async ultimasCorrecoesDiscursivas(atividadeAplicadaId: string): Promise<UltimaCorrecaoDiscursiva[]> {
    return this.banco
      .selectDistinctOn([correcaoDiscursiva.alunoId, correcaoDiscursiva.numero], { alunoId: correcaoDiscursiva.alunoId, numero: correcaoDiscursiva.numero, cega: correcaoDiscursiva.cega, corrigidaPor: correcaoDiscursiva.corrigidaPor, emBranco: sql<boolean>`${correcaoDiscursiva.niveis} is null` })
      .from(correcaoDiscursiva)
      .where(and(eq(correcaoDiscursiva.escolaId, requireEscolaId()), eq(correcaoDiscursiva.anoLetivoId, requireAnoEmCurso()), eq(correcaoDiscursiva.atividadeAplicadaId, atividadeAplicadaId)))
      .orderBy(asc(correcaoDiscursiva.alunoId), asc(correcaoDiscursiva.numero), sql`${correcaoDiscursiva.versao} desc`)
  }

  /** O nome de cada pessoa que corrigiu, pelo id; quem foi eliminado não vem (o id fica, sem nome). Lista vazia não lê nada. */
  async nomesDe(usuarioIds: readonly string[]): Promise<Map<string, string>> {
    if (usuarioIds.length === 0) return new Map()
    const linhas = await this.banco
      .select({ id: usuario.id, nome: usuario.nome })
      .from(usuario)
      .where(and(eq(usuario.escolaId, requireEscolaId()), inArray(usuario.id, [...usuarioIds])))
    return new Map(linhas.map(({ id, nome }) => [id, nome]))
  }

  /**
   * Marca como aprovadas as versões **pendentes** da aplicação, com a validação do lote e a hora do banco, na transação da aprovação. O `aprovada_em is null` é o que deixa a versão já aprovada (a de um lote anterior, que o recorrigido substitui) com a
   * `validacao_id` dela. O gatilho `correcao_discursiva_aprovada_imutavel` só recusa o `update` da que já estava aprovada. Devolve quantas marcou. Não confere quem pede: o service chama com o lote já achado no alcance e travado.
   */
  async aprovarDiscursivas(atividadeAplicadaId: string, validacaoId: string): Promise<number> {
    const marcadas = await this.banco
      .update(correcaoDiscursiva)
      .set({ aprovadaEm: sql`now()`, validacaoId })
      .where(
        and(
          eq(correcaoDiscursiva.escolaId, requireEscolaId()),
          eq(correcaoDiscursiva.anoLetivoId, requireAnoEmCurso()),
          eq(correcaoDiscursiva.atividadeAplicadaId, atividadeAplicadaId),
          isNull(correcaoDiscursiva.aprovadaEm),
        ),
      )
      .returning({ id: correcaoDiscursiva.id })
    return marcadas.length
  }

  /**
   * Registra a abertura do destaque, **uma vez só**: quem abriu e quando (D56). `false` é o destaque que já estava
   * aberto (a primeira hora fica) ou a correção sem destaque, que não se abre.
   */
  async openDestaque(entregaId: string, alunoId: string): Promise<boolean> {
    const abertas = await this.banco
      .update(correcao)
      .set({ destaqueAbertoEm: sql`now()`, destaqueAbertoPor: requestSessao().usuarioId })
      .where(
        and(
          eq(correcao.escolaId, requireEscolaId()),
          eq(correcao.anoLetivoId, requireAnoEmCurso()),
          eq(correcao.entregaId, entregaId),
          eq(correcao.alunoId, alunoId),
          isNull(correcao.destaqueAbertoEm),
          sql`cardinality(${correcao.destaques}) > 0`,
        ),
      )
      .returning({ id: correcao.id })
    return abertas.length > 0
  }

  /** O registro da validação (D56), com a pessoa da sessão como quem confirmou e a hora do banco. Uma por lote (índice único). */
  async saveValidacao(lote: { readonly entregaId: string; readonly atividadeAplicadaId: string }, apresentado: LoteApresentado, aberto: DestaquesAbertos): Promise<string> {
    const [gravada] = await this.banco
      .insert(validacaoDoLote)
      .values({ escolaId: requireEscolaId(), anoLetivoId: requireAnoEmCurso(), entregaId: lote.entregaId, atividadeAplicadaId: lote.atividadeAplicadaId, apresentado, aberto, confirmadaPor: requestSessao().usuarioId })
      .returning({ id: validacaoDoLote.id })
    if (gravada === undefined) throw new InvariantException('validação não gravada')
    return gravada.id
  }

  /**
   * `pendente` → `aprovada`, com a pessoa da sessão e a hora do banco, e diz se aprovou. Só lote, só no alcance da
   * professora (turma e disciplina). **É o único `update` que aprova lote**, e só roda com sessão de pessoa: sem
   * sessão, `requestSessao` recusa. O gatilho adiado do banco exige a validação gravada na mesma transação.
   */
  async aprovar(entregaId: string): Promise<boolean> {
    const aprovadas = await this.banco
      .update(entrega)
      .set({ estado: 'aprovada', decididaPor: requestSessao().usuarioId, decididaEm: sql`now()` })
      .where(and(this.#escopo(), comVinculoConfirmadoDoProfessor(this.banco, entrega, disciplinaDaEntrega(this.banco, entrega)), eq(entrega.id, entregaId), eq(entrega.estado, 'pendente')))
      .returning({ id: entrega.id })
    return aprovadas.length > 0
  }

  /**
   * O lote que o recorrigido substitui (`substitui_id`), da mesma aplicação, no que a comparação lê. Não confere a professora: o service chama com o `substituiId` do lote que já achou no alcance dela (mesma turma, mesma aplicação). Id de
   * outra escola, de outro ano ou de outra aplicação não é achado.
   * **Não filtra por estado, de propósito:** o `GET` do lote já aprovado lê o substituído, que agora está `substituida` (a recorreção continua na tela depois da aprovação, Tech Spec, seção 4). Quem precisa do `aprovada` é o `substituir`.
   */
  async loteSubstituido(substituiId: string, atividadeAplicadaId: string): Promise<LoteSubstituido | undefined> {
    const [linha] = await this.banco
      .select({ entregaId: entrega.id, estado: entrega.estado, gabarito: entrega.gabarito })
      .from(entrega)
      .where(and(this.#escopo(), eq(entrega.id, substituiId), eq(entrega.atividadeAplicadaId, atividadeAplicadaId)))
    return linha
  }

  /**
   * `aprovada` → `substituida`, e diz se trocou: o lote aprovado que o recorrigido substitui, **antes** de o recorrigido virar `aprovada` (o índice único `entrega_um_aprovado_por_aplicacao` recusa os dois aprovados juntos). `decidida_por` e `decidida_em` ficam:
   * são os da aprovação que valeu até aqui, e o registro da validação dele não sai (D56). O `where` repete o estado: um lote que não está aprovado não é mexido.
   */
  async substituir(substituiId: string, atividadeAplicadaId: string): Promise<boolean> {
    const substituidas = await this.banco
      .update(entrega)
      .set({ estado: 'substituida' })
      .where(and(this.#escopo(), eq(entrega.id, substituiId), eq(entrega.atividadeAplicadaId, atividadeAplicadaId), eq(entrega.estado, 'aprovada')))
      .returning({ id: entrega.id })
    return substituidas.length > 0
  }

  /** A validação do lote, com o nome de quem confirmou (nulo se a pessoa foi eliminada: o id fica). */
  async validacao(entregaId: string): Promise<ValidacaoLida | undefined> {
    const [linha] = await this.banco
      .select({
        id: validacaoDoLote.id,
        apresentado: validacaoDoLote.apresentado,
        aberto: validacaoDoLote.aberto,
        confirmadaPor: validacaoDoLote.confirmadaPor,
        nomeDeQuemConfirmou: usuario.nome,
        confirmadaEm: validacaoDoLote.confirmadaEm,
      })
      .from(validacaoDoLote)
      .leftJoin(usuario, and(eq(usuario.escolaId, validacaoDoLote.escolaId), eq(usuario.id, validacaoDoLote.confirmadaPor)))
      .where(and(eq(validacaoDoLote.escolaId, requireEscolaId()), eq(validacaoDoLote.anoLetivoId, requireAnoEmCurso()), eq(validacaoDoLote.entregaId, entregaId)))
    return linha
  }
}
