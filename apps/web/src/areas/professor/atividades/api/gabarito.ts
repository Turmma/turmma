import { gabaritoCorrigidoResponseSchema, gabaritoLidoResponseSchema, type CorrigirGabaritoRequest, type GabaritoCorrigidoResponse } from '@educa/shared'
import { queryOptions } from '@tanstack/react-query'
import { CORRECAO_QUERY_KEY } from '../../../../api/chaves-do-professor'
import { authedGet, authedRequest } from '../../../../api/sessao'

/**
 * O gabarito corrigido depois da correção (correcao-e-atencao, 10.0; Tech Spec, seções 4 e 8), pelo professor da turma. A escola, o ano e a pessoa vêm do token: o que vai no pedido é a questão e a
 * alternativa que passa a ser a certa.
 */
const caminho = (atividadeAplicadaId: string) => `/v1/atividades-aplicadas/${encodeURIComponent(atividadeAplicadaId)}/gabarito`

function leituraDoGabarito(atividadeAplicadaId: string, queryKey: readonly (string | number)[]) {
  return queryOptions({
    queryKey: [...queryKey],
    queryFn: ({ signal }) => authedGet(caminho(atividadeAplicadaId), gabaritoLidoResponseSchema, signal),
    gcTime: 0,
  })
}

/**
 * `GET …/gabarito`: o que vale, as turmas em que a atividade foi aplicada e as contestações abertas, em contagem. A chave fica debaixo da da correção, e por isso o que relê o lote
 * (`recarregarDepoisDoLote`) relê o gabarito junto. Sai da memória com o diálogo (`gcTime: 0`).
 */
export function gabaritoQueryOptions(atividadeAplicadaId: string) {
  return leituraDoGabarito(atividadeAplicadaId, [...CORRECAO_QUERY_KEY, 'gabarito', atividadeAplicadaId])
}

/**
 * A leitura **de depois** de uma correção, de onde sai o estado do lote de cada turma. Chave nova por correção (`correcao`, o instante em que o pedido saiu): o que foi lido antes dela, e que diria
 * "o resultado aprovado já está neste gabarito" do lote de antes, não responde por ela nem quando a releitura falha.
 */
export function gabaritoDepoisQueryOptions(atividadeAplicadaId: string, correcao: number) {
  return leituraDoGabarito(atividadeAplicadaId, [...CORRECAO_QUERY_KEY, 'gabarito', atividadeAplicadaId, 'depois', correcao])
}

/** `POST …/gabarito`: grava o novo gabarito da questão e recorrige as aplicações encerradas; o lote que sai nasce pendente, e responde o que aconteceu em cada aplicação. */
export function corrigirGabarito(atividadeAplicadaId: string, pedido: CorrigirGabaritoRequest): Promise<GabaritoCorrigidoResponse> {
  return authedRequest(caminho(atividadeAplicadaId), gabaritoCorrigidoResponseSchema, { metodo: 'POST', corpo: pedido })
}
