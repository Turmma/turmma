import { ErrorCode } from '@educa/shared'
import { describe, expect, it } from 'vitest'
import { DomainException } from './domain.exception.js'

describe('ErroDeDominio', () => {
  it('usa o status padrão do código, e o informado quando o caso pede outro', () => {
    expect(new DomainException(ErrorCode.NAO_AUTENTICADO).status).toBe(401)
    expect(new DomainException(ErrorCode.CONFLITO, 422).status).toBe(422)
  })

  it('correcao-e-atencao 1.0: a contestação repetida, a decisão repetida e o gabarito que já é o efetivo são conflito (409), e nenhum deles é 403 nem 404, que confirmariam ou negariam o objeto', () => {
    expect(new DomainException(ErrorCode.JA_CONTESTADA).status).toBe(409)
    expect(new DomainException(ErrorCode.CONTESTACAO_JA_DECIDIDA).status).toBe(409)
    expect(new DomainException(ErrorCode.GABARITO_JA_E_ESTE).status).toBe(409)
  })

  it('assistente-e-papel-na-discursiva 1.0: o enunciado que pede julgamento de texto de aluno é 422, o pedido bem formado que não se atende', () => {
    expect(new DomainException(ErrorCode.JULGAMENTO_DE_TEXTO_DE_ALUNO).status).toBe(422)
  })

  it('NAO_ENCONTRADO sai sempre com 404: um 403 confirmaria que o objeto existe', () => {
    expect(new DomainException(ErrorCode.NAO_ENCONTRADO, 403).status).toBe(404)
  })
})
