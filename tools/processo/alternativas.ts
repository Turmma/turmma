// A alternativa de expressão regular e a palavra de lista que nenhum bloco `mutacao` tira (M1 da retro da F6f).
//
// O `--faltando` vê a expressão uma vez só, e um bloco qualquer a satisfaz: as outras alternativas ficam sem prova. Aqui o arquivo é lido pela
// árvore do TypeScript, cada expressão e cada lista vira os ramos dela, e o bloco só conta para o ramo que ele **tira, sem reescrever nem
// acrescentar nada**: ele é aplicado ao fonte, o resultado é lido do mesmo jeito, e tem de ser o de antes menos aquele ramo. `conceitos?`
// trocado por `conceito` não tirou a alternativa. Só informa: quem chama é `mutacoes.ts --alternativas`.
//
// O que é lido: a expressão regular literal, o `String.raw`, o texto passado a `new RegExp(`, o `[…].join('|')`, o `[…] as const` de textos,
// o `'a b'.split(' ')` e o `[…].flatMap(…split(' '))`. Alternativa de nível de topo é a do primeiro grupo que tem `|`, descendo da raiz: de
// `\b(a|b(c|d))\b` são `a` e `b(c|d)`.
//
// Como se compara: o arquivo inteiro vira um texto (a `forma`), em que cada ramo ocupa um trecho. O ramo saiu quando a forma do fonte mutado é a
// de antes sem o trecho **dele**, no lugar dele: o item de mesmo texto em outro grupo, em outra lista ou em outra declaração é outro item, e cada
// um precisa do seu bloco. Espaço, comentário e vírgula de lista não contam; a flag, a ordem e o resto do arquivo contam.
//
// Limites declarados. Não são vistas a lista escrita de outro jeito: `new Set(['a', 'b'])`, as chaves de um objeto, o array tipado
// (`const A: readonly string[] = ['a', 'b']`), o array entre parênteses antes do `as const` e o `.split(/ /)`. O item repetido na mesma lista sai
// uma vez no relatório, sem dizer qual deles ficou sem bloco. O bloco que tira a alternativa e, no mesmo trecho, muda os parênteses ou o
// quantificador do grupo não conta: os parênteses ficam, mesmo com uma alternativa só. As aspas e a barra dobrada do texto não são comparadas.
import ts from 'typescript'

interface Ramo {
  texto: string
  /** O texto sem o que está dentro dos grupos e dos `${…}` dele: isso vai em `grupos` e em `dentro`. */
  esqueleto: string
  grupos: Grupo[]
  dentro: ts.Node[]
  /** O trecho dele na `forma` do arquivo, que `lerFonte` preenche. */
  de: number
  ate: number
}

/** Os ramos de um nível, os separados por `|`. */
type Grupo = Ramo[]

interface Lista {
  /** A declaração que a contém (`const`, função, propriedade). */
  nome: string
  de: number
  ate: number
  grupo: Grupo
}

interface ListaDoNo {
  grupo: Grupo
  /** O que ainda se visita abaixo do nó e não está dentro de um ramo. */
  restante: readonly ts.Node[]
}

const novoRamo = (texto: string, esqueleto: string, grupos: Grupo[], dentro: ts.Node[]): Ramo => ({ texto, esqueleto, grupos, dentro, de: 0, ate: 0 })

/** Uma peça de expressão regular: o escape, a classe `[…]` e o `${…}` valem inteiros, para o `|` e o `(` de dentro deles não contarem. */
const PECA = /\\.|\[(?:\\.|[^\\\]])*\]|\$\{(?:[^{}]|\{[^{}]*\})*\}|\((?:\?(?:[:=!]|<[=!]|<[^>]*>))?|[^]/g

interface Aberto {
  ramos: Grupo
  /** Onde o ramo em leitura começa, e o que já se sabe dele. */
  inicio: number
  esqueleto: string
  grupos: Grupo[]
  dentro: ts.Node[]
}

const abrir = (inicio: number): Aberto => ({ ramos: [], inicio, esqueleto: '', grupos: [], dentro: [] })

function cortar(aberto: Aberto, padrao: string, ate: number): void {
  aberto.ramos.push(novoRamo(padrao.slice(aberto.inicio, ate), aberto.esqueleto, aberto.grupos, aberto.dentro))
  Object.assign(aberto, { inicio: ate + 1, esqueleto: '', grupos: [], dentro: [] })
}

/**
 * A árvore de grupos de uma expressão. O fragmento com grupo aberto (`\b(`) fecha no fim, e o fecho sem abertura (`)\b`) é texto. A expressão
 * de um `${…}` vai para o ramo em que ele está; a que a leitura não acha inteira (dentro de uma classe, por exemplo) sobra no `restante`.
 */
function doPadrao(padrao: string, expressoes: readonly ts.Node[]): ListaDoNo {
  const restante = [...expressoes]
  const raiz = abrir(0)
  const pilha = [raiz]
  const atual = () => pilha.at(-1) ?? raiz
  const fechar = (ate: number) => {
    const fechado = atual()
    cortar(fechado, padrao, ate)
    pilha.pop()
    atual().grupos.push(fechado.ramos)
  }
  for (const { 0: peca, index } of padrao.matchAll(PECA)) {
    if (peca === '|') {
      cortar(atual(), padrao, index)
      continue
    }
    if (peca === ')' && pilha.length > 1) fechar(index)
    const expressao = restante.findIndex((no) => `\${${no.getText()}}` === peca)
    if (expressao >= 0) atual().dentro.push(...restante.splice(expressao, 1))
    atual().esqueleto += expressao >= 0 ? '${}' : peca
    if (peca.startsWith('(')) pilha.push(abrir(index + peca.length))
  }
  while (pilha.length > 1) fechar(padrao.length)
  cortar(raiz, padrao, padrao.length)
  return { grupo: raiz.ramos, restante }
}

const semAsCascas = (no: ts.Node): string => no.getText().slice(1, -1)

/** O padrão que o nó escreve, ou `null`. O texto comum só é padrão quando vira expressão (`emRegExp`), e nele a barra vem dobrada. */
function padraoDe(no: ts.Node, emRegExp: boolean): string | null {
  if (ts.isRegularExpressionLiteral(no)) return no.text.slice(1, no.text.lastIndexOf('/'))
  if (ts.isTaggedTemplateExpression(no) && no.tag.getText() === 'String.raw') return semAsCascas(no.template)
  if (emRegExp && (ts.isStringLiteralLike(no) || ts.isTemplateExpression(no))) return semAsCascas(no).replaceAll('\\\\', '\\')
  return null
}

/** As expressões dentro do `${…}` de um modelo de texto, com etiqueta ou sem. */
function expressoesDoModelo(no: ts.Node): ts.Node[] {
  const modelo = ts.isTaggedTemplateExpression(no) ? no.template : no
  return ts.isTemplateExpression(modelo) ? modelo.templateSpans.map((trecho) => trecho.expression) : []
}

/** Um elemento de `[…].join('|')`: as alternativas dele são alternativas da lista. O que não é texto nem expressão vale pelo que está escrito. */
function doElemento(elemento: ts.Expression): ListaDoNo {
  const alvo = ts.isPropertyAccessExpression(elemento) && elemento.name.text === 'source' ? elemento.expression : elemento
  const padrao = padraoDe(alvo, true)
  if (padrao !== null) return doPadrao(padrao, expressoesDoModelo(alvo))
  return { grupo: [novoRamo(elemento.getText(), '${}', [], [elemento])], restante: [] }
}

const palavras = (textos: string[], restante: ts.Node[] = []): ListaDoNo => ({ grupo: textos.filter((palavra) => palavra !== '').map((palavra) => novoRamo(palavra, palavra, [], [])), restante })

function textosDe(no: ts.Node): string[] | null {
  if (!ts.isArrayLiteralExpression(no)) return null
  const textos = no.elements.filter(ts.isStringLiteralLike)
  return textos.length === no.elements.length ? textos.map((texto) => texto.text) : null
}

/** O texto do nó que é um texto entre aspas ou crase sem `${…}`, ou `null`. */
const textoDe = (no: ts.Node | undefined): string | null => (no !== undefined && ts.isStringLiteralLike(no) ? no.text : null)

type LeitorDaChamada = (objeto: ts.Expression, argumento: ts.Expression | undefined) => ListaDoNo | null

/** `[…].join('|')`: as alternativas de todos os elementos são do mesmo nível. */
const doJoin: LeitorDaChamada = (objeto, argumento) => {
  if (textoDe(argumento) !== '|' || !ts.isArrayLiteralExpression(objeto)) return null
  const elementos = objeto.elements.map(doElemento)
  return { grupo: elementos.flatMap((e) => e.grupo), restante: elementos.flatMap((e) => e.restante) }
}

/** `'a b'.split(' ')`. */
const doSplit: LeitorDaChamada = (objeto, argumento) => {
  const texto = textoDe(objeto)
  return texto === null || textoDe(argumento) !== ' ' ? null : palavras(texto.split(' '))
}

/** `['a b', 'c'].flatMap((f) => f.split(' '))`. */
const doFlatMap: LeitorDaChamada = (objeto, argumento) => {
  const textos = argumento?.getText().includes(".split(' ')") ? textosDe(objeto) : null
  return textos === null ? null : palavras(textos.flatMap((texto) => texto.split(' ')), argumento && [argumento])
}

/** Um `Map`, e não um objeto: `x.toString()` não pode achar o `toString` herdado. */
const DAS_CHAMADAS = new Map<string, LeitorDaChamada>([
  ['join', doJoin],
  ['split', doSplit],
  ['flatMap', doFlatMap],
])

function daChamada(no: ts.Node): ListaDoNo | null {
  if (!ts.isCallExpression(no) || !ts.isPropertyAccessExpression(no.expression)) return null
  return DAS_CHAMADAS.get(no.expression.name.text)?.(no.expression.expression, no.arguments[0]) ?? null
}

function listaDoNo(no: ts.Node, emRegExp: boolean): ListaDoNo | null {
  const padrao = padraoDe(no, emRegExp)
  if (padrao !== null) return doPadrao(padrao, expressoesDoModelo(no))
  const textos = ts.isAsExpression(no) && no.type.getText() === 'const' ? textosDe(no.expression) : null
  return textos === null ? daChamada(no) : palavras(textos)
}

function nomeDeclarado(no: ts.Node): string | null {
  const declara = ts.isVariableDeclaration(no) || ts.isFunctionDeclaration(no) || ts.isPropertyAssignment(no) || ts.isMethodDeclaration(no)
  return declara && no.name ? no.name.getText() : null
}

function ehRegExp(no: ts.Node): boolean {
  if (!ts.isNewExpression(no) && !ts.isCallExpression(no)) return false
  return no.expression.getText() === 'RegExp'
}

interface Leitura {
  listas: Lista[]
  /** O arquivo inteiro como texto, sem espaço nem comentário: os nós com o que está escrito neles, e cada lista com os ramos dela. */
  forma: string
}

function lerFonte(arquivo: string, fonte: string): Leitura {
  const arvore = ts.createSourceFile(arquivo, fonte, ts.ScriptTarget.Latest, true)
  const linha = (posicao: number) => arvore.getLineAndCharacterOfPosition(posicao).line + 1
  const listas: Lista[] = []
  let forma = ''
  const escrever = (grupo: Grupo, visitarDentro: (no: ts.Node) => void): void => {
    forma += '['
    for (const ramo of grupo) {
      ramo.de = forma.length
      forma += `<${JSON.stringify(ramo.esqueleto)}`
      for (const interno of ramo.grupos) escrever(interno, visitarDentro)
      ramo.dentro.forEach(visitarDentro)
      forma += '>'
      ramo.ate = forma.length
    }
    forma += ']'
  }
  const visitar = (no: ts.Node, nome: string, emRegExp: boolean): void => {
    const dentroDe = nomeDeclarado(no) ?? nome
    const achada = listaDoNo(no, emRegExp)
    const abaixo = emRegExp || ehRegExp(no)
    const visitarFilho = (filho: ts.Node) => visitar(filho, dentroDe, abaixo)
    const filhos = achada?.restante ?? no.getChildren()
    forma += '('
    if (achada) {
      listas.push({ nome: dentroDe, de: linha(no.getStart()), ate: linha(no.getEnd()), grupo: achada.grupo })
      escrever(achada.grupo, visitarFilho)
      if (ts.isRegularExpressionLiteral(no)) forma += no.text.slice(no.text.lastIndexOf('/'))
    } else if (filhos.length === 0) forma += JSON.stringify(no.getText())
    filhos.forEach(visitarFilho)
    forma += ')'
  }
  visitar(arvore, '(solta)', false)
  return { listas, forma }
}

const doTopo = (grupo: Grupo): Grupo => (grupo.length >= 2 ? grupo.filter((ramo) => ramo.texto !== '') : grupo.flatMap((ramo) => ramo.grupos.flatMap(doTopo)))

export interface ArquivoTocado {
  arquivo: string
  fonte: string
  /** As linhas novas do diff. */
  tocadas: ReadonlySet<number>
  /** O fonte com cada bloco deste arquivo aplicado, um por vez. */
  mutadas: readonly string[]
}

export interface ListaSemBloco {
  arquivo: string
  linha: number
  nome: string
  itens: string[]
}

/** As listas que têm linha nova e, de cada uma, os itens de topo que nenhum bloco tira. */
export function alternativasSemBloco(arquivos: readonly ArquivoTocado[]): ListaSemBloco[] {
  return arquivos.flatMap(({ arquivo, fonte, tocadas, mutadas }) => {
    const { listas, forma } = lerFonte(arquivo, fonte)
    const depois = new Set(mutadas.map((mutada) => lerFonte(arquivo, mutada).forma))
    return listas
      .filter(({ de, ate }) => [...tocadas].some((linha) => linha >= de && linha <= ate))
      .map(({ nome, de, grupo }) => {
        const semBloco = doTopo(grupo).filter((ramo) => !depois.has(forma.slice(0, ramo.de) + forma.slice(ramo.ate)))
        return { arquivo, linha: de, nome, itens: [...new Set(semBloco.map((ramo) => ramo.texto))] }
      })
      .filter((lista) => lista.itens.length > 0)
  })
}

export function relatorioDasAlternativas(listas: readonly ListaSemBloco[], documento: string): string {
  if (listas.length === 0) return `Nenhuma alternativa nem palavra de lista que o diff tocou fica sem bloco em ${documento}.\n`
  const linhas = listas.map((lista) => `  ${lista.arquivo}:${String(lista.linha)}  ${lista.nome}  ${lista.itens.map((item) => `\`${item}\``).join('  ')}`)
  const total = listas.reduce((soma, lista) => soma + lista.itens.length, 0)
  return `Alternativas e palavras de lista que o diff tocou e que nenhum bloco de ${documento} tira (${String(total)}):\n${linhas.join('\n')}\n`
}
