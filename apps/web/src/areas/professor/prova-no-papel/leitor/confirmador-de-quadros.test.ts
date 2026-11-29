import { describe, expect, it } from 'vitest'
import { ConfirmadorDeQuadros } from './confirmador-de-quadros'
import type { QuestaoLida, ResultadoDaLeitura } from './leitor'

function lida(codigo: string, letras: string, fracaoDoUm = 0.97): ResultadoDaLeitura {
  const questoes: QuestaoLida[] = [...letras].map((letra, i) => ({
    posicao: i + 1,
    leitura: letra === '-' ? { resultado: 'branco' } : letra === '?' ? { resultado: 'conferencia' } : { resultado: 'letra', letra: letra as 'A' },
    fracoes: [fracaoDoUm, 0, 0, 0],
  }))
  return { tipo: 'lida', codigo, questoes }
}

const naoLida: ResultadoDaLeitura = { tipo: 'nao_lida', aviso: 'folha_inteira' }

describe('os dois quadros iguais da câmera', () => {
  it('um quadro sozinho não emite leitura', () => {
    const confirmador = new ConfirmadorDeQuadros()
    expect(confirmador.receber(lida('AAAAAAAAAAAA', 'AB-'))).toBeUndefined()
  })

  it('dois quadros iguais emitem a leitura, mesmo com as frações um pouco diferentes', () => {
    const confirmador = new ConfirmadorDeQuadros()
    confirmador.receber(lida('AAAAAAAAAAAA', 'AB-?', 0.97))
    const emitida = confirmador.receber(lida('AAAAAAAAAAAA', 'AB-?', 0.92))
    expect(emitida?.tipo === 'lida' && emitida.codigo).toBe('AAAAAAAAAAAA')
  })

  it('dois quadros diferentes não emitem: a letra de uma questão mudou, ou o código', () => {
    const confirmador = new ConfirmadorDeQuadros()
    confirmador.receber(lida('AAAAAAAAAAAA', 'AB-'))
    expect(confirmador.receber(lida('AAAAAAAAAAAA', 'AC-'))).toBeUndefined()
    expect(confirmador.receber(lida('BBBBBBBBBBBB', 'AC-'))).toBeUndefined()
    // O último quadro, agora, é igual ao seguinte: só então sai.
    expect(confirmador.receber(lida('BBBBBBBBBBBB', 'AC-'))).toBeDefined()
  })

  it('a branca e a conferência não são a letra: o mesmo código com decisão diferente não confirma', () => {
    const confirmador = new ConfirmadorDeQuadros()
    confirmador.receber(lida('AAAAAAAAAAAA', 'A-'))
    expect(confirmador.receber(lida('AAAAAAAAAAAA', 'A?'))).toBeUndefined()
  })

  it('um quadro que não leu zera a espera: o par tem de ser de dois quadros seguidos', () => {
    const confirmador = new ConfirmadorDeQuadros()
    confirmador.receber(lida('AAAAAAAAAAAA', 'AB'))
    expect(confirmador.receber(naoLida)).toBeUndefined()
    expect(confirmador.receber(lida('AAAAAAAAAAAA', 'AB'))).toBeUndefined()
    expect(confirmador.receber(lida('AAAAAAAAAAAA', 'AB'))).toBeDefined()
  })

  it('depois de emitir, a mesma folha parada não emite de novo; outra folha, ou um quadro sem folha entre elas, sim', () => {
    const confirmador = new ConfirmadorDeQuadros()
    confirmador.receber(lida('AAAAAAAAAAAA', 'AB'))
    expect(confirmador.receber(lida('AAAAAAAAAAAA', 'AB'))).toBeDefined()
    expect(confirmador.receber(lida('AAAAAAAAAAAA', 'AB'))).toBeUndefined()
    expect(confirmador.receber(lida('AAAAAAAAAAAA', 'AB'))).toBeUndefined()
    confirmador.receber(lida('BBBBBBBBBBBB', 'AB'))
    expect(confirmador.receber(lida('BBBBBBBBBBBB', 'AB'))).toBeDefined()
    // A câmera passou para o papel do aluno seguinte e voltou à folha anterior: lê de novo, com dois quadros.
    confirmador.receber(naoLida)
    confirmador.receber(lida('BBBBBBBBBBBB', 'AB'))
    expect(confirmador.receber(lida('BBBBBBBBBBBB', 'AB'))).toBeDefined()
  })
})
