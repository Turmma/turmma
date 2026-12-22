import { randomBytes, randomUUID } from 'node:crypto'
import pg from 'pg'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { urlDoBancoDeTeste } from '../../../tools/ci/compose.ts'
import { contarNaTrava, esperarNaTrava, WriteBlockTrigger } from './write-block-trigger.js'

/**
 * O ajudante das corridas: a chamada parada no gatilho de teste não conta como "a segunda na fila". Se contasse, a
 * espera terminaria antes de a segunda chegar ao banco, e a corrida rodaria em sequência sem o teste saber.
 */
describe('esperarNaTrava com a primeira chamada parada no gatilho', () => {
  const pool = new pg.Pool({ connectionString: urlDoBancoDeTeste(), max: 8 })
  const tabela = `teste_espera_${randomBytes(6).toString('hex')}`
  const PADRAO = `%insert into ${tabela}%`

  beforeAll(async () => {
    await pool.query(`create table ${tabela} (id uuid primary key)`)
  })

  afterAll(async () => {
    await pool.query(`drop table if exists ${tabela}`)
    await pool.end()
  })

  const inserir = (id: string) => pool.query(`insert into ${tabela} (id) values ($1) on conflict do nothing`, [id])

  it('só a parada no gatilho não conta; a segunda, esperando a linha dela, é a única contada', async () => {
    const id = randomUUID()
    const gatilho = new WriteBlockTrigger(pool, { tabela, evento: 'insert', quando: `new.id = '${id}'::uuid` })
    await gatilho.armar()
    try {
      const primeira = inserir(id)
      await gatilho.esperarParadas()
      expect(await contarNaTrava(pool, PADRAO)).toBe(0)
      const segunda = inserir(id)
      await esperarNaTrava(pool, PADRAO)
      expect(await contarNaTrava(pool, PADRAO)).toBe(1)
      await gatilho.soltar()
      expect((await Promise.all([primeira, segunda])).map((resultado) => resultado.rowCount)).toEqual([1, 0])
    } finally {
      await gatilho.desarmar()
    }
  })

  it('a trava consultiva que não é a do gatilho conta: a segunda chamada pode esperar numa trava do código', async () => {
    const chave = randomBytes(3).readUIntBE(0, 3)
    const segurador = await pool.connect()
    let esperando: Promise<unknown> | undefined
    try {
      await segurador.query('select pg_advisory_lock($1, $2)', [7_000_099, chave])
      esperando = pool.query(`select pg_advisory_xact_lock($1, $2) as ${tabela}`, [7_000_099, chave])
      await esperarNaTrava(pool, `%as ${tabela}%`)
      expect(await contarNaTrava(pool, `%as ${tabela}%`)).toBe(1)
    } finally {
      await segurador.query('select pg_advisory_unlock($1, $2)', [7_000_099, chave])
      segurador.release()
      await esperando
    }
  })

  it('quem já passou pelo gatilho solto e espera noutra trava conta: ainda ter a trava do gatilho não é estar parado nele', async () => {
    const id = randomUUID()
    const chave = randomBytes(3).readUIntBE(0, 3)
    const gatilho = new WriteBlockTrigger(pool, { tabela, evento: 'insert', quando: `new.id = '${id}'::uuid` })
    const segurador = await pool.connect()
    const escritor = await pool.connect()
    let esperando: Promise<unknown> | undefined
    try {
      await gatilho.armar()
      await gatilho.soltar()
      await segurador.query('select pg_advisory_lock($1, $2)', [7_000_099, chave])
      await escritor.query('begin')
      await escritor.query(`insert into ${tabela} (id) values ($1)`, [id])
      esperando = escritor.query(`select pg_advisory_xact_lock($1, $2) as depois_${tabela}`, [7_000_099, chave])
      await esperarNaTrava(pool, `%depois_${tabela}%`)
      expect(await contarNaTrava(pool, `%depois_${tabela}%`)).toBe(1)
    } finally {
      await segurador.query('select pg_advisory_unlock($1, $2)', [7_000_099, chave])
      segurador.release()
      await esperando
      await escritor.query('rollback')
      escritor.release()
      await gatilho.desarmar()
    }
  })
})
