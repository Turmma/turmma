export interface Ponto {
  readonly x: number
  readonly y: number
}

/** Os oito primeiros coeficientes da matriz 3×3; o nono é 1. Leva o ponto da folha, em mm, ao pixel da foto. */
export type Homografia = readonly [number, number, number, number, number, number, number, number]

/** Resolve o sistema `matriz · incognitas = termos` por eliminação de Gauss com pivô parcial; `undefined` se for singular. */
function resolver(matriz: number[][], termos: number[]): number[] | undefined {
  const n = termos.length
  const m = matriz.map((linha, i) => [...linha, termos[i] as number])
  for (let coluna = 0; coluna < n; coluna += 1) {
    let pivo = coluna
    for (let linha = coluna + 1; linha < n; linha += 1) {
      if (Math.abs((m[linha] as number[])[coluna] as number) > Math.abs((m[pivo] as number[])[coluna] as number)) pivo = linha
    }
    if (Math.abs((m[pivo] as number[])[coluna] as number) < 1e-12) return undefined
    ;[m[coluna], m[pivo]] = [m[pivo] as number[], m[coluna] as number[]]
    const linhaDoPivo = m[coluna] as number[]
    for (let linha = 0; linha < n; linha += 1) {
      if (linha === coluna) continue
      const alvo = m[linha] as number[]
      const fator = (alvo[coluna] as number) / (linhaDoPivo[coluna] as number)
      for (let k = coluna; k <= n; k += 1) alvo[k] = (alvo[k] as number) - fator * (linhaDoPivo[k] as number)
    }
  }
  return m.map((linha, i) => (linha[n] as number) / (linha[i] as number))
}

/** A homografia que leva cada ponto de `origem` ao seu par em `destino` (quatro pontos, sem três alinhados). */
export function homografiaDeQuatroPontos(origem: readonly Ponto[], destino: readonly Ponto[]): Homografia | undefined {
  const matriz: number[][] = []
  const termos: number[] = []
  for (let i = 0; i < 4; i += 1) {
    const { x: u, y: v } = origem[i] as Ponto
    const { x, y } = destino[i] as Ponto
    matriz.push([u, v, 1, 0, 0, 0, -u * x, -v * x])
    termos.push(x)
    matriz.push([0, 0, 0, u, v, 1, -u * y, -v * y])
    termos.push(y)
  }
  const h = resolver(matriz, termos)
  return h === undefined ? undefined : (h as unknown as Homografia)
}

/** O ponto da folha (mm) na foto (pixels). */
export function aplicarHomografia(h: Homografia, x: number, y: number): Ponto {
  const w = h[6] * x + h[7] * y + 1
  return { x: (h[0] * x + h[1] * y + h[2]) / w, y: (h[3] * x + h[4] * y + h[5]) / w }
}
