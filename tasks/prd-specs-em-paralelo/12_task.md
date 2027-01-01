# Tarefa 12.0 — O ensaio: duas specs de mentira, da abertura ao pouso

**Funcionalidade:** specs-em-paralelo · **Depende de:** 3.0, 5.0, 7.0
**Subagentes obrigatórios:** `privacy-guardian`, `infra-guardian`
**Porte:** grande

## Objetivo

Um teste leva duas specs e uma correção avulsa da abertura aos dois pousos, num repositório temporário, na ordem em que as coisas acontecem.

## Contexto necessário

- `cenarios.md`, parte B, "O ensaio do RF19" (as oito etapas); parte C, o modo de forçar a ordem
- `prd.md` RF19; `techspec.md` §5.1 a §5.4
- `andares-de-teste.ts` (1.0): os andares e a origem local
- `.claude/rules/40-testes.md`. Cada id da tabela de testes está no `cenarios.md`, parte B ou C, com a mutação que o derruba

## Subtarefas

- [ ] 12.1 — O repositório do ensaio: duas specs, a avulsa, a origem local, os drivers ligados e a migration de ensaio (diário, `.sql` e snapshot mínimos)
- [ ] 12.2 — As oito etapas, um caso cada, em sequência, só pelos comandos de verdade
- [ ] 12.3 — Defeito que o ensaio achar: pare e relate, com a tarefa dona. Não o conserte aqui
- [ ] 12.4 — Testes: a mutação de cada etapa que a tem no `cenarios.md`

## Arquivos previstos

|Arquivo|Novo ou alterado|
|---|---|
|`tools/processo/ensaio-de-duas-specs.int.test.ts`|novo|
|`tools/processo/ensaio-de-teste.ts`|novo|

## Testes que provam a regra

|Cenário|Tipo|O que prova|O que distingue|Caso|
|---|---|---|---|---|
|RF19.1|processo|o ensaio inteiro|as etapas abaixo||
|etapa 1|processo|`a` ocupa duas, `b` a terceira|os dois quadros iguais||
|etapa 2|processo|a que colide é recusada, dos dois lados|o motivo||
|etapa 3|processo|a linha volta para `a`; a avulsa passa na frente|a `espera` gravada, vazia||
|etapa 4|processo|as duas criam migration, D e linha em `docs/lgpd.md`|D pedido antes de escrito||
|etapa 5|processo|`a` pousa; `b` sem a vez é recusada|o `soltar` no térreo, sem andar||
|etapa 6|processo|`b` traz, junta e conserta|o mapa com as duas linhas||
|etapa 7|processo|a avulsa pousa; `trazer` de `b` dá conflito|código 4, depois traz||
|etapa 8|processo|`b` pousa, e nada sobra|linha, vez e espera vazias||

## Como testar

- **Etapas em sequência:** `describe` com estado comum e um `it` por etapa; a que falha deixa as seguintes vermelhas, e a saída diz qual caiu primeiro
- **Comandos:** `rodar`, de `andares-de-teste.ts`, em outro processo, como o Orquestrador os chama
- **Migration:** `migrations.int.test.ts` (5.0), sem banco
- **`gh` falso:** `gh-de-teste.ts` (7.0)
- **Rodar:** `npx vitest run --project processo tools/processo/ensaio-de-duas-specs.int.test.ts`
- **Armadilhas:** cada etapa abaixo de 30 s; a linha de `docs/lgpd.md` é inventada, sem nome de pessoa; compare o conteúdo final, e não só o código de saída

## Autoconferência

As 13 perguntas do `task-template.md`, respondidas no plano.

## Fora do escopo desta tarefa

O banco (5.0 e 8.0). O primeiro par real, que a retro dele mede.

## Divergências resolvidas nesta tarefa

Por quem implementa.

## Mutações

Por quem implementa.

## Recomendações sem aplicar

Por quem implementa.
