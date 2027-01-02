// As migrations de duas specs (X9, RF9; `techspec.md` §5.2; `cenarios.md`, parte A).
//
//   node tools/processo/migrations.ts gerar [argumentos do `drizzle-kit generate`]   (o `npm run db:gerar`)
//   node tools/processo/migrations.ts conferir
//   node tools/processo/migrations.ts juntar
//
// Cada spec reserva números no `tasks.md` (`**Migrations reservadas:** 0083 a 0085`). O migrador pula, sem erro, a migration de
// `when` menor que o da última aplicada: o `juntar` põe as deste branch depois das que chegaram da `develop`, e refaz número,
// `when`, `id`, `prevId` e o último snapshot. Própria é a que está no diário daqui e não no da `develop`.
//
// O que conta como refazer um objeto (e pede a linha `-- soma:`): `ADD`, `CREATE`, `CREATE OR REPLACE`, `DROP` e `RENAME` de
// restrição, índice, função ou gatilho, lidos do texto do `.sql`. Limites, o que não pede a linha: SQL montado em texto dentro
// de `DO $$` com o nome concatenado; restrição escrita dentro do `CREATE TABLE`; `ALTER COLUMN ... SET/DROP NOT NULL`;
// `DROP COLUMN` e `DROP TABLE`, que podem levar junto uma restrição ou um índice; `ALTER FUNCTION ... SET`; e, de um
// `DROP INDEX` ou `DROP FUNCTION` com lista, todo nome depois do primeiro.
import { randomUUID } from 'node:crypto'
import { existsSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import {
  caminhoDoDiario,
  caminhoDoSnapshot,
  CONFIGURACAO_DO_DRIZZLE,
  type Diario,
  type Entrada,
  lerDiario,
  numeroDe,
  PASTA_DAS_MIGRATIONS,
  problemasDoDiario,
  rodarDrizzle,
  type Snapshot,
  snapshotDoCodigo,
} from '../guardas/diario-de-migrations.ts'
import { lerArquivosPrevistos } from './linhas.ts'
import { andaresDoGit } from './maquina.ts'
import { branchDe, PREFIXO_DA_BRANCH_DE_SPEC, recusa, type Resultado, SUFIXO_DA_LINHA, tenta } from './quadro.ts'
import { type FaixaDeMigrations, faixasCruzadas, lerReserva, type Reserva, reservasDosAndares, seCruzam } from './reserva.ts'

const REFS_DA_DEVELOP = ['develop', 'origin/develop'] as const
const USO = 'use `gerar [argumentos do drizzle-kit]`, `conferir` ou `juntar`'

export interface Opcoes {
  /** O relógio do `when`; o padrão é o da máquina. Só o teste troca. */
  agora?: () => number
  /** Para onde vai o que o `drizzle-kit` escreve: no terminal ele precisa da tela para perguntar sobre renomeação. */
  saidaDoDrizzle?: 'inherit' | 'pipe'
  /** O esquema do código como snapshot; o padrão roda o `drizzle-kit`. Só o teste troca. */
  snapshot?: (raiz: string) => Snapshot
}

const quatro = (numero: number) => String(numero).padStart(4, '0')
const faixaEmTexto = ({ de, ate }: FaixaDeMigrations) => (de === ate ? quatro(de) : `${quatro(de)} a ${quatro(ate)}`)

/** A spec da branch do checkout (a dela ou a de uma linha), ou vazio: correção avulsa, `develop`. */
function specDe(raiz: string): string {
  const branch = branchDe(raiz)
  return branch.startsWith(PREFIXO_DA_BRANCH_DE_SPEC) ? String(branch.slice(PREFIXO_DA_BRANCH_DE_SPEC.length).split(SUFIXO_DA_LINHA)[0]) : ''
}

const caminhoDaLista = (raiz: string, funcionalidade: string) => join(raiz, 'tasks', `prd-${funcionalidade}`, 'tasks.md')

/** Sem spec não há `tasks.md` de onde ler, e a reserva é nenhuma. */
function reservaPropria(raiz: string, funcionalidade: string): FaixaDeMigrations | null {
  const caminho = caminhoDaLista(raiz, funcionalidade)
  return existsSync(caminho) ? lerReserva(readFileSync(caminho, 'utf8'), caminho) : null
}

const reservasDasOutras = (raiz: string, funcionalidade: string): Reserva[] =>
  reservasDosAndares(andaresDoGit(raiz)).filter((reserva) => reserva.funcionalidade !== funcionalidade)

/** O primeiro começo, de `aPartir` em diante, de um bloco de `largura` números que não toca a faixa de outra spec. */
export function primeiroLivre(aPartir: number, largura: number, outras: readonly FaixaDeMigrations[]): number {
  let de = aPartir
  for (;;) {
    const cruzada = outras.find((outra) => seCruzam({ de, ate: de + largura - 1 }, outra))
    if (cruzada === undefined) return de
    de = cruzada.ate + 1
  }
}

const maiorNumero = (entradas: readonly Entrada[]) => Math.max(-1, ...entradas.map((entrada) => numeroDe(entrada.tag)))
const maiorWhen = (entradas: readonly Entrada[]) => Math.max(0, ...entradas.map((entrada) => entrada.when))

/** O diário como está em `ref`, ou `null` quando a ref não existe. */
function diarioNaRef(raiz: string, ref: string): Entrada[] | null {
  const lido = tenta(raiz, 'show', `${ref}:${caminhoDoDiario(PASTA_DAS_MIGRATIONS)}`)
  return lido.ok ? (JSON.parse(lido.saida) as Diario).entries : null
}

// ---------------------------------------------------------------------------------------------------------------- gerar

const escreverDiario = (pasta: string, diario: Diario) => writeFileSync(caminhoDoDiario(pasta), JSON.stringify(diario, null, 2))

/** Dá à migration recém-gerada o número e o `when` dela: o do nome do arquivo, do snapshot e do diário. */
function renumerarGerada(pasta: string, nova: Entrada, numero: number, when: number): string {
  const tag = `${quatro(numero)}_${nova.tag.slice(nova.tag.indexOf('_') + 1)}`
  // Ler, apagar e escrever, nesta ordem: o número pode ser o mesmo que o `drizzle-kit` deu.
  const sql = readFileSync(join(pasta, `${nova.tag}.sql`))
  const snapshot = readFileSync(caminhoDoSnapshot(pasta, numeroDe(nova.tag)))
  rmSync(join(pasta, `${nova.tag}.sql`))
  rmSync(caminhoDoSnapshot(pasta, numeroDe(nova.tag)))
  writeFileSync(join(pasta, `${tag}.sql`), sql)
  writeFileSync(caminhoDoSnapshot(pasta, numero), snapshot)
  const diario = lerDiario(pasta)
  escreverDiario(pasta, { ...diario, entries: diario.entries.map((entrada) => (entrada.tag === nova.tag ? { ...entrada, idx: numero, tag, when } : entrada)) })
  return tag
}

/** Sem arquivo novo, só "No schema changes" é sucesso: com o `prevId` repetido o `drizzle-kit` acusa e sai 0. */
function semArquivoNovo(raiz: string, argumentos: string[]): Resultado {
  const saida = rodarDrizzle(raiz, argumentos, 'pipe')
  if (saida.includes('No schema changes')) return { codigo: 0, texto: 'Nenhuma mudança no esquema: nada a gerar.' }
  return recusa(`o drizzle-kit não gerou a migration:\n${saida.slice(-2000)}`)
}

/** O número da próxima migration: o seguinte da reserva da spec; sem spec, o maior mais um, fora da faixa das outras. */
function proximoNumero(raiz: string, maior: number): number | Resultado {
  const funcionalidade = specDe(raiz)
  const seguinte = maior + 1
  if (funcionalidade === '') return primeiroLivre(seguinte, 1, reservasDasOutras(raiz, funcionalidade))
  const reserva = reservaPropria(raiz, funcionalidade)
  if (reserva === null) {
    return recusa(`a spec ${funcionalidade} não reservou número de migration: escreva no tasks.md dela, por exemplo, \`**Migrations reservadas:** 0083 a 0085\`.`)
  }
  const numero = Math.max(reserva.de, seguinte)
  if (numero <= reserva.ate) return numero
  return recusa(`a reserva ${faixaEmTexto(reserva)} de ${funcionalidade} acabou: o próximo número seria ${quatro(numero)}. Aumente a faixa no tasks.md.`)
}

export function gerar(raiz: string, extras: string[], opcoes: Opcoes = {}): Resultado {
  const pasta = join(raiz, PASTA_DAS_MIGRATIONS)
  const antes = lerDiario(pasta).entries
  const numero = proximoNumero(raiz, maiorNumero(antes))
  if (typeof numero !== 'number') return numero
  const argumentos = ['--config', CONFIGURACAO_DO_DRIZZLE, ...extras]
  // O que falhar aqui não deixa arquivo novo, e cai no `semArquivoNovo`.
  rodarDrizzle(raiz, argumentos, opcoes.saidaDoDrizzle ?? 'inherit')
  const nova = lerDiario(pasta).entries.find((entrada) => !antes.some((velha) => velha.tag === entrada.tag))
  if (nova === undefined) return semArquivoNovo(raiz, argumentos)
  const agora = opcoes.agora?.() ?? Date.now()
  const tag = renumerarGerada(pasta, nova, numero, Math.max(agora, maiorWhen(antes) + 1))
  return { codigo: 0, texto: `Migration ${tag} gerada. Leia o SQL antes do commit.` }
}

// ------------------------------------------------------------------------------------------------------------- conferir

/** As tarefas da spec cujo "Arquivos previstos" tem migration. */
function tarefasComMigration(raiz: string, funcionalidade: string): string[] {
  const pasta = join(raiz, 'tasks', `prd-${funcionalidade}`)
  if (!existsSync(pasta)) return []
  return readdirSync(pasta)
    .filter((arquivo) => arquivo.endsWith('_task.md'))
    .filter((arquivo) => lerArquivosPrevistos(readFileSync(join(pasta, arquivo), 'utf8')).some((caminho) => caminho.includes('drizzle/')))
}

function problemasDaReserva(raiz: string): string[] {
  const funcionalidade = specDe(raiz)
  const cruzadas = faixasCruzadas(reservasDosAndares(andaresDoGit(raiz))).map(
    ([uma, outra]) => `faixa cruzada: ${uma.funcionalidade} (${faixaEmTexto(uma)}) e ${outra.funcionalidade} (${faixaEmTexto(outra)})`,
  )
  const reserva = reservaPropria(raiz, funcionalidade)
  if (reserva === null) {
    return [...cruzadas, ...tarefasComMigration(raiz, funcionalidade).map((tarefa) => `${tarefa} prevê migration, e o tasks.md não reserva número`)]
  }
  const ultima = Math.max(...REFS_DA_DEVELOP.map((ref) => maiorNumero(diarioNaRef(raiz, ref) ?? [])))
  if (reserva.de > ultima) return cruzadas
  return [...cruzadas, `a reserva ${faixaEmTexto(reserva)} está abaixo da última da develop (${quatro(ultima)}): rode \`node tools/processo/migrations.ts juntar\``]
}

export function conferir(raiz: string): Resultado {
  let problemas: string[]
  try {
    problemas = [...problemasDoDiario(join(raiz, PASTA_DAS_MIGRATIONS)), ...problemasDaReserva(raiz)]
  } catch (erro) {
    return recusa((erro as Error).message)
  }
  return problemas.length === 0 ? { codigo: 0, texto: 'Diário e reservas de migration certos.' } : recusa(`\n- ${problemas.join('\n- ')}`)
}

// --------------------------------------------------------------------------------------------------------------- juntar

/** Sem comentário, e sem o `;` de dentro de texto entre aspas, que cortaria a instrução ao meio. */
function instrucoes(sql: string): string[] {
  const limpo = sql
    .replaceAll('--> statement-breakpoint', ';')
    .replace(/'(?:[^']|'')*'|"[^"]*"|--[^\n]*|\/\*[\s\S]*?\*\//g, (trecho) => {
      if (trecho.startsWith("'")) return trecho.replaceAll(';', ' ')
      return trecho.startsWith('"') ? trecho : ' '
    })
  return limpo.split(';')
}

const NOME = String.raw`((?:"[^"]+"|\w+)(?:\.(?:"[^"]+"|\w+))?)`

/** O nome como o Postgres o guarda: sem o `public.`, sem aspas, e em minúscula o que não as tinha. */
function nome(escrito = ''): string {
  const ultimo = escrito.slice(escrito.lastIndexOf('.') + 1)
  return ultimo.startsWith('"') ? ultimo.slice(1, -1) : ultimo.toLowerCase()
}

/** Os grupos capturados em cada ocorrência. */
const grupos = (texto: string, padrao: string): string[][] => [...texto.matchAll(new RegExp(padrao, 'gi'))].map((achado) => achado.slice(1))
const SE_EXISTE = String.raw`(?:IF\s+(?:NOT\s+)?EXISTS\s+)?`

/** Restrições da instrução `ALTER TABLE`, com a tabela. */
function restricoes(instrucao: string): string[] {
  const [tabela] = grupos(instrucao, String.raw`\bALTER\s+TABLE\s+${SE_EXISTE}(?:ONLY\s+)?${NOME}`).flat()
  if (tabela === undefined) return []
  return [
    ...grupos(instrucao, String.raw`\b(?:ADD|DROP)\s+CONSTRAINT\s+${SE_EXISTE}${NOME}`),
    ...grupos(instrucao, String.raw`\bRENAME\s+CONSTRAINT\s+${NOME}\s+TO\s+${NOME}`),
  ]
    .flat()
    .map((restricao) => `${nome(tabela)}.${nome(restricao)}`)
}

/** Índices e funções, que se chamam pelo nome. */
function indicesEFuncoes(instrucao: string): string[] {
  return [
    ...grupos(instrucao, String.raw`\bCREATE\s+(?:UNIQUE\s+)?INDEX\s+(?:CONCURRENTLY\s+)?${SE_EXISTE}${NOME}\s+ON\b`),
    ...grupos(instrucao, String.raw`\bDROP\s+(?:INDEX|FUNCTION)\s+(?:CONCURRENTLY\s+)?${SE_EXISTE}${NOME}`),
    ...grupos(instrucao, String.raw`\bCREATE\s+(?:OR\s+REPLACE\s+)?FUNCTION\s+${NOME}`),
    ...grupos(instrucao, String.raw`\bALTER\s+(?:INDEX|FUNCTION)\s+${SE_EXISTE}${NOME}\s*(?:\([^)]*\))?\s*RENAME\s+TO\s+${NOME}`),
  ]
    .flat()
    .map((escrito) => nome(escrito))
}

/** Gatilhos, com a tabela, que vem depois do nome. */
function gatilhos(instrucao: string): string[] {
  const criados = grupos(instrucao, String.raw`\bCREATE\s+(?:OR\s+REPLACE\s+)?(?:CONSTRAINT\s+)?TRIGGER\s+${NOME}[\s\S]*?\bON\s+${NOME}`)
  const derrubados = grupos(instrucao, String.raw`\bDROP\s+TRIGGER\s+${SE_EXISTE}${NOME}\s+ON\s+${NOME}`)
  const renomeados = grupos(instrucao, String.raw`\bALTER\s+TRIGGER\s+${NOME}\s+ON\s+${NOME}\s+RENAME\s+TO\s+${NOME}`)
  return [...criados, ...derrubados, ...renomeados.flatMap(([antigo = '', tabela = '', novo = '']) => [[antigo, tabela], [novo, tabela]])].map(
    ([gatilho, tabela]) => `${nome(tabela)}.${nome(gatilho)}`,
  )
}

/** Os objetos que o `.sql` refaz: `tabela.restricao`, `tabela.gatilho`, índice e função. */
export function objetosRefeitos(sql: string): Set<string> {
  return new Set(instrucoes(sql).flatMap((instrucao) => [...restricoes(instrucao), ...indicesEFuncoes(instrucao), ...gatilhos(instrucao)]))
}

/** As linhas `-- soma: <objeto> de <migration>` do `.sql`, como `<objeto> de <migration>`. */
const somas = (sql: string): Set<string> => new Set([...sql.matchAll(/^-- soma: (\S+) de (\S+?)(?:\.sql)?[ \t]*\r?$/gm)].map((achado) => `${String(achado[1])} de ${String(achado[2])}`))

/** O que falta declarar: cada própria que refaz um objeto que uma que chegou refez cita a última que o refez. */
export function somasQueFaltam(proprias: readonly { tag: string; sql: string }[], chegaram: readonly { tag: string; sql: string }[]): string[] {
  const ultima = new Map(chegaram.flatMap(({ tag, sql }) => [...objetosRefeitos(sql)].map((objeto) => [objeto, tag] as const)))
  return proprias.flatMap(({ tag, sql }) => {
    const declaradas = somas(sql)
    return [...objetosRefeitos(sql)].flatMap((objeto) => {
      const de = ultima.get(objeto)
      return de === undefined || declaradas.has(`${objeto} de ${de}`) ? [] : [`${tag}.sql precisa da linha "-- soma: ${objeto} de ${de}"`]
    })
  })
}

interface Plano {
  pasta: string
  diario: Diario
  daDevelop: Entrada[]
  proprias: Entrada[]
  chegaram: Entrada[]
}

const sqlDe = (pasta: string, { tag }: Entrada) => ({ tag, sql: readFileSync(join(pasta, `${tag}.sql`), 'utf8') })
const snapshotDe = (pasta: string, { tag }: Entrada) => JSON.parse(readFileSync(caminhoDoSnapshot(pasta, numeroDe(tag)), 'utf8')) as Snapshot

/** Lê o que há para juntar, ou diz por que não se junta. Não grava nada. */
function planejar(raiz: string): Plano | Resultado {
  if (tenta(raiz, 'status', '--porcelain', '--', PASTA_DAS_MIGRATIONS).saida !== '') {
    return recusa(`${PASTA_DAS_MIGRATIONS}/ tem alteração sem commit: faça o commit ou desfaça antes de juntar.`)
  }
  // Sem rede, vale a `origin/develop` que já está aqui: publicado não deixa de estar.
  tenta(raiz, 'fetch', '-q', 'origin', 'develop')
  const daDevelop = diarioNaRef(raiz, 'develop')
  const noGitHub = diarioNaRef(raiz, 'origin/develop')
  if (daDevelop === null || noGitHub === null) {
    return recusa('não há `develop` e `origin/develop` com o diário: sem elas não se sabe o que já foi publicado.')
  }
  const pasta = join(raiz, PASTA_DAS_MIGRATIONS)
  const diario = lerDiario(pasta)
  const aqui = new Set(diario.entries.map((entrada) => entrada.tag))
  const faltam = daDevelop.filter((entrada) => !aqui.has(entrada.tag))
  if (faltam.length > 0) return recusa(`a develop tem ${faltam.map((entrada) => entrada.tag).join(', ')}, que não está aqui: traga a develop antes.`)
  const doDaDevelop = new Set(daDevelop.map((entrada) => entrada.tag))
  // Na ordem do diário, que é a da geração: o `drizzle-kit` acrescenta no fim, e o driver põe as daqui depois. Fora dela, o
  // `prevId` da primeira não está no diário da `develop`, e o `juntar` recusa.
  const proprias = diario.entries.filter((entrada) => !doDaDevelop.has(entrada.tag))
  const publicadas = proprias.filter((entrada) => noGitHub.some((publicada) => publicada.tag === entrada.tag))
  if (publicadas.length > 0) return recusa(`${publicadas.map((entrada) => entrada.tag).join(', ')} já está na develop do GitHub, e o que foi publicado não se renumera. Atualize a develop daqui.`)
  const primeira = proprias[0]
  if (primeira === undefined) return { pasta, diario, daDevelop, proprias, chegaram: [] }
  // As que chegaram são as que vêm depois do snapshot sobre o qual a primeira própria foi gerada: depois do merge, o
  // merge-base já é a própria `develop`.
  const { prevId } = snapshotDe(pasta, primeira)
  const base = daDevelop.findIndex((entrada) => snapshotDe(pasta, entrada).id === prevId)
  if (base === -1) return recusa(`a ${primeira.tag} foi gerada sobre um snapshot que não está no diário da develop: confira o \`prevId\` dela.`)
  return { pasta, diario, daDevelop, proprias, chegaram: daDevelop.slice(base + 1) }
}

interface Numeracao {
  /** O número de cada própria, na ordem. */
  numeros: number[]
  /** A reserva a gravar no `tasks.md` da spec, ou `null` quando a de hoje segue valendo. */
  reserva: Reserva | null
}

/** As próprias ficam com o número se já estão depois da develop e fora da faixa das outras; senão, todas recebem novos. */
function numerar(raiz: string, plano: Plano): Numeracao {
  const funcionalidade = specDe(raiz)
  const reserva = reservaPropria(raiz, funcionalidade)
  const outras = reservasDasOutras(raiz, funcionalidade)
  const ultima = maiorNumero(plano.daDevelop)
  const atuais = plano.proprias.map((entrada) => numeroDe(entrada.tag))
  const ficam = atuais.length > 0 && atuais.every((numero) => numero > ultima && !outras.some((outra) => seCruzam(outra, { de: numero, ate: numero })))
  const largura = Math.max(reserva === null ? 0 : reserva.ate - reserva.de + 1, atuais.length)
  const de = primeiroLivre(ultima + 1, largura, outras)
  const numeros = ficam ? atuais : atuais.map((_, indice) => de + indice)
  if (reserva === null || reserva.de > ultima) return { numeros, reserva: null }
  const nova = ficam ? { de: Math.min(...numeros), ate: Math.max(reserva.ate, ...numeros) } : { de, ate: de + largura - 1 }
  return { numeros, reserva: { funcionalidade, ...nova } }
}

function gravarReserva(raiz: string, { funcionalidade, ...faixa }: Reserva): string {
  const caminho = caminhoDaLista(raiz, funcionalidade)
  writeFileSync(caminho, readFileSync(caminho, 'utf8').replace(/^(\*\*Migrations reservadas:\*\*).*$/m, `$1 ${faixaEmTexto(faixa)}`))
  return `Reserva de ${funcionalidade} no tasks.md: ${faixaEmTexto(faixa)}.`
}

interface Refeita {
  antiga: Entrada
  nova: Entrada
  sql: Buffer
  snapshot: Snapshot
}

/** As próprias com número, `when`, `id` e `prevId` novos, e a última com o esquema do código. */
function refazer(plano: Plano, numeros: number[], doCodigo: Snapshot): Refeita[] {
  const when = maiorWhen(plano.daDevelop)
  // Com própria a refazer, a `develop` tem ao menos a que serviu de base a ela.
  let prevId = snapshotDe(plano.pasta, plano.daDevelop.at(-1) as Entrada).id
  return plano.proprias.map((antiga, indice) => {
    const numero = Number(numeros[indice])
    const tag = `${quatro(numero)}_${antiga.tag.slice(antiga.tag.indexOf('_') + 1)}`
    const velho = snapshotDe(plano.pasta, antiga)
    const id = randomUUID()
    const conteudo = indice === plano.proprias.length - 1 ? { ...doCodigo, _meta: velho._meta } : velho
    const refeita = {
      antiga,
      nova: { ...antiga, idx: numero, tag, when: when + 1 + indice },
      sql: readFileSync(join(plano.pasta, `${antiga.tag}.sql`)),
      snapshot: { ...conteudo, id, prevId },
    }
    prevId = id
    return refeita
  })
}

/** Apaga todas antes de escrever: o número novo de uma pode ser o antigo de outra. */
function gravarRefeitas(plano: Plano, refeitas: Refeita[]): void {
  for (const { antiga } of refeitas) {
    rmSync(join(plano.pasta, `${antiga.tag}.sql`))
    rmSync(caminhoDoSnapshot(plano.pasta, numeroDe(antiga.tag)))
  }
  for (const { nova, sql, snapshot } of refeitas) {
    writeFileSync(join(plano.pasta, `${nova.tag}.sql`), sql)
    writeFileSync(caminhoDoSnapshot(plano.pasta, numeroDe(nova.tag)), JSON.stringify(snapshot, null, 2))
  }
  // As que não são próprias vão como estão publicadas na `develop`.
  escreverDiario(plano.pasta, { ...plano.diario, entries: [...plano.daDevelop, ...refeitas.map((refeita) => refeita.nova)] })
}

/** Onde o nome antigo ainda aparece, fora das migrations: teste e documento que citam a migration pelo nome. */
function ondeAparece(raiz: string, nomes: string[]): string[] {
  // Sem nome, o `git grep` tomaria o `.` como o texto procurado.
  if (nomes.length === 0) return []
  const achado = tenta(raiz, 'grep', '-n', '-F', ...nomes.flatMap((antigo) => ['-e', antigo]), '--', '.', `:!${PASTA_DAS_MIGRATIONS}`)
  return achado.ok ? achado.saida.split('\n') : []
}

export function juntar(raiz: string, opcoes: Opcoes = {}): Resultado {
  const plano = planejar(raiz)
  if ('codigo' in plano) return plano
  const faltam = somasQueFaltam(plano.proprias.map((entrada) => sqlDe(plano.pasta, entrada)), plano.chegaram.map((entrada) => sqlDe(plano.pasta, entrada)))
  if (faltam.length > 0) return recusa(`uma migration daqui refaz o que uma que chegou refez. Some as duas no SQL e declare:\n- ${faltam.join('\n- ')}`)
  const { numeros, reserva } = numerar(raiz, plano)
  // Só depois das recusas e do resto: o que não vai adiante não muda o tasks.md.
  const acertarReserva = () => (reserva === null ? [] : [gravarReserva(raiz, reserva)])
  const mudaNumero = plano.proprias.some((entrada, indice) => numeroDe(entrada.tag) !== numeros[indice])
  if (plano.chegaram.length === 0 && !mudaNumero) return { codigo: 0, texto: ['Nada a juntar nas migrations.', ...acertarReserva()].join('\n') }
  const refeitas = refazer(plano, numeros, (opcoes.snapshot ?? snapshotDoCodigo)(raiz))
  const renomeadas = refeitas.filter(({ antiga, nova }) => antiga.tag !== nova.tag)
  const citacoes = ondeAparece(raiz, renomeadas.map(({ antiga }) => antiga.tag))
  gravarRefeitas(plano, refeitas)
  return {
    codigo: 0,
    texto: [
      `Juntadas depois da develop: ${refeitas.map(({ antiga, nova }) => (antiga.tag === nova.tag ? nova.tag : `${antiga.tag} → ${nova.tag}`)).join(', ')}.`,
      ...acertarReserva(),
      ...(citacoes.length === 0 ? [] : ['O nome antigo ainda aparece em:', ...citacoes]),
    ].join('\n'),
  }
}

export function executar(raiz: string, [comando, ...resto]: string[]): Resultado {
  try {
    if (comando === 'gerar') return gerar(raiz, resto)
    if (comando === 'conferir') return conferir(raiz)
    if (comando === 'juntar') return juntar(raiz)
  } catch (erro) {
    return recusa((erro as Error).message)
  }
  return recusa(USO)
}

if (import.meta.filename === process.argv[1]) {
  const resultado = executar(process.cwd(), process.argv.slice(2))
  process.stdout.write(`${resultado.texto}\n`)
  process.exitCode = resultado.codigo
}
