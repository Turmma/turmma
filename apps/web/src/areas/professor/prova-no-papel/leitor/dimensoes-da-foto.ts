import { LADO_MAIOR_DO_BITMAP_PX } from './constantes'

/** O tamanho da foto como o leitor a vê, depois do giro do EXIF: foto em pé é mais alta que larga. */
export interface DimensoesDaFoto {
  readonly largura: number
  readonly altura: number
}

/** Quantos bytes do começo do arquivo bastam para achar o EXIF e o cabeçalho do quadro: o JPEG de celular os põe nos primeiros 64 kB, e o de perfil de cor grande, perto de 200 kB. */
export const BYTES_DO_CABECALHO_DO_JPEG = 262_144

const MARCA_DE_QUADRO_FIM = 0xda
const ORIENTACAO_DO_EXIF = 0x0112

const u16 = (b: Uint8Array, i: number, pequeno: boolean): number => ((pequeno ? (b[i + 1] as number) * 256 + (b[i] as number) : (b[i] as number) * 256 + (b[i + 1] as number)))
const u32 = (b: Uint8Array, i: number, pequeno: boolean): number => (pequeno ? u16(b, i + 2, true) * 65536 + u16(b, i, true) : u16(b, i, false) * 65536 + u16(b, i + 2, false))

/**
 * A orientação do EXIF (1 a 8) do segmento APP1 que começa em `inicio` (logo depois do tamanho): 1 se o Exif não a traz, e `undefined` se o APP1 não é Exif
 * (o XMP, que a foto de celular traz depois do Exif): quem lê não troca a orientação que já tinha.
 */
function orientacaoDoExif(b: Uint8Array, inicio: number, fim: number): number | undefined {
  const exif = [0x45, 0x78, 0x69, 0x66, 0, 0]
  if (fim - inicio < 14 || exif.some((byte, k) => b[inicio + k] !== byte)) return undefined
  const tiff = inicio + 6
  const pequeno = b[tiff] === 0x49
  const ifd = tiff + u32(b, tiff + 4, pequeno)
  if (ifd + 2 > fim) return 1
  const entradas = u16(b, ifd, pequeno)
  for (let k = 0; k < entradas; k += 1) {
    const entrada = ifd + 2 + 12 * k
    if (entrada + 12 > fim) return 1
    if (u16(b, entrada, pequeno) === ORIENTACAO_DO_EXIF) {
      const valor = u16(b, entrada + 8, pequeno)
      return valor >= 1 && valor <= 8 ? valor : 1
    }
  }
  return 1
}

/** Os marcadores do quadro (SOF), que trazem altura e largura: de 0xC0 a 0xCF, menos a tabela de Huffman (C4), o JPG reservado (C8) e a aritmética (CC). */
const isQuadro = (marca: number): boolean => marca >= 0xc0 && marca <= 0xcf && marca !== 0xc4 && marca !== 0xc8 && marca !== 0xcc

/** O tamanho do quadro (SOF) que começa em `i`, com o giro da `orientacao` do EXIF aplicado; `undefined` se o cabeçalho não cabe nos bytes ou tem lado zero. */
function tamanhoDoQuadro(bytes: Uint8Array, i: number, orientacao: number): DimensoesDaFoto | undefined {
  if (i + 9 > bytes.length) return undefined
  const altura = u16(bytes, i + 5, false)
  const largura = u16(bytes, i + 7, false)
  if (largura === 0 || altura === 0) return undefined
  return orientacao >= 5 ? { largura: altura, altura: largura } : { largura, altura }
}

/**
 * O tamanho do JPEG, lido só do cabeçalho (sem decodificar), com o giro do EXIF aplicado: o que o `createImageBitmap` entrega. `undefined` para o que não é JPEG ou
 * não tem o cabeçalho nos bytes dados. O leitor precisa disto antes de abrir a foto para reduzi-la sem ampliar a que já cabe (Tech Spec §5.4, "A resolução").
 */
export function dimensoesDoJpeg(bytes: Uint8Array): DimensoesDaFoto | undefined {
  if (bytes[0] !== 0xff || bytes[1] !== 0xd8) return undefined
  let orientacao = 1
  let i = 2
  while (i + 4 <= bytes.length) {
    if (bytes[i] !== 0xff) return undefined
    const marca = bytes[i + 1] as number
    if (marca === 0xff) {
      i += 1
      continue
    }
    if (marca === MARCA_DE_QUADRO_FIM) return undefined
    const tamanho = u16(bytes, i + 2, false)
    const fim = Math.min(bytes.length, i + 2 + tamanho)
    if (marca === 0xe1) orientacao = orientacaoDoExif(bytes, i + 4, fim) ?? orientacao
    if (isQuadro(marca)) return tamanhoDoQuadro(bytes, i, orientacao)
    i += 2 + tamanho
  }
  return undefined
}

/** A escala em que a foto é aberta: a que leva o maior lado a `lado`, e nunca acima de 1 (a foto que já cabe não é ampliada). */
export function escalaDaAbertura(largura: number, altura: number, lado: number = LADO_MAIOR_DO_BITMAP_PX): number {
  return Math.min(1, lado / Math.max(largura, altura))
}
