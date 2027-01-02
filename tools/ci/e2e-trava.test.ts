import { type ChildProcessByStdio, spawn, spawnSync } from 'node:child_process'
import { once } from 'node:events'
import { chmodSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import type { Readable, Writable } from 'node:stream'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { VARIAVEL_DO_ARQUIVO_DA_TRAVA, VARIAVEL_DO_DONO_DA_TRAVA } from '../testes/trava-do-ambiente.ts'
import { raizRepositorio, type Etapa } from './executar.ts'
import { VARIAVEL_DA_FILA } from './fila-de-carga.ts'
import { executarComATravaDoAmbiente } from './prazo-do-e2e.ts'

// A trava de verdade (`flock`), num arquivo deste teste: a do ambiente é a que a corrida dos próprios testes pode estar
// segurando. O `docker`, o `npm` e o `npx` são o que está fora.

describe('o e2e com a trava do ambiente de teste', () => {
  let pasta: string
  let trava: string
  let donos: ChildProcessByStdio<Writable, Readable, null>[] = []

  /** `true` quando alguém segura a trava: o `flock -n` sai com 1 sem esperar. */
  const tomada = () => spawnSync('flock', ['-n', trava, 'true']).status === 1

  /** Outro processo com a trava, como a integração de outro checkout no mesmo ambiente. Devolve quem a solta. */
  async function ocupar(): Promise<() => Promise<void>> {
    const dono = spawn('flock', [trava, 'cat'], { stdio: ['pipe', 'pipe', 'inherit'] })
    donos.push(dono)
    const chegou = once(dono.stdout, 'data')
    dono.stdin.write('vez\n')
    await chegou
    return async () => {
      const saiu = once(dono, 'exit')
      dono.stdin.end()
      await saiu
    }
  }

  beforeEach(() => {
    pasta = mkdtempSync(join(tmpdir(), 'educa-e2e-trava-'))
    trava = join(pasta, 'ambiente.lock')
    vi.stubEnv(VARIAVEL_DO_ARQUIVO_DA_TRAVA, trava)
    // Quem roda este teste por dentro de outra trava deixa o pid dela aqui; `stubEnv` devolve o valor no fim.
    vi.stubEnv(VARIAVEL_DO_DONO_DA_TRAVA, '')
  })

  afterEach(() => {
    for (const dono of donos) dono.kill()
    donos = []
    vi.unstubAllEnvs()
    rmSync(pasta, { recursive: true, force: true })
  })

  it('a trava fica tomada durante as etapas e o encerramento, e é solta quando uma etapa falha', async () => {
    const vistas: [string, boolean][] = []
    const etapa = (nome: string, codigo = 0): Etapa => ({
      nome,
      comando: 'node',
      argumentos: [],
      rodar: async () => {
        // A etapa dura mais que a chamada: quem soltasse a trava sem esperar o fim dela já a teria solto aqui.
        await new Promise((resolver) => setTimeout(resolver, 100))
        vistas.push([nome, tomada()])
        return codigo
      },
    })

    const codigo = await executarComATravaDoAmbiente([etapa('banco'), etapa('testes', 7), etapa('depois')], () => [etapa('derrubar')])

    expect(codigo).toBe(7)
    expect(vistas).toEqual([
      ['banco', true],
      ['testes', true],
      ['derrubar', true],
    ])
    expect(tomada()).toBe(false)
  })

  it('com a trava ocupada por outra corrida, o `e2e.ts` espera, e nenhum `docker` roda antes da vez', async () => {
    const registro = join(pasta, 'chamadas.log')
    // O navegador é a primeira etapa: falhando ali, o comando só passa pelo encerramento.
    for (const [nome, codigo] of [['docker', 0], ['npm', 0], ['npx', 1]] as const) {
      writeFileSync(join(pasta, nome), `#!/bin/sh\necho "${nome} $*" >> "${registro}"\nexit ${String(codigo)}\n`)
      chmodSync(join(pasta, nome), 0o755)
    }
    const chamadas = () => (existsSync(registro) ? readFileSync(registro, 'utf8').trim().split('\n') : [])
    const soltar = await ocupar()

    const comando = spawn(process.execPath, ['tools/ci/e2e.ts', '--manter-ambiente'], {
      cwd: raizRepositorio,
      env: { ...process.env, PATH: `${pasta}:${process.env['PATH'] ?? ''}`, CI: '', GITHUB_ACTIONS: '', [VARIAVEL_DA_FILA]: join(pasta, 'fila.lock') },
      stdio: ['ignore', 'pipe', 'pipe'],
    })
    let saida = ''
    comando.stdout.on('data', (parte: Buffer) => (saida += parte.toString()))
    comando.stderr.on('data', (parte: Buffer) => (saida += parte.toString()))
    let terminou: number | null = null
    const saiu = once(comando, 'close').then(([codigo]) => (terminou = codigo as number))
    try {
      // Sinal, e não tempo: o comando avisa que espera. Sem a trava ele nunca avisa, e a espera acaba quando ele sai.
      await vi.waitFor(() => expect(terminou !== null || saida.includes('outra corrida, da integração ou do e2e, está usando este ambiente')).toBe(true), { timeout: 20_000 })
      expect(chamadas()).toEqual([])

      await soltar()
      await saiu
    } finally {
      comando.kill()
    }

    expect(chamadas()[0]).toBe('npx playwright install chromium')
    expect(terminou).toBe(1)
    expect(tomada()).toBe(false)
  })
})
