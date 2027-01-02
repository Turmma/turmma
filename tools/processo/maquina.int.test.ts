// A máquina entre processos (X9, tarefa 1.0): as corridas, o processo que morre com a trava na mão, a máquina que reinicia e o
// status do térreo. Cada comando é outro processo, como o Orquestrador o roda; o `maestri` é de mentira, no `PATH`.
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { aguardar, aguardarArquivo, andares, CLI_DA_MAQUINA, limparAndares, preso, rodar, segundaSpec, travaDaMaquinaNaMao, type Andares } from './andares-de-teste.ts'
import { lerQuadro } from './linhas.ts'
import { caminhoDoRegistro, type Registro } from './maquina.ts'

const maquina = (raiz: string, argumentos: string[], ambiente: Record<string, string | undefined> = {}) => rodar(raiz, argumentos, ambiente, CLI_DA_MAQUINA)
const registroDe = (raiz: string) => JSON.parse(readFileSync(caminhoDoRegistro(raiz), 'utf8')) as Registro
const linhaDe = (raiz: string, numero: number) => lerQuadro(raiz)?.linhas.find((linha) => linha.numero === numero)

async function duasSpecs() {
  const a = await andares([1, 2, 3])
  const b = await segundaSpec(a, [1, 2, 3])
  return { a, b }
}

/** Um `maestri` no `PATH` que grava cada chamada (um argumento por linha) e faz o que `depois` manda. */
function maestriDeMentira({ base }: Andares, depois = 'exit 0') {
  const bin = join(base, 'bin')
  const registro = join(base, 'maestri.txt')
  mkdirSync(bin)
  writeFileSync(join(bin, 'maestri'), `#!/bin/sh\nfor a in "$@"; do echo "$a" >> '${registro}'; done\necho --- >> '${registro}'\n${depois}\n`, { mode: 0o755 })
  return {
    ambiente: { PATH: `${bin}:${process.env['PATH'] ?? ''}` },
    chamadas: () =>
      existsSync(registro)
        ? readFileSync(registro, 'utf8')
            .split('---\n')
            .filter((bloco) => bloco !== '')
            .map((bloco) => bloco.trimEnd().split('\n'))
        : [],
  }
}

afterEach(limparAndares)

describe('a máquina reinicia, e o que está ocupado continua (RF5.7, RF5.8)', () => {
  it('sem nenhum processo vivo, a linha segue ocupada, com o dono, lida dos dois andares; `abandonar` a solta', async () => {
    const { a, b } = await duasSpecs()
    expect((await rodar(a.spec, ['partida', '1', '2']).terminou).codigo).toBe(0)
    expect((await rodar(b.raiz, ['partida', '2', '2']).terminou).codigo).toBe(0)

    const naA = await rodar(a.spec, ['partida', '2', '3']).terminou
    const naB = await rodar(b.raiz, ['partida', '1', '3']).terminou
    expect([naA.codigo, naA.texto]).toEqual([1, expect.stringContaining('a linha 2 está com a tarefa 2.0 de b. Livre: 3.') as string])
    expect([naB.codigo, naB.texto]).toEqual([1, expect.stringContaining('a linha 1 está com a tarefa 2.0 de exemplo. Livre: 3.') as string])

    expect((await rodar(b.raiz, ['abandonar', '2']).terminou).codigo).toBe(0)
    const depois = await rodar(a.spec, ['partida', '2', '3']).terminou
    expect(depois.codigo, depois.texto).toBe(0)
  })

  it('o andar que `git worktree list` ainda lista sem a pasta recusa, e a linha dele não fica livre', async () => {
    const { a, b } = await duasSpecs()
    expect((await rodar(b.raiz, ['partida', '1', '2']).terminou).codigo).toBe(0)
    rmSync(b.raiz, { recursive: true, force: true })
    expect(a.git(a.spec, 'worktree', 'list')).toContain(b.raiz)
    const recusado = await rodar(a.spec, ['partida', '1', '2']).terminou
    expect([recusado.codigo, recusado.texto]).toEqual([1, expect.stringContaining('git worktree prune') as string])
    expect(linhaDe(a.spec, 1)?.tarefa).toBeNull()
  })
})

describe('o número de decisão entre andares (RF9.16)', () => {
  const documento = (numero: number) => `# Decisões\n\n**D${String(numero)} — x.**\n`

  it('dois títulos dão números seguidos, o mesmo título o mesmo número, e o número escrito no disco de outro andar, sem commit, é pulado', async () => {
    const { a, b } = await duasSpecs()
    a.escrever(a.spec, 'docs/decisoes.md', documento(90))
    a.git(a.spec, 'add', '-A')
    a.git(a.spec, 'commit', '-q', '-m', 'Decisões')
    a.git(a.spec, 'branch', 'develop')
    a.escrever(b.raiz, 'docs/decisoes.md', documento(95))
    expect((await maquina(a.spec, ['decisao', 'uma']).terminou).texto).toBe('D96\n')
    expect((await maquina(b.raiz, ['decisao', 'outra']).terminou).texto).toBe('D97\n')
    expect((await maquina(b.raiz, ['decisao', 'uma']).terminou).texto).toBe('D96\n')
  })
})

describe('as paradas no status do térreo (RF17.9, RF17.10)', () => {
  it('duas paradas aparecem juntas; limpar uma deixa a outra; o terminal recriado, com outro id, limpa a dele', async () => {
    const a = await andares([])
    const { ambiente, chamadas } = maestriDeMentira(a)
    const parar = (argumentos: string[], terminal: string) => maquina(a.spec, ['parada', ...argumentos], { ...ambiente, MAESTRI_TERMINAL_ID: terminal }).terminou
    const primeira = await parar(['Arquiteto', 'aprovar o PRD?'], 't1')
    expect([primeira.codigo, primeira.texto]).toEqual([0, 'Parada de Arquiteto registrada.\n'])
    expect((await parar(['Orquestrador 2', 'pousar?'], 't2')).codigo).toBe(0)
    // A mesma parada do mesmo terminal troca a pergunta, e não repete.
    await parar(['Arquiteto', 'aprovar o PRD agora?'], 't1')
    await parar(['--limpa', 'Arquiteto'], 't9')
    expect((await parar(['--limpa', 'Orquestrador 2'], 't2')).texto).toBe('Parada de Orquestrador 2 limpa.\n')

    expect(chamadas()).toEqual([
      ['floor', 'status', 'Arquiteto: aprovar o PRD?', '--state', 'blocked'],
      ['floor', 'status', 'Arquiteto: aprovar o PRD? · Orquestrador 2: pousar?', '--state', 'blocked'],
      ['floor', 'status', 'Orquestrador 2: pousar? · Arquiteto: aprovar o PRD agora?', '--state', 'blocked'],
      ['floor', 'status', 'Orquestrador 2: pousar?', '--state', 'blocked'],
      ['floor', 'status', '--clear'],
    ])
    expect(registroDe(a.spec).paradas).toEqual([])
  })

  it('o `maestri` que não responde não prende ninguém: a parada acaba no prazo, a pergunta fica e o seguinte pega a trava', async () => {
    const a = await andares([])
    const { ambiente } = maestriDeMentira(a, 'exec sleep 15')
    const parada = await maquina(a.spec, ['parada', 'Arquiteto', 'aprovar?'], ambiente).terminou
    expect([parada.codigo, parada.texto]).toEqual([3, expect.stringContaining('O STATUS DO TÉRREO NÃO SAIU') as string])
    expect(registroDe(a.spec).paradas).toEqual([{ terminal: 'Arquiteto', pergunta: 'aprovar?' }])
    const seguinte = await maquina(a.spec, ['decisao', 'depois'], { EDUCA_MAQUINA_PRAZO_DA_TRAVA_MS: '2000' }).terminou
    expect(seguinte.codigo, seguinte.texto).toBe(0)
  })
})

describe('os comandos das linhas e da máquina pela linha de comando', () => {
  it('`segurar` e `soltar` mudam o quadro', async () => {
    const a = await andares()
    expect((await rodar(a.spec, ['segurar', '2', 'espera o Gabriel']).terminou).codigo).toBe(0)
    expect(lerQuadro(a.spec)?.segurando).toEqual([{ tarefa: 2, motivo: 'espera o Gabriel' }])
    expect((await rodar(a.spec, ['soltar', '2']).terminou).codigo).toBe(0)
    expect(lerQuadro(a.spec)?.segurando).toEqual([])
  })

  it('sem o `flock` na máquina, o comando da máquina recusa e não grava', async () => {
    const a = await andares([])
    const bin = join(a.base, 'so-git')
    mkdirSync(bin)
    symlinkSync(execFileSync('sh', ['-c', 'command -v git'], { encoding: 'utf8' }).trim(), join(bin, 'git'))
    const recusado = await maquina(a.spec, ['decisao', 'x'], { PATH: bin }).terminou
    expect([recusado.codigo, recusado.texto]).toEqual([1, expect.stringContaining('o flock não rodou') as string])
    expect(existsSync(caminhoDoRegistro(a.spec))).toBe(false)
  })
})

// Parte C: o teste segura a trava da máquina, lança um, vê-o na fila, lança o outro, e solta. A mutação de cada corrida é ler
// o estado antes de pegar a trava: os dois leem a linha livre, e o resultado, e não o prazo, derruba o caso.
describe('as corridas pela mesma linha e pelo mesmo número', () => {
  const ambienteDaAbertura = (comando: string) => ({ EDUCA_COMANDO_DE_INSTALACAO: comando })

  /** Os dois comandos na fila da máquina, soltos juntos: o resultado de cada um, na ordem dada. */
  async function corrida(raiz: string, comandos: (() => ReturnType<typeof rodar>)[], npm?: ReturnType<typeof preso>) {
    const trava = await travaDaMaquinaNaMao(raiz)
    const rodando: ReturnType<typeof rodar>[] = []
    for (const comando of comandos) {
      const execucao = comando()
      await trava.entrou(execucao)
      rodando.push(execucao)
    }
    await trava.soltar()
    // Cada um ou termina ou fica preso no npm ci, e só então se solta: dois que ganhem a mesma linha saem os dois com 0, e é o
    // resultado que derruba o caso, não o prazo.
    await aguardar(() => rodando.filter((execucao) => execucao.jaSaiu()).length + (npm?.vezes() ?? 0) >= rodando.length, 'cada comando terminar ou chegar ao npm ci')
    npm?.soltar()
    return Promise.all(rodando.map((execucao) => execucao.terminou))
  }

  it.each(['a partida primeiro', 'o abrir primeiro'])('C3. o `abrir` de `b` e a partida de `a` na mesma linha, com duas livres (%s)', async (ordem) => {
    const { a, b } = await duasSpecs()
    expect((await rodar(b.raiz, ['partida', '1', '2']).terminou).codigo).toBe(0)
    // `exemplo` é a atual: com uma pronta só, as duas linhas livres sobram para o `abrir` de `b`.
    expect((await rodar(a.spec, ['segurar', '3', 'fora deste caso']).terminou).codigo).toBe(0)
    const npm = preso(a.base, 'npm')
    const comandos = [
      () => rodar(a.spec, ['partida', '2', '2']),
      () => rodar(b.raiz, ['abrir', '2', b.checkouts.get(2) ?? ''], ambienteDaAbertura(npm.comando)),
    ]
    const saidas = await corrida(a.spec, ordem === 'a partida primeiro' ? comandos : [...comandos].reverse(), npm)
    expect(saidas.map((saida) => saida.codigo).sort()).toEqual([0, 1])
    expect(saidas.find((saida) => saida.codigo === 1)?.texto).toContain('a linha 2 está com')
    // O quadro de cada um bate com quem venceu: a tarefa só está no de `a` se a partida foi a que saiu com 0.
    const venceuAPartida = saidas.some((saida) => saida.codigo === 0 && saida.texto.includes('Linha 2: tarefa 2.0'))
    expect(linhaDe(a.spec, 2)?.tarefa).toBe(venceuAPartida ? 2 : null)
    expect(linhaDe(b.raiz, 2)).toMatchObject({ tarefa: null, abrindo: false })
  })

  it('C3. dois `abrir` na mesma linha: um recebe, o outro é recusado', async () => {
    const { a, b } = await duasSpecs()
    const npm = preso(a.base, 'npm')
    const saidas = await corrida(
      a.spec,
      [
        () => rodar(a.spec, ['abrir', '2', a.checkouts.get(2) ?? ''], ambienteDaAbertura(npm.comando)),
        () => rodar(b.raiz, ['abrir', '2', b.checkouts.get(2) ?? ''], ambienteDaAbertura(npm.comando)),
      ],
      npm,
    )
    expect(saidas.map((saida) => saida.codigo).sort()).toEqual([0, 1])
    expect(saidas.find((saida) => saida.codigo === 1)?.texto).toContain('a linha 2 está com a abertura em curso de')
    expect(npm.vezes()).toBe(1)
  })

  it('C7. duas `decisao` com títulos diferentes, na fila da máquina, dão dois números', async () => {
    const a = await andares([])
    const saidas = await corrida(a.spec, [() => maquina(a.spec, ['decisao', 'uma']), () => maquina(a.spec, ['decisao', 'outra'])])
    expect(saidas.map((saida) => saida.texto).sort()).toEqual(['D1\n', 'D2\n'])
    expect(registroDe(a.spec).decisoes.map((item) => item.titulo).sort()).toEqual(['outra', 'uma'])
  })

  it('C13. a partida morta com SIGKILL com a trava na mão não a deixa presa', async () => {
    const a = await andares()
    const parado = preso(a.base, 'git')
    const bin = join(a.base, 'bin')
    const gitDeVerdade = execFileSync('sh', ['-c', 'command -v git'], { encoding: 'utf8' }).trim()
    mkdirSync(bin)
    // Só o `merge` da partida espera: ele roda com as duas travas na mão.
    writeFileSync(join(bin, 'git'), `#!/bin/sh\nif [ "$1" = merge ]; then ${parado.comando}; fi\nexec '${gitDeVerdade}' "$@"\n`, { mode: 0o755 })
    const morta = rodar(a.spec, ['partida', '1', '2'], { PATH: `${bin}:${process.env['PATH'] ?? ''}` })
    await aguardarArquivo(parado.chegou)
    morta.sinal('SIGKILL')
    await morta.terminou
    const seguinte = await rodar(a.spec, ['partida', '2', '3'], { EDUCA_QUADRO_PRAZO_DA_TRAVA_MS: '2000', EDUCA_MAQUINA_PRAZO_DA_TRAVA_MS: '2000' }).terminou
    parado.soltar()
    expect(seguinte.codigo, seguinte.texto).toBe(0)
    expect(linhaDe(a.spec, 1)?.tarefa).toBeNull()
  })
})
