import { conversasDoAssistenteResponseSchema, type ConversasDoAssistenteResponse, type ResumoDaConversa } from '@educa/shared'
import { infiniteQueryOptions } from '@tanstack/react-query'
import { CONVERSAS_QUERY_KEY } from '../../../../api/chaves-do-professor'
import { authedGet } from '../../../../api/sessao'

const CAMINHO = '/v1/assistente/conversas'

/**
 * As conversas da professora na escola ativa (`GET /v1/assistente/conversas`): a escola e a dona vêm do token. Paginada por
 * cursor. A chave começa por `CONVERSA_QUERY_KEY`: quem a invalida (a resposta que chega, o renomear, o apagar) relê a lista
 * também, e o pedido aceito a invalida sozinha (`useEnvioDaConversa`). Fica só na memória da aba, no cache que toda troca de
 * sessão esvazia.
 */
export const conversasQueryOptions = infiniteQueryOptions({
  queryKey: CONVERSAS_QUERY_KEY,
  queryFn: ({ pageParam, signal }) => authedGet(pageParam === undefined ? CAMINHO : `${CAMINHO}?cursor=${encodeURIComponent(pageParam)}`, conversasDoAssistenteResponseSchema, signal),
  initialPageParam: undefined as string | undefined,
  getNextPageParam: (ultima) => ultima.proximo,
})

/**
 * As conversas das páginas lidas, sem repetir: a que recebeu mensagem entre uma leitura e outra sobe na ordem e pode vir em
 * duas páginas.
 */
export function conversasDasPaginas(paginas: readonly ConversasDoAssistenteResponse[]): ResumoDaConversa[] {
  // No `Map`, a repetida fica no lugar em que apareceu primeiro.
  return [...new Map(paginas.flatMap((pagina) => pagina.conversas).map((conversa) => [conversa.id, conversa])).values()]
}
