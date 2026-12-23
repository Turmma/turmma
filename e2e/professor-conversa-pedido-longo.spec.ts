import type { Page } from '@playwright/test'
import { MENSAGENS_DE_ERRO } from '../packages/shared/src/errors/messages.ts'
import { apiError, mockAssistenteApi } from './support/assistente.ts'
import { paginaNaoRola } from './support/coordenacao.ts'
import { abrirNavegacao, entrarPelaApi, entrarPorEmail, escolherNoSeletor, esperarNovaConversa, lateral, nomeNoSeletor, SIGN_IN_TIMEOUT_MS } from './support/casca.ts'
import { caixa } from './support/professor-flow.ts'
import { activate, entrar, irPara, SCREEN_TIMEOUT_MS } from './support/professor/scenario.ts'
import { ALVO_DE_TOQUE_PRINCIPAL_PX } from './support/checks.ts'
import { expect, loadUnthrottled, test } from './support/profiles.ts'
import { confirmarVinculosNoBanco, criarAlocacaoDoProfessor, criarEquipeComSenha, criarProfessoraNaEscola, criarUsuarioEmOutraEscola } from './support/seed.ts'

/**
 * O pedido ao Assistente com mais de 600 caracteres (F7, 7.0; RF7): a tela avisa antes de enviar, explica o que fazer e mantém o
 * texto. A recusa do servidor e o contador são das suítes de integração e de peça.
 */

const FRASE = MENSAGENS_DE_ERRO.MENSAGEM_LONGA_DEMAIS
const LONGO = 'a'.repeat(601)

const enviar = (page: Page) => page.getByRole('button', { name: 'Enviar' })
const aFrase = (page: Page) => page.getByRole('alert').filter({ hasText: FRASE })
const contador = (page: Page) => page.locator('[data-contador-do-pedido]')

/** A caixa sem nada do pedido longo: nem o texto, nem o contador, nem a frase. */
async function caixaLimpa(page: Page): Promise<void> {
  await expect(caixa(page)).toHaveValue('', { timeout: SCREEN_TIMEOUT_MS })
  await expect(contador(page)).toHaveCount(0)
  await expect(page.getByText(FRASE)).toHaveCount(0)
}

test.describe('o pedido longo (F7; RF7)', () => {
  for (const tela of ['nova-conversa', 'conversa'] as const) {
    test(`601 caracteres em /professor/${tela}: a frase em role="alert", nada sai na rede e o texto fica; com 600 o pedido vai`, async ({ page, hasTouch }) => {
      test.slow()
      const { api } = await loadUnthrottled(page, () => entrar(page, hasTouch))
      if (tela === 'conversa') await irPara(page, `/professor/conversa/${api.conversaId}`)
      await expect(caixa(page)).toBeVisible({ timeout: SCREEN_TIMEOUT_MS })
      await caixa(page).fill(LONGO)
      await expect(aFrase(page)).toHaveText(FRASE)
      await expect(contador(page)).toHaveText('601 de 600 caracteres')
      await expect(enviar(page)).toBeDisabled()

      // Na largura do projeto (1366 × 768 e 360 px): a página não rola, nada rola de lado e o "Enviar" continua à mão.
      await paginaNaoRola(page)
      await expect(enviar(page)).toBeInViewport({ ratio: 1 })
      const botao = await enviar(page).boundingBox()
      if (hasTouch) expect(Math.min(botao?.width ?? 0, botao?.height ?? 0)).toBeGreaterThanOrEqual(ALVO_DE_TOQUE_PRINCIPAL_PX)

      // Com teclado, o Enter é recusado e o foco não sai da caixa (no toque, o Enter só quebra a linha).
      await caixa(page).focus()
      if (!hasTouch) await page.keyboard.press('Enter')
      await expect(caixa(page)).toBeFocused()
      await expect(caixa(page)).toHaveValue(LONGO)
      await expect(aFrase(page)).toBeVisible()
      expect(api.pedidosEm(/mensagens$/)).toHaveLength(0)

      // Apagar um caractere tira a frase, e o pedido de 600 sai.
      await page.keyboard.press('Control+End')
      await page.keyboard.press('Backspace')
      await expect(page.getByText(FRASE)).toHaveCount(0)
      await activate(enviar(page), hasTouch)
      await expect.poll(() => api.pedidosEm(/mensagens$/).length).toBe(1)
      expect((api.pedidosEm(/mensagens$/)[0]?.corpo as { texto: string }).texto).toBe('a'.repeat(600))
    })
  }

  test('recomeço: o pedido longo e o recusado não passam para a outra escola, nem voltam na primeira', async ({ page, hasTouch }) => {
    test.slow()
    const api = await mockAssistenteApi(page)
    const emA = await criarEquipeComSenha()
    const alocacaoA = await criarAlocacaoDoProfessor(emA.escolaId, emA.usuarioId, ['Química'])
    await confirmarVinculosNoBanco(emA.escolaId, alocacaoA.vinculoIds)
    const emB = await criarUsuarioEmOutraEscola(emA.contaId)
    const alocacaoB = await criarAlocacaoDoProfessor(emB.escolaId, emB.usuarioId, ['Química'])
    await confirmarVinculosNoBanco(emB.escolaId, alocacaoB.vinculoIds)
    const trocarDeEscola = async (para: typeof emB) => {
      await escolherNoSeletor(page, nomeNoSeletor(para, 'professor'), hasTouch)
      await expect(page).toHaveURL(/\/professor\/nova-conversa$/, { timeout: SIGN_IN_TIMEOUT_MS })
      await expect(caixa(page)).toBeVisible({ timeout: SCREEN_TIMEOUT_MS })
    }
    await loadUnthrottled(page, async () => {
      await entrarPelaApi(page, emA, '/professor/nova-conversa', emA.usuarioId)
      await expect(caixa(page)).toBeVisible({ timeout: SCREEN_TIMEOUT_MS })
    })

    // Na primeira escola, o texto longo ainda na caixa, com a frase à vista, na hora de trocar.
    await caixa(page).fill(LONGO)
    await expect(aFrase(page)).toBeVisible()
    await trocarDeEscola(emB)
    await caixaLimpa(page)

    // Na segunda, o servidor recusa um pedido, e o texto dele volta à caixa: ao voltar à primeira, nada disso está lá.
    api.trocar('mensagens', () => apiError(422, 'MENSAGEM_LONGA_DEMAIS'))
    await caixa(page).fill('pedido recusado na segunda escola')
    await activate(enviar(page), hasTouch)
    await expect(aFrase(page)).toBeVisible({ timeout: SCREEN_TIMEOUT_MS })
    await expect(caixa(page)).toHaveValue('pedido recusado na segunda escola')
    await trocarDeEscola(emA)
    await caixaLimpa(page)
    await expect(page.getByRole('main')).not.toContainText('pedido recusado')
  })

  test('recomeço: a segunda professora, na mesma aba, não encontra o texto nem a frase da primeira', async ({ page, hasTouch }) => {
    test.slow()
    const { api, professora } = await loadUnthrottled(page, () => entrar(page, hasTouch))
    const segunda = await criarProfessoraNaEscola(professora)
    const dela = await criarAlocacaoDoProfessor(segunda.escolaId, segunda.usuarioId, ['Biologia'])
    await confirmarVinculosNoBanco(segunda.escolaId, dela.vinculoIds)
    api.trocar('mensagens', () => apiError(422, 'MENSAGEM_LONGA_DEMAIS'))
    await caixa(page).fill('pedido recusado da primeira professora')
    await activate(enviar(page), hasTouch)
    await expect(aFrase(page)).toBeVisible({ timeout: SCREEN_TIMEOUT_MS })
    await caixa(page).fill(LONGO)
    await expect(contador(page)).toHaveText('601 de 600 caracteres')

    await abrirNavegacao(page, hasTouch)
    await activate(lateral(page).getByRole('button', { name: 'Sair' }), hasTouch)
    await expect(page).toHaveURL(/\/entrar$/, { timeout: SIGN_IN_TIMEOUT_MS })
    await entrarPorEmail(page, segunda, hasTouch)
    await esperarNovaConversa(page, segunda.nome)
    await caixaLimpa(page)
    await expect(page.getByRole('main')).not.toContainText('pedido recusado')
  })
})
