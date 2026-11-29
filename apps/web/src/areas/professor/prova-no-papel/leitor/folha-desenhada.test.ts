import { ALTURA_DA_FOLHA_MM, LARGURA_DA_FOLHA_MM, geometriaDaFolha, type RetanguloEmMm } from '@educa/shared'
import { describe, expect, it } from 'vitest'
import { CONTORNO, GRAFITE, MESA, PAPEL, TINTA_IMPRESSA, cinzaDaFolha, dentro, modeloDaFolha, type QuestaoDesenhada } from './folha-desenhada'
import { createSorteador } from './sorteador'

const QUESTOES: readonly QuestaoDesenhada[] = [
  [{ alternativa: 0, fracao: 1 }],
  [],
  [{ alternativa: 1, fracao: 0.45, forma: 'rasura' }],
  [{ alternativa: 2, fracao: 0.4 }],
]
const geometria = geometriaDaFolha(QUESTOES.length)
const modelo = (semCanto?: number, semQr = false) => modeloDaFolha('ABCDEFGHIJKL', QUESTOES, semCanto, createSorteador(5), semQr)
const centroDe = (r: RetanguloEmMm) => ({ x: r.x + r.largura / 2, y: r.y + r.altura / 2 })
const bolinha = (linha: number, coluna: number) => geometria.bolinhas[(linha - 1) * 4 + coluna] as (typeof geometria.bolinhas)[number]

describe('a folha desenhada pelo gerador', () => {
  it('as marcas de canto são tinta; sem um canto, o papel', () => {
    const cheio = modelo()
    geometria.marcasDeCanto.forEach((marca, i) => {
      const { x, y } = centroDe(marca)
      expect(cinzaDaFolha(cheio, x, y), `canto ${String(i)}`).toBe(TINTA_IMPRESSA)
      expect(cinzaDaFolha(modelo(i), x, y), `sem o canto ${String(i)}`).toBe(PAPEL)
    })
  })

  it('fora do papel, em qualquer dos quatro lados, é a mesa', () => {
    const m = modelo()
    expect(cinzaDaFolha(m, -1, 100)).toBe(MESA)
    expect(cinzaDaFolha(m, 100, -1)).toBe(MESA)
    expect(cinzaDaFolha(m, LARGURA_DA_FOLHA_MM, 100)).toBe(MESA)
    expect(cinzaDaFolha(m, 100, ALTURA_DA_FOLHA_MM)).toBe(MESA)
    expect(cinzaDaFolha(m, 0, 0)).not.toBe(MESA)
  })

  it('o QR: módulo escuro é tinta, módulo claro é papel, e sem QR a região é papel', () => {
    const m = modelo()
    const n = m.modulos.length
    const modulo = (linha: number, coluna: number) => ({
      x: geometria.qr.x + ((coluna + 0.5) / n) * geometria.qr.largura,
      y: geometria.qr.y + ((linha + 0.5) / n) * geometria.qr.altura,
    })
    let escuros = 0
    let claros = 0
    for (let linha = 0; linha < n; linha += 1) {
      for (let coluna = 0; coluna < n; coluna += 1) {
        const { x, y } = modulo(linha, coluna)
        const escuro = m.modulos[linha]?.[coluna] === true
        expect(cinzaDaFolha(m, x, y), `módulo ${String(linha)},${String(coluna)}`).toBe(escuro ? TINTA_IMPRESSA : PAPEL)
        escuros += escuro ? 1 : 0
        claros += escuro ? 0 : 1
        expect(cinzaDaFolha(modelo(undefined, true), x, y)).toBe(PAPEL)
      }
    }
    expect(escuros).toBeGreaterThan(100)
    expect(claros).toBeGreaterThan(100)
  })

  it('o texto impresso é grafite, com vão entre as palavras, e só dentro do bloco', () => {
    const m = modelo()
    expect(cinzaDaFolha(m, 30, 27)).toBe(GRAFITE)
    expect(cinzaDaFolha(m, 31.3, 27)).toBe(PAPEL)
    expect(cinzaDaFolha(m, 30, 24)).toBe(PAPEL)
    expect(cinzaDaFolha(m, 30, 29.5)).toBe(PAPEL)
    expect(cinzaDaFolha(m, 117.5, 27)).toBe(PAPEL)
    expect(cinzaDaFolha(m, 21.5, 27)).toBe(PAPEL)
    expect(cinzaDaFolha(m, 30, 27.2)).toBe(GRAFITE)
    expect(cinzaDaFolha(m, 30, 27.7)).toBe(GRAFITE)
    expect(cinzaDaFolha(m, 116.9, 27)).toBe(GRAFITE)
  })

  it('a bolinha cheia: grafite por dentro, contorno no raio; a vazia: papel por dentro e o mesmo contorno', () => {
    const m = modelo()
    const cheia = bolinha(1, 0)
    const vazia = bolinha(2, 0)
    expect(cinzaDaFolha(m, cheia.centroX, cheia.centroY)).toBe(GRAFITE)
    expect(cinzaDaFolha(m, cheia.centroX + cheia.raio * 0.9, cheia.centroY)).toBe(GRAFITE)
    expect(cinzaDaFolha(m, cheia.centroX + cheia.raio, cheia.centroY)).toBe(CONTORNO)
    expect(cinzaDaFolha(m, vazia.centroX, vazia.centroY)).toBe(PAPEL)
    expect(cinzaDaFolha(m, vazia.centroX + vazia.raio, vazia.centroY)).toBe(CONTORNO)
    expect(cinzaDaFolha(m, vazia.centroX + vazia.raio * 0.8, vazia.centroY)).toBe(PAPEL)
    expect(cinzaDaFolha(m, vazia.centroX + vazia.raio * 1.5, vazia.centroY)).toBe(PAPEL)
  })

  it('a rasura é um X: grafite nas duas diagonais, até um pouco além do raio, e papel fora delas', () => {
    const m = modelo()
    const r = bolinha(3, 1)
    const d = (r.raio * 1.1) / Math.SQRT2
    for (const [sx, sy] of [[1, 1], [-1, -1], [1, -1], [-1, 1]] as const) {
      expect(cinzaDaFolha(m, r.centroX + sx * d, r.centroY + sy * d), `${String(sx)},${String(sy)}`).toBe(GRAFITE)
    }
    expect(cinzaDaFolha(m, r.centroX, r.centroY)).toBe(GRAFITE)
    expect(cinzaDaFolha(m, r.centroX + r.raio * 0.8, r.centroY)).toBe(PAPEL)
    expect(cinzaDaFolha(m, r.centroX, r.centroY - r.raio * 0.8)).toBe(PAPEL)
    const longe = (r.raio * 1.4) / Math.SQRT2
    expect(cinzaDaFolha(m, r.centroX + longe, r.centroY + longe)).toBe(PAPEL)
  })

  it('a meia-lua cobre um lado só: no círculo há grafite e há papel, e nada fora do raio', () => {
    const m = modelo()
    const b = bolinha(4, 2)
    const volta = Array.from({ length: 16 }, (_, k) => {
      const a = (k / 16) * Math.PI * 2
      return cinzaDaFolha(m, b.centroX + Math.cos(a) * b.raio * 0.8, b.centroY + Math.sin(a) * b.raio * 0.8)
    })
    const grafite = volta.filter((v) => v === GRAFITE).length
    expect(grafite).toBeGreaterThan(2)
    expect(grafite).toBeLessThan(10)
    expect(volta.every((v) => v === GRAFITE || v === PAPEL)).toBe(true)
    expect(cinzaDaFolha(m, b.centroX + b.raio * 1.1, b.centroY)).toBe(PAPEL)
  })

  it('acima da primeira linha e abaixo da última não há bolinha, e a coluna é a mais próxima', () => {
    const m = modelo()
    const primeira = bolinha(1, 0)
    const ultima = bolinha(4, 3)
    expect(cinzaDaFolha(m, 85, primeira.centroY - 6)).toBe(PAPEL)
    expect(cinzaDaFolha(m, ultima.centroX, ultima.centroY + 6)).toBe(PAPEL)
    expect(cinzaDaFolha(m, ultima.centroX + 10, ultima.centroY)).toBe(PAPEL)
    const quatro = bolinha(1, 3)
    expect(cinzaDaFolha(m, quatro.centroX + quatro.raio, quatro.centroY)).toBe(CONTORNO)
  })

  it('dentro(): o retângulo inclui o canto de cima à esquerda e exclui o de baixo à direita, em cada eixo', () => {
    const r = { x: 10, y: 20, largura: 30, altura: 40 }
    expect(dentro(10, 20, r)).toBe(true)
    expect(dentro(39.9, 59.9, r)).toBe(true)
    expect(dentro(9.9, 30, r)).toBe(false)
    expect(dentro(40, 30, r)).toBe(false)
    expect(dentro(20, 19.9, r)).toBe(false)
    expect(dentro(20, 60, r)).toBe(false)
  })
})
