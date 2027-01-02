import { type ChildProcess, spawn, spawnSync } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { raizRepositorio } from '../ci/executar.ts'
import { inodeDaTrava } from '../ci/fila-de-carga.ts'
import { arquivoDaTrava, VARIAVEL_DO_ARQUIVO_DA_TRAVA, VARIAVEL_DO_DONO_DA_TRAVA } from './trava-do-ambiente.ts'

// A trava contra o `flock` de verdade, com processos de verdade: o que se prova é quem espera, quem passa e quando se solta.
// O lugar da trava é sempre o da pasta do caso, nunca o de um ambiente de teste da máquina.
const FIXTURE = 'tools/ci/fixtures/toma-a-trava.ts'
const ESPERANDO = 'outra corrida, da integração ou do e2e, está usando este ambiente'

let pasta = ''
let trava = ''
let diario = ''
const encerrar: Array<() => void> = []

beforeEach(() => {
  pasta = mkdtempSync(join(tmpdir(), 'trava-do-ambiente-'))
  trava = join(pasta, 'ambiente.lock')
  diario = join(pasta, 'diario.txt')
})

afterEach(() => {
  // Na ordem inversa: quem espera morre antes de quem segura.
  for (const fim of encerrar.splice(0).reverse()) fim()
  rmSync(pasta, { recursive: true, force: true })
})

/** Sem o dono que a corrida destes testes possa ter herdado: cada caso começa de fora. */
function ambiente(extra: Record<string, string> = {}): Record<string, string> {
  const base = Object.fromEntries(Object.entries(process.env).filter((par): par is [string, string] => par[1] !== undefined && par[0] !== VARIAVEL_DO_DONO_DA_TRAVA))
  return { ...base, ...extra }
}

/** Um processo em grupo próprio, para o caso matar de uma vez ele e o que ele abriu. */
function iniciar(comando: string, argumentos: string[], extra: Record<string, string> = {}): { filho: ChildProcess; saida: () => string; terminou: Promise<number | null> } {
  const filho = spawn(comando, argumentos, { cwd: raizRepositorio, env: ambiente(extra), detached: true, stdio: ['ignore', 'pipe', 'pipe'] })
  let texto = ''
  filho.stdout?.on('data', (pedaco: Buffer) => (texto += pedaco.toString()))
  filho.stderr?.on('data', (pedaco: Buffer) => (texto += pedaco.toString()))
  // `exit`, e não `close`: o processo que o caso deixou para trás segura os canos abertos.
  const terminou = new Promise<number | null>((resolver) => filho.on('exit', (codigo) => resolver(codigo)))
  encerrar.push(() => {
    try {
      if (filho.pid !== undefined) process.kill(-filho.pid, 'SIGKILL')
    } catch {
      // já tinha terminado
    }
  })
  return { filho, saida: () => texto, terminou }
}

function corrida(nome: string, ms: number, opcoes: string[] = [], extra: Record<string, string> = {}): ReturnType<typeof iniciar> {
  return iniciar(process.execPath, [FIXTURE, trava, diario, nome, String(ms), ...opcoes], extra)
}

const linhas = (): string[] => (existsSync(diario) ? readFileSync(diario, 'utf8').split('\n').filter(Boolean) : [])

async function esperar(condicao: () => boolean, ate = 8_000): Promise<void> {
  const limite = Date.now() + ate
  while (!condicao()) {
    if (Date.now() > limite) throw new Error(`a condição não veio a tempo; diário: ${linhas().join(' | ')}`)
    await new Promise((resolver) => setTimeout(resolver, 50))
  }
}

const travaOcupada = (): boolean => spawnSync('flock', ['-n', trava, 'true']).status === 1

/** O caso manda a corrida do `--ate-o-sinal` soltar. */
const mandarSoltar = (): void => writeFileSync(`${diario}.sinal`, '')

/** Quantos `flock` estão esperando a vez desta trava: no `/proc/locks`, as linhas com `->`. */
function naFila(): number {
  const inode = `:${String(inodeDaTrava(trava))} `
  return readFileSync('/proc/locks', 'utf8').split('\n').filter((linha) => linha.includes('->') && linha.includes(inode)).length
}

describe('trava do ambiente de teste (tools/testes/trava-do-ambiente.ts)', () => {
  it('um arquivo por ambiente de teste, e o teste troca o lugar pela variável', () => {
    vi.stubEnv(VARIAVEL_DO_ARQUIVO_DA_TRAVA, undefined)
    try {
      expect(arquivoDaTrava('educa-teste')).toBe('/tmp/educa-teste-integracao.lock')
      expect(arquivoDaTrava('educa-teste-2')).toBe('/tmp/educa-teste-2-integracao.lock')
      vi.stubEnv(VARIAVEL_DO_ARQUIVO_DA_TRAVA, trava)
      expect(arquivoDaTrava('educa-teste')).toBe(trava)
    } finally {
      vi.unstubAllEnvs()
    }
  })

  it('a segunda corrida no mesmo ambiente diz que espera e só entra depois de a primeira sair', async () => {
    const a = corrida('a', 0, ['--ate-o-sinal'])
    await esperar(() => linhas().includes('a entrou'))
    const b = corrida('b', 0)
    await esperar(() => b.saida().includes(ESPERANDO))
    expect(b.saida()).toContain(trava)
    expect(linhas()).not.toContain('b entrou')

    mandarSoltar()
    expect(await Promise.all([a.terminou, b.terminou])).toEqual([0, 0])
    const ordem = linhas()
    expect(ordem.indexOf('b entrou')).toBeGreaterThan(ordem.indexOf('a saiu'))
    expect(b.saida()).toContain('a vez do ambiente de teste chegou depois de')
  }, 30_000)

  it('com o ambiente livre não fala de espera, e o `soltar` solta na hora, com a corrida ainda viva', async () => {
    const a = corrida('a', 0)
    expect(await a.terminou).toBe(0)
    expect(a.saida()).not.toContain('trava do ambiente')
    expect(a.saida()).not.toContain('a vez do ambiente')
    expect(linhas()).toEqual(['a entrou', 'a saiu', 'a soltou'])
  }, 30_000)

  it('o `soltar` só volta depois de o dono sair, também quando ele demora', async () => {
    const a = corrida('a', 0, ['--dono-lento'])
    expect(await a.terminou).toBe(0)
    expect(linhas()).toEqual(['a entrou', 'a saiu', 'a soltou'])
  }, 30_000)

  it('a corrida que falha sem soltar não deixa a trava presa', async () => {
    const a = corrida('a', 0, ['--falha'])
    expect(await a.terminou).toBe(1)
    await esperar(() => !travaOcupada())
  }, 30_000)

  it('a corrida que acaba sem chamar o `soltar` sai, em vez de ficar presa ao dono da trava', async () => {
    const a = corrida('a', 0, ['--sem-soltar'])
    expect(await a.terminou).toBe(0)
    await esperar(() => !travaOcupada())
  }, 30_000)

  it('o `kill -9` na corrida solta a trava, mesmo com um processo que ela abriu ainda de pé', async () => {
    const a = corrida('a', 30_000, ['--deixa-sleep'])
    await esperar(() => linhas().some((linha) => linha.startsWith('a sleep=')))
    expect(travaOcupada()).toBe(true)
    const sono = Number(linhas().find((linha) => linha.startsWith('a sleep='))?.split('=')[1])
    // Só a corrida: o grupo inteiro não leva o sinal.
    process.kill(a.filho.pid ?? 0, 'SIGKILL')
    await esperar(() => !travaOcupada(), 5_000)
    // O `sleep` continua vivo, e a trava está livre: ela não passou para ele.
    expect(process.kill(sono, 0)).toBe(true)
  }, 30_000)

  it('quem morre esperando não fica com a vez: a seguinte entra', async () => {
    const a = corrida('a', 0, ['--ate-o-sinal'])
    await esperar(() => linhas().includes('a entrou'))
    const b = corrida('b', 30_000)
    await esperar(() => b.saida().includes(ESPERANDO))
    process.kill(b.filho.pid ?? 0, 'SIGKILL')
    mandarSoltar()
    expect(await a.terminou).toBe(0)
    const c = corrida('c', 0)
    expect(await c.terminou).toBe(0)
    expect(linhas()).toContain('c entrou')
    expect(linhas()).not.toContain('b entrou')
  }, 30_000)

  it('o Ctrl-C em quem espera tira o `flock` dele da fila, com a primeira ainda segurando', async () => {
    const a = corrida('a', 0, ['--ate-o-sinal'])
    await esperar(() => linhas().includes('a entrou'))
    const b = corrida('b', 30_000)
    await esperar(() => naFila() === 1)
    // O sinal vai ao grupo inteiro, como o do terminal.
    process.kill(-(b.filho.pid ?? 0), 'SIGINT')
    await b.terminou
    await esperar(() => naFila() === 0)
    expect(travaOcupada()).toBe(true)
    mandarSoltar()
    expect(await a.terminou).toBe(0)
    expect(linhas()).not.toContain('b entrou')
  }, 30_000)

  it('a mesma corrida que pede de novo passa, e o `soltar` do segundo pedido não solta a trava', async () => {
    const a = corrida('a', 0, ['--de-novo'])
    expect(await a.terminou).toBe(0)
    expect(linhas()).toEqual(['a entrou', 'a entrou-de-novo', 'a ainda-presa', 'a saiu', 'a soltou'])
  }, 30_000)

  it('a corrida aberta por dentro de quem tem a trava não espera por ela', async () => {
    const a = corrida('a', 0, ['--abre-outra'])
    expect(await a.terminou).toBe(0)
    expect(linhas()).toContain('a-filho entrou')
    expect(a.saida()).not.toContain(ESPERANDO)
  }, 30_000)

  it('o dono herdado que não segura esta trava (outro ambiente, ou já saiu) não vale: espera', async () => {
    iniciar('flock', [trava, 'sleep', '60'])
    await esperar(travaOcupada)
    const b = corrida('b', 0, [], { [VARIAVEL_DO_DONO_DA_TRAVA]: String(process.pid) })
    await esperar(() => b.saida().includes(ESPERANDO))
    expect(linhas()).not.toContain('b entrou')
  }, 30_000)

  it('o dono que morre antes da hora deixa a trava livre, e o `soltar` volta em vez de esperar para sempre', async () => {
    const a = corrida('a', 0, ['--mata-o-dono'])
    expect(await a.terminou).toBe(0)
    expect(linhas()).toEqual(['a entrou', 'a livre-sem-o-dono', 'a saiu', 'a soltou'])
  }, 30_000)

  it('a trava que não abre é erro com o caminho e o código do flock, e não uma espera', async () => {
    trava = join(pasta, 'pasta-que-nao-existe', 'ambiente.lock')
    const a = corrida('a', 0)
    expect(await a.terminou).toBe(1)
    expect(a.saida()).toContain(`Não foi possível tomar a trava do ambiente de teste em ${trava}: o flock saiu com 66.`)
    expect(a.saida()).not.toContain(ESPERANDO)
    expect(linhas()).toEqual([])
  }, 30_000)

  it('sem o flock na máquina a corrida segue sem trava e diz isso', async () => {
    const a = corrida('a', 0, [], { PATH: join(pasta, 'vazio') })
    expect(await a.terminou).toBe(0)
    expect(a.saida()).toContain('sem o flock')
    expect(linhas()).toContain('a entrou')
  }, 30_000)
})
