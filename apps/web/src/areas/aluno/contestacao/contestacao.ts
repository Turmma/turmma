import { ErrorCode, type ContestacaoDoAluno, type QuestaoDaProva, type SituacaoDaContestacao } from '@educa/shared'
import { ApiError, AVISO_DE_SALVAMENTO_INCERTO, errorMessage, isSalvamentoIncerto } from '../../../api/client'
import { formatDayOfInstant } from '../../../format'
import { alternativaOriginal } from '../atividade'

/**
 * O que a contestação de uma questão diz ao aluno (correcao-e-atencao, 12.0; PRD, RF3; `cenarios.md` §4). O aluno só marca a alternativa que acha certa: **não há texto dele** em lugar nenhum. Nada aqui fala em nota (D46),
 * compara com colega ou diz quem decidiu (D85).
 */

export const ROTULO_DE_CONTESTAR = 'Contestar esta questão'
export const PERGUNTA_DA_CONTESTACAO = 'Qual você acha que é a resposta certa?'
export const EFEITO_DE_CONTESTAR = 'Quem dá a aula vai ver e responder aqui.'
export const ROTULO_DE_ENVIAR_A_CONTESTACAO = 'Enviar a contestação'
export const ROTULO_ENVIANDO_A_CONTESTACAO = 'Enviando…'
export const AVISO_DE_MUITAS_CONTESTACOES = 'Muitas contestações em pouco tempo. Espere um minuto e tente de novo.'

export function tituloDaContestacao(posicao: number): string {
  return `Contestar a questão ${String(posicao)}`
}

/** As alternativas que o aluno pode marcar: todas menos a do gabarito que ele lê, **na ordem em que ele as viu** (a prova pode ter chegado embaralhada), cada uma pelo índice original. */
export function alternativasParaContestar(questao: Pick<QuestaoDaProva, 'alternativas' | 'ordemDasAlternativas'>, gabarito: number): readonly number[] {
  return questao.alternativas.map((_, posicao) => alternativaOriginal(questao, posicao)).filter((original) => original !== gabarito)
}

/** O que se lê da contestação já feita: a frase e, na recusada, a justificativa de quem dá a aula e o que veio depois dela. */
export interface TextoDaContestacao {
  readonly frase: string
  readonly justificativa?: string
  readonly depois?: string
}

const RECUSADA = 'Recusada por quem dá a aula:'

function recusada(contestacao: ContestacaoDoAluno): TextoDaContestacao {
  return { frase: RECUSADA, ...(contestacao.justificativa === null ? {} : { justificativa: contestacao.justificativa }) }
}

/** Uma entrada por `situacao`, e o tipo cobra todas: a frase sai **só** dela, nunca do `estado` nem da data (`cenarios.md` §4). */
const POR_SITUACAO: Readonly<Record<SituacaoDaContestacao, (contestacao: ContestacaoDoAluno) => TextoDaContestacao>> = {
  aberta: () => ({ frase: 'Contestação enviada. Quem dá a aula ainda vai responder.' }),
  aceita_esperando: () => ({ frase: 'Aceita: o gabarito foi corrigido. O resultado muda quando quem dá a aula aprovar a nova correção.' }),
  aceita_valendo: () => ({ frase: 'Aceita: o gabarito foi corrigido, e o seu resultado já é o novo.' }),
  aceita_corrigida_de_novo: ({ decididaEm }) => ({ frase: `Aceita${decididaEm === null ? '' : ` em ${formatDayOfInstant(decididaEm)}`}. Depois, o gabarito desta questão foi corrigido de novo.` }),
  recusada,
  recusada_e_corrigida: (contestacao) => ({ ...recusada(contestacao), depois: 'Depois, o gabarito foi corrigido para a alternativa que você marcou.' }),
}

export function textoDaContestacao(contestacao: ContestacaoDoAluno): TextoDaContestacao {
  return POR_SITUACAO[contestacao.situacao](contestacao)
}

/** O que a tela faz com a contestação que não foi confirmada. `releia`: o que está na tela pode estar velho; a folha fecha, a frase fica na questão e o resultado é relido. Sem ele, a frase fica na folha. */
export interface FalhaDaContestacao {
  readonly texto: string
  readonly releia: boolean
}

export function falhaDaContestacao(erro: unknown): FalhaDaContestacao {
  if (erro instanceof ApiError && erro.codigo === ErrorCode.JA_CONTESTADA) return { texto: errorMessage(erro), releia: true }
  if (isSalvamentoIncerto(erro)) return { texto: AVISO_DE_SALVAMENTO_INCERTO, releia: true }
  if (erro instanceof ApiError && erro.codigo === ErrorCode.LIMITE_EXCEDIDO) return { texto: AVISO_DE_MUITAS_CONTESTACOES, releia: false }
  return { texto: errorMessage(erro), releia: false }
}
