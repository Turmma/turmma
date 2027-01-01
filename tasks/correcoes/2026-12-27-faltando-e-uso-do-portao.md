# Correção — o `--faltando` não lista a transformação nem o decorador do Nest, e o portão local roda inteiro com argumento desconhecido

**Origem:** retrospectiva da F7 (`tasks/prd-chat-e-ferramentas-professor/retro.md`), M1 e M4, aceitas pelo Joaquim em 27/12/2026 (`TODO.md`, "Da retrospectiva da F7", 1º item)
**Subagentes obrigatórios:** `revisor-geral`, `test-engineer`, `tenancy-guardian`, `privacy-guardian`

## Sintoma

1. `node tools/processo/mutacoes.ts --faltando <documento>` só lista a linha nova com condição (`if`, `&&`, `.where(` e
   parecidos). O `@Header('Cache-Control', 'no-store')` da 3.0 e o `.normalize('NFC')` da 9.0 da F7 não apareceram, e o
   `test-engineer` reprovou.
2. `node tools/processo/portao-local.ts --help` entra na fila de carga e roda o portão sem `--tarefa` (dependências, tipos, lint,
   testes), em vez de dizer como se usa.

## Fora desta correção

nada

## Causa

1. Da própria ferramenta (desde o F4, `--faltando`): `OPERADORES_DE_CONDICAO` (`tools/processo/mutacoes.ts`) só reconhece forma
   de condição. A transformação (`.normalize(`) e o decorador (`@Header`) são cláusula sem nenhuma delas, e a linha saía sem
   condição, fora da lista.
2. `tools/processo/portao-local.ts` só perguntava pelos argumentos que conhece (`includes('--tarefa')`, `--e2e`, `--infra`,
   o `.md` e o caminho que existe). O resto era ignorado em silêncio, e a corrida seguia: `--help`, um comando escrito errado
   (`conferi`), o documento sem `--tarefa` ou o teste que não está no disco.

## Teste que reproduz

- `tools/processo/mutacoes.test.ts` › "o --faltando e as formas sem condição: a transformação e o decorador do Nest (M1 da retro
  da F7)", com o `@Header('Cache-Control', 'no-store')` da 3.0 e o `.normalize('NFC')` da 9.0.
- `tools/processo/portao-local.test.ts` › "argumento desconhecido" (o script rodado como processo, num repositório de teste).

Antes da mudança: 46 casos vermelhos (38 da lista, 8 do portão: 7 chegavam ao `npm ci`, e o da fila ocupada estourava o prazo
esperando a vez). Depois, verdes.

## Correção

- `mutacoes.ts`: dois operadores novos, `transformacao` e `decorador`, só em arquivo de produção (`ehArquivoDeProducao`), como o
  `TODO.md` pede ("na produção"). Transformação: os métodos de texto e de lista das duas listas do arquivo; `.map`, `.join`,
  `.reduce` e `.concat` ficam de fora, por serem montagem de tela. Decorador: os do Nest que mudam a resposta ou a guarda e os
  da casa que ligam ou desligam guarda (`@RequirePermissao`, `@Public`, `@…RateLimit`, `@OperacaoRoute`, `@OperacaoLoginRoute`,
  `@AcceptsChallenge`) e o `@Unscoped`, que tira a consulta do escopo de escola (regra 10, item 9). Só informa, como antes: o RF17 e o carimbo não mudam. Medida no diff da F7 inteira
  (`63466a94^1..63466a94`): 33 linhas de transformação e 6 de decorador que antes não saíam.
- `portao-local.ts`: bandeira ou comando que não existe, caminho que não está no disco (o de teste, relativo à raiz) e
  documento ou teste sem `--tarefa` viram `argumento desconhecido: …`, o uso, e saída 2, antes da fila de carga. O resto do que
  está no disco passa sem ser conferido (pasta, arquivo que não é teste, segundo documento), e `--e2e` e `--infra` passam junto
  de `--tarefa`, sem efeito, como antes. `conferir` e `revisores` não mudam.
- O texto que descreve o `--faltando`, na regra 40, no `executar-task` e na autoconferência do `task-template.md`.

## Mutações

--faltando: 7 linhas (59 blocos, 0 motivos)

Um bloco por palavra das quatro listas, para cada alternativa ter o seu caso vermelho.

```mutacao
arquivo: tools/processo/mutacoes.ts
teste: tools/processo/mutacoes.test.ts › o método normalize é transformação
- const TRANSFORMACOES_DE_TEXTO = ['normalize', 'trim', 'trimStart', 'trimEnd', 'slice', 'substring', 'splice', 'split', 'replace', 'replaceAll', 'toLowerCase', 'toUpperCase', 'toLocaleLowerCase', 'toLocaleUpperCase', 'padStart', 'padEnd']
+ const TRANSFORMACOES_DE_TEXTO = ['trim', 'trimStart', 'trimEnd', 'slice', 'substring', 'splice', 'split', 'replace', 'replaceAll', 'toLowerCase', 'toUpperCase', 'toLocaleLowerCase', 'toLocaleUpperCase', 'padStart', 'padEnd']
```

```mutacao
arquivo: tools/processo/mutacoes.ts
teste: tools/processo/mutacoes.test.ts › o método trim é transformação
- const TRANSFORMACOES_DE_TEXTO = ['normalize', 'trim', 'trimStart', 'trimEnd', 'slice', 'substring', 'splice', 'split', 'replace', 'replaceAll', 'toLowerCase', 'toUpperCase', 'toLocaleLowerCase', 'toLocaleUpperCase', 'padStart', 'padEnd']
+ const TRANSFORMACOES_DE_TEXTO = ['normalize', 'trimStart', 'trimEnd', 'slice', 'substring', 'splice', 'split', 'replace', 'replaceAll', 'toLowerCase', 'toUpperCase', 'toLocaleLowerCase', 'toLocaleUpperCase', 'padStart', 'padEnd']
```

```mutacao
arquivo: tools/processo/mutacoes.ts
teste: tools/processo/mutacoes.test.ts › o método trimStart é transformação
- const TRANSFORMACOES_DE_TEXTO = ['normalize', 'trim', 'trimStart', 'trimEnd', 'slice', 'substring', 'splice', 'split', 'replace', 'replaceAll', 'toLowerCase', 'toUpperCase', 'toLocaleLowerCase', 'toLocaleUpperCase', 'padStart', 'padEnd']
+ const TRANSFORMACOES_DE_TEXTO = ['normalize', 'trim', 'trimEnd', 'slice', 'substring', 'splice', 'split', 'replace', 'replaceAll', 'toLowerCase', 'toUpperCase', 'toLocaleLowerCase', 'toLocaleUpperCase', 'padStart', 'padEnd']
```

```mutacao
arquivo: tools/processo/mutacoes.ts
teste: tools/processo/mutacoes.test.ts › o método trimEnd é transformação
- const TRANSFORMACOES_DE_TEXTO = ['normalize', 'trim', 'trimStart', 'trimEnd', 'slice', 'substring', 'splice', 'split', 'replace', 'replaceAll', 'toLowerCase', 'toUpperCase', 'toLocaleLowerCase', 'toLocaleUpperCase', 'padStart', 'padEnd']
+ const TRANSFORMACOES_DE_TEXTO = ['normalize', 'trim', 'trimStart', 'slice', 'substring', 'splice', 'split', 'replace', 'replaceAll', 'toLowerCase', 'toUpperCase', 'toLocaleLowerCase', 'toLocaleUpperCase', 'padStart', 'padEnd']
```

```mutacao
arquivo: tools/processo/mutacoes.ts
teste: tools/processo/mutacoes.test.ts › o método slice é transformação
- const TRANSFORMACOES_DE_TEXTO = ['normalize', 'trim', 'trimStart', 'trimEnd', 'slice', 'substring', 'splice', 'split', 'replace', 'replaceAll', 'toLowerCase', 'toUpperCase', 'toLocaleLowerCase', 'toLocaleUpperCase', 'padStart', 'padEnd']
+ const TRANSFORMACOES_DE_TEXTO = ['normalize', 'trim', 'trimStart', 'trimEnd', 'substring', 'splice', 'split', 'replace', 'replaceAll', 'toLowerCase', 'toUpperCase', 'toLocaleLowerCase', 'toLocaleUpperCase', 'padStart', 'padEnd']
```

```mutacao
arquivo: tools/processo/mutacoes.ts
teste: tools/processo/mutacoes.test.ts › o método substring é transformação
- const TRANSFORMACOES_DE_TEXTO = ['normalize', 'trim', 'trimStart', 'trimEnd', 'slice', 'substring', 'splice', 'split', 'replace', 'replaceAll', 'toLowerCase', 'toUpperCase', 'toLocaleLowerCase', 'toLocaleUpperCase', 'padStart', 'padEnd']
+ const TRANSFORMACOES_DE_TEXTO = ['normalize', 'trim', 'trimStart', 'trimEnd', 'slice', 'splice', 'split', 'replace', 'replaceAll', 'toLowerCase', 'toUpperCase', 'toLocaleLowerCase', 'toLocaleUpperCase', 'padStart', 'padEnd']
```

```mutacao
arquivo: tools/processo/mutacoes.ts
teste: tools/processo/mutacoes.test.ts › o método splice é transformação
- const TRANSFORMACOES_DE_TEXTO = ['normalize', 'trim', 'trimStart', 'trimEnd', 'slice', 'substring', 'splice', 'split', 'replace', 'replaceAll', 'toLowerCase', 'toUpperCase', 'toLocaleLowerCase', 'toLocaleUpperCase', 'padStart', 'padEnd']
+ const TRANSFORMACOES_DE_TEXTO = ['normalize', 'trim', 'trimStart', 'trimEnd', 'slice', 'substring', 'split', 'replace', 'replaceAll', 'toLowerCase', 'toUpperCase', 'toLocaleLowerCase', 'toLocaleUpperCase', 'padStart', 'padEnd']
```

```mutacao
arquivo: tools/processo/mutacoes.ts
teste: tools/processo/mutacoes.test.ts › o método split é transformação
- const TRANSFORMACOES_DE_TEXTO = ['normalize', 'trim', 'trimStart', 'trimEnd', 'slice', 'substring', 'splice', 'split', 'replace', 'replaceAll', 'toLowerCase', 'toUpperCase', 'toLocaleLowerCase', 'toLocaleUpperCase', 'padStart', 'padEnd']
+ const TRANSFORMACOES_DE_TEXTO = ['normalize', 'trim', 'trimStart', 'trimEnd', 'slice', 'substring', 'splice', 'replace', 'replaceAll', 'toLowerCase', 'toUpperCase', 'toLocaleLowerCase', 'toLocaleUpperCase', 'padStart', 'padEnd']
```

```mutacao
arquivo: tools/processo/mutacoes.ts
teste: tools/processo/mutacoes.test.ts › o método replace é transformação
- const TRANSFORMACOES_DE_TEXTO = ['normalize', 'trim', 'trimStart', 'trimEnd', 'slice', 'substring', 'splice', 'split', 'replace', 'replaceAll', 'toLowerCase', 'toUpperCase', 'toLocaleLowerCase', 'toLocaleUpperCase', 'padStart', 'padEnd']
+ const TRANSFORMACOES_DE_TEXTO = ['normalize', 'trim', 'trimStart', 'trimEnd', 'slice', 'substring', 'splice', 'split', 'replaceAll', 'toLowerCase', 'toUpperCase', 'toLocaleLowerCase', 'toLocaleUpperCase', 'padStart', 'padEnd']
```

```mutacao
arquivo: tools/processo/mutacoes.ts
teste: tools/processo/mutacoes.test.ts › o método replaceAll é transformação
- const TRANSFORMACOES_DE_TEXTO = ['normalize', 'trim', 'trimStart', 'trimEnd', 'slice', 'substring', 'splice', 'split', 'replace', 'replaceAll', 'toLowerCase', 'toUpperCase', 'toLocaleLowerCase', 'toLocaleUpperCase', 'padStart', 'padEnd']
+ const TRANSFORMACOES_DE_TEXTO = ['normalize', 'trim', 'trimStart', 'trimEnd', 'slice', 'substring', 'splice', 'split', 'replace', 'toLowerCase', 'toUpperCase', 'toLocaleLowerCase', 'toLocaleUpperCase', 'padStart', 'padEnd']
```

```mutacao
arquivo: tools/processo/mutacoes.ts
teste: tools/processo/mutacoes.test.ts › o método toLowerCase é transformação
- const TRANSFORMACOES_DE_TEXTO = ['normalize', 'trim', 'trimStart', 'trimEnd', 'slice', 'substring', 'splice', 'split', 'replace', 'replaceAll', 'toLowerCase', 'toUpperCase', 'toLocaleLowerCase', 'toLocaleUpperCase', 'padStart', 'padEnd']
+ const TRANSFORMACOES_DE_TEXTO = ['normalize', 'trim', 'trimStart', 'trimEnd', 'slice', 'substring', 'splice', 'split', 'replace', 'replaceAll', 'toUpperCase', 'toLocaleLowerCase', 'toLocaleUpperCase', 'padStart', 'padEnd']
```

```mutacao
arquivo: tools/processo/mutacoes.ts
teste: tools/processo/mutacoes.test.ts › o método toUpperCase é transformação
- const TRANSFORMACOES_DE_TEXTO = ['normalize', 'trim', 'trimStart', 'trimEnd', 'slice', 'substring', 'splice', 'split', 'replace', 'replaceAll', 'toLowerCase', 'toUpperCase', 'toLocaleLowerCase', 'toLocaleUpperCase', 'padStart', 'padEnd']
+ const TRANSFORMACOES_DE_TEXTO = ['normalize', 'trim', 'trimStart', 'trimEnd', 'slice', 'substring', 'splice', 'split', 'replace', 'replaceAll', 'toLowerCase', 'toLocaleLowerCase', 'toLocaleUpperCase', 'padStart', 'padEnd']
```

```mutacao
arquivo: tools/processo/mutacoes.ts
teste: tools/processo/mutacoes.test.ts › o método toLocaleLowerCase é transformação
- const TRANSFORMACOES_DE_TEXTO = ['normalize', 'trim', 'trimStart', 'trimEnd', 'slice', 'substring', 'splice', 'split', 'replace', 'replaceAll', 'toLowerCase', 'toUpperCase', 'toLocaleLowerCase', 'toLocaleUpperCase', 'padStart', 'padEnd']
+ const TRANSFORMACOES_DE_TEXTO = ['normalize', 'trim', 'trimStart', 'trimEnd', 'slice', 'substring', 'splice', 'split', 'replace', 'replaceAll', 'toLowerCase', 'toUpperCase', 'toLocaleUpperCase', 'padStart', 'padEnd']
```

```mutacao
arquivo: tools/processo/mutacoes.ts
teste: tools/processo/mutacoes.test.ts › o método toLocaleUpperCase é transformação
- const TRANSFORMACOES_DE_TEXTO = ['normalize', 'trim', 'trimStart', 'trimEnd', 'slice', 'substring', 'splice', 'split', 'replace', 'replaceAll', 'toLowerCase', 'toUpperCase', 'toLocaleLowerCase', 'toLocaleUpperCase', 'padStart', 'padEnd']
+ const TRANSFORMACOES_DE_TEXTO = ['normalize', 'trim', 'trimStart', 'trimEnd', 'slice', 'substring', 'splice', 'split', 'replace', 'replaceAll', 'toLowerCase', 'toUpperCase', 'toLocaleLowerCase', 'padStart', 'padEnd']
```

```mutacao
arquivo: tools/processo/mutacoes.ts
teste: tools/processo/mutacoes.test.ts › o método padStart é transformação
- const TRANSFORMACOES_DE_TEXTO = ['normalize', 'trim', 'trimStart', 'trimEnd', 'slice', 'substring', 'splice', 'split', 'replace', 'replaceAll', 'toLowerCase', 'toUpperCase', 'toLocaleLowerCase', 'toLocaleUpperCase', 'padStart', 'padEnd']
+ const TRANSFORMACOES_DE_TEXTO = ['normalize', 'trim', 'trimStart', 'trimEnd', 'slice', 'substring', 'splice', 'split', 'replace', 'replaceAll', 'toLowerCase', 'toUpperCase', 'toLocaleLowerCase', 'toLocaleUpperCase', 'padEnd']
```

```mutacao
arquivo: tools/processo/mutacoes.ts
teste: tools/processo/mutacoes.test.ts › o método padEnd é transformação
- const TRANSFORMACOES_DE_TEXTO = ['normalize', 'trim', 'trimStart', 'trimEnd', 'slice', 'substring', 'splice', 'split', 'replace', 'replaceAll', 'toLowerCase', 'toUpperCase', 'toLocaleLowerCase', 'toLocaleUpperCase', 'padStart', 'padEnd']
+ const TRANSFORMACOES_DE_TEXTO = ['normalize', 'trim', 'trimStart', 'trimEnd', 'slice', 'substring', 'splice', 'split', 'replace', 'replaceAll', 'toLowerCase', 'toUpperCase', 'toLocaleLowerCase', 'toLocaleUpperCase', 'padStart']
```

```mutacao
arquivo: tools/processo/mutacoes.ts
teste: tools/processo/mutacoes.test.ts › o método filter é transformação
- const TRANSFORMACOES_DE_LISTA = ['filter', 'flatMap', 'sort', 'toSorted', 'reverse', 'toReversed']
+ const TRANSFORMACOES_DE_LISTA = ['flatMap', 'sort', 'toSorted', 'reverse', 'toReversed']
```

```mutacao
arquivo: tools/processo/mutacoes.ts
teste: tools/processo/mutacoes.test.ts › o método flatMap é transformação
- const TRANSFORMACOES_DE_LISTA = ['filter', 'flatMap', 'sort', 'toSorted', 'reverse', 'toReversed']
+ const TRANSFORMACOES_DE_LISTA = ['filter', 'sort', 'toSorted', 'reverse', 'toReversed']
```

```mutacao
arquivo: tools/processo/mutacoes.ts
teste: tools/processo/mutacoes.test.ts › o método sort é transformação
- const TRANSFORMACOES_DE_LISTA = ['filter', 'flatMap', 'sort', 'toSorted', 'reverse', 'toReversed']
+ const TRANSFORMACOES_DE_LISTA = ['filter', 'flatMap', 'toSorted', 'reverse', 'toReversed']
```

```mutacao
arquivo: tools/processo/mutacoes.ts
teste: tools/processo/mutacoes.test.ts › o método toSorted é transformação
- const TRANSFORMACOES_DE_LISTA = ['filter', 'flatMap', 'sort', 'toSorted', 'reverse', 'toReversed']
+ const TRANSFORMACOES_DE_LISTA = ['filter', 'flatMap', 'sort', 'reverse', 'toReversed']
```

```mutacao
arquivo: tools/processo/mutacoes.ts
teste: tools/processo/mutacoes.test.ts › o método reverse é transformação
- const TRANSFORMACOES_DE_LISTA = ['filter', 'flatMap', 'sort', 'toSorted', 'reverse', 'toReversed']
+ const TRANSFORMACOES_DE_LISTA = ['filter', 'flatMap', 'sort', 'toSorted', 'toReversed']
```

```mutacao
arquivo: tools/processo/mutacoes.ts
teste: tools/processo/mutacoes.test.ts › o método toReversed é transformação
- const TRANSFORMACOES_DE_LISTA = ['filter', 'flatMap', 'sort', 'toSorted', 'reverse', 'toReversed']
+ const TRANSFORMACOES_DE_LISTA = ['filter', 'flatMap', 'sort', 'toSorted', 'reverse']
```

```mutacao
arquivo: tools/processo/mutacoes.ts
teste: tools/processo/mutacoes.test.ts › o nome Header é decorador
- const DECORADORES_DA_RESPOSTA = ['Header', 'HttpCode', 'Redirect', 'UseInterceptors', 'UseFilters', 'UsePipes']
+ const DECORADORES_DA_RESPOSTA = ['HttpCode', 'Redirect', 'UseInterceptors', 'UseFilters', 'UsePipes']
```

```mutacao
arquivo: tools/processo/mutacoes.ts
teste: tools/processo/mutacoes.test.ts › o nome HttpCode é decorador
- const DECORADORES_DA_RESPOSTA = ['Header', 'HttpCode', 'Redirect', 'UseInterceptors', 'UseFilters', 'UsePipes']
+ const DECORADORES_DA_RESPOSTA = ['Header', 'Redirect', 'UseInterceptors', 'UseFilters', 'UsePipes']
```

```mutacao
arquivo: tools/processo/mutacoes.ts
teste: tools/processo/mutacoes.test.ts › o nome Redirect é decorador
- const DECORADORES_DA_RESPOSTA = ['Header', 'HttpCode', 'Redirect', 'UseInterceptors', 'UseFilters', 'UsePipes']
+ const DECORADORES_DA_RESPOSTA = ['Header', 'HttpCode', 'UseInterceptors', 'UseFilters', 'UsePipes']
```

```mutacao
arquivo: tools/processo/mutacoes.ts
teste: tools/processo/mutacoes.test.ts › o nome UseInterceptors é decorador
- const DECORADORES_DA_RESPOSTA = ['Header', 'HttpCode', 'Redirect', 'UseInterceptors', 'UseFilters', 'UsePipes']
+ const DECORADORES_DA_RESPOSTA = ['Header', 'HttpCode', 'Redirect', 'UseFilters', 'UsePipes']
```

```mutacao
arquivo: tools/processo/mutacoes.ts
teste: tools/processo/mutacoes.test.ts › o nome UseFilters é decorador
- const DECORADORES_DA_RESPOSTA = ['Header', 'HttpCode', 'Redirect', 'UseInterceptors', 'UseFilters', 'UsePipes']
+ const DECORADORES_DA_RESPOSTA = ['Header', 'HttpCode', 'Redirect', 'UseInterceptors', 'UsePipes']
```

```mutacao
arquivo: tools/processo/mutacoes.ts
teste: tools/processo/mutacoes.test.ts › o nome UsePipes é decorador
- const DECORADORES_DA_RESPOSTA = ['Header', 'HttpCode', 'Redirect', 'UseInterceptors', 'UseFilters', 'UsePipes']
+ const DECORADORES_DA_RESPOSTA = ['Header', 'HttpCode', 'Redirect', 'UseInterceptors', 'UseFilters']
```

```mutacao
arquivo: tools/processo/mutacoes.ts
teste: tools/processo/mutacoes.test.ts › o nome UseGuards é decorador
- const DECORADORES_DA_GUARDA = ['UseGuards', 'Public', 'RequirePermissao', 'OperacaoRoute', 'OperacaoLoginRoute', 'AcceptsChallenge', 'Unscoped', '\\w*RateLimit']
+ const DECORADORES_DA_GUARDA = ['Public', 'RequirePermissao', 'OperacaoRoute', 'OperacaoLoginRoute', 'AcceptsChallenge', 'Unscoped', '\\w*RateLimit']
```

```mutacao
arquivo: tools/processo/mutacoes.ts
teste: tools/processo/mutacoes.test.ts › o nome Public é decorador
- const DECORADORES_DA_GUARDA = ['UseGuards', 'Public', 'RequirePermissao', 'OperacaoRoute', 'OperacaoLoginRoute', 'AcceptsChallenge', 'Unscoped', '\\w*RateLimit']
+ const DECORADORES_DA_GUARDA = ['UseGuards', 'RequirePermissao', 'OperacaoRoute', 'OperacaoLoginRoute', 'AcceptsChallenge', 'Unscoped', '\\w*RateLimit']
```

```mutacao
arquivo: tools/processo/mutacoes.ts
teste: tools/processo/mutacoes.test.ts › o nome RequirePermissao é decorador
- const DECORADORES_DA_GUARDA = ['UseGuards', 'Public', 'RequirePermissao', 'OperacaoRoute', 'OperacaoLoginRoute', 'AcceptsChallenge', 'Unscoped', '\\w*RateLimit']
+ const DECORADORES_DA_GUARDA = ['UseGuards', 'Public', 'OperacaoRoute', 'OperacaoLoginRoute', 'AcceptsChallenge', 'Unscoped', '\\w*RateLimit']
```

```mutacao
arquivo: tools/processo/mutacoes.ts
teste: tools/processo/mutacoes.test.ts › o nome OperacaoRoute é decorador
- const DECORADORES_DA_GUARDA = ['UseGuards', 'Public', 'RequirePermissao', 'OperacaoRoute', 'OperacaoLoginRoute', 'AcceptsChallenge', 'Unscoped', '\\w*RateLimit']
+ const DECORADORES_DA_GUARDA = ['UseGuards', 'Public', 'RequirePermissao', 'OperacaoLoginRoute', 'AcceptsChallenge', 'Unscoped', '\\w*RateLimit']
```

```mutacao
arquivo: tools/processo/mutacoes.ts
teste: tools/processo/mutacoes.test.ts › o nome OperacaoLoginRoute é decorador
- const DECORADORES_DA_GUARDA = ['UseGuards', 'Public', 'RequirePermissao', 'OperacaoRoute', 'OperacaoLoginRoute', 'AcceptsChallenge', 'Unscoped', '\\w*RateLimit']
+ const DECORADORES_DA_GUARDA = ['UseGuards', 'Public', 'RequirePermissao', 'OperacaoRoute', 'AcceptsChallenge', 'Unscoped', '\\w*RateLimit']
```

```mutacao
arquivo: tools/processo/mutacoes.ts
teste: tools/processo/mutacoes.test.ts › o nome AcceptsChallenge é decorador
- const DECORADORES_DA_GUARDA = ['UseGuards', 'Public', 'RequirePermissao', 'OperacaoRoute', 'OperacaoLoginRoute', 'AcceptsChallenge', 'Unscoped', '\\w*RateLimit']
+ const DECORADORES_DA_GUARDA = ['UseGuards', 'Public', 'RequirePermissao', 'OperacaoRoute', 'OperacaoLoginRoute', 'Unscoped', '\\w*RateLimit']
```

```mutacao
arquivo: tools/processo/mutacoes.ts
teste: tools/processo/mutacoes.test.ts › o nome SkipRateLimit é decorador
- const DECORADORES_DA_GUARDA = ['UseGuards', 'Public', 'RequirePermissao', 'OperacaoRoute', 'OperacaoLoginRoute', 'AcceptsChallenge', 'Unscoped', '\\w*RateLimit']
+ const DECORADORES_DA_GUARDA = ['UseGuards', 'Public', 'RequirePermissao', 'OperacaoRoute', 'OperacaoLoginRoute', 'AcceptsChallenge', 'Unscoped']
```

```mutacao
arquivo: tools/processo/mutacoes.ts
teste: tools/processo/mutacoes.test.ts › o nome ImportacaoRateLimit é decorador
- const DECORADORES_DA_GUARDA = ['UseGuards', 'Public', 'RequirePermissao', 'OperacaoRoute', 'OperacaoLoginRoute', 'AcceptsChallenge', 'Unscoped', '\\w*RateLimit']
+ const DECORADORES_DA_GUARDA = ['UseGuards', 'Public', 'RequirePermissao', 'OperacaoRoute', 'OperacaoLoginRoute', 'AcceptsChallenge', 'Unscoped', 'SkipRateLimit']
```

```mutacao
arquivo: tools/processo/mutacoes.ts
teste: tools/processo/mutacoes.test.ts › a palavra sem o ponto não entra
- const TRANSFORMACAO = new RegExp(`\\.(?:${[...TRANSFORMACOES_DE_TEXTO, ...TRANSFORMACOES_DE_LISTA].join('|')})\\(`)
+ const TRANSFORMACAO = new RegExp(`(?:${[...TRANSFORMACOES_DE_TEXTO, ...TRANSFORMACOES_DE_LISTA].join('|')})\\(`)
```

```mutacao
arquivo: tools/processo/mutacoes.ts
teste: tools/processo/mutacoes.test.ts › método de nome parecido não entra
- const TRANSFORMACAO = new RegExp(`\\.(?:${[...TRANSFORMACOES_DE_TEXTO, ...TRANSFORMACOES_DE_LISTA].join('|')})\\(`)
+ const TRANSFORMACAO = new RegExp(`\\.(?:${[...TRANSFORMACOES_DE_TEXTO, ...TRANSFORMACOES_DE_LISTA].join('|')})`)
```

```mutacao
arquivo: tools/processo/mutacoes.ts
teste: tools/processo/mutacoes.test.ts › sem o @ não entra
- const DECORADOR = new RegExp(`@(?:${[...DECORADORES_DA_RESPOSTA, ...DECORADORES_DA_GUARDA].join('|')})\\(`)
+ const DECORADOR = new RegExp(`(?:${[...DECORADORES_DA_RESPOSTA, ...DECORADORES_DA_GUARDA].join('|')})\\(`)
```

```mutacao
arquivo: tools/processo/mutacoes.ts
teste: tools/processo/mutacoes.test.ts › nome que começa como um da lista não entra
- const DECORADOR = new RegExp(`@(?:${[...DECORADORES_DA_RESPOSTA, ...DECORADORES_DA_GUARDA].join('|')})\\(`)
+ const DECORADOR = new RegExp(`@(?:${[...DECORADORES_DA_RESPOSTA, ...DECORADORES_DA_GUARDA].join('|')})`)
```

```mutacao
arquivo: tools/processo/mutacoes.ts
teste: tools/processo/mutacoes.test.ts › as duas formas valem só na produção
- { nome: 'transformacao', acha: (codigo) => TRANSFORMACAO.test(codigo), doArquivo: ehArquivoDeProducao },
+ { nome: 'transformacao', acha: (codigo) => TRANSFORMACAO.test(codigo) },
```

```mutacao
arquivo: tools/processo/mutacoes.ts
teste: tools/processo/mutacoes.test.ts › as duas formas valem só na produção
- { nome: 'decorador', acha: (codigo) => DECORADOR.test(codigo), doArquivo: ehArquivoDeProducao },
+ { nome: 'decorador', acha: (codigo) => DECORADOR.test(codigo) },
```

```mutacao
arquivo: tools/processo/portao-local.ts
teste: tools/processo/portao-local.test.ts › o argumento conhecido passa
- const BANDEIRAS_DO_PORTAO = ['--tarefa', '--e2e', '--infra']
+ const BANDEIRAS_DO_PORTAO = ['--e2e', '--infra']
```

```mutacao
arquivo: tools/processo/portao-local.ts
teste: tools/processo/portao-local.test.ts › o argumento conhecido passa
- const BANDEIRAS_DO_PORTAO = ['--tarefa', '--e2e', '--infra']
+ const BANDEIRAS_DO_PORTAO = ['--tarefa', '--infra']
```

```mutacao
arquivo: tools/processo/portao-local.ts
teste: tools/processo/portao-local.test.ts › o argumento conhecido passa
- const BANDEIRAS_DO_PORTAO = ['--tarefa', '--e2e', '--infra']
+ const BANDEIRAS_DO_PORTAO = ['--tarefa', '--e2e']
```

```mutacao
arquivo: tools/processo/portao-local.ts
teste: tools/processo/portao-local.test.ts › o argumento conhecido passa
- (argumento) => !BANDEIRAS_DO_PORTAO.includes(argumento) && !(daTarefa && existsSync(argumento.endsWith('.md') ? resolve(raiz, argumento) : join(raiz, argumento))),
+ (argumento) => !(daTarefa && existsSync(argumento.endsWith('.md') ? resolve(raiz, argumento) : join(raiz, argumento))),
```

```mutacao
arquivo: tools/processo/portao-local.ts
teste: tools/processo/portao-local.test.ts › documento sem --tarefa
- (argumento) => !BANDEIRAS_DO_PORTAO.includes(argumento) && !(daTarefa && existsSync(argumento.endsWith('.md') ? resolve(raiz, argumento) : join(raiz, argumento))),
+ (argumento) => !BANDEIRAS_DO_PORTAO.includes(argumento) && !(existsSync(argumento.endsWith('.md') ? resolve(raiz, argumento) : join(raiz, argumento))),
```

```mutacao
arquivo: tools/processo/portao-local.ts
teste: tools/processo/portao-local.test.ts › documento que não existe
- (argumento) => !BANDEIRAS_DO_PORTAO.includes(argumento) && !(daTarefa && existsSync(argumento.endsWith('.md') ? resolve(raiz, argumento) : join(raiz, argumento))),
+ (argumento) => !BANDEIRAS_DO_PORTAO.includes(argumento) && !daTarefa,
```

```mutacao
arquivo: tools/processo/portao-local.ts
teste: tools/processo/portao-local.test.ts › o argumento conhecido passa
- (argumento) => !BANDEIRAS_DO_PORTAO.includes(argumento) && !(daTarefa && existsSync(argumento.endsWith('.md') ? resolve(raiz, argumento) : join(raiz, argumento))),
+ (argumento) => !BANDEIRAS_DO_PORTAO.includes(argumento) && !(daTarefa && existsSync(join(raiz, argumento))),
```

```mutacao
arquivo: tools/processo/portao-local.ts
teste: tools/processo/portao-local.test.ts › o teste por caminho absoluto
- (argumento) => !BANDEIRAS_DO_PORTAO.includes(argumento) && !(daTarefa && existsSync(argumento.endsWith('.md') ? resolve(raiz, argumento) : join(raiz, argumento))),
+ (argumento) => !BANDEIRAS_DO_PORTAO.includes(argumento) && !(daTarefa && existsSync(resolve(raiz, argumento))),
```

```mutacao
arquivo: tools/processo/portao-local.ts
teste: tools/processo/portao-local.test.ts › argumento desconhecido
- if (desconhecidos.length > 0) {
+ if (false) {
```

```mutacao
arquivo: tools/processo/mutacoes.ts
teste: tools/processo/mutacoes.test.ts › o método normalize é transformação
- const TRANSFORMACAO = new RegExp(`\\.(?:${[...TRANSFORMACOES_DE_TEXTO, ...TRANSFORMACOES_DE_LISTA].join('|')})\\(`)
+ const TRANSFORMACAO = new RegExp(`\\.(?:${[...TRANSFORMACOES_DE_LISTA].join('|')})\\(`)
```

```mutacao
arquivo: tools/processo/mutacoes.ts
teste: tools/processo/mutacoes.test.ts › o método filter é transformação
- const TRANSFORMACAO = new RegExp(`\\.(?:${[...TRANSFORMACOES_DE_TEXTO, ...TRANSFORMACOES_DE_LISTA].join('|')})\\(`)
+ const TRANSFORMACAO = new RegExp(`\\.(?:${[...TRANSFORMACOES_DE_TEXTO].join('|')})\\(`)
```

```mutacao
arquivo: tools/processo/mutacoes.ts
teste: tools/processo/mutacoes.test.ts › o nome Header é decorador
- const DECORADOR = new RegExp(`@(?:${[...DECORADORES_DA_RESPOSTA, ...DECORADORES_DA_GUARDA].join('|')})\\(`)
+ const DECORADOR = new RegExp(`@(?:${[...DECORADORES_DA_GUARDA].join('|')})\\(`)
```

```mutacao
arquivo: tools/processo/mutacoes.ts
teste: tools/processo/mutacoes.test.ts › o nome UseGuards é decorador
- const DECORADOR = new RegExp(`@(?:${[...DECORADORES_DA_RESPOSTA, ...DECORADORES_DA_GUARDA].join('|')})\\(`)
+ const DECORADOR = new RegExp(`@(?:${[...DECORADORES_DA_RESPOSTA].join('|')})\\(`)
```

```mutacao
arquivo: tools/processo/portao-local.ts
teste: tools/processo/portao-local.test.ts › o argumento conhecido passa
- (argumento) => !BANDEIRAS_DO_PORTAO.includes(argumento) && !(daTarefa && existsSync(argumento.endsWith('.md') ? resolve(raiz, argumento) : join(raiz, argumento))),
+ (argumento) => !BANDEIRAS_DO_PORTAO.includes(argumento),
```

```mutacao
arquivo: tools/processo/mutacoes.ts
teste: tools/processo/mutacoes.test.ts › o nome Unscoped é decorador
- const DECORADORES_DA_GUARDA = ['UseGuards', 'Public', 'RequirePermissao', 'OperacaoRoute', 'OperacaoLoginRoute', 'AcceptsChallenge', 'Unscoped', '\\w*RateLimit']
+ const DECORADORES_DA_GUARDA = ['UseGuards', 'Public', 'RequirePermissao', 'OperacaoRoute', 'OperacaoLoginRoute', 'AcceptsChallenge', '\\w*RateLimit']
```

```mutacao
arquivo: tools/processo/portao-local.ts
teste: tools/processo/portao-local.test.ts › o teste que existe, pelo caminho relativo
- (argumento) => !BANDEIRAS_DO_PORTAO.includes(argumento) && !(daTarefa && existsSync(argumento.endsWith('.md') ? resolve(raiz, argumento) : join(raiz, argumento))),
+ (argumento) => !BANDEIRAS_DO_PORTAO.includes(argumento) && !(daTarefa && argumento.endsWith('.md') && existsSync(resolve(raiz, argumento))),
```

```mutacao
arquivo: tools/processo/portao-local.ts
teste: tools/processo/portao-local.test.ts › a recusa vem antes da fila de carga
- if (desconhecidos.length > 0) {
+ await garantirFilaDeCarga()
+ if (desconhecidos.length > 0) {
```

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| privacy-guardian 2ª, test-engineer 2ª, revisor-geral 2ª | `portao-local.test.ts`, caso "a recusa vem antes da fila de carga": em máquina sem `flock`, `dono.pid` é `undefined` e `process.kill(-(dono.pid ?? 0), 'SIGKILL')` vira `kill(0)`, que mata o grupo do próprio Vitest. Só matar quando houver `pid`, tratar o evento `error` do `spawn` e falhar com mensagem clara | `TODO.md` |
| test-engineer 2ª | `portao-local.test.ts:384` e `:388`: o `vi.waitFor` usa o prazo padrão de 1 s, e o processo filho tem 15 s, contra os 60 s dos outros casos; subir o primeiro para uns 10 s dá folga na máquina carregada | `TODO.md` |
| test-engineer 2ª | `portao-local.test.ts:392`: exigir também `argumento desconhecido: --help` na saída de erro e a saída padrão vazia | `TODO.md` |
| revisor-geral 2ª | `TODO.md:3149`: o item M1 e M4 segue `[ ]`; marcar como feito, com o nome da correção, no commit que a fecha | `TODO.md`: marcar o item no commit desta correção |
| revisor-geral 2ª | A linha da seção "Correção" do documento que ganhou o `@Unscoped` ficou bem mais longa que as vizinhas; requebrar | Recusada: só o formato de uma linha, de revisor que aprovou, depois da primeira ordem |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-12-27 11:11:42 | 2026-12-27 11:12:07 | `privacy-guardian` | 1 | APROVADO | a17f26a0f335a7c3d |
| 2026-12-27 11:11:41 | 2026-12-27 11:12:39 | `tenancy-guardian` | 1 | APROVADO | aed79dc2e07baf141 |
| 2026-12-27 11:11:37 | 2026-12-27 11:12:39 | `revisor-geral` | 1 | APROVADO | a379acd25285c18d2 |
| 2026-12-27 11:11:39 | 2026-12-27 11:13:33 | `test-engineer` | 1 | REPROVADO | a7f18d6c024358693 |
| 2026-12-27 11:25:30 | 2026-12-27 11:25:50 | `tenancy-guardian` | 2 | APROVADO | a7347662f45005b1a |
| 2026-12-27 11:25:33 | 2026-12-27 11:25:54 | `privacy-guardian` | 2 | APROVADO | a686901885a1383c8 |
| 2026-12-27 11:25:25 | 2026-12-27 11:26:22 | `test-engineer` | 2 | APROVADO | af1657a3043bebdab |
| 2026-12-27 11:25:28 | 2026-12-27 11:26:35 | `revisor-geral` | 2 | APROVADO | a2a3e3ad5ada59136 |
