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

- [ ] 6.1 — **Primeiro**, a premissa da §12: de que pasta o git chama o driver, num `worktree`, e o `--remerge-diff`. Se não valer, pare: `DIVERGÊNCIA`
- [ ] 6.2 — `juncao-de-documento.ts`: `git merge-file --diff3`, só as inserções, e a conferência de chave no documento inteiro
- [ ] 6.3 — `base-fixa.ts`, `pre-commit` e `pre-merge-commit`: leem o índice, e só chamam o node se ele leva `CLAUDE.md` ou `.claude/rules/`
- [ ] 6.4 — `.gitattributes` e o `prepare`; `knip.json`, se acusar o arquivo novo
- [ ] 6.5 — Confira na execução a folga de cinco linhas do `CLAUDE.md` (RF12.7) e escreva o número aqui
- [ ] 6.6 — Testes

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
|RF9.17|processo|`D92` com dois títulos: conflito|o `conferir` é da 7.0||
|RF11.1|processo|duas inserções entram, cada uma uma vez|trecho real dos cinco||
|RF11.2|processo|alterada pelos dois; apagada; altera e insere|três casos||
|RF11.3|processo|o mesmo dado, texto diferente: conflito|junto, uma linha no meio, a 40||
|RF11.4|processo|o mesmo título em pontos distantes|—||
|RF11.6|processo|chave normalizada; tabelas diferentes não|parêntese, negrito, espaço, maiúscula||
|RF11.7|processo|driver que falha deixa conflito|—||
|RF11.8|unidade e processo|atributos, `prepare`, clone sem driver e guardião|quatro casos||
|RF11.9|processo|o merge passa nas duas conferências|—||
|RF12.1|processo|acima: recusado, com os bytes; no limite: passa|sem papel, só documento||
|RF12.2|processo|vale o índice|disco abaixo||
|RF12.3|processo|a soma do merge limpo|cada lado cabe||
|RF12.4|processo|só `.claude/rules/`; fora dos dois, sem node|node falso que acusa a chamada||
|RF12.5|unidade|quatro linhas avisam, cinco não|os dois lados||
|RF12.7|validação|a folga de hoje|o número, no documento||
|Parte D|unidade|o texto do teto|por inteiro||

## Como testar

- **Commit e merge reais:** `hook-git.int.test.ts › o documento ruim no índice e bom no disco é recusado: vale o índice` e `› o merge limpo de outra linha…` (`repositorio`, `commitar`, `ambiente(undefined)` para sem papel)
- **PATH sem node:** `› sem papel passa: o PATH sem node…`
- **`prepare`:** `instalacao.test.ts › aponta a pasta dos scripts do git hook…`
- **Limite:** `harness/base-fixa.test.ts › base fixa acima de 40.000 B…`
- **Trechos:** copie as linhas reais dos cinco documentos; nada com dado de pessoa
- **Rodar:** `npx vitest run --project processo tools/processo/juncao-de-documento.int.test.ts`
- **Armadilha:** o `hook-git.int.test.ts` roda sempre: os hooks novos não podem recusar o que ele commita

## Autoconferência

As 13 perguntas do `task-template.md`, respondidas no plano.

## Fora do escopo desta tarefa

O `_journal.json` (5.0). A impressão do mapa e a recusa sem driver (7.0). O texto do `registrar-decisao` (1.0).

## Divergências resolvidas nesta tarefa

Por quem implementa.

## Mutações

Por quem implementa.

## Recomendações sem aplicar

Por quem implementa.
