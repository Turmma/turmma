import { contestacaoRecusadaResponseSchema, listaDeContestacoesResponseSchema, type ContestacaoRecusadaResponse, type RecusarContestacaoRequest } from '@educa/shared'
import { queryOptions } from '@tanstack/react-query'
import { CORRECAO_QUERY_KEY } from '../../../../api/chaves-do-professor'
import { authedGet, authedRequest } from '../../../../api/sessao'

/**
 * As contestações de questão pelo professor da turma (correcao-e-atencao, 11.0; Tech Spec, seções 4 e 8): a lista da aplicação e a recusa. **Aceitar é corrigir o gabarito** (`api/gabarito.ts`). A escola, o ano e a pessoa
 * vêm do token: o que vai no pedido é a justificativa.
 */

/**
 * `GET /v1/atividades-aplicadas/:id/contestacoes`: as da aplicação, com o nome do aluno. A chave fica debaixo da da correção, e por isso o que relê o lote (`recarregarDepoisDoLote`: depois de corrigir o gabarito, e de
 * recusar) relê a lista junto. Traz nome de aluno: sai da memória com a tela (`gcTime: 0`).
 */
export function contestacoesQueryOptions(atividadeAplicadaId: string) {
  return queryOptions({
    queryKey: [...CORRECAO_QUERY_KEY, 'contestacoes', atividadeAplicadaId],
    queryFn: ({ signal }) => authedGet(`/v1/atividades-aplicadas/${encodeURIComponent(atividadeAplicadaId)}/contestacoes`, listaDeContestacoesResponseSchema, signal),
    gcTime: 0,
  })
}

/** `POST /v1/contestacoes/:id/recusar`: a recusa com a justificativa, que o aluno lê. A que já tinha decisão responde `CONTESTACAO_JA_DECIDIDA`. */
export function recusarContestacao(contestacaoId: string, pedido: RecusarContestacaoRequest): Promise<ContestacaoRecusadaResponse> {
  return authedRequest(`/v1/contestacoes/${encodeURIComponent(contestacaoId)}/recusar`, contestacaoRecusadaResponseSchema, { metodo: 'POST', corpo: pedido })
}
