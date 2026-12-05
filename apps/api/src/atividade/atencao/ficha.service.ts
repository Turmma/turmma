import { atividadesAplicadasDesde, atividadesDevidas, DomainException, requestSessao, type AcertoNaAtividade, type Database } from '@educa/core'
import { alcanceDe, ErrorCode, fichaDoAlunoResponseSchema, type CorrecaoDaEntregaNaFicha, type EntregaNaFicha, type FichaDoAlunoResponse, type SituacaoDaEntregaNaFicha } from '@educa/shared'
import { DesempenhoRepository } from '../desempenho/desempenho.repository.js'
import { AtencaoRepository, type AplicacaoDaTurma, type LoteDoAluno } from './atencao.repository.js'
import { comLimiteEfetivo, entregaDe, entregas, habilidadeDe, motivosDosAlunos, type TentativaComLimite } from './atencao.service.js'

/** Uma atividade na ficha: o artefato original, com o título dele e a data, a menor `aplicada_em` fora das segundas chamadas. */
interface AtividadeDaFicha {
  readonly id: string
  readonly titulo: string
  readonly data: Date
}

/** As atividades aplicadas à turma, na ordem da data delas. Recebe as aplicações da mais antiga para a mais nova (a ordem de `aplicacoes`). */
function atividadesPorData(aplicacoes: readonly AplicacaoDaTurma[]): AtividadeDaFicha[] {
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

/** A ficha de quem saiu da turma: só quem é, sem número nenhum (Tech Spec, seção 5, passo 5; regra 20, item 5). */
const fichaDeQuemSaiu = (aluno: FichaDoAlunoResponse['aluno']): FichaDoAlunoResponse => ({ aluno, saiuDaTurma: true, desde: null, porHabilidade: [], entregas: [], motivos: [], contestacoes: [], truncada: false })

/**
 * `GET /v1/turmas/:id/alunos/:alunoId/ficha` (atencao-na-turma, 5.0; RF2, RF5; D88): a ficha de um aluno da turma, para o professor dela. Só o professor com vínculo `confirmado` na turma lê, e só o que é das disciplinas
 * dele ali. A turma que não é dele, a de outra escola, e a pessoa que não é aluno desta turma no ano em curso respondem o mesmo `NAO_ENCONTRADO`.
 *
 * - **A ficha inteira** só com o vínculo de aluno `confirmado` e o usuário ativo. Com o vínculo só `encerrado`, ou o usuário desativado, `saiuDaTurma` e o resto vazio.
 * - **Os motivos são os da lista** (`motivosDosAlunos`), sobre os fatos deste aluno.
 * - **Nada é gravado**, nem auditoria (a leitura é do professor da própria turma). `contestacoes` sai vazia até a 6.0.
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
        // A ordem das leituras é a da Tech Spec (seção 5, passo 1): o aluno, as aplicações, os acertos, as tentativas (com o que o limite efetivo pede) e o estado dos lotes.
        const vinculos = await fatos.vinculosDoAluno(turmaId, alunoId)
        const [lido] = vinculos
        if (lido === undefined) throw new DomainException(ErrorCode.NAO_ENCONTRADO)
        const aluno = { id: lido.alunoId, nome: lido.nome }
        const naTurma = vinculos.find((vinculo) => vinculo.estado === 'confirmado' && vinculo.desativadoEm === null)
        if (naTurma === undefined) return fichaDeQuemSaiu(aluno)
        const aplicacoes = await fatos.aplicacoes(turmaId, disciplinas)
        const ids = aplicacoes.map((aplicacao) => aplicacao.id)
        const acertos = await fatos.acertos(turmaId, disciplinas, alunoId)
        const tentativas = await comLimiteEfetivo(tx, aplicacoes, await fatos.tentativas(ids))
        const lotes = await fatos.lotesDoAluno(ids, alunoId)
        const descricoes = await desempenho.descricoesDasHabilidades(turmaId, disciplinas)
        const atividades = atividadesPorData(aplicacoes)
        return {
          aluno,
          saiuDaTurma: false,
          desde: naTurma.desde.toISOString(),
          porHabilidade: porHabilidade(acertos, atividades, descricoes),
          entregas: entregasDoAluno({ alunoId, desde: naTurma.desde, aplicacoes, atividades, tentativas, lotes }),
          motivos: motivosDosAlunos({ alunos: [naTurma], aplicacoes, acertos, tentativas, descricoes }).flatMap((doAluno) => doAluno.motivos),
          contestacoes: [],
          truncada: false,
        }
      },
      { isolationLevel: 'repeatable read', accessMode: 'read only' },
    )
    return fichaDoAlunoResponseSchema.parse(ficha)
  }
}
