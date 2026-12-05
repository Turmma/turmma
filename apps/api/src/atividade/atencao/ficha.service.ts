import { atividadesAplicadasDesde, atividadesDevidas, DomainException, GabaritoRepository, gabaritoDoLote, gabaritoEfetivo, requestSessao, situacaoDaContestacao, type AcertoNaAtividade, type Database, type DatabaseTransaction } from '@educa/core'
import { alcanceDe, ErrorCode, fichaDoAlunoResponseSchema, MAXIMO_DE_ATIVIDADES_NA_ATENCAO, MAXIMO_DE_CONTESTACOES_NA_FICHA, MAXIMO_DE_HABILIDADES_NA_ATENCAO, type ContestacaoNaFicha, type CorrecaoDaEntregaNaFicha, type EntregaNaFicha, type FichaDoAlunoResponse, type SituacaoDaEntregaNaFicha } from '@educa/shared'
import { DesempenhoRepository } from '../desempenho/desempenho.repository.js'
import { AtencaoRepository, type AplicacaoDaTurma, type ContestacaoDoAlunoNaAplicacao, type LoteDoAluno } from './atencao.repository.js'
import { comLimiteEfetivo, entregaDe, entregas, habilidadeDe, motivosDosAlunos, type TentativaComLimite } from './atencao.service.js'

/** Uma atividade na ficha e na evolução: o artefato original, com o título dele e a data, a menor `aplicada_em` fora das segundas chamadas. */
export interface AtividadeDaFicha {
  readonly id: string
  readonly titulo: string
  readonly data: Date
}

/** As atividades aplicadas à turma, na ordem da data delas. Recebe as aplicações da mais antiga para a mais nova (a ordem de `aplicacoes`). */
export function atividadesPorData(aplicacoes: readonly AplicacaoDaTurma[]): AtividadeDaFicha[] {
  const datadas = new Map<string, AtividadeDaFicha>()
  for (const { atividadeId, titulo, aplicadaEm, segundaChamadaDe } of aplicacoes) {
    if (segundaChamadaDe !== null || datadas.has(atividadeId)) continue
    datadas.set(atividadeId, { id: atividadeId, titulo, data: aplicadaEm })
  }
  return [...datadas.values()]
}

/** O acerto do aluno por habilidade, na ordem em que os fatos chegam (a do código, com a linha sem habilidade no fim), e em cada uma, atividade a atividade em ordem de data. */
function porHabilidade(acertos: readonly AcertoNaAtividade[], atividades: readonly AtividadeDaFicha[], descricoes: ReadonlyMap<string, string>): FichaDoAlunoResponse['porHabilidade'] {
  const porCodigo = new Map<string | null, Map<string, AcertoNaAtividade>>()
  for (const acerto of acertos) {
    const doCodigo = porCodigo.get(acerto.codigo) ?? new Map<string, AcertoNaAtividade>()
    porCodigo.set(acerto.codigo, doCodigo.set(acerto.atividadeId, acerto))
  }
  return [...porCodigo].map(([codigo, doCodigo]) => {
    const daHabilidade = atividades.flatMap(({ id, titulo, data }) => {
      const acerto = doCodigo.get(id)
      return acerto === undefined ? [] : [{ id, titulo, data: data.toISOString(), acertos: acerto.acertos, total: acerto.total }]
    })
    return {
      habilidade: codigo === null ? null : habilidadeDe(codigo, descricoes),
      acertos: daHabilidade.reduce((soma, atividade) => soma + atividade.acertos, 0),
      total: daHabilidade.reduce((soma, atividade) => soma + atividade.total, 0),
      atividades: daHabilidade,
    }
  })
}

interface FatosDasEntregas {
  readonly alunoId: string
  readonly desde: Date
  readonly aplicacoes: readonly AplicacaoDaTurma[]
  readonly atividades: readonly AtividadeDaFicha[]
  readonly tentativas: readonly TentativaComLimite[]
  readonly lotes: readonly LoteDoAluno[]
}

/**
 * O que o aluno enviou, uma linha por atividade aplicada desde que ele está na turma, em ordem de data (Tech Spec, seção 4). Sem entrega, a atividade devida é `nao_enviou`, e a que ainda não é, `aberta`. A correção é a
 * do lote aprovado em que ele está, em qualquer aplicação da atividade; sem aprovado, o pendente é `esperando_voce`; o rejeitado e o substituído não dizem nada.
 */
function entregasDoAluno({ alunoId, desde, aplicacoes, atividades, tentativas, lotes }: FatosDasEntregas): EntregaNaFicha[] {
  const desdeEntao = atividadesAplicadasDesde(aplicacoes, desde)
  const devidas = atividadesDevidas(aplicacoes, desde)
  const entregues = entregas(aplicacoes, tentativas)
  const atividadeDaAplicacao = new Map(aplicacoes.map((aplicacao) => [aplicacao.id, aplicacao.atividadeId]))
  const comLote = (estado: LoteDoAluno['estado']) => new Set(lotes.filter((lote) => lote.estado === estado).map((lote) => atividadeDaAplicacao.get(lote.atividadeAplicadaId)))
  const aprovadas = comLote('aprovada')
  const pendentes = comLote('pendente')
  return atividades
    .filter((atividade) => desdeEntao.has(atividade.id))
    .map(({ id, titulo, data }) => {
      const chave = entregaDe(alunoId, id)
      const situacao: SituacaoDaEntregaNaFicha = entregues.has(chave) ? 'enviou' : devidas.has(id) ? 'nao_enviou' : 'aberta'
      const correcao: CorrecaoDaEntregaNaFicha | null = aprovadas.has(id) ? 'aprovada' : pendentes.has(id) ? 'esperando_voce' : null
      return { atividadeId: id, titulo, data: data.toISOString(), situacao, enviadaEm: entregues.get(chave)?.toISOString() ?? null, correcao }
    })
}

/**
 * As contestações do aluno como a ficha as mostra, na ordem em que chegam: a atividade e o título do original, e a `situacao` da F6d (`situacaoDaContestacao`), calculada aqui pela alternativa marcada contra o gabarito do lote aprovado e o efetivo
 * (o artefato com as correções do original), os dois da questão contestada.
 */
async function contestacoesDaFicha(tx: DatabaseTransaction, aplicacoes: readonly AplicacaoDaTurma[], lidas: readonly ContestacaoDoAlunoNaAplicacao[]): Promise<ContestacaoNaFicha[]> {
  const aplicacaoDe = new Map(aplicacoes.map((aplicacao) => [aplicacao.id, aplicacao]))
  const comAtividade = lidas.flatMap((lida) => {
    const aplicacao = aplicacaoDe.get(lida.atividadeAplicadaId)
    return aplicacao === undefined ? [] : [{ ...lida, atividadeId: aplicacao.atividadeId, titulo: aplicacao.titulo }]
  })
  const correcoes = await new GabaritoRepository(tx).registrosDosOriginais([...new Set(comAtividade.map((lida) => lida.atividadeId))])
  return comAtividade.map(({ atividadeId, titulo, questao, alternativa, estado, criadaEm, decididaEm, gabaritoDoArtefato, gabaritoDoLote: gravado }) => {
    const doLote = gabaritoDoLote(gravado, gabaritoDoArtefato)[questao - 1]
    const efetivo = gabaritoEfetivo(gabaritoDoArtefato, correcoes.get(atividadeId) ?? [])[questao - 1]
    const situacao = situacaoDaContestacao({ estado, marcada: alternativa, doLote, efetivo })
    return { atividadeId, titulo, questao, alternativa, situacao, criadaEm: criadaEm.toISOString(), decididaEm: decididaEm?.toISOString() ?? null }
  })
}

type ListasDaFicha = Pick<FichaDoAlunoResponse, 'porHabilidade' | 'entregas' | 'contestacoes'>

/**
 * Os tetos da seção 4 da Tech Spec, cortados na saída, **depois** dos motivos e das somas: as primeiras habilidades na ordem do código; as atividades mais recentes em cada habilidade (os `acertos` e o `total` dela continuam os de todas) e em `entregas[]`; e as
 * primeiras contestações na ordem em que chegam (as abertas, e depois as decididas mais recentes). `truncada` diz que alguma lista foi cortada.
 */
function comTetos({ porHabilidade, entregas, contestacoes }: ListasDaFicha): ListasDaFicha & Pick<FichaDoAlunoResponse, 'truncada'> {
  return {
    porHabilidade: porHabilidade.slice(0, MAXIMO_DE_HABILIDADES_NA_ATENCAO).map((parte) => ({ ...parte, atividades: parte.atividades.slice(-MAXIMO_DE_ATIVIDADES_NA_ATENCAO) })),
    entregas: entregas.slice(-MAXIMO_DE_ATIVIDADES_NA_ATENCAO),
    contestacoes: contestacoes.slice(0, MAXIMO_DE_CONTESTACOES_NA_FICHA),
    truncada:
      porHabilidade.length > MAXIMO_DE_HABILIDADES_NA_ATENCAO ||
      porHabilidade.some((parte) => parte.atividades.length > MAXIMO_DE_ATIVIDADES_NA_ATENCAO) ||
      entregas.length > MAXIMO_DE_ATIVIDADES_NA_ATENCAO ||
      contestacoes.length > MAXIMO_DE_CONTESTACOES_NA_FICHA,
  }
}

/** A ficha de quem saiu da turma: só quem é, sem número nenhum (Tech Spec, seção 5, passo 5; regra 20, item 5). */
const fichaDeQuemSaiu = (aluno: FichaDoAlunoResponse['aluno']): FichaDoAlunoResponse => ({ aluno, saiuDaTurma: true, desde: null, porHabilidade: [], entregas: [], motivos: [], contestacoes: [], truncada: false })

/**
 * `GET /v1/turmas/:id/alunos/:alunoId/ficha` (atencao-na-turma, 5.0 e 6.0; RF2, RF5; D88): a ficha de um aluno da turma, para o professor dela. Só o professor com vínculo `confirmado` na turma lê, e só o que é das disciplinas
 * dele ali. A turma que não é dele, a de outra escola, e a pessoa que não é aluno desta turma no ano em curso respondem o mesmo `NAO_ENCONTRADO`.
 *
 * - **A ficha inteira** só com o vínculo de aluno `confirmado` e o usuário ativo. Com o vínculo só `encerrado`, ou o usuário desativado, `saiuDaTurma` e o resto vazio.
 * - **Os motivos são os da lista** (`motivosDosAlunos`), sobre os fatos deste aluno, antes de qualquer teto.
 * - **As contestações** são as do aluno nas atividades dessas disciplinas, sem a justificativa da recusa e sem quem decidiu.
 * - Cada lista tem teto (`comTetos`), e `truncada` diz que alguma foi cortada.
 * - **Nada é gravado**, nem auditoria (a leitura é do professor da própria turma).
 * - Os fatos saem de uma transação `repeatable read, read only`: o acerto e a correção da entrega falam do mesmo instante.
 */
export class FichaService {
  constructor(private readonly banco: Database) {}

  async read(turmaId: string, alunoId: string): Promise<FichaDoAlunoResponse> {
    if (alcanceDe(requestSessao().papel, 'atencao_na_turma', 'ler_ficha') !== 'turma_vinculada') throw new DomainException(ErrorCode.NAO_ENCONTRADO)
    const ficha = await this.banco.transaction(
      async (tx): Promise<FichaDoAlunoResponse> => {
        const desempenho = new DesempenhoRepository(tx)
        const disciplinas = await desempenho.disciplinasDaProfessora(turmaId)
        if (disciplinas.length === 0) throw new DomainException(ErrorCode.NAO_ENCONTRADO)
        const fatos = new AtencaoRepository(tx)
        // A ordem das leituras é a da Tech Spec (seção 5, passo 1): o aluno, as aplicações, os acertos, as tentativas (com o que o limite efetivo pede), o estado dos lotes e as contestações (com as correções do gabarito dos originais).
        const vinculos = await fatos.vinculosDoAluno(turmaId, alunoId)
        const [lido] = vinculos
        if (lido === undefined) throw new DomainException(ErrorCode.NAO_ENCONTRADO)
        const aluno = { id: lido.alunoId, nome: lido.nome }
        const naTurma = vinculos.find((vinculo) => vinculo.estado === 'confirmado' && vinculo.desativadoEm === null)
        if (naTurma === undefined) return fichaDeQuemSaiu(aluno)
        const aplicacoes = await fatos.aplicacoes(turmaId, disciplinas)
        const ids = aplicacoes.map((aplicacao) => aplicacao.id)
        const acertos = await fatos.acertos(turmaId, disciplinas, alunoId)
        const tentativas = await comLimiteEfetivo(tx, aplicacoes, await fatos.tentativas(ids, alunoId))
        const lotes = await fatos.lotesDoAluno(ids, alunoId)
        const contestacoes = await contestacoesDaFicha(tx, aplicacoes, await fatos.contestacoes(ids, alunoId))
        const descricoes = await desempenho.descricoesDasHabilidades(turmaId, disciplinas)
        const atividades = atividadesPorData(aplicacoes)
        return {
          aluno,
          saiuDaTurma: false,
          desde: naTurma.desde.toISOString(),
          motivos: motivosDosAlunos({ alunos: [naTurma], aplicacoes, acertos, tentativas, descricoes }).flatMap((doAluno) => doAluno.motivos),
          ...comTetos({ porHabilidade: porHabilidade(acertos, atividades, descricoes), entregas: entregasDoAluno({ alunoId, desde: naTurma.desde, aplicacoes, atividades, tentativas, lotes }), contestacoes }),
        }
      },
      { isolationLevel: 'repeatable read', accessMode: 'read only' },
    )
    return fichaDoAlunoResponseSchema.parse(ficha)
  }
}
