import { ALTERNATIVAS_POR_QUESTAO, ErrorCode, InvariantException, MARCAS_DA_FOLHA, type MarcaDaFolha, type MarcaGravada } from '@educa/shared'
import { DomainException } from '@educa/core'
import type { OrdemDaProva } from '../minha-atividade/ordem-da-prova.js'

/**
 * As marcas da folha entre a posição do caderno e a numeração original (prova-no-papel, 5.0; Tech Spec §3, "Marcas", e §5, passo 5). **Sem banco e sem sessão**: a leitura e o lançamento à mão (6.0) usam as mesmas contas.
 *
 * A folha e o caderno do aluno seguem a ordem da versão dele; a resposta, a correção e o diagnóstico seguem a numeração original (`resposta_atividade.questao` e `alternativa`). A posição `p` do caderno é a questão `ordem.questoes[p - 1]`, e a
 * letra que está na posição `j` das alternativas dela é a alternativa original `ordem.alternativas[questao - 1][j]` (a mesma conta de `naOrdemDoAluno`). O servidor é quem as leva de uma à outra, e o aparelho do professor nunca vê a versão.
 */

const LETRAS = MARCAS_DA_FOLHA.slice(0, ALTERNATIVAS_POR_QUESTAO)

/** Como uma marca fica na linha de `resposta_atividade`: a questão e a alternativa **originais**, sem origem nem autor (quem grava os acrescenta). Branco e anulada não têm alternativa; só a anulada tem `anulada`. */
export interface RespostaNaNumeracaoOriginal {
  readonly questao: number
  readonly alternativa: number | null
  readonly anulada: boolean
  /** A dúvida que o professor resolveu na tela (`conferida` da marca lida): é o que separa a origem `conferida` da `leitura`. O lançamento à mão não a tem, e fica `false`. */
  readonly conferida: boolean
}

/** Uma marca na posição do caderno, como a folha a lê. `conferida` só existe na entrada da leitura. */
export interface MarcaNaPosicao {
  readonly posicao: number
  readonly marca: MarcaDaFolha
  readonly conferida?: boolean
}

/** A linha gravada, como a leitura do repository a devolve: só o que a conta precisa. */
export interface RespostaGravada {
  readonly questao: number
  readonly alternativa: number | null
  readonly anulada: boolean
}

/**
 * As marcas da posição do caderno levadas à numeração original, na ordem das posições. **Posição que a prova não tem** (maior que as questões da versão) é `ENTRADA_INVALIDA`: o corpo é do professor, mas a prova é a do servidor, e
 * a folha de 20 linhas serve a prova de 5 questões. Nada é gravado com uma posição fora.
 */
export function paraANumeracaoOriginal(marcas: readonly MarcaNaPosicao[], ordem: OrdemDaProva): RespostaNaNumeracaoOriginal[] {
  return [...marcas]
    .sort((a, b) => a.posicao - b.posicao)
    .map(({ posicao, marca, conferida }): RespostaNaNumeracaoOriginal => {
      const questao = ordem.questoes[posicao - 1]
      if (questao === undefined) throw new DomainException(ErrorCode.ENTRADA_INVALIDA)
      if (marca === 'branco' || marca === 'anulada') return { questao, alternativa: null, anulada: marca === 'anulada', conferida: conferida === true }
      const alternativas = ordem.alternativas[questao - 1]
      const alternativa = alternativas?.[LETRAS.indexOf(marca)]
      if (alternativa === undefined) throw new InvariantException('ordem da prova sem as alternativas da questão')
      return { questao, alternativa, anulada: false, conferida: conferida === true }
    })
}

/** As linhas gravadas levadas de volta à posição do caderno, na ordem das posições: o que o `409` mostra e o que a comparação confere. Linha cuja questão a versão não tem é defeito dos dados. */
export function paraAPosicaoDoCaderno(linhas: readonly RespostaGravada[], ordem: OrdemDaProva): MarcaGravada[] {
  return linhas
    .map(({ questao, alternativa, anulada }): MarcaGravada => {
      const posicao = ordem.questoes.indexOf(questao) + 1
      if (posicao === 0) throw new InvariantException('resposta de questão que a versão não tem')
      if (anulada) return { posicao, marca: 'anulada' }
      if (alternativa === null) return { posicao, marca: 'branco' }
      const indice = ordem.alternativas[questao - 1]?.indexOf(alternativa) ?? -1
      const letra = LETRAS[indice]
      if (letra === undefined) throw new InvariantException('resposta com alternativa que a versão não tem')
      return { posicao, marca: letra }
    })
    .sort((a, b) => a.posicao - b.posicao)
}

/**
 * As duas leituras têm as mesmas marcas: as mesmas posições, com as mesmas letras, brancos e anuladas. **A origem não conta** (`conferida` ou `leitura`, e a `manual` de quem lançou à mão): a folha lida de novo, ou o lançamento à mão das mesmas letras, não
 * muda nada, nem a origem que já estava (Tech Spec §5, passo 5). Duas listas na mesma ordem de posições, sem posição repetida.
 */
export function mesmasMarcas(a: readonly MarcaNaPosicao[], b: readonly MarcaNaPosicao[]): boolean {
  if (a.length !== b.length) return false
  const sortByPosicao = (marcas: readonly MarcaNaPosicao[]): MarcaNaPosicao[] => [...marcas].sort((x, y) => x.posicao - y.posicao)
  const segundas = sortByPosicao(b)
  return sortByPosicao(a).every((marca, indice) => marca.posicao === segundas[indice]?.posicao && marca.marca === segundas[indice]?.marca)
}
