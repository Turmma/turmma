# Tarefa 12.0 — Painel no papel: contagens, lista, imprimir e reimprimir

**Funcionalidade:** prova-no-papel · **Depende de:** 4.0
**Subagentes obrigatórios:** `privacy-guardian`, `frontend-reviewer`
**Porte:** pequeno

## Objetivo

Na turma aberta, a prova no papel tem o painel ao lado de "Na turma": "<n> lidas · <n> faltam", a lista por aluno, "Imprimir
cadernos" e, por aluno, imprimir (sem folha) ou reimprimir com confirmação.

## Contexto necessário

- `techspec.md` §9 "Painel no papel"
- `prd.md` RF2, RF4, RF14
- `cenarios.md` §5 "Painel", "PDF", "Por aluno"; §6
- `docs/interface.md` 1.7 (a turma aberta: a página não rola, rola o painel da aba)
- `apps/web/src/areas/professor/atividades/AtividadesDaTurma.tsx` (onde entra o `Acompanhamento`, linha 336) e
  `Acompanhamento.tsx`, o molde de estados

## Subtarefas

- [ ] 12.1 — `PainelNoPapel` ao lado de "Na turma": estados e textos do §5; o estado de cada aluno em texto
- [ ] 12.2 — "Imprimir cadernos" e imprimir ou reimprimir por aluno, com os estados do PDF e os `429` pelo motivo
- [ ] 12.3 — O endereço da leitura em `paths.ts` e o botão "Ler folhas" que leva a ele (a tela é da 15.0)
- [ ] 12.4 — `docs/interface.md` 1.8 (nova), "Prova no papel": o painel, o lançamento à mão, a leitura, a conferência e as
  duas leituras, pelo `cenarios.md` §5 e §6
- [ ] 12.5 — Testes

## Arquivos previstos

| Arquivo | Novo ou alterado |
|---|---|
| `apps/web/src/areas/professor/prova-no-papel/PainelNoPapel.tsx`, `apps/web/src/areas/professor/prova-no-papel/PainelNoPapel.test.tsx` | novos |
| `apps/web/src/areas/professor/prova-no-papel/api.ts` | novo |
| `apps/web/src/areas/professor/atividades/AtividadesDaTurma.tsx` | alterado |
| `apps/web/src/paths.ts` | alterado |
| `e2e/professor-painel-no-papel.spec.ts` | novo |
| `docs/interface.md` | alterado |

## Testes que provam a regra

| Cenário | Tipo | O que prova | O que distingue | Caso |
|---|---|---|---|---|
| carregando | unidade (tela) | — | — | |
| vazio "Imprima os cadernos…" | unidade (tela) | só com a leitura terminada e sem erro | — | |
| erro "Não foi possível carregar as folhas…" | unidade (tela) | o vazio não aparece junto | — | |
| "<n> lidas · <n> faltam" | unidade (tela) | os números de `contagens` | lidas ≠ faltam | |
| sem folha, falta, lida, à mão, em texto | unidade (tela) | nunca só cor | os quatro na lista | |
| "Imprimir caderno" só para `sem_folha` | unidade (tela) | — | — | |
| turma sem alunos | unidade (tela) | "Esta turma ainda não tem alunos." | — | |
| PDF gerando | unidade (tela) | — | — | |
| `429` do usuário | unidade (tela) | "Seu PDF ainda está sendo gerado…" | — | |
| `429` da escola, e da instância | unidade (tela) | "Muitos PDFs sendo gerados agora…", um caso cada | — | |
| erro do PDF | unidade (tela) | "Não foi possível gerar o PDF…" | — | |
| "Reimprimir" confirma "A folha atual de <nome> deixa de valer." | e2e | o POST só depois | duas "Ana Souza": o nome do aluno clicado | |
| erro de reimprimir | unidade (tela) | "Não foi possível salvar…" | — | |
| depois da reimpressão, o código novo | e2e | a lista relê | — | |
| cabe a 1366 × 768 | e2e | `soOPainelDaAbaRola` | turma de 45 alunos | |
| 360 px sem rolagem horizontal | e2e (`celular`) | idem | — | |
| 44 px em "Imprimir cadernos"; 24 px no resto | e2e | medido, não pela classe | — | |
| foco visível; `seriousViolations`; vocabulário | e2e | — | — | |
| recomeço: segunda pessoa na mesma aba | e2e | a lista da anterior não aparece | a `queryKey` com a aplicação e a sessão | |
| recomeço: resposta atrasada | e2e | o `GET folhas` de outra prova, segurado, não troca a lista | `page.route` | |
| recomeço: lista recarregada com "Reimprimir" aberto | e2e | a confirmação não troca de aluno; o erro sai ao reabrir | — | |
| recomeço: a mesma entrada | e2e | voltar ao painel relê as contagens | — | |

## Como testar

- Estados: `apps/web/src/areas/professor/atividades/Acompanhamento.test.tsx › com falha e sem leitura, a mensagem…`
- e2e: `e2e/professor-prova.spec.ts › acompanha cada aluno…`; `soOPainelDaAbaRola` e `VOCABULARIO_DE_NOTA` de
  `e2e/support/professor/scenario.ts`; `ALVO_DE_TOQUE_PRINCIPAL_PX` de `e2e/support/checks.ts`
- `node tools/ci/e2e.ts --manter-ambiente e2e/professor-painel-no-papel.spec.ts`
- Armadilha: `soOPainelDaAbaRola` só passa com o painel rolando por dentro; a cena tem 45 alunos
- Telas: `professora`, a turma aberta (`apps/web/src/paths.ts`), `text=Atividades`, a prova no papel aplicada

## Autoconferência

As perguntas do modelo (`.claude/skills/criar-tasks/task-template.md`). Na 5: a ausência do vazio se lê depois da resposta.

## Fora do escopo desta tarefa

Lançar à mão e desfazer (13.0); a tela de leitura (15.0); "Encerrar e corrigir" (17.0). A 1.8 escrita aqui é conferida pela
13.0, 15.0 e 16.0.

## Divergências resolvidas nesta tarefa

| Divergência | Motivo | Onde está na spec |
|---|---|---|

## Mutações

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
