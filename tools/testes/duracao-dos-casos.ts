// A duração dos casos de unidade e de integração que o portão da tarefa roda (X9, RF14): a régua do e2e (`tools/ci/duracao-do-e2e.ts`)
// nas outras duas camadas. O runner leva perto do dobro da máquina de quem implementa: o caso que aqui gasta mais de metade do prazo
// estoura lá, e só a esteira via, uma tarefa depois.
//
// Como funciona: o portão da tarefa posta `EDUCA_RELATORIO_DOS_CASOS` na unidade e na integração dos alvos; o `vitest.config.ts` então
// soma o repórter daqui aos de sempre (`medicaoDosCasos`), que grava arquivo, linha, título, projeto, tempo e prazo de cada caso. Com a
// suíte verde, o portão lê o relatório (`motivoDaDuracaoDosCasos`): o caso **alterado** que passou da metade do prazo roda de novo,
// sozinho (`comandoDoCasoSozinho`), e acima outra vez reprova. Sem a variável, o `npm run test` e a esteira saem como antes.
//
// O prazo com que o caso é medido é o do HEAD, como no e2e: o que a tarefa põe ou aumenta não conta. O do HEAD é o do próprio caso
// (`it('…', fn, 30_000)` ou `{ timeout }`), o do `describe` mais próximo que declara um, o `vi.setConfig({ testTimeout })` do arquivo ou,
// sem nada disso, o do projeto (`PRAZO_PADRAO_DO_CASO_MS`). O caso se acha pelo arquivo, pelos títulos dos `describe` e pelo dele, como o
// fonte os escreve; o que só mudou de título leva o prazo do de corpo idêntico (`prazosDosRetitulados`).
//
// O que a leitura não faz, e o caso é cobrado a mais, nunca a menos: caso em arquivo renomeado ou movido conta como novo; `it` e `describe`
// chamados por outro nome (um `const so = it.skipIf(…)`) não são lidos; constante de prazo só a que `constantesNumericas` lê; e a isenção
// que o e2e dá ao caso que a onda de nomes só renomeou não existe aqui.
// O que escapa: a linha nova numa tabela de `it.each` declarada fora da chamada não é de caso nenhum, e o `beforeEach`, o ajudante ou a
// constante acima do primeiro caso, que fiquem lentos, também não são cobrados de nenhum; no `.tsx`, o trecho sem comentário se lê como
// `.ts` (`stripCommentsAndTrim`), e a mudança só no que vem depois de `//` num texto de JSX, na mesma linha, passa por comentário e isenta.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import type * as TS from 'typescript'
import { configDefaults } from 'vitest/config'
import type { Reporter, TestModule } from 'vitest/node'
import {
  alteracoesDoArquivo,
  carregarTypescript,
  casosAlterados,
  casosLentos,
  constantesNumericas,
  prazosDosRetitulados,
  segundos,
  stripCommentsAndTrim,
  textoDoHead,
  type CasoDoSpec,
  type CasoMedido,
} from '../ci/duracao-do-e2e.ts'

/** Quando posta, o Vitest grava o relatório de duração neste arquivo. Só o portão da tarefa a posta. */
export const VARIAVEL_DO_RELATORIO_DOS_CASOS = 'EDUCA_RELATORIO_DOS_CASOS'
/** O prazo do caso que não declara nenhum, em cada projeto medido: o `testTimeout` do `vitest.config.ts` (o teste confere). */
export const PRAZO_PADRAO_DO_CASO_MS = { unidade: 5_000, integracao: 60_000 } as const
export type ProjetoMedido = keyof typeof PRAZO_PADRAO_DO_CASO_MS

export function arquivoDoRelatorioDosCasos(raiz: string): string {
  return join(raiz, '.processo/casos-duracao.json')
}

/** Grava, no fim da corrida, o tempo e o prazo de cada caso que rodou. O pulado não tem tempo e fica de fora. */
export class ReporterDaDuracao implements Reporter {
  readonly #arquivo: string

  constructor(arquivo: string) {
    this.#arquivo = arquivo
  }

  onTestRunEnd(modulos: readonly TestModule[]): void {
    const casos: CasoMedido[] = []
    for (const modulo of modulos) {
      for (const teste of modulo.children.allTests()) {
        const diagnostico = teste.diagnostic()
        if (diagnostico === undefined) continue
        casos.push({
          arquivo: modulo.relativeModuleId,
          linha: teste.location?.line ?? 0,
          titulo: teste.fullName,
          projeto: teste.project.name,
          duracaoMs: diagnostico.duration,
          prazoMs: teste.options.timeout ?? teste.project.config.testTimeout,
        })
      }
    }
    mkdirSync(dirname(this.#arquivo), { recursive: true })
    writeFileSync(this.#arquivo, JSON.stringify({ casos }))
  }
}

/**
 * O que o `vitest.config.ts` espalha em `test`: nada sem o arquivo do relatório; com ele, os repórteres de sempre mais o daqui, e a linha
 * de cada caso. `--reporter` na linha de comando trocaria a lista inteira (é o que as mutações fazem), e por isso é a configuração que soma.
 */
export function medicaoDosCasos(arquivo: string | undefined) {
  return arquivo ? { includeTaskLocation: true, reporters: [...configDefaults.reporters, new ReporterDaDuracao(arquivo)] } : {}
}

/** Os casos do relatório, ou `null` quando ele não existe ou não se lê. */
export function casosDoRelatorio(caminho: string): CasoMedido[] | null {
  try {
    return (JSON.parse(readFileSync(caminho, 'utf8')) as { casos: CasoMedido[] }).casos
  } catch {
    return null
  }
}

/** O projeto que o passo do portão roda e que a régua mede: a suíte da unidade e o vitest da integração dos alvos. Os outros passos, nenhum. */
export function projetoMedido(passo: { suite: string; comando: string }): ProjetoMedido | null {
  if (passo.suite === 'unidade') return 'unidade'
  return passo.comando.includes('--project integracao ') ? 'integracao' : null
}

/** Roda só os casos daquela linha. No `it.each`, a tabela inteira: cada linha dela sai no relatório com o seu título. */
export function comandoDoCasoSozinho(projeto: ProjetoMedido, arquivo: string, linha: number): string {
  return `npx vitest run --project ${projeto} ${arquivo}:${String(linha)}`
}

/** Um caso como o fonte o escreve. `titulo` é o caminho dos títulos (`describe` › caso), com as aspas. */
export interface CasoDoVitest extends CasoDoSpec {
  /** A primeira e a última linha da chamada, com a tabela do `it.each`. */
  inicio: number
  fim: number
  /** Os caminhos dos `describe` em volta, do mais próximo ao mais distante. */
  describes: string[]
}

export interface ArquivoDoVitest {
  casos: CasoDoVitest[]
  /** O prazo de cada `describe`, pelo caminho: o declarado nele ou o herdado. */
  describes: Map<string, number>
  /** O prazo de quem não declara nenhum neste arquivo. */
  padraoMs: number
}

/** O nome na base da chamada: `it` em `it.each(t)('…')`, em `it.skipIf(c)('…')` e em it.each com modelo. */
function nomeNaBase(ts: typeof TS, no: TS.Expression): string | null {
  if (ts.isIdentifier(no)) return no.text
  if (ts.isPropertyAccessExpression(no) || ts.isCallExpression(no)) return nomeNaBase(ts, no.expression)
  return ts.isTaggedTemplateExpression(no) ? nomeNaBase(ts, no.tag) : null
}

/** O número que a expressão escreve: o literal, a constante do arquivo ou o produto deles. */
function numero(ts: typeof TS, no: TS.Expression, constantes: ReadonlyMap<string, number>): number | undefined {
  if (ts.isNumericLiteral(no)) return Number(no.text)
  if (ts.isIdentifier(no)) return constantes.get(no.text)
  if (!ts.isBinaryExpression(no) || no.operatorToken.kind !== ts.SyntaxKind.AsteriskToken) return undefined
  const esquerda = numero(ts, no.left, constantes)
  const direita = numero(ts, no.right, constantes)
  return esquerda === undefined || direita === undefined ? undefined : esquerda * direita
}

/** O valor de `chave` no primeiro argumento que é um objeto e a declara. */
function doObjeto(ts: typeof TS, argumento: TS.Expression, chave: string, constantes: ReadonlyMap<string, number>): number | undefined {
  if (!ts.isObjectLiteralExpression(argumento)) return undefined
  for (const propriedade of argumento.properties) {
    if (ts.isPropertyAssignment(propriedade) && propriedade.name.getText() === chave) return numero(ts, propriedade.initializer, constantes)
  }
  return undefined
}

/** Os casos e os `describe` de um arquivo de teste, com o prazo que cada um declara ou herda. */
export function casosDoArquivoDoVitest(arquivo: string, texto: string, padraoDoProjetoMs: number): ArquivoDoVitest {
  const ts = carregarTypescript()
  const fonte = ts.createSourceFile(arquivo, texto, ts.ScriptTarget.Latest, true, arquivo.endsWith('.tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS)
  const constantes = constantesNumericas(texto)
  let padraoMs = padraoDoProjetoMs
  for (const instrucao of fonte.statements) {
    if (!ts.isExpressionStatement(instrucao) || !ts.isCallExpression(instrucao.expression)) continue
    const [argumento] = instrucao.expression.arguments
    if (instrucao.expression.expression.getText() !== 'vi.setConfig' || argumento === undefined) continue
    padraoMs = doObjeto(ts, argumento, 'testTimeout', constantes) ?? padraoMs
  }
  const describes = new Map<string, number>()
  const achados: { no: TS.CallExpression; titulo: string; prazoMs: number; describes: string[] }[] = []
  const linhaDe = (posicao: number) => fonte.getLineAndCharacterOfPosition(posicao).line + 1

  const visitar = (no: TS.Node, emVolta: { titulos: string[]; caminhos: string[]; prazoMs: number }): void => {
    let dentro = emVolta
    if (ts.isCallExpression(no) && no.arguments.length >= 2) {
      const nome = nomeNaBase(ts, no.expression)
      if (nome === 'describe' || nome === 'it' || nome === 'test') {
        const titulos = [...emVolta.titulos, (no.arguments[0] as TS.Expression).getText()]
        const resto = no.arguments.slice(1)
        const caminho = titulos.join(' › ')
        const proprio = resto.map((argumento) => doObjeto(ts, argumento, 'timeout', constantes) ?? numero(ts, argumento, constantes)).find((prazo) => prazo !== undefined)
        const prazoMs = proprio ?? emVolta.prazoMs
        if (nome === 'describe') {
          describes.set(caminho, Math.min(describes.get(caminho) ?? prazoMs, prazoMs))
          dentro = { titulos, caminhos: [caminho, ...emVolta.caminhos], prazoMs }
        } else {
          achados.push({ no, titulo: caminho, prazoMs, describes: emVolta.caminhos })
        }
      }
    }
    ts.forEachChild(no, (filho) => visitar(filho, dentro))
  }
  visitar(fonte, { titulos: [], caminhos: [], prazoMs: padraoMs })

  const casos = achados.map(({ no, titulo, prazoMs, describes: emVolta }, indice): CasoDoVitest => {
    const proximo = achados[indice + 1]?.no.getStart() ?? texto.length
    return {
      titulo,
      prazoMs,
      describes: emVolta,
      inicio: linhaDe(no.getStart()),
      fim: linhaDe(no.getEnd()),
      corpo: stripCommentsAndTrim(no.arguments.slice(1).map((argumento) => argumento.getText()).join(', ')),
      trecho: stripCommentsAndTrim(texto.slice(no.getStart(), proximo)),
    }
  })
  return { casos, describes, padraoMs }
}

/** O caso do fonte que contém a linha do relatório. Dois na mesma linha: vale o primeiro. */
function casoDaLinha(casos: readonly CasoDoVitest[], linha: number): CasoDoVitest | undefined {
  return casos.find((caso) => caso.inicio <= linha && linha <= caso.fim)
}

/** O prazo que o HEAD dava ao caso. `no` é o caso na árvore; sem ele (chamada que a leitura não conhece), o padrão do arquivo no HEAD. */
function prazoNoHead(head: ArquivoDoVitest, no: CasoDoVitest | undefined, retitulados: ReadonlyMap<string, number>): number {
  if (no === undefined) return head.padraoMs
  const mesmos = head.casos.filter((caso) => caso.titulo === no.titulo)
  if (mesmos.length > 0) return Math.min(...mesmos.map((caso) => caso.prazoMs))
  return retitulados.get(no.titulo) ?? no.describes.map((caminho) => head.describes.get(caminho)).find((prazo) => prazo !== undefined) ?? head.padraoMs
}

/** Só comentário mudou: o trecho do caso, sem comentário, é o do HEAD, e o título é um só dos dois lados. */
function soMudouComentario(no: CasoDoVitest, arvore: ArquivoDoVitest, head: ArquivoDoVitest): boolean {
  const naArvore = arvore.casos.filter((caso) => caso.titulo === no.titulo)
  const noHead = head.casos.filter((caso) => caso.titulo === no.titulo)
  return naArvore.length === 1 && noHead.length === 1 && noHead[0]?.trecho === no.trecho
}

interface Lento {
  caso: CasoMedido
  limiteMs: number
}

/** Os casos alterados de um arquivo que passaram da metade do prazo, cada um com o limite dele. */
function lentosDoArquivo(raiz: string, arquivo: string, medidos: readonly CasoMedido[], padraoMs: number): Lento[] {
  const alteracao = alteracoesDoArquivo(raiz, arquivo)
  if (alteracao !== 'tudo' && alteracao.size === 0) return []
  const arvore = casosDoArquivoDoVitest(arquivo, readFileSync(join(raiz, arquivo), 'utf8'), padraoMs)
  const head = casosDoArquivoDoVitest(arquivo, textoDoHead(raiz, arquivo) ?? '', padraoMs)
  const retitulados = prazosDosRetitulados(head.casos, arvore.casos)
  // `casosAlterados` recebe a linha em que o caso começa: a tabela do `it.each` vem antes da linha que o relatório dá.
  const doComeco = new Map<CasoMedido, { caso: CasoMedido; no: CasoDoVitest | undefined }>()
  for (const caso of medidos) {
    const no = casoDaLinha(arvore.casos, caso.linha)
    doComeco.set({ ...caso, linha: no?.inicio ?? caso.linha }, { caso, no })
  }
  const limites = new Map<CasoMedido, number>()
  for (const alterado of casosAlterados([...doComeco.keys()], () => alteracao)) {
    const { caso, no } = doComeco.get(alterado) as { caso: CasoMedido; no: CasoDoVitest | undefined }
    if (no !== undefined && soMudouComentario(no, arvore, head)) continue
    // O prazo maior de agora não passa o do HEAD, e o menor de agora vale. O piso é o prazo do projeto.
    limites.set(caso, Math.min(caso.prazoMs, Math.max(padraoMs, prazoNoHead(head, no, retitulados))) / 2)
  }
  const limiteDe = (caso: CasoMedido) => limites.get(caso) as number
  return casosLentos([...limites.keys()], limiteDe).map((caso) => ({ caso, limiteMs: limiteDe(caso) }))
}

/** Os lentos da suíte inteira, arquivo por arquivo. */
function lentosNaSuite(raiz: string, casos: readonly CasoMedido[], projeto: ProjetoMedido): Lento[] {
  const arquivos = [...new Set(casos.map((caso) => caso.arquivo))]
  return arquivos.flatMap((arquivo) => lentosDoArquivo(raiz, arquivo, casos.filter((caso) => caso.arquivo === arquivo), PRAZO_PADRAO_DO_CASO_MS[projeto]))
}

/**
 * O motivo de o portão da tarefa reprovar a duração dos casos de um projeto, ou `null` se couberam. `rodarSozinho` roda os casos de uma
 * linha e devolve o que mediu, ou `null` se a corrida não passou. Relatório ausente reprova: com a suíte verde ele tem de existir.
 */
export function motivoDaDuracaoDosCasos(
  raiz: string,
  relatorio: string,
  projeto: ProjetoMedido,
  rodarSozinho: (arquivo: string, linha: number) => CasoMedido[] | null,
): string | null {
  const casos = casosDoRelatorio(relatorio)
  if (casos === null) return `o relatório de duração dos casos de ${projeto} não existe ou não se lê em ${relatorio}: o portão não mediu nada.`
  const sozinhos = new Map<string, CasoMedido[] | null>()
  const linhas: string[] = []
  for (const { caso, limiteMs } of lentosNaSuite(raiz, casos, projeto)) {
    const onde = `${caso.arquivo}:${String(caso.linha)}`
    if (!sozinhos.has(onde)) sozinhos.set(onde, rodarSozinho(caso.arquivo, caso.linha))
    const denovo = (sozinhos.get(onde) ?? []).filter((outro) => outro.arquivo === caso.arquivo && outro.titulo === caso.titulo)
    const levou = `  ${onde} (${projeto}) levou ${segundos(caso.duracaoMs)} s na suíte`
    const limite = `(limite ${segundos(limiteMs)} s) — ${caso.titulo}`
    if (denovo.length === 0) {
      linhas.push(`${levou} e não passou ou não se mediu sozinho ${limite}`)
      continue
    }
    const sozinhoMs = Math.max(...denovo.map((outro) => outro.duracaoMs))
    if (sozinhoMs > limiteMs) linhas.push(`${levou} e ${segundos(sozinhoMs)} s sozinho ${limite}`)
  }
  if (linhas.length === 0) return null
  return (
    `${String(linhas.length)} caso(s) de ${projeto} alterado(s) acima da metade do prazo nesta máquina; no runner da esteira eles levam ` +
    `perto do dobro:\n${linhas.join('\n')}\n` +
    'Encurte o caso (semeie o dado direto, tire a espera que não prova nada) ou divida-o em dois. O prazo declarado só vale se já estava ' +
    'no HEAD: o que a tarefa põe ou aumenta agora não muda o limite.'
  )
}
