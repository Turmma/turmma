import { describe, expect, it } from 'vitest'
import { AUTOR_DA_TURMMA, autorParaAEscola } from './autor-para-a-escola.js'

describe('autorParaAEscola: a escola lê "Turmma", nunca o apelido do operador (agentes, 3.4; RF13)', () => {
  const APELIDO = 'ana-ops'
  const PESSOA = '0190f5a0-0000-7000-8000-0000000000e1'

  it('o registro de operador sai com "Turmma" no lugar do apelido, e sem usuário', () => {
    expect(AUTOR_DA_TURMMA).toBe('Turmma')
    const lido = autorParaAEscola({ autorUsuarioId: null, autorOperador: APELIDO })
    expect(lido).toEqual({ autorUsuarioId: null, autorOperador: 'Turmma' })
    expect(JSON.stringify(lido)).not.toContain(APELIDO)
  })

  it('o registro de pessoa da escola passa como está: o autor nulo de operador não vira "Turmma" onde há pessoa', () => {
    expect(autorParaAEscola({ autorUsuarioId: PESSOA, autorOperador: null })).toEqual({ autorUsuarioId: PESSOA, autorOperador: null })
  })

  it('devolve só os dois campos de autor: o que mais vier no registro não é copiado por aqui', () => {
    expect(Object.keys(autorParaAEscola({ autorUsuarioId: null, autorOperador: APELIDO })).sort()).toEqual(['autorOperador', 'autorUsuarioId'])
  })
})
