import type { BolinhaDaFolha } from '@educa/shared'
import { BOLINHA_PREENCHIDA_DESDE, BOLINHA_VAZIA_ATE, RAIO_DA_MEDIDA_EM_RAZAO_DO_RAIO } from './constantes'
import { aplicarHomografia, type Homografia } from './homografia'

export type Letra = 'A' | 'B' | 'C' | 'D'
const LETRAS: readonly Letra[] = ['A', 'B', 'C', 'D']

export type ClasseDaBolinha = 'vazia' | 'duvida' | 'preenchida'

/** O que a leitura entende de uma questão: uma letra, o branco, ou "o professor confere" (RF8). */
export type ResultadoDaQuestao = { readonly resultado: 'letra'; readonly letra: Letra } | { readonly resultado: 'branco' } | { readonly resultado: 'conferencia' }

/** Vazia até `BOLINHA_VAZIA_ATE`, preenchida a partir de `BOLINHA_PREENCHIDA_DESDE`, e entre as duas, dúvida. */
export function classificarBolinha(fracaoEscura: number): ClasseDaBolinha {
  if (fracaoEscura <= BOLINHA_VAZIA_ATE) return 'vazia'
  if (fracaoEscura >= BOLINHA_PREENCHIDA_DESDE) return 'preenchida'
  return 'duvida'
}

/**
 * A regra de nunca adivinhar (RF8): uma preenchida e as outras vazias é a letra; nenhuma preenchida e nenhuma em dúvida é o branco, sem
 * conferência; qualquer dúvida, ou duas preenchidas, vai à conferência.
 */
export function decidirQuestao(fracoes: readonly number[]): ResultadoDaQuestao {
  const classes = fracoes.map(classificarBolinha)
  if (classes.includes('duvida')) return { resultado: 'conferencia' }
  const preenchidas = classes.flatMap((classe, i) => (classe === 'preenchida' ? [i] : []))
  if (preenchidas.length === 0) return { resultado: 'branco' }
  const unica = preenchidas[0]
  if (preenchidas.length > 1 || unica === undefined) return { resultado: 'conferencia' }
  return { resultado: 'letra', letra: LETRAS[unica] as Letra }
}

/** O passo da grade de amostras dentro do círculo, em mm: perto de 300 pontos numa bolinha de 5 mm. */
const PASSO_DA_AMOSTRA_MM = 0.12

/** Os deslocamentos (mm) dentro do círculo de medida de uma bolinha de raio `raio`: sempre os mesmos, para a medida repetir. */
function deslocamentosDoCirculo(raio: number): ReadonlyArray<readonly [number, number]> {
  const medida = raio * RAIO_DA_MEDIDA_EM_RAZAO_DO_RAIO
  const saida: Array<readonly [number, number]> = []
  for (let dy = -medida; dy <= medida; dy += PASSO_DA_AMOSTRA_MM) {
    for (let dx = -medida; dx <= medida; dx += PASSO_DA_AMOSTRA_MM) {
      if (dx * dx + dy * dy <= medida * medida) saida.push([dx, dy])
    }
  }
  return saida
}

/** A cobertura média de tinta (0 a 1) no círculo interno da bolinha, depois de levar cada ponto da folha à foto pela homografia. */
export function fracaoEscura(tinta: Uint8Array, largura: number, altura: number, h: Homografia, bolinha: BolinhaDaFolha): number {
  const pontos = deslocamentosDoCirculo(bolinha.raio)
  let tintaTotal = 0
  for (const [dx, dy] of pontos) {
    const p = aplicarHomografia(h, bolinha.centroX + dx, bolinha.centroY + dy)
    const x = Math.floor(p.x)
    const y = Math.floor(p.y)
    if (x >= 0 && y >= 0 && x < largura && y < altura) tintaTotal += tinta[y * largura + x] as number
  }
  return tintaTotal / 255 / pontos.length
}
