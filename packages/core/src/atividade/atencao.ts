import { MINIMO_DE_ATIVIDADES_NA_HABILIDADE, MINIMO_DE_QUESTOES_NA_HABILIDADE, type EstadoDeAtividadeAplicada } from '@educa/shared'

/**
 * A regra da D88, em funções puras (atencao-na-turma, 1.0; Tech Spec, seções 1 e 5, passos 2 e 3): recebem os fatos já lidos e não tocam o banco. **O escopo
 * (escola, ano, turma, disciplinas da professora) e o que entra nos fatos (só lote aprovado) são de quem as chama.** Nada daqui é nota, posição nem texto sobre aluno.
 */

/** O acerto de um aluno numa habilidade, numa aplicação. `atividadeId` é a atividade (o artefato original): a adaptada e a segunda chamada trazem o mesmo. */
export interface AcertoNaAtividade {
  readonly alunoId: string
  /** `null` é a questão sem habilidade. */
  readonly codigo: string | null
  readonly atividadeId: string
  readonly acertos: number
  readonly total: number
}

export interface HabilidadeAbaixoDaMetade {
  readonly alunoId: string
  readonly codigo: string
  readonly acertos: number
  readonly total: number
  /** Quantas atividades distintas somam o `total`. */
  readonly atividades: number
}

interface SomaDaHabilidade {
  acertos: number
  total: number
  readonly atividades: Set<string>
}

/**
 * Quem acertou **menos** da metade numa habilidade, por aluno e habilidade com código, somando os fatos: vale com pelo menos 2 atividades distintas e 4 questões (D88).
 * A questão sem habilidade não é habilidade e não entra. Exatamente a metade não é abaixo dela.
 */
export function abaixoDaMetade(fatos: readonly AcertoNaAtividade[]): HabilidadeAbaixoDaMetade[] {
  const porAluno = new Map<string, Map<string, SomaDaHabilidade>>()
  for (const fato of fatos) {
    if (fato.codigo === null) continue
    const doAluno = porAluno.get(fato.alunoId) ?? new Map<string, SomaDaHabilidade>()
    porAluno.set(fato.alunoId, doAluno)
    const soma = doAluno.get(fato.codigo) ?? { acertos: 0, total: 0, atividades: new Set<string>() }
    doAluno.set(fato.codigo, soma)
    soma.acertos += fato.acertos
    soma.total += fato.total
    soma.atividades.add(fato.atividadeId)
  }
  return [...porAluno].flatMap(([alunoId, doAluno]) =>
    [...doAluno]
      .map(([codigo, soma]) => ({ alunoId, codigo, acertos: soma.acertos, total: soma.total, atividades: soma.atividades.size }))
      .filter(
        (habilidade) =>
          habilidade.atividades >= MINIMO_DE_ATIVIDADES_NA_HABILIDADE &&
          habilidade.total >= MINIMO_DE_QUESTOES_NA_HABILIDADE &&
          habilidade.acertos * 2 < habilidade.total,
      ),
  )
}

/** Uma aplicação de uma atividade à turma. */
export interface AplicacaoDaAtividade {
  readonly atividadeId: string
  readonly estado: EstadoDeAtividadeAplicada
  readonly aplicadaEm: Date
  /** Preenchido na segunda chamada: o id da aplicação original. */
  readonly segundaChamadaDe: string | null
}

// `switch` sem `default`: um estado novo deixa de compilar aqui, em vez de cair em "não está aberta".
function estaAberta(estado: EstadoDeAtividadeAplicada): boolean {
  switch (estado) {
    case 'aberta':
      return true
    case 'encerrada':
      return false
  }
}

const foraDasSegundasChamadas = (aplicacoes: readonly AplicacaoDaAtividade[]): AplicacaoDaAtividade[] => aplicacoes.filter((aplicacao) => aplicacao.segundaChamadaDe === null)

/** As atividades aplicadas `desde` um instante: alguma aplicação dela fora das segundas chamadas foi aplicada nesse instante ou depois. Devolve os ids das atividades. */
export function atividadesAplicadasDesde(aplicacoes: readonly AplicacaoDaAtividade[], desde: Date): ReadonlySet<string> {
  return new Set(foraDasSegundasChamadas(aplicacoes).filter((aplicacao) => aplicacao.aplicadaEm.getTime() >= desde.getTime()).map((aplicacao) => aplicacao.atividadeId))
}

/**
 * As atividades **devidas** por um aluno que está na turma `desde` um instante (D88): aplicada desde então (`atividadesAplicadasDesde`), e nenhuma aplicação dela fora das segundas chamadas está aberta. A segunda
 * chamada não conta, nem pela data nem por estar aberta. Devolve os ids das atividades.
 */
export function atividadesDevidas(aplicacoes: readonly AplicacaoDaAtividade[], desde: Date): ReadonlySet<string> {
  const abertas = new Set(foraDasSegundasChamadas(aplicacoes).filter((aplicacao) => estaAberta(aplicacao.estado)).map((aplicacao) => aplicacao.atividadeId))
  return new Set([...atividadesAplicadasDesde(aplicacoes, desde)].filter((atividadeId) => !abertas.has(atividadeId)))
}
