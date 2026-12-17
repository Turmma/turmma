import { describe, expect, it } from 'vitest'
import { MOTIVOS_DA_TURMMA, NOME_DO_MOTIVO_DA_TURMMA } from './funcoes.js'

describe('os motivos da suspensão pela Turmma (agentes, 1.2)', () => {
  it('a lista fechada tem os cinco motivos do contrato, na ordem da Tech Spec', () => {
    expect([...MOTIVOS_DA_TURMMA]).toEqual(['incidente', 'erro_recorrente', 'troca_de_modelo_ou_prompt', 'revisao_da_aia', 'a_pedido_da_escola'])
  })

  it('NOME_DO_MOTIVO_DA_TURMMA cobre cada motivo e só eles, e nenhum nome é a chave nem a deixa aparecer', () => {
    expect(Object.keys(NOME_DO_MOTIVO_DA_TURMMA).sort()).toEqual([...MOTIVOS_DA_TURMMA].sort())
    for (const motivo of MOTIVOS_DA_TURMMA) {
      const nome = NOME_DO_MOTIVO_DA_TURMMA[motivo]
      expect(nome.trim(), motivo).not.toBe('')
      expect(nome, motivo).not.toBe(motivo)
      // A chave nunca chega à tela, nem escrita no meio da frase: nome nenhum leva sublinhado, e a chave de mais de uma palavra não aparece nem com o sublinhado trocado por espaço.
      expect(nome, motivo).not.toContain('_')
      if (motivo.includes('_')) {
        expect(nome.toLowerCase(), motivo).not.toContain(motivo)
        expect(nome.toLowerCase(), motivo).not.toContain(motivo.replaceAll('_', ' '))
      }
    }
  })

  it('os nomes são todos diferentes: dois motivos com o mesmo texto não se distinguem na tela', () => {
    expect(new Set(Object.values(NOME_DO_MOTIVO_DA_TURMMA)).size).toBe(MOTIVOS_DA_TURMMA.length)
  })
})
