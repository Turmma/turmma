# Tarefa 2.0 — Toda leitura do lote mostra um por aplicação, e a governança conta o substituído

**Funcionalidade:** correcao-e-atencao · **Depende de:** 1.0
**Subagentes obrigatórios:** `tenancy-guardian`, `conformidade-reviewer`
**Porte:** grande

## Objetivo

Com um aprovado e um recorrigido na mesma aplicação, a correção, a lista da turma e a Semana mostram o lote da tela
(o pendente, senão o aprovado, senão o rejeitado mais novo; nunca o substituído), e a governança conta o substituído como
aprovado por pessoa, sem contar o recorrigido como saída da IA.

## Contexto necessário

- `techspec.md` §5.8, §7c ("Migration e volta")
- `prd.md` RF2 ("o registro anterior fica"), §7 "O professor rejeita o lote recorrigido"
- `apps/api/src/atividade/atividade-aplicada/atividade-aplicada.repository.ts:105` (`loteMaisNovo`)
- `apps/api/src/atividade/correcao/correcao.repository.ts:121` (`loteDaAplicacao`)
- `packages/core/src/semana/semana.repository.ts:233,267` e `packages/shared/src/semana/semana.ts:53` (o contrato da Semana
  não aceita `substituida`, e `semana.service.ts` faz `parse` da resposta: o `loteDaTela` nunca o devolve)
- `apps/api/src/governanca/governanca.repository.ts:101` (`geradoPorIa`) e os números de aprovadas
- Os leitores que filtram `aprovada` (desempenho, histórico, Tutor, `minha-atividade`, Analista) **não mudam**

## Subtarefas

- [ ] 2.1 — `loteDaTela`, uma expressão só, usada no lugar de `loteMaisNovo`, de `loteDaAplicacao` e da leitura de lote da
  Semana
- [ ] 2.2 — Governança: `aprovada` e `substituida` nas contagens de aprovadas por pessoa; o `geradoPorIa` sem o lote com
  `substitui_id`
- [ ] 2.3 — Testes, com os lotes semeados por SQL (ninguém grava `substituida` até a 5.0)

## Arquivos previstos

| Arquivo | Novo ou alterado |
|---|---|
| `apps/api/src/atividade/atividade-aplicada/atividade-aplicada.repository.ts` | alterado |
| `apps/api/src/atividade/correcao/correcao.repository.ts` | alterado |
| `packages/core/src/semana/semana.repository.ts` | alterado |
| `packages/core/src/atividade/lote-da-tela.ts` | novo |
| `packages/core/src/index.ts` | alterado |
| `apps/api/src/governanca/governanca.repository.ts` | alterado |
| `apps/api/src/atividade/correcao/lote-da-tela.int.test.ts` | novo |
| `apps/api/test/semana.int.test.ts`, `apps/api/src/governanca/governanca.int.test.ts` | alterado |

## Testes que provam a regra

`cenarios.md` §1 RF2 ("Com aprovado e recorrigido pendente…", "Governança…").

| Cenário | Tipo | O que prova | O que distingue | Caso |
|---|---|---|---|---|
| aprovado e recorrigido pendente | integração | `GET …/correcao` e a lista da turma mostram o pendente | o pendente é mais **velho** que um rejeitado da mesma aplicação (id v7 menor), para a ordem por id não bastar | |
| aprovado e recorrigido rejeitado | integração | mostram o aprovado | o rejeitado é o mais novo | |
| substituído e o novo aprovado | integração | mostram o novo; nunca o substituído | o substituído é o mais novo por id | |
| Semana com um substituído na semana | integração | responde 200, sem o substituído | sem a mudança, o `parse` dá 500 | |
| governança: aprovadas por pessoa | integração | `aprovada` e `substituida` contam | um rejeitado e um pendente não contam | |
| governança: gerado por IA | integração | o lote com `substitui_id` não conta | o mesmo lote sem `substitui_id` conta | |
| isolamento | integração | o `loteDaTela` na escola A com a aplicação da B: vazio | a aplicação da B tem os três estados | |
| `EXPLAIN` da lista da turma e da Semana | integração | pelo índice de `entrega` que começa pela escola | volume da escola semeado com `analyze` | |

## Como testar

- Lotes por SQL: o `insert` de `entrega` com estado, como `apps/api/test/arquivo-do-titular.int.test.ts:395` e
  `apps/api/test/atividade.fixture.ts:94`, mais `substitui_id`
- Semana: `apps/api/test/semana.int.test.ts`; o `EXPLAIN`, `apps/api/test/semana-itens.int.test.ts` (`consultasDosItens`)
- Governança: `apps/api/src/governanca/governanca.int.test.ts`
- `npx vitest run --project integracao apps/api/src/atividade/correcao/lote-da-tela.int.test.ts`
- Armadilha: id v7 segue o instante da criação; o teste que confia na ordem por id passa sem a regra

## Autoconferência

As treze perguntas do modelo (`.claude/skills/criar-tasks/task-template.md`), respondidas por escrito no plano antes de codar.

## Fora do escopo desta tarefa

Gravar `substituida` (5.0); o rótulo na web (1.0); o histórico com corte (4.0).

## Divergências resolvidas nesta tarefa

| Divergência | Motivo | Onde está na spec (`techspec.md` §, id do `cenarios.md`, documento da seção 11) |
|---|---|---|

## Mutações

Preenchida por quem implementa.

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
