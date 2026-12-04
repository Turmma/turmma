# Tarefa 9.0 — Alunos › "Precisam de atenção"

**Funcionalidade:** atencao-na-turma · **Depende de:** 3.0, 8.0
**Subagentes obrigatórios:** `frontend-reviewer`, `privacy-guardian`, `conformidade-reviewer`
**Porte:** grande

## Objetivo

Na aba Alunos da turma aberta, acima de "Por aluno", a professora vê quem precisa de atenção, em ordem de nome, com cada
motivo escrito e a frase da regra, sem cor de erro, média nem posição.

## Contexto necessário

- `techspec.md` §9 ("Alunos › Precisam de atenção", "Altura"), §4 (motivo), §7c (falha)
- `prd.md` RF1, RF5
- `cenarios.md` §4 (Atenção: carregando, vazio, erro, com dado), §4b
- `.claude/rules/50` (estados, texto, 44 px, D51), `20` (item 5), `70` (item 7)
- `apps/web/src/areas/professor/turmas/AlunosDaTurma.tsx` (a seção "Por aluno", linha ~147) e
  `alunos-da-turma.ts`
- `apps/web/src/areas/professor/atividades/api/atividades.ts:99-107`: a chave sob `DESEMPENHO_QUERY_KEY`, que a aprovação invalida
- `techspec.md` §13 ("Vitrine incoerente") e `tools/vitrine/escola.ts`

## Subtarefas

- [ ] 9.1 — `apps/web/src/areas/professor/turmas/api/atencao.ts`: `useAtencaoDaTurma(turmaId)` com o schema da 1.0
- [ ] 9.2 — A seção acima de "Por aluno", como a §9: a frase da regra; o nome em texto (o botão é da 10.0); os motivos
  em lista; com `truncada`, a linha do corte
- [ ] 9.3 — Estados de `cenarios.md` §4 (Atenção)
- [ ] 9.4 — A semente da vitrine: duas atividades aprovadas em EF07MA01, uma encerrada sem envio de um aluno e um
  transferido; nomes inventados (regra 20, item 17)
- [ ] 9.5 — `docs/interface.md` 1.7, a parte de Alunos
- [ ] 9.6 — Testes

## Arquivos previstos

| Arquivo | Novo ou alterado |
|---|---|
| `apps/web/src/areas/professor/turmas/api/atencao.ts` | novo |
| `apps/web/src/areas/professor/turmas/AlunosDaTurma.tsx` | alterado |
| `apps/web/src/areas/professor/turmas/AlunosDaTurma.test.tsx` | alterado |
| `apps/web/src/areas/professor/turmas/textos-da-atencao.ts` | novo |
| `apps/web/src/areas/professor/turmas/textos-da-atencao.test.ts` | novo |
| `e2e/professor-turma-alunos.spec.ts` | alterado |
| `tools/vitrine/escola.ts` | alterado |
| `docs/interface.md` | alterado |

## Testes que provam a regra

| Cenário | Tipo | O que prova | O que distingue | Caso |
|---|---|---|---|---|
| a frase de cada motivo | unidade | "Abaixo da metade em EF07MA01: 3 de 8, em 2 atividades"; "Não enviou: Prova de frações" | | |
| carregando | componente | "Carregando quem precisa de atenção…" | | |
| vazio, depois da leitura | componente | "Ninguém precisa de atenção agora" e a frase da regra | só com a leitura terminada e sem erro | |
| erro da atenção | componente | o texto do erro e "Tentar de novo"; "Por aluno" continua com dado | | |
| com dado | componente | a ordem da API mantida; motivos em lista; nenhuma classe da família `erro` | | |
| `truncada` | componente | a linha do corte | | |
| as rotas lidas | componente | o teste "a web lê… nenhuma outra rota" (`AlunosDaTurma.test.tsx:136`) passa a incluir `/atencao` | | |
| a aprovação do lote relê a atenção | componente | a chave fica sob `DESEMPENHO_QUERY_KEY` | invalidar e contar o pedido | |
| e2e contra a API real, semente sintética | e2e | o aluno com o motivo; o transferido fora | `chromebook` e `celular` | |
| 1366 × 768 sem a página rolar; 360 × 800 sem rolagem de lado | e2e | `soOPainelDaAbaRola`, `scrollWidth` | | |
| vocabulário proibido e sem ranking | e2e | `VOCABULARIO_DE_NOTA`, `PALAVRAS_DE_RANKING` | | |
| recomeço: resposta atrasada da turma anterior | e2e | não mostra a atenção da outra turma | `page.route` segurando `/atencao` | |
| recomeço: a segunda professora na mesma aba, sem reload | e2e | nada da atenção da primeira | `professor-sino.spec.ts:251` | |
| recomeço: falha e "Tentar de novo" | componente | relê, o erro sai e a lista aparece | | |
| recomeço: a mesma entrada de novo | — | não se aplica: sem link, token nem formulário; o endereço da turma relê | | |
| acessibilidade | e2e | `seriousViolations` vazio | | |

## Como testar

- Componente: `AlunosDaTurma.test.tsx` (`rede.responderPor`, ~53, ~136; o carregando, ~245).
- E2E: `e2e/professor-turma-alunos.spec.ts` › "resposta atrasada…" (linha ~187) e "1366 × 768…" (linha ~218). Para a semente
  real: `e2e/support/atividade-db.ts` (`criarAtividadeNoBanco`, `encerrarNoBanco`) e `e2e/support/seed.ts`
  (`matricularAlunosNaTurmaNoBanco`).
- Comandos: `npx vitest run --project unidade apps/web/src/areas/professor/turmas/`;
  `node tools/ci/e2e.ts --manter-ambiente e2e/professor-turma-alunos.spec.ts`.
- Armadilha (F6d): a vitrine semeada tinha lote de 1 aluno; confira a foto com os dois motivos.
- Telas: `professora`, `/professor/turmas/:id?aba=alunos` (`apps/web/src/paths.ts`, `turma`), `text=Alunos`; com dado e
  vazia.

## Autoconferência

As 13 perguntas do modelo (`.claude/skills/criar-tasks/task-template.md`), respondidas no plano antes de codar.

## Fora do escopo desta tarefa

O nome como botão e a ficha (10.0).

## Divergências resolvidas nesta tarefa

## Mutações

## Recomendações sem aplicar
