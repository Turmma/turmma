# Tarefa 11.0 — Na tela, o professor vê as contestações abertas e as aceita ou recusa

**Funcionalidade:** correcao-e-atencao · **Depende de:** 8.0, 10.0, 12.0
**Subagentes obrigatórios:** `frontend-reviewer`, `privacy-guardian`, `conformidade-reviewer`
**Porte:** pequeno

## Objetivo

Em `Aprovar`, cada questão mostra as contestações abertas, com "Aceitar" (abre o diálogo da 10.0 com a alternativa do aluno)
e "Recusar" (com o aluno, a questão e a justificativa); a lista da turma diz "N contestações abertas". O e2e prova o fluxo
do aluno ao professor e de volta.

## Contexto necessário

- `techspec.md` §8 ("Por questão, as abertas…", "Atividades da turma")
- `cenarios.md` §4 ("Estados", o vazio das contestações; a tabela de erros: `CONTESTACAO_JA_DECIDIDA`; "Textos": "Recusar",
  "Atividades da turma"), §4b (a segunda linha)
- `prd.md` RF4, §8 (a justificativa é sobre a questão)
- 10.0: `CorrigirGabarito.tsx`; 8.0: `GET …/contestacoes`, `recusar`, as abertas no `GET …/correcao`
- 12.0: o "Contestar" do aluno, que o e2e usa
- `cenarios.md` §4b, "Cabe na janela, em `Aprovar`" (triagem da 10.0, 02/12): a página de `Aprovar` já rolava a 1366 × 768;
  aqui se mede o diálogo de recusar, e o `paginaNaoRola` vale só para a tela do aluno

## Subtarefas

- [ ] 11.1 — Por questão, as abertas (nome, alternativa marcada), com "Aceitar" e "Recusar"
- [ ] 11.2 — O diálogo de recusa: aluno e questão no alto; justificativa de 8 a 500 com "Escreva sobre a questão, não sobre
  o aluno. O aluno lê o que você escrever."; a prévia "O aluno vai ler:"
- [ ] 11.3 — "N contestações abertas" em Atividades da turma; o vazio que diz o que aparece ali
- [ ] 11.4 — e2e `aluno-contestacao`; testes de componente

## Arquivos previstos

| Arquivo | Novo ou alterado |
|---|---|
| `apps/web/src/areas/professor/atividades/Aprovar.tsx`, `apps/web/src/areas/professor/atividades/Aprovar.test.tsx` | alterado |
| `apps/web/src/areas/professor/atividades/ContestacoesDaQuestao.tsx`, `apps/web/src/areas/professor/atividades/ContestacoesDaQuestao.test.tsx` | novo |
| `apps/web/src/areas/professor/atividades/api/contestacoes.ts` | novo |
| `apps/web/src/areas/professor/atividades/AtividadesDaTurma.tsx`, `apps/web/src/areas/professor/atividades/AtividadesDaTurma.test.tsx` | alterado |
| `e2e/aluno-contestacao.spec.ts` | novo |

## Testes que provam a regra

| Cenário | Tipo | O que prova | O que distingue | Caso |
|---|---|---|---|---|
| as abertas da questão | unidade (componente) | nome e alternativa; nenhuma aceita nem recusada | uma de cada estado na mesma questão | |
| "Aceitar" | unidade (componente) | abre o diálogo da 10.0 com a alternativa do aluno | duas abertas de alternativas diferentes | |
| a recusa | unidade (componente) | aluno e questão no alto; a prévia é o texto digitado | — | |
| justificativa fora do limite | unidade (componente) | 7 e 501 não enviam; 8 e 500 enviam | — | |
| `CONTESTACAO_JA_DECIDIDA` | unidade (componente) | a frase e a lista relida | — | |
| a contagem na lista | unidade (componente) | "N contestações abertas" só com N > 0 | — | |
| estados da tela | e2e | carregando, erro, vazio, com dado; o foco volta a quem abriu a recusa | — | |
| recomeço da tela | e2e | a lista recarregada com o diálogo aberto | — | |
| o fluxo | e2e | o aluno contesta, a professora recusa com justificativa, o aluno lê | nos perfis `chromebook` e `celular`, com axe | |
| a tela do aluno (da 12.0) | e2e | carregando, erro, com dado; o foco depois de enviar; a 360 px sem rolar de lado | — | |
| cabe na janela, uma ação cheia, vocabulário | e2e | em `Aprovar`, o diálogo de recusar dentro da janela a 1366 × 768, `larguraExcedenteDoDialogo` e `horizontalOverflow` zero (a página já rolava: `cenarios.md` §4b); na tela do aluno, `paginaNaoRola`; `VOCABULARIO_DE_NOTA` | — | |

## Como testar

- `e2e/professor-aprovar.spec.ts › rejeitar a correção exige justificativa…` (o diálogo com justificativa)
- `e2e/aluno-atividade.spec.ts › enviar pede confirmação…` (até o resultado aprovado) e `› a 360 px: sem rolagem lateral…`
- Peças: `paginaNaoRola`, `VOCABULARIO_DE_NOTA`
- `node tools/ci/e2e.ts --manter-ambiente e2e/aluno-contestacao.spec.ts`
- Telas: `professora`, `/aprovar/:atividadeAplicadaId`, a questão com contestação; Atividades da turma

## Autoconferência

As treze perguntas do modelo (`.claude/skills/criar-tasks/task-template.md`), respondidas por escrito no plano antes de codar.

## Fora do escopo desta tarefa

O "Contestar" do aluno (12.0).

## Divergências resolvidas nesta tarefa

| Divergência | Motivo | Onde está na spec (`techspec.md` §, id do `cenarios.md`, documento da seção 11) |
|---|---|---|

## Mutações

Preenchida por quem implementa.

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
