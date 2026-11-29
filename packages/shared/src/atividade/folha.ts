import { MAXIMO_DE_QUESTOES_POR_ATIVIDADE } from '../assistente/conversa.js'
import { ALTERNATIVAS_POR_QUESTAO } from '../assistente/conteudo.js'

/**
 * A geometria da folha de respostas (prova-no-papel, 2.0; Tech Spec §5, passos 3 e 4): **uma só**, a do PDF e a do leitor. O PDF desenha nestas posições, e o leitor, depois de achar as quatro marcas de canto e
 * endireitar a foto por elas, olha as mesmas posições. Tudo em milímetros, a partir do canto de cima à esquerda de uma A4 em pé.
 *
 * De cima para baixo: as marcas de canto (quadrados cheios de 8 mm), o cabeçalho (nome, turma e prova à esquerda; o QR de 25 mm à direita), as letras A a D, uma linha por questão com o número do caderno e as
 * quatro bolinhas, as letras de novo embaixo e a instrução "preencha completamente a bolinha". Até 20 linhas, o teto da atividade.
 */
export const LARGURA_DA_FOLHA_MM = 210
export const ALTURA_DA_FOLHA_MM = 297
/** O lado de cada marca de canto: um quadrado cheio. */
export const MARCA_DE_CANTO_MM = 8
/** Da borda do papel à marca: o que as impressoras comuns imprimem sem cortar. */
export const MARGEM_DA_MARCA_MM = 10
/** O lado do QR com o código opaco: 25 mm, o que o `jsqr` lê a 1280 px. */
export const QR_DA_FOLHA_MM = 25
export const DIAMETRO_DA_BOLINHA_MM = 5
/** De uma linha de questão à seguinte. */
export const ESPACO_ENTRE_LINHAS_MM = 10
export const MAXIMO_DE_LINHAS_DA_FOLHA = MAXIMO_DE_QUESTOES_POR_ATIVIDADE

/** Onde a grade começa: abaixo do cabeçalho (do QR) e da linha de letras de cima. */
const GRADE_COMECA_EM_MM = 57
/** A linha de letras de cima, o pedaço entre o cabeçalho e a primeira questão. */
const LETRAS_DE_CIMA_EM_MM = 50
const ALTURA_DAS_LETRAS_MM = 6
const FOLGA_ENTRE_GRADE_E_LETRAS_MM = 1
const ALTURA_DA_INSTRUCAO_MM = 6
const FOLGA_ANTES_DA_INSTRUCAO_MM = 2
/** Até onde o conteúdo desce: a marca de baixo começa em 279, e sobram 3 mm. */
const LIMITE_DE_BAIXO_MM = ALTURA_DA_FOLHA_MM - MARGEM_DA_MARCA_MM - MARCA_DE_CANTO_MM - 3
/** O centro de cada coluna de alternativa (A a D), em mm da esquerda. */
const CENTROS_DAS_ALTERNATIVAS_MM = [70, 100, 130, 160] as const
const COLUNA_DO_NUMERO_MM = 28

export interface RetanguloEmMm {
  readonly x: number
  readonly y: number
  readonly largura: number
  readonly altura: number
}

export interface BolinhaDaFolha {
  /** A linha, de 1: a posição da questão no caderno. */
  readonly linha: number
  /** 0 a 3: A a D. */
  readonly alternativa: number
  readonly centroX: number
  readonly centroY: number
  readonly raio: number
}

export interface GeometriaDaFolha {
  readonly linhas: number
  /** Cima à esquerda, cima à direita, baixo à esquerda e baixo à direita. */
  readonly marcasDeCanto: readonly [RetanguloEmMm, RetanguloEmMm, RetanguloEmMm, RetanguloEmMm]
  readonly qr: RetanguloEmMm
  readonly cabecalho: RetanguloEmMm
  /** A linha de y das letras A a D, em cima e embaixo. */
  readonly letrasDeCimaY: number
  readonly letrasDeBaixoY: number
  readonly instrucaoY: number
  readonly numeroX: number
  readonly bolinhas: readonly BolinhaDaFolha[]
  /** Onde o último item termina: tem de caber acima das marcas de baixo. */
  readonly fimEm: number
}

/** Até onde a folha de `linhas` questões desce, em mm do topo. */
export function fimDaFolhaEmMm(linhas: number): number {
  return GRADE_COMECA_EM_MM + linhas * ESPACO_ENTRE_LINHAS_MM + FOLGA_ENTRE_GRADE_E_LETRAS_MM + ALTURA_DAS_LETRAS_MM + FOLGA_ANTES_DA_INSTRUCAO_MM + ALTURA_DA_INSTRUCAO_MM
}

/** Cabe em uma A4, com as marcas de baixo livres e a margem? De 1 a 20 linhas: 21 não cabe. */
export function cabeNaFolha(linhas: number): boolean {
  return Number.isInteger(linhas) && linhas >= 1 && fimDaFolhaEmMm(linhas) <= LIMITE_DE_BAIXO_MM
}

/** A geometria da folha de `linhas` questões; recusa o que não cabe. */
export function geometriaDaFolha(linhas: number): GeometriaDaFolha {
  if (!cabeNaFolha(linhas)) throw new RangeError(`a folha não comporta ${String(linhas)} linhas`)
  const perto = MARGEM_DA_MARCA_MM
  const longe = (eixo: number) => eixo - MARGEM_DA_MARCA_MM - MARCA_DE_CANTO_MM
  const marca = (x: number, y: number): RetanguloEmMm => ({ x, y, largura: MARCA_DE_CANTO_MM, altura: MARCA_DE_CANTO_MM })
  const bolinhas: BolinhaDaFolha[] = []
  for (let linha = 1; linha <= linhas; linha += 1) {
    const centroY = GRADE_COMECA_EM_MM + (linha - 0.5) * ESPACO_ENTRE_LINHAS_MM
    for (let alternativa = 0; alternativa < ALTERNATIVAS_POR_QUESTAO; alternativa += 1) {
      bolinhas.push({ linha, alternativa, centroX: CENTROS_DAS_ALTERNATIVAS_MM[alternativa] as number, centroY, raio: DIAMETRO_DA_BOLINHA_MM / 2 })
    }
  }
  const qrX = LARGURA_DA_FOLHA_MM - MARGEM_DA_MARCA_MM - MARCA_DE_CANTO_MM - 2 - QR_DA_FOLHA_MM
  return {
    linhas,
    marcasDeCanto: [marca(perto, perto), marca(longe(LARGURA_DA_FOLHA_MM), perto), marca(perto, longe(ALTURA_DA_FOLHA_MM)), marca(longe(LARGURA_DA_FOLHA_MM), longe(ALTURA_DA_FOLHA_MM))],
    qr: { x: qrX, y: 22, largura: QR_DA_FOLHA_MM, altura: QR_DA_FOLHA_MM },
    cabecalho: { x: perto + MARCA_DE_CANTO_MM + 2, y: 22, largura: qrX - (perto + MARCA_DE_CANTO_MM + 2) - 2, altura: QR_DA_FOLHA_MM },
    letrasDeCimaY: LETRAS_DE_CIMA_EM_MM,
    letrasDeBaixoY: GRADE_COMECA_EM_MM + linhas * ESPACO_ENTRE_LINHAS_MM + FOLGA_ENTRE_GRADE_E_LETRAS_MM,
    instrucaoY: GRADE_COMECA_EM_MM + linhas * ESPACO_ENTRE_LINHAS_MM + FOLGA_ENTRE_GRADE_E_LETRAS_MM + ALTURA_DAS_LETRAS_MM + FOLGA_ANTES_DA_INSTRUCAO_MM,
    numeroX: COLUNA_DO_NUMERO_MM,
    bolinhas,
    fimEm: fimDaFolhaEmMm(linhas),
  }
}
