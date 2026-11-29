import { describe, expect, it } from 'vitest'
import { acharMarcasDeCanto } from './marcas-de-canto'

// As marcas de canto sobre uma tinta desenhada à mão: cada caso muda uma cláusula do filtro (tamanho, solidez, anisotropia, razão entre áreas,
// convexidade) e diz o que o leitor responde. A tinta é 0 ou 255; o leitor trata como tinta o que cobre ao menos `COBERTURA_DE_TINTA`.

const L = 400
const A = 400

type Imagem = Uint8Array

const vazia = (): Imagem => new Uint8Array(L * A)

function quadrado(imagem: Imagem, x: number, y: number, lado: number): void {
  for (let j = y; j < y + lado; j += 1) for (let i = x; i < x + lado; i += 1) imagem[j * L + i] = 255
}

function anel(imagem: Imagem, x: number, y: number, lado: number, espessura: number): void {
  for (let j = y; j < y + lado; j += 1) {
    for (let i = x; i < x + lado; i += 1) {
      const dentro = i >= x + espessura && i < x + lado - espessura && j >= y + espessura && j < y + lado - espessura
      if (!dentro) imagem[j * L + i] = 255
    }
  }
}

/** Quatro quadrados de 24 px nos cantos de um retângulo de 300 × 340, com o centro de cada um em +12. */
function quatroMarcas(imagem: Imagem, lados: readonly [number, number, number, number] = [24, 24, 24, 24]): void {
  quadrado(imagem, 40, 20, lados[0])
  quadrado(imagem, 340, 20, lados[1])
  quadrado(imagem, 340, 360, lados[2])
  quadrado(imagem, 40, 360, lados[3])
}

describe('o filtro das marcas de canto', () => {
  it('quatro quadrados cheios: os centros, no sentido horário, a partir do mais perto do canto de cima à esquerda', () => {
    const imagem = vazia()
    quatroMarcas(imagem)
    const marcas = acharMarcasDeCanto(imagem, L, A)
    expect(marcas?.map((p) => [Math.round(p.x), Math.round(p.y)])).toEqual([
      [52, 32],
      [352, 32],
      [352, 372],
      [52, 372],
    ])
  })

  it('a tinta de meia cobertura conta: 128 de 255 é tinta, e 127 é papel', () => {
    const imagem = vazia()
    quatroMarcas(imagem)
    expect(acharMarcasDeCanto(imagem.map((v) => (v === 255 ? 128 : 0)), L, A)).toBeDefined()
    expect(acharMarcasDeCanto(imagem.map((v) => (v === 255 ? 127 : 0)), L, A)).toBeUndefined()
  })

  it('só três marcas: não são quatro, e a foto pede "A folha inteira"', () => {
    const imagem = vazia()
    quadrado(imagem, 40, 20, 24)
    quadrado(imagem, 340, 20, 24)
    quadrado(imagem, 340, 360, 24)
    expect(acharMarcasDeCanto(imagem, L, A)).toBeUndefined()
  })

  it('quatro pontos de tinta (poeira, ruído) não são marcas: o tamanho mínimo os recusa', () => {
    const imagem = vazia()
    quatroMarcas(imagem, [3, 3, 3, 3])
    expect(acharMarcasDeCanto(imagem, L, A)).toBeUndefined()
    // O par: quatro quadrados de 6 px, acima do menor que a foto de 400 px aceita (3,2 px, 0,8% do lado), são marcas.
    const minimas = vazia()
    quatroMarcas(minimas, [6, 6, 6, 6])
    expect(acharMarcasDeCanto(minimas, L, A)).toBeDefined()
  })

  it('quatro blocos grandes demais (o QR, um bloco de texto) não são marcas: o tamanho máximo os recusa', () => {
    const nosCantos = (lado: number): Imagem => {
      const imagem = vazia()
      for (const [x, y] of [[20, 20], [320, 20], [320, 320], [20, 320]] as const) quadrado(imagem, x, y, lado)
      return imagem
    }
    expect(acharMarcasDeCanto(nosCantos(60), L, A)).toBeUndefined()
    // O par: quatro de 44 px, abaixo do maior que a foto de 400 px aceita (12% do lado, 48 px), são marcas.
    expect(acharMarcasDeCanto(nosCantos(44), L, A)).toBeDefined()
  })

  it('o anel (a bolinha vazia, a moldura do QR) tem o tamanho de uma marca e não é marca: a solidez o recusa', () => {
    const imagem = vazia()
    quatroMarcas(imagem, [24, 24, 24, 24])
    for (let j = 360; j < 360 + 24; j += 1) for (let i = 40; i < 40 + 24; i += 1) imagem[j * L + i] = 0
    anel(imagem, 40, 360, 24, 4)
    expect(acharMarcasDeCanto(imagem, L, A)).toBeUndefined()
  })

  it('o retângulo de proporção 3 por 2 não é marca: a anisotropia o recusa, e o quase-quadrado de 24 por 22 passa', () => {
    // 30 × 20 px tem solidez de 1,08 (dentro de 0,8 a 1,2) e área de 600 px (perto das marcas de 576): só a anisotropia, de 2,25 contra o limite de 1,6, o recusa.
    const retangulo = vazia()
    quatroMarcas(retangulo, [24, 24, 24, 24])
    for (let j = 360; j < 360 + 24; j += 1) for (let i = 40; i < 40 + 24; i += 1) retangulo[j * L + i] = 0
    for (let j = 360; j < 360 + 20; j += 1) for (let i = 40; i < 40 + 30; i += 1) retangulo[j * L + i] = 255
    expect(acharMarcasDeCanto(retangulo, L, A)).toBeUndefined()
    const quaseQuadrado = vazia()
    quatroMarcas(quaseQuadrado, [24, 24, 24, 24])
    for (let j = 360; j < 360 + 24; j += 1) for (let i = 40; i < 40 + 24; i += 1) quaseQuadrado[j * L + i] = 0
    for (let j = 360; j < 360 + 22; j += 1) for (let i = 40; i < 40 + 24; i += 1) quaseQuadrado[j * L + i] = 255
    expect(acharMarcasDeCanto(quaseQuadrado, L, A)).toBeDefined()
  })

  it('o traço comprido (a linha da tabela, a borda do papel) não é marca: a solidez o recusa', () => {
    const imagem = vazia()
    quatroMarcas(imagem, [24, 24, 24, 24])
    for (let j = 360; j < 360 + 24; j += 1) for (let i = 40; i < 40 + 24; i += 1) imagem[j * L + i] = 0
    for (let j = 372; j < 372 + 6; j += 1) for (let i = 40; i < 40 + 96; i += 1) imagem[j * L + i] = 255
    expect(acharMarcasDeCanto(imagem, L, A)).toBeUndefined()
  })

  it('quatro quadrados de tamanhos muito diferentes: a razão entre áreas recusa (a marca de canto tem 3,3 vezes a área de uma bolinha cheia, e a bolinha não completa o quarteto)', () => {
    const imagem = vazia()
    quatroMarcas(imagem, [24, 24, 24, 24])
    for (let j = 360; j < 360 + 24; j += 1) for (let i = 40; i < 40 + 24; i += 1) imagem[j * L + i] = 0
    quadrado(imagem, 30, 340, 44)
    expect(acharMarcasDeCanto(imagem, L, A)).toBeUndefined()
    const parecida = vazia()
    quatroMarcas(parecida, [24, 24, 24, 34])
    expect(acharMarcasDeCanto(parecida, L, A)).toBeDefined()
  })

  it('três cantos e um quadrado de dentro: o quadrilátero não é convexo, e não são as quatro marcas', () => {
    const imagem = vazia()
    quadrado(imagem, 40, 20, 24)
    quadrado(imagem, 340, 20, 24)
    quadrado(imagem, 340, 360, 24)
    quadrado(imagem, 250, 120, 24)
    expect(acharMarcasDeCanto(imagem, L, A)).toBeUndefined()
  })

  it('três alinhados e um fora: não formam um quadrilátero', () => {
    const imagem = vazia()
    quadrado(imagem, 40, 20, 24)
    quadrado(imagem, 190, 20, 24)
    quadrado(imagem, 340, 20, 24)
    quadrado(imagem, 190, 360, 24)
    expect(acharMarcasDeCanto(imagem, L, A)).toBeUndefined()
  })

  it('entre cinco candidatos, o quadrilátero de maior área: os quatro cantos, e não os que usam o quadrado do meio', () => {
    const imagem = vazia()
    quatroMarcas(imagem)
    quadrado(imagem, 190, 190, 24)
    const marcas = acharMarcasDeCanto(imagem, L, A)
    expect(marcas?.map((p) => [Math.round(p.x), Math.round(p.y)])).toEqual([
      [52, 32],
      [352, 32],
      [352, 372],
      [52, 372],
    ])
  })

  it('o bloco que encosta nas bordas da imagem não se emenda com o da borda oposta, na linha de baixo ou de cima', () => {
    // Dois quadrados de 24 px, um colado à esquerda e outro à direita, nas mesmas linhas: se o vizinho "da esquerda" da primeira coluna
    // fosse o último pixel da linha de cima, os dois virariam um bloco só, de 48 px de largura nas bordas, e deixariam de ser marcas.
    // Em cima, o da direita começa dez linhas antes (a procura chega nele primeiro) e, embaixo, o da esquerda: o vizinho "da direita" da última coluna, se
    // fosse o primeiro pixel da linha de baixo, ou o "da esquerda" da primeira, se fosse o último da linha de cima, emendaria um bloco no outro.
    const imagem = vazia()
    quadrado(imagem, 0, 30, 24)
    quadrado(imagem, L - 24, 20, 24)
    quadrado(imagem, 0, 360, 24)
    quadrado(imagem, L - 24, 370, 24)
    const marcas = acharMarcasDeCanto(imagem, L, A)
    expect(marcas?.map((p) => [Math.round(p.x), Math.round(p.y)])).toEqual([
      [12, 42],
      [388, 32],
      [388, 382],
      [12, 372],
    ])
  })

  it('um ponto de poeira no meio da foto não entra no quarteto: o primeiro ponto é o mais perto do canto de cima à esquerda da foto', () => {
    const imagem = vazia()
    quatroMarcas(imagem)
    quadrado(imagem, 190, 190, 1)
    const marcas = acharMarcasDeCanto(imagem, L, A) ?? []
    expect(marcas[0]).toMatchObject({ x: 52, y: 32 })
    expect(marcas[2]).toMatchObject({ x: 352, y: 372 })
  })
})
