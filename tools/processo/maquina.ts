// A máquina que as specs dividem (X9): as três linhas, o dono de cada spec, o número de decisão e as paradas.
//
//   node tools/processo/maquina.ts dono <funcionalidade> <orquestrador> [--arquiteto <nome>]
//   node tools/processo/maquina.ts dono <funcionalidade> --tirar
//   node tools/processo/maquina.ts decisao "<título>"
//   node tools/processo/maquina.ts parada <terminal> "<pergunta>"
//   node tools/processo/maquina.ts parada --limpa <terminal>
//
// A `pergunta` não leva dado de pessoa nem segredo: ela aparece no status do térreo. O `maestri floor status` publica no andar
// do terminal que chama, e por isso a `parada` roda num terminal do térreo.
//
// O quadro de cada spec continua no andar dela. A visão da máquina é lida dos quadros de todos os andares
// (`git worktree list`); só o que não é de um andar vai para `<git-common-dir>/educa/maquina.json`, fora do git.
//
// Toda gravação do registro é sob a trava da máquina (`maquina.lock`). Quem pega a do quadro e a da máquina pega a do quadro
// antes. Não importa `linhas.ts`, que o importa, nem `estado.ts`: a guarda de camadas recusa o ciclo.
import { spawnSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { parseArgs } from 'node:util'
import {
  branchDe,
  git,
  gravarPorRenomeacao,
  lerQuadro,
  MAXIMO_DE_LINHAS,
  ocupada,
  oQueFaz,
  pegarTrava,
  PREFIXO_DA_BRANCH_DE_SPEC,
  recusa,
  type Resultado,
  SEM_FLOCK,
  SUFIXO_DA_LINHA,
  tenta,
} from './quadro.ts'

export const PREFIXO_DA_BRANCH_DE_CORRECAO = 'correcao/'
export const CAMINHO_DA_AVULSA = '.processo/avulsa.json'
/** A `dona` da correção avulsa na espera e no registro de tempo: ela não é de spec nenhuma. */
export const DONA_AVULSA = 'avulsa'
/** Quando ninguém registrou o dono: é o Orquestrador que o térreo sempre teve. */
export const ORQUESTRADOR_SEM_DONO = 'Orquestrador'
export const DOCUMENTO_DAS_DECISOES = 'docs/decisoes.md'
export const PRAZO_DA_MAQUINA_MS = 30_000
export const PRAZO_DO_MAESTRI_MS = 5_000
const OUTRO_COMANDO = 'outro comando está com a máquina. Tente de novo quando ele terminar.'

export interface SpecRegistrada {
  funcionalidade: string
  /** Vazio quando quem pôs a spec no registro foi o primeiro `abrir` dela, e ninguém registrou o dono. */
  orquestrador: string
  terminalId: string | null
  arquiteto: string | null
  construcaoDesde: string | null
  pousada: boolean
}

export interface EmEspera {
  slug: string
  dona: string
  orquestrador: string
  desde: string
}

export interface Vez {
  dona: string
  desde: string
  commit: string | null
}

export interface Registro {
  specs: SpecRegistrada[]
  espera: EmEspera[]
  pouso: Vez | null
  validacao: Vez | null
  decisoes: { numero: number; titulo: string; funcionalidade: string }[]
  paradas: { terminal: string; pergunta: string }[]
}

const LISTAS = ['specs', 'espera', 'decisoes', 'paradas'] as const

export interface Andar {
  pasta: string
  /** Vazia com o HEAD solto. */
  branch: string
}

export interface Avulsa {
  slug: string
  linha: number
  desde: string
}

/** Uma linha em uso, e de quem: a branch da spec, ou a da correção avulsa. */
export interface Ocupacao {
  linha: number
  dona: string
  oQue: string
}

export interface OpcoesDaMaquina {
  /** Quanto esperar a trava da máquina; o padrão é `PRAZO_DA_MAQUINA_MS`. Só o teste o encurta. */
  prazoDaMaquinaMs?: number
}

export function opcoesDaMaquina(ambiente: NodeJS.ProcessEnv): OpcoesDaMaquina {
  const prazo = Number(ambiente['EDUCA_MAQUINA_PRAZO_DA_TRAVA_MS'])
  return prazo > 0 ? { prazoDaMaquinaMs: prazo } : {}
}

/** Todos os checkouts do repositório, o térreo inclusive, como o git os conhece. */
export function andaresDoGit(raiz: string): Andar[] {
  return git(raiz, 'worktree', 'list', '--porcelain')
    .split('\n\n')
    .map((bloco) => {
      const valor = (chave: string) => bloco.split('\n').find((linha) => linha.startsWith(`${chave} `))?.slice(chave.length + 1) ?? ''
      return { pasta: valor('worktree'), branch: valor('branch').replace(/^refs\/heads\//, '') }
    })
}

/** O Maestri copia o que o git ignora: o quadro só vale no andar da spec dele. */
export function quadroValido(andar: Andar) {
  const quadro = lerQuadro(andar.pasta)
  return quadro?.spec === andar.branch ? quadro : null
}

/** O mesmo para a linha da correção avulsa: só vale no andar da branch dela. */
function avulsaValida(andar: Andar): Avulsa | null {
  const caminho = join(andar.pasta, CAMINHO_DA_AVULSA)
  if (!existsSync(caminho)) return null
  const avulsa = JSON.parse(readFileSync(caminho, 'utf8')) as Avulsa
  return andar.branch === `${PREFIXO_DA_BRANCH_DE_CORRECAO}${avulsa.slug}` ? avulsa : null
}

/** As linhas em uso na máquina: em abertura, com tarefa ou com correção, de qualquer spec ou avulsa. */
export function ocupacoes(andares: readonly Andar[]): Ocupacao[] {
  return andares.flatMap((andar) => {
    const quadro = quadroValido(andar)
    const dasSpecs = (quadro?.linhas ?? [])
      .filter(ocupada)
      .map((linha) => ({ linha: linha.numero, dona: andar.branch, oQue: `a ${oQueFaz(linha)} de ${andar.branch.slice(PREFIXO_DA_BRANCH_DE_SPEC.length)}` }))
    const avulsa = avulsaValida(andar)
    return [...dasSpecs, ...(avulsa === null ? [] : [{ linha: avulsa.linha, dona: andar.branch, oQue: `a correção avulsa ${avulsa.slug}` }])]
  })
}

export const linhasLivres = (emUso: readonly Ocupacao[]) =>
  Array.from({ length: MAXIMO_DE_LINHAS }, (_, indice) => indice + 1).filter((linha) => !emUso.some((ocupacao) => ocupacao.linha === linha))

/** Item 1 da partida (techspec §5.1): a linha é de outra spec ou de uma avulsa. `null` quando `dona` pode usá-la. */
export function recusaDaLinhaDeOutra(emUso: readonly Ocupacao[], numero: number, dona: string): string | null {
  const deOutra = emUso.find((ocupacao) => ocupacao.linha === numero && ocupacao.dona !== dona)
  if (deOutra === undefined) return null
  const livres = linhasLivres(emUso)
  return `a linha ${String(numero)} está com ${deOutra.oQue}. Livre: ${livres.length === 0 ? 'nenhuma' : livres.join(', ')}.`
}

export function pastaDaMaquina(raiz: string): string {
  return join(git(raiz, 'rev-parse', '--path-format=absolute', '--git-common-dir'), 'educa')
}

export const caminhoDoRegistro = (raiz: string) => join(pastaDaMaquina(raiz), 'maquina.json')
export const caminhoDaTravaDaMaquina = (raiz: string) => join(pastaDaMaquina(raiz), 'maquina.lock')

const registroVazio = (): Registro => ({ specs: [], espera: [], pouso: null, validacao: null, decisoes: [], paradas: [] })

/** `null` quando o arquivo existe e não se lê: recriá-lo vazio apagaria os donos, as vezes e os números reservados. */
export function lerRegistro(caminho: string): Registro | null {
  if (!existsSync(caminho)) return registroVazio()
  let dado: Partial<Registro> | null
  try {
    dado = JSON.parse(readFileSync(caminho, 'utf8')) as Partial<Registro> | null
  } catch {
    return null
  }
  return LISTAS.every((lista) => Array.isArray(dado?.[lista])) ? (dado as Registro) : null
}

/** `||`, e não `??`: a spec que entrou no registro pelo `abrir` tem o dono vazio. */
export const orquestradorDe = (registro: Registro, funcionalidade: string): string =>
  registro.specs.find((spec) => spec.funcionalidade === funcionalidade)?.orquestrador || ORQUESTRADOR_SEM_DONO

/**
 * O registro e os andares como estão no disco, sem a trava e sem gravar: o registro é gravado por renomeação, e quem só
 * mostra nunca vê metade. Texto: por que não se vê a máquina.
 */
export function lerAMaquina(raiz: string): { registro: Registro; andares: Andar[] } | string {
  const arquivo = caminhoDoRegistro(raiz)
  const registro = lerRegistro(arquivo)
  if (registro === null) return `${arquivo} não se lê. Conserte o arquivo; nada foi gravado.`
  const andares = andaresDoGit(raiz)
  const sumido = andares.find((andar) => !existsSync(andar.pasta))
  if (sumido !== undefined) return `a pasta do andar ${sumido.pasta} sumiu, e não se sabe o que a linha dele fazia. Se ele foi apagado, rode \`git worktree prune\`.`
  return { registro, andares }
}

export interface Maquina {
  registro: Registro
  andares: Andar[]
  /** Grava o registro como está. Sem chamar, o que o comando mudou nele não vai para o disco. */
  gravar: () => void
}

/**
 * Roda `corpo` com a trava da máquina na mão. Registro que não se lê, pasta de andar que sumiu e trava não obtida no prazo
 * são recusa, sem gravar nada. A spec pousada sai do registro quando o `retro.md` dela está na `develop`.
 */
export async function comAMaquina<T>(raiz: string, opcoes: OpcoesDaMaquina, corpo: (maquina: Maquina) => T): Promise<T | Resultado> {
  const trava = await pegarTrava(caminhoDaTravaDaMaquina(raiz), opcoes.prazoDaMaquinaMs ?? PRAZO_DA_MAQUINA_MS)
  if (typeof trava === 'string') return recusa(trava === 'prazo' ? OUTRO_COMANDO : SEM_FLOCK)
  try {
    const arquivo = caminhoDoRegistro(raiz)
    const lida = lerAMaquina(raiz)
    if (typeof lida === 'string') return recusa(lida)
    const { registro, andares } = lida
    const vivas = registro.specs.filter((spec) => !(spec.pousada && tenta(raiz, 'cat-file', '-e', `develop:tasks/prd-${spec.funcionalidade}/retro.md`).ok))
    const gravar = () => gravarPorRenomeacao(arquivo, registro)
    const saiuAlguma = vivas.length !== registro.specs.length
    registro.specs = vivas
    if (!existsSync(arquivo) || saiuAlguma) gravar()
    return corpo({ registro, andares, gravar })
  } finally {
    await trava.soltar()
  }
}

export interface OpcoesDoDono extends OpcoesDaMaquina {
  arquiteto?: string | undefined
  terminalId?: string | undefined
}

function donoRegistrado(anterior: SpecRegistrada | undefined, funcionalidade: string, orquestrador: string, opcoes: OpcoesDoDono): SpecRegistrada {
  return {
    funcionalidade,
    orquestrador,
    terminalId: opcoes.terminalId ?? null,
    arquiteto: opcoes.arquiteto ?? anterior?.arquiteto ?? null,
    construcaoDesde: anterior?.construcaoDesde ?? null,
    pousada: anterior?.pousada ?? false,
  }
}

/** Registra ou regrava o dono da spec. O que a spec já tinha (`construcaoDesde`, `pousada`) fica. */
export async function dono(raiz: string, funcionalidade: string, orquestrador: string, opcoes: OpcoesDoDono = {}): Promise<Resultado> {
  return comAMaquina(raiz, opcoes, ({ registro, andares, gravar }) => {
    const anterior = registro.specs.find((spec) => spec.funcionalidade === funcionalidade)
    const branch = `${PREFIXO_DA_BRANCH_DE_SPEC}${funcionalidade}`
    if (anterior === undefined && !andares.some((andar) => andar.branch === branch)) {
      return recusa(`${funcionalidade} não está no registro e não tem andar (${branch}). Abra o andar da spec antes.`)
    }
    registro.specs = [...registro.specs.filter((spec) => spec.funcionalidade !== funcionalidade), donoRegistrado(anterior, funcionalidade, orquestrador, opcoes)]
    gravar()
    return { codigo: 0, texto: `${funcionalidade}: o Orquestrador é "${orquestrador}".` }
  })
}

/** Tira a spec do registro, com a vez e a espera dela. Com ou sem andar; nunca com linha em uso. */
export async function tirarDono(raiz: string, funcionalidade: string, opcoes: OpcoesDaMaquina = {}): Promise<Resultado> {
  return comAMaquina(raiz, opcoes, ({ registro, andares, gravar }) => {
    const branch = `${PREFIXO_DA_BRANCH_DE_SPEC}${funcionalidade}`
    const emUso = ocupacoes(andares).filter((ocupacao) => ocupacao.dona === branch)
    if (emUso.length > 0) return recusa(emUso.map((ocupacao) => `a linha ${String(ocupacao.linha)} está com ${ocupacao.oQue}`).join('; '))
    registro.specs = registro.specs.filter((spec) => spec.funcionalidade !== funcionalidade)
    registro.espera = registro.espera.filter((item) => item.dona !== funcionalidade)
    if (registro.pouso?.dona === funcionalidade) registro.pouso = null
    if (registro.validacao?.dona === funcionalidade) registro.validacao = null
    gravar()
    return { codigo: 0, texto: `${funcionalidade} saiu do registro da máquina, com a vez e a espera dela.` }
  })
}

const maiorDecisao = (texto: string) => Math.max(0, ...[...texto.matchAll(/^\*\*D(\d+) —/gm)].map((achado) => Number(achado[1])))

/** O maior número já tomado: na `develop`, no disco de cada andar (a decisão sem commit conta) e nas reservas. */
function maiorTomado(raiz: string, andares: readonly Andar[], reservadas: Registro['decisoes']): number {
  const naDevelop = tenta(raiz, 'show', `develop:${DOCUMENTO_DAS_DECISOES}`)
  const emDisco = andares
    .map((andar) => join(andar.pasta, DOCUMENTO_DAS_DECISOES))
    .filter((caminho) => existsSync(caminho))
    .map((caminho) => maiorDecisao(readFileSync(caminho, 'utf8')))
  return Math.max(naDevelop.ok ? maiorDecisao(naDevelop.saida) : 0, ...emDisco, ...reservadas.map((item) => item.numero))
}

/**
 * Reserva o próximo número de decisão: o maior entre a `develop`, o disco de cada andar (o térreo é um deles, e a decisão
 * ainda sem commit conta) e as reservas, mais um. O mesmo título devolve o mesmo número.
 */
export async function decisao(raiz: string, titulo: string, opcoes: OpcoesDaMaquina = {}): Promise<Resultado> {
  const limpo = titulo.trim()
  if (limpo === '') return recusa('a decisão pede o título entre aspas')
  return comAMaquina(raiz, opcoes, ({ registro, andares, gravar }) => {
    const reservada = registro.decisoes.find((item) => item.titulo === limpo)
    if (reservada !== undefined) return { codigo: 0, texto: `D${String(reservada.numero)}` }
    const numero = maiorTomado(raiz, andares, registro.decisoes) + 1
    const funcionalidade = branchDe(raiz)
      .replace(/^(spec|correcao)\//, '')
      .split(SUFIXO_DA_LINHA)[0] ?? ''
    registro.decisoes.push({ numero, titulo: limpo, funcionalidade })
    gravar()
    return { codigo: 0, texto: `D${String(numero)}` }
  })
}

/** O status do térreo leva as paradas de todos; sem nenhuma, sai. `false`: o `maestri` não respondeu no prazo. */
function publicarNoTerreo(raiz: string, paradas: Registro['paradas']): boolean {
  const argumentos =
    paradas.length === 0
      ? ['floor', 'status', '--clear']
      : ['floor', 'status', paradas.map((item) => `${item.terminal}: ${item.pergunta}`).join(' · '), '--state', 'blocked']
  return spawnSync('maestri', argumentos, { cwd: raiz, stdio: 'ignore', timeout: PRAZO_DO_MAESTRI_MS, killSignal: 'SIGKILL' }).status === 0
}

/** Registra a parada de um terminal (`pergunta` nula: limpa) e recompõe o status do térreo. */
export async function parada(raiz: string, terminal: string, pergunta: string | null, opcoes: OpcoesDaMaquina = {}): Promise<Resultado> {
  return comAMaquina(raiz, opcoes, ({ registro, gravar }) => {
    registro.paradas = registro.paradas.filter((item) => item.terminal !== terminal)
    if (pergunta !== null) registro.paradas.push({ terminal, pergunta })
    gravar()
    const feito = pergunta === null ? `Parada de ${terminal} limpa.` : `Parada de ${terminal} registrada.`
    if (publicarNoTerreo(raiz, registro.paradas)) return { codigo: 0, texto: feito }
    return { codigo: 3, texto: `${feito} O STATUS DO TÉRREO NÃO SAIU: o maestri não respondeu; publique à mão.` }
  })
}

const USO = 'use `dono <funcionalidade> <orquestrador> [--arquiteto <nome>]`, `dono <funcionalidade> --tirar`, `decisao "<título>"`, `parada <terminal> "<pergunta>"` ou `parada --limpa <terminal>`'

/** `null`: faltou argumento. */
function doDono(raiz: string, [funcionalidade, orquestrador]: string[], valores: { arquiteto?: string | undefined; tirar?: boolean | undefined }, ambiente: NodeJS.ProcessEnv): Promise<Resultado> | null {
  if (funcionalidade === undefined) return null
  if (valores.tirar === true) return tirarDono(raiz, funcionalidade, opcoesDaMaquina(ambiente))
  if (orquestrador === undefined) return null
  return dono(raiz, funcionalidade, orquestrador, { ...opcoesDaMaquina(ambiente), arquiteto: valores.arquiteto, terminalId: ambiente['MAESTRI_TERMINAL_ID'] })
}

/** `null`: faltou argumento. */
function daParada(raiz: string, [terminal, pergunta]: string[], limpa: string | undefined, opcoes: OpcoesDaMaquina): Promise<Resultado> | null {
  if (limpa !== undefined) return parada(raiz, limpa, null, opcoes)
  if (terminal === undefined || pergunta === undefined) return null
  return parada(raiz, terminal, pergunta, opcoes)
}

export async function executar(raiz: string, argumentos: string[], ambiente: NodeJS.ProcessEnv): Promise<Resultado> {
  let lidos
  try {
    lidos = parseArgs({ args: argumentos, allowPositionals: true, options: { arquiteto: { type: 'string' }, tirar: { type: 'boolean' }, limpa: { type: 'string' } } })
  } catch {
    return recusa(USO)
  }
  const [comando, ...resto] = lidos.positionals
  const opcoes = opcoesDaMaquina(ambiente)
  let pedido: Promise<Resultado> | null = null
  if (comando === 'dono') pedido = doDono(raiz, resto, lidos.values, ambiente)
  else if (comando === 'decisao') pedido = decisao(raiz, resto[0] ?? '', opcoes)
  else if (comando === 'parada') pedido = daParada(raiz, resto, lidos.values.limpa, opcoes)
  return pedido ?? recusa(USO)
}

if (import.meta.filename === process.argv[1]) {
  const resultado = await executar(process.cwd(), process.argv.slice(2), process.env)
  process.stdout.write(`${resultado.texto}\n`)
  process.exitCode = resultado.codigo
}
