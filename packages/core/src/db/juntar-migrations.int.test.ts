import pg from 'pg'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { apagarTemporarios, duasSpecs, git, pastaDeMigrations, tags, trazer } from '../../../../tools/processo/__fixtures__/repo-de-migrations.ts'
import { urlDoBancoDeTeste } from '../../../../tools/testes/integracao.setup.ts'
import { problemasDoDiario } from '../../../../tools/guardas/diario-de-migrations.ts'
import { juntar } from '../../../../tools/processo/migrations.ts'
import { createLogger } from '../log/logger.js'
import { migrate } from './migrate.js'

/**
 * O que o `migrations.ts juntar` conserta (X9, RF9.5; `techspec.md` §5.2), num banco só deste teste: a spec `b` pousou e o banco
 * aplicou a migration dela; as duas da spec `a`, geradas antes, têm `when` menor, e o migrador as pula sem erro. Depois do
 * `juntar`, o mesmo `migrate` do serviço de migração as aplica, sem rodar de novo a de `b`.
 */
const logger = createLogger({ servico: 'juntar-migrations-teste', nivel: 'silent' })

describe('duas specs sobre um banco já migrado', () => {
  const nomeDoBanco = `juntar_migracao_${Date.now()}`
  const urlDoTeste = new URL(urlDoBancoDeTeste())
  const urlDoScratch = new URL(urlDoTeste)
  urlDoScratch.pathname = `/${nomeDoBanco}`
  const administrador = new pg.Client({ connectionString: urlDoTeste.toString() })
  const scratch = new pg.Client({ connectionString: urlDoScratch.toString() })

  beforeAll(async () => {
    await administrador.connect()
    await administrador.query(`create database ${nomeDoBanco}`)
    await scratch.connect()
  })

  afterAll(async () => {
    await scratch.end()
    await administrador.query(`drop database if exists ${nomeDoBanco} with (force)`)
    await administrador.end()
    apagarTemporarios()
  })

  const aplicar = (raiz: string) => migrate({ url: urlDoScratch.toString(), timeoutConexaoMs: 5_000, timeoutConsultaMs: 60_000, pasta: pastaDeMigrations(raiz) }, logger)

  const tabelas = async () =>
    (await scratch.query<{ table_name: string }>("select table_name from information_schema.tables where table_schema = 'public' order by table_name")).rows.map((linha) => linha.table_name)
  const aplicadas = async () => (await scratch.query<{ hash: string }>('select hash from drizzle.__drizzle_migrations order by id')).rows.map((linha) => linha.hash)

  it('as duas próprias de when menor são puladas e a guarda acusa; depois do juntar são aplicadas, e a da outra não roda de novo', async () => {
    const raiz = duasSpecs()
    git(raiz, 'checkout', '-q', 'develop')
    await aplicar(raiz)
    const antes = await aplicadas()
    expect(await tabelas()).toEqual(['base', 'gama'])

    git(raiz, 'checkout', '-q', 'spec/a')
    trazer(raiz)
    await aplicar(raiz)
    // Sem erro e sem as tabelas: é o que o migrador faz com o `when` menor.
    expect(await tabelas()).toEqual(['base', 'gama'])
    expect(problemasDoDiario(pastaDeMigrations(raiz))).toContain('0001_alfa: `when` que não passa o de 0004_gama; o banco já migrado a pularia')

    expect(juntar(raiz).codigo).toBe(0)
    expect(tags(raiz)).toEqual(['0000_base', '0004_gama', '0005_alfa', '0006_beta'])
    await aplicar(raiz)
    expect(await tabelas()).toEqual(['alfa', 'base', 'beta', 'gama'])
    const depois = await aplicadas()
    expect(depois.slice(0, antes.length)).toEqual(antes)
    expect(depois).toHaveLength(4)
  })
})
