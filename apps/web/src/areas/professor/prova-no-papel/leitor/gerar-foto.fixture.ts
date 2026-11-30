// O shared pelo caminho do `src`, e não pelo nome: o e2e carrega este arquivo (`e2e/support/professor/folhas.ts`), e o Playwright resolveria o pacote para o `dist`, que a esteira não constrói (`tools/ci/playwright.test.ts`).
import { ALTURA_DA_FOLHA_MM, LARGURA_DA_FOLHA_MM } from '../../../../../../../packages/shared/src/atividade/folha.js'
import { cinzaDaFolha, dentro, modeloDaFolha, type QuestaoDesenhada } from './folha-desenhada.js'
import { aplicarHomografia, homografiaDeQuatroPontos, type Homografia, type Ponto } from './homografia.js'
import type { ImagemCinza } from './imagem.js'
import { createSorteador, type Sorteador } from './sorteador.js'

/** Como a foto deforma a folha. Tudo é opcional: sem nada, a folha vem reta e limpa. */
export interface Deformacao {
  /** Giro da folha, em graus. */
  readonly rotacaoGraus?: number
  /** O quanto o lado de cima fica mais estreito que o de baixo, de 0 a 0,4: 0,2 é 20% de perspectiva. */
  readonly perspectiva?: number
  /** A sombra em gradiente, de 0 a 1: o lado direito fica `sombra` mais escuro que o esquerdo. */
  readonly sombra?: number
  /** Raio do desfoque, em pixels. */
  readonly desfoque?: number
  /** Desvio padrão do ruído, em níveis de cinza. */
  readonly ruido?: number
  /** Fator de luz: 1 é normal, 0,3 é foto escura. */
  readonly luz?: number
  /** Sem a marca de canto 0 a 3 (cima à esquerda, cima à direita, baixo à esquerda, baixo à direita): a folha cortada no canto. */
  readonly semCanto?: number
}

export interface PedidoDeFoto {
  /** O código opaco que o QR carrega. */
  readonly codigo: string
  /** Uma entrada por questão, na ordem do caderno; o número de linhas da folha é o tamanho da lista. */
  readonly marcas: readonly QuestaoDesenhada[]
  readonly deformacao?: Deformacao
  /** A semente de tudo o que é sorteado na foto (ruído, lado da meia-lua): a mesma semente dá a mesma imagem. */
  readonly seed: number
  /** A folha sem o QR impresso (o espaço dele em branco): a foto de uma folha que não é desta prova. */
  readonly semQr?: boolean
  readonly larguraPx?: number
  readonly alturaPx?: number
}

const LARGURA_PADRAO_PX = 960
const ALTURA_PADRAO_PX = 1280
/** Quanto da foto o contorno da folha pode ocupar. */
const OCUPACAO_DA_FOTO = 0.94

/** Os quatro cantos da folha (mm) no sentido: cima à esquerda, cima à direita, baixo à direita, baixo à esquerda. */
const CANTOS_DA_FOLHA: readonly Ponto[] = [
  { x: 0, y: 0 },
  { x: LARGURA_DA_FOLHA_MM, y: 0 },
  { x: LARGURA_DA_FOLHA_MM, y: ALTURA_DA_FOLHA_MM },
  { x: 0, y: ALTURA_DA_FOLHA_MM },
]

/** Onde os cantos da folha caem na foto: perspectiva (o lado de cima mais estreito), giro e o ajuste para caber com folga e centrado. */
function cantosNaFoto(deformacao: Deformacao, largura: number, altura: number): Ponto[] {
  const perspectiva = deformacao.perspectiva ?? 0
  const giro = ((deformacao.rotacaoGraus ?? 0) * Math.PI) / 180
  const cx = LARGURA_DA_FOLHA_MM / 2
  const cy = ALTURA_DA_FOLHA_MM / 2
  const deformados = CANTOS_DA_FOLHA.map(({ x, y }) => {
    const aperto = 1 - perspectiva * (1 - y / ALTURA_DA_FOLHA_MM)
    const dx = (x - cx) * aperto
    const dy = y - cy
    return { x: dx * Math.cos(giro) - dy * Math.sin(giro), y: dx * Math.sin(giro) + dy * Math.cos(giro) }
  })
  const larguraDoConjunto = Math.max(...deformados.map((p) => p.x)) - Math.min(...deformados.map((p) => p.x))
  const alturaDoConjunto = Math.max(...deformados.map((p) => p.y)) - Math.min(...deformados.map((p) => p.y))
  const escala = Math.min((largura * OCUPACAO_DA_FOTO) / larguraDoConjunto, (altura * OCUPACAO_DA_FOTO) / alturaDoConjunto)
  const meioX = (Math.max(...deformados.map((p) => p.x)) + Math.min(...deformados.map((p) => p.x))) / 2
  const meioY = (Math.max(...deformados.map((p) => p.y)) + Math.min(...deformados.map((p) => p.y))) / 2
  return deformados.map((p) => ({ x: largura / 2 + (p.x - meioX) * escala, y: altura / 2 + (p.y - meioY) * escala }))
}

/** O desfoque em caixa, separável, de raio `raio`. */
function desfocar(valores: Float32Array, largura: number, altura: number, raio: number): Float32Array {
  if (raio <= 0) return valores
  const passar = (entrada: Float32Array, horizontal: boolean): Float32Array => {
    const saida = new Float32Array(entrada.length)
    const comprimento = horizontal ? largura : altura
    const linhas = horizontal ? altura : largura
    for (let linha = 0; linha < linhas; linha += 1) {
      for (let i = 0; i < comprimento; i += 1) {
        let soma = 0
        let n = 0
        for (let d = -raio; d <= raio; d += 1) {
          const k = i + d
          if (k < 0 || k >= comprimento) continue
          soma += entrada[horizontal ? linha * largura + k : k * largura + linha] as number
          n += 1
        }
        saida[horizontal ? linha * largura + i : i * largura + linha] = soma / n
      }
    }
    return saida
  }
  return passar(passar(valores, true), false)
}

/** A margem em volta do QR (mm) em que a foto é amostrada em 3×3 pontos por pixel, como a ótica da câmera faz: o QR pequeno é o que mais sofre com o serrilhado. */
const MARGEM_DO_SERRILHADO_MM = 1.5
const SUBAMOSTRAS = [-1 / 3, 0, 1 / 3] as const

/** O cinza do pixel (px, py): o do ponto da folha que cai no centro dele, ou, em cima do QR, a média de 3×3 pontos dentro do pixel. */
function cinzaDoPixel(modelo: ReturnType<typeof modeloDaFolha>, inversa: Homografia, px: number, py: number): number {
  const centro = aplicarHomografia(inversa, px + 0.5, py + 0.5)
  const { qr } = modelo.geometria
  const emCimaDoQr = dentro(centro.x, centro.y, {
    x: qr.x - MARGEM_DO_SERRILHADO_MM,
    y: qr.y - MARGEM_DO_SERRILHADO_MM,
    largura: qr.largura + 2 * MARGEM_DO_SERRILHADO_MM,
    altura: qr.altura + 2 * MARGEM_DO_SERRILHADO_MM,
  })
  if (!emCimaDoQr) return cinzaDaFolha(modelo, centro.x, centro.y)
  let soma = 0
  for (const dy of SUBAMOSTRAS) {
    for (const dx of SUBAMOSTRAS) {
      const p = aplicarHomografia(inversa, px + 0.5 + dx, py + 0.5 + dy)
      soma += cinzaDaFolha(modelo, p.x, p.y)
    }
  }
  return soma / (SUBAMOSTRAS.length * SUBAMOSTRAS.length)
}

/** Pinta a folha na foto: para cada pixel, o cinza do ponto da folha que cai nele (a homografia inversa), com a sombra e a luz. */
function rasterizar(modelo: ReturnType<typeof modeloDaFolha>, inversa: Homografia, largura: number, altura: number, deformacao: Deformacao): Float32Array {
  const valores = new Float32Array(largura * altura)
  const sombra = deformacao.sombra ?? 0
  const luz = deformacao.luz ?? 1
  for (let py = 0; py < altura; py += 1) {
    for (let px = 0; px < largura; px += 1) {
      const gradiente = 1 - sombra * (px / largura)
      valores[py * largura + px] = cinzaDoPixel(modelo, inversa, px, py) * gradiente * luz
    }
  }
  return valores
}

function comRuido(valores: Float32Array, desvio: number, sorteador: Sorteador): Uint8ClampedArray {
  const pixels = new Uint8ClampedArray(valores.length)
  for (let i = 0; i < pixels.length; i += 1) pixels[i] = Math.round((valores[i] as number) + (desvio > 0 ? sorteador.normal() * desvio : 0))
  return pixels
}

/**
 * Uma foto de teste da folha (prova-no-papel, 14.0; `cenarios.md` §3): rasteriza a folha de `folha.ts` em cinza (marcas de canto, a matriz do
 * `qrcode-generator`, as bolinhas na fração pedida, a meia-lua e o X da rasura) e a deforma com perspectiva, giro, sombra em gradiente,
 * desfoque e ruído. Tudo é função da semente: a mesma semente dá a mesma imagem, e duas sementes dão imagens diferentes.
 */
export function generateFotoDeTeste(pedido: PedidoDeFoto): ImagemCinza {
  const largura = pedido.larguraPx ?? LARGURA_PADRAO_PX
  const altura = pedido.alturaPx ?? ALTURA_PADRAO_PX
  const deformacao = pedido.deformacao ?? {}
  const sorteador = createSorteador(pedido.seed)
  const modelo = modeloDaFolha(pedido.codigo, pedido.marcas, deformacao.semCanto, sorteador, pedido.semQr === true)
  const destino = cantosNaFoto(deformacao, largura, altura)
  const inversa = homografiaDeQuatroPontos(destino, CANTOS_DA_FOLHA)
  if (inversa === undefined) throw new RangeError('a deformação não forma um quadrilátero')
  const bruta = rasterizar(modelo, inversa, largura, altura, deformacao)
  const pixels = comRuido(desfocar(bruta, largura, altura, deformacao.desfoque ?? 0), deformacao.ruido ?? 0, sorteador)
  return { largura, altura, pixels }
}

