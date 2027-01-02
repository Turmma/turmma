// Linhas: tarefas da mesma spec correndo ao mesmo tempo (D79, revista em 11/10/2026).
//
//   node tools/processo/linhas.ts                          o quadro: as três linhas, a espera e o que parte agora
//   node tools/processo/linhas.ts abrir <n> <checkout>     registra a linha n, no checkout do andar dela
//   node tools/processo/linhas.ts abandonar <n>            solta a linha n: o que ela fazia deixa de ser dela
//   node tools/processo/linhas.ts partida <n> <N>          leva a linha à ponta da spec e anota a tarefa N nela
//   node tools/processo/linhas.ts partida <n> correcao:<slug>
//   node tools/processo/linhas.ts encontro <n>             traz a spec para a linha, avança a spec e faz o push
//   node tools/processo/linhas.ts segurar <N|tudo> "<motivo>"   a tarefa deixa de contar como pronta
//                                                     (o motivo não leva dado de pessoa nem segredo)
//   node tools/processo/linhas.ts soltar <N|tudo>
//   node tools/processo/linhas.ts fechar                   confere que tudo se encontrou e desfaz o quadro
//   node tools/processo/linhas.ts avulsa <n> <checkout> | --soltar <slug> | --desistir <slug>   (`espera.ts`)
//   node tools/processo/linhas.ts tempo <func> [--descontar <de>..<ate>]                        (`tempo.ts`)
//   node tools/processo/linhas.ts conferir [--em-curso]    no andar de uma correção avulsa: marca, revisões, árvore e push
//
// Roda sempre no andar da spec, que é onde as linhas se encontram. Uma linha é um andar com a branch
// `spec/<func>--l<n>`, o ambiente de teste `n` (`tools/ci/compose.ts`) e um par de terminais (`Implementador n` e
// `Mesa n`). O que cada linha faz fica em `.processo/linhas.json`, e não no `estado.md`: o Orquestrador limpa o
// contexto a cada tarefa, as tarefas fecham intercaladas, e o que corre junto é conta, não memória.
//
// O quadro só muda sob uma trava (`flock` em `.processo/linhas.lock`, do andar da spec). Quem muda relê o quadro depois
// de pegar a trava e grava só a própria linha: dois comandos de linhas diferentes, ao mesmo tempo, não se desfazem. O
// `abrir` é o único que larga a trava no meio: ele grava a linha como ocupada, solta a trava para o `npm ci` (minutos) e
// pega de novo para gravá-la livre.
//
// As três linhas são da máquina, e não da spec (X9): o `abrir` e a `partida` conferem, sob a trava da máquina
// (`maquina.ts`), que a linha não é de outra spec nem de uma correção avulsa, na mesma posse em que a gravam. Ali também
// passa a prioridade entre as specs (`prioridade.ts`): a seguinte não leva a linha de que a atual precisa, e nenhuma roda
// tarefa que se toca com o que a outra tem em curso. A correção avulsa, ou a da atual, que não acha linha entra na espera
// (`espera.ts`) e vem antes de tarefa nova das duas. Cada comando que muda uma linha anota o tempo (`tempo.ts`).
//
// O encontro verifica antes de avançar a spec (RF3): depois do merge da spec na linha, `npm run typecheck` e `npm run lint`
// no checkout dela (com `npm ci` antes, se o lock mudou), com prazo e em grupo de processo próprio. Vermelho ou prazo: o
// grupo morre, a linha volta ao commit de antes do merge e só então a trava se solta; a spec não anda e não há push.
//
// Existe porque uma spec de 16 tarefas levou 55 horas com uma tarefa por vez (F3), e o Joaquim pediu que as tarefas
// que não se tocam corram juntas, quantas a máquina aguentar.
import { type ChildProcess, spawn } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { MARCA_DE_CORRECAO, MARCA_DE_TAREFA } from './comando-git.ts'
import { garantirFilaDeCarga } from '../ci/fila-de-carga.ts'
import { aFrenteDe, avisoDaEspera, avulsa, desistir, entrarNaEspera, naFila, recusaDaEspera, sairDaEspera, soltarAvulsa } from './espera.ts'
import {
  type Andar,
  comAMaquina,
  type EmEspera,
  lerAMaquina,
  linhasLivres,
  type Maquina,
  type Ocupacao,
  ocupacoes,
  opcoesDaMaquina,
  type OpcoesDaMaquina,
  orquestradorDe,
  recusaDaLinhaDeOutra,
  type Registro,
} from './maquina.ts'
import { distribuir, lerPlano, seguradaDa, situacaoDasPendentes, type TarefaDoPlano } from './plano.ts'
import { ehAAtual, marcasDaSeguinte, partidaPossivel, quemAvisar, recusaPelaPrioridade, registrarConstrucao } from './prioridade.ts'
import {
  branchDaLinha,
  branchDe,
  CAMINHO_DA_TRAVA,
  CAMINHO_DO_QUADRO,
  comTrabalho,
  ENCONTRO_EM_CURSO,
  git,
  gravarLinha,
  gravarQuadro,
  hora,
  lerQuadro,
  type Linha,
  MAXIMO_DE_LINHAS,
  ocupada,
  oQueFaz,
  pegarTrava,
  PRAZO_DA_TRAVA_MS,
  PREFIXO_DA_BRANCH_DE_SPEC,
  type Quadro,
  recusa,
  type Resultado,
  type Segurada,
  SEM_FLOCK,
  sobATrava,
  SUFIXO_DA_LINHA,
  tenta,
  terminaisDa,
} from './quadro.ts'
import { anotar, anotarComAMaquina, type Evento, executarTempo } from './tempo.ts'

export { terminaisDa }
export { branchDaLinha, CAMINHO_DA_TRAVA, CAMINHO_DO_QUADRO, lerQuadro, type Linha, MAXIMO_DE_LINHAS, PRAZO_DA_TRAVA_MS, type Quadro, type Resultado }
export { distribuir, ehDoTronco, lerArquivosPrevistos, lerPlano, porQueNaoJuntas, seSobrepoem, situacaoDasPendentes, type Distribuicao, type Pendentes, type TarefaDoPlano } from './plano.ts'

/** O que o encontro roda no checkout da linha, depois do merge e antes de avançar a spec. */
export const COMANDO_DA_VERIFICACAO = 'npm run typecheck && npm run lint'
export const COMANDO_DE_INSTALACAO = 'npm ci'
/**
 * O prazo da verificação, e o dela com o `npm ci` na frente (o lock mudou). Quem espera a trava espera mais que isto.
 * Três linhas dividem 12 núcleos: com carga de 14 a 25, `npm run typecheck && npm run lint` do monorepo passa de 180 s, e com 540 s
 * passou na carga 25 (retro da F2b, M1; encontros recusados sem defeito em 07/11).
 * O encontro espera a vez na fila de carga antes de tudo (`garantirFilaDeCarga`, no CLI), e o relógio só corre depois, com a
 * verificação rodando de fato: o que trava de verdade ainda é morto no prazo.
 */
export const PRAZO_DA_VERIFICACAO_MS = 9 * 60 * 1000
export const PRAZO_DA_VERIFICACAO_COM_NPM_CI_MS = 12 * 60 * 1000
/** Do SIGTERM ao SIGKILL no grupo da verificação. */
export const ESPERA_ATE_SIGKILL_MS = 5_000
/** Depois do SIGKILL, quanto esperar o grupo sumir antes de mexer na árvore: o sinal chega, e o processo morre um instante depois. */
const ESPERA_DEPOIS_DO_SIGKILL_MS = 1_000
/** O código de saída do encontro cuja verificação ficou vermelha ou passou do prazo: nada avançou. */
export const CODIGO_DA_VERIFICACAO = 5

/**
 * O `tasks.md` com a tarefa e as subtarefas dela marcadas. É o que o encontro escreve quando o único conflito é o
 * próprio `tasks.md`: duas linhas marcaram tarefas vizinhas, e a resposta é sempre a mesma, a lista da spec com a
 * tarefa desta linha concluída.
 */
export function marcarTarefaFeita(conteudoTasks: string, numero: number): string {
  const n = String(numero)
  return conteudoTasks
    .replace(new RegExp(`^- \\[ \\] (\\*\\*${n}\\.0 — )`, 'm'), '- [x] $1')
    .replace(new RegExp(`^(\\s+)- \\[ \\] (${n}\\.\\d+\\b)`, 'gm'), '$1- [x] $2')
}

const sujeira = (raiz: string) => git(raiz, 'status', '--porcelain').split('\n').filter((linha) => linha !== '')

interface Contexto {
  spec: string
  funcionalidade: string
  quadro: Quadro
}

/** O andar da spec e o quadro dele. Texto, quando o comando não roda no andar da spec. */
function contextoDe(raiz: string): Contexto | string {
  const spec = branchDe(raiz)
  if (!spec.startsWith(PREFIXO_DA_BRANCH_DE_SPEC) || spec.includes(SUFIXO_DA_LINHA)) {
    return `este comando roda no andar da spec, na branch ${PREFIXO_DA_BRANCH_DE_SPEC}<funcionalidade>; aqui a branch é "${spec || 'HEAD solto'}"`
  }
  const quadro = lerQuadro(raiz)
  if (quadro && quadro.spec !== spec) return `o quadro em ${CAMINHO_DO_QUADRO} é de ${quadro.spec}, e este andar é de ${spec}`
  return { spec, funcionalidade: spec.slice(PREFIXO_DA_BRANCH_DE_SPEC.length), quadro: quadro ?? { spec, linhas: [] } }
}

const emCursoNo = (quadro: Quadro) => quadro.linhas.flatMap((linha) => (linha.tarefa === null ? [] : [linha.tarefa]))
/** O slug da correção que conserta o encontro da linha: a tarefa dela, ou a correção que ela fazia. */
const slugDoEncontro = (linha: Linha) => `encontro-${String(linha.tarefa ?? linha.correcao)}`
/** Por que a linha ocupada não aceita outro comando. A abertura não tem encontro a esperar: ela acaba sozinha, ou se abandona. */
const recusaPorUso = (linha: Linha, depois: string) =>
  linha.abrindo === true
    ? `a linha ${String(linha.numero)} está em uso: a abertura dela ainda roda (npm ci). Se o abrir morreu, rode \`node tools/processo/linhas.ts abandonar ${String(linha.numero)}\` e abra de novo`
    : `a linha ${String(linha.numero)} está com a ${oQueFaz(linha)}; ${depois}`

export interface Opcoes extends OpcoesDaMaquina {
  /** `npm ci` no checkout da linha, ao abrir. Desligado só no teste. */
  instalar?: boolean
  /** O que roda no lugar do `npm ci`, por `sh -c` no checkout da linha. Só o teste o troca. */
  comandoDeInstalacao?: string
  /** O push da branch da spec no encontro, e o da remoção das branches de linha ao fechar. Desligado só no teste. */
  push?: boolean
  agora?: Date
  /** Quanto esperar a trava do quadro; o padrão é `PRAZO_DA_TRAVA_MS`. Só o teste o encurta. */
  prazoDaTravaMs?: number
  /**
   * O que o encontro roda no lugar de `COMANDO_DA_VERIFICACAO`: por `sh -c` no checkout da linha, com a trava na mão,
   * depois do merge da spec e antes de ela avançar. Saída diferente de 0 é vermelho. A saída do encontro diz qual comando
   * rodou, para que a troca não passe calada.
   */
  comandoSobATrava?: string
  /** Quanto a verificação pode durar; o padrão é `PRAZO_DA_VERIFICACAO_MS`, ou o dele com o `npm ci`. Só o teste o troca. */
  prazoDaVerificacaoMs?: number
  /** Do SIGTERM ao SIGKILL no grupo da verificação; o padrão é `ESPERA_ATE_SIGKILL_MS`. Só o teste o encurta. */
  esperaAteSigkillMs?: number
}

const numeroPositivo = (valor: string | undefined): number | null => {
  const numero = Number(valor)
  return Number.isFinite(numero) && numero > 0 ? numero : null
}

/** As opções que o teste de processo passa pelo ambiente, porque ali o comando é outro processo. */
export function opcoesDoAmbiente(ambiente: NodeJS.ProcessEnv): Opcoes {
  const prazoDaTrava = numeroPositivo(ambiente['EDUCA_QUADRO_PRAZO_DA_TRAVA_MS'])
  const prazoDaVerificacao = numeroPositivo(ambiente['EDUCA_ENCONTRO_PRAZO_DA_VERIFICACAO_MS'])
  const esperaAteSigkill = numeroPositivo(ambiente['EDUCA_ENCONTRO_ESPERA_ATE_SIGKILL_MS'])
  return {
    ...opcoesDaMaquina(ambiente),
    ...(prazoDaTrava === null ? {} : { prazoDaTravaMs: prazoDaTrava }),
    ...(prazoDaVerificacao === null ? {} : { prazoDaVerificacaoMs: prazoDaVerificacao }),
    ...(esperaAteSigkill === null ? {} : { esperaAteSigkillMs: esperaAteSigkill }),
    ...(ambiente['EDUCA_COMANDO_DE_INSTALACAO'] === undefined ? {} : { comandoDeInstalacao: ambiente['EDUCA_COMANDO_DE_INSTALACAO'] }),
    ...(ambiente['EDUCA_ENCONTRO_SOB_A_TRAVA'] === undefined ? {} : { comandoSobATrava: ambiente['EDUCA_ENCONTRO_SOB_A_TRAVA'] }),
  }
}

/**
 * Os pontos de injeção do teste trocam o que o comando faz de verdade (o `npm ci` do `abrir`, a verificação do encontro). Ligados
 * por engano no ambiente de quem opera, o encontro passaria sem verificar nada: o CLI diz, uma linha por variável, e `null`
 * quando nenhuma está definida (M5 da retro da X7).
 */
export function avisoDoAmbiente(ambiente: NodeJS.ProcessEnv): string | null {
  const avisos = [
    ambiente['EDUCA_ENCONTRO_SOB_A_TRAVA'] === undefined ? null : 'aviso: EDUCA_ENCONTRO_SOB_A_TRAVA está ligada neste ambiente: o encontro roda esse comando no lugar da verificação de verdade. Fora de teste, desligue-a (unset).',
    ambiente['EDUCA_COMANDO_DE_INSTALACAO'] === undefined ? null : 'aviso: EDUCA_COMANDO_DE_INSTALACAO está ligada neste ambiente: o abrir roda esse comando no lugar do npm ci. Fora de teste, desligue-a (unset).',
  ].filter((aviso) => aviso !== null)
  return avisos.length === 0 ? null : avisos.join('\n')
}

/** Um comando de shell no checkout; o que ele escreve no erro sai no erro deste comando. `true` quando sai 0. */
function rodarNoCheckout(checkout: string, comando: string): Promise<boolean> {
  const filho = spawn('sh', ['-c', comando], { cwd: checkout, stdio: ['ignore', 'ignore', 'inherit'] })
  return new Promise((resolver) => {
    filho.once('error', () => resolver(false))
    filho.once('close', (codigo) => resolver(codigo === 0))
  })
}

const dormir = (ms: number) => new Promise<void>((resolver) => setTimeout(resolver, ms))

/** Manda o sinal ao grupo de processo inteiro. `false`: o grupo não existe mais (ou o sinal 0 não achou ninguém). */
function sinalAoGrupo(grupo: number, sinal: NodeJS.Signals | 0): boolean {
  try {
    process.kill(-grupo, sinal)
    return true
  } catch {
    return false
  }
}

/**
 * Acaba com o grupo: SIGTERM e, se ele ainda existe `esperaMs` depois, SIGKILL; e espera o SIGKILL fazer efeito, porque o
 * que o grupo escreve na árvore até morrer tem de acabar antes de o encontro mexer nela. Grupo que já não existe não espera.
 */
async function matarGrupo(grupo: number, esperaMs: number): Promise<void> {
  if (!sinalAoGrupo(grupo, 'SIGTERM')) return
  const limite = Date.now() + esperaMs
  while (sinalAoGrupo(grupo, 0) && Date.now() < limite) await dormir(25)
  sinalAoGrupo(grupo, 'SIGKILL')
  const fim = Date.now() + ESPERA_DEPOIS_DO_SIGKILL_MS
  while (sinalAoGrupo(grupo, 0) && Date.now() < fim) await dormir(25)
}

type Veredito = 'passou' | 'vermelha' | 'prazo' | 'interrompida'

/**
 * Roda o comando por `sh -c` no checkout, em grupo de processo próprio (`detached` é um `setsid`: o pgid é o do filho), e
 * não deixa nada dele de pé: o grupo inteiro morre quando o comando acaba, passa do prazo ou o encontro é interrompido, e
 * não só o `sh`, porque o `npx`, o `tsc` e o `eslint` são netos e seguem segurando a árvore e o `node_modules`. A saída do
 * comando vai para o erro deste, para quem lê o encontro ver o que quebrou.
 */
export async function rodarEmGrupo(checkout: string, comando: string, prazoMs: number, esperaMs: number): Promise<Veredito> {
  const desligar: (() => void)[] = []
  // Os ouvintes sobem ANTES de o filho nascer: ele roda em outro processo e, em poucos ms, já fez o que o chamador espera
  // ver antes de mandar o sinal. Com o ouvinte depois do `spawn`, um encontro tirado da CPU nesse intervalo morria pela
  // ação padrão do sinal, sem matar o grupo nem voltar a linha. O `finally` desliga relógio e ouvintes também quando o
  // `spawn` lança: ouvinte solto engoliria o Ctrl-C do encontro, e o relógio o seguraria vivo até o fim do prazo.
  const interrompido = new Promise<'prazo' | 'interrompida'>((resolver) => {
    const relogio = setTimeout(() => resolver('prazo'), prazoMs)
    desligar.push(() => clearTimeout(relogio))
    // Ctrl-C ou kill no encontro não alcança o grupo (outra sessão): o encontro o leva junto, e só depois volta a linha.
    for (const sinal of ['SIGINT', 'SIGTERM', 'SIGHUP'] as const) {
      const aoSinal = () => resolver('interrompida')
      process.on(sinal, aoSinal)
      desligar.push(() => process.off(sinal, aoSinal))
    }
  })
  let filho: ChildProcess
  let veredito: Veredito
  try {
    filho = spawn('sh', ['-c', comando], { cwd: checkout, detached: true, stdio: ['ignore', 2, 2] })
    const nascido = filho
    const saiu = new Promise<'passou' | 'vermelha'>((resolver) => {
      nascido.once('error', () => resolver('vermelha'))
      nascido.once('exit', (codigo) => resolver(codigo === 0 ? 'passou' : 'vermelha'))
    })
    veredito = await Promise.race([saiu, interrompido])
  } finally {
    for (const fechar of desligar) fechar()
  }
  if (filho.pid !== undefined) await matarGrupo(filho.pid, esperaMs)
  return veredito
}

interface Abertura {
  spec: string
  checkout: string
  branch: string
  /** A marca desta execução do `abrir` na linha do quadro. */
  abertura: string
  /** Vazio, ou o aviso de que o registro de tempo se perdeu. */
  aviso: string
}

/**
 * O começo do `abrir`, sob a trava do quadro: confere, prepara o checkout e grava a linha como em uso, com a base. A
 * conferência da linha nas outras specs e a gravação são uma posse só da trava da máquina.
 */
async function prepararAbertura(raiz: string, numero: number, checkoutDado: string, opcoes: Opcoes): Promise<Resultado | Abertura> {
  const contexto = contextoDe(raiz)
  if (typeof contexto === 'string') return recusa(contexto)
  const { spec, funcionalidade, quadro } = contexto
  if (!Number.isInteger(numero) || numero < 1 || numero > MAXIMO_DE_LINHAS) return recusa(`a linha é um inteiro de 1 a ${String(MAXIMO_DE_LINHAS)}`)
  const checkout = resolve(raiz, checkoutDado)
  const branch = branchDaLinha(spec, numero)
  if (!existsSync(checkout)) return recusa(`${checkout} não existe. Crie o andar da linha: git -C ${raiz} branch ${branch} ${spec} && maestri floor create "<andar> L${String(numero)}" --branch ${branch} --existing-branch`)
  if (branchDe(checkout) !== branch) return recusa(`${checkout} está na branch "${branchDe(checkout)}", e a linha ${String(numero)} é a ${branch}`)
  const comum = (pasta: string) => tenta(pasta, 'rev-parse', '--path-format=absolute', '--git-common-dir').saida
  if (comum(checkout) !== comum(raiz)) return recusa(`${checkout} não é um checkout deste repositório`)
  const emUso = quadro.linhas.find((linha) => linha.numero === numero && ocupada(linha))
  if (emUso) return recusa(recusaPorUso(emUso, 'o encontro dela vem antes'))
  if (sujeira(checkout).length > 0) return recusa(`${checkout} tem alteração na árvore:\n${sujeira(checkout).join('\n')}`)
  return comAMaquina(raiz, opcoes, ({ registro, andares, gravar }): Resultado | Abertura => {
    const emUso = ocupacoes(andares)
    const deOutra = recusaDaLinhaDeOutra(emUso, numero, spec)
    if (deOutra !== null) return recusa(deOutra)
    // A abertura não diz para que é a linha: com correção da spec na espera, conta quem está à frente da primeira dela, e o
    // item 5 não se aplica.
    const fila = naFila(registro, andares)
    const daSpec = (item: EmEspera) => item.dona === funcionalidade
    const frente = aFrenteDe(fila, daSpec)
    const negada = recusaDaEspera(frente, linhasLivres(emUso).length) ?? (fila.some(daSpec) ? null : recusaPelaPrioridade(raiz, { registro, andares }, funcionalidade, null, frente.length))
    if (negada !== null) return recusa(negada)
    const ponta = tenta(checkout, 'merge', '--ff-only', spec)
    if (!ponta.ok) return recusa(`a branch ${branch} tem commit que a ${spec} não tem:\n${ponta.saida}`)
    // O Maestri copia o que o git ignora do andar de onde a linha nasceu: o carimbo e o quadro de lá não valem aqui.
    mkdirSync(join(checkout, '.processo'), { recursive: true })
    for (const copiado of ['portao.json', 'conteudo.json', 'linhas.json']) rmSync(join(checkout, '.processo', copiado), { force: true })
    writeFileSync(join(checkout, '.processo', 'ambiente'), `${String(numero)}\n`)
    const desde = (opcoes.agora ?? new Date()).toISOString()
    const abertura = randomUUID()
    // Antes do quadro: morrer entre os dois deixa a spec com a data, e não com uma linha sem dona.
    registrarConstrucao(registro, funcionalidade, desde)
    gravar()
    gravarLinha(raiz, spec, numero, () => ({ numero, checkout, tarefa: null, correcao: null, desde, base: spec, abrindo: true, abertura }))
    const aviso = anotar(raiz, { dono: funcionalidade, linha: numero, evento: 'abrir' }, opcoes.agora)
    return { spec, checkout, branch, abertura, aviso }
  })
}

/** O fim do `abrir`, com a trava de novo: a linha fica livre, ou sai do quadro se o `npm ci` falhou. */
async function concluirAbertura(raiz: string, numero: number, aberta: Abertura, instalou: boolean, opcoes: Opcoes): Promise<Resultado> {
  const trava = await pegarTrava(join(raiz, CAMINHO_DA_TRAVA), opcoes.prazoDaTravaMs ?? PRAZO_DA_TRAVA_MS)
  if (typeof trava === 'string') {
    const motivo = trava === 'prazo' ? ENCONTRO_EM_CURSO : SEM_FLOCK
    return recusa([`${instalou ? '' : 'o npm ci falhou, e '}a linha ${String(numero)} ficou em uso: ${motivo}`, `Rode \`node tools/processo/linhas.ts abandonar ${String(numero)}\` e abra a linha de novo.`].join('\n'))
  }
  try {
    let aindaAbrindo = true
    gravarLinha(raiz, aberta.spec, numero, (atual) => {
      aindaAbrindo = atual?.abertura === aberta.abertura
      if (!aindaAbrindo) return atual ?? null
      if (!instalou || atual === undefined) return null
      // A marca é da abertura em curso: a linha livre não a leva, e a próxima abertura grava a sua.
      const livre: Linha = { ...atual, abrindo: false, desde: null }
      delete livre.abertura
      return livre
    })
    if (!aindaAbrindo) return recusa(`a linha ${String(numero)} foi abandonada enquanto o npm ci rodava. Abra de novo.`)
  } finally {
    await trava.soltar()
  }
  if (!instalou) return recusa(`o npm ci falhou em ${aberta.checkout}; a linha ${String(numero)} saiu do quadro. Abra de novo.`)
  return { codigo: 0, texto: comAviso(`Linha ${String(numero)} aberta em ${aberta.checkout}, na ${aberta.branch}, com o ambiente de teste ${String(numero)}. Terminais: ${terminaisDa(numero)}.`, aberta.aviso) }
}

export async function abrir(raiz: string, numero: number, checkoutDado: string, opcoes: Opcoes = {}): Promise<Resultado> {
  const aberta = await sobATrava(raiz, opcoes, () => prepararAbertura(raiz, numero, checkoutDado, opcoes))
  if ('codigo' in aberta) return aberta
  const instalou = (opcoes.instalar ?? true) ? await rodarNoCheckout(aberta.checkout, opcoes.comandoDeInstalacao ?? COMANDO_DE_INSTALACAO) : true
  return concluirAbertura(raiz, numero, aberta, instalou, opcoes)
}

const comAviso = (texto: string, aviso: string) => (aviso === '' ? texto : `${texto}\n${aviso}`)

const recusaDaLinhaDoQuadro = (linha: Linha | undefined, numero: number) =>
  linha === undefined ? `a linha ${String(numero)} não está aberta (linhas.ts abrir)` : recusaPorUso(linha, 'o encontro dela vem antes')

/** Item 3 da partida: a tarefa que o Orquestrador segurou. */
function recusaDaSegurada(quadro: Quadro, tarefa: number | null): string | null {
  const segurada = tarefa === null ? undefined : seguradaDa(quadro.segurando ?? [], tarefa)
  return segurada === undefined ? null : `a ${String(tarefa)}.0 está segurada: ${segurada.motivo}. Solte com \`node tools/processo/linhas.ts soltar ${String(segurada.tarefa)}\``
}

interface Alvo {
  tarefa: number | null
  correcao: string | null
}

function lerAlvo(texto: string): Alvo {
  const correcao = /^correcao:([a-z0-9-]+)$/.exec(texto)?.[1] ?? null
  return { correcao, tarefa: correcao === null && /^\d+(\.0)?$/.test(texto) ? Number.parseInt(texto, 10) : null }
}

/** A tarefa do plano que pode partir, ou o texto de por que ela não parte, olhando só o quadro e o `tasks.md` da spec. */
function tarefaQueParte(raiz: string, { funcionalidade, quadro }: Contexto, tarefa: number): TarefaDoPlano | string {
  const plano = lerPlano(raiz, funcionalidade)
  const doPlano = plano.find((candidata) => candidata.numero === tarefa)
  if (!doPlano) return `a ${String(tarefa)}.0 não está no tasks.md`
  if (doPlano.feita) return `a ${String(tarefa)}.0 já está concluída`
  if (emCursoNo(quadro).includes(tarefa)) return `a ${String(tarefa)}.0 já corre em outra linha`
  const presa = situacaoDasPendentes(plano, emCursoNo(quadro)).presas.find((candidata) => candidata.numero === tarefa)
  return presa ? `a ${String(tarefa)}.0 não parte agora: ${presa.motivo}` : doPlano
}

interface Pedido extends Contexto {
  numero: number
  linha: Linha | undefined
  correcao: string | null
  /** Nula na correção. */
  pedida: TarefaDoPlano | null
}

/** O que a correção da atual faz sem linha que ela possa usar: entra na espera, salvo se já corre numa linha da spec. */
function esperaDaCorrecao(maquina: Maquina, pedido: Pedido, slug: string, semTeto: boolean, opcoes: Opcoes): Resultado | null {
  if (!semTeto || pedido.quadro.linhas.some((aberta) => aberta.correcao === slug)) return null
  const { funcionalidade } = pedido
  return entrarNaEspera(maquina, { slug, dona: funcionalidade, orquestrador: orquestradorDe(maquina.registro, funcionalidade) }, opcoes.agora)
}

/** A linha pedida não serve para a correção da atual, e há outra livre que a spec não abriu: a recusa manda abri-la. */
function ondeAbrir(quadro: Quadro, livres: readonly number[], correcaoDaAtual: string | null): string {
  const porAbrir = livres.find((livre) => !quadro.linhas.some((aberta) => aberta.numero === livre))
  if (correcaoDaAtual === null || porAbrir === undefined) return ''
  return `. A linha ${String(porAbrir)} está livre: abra-a (\`node tools/processo/linhas.ts abrir ${String(porAbrir)} <checkout>\`) e rode a partida nela.`
}

/** Os itens 1 a 5 da partida, nesta ordem, para uma linha ociosa do quadro; `null` quando ela parte. */
function recusaDaPartida(raiz: string, { registro, andares }: Maquina, pedido: Pedido, frente: ReturnType<typeof aFrenteDe>): string | null {
  const { spec, funcionalidade, quadro, numero, pedida, correcao } = pedido
  const emUso = ocupacoes(andares)
  // A correção que já está na espera vem antes de tarefa nova das duas: o item 5 não é dela, mesmo que a atual mude depois.
  const esperava = registro.espera.some((item) => item.dona === funcionalidade && item.slug === correcao)
  return (
    recusaDaLinhaDeOutra(emUso, numero, spec) ??
    recusaDaEspera(frente, linhasLivres(emUso).length) ??
    recusaDaSegurada(quadro, pedida?.numero ?? null) ??
    (esperava ? null : recusaPelaPrioridade(raiz, { registro, andares }, funcionalidade, pedida, frente.length))
  )
}

function textoDaPartida({ funcionalidade, numero, correcao, pedida }: Pedido, checkout: string, orquestrador: string): string {
  const oQue = pedida !== null ? `tarefa ${String(pedida.numero)}.0 — ${pedida.titulo}\n  documento: tasks/prd-${funcionalidade}/${String(pedida.numero)}_task.md` : `correção ${correcao ?? ''}`
  return `Linha ${String(numero)}: ${oQue}\n  checkout: ${checkout}\n  terminais: ${terminaisDa(numero)}\n  orquestrador: ${orquestrador}`
}

/** Passados os cinco itens, falta a árvore limpa e a ponta da spec; se passam, a linha é gravada. */
function gravarPartida(raiz: string, { registro, gravar }: Maquina, pedido: Pedido, checkout: string, opcoes: Opcoes): Resultado {
  const { spec, funcionalidade, numero, correcao, pedida } = pedido
  const tarefa = pedida?.numero ?? null
  if (sujeira(checkout).length > 0) return recusa(`${checkout} tem alteração na árvore:\n${sujeira(checkout).join('\n')}`)
  const ponta = tenta(checkout, 'merge', '--ff-only', spec)
  if (!ponta.ok) return recusa(`a linha ${String(numero)} tem commit que a ${spec} não tem: falta o encontro dela.\n${ponta.saida}`)
  const desde = (opcoes.agora ?? new Date()).toISOString()
  gravarLinha(raiz, spec, numero, (atual) => (atual === undefined ? null : { ...atual, tarefa, correcao, desde }))
  if (correcao !== null) {
    sairDaEspera(registro, funcionalidade, correcao)
    gravar()
  }
  const aviso = anotar(raiz, { dono: funcionalidade, linha: numero, evento: 'partida', tarefa, correcao }, opcoes.agora)
  return { codigo: 0, texto: comAviso(textoDaPartida(pedido, checkout, orquestradorDe(registro, funcionalidade)), aviso) }
}

/** A ordem é a da techspec §5.1, e a conferência e a gravação são uma posse só da trava da máquina. */
function partirComAMaquina(raiz: string, maquina: Maquina, pedido: Pedido, opcoes: Opcoes): Resultado {
  const { registro, andares } = maquina
  const { funcionalidade, quadro, numero, linha, correcao } = pedido
  const livres = linhasLivres(ocupacoes(andares))
  // Para a tarefa, que não tem slug, está à frente a espera inteira; para a correção, só quem chegou antes dela.
  const frente = aFrenteDe(naFila(registro, andares), (item) => item.dona === funcionalidade && item.slug === correcao)
  const correcaoDaAtual = ehAAtual(registro, andares, funcionalidade) ? correcao : null
  if (correcaoDaAtual !== null) {
    const espera = esperaDaCorrecao(maquina, pedido, correcaoDaAtual, livres.length <= frente.length, opcoes)
    if (espera !== null) return espera
  }
  if (linha === undefined || ocupada(linha)) return recusa(`${recusaDaLinhaDoQuadro(linha, numero)}${ondeAbrir(quadro, livres, correcaoDaAtual)}`)
  const negada = recusaDaPartida(raiz, maquina, pedido, frente)
  return negada === null ? gravarPartida(raiz, maquina, pedido, linha.checkout, opcoes) : recusa(negada)
}

async function partidaSobATrava(raiz: string, numero: number, alvo: string, opcoes: Opcoes): Promise<Resultado> {
  const contexto = contextoDe(raiz)
  if (typeof contexto === 'string') return recusa(contexto)
  const linha = contexto.quadro.linhas.find((candidata) => candidata.numero === numero)
  const { tarefa, correcao } = lerAlvo(alvo)
  // A correção espera: sem linha que possa usar, ela entra na fila, qualquer que seja a linha pedida.
  if ((linha === undefined || ocupada(linha)) && correcao === null) return recusa(recusaDaLinhaDoQuadro(linha, numero))
  if (correcao === null && tarefa === null) return recusa(`"${alvo}" não é tarefa (5 ou 5.0) nem correção (correcao:<slug>)`)
  const pedida = tarefa === null ? null : tarefaQueParte(raiz, contexto, tarefa)
  if (typeof pedida === 'string') return recusa(pedida)
  return comAMaquina(raiz, opcoes, (maquina) => partirComAMaquina(raiz, maquina, { ...contexto, numero, linha, correcao, pedida }, opcoes))
}

export async function partida(raiz: string, numero: number, alvo: string, opcoes: Opcoes = {}): Promise<Resultado> {
  return sobATrava(raiz, opcoes, () => partidaSobATrava(raiz, numero, alvo, opcoes))
}

/** Solta a linha: o que ela fazia deixa de ser dela. A branch e o checkout ficam como estão (RF6). */
function abandonarSobATrava(raiz: string, numero: number): Resultado {
  const contexto = contextoDe(raiz)
  if (typeof contexto === 'string') return recusa(contexto)
  const { spec, quadro } = contexto
  const linha = quadro.linhas.find((candidata) => candidata.numero === numero)
  if (!linha) return recusa(`a linha ${String(numero)} não está aberta (linhas.ts abrir)`)
  if (!ocupada(linha)) return recusa(`a linha ${String(numero)} já está livre`)
  const naAbertura = linha.abrindo === true
  gravarLinha(raiz, spec, numero, (atual) => (atual === undefined || naAbertura ? null : { ...atual, tarefa: null, correcao: null, desde: null }))
  if (naAbertura) return { codigo: 0, texto: `Linha ${String(numero)} tirada do quadro: a abertura dela não terminou. Abra de novo: linhas.ts abrir ${String(numero)} <checkout>.` }
  return {
    codigo: 0,
    texto: [
      `Linha ${String(numero)} solta: a ${oQueFaz(linha)} deixou de ser dela e volta a ser pendente.`,
      `A branch ${branchDaLinha(spec, numero)} e o checkout ficam como estão: a próxima partida exige a árvore limpa e nenhum commit que a ${spec} não tenha.`,
    ].join('\n'),
  }
}

/** A correção que deixa a linha deixa a espera: a morte entre gravar a linha e sair da fila deixa a entrada. */
function tirarDaFila({ registro, gravar }: Maquina, dona: string, correcao: string | null): void {
  sairDaEspera(registro, dona, correcao)
  gravar()
}

/**
 * Anota o comando que já mudou o quadro, com a trava dele ainda na mão e a da máquina só para o registro. Sem a da máquina,
 * avisa e não desfaz nada.
 */
async function comRegistro(raiz: string, opcoes: Opcoes, feito: Resultado, anotacao: Pick<Evento, 'linha' | 'evento'>, correcaoQueSai: string | null = null): Promise<Resultado> {
  if (feito.codigo !== 0) return feito
  const dono = branchDe(raiz).slice(PREFIXO_DA_BRANCH_DE_SPEC.length)
  const aviso = await anotarComAMaquina(raiz, opcoes, { dono, ...anotacao }, opcoes.agora, (maquina) => tirarDaFila(maquina, dono, correcaoQueSai))
  return { ...feito, texto: comAviso(feito.texto, aviso) }
}

export async function abandonar(raiz: string, numero: number, opcoes: Opcoes = {}): Promise<Resultado> {
  return sobATrava(raiz, opcoes, () => {
    // Lida antes de a linha se soltar.
    const correcao = lerQuadro(raiz)?.linhas.find((linha) => linha.numero === numero)?.correcao ?? null
    return comRegistro(raiz, opcoes, abandonarSobATrava(raiz, numero), { linha: numero, evento: 'abandonar' }, correcao)
  })
}

const alvoDaSegurada = (texto: string): Segurada['tarefa'] | null => (texto === 'tudo' ? 'tudo' : /^\d+(\.0)?$/.test(texto) ? Number.parseInt(texto, 10) : null)
const nomeDaSegurada = (alvo: Segurada['tarefa']) => (alvo === 'tudo' ? 'tudo' : `a ${String(alvo)}.0`)

/** A tarefa (ou `tudo`) deixa de contar como pronta, com o motivo: a parada que segura só o que depende dela. */
function segurarSobATrava(raiz: string, texto: string, motivo: string): Resultado {
  const contexto = contextoDe(raiz)
  if (typeof contexto === 'string') return recusa(contexto)
  const { funcionalidade, quadro } = contexto
  const alvo = alvoDaSegurada(texto)
  if (alvo === null) return recusa(`"${texto}" não é tarefa (5 ou 5.0) nem tudo`)
  if (motivo.trim() === '') return recusa('segurar pede o motivo entre aspas')
  if (alvo !== 'tudo') {
    const doPlano = lerPlano(raiz, funcionalidade).find((tarefa) => tarefa.numero === alvo)
    if (!doPlano) return recusa(`a ${String(alvo)}.0 não está no tasks.md`)
    if (doPlano.feita) return recusa(`a ${String(alvo)}.0 já está concluída`)
    if (emCursoNo(quadro).includes(alvo)) return recusa(`a ${String(alvo)}.0 está em curso: o que a segura é o encontro ou o abandonar`)
  }
  gravarQuadro(raiz, { ...quadro, segurando: [...(quadro.segurando ?? []).filter((item) => item.tarefa !== alvo), { tarefa: alvo, motivo: motivo.trim() }] })
  return { codigo: 0, texto: `${nomeDaSegurada(alvo)} de ${funcionalidade} está segurada: ${motivo.trim()}. Solte com \`node tools/processo/linhas.ts soltar ${String(alvo)}\`.` }
}

export async function segurar(raiz: string, alvo: string, motivo: string, opcoes: Opcoes = {}): Promise<Resultado> {
  return sobATrava(raiz, opcoes, () => comRegistro(raiz, opcoes, segurarSobATrava(raiz, alvo, motivo), { linha: null, evento: 'segurar' }))
}

function soltarSobATrava(raiz: string, texto: string): Resultado {
  const contexto = contextoDe(raiz)
  if (typeof contexto === 'string') return recusa(contexto)
  const { funcionalidade, quadro } = contexto
  const alvo = alvoDaSegurada(texto)
  const resto = (quadro.segurando ?? []).filter((item) => item.tarefa !== alvo)
  if (alvo === null || resto.length === (quadro.segurando ?? []).length) return recusa(`"${texto}" não está segurada em ${funcionalidade}`)
  gravarQuadro(raiz, { ...quadro, segurando: resto })
  return { codigo: 0, texto: `${nomeDaSegurada(alvo)} de ${funcionalidade} está solta.` }
}

export async function soltar(raiz: string, alvo: string, opcoes: Opcoes = {}): Promise<Resultado> {
  return sobATrava(raiz, opcoes, () => comRegistro(raiz, opcoes, soltarSobATrava(raiz, alvo), { linha: null, evento: 'soltar' }))
}

const soDocumento = (arquivos: string[]) => arquivos.every((arquivo) => arquivo.startsWith('tasks/') || arquivo.endsWith('.md'))

/**
 * Os arquivos que um commit traz: o que o commit mesmo fez. Num commit comum é o diff contra o pai; num merge,
 * `--remerge-diff` compara o que ele gravou com o que o git juntaria sozinho, e sobra só a resolução de conflito, inclusive
 * a que ficou com um lado só. O merge limpo não traz nada: o código que ele trouxe (de outra linha, da spec ou da `develop`)
 * está nos commits do outro lado, que se conferem sozinhos ou já entraram na `develop`.
 */
function arquivosDoCommit(checkout: string, sha: string): string[] {
  return git(checkout, 'show', '--remerge-diff', '--format=', '--name-only', sha)
    .split('\n')
    .filter((arquivo) => arquivo !== '')
}

/**
 * O que os commits que a `base` não tem precisam ter para entrar nela: todo commit que leva código com a marca de
 * tarefa ou de correção no título e a linha `Revisões:` no corpo, e, numa tarefa, o commit dela entre eles. Vale para
 * mais de um commit: a correção no meio da tarefa, e o merge que conserta um conflito de encontro. `null` quando tudo
 * confere. O hook já barrou cada um ao nascer; isto barra o que chegou à linha sem passar por ele.
 *
 * `naSpec`: a conferência de uma correção feita na branch da spec. Contra a `develop`, ali estão também os commits das
 * tarefas já feitas, que o encontro de cada linha conferiu: a marca `(tarefa N.0)` de qualquer uma vale (e a linha
 * `Revisões:` continua cobrada), e o último commit com código tem de ser o da correção, que é o que se confere.
 */
export function conferirEntrega(checkout: string, base: string, tarefa: number | null, opcoes: { naSpec?: boolean } = {}): string | null {
  const naSpec = opcoes.naSpec ?? false
  const novos = git(checkout, 'rev-list', '--reverse', `${base}..HEAD`).split('\n').filter((sha) => sha !== '')
  if (novos.length === 0) return 'nenhum commit novo'
  const marcaDaTarefa = tarefa === null ? null : `(tarefa ${String(tarefa)}.0)`
  let temADaTarefa = false
  let temMarca = false
  let ultimoCorrige = false
  for (const sha of novos) {
    const [titulo = '', ...corpo] = git(checkout, 'log', '-1', '--format=%B', sha).split('\n')
    const curto = sha.slice(0, 7)
    const daTarefa = marcaDaTarefa !== null && titulo.includes(marcaDaTarefa)
    const corrige = MARCA_DE_CORRECAO.test(titulo)
    const marcado = daTarefa || corrige || (naSpec && MARCA_DE_TAREFA.test(titulo))
    temADaTarefa ||= daTarefa
    temMarca ||= marcado
    if (soDocumento(arquivosDoCommit(checkout, sha))) continue
    if (!marcado) return `o commit ${curto} leva código sem ${marcaDaTarefa ?? (naSpec ? '(tarefa N.0) nem (correção <slug>)' : '(correção <slug>)')} no título: "${titulo}"`
    if (!corpo.some((linha) => linha.startsWith('Revisões: '))) return `o commit ${curto} não tem a linha "Revisões:"`
    ultimoCorrige = corrige
  }
  if (marcaDaTarefa !== null && !temADaTarefa) return `falta o commit com ${marcaDaTarefa} no título`
  if (naSpec ? !ultimoCorrige : !temMarca) return `falta o commit com (correção <slug>) no título${naSpec ? ', e ele tem de ser o último com código' : ''}`
  return null
}

/**
 * Com o que o `conferir` compara: a base que o quadro gravou ao abrir as linhas (a branch da spec), e não sempre a
 * `develop`. O andar de uma correção que nasceu da spec traz o quadro dela (o Maestri copia o que o git ignora), e é a
 * spec que ele já tem a mais que a `develop`; o que nasceu da `develop` não tem quadro. No andar da própria spec, a base
 * seria ela mesma, e o que se confere ali é o que a `develop` ainda não tem.
 */
function baseDoConferir(raiz: string, branch: string): string {
  const quadro = lerQuadro(raiz)
  if (quadro === null || quadro.spec === branch) return 'develop'
  return quadro.linhas.find((linha) => linha.base !== undefined)?.base ?? quadro.spec
}

/**
 * A conferência de um checkout que não é linha: a correção avulsa, no andar dela, ou a correção feita na branch da spec.
 * O mesmo que o encontro confere, contra a branch do GitHub: os commits que a `develop` não tem, a árvore limpa e o push
 * feito.
 */
export function conferir(raiz: string, opcoes: { emCurso?: boolean } = {}): Resultado {
  const branch = branchDe(raiz)
  const entrega = conferirEntrega(raiz, baseDoConferir(raiz, branch), null, { naSpec: branch.startsWith(PREFIXO_DA_BRANCH_DE_SPEC) })
  if (entrega !== null) return recusa(entrega)
  const alterados = sujeira(raiz)
  if (alterados.length > 0 && !(opcoes.emCurso ?? false)) return recusa(`a árvore não está limpa: o commit não levou tudo.\n${alterados.join('\n')}`)
  const porEnviar = tenta(raiz, 'rev-list', '--count', `origin/${branch}..HEAD`)
  if (!porEnviar.ok || porEnviar.saida !== '0') return recusa(`o push não foi feito: a ${branch} do GitHub não tem o último commit`)
  return { codigo: 0, texto: `Conferido em ${branch}: marca e revisões em todo commit com código, ${alterados.length === 0 ? 'árvore limpa' : `árvore com ${String(alterados.length)} arquivo(s) da tarefa em curso`} e push feito.` }
}

/** O prazo da verificação: o padrão é um, e o `npm ci` na frente (o lock mudou) dobra; o teste põe o seu. */
export function prazoDaVerificacao(comNpmCi: boolean, opcoes: Opcoes = {}): number {
  return opcoes.prazoDaVerificacaoMs ?? (comNpmCi ? PRAZO_DA_VERIFICACAO_COM_NPM_CI_MS : PRAZO_DA_VERIFICACAO_MS)
}

interface Verificacao<V extends Veredito = Veredito> {
  veredito: V
  comando: string
  prazoMs: number
}

/**
 * A verificação do encontro, no checkout da linha, com o merge da spec já feito: `npm ci` se o lock mudou entre antes do
 * merge e agora, e depois a tipagem e o lint. Tudo num só grupo de processo e sob um só prazo: o `&&` faz o `npm ci` que
 * falha valer vermelho sem rodar o resto. Quando devolve, o grupo já morreu.
 */
async function verificarOMerge(checkout: string, antes: string, opcoes: Opcoes): Promise<Verificacao> {
  const lockMudou = git(checkout, 'diff', '--name-only', antes, 'HEAD', '--', 'package-lock.json') !== ''
  const verificar = opcoes.comandoSobATrava ?? COMANDO_DA_VERIFICACAO
  const comando = lockMudou ? `(${opcoes.comandoDeInstalacao ?? COMANDO_DE_INSTALACAO}) && (${verificar})` : verificar
  const prazoMs = prazoDaVerificacao(lockMudou, opcoes)
  const veredito = await rodarEmGrupo(checkout, comando, prazoMs, opcoes.esperaAteSigkillMs ?? ESPERA_ATE_SIGKILL_MS)
  return { veredito, comando, prazoMs }
}

/** A linha volta ao commit de antes do merge. Só se chama com o grupo da verificação morto. Texto do erro, ou `null` quando voltou. */
function desfazerOMerge(checkout: string, antes: string): string | null {
  const volta = tenta(checkout, 'reset', '--hard', antes)
  return volta.ok ? null : volta.saida
}

function recusaDaVerificacao(linha: Linha, spec: string, antes: string, verificacao: Verificacao<Exclude<Veredito, 'passou'>>, erroDoReset: string | null): Resultado {
  const [numero, curto] = [String(linha.numero), antes.slice(0, 7)]
  const motivo = {
    vermelha: `a tipagem ou o lint (ou o npm ci, se o lock mudou) falhou com a ${spec} junto; a saída está acima.`,
    prazo: `a verificação passou de ${String(verificacao.prazoMs / 1000)} s e foi morta: vale como vermelha.`,
    interrompida: 'o encontro recebeu um sinal de fim enquanto verificava: a verificação foi morta e vale como vermelha.',
  }[verificacao.veredito]
  return {
    codigo: CODIGO_DA_VERIFICACAO,
    texto: [
      `VERIFICAÇÃO RECUSADA no encontro da linha ${numero} (${oQueFaz(linha)}): ${motivo}`,
      `Comando: ${verificacao.comando}`,
      erroDoReset === null
        ? `Nada avançou: a linha ${numero} voltou ao commit ${curto}, de antes do merge; a ${spec} não andou e não houve push. A linha continua com a ${oQueFaz(linha)}.`
        : `A LINHA NÃO VOLTOU: o reset para ${curto} falhou (${erroDoReset}). Rode \`git reset --hard ${antes}\` na linha ${numero} antes de qualquer outro comando. A ${spec} não andou e não houve push.`,
      `É correção na própria linha, com o slug ${slugDoEncontro(linha)}: o Implementador ${numero} roda \`git merge ${spec}\`, conserta o que quebrou, passa o portão e a Mesa,`,
      'e fecha o conserto com o commit da correção. Depois, este comando de novo.',
    ].join('\n'),
  }
}

async function encontroSobATrava(raiz: string, numero: number, opcoes: Opcoes): Promise<Resultado> {
  const contexto = contextoDe(raiz)
  if (typeof contexto === 'string') return recusa(contexto)
  const { spec, funcionalidade, quadro } = contexto
  const linha = quadro.linhas.find((candidata) => candidata.numero === numero)
  if (!linha || !comTrabalho(linha)) return recusa(`a linha ${String(numero)} não tem trabalho em curso`)
  const { checkout } = linha
  const branch = branchDaLinha(spec, numero)
  if (branchDe(checkout) !== branch) return recusa(`${checkout} está na branch "${branchDe(checkout)}", e não na ${branch}`)
  if (sujeira(checkout).length > 0) return recusa(`a árvore da linha ${String(numero)} não está limpa: o commit não levou tudo.\n${sujeira(checkout).join('\n')}`)
  const entrega = conferirEntrega(checkout, spec, linha.tarefa)
  if (entrega !== null) return recusa(`linha ${String(numero)}, ${oQueFaz(linha)}: ${entrega}`)
  const diario = `tasks/prd-${funcionalidade}/estado.md`
  // Documento a meio no andar da spec (o Arquiteto aplicando uma decisão) não impede o encontro; código, sim.
  const codigoNoAndar = sujeira(raiz).filter((item) => !soDocumento([item.slice(3)]))
  if (codigoNoAndar.length > 0) return recusa(`o andar da spec tem código alterado, e nele ninguém implementa:\n${codigoNoAndar.join('\n')}`)
  const commit = git(checkout, 'rev-parse', '--short', 'HEAD')
  const antes = git(checkout, 'rev-parse', 'HEAD')

  const juncao = tenta(checkout, 'merge', '--no-edit', spec)
  if (!juncao.ok) {
    const emConflito = git(checkout, 'diff', '--name-only', '--diff-filter=U').split('\n').filter((arquivo) => arquivo !== '')
    const lista = `tasks/prd-${funcionalidade}/tasks.md`
    if (linha.tarefa !== null && emConflito.length === 1 && emConflito[0] === lista) {
      writeFileSync(join(checkout, lista), marcarTarefaFeita(git(checkout, 'show', `:3:${lista}`) + '\n', linha.tarefa))
      git(checkout, 'add', lista)
      git(checkout, 'commit', '--no-edit')
    } else {
      tenta(checkout, 'merge', '--abort')
      if (emConflito.length === 0) return recusa(`o merge da ${spec} na linha ${String(numero)} falhou sem conflito:\n${juncao.saida}`)
      return {
        codigo: 4,
        texto: [
          `CONFLITO no encontro da linha ${String(numero)} (${oQueFaz(linha)}): ${emConflito.join(', ')}`,
          `Nada mudou. É correção na própria linha, com o slug ${slugDoEncontro(linha)}: o Implementador ${String(numero)} roda \`git merge ${spec}\`, resolve,`,
          'passa o portão e a Mesa, e fecha o merge com o commit da correção. Depois, este comando de novo.',
        ].join('\n'),
      }
    }
  }
  const { veredito, comando, prazoMs } = await verificarOMerge(checkout, antes, opcoes)
  if (veredito !== 'passou') return recusaDaVerificacao(linha, spec, antes, { veredito, comando, prazoMs }, desfazerOMerge(checkout, antes))
  const avanco = tenta(raiz, 'merge', '--ff-only', branch)
  if (!avanco.ok) return recusa(`a ${spec} não avança até a ${branch}:\n${avanco.saida}`)
  if (sujeira(raiz).some((item) => item.slice(3) === diario)) {
    // Só o diário, pelo caminho: o que mais estiver a meio no andar continua como está.
    git(raiz, 'add', diario)
    git(raiz, 'commit', '-m', `Registra o estado de ${funcionalidade} depois da ${oQueFaz(linha)}`, '--', diario)
  }
  const enviado = (opcoes.push ?? true) ? tenta(raiz, 'push', 'origin', spec) : { ok: true, saida: '' }
  gravarLinha(raiz, spec, numero, (atual) => (atual === undefined ? null : { ...atual, tarefa: null, correcao: null, desde: null }))
  // Depois de a linha se soltar: é ela que a outra spec pode levar.
  const aviso = await avisoDoEncontro(raiz, funcionalidade, linha, opcoes)
  return {
    codigo: enviado.ok ? 0 : 3,
    texto: [
      `Encontro da linha ${String(numero)}: ${oQueFaz(linha)} em ${commit}; a ${spec} está em ${git(raiz, 'rev-parse', '--short', 'HEAD')}.`,
      `Verificação do merge: passou (${comando}), com prazo de ${String(prazoMs / 1000)} s.`,
      enviado.ok ? ((opcoes.push ?? true) ? 'Push feito: a esteira roda sobre a soma das linhas.' : 'Sem push.') : `O PUSH FALHOU, e a esteira não rodou:\n${enviado.saida}`,
      ...(aviso === '' ? [] : [aviso]),
      '',
      textoDoQuadro(raiz),
    ].join('\n'),
  }
}

/**
 * O que vem depois de a linha se soltar, numa posse só da trava da máquina: o registro de tempo e quem avisar. Nada aqui
 * desfaz o que o encontro já fez: o que não se grava ou não se lê vira frase.
 */
async function avisoDoEncontro(raiz: string, funcionalidade: string, { numero, correcao }: Linha, opcoes: Opcoes): Promise<string> {
  let registro = 'O registro de tempo deste encontro se perdeu.'
  const semVer = (motivo: string) => [registro, `Não deu para ver se a outra spec tem tarefa pronta. ${motivo}`].filter((parte) => parte !== '').join(' ')
  try {
    const lido = await comAMaquina(raiz, opcoes, (maquina) => {
      tirarDaFila(maquina, funcionalidade, correcao)
      registro = anotar(raiz, { dono: funcionalidade, linha: numero, evento: 'encontro' }, opcoes.agora)
      return [...avisoDaEspera(maquina), quemAvisar(raiz, maquina, funcionalidade)]
    })
    return Array.isArray(lido) ? [registro, ...lido].filter((parte) => parte !== '').join('\n') : semVer(lido.texto)
  } catch (erro) {
    return semVer((erro as Error).message)
  }
}

export async function encontro(raiz: string, numero: number, opcoes: Opcoes = {}): Promise<Resultado> {
  return sobATrava(raiz, opcoes, () => encontroSobATrava(raiz, numero, opcoes))
}

function fecharSobATrava(raiz: string, opcoes: Opcoes): Resultado {
  const contexto = contextoDe(raiz)
  if (typeof contexto === 'string') return recusa(contexto)
  const { spec, quadro } = contexto
  const ocupadas = quadro.linhas.filter(ocupada)
  if (ocupadas.length > 0) return recusa(ocupadas.map((linha) => `a linha ${String(linha.numero)} está com a ${oQueFaz(linha)}`).join('; '))
  const linhas = [`Linhas de ${spec} fechadas.`]
  for (const linha of quadro.linhas) {
    const branch = branchDaLinha(spec, linha.numero)
    if (!tenta(raiz, 'merge-base', '--is-ancestor', branch, spec).ok) return recusa(`a ${branch} tem commit que a ${spec} não tem: falta um encontro`)
    if ((opcoes.push ?? true) && tenta(raiz, 'ls-remote', '--exit-code', '--heads', 'origin', branch).ok) tenta(raiz, 'push', 'origin', '--delete', branch)
    linhas.push(`  linha ${String(linha.numero)}: tudo na ${spec}. O andar em ${linha.checkout} pode ser desfeito (maestri floor delete).`)
  }
  rmSync(join(raiz, CAMINHO_DO_QUADRO), { force: true })
  return { codigo: 0, texto: linhas.join('\n') }
}

export async function fechar(raiz: string, opcoes: Opcoes = {}): Promise<Resultado> {
  return sobATrava(raiz, opcoes, () => comRegistro(raiz, opcoes, fecharSobATrava(raiz, opcoes), { linha: null, evento: 'fechar' }))
}

interface Olhar {
  registro: Registro
  andares: Andar[]
  emUso: Ocupacao[]
}

/** A máquina para quem só mostra. Texto: por que não se vê, também quando o quadro de outro andar não se lê. */
function olharAMaquina(raiz: string): Olhar | string {
  try {
    const lida = lerAMaquina(raiz)
    return typeof lida === 'string' ? lida : { ...lida, emUso: ocupacoes(lida.andares) }
  } catch (erro) {
    return (erro as Error).message
  }
}

const textoDaLinhaAberta = (linha: Linha) =>
  `  linha ${String(linha.numero)}: ${oQueFaz(linha)}${ocupada(linha) ? ` desde ${hora(linha.desde)}` : ''} — ${linha.checkout}`

/** As três linhas da máquina, com o dono da que não é desta spec. */
function linhasDoQuadro(spec: string, quadro: Quadro, emUso: readonly Ocupacao[]): string[] {
  return Array.from({ length: MAXIMO_DE_LINHAS }, (_, indice) => indice + 1).map((numero) => {
    const propria = quadro.linhas.find((linha) => linha.numero === numero)
    const deOutra = emUso.find((ocupacao) => ocupacao.linha === numero && ocupacao.dona !== spec)
    if (propria !== undefined && deOutra === undefined) return textoDaLinhaAberta(propria)
    return deOutra === undefined ? `  linha ${String(numero)}: livre, não aberta aqui` : `  linha ${String(numero)}: com ${deOutra.oQue}`
  })
}

const VEZ_PRESA_MS = 60 * 60 * 1000

/** A vez do pouso ou do Validador tomada há mais de 1 h: quem a tomou pode ter morrido. */
function avisosDaVez(registro: Registro, agora: Date): string[] {
  return (
    [
      ['do pouso', registro.pouso],
      ['do Validador', registro.validacao],
    ] as const
  ).flatMap(([nome, vez]) =>
    vez === null || agora.getTime() - Date.parse(vez.desde) <= VEZ_PRESA_MS
      ? []
      : [`A vez ${nome} está com ${vez.dona} há mais de 1 h, desde ${hora(vez.desde)}. Se o andar dela sumiu, \`node tools/processo/maquina.ts dono ${vez.dona} --tirar\` a solta.`],
  )
}

/** O que só se sabe olhando a máquina inteira: a espera, o que a partida aceitaria agora, as marcas e a vez presa. */
function oQueAMaquinaDiz(raiz: string, { funcionalidade, quadro }: Contexto, plano: readonly TarefaDoPlano[], olhar: Olhar, agora: Date): string[] {
  const texto: string[] = []
  const fila = naFila(olhar.registro, olhar.andares)
  if (fila.length > 0) texto.push(`Na espera: ${fila.map((item, indice) => `${String(indice + 1)}º a correção ${item.slug} (${item.dona}), desde ${hora(item.desde)}`).join('; ')}`)
  const { vagas, tocam } = partidaPossivel(raiz, olhar, funcionalidade, plano, fila.length)
  const livres = linhasLivres(olhar.emUso)
  const ociosas = quadro.linhas.map((linha) => linha.numero).filter((numero) => livres.includes(numero))
  const forasDaVez = tocam.map((tarefa) => ({ tarefa, motivo: 'se toca com a outra spec' }))
  const { partidas, semLinha } = distribuir(plano, emCursoNo(quadro), ociosas, [...(quadro.segurando ?? []), ...forasDaVez])
  const partem = partidas.slice(0, vagas)
  if (partem.length > 0) texto.push(`Partem agora: ${partem.map(({ linha, tarefa }) => `linha ${String(linha)} → ${String(tarefa)}.0`).join('; ')}`)
  // As linhas livres que a spec já abriu estão em `partem`; o que sobra das vagas é de linha por abrir.
  const cabem = Math.min(semLinha.length, vagas - partem.length)
  if (cabem > 0) texto.push(`Sem linha: ${semLinha.slice(0, cabem).map((numero) => `${String(numero)}.0`).join(', ')}. Abra ${cabem === 1 ? 'mais uma linha' : `mais ${String(cabem)} linhas`}.`)
  return [...texto, ...marcasDaSeguinte(raiz, olhar), ...avisosDaVez(olhar.registro, agora)]
}

/** O que o plano diz sem olhar as outras: as presas, o beco sem saída e o fim da lista. */
function oPlanoDiz(plano: readonly TarefaDoPlano[], quadro: Quadro): string[] {
  const texto: string[] = []
  const emCurso = emCursoNo(quadro)
  const { presas } = situacaoDasPendentes(plano, emCurso, quadro.segurando)
  if (presas.length > 0) texto.push(`Presas: ${presas.map(({ numero, motivo }) => `${String(numero)}.0 (${motivo})`).join('; ')}`)
  const prontas = distribuir(plano, emCurso, [], quadro.segurando).semLinha
  if (prontas.length === 0 && emCurso.length === 0 && plano.some((tarefa) => !tarefa.feita)) {
    texto.push('NENHUMA TAREFA LIBERADA, e nada em curso: pare e reporte.')
  }
  if (plano.length > 0 && plano.every((tarefa) => tarefa.feita)) texto.push('Todas as tarefas concluídas: `linhas.ts fechar`, e a validação.')
  return texto
}

/** O quadro: o que cada linha faz, o que está livre e o que parte agora. É o que o Orquestrador lê a cada relatório. */
export function textoDoQuadro(raiz: string, opcoes: Opcoes = {}): string {
  const contexto = contextoDe(raiz)
  if (typeof contexto === 'string') return `RECUSADO: ${contexto}`
  const { spec, funcionalidade, quadro } = contexto
  const plano = lerPlano(raiz, funcionalidade)
  const olhar = olharAMaquina(raiz)
  // Sem ver a máquina não se diz o que está livre nem o que parte: a partida também recusaria.
  const daMaquina =
    typeof olhar === 'string'
      ? [...quadro.linhas.map(textoDaLinhaAberta), `Não deu para ver a máquina (${olhar}): o que é de outra spec e o que parte agora não se sabe.`]
      : [...linhasDoQuadro(spec, quadro, olhar.emUso), ...oQueAMaquinaDiz(raiz, contexto, plano, olhar, opcoes.agora ?? new Date())]
  const cabecalho = `Linhas de ${funcionalidade} (${spec}): ${String(plano.filter((tarefa) => tarefa.feita).length)} de ${String(plano.length)} tarefas concluídas`
  return [cabecalho, ...daMaquina, ...oPlanoDiz(plano, quadro)].join('\n')
}

/** O quadro como comando: fora do andar da spec é recusa, com saída de erro, e não um quadro vazio. */
export function quadro(raiz: string, opcoes: Opcoes = {}): Resultado {
  const texto = textoDoQuadro(raiz, opcoes)
  return { codigo: texto.startsWith('RECUSADO') ? 1 : 0, texto }
}

/** `avulsa <n> <checkout>`, `avulsa --soltar <slug>` e `avulsa --desistir <slug>`. */
async function daAvulsa(raiz: string, primeiro: string, segundo: string, opcoes: Opcoes): Promise<Resultado> {
  if (primeiro === '--soltar') return soltarAvulsa(raiz, segundo, opcoes)
  if (primeiro === '--desistir') return desistir(raiz, segundo, opcoes)
  return avulsa(raiz, Number(primeiro), segundo, { ...opcoes, terminalId: process.env['MAESTRI_TERMINAL_ID'] })
}

/** Os comandos que mudam o quadro rodam sob a trava, e por isso esperam; os outros respondem na hora. */
async function executar(raiz: string, comando: string | undefined, argumentos: string[]): Promise<Resultado> {
  const [primeiro = '', segundo = ''] = argumentos
  const opcoes = opcoesDoAmbiente(process.env)
  const numero = Number(primeiro)
  if (comando === undefined) return quadro(raiz)
  if (comando === 'abrir') return abrir(raiz, numero, segundo, opcoes)
  if (comando === 'partida') return partida(raiz, numero, segundo, opcoes)
  if (comando === 'abandonar') return abandonar(raiz, numero, opcoes)
  if (comando === 'segurar') return segurar(raiz, primeiro, segundo, opcoes)
  if (comando === 'soltar') return soltar(raiz, primeiro, opcoes)
  if (comando === 'encontro') return encontro(raiz, numero, opcoes)
  if (comando === 'fechar') return fechar(raiz, opcoes)
  if (comando === 'conferir') return conferir(raiz, { emCurso: primeiro === '--em-curso' })
  if (comando === 'avulsa') return daAvulsa(raiz, primeiro, segundo, opcoes)
  if (comando === 'tempo') return executarTempo(raiz, argumentos)
  return recusa(`comando desconhecido: ${comando}`)
}

if (import.meta.filename === process.argv[1]) {
  const [comando, ...argumentos] = process.argv.slice(2)
  // O encontro roda typecheck e lint do monorepo inteiro: como o portão, espera a vez na fila de carga da máquina, e espera
  // antes de pegar a trava do quadro (quem espera a fila não segura o quadro das outras linhas) e antes de o prazo correr.
  // A espera pela fila não tem limite, de propósito, como no portão: quem chega imprime "fila de carga" e espera a sua vez.
  // A ordem é sempre fila, depois quadro. Não a inverta: o encontro relançado segura a fila enquanto espera a trava do quadro
  // (até `PRAZO_DA_TRAVA_MS`), e quem pegasse o quadro e então esperasse a fila travaria as duas linhas uma na outra.
  if (comando === 'encontro') await garantirFilaDeCarga()
  const aviso = avisoDoAmbiente(process.env)
  if (aviso !== null) process.stderr.write(`${aviso}\n`)
  const resultado = await executar(process.cwd(), comando, argumentos)
  process.stdout.write(`${resultado.texto}\n`)
  process.exitCode = resultado.codigo
}
