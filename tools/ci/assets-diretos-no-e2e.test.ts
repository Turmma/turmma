import { request } from '@playwright/test'
import type { APIRequestContext, APIResponse } from '@playwright/test'
import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { afterEach, describe, expect, it } from 'vitest'
import { entregarOAsset, REPETICOES_DO_ASSET, type RotaDeAsset } from '../../e2e/support/assets-diretos.ts'

/**
 * O e2e serve os `/assets/` direto, com o `route.fetch` do Playwright, e o cliente dele reaproveita conexões: o servidor que fecha uma ociosa no instante em que o cliente a
 * escolhe dá `ECONNRESET` ("socket hang up") e derruba o caso (esteira 46349831906, `professor-painel-no-papel.spec.ts:254`). Aqui o servidor é de verdade e derruba o socket de propósito,
 * e a rota entregue ao ajudante tem o cliente real do Playwright por trás: o que está em prova é a repetição, não um `fetch` de mentira.
 *
 * O que a unidade reproduz é o **erro** (`ECONNRESET`, que é o que o `maxRetries` repete), com o socket destruído num pedido novo (`subir`). Ela não reproduz a corrida do keep-alive da esteira
 * (o servidor fechando uma conexão ociosa que o cliente reaproveitava): as duas dão o mesmo erro, e por isso a repetição vale para as duas.
 */

interface ServidorQueDerruba {
  readonly url: string
  readonly pedidos: () => number
}

const servidores: Array<{ close: (retorno?: () => void) => void; closeAllConnections: () => void }> = []
const contextos: APIRequestContext[] = []

afterEach(async () => {
  for (const contexto of contextos.splice(0)) await contexto.dispose()
  for (const servidor of servidores.splice(0)) {
    servidor.closeAllConnections()
    await new Promise<void>((resolver) => servidor.close(() => resolver()))
  }
})

/** Derruba o socket dos primeiros `derrubados` pedidos (o que o cliente vê como `socket hang up`) e atende os seguintes com 200. */
async function subir(derrubados: number): Promise<ServidorQueDerruba> {
  let pedidos = 0
  const servidor = createServer((pedido, resposta) => {
    pedidos += 1
    if (pedidos <= derrubados) {
      pedido.socket.destroy()
      return
    }
    resposta.writeHead(200, { 'content-type': 'text/javascript' })
    resposta.end('export default 1')
  })
  servidores.push(servidor)
  await new Promise<void>((resolver) => servidor.listen(0, '127.0.0.1', () => resolver()))
  const { port } = servidor.address() as AddressInfo
  return { url: `http://127.0.0.1:${String(port)}/assets/pecas-Menu.js`, pedidos: () => pedidos }
}

/** A rota do ajudante com o cliente real do Playwright: `fetch` repassa as opções (o `maxRetries`), `fulfill` guarda o que foi entregue. */
async function rotaPara(url: string): Promise<{ rota: RotaDeAsset; entregue: () => APIResponse | undefined }> {
  const contexto = await request.newContext()
  contextos.push(contexto)
  let entregue: APIResponse | undefined
  const rota: RotaDeAsset = {
    fetch: (opcoes) => contexto.fetch(url, opcoes),
    fulfill: async ({ response }) => {
      entregue = response
    },
  }
  return { rota, entregue: () => entregue }
}

describe('entregarOAsset: o asset servido direto ao caso do e2e', () => {
  it('o primeiro pedido derrubado pelo servidor não derruba o asset: o ajudante tenta de novo e entrega a resposta', async () => {
    const servidor = await subir(1)
    const { rota, entregue } = await rotaPara(servidor.url)
    await expect(entregarOAsset(rota)).resolves.toBeUndefined()
    expect(entregue()?.status()).toBe(200)
    expect(await entregue()?.text()).toBe('export default 1')
    // Um pedido derrubado e o que foi repetido: a conexão ruim não passa por resposta.
    expect(servidor.pedidos()).toBe(2)
  })

  it('o servidor que derruba sempre não é engolido: o erro sai, depois de um número limitado de tentativas', async () => {
    const servidor = await subir(Number.POSITIVE_INFINITY)
    const { rota, entregue } = await rotaPara(servidor.url)
    await expect(entregarOAsset(rota)).rejects.toThrow(/socket hang up|ECONNRESET/)
    expect(entregue()).toBeUndefined()
    expect(servidor.pedidos()).toBe(1 + REPETICOES_DO_ASSET)
  })
})
