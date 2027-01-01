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

- [ ] 10.1 — `duracao-dos-casos.ts`: o repórter que grava arquivo, linha, título, projeto, tempo e prazo
- [ ] 10.2 — A régua: o caso do diff acima de metade do prazo **do HEAD** roda de novo sozinho; acima outra vez, reprova
- [ ] 10.3 — Ligada no `portao-local.ts`, na unidade e no alvo da integração
- [ ] 10.4 — `.claude/rules/40-testes.md`, "O portão": a frase do e2e passa a dizer as três camadas
- [ ] 10.5 — Testes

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
|`vitest.config.ts`|alterado|
|`.claude/rules/40-testes.md`|alterado|

## Testes que provam a regra

|Cenário|Tipo|O que prova|O que distingue|Caso|
|---|---|---|---|---|
|RF14.1|unidade|2,6 s nas duas: vermelho, com nome e tempo|2,4 s; lento só na carga; não alterado||
|RF14.2|unidade|a integração, e o prazo próprio do HEAD|`it(…, 30_000)` e `describe` com `timeout`||
|RF14.3|unidade|prazo que cresceu na tarefa: vermelho|HEAD sem o prazo||
|repórter|processo|um Vitest de verdade sobre uma fixture: arquivo, linha, título, projeto, tempo e prazo|prazo do projeto e prazo próprio||
|mesmo título|unidade|dois casos de mesmo nome em arquivos diferentes não se confundem|um lento, um rápido||
|`it.each`|unidade|cada linha da tabela se mede|só uma lenta||
|ligação|unidade|o portão chama a régua nas duas suítes, e o vermelho dela não grava carimbo|tirar cada chamada||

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

Por quem implementa.

## Mutações

Por quem implementa.

## Recomendações sem aplicar

Por quem implementa.
