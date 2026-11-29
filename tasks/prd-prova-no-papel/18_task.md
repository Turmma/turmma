# Tarefa 18.0 — A tela do aluno na prova no papel, e o caminho feliz de ponta a ponta

**Funcionalidade:** prova-no-papel · **Depende de:** 10.0, 16.0, 17.0
**Subagentes obrigatórios:** `privacy-guardian`, `conformidade-reviewer`, `frontend-reviewer`
**Porte:** pequeno

## Objetivo

Antes da aprovação, o aluno vê "Prova no papel · <dia>", sem "Começar"; depois, o diagnóstico de hoje com a anulada, sem
`comecar` nenhum. E um e2e `chromebook` percorre a prova inteira.

## Contexto necessário

- `techspec.md` §7b, §9 "Aluno"
- `prd.md` RF17
- `cenarios.md` §1 RF17 (as linhas de tela), §5 "Aluno", §6, §7
- `docs/interface.md` §2 (a área do aluno)
- `apps/web/src/areas/aluno/Atividade.tsx`, `atividade.ts` (`provaQueryOptions`), `AntesDeComecar.tsx`, `ProvaEmFoco.tsx`

## Subtarefas

- [ ] 18.1 — `ProvaNoPapel` no lugar de `AntesDeComecar` com `modo` `papel_foto`; `provaQueryOptions` só chama `comecar` na
  online com `comecou: false`; a rota de foco digitada volta para a porta
- [ ] 18.2 — O resultado: a anulada "Anulada (conta como erro)", a posição do caderno, "Prova no papel · <dia>" no lugar de
  "Você respondeu" e "Enviada em"
- [ ] 18.3 — `docs/interface.md` §2; o roteiro da demonstração conferido contra `e2e/roteiro-da-demonstracao.spec.ts`
- [ ] 18.4 — O e2e do caminho feliz (§7)
- [ ] 18.5 — Testes

## Arquivos previstos

| Arquivo | Novo ou alterado |
|---|---|
| `apps/web/src/areas/aluno/ProvaNoPapel.tsx` | novo |
| `apps/web/src/areas/aluno/Atividade.tsx`, `apps/web/src/areas/aluno/Atividade.test.tsx`, `apps/web/src/areas/aluno/atividade.ts` | alterados |
| `apps/web/src/areas/aluno/ProvaEmFoco.tsx`, `apps/web/src/areas/aluno/ComoEstouIndo.tsx` | alterados |
| `e2e/aluno-prova-no-papel.spec.ts`, `e2e/prova-no-papel-ponta-a-ponta.spec.ts` | novos |
| `docs/interface.md` | alterado |

## Testes que provam a regra

| Cenário | Tipo | O que prova | O que distingue | Caso |
|---|---|---|---|---|
| antes da aprovação | unidade (tela) | `ProvaNoPapel` com "Prova no papel · <dia>" | — | |
| sem "Começar" | unidade (tela) | — | — | |
| lote aprovado: nenhum `POST comecar` | unidade (tela) | — | o pedido contado | |
| lote aprovado: o diagnóstico aparece | unidade (tela) | — | — | |
| a online não começada continua chamando `comecar` | unidade; e2e | `Atividade.test.tsx` e `aluno-prova.spec.ts` verdes | — | |
| `/prova` digitada no papel | unidade (tela) | volta para a porta, sem `ProvaAberta` | — | |
| a anulada | unidade (tela) | "Anulada (conta como erro)", não "Ficou em branco" | branco e anulada no mesmo aluno | |
| a posição | unidade (tela) | a do caderno | versão ≠ original | |
| "Prova no papel · <dia>" no resultado | unidade (tela) | — | — | |
| sem "Você respondeu" nem "Enviada em" | unidade (tela) | — | — | |
| vocabulário no resultado | e2e | `VOCABULARIO_DE_NOTA` | — | |
| cabe a 1366 × 768 | e2e | `paginaNaoRola` | — | |
| 360 px sem rolagem horizontal | e2e (`celular`) | `paginaNaoRola` | — | |
| alvos de 24 px; `seriousViolations` | e2e | — | — | |
| recomeço: aluno A, depois B na mesma aba | e2e | o resultado de A não aparece | — | |
| recomeço: a prova atrasada | e2e | segurada com `page.route`, não troca o aluno | — | |
| caminho feliz `chromebook` | e2e | aplicar no papel, imprimir, ler três fotos (uma com conferência), encerrar, aprovar e o aluno ver | CPU 4× mais lenta, rede reduzida, prazo calculado | |

## Como testar

- `apps/web/src/areas/aluno/Atividade.test.tsx › a tela chama comecar (POST) e só depois lê a prova (GET)…` (o contrário, no papel)
- e2e: `e2e/aluno-prova.spec.ts › antes de começar diz a duração e o aviso da aba…`
- Caminho feliz: o helper de fotos da 15.0 (`e2e/support/professor/folhas.ts`); `test.slow()` com o prazo calculado
- `node tools/ci/e2e.ts --manter-ambiente e2e/prova-no-papel-ponta-a-ponta.spec.ts`
- Telas: `aluno`, `/aluno/atividades/:atividadeAplicadaId` antes e depois da aprovação

## Autoconferência

As perguntas do modelo (`.claude/skills/criar-tasks/task-template.md`). Na 7: procure "Enviada em" e "Você respondeu" em
`apps/web/src` e no roteiro.

## Fora do escopo desta tarefa

As rotas do aluno (10.0).

## Divergências resolvidas nesta tarefa

| Divergência | Motivo | Onde está na spec |
|---|---|---|

## Mutações

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
