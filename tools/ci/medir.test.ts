// O `npm run ci:medir`, primeiro job da esteira (X9, RF13 e RF14): as fatias do e2e pelo número de casos e o prazo do
// `verificar` pelo número de commits. O script roda como processo, com `npx` e `git` de imitação; a contagem de commits roda
// contra um git de verdade, num repositório temporário.
import { execFileSync, spawnSync } from 'node:child_process'
import { chmodSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { delimiter, join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { afterAll, describe, expect, it, vi } from 'vitest'
import { raizRepositorio } from './executar.ts'
import { commitsDoHistorico, fatiasDoE2e, minutosDoVerificar } from './medir.ts'
import { FRACAO_DE_FOLGA_DO_E2E, minutosEstimadosDoE2e, tetoDoE2e } from './prazo-do-e2e.ts'

const temporarios: string[] = []
afterAll(() => {
  for (const pasta of temporarios) rmSync(pasta, { recursive: true, force: true })
})

function pastaTemporaria(): string {
  const pasta = mkdtempSync(join(tmpdir(), 'educa-medir-'))
  temporarios.push(pasta)
  return pasta
}

const ate = (total: number): number[] => Array.from({ length: total }, (_, posicao) => posicao + 1)

describe('RF13.1: as fatias do e2e saem do número de casos', () => {
  it('2.660 casos dão 14 fatias e 2.661 dão 15, numeradas de 1 ao total', () => {
    expect(fatiasDoE2e(2660)).toEqual(ate(14))
    expect(fatiasDoE2e(2661)).toEqual(ate(15))
    expect(fatiasDoE2e(1)).toEqual([1])
  })

  it('suíte sem caso, ou contagem que não é um inteiro, reprova em vez de dar uma matriz vazia', () => {
    for (const casos of [0, -1, 190.5, Number.NaN]) expect(() => fatiasDoE2e(casos), String(casos)).toThrow('não há o que repartir')
  })

  it('em nenhuma conta uma fatia passa de 197 casos, que é o que cabe em 60% do teto do job', () => {
    const limite = tetoDoE2e() * FRACAO_DE_FOLGA_DO_E2E
    expect(minutosEstimadosDoE2e(197)).toBeLessThanOrEqual(limite)
    expect(minutosEstimadosDoE2e(198)).toBeGreaterThan(limite)
    // O Playwright reparte por contagem: a maior fatia leva o total dividido pelo número delas, para cima.
    const maiores = ate(6000).map((casos) => Math.ceil(casos / fatiasDoE2e(casos).length))
    expect(Math.max(...maiores)).toBeLessThanOrEqual(197)
  })
})

/** Sem o `GIT_*` de quem roda o teste e sem a configuração global do git. */
const ambienteDoGit = (): NodeJS.ProcessEnv => ({
  ...Object.fromEntries(Object.entries(process.env).filter(([nome]) => !nome.startsWith('GIT_'))),
  GIT_CONFIG_GLOBAL: '/dev/null',
  GIT_CONFIG_NOSYSTEM: '1',
})

/** O `commitsDoHistorico` herda o ambiente de quem roda: o `GIT_DIR` de um git hook o faria contar outro repositório. */
function commitsContados(raiz: string): number {
  for (const nome of Object.keys(process.env).filter((variavel) => variavel.startsWith('GIT_'))) vi.stubEnv(nome, undefined)
  try {
    return commitsDoHistorico(raiz)
  } finally {
    vi.unstubAllEnvs()
  }
}

/** Dois commits na `develop` e mais um numa branch que o `HEAD` não alcança. */
function repositorio(): string {
  const raiz = pastaTemporaria()
  const git = (...argumentos: string[]): void => {
    execFileSync('git', argumentos, { cwd: raiz, stdio: 'pipe', env: ambienteDoGit() })
  }
  const commit = (arquivo: string): void => {
    writeFileSync(join(raiz, arquivo), `${arquivo}\n`)
    git('add', '-A')
    git('commit', '-q', '-m', arquivo)
  }
  git('init', '-q', '-b', 'develop')
  git('config', 'user.name', 'teste')
  git('config', 'user.email', 'teste@exemplo.invalid')
  commit('um')
  commit('dois')
  git('checkout', '-q', '-b', 'spec/outra')
  commit('tres')
  git('checkout', '-q', 'develop')
  return raiz
}

describe('RF14.4: o prazo do verificar sai do número de commits', { timeout: 60_000 }, () => {
  it('2.623 commits dão 16 min e 4.000 dão 17; o minuto a mais entra no primeiro commit que passa de mil', () => {
    expect(minutosDoVerificar(2623)).toBe(16)
    expect(minutosDoVerificar(4000)).toBe(17)
    expect(minutosDoVerificar(3000)).toBe(16)
    expect(minutosDoVerificar(3001)).toBe(17)
  })

  it('conta os commits de todas as refs, como o gitleaks varre, e não só os do HEAD', () => {
    expect(commitsContados(repositorio())).toBe(3)
  })

  it('histórico raso reprova: a conta sairia pequena e o prazo, curto', () => {
    const raso = join(pastaTemporaria(), 'raso')
    execFileSync('git', ['clone', '-q', '--depth', '1', pathToFileURL(repositorio()).href, raso], { stdio: 'pipe', env: ambienteDoGit() })
    expect(() => commitsContados(raso)).toThrow('histórico raso')
  })
})

interface Medicao {
  codigo: number | null
  /** O que o script escreveu no log do job. */
  log: string
  erro: string
  /** O conteúdo do `GITHUB_OUTPUT`, ou `null` quando o script rodou sem ele. */
  saidas: string | null
  chamadas: string[]
}

/**
 * O script de verdade, com `npx` e `git` de imitação. O `GITHUB_OUTPUT` é sempre o daqui: a esteira define o dela em todo
 * passo, e herdá-lo escreveria no job que roda este teste.
 */
function medir(opcoes: { lista?: string; listaFalha?: boolean; raso?: string; commits?: number; semSaidaDoJob?: boolean } = {}): Medicao {
  const pasta = pastaTemporaria()
  const registro = join(pasta, 'chamadas.log')
  const saidaDoJob = join(pasta, 'github-output')
  writeFileSync(registro, '')
  writeFileSync(saidaDoJob, 'antes=1\n')
  const imitar = (comando: string, linhas: string[]): void => {
    writeFileSync(join(pasta, comando), ['#!/bin/sh', `echo "${comando} $*" >> "${registro}"`, ...linhas, ''].join('\n'))
    chmodSync(join(pasta, comando), 0o755)
  }
  imitar('npx', [`echo '${opcoes.lista ?? 'Total: 2661 tests in 3 files'}'`, opcoes.listaFalha === true ? 'exit 1' : 'exit 0'])
  imitar('git', ['case "$1" in', `rev-parse) echo ${opcoes.raso ?? 'false'} ;;`, `rev-list) echo ${String(opcoes.commits ?? 4000)} ;;`, 'esac'])
  const ambiente: NodeJS.ProcessEnv = { ...process.env, PATH: `${pasta}${delimiter}${process.env['PATH'] ?? ''}` }
  delete ambiente['GITHUB_OUTPUT']
  if (opcoes.semSaidaDoJob !== true) ambiente['GITHUB_OUTPUT'] = saidaDoJob
  const r = spawnSync(process.execPath, [join('tools/ci', 'medir.ts')], { cwd: raizRepositorio, encoding: 'utf8', env: ambiente })
  return {
    codigo: r.status,
    log: r.stdout,
    erro: r.stderr,
    saidas: opcoes.semSaidaDoJob === true ? null : readFileSync(saidaDoJob, 'utf8'),
    chamadas: readFileSync(registro, 'utf8').trim().split('\n').filter(Boolean),
  }
}

describe('o script que o job `medir` roda', { timeout: 60_000 }, () => {
  const LINHAS = `fatias=${JSON.stringify(ate(15))}\nminutos-do-verificar=17\n`

  it('pergunta os casos ao Playwright e os commits ao git, e acrescenta as duas saídas ao GITHUB_OUTPUT', () => {
    const r = medir()
    expect(r.codigo, r.erro).toBe(0)
    expect(r.saidas).toBe(`antes=1\n${LINHAS}`)
    expect(r.log).toBe(LINHAS)
    expect(r.chamadas).toEqual(['npx playwright test --list', 'git rev-parse --is-shallow-repository', 'git rev-list --all --count'])
  })

  it('fora da esteira, sem GITHUB_OUTPUT, só escreve no log', () => {
    const r = medir({ semSaidaDoJob: true })
    expect(r.codigo, r.erro).toBe(0)
    expect(r.log).toBe(LINHAS)
  })

  it.each([
    ['a lista sem o total', { lista: 'Listing tests:' }, 'não disse o total'],
    ['a lista com zero casos', { lista: 'Total: 0 tests in 0 files' }, 'não há o que repartir'],
    ['o Playwright que falha, mesmo tendo escrito um total', { listaFalha: true }, 'Command failed'],
    ['o histórico raso', { raso: 'true' }, 'histórico raso'],
  ])('reprova com %s, sem escrever saída nenhuma', (_nome, opcoes, mensagem) => {
    const r = medir(opcoes)
    expect(r.codigo).not.toBe(0)
    expect(r.erro).toContain(mensagem)
    expect(r.saidas).toBe('antes=1\n')
  })
})

describe('o runbook manda ao comando que faz a conta', () => {
  const runbook = readFileSync(join(raizRepositorio, 'docs/runbook.md'), 'utf8')
  const secao = /^## Esteira vermelha no e2e\n([\s\S]*?)(?=^## )/m.exec(runbook)?.[1] ?? ''

  it('a seção do e2e cita o ci:medir, o script existe, e a lista de onde mudar à mão saiu', () => {
    expect(secao).toContain('tools/ci/medir.ts')
    expect(secao).toContain('npm run ci:medir')
    const scripts = (JSON.parse(readFileSync(join(raizRepositorio, 'package.json'), 'utf8')) as { scripts: Record<string, string> }).scripts
    expect(scripts['ci:medir']).toBe('node tools/ci/medir.ts')
    expect(existsSync(join(raizRepositorio, 'tools/ci/medir.ts'))).toBe(true)
    expect(secao).not.toContain('FATIAS_DO_E2E')
    expect(secao).not.toContain('matrix.fatia')
  })

  it('a seção do verificar e a linha dos scripts da esteira no README dizem que os números são calculados, e não fixos', () => {
    const doVerificar = /^## Esteira vermelha no `verificar` ou na unidade\n([\s\S]*?)(?=^## )/m.exec(runbook)?.[1] ?? ''
    expect(doVerificar).toContain('tools/ci/medir.ts')
    expect(doVerificar).toContain('Com o `medir` vermelho, o `verificar` e o e2e aparecem pulados')
    const readme = readFileSync(join(raizRepositorio, 'README.md'), 'utf8')
    const linhaDosCi = readme.split('\n').find((linha) => linha.startsWith('| `npm run ci:verificar`')) ?? ''
    expect(linhaDosCi).toContain('npm run ci:medir')
    expect(linhaDosCi).not.toContain('/14')
  })
})
