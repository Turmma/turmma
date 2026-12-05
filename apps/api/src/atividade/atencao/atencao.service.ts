import { abaixoDaMetade, atividadesDevidas, DomainException, envioDaTentativa, QuedasDaApiRepository, requestSessao, type AcertoNaAtividade, type Database, type DatabaseTransaction } from '@educa/core'
import { alcanceDe, atencaoDaTurmaResponseSchema, ErrorCode, limiteDaTentativa, MAXIMO_DE_ALUNOS_NA_ATENCAO, type AtencaoDaTurmaResponse, type MotivoDeAtencao } from '@educa/shared'
import { DesempenhoRepository } from '../desempenho/desempenho.repository.js'
import { AtencaoRepository, type AlunoDaTurma, type AplicacaoDaTurma, type TentativaDaTurma } from './atencao.repository.js'

/** Os fatos já lidos, no alcance de quem pede (Tech Spec, seção 5, passo 1). */
export interface FatosDaAtencao {
  readonly alunos: readonly AlunoDaTurma[]
  /** Da mais antiga para a mais nova: é a ordem dos motivos de `nao_enviou`. */
  readonly aplicacoes: readonly AplicacaoDaTurma[]
  /** Na ordem do código: é a ordem dos motivos de habilidade. */
  readonly acertos: readonly AcertoNaAtividade[]
  readonly tentativas: readonly TentativaComLimite[]
  /** A descrição de cada habilidade, pelo código. */
  readonly descricoes: ReadonlyMap<string, string>
}

/** A tentativa com o limite efetivo dela (`comLimiteEfetivo`). */
export interface TentativaComLimite extends TentativaDaTurma {
  /** `null` quando não há limite, e também na tentativa já enviada ou de aplicação encerrada, em que ele não decide a entrega. */
  readonly limite: Date | null
}

export interface AlunoComMotivos {
  readonly alunoId: string
  readonly nome: string
  readonly motivos: MotivoDeAtencao[]
}

export const entregaDe = (alunoId: string, atividadeId: string): string => `${alunoId}:${atividadeId}`

/** A habilidade como sai na resposta. Sem descrição em `descricoes`, o código se repete no lugar dela **de propósito**, a mesma reserva do desempenho: o contrato não aceita descrição vazia. */
export const habilidadeDe = (codigo: string, descricoes: ReadonlyMap<string, string>): { codigo: string; descricao: string } => ({ codigo, descricao: descricoes.get(codigo) ?? codigo })

function porAplicacao<Row extends { readonly atividadeAplicadaId: string }>(linhas: readonly Row[]): ReadonlyMap<string, Row[]> {
  const daAplicacao = new Map<string, Row[]>()
  for (const linha of linhas) {
    const lidas = daAplicacao.get(linha.atividadeAplicadaId)
    if (lidas === undefined) daAplicacao.set(linha.atividadeAplicadaId, [linha])
    else lidas.push(linha)
  }
  return daAplicacao
}

/**
 * O resto do fato (c): o limite efetivo (`limiteDaTentativa`) de cada tentativa **sem envio, em aplicação aberta e com limite base**, que é a única em que ele decide a entrega. As extensões das
 * aplicações abertas e o pulso com as indisponibilidades (desde o começo da mais antiga dessas tentativas) são lidos na transação de quem chama; sem nenhuma delas, nada mais é lido.
 */
export async function comLimiteEfetivo(tx: DatabaseTransaction, aplicacoes: readonly AplicacaoDaTurma[], tentativas: readonly TentativaDaTurma[]): Promise<TentativaComLimite[]> {
  const abertas = new Set(aplicacoes.filter((aplicacao) => aplicacao.estado === 'aberta').map((aplicacao) => aplicacao.id))
  const decididasPeloLimite = new Set(tentativas.filter((tentativa) => tentativa.enviadaEm === null && tentativa.limiteBaseEm !== null && abertas.has(tentativa.atividadeAplicadaId)))
  const desde = [...decididasPeloLimite].reduce<Date | undefined>((menor, { iniciadaEm }) => (menor === undefined || iniciadaEm < menor ? iniciadaEm : menor), undefined)
  if (desde === undefined) return tentativas.map((tentativa) => ({ ...tentativa, limite: null }))
  const extensoes = porAplicacao(await new AtencaoRepository(tx).extensoes([...abertas]))
  const quedas = await new QuedasDaApiRepository(tx).leituraDesde(desde)
  return tentativas.map((tentativa) => ({
    ...tentativa,
    limite: decididasPeloLimite.has(tentativa)
      ? limiteDaTentativa({ alunoId: tentativa.alunoId, iniciadaEm: tentativa.iniciadaEm, limiteBase: tentativa.limiteBaseEm, extensoes: extensoes.get(tentativa.atividadeAplicadaId) ?? [], ...quedas })
      : null,
  }))
}

/**
 * As entregas, por aluno e atividade (`entregaDe`): a tentativa que `envioDaTentativa` dá por enviada, em qualquer aplicação da atividade. O valor é a hora dela: com mais de uma entrega, a hora conhecida mais
 * tarde; `null` quando nenhuma tem hora (o encerramento e o papel).
 */
export function entregas(aplicacoes: readonly AplicacaoDaTurma[], tentativas: readonly TentativaComLimite[]): ReadonlyMap<string, Date | null> {
  const daAplicacao = porAplicacao(tentativas)
  const horas = new Map<string, Date | null>()
  for (const aplicacao of aplicacoes) {
    for (const tentativa of daAplicacao.get(aplicacao.id) ?? []) {
      const { envio, enviadaEm } = envioDaTentativa(tentativa, aplicacao.estado, tentativa.limite)
      if (envio === null) continue
      const chave = entregaDe(tentativa.alunoId, aplicacao.atividadeId)
      const conhecidas = [horas.get(chave), enviadaEm].flatMap((hora) => hora ?? [])
      horas.set(chave, conhecidas.length === 0 ? null : new Date(Math.max(...conhecidas.map(Number))))
    }
  }
  return horas
}

/**
 * O título e a hora do encerramento de cada atividade, pelas aplicações **fora das segundas chamadas** já encerradas, na ordem em que foram aplicadas. Com mais de uma (a original e a adaptada),
 * `encerradaEm` é o encerramento mais tarde: é quando a atividade deixou de estar aberta.
 */
function atividadesEncerradas(aplicacoes: readonly AplicacaoDaTurma[]): ReadonlyMap<string, { titulo: string; encerradaEm: Date }> {
  const atividades = new Map<string, { titulo: string; encerradaEm: Date }>()
  for (const { atividadeId, titulo, encerradaEm, segundaChamadaDe } of aplicacoes) {
    if (segundaChamadaDe !== null || encerradaEm === null) continue
    const anterior = atividades.get(atividadeId)
    atividades.set(atividadeId, { titulo, encerradaEm: anterior !== undefined && anterior.encerradaEm > encerradaEm ? anterior.encerradaEm : encerradaEm })
  }
  return atividades
}

/**
 * Cada aluno, na ordem recebida, com os motivos da D88: primeiro os de habilidade, na ordem do código, depois os de `nao_enviou`, na ordem em que as atividades foram aplicadas. Quem não tem motivo
 * volta com a lista vazia. É a mesma função para a lista e para a ficha.
 */
export function motivosDosAlunos({ alunos, aplicacoes, acertos, tentativas, descricoes }: FatosDaAtencao): AlunoComMotivos[] {
  const abaixo = abaixoDaMetade(acertos)
  const entregues = entregas(aplicacoes, tentativas)
  const encerradas = [...atividadesEncerradas(aplicacoes)]
  return alunos.map(({ alunoId, nome, desde }) => {
    const devidas = atividadesDevidas(aplicacoes, desde)
    const porHabilidade: MotivoDeAtencao[] = abaixo
      .filter((habilidade) => habilidade.alunoId === alunoId)
      .map(({ codigo, acertos: certas, total, atividades }) => ({ tipo: 'abaixo_da_metade', habilidade: habilidadeDe(codigo, descricoes), acertos: certas, total, atividades }))
    const naoEnviadas: MotivoDeAtencao[] = encerradas
      .filter(([atividadeId]) => devidas.has(atividadeId) && !entregues.has(entregaDe(alunoId, atividadeId)))
      .map(([atividadeId, { titulo, encerradaEm }]) => ({ tipo: 'nao_enviou', atividadeId, titulo, encerradaEm: encerradaEm.toISOString() }))
    return { alunoId, nome, motivos: [...porHabilidade, ...naoEnviadas] }
  })
}

/**
 * `GET /v1/turmas/:id/atencao` (atencao-na-turma, 3.0; RF1, RF5; D88): quem precisa de atenção na turma, em ordem de nome, com os motivos. Só o professor com vínculo `confirmado` na turma lê, e só
 * o que é das disciplinas dele ali; a turma que não é dele, a de outra escola e a inexistente respondem o mesmo `NAO_ENCONTRADO`.
 *
 * - **Nada é gravado**, nem a marcação nem auditoria (a leitura é do professor da própria turma).
 * - Os fatos saem de uma transação `repeatable read, read only`: a lista fecha num instante só, mesmo com uma entrega ou uma aprovação chegando no meio.
 * - O teto é cortado **depois** dos motivos, e `truncada` diz que havia mais alunos.
 */
export class AtencaoService {
  constructor(private readonly banco: Database) {}

  async read(turmaId: string): Promise<AtencaoDaTurmaResponse> {
    if (alcanceDe(requestSessao().papel, 'atencao_na_turma', 'ler') !== 'turma_vinculada') throw new DomainException(ErrorCode.NAO_ENCONTRADO)
    const comMotivo = await this.banco.transaction(
      async (tx) => {
        const desempenho = new DesempenhoRepository(tx)
        const disciplinas = await desempenho.disciplinasDaProfessora(turmaId)
        if (disciplinas.length === 0) throw new DomainException(ErrorCode.NAO_ENCONTRADO)
        const fatos = new AtencaoRepository(tx)
        // A ordem das leituras é a da Tech Spec (seção 5, passo 1): alunos, aplicações, acertos e tentativas (com o que o limite efetivo pede).
        const alunos = await fatos.alunos(turmaId)
        const aplicacoes = await fatos.aplicacoes(turmaId, disciplinas)
        const acertos = await fatos.acertos(turmaId, disciplinas)
        const tentativas = await comLimiteEfetivo(tx, aplicacoes, await fatos.tentativas(aplicacoes.map((aplicacao) => aplicacao.id)))
        const descricoes = await desempenho.descricoesDasHabilidades(turmaId, disciplinas)
        return motivosDosAlunos({ alunos, aplicacoes, acertos, tentativas, descricoes }).filter((aluno) => aluno.motivos.length > 0)
      },
      { isolationLevel: 'repeatable read', accessMode: 'read only' },
    )
    return atencaoDaTurmaResponseSchema.parse({ alunos: comMotivo.slice(0, MAXIMO_DE_ALUNOS_NA_ATENCAO), truncada: comMotivo.length > MAXIMO_DE_ALUNOS_NA_ATENCAO })
  }
}
