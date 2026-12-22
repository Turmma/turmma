import { ESLint, type Linter } from 'eslint'
import { spawnSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { join, matchesGlob } from 'node:path'
import { describe, expect, it } from 'vitest'
import { raizRepositorio } from '../ci/executar.ts'
import { criarEslintDasGuardas, violacoesDasGuardas } from './eslint-das-guardas.ts'
import type { Supressoes } from './catraca.ts'
import { ARQUIVO_DO_CLIENTE, ARQUIVOS_DE_TESTE, ESCOPO_DO_FETCH, ESCOPO_DO_METODO, ESCOPO_DO_NOME, EXCECOES_DAS_GUARDAS, REGRAS_DAS_GUARDAS, REGRAS_DE_ENTRADA, REGRAS_DE_ERRO, REGRAS_DE_LOG, REGRAS_DE_METODO, REGRAS_DE_NOME, REGRAS_DE_SDK_DE_IA, REGRAS_DE_TAMANHO, REGRAS_DE_TENANT, REGRAS_DE_TESTE, REGRAS_DO_FETCH, REGRAS_EM_TODO_ARQUIVO } from './index.mjs'
import { EXCECOES_NOMINAIS, FORMAS } from './nomes-de-mercado.mjs'
import { VERBOS_DE_MERCADO, verboDeMercado } from './regras-metodo.mjs'
import { excecoesSemAlvo, sugestoesDoNome } from './regras-nome.mjs'
import { CHAVES_PESSOAIS, ehChaveOperacional, ehNomePessoal } from './regras-log.mjs'

// Cada fixture em __fixtures__ traz, na própria linha, a marca "reprova: <regra>". O teste passa
// a fixture pelo ESLint real do repositório, com um caminho simulado, e exige exatamente as
// marcas: nem guarda que deixa passar, nem guarda que acusa o jeito certo de logar.

const REGRA_DAS_DIRETIVAS = '@eslint-community/eslint-comments/no-restricted-disable'
const regrasObservadas = new Set<string>([...REGRAS_DAS_GUARDAS, REGRA_DAS_DIRETIVAS])

const eslint = new ESLint({ cwd: raizRepositorio })
const eslintDasGuardas = criarEslintDasGuardas()

function lerFixture(nome: string): string {
  return readFileSync(join(raizRepositorio, 'tools/guardas/__fixtures__', nome), 'utf8')
}

/** Marcas da fixture de violação, exigindo que existam: marca e regra apagadas juntas não passam. */
function marcasDeViolacao(fixture: string): string[] {
  const encontradas = marcas(lerFixture(fixture))
  expect(encontradas.length, `a fixture ${fixture} perdeu as marcas`).toBeGreaterThan(0)
  return encontradas
}

/** `"8 guardas/log-sem-dado-pessoal"`, uma entrada por marca, em ordem. */
function marcas(codigo: string): string[] {
  return codigo
    .split('\n')
    .flatMap((linha, indice) => {
      const marca = /reprova: ([^*]+?)\s*(?:\*\/)?$/.exec(linha)
      return marca?.[1] === undefined ? [] : marca[1].split(',').map((regra) => `${indice + 1} ${regra.trim()}`)
    })
    .sort()
}

/** As mensagens das `regras` (por padrão, as das guardas e a das diretivas) que o ESLint deu na fixture, no caminho simulado. */
async function lintar(motor: ESLint, fixture: string, caminhoSimulado: string, regras: ReadonlySet<string> = regrasObservadas): Promise<string[]> {
  const [resultado] = await motor.lintText(lerFixture(fixture), { filePath: join(raizRepositorio, caminhoSimulado) })
  if (resultado === undefined) throw new Error(`o ESLint não devolveu resultado para ${fixture}`)
  const fatais = resultado.messages.filter((mensagem: Linter.LintMessage) => mensagem.fatal === true)
  expect(fatais, `a fixture ${fixture} não compila`).toEqual([])
  return resultado.messages
    .filter((mensagem) => mensagem.ruleId !== null && regras.has(mensagem.ruleId))
    .map((mensagem) => `${mensagem.line} ${mensagem.ruleId}`)
    .sort()
}

/** Arquivos versionados ou prestes a ser, sem os ignorados pelo git. */
function arquivosDoRepositorio(): string[] {
  const resultado = spawnSync('git', ['ls-files', '--cached', '--others', '--exclude-standard'], { cwd: raizRepositorio, encoding: 'utf8' })
  expect(resultado.status).toBe(0)
  return resultado.stdout.split('\n').filter(Boolean)
}

// Os três `describe` com prazo próprio deste arquivo sobem o `eslint` ou um script de `tools/guardas/` por caso (alguns segundos livre); o prazo é o de um travamento.
describe('processadores do worker: nenhuma afirmação de tipo (totais do expurgo, A0b)', { timeout: 60_000 }, () => {
  it('reprova `{} as T` e o `Partial<T>` afirmado no fim; o objeto literal tipado e o `as const` passam', async () => {
    const fixture = 'afirmacao-de-tipo-no-processador.ts'
    const regras = new Set(['@typescript-eslint/consistent-type-assertions'])
    expect(await lintar(eslint, fixture, 'apps/worker/src/processors/x.ts', regras)).toEqual(marcasDeViolacao(fixture))
  })

  it('vale só nos processadores: fora deles, a mesma fixture passa (a regra não subiu para o repositório inteiro)', async () => {
    const regras = new Set(['@typescript-eslint/consistent-type-assertions'])
    for (const caminho of ['apps/api/src/system/x.ts', 'apps/worker/src/x.ts']) {
      expect(await lintar(eslint, 'afirmacao-de-tipo-no-processador.ts', caminho, regras), caminho).toEqual([])
    }
  })
})

describe('a entrada do controller passa pelo pipe (no-restricted-syntax, D81)', () => {
  /** Os módulos em que a requisição inteira também é barrada: todos os que têm controller e não leem cookie nem IP. */
  const MODULOS_SEM_REQUISICAO = ['sistema', 'ia', 'entrega', 'assistente', 'professores', 'estrutura', 'sala', 'governanca', 'atividade', 'artefato', 'material', 'tutor', 'privacidade']
  /** Os módulos que leem cookie, `Authorization` e IP da requisição (16.0): o `@Req()` passa, a entrada continua barrada. */
  const MODULOS_COM_REQUISICAO = ['sessao', 'operacao']
  const MODULOS_MIGRADOS = [...MODULOS_SEM_REQUISICAO, ...MODULOS_COM_REQUISICAO]
  const regras = new Set(['no-restricted-syntax'])

  it.each(MODULOS_SEM_REQUISICAO)('reprova @Body(), @Query(), @Param(), @Param(\'id\'), @Query(\'termo\'), @Req() e requisicao.body|query|params no controller de %s', async (modulo) => {
    const fixture = 'entrada-sem-esquema.ts'
    expect(await lintar(eslint, fixture, `apps/api/src/${modulo}/x.controller.ts`, regras)).toEqual(marcasDeViolacao(fixture))
  })

  it.each(MODULOS_COM_REQUISICAO)('no controller de %s o @Req() e o @Request() passam, e o corpo, a consulta, o caminho e requisicao.body|query|params continuam reprovados', async (modulo) => {
    const fixture = 'entrada-sem-esquema.ts'
    const linhas = lerFixture(fixture).split('\n')
    const comRequisicao = new Set(linhas.flatMap((linha, indice) => (/@(Req|Request)\(/.test(linha) ? [indice + 1] : []).map(String)))
    expect(comRequisicao.size, 'a fixture perdeu o @Req() ou o @Request()').toBe(2)
    const esperadas = marcasDeViolacao(fixture).filter((marca) => !comRequisicao.has(marca.split(' ')[0] ?? ''))
    expect(esperadas.length).toBeLessThan(marcasDeViolacao(fixture).length)
    expect(await lintar(eslint, fixture, `apps/api/src/${modulo}/x.controller.ts`, regras)).toEqual(esperadas)
  })

  it('o controller de um módulo que ainda não existe já nasce barrado: o files do bloco é o glob de todo controller, e não a lista de módulos', async () => {
    const fixture = 'entrada-sem-esquema.ts'
    expect(await lintar(eslint, fixture, 'apps/api/src/modulo-que-ainda-nao-existe/x.controller.ts', regras)).toEqual(marcasDeViolacao(fixture))
  })

  it('o controller em subpasta do módulo é barrado como o da raiz: sessao/login/x.controller.ts e operacao/escola/x.controller.ts (34.0)', async () => {
    const fixture = 'entrada-sem-esquema.ts'
    const linhas = lerFixture(fixture).split('\n')
    const comRequisicao = new Set(linhas.flatMap((linha, indice) => (/@(Req|Request)\(/.test(linha) ? [indice + 1] : []).map(String)))
    const semRequisicao = marcasDeViolacao(fixture).filter((marca) => !comRequisicao.has(marca.split(' ')[0] ?? ''))
    // O `@Req()` passa em `sessao/` e `operacao/`, a qualquer profundidade (o segundo bloco do `eslint.config.mjs`).
    for (const caminho of ['apps/api/src/sessao/login/x.controller.ts', 'apps/api/src/operacao/escola/x.controller.ts']) {
      expect(await lintar(eslint, fixture, caminho, regras), caminho).toEqual(semRequisicao)
    }
    // Em módulo que não lê a requisição, a subpasta barra tudo, inclusive o `@Req()` (o primeiro bloco, `apps/api/src/**`).
    expect(await lintar(eslint, fixture, 'apps/api/src/estrutura/turma/x.controller.ts', regras)).toEqual(marcasDeViolacao(fixture))
  })

  it('o jeito certo passa: o pipe no parâmetro, o IdPipe com e sem invalidAsUndefined, o errorCode, @UploadedFile() e @Res()', async () => {
    for (const modulo of MODULOS_MIGRADOS) {
      expect(await lintar(eslint, 'entrada-com-esquema.ts', `apps/api/src/${modulo}/x.controller.ts`, regras), modulo).toEqual([])
    }
  })

  it('vale só no controller: o mesmo arquivo como service, como teste do controller ou fora de apps/api/src, passa', async () => {
    for (const caminho of ['apps/api/src/ia/x.service.ts', 'apps/api/src/tutor/x.service.ts', 'apps/api/src/ia/x.controller.test.ts', 'apps/api/test/x.controller.ts']) {
      expect(await lintar(eslint, 'entrada-sem-esquema.ts', caminho, regras), caminho).toEqual([])
    }
  })

  it('o eslint-disable-next-line de uma violação só esconde essa violação do ESLint comum, e a passada sem comentários as reprova todas', async () => {
    const caminho = join(raizRepositorio, 'apps/api/src/ia/x.controller.ts')
    const linhas = lerFixture('entrada-sem-esquema.ts').split('\n')
    const escondida = linhas.findIndex((linha) => linha.includes('criar(@Body()'))
    expect(escondida, 'a fixture perdeu a linha de criar(@Body())').toBeGreaterThan(0)
    const texto = [...linhas.slice(0, escondida), '    // eslint-disable-next-line no-restricted-syntax', ...linhas.slice(escondida)].join('\n')
    const doRegra = (resultado: ESLint.LintResult | undefined) =>
      (resultado?.messages ?? []).filter((mensagem) => mensagem.ruleId === 'no-restricted-syntax').map((mensagem) => `${mensagem.line} no-restricted-syntax`).sort()
    const todas = marcas(texto)
    const [comum] = await eslint.lintText(texto, { filePath: caminho })
    expect(doRegra(comum)).toEqual(todas.filter((marca) => marca !== `${escondida + 2} no-restricted-syntax`))
    const [dasGuardas] = await eslintDasGuardas.lintText(texto, { filePath: caminho })
    expect(doRegra(dasGuardas)).toEqual(todas)
  })

  it('o eslint-disable não fura: o ESLint comum aceita o comentário, e a passada sem comentários do npm run lint reprova do mesmo jeito', async () => {
    const caminho = join(raizRepositorio, 'apps/api/src/ia/x.controller.ts')
    const comComentario = ['/* eslint-disable no-restricted-syntax */', lerFixture('entrada-sem-esquema.ts')].join('\n')
    const [comum] = await eslint.lintText(comComentario, { filePath: caminho })
    expect(comum?.messages.filter((mensagem) => mensagem.ruleId === 'no-restricted-syntax')).toEqual([])
    const [dasGuardas] = await eslintDasGuardas.lintText(comComentario, { filePath: caminho })
    const achadas = (dasGuardas?.messages ?? []).filter((mensagem) => mensagem.ruleId === 'no-restricted-syntax').map((mensagem) => `${mensagem.line} no-restricted-syntax`)
    expect(achadas.sort()).toEqual(marcas(comComentario))
  })
})

describe('o kit visual não importa api, áreas nem sessão (no-restricted-imports, D81, R56)', () => {
  const regras = new Set(['no-restricted-imports', 'no-restricted-syntax'])
  const NO_KIT = 'apps/web/src/components/ui/x.tsx'

  it('reprova import, import type, export … from e export *, e o import() também; o irmão, o formatar e o pacote passam', async () => {
    const fixture = 'kit-importa-api.ts'
    expect(await lintar(eslint, fixture, NO_KIT, regras)).toEqual(marcasDeViolacao(fixture))
  })

  it('vale em toda pasta do kit, e só nele: a mesma fixture em estado/, na tela e nos pacotes passa', async () => {
    const fixture = 'kit-importa-api.ts'
    for (const caminho of ['apps/web/src/components/ui/fields/x.tsx', 'apps/web/src/components/ui/ai/x.ts'])
      expect(await lintar(eslint, fixture, caminho, regras), caminho).toEqual(marcasDeViolacao(fixture))
    for (const caminho of ['apps/web/src/components/states/x.tsx', 'apps/web/src/components/x.tsx', 'apps/web/src/areas/professor/x.tsx', 'apps/web/src/api/x.ts'])
      expect(await lintar(eslint, fixture, caminho, regras), caminho).toEqual([])
  })

  it('o eslint-disable-next-line de um import só o esconde do ESLint comum, e a passada sem comentários o reprova', async () => {
    const caminho = join(raizRepositorio, NO_KIT)
    const linhas = lerFixture('kit-importa-api.ts').split('\n')
    const escondida = linhas.findIndex((linha) => linha.includes('{ clienteDaApi }'))
    expect(escondida, 'a fixture perdeu a linha do clienteDaApi').toBeGreaterThan(0)
    const texto = [...linhas.slice(0, escondida), '// eslint-disable-next-line no-restricted-imports', ...linhas.slice(escondida)].join('\n')
    const doKit = (resultado: ESLint.LintResult | undefined) =>
      (resultado?.messages ?? []).filter((mensagem) => mensagem.ruleId === 'no-restricted-imports').map((mensagem) => `${mensagem.line} no-restricted-imports`).sort()
    const todas = marcas(texto).filter((marca) => marca.endsWith('no-restricted-imports'))
    const [comum] = await eslint.lintText(texto, { filePath: caminho })
    expect(doKit(comum)).toEqual(todas.filter((marca) => marca !== `${escondida + 2} no-restricted-imports`))
    const [dasGuardas] = await eslintDasGuardas.lintText(texto, { filePath: caminho })
    expect(doKit(dasGuardas)).toEqual(todas)
  })

  it('o eslint-disable-next-line de uma importação dinâmica só a esconde do ESLint comum, e a passada sem comentários a reprova', async () => {
    const caminho = join(raizRepositorio, NO_KIT)
    const linhas = lerFixture('kit-importa-api.ts').split('\n')
    const escondida = linhas.findIndex((linha) => linha.includes("import('../../../api/cliente')"))
    expect(escondida, 'a fixture perdeu a linha do import() de api/').toBeGreaterThan(0)
    const texto = [...linhas.slice(0, escondida), '// eslint-disable-next-line no-restricted-syntax', ...linhas.slice(escondida)].join('\n')
    const doImport = (resultado: ESLint.LintResult | undefined) =>
      (resultado?.messages ?? []).filter((mensagem) => mensagem.ruleId === 'no-restricted-syntax').map((mensagem) => `${mensagem.line} no-restricted-syntax`).sort()
    const todas = marcas(texto).filter((marca) => marca.endsWith('no-restricted-syntax'))
    expect(todas, 'a fixture tem um import() de api/, de areas/ e de sessao/').toHaveLength(3)
    const [comum] = await eslint.lintText(texto, { filePath: caminho })
    expect(doImport(comum)).toEqual(todas.filter((marca) => marca !== `${escondida + 2} no-restricted-syntax`))
    const [dasGuardas] = await eslintDasGuardas.lintText(texto, { filePath: caminho })
    expect(doImport(dasGuardas)).toEqual(todas)
  })
})

describe('guarda de espera do serviço do compose', () => {
  it('reprova subir serviço e medir sem esperar, e deixa passar quem espera ou usa --wait', async () => {
    expect(await lintar(eslint, 'esperar-servico.ts', 'apps/despachante/test/fila.int.test.ts')).toEqual(marcasDeViolacao('esperar-servico.ts'))
  })

  it('não vale fora de teste: cenário de carga derruba e religa serviço de propósito', async () => {
    expect(await lintar(eslint, 'esperar-servico.ts', 'infra/scripts/carga-login.ts')).toEqual([])
  })

  it('fica ligada como erro em teste, e desligada fora dele', async () => {
    const configuracaoDe = async (caminho: string) =>
      (await eslint.calculateConfigForFile(join(raizRepositorio, caminho))) as { rules: Record<string, [number, ...unknown[]]> }
    for (const regra of REGRAS_DE_TESTE) {
      expect((await configuracaoDe('apps/despachante/test/fila.int.test.ts')).rules[regra]?.[0], `${regra} em teste`).toBe(2)
      expect((await configuracaoDe('e2e/entrar.spec.ts')).rules[regra]?.[0], `${regra} em e2e`).toBe(2)
      expect((await configuracaoDe('apps/api/src/main.ts')).rules[regra]?.[0] ?? 0, `${regra} fora de teste`).toBe(0)
    }
  })
})

describe('guarda do teste desligado', () => {
  it.each(['apps/api/test/correcao.int.test.ts', 'apps/web/src/components/tela.test.tsx', 'e2e/entrar.spec.ts'])(
    'reprova .skip, .only, .fixme, .todo, .skipIf e .runIf em %s, em qualquer ponto da cadeia, e deixa passar o teste que roda',
    async (caminho) => {
      expect(await lintar(eslint, 'teste-desligado.ts', caminho)).toEqual(marcasDeViolacao('teste-desligado.ts'))
    },
  )

  it('não vale fora de teste: `skip` e `only` são nomes comuns de método', async () => {
    expect(await lintar(eslint, 'teste-desligado.ts', 'apps/api/src/fila/paginacao.ts')).toEqual([])
  })
})

describe('guarda de log com dado pessoal', () => {
  it.each([
    'apps/api/src/system/correcao.service.ts',
    'packages/core/src/ia/openai-compat-adapter.ts',
    'apps/api/test/correcao.int.test.ts',
    'apps/web/src/logica.ts',
    'packages/core/src/queue/worker.ts',
    'tools/ci/etapa.ts',
  ])('reprova dado pessoal em qualquer nível e forma de expressão, objeto inteiro e toda forma de chamar o logger, em %s', async (caminho) => {
    expect(await lintar(eslint, 'log-dado-pessoal.ts', caminho)).toEqual(marcasDeViolacao('log-dado-pessoal.ts'))
  })

  it('reprova spread, template, concatenação, interpolação, JSON.stringify, função, mensagem variável e logger desestruturado', async () => {
    const obtidas = await lintar(eslint, 'log-conteudo-montado.ts', 'packages/core/src/queue/despachante.ts')
    expect(obtidas).toEqual(marcasDeViolacao('log-conteudo-montado.ts'))
  })

  it('deixa passar o log com evento fixo, ids, durações, contagem de tokens e erro', async () => {
    expect(marcas(lerFixture('log-permitido.ts'))).toEqual([])
    expect(await lintar(eslint, 'log-permitido.ts', 'apps/api/src/system/correcao.service.ts')).toEqual([])
  })

  it.each([
    ['nome', true],
    ['nomeDoAluno', true],
    ['NOME_ALUNO', true],
    ['emailsDoResponsavel', true],
    ['conteudoDaMensagem', true],
    ['notaId', false],
    ['notaIds', false],
    ['promptTokens', false],
    ['respostaStatus', false],
    ['promptVersao', false],
    ['anotacao', false],
    ['evento', false],
    // Decisão: reprovam, mesmo sem ser de pessoa. O nome certo no log é `fila`, `escolaId`,
    // `promptVersao`; nota máxima é configuração, não vai para log.
    ['nomeDaFila', true],
    ['nomeDaEscola', true],
    ['versaoDoPrompt', true],
    ['notaMaxima', true],
  ])('%s é nome pessoal: %s', (nome, esperado) => {
    expect(ehNomePessoal(nome)).toBe(esperado)
  })

  it.each([
    ['evento', true],
    ['alunoId', true],
    ['duracaoMs', true],
    ['criadoEm', true],
    ['promptTokens', true],
    ['aluno', false],
    ['dados', false],
    ['detalhe', false],
    ['notaEm', false],
  ])('%s aceita valor calculado no log: %s', (chave, esperado) => {
    expect(ehChaveOperacional(chave)).toBe(esperado)
  })

  it('a guarda conhece as mesmas chaves que o redact do logger remove', async () => {
    // Import por variável: o tsconfig de tools não compila o código do núcleo, só o Vitest o carrega.
    // O prazo de 60 s é deste import: o índice do núcleo puxa o banco, a fila e o storage, e a primeira transformação,
    // com a máquina cheia de outros arquivos da unidade, passa dos 5 s do Vitest.
    const nucleo = '@educa/core'
    const { CHAVES_PESSOAIS: chavesDoRedact } = (await import(nucleo)) as { CHAVES_PESSOAIS: readonly string[] }
    expect([...CHAVES_PESSOAIS].sort()).toEqual([...chavesDoRedact].sort())
  }, 60_000)
})

describe('guarda de SDK de provedor de IA', () => {
  it.each([
    'apps/api/src/system/modelo.ts',
    'apps/api/src/ia/porta.ts',
    'apps/api/src/ia/adapters.ts',
    'apps/api/src/ia/adapters/x.ts',
    'apps/web/src/modelo.ts',
    'packages/core/src/modelo.ts',
    'packages/core/src/ia/port.ts',
    'packages/core/src/ia/adapter.ts',
  ])('reprova import, alias, subcaminho, export, require, import() e typeof import() em %s', async (caminho) => {
    expect(await lintar(eslint, 'sdk-de-ia.ts', caminho)).toEqual(marcasDeViolacao('sdk-de-ia.ts'))
  })

  it.each(['packages/core/src/ia/openai-compat-adapter.ts', 'packages/core/src/ia/fake-adapter.ts'])(
    'deixa o mesmo código passar dentro dos adaptadores: %s',
    async (caminho) => {
      expect(await lintar(eslint, 'sdk-de-ia.ts', caminho)).toEqual([])
    },
  )
})

describe('guarda de tabela fora do repository (regra 00, item 3; regra 10, item 3)', () => {
  const FIXTURE = 'tabela-fora-do-repository.ts'
  const REGRA = 'guardas/tabela-so-no-repository'
  const regras = new Set([REGRA])

  it.each([
    'apps/api/src/x/x.service.ts',
    'apps/api/src/x/x.controller.ts',
    'apps/worker/src/x.ts',
    'packages/core/src/x/x.service.ts',
    'infra/scripts/x.ts',
    'tools/x.ts',
  ])('reprova trazer do núcleo a tabela, o schema, o módulo inteiro e o texto do pacote em %s', async (caminho) => {
    expect(await lintar(eslint, FIXTURE, caminho, regras)).toEqual(marcasDeViolacao(FIXTURE))
  })

  it.each([
    'apps/api/src/x/x.repository.ts',
    'packages/core/src/titular/x.repository.ts',
    'apps/api/src/x/x.int.test.ts',
    'apps/web/src/x.test.ts',
    'e2e/x.spec.ts',
    'packages/core/src/db/schema/x.ts',
    'packages/core/src/db/database.ts',
  ])('deixa a mesma fixture passar onde a tabela mora: %s', async (caminho) => {
    expect(await lintar(eslint, FIXTURE, caminho, regras)).toEqual([])
  })

  // A fixture tem a afirmação `<string>x`, que um .tsx não compila: o teste de .tsx confere a exceção com código próprio.
  it('deixa passar a tabela num teste .tsx, onde a fixture não compila, e reprova no componente .tsx', async () => {
    const codigo = "import { escola } from '@educa/core'\nexport const x = escola\n"
    const de = async (caminho: string) => {
      const [resultado] = await eslint.lintText(codigo, { filePath: join(raizRepositorio, caminho) })
      return (resultado?.messages ?? []).filter((mensagem) => mensagem.ruleId === REGRA).map((mensagem) => mensagem.line)
    }
    expect(await de('apps/web/src/x.test.tsx')).toEqual([])
    expect(await de('apps/web/src/x.tsx')).toEqual([1])
  })

  it('o eslint-disable do arquivo inteiro não fura: o ESLint comum aceita o comentário, e a passada sem comentários do npm run lint reprova do mesmo jeito', async () => {
    const caminho = join(raizRepositorio, 'apps/api/src/x/x.service.ts')
    const comComentario = [`/* eslint-disable ${REGRA} */`, lerFixture(FIXTURE)].join('\n')
    const [comum] = await eslint.lintText(comComentario, { filePath: caminho })
    expect(comum?.messages.filter((mensagem) => mensagem.ruleId === REGRA)).toEqual([])
    expect(comum?.messages.some((mensagem) => mensagem.ruleId === REGRA_DAS_DIRETIVAS), 'o ESLint comum deixou de reprovar a diretiva').toBe(true)
    const [dasGuardas] = await eslintDasGuardas.lintText(comComentario, { filePath: caminho })
    const achadas = (dasGuardas?.messages ?? []).filter((mensagem) => mensagem.ruleId === REGRA).map((mensagem) => `${mensagem.line} ${REGRA}`)
    expect(achadas.sort()).toEqual(marcas(comComentario))
  })

  it('o eslint-disable-next-line de um import só o esconde do ESLint comum, e a passada sem comentários o reprova', async () => {
    const caminho = join(raizRepositorio, 'apps/api/src/x/x.service.ts')
    const linhas = lerFixture(FIXTURE).split('\n')
    const escondida = linhas.findIndex((linha) => linha.startsWith("import { escola } from '@educa/core'"))
    expect(escondida, 'a fixture perdeu a linha do import de escola').toBeGreaterThan(0)
    const texto = [...linhas.slice(0, escondida), `// eslint-disable-next-line ${REGRA}`, ...linhas.slice(escondida)].join('\n')
    const doRegra = (resultado: ESLint.LintResult | undefined) =>
      (resultado?.messages ?? []).filter((mensagem) => mensagem.ruleId === REGRA).map((mensagem) => `${mensagem.line} ${REGRA}`).sort()
    const todas = marcas(texto)
    const [comum] = await eslint.lintText(texto, { filePath: caminho })
    expect(doRegra(comum)).toEqual(todas.filter((marca) => marca !== `${escondida + 2} ${REGRA}`))
    const [dasGuardas] = await eslintDasGuardas.lintText(texto, { filePath: caminho })
    expect(doRegra(dasGuardas)).toEqual(todas)
  })

  it('o repositório de hoje não tem violação: nenhum arquivo fora de *.repository.ts, de teste e de db/ importa tabela do núcleo', async () => {
    const importam = arquivosDoRepositorio()
      .filter((arquivo) => /\.(?:[cm]?[jt]s|[jt]sx)$/.test(arquivo) && !arquivo.startsWith('tools/guardas/__fixtures__/') && !arquivo.startsWith('mockups/'))
      .filter((arquivo) => readFileSync(join(raizRepositorio, arquivo), 'utf8').includes('@educa/core'))
    expect(importam.length, 'a varredura não achou os arquivos que importam o núcleo').toBeGreaterThan(50)
    const resultados = await eslintDasGuardas.lintFiles(importam.map((arquivo) => join(raizRepositorio, arquivo)))
    const violacoes = violacoesDasGuardas(resultados).flatMap((resultado) =>
      resultado.messages.filter((mensagem) => mensagem.ruleId === REGRA).map((mensagem) => `${resultado.filePath.replace(`${raizRepositorio}`, '')}:${mensagem.line}`),
    )
    expect(violacoes).toEqual([])
  }, 120_000)
})

describe('guarda de erro tipado (RF13; regra 00, item 9; regra 20, item 11)', () => {
  const FIXTURE = 'erro-sem-tipo.ts'
  const regras = new Set(['guardas/erro-tipado'])

  it.each([
    'apps/api/src/x/x.service.ts',
    'apps/worker/src/x.ts',
    'apps/realtime/src/x.ts',
    'apps/despachante/src/x.ts',
    'apps/web/src/x.ts',
    'packages/core/src/x/x.ts',
  ])('reprova Error genérico, texto e literal lançados e o motivo do ErroDeInvariante que não é texto fixo, em %s', async (caminho) => {
    expect(await lintar(eslint, FIXTURE, caminho, regras)).toEqual(marcasDeViolacao(FIXTURE))
  })

  it('reprova `throw new Error(…)`, `throw Error(…)` e o `globalThis.Error`: o atalho sem `new` não escapa', async () => {
    const dos = (trecho: string) => marcasDeViolacao(FIXTURE).filter((marca) => lerFixture(FIXTURE).split('\n')[Number(marca.split(' ')[0]) - 1]?.includes(trecho))
    expect(dos('throw Error(').length, 'a fixture perdeu o `throw Error(`').toBe(1)
    expect(dos('globalThis.Error').length, 'a fixture perdeu o `globalThis.Error`').toBe(1)
    expect(await lintar(eslint, FIXTURE, 'apps/api/src/x.ts', regras)).toEqual(expect.arrayContaining(dos('throw Error(')))
  })

  it('o jeito certo passa: ErroDeInvariante com texto fixo, ErroDeDominio, classe do módulo, relançamento e subclasse com campo', async () => {
    expect(marcas(lerFixture('erro-tipado-permitido.ts'))).toEqual([])
    for (const caminho of ['apps/api/src/x.ts', 'packages/core/src/x.ts']) {
      expect(await lintar(eslint, 'erro-tipado-permitido.ts', caminho, regras), caminho).toEqual([])
    }
  })

  it.each([
    'apps/api/src/x/x.test.ts',
    'apps/api/src/x/x.int.test.ts',
    'apps/web/src/x.test.tsx',
    'packages/core/src/x/x.test.ts',
    'apps/web/src/__fixtures__/render-screen.ts',
    'packages/core/src/ia/__fixtures__/inputs.ts',
  ])('em teste e em __fixtures__ a mesma fixture passa: %s', async (caminho) => {
    expect(await lintar(eslint, FIXTURE, caminho, regras)).toEqual([])
  })

  it('a exceção única é o main.tsx da web: nele passa, e em qualquer outro arquivo da web reprova', async () => {
    expect(await lintar(eslint, FIXTURE, 'apps/web/src/main.tsx', regras)).toEqual([])
    expect(await lintar(eslint, FIXTURE, 'apps/web/src/routes.tsx', regras)).toEqual(marcasDeViolacao(FIXTURE))
  })

  it.each(['apps/api/test/x.ts', 'e2e/x.spec.ts', 'tools/ci/x.ts', 'infra/scripts/x.ts', 'packages/shared/src/x.ts'])(
    'fora de apps/*/src e de packages/nucleo/src a regra não vale: %s',
    async (caminho) => {
      expect(await lintar(eslint, FIXTURE, caminho, regras)).toEqual([])
    },
  )

  it('o eslint-disable não fura: o ESLint comum aceita o comentário e reprova a diretiva, e a passada sem comentários reprova o throw', async () => {
    const fixture = 'erro-sem-tipo-desligado.ts'
    const diretivas = new Set(['@eslint-community/eslint-comments/no-restricted-disable', 'guardas/erro-tipado'])
    expect(await lintar(eslint, fixture, 'apps/api/src/x.ts', diretivas)).toEqual(marcasDeViolacao(fixture))
    expect(await lintar(eslintDasGuardas, fixture, 'apps/api/src/x.ts', regras)).toEqual(['4 guardas/erro-tipado'])
  })

  it('o repositório de hoje não tem violação: nenhum arquivo de produção lança Error genérico ou literal', async () => {
    const eslintDoRepositorio = criarEslintDasGuardas()
    const resultados = await eslintDoRepositorio.lintFiles(['apps/*/src/**/*.{ts,tsx}', 'packages/core/src/**/*.{ts,tsx}'])
    const violacoes = resultados.flatMap((resultado) => resultado.messages.filter((mensagem) => mensagem.ruleId === 'guardas/erro-tipado').map((mensagem) => `${resultado.filePath}:${mensagem.line}`))
    expect(violacoes).toEqual([])
  }, 120_000)
})

describe('guarda de verbo de mercado (correção 2026-11-19-metodos-de-mercado; D81)', { timeout: 120_000 }, () => {
  const REGRA = 'guardas/verbo-de-mercado'
  const regras = new Set([REGRA])
  const RECUSADO = 'verbo-recusado.ts'
  const PASSA = 'verbo-que-passa.ts'

  it('fica entre as que a passada sem comentários roda, no src de apps e packages, e fora do teste, do __fixtures__, do e2e, de infra e de tools', async () => {
    expect(REGRAS_DE_METODO).toEqual([REGRA])
    expect(REGRAS_DAS_GUARDAS).toContain(REGRA)
    expect(ESCOPO_DO_METODO).toEqual(['apps/*/src/**/*.{ts,tsx}', 'packages/*/src/**/*.{ts,tsx}'])
    const nivelEm = async (caminho: string) =>
      ((await eslint.calculateConfigForFile(join(raizRepositorio, caminho))) as { rules: Record<string, [number, ...unknown[]]> }).rules[REGRA]?.[0] ?? 0
    for (const caminho of ['apps/api/src/x/x.repository.ts', 'apps/web/src/x.tsx', 'apps/worker/src/x.ts', 'packages/core/src/x.ts', 'packages/shared/src/x.ts']) {
      expect(await nivelEm(caminho), caminho).toBe(2)
    }
    for (const caminho of ['apps/api/src/x.test.ts', 'apps/web/src/x.test.tsx', 'apps/web/src/__fixtures__/x.ts', 'apps/api/test/x.int.test.ts', 'apps/api/test/support/x.ts', 'e2e/x.spec.ts', 'tools/ci/x.ts', 'infra/scripts/x.ts']) {
      expect(await nivelEm(caminho), caminho).toBe(0)
    }
  })

  it('recusa função, const com função, método de classe, abstrato, de interface e de objeto, e propriedade de função, no src de cada app e pacote', async () => {
    for (const caminho of ['apps/api/src/x/x.repository.ts', 'apps/web/src/x.tsx', 'packages/core/src/x.ts', 'packages/shared/src/x.ts']) {
      expect(await lintar(eslintDasGuardas, RECUSADO, caminho, regras), caminho).toEqual(marcasDeViolacao(RECUSADO))
    }
  })

  it('deixa passar o verbo de mercado, o de domínio, a palavra que só começa igual, o que não é função, a função anônima, o computado, o entre aspas e o atalho', async () => {
    expect(marcas(lerFixture(PASSA))).toEqual([])
    expect(await lintar(eslintDasGuardas, PASSA, 'apps/api/src/x.ts', regras)).toEqual([])
  })

  it('o eslint-disable não fura: a passada sem comentários reprova do mesmo jeito', async () => {
    const texto = `// eslint-disable-next-line guardas/verbo-de-mercado\nexport function lerTurma(): void {}\n`
    const [resultado] = await eslintDasGuardas.lintText(texto, { filePath: join(raizRepositorio, 'apps/api/src/x.ts') })
    expect((resultado?.messages ?? []).filter((mensagem) => mensagem.ruleId === REGRA).map((mensagem) => mensagem.line)).toEqual([2])
  })

  it.each([
    ['lerTurma', 'readTurma'],
    ['buscarPorId', 'findPorId'],
    ['consultar', 'find'],
    ['criar', 'create'],
    ['ehAtivo', 'isAtivo'],
    ['tem2Fatores', 'has2Fatores'],
    ['apagarConsolidado', 'deleteConsolidado'],
  ])('a mensagem sugere o verbo de mercado e guarda o domínio: %s vira %s', async (nome, sugestao) => {
    expect(verboDeMercado(nome)).toBe(sugestao)
    const [resultado] = await eslintDasGuardas.lintText(`export function ${nome}(): void {}\n`, { filePath: join(raizRepositorio, 'apps/api/src/x.ts') })
    expect(resultado?.messages.find((mensagem) => mensagem.ruleId === REGRA)?.message).toContain(`\`${sugestao}\``)
  })

  it('o verbo de domínio não está na lista, e cada verbo da lista tem um de mercado em inglês', () => {
    for (const dominio of ['aprovar', 'lancar', 'corrigir', 'matricular', 'encerrar', 'eliminar', 'esquecer', 'entregar', 'registrar', 'conferir']) {
      expect(verboDeMercado(`${dominio}Lote`), dominio).toBeNull()
    }
    for (const [verbo, mercado] of Object.entries(VERBOS_DE_MERCADO)) expect(mercado, verbo).toMatch(/^[a-z]+$/)
  })

  it('o repositório de hoje não tem violação: nenhum método nem função de produção começa por verbo técnico em português', async () => {
    const resultados = await criarEslintDasGuardas().lintFiles(ESCOPO_DO_METODO)
    const violacoes = resultados.flatMap((resultado) => resultado.messages.filter((mensagem) => mensagem.ruleId === REGRA).map((mensagem) => `${resultado.filePath}:${mensagem.line}`))
    expect(violacoes).toEqual([])
  })
})

describe('guarda de nome de mercado (RF8; regra 60; D81)', () => {
  const REGRA = 'guardas/nome-de-mercado'
  const regras = new Set([REGRA])
  const RECUSADO = 'nome-recusado.ts'
  const PASSA = 'nome-que-passa.ts'
  const SEM_MARCA = 'nome-sem-marca.ts'
  const DA_GUARDA = ['1 guardas/nome-de-mercado']

  /** As mensagens da guarda sobre um texto, na passada sem comentários. */
  async function mensagensDe(texto: string, caminho: string): Promise<string[]> {
    const [resultado] = await eslintDasGuardas.lintText(texto, { filePath: join(raizRepositorio, caminho) })
    return (resultado?.messages ?? []).filter((mensagem) => mensagem.ruleId === REGRA).map((mensagem) => mensagem.message)
  }

  it('fica entre as que a passada sem comentários roda, só em apps, packages e e2e, e fora de tools/', async () => {
    expect(REGRAS_DE_NOME).toEqual([REGRA])
    expect(REGRAS_DAS_GUARDAS).toContain(REGRA)
    expect(ESCOPO_DO_NOME.map((glob) => glob.split('/')[0])).toEqual(['apps', 'packages', 'e2e'])
    const nivelEm = async (caminho: string) =>
      ((await eslint.calculateConfigForFile(join(raizRepositorio, caminho))) as { rules: Record<string, [number, ...unknown[]]> }).rules[REGRA]?.[0] ?? 0
    for (const caminho of ['apps/api/src/x/x.service.ts', 'apps/web/src/x.tsx', 'apps/api/test/x.int.test.ts', 'packages/core/src/x.ts', 'packages/shared/src/x.ts', 'e2e/x.spec.ts', 'e2e/support/x.ts']) {
      expect(await nivelEm(caminho), caminho).toBe(2)
    }
    for (const caminho of ['tools/ci/x.ts', 'tools/guardas/x.mjs', 'infra/scripts/x.ts', 'eslint.config.mjs']) expect(await nivelEm(caminho), caminho).toBe(0)
  })

  it.each(['apps/api/src/x/x.service.ts', 'apps/web/src/x.ts', 'apps/worker/src/x.ts', 'packages/core/src/x.ts', 'packages/shared/src/x.ts', 'e2e/x.spec.ts'])(
    'recusa cada forma, no tipo de declaração em que a linha vale, e cada jeito de declarar a mesma peça, em %s',
    async (caminho) => {
      expect(await lintar(eslintDasGuardas, RECUSADO, caminho, regras)).toEqual(marcasDeViolacao(RECUSADO))
    },
  )

  const CASOS = [
    ['AdaptadorX', 'classe', 'apps/api/src/x.ts', ['`XAdapter`']],
    ['GuardaX', 'classe', 'apps/api/src/x.ts', ['`XGuard`']],
    ['FiltroX', 'classe', 'apps/api/src/x.ts', ['`XFilter`']],
    ['InterceptorX', 'classe', 'apps/api/src/x.ts', ['`XInterceptor`']],
    ['ErroX', 'classe', 'apps/api/src/x.ts', ['`XException`', '`XError`']],
    ['FalhaX', 'classe', 'apps/api/src/x.ts', ['`XException`', '`XError`']],
    ['EmissorX', 'classe', 'apps/api/src/x.ts', ['`XIssuer`']],
    ['ArmazemX', 'classe', 'apps/api/src/x.ts', ['`XFileStorage`']],
    ['MedicaoX', 'classe', 'apps/api/src/x.ts', ['`XGauge`']],
    ['BancadaX', 'classe', 'apps/api/src/x.ts', ['`XFixtures`']],
    ['AgendadorX', 'classe', 'apps/api/src/x.ts', ['`XScheduler`']],
    ['AgendadorDeExecucao', 'classe', 'apps/api/src/x.ts', ['`ExecucaoScheduler`']],
    ['ProcessadorDeX', 'classe', 'apps/api/src/x.ts', ['`XProcessor`']],
    ['ProcessadorX', 'classe', 'apps/api/src/x.ts', ['`XProcessor`']],
    ['Processador', 'classe', 'apps/api/src/x.ts', ['`JobProcessor`']],
    ['ExecutorDeX', 'classe', 'apps/api/src/x.ts', ['`XExecutor`']],
    ['ExecutorX', 'classe', 'apps/api/src/x.ts', ['`XExecutor`']],
    ['ExecutorDeJobs', 'classe', 'apps/api/src/x.ts', ['`JobExecutor`']],
    ['METADADO_ROTA_ANONIMA', 'const', 'apps/api/src/x.ts', ['`ROTA_ANONIMA_KEY`']],
    ['CHAVE_MEUS_VINCULOS', 'const', 'apps/web/src/x.ts', ['`MEUS_VINCULOS_QUERY_KEY`']],
    ['XEmMemoria', 'classe', 'apps/api/src/x.ts', ['`InMemoryX`']],
    ['XEmMemoria', 'interface', 'apps/api/src/x.ts', ['`InMemoryX`']],
    ['XEmMemoria', 'tipo', 'apps/api/src/x.ts', ['`InMemoryX`']],
    ['LinhaX', 'interface', 'apps/api/src/x.ts', ['`XRow`']],
    ['LinhaX', 'tipo', 'apps/api/src/x.ts', ['`XRow`']],
    ['OpcoesX', 'tipo', 'apps/api/src/x.ts', ['`XOptions`']],
    ['DependenciasX', 'interface', 'apps/api/src/x.ts', ['`XDependencies`']],
    ['ConfiguracaoX', 'tipo', 'apps/api/src/x.ts', ['`XConfig`']],
    ['esquemaTurma', 'const', 'apps/api/src/x.ts', ['`turmaSchema`']],
    ['esquemaTurma', 'funcao', 'apps/api/src/x.ts', ['`turmaSchema`']],
    ['lerConfiguracaoApi', 'funcao', 'apps/api/src/x.ts', ['`loadApiConfig`']],
    ['lerConfiguracao', 'funcao', 'apps/api/src/x.ts', ['`loadConfig`']],
    ['lerConfiguracao', 'const', 'apps/api/src/x.ts', ['`loadConfig`']],
    ['consultaTurmas', 'const', 'apps/web/src/x.ts', ['`turmasQueryOptions`']],
    ['consultaTurmas', 'funcao', 'apps/web/src/x.ts', ['`turmasQueryOptions`']],
    ['EntradaDoTutor', 'interface', 'packages/core/src/ia/tasks/x.ts', ['`TutorInput`']],
    ['EntradaDeLote', 'tipo', 'packages/core/src/ia/tasks/x.ts', ['`LoteInput`']],
    ['SaidaDoTutor', 'interface', 'packages/core/src/ia/tasks/x.ts', ['`TutorOutput`']],
    ['SaidaDeLote', 'tipo', 'packages/core/src/ia/tasks/x.ts', ['`LoteOutput`']],
    ['Botao', 'classe', 'apps/web/src/x.ts', ['`Button`']],
    ['Cartao', 'interface', 'apps/web/src/x.ts', ['`Card`']],
    ['Dialogo', 'tipo', 'apps/web/src/x.ts', ['`Dialog`']],
    ['Abas', 'const', 'apps/web/src/x.ts', ['`Tabs`']],
    ['Tabela', 'funcao', 'apps/web/src/x.ts', ['`Table`']],
    ['Tela', 'enum', 'apps/web/src/x.ts', ['`Page`']],
  ] as const

  it.each(CASOS)('%s (%s) em %s dá o nome de mercado %j', (nome, tipo, caminho, esperado) => {
    const sugestoes = sugestoesDoNome(nome, tipo, caminho)
    expect(sugestoes?.map((sugestao) => `\`${sugestao}\``)).toEqual([...esperado])
  })

  it('cada linha da gramática é exercida por ao menos um caso da tabela, no tipo e no caminho em que ela vale', () => {
    const casa = (linha: (typeof FORMAS)[number], nome: string) =>
      linha.casa === 'exato' ? nome === linha.forma : linha.casa === 'prefixo' ? nome.startsWith(linha.forma) : nome.endsWith(linha.forma)
    for (const linha of FORMAS) {
      const exercida = CASOS.some(([nome, tipo, caminho]) => casa(linha, nome) && (linha.tipos as readonly string[]).includes(tipo) && (linha.onde === undefined || linha.onde.test(caminho)))
      expect(exercida, `${linha.casa} ${linha.forma} (${linha.tipos.join(', ')}) não tem caso`).toBe(true)
    }
  })

  it('a mensagem de `class AdaptadorX` contém `XAdapter`; a de `class ErroX`, `XException` e `XError`', async () => {
    const [mensagem] = await mensagensDe('export class AdaptadorX {}', 'apps/api/src/x.ts')
    expect(mensagem).toContain('`AdaptadorX`')
    expect(mensagem).toContain('XAdapter')
    const [doErro] = await mensagensDe('export class ErroX {}', 'apps/api/src/x.ts')
    expect(doErro).toContain('`XException` ou `XError`')
    const [doAgendador] = await mensagensDe('export class AgendadorDeX {}', 'apps/api/src/ia/x.ts')
    expect(doAgendador).toContain('`AgendadorDeX`')
    expect(doAgendador).toContain('`XScheduler`')
  })

  it('a mesma forma no tipo em que a linha não vale passa, e o nome de domínio, de propósito, também', async () => {
    expect(marcas(lerFixture(PASSA))).toEqual([])
    for (const caminho of ['apps/api/src/x.ts', 'apps/worker/src/x.ts', 'packages/core/src/x.ts', 'packages/shared/src/x.ts', 'e2e/x.spec.ts']) {
      expect(await lintar(eslintDasGuardas, PASSA, caminho, regras), caminho).toEqual([])
    }
  })

  it('`ErroX` declarada dentro de função, método e propriedade não é lida (limite declarado), e a classe em `const` conta como const', async () => {
    const texto = 'export function montar(): void {\n  class ErroX {}\n  void ErroX\n}\nexport const ErroDaClasse = class {}\n'
    expect(await mensagensDe(texto, 'apps/api/src/x.ts')).toEqual([])
    expect(await mensagensDe('export class ErroX {}\n', 'apps/api/src/x.ts')).toHaveLength(1)
  })

  it('a declaração anônima `export default class {}` e `export default function () {}` passa sem quebrar a regra', async () => {
    for (const texto of ['export default class {}\n', 'export default function () {}\n', 'export default (() => 1)\n']) {
      expect(await mensagensDe(texto, 'apps/api/src/x.ts'), texto).toEqual([])
    }
  })

  it('`Erros` e `Linhas` passam: o prefixo só casa com a letra maiúscula depois, e a classe `Erro` sozinha também', async () => {
    const texto = 'export class Erros {}\nexport interface Linhas {}\nexport class Erro {}\nexport interface Linha {}\nexport class Filtros {}\n'
    expect(await mensagensDe(texto, 'apps/api/src/x.ts')).toEqual([])
    const comMaiuscula = 'export class ErroS {}\nexport interface LinhaS {}\n'
    expect(await mensagensDe(comMaiuscula, 'apps/api/src/x.ts')).toHaveLength(2)
  })

  it('`consulta…` e `CHAVE_…` valem só em apps/web: lá reprovam const e função, e passam tipo, interface e classe; fora de lá, passam', async () => {
    const fixture = 'nome-so-na-web.ts'
    expect(await lintar(eslintDasGuardas, fixture, 'apps/web/src/x.ts', regras)).toEqual(marcasDeViolacao(fixture))
    for (const caminho of ['apps/api/src/x.ts', 'apps/webhook/src/x.ts', 'packages/core/src/x.ts', 'e2e/x.spec.ts']) {
      expect(await lintar(eslintDasGuardas, fixture, caminho, regras), caminho).toEqual([])
    }
  })

  it('`EntradaDe…`, `EntradaDo…`, `SaidaDe…` e `SaidaDo…` valem só em ia/tasks e só em interface e tipo; fora de ia/tasks passam', async () => {
    const fixture = 'nome-so-em-ia-tasks.ts'
    for (const caminho of ['packages/core/src/ia/tasks/x.ts', 'apps/api/src/ia/tasks/x.ts']) {
      expect(await lintar(eslintDasGuardas, fixture, caminho, regras), caminho).toEqual(marcasDeViolacao(fixture))
    }
    for (const caminho of ['packages/core/src/x.ts', 'packages/core/src/ia/x.ts', 'packages/core/src/ia/tarefas/x.ts', 'packages/core/src/ia/tasks-x/x.ts', 'apps/api/src/entrada/x.ts']) {
      expect(await lintar(eslintDasGuardas, fixture, caminho, regras), caminho).toEqual([])
    }
  })

  it.each([
    ['apps/api/src/adaptador-x.ts', 'x-adapter'],
    ['apps/web/src/guarda-rota.tsx', 'rota.guard'],
    ['packages/core/src/ia/adaptador-ollama.test.ts', 'ollama-adapter'],
    ['packages/core/src/repositorio-em-memoria.ts', 'in-memory-repositorio'],
    ['apps/api/src/x-em-memoria.ts', 'in-memory-x'],
    ['e2e/support/adaptador-x.ts', 'x-adapter'],
    ['apps/api/test/material-de-teste.ts', 'material.fixture'],
    ['apps/api/test/material-de-teste.int.test.ts', 'material.fixture'],
    ['packages/core/src/sessao-de-teste.ts', 'sessao.fixture'],
  ])('o arquivo %s é recusado, e a mensagem dá %s', async (caminho, sugestao) => {
    expect(await lintar(eslintDasGuardas, SEM_MARCA, caminho, regras)).toEqual(DA_GUARDA)
    expect((await mensagensDe(lerFixture(SEM_MARCA), caminho))[0]).toContain(`\`${sugestao}\``)
  })

  it.each([
    'apps/api/src/adaptador-x/y.ts',
    'apps/web/src/guarda-x/y.ts',
    'apps/api/src/x-em-memoria/y.ts',
    'apps/api/test/material-de-teste/y.ts',
    'packages/core/src/adaptador-x/y.ts',
    'packages/core/src/fila/y.ts',
    'packages/core/src/limite/y.ts',
    'packages/shared/src/limite/y.ts',
  ])('a pasta de %s é recusada', async (caminho) => {
    expect(await lintar(eslintDasGuardas, SEM_MARCA, caminho, regras)).toEqual(DA_GUARDA)
  })

  it('a pasta recusada e o arquivo recusado no mesmo caminho dão duas acusações; a mensagem da pasta dá rate-limit e queue', async () => {
    expect(await lintar(eslintDasGuardas, SEM_MARCA, 'apps/api/src/adaptador-x/guarda-y.ts', regras)).toEqual([...DA_GUARDA, ...DA_GUARDA])
    expect((await mensagensDe(lerFixture(SEM_MARCA), 'packages/core/src/limite/y.ts'))[0]).toContain('`rate-limit/`')
    expect((await mensagensDe(lerFixture(SEM_MARCA), 'packages/core/src/fila/y.ts'))[0]).toContain('`queue/`')
  })

  it.each([
    'apps/api/src/fila/y.ts',
    'apps/api/src/limite/y.ts',
    'apps/worker/src/fila/y.ts',
    'e2e/limite/y.ts',
    'packages/core/src/filas/y.ts',
    'packages/core/src/fila-de-jobs/y.ts',
    'packages/core/src/adaptador/y.ts',
    'packages/core/src/ia/ollama-adapter.ts',
    'packages/core/src/x-em-memoria-y.ts',
    'apps/api/test/material-de-testes.ts',
    'apps/api/test/material.fixture.ts',
    'apps/api/test/de-teste.ts',
    'apps/api/src/turma/turma.guard.ts',
    'apps/api/src/guardas/y.ts',
  ])('o caminho %s passa: fila/ e limite/ são domínio nos apps, e o resto não é segmento da lista', async (caminho) => {
    expect(await lintar(eslintDasGuardas, SEM_MARCA, caminho, regras)).toEqual([])
  })

  it('a exceção nominal `esquemaDeCor` passa em e2e/aparencia.spec.ts e reprova em qualquer outro arquivo', async () => {
    const fixture = 'nome-de-cor.ts'
    expect(await lintar(eslintDasGuardas, fixture, 'e2e/aparencia.spec.ts', regras)).toEqual([])
    for (const caminho of ['e2e/outro.spec.ts', 'apps/web/src/x.ts', 'e2e/support/aparencia.spec.ts']) {
      expect(await lintar(eslintDasGuardas, fixture, caminho, regras), caminho).toEqual(marcasDeViolacao(fixture))
    }
  })

  it('a exceção nominal `CHAVE_CHEIO_NAS_CLASSES` passa em apps/web/src/__fixtures__/danger-solid.ts e reprova em qualquer outro arquivo', async () => {
    const texto = 'const CHAVE_CHEIO_NAS_CLASSES = /x/\nvoid CHAVE_CHEIO_NAS_CLASSES\n'
    expect(await mensagensDe(texto, 'apps/web/src/__fixtures__/danger-solid.ts')).toEqual([])
    for (const caminho of ['apps/web/src/__fixtures__/outro.ts', 'apps/web/src/danger-solid.ts']) expect(await mensagensDe(texto, caminho), caminho).toHaveLength(1)
    expect((await mensagensDe(texto, 'apps/web/src/x.ts'))[0]).toContain('`CHEIO_NAS_CLASSES_QUERY_KEY`')
  })

  it('a exceção nominal tem alvo: o arquivo existe e cita o nome', () => {
    const disco = { existe: (arquivo: string) => existsSync(join(raizRepositorio, arquivo)), ler: (arquivo: string) => readFileSync(join(raizRepositorio, arquivo), 'utf8') }
    expect(EXCECOES_NOMINAIS.length).toBeGreaterThan(0)
    expect(excecoesSemAlvo(EXCECOES_NOMINAIS, disco)).toEqual([])
    for (const excecao of EXCECOES_NOMINAIS) expect(excecao.motivo.length, excecao.nome).toBeGreaterThan(20)
  })

  it('a guarda reprova quando o alvo da exceção não existe, ou existe e não cita mais o nome', () => {
    const disco = { existe: (arquivo: string) => existsSync(join(raizRepositorio, arquivo)), ler: (arquivo: string) => readFileSync(join(raizRepositorio, arquivo), 'utf8') }
    const sumiu = { arquivo: 'e2e/arquivo-que-nao-existe.spec.ts', nome: 'esquemaDeCor', motivo: 'x' }
    const semNome = { arquivo: 'e2e/aparencia.spec.ts', nome: 'esquemaQueNaoEstaLa', motivo: 'x' }
    expect(excecoesSemAlvo([sumiu, semNome, ...EXCECOES_NOMINAIS], disco)).toEqual([sumiu, semNome])
  })

  it('o nome da exceção é escapado: `esquema.DeCor` não casa `esquemaXDeCor` no arquivo', () => {
    const disco = { existe: () => true, ler: () => 'const esquemaXDeCor = 1\n' }
    const comPonto = { arquivo: 'e2e/x.spec.ts', nome: 'esquema.DeCor', motivo: 'x' }
    expect(excecoesSemAlvo([comPonto], disco)).toEqual([comPonto])
  })

  it('quem contorna é acusado: `export default class`, `abstract class` e `export abstract class` reprovam', async () => {
    for (const texto of ['export default class AdaptadorX {}\n', 'abstract class AdaptadorX {}\n', 'export abstract class AdaptadorX {}\n', 'declare class AdaptadorX {}\n', 'export default function lerConfiguracao() {}\n']) {
      expect(await mensagensDe(texto, 'apps/api/src/x.ts'), texto).toHaveLength(1)
    }
  })

  it('o eslint-disable não fura: o ESLint comum aceita o comentário e reprova a diretiva, e a passada sem comentários reprova a classe', async () => {
    const fixture = 'nome-desligado.ts'
    const diretivas = new Set([REGRA_DAS_DIRETIVAS, REGRA])
    expect(await lintar(eslint, fixture, 'apps/api/src/x.ts', diretivas)).toEqual(marcasDeViolacao(fixture))
    expect(await lintar(eslintDasGuardas, fixture, 'apps/api/src/x.ts', regras)).toEqual(['3 guardas/nome-de-mercado'])
  })

  it.each(['tools/x.ts', 'tools/guardas/x.mjs', 'tools/renomear/x.ts', 'infra/scripts/x.ts'])('tools/ e infra/ ficam fora: a fixture que reprova em apps passa em %s', async (caminho) => {
    expect(await lintar(eslintDasGuardas, RECUSADO, caminho, regras)).toEqual([])
    expect(await lintar(eslintDasGuardas, SEM_MARCA, caminho.replace(/x\.(ts|mjs)$/, 'adaptador-x.ts'), regras)).toEqual([])
  })

  it('a árvore depois da 11.0 passa sem nenhum erro (RF8): nenhuma declaração de topo, arquivo ou pasta de apps, packages e e2e tem nome técnico em português', async () => {
    const eslintDoRepositorio = criarEslintDasGuardas()
    const resultados = await eslintDoRepositorio.lintFiles(ESCOPO_DO_NOME)
    expect(resultados.length).toBeGreaterThan(500)
    const violacoes = resultados.flatMap((resultado) => resultado.messages.filter((mensagem) => mensagem.ruleId === REGRA).map((mensagem) => `${resultado.filePath}:${mensagem.line} ${mensagem.message}`))
    expect(violacoes).toEqual([])
  }, 240_000)
})

describe('o fetch só no cliente da API (no-restricted-globals e no-restricted-syntax, 52.0; RF11)', { timeout: 120_000 }, () => {
  const PASTA = 'fetch-fora-do-cliente'
  const REGRAS = new Set(['no-restricted-globals', 'no-restricted-syntax'])
  const NA_WEB = 'apps/web/src/areas/professor/x.ts'
  /** Uma fixture por forma de chamar o `fetch` sem passar pelo cliente; cada uma reprova exatamente as linhas que marca. */
  const FORMAS = [
    ['o `fetch` solto, do escopo global', 'fetch-solto.ts'],
    ['`globalThis.fetch`, `window.fetch`, `self.fetch`, `window[\'fetch\']`, `window?.fetch` e o alias da janela', 'fetch-do-global.ts'],
    ['a desestruturação: `const { fetch } = window`, a do `globalThis`, a de chave calculada e a atribuição', 'fetch-desestruturado.ts'],
    ['a reexportação e a importação com o nome `fetch`', 'fetch-reexportado.ts'],
    ['o `import()` de um módulo que chama `fetch`, e o uso do `fetch` que ele devolve', 'fetch-por-import-dinamico.ts'],
    ['o módulo que o `import()` carrega, onde o `fetch` é chamado', 'modulo-que-chama-fetch.ts'],
  ] as const

  it.each(FORMAS)('reprova %s', async (_forma, arquivo) => {
    const fixture = `${PASTA}/${arquivo}`
    expect(await lintar(eslint, fixture, NA_WEB, REGRAS)).toEqual(marcasDeViolacao(fixture))
  })

  it('o que a web usa no lugar do `fetch`, e os nomes que só se parecem com ele, passa', async () => {
    expect(marcas(lerFixture(`${PASTA}/fetch-que-passa.ts`))).toEqual([])
    expect(await lintar(eslint, `${PASTA}/fetch-que-passa.ts`, NA_WEB, REGRAS)).toEqual([])
  })

  it('a desestruturação esconde o `fetch` do `no-restricted-globals`: só o seletor a acusa, e a chamada da variável local passa', async () => {
    const fixture = `${PASTA}/fetch-desestruturado.ts`
    const globais = await lintar(eslint, fixture, NA_WEB, new Set(['no-restricted-globals']))
    expect(globais).toEqual([])
    expect(await lintar(eslint, fixture, NA_WEB, new Set(['no-restricted-syntax']))).toEqual(marcasDeViolacao(fixture))
  })

  it('a exceção é o cliente, e só ele: no `api/client.ts` o `fetch` passa; renomeado, a exceção não acoberta o arquivo novo, e a guarda acusa', async () => {
    const fixture = `${PASTA}/fetch-solto.ts`
    expect(ARQUIVO_DO_CLIENTE).toBe('apps/web/src/api/client.ts')
    expect(await lintar(eslint, fixture, ARQUIVO_DO_CLIENTE, REGRAS)).toEqual([])
    for (const caminho of ['apps/web/src/api/cliente-da-api.ts', 'apps/web/src/api/client/index.ts', 'apps/web/src/api/client.tsx', 'apps/web/src/api/sessao.ts'])
      expect(await lintar(eslint, fixture, caminho, REGRAS), caminho).toEqual(marcasDeViolacao(fixture))
  })

  it('o alvo da exceção existe e ainda chama o `fetch`: arquivo que sumiu ou que deixou de citá-lo reprova', () => {
    const texto = existsSync(join(raizRepositorio, ARQUIVO_DO_CLIENTE)) ? readFileSync(join(raizRepositorio, ARQUIVO_DO_CLIENTE), 'utf8') : undefined
    expect(texto, `${ARQUIVO_DO_CLIENTE} não existe mais: a exceção do fetch ficou sem alvo`).toBeDefined()
    expect(texto, `${ARQUIVO_DO_CLIENTE} não chama mais o fetch: a exceção ficou sem alvo`).toMatch(/\bfetch\(/)
  })

  it('o teste e o __fixtures__ da web trocam o `fetch` à vontade, e fora de apps/web/src a guarda não vale', async () => {
    const fixture = `${PASTA}/fetch-do-global.ts`
    const solto = `${PASTA}/fetch-solto.ts`
    expect(await lintar(eslint, solto, 'apps/web/src/api/x.test.ts', REGRAS)).toEqual([])
    expect(await lintar(eslint, fixture, 'apps/web/src/areas/x.test.tsx', REGRAS)).toEqual([])
    expect(await lintar(eslint, solto, 'apps/web/src/__fixtures__/x.ts', REGRAS)).toEqual([])
    expect(await lintar(eslint, fixture, 'apps/web/src/__fixtures__/x.ts', REGRAS)).toEqual([])
    expect(await lintar(eslint, solto, 'apps/web/src/operacao/__fixtures__/x.tsx', REGRAS)).toEqual([])
    for (const caminho of ['packages/shared/src/x.ts', 'e2e/support/x.ts', 'apps/web/vite.config.ts']) expect(await lintar(eslint, solto, caminho, REGRAS), caminho).toEqual([])
  })

  it('o kit visual também é barrado: o bloco do kit repete os seletores, porque o `no-restricted-syntax` dele sobrescreve o do `fetch`', async () => {
    const fixture = `${PASTA}/fetch-do-global.ts`
    expect(await lintar(eslint, fixture, 'apps/web/src/components/ui/x.tsx', REGRAS)).toEqual(marcasDeViolacao(fixture))
  })

  it('fica entre as que a passada sem comentários roda, e o `eslint-disable` não a fura: o ESLint comum aceita o comentário, e a passada das guardas reprova do mesmo jeito', async () => {
    expect(REGRAS_DO_FETCH).toEqual(['no-restricted-globals'])
    expect(REGRAS_DAS_GUARDAS).toContain('no-restricted-globals')
    expect(REGRAS_DE_ENTRADA).toContain('no-restricted-syntax')
    expect(ESCOPO_DO_FETCH).toEqual(['apps/web/src/**/*.{ts,tsx}'])
    const caminho = join(raizRepositorio, NA_WEB)
    const texto = ['// eslint-disable-next-line no-restricted-globals', "export const a = () => fetch('/v1/eu')", '// eslint-disable-next-line no-restricted-syntax', "export const b = () => window.fetch('/v1/eu')"].join('\n')
    const doFetch = (resultado: ESLint.LintResult | undefined) => (resultado?.messages ?? []).filter((mensagem) => REGRAS.has(mensagem.ruleId ?? '')).map((mensagem) => `${mensagem.line} ${mensagem.ruleId}`).sort()
    const [comum] = await eslint.lintText(texto, { filePath: caminho })
    expect(doFetch(comum)).toEqual([])
    const [dasGuardas] = await eslintDasGuardas.lintText(texto, { filePath: caminho })
    expect(doFetch(dasGuardas)).toEqual(['2 no-restricted-globals', '4 no-restricted-syntax'])
  })

  it('o repositório de hoje não tem violação: nenhum arquivo de apps/web/src chama o `fetch` fora do cliente, nem pelas formas que o contornam', async () => {
    const resultados = await eslintDasGuardas.lintFiles(['apps/web/src'])
    const achadas = resultados.flatMap((resultado) =>
      resultado.messages.filter((mensagem) => REGRAS.has(mensagem.ruleId ?? '')).map((mensagem) => `${resultado.filePath.replace(`${raizRepositorio}`, '')}:${mensagem.line} ${mensagem.ruleId}`),
    )
    expect(achadas).toEqual([])
  })
})

describe('guarda desligada por comentário', { timeout: 60_000 }, () => {
  it.each(['desabilitar-na-linha.ts', 'desabilitar-tudo.ts'])(
    'o ESLint reprova a diretiva que desliga uma guarda: %s',
    async (fixture) => {
      expect(await lintar(eslint, fixture, 'apps/api/src/system/x.ts')).toEqual(marcasDeViolacao(fixture))
    },
  )

  it.each([
    ['desabilitar-na-linha.ts', ['7 guardas/log-sem-dado-pessoal', '8 guardas/log-sem-dado-pessoal', '10 @typescript-eslint/no-restricted-imports']],
    ['desabilitar-tudo.ts', ['6 guardas/log-sem-dado-pessoal']],
    ['desabilitar-a-propria-vigia.ts', ['7 guardas/log-sem-dado-pessoal']],
    ['configurar-por-comentario.ts', ['7 guardas/log-sem-dado-pessoal']],
  ])('a passada sem comentários do npm run lint ainda pega a violação: %s', async (fixture, esperadas) => {
    expect(await lintar(eslintDasGuardas, fixture, 'apps/api/src/system/x.ts')).toEqual([...esperadas].sort())
  })

  it.each([
    ['desabilitar-a-propria-vigia.ts', 1],
    ['configurar-por-comentario.ts', 1],
    ['log-permitido.ts', 0],
  ])('o script da passada sem comentários sai com código de falha quando há violação: %s', (fixture, codigoEsperado) => {
    const resultado = spawnSync(process.execPath, ['tools/guardas/lint.ts', '--texto', 'apps/api/src/system/x.ts'], {
      cwd: raizRepositorio,
      input: lerFixture(fixture),
      encoding: 'utf8',
    })
    expect(resultado.status, resultado.stdout + resultado.stderr).toBe(codigoEsperado)
    if (codigoEsperado === 1) expect(resultado.stdout).toContain('guardas/log-sem-dado-pessoal')
  })

  it('o relatório da passada só conta violação de guarda, não aviso de diretiva ignorada nem outra regra', () => {
    const mensagem = (ruleId: string | null): Linter.LintMessage => ({ ruleId, message: 'x', line: 1, column: 1, severity: 2 })
    const resultado = {
      filePath: 'x.ts',
      messages: [mensagem(null), mensagem('no-console'), mensagem('guardas/log-sem-dado-pessoal')],
      suppressedMessages: [],
      errorCount: 3,
      fatalErrorCount: 0,
      warningCount: 0,
      fixableErrorCount: 0,
      fixableWarningCount: 0,
      usedDeprecatedRules: [],
    } satisfies ESLint.LintResult
    const limpo = { ...resultado, messages: [mensagem('no-console')] }
    const violacoes = violacoesDasGuardas([resultado, limpo])
    expect(violacoes).toHaveLength(1)
    expect(violacoes[0]?.messages.map((item) => item.ruleId)).toEqual(['guardas/log-sem-dado-pessoal'])
  })

  it('npm run lint roda a passada sem comentários depois do ESLint, e falha se qualquer uma falhar', () => {
    const { scripts } = JSON.parse(readFileSync(join(raizRepositorio, 'package.json'), 'utf8')) as { scripts: Record<string, string> }
    // A guarda de camadas vem depois das duas (X5, 12.0): o comando inteiro é fixado em `camadas.test.ts › guarda:camadas é o comando…`.
    expect(scripts['lint']).toMatch(/^eslint \. --max-warnings=0 && node tools\/guardas\/lint\.ts( && .+)?$/)
  })
})

describe('tamanho com catraca (RF11, R37)', { timeout: 60_000 }, () => {
  const regras = new Set<string>(REGRAS_DE_TAMANHO)
  const PRODUCAO = 'apps/api/src/x/x.service.ts'
  const EM_PRODUCAO = [PRODUCAO, 'apps/web/src/x.tsx', 'apps/worker/src/x.ts', 'packages/core/src/x.ts', 'infra/scripts/x.ts', 'tools/x.ts']
  const EM_TESTE = ['apps/api/src/x.test.ts', 'apps/api/src/x.int.test.ts', 'apps/web/src/x.test.tsx', 'apps/api/test/x.ts', 'e2e/x.spec.ts', 'e2e/support/x.ts']
  const FIXTURES = ['tamanho/complexidade.ts', 'tamanho/linhas.ts', 'tamanho/aninhamento.ts']
  const umaPorLinha = (quantidade: number): string => Array.from({ length: quantidade }, (_, i) => `export const v${i} = ${i}`).join('\n')
  const dasRegras = (resultado: ESLint.LintResult | undefined, regra: string): string[] =>
    (resultado?.messages ?? []).filter((mensagem) => mensagem.ruleId === regra).map((mensagem) => `${mensagem.line} ${regra}`).sort()
  const configuracaoDe = async (caminho: string) =>
    (await eslint.calculateConfigForFile(join(raizRepositorio, caminho))) as { rules: Record<string, [number, ...unknown[]] | undefined> }

  it.each(FIXTURES.flatMap((fixture) => EM_PRODUCAO.map((caminho) => [fixture, caminho] as const)))(
    'na produção, a fronteira reprova só o que passa do limite: complexidade 11, 81 linhas de código (brancos e comentários não contam) e aninhamento 5: %s em %s',
    async (fixture, caminho) => {
      expect(await lintar(eslint, fixture, caminho, regras)).toEqual(marcasDeViolacao(fixture))
    },
  )

  it.each(['tools/x.js', 'tools/guardas/x.mjs', 'infra/x.cjs', 'tools/x.mts', 'tools/x.cts', 'apps/web/src/x.jsx'])('o limite de complexidade vale também no JavaScript: %s', async (caminho) => {
    const ifs = (quantidade: number) => Array.from({ length: quantidade }, (_, i) => `  if (n === ${i}) r += 1`).join('\n')
    const funcao = (quantidade: number) => `function f(n) {\n  let r = 0\n${ifs(quantidade)}\n  return r\n}\n`
    const complexidade = async (texto: string) => dasRegras((await eslint.lintText(texto, { filePath: join(raizRepositorio, caminho) }))[0], 'complexity')
    expect(await complexidade(funcao(9))).toEqual([])
    expect(await complexidade(funcao(10))).toEqual(['1 complexity'])
  })

  it.each(EM_TESTE)('em teste (%s) o limite de linhas da função não vale (R39): a função de 81 linhas passa', async (caminho) => {
    expect(marcasDeViolacao('tamanho/linhas.ts')).toHaveLength(1)
    expect(await lintar(eslint, 'tamanho/linhas.ts', caminho, regras)).toEqual([])
  })

  it.each(['tamanho/complexidade.ts', 'tamanho/aninhamento.ts'])('em teste a complexidade e o aninhamento valem como na produção: %s', async (fixture) => {
    for (const caminho of EM_TESTE) expect(await lintar(eslint, fixture, caminho, regras), caminho).toEqual(marcasDeViolacao(fixture))
  })

  it('o e2e tem o teto de 800 linhas por spec: 800 passa e 801 reprova, e só o spec do e2e tem o teto', async () => {
    const maxLines = async (texto: string, caminho: string) => dasRegras((await eslint.lintText(texto, { filePath: join(raizRepositorio, caminho) }))[0], 'max-lines')
    expect(await maxLines(umaPorLinha(800), 'e2e/x.spec.ts')).toEqual([])
    expect(await maxLines(umaPorLinha(801), 'e2e/x.spec.ts')).toEqual(['801 max-lines'])
    for (const caminho of ['e2e/support/x.ts', 'apps/api/src/x.ts', 'apps/api/src/x.test.ts']) expect(await maxLines(umaPorLinha(801), caminho), caminho).toEqual([])
  })

  /** O nível de cada regra por caminho: 2 é `error`, 0 é desligada. */
  const NIVEIS: [string, string, number][] = [
    ...['apps/api/src/main.ts', 'apps/web/src/pages/Casca.tsx', 'tools/ci/verificar.ts'].flatMap((caminho): [string, string, number][] => [
      [caminho, 'complexity', 2],
      [caminho, 'max-depth', 2],
      [caminho, 'max-lines-per-function', 2],
      [caminho, 'max-lines', 0],
    ]),
    ...['apps/api/src/x.test.ts', 'e2e/entrar.spec.ts'].flatMap((caminho): [string, string, number][] => [
      [caminho, 'complexity', 2],
      [caminho, 'max-depth', 2],
      [caminho, 'max-lines-per-function', 0],
    ]),
    ['e2e/entrar.spec.ts', 'max-lines', 2],
    ['apps/api/src/x.test.ts', 'max-lines', 0],
  ]

  it.each(NIVEIS)('o nível em %s de %s é %s (2 é error, 0 desligada): as quatro estão em error onde valem', async (caminho, regra, nivel) => {
    expect((await configuracaoDe(caminho)).rules[regra]?.[0] ?? 0).toBe(nivel)
  })

  it.each([
    ['complexity', 'tamanho/complexidade.ts'],
    ['max-lines-per-function', 'tamanho/linhas.ts'],
    ['max-depth', 'tamanho/aninhamento.ts'],
  ])('o eslint-disable-next-line de %s só esconde a violação do ESLint comum, e a passada sem comentários a reprova', async (regra, fixture) => {
    const caminho = join(raizRepositorio, PRODUCAO)
    const linhas = lerFixture(fixture).split('\n')
    const marcada = linhas.findIndex((linha) => linha.includes(`reprova: ${regra}`))
    expect(marcada, `a fixture ${fixture} perdeu a marca de ${regra}`).toBeGreaterThan(0)
    const texto = [...linhas.slice(0, marcada), `// eslint-disable-next-line ${regra}`, ...linhas.slice(marcada)].join('\n')
    const todas = marcas(texto)
    expect(todas).toHaveLength(1)
    expect(dasRegras((await eslint.lintText(texto, { filePath: caminho }))[0], regra)).toEqual([])
    expect(dasRegras((await eslintDasGuardas.lintText(texto, { filePath: caminho }))[0], regra)).toEqual(todas)
  })

  it('o eslint-disable do arquivo inteiro não esconde o teto de linhas do spec do e2e na passada sem comentários', async () => {
    const caminho = join(raizRepositorio, 'e2e/x.spec.ts')
    const texto = `/* eslint-disable max-lines */\n${umaPorLinha(801)}`
    expect(dasRegras((await eslint.lintText(texto, { filePath: caminho }))[0], 'max-lines')).toEqual([])
    expect(dasRegras((await eslintDasGuardas.lintText(texto, { filePath: caminho }))[0], 'max-lines')).toEqual(['801 max-lines'])
  })

  it.each([
    ['complexity', 'tamanho/complexidade.ts', '["error", 99]'],
    ['max-lines-per-function', 'tamanho/linhas.ts', '["error", 999]'],
    ['max-depth', 'tamanho/aninhamento.ts', '["error", 9]'],
  ])('/* eslint %s: %s */ afrouxa o ESLint comum, e a passada sem comentários mantém o limite', async (regra, fixture, configuracao) => {
    const caminho = join(raizRepositorio, PRODUCAO)
    const texto = [`/* eslint ${regra}: ${configuracao} */`, lerFixture(fixture)].join('\n')
    expect(dasRegras((await eslint.lintText(texto, { filePath: caminho }))[0], regra)).toEqual([])
    expect(dasRegras((await eslintDasGuardas.lintText(texto, { filePath: caminho }))[0], regra)).toEqual(marcas(texto))
  })

  /** A primeira regra suprimida do primeiro arquivo da linha de base: um caso real, que acompanha o corte. */
  function primeiraSupressao(): { arquivo: string; regra: string } {
    const base = JSON.parse(readFileSync(join(raizRepositorio, 'eslint-suppressions.json'), 'utf8')) as Supressoes
    const [arquivo, regrasDoArquivo] = Object.entries(base)[0] ?? ['', {}]
    const regra = Object.keys(regrasDoArquivo)[0] ?? ''
    expect(arquivo !== '' && regra !== '', 'a linha de base esvaziou: o corte acabou, e esta conferência e a catraca saem junto').toBe(true)
    return { arquivo, regra }
  }

  it('a função da linha de base passa na passada sem comentários, que aplica as supressões; sem elas, a mesma passada a reprova', async () => {
    const { arquivo, regra } = primeiraSupressao()
    const caminho = join(raizRepositorio, arquivo)
    const semSupressoes = new ESLint({ cwd: raizRepositorio, overrideConfigFile: join(raizRepositorio, 'eslint.config.mjs'), allowInlineConfig: false, ruleFilter: ({ ruleId }) => ruleId === regra })
    expect(dasRegras((await semSupressoes.lintFiles([caminho]))[0], regra).length, 'o arquivo da linha de base deixou de violar a regra: rode eslint . --prune-suppressions').toBeGreaterThan(0)
    expect(dasRegras((await eslintDasGuardas.lintFiles([caminho]))[0], regra)).toEqual([])
  })
})

describe('configuração das guardas', { timeout: 60_000 }, () => {
  it('as únicas exceções são o SDK nos adaptadores, a tabela no repository, no teste e no db/ do núcleo, a própria guarda de tabela, o erro tipado em teste, em __fixtures__ e no main.tsx da web, o verbo de mercado em teste e em __fixtures__, o `fetch` no cliente da API, no teste e em __fixtures__, o teste do redact e a mensagem repassada pelo LoggerDoNest', () => {
    expect(EXCECOES_DAS_GUARDAS).toEqual([
      { files: ['packages/core/src/ia/*-adapter.ts'], regras: REGRAS_DE_SDK_DE_IA },
      { files: ['**/*.repository.ts'], regras: REGRAS_DE_TENANT },
      { files: ARQUIVOS_DE_TESTE, regras: REGRAS_DE_TENANT },
      { files: ['packages/core/src/db/**'], regras: REGRAS_DE_TENANT },
      { files: ['tools/guardas/regras-tenant.mjs'], regras: REGRAS_DE_TENANT },
      { files: [...ARQUIVOS_DE_TESTE, '**/__fixtures__/**'], regras: REGRAS_DE_ERRO },
      { files: [...ARQUIVOS_DE_TESTE, '**/__fixtures__/**'], regras: REGRAS_DE_METODO },
      { files: ['apps/web/src/main.tsx'], regras: REGRAS_DE_ERRO },
      { files: [ARQUIVO_DO_CLIENTE, ...ARQUIVOS_DE_TESTE, '**/__fixtures__/**'], regras: REGRAS_DO_FETCH },
      { files: ['packages/core/src/log/logger.test.ts'], regras: REGRAS_DE_LOG },
      { files: ['packages/core/src/log/nest-logger.ts'], regras: ['guardas/log-sem-conteudo-montado'] },
    ])
  })

  it('a guarda de tabela fica entre as de todo arquivo e entre as que a passada sem comentários roda', () => {
    expect(REGRAS_DE_TENANT).toEqual(['guardas/tabela-so-no-repository'])
    for (const regra of REGRAS_DE_TENANT) {
      expect(REGRAS_EM_TODO_ARQUIVO, regra).toContain(regra)
      expect(REGRAS_DAS_GUARDAS, regra).toContain(regra)
    }
  })

  it('a guarda de erro tipado fica entre as que a passada sem comentários roda, e está em erro na produção e desligada em teste, em __fixtures__ e no main.tsx', async () => {
    expect(REGRAS_DE_ERRO).toEqual(['guardas/erro-tipado'])
    expect(REGRAS_DAS_GUARDAS).toContain('guardas/erro-tipado')
    const nivelEm = async (caminho: string) =>
      ((await eslint.calculateConfigForFile(join(raizRepositorio, caminho))) as { rules: Record<string, [number, ...unknown[]]> }).rules['guardas/erro-tipado']?.[0] ?? 0
    expect(await nivelEm('apps/api/src/x/x.service.ts')).toBe(2)
    expect(await nivelEm('packages/core/src/x/x.ts')).toBe(2)
    expect(await nivelEm('apps/web/src/routes.tsx')).toBe(2)
    expect(await nivelEm('apps/api/src/x/x.test.ts')).toBe(0)
    expect(await nivelEm('apps/web/src/__fixtures__/render-screen.tsx')).toBe(0)
    expect(await nivelEm('apps/web/src/main.tsx')).toBe(0)
  })

  it('não existe eslint.config fora da raiz: numa subpasta ele substituiria a configuração e as guardas', () => {
    const configuracoes = arquivosDoRepositorio().filter((arquivo) => /(?:^|\/)eslint\.config\.[cm]?[jt]s$/.test(arquivo))
    expect(configuracoes).toEqual(['eslint.config.mjs'])
  })

  // O protótipo de interface do Gabriel: só front-end, dado sintético, projeto e lint próprios
  // (mockups/README.md). Fica fora do lint da raiz porque quebra regra de propósito para ver como
  // fica; o que impede isso de virar buraco são os dois testes abaixo, que o prendem na pasta.
  const PROTOTIPO = 'mockups/'
  const ehCodigo = (arquivo: string) => /\.(?:[cm]?[jt]s|[jt]sx)$/.test(arquivo)

  it('nenhum código versionado fica fora do lint, exceto as fixtures de violação e o protótipo de mockups/', async () => {
    const codigo = arquivosDoRepositorio().filter(
      (arquivo) => ehCodigo(arquivo) && !arquivo.startsWith('tools/guardas/__fixtures__/') && !arquivo.startsWith(PROTOTIPO),
    )
    expect(codigo.length).toBeGreaterThan(20)
    const ignorados: string[] = []
    for (const arquivo of codigo) {
      if (await eslint.isPathIgnored(join(raizRepositorio, arquivo))) ignorados.push(arquivo)
    }
    expect(ignorados).toEqual([])
  })

  // O motivo está no ignore, em `eslint.config.mjs`. Aqui fica o sintoma: em 30/11/2026 um script temporário em
  // `.processo/ordens/` derrubou duas vezes o portão da linha 3.
  it('o lint ignora .processo/, e o que está ao lado dele continua varrido', async () => {
    const ignorado = async (caminho: string) => eslint.isPathIgnored(join(raizRepositorio, caminho))
    expect(await ignorado('.processo/ordens/conferir-rodada.ts')).toBe(true)
    expect(await ignorado('.processo/vitrine/foto.mjs')).toBe(true)
    for (const vizinho of ['tools/processo/hook-revisoes.ts', 'tools/processo.ts', 'apps/api/src/main.ts', 'tasks/processo/script.ts', 'processo/ordens/conferir-rodada.ts']) {
      expect(await ignorado(vizinho), vizinho).toBe(false)
    }
  })

  it('o protótipo de mockups/ não é workspace do monorepo', () => {
    const { workspaces } = JSON.parse(readFileSync(join(raizRepositorio, 'package.json'), 'utf8')) as { workspaces: string[] }
    expect(workspaces.length).toBeGreaterThan(0)
    expect(workspaces.filter((glob) => matchesGlob('mockups', glob))).toEqual([])
  })

  // Pela palavra, e não por um padrão de import: alias do Vite, `paths` do tsconfig, `import.meta.glob`,
  // `new URL(...)` e template literal chegam ao protótipo sem escrever `from '.../mockups/'`. Documento
  // (`.md`) pode citar a pasta; os arquivos abaixo são os que declaram a exceção. O `.dockerignore` a deixa fora do
  // contexto de build das imagens, e o teste dele (`dockerfile.test.ts`) confere que ela está lá.
  const CITAM_O_PROTOTIPO = ['eslint.config.mjs', 'vitest.config.ts', 'tools/guardas/guardas.test.ts', '.dockerignore', 'tools/ci/dockerfile.test.ts', 'tools/renomear/ast.ts']

  it('nada fora de mockups/ aponta para o protótipo: o que não passa pelo lint não entra no produto', () => {
    const citam = arquivosDoRepositorio()
      .filter((arquivo) => !arquivo.startsWith(PROTOTIPO) && !arquivo.endsWith('.md') && !CITAM_O_PROTOTIPO.includes(arquivo))
      .filter((arquivo) => readFileSync(join(raizRepositorio, arquivo), 'utf8').includes('mockups'))
    expect(citam).toEqual([])
  })

  it('não existe symlink versionado: por um deles o protótipo entraria sem aparecer no caminho', () => {
    const resultado = spawnSync('git', ['ls-files', '--stage'], { cwd: raizRepositorio, encoding: 'utf8' })
    expect(resultado.status).toBe(0)
    const links = resultado.stdout.split('\n').filter((linha) => linha.startsWith('120000 '))
    expect(links).toEqual([])
  })

  it.each([
    'apps/api/src/main.ts',
    'apps/api/src/system/health.controller.ts',
    'apps/web/src/pages/Casca.tsx',
    'packages/core/src/log/logger.ts',
    'packages/shared/src/index.ts',
    'tools/ci/verificar.ts',
    'eslint.config.mjs',
  ])('todas as guardas e a vigia de diretiva ficam ligadas como erro em %s', async (caminho) => {
    const configuracao = (await eslint.calculateConfigForFile(join(raizRepositorio, caminho))) as {
      rules: Record<string, [number, ...unknown[]]>
    }
    for (const regra of [...REGRAS_EM_TODO_ARQUIVO, REGRA_DAS_DIRETIVAS]) {
      expect(configuracao.rules[regra]?.[0], `${regra} em ${caminho}`).toBe(2)
    }
  })
})
