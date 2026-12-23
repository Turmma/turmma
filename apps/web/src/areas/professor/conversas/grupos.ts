import type { ResumoDaConversa } from '@educa/shared'

/** O fuso que decide o que é "Hoje": o da escola, e não o do aparelho (RF2). */
const FUSO_DA_ESCOLA = 'America/Sao_Paulo'
const UM_DIA_EM_MS = 86_400_000
/** "Últimos 7 dias" vai até o sétimo dia antes de hoje, contando pelo calendário. */
const DIAS_DOS_ULTIMOS = 7

export type NomeDoGrupo = 'Hoje' | 'Ontem' | 'Últimos 7 dias' | 'Mais antigas'

export interface GrupoDeConversas {
  readonly nome: NomeDoGrupo
  readonly conversas: readonly ResumoDaConversa[]
}

/** O dia do calendário de um instante, no fuso da escola, como um número de dias: a diferença entre dois é a conta de dias. */
function diaNaEscola(instante: Date): number {
  const partes = new Intl.DateTimeFormat('en-CA', { timeZone: FUSO_DA_ESCOLA, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(instante)
  const parte = (tipo: Intl.DateTimeFormatPartTypes): number => Number(partes.find((lida) => lida.type === tipo)?.value)
  return Date.UTC(parte('year'), parte('month') - 1, parte('day')) / UM_DIA_EM_MS
}

function nomeDoGrupo(diasAtras: number): NomeDoGrupo {
  // Menor que um: a de hoje, e a que o relógio do servidor, adiantado, deixaria "amanhã".
  if (diasAtras < 1) return 'Hoje'
  if (diasAtras === 1) return 'Ontem'
  return diasAtras <= DIAS_DOS_ULTIMOS ? 'Últimos 7 dias' : 'Mais antigas'
}

/**
 * As conversas nos grupos da lista, na ordem em que vieram (a da última mensagem mais nova primeiro). Grupo sem conversa não
 * aparece.
 */
export function agruparPorDia(conversas: readonly ResumoDaConversa[], agora: Date): readonly GrupoDeConversas[] {
  const hoje = diaNaEscola(agora)
  const grupos = new Map<NomeDoGrupo, ResumoDaConversa[]>()
  for (const conversa of conversas) {
    const nome = nomeDoGrupo(hoje - diaNaEscola(new Date(conversa.atualizadaEm)))
    grupos.set(nome, [...(grupos.get(nome) ?? []), conversa])
  }
  return [...grupos].map(([nome, doGrupo]) => ({ nome, conversas: doGrupo }))
}
