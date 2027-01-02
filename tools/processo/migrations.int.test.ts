// O `db:gerar`, o driver do diário e o `juntar` (X9, RF9) contra um git e um `drizzle-kit` de verdade, num repositório
// temporário. O banco é do `packages/core/src/db/juntar-migrations.int.test.ts`.
import { spawnSync } from 'node:child_process'
import { symlinkSync } from 'node:fs'
import { join } from 'node:path'
import { afterAll, describe, expect, it } from 'vitest'
import { lerDiario, problemasDoDiario, snapshotDoCodigo } from '../guardas/diario-de-migrations.ts'
import {
  ambiente,
  apagarTemporarios,
  duasSpecs,
  escrever,
  escreverReserva,
  escreverTabela,
  gerarMigration,
  git,
  gravar,
  ler,
  migracaoAMao,
  pastaDeMigrations,
  publicar,
  repositorio,
  snapshotDe,
  tags,
  trazer,
} from './__fixtures__/repo-de-migrations.ts'
import { conferir, executar, gerar, juntar } from './migrations.ts'

afterAll(apagarTemporarios)

const DIARIO = 'packages/core/drizzle/meta/_journal.json'
const entradas = (raiz: string) => lerDiario(pastaDeMigrations(raiz)).entries
const gerarCalado = (raiz: string, extras: string[] = [], agora?: () => number) => gerar(raiz, extras, { saidaDoDrizzle: 'pipe', ...(agora === undefined ? {} : { agora }) })

/** A `develop` com a `0000` publicada, e a branch pedida a partir dela. */
function comBase(branch: string): string {
  const raiz = repositorio()
  gerarMigration(raiz, 'base')
  gravar(raiz, 'base')
  publicar(raiz)
  git(raiz, 'checkout', '-q', '-b', branch)
  return raiz
}

describe('RF9.3: o db:gerar', () => {
  it('numa spec, e na linha dela, dá o próximo número da reserva, no .sql, no snapshot e no diário', () => {
    const raiz = comBase('spec/a--l2')
    escreverReserva(raiz, 'a', '0007 a 0008')
    escreverTabela(raiz, 'alfa')
    expect(gerarCalado(raiz, ['--name', 'alfa'])).toEqual({ codigo: 0, texto: 'Migration 0007_alfa gerada. Leia o SQL antes do commit.' })
    expect(gerarMigration(raiz, 'beta')).toBe('0008_beta')
    expect(entradas(raiz).map(({ idx, tag }) => [idx, tag])).toEqual([[0, '0000_base'], [7, '0007_alfa'], [8, '0008_beta']])
    expect(problemasDoDiario(pastaDeMigrations(raiz))).toEqual([])
  })

  it('sem spec, dá o maior mais um, e pula a faixa que outra spec aberta reservou', () => {
    const raiz = comBase('spec/b')
    escreverReserva(raiz, 'b', '0001 a 0003')
    gravar(raiz, 'b reserva')
    const avulsa = join(raiz, '.processo', 'avulsa')
    git(raiz, 'worktree', 'add', '-q', '-b', 'correcao/x', avulsa, 'develop')
    // O `worktree add` não leva o que o git ignora.
    symlinkSync(join(raiz, 'node_modules'), join(avulsa, 'node_modules'))
    expect(gerarMigration(avulsa, 'alfa')).toBe('0004_alfa')
    expect(gerarMigration(avulsa, 'beta')).toBe('0005_beta')
  })

  it('o argumento que o drizzle-kit não aceita é recusa, com o que ele disse', () => {
    const raiz = comBase('correcao/x')
    escreverTabela(raiz, 'alfa')
    expect(gerarCalado(raiz, ['--nao-existe'])).toEqual({ codigo: 1, texto: expect.stringMatching(/o drizzle-kit não gerou a migration:[\s\S]*nao-existe/) as string })
    expect(tags(raiz)).toEqual(['0000_base'])
  })

  it('o gerar pela linha de comando leva os argumentos ao drizzle-kit', () => {
    const raiz = comBase('correcao/x')
    expect(executar(raiz, ['gerar', '--nao-existe'])).toEqual({ codigo: 1, texto: expect.stringContaining('o drizzle-kit não gerou a migration') as string })
    expect(tags(raiz)).toEqual(['0000_base'])
  })

  it('pela linha de comando, o que o drizzle-kit escreve aparece no terminal, onde ele pergunta sobre renomeação', () => {
    const raiz = comBase('correcao/x')
    escreverTabela(raiz, 'alfa')
    const feito = spawnSync(process.execPath, [join(import.meta.dirname, 'migrations.ts'), 'gerar'], { cwd: raiz, encoding: 'utf8', env: ambiente() })
    expect(feito.stdout).toContain('Your SQL migration file')
    expect(feito.stdout).toContain('Migration 0001_')
  })

  it('o esquema que o drizzle-kit não lê é erro, e não um snapshot vazio', () => {
    const raiz = comBase('correcao/x')
    escrever(raiz, 'packages/core/src/db/schema/quebrado.ts', 'export const = \n')
    expect(() => snapshotDoCodigo(raiz)).toThrow('o drizzle-kit não leu o esquema do código')
  })

  it('a spec sem reserva no tasks.md é recusada, sem gerar nada', () => {
    const raiz = comBase('spec/a')
    escreverReserva(raiz, 'a', 'nenhuma')
    escreverTabela(raiz, 'alfa')
    expect(gerarCalado(raiz)).toEqual({ codigo: 1, texto: expect.stringContaining('a spec a não reservou número de migration') as string })
    expect(tags(raiz)).toEqual(['0000_base'])
  })

  it('a reserva usada até o fim é recusada, sem gerar nada, e o último número dela ainda sai', () => {
    const raiz = comBase('spec/a')
    escreverReserva(raiz, 'a', '0001')
    expect(gerarMigration(raiz, 'alfa')).toBe('0001_alfa')
    escreverTabela(raiz, 'beta')
    expect(gerarCalado(raiz)).toEqual({ codigo: 1, texto: expect.stringContaining('a reserva 0001 de a acabou: o próximo número seria 0002') as string })
    expect(tags(raiz)).toEqual(['0000_base', '0001_alfa'])
  })

  it('sem mudança no esquema, diz e sai 0; com o prevId repetido, o drizzle-kit sai 0 sem gerar, e é recusa', () => {
    const raiz = comBase('correcao/x')
    expect(gerarCalado(raiz)).toEqual({ codigo: 0, texto: 'Nenhuma mudança no esquema: nada a gerar.' })
    migracaoAMao(raiz, '0001_repetida')
    const snapshot = { ...snapshotDe(raiz, '0000_base'), id: '11111111-1111-4111-8111-111111111111' }
    escrever(raiz, 'packages/core/drizzle/meta/0001_snapshot.json', JSON.stringify(snapshot))
    escreverTabela(raiz, 'alfa')
    const recusado = gerarCalado(raiz)
    expect(recusado.codigo).toBe(1)
    expect(recusado.texto).toMatch(/o drizzle-kit não gerou a migration:[\s\S]*collision/)
    expect(tags(raiz)).toEqual(['0000_base', '0001_repetida'])
  })

  it('o when é o do relógio, ou o último mais 1 ms quando o relógio está atrás dele', () => {
    const raiz = comBase('correcao/x')
    const ultimo = entradas(raiz)[0]?.when ?? 0
    escreverTabela(raiz, 'alfa')
    gerarCalado(raiz, [], () => ultimo + 60_000)
    escreverTabela(raiz, 'beta')
    gerarCalado(raiz, [], () => ultimo)
    expect(entradas(raiz).map((entrada) => entrada.when)).toEqual([ultimo, ultimo + 60_000, ultimo + 60_001])
  })
})

describe('RF9.4: o driver do diário', () => {
  it('no merge da develop, as entradas de quem chega ficam antes das próprias, cada uma uma vez', () => {
    const raiz = duasSpecs()
    trazer(raiz)
    expect(tags(raiz)).toEqual(['0000_base', '0004_gama', '0001_alfa', '0002_beta'])
  })

  /** Dois lados que mexem no mesmo diário, a partir de uma base com duas entradas. */
  function doisLados(daqui: (raiz: string) => void, deLa: (raiz: string) => void): { raiz: string; status: number | null } {
    const raiz = repositorio()
    migracaoAMao(raiz, '0000_base', '', 1000)
    migracaoAMao(raiz, '0001_velha', '', 2000)
    gravar(raiz, 'base')
    git(raiz, 'checkout', '-q', '-b', 'outra')
    deLa(raiz)
    gravar(raiz, 'de lá')
    git(raiz, 'checkout', '-q', 'develop')
    daqui(raiz)
    gravar(raiz, 'daqui')
    const merge = spawnSync('git', ['merge', '-q', '--no-edit', 'outra'], { cwd: raiz, encoding: 'utf8', env: ambiente() })
    return { raiz, status: merge.status }
  }

  const trocarEntrada = (raiz: string, de: string, mudanca: Record<string, unknown>) => {
    const diario = lerDiario(pastaDeMigrations(raiz))
    escrever(raiz, DIARIO, JSON.stringify({ ...diario, entries: diario.entries.map((entrada) => (entrada.tag === de ? { ...entrada, ...mudanca } : entrada)) }, null, 2))
  }
  const acrescentar = (tag: string) => (raiz: string) => {
    const diario = lerDiario(pastaDeMigrations(raiz))
    escrever(raiz, DIARIO, JSON.stringify({ ...diario, entries: [...diario.entries, { ...diario.entries[0], tag, when: 9000 }] }, null, 2))
  }

  it('a entrada que um lado renomeou não volta, e a que um lado mudou vale como ele a deixou', () => {
    const { raiz, status } = doisLados(
      (raizDaqui) => trocarEntrada(raizDaqui, '0001_velha', { tag: '0003_nova', idx: 3 }),
      (raizDeLa) => {
        trocarEntrada(raizDeLa, '0000_base', { when: 1500 })
        acrescentar('0002_de_la')(raizDeLa)
      },
    )
    expect(status).toBe(0)
    expect(entradas(raiz).map(({ tag, when }) => [tag, when])).toEqual([['0000_base', 1500], ['0002_de_la', 9000], ['0003_nova', 2000]])
  })

  it('a mesma mudança feita pelos dois lados não é conflito, e a entrada entra uma vez', () => {
    const igual = (raizDoLado: string) => {
      trocarEntrada(raizDoLado, '0000_base', { when: 1500 })
      acrescentar('0002_dos_dois')(raizDoLado)
    }
    const { raiz, status } = doisLados(
      (raizDaqui) => {
        igual(raizDaqui)
        trocarEntrada(raizDaqui, '0001_velha', { when: 2500 })
      },
      igual,
    )
    expect(status).toBe(0)
    expect(entradas(raiz).map(({ tag, when }) => [tag, when])).toEqual([['0000_base', 1500], ['0001_velha', 2500], ['0002_dos_dois', 9000]])
  })

  it('a entrada que um lado mudou e o outro não vale como mudada, dos dois lados do merge', () => {
    const { raiz, status } = doisLados(
      (raizDaqui) => trocarEntrada(raizDaqui, '0000_base', { when: 1500 }),
      acrescentar('0002_de_la'),
    )
    expect(status).toBe(0)
    expect(entradas(raiz).map(({ tag, when }) => [tag, when])).toEqual([['0000_base', 1500], ['0001_velha', 2000], ['0002_de_la', 9000]])
  })

  it('a mesma entrada mudada dos dois jeitos é conflito, com os dois diários inteiros', () => {
    const { raiz, status } = doisLados(
      (raizDaqui) => trocarEntrada(raizDaqui, '0001_velha', { when: 2500 }),
      (raizDeLa) => trocarEntrada(raizDeLa, '0001_velha', { when: 2600 }),
    )
    expect(status).not.toBe(0)
    expect(git(raiz, 'status', '--porcelain')).toContain(`UU ${DIARIO}`)
    expect(ler(raiz, DIARIO)).toMatch(/^<<<<<<< daqui[\s\S]*2500[\s\S]*^=======[\s\S]*2600[\s\S]*^>>>>>>> de lá/m)
  })

  it('o diário que não se lê é conflito, nunca resolvido com um lado só', () => {
    const { raiz, status } = doisLados(
      (raizDaqui) => escrever(raizDaqui, DIARIO, `${ler(raizDaqui, DIARIO)}}`),
      acrescentar('0002_de_la'),
    )
    expect(status).not.toBe(0)
    expect(ler(raiz, DIARIO)).toContain('0002_de_la')
    expect(ler(raiz, DIARIO)).toMatch(/^<<<<<<< daqui/m)
  })
})

describe('RF9.6: depois do juntar', () => {
  it('a guarda passa, o último snapshot tem as tabelas das duas, e o db:gerar diz que não há mudança', () => {
    const raiz = duasSpecs()
    trazer(raiz)
    expect(problemasDoDiario(pastaDeMigrations(raiz))).not.toEqual([])
    expect(juntar(raiz)).toEqual({ codigo: 0, texto: expect.stringContaining('0001_alfa → 0005_alfa, 0002_beta → 0006_beta') as string })
    expect(tags(raiz)).toEqual(['0000_base', '0004_gama', '0005_alfa', '0006_beta'])
    expect(problemasDoDiario(pastaDeMigrations(raiz))).toEqual([])
    expect(conferir(raiz)).toEqual({ codigo: 0, texto: 'Diário e reservas de migration certos.' })
    expect(Object.keys(snapshotDe(raiz, '0006_beta')['tables'] as object).sort()).toEqual(['public.alfa', 'public.base', 'public.beta', 'public.gama'])
    expect(ler(raiz, 'tasks/prd-a/tasks.md')).toContain('**Migrations reservadas:** 0005 a 0007')
    expect(gerarCalado(raiz)).toEqual({ codigo: 0, texto: 'Nenhuma mudança no esquema: nada a gerar.' })
    gravar(raiz, 'juntadas')
    expect(juntar(raiz)).toEqual({ codigo: 0, texto: 'Nada a juntar nas migrations.' })
    expect(git(raiz, 'status', '--porcelain')).toBe('')
  })
})

describe('RF9.9: as que chegaram, depois de um merge de verdade', () => {
  /** A `develop` ganha, depois de a spec `a` sair dela, uma migration que derruba uma função e renomeia um índice que a `a` refaz. */
  function comDropERename(): string {
    const raiz = repositorio()
    migracaoAMao(raiz, '0000_base', 'CREATE FUNCTION regra() RETURNS trigger AS $$ BEGIN RETURN NEW; END $$ LANGUAGE plpgsql;\nCREATE INDEX "por_nome" ON "base" ("texto");')
    gravar(raiz, 'base')
    publicar(raiz)
    git(raiz, 'checkout', '-q', '-b', 'spec/a')
    escreverReserva(raiz, 'a', '0001 a 0003')
    migracaoAMao(raiz, '0001_daqui', 'CREATE OR REPLACE FUNCTION public.regra() RETURNS trigger AS $$ BEGIN RETURN NULL; END $$ LANGUAGE plpgsql;\nDROP INDEX "por_nome";')
    gravar(raiz, 'a')
    git(raiz, 'checkout', '-q', 'develop')
    migracaoAMao(raiz, '0004_remove', 'DROP FUNCTION IF EXISTS "regra"();')
    migracaoAMao(raiz, '0005_renomeia', 'ALTER INDEX "por_nome" RENAME TO "por_nome_antigo";')
    gravar(raiz, 'develop')
    publicar(raiz)
    git(raiz, 'checkout', '-q', 'spec/a')
    trazer(raiz)
    return raiz
  }

  it('o juntar as acha pelo prevId e recusa a função removida e o índice renomeado que a própria refaz, sem mudar nada', () => {
    const raiz = comDropERename()
    const recusado = juntar(raiz)
    expect(recusado.codigo).toBe(1)
    expect(recusado.texto.split('\n').slice(1)).toEqual([
      '- 0001_daqui.sql precisa da linha "-- soma: regra de 0004_remove"',
      '- 0001_daqui.sql precisa da linha "-- soma: por_nome de 0005_renomeia"',
    ])
    expect(git(raiz, 'status', '--porcelain')).toBe('')
    expect(tags(raiz)).toEqual(['0000_base', '0004_remove', '0005_renomeia', '0001_daqui'])
  })
})
