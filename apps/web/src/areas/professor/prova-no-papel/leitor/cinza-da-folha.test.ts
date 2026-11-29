import { geometriaDaFolha } from '@educa/shared'
import { describe, expect, it } from 'vitest'
import { faixaDaLinha, recortarDaFolha } from './cinza-da-folha'

describe('a faixa de uma linha e o recorte da folha', () => {
  it('a faixa vai do número às bolinhas, com a altura do espaço entre linhas, centrada na linha', () => {
    const geometria = geometriaDaFolha(5)
    const faixa = faixaDaLinha(geometria, 3)
    const centro = (geometria.bolinhas.find((b) => b.linha === 3) as { centroY: number }).centroY
    expect(faixa.altura).toBe(10)
    expect(faixa.y).toBe(centro - 5)
    expect(faixa.x).toBeLessThan(geometria.numeroX)
    expect(faixa.x + faixa.largura).toBeGreaterThan(160)
  })

  it('a linha que a folha não tem é recusada, e não vira uma faixa em lugar nenhum', () => {
    expect(() => faixaDaLinha(geometriaDaFolha(5), 6)).toThrow(RangeError)
    expect(() => faixaDaLinha(geometriaDaFolha(5), 0)).toThrow(RangeError)
  })

  it('o recorte tem a região a tantos pixels por mm, mais a borda branca dos dois lados', () => {
    const imagem = { largura: 100, altura: 100, pixels: new Uint8ClampedArray(100 * 100).fill(40) }
    const h = [10, 0, 0, 0, 10, 0, 0, 0] as const
    const recorte = recortarDaFolha(imagem, h, { x: 1, y: 1, largura: 4, altura: 2 }, 5, 3)
    expect([recorte.largura, recorte.altura]).toEqual([4 * 5 + 6, 2 * 5 + 6])
    // A borda é branca (255) e o miolo leva o cinza da foto.
    expect(recorte.pixels[0]).toBe(255)
    const meio = ((recorte.altura / 2) * recorte.largura + recorte.largura / 2) * 4
    expect(recorte.pixels[meio]).toBe(40)
  })
})
