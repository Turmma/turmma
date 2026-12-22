import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, posix } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { raizRepositorio } from '../ci/executar.ts'
import {
  alvosQueSumiram,
  CAMINHO_DO_BARRIL,
  CAMINHO_DO_SCHEMA,
  lerFontes,
  nomesDaIaDaArvore,
  nomesDaIaNoBarril,
  PASTA_DA_CONFORMIDADE,
  PASTA_DA_DISCURSIVA,
  PASTAS_DA_IA,
  PERMITIDOS,
  processadoresDeIa,
  violacoesDaDiscursiva,
  type ArquivoLido,
} from './discursiva-fora-da-ia.ts'

// A IA não chega ao texto do aluno em discursiva e redação (discursiva-e-redacao, 10.0; D55; Tech Spec §7b(a); `cenarios.md` §4).

const PASTA_DAS_FIXTURES = 'tools/guardas/__fixtures__/discursiva-fora-da-ia'
const lerFixture = (nome: string): string => readFileSync(join(raizRepositorio, PASTA_DAS_FIXTURES, nome), 'utf8')

/** O fixture como se morasse em `caminho`: o `__RELATIVO__` vira o caminho relativo dali até a pasta da discursiva (a forma mais provável de o import aparecer). */
function fixtureEm(nome: string, caminho: string): ArquivoLido {
  const relativo = posix.relative(posix.dirname(caminho), PASTA_DA_DISCURSIVA.replace(/\/$/u, ''))
  return { caminho, texto: lerFixture(nome).replaceAll('__RELATIVO__', relativo) }
}

const NOMES_DA_IA = nomesDaIaNoBarril(lerFixture('barril.ts'))
const onde = (arquivos: readonly ArquivoLido[]): string[] => violacoesDaDiscursiva(arquivos, NOMES_DA_IA).map((violacao) => violacao.onde)

const raizes: string[] = []
afterEach(() => {
  for (const raiz of raizes.splice(0)) rmSync(raiz, { recursive: true, force: true })
})

function raizCom(arquivos: Record<string, string>): string {
  const raiz = mkdtempSync(join(tmpdir(), 'discursiva-fora-da-ia-'))
  raizes.push(raiz)
  for (const [caminho, texto] of Object.entries(arquivos)) {
    mkdirSync(dirname(join(raiz, caminho)), { recursive: true })
    writeFileSync(join(raiz, caminho), texto)
  }
  return raiz
}

/** As quatro formas de a IA alcançar o texto, com a linha em que cada uma cai. */
const FORMAS: readonly (readonly [nome: string, fixture: string, linha: number])[] = [
  ['importa a tabela pelo barril', 'import-da-tabela.ts', 1],
  ['importa a tabela com apelido', 'import-com-apelido.ts', 1],
  ['lê a tabela pelo namespace do barril', 'import-pelo-namespace.ts', 3],
  ['desestrutura a tabela', 'desestrutura-a-tabela.ts', 3],
  ['importa a pasta atividade/discursiva/', 'import-da-pasta.ts', 1],
  ['importa a pasta com import()', 'import-dinamico-da-pasta.ts', 1],
  ['reexporta a pasta', 'reexporta-a-pasta.ts', 1],
  ['escreve a tabela em SQL cru, em modelo de texto', 'sql-cru.ts', 1],
  ['escreve a tabela em SQL cru, em texto', 'sql-em-texto.ts', 1],
]

describe('cada pasta da IA, por forma de alcançar o texto', () => {
  const casos = PASTAS_DA_IA.flatMap((pasta) => FORMAS.map(([forma, fixture, linha]) => [pasta, forma, fixture, linha] as const))

  it.each(casos)('%s: %s é acusado, na linha certa', (pasta, _forma, fixture, linha) => {
    const caminho = `${pasta}alcanca.ts`
    expect(onde([fixtureEm(fixture, caminho)])).toEqual([`${caminho}:${String(linha)}`])
  })

  it('a lista das pastas da IA é a da Tech Spec §7b(a), com a `conformidade/` da política da D55', () => {
    expect([...PASTAS_DA_IA]).toEqual(['packages/core/src/ia/', 'packages/core/src/conformidade/', 'apps/api/src/ia/', 'apps/api/src/tutor/', 'apps/api/src/assistente/', 'apps/api/src/governanca/'])
  })

  it.each(PASTAS_DA_IA)('%s: o vizinho legítimo (o contrato, o nome numa propriedade, o texto em comentário) passa', (pasta) => {
    expect(onde([fixtureEm('vizinho-legitimo.ts', `${pasta}legitimo.ts`)])).toEqual([])
  })

  it.each(PASTAS_DA_IA)('%s: o teste da pasta semeia o que quiser', (pasta) => {
    expect(onde([fixtureEm('sql-cru.ts', `${pasta}x.int.test.ts`), fixtureEm('import-da-tabela.ts', `${pasta}test/x.ts`), fixtureEm('sql-cru.ts', `${pasta}__fixtures__/x.ts`)])).toEqual([])
  })
})

describe('os permitidos passam com as três formas', () => {
  const PERMITIDOS_DE_ARQUIVO = [
    'apps/api/src/atividade/discursiva/resposta-discursiva.repository.ts',
    'apps/api/src/atividade/atividade.module.ts',
    'apps/api/src/atividade/correcao/correcao.repository.ts',
    'apps/api/src/atividade/minha-atividade/minha-atividade.repository.ts',
    'apps/api/src/atividade/prova-no-papel/discursivas-do-papel.service.ts',
    'packages/core/src/atividade/encerramento.repository.ts',
    'packages/core/src/titular/leitura-do-titular.ts',
    'packages/core/src/retencao/expurgo.ts',
    'packages/core/src/ciclo-de-vida/eliminacao.ts',
    'packages/core/src/db/schema/discursiva.ts',
    'packages/shared/src/privacidade/classificacao.ts',
    CAMINHO_DO_BARRIL,
  ]

  it.each(PERMITIDOS_DE_ARQUIVO)('%s', (caminho) => {
    expect(onde([fixtureEm('import-da-tabela.ts', caminho), fixtureEm('import-da-pasta.ts', caminho), fixtureEm('sql-cru.ts', caminho)])).toEqual([])
  })

  it('cada permitido da lista tem um caso', () => {
    for (const permitido of PERMITIDOS) expect(PERMITIDOS_DE_ARQUIVO.some((caminho) => caminho.startsWith(permitido)), permitido).toBe(true)
  })

  it('a pasta vizinha de um permitido não é permitida: o permitido casa pelo caminho, e não pelo nome da pasta', () => {
    expect(onde([fixtureEm('import-da-tabela.ts', 'apps/api/src/atividade/correcao-do-papel/x.ts'), fixtureEm('sql-cru.ts', 'apps/api/src/outro/atividade/correcao/x.ts')]).length).toBe(2)
  })
})

describe('a exceção do papel é só a pasta dele', () => {
  it('o artefato, as ferramentas dele e uma pasta de nome parecido com o do papel seguem acusados', () => {
    const fora = ['apps/api/src/artefato/ferramentas.service.ts', 'apps/api/src/artefato/artefato.service.ts', 'apps/api/src/atividade/prova-no-papel-ia/sugerir.ts']
    for (const caminho of fora) expect(onde([fixtureEm('import-da-pasta.ts', caminho)]), caminho).toEqual([`${caminho}:1`])
  })

  const NO_PAPEL = 'apps/api/src/atividade/prova-no-papel/sugerir.ts'

  it.each([
    ['o nome da IA pelo barril', "import { LLMError } from '@educa/core'"],
    ['o módulo de ia/ por caminho relativo', "import { sugerir } from '../../ia/sugerir.js'"],
    ['a política da D55 pelo barril', "import { pedeNota } from '@educa/core'"],
    ['o módulo de conformidade/ por caminho relativo', "import { pedeNota } from '../../conformidade/d55.js'"],
  ])('na pasta do papel, %s é acusado, mesmo sem tabela, na linha do `import`', (_forma, importacao) => {
    expect(onde([{ caminho: NO_PAPEL, texto: `// lançamento\n${importacao}\n` }])).toEqual([`${NO_PAPEL}:2`])
  })

  it('na pasta do papel, o que não é da IA passa, com a tabela; e o teste dela pode importar a IA', () => {
    expect(onde([fixtureEm('processador-de-expurgo.ts', NO_PAPEL), fixtureEm('processador-de-ia.ts', 'apps/api/src/atividade/prova-no-papel/x.int.test.ts')])).toEqual([])
  })
})

describe('o nome da ação de auditoria não é SQL', () => {
  const CAMINHO = 'apps/api/src/governanca/auditoria.ts'

  it("'correcao_discursiva.reaberta' como texto passa", () => {
    expect(onde([fixtureEm('acao-de-auditoria.ts', CAMINHO)])).toEqual([])
  })

  it('`select 1 from correcao_discursiva` no mesmo arquivo falha, na linha do SQL', () => {
    expect(onde([fixtureEm('acao-e-sql.ts', CAMINHO)])).toEqual([`${CAMINHO}:2`])
  })
})

describe('os processadores de IA do worker, pelo que importam de packages/core/src/ia/', () => {
  const DO_WORKER = 'apps/worker/src/processors/'

  it('o barril diz quais nomes são da IA, e só eles', () => {
    expect([...NOMES_DA_IA].sort()).toEqual(['PedidoDeExemplo', 'LLMError', 'LLMProvider', 'LLM_ERROR_CODES', 'pedeNota'].sort())
  })

  it('o que importa a política da D55 pelo barril, ou o módulo de conformidade/ por caminho relativo, é processador de IA, e é acusado se alcança a tabela', () => {
    const peloBarril = { caminho: `${DO_WORKER}julgar.ts`, texto: "import { pedeNota, respostaDiscursiva } from '@educa/core'\n" }
    const peloCaminho = { caminho: `${DO_WORKER}julgar-de-perto.ts`, texto: "import { respostaDiscursiva } from '@educa/core'\nimport { pedeNota } from '../../../../packages/core/src/conformidade/d55.js'\n" }
    expect(processadoresDeIa([peloBarril, peloCaminho], NOMES_DA_IA)).toEqual([peloBarril.caminho, peloCaminho.caminho])
    expect(onde([peloBarril])).toEqual([`${peloBarril.caminho}:1`])
    expect(onde([peloCaminho])).toEqual([`${peloCaminho.caminho}:1`])
  })

  it('o que importa um nome da IA é processador de IA, e é acusado; o que importa só retenção, não', () => {
    const processadorDeIa = fixtureEm('processador-de-ia.ts', `${DO_WORKER}classificar.ts`)
    const expurgo = fixtureEm('processador-de-expurgo.ts', `${DO_WORKER}expurgar-algo.ts`)
    expect(processadoresDeIa([processadorDeIa, expurgo], NOMES_DA_IA)).toEqual([processadorDeIa.caminho])
    expect(onde([processadorDeIa, expurgo])).toEqual([`${processadorDeIa.caminho}:1`])
  })

  it('o processador de IA que só importa a IA, sem tabela, passa; e o teste dele é lido como teste', () => {
    expect(onde([fixtureEm('processador-de-ia-limpo.ts', `${DO_WORKER}classificar.ts`), fixtureEm('processador-de-ia.ts', `${DO_WORKER}classificar.test.ts`)])).toEqual([])
    expect(processadoresDeIa([fixtureEm('processador-de-ia.ts', `${DO_WORKER}classificar.test.ts`)], NOMES_DA_IA)).toEqual([])
  })

  it('fora de apps/worker/src/processors/, importar um nome da IA não faz do arquivo um processador', () => {
    expect(processadoresDeIa([fixtureEm('processador-de-ia.ts', 'apps/worker/src/outro.ts')], NOMES_DA_IA)).toEqual([])
  })
})

describe('o alvo some', () => {
  const SCHEMA = 'export const respostaDiscursiva = {}\nexport const correcaoDiscursiva = {}'
  const BARRIL = lerFixture('barril.ts')
  const POLITICA = `${PASTA_DA_CONFORMIDADE}d55.ts`
  const completos: Record<string, string> = { [CAMINHO_DO_SCHEMA]: SCHEMA, [`${PASTA_DA_DISCURSIVA}resposta-discursiva.service.ts`]: 'export {}', [POLITICA]: 'export {}', [CAMINHO_DO_BARRIL]: BARRIL }

  it('com o schema, as pastas e o barril onde a guarda espera, nada sumiu', () => {
    expect(alvosQueSumiram(raizCom(completos))).toEqual([])
  })

  it.each([CAMINHO_DO_SCHEMA, `${PASTA_DA_DISCURSIVA}resposta-discursiva.service.ts`, `${PASTA_DA_CONFORMIDADE}d55.ts`, CAMINHO_DO_BARRIL])('o arquivo %s apagado reprova, sem lançar', (apagado) => {
    const { [apagado]: _fora, ...resto } = completos
    const raiz = raizCom(resto)
    expect(() => alvosQueSumiram(raiz)).not.toThrow()
    const pasta = [PASTA_DA_DISCURSIVA, PASTA_DA_CONFORMIDADE].find((alvo) => apagado.startsWith(alvo))
    expect(alvosQueSumiram(raiz)).toEqual([pasta ?? apagado])
  })

  it.each([
    ['uma tabela renomeada', 'export const respostaDiscursiva = {}\nexport const correcaoDoTexto = {}'],
    ['sem export', 'const respostaDiscursiva = {}\nexport const correcaoDiscursiva = {}'],
  ])('o schema com %s reprova', (_caso, texto) => {
    expect(alvosQueSumiram(raizCom({ ...completos, [CAMINHO_DO_SCHEMA]: texto }))).toEqual([CAMINHO_DO_SCHEMA])
  })

  it.each([
    ['sem exportar as tabelas', "export { LLMError } from './ia/errors.js'\nexport { pedeNota } from './conformidade/d55.js'"],
    ['sem exportar nada de ./ia/', "export { correcaoDiscursiva, respostaDiscursiva } from './db/schema/discursiva.js'\nexport { pedeNota } from './conformidade/d55.js'"],
    ['sem exportar nada de ./conformidade/', "export { correcaoDiscursiva, respostaDiscursiva } from './db/schema/discursiva.js'\nexport { LLMError } from './ia/errors.js'"],
  ])('o barril %s reprova: a lista dos processadores de IA não pode ficar vazia por engano', (_caso, texto) => {
    expect(alvosQueSumiram(raizCom({ ...completos, [CAMINHO_DO_BARRIL]: texto }))).toEqual([CAMINHO_DO_BARRIL])
  })

  it('a pasta da conformidade só com o teste reprova: a política saiu de lá', () => {
    const { [POLITICA]: _politica, ...resto } = completos
    expect(alvosQueSumiram(raizCom({ ...resto, [`${PASTA_DA_CONFORMIDADE}d55.test.ts`]: 'export {}' }))).toEqual([PASTA_DA_CONFORMIDADE])
  })

  it('a pasta da discursiva sem nenhum .ts reprova', () => {
    const { [`${PASTA_DA_DISCURSIVA}resposta-discursiva.service.ts`]: _servico, ...resto } = completos
    expect(alvosQueSumiram(raizCom({ ...resto, [`${PASTA_DA_DISCURSIVA}notas.md`]: 'sem código' }))).toEqual([PASTA_DA_DISCURSIVA])
  })
})

describe('a leitura alcança apps/ e packages/', () => {
  it('todo .ts e .tsx dos dois, e só o que a instalação e o build geram fica fora, pelo caminho', () => {
    const texto = lerFixture('import-da-tabela.ts')
    const raiz = raizCom({
      'apps/api/src/tutor/a.ts': texto,
      'apps/web/src/tela.tsx': texto,
      'packages/core/src/ia/b.ts': texto,
      'packages/core/src/dist/c.ts': texto,
      'apps/api/dist/gerado.ts': texto,
      'packages/core/node_modules/pacote/index.ts': texto,
      'apps/api/src/notas.md': texto,
    })
    expect(
      lerFontes(raiz)
        .map((arquivo) => arquivo.caminho)
        .sort(),
    ).toEqual(['apps/api/src/tutor/a.ts', 'apps/web/src/tela.tsx', 'packages/core/src/dist/c.ts', 'packages/core/src/ia/b.ts'])
    expect(violacoesDaDiscursiva(lerFontes(raiz), NOMES_DA_IA).map((violacao) => violacao.onde).sort()).toEqual(['apps/api/src/tutor/a.ts:1', 'apps/web/src/tela.tsx:1', 'packages/core/src/dist/c.ts:1', 'packages/core/src/ia/b.ts:1'])
  })
})

describe('o repositório de verdade', () => {
  it('nenhum arquivo fora dos permitidos alcança as duas tabelas nem a pasta da discursiva', () => {
    const arquivos = lerFontes(raizRepositorio)
    // A lista vazia não é "nada a cobrar": é a leitura que não achou os arquivos.
    expect(arquivos.length).toBeGreaterThan(1000)
    expect(violacoesDaDiscursiva(arquivos, nomesDaIaDaArvore(raizRepositorio))).toEqual([])
  })

  it('o schema, as pastas e o barril estão onde a guarda espera', () => {
    expect(alvosQueSumiram(raizRepositorio)).toEqual([])
  })

  it('o barril exporta da IA nomes que o worker poderia importar, e nenhum processador de IA existente alcança as tabelas', () => {
    const nomes = nomesDaIaDaArvore(raizRepositorio)
    expect(nomes.size).toBeGreaterThan(10)
    const processadores = processadoresDeIa(lerFontes(raizRepositorio), nomes)
    expect(violacoesDaDiscursiva(lerFontes(raizRepositorio).filter((arquivo) => processadores.includes(arquivo.caminho)), nomes)).toEqual([])
  })
})
