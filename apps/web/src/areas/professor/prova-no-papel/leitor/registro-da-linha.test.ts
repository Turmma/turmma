import { geometriaDaFolha, type GeometriaDaFolha } from '@educa/shared'
import { describe, expect, it } from 'vitest'
import type { Homografia } from './homografia'
import type { ImagemCinza } from './imagem'
import { registrarLinhas } from './registro-da-linha'

// O registro local sobre uma folha desenhada à mão, a 10 px por mm: só o contorno impresso de cada bolinha (o anel de 0,3 mm) sobre o papel, sem marca nenhuma.
// A homografia põe a bolinha onde a folha diz; cada caso desenha o contorno **deslocado** dali, e o registro tem de devolver esse deslocamento, em pixels.

const PX_POR_MM = 10
const LARGURA = 2500
const ALTURA = 3300
const ORIGEM = { x: 150, y: 120 }
const HOMOGRAFIA: Homografia = [PX_POR_MM, 0, ORIGEM.x, 0, PX_POR_MM, ORIGEM.y, 0, 0]
const LINHAS = 12
const GEOMETRIA: GeometriaDaFolha = geometriaDaFolha(LINHAS)
const DUAS_LINHAS: GeometriaDaFolha = geometriaDaFolha(2)

type Bolinha = GeometriaDaFolha['bolinhas'][number]
type Desloca = (bolinha: Bolinha) => { x: number; y: number } | undefined

/** O papel (240) com o anel de 0,3 mm (cinza 70) de cada bolinha no lugar da homografia mais o que `desloca` disser, em mm; `undefined`, sem anel. */
function folhaComContornos(desloca: Desloca, fundo = 240, geometria: GeometriaDaFolha = GEOMETRIA): ImagemCinza {
  const pixels = new Uint8ClampedArray(LARGURA * ALTURA).fill(fundo)
  for (const bolinha of geometria.bolinhas) {
    const d = desloca(bolinha)
    if (d === undefined) continue
    const cx = ORIGEM.x + (bolinha.centroX + d.x) * PX_POR_MM
    const cy = ORIGEM.y + (bolinha.centroY + d.y) * PX_POR_MM
    const raio = bolinha.raio * PX_POR_MM
    for (let y = Math.floor(cy - raio - 3); y <= Math.ceil(cy + raio + 3); y += 1) {
      for (let x = Math.floor(cx - raio - 3); x <= Math.ceil(cx + raio + 3); x += 1) {
        if (Math.abs(Math.hypot(x + 0.5 - cx, y + 0.5 - cy) - raio) <= 1.5) pixels[y * LARGURA + x] = 70
      }
    }
  }
  return { largura: LARGURA, altura: ALTURA, pixels }
}

const igual = (x: number, y: number): Desloca => () => ({ x, y })

describe('o registro local da linha (prova-no-papel, 19.0; Tech Spec §5.4, "Nas fotos reais")', () => {
  it('o contorno onde a homografia diz: toda linha registrada, sem deslocamento', () => {
    const registro = registrarLinhas(folhaComContornos(igual(0, 0)), HOMOGRAFIA, GEOMETRIA)
    expect(registro).toHaveLength(LINHAS)
    for (const linha of registro) {
      expect(linha).toHaveLength(4)
      for (const d of linha ?? []) {
        expect(Math.abs(d.x)).toBeLessThan(1.5)
        expect(Math.abs(d.y)).toBeLessThan(1.5)
      }
    }
  })

  it('o contorno 1,2 mm para a direita e 0,8 mm para cima: o deslocamento da homografia a ele, em pixels, em toda bolinha', () => {
    const registro = registrarLinhas(folhaComContornos(igual(1.2, -0.8)), HOMOGRAFIA, GEOMETRIA)
    for (const linha of registro) {
      expect(linha).toBeDefined()
      for (const d of linha ?? []) {
        expect(Math.abs(d.x - 12)).toBeLessThan(1.5)
        expect(Math.abs(d.y + 8)).toBeLessThan(1.5)
      }
    }
  })

  it('o papel em branco, sem contorno nenhum, e o papel preto, sem papel dos dois lados do contorno: nenhuma linha registrada', () => {
    expect(registrarLinhas(folhaComContornos(() => undefined), HOMOGRAFIA, GEOMETRIA).every((linha) => linha === undefined)).toBe(true)
    expect(registrarLinhas(folhaComContornos(() => undefined, 0), HOMOGRAFIA, GEOMETRIA).every((linha) => linha === undefined)).toBe(true)
  })

  it('a linha sem nenhum contorno não é registrada, e as outras seguem: o campo da folha não inventa o que a linha não mostra', () => {
    const registro = registrarLinhas(folhaComContornos((b) => (b.linha === 5 ? undefined : { x: 1, y: 0 })), HOMOGRAFIA, GEOMETRIA)
    expect(registro.map((linha) => linha !== undefined)).toEqual(Array.from({ length: LINHAS }, (_, i) => i !== 4))
  })

  it('a busca é num círculo de 3 mm, e não no quadrado em volta dele: o contorno a 3 mm nos dois eixos (4,2 mm) é achado só até a borda do círculo', () => {
    const registro = registrarLinhas(folhaComContornos(igual(3, 3)), HOMOGRAFIA, GEOMETRIA)
    const deslocamentos = registro.flatMap((linha) => linha ?? [])
    expect(deslocamentos.length).toBeGreaterThan(0)
    for (const d of deslocamentos) expect(Math.hypot(d.x, d.y)).toBeLessThanOrEqual(3 * PX_POR_MM + 1)
  })

  it('com menos de 6 contornos a folha não tem campo, e com 6 as linhas deles são registradas', () => {
    const primeirasLinhas = (quantas: number): Desloca => (b) => (b.linha * 4 + b.alternativa < 4 + quantas ? { x: 1, y: 0 } : undefined)
    expect(registrarLinhas(folhaComContornos(primeirasLinhas(5), 240, DUAS_LINHAS), HOMOGRAFIA, DUAS_LINHAS).every((linha) => linha === undefined)).toBe(true)
    const seis = registrarLinhas(folhaComContornos(primeirasLinhas(6), 240, DUAS_LINHAS), HOMOGRAFIA, DUAS_LINHAS)
    expect(seis.map((linha) => linha !== undefined)).toEqual([true, true])
  })

  it('o campo que a maioria dos contornos acompanha vale, e não o de um grupo pequeno que combina entre si (as manchas do mesmo lado): 4 contornos a 2,5 mm do resto não derrubam a folha', () => {
    // Os contornos da maioria têm um pouco de ruído (±0,1 mm), e os 4 de fora, em linhas e colunas diferentes, estão exatos entre si: o campo deles tem resto zero, menor
    // que o da maioria, mas acompanha 4 contornos, e a maioria, 44. O que vale é quem tem mais seguidores, e o resto só desempata.
    const fora = new Set(['2-0', '5-1', '8-2', '11-3'])
    const ruido = (b: Bolinha): number => (((b.linha * 7 + b.alternativa * 13) % 5) - 2) * 0.05
    const registro = registrarLinhas(folhaComContornos((b) => (fora.has(`${String(b.linha)}-${String(b.alternativa)}`) ? { x: -1.5, y: 0 } : { x: 1 + ruido(b), y: 0 })), HOMOGRAFIA, GEOMETRIA)
    expect(registro.every((linha) => linha !== undefined)).toBe(true)
    for (const d of registro[0] ?? []) expect(Math.abs(d.x - 10)).toBeLessThan(2)
  })

  it('o sexto contorno que não concorda com o que os outros cinco preveem tira a folha do registro: seis seguidores do campo não bastam, têm de concordar', () => {
    const seis = (b: (typeof DUAS_LINHAS.bolinhas)[number]): boolean => b.linha === 1 || (b.linha === 2 && b.alternativa < 2)
    const comOSextoEm = (delta: number) =>
      registrarLinhas(folhaComContornos((b) => (seis(b) ? { x: 1 + (b.linha === 2 && b.alternativa === 1 ? delta : 0), y: 0 } : undefined), 240, DUAS_LINHAS), HOMOGRAFIA, DUAS_LINHAS)
    expect(comOSextoEm(0.4).map((linha) => linha !== undefined)).toEqual([true, true])
    expect(comOSextoEm(0.95).map((linha) => linha !== undefined)).toEqual([false, false])
  })

  it('a bolinha usa o que os outros contornos preveem para o lugar dela, nunca o contorno dela: o que concorda por pouco (0,4 mm) não puxa a medida dela', () => {
    // Oito contornos a +1 mm, e o da segunda linha, segunda coluna, 0,4 mm adiante (a meia-lua, a mancha que ainda tem o anel): o círculo de medida dela fica onde os outros dizem.
    const registro = registrarLinhas(folhaComContornos((b) => ({ x: 1 + (b.linha === 2 && b.alternativa === 1 ? 0.4 : 0), y: 0 }), 240, DUAS_LINHAS), HOMOGRAFIA, DUAS_LINHAS)
    // O campo liso já se move um pouco com o contorno de fora (0,85 px); somar o contorno dela à previsão o levaria a 2 px.
    expect(Math.abs((registro[1]?.[1]?.x ?? Number.NaN) - 10)).toBeLessThan(1.4)
  })
})
