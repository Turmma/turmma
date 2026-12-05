import { evolucaoDaTurmaResponseSchema } from '@educa/shared'
import { useQuery } from '@tanstack/react-query'
import { DESEMPENHO_QUERY_KEY } from '../../../../api/chaves-do-professor'
import { authedGet } from '../../../../api/sessao'

/** Por quanto tempo, com a aba aberta, voltar à janela não relê a evolução (Tech Spec de atencao-na-turma, seção 7c). */
export const FRESCOR_DA_EVOLUCAO_MS = 60_000

/**
 * O acerto da turma por habilidade e atividade a atividade (`GET /v1/turmas/:id/evolucao`; atencao-na-turma, 11.0; RF3, RF4; D88): é o
 * que a aba Hoje, projetada em sala, mostra no lugar do `/desempenho`, que traz nome. A resposta não tem id nem nome de aluno, e as
 * contagens de alunos já chegam com o piso de 3. A chave mora **sob `DESEMPENHO_QUERY_KEY`**: o que a aprovação de um lote invalida
 * (`recarregarDepoisDoLote`) relê também a evolução. Uma leitura por abertura da aba, sem releitura em intervalo, e fora da tela nem a
 * resposta nem a chave com o id da turma ficam na memória (`gcTime: 0`), como nas outras leituras da turma.
 */
export function useEvolucaoDaTurma(turmaId: string) {
  return useQuery({
    queryKey: [...DESEMPENHO_QUERY_KEY, 'evolucao', turmaId],
    queryFn: ({ signal }) => authedGet(`/v1/turmas/${encodeURIComponent(turmaId)}/evolucao`, evolucaoDaTurmaResponseSchema, signal),
    staleTime: FRESCOR_DA_EVOLUCAO_MS,
    gcTime: 0,
  })
}
