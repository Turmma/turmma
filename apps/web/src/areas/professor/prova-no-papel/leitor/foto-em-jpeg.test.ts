import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { geometriaDaFolha } from '@educa/shared'
import jpeg from 'jpeg-js'
import { describe, expect, it } from 'vitest'
import { generateFotoDeTeste, type PedidoDeFoto } from './gerar-foto.fixture'
import { cinzaDeRgba } from './imagem'
import { readFolha } from './leitor'

const PASTA = join(dirname(fileURLToPath(import.meta.url)), '__fixtures__')

interface Gabarito {
  readonly pedido: PedidoDeFoto
  /** Uma letra por questão: a letra desenhada, `-` para o branco, `?` para a que o professor confere. */
  readonly esperado: string
}

describe('a folha em JPEG, decodificada com o jpeg-js (o formato das fotos reais da 19.0)', () => {
  it('o JPEG gerado lê o código e cada questão como foi desenhada, com a compressão do JPEG no meio', () => {
    const gabarito = JSON.parse(readFileSync(join(PASTA, 'folha-gerada.json'), 'utf8')) as Gabarito
    const { data, width, height } = jpeg.decode(readFileSync(join(PASTA, 'folha-gerada.jpg')), { useTArray: true, formatAsRGBA: true })
    const leitura = readFolha(cinzaDeRgba(new Uint8ClampedArray(data), width, height), geometriaDaFolha(gabarito.pedido.marcas.length))
    if (leitura.tipo !== 'lida') throw new Error(`não leu: ${leitura.aviso}`)
    expect(leitura.codigo).toBe(gabarito.pedido.codigo)
    const lido = leitura.questoes.map((q) => (q.leitura.resultado === 'letra' ? q.leitura.letra : q.leitura.resultado === 'branco' ? '-' : '?')).join('')
    expect(lido).toBe(gabarito.esperado)
    // O gabarito tem as três coisas: letra, branco e conferência. Um gabarito só de letras provaria menos.
    expect(new Set(gabarito.esperado).has('-') && new Set(gabarito.esperado).has('?')).toBe(true)
  })

  it('o JPEG se refaz do pedido do gabarito, byte a byte: REFAZER_FIXTURE=1 regrava o folha-gerada.jpg (qualidade 80, sem EXIF)', () => {
    const gabarito = JSON.parse(readFileSync(join(PASTA, 'folha-gerada.json'), 'utf8')) as Gabarito
    const foto = generateFotoDeTeste(gabarito.pedido)
    const rgba = new Uint8Array(foto.largura * foto.altura * 4)
    foto.pixels.forEach((v, i) => rgba.set([v, v, v, 255], i * 4))
    const refeito = jpeg.encode({ data: rgba, width: foto.largura, height: foto.altura }, 80).data
    if (process.env['REFAZER_FIXTURE'] === '1') writeFileSync(join(PASTA, 'folha-gerada.jpg'), refeito)
    expect(Buffer.from(refeito).equals(readFileSync(join(PASTA, 'folha-gerada.jpg')))).toBe(true)
  })
})
