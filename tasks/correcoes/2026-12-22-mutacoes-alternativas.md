# Correção — o `--faltando` vê uma expressão regular ou uma lista de palavras como uma linha só, e nada lista a alternativa que ficou sem bloco

**Origem:** retro da F6f, M1 (`tasks/prd-assistente-e-papel-na-discursiva/retro.md`, causa 1), aprovada pelo Joaquim em 16/12; item do `TODO.md`, antes da primeira tarefa da F7 que toca `propor-ferramenta.ts`
**Subagentes obrigatórios:** `test-engineer`, `revisor-geral`, `tenancy-guardian`, `privacy-guardian`

## Sintoma
`node tools/processo/mutacoes.ts --alternativas <documento>` não existe: o comando sai 0 sem imprimir nada. Na F6f, o `test-engineer`
reprovou sete vezes por alternativa de expressão regular ou palavra de lista sem caso que ficasse vermelho sem ela.

## Fora desta correção
nada

## Causa
O `--faltando` trabalha por linha: a expressão regular é um operador da linha (`regex`), e um bloco que cite a linha a tira da lista,
com todas as alternativas dela. A lista de palavras (`as const`, `'…'.split(' ')`) nem condição é. A conferência por alternativa era
uma sonda à mão (`executar-task`).

## Teste que reproduz
`tools/processo/mutacoes.test.ts` › "o comando lista as alternativas e as palavras sem bloco, e sai 0": vermelho antes (saída vazia,
`expected '' to contain 'packages/core/src/guarda.ts:1  PEDE …'`), verde depois.

## Correção
`node tools/processo/mutacoes.ts --alternativas <documento>`. Para os arquivos que o diff tocou, lê pela árvore do TypeScript cada
expressão regular e cada lista de palavras, aplica cada bloco do documento ao fonte e lista o item que nenhum bloco **remove**: o fonte
mutado tem de ser o de antes menos aquele ramo, sem nada reescrito (`conceitos?` trocado por `conceito` não conta, e a expressão trocada
inteira não prova alternativa nenhuma). Só informa. A leitura mora em `tools/processo/alternativas.ts`, e não
em `mutacoes.ts`, porque o supervisor da corrida roda uma cópia deste fora da pasta, que só importa `node:`.

Além do `as const` que o `TODO.md` nomeia, são lidos `'…'.split(' ')`, o `flatMap` com `split` e o `[…].join('|')`: é como as listas da
D55 estão escritas em `propor-ferramenta.ts` (as palavras `Mar`, `Primavera`, `Rio` e `Cabo`, que reprovaram na F6f, são de um `split`).
O que não é visto está no cabeçalho do módulo. O item da guarda por lista em `executar-task` passa a citar a opção, e o item do `TODO.md`
foi marcado.

Rodada sobre o próprio diff, a opção achou um defeito da primeira escrita: a alternativa que traz dentro um item de mesmo texto que um
irmão nunca saía da lista. Caso "o que está dentro do item sai com ele".

Rodada 1 (`test-engineer`): o bloco que só alterava a alternativa contava como se a tirasse. Cada ramo passou a ser comparado pelo
esqueleto (o texto sem o que está dentro dos grupos dele), e o `${…}` que traz lista dentro ficava vazio no esqueleto. Casos "o bloco que
reescreve não tira". O esqueleto deixou de ser o que se compara na rodada 2.

Rodada 2 (`test-engineer`): a comparação por lista de esqueletos não sabia de qual lugar o item saiu, e o item de dentro de um grupo se
confundia com o de topo de mesmo texto; agora o arquivo vira uma forma, e o item sai quando ela é a de antes sem o trecho dele. Com isso
a flag, a ordem, a outra linha e a função do `flatMap` mudadas junto também não contam, e o `${…}` e o elemento com lista dentro saem com
o ramo em que estão. Casos "o item de dentro de um grupo e o de topo de mesmo texto são dois", "o item repetido precisa de um bloco para
cada lugar" (no lugar do caso que fixava a contagem dividida) e "o bloco que tira o item e muda mais alguma coisa não conta".

## Mutações

--faltando: 68 linhas (88 blocos, 4 motivos)

- `pilha.at(-1) ?? raiz`: só para o tipo; a pilha nunca fica vazia, porque o fecho só tira quando há mais de um
- `DAS_CHAMADAS.get(…) ?? null`: só para o tipo; sem leitor do método, `undefined` e `null` são a mesma ausência
- `CONFERENCIAS.get(process.argv[2] ?? '')`: `get(undefined)` e `get('')` não acham nada, do mesmo jeito
- `process.argv[2] ?? ''` na linha do uso: só para o tipo; há conferência, logo há o argumento

```mutacao
arquivo: tools/processo/alternativas.ts
teste: tools/processo/mutacoes.test.ts › a alternativa de topo: o escape não é barra nem grupo
- const PECA = /\\.|\[(?:\\.|[^\\\]])*\]|\$\{(?:[^{}]|\{[^{}]*\})*\}|\((?:\?(?:[:=!]|<[=!]|<[^>]*>))?|[^]/g
+ const PECA = /\[(?:\\.|[^\\\]])*\]|\$\{(?:[^{}]|\{[^{}]*\})*\}|\((?:\?(?:[:=!]|<[=!]|<[^>]*>))?|[^]/g
```

```mutacao
arquivo: tools/processo/alternativas.ts
teste: tools/processo/mutacoes.test.ts › a alternativa de topo: a classe não é cortada
- const PECA = /\\.|\[(?:\\.|[^\\\]])*\]|\$\{(?:[^{}]|\{[^{}]*\})*\}|\((?:\?(?:[:=!]|<[=!]|<[^>]*>))?|[^]/g
+ const PECA = /\\.|\$\{(?:[^{}]|\{[^{}]*\})*\}|\((?:\?(?:[:=!]|<[=!]|<[^>]*>))?|[^]/g
```

```mutacao
arquivo: tools/processo/alternativas.ts
teste: tools/processo/mutacoes.test.ts › a interpolação vale inteira
- const PECA = /\\.|\[(?:\\.|[^\\\]])*\]|\$\{(?:[^{}]|\{[^{}]*\})*\}|\((?:\?(?:[:=!]|<[=!]|<[^>]*>))?|[^]/g
+ const PECA = /\\.|\[(?:\\.|[^\\\]])*\]|\((?:\?(?:[:=!]|<[=!]|<[^>]*>))?|[^]/g
```

```mutacao
arquivo: tools/processo/alternativas.ts
teste: tools/processo/mutacoes.test.ts › a alternativa de topo: os prefixos de grupo não entram no item
- const PECA = /\\.|\[(?:\\.|[^\\\]])*\]|\$\{(?:[^{}]|\{[^{}]*\})*\}|\((?:\?(?:[:=!]|<[=!]|<[^>]*>))?|[^]/g
+ const PECA = /\\.|\[(?:\\.|[^\\\]])*\]|\$\{(?:[^{}]|\{[^{}]*\})*\}|[^]/g
```

```mutacao
arquivo: tools/processo/alternativas.ts
teste: tools/processo/mutacoes.test.ts › a alternativa de topo: a raiz
- const PECA = /\\.|\[(?:\\.|[^\\\]])*\]|\$\{(?:[^{}]|\{[^{}]*\})*\}|\((?:\?(?:[:=!]|<[=!]|<[^>]*>))?|[^]/g
+ const PECA = /\\.|\[(?:\\.|[^\\\]])*\]|\$\{(?:[^{}]|\{[^{}]*\})*\}|\((?:\?(?:[:=!]|<[=!]|<[^>]*>))?/g
```

```mutacao
arquivo: tools/processo/alternativas.ts
teste: tools/processo/mutacoes.test.ts › lê a expressão literal e o texto passado ao construtor RegExp
- if (ts.isRegularExpressionLiteral(no)) return no.text.slice(1, no.text.lastIndexOf('/'))
+ if (false) return no.text.slice(1, no.text.lastIndexOf('/'))
```

```mutacao
arquivo: tools/processo/alternativas.ts
teste: tools/processo/mutacoes.test.ts › a alternativa de topo: a raiz
- if (ts.isTaggedTemplateExpression(no) && no.tag.getText() === 'String.raw') return semAsCascas(no.template)
+ if (no.tag.getText() === 'String.raw') return semAsCascas(no.template)
```

```mutacao
arquivo: tools/processo/alternativas.ts
teste: tools/processo/mutacoes.test.ts › o texto que não vira expressão não é lido
falha: toEqual([])
- if (ts.isTaggedTemplateExpression(no) && no.tag.getText() === 'String.raw') return semAsCascas(no.template)
+ if (ts.isTaggedTemplateExpression(no)) return semAsCascas(no.template)
```

```mutacao
arquivo: tools/processo/alternativas.ts
teste: tools/processo/mutacoes.test.ts › o texto que não vira expressão não é lido
falha: toEqual([])
- if (emRegExp && (ts.isStringLiteralLike(no) || ts.isTemplateExpression(no))) return semAsCascas(no).replaceAll('\\\\', '\\')
+ if ((ts.isStringLiteralLike(no) || ts.isTemplateExpression(no))) return semAsCascas(no).replaceAll('\\\\', '\\')
```

```mutacao
arquivo: tools/processo/alternativas.ts
teste: tools/processo/mutacoes.test.ts › lê a expressão literal e o texto passado ao construtor RegExp
- if (emRegExp && (ts.isStringLiteralLike(no) || ts.isTemplateExpression(no))) return semAsCascas(no).replaceAll('\\\\', '\\')
+ if (emRegExp) return semAsCascas(no).replaceAll('\\\\', '\\')
```

```mutacao
arquivo: tools/processo/alternativas.ts
teste: tools/processo/mutacoes.test.ts › lê a expressão literal e o texto passado ao construtor RegExp
- if (emRegExp && (ts.isStringLiteralLike(no) || ts.isTemplateExpression(no))) return semAsCascas(no).replaceAll('\\\\', '\\')
+ if (emRegExp && ts.isTemplateExpression(no)) return semAsCascas(no).replaceAll('\\\\', '\\')
```

```mutacao
arquivo: tools/processo/alternativas.ts
teste: tools/processo/mutacoes.test.ts › lê a expressão literal e o texto passado ao construtor RegExp
- if (emRegExp && (ts.isStringLiteralLike(no) || ts.isTemplateExpression(no))) return semAsCascas(no).replaceAll('\\\\', '\\')
+ if (emRegExp && ts.isStringLiteralLike(no)) return semAsCascas(no).replaceAll('\\\\', '\\')
```

```mutacao
arquivo: tools/processo/alternativas.ts
teste: tools/processo/mutacoes.test.ts › o que está dentro de um elemento ou de uma interpolação também é lido
- const modelo = ts.isTaggedTemplateExpression(no) ? no.template : no
+ const modelo = no
```

```mutacao
arquivo: tools/processo/alternativas.ts
teste: tools/processo/mutacoes.test.ts › a alternativa de topo: a raiz
- return ts.isTemplateExpression(modelo) ? modelo.templateSpans.map((trecho) => trecho.expression) : []
+ return (modelo as ts.TemplateExpression).templateSpans.map((trecho) => trecho.expression)
```

```mutacao
arquivo: tools/processo/alternativas.ts
teste: tools/processo/mutacoes.test.ts › o array unido por barra
- const alvo = ts.isPropertyAccessExpression(elemento) && elemento.name.text === 'source' ? elemento.expression : elemento
+ const alvo = elemento.name.text === 'source' ? elemento.expression : elemento
```

```mutacao
arquivo: tools/processo/alternativas.ts
teste: tools/processo/mutacoes.test.ts › o elemento que é outra propriedade
- const alvo = ts.isPropertyAccessExpression(elemento) && elemento.name.text === 'source' ? elemento.expression : elemento
+ const alvo = ts.isPropertyAccessExpression(elemento) ? elemento.expression : elemento
```

```mutacao
arquivo: tools/processo/alternativas.ts
teste: tools/processo/mutacoes.test.ts › o texto que não vira expressão não é lido
- if (!ts.isArrayLiteralExpression(no)) return null
+ if (false) return null
```

```mutacao
arquivo: tools/processo/alternativas.ts
teste: tools/processo/mutacoes.test.ts › o texto que não vira expressão não é lido
falha: toEqual([])
- return textos.length === no.elements.length ? textos.map((texto) => texto.text) : null
+ return textos.map((texto) => texto.text)
```

```mutacao
arquivo: tools/processo/alternativas.ts
teste: tools/processo/mutacoes.test.ts › o texto que não vira expressão não é lido
- const textoDe = (no: ts.Node | undefined): string | null => (no !== undefined && ts.isStringLiteralLike(no) ? no.text : null)
+ const textoDe = (no: ts.Node | undefined): string | null => (ts.isStringLiteralLike(no) ? no.text : null)
```

```mutacao
arquivo: tools/processo/alternativas.ts
teste: tools/processo/mutacoes.test.ts › o texto que não vira expressão não é lido
- const textoDe = (no: ts.Node | undefined): string | null => (no !== undefined && ts.isStringLiteralLike(no) ? no.text : null)
+ const textoDe = (no: ts.Node | undefined): string | null => (no !== undefined ? (no as ts.StringLiteral).text : null)
```

```mutacao
arquivo: tools/processo/alternativas.ts
teste: tools/processo/mutacoes.test.ts › o texto que não vira expressão não é lido
falha: toEqual([])
- if (textoDe(argumento) !== '|' || !ts.isArrayLiteralExpression(objeto)) return null
+ if (!ts.isArrayLiteralExpression(objeto)) return null
```

```mutacao
arquivo: tools/processo/alternativas.ts
teste: tools/processo/mutacoes.test.ts › o texto que não vira expressão não é lido
- if (textoDe(argumento) !== '|' || !ts.isArrayLiteralExpression(objeto)) return null
+ if (textoDe(argumento) !== '|') return null
```

```mutacao
arquivo: tools/processo/alternativas.ts
teste: tools/processo/mutacoes.test.ts › o texto que não vira expressão não é lido
- return texto === null || textoDe(argumento) !== ' ' ? null : palavras(texto.split(' '))
+ return textoDe(argumento) !== ' ' ? null : palavras(texto!.split(' '))
```

```mutacao
arquivo: tools/processo/alternativas.ts
teste: tools/processo/mutacoes.test.ts › o texto que não vira expressão não é lido
falha: toEqual([])
- return texto === null || textoDe(argumento) !== ' ' ? null : palavras(texto.split(' '))
+ return texto === null ? null : palavras(texto.split(' '))
```

```mutacao
arquivo: tools/processo/alternativas.ts
teste: tools/processo/mutacoes.test.ts › o texto que não vira expressão não é lido
falha: toEqual([])
- const textos = argumento?.getText().includes(".split(' ')") ? textosDe(objeto) : null
+ const textos = textosDe(objeto)
```

```mutacao
arquivo: tools/processo/alternativas.ts
teste: tools/processo/mutacoes.test.ts › o texto que não vira expressão não é lido
- const textos = ts.isAsExpression(no) && no.type.getText() === 'const' ? textosDe(no.expression) : null
+ const textos = no.type.getText() === 'const' ? textosDe(no.expression) : null
```

```mutacao
arquivo: tools/processo/alternativas.ts
teste: tools/processo/mutacoes.test.ts › o texto que não vira expressão não é lido
falha: toEqual([])
- const textos = ts.isAsExpression(no) && no.type.getText() === 'const' ? textosDe(no.expression) : null
+ const textos = ts.isAsExpression(no) ? textosDe(no.expression) : null
```

```mutacao
arquivo: tools/processo/alternativas.ts
teste: tools/processo/mutacoes.test.ts › lê o as const de textos
- return textos === null ? daChamada(no) : palavras(textos)
+ return daChamada(no)
```

```mutacao
arquivo: tools/processo/alternativas.ts
teste: tools/processo/mutacoes.test.ts › o nome é o da declaração mais próxima
- const declara = ts.isVariableDeclaration(no) || ts.isFunctionDeclaration(no) || ts.isPropertyAssignment(no) || ts.isMethodDeclaration(no)
+ const declara = ts.isFunctionDeclaration(no) || ts.isPropertyAssignment(no) || ts.isMethodDeclaration(no)
```

```mutacao
arquivo: tools/processo/alternativas.ts
teste: tools/processo/mutacoes.test.ts › o nome é o da declaração mais próxima
- const declara = ts.isVariableDeclaration(no) || ts.isFunctionDeclaration(no) || ts.isPropertyAssignment(no) || ts.isMethodDeclaration(no)
+ const declara = ts.isVariableDeclaration(no) || ts.isPropertyAssignment(no) || ts.isMethodDeclaration(no)
```

```mutacao
arquivo: tools/processo/alternativas.ts
teste: tools/processo/mutacoes.test.ts › o nome é o da declaração mais próxima
- const declara = ts.isVariableDeclaration(no) || ts.isFunctionDeclaration(no) || ts.isPropertyAssignment(no) || ts.isMethodDeclaration(no)
+ const declara = ts.isVariableDeclaration(no) || ts.isFunctionDeclaration(no) || ts.isMethodDeclaration(no)
```

```mutacao
arquivo: tools/processo/alternativas.ts
teste: tools/processo/mutacoes.test.ts › o nome é o da declaração mais próxima
- const declara = ts.isVariableDeclaration(no) || ts.isFunctionDeclaration(no) || ts.isPropertyAssignment(no) || ts.isMethodDeclaration(no)
+ const declara = ts.isVariableDeclaration(no) || ts.isFunctionDeclaration(no) || ts.isPropertyAssignment(no)
```

```mutacao
arquivo: tools/processo/alternativas.ts
teste: tools/processo/mutacoes.test.ts › o nome é o da declaração mais próxima
- return declara && no.name ? no.name.getText() : null
+ return no.name ? no.name.getText() : null
```

```mutacao
arquivo: tools/processo/alternativas.ts
teste: tools/processo/mutacoes.test.ts › o nome é o da declaração mais próxima
- return declara && no.name ? no.name.getText() : null
+ return declara ? (no as ts.FunctionDeclaration).name!.getText() : null
```

```mutacao
arquivo: tools/processo/alternativas.ts
teste: tools/processo/mutacoes.test.ts › a alternativa de topo: a raiz
- if (!ts.isCallExpression(no) || !ts.isPropertyAccessExpression(no.expression)) return null
+ if (!ts.isPropertyAccessExpression(no.expression)) return null
```

```mutacao
arquivo: tools/processo/alternativas.ts
teste: tools/processo/mutacoes.test.ts › o texto que não vira expressão não é lido
- if (!ts.isCallExpression(no) || !ts.isPropertyAccessExpression(no.expression)) return null
+ if (!ts.isCallExpression(no)) return null
```

```mutacao
arquivo: tools/processo/alternativas.ts
teste: tools/processo/mutacoes.test.ts › lê a expressão literal e o texto passado ao construtor RegExp
- if (!ts.isNewExpression(no) && !ts.isCallExpression(no)) return false
+ if (!ts.isCallExpression(no)) return false
```

```mutacao
arquivo: tools/processo/alternativas.ts
teste: tools/processo/mutacoes.test.ts › lê a expressão literal e o texto passado ao construtor RegExp
- if (!ts.isNewExpression(no) && !ts.isCallExpression(no)) return false
+ if (!ts.isNewExpression(no)) return false
```

```mutacao
arquivo: tools/processo/alternativas.ts
teste: tools/processo/mutacoes.test.ts › o texto que não vira expressão não é lido
falha: toEqual([])
- return no.expression.getText() === 'RegExp'
+ return true
```

```mutacao
arquivo: tools/processo/alternativas.ts
teste: tools/processo/mutacoes.test.ts › a alternativa de topo: a raiz
- const dentroDe = nomeDeclarado(no) ?? nome
+ const dentroDe = nome
```

```mutacao
arquivo: tools/processo/alternativas.ts
teste: tools/processo/mutacoes.test.ts › lê a expressão literal e o texto passado ao construtor RegExp
- const abaixo = emRegExp || ehRegExp(no)
+ const abaixo = ehRegExp(no)
```

```mutacao
arquivo: tools/processo/alternativas.ts
teste: tools/processo/mutacoes.test.ts › lê a expressão literal e o texto passado ao construtor RegExp
- const abaixo = emRegExp || ehRegExp(no)
+ const abaixo = emRegExp
```

```mutacao
arquivo: tools/processo/alternativas.ts
teste: tools/processo/mutacoes.test.ts › a lista entra quando qualquer linha dela é nova
falha: toEqual([])
- .filter(({ de, ate }) => [...tocadas].some((linha) => linha >= de && linha <= ate))
+ .filter(({ de, ate }) => [...tocadas].some((linha) => linha <= ate))
```

```mutacao
arquivo: tools/processo/alternativas.ts
teste: tools/processo/mutacoes.test.ts › a lista entra quando qualquer linha dela é nova
falha: toEqual([])
- .filter(({ de, ate }) => [...tocadas].some((linha) => linha >= de && linha <= ate))
+ .filter(({ de, ate }) => [...tocadas].some((linha) => linha >= de))
```

```mutacao
arquivo: tools/processo/alternativas.ts
teste: tools/processo/mutacoes.test.ts › o relatório soma os itens
- if (listas.length === 0) return `Nenhuma alternativa nem palavra de lista que o diff tocou fica sem bloco em ${documento}.\n`
+ if (false) return `Nenhuma alternativa nem palavra de lista que o diff tocou fica sem bloco em ${documento}.\n`
```

```mutacao
arquivo: tools/processo/mutacoes.ts
teste: tools/processo/mutacoes.test.ts › o bloco de outro arquivo e o bloco que não se aplica não tiram nada
falha: not.toContain('estilo.css')
- if (/\.[cm]?[jt]sx?$/.test(arquivo)) tocadas.set(arquivo, (tocadas.get(arquivo) ?? new Set<number>()).add(linha))
+ tocadas.set(arquivo, (tocadas.get(arquivo) ?? new Set<number>()).add(linha))
```

```mutacao
arquivo: tools/processo/mutacoes.ts
teste: tools/processo/mutacoes.test.ts › o comando lista as alternativas e as palavras sem bloco
- if (/\.[cm]?[jt]sx?$/.test(arquivo)) tocadas.set(arquivo, (tocadas.get(arquivo) ?? new Set<number>()).add(linha))
+ if (/\.[cm]?[jt]sx?$/.test(arquivo)) tocadas.set(arquivo, new Set<number>().add(linha))
```

```mutacao
arquivo: tools/processo/mutacoes.ts
teste: tools/processo/mutacoes.test.ts › o bloco de outro arquivo e o bloco que não se aplica não tiram nada
- .filter((mutacao) => mutacao.arquivo === arquivo)
+ .filter(() => true)
```

```mutacao
arquivo: tools/processo/mutacoes.ts
teste: tools/processo/mutacoes.test.ts › o bloco de outro arquivo e o bloco que não se aplica não tiram nada
- return 'mutado' in aplicada ? [aplicada.mutado] : []
+ return [(aplicada as { mutado: string }).mutado]
```

```mutacao
arquivo: tools/processo/mutacoes.ts
teste: tools/processo/mutacoes.test.ts › rodado sem --faltando, o módulo não faz nada
- if (conferencia && resolve(process.argv[1] ?? '') === fileURLToPath(import.meta.url)) {
+ if (resolve(process.argv[1] ?? '') === fileURLToPath(import.meta.url)) {
```

```mutacao
arquivo: tools/processo/mutacoes.ts
teste: tools/processo/mutacoes.test.ts › importado por outro script, o módulo não roda o --faltando
falha: expect(saida.stdout).toBe('')
- if (conferencia && resolve(process.argv[1] ?? '') === fileURLToPath(import.meta.url)) {
+ if (conferencia) {
```

```mutacao
arquivo: tools/processo/alternativas.ts
teste: tools/processo/mutacoes.test.ts › a alternativa de topo: o escape dentro da classe
- const PECA = /\\.|\[(?:\\.|[^\\\]])*\]|\$\{(?:[^{}]|\{[^{}]*\})*\}|\((?:\?(?:[:=!]|<[=!]|<[^>]*>))?|[^]/g
+ const PECA = /\\.|\[[^\\\]]*\]|\$\{(?:[^{}]|\{[^{}]*\})*\}|\((?:\?(?:[:=!]|<[=!]|<[^>]*>))?|[^]/g
```

```mutacao
arquivo: tools/processo/alternativas.ts
teste: tools/processo/mutacoes.test.ts › a interpolação com chaves dentro vale inteira
- const PECA = /\\.|\[(?:\\.|[^\\\]])*\]|\$\{(?:[^{}]|\{[^{}]*\})*\}|\((?:\?(?:[:=!]|<[=!]|<[^>]*>))?|[^]/g
+ const PECA = /\\.|\[(?:\\.|[^\\\]])*\]|\$\{(?:[^{}])*\}|\((?:\?(?:[:=!]|<[=!]|<[^>]*>))?|[^]/g
```

```mutacao
arquivo: tools/processo/alternativas.ts
teste: tools/processo/mutacoes.test.ts › a alternativa de topo: o grupo que o fragmento deixa aberto
- while (pilha.length > 1) fechar(padrao.length)
```

```mutacao
arquivo: tools/processo/alternativas.ts
teste: tools/processo/mutacoes.test.ts › lê a expressão literal e o texto passado ao construtor RegExp
- if (emRegExp && (ts.isStringLiteralLike(no) || ts.isTemplateExpression(no))) return semAsCascas(no).replaceAll('\\\\', '\\')
+ if (emRegExp && (ts.isStringLiteralLike(no) || ts.isTemplateExpression(no))) return semAsCascas(no)
```

```mutacao
arquivo: tools/processo/alternativas.ts
teste: tools/processo/mutacoes.test.ts › o item repetido aparece uma vez
- return { arquivo, linha: de, nome, itens: [...new Set(semBloco.map((ramo) => ramo.texto))] }
+ return { arquivo, linha: de, nome, itens: semBloco.map((ramo) => ramo.texto) }
```

```mutacao
arquivo: tools/processo/mutacoes.ts
teste: tools/processo/mutacoes.test.ts › o comando lê a árvore de CLAUDE_PROJECT_DIR
- const raizDaArvore = process.env['CLAUDE_PROJECT_DIR'] ?? process.cwd()
+ const raizDaArvore = process.cwd()
```

```mutacao
arquivo: tools/processo/alternativas.ts
teste: tools/processo/mutacoes.test.ts › a alternativa de topo: a raiz
- if (peca === '|') {
+ if (peca === '§') {
```

```mutacao
arquivo: tools/processo/alternativas.ts
teste: tools/processo/mutacoes.test.ts › a alternativa de topo: o grupo que envolve tudo
- if (peca === ')' && pilha.length > 1) fechar(index)
+ if (pilha.length > 1) fechar(index)
```

```mutacao
arquivo: tools/processo/alternativas.ts
teste: tools/processo/mutacoes.test.ts › a alternativa de topo: o fecho sem abertura é texto
- if (peca === ')' && pilha.length > 1) fechar(index)
+ if (peca === ')') fechar(index)
```

```mutacao
arquivo: tools/processo/alternativas.ts
teste: tools/processo/mutacoes.test.ts › a alternativa de topo: os prefixos de grupo não entram no item
- if (peca.startsWith('(')) pilha.push(abrir(index + peca.length))
+ if (peca === '(') pilha.push(abrir(index + peca.length))
```

```mutacao
arquivo: tools/processo/alternativas.ts
teste: tools/processo/mutacoes.test.ts › a alternativa de topo: o grupo que envolve tudo
- const doTopo = (grupo: Grupo): Grupo => (grupo.length >= 2 ? grupo.filter((ramo) => ramo.texto !== '') : grupo.flatMap((ramo) => ramo.grupos.flatMap(doTopo)))
+ const doTopo = (grupo: Grupo): Grupo => (true ? grupo.filter((ramo) => ramo.texto !== '') : grupo.flatMap((ramo) => ramo.grupos.flatMap(doTopo)))
```

```mutacao
arquivo: tools/processo/alternativas.ts
teste: tools/processo/mutacoes.test.ts › a alternativa de topo: a alternativa vazia não é item
- const doTopo = (grupo: Grupo): Grupo => (grupo.length >= 2 ? grupo.filter((ramo) => ramo.texto !== '') : grupo.flatMap((ramo) => ramo.grupos.flatMap(doTopo)))
+ const doTopo = (grupo: Grupo): Grupo => (grupo.length >= 2 ? grupo : grupo.flatMap((ramo) => ramo.grupos.flatMap(doTopo)))
```

```mutacao
arquivo: tools/processo/alternativas.ts
teste: tools/processo/mutacoes.test.ts › o bloco que tira um item e deixa os outros o tira da lista
- .filter((lista) => lista.itens.length > 0)
+ .filter(() => true)
```

```mutacao
arquivo: tools/processo/alternativas.ts
teste: tools/processo/mutacoes.test.ts › a lista dentro de um elemento opaco ou de um modelo sai com o bloco que a tira
- if (expressao >= 0) atual().dentro.push(...restante.splice(expressao, 1))
+ if (true) atual().dentro.push(...restante.splice(expressao, 1))
```

```mutacao
arquivo: tools/processo/alternativas.ts
teste: tools/processo/mutacoes.test.ts › a expressão dentro da interpolação de um elemento também é lida
- const expressao = restante.findIndex((no) => `\${${no.getText()}}` === peca)
+ const expressao = restante.findIndex(() => true)
```

```mutacao
arquivo: tools/processo/alternativas.ts
teste: tools/processo/mutacoes.test.ts › a lista dentro de um elemento opaco ou de um modelo sai com o bloco que a tira
- atual().esqueleto += expressao >= 0 ? '${}' : peca
+ atual().esqueleto += peca
```

```mutacao
arquivo: tools/processo/alternativas.ts
teste: tools/processo/mutacoes.test.ts › o bloco que reescreve não tira: o cifrão com quantificador
- atual().esqueleto += expressao >= 0 ? '${}' : peca
+ atual().esqueleto += peca.startsWith('${') ? '${}' : peca
```

```mutacao
arquivo: tools/processo/alternativas.ts
teste: tools/processo/mutacoes.test.ts › o que está dentro de um elemento ou de uma interpolação também é lido
- aberto.ramos.push(novoRamo(padrao.slice(aberto.inicio, ate), aberto.esqueleto, aberto.grupos, aberto.dentro))
+ aberto.ramos.push(novoRamo(padrao.slice(aberto.inicio, ate), aberto.esqueleto, aberto.grupos, []))
```

```mutacao
arquivo: tools/processo/alternativas.ts
teste: tools/processo/mutacoes.test.ts › dentro de uma classe também é lida
- return { grupo: raiz.ramos, restante }
+ return { grupo: raiz.ramos, restante: [] }
```

```mutacao
arquivo: tools/processo/alternativas.ts
teste: tools/processo/mutacoes.test.ts › o array unido por barra
- if (padrao !== null) return doPadrao(padrao, expressoesDoModelo(alvo))
+ if (false) return doPadrao(padrao, expressoesDoModelo(alvo))
```

```mutacao
arquivo: tools/processo/alternativas.ts
teste: tools/processo/mutacoes.test.ts › a expressão dentro da interpolação de um elemento também é lida
- if (padrao !== null) return doPadrao(padrao, expressoesDoModelo(alvo))
+ if (padrao !== null) return doPadrao(padrao, [])
```

```mutacao
arquivo: tools/processo/alternativas.ts
teste: tools/processo/mutacoes.test.ts › a alternativa de topo: a raiz
- if (padrao !== null) return doPadrao(padrao, expressoesDoModelo(no))
+ if (false) return doPadrao(padrao, expressoesDoModelo(no))
```

```mutacao
arquivo: tools/processo/alternativas.ts
teste: tools/processo/mutacoes.test.ts › o que está dentro de um elemento ou de uma interpolação também é lido
- return { grupo: [novoRamo(elemento.getText(), '${}', [], [elemento])], restante: [] }
+ return { grupo: [novoRamo(elemento.getText(), elemento.getText(), [], [])], restante: [] }
```

```mutacao
arquivo: tools/processo/alternativas.ts
teste: tools/processo/mutacoes.test.ts › o espaço dobrado não é palavra
- const palavras = (textos: string[], restante: ts.Node[] = []): ListaDoNo => ({ grupo: textos.filter((palavra) => palavra !== '').map((palavra) => novoRamo(palavra, palavra, [], [])), restante })
+ const palavras = (textos: string[], restante: ts.Node[] = []): ListaDoNo => ({ grupo: textos.map((palavra) => novoRamo(palavra, palavra, [], [])), restante })
```

```mutacao
arquivo: tools/processo/alternativas.ts
teste: tools/processo/mutacoes.test.ts › o texto que não vira expressão não é lido
- return textos === null ? null : palavras(textos.flatMap((texto) => texto.split(' ')), argumento && [argumento])
+ return palavras(textos.flatMap((texto) => texto.split(' ')), argumento && [argumento])
```

```mutacao
arquivo: tools/processo/alternativas.ts
teste: tools/processo/mutacoes.test.ts › o bloco que tira o item e muda mais alguma coisa não conta: a função do flatMap
- return textos === null ? null : palavras(textos.flatMap((texto) => texto.split(' ')), argumento && [argumento])
+ return textos === null ? null : palavras(textos.flatMap((texto) => texto.split(' ')))
```

```mutacao
arquivo: tools/processo/alternativas.ts
teste: tools/processo/mutacoes.test.ts › o array unido por barra
- const filhos = achada?.restante ?? no.getChildren()
+ const filhos = no.getChildren()
```

```mutacao
arquivo: tools/processo/alternativas.ts
teste: tools/processo/mutacoes.test.ts › a alternativa de topo: a raiz
- if (achada) {
+ if (false) {
```

```mutacao
arquivo: tools/processo/alternativas.ts
teste: tools/processo/mutacoes.test.ts › o bloco que reescreve não tira: o quantificador do grupo tirado junto
- forma += `<${JSON.stringify(ramo.esqueleto)}`
+ forma += `<`
```

```mutacao
arquivo: tools/processo/alternativas.ts
teste: tools/processo/mutacoes.test.ts › o item de dentro de um grupo e o de topo de mesmo texto são dois
- for (const interno of ramo.grupos) escrever(interno, visitarDentro)
```

```mutacao
arquivo: tools/processo/alternativas.ts
teste: tools/processo/mutacoes.test.ts › a alternativa tirada de um grupo de dentro conta
- ramo.dentro.forEach(visitarDentro)
```

```mutacao
arquivo: tools/processo/alternativas.ts
teste: tools/processo/mutacoes.test.ts › o bloco que tira o item e muda mais alguma coisa não conta: a flag
- if (ts.isRegularExpressionLiteral(no)) forma += no.text.slice(no.text.lastIndexOf('/'))
```

```mutacao
arquivo: tools/processo/alternativas.ts
teste: tools/processo/mutacoes.test.ts › a alternativa de topo: a raiz
- if (ts.isRegularExpressionLiteral(no)) forma += no.text.slice(no.text.lastIndexOf('/'))
+ forma += (no as ts.RegularExpressionLiteral).text.slice((no as ts.RegularExpressionLiteral).text.lastIndexOf('/'))
```

```mutacao
arquivo: tools/processo/alternativas.ts
teste: tools/processo/mutacoes.test.ts › o bloco que tira o item e muda mais alguma coisa não conta: outra linha do arquivo
- } else if (filhos.length === 0) forma += JSON.stringify(no.getText())
+ } else if (false) forma += JSON.stringify(no.getText())
```

```mutacao
arquivo: tools/processo/alternativas.ts
teste: tools/processo/mutacoes.test.ts › espaço, comentário e vírgula do fim não são mudança
- } else if (filhos.length === 0) forma += JSON.stringify(no.getText())
+ } else forma += JSON.stringify(no.getText())
```

```mutacao
arquivo: tools/processo/alternativas.ts
teste: tools/processo/mutacoes.test.ts › o bloco que tira um item e deixa os outros o tira da lista
- const semBloco = doTopo(grupo).filter((ramo) => !depois.has(forma.slice(0, ramo.de) + forma.slice(ramo.ate)))
+ const semBloco = doTopo(grupo).filter((ramo) => true)
```

```mutacao
arquivo: tools/processo/alternativas.ts
teste: tools/processo/mutacoes.test.ts › o bloco que tira um item e deixa os outros o tira da lista
- const semBloco = doTopo(grupo).filter((ramo) => !depois.has(forma.slice(0, ramo.de) + forma.slice(ramo.ate)))
+ const semBloco = doTopo(grupo).filter((ramo) => !depois.has(forma))
```

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| revisor-geral 1ª | Propriedade de classe fica sem nome: `nomeDeclarado` não trata `PropertyDeclaration`, `class K { static P = /a\|b/ }` sai como `(solta)` no relatório; só o nome, a contagem não muda (`tools/processo/alternativas.ts`) | `TODO.md`: muda o que a ferramenta lê, e o revisor não achou uso desse formato no repositório hoje |
| test-engineer 1ª | `tasks/correcoes/achados/indice.md` e `achados/2026-12-22-mutacoes-alternativas.md` fora da lista da tarefa; conferir se entram no commit | Recusada como mudança: os dois são escritos pelo hook `tools/processo/revisoes.ts` (protocolo, item 5), não se editam |
| revisor-geral 2ª | Troca de flag passa despercebida: `padraoDe` descarta as flags, e um bloco que leva `/a\|b/` a `/b/i` conta como se só tirasse `a` (`tools/processo/alternativas.ts`) | Resolvida antes da 3ª rodada, pelo diagnóstico da escalada: a flag passou a contar, com caso e bloco. Não vai ao `TODO.md` |
| test-engineer 3ª, revisor-geral 3ª | Comentário `/** … */` conta como mudança, ao contrário do cabeçalho ("Espaço, comentário e vírgula de lista não contam"): `no.getChildren()` devolve também os nós de JSDoc. O erro é para o lado seguro (lista a mais). Ajuste: pular os nós de JSDoc, com um caso, ou corrigir a frase do cabeçalho (`tools/processo/alternativas.ts`) | `TODO.md`: os dois aprovaram, e recomendação deles não entra em ordem depois da primeira |
| revisor-geral 3ª | No item da guarda por lista, a frase "O item repetido em dois lugares precisa" foi emendada sem requebrar o texto (`.claude/skills/executar-task/SKILL.md`) | Recusada: só formatação, não muda a leitura |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-12-22 12:26:54 | 2026-12-22 12:27:06 | `tenancy-guardian` | 1 | APROVADO | a7bd160ac48330cee |
| 2026-12-22 12:26:55 | 2026-12-22 12:27:12 | `privacy-guardian` | 1 | APROVADO | a8f084d9c8d8b9100 |
| 2026-12-22 12:26:52 | 2026-12-22 12:27:44 | `revisor-geral` | 1 | APROVADO | abb969f9ffb5ddc1a |
| 2026-12-22 12:26:51 | 2026-12-22 12:29:03 | `test-engineer` | 1 | REPROVADO | a7c5a6a20164619de |
| 2026-12-22 13:48:55 | 2026-12-22 13:49:02 | `tenancy-guardian` | 2 | APROVADO | a163b32ff1953f974 |
| 2026-12-22 13:48:58 | 2026-12-22 13:49:11 | `privacy-guardian` | 2 | APROVADO | ab915433b94d69046 |
| 2026-12-22 13:48:53 | 2026-12-22 13:49:24 | `revisor-geral` | 2 | APROVADO | af70ad01e88f38305 |
| 2026-12-22 13:48:50 | 2026-12-22 13:49:53 | `test-engineer` | 2 | REPROVADO | a41bb8c67f7f2c406 |
| 2026-12-22 14:44:22 | 2026-12-22 14:44:30 | `tenancy-guardian` | 3 | APROVADO | ad4af4bea10a0c46a |
| 2026-12-22 14:44:25 | 2026-12-22 14:44:39 | `privacy-guardian` | 3 | APROVADO | a8553f0b204b6c246 |
| 2026-12-22 14:44:19 | 2026-12-22 14:45:04 | `revisor-geral` | 3 | APROVADO | af8fd9804662198d8 |
| 2026-12-22 14:44:17 | 2026-12-22 14:45:19 | `test-engineer` | 3 | APROVADO | a6fa1c975b5153cf4 |
