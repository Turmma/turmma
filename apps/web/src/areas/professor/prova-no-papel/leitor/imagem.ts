/** Uma imagem em tons de cinza, 0 (preto) a 255 (branco), uma linha depois da outra. É o que o leitor recebe, no Node e no Web Worker. */
export interface ImagemCinza {
  readonly largura: number
  readonly altura: number
  readonly pixels: Uint8ClampedArray
}

/** Uma imagem em RGBA, o que `jsqr` lê e o que a conferência mostra. */
export interface ImagemRgba {
  readonly largura: number
  readonly altura: number
  readonly pixels: Uint8ClampedArray
}

/** Da foto em RGBA (o `ImageData` do canvas, ou o `jpeg-js` no teste) para cinza, pelos pesos da luminância. */
export function cinzaDeRgba(rgba: Uint8ClampedArray, largura: number, altura: number): ImagemCinza {
  const pixels = new Uint8ClampedArray(largura * altura)
  for (let i = 0; i < pixels.length; i += 1) {
    const j = i * 4
    pixels[i] = ((rgba[j] as number) * 77 + (rgba[j + 1] as number) * 150 + (rgba[j + 2] as number) * 29) >> 8
  }
  return { largura, altura, pixels }
}

/** O cinza no ponto (x, y) em pixels, interpolado entre os quatro vizinhos; fora da imagem vale o pixel da borda. */
export function amostraBilinear(imagem: ImagemCinza, x: number, y: number): number {
  const { largura, altura, pixels } = imagem
  const cx = Math.min(Math.max(x - 0.5, 0), largura - 1)
  const cy = Math.min(Math.max(y - 0.5, 0), altura - 1)
  const x0 = Math.floor(cx)
  const y0 = Math.floor(cy)
  const x1 = Math.min(x0 + 1, largura - 1)
  const y1 = Math.min(y0 + 1, altura - 1)
  const fx = cx - x0
  const fy = cy - y0
  const topo = (pixels[y0 * largura + x0] as number) * (1 - fx) + (pixels[y0 * largura + x1] as number) * fx
  const base = (pixels[y1 * largura + x0] as number) * (1 - fx) + (pixels[y1 * largura + x1] as number) * fx
  return topo * (1 - fy) + base * fy
}

/** O 90º percentil do cinza: o nível do papel, que a sombra e a tinta não puxam para baixo. */
export function luzDoPapel(imagem: ImagemCinza): number {
  const histograma = new Uint32Array(256)
  for (const valor of imagem.pixels) histograma[valor] = (histograma[valor] as number) + 1
  const alvo = imagem.pixels.length * 0.9
  let soma = 0
  for (let nivel = 0; nivel < 256; nivel += 1) {
    soma += histograma[nivel] as number
    if (soma >= alvo) return nivel
  }
  return 255
}
