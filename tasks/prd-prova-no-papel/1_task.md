# Tarefa 1.0 — O banco aceita a prova no papel e recusa o inválido, e a rotina das vencidas não a toca

**Funcionalidade:** prova-no-papel · **Depende de:** nenhuma
**Subagentes obrigatórios:** `tenancy-guardian`, `privacy-guardian`, `infra-guardian`
**Porte:** grande

## Objetivo

A migration 0070 cria as tabelas e colunas da prova no papel com os checks e gatilhos da §3; o arquivo do titular e o
expurgo as alcançam; e a rotina das vencidas nunca tenta encerrar prova no papel.

## Contexto necessário

- `techspec.md` §3, §7 (arquivo do titular, retenção), §7c (prova online, rotina das vencidas, volta do código)
- `prd.md` §6, §8
- `cenarios.md` §1: as linhas "banco" e c:78, c:80 a c:82, c:86, c:91
- `packages/core/drizzle/0068_prova_online.sql`: o molde (`NOT VALID` e `VALIDATE`, `lock_timeout`, `exigir_equipe_da_escola`)
- `packages/core/src/atividade/provas-vencidas.repository.ts`, `encerramento.ts`; `apps/worker/src/prova-aberta-gauge.ts`

## Subtarefas

- [ ] 1.1 — Migration `0070_prova_no_papel`, à mão, e o schema Drizzle (§3)
- [ ] 1.2 — Classificação `trabalho_do_aluno`, expurgo, arquivo do titular (§7) e as exceções do `architecture.test.ts`;
  as colunas em `docs/modelo-de-dados.md`, "Correção por foto"
- [ ] 1.3 — As três consultas das vencidas filtram `online_objetiva`; `encerrarPeloLimite` dá `nao_aplicavel` no papel
- [ ] 1.4 — `docs/runbook.md`, "Voltar o código da prova no papel" (§7c), com o caso que prova cada frase
- [ ] 1.5 — Carga: `infra/k6/prova-online.js` com a 0070, contra a `develop` sem ela
- [ ] 1.6 — Testes

## Arquivos previstos

| Arquivo | Novo ou alterado |
|---|---|
| `packages/core/drizzle/0070_prova_no_papel.sql`, `packages/core/drizzle/meta/_journal.json` | novo, alterado |
| `packages/core/src/db/schema/prova-no-papel.ts`, `packages/core/src/db/schema/prova-no-papel.int.test.ts` | novos |
| `packages/core/src/db/schema/atividade-aplicada.ts`, `packages/core/src/db/schema/tentativa-atividade.ts`, `packages/core/src/db/schema/resposta-atividade.ts` | alterados |
| `packages/core/src/atividade/provas-vencidas.repository.ts`, `packages/core/src/atividade/encerramento.ts`, `packages/core/src/index.ts` | alterados |
| `packages/core/src/retencao/expurgo-da-escola.repository.ts`, `packages/core/src/titular/leitura-do-titular.ts` | alterados |
| `packages/shared/src/privacidade/classificacao.ts` | alterado |
| `apps/worker/src/prova-aberta-gauge.ts`, `apps/worker/test/encerrar-provas.int.test.ts` | alterados |
| `apps/api/test/architecture.test.ts`, `apps/api/test/arquivo-do-titular.int.test.ts` | alterados |
| `docs/runbook.md`, `docs/modelo-de-dados.md` | alterados |

## Testes que provam a regra

"Banco" é o comando direto que espera `23514` ou o erro do gatilho, com o válido ao lado. Cada check tem o seu bloco de mutação.

| Cenário | Tipo | O que prova | O que distingue | Caso |
|---|---|---|---|---|
| cada check novo da §3, um caso por check (c:13, c:80) | banco | recusa o inválido | o válido ao lado passa: papel completo, `versoes` 1 e 4, só alternativas, branco com `leitura`, anulada `conferida` | |
| gatilhos do envio (INSERT e `UPDATE OF envio`) e da origem | banco | o papel só com `envio = 'papel'` e resposta com origem | a online passa nos dois | |
| `registrada_por` de aluno, e de pessoa da B | banco | `exigir_equipe_da_escola` | o professor passa | |
| `encerrada` no papel sem `set_config` | banco | gatilho | com ele passa; online sem ele passa | |
| folha: aluno da B; duas ativas; código repetido; versão inexistente | banco | as FKs e os uniques | a segunda com a primeira substituída passa; o código noutra escola passa | |
| `escolasComProvaVencida` | integração | não lista o papel | escola com online vencida aparece | |
| `vencidasDaEscola` | integração | não encerra o papel | mais papéis vencidos que o lote, semeados antes: a online volta | |
| medidor `prova.aberta_alem_do_fim` | integração (worker) | conta 1 | papel e online vencidas | |
| `encerrarPeloLimite` no papel | integração | `nao_aplicavel`, segue `aberta` | a online dá o desfecho de hoje | |
| titular: folhas com versão e datas, sem `codigo` | integração | §7 | duas folhas, uma substituída; o valor do código procurado no JSON inteiro | |
| titular: `origem` e `anulada` nas duas versões | integração | §7 | uma lida, uma anulada | |
| titular: sem `registrada_por` | integração | D85 | o uuid do professor em lugar nenhum | |
| titular: folha nas duas escolas | integração | escopo | matrícula repetida | |
| expurgo | integração | a folha sai com a tentativa | a de outra escola fica | |
| [C] k6 com a 0070 | carga | p95 de `put_fluxo_normal_ms` abaixo de `LIMITE_P95_DO_PUT_MS`; `put_falhas_fora_da_queda` 0 | base da `develop`, mesma máquina e dia | |

## Como testar

- Banco: `packages/core/src/db/schema/prova-online.int.test.ts › a janela vem inteira e ordenada…` e `› cada check que a
  migration cria está no schema…` (copie o segundo para a 0070)
- Rotina: `apps/worker/test/encerrar-provas.int.test.ts › encerra a prova vencida da escola do job e deixa a de outra…`
- Titular: `apps/api/test/arquivo-do-titular.int.test.ts › o tempo adicional e a extensão ficam no arquivo do aluno…`
- `npx vitest run --project integracao packages/core/src/db/schema/prova-no-papel.int.test.ts`
- Carga: `docs/runbook.md`, "Quando a carga vale como registro"

## Autoconferência

As perguntas do modelo (`.claude/skills/criar-tasks/task-template.md`). Na 4: a sobra semeada antes ocupa o `LIMIT` da rotina.
Na 7: o runbook nomeia gatilho e métrica pela árvore (`grep`).

## Fora do escopo desta tarefa

Contratos, matriz, `folha.ts` e dependências (2.0); o `encerrarProva` com o `set_config` (7.0).

## Divergências resolvidas nesta tarefa

| Divergência | Motivo | Onde está na spec |
|---|---|---|

## Mutações

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
