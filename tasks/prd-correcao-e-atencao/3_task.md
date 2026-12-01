# Tarefa 3.0 — Os destaques do lote seguem a D88, e o relatório por questão diz "Quase todos acertaram"

**Funcionalidade:** correcao-e-atencao · **Depende de:** 1.0
**Subagentes obrigatórios:** `conformidade-reviewer`, `pedagogia-reviewer`, `frontend-reviewer`
**Porte:** pequeno

## Objetivo

O destaque deixa de comparar o aluno com os colegas: sai "errou o que a turma acertou" do `padrao_de_erro`, e a questão
que 90% dos corrigidos acertou (com pelo menos 5) ganha `quaseTodosAcertaram` no relatório por questão, sem marcar aluno.

## Contexto necessário

- `techspec.md` §4 (`porQuestao[].quaseTodosAcertaram` no `GET …/correcao` e no `apresentado`)
- `prd.md` RF1, §10.3; D88 em `docs/decisoes.md`
- `packages/core/src/atividade/correcao-de-objetiva.ts` (`errouOndeATurmaAcertou`, `FRACAO_DA_TURMA_QUE_ACERTOU`,
  `MINIMO_DE_COLEGAS_PARA_COMPARAR`)
- `apps/api/src/atividade/correcao/lote.ts` (o relatório por questão) e `correcao.service.ts` (o `apresentado`)
- `cenarios.md` §4 "Textos", primeira linha, e "Textos desmentidos": `aprovar.ts:54` e `:63-90`,
  `packages/shared/src/atividade/correcao.ts:19`, `docs/interface.md` 1.4 e 1.9, `gallery/sections/surfaces.tsx:32`

## Subtarefas

- [ ] 3.1 — Sai `errouOndeATurmaAcertou` do destaque; as constantes passam a servir ao `quaseTodosAcertaram`
- [ ] 3.2 — `quaseTodosAcertaram` no relatório por questão e no `apresentado`, pela mesma função
- [ ] 3.3 — "Quase todos acertaram", em texto, na linha da questão em `Aprovar`; nenhuma linha de aluno marcada
- [ ] 3.4 — Os textos que falam da turma acertando, trocados (`grep -rn "turma acertou\|a turma acert" apps/web/src packages/shared/src docs/`),
  e, em `docs/interface.md` 1.4 e 1.9, o destaque que comparava com a turma (a 10.0 acrescenta lá o gabarito)
- [ ] 3.5 — Testes

## Arquivos previstos

| Arquivo | Novo ou alterado |
|---|---|
| `packages/core/src/atividade/correcao-de-objetiva.ts`, `packages/core/src/atividade/correcao-de-objetiva.test.ts` | alterado |
| `apps/api/src/atividade/correcao/lote.ts`, `apps/api/src/atividade/correcao/lote.test.ts` | alterado |
| `apps/api/src/atividade/correcao/correcao.service.ts`, `apps/api/src/atividade/correcao/correcao.int.test.ts` | alterado |
| `packages/shared/src/atividade/correcao.ts` | alterado (o texto da linha 19) |
| `apps/web/src/areas/professor/atividades/Aprovar.tsx`, `apps/web/src/areas/professor/atividades/aprovar.ts`, `apps/web/src/areas/professor/atividades/Aprovar.test.tsx` | alterado |
| `apps/web/src/gallery/sections/surfaces.tsx`, `docs/interface.md` | alterado |

## Testes que provam a regra

`cenarios.md` §1 RF1 (as quatro linhas).

| Cenário | Tipo | O que prova | O que distingue | Caso |
|---|---|---|---|---|
| erra só o que 9 de 10 acertaram | unidade | nenhum destaque | respostas variadas, para o `padrao_de_erro` não disparar | |
| mesma alternativa em 4 com erro; em branco | unidade | `padrao_de_erro`; `em_branco` | 3 iguais não basta | |
| 40 pontos abaixo do histórico, 5 questões | unidade | `fora_do_historico`; 39 não | os dois lados da fronteira | |
| `quaseTodosAcertaram` | unidade | 9 de 10 sim; 8 de 10 não; 4 de 4 não | o mínimo de 5 corrigidos | |
| o `apresentado` igual ao `GET` | integração | o gravado traz o mesmo `quaseTodosAcertaram` | uma questão com e outra sem | |
| a tela | unidade (componente) | o texto na linha da questão; nenhuma linha de aluno com marca | a questão com `quaseTodosAcertaram` e um aluno que errou só ela | |
| cabe em 1366 × 768, vocabulário proibido | e2e | `paginaNaoRola`, `VOCABULARIO_DE_NOTA` | — | |

## Como testar

- Destaques: `packages/core/src/atividade/correcao-de-objetiva.test.ts` (os casos de `padrao_de_erro`)
- `apresentado`: `correcao.int.test.ts › aprovar o lote › grava a validação e a aprovação juntas…`
- Tela: `Aprovar.test.tsx`; e2e `e2e/professor-aprovar.spec.ts`
- `npx vitest run packages/core/src/atividade/correcao-de-objetiva.test.ts`
- Telas: `professora`, `/aprovar/:atividadeAplicadaId` (`PROFESSOR_ROUTES.aprovar`), pelo "Revisar a correção" de
  Atividades da turma

## Autoconferência

As treze perguntas do modelo (`.claude/skills/criar-tasks/task-template.md`), respondidas por escrito no plano antes de codar.

## Fora do escopo desta tarefa

A recorreção (4.0); "Corrigir o gabarito" na tela (10.0).

## Divergências resolvidas nesta tarefa

| Divergência | Motivo | Onde está na spec (`techspec.md` §, id do `cenarios.md`, documento da seção 11) |
|---|---|---|

## Mutações

Preenchida por quem implementa.

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
