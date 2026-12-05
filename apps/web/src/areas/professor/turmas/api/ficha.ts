import { fichaDoAlunoResponseSchema } from '@educa/shared'
import { useQuery } from '@tanstack/react-query'
import { DESEMPENHO_QUERY_KEY } from '../../../../api/chaves-do-professor'
import { authedGet } from '../../../../api/sessao'

/**
 * A ficha de um aluno da turma (`GET /v1/turmas/:id/alunos/:alunoId/ficha`; atencao-na-turma, 10.0; RF2). A chave mora **sob
 * `DESEMPENHO_QUERY_KEY`**: o que a aprovação de um lote invalida (`recarregarDepoisDoLote`) relê também a ficha aberta. A resposta é o
 * trabalho de um aluno, e por isso não fica guardada depois de a ficha fechar (`gcTime: 0`).
 */
export function useFichaDoAluno(turmaId: string, alunoId: string) {
  return useQuery({
    queryKey: [...DESEMPENHO_QUERY_KEY, 'ficha', turmaId, alunoId],
    queryFn: ({ signal }) => authedGet(`/v1/turmas/${encodeURIComponent(turmaId)}/alunos/${encodeURIComponent(alunoId)}/ficha`, fichaDoAlunoResponseSchema, signal),
    gcTime: 0,
  })
}
