import { ErrorCode, MENSAGENS_DE_ERRO, SITUACOES_DA_CONTESTACAO, type ContestacaoDoAluno, type SituacaoDaContestacao } from '@educa/shared'
import { describe, expect, it } from 'vitest'
import { ApiError } from '../../../api/client'
import { alternativasParaContestar, falhaDaContestacao, textoDaContestacao } from './contestacao'

/** As frases e as decisões da contestação (correcao-e-atencao, 12.0; PRD, RF3; `cenarios.md` §4, "Textos" e "Erros"). A tela inteira é de `Contestar.test.tsx`. */

// Meio-dia em UTC: o dia é o mesmo no fuso do Brasil e no do teste (Tóquio).
const DECIDIDA_EM = '2026-12-01T12:00:00.000Z'
const JUSTIFICATIVA = 'A alternativa que você marcou não fecha a conta do enunciado.'

const contestacao = (situacao: SituacaoDaContestacao, campos: Partial<ContestacaoDoAluno> = {}): ContestacaoDoAluno => ({
  questao: 1,
  alternativa: 2,
  estado: 'aceita',
  situacao,
  justificativa: null,
  criadaEm: '2026-11-30T12:00:00.000Z',
  decididaEm: DECIDIDA_EM,
  ...campos,
})

describe('textoDaContestacao: uma frase por `situacao`', () => {
  const RECUSADA = 'Recusada por quem dá a aula:'
  const ESPERADO: Record<SituacaoDaContestacao, ReturnType<typeof textoDaContestacao>> = {
    aberta: { frase: 'Contestação enviada. Quem dá a aula ainda vai responder.' },
    aceita_esperando: { frase: 'Aceita: o gabarito foi corrigido. O resultado muda quando quem dá a aula aprovar a nova correção.' },
    aceita_valendo: { frase: 'Aceita: o gabarito foi corrigido, e o seu resultado já é o novo.' },
    aceita_corrigida_de_novo: { frase: 'Aceita em 01/12/2026. Depois, o gabarito desta questão foi corrigido de novo.' },
    recusada: { frase: RECUSADA, justificativa: JUSTIFICATIVA },
    recusada_e_corrigida: { frase: RECUSADA, justificativa: JUSTIFICATIVA, depois: 'Depois, o gabarito foi corrigido para a alternativa que você marcou.' },
  }

  it('os seis valores, cada um com o texto do `cenarios.md` §4', () => {
    for (const situacao of SITUACOES_DA_CONTESTACAO) {
      const justificativa = situacao.startsWith('recusada') ? JUSTIFICATIVA : null
      expect(textoDaContestacao(contestacao(situacao, { justificativa })), situacao).toEqual(ESPERADO[situacao])
    }
  })

  it('a frase sai só da `situacao`: a mesma, com estado, justificativa e alternativa diferentes, diz o mesmo; a justificativa só entra na recusa', () => {
    for (const estado of ['aberta', 'aceita', 'recusada'] as const) {
      expect(textoDaContestacao(contestacao('aceita_valendo', { estado, justificativa: JUSTIFICATIVA, alternativa: 0 })), estado).toEqual(ESPERADO.aceita_valendo)
      expect(textoDaContestacao(contestacao('aberta', { estado, justificativa: JUSTIFICATIVA })), estado).toEqual(ESPERADO.aberta)
    }
  })

  it('sem a data da decisão ou sem a justificativa (o contrato as deixa nulas), a frase não inventa nenhuma das duas', () => {
    expect(textoDaContestacao(contestacao('aceita_corrigida_de_novo', { decididaEm: null }))).toEqual({ frase: 'Aceita. Depois, o gabarito desta questão foi corrigido de novo.' })
    expect(textoDaContestacao(contestacao('recusada', { justificativa: null }))).toStrictEqual({ frase: RECUSADA })
  })
})

describe('alternativasParaContestar', () => {
  it('todas menos a do gabarito, pelo índice original e na ordem em que o aluno as viu', () => {
    const embaralhada = { alternativas: ['Seis', 'Quatro', 'Sete', 'Cinco'], ordemDasAlternativas: [2, 0, 3, 1] }
    expect(alternativasParaContestar(embaralhada, 0)).toEqual([2, 3, 1])
    expect(alternativasParaContestar(embaralhada, 3)).toEqual([2, 0, 1])
  })
})

describe('falhaDaContestacao: código → frase → ação (`cenarios.md` §4, "Erros")', () => {
  it('`JA_CONTESTADA` diz a frase dela e relê', () => {
    expect(falhaDaContestacao(new ApiError(ErrorCode.JA_CONTESTADA))).toEqual({ texto: 'Você já contestou esta questão. A resposta aparece aqui.', releia: true })
  })

  it('o prazo estourado e a conexão que cai ficam em dúvida e relêem', () => {
    const incerto = { texto: 'Não sabemos se foi salvo. Confira abaixo antes de tentar de novo.', releia: true }
    expect(falhaDaContestacao(new ApiError(ErrorCode.TEMPO_ESGOTADO, undefined, 'cliente'))).toEqual(incerto)
    expect(falhaDaContestacao(new ApiError(ErrorCode.INDISPONIVEL_TENTE_DE_NOVO))).toEqual(incerto)
  })

  it('o 429 manda esperar um minuto, sem reler', () => {
    expect(falhaDaContestacao(new ApiError(ErrorCode.LIMITE_EXCEDIDO, 40))).toEqual({ texto: 'Muitas contestações em pouco tempo. Espere um minuto e tente de novo.', releia: false })
  })

  it('o código num erro que não é da API não vale: é erro interno, sem reler', () => {
    const interno = { texto: MENSAGENS_DE_ERRO.ERRO_INTERNO, releia: false }
    for (const codigo of [ErrorCode.JA_CONTESTADA, ErrorCode.TEMPO_ESGOTADO, ErrorCode.LIMITE_EXCEDIDO]) expect(falhaDaContestacao({ codigo }), codigo).toEqual(interno)
  })

  it('o resto diz a frase do catálogo, sem reler', () => {
    expect(falhaDaContestacao(new ApiError(ErrorCode.NAO_ENCONTRADO))).toEqual({ texto: MENSAGENS_DE_ERRO.NAO_ENCONTRADO, releia: false })
    expect(falhaDaContestacao(new Error('qualquer'))).toEqual({ texto: MENSAGENS_DE_ERRO.ERRO_INTERNO, releia: false })
  })
})
