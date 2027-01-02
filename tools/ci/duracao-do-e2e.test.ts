import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import {
  alteracoesDoArquivo,
  avisoDosCasosLentos,
  casosAlterados,
  casosIsentosPorSoRename,
  casosLentos,
  casosMedidos,
  LIMITE_DO_CASO_DE_E2E_MS,
  limiteDoCaso,
  linhasDoDiff,
  motivoDaDuracaoDoE2e,
  PRAZO_PADRAO_DO_CASO_DE_E2E_MS,
  prazoContado,
  prazosDoHead,
  prazosDosCasos,
  relatoriosDoPlaywright,
  semComentarios,
  textoDoHead,
  type CasoMedido,
  type RelatorioDoPlaywright,
} from './duracao-do-e2e.ts'
import { raizRepositorio } from './executar.ts'

const caso = (linha: number, duracaoMs: number, projeto = 'chromebook', arquivo = 'e2e/material.spec.ts', prazoMs = 30_000): CasoMedido => ({
  arquivo,
  linha,
  titulo: `caso da linha ${String(linha)}`,
  projeto,
  duracaoMs,
  prazoMs,
})

/** O formato do repórter `json` do Playwright: o arquivo vem sem o `e2e/`, e o `describe` é uma suíte filha. */
function relatorioDe(...casos: { linha: number; titulo: string; projeto: string; duracoes: number[]; status?: string; timeout?: number }[]): RelatorioDoPlaywright {
  return {
    suites: [
      {
        title: 'material.spec.ts',
        specs: [],
        suites: [
          {
            title: 'material da coordenação',
            specs: casos.map((c) => ({
              title: c.titulo,
              file: 'material.spec.ts',
              line: c.linha,
              tests: [
                {
                  projectName: c.projeto,
                  status: c.status ?? 'expected',
                  results: c.duracoes.map((duration) => ({ duration })),
                  ...(c.timeout === undefined ? {} : { timeout: c.timeout }),
                },
              ],
            })),
          },
        ],
      },
    ],
  }
}

describe('casosMedidos: lê o relatório do repórter json do Playwright', () => {
  it('devolve cada caso em cada projeto, com o arquivo no caminho do repositório e o título com o describe', () => {
    const relatorio = relatorioDe(
      { linha: 10, titulo: 'sobe o PDF', projeto: 'chromebook', duracoes: [4_000] },
      { linha: 10, titulo: 'sobe o PDF', projeto: 'celular', duracoes: [6_000] },
    )
    expect(casosMedidos(relatorio)).toEqual([
      { arquivo: 'e2e/material.spec.ts', linha: 10, titulo: 'material da coordenação › sobe o PDF', projeto: 'chromebook', duracaoMs: 4_000, prazoMs: 30_000 },
      { arquivo: 'e2e/material.spec.ts', linha: 10, titulo: 'material da coordenação › sobe o PDF', projeto: 'celular', duracaoMs: 6_000, prazoMs: 30_000 },
    ])
  })

  it('traz o prazo que a corrida deu ao caso (test.slow, test.setTimeout), e 30 s quando o relatório não o diz', () => {
    const relatorio = relatorioDe(
      { linha: 10, titulo: 'padrão', projeto: 'chromebook', duracoes: [1_000], timeout: 30_000 },
      { linha: 20, titulo: 'com test.slow()', projeto: 'chromebook', duracoes: [1_000], timeout: 90_000 },
      { linha: 30, titulo: 'com test.setTimeout(420_000)', projeto: 'chromebook', duracoes: [1_000], timeout: 420_000 },
      { linha: 40, titulo: 'relatório sem o campo', projeto: 'chromebook', duracoes: [1_000] },
    )
    expect(casosMedidos(relatorio).map((medido) => medido.prazoMs)).toEqual([30_000, 90_000, 420_000, PRAZO_PADRAO_DO_CASO_DE_E2E_MS])
  })

  it('soma as tentativas do mesmo caso e deixa de fora o caso pulado', () => {
    const relatorio = relatorioDe(
      { linha: 10, titulo: 'com nova tentativa', projeto: 'chromebook', duracoes: [9_000, 8_000] },
      { linha: 40, titulo: 'pulado', projeto: 'chromebook', duracoes: [0], status: 'skipped' },
    )
    expect(casosMedidos(relatorio).map((medido) => [medido.linha, medido.duracaoMs])).toEqual([[10, 17_000]])
  })
})

describe('casosLentos: passou de 15 s na máquina, o runner leva o dobro e o prazo é 30 s', () => {
  it('o limite é 15 s', () => {
    expect(LIMITE_DO_CASO_DE_E2E_MS).toBe(15_000)
  })

  it('15,001 s é lento e 15 s exatos ainda cabem; o mais lento vem primeiro', () => {
    const lentos = casosLentos([caso(1, 15_000), caso(2, 15_001), caso(3, 22_000), caso(4, 3_000)])
    expect(lentos.map((lento) => lento.linha)).toEqual([3, 2])
  })

  it('cada caso tem o seu limite: o mesmo tempo é lento para um e cabe em outro', () => {
    const limiteDe = (c: CasoMedido) => (c.linha === 1 ? 45_000 : LIMITE_DO_CASO_DE_E2E_MS)
    const lentos = casosLentos([caso(1, 40_000), caso(1, 45_001), caso(2, 16_000)], limiteDe)
    expect(lentos.map((lento) => [lento.linha, lento.duracaoMs])).toEqual([
      [1, 45_001],
      [2, 16_000],
    ])
  })
})

describe('prazosDosCasos: o prazo que o corpo do caso declara', () => {
  const prazos = (texto: string) => prazosDosCasos(texto).map((c) => [c.titulo, c.prazoMs])

  it('sem declaração é 30 s; test.slow() dá 90 s; test.setTimeout(n) dá n, com ou sem separador de milhar', () => {
    const texto = [
      "test('padrão', async () => {",
      '  await a()',
      '})',
      "test('lento', async () => {",
      '  test.slow()',
      '})',
      "test('de dez mil', async () => {",
      '  test.setTimeout(10_000)',
      '})',
      "test('de quatrocentos mil', async () => {",
      '  test.setTimeout(420000)',
      '})',
    ].join('\n')
    expect(prazos(texto)).toEqual([
      ['padrão', 30_000],
      ['lento', 90_000],
      ['de dez mil', 10_000],
      ['de quatrocentos mil', 420_000],
    ])
  })

  it('segue a ordem do Playwright: setTimeout e depois slow triplica, slow e depois setTimeout troca', () => {
    const texto = ["test('depois', async () => {", '  test.setTimeout(100_000)', '  test.slow()', '})', "test('antes', async () => {", '  test.slow()', '  test.setTimeout(100_000)', '})'].join('\n')
    expect(prazos(texto)).toEqual([
      ['depois', 300_000],
      ['antes', 100_000],
    ])
  })

  it('lê o título com aspas escapadas e o que o prettier pôs na linha de baixo; pula o título de modelo com ${}', () => {
    const texto = [
      "test('o caso d\\'aqui', async () => {",
      '  test.slow()',
      '})',
      'test(',
      "  'título na linha de baixo',",
      '  async () => {',
      '    test.slow()',
      '  },',
      ')',
      'test(`caso de ${nome}`, async () => {',
      '  test.slow()',
      '})',
    ].join('\n')
    expect(prazos(texto)).toEqual([
      ["o caso d'aqui", 90_000],
      ['título na linha de baixo', 90_000],
    ])
  })

  it('o que está depois de um beforeEach não é do caso de cima, e test.slow(condição) não é lido', () => {
    const texto = [
      "test('de cima', async () => {",
      '  await a()',
      '})',
      "test.beforeEach(async () => {",
      '  test.slow()',
      '})',
      "test('condicional', async ({ browserName }) => {",
      "  test.slow(browserName === 'chromium', 'lento no chromium')",
      '})',
    ].join('\n')
    expect(prazos(texto)).toEqual([
      ['de cima', 30_000],
      ['condicional', 30_000],
    ])
  })

  it('cada marcador que encerra o caso de cima (describe, ganchos, use) corta o texto antes do test.slow() que vem depois dele', () => {
    const marcadores = ['describe', 'beforeEach', 'afterEach', 'beforeAll', 'afterAll', 'use']
    const texto = marcadores.flatMap((marcador) => [`test('de cima de ${marcador}', async () => {`, '  await a()', '})', `test.${marcador}(() => {`, '  test.slow()', '})']).join('\n')
    expect(prazos(texto)).toEqual(marcadores.map((marcador) => [`de cima de ${marcador}`, 30_000]))
  })

  it('test.only e test.fixme também abrem caso: o test.slow() deles não é do caso de cima', () => {
    const texto = ["test('de cima', async () => {", '  await a()', '})', "test.only('só este', async () => {", '  test.slow()', '})', "test.fixme('quebrado', async () => {", '  test.slow()', '})'].join('\n')
    expect(prazos(texto)).toEqual([
      ['de cima', 30_000],
      ['só este', 90_000],
      ['quebrado', 90_000],
    ])
  })

  it('lê test.setTimeout(CONSTANTE) com a constante do arquivo feita de números e *, e ignora a que não é', () => {
    const texto = [
      'const PRAZO_DO_ROTEIRO_MS = 8 * 60_000',
      'export const UM_MINUTO_MS = 60_000',
      'const DE_FORA_MS = calcular()',
      "test('roteiro', async () => {",
      '  test.setTimeout(PRAZO_DO_ROTEIRO_MS)',
      '})',
      "test('minuto, e depois slow', async () => {",
      '  test.setTimeout(UM_MINUTO_MS)',
      '  test.slow()',
      '})',
      "test('constante que não é número', async () => {",
      '  test.setTimeout(DE_FORA_MS)',
      '})',
      "test('constante que não existe', async () => {",
      '  test.setTimeout(NAO_EXISTE_MS)',
      '})',
      'const SOMADO_MS = 8 * 60_000 + 1',
      'const MINUTO_2 = 60_000',
      "test('constante com dígito no nome', async () => {",
      '  test.setTimeout(MINUTO_2)',
      '})',
      "test('constante somada', async () => {",
      '  test.setTimeout(SOMADO_MS)',
      '})',
      "test('constante de dentro de uma função', async () => {",
      '  const DE_DENTRO_MS = 60_000',
      '  test.setTimeout(DE_DENTRO_MS)',
      '})',
    ].join('\n')
    expect(prazos(texto)).toEqual([
      ['roteiro', 480_000],
      ['minuto, e depois slow', 180_000],
      ['constante que não é número', 30_000],
      ['constante que não existe', 30_000],
      ['constante com dígito no nome', 60_000],
      ['constante somada', 30_000],
      ['constante de dentro de uma função', 30_000],
    ])
  })

  it('o título entre aspas duplas abre caso; nome que só termina em test não abre caso, não declara prazo nem encerra o caso', () => {
    const texto = [
      'test("de aspas duplas", async () => {',
      "  await contest('falso')",
      '  meutest.slow()',
      '  meutest.setTimeout(100_000)',
      '  meutest.describe()',
      '  test.user()',
      '  test.slow()',
      '})',
    ].join('\n')
    expect(prazos(texto)).toEqual([['de aspas duplas', 90_000]])
  })

  it('o roteiro da demonstração, como está escrito no repositório, declara 8 min', () => {
    const roteiro = readFileSync(join(raizRepositorio, 'e2e/roteiro-da-demonstracao.spec.ts'), 'utf8')
    expect(prazosDosCasos(roteiro).map((c) => c.prazoMs)).toContain(480_000)
  })

  it('semComentarios tira o de linha e o de bloco, sem mexer no que está entre aspas', () => {
    expect(semComentarios("a /* x */ b // y\nc 'd // e' \"f /* g */\"")).toBe("a  b \nc 'd // e' \"f /* g */\"")
    expect(semComentarios('a /* sem fim')).toBe('a ')
    expect(semComentarios('a // sem fim de linha')).toBe('a ')
    expect(semComentarios('a `h // i` b')).toBe('a `h // i` b')
    expect(semComentarios('a / b /* c */ d')).toBe('a / b  d')
    expect(semComentarios('a /*/ b */ c')).toBe('a  c')
  })

  it('semComentarios entende a expressão regular literal: a aspa, a crase e o `\\/` dentro dela não abrem texto nem comentário', () => {
    // As três formas que `e2e/tokens.spec.ts` e `e2e/operacao-convite.spec.ts` têm: crase, aspa opcional e barras escapadas.
    expect(semComentarios('x = /```css\\n([\\s\\S]*?)```/g // c\ny')).toBe('x = /```css\\n([\\s\\S]*?)```/g \ny')
    expect(semComentarios('x = /[\\]]["\']?escuro["\']?\\s*/ // c\ny')).toBe('x = /[\\]]["\']?escuro["\']?\\s*/ \ny')
    expect(semComentarios('x = /^otpauth:\\/\\/totp\\//.test(y) /* c */ z')).toBe('x = /^otpauth:\\/\\/totp\\//.test(y)  z')
    expect(semComentarios('x = /`/ // c\ny')).toBe('x = /`/ \ny')
    expect(semComentarios('x = a / b // c\ny = d / e')).toBe('x = a / b \ny = d / e')
  })

  it('semComentarios: o comentário JSDoc antes de uma declaração sai como os outros, com o tag dentro dele', () => {
    expect(semComentarios('/** o caso\n * @param x // y\n */\nfunction f(x) {}')).toBe('\nfunction f(x) {}')
    expect(semComentarios("/** a nota */\ntest('a', async () => {}) // b")).toBe("\ntest('a', async () => {}) ")
  })

  it('semComentarios: spec com erro de sintaxe ainda tira os comentários; o que fica dentro de um texto sem fecho continua como está', () => {
    expect(semComentarios("test('a', () => {\n  const = // nota\n  x()\n})")).toBe("test('a', () => {\n  const = \n  x()\n})")
    // O `// c` está dentro do texto que nunca fecha, e fica; o `// d`, depois dele, é comentário de verdade.
    expect(semComentarios("x = 'abc // c\ny // d")).toBe("x = 'abc // c\ny ")
  })

  it('comentário não é declaração: o test.slow() e o test.setTimeout() citados em comentário não valem, e o que está entre aspas fica', () => {
    const texto = [
      "test('citado em comentário', async () => {",
      '  // limite do `test.slow()`',
      '  /* e test.setTimeout(100_000),',
      '     numa linha de baixo */',
      '  await a()',
      '})',
      "test('endereço com barras', async () => {",
      "  await page.goto('http://x.invalid/a'); test.slow()",
      '})',
      "test('aspa escapada', async () => {",
      "  await a('it\\'s'); // test.slow()",
      '})',
    ].join('\n')
    expect(prazos(texto)).toEqual([
      ['citado em comentário', 30_000],
      ['endereço com barras', 90_000],
      ['aspa escapada', 30_000],
    ])
  })
})

describe('prazoContado e limiteDoCaso: só o prazo que já estava no HEAD vale', () => {
  const noHead = new Map([['caso com prazo', 90_000]])
  const comPrazo = (prazoMs: number, titulo = 'caso com prazo'): CasoMedido => ({ ...caso(1, 1, 'chromebook', 'e2e/novo.spec.ts', prazoMs), titulo })

  it('sem prazo próprio o limite continua 15 s', () => {
    expect(limiteDoCaso(comPrazo(30_000), noHead)).toBe(LIMITE_DO_CASO_DE_E2E_MS)
    expect(limiteDoCaso(comPrazo(30_000), new Map())).toBe(15_000)
  })

  it('o prazo declarado que o HEAD já tinha dá limite de metade dele, também para o caso que mudou de arquivo e de describe', () => {
    expect(limiteDoCaso(comPrazo(90_000), noHead)).toBe(45_000)
    expect(limiteDoCaso({ ...comPrazo(90_000), titulo: 'outro describe › caso com prazo' }, noHead)).toBe(45_000)
  })

  it('o prazo posto agora não conta: caso que o HEAD não tinha, ou que o HEAD tinha sem prazo, mede 15 s', () => {
    expect(limiteDoCaso(comPrazo(90_000, 'caso novo'), noHead)).toBe(15_000)
    expect(limiteDoCaso(comPrazo(90_000, 'caso que estava no HEAD sem prazo'), new Map([['caso que estava no HEAD sem prazo', 30_000]]))).toBe(15_000)
  })

  it('o prazo maior de agora não passa o do HEAD, e o menor de agora vale', () => {
    expect(prazoContado(comPrazo(420_000), noHead)).toBe(90_000)
    expect(prazoContado(comPrazo(60_000), noHead)).toBe(60_000)
    expect(limiteDoCaso(comPrazo(10_000), noHead)).toBe(5_000)
  })

  it('declaração de menos de 30 s no HEAD não aperta o caso que a tirou: o piso é o prazo padrão', () => {
    expect(prazoContado(comPrazo(60_000, 'curto'), new Map([['curto', 10_000]]))).toBe(30_000)
  })

  it('o aviso diz o limite de cada caso e que o prazo posto agora não aumenta o limite', () => {
    const lento = { ...caso(7, 50_000, 'chromebook', 'e2e/a.spec.ts', 90_000), titulo: 'caso com prazo' }
    const aviso = avisoDosCasosLentos([lento], (c) => limiteDoCaso(c, noHead))
    expect(aviso).toContain('e2e/a.spec.ts:7 (chromebook) levou 50,0 s (limite 45,0 s)')
    expect(aviso).toContain('já estava no HEAD')
  })
})

describe('linhasDoDiff: as linhas do arquivo novo que o diff tocou', () => {
  it('lê o trecho de uma linha, o de várias e a remoção pura, que conta como a linha de cima', () => {
    const diff = ['@@ -5 +5 @@', '-a', '+b', '@@ -20,2 +20,3 @@', '-c', '-d', '+e', '+f', '+g', '@@ -40,2 +42,0 @@', '-x', '-y'].join('\n')
    expect([...linhasDoDiff(diff)].sort((a, b) => a - b)).toEqual([5, 20, 21, 22, 42])
  })
})

describe('casosAlterados: só o caso cujas linhas o diff tocou', () => {
  // Três casos, de 10 a 29, de 30 a 59 e de 60 em diante.
  const casos = [caso(10, 1), caso(30, 1), caso(60, 1)]
  const alterar = (...linhas: number[]) => casosAlterados(casos, () => new Set(linhas)).map((alterado) => alterado.linha)

  it('a linha de dentro do caso o altera, e só ele', () => {
    expect(alterar(35)).toEqual([30])
  })

  it('a primeira e a última linha do intervalo contam; a linha do caso seguinte já é dele', () => {
    expect(alterar(10)).toEqual([10])
    expect(alterar(29)).toEqual([10])
    expect(alterar(30)).toEqual([30])
    expect(alterar(100)).toEqual([60])
  })

  it('linha antes do primeiro caso (importação, ajudante do alto) não é de caso nenhum', () => {
    expect(alterar(3)).toEqual([])
  })

  it('o caso é alterado nos dois projetos', () => {
    const nosDois = [caso(30, 1, 'chromebook'), caso(30, 1, 'celular'), caso(60, 1, 'chromebook')]
    expect(casosAlterados(nosDois, () => new Set([31])).map((alterado) => alterado.projeto)).toEqual(['chromebook', 'celular'])
  })

  it('arquivo novo tem todos os casos alterados', () => {
    expect(casosAlterados(casos, () => 'tudo')).toHaveLength(3)
  })

  it('cada arquivo é conferido pela sua própria alteração', () => {
    const dois = [caso(10, 1, 'chromebook', 'e2e/a.spec.ts'), caso(10, 1, 'chromebook', 'e2e/b.spec.ts')]
    const alterados = casosAlterados(dois, (arquivo) => (arquivo === 'e2e/b.spec.ts' ? new Set([10]) : new Set<number>()))
    expect(alterados.map((alterado) => alterado.arquivo)).toEqual(['e2e/b.spec.ts'])
  })
})

describe('relatoriosDoPlaywright: o json só entra quando o portão pede', () => {
  it('sem o arquivo, a lista de sempre: list, e o github na esteira', () => {
    expect(relatoriosDoPlaywright(false, undefined)).toEqual([['list']])
    expect(relatoriosDoPlaywright(true, undefined)).toEqual([['list'], ['github']])
  })

  it('com o arquivo, acrescenta o json que grava nele, sem tirar os de sempre', () => {
    expect(relatoriosDoPlaywright(false, '/tmp/x.json')).toEqual([['list'], ['json', { outputFile: '/tmp/x.json' }]])
    expect(relatoriosDoPlaywright(true, '/tmp/x.json')).toEqual([['list'], ['github'], ['json', { outputFile: '/tmp/x.json' }]])
  })
})

describe('no repositório: o diff do git decide qual caso é alterado', () => {
  const pastas: string[] = []
  afterEach(() => {
    for (const pasta of pastas.splice(0)) rmSync(pasta, { recursive: true, force: true })
  })

  const git = (raiz: string, ...argumentos: string[]) => execFileSync('git', argumentos, { cwd: raiz, encoding: 'utf8' })

  /** Um spec de três casos nas linhas 2, 7 e 13, já commitado. */
  function repositorioComSpec(): string {
    const raiz = mkdtempSync(join(tmpdir(), 'duracao-e2e-'))
    pastas.push(raiz)
    git(raiz, 'init', '-q')
    git(raiz, 'config', 'user.email', 'teste@educa.invalid')
    git(raiz, 'config', 'user.name', 'teste')
    // O repositório temporário herda o git global: numa máquina que assina todo commit, o `git commit` do teste falharia.
    git(raiz, 'config', 'commit.gpgsign', 'false')
    mkdirSync(join(raiz, 'e2e'))
    const linhas = [
      "import { test } from '@playwright/test'",
      "test('primeiro', async () => {",
      '  await a()',
      '  await b()',
      '  await c()',
      '})',
      "test('segundo', async () => {",
      '  await a()',
      '  await b()',
      '  await c()',
      '})',
      '',
      "test('terceiro', async () => {",
      '  await a()',
      '})',
      '',
    ]
    writeFileSync(join(raiz, 'e2e/material.spec.ts'), linhas.join('\n'))
    git(raiz, 'add', '.')
    git(raiz, 'commit', '-q', '-m', 'spec')
    return raiz
  }

  function relatorioNo(raiz: string): string {
    const relatorio = relatorioDe(
      { linha: 2, titulo: 'primeiro', projeto: 'chromebook', duracoes: [21_000] },
      { linha: 7, titulo: 'segundo', projeto: 'chromebook', duracoes: [19_000] },
      { linha: 13, titulo: 'terceiro', projeto: 'chromebook', duracoes: [2_000] },
    )
    const caminho = join(raiz, 'relatorio.json')
    writeFileSync(caminho, JSON.stringify(relatorio))
    return caminho
  }

  it('o caso lento que a tarefa não tocou não reprova; o que ela tocou, sim, com arquivo, linha, projeto e segundos', () => {
    const raiz = repositorioComSpec()
    const original = readFileSync(join(raiz, 'e2e/material.spec.ts'), 'utf8')
    writeFileSync(join(raiz, 'e2e/material.spec.ts'), original.replace('  await b()\n  await c()\n})\n\n', '  await b()\n  await d()\n})\n\n'))
    const motivo = motivoDaDuracaoDoE2e(raiz, relatorioNo(raiz))
    expect(motivo).toContain('e2e/material.spec.ts:7 (chromebook) levou 19,0 s')
    expect(motivo).not.toContain('e2e/material.spec.ts:2')
    expect(motivo).toContain('1 caso(s)')
  })

  /**
   * O relatório do `repositorioComNotaNoSegundo` com o título do segundo caso à escolha: o primeiro na linha 2, o segundo na 7 (a 19 s) e o
   * terceiro na 14, ou na 17 quando o gancho de três linhas entra antes dele (`linhaDoTerceiro`): 14 `test.beforeEach`, 15 `await x()`,
   * 16 `})`, 17 `test('terceiro'`.
   */
  function relatorioComOSegundo(raiz: string, tituloDoSegundo: string, linhaDoTerceiro = 14): string {
    const relatorio = relatorioDe(
      { linha: 2, titulo: 'primeiro', projeto: 'chromebook', duracoes: [2_000] },
      { linha: 7, titulo: tituloDoSegundo, projeto: 'celular', duracoes: [19_000] },
      { linha: linhaDoTerceiro, titulo: 'terceiro', projeto: 'chromebook', duracoes: [2_000] },
    )
    const caminho = join(raiz, 'segundo.json')
    writeFileSync(caminho, JSON.stringify(relatorio))
    return caminho
  }

  const ESPEC = 'e2e/material.spec.ts'

  /** O `replace` que acusa a troca que não casou: sem isso o teste roda sobre um spec que não é o que ele descreve e passa à toa. */
  function trocarOuFalhar(texto: string, de: string, para: string): string {
    if (!texto.includes(de)) throw new Error(`a troca não casa com o spec do teste: ${JSON.stringify(de)}`)
    return texto.replace(de, para)
  }

  /** O `repositorioComSpec` com uma nota de comentário no corpo do segundo caso (`// nota antiga`) já commitada, e `trocas` aplicadas antes do commit. */
  function repositorioComNotaNoSegundo(trocas: [string, string][] = []): string {
    const raiz = repositorioComSpec()
    const marca = "test('segundo', async () => {\n  await a()\n"
    let texto = trocarOuFalhar(readFileSync(join(raiz, ESPEC), 'utf8'), marca, `${marca}  // nota antiga\n`)
    for (const [de, para] of trocas) texto = trocarOuFalhar(texto, de, para)
    writeFileSync(join(raiz, ESPEC), texto)
    git(raiz, 'commit', '-q', '-am', 'nota')
    return raiz
  }

  /** Troca o texto da nota na árvore, como a 9.0 troca `Campo` por `FormField` num comentário, mais as `trocas` de código ou de título. */
  function trocarANota(raiz: string, trocas: [string, string][] = []): void {
    let texto = trocarOuFalhar(readFileSync(join(raiz, ESPEC), 'utf8'), '// nota antiga', '// `Campo` virou `FormField`')
    for (const [de, para] of trocas) texto = trocarOuFalhar(texto, de, para)
    writeFileSync(join(raiz, ESPEC), texto)
  }

  it('só o comentário do caso lento muda: o caso não conta como alterado e a régua passa', () => {
    const raiz = repositorioComNotaNoSegundo()
    trocarANota(raiz)
    expect(git(raiz, 'diff', '--stat', 'HEAD')).toContain(ESPEC)
    expect(motivoDaDuracaoDoE2e(raiz, relatorioComOSegundo(raiz, 'segundo'))).toBeNull()
  })

  it('expressão regular literal com aspa e crase no mesmo spec não desalinha o leitor: só o comentário do caso lento muda e a régua passa', () => {
    // As linhas 61 e 80 de `e2e/tokens.spec.ts`: uma crase tripla e uma aspa opcional, que o leitor à mão tomava por abertura de texto.
    // Cada uma entra no lugar de uma linha do primeiro caso, sem mudar o número de linhas do spec.
    const comCrase = '  const blocos = [...secao.matchAll(/```css\\n([\\s\\S]*?)```/g)]'
    const comAspa = '  const abertura = css.search(/\\[data-tema=["\']?escuro["\']?\\]\\s*\\{/)'
    const raiz = repositorioComNotaNoSegundo([
      ['  await b()', comCrase],
      ['  await a()', comAspa],
    ])
    const commitado = readFileSync(join(raiz, ESPEC), 'utf8')
    expect(commitado).toContain(comCrase)
    expect(commitado).toContain(comAspa)
    trocarANota(raiz)
    expect(motivoDaDuracaoDoE2e(raiz, relatorioComOSegundo(raiz, 'segundo'))).toBeNull()
  })

  it('o caso de primeiro nível, fora de qualquer describe, também sai da régua quando só o comentário muda', () => {
    const raiz = repositorioComNotaNoSegundo()
    trocarANota(raiz)
    // Sem `describe`: o título medido é o do caso, sem o `suite › ` na frente, e só a igualdade exata o acha.
    const relatorio: RelatorioDoPlaywright = {
      suites: [
        {
          title: 'material.spec.ts',
          specs: [{ title: 'segundo', file: 'material.spec.ts', line: 7, tests: [{ projectName: 'celular', status: 'expected', results: [{ duration: 19_000 }] }] }],
        },
      ],
    }
    const caminho = join(raiz, 'sem-describe.json')
    writeFileSync(caminho, JSON.stringify(relatorio))
    expect(casosMedidos(relatorio).map((c) => c.titulo)).toEqual(['segundo'])
    expect(motivoDaDuracaoDoE2e(raiz, caminho)).toBeNull()
  })

  it('o comentário e uma linha de código do caso lento mudam: reprova', () => {
    const raiz = repositorioComNotaNoSegundo()
    trocarANota(raiz, [['  await c()\n})\n\ntest(\'terceiro\'', "  await d()\n})\n\ntest('terceiro'"]])
    expect(motivoDaDuracaoDoE2e(raiz, relatorioComOSegundo(raiz, 'segundo'))).toContain('e2e/material.spec.ts:7 (celular) levou 19,0 s')
  })

  it('o comentário muda e o título também: o título novo não acha par no HEAD e reprova', () => {
    const raiz = repositorioComNotaNoSegundo()
    trocarANota(raiz, [["test('segundo'", "test('segundo renomeado'"]])
    expect(motivoDaDuracaoDoE2e(raiz, relatorioComOSegundo(raiz, 'segundo renomeado'))).toContain('e2e/material.spec.ts:7 (celular) levou 19,0 s')
  })

  it('um gancho entre o caso lento e o seguinte muda: o trecho do caso mudou, e a régua o mede, com ou sem a troca da nota', () => {
    const raiz = repositorioComNotaNoSegundo([["test('terceiro'", "test.beforeEach(async () => {\n  await x()\n})\ntest('terceiro'"]])
    const caminho = join(raiz, ESPEC)
    writeFileSync(caminho, readFileSync(caminho, 'utf8').replace('await x()', 'await y()'))
    const soOGancho = motivoDaDuracaoDoE2e(raiz, relatorioComOSegundo(raiz, 'segundo', 17))
    expect(soOGancho).toContain('e2e/material.spec.ts:7 (celular) levou 19,0 s')
    trocarANota(raiz)
    expect(motivoDaDuracaoDoE2e(raiz, relatorioComOSegundo(raiz, 'segundo', 17))).toContain('e2e/material.spec.ts:7 (celular) levou 19,0 s')
  })

  it('dois specs com o mesmo título: o comentário de um não tira da régua o caso do outro, que mudou código', () => {
    const raiz = repositorioComNotaNoSegundo()
    const outro = 'e2e/outro.spec.ts'
    writeFileSync(join(raiz, outro), readFileSync(join(raiz, ESPEC), 'utf8'))
    git(raiz, 'add', '.')
    git(raiz, 'commit', '-q', '-m', 'outro')
    // No `material.spec.ts` só código no `segundo`; no `outro.spec.ts` só o comentário dele.
    const material = readFileSync(join(raiz, ESPEC), 'utf8')
    writeFileSync(join(raiz, ESPEC), material.replace("  await c()\n})\n\ntest('terceiro'", "  await d()\n})\n\ntest('terceiro'"))
    const doOutro = readFileSync(join(raiz, outro), 'utf8')
    writeFileSync(join(raiz, outro), doOutro.replace('// nota antiga', '// `Campo` virou `FormField`'))
    const duracaoNoSegundo = (file: string) => ({
      title: file,
      specs: [{ title: 'segundo', file, line: 7, tests: [{ projectName: 'celular', status: 'expected', results: [{ duration: 19_000 }] }] }],
    })
    const relatorio: RelatorioDoPlaywright = { suites: [duracaoNoSegundo('material.spec.ts'), duracaoNoSegundo('outro.spec.ts')] }
    const caminho = join(raiz, 'dois-specs.json')
    writeFileSync(caminho, JSON.stringify(relatorio))
    const motivo = motivoDaDuracaoDoE2e(raiz, caminho)
    expect(motivo).toContain('e2e/material.spec.ts:7 (celular) levou 19,0 s')
    expect(motivo).not.toContain('e2e/outro.spec.ts')
  })

  it('título de modelo (${}): o par vem pela linha do `test(` e pelo título lido como tokens, e o comentário sozinho tira o caso da régua (§13, ampliação (b))', () => {
    const raiz = repositorioComNotaNoSegundo()
    const texto = readFileSync(join(raiz, ESPEC), 'utf8')
    writeFileSync(join(raiz, ESPEC), texto.replace("test('segundo'", 'test(`segundo ${nome}`'))
    git(raiz, 'commit', '-q', '-am', 'modelo')
    trocarANota(raiz)
    expect(motivoDaDuracaoDoE2e(raiz, relatorioComOSegundo(raiz, 'segundo 1'))).toBeNull()
  })

  it('título de modelo (${}) que mudou junto com o comentário: sem o mesmo título no HEAD, o caso continua medido', () => {
    const raiz = repositorioComNotaNoSegundo()
    const texto = readFileSync(join(raiz, ESPEC), 'utf8')
    writeFileSync(join(raiz, ESPEC), texto.replace("test('segundo'", 'test(`segundo ${nome}`'))
    git(raiz, 'commit', '-q', '-am', 'modelo')
    trocarANota(raiz, [['test(`segundo ${nome}`', 'test(`segundo ${outro}`']])
    expect(motivoDaDuracaoDoE2e(raiz, relatorioComOSegundo(raiz, 'segundo 1'))).toContain('e2e/material.spec.ts:7 (celular) levou 19,0 s')
  })

  it('título repetido só na árvore: não dá para dizer qual é o par do HEAD, e o comentário sozinho não tira o caso da régua', () => {
    const raiz = repositorioComNotaNoSegundo()
    trocarANota(raiz, [["test('terceiro'", "test('segundo'"]])
    expect(motivoDaDuracaoDoE2e(raiz, relatorioComOSegundo(raiz, 'segundo'))).toContain('e2e/material.spec.ts:7 (celular) levou 19,0 s')
  })

  it('título repetido só no HEAD: idem, o caso fica na régua', () => {
    const raiz = repositorioComNotaNoSegundo([["test('terceiro'", "test('segundo'"]])
    trocarANota(raiz, [["test('segundo', async () => {\n  await a()\n})", "test('terceiro', async () => {\n  await a()\n})"]])
    expect(motivoDaDuracaoDoE2e(raiz, relatorioComOSegundo(raiz, 'segundo'))).toContain('e2e/material.spec.ts:7 (celular) levou 19,0 s')
  })

  it('caso alterado dentro dos 15 s passa, mesmo com o arquivo cheio de caso lento que ficou como estava', () => {
    const raiz = repositorioComSpec()
    const original = readFileSync(join(raiz, 'e2e/material.spec.ts'), 'utf8')
    writeFileSync(join(raiz, 'e2e/material.spec.ts'), original.replace("  await a()\n})\n", '  await z()\n})\n'))
    expect(motivoDaDuracaoDoE2e(raiz, relatorioNo(raiz))).toBeNull()
  })

  it('arquivo de e2e novo, ainda fora do git, tem todos os casos alterados', () => {
    const raiz = repositorioComSpec()
    const novo = readFileSync(join(raiz, 'e2e/material.spec.ts'), 'utf8')
    writeFileSync(join(raiz, 'e2e/novo.spec.ts'), novo)
    expect(alteracoesDoArquivo(raiz, 'e2e/novo.spec.ts')).toBe('tudo')
    const relatorio = relatorioDe({ linha: 2, titulo: 'lento e novo', projeto: 'celular', duracoes: [16_000] })
    const caminho = join(raiz, 'novo.json')
    writeFileSync(caminho, JSON.stringify(relatorio).replace(/material\.spec\.ts/g, 'novo.spec.ts'))
    expect(motivoDaDuracaoDoE2e(raiz, caminho)).toContain('e2e/novo.spec.ts:2 (celular) levou 16,0 s')
  })

  /** O relatório de um caso, com o prazo que a corrida lhe deu. */
  function relatorioDoCaso(raiz: string, arquivo: string, titulo: string, duracaoMs: number, timeout: number, linha = 2): string {
    const relatorio = relatorioDe({ linha, titulo, projeto: 'chromebook', duracoes: [duracaoMs], timeout })
    const caminho = join(raiz, `${titulo.replaceAll(/\W/g, '-')}.json`)
    writeFileSync(caminho, JSON.stringify(relatorio).replace(/material\.spec\.ts/g, arquivo))
    return caminho
  }

  /** Um HEAD com dois casos: `lento` declara `test.slow()` e `comum` não declara nada. */
  function repositorioComCasoLento(): string {
    const raiz = mkdtempSync(join(tmpdir(), 'duracao-e2e-prazo-'))
    pastas.push(raiz)
    git(raiz, 'init', '-q')
    git(raiz, 'config', 'user.email', 'teste@educa.invalid')
    git(raiz, 'config', 'user.name', 'teste')
    git(raiz, 'config', 'commit.gpgsign', 'false')
    mkdirSync(join(raiz, 'e2e'))
    const linhas = ["test('lento', async () => {", '  test.slow()', '  await a()', '})', "test('comum', async () => {", '  await a()', '})', '']
    writeFileSync(join(raiz, 'e2e/antigo.spec.ts'), linhas.join('\n'))
    git(raiz, 'add', '.')
    git(raiz, 'commit', '-q', '-m', 'spec')
    return raiz
  }

  it('prazosDoHead lê o prazo de cada título dos specs do HEAD, e fica vazio fora de um repositório com commit', () => {
    const raiz = repositorioComCasoLento()
    expect([...prazosDoHead(raiz)]).toEqual([
      ['lento', 90_000],
      ['comum', 30_000],
    ])
    // O mesmo título em dois specs: vale o menor prazo, e não o do último arquivo lido (`a-repetido` vem antes de `antigo`).
    writeFileSync(join(raiz, 'e2e/a-repetido.spec.ts'), ["test('lento', async () => {", '  await a()', '})', ''].join('\n'))
    // Só o `*.spec.ts` é caso: o ajudante em `__fixtures__` pode escrever `test(` sem ser um.
    mkdirSync(join(raiz, 'e2e/support'))
    writeFileSync(join(raiz, 'e2e/support/ajudante.ts'), ["test('só no ajudante', async () => {", '  test.slow()', '})', ''].join('\n'))
    // Só o que está em `e2e/`: um `*.spec.ts` de outra pasta não é caso do Playwright.
    mkdirSync(join(raiz, 'fora'))
    writeFileSync(join(raiz, 'fora/outro.spec.ts'), ["test('fora do e2e', async () => {", '  test.slow()', '})', ''].join('\n'))
    git(raiz, 'add', '.')
    git(raiz, 'commit', '-q', '-m', 'repetido')
    expect(prazosDoHead(raiz).get('lento')).toBe(30_000)
    expect(prazosDoHead(raiz).has('só no ajudante')).toBe(false)
    expect(prazosDoHead(raiz).has('fora do e2e')).toBe(false)
    const semGit = mkdtempSync(join(tmpdir(), 'duracao-e2e-sem-git-'))
    pastas.push(semGit)
    expect(prazosDoHead(semGit).size).toBe(0)
  })

  it('o caso que já tinha test.slow() e foi alterado mede contra 45 s: 40 s cabem e 46 s não', () => {
    const raiz = repositorioComCasoLento()
    const texto = readFileSync(join(raiz, 'e2e/antigo.spec.ts'), 'utf8')
    writeFileSync(join(raiz, 'e2e/antigo.spec.ts'), texto.replace('await a()\n})\n' + "test('comum'", 'await b()\n})\n' + "test('comum'"))
    expect(motivoDaDuracaoDoE2e(raiz, relatorioDoCaso(raiz, 'antigo.spec.ts', 'lento', 40_000, 90_000, 1))).toBeNull()
    const motivo = motivoDaDuracaoDoE2e(raiz, relatorioDoCaso(raiz, 'antigo.spec.ts', 'lento', 46_000, 90_000, 1))
    expect(motivo).toContain('e2e/antigo.spec.ts:1 (chromebook) levou 46,0 s (limite 45,0 s)')
  })

  it('o caso movido para um spec novo leva o prazo que tinha no HEAD, e o test.slow() posto agora num caso que o HEAD não tinha não conta', () => {
    const raiz = repositorioComCasoLento()
    writeFileSync(join(raiz, 'e2e/movido.spec.ts'), ["test('lento', async () => {", '  test.slow()', '})', "test('estreante', async () => {", '  test.slow()', '})', ''].join('\n'))
    expect(motivoDaDuracaoDoE2e(raiz, relatorioDoCaso(raiz, 'movido.spec.ts', 'lento', 40_000, 90_000, 1))).toBeNull()
    const motivo = motivoDaDuracaoDoE2e(raiz, relatorioDoCaso(raiz, 'movido.spec.ts', 'estreante', 20_000, 90_000, 4))
    expect(motivo).toContain('e2e/movido.spec.ts:4 (chromebook) levou 20,0 s (limite 15,0 s)')
  })

  describe('o caso retitulado (RF11): o título novo leva o prazo do caso de corpo idêntico', () => {
    const retitular = (raiz: string, de: string, para: string, arquivo = 'e2e/antigo.spec.ts') =>
      writeFileSync(join(raiz, arquivo), readFileSync(join(raiz, arquivo), 'utf8').replace(`test('${de}'`, `test('${para}'`))

    it('título novo e corpo idêntico ao do HEAD com test.slow() herda os 90 s: 40 s cabem e 46 s não', () => {
      const raiz = repositorioComCasoLento()
      retitular(raiz, 'lento', 'lento com outro nome')
      expect(prazosDoHead(raiz).get('lento com outro nome')).toBe(90_000)
      expect(motivoDaDuracaoDoE2e(raiz, relatorioDoCaso(raiz, 'antigo.spec.ts', 'lento com outro nome', 40_000, 90_000, 1))).toBeNull()
      const motivo = motivoDaDuracaoDoE2e(raiz, relatorioDoCaso(raiz, 'antigo.spec.ts', 'lento com outro nome', 46_000, 90_000, 1))
      expect(motivo).toContain('e2e/antigo.spec.ts:1 (chromebook) levou 46,0 s (limite 45,0 s)')
    })

    it('lê a árvore como ela está: spec novo fora do git conta, spec apagado, ignorado ou que não é *.spec.ts não derruba nem se mistura', () => {
      const raiz = repositorioComCasoLento()
      writeFileSync(join(raiz, 'e2e/apagado.spec.ts'), ["test('apagado', async () => {", '  await z()', '})', ''].join('\n'))
      git(raiz, 'add', '.')
      git(raiz, 'commit', '-q', '-m', 'apagado')
      rmSync(join(raiz, 'e2e/apagado.spec.ts'))
      // Os dois com o corpo do caso lento: se algum fosse lido como caso da árvore, o corpo teria duas cópias.
      const corpo = ["test('só no ajudante', async () => {", '  test.slow()', '  await a()', '})', ''].join('\n')
      mkdirSync(join(raiz, 'e2e/support'))
      writeFileSync(join(raiz, 'e2e/support/ajudante.ts'), corpo)
      writeFileSync(join(raiz, '.gitignore'), 'e2e/ignorado.spec.ts\n')
      writeFileSync(join(raiz, 'e2e/ignorado.spec.ts'), corpo.replace('só no ajudante', 'ignorado'))
      // O caso muda de nome e de arquivo, e o arquivo novo ainda está fora do git.
      writeFileSync(join(raiz, 'e2e/antigo.spec.ts'), ["test('comum', async () => {", '  await a()', '})', ''].join('\n'))
      writeFileSync(join(raiz, 'e2e/movido.spec.ts'), ["test('lento no arquivo novo', async () => {", '  test.slow()', '  await a()', '})', ''].join('\n'))
      expect(prazosDoHead(raiz).get('lento no arquivo novo')).toBe(90_000)
    })

    it('as pontas em branco não mudam o corpo: o último caso do spec, que perde o título e ganha linhas em branco no fim, ainda herda os 90 s', () => {
      const raiz = repositorioComCasoLento()
      writeFileSync(join(raiz, 'e2e/ultimo.spec.ts'), ["test('último lento', async () => {", '  test.slow()', '  await ultimo()', '})', ''].join('\n'))
      git(raiz, 'add', '.')
      git(raiz, 'commit', '-q', '-m', 'último')
      writeFileSync(join(raiz, 'e2e/ultimo.spec.ts'), ["test('último lento com outro nome', async () => {", '  test.slow()', '  await ultimo()', '})', '', '', ''].join('\n'))
      expect(prazosDoHead(raiz).get('último lento com outro nome')).toBe(90_000)
    })

    it('só mudar um comentário do corpo conta como corpo idêntico: o título novo herda os 90 s', () => {
      const raiz = repositorioComCasoLento()
      writeFileSync(join(raiz, 'e2e/comentado.spec.ts'), ["test('comentado lento', async () => {", '  test.slow()', '  // a primeira nota', '  await comentado()', '})', ''].join('\n'))
      git(raiz, 'add', '.')
      git(raiz, 'commit', '-q', '-m', 'comentado')
      writeFileSync(
        join(raiz, 'e2e/comentado.spec.ts'),
        ["test('comentado lento com outro nome', async () => {", '  test.slow()', '  // outra nota, bem mais comprida que a primeira', '  await comentado()', '})', ''].join('\n'),
      )
      expect(prazosDoHead(raiz).get('comentado lento com outro nome')).toBe(90_000)
    })

    it('título novo e corpo mudado não herda: o test.slow() do caso velho não cobre o que mudou', () => {
      const raiz = repositorioComCasoLento()
      const texto = readFileSync(join(raiz, 'e2e/antigo.spec.ts'), 'utf8')
      writeFileSync(join(raiz, 'e2e/antigo.spec.ts'), texto.replace("test('lento'", "test('lento mudado'").replace('  await a()\n})\ntest(\'comum', "  await b()\n})\ntest('comum"))
      expect(prazosDoHead(raiz).has('lento mudado')).toBe(false)
      const motivo = motivoDaDuracaoDoE2e(raiz, relatorioDoCaso(raiz, 'antigo.spec.ts', 'lento mudado', 20_000, 90_000, 1))
      expect(motivo).toContain('e2e/antigo.spec.ts:1 (chromebook) levou 20,0 s (limite 15,0 s)')
    })

    it('dois corpos iguais no HEAD: nenhum herda, nem quando um deles sai da árvore', () => {
      const raiz = repositorioComCasoLento()
      writeFileSync(join(raiz, 'e2e/gemeo.spec.ts'), ["test('gêmeo lento', async () => {", '  test.slow()', '  await a()', '})', ''].join('\n'))
      git(raiz, 'add', '.')
      git(raiz, 'commit', '-q', '-m', 'gêmeo')
      retitular(raiz, 'lento', 'lento com outro nome')
      expect(prazosDoHead(raiz).has('lento com outro nome')).toBe(false)
      expect(motivoDaDuracaoDoE2e(raiz, relatorioDoCaso(raiz, 'antigo.spec.ts', 'lento com outro nome', 20_000, 90_000, 1))).toContain('limite 15,0 s')
      // O gêmeo que sai de vez da árvore também não faz do que ficou o dono do corpo: o HEAD ainda tinha dois.
      rmSync(join(raiz, 'e2e/gemeo.spec.ts'))
      expect(prazosDoHead(raiz).has('lento com outro nome')).toBe(false)
    })

    it('o corpo copiado para um caso novo, com o título velho ainda lá, não herda; nem duas cópias do corpo de um que sumiu', () => {
      const raiz = repositorioComCasoLento()
      writeFileSync(join(raiz, 'e2e/copia.spec.ts'), ["test('cópia do lento', async () => {", '  test.slow()', '  await a()', '})', ''].join('\n'))
      expect(prazosDoHead(raiz).has('cópia do lento')).toBe(false)
      expect(motivoDaDuracaoDoE2e(raiz, relatorioDoCaso(raiz, 'copia.spec.ts', 'cópia do lento', 20_000, 90_000, 1))).toContain('limite 15,0 s')
      // O velho muda de nome e a cópia aparece junto: são dois corpos iguais na árvore, e não dá para dizer qual é o retitulado.
      retitular(raiz, 'lento', 'lento com outro nome')
      expect(prazosDoHead(raiz).has('lento com outro nome')).toBe(false)
      expect(prazosDoHead(raiz).has('cópia do lento')).toBe(false)
    })
  })

  it('test.slow() posto agora num caso que o HEAD tinha sem prazo não aumenta o limite', () => {
    const raiz = repositorioComCasoLento()
    const texto = readFileSync(join(raiz, 'e2e/antigo.spec.ts'), 'utf8')
    writeFileSync(join(raiz, 'e2e/antigo.spec.ts'), texto.replace("test('comum', async () => {\n", "test('comum', async () => {\n  test.slow()\n"))
    expect(motivoDaDuracaoDoE2e(raiz, relatorioDoCaso(raiz, 'antigo.spec.ts', 'comum', 20_000, 90_000, 5))).toContain('levou 20,0 s (limite 15,0 s)')
  })

  it('sem o relatório, ou com ele ilegível, o portão reprova: não mediu nada', () => {
    const raiz = repositorioComSpec()
    expect(motivoDaDuracaoDoE2e(raiz, join(raiz, 'nao-existe.json'))).toContain('não deixou o relatório de duração')
    const quebrado = join(raiz, 'quebrado.json')
    writeFileSync(quebrado, '{ não é json')
    expect(motivoDaDuracaoDoE2e(raiz, quebrado)).toContain('não é um JSON legível')
  })
  // --- Só os nomes do mapa da onda (correção `2026-11-01-duracao-do-e2e-so-nomes-do-mapa`) ---

  const SEGUNDO = "test('segundo', async () => {\n  await a()\n  await b()\n  await c()"
  const ENTRADA = (campos: Record<string, string> = {}) => ({ tipo: 'simbolo', de: 'b', para: 'bb', linhaDoAnexo: 'inventario-web-e2e.md:1', ...campos })
  const ATE_O_TERCEIRO = "\n})\n\ntest('terceiro'"

  /**
   * O `repositorioComSpec` com `trocasNoHead` já commitadas e o mapa da onda (`tools/renomear/mapas/11.json`) escrito: fora do git, como a
   * onda em curso o tem, ou commitado (`mapaNoHead`), que é o mapa de uma onda que já passou.
   */
  function repositorioComMapa(entradas: unknown[], opcoes: { trocasNoHead?: [string, string][]; mapaNoHead?: boolean } = {}): string {
    const raiz = repositorioComSpec()
    let texto = readFileSync(join(raiz, ESPEC), 'utf8')
    for (const [de, para] of opcoes.trocasNoHead ?? []) texto = trocarOuFalhar(texto, de, para)
    writeFileSync(join(raiz, ESPEC), texto)
    mkdirSync(join(raiz, 'tools/renomear/mapas'), { recursive: true })
    writeFileSync(join(raiz, 'tools/renomear/mapas/11.json'), JSON.stringify({ linha: true, entradas }))
    git(raiz, 'add', opcoes.mapaNoHead === true ? '.' : 'e2e')
    git(raiz, 'commit', '-q', '--allow-empty', '-m', 'base')
    return raiz
  }

  function trocarNaArvore(raiz: string, trocas: [string, string][]): void {
    let texto = readFileSync(join(raiz, ESPEC), 'utf8')
    for (const [de, para] of trocas) texto = trocarOuFalhar(texto, de, para)
    writeFileSync(join(raiz, ESPEC), texto)
  }

  /** O `segundo` com o `b` do mapa já trocado por `bb`, e o que mais a troca pedir. */
  const renomeado = (...trocas: [string, string][]): [string, string] => {
    let novo = SEGUNDO.replace('await b()', 'await bb()')
    for (const [de, para] of trocas) novo = trocarOuFalhar(novo, de, para)
    return [SEGUNDO, novo]
  }

  const AINDA_LENTO = 'e2e/material.spec.ts:7 (celular) levou 19,0 s'

  it('só os nomes do mapa da onda mudam: o caso não conta como alterado e a régua passa', () => {
    const raiz = repositorioComMapa([ENTRADA()])
    trocarNaArvore(raiz, [renomeado()])
    expect(git(raiz, 'diff', '--stat', 'HEAD')).toContain(ESPEC)
    expect(motivoDaDuracaoDoE2e(raiz, relatorioComOSegundo(raiz, 'segundo'))).toBeNull()
  })

  it('o nome mais longo quebra a chamada em linhas e põe a vírgula final, como o prettier: o caso continua isento', () => {
    const raiz = repositorioComMapa([ENTRADA({ para: 'carregarSemRedeLentaDoPerfil' })], {
      trocasNoHead: [[`  await b()\n  await c()${ATE_O_TERCEIRO}`, `  await b(alfa, beta)\n  await c()${ATE_O_TERCEIRO}`]],
    })
    trocarNaArvore(raiz, [['  await a()\n  await b(alfa, beta)', '  await a()\n  await carregarSemRedeLentaDoPerfil(\n    alfa,\n    beta,\n  )']])
    expect(motivoDaDuracaoDoE2e(raiz, relatorioComOSegundo(raiz, 'segundo', 17))).toBeNull()
  })

  /**
   * O `segundo` (o caso lento, no `test(` da linha 7) com o corpo à escolha, uma linha por item. O terceiro caso desce as linhas que o corpo
   * a mais tem sobre as três de sempre. Os testes de leitura do trecho (modelo, regex) escrevem aqui, no caso que o relatório mede, e não no
   * `primeiro`: erro de leitura que desalinha HEAD e árvore do mesmo jeito só aparece quando o texto trocado vem depois do erro.
   */
  const segundoCom = (...corpo: string[]): string => `test('segundo', async () => {\n${corpo.map((linha) => `  ${linha}`).join('\n')}`
  const linhaDoTerceiro = (corpo: string[]): number => 13 + corpo.length - 3

  it('o nome do mapa dentro de um modelo de texto troca só na expressão, e o que vem depois do modelo continua lido', () => {
    // O `}` do `if`, aberto antes do modelo, não pode ser tomado por continuação dele: o `await b()` que vem depois tem de ser lido como código.
    const corpo = (nome: string) => ['if (x) {', '  await a(`b ${' + nome + '}`)', '}', `await ${nome}()`, 'await c()']
    const raiz = repositorioComMapa([ENTRADA()], { trocasNoHead: [[SEGUNDO, segundoCom(...corpo('b'))]] })
    trocarNaArvore(raiz, [[segundoCom(...corpo('b')), segundoCom(...corpo('bb'))]])
    expect(motivoDaDuracaoDoE2e(raiz, relatorioComOSegundo(raiz, 'segundo', linhaDoTerceiro(corpo('b'))))).toBeNull()
  })

  it('a expressão regular literal com aspa não engole o nome do mapa que vem depois dela na linha', () => {
    const corpo = (nome: string) => ['await a()', `await a(/['"]/, ${nome})`, 'await c()']
    const raiz = repositorioComMapa([ENTRADA()], { trocasNoHead: [[SEGUNDO, segundoCom(...corpo('b'))]] })
    trocarNaArvore(raiz, [[segundoCom(...corpo('b')), segundoCom(...corpo('bb'))]])
    expect(motivoDaDuracaoDoE2e(raiz, relatorioComOSegundo(raiz, 'segundo'))).toBeNull()
  })

  it('o nome trocado não está no mapa: o caso continua medido', () => {
    const raiz = repositorioComMapa([ENTRADA()])
    trocarNaArvore(raiz, [[SEGUNDO, SEGUNDO.replace('await b()', 'await zz()')]])
    expect(motivoDaDuracaoDoE2e(raiz, relatorioComOSegundo(raiz, 'segundo'))).toContain(AINDA_LENTO)
  })

  it('o nome do mapa mais uma linha de código: o caso continua medido', () => {
    const raiz = repositorioComMapa([ENTRADA()])
    trocarNaArvore(raiz, [renomeado(['await c()', 'await d()'])])
    expect(motivoDaDuracaoDoE2e(raiz, relatorioComOSegundo(raiz, 'segundo'))).toContain(AINDA_LENTO)
  })

  it('o objeto dentro de um modelo de texto não fecha o modelo: o nome do mapa depois dele continua lido como código', () => {
    // O `}` do objeto `{ k: 1 }` tem a `{` aberta dentro do `${}`; sem contar essa `{`, o `}` dele seria lido como o fim da expressão e o `b` que vem depois, na mesma expressão, viraria texto.
    const corpo = (nome: string) => ['await a(`x ${f({ k: 1 }, ' + nome + ')} y`)', `await ${nome}()`, 'await c()']
    const raiz = repositorioComMapa([ENTRADA()], { trocasNoHead: [[SEGUNDO, segundoCom(...corpo('b'))]] })
    trocarNaArvore(raiz, [[segundoCom(...corpo('b')), segundoCom(...corpo('bb'))]])
    expect(motivoDaDuracaoDoE2e(raiz, relatorioComOSegundo(raiz, 'segundo'))).toBeNull()
  })

  it('a barra que divide não abre expressão regular: o nome do mapa depois dela é trocado', () => {
    const corpo = (nome: string) => ['await a()', `await a(x / ${nome})`, 'await c()']
    const raiz = repositorioComMapa([ENTRADA()], { trocasNoHead: [[SEGUNDO, segundoCom(...corpo('b'))]] })
    trocarNaArvore(raiz, [[segundoCom(...corpo('b')), segundoCom(...corpo('bb'))]])
    expect(motivoDaDuracaoDoE2e(raiz, relatorioComOSegundo(raiz, 'segundo'))).toBeNull()
  })

  it('a expressão regular que começa com = é uma só: o nome do mapa dentro dela não é identificador', () => {
    const raiz = repositorioComMapa([ENTRADA()], { trocasNoHead: [[SEGUNDO, segundoCom('await a()', 'await a(/=b/)', 'await c()')]] })
    trocarNaArvore(raiz, [[segundoCom('await a()', 'await a(/=b/)', 'await c()'), segundoCom('await a()', 'await a(/=bb/)', 'await c()')]])
    expect(motivoDaDuracaoDoE2e(raiz, relatorioComOSegundo(raiz, 'segundo'))).toContain(AINDA_LENTO)
  })

  describe('mapa que não se lê: a régua só perde a isenção, e não quebra', () => {
    const comMapa = (conteudo: string): string => {
      const raiz = repositorioComMapa([])
      writeFileSync(join(raiz, 'tools/renomear/mapas/11.json'), conteudo)
      trocarNaArvore(raiz, [renomeado()])
      return raiz
    }

    it('JSON quebrado', () => {
      const raiz = comMapa('{ não é json')
      expect(motivoDaDuracaoDoE2e(raiz, relatorioComOSegundo(raiz, 'segundo'))).toContain(AINDA_LENTO)
    })

    it('entradas que é objeto, e não lista', () => {
      // Prova só o resultado (sem isenção, o caso fica medido): quem mostra que o mapa é lido é o vizinho, 'entrada que não é objeto é ignorada, e a boa ao lado dela vale'.
      const raiz = comMapa(JSON.stringify({ linha: true, entradas: { tipo: 'simbolo', de: 'b', para: 'bb' } }))
      expect(motivoDaDuracaoDoE2e(raiz, relatorioComOSegundo(raiz, 'segundo'))).toContain(AINDA_LENTO)
    })

    it('entrada que não é objeto é ignorada, e a boa ao lado dela vale', () => {
      const raiz = comMapa(JSON.stringify({ linha: true, entradas: [null, 3, 'b', ENTRADA()] }))
      expect(motivoDaDuracaoDoE2e(raiz, relatorioComOSegundo(raiz, 'segundo'))).toBeNull()
    })
  })

  it('o nome do mapa e uma linha a mais no fim do caso: o caso cresceu e continua medido', () => {
    // A linha entra depois do `})` do caso e antes do `test(` seguinte, onde o trecho do caso termina: os tokens do HEAD são o começo dos da árvore.
    const raiz = repositorioComMapa([ENTRADA()])
    trocarNaArvore(raiz, [renomeado(), [ATE_O_TERCEIRO, "\n})\n\nawait depois()\n\ntest('terceiro'"]])
    expect(motivoDaDuracaoDoE2e(raiz, relatorioComOSegundo(raiz, 'segundo', 15))).toContain(AINDA_LENTO)
  })

  it('palavra-chave do mapa não é identificador: o caso continua medido', () => {
    const raiz = repositorioComMapa([ENTRADA({ de: 'async', para: 'asincrono' })])
    trocarNaArvore(raiz, [["test('segundo', async () => {", "test('segundo', asincrono () => {"]])
    expect(motivoDaDuracaoDoE2e(raiz, relatorioComOSegundo(raiz, 'segundo'))).toContain(AINDA_LENTO)
  })

  it('o nome antigo trocado dentro de um texto não é rename do mapa: o caso continua medido', () => {
    const raiz = repositorioComMapa([ENTRADA()], { trocasNoHead: [[`  await a()\n  await b()\n  await c()${ATE_O_TERCEIRO}`, `  await a('b')\n  await b()\n  await c()${ATE_O_TERCEIRO}`]] })
    trocarNaArvore(raiz, [["await a('b')\n  await b()", "await a('bb')\n  await bb()"]])
    expect(motivoDaDuracaoDoE2e(raiz, relatorioComOSegundo(raiz, 'segundo'))).toContain(AINDA_LENTO)
  })

  it('o mesmo rename com o mapa já no HEAD não isenta nada: é de uma onda que passou', () => {
    const raiz = repositorioComMapa([ENTRADA()], { mapaNoHead: true })
    trocarNaArvore(raiz, [renomeado()])
    expect(motivoDaDuracaoDoE2e(raiz, relatorioComOSegundo(raiz, 'segundo'))).toContain(AINDA_LENTO)
  })

  it('o mapa do HEAD que a onda alterou na árvore vale como o da onda em curso', () => {
    const raiz = repositorioComMapa([ENTRADA({ de: 'x', para: 'y' })], { mapaNoHead: true })
    writeFileSync(join(raiz, 'tools/renomear/mapas/11.json'), JSON.stringify({ linha: true, entradas: [ENTRADA()] }))
    trocarNaArvore(raiz, [renomeado()])
    expect(motivoDaDuracaoDoE2e(raiz, relatorioComOSegundo(raiz, 'segundo'))).toBeNull()
  })

  it('entrada que não é símbolo não isenta: arquivo, pasta e pacote renomeiam caminho, não o identificador do caso', () => {
    const raiz = repositorioComMapa([ENTRADA({ tipo: 'arquivo' })])
    trocarNaArvore(raiz, [renomeado()])
    expect(motivoDaDuracaoDoE2e(raiz, relatorioComOSegundo(raiz, 'segundo'))).toContain(AINDA_LENTO)
  })

  it('sem mapa da onda a isenção não existe', () => {
    const raiz = repositorioComSpec()
    trocarNaArvore(raiz, [renomeado()])
    expect(motivoDaDuracaoDoE2e(raiz, relatorioComOSegundo(raiz, 'segundo'))).toContain(AINDA_LENTO)
  })

  it('sem mapa da onda, mudar só o espaço do caso também não o tira da régua', () => {
    const raiz = repositorioComSpec()
    trocarNaArvore(raiz, [[`  await b()\n  await c()${ATE_O_TERCEIRO}`, `  await  b()\n  await c()${ATE_O_TERCEIRO}`]])
    expect(motivoDaDuracaoDoE2e(raiz, relatorioComOSegundo(raiz, 'segundo'))).toContain(AINDA_LENTO)
  })

  it('o mapa que dá dois nomes novos ao mesmo nome antigo isenta o caso que usa qualquer um deles', () => {
    const raiz = repositorioComMapa([ENTRADA({ para: 'outro' }), ENTRADA()])
    trocarNaArvore(raiz, [renomeado()])
    expect(motivoDaDuracaoDoE2e(raiz, relatorioComOSegundo(raiz, 'segundo'))).toBeNull()
    trocarNaArvore(raiz, [['await bb()', 'await outro()']])
    expect(motivoDaDuracaoDoE2e(raiz, relatorioComOSegundo(raiz, 'segundo'))).toBeNull()
    trocarNaArvore(raiz, [['await outro()', 'await terceiro()']])
    expect(motivoDaDuracaoDoE2e(raiz, relatorioComOSegundo(raiz, 'segundo'))).toContain(AINDA_LENTO)
  })

  it('o nome local homônimo de um nome que o mapa troca só noutro arquivo fica como está: o caso continua isento', () => {
    // Como `secao` em `e2e/lista-da-turma.spec.ts:214`: o mapa troca `b` só no símbolo de `e2e/support/gallery.ts`, e o caso tem um `b` próprio.
    const raiz = repositorioComMapa([ENTRADA({ arquivo: 'e2e/support/gallery.ts' }), ENTRADA({ de: 'a', para: 'aa' })])
    trocarNaArvore(raiz, [[SEGUNDO, SEGUNDO.replace('await a()', 'await aa()')]])
    expect(motivoDaDuracaoDoE2e(raiz, relatorioComOSegundo(raiz, 'segundo'))).toBeNull()
  })

  it('o token da árvore que não é o do HEAD nem um nome que o mapa dá àquele nome continua medido', () => {
    // O `bb` é um `para` do mapa, mas de `b`: na posição do `a` do HEAD ele não vale.
    const raiz = repositorioComMapa([ENTRADA(), ENTRADA({ de: 'a', para: 'aa' })])
    trocarNaArvore(raiz, [[SEGUNDO, SEGUNDO.replace('await a()', 'await bb()')]])
    expect(motivoDaDuracaoDoE2e(raiz, relatorioComOSegundo(raiz, 'segundo'))).toContain(AINDA_LENTO)
  })

  // --- Título de modelo (`${}`): o par pela linha do `test(` ---

  /** Um spec com um caso de título de modelo no `test(` da linha 2 (o relatório o dá em `modelo 1`) e o corpo à escolha. */
  const specDeModelo = (titulo: string, corpo: string[], antes: string[] = []): string =>
    ["import { test } from '@playwright/test'", ...antes, `test(\`${titulo}\`, async () => {`, ...corpo.map((linha) => `  ${linha}`), '})', ''].join('\n')

  /** O repositório cujo único spec é o `specDoHead`, o mapa da onda escrito fora do git e o relatório com o caso de modelo na linha `linha`, a 19 s. */
  function repositorioComModelo(entradas: unknown[], specDoHead: string): string {
    const raiz = repositorioComMapa(entradas)
    writeFileSync(join(raiz, ESPEC), specDoHead)
    git(raiz, 'commit', '-q', '-am', 'modelo')
    return raiz
  }

  const relatorioDoModelo = (raiz: string, linha = 2): string => {
    const caminho = join(raiz, 'modelo.json')
    writeFileSync(caminho, JSON.stringify(relatorioDe({ linha, titulo: 'modelo 1', projeto: 'celular', duracoes: [19_000] })))
    return caminho
  }
  const MODELO_LENTO = 'e2e/material.spec.ts:2 (celular) levou 19,0 s'

  it('título de modelo e corpo só com nomes do mapa: o caso é isento e o portão o lista', () => {
    const raiz = repositorioComModelo([ENTRADA()], specDeModelo('modelo ${b}', ['await a()', 'await b()']))
    writeFileSync(join(raiz, ESPEC), specDeModelo('modelo ${bb}', ['await a()', 'await bb()']))
    expect(motivoDaDuracaoDoE2e(raiz, relatorioDoModelo(raiz))).toBeNull()
    expect(casosIsentosPorSoRename(raiz, relatorioDoModelo(raiz)).map((isento) => [isento.arquivo, isento.linha, isento.duracaoMs])).toEqual([[ESPEC, 2, 19_000]])
  })

  it('título de modelo com a parte literal mudada continua medido', () => {
    const raiz = repositorioComModelo([ENTRADA()], specDeModelo('modelo ${b}', ['await a()', 'await b()']))
    writeFileSync(join(raiz, ESPEC), specDeModelo('modelo novo ${bb}', ['await a()', 'await bb()']))
    expect(motivoDaDuracaoDoE2e(raiz, relatorioDoModelo(raiz))).toContain(MODELO_LENTO)
  })

  it('título de modelo com a expressão trocada por um nome fora do mapa continua medido', () => {
    const raiz = repositorioComModelo([ENTRADA()], specDeModelo('modelo ${b}', ['await a()', 'await b()']))
    writeFileSync(join(raiz, ESPEC), specDeModelo('modelo ${zz}', ['await a()', 'await bb()']))
    expect(motivoDaDuracaoDoE2e(raiz, relatorioDoModelo(raiz))).toContain(MODELO_LENTO)
  })

  it('título de modelo repetido no HEAD não tem par: o caso continua medido', () => {
    const doisNoHead = `${specDeModelo('modelo ${b}', ['await a()', 'await b()'])}${specDeModelo('modelo ${b}', ['await outra()', 'await b()']).split('\n').slice(1).join('\n')}`
    const raiz = repositorioComModelo([ENTRADA()], doisNoHead)
    // A árvore fica com um caso só, o primeiro, com título e corpo trocados pelo mapa: o título dele alcança os dois casos do HEAD.
    writeFileSync(join(raiz, ESPEC), specDeModelo('modelo ${bb}', ['await a()', 'await bb()']))
    expect(motivoDaDuracaoDoE2e(raiz, relatorioDoModelo(raiz))).toContain(MODELO_LENTO)
  })

  it('título de modelo copiado na árvore não tem par: os dois continuam medidos', () => {
    const raiz = repositorioComModelo([ENTRADA()], specDeModelo('modelo ${b}', ['await a()', 'await b()']))
    const copia = specDeModelo('modelo ${bb}', ['await a()', 'await bb()'])
    writeFileSync(join(raiz, ESPEC), `${copia}${copia.split('\n').slice(1).join('\n')}`)
    expect(motivoDaDuracaoDoE2e(raiz, relatorioDoModelo(raiz))).toContain(MODELO_LENTO)
  })

  it('o comentário de bloco de várias linhas antes do caso não desloca a linha que o relatório dá', () => {
    const nota = ['/* nota', '   em três', '   linhas */']
    const raiz = repositorioComModelo([ENTRADA()], specDeModelo('modelo ${b}', ['await a()', 'await b()'], nota))
    writeFileSync(join(raiz, ESPEC), specDeModelo('modelo ${bb}', ['await a()', 'await bb()'], nota))
    expect(motivoDaDuracaoDoE2e(raiz, relatorioDoModelo(raiz, 5))).toBeNull()
  })

  it('cópia do título de modelo com o nome do mapa trocado num dos dois: o caso novo continua medido', () => {
    // O original fica como estava (o homônimo local da ampliação (a)); o caso novo, com o nome do mapa, entra acima dele. Os dois ligam ao mesmo caso do HEAD.
    const raiz = repositorioComModelo([ENTRADA()], specDeModelo('modelo ${b}', ['await a()', 'await b()']))
    const original = specDeModelo('modelo ${b}', ['await a()', 'await b()']).split('\n').slice(1).join('\n')
    writeFileSync(join(raiz, ESPEC), `${specDeModelo('modelo ${bb}', ['await a()', 'await bb()'])}${original}`)
    expect(motivoDaDuracaoDoE2e(raiz, relatorioDoModelo(raiz, 2))).toContain(MODELO_LENTO)
  })

  it('o comentário de bloco comprido depois do início do caso de modelo não desloca a linha dele', () => {
    // O comentário vem depois do `test(`, no corpo, e é mais longo que o resto da linha do `test(`: sem parar na primeira faixa depois do deslocamento, a linha calculada desce.
    const nota = ['/* uma nota comprida, em várias linhas,', '   que passa de longe do tamanho da linha do test(', '   e vai até aqui, bem depois do título */']
    const raiz = repositorioComModelo([ENTRADA()], specDeModelo('modelo ${b}', [...nota, 'await a()', 'await b()']))
    writeFileSync(join(raiz, ESPEC), specDeModelo('modelo ${bb}', [...nota, 'await a()', 'await bb()']))
    expect(motivoDaDuracaoDoE2e(raiz, relatorioDoModelo(raiz))).toBeNull()
  })

  it('o caso de título literal e o de título de modelo no mesmo spec acham cada um o seu par', () => {
    const spec = (nome: string) =>
      ["import { test } from '@playwright/test'", `test(\`modelo \${${nome}}\`, async () => {`, '  await a()', `  await ${nome}()`, '})', '', "test('literal', async () => {", `  await ${nome}()`, '})', ''].join('\n')
    const raiz = repositorioComModelo([ENTRADA()], spec('b'))
    writeFileSync(join(raiz, ESPEC), spec('bb'))
    const caminho = join(raiz, 'dois.json')
    writeFileSync(
      caminho,
      JSON.stringify(
        relatorioDe(
          { linha: 2, titulo: 'modelo 1', projeto: 'celular', duracoes: [19_000] },
          { linha: 7, titulo: 'literal', projeto: 'celular', duracoes: [19_000] },
        ),
      ),
    )
    expect(motivoDaDuracaoDoE2e(raiz, caminho)).toBeNull()
    expect(casosIsentosPorSoRename(raiz, caminho).map((isento) => isento.linha)).toEqual([2, 7])
  })

  it('o título literal que só troca de aspas, com o corpo igual, acha o par pelo título literal e sai da régua', () => {
    // Pelo caminho do título de modelo, `'literal'` e `"literal"` são tokens diferentes e o caso ficaria sem par, medido.
    const spec = (titulo: string) => ["import { test } from '@playwright/test'", `test(${titulo}, async () => {`, '  await a()', '})', ''].join('\n')
    const raiz = repositorioComModelo([], spec("'literal'"))
    writeFileSync(join(raiz, ESPEC), spec('"literal"'))
    const caminho = join(raiz, 'aspas.json')
    writeFileSync(caminho, JSON.stringify(relatorioDe({ linha: 2, titulo: 'literal', projeto: 'celular', duracoes: [19_000] })))
    expect(motivoDaDuracaoDoE2e(raiz, caminho)).toBeNull()
  })

  it('título de modelo e só o comentário do corpo mudam, sem mapa nenhum: o caso sai da régua pela exceção do comentário', () => {
    const raiz = repositorioComModelo([], specDeModelo('modelo ${b}', ['// nota antiga', 'await b()']))
    writeFileSync(join(raiz, ESPEC), specDeModelo('modelo ${b}', ['// nota nova', 'await b()']))
    expect(motivoDaDuracaoDoE2e(raiz, relatorioDoModelo(raiz))).toBeNull()
  })

  it('título de modelo e comentário do corpo mudam, mas o título trocou um nome do mapa: o caso sai pela exceção dos nomes e não pela do comentário', () => {
    const raiz = repositorioComModelo([ENTRADA()], specDeModelo('modelo ${b}', ['// nota antiga', 'await b()']))
    writeFileSync(join(raiz, ESPEC), specDeModelo('modelo ${bb}', ['// nota nova', 'await b()']))
    expect(casosIsentosPorSoRename(raiz, relatorioDoModelo(raiz)).map((isento) => isento.linha)).toEqual([2])
  })

  it('casosIsentosPorSoRename lista o caso isento que estava acima do limite, e só ele', () => {
    const raiz = repositorioComMapa([ENTRADA()])
    // O `primeiro` (2 s) também só mudou de nome: é isento, mas está abaixo do limite e não entra na lista.
    trocarNaArvore(raiz, [renomeado(), ["test('primeiro', async () => {\n  await a()\n  await b()", "test('primeiro', async () => {\n  await a()\n  await bb()"]])
    const isentos = casosIsentosPorSoRename(raiz, relatorioComOSegundo(raiz, 'segundo'))
    expect(isentos.map((isento) => [isento.arquivo, isento.linha, isento.projeto, isento.duracaoMs])).toEqual([[ESPEC, 7, 'celular', 19_000]])
    // O caso que só mudou de comentário sai da régua pela outra exceção e não entra na lista.
    const outra = repositorioComNotaNoSegundo()
    trocarANota(outra)
    expect(casosIsentosPorSoRename(outra, relatorioComOSegundo(outra, 'segundo'))).toEqual([])
    expect(casosIsentosPorSoRename(raiz, join(raiz, 'nao-existe.json'))).toEqual([])
  })
})

describe('as ligações que nenhuma função sozinha prova', () => {
  const ler = (arquivo: string) => readFileSync(join(raizRepositorio, arquivo), 'utf8')

  it('o playwright.config.ts monta os repórteres por relatoriosDoPlaywright, com a variável do portão', () => {
    const configuracao = ler('playwright.config.ts')
    expect(configuracao).toMatch(/reporter: relatoriosDoPlaywright\(process\.env\['CI'\] === 'true', process\.env\[VARIAVEL_DO_RELATORIO_DO_E2E\]\)/)
  })

  it('o portão da tarefa passa a variável só ao e2e e reprova pela duração antes das mutações', () => {
    const portao = ler('tools/processo/portao-local.ts')
    expect(portao).toMatch(/daTarefa && passo\.comando\.includes\('tools\/ci\/e2e\.ts'\) \? \{ \.\.\.ambiente, \[VARIAVEL_DO_RELATORIO_DO_E2E\]: relatorioDoE2e \}/)
    expect(portao).toMatch(/daTarefa && alvos\.e2e\.length > 0 \? motivoDaDuracaoDoE2e\(raiz, relatorioDoE2e\) : null/)
    // É a chamada que entrega a variável ao e2e, e o relatório da corrida anterior que sai antes dela: sem um dos dois o portão lê relatório velho.
    expect(portao).toContain('rodar(passo.comando, ambienteDoPasso(passo))')
    expect(portao).toMatch(/if \(daTarefa\) \{\n {2}rmSync\(relatorioDoE2e, \{ force: true \}\)/)
    expect(portao.indexOf('motivoDaDuracaoDoE2e(raiz, relatorioDoE2e)')).toBeLessThan(portao.indexOf('conferirMutacoesDoDocumento(raiz'))
  })

  it('o portão imprime os casos que a isenção de só nomes do mapa deixou passar, antes das mutações', () => {
    const portao = ler('tools/processo/portao-local.ts')
    expect(portao).toContain('casosIsentosPorSoRename(raiz, relatorioDoE2e)')
    expect(portao).toContain('Só rename na régua de duração')
    expect(portao.indexOf('casosIsentosPorSoRename(raiz, relatorioDoE2e)')).toBeLessThan(portao.indexOf('conferirMutacoesDoDocumento(raiz'))
  })

  it('o portão liga a sequência pura às suítes, aos serviços de job e às mutações de integração', () => {
    // `portao-local.ts` executa ao ser importado e não tem teste de unidade: o que ele entrega a `sequencia-do-portao.ts` só é
    // provado pelo texto. A ordem e o conteúdo da sequência são provados em `tools/processo/portao-local.test.ts`.
    const portao = ler('tools/processo/portao-local.ts')
    expect(portao).toContain("const suites = suitesDoPortao({ daTarefa, e2e: argumentos.includes('--e2e'), infra: argumentos.includes('--infra') })")
    expect(portao).toContain("const textoDoDocumento = documento ? readFileSync(join(raiz, documento), 'utf8') : null")
    expect(portao).toContain('const mutacoesDeIntegracao = textoDoDocumento !== null && mutacaoDeIntegracao(lerMutacoes(textoDoDocumento).mutacoes)')
    expect(portao).toContain(
      "const sequencia = sequenciaDoPortao(suites, { alvos, docker: ['docker', ...ARGUMENTOS_COMPOSE], servicosDeJob: servicosDeJob(), mutacoesDeIntegracao })",
    )
    expect(portao).toContain('if (documento && textoDoDocumento !== null) {')
    // O `stop` das mutações é um passo da sequência: ela e a leitura do documento vêm antes de qualquer mutação.
    expect(portao.indexOf('const mutacoesDeIntegracao')).toBeLessThan(portao.indexOf('const sequencia = sequenciaDoPortao'))
    expect(portao.indexOf('const sequencia = sequenciaDoPortao')).toBeLessThan(portao.indexOf('conferirMutacoesDoDocumento(raiz'))
  })
})

describe('textoDoHead: o arquivo como o HEAD o guarda', () => {
  it('dá o conteúdo commitado, e null para o arquivo que o HEAD não tem', () => {
    const conteudo = textoDoHead(raizRepositorio, 'tools/ci/duracao-do-e2e.ts')
    expect(conteudo).toContain('export const PRAZO_PADRAO_DO_CASO_DE_E2E_MS = 30_000')
    expect(textoDoHead(raizRepositorio, 'tools/ci/nao-existe.ts')).toBeNull()
  })
})
