import jpeg from 'jpeg-js'
import { describe, expect, it } from 'vitest'
import { LADO_MAIOR_DO_BITMAP_PX } from './constantes'
import { dimensoesDoJpeg, escalaDaAbertura } from './dimensoes-da-foto'
import { cabecalhoDeJpeg } from './cabecalho-de-jpeg.fixture'

describe('o tamanho da foto lido do cabeçalho do JPEG', () => {
  it('um JPEG de verdade: o tamanho é o que o codificador pôs', () => {
    const { data } = jpeg.encode({ data: new Uint8Array(40 * 30 * 4).fill(200), width: 40, height: 30 }, 80)
    expect(dimensoesDoJpeg(new Uint8Array(data))).toEqual({ largura: 40, altura: 30 })
  })

  it('o EXIF que gira a foto (6 e 8, nos dois sentidos de byte) troca largura e altura, e o que não gira (1 e 3) não', () => {
    for (const bigEndian of [false, true]) {
      expect(dimensoesDoJpeg(cabecalhoDeJpeg({ largura: 5712, altura: 4284, orientacao: 6, bigEndian }))).toEqual({ largura: 4284, altura: 5712 })
      expect(dimensoesDoJpeg(cabecalhoDeJpeg({ largura: 5712, altura: 4284, orientacao: 8, bigEndian }))).toEqual({ largura: 4284, altura: 5712 })
      expect(dimensoesDoJpeg(cabecalhoDeJpeg({ largura: 5712, altura: 4284, orientacao: 1, bigEndian }))).toEqual({ largura: 5712, altura: 4284 })
      expect(dimensoesDoJpeg(cabecalhoDeJpeg({ largura: 5712, altura: 4284, orientacao: 3, bigEndian }))).toEqual({ largura: 5712, altura: 4284 })
    }
  })

  it('sem EXIF a foto é como está; o que não é JPEG, ou não chega ao quadro, é indefinido', () => {
    expect(dimensoesDoJpeg(cabecalhoDeJpeg({ largura: 800, altura: 600 }))).toEqual({ largura: 800, altura: 600 })
    expect(dimensoesDoJpeg(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0, 0, 0, 0]))).toBeUndefined()
    expect(dimensoesDoJpeg(new TextEncoder().encode('x'))).toBeUndefined()
    expect(dimensoesDoJpeg(cabecalhoDeJpeg({ largura: 800, altura: 600, orientacao: 6 }).subarray(0, 30))).toBeUndefined()
  })
})

// Os bytes de um JPEG montados à mão: o que o leitor de tamanho lê são só os segmentos, e cada teste abaixo põe o que quer provar num deles.
const dois = (n: number): number[] => [Math.floor(n / 256), n % 256]
const segmento = (marca: number, corpo: readonly number[]): number[] => [0xff, marca, ...dois(corpo.length + 2), ...corpo]
const quadro = (marca: number, largura: number, altura: number): number[] => segmento(marca, [8, ...dois(altura), ...dois(largura), 3, 1, 0x22, 0, 2, 0x11, 1, 3, 0x11, 1])
const jpegDe = (...partes: ReadonlyArray<readonly number[]>): Uint8Array => Uint8Array.from([0xff, 0xd8, ...partes.flat()])

describe('o cabeçalho do JPEG em que o tamanho se acha (os casos que a foto de celular e a câmera não trazem todo dia)', () => {
  it('o APP1 que não é Exif (o XMP) não gira a foto, mesmo com o que parece a orientação lá dentro', () => {
    const exifDeMentira = Uint8Array.from(cabecalhoDeJpeg({ largura: 5712, altura: 4284, orientacao: 6 }))
    exifDeMentira[9] = 0x67 // "Exig\0\0" no lugar de "Exif\0\0"
    expect(dimensoesDoJpeg(exifDeMentira)).toEqual({ largura: 5712, altura: 4284 })
  })

  it('o EXIF com orientação 6 seguido de um APP1 de XMP (foto de celular com HDR ou movimento): largura e altura trocadas, o XMP não apaga a orientação', () => {
    const exif = Array.from(cabecalhoDeJpeg({ largura: 4284, altura: 5712, orientacao: 6 })).slice(2, -19) // só o segmento APP1 do Exif
    const xmp = segmento(0xe1, [...new TextEncoder().encode('http://ns.adobe.com/xap/1.0/\0'), ...new TextEncoder().encode('<x:xmpmeta/>')])
    expect(dimensoesDoJpeg(jpegDe(exif, xmp, quadro(0xc0, 5712, 4284)))).toEqual({ largura: 4284, altura: 5712 })
    expect(dimensoesDoJpeg(jpegDe(xmp, exif, quadro(0xc0, 5712, 4284)))).toEqual({ largura: 4284, altura: 5712 })
  })

  it('a orientação de fora de 1 a 8 não gira, e a de 5 a 8 troca largura e altura (as espelhadas e giradas, 5 e 7, também)', () => {
    expect(dimensoesDoJpeg(cabecalhoDeJpeg({ largura: 5712, altura: 4284, orientacao: 9 }))).toEqual({ largura: 5712, altura: 4284 })
    for (const orientacao of [2, 3, 4]) expect(dimensoesDoJpeg(cabecalhoDeJpeg({ largura: 5712, altura: 4284, orientacao })), `orientação ${String(orientacao)}`).toEqual({ largura: 5712, altura: 4284 })
    for (const orientacao of [5, 6, 7, 8]) expect(dimensoesDoJpeg(cabecalhoDeJpeg({ largura: 5712, altura: 4284, orientacao })), `orientação ${String(orientacao)}`).toEqual({ largura: 4284, altura: 5712 })
  })

  it('a entrada do EXIF que não cabe no segmento não vale: o valor lido do segmento seguinte não gira a foto', () => {
    // O APP1 termina 4 bytes depois do começo da entrada da orientação (a etiqueta e o tipo estão dentro, o valor está fora); os bytes de onde o valor seria lido
    // são os do APP2 que vem logo depois, e dizem 6.
    const completo = Array.from(cabecalhoDeJpeg({ largura: 5712, altura: 4284, orientacao: 6 }))
    const entrada = 2 + 4 + 6 + 8 + 2 // SOI, FFE1 e o tamanho, "Exif\0\0", o cabeçalho do TIFF, a contagem
    const apenasOApp1 = completo.slice(0, entrada + 4)
    apenasOApp1[4] = 0 // o tamanho do segmento acaba onde o corte acaba
    apenasOApp1[5] = apenasOApp1.length - 4
    const bytes = Uint8Array.from([...apenasOApp1, ...segmento(0xe2, [6, 0]), ...quadro(0xc0, 5712, 4284)])
    expect(dimensoesDoJpeg(bytes)).toEqual({ largura: 5712, altura: 4284 })
  })

  it('o quadro que não é o do começo: o progressivo (C2) e o de 12 bits (C1) valem, e as tabelas C4, C8 e CC, com o mesmo formato, não', () => {
    expect(dimensoesDoJpeg(jpegDe(quadro(0xc2, 4284, 5712)))).toEqual({ largura: 4284, altura: 5712 })
    expect(dimensoesDoJpeg(jpegDe(quadro(0xc1, 4284, 5712)))).toEqual({ largura: 4284, altura: 5712 })
    for (const marca of [0xc4, 0xc8, 0xcc]) {
      expect(dimensoesDoJpeg(jpegDe(quadro(marca, 7, 9), quadro(0xc0, 800, 600))), `marca ${marca.toString(16)}`).toEqual({ largura: 800, altura: 600 })
    }
    expect(dimensoesDoJpeg(jpegDe(quadro(0xbf, 7, 9), quadro(0xc0, 800, 600)))).toEqual({ largura: 800, altura: 600 })
    expect(dimensoesDoJpeg(jpegDe(quadro(0xd0, 7, 9), quadro(0xc0, 800, 600)))).toEqual({ largura: 800, altura: 600 })
  })

  it('o quadro cortado antes do fim, ou com um lado zero, não dá tamanho', () => {
    expect(dimensoesDoJpeg(jpegDe(quadro(0xc0, 800, 600)).subarray(0, 10))).toBeUndefined()
    expect(dimensoesDoJpeg(jpegDe(quadro(0xc0, 800, 600)).subarray(0, 11))).toEqual({ largura: 800, altura: 600 })
    expect(dimensoesDoJpeg(jpegDe(quadro(0xc0, 0, 600)))).toBeUndefined()
    expect(dimensoesDoJpeg(jpegDe(quadro(0xc0, 800, 0)))).toBeUndefined()
  })

  it('o arquivo precisa abrir com FF D8, e cada marcador com FF; os FF de enchimento antes do marcador se pulam', () => {
    const bom = Array.from(jpegDe(quadro(0xc0, 800, 600)))
    expect(dimensoesDoJpeg(Uint8Array.from(bom))).toEqual({ largura: 800, altura: 600 })
    expect(dimensoesDoJpeg(Uint8Array.from([0x00, ...bom.slice(1)]))).toBeUndefined()
    expect(dimensoesDoJpeg(Uint8Array.from([bom[0] as number, 0x00, ...bom.slice(2)]))).toBeUndefined()
    expect(dimensoesDoJpeg(Uint8Array.from([0xff, 0xd8, 0x00, ...bom.slice(2)]))).toBeUndefined()
    expect(dimensoesDoJpeg(Uint8Array.from([0xff, 0xd8, 0xff, 0xff, 0xff, ...bom.slice(3)]))).toEqual({ largura: 800, altura: 600 })
  })

  it('o começo da varredura (DA) sem quadro antes: sem tamanho', () => {
    expect(dimensoesDoJpeg(jpegDe(segmento(0xda, [1, 2, 3]), quadro(0xc0, 800, 600)))).toBeUndefined()
  })
})

describe('a escala em que a foto é aberta (Tech Spec §5.4, "A resolução")', () => {
  it('a foto menor que o lado do leitor fica como está, a maior vai ao lado do leitor, pelo lado maior, e a retrato também', () => {
    expect(escalaDaAbertura(800, 600)).toBe(1)
    expect(escalaDaAbertura(LADO_MAIOR_DO_BITMAP_PX, 2000)).toBe(1)
    expect(escalaDaAbertura(5712, 4284) * 5712).toBeCloseTo(LADO_MAIOR_DO_BITMAP_PX, 6)
    expect(escalaDaAbertura(4284, 5712) * 5712).toBeCloseTo(LADO_MAIOR_DO_BITMAP_PX, 6)
    expect(escalaDaAbertura(5712, 4284, 1280)).toBeCloseTo(1280 / 5712, 9)
  })
})
