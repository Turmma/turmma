import type { APIResponse, Page } from '@playwright/test'

/**
 * Os pedaços do aplicativo (`/assets/`), servidos direto ao navegador do caso, sem a rede do perfil. O `maxRetries` repete o `ECONNRESET` ("socket hang up") do `route.fetch`,
 * que de dentro de um `page.route` derrubaria o caso inteiro (esteira 46349831906; a causa está em `tasks/correcoes/2026-11-30-e2e-painel-no-papel-segunda-pessoa.md`).
 * Importa só tipos do Playwright, para a unidade prová-lo (`tools/ci/assets-diretos-no-e2e.test.ts`).
 */

/** Quantas vezes o pedido do asset é repetido depois de um `ECONNRESET` (o `maxRetries` do Playwright; o padrão dele é 0): o total de pedidos é `1 + REPETICOES_DO_ASSET`. */
export const REPETICOES_DO_ASSET = 3

/** O pedaço de `Route` que o ajudante usa, para a unidade entregar um que fale com o cliente real. */
export interface RotaDeAsset {
  fetch(opcoes?: { maxRetries?: number }): Promise<APIResponse>
  fulfill(opcoes: { response: APIResponse }): Promise<void>
}

export async function entregarOAsset(rota: RotaDeAsset): Promise<void> {
  await rota.fulfill({ response: await rota.fetch({ maxRetries: REPETICOES_DO_ASSET }) })
}

/** Serve os assets direto, no lugar da rede do perfil. Vale para os pedidos desta página feitos depois de chamado: outra página ou outro contexto não fica coberto. */
export async function servirOsAssetsDireto(page: Page): Promise<void> {
  await page.route('**/assets/**', entregarOAsset)
}
