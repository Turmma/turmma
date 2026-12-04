# Tarefa 11.0 — Hoje › "Acerto por habilidade" lê `/evolucao`

**Funcionalidade:** atencao-na-turma · **Depende de:** 7.0, 10.0
**Subagentes obrigatórios:** `frontend-reviewer`, `privacy-guardian`
**Porte:** grande

## Objetivo

A aba Hoje deixa de pedir `/desempenho` (que traz nome) e mostra o acerto por habilidade e, recolhido, "Atividade a
atividade", pela `/evolucao`, com o piso de 3 em todo número.

## Contexto necessário

- `techspec.md` §9 (Hoje, piso, texto desmentido), §4
- `prd.md` RF3, RF4
- `cenarios.md` §1 (RF3) e §4 (Hoje)
- `.claude/rules/50`, `20` (item 5)
- `apps/web/src/areas/professor/turmas/TurmaHoje.tsx` (a seção "Acerto por habilidade" e `detalheDaHabilidade`, linha ~309)
- `apps/web/src/areas/professor/atividades/api/atividades.ts:103-107` (a leitura de `/desempenho` que Hoje usa hoje)
- `docs/roteiro-da-demonstracao.md:248` (passo 4) e `e2e/roteiro-da-demonstracao.spec.ts`

## Subtarefas

- [ ] 11.1 — `apps/web/src/areas/professor/turmas/api/evolucao.ts`: `useEvolucaoDaTurma(turmaId)`, chave sob
  `DESEMPENHO_QUERY_KEY`, `staleTime` de 60 s, sem releitura sozinha
- [ ] 11.2 — A barra de hoje por habilidade e, recolhido, "Atividade a atividade" (pontos em ordem de data); a linha sem
  habilidade como hoje
- [ ] 11.3 — Os textos do piso, de `cenarios.md` §4
- [ ] 11.4 — Hoje não importa mais a leitura de `/desempenho`
- [ ] 11.5 — Texto antigo: `grep -rn 'acertaram menos da metade\|acertou menos da metade' e2e/ docs/ apps/web/src`, cada
  ocorrência trocada ou justificada (`e2e/professor-turma-aberta.spec.ts:72-73`); `docs/interface.md` 1.7 (Hoje); o
  roteiro conferido passo a passo contra `e2e/roteiro-da-demonstracao.spec.ts`
- [ ] 11.6 — Testes

## Arquivos previstos

| Arquivo | Novo ou alterado |
|---|---|
| `apps/web/src/areas/professor/turmas/api/evolucao.ts` | novo |
| `apps/web/src/areas/professor/turmas/TurmaHoje.tsx` | alterado |
| `apps/web/src/areas/professor/turmas/TurmaHoje.test.tsx` | alterado |
| `apps/web/src/areas/professor/turmas/Turma.test.tsx` | alterado |
| `e2e/professor-turma-aberta.spec.ts` | alterado |
| `e2e/roteiro-da-demonstracao.spec.ts` | alterado |
| `docs/roteiro-da-demonstracao.md` | alterado |
| `docs/interface.md` | alterado |

## Testes que provam a regra

| Cenário | Tipo | O que prova | O que distingue | Caso |
|---|---|---|---|---|
| Hoje não pede `/desempenho` | componente | nenhuma chamada a ele | o pedido contado na rede falsa | |
| evolução carregando | componente | "Carregando o desempenho da turma…" | | |
| `lotesAprovados: 0` | componente | o vazio tracejado de hoje | só com a leitura terminada | |
| ponto pequeno | componente | "Menos de 3 alunos corrigidos" | mata número cru | |
| barra sem ponto que conte | componente | "Nenhuma atividade com 3 ou mais alunos corrigidos" | mata "0 de 0" | |
| sem ponto que conte e 3 abaixo da metade | componente | os dois textos, lado a lado | mata esconder a contagem | |
| contagem `menos_de_3` | componente | "Menos de 3 alunos abaixo da metade nesta habilidade" | | |
| "Atividade a atividade" recolhido e aberto | componente | os pontos em ordem de data | | |
| a evolução cai e os sinais não | componente | o erro da seção com "Tentar de novo"; os sinais continuam | | |
| e2e de Hoje contra a API real | e2e | a barra e "Menos de 3 alunos corrigidos" | a semente tem uma atividade com 2 corrigidos e outra com 3 ou mais na mesma habilidade | |
| recomeço: resposta atrasada de `/evolucao` da turma anterior | e2e | não entra na turma aberta | `page.route` segurando a resposta | |
| recomeço: a segunda professora na mesma aba, sem reload | e2e | nada da evolução da primeira | `professor-sino.spec.ts:251` | |
| recomeço: falha e "Tentar de novo" | componente | relê; o erro sai | | |
| recomeço: a mesma entrada de novo | — | não se aplica: sem link, token nem formulário | | |
| barra neutra | e2e | cinza, nunca vermelha (o caso de `professor-turma-aberta.spec.ts:75`) | | |
| 1366 × 768 e 360 × 800 | e2e | só o painel rola; sem rolagem de lado | `soOPainelDaAbaRola` | |
| vocabulário proibido | e2e | `VOCABULARIO_DE_NOTA` | | |
| roteiro, passo 4 | e2e | `roteiro-da-demonstracao.spec.ts` verde com o texto novo | | |

## Como testar

- Componente: `TurmaHoje.test.tsx` › "carregando…" (~146), "erro de uma leitura só…" (~177), "sem sinal… sem correção
  aprovada…" (~187); a rede falsa (`rede.responderPor`, linha ~89) troca `/desempenho` por `/evolucao`.
- E2E: `e2e/professor-turma-aberta.spec.ts` (a região "Acerto por habilidade", linha ~68).
- Comandos: `npx vitest run --project unidade apps/web/src/areas/professor/turmas/`;
  `node tools/ci/e2e.ts --manter-ambiente e2e/professor-turma-aberta.spec.ts e2e/roteiro-da-demonstracao.spec.ts`.
- Autoconferência 2: procure cada texto novo em `e2e/` e rode os specs que o contam.
- Telas: `professora`, `/professor/turmas/:id?aba=hoje`; a barra, e "Atividade a atividade" aberto.

## Autoconferência

As 13 perguntas do modelo (`.claude/skills/criar-tasks/task-template.md`), respondidas no plano antes de codar.

## Fora do escopo desta tarefa

Os sinais e a atenção humana (8.0). "Por aluno" continua lendo `/desempenho`.

## Divergências resolvidas nesta tarefa

## Mutações

## Recomendações sem aplicar
