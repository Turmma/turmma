import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join, relative, sep } from 'node:path'
import ts from 'typescript'

/**
 * Guarda "a entrega é uma função só" (atencao-na-turma, 2.0; Tech Spec, seção 5, passo 3): `envioDaTentativa` mora no `packages/core`, e a tela do aluno, a atenção e a ficha dizem
 * "enviou" por ela. Uma cópia em `apps/` é o começo de duas respostas diferentes para o mesmo aluno.
 *
 * Lê a árvore do TypeScript, e não o texto: nenhum arquivo de `apps/` **declara** o nome, como função, variável, método, membro de classe ou propriedade de objeto com função. Importar, chamar,
 * reexportar e desestruturar não declaram cópia. O apelido (`const envioDaTentativa = core.envioDaTentativa`) também é acusado: a guarda recusa a declaração do nome, qualquer que seja o valor da variável. E a guarda falha quando o alvo some: a função fora do arquivo dela, sem `export`, ou a tela do aluno sem importá-la do `@educa/core`.
 *
 * **O limite declarado:** a cópia com **outro nome** passa; quem a pega é a revisão.
 */

export const NOME_DA_FUNCAO = 'envioDaTentativa'
export const CAMINHO_DA_FUNCAO = 'packages/core/src/atividade/envio-da-tentativa.ts'
export const CAMINHO_DO_ALUNO = 'apps/api/src/atividade/minha-atividade/minha-atividade.service.ts'

export interface ArquivoLido {
  /** Caminho a partir da raiz, com `/`. */
  readonly caminho: string
  readonly texto: string
}

const NOMES_DA_COPIA: ReadonlySet<string | undefined> = new Set([NOME_DA_FUNCAO, `#${NOME_DA_FUNCAO}`])

/** O nome declarado, quando é um nome escrito (identificador, `#privado` ou texto entre aspas): o padrão de desestruturação não tem `text`. */
const temONome = (nome: ts.Node | undefined): boolean => NOMES_DA_COPIA.has((nome as { readonly text?: string } | undefined)?.text)

const ehFuncao = (valor: ts.Expression): boolean => ts.isArrowFunction(valor) || ts.isFunctionExpression(valor)

function declaraACopia(no: ts.Node): boolean {
  if (ts.isFunctionDeclaration(no) || ts.isFunctionExpression(no)) return temONome(no.name)
  if (ts.isVariableDeclaration(no) || ts.isMethodDeclaration(no) || ts.isPropertyDeclaration(no)) return temONome(no.name)
  if (ts.isPropertyAssignment(no)) return temONome(no.name) && ehFuncao(no.initializer)
  return false
}

const arvoreDe = ({ caminho, texto }: ArquivoLido): ts.SourceFile => ts.createSourceFile(caminho, texto, ts.ScriptTarget.Latest, true)

function copiasNoArquivo(arquivo: ArquivoLido): string[] {
  // Só é analisado quem cita o nome: montar a árvore de todo arquivo de `apps/` passa do prazo do caso com a máquina carregada.
  if (!arquivo.texto.includes(NOME_DA_FUNCAO)) return []
  const fonte = arvoreDe(arquivo)
  const copias: string[] = []
  const percorrer = (no: ts.Node): void => {
    if (declaraACopia(no)) copias.push(`${arquivo.caminho}:${String(fonte.getLineAndCharacterOfPosition(no.getStart(fonte)).line + 1)}`)
    ts.forEachChild(no, percorrer)
  }
  percorrer(fonte)
  return copias
}

/** Onde há cópia da função, como `caminho:linha`. */
export function copiasDaEntrega(arquivos: readonly ArquivoLido[]): string[] {
  return arquivos.flatMap(copiasNoArquivo)
}

const exportaAFuncao = (fonte: ts.SourceFile): boolean =>
  fonte.statements.some((no) => ts.isFunctionDeclaration(no) && temONome(no.name) && no.modifiers?.some((modificador) => modificador.kind === ts.SyntaxKind.ExportKeyword) === true)

/** Casa o pacote exato do núcleo e recusa os subcaminhos dele. */
const DO_CORE = /^@educa\/core$/u

/** O `import { envioDaTentativa }`, com ou sem `as`, em qualquer ponto da declaração; o `type` no próprio nome não importa a função. */
const trazAFuncao = (no: ts.Node): boolean => (ts.isImportSpecifier(no) && !no.isTypeOnly && temONome(no.propertyName ?? no.name)) || ts.forEachChild(no, trazAFuncao) === true

const importaDoCore = (fonte: ts.SourceFile): boolean =>
  fonte.statements
    .filter(ts.isImportDeclaration)
    .some((declaracao) => DO_CORE.test((declaracao.moduleSpecifier as ts.StringLiteral).text) && declaracao.importClause?.isTypeOnly !== true && trazAFuncao(declaracao))

function arquivoCumpre(raiz: string, caminho: string, cumpre: (fonte: ts.SourceFile) => boolean): boolean {
  const completo = join(raiz, caminho)
  return existsSync(completo) && cumpre(arvoreDe({ caminho, texto: readFileSync(completo, 'utf8') }))
}

/** O alvo que sumiu. Vazio quando a função está no `core` e a tela do aluno a importa de lá. */
export function alvosQueSumiram(raiz: string): string[] {
  const sumidos: string[] = []
  if (!arquivoCumpre(raiz, CAMINHO_DA_FUNCAO, exportaAFuncao)) sumidos.push(CAMINHO_DA_FUNCAO)
  if (!arquivoCumpre(raiz, CAMINHO_DO_ALUNO, importaDoCore)) sumidos.push(CAMINHO_DO_ALUNO)
  return sumidos
}

/** O que a instalação e o build geram, pelo caminho a partir da raiz: uma pasta `dist` dentro do `src` é código nosso, e é lida. */
const GERADAS = /^apps\/[^/]+\/(?:dist|node_modules)$/u

/** Todo `.ts` e `.tsx` de `apps/` a partir da raiz. */
export function lerFontesDeApps(raiz: string): ArquivoLido[] {
  const lidos: ArquivoLido[] = []
  const percorrer = (pasta: string): void => {
    for (const entrada of readdirSync(join(raiz, pasta), { withFileTypes: true })) {
      const caminho = relative(raiz, join(raiz, pasta, entrada.name)).split(sep).join('/')
      if (GERADAS.test(caminho)) continue
      if (entrada.isDirectory()) percorrer(caminho)
      else if (/\.tsx?$/u.test(entrada.name)) lidos.push({ caminho, texto: readFileSync(join(raiz, caminho), 'utf8') })
    }
  }
  percorrer('apps')
  return lidos
}
