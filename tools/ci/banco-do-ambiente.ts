// O banco do ambiente de teste é o do checkout (specs-em-paralelo, RF9; `techspec.md` §5.2, defesa 3; `cenarios.md`, parte A).
//
// O ambiente é um volume que fica de pé entre corridas, e o checkout que o usa troca de spec. O migrador do drizzle pula, sem
// erro, a migration de `when` menor que o da última aplicada: sobre o banco de outra spec, a deste checkout ficaria fora. Por isso
// o preparo da integração e o do e2e leem as migrations aplicadas e, se não forem prefixo do diário daqui, derrubam o projeto do
// compose com os volumes (o e2e deixa API, worker e fila presos ao banco antigo), sobem o banco de novo e dizem por quê.
//
// Só em banco de teste: endereço que não é o do compose do ambiente é recusado antes de qualquer `docker`.
import { spawnSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { readMigrationFiles } from 'drizzle-orm/migrator'
import pg from 'pg'
import { caminhoDoDiario, lerDiario, numeroDe, PASTA_DAS_MIGRATIONS } from '../guardas/diario-de-migrations.ts'
import { andaresDoGit, comAMaquina, PREFIXO_DA_BRANCH_DE_CORRECAO, type Vez } from '../processo/maquina.ts'
import { branchDe, PREFIXO_DA_BRANCH_DE_SPEC, SUFIXO_DA_LINHA } from '../processo/quadro.ts'
import { AMBIENTE_DE_TESTE, ARGUMENTOS_COMPOSE, DERRUBAR_COM_VOLUMES, urlDoBancoDeTeste } from './compose.ts'
import { raizRepositorio } from './executar.ts'

const SUBIR_O_BANCO = ['up', '--detach', '--wait', 'postgres']

export interface AmbienteDoBanco {
  numero: number
  /** O endereço que o compose deste ambiente publica: o único que o módulo aceita. */
  url: string
  /** `docker compose` do projeto deste ambiente; devolve o código de saída. */
  compose: (argumentos: readonly string[]) => number
}

export interface OpcoesDoBanco {
  ambiente?: AmbienteDoBanco
  /** O checkout: de onde vêm o diário, a branch e o registro da máquina. */
  raiz?: string
  escrever?: (texto: string) => void
}

export function ambienteDoCheckout(): AmbienteDoBanco {
  return {
    numero: AMBIENTE_DE_TESTE,
    url: urlDoBancoDeTeste(),
    compose: (argumentos) => spawnSync('docker', [...ARGUMENTOS_COMPOSE, ...argumentos], { cwd: raizRepositorio, stdio: 'inherit' }).status ?? 1,
  }
}

function semSenha(endereco: string): string {
  const url = new URL(endereco)
  url.password = ''
  return url.toString()
}

/** A spec ou a correção deste checkout; no térreo, o nome da branch, que não é dona de vez nenhuma. */
function donaDoCheckout(raiz: string): string {
  const branch = branchDe(raiz)
  return String(branch.replace(PREFIXO_DA_BRANCH_DE_SPEC, '').replace(PREFIXO_DA_BRANCH_DE_CORRECAO, '').split(SUFIXO_DA_LINHA)[0])
}

/** O ambiente 0 é o do térreo e o dos andares de spec: enquanto o Validador de outra o usa, ninguém mais mexe no banco dele. */
async function recusarSeOValidadorEDeOutra(raiz: string): Promise<void> {
  const lido = await comAMaquina(raiz, {}, ({ registro }): { vez: Vez | null } => ({ vez: registro.validacao }))
  if (!('vez' in lido)) throw new Error(lido.texto)
  if (lido.vez === null || lido.vez.dona === donaDoCheckout(raiz)) return
  throw new Error(
    `Banco do ambiente 0 recusado: o Validador está com ${lido.vez.dona} desde ${lido.vez.desde}. Espere o veredito, ou use outro ambiente (EDUCA_AMBIENTE_TESTE).`,
  )
}

interface Aplicada {
  hash: string
  criadaEm: number
}

/** As migrations que o banco registra, na ordem em que entraram. Banco sem a tabela nunca foi migrado: lista vazia. */
async function lerAplicadas(url: string): Promise<Aplicada[]> {
  const cliente = new pg.Client({ connectionString: url, connectionTimeoutMillis: 5_000 })
  await cliente.connect()
  try {
    const { rows } = await cliente.query<{ existe: boolean }>("select to_regclass('drizzle.__drizzle_migrations') is not null as existe")
    if (rows[0]?.existe !== true) return []
    const aplicadas = await cliente.query<{ hash: string; created_at: string }>('select hash, created_at from drizzle.__drizzle_migrations order by id')
    return aplicadas.rows.map((linha) => ({ hash: linha.hash, criadaEm: Number(linha.created_at) }))
  } finally {
    await cliente.end()
  }
}

/** A primeira aplicada que não é a do mesmo lugar no diário daqui (o hash é o do `.sql`, e o instante, o `when`). */
function primeiraForaDoDiario(raiz: string, aplicadas: readonly Aplicada[]): Aplicada | undefined {
  const locais = readMigrationFiles({ migrationsFolder: join(raiz, PASTA_DAS_MIGRATIONS) })
  return aplicadas.find((aplicada, indice) => aplicada.hash !== locais[indice]?.hash || aplicada.criadaEm !== locais[indice]?.folderMillis)
}

/** O número está no diário de quem a aplicou: procura o `when` nos andares. Andar apagado leva o número junto. */
function nomeDaAplicada(raiz: string, { criadaEm }: Aplicada): string {
  for (const { pasta } of andaresDoGit(raiz)) {
    const migrations = join(pasta, PASTA_DAS_MIGRATIONS)
    const entrada = existsSync(caminhoDoDiario(migrations)) ? lerDiario(migrations).entries.find((candidata) => candidata.when === criadaEm) : undefined
    if (entrada !== undefined) return `a ${String(numeroDe(entrada.tag)).padStart(4, '0')}`
  }
  return `uma migration de ${new Date(criadaEm).toISOString()}`
}

export const textoDoBancoRecriado = (numero: number, qual: string): string =>
  `Banco do ambiente ${String(numero)} recriado: ele tinha ${qual}, que não está no diário deste checkout.`

function composeOuFalha(ambiente: AmbienteDoBanco, argumentos: readonly string[]): void {
  if (ambiente.compose(argumentos) !== 0) throw new Error(`Não foi possível rodar \`docker compose ${argumentos.join(' ')}\` no ambiente ${String(ambiente.numero)}.`)
}

/** Deixa o banco do ambiente migrável por este checkout, subindo o Postgres se preciso. Roda antes de migrar e de subir a API. */
export async function prepararBancoDoAmbiente(url: string, opcoes: OpcoesDoBanco = {}): Promise<void> {
  const { ambiente = ambienteDoCheckout(), raiz = raizRepositorio, escrever = (texto: string) => void process.stdout.write(texto) } = opcoes
  if (url !== ambiente.url) {
    throw new Error(`Banco do ambiente ${String(ambiente.numero)} recusado: ${semSenha(url)} não é o endereço do compose deste ambiente.`)
  }
  if (ambiente.numero === 0) await recusarSeOValidadorEDeOutra(raiz)
  composeOuFalha(ambiente, SUBIR_O_BANCO)
  const fora = primeiraForaDoDiario(raiz, await lerAplicadas(url))
  if (fora === undefined) return
  const qual = nomeDaAplicada(raiz, fora)
  composeOuFalha(ambiente, DERRUBAR_COM_VOLUMES)
  composeOuFalha(ambiente, SUBIR_O_BANCO)
  escrever(`${textoDoBancoRecriado(ambiente.numero, qual)}\n`)
}
