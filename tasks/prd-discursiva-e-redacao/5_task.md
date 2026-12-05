# Tarefa 5.0 — O aluno grava o texto, e nada confirmado se perde

**Funcionalidade:** discursiva-e-redacao · **Depende de:** 4.0
**Subagentes obrigatórios:** `tenancy-guardian`, `privacy-guardian`, `infra-guardian`
**Porte:** grande

## Objetivo

`PUT /v1/atividades-aplicadas/:id/discursivas/:numero` grava o texto do aluno com a `sequencia`, recusa sob a trava o que passa
do limite, do tempo ou do encerramento, e a manhã de segunda em redação passa no cenário de carga.

## Contexto necessário

- `techspec.md` §4 (a linha do `PUT` do aluno), §5.3, §6, §7 ("Log"), §7c inteira
- `prd.md` RF8, RF9, §7 (tempo que acaba no meio da redação; aluno transferido)
- `cenarios.md` §1 (RF8, menos as linhas de tela; RF9 das duas primeiras e "emoji"; a borda do transferido), §2 (o `PUT` do
  aluno), §3 ("Texto em duas abas", "Texto × encerramento", o lado do `PUT`), §5 ("Log", "Carga")
- `revisao-spec.md`, rodada 5: os números do limite por escola, o critério que reprova WAL, autovacuum e multixact, o alerta
  por `http_route`
- `.claude/rules/10`, `20` (itens 9 e 11), `80` (itens 1, 6, 7, 10)
- Código: `apps/api/src/atividade/minha-atividade/minha-atividade.service.ts` — `responder` (por volta da 284–299: aplicação
  `for share`, tentativa `for update`, `venceu`, `limiteDaTentativaDoAluno`), que este `PUT` segue linha a linha

## Subtarefas

- [ ] 5.1 — `apps/api/src/atividade/discursiva/`: controller, service e repository do `PUT` do aluno, registrados em
  `atividade.module.ts`; `numero` fora das discursivas é 404
- [ ] 5.2 — A ordem de `responder`: aplicação `for share`, tentativa `for update`; recusa enviada e encerrada
  (`ATIVIDADE_ENCERRADA`), limite vencido pelo relógio do banco (`TEMPO_ESGOTADO`), `TEXTO_ACIMA_DO_LIMITE` contando pontos de
  código como o web; `on conflict … where excluded.sequencia > sequencia`; devolve `{ sequencia }` gravada
- [ ] 5.3 — Log só com ids, também nos recusados; o corpo do erro não ecoa o texto
- [ ] 5.4 — A rota no `prova-put-p95.yaml` (por `http_route`) e no parágrafo "Salvamento de resposta de prova lento" do runbook
- [ ] 5.5 — `infra/k6/prova-online.js`: o grupo em redação (texto crescendo até o limite, até 6 `PUT` por minuto, o último minuto a
  cada 5 s com todos juntos, a API fora por 90 s); o conferidor lê zero texto perdido contra `resposta_discursiva` e o WAL por
  minuto; a conta contra `LIMITE_REQ_USUARIO_MIN` e `LIMITE_REQ_ESCOLA_MIN`
  (`packages/core/src/rate-limit/rate-limiter.ts`), com os números, vai na coluna "Caso" da linha [C]
- [ ] 5.6 — Testes e a corrida da carga

## Arquivos previstos

| Arquivo | Novo ou alterado |
|---|---|
| `apps/api/src/atividade/discursiva/resposta-discursiva.controller.ts` | novo |
| `apps/api/src/atividade/discursiva/resposta-discursiva.service.ts` | novo |
| `apps/api/src/atividade/discursiva/resposta-discursiva.repository.ts` | novo |
| `apps/api/src/atividade/atividade.module.ts` | alterado |
| `apps/api/src/atividade/discursiva/resposta-discursiva.int.test.ts` | novo |
| `apps/api/src/atividade/discursiva/discursiva-isolamento.int.test.ts` | novo |
| `infra/k6/prova-online.js` | alterado |
| `infra/scripts/conferir-carga-prova.ts` | alterado |
| `infra/test/carga-prova.test.ts` | alterado |
| `infra/grafana/alertas/prova-put-p95.yaml` | alterado |
| `docs/runbook.md` | alterado |

## Testes que provam a regra

| Cenário | Tipo | O que prova | O que distingue | Caso |
|---|---|---|---|---|
| texto gravado e relido em `prova` | integração | RF8 | texto e `sequencia` | |
| depois do limite | integração | `TEMPO_ESGOTADO`, nada gravado; vale o anterior | limite pelo relógio do banco, não do cliente | |
| depois do envio; depois do encerramento sem relógio | integração | `ATIVIDADE_ENCERRADA` | | |
| antes da janela; sem tentativa | integração | recusado como a objetiva | | |
| 1.501 na de 1.500, por `fetch` direto | integração | `TEXTO_ACIMA_DO_LIMITE` | 1.500 passa | |
| 1.500 emojis passam, 1.501 recusados; acento composto | integração | a contagem por pontos de código, a mesma função do `packages/shared` que o web usa | | |
| transferido | integração | o `PUT` depois de sair da turma é recusado, nada gravado | o colega que segue na turma grava | |
| duas abas, `sequencia` 7 e 5, nas duas ordens | integração | fica o 7 | o primeiro segura a tentativa `for update`; o outro, esperado com `esperarNaTrava` pela consulta da tentativa | |
| texto × encerramento, nas duas ordens | integração | recusado; ou entra | | |
| log da gravação aceita | integração | só ids, sem o texto (a sentinela) | | |
| log dos três recusados | integração | sem o texto | o corpo do erro sem o texto | |
| isolamento do `PUT` (§2) e o professor nele | integração | 404 igual, nada gravado | o `numero` de uma objetiva | |
| repository no contexto da escola A com os ids da B; com a aplicação do ano anterior | integração | não acha nada | tirar o `eq(escolaId)` ou o `eq(anoLetivoId)` deixa vermelho | |
| carga [C] | k6 | p95 ≤ 500 ms fora da volta, `LIMITE_DA_VOLTA_S`, zero texto perdido, WAL por minuto | o último minuto com todos | |

## Como testar

- Gravação e corridas: `apps/api/src/atividade/atividade.int.test.ts › a resposta é gravada de forma idempotente…` (173) e
  `› 5 e 7 ao mesmo tempo, nas duas ordens, deixam a 7…` (216).
- Tempo e encerramento: `apps/api/src/atividade/prova-online-aluno.int.test.ts › um minuto antes do limite grava…` (268) e
  `› (c) enviar × responder…` (318).
- Transferido: `apps/api/src/atividade/prova-no-papel/leituras.int.test.ts › o transferido depois da prova…` (406).
- Montagem: `apps/api/test/atividade.fixture.ts`; corrida: `esperarNaTrava` (`apps/api/test/write-block-trigger.ts`).
- Comando: `npx vitest run --project integracao apps/api/src/atividade/discursiva/`; a carga, `npm run carga:prova`, com a máquina
  calma ("Quando a carga vale como registro", `docs/runbook.md`); a coluna "Caso" da linha [C] leva data, números e a condição.
- Sem tela.

## Autoconferência

As 13 perguntas do modelo (`.claude/skills/criar-tasks/task-template.md`), respondidas no plano antes de codar.

## Fora do escopo desta tarefa

A cadência e o espelho no navegador (12.0); o encerramento contando as pendentes (6.0).

## Divergências resolvidas nesta tarefa

## Mutações

## Recomendações sem aplicar
