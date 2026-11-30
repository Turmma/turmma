interface PedidoDeCabecalho {
  readonly largura: number
  readonly altura: number
  /** A orientação do EXIF (1 a 8); sem ela, o cabeçalho não tem segmento EXIF. */
  readonly orientacao?: number
  readonly bigEndian?: boolean
}

const dois = (n: number): number[] => [Math.floor(n / 256), n % 256]

/** Só o cabeçalho de um JPEG (SOI, o EXIF com a orientação, e o quadro com o tamanho): o que o leitor de tamanho lê, sem pixel nenhum. */
export function cabecalhoDeJpeg(pedido: PedidoDeCabecalho): Uint8Array<ArrayBuffer> {
  const bytes: number[] = [0xff, 0xd8]
  if (pedido.orientacao !== undefined) {
    const pequeno = pedido.bigEndian !== true
    const curto = (n: number): number[] => (pequeno ? dois(n).reverse() : dois(n))
    const longo = (n: number): number[] => (pequeno ? [n, 0, 0, 0] : [0, 0, 0, n])
    const tiff = [...(pequeno ? [0x49, 0x49] : [0x4d, 0x4d]), ...curto(42), ...longo(8), ...curto(1), ...curto(0x0112), ...curto(3), ...longo(1), ...curto(pedido.orientacao), 0, 0, ...longo(0)]
    const exif = [0x45, 0x78, 0x69, 0x66, 0, 0, ...tiff]
    bytes.push(0xff, 0xe1, ...dois(exif.length + 2), ...exif)
  }
  bytes.push(0xff, 0xc0, ...dois(17), 8, ...dois(pedido.altura), ...dois(pedido.largura), 3, 1, 0x22, 0, 2, 0x11, 1, 3, 0x11, 1)
  return Uint8Array.from(bytes)
}
