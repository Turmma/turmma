import { describe, expect, it } from 'vitest'
import { envioDaTentativa, venceu, type TentativaDoEnvio } from './envio-da-tentativa.js'

/** A entrega da tentativa, uma função só para o aluno, a atenção e a ficha (atencao-na-turma, 2.0; Tech Spec, seção 5, passo 3). */

const AGORA = new Date('2026-11-10T14:00:00.000Z')
const ENVIADA_EM = new Date('2026-11-10T13:30:00.000Z')
const LIMITE_BASE = new Date('2026-11-10T13:40:00.000Z')
const LIMITE_EFETIVO = new Date('2026-11-10T13:50:00.000Z')

const tentativa = (lida: Partial<TentativaDoEnvio> = {}): TentativaDoEnvio => ({ enviadaEm: null, envio: null, agora: AGORA, ...lida })

describe('o que a tentativa é para quem lê', () => {
  it('a da prova no papel diz papel e não diz a hora que o banco tem', () => {
    expect(envioDaTentativa(tentativa({ envio: 'papel', enviadaEm: ENVIADA_EM }), 'encerrada', LIMITE_EFETIVO)).toEqual({ enviadaEm: null, envio: 'papel' })
  })

  it('a enviada sem outro envio na linha é a do aluno, com a hora do banco', () => {
    expect(envioDaTentativa(tentativa({ enviadaEm: ENVIADA_EM }), 'aberta', null)).toEqual({ enviadaEm: ENVIADA_EM, envio: 'aluno' })
  })

  it('a enviada continua enviada depois do encerramento e do limite', () => {
    expect(envioDaTentativa(tentativa({ enviadaEm: ENVIADA_EM }), 'encerrada', LIMITE_EFETIVO)).toEqual({ enviadaEm: ENVIADA_EM, envio: 'aluno' })
  })

  it('a enviada diz o envio que a linha guarda', () => {
    expect(envioDaTentativa(tentativa({ enviadaEm: LIMITE_BASE, envio: 'limite' }), 'encerrada', LIMITE_EFETIVO)).toEqual({ enviadaEm: LIMITE_BASE, envio: 'limite' })
  })

  it('sem envio na aplicação encerrada é o encerramento, sem hora, mesmo com o limite vencido', () => {
    expect(envioDaTentativa(tentativa(), 'encerrada', LIMITE_EFETIVO)).toEqual({ enviadaEm: null, envio: 'encerramento' })
  })

  it('sem envio, aberta e com o limite vencido, a hora é o limite recebido, e não o limite base da tentativa', () => {
    const comLimiteBase = { ...tentativa(), limiteBaseEm: LIMITE_BASE }
    expect(envioDaTentativa(comLimiteBase, 'aberta', LIMITE_EFETIVO)).toEqual({ enviadaEm: LIMITE_EFETIVO, envio: 'limite' })
  })

  it('aberta, no instante do limite ainda não foi enviada', () => {
    expect(envioDaTentativa(tentativa(), 'aberta', AGORA)).toEqual({ enviadaEm: null, envio: null })
  })

  it('aberta, 1 ms depois do limite já foi enviada', () => {
    const limite = new Date(AGORA.getTime() - 1)
    expect(envioDaTentativa(tentativa(), 'aberta', limite)).toEqual({ enviadaEm: limite, envio: 'limite' })
  })

  it('aberta e sem limite não foi enviada', () => {
    expect(envioDaTentativa(tentativa(), 'aberta', null)).toEqual({ enviadaEm: null, envio: null })
  })

  it('sem limite nada vence', () => {
    expect(venceu(null, AGORA)).toBe(false)
  })
})
