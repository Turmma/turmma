import { createRequire } from 'node:module'
import { pathToFileURL } from 'node:url'
import { inflateSync } from 'node:zlib'
import type * as TiposDoJsqr from 'jsqr'
import { PDFParse } from 'pdf-parse'

/**
 * Lê um PDF como o teste da prova no papel precisa (prova-no-papel, 4.0): o texto de cada página, e o QR da página da folha, **renderizada** pelo `pdf-parse` e decodificada pelo `jsqr`: é o que prova que o PDF leva o código na posição da geometria, e não só
 * que a matriz do `qrcode-generator` o leva. Fixture de teste, sem produção: nada daqui chega a `apps/api/src`.
 */

/** O `jsqr` é CommonJS com `exports.default`: pelo `require` o tipo e o valor casam, e a importação por `import` não (a API é NodeNext). */
const jsQR = (createRequire(import.meta.url)('jsqr') as { default: (pixels: Uint8ClampedArray, largura: number, altura: number, opcoes?: { inversionAttempts?: TiposDoJsqr.Options['inversionAttempts'] }) => Pick<TiposDoJsqr.QRCode, 'data'> | null }).default

/** O texto do QR que está nos pixels RGBA, ou `undefined` se o `jsqr` não acha nenhum. */
export function decodificarQr(pixels: Uint8ClampedArray, largura: number, altura: number): string | undefined {
  return jsQR(pixels, largura, altura, { inversionAttempts: 'dontInvert' })?.data
}

/**
 * O `pdf-parse` traz o `pdfjs-dist` dele (5.x) e o `@napi-rs/canvas` dele (0.1), e o repositório tem outros na raiz (6.x e 1.x, da ingestão). Em Node o pdfjs usa o que achar em `globalThis`: o worker em `pdfjsWorker` (o módulo do worker se instala ali ao ser carregado) e, ao desenhar,
 * `Path2D`, `DOMMatrix` e `ImageData`. Quem carregou os da raiz antes (a API do teste) deixa os da raiz lá, e o pdfjs 5.x recusa a mistura (`API version ... does not match the Worker version`; `Value is non of these types String, Path`). Por isso o conjunto do `pdf-parse` é
 * carregado uma vez, guardado, e posto em `globalThis` só enquanto o leitor trabalha: o que estava lá volta depois.
 */
const NOMES_GLOBAIS = ['pdfjsWorker', 'Path2D', 'DOMMatrix', 'ImageData'] as const
type Global = Record<(typeof NOMES_GLOBAIS)[number], unknown>
const global = globalThis as unknown as Partial<Global>
const deDentroDoPdfParse = createRequire(createRequire(import.meta.url).resolve('pdf-parse'))
let doPdfParse: Partial<Global> | undefined

/** Devolve a `globalThis` o que havia antes: o que não havia some. */
function restaurar(anteriores: Partial<Global>): void {
  for (const nome of NOMES_GLOBAIS) {
    if (anteriores[nome] === undefined) Reflect.deleteProperty(global, nome)
    else global[nome] = anteriores[nome]
  }
}

async function carregarOsGlobaisDoPdfParse(): Promise<Partial<Global>> {
  const anteriores = { ...global }
  await import(pathToFileURL(deDentroDoPdfParse.resolve('pdfjs-dist/legacy/build/pdf.worker.mjs')).href)
  const canvas = (await import(pathToFileURL(deDentroDoPdfParse.resolve('@napi-rs/canvas')).href)) as Partial<Record<'Path2D' | 'DOMMatrix' | 'ImageData', unknown>>
  const carregados: Partial<Global> = { pdfjsWorker: global.pdfjsWorker, Path2D: canvas.Path2D, DOMMatrix: canvas.DOMMatrix, ImageData: canvas.ImageData }
  restaurar(anteriores)
  return carregados
}

async function comOsGlobaisDoPdfParse<Resultado>(trabalho: () => Promise<Resultado>): Promise<Resultado> {
  doPdfParse ??= await carregarOsGlobaisDoPdfParse()
  const anteriores = { ...global }
  Object.assign(global, doPdfParse)
  try {
    return await trabalho()
  } finally {
    restaurar(anteriores)
  }
}

/** O texto de cada página, na ordem. */
export function textoPorPagina(pdf: Buffer): Promise<string[]> {
  return comOsGlobaisDoPdfParse(async () => {
    const leitor = new PDFParse({ data: new Uint8Array(pdf) })
    try {
      const { pages } = await leitor.getText()
      return pages.map((pagina) => pagina.text)
    } finally {
      await leitor.destroy()
    }
  })
}

interface ImagemRgba {
  readonly largura: number
  readonly altura: number
  readonly pixels: Uint8ClampedArray
}

interface CabecalhoDoPng {
  readonly largura: number
  readonly altura: number
  readonly canais: number
  readonly dados: Buffer
}

/** Lê os blocos do PNG: o cabeçalho (8 bits, RGB ou RGBA, sem entrelaçamento) e os dados comprimidos, juntos. */
function lerBlocosDoPng(png: Uint8Array): CabecalhoDoPng {
  const arquivo = Buffer.from(png)
  const blocos: Buffer[] = []
  let cabecalho: Omit<CabecalhoDoPng, 'dados'> | undefined
  for (let posicao = 8; posicao < arquivo.length; ) {
    const tamanho = arquivo.readUInt32BE(posicao)
    const tipo = arquivo.toString('ascii', posicao + 4, posicao + 8)
    const corpo = arquivo.subarray(posicao + 8, posicao + 8 + tamanho)
    if (tipo === 'IHDR') {
      const canais = corpo[9] === 6 ? 4 : corpo[9] === 2 ? 3 : 0
      if (corpo[8] !== 8 || corpo[12] !== 0 || canais === 0) throw new Error('PNG de teste fora do formato esperado')
      cabecalho = { largura: corpo.readUInt32BE(0), altura: corpo.readUInt32BE(4), canais }
    }
    if (tipo === 'IDAT') blocos.push(corpo)
    posicao += 12 + tamanho
  }
  if (cabecalho === undefined) throw new Error('PNG de teste sem cabeçalho')
  return { ...cabecalho, dados: inflateSync(Buffer.concat(blocos)) }
}

const paeth = (a: number, b: number, c: number): number => {
  const p = a + b - c
  const [pa, pb, pc] = [Math.abs(p - a), Math.abs(p - b), Math.abs(p - c)]
  return pa <= pb && pa <= pc ? a : pb <= pc ? b : c
}

/** Os cinco filtros do PNG: o que se soma ao byte lido, dado o da esquerda, o de cima e o de cima à esquerda. */
const FILTROS_DO_PNG: ReadonlyArray<(esquerda: number, acima: number, acimaEsquerda: number) => number> = [
  () => 0,
  (esquerda) => esquerda,
  (_esquerda, acima) => acima,
  (esquerda, acima) => (esquerda + acima) >> 1,
  paeth,
]

/** Os três bytes vizinhos que o filtro lê: o da esquerda, o de cima e o de cima à esquerda (zero fora da imagem). */
function vizinhos(saida: Buffer, linha: number, coluna: number, passo: number, canais: number): [number, number, number] {
  const temEsquerda = coluna >= canais
  const temAcima = linha > 0
  return [
    temEsquerda ? (saida[linha * passo + coluna - canais] ?? 0) : 0,
    temAcima ? (saida[(linha - 1) * passo + coluna] ?? 0) : 0,
    temEsquerda && temAcima ? (saida[(linha - 1) * passo + coluna - canais] ?? 0) : 0,
  ]
}

/** Desfaz os filtros linha a linha: os bytes da imagem, `canais` por pixel. */
function desfiltrar({ largura, altura, canais, dados }: CabecalhoDoPng): Buffer {
  const passo = largura * canais
  const saida = Buffer.alloc(passo * altura)
  for (let linha = 0; linha < altura; linha += 1) {
    const filtro = FILTROS_DO_PNG[dados[linha * (passo + 1)] ?? 0]
    if (filtro === undefined) throw new Error('PNG de teste com filtro desconhecido')
    for (let coluna = 0; coluna < passo; coluna += 1) {
      saida[linha * passo + coluna] = ((dados[linha * (passo + 1) + 1 + coluna] ?? 0) + filtro(...vizinhos(saida, linha, coluna, passo, canais))) & 0xff
    }
  }
  return saida
}

/** Decodifica o PNG que o `pdf-parse` rende para pixels RGBA. */
function decodificarPng(png: Uint8Array): ImagemRgba {
  const cabecalho = lerBlocosDoPng(png)
  const { largura, altura, canais } = cabecalho
  const bytes = desfiltrar(cabecalho)
  const pixels = new Uint8ClampedArray(largura * altura * 4)
  for (let indice = 0; indice < largura * altura; indice += 1) {
    for (let canal = 0; canal < 3; canal += 1) pixels[indice * 4 + canal] = bytes[indice * canais + canal] ?? 0
    pixels[indice * 4 + 3] = canais === 4 ? (bytes[indice * 4 + 3] ?? 255) : 255
  }
  return { largura, altura, pixels }
}

/** A página `numero` (de 1) do PDF como imagem, `larguraPx` de largura, e o PNG que a gerou (para o teste que quer olhar). */
export function paginaComoImagem(pdf: Buffer, numero: number, larguraPx = 1240): Promise<{ readonly imagem: ImagemRgba; readonly png: Uint8Array }> {
  return comOsGlobaisDoPdfParse(async () => {
    const leitor = new PDFParse({ data: new Uint8Array(pdf) })
    try {
      const { pages } = await leitor.getScreenshot({ partial: [numero], desiredWidth: larguraPx, imageBuffer: true, imageDataUrl: false })
      const pagina = pages[0]
      if (pagina === undefined) throw new Error(`o PDF não tem a página ${String(numero)}`)
      return { imagem: decodificarPng(pagina.data), png: pagina.data }
    } finally {
      await leitor.destroy()
    }
  })
}

/** O texto do QR que está na página renderizada (o `jsqr` sobre os pixels), ou `undefined` se não acha nenhum. */
export async function qrDaPagina(pdf: Buffer, numero: number): Promise<string | undefined> {
  const { imagem } = await paginaComoImagem(pdf, numero)
  return decodificarQr(imagem.pixels, imagem.largura, imagem.altura)
}

/** Os metadados do arquivo (`Title`, `Author`, `Creator`, `Producer`): o que ele diz de si fora das páginas. */
export function metadadosDoPdf(pdf: Buffer): Promise<Record<string, unknown>> {
  return comOsGlobaisDoPdfParse(async () => {
    const leitor = new PDFParse({ data: new Uint8Array(pdf) })
    try {
      return ((await leitor.getInfo()).info ?? {}) as Record<string, unknown>
    } finally {
      await leitor.destroy()
    }
  })
}
