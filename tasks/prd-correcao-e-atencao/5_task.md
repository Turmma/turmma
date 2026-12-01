# Tarefa 5.0 — Aprovar o recorrigido substitui o anterior com nova validação; rejeitar mantém o aprovado

**Funcionalidade:** correcao-e-atencao · **Depende de:** 4.0
**Subagentes obrigatórios:** `conformidade-reviewer`, `privacy-guardian`, `infra-guardian`
**Porte:** grande

## Objetivo

Aprovar o lote que substitui passa o anterior a `substituida` e aprova o novo, na mesma transação, com um registro de
validação próprio que guarda a `recorrecao` em números; o professor vê, no `GET …/correcao`, quem mudou, antes e agora.

## Contexto necessário

- `techspec.md` §4 (`recorrecao` no `GET` e no `apresentado`), §5.3, §7 (auditoria), §7c ("Voltar o código")
- `prd.md` RF2; D56 em `docs/decisoes.md`
- `apps/api/src/atividade/correcao/correcao.service.ts` (`aprovarLote`, `lockLote`) e `correcao.repository.ts:133`
- `packages/core/src/auditoria/acoes.ts:896` (`lote.aprovado`, `strictObject`: ganha `substituiu`)
- `docs/lgpd.md`, a linha do registro da validação (só a contagem de quem mudou)
- Recomendação da revisão da spec: a lista de quem mudou é a do lote, e a tela a virtualiza acima de ~60 linhas (10.0)

## Subtarefas

- [ ] 5.1 — `aprovarLote`: com `substitui_id`, o anterior a `substituida` (`where estado = 'aprovada'`) **antes** de aprovar
  o novo; `lote.aprovado` com `substituiu`
- [ ] 5.2 — `recorrecao` no `GET …/correcao` (as questões antes e depois; com `substitui`, cada aluno que mudou, antes e
  agora, contra o **aprovado**) e no `apresentado` (só questões, `substitui` e a contagem)
- [ ] 5.3 — `docs/runbook.md`, "Voltar o código depois da 5.0": devolver o anterior a `aprovada` e rejeitar o novo, com o
  caso que prova o SQL
- [ ] 5.4 — Testes

## Arquivos previstos

| Arquivo | Novo ou alterado |
|---|---|
| `apps/api/src/atividade/correcao/correcao.service.ts`, `apps/api/src/atividade/correcao/correcao.repository.ts` | alterado |
| `apps/api/src/atividade/correcao/lote.ts`, `apps/api/src/atividade/correcao/lote.test.ts` | alterado |
| `packages/core/src/auditoria/acoes.ts` | alterado |
| `apps/api/src/atividade/correcao/substituicao.int.test.ts` | novo |
| `docs/runbook.md` | alterado |

## Testes que provam a regra

`cenarios.md` §1 RF2 ("Aprovar o recorrigido…", "…sem reabrir os destaques", "Duas correções antes de reaprovar…",
"`recorrecao` no `GET`…", a parte "depois de reaprovar" de "Rejeitar o recorrigido…"); §3 "Aprovar o recorrigido", "Dois cliques em aprovar o recorrigido".

| Cenário | Tipo | O que prova | O que distingue | Caso |
|---|---|---|---|---|
| aprovar o recorrigido | integração | anterior `substituida`, novo `aprovada`, duas validações, `substituiu` na auditoria; o aluno lê o novo | desempenho e histórico contam a aplicação uma vez | |
| destaques não herdados | integração | `DESTAQUES_NAO_ABERTOS`; o `apresentado` sem abertura herdada | no recalculado no lugar e no substituto | |
| duas correções antes de reaprovar | integração | um pendente; `recorrecao` lista as duas; quem mudou contra o aprovado | um aluno que mudou na 1ª e voltou na 2ª não conta | |
| `recorrecao` no `GET` e no `apresentado` | integração | antes e agora por aluno no `GET`; no `apresentado` gravado, só a contagem | um aluno que mudou e outro que não | |
| ordem dos `update` | integração | o anterior antes do novo; invertido, 23505 | — | |
| dois cliques ao mesmo tempo | integração | uma validação, uma substituição; o outro `ENTREGA_JA_DECIDIDA` | `WriteBlockTrigger` no `update … 'substituida'` | |
| depois de reaprovar | integração | `gabaritoDesatualizado` falso no `GET` e na lista | antes de reaprovar, verdadeiro | |
| runbook | integração | o SQL do parágrafo devolve o estado de antes | o aluno volta a ler o anterior | |
| log | integração | nada de nome nem acerto na linha nova | o lote com nome de aluno no `GET` | |

## Como testar

- `correcao.int.test.ts › aprovar o lote › grava a validação e a aprovação juntas…` e `› dois cliques ao mesmo tempo…`
- Recorrigido: a fixture `corrigirGabaritoNoBanco` da 4.0 e o `encerrar`
- Travas: `WriteBlockTrigger` (`apps/api/test/write-block-trigger.ts`)
- `npx vitest run --project integracao apps/api/src/atividade/correcao/substituicao.int.test.ts`

## Autoconferência

As treze perguntas do modelo (`.claude/skills/criar-tasks/task-template.md`), respondidas por escrito no plano antes de codar.

## Fora do escopo desta tarefa

A tela do recorrigido (10.0); a rota do gabarito (6.0).

## Divergências resolvidas nesta tarefa

| Divergência | Motivo | Onde está na spec (`techspec.md` §, id do `cenarios.md`, documento da seção 11) |
|---|---|---|

## Mutações

Preenchida por quem implementa.

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
