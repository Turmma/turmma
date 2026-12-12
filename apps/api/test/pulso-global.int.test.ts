import { createPool } from '@educa/core'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { raizRepositorio } from '../../../tools/ci/executar.ts'
import { urlDoBancoDeTeste } from '../../../tools/testes/integracao.setup.ts'
import { PulsoRepository } from '../src/atividade/pulso/pulso.repository.js'
import { apiDePe, fecharEDevolverOPulso, guardarOPulso, tirarAsQuedas } from './pulso-global.fixture.js'
import type { TestApi } from './test-api.js'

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

  it('tirar as quedas apaga todas, a antiga inclusive, e não mexe no pulso', async () => {
    await sql("insert into indisponibilidade (inicio, fim) values (timestamptz '2020-03-04 10:00', timestamptz '2020-03-04 10:05'), (now() - interval '30 minutes', now() - interval '20 minutes')")
    const pulsoAntes = await ultimoEm()

    await tirarAsQuedas(pool)

    expect(await idsDasQuedas()).toEqual([])
    expect(await ultimoEm()).toBe(pulsoAntes)
  })

  describe('num banco que não se chama como o de teste', () => {
    // O `postgres` é o banco de manutenção que todo servidor tem: um banco de verdade, com outro nome, sem criar nada.
    const url = new URL(urlDoBancoDeTeste())
    url.pathname = '/postgres'
    const deOutro = createPool({ url: url.toString(), maximoConexoes: 1, timeoutConexaoMs: 5_000, timeoutConsultaMs: 30_000 }, () => undefined)
    afterAll(async () => {
      await deOutro.end()
    })

    for (const [nome, chamar] of [['guardar', guardarOPulso], ['tirar as quedas', tirarAsQuedas]] as const) {
      it(`${nome} é recusado, sem ler nem apagar linha nenhuma`, async () => {
        const pedidas: string[] = []
        const banco = {
          query: (texto: string, valores?: unknown[]) => {
            pedidas.push(texto)
            return deOutro.query(texto, valores)
          },
        }

        await expect(chamar(banco)).rejects.toThrow(`só se apagam no banco de teste (${new URL(urlDoBancoDeTeste()).pathname.slice(1)}), e o banco é postgres`)

        expect(pedidas).toEqual(['select current_database() as nome'])
      })
    }
  })

  describe('fechar a API e devolver o pulso', () => {
    const feitos: string[] = []
    const devolver = async () => {
      feitos.push('devolveu')
    }
    const apiQueFecha = (fecha: () => Promise<void>) => ({ app: { close: fecha } })

    beforeEach(() => {
      feitos.length = 0
    })

    it('fecha a API antes de devolver', async () => {
      await fecharEDevolverOPulso(
        apiQueFecha(async () => {
          await new Promise((pronto) => setImmediate(pronto))
          feitos.push('fechou')
        }),
        devolver,
      )
      expect(feitos).toEqual(['fechou', 'devolveu'])
    })

    it('com o `close` lançando, devolve assim mesmo, e o erro sobe', async () => {
      const fechando = fecharEDevolverOPulso(
        apiQueFecha(async () => {
          throw new Error('o close falhou')
        }),
        devolver,
      )
      await expect(fechando).rejects.toThrow('o close falhou')
      expect(feitos).toEqual(['devolveu'])
    })

    it('sem a API, que não subiu, devolve; e sem nada guardado, só fecha', async () => {
      await expect(fecharEDevolverOPulso(undefined, devolver)).resolves.toBeUndefined()
      expect(feitos).toEqual(['devolveu'])

      await fecharEDevolverOPulso(
        apiQueFecha(async () => {
          feitos.push('fechou')
        }),
        undefined,
      )
      expect(feitos).toEqual(['devolveu', 'fechou'])
    })
  })

  it('pedir a API que não subiu é erro que diz isso; a que subiu volta como veio', () => {
    const subida = {} as TestApi

    expect(() => apiDePe(undefined)).toThrow('a API de teste não subiu')
    expect(apiDePe(subida)).toBe(subida)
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
