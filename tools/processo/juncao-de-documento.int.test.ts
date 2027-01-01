// A junção dos cinco documentos (X9, RF11; `techspec.md` §5.3) contra um git de verdade: merge, worktree e `--remerge-diff`.
import { execFileSync, spawnSync } from 'node:child_process'
import { chmodSync, cpSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, unlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, relative } from 'node:path'
import { afterAll, describe, expect, it } from 'vitest'
import { conferirEntregas } from '../ci/conferir-entregas.ts'
import { conferirEntrega } from './linhas.ts'

const PROCESSO = import.meta.dirname
const RAIZ = join(PROCESSO, '..', '..')

const temporarios: string[] = []
afterAll(() => {
  for (const pasta of temporarios) rmSync(pasta, { recursive: true, force: true })
})

const pastaTemporaria = (prefixo: string): string => {
  const pasta = realpathSync(mkdtempSync(join(tmpdir(), prefixo)))
  temporarios.push(pasta)
  return pasta
}

/** Sem o `GIT_*` de quem roda o teste e sem a configuração global do git; sem papel. */
function ambiente(): NodeJS.ProcessEnv {
  const herdado = Object.entries(process.env).filter(([nome]) => !nome.startsWith('GIT_') && nome !== 'CLAUDE_CODE_AGENT')
  return { ...Object.fromEntries(herdado), GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_NOSYSTEM: '1', GIT_TERMINAL_PROMPT: '0' }
}

const git = (cwd: string, ...argumentos: string[]): string => execFileSync('git', argumentos, { cwd, encoding: 'utf8', env: ambiente(), stdio: ['ignore', 'pipe', 'pipe'] })

const escrever = (raiz: string, arquivo: string, texto: string): void => {
  mkdirSync(join(raiz, arquivo, '..'), { recursive: true })
  writeFileSync(join(raiz, arquivo), texto)
}

function iniciar(): string {
  const raiz = pastaTemporaria('juncao-')
  git(raiz, 'init', '-q', '-b', 'main')
  git(raiz, 'config', 'user.name', 'Teste')
  git(raiz, 'config', 'user.email', 'teste@exemplo.invalid')
  git(raiz, 'config', 'commit.gpgsign', 'false')
  return raiz
}

const gravar = (raiz: string, mensagem: string): void => {
  git(raiz, 'add', '-A')
  git(raiz, 'commit', '-q', '-m', mensagem)
}

// As premissas da §12: sem elas, o driver por caminho relativo e a conferência das entregas não funcionam, e o desenho muda.
describe('as premissas do driver de merge', () => {
  /** Um worktree com um merge em que os dois lados inserem no mesmo ponto, e um driver espião que anota de onde foi chamado. */
  function mergeNoWorktree(): { worktree: string; registro: string; status: number | null } {
    const raiz = iniciar()
    const registro = join(pastaTemporaria('registro-'), 'pasta.txt')
    escrever(raiz, 'espiao.sh', `#!/bin/sh\npwd > '${registro}'\nprintf 'a\\nDE-LA\\nDAQUI\\nb\\n' > "$2"\n`)
    chmodSync(join(raiz, 'espiao.sh'), 0o755)
    escrever(raiz, '.gitattributes', 'docs/*.md merge=espiao\n')
    git(raiz, 'config', 'merge.espiao.driver', './espiao.sh %O %A %B %L')
    escrever(raiz, 'docs/x.md', 'a\nb\n')
    escrever(raiz, 'sub/pasta/vazio', '')
    gravar(raiz, 'base')
    const worktree = join(pastaTemporaria('worktree-'), 'linha')
    git(raiz, 'worktree', 'add', '-q', '-b', 'linha', worktree)
    escrever(raiz, 'docs/x.md', 'a\nDE-LA\nb\n')
    gravar(raiz, 'de lá')
    escrever(worktree, 'docs/x.md', 'a\nDAQUI\nb\n')
    gravar(worktree, 'daqui')
    const merge = spawnSync('git', ['merge', '-q', '--no-edit', 'main'], { cwd: join(worktree, 'sub/pasta'), encoding: 'utf8', env: ambiente() })
    return { worktree, registro, status: merge.status }
  }

  it('o git chama o driver na raiz do worktree, mesmo com o merge pedido de uma subpasta', () => {
    const { worktree, registro, status } = mergeNoWorktree()
    expect(status).toBe(0)
    expect(readFileSync(registro, 'utf8').trim()).toBe(worktree)
    expect(readFileSync(join(worktree, 'docs/x.md'), 'utf8')).toBe('a\nDE-LA\nDAQUI\nb\n')
  })

  it('o --remerge-diff refaz o merge com o driver: o que ele resolveu não aparece como resolução', () => {
    const { worktree } = mergeNoWorktree()
    expect(git(worktree, 'show', '--remerge-diff', '--format=', '--name-only', 'HEAD')).toBe('')
    // Sem o driver configurado, o mesmo commit aparece: prova que é o driver, e não o merge comum, que o refaz.
    git(worktree, 'config', '--unset', 'merge.espiao.driver')
    expect(git(worktree, 'show', '--remerge-diff', '--format=', '--name-only', 'HEAD')).toBe('docs/x.md\n')
  })
})

/** Um repositório com a `tools/processo/` e o `.gitattributes` desta árvore, e o que o `prepare` do `package.json` grava. */
function repositorio({ semPrepare = false } = {}): string {
  const raiz = iniciar()
  cpSync(PROCESSO, join(raiz, 'tools/processo'), {
    recursive: true,
    filter: (origem) => !/(^|\/)(harness|__fixtures__)(\/|$)|\.test\.tsx?$/.test(relative(PROCESSO, origem)),
  })
  cpSync(join(RAIZ, '.gitattributes'), join(raiz, '.gitattributes'))
  if (!semPrepare) {
    const { scripts } = JSON.parse(readFileSync(join(RAIZ, 'package.json'), 'utf8')) as { scripts: Record<string, string> }
    execFileSync('sh', ['-c', scripts['prepare'] ?? 'false'], { cwd: raiz, env: ambiente() })
  }
  return raiz
}

const texto = (linhas: string[]): string => `${linhas.join('\n')}\n`

interface Juncao {
  raiz: string
  status: number | null
  resultado: string
  /** O estado do documento no índice: vazio quando o merge fechou, `UU` quando ficou em conflito. */
  estado: string
}

/** Merge de verdade: a `base` num commit, o lado que chega (`deLa`) numa branch e o de cá (`daqui`) na `main`, que a traz. */
function juntar(arquivo: string, base: string[], daqui: string[], deLa: string[], raiz = repositorio()): Juncao {
  escrever(raiz, arquivo, texto(base))
  gravar(raiz, 'base')
  git(raiz, 'checkout', '-q', '-b', 'outra')
  escrever(raiz, arquivo, texto(deLa))
  gravar(raiz, 'de lá')
  git(raiz, 'checkout', '-q', 'main')
  escrever(raiz, arquivo, texto(daqui))
  gravar(raiz, 'daqui')
  const { status } = spawnSync('git', ['merge', '-q', '--no-edit', 'outra'], { cwd: raiz, encoding: 'utf8', env: ambiente() })
  return { raiz, status, resultado: readFileSync(join(raiz, arquivo), 'utf8'), estado: git(raiz, 'status', '--porcelain', '--', arquivo).slice(0, 2) }
}

/** As `linhas` inseridas antes da posição `onde` de `base`. */
const inserir = (base: string[], onde: number, ...linhas: string[]): string[] => [...base.slice(0, onde), ...linhas, ...base.slice(onde)]
const trocar = (base: string[], onde: number, ...linhas: string[]): string[] => [...base.slice(0, onde), ...linhas, ...base.slice(onde + 1)]

const ROTULO = 'repetida neste documento depois do merge'
/** A linha como o driver a deixa quando ela se repete. */
const marcada = (linha: string): string => `<<<<<<< ${ROTULO}\n${linha}\n=======\n>>>>>>> ${ROTULO}\n`

const esperarConflito = (juncao: Juncao): void => {
  expect(juncao.status).not.toBe(0)
  expect(juncao.estado).toBe('UU')
}

const esperarSemConflito = (juncao: Juncao): void => {
  expect(juncao.status).toBe(0)
  expect(juncao.estado).toBe('')
  expect(juncao.resultado).not.toContain('<<<<<<<')
}

// Trechos das linhas reais dos cinco documentos, encurtados: só o tipo do dado, nunca o dado de ninguém.
const MAPA = [
  '## 2. Mapa de dados',
  '',
  '| Dado | Titular | Finalidade | Base legal (via escola) | Retenção |',
  '|---|---|---|---|---|',
  '| Nome | aluno | identificar na turma | execução de contrato educacional | enquanto a pessoa estiver ativa na escola |',
  '| Matrícula | aluno | login e vínculo | execução de contrato educacional | idem |',
  '| Turma, série, disciplina | aluno | contexto pedagógico | idem | idem |',
  '| Nota | aluno | registro escolar | obrigação legal da escola | conforme norma da escola |',
]

const DOCUMENTOS: { arquivo: string; base: string[]; onde: number; daqui: string[]; deLa: string[] }[] = [
  { arquivo: 'docs/lgpd.md', base: MAPA, onde: 7, daqui: ['| Acomodação de sala | aluno | aplicar a prova | idem | idem |'], deLa: ['| Turno | aluno | grade | idem | idem |'] },
  {
    arquivo: 'docs/interface.md',
    base: ['### 10.3 O que é proibido', '', '| O que não entra | Por quê |', '|---|---|', '| Ranking de professor | D45 |', '', '### 10.4 Orçamento'],
    onde: 5,
    daqui: ['| Rolagem infinita | D59 |'],
    deLa: ['| Sequência de dias | D59 |'],
  },
  {
    arquivo: 'docs/modelo-de-dados.md',
    base: ['## Estrutura institucional', '', '```', 'Rede*            nome, tipo (prefeitura | grupo | independente)', 'Escola*          → rede*, nome, slug*', '```'],
    onde: 5,
    daqui: ['Serie*           → escola*, etapa (ef_anos_finais | em), ano'],
    deLa: ['AnoLetivo*       → escola*, ano, inicio, fim'],
  },
  {
    arquivo: 'docs/decisoes.md',
    base: ['## As decisões', '', '**D91 — Toda pergunta que o Tutor aceitou e não respondeu aparece ao professor.**', 'A pergunta conta na supervisão.'],
    onde: 4,
    daqui: ['', '**D93 — A decisão daqui.**', 'Motivo daqui.'],
    deLa: ['', '**D92 — A decisão que chega.**', 'Motivo de lá.'],
  },
  {
    arquivo: 'CLAUDE.md',
    base: ['| D | Decisão |', '|---|---|', '| D89 | A folha da prova no papel é lida no navegador, sem guardar imagem |', '| D91 | O Tutor sem resposta aparece ao professor |'],
    onde: 4,
    daqui: ['| D93 | A decisão daqui |'],
    deLa: ['| D92 | A decisão que chega |'],
  },
]

describe('RF11.1: nos cinco documentos, as duas inserções no mesmo ponto entram', () => {
  it.each(DOCUMENTOS)('$arquivo: cada uma uma vez, a que chega antes', ({ arquivo, base, onde, daqui, deLa }) => {
    const juncao = juntar(arquivo, base, inserir(base, onde, ...daqui), inserir(base, onde, ...deLa))
    esperarSemConflito(juncao)
    expect(juncao.resultado).toBe(texto(inserir(base, onde, ...deLa, ...daqui)))
  })
})

describe('RF11.2: a mesma linha alterada é conflito à vista', () => {
  const NOTA = '| Nota | aluno | registro escolar | obrigação legal da escola | conforme norma da escola |'
  const deLa = '| Nota | aluno | boletim | obrigação legal da escola | 5 anos |'
  const daqui = '| Nota | aluno | histórico | obrigação legal da escola | 10 anos |'
  const linhaNova = '| Turno | aluno | grade | idem | idem |'

  it.each([
    ['os dois alteram a mesma linha', trocar(MAPA, 7, daqui), trocar(MAPA, 7, deLa), [daqui, NOTA, deLa]],
    ['um altera e o outro apaga', trocar(MAPA, 7, daqui), trocar(MAPA, 7), [daqui, NOTA]],
    ['um altera e o outro insere no mesmo trecho', trocar(MAPA, 7, daqui), inserir(MAPA, 8, linhaNova), [daqui, NOTA, linhaNova]],
  ])('%s: as versões ficam entre as marcas, com a base', (_nome, deCa, deOutra, noConflito) => {
    const juncao = juntar('docs/lgpd.md', MAPA, deCa, deOutra)
    esperarConflito(juncao)
    expect(juncao.resultado).toContain('<<<<<<< daqui\n')
    expect(juncao.resultado).toContain('\n||||||| base\n')
    expect(juncao.resultado).toContain('\n>>>>>>> de lá\n')
    const trecho = juncao.resultado.slice(juncao.resultado.indexOf('<<<<<<< daqui'), juncao.resultado.indexOf('>>>>>>> de lá'))
    for (const linha of noConflito) expect(trecho).toContain(linha)
    // A linha que os dois alteraram fica só no conflito: não ganha também a marca de repetida.
    expect(juncao.resultado).not.toContain(ROTULO)
  })
})

describe('RF11.2: a linha alterada pelos dois, em cada documento', () => {
  it.each(DOCUMENTOS)('$arquivo: as duas versões ficam à vista', ({ arquivo, base, onde }) => {
    const daqui = `${base[onde - 1] ?? ''} daqui`
    const deLa = `${base[onde - 1] ?? ''} de lá`
    const juncao = juntar(arquivo, base, trocar(base, onde - 1, daqui), trocar(base, onde - 1, deLa))
    esperarConflito(juncao)
    expect(juncao.resultado).toContain(`<<<<<<< daqui\n${daqui}\n||||||| base\n${base[onde - 1] ?? ''}\n=======\n${deLa}\n>>>>>>> de lá\n`)
  })
})

describe('RF11.2: o que o merge-file escreve é lido por inteiro', () => {
  const linhas = Array.from({ length: 8 }, (_vazio, indice) => `linha ${String(indice)}`)

  it('o segundo trecho do documento começa no lado daqui', () => {
    const base = inserir(trocar(linhas, 5, 'alterada'), 2)
    const juncao = juntar('docs/lgpd.md', base, trocar(inserir(linhas, 2, 'entra daqui'), 6, 'versão daqui'), trocar(inserir(linhas, 2, 'entra de lá'), 6, 'versão de lá'))
    esperarConflito(juncao)
    const segundo = ['<<<<<<< daqui', 'versão daqui', '||||||| base', 'alterada', '=======', 'versão de lá', '>>>>>>> de lá']
    expect(juncao.resultado).toBe(texto([...linhas.slice(0, 2), 'entra de lá', 'entra daqui', ...linhas.slice(2, 5), ...segundo, ...linhas.slice(6)]))
  })

  it('a linha de sete sinais de igual dentro de um conflito é texto, e não a marca do meio', () => {
    const juncao = juntar('docs/lgpd.md', linhas, trocar(linhas, 3, 'Título daqui', '======='), trocar(linhas, 3, 'Título de lá'))
    esperarConflito(juncao)
    const trecho = ['<<<<<<< daqui', 'Título daqui', '=======', '||||||| base', 'linha 3', '=======', 'Título de lá', '>>>>>>> de lá']
    expect(juncao.resultado).toBe(texto([...linhas.slice(0, 3), ...trecho, ...linhas.slice(4)]))
  })

  it('em CRLF as marcas não se leem: vão os dois lados inteiros, e o conflito não é dado por resolvido', () => {
    const emCrlf = (dele: string[]): string[] => dele.map((linha) => `${linha}\r`)
    const daqui = emCrlf(trocar(linhas, 3, 'versão daqui'))
    const deLa = emCrlf(trocar(linhas, 3, 'versão de lá'))
    const juncao = juntar('docs/lgpd.md', emCrlf(linhas), daqui, deLa)
    esperarConflito(juncao)
    expect(juncao.resultado).toBe(`<<<<<<< daqui\n${texto(daqui)}=======\n${texto(deLa)}>>>>>>> de lá\n`)
  })
})

describe('RF11.10: a junção não tira a linha da tabela em que o lado dela a pôs', () => {
  const turno = (de: string): string => `| Turno | aluno | grade ${de} | idem | idem |`
  const sala = '| Sala | aluno | prova | idem | idem |'
  const paragrafo = ['', 'Parágrafo novo sobre o turno.']
  const fim = MAPA.length
  const secao = (titulo: string): string[] => ['', `## ${titulo}`, '', '| Campo | Uso |', '|---|---|', `| ${titulo} | novo |`]

  it.each([
    ['o mesmo dado, com o parágrafo em quem chega', [turno('daqui')], [turno('de lá'), ...paragrafo]],
    ['outro dado, com o parágrafo em quem chega', [sala], [turno('de lá'), ...paragrafo]],
    ['só o parágrafo em quem chega', [sala], paragrafo],
    ['uma seção com tabela em quem chega', [sala], secao('Turnos')],
    ['parágrafo nos dois', [turno('daqui'), ...paragrafo], [turno('de lá'), '', 'Outro parágrafo.']],
  ])('%s: fica em conflito, com cada lado inteiro', (_nome, daqui, deLa) => {
    const juncao = juntar('docs/lgpd.md', MAPA, inserir(MAPA, fim, ...daqui), inserir(MAPA, fim, ...deLa))
    esperarConflito(juncao)
    expect(juncao.resultado).toBe(texto([...MAPA, '<<<<<<< daqui', ...daqui, '||||||| base', '=======', ...deLa, '>>>>>>> de lá']))
  })

  it('o parágrafo do lado daqui não tira linha nenhuma: entram os dois, as linhas juntas na tabela', () => {
    const juncao = juntar('docs/lgpd.md', MAPA, inserir(MAPA, fim, sala, ...paragrafo), inserir(MAPA, fim, turno('de lá')))
    esperarSemConflito(juncao)
    expect(juncao.resultado).toBe(texto([...MAPA, turno('de lá'), sala, ...paragrafo]))
  })

  it('o mesmo dado com o parágrafo do lado daqui: as duas marcadas', () => {
    const juncao = juntar('docs/lgpd.md', MAPA, inserir(MAPA, fim, turno('daqui'), ...paragrafo), inserir(MAPA, fim, turno('de lá')))
    esperarConflito(juncao)
    expect(juncao.resultado).toBe(`${[...MAPA].join('\n')}\n${marcada(turno('de lá'))}${marcada(turno('daqui'))}${texto(paragrafo)}`)
  })

  it('duas seções novas, cada uma com a sua tabela, entram as duas', () => {
    const juncao = juntar('docs/interface.md', MAPA, inserir(MAPA, fim, ...secao('Salas')), inserir(MAPA, fim, ...secao('Turnos')))
    esperarSemConflito(juncao)
    expect(juncao.resultado).toBe(texto([...MAPA, ...secao('Turnos'), ...secao('Salas')]))
  })
})

describe('RF11.3: o mesmo dado inserido pelos dois, com texto diferente, é conflito com as duas marcadas', () => {
  const muitas = (quantas: number): string[] => Array.from({ length: quantas }, (_vazio, indice) => `| Dado ${String(indice)} | aluno | x | idem | idem |`)
  const LONGO = [...MAPA, ...muitas(45)]
  const daqui = '| Turno | aluno | grade daqui | idem | idem |'
  const deLa = '| Turno | aluno | grade de lá | idem | idem |'

  it.each([
    ['no mesmo ponto', 5, 5],
    ['com uma linha no meio', 5, 6],
    ['a 40 linhas', 5, 45],
  ])('%s', (_nome, aqui, la) => {
    const juncao = juntar('docs/lgpd.md', LONGO, inserir(LONGO, aqui, daqui), inserir(LONGO, la, deLa))
    esperarConflito(juncao)
    expect(juncao.resultado).toContain(marcada(daqui))
    expect(juncao.resultado).toContain(marcada(deLa))
    // Só as duas: as outras linhas da tabela ficam sem marca.
    expect(juncao.resultado.split(`<<<<<<< ${ROTULO}`)).toHaveLength(3)
  })

  it('a linha que ficou no conflito também conta: a cópia longe dele é marcada', () => {
    const comoTurno = '| Turno | aluno | histórico | idem | idem |'
    const alterada = '| Nota | aluno | boletim | idem | idem |'
    const longe = '| Turno | aluno | grade de lá | idem | idem |'
    const juncao = juntar('docs/lgpd.md', LONGO, trocar(LONGO, 7, comoTurno), inserir(trocar(LONGO, 7, alterada), 45, longe))
    esperarConflito(juncao)
    expect(juncao.resultado).toContain(marcada(longe))
    // O conflito que tem a outra cópia já a marca: não ganha a segunda marca por fora.
    expect(juncao.resultado).not.toContain(`${ROTULO}\n<<<<<<< daqui`)
  })

  it('a cópia que só está no lado que chega do conflito também conta: a do lado daqui, longe, é marcada', () => {
    const comoTurno = '| Turno | aluno | histórico | idem | idem |'
    const alterada = '| Nota | aluno | boletim | idem | idem |'
    const longe = '| Turno | aluno | grade daqui | idem | idem |'
    const juncao = juntar('docs/lgpd.md', LONGO, inserir(trocar(LONGO, 7, alterada), 45, longe), trocar(LONGO, 7, comoTurno))
    esperarConflito(juncao)
    expect(juncao.resultado).toContain(marcada(longe))
    // Só a cópia longe ganha a marca; a outra fica no conflito, do lado que chega.
    expect(juncao.resultado.split(`<<<<<<< ${ROTULO}`)).toHaveLength(2)
    expect(juncao.resultado).toContain(`<<<<<<< daqui\n${alterada}\n||||||| base\n${LONGO[7] ?? ''}\n=======\n${comoTurno}\n>>>>>>> de lá\n`)
  })
})

describe('RF11.4 e RF9.17: o título e o número de decisão não se repetem', () => {
  const SECOES = ['# Modelo de dados', '', '```', '# isto é um comentário', '```', '', 'Um.', 'Dois.', 'Três.', 'Quatro.', 'Cinco.', 'Seis.']

  it('o mesmo título de seção inserido pelos dois em pontos distantes: os dois marcados', () => {
    const juncao = juntar('docs/modelo-de-dados.md', SECOES, inserir(SECOES, 7, '## Turnos', 'daqui'), inserir(SECOES, 11, '## Turnos', 'de lá'))
    esperarConflito(juncao)
    expect(juncao.resultado).toContain(`${marcada('## Turnos')}daqui\n`)
    expect(juncao.resultado).toContain(`${marcada('## Turnos')}de lá\n`)
  })

  it.each([['```'], ['~~~']])('o que está dentro do cerco %s não é título nem linha de tabela', (cerco) => {
    const bloco = [cerco, '# sobe o ambiente', '| a | b |', '| c | d |', cerco]
    const juncao = juntar('docs/modelo-de-dados.md', SECOES, inserir(SECOES, 7, ...bloco), inserir(SECOES, 11, ...bloco))
    esperarSemConflito(juncao)
  })

  it('D92 com títulos diferentes em docs/decisoes.md: os dois marcados', () => {
    const daqui = '**D92 — A decisão daqui.**'
    const deLa = '**D92 — A decisão que chega.**'
    const juncao = juntar('docs/decisoes.md', SECOES, inserir(SECOES, 7, daqui), inserir(SECOES, 11, deLa))
    esperarConflito(juncao)
    expect(juncao.resultado).toContain(marcada(daqui))
    expect(juncao.resultado).toContain(marcada(deLa))
  })

  it('D92 com títulos diferentes no índice do CLAUDE.md: as duas linhas marcadas', () => {
    const indice = ['| D | Decisão |', '|---|---|', '| D91 | O Tutor sem resposta aparece ao professor |']
    const daqui = '| D92 | A decisão daqui |'
    const deLa = '| D92 | A decisão que chega |'
    const juncao = juntar('CLAUDE.md', indice, inserir(indice, 3, daqui), inserir(indice, 3, deLa))
    esperarConflito(juncao)
    expect(juncao.resultado).toContain(marcada(daqui))
    expect(juncao.resultado).toContain(marcada(deLa))
  })

  it('o que já se repetia num dos lados não é conflito do merge', () => {
    const repetida = '| Nota | aluno | segunda linha do mesmo dado | idem | idem |'
    const juncao = juntar('docs/lgpd.md', MAPA, inserir(MAPA, 4, '| Turno | aluno | grade | idem | idem |'), inserir(MAPA, 8, repetida))
    esperarSemConflito(juncao)
    expect(juncao.resultado).toContain(repetida)
  })

  it('a linha de tabela com a primeira célula vazia, que continua a de cima, pode se repetir', () => {
    const vazia = '|  | aluno | continua | idem | idem |'
    const juncao = juntar('docs/lgpd.md', MAPA, inserir(MAPA, 5, vazia), inserir(MAPA, 7, vazia))
    esperarSemConflito(juncao)
  })
})

describe('RF11.6: a chave é a primeira célula, normalizada, e vale dentro da tabela', () => {
  const deLa = '| Nome social | aluno | chamar | idem | idem |'

  it.each([
    ['parêntese', 'Nome social (apelido)'],
    ['dois pontos', 'Nome social: apelido'],
    ['ponto e vírgula', 'Nome social; apelido'],
    ['negrito', '**Nome social**'],
    ['negrito com sublinhado', '__Nome social__'],
    ['código', '`Nome social`'],
    ['espaço a mais', 'Nome   social'],
    ['maiúscula', 'NOME Social'],
  ])('o mesmo nome com %s diferente é conflito', (_nome, celula) => {
    const daqui = `| ${celula} | aluno | chamada | idem | idem |`
    const juncao = juntar('docs/lgpd.md', MAPA, inserir(MAPA, 5, daqui), inserir(MAPA, 7, deLa))
    esperarConflito(juncao)
    expect(juncao.resultado).toContain(marcada(daqui))
    expect(juncao.resultado).toContain(marcada(deLa))
  })

  const peca = '| Botão | a ação principal |'
  it.each([
    ['sob títulos diferentes, com o mesmo cabeçalho', ['## Ação', '', '| Peça | Uso |', '|---|---|', '| a | b |', '', '## Estado', '', '| Peça | Uso |', '|---|---|', '| c | d |']],
    ['sob o mesmo título, com cabeçalhos diferentes', ['## Ação', '', '| Peça | Uso |', '|---|---|', '| a | b |', '', '| Peça | Onde |', '|---|---|', '| c | d |']],
  ])('a mesma primeira célula em duas tabelas %s não é conflito', (_nome, base) => {
    const juncao = juntar('docs/interface.md', base, inserir(base, 5, peca), inserir(base, base.length, peca))
    esperarSemConflito(juncao)
  })
})

describe('RF11.7: o driver que falha deixa conflito, com os dois lados', () => {
  // O `git merge-file` recusa arquivo com byte nulo: é a falha que se provoca sem mexer no driver.
  it('o merge-file que falha: o documento leva os dois lados inteiros, entre marcas', () => {
    const base = ['a\u0000', 'b']
    const juncao = juntar('docs/lgpd.md', base, inserir(base, 1, 'DAQUI'), inserir(base, 2, 'DE-LA'))
    esperarConflito(juncao)
    expect(juncao.resultado).toBe(`<<<<<<< daqui\n${texto(inserir(base, 1, 'DAQUI'))}=======\n${texto(inserir(base, 2, 'DE-LA'))}>>>>>>> de lá\n`)
  })

  it('o driver que não carrega também não dá lado nenhum por resolvido', () => {
    const raiz = repositorio()
    unlinkSync(join(raiz, 'tools/processo/git-hooks/juncao-de-documento.ts'))
    const juncao = juntar('docs/lgpd.md', MAPA, inserir(MAPA, 5, 'daqui'), inserir(MAPA, 7, 'de lá'), raiz)
    esperarConflito(juncao)
  })
})

describe('RF11.8: quem não rodou o prepare tem o merge comum', () => {
  it('sem o driver no git config, a inserção no mesmo ponto é conflito', () => {
    const juncao = juntar('docs/lgpd.md', MAPA, inserir(MAPA, 7, 'daqui'), inserir(MAPA, 7, 'de lá'), repositorio({ semPrepare: true }))
    esperarConflito(juncao)
  })
})

describe('RF11.9: o merge resolvido pelo driver passa nas conferências das entregas', () => {
  it('o ci:conferir-entregas e o linhas.ts conferir não veem resolução nenhuma nele', () => {
    const raiz = repositorio()
    escrever(raiz, 'docs/lgpd.md', texto(MAPA))
    gravar(raiz, 'base')
    git(raiz, 'checkout', '-q', '-b', 'spec/exemplo')
    escrever(raiz, 'apps/codigo.ts', 'export const a = 1\n')
    escrever(raiz, 'docs/lgpd.md', texto(inserir(MAPA, 7, '| Turno | aluno | grade | idem | idem |')))
    gravar(raiz, 'Ajusta x (correção exemplo)\n\nRevisões: revisor-geral APROVADO (1ª rodada)')
    git(raiz, 'checkout', '-q', 'main')
    escrever(raiz, 'docs/lgpd.md', texto(inserir(MAPA, 7, '| Acomodação de sala | aluno | aplicar a prova | idem | idem |')))
    gravar(raiz, 'Acrescenta ao mapa')
    git(raiz, 'update-ref', 'refs/remotes/origin/develop', 'main')
    git(raiz, 'checkout', '-q', 'spec/exemplo')
    git(raiz, 'merge', '-q', '--no-edit', 'main')
    expect(git(raiz, 'show', '--remerge-diff', '--format=', '--name-only', 'HEAD')).toBe('')
    expect(conferirEntregas(raiz).codigo).toBe(0)
    expect(conferirEntrega(raiz, 'main', null, { naSpec: true })).toBeNull()
  })
})
