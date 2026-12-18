import { ErrorCode, FUNCOES } from '@educa/shared'
import { describe, expect, it } from 'vitest'
import { ApiError } from '../api/client'
import { EFEITO_DA_SUSPENSAO } from '../efeito-da-suspensao'
import {
  anuncioDaRetomada,
  anuncioDaSuspensao,
  avisoDaRetomada,
  avisoDaSuspensao,
  dicaDoMotivo,
  efeitoDeRetomar,
  efeitoDeSuspender,
  falhaDaFuncao,
  textoDaAbrangencia,
  textoDasEscolasAchadas,
  textoDaRede,
  textosDaConfirmacao,
  TEXTO_DA_SUSPENSAO_QUE_JA_SAIU,
} from './textos-das-funcoes'
import { textoDoErroDaOperacao, TEXTO_DA_ESCOLA_QUE_NAO_EXISTE } from './textos'

/**
 * Os textos da aba Funções (agentes, F11, 12.0), um a um: cada ramo de cada texto tem o caso que o separa do outro. A tela, com
 * esses textos no lugar, é `pages/Funcoes.test.tsx`; o espaço que ocupam e o axe são do e2e.
 */
const CHAVE = 'conversa_e_ferramentas' as const
const NOME = FUNCOES[CHAVE].nome
const NA_ESCOLA = { tipo: 'escola', nome: 'Colégio Aurora', rede: 'Rede do Norte' } as const

describe('as escolas achadas pela busca', () => {
  it('diz uma escola no singular, várias no plural, e avisa quando só as primeiras aparecem', () => {
    expect(textoDasEscolasAchadas(1, 5)).toBe('1 escola achada.')
    expect(textoDasEscolasAchadas(5, 5)).toBe('5 escolas achadas.')
    expect(textoDasEscolasAchadas(6, 5)).toBe('6 escolas achadas. Aparecem as 5 primeiras: digite mais do nome.')
  })
})

describe('a abrangência da confirmação', () => {
  it('em todas diz quantas escolas são; numa escola diz o nome dela e o da rede, porque o nome se repete entre redes', () => {
    expect(textoDaAbrangencia({ tipo: 'todas', escolas: 1 })).toBe('Em todas as escolas (1 escola)')
    expect(textoDaAbrangencia({ tipo: 'todas', escolas: 37 })).toBe('Em todas as escolas (37 escolas)')
    expect(textoDaAbrangencia(NA_ESCOLA)).toBe('Só na escola Colégio Aurora, da rede Rede do Norte')
    expect(textoDaRede('Rede do Norte')).toBe('Rede: Rede do Norte')
  })
})

describe('a dica do motivo', () => {
  it('em todas diz que fica na auditoria de cada escola afetada; numa escola, na da escola', () => {
    expect(dicaDoMotivo(true)).toBe('Fica na auditoria de cada escola afetada, e a coordenação o lê na Governança.')
    expect(dicaDoMotivo(false)).toBe('Fica na auditoria da escola, e a coordenação o lê na Governança.')
  })
})

describe('o efeito, o aviso e o rótulo de cada ação', () => {
  it('suspender em todas leva o efeito da Governança e diz que vale para as escolas criadas depois; numa escola, só o efeito', () => {
    expect(efeitoDeSuspender(CHAVE, true)).toBe(`${EFEITO_DA_SUSPENSAO[CHAVE]} Vale também para as escolas criadas depois, até a Turmma retomar.`)
    expect(efeitoDeSuspender(CHAVE, false)).toBe(EFEITO_DA_SUSPENSAO[CHAVE])
  })

  it('retomar diz o que volta a funcionar, em todas e numa escola, e que a função segue suspensa onde outra suspensão a segura', () => {
    expect(efeitoDeRetomar(NOME, { tipo: 'todas' })).toContain('volta a funcionar nas escolas em que a suspensão em todas era a única que a segurava')
    const naEscola = efeitoDeRetomar(NOME, NA_ESCOLA)
    expect(naEscola).toContain('volta a funcionar na escola Colégio Aurora se esta for a única suspensão que a segura')
    expect(naEscola).not.toContain('nas escolas em que')
  })

  it('o aviso da auditoria diz "de cada escola" em todas e "da escola" numa; e nunca o apelido de quem operou', () => {
    expect(avisoDaSuspensao(true)).toContain('na auditoria de cada escola, como "Turmma"')
    expect(avisoDaSuspensao(false)).toContain('na auditoria da escola, como "Turmma"')
    expect(avisoDaRetomada(true)).toBe('A retomada fica na auditoria de cada escola, como "Turmma", sem o seu apelido.')
    expect(avisoDaRetomada(false)).toBe('A retomada fica na auditoria da escola, como "Turmma", sem o seu apelido.')
  })

  it('a confirmação de suspender e a de retomar trazem título, efeito, aviso e rótulos de cada uma', () => {
    const funcao = { chave: CHAVE, nome: NOME }
    expect(textosDaConfirmacao('suspender', funcao, { tipo: 'todas' })).toEqual({
      titulo: `Suspender a função ${NOME}`,
      efeito: efeitoDeSuspender(CHAVE, true),
      aviso: avisoDaSuspensao(true),
      rotuloDeConfirmar: `Suspender ${NOME}`,
      rotuloConfirmando: 'Suspendendo…',
    })
    expect(textosDaConfirmacao('retomar', funcao, NA_ESCOLA)).toEqual({
      titulo: `Retomar a função ${NOME}`,
      efeito: efeitoDeRetomar(NOME, NA_ESCOLA),
      aviso: avisoDaRetomada(false),
      rotuloDeConfirmar: `Retomar ${NOME}`,
      rotuloConfirmando: 'Retomando…',
    })
  })
})

describe('a falha de suspender ou retomar', () => {
  it('NAO_ENCONTRADO muda a lista, com o texto da ação: a suspensão que saiu ao retomar, a escola que não existe ao suspender', () => {
    const naoEncontrado = new ApiError(ErrorCode.NAO_ENCONTRADO)
    expect(falhaDaFuncao('retomar', naoEncontrado)).toEqual({ texto: TEXTO_DA_SUSPENSAO_QUE_JA_SAIU, listaMudou: true })
    expect(falhaDaFuncao('suspender', naoEncontrado)).toEqual({ texto: TEXTO_DA_ESCOLA_QUE_NAO_EXISTE, listaMudou: true })
  })

  it('o resto (o limite, o 503) é o texto de sempre e não muda a lista; o código de outro erro de API também não', () => {
    const limite = new ApiError(ErrorCode.LIMITE_EXCEDIDO, 120)
    expect(falhaDaFuncao('suspender', limite)).toEqual({ texto: textoDoErroDaOperacao(limite), listaMudou: false })
    const outro = new ApiError(ErrorCode.INDISPONIVEL_TENTE_DE_NOVO)
    expect(falhaDaFuncao('retomar', outro)).toEqual({ texto: textoDoErroDaOperacao(outro), listaMudou: false })
    // Um erro que não é da API, mesmo com o código na mão, não é "não encontrado".
    expect(falhaDaFuncao('retomar', { codigo: ErrorCode.NAO_ENCONTRADO }).listaMudou).toBe(false)
  })
})

describe('os anúncios', () => {
  it('suspender diz onde: em todas as escolas, ou na escola', () => {
    expect(anuncioDaSuspensao(NOME, { tipo: 'todas' })).toBe(`A função "${NOME}" está suspensa em todas as escolas.`)
    expect(anuncioDaSuspensao(NOME, NA_ESCOLA)).toBe(`A função "${NOME}" está suspensa na escola Colégio Aurora, da rede Rede do Norte.`)
  })

  it('retomar em todas diz que onde outra suspensão a segura ela segue suspensa, livre ou não', () => {
    const texto = `A suspensão da função "${NOME}" em todas as escolas foi retomada. Onde outra suspensão a segura, ela segue suspensa.`
    expect(anuncioDaRetomada(NOME, { tipo: 'todas' }, false)).toBe(texto)
    expect(anuncioDaRetomada(NOME, { tipo: 'todas' }, true)).toBe(texto)
  })

  it('retomar numa escola só diz que voltou a funcionar quando nenhuma outra suspensão a segura', () => {
    expect(anuncioDaRetomada(NOME, NA_ESCOLA, true)).toBe(`A função "${NOME}" voltou a funcionar na escola Colégio Aurora, da rede Rede do Norte.`)
    expect(anuncioDaRetomada(NOME, NA_ESCOLA, false)).toBe(`A suspensão da Turmma na função "${NOME}" foi retomada na escola Colégio Aurora, da rede Rede do Norte, mas outra suspensão ainda a segura.`)
  })
})
