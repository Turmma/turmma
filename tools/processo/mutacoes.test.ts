import { execFileSync, spawn, spawnSync } from 'node:child_process'
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { afterEach, describe, expect, it } from 'vitest'
import { VARIAVEL_DO_RELATORIO_DO_E2E } from '../ci/duracao-do-e2e.ts'
import { alternativasSemBloco, relatorioDasAlternativas } from './alternativas.ts'
import {
  alternativasDoDocumento,
  aplicarMutacao,
  argumentosDeVariasLinhas,
  casoFalhouNoRelatorio,
  avaliarMutacoes,
  comandoDoTeste,
  condicoesDaLinha,
  conferirMutacoes,
  conferirMutacoesDoDocumento,
  documentoDaTarefa,
  ehArquivoDeProducao,
  ehArquivoDoFaltando,
  exigenciaDeMutacao,
  falhaNaLinhaCerta,
  impressaoDasMutacoes,
  lerMutacoes,
  linhasAcrescentadas,
  linhasDeTemplateComScript,
  linhasNovasDaArvore,
  linhasSemBloco,
  MARCA_DO_SUPERVISOR,
  pedeReconstrucao,
  prazoDaMutada,
  prepararRelatorio,
  PROJETOS_DO_E2E,
  prosaSemBlocos,
  reconstruirDepoisDasMutacoes,
  relatorioDoFaltando,
  rodarCalado,
  SAIDA_DO_PRAZO,
  semMutacaoDeclarada,
  sinalAoGrupo,
  termosDaLinha,
  testTimeoutDaMutacao,
  testTimeoutDoCaso,
  testTimeoutDoProjeto,
  tipoDoTeste,
  type LinhaAcrescentada,
  type Mutacao,
  type Rodar,
} from './mutacoes.ts'

const CERCA = '```'

function bloco(...linhas: string[]): string {
  return [`${CERCA}mutacao`, ...linhas, CERCA].join('\n')
}

const REPOSITORIO = `export function acharPedido(escolaId: string, id: string) {
  return db
    .select()
    .from(pedidos)
    .where(and(
      eq(pedidos.escolaId, escolaId),
      eq(pedidos.id, id),
    ))
}

export function listarPedidos(escolaId: string) {
  return db.select().from(pedidos).where(and(
      eq(pedidos.escolaId, escolaId),
  ))
}
`

const DOCUMENTO = `# Tarefa 3.0

## Mutações

A cláusula de escopo de cada consulta.

${bloco(
  'arquivo: apps/api/src/pedidos.repository.ts',
  'teste: apps/api/test/pedidos.int.test.ts › a coordenação de outra escola não acha o pedido',
  '-   eq(pedidos.escolaId, escolaId),',
  '    eq(pedidos.id, id),',
)}

${bloco('arquivo: apps/web/src/Pedidos.tsx', 'teste: apps/web/src/Pedidos.test.tsx', '- if (pedidos.length === 0)', '+ if (false)')}

## Revisões
`

function mutacao(parcial: Partial<Mutacao> = {}): Mutacao {
  return { arquivo: 'apps/api/src/pedidos.repository.ts', teste: 'apps/api/test/pedidos.int.test.ts', caso: null, antes: ['eq(pedidos.escolaId, escolaId),', 'eq(pedidos.id, id),'], depois: ['eq(pedidos.id, id),'], ...parcial }
}

describe('ler os blocos de mutação do documento', () => {
  it('tira de cada bloco o arquivo, o teste com o caso, o trecho de hoje e o que fica; contexto entra nos dois lados', () => {
    const { mutacoes, erros } = lerMutacoes(DOCUMENTO)
    expect(erros).toEqual([])
    expect(mutacoes).toEqual([
      {
        arquivo: 'apps/api/src/pedidos.repository.ts',
        teste: 'apps/api/test/pedidos.int.test.ts',
        caso: 'a coordenação de outra escola não acha o pedido',
        antes: ['eq(pedidos.escolaId, escolaId),', 'eq(pedidos.id, id),'],
        depois: ['eq(pedidos.id, id),'],
      },
      { arquivo: 'apps/web/src/Pedidos.tsx', teste: 'apps/web/src/Pedidos.test.tsx', caso: null, antes: ['if (pedidos.length === 0)'], depois: ['if (false)'] },
    ])
  })

  it('bloco que não dá para conferir vira erro com o número dele, e não some', () => {
    const { mutacoes, erros } = lerMutacoes(
      [
        bloco('teste: a.test.ts', '- x'),
        bloco('arquivo: a.ts', '- x'),
        bloco('arquivo: a.ts', 'teste: a.test.ts', '  só contexto'),
        bloco('arquivo: a.ts', 'teste: a.test.ts', 'linha sem marca'),
        bloco('arquivo: a.ts', 'teste: a.test.ts', '- igual', '+ igual'),
        bloco('arquivo: a.ts', 'teste: a.test.ts', '- some'),
      ].join('\n\n'),
    )
    expect(mutacoes).toHaveLength(1)
    expect(erros).toEqual([
      'mutação 1: falta a linha "arquivo:"',
      'mutação 2: falta a linha "teste:"',
      'mutação 3: nenhuma linha começa com "-": a mutação precisa tirar ou trocar um trecho que existe',
      'mutação 4: linha "linha sem marca" não começa com "-", "+" nem espaço',
      'mutação 5: o que entra é igual ao que sai',
    ])
  })

  it('a linha "falha:" diz qual expect tem de cair: o trecho inteiro, com dois-pontos e parênteses, vai para a mutação; sem ela, a mutação não ganha o campo', () => {
    const { mutacoes, erros } = lerMutacoes(
      [
        bloco('arquivo: a.ts', 'teste: a.test.ts › um caso', "falha: not.toContain('insertAuditoria')", '- x', '+ y'),
        bloco('arquivo: a.ts', 'teste: a.test.ts', '- x', '+ y'),
        bloco('arquivo: a.ts', 'teste: a.test.ts', 'falha: expect(r.status): 404', '- x', '+ y'),
      ].join('\n\n'),
    )
    expect(erros).toEqual([])
    expect(mutacoes.map((m) => m.falha)).toEqual(["not.toContain('insertAuditoria')", undefined, 'expect(r.status): 404'])
    expect('falha' in (mutacoes[1] ?? {})).toBe(false)
    // O `falha:` entra na impressão dos blocos: trocar o trecho invalida o que o portão conferiu. (A trava de forma, `'falha' in`, acima, é a que
    // prova que o bloco sem a linha não ganha o campo; o `JSON.stringify` descarta `undefined`, e por isso a impressão não a distingue.)
    expect(impressaoDasMutacoes([mutacoes[0] as Mutacao])).not.toBe(impressaoDasMutacoes([{ ...(mutacoes[0] as Mutacao), falha: 'outro' }]))
  })

  it('"falha:" vazia ou depois do diff não é cabeçalho: vira erro, e não some', () => {
    const { erros } = lerMutacoes([bloco('arquivo: a.ts', 'teste: a.test.ts', '- x', 'falha: tarde')].join('\n\n'))
    expect(erros).toEqual(['mutação 1: linha "falha: tarde" não começa com "-", "+" nem espaço'])
  })

  it('documento sem bloco não tem mutação nem erro', () => {
    expect(lerMutacoes('## Mutações\n\n`a.ts` › função › cláusula → teste vermelho\n')).toEqual({ mutacoes: [], erros: [] })
  })
})

describe('aplicar a mutação ao arquivo', () => {
  it('tira a linha marcada e mantém o contexto, sem depender do recuo', () => {
    const resultado = aplicarMutacao(REPOSITORIO, mutacao())
    expect('mutado' in resultado && resultado.mutado).toBe(REPOSITORIO.replace('      eq(pedidos.escolaId, escolaId),\n      eq(pedidos.id, id),', '      eq(pedidos.id, id),'))
  })

  it('troca o trecho pelo que entra, no recuo do que saiu', () => {
    const resultado = aplicarMutacao('function f() {\n  if (a && b) {\n    return 1\n  }\n}\n', mutacao({ antes: ['if (a && b) {'], depois: ['if (a) {'] }))
    expect('mutado' in resultado && resultado.mutado).toBe('function f() {\n  if (a) {\n    return 1\n  }\n}\n')
  })

  it('recusa o trecho que não está mais no arquivo: a linha ficou velha', () => {
    const resultado = aplicarMutacao(REPOSITORIO, mutacao({ antes: ['eq(pedidos.turmaId, turmaId),'], depois: [] }))
    expect('recusa' in resultado && resultado.recusa).toMatch(/o trecho não está em apps\/api\/src\/pedidos\.repository\.ts/)
  })

  it('recusa o trecho que aparece duas vezes, e o contexto é o que desempata', () => {
    const ambigua = aplicarMutacao(REPOSITORIO, mutacao({ antes: ['eq(pedidos.escolaId, escolaId),'], depois: [] }))
    expect('recusa' in ambigua && ambigua.recusa).toMatch(/aparece 2 vezes.*linhas de contexto/)
    expect('mutado' in aplicarMutacao(REPOSITORIO, mutacao())).toBe(true)
  })
})

describe('o comando que roda o teste de uma mutação', () => {
  it('escolhe o projeto pelo caminho do teste', () => {
    expect(tipoDoTeste('apps/api/src/x.test.ts')).toBe('unidade')
    expect(tipoDoTeste('apps/web/src/Tela.test.tsx')).toBe('unidade')
    expect(tipoDoTeste('apps/api/test/x.int.test.ts')).toBe('integracao')
    expect(tipoDoTeste('infra/test/metricas.int.test.ts')).toBe('infra')
    // O teste do git hook roda contra um git de verdade, sem compose: projeto próprio, e o resto de `tools/` fica na integração.
    expect(tipoDoTeste('tools/processo/hook-git.int.test.ts')).toBe('processo')
    expect(tipoDoTeste('tools/guardas/gitleaks.int.test.ts')).toBe('integracao')
    expect(tipoDoTeste('e2e/areas.spec.ts')).toBe('e2e')
    expect(tipoDoTeste('docs/lgpd.md')).toBeNull()
  })

  it('unidade e integração rodam o arquivo no projeto dele, com o caso quando há', () => {
    expect(comandoDoTeste(mutacao({ caso: 'outra escola' }))).toEqual(['npx', 'vitest', 'run', '--project', 'integracao', 'apps/api/test/pedidos.int.test.ts', '-t', 'outra escola'])
    expect(comandoDoTeste(mutacao({ teste: 'apps/web/src/Tela.test.tsx' }))).toEqual(['npx', 'vitest', 'run', '--project', 'unidade', 'apps/web/src/Tela.test.tsx'])
    expect(comandoDoTeste(mutacao({ teste: 'tools/processo/hook-git.int.test.ts', caso: 'o PATH sem node' }))).toEqual(['npx', 'vitest', 'run', '--project', 'processo', 'tools/processo/hook-git.int.test.ts', '-t', 'o PATH sem node'])
    expect(comandoDoTeste(mutacao({ teste: 'README.md' }))).toBeNull()
  })

  it('mutação de fonte provada por e2e reconstrói a web; a de fixture do próprio e2e, não; e roda um projeto só', () => {
    const deTela = mutacao({ arquivo: 'apps/web/src/Tela.tsx', teste: 'e2e/areas.spec.ts', caso: 'o aluno acha' })
    expect(pedeReconstrucao(deTela)).toBe(true)
    expect(comandoDoTeste(deTela)).toEqual(['node', 'tools/ci/e2e.ts', '--manter-ambiente', 'e2e/areas.spec.ts', '--grep=o aluno acha', '--project=chromebook'])
    const deFixture = mutacao({ arquivo: 'e2e/support/seed.ts', teste: 'e2e/areas.spec.ts' })
    expect(pedeReconstrucao(deFixture)).toBe(false)
    expect(comandoDoTeste(deFixture)).toEqual(['npx', 'playwright', 'test', 'e2e/areas.spec.ts', '--project=chromebook'])
  })

  it('o projeto do e2e vem do bloco; sem a linha "projeto:", é o chromebook', () => {
    const escrito = (...cabecalho: string[]) =>
      lerMutacoes(bloco('arquivo: apps/web/src/Tela.tsx', 'teste: e2e/areas.spec.ts › o aluno acha', ...cabecalho, '- <Menu />', '+ <Nada />'))
    const doCelular = escrito('projeto: celular')
    expect(doCelular.erros).toEqual([])
    expect(doCelular.mutacoes[0]?.projeto).toBe('celular')
    expect(comandoDoTeste(doCelular.mutacoes[0] as Mutacao)).toEqual(['node', 'tools/ci/e2e.ts', '--manter-ambiente', 'e2e/areas.spec.ts', '--grep=o aluno acha', '--project=celular'])
    const semLinha = escrito()
    expect(semLinha.mutacoes[0]).not.toHaveProperty('projeto')
    expect(comandoDoTeste(semLinha.mutacoes[0] as Mutacao)).toContain('--project=chromebook')
    // Sem reconstrução (fixture do próprio e2e), o projeto também é o do bloco.
    expect(comandoDoTeste(mutacao({ arquivo: 'e2e/support/seed.ts', teste: 'e2e/areas.spec.ts', projeto: 'celular' }))).toEqual(['npx', 'playwright', 'test', 'e2e/areas.spec.ts', '--project=celular'])
  })

  it('a linha "projeto:" só vale em e2e e só com um projeto que o Playwright tem; o resto é erro do bloco', () => {
    const { mutacoes, erros } = lerMutacoes(
      [
        bloco('arquivo: a.ts', 'teste: e2e/a.spec.ts', 'projeto: tablet', '- x'),
        bloco('arquivo: a.ts', 'teste: apps/api/test/a.int.test.ts', 'projeto: celular', '- x'),
        bloco('arquivo: a.ts', 'teste: e2e/a.spec.ts', 'projeto: chromebook', '- x'),
        bloco('teste: e2e/a.spec.ts', 'projeto: tablet', '- x'),
      ].join('\n\n'),
    )
    // O primeiro erro do bloco é o que vale: projeto inválido não esconde a linha que falta.
    expect(erros).toEqual(['mutação 1: projeto "tablet" não existe (chromebook ou celular)', 'mutação 2: "projeto:" só vale para teste de e2e', 'mutação 4: falta a linha "arquivo:"'])
    expect(mutacoes.map((m) => m.projeto)).toEqual(['chromebook'])
  })

  it('os projetos que o bloco aceita são os do playwright.config.ts', () => {
    const configuracao = readFileSync(join(import.meta.dirname, '../../playwright.config.ts'), 'utf8')
    const projetos = [...configuracao.matchAll(/^\s*name: '([a-z]+)',/gm)].map((achado) => achado[1])
    expect([...PROJETOS_DO_E2E]).toEqual(projetos)
  })

  it('a mesma mutação em dois projetos tem cada uma a sua corrida limpa e a sua corrida mutada', () => {
    const raiz = mkdtempSync(join(tmpdir(), 'mutacoes-projeto-'))
    for (const [arquivo, conteudo] of Object.entries({ 'e2e/support/seed.ts': 'const menu = 1\n', 'e2e/areas.spec.ts': '// teste\n' })) {
      mkdirSync(dirname(join(raiz, arquivo)), { recursive: true })
      writeFileSync(join(raiz, arquivo), conteudo)
    }
    const base = { arquivo: 'e2e/support/seed.ts', teste: 'e2e/areas.spec.ts', antes: ['const menu = 1'], depois: ['const menu = 0'] }
    const corridas: string[] = []
    const avisos: string[] = []
    const resultados = conferirMutacoes(raiz, [mutacao({ ...base, projeto: 'celular' }), mutacao({ ...base, projeto: 'chromebook' })], (comando) => {
      const mutado = readFileSync(join(raiz, base.arquivo), 'utf8').includes('menu = 0')
      corridas.push(`${comando.at(-1) ?? ''}${mutado ? ' mutado' : ''}`)
      // A cláusula só importa no celular: lá o teste cai com ela fora, no computador continua verde.
      return !(mutado && comando.at(-1) === '--project=celular')
    }, (texto) => avisos.push(texto))
    expect(corridas).toEqual(['--project=celular', '--project=celular mutado', '--project=chromebook', '--project=chromebook mutado'])
    expect(resultados.map((resultado) => resultado.veredito)).toEqual(['vermelho', 'verde'])
    // O rótulo diz o projeto: as duas linhas não saem iguais, e dá para saber qual reprovou.
    expect(avisos[0]).toMatch(/^✓ .*\[celular\]: vermelho/)
    expect(avisos[1]).toMatch(/^✗ .*\[chromebook\]: o teste continuou verde/)
  })
})

describe('conferir as mutações: o teste tem de cair sem a cláusula, e o arquivo volta ao que era', () => {
  function arvore(): string {
    const raiz = mkdtempSync(join(tmpdir(), 'mutacoes-'))
    for (const [arquivo, conteudo] of Object.entries({ 'apps/api/src/pedidos.repository.ts': REPOSITORIO, 'apps/api/test/pedidos.int.test.ts': '// teste\n' })) {
      mkdirSync(dirname(join(raiz, arquivo)), { recursive: true })
      writeFileSync(join(raiz, arquivo), conteudo)
    }
    return raiz
  }
  const fonte = (raiz: string) => readFileSync(join(raiz, 'apps/api/src/pedidos.repository.ts'), 'utf8')

  it('vermelho com a cláusula fora é o que passa, e o teste vê o arquivo mutado', () => {
    const raiz = arvore()
    const vistos: boolean[] = []
    const resultados = conferirMutacoes(raiz, [mutacao()], () => {
      const mutado = !fonte(raiz).includes('.where(and(\n      eq(pedidos.escolaId, escolaId),\n      eq(pedidos.id, id),')
      vistos.push(mutado)
      return !mutado
    })
    expect(resultados.map((resultado) => resultado.veredito)).toEqual(['vermelho'])
    // Uma corrida limpa antes, uma mutada depois.
    expect(vistos).toEqual([false, true])
    expect(fonte(raiz)).toBe(REPOSITORIO)
  })

  it('teste que continua verde sem a cláusula reprova: falta o teste que a prove', () => {
    const raiz = arvore()
    const avisos: string[] = []
    const resultados = conferirMutacoes(raiz, [mutacao()], () => true, (texto) => avisos.push(texto))
    expect(resultados[0]).toMatchObject({ veredito: 'verde' })
    expect(avisos.join('')).toContain('continuou verde sem a cláusula')
    expect(fonte(raiz)).toBe(REPOSITORIO)
  })

  it('teste que já não passa limpo é recusado sem mutar nada: vermelho de antes não prova cláusula nenhuma', () => {
    const raiz = arvore()
    let corridas = 0
    const resultados = conferirMutacoes(raiz, [mutacao(), mutacao({ caso: null })], () => {
      corridas += 1
      return false
    })
    expect(resultados.map((resultado) => resultado.veredito)).toEqual(['recusada', 'recusada'])
    expect(resultados[0]?.motivo).toMatch(/não passa sem a mutação/)
    // A corrida limpa do mesmo teste e caso vale para as duas mutações.
    expect(corridas).toBe(1)
  })

  it('recusa arquivo e teste que não existem, e trecho que não está mais lá, sem rodar teste', () => {
    const raiz = arvore()
    let corridas = 0
    const resultados = conferirMutacoes(
      raiz,
      [mutacao({ arquivo: 'apps/api/src/nao-existe.ts' }), mutacao({ teste: 'apps/api/test/nao-existe.int.test.ts' }), mutacao({ antes: ['eq(pedidos.turmaId, turmaId),'], depois: [] })],
      () => {
        corridas += 1
        return true
      },
    )
    expect(resultados.map((resultado) => resultado.veredito)).toEqual(['recusada', 'recusada', 'recusada'])
    expect(corridas).toBe(0)
  })

  it('vermelho por erro de carga (sintaxe, módulo que não carrega, nenhum caso rodou) é recusado com o motivo, e o arquivo volta', () => {
    const raiz = arvore()
    const avisos: string[] = []
    let corridas = 0
    const resultados = conferirMutacoes(
      raiz,
      [mutacao()],
      () => {
        corridas += 1
        return corridas === 1 ? true : 'carga'
      },
      (texto) => avisos.push(texto),
    )
    expect(resultados.map((resultado) => resultado.veredito)).toEqual(['recusada'])
    expect(resultados[0]?.motivo).toMatch(/erro de carga/)
    expect(resultados[0]?.motivo).toMatch(/nenhum caso/)
    // O motivo não diz só "sintaxe": preparo que lançou e ambiente que não subiu caem aqui também.
    expect(resultados[0]?.motivo).toMatch(/preparo/)
    expect(resultados[0]?.motivo).toMatch(/ambiente/)
    expect(avisos.join('')).toMatch(/^✗ .*erro de carga/)
    expect(avisos.join('')).not.toContain('✓')
    expect(fonte(raiz)).toBe(REPOSITORIO)
  })

  it('o erro de carga na corrida limpa não é a mutação provada nem o teste verde: é o teste que não passa', () => {
    const raiz = arvore()
    const resultados = conferirMutacoes(raiz, [mutacao()], () => 'carga')
    expect(resultados.map((resultado) => resultado.veredito)).toEqual(['recusada'])
    expect(resultados[0]?.motivo).toMatch(/não passa sem a mutação/)
  })

  describe('"falha:" — o vermelho tem de ser o do expect que o bloco diz', () => {
    const FONTE_DO_TESTE = "it('caso', () => {\n  expect(1).toBe(1)\n  expect(lista)\n    .not.toContain('insertAuditoria')\n})\n"
    function arvoreComTeste(): string {
      const raiz = arvore()
      writeFileSync(join(raiz, 'apps/api/test/pedidos.int.test.ts'), FONTE_DO_TESTE)
      return raiz
    }

    it('a corrida mutada recebe o teste e o trecho; o relatório que acha o trecho na linha que caiu é vermelho, e a limpa não recebe nada', () => {
      const raiz = arvoreComTeste()
      const recebidos: unknown[] = []
      const resultados = conferirMutacoes(raiz, [mutacao({ falha: ".not.toContain('insertAuditoria')" })], (_comando, _prazo, _restaurar, falha) => {
        recebidos.push(falha)
        return falha === undefined
      })
      expect(resultados.map((resultado) => resultado.veredito)).toEqual(['vermelho'])
      expect(recebidos).toEqual([undefined, { teste: 'apps/api/test/pedidos.int.test.ts', trecho: ".not.toContain('insertAuditoria')" }])
    })

    it('o caso que caiu numa asserção anterior é recusado com a linha que caiu, e o arquivo volta', () => {
      const raiz = arvoreComTeste()
      const avisos: string[] = []
      const resultados = conferirMutacoes(
        raiz,
        [mutacao({ falha: ".not.toContain('insertAuditoria')" })],
        (_comando, _prazo, _restaurar, falha) => (falha === undefined ? true : { outra: 'linha 2: expect(1).toBe(1)' }),
        (texto) => avisos.push(texto),
      )
      expect(resultados.map((resultado) => resultado.veredito)).toEqual(['recusada'])
      expect(resultados[0]?.motivo).toMatch(/vermelho em outra asserção/)
      expect(resultados[0]?.motivo).toContain('linha 2: expect(1).toBe(1)')
      expect(resultados[0]?.motivo).toContain(".not.toContain('insertAuditoria')")
      expect(avisos.join('')).toMatch(/^✗ .*vermelho em outra asserção/)
      expect(avisos.join('')).not.toContain('✓')
      expect(fonte(raiz)).toBe(REPOSITORIO)
    })

    it('trecho que não existe no arquivo de teste é recusado antes de rodar qualquer corrida', () => {
      const raiz = arvoreComTeste()
      let corridas = 0
      const resultados = conferirMutacoes(raiz, [mutacao({ falha: ".not.toContain('nao-existe')" })], () => {
        corridas += 1
        return true
      })
      expect(resultados.map((resultado) => resultado.veredito)).toEqual(['recusada'])
      expect(resultados[0]?.motivo).toMatch(/"falha:"/)
      expect(resultados[0]?.motivo).toContain("nao-existe")
      expect(corridas).toBe(0)
      expect(fonte(raiz)).toBe(REPOSITORIO)
    })

    it('sem a linha, nada muda: a corrida não recebe trecho, e o vermelho de qualquer caso vale', () => {
      const raiz = arvoreComTeste()
      const recebidos: unknown[] = []
      const resultados = conferirMutacoes(raiz, [mutacao()], (_comando, _prazo, _restaurar, falha) => {
        recebidos.push(falha)
        return recebidos.length === 1
      })
      expect(resultados.map((resultado) => resultado.veredito)).toEqual(['vermelho'])
      expect(recebidos).toEqual([undefined, undefined])
    })
  })

  it('restaura o arquivo mesmo quando a corrida do teste estoura', () => {
    const raiz = arvore()
    let corridas = 0
    expect(() =>
      conferirMutacoes(raiz, [mutacao()], () => {
        corridas += 1
        if (corridas === 2) throw new Error('o processo do teste morreu')
        return true
      }),
    ).toThrow(/morreu/)
    expect(fonte(raiz)).toBe(REPOSITORIO)
  })
})

describe('o carimbo vale para as mutações como estão escritas agora', () => {
  const documento = 'tasks/prd-x/3_task.md'
  const { mutacoes } = lerMutacoes(DOCUMENTO)
  const carimbo = { mutacoes: { documento, impressao: impressaoDasMutacoes(mutacoes), total: mutacoes.length } }

  it('conferidas pelo último portão, passa; e mexer no texto em volta dos blocos não invalida', () => {
    expect(avaliarMutacoes(carimbo, documento, DOCUMENTO, [])).toBeNull()
    expect(avaliarMutacoes(carimbo, documento, DOCUMENTO.replace('A cláusula de escopo de cada consulta.', 'Outra frase.'), [])).toBeNull()
  })

  it('bloco novo, trecho trocado ou teste trocado depois do portão bloqueia, com o comando a rodar', () => {
    const comOutroTrecho = DOCUMENTO.replace('- if (pedidos.length === 0)', '- if (pedidos.length < 1)')
    const comOutroTeste = DOCUMENTO.replace('teste: apps/web/src/Pedidos.test.tsx', 'teste: apps/web/src/Outro.test.tsx')
    const comMaisUm = `${DOCUMENTO}\n${bloco('arquivo: a.ts', 'teste: a.test.ts', '- x')}\n`
    for (const conteudo of [comOutroTrecho, comOutroTeste, comMaisUm]) {
      expect(avaliarMutacoes(carimbo, documento, conteudo, [])).toMatch(/mudou depois do último portão\. Rode `node tools\/processo\/portao-local\.ts --tarefa tasks\/prd-x\/3_task\.md` de novo/)
    }
  })

  it('portão que não conferiu este documento, ou não conferiu mutação nenhuma, bloqueia', () => {
    expect(avaliarMutacoes(null, documento, DOCUMENTO, [])).toMatch(/as 2 mutações de tasks\/prd-x\/3_task\.md não foram conferidas/)
    expect(avaliarMutacoes({}, documento, DOCUMENTO, [])).toMatch(/não foram conferidas/)
    expect(avaliarMutacoes({ mutacoes: { ...carimbo.mutacoes, documento: 'tasks/prd-x/4_task.md' } }, documento, DOCUMENTO, [])).toMatch(/não foram conferidas/)
  })

  it('bloco malformado bloqueia mesmo com carimbo, e documento sem bloco não é cobrado', () => {
    expect(avaliarMutacoes(carimbo, documento, `${DOCUMENTO}\n${bloco('arquivo: a.ts', '- x')}\n`, [])).toMatch(/mutação 3: falta a linha "teste:"/)
    expect(avaliarMutacoes(null, documento, '## Mutações\n\nnenhuma cláusula nova\n', [])).toBeNull()
  })
})


describe('produção alterada sem mutação não recebe carimbo (RF17)', () => {
  const documento = 'tasks/prd-x/3_task.md'
  const producao = ['apps/api/src/pedidos.repository.ts']
  const SEM_NADA = '# Tarefa 3.0\n\n## Mutações\n\nNenhuma cláusula nova.\n'
  const comLinha = (motivo: string) => `${SEM_NADA}\n**Sem mutação:** ${motivo}\n`
  const comBloco = `${SEM_NADA}\n${bloco('arquivo: apps/api/src/pedidos.repository.ts', 'teste: apps/api/test/pedidos.int.test.ts', '- x', '+ y')}\n`

  it.each([
    { nome: 'de apps', arquivo: 'apps/api/src/pedidos.repository.ts', producao: true },
    { nome: 'de packages', arquivo: 'packages/core/src/ia/port.ts', producao: true },
    { nome: 'de tela', arquivo: 'apps/web/src/areas/Tela.tsx', producao: true },
    { nome: 'teste de unidade em src', arquivo: 'apps/api/src/pedidos.test.ts', producao: false },
    { nome: 'teste de integração em src', arquivo: 'packages/core/src/retencao/retencao.int.test.ts', producao: false },
    { nome: 'teste de tela em src', arquivo: 'apps/web/src/Tela.test.tsx', producao: false },
    { nome: 'spec em src', arquivo: 'apps/web/src/Tela.spec.ts', producao: false },
    { nome: 'fixture em src', arquivo: 'apps/web/src/__fixtures__/render-screen.tsx', producao: false },
    { nome: 'pasta test de src', arquivo: 'apps/api/src/test/ajuda.ts', producao: false },
    { nome: 'declaração de tipos', arquivo: 'apps/web/src/vite-env.d.ts', producao: false },
    { nome: 'configuração fora de src', arquivo: 'apps/web/vite.config.ts', producao: false },
    { nome: 'teste fora de src', arquivo: 'apps/api/test/pedidos.int.test.ts', producao: false },
    { nome: 'e2e', arquivo: 'e2e/areas.spec.ts', producao: false },
    { nome: 'processo', arquivo: 'tools/processo/mutacoes.ts', producao: false },
  ])('o arquivo $nome é produção ou não', ({ arquivo, producao }) => {
    expect(ehArquivoDeProducao(arquivo)).toBe(producao)
  })

  it('a linha "Sem mutação" vale com motivo, e vazia ou só com o <motivo> do modelo não vale', () => {
    expect(semMutacaoDeclarada(comLinha('só o tipo do retorno mudou'))).toBe('motivo')
    expect(semMutacaoDeclarada(comLinha(''))).toBe('vazia')
    expect(semMutacaoDeclarada(comLinha('<motivo>'))).toBe('vazia')
    expect(semMutacaoDeclarada(SEM_NADA)).toBe('ausente')
    // Uma linha vazia e outra com motivo: vale a que tem motivo.
    expect(semMutacaoDeclarada(`${comLinha('')}\n**Sem mutação:** renomeia um tipo\n`)).toBe('motivo')
    // A regra citada no meio de uma frase não é a linha: sem a âncora do começo, todo documento que a repete no Objetivo se liberaria.
    expect(semMutacaoDeclarada('Sem bloco nem a linha `**Sem mutação:** <motivo>`, e o hook recusa.\n')).toBe('ausente')
    // Aceito: a linha dentro de um bloco cercado (um exemplo copiado para o documento) conta como a linha.
    expect(semMutacaoDeclarada('```\n**Sem mutação:** só um exemplo\n```\n')).toBe('motivo')
  })

  it('produção alterada: sem bloco nem linha, vermelho; linha vazia, vermelho; com motivo ou com bloco, verde', () => {
    expect(exigenciaDeMutacao(producao, SEM_NADA)).toMatch(/altera código de produto \(apps\/api\/src\/pedidos\.repository\.ts\).*não há bloco de mutação nem a linha "\*\*Sem mutação:\*\* <motivo>"/)
    expect(exigenciaDeMutacao(producao, comLinha(''))).toMatch(/a linha "\*\*Sem mutação:\*\*" está sem motivo/)
    expect(exigenciaDeMutacao(producao, comLinha('só o tipo do retorno mudou'))).toBeNull()
    expect(exigenciaDeMutacao(producao, comBloco)).toBeNull()
  })

  it('só teste, .d.ts, configuração fora de src ou documento: não exige', () => {
    const semProducao = ['apps/api/test/pedidos.int.test.ts', 'apps/web/src/vite-env.d.ts', 'apps/web/vite.config.ts', 'e2e/areas.spec.ts', 'tasks/prd-x/3_task.md']
    expect(exigenciaDeMutacao(semProducao, SEM_NADA)).toBeNull()
    expect(exigenciaDeMutacao([], null)).toBeNull()
  })

  it('a lista de arquivos cita os três primeiros e conta o resto', () => {
    const muitos = ['a', 'b', 'c', 'd'].map((nome) => `apps/api/src/${nome}.ts`)
    expect(exigenciaDeMutacao(muitos, SEM_NADA)).toContain('(apps/api/src/a.ts, apps/api/src/b.ts, apps/api/src/c.ts, …)')
    expect(exigenciaDeMutacao(muitos.slice(0, 3), SEM_NADA)).toContain('(apps/api/src/a.ts, apps/api/src/b.ts, apps/api/src/c.ts)')
  })

  it('sem o documento achado, a produção alterada fica vermelha pedindo o documento', () => {
    expect(exigenciaDeMutacao(producao, null)).toMatch(/não achei o documento da tarefa.*portao-local\.ts --tarefa <documento>/)
  })

  it('o documento é achado pela alteração, e não por ter bloco', () => {
    // A tarefa de produção sem bloco é o único documento alterado: é ele, e não um documento que tem bloco e não foi alterado.
    expect(documentoDaTarefa([documento, 'apps/api/src/x.ts', 'tasks/prd-x/tasks.md'])).toBe(documento)
    expect(documentoDaTarefa(['tasks/correcoes/2026-10-23-x.md'])).toBe('tasks/correcoes/2026-10-23-x.md')
    // Dois alterados: sem pedido, não se escolhe; quem roda diz qual. Nenhum alterado: nenhum.
    expect(documentoDaTarefa([documento, 'tasks/prd-x/4_task.md'])).toBeNull()
    expect(documentoDaTarefa(['tasks/prd-x/tasks.md', 'apps/api/src/x.ts'])).toBeNull()
  })

  it('o commit: produção sem bloco nem linha é recusada; com a linha passa só com o carimbo deste documento', () => {
    const doPortao = { documento }
    expect(avaliarMutacoes(doPortao, documento, SEM_NADA, producao)).toMatch(/^portão local: a árvore altera código de produto/)
    expect(avaliarMutacoes(doPortao, documento, comLinha(''), producao)).toMatch(/sem motivo/)
    expect(avaliarMutacoes(doPortao, documento, comLinha('só o tipo mudou'), producao)).toBeNull()
    // Carimbo do portão de outra tarefa, sem carimbo, ou de um portão que não achou documento: recusado.
    const comando = `\`node tools/processo/portao-local.ts --tarefa ${documento}\``
    expect(avaliarMutacoes({ ...doPortao, documento: 'tasks/prd-x/4_task.md' }, documento, comLinha('só o tipo mudou'), producao)).toBe(
      `portão local: o último portão não foi o de ${documento}: a linha "Sem mutação:" só vale com o portão deste documento. Rode ${comando}.`,
    )
    expect(avaliarMutacoes(null, documento, comLinha('só o tipo mudou'), producao)).toMatch(/o último portão não foi o de/)
    expect(avaliarMutacoes({}, documento, comLinha('só o tipo mudou'), producao)).toMatch(/o último portão não foi o de/)
  })

  it('o commit sem produção não cobra bloco, linha nem carimbo do documento', () => {
    expect(avaliarMutacoes(null, documento, SEM_NADA, ['apps/api/test/pedidos.int.test.ts', 'tools/processo/mutacoes.ts'])).toBeNull()
  })

  it('com produção e com bloco, o carimbo das mutações de outro documento não vale', () => {
    const { mutacoes } = lerMutacoes(comBloco)
    const dele = { mutacoes: { documento, impressao: impressaoDasMutacoes(mutacoes), total: 1 } }
    expect(avaliarMutacoes(dele, documento, comBloco, producao)).toBeNull()
    expect(avaliarMutacoes({ mutacoes: { ...dele.mutacoes, documento: 'tasks/prd-x/4_task.md' } }, documento, comBloco, producao)).toMatch(/não foram conferidas/)
  })
})

describe('as linhas novas de produção com condição que nenhum bloco alcança (RF5)', () => {
  const DIFF = `diff --git a/apps/api/src/pedidos.repository.ts b/apps/api/src/pedidos.repository.ts
index 1111111..2222222 100644
--- a/apps/api/src/pedidos.repository.ts
+++ b/apps/api/src/pedidos.repository.ts
@@ -3,0 +4,2 @@ export function acharPedido() {
+    .where(and(
+      eq(pedidos.escolaId, escolaId),
@@ -9 +11 @@ export function listar() {
-  return a
+  if (a) return b
diff --git a/apps/api/src/velho.ts b/apps/api/src/velho.ts
deleted file mode 100644
index 3333333..0000000
--- a/apps/api/src/velho.ts
+++ /dev/null
@@ -1,2 +0,0 @@
-if (x) y
-z
diff --git a/apps/web/src/Nova.tsx b/apps/web/src/Nova.tsx
new file mode 100644
index 0000000..4444444
--- /dev/null
+++ b/apps/web/src/Nova.tsx
@@ -0,0 +1,2 @@
+++ b/aparente.ts
+const a = b ?? c
`

  it('lê do diff só as linhas acrescentadas, com o número delas no arquivo novo', () => {
    expect(linhasAcrescentadas(DIFF)).toEqual([
      { arquivo: 'apps/api/src/pedidos.repository.ts', linha: 4, texto: '    .where(and(' },
      { arquivo: 'apps/api/src/pedidos.repository.ts', linha: 5, texto: '      eq(pedidos.escolaId, escolaId),' },
      { arquivo: 'apps/api/src/pedidos.repository.ts', linha: 11, texto: '  if (a) return b' },
      // Uma linha de conteúdo que parece o cabeçalho de outro arquivo (`+++ b/…`) não troca o arquivo.
      { arquivo: 'apps/web/src/Nova.tsx', linha: 1, texto: '++ b/aparente.ts' },
      { arquivo: 'apps/web/src/Nova.tsx', linha: 2, texto: 'const a = b ?? c' },
    ])
  })

  it('o arquivo de nome entre aspas, que o git escreve com acento, não herda as linhas do anterior', () => {
    const diff = [
      'diff --git a/apps/api/src/a.ts b/apps/api/src/a.ts',
      '--- a/apps/api/src/a.ts',
      '+++ b/apps/api/src/a.ts',
      '@@ -1,0 +2 @@',
      '+const a = 1',
      'diff --git "a/apps/api/src/configura\\303\\247\\303\\243o.ts" "b/apps/api/src/configura\\303\\247\\303\\243o.ts"',
      '--- "a/apps/api/src/configura\\303\\247\\303\\243o.ts"',
      '+++ "b/apps/api/src/configura\\303\\247\\303\\243o.ts"',
      '@@ -1,0 +1 @@',
      '+const b = 2',
    ].join('\n')
    expect(linhasAcrescentadas(diff)).toEqual([{ arquivo: 'apps/api/src/a.ts', linha: 2, texto: 'const a = 1' }])
  })

  it.each([
    { rotulo: 'if', operador: 'if', linha: 'if (pedido === undefined) {' },
    { rotulo: 'if', operador: 'if', linha: '} else if (a) {' },
    { rotulo: 'e lógico', operador: '&&', linha: 'const ok = a && b' },
    { rotulo: 'ou lógico', operador: '||', linha: 'const ok = a || b' },
    { rotulo: 'coalescência', operador: '??', linha: 'const nome = dado ?? padrao' },
    { rotulo: 'ternário', operador: '?:', linha: 'const rotulo = ativo ? "sim" : "não"' },
    { rotulo: 'ternário', operador: '?:', linha: '  ? sim' },
    { rotulo: 'case', operador: 'case', linha: "case 'professor':" },
    { rotulo: 'where', operador: '.where(', linha: '.where(and(' },
    { rotulo: 'expressão regular', operador: 'regex', linha: 'const so = /^\\d+$/.test(texto)' },
    { rotulo: 'expressão regular', operador: 'regex', linha: 'return /[a-z/]+/i.test(x)' },
    { rotulo: 'expressão regular', operador: 'regex', linha: 'const r = new RegExp(padrao)' },
  ])('o operador $rotulo é achado na linha', ({ operador, linha }) => {
    expect(condicoesDaLinha(linha)).toContain(operador)
  })

  it.each([
    { nome: 'import', linha: "import { se } from './if-pronto.ts'" },
    { nome: 'texto entre aspas', linha: "const aviso = 'a && b || c ?? d'" },
    { nome: 'comentário de linha inteira', linha: '// if (a) b && c' },
    { nome: 'comentário no fim', linha: 'const a = 1 // quando x ? y : z' },
    { nome: 'docblock', linha: ' * se a && b, então if (c)' },
    { nome: 'encadeamento opcional', linha: 'const a = b?.c' },
    { nome: 'propriedade opcional de tipo', linha: 'nome?: string' },
    { nome: 'divisão', linha: 'const media = soma / total / 2' },
    { nome: 'caminho em modelo de texto', linha: 'const caminho = `${base}/${nome}`' },
    { nome: 'fecho de JSX', linha: '</div>' },
    { nome: 'linha em branco', linha: '   ' },
  ])('$nome não é condição', ({ linha }) => {
    expect(condicoesDaLinha(linha)).toEqual([])
  })

  const novas = linhasAcrescentadas(DIFF)
  const sobre = (arquivo: string, ...trechos: string[]): Mutacao => ({ arquivo, teste: 'apps/api/test/x.int.test.ts', caso: null, antes: trechos, depois: [] })

  it('sem bloco, a linha com condição é listada; o código sem condição, não', () => {
    const faltando = linhasSemBloco(novas, [])
    expect(faltando.map((linha) => `${linha.arquivo}:${String(linha.linha)} ${linha.condicoes.join('+')}`)).toEqual([
      'apps/api/src/pedidos.repository.ts:4 .where(',
      'apps/api/src/pedidos.repository.ts:11 if',
      'apps/web/src/Nova.tsx:2 ??',
    ])
  })

  it('a mesma linha citada por um bloco do mesmo arquivo não é listada, ainda que seja contexto', () => {
    const doArquivo = sobre('apps/api/src/pedidos.repository.ts', '.where(and(', 'eq(pedidos.escolaId, escolaId),')
    expect(linhasSemBloco(novas, [doArquivo]).map((linha) => linha.texto.trim())).toEqual(['if (a) return b', 'const a = b ?? c'])
    // O espaço do começo e do fim não conta, como na leitura do bloco.
    expect(linhasSemBloco(novas, [sobre('apps/api/src/pedidos.repository.ts', 'if (a) return b')]).map((linha) => linha.linha)).toEqual([4, 2])
  })

  it('bloco de outro arquivo, mesmo com o mesmo texto, não alcança a linha', () => {
    const deOutro = sobre('apps/api/src/outro.repository.ts', 'if (a) return b', '.where(and(')
    expect(linhasSemBloco(novas, [deOutro])).toHaveLength(3)
  })

  it('dois blocos do mesmo arquivo alcançam, juntos, as linhas que cada um cita', () => {
    const primeiro = sobre('apps/api/src/pedidos.repository.ts', '.where(and(')
    const segundo = sobre('apps/api/src/pedidos.repository.ts', 'if (a) return b')
    expect(linhasSemBloco(novas, [primeiro, segundo]).map((linha) => linha.texto.trim())).toEqual(['const a = b ?? c'])
  })

  it('a lista sai por arquivo e por linha, e não na ordem em que o git a deu', () => {
    const desordenadas = [...novas].reverse()
    expect(linhasSemBloco(desordenadas, []).map((linha) => `${linha.arquivo}:${String(linha.linha)}`)).toEqual([
      'apps/api/src/pedidos.repository.ts:4',
      'apps/api/src/pedidos.repository.ts:11',
      'apps/web/src/Nova.tsx:2',
    ])
  })

  it('linha nova em teste, em .d.ts e fora de src não é listada', () => {
    const emTeste: LinhaAcrescentada[] = [
      { arquivo: 'apps/api/src/pedidos.test.ts', linha: 1, texto: 'if (a) b' },
      { arquivo: 'apps/web/src/vite-env.d.ts', linha: 1, texto: 'x ? y : z' },
      { arquivo: 'apps/web/vite.config.ts', linha: 1, texto: 'a && b' },
      { arquivo: 'apps/api/test/x.int.test.ts', linha: 1, texto: 'a ?? b' },
    ]
    expect(linhasSemBloco(emTeste, [])).toEqual([])
  })

  it.each([
    { nome: 'produção de apps', arquivo: 'apps/api/src/pedidos.repository.ts', lido: true },
    { nome: 'produção de packages', arquivo: 'packages/core/src/ia/llm-gateway.ts', lido: true },
    { nome: 'script do processo', arquivo: 'tools/processo/mutacoes.ts', lido: true },
    { nome: 'guarda', arquivo: 'tools/guardas/catraca.ts', lido: true },
    { nome: 'ferramenta de ci em módulo', arquivo: 'tools/ci/duracao-do-e2e.mjs', lido: true },
    { nome: 'ajudante de teste que não é teste', arquivo: 'tools/testes/compose.ts', lido: true },
    { nome: 'teste de tools', arquivo: 'tools/processo/mutacoes.test.ts', lido: false },
    { nome: 'spec de tools', arquivo: 'tools/ci/algo.spec.ts', lido: false },
    { nome: 'declaração de tipos de tools', arquivo: 'tools/ci/tipos.d.ts', lido: false },
    { nome: '__fixtures__ de tools', arquivo: 'tools/processo/__fixtures__/esteira/voce.ts', lido: false },
    { nome: 'fixtures de tools', arquivo: 'tools/ci/fixtures/usa-a-fila.ts', lido: false },
    { nome: 'pasta test de tools', arquivo: 'tools/guardas/test/ajuda.ts', lido: false },
    { nome: 'documento de tools', arquivo: 'tools/processo/harness/LEIAME.md', lido: false },
    { nome: 'dado de tools', arquivo: 'tools/ci/resultado.json', lido: false },
    { nome: 'gancho do git, sem extensão', arquivo: 'tools/processo/git-hooks/pre-push', lido: false },
    { nome: 'e2e', arquivo: 'e2e/areas.spec.ts', lido: false },
    { nome: 'configuração de apps fora de src', arquivo: 'apps/web/vite.config.ts', lido: false },
    { nome: 'pasta parecida com tools', arquivo: 'ferramentas/tools/x.ts', lido: false },
  ])('o --faltando lê o arquivo $nome: $lido', ({ arquivo, lido }) => {
    expect(ehArquivoDoFaltando(arquivo)).toBe(lido)
  })

  it('linha nova com condição em tools/ é listada, e o bloco do mesmo arquivo a alcança', () => {
    const deTools: LinhaAcrescentada[] = [
      { arquivo: 'tools/processo/mutacoes.ts', linha: 9, texto: '  if (a) return b' },
      { arquivo: 'tools/ci/e2e.ts', linha: 3, texto: 'const a = b ?? c' },
      { arquivo: 'tools/processo/mutacoes.test.ts', linha: 1, texto: 'if (x) y' },
      { arquivo: 'tools/ci/fixtures/usa-a-fila.ts', linha: 1, texto: 'if (x) y' },
    ]
    expect(linhasSemBloco(deTools, []).map((linha) => `${linha.arquivo}:${String(linha.linha)}`)).toEqual(['tools/ci/e2e.ts:3', 'tools/processo/mutacoes.ts:9'])
    expect(linhasSemBloco(deTools, [sobre('tools/processo/mutacoes.ts', 'if (a) return b')]).map((linha) => linha.arquivo)).toEqual(['tools/ci/e2e.ts'])
  })

  it('o relatório lista arquivo, linha, operador e texto, ou diz que não falta nada', () => {
    const lista = relatorioDoFaltando(linhasSemBloco(novas, []), 'tasks/prd-x/3_task.md')
    expect(lista).toBe(
      'Linhas novas de produção com condição que nenhum bloco de tasks/prd-x/3_task.md alcança (3):\n' +
        '  apps/api/src/pedidos.repository.ts:4  [.where(]  .where(and(\n' +
        '  apps/api/src/pedidos.repository.ts:11  [if]  if (a) return b\n' +
        '  apps/web/src/Nova.tsx:2  [??]  const a = b ?? c\n',
    )
    // Duas condições na mesma linha saem separadas por espaço.
    expect(relatorioDoFaltando([{ arquivo: 'apps/api/src/a.ts', linha: 7, texto: '  if (a && b) {', condicoes: ['if', '&&'] }], 'tasks/prd-x/3_task.md')).toBe(
      'Linhas novas de produção com condição que nenhum bloco de tasks/prd-x/3_task.md alcança (1):\n  apps/api/src/a.ts:7  [if &&]  if (a && b) {\n',
    )
    expect(relatorioDoFaltando([], 'tasks/prd-x/3_task.md')).toBe('Nenhuma linha nova de produção com condição fica sem bloco em tasks/prd-x/3_task.md.\n')
  })
})

describe('o --faltando e as formas sem condição: a transformação e o decorador do Nest (M1 da retro da F7)', () => {
  const PRODUCAO = 'apps/api/src/conversa/conversa.controller.ts'
  const nova = (texto: string, arquivo = PRODUCAO): LinhaAcrescentada => ({ arquivo, linha: 7, texto })

  it.each([
    'normalize',
    'trim',
    'trimStart',
    'trimEnd',
    'slice',
    'substring',
    'splice',
    'split',
    'replace',
    'replaceAll',
    'toLowerCase',
    'toUpperCase',
    'toLocaleLowerCase',
    'toLocaleUpperCase',
    'padStart',
    'padEnd',
    'filter',
    'flatMap',
    'sort',
    'toSorted',
    'reverse',
    'toReversed',
  ])('o método %s é transformação', (metodo) => {
    expect(condicoesDaLinha(`const pedido = corpo.${metodo}()`, PRODUCAO)).toEqual(['transformacao'])
  })

  it.each([
    'Header',
    'HttpCode',
    'Redirect',
    'UseGuards',
    'UseInterceptors',
    'UseFilters',
    'UsePipes',
    'Public',
    'RequirePermissao',
    'OperacaoRoute',
    'OperacaoLoginRoute',
    'AcceptsChallenge',
    'Unscoped',
    'SkipRateLimit',
    'ImportacaoRateLimit',
  ])('o nome %s é decorador que muda a resposta ou a guarda', (decorador) => {
    expect(condicoesDaLinha(`  @${decorador}()`, PRODUCAO)).toEqual(['decorador'])
  })

  it.each([
    { nome: 'o .map, que é montagem de tela', linha: 'const itens = lista.map(desenhar)' },
    { nome: 'o .join', linha: 'const texto = partes.join()' },
    { nome: 'método de nome parecido', linha: 'const x = corpo.trimTudo()' },
    { nome: 'a palavra sem o ponto', linha: 'const x = trim(corpo)' },
    { nome: 'a chamada entre aspas', linha: "const aviso = 'use .trim() antes'" },
    { nome: 'o comentário', linha: '// .normalize( vem depois do teto' },
    { nome: 'o decorador que não muda resposta nem guarda', linha: '  @Get()' },
    { nome: 'a função de mesmo nome, sem o @', linha: 'const cabecalho = Header()' },
    { nome: 'o decorador de parâmetro', linha: '  criar(@Body() corpo: Pedido) {' },
    { nome: 'nome que começa como um da lista', linha: '  @HeaderDeOutraCoisa()' },
    { nome: 'o decorador entre aspas', linha: "const nome = '@Header('" },
  ])('$nome não entra', ({ linha }) => {
    expect(condicoesDaLinha(linha, PRODUCAO)).toEqual([])
  })

  it.each([
    { nome: 'em tools/', arquivo: 'tools/processo/mutacoes.ts' },
    { nome: 'em infra/scripts/', arquivo: 'infra/scripts/medir.ts' },
    { nome: 'em teste', arquivo: 'apps/api/test/conversa.int.test.ts' },
    { nome: 'sem o nome do arquivo', arquivo: '' },
  ])('as duas formas valem só na produção: $nome, não', ({ arquivo }) => {
    expect(condicoesDaLinha("  @Header('Cache-Control', 'no-store')", arquivo)).toEqual([])
    expect(condicoesDaLinha("const texto = corpo.normalize('NFC')", arquivo)).toEqual([])
  })

  it('o @Header da 3.0 e o .normalize da 9.0 saem na lista, e o bloco do mesmo arquivo que cita a linha a tira', () => {
    const header = "  @Header('Cache-Control', 'no-store')"
    const normalize = "const nome = corpo.nome.normalize('NFC')"
    const novas = [nova(header), { ...nova(normalize), linha: 9 }]
    const faltando = linhasSemBloco(novas, [])
    expect(relatorioDoFaltando(faltando, 'tasks/prd-x/3_task.md')).toBe(
      'Linhas novas de produção com condição que nenhum bloco de tasks/prd-x/3_task.md alcança (2):\n' +
        `  ${PRODUCAO}:7  [decorador]  @Header('Cache-Control', 'no-store')\n` +
        `  ${PRODUCAO}:9  [transformacao]  ${normalize}\n`,
    )
    const tiraOHeader: Mutacao = { arquivo: PRODUCAO, teste: 'apps/api/test/x.int.test.ts', caso: null, antes: [header.trim()], depois: [] }
    expect(linhasSemBloco(novas, [tiraOHeader]).map((linha) => linha.linha)).toEqual([9])
  })
})

describe('o --faltando termo a termo (M1 da retro da F2c)', () => {
  it.each([
    { nome: 'and de Drizzle com dois termos', linha: 'return and(eq(a.escolaId, escolaId), eq(a.id, id))', termos: ['eq(a.escolaId, escolaId)', 'eq(a.id, id)'] },
    { nome: 'or de Drizzle com três termos', linha: '.where(or(isNull(a.x), eq(a.y, 1), gt(a.z, 2)))', termos: ['isNull(a.x)', 'eq(a.y, 1)', 'gt(a.z, 2)'] },
    { nome: 'e lógico', linha: 'if (a && b) {', termos: ['a', 'b'] },
    { nome: 'e e ou na mesma linha', linha: 'if (a && b || c) {', termos: ['a', 'b', 'c'] },
    { nome: 'ou lógico depois de atribuição', linha: 'const ok = erro instanceof ApiError || falha', termos: ['erro instanceof ApiError', 'falha'] },
    { nome: 'e lógico depois de return', linha: 'return a.ativo && !a.revogado', termos: ['a.ativo', '!a.revogado'] },
    { nome: 'e lógico depois de um if sem chaves', linha: 'if (pronto) return a && b', termos: ['a', 'b'] },
    { nome: 'propriedade de objeto, com a vírgula do fim', linha: 'ativo: a && b,', termos: ['ativo: a', 'b'] },
    { nome: 'e lógico antes de um ternário', linha: 'const v = a && b ? x : y', termos: ['a', 'b'] },
    { nome: 'e lógico antes de um ternário, com ternário no primeiro termo', linha: 'x = a ? b : c && d', termos: ['a ? b : c', 'd'] },
    { nome: 'ternário dentro de and, que não é de e lógico', linha: 'and(eq(a, 1), x ? y : z)', termos: ['eq(a, 1)', 'x ? y : z'] },
    { nome: 'e lógico depois de uma atribuição simples', linha: 'x.y = a && b', termos: ['a', 'b'] },
    { nome: 'igualdade não é atribuição', linha: 'const r = a == b && c', termos: ['a == b', 'c'] },
    { nome: 'função de seta com parênteses', linha: 'const f = (x) => a && b', termos: ['a', 'b'] },
    { nome: 'função de seta sem parênteses, que fica no termo', linha: 'const f = x => a && b', termos: ['x => a', 'b'] },
    { nome: 'ponto e vírgula do fim da linha', linha: 'x = a && b;', termos: ['a', 'b'] },
    { nome: 'dentro de parênteses o que vem antes do primeiro termo fica', linha: 'if (x = a && b) {', termos: ['x = a', 'b'] },
    { nome: 'fecho sem abertura', linha: 'a) && b', termos: ['a)', 'b'] },
    { nome: 'texto entre aspas seguido de outro termo', linha: "const a = 'x && y' && z", termos: ["'x && y'", 'z'] },
    { nome: 'texto com aspa escapada seguido de outro termo', linha: "const a = 'it\\'s' && b", termos: ["'it\\'s'", 'b'] },
    { nome: 'modelo de texto seguido de outro termo', linha: 'const a = `x && y` && z', termos: ['`x && y`', 'z'] },
    { nome: 'modelo de texto com crase escapada seguido de outro termo', linha: 'const a = `x\\`y && z` && w', termos: ['`x\\`y && z`', 'w'] },
    { nome: 'divisão antes do e lógico', linha: 'const m = soma / total && ok', termos: ['soma / total', 'ok'] },
    { nome: 'expressão regular com classe, seguida de outro termo', linha: 'const r = /[a]/.test(x) && y', termos: ['/[a]/.test(x)', 'y'] },
    { nome: 'duas barras coladas no texto não são comentário', linha: 'const u = a//b && c', termos: ['a//b', 'c'] },
    { nome: 'comentário de bloco depois de um termo', linha: 'a /* x && y */ && c', termos: ['a /* x && y */', 'c'] },
    { nome: 'comentário de bloco antes do primeiro termo', linha: 'const a = /* c */ b && c', termos: ['/* c */ b', 'c'] },
    { nome: 'e lógico dentro de chamada, com argumentos antes', linha: 'f(x, a && b)', termos: ['a', 'b'] },
    { nome: 'texto entre aspas duplas seguido de outro termo', linha: 'const a = "x && y" && z', termos: ['"x && y"', 'z'] },
    { nome: 'expressão regular depois de parêntese, seguida de outro termo', linha: "if (x.replace(/a||b/, '') && c)", termos: ["x.replace(/a||b/, '')", 'c'] },
    { nome: 'expressão regular depois de vírgula, seguida de outro termo', linha: 'if (f(a, /x||y/) && c)', termos: ['f(a, /x||y/)', 'c'] },
    { nome: 'atribuição depois da função de seta, que sai junto', linha: 'const f = (x) => y = a && b', termos: ['a', 'b'] },
    { nome: 'condição que continua na linha de baixo: os grupos abertos fecham no fim', linha: 'if (a && b && lista.some((x) =>', termos: ['a', 'b', 'lista.some((x) =>'] },
    { nome: 'grupo aberto no fim: o que vem antes do primeiro termo só sai no topo da linha', linha: 'if (x = a && lista.some((y) =>', termos: ['x = a', 'lista.some((y) =>'] },
    { nome: 'grupo aberto no fim, com o primeiro e o último fora dele', linha: 'const r = a && f(b && c,', termos: ['a', 'f(b && c', 'b', 'c'] },
    { nome: 'limite conhecido: o ternário fica com o começo (`x ?`) no primeiro termo', linha: 'return x ? a && b : c', termos: ['x ? a', 'b : c'] },
    { nome: 'e lógico dentro de and', linha: 'and(eq(a, 1), b && c)', termos: ['eq(a, 1)', 'b', 'c'] },
    { nome: 'or aninhado em and', linha: 'and(eq(a, 1), or(eq(b, 2), eq(c, 3)))', termos: ['eq(a, 1)', 'or(eq(b, 2), eq(c, 3))', 'eq(b, 2)', 'eq(c, 3)'] },
  ])('os termos de $nome', ({ linha, termos }) => {
    expect(termosDaLinha(linha)).toEqual(termos)
  })

  it.each([
    { nome: 'um termo só', linha: 'if (a) return b' },
    { nome: 'and com um argumento', linha: 'return and(eq(a, 1))' },
    { nome: 'chamada com vírgula que não é and', linha: 'eq(a.escolaId, escolaId)' },
    { nome: 'texto entre aspas', linha: "const aviso = 'a && b || c'" },
    { nome: 'modelo de texto', linha: 'const aviso = `a && ${b} || c`' },
    { nome: 'comentário de linha inteira', linha: '// a && b' },
    { nome: 'comentário no fim', linha: 'const a = 1 // a && b' },
    { nome: 'docblock', linha: ' * se a && b' },
    { nome: 'expressão regular', linha: 'const r = /a||b/' },
    { nome: 'expressão regular depois de return', linha: 'return /a||b/.test(x)' },
    { nome: 'expressão regular no começo da linha', linha: '/a||b/.test(x)' },
    { nome: 'expressão regular com barra escapada', linha: 'const r = /a\\/b||c/' },
    { nome: 'expressão regular com barra dentro da classe', linha: 'const r = /[/]||x/' },
    { nome: 'comentário de bloco', linha: 'const a = /* x && y */ 1' },
    { nome: 'comentário de bloco sem fechar', linha: 'const a = /* x && y' },
    { nome: 'ou bit a bit', linha: 'const m = a | b' },
    { nome: 'e bit a bit', linha: 'const m = a & b' },
    { nome: 'atribuição lógica', linha: 'a ||= b' },
    { nome: 'coalescência', linha: 'const a = b ?? c' },
    { nome: 'linha em branco', linha: '   ' },
    { nome: 'um argumento do and numa linha só, que é como o and de várias linhas chega (limite conhecido)', linha: 'eq(t.escolaId, escolaId),' },
    { nome: 'a abertura do and de várias linhas (limite conhecido)', linha: '.where(and(' },
  ])('não há termos em $nome', ({ linha }) => {
    expect(termosDaLinha(linha)).toEqual([])
  })

  const linha = (texto: string, linhaNo = 7, arquivo = 'apps/api/src/pedidos.repository.ts'): LinhaAcrescentada => ({ arquivo, linha: linhaNo, texto })
  const bloco2 = (antes: string[], depois: string[], arquivo = 'apps/api/src/pedidos.repository.ts'): Mutacao => ({ arquivo, teste: 'apps/api/test/x.int.test.ts', caso: null, antes, depois })
  const E = 'return and(eq(a.escolaId, escolaId), eq(a.id, id))'
  const itens = (faltando: ReturnType<typeof linhasSemBloco>) => faltando.map((item) => `${String(item.linha)} ${item.termo ?? '-'}`)

  it('a linha com vários termos é listada com um item por termo, mesmo sem operador de TypeScript', () => {
    const faltando = linhasSemBloco([linha(`  ${E}`)], [])
    expect(itens(faltando)).toEqual(['7 eq(a.escolaId, escolaId)', '7 eq(a.id, id)'])
    expect(faltando.map((item) => item.condicoes)).toEqual([['termos'], ['termos']])
  })

  it('a linha com operador e com termos leva o operador em cada item', () => {
    const faltando = linhasSemBloco([linha('if (a && b) {')], [])
    expect(itens(faltando)).toEqual(['7 a', '7 b'])
    expect(faltando.map((item) => item.condicoes)).toEqual([['if', '&&'], ['if', '&&']])
  })

  it('o bloco que tira um termo e deixa os outros alcança só esse termo', () => {
    const tiraOSegundo = bloco2([E], ['return and(eq(a.escolaId, escolaId))'])
    expect(itens(linhasSemBloco([linha(E)], [tiraOSegundo]))).toEqual(['7 eq(a.escolaId, escolaId)'])
    const tiraOPrimeiro = bloco2([E], ['return and(eq(a.id, id))'])
    expect(itens(linhasSemBloco([linha(E)], [tiraOPrimeiro]))).toEqual(['7 eq(a.id, id)'])
  })

  it('um bloco para cada termo tira a linha da lista', () => {
    const blocos = [bloco2([E], ['return and(eq(a.escolaId, escolaId))']), bloco2([E], ['return and(eq(a.id, id))'])]
    expect(linhasSemBloco([linha(E)], blocos)).toEqual([])
  })

  it('o bloco que troca a linha inteira, ou só a cita como contexto, não alcança termo nenhum', () => {
    expect(itens(linhasSemBloco([linha(E)], [bloco2([E], ['return true'])]))).toEqual(['7 eq(a.escolaId, escolaId)', '7 eq(a.id, id)'])
    const contexto = bloco2([E, 'return outra'], [E, 'return nada'])
    expect(itens(linhasSemBloco([linha(E)], [contexto]))).toEqual(['7 eq(a.escolaId, escolaId)', '7 eq(a.id, id)'])
  })

  it('o termo de dentro de outro, tirado sozinho, não exige que o termo de fora continue igual', () => {
    const aninhada = 'and(eq(a, 1), or(eq(b, 2), eq(c, 3)))'
    const tiraOC = bloco2([aninhada], ['and(eq(a, 1), or(eq(b, 2)))'])
    expect(itens(linhasSemBloco([linha(aninhada)], [tiraOC]))).toEqual(['7 eq(a, 1)', '7 or(eq(b, 2), eq(c, 3))', '7 eq(b, 2)'])
  })

  it('o termo é achado por palavra inteira: tirar `ab` não conta como tirar `a`', () => {
    const faltando = linhasSemBloco([linha('if (a && ab) {')], [bloco2(['if (a && ab) {'], ['if (a) {'])])
    expect(itens(faltando)).toEqual(['7 a'])
  })

  it('bloco de outro arquivo não alcança o termo', () => {
    expect(linhasSemBloco([linha(E)], [bloco2([E], ['return and(eq(a.id, id))'], 'apps/api/src/outro.repository.ts')])).toHaveLength(2)
  })

  it('o motivo que cita o termo entre crases o tira da lista, e o que cita outro termo não', () => {
    const documento = ['# Tarefa', '', '## Mutações', '', 'Um termo sem bloco, com o motivo: o `eq(a.escolaId, escolaId)` só estreita o tipo.', '', bloco('arquivo: apps/api/src/x.ts', 'teste: apps/api/test/x.int.test.ts', '- return 1', '+ return 2')].join('\n')
    expect(itens(linhasSemBloco([linha(E)], [], prosaSemBlocos(documento)))).toEqual(['7 eq(a.id, id)'])
  })

  it('o termo repetido na linha (a && a && b) é um item só', () => {
    expect(itens(linhasSemBloco([linha('if (a && a && b) {')], []))).toEqual(['7 a', '7 b'])
  })

  it('o motivo só vale com a crase igual ao termo: a crase com a linha inteira não cobre termo nenhum', () => {
    expect(itens(linhasSemBloco([linha(E)], [], `O motivo: \`${E}\` só estreita o tipo.`))).toEqual(['7 eq(a.escolaId, escolaId)', '7 eq(a.id, id)'])
  })

  it('o motivo só vale com a crase igual ao termo: `podeEditarTudo` não cobre `podeEditar`', () => {
    expect(itens(linhasSemBloco([linha('if (podeEditar && podeVer) {')], [], 'O `podeEditarTudo` e o `podeVerTudo` só estreitam o tipo.'))).toEqual(['7 podeEditar', '7 podeVer'])
    expect(itens(linhasSemBloco([linha('if (podeEditar && podeVer) {')], [], 'O `podeEditar` só estreita o tipo.'))).toEqual(['7 podeVer'])
    expect(itens(linhasSemBloco([linha('if (podeEditar && podeVer) {')], [], 'O ` podeEditar ` só estreita o tipo.'))).toEqual(['7 podeVer'])
  })

  it('o motivo só vale na seção "Mutações": a linha citada na "Correção" continua listando os dois termos', () => {
    const documento = ['# Tarefa', '', '## Correção', '', `A linha \`${E}\` e o termo \`eq(a.id, id)\` mudam.`, '', '## Mutações', '', 'Sem motivo escrito.'].join('\n')
    expect(itens(linhasSemBloco([linha(E)], [], prosaSemBlocos(documento)))).toEqual(['7 eq(a.escolaId, escolaId)', '7 eq(a.id, id)'])
    expect(prosaSemBlocos(documento)).not.toContain('A linha')
    expect(prosaSemBlocos(documento)).toContain('Sem motivo escrito.')
  })

  it('o documento sem a seção "Mutações" não tem motivo nenhum', () => {
    expect(prosaSemBlocos('# Tarefa\n\nUm motivo: `eq(a.id, id)`.\n')).toBe('')
  })

  it('a seção "Mutações" acaba na próxima seção (as "Revisões" do hook não valem como motivo)', () => {
    const documento = ['# Tarefa', '', '## Mutações', '', 'Motivo: `eq(a.id, id)`.', '', '## Revisões', '', 'Outro: `eq(a.escolaId, escolaId)`.'].join('\n')
    expect(itens(linhasSemBloco([linha(E)], [], prosaSemBlocos(documento)))).toEqual(['7 eq(a.escolaId, escolaId)'])
  })

  it('o motivo não cobre termo curto demais, que qualquer crase conteria', () => {
    expect(itens(linhasSemBloco([linha('if (a && b) {')], [], 'O `a` e o `b` só estreitam o tipo.'))).toEqual(['7 a', '7 b'])
  })

  it('o texto de dentro de um bloco de mutação não é motivo', () => {
    const documento = ['# Tarefa', '', '## Mutações', '', 'Texto da seção.', '', bloco('arquivo: apps/api/src/x.ts', 'teste: apps/api/test/x.int.test.ts', `- \`${E}\``, '+ x')].join('\n')
    expect(prosaSemBlocos(documento)).not.toContain('eq(a.id, id)')
    expect(prosaSemBlocos(documento)).toContain('Texto da seção.')
    expect(itens(linhasSemBloco([linha(E)], [], prosaSemBlocos(documento)))).toHaveLength(2)
  })

  it('a linha de um termo só segue como antes: o bloco que a cita, mesmo como contexto, a tira', () => {
    expect(linhasSemBloco([linha('if (a) return b')], [bloco2(['if (a) return b'], [])])).toEqual([])
  })

  it('o bloco que não cita o termo não o alcança, ainda que o que sobra tenha os outros', () => {
    const deOutraLinha = bloco2(['return outra'], ['eq(a.id, id)'])
    expect(itens(linhasSemBloco([linha(E)], [deOutraLinha]))).toEqual(['7 eq(a.escolaId, escolaId)', '7 eq(a.id, id)'])
  })

  it('o termo depois de um ponto é outra coisa: `x.b` não é o `b` que o bloco deixou', () => {
    expect(itens(linhasSemBloco([linha('if (a && b) {')], [bloco2(['if (a && b) {'], ['if (a) { x.b }'])]))).toEqual(['7 a'])
  })

  it('o bloco que tira o ramo inteiro alcança o ramo, e não os termos de dentro dele', () => {
    const aninhada = 'and(eq(a, 1), or(eq(b, 2), eq(c, 3)))'
    const tiraOOr = bloco2([aninhada], ['and(eq(a, 1))'])
    expect(itens(linhasSemBloco([linha(aninhada)], [tiraOOr]))).toEqual(['7 eq(a, 1)', '7 eq(b, 2)', '7 eq(c, 3)'])
  })

  it('o relatório diz o termo de cada item e conta um por termo', () => {
    const faltando = linhasSemBloco([linha(`  ${E}`)], [])
    expect(relatorioDoFaltando(faltando, 'tasks/prd-x/3_task.md')).toBe(
      'Linhas novas de produção com condição que nenhum bloco de tasks/prd-x/3_task.md alcança (2):\n' +
        `  apps/api/src/pedidos.repository.ts:7  [termos]  ${E}  (termo \`eq(a.escolaId, escolaId)\`)\n` +
        `  apps/api/src/pedidos.repository.ts:7  [termos]  ${E}  (termo \`eq(a.id, id)\`)\n`,
    )
  })
})

describe('o --faltando e o SQL ou o Lua em template string (M1 da retro da F2c)', () => {
  const C = '`'
  const modelos = (fonte: string) => [...linhasDeTemplateComScript(fonte)].map(([numero, achada]) => `${String(numero)} ${achada.modelo}${achada.mista ? ' mista' : ''}`)

  it('o corpo de um template com a etiqueta sql, linha a linha', () => {
    const fonte = [`const q = sql${C}`, '  select a', '  from t', `${C}`, 'const fora = 1'].join('\n')
    expect(modelos(fonte)).toEqual(['2 sql', '3 sql'])
  })

  it('o script Lua pelo que ele traz (redis.call, KEYS, ARGV), sem etiqueta', () => {
    const fonte = [`const SCRIPT = ${C}`, "local v = redis.call('GET', KEYS[1])", 'return v', `${C}`].join('\n')
    expect(modelos(fonte)).toEqual(['2 lua', '3 lua'])
  })

  it('o template passado a eval ou a defineCommand é Lua, ainda que não tenha marca nenhuma', () => {
    expect(modelos([`await redis.eval(${C}`, 'return 1', `${C}, 0)`].join('\n'))).toEqual(['2 lua'])
    expect(modelos(["redis.defineCommand('x', {", `  lua: ${C}`, '  return 2', `  ${C},`, '})'].join('\n'))).toEqual(['3 lua'])
  })

  it('o template passado a execute ou a query é SQL', () => {
    expect(modelos([`await banco.execute(${C}`, '  update t set a = 1', `${C})`].join('\n'))).toEqual(['2 sql'])
    expect(modelos([`await pool.query(${C}`, '  delete from t', `${C})`].join('\n'))).toEqual(['2 sql'])
  })

  it('o template de uma linha só com sql conta a própria linha como mista, se tem condição; `now()` não conta', () => {
    expect(modelos([`const a = 1`, `const b = sql${C}a is null or b = 1${C}`].join('\n'))).toEqual(['2 sql mista'])
    expect(modelos(`const b = { em: sql${C}now()${C} }`)).toEqual([])
  })

  it('a linha que abre e a que fecha o template são mistas; a de dentro, não', () => {
    const fonte = [`await banco.execute(sql${C}`, '  where a = 1', `${C}, x && y)`].join('\n')
    expect(modelos(fonte)).toEqual(['2 sql'])
    expect(modelos([`const q = sql${C}where a = 1`, '  and b = 2', `${C}`].join('\n'))).toEqual(['1 sql mista', '2 sql'])
  })

  it('o Lua de uma linha só é mista, com texto qualquer', () => {
    expect(modelos(`await redis.eval(${C}return 1${C}, 0)`)).toEqual(['1 lua mista'])
  })

  it('o template de texto comum, e o código que vem depois dele, não são SQL nem Lua', () => {
    const fonte = [`const aviso = ${C}olá, mundo${C}`, `const q = sql${C}`, '  select 1', `${C}`, `const outro = ${C}`, 'texto', `${C}`, 'const x = a && b'].join('\n')
    expect(modelos(fonte)).toEqual(['3 sql'])
  })

  it('a interpolação é código: a crase de dentro dela e o texto depois dela seguem no mesmo template', () => {
    const fonte = [`const q = sql${C}`, `  select ${'${'}a} from t where x = ${'${'}fn(${C}y${C})}`, '  and z = 1', `${C}`, 'const depois = 1'].join('\n')
    expect(modelos(fonte)).toEqual(['2 sql', '3 sql'])
  })

  it('crase em comentário, em texto entre aspas e em expressão regular não abre template', () => {
    const fonte = ['// uma crase ` solta', "const a = '`'", 'const r = /`/', '/* ` */', `const q = sql${C}`, '  select 1', `${C}`].join('\n')
    expect(modelos(fonte)).toEqual(['6 sql'])
  })

  it('o comentário de linha com crase, e a expressão regular com crase depois de return, não abrem template', () => {
    expect(modelos(['const a = 1', '// crase ` solta', `const q = sql${C}`, '  select 1', `${C}`].join('\n'))).toEqual(['4 sql'])
    expect(modelos(['function f() {', '  return /`/.test(x)', '}', `const q = sql${C}`, '  select 1', `${C}`].join('\n'))).toEqual(['5 sql'])
  })

  it('a crase entre aspas duplas não abre template', () => {
    expect(modelos([`const a = "${C}"`, `const q = sql${C}`, '  select 1', `${C}`].join('\n'))).toEqual(['3 sql'])
  })

  it('a expressão regular com crase depois de parêntese e depois de vírgula não abre template', () => {
    expect(modelos([`f(/${C}/)`, `const q = sql${C}`, '  select 1', `${C}`].join('\n'))).toEqual(['3 sql'])
    expect(modelos([`g(a, /${C}/)`, `const q = sql${C}`, '  select 1', `${C}`].join('\n'))).toEqual(['3 sql'])
  })

  it('o comentário de bloco de várias linhas conta as linhas, e o que vem depois dele na mesma linha é lido', () => {
    expect(modelos(['/* um', ' comentário */', `const q = sql${C}`, '  select 1', `${C}`].join('\n'))).toEqual(['4 sql'])
    expect(modelos(['const a = 1;', `/* c */ const q = sql${C}x is null${C}`].join('\n'))).toEqual(['2 sql mista'])
  })

  it('a linha em branco do corpo, vazia ou só de espaços, não conta', () => {
    expect(modelos([`const q = sql${C}`, '', '   ', '  select 1', `${C}`].join('\n'))).toEqual(['4 sql'])
  })

  it('o Lua só com ARGV e o Lua só com redis.call são Lua', () => {
    expect(modelos([`const A = ${C}`, 'return ARGV[1]', `${C}`].join('\n'))).toEqual(['2 lua'])
    expect(modelos([`const B = ${C}`, "return redis.call('GET', k)", `${C}`].join('\n'))).toEqual(['2 lua'])
  })

  it('evalsha, defineCommand sem lua: e EVAL em maiúscula também dão Lua ao template', () => {
    expect(modelos([`await redis.evalsha(${C}`, 'return 1', `${C})`].join('\n'))).toEqual(['2 lua'])
    expect(modelos([`redis.defineCommand('x', ${C}`, 'return 1', `${C})`].join('\n'))).toEqual(['2 lua'])
    expect(modelos([`await redis.EVAL(${C}`, 'return 1', `${C})`].join('\n'))).toEqual(['2 lua'])
  })

  it('sql.raw é SQL, e mysql não é', () => {
    expect(modelos([`const q = sql.raw${C}`, '  select 1', `${C}`].join('\n'))).toEqual(['2 sql'])
    expect(modelos([`const q = mysql${C}`, '  select 1', `${C}`].join('\n'))).toEqual([])
  })

  it('o SQL de uma linha só é mista pela palavra de condição ou pelo operador', () => {
    expect(modelos(`const a = sql${C}x is null${C}`)).toEqual(['1 sql mista'])
    expect(modelos(`const a = sql${C}is null${C}`)).toEqual(['1 sql mista'])
    expect(modelos(`const a = sql${C}x = 1${C}`)).toEqual(['1 sql mista'])
    expect(modelos(`const a = sql${C}x > 1${C}`)).toEqual(['1 sql mista'])
  })

  it('o fecho de chave no código não encerra a leitura do arquivo', () => {
    expect(modelos(['function f() {', '}', `const q = sql${C}`, '  select 1', `${C}`].join('\n'))).toEqual(['4 sql'])
  })

  it('a interpolação com chaves e crase de dentro segue até a chave que a fecha', () => {
    const fonte = [`const q = sql${C}`, '  select ${fn({ a: 1 }, `y`)} from t', '  and z = 1', `${C}`, 'const depois = 1'].join('\n')
    expect(modelos(fonte)).toEqual(['2 sql', '3 sql'])
  })

  it('crase escapada e quebra de linha escapada ficam no template', () => {
    expect(modelos([`const q = sql${C}`, `  select \\${C} from t`, '  where a = 1', `${C}`].join('\n'))).toEqual(['2 sql', '3 sql'])
    expect(modelos([`const q = sql${C}`, '  select 1 \\', '  where a = 1', `${C}`].join('\n'))).toEqual(['2 sql', '3 sql'])
  })

  it('`$1` e a chave solta no texto do template não são interpolação', () => {
    expect(modelos([`const q = sql${C}`, '  select $1', '  where a = $2', `${C}`].join('\n'))).toEqual(['2 sql', '3 sql'])
    expect(modelos([`const q = sql${C}`, '  select 1 {', '  where a = 1', `${C}`].join('\n'))).toEqual(['2 sql', '3 sql'])
  })

  it('a linha em que o template fecha, com texto antes da crase, é mista', () => {
    expect(modelos([`const q = sql${C}`, '  select 1', `  where a = 1 ${C}`].join('\n'))).toEqual(['2 sql', '3 sql mista'])
  })

  it('o código depois de uma divisão, de uma aspa solta e de uma barra solta continua lido', () => {
    expect(modelos(`const m = a / 2, q = sql${C}x is null${C}`)).toEqual(['1 sql mista'])
    expect(modelos(["<p>don't</p>", `const q = sql${C}`, '  select 1', `${C}`].join('\n'))).toEqual(['3 sql'])
    expect(modelos([`const a = /`, `const q = sql${C}`, '  select 1', `${C}`].join('\n'))).toEqual(['3 sql'])
  })

  const sobre = (arquivo: string, ...trechos: string[]): Mutacao => ({ arquivo, teste: 'apps/api/test/x.int.test.ts', caso: null, antes: trechos, depois: [] })
  const doTemplate: LinhaAcrescentada[] = [
    { arquivo: 'apps/api/src/q.repository.ts', linha: 2, texto: '  where x = 1', modelo: 'sql' },
    { arquivo: 'apps/api/src/q.repository.ts', linha: 3, texto: '  -- só um comentário', modelo: 'sql' },
    { arquivo: 'apps/api/src/q.repository.ts', linha: 4, texto: 'end', modelo: 'lua' },
    { arquivo: 'apps/api/src/q.repository.ts', linha: 5, texto: '  )', modelo: 'sql' },
    { arquivo: 'apps/api/src/q.repository.ts', linha: 6, texto: "  redis.call('SET', k, v)", modelo: 'lua' },
  ]

  it('a linha de SQL ou de Lua é listada sem condição de TypeScript; comentário e fecho solto, não', () => {
    const faltando = linhasSemBloco(doTemplate, [])
    expect(faltando.map((item) => `${String(item.linha)} ${item.condicoes.join('+')}`)).toEqual(['2 sql', '6 lua'])
  })

  it('o bloco do mesmo arquivo que cita a linha do template a tira da lista', () => {
    expect(linhasSemBloco(doTemplate, [sobre('apps/api/src/q.repository.ts', 'where x = 1')]).map((item) => item.linha)).toEqual([6])
    expect(linhasSemBloco(doTemplate, [sobre('apps/api/src/outro.ts', 'where x = 1')]).map((item) => item.linha)).toEqual([2, 6])
  })

  it('a linha mista é lida como TypeScript e como template: leva o modelo, e os termos dela viram itens', () => {
    const mistas: LinhaAcrescentada[] = [
      { arquivo: 'apps/api/src/q.repository.ts', linha: 4, texto: '  ...(a && b ? [sql`x is null`] : []),', modelo: 'sql', mista: true },
      { arquivo: 'apps/api/src/q.repository.ts', linha: 9, texto: '  const q = sql`a = 1`', modelo: 'sql', mista: true },
    ]
    expect(linhasSemBloco(mistas, []).map((item) => `${String(item.linha)} ${item.condicoes.join('+')} ${item.termo ?? '-'}`)).toEqual(['4 &&+?:+sql a', '4 &&+?:+sql b', '9 sql -'])
  })

  it('a linha de template não é lida como TypeScript: um && de Lua não vira termo', () => {
    const lua: LinhaAcrescentada[] = [{ arquivo: 'apps/api/src/q.ts', linha: 2, texto: 'if a && b then', modelo: 'lua' }]
    expect(linhasSemBloco(lua, []).map((item) => `${item.condicoes.join('+')} ${item.termo ?? '-'}`)).toEqual(['lua -'])
  })
})

describe('o --faltando junta as linhas de um and/or de várias linhas (M4 da retro da X6)', () => {
  const arg = (fonte: string[]) => [...argumentosDeVariasLinhas(fonte.join('\n'))].sort(([a], [b]) => a - b).map(([n, argumentos]) => `${String(n)}: ${argumentos.map((a) => a.termo).join(' | ')}`)

  it.each([
    {
      nome: 'um argumento por linha, com a abertura em `.where(and(`',
      fonte: ['return db', '  .where(and(', '    eq(t.escolaId, escolaId),', '    this.#semResposta(),', '  ))'],
      linhas: ['3: eq(t.escolaId, escolaId)', '4: this.#semResposta()'],
    },
    { nome: 'o primeiro argumento na linha do and(', fonte: ['and(eq(a, 1),', '  eq(b, 2),', ')'], linhas: ['1: eq(a, 1)', '2: eq(b, 2)'] },
    { nome: 'dois argumentos na mesma linha', fonte: ['or(', '  eq(a, 1), eq(b, 2),', '  eq(c, 3),', ')'], linhas: ['2: eq(a, 1) | eq(b, 2)', '3: eq(c, 3)'] },
    { nome: 'sem a vírgula do último argumento', fonte: ['and(', '  eq(a, 1),', '  eq(b, 2)', ')'], linhas: ['2: eq(a, 1)', '3: eq(b, 2)'] },
    {
      nome: 'or dentro de and: cada linha de dentro é do argumento mais interno',
      fonte: ['and(', '  eq(a, 1),', '  or(', '    eq(b, 2),', '    eq(c, 3),', '  ),', ')'],
      linhas: ['2: eq(a, 1)', '3: or(', '4: eq(b, 2)', '5: eq(c, 3)', '6: or('],
    },
    {
      nome: 'argumento de várias linhas: todas as linhas são dele, e o termo é a primeira',
      fonte: ['and(', '  eq(a, 1),', '  inArray(', '    b,', '    [1, 2],', '  ),', ')'],
      linhas: ['2: eq(a, 1)', '3: inArray(', '4: inArray(', '5: inArray(', '6: inArray('],
    },
    {
      nome: 'vírgula e parêntese dentro de texto entre aspas simples e duplas e de modelo, com crase escapada',
      fonte: ['and(', "  eq(a, 'x,)'),", '  eq(b, "y,)"),', '  sql`c, )`,', '  sql`d \\`, )`,', ')'],
      linhas: ["2: eq(a, 'x,)')", '3: eq(b, "y,)")', '4: sql`c, )`', '5: sql`d \\`, )`'],
    },
    { nome: 'argumentos na coluna zero', fonte: ['and(', 'eq(a, 1),', 'eq(b, 2),', ')'], linhas: ['2: eq(a, 1)', '3: eq(b, 2)'] },
    { nome: 'divisão e multiplicação coladas ao operando', fonte: ['and(', '  eq(a/b*c, 1),', '  d,', ')'], linhas: ['2: eq(a/b*c, 1)', '3: d'] },
    { nome: 'colchete e chave direto no and, com vírgula dentro', fonte: ['and(', '  [a, b],', '  { c: 1, d: 2 },', '  e,', ')'], linhas: ['2: [a, b]', '3: { c: 1, d: 2 }', '4: e'] },
    { nome: 'um fecho sem abertura antes do and', fonte: ['a)', 'and(', '  x,', '  y,', ')'], linhas: ['3: x', '4: y'] },
    { nome: 'espaços repetidos dentro do argumento', fonte: ['and(', '  eq(a,   1),', '  b,', ')'], linhas: ['2: eq(a, 1)', '3: b'] },
    {
      nome: 'comentário no fim da primeira linha de um argumento de várias linhas',
      fonte: ['and(', '  inArray( // nota', '    b,', '  ),', '  c,', ')'],
      linhas: ['2: inArray(', '3: inArray(', '4: inArray(', '5: c'],
    },
    { nome: 'comentário no meio e no começo de um argumento', fonte: ['and(', '  eq(a, 1), // um, dois)', '  /* x, y */ eq(b, 2),', ')'], linhas: ['2: eq(a, 1)', '3: eq(b, 2)'] },
    { nome: 'expressão regular com parêntese', fonte: ['or(', '  x.test(/a,)/),', '  y,', ')'], linhas: ['2: x.test(/a,)/)', '3: y'] },
  ])('os argumentos de $nome', ({ fonte, linhas }) => {
    expect(arg(fonte)).toEqual(linhas)
  })

  it.each([
    { nome: 'and de uma linha só', fonte: ['return and(eq(a, 1), eq(b, 2))'] },
    { nome: 'and de várias linhas com um argumento só', fonte: ['and(', '  eq(a, 1),', ')'] },
    { nome: 'função de nome maior, que não é and', fonte: ['brand(', '  a,', '  b,', ')'] },
    { nome: 'chamada que não é and nem or', fonte: ['eq(', '  a,', '  b,', ')'] },
    { nome: 'and em texto entre aspas', fonte: ["const t = 'and('", '  + a,', '  + b'] },
    { nome: 'and em comentário', fonte: ['// and(', '//   a,', '//   b,', '// )'] },
    { nome: 'colchete depois de and', fonte: ['and[', '  a,', '  b,', ']'] },
  ])('não há argumentos em $nome', ({ fonte }) => {
    expect(arg(fonte)).toEqual([])
  })

  it('cada argumento leva a primeira linha dele e os irmãos, sem repetir o que é igual', () => {
    const mapa = argumentosDeVariasLinhas(['and(', '  eq(a, 1),', '  inArray(', '    b,', '  ),', '  eq(a, 1),', ')'].join('\n'))
    expect(mapa.get(2)).toEqual([{ de: 2, termo: 'eq(a, 1)', irmaos: ['inArray('] }])
    expect(mapa.get(4)).toEqual([{ de: 3, termo: 'inArray(', irmaos: ['eq(a, 1)'] }])
  })

  const linha = (texto: string, linhaNo: number, mapa?: ReturnType<typeof argumentosDeVariasLinhas>): LinhaAcrescentada => {
    const argumentos = mapa?.get(linhaNo)
    return { arquivo: 'apps/api/src/pedidos.repository.ts', linha: linhaNo, texto, ...(argumentos === undefined ? {} : { argumentos }) }
  }
  const FONTE = ['return db', '  .where(and(', '    eq(pedidos.escolaId, escolaId),', '    eq(pedidos.id, id),', '    this.#semResposta(),', '  ))'].join('\n')
  const grupos = argumentosDeVariasLinhas(FONTE)
  const novas = (...numeros: number[]) => numeros.map((n) => linha(FONTE.split('\n')[n - 1] ?? '', n, grupos))
  const itens = (faltando: ReturnType<typeof linhasSemBloco>) => faltando.map((item) => `${String(item.linha)} ${item.termo ?? '-'}`)
  const bloco2 = (antes: string[], depois: string[], arquivo = 'apps/api/src/pedidos.repository.ts'): Mutacao => ({ arquivo, teste: 'apps/api/test/x.int.test.ts', caso: null, antes, depois })

  it('cada linha de argumento do and de várias linhas é listada com o termo dela', () => {
    const faltando = linhasSemBloco(novas(3, 4, 5), [])
    expect(itens(faltando)).toEqual(['3 eq(pedidos.escolaId, escolaId)', '4 eq(pedidos.id, id)', '5 this.#semResposta()'])
    expect(faltando.map((item) => item.condicoes)).toEqual([['termos'], ['termos'], ['termos']])
  })

  it('a linha de um argumento antigo não entra: só a linha nova', () => {
    expect(itens(linhasSemBloco(novas(5), []))).toEqual(['5 this.#semResposta()'])
  })

  it('o bloco que tira o argumento e deixa os irmãos o alcança, ainda que os irmãos fiquem em outras linhas', () => {
    const tiraOEscopo = bloco2(['.where(and(', 'eq(pedidos.escolaId, escolaId),', 'eq(pedidos.id, id),'], ['.where(and(', 'eq(pedidos.id, id),'])
    expect(itens(linhasSemBloco(novas(3, 4, 5), [tiraOEscopo]))).toEqual(['4 eq(pedidos.id, id)', '5 this.#semResposta()'])
    const tiraSoOArgumento = bloco2(['this.#semResposta(),'], [])
    expect(itens(linhasSemBloco(novas(3, 4, 5), [tiraSoOArgumento]))).toEqual(['3 eq(pedidos.escolaId, escolaId)', '4 eq(pedidos.id, id)'])
  })

  it('o bloco que cita a linha só como contexto, ou tira o irmão junto, não alcança o argumento', () => {
    const contexto = bloco2(['.where(and(', 'eq(pedidos.escolaId, escolaId),', 'eq(pedidos.id, id),'], ['.where(and(', 'eq(pedidos.escolaId, escolaId),', 'eq(pedidos.id, id),', 'true,'])
    expect(itens(linhasSemBloco(novas(3), [contexto]))).toEqual(['3 eq(pedidos.escolaId, escolaId)'])
    const tiraOsDois = bloco2(['eq(pedidos.escolaId, escolaId),', 'eq(pedidos.id, id),'], ['true,'])
    expect(itens(linhasSemBloco(novas(3, 4), [tiraOsDois]))).toEqual(['3 eq(pedidos.escolaId, escolaId)', '4 eq(pedidos.id, id)'])
  })

  it('o bloco que não cita o argumento não o alcança, ainda que nenhum irmão saia', () => {
    expect(itens(linhasSemBloco(novas(3), [bloco2(['return outra'], [])]))).toEqual(['3 eq(pedidos.escolaId, escolaId)'])
  })

  it('o bloco de outro arquivo não alcança o argumento', () => {
    expect(itens(linhasSemBloco(novas(5), [bloco2(['this.#semResposta(),'], [], 'apps/api/src/outro.repository.ts')]))).toEqual(['5 this.#semResposta()'])
  })

  it('o motivo com a crase igual ao termo o tira da lista; a crase com a linha inteira, não', () => {
    expect(itens(linhasSemBloco(novas(4, 5), [], 'O `this.#semResposta()` só estreita o tipo.'))).toEqual(['4 eq(pedidos.id, id)'])
    expect(itens(linhasSemBloco(novas(5), [], 'O `this.#semResposta(),` só estreita o tipo.'))).toEqual(['5 this.#semResposta()'])
  })

  it('o argumento de várias linhas é um item só, na primeira linha nova dele', () => {
    const fonte = ['and(', '  eq(a, 1),', '  inArray(', '    b,', '    [1, 2],', '  ),', ')'].join('\n')
    const mapa = argumentosDeVariasLinhas(fonte)
    const todas = fonte.split('\n').map((texto, i) => linha(texto, i + 1, mapa))
    expect(itens(linhasSemBloco(todas, []))).toEqual(['2 eq(a, 1)', '3 inArray('])
  })

  it('a linha de dentro do and de várias linhas com um termo composto também lista os termos dela', () => {
    const fonte = ['and(', '  eq(a, 1),', '  ok && eq(b, 2),', ')'].join('\n')
    const mapa = argumentosDeVariasLinhas(fonte)
    const faltando = linhasSemBloco([linha('  ok && eq(b, 2),', 3, mapa)], [])
    expect(itens(faltando)).toEqual(['3 ok && eq(b, 2)', '3 ok', '3 eq(b, 2)'])
    expect(faltando.map((item) => item.condicoes)).toEqual([['&&'], ['&&'], ['&&']])
  })

  it('a condição de uma linha que só continua um argumento de várias linhas segue listada, e um bloco que a muta a tira', () => {
    const fonte = ['const r = and(', '  eq(t.escolaId, escolaId),', '  inArray(', '    t.id,', '    ids ?? [],', '  ),', '  eq(t.ano, ano ?? atual),', ')'].join('\n')
    const mapa = argumentosDeVariasLinhas(fonte)
    const todas = fonte.split('\n').map((texto, i) => linha(texto, i + 1, mapa))
    const faltando = linhasSemBloco(todas, [])
    expect(itens(faltando)).toEqual(['2 eq(t.escolaId, escolaId)', '3 inArray(', '5 -', '7 eq(t.ano, ano ?? atual)'])
    expect(faltando[2]?.condicoes).toEqual(['??'])
    expect(itens(linhasSemBloco(todas, [bloco2(['ids ?? [],'], ['ids,'])]))).toEqual(['2 eq(t.escolaId, escolaId)', '3 inArray(', '7 eq(t.ano, ano ?? atual)'])
  })

  it('o argumento de texto igual em duas consultas do mesmo arquivo é listado nas duas', () => {
    const consulta = (nome: string) => [`export function ${nome}() {`, '  return and(', '    eq(t.escolaId, escolaId),', '    eq(t.id, id),', '  )', '}']
    const fonte = [...consulta('a'), ...consulta('b')].join('\n')
    const mapa = argumentosDeVariasLinhas(fonte)
    const todas = fonte.split('\n').map((texto, i) => linha(texto, i + 1, mapa))
    expect(itens(linhasSemBloco(todas, []))).toEqual(['3 eq(t.escolaId, escolaId)', '4 eq(t.id, id)', '9 eq(t.escolaId, escolaId)', '10 eq(t.id, id)'])
  })

  it('o relatório diz o termo do argumento', () => {
    expect(relatorioDoFaltando(linhasSemBloco(novas(5), []), 'tasks/prd-x/3_task.md')).toBe(
      'Linhas novas de produção com condição que nenhum bloco de tasks/prd-x/3_task.md alcança (1):\n' +
        '  apps/api/src/pedidos.repository.ts:5  [termos]  this.#semResposta(),  (termo `this.#semResposta()`)\n',
    )
  })
})

describe('--faltando, sobre uma árvore de verdade', { timeout: 60_000 }, () => {
  const script = join(dirname(fileURLToPath(import.meta.url)), 'mutacoes.ts')

  /** Um repositório com um arquivo de produção versionado, um de teste e o documento da tarefa. */
  function repositorio(documento: string, comTools = false): string {
    const raiz = mkdtempSync(join(tmpdir(), 'faltando-'))
    const git = (...argumentos: string[]) => execFileSync('git', argumentos, { cwd: raiz, stdio: 'pipe' })
    git('init', '-q')
    git('config', 'user.email', 'teste@exemplo.com')
    git('config', 'user.name', 'Teste')
    for (const [arquivo, conteudo] of Object.entries({ 'apps/api/src/velho.ts': 'export const a = 1\n', 'apps/api/test/velho.int.test.ts': '// teste\n', 'tasks/prd-x/3_task.md': documento })) {
      mkdirSync(dirname(join(raiz, arquivo)), { recursive: true })
      writeFileSync(join(raiz, arquivo), conteudo)
    }
    if (comTools) {
      for (const arquivo of ['tools/ci/velho.ts', 'tools/ci/velho.test.ts', 'tools/ci/__fixtures__/velho.ts']) {
        mkdirSync(dirname(join(raiz, arquivo)), { recursive: true })
        writeFileSync(join(raiz, arquivo), 'export const a = 1\n')
      }
    }
    git('add', '-A')
    git('commit', '-q', '-m', 'base')
    writeFileSync(join(raiz, 'apps/api/src/velho.ts'), 'export const a = 1\nexport const b = a && 2\n')
    // No índice, como na hora do commit: `git diff` sem o HEAD não o veria.
    git('add', 'apps/api/src/velho.ts')
    writeFileSync(join(raiz, 'apps/api/test/velho.int.test.ts'), '// teste\nif (x) y\n')
    writeFileSync(join(raiz, 'apps/api/src/novo.ts'), 'export function f(x: number) {\n  if (x > 1) return 1\n  return 0\n}\n')
    if (comTools) {
      // Versionado e no índice, como na hora do commit; o teste e a fixture versionados também mudam, e não entram.
      writeFileSync(join(raiz, 'tools/ci/velho.ts'), 'export const a = 1\nexport const c = a || 3\n')
      git('add', 'tools/ci/velho.ts')
      writeFileSync(join(raiz, 'tools/ci/velho.test.ts'), 'export const a = 1\nif (x) y\n')
      writeFileSync(join(raiz, 'tools/ci/__fixtures__/velho.ts'), 'export const a = 1\nif (x) y\n')
      // Arquivos novos: o código entra; o teste, a fixture, o documento e o dado não.
      writeFileSync(join(raiz, 'tools/ci/novo.ts'), 'export function g(x: number) {\n  if (x > 1) return 1\n  return 0\n}\n')
      writeFileSync(join(raiz, 'tools/ci/novo.test.ts'), 'if (x) y\n')
      mkdirSync(join(raiz, 'tools/ci/fixtures'), { recursive: true })
      writeFileSync(join(raiz, 'tools/ci/fixtures/novo.ts'), 'if (x) y\n')
      writeFileSync(join(raiz, 'tools/ci/LEIAME.md'), 'se a && b, então if (c)\n')
    }
    return raiz
  }

  const rodar = (raiz: string) =>
    spawnSync(process.execPath, [...process.execArgv, script, '--faltando', 'tasks/prd-x/3_task.md'], { cwd: raiz, encoding: 'utf8', env: { ...process.env, CLAUDE_PROJECT_DIR: raiz } })

  it('lê o diff dos versionados e as linhas dos arquivos novos, e deixa o teste de fora', () => {
    const raiz = repositorio('# Tarefa\n')
    expect(linhasNovasDaArvore(raiz).map((linha) => `${linha.arquivo}:${String(linha.linha)}`)).toEqual([
      'apps/api/src/velho.ts:2',
      'apps/api/src/novo.ts:1',
      'apps/api/src/novo.ts:2',
      'apps/api/src/novo.ts:3',
      'apps/api/src/novo.ts:4',
    ])
  })

  it('lê também tools/: o diff dos versionados e as linhas dos arquivos novos, fora teste, fixture e documento', () => {
    const raiz = repositorio('# Tarefa\n', true)
    expect(linhasNovasDaArvore(raiz).map((linha) => `${linha.arquivo}:${String(linha.linha)}`)).toEqual([
      'apps/api/src/velho.ts:2',
      'tools/ci/velho.ts:2',
      'apps/api/src/novo.ts:1',
      'apps/api/src/novo.ts:2',
      'apps/api/src/novo.ts:3',
      'apps/api/src/novo.ts:4',
      'tools/ci/novo.ts:1',
      'tools/ci/novo.ts:2',
      'tools/ci/novo.ts:3',
      'tools/ci/novo.ts:4',
    ])
  })

  it('lista a condição nova de tools/ e sai 0; o bloco do arquivo de tools/ a tira da lista', () => {
    const sem = rodar(repositorio('# Tarefa\n', true))
    expect(sem.status).toBe(0)
    expect(sem.stdout).toBe(
      'Linhas novas de produção com condição que nenhum bloco de tasks/prd-x/3_task.md alcança (6):\n' +
        '  apps/api/src/novo.ts:2  [if]  if (x > 1) return 1\n' +
        '  apps/api/src/velho.ts:2  [&&]  export const b = a && 2  (termo `a`)\n' +
        '  apps/api/src/velho.ts:2  [&&]  export const b = a && 2  (termo `2`)\n' +
        '  tools/ci/novo.ts:2  [if]  if (x > 1) return 1\n' +
        '  tools/ci/velho.ts:2  [||]  export const c = a || 3  (termo `a`)\n' +
        '  tools/ci/velho.ts:2  [||]  export const c = a || 3  (termo `3`)\n',
    )
    const umPorTermo = [
      bloco('arquivo: tools/ci/velho.ts', 'teste: tools/ci/velho.test.ts', '- export const c = a || 3', '+ export const c = a'),
      bloco('arquivo: tools/ci/velho.ts', 'teste: tools/ci/velho.test.ts', '- export const c = a || 3', '+ export const c = 3'),
      bloco('arquivo: tools/ci/novo.ts', 'teste: tools/ci/velho.test.ts', '- if (x > 1) return 1'),
    ]
    const com = rodar(repositorio(`# Tarefa\n\n${umPorTermo.join('\n\n')}\n`, true))
    expect(com.stdout).toBe(
      'Linhas novas de produção com condição que nenhum bloco de tasks/prd-x/3_task.md alcança (3):\n' +
        '  apps/api/src/novo.ts:2  [if]  if (x > 1) return 1\n' +
        '  apps/api/src/velho.ts:2  [&&]  export const b = a && 2  (termo `a`)\n' +
        '  apps/api/src/velho.ts:2  [&&]  export const b = a && 2  (termo `2`)\n',
    )
    // Um bloco só para a linha de tools/ (o que tira o `3`) deixa o `a` na lista.
    const umSo = `# Tarefa\n\n${umPorTermo[0]}\n\n${umPorTermo[2]}\n`
    const saida = rodar(repositorio(umSo, true)).stdout
    expect(saida).toContain('  tools/ci/velho.ts:2  [||]  export const c = a || 3  (termo `a`)\n')
    expect(saida).not.toContain('(termo `3`)')
  })

  it('o and de várias linhas de um arquivo novo e de um versionado lista cada linha de argumento, e o bloco que tira o argumento o alcança', () => {
    const REPO = ['export const q = db', '  .where(and(', '    eq(t.escolaId, escolaId),', '    this.#semResposta(),', '  ))'].join('\n') + '\n'
    const VELHO = ['export const a = 1', 'export const w = or(', '  isNull(t.x),', '  gt(t.y, 1),', ')'].join('\n') + '\n'
    const comOsArquivos = (documento: string) => {
      const raiz = repositorio(documento)
      writeFileSync(join(raiz, 'apps/api/src/repo.ts'), REPO)
      writeFileSync(join(raiz, 'apps/api/src/velho.ts'), VELHO)
      execFileSync('git', ['add', 'apps/api/src/velho.ts'], { cwd: raiz, stdio: 'pipe' })
      return raiz
    }
    const lista = rodar(comOsArquivos('# Tarefa\n')).stdout
    expect(lista).toContain('  apps/api/src/repo.ts:3  [termos]  eq(t.escolaId, escolaId),  (termo `eq(t.escolaId, escolaId)`)\n')
    expect(lista).toContain('  apps/api/src/repo.ts:4  [termos]  this.#semResposta(),  (termo `this.#semResposta()`)\n')
    expect(lista).toContain('  apps/api/src/velho.ts:3  [termos]  isNull(t.x),  (termo `isNull(t.x)`)\n')
    expect(lista).toContain('  apps/api/src/velho.ts:4  [termos]  gt(t.y, 1),  (termo `gt(t.y, 1)`)\n')
    const teste = 'teste: apps/api/test/velho.int.test.ts'
    const doc = (...blocos: string[]) => ['# Tarefa', '', ...blocos.flatMap((b) => [b, ''])].join('\n')
    const semEscopo = bloco('arquivo: apps/api/src/repo.ts', teste, '   .where(and(', '-     eq(t.escolaId, escolaId),', '      this.#semResposta(),')
    const semResposta = bloco('arquivo: apps/api/src/repo.ts', teste, '   .where(and(', '      eq(t.escolaId, escolaId),', '-     this.#semResposta(),')
    const soUm = rodar(comOsArquivos(doc(semEscopo))).stdout
    expect(soUm).not.toContain('(termo `eq(t.escolaId, escolaId)`)')
    expect(soUm).toContain('(termo `this.#semResposta()`)')
    expect(rodar(comOsArquivos(doc(semEscopo, semResposta))).stdout).not.toContain('apps/api/src/repo.ts')
  })

  it('lista o que nenhum bloco alcança e sai 0', () => {
    const raiz = repositorio('# Tarefa\n')
    const saida = rodar(raiz)
    expect(saida.status).toBe(0)
    const lista =
      'Linhas novas de produção com condição que nenhum bloco de tasks/prd-x/3_task.md alcança (3):\n' +
      '  apps/api/src/novo.ts:2  [if]  if (x > 1) return 1\n' +
      '  apps/api/src/velho.ts:2  [&&]  export const b = a && 2  (termo `a`)\n' +
      '  apps/api/src/velho.ts:2  [&&]  export const b = a && 2  (termo `2`)\n'
    expect(saida.stdout).toBe(lista)
    // Sem a variável do projeto, a árvore é a do diretório onde o comando roda.
    const semVariavel = spawnSync(process.execPath, [...process.execArgv, script, '--faltando', 'tasks/prd-x/3_task.md'], { cwd: raiz, encoding: 'utf8', env: { ...process.env, CLAUDE_PROJECT_DIR: undefined } })
    expect(semVariavel.stdout).toBe(lista)
  })

  it('rodado sem --faltando, o módulo não faz nada', () => {
    const raiz = repositorio('# Tarefa\n')
    const saida = spawnSync(process.execPath, [...process.execArgv, script], { cwd: raiz, encoding: 'utf8', env: { ...process.env, CLAUDE_PROJECT_DIR: raiz } })
    expect(saida.status).toBe(0)
    expect(saida.stdout).toBe('')
    expect(saida.stderr).toBe('')
  })

  it('com um bloco que cita as linhas, não falta nada, e sai 0', () => {
    const documento = `# Tarefa\n\n${bloco('arquivo: apps/api/src/velho.ts', 'teste: apps/api/test/velho.int.test.ts', '- export const b = a && 2', '+ export const b = a')}\n\n${bloco('arquivo: apps/api/src/velho.ts', 'teste: apps/api/test/velho.int.test.ts', '- export const b = a && 2', '+ export const b = 2')}\n\n${bloco('arquivo: apps/api/src/novo.ts', 'teste: apps/api/test/velho.int.test.ts', '- if (x > 1) return 1')}\n`
    const raiz = repositorio(documento)
    const saida = rodar(raiz)
    expect(saida.status).toBe(0)
    expect(saida.stdout).toBe('Nenhuma linha nova de produção com condição fica sem bloco em tasks/prd-x/3_task.md.\n')
  })

  it('o motivo no documento, entre crases, tira o termo da lista; o texto de dentro de um bloco não vale como motivo', () => {
    const blocos = [
      bloco('arquivo: apps/api/src/velho.ts', 'teste: apps/api/test/velho.int.test.ts', '- export const b = a && 2', '+ export const b = a'),
      bloco('arquivo: apps/api/src/velho.ts', 'teste: apps/api/test/velho.int.test.ts', '- export const b = a && 2', '+ export const b = 2'),
      bloco('arquivo: apps/api/src/novo.ts', 'teste: apps/api/test/velho.int.test.ts', '- if (x > 1) return 1'),
    ].join('\n\n')
    const motivo = 'Um termo sem bloco, com o motivo: o `podeLer` só estreita o tipo.'
    const raiz = repositorio(`# Tarefa\n\n## Mutações\n\n${motivo}\n\n${blocos}\n`)
    writeFileSync(join(raiz, 'apps/api/src/termos.ts'), 'export const ok = podeLer && podeEditar\n')
    expect(rodar(raiz).stdout).toBe(
      'Linhas novas de produção com condição que nenhum bloco de tasks/prd-x/3_task.md alcança (1):\n' + '  apps/api/src/termos.ts:1  [&&]  export const ok = podeLer && podeEditar  (termo `podeEditar`)\n',
    )
    // O texto de dentro de um bloco não é motivo: o `podeEditar` citado só ali continua na lista.
    const citadoNoBloco = bloco('arquivo: apps/api/src/outro.ts', 'teste: apps/api/test/velho.int.test.ts', '- `podeEditar`', '+ x')
    const outra = repositorio(`# Tarefa\n\n## Mutações\n\n${motivo}\n\n${blocos}\n\n${citadoNoBloco}\n`)
    writeFileSync(join(outra, 'apps/api/src/termos.ts'), 'export const ok = podeLer && podeEditar\n')
    expect(rodar(outra).stdout).toContain('(termo `podeEditar`)')
  })

  it('a linha nova de SQL e de Lua em template string é listada, de arquivo novo e de arquivo versionado', () => {
    const raiz = repositorio('# Tarefa\n')
    const git = (...argumentos: string[]) => execFileSync('git', argumentos, { cwd: raiz, stdio: 'pipe' })
    const C = '`'
    writeFileSync(join(raiz, 'apps/api/src/script.ts'), ['export const SCRIPT = ' + C, "local v = redis.call('GET', KEYS[1])", 'return v', C, "export const aviso = 'texto'"].join('\n') + '\n')
    // Versionado: a linha de SQL entra no diff e o arquivo todo é lido para saber que ela está dentro do template.
    writeFileSync(join(raiz, 'apps/api/src/velho.ts'), ['export const a = 1', 'export const q = sql' + C, '  select 1', '  where x = 1', C].join('\n') + '\n')
    git('add', 'apps/api/src/velho.ts')
    const novas = linhasNovasDaArvore(raiz).filter((linha) => linha.modelo !== undefined)
    expect(novas.map((linha) => `${linha.arquivo}:${String(linha.linha)} ${linha.modelo ?? ''}`)).toEqual([
      'apps/api/src/velho.ts:3 sql',
      'apps/api/src/velho.ts:4 sql',
      'apps/api/src/script.ts:2 lua',
      'apps/api/src/script.ts:3 lua',
    ])
    const lista = rodar(raiz).stdout
    expect(lista).toContain("  apps/api/src/script.ts:2  [lua]  local v = redis.call('GET', KEYS[1])\n")
    expect(lista).toContain('  apps/api/src/velho.ts:4  [sql]  where x = 1\n')
  })

  it('importado por outro script, o módulo não roda o --faltando, ainda que o argumento seja o dele', () => {
    const raiz = repositorio('# Tarefa\n')
    const importador = join(mkdtempSync(join(tmpdir(), 'importador-')), 'importador.ts')
    writeFileSync(importador, `import ${JSON.stringify(script)}\n`)
    const saida = spawnSync(process.execPath, [...process.execArgv, importador, '--faltando', 'tasks/prd-x/3_task.md'], { cwd: raiz, encoding: 'utf8', env: { ...process.env, CLAUDE_PROJECT_DIR: raiz } })
    expect(saida.status).toBe(0)
    expect(saida.stdout).toBe('')
  })

  it('sem o documento, o uso sai 2; documento que não existe, avisa e sai 0', () => {
    const raiz = repositorio('# Tarefa\n')
    const semDocumento = spawnSync(process.execPath, [...process.execArgv, script, '--faltando'], { cwd: raiz, encoding: 'utf8', env: { ...process.env, CLAUDE_PROJECT_DIR: raiz } })
    expect(semDocumento.status).toBe(2)
    expect(semDocumento.stderr).toMatch(/^uso: node tools\/processo\/mutacoes\.ts --faltando/)
    const inexistente = spawnSync(process.execPath, [...process.execArgv, script, '--faltando', 'tasks/nao-existe.md'], { cwd: raiz, encoding: 'utf8', env: { ...process.env, CLAUDE_PROJECT_DIR: raiz } })
    expect(inexistente.status).toBe(0)
    expect(inexistente.stdout).toMatch(/^não foi possível listar as linhas sem bloco/)
  })
})

const MIN = 60_000

describe('o prazo da mutada', () => {
  it('é o maior entre 3 × a limpa, o testTimeout e 60 s, e nunca passa de 10 min', () => {
    expect(prazoDaMutada(30_000, 5_000)).toBe(90_000)
    expect(prazoDaMutada(1_000, 120_000)).toBe(120_000)
    expect(prazoDaMutada(1_000, 2_000)).toBe(60_000)
    expect(prazoDaMutada(4 * MIN, 5_000)).toBe(10 * MIN)
    expect(prazoDaMutada(1_000, 20 * MIN)).toBe(10 * MIN)
  })
})

describe('o testTimeout que o projeto e o caso declaram', () => {
  it('o projeto: unidade fica no padrão do Vitest, integração e infra leem o da configuração, e e2e e arquivo sem tipo ficam no do Playwright', () => {
    const configuracao = 'const integracao = {\n  testTimeout: 90_000,\n  hookTimeout: 180_000,\n}\n'
    expect(testTimeoutDoProjeto(configuracao, 'unidade')).toBe(5_000)
    expect(testTimeoutDoProjeto(configuracao, 'integracao')).toBe(90_000)
    expect(testTimeoutDoProjeto(configuracao, 'infra')).toBe(90_000)
    expect(testTimeoutDoProjeto('', 'integracao')).toBe(5_000)
    expect(testTimeoutDoProjeto(configuracao, 'e2e')).toBe(30_000)
    expect(testTimeoutDoProjeto(configuracao, null)).toBe(30_000)
  })

  it('o do vitest.config.ts de verdade é o que o portão usa: 60 s na integração e na infra', () => {
    const configuracao = readFileSync(join(import.meta.dirname, '../../vitest.config.ts'), 'utf8')
    expect(testTimeoutDoProjeto(configuracao, 'integracao')).toBe(60_000)
    expect(testTimeoutDoProjeto(configuracao, 'infra')).toBe(60_000)
  })

  it('o da mutação: o do caso quando ele declara, senão o do projeto na árvore, e o padrão sem configuração nem tipo', () => {
    const raiz = mkdtempSync(join(tmpdir(), 'mutacoes-timeout-'))
    writeFileSync(join(raiz, 'a.int.test.ts'), "it('o lento', async () => {}, 120_000)\nit('o comum', async () => {})\n")
    writeFileSync(join(raiz, 'b.spec.ts'), '// e2e\n')
    writeFileSync(join(raiz, 'README.md'), '# x\n')
    const de = (teste: string, caso: string | null) => testTimeoutDaMutacao(raiz, { ...mutacao(), teste, caso })
    expect(de('a.int.test.ts', 'o lento')).toBe(120_000)
    // Sem configuração na árvore, o projeto fica no padrão do Vitest.
    expect(de('a.int.test.ts', 'o comum')).toBe(5_000)
    writeFileSync(join(raiz, 'vitest.config.ts'), 'const integracao = { testTimeout: 75_000 }\n')
    expect(de('a.int.test.ts', 'o comum')).toBe(75_000)
    expect(de('b.spec.ts', null)).toBe(30_000)
    expect(de('README.md', null)).toBe(30_000)
  })

  it('o caso: o último argumento do it, { timeout }, test.setTimeout e test.slow, e só o trecho dele', () => {
    const fonte = [
      "it('a lenta', async () => {",
      '  await x()',
      '}, 120_000)',
      '',
      "it('a com objeto', { timeout: 90_000 }, async () => {})",
      '',
      "test('a do e2e', async () => {",
      '  test.setTimeout(45_000)',
      '})',
      '',
      "test('a lenta do e2e', async () => {",
      '  test.slow()',
      '})',
      '',
      "it('a sem prazo', async () => {",
      '  expect(f({ a: 1 }, 2)).toBe(3)',
      '})',
      '',
      "it('a última', async () => {}, 7_000)",
    ].join('\n')
    expect(testTimeoutDoCaso(fonte, 'a lenta')).toBe(120_000)
    expect(testTimeoutDoCaso(fonte, 'a com objeto')).toBe(90_000)
    expect(testTimeoutDoCaso(fonte, 'a do e2e')).toBe(45_000)
    expect(testTimeoutDoCaso(fonte, 'a lenta do e2e')).toBe(90_000)
    // O prazo do caso seguinte não vaza para o que não declara.
    expect(testTimeoutDoCaso(fonte, 'a sem prazo')).toBeNull()
    expect(testTimeoutDoCaso(fonte, 'a última')).toBe(7_000)
    expect(testTimeoutDoCaso(fonte, 'não existe')).toBeNull()
    expect(testTimeoutDoCaso(fonte, null)).toBeNull()
  })
})

describe('a mutada que passa do prazo, com o relógio injetado', () => {
  function arvore(configuracao?: string, fonteDoTeste = '// teste\n'): string {
    const raiz = mkdtempSync(join(tmpdir(), 'mutacoes-prazo-'))
    const arquivos: Record<string, string> = { 'apps/api/src/pedidos.repository.ts': REPOSITORIO, 'apps/api/test/pedidos.int.test.ts': fonteDoTeste }
    if (configuracao !== undefined) arquivos['vitest.config.ts'] = configuracao
    for (const [arquivo, conteudo] of Object.entries(arquivos)) {
      mkdirSync(dirname(join(raiz, arquivo)), { recursive: true })
      writeFileSync(join(raiz, arquivo), conteudo)
    }
    return raiz
  }
  const fonte = (raiz: string) => readFileSync(join(raiz, 'apps/api/src/pedidos.repository.ts'), 'utf8')

  /** A corrida limpa leva `limpaMs`; a mutada, `mutadaMs`, e cai (ou passa, se `mutadaPassa`). */
  function conferir(raiz: string, limpaMs: number, mutadaMs: number, opcoes: { mutadaPassa?: boolean; testTimeoutMs?: number; caso?: string | null } = {}) {
    let agora = 0
    const prazos: (number | undefined)[] = []
    const avisos: string[] = []
    let corridas = 0
    const rodar: Rodar = (_comando, prazo) => {
      corridas += 1
      prazos.push(prazo)
      if (corridas === 1) {
        agora += limpaMs
        return true
      }
      agora += mutadaMs
      return opcoes.mutadaPassa ?? false
    }
    const resultados = conferirMutacoes(raiz, [mutacao({ caso: opcoes.caso ?? null })], rodar, (texto) => avisos.push(texto), {
      agora: () => agora,
      ...(opcoes.testTimeoutMs !== undefined ? { testTimeoutMs: () => opcoes.testTimeoutMs ?? 0 } : {}),
    })
    return { resultados, prazos, avisos, corridas }
  }

  it('(e) limpa de 1 s e mutada de 61 s: recusada, e o arquivo volta', () => {
    const raiz = arvore()
    const { resultados, avisos } = conferir(raiz, 1_000, 61_000)
    expect(resultados.map((resultado) => resultado.veredito)).toEqual(['recusada'])
    expect(resultados[0]?.motivo).toMatch(/passou do prazo de 60 s/)
    expect(avisos.join('')).toMatch(/^✗ .*passou do prazo/)
    expect(fonte(raiz)).toBe(REPOSITORIO)
  })

  it('(f) limpa de 4 min: o prazo é 10 min, e não 12, e a mutada de 11 min é recusada', () => {
    const { resultados, prazos } = conferir(arvore(), 4 * MIN, 11 * MIN)
    expect(resultados.map((resultado) => resultado.veredito)).toEqual(['recusada'])
    expect(prazos).toEqual([10 * MIN, 10 * MIN])
    expect(resultados[0]?.motivo).toMatch(/prazo de 600 s.*até 10 min/)
  })

  it('o prazo vai à corrida: o teto na limpa, e o calculado na mutada', () => {
    const { prazos } = conferir(arvore(), 30_000, 1_000, { testTimeoutMs: 5_000 })
    expect(prazos).toEqual([10 * MIN, 90_000])
  })

  it('(d) a limpa acima do teto falha dizendo isso, e nada é mutado', () => {
    const raiz = arvore()
    const { resultados, corridas } = conferir(raiz, 11 * MIN, 1_000, { mutadaPassa: false })
    expect(resultados.map((resultado) => resultado.veredito)).toEqual(['recusada'])
    expect(resultados[0]?.motivo).toMatch(/corrida limpa.*passou do teto de 10 min/)
    // Só a limpa correu: a mutada não chegou a rodar.
    expect(corridas).toBe(1)
    expect(fonte(raiz)).toBe(REPOSITORIO)
  })

  it('a limpa que a corrida diz que foi morta no teto também falha como estourada, mesmo com o relógio no prazo', () => {
    const raiz = arvore()
    let corridas = 0
    const resultados = conferirMutacoes(raiz, [mutacao()], () => {
      corridas += 1
      return 'estourou'
    })
    expect(resultados[0]).toMatchObject({ veredito: 'recusada' })
    expect(resultados[0]?.motivo).toMatch(/passou do teto/)
    expect(corridas).toBe(1)
  })

  it('a mutada que a corrida diz que foi morta é recusada, mesmo com o relógio abaixo do prazo', () => {
    const raiz = arvore()
    let corridas = 0
    const resultados = conferirMutacoes(raiz, [mutacao()], () => {
      corridas += 1
      return corridas === 1 ? true : 'estourou'
    })
    expect(resultados[0]).toMatchObject({ veredito: 'recusada' })
    expect(resultados[0]?.motivo).toMatch(/passou do prazo/)
    expect(fonte(raiz)).toBe(REPOSITORIO)
  })

  it('mutada que falha rápido é vermelha, e a que passa é verde', () => {
    expect(conferir(arvore(), 1_000, 2_000).resultados.map((resultado) => resultado.veredito)).toEqual(['vermelho'])
    expect(conferir(arvore(), 1_000, 2_000, { mutadaPassa: true }).resultados.map((resultado) => resultado.veredito)).toEqual(['verde'])
  })

  it('limpa de 1 s, testTimeout de 2 s e mutada que falha em 5 s: vermelha, pelo piso de 60 s', () => {
    expect(conferir(arvore(), 1_000, 5_000, { testTimeoutMs: 2_000 }).resultados.map((resultado) => resultado.veredito)).toEqual(['vermelho'])
  })

  it('limpa de 30 s e mutada que falha em 80 s: vermelha, pelas 3 vezes a limpa', () => {
    expect(conferir(arvore(), 30_000, 80_000).resultados.map((resultado) => resultado.veredito)).toEqual(['vermelho'])
    expect(conferir(arvore(), 30_000, 91_000).resultados.map((resultado) => resultado.veredito)).toEqual(['recusada'])
  })

  it('limpa de 1 s, testTimeout do projeto de 120 s e mutada que falha em 90 s: vermelha, o prazo é o da configuração', () => {
    const raiz = arvore('const integracao = {\n  testTimeout: 120_000,\n}\n')
    expect(conferir(raiz, 1_000, 90_000).resultados.map((resultado) => resultado.veredito)).toEqual(['vermelho'])
  })

  it('o testTimeout injetado vale mais que o da árvore', () => {
    const raiz = arvore('const integracao = {\n  testTimeout: 5_000,\n}\n')
    expect(conferir(raiz, 1_000, 90_000, { testTimeoutMs: 120_000 }).resultados.map((resultado) => resultado.veredito)).toEqual(['vermelho'])
    expect(conferir(raiz, 1_000, 90_000).resultados.map((resultado) => resultado.veredito)).toEqual(['recusada'])
  })

  it('limpa de 1 s, projeto com 5 s e caso que declara 120 s: a mutada que falha em 90 s é vermelha, vale o do caso', () => {
    const raiz = arvore('const integracao = {\n  testTimeout: 5_000,\n}\n', "it('o caso lento', async () => {}, 120_000)\n")
    expect(conferir(raiz, 1_000, 90_000, { caso: 'o caso lento' }).resultados.map((resultado) => resultado.veredito)).toEqual(['vermelho'])
    // Sem o caso, ou com outro nome, o prazo é o piso, e os mesmos 90 s estouram.
    expect(conferir(raiz, 1_000, 90_000, { caso: 'outro caso' }).resultados.map((resultado) => resultado.veredito)).toEqual(['recusada'])
  })
})

const MUTACOES_TS = fileURLToPath(new URL('./mutacoes.ts', import.meta.url))

/** O pid do neto que o "teste" gravou em `neto.pid`, ou `null` enquanto o arquivo não existe ou ainda está vazio. */
function pidDoNeto(raiz: string): number | null {
  try {
    const texto = readFileSync(join(raiz, 'neto.pid'), 'utf8').trim()
    return texto === '' ? null : Number(texto)
  } catch {
    return null
  }
}

/** O neto morreu: o `kill -0` diz `ESRCH`. Espera até dois segundos, porque quem o recolhe é o init. */
async function morreu(pid: number): Promise<boolean> {
  for (let tentativa = 0; tentativa < 40; tentativa += 1) {
    try {
      process.kill(pid, 0)
    } catch (erro) {
      if ((erro as NodeJS.ErrnoException).code === 'ESRCH') return true
    }
    await new Promise((resolver) => setTimeout(resolver, 50))
  }
  return false
}

/** Higiene do teste que falhou: o neto que dorme 600 s não fica vivo depois dele. */
function limpar(raiz: string): void {
  const pid = pidDoNeto(raiz)
  if (pid === null) return
  try {
    process.kill(pid, 'SIGKILL')
  } catch {
    // já morreu
  }
}

describe('o supervisor da corrida, como processo de verdade', () => {
  const arquivosDe = (raiz: string) => ({ neto: join(raiz, 'neto.pid'), marcador: join(raiz, 'tratou.txt') })
  const pasta = () => mkdtempSync(join(tmpdir(), 'supervisor-'))


  /**
   * O supervisor sozinho, com prazo e espera de verdade e um limite do lado do teste: supervisor que não termina volta
   * `travou` em vez de prender o teste (e, no portão, a mutação inteira até o prazo dela).
   */
  async function supervisionado(comando: string[], opcoes: { prazoMs: number; esperaMs: number; sinalQuando?: { quando: () => boolean; sinal: NodeJS.Signals }; limiteMs?: number }) {
    const supervisor = spawn(process.execPath, [...process.execArgv, MUTACOES_TS, MARCA_DO_SUPERVISOR, String(opcoes.prazoMs), String(opcoes.esperaMs), '--', ...comando], { stdio: 'ignore' })
    const inicio = Date.now()
    const saida = new Promise<number | 'travou'>((resolver) => {
      supervisor.on('close', (codigo) => resolver(codigo ?? 255))
      setTimeout(() => resolver('travou'), opcoes.limiteMs ?? 6_000)
    })
    // O sinal só sai quando `quando` diz que o grupo já está de pé (o `sh` gravou o neto): os handlers do supervisor são
    // registrados no mesmo tick do `spawn` do teste, então esse arquivo prova que eles existem, e o teste não depende de
    // quanto o Node leva para subir.
    if (opcoes.sinalQuando) {
      const { quando, sinal } = opcoes.sinalQuando
      const espiar = setInterval(() => {
        if (!quando()) return
        clearInterval(espiar)
        supervisor.kill(sinal)
      }, 25)
    }
    const codigo = await saida
    supervisor.kill('SIGKILL')
    return { codigo, durouMs: Date.now() - inicio }
  }

  it('o comando que passa sai 0, o que cai sai 1, e o programa que nem abre sai 127', async () => {
    expect((await supervisionado(['sh', '-c', 'exit 0'], { prazoMs: 30_000, esperaMs: 500 })).codigo).toBe(0)
    expect((await supervisionado(['sh', '-c', 'exit 3'], { prazoMs: 30_000, esperaMs: 500 })).codigo).toBe(1)
    expect((await supervisionado(['programa-que-nao-existe-xyz'], { prazoMs: 30_000, esperaMs: 500 })).codigo).toBe(127)
  }, 40_000)

  it('passado o prazo, mata o grupo e sai com o código do prazo, e o neto morre', async () => {
    const raiz = pasta()
    try {
      const { codigo, durouMs } = await supervisionado(['sh', '-c', `sleep 600 & echo $! > ${arquivosDe(raiz).neto}; wait`], { prazoMs: 700, esperaMs: 500 })
      expect(codigo).toBe(SAIDA_DO_PRAZO)
      expect(durouMs).toBeLessThan(5_000)
      expect(await morreu(Number(readFileSync(arquivosDe(raiz).neto, 'utf8')))).toBe(true)
    } finally {
      limpar(raiz)
    }
  }, 40_000)

  it('o SIGTERM chega primeiro, e o SIGKILL só depois da espera: quem trata o sinal tem tempo de acabar', async () => {
    const raiz = pasta()
    const { marcador, neto } = arquivosDe(raiz)
    try {
      const tratador = `trap 'sleep 0.4; echo tratou > ${marcador}; exit 0' TERM; sleep 600 & echo $! > ${neto}; wait`
      const { codigo, durouMs } = await supervisionado(['sh', '-c', tratador], { prazoMs: 700, esperaMs: 20_000, limiteMs: 30_000 })
      expect(codigo).toBe(SAIDA_DO_PRAZO)
      expect(existsSync(marcador)).toBe(true)
      // O grupo acabou com o tratador: não esperou os 20 s da espera.
      expect(durouMs).toBeLessThan(10_000)
    } finally {
      limpar(raiz)
    }
  }, 40_000)

  it('o prazo e um sinal que chega depois mandam um SIGTERM só: o terminar roda uma vez', async () => {
    const raiz = pasta()
    const { marcador, neto } = arquivosDe(raiz)
    try {
      // O tratador não sai: o grupo só acaba no SIGKILL, e cada SIGTERM que chega deixa uma linha.
      const tratador = `trap 'echo tratou >> ${marcador}' TERM; sleep 600 & echo $! > ${neto}; while :; do sleep 0.1; done`
      // Depois do prazo (a primeira linha existe), um SIGINT no supervisor: sem a guarda, abriria outro terminar e outro SIGTERM.
      const { codigo } = await supervisionado(['sh', '-c', tratador], { prazoMs: 700, esperaMs: 1_500, sinalQuando: { quando: () => existsSync(marcador), sinal: 'SIGINT' } })
      expect(codigo).toBe(SAIDA_DO_PRAZO)
      expect(readFileSync(marcador, 'utf8').trim().split('\n')).toEqual(['tratou'])
    } finally {
      limpar(raiz)
    }
  }, 40_000)

  it('o neto que ignora o SIGTERM morre pelo SIGKILL, e o supervisor sai passada a espera', async () => {
    const raiz = pasta()
    const { neto } = arquivosDe(raiz)
    try {
      const { codigo, durouMs } = await supervisionado(['sh', '-c', `trap '' TERM; sleep 600 & echo $! > ${neto}; wait`], { prazoMs: 700, esperaMs: 600 })
      expect(codigo).toBe(SAIDA_DO_PRAZO)
      expect(durouMs).toBeLessThan(5_000)
      expect(await morreu(Number(readFileSync(neto, 'utf8')))).toBe(true)
    } finally {
      limpar(raiz)
    }
  }, 40_000)

  it.each(['SIGINT', 'SIGTERM', 'SIGHUP'] as const)('o %s no supervisor leva o grupo do teste junto: o Ctrl-C do portão não deixa neto', async (sinal) => {
    const raiz = pasta()
    const { neto } = arquivosDe(raiz)
    try {
      const { codigo } = await supervisionado(['sh', '-c', `sleep 600 & echo $! > ${neto}; wait`], { prazoMs: 60_000, esperaMs: 500, sinalQuando: { quando: () => pidDoNeto(raiz) !== null, sinal } })
      expect(codigo).toBe(SAIDA_DO_PRAZO)
      expect(await morreu(Number(readFileSync(neto, 'utf8')))).toBe(true)
    } finally {
      limpar(raiz)
    }
  }, 40_000)

  it('o teste que sai e deixa um neto vivo leva o grupo junto: o neto morre, e o código continua o do teste (M5 da retro da X7)', async () => {
    const raiz = pasta()
    const { neto } = arquivosDe(raiz)
    try {
      // O `sh` sai 0 na hora e o `sleep` fica no grupo: sem isso o neto segura o `flock` da fila de carga depois do teste que passou.
      const passou = await supervisionado(['sh', '-c', `sleep 600 & echo $! > ${neto}; exit 0`], { prazoMs: 30_000, esperaMs: 500 })
      expect(passou.codigo).toBe(0)
      expect(await morreu(Number(readFileSync(neto, 'utf8')))).toBe(true)
      rmSync(neto)
      const caiu = await supervisionado(['sh', '-c', `sleep 600 & echo $! > ${neto}; exit 3`], { prazoMs: 30_000, esperaMs: 500 })
      expect(caiu.codigo).toBe(1)
      expect(await morreu(Number(readFileSync(neto, 'utf8')))).toBe(true)
    } finally {
      limpar(raiz)
    }
  }, 40_000)

  it('o neto que ignora o SIGTERM no fim do teste também morre, pelo SIGKILL depois da espera, e o código continua o do teste', async () => {
    const raiz = pasta()
    const { neto } = arquivosDe(raiz)
    try {
      const { codigo, durouMs } = await supervisionado(['sh', '-c', `(trap '' TERM; sleep 600) & echo $! > ${neto}; exit 0`], { prazoMs: 30_000, esperaMs: 600 })
      expect(codigo).toBe(0)
      expect(durouMs).toBeLessThan(5_000)
      expect(await morreu(Number(readFileSync(neto, 'utf8')))).toBe(true)
    } finally {
      limpar(raiz)
    }
  }, 40_000)

  it('o sinal que chega no primeiro instante, mandado pelo próprio teste, já encontra o tratador: o grupo morre e o supervisor sai com o código do prazo (M5 da retro da X7)', async () => {
    const raiz = pasta()
    const { neto } = arquivosDe(raiz)
    try {
      // O `sh` manda o SIGINT ao supervisor no primeiro instante, logo depois de abrir o neto: o tratador tem de existir antes de o
      // grupo existir, e não logo depois (a janela entre o `spawn` e o `process.on`, em que o sinal mata o supervisor e deixa o grupo vivo).
      const { codigo } = await supervisionado(['sh', '-c', `sleep 600 & echo $! > ${neto}; kill -INT $PPID; wait`], { prazoMs: 60_000, esperaMs: 500 })
      expect(codigo).toBe(SAIDA_DO_PRAZO)
      // E o grupo do filho acabou: o neto que o `sh` abriu antes do sinal não sobrevive ao supervisor.
      expect(await morreu(Number(readFileSync(neto, 'utf8')))).toBe(true)
    } finally {
      limpar(raiz)
    }
  }, 40_000)

  it('o arquivo chamado sem a marca não roda supervisor nenhum', () => {
    expect(spawnSync(process.execPath, [...process.execArgv, MUTACOES_TS], { timeout: 20_000 }).status).toBe(0)
  }, 40_000)

  it('o sinal ao grupo diz se ele existe: o grupo vivo recebe, o que acabou não', () => {
    const vivo = spawn('sleep', ['30'], { detached: true, stdio: 'ignore' })
    try {
      expect(sinalAoGrupo(vivo.pid ?? 0, 0)).toBe(true)
    } finally {
      vivo.kill('SIGKILL')
    }
    expect(sinalAoGrupo(spawnSync('true').pid, 'SIGTERM')).toBe(false)
  })
})

describe('o Ctrl-C no portão devolve o arquivo mutado (M5 da retro da X7)', () => {
  const FONTE = "const modo = 'normal'\n"
  const mutacaoDaFonte: Mutacao = { arquivo: 'fonte.ts', teste: 'fonte.test.ts', caso: null, antes: ["const modo = 'normal'"], depois: ["const modo = 'trava'"] }

  /** O que o portão faz com uma mutação, como processo: o "teste" passa com a fonte intacta e, mutada, dorme com um neto. */
  function montar() {
    const raiz = mkdtempSync(join(tmpdir(), 'ctrl-c-'))
    writeFileSync(join(raiz, 'fonte.ts'), FONTE)
    // Executável, como o hook de shell que o portão muta: devolver a fonte não pode tirar o bit.
    chmodSync(join(raiz, 'fonte.ts'), 0o755)
    writeFileSync(join(raiz, 'fonte.test.ts'), '// teste\n')
    const neto = join(raiz, 'neto.pid')
    const script = `if grep -q trava ${join(raiz, 'fonte.ts')}; then sleep 600 & echo $! > ${neto}; wait; fi`
    const ponte = join(raiz, 'ponte.ts')
    // `conferirMutacoes` e `rodarCalado` do arquivo vivo: o que o `portao-local.ts` chama, sem as suítes.
    writeFileSync(
      ponte,
      [
        `import { conferirMutacoes, rodarCalado } from ${JSON.stringify(pathToFileURL(MUTACOES_TS).href)}`,
        `const real = rodarCalado(${JSON.stringify(raiz)})`,
        `conferirMutacoes(${JSON.stringify(raiz)}, [${JSON.stringify(mutacaoDaFonte)}], (_comando, prazo, restaurar) => real(['sh', '-c', ${JSON.stringify(script)}], prazo, restaurar), () => undefined, { prazoDaMutada: () => 60_000, testTimeoutMs: () => 0 })`,
      ].join('\n'),
    )
    return { raiz, neto, ponte }
  }

  async function esperarAte(condicao: () => boolean, ms: number): Promise<boolean> {
    for (let tentativa = 0; tentativa < ms / 50 && !condicao(); tentativa += 1) await new Promise((resolver) => setTimeout(resolver, 50))
    return condicao()
  }

  it('o caminho normal do rodarCalado com a restauração: a fonte volta como era, com o modo dela', () => {
    const raiz = mkdtempSync(join(tmpdir(), 'restaura-'))
    try {
      const fonte = join(raiz, 'fonte.sh')
      writeFileSync(fonte, 'original\n')
      chmodSync(fonte, 0o755)
      // O que a mutada deixa no disco: o conteúdo muda, o modo não (o `writeFileSync` mantém o do arquivo que já existe).
      writeFileSync(fonte, 'mutada\n')
      expect(rodarCalado(raiz)(['sh', '-c', 'exit 0'], 30_000, { arquivo: fonte, original: 'original\n' })).toBe(true)
      expect(readFileSync(fonte, 'utf8')).toBe('original\n')
      expect(statSync(fonte).mode & 0o777).toBe(0o755)
      // Fonte 0644 continua 0644: o supervisor não escolhe o modo.
      chmodSync(fonte, 0o644)
      writeFileSync(fonte, 'mutada\n')
      expect(rodarCalado(raiz)(['sh', '-c', 'exit 1'], 30_000, { arquivo: fonte, original: 'original\n' })).toBe(false)
      expect(statSync(fonte).mode & 0o777).toBe(0o644)
      expect(readFileSync(fonte, 'utf8')).toBe('original\n')
    } finally {
      rmSync(raiz, { recursive: true, force: true })
    }
  }, 40_000)

  it.each(['SIGINT', 'SIGHUP'] as const)('o %s no grupo do portão (o que o terminal manda): o supervisor mata o grupo do teste, devolve a fonte e o neto morre', async (sinal) => {
    const { raiz, neto, ponte } = montar()
    // O grupo próprio faz da ponte o "portão" e do supervisor um colega de grupo, como no terminal: o sinal vai a ambos, e não ao grupo do teste.
    const portao = spawn(process.execPath, [...process.execArgv, ponte], { detached: true, stdio: 'ignore' })
    try {
      expect(await esperarAte(() => existsSync(neto) && readFileSync(neto, 'utf8').trim() !== '', 20_000)).toBe(true)
      // A fonte está mutada enquanto o teste dorme: é o que o Ctrl-C encontra.
      expect(readFileSync(join(raiz, 'fonte.ts'), 'utf8')).toContain('trava')
      process.kill(-(portao.pid ?? 0), sinal)
      expect(await esperarAte(() => readFileSync(join(raiz, 'fonte.ts'), 'utf8') === FONTE, 15_000)).toBe(true)
      expect(statSync(join(raiz, 'fonte.ts')).mode & 0o777).toBe(0o755)
      expect(await morreu(Number(readFileSync(neto, 'utf8')))).toBe(true)
    } finally {
      portao.kill('SIGKILL')
      limpar(raiz)
      rmSync(raiz, { recursive: true, force: true })
    }
  }, 60_000)
})

describe('rodar calado: a corrida pelo supervisor, e a mutada que trava até o prazo', () => {
  const FONTE = "const modo = 'normal'\n"
  const arquivos = (raiz: string) => ({ fonte: join(raiz, 'fonte.ts'), neto: join(raiz, 'neto.pid'), trava: join(raiz, 'carga.lock') })

  function arvore(): string {
    const raiz = mkdtempSync(join(tmpdir(), 'mutacoes-processo-'))
    writeFileSync(join(raiz, 'fonte.ts'), FONTE)
    writeFileSync(join(raiz, 'fonte.test.ts'), '// teste\n')
    return raiz
  }
  const mutacaoDaFonte: Mutacao = { arquivo: 'fonte.ts', teste: 'fonte.test.ts', caso: null, antes: ["const modo = 'normal'"], depois: ["const modo = 'trava'"] }

  /** O "teste": passa com a fonte intacta e, mutada, abre um neto que dorme e espera por ele. */
  function scriptQueTrava(raiz: string, trava = false): string {
    const { fonte, neto, trava: arquivoDaTrava } = arquivos(raiz)
    const dorme = trava ? `flock ${arquivoDaTrava} sh -c 'sleep 600 & echo $! > ${neto}; wait'` : `sleep 600 & echo $! > ${neto}; wait`
    return `if grep -q trava ${fonte}; then ${dorme}; fi`
  }


  /** O prazo da mutada é o injetado de 2 s: quem não o repassa à corrida volta vermelho já aqui, e não depois de esperar o prazo inteiro. */
  function conferirComProcesso(raiz: string, script: string) {
    const real = rodarCalado(raiz)
    const inicio = Date.now()
    const resultados = conferirMutacoes(
      raiz,
      [mutacaoDaFonte],
      (_comando, prazo) => {
        if (prazo !== 10 * MIN && prazo !== 2_000) throw new Error(`prazo inesperado: ${String(prazo)}`)
        return real(['sh', '-c', script], prazo)
      },
      () => undefined,
      { prazoDaMutada: () => 2_000, testTimeoutMs: () => 0 },
    )
    return { resultados, durouMs: Date.now() - inicio }
  }

  it('(a), (b) e (c): sai no prazo, recusada, com o neto morto e o arquivo de volta', async () => {
    const raiz = arvore()
    try {
      const { resultados, durouMs } = conferirComProcesso(raiz, scriptQueTrava(raiz))
      expect(resultados.map((resultado) => resultado.veredito)).toEqual(['recusada'])
      expect(resultados[0]?.motivo).toMatch(/passou do prazo/)
      // O teste dormiria 600 s: voltou em poucos.
      expect(durouMs).toBeLessThan(20_000)
      // O neto: o `sleep` que o `sh` abriu, e não o `sh`.
      expect(await morreu(Number(readFileSync(arquivos(raiz).neto, 'utf8')))).toBe(true)
      expect(readFileSync(arquivos(raiz).fonte, 'utf8')).toBe(FONTE)
    } finally {
      limpar(raiz)
    }
  }, 40_000)

  it('depois do prazo, uma segunda corrida pega o flock', () => {
    const raiz = arvore()
    try {
      const { resultados } = conferirComProcesso(raiz, scriptQueTrava(raiz, true))
      expect(resultados.map((resultado) => resultado.veredito)).toEqual(['recusada'])
      expect(spawnSync('flock', ['-n', arquivos(raiz).trava, 'true']).status).toBe(0)
    } finally {
      limpar(raiz)
    }
  }, 40_000)

  it('o teste que passa dentro do prazo não é morto: passou é verdadeiro, caiu é falso, e estourou diz que estourou', () => {
    const real = rodarCalado(arvore())
    expect(real(['sh', '-c', 'exit 0'], 30_000)).toBe(true)
    expect(real(['sh', '-c', 'exit 3'], 30_000)).toBe(false)
    expect(real(['sh', '-c', 'sleep 30'], 500)).toBe('estourou')
  }, 40_000)

  it('a espera até o SIGKILL é a injetada: o teste que ignora o SIGTERM é morto em segundos, e não nos 5 s do padrão', () => {
    const inicio = Date.now()
    const corrida = rodarCalado(arvore(), { esperaAteSigkillMs: 300 })(['sh', '-c', "trap '' TERM; sleep 600 & wait"], 500)
    expect(corrida).toBe('estourou')
    // Com a espera do padrão a corrida não volta antes de 5,5 s (0,5 s de prazo e 5 s de espera): abaixo disso, a espera foi a injetada. A folga
    // é da partida do Node, que com a máquina carregada passa de 2 s.
    expect(Date.now() - inicio).toBeLessThan(5_500)
  }, 40_000)

  it('sem o prazo, a corrida vale o teto de 10 min, e não estoura em segundos', () => {
    expect(rodarCalado(arvore())(['sh', '-c', 'sleep 0.3'])).toBe(true)
  }, 40_000)

  it('o supervisor que roda é a cópia do arquivo, e não o arquivo vivo que a mutação altera', () => {
    const raiz = arvore()
    const saida = join(raiz, 'supervisor.txt')
    expect(rodarCalado(raiz)(['sh', '-c', `tr '\\0' ' ' < /proc/$PPID/cmdline > ${saida}`], 30_000)).toBe(true)
    const linhaDeComando = readFileSync(saida, 'utf8')
    expect(linhaDeComando).toMatch(/educa-supervisor-[0-9a-f]{16}\.ts --supervisionar-corrida/)
    expect(linhaDeComando).not.toContain('tools/processo/mutacoes.ts')
  }, 40_000)
})

describe('o portão confere as mutações do documento, e a web reconstruída é parte da conferência', () => {
  const documento = 'tasks/prd-x/3_task.md'
  const TELA = 'export const Tela = () => <Menu />\n'
  const deTela: Mutacao = { arquivo: 'apps/web/src/Tela.tsx', teste: 'e2e/areas.spec.ts', caso: 'o aluno acha', antes: ['<Menu />'], depois: ['<Nada />'] }
  const deRepositorio = mutacao()

  function arvore(): string {
    const raiz = mkdtempSync(join(tmpdir(), 'mutacoes-documento-'))
    const arquivos: Record<string, string> = {
      'apps/web/src/Tela.tsx': TELA,
      'e2e/areas.spec.ts': '// e2e\n',
      'apps/api/src/pedidos.repository.ts': REPOSITORIO,
      'apps/api/test/pedidos.int.test.ts': '// teste\n',
    }
    for (const [arquivo, conteudo] of Object.entries(arquivos)) {
      mkdirSync(dirname(join(raiz, arquivo)), { recursive: true })
      writeFileSync(join(raiz, arquivo), conteudo)
    }
    return raiz
  }
  const texto = (...mutacoes: Mutacao[]) =>
    mutacoes
      .map((m) =>
        bloco(
          `arquivo: ${m.arquivo}`,
          `teste: ${m.teste}${m.caso ? ` › ${m.caso}` : ''}`,
          ...m.antes.map((linha, indice) => (m.depois[indice] === linha ? ` ${linha}` : `-${linha}`)),
          ...m.depois.filter((linha) => !m.antes.includes(linha)).map((linha) => `+${linha}`),
        ),
      )
      .join('\n\n')

  /** A web mutada cai no teste; a corrida de reconstrução (a última, com o fonte de volta) devolve o que o teste manda. */
  function conferir(raiz: string, conteudo: string, reconstrucao: boolean | 'estourou', aoRodar: (corrida: string) => void = () => undefined) {
    const avisos: string[] = []
    const corridas: string[] = []
    const resultado = conferirMutacoesDoDocumento(
      raiz,
      documento,
      conteudo,
      (comando) => {
        const tela = readFileSync(join(raiz, 'apps/web/src/Tela.tsx'), 'utf8')
        const mutada = !tela.includes('<Menu />') || !readFileSync(join(raiz, 'apps/api/src/pedidos.repository.ts'), 'utf8').includes('eq(pedidos.escolaId, escolaId),\n      eq(pedidos.id, id),')
        const rotulo = `${comando.includes('tools/ci/e2e.ts') ? 'e2e' : 'vitest'}${mutada ? ' mutado' : ''}`
        corridas.push(rotulo)
        aoRodar(rotulo)
        if (!mutada && comando.includes('tools/ci/e2e.ts') && corridas.filter((corrida) => corrida === 'e2e').length > 1) return reconstrucao
        return !mutada
      },
      (aviso) => avisos.push(aviso),
    )
    return { resultado, avisos, corridas }
  }

  it('documento sem bloco não tem carimbo nem corrida; bloco malformado é o vermelho, sem corrida', () => {
    const raiz = arvore()
    const semBloco = conferir(raiz, '## Mutações\n\nnenhuma\n', true)
    expect(semBloco.resultado).toEqual({})
    expect(semBloco.corridas).toEqual([])
    const malformado = conferir(raiz, bloco('arquivo: a.ts', '- x'), true)
    expect(malformado.resultado).toEqual({ vermelho: 'mutação 1: falta a linha "teste:"' })
    expect(malformado.corridas).toEqual([])
  })

  it('mutação que deixa o teste vermelho por erro de carga reprova o portão: sem carimbo', () => {
    const raiz = arvore()
    const avisos: string[] = []
    let corridas = 0
    const resultado = conferirMutacoesDoDocumento(
      raiz,
      documento,
      texto(deRepositorio),
      () => {
        corridas += 1
        return corridas === 1 ? true : 'carga'
      },
      (aviso) => avisos.push(aviso),
    )
    expect(resultado).toEqual({ vermelho: '1 de 1 mutações não deixaram o teste vermelho ou foram recusadas' })
    expect(avisos.join('')).toContain('erro de carga')
  })

  it('todas vermelhas e sem tela: o carimbo, sem reconstruir nada', () => {
    const raiz = arvore()
    const { resultado, corridas, avisos } = conferir(raiz, texto(deRepositorio), true)
    const { mutacoes } = lerMutacoes(texto(deRepositorio))
    expect(resultado).toEqual({ carimbo: { documento, impressao: impressaoDasMutacoes(mutacoes), total: 1 } })
    expect(corridas).toEqual(['vitest', 'vitest mutado'])
    expect(avisos.join('')).toContain(`▶ mutações de ${documento} (1)`)
  })

  it('a tela mutada é reconstruída do fonte de volta, e reconstruída é o carimbo', () => {
    const raiz = arvore()
    const { resultado, corridas } = conferir(raiz, texto(deTela), true)
    expect(resultado).toMatchObject({ carimbo: { documento, total: 1 } })
    // A limpa, a mutada e a reconstrução, com o fonte restaurado.
    expect(corridas).toEqual(['e2e', 'e2e mutado', 'e2e'])
    expect(readFileSync(join(raiz, 'apps/web/src/Tela.tsx'), 'utf8')).toBe(TELA)
  })

  it('a reconstrução que passa do teto deixa o portão vermelho, sem carimbo, dizendo o teto', () => {
    const raiz = arvore()
    const { resultado } = conferir(raiz, texto(deTela), 'estourou')
    expect(resultado).toEqual({ vermelho: 'a web não reconstruiu depois das mutações: a corrida passou do teto de 10 min' })
  })

  it('a reconstrução que cai deixa o portão vermelho, sem carimbo', () => {
    const raiz = arvore()
    expect(conferir(raiz, texto(deTela), false).resultado).toEqual({ vermelho: 'a web não reconstruiu depois das mutações' })
  })

  it('mutação que reprovou é o vermelho, e a web é reconstruída mesmo assim', () => {
    const raiz = arvore()
    const { resultado, corridas } = conferirComTesteVerde(raiz)
    expect(resultado).toEqual({ vermelho: '1 de 1 mutações não deixaram o teste vermelho ou foram recusadas' })
    // limpa, mutada (continuou verde) e a reconstrução.
    expect(corridas).toEqual(['e2e', 'e2e mutado', 'e2e'])
  })

  function conferirComTesteVerde(raiz: string) {
    const corridas: string[] = []
    const resultado = conferirMutacoesDoDocumento(
      raiz,
      documento,
      texto(deTela),
      (comando) => {
        const mutada = !readFileSync(join(raiz, 'apps/web/src/Tela.tsx'), 'utf8').includes('<Menu />')
        corridas.push(`${comando.includes('tools/ci/e2e.ts') ? 'e2e' : 'vitest'}${mutada ? ' mutado' : ''}`)
        // Verde em todas: a mutada não derruba o teste.
        return true
      },
      () => undefined,
    )
    return { resultado, corridas }
  }

  it('reconstruir: sem mutação de tela não roda nada, e só a corrida verdadeira é reconstrução', () => {
    const corridas: string[][] = []
    const com = (devolve: boolean | 'estourou', ...mutacoes: Mutacao[]) =>
      reconstruirDepoisDasMutacoes(mutacoes, (comando) => {
        corridas.push(comando)
        return devolve
      })
    expect(com(false, deRepositorio)).toBeNull()
    expect(corridas).toEqual([])
    expect(com(true, deRepositorio, deTela)).toBeNull()
    expect(com(false, deTela)).toBe('a web não reconstruiu depois das mutações')
    expect(com('estourou', deTela)).toMatch(/passou do teto de 10 min/)
    // A última mutação de tela é a que dá o comando da reconstrução.
    const outra: Mutacao = { ...deTela, caso: 'outro caso' }
    corridas.length = 0
    com(true, deTela, outra, deRepositorio)
    expect(corridas).toHaveLength(1)
    expect(corridas[0]).toContain('--grep=outro caso')
  })
})

describe('o relatório da corrida: só o caso que rodou e falhou prova a cláusula', { timeout: 60_000 }, () => {
  const RAIZ = fileURLToPath(new URL('../..', import.meta.url))
  // As pastas que os casos criam saem no fim de cada um, o symlink de `node_modules` junto (o `rmSync` não segue link).
  const criadas: string[] = []
  const temporaria = (prefixo: string): string => {
    const dir = mkdtempSync(join(tmpdir(), prefixo))
    criadas.push(dir)
    return dir
  }
  afterEach(() => {
    for (const dir of criadas.splice(0)) rmSync(dir, { recursive: true, force: true })
  })
  // As formas abaixo são as que o Vitest 5 e o Playwright 1.63 gravaram em 24/10/2026 (cortadas ao que a leitura usa).
  const vitest = (falhos: number, suitesFalhas: number, total = falhos) => JSON.stringify({ numTotalTests: total, numFailedTests: falhos, numFailedTestSuites: suitesFalhas, success: false })
  const playwright = (inesperados: number, erros: number) => JSON.stringify({ stats: { expected: 1, unexpected: inesperados, skipped: 0, flaky: 0 }, errors: Array.from({ length: erros }, () => ({ message: 'x' })) })

  describe('casoFalhouNoRelatorio', () => {
    it('vitest: um caso que falhou é a asserção; o arquivo que não carrega tem suite falha e nenhum caso', () => {
      expect(casoFalhouNoRelatorio('vitest', vitest(2, 1, 3))).toBe(true)
      // sintaxe e módulo que não existe: numFailedTests 0 e numFailedTestSuites 1
      expect(casoFalhouNoRelatorio('vitest', vitest(0, 1, 0))).toBe(false)
      // nenhum arquivo achado
      expect(casoFalhouNoRelatorio('vitest', vitest(0, 0, 0))).toBe(false)
    })

    it('playwright: caso inesperado é a asserção; a sintaxe tem errors preenchido e nenhum caso inesperado', () => {
      expect(casoFalhouNoRelatorio('playwright', playwright(1, 0))).toBe(true)
      expect(casoFalhouNoRelatorio('playwright', playwright(0, 2))).toBe(false)
      // um caso caiu e houve também erro global: o caso que caiu basta
      expect(casoFalhouNoRelatorio('playwright', playwright(1, 1))).toBe(true)
    })

    it('relatório que não existe, vazio, ilegível ou de outra forma não prova caso nenhum', () => {
      for (const leitor of ['vitest', 'playwright'] as const) {
        expect(casoFalhouNoRelatorio(leitor, null)).toBe(false)
        expect(casoFalhouNoRelatorio(leitor, '')).toBe(false)
        expect(casoFalhouNoRelatorio(leitor, '{"truncado')).toBe(false)
        expect(casoFalhouNoRelatorio(leitor, 'null')).toBe(false)
        expect(casoFalhouNoRelatorio(leitor, '[]')).toBe(false)
        expect(casoFalhouNoRelatorio(leitor, '{}')).toBe(false)
      }
      // a forma de um não vale no outro
      expect(casoFalhouNoRelatorio('vitest', playwright(1, 0))).toBe(false)
      expect(casoFalhouNoRelatorio('playwright', vitest(2, 1))).toBe(false)
      // contagem que não é número
      expect(casoFalhouNoRelatorio('vitest', '{"numFailedTests":"2"}')).toBe(false)
    })
  })

  describe('falhaNaLinhaCerta: a linha do arquivo de teste em que o caso caiu tem o trecho do bloco', () => {
    const TESTE = 'apps/api/test/pedidos.int.test.ts'
    const FONTE = "it('caso', () => {\n  expect(1).toBe(1)\n  expect(lista)\n    .not.toContain('insertAuditoria')\n})\n"
    const TRECHO = ".not.toContain('insertAuditoria')"
    const pilha = (linha: number) => `AssertionError: x\n    at /repo/${TESTE}:${String(linha)}:10\n    at file:///repo/node_modules/vitest/dist/run.js:1628:35`
    const doVitest = (...casos: string[][]) =>
      JSON.stringify({ numFailedTests: casos.length, testResults: [{ assertionResults: [{ status: 'passed', failureMessages: [] }, ...casos.map((failureMessages) => ({ status: 'failed', failureMessages }))] }] })
    const comResultados = (...resultados: object[]) =>
      JSON.stringify({ stats: { unexpected: resultados.length }, suites: [{ suites: [{ specs: [{ tests: [{ results: resultados }] }] }] }] })
    const doPlaywright = (...erros: object[][]) => comResultados(...erros.map((errors) => ({ status: 'failed', errors })))
    const local = (linha: number, file = `/repo/${TESTE}`) => ({ message: 'x', location: { file, line: linha, column: 10 } })

    it('vitest: a primeira linha do arquivo de teste na pilha, e não a das chamadas do próprio Vitest', () => {
      expect(falhaNaLinhaCerta('vitest', doVitest([pilha(4)]), FONTE, TESTE, TRECHO)).toBeNull()
    })

    it('vitest: caso que caiu numa asserção anterior é recusado, e o motivo traz a linha e o texto dela', () => {
      const motivo = falhaNaLinhaCerta('vitest', doVitest([pilha(2)]), FONTE, TESTE, TRECHO)
      expect(motivo).toContain('linha 2')
      expect(motivo).toContain('expect(1).toBe(1)')
    })

    it('vitest: com vários casos vermelhos, basta um cair na linha do trecho', () => {
      expect(falhaNaLinhaCerta('vitest', doVitest([pilha(2)], [pilha(4)]), FONTE, TESTE, TRECHO)).toBeNull()
      expect(falhaNaLinhaCerta('vitest', doVitest([pilha(2)], [pilha(3)]), FONTE, TESTE, TRECHO)).not.toBeNull()
    })

    it('vitest: pilha sem frame do arquivo de teste, ou relatório que não se lê, não prova a linha', () => {
      expect(falhaNaLinhaCerta('vitest', doVitest(['Error: x\n    at file:///repo/node_modules/vitest/dist/run.js:1:1']), FONTE, TESTE, TRECHO)).toMatch(/não achei no relatório a linha/)
      for (const texto of [null, '', '{"truncado']) expect(falhaNaLinhaCerta('vitest', texto, FONTE, TESTE, TRECHO)).toMatch(/não se lê/)
      for (const texto of ['null', '{}']) expect(falhaNaLinhaCerta('vitest', texto, FONTE, TESTE, TRECHO)).toMatch(/não achei no relatório a linha/)
    })

    it('vitest: o frame de outro arquivo cujo caminho só termina igual não é o do arquivo de teste', () => {
      const deOutro = `Error: x\n    at /repo/outro-${TESTE}:4:10`
      expect(falhaNaLinhaCerta('vitest', doVitest([deOutro]), FONTE, TESTE, TRECHO)).toMatch(/não achei no relatório a linha/)
    })

    it('playwright: errors[].location, na linha do trecho ou fora dela', () => {
      expect(falhaNaLinhaCerta('playwright', doPlaywright([local(4)]), FONTE, TESTE, TRECHO)).toBeNull()
      expect(falhaNaLinhaCerta('playwright', doPlaywright([local(2)]), FONTE, TESTE, TRECHO)).toContain('linha 2')
      // O arquivo vem relativo ao testDir, e não absoluto, ou igual ao caminho do bloco.
      expect(falhaNaLinhaCerta('playwright', doPlaywright([local(4, 'pedidos.int.test.ts')]), FONTE, TESTE, TRECHO)).toBeNull()
      expect(falhaNaLinhaCerta('playwright', doPlaywright([local(4, TESTE)]), FONTE, TESTE, TRECHO)).toBeNull()
    })

    it('playwright: o caso que estourou o tempo conta, o erro no campo antigo `error` também, e o erro sem location nem pilha não prova a linha', () => {
      expect(falhaNaLinhaCerta('playwright', comResultados({ status: 'timedOut', errors: [local(4)] }), FONTE, TESTE, TRECHO)).toBeNull()
      expect(falhaNaLinhaCerta('playwright', comResultados({ status: 'passed', errors: [local(4)] }), FONTE, TESTE, TRECHO)).not.toBeNull()
      expect(falhaNaLinhaCerta('playwright', comResultados({ status: 'failed', error: local(4) }), FONTE, TESTE, TRECHO)).toBeNull()
      expect(falhaNaLinhaCerta('playwright', doPlaywright([]), FONTE, TESTE, TRECHO)).toMatch(/não achei no relatório a linha/)
      // Sem `location`, a pilha na mensagem ainda localiza.
      const soPilha = { message: `Error\n    at /repo/${TESTE}:4:3` }
      expect(falhaNaLinhaCerta('playwright', doPlaywright([soPilha]), FONTE, TESTE, TRECHO)).toBeNull()
    })

    it('playwright: erro lançado num apoio (location fora do arquivo de teste) usa o frame do arquivo de teste na pilha; sem ele, não prova', () => {
      const noApoio = { message: 'x', stack: `Error\n    at /repo/e2e/support/p.ts:9:1\n    at /repo/${TESTE}:4:3`, location: { file: '/repo/e2e/support/p.ts', line: 9, column: 1 } }
      expect(falhaNaLinhaCerta('playwright', doPlaywright([noApoio]), FONTE, TESTE, TRECHO)).toBeNull()
      expect(falhaNaLinhaCerta('playwright', doPlaywright([{ message: 'x', location: { file: '/repo/e2e/support/p.ts', line: 9, column: 1 } }]), FONTE, TESTE, TRECHO)).not.toBeNull()
      expect(falhaNaLinhaCerta('playwright', doPlaywright(), FONTE, TESTE, TRECHO)).not.toBeNull()
    })
  })

  describe('prepararRelatorio: o que cada corrida recebe para gravar o relatório', () => {
    it('vitest: o repórter json e o arquivo, depois de tudo o que o comando já tinha, inclusive o -t do caso', () => {
      const comando = ['npx', 'vitest', 'run', '--project', 'unidade', 'a.test.ts', '-t', 'o caso']
      expect(prepararRelatorio(comando, '/tmp/r.json')).toEqual({ comando: [...comando, '--reporter=json', '--outputFile=/tmp/r.json'], env: {}, leitor: 'vitest' })
    })

    it('playwright direto e e2e.ts: o comando não muda, o arquivo vai na variável que o playwright.config.ts já lê', () => {
      for (const comando of [['npx', 'playwright', 'test', 'e2e/a.spec.ts', '--project=chromebook'], ['node', 'tools/ci/e2e.ts', '--manter-ambiente', 'e2e/a.spec.ts', '--project=celular']]) {
        expect(prepararRelatorio(comando, '/tmp/r.json')).toEqual({ comando, env: { [VARIAVEL_DO_RELATORIO_DO_E2E]: '/tmp/r.json' }, leitor: 'playwright' })
      }
    })

    it('comando de outro programa não tem relatório: vale o código de saída', () => {
      expect(prepararRelatorio(['sh', '-c', 'exit 1'], '/tmp/r.json')).toBeNull()
      expect(prepararRelatorio(['npx', 'tsc'], '/tmp/r.json')).toBeNull()
    })

    it('todo comando que comandoDoTeste monta tem relatório', () => {
      const casos: Mutacao[] = [
        mutacao({ teste: 'a/b.test.ts', caso: 'um caso' }),
        mutacao({ teste: 'a/b.int.test.ts' }),
        mutacao({ teste: 'e2e/a.spec.ts', arquivo: 'e2e/support/f.ts' }),
        mutacao({ teste: 'e2e/a.spec.ts', arquivo: 'apps/web/src/T.tsx', projeto: 'celular' }),
      ]
      for (const alvo of casos) expect(prepararRelatorio(comandoDoTeste(alvo) ?? [], '/tmp/r.json')).not.toBeNull()
    })
  })

  describe('rodarCalado lê o relatório de um teste que caiu', () => {
    /** O "teste" é um `sh` que grava o que o teste mandar no arquivo que a corrida pediu e sai com o código dado. */
    function corrida(script: string, leitor: 'vitest' | 'playwright' = 'vitest') {
      const arquivos: string[] = []
      const rodar = rodarCalado(temporaria('relatorio-'), {
        preparar: (comando, arquivo) => {
          arquivos.push(arquivo)
          return { comando, env: { RELATORIO: arquivo }, leitor }
        },
      })
      return { resultado: rodar(['sh', '-c', script], 30_000), arquivos }
    }

    it('saiu 1 com um caso que falhou no relatório: caiu (false); sem caso nenhum, ou sem relatório: carga', () => {
      expect(corrida(`printf '%s' '${vitest(1, 1)}' > "$RELATORIO"; exit 1`).resultado).toBe(false)
      expect(corrida(`printf '%s' '${vitest(0, 1, 0)}' > "$RELATORIO"; exit 1`).resultado).toBe('carga')
      expect(corrida('exit 1').resultado).toBe('carga')
      expect(corrida(`printf '%s' '${playwright(1, 0)}' > "$RELATORIO"; exit 1`, 'playwright').resultado).toBe(false)
      expect(corrida(`printf '%s' '${playwright(0, 2)}' > "$RELATORIO"; exit 1`, 'playwright').resultado).toBe('carga')
    })

    it('passou (0) é verdadeiro, qualquer que seja o relatório; e o prazo estourado segue sendo estourou', () => {
      expect(corrida(`printf '%s' '${vitest(0, 0, 0)}' > "$RELATORIO"; exit 0`).resultado).toBe(true)
      const rodar = rodarCalado(temporaria('relatorio-'), { preparar: (comando, arquivo) => ({ comando, env: { RELATORIO: arquivo }, leitor: 'vitest' }) })
      expect(rodar(['sh', '-c', 'sleep 30'], 500)).toBe('estourou')
    })

    it('a pasta do relatório não sobra depois da corrida', () => {
      const { arquivos } = corrida(`printf '%s' '${vitest(1, 1)}' > "$RELATORIO"; exit 1`)
      expect(arquivos).toHaveLength(1)
      expect(existsSync(dirname(arquivos[0] ?? ''))).toBe(false)
    })

    it('comando sem relatório: o código de saída decide, como antes', () => {
      const rodar = rodarCalado(temporaria('relatorio-'))
      expect(rodar(['sh', '-c', 'exit 3'], 30_000)).toBe(false)
      expect(rodar(['sh', '-c', 'exit 0'], 30_000)).toBe(true)
    })
  })

  describe('com o Vitest e o Playwright de verdade', () => {
    function pasta(arquivos: Record<string, string>): string {
      const dir = temporaria('relatorio-real-')
      for (const [nome, conteudo] of Object.entries(arquivos)) writeFileSync(join(dir, nome), conteudo)
      return dir
    }

    it('vitest: a asserção que falha cai; sintaxe, módulo que não existe e arquivo que não existe são carga', () => {
      const dir = pasta({
        'passa.test.ts': "it('passa', () => { expect(1).toBe(1) })\n",
        'asserta.test.ts': "it('passa', () => { expect(1).toBe(1) })\nit('cai', () => { expect(1).toBe(2) })\n",
        'sintaxe.test.ts': "it('x', () => { const = })\n",
        'modulo.test.ts': "import './nao-existe.ts'\nit('x', () => {})\n",
      })
      const rodar = rodarCalado(RAIZ)
      const comando = (arquivo: string) => ['npx', 'vitest', 'run', '--root', dir, '--globals', arquivo]
      expect(rodar(comando('passa.test.ts'))).toBe(true)
      expect(rodar(comando('asserta.test.ts'))).toBe(false)
      expect(rodar(comando('sintaxe.test.ts'))).toBe('carga')
      expect(rodar(comando('modulo.test.ts'))).toBe('carga')
      expect(rodar(comando('nao-existe.test.ts'))).toBe('carga')
    }, 120_000)

    it('vitest, com "falha:": o caso que cai na asserção certa é false; o que cai antes dela é { outra }', () => {
      const dir = pasta({
        'cai.test.ts': "it('cai', () => {\n  expect(1).toBe(1)\n  expect('abc')\n    .not.toContain('b')\n})\n",
        'cai-antes.test.ts': "it('cai', () => {\n  expect(1).toBe(2)\n  expect('abc')\n    .not.toContain('b')\n})\n",
      })
      const rodar = rodarCalado(RAIZ)
      const comando = (arquivo: string) => ['npx', 'vitest', 'run', '--root', dir, '--globals', arquivo]
      const falha = (arquivo: string) => ({ teste: join(dir, arquivo), trecho: ".not.toContain('b')" })
      expect(rodar(comando('cai.test.ts'), 120_000, undefined, falha('cai.test.ts'))).toBe(false)
      expect(rodar(comando('cai-antes.test.ts'), 120_000, undefined, falha('cai-antes.test.ts'))).toMatchObject({ outra: expect.stringContaining('expect(1).toBe(2)') })
      // Sem a linha, os dois são vermelho de caso, como antes.
      expect(rodar(comando('cai-antes.test.ts'))).toBe(false)
    }, 120_000)

    it('playwright, com "falha:": a mesma conferência pela localização do erro', () => {
      const dir = pasta({
        'pw.config.ts': `import { relatoriosDoPlaywright } from ${JSON.stringify(join(RAIZ, 'tools/ci/duracao-do-e2e.ts'))}\nexport default { testDir: '.', reporter: relatoriosDoPlaywright(false, process.env[${JSON.stringify(VARIAVEL_DO_RELATORIO_DO_E2E)}]) }\n`,
        'cai.spec.ts': "import { test, expect } from '@playwright/test'\ntest('cai', () => {\n  expect(1).toBe(1)\n  expect('abc')\n    .not.toContain('b')\n})\n",
        'cai-antes.spec.ts': "import { test, expect } from '@playwright/test'\ntest('cai', () => {\n  expect(1).toBe(2)\n  expect('abc')\n    .not.toContain('b')\n})\n",
      })
      symlinkSync(join(RAIZ, 'node_modules'), join(dir, 'node_modules'))
      const rodar = rodarCalado(RAIZ)
      const comando = (arquivo: string) => ['npx', 'playwright', 'test', '-c', join(dir, 'pw.config.ts'), join(dir, arquivo)]
      const falha = (arquivo: string) => ({ teste: join(dir, arquivo), trecho: ".not.toContain('b')" })
      expect(rodar(comando('cai.spec.ts'), 120_000, undefined, falha('cai.spec.ts'))).toBe(false)
      expect(rodar(comando('cai-antes.spec.ts'), 120_000, undefined, falha('cai-antes.spec.ts'))).toMatchObject({ outra: expect.stringContaining('expect(1).toBe(2)') })
    }, 120_000)

    it('playwright, com a configuração que lê a mesma variável do playwright.config.ts: asserção cai, sintaxe é carga', () => {
      const dir = pasta({
        'pw.config.ts': `import { relatoriosDoPlaywright } from ${JSON.stringify(join(RAIZ, 'tools/ci/duracao-do-e2e.ts'))}\nexport default { testDir: '.', reporter: relatoriosDoPlaywright(false, process.env[${JSON.stringify(VARIAVEL_DO_RELATORIO_DO_E2E)}]) }\n`,
        'passa.spec.ts': "import { test, expect } from '@playwright/test'\ntest('passa', () => { expect(1).toBe(1) })\n",
        'asserta.spec.ts': "import { test, expect } from '@playwright/test'\ntest('cai', () => { expect(1).toBe(2) })\n",
        'sintaxe.spec.ts': "import { test } from '@playwright/test'\ntest('x', () => { const = })\n",
      })
      symlinkSync(join(RAIZ, 'node_modules'), join(dir, 'node_modules'))
      const rodar = rodarCalado(RAIZ)
      const comando = (arquivo: string) => ['npx', 'playwright', 'test', '-c', join(dir, 'pw.config.ts'), join(dir, arquivo)]
      expect(rodar(comando('passa.spec.ts'))).toBe(true)
      expect(rodar(comando('asserta.spec.ts'))).toBe(false)
      expect(rodar(comando('sintaxe.spec.ts'))).toBe('carga')
    }, 120_000)
  })
})

// M1 da retro da F5b, M1 da retro da F6 e M2 da retro da F6b: o `--faltando` lê `infra/scripts/`, o ternário e o `&&` de dentro de `${…}`, o `.for(`,
// o `return` com comparação, o limite do zod de `packages/shared/src` e o `CHECK (`, o `TRIGGER` e o `WHEN (` da migration `.sql`.
describe('o --faltando e o que a F5b, a F6 e a F6b deixaram escapar', () => {
  describe('infra/scripts (M1 da F5b)', () => {
    it.each([
      { arquivo: 'infra/scripts/carga.ts', lido: true },
      { arquivo: 'infra/scripts/k6/montar.ts', lido: true },
      { arquivo: 'infra/scripts/ajuda.mjs', lido: true },
      { arquivo: 'infra/scripts/carga.test.ts', lido: false },
      { arquivo: 'infra/scripts/carga.d.ts', lido: false },
      { arquivo: 'infra/scripts/__fixtures__/dado.ts', lido: false },
      { arquivo: 'infra/scripts/test/ajuda.ts', lido: false },
      { arquivo: 'infra/scripts/LEIAME.md', lido: false },
      { arquivo: 'infra/scripts/restaurar.sh', lido: false },
      { arquivo: 'infra/compose.yml', lido: false },
      { arquivo: 'infra/test/metricas.int.test.ts', lido: false },
      { arquivo: 'infra/k6/prova-online.js', lido: false },
      { arquivo: 'infra/scripts-velhos/x.ts', lido: false },
    ])('o --faltando lê $arquivo: $lido', ({ arquivo, lido }) => {
      expect(ehArquivoDoFaltando(arquivo)).toBe(lido)
    })

    it('o RF17 continua só com apps/*/src e packages/*/src: o script de infra alterado não exige bloco', () => {
      expect(ehArquivoDeProducao('infra/scripts/carga.ts')).toBe(false)
      expect(exigenciaDeMutacao(['infra/scripts/carga.ts'], '# Tarefa\n')).toBeNull()
      expect(exigenciaDeMutacao(['tools/processo/mutacoes.ts'], '# Tarefa\n')).toBeNull()
    })

    it('a condição nova em infra/scripts/carga.ts é listada, e o bloco do mesmo arquivo a tira (o .some → .every da 9.0 da F5b)', () => {
      const nova: LinhaAcrescentada = { arquivo: 'infra/scripts/carga.ts', linha: 12, texto: '  if (resultados.every((r) => r.indisponivel)) return true' }
      expect(linhasSemBloco([nova], []).map((linha) => `${linha.arquivo}:${String(linha.linha)}`)).toEqual(['infra/scripts/carga.ts:12'])
      const doArquivo: Mutacao = { arquivo: 'infra/scripts/carga.ts', teste: 'infra/test/metricas.int.test.ts', caso: null, antes: ['if (resultados.every((r) => r.indisponivel)) return true'], depois: [] }
      expect(linhasSemBloco([nova], [doArquivo])).toEqual([])
    })
  })

  describe('o ternário dentro de ${…} e o .for( (M1 da F6)', () => {
    it.each([
      { nome: 'o ternário da 8.0 da F6', linha: "  const rotulo = `${comSaidas ? ' (com saídas)' : ''} ${nome}`", operador: '?:' },
      { nome: 'o e lógico dentro do modelo', linha: '  const ok = `${a && b}`', operador: '&&' },
      { nome: 'o ou lógico dentro do modelo', linha: '  const ok = `x ${a || b} y`', operador: '||' },
      { nome: 'a coalescência dentro do modelo', linha: '  const nome = `${dado ?? padrao}`', operador: '??' },
      { nome: 'o ternário com texto entre aspas dentro do ${}', linha: "  const t = `${ativo ? 'sim, e a b' : \"não\"} fim`", operador: '?:' },
      { nome: 'o ternário num segundo ${} do mesmo modelo', linha: '  const t = `${a} e ${b ? c : d}`', operador: '?:' },
      { nome: 'o ${} com chaves dentro', linha: '  const t = `${f({ a: 1 }) ?? 2} x`', operador: '??' },
      { nome: 'o .for(\'update\') da 1.0 da F6', linha: "      .for('update')", operador: '.for(' },
      { nome: 'o .for com a tabela, como o repository escreve', linha: "    const [linha] = await this.#lidos(eq(artefato.id, id)).for('update', { of: artefato })", operador: '.for(' },
    ])('$nome é achado', ({ linha, operador }) => {
      expect(condicoesDaLinha(linha)).toContain(operador)
    })

    it.each([
      { nome: 'o texto fixo do modelo com ?, && e ??', linha: '  const t = `quer? a && b ?? c`' },
      { nome: 'o modelo só com ${} simples', linha: '  const t = `${a} e ${b.c}`' },
      { nome: 'o caminho do modelo, com a barra entre dois ${}', linha: '  const caminho = `${base}/${nome}`' },
      { nome: 'o ternário que só aparece no texto fixo do modelo, depois de um ${}', linha: '  const t = `${a} (se b ? c : d)`' },
      { nome: 'o ${ escapado, que é texto', linha: '  const t = `\\${a ? b : c}`' },
      { nome: 'o cifrão que não abre ${}', linha: '  const t = `custa US$ 5 e quer? a && b`' },
      { nome: 'a chave de texto fixo sem cifrão', linha: '  const t = `chave {a && b} fixa`' },
      { nome: 'o ${ que não fecha: a leitura acaba no fim do modelo', linha: '  const t = `${a`' },
      { nome: 'o Symbol.for, que não é trava de linha', linha: "  const chave = Symbol.for('x')" },
      { nome: 'o .for dentro de aspas', linha: "  const aviso = '.for(1)'" },
      { nome: 'o forEach', linha: '  lista.forEach((x) => x)' },
    ])('$nome não é condição', ({ linha }) => {
      expect(condicoesDaLinha(linha)).toEqual([])
    })

    it('a linha com o ternário em ${} aparece no --faltando, e o bloco que a cita a tira', () => {
      const nova: LinhaAcrescentada = { arquivo: 'apps/web/src/Rotulo.tsx', linha: 4, texto: "  const rotulo = `${comSaidas ? ' (com saídas)' : ''} ${nome}`" }
      expect(linhasSemBloco([nova], []).map((linha) => linha.condicoes)).toEqual([['?:']])
      const doArquivo: Mutacao = { arquivo: 'apps/web/src/Rotulo.tsx', teste: 'apps/web/src/Rotulo.test.tsx', caso: null, antes: [nova.texto.trim()], depois: [] }
      expect(linhasSemBloco([nova], [doArquivo])).toEqual([])
    })
  })

  describe('o return com comparação (M2 da F6b, c)', () => {
    it.each([
      { nome: 'a anisotropia da 14.0', linha: '  return meio + desvio <= ANISOTROPIA_MAXIMA * (meio - desvio)' },
      { nome: 'a razão mínima entre os lados da 14.0', linha: '  return razao >= RAZAO_MINIMA_ENTRE_OS_LADOS && razao <= RAZAO_MAXIMA_ENTRE_OS_LADOS' },
      { nome: 'menor', linha: '  return a < b' },
      { nome: 'maior', linha: '  return a > b' },
      { nome: 'igual estrito', linha: '  return estado === ESTADO_FINAL' },
      { nome: 'diferente estrito', linha: '  return estado !== ESTADO_FINAL' },
      { nome: 'com o return no meio da linha', linha: '  if (pronto) return a.valor >= minimo' },
    ])('$nome é achada', ({ linha }) => {
      expect(condicoesDaLinha(linha)).toContain('return-cmp')
    })

    it.each([
      { nome: 'return de valor', linha: '  return resultado' },
      { nome: 'return de chamada', linha: '  return somar(a, b)' },
      { nome: 'return de função de seta', linha: '  return (x) => x + 1' },
      { nome: 'return de genérico', linha: '  return lista as Array<string>' },
      { nome: 'return de JSX', linha: '  return <Linha valor={1} />' },
      { nome: 'comparação sem return', linha: '  const ok = a <= b' },
      { nome: 'comparação antes do return, na mesma linha', linha: '  if (a < b) return c' },
      { nome: 'comparação só dentro do texto', linha: "  return 'a < b'" },
      { nome: 'comparação só em modelo de texto fixo', linha: '  return `a >= b`' },
      { nome: 'comparação sem espaço', linha: '  return a<b' },
    ])('$nome não é', ({ linha }) => {
      expect(condicoesDaLinha(linha)).not.toContain('return-cmp')
    })

    it('a linha com return e comparação sem bloco é listada', () => {
      const nova: LinhaAcrescentada = { arquivo: 'apps/web/src/areas/professor/prova-no-papel/leitor/marcas-de-canto.ts', linha: 97, texto: '  return meio + desvio <= ANISOTROPIA_MAXIMA * (meio - desvio)' }
      expect(linhasSemBloco([nova], []).map((linha) => linha.condicoes)).toEqual([['return-cmp']])
    })
  })

  describe('o limite do zod em packages/shared/src (M2 da F6b, d)', () => {
    const SHARED = 'packages/shared/src/atividade/prova-no-papel.ts'

    it.each([
      { limite: '.min(', linha: '  nome: z.string().min(1),' },
      { limite: '.max(', linha: '  codigo: z.string().max(40),' },
      { limite: '.length(', linha: '  ra: z.string().length(8),' },
      { limite: '.nonnegative(', linha: '  tentativas: z.number().nonnegative(),' },
      { limite: '.positive(', linha: '  minutos: z.number().positive(),' },
      { limite: '.int(', linha: '  posicao: z.number().int(),' },
      { limite: '.regex(', linha: '  chave: z.string().regex(/^[a-z]+$/),' },
      { limite: 'z.uuid(', linha: '  alunoId: z.uuid(),' },
      { limite: 'o esquema da 2.0', linha: '  questoes: z.number().int().min(1).max(MAXIMO_DE_LINHAS_DA_FOLHA),' },
    ])('$limite é achado em packages/shared/src', ({ linha }) => {
      expect(condicoesDaLinha(linha, SHARED)).toContain('limite')
    })

    it('só em packages/shared/src: o mesmo esquema em outro pacote, ou sem o arquivo, não é limite', () => {
      const linha = '  questoes: z.number().int().min(1).max(10),'
      expect(condicoesDaLinha(linha, 'apps/api/src/atividade/atividade.dto.ts')).not.toContain('limite')
      expect(condicoesDaLinha(linha, 'packages/core/src/x.ts')).not.toContain('limite')
      expect(condicoesDaLinha(linha, 'tools/ci/x.ts')).not.toContain('limite')
      expect(condicoesDaLinha(linha)).not.toContain('limite')
    })

    it('Math.max e Math.min não são limite do zod, e o .max( do esquema ao lado continua sendo', () => {
      expect(condicoesDaLinha('  const mais = Math.max(1, total)', SHARED)).toEqual([])
      expect(condicoesDaLinha('  const menos = Math.min(limite, total)', SHARED)).toEqual([])
      expect(condicoesDaLinha('  codigo: z.string().max(Math.max(1, 40)),', SHARED)).toContain('limite')
    })

    it('o esquema sem limite, e o limite escrito só em texto, não são', () => {
      expect(condicoesDaLinha('  nome: z.string(),', SHARED)).toEqual([])
      expect(condicoesDaLinha("  mensagem: z.string().describe('o .min(1) do campo'),", SHARED)).toEqual([])
      expect(condicoesDaLinha('  lista: z.array(z.string()),', SHARED)).toEqual([])
    })

    it('a linha de esquema sem bloco é listada, e o bloco do mesmo arquivo a tira', () => {
      const nova: LinhaAcrescentada = { arquivo: SHARED, linha: 96, texto: '  questoes: z.number().int().min(1).max(MAXIMO_DE_LINHAS_DA_FOLHA),' }
      expect(linhasSemBloco([nova], []).map((linha) => linha.condicoes)).toEqual([['limite']])
      const doArquivo: Mutacao = { arquivo: SHARED, teste: 'packages/shared/src/atividade/prova-no-papel.test.ts', caso: null, antes: [nova.texto.trim()], depois: [] }
      expect(linhasSemBloco([nova], [doArquivo])).toEqual([])
    })
  })

  describe('a arrow sem chaves cujo corpo é comparação (M1 da retro da F6d, a)', () => {
    it.each([
      { nome: 'o findLast da 9.0 da F6d', linha: '  const corrigida = correcoes.findLast((correcao) => correcao.questao === indice + 1)' },
      { nome: 'menor', linha: '  const menores = lista.filter((x) => x < limite)' },
      { nome: 'menor ou igual', linha: '  const menores = lista.filter((x) => x <= limite)' },
      { nome: 'maior', linha: '  const maiores = lista.filter((x) => x > limite)' },
      { nome: 'maior ou igual', linha: '  const maiores = lista.filter((x) => x >= limite)' },
      { nome: 'diferente estrito', linha: '  const outros = lista.filter((x) => x !== atual)' },
      { nome: 'o parâmetro sem parênteses', linha: '  const achado = lista.find(x => x === atual)' },
      { nome: 'a comparação depois de uma chamada no corpo', linha: '  const cheias = turmas.filter((t) => t.alunos.filter(Boolean).length > 35)' },
      { nome: 'a comparação entre parênteses', linha: '  const par = (a: number) => (a % 2) === 0' },
      { nome: 'o corpo inteiro entre parênteses', linha: '  const vale = (a: number) => (a > 0)' },
      { nome: 'a comparação depois de uma vírgula dentro dos parênteses do corpo', linha: '  const ok = (x: number) => entre(x, 0) === true' },
      { nome: 'a comparação depois de uma arrow de dentro', linha: '  const ok = (a: Lista) => a.map((c) => c.id).length > 0' },
      { nome: 'a segunda arrow da linha', linha: '  const r = lista.map((x) => x.id).filter((id) => id !== atual)' },
      { nome: 'a comparação depois de um objeto no corpo', linha: '  const ok = (x: number) => medir({ x }) >= 1' },
      { nome: 'o índice no corpo antes de comparar', linha: '  const ok = (m: number[]) => m[0] === 1' },
    ])('$nome é achada', ({ linha }) => {
      expect(condicoesDaLinha(linha)).toContain('arrow-cmp')
    })

    it.each([
      { nome: 'a arrow que soma', linha: '  const proximo = (x: number) => x + 1' },
      { nome: 'o tipo de função', linha: '  aoMudar: (valor: number) => void' },
      { nome: 'o genérico no corpo', linha: '  const l = (a: unknown) => a as Array<string>' },
      { nome: 'o JSX no corpo', linha: '  const itens = lista.map((x) => <Linha valor={x} />)' },
      { nome: 'o atributo de JSX do elemento que a arrow devolve', linha: '  const itens = lista.map((x) => <Linha ativo={x === atual} />)' },
      { nome: 'o corpo com chaves', linha: '  const f = (x: number) => { medir(x > 1) }' },
      { nome: 'a comparação depois do fecho da chamada que leva a arrow', linha: '  const ha = lista.filter((x) => x.ativo).length > 0' },
      { nome: 'a comparação depois do fecho do índice que leva a arrow', linha: '  const ha = [() => 1].length > 0' },
      { nome: 'a comparação no argumento seguinte à arrow', linha: '  agendar(() => abrir(), total > 1)' },
      { nome: 'o fecho depois de uma chamada no corpo', linha: '  const ha = lista.filter((x) => x.ok()).length > 0' },
      { nome: 'o fecho depois de um índice no corpo', linha: '  const ha = [(m: number[]) => m[0]].length > 0' },
      { nome: 'o argumento depois de um objeto no corpo', linha: '  agendar(() => medir({ x }), total > 1)' },
      { nome: 'o genérico seguido de espaço', linha: '  const l = (a: unknown) => a as Array<string> | null' },
      { nome: 'a comparação depois do ponto e vírgula', linha: '  const f = (x: number) => x; const g = a > b' },
      { nome: 'o atributo de JSX depois da arrow de outro atributo', linha: '  <Botao onClick={() => abrir()} desligado={total > 1} />' },
      { nome: 'a comparação antes da arrow', linha: '  const f = a > b ? (x: number) => x : null' },
      { nome: 'a comparação só dentro do texto', linha: "  const f = () => 'a > b'" },
      { nome: 'a comparação sem espaço', linha: '  const f = (a: number) => a>1' },
      { nome: 'a comparação sem arrow', linha: '  const ok = a >= b' },
      { nome: 'o comentário no fim', linha: '  const f = (x: number) => x // x > 1' },
      { nome: 'o corpo que continua na linha de baixo do =>, que é o limite', linha: '    x.questao === n' },
    ])('$nome não é', ({ linha }) => {
      expect(condicoesDaLinha(linha)).not.toContain('arrow-cmp')
    })

    it('a linha da 9.0 sem bloco é listada, e o bloco que a cita a tira', () => {
      const nova: LinhaAcrescentada = { arquivo: 'apps/web/src/areas/professor/artefatos/ConteudoDoArtefato.tsx', linha: 80, texto: '  const corrigida = correcoes.findLast((correcao) => correcao.questao === indice + 1)' }
      expect(linhasSemBloco([nova], []).map((linha) => linha.condicoes)).toEqual([['arrow-cmp']])
      const doArquivo: Mutacao = { arquivo: nova.arquivo, teste: 'apps/web/src/areas/professor/artefatos/ConteudoDoArtefato.test.tsx', caso: null, antes: [nova.texto.trim()], depois: [] }
      expect(linhasSemBloco([nova], [doArquivo])).toEqual([])
    })

    it('a linha com return e arrow que comparam sai como um item só, com as duas condições', () => {
      const nova: LinhaAcrescentada = { arquivo: 'apps/api/src/x.ts', linha: 3, texto: '  return lista.some((x) => x > 1)' }
      expect(linhasSemBloco([nova], [])).toEqual([{ ...nova, condicoes: ['return-cmp', 'arrow-cmp'] }])
    })
  })

  describe('o CHECK (, o TRIGGER e o WHEN ( da migration .sql (M2 da F6b, e)', () => {
    const MIGRATION = 'packages/core/drizzle/0070_prova_no_papel.sql'

    it.each([
      { arquivo: MIGRATION, lido: true },
      { arquivo: 'packages/core/drizzle/0071_modo_da_prova_no_papel_imutavel.sql', lido: true },
      { arquivo: 'packages/core/drizzle/meta/0070_snapshot.json', lido: false },
      { arquivo: 'packages/core/drizzle/meta/_journal.json', lido: false },
      { arquivo: 'packages/core/drizzle/meta/0071_snapshot.json', lido: false },
      { arquivo: 'apps/api/drizzle/0001_x.sql', lido: false },
      { arquivo: 'tools/ci/x.sql', lido: false },
    ])('o --faltando lê $arquivo: $lido', ({ arquivo, lido }) => {
      expect(ehArquivoDoFaltando(arquivo)).toBe(lido)
    })

    it.each([
      { nome: 'o gatilho UPDATE OF da 1.0', linha: 'CREATE TRIGGER "atividade_aplicada_encerrar_papel" BEFORE UPDATE OF "estado" ON "atividade_aplicada"', condicao: 'TRIGGER' },
      { nome: 'o gatilho de restrição', linha: 'CREATE CONSTRAINT TRIGGER "resposta_registrada_por_da_equipe" AFTER INSERT OR UPDATE OF "escola_id" ON "resposta_atividade"', condicao: 'TRIGGER' },
      { nome: 'o gatilho apagado', linha: 'DROP TRIGGER "tentativa_atividade_envio_do_modo" ON "tentativa_atividade";--> statement-breakpoint', condicao: 'TRIGGER' },
      { nome: 'o check do ALTER TABLE', linha: 'ALTER TABLE "entrega" ADD CONSTRAINT "entrega_nota_valida" CHECK ("nota" >= 0);', condicao: 'CHECK' },
      { nome: 'o check embutido na tabela', linha: '\tCONSTRAINT "extensao_de_tempo_minutos_validos" CHECK ("extensao_de_tempo"."minutos" between 1 and 120)', condicao: 'CHECK' },
      { nome: 'o check em minúsculas', linha: '  constraint c check (a > 0)', condicao: 'CHECK' },
      { nome: 'o WHEN do gatilho', linha: '  FOR EACH ROW WHEN (OLD."modo" IS DISTINCT FROM NEW."modo" OR OLD."versoes" IS DISTINCT FROM NEW."versoes")', condicao: 'WHEN' },
      { nome: 'a FK composta com o ano da 0073 (1.0 da F6d)', linha: 'ALTER TABLE "gabarito_corrigido" ADD CONSTRAINT "gabarito_corrigido_artefato_do_ano_da_escola_fk" FOREIGN KEY ("escola_id","ano_letivo_id","artefato_id") REFERENCES "public"."artefato"("escola_id","ano_letivo_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint', condicao: 'REFERENCES' },
      { nome: 'o references em minúsculas, embutido na coluna', linha: '  escola_id uuid not null references escola(id),', condicao: 'REFERENCES' },
    ])('$nome é achado', ({ linha, condicao }) => {
      expect(condicoesDaLinha(linha, MIGRATION)).toContain(condicao)
    })

    it.each([
      { nome: 'o comentário de linha inteira', linha: '-- CREATE TRIGGER "x" BEFORE UPDATE OF "y" ON "z" WHEN (a) CHECK (b)' },
      { nome: 'o comentário no fim', linha: 'SET LOCAL lock_timeout = \'5s\';-- o CHECK ( e o TRIGGER ficam para depois' },
      { nome: 'o texto com aspa simples dobrada', linha: "RAISE EXCEPTION 'o aluno d''água não tem CHECK (x)' USING ERRCODE = 'check_violation';" },
      { nome: 'o texto entre aspas simples', linha: "RAISE EXCEPTION 'o gatilho TRIGGER recusa o CHECK (x) e o WHEN (y)' USING ERRCODE = 'check_violation';" },
      { nome: 'o identificador entre aspas duplas', linha: 'ALTER TABLE "trigger" ADD COLUMN "check" integer;' },
      { nome: 'o índice, que a lista não tem', linha: 'CREATE INDEX "aula_semana_idx" ON "aula" USING btree ("escola_id");' },
      { nome: 'o SQL com || e ?, que não são operadores de TypeScript aqui', linha: "SELECT a || b, c FROM t WHERE x = ANY(ARRAY[1,2]) AND d ? 'k';" },
      { nome: 'o if do plpgsql', linha: '  IF NOT FOUND THEN' },
      { nome: 'a palavra dentro de outra', linha: 'ALTER TABLE x ADD COLUMN untriggered integer;' },
      { nome: 'o WHEN sem parêntese', linha: '  WHEN others THEN' },
      { nome: 'o REFERENCES só no comentário', linha: '-- a FK REFERENCES artefato entra na próxima' },
      { nome: 'o REFERENCES só no texto', linha: "RAISE EXCEPTION 'a chave REFERENCES outra escola';" },
      { nome: 'a coluna chamada references', linha: 'ALTER TABLE "x" ADD COLUMN "references" text;' },
      { nome: 'o REFERENCING do gatilho, que não é FK', linha: '  REFERENCING NEW TABLE AS novas' },
      { nome: 'a coluna preferences', linha: 'ALTER TABLE x ADD COLUMN preferences text;' },
      { nome: 'a coluna que só começa por references', linha: 'ALTER TABLE x ADD COLUMN references_antigas integer;' },
    ])('$nome não é', ({ linha }) => {
      expect(condicoesDaLinha(linha, MIGRATION)).toEqual([])
    })

    it('o mesmo texto fora de .sql não ganha a condição da migration', () => {
      expect(condicoesDaLinha('CREATE TRIGGER "x" ON "y"', 'apps/api/src/x.ts')).toEqual([])
      expect(condicoesDaLinha('CREATE TRIGGER "x" ON "y"')).toEqual([])
    })

    it('a linha da migration sem operador de SQL não é listada, e a que tem e o bloco alcança também não', () => {
      const nova: LinhaAcrescentada = { arquivo: MIGRATION, linha: 2, texto: "SET LOCAL lock_timeout = '5s';--> statement-breakpoint" }
      expect(linhasSemBloco([nova], [])).toEqual([])
    })

    it('a linha da migration sem bloco é listada, com o operador dela, sem ler como TypeScript', () => {
      const nova: LinhaAcrescentada = { arquivo: MIGRATION, linha: 85, texto: 'CREATE TRIGGER "atividade_aplicada_encerrar_papel" BEFORE UPDATE OF "estado" ON "atividade_aplicada"' }
      expect(linhasSemBloco([nova], []).map((linha) => `${linha.condicoes.join('+')} ${String(linha.termo)}`)).toEqual(['TRIGGER undefined'])
      // O `||` do SQL é concatenação, e não parte a linha em termos.
      const concatena: LinhaAcrescentada = { arquivo: MIGRATION, linha: 3, texto: "  CHECK (a || b <> '' AND c > 0)" }
      expect(linhasSemBloco([concatena], [])).toEqual([{ ...concatena, condicoes: ['CHECK'] }])
    })

    it('a FK da 0073 sem bloco é listada pela linha, e o bloco que a cita a tira', () => {
      const nova: LinhaAcrescentada = { arquivo: 'packages/core/drizzle/0073_gabarito_corrigido.sql', linha: 56, texto: 'ALTER TABLE "gabarito_corrigido" ADD CONSTRAINT "gabarito_corrigido_artefato_do_ano_da_escola_fk" FOREIGN KEY ("escola_id","ano_letivo_id","artefato_id") REFERENCES "public"."artefato"("escola_id","ano_letivo_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint' }
      expect(linhasSemBloco([nova], []).map((linha) => linha.condicoes)).toEqual([['REFERENCES']])
      const doArquivo: Mutacao = { arquivo: nova.arquivo, teste: 'packages/core/src/db/schema/gabarito-corrigido.int.test.ts', caso: null, antes: [nova.texto], depois: [] }
      expect(linhasSemBloco([nova], [doArquivo])).toEqual([])
    })

    it('o bloco que cita a linha da migration a tira da lista', () => {
      const nova: LinhaAcrescentada = { arquivo: MIGRATION, linha: 85, texto: 'CREATE TRIGGER "atividade_aplicada_encerrar_papel" BEFORE UPDATE OF "estado" ON "atividade_aplicada"' }
      const doArquivo: Mutacao = { arquivo: MIGRATION, teste: 'packages/core/src/db/schema/prova-no-papel.int.test.ts', caso: null, antes: [nova.texto], depois: [] }
      expect(linhasSemBloco([nova], [doArquivo])).toEqual([])
    })
  })

  describe('sobre uma árvore de verdade', () => {
    const script = join(dirname(fileURLToPath(import.meta.url)), 'mutacoes.ts')
    const raizes: string[] = []
    afterEach(() => {
      for (const raiz of raizes.splice(0)) rmSync(raiz, { recursive: true, force: true })
    })

    /** Um repositório com os arquivos de `base` commitados e os de `depois` escritos por cima, sem preparar: o que o portão lê é a árvore. */
    function arvore(base: Record<string, string>, depois: Record<string, string>): string {
      const raiz = mkdtempSync(join(tmpdir(), 'faltando-f6b-'))
      raizes.push(raiz)
      const git = (...argumentos: string[]) => execFileSync('git', argumentos, { cwd: raiz, stdio: 'pipe' })
      git('init', '-q')
      git('config', 'user.email', 'teste@exemplo.com')
      git('config', 'user.name', 'Teste')
      const escrever = (arquivos: Record<string, string>) => {
        for (const [arquivo, conteudo] of Object.entries(arquivos)) {
          mkdirSync(dirname(join(raiz, arquivo)), { recursive: true })
          writeFileSync(join(raiz, arquivo), conteudo)
        }
      }
      escrever({ 'tasks/prd-x/3_task.md': '# Tarefa\n', ...base })
      git('add', '-A')
      git('commit', '-q', '-m', 'base')
      escrever(depois)
      return raiz
    }

    const linhas = (raiz: string) => linhasNovasDaArvore(raiz).map((linha) => `${linha.arquivo}:${String(linha.linha)}`)
    const rodar = (raiz: string) =>
      spawnSync(process.execPath, [...process.execArgv, script, '--faltando', 'tasks/prd-x/3_task.md'], { cwd: raiz, encoding: 'utf8', env: { ...process.env, CLAUDE_PROJECT_DIR: raiz } })

    it('lê as linhas novas de infra/scripts, versionado e novo, e não as de teste, de documento nem de outro diretório de infra', () => {
      const raiz = arvore(
        { 'infra/scripts/velho.ts': 'export const a = 1\n', 'infra/scripts/velho.test.ts': 'export const a = 1\n', 'infra/k6/prova.js': 'a\n' },
        {
          'infra/scripts/velho.ts': 'export const a = 1\nexport const b = a || 2\n',
          'infra/scripts/velho.test.ts': 'export const a = 1\nif (x) y\n',
          'infra/scripts/novo.ts': 'export function f(x: number) {\n  if (x > 1) return 1\n  return 0\n}\n',
          'infra/scripts/LEIAME.md': 'se a && b\n',
          'infra/k6/prova.js': 'a\nif (x) y\n',
        },
      )
      expect(linhas(raiz)).toEqual(['infra/scripts/velho.ts:2', 'infra/scripts/novo.ts:1', 'infra/scripts/novo.ts:2', 'infra/scripts/novo.ts:3', 'infra/scripts/novo.ts:4'])
    })

    it('o --faltando lista a condição nova de infra/scripts e sai 0', () => {
      const raiz = arvore({ 'infra/scripts/carga.ts': 'export const a = 1\n' }, { 'infra/scripts/carga.ts': 'export const a = 1\nexport const b = (r: boolean[]) => r.every(Boolean) && a\n' })
      const saida = rodar(raiz)
      expect(saida.status).toBe(0)
      expect(saida.stdout).toContain('  infra/scripts/carga.ts:2  [&&]  export const b = (r: boolean[]) => r.every(Boolean) && a')
    })

    it('a migration nova com gatilho e check é listada pela linha, com crase de comentário no meio sem virar template', () => {
      const raiz = arvore(
        {},
        {
          'packages/core/drizzle/0080_x.sql': [
            '-- O `UPDATE OF envio` entra aqui, e a crase não fecha',
            'SET LOCAL lock_timeout = \'5s\';--> statement-breakpoint',
            'ALTER TABLE "entrega" ADD CONSTRAINT "entrega_nota_valida" CHECK ("nota" >= 0);--> statement-breakpoint',
            'CREATE TRIGGER "entrega_nota" BEFORE UPDATE OF "nota" ON "entrega"',
            '  FOR EACH ROW WHEN (OLD."nota" IS DISTINCT FROM NEW."nota") EXECUTE FUNCTION "f"();',
          ].join('\n') + '\n',
          'packages/core/drizzle/meta/0080_snapshot.json': '{ "a": "CHECK (x)" }\n',
        },
      )
      const lista = rodar(raiz).stdout
      expect(lista).toContain('  packages/core/drizzle/0080_x.sql:3  [CHECK]  ALTER TABLE "entrega" ADD CONSTRAINT "entrega_nota_valida" CHECK ("nota" >= 0);--> statement-breakpoint\n')
      expect(lista).toContain('  packages/core/drizzle/0080_x.sql:4  [TRIGGER]  CREATE TRIGGER "entrega_nota" BEFORE UPDATE OF "nota" ON "entrega"\n')
      expect(lista).toContain('  packages/core/drizzle/0080_x.sql:5  [WHEN]  FOR EACH ROW WHEN (OLD."nota" IS DISTINCT FROM NEW."nota") EXECUTE FUNCTION "f"();\n')
      expect(lista).not.toContain('0080_x.sql:1 ')
      expect(lista).not.toContain('0080_x.sql:2 ')
      expect(lista).not.toContain('snapshot')
      expect(lista).toContain('(3):')
    })

    it('o esquema novo de packages/shared/src e o return com comparação são listados pela linha', () => {
      const raiz = arvore(
        { 'packages/shared/src/x.ts': 'export const a = 1\n' },
        { 'packages/shared/src/x.ts': 'export const a = 1\nexport const q = z.number().int().min(1)\nexport const m = (a: number, b: number) => {\n  return a <= b\n}\n' },
      )
      const lista = rodar(raiz).stdout
      expect(lista).toContain('  packages/shared/src/x.ts:2  [limite]  export const q = z.number().int().min(1)\n')
      expect(lista).toContain('  packages/shared/src/x.ts:4  [return-cmp]  return a <= b\n')
    })
  })
})

describe('--alternativas: a alternativa de expressão regular e a palavra de lista que o diff tocou e nenhum bloco tira', () => {
  const script = join(dirname(fileURLToPath(import.meta.url)), 'mutacoes.ts')
  const DOCUMENTO_DA_CORRECAO = 'tasks/correcoes/x.md'
  const pastas: string[] = []
  afterEach(() => {
    for (const pasta of pastas.splice(0)) rmSync(pasta, { recursive: true, force: true })
  })

  /** Um repositório com um arquivo versionado e o documento; `novo` é o que a árvore passa a ter. */
  function repositorio(velho: string, novo: string, documento = '# Correção\n'): string {
    const raiz = mkdtempSync(join(tmpdir(), 'alternativas-'))
    pastas.push(raiz)
    const git = (...argumentos: string[]) => execFileSync('git', argumentos, { cwd: raiz, stdio: 'pipe' })
    git('init', '-q')
    git('config', 'user.email', 'teste@exemplo.com')
    git('config', 'user.name', 'Teste')
    for (const [arquivo, conteudo] of Object.entries({ 'packages/core/src/guarda.ts': velho, [DOCUMENTO_DA_CORRECAO]: documento })) {
      mkdirSync(dirname(join(raiz, arquivo)), { recursive: true })
      writeFileSync(join(raiz, arquivo), conteudo)
    }
    git('add', '-A')
    git('commit', '-q', '-m', 'base')
    writeFileSync(join(raiz, 'packages/core/src/guarda.ts'), novo)
    return raiz
  }

  const rodar = (raiz: string) =>
    spawnSync(process.execPath, [...process.execArgv, script, '--alternativas', DOCUMENTO_DA_CORRECAO], { cwd: raiz, encoding: 'utf8', env: { ...process.env, CLAUDE_PROJECT_DIR: raiz } })

  it('o comando lista as alternativas e as palavras sem bloco, e sai 0', () => {
    const raiz = repositorio('export const a = 1\n', String.raw`export const PEDE = /\b(nota|conceito)\b/
export const NOMES = 'Mar Rio'.split(' ')
`)
    const saida = rodar(raiz)
    expect(saida.status).toBe(0)
    expect(saida.stdout).toContain('packages/core/src/guarda.ts:1  PEDE  `nota`  `conceito`\n')
    expect(saida.stdout).toContain('packages/core/src/guarda.ts:2  NOMES  `Mar`  `Rio`\n')
  })

  it('o comando lê a árvore de CLAUDE_PROJECT_DIR, e não a da pasta em que roda', () => {
    const raiz = repositorio('export const a = 1\n', 'export const PEDE = /nota|conceito/\n')
    const outra = mkdtempSync(join(tmpdir(), 'alternativas-fora-'))
    pastas.push(outra)
    const saida = spawnSync(process.execPath, [...process.execArgv, script, '--alternativas', DOCUMENTO_DA_CORRECAO], { cwd: outra, encoding: 'utf8', env: { ...process.env, CLAUDE_PROJECT_DIR: raiz } })
    expect(saida.stdout).toContain('packages/core/src/guarda.ts:1  PEDE  `nota`  `conceito`\n')
  })

  it('só a lista que o diff tocou entra, e o bloco do documento é aplicado ao arquivo dele', async () => {
    const velho = "export const VELHA = /a|b/\nexport const PEDE = /nota/\n"
    const documento = bloco('arquivo: packages/core/src/guarda.ts', 'teste: packages/core/src/guarda.test.ts', '- export const PEDE = /nota|conceito/', '+ export const PEDE = /nota/')
    const raiz = repositorio(velho, 'export const VELHA = /a|b/\nexport const PEDE = /nota|conceito/\n', documento)
    expect(await alternativasDoDocumento(raiz, documento, DOCUMENTO_DA_CORRECAO)).toBe(
      `Alternativas e palavras de lista que o diff tocou e que nenhum bloco de ${DOCUMENTO_DA_CORRECAO} tira (1):\n  packages/core/src/guarda.ts:2  PEDE  \`nota\`\n`,
    )
  })

  it('o bloco de outro arquivo e o bloco que não se aplica não tiram nada; o arquivo que não é código não é lido', async () => {
    const igual = ['teste: packages/core/src/guarda.test.ts', '- export const PEDE = /nota|conceito/', '+ export const PEDE = /nota/']
    const documento = [bloco('arquivo: packages/core/src/outro.ts', ...igual), bloco('arquivo: packages/core/src/guarda.ts', 'teste: packages/core/src/guarda.test.ts', '- trecho que não existe', '+ outro')].join('\n')
    const raiz = repositorio('export const a = 1\n', 'export const PEDE = /nota|conceito/\n', documento)
    writeFileSync(join(raiz, 'packages/core/src/estilo.css'), 'a { grid-template: /x|y/ }\n')
    const saida = await alternativasDoDocumento(raiz, documento, DOCUMENTO_DA_CORRECAO)
    expect(saida).not.toContain('estilo.css')
    expect(saida).toContain('(2):\n  packages/core/src/guarda.ts:1  PEDE  `nota`  `conceito`\n')
  })

  it('sem o documento o uso sai 2 com o nome da opção; documento que não existe, avisa e sai 0', () => {
    const raiz = repositorio('export const a = 1\n', 'export const a = 2\n')
    const ambiente = { cwd: raiz, encoding: 'utf8' as const, env: { ...process.env, CLAUDE_PROJECT_DIR: raiz } }
    const semDocumento = spawnSync(process.execPath, [...process.execArgv, script, '--alternativas'], ambiente)
    expect(semDocumento.status).toBe(2)
    expect(semDocumento.stderr).toMatch(/^uso: node tools\/processo\/mutacoes\.ts --alternativas </)
    const inexistente = spawnSync(process.execPath, [...process.execArgv, script, '--alternativas', 'tasks/nao-existe.md'], ambiente)
    expect(inexistente.status).toBe(0)
    expect(inexistente.stdout).toMatch(/^não foi possível listar as alternativas sem bloco/)
  })
})

describe('--alternativas: o que é lido como expressão regular e como lista de palavras', () => {
  const todasAsLinhas = (fonte: string) => fonte.split('\n').map((_, indice) => indice + 1)
  const itens = (fonte: string, mutadas: readonly string[] = [], linhas = todasAsLinhas(fonte)) =>
    alternativasSemBloco([{ arquivo: 'guarda.ts', fonte, tocadas: new Set(linhas), mutadas }]).map((lista) => [lista.nome, lista.itens])

  it.each([
    { nome: 'a raiz', padrao: 'a|b', esperado: ['a', 'b'] },
    { nome: 'o grupo que envolve tudo', padrao: String.raw`\b(nota|conceito)\b`, esperado: ['nota', 'conceito'] },
    { nome: 'dois grupos lado a lado', padrao: '(a|b) x (c|d)', esperado: ['a', 'b', 'c', 'd'] },
    { nome: 'o grupo de dentro fica na alternativa', padrao: '(a|b(c|d))', esperado: ['a', 'b(c|d)'] },
    { nome: 'os prefixos de grupo não entram no item', padrao: '(?:a|b)(?=c|d)(?!e|f)(?<=g|h)(?<!i|j)(?<k>l|m)', esperado: [...'abcdefghijlm'] },
    { nome: 'o escape não é barra nem grupo', padrao: String.raw`(a\|b|\(c)`, esperado: [String.raw`a\|b`, String.raw`\(c`] },
    { nome: 'o escape dentro da classe', padrao: String.raw`[\]|]x|y`, esperado: [String.raw`[\]|]x`, 'y'] },
    { nome: 'a classe não é cortada', padrao: String.raw`[|(\]]x|y`, esperado: [String.raw`[|(\]]x`, 'y'] },
    { nome: 'o grupo que o fragmento deixa aberto', padrao: String.raw`\b(a|b`, esperado: ['a', 'b'] },
    { nome: 'o fecho sem abertura é texto', padrao: String.raw`a)|b`, esperado: ['a)', 'b'] },
    { nome: 'a alternativa vazia não é item', padrao: '(a|b|)', esperado: ['a', 'b'] },
  ])('a alternativa de topo: $nome', ({ padrao, esperado }) => {
    expect(itens(`const P = String.raw\`${padrao}\``)).toEqual([['P', esperado]])
  })

  it('a interpolação vale inteira, e a barra de dentro dela não corta a alternativa', () => {
    expect(itens('const P = String.raw`(${a || b}|c)`')).toEqual([['P', ['${a || b}', 'c']]])
  })

  it('a interpolação com chaves dentro vale inteira', () => {
    expect(itens('const P = String.raw`(${x ?? { a: b || c }.a}|d)`')).toEqual([['P', ['${x ?? { a: b || c }.a}', 'd']]])
  })

  it('a expressão dentro da interpolação de um elemento também é lida, e o bloco tira o item dela', () => {
    const fonte = (dentro: string) => `const P = [String.raw\`x\${/${dentro}/.source}\`, 'e'].join('|')`
    const inteiro = 'x${/c|d/.source}'
    expect(itens(fonte('c|d'))).toEqual([
      ['P', [inteiro, 'e']],
      ['P', ['c', 'd']],
    ])
    expect(itens(fonte('c|d'), [fonte('c')])).toEqual([
      ['P', [inteiro, 'e']],
      ['P', ['c']],
    ])
  })

  it('lê a expressão literal e o texto passado ao construtor RegExp, com new ou sem, com a barra dobrada desfeita', () => {
    expect(itens("const A = /a|b/g\nconst B = new RegExp('\\\\(c|d')\nconst C = RegExp(`e|f${x}`)\nconst D = new RegExp('g|h' + x)")).toEqual([
      ['A', ['a', 'b']],
      ['B', [String.raw`\(c`, 'd']],
      ['C', ['e', 'f${x}']],
      ['D', ['g', 'h']],
    ])
  })

  it('o texto que não vira expressão não é lido, e o join, o split e o array de outra forma também não', () => {
    const fonte = [
      "const a = 'a|b'",
      'const b = `c|d`',
      "const c = ['e', 'f'].join(', ')",
      "const d = 'g,h i'.split(',')",
      "const e = ['i', 'j']",
      "const f = ['k', 'z', 2] as const",
      "const g = ['l', 'm'].flatMap((x) => [x])",
      "const h = x.join('|')",
      "const i = x.split(' ')",
      "const j = ['n', 'o'] as string[]",
      "const l = x.join()",
      "const m = { q: 'r' } as const",
      "const n = outra('s|t')",
      "const o = /q r/.split(' ')",
      "const k = String.outra`p|q`",
    ].join('\n')
    expect(itens(fonte)).toEqual([])
  })

  it('o array unido por barra: cada elemento é alternativa, também o source e o que é só um nome, e a barra do elemento se divide', () => {
    const fonte = "const P = new RegExp(\n  [\n    'a(x|y)',\n    String.raw`b|c`,\n    /d|e/.source,\n    OUTRA,\n  ].join('|'),\n)"
    expect(itens(fonte)).toEqual([['P', ['a(x|y)', 'b', 'c', 'd', 'e', 'OUTRA']]])
  })

  it('o elemento que é outra propriedade, e não o source, vale pelo que está escrito', () => {
    expect(itens("const P = [/a|b/.flags, 'c'].join('|')")).toEqual([
      ['P', ['/a|b/.flags', 'c']],
      ['P', ['a', 'b']],
    ])
  })

  it('o elemento de um join com o grupo sozinho entrega as alternativas de dentro', () => {
    expect(itens("const P = ['(a|b)'].join('|')")).toEqual([['P', ['a', 'b']]])
  })

  it('o que está dentro de um elemento ou de uma interpolação também é lido', () => {
    expect(itens("const P = [f(/a|b/), 'c'].join('|')")).toEqual([
      ['P', ['f(/a|b/)', 'c']],
      ['P', ['a', 'b']],
    ])
    expect(itens('const Q = String.raw`x${/c|d/.source}y`')).toEqual([['Q', ['c', 'd']]])
  })

  it('lê o as const de textos, o split por espaço e o flatMap com split, palavra a palavra', () => {
    const fonte = [
      "export const A = ['um', 'dois'] as const",
      "const B = new Set('tres  quatro'.split(' '))",
      "const C = ['cinco seis', 'sete'].flatMap((familia) => familia.split(' '))",
    ].join('\n')
    expect(itens(fonte)).toEqual([
      ['A', ['um', 'dois']],
      ['B', ['tres', 'quatro']],
      ['C', ['cinco', 'seis', 'sete']],
    ])
  })

  it('o nome é o da declaração mais próxima: const, função, propriedade e método; fora de todas, solta', () => {
    const fonte = ['function f() { return /a|b/ }', 'const o = { chave: /c|d/ }', 'class K { m() { return /e|f/ } }', 'x(/g|h/)', 'export default function () { return /i|j/ }', 'const v = /k|l/.source'].join('\n')
    expect(itens(fonte).map(([nome]) => nome)).toEqual(['f', 'chave', 'm', '(solta)', '(solta)', 'v'])
  })

  it('a lista entra quando qualquer linha dela é nova, e fica de fora quando nenhuma é', () => {
    const fonte = "const x = 1\nconst P = [\n  'a',\n  'b',\n] as const\nconst y = 2"
    expect(itens(fonte, [], [1, 6])).toEqual([])
    for (const linha of [2, 3, 5]) expect(itens(fonte, [], [linha])).toEqual([['P', ['a', 'b']]])
  })

  it('o item repetido aparece uma vez', () => {
    expect(itens('const P = /(a|b) (a|c)/')).toEqual([['P', ['a', 'b', 'c']]])
  })

  it('o bloco que tira um item e deixa os outros o tira da lista, mesmo que o grupo fique com um só', () => {
    expect(itens('const P = /(a|b|c)/', ['const P = /(a|c)/'])).toEqual([['P', ['a', 'c']]])
    expect(itens('const P = /(a|b)/', ['const P = /(a)/'])).toEqual([['P', ['a']]])
    expect(itens("const P = ['a', 'b'] as const", ["const P = ['b'] as const"])).toEqual([['P', ['b']]])
    expect(itens("const P = ['a', 'b'] as const", ["const P = ['b'] as const", "const P = ['a'] as const"])).toEqual([])
  })

  it('o bloco que troca a expressão inteira, ou tira dois de uma vez, não prova item nenhum', () => {
    expect(itens('const P = /a|b|c/', ['const P = /(?!)/'])).toEqual([['P', ['a', 'b', 'c']]])
    expect(itens('const P = /a|b|c/', ['const P = /c/'])).toEqual([['P', ['a', 'b', 'c']]])
    expect(itens('const P = /a|b/', ['const Q = 1'])).toEqual([['P', ['a', 'b']]])
  })

  it.each([
    { nome: 'o grupo de dentro encurtado', antes: '(nota|conceito(s|zinho))', depois: '(nota|conceito(s))', ficam: ['nota', 'conceito(s|zinho)'] },
    { nome: 'o quantificador tirado', antes: '(nota|conceitos?)', depois: '(nota|conceito)', ficam: ['nota', 'conceitos?'] },
    { nome: 'a alternativa alargada', antes: 'nota|b', depois: 'notas?|b', ficam: ['nota', 'b'] },
    { nome: 'a alternativa trocada por outra coisa', antes: 'a|b', depois: '(?!)|b', ficam: ['a', 'b'] },
    { nome: 'a alternativa esvaziada', antes: 'a|b', depois: '|b', ficam: ['a', 'b'] },
    { nome: 'o cifrão com quantificador, que não é interpolação', antes: 'a${1}|b|c', depois: 'a${2}|c', ficam: ['a${1}', 'b', 'c'] },
    { nome: 'o quantificador do grupo tirado junto', antes: '(a|b)?', depois: '(a)', ficam: ['a', 'b'] },
  ])('o bloco que reescreve não tira: $nome', ({ antes, depois, ficam }) => {
    expect(itens(`const P = /${antes}/`, [`const P = /${depois}/`])).toEqual([['P', ficam]])
  })

  it('a alternativa tirada de um grupo de dentro conta, e a interpolação sem lista se distingue pelo nome', () => {
    expect(itens('const P = /x(a|b)|y/', ['const P = /x(a|b)/'])).toEqual([['P', ['x(a|b)']]])
    expect(itens('const P = String.raw`${A}|${B}`', ['const P = String.raw`${A}`'])).toEqual([['P', ['${A}']]])
  })

  it('a lista dentro de um elemento opaco ou de um modelo sai com o bloco que a tira', () => {
    expect(itens("const P = [f(/a|b/), 'c'].join('|')", ["const P = [f(/b/), 'c'].join('|')"])).toEqual([
      ['P', ['f(/a|b/)', 'c']],
      ['P', ['b']],
    ])
    expect(itens('const P = String.raw`e|${/c|d/.source}`', ['const P = String.raw`e|${/c/.source}`'])).toEqual([
      ['P', ['e', '${/c|d/.source}']],
      ['P', ['c']],
    ])
  })

  it('tirar a palavra de uma declaração não a tira de outra', () => {
    const fonte = 'const P = /fez|deu/\nconst Q = /fez|viu/'
    expect(itens(fonte, ['const P = /deu/\nconst Q = /fez|viu/'])).toEqual([
      ['P', ['deu']],
      ['Q', ['fez', 'viu']],
    ])
  })

  it('o item de dentro de um grupo e o de topo de mesmo texto são dois: o bloco só tira o que ele tirou', () => {
    const fonte = 'const P = /(s|conceito(s|zinho))/'
    expect(itens(fonte, ['const P = /(s|conceito(zinho))/'])).toEqual([['P', ['s', 'conceito(s|zinho)']]])
    expect(itens(fonte, ['const P = /(conceito(s|zinho))/'])).toEqual([['P', ['conceito(s|zinho)']]])
  })

  it('o item repetido precisa de um bloco para cada lugar, na mesma expressão e em duas listas da declaração', () => {
    const fonte = 'const P = /(a|b) (a|c)/'
    expect(itens(fonte, ['const P = /(b) (a|c)/'])).toEqual([['P', ['b', 'a', 'c']]])
    expect(itens(fonte, ['const P = /(b) (a|c)/', 'const P = /(a|b) (c)/'])).toEqual([['P', ['b', 'c']]])
    expect(itens('const P = [/a|b/, /a|c/]', ['const P = [/b/, /a|c/]'])).toEqual([
      ['P', ['b']],
      ['P', ['a', 'c']],
    ])
  })

  it.each([
    { nome: 'a flag', antes: 'const P = /a|b/', depois: 'const P = /b/i' },
    { nome: 'a ordem', antes: 'const P = /a|b|c/', depois: 'const P = /c|b/' },
    { nome: 'outra linha do arquivo', antes: 'const P = /a|b/\nconst n = 1', depois: 'const P = /b/\nconst n = 2' },
    { nome: 'a função do flatMap', antes: "const P = ['a b'].flatMap((x) => x.split(' '))", depois: "const P = ['b'].flatMap((x) => x.split(' ').slice(1))" },
  ])('o bloco que tira o item e muda mais alguma coisa não conta: $nome', ({ antes, depois }) => {
    expect(itens(antes, [depois])).toEqual(itens(antes))
  })

  it('espaço, comentário e vírgula do fim não são mudança', () => {
    expect(itens("const P = [\n  'a', // um\n  'b',\n].join('|')", ["const P = ['b'].join('|')"])).toEqual([['P', ['b']]])
  })

  it('o elemento e a alternativa que têm lista dentro saem com o bloco que os tira inteiros', () => {
    expect(itens("const P = [f(/a|b/), 'c'].join('|')", ["const P = ['c'].join('|')"])).toEqual([
      ['P', ['c']],
      ['P', ['a', 'b']],
    ])
    expect(itens('const P = String.raw`e|x${/c|d/.source}`', ['const P = String.raw`e`'])).toEqual([
      ['P', ['e']],
      ['P', ['c', 'd']],
    ])
  })

  it('a lista de um `${…}` dentro de uma classe também é lida', () => {
    expect(itens('const P = String.raw`[${/c|d/.source}]x|y`')).toEqual([
      ['P', ['[${/c|d/.source}]x', 'y']],
      ['P', ['c', 'd']],
    ])
  })

  it('duas listas na mesma declaração: o bloco tira o item de uma', () => {
    expect(itens('const P = [/a|b/, /c|d/]', ['const P = [/b/, /c|d/]'])).toEqual([
      ['P', ['b']],
      ['P', ['c', 'd']],
    ])
  })

  it('o que está dentro do item sai com ele, e não conta contra o irmão de mesmo texto', () => {
    expect(itens('const P = /x|y(x|z)/', ['const P = /x/'])).toEqual([['P', ['x']]])
    expect(itens('const P = /x|y(x|z)/', ['const P = /w/'])).toEqual([['P', ['x', 'y(x|z)']]])
  })

  it('o espaço dobrado não é palavra, e o bloco que tira a vizinha dele conta', () => {
    expect(itens("const P = 'um  dois tres'.split(' ')", ["const P = 'um tres'.split(' ')"])).toEqual([['P', ['um', 'tres']]])
  })

  it('o relatório soma os itens; sem nenhum, diz que nada fica sem bloco', () => {
    const listas = [{ arquivo: 'a.ts', linha: 3, nome: 'P', itens: ['x', 'y'] }, { arquivo: 'b.ts', linha: 1, nome: 'Q', itens: ['z'] }]
    expect(relatorioDasAlternativas(listas, 'd.md')).toBe(
      'Alternativas e palavras de lista que o diff tocou e que nenhum bloco de d.md tira (3):\n  a.ts:3  P  `x`  `y`\n  b.ts:1  Q  `z`\n',
    )
    expect(relatorioDasAlternativas([], 'd.md')).toBe('Nenhuma alternativa nem palavra de lista que o diff tocou fica sem bloco em d.md.\n')
  })
})
