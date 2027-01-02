// A guarda do diário de migrations (X9, RF9; `techspec.md` §5.2, defesa 1). O migrador do drizzle pula, sem erro, a migration de
// `when` menor que o da última aplicada, e o `drizzle-kit check` não acusa: com duas specs gerando migration, o banco ficaria sem
// a restrição dela. O teste desta guarda roda na unidade, sobre `packages/core/drizzle/`.
//
// Confere a forma do diário (número, `when`, `.sql`, snapshot e `prevId`) e que o último snapshot é o esquema do código.
// O `migrations.ts` usa as duas leituras: o `conferir` roda a da forma, e o `juntar` refaz o último snapshot com a do esquema.
import { spawnSync } from 'node:child_process'
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, relative } from 'node:path'
import { isDeepStrictEqual } from 'node:util'

export const PASTA_DAS_MIGRATIONS = 'packages/core/drizzle'
export const CONFIGURACAO_DO_DRIZZLE = 'packages/core/drizzle.config.ts'
const DRIZZLE_KIT = join(import.meta.dirname, '..', '..', 'node_modules', 'drizzle-kit', 'bin.cjs')

export interface Entrada {
  idx: number
  version: string
  when: number
  tag: string
  breakpoints: boolean
}

export interface Diario {
  version: string
  dialect: string
  entries: Entrada[]
}

export interface Snapshot {
  id: string
  prevId: string
  _meta?: unknown
  [chave: string]: unknown
}

export const caminhoDoDiario = (pasta: string) => join(pasta, 'meta', '_journal.json')
export const nomeDoSnapshot = (numero: number) => `${String(numero).padStart(4, '0')}_snapshot.json`
export const caminhoDoSnapshot = (pasta: string, numero: number) => join(pasta, 'meta', nomeDoSnapshot(numero))

/** O número que abre o nome da migration (`0083_x`), ou `NaN`. */
export const numeroDe = (tag: string): number => Number(/^(\d{4})_/.exec(tag)?.[1])

export const lerDiario = (pasta: string): Diario => JSON.parse(readFileSync(caminhoDoDiario(pasta), 'utf8')) as Diario

const lerSnapshot = (pasta: string, numero: number): Snapshot | null => {
  const caminho = caminhoDoSnapshot(pasta, numero)
  return existsSync(caminho) ? (JSON.parse(readFileSync(caminho, 'utf8')) as Snapshot) : null
}

/** O que a entrada tem de errado, sozinha ou em relação à anterior. */
function problemasDaEntrada(pasta: string, entrada: Entrada, anterior: Entrada | undefined): string[] {
  const numero = numeroDe(entrada.tag)
  const problemas: string[] = []
  if (numero !== entrada.idx) problemas.push(`${entrada.tag}: o número do nome não é o \`idx\` ${String(entrada.idx)}`)
  if (!existsSync(join(pasta, `${entrada.tag}.sql`))) problemas.push(`${entrada.tag}: falta o .sql`)
  const snapshot = lerSnapshot(pasta, numero)
  if (snapshot === null) problemas.push(`${entrada.tag}: falta o snapshot`)
  if (anterior === undefined) return problemas
  if (numero <= numeroDe(anterior.tag)) problemas.push(`${entrada.tag}: número repetido ou menor que o de ${anterior.tag}`)
  if (entrada.when <= anterior.when) problemas.push(`${entrada.tag}: \`when\` que não passa o de ${anterior.tag}; o banco já migrado a pularia`)
  const idAnterior = lerSnapshot(pasta, numeroDe(anterior.tag))?.id
  if (snapshot !== null && snapshot.prevId !== idAnterior) problemas.push(`${entrada.tag}: o \`prevId\` não é o \`id\` do snapshot de ${anterior.tag}`)
  return problemas
}

/** Arquivo que está na pasta e não no diário: o migrador não o lê, e o `drizzle-kit` parte do último snapshot que achar. */
function foraDoDiario(pasta: string, entradas: readonly Entrada[]): string[] {
  const sqls = new Set(entradas.map((entrada) => `${entrada.tag}.sql`))
  const snapshots = new Set(entradas.map((entrada) => nomeDoSnapshot(numeroDe(entrada.tag))))
  return [
    ...readdirSync(pasta).filter((arquivo) => arquivo.endsWith('.sql') && !sqls.has(arquivo)).map((arquivo) => `${arquivo}: .sql fora do diário`),
    ...readdirSync(join(pasta, 'meta')).filter((arquivo) => arquivo.endsWith('_snapshot.json') && !snapshots.has(arquivo)).map((arquivo) => `meta/${arquivo}: snapshot sem entrada no diário`),
  ]
}

/** A forma do diário. Lista vazia: nada errado. */
export function problemasDoDiario(pasta: string): string[] {
  if (!existsSync(caminhoDoDiario(pasta))) return [`o diário não existe: ${caminhoDoDiario(pasta)}`]
  const { entries } = lerDiario(pasta)
  if (entries.length === 0) return [`o diário está vazio: ${caminhoDoDiario(pasta)}`]
  return [...entries.flatMap((entrada, indice) => problemasDaEntrada(pasta, entrada, entries[indice - 1])), ...foraDoDiario(pasta, entries)]
}

/** O `drizzle-kit` carrega o esquema por `require`: com a condição `source`, o `@educa/shared` vem do `src`, sem build. */
export const ambienteDoDrizzle = (): NodeJS.ProcessEnv => ({ ...process.env, NODE_OPTIONS: `${process.env['NODE_OPTIONS'] ?? ''} --conditions=source`.trim() })

export function rodarDrizzle(raiz: string, argumentos: string[], stdio: 'inherit' | 'pipe'): string {
  const feito = spawnSync(process.execPath, [DRIZZLE_KIT, 'generate', ...argumentos], {
    cwd: raiz,
    env: ambienteDoDrizzle(),
    encoding: 'utf8',
    stdio: stdio === 'inherit' ? 'inherit' : ['ignore', 'pipe', 'pipe'],
  })
  // O código de saída não vai: o `drizzle-kit` sai 0 também quando acusa.
  return `${feito.stdout ?? ''}${feito.stderr ?? ''}`
}

/**
 * O esquema do código como o `drizzle-kit` o escreve num snapshot: uma geração numa pasta vazia, que não tem anterior nem
 * pergunta de renomeação. Usa a configuração do projeto, só com outra saída.
 */
export function snapshotDoCodigo(raiz: string): Snapshot {
  const pasta = mkdtempSync(join(tmpdir(), 'educa-snapshot-'))
  try {
    const configuracao = join(pasta, 'drizzle.config.ts')
    const saida = join(pasta, 'saida')
    writeFileSync(
      configuracao,
      `import base from ${JSON.stringify(join(raiz, CONFIGURACAO_DO_DRIZZLE))}\nexport default { ...base, out: ${JSON.stringify(relative(raiz, saida))} }\n`,
    )
    const saidaDoKit = rodarDrizzle(raiz, ['--config', configuracao], 'pipe')
    const gerado = lerSnapshot(saida, 0)
    if (gerado === null) throw new Error(`o drizzle-kit não leu o esquema do código:\n${saidaDoKit.slice(-2000)}`)
    return gerado
  } finally {
    rmSync(pasta, { recursive: true, force: true })
  }
}

/** O que o último snapshot do diário e o esquema do código têm de diferente, fora `id`, `prevId` e as renomeações. */
export function diferencasDoEsquema(pasta: string, doCodigo: Snapshot): string[] {
  const ultima = lerDiario(pasta).entries.at(-1)
  const gravado = ultima === undefined ? null : lerSnapshot(pasta, numeroDe(ultima.tag))
  if (gravado === null) return ['o diário não tem último snapshot']
  const ignoradas = new Set(['id', 'prevId', '_meta'])
  return [...new Set([...Object.keys(gravado), ...Object.keys(doCodigo)])]
    .filter((chave) => !ignoradas.has(chave) && !isDeepStrictEqual(gravado[chave], doCodigo[chave]))
    .flatMap((chave) => itensDiferentes(chave, gravado[chave], doCodigo[chave]))
}

/** Em `tables`, diz quais tabelas; nas outras chaves, só a chave. */
function itensDiferentes(chave: string, gravado: unknown, doCodigo: unknown): string[] {
  if (chave !== 'tables') return [chave]
  const [a, b] = [gravado, doCodigo] as [Record<string, unknown>, Record<string, unknown>]
  return Object.keys({ ...a, ...b })
    .filter((tabela) => !isDeepStrictEqual(a[tabela], b[tabela]))
    .map((tabela) => `tables: ${tabela}`)
}
