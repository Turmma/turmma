# Tarefa 10.0 — A Operação vê as execuções paradas no limite, e o alerta tem runbook

**Funcionalidade:** agentes · **Depende de:** 1.0, 9.0
**Subagentes obrigatórios:** `tenancy-guardian`, `infra-guardian`, `frontend-reviewer`
**Porte:** grande

## Objetivo

`GET /v1/operacao/uso` traz, por escola, `noLimite: { hoje, mes, porTarefa }` contado pelo dia de São Paulo, e a aba Uso mostra
"Paradas no limite" ("0 hoje · 0 no mês") na tabela e no cartão, com "Ver por tarefa"; o alerta dispara quando
`ia.execucao.no_limite` sobe acima de zero em 15 min, com o parágrafo do runbook.

## Contexto necessário

- `techspec.md` §3 (o índice de `execucao_agente`), §4 (a linha do `uso`), §7c ("Métrica e alerta"), §9 ("Operação, Uso")
- `prd.md` RF7, §9 (a primeira métrica)
- `cenarios.md` §1 (RF7: contagem, fuso, alerta), §2 ("sem ano letivo", a parte do Uso), §5 (Uso)
- `.claude/rules/10` (item 9), `80` (itens 8 e 10), `50` (itens 2a e 5)
- Código: `apps/api/src/operacao/painel/painel.repository.ts:359` (`uso`, `@Unscoped`) e `painel.service.ts:170` (o `agora` e a
  referência); `packages/shared/src/operacao/painel.ts`; `apps/web/src/operacao/pages/Uso.tsx`; um alerta da pasta
  `infra/grafana/alertas/` (`ia-pedido-acima-do-teto.yaml`) e a entrada dele no `docs/runbook.md`
- O `EXPLAIN` da consulta nova vem do `.toSQL()` do repository, com o volume da escola na transação desfeita e o índice parcial da
  `0079` na `Index Cond` (`apps/api/test/painel-uso-ia.plano.int.test.ts` é o molde)

## Subtarefas

- [ ] 10.1 — A contagem no `PainelRepository.uso`, pelo índice parcial; o contrato estrito com `noLimite`, e a escola sem ano em curso
  vem com zeros
- [ ] 10.2 — A aba Uso: a coluna e o cartão "Paradas no limite", "Ver por tarefa" com o nome da tarefa em português
- [ ] 10.3 — `infra/grafana/alertas/ia-execucao-no-limite.yaml` e a entrada no `docs/runbook.md` (ver o Uso por tarefa; concentrado numa
  tarefa, suspender pela aba Funções; conferir troca de modelo, prompt ou preço)
- [ ] 10.4 — `docs/interface.md`, a aba Uso
- [ ] 10.5 — Testes

## Arquivos previstos

| Arquivo | Novo ou alterado |
|---|---|
| `apps/api/src/operacao/painel/painel.repository.ts` | alterado |
| `apps/api/src/operacao/painel/painel.service.ts` | alterado |
| `apps/api/test/painel-leitura.int.test.ts` | alterado |
| `apps/api/test/painel-uso-ia.plano.int.test.ts` | alterado |
| `apps/api/test/contracts.test.ts` | alterado |
| `packages/shared/src/operacao/painel.ts` | alterado |
| `packages/shared/src/operacao/painel.test.ts` | alterado |
| `apps/web/src/operacao/pages/Uso.tsx` | alterado |
| `apps/web/src/operacao/pages/Uso.test.tsx` | alterado |
| `e2e/operacao-uso.spec.ts` | alterado |
| `e2e/support/painel.ts` | alterado |
| `infra/grafana/alertas/ia-execucao-no-limite.yaml` | novo |
| `docs/runbook.md` | alterado |
| `docs/interface.md` | alterado |

## Testes que provam a regra

| Cenário | Tipo | O que prova | O que distingue | Caso |
|---|---|---|---|---|
| dia 15; A com cortes hoje, no mês e no anterior | integração | `hoje = 2`, `mes = 3` | começo do mês e mês passado | |
| `falhou` com outro código e `concluida`, em A | integração | não contam | `IA_INDISPONIVEL` hoje | |
| B com uma cortada hoje | integração | B `hoje = 1`; A não muda | | |
| `porTarefa` | integração | hoje e mês de cada tarefa | duas tarefas, contagens diferentes | |
| cortes às 23h50 e 00h10 de São Paulo | integração | dias diferentes | mesmo dia em UTC | |
| classificação cortada | integração | aparece em `porTarefa` | sem pessoa nem ano letivo | |
| escola sem ano em curso | integração | `noLimite` com zeros, presente | | |
| relógio do serviço, não `now()` do banco | integração | | cortes num ano futuro | |
| `EXPLAIN` do `.toSQL()` da contagem | integração | índice parcial; escola e `concluida_em` na `Index Cond` | volume conferido antes; `analyze` | |
| contrato do Uso com `noLimite` | `contracts.test.ts` | estrito, sem pessoa | | |
| alerta `ia-execucao-no-limite.yaml` | guarda | entrada no runbook | | |
| expressão do alerta | unidade | série da 9.0; escola e tarefa; aumento > 0 em 15 min | | |
| alerta com um corte e com zero | integração | dispara só com um; volta a normal | | |
| "0 hoje · 0 no mês" | e2e `chromebook` e `celular` | na tabela e no cartão de 360 px | uma escola com cortes, outra sem | |
| "Ver por tarefa" | e2e | nome em português | a chave não aparece | |
| "Paradas no limite" | unidade de tela | os números da API, tabela e cartão | | |
| 1366 × 768 e 360 px, linha expandida | e2e | `paginaNaoRola`; nada rola de lado | mais de uma tarefa expandida | |
| números grandes | e2e | inteiros na linha | | |
| estados da tela | unidade de tela | carregando, vazio, erro, com dado | `porTarefa` vazio | |
| troca de página ou lista recarregada | unidade de tela | a expansão não passa a outra escola | | |
| outro operador na mesma aba | e2e | não vê a expansão do primeiro | | |
| não se aplicam | — | mesma entrada e resposta atrasada (sem leitura nova); concorrência; log | | |

## Como testar

- Contagem: `apps/api/test/painel-leitura.int.test.ts › A e B da §2: a linha de A traz 20% e 100 alunos…` (l. 673) e o fuso em
  `› entre 22h e 23h59 de São Paulo (já o dia seguinte em UTC)…` (l. 419); sem ano, `› sem ano em curso: \`sem_aluno_ativo\`…` (l. 795).
- Tela: `Uso.test.tsx › no computador, o dia e o mês de referência estão no cabeçalho…`; e2e
  `e2e/operacao-uso.spec.ts › IA 14.4: chamadas, tokens, reais… ficam inteiros na linha, a 360 e a 1366 px…` e
  `› "Ver meses" abre os 12 meses da escola da linha…` (o expandir com o foco devolvido).
- Alerta: `tools/guardas/alerta-tem-runbook.test.ts › no repositório, cada arquivo de \`infra/grafana/alertas/\` tem entrada…`.
- Comando: `node tools/ci/e2e.ts --manter-ambiente e2e/operacao-uso.spec.ts`.
- Armadilha: o banco de teste tem execuções de outras suítes; filtre pelas escolas que o caso criou, nunca pela lista inteira.
- Telas: `operacao`, `/operacao/uso` (`apps/web/src/operacao/paths.ts:12`), com uma escola com paradas e outra sem; "Ver por tarefa"
  aberto.

## Autoconferência

As 13 perguntas do `task-template.md`, respondidas no plano.

## Fora do escopo desta tarefa

O contador (9.0). A aba Funções (12.0).

## Divergências resolvidas nesta tarefa

Por quem implementa.

## Mutações

Por quem implementa.

## Recomendações sem aplicar

Por quem implementa.
