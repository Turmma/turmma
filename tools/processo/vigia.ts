// O filtro da vigia: diz ao Orquestrador se há o que olhar (D79, revista em 11/10/2026).
//
//   node tools/processo/vigia.ts            imprime `/vigia` quando há o que olhar, e nada quando não há
//   node tools/processo/vigia.ts --andar    o andar da spec de quem roda, para o pre-run olhar o quadro dela
//   node tools/processo/vigia.ts --inicio   o que é deste Orquestrador, para o início de sessão
//   node tools/processo/vigia.ts --feita    grava que a limpeza do contexto deste Orquestrador aconteceu
//
// Com dois Orquestradores (X9, RF17), cada um tem a sua limpeza, o seu relógio e a sua rotina: o segundo leva o `2` no nome de
// cada um, tirado do nome do terminal. Com outro dono no registro da máquina, a vigia olha só os pares das linhas da spec dela,
// o Arquiteto dela e o Validador quando a vez é dela; sem outro dono, o time todo. Limite declarado: o par de uma correção
// avulsa não é de spec nenhuma e não é olhado quando há outro dono, e a vigia acorda com ele trabalhando.
//
// O `maquina.ts` só é carregado onde há registro: sem ele, tudo vale como antes das duas specs.
//
// Quem o roda é o `--pre-run` da rotina (`vigia-pre-run.sh`): com a saída vazia, o Orquestrador nem é acordado. No F3, 96 de
// 100 vigias acordaram para responder "nada a fazer". Na dúvida, imprime: erro ao falar com o Maestri, terminal que não se
// reconhece ou tela que não se lê imprimem `/vigia`.
import { execFileSync, spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import type { Andar, Registro, SpecRegistrada } from './maquina.ts'

/** Os terminais do time, com o número da linha quando há mais de uma. Outro terminal ligado ao Orquestrador não conta. */
const TERMINAL_DO_TIME = /^(Arquiteto|Implementador|Mesa|Validador)( \d+)?$/

/** Os terminais do time entre os agentes ligados, como o `maestri list` os imprime. */
export function nomesDoTime(saidaDoList: string): string[] {
  const ligados = saidaDoList.slice(saidaDoList.indexOf('Connected agents:'))
  return [...ligados.matchAll(/^\s*- name: "([^"]+)"/gm)].map((achado) => achado[1] ?? '').filter((nome) => TERMINAL_DO_TIME.test(nome))
}

/**
 * O rodapé do Claude Code com comando em segundo plano: `⏵⏵ bypass permissions on · 1 shell · ↓ to manage`. É o portão que o
 * Implementador solta e espera: o turno acaba, e o aviso de fim acorda o terminal sozinho. Só o rodapé conta, e não o
 * `· 1 shell still running` que fica no histórico depois de o comando acabar (05/11/2026).
 */
const RODAPE_COM_COMANDO = /· \d+ shells? ·/

/** Quantas linhas do fim da tela são o rodapé: a caixa de entrada e a barra de baixo. */
const LINHAS_DO_RODAPE = 4

/** O Claude Code mostra "esc to interrupt" enquanto o turno corre, e o rodapé conta o comando que roda em segundo plano. */
export function estaTrabalhando(tela: string): boolean {
  const linhas = tela.trimEnd().split('\n')
  return (
    linhas.slice(-25).some((linha) => linha.includes('esc to interrupt')) ||
    linhas.slice(-LINHAS_DO_RODAPE).some((linha) => RODAPE_COM_COMANDO.test(linha))
  )
}

/** Quanto um terminal trabalha sem a vigia olhar: o prazo da tarefa pequena (`.claude/skills/vigia/SKILL.md`). */
export const SEM_OLHAR_MS = 2 * 60 * 60 * 1000

export interface Decisao {
  acordar: boolean
  motivo: string
  /** Desde quando cada terminal é visto trabalhando sem parar, em ISO: o que se grava para a próxima vez. */
  visto: Record<string, string>
}

export function decidir(telas: Readonly<Record<string, string>>, visto: Readonly<Record<string, string>>, agora: Date): Decisao {
  const trabalhando = Object.keys(telas).filter((nome) => estaTrabalhando(telas[nome] ?? ''))
  if (trabalhando.length === 0) return { acordar: true, motivo: Object.keys(telas).length === 0 ? 'nenhum terminal do time ligado' : 'ninguém trabalhando', visto: {} }
  const agoraVisto: Record<string, string> = {}
  const demorados: string[] = []
  for (const nome of trabalhando) {
    const desde = visto[nome] ?? agora.toISOString()
    const demorou = agora.getTime() - new Date(desde).getTime() >= SEM_OLHAR_MS
    if (demorou) demorados.push(nome)
    // Acordado por demora, o relógio recomeça: a vigia volta a olhar em duas horas, e não a cada meia hora.
    agoraVisto[nome] = demorou ? agora.toISOString() : desde
  }
  return demorados.length > 0
    ? { acordar: true, motivo: `${demorados.join(', ')} trabalha há duas horas sem a vigia olhar`, visto: agoraVisto }
    : { acordar: false, motivo: `${trabalhando.join(', ')} trabalhando`, visto: agoraVisto }
}

/** Quanto a limpeza do Orquestrador pode demorar depois de pedida: o `sleep 25` do comando, com folga larga. */
export const LIMPEZA_DEMORA_MS = 10 * 60 * 1000

/** `.processo/limpeza.json`: quando o Orquestrador pediu a limpeza do contexto dele e quando o início de sessão a viu feita (RF27). */
export interface Limpeza {
  pedida?: string
  feita?: string
}

/**
 * A rotina `Limpa o Orquestrador` pula o disparo se o terminal dele estiver ocupado, e ninguém vê. Pedida há mais de dez
 * minutos sem uma `feita` igual ou depois dela, a limpeza se perdeu. Data que não se lê conta como perdida: na dúvida, acorda.
 */
export function limpezaPerdida(limpeza: Limpeza, agora: Date): boolean {
  if (limpeza.pedida === undefined) return false
  const pedida = Date.parse(limpeza.pedida)
  if (Date.parse(limpeza.feita ?? '') >= pedida) return false
  return !(agora.getTime() - pedida <= LIMPEZA_DEMORA_MS)
}

/** Une a limpeza perdida à decisão da vigia: ela acorda o Orquestrador mesmo com o time trabalhando. */
export function comLimpeza(decisao: Decisao, limpeza: Limpeza, agora: Date): Decisao {
  if (!limpezaPerdida(limpeza, agora)) return decisao
  return { ...decisao, acordar: true, motivo: `a limpeza pedida às ${limpeza.pedida ?? ''} não aconteceu` }
}

/**
 * Une à decisão o conteúdo de `.processo/limpeza.json` como está no disco (`null`: não há arquivo). O que não é JSON, e o JSON
 * que não é um objeto (`null`, lista, texto, número), não diz se a limpeza aconteceu: acorda, com o motivo dito (M5 da retro da X7).
 */
export function comLimpezaDoArquivo(decisao: Decisao, conteudo: string | null, agora: Date): Decisao {
  if (conteudo === null) return decisao
  const ilegivel = (porque: string): Decisao => ({ ...decisao, acordar: true, motivo: `.processo/limpeza.json ${porque}: não dá para saber se a limpeza aconteceu` })
  let lido: unknown
  try {
    lido = JSON.parse(conteudo)
  } catch {
    return ilegivel('não é JSON')
  }
  if (typeof lido !== 'object' || lido === null || Array.isArray(lido)) return ilegivel('não é um objeto')
  return comLimpeza(decisao, lido as Limpeza, agora)
}

/** O `ORQUESTRADOR_SEM_DONO` do `maquina.ts`: a spec que ninguém registrou é do Orquestrador que o térreo sempre teve. */
const SEM_DONO = 'Orquestrador'

/** O nome do terminal que roda o comando, como o `maestri list` o imprime em "You:"; vazio quando não se lê. */
export function meuNome(saidaDoList: string): string {
  return /^You:\s*\n\s*- name: "([^"]+)"/m.exec(saidaDoList)?.[1] ?? ''
}

/** `-2` no `Orquestrador 2`, e vazio no primeiro: o sufixo da limpeza e do relógio de cada um. */
export function sufixoDe(nome: string): string {
  const numero = / (\d+)$/.exec(nome)?.[1]
  return numero === undefined ? '' : `-${numero}`
}

const donaDoTerminal = (registro: Registro, terminalId: string | undefined): SpecRegistrada | undefined =>
  registro.specs.find((spec) => spec.terminalId === terminalId && spec.orquestrador !== '')

/** O nome com que o registro conhece este terminal: o da spec do id dele, ou o que o Maestri diz. */
export function quemSou(registro: Registro, terminalId: string | undefined, nomeNoMaestri: string): string {
  return donaDoTerminal(registro, terminalId)?.orquestrador ?? nomeNoMaestri
}

/**
 * Há spec de outro? A de dono escrito e diferente é. A sem dono é do `Orquestrador`, e só conta como de outro para quem
 * registrou a sua com outro nome: o primeiro terminal que nunca registrou nada segue olhando o time todo.
 */
function haOutroDono(registro: Registro, eu: string): boolean {
  const registrado = registro.specs.some((spec) => spec.orquestrador === eu)
  const semDonoEDeOutro = registrado && eu !== SEM_DONO
  return registro.specs.some((spec) => (spec.orquestrador === '' ? semDonoEDeOutro : spec.orquestrador !== eu))
}

const ehMinha = (spec: SpecRegistrada, eu: string): boolean => (spec.orquestrador || SEM_DONO) === eu

const parDaLinha = (numero: number): string[] =>
  numero === 1 ? ['Implementador', 'Mesa'] : [`Implementador ${String(numero)}`, `Mesa ${String(numero)}`]

/** Os terminais que a vigia de `eu` olha. `linhasDe` dá as linhas ocupadas de uma spec. */
export function terminaisDaVigia(nomes: readonly string[], eu: string, registro: Registro, linhasDe: (funcionalidade: string) => readonly number[]): string[] {
  if (!haOutroDono(registro, eu)) return [...nomes]
  const meus = new Set(
    registro.specs
      .filter((spec) => ehMinha(spec, eu))
      .flatMap((spec) => [
        ...linhasDe(spec.funcionalidade).flatMap(parDaLinha),
        ...(spec.arquiteto === null ? [] : [spec.arquiteto]),
        ...(registro.validacao?.dona === spec.funcionalidade ? ['Validador'] : []),
      ]),
  )
  return nomes.filter((nome) => meus.has(nome))
}

interface Mundo {
  registro: Registro
  andares: Andar[]
  andarDe: (funcionalidade: string) => Andar | undefined
  linhasDe: (funcionalidade: string) => number[]
}

async function carregarMundo(raiz: string): Promise<Mundo> {
  const { lerAMaquina, quadroValido } = await import('./maquina.ts')
  const { ocupada } = await import('./quadro.ts')
  const lida = lerAMaquina(raiz)
  if (typeof lida === 'string') throw new Error(lida)
  const andarDe = (funcionalidade: string) => lida.andares.find((andar) => andar.branch === `spec/${funcionalidade}`)
  const linhasDe = (funcionalidade: string) => {
    const andar = andarDe(funcionalidade)
    return andar === undefined ? [] : (quadroValido(andar)?.linhas ?? []).filter(ocupada).map((linha) => linha.numero)
  }
  return { ...lida, andarDe, linhasDe }
}

/** `null`: não há registro da máquina (ou não é um repositório). Registro que existe e não se lê lança. */
async function mundoComRegistro(raiz: string): Promise<Mundo | null> {
  const comum = spawnSync('git', ['rev-parse', '--path-format=absolute', '--git-common-dir'], { cwd: raiz, encoding: 'utf8' })
  // Fora de um repositório a saída é vazia, e não há o arquivo.
  if (!existsSync(join(comum.stdout.trim(), 'educa', 'maquina.json'))) return null
  return carregarMundo(raiz)
}

/** O andar que o pre-run olha: o primeiro de spec, como antes; com outro dono no registro, o primeiro da spec de `eu`. */
export function andarDaVigia(registro: Registro, andares: readonly Andar[], eu: string): string {
  const outro = haOutroDono(registro, eu)
  const achado = andares.find((andar) => {
    const funcionalidade = /^spec\/(?!.*--l\d+$)(.+)$/.exec(andar.branch)?.[1]
    if (funcionalidade === undefined) return false
    const spec = registro.specs.find((registrada) => registrada.funcionalidade === funcionalidade)
    if (spec?.pousada === true) return false
    return !outro || (spec !== undefined && ehMinha(spec, eu))
  })
  return achado?.pasta ?? ''
}

/**
 * O que o início de sessão diz a um Orquestrador: a spec dele e o andar, a retro da que pousou, ou os donos, e a limpeza e a
 * vigia que são dele. Vazio quando nenhuma spec tem dono: vale o aviso de sempre. `temRetro`: o `retro.md` está na `develop`.
 */
export function textoDoInicio(
  registro: Registro,
  andarDe: (funcionalidade: string) => string | undefined,
  terminalId: string | undefined,
  temRetro: (funcionalidade: string) => boolean,
): string {
  if (registro.specs.every((spec) => spec.orquestrador === '')) return ''
  const vivas = registro.specs.filter((spec) => spec.orquestrador !== '' && !(spec.pousada && temRetro(spec.funcionalidade)))
  const eu = donaDoTerminal(registro, terminalId)?.orquestrador
  if (eu === undefined) {
    const donos = vivas.map((spec) => `${spec.funcionalidade} → ${spec.orquestrador}`).join('; ')
    return `Este terminal não está no registro da máquina. Donos: ${donos || 'nenhum'}. Nenhuma spec é sua até registrar; se uma é: node tools/processo/maquina.ts dono <funcionalidade> <seu nome>.`
  }
  const minhas = vivas
    .filter((spec) => spec.orquestrador === eu)
    .map((spec) =>
      spec.pousada
        ? `A sua é a retro de ${spec.funcionalidade}: ela pousou, e o retro.md não está na develop.`
        : `A sua spec é ${spec.funcionalidade}, no andar ${andarDe(spec.funcionalidade) ?? '(sem andar)'}.`,
    )
  const numero = sufixoDe(eu)
  return [
    `Você é o ${eu}.`,
    ...(minhas.length === 0 ? ['Nenhuma spec aberta é sua.'] : minhas),
    `A sua limpeza é a rotina \`Limpa o Orquestrador${numero.replace('-', ' ')}\` (.processo/limpeza${numero}.json), e a sua vigia, \`Vigia do processo${numero.replace('-', ' ')}\`.`,
  ].join('\n')
}

/**
 * O sufixo de quem acabou de limpar o contexto. `null`: há donos no registro e não se sabe qual é este terminal, e gravar no
 * arquivo do outro daria por feita uma limpeza que não aconteceu.
 */
export function sufixoDoTerminal(registro: Registro, terminalId: string | undefined, nomeNoMaestri: () => string): string | null {
  if (terminalId === undefined) return ''
  const eu = quemSou(registro, terminalId, '') || nomeNoMaestri()
  if (eu !== '') return sufixoDe(eu)
  return registro.specs.some((spec) => spec.orquestrador !== '') ? null : ''
}

/** Acrescenta `feita` ao `.processo/limpeza.json`, mantendo a `pedida`; o que não é um objeto é refeito. */
export function gravarFeita(arquivo: string, agora: Date): void {
  let lida: unknown
  try {
    lida = JSON.parse(readFileSync(arquivo, 'utf8'))
  } catch {
    lida = {}
  }
  // O `null` passa por `object`, e espalhado não deixa chave nenhuma.
  const limpeza = typeof lida === 'object' && !Array.isArray(lida) ? lida : {}
  mkdirSync(dirname(arquivo), { recursive: true })
  // Por renomeação, como o registro: a vigia que lê no meio vê o arquivo de antes, e não metade. Não vem do `quadro.ts`
  // porque este roda também onde só há o `vigia.ts`.
  const provisorio = `${arquivo}.${String(process.pid)}.tmp`
  writeFileSync(provisorio, `${JSON.stringify({ ...limpeza, feita: agora.toISOString() }, null, 2)}\n`)
  renameSync(provisorio, arquivo)
}

const maestri = (...argumentos: string[]) => execFileSync('maestri', argumentos, { encoding: 'utf8', timeout: 15_000, stdio: ['ignore', 'pipe', 'ignore'] })

function nomeNoMaestri(): string {
  try {
    return meuNome(maestri('list'))
  } catch {
    return ''
  }
}

async function registrarFeita(raiz: string, terminalId: string | undefined): Promise<void> {
  const mundo = await mundoComRegistro(raiz)
  const sufixo = mundo === null ? '' : sufixoDoTerminal(mundo.registro, terminalId, nomeNoMaestri)
  if (sufixo !== null) gravarFeita(join(raiz, '.processo', `limpeza${sufixo}.json`), new Date())
}

async function doInicio(raiz: string, terminalId: string | undefined): Promise<string> {
  const mundo = await mundoComRegistro(raiz)
  if (mundo === null) return ''
  const temRetro = (funcionalidade: string) => spawnSync('git', ['cat-file', '-e', `develop:tasks/prd-${funcionalidade}/retro.md`], { cwd: raiz }).status === 0
  return textoDoInicio(mundo.registro, (funcionalidade) => mundo.andarDe(funcionalidade)?.pasta, terminalId, temRetro)
}

async function doAndar(raiz: string, terminalId: string | undefined): Promise<string> {
  const mundo = await carregarMundo(raiz)
  return andarDaVigia(mundo.registro, mundo.andares, quemSou(mundo.registro, terminalId, nomeNoMaestri()))
}

async function filtrar(raiz: string, terminalId: string | undefined): Promise<string> {
  let decisao: Decisao
  try {
    const lista = maestri('list')
    const mundo = await mundoComRegistro(raiz)
    // Sem registro na máquina, tudo como antes das duas specs: o time todo e os arquivos de sempre.
    const eu = mundo === null ? '' : quemSou(mundo.registro, terminalId, meuNome(lista))
    const time = nomesDoTime(lista)
    const olhados = mundo === null ? time : terminaisDaVigia(time, eu, mundo.registro, mundo.linhasDe)
    const sufixo = sufixoDe(eu)
    const registro = join(raiz, '.processo', `vigia${sufixo}.json`)
    const arquivoDaLimpeza = join(raiz, '.processo', `limpeza${sufixo}.json`)
    const telas = Object.fromEntries(olhados.map((nome) => [nome, maestri('check', nome)]))
    const visto = existsSync(registro) ? (JSON.parse(readFileSync(registro, 'utf8')) as Record<string, string>) : {}
    const conteudoDaLimpeza = existsSync(arquivoDaLimpeza) ? readFileSync(arquivoDaLimpeza, 'utf8') : null
    const agora = new Date()
    decisao = comLimpezaDoArquivo(decidir(telas, visto, agora), conteudoDaLimpeza, agora)
    mkdirSync(dirname(registro), { recursive: true })
    writeFileSync(registro, `${JSON.stringify(decisao.visto, null, 2)}\n`)
  } catch {
    decisao = { acordar: true, motivo: 'não consegui ler o time', visto: {} }
  }
  return decisao.acordar ? '/vigia\n' : ''
}

if (import.meta.filename === process.argv[1]) {
  const modo = process.argv[2]
  const terminalId = process.env['MAESTRI_TERMINAL_ID']
  const daPasta = join(import.meta.dirname, '..', '..')
  // O início de sessão responde pelo checkout de onde o hook o chama (`CLAUDE_PROJECT_DIR`); o resto, pelo do próprio arquivo.
  if (modo === '--feita') await registrarFeita(process.cwd(), terminalId)
  else if (modo === '--inicio') process.stdout.write(await doInicio(process.cwd(), terminalId))
  else if (modo === '--andar') process.stdout.write(await doAndar(daPasta, terminalId))
  else process.stdout.write(await filtrar(daPasta, terminalId))
}
