# Tarefa 8.0 — O banco das migrations é o banco do código

**Funcionalidade:** specs-em-paralelo · **Depende de:** 1.0, 5.0
**Subagentes obrigatórios:** `tenancy-guardian`, `privacy-guardian`, `conformidade-reviewer`, `infra-guardian`
**Porte:** grande

## Objetivo

Restrição, índice, gatilho ou função que uma junção de migrations perdeu fica vermelha na integração, e o ambiente que trocou de spec recria o banco.

## Contexto necessário

- `techspec.md` §5.2 (defesas 2 e 3), §6; `prd.md` RF9, §6
- `cenarios.md`, parte A: "As diferenças aceitas" e "Banco do ambiente"
- `.claude/rules/10-multitenancy.md` (item 1) e `80-infra-e-carga.md`
- `tools/testes/integracao.setup.ts`, com a trava da M2; `tools/ci/compose.ts` (`DERRUBAR_COM_VOLUMES`)
- A sonda de 01/01/2027: `generateMigration(generateDrizzleJson({}), generateDrizzleJson(esquema, undefined, undefined, 'snake_case'))`, de `drizzle-kit/api`, 415 comandos em 1,2 s, com `citext` e `btree_gin` criadas antes
- `.claude/rules/40-testes.md`. Cada id da tabela de testes está no `cenarios.md`, parte B ou C, com a mutação que o derruba

## Subtarefas

- [ ] 8.1 — `esquema-e-banco.int.test.ts`: os dois bancos e a comparação dos catálogos
- [ ] 8.2 — O arquivo das 67 diferenças, cada uma conferida e com motivo; a que não é de propósito vira achado
- [ ] 8.3 — `banco-do-ambiente.ts`: prefixo do diário; senão, derruba com volumes, sobe e diz por quê
- [ ] 8.4 — Chamado pelo `integracao.setup.ts` e pelas `etapasDoE2e`, antes de migrar e de subir a API. No mesmo `prazo-do-e2e.ts`, o aviso de prazo para de mandar acrescentar fatia e só aponta o runbook (a 9.0 as calcula)
- [ ] 8.5 — `docs/guia-do-desenvolvedor.md`: as diferenças aceitas
- [ ] 8.6 — Testes

## Arquivos previstos

|Arquivo|Novo ou alterado|
|---|---|
|`packages/core/src/db/esquema-e-banco.int.test.ts`|novo|
|`packages/core/src/db/esquema-e-banco.diferencas.json`|novo|
|`tools/ci/banco-do-ambiente.ts`|novo|
|`tools/ci/banco-do-ambiente.test.ts`|novo|
|`tools/ci/banco-do-ambiente.int.test.ts`|novo|
|`tools/ci/prazo-do-e2e.ts`|alterado|
|`tools/ci/prazo-do-e2e.test.ts`|alterado|
|`tools/ci/e2e.ts`|alterado|
|`tools/testes/integracao.setup.ts`|alterado|
|`tools/testes/integracao.setup.test.ts`|alterado|
|`docs/guia-do-desenvolvedor.md`|alterado|

## Testes que provam a regra

|Cenário|Tipo|O que prova|O que distingue|Caso|
|---|---|---|---|---|
|RF9.11|integração (banco)|FK composta com `escola_id` sem `.sql`: vermelha|depois do `juntar`||
|RF9.12|integração (banco)|check incompleto; `NOT NULL`; índice único|três casos||
|RF9.13|integração (banco)|função refeita sem linha; diferença que sumiu|dois casos||
|RF9.14|integração (banco)|recria; mantém com os dados; recusa endereço; recusa a vez do Validador|um caso por condição||
|RF9.15|unidade|os dois preparos chamam o módulo|a ordem das chamadas||
|guarda: alvo|integração (banco)|banco sem tabela nenhuma, ou arquivo de diferenças ausente, reprova|lista vazia dos dois lados||
|Parte D|unidade|o texto do banco recriado|por inteiro||
|Parte E|unidade|as diferenças aceitas no guia, em `banco-do-ambiente.test.ts`|o arquivo citado existe||

## Como testar

- **Dois bancos no mesmo Postgres:** `packages/core/src/db/migracao-conversas.int.test.ts` (o banco `scratch`, criado e apagado no arquivo)
- **Diferença plantada:** aplique o SQL que estraga no banco das migrations, dentro do caso, e afirme o nome do objeto na saída
- **Ordem do preparo:** `integracao.setup.test.ts`, o caso em que o `down` "vem antes do `ps`" (`comandosDoDocker`)
- **RF9.14:** num projeto do compose próprio do teste, e nunca no ambiente em que ele roda
- **Rodar:** `npx vitest run --project integracao packages/core/src/db/esquema-e-banco.int.test.ts`
- **Armadilhas:** o tipo `"char"` do catálogo pede `::text`; o gatilho de restrição aparece duas vezes; caso acima de 30 s reprova com a 10.0

## Autoconferência

As 13 perguntas do `task-template.md`, respondidas no plano.

## Fora do escopo desta tarefa

O `juntar` e a guarda do diário (5.0). Corrigir diferença que não é de propósito: vira achado, com dono no `TODO.md`.

## Divergências resolvidas nesta tarefa

Por quem implementa.

## Mutações

Por quem implementa.

## Recomendações sem aplicar

Por quem implementa.
