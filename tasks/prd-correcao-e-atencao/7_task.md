# Tarefa 7.0 — O aluno contesta uma questão marcando a alternativa que acha certa

**Funcionalidade:** correcao-e-atencao · **Depende de:** 6.0
**Subagentes obrigatórios:** `tenancy-guardian`, `conformidade-reviewer`, `infra-guardian`
**Porte:** grande

## Objetivo

`POST …/:id/contestacoes` grava a contestação do aluno no resultado aprovado, uma por questão: nasce `aceita` quando o
gabarito já foi corrigido para a alternativa que ele marcou, e `aberta` nos outros casos; o limite é por aluno.

## Contexto necessário

- `techspec.md` §4 (a rota do aluno), §5 "Alcance antes de tudo", §5.5, §7c (rate limit)
- `prd.md` RF3, §10.2; regra 80, item 1
- `apps/api/src/atividade/minha-atividade/minha-atividade.controller.ts` e `.service.ts` (o alcance do aluno da F6)
- `apps/api/src/credencial/senha-provisoria.service.ts:30` (`rl:provisoria:aluno`, o balde por aluno de precedente)
- 6.0: a ordem das travas (a correção segura a aplicação encerrada em `for update`)

## Subtarefas

- [ ] 7.1 — A rota: alcance do aluno antes de tudo; trava a aplicação em `for share`; exige a correção dele em lote
  `aprovada`, a questão na atividade e a alternativa diferente do gabarito do lote
- [ ] 7.2 — Nasce `aceita` (com o último `gabarito_corrigido`) se o efetivo difere do lote e é a alternativa marcada;
  senão `aberta`; `insert … on conflict do nothing`, sem linha, `JA_CONTESTADA`
- [ ] 7.3 — `rl:contestacao`, 30/min por aluno, contando as `JA_CONTESTADA`; 429
- [ ] 7.4 — Testes

## Arquivos previstos

| Arquivo | Novo ou alterado |
|---|---|
| `apps/api/src/atividade/contestacao/contestacao.controller.ts`, `apps/api/src/atividade/contestacao/contestacao.service.ts`, `apps/api/src/atividade/contestacao/contestacao.repository.ts` | novo |
| `apps/api/src/atividade/atividade.module.ts` | alterado |
| `apps/api/src/atividade/contestacao/contestacao.int.test.ts` | novo |

## Testes que provam a regra

`cenarios.md` §1 RF3 ("Aluno com resultado aprovado contesta…", "Marcando a própria alternativa…", "Lote pendente,
rejeitado…", "Questão já corrigida…", "Dois alunos do mesmo laboratório…"); §2 "Aluno de outra turma… questão 9", "Aluno da
7C…", "Aluno transferido…", sem ano em curso (`POST …/contestacoes`), repository; §3 "Contestar duas vezes", "Contestar ×
corrigir a mesma questão".

| Cenário | Tipo | O que prova | O que distingue | Caso |
|---|---|---|---|---|
| contesta a 3 marcando C (gabarito B) | integração | 201, `aberta`; a segunda, marcando D, `JA_CONTESTADA`, a linha segue em C | outra questão do mesmo aluno passa | |
| a alternativa do gabarito, a 5, chave a mais | integração | `ENTRADA_INVALIDA`, nada gravado | o lote com gabarito diferente do artefato: a do lote recusa, a do artefato passa | |
| lote pendente, rejeitado, sem lote | integração | `NAO_ENCONTRADO`, sem linha | o aluno tem correção nos três | |
| já corrigida, pendente | integração | a que marca o efetivo nasce `aceita`, ligada ao último registro; a outra, `aberta` | dois registros na questão (B → D → C) | |
| limite por aluno | integração | 30 de cada um de dois alunos no mesmo IP passam; a 31ª do mesmo aluno, 429; outra rota não conta | as `JA_CONTESTADA` contam | |
| quem está de fora | integração | `NAO_ENCONTRADO` com a questão 9 e com a alternativa do gabarito do lote | o aluno da 7C com a mesma atividade aberta; o transferido | |
| sem ano em curso | integração | `NAO_ENCONTRADO`, nada gravado | — | |
| repository com ids da B | integração | vazio | escola e ano trocados, cada um | |
| contestar duas vezes, ao mesmo tempo | integração | uma linha; o outro `JA_CONTESTADA` | `WriteBlockTrigger` no insert | |
| contestar × corrigir | integração | as duas ordens da §3 | a correção presa **depois** do `update` que aceita (`WriteBlockTrigger` na auditoria `gabarito.corrigido`) | |
| log | integração | só ids na linha nova | — | |

## Como testar

- Alcance do aluno e transferido: `correcao.int.test.ts › aluno transferido`
- Limite: `apps/api/test/sala-rate-limits.int.test.ts › L4, em paralelo…` e `apps/api/test/senha-provisoria.int.test.ts`
- Travas: `WriteBlockTrigger`, `esperarNaTrava` (`apps/api/test/write-block-trigger.ts`)
- O gabarito corrigido: a rota da 6.0
- `npx vitest run --project integracao apps/api/src/atividade/contestacao/contestacao.int.test.ts`

## Autoconferência

As treze perguntas do modelo (`.claude/skills/criar-tasks/task-template.md`), respondidas por escrito no plano antes de codar.

## Fora do escopo desta tarefa

Recusar e a `situacao` (8.0); a tela (12.0).

## Divergências resolvidas nesta tarefa

| Divergência | Motivo | Onde está na spec (`techspec.md` §, id do `cenarios.md`, documento da seção 11) |
|---|---|---|

## Mutações

Preenchida por quem implementa.

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
