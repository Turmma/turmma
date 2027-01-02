// O teto da base fixa nos git hooks, contra um git de verdade (X9, RF12.1 a RF12.4). Os commits são sem papel: o `pre-commit` e o
// `pre-merge-commit` valem para todos.
import { execFileSync, spawnSync } from 'node:child_process'
import { chmodSync, cpSync, existsSync, mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, relative } from 'node:path'
import { afterAll, describe, expect, it } from 'vitest'

const PROCESSO = import.meta.dirname
const RAIZ = join(PROCESSO, '..', '..')
const GIT = execFileSync('which', ['git'], { encoding: 'utf8' }).trim()
const REGRA = '.claude/rules/10-escola.md'
const COM_PATHS = '.claude/rules/40-testes.md'

const temporarios: string[] = []
afterAll(() => {
  for (const pasta of temporarios) rmSync(pasta, { recursive: true, force: true })
})

const pastaTemporaria = (prefixo: string): string => {
  const pasta = mkdtempSync(join(tmpdir(), prefixo))
  temporarios.push(pasta)
  return pasta
}

/** Sem o `GIT_*` de quem roda o teste, sem a configuração global do git e sem papel. */
function ambiente(extra: NodeJS.ProcessEnv = {}): NodeJS.ProcessEnv {
  const herdado = Object.entries(process.env).filter(([nome]) => !nome.startsWith('GIT_') && nome !== 'CLAUDE_CODE_AGENT')
  return { ...Object.fromEntries(herdado), GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_NOSYSTEM: '1', GIT_TERMINAL_PROMPT: '0', ...extra }
}

const git = (cwd: string, ...argumentos: string[]): string => execFileSync(GIT, argumentos, { cwd, encoding: 'utf8', env: ambiente(), stdio: ['ignore', 'pipe', 'pipe'] }).trim()

const escrever = (raiz: string, arquivo: string, texto: string): void => {
  mkdirSync(join(raiz, arquivo, '..'), { recursive: true })
  writeFileSync(join(raiz, arquivo), texto)
}

const preparar = (raiz: string, arquivo: string, texto: string): void => {
  escrever(raiz, arquivo, texto)
  git(raiz, 'add', arquivo)
}

const bytes = (quantos: number): string => 'x'.repeat(quantos)

/** Um repositório com a `tools/processo/` desta árvore, os hooks que o `prepare` liga, um `CLAUDE.md` e uma regra curtos. */
function repositorio({ semClaude = false } = {}): string {
  const raiz = pastaTemporaria('base-fixa-')
  git(raiz, 'init', '-q', '-b', 'main')
  git(raiz, 'config', 'user.name', 'Teste')
  git(raiz, 'config', 'user.email', 'teste@exemplo.invalid')
  git(raiz, 'config', 'commit.gpgsign', 'false')
  cpSync(PROCESSO, join(raiz, 'tools/processo'), {
    recursive: true,
    filter: (origem) => !/(^|\/)(harness|__fixtures__)(\/|$)|\.test\.tsx?$/.test(relative(PROCESSO, origem)),
  })
  if (!semClaude) escrever(raiz, 'CLAUDE.md', bytes(100))
  escrever(raiz, REGRA, bytes(100))
  escrever(raiz, 'docs/nota.md', 'uma nota\n')
  git(raiz, 'add', '-A')
  git(raiz, 'commit', '-q', '-m', 'Estado inicial')
  const { scripts } = JSON.parse(readFileSync(join(RAIZ, 'package.json'), 'utf8')) as { scripts: Record<string, string> }
  execFileSync('sh', ['-c', scripts['prepare'] ?? 'false'], { cwd: raiz, env: ambiente() })
  return raiz
}

interface Saida {
  status: number | null
  stderr: string
  criou: boolean
}

function rodar(raiz: string, argumentos: string[], extra: NodeJS.ProcessEnv = {}): Saida {
  const antes = git(raiz, 'rev-parse', 'HEAD')
  const resultado = spawnSync(GIT, argumentos, { cwd: raiz, encoding: 'utf8', env: ambiente(extra) })
  return { status: resultado.status, stderr: resultado.stderr, criou: git(raiz, 'rev-parse', 'HEAD') !== antes }
}

const commitar = (raiz: string, extra: NodeJS.ProcessEnv = {}): Saida => rodar(raiz, ['commit', '-q', '-m', 'Ajusta um documento'], extra)

/** Um `PATH` com o git e, se pedido, um `node` que só anota que foi chamado. */
function caminho({ comNodeFalso }: { comNodeFalso: boolean }): { path: string; chamado: () => boolean } {
  const pasta = pastaTemporaria('caminho-')
  const marcaDoNode = join(pasta, 'node-chamado')
  symlinkSync(GIT, join(pasta, 'git'))
  if (comNodeFalso) {
    writeFileSync(join(pasta, 'node'), `#!/bin/sh\n: > '${marcaDoNode}'\n`)
    chmodSync(join(pasta, 'node'), 0o755)
  }
  return { path: pasta, chamado: () => existsSync(marcaDoNode) }
}

describe('RF12.1: o commit de documento acima do teto é recusado, sem papel', () => {
  it('um byte acima: recusado, com os bytes', () => {
    const raiz = repositorio()
    preparar(raiz, 'CLAUDE.md', bytes(39_901))
    const saida = commitar(raiz)
    expect(saida.criou).toBe(false)
    expect(saida.stderr).toContain('Base fixa em 40.001 B, 1 acima do teto de 40.000 B.')
  })

  it('no limite exato: passa, com o aviso', () => {
    const raiz = repositorio()
    preparar(raiz, 'CLAUDE.md', bytes(39_900))
    const saida = commitar(raiz)
    expect(saida.criou).toBe(true)
    expect(saida.stderr).toContain('a 0 B do teto')
  })
})

describe('RF12.2: vale o índice, e não o disco', () => {
  it('acima no índice e curto no disco: recusado', () => {
    const raiz = repositorio()
    preparar(raiz, 'CLAUDE.md', bytes(45_000))
    escrever(raiz, 'CLAUDE.md', bytes(100))
    expect(commitar(raiz).criou).toBe(false)
  })

  it('curto no índice e acima no disco: passa', () => {
    const raiz = repositorio()
    preparar(raiz, 'CLAUDE.md', bytes(200))
    escrever(raiz, 'CLAUDE.md', bytes(45_000))
    const saida = commitar(raiz)
    expect(saida.stderr).toBe('')
    expect(saida.criou).toBe(true)
  })
})

describe('RF12.3: o merge limpo em que cada lado cabe e a soma não', () => {
  it.each([
    ['o CLAUDE.md chega, a regra é daqui', 'CLAUDE.md', REGRA],
    ['a regra chega, o CLAUDE.md é daqui', REGRA, 'CLAUDE.md'],
  ])('%s: o pre-merge-commit recusa', (_nome, deLa, daqui) => {
    const raiz = repositorio()
    git(raiz, 'checkout', '-q', '-b', 'outra')
    preparar(raiz, deLa, bytes(25_000))
    expect(commitar(raiz).criou).toBe(true)
    git(raiz, 'checkout', '-q', 'main')
    preparar(raiz, daqui, bytes(20_000))
    expect(commitar(raiz).criou).toBe(true)
    const merge = rodar(raiz, ['merge', '--no-edit', 'outra'])
    expect(merge.criou).toBe(false)
    expect(merge.status).not.toBe(0)
    expect(merge.stderr).toContain('Base fixa em 45.000 B, 5.000 acima do teto')
  })
})

describe('RF12.4: o que chama o node e o que ele lê', () => {
  it('o commit que só altera uma regra e passa do teto é recusado', () => {
    const raiz = repositorio()
    preparar(raiz, REGRA, bytes(40_000))
    const saida = commitar(raiz)
    expect(saida.criou).toBe(false)
    expect(saida.stderr).toContain('acima do teto')
  })

  it('a regra com paths:, o arquivo sem número e o de subpasta não contam', () => {
    const raiz = repositorio()
    preparar(raiz, COM_PATHS, `---\npaths:\n  - "apps/**"\n---\n\n${bytes(45_000)}`)
    preparar(raiz, '.claude/rules/notas.md', bytes(45_000))
    preparar(raiz, '.claude/rules/sub/90-solta.md', bytes(45_000))
    const saida = commitar(raiz)
    expect(saida.stderr).toBe('')
    expect(saida.criou).toBe(true)
  })

  it('sem CLAUDE.md no índice, as regras são a base', () => {
    const raiz = repositorio({ semClaude: true })
    preparar(raiz, REGRA, bytes(200))
    const saida = commitar(raiz)
    expect(saida.stderr).toBe('')
    expect(saida.criou).toBe(true)
  })

  it('o commit que não toca os dois caminhos não chama o node; o que toca, chama', () => {
    const raiz = repositorio()
    const falso = caminho({ comNodeFalso: true })
    preparar(raiz, 'docs/nota.md', 'outra nota\n')
    expect(commitar(raiz, { PATH: falso.path }).criou).toBe(true)
    expect(falso.chamado()).toBe(false)
    preparar(raiz, 'CLAUDE.md', bytes(200))
    expect(commitar(raiz, { PATH: falso.path }).criou).toBe(true)
    expect(falso.chamado()).toBe(true)
  })

  it('o merge que não toca os dois caminhos não chama o node', () => {
    const raiz = repositorio()
    git(raiz, 'checkout', '-q', '-b', 'outra')
    preparar(raiz, 'docs/outra.md', 'de lá\n')
    git(raiz, 'commit', '-q', '-m', 'Outra linha')
    git(raiz, 'checkout', '-q', 'main')
    preparar(raiz, 'docs/nota.md', 'daqui\n')
    git(raiz, 'commit', '-q', '-m', 'Esta linha')
    const falso = caminho({ comNodeFalso: true })
    expect(rodar(raiz, ['merge', '--no-edit', 'outra'], { PATH: falso.path }).criou).toBe(true)
    expect(falso.chamado()).toBe(false)
  })

  it('sem node, o commit que toca o CLAUDE.md é recusado: o hook fecha na falha', () => {
    const raiz = repositorio()
    preparar(raiz, 'CLAUDE.md', bytes(200))
    const saida = commitar(raiz, { PATH: caminho({ comNodeFalso: false }).path })
    expect(saida.criou).toBe(false)
    expect(saida.stderr).toMatch(/node/)
  })
})
