// O tempo de cada linha (X9, techspec §5.5): o registro `<git-common-dir>/educa/linhas.jsonl` e a soma.
//
//   node tools/processo/linhas.ts tempo <funcionalidade> [--descontar <de>..<ate>]
//
// Cada comando que muda uma linha anota um evento, com a foto das pendentes da spec naquele instante: o que estava pronto e o
// que prendia cada uma. A linha sem trabalho leva o motivo da última foto. O registro só se grava e se poda sob a trava da
// máquina, e guarda 90 dias. Não leva dado de pessoa: número de tarefa, slug de correção e motivo de uma lista fechada (o texto
// do `segurar` não vem para cá).
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { parseArgs } from 'node:util'
import { comAMaquina, DONA_AVULSA, type Maquina, type OpcoesDaMaquina, pastaDaMaquina } from './maquina.ts'
import { lerPlano, situacaoDasPendentes } from './plano.ts'
import { lerQuadro, MAXIMO_DE_LINHAS, recusa, type Resultado } from './quadro.ts'

export const RETENCAO_DO_TEMPO_MS = 90 * 24 * 60 * 60 * 1000
const PERDIDO = 'O registro de tempo se perdeu'
const USO = 'use `tempo <funcionalidade> [--descontar <de>..<ate>]`'

type Presa = 'segurada' | 'arquivo em comum' | 'dependência'
export type Motivo = Presa | 'tarefa pronta sem partir' | 'sem tarefa pendente'

export interface Evento {
  quando: string
  /** A funcionalidade, ou `avulsa`. */
  dono: string
  /** Nula no `segurar`, no `soltar` e no `fechar`, que não são de uma linha. */
  linha: number | null
  evento: 'abrir' | 'partida' | 'encontro' | 'abandonar' | 'segurar' | 'soltar' | 'fechar' | 'avulsa' | 'soltou'
  tarefa: number | null
  correcao: string | null
  presas: { numero: number; motivo: Presa }[]
  prontas: number[]
}

export type Anotacao = Pick<Evento, 'dono' | 'linha' | 'evento'> & Partial<Pick<Evento, 'tarefa' | 'correcao'>>

export const caminhoDoTempo = (raiz: string) => join(pastaDaMaquina(raiz), 'linhas.jsonl')

export function lerEventos(raiz: string): Evento[] {
  const caminho = caminhoDoTempo(raiz)
  if (!existsSync(caminho)) return []
  const linhas = readFileSync(caminho, 'utf8')
    .split('\n')
    .filter((linha) => linha !== '')
  try {
    return linhas.map((linha) => JSON.parse(linha) as Evento)
  } catch {
    throw new Error(`${caminho} não se lê. Conserte a linha que não é JSON, ou apague o arquivo para recomeçar a conta`)
  }
}

/** A categoria do motivo que `situacaoDasPendentes` escreve: o que não é segurada nem dependência é o que não corre junto. */
const categoria = (motivo: string): Presa => (motivo.startsWith('segurada:') ? 'segurada' : motivo.startsWith('espera ') ? 'dependência' : 'arquivo em comum')

function fotografia(raiz: string, dono: string): Pick<Evento, 'presas' | 'prontas'> {
  const quadro = lerQuadro(raiz)
  const emCurso = (quadro?.linhas ?? []).flatMap((linha) => (linha.tarefa === null ? [] : [linha.tarefa]))
  // A avulsa não tem `tasks.md`: o plano dela é vazio.
  const { livres, presas } = situacaoDasPendentes(lerPlano(raiz, dono), emCurso, quadro?.segurando)
  return { presas: presas.map(({ numero, motivo }) => ({ numero, motivo: categoria(motivo) })), prontas: livres.map((tarefa) => tarefa.numero) }
}

/** Só se chama com a trava da máquina na mão. Devolve o aviso quando o evento não pôde ser gravado; nunca lança. */
export function anotar(raiz: string, anotacao: Anotacao, agora = new Date()): string {
  try {
    const evento: Evento = { quando: agora.toISOString(), tarefa: null, correcao: null, ...anotacao, ...fotografia(raiz, anotacao.dono) }
    const corte = agora.getTime() - RETENCAO_DO_TEMPO_MS
    const eventos = [...lerEventos(raiz).filter((antigo) => Date.parse(antigo.quando) >= corte), evento]
    const caminho = caminhoDoTempo(raiz)
    mkdirSync(dirname(caminho), { recursive: true })
    writeFileSync(`${caminho}.tmp`, eventos.map((item) => `${JSON.stringify(item)}\n`).join(''))
    renameSync(`${caminho}.tmp`, caminho)
    return ''
  } catch (erro) {
    return `${PERDIDO}: ${(erro as Error).message}`
  }
}

/** Para o comando que não está com a trava da máquina: ela é tomada para anotar e para o que `junto` muda no registro. */
export async function anotarComAMaquina(raiz: string, opcoes: OpcoesDaMaquina, anotacao: Anotacao, agora?: Date, junto?: (maquina: Maquina) => void): Promise<string> {
  const feito = await comAMaquina(raiz, opcoes, (maquina) => {
    junto?.(maquina)
    return anotar(raiz, anotacao, agora)
  })
  return typeof feito === 'string' ? feito : `${PERDIDO}: ${feito.texto}`
}

function motivoDe({ prontas, presas }: Evento): Motivo {
  if (prontas.length > 0) return 'tarefa pronta sem partir'
  return (['segurada', 'arquivo em comum', 'dependência'] as const).find((motivo) => presas.some((presa) => presa.motivo === motivo)) ?? 'sem tarefa pendente'
}

export interface Parcelas {
  tarefa: number
  correcao: number
  outra: number
  parada: Partial<Record<Motivo, number>>
}

export interface Soma {
  de: number
  ate: number
  linhas: Parcelas[]
}

type Intervalo = [number, number]

/**
 * Os milissegundos de cada linha desde o primeiro evento da spec até agora, ou até o `fechar` dela se ele é o último. `null`
 * sem evento nenhum. Os eventos vêm na ordem em que foram gravados.
 */
export function somar(eventos: readonly Evento[], funcionalidade: string, agora: number, desconto: Intervalo | null = null): Soma | null {
  const proprios = eventos.filter((evento) => evento.dono === funcionalidade)
  const [primeiro] = proprios
  const ultimo = proprios.at(-1)
  if (primeiro === undefined || ultimo === undefined) return null
  const de = Date.parse(primeiro.quando)
  const ate = ultimo.evento === 'fechar' ? Date.parse(ultimo.quando) : agora
  const linhas: Parcelas[] = Array.from({ length: MAXIMO_DE_LINHAS }, () => ({ tarefa: 0, correcao: 0, outra: 0, parada: {} }))
  const ocupantes = new Map<number, Evento>()
  let motivo: Motivo = 'sem tarefa pendente'
  let cursor = de
  const acumular = (fim: number) => {
    if (fim <= cursor) return
    const descontado = desconto === null ? 0 : Math.max(0, Math.min(fim, desconto[1]) - Math.max(cursor, desconto[0]))
    const duracao = fim - cursor - descontado
    linhas.forEach((parcelas, indice) => {
      const quem = ocupantes.get(indice + 1)
      if (quem === undefined) parcelas.parada[motivo] = (parcelas.parada[motivo] ?? 0) + duracao
      else if (quem.dono !== funcionalidade && quem.dono !== DONA_AVULSA) parcelas.outra += duracao
      else if (quem.tarefa !== null) parcelas.tarefa += duracao
      else parcelas.correcao += duracao
    })
    cursor = fim
  }
  for (const evento of eventos) {
    acumular(Math.min(Date.parse(evento.quando), ate))
    if (evento.dono === funcionalidade) motivo = motivoDe(evento)
    if (evento.linha === null) continue
    if (evento.evento === 'partida' || evento.evento === 'avulsa') ocupantes.set(evento.linha, evento)
    else ocupantes.delete(evento.linha)
  }
  acumular(ate)
  return { de, ate, linhas }
}

const minutos = (ms: number) => `${String(Math.round(ms / 60_000))} min`
const dataEHora = (ms: number) => new Date(ms).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })

function textoDaLinha({ tarefa, correcao, outra, parada }: Parcelas, indice: number): string {
  const motivos = Object.entries(parada)
  const total = motivos.reduce((soma, [, ms]) => soma + ms, 0)
  const porMotivo = motivos.length === 0 ? '' : ` (${motivos.map(([motivo, ms]) => `${motivo} ${minutos(ms)}`).join(', ')})`
  return `  linha ${String(indice + 1)}: tarefa ${minutos(tarefa)}, correção ${minutos(correcao)}, outra spec ${minutos(outra)}, sem trabalho ${minutos(total)}${porMotivo}`
}

/** `<de>..<ate>`, com data e hora que o `Date` lê. `undefined` quando não se lê ou o fim não vem depois do começo. */
export function lerIntervalo(texto: string): Intervalo | undefined {
  const [de = Number.NaN, ate = Number.NaN] = texto.split('..').map((parte) => Date.parse(parte))
  return ate > de ? [de, ate] : undefined
}

export function tempo(raiz: string, funcionalidade: string, opcoes: { descontar?: string | undefined; agora?: Date } = {}): Resultado {
  const desconto = opcoes.descontar === undefined ? null : lerIntervalo(opcoes.descontar)
  if (desconto === undefined) return recusa(`"${opcoes.descontar ?? ''}" não é um intervalo: use <de>..<ate>, com data e hora (2027-01-01T18:00..2027-01-02T08:00)`)
  let eventos: Evento[]
  try {
    eventos = lerEventos(raiz)
  } catch (erro) {
    return recusa((erro as Error).message)
  }
  const soma = somar(eventos, funcionalidade, (opcoes.agora ?? new Date()).getTime(), desconto)
  if (soma === null) return recusa(`não há registro de tempo de ${funcionalidade}`)
  const cabecalho = `Tempo das linhas de ${funcionalidade}, de ${dataEHora(soma.de)} a ${dataEHora(soma.ate)}:`
  return { codigo: 0, texto: [cabecalho, ...soma.linhas.map(textoDaLinha)].join('\n') }
}

export function executarTempo(raiz: string, argumentos: string[]): Resultado {
  let lidos
  try {
    lidos = parseArgs({ args: argumentos, allowPositionals: true, options: { descontar: { type: 'string', multiple: true } } })
  } catch {
    return recusa(USO)
  }
  const [funcionalidade] = lidos.positionals
  const [descontar, repetido] = lidos.values.descontar ?? []
  // O `parseArgs` ficaria só com o último: uma spec de vários dias sairia com a conta errada, calada.
  if (repetido !== undefined) return recusa(`o \`--descontar\` só vale uma vez: ${USO}`)
  return funcionalidade === undefined ? recusa(USO) : tempo(raiz, funcionalidade, { descontar })
}
