/** Um sorteador de semente fixa (mulberry32): a mesma semente dá a mesma sequência no Node, no navegador e na esteira. */
export interface Sorteador {
  /** Um número em [0, 1). */
  proximo(): number
  /** Um número em [minimo, maximo). */
  entre(minimo: number, maximo: number): number
  /** Um inteiro em [minimo, maximo]. */
  inteiroEntre(minimo: number, maximo: number): number
  /** Aproximadamente normal, de média 0 e desvio 1 (a soma de quatro uniformes, reescalada). */
  normal(): number
}

export function createSorteador(semente: number): Sorteador {
  let estado = semente >>> 0
  const proximo = (): number => {
    estado = (estado + 0x6d2b79f5) >>> 0
    let t = estado
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  return {
    proximo,
    entre: (minimo, maximo) => minimo + proximo() * (maximo - minimo),
    inteiroEntre: (minimo, maximo) => minimo + Math.floor(proximo() * (maximo - minimo + 1)),
    normal: () => (proximo() + proximo() + proximo() + proximo() - 2) * Math.sqrt(3),
  }
}
