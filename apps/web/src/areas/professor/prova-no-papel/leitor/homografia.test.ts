import { describe, expect, it } from 'vitest'
import { aplicarHomografia, homografiaDeQuatroPontos, type Ponto } from './homografia'

const quadrado: Ponto[] = [
  { x: 0, y: 0 },
  { x: 10, y: 0 },
  { x: 10, y: 10 },
  { x: 0, y: 10 },
]

describe('homografia de quatro pontos', () => {
  it('leva cada ponto de origem ao seu destino, e o centro ao ponto que a perspectiva pede', () => {
    // Um trapézio: o lado de cima é mais estreito. O centro do quadrado cai onde as diagonais do trapézio se cruzam, em (5; 3,75): um mapa
    // afim o levaria ao centro do trapézio, (5; 5).
    const trapezio: Ponto[] = [
      { x: 2, y: 0 },
      { x: 8, y: 0 },
      { x: 10, y: 10 },
      { x: 0, y: 10 },
    ]
    const h = homografiaDeQuatroPontos(quadrado, trapezio)
    expect(h).toBeDefined()
    if (h === undefined) return
    quadrado.forEach((origem, i) => {
      const p = aplicarHomografia(h, origem.x, origem.y)
      expect(p.x).toBeCloseTo((trapezio[i] as Ponto).x, 6)
      expect(p.y).toBeCloseTo((trapezio[i] as Ponto).y, 6)
    })
    const centro = aplicarHomografia(h, 5, 5)
    expect(centro.x).toBeCloseTo(5, 6)
    expect(centro.y).toBeCloseTo(3.75, 6)
  })

  it('a identidade deixa o ponto onde está', () => {
    const h = homografiaDeQuatroPontos(quadrado, quadrado)
    if (h === undefined) throw new Error('sem homografia')
    const p = aplicarHomografia(h, 3, 7)
    expect(p.x).toBeCloseTo(3, 9)
    expect(p.y).toBeCloseTo(7, 9)
  })

  it('três pontos alinhados não formam homografia: devolve undefined, e não números sem sentido', () => {
    const alinhados: Ponto[] = [
      { x: 0, y: 0 },
      { x: 5, y: 5 },
      { x: 10, y: 10 },
      { x: 0, y: 10 },
    ]
    expect(homografiaDeQuatroPontos(alinhados, quadrado)).toBeUndefined()
  })
})
