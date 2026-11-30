import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterEach, describe, expect, it } from 'vitest'

// A guarda de metadado das fotos do conjunto real (prova-no-papel, 14.0 e 19.0; `cenarios.md` §3): o repositório é público, e o EXIF de uma foto de celular
// traz a posição, o aparelho e a hora. As 18 folhas reais da 19.0 entram em `__fixtures__/` já sem ele, e esta guarda reprova o commit que as trouxer com qualquer segmento fora de uma lista
// fixa (APP0, DQT, DHT, SOF, DRI e o perfil de cor): o EXIF, o XMP, o IPTC, o comentário (COM) e o metadado de fabricante que ainda não existe.

const PASTA_DAS_FOTOS = join(dirname(fileURLToPath(import.meta.url)), '__fixtures__')

/** O JPEG começa por `FF D8`. Arquivo que começa assim é foto, qualquer que seja o nome: renomear para `.dat` não esconde o EXIF. */
const ehJpeg = (bytes: Buffer): boolean => bytes.length >= 2 && bytes[0] === 0xff && bytes[1] === 0xd8

/** O byte de enchimento `FF FF` anda um byte, e os marcadores sem tamanho (`TEM`, `RSTn`) andam dois; os demais têm o tamanho depois do marcador. */
function passoDoMarcadorSemTamanho(marcador: number): number | undefined {
  if (marcador === 0xff) return 1
  return marcador === 0x01 || (marcador >= 0xd0 && marcador <= 0xd7) ? 2 : undefined
}

/** O nome do que o segmento é, para a mensagem: o EXIF, o XMP, o comentário (COM), o IPTC (APP13) ou o marcador que a lista não conhece. */
function nomeDoSegmento(bytes: Buffer, marcador: number, inicio: number): string {
  if (marcador === 0xfe) return 'COM'
  if (marcador === 0xe1) return bytes.subarray(inicio, inicio + 6).toString('latin1') === 'Exif\0\0' ? 'EXIF' : 'APP1 (XMP)'
  if (marcador === 0xed) return 'APP13 (IPTC)'
  return `marcador FF${marcador.toString(16).toUpperCase().padStart(2, '0')}`
}

/** Os quadros de imagem (SOFn): `C0` a `CF`, fora a tabela de Huffman (`C4`), o JPG reservado (`C8`) e a de aritmética (`CC`). */
const ehQuadro = (marcador: number): boolean => marcador >= 0xc0 && marcador <= 0xcf && marcador !== 0xc4 && marcador !== 0xc8 && marcador !== 0xcc

/**
 * Os segmentos que uma foto sem metadado pode ter: o cabeçalho JFIF (APP0), as tabelas de quantização (DQT) e de Huffman (DHT), o quadro (SOF), o intervalo de reinício (DRI) e o
 * perfil de cor (APP2 que começa por `ICC_PROFILE`). **Tudo o mais reprova**: o EXIF, o XMP, o IPTC (APP13), o comentário e o metadado de fabricante que ainda não existe.
 */
function segmentoPermitido(bytes: Buffer, marcador: number, inicio: number): boolean {
  if (marcador === 0xe0 || marcador === 0xdb || marcador === 0xc4 || marcador === 0xdd || ehQuadro(marcador)) return true
  return marcador === 0xe2 && bytes.subarray(inicio, inicio + 12).toString('latin1') === 'ICC_PROFILE\0'
}

/**
 * O primeiro segmento da foto que não está na lista permitida. O EXIF pode vir depois do APP0 JFIF: por isso se percorrem todos os segmentos até os dados da imagem.
 */
function temMetadado(bytes: Buffer): string | undefined {
  let posicao = 2
  while (posicao + 4 <= bytes.length && bytes[posicao] === 0xff) {
    const marcador = bytes[posicao + 1] as number
    // Os dados da imagem (SOS) e o fim (EOI) fecham a área de metadados.
    if (marcador === 0xda || marcador === 0xd9) return undefined
    const semTamanho = passoDoMarcadorSemTamanho(marcador)
    if (semTamanho !== undefined) {
      posicao += semTamanho
      continue
    }
    const tamanho = bytes.readUInt16BE(posicao + 2)
    if (!segmentoPermitido(bytes, marcador, posicao + 4)) return nomeDoSegmento(bytes, marcador, posicao + 4)
    posicao += 2 + tamanho
  }
  return undefined
}

/** Todo arquivo sob a pasta, pelas subpastas também. */
function arquivosDe(pasta: string): string[] {
  return readdirSync(pasta, { withFileTypes: true }).flatMap((entrada) => (entrada.isDirectory() ? arquivosDe(join(pasta, entrada.name)) : [join(pasta, entrada.name)]))
}

/** As fotos da pasta (qualquer arquivo que começa como JPEG) e as que têm segmento fora da lista permitida (EXIF, XMP, IPTC, COM, qualquer outro). A pasta que não existe reprova: guarda que olha o lugar errado não pode passar calada. */
function fotosDe(pasta: string): { fotos: string[]; comMetadado: string[] } {
  if (!existsSync(pasta)) throw new Error(`a pasta das fotos não existe: ${pasta}`)
  const fotos = arquivosDe(pasta).filter((arquivo) => ehJpeg(readFileSync(arquivo)))
  const comMetadado = fotos.filter((arquivo) => temMetadado(readFileSync(arquivo)) !== undefined).map((arquivo) => relative(pasta, arquivo))
  return { fotos: fotos.map((arquivo) => relative(pasta, arquivo)), comMetadado }
}

const SOI = Buffer.from([0xff, 0xd8])
const JFIF = Buffer.from([0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01, 0x01, 0x00, 0x00, 0x01, 0x00, 0x01, 0x00, 0x00])
/** APP1 do EXIF: o tamanho, `Exif\0\0` e um cabeçalho TIFF mínimo. */
const EXIF = Buffer.concat([Buffer.from([0xff, 0xe1, 0x00, 0x10]), Buffer.from('Exif\0\0', 'latin1'), Buffer.from([0x49, 0x49, 0x2a, 0x00, 0x08, 0x00])])
/** Um APP1 que não é o EXIF nem traz posição, e o APP2 do perfil de cor: o primeiro reprova (fora da lista), o segundo passa. */
const XMP_SEM_GPS = Buffer.concat([Buffer.from([0xff, 0xe1, 0x00, 0x0e]), Buffer.from('http://ns.a\0', 'latin1')])
/** APP1 do XMP de verdade (o espaço de nomes da Adobe) com uma posição, e o comentário (COM) que o ffmpeg põe com o nome do codificador. */
const XMP_COM_GPS = Buffer.concat([Buffer.from([0xff, 0xe1, 0x00, 0x2e]), Buffer.from('http://ns.adobe.com/xap/1.0/\0<x:xmpmeta GPSLatitude="1"/>', 'latin1')])
const COMENTARIO = Buffer.concat([Buffer.from([0xff, 0xfe, 0x00, 0x0f]), Buffer.from('Lavc60.31.102\0', 'latin1')])
const PERFIL_ICC = Buffer.concat([Buffer.from([0xff, 0xe2, 0x00, 0x0e]), Buffer.from('ICC_PROFILE\0', 'latin1')])
/** O IPTC (APP13, `Photoshop 3.0`), um APP15 de fabricante e as tabelas e o quadro que toda foto tem: DQT, DHT, SOF0 e DRI. */
const IPTC = Buffer.concat([Buffer.from([0xff, 0xed, 0x00, 0x10]), Buffer.from('Photoshop 3.0\0', 'latin1')])
const FABRICANTE = Buffer.concat([Buffer.from([0xff, 0xef, 0x00, 0x06]), Buffer.from('novo', 'latin1')])
const SEGMENTOS_DA_IMAGEM = [
  Buffer.from([0xff, 0xdb, 0x00, 0x04, 0x00, 0x01]),
  Buffer.from([0xff, 0xc4, 0x00, 0x04, 0x00, 0x01]),
  Buffer.from([0xff, 0xc0, 0x00, 0x04, 0x08, 0x00]),
  Buffer.from([0xff, 0xdd, 0x00, 0x04, 0x00, 0x08]),
]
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
    expect(fotosDe(pasta).comMetadado.sort()).toEqual(['logo-depois.jpg', 'logo-no-inicio.jpg'])
  })

  it('quem contorna é acusado: `.jpeg`, `.JPG`, subpasta e foto sem extensão', () => {
    const pasta = pastaCom({
      'a.jpeg': jpeg(JFIF, EXIF),
      'B.JPG': jpeg(JFIF, EXIF),
      'sub/pasta/c.jpg': jpeg(JFIF, EXIF),
      'sem-extensao': jpeg(JFIF, EXIF),
    })
    expect(fotosDe(pasta).comMetadado.sort()).toEqual(['B.JPG', 'a.jpeg', 'sem-extensao', join('sub', 'pasta', 'c.jpg')].sort())
  })

  it('o vizinho sem metadado passa: o APP0, o perfil de cor, as tabelas, o quadro e o DRI são a lista; e o arquivo que não é foto não conta', () => {
    const pasta = pastaCom({
      'so-jfif.jpg': jpeg(JFIF),
      'com-icc.jpg': jpeg(JFIF, PERFIL_ICC),
      'completa.jpg': jpeg(JFIF, PERFIL_ICC, ...SEGMENTOS_DA_IMAGEM),
      'gabarito.json': Buffer.from('{"exif":"Exif"}'),
      'com-exif.jpg': jpeg(JFIF, EXIF),
    })
    const { fotos, comMetadado } = fotosDe(pasta)
    expect(comMetadado).toEqual(['com-exif.jpg'])
    expect(fotos.sort()).toEqual(['com-exif.jpg', 'com-icc.jpg', 'completa.jpg', 'so-jfif.jpg'])
  })

  it('o XMP (com ou sem GPS), o comentário (COM), o IPTC (APP13) e o segmento de fabricante que ainda não existe reprovam: só a lista fixa passa', () => {
    const pasta = pastaCom({
      'xmp-gps.jpg': jpeg(JFIF, XMP_COM_GPS),
      'xmp-so.jpg': jpeg(JFIF, XMP_SEM_GPS),
      'comentario.jpg': jpeg(JFIF, COMENTARIO),
      'iptc.jpg': jpeg(JFIF, IPTC),
      'fabricante.jpg': jpeg(JFIF, FABRICANTE),
      'limpa.jpg': jpeg(JFIF, ...SEGMENTOS_DA_IMAGEM),
    })
    expect(fotosDe(pasta).comMetadado.sort()).toEqual(['comentario.jpg', 'fabricante.jpg', 'iptc.jpg', 'xmp-gps.jpg', 'xmp-so.jpg'])
  })

  it('o APP2 que não é perfil de cor reprova, e o quadro SOF2 (progressivo) passa', () => {
    const app2SemIcc = Buffer.concat([Buffer.from([0xff, 0xe2, 0x00, 0x0e]), Buffer.from('MPF\0\0\0\0\0\0\0\0\0', 'latin1')])
    const progressivo = Buffer.from([0xff, 0xc2, 0x00, 0x04, 0x08, 0x00])
    const pasta = pastaCom({ 'app2.jpg': jpeg(JFIF, app2SemIcc), 'progressivo.jpg': jpeg(JFIF, progressivo) })
    expect(fotosDe(pasta).comMetadado).toEqual(['app2.jpg'])
  })

  it('o texto "Exif" depois dos dados da imagem não é EXIF: a guarda para no SOS', () => {
    const pasta = pastaCom({ 'a.jpg': Buffer.concat([jpeg(JFIF), EXIF]) })
    expect(fotosDe(pasta).comMetadado).toEqual([])
  })

  it('a pasta que não existe reprova, e não passa calada', () => {
    expect(() => fotosDe(join(tmpdir(), 'educa-exif-que-nao-existe'))).toThrow(/não existe/)
  })

  it('as fotos de verdade de `__fixtures__/`: existe ao menos uma, e nenhuma tem segmento fora da lista (EXIF, XMP, IPTC, COM; o repositório é público)', () => {
    const { fotos, comMetadado } = fotosDe(PASTA_DAS_FOTOS)
    // Sem ao menos uma foto lida, "nenhuma com metadado" passaria com a guarda olhando o lugar errado: as 18 reais a 1280, as 18 a 3072 e a gerada.
    expect(fotos.length).toBeGreaterThanOrEqual(37)
    expect(comMetadado).toEqual([])
  })
})
