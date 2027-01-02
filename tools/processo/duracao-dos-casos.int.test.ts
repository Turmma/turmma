// O repórter da duração e a corrida do caso sozinho (X9, RF14), contra um Vitest de verdade: um repositório temporário com o
// `vitest.config.ts` deste, e os casos de uma fixture. É o que prova o que o Vitest entrega ao repórter (a linha, o prazo herdado e o do
// `vi.setConfig`, cada linha do `it.each`), que o relatório de teste escrito à mão (`tools/testes/duracao-dos-casos.test.ts`) só supõe.
import { spawnSync } from 'node:child_process'
import { existsSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import type { CasoMedido } from '../ci/duracao-do-e2e.ts'
import { raizRepositorio } from '../ci/executar.ts'
import { casosDoRelatorio, comandoDoCasoSozinho, PRAZO_PADRAO_DO_CASO_MS, VARIAVEL_DO_RELATORIO_DOS_CASOS } from '../testes/duracao-dos-casos.ts'

const FIXTURE = `import { describe, it } from 'vitest'
it('do projeto', () => {})
it('com prazo próprio', () => {}, 30_000)
describe('grupo', { timeout: 40_000 }, () => {
  it('herdado', () => {})
})
it.each([
  'a',
  'b',
])('linha %s', () => {})
it.skip('pulado', () => {})
`
const FIXTURE_DO_SET_CONFIG = `import { describe, it, vi } from 'vitest'
vi.setConfig({ testTimeout: 30_000 })
it('do arquivo', () => {})
describe('grupo', () => {
  it('do arquivo, no grupo', () => {})
})
`

describe('o repórter da duração dos casos, num Vitest de verdade', () => {
  let raiz = ''
  let relatorio = ''
  beforeAll(() => {
    raiz = mkdtempSync(join(tmpdir(), 'duracao-vitest-'))
    relatorio = join(raiz, '.processo/casos.json')
    symlinkSync(join(raizRepositorio, 'node_modules'), join(raiz, 'node_modules'))
    writeFileSync(join(raiz, 'package.json'), '{ "type": "module" }\n')
    writeFileSync(join(raiz, 'vitest.config.ts'), `export { default } from ${JSON.stringify(join(raizRepositorio, 'vitest.config.ts'))}\n`)
    writeFileSync(join(raiz, 'a.test.ts'), FIXTURE)
    writeFileSync(join(raiz, 'b.test.ts'), FIXTURE_DO_SET_CONFIG)
  })
  afterAll(() => rmSync(raiz, { recursive: true, force: true }))

  function rodar(comando: string, arquivoDoRelatorio: string | undefined) {
    return spawnSync(comando, { cwd: raiz, shell: '/bin/sh', encoding: 'utf8', timeout: 45_000, env: { ...process.env, [VARIAVEL_DO_RELATORIO_DOS_CASOS]: arquivoDoRelatorio } })
  }

  const resumo = (casos: readonly CasoMedido[]) => casos.map(({ arquivo, linha, titulo, projeto, prazoMs }) => ({ arquivo, linha, titulo, projeto, prazoMs }))
  const caso = (linha: number, titulo: string, prazoMs: number, arquivo = 'a.test.ts') => ({ arquivo, linha, titulo, projeto: 'unidade', prazoMs })

  it('grava arquivo, linha, título, projeto, tempo e prazo de cada caso, com cada linha do it.each; o pulado fica de fora', () => {
    const saida = rodar('npx vitest run --project unidade a.test.ts', relatorio)
    expect(saida.status).toBe(0)
    const casos = casosDoRelatorio(relatorio) ?? []
    expect(resumo(casos)).toEqual([
      caso(2, 'do projeto', PRAZO_PADRAO_DO_CASO_MS.unidade),
      caso(3, 'com prazo próprio', 30_000),
      caso(5, 'grupo > herdado', 40_000),
      caso(10, 'linha a', PRAZO_PADRAO_DO_CASO_MS.unidade),
      caso(10, 'linha b', PRAZO_PADRAO_DO_CASO_MS.unidade),
    ])
    for (const medido of casos) expect(medido.duracaoMs).toBeGreaterThan(0)
    // Os repórteres de sempre continuam na saída, ao lado do da duração.
    expect(`${saida.stdout}${saida.stderr}`).toContain('Test Files')
  })

  it('o prazo do vi.setConfig do arquivo chega ao relatório, no caso solto e no do describe', () => {
    const doSetConfig = join(raiz, '.processo/set-config.json')
    expect(rodar('npx vitest run --project unidade b.test.ts', doSetConfig).status).toBe(0)
    expect(resumo(casosDoRelatorio(doSetConfig) ?? [])).toEqual([caso(3, 'do arquivo', 30_000, 'b.test.ts'), caso(5, 'grupo > do arquivo, no grupo', 30_000, 'b.test.ts')])
  })

  it('o comando do caso sozinho mede só os casos da linha', () => {
    const sozinho = join(raiz, '.processo/sozinho.json')
    expect(rodar(comandoDoCasoSozinho('unidade', 'a.test.ts', 10), sozinho).status).toBe(0)
    expect((casosDoRelatorio(sozinho) ?? []).map((medido) => medido.titulo)).toEqual(['linha a', 'linha b'])
  })

  it('sem a variável, nenhum relatório', () => {
    rmSync(join(raiz, '.processo'), { recursive: true, force: true })
    expect(rodar('npx vitest run --project unidade', undefined).status).toBe(0)
    expect(existsSync(join(raiz, '.processo'))).toBe(false)
  })
})
