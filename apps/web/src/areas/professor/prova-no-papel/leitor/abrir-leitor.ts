import type { GeometriaDaFolha } from '@educa/shared'
import type { PedidoDeLeitura, RespostaDeLeitura } from './protocolo'

export interface LeitorDeFolha {
  /** Lê uma foto ou um quadro da câmera. A resposta chega pelo `id`, na ordem que o worker terminar. */
  read(fonte: Blob | ImageBitmap, geometria: GeometriaDaFolha, origem: 'foto' | 'camera'): Promise<RespostaDeLeitura>
  /** Para o worker. Leituras no ar respondem `ilegivel`. */
  encerrar(): void
}

/**
 * Abre o Web Worker do leitor (Tech Spec §9, "Leitura"). Esta peça é a que a tela busca por `import()`: o worker e o `jsqr` saem num pedaço próprio,
 * `leitor-folha-*`, e nada deles entra no primeiro carregamento (regra 50, item 1; `chunk-names.ts`). Cada chamada de `read` leva um `id`, e a resposta
 * volta por ele.
 */
export function openLeitorDeFolha(): LeitorDeFolha {
  const trabalhador = new Worker(new URL('./leitor-folha.worker.ts', import.meta.url))
  const pendentes = new Map<number, (resposta: RespostaDeLeitura) => void>()
  let proximoId = 1
  trabalhador.addEventListener('message', (evento: MessageEvent<RespostaDeLeitura>) => {
    const resolver = pendentes.get(evento.data.id)
    pendentes.delete(evento.data.id)
    resolver?.(evento.data)
  })
  const falhar = (): void => {
    for (const [id, resolver] of pendentes) resolver({ tipo: 'ilegivel', id })
    pendentes.clear()
  }
  trabalhador.addEventListener('error', falhar)
  return {
    read: (fonte, geometria, origem) =>
      new Promise((resolver) => {
        const id = proximoId++
        pendentes.set(id, resolver)
        const pedido: PedidoDeLeitura = { id, fonte, geometria, origem }
        trabalhador.postMessage(pedido, fonte instanceof Blob ? [] : [fonte])
      }),
    encerrar: () => {
      trabalhador.terminate()
      falhar()
    },
  }
}
