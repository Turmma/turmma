// Dois Orquestradores (X9, tarefa 11.0; RF17): o hook de início de sessão, o filtro da vigia e o pre-run, cada um como roda de
// verdade, num repositório temporário com os andares das duas specs. O `maestri` é de mentira, o `HOME` é outro.
import { execFileSync, spawnSync } from 'node:child_process'
import { chmodSync, cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { caminhoDoRegistro, dono, type Registro } from './maquina.ts'

const RAIZ = join(import.meta.dirname, '../..')
const HOOK = join(RAIZ, '.claude/hooks/contexto-inicial.sh')
const FIXTURE_DO_LIST = join(import.meta.dirname, '__fixtures__/maestri-list.txt')

const PARADO = '● Pronto.\n─────\n❯ \n─────\n  ⏵⏵ bypass permissions on (shift+tab to cycle)\n'
const TRABALHANDO = '✶ Forging… (2m 14s · esc to interrupt)\n─────\n❯ \n─────\n'

const pastas: string[] = []
afterEach(() => {
  for (const pasta of pastas.splice(0)) rmSync(pasta, { recursive: true, force: true })
})

/** Sem o git e sem o Maestri de quem roda o teste: o `GIT_DIR` de um hook e o id deste terminal não entram. */
function ambienteLimpo(): NodeJS.ProcessEnv {
  const herdado = Object.entries(process.env).filter(([nome]) => !/^(GIT_|MAESTRI_|CLAUDE_)/.test(nome))
  return { ...Object.fromEntries(herdado), GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_NOSYSTEM: '1' }
}

function escrever(raiz: string, arquivo: string, conteudo: string): void {
  mkdirSync(dirname(join(raiz, arquivo)), { recursive: true })
  writeFileSync(join(raiz, arquivo), conteudo)
}

/** O térreo na `develop`, com o andar de `a` (linha 1) e o de `b` (linha 2), e as ferramentas que rodam de lá. */
function montar() {
  const base = mkdtempSync(join(tmpdir(), 'dois-'))
  pastas.push(base)
  const terreo = join(base, 'terreo')
  mkdirSync(terreo)
  const git = (raiz: string, ...argumentos: string[]) => execFileSync('git', ['-c', 'user.email=t@t', '-c', 'user.name=t', ...argumentos], { cwd: raiz, env: ambienteLimpo(), stdio: 'pipe' })
  git(terreo, 'init', '-q', '-b', 'develop')
  escrever(terreo, 'ROADMAP.md', '# Roadmap\n')
  escrever(terreo, '.gitignore', '.processo/\n')
  for (const arquivo of ['vigia.ts', 'vigia-pre-run.sh', 'maquina.ts', 'quadro.ts']) {
    mkdirSync(join(terreo, 'tools/processo'), { recursive: true })
    cpSync(join(import.meta.dirname, arquivo), join(terreo, 'tools/processo', arquivo))
  }
  git(terreo, 'add', '-A')
  git(terreo, 'commit', '-q', '-m', 'raiz')
  const andar = (funcionalidade: string, linha: number) => {
    const pasta = join(base, funcionalidade)
    git(terreo, 'worktree', 'add', '-q', '-b', `spec/${funcionalidade}`, pasta)
    const com = (numero: number, tarefa: number | null) => ({ numero, checkout: pasta, tarefa, correcao: null, desde: null })
    // O de `a` leva também a linha 2 aberta e ociosa: ela não é dele enquanto não tiver trabalho.
    const linhas = [com(linha, 2), ...(funcionalidade === 'a' ? [com(2, null)] : [])]
    escrever(pasta, '.processo/linhas.json', JSON.stringify({ spec: `spec/${funcionalidade}`, linhas }))
    return pasta
  }
  const a = andar('a', 1)
  const b = andar('b', 2)

  // O `maestri` de mentira: o `list` com o nome de quem roda (`QUEM`), e o `check` com a tela que o caso escrever.
  const bin = join(base, 'bin')
  const telas = join(base, 'telas')
  mkdirSync(telas)
  const lista = readFileSync(FIXTURE_DO_LIST, 'utf8').replace('  - name: "Claude Code", maestro: true', '  - name: "QUEM", maestro: true').replace('Connected agents:\n', 'Connected agents:\n  - name: "Arquiteto 2"\n')
  escrever(base, 'lista.txt', lista)
  escrever(base, 'parado.txt', PARADO)
  escrever(bin, 'maestri', `#!/bin/sh\ncase "$1" in\n  list) [ -z "$SEM_MAESTRI" ] || exit 1\n    sed "s/\\"QUEM\\"/\\"$QUEM\\"/" '${join(base, 'lista.txt')}' ;;\n  check) cat '${telas}'/"$2" 2>/dev/null || cat '${join(base, 'parado.txt')}' ;;\nesac\n`)
  chmodSync(join(bin, 'maestri'), 0o755)

  const ambiente = (extra: Record<string, string> = {}): NodeJS.ProcessEnv => ({ ...ambienteLimpo(), PATH: `${bin}:${process.env['PATH'] ?? ''}`, QUEM: 'Orquestrador', ...extra })
  const trabalham = (...nomes: string[]) => {
    rmSync(telas, { recursive: true, force: true })
    mkdirSync(telas)
    for (const nome of nomes) writeFileSync(join(telas, nome), TRABALHANDO)
  }
  const ler = (arquivo: string): Record<string, string> | null => (existsSync(join(terreo, arquivo)) ? (JSON.parse(readFileSync(join(terreo, arquivo), 'utf8')) as Record<string, string>) : null)
  return { base, terreo, a, b, bin, git, ambiente, trabalham, ler }
}

type Montado = ReturnType<typeof montar>

async function comDonos(montado: Montado): Promise<void> {
  expect((await dono(montado.terreo, 'a', 'Orquestrador', { terminalId: 't1', arquiteto: 'Arquiteto' })).codigo).toBe(0)
  expect((await dono(montado.terreo, 'b', 'Orquestrador 2', { terminalId: 't2', arquiteto: 'Arquiteto 2' })).codigo).toBe(0)
}

/** O início de sessão sem papel, no térreo, como o Claude Code o chama. */
function iniciar(montado: Montado, source: string, extra: Record<string, string> = {}): string {
  const resultado = spawnSync('bash', [HOOK], { cwd: montado.terreo, env: montado.ambiente({ CLAUDE_PROJECT_DIR: montado.terreo, ...extra }), input: JSON.stringify({ source }), encoding: 'utf8' })
  expect(resultado.status).toBe(0)
  return resultado.stdout
}

const marcarPousada = (montado: Montado, funcionalidade: string) => {
  const arquivo = caminhoDoRegistro(montado.terreo)
  const registro = JSON.parse(readFileSync(arquivo, 'utf8')) as Registro
  for (const spec of registro.specs) if (spec.funcionalidade === funcionalidade) spec.pousada = true
  writeFileSync(arquivo, JSON.stringify(registro))
}

describe('a limpeza de um não conta para o outro (RF17.1)', () => {
  const PEDIDA = '2026-10-24T10:00:00Z'
  const pedidas = (montado: Montado) => {
    for (const arquivo of ['.processo/limpeza.json', '.processo/limpeza-2.json']) escrever(montado.terreo, arquivo, JSON.stringify({ pedida: PEDIDA }))
  }

  it('cada terminal grava a feita no arquivo dele: o primeiro no de sempre', async () => {
    const montado = montar()
    await comDonos(montado)
    pedidas(montado)
    iniciar(montado, 'clear', { MAESTRI_TERMINAL_ID: 't2', QUEM: 'Orquestrador 2' })
    expect(Object.keys(montado.ler('.processo/limpeza-2.json') ?? {})).toEqual(['pedida', 'feita'])
    expect(montado.ler('.processo/limpeza.json')).toEqual({ pedida: PEDIDA })
    pedidas(montado)
    iniciar(montado, 'clear', { MAESTRI_TERMINAL_ID: 't1' })
    expect(Object.keys(montado.ler('.processo/limpeza.json') ?? {})).toEqual(['pedida', 'feita'])
    expect(montado.ler('.processo/limpeza-2.json')).toEqual({ pedida: PEDIDA })
  })

  it('terminal recriado, com id novo: o nome que o Maestri dá decide; sem o Maestri, nenhum arquivo é tocado', async () => {
    const montado = montar()
    await comDonos(montado)
    pedidas(montado)
    iniciar(montado, 'clear', { MAESTRI_TERMINAL_ID: 't9', QUEM: 'Orquestrador 2' })
    expect(Object.keys(montado.ler('.processo/limpeza-2.json') ?? {})).toEqual(['pedida', 'feita'])
    expect(montado.ler('.processo/limpeza.json')).toEqual({ pedida: PEDIDA })
    pedidas(montado)
    iniciar(montado, 'clear', { MAESTRI_TERMINAL_ID: 't9', SEM_MAESTRI: '1' })
    for (const arquivo of ['.processo/limpeza.json', '.processo/limpeza-2.json']) expect(montado.ler(arquivo), arquivo).toEqual({ pedida: PEDIDA })
  })

  it('a vigia de cada um acusa só a limpeza dele que se perdeu, e guarda o relógio no seu arquivo', async () => {
    const montado = montar()
    await comDonos(montado)
    escrever(montado.terreo, '.processo/limpeza.json', JSON.stringify({ pedida: PEDIDA }))
    montado.trabalham('Implementador', 'Implementador 2')
    const vigia = (extra: Record<string, string>) => spawnSync(process.execPath, ['tools/processo/vigia.ts'], { cwd: montado.terreo, env: montado.ambiente(extra), encoding: 'utf8' }).stdout
    expect(vigia({ MAESTRI_TERMINAL_ID: 't1' })).toBe('/vigia\n')
    expect(vigia({ MAESTRI_TERMINAL_ID: 't2', QUEM: 'Orquestrador 2' })).toBe('')
    expect(Object.keys(montado.ler('.processo/vigia-2.json') ?? {})).toEqual(['Implementador 2'])
    expect(Object.keys(montado.ler('.processo/vigia.json') ?? {})).toEqual(['Implementador'])
    // Só o time do outro trabalhando: cada um acorda. A linha ociosa de `a` não faz dele o par que `b` ocupa.
    rmSync(join(montado.terreo, '.processo/limpeza.json'))
    montado.trabalham('Implementador')
    expect(vigia({ MAESTRI_TERMINAL_ID: 't2', QUEM: 'Orquestrador 2' })).toBe('/vigia\n')
    montado.trabalham('Implementador 2')
    expect(vigia({ MAESTRI_TERMINAL_ID: 't1' })).toBe('/vigia\n')
  })

  it('sem registro na máquina, o arquivo é o de sempre, seja qual for o nome do terminal', () => {
    const montado = montar()
    pedidas(montado)
    iniciar(montado, 'clear', { MAESTRI_TERMINAL_ID: 't9', QUEM: 'Orquestrador 2' })
    expect(Object.keys(montado.ler('.processo/limpeza.json') ?? {})).toEqual(['pedida', 'feita'])
    expect(montado.ler('.processo/limpeza-2.json')).toEqual({ pedida: PEDIDA })
    const inicio = spawnSync(process.execPath, [join(montado.terreo, 'tools/processo/vigia.ts'), '--inicio'], { cwd: montado.terreo, env: montado.ambiente(), encoding: 'utf8' })
    expect([inicio.status, inicio.stdout]).toEqual([0, ''])
  })

  it('com o registro ilegível a vigia acorda, e o início de sessão não grava', async () => {
    const montado = montar()
    await comDonos(montado)
    writeFileSync(caminhoDoRegistro(montado.terreo), '{ não é json')
    montado.trabalham('Implementador')
    const resultado = spawnSync(process.execPath, ['tools/processo/vigia.ts'], { cwd: montado.terreo, env: montado.ambiente({ MAESTRI_TERMINAL_ID: 't1' }), encoding: 'utf8' })
    expect(resultado.stdout).toBe('/vigia\n')
    iniciar(montado, 'clear', { MAESTRI_TERMINAL_ID: 't1' })
    iniciar(montado, 'clear')
    expect(montado.ler('.processo/limpeza.json')).toBeNull()
  })
})

describe('o comando da limpeza do segundo dispara a rotina dele (RF17.2)', () => {
  it.each(['6-tarefa.md', '9-vigia-e-contexto.md'])('%s, com a troca que a linha de baixo manda', async (passo) => {
    const montado = montar()
    const texto = readFileSync(join(RAIZ, '.claude/skills/seguir/passos', passo), 'utf8')
    const partes = texto.split('```')
    const indice = partes.findIndex((parte) => parte.includes('maestri routine run "Limpa o Orquestrador"'))
    // A linha logo abaixo do bloco diz o que trocar: o arquivo e a rotina, tirados dela, e não escritos aqui.
    const achado = /usa, no comando, `([^`]+)` e a rotina `([^`]+)`/.exec(partes[indice + 1] ?? '')
    expect(achado).not.toBeNull()
    const [, arquivo = '', rotina = ''] = achado ?? []
    const comando = (partes[indice] ?? '').replace(/^bash\n/, '').trim().replace('limpeza.json', arquivo).replace('"Limpa o Orquestrador"', `"${rotina}"`).replace('sleep 25', 'sleep 0')
    const marca = join(montado.base, 'disparou.txt')
    writeFileSync(join(montado.bin, 'maestri'), `#!/bin/sh\necho "$@" > '${marca}'\n`)
    expect(spawnSync('sh', ['-c', comando], { cwd: montado.a, env: montado.ambiente() }).status).toBe(0)
    for (let vez = 0; vez < 50 && !(existsSync(marca) && readFileSync(marca, 'utf8') !== ''); vez++) await new Promise((resolver) => setTimeout(resolver, 100))
    expect(readFileSync(marca, 'utf8')).toBe('routine run Limpa o Orquestrador 2\n')
    expect(Object.keys(montado.ler('.processo/limpeza-2.json') ?? {})).toEqual(['pedida'])
    expect(montado.ler('.processo/limpeza.json')).toBeNull()
  })
})

describe('o início de sessão diz a cada um o que é dele (RF17.3, RF17.7)', () => {
  it('a spec, o andar e as rotinas de quem acabou de limpar, ou de compactar; o outro ouve a dele', async () => {
    const montado = montar()
    await comDonos(montado)
    for (const source of ['clear', 'compact']) {
      const doSegundo = iniciar(montado, source, { MAESTRI_TERMINAL_ID: 't2', QUEM: 'Orquestrador 2' })
      expect(doSegundo, source).toContain(`A sua spec é b, no andar ${montado.b}.`)
      expect(doSegundo, source).toContain('`Limpa o Orquestrador 2` (.processo/limpeza-2.json)')
    }
    const doPrimeiro = iniciar(montado, 'clear', { MAESTRI_TERMINAL_ID: 't1' })
    expect(doPrimeiro).toContain(`A sua spec é a, no andar ${montado.a}.`)
    expect(doPrimeiro).not.toContain('A sua spec é b')
  })

  it('a que pousou é a retro dela, até o retro.md estar na develop', async () => {
    const montado = montar()
    await comDonos(montado)
    marcarPousada(montado, 'a')
    expect(iniciar(montado, 'clear', { MAESTRI_TERMINAL_ID: 't1' })).toContain('A sua é a retro de a: ela pousou')
    escrever(montado.terreo, 'tasks/prd-a/retro.md', '# Retro\n')
    montado.git(montado.terreo, 'add', 'tasks')
    montado.git(montado.terreo, 'commit', '-q', '-m', 'retro de a')
    const depois = iniciar(montado, 'clear', { MAESTRI_TERMINAL_ID: 't1' })
    expect(depois).toContain('Nenhuma spec aberta é sua.')
    expect(depois).not.toContain('retro de a')
  })

  it('terminal sem registro vê os donos e o comando; depois do `dono`, ouve a spec dele', async () => {
    const montado = montar()
    await comDonos(montado)
    const antes = iniciar(montado, 'clear', { MAESTRI_TERMINAL_ID: 't9' })
    expect(antes).toContain('Donos: a → Orquestrador; b → Orquestrador 2.')
    expect(antes).toContain('node tools/processo/maquina.ts dono <funcionalidade> <seu nome>')
    expect(antes).not.toContain('A sua spec é')
    expect((await dono(montado.terreo, 'b', 'Orquestrador 2', { terminalId: 't9' })).codigo).toBe(0)
    expect(iniciar(montado, 'clear', { MAESTRI_TERMINAL_ID: 't9' })).toContain(`A sua spec é b, no andar ${montado.b}.`)
  })

  it('sem registro, e com papel, nada a mais', async () => {
    const montado = montar()
    const semRegistro = iniciar(montado, 'clear', { MAESTRI_TERMINAL_ID: 't1' })
    expect(semRegistro).not.toMatch(/A sua spec|registro da máquina/)
    // Nem uma linha em branco a mais: a saída acaba no aviso de sempre.
    expect(semRegistro.endsWith('Não aja de memória.\n')).toBe(true)
    await comDonos(montado)
    expect(iniciar(montado, 'compact', { MAESTRI_TERMINAL_ID: 't1', CLAUDE_CODE_AGENT: 'implementador' })).not.toMatch(/A sua spec|registro da máquina/)
  })
})

describe('o pre-run acha o terminal e o andar de cada rotina (RF17.6)', () => {
  const ROTINAS = { payload: [{ name: 'Vigia do processo', terminalId: 't1', workspaceId: 'w' }, { name: 'Vigia do processo 2', terminalId: 't2', workspaceId: 'w' }] }

  /** O pre-run como o Maestri o chama: o `HOME` com as rotinas, o `maestri` de mentira, e o quadro de cada andar dito pelo caso. */
  async function preparar(partemEm: 'a' | 'b') {
    const montado = montar()
    await comDonos(montado)
    const casa = join(montado.base, 'casa')
    escrever(casa, '.maestri/routines.json', JSON.stringify(ROTINAS))
    for (const funcionalidade of ['a', 'b'] as const) {
      const quadro = funcionalidade === partemEm ? 'Partem agora: linha 3 → 3.0' : 'Sem linha'
      escrever(montado[funcionalidade], 'tools/processo/linhas.ts', `process.stdout.write('${quadro}\\n')\n`)
    }
    // O id do terminal vem da rotina, e o `list` de mentira dá o nome que não casa com nenhum: quem decide é o id.
    const ambiente = montado.ambiente({ HOME: casa, MAESTRI_CLI: join(montado.bin, 'maestri'), QUEM: 'sem nome' })
    const rodar = (...argumentos: string[]) => spawnSync(join(montado.terreo, 'tools/processo/vigia-pre-run.sh'), argumentos, { cwd: montado.base, env: ambiente, encoding: 'utf8' })
    // Os dois times trabalham: o filtro não acorda ninguém, e o que decide é o quadro do andar.
    montado.trabalham('Implementador', 'Implementador 2')
    return { montado, casa, ambiente, rodar }
  }

  /** Troca um trecho do `vigia.ts` do térreo do teste, para quebrar só aquele modo. */
  function quebrar(montado: Montado, trecho: string, novo: string): void {
    const arquivo = join(montado.terreo, 'tools/processo/vigia.ts')
    const texto = readFileSync(arquivo, 'utf8')
    expect(texto).toContain(trecho)
    writeFileSync(arquivo, texto.replace(trecho, novo))
  }

  it.each([
    ['a', 'Vigia do processo', 'Vigia do processo 2'],
    ['b', 'Vigia do processo 2', 'Vigia do processo'],
  ] as const)('o que parte é de %s: só a rotina "%s" acorda', async (partemEm, acorda, cala) => {
    const { rodar } = await preparar(partemEm)
    const acordada = rodar(acorda)
    expect([acordada.status, acordada.stdout]).toEqual([0, '/vigia\n'])
    const calada = rodar(cala)
    expect([calada.status, calada.stdout]).toEqual([1, ''])
  })

  it('sem nome de rotina vale a primeira; o --teste diz a decisão e sai 0, e cada disparo deixa uma linha no log', async () => {
    const { casa, rodar } = await preparar('b')
    expect(rodar().status).toBe(1)
    const teste = rodar('Vigia do processo 2', '--teste')
    expect([teste.status, teste.stdout]).toEqual([0, 'vigia-pre-run ok: /vigia\n'])
    const calado = rodar('Vigia do processo', '--teste')
    expect([calado.status, calado.stdout]).toEqual([0, 'vigia-pre-run ok: nada a olhar\n'])
    const linhas = readFileSync(join(casa, '.local/state/vigia-pre-run.log'), 'utf8').trim().split('\n')
    expect(linhas).toHaveLength(3)
    expect(linhas[1]).toContain('rotina=Vigia do processo 2 decisao=/vigia terminal=t2')
  })

  it('o time do dono da rotina parado acorda pelo filtro, sem olhar o quadro', async () => {
    const { montado, rodar } = await preparar('a')
    montado.trabalham('Implementador')
    expect(rodar('Vigia do processo 2').stdout).toBe('/vigia\n')
  })

  it('andar que não se sabe achar: na dúvida, acorda', async () => {
    const { montado, rodar } = await preparar('a')
    quebrar(montado, "else if (modo === '--andar') ", "else if (modo === '--andar') process.exit(1)\n  else if (modo === '--nunca') ")
    expect(rodar('Vigia do processo 2').stdout).toBe('/vigia\n')
  })

  it('filtro que quebra, com o --andar de pé: na dúvida, acorda', async () => {
    const { montado, rodar } = await preparar('a')
    quebrar(montado, 'else process.stdout.write(await filtrar(', 'else if (modo === undefined) process.exit(1)\n  else process.stdout.write(await filtrar(')
    expect(rodar('Vigia do processo 2').stdout).toBe('/vigia\n')
  })

  it('quadro que não roda, ou andar que sumiu: na dúvida, acorda', async () => {
    const { montado, rodar } = await preparar('a')
    escrever(montado.b, 'tools/processo/linhas.ts', 'process.exit(1)\n')
    expect(rodar('Vigia do processo 2').stdout).toBe('/vigia\n')
    escrever(montado.b, 'tools/processo/linhas.ts', "process.stdout.write('Sem linha\\n')\n")
    quebrar(montado, "else if (modo === '--andar') ", "else if (modo === '--andar') process.stdout.write('/nao/existe')\n  else if (modo === '--nunca') ")
    expect(rodar('Vigia do processo 2').stdout).toBe('/vigia\n')
  })

  it('dono sem andar a olhar: o quadro do térreo não é olhado', async () => {
    const { montado, rodar } = await preparar('a')
    marcarPousada(montado, 'b')
    escrever(montado.terreo, 'tools/processo/linhas.ts', "process.stdout.write('Partem agora: linha 1 → 1.0\\n')\n")
    const resultado = rodar('Vigia do processo 2')
    expect([resultado.status, resultado.stdout]).toEqual([1, ''])
  })

  it('rotina que não está no routines.json: o terminal herdado do ambiente vale', async () => {
    const { montado, casa, ambiente } = await preparar('a')
    spawnSync(join(montado.terreo, 'tools/processo/vigia-pre-run.sh'), ['Vigia de ninguém'], { cwd: montado.base, env: { ...ambiente, MAESTRI_TERMINAL_ID: 't-herdado' }, encoding: 'utf8' })
    const linha = readFileSync(join(casa, '.local/state/vigia-pre-run.log'), 'utf8')
    expect(linha).toContain('rotina=Vigia de ninguém ')
    expect(linha).toContain('terminal=t-herdado')
  })

  it('nenhum caminho de usuário no arquivo, que vai para um repositório público', () => {
    const texto = readFileSync(join(RAIZ, 'tools/processo/vigia-pre-run.sh'), 'utf8')
    expect(texto).not.toMatch(/\/home\/|\/Users\/|C:\\|\/mnt\//)
    expect(texto).toContain('"$HOME/.maestri/routines.json"')
  })
})
