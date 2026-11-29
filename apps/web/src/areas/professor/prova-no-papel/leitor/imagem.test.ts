import { describe, expect, it } from 'vitest'
import { cinzaDeRgba, luzDoPapel } from './imagem'

describe('a luz do papel (o 90º percentil do cinza)', () => {
  it('é o nível em que a soma dos pixels chega a 90%, e a sombra e a tinta dos outros 10% não o puxam', () => {
    // 80 pixels de tinta ou sombra a 30, 10 de papel a 100 e 10 de papel claro a 200: a soma chega a 90 em 100, e a luz é 100.
    const pixels = new Uint8ClampedArray(100).fill(200)
    pixels.fill(30, 0, 80)
    pixels.fill(100, 80, 90)
    expect(luzDoPapel({ largura: 10, altura: 10, pixels })).toBe(100)
    // Um pixel a menos no nível 100 (89 em 100): a soma ainda não chegou a 90, e o percentil sobe para 200.
    const quase = new Uint8ClampedArray(100).fill(200)
    quase.fill(30, 0, 81)
    quase.fill(100, 81, 89)
    expect(luzDoPapel({ largura: 10, altura: 10, pixels: quase })).toBe(200)
  })

  it('a imagem toda branca mede 255, e a toda preta mede 0', () => {
    expect(luzDoPapel({ largura: 4, altura: 4, pixels: new Uint8ClampedArray(16).fill(255) })).toBe(255)
    expect(luzDoPapel({ largura: 4, altura: 4, pixels: new Uint8ClampedArray(16) })).toBe(0)
  })
})

describe('o cinza do RGBA', () => {
  it('é a luminância: o verde pesa mais que o vermelho, e o vermelho mais que o azul', () => {
    const rgba = new Uint8ClampedArray([255, 0, 0, 255, 0, 255, 0, 255, 0, 0, 255, 255])
    const { pixels } = cinzaDeRgba(rgba, 3, 1)
    expect(pixels[1]).toBeGreaterThan(pixels[0] as number)
    expect(pixels[0]).toBeGreaterThan(pixels[2] as number)
  })
})
