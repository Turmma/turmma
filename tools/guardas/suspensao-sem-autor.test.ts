import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { raizRepositorio } from '../ci/executar.ts'
import { alvosQueSumiram, arquivosLidos, ATRIBUICAO, lerFontesDaWeb, PASTA_DA_WEB, violacoesDaSuspensao, type ArquivoLido } from './suspensao-sem-autor.ts'

// Nenhuma tela diz quem suspendeu a função (agentes, 7.0; RF11; `cenarios.md` §2; regra 50, itens 11 e 12).

const PASTA_DAS_FIXTURES = 'tools/guardas/__fixtures__/suspensao-sem-autor'
const lerFixture = (nome: string): string => readFileSync(join(raizRepositorio, PASTA_DAS_FIXTURES, nome), 'utf8')
const EM_TELA = 'apps/web/src/areas/professor/comum/aviso.tsx'
const emTela = (nome: string, caminho = EM_TELA): ArquivoLido => ({ caminho, texto: lerFixture(nome) })
const onde = (arquivos: readonly ArquivoLido[]): string[] => violacoesDaSuspensao(arquivos).map((violacao) => violacao.onde)

/** Cada `export const` do fixture, com o nome e o texto, como um arquivo próprio (o que o cabeçalho de comentário diz não entra). */
function declaracoes(nome: string): readonly (readonly [nome: string, texto: string])[] {
  return lerFixture(nome)
    .split(/^(?=export const )/mu)
    .filter((pedaco) => pedaco.startsWith('export const '))
    .map((pedaco) => [/^export const (\w+)/u.exec(pedaco)?.[1] ?? '', pedaco] as const)
}

const raizes: string[] = []
afterEach(() => {
  for (const raiz of raizes.splice(0)) rmSync(raiz, { recursive: true, force: true })
})

function raizCom(arquivos: Record<string, string>): string {
  const raiz = mkdtempSync(join(tmpdir(), 'suspensao-sem-autor-'))
  raizes.push(raiz)
  for (const [caminho, texto] of Object.entries(arquivos)) {
    mkdirSync(dirname(join(raiz, caminho)), { recursive: true })
    writeFileSync(join(raiz, caminho), texto)
  }
  return raiz
}

describe('as ocorrências de hoje, como estavam no caminho real', () => {
  it('as onze frases que atribuíam a suspensão à coordenação são acusadas, cada uma na sua linha', () => {
    // A linha 1 é o comentário; as onze frases vão da 2 à 12, e são as que o `grep` da tarefa listava em `apps/web/src`.
    expect(onde([emTela('ocorrencias-de-hoje.tsx')])).toEqual(Array.from({ length: 11 }, (_vazio, indice) => `${EM_TELA}:${String(indice + 2)}`))
  })

  it('o trecho acusado é o da atribuição, para quem lê a falha saber o que trocar', () => {
    const trechos = violacoesDaSuspensao([emTela('ocorrencias-de-hoje.tsx')]).map((violacao) => violacao.trecho)
    expect(trechos[0]).toBe('coordenação pausou')
    expect(trechos[1]).toBe('coordenação suspendeu')
    expect(trechos[7]).toBe('Suspensa pela coordenação')
    expect(trechos[10]).toBe('coordenação tiver suspendido')
  })
})

describe('os contornos do regex de hoje', () => {
  const casos = declaracoes('contornos.tsx')

  it('o fixture tem o conjunto inteiro de contornos', () => {
    expect(casos.length).toBeGreaterThanOrEqual(25)
  })

  it.each(casos)('%s é acusada', (_nome, texto) => {
    const achadas = violacoesDaSuspensao([{ caminho: EM_TELA, texto }])
    expect(achadas).toHaveLength(1)
    expect(achadas[0]?.onde.startsWith(`${EM_TELA}:`)).toBe(true)
  })

  it('o regex de hoje (cenarios.md §2) não pega estes contornos: é por isso que a guarda é mais larga', () => {
    const DE_HOJE = /coordenação (suspendeu|pausou)|[Ss]uspensa pela coordenação|coordenação tiver suspendido/
    const fora = casos.filter(([, texto]) => !DE_HOJE.test(texto)).map(([nome]) => nome)
    for (const contorno of ['MAIUSCULA', 'QUEBRA_NO_JSX', 'ESPACO_DOBRADO', 'SOMA', 'MODELO_COM_A_FUNCAO_NO_MEIO', 'SEM_ACENTO', 'ESCAPE_UNICODE', 'PALAVRA_NO_MEIO', 'AO_CONTRARIO']) expect(fora, contorno).toContain(contorno)
  })

  it('o trecho acusado tem o espaço de uma palavra à outra, com a quebra de linha e o espaço dobrado do JSX', () => {
    const trechoDe = (nome: string): string | undefined => violacoesDaSuspensao([{ caminho: EM_TELA, texto: casos.find(([achado]) => achado === nome)?.[1] ?? '' }])[0]?.trecho
    expect(trechoDe('QUEBRA_NO_JSX')).toBe('coordenação suspendeu')
    expect(trechoDe('ESPACO_DOBRADO')).toBe('coordenação suspendeu')
  })

  it('a linha acusada de um JSX em várias linhas é a do elemento, e a da soma e do modelo é a da expressão', () => {
    const quebra = casos.find(([nome]) => nome === 'QUEBRA_NO_JSX')?.[1] ?? ''
    expect(onde([{ caminho: EM_TELA, texto: quebra }])).toEqual([`${EM_TELA}:2`])
    expect(onde([{ caminho: EM_TELA, texto: `// um\n// dois\nexport const x = 'A coordenação ' +\n  'suspendeu'` }])).toEqual([`${EM_TELA}:3`])
  })
})

describe('o vizinho legítimo passa', () => {
  it('o texto à própria coordenação, o selo da escola e o da Turmma, a frase de quem retoma e o fim de frase no meio não são acusados', () => {
    expect(onde([emTela('vizinhos-legitimos.tsx')])).toEqual([])
  })

  it.each(declaracoes('vizinhos-legitimos.tsx'))('%s, sozinho', (_nome, texto) => {
    expect(onde([{ caminho: EM_TELA, texto }])).toEqual([])
  })

  it('o comentário não é texto de tela: a frase dentro dele passa, e a mesma frase em texto é acusada', () => {
    expect(onde([{ caminho: EM_TELA, texto: '// A coordenação suspendeu a função.\n/** A coordenação pausou o Tutor. */\nexport const x = 1' }])).toEqual([])
    expect(onde([{ caminho: EM_TELA, texto: '// A coordenação suspendeu a função.\nexport const x = "A coordenação suspendeu a função."' }])).toEqual([`${EM_TELA}:2`])
  })
})

describe('o limite declarado: a frase montada por variável ou por join, e a mais longa que três palavras, passam', () => {
  it('a palavra numa variável e o `join` não são lidos; quem os pega é a revisão', () => {
    expect(onde([emTela('palavra-por-variavel.tsx')])).toEqual([])
  })

  it('"a coordenação" e o verbo a mais de três palavras um do outro não são acusados', () => {
    expect(onde([{ caminho: EM_TELA, texto: "export const x = 'A coordenação da nossa escola municipal suspendeu a função.'" }])).toEqual([])
    expect(onde([{ caminho: EM_TELA, texto: "export const x = 'A coordenação da nossa escola suspendeu a função.'" }])).toHaveLength(1)
  })
})

describe('a expressão que não é texto vale uma palavra no meio da frase', () => {
  const acusa = (texto: string): number => violacoesDaSuspensao([{ caminho: EM_TELA, texto }]).length

  it('o modelo de texto com três expressões no meio ainda é acusado, e com quatro já não', () => {
    expect(acusa('export const x = (a: string, b: string, c: string) => `A coordenação ${a} ${b} ${c} suspendeu a função.`')).toBe(1)
    expect(acusa('export const x = (a: string, b: string, c: string, d: string) => `A coordenação ${a} ${b} ${c} ${d} suspendeu a função.`')).toBe(0)
  })

  it.each([
    ['à esquerda de uma soma entre parênteses', "export const x = (a: string) => 'A coordenação ' + (a + ' da nossa ') + 'escola suspendeu a função.'"],
    ['à direita de uma soma entre parênteses', "export const x = (a: string) => 'A coordenação ' + (' da nossa ' + a) + ' escola suspendeu a função.'"],
  ])('a soma com a expressão %s conta uma palavra: com a palavra da frase passa de três, e não é acusada', (_lado, texto) => {
    expect(acusa(texto)).toBe(0)
    expect(acusa(texto.replace(' da nossa ', ' da '))).toBe(1)
  })

  it('o texto do JSX com a expressão no meio conta do mesmo jeito', () => {
    expect(acusa('export const x = (a: string) => <p>A coordenação {a} suspendeu a função.</p>')).toBe(1)
    expect(acusa('export const x = (a: string) => <p>A coordenação {a} da nossa escola suspendeu a função.</p>')).toBe(0)
  })
})

describe('a linha acusada é a do elemento mais fundo cujo texto atribui a suspensão', () => {
  const texto = ['export const x = (', '  <div>', '    <h1>Título</h1>', '    <p>', '      A coordenação', '      suspendeu a função.', '    </p>', '  </div>', ')'].join('\n')

  it('o `<div>` da página não leva a acusação do texto do `<p>` que está dentro dele', () => {
    expect(onde([{ caminho: EM_TELA, texto }])).toEqual([`${EM_TELA}:4`])
  })

  it('a frase partida entre dois elementos é acusada no elemento que os junta', () => {
    expect(onde([{ caminho: EM_TELA, texto: ['export const x = (', '  <div>', '    <p>A coordenação <b>suspendeu</b> a função.</p>', '  </div>', ')'].join('\n') }])).toEqual([`${EM_TELA}:3`])
  })

  it('a frase de uma soma em duas linhas é acusada uma vez só, na linha em que a soma começa, e não também na da segunda metade', () => {
    expect(onde([{ caminho: EM_TELA, texto: "export const x = 'Aviso: ' +\n  'A coordenação suspendeu a função.'" }])).toEqual([`${EM_TELA}:1`])
  })

  it('o argumento de uma chamada dentro de uma soma é a sua própria frase, e é acusado', () => {
    expect(onde([{ caminho: EM_TELA, texto: "export const x = 'Aviso: ' + mostrar('A coordenação suspendeu a função.')" }])).toEqual([`${EM_TELA}:1`])
  })

  it('o `.ts` com asserção de tipo entre colchetes é lido como TypeScript, e o `.tsx` como JSX', () => {
    expect(onde([{ caminho: 'apps/web/src/a.ts', texto: "export const f = <T>(valor: T): T => valor\nexport const y = 'A coordenação suspendeu a função.'" }])).toEqual(['apps/web/src/a.ts:2'])
    expect(onde([{ caminho: 'apps/web/src/a.tsx', texto: 'export const x = <p>A coordenação suspendeu a função.</p>' }])).toEqual(['apps/web/src/a.tsx:1'])
  })
})

describe('cada alternativa do regex tem um caso que fica vermelho sem ela', () => {
  const casa = (texto: string): boolean => ATRIBUICAO.test(texto)

  it.each([
    ['a coordenação como sujeito, com "suspend"', 'A coordenação suspendeu a função.'],
    ['a coordenação como sujeito, com "paus"', 'A coordenação pausou o Tutor.'],
    ['"suspens" e "pela coordenação"', 'Suspensa pela coordenação'],
    ['"suspend" e "pela coordenação"', 'A função foi suspendida pela coordenação.'],
    ['"paus" e "pela coordenação"', 'A função foi pausada pela coordenação.'],
    ['"pelas" e o plural', 'As funções foram suspensas pelas coordenações.'],
    ['"ao" sem til', 'A coordenacao suspendeu a função.'],
    ['"oes" sem til e sem acento', 'As coordenacoes pausaram a função.'],
    ['"ões"', 'As coordenações suspenderam a função.'],
    ['o "c" sem cedilha', 'A coordenacao pausou a função.'],
    ['a maiúscula', 'COORDENAÇÃO SUSPENDEU'],
    ['três palavras entre a coordenação e o verbo', 'A coordenação da nossa escola pausou a função.'],
    ['duas palavras entre "suspensa" e "pela coordenação"', 'Suspensa nesta escola pela coordenação'],
  ])('%s', (_alternativa, texto) => {
    expect(casa(texto)).toBe(true)
  })

  it.each([
    ['o ponto fecha a frase entre "suspensa" e "pela coordenação"', 'A classificação está suspensa. Corrigida pela coordenação'],
    ['o ponto de interrogação também', 'Está suspensa? Corrigida pela coordenação'],
    ['o ponto fecha a frase depois da coordenação', 'Fale com a coordenação. Suspende o resto?'],
    ['quatro palavras entre "suspensa" e "pela coordenação"', 'Suspensa por enquanto nesta escola pela coordenação'],
    ['o ponto no meio, entre a coordenação e o verbo', 'A coordenação da escola. suspendeu a função'],
    ['o ponto de exclamação no meio', 'Suspensa nesta! pela coordenação'],
    ['o ponto e vírgula no meio', 'Suspensa nesta; pela coordenação'],
    ['os dois-pontos no meio', 'Suspensa nesta: pela coordenação'],
    ['o ponto de interrogação no meio', 'Suspensa nesta? pela coordenação'],
    ['o ponto no meio, antes de "pela coordenação"', 'Suspensa nesta. pela coordenação'],
  ])('%s', (_limite, texto) => {
    expect(casa(texto)).toBe(false)
  })
})

describe('o teste fica de fora pelo caminho, e não pelo nome', () => {
  it.each(['apps/web/src/areas/aluno/tutor.test.ts', 'apps/web/src/areas/aluno/Tutor.test.tsx', 'apps/web/src/areas/aluno/tutor.spec.tsx', 'apps/web/src/areas/aluno/test/ajuda.tsx', 'apps/web/src/__fixtures__/rede.tsx'])('%s não é lido', (caminho) => {
    expect(onde([emTela('ocorrencias-de-hoje.tsx', caminho)])).toEqual([])
  })

  it('o arquivo de nome "teste" que não é teste segue lido: `teste-da-pausa.tsx` é acusado', () => {
    const caminho = 'apps/web/src/areas/aluno/teste-da-pausa.tsx'
    expect(onde([emTela('contornos.tsx', caminho)]).length).toBeGreaterThan(20)
    expect(onde([emTela('ocorrencias-de-hoje.tsx', 'apps/web/src/areas/aluno/tutor.testes.tsx')]).length).toBe(11)
  })

  it('só `apps/web/src` é lido: o resto do repositório tem o dele (a API e o `shared` não são tela)', () => {
    expect(onde([emTela('ocorrencias-de-hoje.tsx', 'apps/web/dist/tela.tsx'), emTela('ocorrencias-de-hoje.tsx', 'packages/shared/src/mensagens.tsx'), emTela('ocorrencias-de-hoje.tsx', 'apps/api/src/aviso.tsx')])).toEqual([])
    expect(onde([emTela('ocorrencias-de-hoje.tsx', 'apps/web/src/main.tsx')]).length).toBe(11)
  })

  it('a lista dos lidos é a mesma que a das acusações', () => {
    const arquivos = [emTela('ocorrencias-de-hoje.tsx'), emTela('ocorrencias-de-hoje.tsx', 'apps/web/src/a.test.tsx'), emTela('ocorrencias-de-hoje.tsx', 'packages/shared/src/a.ts')]
    expect(arquivosLidos(arquivos).map((arquivo) => arquivo.caminho)).toEqual([EM_TELA])
  })
})

describe('o alvo some', () => {
  it('com um .ts de código em apps/web/src, nada sumiu', () => {
    expect(alvosQueSumiram(raizCom({ [`${PASTA_DA_WEB}main.tsx`]: 'export {}' }))).toEqual([])
    expect(alvosQueSumiram(raizCom({ [`${PASTA_DA_WEB}areas/aviso.ts`]: 'export {}' }))).toEqual([])
  })

  it.each([
    ['a pasta ausente', {}],
    ['só teste', { [`${PASTA_DA_WEB}a.test.ts`]: 'export {}', [`${PASTA_DA_WEB}test/b.ts`]: 'export {}', [`${PASTA_DA_WEB}__fixtures__/c.tsx`]: 'export {}' }],
    ['só o que não é código', { [`${PASTA_DA_WEB}notas.md`]: 'sem código', [`${PASTA_DA_WEB}estilo.css`]: 'a {}' }],
    ['o código fora de apps/web/src', { 'apps/web/main.ts': 'export {}', 'apps/api/src/a.ts': 'export {}' }],
  ])('%s reprova, sem lançar: o alvo não existe', (_caso, arquivos) => {
    const raiz = raizCom(arquivos)
    expect(() => alvosQueSumiram(raiz)).not.toThrow()
    expect(alvosQueSumiram(raiz)).toEqual([PASTA_DA_WEB])
  })
})

describe('a leitura alcança apps/web/src inteiro', () => {
  it('todo .ts e .tsx, em qualquer profundidade, e nada de outra pasta', () => {
    const texto = "export const x = 'A coordenação suspendeu a função.'"
    const raiz = raizCom({
      [`${PASTA_DA_WEB}a.ts`]: texto,
      [`${PASTA_DA_WEB}areas/professor/b.tsx`]: texto,
      [`${PASTA_DA_WEB}areas/professor/comum/fundo/c.ts`]: texto,
      [`${PASTA_DA_WEB}notas.md`]: texto,
      'apps/web/vite.config.ts': texto,
      'packages/shared/src/d.ts': texto,
    })
    const lidos = lerFontesDaWeb(raiz).map((arquivo) => arquivo.caminho).sort()
    expect(lidos).toEqual([`${PASTA_DA_WEB}a.ts`, `${PASTA_DA_WEB}areas/professor/b.tsx`, `${PASTA_DA_WEB}areas/professor/comum/fundo/c.ts`])
    expect(onde(lerFontesDaWeb(raiz)).sort()).toEqual(lidos.map((caminho) => `${caminho}:1`))
  })
})

describe('o repositório de verdade', () => {
  it('nenhum texto de apps/web/src, fora os testes, atribui a suspensão à coordenação', () => {
    const arquivos = lerFontesDaWeb(raizRepositorio)
    // A lista vazia não é "nada a cobrar": é a leitura que não achou os arquivos.
    expect(arquivosLidos(arquivos).length).toBeGreaterThan(300)
    expect(violacoesDaSuspensao(arquivos)).toEqual([])
  })

  it('o alvo está onde a guarda espera', () => {
    expect(alvosQueSumiram(raizRepositorio)).toEqual([])
  })
})
