import { describe, expect, it } from 'vitest'
import { ALFABETO_DO_CODIGO_DA_FOLHA, codigoDaFolhaSchema } from '@educa/shared'
import { novoCodigoDaFolha } from './codigo-da-folha.js'

describe('novoCodigoDaFolha', () => {
  it('são 12 caracteres de Crockford: 1.000 códigos, nenhum repetido, nenhum com `I`, `L`, `O` ou `U`', () => {
    const codigos = Array.from({ length: 1_000 }, () => novoCodigoDaFolha())
    expect(new Set(codigos).size).toBe(1_000)
    for (const codigo of codigos) {
      expect(codigo).toHaveLength(12)
      expect(codigoDaFolhaSchema.safeParse(codigo).success, codigo).toBe(true)
      expect(codigo).not.toMatch(/[ILOU]/)
    }
  })

  it('o alfabeto tem as 32 letras de Crockford, e as 60 bits do código vêm dos 8 bytes: os 4 bits de baixo se descartam', () => {
    expect(ALFABETO_DO_CODIGO_DA_FOLHA).toHaveLength(32)
    expect(new Set(ALFABETO_DO_CODIGO_DA_FOLHA).size).toBe(32)
    expect(novoCodigoDaFolha(() => new Uint8Array(8))).toBe('000000000000')
    expect(novoCodigoDaFolha(() => new Uint8Array(8).fill(255))).toBe('ZZZZZZZZZZZZ')
    expect(novoCodigoDaFolha(() => Uint8Array.from([0, 0, 0, 0, 0, 0, 0, 0x0f]))).toBe('000000000000')
    expect(novoCodigoDaFolha(() => Uint8Array.from([0, 0, 0, 0, 0, 0, 0, 0x10]))).toBe('000000000001')
    expect(novoCodigoDaFolha(() => Uint8Array.from([0x08, 0, 0, 0, 0, 0, 0, 0]))).toBe('100000000000')
  })

  it('uma fonte que devolve menos bytes que o pedido não gera código', () => {
    expect(() => novoCodigoDaFolha(() => new Uint8Array(7))).toThrow(RangeError)
  })

  it('não deriva de nada: a mesma fonte de bytes dá o mesmo código, e a de produção nunca repete', () => {
    const fixa = () => Uint8Array.from([1, 2, 3, 4, 5, 6, 7, 8])
    expect(novoCodigoDaFolha(fixa)).toBe(novoCodigoDaFolha(fixa))
    expect(novoCodigoDaFolha()).not.toBe(novoCodigoDaFolha())
  })
})
