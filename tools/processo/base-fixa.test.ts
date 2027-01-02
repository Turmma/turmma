// A conta e os textos do teto da base fixa (X9, RF12). O que os hooks recusam num commit de verdade está em `base-fixa.int.test.ts`.
import { describe, expect, it } from 'vitest'
import { julgarBaseFixa, somaDaBaseFixa } from './base-fixa.ts'

describe('a soma da base fixa', () => {
  it('conta em bytes o CLAUDE.md e as regras sem paths:, e deixa de fora a que tem', () => {
    const semPaths = '# Regra\n\nação\n'
    const comPaths = '---\npaths:\n  - "apps/**"\n---\n\n# Só ao ler apps/\n'
    expect(somaDaBaseFixa('é', [semPaths, comPaths])).toBe(Buffer.byteLength('é') + Buffer.byteLength(semPaths))
  })
})

describe('o texto do teto (cenarios.md, parte D)', () => {
  it('acima do teto: recusa com os bytes a mais, por extenso, e sem aviso', () => {
    expect(julgarBaseFixa(40_120)).toEqual({ recusa: 'Base fixa em 40.120 B, 120 acima do teto de 40.000 B. Encurte o CLAUDE.md ou uma regra; o teto não sobe.', aviso: null })
  })

  it('um byte acima já recusa, e no teto exato não', () => {
    expect(julgarBaseFixa(40_001).recusa).toContain(', 1 acima do teto')
    expect(julgarBaseFixa(40_000).recusa).toBeNull()
  })

  it('folga para quatro linhas de índice: avisa e não recusa', () => {
    expect(julgarBaseFixa(39_600)).toEqual({ recusa: null, aviso: 'Base fixa em 39.600 B, a 400 B do teto de 40.000 B: cabem menos de 5 linhas de índice.' })
  })

  it('folga para cinco linhas de índice: calado, e um byte a menos já avisa', () => {
    expect(julgarBaseFixa(39_500)).toEqual({ recusa: null, aviso: null })
    expect(julgarBaseFixa(39_501).aviso).toContain('a 499 B do teto')
  })
})
