import type { EstadoDeContestacao, SituacaoDaContestacao } from '@educa/shared'

/** O que a situação compara: o estado gravado, a alternativa que o aluno marcou e, **na questão contestada**, o gabarito do lote vigente (o aprovado, que ele lê) e o efetivo. */
export interface ContestacaoLida {
  readonly estado: EstadoDeContestacao
  readonly marcada: number
  readonly doLote: number | undefined
  readonly efetivo: number | undefined
}

/**
 * Como a contestação está **para o aluno** (correcao-e-atencao, 8.0; Tech Spec, seção 5.5), calculada na leitura **pela alternativa marcada** contra o lote vigente e o efetivo, nunca pela data nem só pelo estado. A recusada continua `recusada` no banco quando o
 * gabarito é depois corrigido para o que o aluno marcou: só a leitura o diz, e só depois de o lote vigente chegar lá (um recorrigido pendente não muda nada para ele). Função pura: nada daqui é nota (D46) nem texto sobre o aluno.
 */
export function situacaoDaContestacao({ estado, marcada, doLote, efetivo }: ContestacaoLida): SituacaoDaContestacao {
  if (estado === 'aberta') return 'aberta'
  const noLoteVigente = marcada === doLote
  if (estado === 'recusada') return noLoteVigente ? 'recusada_e_corrigida' : 'recusada'
  if (noLoteVigente) return 'aceita_valendo'
  return marcada === efetivo ? 'aceita_esperando' : 'aceita_corrigida_de_novo'
}
