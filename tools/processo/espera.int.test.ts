// A espera por linha pela linha de comando (X9, tarefa 3.0): o que o Orquestrador e o andar de correção rodam, em processos
// separados, com as corridas em ordem forçada (`cenarios.md`, parte C), o aviso do encontro, o quadro lido dos dois andares
// e o `conferir` sobre merge de verdade.
import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import {
  andarDeCorrecao,
  andares,
  andaresComOrigem,
  type Andares,
  documento,
  entregarDeB,
  limparAndares,
  pastas,
  rodar,
  segundaSpec,
  TASKS,
  travaDaMaquinaNaMao,
} from './andares-de-teste.ts'
import { lerQuadro, partida, type Resultado } from './linhas.ts'
import { comAMaquina, dono, type Registro } from './maquina.ts'

async function passa(comando: Promise<Resultado>): Promise<void> {
  const resultado = await comando
  expect(resultado.codigo, resultado.texto).toBe(0)
}

const linhaDe = (raiz: string, numero: number) => lerQuadro(raiz)?.linhas.find((linha) => linha.numero === numero)
const filaDe = async (raiz: string) => ((await comAMaquina(raiz, {}, ({ registro }) => registro)) as Registro).espera.map((item) => item.slug)

/** Roda o comando das linhas até o fim, e exige o código. */
async function roda(raiz: string, argumentos: string[], codigo = 0, ambiente: Record<string, string> = {}) {
  const saida = await rodar(raiz, argumentos, ambiente).terminou
  expect(saida.codigo, saida.texto).toBe(codigo)
  return saida.texto
}

/** As três linhas com correções de `exemplo`. */
async function cheia(a: Andares) {
  for (const [numero, slug] of [
    [1, 'um'],
    [2, 'dois'],
    [3, 'tres'],
  ] as const) {
    await passa(partida(a.spec, numero, `correcao:${slug}`))
  }
}

async function emOrdem(raiz: string, comandos: (() => ReturnType<typeof rodar>)[]) {
  const trava = await travaDaMaquinaNaMao(raiz)
  const rodando = []
  for (const comando of comandos) {
    const execucao = comando()
    await trava.entrou(execucao)
    rodando.push(execucao)
  }
  await trava.soltar()
  return Promise.all(rodando.map((execucao) => execucao.terminou))
}

describe('a espera, pela linha de comando', () => {
  afterEach(limparAndares)

  it('o andar da correção removido não segura a linha de ninguém (RF6.15)', async () => {
    const a = await andares([1, 2, 3])
    await cheia(a)
    const v = andarDeCorrecao(a, 'v')
    await roda(a.spec, ['avulsa', '1', v], 1)
    await roda(a.spec, ['abandonar', '1'])
    expect(await roda(a.spec, ['partida', '1', '2'], 1)).toContain('a correção v espera linha desde')
    a.git(a.spec, 'worktree', 'remove', '--force', v)
    await roda(a.spec, ['partida', '1', '2'])
  })

  it('a correção da validação, com a spec toda concluída, espera e leva a próxima linha, e não a tarefa de `b` (RF6.16)', async () => {
    const a = await andares([1, 2, 3])
    const b = await segundaSpec(a, [1, 2, 3])
    a.escrever(a.spec, 'tasks/prd-exemplo/tasks.md', TASKS.replaceAll('- [ ]', '- [x]'))
    a.git(a.spec, 'commit', '-q', '-am', 'Conclui tudo')
    await passa(partida(b.raiz, 1, '2'))
    await passa(partida(b.raiz, 2, '3'))
    await passa(partida(b.raiz, 3, 'correcao:y'))
    expect(await roda(a.spec, ['partida', '1', 'correcao:x'], 1)).toContain('Sem linha livre: a correção x está na espera, em 1º lugar. Ela recebe a primeira que terminar.')
    await roda(b.raiz, ['abandonar', '1'])
    expect(await roda(b.raiz, ['partida', '1', '2'], 1)).toContain('a correção x espera linha desde')
    await roda(a.spec, ['partida', '1', 'correcao:x'])
    expect(linhaDe(a.spec, 1)?.correcao).toBe('x')
    expect(await filaDe(a.spec)).toEqual([])
  })

  it('`avulsa --soltar` e `tempo` rodam pela linha de comando', async () => {
    const a = await andares([])
    await roda(a.spec, ['avulsa', '2', andarDeCorrecao(a, 'v')])
    expect(await roda(a.spec, ['avulsa', '--soltar', 'v'])).toContain('Linha 2 solta: a correção avulsa v deixou de ser dela.')
    expect(await roda(a.spec, ['tempo', 'avulsa', '--descontar', '2027-01-01T00:00..2027-01-01T01:00'])).toContain('Tempo das linhas de avulsa, de ')
  })

  it.each(['avulsa', 'da spec'])('o encontro de `b` cita a correção %s em espera e o Orquestrador dela (RF6.22)', async (qual) => {
    const a = await andaresComOrigem([1, 2, 3])
    const b = await segundaSpec(a, [3])
    await passa(dono(a.spec, 'exemplo', 'Orquestrador A', { terminalId: 't-a' }))
    await passa(dono(a.spec, 'b', 'Orquestrador B', { terminalId: 't-b' }))
    // `b` parte primeiro, com duas linhas além da que leva: as prontas da atual ainda cabem.
    await passa(partida(b.raiz, 3, '2'))
    await passa(partida(a.spec, 1, '2'))
    await passa(partida(a.spec, 2, 'correcao:um'))
    if (qual === 'avulsa') await roda(a.spec, ['avulsa', '1', andarDeCorrecao(a, 'v')], 1, { MAESTRI_TERMINAL_ID: 't-a' })
    else await roda(a.spec, ['partida', '1', 'correcao:v'], 1)
    entregarDeB(a, b.checkouts.get(3) ?? '', 2)
    const texto = await roda(b.raiz, ['encontro', '3'])
    expect(texto).toContain('\nAvise o Orquestrador A: a correção v espera linha, e a que se soltou é dela.')
    // A única linha livre é da espera: a tarefa pronta da atual não se anuncia.
    expect(texto).not.toContain('tem tarefa pronta')
  })

  it('com a trava da máquina presa, o encontro avança a spec, solta a linha e avisa o registro perdido (RF6.23)', async () => {
    const a = await andaresComOrigem([1])
    await passa(partida(a.spec, 1, '2'))
    a.entregar(1, 2, { 'apps/web/a.ts': 'a\n' })
    const trava = await travaDaMaquinaNaMao(a.spec)
    const texto = await roda(a.spec, ['encontro', '1'], 0, { EDUCA_MAQUINA_PRAZO_DA_TRAVA_MS: '300' })
    await trava.soltar()
    expect(texto).toContain('O registro de tempo deste encontro se perdeu. Não deu para ver se a outra spec tem tarefa pronta. RECUSADO: outro comando está com a máquina.')
    expect(linhaDe(a.spec, 1)?.tarefa).toBeNull()
    expect(a.git(a.spec, 'log', '-1', '--format=%s', 'spec/exemplo')).toContain('(tarefa 2.0)')
  })

  it('o quadro lido dos dois andares mostra as mesmas linhas com o dono, e marca o arquivo que a atual já mudou (RF8.1)', async () => {
    const a = await andaresComOrigem([1, 2])
    a.git(a.spec, 'branch', 'develop')
    const b = await segundaSpec(a, [3])
    a.escrever(b.raiz, 'tasks/prd-b/2_task.md', documento(2, 'apps/web/a.ts'))
    a.git(b.raiz, 'commit', '-q', '-am', 'Toca o arquivo de exemplo')
    await passa(partida(a.spec, 1, '2'))
    a.entregar(1, 2, { 'apps/web/a.ts': 'a\n' })
    await roda(a.spec, ['encontro', '1'])
    await passa(partida(b.raiz, 3, '3'))
    const marca = 'b mexe em arquivo que exemplo já mudou: 2.0 (apps/web/a.ts).'
    const daAtual = await roda(a.spec, [])
    const daSeguinte = await roda(b.raiz, [])
    expect(daAtual).toContain(`  linha 1: ociosa — ${a.checkouts.get(1) ?? ''}\n`)
    expect(daAtual).toContain('  linha 3: com a tarefa 3.0 de b\n')
    expect(daSeguinte).toContain('  linha 1: livre, não aberta aqui\n')
    expect(daSeguinte).toMatch(/\n {2}linha 3: tarefa 3\.0 desde \d\d:\d\d — /)
    expect(daAtual).toContain(marca)
    expect(daSeguinte).toContain(marca)
    // O que a `develop` já tem não é mudança da atual.
    a.git(a.spec, 'branch', '-f', 'develop', 'spec/exemplo')
    expect(await roda(a.spec, [])).not.toContain('mexe em arquivo')
  })
})

describe('as corridas pela última linha', () => {
  afterEach(limparAndares)

  it.each(['a avulsa primeiro', 'a tarefa primeiro'])('C2. a avulsa e a tarefa de `b` pela última linha: uma recebe (%s)', async (ordem) => {
    const a = await andares([1, 2])
    await passa(partida(a.spec, 1, '2'))
    await passa(partida(a.spec, 2, '3'))
    const b = await segundaSpec(a, [3])
    const v = andarDeCorrecao(a, 'v')
    const comandos = [() => rodar(a.spec, ['avulsa', '3', v]), () => rodar(b.raiz, ['partida', '3', '2'])]
    const [primeira, segunda] = await emOrdem(a.spec, ordem === 'a avulsa primeiro' ? comandos : [...comandos].reverse())
    expect([primeira?.codigo, segunda?.codigo]).toEqual([0, 1])
    const venceuAAvulsa = ordem === 'a avulsa primeiro'
    expect(segunda?.texto).toContain(venceuAAvulsa ? 'a linha 3 está com a correção avulsa v' : 'a correção v está na espera, em 1º lugar')
    expect(linhaDe(b.raiz, 3)?.tarefa).toBe(venceuAAvulsa ? null : 2)
    expect(await filaDe(a.spec)).toEqual(venceuAAvulsa ? [] : ['v'])
  })

  it.each(['desistir primeiro', 'a partida primeiro'])('C4. o `--desistir` de uma avulsa e a correção que sai da espera: as duas saem (%s)', async (ordem) => {
    const a = await andares([1, 2, 3])
    await cheia(a)
    await roda(a.spec, ['avulsa', '1', andarDeCorrecao(a, 'v')], 1)
    await roda(a.spec, ['partida', '1', 'correcao:x'], 1)
    await roda(a.spec, ['abandonar', '1'])
    await roda(a.spec, ['abandonar', '2'])
    const comandos = [() => rodar(a.spec, ['avulsa', '--desistir', 'v']), () => rodar(a.spec, ['partida', '1', 'correcao:x'])]
    const saidas = await emOrdem(a.spec, ordem === 'desistir primeiro' ? comandos : [...comandos].reverse())
    expect(saidas.map((saida) => saida.codigo), saidas.map((saida) => saida.texto).join('\n')).toEqual([0, 0])
    expect(await filaDe(a.spec)).toEqual([])
    expect(linhaDe(a.spec, 1)?.correcao).toBe('x')
  })
})

describe('o `conferir` sobre um merge que trouxe código da develop (RF10.17)', () => {
  afterEach(limparAndares)

  const REVISOES = '\n\nRevisões: test-engineer APROVADO (1ª rodada), revisor-geral APROVADO (1ª rodada)'

  /** Um andar com a `develop` no GitHub, numa branch de spec ou de correção. */
  function andarNa(branch: string) {
    const base = mkdtempSync(join(tmpdir(), 'conferir-develop-'))
    pastas.push(base)
    const [origem, andar] = [join(base, 'origem.git'), join(base, 'andar')]
    const git = (...args: string[]) => execFileSync('git', args, { cwd: andar, encoding: 'utf8', stdio: 'pipe' }).trim()
    execFileSync('git', ['init', '-q', '--bare', '-b', 'develop', origem])
    execFileSync('git', ['clone', '-q', origem, andar], { stdio: 'pipe' })
    git('config', 'user.name', 'teste')
    git('config', 'user.email', 'teste@exemplo.invalid')
    git('commit', '-q', '--allow-empty', '-m', 'base')
    git('push', '-q', 'origin', 'HEAD:develop')
    git('checkout', '-q', '-b', branch)
    const commit = (arquivo: string, titulo: string, corpo = REVISOES) => {
      mkdirSync(join(andar, 'apps'), { recursive: true })
      writeFileSync(join(andar, 'apps', arquivo), `${titulo}\n`)
      git('add', '-A')
      git('commit', '-q', '-m', `${titulo}${corpo}`)
    }
    /** A `develop` anda com código sem marca nenhuma de tarefa, como o squash de outra spec. */
    const andarADevelop = (arquivo: string) => {
      git('checkout', '-q', '-b', 'nova', 'origin/develop')
      commit(arquivo, 'Outra spec inteira', '')
      git('push', '-q', 'origin', 'HEAD:develop')
      git('checkout', '-q', branch)
      // A `develop` local acompanha a do GitHub, como no checkout de verdade: o `conferir` compara com ela.
      git('branch', '-f', 'develop', 'origin/develop')
    }
    return { andar, git, commit, andarADevelop, enviar: () => git('push', '-q', '-u', 'origin', 'HEAD') }
  }

  const BRANCHES = ['spec/exemplo', 'correcao/2026-10-18-conserto']

  it.each(BRANCHES)('na %s, o merge limpo passa', async (branch) => {
    const r = andarNa(branch)
    r.commit('conserto.ts', 'Corrige (correção 2026-10-18-conserto)')
    r.andarADevelop('outra.ts')
    r.git('merge', '--no-edit', 'origin/develop')
    r.enviar()
    expect(await roda(r.andar, ['conferir'])).toContain(`Conferido em ${branch}`)
  })

  it.each(BRANCHES)('na %s, o conflito resolvido à mão, sem marca, é recusado', async (branch) => {
    const r = andarNa(branch)
    r.commit('a.ts', 'Corrige (correção 2026-10-18-conserto)')
    r.andarADevelop('a.ts')
    expect(() => r.git('merge', '--no-edit', 'origin/develop')).toThrow()
    writeFileSync(join(r.andar, 'apps', 'a.ts'), 'resolvido\n')
    r.git('add', '-A')
    r.git('commit', '-q', '-m', 'Junta a develop')
    r.enviar()
    expect(await roda(r.andar, ['conferir'], 1)).toContain('no título: "Junta a develop"')
  })
})
