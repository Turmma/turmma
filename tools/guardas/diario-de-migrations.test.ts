// A guarda do diário (X9, RF9.1): sobre `packages/core/drizzle/` e sobre uma pasta para cada jeito de quebrar.
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, describe, expect, it, vi } from 'vitest'
import { ambienteDoDrizzle, diferencasDoEsquema, PASTA_DAS_MIGRATIONS, problemasDoDiario, snapshotDoCodigo } from './diario-de-migrations.ts'

const RAIZ = join(import.meta.dirname, '..', '..')

const temporarios: string[] = []
afterAll(() => {
  for (const pasta of temporarios) rmSync(pasta, { recursive: true, force: true })
})

interface Item {
  idx: number
  tag: string
  when: number
  id: string
  prevId: string
  sql?: boolean
  snapshot?: boolean
  tables?: Record<string, unknown>
}

const CERTO: Item[] = [
  { idx: 0, tag: '0000_base', when: 100, id: 'a', prevId: 'zero' },
  { idx: 1, tag: '0001_alfa', when: 200, id: 'b', prevId: 'a' },
]

function pasta(itens: Item[]): string {
  const raiz = mkdtempSync(join(tmpdir(), 'diario-'))
  temporarios.push(raiz)
  mkdirSync(join(raiz, 'meta'))
  for (const item of itens) {
    if (item.sql !== false) writeFileSync(join(raiz, `${item.tag}.sql`), '')
    if (item.snapshot !== false) writeFileSync(join(raiz, 'meta', `${item.tag.slice(0, 4)}_snapshot.json`), JSON.stringify({ id: item.id, prevId: item.prevId, tables: item.tables ?? {} }))
  }
  writeFileSync(join(raiz, 'meta', '_journal.json'), JSON.stringify({ version: '7', dialect: 'postgresql', entries: itens.map(({ idx, tag, when }) => ({ idx, tag, when })) }))
  return raiz
}

const com = (mudanca: Partial<Item>): Item[] => [CERTO[0] as Item, { ...(CERTO[1] as Item), ...mudanca }]

describe('o diário de migrations do repositório', () => {
  it('tem número e when crescentes, .sql, snapshot e prevId em cada entrada, e nada fora dele', () => {
    expect(problemasDoDiario(join(RAIZ, PASTA_DAS_MIGRATIONS))).toEqual([])
  })

  it('o último snapshot é o esquema do código', () => {
    expect(diferencasDoEsquema(join(RAIZ, PASTA_DAS_MIGRATIONS), snapshotDoCodigo(RAIZ))).toEqual([])
    // O `drizzle-kit` carrega o esquema inteiro.
  }, 60_000)
})

describe('o ambiente do drizzle-kit', () => {
  it.each([
    [undefined, '--conditions=source'],
    ['--max-old-space-size=4096', '--max-old-space-size=4096 --conditions=source'],
  ])('com o NODE_OPTIONS %s, o esquema se carrega do src', (antes, depois) => {
    vi.stubEnv('NODE_OPTIONS', antes)
    try {
      expect(ambienteDoDrizzle()['NODE_OPTIONS']).toBe(depois)
    } finally {
      vi.unstubAllEnvs()
    }
  })
})

describe('RF9.1: cada jeito de quebrar é um vermelho', () => {
  it('o diário certo passa', () => {
    expect(problemasDoDiario(pasta(CERTO))).toEqual([])
  })

  it.each([
    ['when menor no fim', com({ when: 99 }), '0001_alfa: `when` que não passa o de 0000_base; o banco já migrado a pularia'],
    ['when igual', com({ when: 100 }), '0001_alfa: `when` que não passa o de 0000_base; o banco já migrado a pularia'],
    ['prevId que não é o id anterior', com({ prevId: 'outro' }), '0001_alfa: o `prevId` não é o `id` do snapshot de 0000_base'],
    ['entrada sem .sql', com({ sql: false }), '0001_alfa: falta o .sql'],
    ['entrada sem snapshot', com({ snapshot: false }), '0001_alfa: falta o snapshot'],
    ['idx que não é o número do nome', com({ idx: 5 }), '0001_alfa: o número do nome não é o `idx` 5'],
  ])('%s', (_caso, itens, problema) => {
    expect(problemasDoDiario(pasta(itens))).toEqual([problema])
  })

  it('número repetido, e número menor', () => {
    const repetido = [...CERTO, { idx: 1, tag: '0001_outra', when: 300, id: 'c', prevId: 'c' }]
    expect(problemasDoDiario(pasta(repetido))).toContain('0001_outra: número repetido ou menor que o de 0001_alfa')
    const menor = [...CERTO, { idx: 0, tag: '0000_outra', when: 300, id: 'c', prevId: 'c' }]
    expect(problemasDoDiario(pasta(menor))).toContain('0000_outra: número repetido ou menor que o de 0001_alfa')
  })

  it('o último snapshot sem a tabela que o código tem, como o que o merge deixa sem a da outra spec', () => {
    const alfa = { 'public.alfa': { name: 'alfa' } }
    const raiz = pasta(com({ tables: alfa }))
    const doCodigo = { id: 'x', prevId: 'y', tables: { ...alfa, 'public.gama': { name: 'gama' } } }
    expect(diferencasDoEsquema(raiz, doCodigo)).toEqual(['tables: public.gama'])
    expect(diferencasDoEsquema(raiz, { id: 'x', prevId: 'y', _meta: {}, tables: alfa })).toEqual([])
  })

  it('a chave que só um lado tem, e a que não é um dicionário, são acusadas pelo nome', () => {
    const raiz = pasta(CERTO)
    expect(diferencasDoEsquema(raiz, { id: 'x', prevId: 'y', tables: {}, version: '8' })).toEqual(['version'])
  })
})

describe('guarda: alvo', () => {
  it('o diário que não existe, e a pasta vazia, reprovam', () => {
    const raiz = mkdtempSync(join(tmpdir(), 'sem-diario-'))
    temporarios.push(raiz)
    expect(problemasDoDiario(raiz)).toEqual([`o diário não existe: ${join(raiz, 'meta', '_journal.json')}`])
    const vazio = pasta([])
    expect(problemasDoDiario(vazio)).toEqual([`o diário está vazio: ${join(vazio, 'meta', '_journal.json')}`])
    expect(diferencasDoEsquema(vazio, { id: 'x', prevId: 'y' })).toEqual(['o diário não tem último snapshot'])
  })
})

describe('guarda: contorno', () => {
  it('o .sql fora do diário é acusado', () => {
    const raiz = pasta(CERTO)
    writeFileSync(join(raiz, '0002_solta.sql'), '')
    expect(problemasDoDiario(raiz)).toEqual(['0002_solta.sql: .sql fora do diário'])
  })

  it('o snapshot sem entrada é acusado', () => {
    const raiz = pasta(CERTO)
    writeFileSync(join(raiz, 'meta', '0002_snapshot.json'), '{}')
    expect(problemasDoDiario(raiz)).toEqual(['meta/0002_snapshot.json: snapshot sem entrada no diário'])
  })
})
