import { describe, expect, it } from 'vitest'
import { REGRA_DA_ATENCAO, TEXTO_DO_CORTE_DA_ATENCAO, textoDoMotivo } from './textos-da-atencao'

const ATIVIDADE = '0197a1c0-0000-7000-8000-000000000009'

describe('os textos de "Precisam de atenção" (atencao-na-turma, 9.0; RF1)', () => {
  it('o motivo de habilidade diz o código, os acertos sobre o total e em quantas atividades', () => {
    expect(textoDoMotivo({ tipo: 'abaixo_da_metade', habilidade: { codigo: 'EF07MA01', descricao: 'Divisores e múltiplos' }, acertos: 3, total: 8, atividades: 2 })).toBe(
      'Abaixo da metade em EF07MA01: 3 de 8, em 2 atividades',
    )
  })

  it('o motivo de entrega diz o título da atividade', () => {
    expect(textoDoMotivo({ tipo: 'nao_enviou', atividadeId: ATIVIDADE, titulo: 'Prova de frações', encerradaEm: '2026-11-12T13:50:00.000Z' })).toBe('Não enviou: Prova de frações')
  })

  it('a regra diz os dois mínimos da D88, a entrega e de onde vêm os números; o corte diz o teto', () => {
    expect(REGRA_DA_ATENCAO).toBe(
      'Quem acertou menos da metade numa habilidade, em ao menos 2 atividades e 4 questões dela, ou não enviou uma atividade que já encerrou. Das correções aprovadas nas suas disciplinas.',
    )
    expect(TEXTO_DO_CORTE_DA_ATENCAO).toBe('A lista mostra os 200 primeiros alunos em ordem de nome. Há mais alunos que precisam de atenção.')
  })
})
