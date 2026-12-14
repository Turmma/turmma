// A trava dos documentos do processo (`comTrava`) não derruba quem espera porque a máquina está carregada, e não é tomada de quem ainda a usa
// (correção `2026-12-13-revisoes-simultaneas-sob-carga`). Quem desiste dela, ou a perde, fica sem a rodada: o `registrar` engole o erro.
//
// Aqui o relógio é o do teste (`Date.now`), e a corrida de cada caso acontece num ponto marcado, sem depender da carga da máquina. O dono
// vivo é como o de produção: o pid gravado na trava, e a data dela parada (o hook é síncrono e não a renova enquanto trabalha).
import { execFileSync, spawnSync } from 'node:child_process'
import type * as Fs from 'node:fs'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, utimesSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, afterEach, describe, expect, it, vi } from 'vitest'
import { comTrava } from './caducidade.ts'

// Só o `statSync` é trocado, para o caso da trava solta no instante de conferir: ele a remove entre o `mkdirSync` recusado e a leitura.
vi.mock('node:fs', async (original) => {
  const fs = await original<typeof Fs>()
  return { ...fs, statSync: vi.fn(fs.statSync) }
})

const pasta = mkdtempSync(join(tmpdir(), 'trava-'))
afterAll(() => rmSync(pasta, { recursive: true, force: true }))
afterEach(() => vi.restoreAllMocks())

let sequencia = 0

/** Um documento com a trava já tomada: com o `dono` gravado nela, ou sem ele (o hook que caiu entre criar a trava e gravá-lo). */
function tomada(dono?: string): { alvo: string; trava: string } {
  const alvo = join(pasta, `documento-${String(sequencia++)}.md`)
  const trava = `${alvo}.trava`
  mkdirSync(trava)
  if (dono !== undefined) writeFileSync(join(trava, 'dono'), dono)
  return { alvo, trava }
}

const VIVO = String(process.pid)
/** O pid de um processo que já saiu. */
const morto = (): string => String(spawnSync('node', ['-e', '']).pid)

/** O relógio anda `passo` a cada leitura, e `aCada` recebe os milissegundos passados. */
function relogio(passo: number, aCada: (passados: number) => void = () => undefined): { passados: () => number } {
  const inicio = new Date().getTime()
  let agora = inicio
  vi.spyOn(Date, 'now').mockImplementation(() => {
    agora += passo
    aCada(agora - inicio)
    return agora
  })
  return { passados: () => agora - inicio }
}

const soltar = (trava: string) => rmSync(trava, { recursive: true })

describe('quem tem a trava', () => {
  it('grava o próprio pid nela enquanto trabalha, e a solta no fim', () => {
    const alvo = join(pasta, `documento-${String(sequencia++)}.md`)

    expect(comTrava(alvo, () => readFileSync(join(`${alvo}.trava`, 'dono'), 'utf8'))).toBe(VIVO)
    expect(existsSync(`${alvo}.trava`)).toBe(false)
  })

  it('a solta também quando a ação lança', () => {
    const alvo = join(pasta, `documento-${String(sequencia++)}.md`)
    const falhar = () =>
      comTrava(alvo, () => {
        throw new Error('falha da ação')
      })

    expect(falhar).toThrow('falha da ação')
    expect(existsSync(`${alvo}.trava`)).toBe(false)
  })

  it('a trava que um hook morto deixar num documento não entra no commit', () => {
    const raiz = join(import.meta.dirname, '../..')
    const saida = execFileSync('git', ['check-ignore', 'tasks/prd-exemplo/9_task.md.trava/dono'], { cwd: raiz, encoding: 'utf8' })
    expect(saida.trim()).toBe('tasks/prd-exemplo/9_task.md.trava/dono')
  })
})

describe('quem espera a trava de um dono vivo', () => {
  it('espera mais de dez segundos e toma a trava quando ele solta', () => {
    const { alvo, trava } = tomada(VIVO)
    let solta = false
    relogio(1_000, (passados) => {
      if (solta || passados < 25_000) return
      solta = true
      soltar(trava)
    })

    expect(comTrava(alvo, () => 'feito')).toBe('feito')
    expect(solta).toBe(true)
  })

  it('não a toma quando ele passa dos 30 s sem tocar nela: desiste, com "trava presa"', () => {
    const { alvo } = tomada(VIVO)
    relogio(5_000)

    expect(() => comTrava(alvo, () => 'feito')).toThrow('trava presa em')
  })

  it('o processo de outro usuário, que o sinal não alcança, conta como vivo', () => {
    const { alvo } = tomada(VIVO)
    vi.spyOn(process, 'kill').mockImplementation(() => {
      throw Object.assign(new Error('kill EPERM'), { code: 'EPERM' })
    })
    relogio(5_000)

    expect(() => comTrava(alvo, () => 'feito')).toThrow('trava presa em')
  })
})

describe('quem espera a trava abandonada', () => {
  it('a do dono que morreu é retomada na hora', () => {
    const { alvo } = tomada(morto())
    const tempo = relogio(1_000)

    expect(comTrava(alvo, () => 'feito')).toBe('feito')
    expect(tempo.passados()).toBeLessThan(10_000)
  })

  it('a sem dono gravado é retomada quando passa dos 30 s, sem quem espera desistir antes', () => {
    const { alvo } = tomada()
    const tempo = relogio(1_000)

    expect(comTrava(alvo, () => 'feito')).toBe('feito')
    expect(tempo.passados()).toBeGreaterThan(30_000)
  })

  it('o dono ainda por escrever, com o arquivo vazio, vale como sem dono', () => {
    const { alvo } = tomada('')
    const tempo = relogio(1_000)

    expect(comTrava(alvo, () => 'feito')).toBe('feito')
    expect(tempo.passados()).toBeGreaterThan(30_000)
  })

  it('a de um pid vivo com mais de dez minutos é retomada: o número foi reaproveitado, e o hook não vive tanto', () => {
    const { alvo, trava } = tomada(VIVO)
    const antes = new Date(Date.now() - 11 * 60_000)
    utimesSync(trava, antes, antes)
    relogio(5_000)

    expect(comTrava(alvo, () => 'feito')).toBe('feito')
  })

  it('a trava solta no instante de conferir a idade é tomada, sem erro', async () => {
    const fs = await vi.importActual<typeof Fs>('node:fs')
    const { alvo, trava } = tomada()
    vi.mocked(statSync).mockImplementationOnce(((caminho: string, opcoes?: { throwIfNoEntry?: boolean }) => {
      fs.rmdirSync(trava)
      return fs.statSync(caminho, opcoes)
    }) as typeof statSync)

    expect(comTrava(alvo, () => 'feito')).toBe('feito')
  })

  it('a trava abandonada que outra espera removeu primeiro não derruba quem chega depois', () => {
    const { alvo, trava } = tomada()
    utimesSync(trava, new Date(0), new Date(0))
    let leituras = 0
    let removida = false
    relogio(1, () => {
      // A primeira leitura é a do começo da espera; a segunda é a conta da idade, e ali a outra espera já removeu.
      if (++leituras !== 2) return
      removida = true
      soltar(trava)
    })

    expect(comTrava(alvo, () => 'feito')).toBe('feito')
    expect(removida).toBe(true)
  })
})
