# Tarefa 6.0 — O professor lança à mão e desfaz as respostas de um aluno

**Funcionalidade:** prova-no-papel · **Depende de:** 5.0
**Subagentes obrigatórios:** `tenancy-guardian`, `privacy-guardian`, `conformidade-reviewer`
**Porte:** grande

## Objetivo

`PUT …/papel/alunos/:alunoId/respostas` grava as letras na numeração do caderno com origem `manual`; o `DELETE` desfaz a
tentativa; os dois exigem folha ativa, vão pela ordem de travas e auditam o que troca ou apaga.

## Contexto necessário

- `techspec.md` §4 (`respostas`, PUT e DELETE), §5.5, §6, §7 (auditoria), §7c (ordem das travas)
- `prd.md` RF12; casos de borda "Colegas trocaram de folha", "Marcou no caderno e não na folha"
- `cenarios.md` §1 RF12, c:36, c:37 (gravação), c:41, c:49, c:75, c:85; §2; §4 "manual × leitura", "manual × manual",
  "desfazer × leitura"
- 5.0: `respostas-do-papel.repository.ts` e `marcas.ts`, a gravação e a comparação reaproveitadas
- 5.0: `prova_papel.respostas_desfeitas` já está em `acoes.ts`, na lista por alvo e no índice (`0072`); aqui só se grava
  (`techspec.md` §7, "Como entra"). Sem migration nesta tarefa
- **Finalidade das duas ações: fica `null`** (Arquiteto, 29/11; `techspec.md` §7), como as outras sete da lista por alvo
- Do `TODO.md` (5.0, 2ª rodada): no caso do transferido de `leituras.int.test.ts`, o `404` da lista também sem o `codigo`;
  no comentário do `catch` da leitura (`prova-no-papel.service.ts:161`), `recusada` inclui a aplicação fora do alcance.
  Os dois saem do `TODO.md` com `[x]` no commit da tarefa

## Subtarefas

- [ ] 6.1 — `PUT`: sem tentativa, cria com `envio = 'papel'`, iniciada e enviada; mesmas marcas, `204` e a origem fica; outras
  por cima, `409` sem `substituir`, e com ele troca e audita `prova_papel.leitura_substituida`
- [ ] 6.2 — `DELETE`: apaga tentativa e respostas, audita `prova_papel.respostas_desfeitas` (aluno como alvo, sem letras);
  sem respostas, `204`
- [ ] 6.3 — Folha ativa exigida nos dois, sob a trava
- [ ] 6.4 — Testes
- [ ] 6.5 — As duas do `TODO.md`: o `codigo` fora do `404` no caso do transferido (`leituras.int.test.ts`) e o comentário do
  `catch` da leitura com a aplicação fora do alcance

## Arquivos previstos

| Arquivo | Novo ou alterado |
|---|---|
| `apps/api/src/atividade/prova-no-papel/prova-no-papel.controller.ts`, `apps/api/src/atividade/prova-no-papel/prova-no-papel.service.ts`, `apps/api/src/atividade/prova-no-papel/respostas-do-papel.repository.ts` | alterados |
| `apps/api/src/atividade/prova-no-papel/lancamento.int.test.ts` | novo |
| `apps/api/src/atividade/prova-no-papel/leituras.int.test.ts` (6.5), `TODO.md` | alterados |
| `apps/api/src/atividade/prova-no-papel/prova-no-papel-isolamento.int.test.ts`, `apps/api/test/contracts.test.ts` | alterados |
| `packages/core/src/auditoria/acoes.ts` | alterado |

## Testes que provam a regra

| Cenário | Tipo | O que prova | O que distingue | Caso |
|---|---|---|---|---|
| manual sem tentativa | integração | tentativa `papel`, iniciada e enviada; origem `manual` | — | |
| um lido e um manual, mesma versão e mesmas letras | integração | `resposta_atividade` idêntica | posições ≠ original | |
| manual por cima, outras marcas, sem `substituir` | integração | `409` | — | |
| idem com `substituir` | integração | troca e audita | — | |
| mesmas marcas com `substituir: true` | integração | nada muda, nenhuma auditoria | — | |
| o mesmo `PUT` duas vezes | integração | `204` nas duas, uma tentativa, nenhuma auditoria | — | |
| manual com as marcas de uma leitura | integração | `204`; a origem fica `leitura` | — | |
| segundo professor lança | integração | `registrada_por` é ele | — | |
| desfazer | integração | a tentativa some | — | |
| depois de desfazer, a folha lê de novo | integração | o `PUT` de leitura grava | o mesmo código | |
| auditoria `respostas_desfeitas` | integração | aluno como alvo, sem letras | as letras procuradas no registro | |
| desfazer sem respostas | integração | `204` | — | |
| colegas trocaram de folha, versões diferentes | integração | desfazer as duas e lançar pelo caderno de cada um grava a numeração certa | ordens diferentes nas duas | |
| manual para `sem_folha` | integração | `404`, nada gravado | aluno ativo da turma | |
| desfazer para `sem_folha` | integração | `404` | — | |
| manual depois de encerrar | integração | `404`, respostas intactas | encerrada por SQL com `set_config` | |
| desfazer depois de encerrar | integração | idem | idem | |
| transferido: manual e desfazer | integração | valem pela folha ativa, um caso cada | vínculo encerrado | |
| saiu antes do dia, com folha | integração | o manual grava | — | |
| manual × leitura | integração | o manual sem `substituir`: `409`; uma tentativa | a leitura parada no INSERT | |
| manual × manual, marcas diferentes | integração | o segundo `409`; sem mistura | `WriteBlockTrigger` nas respostas | |
| manual × manual, mesmas marcas | integração | duas `204`, uma tentativa | idem | |
| desfazer × leitura | integração | a leitura depois grava; nunca meia tentativa | o desfazer parado no DELETE | |
| aplicação da B; os três vínculos; sem ano em curso (PUT e DELETE) | integração | `404`, um caso por rota | — | |
| `alunoId` de outra turma da A (PUT e DELETE) | integração | `404`, nada gravado | — | |
| `alunoId` da B (PUT e DELETE) | integração | `404`, não `23503` | — | |
| coordenação (PUT e DELETE) | integração | `403` | — | |

## Como testar

- Precedente direto: `apps/api/src/atividade/prova-no-papel/leituras.int.test.ts` (5.0), as corridas e o `409`
- Ordem forçada: `WriteBlockTrigger` e `esperarNaTrava` (`apps/api/test/write-block-trigger.ts`)
- `npx vitest run --project integracao apps/api/src/atividade/prova-no-papel/lancamento.int.test.ts`
- Armadilha (item 10(a)): cada direção de corrida é um caso

## Autoconferência

As perguntas do modelo (`.claude/skills/criar-tasks/task-template.md`). Na 9: a comparação de marcas é a da 5.0, importada,
não copiada.

## Fora do escopo desta tarefa

A correção do lido e do manual (7.0); a tela (13.0).

## Divergências resolvidas nesta tarefa

| Divergência | Motivo | Onde está na spec |
|---|---|---|

## Mutações

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
