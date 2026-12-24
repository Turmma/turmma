import { createContext, useContext } from 'react'

/**
 * A âncora da lista de conversas (chat-e-ferramentas-professor, 6.0): um elemento vazio que a casca desenha dentro da lateral
 * aberta (no computador e na gaveta aberta), abaixo dos lugares, e que a área do professor preenche por `createPortal`, como
 * o sino (`../sino-anchor-context.ts`). A casca é da entrada e **não importa nada da área**: ela só guarda o elemento.
 *
 * `null` é a casca sem lateral aberta agora (o trilho, a gaveta fechada, o celular) e quem não está dentro dela: a lista não
 * se desenha, e nada é lido.
 */
export interface ConversasAnchorContextValue {
  readonly elemento: HTMLElement | null
}

export const ConversasAnchorContext = createContext<ConversasAnchorContextValue>({ elemento: null })

/** O elemento onde a lista de conversas se desenha, ou `null` enquanto não existe. */
export function useConversasAnchor(): HTMLElement | null {
  return useContext(ConversasAnchorContext).elemento
}
