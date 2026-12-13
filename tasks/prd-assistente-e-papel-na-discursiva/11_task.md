# Tarefa 11.0 — Telas Aplicar e Prova no papel: imprimir as discursivas, marcar presente e a contagem

**Funcionalidade:** assistente-e-papel-na-discursiva · **Depende de:** 6.0, 10.0
**Subagentes obrigatórios:** `frontend-reviewer`, `privacy-guardian`
**Porte:** grande

## Objetivo

O professor aplica no papel a atividade com discursiva, imprime a folha das discursivas ao lado dos cadernos, marca presença na prova só discursiva e vê, encerrada, "Discursivas: N de M lançadas" por aluno.

## Contexto necessário

- `techspec.md` §9 (Aplicar, Prova no papel)
- `prd.md` RF4, RF5, §7
- `cenarios.md` §6 (Aplicar, Prova no papel; os textos desmentidos: o porquê em `AplicacaoDoArtefato.tsx:182`, "Correção cega" no papel, "0 de 0"; os leitores: `ProvaNoPapel.tsx`, `EncerramentoDaAtividade.tsx`, `AtividadesDaTurma.tsx`)
- `.claude/rules/50` (tela), `docs/interface.md` (a seção "Discursiva e redação"); a 1366 × 768 sem a página rolar (`paginaNaoRola`, `e2e/support/coordenacao.ts`), 360 px sem rolagem lateral, alvos de 44 px, `VOCABULARIO_DE_NOTA` (`e2e/support/professor/scenario.ts`)
- Código: `apps/web/src/areas/professor/atividades/AplicacaoDoArtefato.tsx`; `apps/web/src/areas/professor/prova-no-papel/PainelNoPapel.tsx`, `painel-no-papel.ts`, `LancarAMao.tsx`, `impressao-no-papel.ts`, `api.ts`
- Da 5.0: a API deixou de responder `MODO_INVALIDO` no papel com discursiva. A mensagem do código em `packages/shared/src/errors/messages.ts` ("Atividade com questão discursiva ainda não pode ser aplicada no papel…") e o comentário em `AplicacaoDoArtefato.tsx:182` ficam para esta tarefa, que libera o papel na tela. No papel, `correcaoCega: true` é `ENTRADA_INVALIDA`: o pedido da tela não pode levá-lo (ausente ou `false`)
- Da 5.0: a vaga por usuário é uma só para os dois PDFs do papel. Se o "Imprimir" disparar `cadernos.pdf` e `discursivas.pdf` juntos, o segundo volta `429 PDF_OCUPADO` com o motivo `usuario`: a tela baixa um depois do outro, ou repete pelo `Retry-After`
- Da 5.0: a API não lança mais o `MODO_INVALIDO` (o comentário em `packages/shared/src/errors/error-code.ts` o diz). Se esta tarefa decidir que ele não tem uso, o código sai junto com a mensagem (`messages.ts`) e o status (`packages/core/src/error/domain.exception.ts`), para não sobrar código de erro morto
- Da 6.0: o aluno marcado presente sai na lista das folhas com `situacao` `manual`, e o painel de hoje diz "(lançada à mão)" (`painel-no-papel.ts`); na prova sem objetiva a tela precisa dizer que ele está presente. Marcar é o `PUT …/respostas` com `marcas: []`, e desfazer é o `DELETE` de sempre

## Subtarefas

- [ ] 11.1 — Aplicar: o papel liberado com discursiva, sem "Correção cega" (com o porquê), "Imprimir a rubrica na folha das discursivas"
- [ ] 11.2 — Prova no papel: "Imprimir as discursivas"; sem objetiva, "Marcar presente" e "Desfazer"; encerrada, a contagem por aluno
- [ ] 11.3 — Os leitores da estrutura estendida, sem "0 de 0"; `docs/interface.md`
- [ ] 11.4 — Testes

## Arquivos previstos

| Arquivo | Novo ou alterado |
|---|---|
| `apps/web/src/areas/professor/atividades/AplicacaoDoArtefato.tsx` | alterado |
| `apps/web/src/areas/professor/atividades/AplicacaoDoArtefato.test.tsx` | alterado |
| `apps/web/src/areas/professor/atividades/EncerramentoDaAtividade.tsx` | alterado |
| `apps/web/src/areas/professor/atividades/AtividadesDaTurma.tsx` | alterado |
| `apps/web/src/areas/professor/prova-no-papel/` | alterado |
| `e2e/professor-prova-no-papel.spec.ts` | alterado |
| `e2e/professor-painel-no-papel.spec.ts` | alterado |
| `docs/interface.md` | alterado |

## Testes que provam a regra

| Cenário | Tipo | O que prova | O que distingue | Caso |
|---|---|---|---|---|
| §6 Aplicar | unidade de tela | papel liberado; sem "Correção cega", com o porquê; "Imprimir a rubrica…" |  | |
| §6 Prova no papel | unidade de tela e e2e | "Imprimir as discursivas"; sem objetiva, "Marcar presente" e "Desfazer"; "N de M lançadas" |  | |
| os leitores | unidade | `ProvaNoPapel.tsx`, `EncerramentoDaAtividade.tsx`, `AtividadesDaTurma.tsx`: nunca "0 de 0" |  | |
| os textos desmentidos | unidade | `AplicacaoDoArtefato.tsx:182` e "Correção cega": `grep` vazio |  | |
| erros | unidade de tela | `PDF_OCUPADO`; o `404` do "Marcar presente" depois de encerrar |  | |
| estados | unidade de tela | a contagem só com a leitura terminada |  | |
| recomeço | e2e | "Marcar" com o pedido no ar (`rede.segurar()`); a contagem da aplicação anterior atrasada; falha no item; lista recarregada |  | |
| clique duplo em "Marcar presente" | unidade de tela | um `PUT` |  | |
| 1366 × 768, 360 px, 44 px, `VOCABULARIO_DE_NOTA` | e2e | `paginaNaoRola` com 45 alunos |  | |

## Como testar

- E2E: `e2e/professor-prova-no-papel.spec.ts › "No papel": o pedido leva o modo e as versões…` (52), `› no papel, o diálogo cabe a 1366 × 768…` (72), `› recomeço: aplicar de novo abre em "No computador"…` (133).
- Unidade: `apps/web/src/areas/professor/prova-no-papel/PainelNoPapel.test.tsx`, `LancarAMao.test.tsx`.
- Comando: `npx vitest run apps/web/src/areas/professor/prova-no-papel/ apps/web/src/areas/professor/atividades/` e `node tools/ci/e2e.ts --manter-ambiente e2e/professor-prova-no-papel.spec.ts`.
- Armadilha: na resposta atrasada, `e2e/aluno-atividade.spec.ts › o aluno seguinte vê as tarefas dele, e a resposta atrasada do anterior não aparece`.
- **Telas** (`professora`): o diálogo Aplicar em "No papel" com discursiva; o painel da prova no papel aberta, só discursiva e encerrada. Mockup: nenhum.

## Autoconferência

As 13 perguntas do `task-template.md`, respondidas no plano.

## Fora do escopo desta tarefa

A tela de lançar (12.0).

## Divergências resolvidas nesta tarefa

Por quem implementa.

## Mutações

Por quem implementa.

## Recomendações sem aplicar

Por quem implementa.
