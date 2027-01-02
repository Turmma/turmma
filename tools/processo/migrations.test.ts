// As recusas e as contas das migrations de duas specs (X9, RF9), sem o `drizzle-kit`: as migrations são escritas à mão e o
// esquema do código entra dado. O que roda o `drizzle-kit` de verdade está em `migrations.int.test.ts`, e o banco, em
// `packages/core/src/db/juntar-migrations.int.test.ts`.
import { spawnSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { afterAll, describe, expect, it, vi } from 'vitest'
import { lerDiario } from '../guardas/diario-de-migrations.ts'
import {
  apagarTemporarios,
  escrever,
  escreverReserva,
  git,
  gravar,
  ler,
  migracaoAMao,
  pastaDeMigrations,
  pastaTemporaria,
  publicar,
  repositorio,
  snapshotDe,
  tags,
  trazer,
} from './__fixtures__/repo-de-migrations.ts'
import { conferir, executar, juntar, objetosRefeitos, primeiroLivre, somasQueFaltam } from './migrations.ts'

// Cada caso sobe `git` várias vezes: passa dos 5 s do padrão com a máquina carregada.
vi.setConfig({ testTimeout: 60_000 })
afterAll(apagarTemporarios)

const RAIZ = join(import.meta.dirname, '..', '..')
const DIARIO = 'packages/core/drizzle/meta/_journal.json'
const doCodigo = () => ({ id: 'do-codigo', prevId: 'do-codigo', tables: { marca: 'do código' } })
const juntarSemDrizzle = (raiz: string) => juntar(raiz, { snapshot: doCodigo })
const entradas = (raiz: string) => lerDiario(pastaDeMigrations(raiz)).entries
const lista = (funcionalidade: string) => `tasks/prd-${funcionalidade}/tasks.md`

interface Cenario {
  branch?: string
  reserva?: string | null
  proprias?: [string, string][]
  chegadas?: [string, string][]
}

/** A `develop` com a `0000`; a branch com as próprias, geradas antes das que chegam; e o merge da `develop` nela. */
function cenario({ branch = 'spec/a', reserva = '0001 a 0003', proprias = [['0001_alfa', ''], ['0002_beta', '']], chegadas = [['0004_gama', '']] }: Cenario = {}): string {
  const raiz = repositorio()
  migracaoAMao(raiz, '0000_base', '', 1000)
  gravar(raiz, 'base')
  publicar(raiz)
  git(raiz, 'checkout', '-q', '-b', branch)
  if (reserva !== null) escreverReserva(raiz, 'a', reserva)
  for (const [indice, [tag, sql]] of proprias.entries()) migracaoAMao(raiz, tag, sql, 2000 + indice)
  gravar(raiz, 'próprias')
  git(raiz, 'checkout', '-q', 'develop')
  for (const [indice, [tag, sql]] of chegadas.entries()) migracaoAMao(raiz, tag, sql, 5000 + indice)
  gravar(raiz, 'chegadas')
  publicar(raiz)
  git(raiz, 'checkout', '-q', branch)
  trazer(raiz)
  return raiz
}

/** Outra spec aberta, com andar e reserva. */
function outraSpec(raiz: string, funcionalidade: string, reserva: string): void {
  const andar = join(pastaTemporaria('andar-'), funcionalidade)
  git(raiz, 'worktree', 'add', '-q', '-b', `spec/${funcionalidade}`, andar, 'develop')
  escreverReserva(andar, funcionalidade, reserva)
}

const recusado = (trecho: string) => ({ codigo: 1, texto: expect.stringContaining(trecho) as string })
const intacto = (raiz: string) => expect(git(raiz, 'status', '--porcelain', '--untracked-files=all', '--', 'packages', 'tasks')).toBe('')

describe('o primeiro número livre das faixas das outras specs', () => {
  const outras = [{ de: 5, ate: 7 }, { de: 8, ate: 9 }]

  it.each([
    [4, 1, 4],
    [5, 1, 10],
    [9, 1, 10],
    [10, 1, 10],
    [3, 2, 3],
    [4, 2, 10],
  ])('de %i em diante, um bloco de %i começa em %i', (aPartir, largura, esperado) => {
    expect(primeiroLivre(aPartir, largura, outras)).toBe(esperado)
  })
})

describe('o que conta como refazer', () => {
  it.each([
    ['restrição criada', 'ALTER TABLE "nota" ADD CONSTRAINT "valida" CHECK (1 > 0);', ['nota.valida']],
    ['restrição derrubada', 'ALTER TABLE "nota" DROP CONSTRAINT "valida";', ['nota.valida']],
    ['restrição derrubada com IF EXISTS, no esquema public', 'alter table if exists only public.nota drop constraint if exists valida;', ['nota.valida']],
    ['restrição renomeada', 'ALTER TABLE "nota" RENAME CONSTRAINT "valida" TO "valida_nova";', ['nota.valida', 'nota.valida_nova']],
    ['duas na mesma instrução, com ponto e vírgula num texto entre elas', 'ALTER TABLE "nota" ADD CONSTRAINT "b" CHECK (x <> \'um;dois\'), DROP CONSTRAINT "a";', ['nota.a', 'nota.b']],
    ['nome entre aspas com dois hifens, que não é comentário', 'ALTER TABLE "nota" DROP CONSTRAINT "a--b";', ['nota.a--b']],
    ['índice criado', 'CREATE INDEX "por_nome" ON "nota" ("nome");', ['por_nome']],
    ['índice único, concorrente e com IF NOT EXISTS', 'CREATE UNIQUE INDEX CONCURRENTLY IF NOT EXISTS por_nome ON nota (nome);', ['por_nome']],
    ['índice derrubado', 'DROP INDEX CONCURRENTLY IF EXISTS "por_nome";', ['por_nome']],
    ['índice renomeado', 'ALTER INDEX "por_nome" RENAME TO "por_nome_2";', ['por_nome', 'por_nome_2']],
    ['função criada', 'CREATE FUNCTION Regra() RETURNS trigger AS $$ BEGIN RETURN NEW; END $$ LANGUAGE plpgsql;', ['regra']],
    ['função trocada, com o esquema', 'CREATE OR REPLACE FUNCTION public."Regra"() RETURNS int AS $$ SELECT 1 $$ LANGUAGE sql;', ['Regra']],
    ['função derrubada', 'DROP FUNCTION regra();', ['regra']],
    ['função renomeada', 'ALTER FUNCTION regra(uuid, text) RENAME TO regra_velha;', ['regra', 'regra_velha']],
    ['gatilho criado', 'CREATE TRIGGER "da_escola" BEFORE UPDATE OF "x" ON "nota" FOR EACH ROW EXECUTE FUNCTION f();', ['nota.da_escola']],
    ['gatilho de restrição, em várias linhas', 'CREATE CONSTRAINT TRIGGER "da_escola"\n  AFTER INSERT ON "nota"\n  FOR EACH ROW EXECUTE FUNCTION f();', ['nota.da_escola']],
    ['gatilho trocado', 'CREATE OR REPLACE TRIGGER da_escola BEFORE INSERT ON nota FOR EACH ROW EXECUTE FUNCTION f();', ['nota.da_escola']],
    ['gatilho derrubado', 'DROP TRIGGER IF EXISTS "da_escola" ON "nota";', ['nota.da_escola']],
    ['gatilho renomeado', 'ALTER TRIGGER "da_escola" ON "nota" RENAME TO "outro";', ['nota.da_escola', 'nota.outro']],
    ['a instrução inteira num texto, dentro de DO', "DO $$ BEGIN EXECUTE 'DROP INDEX por_nome;'; END $$;", ['por_nome']],
    ['duas instruções separadas só pela marca do drizzle', 'DROP INDEX "a"--> statement-breakpoint\nALTER TABLE "nota" DROP CONSTRAINT "b"', ['a', 'nota.b']],
  ])('%s', (_caso, sql, objetos) => {
    expect([...objetosRefeitos(sql)].sort()).toEqual([...objetos].sort())
  })

  it.each([
    ['comentário de linha', '-- DROP INDEX "por_nome";'],
    ['comentário de bloco', '/* DROP INDEX "por_nome"; */'],
    ['validar a restrição não a refaz', 'ALTER TABLE "nota" VALIDATE CONSTRAINT "valida";'],
    ['coluna nova', 'ALTER TABLE "nota" ADD COLUMN "x" text;'],
    ['tabela nova, com a restrição dentro', 'CREATE TABLE "nota" ("id" uuid, CONSTRAINT "valida" CHECK (1 > 0));'],
    ['restrição de domínio, que não é de tabela', 'ALTER DOMAIN preco ADD CONSTRAINT positivo CHECK (VALUE > 0);'],
  ])('não conta: %s', (_caso, sql) => {
    expect([...objetosRefeitos(sql)]).toEqual([])
  })
})

describe('RF9.8: a linha -- soma: cita a última que refez o objeto', () => {
  const chegaram = [
    { tag: '0004_um', sql: 'ALTER TABLE "nota" ADD CONSTRAINT "valida" CHECK (1 > 0);' },
    { tag: '0005_dois', sql: 'ALTER TABLE "nota" DROP CONSTRAINT "valida";' },
  ]
  const propria = (soma: string) => [{ tag: '0001_daqui', sql: `${soma}\nALTER TABLE "nota" ADD CONSTRAINT "valida" CHECK (2 > 0);` }]
  const falta = ['0001_daqui.sql precisa da linha "-- soma: nota.valida de 0005_dois"']

  it.each(['-- soma: nota.valida de 0005_dois', '-- soma: nota.valida de 0005_dois.sql  '])('a certa passa: %s', (soma) => {
    expect(somasQueFaltam(propria(soma), chegaram)).toEqual([])
  })

  it.each([
    ['sem a linha', ''],
    ['uma anterior', '-- soma: nota.valida de 0004_um'],
    ['outro objeto', '-- soma: nota.outra de 0005_dois'],
    ['o mesmo nome noutra tabela', '-- soma: prova.valida de 0005_dois'],
    ['sem a tabela', '-- soma: valida de 0005_dois'],
    ['a linha no meio de outra', '-- veja: -- soma: nota.valida de 0005_dois'],
  ])('recusa %s', (_caso, soma) => {
    expect(somasQueFaltam(propria(soma), chegaram)).toEqual(falta)
  })

  it('o que a própria refaz e nenhuma que chegou refez não pede nada', () => {
    expect(somasQueFaltam([{ tag: '0001_daqui', sql: 'DROP INDEX "so_meu";' }], chegaram)).toEqual([])
  })
})

describe('RF9.7: o juntar recusa, sem mudar nada', () => {
  it.each([
    ['a mesma restrição', 'ALTER TABLE "nota" DROP CONSTRAINT "valida";', 'nota.valida'],
    ['o mesmo índice', 'DROP INDEX "por_nome";', 'por_nome'],
    ['a mesma função', 'CREATE OR REPLACE FUNCTION regra() RETURNS int AS $$ SELECT 1 $$ LANGUAGE sql;', 'regra'],
    ['o mesmo gatilho', 'DROP TRIGGER "da_escola" ON "nota";', 'nota.da_escola'],
  ])('%s refeito pelas duas, sem -- soma:', (_caso, sql, objeto) => {
    const raiz = cenario({ proprias: [['0001_alfa', sql]], chegadas: [['0004_gama', sql]] })
    expect(juntarSemDrizzle(raiz)).toEqual(recusado(`0001_alfa.sql precisa da linha "-- soma: ${objeto} de 0004_gama"`))
    intacto(raiz)
  })

  it('a migration, o snapshot e o diário com alteração sem commit', () => {
    const raiz = cenario()
    escrever(raiz, 'packages/core/drizzle/0001_alfa.sql', 'DROP TABLE x;')
    expect(juntarSemDrizzle(raiz)).toEqual(recusado('packages/core/drizzle/ tem alteração sem commit'))
    expect(tags(raiz)).toEqual(['0000_base', '0004_gama', '0001_alfa', '0002_beta'])
  })

  it('a própria que já está na develop do GitHub, mesmo com a origin/develop daqui atrasada', () => {
    const raiz = cenario()
    const remoto = pastaTemporaria('remoto-')
    git(remoto, 'init', '-q', '--bare')
    git(raiz, 'remote', 'add', 'origin', remoto)
    git(raiz, 'push', '-q', 'origin', 'HEAD:refs/heads/develop')
    publicar(raiz)
    expect(juntarSemDrizzle(raiz)).toEqual(recusado('0001_alfa, 0002_beta já está na develop do GitHub'))
    intacto(raiz)
  })

  it.each(['refs/heads/develop', 'refs/remotes/origin/develop'])('sem a %s, não se sabe o que foi publicado', (ref) => {
    const raiz = cenario()
    git(raiz, 'update-ref', '-d', ref)
    expect(juntarSemDrizzle(raiz)).toEqual(recusado('não há `develop` e `origin/develop`'))
    intacto(raiz)
  })

  it('a develop que ainda não foi trazida', () => {
    const raiz = cenario()
    git(raiz, 'checkout', '-q', 'develop')
    migracaoAMao(raiz, '0007_depois', '', 9000)
    gravar(raiz, 'mais uma')
    git(raiz, 'checkout', '-q', 'spec/a')
    expect(juntarSemDrizzle(raiz)).toEqual(recusado('a develop tem 0007_depois, que não está aqui: traga a develop antes'))
    intacto(raiz)
  })

  it('a própria gerada sobre um snapshot que a develop não tem', () => {
    const raiz = cenario()
    escrever(raiz, 'packages/core/drizzle/meta/0001_snapshot.json', JSON.stringify({ ...snapshotDe(raiz, '0001_alfa'), prevId: 'nenhum' }))
    gravar(raiz, 'prevId quebrado')
    expect(juntarSemDrizzle(raiz)).toEqual(recusado('a 0001_alfa foi gerada sobre um snapshot que não está no diário da develop'))
    intacto(raiz)
  })
})

describe('o juntar, parte A: numera, data, encadeia, acerta a reserva e diz onde o nome antigo aparece', () => {
  it('as próprias vão depois das que chegaram, com when, id e prevId novos, e só a última leva o esquema do código', () => {
    const agora = Date.now()
    const raiz = cenario()
    git(raiz, 'checkout', '-q', 'develop')
    const diario = lerDiario(pastaDeMigrations(raiz))
    escrever(raiz, DIARIO, JSON.stringify({ ...diario, entries: diario.entries.map((entrada) => (entrada.tag === '0004_gama' ? { ...entrada, when: agora - 1000 } : entrada)) }, null, 2))
    gravar(raiz, 'data de hoje')
    publicar(raiz)
    git(raiz, 'checkout', '-q', 'spec/a')
    trazer(raiz)
    const antigas = ['0001_alfa', '0002_beta'].map((tag) => snapshotDe(raiz, tag))

    expect(juntarSemDrizzle(raiz).codigo).toBe(0)

    expect(entradas(raiz).map(({ idx, tag }) => [idx, tag])).toEqual([[0, '0000_base'], [4, '0004_gama'], [5, '0005_alfa'], [6, '0006_beta']])
    expect(entradas(raiz).slice(2).map((entrada) => entrada.when)).toEqual([agora - 999, agora - 998])
    expect(Math.max(...entradas(raiz).map((entrada) => entrada.when))).toBeLessThanOrEqual(Date.now())
    const [gama, alfa, beta] = ['0004_gama', '0005_alfa', '0006_beta'].map((tag) => snapshotDe(raiz, tag))
    expect([alfa?.prevId, beta?.prevId]).toEqual([gama?.id, alfa?.id])
    expect(antigas.map((snapshot) => snapshot.id)).not.toContain(alfa?.id)
    expect(antigas.map((snapshot) => snapshot.id)).not.toContain(beta?.id)
    expect(alfa?.['tables']).toBeUndefined()
    expect(beta?.['tables']).toEqual({ marca: 'do código' })
    expect(beta?._meta).toEqual({ de: '0002_beta' })
    const antigos = ['0001_alfa.sql', '0002_beta.sql', 'meta/0001_snapshot.json', 'meta/0002_snapshot.json']
    expect(antigos.filter((arquivo) => existsSync(join(pastaDeMigrations(raiz), arquivo)))).toEqual([])
  })

  it('o número novo de uma que é o antigo de outra não apaga nenhuma', () => {
    const raiz = cenario({ reserva: '0003 a 0006', proprias: [['0003_um', 'um'], ['0006_dois', 'dois']], chegadas: [['0005_gama', '']] })
    expect(juntarSemDrizzle(raiz).codigo).toBe(0)
    expect(tags(raiz)).toEqual(['0000_base', '0005_gama', '0006_um', '0007_dois'])
    expect(['0006_um', '0007_dois'].map((tag) => ler(raiz, `packages/core/drizzle/${tag}.sql`))).toEqual(['um', 'dois'])
    expect(snapshotDe(raiz, '0007_dois').prevId).toBe(snapshotDe(raiz, '0006_um').id)
  })

  it('diz onde o nome antigo aparece, fora das migrations, e acerta a linha da reserva', () => {
    const raiz = cenario()
    escrever(raiz, 'packages/core/src/db/caso.test.ts', "const DA_TAREFA = '0001_alfa'\n")
    gravar(raiz, 'um teste cita a migration')
    const { texto } = juntarSemDrizzle(raiz)
    expect(texto.split('\n')).toEqual([
      'Juntadas depois da develop: 0001_alfa → 0005_alfa, 0002_beta → 0006_beta.',
      'Reserva de a no tasks.md: 0005 a 0007.',
      'O nome antigo ainda aparece em:',
      "packages/core/src/db/caso.test.ts:1:const DA_TAREFA = '0001_alfa'",
    ])
    expect(ler(raiz, lista('a'))).toBe('# Tarefas\n\n**Migrations reservadas:** 0005 a 0007\n')
  })

  it('a reserva nova pula a faixa da outra spec, com a largura da antiga', () => {
    const raiz = cenario()
    outraSpec(raiz, 'b', '0007 a 0008')
    juntarSemDrizzle(raiz)
    expect(tags(raiz)).toEqual(['0000_base', '0004_gama', '0009_alfa', '0010_beta'])
    expect(ler(raiz, lista('a'))).toContain('0009 a 0011')
  })

  it('mais próprias que a largura da reserva: a nova cabe todas', () => {
    const raiz = cenario({ reserva: '0001' })
    expect(juntarSemDrizzle(raiz).texto).toBe('Juntadas depois da develop: 0001_alfa → 0005_alfa, 0002_beta → 0006_beta.\nReserva de a no tasks.md: 0005 a 0006.')
    expect(ler(raiz, lista('a'))).toContain('0005 a 0006')
  })

  it('a própria que já está depois fica com o número, e só a data e o encadeamento mudam', () => {
    const raiz = cenario({ reserva: '0007 a 0009', proprias: [['0007_alfa', '']] })
    // Quem não mudou de nome não é procurado, mesmo citado.
    escrever(raiz, 'packages/core/src/db/caso.test.ts', "const DA_TAREFA = '0007_alfa'\n")
    gravar(raiz, 'um teste cita a migration')
    expect(juntarSemDrizzle(raiz)).toEqual({ codigo: 0, texto: 'Juntadas depois da develop: 0007_alfa.' })
    expect(entradas(raiz).map(({ tag, when }) => [tag, when])).toEqual([['0000_base', 1000], ['0004_gama', 5000], ['0007_alfa', 5001]])
    expect(ler(raiz, lista('a'))).toContain('0007 a 0009')
  })

  it.each([
    ['com a faixa até 0009, o fim fica', '0003 a 0009', '0007 a 0009'],
    ['com a faixa que a develop já passou, ela vai até a última própria', '0001 a 0003', '0007'],
  ])('a reserva que a develop alcançou sobe para a própria que fica: %s', (_caso, reserva, nova) => {
    const raiz = cenario({ reserva, proprias: [['0007_alfa', '']] })
    juntarSemDrizzle(raiz)
    expect(tags(raiz).at(-1)).toBe('0007_alfa')
    expect(ler(raiz, lista('a'))).toBe(`# Tarefas\n\n**Migrations reservadas:** ${nova}\n`)
  })

  it('a própria na faixa de outra spec é renumerada, mesmo sem nada ter chegado', () => {
    const raiz = cenario({ branch: 'correcao/x', reserva: null, proprias: [['0001_alfa', '']], chegadas: [] })
    outraSpec(raiz, 'b', '0001 a 0003')
    expect(juntarSemDrizzle(raiz).codigo).toBe(0)
    expect(tags(raiz)).toEqual(['0000_base', '0004_alfa'])
  })

  it('RF9.10: sem spec, pula a faixa que outra spec reservou acima da develop', () => {
    const raiz = cenario({ branch: 'correcao/x', reserva: null })
    outraSpec(raiz, 'b', '0005 a 0007')
    juntarSemDrizzle(raiz)
    expect(tags(raiz)).toEqual(['0000_base', '0004_gama', '0008_alfa', '0009_beta'])
  })

  it('sem própria e com a reserva alcançada pela develop, só a reserva muda', () => {
    const raiz = cenario({ proprias: [] })
    expect(juntarSemDrizzle(raiz)).toEqual({ codigo: 0, texto: 'Nada a juntar nas migrations.\nReserva de a no tasks.md: 0005 a 0007.' })
    expect(tags(raiz)).toEqual(['0000_base', '0004_gama'])
  })

  it.each([
    ['sem própria', [] as [string, string][]],
    ['com a própria já no lugar', [['0005_alfa', '']] as [string, string][]],
  ])('sem nada que chegou, %s: nada muda', (_caso, proprias) => {
    const raiz = cenario({ reserva: '0005 a 0007', proprias, chegadas: [] })
    expect(juntarSemDrizzle(raiz)).toEqual({ codigo: 0, texto: 'Nada a juntar nas migrations.' })
    intacto(raiz)
  })
})

describe('RF9.2: o conferir', () => {
  /** O branch `spec/a` com a reserva, sobre uma `develop` cuja última é a `0004`. */
  function comReserva(reserva: string): string {
    return cenario({ reserva, proprias: [] })
  }
  const CERTO = { codigo: 0, texto: 'Diário e reservas de migration certos.' }

  it('a faixa cruzada com a de outra spec é recusada, e a vizinha passa', () => {
    const raiz = comReserva('0005 a 0007')
    outraSpec(raiz, 'b', '0008 a 0009')
    expect(conferir(raiz)).toEqual(CERTO)
    outraSpec(raiz, 'c', '0007')
    expect(conferir(raiz)).toEqual(recusado('faixa cruzada: a (0005 a 0007) e c (0007)'))
  })

  it('a faixa que a develop alcançou é recusada, com o comando', () => {
    expect(conferir(comReserva('0004 a 0006'))).toEqual(recusado('a reserva 0004 a 0006 está abaixo da última da develop (0004): rode `node tools/processo/migrations.ts juntar`'))
    expect(conferir(comReserva('0005 a 0006'))).toEqual(CERTO)
  })

  it('sem reserva, a faixa cruzada entre duas outras specs também é recusada', () => {
    const raiz = cenario({ branch: 'correcao/x', reserva: null, proprias: [] })
    outraSpec(raiz, 'b', '0005 a 0007')
    expect(conferir(raiz)).toEqual(CERTO)
    outraSpec(raiz, 'c', '0007')
    // A ordem dos dois andares na lista do git não é fixa.
    const { codigo, texto } = conferir(raiz)
    expect(codigo).toBe(1)
    expect(texto).toMatch(/faixa cruzada: (b \(0005 a 0007\) e c \(0007\)|c \(0007\) e b \(0005 a 0007\))/)
  })

  it('a faixa alcançada pela develop e cruzada sai com os dois problemas', () => {
    const raiz = comReserva('0002 a 0004')
    outraSpec(raiz, 'b', '0003')
    const { texto } = conferir(raiz)
    expect(texto).toContain('faixa cruzada: a (0002 a 0004) e b (0003)')
    expect(texto).toContain('a reserva 0002 a 0004 está abaixo da última da develop (0004)')
  })

  it.each(['develop', 'origin/develop'])('vale a última da %s, mesmo com a outra atrasada', (ref) => {
    const raiz = comReserva('0005 a 0007')
    git(raiz, 'checkout', '-q', '-b', 'adiante', 'develop')
    migracaoAMao(raiz, '0005_outra', '', 9000)
    gravar(raiz, 'adiante')
    git(raiz, 'update-ref', ref === 'develop' ? 'refs/heads/develop' : 'refs/remotes/origin/develop', 'adiante')
    git(raiz, 'checkout', '-q', 'spec/a')
    expect(conferir(raiz)).toEqual(recusado('abaixo da última da develop (0005)'))
  })

  const tarefa = (previstos: string) => `# Tarefa\n\n## Contexto necessário\n\nNada aqui altera \`packages/core/drizzle/\`.\n\n## Arquivos previstos\n\n|Arquivo|Novo ou alterado|\n|---|---|\n|\`${previstos}\`|alterado|\n`

  it('sem reserva e com tarefa que prevê migration é recusa, e a tarefa que só a cita no contexto passa', () => {
    const raiz = comReserva('nenhuma')
    escrever(raiz, 'tasks/prd-a/1_task.md', tarefa('tools/processo/migrations.ts'))
    expect(conferir(raiz)).toEqual(CERTO)
    escrever(raiz, 'tasks/prd-a/2_task.md', tarefa('packages/core/drizzle/'))
    expect(conferir(raiz)).toEqual(recusado('2_task.md prevê migration, e o tasks.md não reserva número'))
    expect(conferir(raiz).texto).not.toContain('1_task.md')
  })

  it('a spec sem tasks.md nenhum, e sem a origin/develop, passa com o diário certo', () => {
    const semLista = cenario({ reserva: null, proprias: [], chegadas: [] })
    expect(conferir(semLista)).toEqual(CERTO)
    const semRef = comReserva('0005 a 0007')
    git(semRef, 'update-ref', '-d', 'refs/remotes/origin/develop')
    expect(conferir(semRef)).toEqual(CERTO)
  })

  it('o diário quebrado é recusado, numa correção também', () => {
    const raiz = cenario({ branch: 'correcao/x', reserva: null })
    expect(conferir(raiz)).toEqual(recusado('0001_alfa: número repetido ou menor que o de 0004_gama'))
  })

  it('a reserva que não se lê é recusa', () => {
    expect(conferir(comReserva('0005 até 0007'))).toEqual(recusado('reserva de migrations ilegível'))
  })
})

describe('o comando', () => {
  it.each([[[]], [['aplicar']]])('%j mostra o uso e sai 1', (argumentos) => {
    expect(executar(RAIZ, argumentos)).toEqual(recusado('use `gerar [argumentos do drizzle-kit]`, `conferir` ou `juntar`'))
  })

  it('chamado pela linha de comando, escreve o resultado e sai com o código dele', () => {
    const feito = spawnSync(process.execPath, [join(RAIZ, 'tools/processo/migrations.ts')], { cwd: RAIZ, encoding: 'utf8' })
    expect({ codigo: feito.status, texto: feito.stdout }).toEqual({ codigo: 1, texto: 'RECUSADO: use `gerar [argumentos do drizzle-kit]`, `conferir` ou `juntar`\n' })
  })

  it('conferir e juntar chegam aos seus comandos, e o erro de leitura sai como recusa', () => {
    const raiz = cenario({ reserva: '0005 a 0007', proprias: [], chegadas: [] })
    expect(executar(raiz, ['conferir']).texto).toBe('Diário e reservas de migration certos.')
    expect(executar(raiz, ['juntar']).texto).toBe('Nada a juntar nas migrations.')
    escrever(raiz, DIARIO, 'quebrado')
    expect(executar(raiz, ['gerar'])).toEqual(recusado('is not valid JSON'))
  })
})

describe('parte E: o juntar está escrito onde se procura', () => {
  it.each(['docs/guia-do-desenvolvedor.md', 'README.md'])('o %s cita o comando inteiro', (documento) => {
    expect(readFileSync(join(RAIZ, documento), 'utf8')).toContain('node tools/processo/migrations.ts juntar')
  })

  it('o db:gerar é o gerar daqui', () => {
    const { scripts } = JSON.parse(readFileSync(join(RAIZ, 'package.json'), 'utf8')) as { scripts: Record<string, string> }
    expect(scripts['db:gerar']).toBe('node tools/processo/migrations.ts gerar')
  })
})
