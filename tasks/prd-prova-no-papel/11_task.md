# Tarefa 11.0 — Tela de aplicar: "No papel", o dia, o horário e as versões

**Funcionalidade:** prova-no-papel · **Depende de:** 2.0
**Subagentes obrigatórios:** `privacy-guardian`, `frontend-reviewer`
**Porte:** pequeno

## Objetivo

Ao aplicar uma atividade avaliativa, o professor escolhe "No computador" ou "No papel"; no papel, dia, horário, versões e
embaralhar, sem duração, e o erro de cada campo aparece ao lado dele.

## Contexto necessário

- `techspec.md` §9 "Aplicar"
- `prd.md` RF1
- `cenarios.md` §5 "Aplicar", §6
- `docs/interface.md`, a seção que descreve o aplicar (procure `AplicacaoDoArtefato` e "Aplicar")
- `apps/web/src/areas/professor/atividades/AplicacaoDoArtefato.tsx` e `prova-online.ts`

## Subtarefas

- [ ] 11.1 — "Onde a turma faz a prova"; no papel, "Versões" 1 a 4 e o embaralhar, sem duração nem tempo adicional; o texto
  "Cada aluno recebe uma versão. Nada no papel diz qual."
- [ ] 11.2 — `docs/interface.md`, a Parte A do aplicar
- [ ] 11.3 — O roteiro da demonstração conferido passo a passo contra `e2e/roteiro-da-demonstracao.spec.ts` (o aplicar abre
  em "No computador")
- [ ] 11.4 — Testes

## Arquivos previstos

| Arquivo | Novo ou alterado |
|---|---|
| `apps/web/src/areas/professor/atividades/AplicacaoDoArtefato.tsx`, `apps/web/src/areas/professor/atividades/AplicacaoDoArtefato.test.tsx` | alterados |
| `apps/web/src/areas/professor/atividades/prova-online.ts` | alterado |
| `e2e/professor-prova-no-papel.spec.ts` | novo |
| `docs/interface.md` | alterado |

## Testes que provam a regra

| Cenário | Tipo | O que prova | O que distingue | Caso |
|---|---|---|---|---|
| "No computador" e "No papel" | unidade (tela) | os textos do §5 | — | |
| no papel: dia, horário, versões, embaralhar; sem duração | unidade (tela) | os campos por modo | voltar a "No computador" devolve a duração | |
| o texto das versões | unidade (tela) | — | — | |
| erro de campo ao lado do campo | unidade (tela) | o `400` da 2.0 no campo | dois campos com erro | |
| aplicar no papel | e2e | o POST leva `modo` e `versoes` | o corpo conferido | |
| cabe a 1366 × 768 sem a página rolar | e2e | `paginaNaoRola` | no modo papel, com a leitura terminada | |
| 360 px sem rolagem horizontal | e2e (`celular`) | `paginaNaoRola` | — | |
| alvos de 24 px; foco visível; `seriousViolations` vazio | e2e | — | — | |
| vocabulário | e2e | `VOCABULARIO_DE_NOTA` ausente | — | |
| recomeço: falha com o formulário aberto | e2e | o erro anterior sai ao corrigir e enviar | — | |
| recomeço: o mesmo aplicar de novo | e2e | volta a "No computador", sem as versões de antes | — | |
| recomeço: segunda pessoa e resposta atrasada | — | quem implementa diz por que não se aplicam (o formulário não guarda estado fora do componente) | — | |

## Como testar

- Unidade: `apps/web/src/areas/professor/atividades/AplicacaoDoArtefato.test.tsx › sem escrever nada, confirmar mostra o erro
  de cada campo…`
- e2e: `e2e/professor-aplicacao.spec.ts:112` (`paginaNaoRola`, de `e2e/support/coordenacao.ts`); `VOCABULARIO_DE_NOTA` de
  `e2e/support/professor/scenario.ts`
- `node tools/ci/e2e.ts --manter-ambiente e2e/professor-prova-no-papel.spec.ts`
- Telas: `professora`, a turma aberta (`apps/web/src/paths.ts`), aba Atividades, "Aplicar" num artefato objetivo, "No papel"

## Autoconferência

As perguntas do modelo (`.claude/skills/criar-tasks/task-template.md`). Na 2: "No computador" e "Versões" procurados em
`e2e/` antes.

## Fora do escopo desta tarefa

O painel no papel (12.0).

## Divergências resolvidas nesta tarefa

| Divergência | Motivo | Onde está na spec |
|---|---|---|

## Mutações

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
