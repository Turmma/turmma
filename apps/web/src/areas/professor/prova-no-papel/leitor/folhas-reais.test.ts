import { readdirSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { geometriaDaFolha } from '@educa/shared'
import jpeg from 'jpeg-js'
import { describe, expect, it } from 'vitest'
import { cinzaDeRgba } from './imagem'
import { readFolha, type ResultadoDaLeitura } from './leitor'

// As 18 folhas reais da parada 19.1 (prova-no-papel, 19.0; `cenarios.md` §3, "Real"): fotos de celular e de webcam de folhas impressas e preenchidas
// à caneta, recortadas na folha e sem metadado. A verdade de cada uma é a letra do papel, tirada da foto (`folhas-reais.json`), e não a do roteiro. Cada folha entra
// **duas vezes**: a 1280 px (o piso: nenhuma letra errada sem conferência, sem exigir a taxa) e a 3072 px, o `LADO_MAIOR_DO_BITMAP_PX` do produto (a taxa: 7 das 14 boas
// sem conferência; techspec §5.4, "A resolução").

const PASTA = join(dirname(fileURLToPath(import.meta.url)), '__fixtures__')

/** A escala em que as fotos foram reduzidas, e a pasta delas: a 1280 ficam em `__fixtures__/`, e a 3072 em `__fixtures__/a-3072/`. */
type Escala = 1280 | 3072
const PASTA_DA_ESCALA: Record<Escala, string> = { 1280: PASTA, 3072: join(PASTA, 'a-3072') }

/** Das 14 boas, quantas ao menos saem sem conferência e iguais ao papel a 3072 px: a taxa declarada do RF8 nas fotos reais (decisão do Joaquim, 30/11). */
const BOAS_SEM_CONFERENCIA_A_3072 = 7

interface FolhaReal {
  readonly arquivo: string
  readonly codigo: string
  readonly grupo: 'boa' | 'duvida'
  readonly como: string
  /** Uma por questão: a letra do papel, `-` o branco, `?` a questão sem resposta única. */
  readonly letras: string
  /** As questões (de 1) em que a conferência é obrigatória. */
  readonly duvidas: readonly number[]
  /** As questões (de 1) em que a letra do papel ou a conferência servem. */
  readonly conferenciaAceita: readonly number[]
  /** [x, y, w, h] do recorte na folha, a 1280 e a 3072 px. */
  readonly recorte: readonly number[]
  readonly recorteN: readonly number[]
}

const folhas = (JSON.parse(readFileSync(join(PASTA, 'folhas-reais.json'), 'utf8')) as { folhas: FolhaReal[] }).folhas

/** O que o leitor entende, uma letra por questão: a letra, `-` o branco, `?` a conferência. */
const resumo = (leitura: ResultadoDaLeitura): string =>
  leitura.tipo === 'lida' ? leitura.questoes.map((q) => (q.leitura.resultado === 'letra' ? q.leitura.letra : q.leitura.resultado === 'branco' ? '-' : '?')).join('') : 'NAO LIDA'

const lidas = new Map<string, ResultadoDaLeitura>()
/** A foto do JPEG na escala pedida, lida uma vez para todos os casos deste arquivo. */
function ler(folha: FolhaReal, escala: Escala): ResultadoDaLeitura {
  const chave = `${String(escala)}/${folha.arquivo}`
  const guardada = lidas.get(chave)
  if (guardada !== undefined) return guardada
  const { data, width, height } = jpeg.decode(readFileSync(join(PASTA_DA_ESCALA[escala], folha.arquivo)), { useTArray: true, formatAsRGBA: true })
  const leitura = readFolha(cinzaDeRgba(new Uint8ClampedArray(data), width, height), geometriaDaFolha(folha.letras.length))
  lidas.set(chave, leitura)
  return leitura
}

/** As questões em que o leitor devolveu uma letra (ou um branco) diferente da do papel, sem conferência. */
function erradas(folha: FolhaReal, escala: Escala): string[] {
  const lido = resumo(ler(folha, escala))
  if (lido === 'NAO LIDA') return []
  return [...lido].flatMap((resultado, i) => (resultado !== '?' && resultado !== folha.letras[i] ? [`${String(escala)}/${folha.arquivo} questão ${String(i + 1)}: leu ${resultado}, o papel tem ${folha.letras[i] ?? '?'}`] : []))
}

/** A folha boa que o leitor devolve igual ao papel, sem nenhuma conferência. */
const lidaPorInteiro = (folha: FolhaReal, escala: Escala): boolean => resumo(ler(folha, escala)) === folha.letras

describe('as 18 folhas reais: o JSON', () => {
  it('são 18, as 14 boas e as 4 em que o roteiro pedia dúvida, e o JSON tem uma letra por questão de cada', () => {
    expect(folhas).toHaveLength(18)
    expect(folhas.filter((folha) => folha.grupo === 'boa')).toHaveLength(14)
    expect(folhas.filter((folha) => folha.grupo === 'duvida')).toHaveLength(4)
    expect(folhas.every((folha) => /^[ABCD?-]{10}$/.test(folha.letras))).toBe(true)
    expect(new Set(folhas.map((folha) => folha.codigo)).size).toBe(18)
    // Toda questão de dúvida do JSON é `?` ou uma letra marcada como "a conferência também serve".
    expect(folhas.flatMap((folha) => folha.duvidas.map((q) => folha.letras[q - 1]))).toEqual(['?'])
  })

  it('as duas escalas têm as 18 fotos, e o recorte a 3072 é o de 1280 vezes 2,4 (a foto é a mesma, só a escala muda)', () => {
    for (const escala of [1280, 3072] as const) expect(readdirSync(PASTA_DA_ESCALA[escala]).filter((nome) => nome.endsWith('.jpg') && nome.startsWith('folha-real-'))).toHaveLength(18)
    for (const folha of folhas) expect(folha.recorteN).toEqual(folha.recorte.map((v) => Math.round(v * 2.4)))
  })
})

/** As 18 a 3072 px levam uns 8 s na primeira leitura (o primeiro caso paga, os outros reaproveitam). */
const PRAZO_MS = 120_000

describe.each([1280, 3072] as const)('o leitor nas 18 folhas reais a %i px, contra a letra do papel (RF8, RF9, cenarios.md §3)', { timeout: PRAZO_MS }, (escala) => {
  it('as 18 leem o código do QR que o papel tem, sem aviso', () => {
    const naoLidas = folhas.filter((folha) => ler(folha, escala).tipo !== 'lida').map((folha) => folha.arquivo)
    expect(naoLidas).toEqual([])
    for (const folha of folhas) {
      const leitura = ler(folha, escala)
      expect(leitura.tipo === 'lida' && leitura.codigo).toBe(folha.codigo)
    }
  })

  it('nenhuma letra errada sem conferência, nas 18: a letra ou o branco que o leitor devolve é a do papel (o piso, sem a taxa)', () => {
    expect(folhas.flatMap((folha) => erradas(folha, escala))).toEqual([])
  })

  it('a conferência vem por questão, não por folha: cada questão de dúvida do JSON vai à conferência, e as outras da mesma folha seguem como o papel', () => {
    const comDuvida = folhas.filter((folha) => folha.duvidas.length > 0)
    expect(comDuvida.length).toBeGreaterThan(0)
    for (const folha of comDuvida) {
      const lido = resumo(ler(folha, escala))
      for (const q of folha.duvidas) expect(lido[q - 1], `${folha.arquivo} questão ${String(q)}`).toBe('?')
      // As outras questões da mesma folha (a 16 tem 8) seguem como o papel: a 3072, **sem `?` nenhum**; a 1280, onde o leitor confere mais, ao menos as 6 que a medida deu iguais ao papel
      // e nenhuma letra errada. O leitor que mandasse a folha inteira à conferência reprova nos dois.
      const outras = [...lido].flatMap((resultado, i) => (folha.duvidas.includes(i + 1) || folha.conferenciaAceita.includes(i + 1) ? [] : [{ questao: i + 1, resultado, papel: folha.letras[i] }]))
      expect(outras).toHaveLength(8)
      expect(outras.filter(({ resultado, papel }) => resultado !== papel && resultado !== '?')).toEqual([])
      const iguais = outras.filter(({ resultado, papel }) => resultado === papel)
      expect(iguais.length).toBeGreaterThanOrEqual(escala === 3072 ? 8 : 6)
    }
  })

  it('a amassada (folha 12) é lida por inteiro, como o papel (RF9)', () => {
    const amassada = folhas.find((folha) => folha.como.startsWith('amassada'))
    if (amassada === undefined) throw new Error('sem a folha amassada')
    expect(resumo(ler(amassada, escala))).toBe(amassada.letras)
  })
})

describe('a taxa: as 14 boas a 3072 px (RF8, decisão do Joaquim, 30/11)', { timeout: PRAZO_MS }, () => {
  it(`ao menos ${String(BOAS_SEM_CONFERENCIA_A_3072)} das 14 boas saem sem conferência e iguais ao papel`, () => {
    const boas = folhas.filter((folha) => folha.grupo === 'boa')
    const falhas = boas.filter((folha) => !lidaPorInteiro(folha, 3072)).map((folha) => `${folha.arquivo}: ${resumo(ler(folha, 3072))} (papel ${folha.letras})`)
    expect(boas.length - falhas.length, falhas.join('\n')).toBeGreaterThanOrEqual(BOAS_SEM_CONFERENCIA_A_3072)
  })

  it('o que não é letra do papel não aparece como letra: a taxa não vem de branco, e as boas têm letras de A a D e brancos', () => {
    const boas = folhas.filter((folha) => folha.grupo === 'boa').flatMap((folha) => [...resumo(ler(folha, 3072))])
    expect(boas.filter((r) => 'ABCD'.includes(r)).length).toBeGreaterThan(120)
    expect(new Set(boas.filter((r) => 'ABCD'.includes(r)))).toEqual(new Set(['A', 'B', 'C', 'D']))
    // A taxa não é conferir tudo: nas 14 boas, a conferência é menos de um décimo das questões.
    expect(boas.filter((r) => r === '?').length).toBeLessThan(14)
  })

  it('a abertura é o que sobe a taxa: a 1280 nenhuma folha é "não lida" e menos boas saem sem conferência que a 3072, sempre sem letra errada', () => {
    expect(folhas.filter((folha) => ler(folha, 1280).tipo !== 'lida')).toEqual([])
    const boas = folhas.filter((folha) => folha.grupo === 'boa')
    const a1280 = boas.filter((folha) => lidaPorInteiro(folha, 1280)).length
    const a3072 = boas.filter((folha) => lidaPorInteiro(folha, 3072)).length
    expect(a1280).toBeLessThan(a3072)
    expect(folhas.flatMap((folha) => erradas(folha, 1280))).toEqual([])
  })
})
