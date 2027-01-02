import { execFileSync } from 'node:child_process'
import { appendFileSync } from 'node:fs'
import { raizRepositorio } from './executar.ts'

// `npm run ci:medir`, o primeiro job da esteira (X9, RF13 e RF14; `tasks/prd-specs-em-paralelo/techspec.md` §7c): mede o
// repositório e entrega aos jobs seguintes as fatias do e2e e o prazo do `verificar`. Acrescentar caso de e2e, ou commit, não
// pede mais mudar número no `ci.yml`.

/**
 * Casos de e2e por fatia. Cabem 197 em 60% do teto de 45 min do job (`prazo-do-e2e.ts`); os 7 que sobram são folga, e
 * `tools/ci/esteira.test.ts` refaz a conta com os casos que o Playwright põe em cada fatia.
 */
const CASOS_POR_FATIA_DO_E2E = 190

/** O prazo do `verificar` sem o exame do histórico: tipos, lint, as outras guardas e o git hook, com a folga do runner lento. */
const MINUTOS_DO_VERIFICAR_SEM_O_HISTORICO = 13

/** O que cada commit do histórico custa ao gitleaks no runner: 0,06 s. Em milissegundos, para a conta ficar em inteiros. */
const MILISSEGUNDOS_DO_GITLEAKS_POR_COMMIT = 60

/** As fatias da matriz do e2e, de 1 ao total. Suíte sem caso é contagem que falhou, e não uma matriz vazia. */
export function fatiasDoE2e(casos: number): number[] {
  if (!Number.isInteger(casos) || casos < 1) throw new Error(`o e2e tem ${String(casos)} casos: não há o que repartir em fatias`)
  return Array.from({ length: Math.ceil(casos / CASOS_POR_FATIA_DO_E2E) }, (_, posicao) => posicao + 1)
}

export function minutosDoVerificar(commits: number): number {
  return MINUTOS_DO_VERIFICAR_SEM_O_HISTORICO + Math.ceil((commits * MILISSEGUNDOS_DO_GITLEAKS_POR_COMMIT) / 60_000)
}

/** Quantos casos o Playwright vai rodar, pelos dois projetos: é ele quem conta, e não uma busca por `test(` no fonte. */
function casosDoE2e(raiz: string): number {
  const lista = execFileSync('npx', ['playwright', 'test', '--list'], { cwd: raiz, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 })
  const total = /^Total: (\d+) tests? in \d+ files?$/m.exec(lista)?.[1]
  if (total === undefined) throw new Error('o `playwright test --list` não disse o total de casos')
  return Number(total)
}

/**
 * Os commits de todas as refs, que é o que o gitleaks varre. Em checkout raso a conta sairia pequena e o prazo, curto: o job
 * que mede precisa do `fetch-depth: 0`.
 */
export function commitsDoHistorico(raiz: string): number {
  const git = (...argumentos: string[]): string => execFileSync('git', argumentos, { cwd: raiz, encoding: 'utf8' }).trim()
  if (git('rev-parse', '--is-shallow-repository') !== 'false') {
    throw new Error('histórico raso: o job que mede precisa do checkout com `fetch-depth: 0`')
  }
  return Number(git('rev-list', '--all', '--count'))
}

/** As saídas do job, com os nomes que o `ci.yml` lê. */
export function saidasDoMedir(casos: number, commits: number): Record<'fatias' | 'minutos-do-verificar', string> {
  return { fatias: JSON.stringify(fatiasDoE2e(casos)), 'minutos-do-verificar': String(minutosDoVerificar(commits)) }
}

if (import.meta.filename === process.argv[1]) {
  const saidas = saidasDoMedir(casosDoE2e(raizRepositorio), commitsDoHistorico(raizRepositorio))
  const linhas = Object.entries(saidas)
    .map(([nome, valor]) => `${nome}=${valor}\n`)
    .join('')
  process.stdout.write(linhas)
  // Fora da esteira não há `GITHUB_OUTPUT`, e o log basta.
  const saidaDoJob = process.env['GITHUB_OUTPUT']
  if (saidaDoJob !== undefined) appendFileSync(saidaDoJob, linhas)
}
