import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join, relative, sep } from 'node:path'
import ts from 'typescript'
import { ehTeste } from './discursiva-fora-da-ia.ts'

/**
 * Guarda "nenhuma tela diz quem suspendeu a função" (agentes, 7.0; RF11; Tech Spec §9, "Textos desmentidos"; regra 50, itens 11 e 12): a função da IA pode estar suspensa pela
 * coordenação ou pela Turmma, na escola ou em todas, e o professor e o aluno leem o mesmo aviso, "suspensa nesta escola", sem atribuir a suspensão a ninguém. Um texto de tela que
 * volta a dizer "a coordenação suspendeu" é falso quando a suspensão veio da Turmma, e a coordenação passa a levar a culpa de uma decisão que não tomou.
 *
 * Lê a árvore do TypeScript e confere o **texto que a tela mostra**: o literal de texto, o modelo de texto (`` `…${x}…` ``), a soma de textos (`'a ' + 'b'`) e o texto do JSX, que une o que está
 * em volta dos elementos de dentro (`coordenação <b>suspendeu</b>`) e em várias linhas. O que não é texto (a chamada, o ternário, a variável) vale como uma palavra qualquer no meio da frase.
 * Acusa a coordenação como autora da suspensão ou da pausa, em qualquer das duas ordens: "a coordenação suspendeu", "a coordenação da escola pausou", "a coordenação tiver suspendido",
 * "Suspensa pela coordenação", "suspensa nesta escola pela coordenação". Maiúscula, acento, escape unicode (`\u00e7`, e o `ç` decomposto), quebra de linha e espaço dobrado no JSX não a escondem.
 *
 * **O que não é acusado:** o texto que fala **com** a coordenação ("Fale com a coordenação para saber quando volta"), o que ela faz em Agentes (o botão, o diálogo), e o selo da Turmma na
 * Governança ("Suspensa pela Turmma …"), que é a verdade para quem lê ali. Teste, `test/`, `__fixtures__/` e `.spec` ficam de fora, pelo caminho a partir da raiz, e não pelo nome do arquivo.
 * A guarda falha quando o alvo some (`apps/web/src` ausente, ou sem nenhum `.ts` ou `.tsx` que não seja de teste).
 *
 * **Vale também nas telas da coordenação** (`areas/coordenacao`), onde "a coordenação suspendeu" seria verdade: não há exceção por área. A Governança diz o que a coordenação
 * **faz** (o botão "Suspender", o diálogo) e o estado da função, e não quem a suspendeu. Quem precisar de uma exceção a abre aqui, com caso de teste, e não por pasta.
 *
 * **O limite declarado:** o comentário não é lido (o docblock se corrige à mão, e o `grep` da tarefa o confere); a frase montada por `join`, pela palavra guardada numa variável
 * (`` `A ${quem} suspendeu` `` com `quem = 'coordenação'`) ou por um catálogo em outro arquivo passa; quem a pega é a revisão.
 */

export const PASTA_DA_WEB = 'apps/web/src/'

const COORDENACAO = 'coordena(?:ç|c)(?:ão|ao|ões|oes)'
/** Uma palavra do meio da frase: sem ponto, interrogação, exclamação, ponto e vírgula nem dois-pontos, que fecham a frase. A placeholder de `\u0001` vale como palavra. */
const PALAVRA = '[^\\s.!?;:]+'
const PAUSA_OU_SUSPENSAO = '(?:suspend|paus)\\w*'

/** "a coordenação (da escola) suspendeu" e "suspensa (nesta escola) pela coordenação": até três palavras de uma à outra, na frase. */
export const ATRIBUICAO = new RegExp(`${COORDENACAO}(?:\\s+${PALAVRA}){0,3}?\\s+${PAUSA_OU_SUSPENSAO}|(?:suspens|suspend|paus)\\w*(?:\\s+${PALAVRA}){0,2}?\\s+pel(?:a|as)\\s+${COORDENACAO}`, 'iu')

export interface ArquivoLido {
  /** Caminho a partir da raiz, com `/`. */
  readonly caminho: string
  readonly texto: string
}

export interface Violacao {
  /** `caminho:linha`. */
  readonly onde: string
  /** O trecho do texto que atribui a suspensão. */
  readonly trecho: string
}

const PALAVRA_QUE_NAO_E_TEXTO = '\u0001'

/** O que o JSX escreve com `&…;` e a tela mostra como letra: o `ç` e o `ã` da palavra, e o número do caractere. */
function decodificarEntidades(texto: string): string {
  return texto
    .replaceAll(/&ccedil;/giu, 'ç')
    .replaceAll(/&atilde;/giu, 'ã')
    .replaceAll(/&#x([0-9a-f]+);/giu, (_achado, codigo: string) => String.fromCodePoint(Number.parseInt(codigo, 16)))
    .replaceAll(/&#(\d+);/gu, (_achado, codigo: string) => String.fromCodePoint(Number.parseInt(codigo, 10)))
}

const arvoreDe = ({ caminho, texto }: ArquivoLido): ts.SourceFile => ts.createSourceFile(caminho, texto, ts.ScriptTarget.Latest, true, caminho.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS)

/**
 * O texto que a expressão escreve, ou `undefined` quando ela não é texto (a chamada, o ternário, a variável). Cada nó cujo texto entrou na frase vai para `lidos`: o texto de dentro de um texto
 * (`'a ' + 'b'`) foi lido com o de fora, e só o que não entrou nela (o argumento de uma chamada, que é a sua própria frase) é conferido a seguir.
 */
function textoDaExpressao(no: ts.Node, lidos: Set<ts.Node>): string | undefined {
  const dele = (expressao: ts.Node): string => textoDaExpressao(expressao, lidos) ?? PALAVRA_QUE_NAO_E_TEXTO
  let texto: string | undefined
  if (ts.isParenthesizedExpression(no)) texto = textoDaExpressao(no.expression, lidos)
  else if (ts.isStringLiteralLike(no)) texto = no.text
  else if (ts.isTemplateExpression(no)) texto = no.head.text + no.templateSpans.map((trecho) => dele(trecho.expression) + trecho.literal.text).join('')
  else if (ts.isBinaryExpression(no) && no.operatorToken.kind === ts.SyntaxKind.PlusToken) texto = dele(no.left) + dele(no.right)
  if (texto !== undefined) lidos.add(no)
  return texto
}

const ehJsx = (no: ts.Node): no is ts.JsxElement | ts.JsxFragment => ts.isJsxElement(no) || ts.isJsxFragment(no)

/** O texto de um elemento do JSX: o que está escrito nele e nos de dentro, sem as marcas (`coordenação <b>suspendeu</b>` é uma frase só). */
function textoDoJsx(no: ts.Node, lidos: Set<ts.Node>): string {
  if (ts.isJsxText(no)) return decodificarEntidades(no.text)
  if (ts.isJsxExpression(no)) return no.expression === undefined ? '' : (textoDaExpressao(no.expression, lidos) ?? PALAVRA_QUE_NAO_E_TEXTO)
  return ehJsx(no) ? no.children.map((filho) => textoDoJsx(filho, lidos)).join('') : ''
}

/** O texto na forma em que a frase se compara: o `ç` decomposto volta a ser um, e o que separa as palavras vale como um espaço só (a expressão regular já trata `\s+`). */
const atribui = (texto: string): RegExpExecArray | null => ATRIBUICAO.exec(texto.normalize('NFC'))

/** O que cada arquivo escreve na tela e atribui a suspensão à coordenação, como `caminho:linha` e o trecho. */
function violacoesDoArquivo(arquivo: ArquivoLido): Violacao[] {
  const fonte = arvoreDe(arquivo)
  const achadas: Violacao[] = []
  const lidos = new Set<ts.Node>()
  const conferir = (no: ts.Node, achado: RegExpExecArray): void => {
    achadas.push({ onde: `${arquivo.caminho}:${String(fonte.getLineAndCharacterOfPosition(no.getStart(fonte)).line + 1)}`, trecho: achado[0].replaceAll(/\s+/gu, ' ') })
  }
  /** O elemento do JSX cujo texto atribui a suspensão, e nenhum elemento de dentro o faz sozinho: a linha acusada é a do elemento mais fundo, e não a do `<div>` da página inteira. */
  const percorrer = (no: ts.Node): void => {
    if (ehJsx(no)) {
      const achado = atribui(textoDoJsx(no, lidos))
      const filhos = no.children.filter(ehJsx)
      if (achado !== null && !filhos.some((filho) => atribui(textoDoJsx(filho, lidos)) !== null)) conferir(no, achado)
    }
    const texto = lidos.has(no) ? undefined : textoDaExpressao(no, lidos)
    const achado = texto === undefined ? null : atribui(texto)
    if (achado !== null) conferir(no, achado)
    ts.forEachChild(no, percorrer)
  }
  percorrer(fonte)
  return achadas
}

/** Os arquivos de `apps/web/src` que não são de teste, e o que cada um diz da suspensão: `caminho:linha` e o trecho que a atribui à coordenação. */
export function violacoesDaSuspensao(arquivos: readonly ArquivoLido[]): Violacao[] {
  return arquivosLidos(arquivos).flatMap(violacoesDoArquivo)
}

/** Os arquivos de código da web que a guarda lê, a partir da raiz: sem teste, `test/` nem `__fixtures__/`. */
export function arquivosLidos(arquivos: readonly ArquivoLido[]): ArquivoLido[] {
  return arquivos.filter((arquivo) => arquivo.caminho.startsWith(PASTA_DA_WEB) && !ehTeste(arquivo.caminho))
}

/** O alvo que sumiu: `apps/web/src` ausente, ou sem nenhum `.ts` ou `.tsx` que não seja de teste. Vazio quando a guarda tem o que ler. */
export function alvosQueSumiram(raiz: string): string[] {
  return arquivosLidos(lerFontesDaWeb(raiz)).length === 0 ? [PASTA_DA_WEB] : []
}

/** Todo `.ts` e `.tsx` de `apps/web/src` a partir da raiz, com o caminho que a guarda usa. */
export function lerFontesDaWeb(raiz: string): ArquivoLido[] {
  const lidos: ArquivoLido[] = []
  const percorrer = (pasta: string): void => {
    if (!existsSync(join(raiz, pasta))) return
    for (const entrada of readdirSync(join(raiz, pasta), { withFileTypes: true })) {
      const caminho = relative(raiz, join(raiz, pasta, entrada.name)).split(sep).join('/')
      if (entrada.isDirectory()) percorrer(caminho)
      else if (/\.tsx?$/u.test(entrada.name)) lidos.push({ caminho, texto: readFileSync(join(raiz, caminho), 'utf8') })
    }
  }
  percorrer(PASTA_DA_WEB)
  return lidos
}
