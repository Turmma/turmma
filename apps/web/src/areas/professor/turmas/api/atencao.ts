import { atencaoDaTurmaResponseSchema } from '@educa/shared'
import { useQuery } from '@tanstack/react-query'
import { DESEMPENHO_QUERY_KEY } from '../../../../api/chaves-do-professor'
import { authedGet } from '../../../../api/sessao'

/**
 * Quem precisa de atenção na turma, com o motivo (`GET /v1/turmas/:id/atencao`; atencao-na-turma, 9.0; RF1, RF5; D88). A chave mora
 * **sob `DESEMPENHO_QUERY_KEY`**: o que a aprovação de um lote invalida (`recarregarDepoisDoLote`) relê também a lista. A resposta
 * traz nome de aluno, e por isso não fica guardada depois de a aba sair (`gcTime: 0`).
 */
export function useAtencaoDaTurma(turmaId: string) {
  return useQuery({
    queryKey: [...DESEMPENHO_QUERY_KEY, 'atencao', turmaId],
    queryFn: ({ signal }) => authedGet(`/v1/turmas/${encodeURIComponent(turmaId)}/atencao`, atencaoDaTurmaResponseSchema, signal),
    gcTime: 0,
  })
}
