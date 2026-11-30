import { geometriaDaFolha } from '@educa/shared'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cabecalhoDeJpeg } from './cabecalho-de-jpeg.fixture'
import { generateFotoDeTeste } from './gerar-foto.fixture'
import type { PedidoDeLeitura, RespostaDeLeitura } from './protocolo'

// O Web Worker de verdade, com os dublês do navegador (`createImageBitmap`, `OffscreenCanvas`) no lugar dos reais: o que se prova aqui é o que o
// worker faz em volta do leitor, a 3072 px, fechando os bitmaps e respondendo sempre. O leitor em si é provado nas fotos geradas.

const MARCAS = [[{ alternativa: 1, fracao: 1 }], [], [{ alternativa: 3, fracao: 1 }]]
const GEOMETRIA = geometriaDaFolha(MARCAS.length)
const FOTO = generateFotoDeTeste({ codigo: 'W0RK3RC0D3AB', marcas: MARCAS, deformacao: { rotacaoGraus: 3 }, seed: 9 })

interface Bitmap {
  width: number
  height: number
  close: ReturnType<typeof vi.fn>
}

const bitmap = (width: number, height: number): Bitmap => ({ width, height, close: vi.fn() })

let ouvinte: ((evento: { data: PedidoDeLeitura }) => void) | undefined
const respostas: RespostaDeLeitura[] = []
const canvases: Array<{ largura: number; altura: number }> = []

/** Um `OffscreenCanvas` que devolve, no `getImageData`, a foto gerada quando o tamanho pedido é o dela (960 × 1280), e papel em branco nos outros. */
function instalarCanvas(contexto: 'existe' | 'falta'): void {
  vi.stubGlobal(
    'OffscreenCanvas',
    class {
      constructor(
        readonly largura: number,
        readonly altura: number,
      ) {
        canvases.push({ largura, altura })
      }

      getContext(): unknown {
        if (contexto === 'falta') return null
        return {
          drawImage: vi.fn(),
          getImageData: (_x: number, _y: number, largura: number, altura: number) => {
            const rgba = new Uint8ClampedArray(largura * altura * 4).fill(255)
            if (largura !== FOTO.largura || altura !== FOTO.altura) return { data: rgba }
            FOTO.pixels.forEach((v, i) => {
              rgba[i * 4] = v
              rgba[i * 4 + 1] = v
              rgba[i * 4 + 2] = v
              rgba[i * 4 + 3] = 255
            })
            return { data: rgba }
          },
        }
      }
    },
  )
}

async function abrirOWorker(): Promise<void> {
  vi.resetModules()
  await import('./leitor-folha.worker')
}

/** Manda o pedido ao worker e espera a resposta dele. */
async function pedir(pedido: PedidoDeLeitura): Promise<RespostaDeLeitura> {
  const antes = respostas.length
  ouvinte?.({ data: pedido })
  await vi.waitFor(() => {
    expect(respostas.length).toBeGreaterThan(antes)
  })
  return respostas[antes] as RespostaDeLeitura
}

beforeEach(() => {
  ouvinte = undefined
  respostas.length = 0
  canvases.length = 0
  vi.stubGlobal('addEventListener', (tipo: string, funcao: typeof ouvinte) => {
    if (tipo === 'message') ouvinte = funcao
  })
  vi.stubGlobal('postMessage', (resposta: RespostaDeLeitura) => {
    respostas.push(resposta)
  })
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('o Web Worker do leitor da folha', () => {
  it('a foto grande é aberta já reduzida a 3072 px no lado maior (e não no tamanho original), em pé como o EXIF a vê, vai ao canvas com a proporção, e o bitmap é fechado', async () => {
    instalarCanvas('existe')
    const reduzida = bitmap(2304, 3072)
    const abrir = vi.fn().mockResolvedValue(reduzida)
    vi.stubGlobal('createImageBitmap', abrir)
    await abrirOWorker()
    // 5712 × 4284 no sensor, girada pelo EXIF: em pé, 4284 × 5712.
    const fonte = new Blob([cabecalhoDeJpeg({ largura: 5712, altura: 4284, orientacao: 6 })])
    const resposta = await pedir({ id: 5, fonte, geometria: GEOMETRIA, origem: 'foto' })
    expect(abrir).toHaveBeenCalledTimes(1)
    expect(abrir).toHaveBeenCalledWith(fonte, { resizeWidth: 2304, resizeHeight: 3072, resizeQuality: 'medium' })
    expect(canvases).toEqual([{ largura: 2304, altura: 3072 }])
    expect(reduzida.close).toHaveBeenCalledTimes(1)
    // O papel em branco que o dublê devolve não tem marca: a resposta é o aviso, no id do pedido.
    expect(resposta).toEqual({ tipo: 'nao_lida', id: 5, aviso: 'folha_inteira' })
  })

  it('a foto de 800 px fica em 800 (sem resizeWidth, que a ampliaria), e a de 5712 vai a 3072 pelo lado maior, deitada ou em pé', async () => {
    instalarCanvas('existe')
    const abrir = vi.fn().mockResolvedValueOnce(bitmap(800, 600)).mockResolvedValueOnce(bitmap(3072, 2304))
    vi.stubGlobal('createImageBitmap', abrir)
    await abrirOWorker()
    const pequena = new Blob([cabecalhoDeJpeg({ largura: 800, altura: 600 })])
    const deitada = new Blob([cabecalhoDeJpeg({ largura: 5712, altura: 4284 })])
    await pedir({ id: 1, fonte: pequena, geometria: GEOMETRIA, origem: 'foto' })
    await pedir({ id: 2, fonte: deitada, geometria: GEOMETRIA, origem: 'foto' })
    expect(abrir.mock.calls).toEqual([[pequena], [deitada, { resizeWidth: 3072, resizeHeight: 2304, resizeQuality: 'medium' }]])
    expect(canvases).toEqual([
      { largura: 800, altura: 600 },
      { largura: 3072, altura: 2304 },
    ])
  })

  it('a foto do tamanho do leitor é lida: o worker entrega o cinza ao leitor e responde o código e as questões', async () => {
    instalarCanvas('existe')
    vi.stubGlobal('createImageBitmap', vi.fn().mockResolvedValue(bitmap(FOTO.largura, FOTO.altura)))
    await abrirOWorker()
    const resposta = await pedir({ id: 6, fonte: new Blob(['x']), geometria: GEOMETRIA, origem: 'foto' })
    expect(resposta).toMatchObject({ tipo: 'lida', id: 6, codigo: 'W0RK3RC0D3AB' })
    expect(canvases).toEqual([{ largura: FOTO.largura, altura: FOTO.altura }])
  })

  it('o bitmap que já veio com o tamanho que não cabe (um blob que não é JPEG) vai ao canvas pelo lado maior, e o que cabe não é ampliado', async () => {
    instalarCanvas('existe')
    vi.stubGlobal('createImageBitmap', vi.fn().mockResolvedValueOnce(bitmap(800, 600)).mockResolvedValueOnce(bitmap(4000, 8000)))
    await abrirOWorker()
    await pedir({ id: 1, fonte: new Blob(['x']), geometria: GEOMETRIA, origem: 'foto' })
    await pedir({ id: 2, fonte: new Blob(['y']), geometria: GEOMETRIA, origem: 'foto' })
    expect(canvases).toEqual([
      { largura: 800, altura: 600 },
      { largura: 1536, altura: 3072 },
    ])
  })

  it('o quadro da câmera (ImageBitmap) não passa pelo createImageBitmap, e o worker o fecha', async () => {
    instalarCanvas('existe')
    const criar = vi.fn()
    vi.stubGlobal('createImageBitmap', criar)
    await abrirOWorker()
    const quadro = bitmap(FOTO.largura, FOTO.altura)
    const resposta = await pedir({ id: 3, fonte: quadro as unknown as ImageBitmap, geometria: GEOMETRIA, origem: 'camera' })
    expect(criar).not.toHaveBeenCalled()
    expect(quadro.close).toHaveBeenCalledTimes(1)
    expect(resposta).toEqual({ tipo: 'aguardando', id: 3 })
  })

  it('o navegador sem canvas 2D no worker responde ilegível, fecha o bitmap e segue de pé', async () => {
    instalarCanvas('falta')
    const aberto = bitmap(1000, 1000)
    vi.stubGlobal('createImageBitmap', vi.fn().mockResolvedValue(aberto))
    await abrirOWorker()
    expect(await pedir({ id: 8, fonte: new Blob(['x']), geometria: GEOMETRIA, origem: 'foto' })).toEqual({ tipo: 'ilegivel', id: 8 })
    expect(aberto.close).toHaveBeenCalledTimes(1)
  })

  it('o arquivo que o navegador não abre responde ilegível', async () => {
    instalarCanvas('existe')
    vi.stubGlobal('createImageBitmap', vi.fn().mockRejectedValue(new Error('não é imagem')))
    await abrirOWorker()
    expect(await pedir({ id: 9, fonte: new Blob(['x']), geometria: GEOMETRIA, origem: 'foto' })).toEqual({ tipo: 'ilegivel', id: 9 })
  })
})
