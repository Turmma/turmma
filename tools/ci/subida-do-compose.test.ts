import type * as ProcessosFilhos from 'node:child_process'
import { EventEmitter } from 'node:events'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ARGUMENTOS_COMPOSE, etapasDeEncerramento, executarTestesComInfra, SERVICOS_INFRA } from './compose.ts'
import { executarEtapas } from './executar.ts'
import { etapasDoE2e } from './prazo-do-e2e.ts'

// O `docker`, o `npm` e o `npx` são o que está fora: só o `spawn` é falso. As etapas e quem as roda são os de verdade.
const { spawnFalso } = vi.hoisted(() => ({ spawnFalso: vi.fn() }))
vi.mock('node:child_process', async (original) => ({ ...(await original<typeof ProcessosFilhos>()), spawn: spawnFalso }))
// A etapa do banco do ambiente fala com o Docker e o Postgres por fora do `spawn`: aqui ela passa calada, e tem teste próprio.
vi.mock('./banco-do-ambiente.ts', () => ({ prepararBancoDoAmbiente: async () => {} }))

/** A linha do vermelho de 14/12/2026 no job e2e (execução 49249627180), no meio do `up --build`. */
const SAIDA_DO_DAEMON_PERDIDO =
  '#5 [worker-interativo-1 internal] load .dockerignore\n' +
  '#5 transferring context: 183B done\n' +
  'target realtime-2: failed to receive status: rpc error: code = Unavailable desc = error reading from server: EOF\n'

/** O que o processo falso faz: sai com o código (`null`: morto por sinal) depois de escrever, ou nem chega a nascer. */
interface Resposta {
  codigo: number | null
  saida?: string
  erro?: string
  naoNasceu?: boolean
}

const OK: Resposta = { codigo: 0 }
const DAEMON_PERDIDO: Resposta = { codigo: 1, erro: SAIDA_DO_DAEMON_PERDIDO }

const SUBIR_TUDO = 'docker up --detach --build --wait'
const SUBIR_A_INFRA = `docker up --detach --wait ${SERVICOS_INFRA.join(' ')}`
const PLAYWRIGHT = 'npx playwright test'

/**
 * Todo comando sai verde, menos o `docker` que sobe (`up`) e o que derruba (`down`), que respondem na ordem da fila.
 * Fila esgotada é comando a mais, e estoura no lugar de responder calada.
 */
function processosFalsos(fila: Resposta[]) {
  const chamadas: string[] = []
  spawnFalso.mockImplementation((comando: string, argumentos: readonly string[]) => {
    const doCompose = comando === 'docker' ? argumentos.slice(ARGUMENTOS_COMPOSE.length) : argumentos
    chamadas.push(`${comando} ${doCompose.join(' ')}`)
    const consome = comando === 'docker' && (doCompose[0] === 'up' || doCompose[0] === 'down')
    const resposta = consome ? fila.shift() : OK
    if (resposta === undefined) throw new Error(`comando a mais: ${chamadas.at(-1) ?? ''}`)
    const processo = Object.assign(new EventEmitter(), { stdout: new EventEmitter(), stderr: new EventEmitter() })
    queueMicrotask(() => {
      if (resposta.naoNasceu === true) {
        processo.emit('error', new Error('ENOENT'))
        return
      }
      if (resposta.saida !== undefined) processo.stdout.emit('data', Buffer.from(resposta.saida))
      if (resposta.erro !== undefined) processo.stderr.emit('data', Buffer.from(resposta.erro))
      processo.emit('close', resposta.codigo)
    })
    return processo
  })
  return chamadas
}

/** O que o `ci:e2e` roda na esteira, sem o encerramento. */
async function rodarOE2e(): Promise<number> {
  const rodada = executarEtapas(etapasDoE2e([], 45, true, () => {}))
  await vi.advanceTimersByTimeAsync(60_000)
  return rodada
}

describe('a etapa `up` da esteira quando o daemon do Docker cai no meio', () => {
  let saidaEscrita = ''
  let erroEscrito = ''

  beforeEach(() => {
    spawnFalso.mockReset()
    vi.useFakeTimers()
    saidaEscrita = ''
    erroEscrito = ''
    vi.spyOn(process.stdout, 'write').mockImplementation((parte) => {
      saidaEscrita += String(parte)
      return true
    })
    vi.spyOn(process.stderr, 'write').mockImplementation((parte) => {
      erroEscrito += String(parte)
      return true
    })
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.restoreAllMocks()
  })

  it('a subida do e2e que perde o daemon é repetida, e o Playwright roda depois dela', async () => {
    const chamadas = processosFalsos([DAEMON_PERDIDO, OK])

    expect(await rodarOE2e()).toBe(0)
    // A subida do e2e é a do ambiente inteiro, com a infra dentro: repetir o próprio comando basta. O Playwright sai uma vez.
    expect(chamadas.filter((chamada) => chamada.startsWith('docker'))).toEqual([SUBIR_TUDO, SUBIR_TUDO])
    expect(chamadas.filter((chamada) => chamada.startsWith(PLAYWRIGHT))).toEqual([PLAYWRIGHT])
    expect(chamadas.at(-1)).toBe(PLAYWRIGHT)
  })

  it('espera 5 s antes de repetir', async () => {
    const chamadas = processosFalsos([DAEMON_PERDIDO, OK])
    const rodada = executarEtapas(etapasDoE2e([], 45, true, () => {}))

    await vi.advanceTimersByTimeAsync(4_999)
    expect(chamadas.filter((chamada) => chamada === SUBIR_TUDO)).toHaveLength(1)
    await vi.advanceTimersByTimeAsync(1)
    expect(await rodada).toBe(0)
    expect(chamadas.filter((chamada) => chamada === SUBIR_TUDO)).toHaveLength(2)
  })

  it('o que o compose escreve continua no log do job, cada um no seu canal', async () => {
    processosFalsos([{ codigo: 0, saida: 'Container api-1 Healthy\n', erro: 'aviso do compose\n' }])

    expect(await rodarOE2e()).toBe(0)
    expect(saidaEscrita).toContain('Container api-1 Healthy\n')
    expect(saidaEscrita).not.toContain('aviso do compose')
    expect(erroEscrito).toBe('aviso do compose\n')
  })

  it('build quebrado de verdade fica vermelho na primeira tentativa, com o código dele, e o Playwright não roda', async () => {
    const quebrado: Resposta = { codigo: 17, erro: 'target api-1: failed to solve: exit code: 2\n' }
    // Respostas de sobra: se a subida fosse repetida, o caso cairia na lista de chamadas, e não na fila esgotada.
    const chamadas = processosFalsos(Array.from({ length: 6 }, () => quebrado))

    expect(await rodarOE2e()).toBe(17)
    expect(chamadas.filter((chamada) => chamada.startsWith('docker'))).toEqual([SUBIR_TUDO])
    expect(chamadas.some((chamada) => chamada.startsWith(PLAYWRIGHT))).toBe(false)
  })

  it('daemon que não volta fica vermelho depois das cinco repetições, com o código da última', async () => {
    const fora: Resposta = { codigo: 1, erro: 'Cannot connect to the Docker daemon at unix:///var/run/docker.sock.\n' }
    const chamadas = processosFalsos([DAEMON_PERDIDO, fora, fora, fora, fora, { ...fora, codigo: 3 }])

    expect(await rodarOE2e()).toBe(3)
    expect(chamadas.filter((chamada) => chamada === SUBIR_TUDO)).toHaveLength(6)
    expect(chamadas.some((chamada) => chamada.startsWith(PLAYWRIGHT))).toBe(false)
  })

  it('`docker` que não nasce continua sendo falha', async () => {
    processosFalsos([{ codigo: 0, naoNasceu: true }])
    expect(await rodarOE2e()).toBe(127)
  })

  it('`docker` morto por sinal continua sendo falha', async () => {
    processosFalsos([{ codigo: null }])
    expect(await rodarOE2e()).toBe(1)
  })

  it('a subida da infra da integração e do infra é repetida do mesmo jeito, sem subir a infra duas vezes', async () => {
    const chamadas = processosFalsos([DAEMON_PERDIDO, OK, OK])

    const rodada = executarTestesComInfra('testes de integração', 'test:integracao')
    await vi.advanceTimersByTimeAsync(60_000)

    expect(await rodada).toBe(0)
    expect(chamadas).toEqual([SUBIR_A_INFRA, SUBIR_A_INFRA, 'npm run test:integracao', 'docker down --volumes --remove-orphans'])
  })

  it('comando que não é `up` não é repetido, mesmo com a frase na saída', async () => {
    const chamadas = processosFalsos([DAEMON_PERDIDO])

    const rodada = executarEtapas(etapasDeEncerramento(0))
    await vi.advanceTimersByTimeAsync(60_000)

    expect(await rodada).toBe(1)
    expect(chamadas).toEqual(['docker down --volumes --remove-orphans'])
    // E segue como sempre, com a saída direto no log: o despejo dos serviços tem centenas de milhares de linhas, que não se guardam.
    expect(spawnFalso.mock.calls[0]?.[2]).toMatchObject({ stdio: 'inherit' })
    // O encerramento da falha leva também o despejo (`logs`): nenhuma das duas etapas passa pelo `pipe`.
    expect(etapasDeEncerramento(1).map((etapa) => [etapa.nome, etapa.rodar])).toEqual([['logs dos serviços', undefined], ['derrubar o ambiente', undefined]])
  })
})
