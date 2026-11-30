import type { BolinhaDaFolha } from '@educa/shared'
import { BOLINHA_PREENCHIDA_DESDE, BOLINHA_VAZIA_ATE, RAIO_DA_MEDIDA_EM_RAZAO_DO_RAIO, RAIO_DO_DISCO_DO_FECHAMENTO_EM_RAZAO_DO_RAIO } from './constantes'
import { aplicarHomografia, type Homografia, type Ponto } from './homografia'
import { closeTinta } from './tinta'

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

/** A fatia da foto em que se mede uma bolinha: a cobertura de tinta fechada, com a origem dela na foto. */
interface Janela {
  readonly pixels: Uint8Array
  readonly largura: number
  readonly altura: number
  readonly x0: number
  readonly y0: number
}

/**
 * O fechamento da tinta de uma bolinha (Tech Spec §5.4): feito só no disco de `RAIO_DO_DISCO_DO_FECHAMENTO_EM_RAZAO_DO_RAIO` do raio dela, no ponto onde o registro a põe,
 * e não na foto inteira. O contorno impresso fica de fora do disco: com ele dentro, o fechamento fundia a meia-lua com o contorno e a meia-lua de 0,55 media mais que 0,65.
 */
function janelaFechada(tinta: Uint8Array, largura: number, altura: number, centro: Ponto, raioDoDisco: number, raioDoFechamento: number): Janela {
  const meia = Math.ceil(raioDoDisco + raioDoFechamento) + 1
  const lado = 2 * meia + 1
  const x0 = Math.floor(centro.x) - meia
  const y0 = Math.floor(centro.y) - meia
  const pixels = new Uint8Array(lado * lado)
  for (let j = 0; j < lado; j += 1) {
    for (let i = 0; i < lado; i += 1) {
      const x = x0 + i
      const y = y0 + j
      if (x < 0 || y < 0 || x >= largura || y >= altura || Math.hypot(x + 0.5 - centro.x, y + 0.5 - centro.y) > raioDoDisco) continue
      pixels[j * lado + i] = tinta[y * largura + x] as number
    }
  }
  return { pixels: closeTinta(pixels, lado, lado, raioDoFechamento), largura: lado, altura: lado, x0, y0 }
}

/** Os pixels por mm da folha na foto, no ponto (x, y) da folha: a média dos dois eixos. */
function escalaNoPonto(h: Homografia, x: number, y: number): number {
  const a = aplicarHomografia(h, x, y)
  const b = aplicarHomografia(h, x + 1, y)
  const c = aplicarHomografia(h, x, y + 1)
  return (Math.hypot(b.x - a.x, b.y - a.y) + Math.hypot(c.x - a.x, c.y - a.y)) / 2
}

/**
 * A cobertura média de tinta (0 a 1) no círculo interno da bolinha, depois de levar cada ponto da folha à foto pela homografia e somar o `deslocamento`
 * (em pixels da foto) que o registro local da linha achou para a bolinha. Com `raioDoFechamento` (em pixels), a tinta passa antes pelo fechamento do disco da bolinha.
 */
export function fracaoEscura(tinta: Uint8Array, largura: number, altura: number, h: Homografia, bolinha: BolinhaDaFolha, deslocamento: Ponto = { x: 0, y: 0 }, raioDoFechamento = 0): number {
  const pontos = deslocamentosDoCirculo(bolinha.raio)
  let janela: Janela = { pixels: tinta, largura, altura, x0: 0, y0: 0 }
  if (raioDoFechamento > 0) {
    const centro = aplicarHomografia(h, bolinha.centroX, bolinha.centroY)
    const raioDoDisco = RAIO_DO_DISCO_DO_FECHAMENTO_EM_RAZAO_DO_RAIO * bolinha.raio * escalaNoPonto(h, bolinha.centroX, bolinha.centroY)
    janela = janelaFechada(tinta, largura, altura, { x: centro.x + deslocamento.x, y: centro.y + deslocamento.y }, raioDoDisco, raioDoFechamento)
  }
  let tintaTotal = 0
  for (const [dx, dy] of pontos) {
    const p = aplicarHomografia(h, bolinha.centroX + dx, bolinha.centroY + dy)
    const x = Math.floor(p.x + deslocamento.x) - janela.x0
    const y = Math.floor(p.y + deslocamento.y) - janela.y0
    if (x >= 0 && y >= 0 && x < janela.largura && y < janela.altura) tintaTotal += janela.pixels[y * janela.largura + x] as number
  }
  return tintaTotal / 255 / pontos.length
}
