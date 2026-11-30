import type { GeometriaDaFolha } from '@educa/shared'
import jsQR from 'jsqr'
import { decidirQuestao, fracaoEscura, type ResultadoDaQuestao } from './bolinhas'
import { recortarDaFolha, faixaDaLinha } from './cinza-da-folha'
import { LUZ_MINIMA_DA_FOLHA, RAIO_DO_FECHAMENTO_MM, type AvisoDeLeitura } from './constantes'
import { aplicarHomografia, homografiaDeQuatroPontos, type Homografia, type Ponto } from './homografia'
import { luzDoPapel, type ImagemCinza, type ImagemRgba } from './imagem'
import { acharMarcasDeCanto } from './marcas-de-canto'
import { registrarLinhas } from './registro-da-linha'
import { medirTinta } from './tinta'

/**
 * O QR é amostrado em até quatro escalas, na ordem: [px por mm, margem em mm]. O `jsqr` é sensível à escala em que a grade de módulos cai (na folha 199 do
 * conjunto gerado, 8 px por mm com 1,5 mm de margem não lê, e 5, 6, 10 e 12 leem), e a segunda tentativa custa uns milissegundos. O recorte
 * sai endireitado pela homografia, então variar a escala não muda a geometria, só a amostragem.
 */
const AMOSTRAGENS_DO_QR: ReadonlyArray<readonly [number, number]> = [
  [8, 1.5],
  [6, 1.5],
  [10, 1.5],
  [5, 3],
]
const BORDA_BRANCA_DO_QR_PX = 16
/** O recorte que a conferência mostra: 5 px por mm, 800 × 50 para a linha inteira. */
const PX_POR_MM_DO_RECORTE = 5
/** O quadrilátero das marcas de uma folha em pé é mais estreito que alto (182 × 269 mm entre os centros): entre estas razões a orientação é possível. */
const LARGURA_POR_ALTURA_MINIMA = 0.45
const LARGURA_POR_ALTURA_MAXIMA = 0.95

export interface QuestaoLida {
  /** A posição da questão no caderno, de 1. */
  readonly posicao: number
  readonly leitura: ResultadoDaQuestao
  /** A fração escura de cada bolinha, A a D: o que a calibração (19.0) olha. */
  readonly fracoes: readonly number[]
  /** O recorte da linha, só nas questões em conferência: a imagem fica no aparelho. */
  readonly recorte?: ImagemRgba
}

export type ResultadoDaLeitura =
  | { readonly tipo: 'lida'; readonly codigo: string; readonly questoes: readonly QuestaoLida[] }
  | { readonly tipo: 'nao_lida'; readonly aviso: AvisoDeLeitura }

const naoLida = (aviso: AvisoDeLeitura): ResultadoDaLeitura => ({ tipo: 'nao_lida', aviso })

/** Os centros das quatro marcas de canto na folha, em mm: cima à esquerda, cima à direita, baixo à direita e baixo à esquerda. */
function centrosNaFolha(geometria: GeometriaDaFolha): Ponto[] {
  const [cimaEsquerda, cimaDireita, baixoEsquerda, baixoDireita] = geometria.marcasDeCanto
  return [cimaEsquerda, cimaDireita, baixoDireita, baixoEsquerda].map((marca) => ({ x: marca.x + marca.largura / 2, y: marca.y + marca.altura / 2 }))
}

const distancia = (a: Ponto, b: Ponto): number => Math.hypot(a.x - b.x, a.y - b.y)

/** As quatro formas de dizer qual marca da foto é qual, girando o sentido horário: só as que dão uma folha em pé entram. */
function orientacoesPossiveis(horario: readonly Ponto[]): Ponto[][] {
  const saida: Ponto[][] = []
  for (let giro = 0; giro < 4; giro += 1) {
    const [a, b, c, d] = [0, 1, 2, 3].map((i) => horario[(i + giro) % 4] as Ponto) as [Ponto, Ponto, Ponto, Ponto]
    const largura = (distancia(a, b) + distancia(d, c)) / 2
    const altura = (distancia(a, d) + distancia(b, c)) / 2
    const razao = largura / altura
    if (razao >= LARGURA_POR_ALTURA_MINIMA && razao <= LARGURA_POR_ALTURA_MAXIMA) saida.push([a, b, c, d])
  }
  return saida
}

/** O texto do QR, ou `undefined` se o recorte não tem QR. Se o texto é um código desta prova, quem confere é a tela, pela lista de folhas: o leitor não importa o `@educa/shared` (o zod dele pesaria no worker). */
function readCodigo(imagem: ImagemCinza, h: Homografia, geometria: GeometriaDaFolha): string | undefined {
  const { qr } = geometria
  for (const [pxPorMm, margem] of AMOSTRAGENS_DO_QR) {
    const regiao = { x: qr.x - margem, y: qr.y - margem, largura: qr.largura + 2 * margem, altura: qr.altura + 2 * margem }
    const recorte = recortarDaFolha(imagem, h, regiao, pxPorMm, BORDA_BRANCA_DO_QR_PX)
    const lido = jsQR(recorte.pixels, recorte.largura, recorte.altura, { inversionAttempts: 'dontInvert' })
    if (lido !== null && lido.data !== '') return lido.data
  }
  return undefined
}

/** Os pixels por mm da folha na foto, no meio da grade das bolinhas. */
function escalaDaFolha(h: Homografia): number {
  const a = aplicarHomografia(h, 100, 100)
  const b = aplicarHomografia(h, 101, 100)
  const c = aplicarHomografia(h, 100, 101)
  return (Math.hypot(b.x - a.x, b.y - a.y) + Math.hypot(c.x - a.x, c.y - a.y)) / 2
}

/**
 * A leitura de cada questão. A linha sem registro (nenhum contorno achado onde o campo da folha diz) vai à conferência, e a folha com menos da metade das linhas
 * registradas vai **inteira** à conferência, as registradas também (Tech Spec §5.4): o registro que não chegou não prova onde estão as bolinhas.
 */
function readQuestoes(imagem: ImagemCinza, tintaBruta: Uint8Array, h: Homografia, geometria: GeometriaDaFolha): QuestaoLida[] {
  const fechamento = Math.max(1, Math.round(RAIO_DO_FECHAMENTO_MM * escalaDaFolha(h)))
  const deslocamentos = registrarLinhas(imagem, h, geometria)
  const registradas = deslocamentos.filter((d) => d !== undefined).length
  const semRegistro = registradas * 2 < geometria.linhas
  const questoes: QuestaoLida[] = []
  for (let posicao = 1; posicao <= geometria.linhas; posicao += 1) {
    const deslocamento = deslocamentos[posicao - 1]
    const fracoes = geometria.bolinhas
      .filter((bolinha) => bolinha.linha === posicao)
      .sort((a, b) => a.alternativa - b.alternativa)
      .map((bolinha, i) => fracaoEscura(tintaBruta, imagem.largura, imagem.altura, h, bolinha, deslocamento?.[i], fechamento))
    const leitura: ResultadoDaQuestao = semRegistro || deslocamento === undefined ? { resultado: 'conferencia' } : decidirQuestao(fracoes)
    const recorte = leitura.resultado === 'conferencia' ? { recorte: recortarDaFolha(imagem, h, faixaDaLinha(geometria, posicao), PX_POR_MM_DO_RECORTE) } : {}
    questoes.push({ posicao, leitura, fracoes, ...recorte })
  }
  return questoes
}

/**
 * Lê uma folha, de geometria `geometria` (a de `geometriaDaFolha(linhas)`, a mesma do PDF), (prova-no-papel, 14.0; Tech Spec §5, passo 4), sem IA: limiar local, os quatro quadrados, homografia, o
 * QR no recorte e, por bolinha, a fração escura do círculo interno. Foto escura é "Mais luz"; sem as quatro marcas, ou sem QR que se leia
 * em nenhuma orientação, é "A folha inteira na foto". Nada aqui chama rede nem guarda a imagem.
 */
export function readFolha(imagem: ImagemCinza, geometria: GeometriaDaFolha): ResultadoDaLeitura {
  if (luzDoPapel(imagem) < LUZ_MINIMA_DA_FOLHA) return naoLida('mais_luz')
  const tinta = medirTinta(imagem)
  const marcas = acharMarcasDeCanto(tinta, imagem.largura, imagem.altura)
  if (marcas === undefined) return naoLida('folha_inteira')
  for (const quatro of orientacoesPossiveis(marcas)) {
    const h = homografiaDeQuatroPontos(centrosNaFolha(geometria), quatro)
    const codigo = h === undefined ? undefined : readCodigo(imagem, h, geometria)
    if (h === undefined || codigo === undefined) continue
    return { tipo: 'lida', codigo, questoes: readQuestoes(imagem, tinta, h, geometria) }
  }
  return naoLida('folha_inteira')
}
