import { describe, expect, it } from 'vitest'
import type { BolinhaDaFolha } from '@educa/shared'
import { classificarBolinha, decidirQuestao, fracaoEscura } from './bolinhas'
import { BOLINHA_PREENCHIDA_DESDE, BOLINHA_VAZIA_ATE, PISO_DA_PREENCHIDA } from './constantes'

describe('as faixas da bolinha (RF8)', () => {
  it('fronteiras: 0,15 é vazia e 0,16 é dúvida; 0,64 é dúvida e 0,65 é preenchida', () => {
    // Os dois lados de cada número: a fronteira que escorrega para um lado reprova um destes quatro.
    expect(classificarBolinha(0.15)).toBe('vazia')
    expect(classificarBolinha(0.16)).toBe('duvida')
    expect(classificarBolinha(0.64)).toBe('duvida')
    expect(classificarBolinha(0.65)).toBe('preenchida')
  })

  it('os extremos: 0 é vazia e 1 é preenchida', () => {
    expect(classificarBolinha(0)).toBe('vazia')
    expect(classificarBolinha(1)).toBe('preenchida')
  })

  it('a constante de preenchida nunca fica abaixo de 0,60: a calibração da 19.0 não passa do piso', () => {
    // O gerador desenha dúvida até 0,55 (cenarios.md §3); calibrar para 0,55 deixaria a meia-lua passar por letra sem conferência.
    expect(PISO_DA_PREENCHIDA).toBe(0.6)
    expect(BOLINHA_PREENCHIDA_DESDE).toBeGreaterThanOrEqual(PISO_DA_PREENCHIDA)
    expect(BOLINHA_VAZIA_ATE).toBeLessThan(BOLINHA_PREENCHIDA_DESDE)
  })
})

describe('a regra de nunca adivinhar (RF8)', () => {
  it('linha toda vazia: branco, sem conferência', () => {
    expect(decidirQuestao([0, 0.05, 0.15, 0])).toEqual({ resultado: 'branco' })
  })

  it('uma preenchida e as outras vazias: a letra dela, em qualquer coluna', () => {
    expect(decidirQuestao([1, 0, 0, 0])).toEqual({ resultado: 'letra', letra: 'A' })
    expect(decidirQuestao([0, 0.9, 0.1, 0])).toEqual({ resultado: 'letra', letra: 'B' })
    expect(decidirQuestao([0, 0, 0.7, 0])).toEqual({ resultado: 'letra', letra: 'C' })
    expect(decidirQuestao([0, 0, 0, 0.65])).toEqual({ resultado: 'letra', letra: 'D' })
  })

  it('duas preenchidas: conferência', () => {
    expect(decidirQuestao([0.9, 0, 0.9, 0])).toEqual({ resultado: 'conferencia' })
  })

  it('uma preenchida e uma em dúvida: conferência, e não a letra da preenchida', () => {
    expect(decidirQuestao([0.9, 0.4, 0, 0])).toEqual({ resultado: 'conferencia' })
  })

  it('uma só em dúvida, as outras vazias: conferência, e não branco', () => {
    expect(decidirQuestao([0, 0, 0.3, 0])).toEqual({ resultado: 'conferencia' })
  })
})

// A medida da bolinha sobre uma tinta desenhada: a homografia leva o mm da folha a 10 px por mm, com a origem em (ox, oy).
const DEZ_PX_POR_MM = (ox: number, oy: number) => [10, 0, ox, 0, 10, oy, 0, 0] as const
const BOLINHA: BolinhaDaFolha = { linha: 1, alternativa: 0, centroX: 0, centroY: 0, raio: 2.5 }
const LADO = 100

function tintaComDisco(raioPx: number, centroX: number, centroY: number): Uint8Array {
  const tinta = new Uint8Array(LADO * LADO)
  for (let y = 0; y < LADO; y += 1) for (let x = 0; x < LADO; x += 1) if ((x + 0.5 - centroX) ** 2 + (y + 0.5 - centroY) ** 2 <= raioPx ** 2) tinta[y * LADO + x] = 255
  return tinta
}

describe('a fração escura do círculo interno da bolinha (RF8)', () => {
  it('só o círculo de 0,6 do raio conta: um disco de tinta de 0,65 do raio enche a medida, e o contorno de fora dele não pesa', () => {
    // O raio é 2,5 mm = 25 px; o círculo de medida tem 15 px de raio, e o disco de tinta 17 px: a medida é 1. Se a medida
    // fosse o quadrado em volta do círculo, os cantos dele (21 px do centro) cairiam fora do disco e a fração ficaria perto de 0,9.
    const tinta = tintaComDisco(17, 50, 50)
    expect(fracaoEscura(tinta, LADO, LADO, DEZ_PX_POR_MM(50, 50), BOLINHA)).toBeGreaterThan(0.99)
    // E o disco de 10 px, que enche só um terço da área da medida (10² de 15²), mede 0,44.
    expect(fracaoEscura(tintaComDisco(10, 50, 50), LADO, LADO, DEZ_PX_POR_MM(50, 50), BOLINHA)).toBeCloseTo(0.444, 1)
  })

  it('papel em branco mede 0, e a tinta que cobre a imagem toda mede 1', () => {
    expect(fracaoEscura(new Uint8Array(LADO * LADO), LADO, LADO, DEZ_PX_POR_MM(50, 50), BOLINHA)).toBe(0)
    expect(fracaoEscura(new Uint8Array(LADO * LADO).fill(255), LADO, LADO, DEZ_PX_POR_MM(50, 50), BOLINHA)).toBeCloseTo(1, 5)
  })

  it('a cobertura parcial pesa pela metade: a tinta de 128 mede perto de 0,5', () => {
    expect(fracaoEscura(new Uint8Array(LADO * LADO).fill(128), LADO, LADO, DEZ_PX_POR_MM(50, 50), BOLINHA)).toBeCloseTo(0.502, 2)
  })

  it('a bolinha na borda da foto conta só o que cai na imagem, em cada um dos quatro lados, sem pegar o pixel do outro lado da linha', () => {
    // Imagem toda de tinta e a bolinha com o centro na borda: metade do círculo cai fora e vale 0, então a fração é 0,5. Um índice que vaza
    // para a linha de baixo ou de cima (x fora da imagem) leria tinta de onde não há bolinha e subiria acima de 0,5.
    const cheia = new Uint8Array(LADO * LADO).fill(255)
    for (const [ox, oy] of [[0, 50], [LADO, 50], [50, 0], [50, LADO]] as const) {
      expect(fracaoEscura(cheia, LADO, LADO, DEZ_PX_POR_MM(ox, oy), BOLINHA), `centro em (${String(ox)}, ${String(oy)})`).toBeCloseTo(0.5, 1)
    }
  })

  it('a bolinha toda fora da imagem mede 0', () => {
    expect(fracaoEscura(new Uint8Array(LADO * LADO).fill(255), LADO, LADO, DEZ_PX_POR_MM(-200, -200), BOLINHA)).toBe(0)
  })
})
