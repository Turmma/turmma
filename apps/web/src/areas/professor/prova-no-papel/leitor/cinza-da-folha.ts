import type { GeometriaDaFolha } from '@educa/shared'
import { aplicarHomografia, type Homografia } from './homografia'
import { amostraBilinear, type ImagemCinza, type ImagemRgba } from './imagem'

/**
 * Uma região retangular da folha (mm), endireitada pela homografia e amostrada em `pxPorMm`, em RGBA: o QR que o `jsqr` lê e o
 * recorte da linha que a conferência mostra. A imagem fica no aparelho do professor e nunca é enviada (N20 da AIA).
 */
export function recortarDaFolha(
  imagem: ImagemCinza,
  h: Homografia,
  regiao: { readonly x: number; readonly y: number; readonly largura: number; readonly altura: number },
  pxPorMm: number,
  bordaBrancaPx = 0,
): ImagemRgba {
  const l = Math.ceil(regiao.largura * pxPorMm)
  const a = Math.ceil(regiao.altura * pxPorMm)
  const larguraFinal = l + bordaBrancaPx * 2
  const alturaFinal = a + bordaBrancaPx * 2
  const pixels = new Uint8ClampedArray(larguraFinal * alturaFinal * 4).fill(255)
  for (let j = 0; j < a; j += 1) {
    for (let i = 0; i < l; i += 1) {
      const p = aplicarHomografia(h, regiao.x + (i + 0.5) / pxPorMm, regiao.y + (j + 0.5) / pxPorMm)
      const cinza = amostraBilinear(imagem, p.x, p.y)
      const k = ((j + bordaBrancaPx) * larguraFinal + i + bordaBrancaPx) * 4
      pixels[k] = cinza
      pixels[k + 1] = cinza
      pixels[k + 2] = cinza
    }
  }
  return { largura: larguraFinal, altura: alturaFinal, pixels }
}

/** A faixa de uma linha de questão: do número às bolinhas, com a altura do espaço entre linhas. */
export function faixaDaLinha(geometria: GeometriaDaFolha, linha: number): { x: number; y: number; largura: number; altura: number } {
  const bolinha = geometria.bolinhas.find((b) => b.linha === linha)
  if (bolinha === undefined) throw new RangeError(`a folha não tem a linha ${String(linha)}`)
  const esquerda = geometria.numeroX - 8
  const direita = Math.max(...geometria.bolinhas.map((b) => b.centroX)) + 12
  return { x: esquerda, y: bolinha.centroY - 5, largura: direita - esquerda, altura: 10 }
}
