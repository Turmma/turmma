import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:net'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import pg from 'pg'
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { migrate } from '../../packages/core/src/db/migrate.ts'
import { createLogger } from '../../packages/core/src/log/logger.ts'
import { prepararBancoDoAmbiente, type AmbienteDoBanco } from './banco-do-ambiente.ts'
import { imagensDosServicos } from './compose.ts'
import { raizRepositorio } from './executar.ts'

// O banco do ambiente contra um Postgres de verdade, num projeto do compose só deste teste, e nunca no ambiente em que ele
// roda: o que se prova é o que sobra no volume. O checkout é um repositório temporário, com diários mínimos.

const PROJETO = `educa-banco-do-ambiente-${String(process.pid)}`
const DIARIO = 'packages/core/drizzle'
const QUANDO = { inicio: 1_790_000_000_000, segunda: 1_790_000_001_000, daOutra: 1_790_000_002_000 }

interface Migration {
  tag: string
  when: number
  sql: string
}

const INICIO: Migration = { tag: '0000_inicio', when: QUANDO.inicio, sql: 'create table inicio (id integer);' }
const SEGUNDA: Migration = { tag: '0001_segunda', when: QUANDO.segunda, sql: 'create table segunda (id integer);' }
const DA_OUTRA: Migration = { tag: '0084_da_outra', when: QUANDO.daOutra, sql: 'create table da_outra (id integer);' }

function git(pasta: string, ...argumentos: string[]): void {
  const feito = spawnSync('git', ['-c', 'user.name=Teste', '-c', 'user.email=teste@teste.invalid', ...argumentos], { cwd: pasta, encoding: 'utf8' })
  if (feito.status !== 0) throw new Error(`git ${argumentos.join(' ')}: ${feito.stderr}`)
}

function gravarDiario(checkout: string, migrations: readonly Migration[]): string {
  const pasta = join(checkout, DIARIO)
  rmSync(pasta, { recursive: true, force: true })
  mkdirSync(join(pasta, 'meta'), { recursive: true })
  const entries = migrations.map(({ tag, when }) => ({ idx: Number(tag.slice(0, 4)), version: '7', when, tag, breakpoints: true }))
  writeFileSync(join(pasta, 'meta', '_journal.json'), JSON.stringify({ version: '7', dialect: 'postgresql', entries }))
  for (const { tag, sql } of migrations) writeFileSync(join(pasta, `${tag}.sql`), sql)
  return pasta
}

/**
 * Abaixo da faixa efêmera (32768 em diante), onde o sistema pode dar a porta a outra conexão entre um `down` e o `up`
 * (`tasks/correcoes/2026-09-23-porta-do-teste-na-faixa-efemera.md`), e abaixo das portas dos ambientes (23010 em diante).
 */
const PRIMEIRA_PORTA = 18_000
const ULTIMA_PORTA = 19_999

function escuta(porta: number): Promise<boolean> {
  return new Promise((resolver) => {
    const servidor = createServer()
    servidor.once('error', () => resolver(false))
    servidor.listen(porta, '127.0.0.1', () => servidor.close(() => resolver(true)))
  })
}

/** Começa num ponto que depende do processo, para duas corridas ao mesmo tempo não disputarem a mesma. */
async function portaLivre(): Promise<number> {
  for (let porta = PRIMEIRA_PORTA + (process.pid % 1_000); porta <= ULTIMA_PORTA; porta++) if (await escuta(porta)) return porta
  throw new Error('sem porta livre')
}

describe('o banco do ambiente contra o Postgres do compose', () => {
  const pasta = mkdtempSync(join(tmpdir(), 'educa-banco-do-ambiente-'))
  const raiz = join(pasta, 'spec-a')
  const arquivoDoCompose = join(pasta, 'compose.yml')
  const saida: string[] = []
  const chamadas: string[] = []
  let url: string

  const dockerCompose = (argumentos: readonly string[]) =>
    spawnSync('docker', ['compose', '--project-name', PROJETO, '-f', arquivoDoCompose, ...argumentos], { encoding: 'utf8' }).status ?? 1

  const ambiente = (numero = 1): AmbienteDoBanco => ({
    numero,
    url,
    compose: (argumentos) => {
      chamadas.push(argumentos.join(' '))
      return dockerCompose(argumentos)
    },
  })

  const preparar = (numero = 1) => prepararBancoDoAmbiente(url, { ambiente: ambiente(numero), raiz, escrever: (texto) => saida.push(texto) })

  async function sql<T extends pg.QueryResultRow>(instrucao: string): Promise<T[]> {
    const cliente = new pg.Client({ connectionString: url, connectionTimeoutMillis: 5_000 })
    await cliente.connect()
    try {
      return (await cliente.query<T>(instrucao)).rows
    } finally {
      await cliente.end()
    }
  }

  /** O banco como outro checkout o deixou: migrado pelo migrador de verdade com aquele diário, e com um dado dentro. */
  async function migradoCom(...migrations: Migration[]): Promise<void> {
    const migracoes = gravarDiario(join(pasta, 'de-quem-migrou'), migrations)
    await migrate({ url, timeoutConexaoMs: 5_000, timeoutConsultaMs: 30_000, pasta: migracoes }, createLogger({ servico: 'banco-do-ambiente-teste', nivel: 'silent' }))
    await sql('create table dado (nome text)')
  }

  const oDadoSobrou = async () => (await sql<{ existe: boolean }>("select to_regclass('public.dado') is not null as existe"))[0]?.existe

  function vezDoValidador(dona: string | null): void {
    const validacao = dona === null ? null : { dona, desde: '2027-01-02T10:00:00.000Z', commit: null }
    mkdirSync(join(raiz, '.git', 'educa'), { recursive: true })
    writeFileSync(join(raiz, '.git', 'educa', 'maquina.json'), JSON.stringify({ specs: [], espera: [], pouso: null, validacao, decisoes: [], paradas: [] }))
  }

  beforeAll(async () => {
    const porta = await portaLivre()
    url = `postgres://educa:educa@127.0.0.1:${String(porta)}/educa`
    const imagem = imagensDosServicos(readFileSync(join(raizRepositorio, 'infra/compose.yml'), 'utf8')).get('postgres') ?? ''
    // `JSON` é YAML: o volume é nomeado, para o dado sobreviver a um `down` sem `--volumes`.
    writeFileSync(
      arquivoDoCompose,
      JSON.stringify({
        services: {
          postgres: {
            image: imagem,
            environment: { POSTGRES_USER: 'educa', POSTGRES_PASSWORD: 'educa', POSTGRES_DB: 'educa' },
            ports: [`127.0.0.1:${String(porta)}:5432`],
            volumes: ['dados:/var/lib/postgresql'],
            healthcheck: { test: ['CMD', 'pg_isready', '-h', '127.0.0.1', '-U', 'educa'], interval: '1s', retries: 60 },
          },
        },
        volumes: { dados: {} },
      }),
    )
    mkdirSync(raiz)
    git(raiz, 'init', '--quiet', '--initial-branch=spec/a')
    gravarDiario(raiz, [INICIO, SEGUNDA])
    git(raiz, 'add', '.')
    git(raiz, 'commit', '--quiet', '-m', 'diário')
    // O andar da outra spec, com a 0084 dela, e um andar sem a pasta das migrations.
    git(raiz, 'worktree', 'add', '--quiet', '-b', 'spec/b', join(pasta, 'spec-b'))
    gravarDiario(join(pasta, 'spec-b'), [INICIO, SEGUNDA, DA_OUTRA])
    git(raiz, 'worktree', 'add', '--quiet', '-b', 'sem-migrations', join(pasta, 'sem-migrations'))
    rmSync(join(pasta, 'sem-migrations', 'packages'), { recursive: true })
    expect(dockerCompose(['up', '--detach', '--wait', 'postgres'])).toBe(0)
  })

  beforeEach(async () => {
    saida.length = 0
    chamadas.length = 0
    vezDoValidador(null)
    git(raiz, 'checkout', '--quiet', 'spec/a')
    expect(dockerCompose(['up', '--detach', '--wait', 'postgres'])).toBe(0)
    await sql('drop schema if exists drizzle cascade')
    await sql('drop schema public cascade')
    await sql('create schema public')
  })

  afterAll(() => {
    dockerCompose(['down', '--volumes', '--remove-orphans'])
    rmSync(pasta, { recursive: true, force: true })
  })

  it('banco sem a tabela das migrations é mantido, com os dados', async () => {
    await sql('create table dado (nome text)')

    await preparar()

    expect(await oDadoSobrou()).toBe(true)
    expect(saida).toEqual([])
  })

  it('aplicadas que são o começo do diário: mantido, com os dados', async () => {
    await migradoCom(INICIO)

    await preparar()

    expect(await oDadoSobrou()).toBe(true)
    expect(saida).toEqual([])
    expect(chamadas).toEqual(['up --detach --wait postgres'])
  })

  it('o diário inteiro já aplicado: mantido, com os dados', async () => {
    await migradoCom(INICIO, SEGUNDA)

    await preparar()

    expect(await oDadoSobrou()).toBe(true)
    expect(saida).toEqual([])
  })

  it('banco com a migration de outra spec é recriado com os volumes, e a saída diz qual', async () => {
    await migradoCom(INICIO, SEGUNDA, DA_OUTRA)

    await preparar()

    expect(saida).toEqual(['Banco do ambiente 1 recriado: ele tinha a 0084, que não está no diário deste checkout.\n'])
    expect(await oDadoSobrou()).toBe(false)
    expect((await sql<{ existe: boolean }>("select to_regclass('drizzle.__drizzle_migrations') is not null as existe"))[0]?.existe).toBe(false)
    expect(chamadas).toEqual(['up --detach --wait postgres', 'down --volumes --remove-orphans', 'up --detach --wait postgres'])
  })

  it('a mesma migration com outro SQL é outra: recriado', async () => {
    await migradoCom(INICIO, { ...SEGUNDA, sql: 'create table segunda (id bigint);' })

    await preparar()

    expect(saida).toEqual(['Banco do ambiente 1 recriado: ele tinha a 0001, que não está no diário deste checkout.\n'])
    expect(await oDadoSobrou()).toBe(false)
  })

  it('o mesmo SQL com outro `when`, como depois do `juntar`: recriado, e sem andar que a tenha a saída diz o instante', async () => {
    await migradoCom(INICIO, { ...SEGUNDA, when: QUANDO.segunda + 5 })

    await preparar()

    expect(saida).toEqual([`Banco do ambiente 1 recriado: ele tinha uma migration de ${new Date(QUANDO.segunda + 5).toISOString()}, que não está no diário deste checkout.\n`])
    expect(await oDadoSobrou()).toBe(false)
  })

  it('o `down` que falha é erro, e a saída não diz que recriou', async () => {
    await migradoCom(INICIO, SEGUNDA, DA_OUTRA)
    const semDown: AmbienteDoBanco = { ...ambiente(), compose: vi.fn((argumentos: readonly string[]) => (argumentos[0] === 'down' ? 1 : dockerCompose(argumentos))) }

    await expect(prepararBancoDoAmbiente(url, { ambiente: semDown, raiz, escrever: (texto) => saida.push(texto) })).rejects.toThrow('docker compose down --volumes --remove-orphans')

    expect(saida).toEqual([])
    expect(await oDadoSobrou()).toBe(true)
  })

  it('ambiente 0 com a vez do Validador de outra spec: recusa antes de qualquer `docker`, e o banco dela fica', async () => {
    await migradoCom(INICIO, SEGUNDA, DA_OUTRA)
    vezDoValidador('b')

    await expect(preparar(0)).rejects.toThrow('Banco do ambiente 0 recusado: o Validador está com b desde 2027-01-02T10:00:00.000Z.')

    expect(chamadas).toEqual([])
    expect(await oDadoSobrou()).toBe(true)
    // No térreo, numa branch que não é de spec nem de correção, a vez é de outra do mesmo jeito.
    git(raiz, 'checkout', '--quiet', '-B', 'develop')
    await expect(preparar(0)).rejects.toThrow('o Validador está com b')
    // E a linha de outra spec.
    git(raiz, 'checkout', '--quiet', '-B', 'spec/a--l2')
    await expect(preparar(0)).rejects.toThrow('o Validador está com b')
    expect(chamadas).toEqual([])
  })

  it.each([
    { quem: 'ninguém, sem vez tomada', branch: 'spec/a', vez: null, numero: 0 },
    { quem: 'a própria spec', branch: 'spec/a', vez: 'a', numero: 0 },
    { quem: 'uma linha da própria spec', branch: 'spec/a--l2', vez: 'a', numero: 0 },
    { quem: 'a própria correção avulsa', branch: 'correcao/x', vez: 'x', numero: 0 },
    { quem: 'outra spec, num ambiente que não é o 0', branch: 'spec/a', vez: 'b', numero: 2 },
  ])('a vez do Validador não recusa $quem', async ({ branch, vez, numero }) => {
    git(raiz, 'checkout', '--quiet', '-B', branch)
    await migradoCom(INICIO)
    vezDoValidador(vez)

    await preparar(numero)

    expect(chamadas).toEqual(['up --detach --wait postgres'])
    expect(await oDadoSobrou()).toBe(true)
  })

  it('registro da máquina que não se lê é recusa no ambiente 0, antes de qualquer `docker`', async () => {
    writeFileSync(join(raiz, '.git', 'educa', 'maquina.json'), '{')

    await expect(preparar(0)).rejects.toThrow('não se lê')

    expect(chamadas).toEqual([])
  })
})
