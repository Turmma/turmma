import { describe, expect, it } from 'vitest'
import { AVISO_DO_LOTE_SUSPENSO, TEXTO_SEM_CORRECAO } from '../atividades/aprovar'
import { TEXTO_DA_SUSPENSAO } from './avisos'

// O que o professor lê com a função suspensa é o mesmo, venha a suspensão da coordenação ou da Turmma: diz "suspensa nesta escola" e não diz de quem (agentes, 7.0; RF11).
const ATRIBUI = /coordenação (suspendeu|pausou)|pela coordenação|turmma/i

describe('os avisos do professor com a função suspensa dizem "suspensa nesta escola" e não atribuem a suspensão', () => {
  it.each([
    ['a conversa e as ferramentas', TEXTO_DA_SUSPENSAO.conversa_e_ferramentas, 'A função "Conversa e ferramentas" está suspensa nesta escola. Enquanto isso o Assistente não responde a pedidos novos; o que você já gerou continua em Criados. Fale com a coordenação para saber quando volta.'],
    ['a adaptação', TEXTO_DA_SUSPENSAO.adaptacao, 'A função "Adaptação" está suspensa nesta escola. Enquanto isso o Assistente não prepara versão adaptada nova; as que você já aprovou continuam valendo. Fale com a coordenação para saber quando volta.'],
    ['o lote de correção pendente', AVISO_DO_LOTE_SUSPENSO, 'A função "Correção de objetiva" está suspensa nesta escola. Esta correção fica esperando e pode ser aprovada quando a função voltar; por ora, só pode ser rejeitada. Fale com a coordenação para saber quando ela volta.'],
    ['a atividade que encerrou sem correção', TEXTO_SEM_CORRECAO.correcao_suspensa, 'A atividade encerrou sem corrigir: a função "Correção de objetiva" está suspensa nesta escola. Quando a função voltar, peça a correção de novo.'],
  ])('%s', (_texto, texto, esperado) => {
    expect(texto).toBe(esperado)
    expect(texto).toContain('suspensa nesta escola')
    expect(texto).not.toMatch(ATRIBUI)
  })

  it('o caminho de quem fala com quem continua: o aviso do Assistente manda falar com a coordenação para saber quando volta', () => {
    expect(TEXTO_DA_SUSPENSAO.conversa_e_ferramentas).toContain('Fale com a coordenação para saber quando volta.')
    expect(TEXTO_DA_SUSPENSAO.adaptacao).toContain('Fale com a coordenação para saber quando volta.')
  })
})
