# Tarefa 10.0 — O caso lento de unidade e de integração reprova no portão

**Funcionalidade:** specs-em-paralelo · **Depende de:** nenhuma
**Subagentes obrigatórios:** `tenancy-guardian`, `privacy-guardian`, `conformidade-reviewer`, `infra-guardian`
**Porte:** grande

## Objetivo

O caso de unidade ou de integração que a tarefa alterou e que gasta mais de metade do prazo fica vermelho no portão, com o nome e o tempo, antes de cair na esteira.

## Contexto necessário

- `techspec.md` §7c (o último parágrafo); `prd.md` RF14
- `tools/ci/duracao-do-e2e.ts`: a mesma regra, já pronta para o e2e. Reaproveite `linhasDoDiff`, `casosAlterados`, `semComentarios` e a leitura do HEAD
- `portao-local.ts` e `vitest.config.ts` (os prazos por projeto: 5 s, e 60 s na integração)
- **Só parte com a M2 (`trava-por-ambiente`) na branch:** ela altera `portao-local.ts`
- `.claude/rules/40-testes.md`. Cada id da tabela de testes está no `cenarios.md`, parte B ou C, com a mutação que o derruba

## Subtarefas

- [x] 10.1 — `duracao-dos-casos.ts`: o repórter que grava arquivo, linha, título, projeto, tempo e prazo
- [x] 10.2 — A régua: o caso do diff acima de metade do prazo **do HEAD** roda de novo sozinho; acima outra vez, reprova
- [x] 10.3 — Ligada no `portao-local.ts`, na unidade e no alvo da integração
- [x] 10.4 — `.claude/rules/40-testes.md`, "O portão": a frase do e2e passa a dizer as três camadas
- [x] 10.5 — Testes

## Arquivos previstos

|Arquivo|Novo ou alterado|
|---|---|
|`tools/testes/duracao-dos-casos.ts`|novo|
|`tools/testes/duracao-dos-casos.test.ts`|novo|
|`tools/processo/duracao-dos-casos.int.test.ts`|novo|
|`tools/ci/duracao-do-e2e.ts`|alterado|
|`tools/ci/duracao-do-e2e.test.ts`|alterado|
|`tools/processo/portao-local.ts`|alterado|
|`tools/processo/portao-local.test.ts`|alterado|
|`tools/processo/revisoes.test.ts`|alterado|
|`vitest.config.ts`|alterado|
|`.claude/rules/40-testes.md`|alterado|

## Testes que provam a regra

|Cenário|Tipo|O que prova|O que distingue|Caso|
|---|---|---|---|---|
|RF14.1|unidade|2,6 s nas duas: vermelho, com nome e tempo|2,4 s; lento só na carga; não alterado|`duracao-dos-casos.test.ts` › "2,6 s de 5 s nas duas medidas…", "2,4 s passa…", "lento na carga e rápido sozinho…", "o caso lento que a tarefa não tocou…"|
|RF14.2|unidade|a integração, e o prazo próprio do HEAD|`it(…, 30_000)` e `describe` com `timeout`|`duracao-dos-casos.test.ts` › "na integração o limite é de 30 s", "prazo de 30 s no HEAD…", "o prazo se lê com…", "o prazo do describe vale…"|
|RF14.3|unidade|prazo que cresceu na tarefa: vermelho|HEAD sem o prazo|`duracao-dos-casos.test.ts` › "o prazo posto no caso…", "o vi.setConfig posto no arquivo…", "o prazo que cresceu de 20 s para 60 s…"|
|repórter|processo|um Vitest de verdade sobre uma fixture: arquivo, linha, título, projeto, tempo e prazo|prazo do projeto e prazo próprio|`duracao-dos-casos.int.test.ts` › "grava arquivo, linha, título, projeto, tempo e prazo…"|
|mesmo título|unidade|dois casos de mesmo nome em arquivos diferentes não se confundem|um lento, um rápido|`duracao-dos-casos.test.ts` › "dois casos de mesmo nome em arquivos diferentes…"|
|`it.each`|unidade|cada linha da tabela se mede|só uma lenta|`duracao-dos-casos.test.ts` › "a linha nova na tabela… só a linha lenta reprova…"|
|ligação|unidade|o portão chama a régua nas duas suítes, e o vermelho dela não grava carimbo|tirar cada chamada|`portao-local.test.ts` › "o caso lento da unidade…", "o caso lento da integração…", "com os casos dentro do limite…"|

## Como testar

- **Regra:** `tools/ci/duracao-do-e2e.test.ts › o caso lento que a tarefa não tocou não reprova; o que ela tocou, sim…` e `› o prazo maior de agora não passa o do HEAD, e o menor de agora vale`
- **Portão como processo:** `portao-local.test.ts`, o caso do `--tarefa` que "fica vermelho antes de qualquer suíte, com a linha, e não grava carimbo"
- **Tempo:** dado pelo relatório, nunca com `sleep`
- **Rodar:** `npx vitest run --project unidade tools/testes/duracao-dos-casos.test.ts`
- **Armadilha:** o repórter entra por opção do portão. O `npm run test` e a esteira continuam com a saída de hoje (`› sem o arquivo, a lista de sempre…`)

## Autoconferência

As 13 perguntas do `task-template.md`, respondidas no plano.

## Fora do escopo desta tarefa

O prazo do `verificar` (9.0). Encurtar caso lento que já existe: só o do diff conta.

## Divergências resolvidas nesta tarefa

| Divergência | Motivo | Onde está na spec |
|---|---|---|
| Na unidade e na integração, o prazo do HEAD se acha pelo arquivo, pelos `describe` e pelo título, e não pelo título em qualquer arquivo, como no e2e: o caso movido de arquivo conta como novo | Título de caso de unidade se repete entre arquivos ("sem X, recusa"), e o prazo longo de um valeria para o outro | `techspec.md` §7c; `cenarios.md` RF14.2 |

## Mutações

--faltando: 72 linhas (61 blocos, 11 motivos)

Sem bloco, com o motivo (o termo é guarda de tipo, ou tirá-lo não muda o resultado):

- `?? ''` em `casosDoHead` e `textosDoSpec`: só troca o `null` do arquivo que o HEAD não tem por texto vazio. Em `casosDoHead` ele não acontece (a lista é a do HEAD); em `textosDoSpec`, sem par dos dois lados como antes. O da régua (`lentosDoArquivo`) tem bloco.
- `!ts.isBinaryExpression(no)`: guarda de tipo; com `operatorToken?.kind`, o que não é conta dá o mesmo `undefined`.
- `!ts.isObjectLiteralExpression(argumento)`, em `doObjeto`: guarda de tipo; sem ela, `properties` é `undefined` e o laço estoura.
- `ts.isPropertyAssignment(propriedade)`: guarda de tipo; a forma `{ timeout }` não tem `initializer`.
- `!ts.isExpressionStatement(instrucao)`, `!ts.isCallExpression(instrucao.expression)` e `argumento === undefined`, no `vi.setConfig`: guardas de tipo.
- `ts.isCallExpression(no)`, no `visitar`: guarda de tipo.
- `alteracao !== 'tudo'`: guarda de tipo; `'tudo'.size` é `undefined`, que não é 0.
- `no !== undefined`: guarda de tipo; o caso sem chamada conhecida não tem título para achar o par.

```mutacao
arquivo: tools/testes/duracao-dos-casos.ts
teste: tools/testes/duracao-dos-casos.test.ts › o caso que está em outro arquivo no HEAD
- const head = casosDoArquivoDoVitest(arquivo, textoDoHead(raiz, arquivo) ?? '', padraoMs)
+ const head = casosDoArquivoDoVitest(arquivo, textoDoHead(raiz, arquivo) ?? textoDoHead(raiz, 'tools/a.test.ts') ?? '', padraoMs)
```

```mutacao
arquivo: tools/testes/duracao-dos-casos.ts
teste: tools/testes/duracao-dos-casos.test.ts › o mesmo título em dois describe do arquivo
- const titulos = [...emVolta.titulos, (no.arguments[0] as TS.Expression).getText()]
+ const titulos = [(no.arguments[0] as TS.Expression).getText()]
```

```mutacao
arquivo: tools/testes/duracao-dos-casos.ts
teste: tools/processo/duracao-dos-casos.int.test.ts › grava arquivo
- if (diagnostico === undefined) continue
```

```mutacao
arquivo: tools/testes/duracao-dos-casos.ts
teste: tools/processo/duracao-dos-casos.int.test.ts › grava arquivo
- linha: teste.location?.line ?? 0,
+ linha: 0,
```

```mutacao
arquivo: tools/testes/duracao-dos-casos.ts
teste: tools/processo/duracao-dos-casos.int.test.ts › grava arquivo
- prazoMs: teste.options.timeout ?? teste.project.config.testTimeout,
+ prazoMs: teste.project.config.testTimeout,
```

```mutacao
arquivo: tools/testes/duracao-dos-casos.ts
teste: tools/processo/duracao-dos-casos.int.test.ts › grava arquivo
- return arquivo ? { includeTaskLocation: true, reporters: [...configDefaults.reporters, new ReporterDaDuracao(arquivo)] } : {}
+ return arquivo ? { reporters: [...configDefaults.reporters, new ReporterDaDuracao(arquivo)] } : {}
```

```mutacao
arquivo: tools/testes/duracao-dos-casos.ts
teste: tools/testes/duracao-dos-casos.test.ts › sem o arquivo
- return arquivo ? { includeTaskLocation: true, reporters: [...configDefaults.reporters, new ReporterDaDuracao(arquivo)] } : {}
+ return arquivo ? { includeTaskLocation: true, reporters: [new ReporterDaDuracao(arquivo)] } : {}
```

```mutacao
arquivo: tools/testes/duracao-dos-casos.ts
teste: tools/testes/duracao-dos-casos.test.ts › sem o arquivo
- return arquivo ? { includeTaskLocation: true, reporters: [...configDefaults.reporters, new ReporterDaDuracao(arquivo)] } : {}
+ return arquivo !== undefined ? { includeTaskLocation: true, reporters: [...configDefaults.reporters, new ReporterDaDuracao(arquivo)] } : {}
```

```mutacao
arquivo: vitest.config.ts
teste: tools/processo/duracao-dos-casos.int.test.ts › grava arquivo
- ...medicaoDosCasos(process.env[VARIAVEL_DO_RELATORIO_DOS_CASOS]),
```

```mutacao
arquivo: tools/testes/duracao-dos-casos.ts
teste: tools/testes/duracao-dos-casos.test.ts › sem o relatório
- } catch {
- return null
+ } catch {
+ return []
```

```mutacao
arquivo: tools/testes/duracao-dos-casos.ts
teste: tools/testes/duracao-dos-casos.test.ts › dos passos do portão
- if (passo.suite === 'unidade') return 'unidade'
```

```mutacao
arquivo: tools/testes/duracao-dos-casos.ts
teste: tools/processo/portao-local.test.ts › o caso lento da unidade
- if (passo.suite === 'unidade') return 'unidade'
```

```mutacao
arquivo: tools/testes/duracao-dos-casos.ts
teste: tools/processo/portao-local.test.ts › o caso lento da integração
- return passo.comando.includes('--project integracao ') ? 'integracao' : null
+ return null
```

```mutacao
arquivo: tools/testes/duracao-dos-casos.ts
teste: tools/testes/duracao-dos-casos.test.ts › o caso sozinho roda pelo projeto
- return `npx vitest run --project ${projeto} ${arquivo}:${String(linha)}`
+ return `npx vitest run --project ${projeto} ${arquivo}`
```

```mutacao
arquivo: tools/processo/portao-local.ts
teste: tools/processo/portao-local.test.ts › o caso lento da integração
- EDUCA_BANCO_NOVO: passo.bancoNovo ? '1' : undefined,
+ EDUCA_BANCO_NOVO: undefined,
```

```mutacao
arquivo: tools/processo/portao-local.ts
teste: tools/processo/portao-local.test.ts › com os casos dentro do limite
- [VARIAVEL_DO_RELATORIO_DOS_CASOS]: projetoMedido(passo) !== null ? relatorioDosCasos : undefined,
+ [VARIAVEL_DO_RELATORIO_DOS_CASOS]: undefined,
```

```mutacao
arquivo: tools/processo/portao-local.ts
teste: tools/processo/portao-local.test.ts › o relatório que sobrou
- rmSync(sozinho, { force: true })
```

```mutacao
arquivo: tools/processo/portao-local.ts
teste: tools/processo/portao-local.test.ts › o caso lento da integração
- const ambiente = { ...ambienteDoPasso(passo), EDUCA_BANCO_NOVO: undefined, [VARIAVEL_DO_RELATORIO_DOS_CASOS]: sozinho }
+ const ambiente = { ...ambienteDoPasso(passo), [VARIAVEL_DO_RELATORIO_DOS_CASOS]: sozinho }
```

```mutacao
arquivo: tools/processo/portao-local.ts
teste: tools/processo/portao-local.test.ts › a corrida do caso sozinho que cai
- return rodar(comandoDoCasoSozinho(projeto, arquivo, linha), ambiente) ? casosDoRelatorio(sozinho) : null
+ rodar(comandoDoCasoSozinho(projeto, arquivo, linha), ambiente)
+ return casosDoRelatorio(sozinho)
```

```mutacao
arquivo: tools/processo/portao-local.ts
teste: tools/processo/portao-local.test.ts › o relatório que sobrou
- if (projeto !== null) rmSync(relatorioDosCasos, { force: true })
```

```mutacao
arquivo: tools/processo/portao-local.ts
teste: tools/processo/portao-local.test.ts › a suíte que cai
- if (!rodar(passo.comando, ambienteDoPasso(passo))) return false
+ rodar(passo.comando, ambienteDoPasso(passo))
```

```mutacao
arquivo: tools/processo/portao-local.ts
teste: tools/processo/portao-local.test.ts › com os casos dentro do limite
- if (projeto === null) return true
```

```mutacao
arquivo: tools/processo/portao-local.ts
teste: tools/processo/portao-local.test.ts › o caso lento da unidade
- if (motivo !== null) casosLentosDemais.push(motivo)
```

```mutacao
arquivo: tools/processo/portao-local.ts
teste: tools/processo/portao-local.test.ts › o caso lento da unidade
- return motivo === null
+ return true
```

```mutacao
arquivo: tools/processo/portao-local.ts
teste: tools/processo/portao-local.test.ts › o caso lento da unidade
- const falhou = !dependencias ? 'dependências' : sequencia.find((passo) => !runAndMeasure(passo))?.suite
+ const falhou = !dependencias ? 'dependências' : sequencia.find((passo) => !rodar(passo.comando, ambienteDoPasso(passo)))?.suite
```

```mutacao
arquivo: tools/processo/portao-local.ts
teste: tools/processo/portao-local.test.ts › o caso lento da unidade
- if (casosLentosDemais.length > 0) {
+ if (casosLentosDemais.length > 99) {
```

```mutacao
arquivo: tools/testes/duracao-dos-casos.ts
teste: tools/testes/duracao-dos-casos.test.ts › o prazo se lê com
- if (ts.isIdentifier(no)) return no.text
```

```mutacao
arquivo: tools/testes/duracao-dos-casos.ts
teste: tools/testes/duracao-dos-casos.test.ts › o prazo se lê com
- if (ts.isPropertyAccessExpression(no) || ts.isCallExpression(no)) return nomeNaBase(ts, no.expression)
+ if (ts.isCallExpression(no)) return nomeNaBase(ts, no.expression)
```

```mutacao
arquivo: tools/testes/duracao-dos-casos.ts
teste: tools/testes/duracao-dos-casos.test.ts › o prazo se lê com
- if (ts.isPropertyAccessExpression(no) || ts.isCallExpression(no)) return nomeNaBase(ts, no.expression)
+ if (ts.isPropertyAccessExpression(no)) return nomeNaBase(ts, no.expression)
```

```mutacao
arquivo: tools/testes/duracao-dos-casos.ts
teste: tools/testes/duracao-dos-casos.test.ts › o prazo se lê com
- return ts.isTaggedTemplateExpression(no) ? nomeNaBase(ts, no.tag) : null
+ return null
```

```mutacao
arquivo: tools/testes/duracao-dos-casos.ts
teste: tools/testes/duracao-dos-casos.test.ts › prazo de 30 s no HEAD
- if (ts.isNumericLiteral(no)) return Number(no.text)
```

```mutacao
arquivo: tools/testes/duracao-dos-casos.ts
teste: tools/testes/duracao-dos-casos.test.ts › prazo de 30 s no HEAD
- if (ts.isIdentifier(no)) return constantes.get(no.text)
```

```mutacao
arquivo: tools/testes/duracao-dos-casos.ts
teste: tools/testes/duracao-dos-casos.test.ts › não é prazo declarado
- if (!ts.isBinaryExpression(no) || no.operatorToken.kind !== ts.SyntaxKind.AsteriskToken) return undefined
+ if (!ts.isBinaryExpression(no)) return undefined
```

```mutacao
arquivo: tools/testes/duracao-dos-casos.ts
teste: tools/testes/duracao-dos-casos.test.ts › não é prazo declarado
- return esquerda === undefined || direita === undefined ? undefined : esquerda * direita
+ return direita === undefined ? undefined : (esquerda as number) * direita
```

```mutacao
arquivo: tools/testes/duracao-dos-casos.ts
teste: tools/testes/duracao-dos-casos.test.ts › não é prazo declarado
- return esquerda === undefined || direita === undefined ? undefined : esquerda * direita
+ return esquerda === undefined ? undefined : esquerda * (direita as number)
```

```mutacao
arquivo: tools/testes/duracao-dos-casos.ts
teste: tools/testes/duracao-dos-casos.test.ts › o prazo se lê com
- if (ts.isPropertyAssignment(propriedade) && propriedade.name.getText() === chave) return numero(ts, propriedade.initializer, constantes)
+ if (ts.isPropertyAssignment(propriedade)) return numero(ts, propriedade.initializer, constantes)
```

```mutacao
arquivo: tools/testes/duracao-dos-casos.ts
teste: tools/testes/duracao-dos-casos.test.ts › o arquivo .tsx
- const fonte = ts.createSourceFile(arquivo, texto, ts.ScriptTarget.Latest, true, arquivo.endsWith('.tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS)
+ const fonte = ts.createSourceFile(arquivo, texto, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS)
```

```mutacao
arquivo: tools/testes/duracao-dos-casos.ts
teste: tools/testes/duracao-dos-casos.test.ts › não é prazo declarado
- if (instrucao.expression.expression.getText() !== 'vi.setConfig' || argumento === undefined) continue
+ if (argumento === undefined) continue
```

```mutacao
arquivo: tools/testes/duracao-dos-casos.ts
teste: tools/testes/duracao-dos-casos.test.ts › não é prazo declarado
- padraoMs = doObjeto(ts, argumento, 'testTimeout', constantes) ?? padraoMs
+ padraoMs = doObjeto(ts, argumento, 'testTimeout', constantes) as number
```

```mutacao
arquivo: tools/testes/duracao-dos-casos.ts
teste: tools/testes/duracao-dos-casos.test.ts › o prazo se lê com
- if (ts.isCallExpression(no) && no.arguments.length >= 2) {
+ if (ts.isCallExpression(no) && no.arguments.length >= 1) {
```

```mutacao
arquivo: tools/testes/duracao-dos-casos.ts
teste: tools/testes/duracao-dos-casos.test.ts › o prazo do describe vale
- if (nome === 'describe' || nome === 'it' || nome === 'test') {
+ if (nome === 'it' || nome === 'test') {
```

```mutacao
arquivo: tools/testes/duracao-dos-casos.ts
teste: tools/testes/duracao-dos-casos.test.ts › o prazo se lê com
- if (nome === 'describe' || nome === 'it' || nome === 'test') {
+ if (nome === 'describe' || nome === 'test') {
```

```mutacao
arquivo: tools/testes/duracao-dos-casos.ts
teste: tools/testes/duracao-dos-casos.test.ts › o prazo se lê com
- if (nome === 'describe' || nome === 'it' || nome === 'test') {
+ if (nome === 'describe' || nome === 'it') {
```

```mutacao
arquivo: tools/testes/duracao-dos-casos.ts
teste: tools/testes/duracao-dos-casos.test.ts › o prazo se lê com
- const proprio = resto.map((argumento) => doObjeto(ts, argumento, 'timeout', constantes) ?? numero(ts, argumento, constantes)).find((prazo) => prazo !== undefined)
+ const proprio = resto.map((argumento) => numero(ts, argumento, constantes)).find((prazo) => prazo !== undefined)
```

```mutacao
arquivo: tools/testes/duracao-dos-casos.ts
teste: tools/testes/duracao-dos-casos.test.ts › prazo de 30 s no HEAD
- const proprio = resto.map((argumento) => doObjeto(ts, argumento, 'timeout', constantes) ?? numero(ts, argumento, constantes)).find((prazo) => prazo !== undefined)
+ const proprio = resto.map((argumento) => doObjeto(ts, argumento, 'timeout', constantes)).find((prazo) => prazo !== undefined)
```

```mutacao
arquivo: tools/testes/duracao-dos-casos.ts
teste: tools/testes/duracao-dos-casos.test.ts › prazo de 30 s no HEAD
- const proprio = resto.map((argumento) => doObjeto(ts, argumento, 'timeout', constantes) ?? numero(ts, argumento, constantes)).find((prazo) => prazo !== undefined)
+ const proprio = resto.map((argumento) => doObjeto(ts, argumento, 'timeout', constantes) ?? numero(ts, argumento, constantes))[0]
```

```mutacao
arquivo: tools/testes/duracao-dos-casos.ts
teste: tools/testes/duracao-dos-casos.test.ts › o prazo do describe vale
- const prazoMs = proprio ?? emVolta.prazoMs
+ const prazoMs = proprio ?? padraoMs
```

```mutacao
arquivo: tools/testes/duracao-dos-casos.ts
teste: tools/testes/duracao-dos-casos.test.ts › o prazo do describe vale
- if (nome === 'describe') {
+ if (false) {
```

```mutacao
arquivo: tools/testes/duracao-dos-casos.ts
teste: tools/testes/duracao-dos-casos.test.ts › título repetido no HEAD
- describes.set(caminho, Math.min(describes.get(caminho) ?? prazoMs, prazoMs))
+ describes.set(caminho, prazoMs)
```

```mutacao
arquivo: tools/testes/duracao-dos-casos.ts
teste: tools/testes/duracao-dos-casos.test.ts › o código mudado no caso de baixo
- const proximo = achados[indice + 1]?.no.getStart() ?? texto.length
+ const proximo = texto.length
```

```mutacao
arquivo: tools/testes/duracao-dos-casos.ts
teste: tools/testes/duracao-dos-casos.test.ts › trocar o texto do comentário
falha: toBeNull()
- trecho: stripCommentsAndTrim(texto.slice(no.getStart(), proximo)),
+ trecho: texto.slice(no.getStart(), proximo).trim(),
```

```mutacao
arquivo: tools/testes/duracao-dos-casos.ts
teste: tools/testes/duracao-dos-casos.test.ts › o prazo é do caso que contém a linha
- return casos.find((caso) => caso.inicio <= linha && linha <= caso.fim)
+ return casos.find((caso) => linha <= caso.fim)
```

```mutacao
arquivo: tools/testes/duracao-dos-casos.ts
teste: tools/testes/duracao-dos-casos.test.ts › o prazo é do caso que contém a linha
- return casos.find((caso) => caso.inicio <= linha && linha <= caso.fim)
+ return casos.find((caso) => caso.inicio <= linha)
```

```mutacao
arquivo: tools/testes/duracao-dos-casos.ts
teste: tools/testes/duracao-dos-casos.test.ts › a linha fora de toda chamada leva
falha: toBeNull()
- if (no === undefined) return head.padraoMs
+ if (no === undefined) return 0
```

```mutacao
arquivo: tools/testes/duracao-dos-casos.ts
teste: tools/testes/duracao-dos-casos.test.ts › prazo de 30 s no HEAD
- const mesmos = head.casos.filter((caso) => caso.titulo === no.titulo)
+ const mesmos = head.casos
```

```mutacao
arquivo: tools/testes/duracao-dos-casos.ts
teste: tools/testes/duracao-dos-casos.test.ts › título repetido no HEAD
- if (mesmos.length > 0) return Math.min(...mesmos.map((caso) => caso.prazoMs))
+ if (mesmos.length > 0) return Math.max(...mesmos.map((caso) => caso.prazoMs))
```

```mutacao
arquivo: tools/testes/duracao-dos-casos.ts
teste: tools/testes/duracao-dos-casos.test.ts › o prazo se lê com
falha: toBeNull()
- if (mesmos.length > 0) return Math.min(...mesmos.map((caso) => caso.prazoMs))
+ if (mesmos.length > 1) return Math.min(...mesmos.map((caso) => caso.prazoMs))
```

```mutacao
arquivo: tools/testes/duracao-dos-casos.ts
teste: tools/testes/duracao-dos-casos.test.ts › o caso que só mudou de título
falha: toBeNull()
- return retitulados.get(no.titulo) ?? no.describes.map((caminho) => head.describes.get(caminho)).find((prazo) => prazo !== undefined) ?? head.padraoMs
+ return no.describes.map((caminho) => head.describes.get(caminho)).find((prazo) => prazo !== undefined) ?? head.padraoMs
```

```mutacao
arquivo: tools/testes/duracao-dos-casos.ts
teste: tools/testes/duracao-dos-casos.test.ts › o prazo do describe vale
falha: toBeNull()
- return retitulados.get(no.titulo) ?? no.describes.map((caminho) => head.describes.get(caminho)).find((prazo) => prazo !== undefined) ?? head.padraoMs
+ return retitulados.get(no.titulo) ?? head.padraoMs
```

```mutacao
arquivo: tools/testes/duracao-dos-casos.ts
teste: tools/testes/duracao-dos-casos.test.ts › num describe novo
falha: toBeNull()
- return retitulados.get(no.titulo) ?? no.describes.map((caminho) => head.describes.get(caminho)).find((prazo) => prazo !== undefined) ?? head.padraoMs
+ return retitulados.get(no.titulo) ?? no.describes.map((caminho) => head.describes.get(caminho))[0] ?? head.padraoMs
```

```mutacao
arquivo: tools/testes/duracao-dos-casos.ts
teste: tools/testes/duracao-dos-casos.test.ts › o caso novo leva o vi.setConfig
falha: toBeNull()
- return retitulados.get(no.titulo) ?? no.describes.map((caminho) => head.describes.get(caminho)).find((prazo) => prazo !== undefined) ?? head.padraoMs
+ return retitulados.get(no.titulo) ?? no.describes.map((caminho) => head.describes.get(caminho)).find((prazo) => prazo !== undefined) ?? 0
```

```mutacao
arquivo: tools/testes/duracao-dos-casos.ts
teste: tools/testes/duracao-dos-casos.test.ts › o caso que só mudou de título
falha: toBeNull()
- const retitulados = prazosDosRetitulados(head.casos, arvore.casos)
+ const retitulados = new Map<string, number>()
```

```mutacao
arquivo: tools/testes/duracao-dos-casos.ts
teste: tools/testes/duracao-dos-casos.test.ts › com o título repetido no HEAD
- return naArvore.length === 1 && noHead.length === 1 && noHead[0]?.trecho === no.trecho
+ return noHead.length === 1 && noHead[0]?.trecho === no.trecho
```

```mutacao
arquivo: tools/testes/duracao-dos-casos.ts
teste: tools/testes/duracao-dos-casos.test.ts › com o título repetido no HEAD
- return naArvore.length === 1 && noHead.length === 1 && noHead[0]?.trecho === no.trecho
+ return naArvore.length === 1 && noHead[0]?.trecho === no.trecho
```

```mutacao
arquivo: tools/testes/duracao-dos-casos.ts
teste: tools/testes/duracao-dos-casos.test.ts › trocar o texto do comentário
- return naArvore.length === 1 && noHead.length === 1 && noHead[0]?.trecho === no.trecho
+ return naArvore.length === 1 && noHead.length === 1
```

```mutacao
arquivo: tools/testes/duracao-dos-casos.ts
teste: tools/testes/duracao-dos-casos.test.ts › o caso lento que a tarefa não tocou
falha: toBeNull()
- if (alteracao !== 'tudo' && alteracao.size === 0) return []
- const arvore = casosDoArquivoDoVitest(arquivo, readFileSync(join(raiz, arquivo), 'utf8'), padraoMs)
+ const arvore = casosDoArquivoDoVitest(arquivo, readFileSync(join(raiz, arquivo), 'utf8'), padraoMs)
+ if (alteracao !== 'tudo' && alteracao.size === 0) return medidos.map((caso) => ({ caso, limiteMs: 0 }))
```

```mutacao
arquivo: tools/testes/duracao-dos-casos.ts
teste: tools/testes/duracao-dos-casos.test.ts › 2,6 s de 5 s
- if (alteracao !== 'tudo' && alteracao.size === 0) return []
+ if (alteracao !== 'tudo') return []
```

```mutacao
arquivo: tools/testes/duracao-dos-casos.ts
teste: tools/testes/duracao-dos-casos.test.ts › a linha nova na tabela
- doComeco.set({ ...caso, linha: no?.inicio ?? caso.linha }, { caso, no })
+ doComeco.set({ ...caso }, { caso, no })
```

```mutacao
arquivo: tools/testes/duracao-dos-casos.ts
teste: tools/testes/duracao-dos-casos.test.ts › 2,6 s de 5 s
- if (no !== undefined && soMudouComentario(no, arvore, head)) continue
+ if (no !== undefined) continue
```

```mutacao
arquivo: tools/testes/duracao-dos-casos.ts
teste: tools/testes/duracao-dos-casos.test.ts › o prazo menor de agora vale
- limites.set(caso, Math.min(caso.prazoMs, Math.max(padraoMs, prazoNoHead(head, no, retitulados))) / 2)
+ limites.set(caso, Math.max(padraoMs, prazoNoHead(head, no, retitulados)) / 2)
```

```mutacao
arquivo: tools/testes/duracao-dos-casos.ts
teste: tools/testes/duracao-dos-casos.test.ts › o prazo menor de agora vale
falha: toBeNull()
- limites.set(caso, Math.min(caso.prazoMs, Math.max(padraoMs, prazoNoHead(head, no, retitulados))) / 2)
+ limites.set(caso, Math.min(caso.prazoMs, prazoNoHead(head, no, retitulados)) / 2)
```

```mutacao
arquivo: tools/testes/duracao-dos-casos.ts
teste: tools/testes/duracao-dos-casos.test.ts › o prazo posto no caso
- limites.set(caso, Math.min(caso.prazoMs, Math.max(padraoMs, prazoNoHead(head, no, retitulados))) / 2)
+ limites.set(caso, caso.prazoMs / 2)
```

```mutacao
arquivo: tools/testes/duracao-dos-casos.ts
teste: tools/testes/duracao-dos-casos.test.ts › dois casos de mesmo nome
- return arquivos.flatMap((arquivo) => lentosDoArquivo(raiz, arquivo, casos.filter((caso) => caso.arquivo === arquivo), PRAZO_PADRAO_DO_CASO_MS[projeto]))
+ return arquivos.flatMap((arquivo) => lentosDoArquivo(raiz, arquivo, casos, PRAZO_PADRAO_DO_CASO_MS[projeto]))
```

```mutacao
arquivo: tools/testes/duracao-dos-casos.ts
teste: tools/testes/duracao-dos-casos.test.ts › na integração o limite
- export const PRAZO_PADRAO_DO_CASO_MS = { unidade: 5_000, integracao: 60_000 } as const
+ export const PRAZO_PADRAO_DO_CASO_MS = { unidade: 5_000, integracao: 5_000 } as const
```

```mutacao
arquivo: tools/testes/duracao-dos-casos.ts
teste: tools/testes/duracao-dos-casos.test.ts › sem o relatório
- if (casos === null) return `o relatório de duração dos casos de ${projeto} não existe ou não se lê em ${relatorio}: o portão não mediu nada.`
+ if (casos === null) return null
```

```mutacao
arquivo: tools/testes/duracao-dos-casos.ts
teste: tools/testes/duracao-dos-casos.test.ts › a linha nova na tabela
- if (!sozinhos.has(onde)) sozinhos.set(onde, rodarSozinho(caso.arquivo, caso.linha))
+ sozinhos.set(onde, rodarSozinho(caso.arquivo, caso.linha))
```

```mutacao
arquivo: tools/testes/duracao-dos-casos.ts
teste: tools/testes/duracao-dos-casos.test.ts › a corrida sozinho que não passa
- const denovo = (sozinhos.get(onde) ?? []).filter((outro) => outro.arquivo === caso.arquivo && outro.titulo === caso.titulo)
+ const denovo = (sozinhos.get(onde) ?? []).filter((outro) => outro.titulo === caso.titulo)
```

```mutacao
arquivo: tools/testes/duracao-dos-casos.ts
teste: tools/testes/duracao-dos-casos.test.ts › a corrida sozinho que não passa
- const denovo = (sozinhos.get(onde) ?? []).filter((outro) => outro.arquivo === caso.arquivo && outro.titulo === caso.titulo)
+ const denovo = (sozinhos.get(onde) ?? []).filter((outro) => outro.arquivo === caso.arquivo)
```

```mutacao
arquivo: tools/testes/duracao-dos-casos.ts
teste: tools/testes/duracao-dos-casos.test.ts › a corrida sozinho que não passa
- if (denovo.length === 0) {
+ if (false) {
```

```mutacao
arquivo: tools/testes/duracao-dos-casos.ts
teste: tools/testes/duracao-dos-casos.test.ts › lento na carga e rápido sozinho
falha: toBeNull()
- if (sozinhoMs > limiteMs) linhas.push(`${levou} e ${segundos(sozinhoMs)} s sozinho ${limite}`)
+ linhas.push(`${levou} e ${segundos(sozinhoMs)} s sozinho ${limite}`)
```

```mutacao
arquivo: tools/testes/duracao-dos-casos.ts
teste: tools/testes/duracao-dos-casos.test.ts › duas linhas de mesmo nome
- const sozinhoMs = Math.max(...denovo.map((outro) => outro.duracaoMs))
+ const sozinhoMs = Math.min(...denovo.map((outro) => outro.duracaoMs))
```

```mutacao
arquivo: tools/testes/duracao-dos-casos.ts
teste: tools/testes/duracao-dos-casos.test.ts › 2,4 s passa
falha: toBeNull()
- if (linhas.length === 0) return null
```

```mutacao
arquivo: tools/ci/duracao-do-e2e.ts
teste: tools/ci/duracao-do-e2e.test.ts › dá o conteúdo commitado
- } catch {
- return null
- }
- }
- 
- /** Os casos dos specs de `e2e/` no HEAD. Sem HEAD (repositório sem commit), nenhum. */
+ } catch {
+ return ''
+ }
+ }
+ 
+ /** Os casos dos specs de `e2e/` no HEAD. Sem HEAD (repositório sem commit), nenhum. */
```

```mutacao
arquivo: tools/testes/duracao-dos-casos.ts
teste: tools/testes/duracao-dos-casos.test.ts › trocar o texto do comentário
falha: toBeNull()
- const naArvore = arvore.casos.filter((caso) => caso.titulo === no.titulo)
+ const naArvore = arvore.casos
```

```mutacao
arquivo: tools/testes/duracao-dos-casos.ts
teste: tools/testes/duracao-dos-casos.test.ts › trocar o texto do comentário
falha: toBeNull()
- const noHead = head.casos.filter((caso) => caso.titulo === no.titulo)
+ const noHead = head.casos
```

## Recomendações sem aplicar

Da ordem da rodada 1:

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| revisor-geral (1ª) | `.claude/skills/executar-task/SKILL.md:152` ainda diz que o portão mede só os casos de e2e; alinhar com a regra 40 | Tarefa 3.0, que altera o arquivo. A 10.0 não o toca |
| revisor-geral (1ª) | Brecha no `.tsx`: passar o tipo do arquivo ao leitor (`stripCommentsAndTrim`) | `TODO.md`: muda o comportamento da régua. Nesta tarefa fica o limite registrado (item 6) |

Da rodada 2:

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| revisor-geral (1ª e 2ª) | `.claude/skills/executar-task/SKILL.md:152` diz que o portão mede só os casos de e2e. Na 2ª: "Atualize o parágrafo, incluindo que o caso movido de arquivo conta como novo nessas duas camadas." | Tarefa 3.0, que altera o arquivo (`3_task.md`, "Arquivos previstos"). Linha no `TODO.md` com dono a 3.0 |
| revisor-geral (1ª) | Brecha no `.tsx`: passar o tipo do arquivo ao leitor (`stripCommentsAndTrim`) | `TODO.md`: muda o comportamento da régua. O limite está no cabeçalho de `tools/testes/duracao-dos-casos.ts` |
| revisor-geral (2ª) | A linha "--faltando: 72 linhas (61 blocos, 11 motivos)" parece número velho, porque o documento tem 85 blocos `mutacao` | Recusada: a linha segue o formato de `executar-task/SKILL.md` (linhas do `--faltando`, cobertas por bloco ou por motivo), e não o total de blocos. A Mesa não refez a conta |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2027-01-01 13:03:06 | 2027-01-01 13:03:21 | `tenancy-guardian` | 1 | APROVADO | aefec44c4024cdade |
| 2027-01-01 13:03:08 | 2027-01-01 13:03:28 | `privacy-guardian` | 1 | APROVADO | ada4c8f88f866e39c |
| 2027-01-01 13:03:10 | 2027-01-01 13:03:32 | `conformidade-reviewer` | 1 | APROVADO | a041d0c4f1c5c5e58 |
| 2027-01-01 13:03:12 | 2027-01-01 13:03:42 | `infra-guardian` | 1 | APROVADO | a3279397024dd6d0f |
| 2027-01-01 13:03:15 | 2027-01-01 13:04:39 | `test-engineer` | 1 | REPROVADO | a4d8fa819c18f53fb |
| 2027-01-01 13:03:17 | 2027-01-01 13:04:47 | `revisor-geral` | 1 | APROVADO | a16cefc4a2b137790 |
| 2027-01-02 02:37:40 | 2027-01-02 02:37:49 | `tenancy-guardian` | 2 | APROVADO | a4ac2feede3fcaf17 |
| 2027-01-02 02:37:43 | 2027-01-02 02:37:52 | `privacy-guardian` | 2 | APROVADO | adc390f1e76ab6269 |
| 2027-01-02 02:37:47 | 2027-01-02 02:37:57 | `conformidade-reviewer` | 2 | APROVADO | af0c28c39567df707 |
| 2027-01-02 02:37:50 | 2027-01-02 02:38:14 | `infra-guardian` | 2 | APROVADO | a6086932b850d1ba0 |
| 2027-01-02 02:38:00 | 2027-01-02 02:38:37 | `revisor-geral` | 2 | APROVADO | a53bb4cd6e13962a4 |
| 2027-01-02 02:37:56 | 2027-01-02 02:38:50 | `test-engineer` | 2 | APROVADO | ace6f7eb63500296a |
