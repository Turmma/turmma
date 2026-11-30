import type { ProvaAntesDeComecarResponse } from '@educa/shared'
import { Card } from '../../../components/ui/Card'
import { Page } from '../../../components/ui/Page'
import { usePageTitle } from '../../../document-title'
import { VoltarParaTarefas } from '../VoltarParaTarefas'
import { rotuloDaProvaNoPapel, TEXTO_DA_ESPERA_DO_PAPEL, TEXTO_DA_PROVA_NO_PAPEL } from '../atividade'

/**
 * A prova no papel, **antes de a professora aprovar a correção** (prova-no-papel, 18.0; RF17; `docs/interface.md` seção 2): "Prova no papel · <dia>", e nenhum "Começar" nem aviso da aba, porque não há prova na tela.
 * A porta de entrada a mostra quando `GET …/prova` responde como a prova que não começou com `modo` `papel_foto`: a folha lida, a ausente e a encerrada com o lote pendente caem aqui, sem que a tela distinga uma da
 * outra (a leitura da folha é ato da professora, e o aluno não a vê). **O dia é o da janela da aplicação**: o tipo da tela é só `titulo` e `janela` (`Pick`), de modo que o compilador recusa a tela que passasse a ler outro campo da resposta; nem a hora da leitura nem a versão do caderno são dela.
 */
export function ProvaNoPapel({ antes }: { antes: Pick<ProvaAntesDeComecarResponse, 'titulo' | 'janela'> }) {
  usePageTitle(antes.titulo)
  return (
    <Page titulo={antes.titulo} objeto antes={<VoltarParaTarefas />} largura="leitura">
      <Card titulo={rotuloDaProvaNoPapel(antes.janela)} className="flex flex-col gap-3">
        <p className="text-base text-tinta">{TEXTO_DA_PROVA_NO_PAPEL}</p>
        <p className="text-base text-tinta">{TEXTO_DA_ESPERA_DO_PAPEL}</p>
      </Card>
    </Page>
  )
}
