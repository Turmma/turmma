import { createPortal } from 'react-dom'
import { useConversasAnchor } from '../../../components/conversas/conversas-anchor-context'
import { ListaDeConversas } from './ListaDeConversas'

/**
 * A lista de conversas dentro da lateral (chat-e-ferramentas-professor, 6.0): montada acima do `Switch` da área, como o sino,
 * por `lazy()`, e desenhada na âncora que a casca deixa vazia (`components/conversas/conversas-anchor-context.ts`). Sem lateral aberta não há
 * âncora, e a lista não é lida. Só a área do professor a monta.
 */
export default function ConversasNaLateral() {
  const ancora = useConversasAnchor()
  if (ancora === null) return null
  return createPortal(
    <nav aria-label="Suas conversas" className="flex min-h-0 min-w-0 flex-1 flex-col">
      <ListaDeConversas naLateral />
    </nav>,
    ancora,
  )
}
