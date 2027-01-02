import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { configDefaults } from 'vitest/config'
import configuracao from '../../vitest.config.ts'
import type { CasoMedido } from '../ci/duracao-do-e2e.ts'
import { ARGUMENTOS_COMPOSE, servicosDeJob } from '../ci/compose.ts'
import { SUITES_DO_PORTAO_DA_TAREFA } from '../processo/revisoes.ts'
import { sequenciaDoPortao, suitesDoPortao } from '../processo/sequencia-do-portao.ts'
import {
  comandoDoCasoSozinho,
  medicaoDosCasos,
  motivoDaDuracaoDosCasos,
  PRAZO_PADRAO_DO_CASO_MS,
  projetoMedido,
  ReporterDaDuracao,
  type ProjetoMedido,
} from './duracao-dos-casos.ts'

const raizes: string[] = []
afterEach(() => {
  for (const raiz of raizes.splice(0)) rmSync(raiz, { recursive: true, force: true })
})

const ARQUIVO = 'tools/a.test.ts'

function escrever(raiz: string, arquivo: string, linhas: readonly string[]): void {
  mkdirSync(dirname(join(raiz, arquivo)), { recursive: true })
  writeFileSync(join(raiz, arquivo), `${linhas.join('\n')}\n`)
}

/** Um repositório de verdade com os arquivos já no HEAD: o que mudar depois é o diff da tarefa. */
function repositorio(arquivos: Record<string, readonly string[]> = {}): string {
  const raiz = mkdtempSync(join(tmpdir(), 'duracao-casos-'))
  raizes.push(raiz)
  for (const [arquivo, linhas] of Object.entries(arquivos)) escrever(raiz, arquivo, linhas)
  const git = (...argumentos: string[]) => execFileSync('git', argumentos, { cwd: raiz, stdio: 'pipe' })
  git('init', '-q')
  git('add', '-A')
  git('-c', 'user.email=t@exemplo.com', '-c', 'user.name=Teste', '-c', 'commit.gpgsign=false', '-c', 'core.hooksPath=/dev/null', 'commit', '-q', '--allow-empty', '-m', 'base')
  return raiz
}

const medido = (linha: number, titulo: string, duracaoMs: number, prazoMs = 5_000, arquivo = ARQUIVO): CasoMedido => ({
  arquivo,
  linha,
  titulo,
  projeto: 'unidade',
  duracaoMs,
  prazoMs,
})

/** O motivo da régua sobre o relatório de `casos`. Sozinho, o caso leva o mesmo que na suíte, se o teste não disser outra coisa. */
function medir(raiz: string, casos: readonly CasoMedido[], sozinho: (arquivo: string, linha: number) => CasoMedido[] | null = () => [...casos], projeto: ProjetoMedido = 'unidade') {
  const relatorio = join(raiz, 'relatorio.json')
  writeFileSync(relatorio, JSON.stringify({ casos }))
  const rodarSozinho = vi.fn(sozinho)
  return { motivo: motivoDaDuracaoDosCasos(raiz, relatorio, projeto, rodarSozinho), rodarSozinho }
}

/** `um` começa na linha 2 e `dois`, na 5. `fim` é o que fecha a chamada do `um` (onde entra o prazo dele). */
const doisCasos = (corpoDoUm = '  antes()', fim = '})', antes = ''): string[] => [antes, "it('um', () => {", corpoDoUm, fim, "it('dois', () => {", '  antes()', '})']
const UM = (duracaoMs: number, prazoMs?: number) => medido(2, 'um', duracaoMs, prazoMs)
const DOIS = (duracaoMs: number) => medido(5, 'dois', duracaoMs)

/** O repositório dos dois casos, com o corpo do `um` mudado depois do commit. */
function comUmAlterado(fim = '})', antes = '', depois: { fim?: string; antes?: string } = {}): string {
  const raiz = repositorio({ [ARQUIVO]: doisCasos('  antes()', fim, antes) })
  escrever(raiz, ARQUIVO, doisCasos('  depois()', depois.fim ?? fim, depois.antes ?? antes))
  return raiz
}

describe('RF14.1: o caso alterado acima de metade do prazo, na suíte e sozinho, reprova', () => {
  it('2,6 s de 5 s nas duas medidas: vermelho, com o arquivo, a linha, o projeto, os tempos, o limite e o nome; o caso não alterado, igualmente lento, não entra', () => {
    const { motivo, rodarSozinho } = medir(comUmAlterado(), [UM(2_600), DOIS(2_600)])
    expect(motivo).toContain('  tools/a.test.ts:2 (unidade) levou 2,6 s na suíte e 2,6 s sozinho (limite 2,5 s) — um')
    expect(motivo).toContain('1 caso(s) de unidade')
    expect(motivo).not.toContain('— dois')
    expect(rodarSozinho.mock.calls).toEqual([[ARQUIVO, 2]])
  })

  it('2,4 s passa, e o limite exato também: nenhum roda de novo', () => {
    for (const duracaoMs of [2_400, 2_500]) {
      const { motivo, rodarSozinho } = medir(comUmAlterado(), [UM(duracaoMs)])
      expect(motivo).toBeNull()
      expect(rodarSozinho).not.toHaveBeenCalled()
    }
  })

  it('lento na carga e rápido sozinho passa, depois de rodar de novo', () => {
    const { motivo, rodarSozinho } = medir(comUmAlterado(), [UM(4_000)], () => [UM(2_500)])
    expect(motivo).toBeNull()
    expect(rodarSozinho).toHaveBeenCalledTimes(1)
  })

  it('o caso lento que a tarefa não tocou não reprova nem roda de novo', () => {
    const { motivo, rodarSozinho } = medir(repositorio({ [ARQUIVO]: doisCasos() }), [UM(4_900), DOIS(4_900)])
    expect(motivo).toBeNull()
    expect(rodarSozinho).not.toHaveBeenCalled()
  })

  it('a corrida sozinho que não passa, ou que não mede o caso, reprova', () => {
    for (const sozinho of [null, [], [medido(2, 'um', 10, 5_000, 'tools/b.test.ts')], [medido(2, 'outro', 10)]]) {
      const { motivo } = medir(comUmAlterado(), [UM(2_600)], () => sozinho)
      expect(motivo).toContain('levou 2,6 s na suíte e não passou ou não se mediu sozinho (limite 2,5 s) — um')
    }
  })

  it('arquivo de teste novo, fora do git: todos os casos são alterados, também o de linha que nenhuma chamada contém', () => {
    const raiz = repositorio()
    escrever(raiz, ARQUIVO, doisCasos())
    const { motivo } = medir(raiz, [UM(2_600), DOIS(2_600), medido(90, 'de um ajudante', 2_600)])
    expect(motivo).toContain('3 caso(s)')
    expect(motivo).toContain('tools/a.test.ts:90 (unidade) levou 2,6 s na suíte e 2,6 s sozinho (limite 2,5 s) — de um ajudante')
  })

  it('sem o relatório, ou com ele ilegível, o portão não mediu nada e reprova', () => {
    const raiz = repositorio()
    const caminho = join(raiz, 'relatorio.json')
    const motivo = () => motivoDaDuracaoDosCasos(raiz, caminho, 'unidade', () => [])
    expect(motivo()).toContain(`o relatório de duração dos casos de unidade não existe ou não se lê em ${caminho}`)
    writeFileSync(caminho, '{ pela metade')
    expect(motivo()).toContain('não existe ou não se lê')
  })
})

describe('RF14.2: a integração e o prazo próprio que o HEAD já declarava', () => {
  it('na integração o limite é de 30 s', () => {
    const casos = (duracaoMs: number) => [UM(duracaoMs, 60_000)]
    expect(medir(comUmAlterado(), casos(31_000), undefined, 'integracao').motivo).toContain('tools/a.test.ts:2 (integracao) levou 31,0 s na suíte e 31,0 s sozinho (limite 30,0 s)')
    expect(medir(comUmAlterado(), casos(29_000), undefined, 'integracao').motivo).toBeNull()
  })

  it.each([
    { forma: 'o número no fim', fim: '}, 30_000)', antes: '' },
    { forma: 'a constante do arquivo', fim: '}, PRAZO)', antes: 'const PRAZO = 30_000' },
    { forma: 'o produto', fim: '}, 30 * 1_000)', antes: '' },
    { forma: 'o vi.setConfig do arquivo', fim: '})', antes: 'vi.setConfig({ testTimeout: 30_000 })' },
  ])('prazo de 30 s no HEAD ($forma): 14 s passa, 16 s reprova com o limite de 15 s', ({ fim, antes }) => {
    expect(medir(comUmAlterado(fim, antes), [UM(14_000, 30_000)]).motivo).toBeNull()
    expect(medir(comUmAlterado(fim, antes), [UM(16_000, 30_000)]).motivo).toContain('(limite 15,0 s) — um')
  })

  it.each([
    { forma: 'o objeto no meio, depois de outra opção', abre: "it('um', { retry: 3, timeout: 30_000 }, () => {", fecha: '})' },
    { forma: 'o modificador antes da chamada', abre: "it.skipIf(false)('um', () => {", fecha: '}, 30_000)' },
    { forma: 'a tabela em modelo', abre: "it.each`a`('um', () => {", fecha: '}, 30_000)' },
    { forma: 'a tabela em lista', abre: "it.each(['a'])('um', () => {", fecha: '}, 30_000)' },
    { forma: 'test no lugar de it', abre: "test('um', () => {", fecha: '}, 30_000)' },
  ])('o prazo se lê com $forma', ({ abre, fecha }) => {
    const linhas = (corpo: string) => ['', abre, corpo, fecha]
    const raiz = repositorio({ [ARQUIVO]: linhas('  antes()') })
    escrever(raiz, ARQUIVO, linhas('  depois()'))
    expect(medir(raiz, [UM(14_000, 30_000)]).motivo).toBeNull()
    expect(medir(raiz, [UM(16_000, 30_000)]).motivo).toContain('(limite 15,0 s)')
  })

  it.each([
    { forma: 'a soma', fim: '}, 20_000 + 10_000)', antes: '' },
    { forma: 'a constante desconhecida à esquerda', fim: '}, OUTRA * 2)', antes: '' },
    { forma: 'a constante desconhecida à direita', fim: '}, 2 * OUTRA)', antes: '' },
    { forma: 'o testTimeout de outra chamada', fim: '})', antes: 'configurar({ testTimeout: 30_000 })' },
    { forma: 'o vi.setConfig sem testTimeout', fim: '})', antes: 'vi.setConfig({ hookTimeout: 30_000 })' },
  ])('$forma não é prazo declarado: conta o do projeto', ({ fim, antes }) => {
    expect(medir(comUmAlterado(fim, antes), [UM(3_000, 30_000)]).motivo).toContain('(limite 2,5 s)')
  })

  it('o prazo é do caso que contém a linha; linha fora de toda chamada não toma o do caso de baixo', () => {
    const dentro = (corpo: string) => ["it('curto', () => {", corpo, '})', "it('longo', () => {", corpo, '}, 30_000)']
    const raiz = repositorio({ [ARQUIVO]: dentro('  antes()') })
    escrever(raiz, ARQUIVO, dentro('  depois()'))
    expect(medir(raiz, [medido(4, 'longo', 14_000, 30_000)]).motivo).toBeNull()

    // A linha 1 é de uma chamada que a leitura não conhece.
    const fora = (corpo: string) => [`so('x', () => { ${corpo} })`, "it('longo', () => {", corpo, '}, 30_000)']
    const outra = repositorio({ [ARQUIVO]: fora('antes()') })
    escrever(outra, ARQUIVO, fora('depois()'))
    expect(medir(outra, [medido(1, 'x', 3_000, 30_000)]).motivo).toContain('(limite 2,5 s) — x')
  })

  it('a linha fora de toda chamada leva o vi.setConfig que o arquivo tinha no HEAD', () => {
    const linhas = (corpo: string) => ['vi.setConfig({ testTimeout: 30_000 })', `so('x', () => { ${corpo} })`]
    const raiz = repositorio({ [ARQUIVO]: linhas('antes()') })
    escrever(raiz, ARQUIVO, linhas('depois()'))
    expect(medir(raiz, [medido(2, 'x', 14_000, 30_000)]).motivo).toBeNull()
  })

  it('o caso novo leva o vi.setConfig que o arquivo tinha no HEAD', () => {
    const linhas = (...novo: string[]) => ['vi.setConfig({ testTimeout: 30_000 })', "it('um', () => {", '})', ...novo]
    const raiz = repositorio({ [ARQUIVO]: linhas() })
    escrever(raiz, ARQUIVO, linhas("it('novo', () => { outro() })"))
    expect(medir(raiz, [medido(4, 'novo', 14_000, 30_000)]).motivo).toBeNull()
  })

  it('o caso novo num describe novo leva o prazo do describe de fora, que já o declarava', () => {
    const linhas = (...novo: string[]) => ["describe('fora', { timeout: 30_000 }, () => {", ...novo, '})']
    const raiz = repositorio({ [ARQUIVO]: linhas() })
    escrever(raiz, ARQUIVO, linhas("  describe('novo', () => {", "    it('novo', () => {})", '  })'))
    expect(medir(raiz, [medido(3, 'fora > novo > novo', 14_000, 30_000)]).motivo).toBeNull()
  })

  it('título repetido no HEAD, do caso ou do describe, vale o menor prazo', () => {
    const casos = ["it('um', () => {}, 20_000)", "it('um', () => {}, 100_000)"]
    const grupos = (...novo: string[]) => ["describe('x', { timeout: 20_000 }, () => {", ...novo, '})', "describe('x', { timeout: 100_000 }, () => {", '})']
    const raiz = repositorio({ [ARQUIVO]: casos, 'tools/b.test.ts': grupos() })
    escrever(raiz, ARQUIVO, [casos[0] as string, "it('um', () => { depois() }, 100_000)"])
    escrever(raiz, 'tools/b.test.ts', grupos("  it('novo', () => {})"))
    expect(medir(raiz, [medido(2, 'um', 11_000, 100_000)]).motivo).toContain('(limite 10,0 s)')
    expect(medir(raiz, [medido(2, 'x > novo', 11_000, 100_000, 'tools/b.test.ts')]).motivo).toContain('(limite 10,0 s)')
  })

  it('o prazo do describe vale para o caso que já existia e para o novo; o describe de dentro vence o de fora', () => {
    const linhas = (...casoNovo: string[]) => [
      "describe('fora', { timeout: 100_000 }, () => {",
      "  describe('dentro', () => {",
      "    it('velho', () => {})",
      ...casoNovo,
      '  })',
      "  describe('curto', { timeout: 20_000 }, () => {",
      "    it('outro', () => {",
      '    })',
      '  })',
      '})',
    ]
    const raiz = repositorio({ [ARQUIVO]: linhas() })
    escrever(raiz, ARQUIVO, linhas("    it('novo', () => {})"))
    const casos = [medido(4, 'fora > dentro > novo', 40_000, 100_000), medido(7, 'fora > curto > outro', 40_000, 20_000)]
    expect(medir(raiz, casos).motivo).toBeNull()
    const lento = medir(raiz, [medido(4, 'fora > dentro > novo', 51_000, 100_000)]).motivo
    expect(lento).toContain('(limite 50,0 s) — fora > dentro > novo')

    // O `outro`, alterado, é medido contra o prazo do `describe` mais próximo.
    escrever(raiz, ARQUIVO, linhas().map((linha) => (linha === '    })' ? '      depois()\n    })' : linha)))
    expect(medir(raiz, [medido(6, 'fora > curto > outro', 11_000, 20_000)]).motivo).toContain('(limite 10,0 s)')
  })

  it('o arquivo .tsx, com JSX antes do caso, tem o prazo lido', () => {
    const arquivo = 'apps/web/src/a.test.tsx'
    // Lido como `.ts`, a crase solta no texto do JSX abre um modelo que engole o resto do arquivo.
    const linhas = (corpo: string) => ['const tela = <p>a crase ` solta</p>', "it('um', () => {", corpo, '}, 30_000)']
    const raiz = repositorio({ [arquivo]: linhas('  antes()') })
    escrever(raiz, arquivo, linhas('  depois()'))
    expect(medir(raiz, [medido(2, 'um', 14_000, 30_000, arquivo)]).motivo).toBeNull()
  })

  it('o caso que só mudou de título leva o prazo que tinha; com o corpo mudado também, não', () => {
    const linhas = (titulo: string, corpo: string) => [`it('${titulo}', () => {`, corpo, '}, 30_000)']
    const raiz = repositorio({ [ARQUIVO]: linhas('velho', '  antes()') })
    escrever(raiz, ARQUIVO, linhas('novo', '  antes()'))
    expect(medir(raiz, [medido(1, 'novo', 14_000, 30_000)]).motivo).toBeNull()
    escrever(raiz, ARQUIVO, linhas('novo', '  depois()'))
    expect(medir(raiz, [medido(1, 'novo', 14_000, 30_000)]).motivo).toContain('(limite 2,5 s)')
  })

  it('o prazo menor de agora vale, e o declarado abaixo do padrão não aperta: o piso é o do projeto', () => {
    const menor = comUmAlterado('}, 30_000)', '', { fim: '}, 10_000)' })
    expect(medir(menor, [UM(6_000, 10_000)]).motivo).toContain('(limite 5,0 s)')
    expect(medir(comUmAlterado('}, 1_000)', '', { fim: '})' }), [UM(2_400)]).motivo).toBeNull()
  })
})

describe('RF14.3: o prazo que a tarefa põe ou aumenta não conta', () => {
  it.each([
    { caso: 'o prazo posto no caso', antes: {}, depois: { fim: '}, 30_000)' } },
    { caso: 'o vi.setConfig posto no arquivo', antes: {}, depois: { antes: 'vi.setConfig({ testTimeout: 30_000 })' } },
  ])('$caso: 3 s reprova contra 2,5 s', ({ depois }) => {
    expect(medir(comUmAlterado('})', '', depois), [UM(3_000, 30_000)]).motivo).toContain('(limite 2,5 s) — um')
  })

  it('o prazo que cresceu de 20 s para 60 s continua medido contra os 20 s', () => {
    expect(medir(comUmAlterado('}, 20_000)', '', { fim: '}, 60_000)' }), [UM(11_000, 60_000)]).motivo).toContain('(limite 10,0 s)')
  })
})

describe('o caso se acha pelo arquivo, e cada linha do it.each se mede', () => {
  it('dois casos de mesmo nome em arquivos diferentes não se confundem: o prazo de um não serve ao outro', () => {
    const outro = 'tools/b.test.ts'
    const linhas = (corpo: string, fim: string) => ["it('um', () => {", corpo, fim]
    const raiz = repositorio({ [ARQUIVO]: linhas('  antes()', '}, 30_000)'), [outro]: linhas('  antes()', '})') })
    escrever(raiz, ARQUIVO, linhas('  depois()', '}, 30_000)'))
    escrever(raiz, outro, linhas('  depois()', '})'))
    const { motivo } = medir(raiz, [medido(1, 'um', 3_000, 30_000), medido(1, 'um', 3_000, 5_000, outro)])
    expect(motivo).toContain('tools/b.test.ts:1 (unidade)')
    expect(motivo).not.toContain('tools/a.test.ts')
  })

  it('o caso que está em outro arquivo no HEAD não empresta o prazo ao de mesmo nome que chega num arquivo', () => {
    const outro = 'tools/b.test.ts'
    const linhas = ["it('um', () => {", '  antes()', '}, 30_000)']
    const raiz = repositorio({ [ARQUIVO]: linhas })
    escrever(raiz, outro, linhas)
    expect(medir(raiz, [medido(1, 'um', 3_000, 30_000, outro)]).motivo).toContain('(limite 2,5 s) — um')
  })

  it('o mesmo título em dois describe do arquivo: cada caso leva o prazo que o HEAD dava ao seu', () => {
    const grupo = (nome: string, corpo: string, prazo: string) => [`describe('${nome}', () => {`, "  it('um', () => {", corpo, `  }, ${prazo})`, '})']
    const linhas = (corpo: string) => [...grupo('curto', corpo, '30_000'), ...grupo('longo', corpo, '100_000')]
    const raiz = repositorio({ [ARQUIVO]: linhas('    antes()') })
    escrever(raiz, ARQUIVO, linhas('    depois()'))
    const casos = (doCurto: number, doLongo: number) => [medido(2, 'curto > um', doCurto, 30_000), medido(7, 'longo > um', doLongo, 100_000)]
    expect(medir(raiz, casos(14_000, 49_000)).motivo).toBeNull()
    const { motivo } = medir(raiz, casos(16_000, 51_000))
    expect(motivo).toContain('(limite 15,0 s) — curto > um')
    expect(motivo).toContain('(limite 50,0 s) — longo > um')
  })

  const tabela = (segundaLinha: string): string[] => [
    "it('zero', () => {",
    '})',
    'it.each([',
    "  'a',",
    segundaLinha,
    "])('linha %s', () => {",
    '})',
  ]

  it('a linha nova na tabela, antes do título, altera o it.each e não o caso de cima; só a linha lenta reprova, e a chamada roda sozinha uma vez', () => {
    const raiz = repositorio({ [ARQUIVO]: tabela("  'b',") })
    escrever(raiz, ARQUIVO, tabela("  'c',"))
    const casos = [medido(1, 'zero', 3_000), medido(6, 'linha a', 3_000), medido(6, 'linha c', 100)]
    const umaLenta = medir(raiz, casos)
    expect(umaLenta.motivo).toContain('tools/a.test.ts:6 (unidade) levou 3,0 s na suíte e 3,0 s sozinho (limite 2,5 s) — linha a')
    expect(umaLenta.motivo).not.toContain('linha c')
    expect(umaLenta.motivo).not.toContain('zero')
    const duasLentas = medir(raiz, [medido(6, 'linha a', 3_000), medido(6, 'linha c', 3_000)])
    expect(duasLentas.motivo).toContain('2 caso(s)')
    expect(duasLentas.rodarSozinho.mock.calls).toEqual([[ARQUIVO, 6]])
  })

  it('duas linhas de mesmo nome: vale a mais lenta da corrida sozinho', () => {
    const { motivo } = medir(comUmAlterado(), [UM(3_000)], () => [UM(3_000), UM(100)])
    expect(motivo).toContain('3,0 s sozinho')
  })
})

describe('só comentário não faz o caso crescer', () => {
  const linhas = (comentario: string, corpo = '  antes()', titulo2 = 'dois') => ["it('um', () => {", `  // ${comentario}`, corpo, '})', `it('${titulo2}', () => {`, '})']

  it('o código mudado no caso de baixo não tira a isenção do de cima', () => {
    const raiz = repositorio({ [ARQUIVO]: linhas('nota antiga') })
    escrever(raiz, ARQUIVO, [...linhas('nota nova').slice(0, -1), '  outro()', '})'])
    expect(medir(raiz, [medido(1, 'um', 3_000)]).motivo).toBeNull()
  })

  it('trocar o texto do comentário não reprova; trocar o código junto, sim', () => {
    const raiz = repositorio({ [ARQUIVO]: linhas('nota antiga') })
    escrever(raiz, ARQUIVO, linhas('nota nova'))
    expect(medir(raiz, [medido(1, 'um', 3_000)]).motivo).toBeNull()
    escrever(raiz, ARQUIVO, linhas('nota nova', '  depois()'))
    expect(medir(raiz, [medido(1, 'um', 3_000)]).motivo).toContain('— um')
  })

  it('com o título repetido no HEAD ou na árvore não há par, e o comentário trocado conta', () => {
    const repetidoNoHead = repositorio({ [ARQUIVO]: linhas('nota antiga', '  antes()', 'um') })
    escrever(repetidoNoHead, ARQUIVO, linhas('nota nova'))
    expect(medir(repetidoNoHead, [medido(1, 'um', 3_000)]).motivo).toContain('— um')
    const repetidoNaArvore = repositorio({ [ARQUIVO]: linhas('nota antiga') })
    escrever(repetidoNaArvore, ARQUIVO, linhas('nota nova', '  antes()', 'um'))
    expect(medir(repetidoNaArvore, [medido(1, 'um', 3_000)]).motivo).toContain('— um')
  })
})

describe('a ligação com o Vitest e com o portão', () => {
  it('sem o arquivo, a configuração não muda nada; com ele, os repórteres de sempre continuam e entra o da duração, com a linha de cada caso', () => {
    expect(medicaoDosCasos(undefined)).toEqual({})
    expect(medicaoDosCasos('')).toEqual({})
    const ligada = medicaoDosCasos('/tmp/x.json')
    expect(ligada.includeTaskLocation).toBe(true)
    expect(ligada.reporters?.slice(0, -1)).toEqual([...configDefaults.reporters])
    expect(ligada.reporters?.at(-1)).toBeInstanceOf(ReporterDaDuracao)
  })

  it('o prazo padrão medido é o do vitest.config.ts: a unidade não declara nenhum, e a integração, o dela', () => {
    const projetos = (configuracao.test?.projects ?? []) as { test: { name: string; testTimeout?: number } }[]
    const prazoDe = (nome: string) => projetos.find((projeto) => projeto.test.name === nome)?.test.testTimeout
    // Sem `testTimeout`, o Vitest dá 5 s (`tools/processo/duracao-dos-casos.int.test.ts` lê o prazo de uma corrida de verdade).
    expect(prazoDe('unidade')).toBeUndefined()
    expect(prazoDe('integracao')).toBe(PRAZO_PADRAO_DO_CASO_MS.integracao)
  })

  it('dos passos do portão da tarefa, só a unidade e a integração dos alvos se medem', () => {
    const alvos = { integracao: ['a.int.test.ts'], e2e: ['e2e/a.spec.ts'], infra: ['infra/a.int.test.ts'], processo: ['tools/processo/a.int.test.ts'] }
    const entrada = { alvos, docker: ['docker', ...ARGUMENTOS_COMPOSE], servicosDeJob: servicosDeJob(), mutacoesDeIntegracao: true }
    const medidosEm = (suites: readonly string[]) => sequenciaDoPortao(suites, entrada).flatMap((passo) => projetoMedido(passo) ?? [])
    expect(medidosEm(SUITES_DO_PORTAO_DA_TAREFA)).toEqual(['unidade', 'integracao'])
    expect(medidosEm(suitesDoPortao({ daTarefa: false, e2e: true, infra: true }))).toEqual([])
  })

  it('o caso sozinho roda pelo projeto, o arquivo e a linha', () => {
    expect(comandoDoCasoSozinho('integracao', 'apps/api/test/a.int.test.ts', 12)).toBe('npx vitest run --project integracao apps/api/test/a.int.test.ts:12')
  })
})
