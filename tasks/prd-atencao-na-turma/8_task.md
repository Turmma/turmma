# Tarefa 8.0 — Hoje: "menos de 3" nos sinais e na atenção humana

**Funcionalidade:** atencao-na-turma · **Depende de:** 1.0
**Subagentes obrigatórios:** `frontend-reviewer`, `privacy-guardian`, `conformidade-reviewer`
**Porte:** pequeno

## Objetivo

Na aba Hoje, projetada em sala, o aviso de atenção humana e as falas dos grupos de sinais dizem "Menos de 3 alunos…"
quando são 1 ou 2, e o número exato fica só no "Ver quem".

## Contexto necessário

- `techspec.md` §9 ("Piso (RF4)" e "O texto que a mudança desmente"), decisão 3 do cabeçalho (os sinais seguem com o nome
  para o "Ver quem")
- `prd.md` RF4, §1
- `cenarios.md` §1 (RF4, a linha de Hoje) e §4
- `.claude/rules/50` (texto e estados), `20` (item 5), `70` (itens 4 e 7)
- `apps/web/src/areas/professor/turmas/sinais.ts:44-72` (`falaDoGrupo`, `tituloDaAtencaoHumana`, `textoDaAtencaoHumana`)
  e onde a `TurmaHoje.tsx` os chama (linhas ~121 e ~187)
- `pisoDeTres` (`packages/shared`, 1.0)

## Subtarefas

- [ ] 8.1 — `tituloDaAtencaoHumana`: 1 ou 2 → "Menos de 3 alunos precisam de um adulto"; 3 ou mais, o número; o
  `textoDaAtencaoHumana` com 1 ou 2 fala no plural, sem dizer quantos
- [ ] 8.2 — `falaDoGrupo`: 1 ou 2 → "Menos de 3 alunos travaram…" (e os outros verbos no plural), pelo `pisoDeTres`
- [ ] 8.3 — O "Ver quem" e o painel do Tutor continuam com o número exato e os nomes
- [ ] 8.4 — O texto antigo: `grep -rn 'Um aluno precisa de um adulto\|1 aluno' e2e/ docs/ apps/web/src` e cada
  ocorrência trocada ou justificada: `e2e/professor-tutor.spec.ts:91`, `docs/fluxos.md:151` ("e que dois pediram")
- [ ] 8.5 — `docs/interface.md` 1.7, a parte de Hoje que fala dos sinais e da atenção humana
- [ ] 8.6 — Testes

## Arquivos previstos

| Arquivo | Novo ou alterado |
|---|---|
| `apps/web/src/areas/professor/turmas/sinais.ts` | alterado |
| `apps/web/src/areas/professor/turmas/sinais.test.ts` | alterado |
| `apps/web/src/areas/professor/turmas/TurmaHoje.test.tsx` | alterado |
| `e2e/professor-tutor.spec.ts` | alterado |
| `docs/fluxos.md` | alterado |
| `docs/interface.md` | alterado |

## Testes que provam a regra

| Cenário | Tipo | O que prova | O que distingue | Caso |
|---|---|---|---|---|
| atenção humana com 1, 2 e 3 alunos | unidade | "Menos de 3…" nos dois primeiros; "3 alunos…" | mata o número cru no título | |
| o texto da atenção humana com 1 | unidade | não diz "o aluno" nem "um aluno" | | |
| grupo de 1, 2 e 3 (`travou`, `resposta_pronta`, `duvida_repetida`) | unidade | "Menos de 3 alunos travaram…"; "3 alunos…" | os três verbos | |
| Hoje com 2 alunos de atenção humana | unidade (componente) | o aviso diz "Menos de 3"; o "Ver quem" mostra os 2 nomes | o positivo do nome na mesma cena | |
| Hoje sem nome no DOM antes do "Ver quem" | unidade (componente) | o caso de `TurmaHoje.test.tsx:229` segue verde com 2 | | |
| e2e de Hoje com 1 aviso | e2e | "Menos de 3 alunos precisam de um adulto" | `professor-tutor.spec.ts:91` | |
| cabe a 1366 × 768 sem a página rolar; 360 × 800 sem rolagem de lado; vocabulário proibido | e2e | regra 50 | `soOPainelDaAbaRola`, `VOCABULARIO_DE_NOTA` | |

## Como testar

- Unidade: os casos de `sinais.test.ts` ("o grupo é dito sem nome de ninguém, no singular e no plural"): troque o
  singular pelo "Menos de 3".
- Componente: `TurmaHoje.test.tsx` › "recém-aberta, com sinal de atenção…" (linha ~229), com dois sinais de atenção.
- E2E: `e2e/professor-tutor.spec.ts` (o caso da linha ~88, `comSinaisEUso`); `irPara`, `soOPainelDaAbaRola`,
  `VOCABULARIO_DE_NOTA` em `e2e/support/professor/scenario.ts`.
- Comandos: `npx vitest run --project unidade apps/web/src/areas/professor/turmas/sinais.test.ts apps/web/src/areas/professor/turmas/TurmaHoje.test.tsx`;
  `node tools/ci/e2e.ts --manter-ambiente e2e/professor-tutor.spec.ts`.
- Autoconferência 2: procure em `e2e/` cada texto novo e rode isolados os specs que o contam.
- Telas: `professora`, `/professor/turmas/:id?aba=hoje` (`apps/web/src/paths.ts`), com um sinal de atenção humana semeado; o
  aviso no alto e o "Ver quem".

## Autoconferência

As 13 perguntas do modelo (`.claude/skills/criar-tasks/task-template.md`), respondidas no plano antes de codar.

## Fora do escopo desta tarefa

"Acerto por habilidade" e a contagem abaixo da metade (11.0, por `/evolucao`).

## Divergências resolvidas nesta tarefa

## Mutações

## Recomendações sem aplicar
