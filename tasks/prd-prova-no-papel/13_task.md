# Tarefa 13.0 — Lançar à mão e desfazer, por aluno, no painel

**Funcionalidade:** prova-no-papel · **Depende de:** 6.0, 12.0
**Subagentes obrigatórios:** `privacy-guardian`, `conformidade-reviewer`, `frontend-reviewer`
**Porte:** pequeno

## Objetivo

Do painel, o professor lança as letras de um aluno numa folha de baixo, na numeração do caderno dele, e desfaz a leitura
com confirmação; por cima de leitura, a tela pergunta antes de trocar.

## Contexto necessário

- `techspec.md` §9 "Painel no papel" (lançar à mão, desfazer)
- `prd.md` RF12; caso de borda "Colegas trocaram de folha"
- `cenarios.md` §5 "Por aluno", "Lançar à mão"; §6
- `docs/interface.md` 1.8 (12.0): conferir contra a tela; diferença vira divergência
- `apps/web/src/areas/professor/prova-no-papel/PainelNoPapel.tsx` (12.0)

## Subtarefas

- [ ] 13.1 — `LancarAMao` na folha de baixo: uma linha por posição, A a D, "Em branco", "Anulada (conta como erro)"; o
  `409` vira "<nome> já tem respostas (lida). Trocar pelas suas?" e confirmar manda `substituir`
- [ ] 13.2 — "Desfazer leitura" com a confirmação do §5
- [ ] 13.3 — Testes

## Arquivos previstos

| Arquivo | Novo ou alterado |
|---|---|
| `apps/web/src/areas/professor/prova-no-papel/LancarAMao.tsx`, `apps/web/src/areas/professor/prova-no-papel/LancarAMao.test.tsx` | novos |
| `apps/web/src/areas/professor/prova-no-papel/PainelNoPapel.tsx`, `apps/web/src/areas/professor/prova-no-papel/api.ts` | alterados |
| `e2e/professor-lancar-a-mao.spec.ts` | novo |

## Testes que provam a regra

| Cenário | Tipo | O que prova | O que distingue | Caso |
|---|---|---|---|---|
| carregando, erro, com dado | unidade (tela) | um caso cada | — | |
| uma linha por posição do caderno | unidade (tela) | o PUT leva a `posicao` do caderno | versão ≠ ordem original | |
| por cima de leitura | e2e | o `409` vira a pergunta; confirmar manda `substituir` | — | |
| "Desfazer leitura" confirma | e2e | o DELETE só depois | — | |
| erro de salvar; erro de desfazer | unidade (tela) | "Não foi possível salvar…", um caso cada | — | |
| foco preso e devolvido ao fechar | e2e | ao "Lançar à mão" do aluno certo | — | |
| 360 px: rola dentro da folha de baixo | e2e (`celular`) | a página não rola | 20 questões | |
| 360 px sem rolagem horizontal | e2e (`celular`) | `paginaNaoRola` | — | |
| cabe a 1366 × 768 | e2e | `soOPainelDaAbaRola`, com a folha aberta | 45 alunos | |
| alvos de 24 px; `seriousViolations`; foco visível | e2e | — | — | |
| recomeço: falha, e abrir para outro aluno | e2e | as marcas e o erro do anterior saem | — | |
| recomeço: reabrir o mesmo aluno | e2e | mostra o gravado | — | |
| recomeço: o salvar atrasado | e2e | a folha fechada não reabre com ele | `page.route` | |
| recomeço: segunda pessoa | e2e | o cache da anterior não aparece | — | |

## Como testar

- Folha de baixo: `apps/web/src/areas/professor/turmas/PainelDaContestacao.tsx`, com `e2e/professor-turmas.spec.ts › a
  contestação abre num painel: ao lado no computador, folha de baixo a 360 px…`
- Recomeço: `apps/web/src/areas/professor/atividades/Estender.test.tsx › abrir o diálogo de novo começa outro pedido…`
- `node tools/ci/e2e.ts --manter-ambiente e2e/professor-lancar-a-mao.spec.ts`
- Telas: `professora`, a turma aberta, `text=Atividades`, a prova no papel, "Lançar à mão" num aluno lido; e "Desfazer leitura"

## Autoconferência

As perguntas do modelo (`.claude/skills/criar-tasks/task-template.md`). Na 5: o "nenhum DELETE antes de confirmar" se lê com a
rede contada.

## Fora do escopo desta tarefa

"Encerrar e corrigir" (17.0).

## Divergências resolvidas nesta tarefa

| Divergência | Motivo | Onde está na spec |
|---|---|---|

## Mutações

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
