import { abaixoDaMetade, DomainException, requestSessao, type AcertoNaAtividade, type Database } from '@educa/core'
import { alcanceDe, ErrorCode, evolucaoDaTurmaResponseSchema, MAXIMO_DE_ATIVIDADES_NA_ATENCAO, MAXIMO_DE_HABILIDADES_NA_ATENCAO, PISO_DA_TELA_PROJETADA, pisoDeTres, type EvolucaoDaTurmaResponse, type HabilidadeNaEvolucao } from '@educa/shared'
import { DesempenhoRepository } from '../desempenho/desempenho.repository.js'
import { AtencaoRepository } from './atencao.repository.js'
import { habilidadeDe } from './atencao.service.js'
import { atividadesPorData, type AtividadeDaFicha } from './ficha.service.js'

/** Os acertos de uma habilidade, por atividade: um por aluno corrigido nela. */
type AcertosPorAtividade = ReadonlyMap<string, readonly AcertoNaAtividade[]>

/** Os acertos por habilidade e, em cada uma, por atividade. As habilidades ficam na ordem em que os fatos chegam: a do código, com a linha sem habilidade no fim. */
function porCodigoEAtividade(acertos: readonly AcertoNaAtividade[]): ReadonlyMap<string | null, AcertosPorAtividade> {
  const porCodigo = new Map<string | null, Map<string, AcertoNaAtividade[]>>()
  for (const acerto of acertos) {
    const daHabilidade = porCodigo.get(acerto.codigo) ?? new Map<string, AcertoNaAtividade[]>()
    porCodigo.set(acerto.codigo, daHabilidade)
    const daAtividade = daHabilidade.get(acerto.atividadeId) ?? []
    daHabilidade.set(acerto.atividadeId, daAtividade)
    daAtividade.push(acerto)
  }
  return porCodigo
}

/** Quantos alunos `abaixoDaMetade` marca em cada habilidade, contados numa passada só. A habilidade sem ninguém abaixo não entra no mapa. */
function quantosAbaixoPorCodigo(acertos: readonly AcertoNaAtividade[]): ReadonlyMap<string | null, number> {
  const quantos = new Map<string | null, number>()
  for (const { codigo } of abaixoDaMetade(acertos)) quantos.set(codigo, (quantos.get(codigo) ?? 0) + 1)
  return quantos
}

const soma = (acertos: readonly AcertoNaAtividade[]) => ({
  acertos: acertos.reduce((total, acerto) => total + acerto.acertos, 0),
  total: acertos.reduce((total, acerto) => total + acerto.total, 0),
})

/** O piso do acerto (Tech Spec, seção 5, passo 6): o ponto com menos de 3 corrigidos não mostra acerto nem entra na soma da habilidade. */
const entraNaSoma = (corrigidos: readonly AcertoNaAtividade[]): boolean => corrigidos.length >= PISO_DA_TELA_PROJETADA

interface FatosDaHabilidade {
  readonly codigo: string | null
  readonly acertos: AcertosPorAtividade
  /** Em ordem de data: é a ordem dos pontos. */
  readonly atividades: readonly AtividadeDaFicha[]
  /** Quantos alunos `abaixoDaMetade` marca nesta habilidade. */
  readonly abaixo: number
  readonly descricoes: ReadonlyMap<string, string>
}

/**
 * Uma habilidade da turma. Cada ponto é uma atividade com alguém corrigido nela, e só o de 3 ou mais leva `acertos` e `total`. A habilidade soma **só esses**, e `alunosCorrigidos` dela conta os alunos distintos deles: nem a barra nem a diferença entre
 * ela e os pontos devolve o acerto de 1 ou 2 alunos. `alunosAbaixoDaMetade` vem de **todos** os pontos, e a linha sem habilidade não o leva.
 */
function habilidadeNaEvolucao({ codigo, acertos, atividades, abaixo, descricoes }: FatosDaHabilidade): HabilidadeNaEvolucao {
  const pontos = atividades.flatMap((atividade) => {
    const corrigidos = acertos.get(atividade.id)
    return corrigidos === undefined ? [] : [{ atividade, corrigidos }]
  })
  const somados = pontos.filter((ponto) => entraNaSoma(ponto.corrigidos)).flatMap((ponto) => ponto.corrigidos)
  return {
    habilidade: codigo === null ? null : habilidadeDe(codigo, descricoes),
    alunosCorrigidos: pisoDeTres(new Set(somados.map((acerto) => acerto.alunoId)).size),
    ...(codigo === null ? {} : { alunosAbaixoDaMetade: pisoDeTres(abaixo) }),
    ...(somados.length === 0 ? {} : soma(somados)),
    atividades: pontos.map(({ atividade, corrigidos }) => ({
      id: atividade.id,
      titulo: atividade.titulo,
      data: atividade.data.toISOString(),
      alunosCorrigidos: pisoDeTres(corrigidos.length),
      ...(entraNaSoma(corrigidos) ? soma(corrigidos) : {}),
    })),
  }
}

/**
 * Os tetos da seção 4 da Tech Spec, cortados na saída, **depois** das somas e das contagens: as primeiras habilidades na ordem do código e, em cada uma, as atividades mais recentes (os números dela continuam os de todas). `truncada` diz que alguma lista foi cortada.
 */
function comTetos(porHabilidade: readonly HabilidadeNaEvolucao[]): Pick<EvolucaoDaTurmaResponse, 'porHabilidade' | 'truncada'> {
  return {
    porHabilidade: porHabilidade.slice(0, MAXIMO_DE_HABILIDADES_NA_ATENCAO).map((parte) => ({ ...parte, atividades: parte.atividades.slice(-MAXIMO_DE_ATIVIDADES_NA_ATENCAO) })),
    truncada: porHabilidade.length > MAXIMO_DE_HABILIDADES_NA_ATENCAO || porHabilidade.some((parte) => parte.atividades.length > MAXIMO_DE_ATIVIDADES_NA_ATENCAO),
  }
}

/**
 * `GET /v1/turmas/:id/evolucao` (atencao-na-turma, 7.0; RF3, RF4, RF5; D88): o acerto da turma por habilidade e atividade a atividade, para o professor dela, na tela que se projeta em sala. Só o professor com vínculo `confirmado` na turma lê, e só o que
 * é das disciplinas dele ali; a turma que não é dele, a de outra escola e a inexistente respondem o mesmo `NAO_ENCONTRADO`.
 *
 * - **Nenhum id nem nome de aluno** sai daqui, e toda contagem de alunos passa por `pisoDeTres`.
 * - Entram só os alunos que estão na turma agora, e só lote `aprovada`. `lotesAprovados` conta os lotes da turma nessas disciplinas, quem quer que esteja corrigido neles.
 * - `alunosAbaixoDaMetade` é a regra de `/atencao` (`abaixoDaMetade`) sobre os mesmos fatos.
 * - **Nada é gravado**, nem auditoria: a leitura do professor da própria turma não está entre os casos obrigatórios dela (regra 20, item 10).
 * - Os fatos saem de uma transação `repeatable read, read only`: os números de uma resposta fecham entre si.
 */
export class EvolucaoService {
  constructor(private readonly banco: Database) {}

  async read(turmaId: string): Promise<EvolucaoDaTurmaResponse> {
    if (alcanceDe(requestSessao().papel, 'atencao_na_turma', 'ler_evolucao') !== 'turma_vinculada') throw new DomainException(ErrorCode.NAO_ENCONTRADO)
    const evolucao = await this.banco.transaction(
      async (tx): Promise<EvolucaoDaTurmaResponse> => {
        const desempenho = new DesempenhoRepository(tx)
        const disciplinas = await desempenho.disciplinasDaProfessora(turmaId)
        if (disciplinas.length === 0) throw new DomainException(ErrorCode.NAO_ENCONTRADO)
        const fatos = new AtencaoRepository(tx)
        // A ordem das leituras é a da Tech Spec (seção 5, passo 1): alunos, aplicações e acertos.
        const alunos = await fatos.alunos(turmaId)
        const aplicacoes = await fatos.aplicacoes(turmaId, disciplinas)
        const lidos = await fatos.acertos(turmaId, disciplinas)
        const lotesAprovados = await desempenho.lotesAprovados(turmaId, disciplinas)
        const descricoes = await desempenho.descricoesDasHabilidades(turmaId, disciplinas)
        // Quem saiu da turma não entra em número nenhum (regra 20, item 5).
        const naTurma = new Set(alunos.map((aluno) => aluno.alunoId))
        const acertos = lidos.filter((acerto) => naTurma.has(acerto.alunoId))
        const abaixo = quantosAbaixoPorCodigo(acertos)
        const atividades = atividadesPorData(aplicacoes)
        const porHabilidade = [...porCodigoEAtividade(acertos)].map(([codigo, daHabilidade]) =>
          habilidadeNaEvolucao({ codigo, acertos: daHabilidade, atividades, abaixo: abaixo.get(codigo) ?? 0, descricoes }),
        )
        return { lotesAprovados, ...comTetos(porHabilidade) }
      },
      { isolationLevel: 'repeatable read', accessMode: 'read only' },
    )
    return evolucaoDaTurmaResponseSchema.parse(evolucao)
  }
}
