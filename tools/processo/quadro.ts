// O quadro das linhas de uma spec (`.processo/linhas.json`), a trava por `flock` e o pouco que `linhas.ts` e `maquina.ts`
// dividem. Não importa `linhas.ts`, `estado.ts` nem `maquina.ts`: os três o importam, e a guarda de camadas recusa ciclo.
//
// O quadro só muda sob a trava dele (`.processo/linhas.lock`, do andar da spec). Quem muda relê o quadro depois de pegar a
// trava e grava só a própria linha: dois comandos de linhas diferentes, ao mesmo tempo, não se desfazem.
import { execFileSync, spawn } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'

/** O prefixo da branch de uma spec: é o que separa "validada, falta pousar" de "pousada, falta a retro". */
export const PREFIXO_DA_BRANCH_DE_SPEC = 'spec/'
export const SUFIXO_DA_LINHA = '--l'

/**
 * Quantas linhas cabem na máquina: uma por ambiente de teste que não é o 0, o do térreo e da esteira
 * (`ULTIMO_AMBIENTE_DE_TESTE`, em `tools/ci/compose.ts`; o teste confere que os dois andam juntos). Não é importado
 * de lá porque aquele módulo decide o ambiente e grava arquivo ao ser carregado.
 */
export const MAXIMO_DE_LINHAS = 3
export const CAMINHO_DO_QUADRO = '.processo/linhas.json'
export const CAMINHO_DA_TRAVA = '.processo/linhas.lock'
/** Quanto quem espera a trava espera antes de desistir com "encontro em curso". */
export const PRAZO_DA_TRAVA_MS = 15 * 60 * 1000

export function branchDaLinha(spec: string, numero: number): string {
  return `${spec}${SUFIXO_DA_LINHA}${String(numero)}`
}

export function git(raiz: string, ...argumentos: string[]): string {
  // Só o fim: a primeira coluna do `git status --porcelain` é um espaço que diz alguma coisa.
  return execFileSync('git', argumentos, { cwd: raiz, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trimEnd()
}

export function tenta(raiz: string, ...argumentos: string[]): { ok: boolean; saida: string } {
  try {
    return { ok: true, saida: git(raiz, ...argumentos) }
  } catch (erro) {
    const { stdout, stderr } = erro as { stdout?: string; stderr?: string }
    return { ok: false, saida: `${stdout ?? ''}${stderr ?? ''}`.trim() }
  }
}

export const branchDe = (raiz: string) => tenta(raiz, 'symbolic-ref', '--short', '-q', 'HEAD').saida

export interface Resultado {
  /**
   * 0 feito; 1 recusado, nada mudou; 3 feito, mas o push (ou o `maestri`) falhou; 4 conflito no encontro, nada mudou; 5 a
   * verificação do encontro ficou vermelha ou passou do prazo: a spec não andou e a linha voltou ao commit de antes do merge.
   */
  codigo: number
  texto: string
}

export const recusa = (texto: string): Resultado => ({ codigo: 1, texto: `RECUSADO: ${texto}` })

export interface Linha {
  numero: number
  checkout: string
  tarefa: number | null
  correcao: string | null
  /** Quando a linha partiu, em ISO: é o que a vigia compara com o porte da tarefa. */
  desde: string | null
  /** A branch de onde a linha parte (a da spec), gravada ao abrir: é com ela que o `conferir` compara. */
  base?: string
  /** O `abrir` gravou a linha e o `npm ci` ainda roda: a linha está em uso, mas ainda não tem onde trabalhar. */
  abrindo?: boolean
  /** De qual `abrir` é a abertura em curso: a volta dele só mexe na linha se a marca do quadro for a dele. */
  abertura?: string
}

/** A tarefa que o Orquestrador segurou (`tudo`: todas da spec): ela não conta como pronta até o `soltar`. */
export interface Segurada {
  tarefa: number | 'tudo'
  motivo: string
}

export interface Quadro {
  spec: string
  linhas: Linha[]
  segurando?: Segurada[]
}

export const comTrabalho = (linha: Linha) => linha.tarefa !== null || linha.correcao !== null
export const ocupada = (linha: Linha) => comTrabalho(linha) || linha.abrindo === true
export const oQueFaz = (linha: Linha) =>
  linha.tarefa !== null ? `tarefa ${String(linha.tarefa)}.0` : linha.correcao !== null ? `correção ${linha.correcao}` : linha.abrindo === true ? 'abertura em curso' : 'ociosa'

export const hora = (iso: string | null) => (iso === null ? '' : new Date(iso).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }))

/** A linha 1 usa o par que o térreo sempre teve; as outras, um par com o número dela. */
export const terminaisDa = (numero: number) => (numero === 1 ? 'Implementador e Mesa' : `Implementador ${String(numero)} e Mesa ${String(numero)}`)

export function lerQuadro(raiz: string): Quadro | null {
  const caminho = join(raiz, CAMINHO_DO_QUADRO)
  return existsSync(caminho) ? (JSON.parse(readFileSync(caminho, 'utf8')) as Quadro) : null
}

/** Grava por renomeação: quem lê sem a trava (o comando que só mostra) nunca vê metade. */
export function gravarPorRenomeacao(caminho: string, conteudo: unknown): void {
  mkdirSync(dirname(caminho), { recursive: true })
  const provisorio = `${caminho}.${String(process.pid)}.tmp`
  writeFileSync(provisorio, `${JSON.stringify(conteudo, null, 2)}\n`)
  renameSync(provisorio, caminho)
}

export function gravarQuadro(raiz: string, quadro: Quadro): void {
  gravarPorRenomeacao(join(raiz, CAMINHO_DO_QUADRO), { ...quadro, linhas: [...quadro.linhas].sort((a, b) => a.numero - b.numero) })
}

/**
 * Muda uma linha, e só ela: relê o quadro do disco, entrega a linha que está lá a `mudar` e grava o que ele devolve
 * (`null` tira a linha). Só se chama sob a trava; o quadro que o comando leu no começo pode ter mudado enquanto ele
 * esperava a trava, e é o do disco que vale. O que o quadro tem além das linhas (`segurando`) fica.
 */
export function gravarLinha(raiz: string, spec: string, numero: number, mudar: (atual: Linha | undefined) => Linha | null): void {
  const quadroDoDisco = lerQuadro(raiz) ?? { spec, linhas: [] }
  const nova = mudar(quadroDoDisco.linhas.find((linha) => linha.numero === numero))
  gravarQuadro(raiz, { ...quadroDoDisco, spec, linhas: [...quadroDoDisco.linhas.filter((linha) => linha.numero !== numero), ...(nova === null ? [] : [nova])] })
}

const SAIDA_DE_PRAZO_DO_FLOCK = 99

export interface Trava {
  soltar: () => Promise<void>
}

/**
 * A trava é um `flock` que fica de pé segurando o arquivo enquanto o `cat` espera a entrada padrão: soltar é fechá-la, e
 * morrer (até com SIGKILL) fecha também, o que solta a trava sem ninguém limpar nada. O `flock` do kernel é o que o Node
 * não tem.
 */
export async function pegarTrava(caminho: string, prazoMs: number): Promise<Trava | 'prazo' | 'falhou'> {
  mkdirSync(dirname(caminho), { recursive: true })
  const filho = spawn('flock', ['-w', String(prazoMs / 1000), '-E', String(SAIDA_DE_PRAZO_DO_FLOCK), caminho, 'sh', '-c', 'echo travado; cat >/dev/null'], {
    // O `flock` lê o prazo com a vírgula do idioma da máquina: "0.3" é inválido em português. Em C é sempre o ponto.
    env: { ...process.env, LC_ALL: 'C' },
    stdio: ['pipe', 'pipe', 'ignore'],
  })
  filho.stdin.on('error', () => undefined)
  const acabou = new Promise<number | null>((fim) => filho.once('close', fim))
  return new Promise((resolver) => {
    filho.once('error', () => resolver('falhou'))
    filho.stdout.once('data', () => resolver({ soltar: async () => { filho.stdin.end(); await acabou } }))
    void acabou.then((codigo) => resolver(codigo === SAIDA_DE_PRAZO_DO_FLOCK ? 'prazo' : 'falhou'))
  })
}

export const ENCONTRO_EM_CURSO = `encontro em curso: outro comando de linhas está com o quadro (a trava ${CAMINHO_DA_TRAVA}). Tente de novo quando ele terminar.`
export const SEM_FLOCK = 'o flock não rodou nesta máquina, e sem ele o quadro não tem trava: instale o util-linux'

/** Roda `corpo` com a trava do quadro da spec na mão; quem não a consegue no prazo recebe a recusa "encontro em curso". */
export async function sobATrava<T>(raiz: string, opcoes: { prazoDaTravaMs?: number }, corpo: () => T | Promise<T>): Promise<T | Resultado> {
  const trava = await pegarTrava(join(raiz, CAMINHO_DA_TRAVA), opcoes.prazoDaTravaMs ?? PRAZO_DA_TRAVA_MS)
  if (typeof trava === 'string') return recusa(trava === 'prazo' ? ENCONTRO_EM_CURSO : SEM_FLOCK)
  try {
    return await corpo()
  } finally {
    await trava.soltar()
  }
}
