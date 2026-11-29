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

/**
 * A ordem de cada versão, de 1 a `versoes`, no formato de `tentativa_atividade.ordem`. **Sempre uma ordem**, também sem embaralhar (`versao_da_prova.ordem` não é nulo): a versão que não embaralha é a original,
 * e o sorteador nem é chamado.
 */
export function ordensDasVersoes(versoes: number, total: number, embaralhar: Embaralhar, sortear: Sorteador): { readonly numero: number; readonly ordem: OrdemDaProva }[] {
  return Array.from({ length: versoes }, (_, indice) => ({ numero: indice + 1, ordem: sortearOrdem(total, embaralhar, sortear) ?? ordemOriginal(total) }))
}
