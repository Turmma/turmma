import type * as ProcessosFilhos from 'node:child_process'
import { EventEmitter } from 'node:events'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ARGUMENTOS_COMPOSE, SERVICOS_INFRA } from '../ci/compose.ts'
import { composeAssincronoOuFalha, recriarDoZero, type ResultadoComando } from './compose.ts'

// O `docker` é o que está fora: só o `spawn` é falso, e o caminho até ele é o de verdade.
const { spawnFalso } = vi.hoisted(() => ({ spawnFalso: vi.fn() }))
vi.mock('node:child_process', async (original) => ({ ...(await original<typeof ProcessosFilhos>()), spawn: spawnFalso }))

// O laço de `recriarDoZero` contra um compose falso. É o que prova as duas metades que o Docker de
// verdade não mostraria sem quebrar um serviço de propósito: a nova tentativa vale **só** para o erro
// do bind, e as voltas acabam. A corrida em si, com a porta presa de verdade, está em
// `tools/ci/compose.int.test.ts` (mock é para o que está fora — regra 40).

/** A saída do daemon no vermelho de 22/09/2026, copiada de uma execução. */
const SAIDA_DO_BIND =
  ' Container educa-teste-observabilidade-1 Starting \n' +
  'Error response from daemon: failed to set up container networking: driver failed programming external ' +
  'connectivity on endpoint educa-teste-observabilidade-1 (6fbfa801c928): failed to bind host port 127.0.0.1:59100/tcp: address already in use\n'

const OK: ResultadoComando = { codigo: 0, saida: '' }
const PORTA_PRESA: ResultadoComando = { codigo: 1, saida: SAIDA_DO_BIND }

const REMOVER = ['rm', '--force', '--stop', 'observabilidade']
const SUBIR = ['up', '--detach', '--wait', 'observabilidade']

/**
 * Compose falso que devolve as respostas na ordem em que os comandos saem, e recusa comando a mais:
 * volta que não deveria existir vira erro no lugar de resposta silenciosa.
 */
function composeFalso(...respostas: ResultadoComando[]) {
  const chamadas: string[][] = []
  const fila = [...respostas]
  return {
    chamadas,
    executar: (...argumentos: string[]): Promise<ResultadoComando> => {
      chamadas.push(argumentos)
      const resposta = fila.shift()
      if (resposta === undefined) throw new Error(`comando a mais: docker compose ${argumentos.join(' ')}`)
      return Promise.resolve(resposta)
    },
  }
}

describe('recriarDoZero: o laço da porta publicada ocupada', () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  it('repete enquanto a porta está ocupada, e remove antes de cada subida', async () => {
    const { chamadas, executar } = composeFalso(OK, PORTA_PRESA, OK, PORTA_PRESA, OK, OK)
    vi.useFakeTimers()

    const recriacao = recriarDoZero('observabilidade', executar).then(
      () => 'recriado',
      (erro: unknown) => erro,
    )
    await vi.advanceTimersByTimeAsync(5_000)

    expect(await recriacao).toBe('recriado')
    // O `rm` de cada volta é o que leva junto o contêiner que a tentativa anterior deixou em `created`:
    // sem ele, a subida seguinte esbarraria no próprio esqueleto da anterior.
    expect(chamadas).toEqual([REMOVER, SUBIR, REMOVER, SUBIR, REMOVER, SUBIR])
  })

  it('falha do `up` que não é a porta ocupada estoura na primeira tentativa', async () => {
    const quebrado: ResultadoComando = { codigo: 1, saida: 'container educa-teste-observabilidade-1 is unhealthy\n' }
    const { chamadas, executar } = composeFalso(OK, quebrado)

    const erro = await recriarDoZero('observabilidade', executar).catch((motivo: unknown) => motivo)

    expect(erro).toBeInstanceOf(Error)
    expect((erro as Error).message).toContain('falhou na tentativa 1')
    expect((erro as Error).message).toContain('is unhealthy')
    // Nenhuma volta: serviço quebrado custa ~2 min de healthcheck por subida, e o vermelho tem de sair agora.
    expect(chamadas).toEqual([REMOVER, SUBIR])
  })

  it('porta ocupada além do orçamento estoura na quinta volta, com a saída da última', async () => {
    const ultima: ResultadoComando = { codigo: 1, saida: `${SAIDA_DO_BIND}quinta tentativa\n` }
    const { chamadas, executar } = composeFalso(OK, PORTA_PRESA, OK, PORTA_PRESA, OK, PORTA_PRESA, OK, PORTA_PRESA, OK, ultima)
    vi.useFakeTimers()

    const recriacao = recriarDoZero('observabilidade', executar).catch((motivo: unknown) => motivo)
    await vi.advanceTimersByTimeAsync(10_000)

    const erro = await recriacao
    expect(erro).toBeInstanceOf(Error)
    expect((erro as Error).message).toContain('falhou na tentativa 5')
    expect((erro as Error).message).toContain('quinta tentativa')
    expect(chamadas).toHaveLength(10)
  })

  it('remoção que falha estoura sem tentar subir', async () => {
    const recusada: ResultadoComando = { codigo: 1, saida: 'Error response from daemon: cannot remove container\n' }
    const { chamadas, executar } = composeFalso(recusada)

    const erro = await recriarDoZero('observabilidade', executar).catch((motivo: unknown) => motivo)

    expect(erro).toBeInstanceOf(Error)
    expect((erro as Error).message).toContain('rm --force --stop observabilidade falhou')
    expect(chamadas).toEqual([REMOVER])
  })
})

/** A saída do `up --build` na esteira de 14/12/2026 (execução 49221189998), quando o daemon do runner reiniciou. */
const SAIDA_DO_DAEMON_PERDIDO =
  '#5 [migrar internal] load .dockerignore\n' +
  '#5 transferring context: 183B done\n' +
  'target despachante-2: failed to receive status: rpc error: code = Unavailable desc = error reading from server: EOF\n'
const DAEMON_PERDIDO: ResultadoComando = { codigo: 1, saida: SAIDA_DO_DAEMON_PERDIDO }
const DAEMON_FORA: ResultadoComando = {
  codigo: 1,
  saida: 'Cannot connect to the Docker daemon at unix:///var/run/docker.sock. Is the docker daemon running?\n',
}

const SUBIR_TUDO = ['up', '--detach', '--build', '--wait', 'api-1', 'despachante-2']
const SUBIR_A_INFRA = ['up', '--detach', '--wait', ...SERVICOS_INFRA]

/** O `docker` responde na ordem em que é chamado; comando a mais é erro. */
function dockerResponde(...respostas: ResultadoComando[]): () => string[][] {
  const fila = [...respostas]
  spawnFalso.mockImplementation(() => {
    const resposta = fila.shift()
    if (resposta === undefined) throw new Error('comando a mais')
    const processo = Object.assign(new EventEmitter(), { stdout: new EventEmitter(), stderr: new EventEmitter() })
    queueMicrotask(() => {
      processo.stderr.emit('data', Buffer.from(resposta.saida))
      processo.emit('close', resposta.codigo)
    })
    return processo
  })
  return () => spawnFalso.mock.calls.map((chamada) => (chamada[1] as string[]).slice(ARGUMENTOS_COMPOSE.length))
}

describe('composeAssincronoOuFalha: o daemon do Docker que cai no meio da subida', () => {
  beforeEach(() => {
    spawnFalso.mockReset()
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  async function subir(...argumentos: string[]): Promise<unknown> {
    const subida = composeAssincronoOuFalha(...argumentos).then(
      (saida) => saida,
      (erro: unknown) => erro,
    )
    await vi.advanceTimersByTimeAsync(120_000)
    return subida
  }

  it('o build que perde o daemon religa a infra e repete a subida', async () => {
    const chamadas = dockerResponde(DAEMON_PERDIDO, OK, { codigo: 0, saida: 'subiu\n' })

    expect(await subir(...SUBIR_TUDO)).toBe('subiu\n')
    // A infra vai antes: o daemon que volta não religa o que parou, e a `api-1` não declara os Redis nem o storage.
    expect(chamadas()).toEqual([SUBIR_TUDO, SUBIR_A_INFRA, SUBIR_TUDO])
  })

  it('cada volta espera 5 s antes de chamar o `docker` de novo', async () => {
    const chamadas = dockerResponde(DAEMON_PERDIDO, DAEMON_FORA, OK, OK)
    const subida = composeAssincronoOuFalha(...SUBIR_TUDO)

    await vi.advanceTimersByTimeAsync(4_999)
    expect(chamadas()).toEqual([SUBIR_TUDO])
    await vi.advanceTimersByTimeAsync(1)
    expect(chamadas()).toEqual([SUBIR_TUDO, SUBIR_A_INFRA])
    await vi.advanceTimersByTimeAsync(4_999)
    expect(chamadas()).toEqual([SUBIR_TUDO, SUBIR_A_INFRA])
    await vi.advanceTimersByTimeAsync(1)

    expect(await subida).toBe('')
    expect(chamadas()).toEqual([SUBIR_TUDO, SUBIR_A_INFRA, SUBIR_A_INFRA, SUBIR_TUDO])
  })

  it('infra religada que falha por outro motivo estoura com o comando dela, sem repetir a subida pedida', async () => {
    const chamadas = dockerResponde(DAEMON_PERDIDO, { codigo: 1, saida: 'container educa-teste-storage-1 is unhealthy\n' })

    const erro = await subir(...SUBIR_TUDO)

    expect(chamadas()).toEqual([SUBIR_TUDO, SUBIR_A_INFRA])
    expect(erro).toBeInstanceOf(Error)
    expect((erro as Error).message).toContain(`docker compose ${SUBIR_A_INFRA.join(' ')} falhou`)
    expect((erro as Error).message).toContain('is unhealthy')
  })

  it('subida repetida que falha estoura com o comando pedido, e não com o da infra', async () => {
    dockerResponde(DAEMON_PERDIDO, OK, { codigo: 1, saida: 'target api-1: failed to solve: exit code: 2\n' })

    const erro = await subir(...SUBIR_TUDO)

    expect(erro).toBeInstanceOf(Error)
    expect((erro as Error).message).toContain(`docker compose ${SUBIR_TUDO.join(' ')} falhou`)
  })

  it('a frase do daemon no meio de uma linha do log não repete a subida', async () => {
    const chamadas = dockerResponde({
      codigo: 1,
      saida: '#9 0.4 log: target api-1: failed to receive status: rpc error: code = Unavailable\ntarget api-1: failed to solve: exit code: 2\n',
    })

    const erro = await subir(...SUBIR_TUDO)

    expect(chamadas()).toEqual([SUBIR_TUDO])
    expect(erro).toBeInstanceOf(Error)
  })

  it('daemon que ainda não voltou gasta outra volta, sem tentar a subida sem a infra', async () => {
    const chamadas = dockerResponde(DAEMON_PERDIDO, DAEMON_FORA, OK, OK)

    expect(await subir(...SUBIR_TUDO)).toBe('')
    expect(chamadas()).toEqual([SUBIR_TUDO, SUBIR_A_INFRA, SUBIR_A_INFRA, SUBIR_TUDO])
  })

  it('build quebrado de verdade estoura na primeira tentativa', async () => {
    const quebrado: ResultadoComando = {
      codigo: 1,
      saida: 'target despachante-2: failed to solve: process "/bin/sh -c npm run build" did not complete successfully: exit code: 2\n',
    }
    const chamadas = dockerResponde(quebrado)

    const erro = await subir(...SUBIR_TUDO)

    expect(chamadas()).toEqual([SUBIR_TUDO])
    expect(erro).toBeInstanceOf(Error)
    expect((erro as Error).message).toContain('exit code: 2')
  })

  it('subida que passou não se repete, mesmo com a frase na saída', async () => {
    const chamadas = dockerResponde({ codigo: 0, saida: SAIDA_DO_DAEMON_PERDIDO })

    const saida = await subir(...SUBIR_TUDO)

    expect(chamadas()).toEqual([SUBIR_TUDO])
    expect(saida).toBe(SAIDA_DO_DAEMON_PERDIDO)
  })

  it('comando que não é `up` não se repete', async () => {
    const chamadas = dockerResponde(DAEMON_FORA)

    const erro = await subir('stop', 'api-1')

    expect(erro).toBeInstanceOf(Error)
    expect(chamadas()).toEqual([['stop', 'api-1']])
  })

  it('daemon que não volta estoura depois das voltas, com a saída da última', async () => {
    const chamadas = dockerResponde(DAEMON_PERDIDO, DAEMON_FORA, DAEMON_FORA, DAEMON_FORA, DAEMON_FORA, {
      codigo: 1,
      saida: `${DAEMON_FORA.saida}última volta\n`,
    })

    const erro = await subir(...SUBIR_TUDO)

    expect(erro).toBeInstanceOf(Error)
    expect((erro as Error).message).toContain('última volta')
    expect(chamadas()).toHaveLength(6)
  })
})
