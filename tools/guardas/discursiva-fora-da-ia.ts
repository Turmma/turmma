import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join, posix, relative, sep } from 'node:path'
import ts from 'typescript'

/**
 * Guarda "a IA não chega ao texto da discursiva" (discursiva-e-redacao, 10.0; Tech Spec §7b(a); D55; regra 70, item 2a): só quem a Tech Spec lista alcança `resposta_discursiva`,
 * `correcao_discursiva` e `apps/api/src/atividade/discursiva/`. Tutor, Assistente, governança, gateway de IA e os processadores de IA do worker ficam de fora, e um arquivo novo que
 * "só precisa ler a resposta" é o primeiro passo da pré-correção que a D55 proíbe.
 *
 * Lê a árvore do TypeScript, e não o texto. Acusa, num arquivo que não é dos permitidos: (1) o import, o `export … from`, o `import()` e o `require` de um módulo que cai em
 * `apps/api/src/atividade/discursiva/`; (2) o nome de uma das duas tabelas importado ou exportado, desestruturado ou lido como propriedade, também pelo barril `@educa/core`; (3) o nome
 * da tabela em SQL, dentro de um texto ou de um modelo de texto. O nome de **ação de auditoria** (`correcao_discursiva.reaberta`: o texto inteiro é `tabela.verbo`) não é SQL.
 *
 * **Os permitidos** são os da Tech Spec: a pasta da discursiva, o módulo que a liga, `correcao/`, `minha-atividade/` e `prova-no-papel/` da API, `packages/core/src/atividade/`, o titular, a retenção, o ciclo de vida, o schema,
 * a classificação de privacidade, o barril do core, o teste e o processador do worker que **não** importa a IA. A pasta da prova no papel é permitida **sem a IA**: a prova no papel é sem IA (D83), e o arquivo dela que a importa é acusado,
 * com ou sem a tabela. O processador de IA do worker é o que importa, de `@educa/core`, um nome
 * que o barril exporta de `./ia/` ou de `./conformidade/` (a política da D55, que saiu de `ia/`): ele não está entre os permitidos. A guarda falha quando o alvo some (a tabela renomeada, a pasta movida, o barril sem exportar a IA ou a política).
 *
 * **O limite declarado:** a tabela alcançada por um apelido (`const t = core['respostaDiscursiva' + '']`, ou um objeto que a recebe com outro nome) passa; quem a pega é a revisão.
 */

export const TABELAS = ['respostaDiscursiva', 'correcaoDiscursiva'] as const
const NOMES_NO_BANCO = ['resposta_discursiva', 'correcao_discursiva'] as const

export const PASTA_DA_DISCURSIVA = 'apps/api/src/atividade/discursiva/'
export const CAMINHO_DO_SCHEMA = 'packages/core/src/db/schema/discursiva.ts'
export const CAMINHO_DO_BARRIL = 'packages/core/src/index.ts'
export const PASTA_DOS_PROCESSADORES = 'apps/worker/src/processors/'
export const PASTA_DO_PAPEL = 'apps/api/src/atividade/prova-no-papel/'
/** A política da D55 (chat-e-ferramentas-professor, 8.0): saiu de `ia/` e continua sendo da IA para esta guarda, pela pasta e pelo que o barril exporta dela. */
export const PASTA_DA_CONFORMIDADE = 'packages/core/src/conformidade/'
/** De onde o barril do core exporta a IA e a política dela. */
const DE_ONDE_O_BARRIL_EXPORTA_A_IA = ['./ia/', './conformidade/'] as const

/** A Tech Spec §7b(a): quem alcança as tabelas. O que não está aqui, e não é teste, não as alcança. */
export const PERMITIDOS: readonly string[] = [
  PASTA_DA_DISCURSIVA,
  // O módulo que liga os controllers e os serviços da discursiva: só fiação, e é o único arquivo fora da pasta que a importa.
  'apps/api/src/atividade/atividade.module.ts',
  'apps/api/src/atividade/correcao/',
  'apps/api/src/atividade/minha-atividade/',
  // O lançamento das discursivas do papel usa o mesmo núcleo da correção (assistente-e-papel-na-discursiva, 7.0): o texto do aluno nem entra no sistema.
  PASTA_DO_PAPEL,
  'packages/core/src/atividade/',
  'packages/core/src/titular/',
  'packages/core/src/retencao/',
  'packages/core/src/ciclo-de-vida/',
  'packages/core/src/db/schema/',
  'packages/shared/src/privacidade/',
  CAMINHO_DO_BARRIL,
]

/** As pastas da IA e do que a alimenta: cada uma tem o seu caso na guarda. Não são necessárias para decidir (o que não é permitido já é recusado); dizem o que o relatório chama de proibido. */
export const PASTAS_DA_IA: readonly string[] = ['packages/core/src/ia/', PASTA_DA_CONFORMIDADE, 'apps/api/src/ia/', 'apps/api/src/tutor/', 'apps/api/src/assistente/', 'apps/api/src/governanca/']

export interface ArquivoLido {
  /** Caminho a partir da raiz, com `/`. */
  readonly caminho: string
  readonly texto: string
}

export interface Violacao {
  /** `caminho:linha`. */
  readonly onde: string
  readonly motivo: string
}

const arvoreDe = ({ caminho, texto }: ArquivoLido): ts.SourceFile => ts.createSourceFile(caminho, texto, ts.ScriptTarget.Latest, true, caminho.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS)

export const ehTeste = (caminho: string): boolean => /\.(?:test|spec)\.tsx?$/u.test(caminho) || caminho.split('/').some((parte) => parte === 'test' || parte === '__fixtures__')

/** Os nomes que o barril do core exporta dos módulos cujo caminho começa por um dos `prefixos`. */
function nomesDoBarrilDe(barril: string, prefixos: readonly string[]): Set<string> {
  const nomes = new Set<string>()
  const fonte = arvoreDe({ caminho: CAMINHO_DO_BARRIL, texto: barril })
  for (const no of fonte.statements) {
    if (!ts.isExportDeclaration(no) || no.moduleSpecifier === undefined || !ts.isStringLiteral(no.moduleSpecifier)) continue
    const de = no.moduleSpecifier.text
    if (!prefixos.some((prefixo) => de.startsWith(prefixo))) continue
    if (no.exportClause !== undefined && ts.isNamedExports(no.exportClause)) for (const elemento of no.exportClause.elements) nomes.add(elemento.name.text)
  }
  return nomes
}

/** O que o barril do core exporta de `./ia/` e de `./conformidade/`: o nome, como quem importa do `@educa/core` o escreve. */
export function nomesDaIaNoBarril(barril: string): Set<string> {
  return nomesDoBarrilDe(barril, DE_ONDE_O_BARRIL_EXPORTA_A_IA)
}

/** Casa o pacote exato do núcleo e recusa os subcaminhos dele. */
const DO_CORE = /^@educa\/core$/u

/** O `import` que traz a IA: um módulo de `/ia/` ou de `/conformidade/`, ou do `@educa/core` um nome que o barril exporta de `./ia/` ou de `./conformidade/`. */
function importacaoDaIa(fonte: ts.SourceFile, nomesDaIa: ReadonlySet<string>): ts.Statement | undefined {
  return fonte.statements.find((no) => {
    if (!ts.isImportDeclaration(no) || !ts.isStringLiteral(no.moduleSpecifier)) return false
    if (/(?:^|\/)(?:ia|conformidade)\//u.test(no.moduleSpecifier.text)) return true
    if (!DO_CORE.test(no.moduleSpecifier.text)) return false
    const ligacoes = no.importClause?.namedBindings
    return ligacoes !== undefined && ts.isNamedImports(ligacoes) && ligacoes.elements.some((elemento) => nomesDaIa.has((elemento.propertyName ?? elemento.name).text))
  })
}

/** O arquivo de `apps/worker/src/processors/` que importa a IA: é processador de IA, e não é permitido. */
function importaAIa(arquivo: ArquivoLido, nomesDaIa: ReadonlySet<string>): boolean {
  if (!arquivo.caminho.startsWith(PASTA_DOS_PROCESSADORES) || ehTeste(arquivo.caminho)) return false
  return importacaoDaIa(arvoreDe(arquivo), nomesDaIa) !== undefined
}

/** A exceção da pasta da prova no papel vale sem a IA (D83): o arquivo dela que a importa é acusado, na linha do `import`. */
function violacoesDaIaNoPapel(arquivo: ArquivoLido, nomesDaIa: ReadonlySet<string>): Violacao[] {
  if (!arquivo.caminho.startsWith(PASTA_DO_PAPEL) || ehTeste(arquivo.caminho)) return []
  const fonte = arvoreDe(arquivo)
  const importacao = importacaoDaIa(fonte, nomesDaIa)
  if (importacao === undefined) return []
  return [{ onde: `${arquivo.caminho}:${String(fonte.getLineAndCharacterOfPosition(importacao.getStart(fonte)).line + 1)}`, motivo: 'importa a IA na pasta da prova no papel' }]
}

/** Os processadores de IA do worker, pelo que importam do core: a lista que o teste confere (nenhum alcança as tabelas). */
export function processadoresDeIa(arquivos: readonly ArquivoLido[], nomesDaIa: ReadonlySet<string>): string[] {
  return arquivos.filter((arquivo) => importaAIa(arquivo, nomesDaIa)).map((arquivo) => arquivo.caminho)
}

function ehPermitido(arquivo: ArquivoLido, nomesDaIa: ReadonlySet<string>): boolean {
  if (ehTeste(arquivo.caminho)) return true
  if (PERMITIDOS.some((permitido) => (permitido.endsWith('/') ? arquivo.caminho.startsWith(permitido) : arquivo.caminho === permitido))) return true
  // O processador do worker (expurgo, eliminação, arquivo do titular) é retenção e ciclo de vida; o de IA, não.
  return arquivo.caminho.startsWith(PASTA_DOS_PROCESSADORES) && !importaAIa(arquivo, nomesDaIa)
}

/** `correcao_discursiva.reaberta`: o texto inteiro é `tabela.verbo`, o nome da ação de auditoria, e não SQL. */
const ACAO_DE_AUDITORIA = /^(?:resposta|correcao)_discursiva\.[a-z_]+$/u
const CITA_A_TABELA = new RegExp(`(?:${NOMES_NO_BANCO.join('|')})`, 'u')

const ehTabela = (nome: string | undefined): boolean => (TABELAS as readonly (string | undefined)[]).includes(nome)

/** O módulo do `specifier`, resolvido a partir do arquivo, cai na pasta da discursiva da API? Importar a pasta inteira (`…/atividade/discursiva`, sem a barra) também. */
function caiNaPastaDaDiscursiva(caminhoDoArquivo: string, especificador: string): boolean {
  const resolvido = especificador.startsWith('.') ? posix.normalize(posix.join(posix.dirname(caminhoDoArquivo), especificador)) : especificador
  return `${resolvido}/`.includes(PASTA_DA_DISCURSIVA) || resolvido.includes('atividade/discursiva/')
}

const textoDoLiteral = (no: ts.Node): string | undefined => {
  if (ts.isStringLiteral(no) || ts.isNoSubstitutionTemplateLiteral(no) || ts.isTemplateHead(no) || ts.isTemplateMiddle(no) || ts.isTemplateTail(no)) return no.text
  return undefined
}

/** O módulo do `import` ou do `export … from`. */
function especificadorDaDeclaracao(no: ts.Node): string | undefined {
  if (!ts.isImportDeclaration(no) && !ts.isExportDeclaration(no)) return undefined
  return no.moduleSpecifier !== undefined && ts.isStringLiteral(no.moduleSpecifier) ? no.moduleSpecifier.text : undefined
}

/** O módulo do `import()` e do `require` com texto fixo. */
function especificadorDaChamada(no: ts.Node): string | undefined {
  if (!ts.isCallExpression(no)) return undefined
  const chamaImport = no.expression.kind === ts.SyntaxKind.ImportKeyword || (ts.isIdentifier(no.expression) && no.expression.text === 'require')
  const [primeiro] = no.arguments
  return chamaImport && primeiro !== undefined && ts.isStringLiteralLike(primeiro) ? primeiro.text : undefined
}

interface TabelaAlcancada {
  readonly como: string
  readonly nome: string
}

const alcanca = (como: string, nome: string | undefined): TabelaAlcancada | undefined => (ehTabela(nome) && nome !== undefined ? { como, nome } : undefined)

/** O nome da tabela no `import` e no `export`, com ou sem apelido. */
function tabelaNaLigacao(no: ts.Node): TabelaAlcancada | undefined {
  return ts.isImportSpecifier(no) || ts.isExportSpecifier(no) ? alcanca('traz', (no.propertyName ?? no.name).text) : undefined
}

/** O nome da tabela na desestruturação (`const { respostaDiscursiva } = core`). */
function tabelaNaDesestruturacao(no: ts.Node): TabelaAlcancada | undefined {
  if (!ts.isBindingElement(no)) return undefined
  const nome = no.propertyName ?? no.name
  return ts.isIdentifier(nome) ? alcanca('desestrutura', nome.text) : undefined
}

/** O nome da tabela lido como propriedade, do namespace do barril ou de qualquer objeto (`core.correcaoDiscursiva`, `core['correcaoDiscursiva']`). */
function tabelaNoAcesso(no: ts.Node): TabelaAlcancada | undefined {
  if (ts.isPropertyAccessExpression(no)) return alcanca('lê', no.name.text)
  return ts.isElementAccessExpression(no) && ts.isStringLiteralLike(no.argumentExpression) ? alcanca('lê', no.argumentExpression.text) : undefined
}

/** Como o nó alcança uma das duas tabelas pelo nome. */
const tabelaNoNo = (no: ts.Node): TabelaAlcancada | undefined => tabelaNaLigacao(no) ?? tabelaNaDesestruturacao(no) ?? tabelaNoAcesso(no)

/** O texto, ou o pedaço de modelo de texto, que escreve o nome da tabela e não é o nome de uma ação de auditoria. */
function escreveATabelaEmSql(no: ts.Node): boolean {
  const texto = textoDoLiteral(no)
  return texto !== undefined && CITA_A_TABELA.test(texto) && !ACAO_DE_AUDITORIA.test(texto)
}

function violacoesDoArquivo(arquivo: ArquivoLido): Violacao[] {
  // Só é analisado quem cita algo da discursiva: montar a árvore de todo arquivo de `apps/` e `packages/` passa do prazo do caso com a máquina carregada.
  if (!/iscursiva/u.test(arquivo.texto)) return []
  const fonte = arvoreDe(arquivo)
  const achadas: Violacao[] = []
  const acusar = (no: ts.Node, motivo: string): void => {
    achadas.push({ onde: `${arquivo.caminho}:${String(fonte.getLineAndCharacterOfPosition(no.getStart(fonte)).line + 1)}`, motivo })
  }
  const percorrer = (no: ts.Node): void => {
    const especificador = especificadorDaDeclaracao(no) ?? especificadorDaChamada(no)
    if (especificador !== undefined && caiNaPastaDaDiscursiva(arquivo.caminho, especificador)) acusar(no, `importa a pasta ${PASTA_DA_DISCURSIVA} (${especificador})`)
    const tabela = tabelaNoNo(no)
    if (tabela !== undefined) acusar(no, `${tabela.como} a tabela ${tabela.nome}`)
    if (escreveATabelaEmSql(no)) acusar(no, 'escreve o nome da tabela em SQL')
    ts.forEachChild(no, percorrer)
  }
  percorrer(fonte)
  return achadas
}

/** O que cada arquivo fora dos permitidos faz com as tabelas, e a IA importada na pasta da prova no papel, como `caminho:linha` e o motivo. */
export function violacoesDaDiscursiva(arquivos: readonly ArquivoLido[], nomesDaIa: ReadonlySet<string>): Violacao[] {
  return arquivos.flatMap((arquivo) => [...violacoesDaIaNoPapel(arquivo, nomesDaIa), ...(ehPermitido(arquivo, nomesDaIa) ? [] : violacoesDoArquivo(arquivo))])
}

function arquivoCumpre(raiz: string, caminho: string, cumpre: (texto: string) => boolean): boolean {
  const completo = join(raiz, caminho)
  return existsSync(completo) && cumpre(readFileSync(completo, 'utf8'))
}

const exportaAsTabelas = (texto: string): boolean => {
  const exportados = new Set<string>()
  for (const no of arvoreDe({ caminho: CAMINHO_DO_SCHEMA, texto }).statements) {
    if (ts.isVariableStatement(no) && no.modifiers?.some((modificador) => modificador.kind === ts.SyntaxKind.ExportKeyword) === true) for (const declaracao of no.declarationList.declarations) if (ts.isIdentifier(declaracao.name)) exportados.add(declaracao.name.text)
  }
  return TABELAS.every((tabela) => exportados.has(tabela))
}

/** O barril exporta as duas tabelas e, de `./ia/` e de `./conformidade/`, ao menos um nome de cada: sem isso, "o processador que importa a IA" seria sempre a lista vazia. */
const barrilCompleto = (texto: string): boolean => TABELAS.every((tabela) => texto.includes(tabela)) && DE_ONDE_O_BARRIL_EXPORTA_A_IA.every((de) => nomesDoBarrilDe(texto, [de]).size > 0)

/** A pasta existe e tem ao menos um `.ts` que não é teste. */
const temCodigo = (raiz: string, pasta: string): boolean => existsSync(join(raiz, pasta)) && readdirSync(join(raiz, pasta)).some((nome) => /\.ts$/u.test(nome) && !ehTeste(nome))

/** O alvo que sumiu: o schema sem as tabelas, a pasta da discursiva ou a da conformidade sem código, o barril sem as tabelas, sem a IA ou sem a política. Vazio quando tudo está onde a guarda espera. */
export function alvosQueSumiram(raiz: string): string[] {
  const sumidos: string[] = []
  if (!arquivoCumpre(raiz, CAMINHO_DO_SCHEMA, exportaAsTabelas)) sumidos.push(CAMINHO_DO_SCHEMA)
  if (!temCodigo(raiz, PASTA_DA_DISCURSIVA)) sumidos.push(PASTA_DA_DISCURSIVA)
  if (!temCodigo(raiz, PASTA_DA_CONFORMIDADE)) sumidos.push(PASTA_DA_CONFORMIDADE)
  if (!arquivoCumpre(raiz, CAMINHO_DO_BARRIL, barrilCompleto)) sumidos.push(CAMINHO_DO_BARRIL)
  return sumidos
}

/** O que a instalação e o build geram, pelo caminho a partir da raiz: uma pasta `dist` dentro do `src` é código nosso, e é lida. */
const GERADAS = /^(?:apps|packages)\/[^/]+\/(?:dist|node_modules)$/u

/** Todo `.ts` e `.tsx` de `apps/` e de `packages/` a partir da raiz. */
export function lerFontes(raiz: string): ArquivoLido[] {
  const lidos: ArquivoLido[] = []
  const percorrer = (pasta: string): void => {
    if (!existsSync(join(raiz, pasta))) return
    for (const entrada of readdirSync(join(raiz, pasta), { withFileTypes: true })) {
      const caminho = relative(raiz, join(raiz, pasta, entrada.name)).split(sep).join('/')
      if (GERADAS.test(caminho)) continue
      if (entrada.isDirectory()) percorrer(caminho)
      else if (/\.tsx?$/u.test(entrada.name)) lidos.push({ caminho, texto: readFileSync(join(raiz, caminho), 'utf8') })
    }
  }
  percorrer('apps')
  percorrer('packages')
  return lidos
}

/** Os nomes da IA no barril da árvore lida (vazio se o barril não está lá: `alvosQueSumiram` o acusa). */
export function nomesDaIaDaArvore(raiz: string): Set<string> {
  const completo = join(raiz, CAMINHO_DO_BARRIL)
  return existsSync(completo) ? nomesDaIaNoBarril(readFileSync(completo, 'utf8')) : new Set()
}
