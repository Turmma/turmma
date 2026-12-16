# Tarefa 4.0 — A Operação suspende e retoma uma função em todas as escolas, tudo ou nada

**Funcionalidade:** agentes · **Depende de:** 3.0
**Subagentes obrigatórios:** `tenancy-guardian`, `conformidade-reviewer`, `infra-guardian`
**Porte:** grande

## Objetivo

As rotas `/v1/operacao/funcoes` leem, suspendem e retomam a suspensão da Turmma em todas as escolas, inclusive a criada depois; a
suspensão e a retomada auditam a linha global e uma por escola existente na mesma transação, tudo ou nada, e duas ao mesmo tempo
dão uma só. O runbook diz o que fazer com elas antes de voltar o código.

## Contexto necessário

- `techspec.md` §4 (as linhas em todas), §5 "Suspensão" itens 1 e 2 (em todas), §7c ("Corridas" e "Migration e volta"), §13 (mil
  escolas)
- `prd.md` RF8, RF9, RF10, RF13, §7 (o Tutor suspenso em todas às 10h)
- `cenarios.md` §2 (RF8 linha 2, RF9, RF10 em todas, RF13 em todas e a transação), §4 (suspender × suspender em todas; em todas e
  na escola)
- `.claude/rules/10` (item 9), `70` (item 6), `80` (itens 7 e 9)
- Código: o que a 3.0 criou em `apps/api/src/operacao/funcoes/`; o `insert … select` de `apps/api/src/operacao/painel/painel.repository.ts`;
  as seções "Voltar o código depois da …" do `docs/runbook.md` e o caso que roda o bloco delas, `apps/api/test/volta-da-f6f.int.test.ts`
  (`blocoDoRunbook`)
- Revisão da spec, rodada 4: o par suspensa/retomada da escola criada no meio de uma suspensão em todas vai ao `TODO.md` (F12)

## Subtarefas

- [ ] 4.1 — O `GET` e os dois `POST` em todas, com o mesmo `NAO_ENCONTRADO` e os guards da 3.0
- [ ] 4.2 — Suspender e retomar em todas numa transação: a linha global e a auditoria global e por escola (`insert … select`)
- [ ] 4.3 — `docs/runbook.md`, "Voltar o código depois da 4.0 (rollback)": retomar as da Turmma, ou suspendê-las pela coordenação,
  antes de voltar; com o caso que roda o bloco
- [ ] 4.4 — `TODO.md`: o par da escola criada no meio, no dossiê da F12
- [ ] 4.5 — Testes

## Arquivos previstos

| Arquivo | Novo ou alterado |
|---|---|
| `apps/api/src/operacao/funcoes/funcoes.controller.ts` | alterado |
| `apps/api/src/operacao/funcoes/funcoes.service.ts` | alterado |
| `apps/api/src/operacao/funcoes/suspensao-pela-turmma.repository.ts` | alterado |
| `apps/api/test/operacao-funcoes-em-todas.int.test.ts` | novo |
| `apps/api/test/volta-da-f11.int.test.ts` | novo |
| `apps/api/test/contracts.test.ts` | alterado |
| `docs/runbook.md` | alterado |
| `TODO.md` | alterado |

## Testes que provam a regra

| Cenário | Tipo | O que prova | O que distingue | Caso |
|---|---|---|---|---|
| a Operação suspende em todas | integração | A e B recusam | nenhuma tem linha própria | |
| `GET /v1/operacao/funcoes` | integração | 7 funções; `emTodas` só na suspensa | outra função suspensa só numa escola | |
| escola criada pelo painel depois da global | integração | o pedido dela recusa (RF9) | nasce depois; ano e professor da fixture | |
| retomada a global, a escola nova | integração | conclui | | |
| Turmma em todas, coordenação em A; Turmma retoma | integração | A segue suspensa, B volta | duas escolas | |
| suspender em todas | integração | a global e uma auditoria por escola | três escolas | |
| retomar em todas | integração | a global e uma retomada por escola | três escolas | |
| escola criada entre suspender e retomar | integração | tem a retomada, não a suspensa | o que o `TODO.md` registra | |
| retomar em todas, auditoria de B lança | integração | `retomada_em` nulo; nenhuma auditoria | gatilho só em B, A antes | |
| suspender em todas, auditoria de B lança | integração | nenhuma vigente; nenhuma auditoria | | |
| suspender × suspender em todas, a primeira segura | integração | uma global; uma auditoria por escola | espera trava ou resposta; afirma a contagem | |
| em todas e na escola, em sequência | integração | coexistem; retomar uma não retoma a outra | as duas retomadas | |
| chave fora do catálogo, em todas | integração | `NAO_ENCONTRADO` | corpo da chave válida | |
| retomar em todas o não suspenso | integração | `NAO_ENCONTRADO` | só a da escola vigente | |
| desafio sem segundo fator; sessão da coordenação | integração | rota inexistente | | |
| acima do `rl:op`, em todas | integração | 429, nada suspenso | | |
| operador desativado durante a escrita | integração | 401, nada em escola nenhuma | três escolas | |
| contrato das rotas em todas | `contracts.test.ts` | estrito, sem `suspensa_por` | campo a mais recusado | |
| log de suspender e retomar em todas | integração | só ids, função, motivo | busca o apelido e o nome da escola | |
| volta depois da 4.0: bloco do runbook | integração | lista a da escola e a global | retomada e coordenação fora; depois, vazio | |

## Como testar

- Transação tudo ou nada: `WriteBlockTrigger` (`apps/api/test/write-block-trigger.ts`) com um gatilho que lança só na auditoria da
  escola B; conte as linhas pelo `select` do banco.
- Corrida em todas: `esperarNaTrava`, como na 3.0; a asserção é a contagem, não o prazo.
- RF9: a escola nasce por `POST /v1/operacao/escolas` (`painel-escrita.int.test.ts › rede.criada sem escola e escola.criada na escola…`)
  e ganha ano e professor pela fixture.
- Runbook: `apps/api/test/volta-da-f6f.int.test.ts` (`blocoDoRunbook`).
- Comando: `npx vitest run --project integracao apps/api/test/operacao-funcoes-em-todas.int.test.ts`.
- Armadilhas: "em todas" audita uma linha por escola **existente**, e o banco de teste tem milhares de outras: conte só as do caso. A
  linha global alcança as suítes que rodam junto: retome-a no `afterEach`, com uma função que nenhum outro arquivo usa ao mesmo tempo.

## Autoconferência

As 13 perguntas do `task-template.md`, respondidas no plano.

## Fora do escopo desta tarefa

A tela (12.0). O procedimento de incidente no runbook (14.0).

## Divergências resolvidas nesta tarefa

Por quem implementa.

## Mutações

Por quem implementa.

## Recomendações sem aplicar

Por quem implementa.
