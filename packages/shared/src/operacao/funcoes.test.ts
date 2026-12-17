import { describe, expect, it } from 'vitest'
import { CHAVES_DE_FUNCAO } from '../time/funcoes.js'
import {
  funcaoDaEscolaNaOperacaoSchema,
  funcoesDaEscolaNaOperacaoResponseSchema,
  funcoesDaOperacaoResponseSchema,
  MOTIVOS_DA_TURMMA,
  NOME_DO_MOTIVO_DA_TURMMA,
  suspenderPelaTurmmaRequestSchema,
  suspensaoDaCoordenacaoNaOperacaoSchema,
  suspensaoDaTurmmaSchema,
} from './funcoes.js'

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

describe('os contratos da Operação sobre a suspensão da Turmma numa escola (agentes, 3.1)', () => {
  const EM = '2026-12-17T10:00:00.000Z'
  const daTurmma = { suspensaEm: EM, motivo: 'incidente', suspensaPor: 'ana-ops' }
  const funcao = (chave: string) => ({ chave, nome: 'Função', emTodas: null, naEscola: null, pelaCoordenacao: null })

  it('o corpo do suspender é só o motivo, de lista fechada: texto livre, motivo da coordenação e campo a mais (autor, escola) são recusados', () => {
    for (const motivo of MOTIVOS_DA_TURMMA) expect(suspenderPelaTurmmaRequestSchema.safeParse({ motivo }).success, motivo).toBe(true)
    for (const invalido of [{}, { motivo: null }, { motivo: 'incidente grave' }, { motivo: 'a professora Ana errou' }, { motivo: 'revisao_pedagogica' }, { motivo: 'incidente', autor: 'outro' }, { motivo: 'incidente', escolaId: 'x' }]) {
      expect(suspenderPelaTurmmaRequestSchema.safeParse(invalido).success, JSON.stringify(invalido)).toBe(false)
    }
  })

  it('a suspensão da Turmma leva o apelido do operador no formato do banco, e nenhum campo a mais', () => {
    expect(suspensaoDaTurmmaSchema.safeParse(daTurmma).success).toBe(true)
    for (const invalido of [{ ...daTurmma, suspensaPor: 'Ana Souza' }, { ...daTurmma, suspensaPor: 'A' }, { ...daTurmma, suspensaPor: '' }, { ...daTurmma, motivo: 'qualquer' }, { ...daTurmma, suspensaEm: 'ontem' }, { ...daTurmma, id: 'x' }]) {
      expect(suspensaoDaTurmmaSchema.safeParse(invalido).success, JSON.stringify(invalido)).toBe(false)
    }
  })

  it('a suspensão da coordenação, na Operação, é só desde quando e por quê: quem suspendeu (id de pessoa da escola) é recusado', () => {
    expect(suspensaoDaCoordenacaoNaOperacaoSchema.safeParse({ suspensaEm: EM, motivo: 'revisao_pedagogica' }).success).toBe(true)
    expect(suspensaoDaCoordenacaoNaOperacaoSchema.safeParse({ suspensaEm: EM, motivo: null }).success).toBe(true)
    for (const extra of [{ suspensaPor: '0190f5a0-0000-7000-8000-0000000000e1' }, { suspensa_por: 'x' }, { usuarioId: 'x' }]) {
      expect(suspensaoDaCoordenacaoNaOperacaoSchema.safeParse({ suspensaEm: EM, motivo: null, ...extra }).success, JSON.stringify(extra)).toBe(false)
    }
  })

  it('a função da escola leva as três origens, cada uma nula ou preenchida, e recusa chave fora do catálogo e campo a mais', () => {
    expect(funcaoDaEscolaNaOperacaoSchema.safeParse(funcao('adaptacao')).success).toBe(true)
    expect(funcaoDaEscolaNaOperacaoSchema.safeParse({ ...funcao('adaptacao'), emTodas: daTurmma, naEscola: daTurmma, pelaCoordenacao: { suspensaEm: EM, motivo: null } }).success).toBe(true)
    for (const invalido of [funcao('corretor'), { ...funcao('adaptacao'), extra: 1 }, { ...funcao('adaptacao'), nome: '' }, { ...funcao('adaptacao'), naEscola: undefined }, { ...funcao('adaptacao'), pelaCoordenacao: { suspensaEm: EM, motivo: null, suspensaPor: 'x' } }]) {
      expect(funcaoDaEscolaNaOperacaoSchema.safeParse(invalido).success, JSON.stringify(invalido)).toBe(false)
    }
  })

  it('a lista da escola tem exatamente as sete funções do catálogo, e nem uma a menos nem uma a mais', () => {
    const todas = CHAVES_DE_FUNCAO.map(funcao)
    expect(todas).toHaveLength(7)
    expect(funcoesDaEscolaNaOperacaoResponseSchema.safeParse({ funcoes: todas }).success).toBe(true)
    expect(funcoesDaEscolaNaOperacaoResponseSchema.safeParse({ funcoes: todas.slice(1) }).success).toBe(false)
    expect(funcoesDaEscolaNaOperacaoResponseSchema.safeParse({ funcoes: [...todas, funcao('adaptacao')] }).success).toBe(false)
    expect(funcoesDaEscolaNaOperacaoResponseSchema.safeParse({ funcoes: todas, total: 7 }).success).toBe(false)
  })

  it('a lista em todas (4.0) tem as sete funções do catálogo, sem a suspensão da escola nem a da coordenação', () => {
    const todas = CHAVES_DE_FUNCAO.map((chave) => ({ chave, nome: 'Função', emTodas: null }))
    expect(funcoesDaOperacaoResponseSchema.safeParse({ funcoes: todas }).success).toBe(true)
    expect(funcoesDaOperacaoResponseSchema.safeParse({ funcoes: todas.slice(1) }).success).toBe(false)
    expect(funcoesDaOperacaoResponseSchema.safeParse({ funcoes: [...todas, todas[0]] }).success).toBe(false)
    expect(funcoesDaOperacaoResponseSchema.safeParse({ funcoes: todas.map((funcao) => ({ ...funcao, naEscola: null })) }).success).toBe(false)
  })
})
