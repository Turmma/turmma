import { ALTERNATIVAS_POR_QUESTAO, InvariantException, type Embaralhar } from '@educa/shared'
import { sortearOrdem, type OrdemDaProva, type Sorteador } from '../minha-atividade/ordem-da-prova.js'

/**
 * As versões do caderno e quem recebe qual (prova-no-papel, 2.0; RF1; Tech Spec §5, passo 1). Sem banco: recebe o sorteador, e o teste injeta a sequência que quer.
 */

/** Fisher–Yates com o sorteador dado: a lista na ordem sorteada, sem mexer na de entrada. */
export function embaralharLista<T>(itens: readonly T[], sortear: Sorteador): T[] {
  const lista = [...itens]
  for (let posicao = lista.length - 1; posicao > 0; posicao -= 1) {
    const outra = sortear(posicao + 1)
    ;[lista[posicao], lista[outra]] = [lista[outra] as T, lista[posicao] as T]
  }
  return lista
}

/**
 * Cada aluno recebe uma versão por **rodízio sobre a lista embaralhada**: a diferença entre a versão com mais folhas e a com menos é de no máximo uma (4 versões e 30 alunos: 8, 8, 7, 7). Um sorteio independente por aluno
 * daria 12 numa versão e 3 noutra, e dois alunos lado a lado com o mesmo caderno é justamente o que a prova no papel quer evitar.
 */
export function distribuirEmRodizio(alunoIds: readonly string[], versoes: number, sortear: Sorteador): { readonly alunoId: string; readonly versao: number }[] {
  return embaralharLista(alunoIds, sortear).map((alunoId, posicao) => ({ alunoId, versao: (posicao % versoes) + 1 }))
}

/** As versões do pedido do papel: o contrato as exige (1 a 4) e o banco as confere (`atividade_aplicada_versoes_do_modo`); chegar sem elas é defeito do código, não entrada do professor. */
export function versoesDoPapel(versoes: number | undefined): number {
  if (versoes === undefined) throw new InvariantException('prova no papel sem versões')
  return versoes
}

/** A ordem original: as questões de 1 a `total` e as alternativas na ordem em que foram escritas. É a de quem não embaralha. */
export function ordemOriginal(total: number): OrdemDaProva {
  return {
    questoes: Array.from({ length: total }, (_, indice) => indice + 1),
    alternativas: Array.from({ length: total }, () => Array.from({ length: ALTERNATIVAS_POR_QUESTAO }, (_, indice) => indice)),
  }
}

/** Quantas vezes se sorteia de novo a ordem que saiu igual a uma versão anterior, antes de desistir (Tech Spec §5, passo 1). */
export const TENTATIVAS_DE_ORDEM_DISTINTA = 64

const fatorial = (n: number): number => (n <= 1 ? 1 : n * fatorial(n - 1))

/**
 * Quantas ordens distintas o embaralhar permite para `total` questões: **1** sem embaralhar nada; só as questões, `total!` (1 questão tem uma ordem, 2 têm duas); com as alternativas, `24 ** total` vezes isso, e nunca menos de 24 (4 alternativas,
 * 4! = 24 permutações por questão). É o teto de versões que a aplicação aceita: versões iguais são a mesma prova, e a prova no papel quer o colega do lado com outro caderno.
 */
export function ordensPossiveis(total: number, embaralhar: Embaralhar): number {
  if (!embaralhar.questoes && !embaralhar.alternativas) return 1
  return (embaralhar.questoes ? fatorial(total) : 1) * (embaralhar.alternativas ? fatorial(ALTERNATIVAS_POR_QUESTAO) ** total : 1)
}

const mesmaOrdem = (a: OrdemDaProva, b: OrdemDaProva): boolean => JSON.stringify(a) === JSON.stringify(b)

/**
 * A ordem de cada versão, de 1 a `versoes`, no formato de `tentativa_atividade.ordem`. **Sempre uma ordem**, também sem embaralhar (`versao_da_prova.ordem` não é nulo): a versão que não embaralha é a original,
 * e o sorteador nem é chamado. **As ordens são distintas entre si** (questões e alternativas): a sorteada igual a uma anterior é sorteada de novo, até `TENTATIVAS_DE_ORDEM_DISTINTA` vezes, e depois disso (ou com mais versões que
 * `ordensPossiveis`, que o aplicar já recusou) é `InvariantException`: nunca se grava um caderno repetido.
 */
export function ordensDasVersoes(versoes: number, total: number, embaralhar: Embaralhar, sortear: Sorteador): { readonly numero: number; readonly ordem: OrdemDaProva }[] {
  if (versoes > ordensPossiveis(total, embaralhar)) throw new InvariantException('mais versões que ordens possíveis')
  const sorteada = (): OrdemDaProva => sortearOrdem(total, embaralhar, sortear) ?? ordemOriginal(total)
  const feitas: { readonly numero: number; readonly ordem: OrdemDaProva }[] = []
  for (let numero = 1; numero <= versoes; numero += 1) {
    let ordem = sorteada()
    for (let repeticao = 0; feitas.some((feita) => mesmaOrdem(feita.ordem, ordem)); repeticao += 1) {
      if (repeticao >= TENTATIVAS_DE_ORDEM_DISTINTA) throw new InvariantException('ordem da versão repetida')
      ordem = sorteada()
    }
    feitas.push({ numero, ordem })
  }
  return feitas
}
