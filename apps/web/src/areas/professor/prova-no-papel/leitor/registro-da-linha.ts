import type { GeometriaDaFolha } from '@educa/shared'
import {
  CONTRASTE_MINIMO_DO_CONTORNO,
  FAIXA_AO_LADO_DO_CONTORNO_MM,
  JANELA_DO_REGISTRO_MM,
  PASSO_DA_BUSCA_DO_REGISTRO_MM,
  SIGMA_DO_CAMPO_MM,
  TOLERANCIA_DO_AFIM_MM,
  TOLERANCIA_DO_CAMPO_MM,
} from './constantes'
import { aplicarHomografia, type Homografia, type Ponto } from './homografia'
import { amostraBilinear, type ImagemCinza } from './imagem'

/**
 * O registro local da linha (prova-no-papel, 19.0; Tech Spec §5.4, "Nas fotos reais"). A homografia das quatro marcas põe as bolinhas a 1,4 a 3 mm do
 * lugar nas fotos reais (papel que não é plano, lente, impressão), e o círculo de medida tem 1,5 mm de raio: desalinhado, pega meia bolinha do vizinho ou o
 * contorno impresso. Aqui cada bolinha procura o **contorno impresso** dela (o anel de 0,3 mm, mais escuro que o papel dos dois lados) numa janela de
 * `JANELA_DO_REGISTRO_MM` em torno de onde a homografia a põe; os contornos achados votam num campo de deslocamento liso (papel que se curva: duas retas, uma por eixo),
 * e o campo que mais votos tem vale para a folha. A bolinha cheia esconde o contorno dela e usa o deslocamento das outras da linha; a linha em que nenhuma bolinha
 * tem o contorno onde o campo diz não está registrada, e quem a lê leva a linha inteira à conferência. Tudo em mm da folha, e por isso o resultado acompanha
 * a resolução em que a foto foi aberta.
 */

const AMOSTRAS_DO_ANEL = 24
const COSSENOS = Array.from({ length: AMOSTRAS_DO_ANEL }, (_, i) => Math.cos((2 * Math.PI * i) / AMOSTRAS_DO_ANEL))
const SENOS = Array.from({ length: AMOSTRAS_DO_ANEL }, (_, i) => Math.sin((2 * Math.PI * i) / AMOSTRAS_DO_ANEL))
/** O centro da folha de onde os declives do campo contam, em mm: o meio da grade das bolinhas. */
const CENTRO_DO_CAMPO = { x: 115, y: 107 }

/** Uma bolinha como a foto a vê: onde a homografia a põe, o raio e a folga das faixas, em pixels, e a escala em pixels por mm. */
interface BolinhaNaFoto {
  readonly linha: number
  readonly alternativa: number
  /** A posição na folha, em mm. */
  readonly u: number
  readonly v: number
  readonly centro: Ponto
  readonly raio: number
  readonly folga: number
  readonly escala: number
}

/** Os pixels por mm da folha na foto, perto de (x, y): a média dos dois eixos. */
function escalaEmPxPorMm(h: Homografia, x: number, y: number): number {
  const origem = aplicarHomografia(h, x, y)
  const emX = aplicarHomografia(h, x + 1, y)
  const emY = aplicarHomografia(h, x, y + 1)
  return (Math.hypot(emX.x - origem.x, emX.y - origem.y) + Math.hypot(emY.x - origem.x, emY.y - origem.y)) / 2
}

/** O cinza médio do anel de raio `raio` em volta de (cx, cy). */
function cinzaDoAnel(imagem: ImagemCinza, cx: number, cy: number, raio: number): number {
  let soma = 0
  for (let i = 0; i < AMOSTRAS_DO_ANEL; i += 1) soma += amostraBilinear(imagem, cx + raio * (COSSENOS[i] as number), cy + raio * (SENOS[i] as number))
  return soma / AMOSTRAS_DO_ANEL
}

/**
 * O quanto o anel do contorno é mais escuro que **as duas** faixas, a de dentro e a de fora, em razão da mais escura das duas (0 a 1): o contorno impresso tem
 * papel dos dois lados, e a borda de uma mancha de caneta (a bolinha cheia) tem o miolo escuro de um lado e fica em zero.
 */
function contrasteDoContorno(imagem: ImagemCinza, bolinha: BolinhaNaFoto, dx: number, dy: number): number {
  const cx = bolinha.centro.x + dx
  const cy = bolinha.centro.y + dy
  const anel = cinzaDoAnel(imagem, cx, cy, bolinha.raio)
  const referencia = Math.min(cinzaDoAnel(imagem, cx, cy, bolinha.raio - bolinha.folga), cinzaDoAnel(imagem, cx, cy, bolinha.raio + bolinha.folga))
  return referencia > 0 ? Math.max(0, (referencia - anel) / referencia) : 0
}

/** O contorno de uma bolinha como achado: onde está, em mm da folha, em relação a onde a homografia a põe. */
interface Achado {
  readonly bolinha: BolinhaNaFoto
  readonly x: number
  readonly y: number
  readonly contraste: number
}

/** O melhor deslocamento do contorno da bolinha na janela de `JANELA_DO_REGISTRO_MM`, ou `undefined` se o contraste não chega ao mínimo. */
function procurarOContorno(imagem: ImagemCinza, bolinha: BolinhaNaFoto): Achado | undefined {
  const passos = Math.round(JANELA_DO_REGISTRO_MM / PASSO_DA_BUSCA_DO_REGISTRO_MM)
  let melhor: Achado | undefined
  for (let iy = -passos; iy <= passos; iy += 1) {
    for (let ix = -passos; ix <= passos; ix += 1) {
      const x = ix * PASSO_DA_BUSCA_DO_REGISTRO_MM
      const y = iy * PASSO_DA_BUSCA_DO_REGISTRO_MM
      if (x * x + y * y > JANELA_DO_REGISTRO_MM * JANELA_DO_REGISTRO_MM) continue
      const contraste = contrasteDoContorno(imagem, bolinha, x * bolinha.escala, y * bolinha.escala)
      if (contraste >= CONTRASTE_MINIMO_DO_CONTORNO && (melhor === undefined || contraste > melhor.contraste)) melhor = { bolinha, x, y, contraste }
    }
  }
  return melhor
}

/**
 * O campo de deslocamento da folha, em mm: `[x fixo, declive de x em u, declive de x em v, y fixo, declive de y em u, declive de y em v]`.
 */
type CampoDeDeslocamento = readonly [number, number, number, number, number, number]

const deslocamentoDoCampo = (campo: CampoDeDeslocamento, u: number, v: number): Ponto => ({
  x: campo[0] + campo[1] * (u - CENTRO_DO_CAMPO.x) + campo[2] * (v - CENTRO_DO_CAMPO.y),
  y: campo[3] + campo[4] * (u - CENTRO_DO_CAMPO.x) + campo[5] * (v - CENTRO_DO_CAMPO.y),
})

/** O quanto o contorno achado está longe de onde o campo o põe, em mm. */
const resto = (campo: CampoDeDeslocamento, achado: Achado): number => {
  const d = deslocamentoDoCampo(campo, achado.bolinha.u, achado.bolinha.v)
  return Math.hypot(achado.x - d.x, achado.y - d.y)
}

type Linha3 = readonly [number, number, number]
type Matriz3 = readonly [Linha3, Linha3, Linha3]

const det3 = ([[a, b, c], [d, e, f], [g, h, i]]: Matriz3): number => a * (e * i - f * h) - b * (d * i - f * g) + c * (d * h - e * g)

/** A linha `l` com o elemento `k` trocado por `v`. */
const trocar = (l: Linha3, k: number, v: number): Linha3 => [k === 0 ? v : l[0], k === 1 ? v : l[1], k === 2 ? v : l[2]]

/** Resolve o sistema 3 × 3 `m · x = b` pela regra de Cramer; `undefined` se os três pontos são colineares. */
function resolver3(m: Matriz3, b: Linha3): Linha3 | undefined {
  const d = det3(m)
  if (Math.abs(d) < 1e-6) return undefined
  const coluna = (k: number): number => det3([trocar(m[0], k, b[0]), trocar(m[1], k, b[1]), trocar(m[2], k, b[2])]) / d
  return [coluna(0), coluna(1), coluna(2)]
}

/** A linha da equação de um achado: `[1, u, v]` em relação ao centro do campo. */
const equacaoDoAchado = (achado: Achado): Linha3 => [1, achado.bolinha.u - CENTRO_DO_CAMPO.x, achado.bolinha.v - CENTRO_DO_CAMPO.y]

/** O campo que passa pelos três achados, ou `undefined` se eles estão em linha reta na folha. */
function campoDeTres(a: Achado, b: Achado, c: Achado): CampoDeDeslocamento | undefined {
  const matriz: Matriz3 = [equacaoDoAchado(a), equacaoDoAchado(b), equacaoDoAchado(c)]
  const x = resolver3(matriz, [a.x, b.x, c.x])
  const y = resolver3(matriz, [a.y, b.y, c.y])
  return x === undefined || y === undefined ? undefined : [x[0], x[1], x[2], y[0], y[1], y[2]]
}

/** O campo de mínimos quadrados (equações normais, 3 × 3 por eixo) de todos os achados. */
function campoDeMinimosQuadrados(achados: readonly Achado[]): CampoDeDeslocamento | undefined {
  const normal: number[][] = [
    [0, 0, 0],
    [0, 0, 0],
    [0, 0, 0],
  ]
  const direitaX = [0, 0, 0]
  const direitaY = [0, 0, 0]
  for (const achado of achados) {
    const linha = equacaoDoAchado(achado)
    for (let i = 0; i < 3; i += 1) {
      for (let j = 0; j < 3; j += 1) (normal[i] as number[])[j] = ((normal[i] as number[])[j] as number) + linha[i as 0 | 1 | 2] * linha[j as 0 | 1 | 2]
      direitaX[i] = (direitaX[i] as number) + linha[i as 0 | 1 | 2] * achado.x
      direitaY[i] = (direitaY[i] as number) + linha[i as 0 | 1 | 2] * achado.y
    }
  }
  const comoLinha = (l: readonly number[] | undefined): Linha3 => [l?.[0] ?? 0, l?.[1] ?? 0, l?.[2] ?? 0]
  const matriz: Matriz3 = [comoLinha(normal[0]), comoLinha(normal[1]), comoLinha(normal[2])]
  const x = resolver3(matriz, comoLinha(direitaX))
  const y = resolver3(matriz, comoLinha(direitaY))
  return x === undefined || y === undefined ? undefined : [x[0], x[1], x[2], y[0], y[1], y[2]]
}

/** Os achados que o campo acompanha, a menos de `TOLERANCIA_DO_AFIM_MM`, e a soma dos restos deles. */
function quemSegue(campo: CampoDeDeslocamento, achados: readonly Achado[]): { seguem: Achado[]; soma: number } {
  const seguem = achados.filter((achado) => resto(campo, achado) <= TOLERANCIA_DO_AFIM_MM)
  return { seguem, soma: seguem.reduce((s, achado) => s + resto(campo, achado), 0) }
}

/** O campo de cada trio de achados (são poucas dezenas, sem sorteio: o resultado é o mesmo a cada leitura) que mais achados acompanham; no empate, o de menor resto. */
function melhorDosTrios(achados: readonly Achado[]): Achado[] {
  let seguemDoMelhor: Achado[] = []
  let restoDoMelhor = Infinity
  for (let i = 0; i < achados.length; i += 1) {
    for (let j = i + 1; j < achados.length; j += 1) {
      for (let k = j + 1; k < achados.length; k += 1) {
        const campo = campoDeTres(achados[i] as Achado, achados[j] as Achado, achados[k] as Achado)
        if (campo === undefined) continue
        const { seguem, soma } = quemSegue(campo, achados)
        if (seguem.length > seguemDoMelhor.length || (seguem.length === seguemDoMelhor.length && soma < restoDoMelhor)) {
          seguemDoMelhor = seguem
          restoDoMelhor = soma
        }
      }
    }
  }
  return seguemDoMelhor
}

/**
 * O campo que mais contornos achados acompanham, a menos de `TOLERANCIA_DO_AFIM_MM`: tenta o campo de cada trio de achados e reajusta, por mínimos quadrados, com os que o
 * seguem. Só vale com os que o seguem em ao menos `minimo` bolinhas.
 */
function campoQueMaisAchadosAcompanham(achados: readonly Achado[], minimo: number): { campo: CampoDeDeslocamento; seguem: Achado[] } | undefined {
  let seguemDoMelhor = melhorDosTrios(achados)
  if (seguemDoMelhor.length < minimo) return undefined
  let campo = campoDeMinimosQuadrados(seguemDoMelhor)
  for (let volta = 0; volta < 2 && campo !== undefined; volta += 1) {
    const { seguem } = quemSegue(campo, achados)
    const refeito = seguem.length >= minimo ? campoDeMinimosQuadrados(seguem) : undefined
    if (refeito === undefined) break
    campo = refeito
    seguemDoMelhor = seguem
  }
  return campo === undefined ? undefined : { campo, seguem: seguemDoMelhor }
}

/** Quantos contornos, ao menos, têm de concordar para o campo valer: abaixo disso o consenso é de ruído. */
const ACHADOS_MINIMOS_DO_CAMPO = 6
/** Quanto pesa, na previsão de um ponto, o contorno achado em outro: a razão de uma gaussiana pela distância na folha, em mm. Um peso de reserva puxa para o campo liso quando não há vizinho. */
const PESO_DE_RESERVA = 0.3

/** O deslocamento do campo liso em (u, v), em mm: o campo de consenso mais o resto médio, ponderado pela distância, dos contornos de `base` (sem o da bolinha `fora`). */
function previsao(campo: CampoDeDeslocamento, base: readonly Achado[], u: number, v: number, fora: BolinhaNaFoto | undefined): Ponto {
  const liso = deslocamentoDoCampo(campo, u, v)
  let peso = PESO_DE_RESERVA
  let somaX = 0
  let somaY = 0
  for (const achado of base) {
    if (achado.bolinha === fora) continue
    const d2 = (achado.bolinha.u - u) ** 2 + (achado.bolinha.v - v) ** 2
    const w = Math.exp(-d2 / (2 * SIGMA_DO_CAMPO_MM * SIGMA_DO_CAMPO_MM))
    const d = deslocamentoDoCampo(campo, achado.bolinha.u, achado.bolinha.v)
    peso += w
    somaX += w * (achado.x - d.x)
    somaY += w * (achado.y - d.y)
  }
  return { x: liso.x + somaX / peso, y: liso.y + somaY / peso }
}

/**
 * O deslocamento (em pixels da foto, a somar ao ponto da homografia) de cada bolinha, por linha e alternativa, ou `undefined` para a linha sem registro.
 * O campo de consenso (a reta por eixo que mais contornos acompanham) é a base; o papel que se curva sai dela em até 1,5 mm nas últimas linhas, e por isso cada
 * ponto soma o resto dos contornos vizinhos. O contorno só vale se concorda, a menos de `TOLERANCIA_DO_CAMPO_MM`, com o que os **outros** preveem para o lugar dele, e a
 * bolinha usa sempre a previsão dos outros, nunca o contorno dela (a meia-lua e a mancha puxariam o círculo para longe da tinta). A linha em que nenhuma bolinha
 * concorda não tem registro, e a folha sem campo (menos de `ACHADOS_MINIMOS_DO_CAMPO` contornos que concordem) volta com todas as linhas `undefined`.
 */
export function registrarLinhas(imagem: ImagemCinza, h: Homografia, geometria: GeometriaDaFolha): Array<Ponto[] | undefined> {
  const bolinhas: BolinhaNaFoto[] = geometria.bolinhas.map((b) => {
    const escala = escalaEmPxPorMm(h, b.centroX, b.centroY)
    return {
      linha: b.linha,
      alternativa: b.alternativa,
      u: b.centroX,
      v: b.centroY,
      centro: aplicarHomografia(h, b.centroX, b.centroY),
      raio: b.raio * escala,
      folga: FAIXA_AO_LADO_DO_CONTORNO_MM * escala,
      escala,
    }
  })
  const achados = bolinhas.flatMap((bolinha) => {
    const achado = procurarOContorno(imagem, bolinha)
    return achado === undefined ? [] : [achado]
  })
  const consenso = campoQueMaisAchadosAcompanham(achados, ACHADOS_MINIMOS_DO_CAMPO)
  const porLinha = Array.from({ length: geometria.linhas }, (_, i) => bolinhas.filter((b) => b.linha === i + 1).sort((a, b) => a.alternativa - b.alternativa))
  if (consenso === undefined) return porLinha.map(() => undefined)
  const { campo, seguem } = consenso
  const concordam = seguem.filter((achado) => {
    const previsto = previsao(campo, seguem, achado.bolinha.u, achado.bolinha.v, achado.bolinha)
    return Math.hypot(achado.x - previsto.x, achado.y - previsto.y) <= TOLERANCIA_DO_CAMPO_MM
  })
  if (concordam.length < ACHADOS_MINIMOS_DO_CAMPO) return porLinha.map(() => undefined)
  return porLinha.map((linha) => {
    if (!concordam.some((achado) => achado.bolinha.linha === (linha[0] as BolinhaNaFoto).linha)) return undefined
    return linha.map((bolinha) => {
      const d = previsao(campo, concordam, bolinha.u, bolinha.v, bolinha)
      return { x: d.x * bolinha.escala, y: d.y * bolinha.escala }
    })
  })
}
