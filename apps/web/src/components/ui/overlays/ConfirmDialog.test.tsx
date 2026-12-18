// @vitest-environment jsdom
import { cleanup, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { ConfirmDialog } from './ConfirmDialog'

/**
 * O que a `ConfirmDialog` ganhou na tarefa 12.0 de agentes: o `rodape`, que a Operação usa para pôr o aviso de inatividade dentro
 * da caixa modal (fora dela o resto da página fica inerte). O resto da confirmação (o resumo antes dos botões, o foco no texto)
 * tem os testes das telas que a usam e o e2e.
 */
beforeEach(() => {
  HTMLDialogElement.prototype.showModal = function showModal(this: HTMLDialogElement) {
    this.setAttribute('open', '')
  }
  HTMLDialogElement.prototype.close = function close(this: HTMLDialogElement) {
    this.removeAttribute('open')
  }
})
afterEach(cleanup)

function montar(rodape?: string) {
  render(
    <ConfirmDialog
      titulo="Suspender a função X"
      familia="perigo"
      resumo={[{ rotulo: 'Função', valor: 'X' }]}
      efeito="O efeito."
      rotuloDeConfirmar="Suspender X"
      aoConfirmar={() => undefined}
      aoFechar={() => undefined}
      {...(rodape === undefined ? {} : { rodape: <p>{rodape}</p> })}
    />,
  )
}

describe('ConfirmDialog: o rodapé da área', () => {
  it('com `rodape`, o conteúdo fica dentro do diálogo, depois dos botões', () => {
    montar('Sua sessão vai acabar.')
    const dialogo = screen.getByRole('alertdialog')
    const rodape = within(dialogo).getByText('Sua sessão vai acabar.')
    const confirmar = within(dialogo).getByRole('button', { name: 'Suspender X' })
    expect(confirmar.compareDocumentPosition(rodape) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })

  it('sem `rodape`, o diálogo não leva nada além do que já levava', () => {
    montar()
    expect(within(screen.getByRole('alertdialog')).queryByText('Sua sessão vai acabar.')).toBeNull()
  })
})
