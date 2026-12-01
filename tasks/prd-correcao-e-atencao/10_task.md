# Tarefa 10.0 — Na tela, o professor corrige o gabarito e revisa o lote recorrigido

**Funcionalidade:** correcao-e-atencao · **Depende de:** 6.0
**Subagentes obrigatórios:** `frontend-reviewer`, `conformidade-reviewer`
**Porte:** grande

## Objetivo

Em `Aprovar`, cada questão oferece "Corrigir o gabarito", com o diálogo de ação oficial; o lote recorrigido mostra no alto o
que mudou, com a lista de quem mudou recolhida; Atividades da turma oferece "Corrigir de novo" quando o gabarito está
desatualizado.

## Contexto necessário

- `techspec.md` §8 ("Aprovar", "Atividades da turma")
- `cenarios.md` §4 ("Estados", a tabela de erros: `GABARITO_JA_E_ESTE`, `CONFLITO`, prazo ou conexão; "Textos": "Corrigir
  o gabarito", "Recorrigido, no alto", "Atividades da turma"), §4b (a primeira linha)
- `prd.md` RF2, §7 ("A atividade foi aplicada em outra turma…", "O professor rejeita…")
- `apps/web/src/areas/professor/atividades/Aprovar.tsx`, `aprovar.ts`, `AtividadesDaTurma.tsx` (`para_revisar` já diz
  "Correção para revisar"), `corrigir-de-novo.ts`
- `docs/interface.md` 1.4 e 1.9; `docs/roteiro-da-demonstracao.md` (confira com `grep` se passa pela aprovação)
- Recomendações da revisão da spec: a lista de quem mudou é a do lote, virtualizada acima de ~60 linhas; um caso do e2e
  `chromebook` com ela aberta

## Subtarefas

- [ ] 10.1 — "Corrigir o gabarito" na linha da questão; o diálogo lê `GET …/gabarito` e mostra a questão, o de agora e o
  novo, as turmas, as contestações que serão aceitas e as que ficam abertas (das outras turmas, só contagem); "Corrigindo…"
  desligado, sem fechar por Esc; o resultado por turma em texto
- [ ] 10.2 — O recorrigido no alto: "Gabarito corrigido: questão 2, de B para C (Ana, 01/12, 10h40)", "N alunos mudaram"
  em `details`, "O resultado anterior vale até você aprovar."
- [ ] 10.3 — Atividades da turma: "Corrigir de novo" pelo `gabaritoDesatualizado` (o rótulo "Substituída" é da 1.0)
- [ ] 10.4 — Estados (carregando, erro com "Tentar de novo"), a tabela de erros; em `docs/interface.md` 1.4 e 1.9, a
  correção do gabarito e o recorrigido (o destaque é da 3.0)
- [ ] 10.5 — e2e `professor-gabarito`; testes de componente

## Arquivos previstos

| Arquivo | Novo ou alterado |
|---|---|
| `apps/web/src/areas/professor/atividades/Aprovar.tsx`, `apps/web/src/areas/professor/atividades/aprovar.ts` | alterado |
| `apps/web/src/areas/professor/atividades/CorrigirGabarito.tsx`, `apps/web/src/areas/professor/atividades/CorrigirGabarito.test.tsx` | novo |
| `apps/web/src/areas/professor/atividades/api/gabarito.ts` | novo |
| `apps/web/src/areas/professor/atividades/AtividadesDaTurma.tsx`, `apps/web/src/areas/professor/atividades/AtividadesDaTurma.test.tsx` | alterado |
| `apps/web/src/areas/professor/atividades/Aprovar.test.tsx` | alterado |
| `e2e/professor-gabarito.spec.ts` | novo |
| `docs/interface.md` | alterado |

## Testes que provam a regra

| Cenário | Tipo | O que prova | O que distingue | Caso |
|---|---|---|---|---|
| o diálogo | unidade (componente) | a questão, o de agora e o novo, as turmas, as aceitas e as que ficam abertas | uma aberta de outra alternativa | |
| ocupado | unidade (componente) | "Corrigindo…" desligado; Esc não fecha | a resposta segurada | |
| o resultado por turma | unidade (componente) | `recorrigida`, aberta, `sem_lote`, `esperando_a_funcao`, cada um com o texto | — | |
| os erros | unidade (componente) | cada código com a frase e a ação da tabela | — | |
| o recorrigido | unidade (componente) | o texto no alto; a lista recolhida | com e sem `substitui` | |
| "Corrigir de novo" | unidade (componente) | só com `gabaritoDesatualizado` | o lote aprovado sem desatualização não oferece | |
| estados da tela | e2e | carregando, erro, com dado; o foco volta a quem abriu | — | |
| recomeço da tela | e2e | a lista recarregada com o diálogo aberto; a resposta atrasada da correção anterior | `page.route` segurando a resposta | |
| o fluxo inteiro | e2e | aprova, corrige, vê o que mudou, reaprova | nos perfis `chromebook` e `celular`, com axe; a lista aberta no `chromebook` | |
| cabe em 1366 × 768, uma ação cheia, vocabulário | e2e | `paginaNaoRola`, `VOCABULARIO_DE_NOTA` | — | |

## Como testar

- `e2e/professor-aprovar.spec.ts › o botão de aprovar fica desligado até o último destaque ser aberto…` e
  `› rejeitar a correção exige justificativa…`
- Peças: `paginaNaoRola` (`e2e/support/coordenacao.ts`), `VOCABULARIO_DE_NOTA` (`e2e/support/professor/scenario.ts`)
- `node tools/ci/e2e.ts --manter-ambiente e2e/professor-gabarito.spec.ts`
- Telas: `professora`, `/aprovar/:atividadeAplicadaId` (`PROFESSOR_ROUTES.aprovar`), pelo "Revisar a correção" de
  Atividades da turma; o diálogo pelo "Corrigir o gabarito" de uma questão

## Autoconferência

As treze perguntas do modelo (`.claude/skills/criar-tasks/task-template.md`), respondidas por escrito no plano antes de codar.

## Fora do escopo desta tarefa

As contestações na tela do professor (11.0).

## Divergências resolvidas nesta tarefa

| Divergência | Motivo | Onde está na spec (`techspec.md` §, id do `cenarios.md`, documento da seção 11) |
|---|---|---|

## Mutações

Preenchida por quem implementa.

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
