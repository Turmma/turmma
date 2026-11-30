import { RAZAO_MAXIMA_ENTRE_OS_LADOS, RAZAO_MINIMA_ENTRE_OS_LADOS } from './constantes'
import type { Ponto } from './homografia'
import { COBERTURA_DE_TINTA } from './tinta'

/** Um bloco de tinta ligado: o que o leitor sabe dele para decidir se é uma marca de canto. */
interface Bloco {
  readonly area: number
  readonly centro: Ponto
  /** A variância em x e em y e a covariância, em pixels². */
  readonly vxx: number
  readonly vyy: number
  readonly vxy: number
}

/** O menor e o maior lado de uma marca, em razão do maior lado da foto: de uma folha pequena na foto a uma que a enche. */
const LADO_MINIMO_EM_RAZAO = 0.008
const LADO_MAXIMO_EM_RAZAO = 0.12
/** Quadrado cheio tem `12·variância/área` perto de 1; um anel (o QR) passa de 1,4 e um disco fica em 0,95. */
const SOLIDEZ_MINIMA = 0.8
const SOLIDEZ_MAXIMA = 1.2
/** A razão entre o maior e o menor autovalor: um quadrado, mesmo em perspectiva e esticado no canto da foto (1,7 na folha 02, 19.0), fica abaixo disto; o retângulo de 3 por 2 (2,25) e o traço, não. */
const ANISOTROPIA_MAXIMA = 2
/** A maior marca pode ter até isto vezes a área da menor: a perspectiva de 20% fica abaixo; a marca de canto tem uns 3,3× a área de uma bolinha cheia, e a bolinha não completa o quarteto. */
const RAZAO_MAXIMA_ENTRE_AREAS = 2.5
/** Quantos blocos, os maiores entre os rodeados de papel, entram na procura do quadrilátero. */
const BLOCOS_NA_PROCURA = 10
/**
 * O anel em volta do bloco, em lados do bloco a partir do centro (o bloco ocupa até 0,5, ou 0,71 se está de quina): a marca de canto tem papel em
 * volta, e o bloco da colcha, da toalha ou do desenho da mesa tem tinta encostada. A faixa fica a 2 mm da borda da marca e a 4 mm, aquém do texto do cabeçalho.
 */
const ANEL_DE_EM_LADOS = 0.75
const ANEL_ATE_EM_LADOS = 1
/** A fração do anel que pode ser tinta: o serrilhado da borda e o ruído passam, o desenho da mesa não. */
const TINTA_MAXIMA_NO_ANEL = 0.1
/** Do anel precisa estar dentro da foto ao menos esta fração: a marca encostada na borda da foto não prova que tem papel em volta. */
const ANEL_MINIMO_DENTRO_DA_FOTO = 0.5
const isTinta = (tinta: Uint8Array, indice: number): boolean => (tinta[indice] as number) >= COBERTURA_DE_TINTA

/** Os quatro vizinhos de um pixel dentro da imagem, ou -1 onde sairia dela. */
function vizinhosDe(p: number, x: number, y: number, largura: number, altura: number): number[] {
  return [x > 0 ? p - 1 : -1, x < largura - 1 ? p + 1 : -1, y > 0 ? p - largura : -1, y < altura - 1 ? p + largura : -1]
}

/** O bloco de tinta que começa em `inicio` (quatro vizinhos), com o primeiro e o segundo momento; marca os pixels como visitados. */
function crescerBloco(tinta: Uint8Array, largura: number, altura: number, inicio: number, visitado: Uint8Array, pilha: Int32Array): Bloco {
  let topo = 0
  pilha[topo++] = inicio
  visitado[inicio] = 1
  let area = 0
  let sx = 0
  let sy = 0
  let sxx = 0
  let syy = 0
  let sxy = 0
  while (topo > 0) {
    const p = pilha[--topo] as number
    const x = p % largura
    const y = (p - x) / largura
    area += 1
    sx += x
    sy += y
    sxx += x * x
    syy += y * y
    sxy += x * y
    for (const v of vizinhosDe(p, x, y, largura, altura)) {
      if (v < 0 || !isTinta(tinta, v) || visitado[v] === 1) continue
      visitado[v] = 1
      pilha[topo++] = v
    }
  }
  const cx = sx / area
  const cy = sy / area
  return { area, centro: { x: cx + 0.5, y: cy + 0.5 }, vxx: sxx / area - cx * cx, vyy: syy / area - cy * cy, vxy: sxy / area - cx * cy }
}

/** Os blocos de tinta da imagem. */
function blocosDeTinta(tinta: Uint8Array, largura: number, altura: number): Bloco[] {
  const visitado = new Uint8Array(tinta.length)
  const pilha = new Int32Array(tinta.length)
  const blocos: Bloco[] = []
  for (let inicio = 0; inicio < tinta.length; inicio += 1) {
    if (!isTinta(tinta, inicio) || visitado[inicio] === 1) continue
    blocos.push(crescerBloco(tinta, largura, altura, inicio, visitado, pilha))
  }
  return blocos
}

/** O bloco é um quadrado cheio do tamanho de uma marca de canto? */
function pareceMarcaDeCanto(bloco: Bloco, ladoMaiorDaFoto: number): boolean {
  const minimo = (ladoMaiorDaFoto * LADO_MINIMO_EM_RAZAO) ** 2
  const maximo = (ladoMaiorDaFoto * LADO_MAXIMO_EM_RAZAO) ** 2
  if (bloco.area < minimo || bloco.area > maximo) return false
  const solidez = (6 * (bloco.vxx + bloco.vyy)) / bloco.area
  if (solidez < SOLIDEZ_MINIMA || solidez > SOLIDEZ_MAXIMA) return false
  const meio = (bloco.vxx + bloco.vyy) / 2
  const desvio = Math.sqrt(((bloco.vxx - bloco.vyy) / 2) ** 2 + bloco.vxy ** 2)
  return meio + desvio <= ANISOTROPIA_MAXIMA * (meio - desvio)
}

/** O bloco tem papel em volta (o anel quase sem tinta), como a marca de canto de uma folha, e não tinta encostada, como o bloco escuro de um fundo estampado? */
function rodeadoDePapel(tinta: Uint8Array, largura: number, altura: number, bloco: Bloco): boolean {
  const lado = Math.sqrt(bloco.area)
  const de = Math.ceil(ANEL_DE_EM_LADOS * lado)
  const ate = Math.max(de, Math.floor(ANEL_ATE_EM_LADOS * lado))
  const cx = Math.floor(bloco.centro.x)
  const cy = Math.floor(bloco.centro.y)
  let dentro = 0
  let escuros = 0
  for (let dy = -ate; dy <= ate; dy += 1) {
    for (let dx = -ate; dx <= ate; dx += 1) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) < de) continue
      const x = cx + dx
      const y = cy + dy
      if (x < 0 || y < 0 || x >= largura || y >= altura) continue
      dentro += 1
      if (isTinta(tinta, y * largura + x)) escuros += 1
    }
  }
  const total = (2 * ate + 1) ** 2 - (2 * de - 1) ** 2
  return dentro >= ANEL_MINIMO_DENTRO_DA_FOTO * total && escuros <= TINTA_MAXIMA_NO_ANEL * dentro
}

/** O quadrilátero tem a razão entre os lados da folha, em pé ou deitada? */
function hasAProporcaoDaFolha(p: readonly Ponto[]): boolean {
  const lado = (i: number): number => Math.hypot((p[i] as Ponto).x - (p[(i + 1) % 4] as Ponto).x, (p[i] as Ponto).y - (p[(i + 1) % 4] as Ponto).y)
  const a = (lado(0) + lado(2)) / 2
  const b = (lado(1) + lado(3)) / 2
  const razao = Math.min(a, b) / Math.max(a, b)
  return razao >= RAZAO_MINIMA_ENTRE_OS_LADOS && razao <= RAZAO_MAXIMA_ENTRE_OS_LADOS
}

/** Os quatro pontos em volta do centro deles, no sentido horário da imagem (y para baixo), a partir do mais perto do canto de cima à esquerda. */
function emSentidoHorario(pontos: readonly Ponto[]): Ponto[] {
  const cx = pontos.reduce((soma, p) => soma + p.x, 0) / pontos.length
  const cy = pontos.reduce((soma, p) => soma + p.y, 0) / pontos.length
  const ordenados = [...pontos].sort((a, b) => Math.atan2(a.y - cy, a.x - cx) - Math.atan2(b.y - cy, b.x - cx))
  let primeiro = 0
  ordenados.forEach((p, i) => {
    if (p.x + p.y < (ordenados[primeiro] as Ponto).x + (ordenados[primeiro] as Ponto).y) primeiro = i
  })
  return [...ordenados.slice(primeiro), ...ordenados.slice(0, primeiro)]
}

/** A área do quadrilátero convexo, ou 0 se os quatro pontos (em ordem) não o formam. */
function areaConvexa(p: readonly Ponto[]): number {
  let sinal = 0
  let dobro = 0
  for (let i = 0; i < 4; i += 1) {
    const a = p[i] as Ponto
    const b = p[(i + 1) % 4] as Ponto
    const c = p[(i + 2) % 4] as Ponto
    const vetorial = (b.x - a.x) * (c.y - b.y) - (b.y - a.y) * (c.x - b.x)
    if (vetorial === 0 || (sinal !== 0 && Math.sign(vetorial) !== sinal)) return 0
    sinal = Math.sign(vetorial)
    dobro += a.x * b.y - b.x * a.y
  }
  return Math.abs(dobro) / 2
}

/** Todas as escolhas de quatro entre os blocos. */
function quartetos<T>(itens: readonly T[]): T[][] {
  const saida: T[][] = []
  const n = itens.length
  for (let a = 0; a < n; a += 1)
    for (let b = a + 1; b < n; b += 1)
      for (let c = b + 1; c < n; c += 1) for (let d = c + 1; d < n; d += 1) saida.push([itens[a] as T, itens[b] as T, itens[c] as T, itens[d] as T])
  return saida
}

/**
 * Os centros das quatro marcas de canto, no sentido horário a partir do mais perto do canto de cima à esquerda da **foto**: nem o de cima
 * da folha, que só o QR diz (a folha pode estar de cabeça para baixo). `undefined` quando a foto não tem as quatro: é o "A folha inteira na foto".
 * Marca é quadrado cheio **rodeado de papel**, e o quadrilátero tem a proporção da folha; entre os quartetos de tamanho parecido que passam nos dois,
 * vale o convexo de maior área. O bloco escuro de um fundo estampado que passar nos dois quem o recusa é o registro local (`registro-da-linha.ts`).
 */
export function acharMarcasDeCanto(tinta: Uint8Array, largura: number, altura: number): Ponto[] | undefined {
  const ladoMaior = Math.max(largura, altura)
  const candidatos = blocosDeTinta(tinta, largura, altura)
    .filter((bloco) => pareceMarcaDeCanto(bloco, ladoMaior) && rodeadoDePapel(tinta, largura, altura, bloco))
    .sort((a, b) => b.area - a.area)
    .slice(0, BLOCOS_NA_PROCURA)
  let melhor: Ponto[] | undefined
  let areaDoMelhor = 0
  for (const quarteto of quartetos(candidatos)) {
    const areas = quarteto.map((bloco) => bloco.area)
    if (Math.max(...areas) > RAZAO_MAXIMA_ENTRE_AREAS * Math.min(...areas)) continue
    const ordem = emSentidoHorario(quarteto.map((bloco) => bloco.centro))
    const area = areaConvexa(ordem)
    if (area > areaDoMelhor && hasAProporcaoDaFolha(ordem)) {
      areaDoMelhor = area
      melhor = ordem
    }
  }
  return melhor
}
