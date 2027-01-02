# Tarefa 6.0 — Os documentos das duas specs se juntam, e a base fixa não estoura no commit

**Funcionalidade:** specs-em-paralelo · **Depende de:** nenhuma
**Subagentes obrigatórios:** `tenancy-guardian`, `privacy-guardian`, `conformidade-reviewer`, `infra-guardian`
**Porte:** grande

## Objetivo

Acréscimos das duas specs nos cinco documentos entram os dois, e a mesma linha alterada é conflito à vista. O commit que passa do teto da base é recusado, com ou sem papel.

## Contexto necessário

- `techspec.md` §5.3, §7, §12 (drivers); `prd.md` RF11, RF12, §6
- `cenarios.md`, parte D (o texto do teto)
- `harness/base-fixa.test.ts`: a medida de hoje, que passa a usar a mesma função
- `tools/processo/guardioes-por-caminho.ts`: `git-hooks/` já pede os quatro; a tabela não muda
- `.claude/rules/40-testes.md`. Cada id da tabela de testes está no `cenarios.md`, parte B ou C, com a mutação que o derruba

## Subtarefas

- [x] 6.1 — **Primeiro**, a premissa da §12: de que pasta o git chama o driver, num `worktree`, e o `--remerge-diff`. Se não valer, pare: `DIVERGÊNCIA`
- [x] 6.2 — `juncao-de-documento.ts`: `git merge-file --diff3`, só as inserções, e a conferência de chave no documento inteiro
- [x] 6.3 — `base-fixa.ts`, `pre-commit` e `pre-merge-commit`: leem o índice, e só chamam o node se ele leva `CLAUDE.md` ou `.claude/rules/`
- [x] 6.4 — `.gitattributes` e o `prepare`; `knip.json`, se acusar o arquivo novo
- [x] 6.5 — Confira na execução a folga de cinco linhas do `CLAUDE.md` (RF12.7) e escreva o número aqui
  - Folga em 01/01/2027, medida por `baseDoIndice`: base de 39.114 B, **886 B** abaixo do teto. A linha do índice conta 100 B
    (`BYTES_DE_UMA_LINHA_DE_INDICE`; nove em cada dez das 72 de hoje cabem em 86 B): cabem 8, e o RF12.7 pede 5
- [x] 6.6 — Testes

## Arquivos previstos

|Arquivo|Novo ou alterado|
|---|---|
|`tools/processo/git-hooks/juncao-de-documento.ts`|novo|
|`tools/processo/git-hooks/pre-commit`|novo|
|`tools/processo/git-hooks/pre-merge-commit`|novo|
|`tools/processo/base-fixa.ts`|novo|
|`tools/processo/base-fixa.test.ts`|novo|
|`tools/processo/base-fixa.int.test.ts`|novo|
|`tools/processo/juncao-de-documento.int.test.ts`|novo|
|`tools/processo/harness/base-fixa.test.ts`|alterado|
|`tools/processo/harness/instalacao.test.ts`|alterado|
|`tools/processo/harness/guardioes.test.ts`|alterado|
|`.gitattributes`|alterado|
|`package.json`|alterado|
|`knip.json`|alterado|

## Testes que provam a regra

|Cenário|Tipo|O que prova|O que distingue|Caso|
|---|---|---|---|---|
|RF9.17|processo|`D92` com dois títulos: conflito|o `conferir` é da 7.0|`juncao-de-documento.int.test.ts` › D92 com títulos diferentes (dois casos)|
|RF11.1|processo|duas inserções entram, cada uma uma vez|trecho real dos cinco|idem › cada uma uma vez, a que chega antes (cinco)|
|RF11.2|processo|alterada pelos dois; apagada; altera e insere|três casos|idem › as versões ficam entre as marcas, com a base (três); as duas versões ficam à vista (cinco documentos); o segundo trecho; sete sinais de igual; CRLF|
|RF11.3|processo|o mesmo dado, texto diferente: conflito|junto, uma linha no meio, a 40|idem › no mesmo ponto; com uma linha no meio; a 40 linhas; a linha que ficou no conflito; a cópia que só está no lado que chega|
|RF11.4|processo|o mesmo título em pontos distantes|—|idem › o mesmo título de seção inserido pelos dois|
|RF11.6|processo|chave normalizada; tabelas diferentes não|parêntese, negrito, espaço, maiúscula|idem › o mesmo nome com … diferente (oito); a mesma primeira célula em duas tabelas (duas)|
|RF11.7|processo|driver que falha deixa conflito|—|idem › o merge-file que falha; o driver que não carrega|
|RF11.8|unidade e processo|atributos, `prepare`, clone sem driver e guardião|quatro casos|`harness/instalacao.test.ts` (atributos e `prepare`); `juncao-de-documento.int.test.ts` › sem o driver no git config; `harness/guardioes.test.ts` › a junção dos documentos|
|RF11.9|processo|o merge passa nas duas conferências|—|`juncao-de-documento.int.test.ts` › o ci:conferir-entregas e o linhas.ts conferir|
|RF11.10|processo|a junção não tira a linha da tabela dela|texto em quem chega, daqui, nos dois; mesmo dado e outro|`juncao-de-documento.int.test.ts` › fica em conflito, com cada lado inteiro (cinco); o parágrafo do lado daqui não tira linha; o mesmo dado com o parágrafo do lado daqui; duas seções novas|
|RF12.1|processo|acima: recusado, com os bytes; no limite: passa|sem papel, só documento|`base-fixa.int.test.ts` › um byte acima; no limite exato|
|RF12.2|processo|vale o índice|disco abaixo|idem › acima no índice e curto no disco; curto no índice e acima no disco|
|RF12.3|processo|a soma do merge limpo|cada lado cabe|idem › o pre-merge-commit recusa (dois)|
|RF12.4|processo|só `.claude/rules/`; fora dos dois, sem node|node falso que acusa a chamada|idem › só altera uma regra; não toca os dois caminhos (commit e merge); sem node|
|RF12.5|unidade|quatro linhas avisam, cinco não|os dois lados|`base-fixa.test.ts` › folga para quatro; folga para cinco|
|RF12.7|validação|a folga de hoje|o número, no documento|o número na subtarefa 6.5|
|Parte D|unidade|o texto do teto|por inteiro|`base-fixa.test.ts` › acima do teto: recusa com os bytes a mais|

## Como testar

- **Commit e merge reais:** `hook-git.int.test.ts › o documento ruim no índice e bom no disco é recusado: vale o índice` e `› o merge limpo de outra linha…` (`repositorio`, `commitar`, `ambiente(undefined)` para sem papel)
- **PATH sem node:** `› sem papel passa: o PATH sem node…`
- **`prepare`:** `instalacao.test.ts › aponta a pasta dos scripts do git hook…`
- **Limite:** `harness/base-fixa.test.ts › base fixa acima de 40.000 B…`
- **Trechos:** copie as linhas reais dos cinco documentos; nada com dado de pessoa
- **Rodar:** `npx vitest run --project processo tools/processo/juncao-de-documento.int.test.ts`
- **Armadilha:** o `hook-git.int.test.ts` roda sempre: os hooks novos não podem recusar o que ele commita

## Autoconferência

Plano: o driver (`juncao-de-documento.ts`), a medida (`base-fixa.ts`) com os dois hooks, o `.gitattributes`, o `prepare`, o
`knip.json`, e os testes da tabela. O `harness/base-fixa.test.ts` passa a importar a soma, o teto e a leitura do `paths:`.

1. **Mutação:** os blocos de "Mutações", também dos scripts de shell, do `.gitattributes` e do `package.json`.
2. **Texto na tela:** não há tela.
3. **Segundo dado:** cada conflito tem o vizinho que não é (outra tabela, cerco de código, repetição que já vinha de um lado, célula
   vazia, texto só do lado daqui, duas seções novas); o teto, o lado de cada fronteira; o filtro, o commit e o merge que não tocam os dois caminhos.
4. **Checagem anterior:** o `hook-git` dos commits de papel não responde antes: os testes são sem papel. O teste confere o texto
   da recusa, e não só o código de saída.
5. **Resultado:** o que se lê é o documento depois do merge, o estado no índice e o commit criado ou não. O node falso prova que seria
   chamado no commit que toca o `CLAUDE.md`, antes de provar que não é nos outros.
6. **Guarda nova:** o driver que falha e o que não carrega deixam conflito; sem node, o commit que toca a base é recusado. Os
   contornos que sobram (`--no-verify`, `commit-tree`, `rebase`) estão no cabeçalho do `base-fixa.ts`: ali quem acusa é o
   `harness/base-fixa.test.ts`, na unidade.
7. **Comentário:** conferido contra o código. "O teste acusa na esteira": `npm run test` roda o projeto `unidade`, que coleta
   `tools/processo/harness/`.
8. **Divergência:** nenhuma regra muda.
9. **Peça que já existe:** `git merge-file` faz a junção (D81); `temCaminho` e a soma saíram do `harness/base-fixa.test.ts`, sem cópia.
10. **Concorrência:** o git roda o driver um arquivo por vez, sobre os temporários dele; nada é compartilhado entre duas corridas.
11. **Isolamento e casos:** sem query. A coluna "Caso" da tabela diz o de cada linha.
12. **Guardiões:** sem tabela, rota nem dado de pessoa (regra 10 não se toca). Regra 20: a junção nunca apaga nem duplica linha do
    mapa sem conflito (RF11.3, RF11.7, RF11.10), os trechos de teste só têm o tipo do dado, e o hook imprime só bytes. Regra 70: sem IA.
    Regra 80: nada em produção; o hook só chama o node quando o índice leva a base. `achados/indice.md`: só a revisão da spec.
13. **Número:** a linha de índice de 100 B sai do `CLAUDE.md` de hoje (6.5).

A §12 da `techspec.md` (drivers) foi provada antes do código: os dois primeiros casos do `juncao-de-documento.int.test.ts`.

## Fora do escopo desta tarefa

O `_journal.json` (5.0). A impressão do mapa e a recusa sem driver (7.0). O texto do `registrar-decisao` (1.0).

## Divergências resolvidas nesta tarefa

| Divergência | Motivo | Onde está na spec |
|---|---|---|
| Nem todo trecho em que os dois só inseriram se junta: se o daqui começa numa linha de tabela e o de quem chega tem texto, fica em conflito | Juntar punha a linha daqui depois do texto, fora da tabela, e o mesmo dado entrava duas vezes sem aviso (`privacy-guardian`, 1ª; `prd.md` §6) | `techspec.md` §5.3; `cenarios.md` RF11.10 |
| Saída do `merge-file` diferente de 0 sem conflito que se leia é falha do driver | Em CRLF as marcas terminam em `\r` e passavam por texto, com saída 0 (`infra-guardian`, 1ª) | `techspec.md` §5.3; `cenarios.md`: não descreve |

## Mutações

`--faltando`: 2 linhas (0 blocos, 2 motivos). As outras linhas novas têm bloco abaixo.

Sem bloco, com o motivo:

- `linha.split('|')[1] ?? ''` (`juncao-de-documento.ts`): a linha de tabela começa com `|`, então o índice 1 existe; é do tipo.
- `doResultado[indice] ?? ''` (idem): as duas listas têm o mesmo tamanho; é do tipo.

Nos blocos do driver, o vermelho que passa pelo `catch` é efeito da cláusula tirada, e não erro de escrita: sem a marca `<` ou a
`>`, nenhum conflito se lê e a guarda do `merge-file` lança; sem `conflito === null` ou `typeof trecho !== 'string'` (em
`resolverInsercoes`), a linha comum é lida como conflito e o driver lança; os dois que afrouxam a condição dessa guarda a fazem
lançar onde não devia; e os três de `o merge-file que falha` provam o próprio `catch`.

```mutacao
arquivo: tools/processo/base-fixa.ts
teste: tools/processo/harness/base-fixa.test.ts › paths: escrito no corpo da regra
-const cabecalho = /^---\n([\s\S]*?)\n---\n/.exec(texto)?.[1] ?? ''
+const cabecalho = texto
```

```mutacao
arquivo: tools/processo/base-fixa.ts
teste: tools/processo/harness/base-fixa.test.ts › paths: com lista vazia
-return /^paths:[ \t]*\n(?:[ \t]+-[ \t]+\S.*\n)+/m.test(`${cabecalho}\n`)
+return cabecalho.includes('paths:')
```

```mutacao
arquivo: tools/processo/base-fixa.ts
teste: tools/processo/base-fixa.test.ts › conta em bytes
-regras.filter((regra) => !temCaminho(regra)).reduce((soma, regra) => soma + emBytes(regra), emBytes(claude))
+regras.reduce((soma, regra) => soma + emBytes(regra), emBytes(claude))
```

```mutacao
arquivo: tools/processo/base-fixa.ts
teste: tools/processo/base-fixa.test.ts › conta em bytes
-const emBytes = (texto: string): number => Buffer.byteLength(texto, 'utf8')
+const emBytes = (texto: string): number => texto.length
```

```mutacao
arquivo: tools/processo/base-fixa.ts
teste: tools/processo/base-fixa.test.ts › um byte acima já recusa
-if (folga < 0) {
+if (folga <= 0) {
```

```mutacao
arquivo: tools/processo/base-fixa.ts
teste: tools/processo/base-fixa.test.ts › folga para quatro linhas
-const apertada = folga < LINHAS_DE_FOLGA * BYTES_DE_UMA_LINHA_DE_INDICE
+const apertada = false
```

```mutacao
arquivo: tools/processo/base-fixa.ts
teste: tools/processo/base-fixa.test.ts › folga para cinco linhas
-const apertada = folga < LINHAS_DE_FOLGA * BYTES_DE_UMA_LINHA_DE_INDICE
+const apertada = folga <= LINHAS_DE_FOLGA * BYTES_DE_UMA_LINHA_DE_INDICE
```

```mutacao
arquivo: tools/processo/base-fixa.ts
teste: tools/processo/base-fixa.test.ts › folga para cinco linhas
-export const LINHAS_DE_FOLGA = 5
+export const LINHAS_DE_FOLGA = 4
```

```mutacao
arquivo: tools/processo/base-fixa.ts
teste: tools/processo/base-fixa.test.ts › folga para quatro linhas
-return { recusa: null, aviso: apertada ? `Base fixa em ${medida(bytes)}, a ${medida(folga)} do teto de ${medida(TETO_DA_BASE_FIXA)}: cabem menos de ${String(LINHAS_DE_FOLGA)} linhas de índice.` : null }
+return { recusa: null, aviso: null }
```

```mutacao
arquivo: tools/processo/base-fixa.ts
teste: tools/processo/base-fixa.int.test.ts › o arquivo sem número e o de subpasta
-const regras = noIndice.filter((caminho) => caminho === `${PASTA_DAS_REGRAS}/${basename(caminho)}` && ehRegra(basename(caminho)))
+const regras = noIndice.filter((caminho) => ehRegra(basename(caminho)))
```

```mutacao
arquivo: tools/processo/base-fixa.ts
teste: tools/processo/base-fixa.int.test.ts › o arquivo sem número e o de subpasta
-const regras = noIndice.filter((caminho) => caminho === `${PASTA_DAS_REGRAS}/${basename(caminho)}` && ehRegra(basename(caminho)))
+const regras = noIndice.filter((caminho) => caminho === `${PASTA_DAS_REGRAS}/${basename(caminho)}`)
```

```mutacao
arquivo: tools/processo/base-fixa.ts
teste: tools/processo/base-fixa.int.test.ts › sem CLAUDE.md no índice
-return somaDaBaseFixa(noIndice.includes('CLAUDE.md') ? ler('CLAUDE.md') : '', regras.map(ler))
+return somaDaBaseFixa(ler('CLAUDE.md'), regras.map(ler))
```

```mutacao
arquivo: tools/processo/base-fixa.ts
teste: tools/processo/base-fixa.int.test.ts › acima no índice e curto no disco
falha: criou).toBe(false)
-const ler = (caminho: string): string => git('cat-file', 'blob', `:${caminho}`)
+const ler = (caminho: string): string => execFileSync('cat', [caminho], { cwd: raiz, encoding: 'utf8' })
```

```mutacao
arquivo: tools/processo/base-fixa.ts
teste: tools/processo/base-fixa.int.test.ts › um byte acima: recusado
falha: criou).toBe(false)
-if (basename(process.argv[1] ?? '') === 'base-fixa.ts') {
+if (false) {
```

```mutacao
arquivo: tools/processo/base-fixa.ts
teste: tools/processo/base-fixa.int.test.ts › no limite exato
-const dito = recusa ?? aviso
+const dito = recusa
```

```mutacao
arquivo: tools/processo/base-fixa.ts
teste: tools/processo/base-fixa.int.test.ts › um byte acima: recusado
-if (dito !== null) process.stderr.write(`${dito}\n`)
+if (false) process.stderr.write(`${dito}\n`)
```

```mutacao
arquivo: tools/processo/base-fixa.ts
teste: tools/processo/base-fixa.int.test.ts › um byte acima: recusado
falha: criou).toBe(false)
-process.exitCode = recusa === null ? 0 : 1
+process.exitCode = 0
```

```mutacao
arquivo: tools/processo/git-hooks/pre-commit
teste: tools/processo/base-fixa.int.test.ts › o que toca, chama
falha: chamado()).toBe(false)
-git diff --cached --quiet -- CLAUDE.md .claude/rules && exit 0
+:
```

```mutacao
arquivo: tools/processo/git-hooks/pre-commit
teste: tools/processo/base-fixa.int.test.ts › só altera uma regra
falha: criou).toBe(false)
-git diff --cached --quiet -- CLAUDE.md .claude/rules && exit 0
+git diff --cached --quiet -- CLAUDE.md && exit 0
```

```mutacao
arquivo: tools/processo/git-hooks/pre-commit
teste: tools/processo/base-fixa.int.test.ts › um byte acima: recusado
falha: criou).toBe(false)
-git diff --cached --quiet -- CLAUDE.md .claude/rules && exit 0
+git diff --cached --quiet -- .claude/rules && exit 0
```

```mutacao
arquivo: tools/processo/git-hooks/pre-commit
teste: tools/processo/base-fixa.int.test.ts › um byte acima: recusado
falha: criou).toBe(false)
-exec node "$(git rev-parse --show-toplevel)/tools/processo/base-fixa.ts"
+exit 0
```

```mutacao
arquivo: tools/processo/git-hooks/pre-merge-commit
teste: tools/processo/base-fixa.int.test.ts › a regra chega
falha: criou).toBe(false)
-exec node "$(git rev-parse --show-toplevel)/tools/processo/base-fixa.ts"
+exit 0
```

```mutacao
arquivo: tools/processo/git-hooks/pre-merge-commit
teste: tools/processo/base-fixa.int.test.ts › a regra chega
falha: criou).toBe(false)
-git diff --cached --quiet -- CLAUDE.md .claude/rules && exit 0
+git diff --cached --quiet -- CLAUDE.md && exit 0
```

```mutacao
arquivo: tools/processo/git-hooks/pre-merge-commit
teste: tools/processo/base-fixa.int.test.ts › o CLAUDE.md chega
falha: criou).toBe(false)
-git diff --cached --quiet -- CLAUDE.md .claude/rules && exit 0
+git diff --cached --quiet -- .claude/rules && exit 0
```

```mutacao
arquivo: tools/processo/git-hooks/pre-merge-commit
teste: tools/processo/base-fixa.int.test.ts › o merge que não toca os dois caminhos
falha: chamado()).toBe(false)
-git diff --cached --quiet -- CLAUDE.md .claude/rules && exit 0
+:
```

```mutacao
arquivo: .gitattributes
teste: tools/processo/harness/instalacao.test.ts › dá o driver aos cinco documentos
-docs/lgpd.md merge=documento
+docs/lgpd.md merge=union
```

```mutacao
arquivo: .gitattributes
teste: tools/processo/harness/instalacao.test.ts › dá o driver aos cinco documentos
-docs/interface.md merge=documento
```

```mutacao
arquivo: .gitattributes
teste: tools/processo/harness/instalacao.test.ts › dá o driver aos cinco documentos
-docs/modelo-de-dados.md merge=documento
```

```mutacao
arquivo: .gitattributes
teste: tools/processo/harness/instalacao.test.ts › dá o driver aos cinco documentos
-docs/decisoes.md merge=documento
```

```mutacao
arquivo: .gitattributes
teste: tools/processo/harness/instalacao.test.ts › dá o driver aos cinco documentos
-/CLAUDE.md merge=documento
+CLAUDE.md merge=documento
```

```mutacao
arquivo: package.json
teste: tools/processo/juncao-de-documento.int.test.ts › cada uma uma vez
-"prepare": "git config core.hooksPath tools/processo/git-hooks && git config merge.documento.driver 'node tools/processo/git-hooks/juncao-de-documento.ts %O %A %B %L'",
+"prepare": "git config core.hooksPath tools/processo/git-hooks",
```

```mutacao
arquivo: tools/processo/guardioes-por-caminho.ts
teste: tools/processo/harness/guardioes.test.ts › a junção dos documentos
-'tools/processo/git-hooks/',
```

```mutacao
arquivo: tools/processo/git-hooks/juncao-de-documento.ts
teste: tools/processo/juncao-de-documento.int.test.ts › cada uma uma vez
-if (linha === `${marca('<', TAMANHO_INTERNO)} daqui`) {
+if (false) {
```

```mutacao
arquivo: tools/processo/git-hooks/juncao-de-documento.ts
teste: tools/processo/juncao-de-documento.int.test.ts › cada uma uma vez
-} else if (conflito === null) trechos.push(linha)
+} else if (false) trechos.push(linha)
```

```mutacao
arquivo: tools/processo/git-hooks/juncao-de-documento.ts
teste: tools/processo/juncao-de-documento.int.test.ts › os dois alteram a mesma linha
-else if (linha === `${marca('|', TAMANHO_INTERNO)} base`) lado = 'base'
+else if (false) lado = 'base'
```

```mutacao
arquivo: tools/processo/git-hooks/juncao-de-documento.ts
teste: tools/processo/juncao-de-documento.int.test.ts › cada uma uma vez
-else if (linha === marca('=', TAMANHO_INTERNO)) lado = 'deLa'
+else if (false) lado = 'deLa'
```

```mutacao
arquivo: tools/processo/git-hooks/juncao-de-documento.ts
teste: tools/processo/juncao-de-documento.int.test.ts › cada uma uma vez
-else if (linha === `${marca('>', TAMANHO_INTERNO)} deLa`) {
+else if (false) {
```

```mutacao
arquivo: tools/processo/git-hooks/juncao-de-documento.ts
teste: tools/processo/juncao-de-documento.int.test.ts › cada uma uma vez
 trechos.push(conflito)
-conflito = null
```

```mutacao
arquivo: tools/processo/git-hooks/juncao-de-documento.ts
teste: tools/processo/juncao-de-documento.int.test.ts › cada uma uma vez
-trechos.flatMap((trecho) => (typeof trecho !== 'string' && trecho.base.length === 0 && !tiraDaTabela(trecho) ? [...trecho.deLa, ...trecho.daqui] : [trecho]))
+trechos.flatMap((trecho) => (trecho.base.length === 0 && !tiraDaTabela(trecho) ? [...trecho.deLa, ...trecho.daqui] : [trecho]))
```

```mutacao
arquivo: tools/processo/git-hooks/juncao-de-documento.ts
teste: tools/processo/juncao-de-documento.int.test.ts › os dois alteram a mesma linha
-trechos.flatMap((trecho) => (typeof trecho !== 'string' && trecho.base.length === 0 && !tiraDaTabela(trecho) ? [...trecho.deLa, ...trecho.daqui] : [trecho]))
+trechos.flatMap((trecho) => (typeof trecho !== 'string' && !tiraDaTabela(trecho) ? [...trecho.deLa, ...trecho.daqui] : [trecho]))
```

```mutacao
arquivo: tools/processo/git-hooks/juncao-de-documento.ts
teste: tools/processo/juncao-de-documento.int.test.ts › cada uma uma vez
-trechos.flatMap((trecho) => (typeof trecho !== 'string' && trecho.base.length === 0 && !tiraDaTabela(trecho) ? [...trecho.deLa, ...trecho.daqui] : [trecho]))
+trechos.flatMap((trecho) => (typeof trecho !== 'string' && trecho.base.length === 0 && !tiraDaTabela(trecho) ? [...trecho.daqui, ...trecho.deLa] : [trecho]))
```

```mutacao
arquivo: tools/processo/git-hooks/juncao-de-documento.ts
teste: tools/processo/juncao-de-documento.int.test.ts › cada uma uma vez
-trechos.flatMap((trecho) => (typeof trecho !== 'string' && trecho.base.length === 0 && !tiraDaTabela(trecho) ? [...trecho.deLa, ...trecho.daqui] : [trecho]))
+trechos.flatMap((trecho) => (typeof trecho !== 'string' && trecho.base.length === 0 && !tiraDaTabela(trecho) ? [...trecho.daqui] : [trecho]))
```

```mutacao
arquivo: tools/processo/git-hooks/juncao-de-documento.ts
teste: tools/processo/juncao-de-documento.int.test.ts › com negrito diferente
falha: not.toBe(0)
-const normalizar = (texto: string): string => texto.replace(/\*|`|__/g, '').replace(/\s+/g, ' ').toLowerCase()
+const normalizar = (texto: string): string => texto.replace(/`|__/g, '').replace(/\s+/g, ' ').toLowerCase()
```

```mutacao
arquivo: tools/processo/git-hooks/juncao-de-documento.ts
teste: tools/processo/juncao-de-documento.int.test.ts › com código diferente
falha: not.toBe(0)
-const normalizar = (texto: string): string => texto.replace(/\*|`|__/g, '').replace(/\s+/g, ' ').toLowerCase()
+const normalizar = (texto: string): string => texto.replace(/\*|__/g, '').replace(/\s+/g, ' ').toLowerCase()
```

```mutacao
arquivo: tools/processo/git-hooks/juncao-de-documento.ts
teste: tools/processo/juncao-de-documento.int.test.ts › com negrito com sublinhado diferente
falha: not.toBe(0)
-const normalizar = (texto: string): string => texto.replace(/\*|`|__/g, '').replace(/\s+/g, ' ').toLowerCase()
+const normalizar = (texto: string): string => texto.replace(/\*|`/g, '').replace(/\s+/g, ' ').toLowerCase()
```

```mutacao
arquivo: tools/processo/git-hooks/juncao-de-documento.ts
teste: tools/processo/juncao-de-documento.int.test.ts › com espaço a mais diferente
falha: not.toBe(0)
-const normalizar = (texto: string): string => texto.replace(/\*|`|__/g, '').replace(/\s+/g, ' ').toLowerCase()
+const normalizar = (texto: string): string => texto.replace(/\*|`|__/g, '').toLowerCase()
```

```mutacao
arquivo: tools/processo/git-hooks/juncao-de-documento.ts
teste: tools/processo/juncao-de-documento.int.test.ts › com maiúscula diferente
falha: not.toBe(0)
-const normalizar = (texto: string): string => texto.replace(/\*|`|__/g, '').replace(/\s+/g, ' ').toLowerCase()
+const normalizar = (texto: string): string => texto.replace(/\*|`|__/g, '').replace(/\s+/g, ' ')
```

```mutacao
arquivo: tools/processo/git-hooks/juncao-de-documento.ts
teste: tools/processo/juncao-de-documento.int.test.ts › com parêntese diferente
falha: not.toBe(0)
-return (normalizar(celula).split(/[(:;]/)[0] ?? '').trim()
+return (normalizar(celula).split(/[:;]/)[0] ?? '').trim()
```

```mutacao
arquivo: tools/processo/git-hooks/juncao-de-documento.ts
teste: tools/processo/juncao-de-documento.int.test.ts › com dois pontos diferente
falha: not.toBe(0)
-return (normalizar(celula).split(/[(:;]/)[0] ?? '').trim()
+return (normalizar(celula).split(/[(;]/)[0] ?? '').trim()
```

```mutacao
arquivo: tools/processo/git-hooks/juncao-de-documento.ts
teste: tools/processo/juncao-de-documento.int.test.ts › com ponto e vírgula diferente
falha: not.toBe(0)
-return (normalizar(celula).split(/[(:;]/)[0] ?? '').trim()
+return (normalizar(celula).split(/[(:]/)[0] ?? '').trim()
```

```mutacao
arquivo: tools/processo/git-hooks/juncao-de-documento.ts
teste: tools/processo/juncao-de-documento.int.test.ts › primeira célula vazia
-return (normalizar(celula).split(/[(:;]/)[0] ?? '').trim()
+return (normalizar(celula).split(/[(:;]/)[0] ?? '')
```

```mutacao
arquivo: tools/processo/git-hooks/juncao-de-documento.ts
teste: tools/processo/juncao-de-documento.int.test.ts › dentro do cerco ```
-if (/^\s*(```|~~~)/.test(linha)) {
+if (/^\s*(~~~)/.test(linha)) {
```

```mutacao
arquivo: tools/processo/git-hooks/juncao-de-documento.ts
teste: tools/processo/juncao-de-documento.int.test.ts › dentro do cerco ~~~
-if (/^\s*(```|~~~)/.test(linha)) {
+if (/^\s*(```)/.test(linha)) {
```

```mutacao
arquivo: tools/processo/git-hooks/juncao-de-documento.ts
teste: tools/processo/juncao-de-documento.int.test.ts › o mesmo título de seção
falha: not.toBe(0)
-cercado = !cercado
+cercado = true
```

```mutacao
arquivo: tools/processo/git-hooks/juncao-de-documento.ts
teste: tools/processo/juncao-de-documento.int.test.ts › dentro do cerco ```
-if (cercado) return null
```

```mutacao
arquivo: tools/processo/git-hooks/juncao-de-documento.ts
teste: tools/processo/juncao-de-documento.int.test.ts › com uma linha no meio
falha: not.toBe(0)
-if (ehDeTabela(linha)) {
+if (false) {
```

```mutacao
arquivo: tools/processo/git-hooks/juncao-de-documento.ts
teste: tools/processo/juncao-de-documento.int.test.ts › sob títulos diferentes
-if (tabela === null) {
+if (false) {
```

```mutacao
arquivo: tools/processo/git-hooks/juncao-de-documento.ts
teste: tools/processo/juncao-de-documento.int.test.ts › sob títulos diferentes
-tabela = `${titulo}\n${normalizar(linha)}`
+tabela = normalizar(linha)
```

```mutacao
arquivo: tools/processo/git-hooks/juncao-de-documento.ts
teste: tools/processo/juncao-de-documento.int.test.ts › com cabeçalhos diferentes
-tabela = `${titulo}\n${normalizar(linha)}`
+tabela = titulo
```

```mutacao
arquivo: tools/processo/git-hooks/juncao-de-documento.ts
teste: tools/processo/juncao-de-documento.int.test.ts › com cabeçalhos diferentes
-tabela = null
 if (/^#{1,6} /.test(linha)) {
```

```mutacao
arquivo: tools/processo/git-hooks/juncao-de-documento.ts
teste: tools/processo/juncao-de-documento.int.test.ts › primeira célula vazia
-return chave === '' ? null : `linha\n${tabela}\n${chave}`
+return `linha\n${tabela}\n${chave}`
```

```mutacao
arquivo: tools/processo/git-hooks/juncao-de-documento.ts
teste: tools/processo/juncao-de-documento.int.test.ts › o mesmo título de seção
falha: not.toBe(0)
-if (/^#{1,6} /.test(linha)) {
+if (false) {
```

```mutacao
arquivo: tools/processo/git-hooks/juncao-de-documento.ts
teste: tools/processo/juncao-de-documento.int.test.ts › D92 com títulos diferentes em docs/decisoes.md
falha: not.toBe(0)
-const decisao = /^\*\*(D\d+)\b/.exec(linha)?.[1]
+const decisao = /^\*\*(D\d+.*)/.exec(linha)?.[1]
```

```mutacao
arquivo: tools/processo/git-hooks/juncao-de-documento.ts
teste: tools/processo/juncao-de-documento.int.test.ts › D92 com títulos diferentes em docs/decisoes.md
-return decisao === undefined ? null : `decisao\n${decisao}`
+return null
```

```mutacao
arquivo: tools/processo/git-hooks/juncao-de-documento.ts
teste: tools/processo/juncao-de-documento.int.test.ts › com uma linha no meio
falha: not.toBe(0)
-for (const chave of daLeitura) if (chave !== null) contagem.set(chave, (contagem.get(chave) ?? 0) + 1)
+for (const chave of daLeitura) if (chave !== null) contagem.set(chave, 1)
```

```mutacao
arquivo: tools/processo/git-hooks/juncao-de-documento.ts
teste: tools/processo/juncao-de-documento.int.test.ts › com uma linha no meio
falha: not.toBe(0)
-const leitura = trechos.flatMap((trecho, posicao) => (typeof trecho === 'string' ? [{ linha: trecho, posicao }] : trecho[lado].map((linha) => ({ linha, posicao }))))
+const leitura = trechos.flatMap((trecho, posicao) => (typeof trecho === 'string' ? [] : trecho[lado].map((linha) => ({ linha, posicao }))))
```

```mutacao
arquivo: tools/processo/git-hooks/juncao-de-documento.ts
teste: tools/processo/juncao-de-documento.int.test.ts › a linha que ficou no conflito
-const leitura = trechos.flatMap((trecho, posicao) => (typeof trecho === 'string' ? [{ linha: trecho, posicao }] : trecho[lado].map((linha) => ({ linha, posicao }))))
+const leitura = trechos.flatMap((trecho, posicao) => (typeof trecho === 'string' ? [{ linha: trecho, posicao }] : []))
```

```mutacao
arquivo: tools/processo/git-hooks/juncao-de-documento.ts
teste: tools/processo/juncao-de-documento.int.test.ts › cada uma uma vez
-const nova = (noResultado.get(chave) ?? 0) > 1 && dosLados.every((dele) => (dele.get(chave) ?? 0) <= 1)
+const nova = dosLados.every((dele) => (dele.get(chave) ?? 0) <= 1)
```

```mutacao
arquivo: tools/processo/git-hooks/juncao-de-documento.ts
teste: tools/processo/juncao-de-documento.int.test.ts › já se repetia num dos lados
-const nova = (noResultado.get(chave) ?? 0) > 1 && dosLados.every((dele) => (dele.get(chave) ?? 0) <= 1)
+const nova = (noResultado.get(chave) ?? 0) > 1
```

```mutacao
arquivo: tools/processo/git-hooks/juncao-de-documento.ts
teste: tools/processo/juncao-de-documento.int.test.ts › já se repetia num dos lados
-const nova = (noResultado.get(chave) ?? 0) > 1 && dosLados.every((dele) => (dele.get(chave) ?? 0) <= 1)
+const nova = (noResultado.get(chave) ?? 0) > 1 && dosLados.some((dele) => (dele.get(chave) ?? 0) <= 1)
```

```mutacao
arquivo: tools/processo/git-hooks/juncao-de-documento.ts
teste: tools/processo/juncao-de-documento.int.test.ts › com uma linha no meio
falha: not.toBe(0)
-const nova = (noResultado.get(chave) ?? 0) > 1 && dosLados.every((dele) => (dele.get(chave) ?? 0) <= 1)
+const nova = (noResultado.get(chave) ?? 0) > 1 && dosLados.every((dele) => (dele.get(chave) ?? 0) < 1)
```

```mutacao
arquivo: tools/processo/git-hooks/juncao-de-documento.ts
teste: tools/processo/juncao-de-documento.int.test.ts › com uma linha no meio
falha: not.toBe(0)
-return nova ? [posicao] : []
+return []
```

```mutacao
arquivo: tools/processo/git-hooks/juncao-de-documento.ts
teste: tools/processo/juncao-de-documento.int.test.ts › a linha que ficou no conflito
falha: not.toContain(`${ROTULO}
-if (typeof trecho !== 'string') return [trecho]
```

```mutacao
arquivo: tools/processo/git-hooks/juncao-de-documento.ts
teste: tools/processo/juncao-de-documento.int.test.ts › com uma linha no meio
-const resultado = trechos.flatMap((trecho, posicao) => (marcadas.has(posicao) ? marcar(trecho, tamanho) : [trecho]))
+const resultado = trechos.flatMap((trecho, posicao) => [trecho])
```

```mutacao
arquivo: tools/processo/git-hooks/juncao-de-documento.ts
teste: tools/processo/juncao-de-documento.int.test.ts › os dois alteram a mesma linha
-writeFileSync(daqui, resultado.flatMap((trecho) => (typeof trecho === 'string' ? [trecho] : escreverConflito(trecho, tamanho))).join('\n'))
+writeFileSync(daqui, resultado.flatMap((trecho) => [trecho]).join('\n'))
```

```mutacao
arquivo: tools/processo/git-hooks/juncao-de-documento.ts
teste: tools/processo/juncao-de-documento.int.test.ts › os dois alteram a mesma linha
falha: not.toBe(0)
-const emConflito = trechos.some((trecho) => typeof trecho !== 'string') || marcadas.size > 0
+const emConflito = marcadas.size > 0
```

```mutacao
arquivo: tools/processo/git-hooks/juncao-de-documento.ts
teste: tools/processo/juncao-de-documento.int.test.ts › com uma linha no meio
falha: not.toBe(0)
-const emConflito = trechos.some((trecho) => typeof trecho !== 'string') || marcadas.size > 0
+const emConflito = trechos.some((trecho) => typeof trecho !== 'string')
```

```mutacao
arquivo: tools/processo/git-hooks/juncao-de-documento.ts
teste: tools/processo/juncao-de-documento.int.test.ts › com uma linha no meio
falha: not.toBe(0)
-process.exitCode = emConflito ? 1 : 0
+process.exitCode = 0
```

```mutacao
arquivo: tools/processo/git-hooks/juncao-de-documento.ts
teste: tools/processo/juncao-de-documento.int.test.ts › o merge-file que falha
falha: not.toBe(0)
 )
-process.exitCode = 1
+process.exitCode = 0
 }
```

```mutacao
arquivo: tools/processo/git-hooks/juncao-de-documento.ts
teste: tools/processo/juncao-de-documento.int.test.ts › o merge-file que falha
-readFileSync(daqui),
```

```mutacao
arquivo: tools/processo/git-hooks/juncao-de-documento.ts
teste: tools/processo/juncao-de-documento.int.test.ts › outro dado, com o parágrafo em quem chega
falha: not.toBe(0)
-trechos.flatMap((trecho) => (typeof trecho !== 'string' && trecho.base.length === 0 && !tiraDaTabela(trecho) ? [...trecho.deLa, ...trecho.daqui] : [trecho]))
+trechos.flatMap((trecho) => (typeof trecho !== 'string' && trecho.base.length === 0 ? [...trecho.deLa, ...trecho.daqui] : [trecho]))
```

```mutacao
arquivo: tools/processo/git-hooks/juncao-de-documento.ts
teste: tools/processo/juncao-de-documento.int.test.ts › cada uma uma vez
-const tiraDaTabela = ({ daqui, deLa }: Conflito): boolean => daqui.slice(0, 1).some(ehDeTabela) && !deLa.every(ehDeTabela)
+const tiraDaTabela = ({ daqui, deLa }: Conflito): boolean => !deLa.every(ehDeTabela)
```

```mutacao
arquivo: tools/processo/git-hooks/juncao-de-documento.ts
teste: tools/processo/juncao-de-documento.int.test.ts › cada uma uma vez
-const tiraDaTabela = ({ daqui, deLa }: Conflito): boolean => daqui.slice(0, 1).some(ehDeTabela) && !deLa.every(ehDeTabela)
+const tiraDaTabela = ({ daqui, deLa }: Conflito): boolean => daqui.slice(0, 1).some(ehDeTabela)
```

```mutacao
arquivo: tools/processo/git-hooks/juncao-de-documento.ts
teste: tools/processo/juncao-de-documento.int.test.ts › duas seções novas
-const tiraDaTabela = ({ daqui, deLa }: Conflito): boolean => daqui.slice(0, 1).some(ehDeTabela) && !deLa.every(ehDeTabela)
+const tiraDaTabela = ({ daqui, deLa }: Conflito): boolean => daqui.some(ehDeTabela) && !deLa.every(ehDeTabela)
```

```mutacao
arquivo: tools/processo/git-hooks/juncao-de-documento.ts
teste: tools/processo/juncao-de-documento.int.test.ts › o segundo trecho do documento começa
 conflito = { daqui: [], base: [], deLa: [] }
-lado = 'daqui'
```

```mutacao
arquivo: tools/processo/git-hooks/juncao-de-documento.ts
teste: tools/processo/juncao-de-documento.int.test.ts › sete sinais de igual
-const TAMANHO_INTERNO = 32
+const TAMANHO_INTERNO = 7
```

```mutacao
arquivo: tools/processo/git-hooks/juncao-de-documento.ts
teste: tools/processo/juncao-de-documento.int.test.ts › em CRLF as marcas não se leem
falha: not.toBe(0)
-if (saida.status !== 0 && trechos.every((trecho) => typeof trecho === 'string')) throw new Error(`git merge-file sem conflito que se leia: ${saida.stderr}`)
```

```mutacao
arquivo: tools/processo/git-hooks/juncao-de-documento.ts
teste: tools/processo/juncao-de-documento.int.test.ts › já se repetia num dos lados
-if (saida.status !== 0 && trechos.every((trecho) => typeof trecho === 'string')) throw new Error(`git merge-file sem conflito que se leia: ${saida.stderr}`)
+if (trechos.every((trecho) => typeof trecho === 'string')) throw new Error(`git merge-file sem conflito que se leia: ${saida.stderr}`)
```

```mutacao
arquivo: tools/processo/git-hooks/juncao-de-documento.ts
teste: tools/processo/juncao-de-documento.int.test.ts › os dois alteram a mesma linha
-if (saida.status !== 0 && trechos.every((trecho) => typeof trecho === 'string')) throw new Error(`git merge-file sem conflito que se leia: ${saida.stderr}`)
+if (saida.status !== 0) throw new Error(`git merge-file sem conflito que se leia: ${saida.stderr}`)
```

```mutacao
arquivo: tools/processo/git-hooks/juncao-de-documento.ts
teste: tools/processo/juncao-de-documento.int.test.ts › a cópia que só está no lado que chega
-const posicoes = (['daqui', 'deLa'] as const).flatMap((lado) => {
+const posicoes = (['daqui'] as const).flatMap((lado) => {
```

```mutacao
arquivo: tools/processo/git-hooks/juncao-de-documento.ts
teste: tools/processo/juncao-de-documento.int.test.ts › a linha que ficou no conflito também conta
-const posicoes = (['daqui', 'deLa'] as const).flatMap((lado) => {
+const posicoes = (['deLa'] as const).flatMap((lado) => {
```

```mutacao
arquivo: tools/processo/git-hooks/juncao-de-documento.ts
teste: tools/processo/juncao-de-documento.int.test.ts › o merge-file que falha
-readFileSync(deLa),
```

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| privacy-guardian (1ª) | Conferir também a chave já repetida num dos lados | Recusada: a `techspec.md` §5.3 define o contrário ("chave que não se repetia em nenhum dos lados e agora se repete […] vira conflito"), o caso `o que já se repetia num dos lados não é conflito do merge` a prova, e o revisor registra que hoje nenhuma chave do mapa se repete |
| revisor-geral (1ª) | Tirar o prefixo e o sufixo comuns do trecho inserido | Recusada: muda o resultado da junção (`techspec.md` §5.3: "entram os dois"); aplicada a alternativa dele, a declaração no cabeçalho (item 5) |
| infra-guardian e privacy-guardian (2ª) | Em `juntarPeloGit`, comparar o número de conflitos lidos com `saida.status` (satura em 127) e falhar também com `status` nulo: com fim de linha misto (CRLF e LF) o driver sai 0 e deixa um conflito como texto. Caso misto no teste de CRLF | `TODO.md`: de quem aprovou, depois da primeira ordem. Hoje nenhum dos cinco documentos tem CR |
| revisor-geral (2ª) | Declarar nos "Limites" do cabeçalho: chave repetida em dois conflitos diferentes não ganha aviso de repetição | `TODO.md`: de quem aprovou, depois da primeira ordem |
| conformidade-reviewer (2ª) | Declarar no comentário de `julgarBaseFixa` que o teste confere só o número do item; a mensagem de recusa avisar que os itens das regras 10, 20 e 70 não se cortam | `TODO.md`: de quem aprovou, depois da primeira ordem. O texto da mensagem é o da parte D do `cenarios.md` |
| test-engineer (2ª) | `mutacoes.ts` não percebe a mutação que quebra por erro de execução num processo filho: item no `TODO.md`, ou `falha:` nos blocos do driver cujo vermelho pode vir do `catch` | `TODO.md`: o `mutacoes.ts` não é arquivo desta tarefa |
| conformidade-reviewer (1ª) | Mostrar as duas revisões da mesma decisão a quem revisa o merge, talvez na impressão da 7.0 | `TODO.md`. A 7.0 imprime só o mapa de `docs/lgpd.md` (RF11.5); a parte do cabeçalho foi no item 5 |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2027-01-01 12:32:57 | 2027-01-01 12:33:09 | `tenancy-guardian` | 1 | APROVADO | a842c55a7d2b891f9 |
| 2027-01-01 12:33:02 | 2027-01-01 12:33:39 | `conformidade-reviewer` | 1 | APROVADO | a59e4f7c472de2c52 |
| 2027-01-01 12:33:00 | 2027-01-01 12:34:06 | `privacy-guardian` | 1 | REPROVADO | a3575cb8e7effa148 |
| 2027-01-01 12:33:09 | 2027-01-01 12:34:23 | `revisor-geral` | 1 | REPROVADO | a34f9b011b15b4eb5 |
| 2027-01-01 12:33:05 | 2027-01-01 12:34:32 | `infra-guardian` | 1 | APROVADO | aae2fb6b7382a3e67 |
| 2027-01-01 12:33:07 | 2027-01-01 12:34:50 | `test-engineer` | 1 | REPROVADO | a08466b548d715985 |
| 2027-01-01 13:12:40 | 2027-01-01 13:12:48 | `tenancy-guardian` | 2 | APROVADO | ae23698a996e45670 |
| 2027-01-01 13:12:51 | 2027-01-01 13:13:16 | `conformidade-reviewer` | 2 | APROVADO | a9af3f79b92937fad |
| 2027-01-01 13:12:54 | 2027-01-01 13:13:33 | `infra-guardian` | 2 | APROVADO | a9087bd4606e35561 |
| 2027-01-01 13:13:02 | 2027-01-01 13:13:44 | `test-engineer` | 2 | REPROVADO | a73bc06a2eeb8eafe |
| 2027-01-01 13:12:47 | 2027-01-01 13:13:48 | `privacy-guardian` | 2 | APROVADO | a86b555b6bfcf6b26 |
| 2027-01-01 13:13:09 | 2027-01-01 13:13:59 | `revisor-geral` | 2 | APROVADO | a31a16094b79dbce3 |
| 2027-01-01 13:47:22 | 2027-01-01 13:47:45 | `revisor-geral` | 3 | APROVADO | a5acf889545015a7b |
| 2027-01-01 13:47:19 | 2027-01-01 13:47:52 | `test-engineer` | 3 | APROVADO | a26ab89f94f178e23 |
