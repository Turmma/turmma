# Tarefa 8.0 — O professor lista e recusa com justificativa, e o aluno lê a situação da contestação

**Funcionalidade:** correcao-e-atencao · **Depende de:** 7.0, 9.0
**Subagentes obrigatórios:** `tenancy-guardian`, `privacy-guardian`, `conformidade-reviewer`
**Porte:** grande

## Objetivo

O professor lê as contestações da aplicação e recusa a aberta com justificativa; o lote e a lista da turma trazem as
abertas; o aluno lê, no `meu-diagnostico`, a contestação dele com a `situacao` calculada no servidor, sem quem decidiu.

## Contexto necessário

- `techspec.md` §4 (`GET …/contestacoes`, `recusar`, `meu-diagnostico`, a lista da turma), §5.5 (`situacao`), §5.6, §7
- `prd.md` RF4, §8 (o aluno não vê quem decidiu)
- `apps/api/src/atividade/minha-atividade/minha-atividade.service.ts` (o `meu-diagnostico`; a 9.0 já mexeu nele)
- `apps/api/src/atividade/correcao/correcao.service.ts` (o `GET …/correcao`)
- 7.0: `apps/api/src/atividade/contestacao/`. A resposta do `POST …/contestacoes` monta a `situacao` à mão em
  `contestacao.service.ts` (`aceita_esperando` na que nasce aceita, `aberta` na outra, os dois únicos valores de quem
  acabou de nascer): ao criar a função da §5.5, decidir se ele passa a chamá-la
- `techspec.md` §3 ("A aceita assina com o autor da correção"): a aceita semeada por SQL tem `decidida_por` = o
  `corrigido_por` do `gabarito_corrigido` ligado, senão o gatilho da `0074` a recusa (23514)

## Subtarefas

- [ ] 8.1 — `GET …/contestacoes` (até 35 × 20) e `POST /v1/contestacoes/:id/recusar` (`update … where estado = 'aberta'`;
  sem linha, `CONTESTACAO_JA_DECIDIDA`; auditoria `contestacao.recusada`, só ids), alcance antes de tudo
- [ ] 8.2 — As abertas por questão no `GET …/correcao` e a contagem na lista da turma, só da aplicação, só `aberta`
- [ ] 8.3 — `situacao` (função pura da §5.5) e a contestação do aluno no `meu-diagnostico`, com `criada_em` e `decidida_em`
- [ ] 8.4 — Testes

## Arquivos previstos

| Arquivo | Novo ou alterado |
|---|---|
| `apps/api/src/atividade/contestacao/contestacao.controller.ts`, `apps/api/src/atividade/contestacao/contestacao.service.ts`, `apps/api/src/atividade/contestacao/contestacao.repository.ts` | alterado |
| `packages/core/src/atividade/situacao-da-contestacao.ts`, `packages/core/src/atividade/situacao-da-contestacao.test.ts` | novo |
| `packages/core/src/index.ts`, `packages/core/src/auditoria/acoes.ts` | alterado |
| `apps/api/src/atividade/correcao/correcao.service.ts`, `apps/api/src/atividade/atividade-aplicada/atividade-aplicada.repository.ts` | alterado |
| `apps/api/src/atividade/minha-atividade/minha-atividade.service.ts` | alterado |
| `apps/api/src/atividade/contestacao/recusa.int.test.ts` | novo |

## Testes que provam a regra

`cenarios.md` §1 RF3 ("A `situacao` de uma aceita…", "A recusada que marcou C…"); RF4 ("O professor lista…",
"Justificativa vazia…", "Recusar a aceita…", "As abertas por questão…", "A auditoria `contestacao.recusada`…"); §2 "Professor
de B…", vínculo encerrado, outra disciplina e aluno (`GET …/contestacoes`, `recusar`), sem ano em curso, "Coordenação em
`GET …/contestacoes`…", repository; §3 "Corrigir × recusar", "Recusar × corrigir a questão".

| Cenário | Tipo | O que prova | O que distingue | Caso |
|---|---|---|---|---|
| a `situacao`, cada valor | unidade | os seis valores pela alternativa contra o lote vigente e o efetivo | os casos A → B → C pendente, C → D pendente e reaprovado, C → B | |
| a `situacao` na rota | integração | a do aluno nos casos da linha "A `situacao`…" | rejeitado e função suspensa dão `aceita_esperando` | |
| a recusada que vira certa | integração | `recusada`, depois `recusada_e_corrigida`; no banco segue `recusada` | — | |
| o professor lista e recusa | integração | nome, questão, alternativa, estado; recusa com 8 a 500 | o aluno lê estado e justificativa, sem `decidida_por` | |
| justificativa vazia, 7, 501 | integração | `ENTRADA_INVALIDA` | 8 e 500 passam | |
| recusar a aceita ou a recusada | integração | `CONTESTACAO_JA_DECIDIDA`; estado e justificativa originais intactos | — | |
| abertas no lote e na lista | integração | só da aplicação, só `aberta` | uma aceita e uma de outra aplicação | |
| auditoria e log | integração | só ids; a justificativa fora dos dois | uma justificativa com nome de aluno | |
| quem está de fora | integração | `NAO_ENCONTRADO` no `GET …/contestacoes` e no `recusar` (a de A **já recusada**) | professor de B, vínculo encerrado, outra disciplina, aluno | |
| coordenação e sem ano | integração | `NAO_ENCONTRADO`; nada gravado | a contestação existe e está aberta | |
| repository | integração | ids da B: vazio | escola e ano trocados, cada um | |
| corrigir × recusar | integração | a recusa `CONTESTACAO_JA_DECIDIDA`; final `aceita` | a correção segura a contestação | |
| recusar × corrigir | integração | a correção responde com sucesso; a recusada fica | a recusa segura a contestação (`WriteBlockTrigger`) | |

## Como testar

- Diagnóstico do aluno: `correcao.int.test.ts › nada chega ao aluno sem aprovação › depois de aprovado, o diagnóstico existe…`
- Coordenação: `correcao.int.test.ts › desempenho da turma › a professora lê sem registro; a coordenação só com finalidade…`
- Log: `correcao.int.test.ts › rastro`; a guarda `guardas/log-sem-conteudo-montado`
- Travas: `WriteBlockTrigger` (`apps/api/test/write-block-trigger.ts`); a correção pela rota da 6.0
- A `situacao`: tabela de casos na unidade, sem banco
- `npx vitest run --project integracao apps/api/src/atividade/contestacao/recusa.int.test.ts`

## Autoconferência

As treze perguntas do modelo (`.claude/skills/criar-tasks/task-template.md`), respondidas por escrito no plano antes de codar.

## Fora do escopo desta tarefa

As telas (11.0, 12.0); a explicação (9.0).

## Divergências resolvidas nesta tarefa

| Divergência | Motivo | Onde está na spec (`techspec.md` §, id do `cenarios.md`, documento da seção 11) |
|---|---|---|

## Mutações

Preenchida por quem implementa.

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
