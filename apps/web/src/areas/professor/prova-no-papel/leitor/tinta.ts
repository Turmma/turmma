import type { ImagemCinza } from './imagem'

/** A janela do limiar local, em razão do maior lado: maior que uma marca de canto (8 mm) e que uma bolinha, e menor que a sombra. */
const JANELA_EM_RAZAO_DO_LADO = 1 / 8
/**
 * O cinza da tinta, em razão do cinza do papel ao redor, que conta como tinta plena: o grafite e a caneta ficam perto de 0,2. A cobertura de um pixel é
 * linear entre o papel (0) e este nível (1), e por isso a borda da marca vale a parte do pixel que ela cobre: a fração de uma bolinha sai sem o viés que
 * o limiar duro tinha (a meia-lua de 0,40 media 0,52 com o corte em 0,85 do papel) e sem o degrau de um pixel inteiro por pixel de borda, que a 3 px/mm
 * é ±0,07 numa bolinha. Lápis mais claro que isto mede abaixo de 1: de 0,35 a 0,88 do papel, a bolinha cheia mede de 0,15 a 0,65 e vai à conferência (`leitor.test.ts › lápis fraco`); mais claro que 0,88 do papel mede 0,15 ou menos e vira branco, sem conferência. É o limite de baixo que a 19.0 confere com as folhas reais de lápis fraco.
 */
const TINTA_PLENA_EM_RAZAO_DO_PAPEL = 0.22
/** A cobertura de meia tinta: o pixel é "de tinta" para achar as marcas de canto quando cobre ao menos metade. */
export const COBERTURA_DE_TINTA = 128

/** A soma e a contagem dos pixels do quadrado 3×3 em volta de (x, y), na borda só os que existem. */
function somaDaVizinhanca(pixels: ImagemCinza['pixels'], largura: number, altura: number, x: number, y: number): { soma: number; n: number } {
  let soma = 0
  let n = 0
  for (let yy = Math.max(0, y - 1); yy <= Math.min(altura - 1, y + 1); yy += 1) {
    for (let xx = Math.max(0, x - 1); xx <= Math.min(largura - 1, x + 1); xx += 1) {
      soma += pixels[yy * largura + xx] as number
      n += 1
    }
  }
  return { soma, n }
}

/** Média 3×3: tira o ruído de sal e pimenta antes do limiar, sem borrar a marca de 8 mm nem a bolinha de 5 mm. */
function suavizar(imagem: ImagemCinza): Float64Array {
  const { largura, altura, pixels } = imagem
  const saida = new Float64Array(largura * altura)
  for (let y = 0; y < altura; y += 1) {
    for (let x = 0; x < largura; x += 1) {
      const { soma, n } = somaDaVizinhanca(pixels, largura, altura, x, y)
      saida[y * largura + x] = soma / n
    }
  }
  return saida
}

/** A imagem integral: a soma de qualquer retângulo sai de quatro leituras. */
function integral(valores: Float64Array, largura: number, altura: number): Float64Array {
  const l1 = largura + 1
  const tabela = new Float64Array(l1 * (altura + 1))
  for (let y = 0; y < altura; y += 1) {
    let linha = 0
    for (let x = 0; x < largura; x += 1) {
      linha += valores[y * largura + x] as number
      tabela[(y + 1) * l1 + x + 1] = (tabela[y * l1 + x + 1] as number) + linha
    }
  }
  return tabela
}

/**
 * A cobertura de tinta de cada pixel, de 0 (papel) a 255 (tinta plena). Cada pixel se compara com a média da sua vizinhança (o limiar local de
 * Bradley), e por isso a sombra em gradiente, que escurece o papel de um lado, não vira tinta (RF9).
 */
export function medirTinta(imagem: ImagemCinza): Uint8Array {
  const { largura, altura } = imagem
  const suave = suavizar(imagem)
  const tabela = integral(suave, largura, altura)
  const l1 = largura + 1
  const meia = Math.max(8, Math.round((Math.max(largura, altura) * JANELA_EM_RAZAO_DO_LADO) / 2))
  const saida = new Uint8Array(largura * altura)
  for (let y = 0; y < altura; y += 1) {
    const y0 = Math.max(0, y - meia)
    const y1 = Math.min(altura, y + meia + 1)
    for (let x = 0; x < largura; x += 1) {
      const x0 = Math.max(0, x - meia)
      const x1 = Math.min(largura, x + meia + 1)
      const soma = (tabela[y1 * l1 + x1] as number) - (tabela[y0 * l1 + x1] as number) - (tabela[y1 * l1 + x0] as number) + (tabela[y0 * l1 + x0] as number)
      const n = (x1 - x0) * (y1 - y0)
      const papel = soma / n
      const cobertura = (papel - (suave[y * largura + x] as number)) / (papel * (1 - TINTA_PLENA_EM_RAZAO_DO_PAPEL))
      saida[y * largura + x] = Math.round(Math.min(1, Math.max(0, cobertura)) * 255)
    }
  }
  return saida
}
