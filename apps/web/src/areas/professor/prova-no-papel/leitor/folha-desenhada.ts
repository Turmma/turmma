// O shared pelo caminho do `src`, e não pelo nome: o e2e carrega este arquivo pelo gerador de fotos, e o Playwright resolveria o pacote para o `dist` (`tools/ci/playwright.test.ts`).
import { ALTURA_DA_FOLHA_MM, LARGURA_DA_FOLHA_MM, geometriaDaFolha, type BolinhaDaFolha, type GeometriaDaFolha, type RetanguloEmMm } from '../../../../../../../packages/shared/src/atividade/folha.js'
import qrcode from 'qrcode-generator'
import { RAIO_DA_MEDIDA_EM_RAZAO_DO_RAIO } from './constantes.js'
import type { Sorteador } from './sorteador.js'

/** A marca que o aluno fez numa bolinha: `fracao` é a parte do círculo interno que ficou coberta (1 = bolinha cheia). */
export interface MarcaDesenhada {
  /** 0 a 3: A a D. */
  readonly alternativa: number
  readonly fracao: number
  /** `rasura` é o X sobre a bolinha; sem forma, `fracao` abaixo de 0,9 é uma meia-lua. */
  readonly forma?: 'rasura'
}

/** As marcas de uma questão. Vazia é a linha em branco. */
export type QuestaoDesenhada = readonly MarcaDesenhada[]

/** O que o gerador desenha como cheia, e a faixa de dúvida que ele desenha: longe do piso de 0,60 do leitor (cenarios.md §3). */
export const FRACAO_DA_BOLINHA_CHEIA = 0.9
export const DUVIDA_DESENHADA_DE = 0.2
export const DUVIDA_DESENHADA_ATE = 0.55
/** A rasura em X é um traço de caneta, com pelo menos meio milímetro: abaixo desta fração o X ficaria mais fino que um pixel da foto e não seria rasura, e sim risco. */
export const RASURA_DESENHADA_DE = 0.35

export type EsperadoDaQuestao = { readonly resultado: 'letra'; readonly alternativa: number } | { readonly resultado: 'branco' } | { readonly resultado: 'conferencia' }

/** O que a leitura deve devolver para a questão desenhada: o esperado vem do desenho, nunca do leitor. */
export function esperadoDaQuestao(questao: QuestaoDesenhada): EsperadoDaQuestao {
  for (const marca of questao) {
    const cheia = marca.fracao >= FRACAO_DA_BOLINHA_CHEIA && marca.forma === undefined
    const de = marca.forma === 'rasura' ? RASURA_DESENHADA_DE : DUVIDA_DESENHADA_DE
    const duvida = marca.fracao >= de && marca.fracao <= DUVIDA_DESENHADA_ATE
    if (!cheia && !duvida) throw new RangeError(`o gerador não desenha a fração ${String(marca.fracao)}`)
  }
  const [unica] = questao
  if (unica === undefined) return { resultado: 'branco' }
  const soCheias = questao.every((marca) => marca.fracao >= FRACAO_DA_BOLINHA_CHEIA)
  return soCheias && questao.length === 1 ? { resultado: 'letra', alternativa: unica.alternativa } : { resultado: 'conferencia' }
}

/** O cinza de cada coisa na folha, 0 a 255. */
export const PAPEL = 235
export const TINTA_IMPRESSA = 25
export const GRAFITE = 50
export const CONTORNO = 110
export const MESA = 95
const TRACO_DO_CONTORNO_MM = 0.3

/** Uma bolinha desenhada: a forma da marca e, quando é meia-lua, o lado e o corte. */
interface BolinhaPintada {
  readonly fracao: number
  readonly rasura: boolean
  readonly cosAngulo: number
  readonly senAngulo: number
  /** O corte da meia-lua, em mm, ao longo do ângulo, a partir do centro. */
  readonly corte: number
  readonly espessuraDaRasura: number
}

export interface ModeloDaFolha {
  readonly geometria: GeometriaDaFolha
  readonly modulos: boolean[][]
  readonly semCanto: number | undefined
  readonly pintadas: ReadonlyMap<number, BolinhaPintada>
  /** Os blocos de texto, achatados: x, y, largura e altura de cada um, em mm. */
  readonly textos: Float64Array
}

/** A fração `f` do círculo cortada por uma reta a `s` raios do centro: `(acos(-s) + s·√(1-s²)) / π`. Devolve o `s` de uma fração dada, por bisseção. */
function corteDaFracao(f: number): number {
  let baixo = -1
  let alto = 1
  for (let i = 0; i < 40; i += 1) {
    const s = (baixo + alto) / 2
    const area = (Math.acos(-s) + s * Math.sqrt(1 - s * s)) / Math.PI
    if (area < f) baixo = s
    else alto = s
  }
  return (baixo + alto) / 2
}

/** A espessura do traço de cada perna do X que cobre `fracao` do círculo interno (`4·r·w − w² = fracao·π·r²`, a menor raiz): a rasura diz a fração que cobre, como a meia-lua. */
function espessuraDaRasuraPara(fracao: number, raio: number): number {
  const interno = raio * RAIO_DA_MEDIDA_EM_RAZAO_DO_RAIO
  return interno * (2 - Math.sqrt(4 - Math.PI * fracao))
}

function pintar(marca: MarcaDesenhada, raio: number, sorteador: Sorteador): BolinhaPintada {
  const angulo = sorteador.entre(0, Math.PI * 2)
  return {
    fracao: marca.fracao,
    rasura: marca.forma === 'rasura',
    cosAngulo: Math.cos(angulo),
    senAngulo: Math.sin(angulo),
    corte: corteDaFracao(marca.fracao) * raio * RAIO_DA_MEDIDA_EM_RAZAO_DO_RAIO,
    espessuraDaRasura: espessuraDaRasuraPara(marca.fracao, raio),
  }
}

/** Os blocos de "texto" que a folha impressa tem e o leitor deve ignorar: linhas do cabeçalho, as letras A a D e os números das linhas. [x, y, largura, altura] em mm. */
function blocosDeTexto(geometria: GeometriaDaFolha): Array<[number, number, number, number]> {
  const blocos: Array<[number, number, number, number]> = [
    [22, 26, 95, 1.8],
    [22, 32, 70, 1.8],
    [22, 38, 110, 1.8],
    [22, geometria.instrucaoY + 1, 120, 2],
  ]
  for (const centro of [70, 100, 130, 160]) {
    blocos.push([centro - 1.4, geometria.letrasDeCimaY + 0.5, 2.8, 4.5], [centro - 1.4, geometria.letrasDeBaixoY + 0.5, 2.8, 4.5])
  }
  for (let linha = 1; linha <= geometria.linhas; linha += 1) {
    const bolinha = geometria.bolinhas.find((b) => b.linha === linha) as BolinhaDaFolha
    blocos.push([geometria.numeroX - 2, bolinha.centroY - 1.8, 4, 3.6])
  }
  return blocos
}

/** A matriz de módulos do QR do código: `qrcode-generator`, a mesma peça do PDF (Tech Spec §11). */
function modulosDoQr(codigo: string): boolean[][] {
  const qr = qrcode(0, 'M')
  qr.addData(codigo)
  qr.make()
  const n = qr.getModuleCount()
  return Array.from({ length: n }, (_, linha) => Array.from({ length: n }, (_, coluna) => qr.isDark(linha, coluna)))
}

export function modeloDaFolha(codigo: string, marcas: readonly QuestaoDesenhada[], semCanto: number | undefined, sorteador: Sorteador, semQr = false): ModeloDaFolha {
  const geometria = geometriaDaFolha(marcas.length)
  const pintadas = new Map<number, BolinhaPintada>()
  marcas.forEach((questao, i) => {
    for (const marca of questao) pintadas.set(i * 4 + marca.alternativa, pintar(marca, (geometria.bolinhas[0] as BolinhaDaFolha).raio, sorteador))
  })
  return { geometria, modulos: semQr ? [] : modulosDoQr(codigo), semCanto, pintadas, textos: Float64Array.from(blocosDeTexto(geometria).flat()) }
}

export const dentro = (x: number, y: number, r: RetanguloEmMm): boolean => x >= r.x && x < r.x + r.largura && y >= r.y && y < r.y + r.altura

/** O grafite da rasura em X: dois traços cruzados, de espessura `espessuraDaRasura`, um pouco além do raio. */
function noXDaRasura(pintada: BolinhaPintada, dx: number, dy: number, r: number, raio: number): boolean {
  const a = Math.abs(dx - dy) / Math.SQRT2
  const b = Math.abs(dx + dy) / Math.SQRT2
  return r <= raio * 1.25 && (a < pintada.espessuraDaRasura / 2 || b < pintada.espessuraDaRasura / 2)
}

/** O grafite da marca pintada (cheia, meia-lua ou rasura) no ponto (dx, dy) do centro. */
function grafiteDaMarca(pintada: BolinhaPintada, dx: number, dy: number, r: number, raio: number): boolean {
  if (pintada.rasura) return noXDaRasura(pintada, dx, dy, r, raio)
  if (pintada.fracao >= FRACAO_DA_BOLINHA_CHEIA) return r <= raio * 0.95
  return r <= raio && dx * pintada.cosAngulo + dy * pintada.senAngulo < pintada.corte
}

/** A tinta da bolinha de índice `indice` no ponto (dx, dy) a partir do centro dela: o grafite, o contorno ou nada. */
function cinzaDaBolinha(modelo: ModeloDaFolha, indice: number, dx: number, dy: number, raio: number): number | undefined {
  const r = Math.hypot(dx, dy)
  const pintada = modelo.pintadas.get(indice)
  if (pintada !== undefined && grafiteDaMarca(pintada, dx, dy, r, raio)) return GRAFITE
  return Math.abs(r - raio) <= TRACO_DO_CONTORNO_MM / 2 ? CONTORNO : undefined
}

function cinzaDoQuadro(modelo: ModeloDaFolha, x: number, y: number): number | undefined {
  const { geometria } = modelo
  for (let i = 0; i < 4; i += 1) {
    if (i !== modelo.semCanto && dentro(x, y, geometria.marcasDeCanto[i] as RetanguloEmMm)) return TINTA_IMPRESSA
  }
  if (dentro(x, y, geometria.qr)) {
    const n = modelo.modulos.length
    const linha = Math.floor(((y - geometria.qr.y) / geometria.qr.altura) * n)
    const coluna = Math.floor(((x - geometria.qr.x) / geometria.qr.largura) * n)
    return modelo.modulos[linha]?.[coluna] === true ? TINTA_IMPRESSA : PAPEL
  }
  return undefined
}

/** O ponto cai num bloco de texto? O texto tem vãos entre as "palavras", como o impresso: um bloco liso seria uma marca de canto de outro tamanho. */
function noTexto(blocos: Float64Array, x: number, y: number): boolean {
  if (Math.floor(x * 1.6) % 5 === 0) return false
  for (let i = 0; i < blocos.length; i += 4) {
    const bx = blocos[i] as number
    const by = blocos[i + 1] as number
    if (x >= bx && x < bx + (blocos[i + 2] as number) && y >= by && y < by + (blocos[i + 3] as number)) return true
  }
  return false
}

/** O cinza da bolinha sob o ponto (x, y), se ele cai na linha de alguma questão. */
function cinzaDaGrade(modelo: ModeloDaFolha, x: number, y: number): number | undefined {
  const { geometria } = modelo
  const primeira = geometria.bolinhas[0] as BolinhaDaFolha
  const linha0 = Math.floor((y - (primeira.centroY - 5)) / 10)
  if (linha0 < 0 || linha0 >= geometria.linhas) return undefined
  const coluna = Math.min(3, Math.max(0, Math.round((x - 70) / 30)))
  const centro = geometria.bolinhas[linha0 * 4 + coluna] as BolinhaDaFolha
  return cinzaDaBolinha(modelo, linha0 * 4 + coluna, x - centro.centroX, y - centro.centroY, centro.raio)
}

/** O cinza da folha impressa e preenchida no ponto (x, y) em mm; fora do papel, a mesa. */
export function cinzaDaFolha(modelo: ModeloDaFolha, x: number, y: number): number {
  if (x < 0 || y < 0 || x >= LARGURA_DA_FOLHA_MM || y >= ALTURA_DA_FOLHA_MM) return MESA
  const doQuadro = cinzaDoQuadro(modelo, x, y)
  if (doQuadro !== undefined) return doQuadro
  if (noTexto(modelo.textos, x, y)) return GRAFITE
  return cinzaDaGrade(modelo, x, y) ?? PAPEL
}
