import { ErrorCode, type QuestaoParaCorrigir } from '@educa/shared'
import { describe, expect, it } from 'vitest'
import { ApiError } from '../../../api/client'
import {
  avisoDaDevolutivaVazia,
  devolutivaCabe,
  esperaCorrecao,
  haOQueSalvar,
  limitarADevolutiva,
  numeroDoEndereco,
  pedidoDeCorrecao,
  posicaoDaPrimeiraPendente,
  rascunhoDaResposta,
  rubricaCompleta,
  TEXTO_DO_SALVAMENTO_INCERTO,
  textoDaFalhaDeSalvar,
  textoDasPendentes,
  textoDoContadorDaDevolutiva,
  type RespostaParaCorrigir,
} from './corrigir'

const nivel = (nome: string) => ({ nome, descricao: `Nível ${nome} sintético.` })
const QUESTAO: QuestaoParaCorrigir = {
  formato: 'discursiva',
  enunciado: 'Enunciado sintético.',
  limiteDeCaracteres: 800,
  rubrica: { criterios: [{ nome: 'Argumentação', niveis: [nivel('0'), nivel('1'), nivel('2')] }, { nome: 'Coesão', niveis: [nivel('0'), nivel('1')] }] },
}
const REDACAO: QuestaoParaCorrigir = { ...QUESTAO, formato: 'redacao', genero: 'Artigo de opinião', limiteDeCaracteres: 5000 }
const AGORA = '2026-12-06T12:00:00.000Z'
const escrita = (ordem: number, correcao?: RespostaParaCorrigir['correcao']): RespostaParaCorrigir => ({ ref: ordem.toString(16).padStart(32, '0'), ordem, texto: 'Texto sintético.', emBranco: false, ...(correcao === undefined ? {} : { correcao }) })
const emBranco = (ordem: number, correcao?: RespostaParaCorrigir['correcao']): RespostaParaCorrigir => ({ ...escrita(ordem, correcao), texto: '', emBranco: true })
const corrigida = { niveis: [2, 1], devolutiva: 'Bom trabalho.', corrigidaEm: AGORA, aprovada: false }

describe('qual resposta abre (RF12)', () => {
  it('a primeira que espera correção; com três corrigidas, a quarta', () => {
    const lista = [escrita(1, corrigida), escrita(2, corrigida), escrita(3, corrigida), escrita(4), escrita(5)]
    expect(posicaoDaPrimeiraPendente(lista)).toBe(3)
  })

  it('a em branco não espera nada, e sem pendente a tela abre na primeira da lista', () => {
    expect(esperaCorrecao(emBranco(1))).toBe(false)
    expect(esperaCorrecao(escrita(1))).toBe(true)
    expect(esperaCorrecao(escrita(1, corrigida))).toBe(false)
    expect(posicaoDaPrimeiraPendente([emBranco(1), escrita(2, corrigida)])).toBe(0)
    expect(posicaoDaPrimeiraPendente([emBranco(1), escrita(2), escrita(3)])).toBe(1)
  })
})

describe('o que a professora marcou', () => {
  it('abre com o que já está gravado, ou com nada marcado; a em branco não tem nível', () => {
    expect(rascunhoDaResposta(escrita(1), QUESTAO)).toEqual({ niveis: [null, null], devolutiva: '' })
    expect(rascunhoDaResposta(escrita(1, corrigida), QUESTAO)).toEqual({ niveis: [2, 1], devolutiva: 'Bom trabalho.' })
    expect(rascunhoDaResposta(emBranco(1), QUESTAO)).toEqual({ niveis: [], devolutiva: '' })
    expect(rascunhoDaResposta(emBranco(1, { niveis: null, devolutiva: 'Sem resposta.', corrigidaEm: AGORA, aprovada: false }), QUESTAO)).toEqual({ niveis: [], devolutiva: 'Sem resposta.' })
  })

  it('a rubrica só está completa com um nível em cada critério, e o nível 0 conta', () => {
    expect(rubricaCompleta({ niveis: [0, 0], devolutiva: '' })).toBe(true)
    expect(rubricaCompleta({ niveis: [0, null], devolutiva: '' })).toBe(false)
    expect(rubricaCompleta({ niveis: [], devolutiva: '' })).toBe(false)
  })

  it('a resposta escrita só salva com a rubrica completa; a em branco, com devolutiva ou com correção anterior', () => {
    expect(haOQueSalvar(escrita(1), { niveis: [1, null], devolutiva: 'x' })).toBe(false)
    expect(haOQueSalvar(escrita(1), { niveis: [1, 0], devolutiva: '' })).toBe(true)
    expect(haOQueSalvar(emBranco(1), { niveis: [], devolutiva: '   ' })).toBe(false)
    expect(haOQueSalvar(emBranco(1), { niveis: [], devolutiva: 'Sem resposta.' })).toBe(true)
    expect(haOQueSalvar(emBranco(1, { niveis: null, devolutiva: 'x', corrigidaEm: AGORA, aprovada: false }), { niveis: [], devolutiva: '' })).toBe(true)
  })

  it('o pedido leva um nível por critério e a devolutiva nula quando vazia; na em branco, níveis nulos', () => {
    expect(pedidoDeCorrecao(escrita(1), { niveis: [2, 0], devolutiva: '  \n ' })).toEqual({ niveis: [2, 0], devolutiva: null })
    expect(pedidoDeCorrecao(escrita(1), { niveis: [2, 0], devolutiva: ' Bom. ' })).toEqual({ niveis: [2, 0], devolutiva: ' Bom. ' })
    expect(pedidoDeCorrecao(emBranco(1), { niveis: [], devolutiva: 'Sem resposta.' })).toEqual({ niveis: null, devolutiva: 'Sem resposta.' })
  })

  it('devolutiva vazia com os níveis marcados avisa; sem os níveis, ou na em branco, não avisa', () => {
    expect(avisoDaDevolutivaVazia(escrita(1), { niveis: [1, 1], devolutiva: '' })).toMatch(/Você pode salvar assim/)
    expect(avisoDaDevolutivaVazia(escrita(1), { niveis: [1, 1], devolutiva: 'Bom.' })).toBeUndefined()
    expect(avisoDaDevolutivaVazia(escrita(1), { niveis: [1, null], devolutiva: '' })).toBeUndefined()
    expect(avisoDaDevolutivaVazia(emBranco(1), { niveis: [], devolutiva: '' })).toBeUndefined()
    // A em branco não leva o aviso nem com os critérios marcados no rascunho.
    expect(avisoDaDevolutivaVazia(emBranco(1), { niveis: [1, 1], devolutiva: '' })).toBeUndefined()
  })
})

describe('a devolutiva e o teto do formato', () => {
  it('1.500 na discursiva e 3.000 na redação, por pontos de código: o emoji conta 1 e o que passa não entra', () => {
    expect(devolutivaCabe('a'.repeat(1500), QUESTAO)).toBe(true)
    expect(devolutivaCabe('a'.repeat(1501), QUESTAO)).toBe(false)
    expect(devolutivaCabe('a'.repeat(3000), { ...REDACAO })).toBe(true)
    expect(devolutivaCabe('a'.repeat(3001), { ...REDACAO })).toBe(false)
    expect(devolutivaCabe('😀'.repeat(1500), QUESTAO)).toBe(true)
    expect(Array.from(limitarADevolutiva('😀'.repeat(1600), QUESTAO))).toHaveLength(1500)
    expect(limitarADevolutiva('curta', QUESTAO)).toBe('curta')
  })

  it('o contador diz quanto já tem e o teto do formato', () => {
    expect(textoDoContadorDaDevolutiva('abc', QUESTAO)).toBe('3 de 1.500 caracteres')
    expect(textoDoContadorDaDevolutiva('😀', REDACAO)).toBe('1 de 3.000 caracteres')
  })
})

describe('o endereço e os textos', () => {
  it('o número da questão vai de 1 a 20 e sem enfeite', () => {
    for (const ok of ['1', '9', '10', '19', '20']) expect(numeroDoEndereco(ok), ok).toBe(Number(ok))
    for (const ruim of ['0', '21', '01', '4.5', '-1', '', 'a', '4 ']) expect(numeroDoEndereco(ruim), ruim).toBeUndefined()
  })

  it('a falha que não diz se gravou manda salvar de novo; as outras dizem a frase do catálogo', () => {
    expect(textoDaFalhaDeSalvar(new ApiError(ErrorCode.TEMPO_ESGOTADO, undefined, 'cliente'))).toBe(TEXTO_DO_SALVAMENTO_INCERTO)
    expect(textoDaFalhaDeSalvar(new ApiError(ErrorCode.INDISPONIVEL_TENTE_DE_NOVO))).toBe(TEXTO_DO_SALVAMENTO_INCERTO)
    expect(TEXTO_DO_SALVAMENTO_INCERTO).toMatch(/pode ter sido/)
    expect(textoDaFalhaDeSalvar(new ApiError(ErrorCode.CONFLITO))).toMatch(/mudou/)
    expect(textoDaFalhaDeSalvar(new ApiError(ErrorCode.NIVEL_INVALIDO))).not.toBe(TEXTO_DO_SALVAMENTO_INCERTO)
  })

  it('quantas esperam, em português', () => {
    expect(textoDasPendentes(0)).toBe('Todas corrigidas')
    expect(textoDasPendentes(1)).toBe('Falta 1 resposta')
    expect(textoDasPendentes(12)).toBe('Faltam 12 respostas')
  })

  it('nenhuma frase fala em nota, conceito ou pontuação (D55)', () => {
    const frases = [TEXTO_DO_SALVAMENTO_INCERTO, textoDasPendentes(3), avisoDaDevolutivaVazia(escrita(1), { niveis: [1, 1], devolutiva: '' }) ?? '']
    for (const frase of frases) expect(frase).not.toMatch(/\b(nota|conceito|pontua)/i)
  })
})
