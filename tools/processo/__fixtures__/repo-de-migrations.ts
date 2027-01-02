// O repositório temporário dos testes de migration (X9, RF9): um git de verdade, com o driver do diário que o `prepare` grava,
// um esquema de brinquedo e o `node_modules` desta árvore, para o `drizzle-kit` rodar sobre ele. Nada toca
// `packages/core/drizzle/` do repositório.
import { execFileSync } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { cpSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { caminhoDoDiario, caminhoDoSnapshot, lerDiario, numeroDe, PASTA_DAS_MIGRATIONS, type Snapshot } from '../../guardas/diario-de-migrations.ts'
import { gerar } from '../migrations.ts'

const RAIZ = join(import.meta.dirname, '..', '..', '..')
const DRIVER = 'tools/processo/git-hooks/juncao-de-documento.ts'
const ZERO = '00000000-0000-0000-0000-000000000000'

const temporarios: string[] = []

export function apagarTemporarios(): void {
  for (const pasta of temporarios.splice(0)) rmSync(pasta, { recursive: true, force: true })
}

export function pastaTemporaria(prefixo: string): string {
  const pasta = realpathSync(mkdtempSync(join(tmpdir(), prefixo)))
  temporarios.push(pasta)
  return pasta
}

/** Sem o `GIT_*` de quem roda o teste e sem a configuração global do git. */
export function ambiente(): NodeJS.ProcessEnv {
  const herdado = Object.entries(process.env).filter(([nome]) => !nome.startsWith('GIT_') && nome !== 'CLAUDE_CODE_AGENT')
  return { ...Object.fromEntries(herdado), GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_NOSYSTEM: '1', GIT_TERMINAL_PROMPT: '0' }
}

export const git = (cwd: string, ...argumentos: string[]): string =>
  execFileSync('git', argumentos, { cwd, encoding: 'utf8', env: ambiente(), stdio: ['ignore', 'pipe', 'pipe'] }).trimEnd()

export const escrever = (raiz: string, arquivo: string, texto: string): void => {
  mkdirSync(join(raiz, arquivo, '..'), { recursive: true })
  writeFileSync(join(raiz, arquivo), texto)
}

export const ler = (raiz: string, arquivo: string): string => readFileSync(join(raiz, arquivo), 'utf8')

export const gravar = (raiz: string, mensagem: string): void => {
  git(raiz, 'add', '-A')
  git(raiz, 'commit', '-q', '--allow-empty', '-m', mensagem)
}

/** A `origin/develop` passa a ser a `develop` daqui, como depois de um push. */
export const publicar = (raiz: string): void => void git(raiz, 'update-ref', 'refs/remotes/origin/develop', 'develop')

export const pastaDeMigrations = (raiz: string): string => join(raiz, PASTA_DAS_MIGRATIONS)
export const tags = (raiz: string): string[] => lerDiario(pastaDeMigrations(raiz)).entries.map((entrada) => entrada.tag)

export const snapshotDe = (raiz: string, tag: string): Snapshot => JSON.parse(readFileSync(caminhoDoSnapshot(pastaDeMigrations(raiz), numeroDe(tag)), 'utf8')) as Snapshot

/** Uma tabela por arquivo de esquema: os dois lados de um merge não se tocam no código. */
export function escreverTabela(raiz: string, tabela: string): void {
  escrever(
    raiz,
    `packages/core/src/db/schema/${tabela}.ts`,
    `import { pgTable, text } from 'drizzle-orm/pg-core'\n\nexport const ${tabela} = pgTable('${tabela}', { texto: text() })\n`,
  )
}

/**
 * Uma migration escrita à mão, sem o `drizzle-kit`: o `.sql`, o snapshot sobre o último e a entrada do diário, com o `when`
 * seguinte ao maior (ou o dado).
 */
export function migracaoAMao(raiz: string, tag: string, sql = '', when?: number): void {
  const pasta = pastaDeMigrations(raiz)
  const diario = lerDiario(pasta)
  const ultima = diario.entries.at(-1)
  const prevId = ultima === undefined ? ZERO : snapshotDe(raiz, ultima.tag).id
  mkdirSync(join(pasta, 'meta'), { recursive: true })
  writeFileSync(join(pasta, `${tag}.sql`), sql)
  writeFileSync(caminhoDoSnapshot(pasta, numeroDe(tag)), JSON.stringify({ id: randomUUID(), prevId, _meta: { de: tag } }, null, 2))
  const entrada = { idx: numeroDe(tag), version: '7', when: when ?? Math.max(0, ...diario.entries.map((item) => item.when)) + 1000, tag, breakpoints: true }
  writeFileSync(caminhoDoDiario(pasta), JSON.stringify({ ...diario, entries: [...diario.entries, entrada] }, null, 2))
}

export const escreverReserva = (raiz: string, funcionalidade: string, faixa: string): void =>
  escrever(raiz, `tasks/prd-${funcionalidade}/tasks.md`, `# Tarefas\n\n**Migrations reservadas:** ${faixa}\n`)

/** O repositório na `develop`, sem migration nenhuma ainda. */
export function repositorio(): string {
  const raiz = pastaTemporaria('migrations-')
  git(raiz, 'init', '-q', '-b', 'develop')
  git(raiz, 'config', 'user.name', 'Teste')
  git(raiz, 'config', 'user.email', 'teste@exemplo.invalid')
  git(raiz, 'config', 'commit.gpgsign', 'false')
  symlinkSync(join(RAIZ, 'node_modules'), join(raiz, 'node_modules'))
  escrever(raiz, '.gitignore', 'node_modules\n.processo/\n')
  escrever(raiz, 'package.json', '{ "type": "module" }\n')
  cpSync(join(RAIZ, '.gitattributes'), join(raiz, '.gitattributes'))
  cpSync(join(RAIZ, DRIVER), join(raiz, DRIVER), { recursive: true })
  escrever(
    raiz,
    'packages/core/drizzle.config.ts',
    "export default { dialect: 'postgresql', casing: 'snake_case', schema: './packages/core/src/db/schema/*.ts', out: './packages/core/drizzle' }\n",
  )
  const { scripts } = JSON.parse(readFileSync(join(RAIZ, 'package.json'), 'utf8')) as { scripts: Record<string, string> }
  execFileSync('sh', ['-c', scripts['prepare'] ?? 'false'], { cwd: raiz, env: ambiente() })
  // O diário vazio, como o `drizzle-kit` o cria na primeira geração.
  escrever(raiz, `${PASTA_DAS_MIGRATIONS}/meta/_journal.json`, JSON.stringify({ version: '7', dialect: 'postgresql', entries: [] }, null, 2))
  return raiz
}

/** Gera pelo comando da casa, e não pelo `drizzle-kit` direto. */
export function gerarMigration(raiz: string, tabela: string): string {
  escreverTabela(raiz, tabela)
  const feito = gerar(raiz, ['--name', tabela], { saidaDoDrizzle: 'pipe' })
  if (feito.codigo !== 0) throw new Error(feito.texto)
  return tags(raiz).at(-1) ?? ''
}

/**
 * Duas specs que saem da mesma `develop` (com a `0000`): a `b` (reserva 0004 a 0006) pousa a `0004`, e a `a` (0001 a 0003) gera
 * antes dela a `0001` e a `0002`, cujo `when` fica menor que o da `0004`. Termina em `spec/a`, sem ter trazido a `develop`.
 */
export function duasSpecs(): string {
  const raiz = repositorio()
  gerarMigration(raiz, 'base')
  gravar(raiz, 'base')
  publicar(raiz)
  git(raiz, 'checkout', '-q', '-b', 'spec/a')
  escreverReserva(raiz, 'a', '0001 a 0003')
  gerarMigration(raiz, 'alfa')
  gerarMigration(raiz, 'beta')
  gravar(raiz, 'spec a')
  git(raiz, 'checkout', '-q', '-b', 'spec/b', 'develop')
  escreverReserva(raiz, 'b', '0004 a 0006')
  gerarMigration(raiz, 'gama')
  gravar(raiz, 'spec b')
  git(raiz, 'checkout', '-q', 'develop')
  git(raiz, 'merge', '-q', '--no-edit', 'spec/b')
  publicar(raiz)
  git(raiz, 'checkout', '-q', 'spec/a')
  return raiz
}

/** O merge da `develop`, como o `trazer` faz. */
export const trazer = (raiz: string): void => void git(raiz, 'merge', '-q', '--no-edit', 'develop')
