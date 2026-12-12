import { createPool } from '@educa/core'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { raizRepositorio } from '../../../tools/ci/executar.ts'
import { urlDoBancoDeTeste } from '../../../tools/testes/integracao.setup.ts'
import { PulsoRepository } from '../src/atividade/pulso/pulso.repository.js'
import { guardarOPulso } from './pulso-global.fixture.js'

/**
 * A devolução do pulso global (correção 2026-12-04-pulso-parado-40-min-intermitente): a API de verdade que um teste sobe grava uma queda no banco compartilhado, e o limite das
 * provas dos arquivos seguintes a somava. O pulso aqui é o do `PulsoRepository`, a instrução que o contêiner roda.
 */
describe('o pulso e as quedas voltam ao que eram', () => {
  const pool = createPool({ url: urlDoBancoDeTeste(), maximoConexoes: 4, timeoutConexaoMs: 5_000, timeoutConsultaMs: 30_000 }, () => undefined)
  const pulso = new PulsoRepository(pool)
  const sql = async <Registro extends Record<string, unknown>>(texto: string, valores: unknown[] = []): Promise<Registro[]> => (await pool.query(texto, valores)).rows as Registro[]
  const ultimoEm = async (): Promise<string | undefined> => (await sql<{ ultimo_em: string }>('select ultimo_em::text as ultimo_em from pulso_da_api'))[0]?.ultimo_em
  const idsDasQuedas = async (): Promise<string[]> => (await sql<{ id: string }>('select id from indisponibilidade order by id')).map(({ id }) => id)
  let devolverNoFim: () => Promise<void>

  beforeAll(async () => {
    devolverNoFim = await guardarOPulso(pool)
  })

  afterAll(async () => {
    await pulso.encerrar()
    await devolverNoFim()
    await pool.end()
  })

  it('o pulso de verdade com o banco parado há 8 min grava uma queda; a devolução a tira, deixa a que já havia e volta o pulso ao instante guardado', async () => {
    await sql("insert into indisponibilidade (inicio, fim) values (timestamptz '2020-03-01 10:00', timestamptz '2020-03-01 10:05')")
    await sql("update pulso_da_api set ultimo_em = now() - interval '8 minutes'")
    const [pulsoAntes, quedasAntes] = [await ultimoEm(), await idsDasQuedas()]
    const devolver = await guardarOPulso(pool)

    await pulso.pulsar()
    // A premissa: o pulso de verdade andou e deixou uma queda a mais.
    expect(await idsDasQuedas()).toHaveLength(quedasAntes.length + 1)
    expect(await ultimoEm()).not.toBe(pulsoAntes)

    await devolver()
    expect(await idsDasQuedas()).toEqual(quedasAntes)
    expect(await ultimoEm()).toBe(pulsoAntes)
  })

  it('a queda apagada depois de guardar volta com o mesmo id e os mesmos microssegundos', async () => {
    await sql("insert into indisponibilidade (inicio, fim) values (timestamptz '2020-03-02 10:00:00.123456', timestamptz '2020-03-02 10:05:00.654321')")
    const linhas = () => sql('select id, inicio::text as inicio, fim::text as fim from indisponibilidade order by id')
    const antes = await linhas()
    const devolver = await guardarOPulso(pool)

    await sql('delete from indisponibilidade')
    await devolver()
    expect(await linhas()).toEqual(antes)
  })

  it('sem nenhuma queda na hora de guardar, a devolução tira a que apareceu depois', async () => {
    await sql('delete from indisponibilidade')
    const devolver = await guardarOPulso(pool)

    await sql("insert into indisponibilidade (inicio, fim) values (timestamptz '2020-03-03 10:00', timestamptz '2020-03-03 10:05')")
    await devolver()
    expect(await idsDasQuedas()).toEqual([])
  })

  /** Os passos que o `describe` da borda dá, na ordem em que o arquivo os tem de dar. */
  const PASSOS = ['await guardarOPulso(sessoes.pool)', "composeAssincronoOuFalha('up', '--detach', '--build', '--wait', '--remove-orphans', 'borda')", "composeAssincronoOuFalha('stop', 'borda', 'api-1', 'api-2'", 'await devolverOPulso?.()']

  /** Onde está cada passo, **só dentro do `describe` da borda** (o último do arquivo), ou -1: a guarda num `describe` anterior devolveria o banco antes de as APIs subirem. */
  function posicoesNaBorda(arquivo: string): number[] {
    const borda = arquivo.slice(arquivo.indexOf("describe('pela borda"))
    return PASSOS.map((passo) => borda.indexOf(passo))
  }

  it('o teste da borda guarda o pulso antes de subir as APIs do compose e o devolve depois de pará-las', () => {
    const posicoes = posicoesNaBorda(readFileSync(join(raizRepositorio, 'apps/api/test/rate-limit.int.test.ts'), 'utf8'))
    expect(posicoes).not.toContain(-1)
    expect(posicoes).toEqual([...posicoes].sort((x, y) => x - y))
  })

  it('a guarda posta antes do describe da borda não conta', () => {
    const [guardar, ...demais] = PASSOS
    const posicoes = posicoesNaBorda([guardar, "describe('pela borda', () => {", ...demais].join('\n'))
    expect(posicoes[0]).toBe(-1)
    expect(posicoes.slice(1)).not.toContain(-1)
  })
})
