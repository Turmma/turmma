import type { Page } from '@playwright/test'
import { SCREEN_TIMEOUT_MS } from './professor/scenario.ts'
import { expect } from './profiles.ts'

/** Solta o `202` preso e espera a tela ler o corpo dele e ter a vez de desenhar: antes disso, ausência nenhuma prova. */
export async function soltarEEsperarO202Lido(page: Page, soltar: () => void, rota = '/assistente/mensagens'): Promise<void> {
  await page.evaluate((final) => {
    const ler = Response.prototype.json
    Response.prototype.json = function (this: Response) {
      const corpo = ler.call(this)
      if (this.url.endsWith(final)) void corpo.then(() => requestAnimationFrame(() => setTimeout(() => document.documentElement.setAttribute('data-202-lido', ''), 0)))
      return corpo
    }
  }, rota)
  soltar()
  await expect(page.locator('html[data-202-lido]')).toHaveCount(1, { timeout: SCREEN_TIMEOUT_MS })
}
