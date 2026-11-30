import { BYTES_DO_CABECALHO_DO_JPEG, dimensoesDoJpeg, escalaDaAbertura } from './dimensoes-da-foto'
import { cinzaDeRgba, type ImagemCinza } from './imagem'
import type { PedidoDeLeitura, RespostaDeLeitura } from './protocolo'
import { createProcessador } from './processar-pedido'

/** O escopo do Web Worker: o `lib` da web é `dom`, onde `postMessage` pede uma origem; aqui só o que o worker usa. */
interface EscopoDoWorker {
  addEventListener(tipo: 'message', ouvinte: (evento: MessageEvent<PedidoDeLeitura>) => void): void
  postMessage(resposta: RespostaDeLeitura): void
}

/** O navegador sem `OffscreenCanvas` 2D num worker: o pedido vira `ilegivel` (o processador pega o erro) e a tela oferece a foto do computador. */
class SemCanvasNoWorker extends Error {
  constructor() {
    super('sem canvas no worker')
    this.name = 'SemCanvasNoWorker'
  }
}

/**
 * Abre a foto na resolução do leitor (Tech Spec §5.4, "A resolução"): o `createImageBitmap` já a entrega reduzida de modo que o maior lado seja `LADO_MAIOR_DO_BITMAP_PX`
 * (3072 px), e a foto de 12 megapixels do celular não vira 48 MB de RGBA na memória do Chromebook. **A foto menor que isso não é ampliada**: o `resizeWidth` fixo a
 * ampliaria, e por isso o tamanho vem do cabeçalho do JPEG (com o giro do EXIF) e a escala é `min(1, lado / maior lado)`. O que não é JPEG abre inteiro, e o canvas o leva ao
 * lado maior. O bitmap aberto é fechado aqui: a imagem não fica em lugar nenhum depois da leitura (N20 da AIA).
 */
async function openBitmap(fonte: Blob): Promise<ImageBitmap> {
  const medidas = dimensoesDoJpeg(new Uint8Array(await fonte.slice(0, BYTES_DO_CABECALHO_DO_JPEG).arrayBuffer()))
  const escala = medidas === undefined ? 1 : escalaDaAbertura(medidas.largura, medidas.altura)
  if (medidas === undefined || escala >= 1) return createImageBitmap(fonte)
  return createImageBitmap(fonte, { resizeWidth: Math.round(medidas.largura * escala), resizeHeight: Math.round(medidas.altura * escala), resizeQuality: 'medium' })
}

async function decodificarNoWorker(fonte: Blob | ImageBitmap): Promise<ImagemCinza> {
  const original = fonte instanceof Blob ? await openBitmap(fonte) : fonte
  try {
    const escala = escalaDaAbertura(original.width, original.height)
    const largura = Math.max(1, Math.round(original.width * escala))
    const altura = Math.max(1, Math.round(original.height * escala))
    const contexto = new OffscreenCanvas(largura, altura).getContext('2d', { willReadFrequently: true })
    if (contexto === null) throw new SemCanvasNoWorker()
    contexto.drawImage(original, 0, 0, largura, altura)
    return cinzaDeRgba(contexto.getImageData(0, 0, largura, altura).data, largura, altura)
  } finally {
    original.close()
  }
}

const escopo = globalThis as unknown as EscopoDoWorker
const processar = createProcessador(decodificarNoWorker)
escopo.addEventListener('message', (evento) => {
  void processar(evento.data).then((resposta) => {
    escopo.postMessage(resposta)
  })
})
