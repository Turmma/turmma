import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterEach, describe, expect, it } from 'vitest'

// A guarda de EXIF das fotos do conjunto real (prova-no-papel, 14.0; `cenarios.md` §3): o repositório é público, e o EXIF de uma foto de celular
// traz a posição, o aparelho e a hora. As 24 folhas reais da 19.0 entram em `__fixtures__/` já sem ele, e esta guarda reprova o commit que as trouxer com ele.

const PASTA_DAS_FOTOS = join(dirname(fileURLToPath(import.meta.url)), '__fixtures__')

/** O JPEG começa por `FF D8`. Arquivo que começa assim é foto, qualquer que seja o nome: renomear para `.dat` não esconde o EXIF. */
const ehJpeg = (bytes: Buffer): boolean => bytes.length >= 2 && bytes[0] === 0xff && bytes[1] === 0xd8

/** O byte de enchimento `FF FF` anda um byte, e os marcadores sem tamanho (`TEM`, `RSTn`) andam dois; os demais têm o tamanho depois do marcador. */
function passoDoMarcadorSemTamanho(marcador: number): number | undefined {
  if (marcador === 0xff) return 1
  return marcador === 0x01 || (marcador >= 0xd0 && marcador <= 0xd7) ? 2 : undefined
}

/** O segmento APP1 do EXIF guarda `Exif\0\0` logo depois do tamanho. Ele pode vir depois do APP0 JFIF, e por isso se percorrem todos os segmentos até os dados da imagem. */
function temExif(bytes: Buffer): boolean {
  let posicao = 2
  while (posicao + 4 <= bytes.length && bytes[posicao] === 0xff) {
    const marcador = bytes[posicao + 1] as number
    // Os dados da imagem (SOS) e o fim (EOI) fecham a área de metadados.
    if (marcador === 0xda || marcador === 0xd9) return false
    const semTamanho = passoDoMarcadorSemTamanho(marcador)
    if (semTamanho !== undefined) {
      posicao += semTamanho
      continue
    }
    const tamanho = bytes.readUInt16BE(posicao + 2)
    if (marcador === 0xe1 && bytes.subarray(posicao + 4, posicao + 10).toString('latin1') === 'Exif\0\0') return true
    posicao += 2 + tamanho
  }
  return false
}

/** Todo arquivo sob a pasta, pelas subpastas também. */
function arquivosDe(pasta: string): string[] {
  return readdirSync(pasta, { withFileTypes: true }).flatMap((entrada) => (entrada.isDirectory() ? arquivosDe(join(pasta, entrada.name)) : [join(pasta, entrada.name)]))
}

/** As fotos da pasta (qualquer arquivo que começa como JPEG) e as que têm EXIF. A pasta que não existe reprova: guarda que olha o lugar errado não pode passar calada. */
function fotosDe(pasta: string): { fotos: string[]; comExif: string[] } {
  if (!existsSync(pasta)) throw new Error(`a pasta das fotos não existe: ${pasta}`)
  const fotos = arquivosDe(pasta).filter((arquivo) => ehJpeg(readFileSync(arquivo)))
  return { fotos: fotos.map((arquivo) => relative(pasta, arquivo)), comExif: fotos.filter((arquivo) => temExif(readFileSync(arquivo))).map((arquivo) => relative(pasta, arquivo)) }
}

const SOI = Buffer.from([0xff, 0xd8])
const JFIF = Buffer.from([0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01, 0x01, 0x00, 0x00, 0x01, 0x00, 0x01, 0x00, 0x00])
/** APP1 do EXIF: o tamanho, `Exif\0\0` e um cabeçalho TIFF mínimo. */
const EXIF = Buffer.concat([Buffer.from([0xff, 0xe1, 0x00, 0x10]), Buffer.from('Exif\0\0', 'latin1'), Buffer.from([0x49, 0x49, 0x2a, 0x00, 0x08, 0x00])])
/** APP1 que não é EXIF (XMP) e APP2 do perfil de cor: metadado de outro tipo, que esta guarda não acusa. */
const XMP = Buffer.concat([Buffer.from([0xff, 0xe1, 0x00, 0x0e]), Buffer.from('http://ns.a\0', 'latin1')])
const PERFIL_ICC = Buffer.concat([Buffer.from([0xff, 0xe2, 0x00, 0x0e]), Buffer.from('ICC_PROFILE\0', 'latin1')])
const DADOS_DA_IMAGEM = Buffer.from([0xff, 0xda, 0x00, 0x04, 0x00, 0x00, 0xff, 0xd9])

const jpeg = (...segmentos: Buffer[]): Buffer => Buffer.concat([SOI, ...segmentos, DADOS_DA_IMAGEM])

const diretorios: string[] = []
afterEach(() => {
  for (const diretorio of diretorios.splice(0)) rmSync(diretorio, { recursive: true, force: true })
})

/** Uma pasta de fotos de mentira, `arquivos` por caminho relativo. */
function pastaCom(arquivos: Record<string, Buffer>): string {
  const pasta = mkdtempSync(join(tmpdir(), 'educa-exif-'))
  diretorios.push(pasta)
  for (const [caminho, conteudo] of Object.entries(arquivos)) {
    mkdirSync(dirname(join(pasta, caminho)), { recursive: true })
    writeFileSync(join(pasta, caminho), conteudo)
  }
  return pasta
}

describe('a guarda de EXIF das fotos do conjunto real', () => {
  it('o JPEG com EXIF reprova, também quando o EXIF vem depois do APP0 JFIF (como as fotos de celular)', () => {
    const pasta = pastaCom({ 'logo-depois.jpg': jpeg(JFIF, EXIF), 'logo-no-inicio.jpg': jpeg(EXIF) })
    expect(fotosDe(pasta).comExif.sort()).toEqual(['logo-depois.jpg', 'logo-no-inicio.jpg'])
  })

  it('quem contorna é acusado: `.jpeg`, `.JPG`, subpasta e foto sem extensão', () => {
    const pasta = pastaCom({
      'a.jpeg': jpeg(JFIF, EXIF),
      'B.JPG': jpeg(JFIF, EXIF),
      'sub/pasta/c.jpg': jpeg(JFIF, EXIF),
      'sem-extensao': jpeg(JFIF, EXIF),
    })
    expect(fotosDe(pasta).comExif.sort()).toEqual(['B.JPG', 'a.jpeg', 'sem-extensao', join('sub', 'pasta', 'c.jpg')].sort())
  })

  it('o vizinho sem EXIF passa: só o APP0, o perfil de cor e o XMP não são EXIF; e o arquivo que não é foto não conta', () => {
    const pasta = pastaCom({ 'so-jfif.jpg': jpeg(JFIF), 'com-icc.jpg': jpeg(JFIF, PERFIL_ICC), 'com-xmp.jpg': jpeg(JFIF, XMP), 'gabarito.json': Buffer.from('{"exif":"Exif"}'), 'com-exif.jpg': jpeg(JFIF, EXIF) })
    const { fotos, comExif } = fotosDe(pasta)
    expect(comExif).toEqual(['com-exif.jpg'])
    expect(fotos.sort()).toEqual(['com-exif.jpg', 'com-icc.jpg', 'com-xmp.jpg', 'so-jfif.jpg'])
  })

  it('o texto "Exif" depois dos dados da imagem não é EXIF: a guarda para no SOS', () => {
    const pasta = pastaCom({ 'a.jpg': Buffer.concat([jpeg(JFIF), EXIF]) })
    expect(fotosDe(pasta).comExif).toEqual([])
  })

  it('a pasta que não existe reprova, e não passa calada', () => {
    expect(() => fotosDe(join(tmpdir(), 'educa-exif-que-nao-existe'))).toThrow(/não existe/)
  })

  it('as fotos de verdade de `__fixtures__/`: existe ao menos uma, e nenhuma tem EXIF (o repositório é público)', () => {
    const { fotos, comExif } = fotosDe(PASTA_DAS_FOTOS)
    // Sem ao menos uma foto lida, "nenhuma com EXIF" passaria com a guarda olhando o lugar errado.
    expect(fotos.length).toBeGreaterThan(0)
    expect(comExif).toEqual([])
  })
})
