import { LADO_MAIOR_DO_BITMAP_PX } from './constantes'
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
 * Abre a foto na resolução do leitor (Tech Spec §5, passo 4): o `createImageBitmap` já a entrega reduzida a `LADO_MAIOR_DO_BITMAP_PX` (1280 px) de
 * largura, e a foto de 12 megapixels do celular não vira 48 MB de RGBA na memória do Chromebook. O navegador só aceita reduzir pela largura ou
 * pela altura sem deformar, e a orientação do EXIF só vale depois da abertura; por isso a foto em pé sai com mais de 1280 px de altura, e o
 * canvas a leva ao maior lado de 1280. O `createImageBitmap` já respeita a orientação do EXIF. O bitmap aberto é fechado aqui: a imagem não fica
 * em lugar nenhum depois da leitura (N20 da AIA).
 */
async function decodificarNoWorker(fonte: Blob | ImageBitmap): Promise<ImagemCinza> {
  const original = fonte instanceof Blob ? await createImageBitmap(fonte, { resizeWidth: LADO_MAIOR_DO_BITMAP_PX, resizeQuality: 'medium' }) : fonte
  try {
    const escala = Math.min(1, LADO_MAIOR_DO_BITMAP_PX / Math.max(original.width, original.height))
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
