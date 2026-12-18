import PDFDocument from 'pdfkit'
import { describe, expect, it, vi } from 'vitest'
import { lentidaoDaMaquina, medirReferencia, REFERENCIA_EM_MS } from './teto-de-tempo.fixture.js'

describe('o teto de tempo do PDF conforme a máquina', () => {
  it('nunca aperta o teto: máquina mais rápida que a de referência fica com 1', () => {
    expect(lentidaoDaMaquina(REFERENCIA_EM_MS / 4, REFERENCIA_EM_MS / 2)).toBe(1)
  })

  it('cresce na proporção em que o trabalho de referência fica mais lento', () => {
    expect(lentidaoDaMaquina(3 * REFERENCIA_EM_MS, 3 * REFERENCIA_EM_MS)).toBe(3)
  })

  it('um soluço numa das duas medidas não sobe o teto, antes ou depois', () => {
    expect(lentidaoDaMaquina(2 * REFERENCIA_EM_MS, 9 * REFERENCIA_EM_MS)).toBe(2)
    expect(lentidaoDaMaquina(9 * REFERENCIA_EM_MS, 2 * REFERENCIA_EM_MS)).toBe(2)
  })

  it('a medida é a da segunda corrida, no relógio de quem chamou', async () => {
    const fechados = vi.spyOn(PDFDocument.prototype, 'end')
    const marcas = [1_000, 1_250]
    const desenhosEmCadaLeitura: number[] = []
    const medida = await medirReferencia(() => {
      desenhosEmCadaLeitura.push(fechados.mock.calls.length)
      return marcas.shift() ?? Number.NaN
    })
    fechados.mockRestore()
    expect(medida).toBe(250)
    // Um desenho antes da primeira leitura do relógio (o aquecimento), e outro entre as duas (o medido).
    expect(desenhosEmCadaLeitura).toEqual([1, 2])
  })
})
