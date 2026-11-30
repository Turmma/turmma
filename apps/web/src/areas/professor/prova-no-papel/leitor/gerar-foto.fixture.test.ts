import { geometriaDaFolha } from '@educa/shared'
import { describe, expect, it } from 'vitest'
import { CONTORNO, GRAFITE, MESA, PAPEL, TINTA_IMPRESSA, esperadoDaQuestao } from './folha-desenhada'
import { generateFotoDeTeste } from './gerar-foto.fixture'
import { fracaoEscura } from './bolinhas'
import { homografiaDeQuatroPontos } from './homografia'
import { acharMarcasDeCanto } from './marcas-de-canto'
import { medirTinta } from './tinta'
import { luzDoPapel } from './imagem'

const CODIGO = 'A1B2C3D4E5F6'
const MARCAS = [[{ alternativa: 0, fracao: 1 }], [{ alternativa: 2, fracao: 0.4 }]]

describe('o gerador de fotos de teste', () => {
  it('a mesma semente dá a mesma imagem, e duas sementes dão imagens diferentes', () => {
    const pedido = { codigo: CODIGO, marcas: MARCAS, deformacao: { rotacaoGraus: 4, ruido: 6 }, seed: 11 }
    const a = generateFotoDeTeste(pedido)
    const b = generateFotoDeTeste(pedido)
    const outra = generateFotoDeTeste({ ...pedido, seed: 12 })
    expect(Buffer.from(b.pixels).equals(Buffer.from(a.pixels))).toBe(true)
    expect(Buffer.from(outra.pixels).equals(Buffer.from(a.pixels))).toBe(false)
  })

  it('o tamanho da foto é o pedido, e o padrão é de retrato', () => {
    const padrao = generateFotoDeTeste({ codigo: CODIGO, marcas: MARCAS, seed: 1 })
    expect(padrao.pixels).toHaveLength(padrao.largura * padrao.altura)
    expect(padrao.altura).toBeGreaterThan(padrao.largura)
    const pequena = generateFotoDeTeste({ codigo: CODIGO, marcas: MARCAS, seed: 1, larguraPx: 300, alturaPx: 400 })
    expect([pequena.largura, pequena.altura, pequena.pixels.length]).toEqual([300, 400, 120_000])
  })

  it('a fração pedida é a fração que o gerador desenha no círculo interno, sem o fechamento da tinta, a menos de 0,06 na meia-lua e de 0,08 na rasura (de 0,35 a 0,55)', () => {
    // Sem o fechamento: ele engorda a rasura de propósito (a rasura com o fechamento é provada pelas 80 com dúvida a 3072, `conjunto-gerado-a-n.test.ts`); aqui se mede só o que o gerador pinta.
    const fracoes = [0.35, 0.4, 0.45, 0.5, 0.55]
    const marcas = fracoes.flatMap((fracao) => [[{ alternativa: 1, fracao }], [{ alternativa: 3, fracao, forma: 'rasura' as const }]])
    const foto = generateFotoDeTeste({ codigo: CODIGO, marcas, seed: 3 })
    const tinta = medirTinta(foto)
    const [cantoDeCima, cantoDeCimaALado, cantoDeBaixoALado, cantoDeBaixo] = acharMarcasDeCanto(tinta, foto.largura, foto.altura) ?? []
    if (cantoDeCima === undefined || cantoDeCimaALado === undefined || cantoDeBaixoALado === undefined || cantoDeBaixo === undefined) throw new Error('sem as quatro marcas')
    const geometria = geometriaDaFolha(marcas.length)
    const [cimaEsquerda, cimaDireita, baixoEsquerda, baixoDireita] = geometria.marcasDeCanto
    const centro = (m: typeof cimaEsquerda): { x: number; y: number } => ({ x: m.x + m.largura / 2, y: m.y + m.altura / 2 })
    const h = homografiaDeQuatroPontos([centro(cimaEsquerda), centro(cimaDireita), centro(baixoDireita), centro(baixoEsquerda)], [cantoDeCima, cantoDeCimaALado, cantoDeBaixoALado, cantoDeBaixo])
    if (h === undefined) throw new Error('sem homografia')
    fracoes.forEach((pedida, k) => {
      for (const [i, alternativa] of [[2 * k, 1], [2 * k + 1, 3]] as const) {
        const bolinha = geometria.bolinhas.find((b) => b.linha === i + 1 && b.alternativa === alternativa)
        if (bolinha === undefined) throw new Error('sem bolinha')
        expect(Math.abs(fracaoEscura(tinta, foto.largura, foto.altura, h, bolinha, { x: 0, y: 0 }, 0) - pedida), `questão ${String(i + 1)}`).toBeLessThan(i % 2 === 0 ? 0.06 : 0.08)
      }
    })
  })

  it('o esperado vem do desenho: branco, letra, duas cheias, fração em dúvida e rasura', () => {
    expect(esperadoDaQuestao([])).toEqual({ resultado: 'branco' })
    expect(esperadoDaQuestao([{ alternativa: 2, fracao: 1 }])).toEqual({ resultado: 'letra', alternativa: 2 })
    expect(esperadoDaQuestao([{ alternativa: 0, fracao: 1 }, { alternativa: 1, fracao: 1 }])).toEqual({ resultado: 'conferencia' })
    expect(esperadoDaQuestao([{ alternativa: 0, fracao: 0.2 }])).toEqual({ resultado: 'conferencia' })
    expect(esperadoDaQuestao([{ alternativa: 0, fracao: 0.55 }])).toEqual({ resultado: 'conferencia' })
    expect(esperadoDaQuestao([{ alternativa: 0, fracao: 0.4, forma: 'rasura' }])).toEqual({ resultado: 'conferencia' })
    expect(esperadoDaQuestao([{ alternativa: 0, fracao: 1 }, { alternativa: 1, fracao: 0.5 }])).toEqual({ resultado: 'conferencia' })
  })

  it('o gerador só desenha o que o esperado cobre: fração entre 0 e 0,2, entre 0,55 e 0,9, e a rasura cheia, recusam', () => {
    for (const fracao of [0.1, 0.19, 0.56, 0.89]) expect(() => esperadoDaQuestao([{ alternativa: 0, fracao }])).toThrow(RangeError)
    expect(() => esperadoDaQuestao([{ alternativa: 0, fracao: 1, forma: 'rasura' }])).toThrow(RangeError)
    // A rasura mais fina que meio milímetro não é rasura: 0,34 recusa, 0,35 passa; a meia-lua vai a 0,2.
    expect(() => esperadoDaQuestao([{ alternativa: 0, fracao: 0.34, forma: 'rasura' }])).toThrow(RangeError)
    expect(esperadoDaQuestao([{ alternativa: 0, fracao: 0.35, forma: 'rasura' }])).toEqual({ resultado: 'conferencia' })
  })

  it('sem deformação: 960 por 1280, as quatro marcas nos cantos de sempre, o papel liso (sem sombra e com a luz inteira) e o ruído é só o que se pede', () => {
    const reta = generateFotoDeTeste({ codigo: CODIGO, marcas: MARCAS, seed: 1 })
    expect([reta.largura, reta.altura]).toEqual([960, 1280])
    const marcas = acharMarcasDeCanto(medirTinta(reta), reta.largura, reta.altura) ?? []
    // A folha enche o quadro com margem (94% da foto) e centrada: o quadrilátero das marcas é um retângulo, sem giro nem perspectiva.
    expect(marcas.map((p) => [Math.round(p.x), Math.round(p.y)])).toEqual([
      [112, 95],
      [849, 95],
      [849, 1185],
      [112, 1185],
    ])
    const lado = (de: number, ate: number): number => luzDoPapel({ largura: ate - de, altura: reta.altura, pixels: Uint8ClampedArray.from({ length: (ate - de) * reta.altura }, (_, i) => reta.pixels[Math.floor(i / (ate - de)) * reta.largura + de + (i % (ate - de))] as number) })
    expect(lado(0, 320)).toBe(lado(640, 960))
    expect(lado(0, 320)).toBeGreaterThan(220)
    // O ruído: duas sementes sem ruído dão o mesmo papel; com ruído, o papel varia.
    const duas = generateFotoDeTeste({ codigo: CODIGO, marcas: MARCAS, seed: 2 })
    expect(Buffer.from(duas.pixels.subarray(0, 960)).equals(Buffer.from(reta.pixels.subarray(0, 960)))).toBe(true)
  })

  it('o desfoque de raio 1 é a média de 3 por 3 do original, e na borda só do que existe', () => {
    const sem = generateFotoDeTeste({ codigo: CODIGO, marcas: MARCAS, seed: 4, larguraPx: 300, alturaPx: 400 })
    const com = generateFotoDeTeste({ codigo: CODIGO, marcas: MARCAS, seed: 4, larguraPx: 300, alturaPx: 400, deformacao: { desfoque: 1 } })
    const media = (x: number, y: number): number => {
      let soma = 0
      let n = 0
      for (let dy = -1; dy <= 1; dy += 1) {
        for (let dx = -1; dx <= 1; dx += 1) {
          if (x + dx < 0 || y + dy < 0 || x + dx >= sem.largura || y + dy >= sem.altura) continue
          soma += sem.pixels[(y + dy) * sem.largura + x + dx] as number
          n += 1
        }
      }
      return soma / n
    }
    const pontos: Array<[number, number]> = [[0, 0], [299, 0], [0, 399], [299, 399], [150, 0], [150, 399], [0, 200], [299, 200], [60, 60], [150, 200], [230, 330]]
    // Os pontos de dentro da folha, onde o original muda de um pixel a outro: o desfoque de verdade difere de qualquer troca de eixo.
    for (const [x, y] of pontos) expect(Math.abs((com.pixels[y * com.largura + x] as number) - media(x, y)), `(${String(x)}, ${String(y)})`).toBeLessThanOrEqual(1.5)
    const muda = com.pixels.some((v, i) => v !== sem.pixels[i])
    expect(muda).toBe(true)
  })

  it('a deformação que não forma um quadrilátero é recusada, e não vira uma imagem sem sentido', () => {
    expect(() => generateFotoDeTeste({ codigo: CODIGO, marcas: MARCAS, seed: 1, deformacao: { perspectiva: 1 } })).toThrow(RangeError)
  })

  it('só em volta do QR o pixel é a média de 3 por 3 pontos; no resto da folha é o ponto do centro, e o cinza é sempre um dos da folha', () => {
    const reta = generateFotoDeTeste({ codigo: CODIGO, marcas: MARCAS, seed: 1 })
    const paleta = new Set([PAPEL, GRAFITE, TINTA_IMPRESSA, CONTORNO, MESA])
    const foraDaPaleta = (de: number, ate: number): number => {
      let n = 0
      for (let y = de; y < ate; y += 1) {
        for (let x = 0; x < reta.largura; x += 1) n += paleta.has(reta.pixels[y * reta.largura + x] as number) ? 0 : 1
      }
      return n
    }
    // O QR fica na faixa de cima da folha, e a grade de respostas abaixo dela.
    expect(foraDaPaleta(0, 460)).toBeGreaterThan(50)
    expect(foraDaPaleta(460, reta.altura)).toBe(0)
  })
})
