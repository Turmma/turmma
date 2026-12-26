import { ErrorCode, mensagemAceitaResponseSchema, mensagensDaConversaResponseSchema, renomearConversaResponseSchema, type RenomearConversaResponse, type MensagemDaConversa, type MensagemAoAssistenteRequest, type MensagensDaConversaResponse, type MensagemAceitaResponse } from '@educa/shared'
import { infiniteQueryOptions } from '@tanstack/react-query'
import { CONVERSA_QUERY_KEY } from '../../../../api/chaves-do-professor'
import { codigoDoErro } from '../../../../api/ciclo-de-execucao'
import { EMPTY_BODY } from '../../../../api/client'
import { authedGet, authedRequest } from '../../../../api/sessao'

/**
 * Uma conversa da professora com o Assistente de ensino (`GET /v1/assistente/conversas/:id/mensagens`). **Só ela lê** (regra
 * 70, item 8): a escola e a dona vêm do token, e a conversa alheia, apagada ou inexistente responde `NAO_ENCONTRADO`. Fica
 * só na memória da aba, no cache que toda troca de sessão esvazia (`main.tsx`): nunca em `localStorage`.
 *
 * A chave começa por `CONVERSA_QUERY_KEY`: a execução que conclui lê de novo pelo prefixo. A primeira página são as
 * mensagens mais recentes; cada página seguinte, as anteriores (`?antes=<id>`).
 */
export function conversaDoAssistenteQueryOptions(conversaId: string) {
  const caminho = `/v1/assistente/conversas/${encodeURIComponent(conversaId)}/mensagens`
  return infiniteQueryOptions({
    queryKey: [...CONVERSA_QUERY_KEY, conversaId],
    queryFn: ({ pageParam, signal }) => authedGet(pageParam === undefined ? caminho : `${caminho}?antes=${encodeURIComponent(pageParam)}`, mensagensDaConversaResponseSchema, signal),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (ultima) => ultima.anterior,
  })
}

/**
 * As mensagens das páginas lidas, **da mais antiga para a mais nova**: cada página vem nessa ordem, e as páginas vêm da
 * mais recente para a mais antiga. A mensagem que aparecer em duas páginas (uma chegou entre uma leitura e outra) fica
 * uma vez só.
 */
export function mensagensEmOrdem(paginas: readonly MensagensDaConversaResponse[]): MensagemDaConversa[] {
  const vistas = new Set<string>()
  const mensagens: MensagemDaConversa[] = []
  for (const pagina of [...paginas].reverse())
    for (const mensagem of pagina.mensagens) {
      if (vistas.has(mensagem.id)) continue
      vistas.add(mensagem.id)
      mensagens.push(mensagem)
    }
  return mensagens
}

/** `POST /v1/assistente/mensagens`: responde 202 com a execução e a conversa. A resposta do Assistente chega pela execução. */
export function sendMensagemAoAssistente(pedido: MensagemAoAssistenteRequest): Promise<MensagemAceitaResponse> {
  return authedRequest('/v1/assistente/mensagens', mensagemAceitaResponseSchema, { metodo: 'POST', corpo: pedido })
}

/** `PATCH /v1/assistente/conversas/:id`: o nome novo da conversa dela, em qualquer ano (F7; RF3). */
export function renameConversa(conversaId: string, titulo: string): Promise<RenomearConversaResponse> {
  return authedRequest(`/v1/assistente/conversas/${encodeURIComponent(conversaId)}`, renomearConversaResponseSchema, { metodo: 'PATCH', corpo: { titulo } })
}

/**
 * `DELETE /v1/assistente/conversas/:id` (F7; RF3). `NAO_ENCONTRADO` vale como apagada: é o que o segundo pedido recebe quando
 * o primeiro gravou e a resposta se perdeu, e o que recebe quem apaga a que já saiu em outra aba.
 */
export async function deleteConversa(conversaId: string): Promise<void> {
  try {
    await authedRequest(`/v1/assistente/conversas/${encodeURIComponent(conversaId)}`, EMPTY_BODY, { metodo: 'DELETE' })
  } catch (erro) {
    if (codigoDoErro(erro) !== ErrorCode.NAO_ENCONTRADO) throw erro
  }
}
