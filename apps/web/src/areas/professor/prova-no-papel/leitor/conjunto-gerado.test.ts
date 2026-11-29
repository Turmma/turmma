import { geometriaDaFolha } from '@educa/shared'
import { describe, expect, it } from 'vitest'
import { conjuntoGerado, FOLHAS_BOAS_DO_CONJUNTO, FOLHAS_COM_DUVIDA_DO_CONJUNTO, type FolhaDoConjunto } from './conjunto-gerado'
import { DUVIDA_DESENHADA_ATE, DUVIDA_DESENHADA_DE } from './folha-desenhada'
import { generateFotoDeTeste } from './gerar-foto.fixture'
import { readFolha, type ResultadoDaLeitura } from './leitor'

/** A taxa declarada (regra 40, "Testar coisa que é probabilística"): ao menos 90% das 120 folhas boas saem sem nenhuma conferência (RF8). */
const TAXA_MINIMA_DAS_BOAS_SEM_CONFERENCIA = 0.9

interface Lida {
  readonly folha: FolhaDoConjunto
  readonly leitura: ResultadoDaLeitura
}

let lidas: Lida[] | undefined
/** As 200 folhas geradas, lidas uma vez para todos os casos deste arquivo (uns 30 s: o primeiro caso paga, os outros reaproveitam). */
function folhasLidas(): Lida[] {
  lidas ??= conjuntoGerado().map((folha) => ({ folha, leitura: readFolha(generateFotoDeTeste(folha.pedido), geometriaDaFolha(folha.pedido.marcas.length)) }))
  return lidas
}

const PRAZO_MS = 240_000

describe('o conjunto gerado: 200 folhas de semente fixa (RF8 e RF9, cenarios.md §3)', () => {
  it('são 120 boas e 80 com dúvida, sempre as mesmas; as boas não têm questão de dúvida e as outras, ao menos uma', () => {
    const conjunto = conjuntoGerado()
    expect(conjunto).toHaveLength(FOLHAS_BOAS_DO_CONJUNTO + FOLHAS_COM_DUVIDA_DO_CONJUNTO)
    expect(conjunto.filter((folha) => folha.grupo === 'boa')).toHaveLength(120)
    expect(conjunto.filter((folha) => folha.grupo === 'duvida')).toHaveLength(80)
    expect(conjunto.filter((folha) => folha.grupo === 'boa').every((folha) => folha.questoesDeDuvida.length === 0)).toBe(true)
    expect(conjunto.filter((folha) => folha.grupo === 'duvida').every((folha) => folha.questoesDeDuvida.length >= 1)).toBe(true)
    expect(conjuntoGerado().map((folha) => folha.pedido.codigo)).toEqual(conjunto.map((folha) => folha.pedido.codigo))
    expect(new Set(conjunto.map((folha) => folha.pedido.codigo)).size).toBe(200)
  })

  it('as fotos variam: cerca de metade com sombra e com desfoque, as outras sem; e a posição de dúvida não se repete na mesma folha', () => {
    const conjunto = conjuntoGerado()
    const comSombra = conjunto.filter((folha) => (folha.pedido.deformacao?.sombra ?? 0) > 0).length
    const comDesfoque = conjunto.filter((folha) => (folha.pedido.deformacao?.desfoque ?? 0) > 0).length
    expect(comSombra).toBeGreaterThan(60)
    expect(comSombra).toBeLessThan(140)
    expect(comDesfoque).toBeGreaterThan(60)
    expect(comDesfoque).toBeLessThan(140)
    expect(conjunto.every((folha) => new Set(folha.questoesDeDuvida).size === folha.questoesDeDuvida.length)).toBe(true)
    expect(conjunto.some((folha) => folha.questoesDeDuvida.length === 2)).toBe(true)
  })

  it('as 80 com dúvida cobrem as quatro formas: duas cheias, meia-lua, cheia e fraca, e rasura em X', () => {
    const duvidosas = conjuntoGerado().filter((folha) => folha.grupo === 'duvida')
    const formas = new Set(duvidosas.flatMap((folha) => folha.questoesDeDuvida.map((posicao) => folha.pedido.marcas[posicao - 1] as readonly { fracao: number; forma?: string }[])).map((questao) => (questao.some((m) => m.forma === 'rasura') ? 'rasura' : questao.length === 1 ? 'meia-lua' : questao.every((m) => m.fracao === 1) ? 'duas' : 'cheia e fraca')))
    expect([...formas].sort()).toEqual(['cheia e fraca', 'duas', 'meia-lua', 'rasura'])
  })

  it('nenhuma letra diferente da desenhada entra sem conferência, nas 200 folhas', { timeout: PRAZO_MS }, () => {
    const erradas: string[] = []
    for (const { folha, leitura } of folhasLidas()) {
      if (leitura.tipo !== 'lida') continue
      leitura.questoes.forEach((questao, i) => {
        const esperado = folha.esperado[i]
        if (questao.leitura.resultado !== 'letra') return
        const desenhada = esperado?.resultado === 'letra' ? 'ABCD'[esperado.alternativa] : undefined
        if (questao.leitura.letra !== desenhada) erradas.push(`${folha.pedido.codigo} questão ${String(i + 1)}: leu ${questao.leitura.letra}, desenhado ${JSON.stringify(esperado)}`)
      })
    }
    expect(erradas).toEqual([])
  })

  it('toda bolinha entre 0,2 e 0,55, a meia-lua inclusa, e a rasura e as duas marcas vão à conferência', { timeout: PRAZO_MS }, () => {
    let duvidas = 0
    const semConferencia: string[] = []
    for (const { folha, leitura } of folhasLidas()) {
      if (leitura.tipo !== 'lida') continue
      folha.pedido.marcas.forEach((questao, i) => {
        const temDuvida = questao.some((m) => m.fracao >= DUVIDA_DESENHADA_DE && m.fracao <= DUVIDA_DESENHADA_ATE) || questao.length > 1
        if (!temDuvida) return
        duvidas += 1
        if (leitura.questoes[i]?.leitura.resultado !== 'conferencia') semConferencia.push(`${folha.pedido.codigo} questão ${String(i + 1)}: ${JSON.stringify(leitura.questoes[i]?.fracoes.map((f) => Number(f.toFixed(2))))}`)
      })
    }
    // O caso mede sobre questões que existem: sem dúvida desenhada, a lista vazia passaria por qualquer leitor.
    expect(duvidas).toBeGreaterThan(80)
    expect(semConferencia).toEqual([])
  })

  it('ao menos 90% das 120 boas saem sem nenhuma conferência, e todas as 200 leem o código certo', { timeout: PRAZO_MS }, () => {
    const todas = folhasLidas()
    expect(todas.filter(({ leitura }) => leitura.tipo !== 'lida').map(({ folha }) => folha.pedido.codigo)).toEqual([])
    for (const { folha, leitura } of todas) expect(leitura.tipo === 'lida' && leitura.codigo).toBe(folha.pedido.codigo)
    const boas = todas.filter(({ folha }) => folha.grupo === 'boa')
    const semConferencia = boas.filter(({ leitura }) => leitura.tipo === 'lida' && leitura.questoes.every((q) => q.leitura.resultado !== 'conferencia'))
    expect(boas).toHaveLength(120)
    expect(semConferencia.length / boas.length).toBeGreaterThanOrEqual(TAXA_MINIMA_DAS_BOAS_SEM_CONFERENCIA)
  })

  it('a taxa não vem de questão trivial: nas boas há letras e brancos, e a leitura os devolve como desenhados', { timeout: PRAZO_MS }, () => {
    const boas = folhasLidas().filter(({ folha }) => folha.grupo === 'boa')
    const resultados = boas.flatMap(({ leitura }) => (leitura.tipo === 'lida' ? leitura.questoes.map((q) => q.leitura.resultado) : []))
    expect(resultados.filter((r) => r === 'letra').length).toBeGreaterThan(900)
    expect(resultados.filter((r) => r === 'branco').length).toBeGreaterThan(100)
    const letras = new Set(boas.flatMap(({ leitura }) => (leitura.tipo === 'lida' ? leitura.questoes.flatMap((q) => (q.leitura.resultado === 'letra' ? [q.leitura.letra] : [])) : [])))
    expect([...letras].sort()).toEqual(['A', 'B', 'C', 'D'])
  })
})
