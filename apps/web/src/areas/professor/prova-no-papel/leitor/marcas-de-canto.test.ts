import { describe, expect, it } from 'vitest'
import { acharMarcasDeCanto } from './marcas-de-canto'

// As marcas de canto sobre uma tinta desenhada à mão: cada caso muda uma cláusula do filtro (tamanho, solidez, anisotropia, razão entre áreas,
// convexidade, papel em volta, razão entre os lados) e diz o que o leitor responde. Os quartetos têm a razão da folha (182 × 269 mm entre os centros: 240 × 355 px
// aqui) e papel em volta de cada marca. A tinta é 0 ou 255; o leitor trata como tinta o que cobre ao menos `COBERTURA_DE_TINTA`.

const L = 400
const A = 600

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

/** Quatro quadrados de 24 px nos cantos de um retângulo de 240 × 355 px entre os centros (a razão de 182 × 269 mm da folha), com o centro de cada um em +12. */
function quatroMarcas(imagem: Imagem, lados: readonly [number, number, number, number] = [24, 24, 24, 24]): void {
  quadrado(imagem, 40, 13, lados[0])
  quadrado(imagem, 280, 13, lados[1])
  quadrado(imagem, 280, 368, lados[2])
  quadrado(imagem, 40, 368, lados[3])
}

/** Os centros que `quatroMarcas` põe, no sentido horário a partir do canto de cima à esquerda. */
const CENTROS = [
  [52, 25],
  [292, 25],
  [292, 380],
  [52, 380],
]

describe('o filtro das marcas de canto', () => {
  it('quatro quadrados cheios: os centros, no sentido horário, a partir do mais perto do canto de cima à esquerda', () => {
    const imagem = vazia()
    quatroMarcas(imagem)
    const marcas = acharMarcasDeCanto(imagem, L, A)
    expect(marcas?.map((p) => [Math.round(p.x), Math.round(p.y)])).toEqual(CENTROS)
  })

  it('a tinta de meia cobertura conta: 128 de 255 é tinta, e 127 é papel', () => {
    const imagem = vazia()
    quatroMarcas(imagem)
    expect(acharMarcasDeCanto(imagem.map((v) => (v === 255 ? 128 : 0)), L, A)).toBeDefined()
    expect(acharMarcasDeCanto(imagem.map((v) => (v === 255 ? 127 : 0)), L, A)).toBeUndefined()
  })

  it('só três marcas: não são quatro, e a foto pede "A folha inteira"', () => {
    const imagem = vazia()
    quadrado(imagem, 40, 13, 24)
    quadrado(imagem, 280, 13, 24)
    quadrado(imagem, 280, 368, 24)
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
      for (const [x, y] of [[20, 10], [240, 10], [240, 335], [20, 335]] as const) quadrado(imagem, x, y, lado)
      return imagem
    }
    expect(acharMarcasDeCanto(nosCantos(90), L, A)).toBeUndefined()
    // O par: quatro de 60 px, abaixo do maior que a foto de 600 px aceita (12% do lado, 72 px), são marcas.
    expect(acharMarcasDeCanto(nosCantos(60), L, A)).toBeDefined()
  })

  it('o anel (a bolinha vazia, a moldura do QR) tem o tamanho de uma marca e não é marca: a solidez o recusa', () => {
    const imagem = vazia()
    quatroMarcas(imagem, [24, 24, 24, 24])
    for (let j = 368; j < 368 + 24; j += 1) for (let i = 40; i < 40 + 24; i += 1) imagem[j * L + i] = 0
    anel(imagem, 40, 368, 24, 4)
    expect(acharMarcasDeCanto(imagem, L, A)).toBeUndefined()
  })

  it('o retângulo de proporção 3 por 2 não é marca: a anisotropia o recusa, e o quase-quadrado de 24 por 22 passa', () => {
    // 30 × 20 px tem solidez de 1,08 (dentro de 0,8 a 1,2) e área de 600 px (perto das marcas de 576): só a anisotropia, de 2,25 contra o limite de 1,6, o recusa.
    const retangulo = vazia()
    quatroMarcas(retangulo, [24, 24, 24, 24])
    for (let j = 368; j < 368 + 24; j += 1) for (let i = 40; i < 40 + 24; i += 1) retangulo[j * L + i] = 0
    for (let j = 368; j < 368 + 20; j += 1) for (let i = 40; i < 40 + 30; i += 1) retangulo[j * L + i] = 255
    expect(acharMarcasDeCanto(retangulo, L, A)).toBeUndefined()
    const quaseQuadrado = vazia()
    quatroMarcas(quaseQuadrado, [24, 24, 24, 24])
    for (let j = 368; j < 368 + 24; j += 1) for (let i = 40; i < 40 + 24; i += 1) quaseQuadrado[j * L + i] = 0
    for (let j = 368; j < 368 + 22; j += 1) for (let i = 40; i < 40 + 24; i += 1) quaseQuadrado[j * L + i] = 255
    expect(acharMarcasDeCanto(quaseQuadrado, L, A)).toBeDefined()
  })

  it('o traço comprido (a linha da tabela, a borda do papel) não é marca: a solidez o recusa', () => {
    const imagem = vazia()
    quatroMarcas(imagem, [24, 24, 24, 24])
    for (let j = 368; j < 368 + 24; j += 1) for (let i = 40; i < 40 + 24; i += 1) imagem[j * L + i] = 0
    for (let j = 380; j < 380 + 6; j += 1) for (let i = 40; i < 40 + 96; i += 1) imagem[j * L + i] = 255
    expect(acharMarcasDeCanto(imagem, L, A)).toBeUndefined()
  })

  it('quatro quadrados de tamanhos muito diferentes: a razão entre áreas recusa (a marca de canto tem 3,3 vezes a área de uma bolinha cheia, e a bolinha não completa o quarteto)', () => {
    const imagem = vazia()
    quatroMarcas(imagem, [24, 24, 24, 24])
    for (let j = 368; j < 368 + 24; j += 1) for (let i = 40; i < 40 + 24; i += 1) imagem[j * L + i] = 0
    quadrado(imagem, 30, 348, 44)
    expect(acharMarcasDeCanto(imagem, L, A)).toBeUndefined()
    const parecida = vazia()
    quatroMarcas(parecida, [24, 24, 24, 34])
    expect(acharMarcasDeCanto(parecida, L, A)).toBeDefined()
  })

  it('o quarteto fora da razão da folha (182 × 269 mm) não é a folha: quatro quadrados nos cantos de um quadrado, ou de um retângulo muito estreito, são recusados', () => {
    const quadradoDeCantos = vazia()
    for (const [x, y] of [[40, 13], [280, 13], [280, 253], [40, 253]] as const) quadrado(quadradoDeCantos, x, y, 24)
    expect(acharMarcasDeCanto(quadradoDeCantos, L, A)).toBeUndefined()
    const estreito = vazia()
    for (const [x, y] of [[40, 13], [130, 13], [130, 500], [40, 500]] as const) quadrado(estreito, x, y, 24)
    expect(acharMarcasDeCanto(estreito, L, A)).toBeUndefined()
    // O par: a mesma largura de 240 com a altura da folha (355) é a folha.
    const dafolha = vazia()
    quatroMarcas(dafolha)
    expect(acharMarcasDeCanto(dafolha, L, A)).toBeDefined()
  })

  it('a marca precisa de papel em volta: o quadrado com tinta encostada (o bloco do fundo, colcha ou toalha) não é marca, e o mesmo quadrado sozinho é', () => {
    const encostada = vazia()
    quatroMarcas(encostada)
    // Uma faixa de tinta a 4 px da marca de baixo à esquerda, ocupando o anel dela.
    for (let j = 368 - 4 - 8; j < 368 - 4; j += 1) for (let i = 20; i < 100; i += 1) encostada[j * L + i] = 255
    for (let j = 368; j < 392; j += 1) for (let i = 40 - 4 - 8; i < 40 - 4; i += 1) encostada[j * L + i] = 255
    expect(acharMarcasDeCanto(encostada, L, A)).toBeUndefined()
    const sozinha = vazia()
    quatroMarcas(sozinha)
    expect(acharMarcasDeCanto(sozinha, L, A)).toBeDefined()
  })

  it('três cantos e um quadrado de dentro: o quadrilátero não é convexo, e não são as quatro marcas', () => {
    const imagem = vazia()
    quadrado(imagem, 40, 13, 24)
    quadrado(imagem, 280, 13, 24)
    quadrado(imagem, 280, 368, 24)
    quadrado(imagem, 250, 120, 24)
    expect(acharMarcasDeCanto(imagem, L, A)).toBeUndefined()
  })

  it('três alinhados e um fora: não formam um quadrilátero', () => {
    const imagem = vazia()
    quadrado(imagem, 40, 13, 24)
    quadrado(imagem, 190, 13, 24)
    quadrado(imagem, 280, 13, 24)
    quadrado(imagem, 190, 368, 24)
    expect(acharMarcasDeCanto(imagem, L, A)).toBeUndefined()
  })

  it('entre cinco candidatos, o quadrilátero de maior área: os quatro cantos, e não os que usam o quadrado do meio', () => {
    const imagem = vazia()
    quatroMarcas(imagem)
    quadrado(imagem, 190, 190, 24)
    const marcas = acharMarcasDeCanto(imagem, L, A)
    expect(marcas?.map((p) => [Math.round(p.x), Math.round(p.y)])).toEqual(CENTROS)
  })

  it('o bloco que encosta nas bordas da imagem não se emenda com o da borda oposta, na linha de baixo ou de cima', () => {
    // Dois quadrados de 24 px, um colado à esquerda e outro à direita, nas mesmas linhas: se o vizinho "da esquerda" da primeira coluna
    // fosse o último pixel da linha de cima, os dois virariam um bloco só, de 48 px de largura nas bordas, e deixariam de ser marcas.
    // Em cima, o da direita começa dez linhas antes (a procura chega nele primeiro) e, embaixo, o da esquerda: o vizinho "da direita" da última coluna, se
    // fosse o primeiro pixel da linha de baixo, ou o "da esquerda" da primeira, se fosse o último da linha de cima, emendaria um bloco no outro.
    const imagem = vazia()
    quadrado(imagem, 0, 30, 24)
    quadrado(imagem, L - 24, 20, 24)
    quadrado(imagem, 0, 540, 24)
    quadrado(imagem, L - 24, 550, 24)
    const marcas = acharMarcasDeCanto(imagem, L, A)
    expect(marcas?.map((p) => [Math.round(p.x), Math.round(p.y)])).toEqual([
      [12, 42],
      [388, 32],
      [388, 562],
      [12, 552],
    ])
  })

  it('a marca cortada pela borda da foto, com menos da metade do anel dentro dela, não é marca: o canto da foto, em cima e embaixo', () => {
    // O anel de papel de uma marca de 24 px tem 49 px de lado. A marca encostada em um canto da foto tem 40% do anel dentro (as duas faixas de fora são o que a foto não mostra), e não prova que há papel em volta;
    // a encostada só em uma borda tem 68% dentro, e vale (o caso do bloco que encosta nas bordas, acima). Quem contasse a faixa de cima ou a de baixo como "dentro" aceitaria o canto.
    const emCima = vazia()
    quadrado(emCima, 0, 0, 24)
    quadrado(emCima, 240, 0, 24)
    quadrado(emCima, 240, 355, 24)
    quadrado(emCima, 0, 355, 24)
    expect(acharMarcasDeCanto(emCima, L, A)).toBeUndefined()
    const embaixo = vazia()
    quadrado(embaixo, 0, 221, 24)
    quadrado(embaixo, 240, 221, 24)
    quadrado(embaixo, 240, A - 24, 24)
    quadrado(embaixo, 0, A - 24, 24)
    expect(acharMarcasDeCanto(embaixo, L, A)).toBeUndefined()
    // O mesmo quarteto, uma marca de cada vez no meio da borda e as outras inteiras: com as quatro dentro, a procura acha.
    const solta = vazia()
    quadrado(solta, 0, 20, 24)
    quadrado(solta, 240, 20, 24)
    quadrado(solta, 240, 375, 24)
    quadrado(solta, 0, 375, 24)
    expect(acharMarcasDeCanto(solta, L, A)).toBeDefined()
  })

  it('um ponto de poeira no meio da foto não entra no quarteto: o primeiro ponto é o mais perto do canto de cima à esquerda da foto', () => {
    const imagem = vazia()
    quatroMarcas(imagem)
    quadrado(imagem, 190, 190, 1)
    const marcas = acharMarcasDeCanto(imagem, L, A) ?? []
    expect(marcas[0]).toMatchObject({ x: 52, y: 25 })
    expect(marcas[2]).toMatchObject({ x: 292, y: 380 })
  })
})
