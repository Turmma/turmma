import type { Rubrica } from '@educa/shared'
import { normalize } from './text.js'

/**
 * A lista **fechada** do juízo sobre a pessoa: esforço, capricho, dedicação e preguiça, com o adjetivo que diz o mesmo de alguém. "dedicado" fica fora de propósito: "um parágrafo dedicado à conclusão" fala do texto. Escritas
 * como `normalize` as deixa (sem acento, minúsculas); o plural em "s" a expressão acrescenta.
 */
export const PALAVRAS_DE_JUIZO_SOBRE_A_PESSOA = ['esforco', 'esforcado', 'esforcada', 'capricho', 'caprichado', 'caprichada', 'caprichoso', 'caprichosa', 'dedicacao', 'preguica', 'preguicoso', 'preguicosa'] as const

const JUIZO_SOBRE_A_PESSOA = new RegExp(String.raw`\b(${PALAVRAS_DE_JUIZO_SOBRE_A_PESSOA.join('|')})s?\b`)

const repete = (textos: readonly string[]): boolean => new Set(textos.map(normalize)).size !== textos.length

/** Os nomes que o **professor** deu (no cartão Rubrica): o modelo os copia, e quem confere a cópia é a tarefa. */
export interface NomesDoProfessor {
  readonly criterios?: boolean
  readonly niveis?: boolean
}

/**
 * O que se confere na rubrica que um **modelo** escreveu, além do esquema (assistente-e-papel-na-discursiva; Tech Spec §8): nada repetido e nenhum juízo sobre a pessoa. A rubrica descreve o texto, nunca quem o escreveu
 * (D55; regra 70, item 7). A do professor, escrita à mão, não passa por aqui, e pelo mesmo motivo a lista de juízo não olha
 * o nome de critério ou de nível que o professor deu (`doProfessor`): "Força de esforço" num critério dele não é saída de IA.
 *
 * Devolve os problemas em texto fixo, que volta ao modelo na repetição. O vazio o esquema já recusa.
 */
export function problemasDaRubricaGerada(rubrica: Rubrica, onde: string, doProfessor: NomesDoProfessor = {}): string[] {
  const problemas: string[] = []
  if (repete(rubrica.criterios.map((criterio) => criterio.nome))) problemas.push(`${onde}: dois critérios da rubrica têm o mesmo nome.`)
  if (rubrica.criterios.some((criterio) => repete(criterio.niveis.map((nivel) => nivel.nome)))) problemas.push(`${onde}: dois níveis do mesmo critério têm o mesmo nome.`)
  if (rubrica.criterios.some((criterio) => repete(criterio.niveis.map((nivel) => nivel.descricao)))) problemas.push(`${onde}: dois níveis do mesmo critério têm a mesma descrição.`)
  const textos = rubrica.criterios.flatMap((criterio) => [
    ...(doProfessor.criterios === true ? [] : [criterio.nome]),
    ...criterio.niveis.flatMap((nivel) => [...(doProfessor.niveis === true ? [] : [nivel.nome]), nivel.descricao]),
  ])
  if (textos.some((texto) => JUIZO_SOBRE_A_PESSOA.test(normalize(texto)))) problemas.push(`${onde}: a rubrica descreve o que o texto apresenta, e não fala de esforço, capricho, dedicação nem preguiça de quem escreveu.`)
  return problemas
}
