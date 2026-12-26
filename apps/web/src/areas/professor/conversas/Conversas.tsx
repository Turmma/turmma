import { Page } from '../../../components/ui/Page'
import { usePageTitle } from '../../../document-title'
import { ListaDeConversas } from './ListaDeConversas'

/**
 * "Conversas" (`/professor/conversas`): a mesma lista da lateral, numa tela. É por onde o trilho (768 a 1023 px, e a lateral
 * recolhida) chega a ela.
 */
export default function Conversas() {
  usePageTitle('Conversas')
  return (
    <Page titulo="Conversas" largura="conversa">
      <ListaDeConversas />
    </Page>
  )
}
