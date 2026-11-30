# Tarefa 17.0 — Encerrar no painel, e o lote com a origem e as anuladas

**Funcionalidade:** prova-no-papel · **Depende de:** 7.0, 13.0
**Subagentes obrigatórios:** `conformidade-reviewer`, `frontend-reviewer`
**Porte:** pequeno

## Objetivo

"Encerrar e corrigir" diz quantos ficam sem folha antes de encerrar; no lote, cada aluno mostra como a resposta entrou
(lida, conferida em quais questões, lançada à mão), e cada questão quantas anuladas.

## Contexto necessário

- `techspec.md` §9 "Painel no papel" (encerrar), "Lote"
- `prd.md` RF15 (a confirmação), RF16
- `cenarios.md` §5 "Painel" (a confirmação), "Lote"; §6
- O que a 7.0 deixou no contrato (`packages/shared/src/atividade/correcao.ts`): por aluno, `origem: { leitura, conferidas, manual }`
  (`conferidas` são as questões, na numeração original, que o professor resolveu **na tela**: o texto não pode dizer que ele
  abriu a foto, D56 e AIA 1.10); `anuladas` na linha da questão só quando há uma (a chave não existe sem anulada);
  `origemDasRespostas: { lidas, conferidas, manuais }` no registro; na abertura do destaque a questão anulada vem `anulada: true`,
  com `alternativa` nula, e não é "em branco"
- O destaque `padrao_de_erro` dispara também quando a prova é toda anulada e a turma acertou: nesse caso ele aponta uma decisão da
  própria professora, e o texto do motivo (`NOME_DO_MOTIVO_DE_DESTAQUE`, em `packages/shared/src/atividade/correcao.ts`, e o que a tela mostra dele) deve deixar isso claro, sem tom de suspeita
  sobre o aluno (regra 70, item 7)
- Carga (regra 80): com "Encerrar e corrigir" na tela, o encerrar do papel entra no cenário de carga, com uma turma de 40 alunos e
  20 questões, e o p95 de `duracaoHttp` se confere
- `docs/interface.md` 1.6 (o lote) e 1.9 (12.0)
- `apps/web/src/areas/professor/atividades/EncerramentoDaAtividade.tsx`, `Aprovar.tsx`, `aprovar.ts`

## Subtarefas

- [ ] 17.1 — "Encerrar e corrigir" no painel, com "<n> alunos ficam sem folha. Eles entram na segunda chamada, se você abrir."
- [ ] 17.2 — `Aprovar.tsx`: "lida", "conferida nas questões 3 e 7", "lançada à mão"; "<n> anuladas" por questão
- [ ] 17.3 — `docs/interface.md` 1.6 e 1.9
- [ ] 17.4 — Testes

## Arquivos previstos

| Arquivo | Novo ou alterado |
|---|---|
| `apps/web/src/areas/professor/prova-no-papel/PainelNoPapel.tsx`, `apps/web/src/areas/professor/prova-no-papel/PainelNoPapel.test.tsx` | alterados |
| `apps/web/src/areas/professor/atividades/Aprovar.tsx`, `apps/web/src/areas/professor/atividades/Aprovar.test.tsx`, `apps/web/src/areas/professor/atividades/aprovar.ts` | alterados |
| `e2e/professor-painel-no-papel.spec.ts` | alterado |
| `docs/interface.md` | alterado |

## Testes que provam a regra

| Cenário | Tipo | O que prova | O que distingue | Caso |
|---|---|---|---|---|
| a confirmação diz quantos ficam sem folha | e2e | o n de `contagens` | n ≠ 0 e ≠ total | |
| duplo clique em confirmar | e2e | um POST | — | |
| "Encerrar e corrigir" | e2e | 44 px | — | |
| lote: "lida" | unidade (tela) | — | — | |
| lote: "conferida nas questões 3 e 7" | unidade (tela) | na numeração original | — | |
| lote: "lançada à mão" | unidade (tela) | — | — | |
| lote: "<n> anuladas" por questão | unidade (tela) | — | — | |
| a prova online não mostra origem | unidade (tela) | a coluna só no papel | um lote online | |
| vocabulário no lote | e2e | `VOCABULARIO_DE_NOTA` | — | |
| cabe a 1366 × 768: o painel e o lote | e2e | `soOPainelDaAbaRola`; no lote, o de `e2e/professor-aprovar.spec.ts` | 45 alunos | |
| 360 px sem rolagem horizontal | e2e (`celular`) | idem | — | |
| `seriousViolations`; foco visível | e2e | — | — | |
| recomeço: lista recarregada com a confirmação aberta | e2e | o n é o atual | — | |
| recomeço: falha do encerrar com o diálogo aberto | e2e | o erro sai ao reabrir | — | |
| recomeço: segunda pessoa e a mesma entrada | e2e | o lote de outra prova não aparece | — | |

## Como testar

- Confirmação: `apps/web/src/areas/professor/atividades/EncerramentoDaAtividade.test.tsx › a confirmação diz a atividade, a
  turma, quantos já enviaram…`
- Lote: `Aprovar.test.tsx › carregando, com o título…`; e2e `e2e/professor-prova.spec.ts › o lote da prova traz "1" na coluna
  "Saiu da aba"…` (uma coluna nova no lote)
- `node tools/ci/e2e.ts --manter-ambiente e2e/professor-painel-no-papel.spec.ts`
- Telas: `professora`, o painel no papel, "Encerrar e corrigir"; depois, `/professor/aprovar/:atividadeAplicadaId`

## Autoconferência

As perguntas do modelo (`.claude/skills/criar-tasks/task-template.md`). Na 2: "lida" e "anuladas" procurados em `e2e/` antes.

## Fora do escopo desta tarefa

A tela do aluno (18.0).

## Divergências resolvidas nesta tarefa

| Divergência | Motivo | Onde está na spec |
|---|---|---|

## Mutações

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
