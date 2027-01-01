# Tarefa 5.0 — Duas specs criam migration sem que nenhuma se perca

**Funcionalidade:** specs-em-paralelo · **Depende de:** 1.0, 6.0
**Subagentes obrigatórios:** `tenancy-guardian`, `privacy-guardian`, `conformidade-reviewer`, `infra-guardian`
**Porte:** grande

## Objetivo

Cada spec gera migration na faixa dela. A que o banco já migrado pularia calada fica vermelha, e o `juntar` a põe depois das que chegaram.

## Contexto necessário

- `techspec.md` §5.2 (menos a defesa 2 e a 3, da 8.0), §6, §12; `prd.md` RF9, §6
- `cenarios.md`, parte A (`migrations.ts`, "O `when`", "O que conta como refazer"); parte E
- `.claude/rules/80-infra-e-carga.md`
- `packages/core/src/db/migrate.ts`; `packages/core/drizzle.config.ts`; `meta/_journal.json`
- `reserva.ts` (1.0): a leitura das faixas. O driver `documento` e o `prepare`, da 6.0. Nada aqui altera `packages/core/drizzle/`
- `.claude/rules/40-testes.md`. Cada id da tabela de testes está no `cenarios.md`, parte B ou C, com a mutação que o derruba

## Subtarefas

- [ ] 5.1 — `migrations.ts`: a reserva, `gerar` (o `db:gerar`), `conferir` e `juntar`
- [ ] 5.2 — As que chegaram vêm do `prevId` da primeira própria, e não do merge-base
- [ ] 5.3 — `-- soma: <objeto> de <migration>`, citando a última; em restrição e gatilho, com a tabela
- [ ] 5.4 — A guarda do diário em `tools/guardas/`; o driver do `_journal.json`
- [ ] 5.5 — `docs/guia-do-desenvolvedor.md` e `README.md`: a reserva, o `juntar`, as três linhas e as duas specs
- [ ] 5.6 — Testes

## Arquivos previstos

|Arquivo|Novo ou alterado|
|---|---|
|`tools/processo/migrations.ts`|novo|
|`tools/processo/migrations.test.ts`|novo|
|`tools/processo/migrations.int.test.ts`|novo|
|`packages/core/src/db/juntar-migrations.int.test.ts`|novo|
|`tools/guardas/diario-de-migrations.ts`|novo|
|`tools/guardas/diario-de-migrations.test.ts`|novo|
|`tools/processo/git-hooks/juncao-de-documento.ts`|alterado|
|`tools/processo/harness/instalacao.test.ts`|alterado|
|`.gitattributes`|alterado|
|`package.json`|alterado|
|`docs/guia-do-desenvolvedor.md`|alterado|
|`README.md`|alterado|

## Testes que provam a regra

|Cenário|Tipo|O que prova|O que distingue|Caso|
|---|---|---|---|---|
|RF9.1|unidade|cinco vermelhos do diário|um diário por condição||
|RF9.2|unidade|faixa cruzada, abaixo da última, ausente|três casos||
|RF9.3|integração|próximo número; sem spec; esgotada; saída 0 sem gerar|quatro casos||
|RF9.4|processo|o driver põe as da `develop` antes|falha: conflito||
|RF9.5|integração (banco)|pulada; depois do `juntar`, aplicada|**duas** próprias, `when` menor||
|RF9.6|integração|`db:gerar` diz que não há mudança|sem colisão de `prevId`||
|RF9.7|unidade|o `juntar` recusa|um caso por tipo de objeto||
|RF9.8|unidade|`-- soma:` certa passa|anterior, outro objeto, outra tabela||
|RF9.9|processo|acha as que chegaram num merge de verdade|`DROP` e `RENAME`||
|RF9.10|unidade|pula a faixa da outra|sem spec||
|guarda: alvo|unidade|o diário que não existe, ou a pasta vazia, reprova|—||
|guarda: contorno|unidade|`.sql` fora do diário e snapshot sem entrada são acusados|um caso por forma||
|Parte A|unidade|o `when` nunca no futuro; lista onde o nome antigo aparece; acerta a reserva|relógio dado||
|Parte E|unidade|`migrations.ts juntar` no guia e no `README.md`, em `migrations.test.ts`|o comando existe||

## Como testar

- **Banco só do teste:** `packages/core/src/db/migracao-conversas.int.test.ts` (`pastaAte`, o banco `scratch`); o que muda: a pasta leva o diário montado, e o caso olha `drizzle.__drizzle_migrations`
- **Merge real:** `hook-git.int.test.ts › o merge limpo de outra linha, sem marca, passa…` (`repositorio`)
- **Guarda com fixture:** `tools/guardas/gitleaks.int.test.ts`; para a lista no disco, `tabelas-do-nucleo.test.ts`
- **`drizzle-kit`:** rode sobre uma pasta copiada, nunca sobre `packages/core/drizzle/`
- **Rodar:** `npx vitest run --project processo tools/processo/migrations.int.test.ts`; a RF9.5, `--project integracao`
- **Armadilha:** o `drizzle-kit` sai 0 quando acusa a colisão de `prevId`

## Autoconferência

As 13 perguntas do `task-template.md`, respondidas no plano.

## Fora do escopo desta tarefa

O banco contra código e o banco do ambiente (8.0). O `trazer` (7.0): na RF9.9 o merge é do git. A reserva no `criar-tasks` (4.0).

## Divergências resolvidas nesta tarefa

Por quem implementa.

## Mutações

Por quem implementa.

## Recomendações sem aplicar

Por quem implementa.
