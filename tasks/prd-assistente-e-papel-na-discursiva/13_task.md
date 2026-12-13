# Tarefa 13.0 — Tela do aluno: o resultado da discursiva no papel

**Funcionalidade:** assistente-e-papel-na-discursiva · **Depende de:** 8.0, 12.0
**Subagentes obrigatórios:** `frontend-reviewer`, `privacy-guardian`, `conformidade-reviewer`
**Porte:** pequeno

## Objetivo

O aluno vê, na prova no papel, "Sua resposta está na folha que você entregou.", a rubrica com o nível e a devolutiva, e "Você não respondeu esta questão." na em branco, sem "0 de 0".

## Contexto necessário

- `techspec.md` §4 (`meu-diagnostico`), §9 (Aluno)
- `prd.md` RF5
- `cenarios.md` §6 (Resultado do aluno; os leitores: `Atividade.tsx` do aluno, "Prova no papel · 2 discursivas")
- `.claude/rules/50` (tela), `docs/interface.md` (a seção "Discursiva e redação"); a 1366 × 768 sem a página rolar (`paginaNaoRola`, `e2e/support/coordenacao.ts`), 360 px sem rolagem lateral, alvos de 44 px, `VOCABULARIO_DE_NOTA` (`e2e/support/professor/scenario.ts`)
- Código: `apps/web/src/areas/aluno/discursiva/ResultadoDaDiscursiva.tsx`

## Subtarefas

- [ ] 13.1 — O resultado com `texto` nulo, o nível, a devolutiva; em branco; nenhum "0 de 0"
- [ ] 13.2 — `docs/interface.md`
- [ ] 13.3 — Testes

## Arquivos previstos

| Arquivo | Novo ou alterado |
|---|---|
| `apps/web/src/areas/aluno/discursiva/ResultadoDaDiscursiva.tsx` | alterado |
| `apps/web/src/areas/aluno/discursiva/ResultadoDaDiscursiva.test.tsx` | alterado |
| `apps/web/src/areas/aluno/Atividade.tsx` | alterado |
| `e2e/aluno-prova-no-papel.spec.ts` | alterado |
| `docs/interface.md` | alterado |

## Testes que provam a regra

| Cenário | Tipo | O que prova | O que distingue | Caso |
|---|---|---|---|---|
| §6 Resultado do aluno | unidade de tela | os textos da linha do §6 |  | |
| `texto: null` | unidade de tela | sem bloco de resposta vazio | `null` difere de `""` | |
| a pendente | unidade de tela | a versão pendente não aparece |  | |
| o leitor `Atividade.tsx` | unidade de tela | "Prova no papel · 2 discursivas", nunca "0 de 0" |  | |
| recomeço | e2e | o segundo aluno no mesmo computador, sem recarregar, com a resposta atrasada do primeiro presa |  | |
| estados | unidade de tela | carregando, vazio e erro |  | |
| 360 px, 1366 × 768, 44 px, `VOCABULARIO_DE_NOTA` | e2e e unidade de tela |  |  | |

## Como testar

- Unidade: `apps/web/src/areas/aluno/discursiva/ResultadoDaDiscursiva.test.tsx`.
- E2E: `e2e/aluno-prova-no-papel.spec.ts`; peças em `e2e/support/aluno.ts` (`mockAlunoApi`).
- Comando: `npx vitest run apps/web/src/areas/aluno/discursiva/` e `node tools/ci/e2e.ts --manter-ambiente e2e/aluno-prova-no-papel.spec.ts`.
- **Telas** (`aluno`): `/atividades/:atividadeAplicadaId` da prova no papel aprovada, com nível, sem devolutiva e em branco. Mockup: nenhum.

## Autoconferência

As 13 perguntas do `task-template.md`, respondidas no plano.

## Fora do escopo desta tarefa

Nenhum endpoint: o `meu-diagnostico` é da 8.0.

## Divergências resolvidas nesta tarefa

Por quem implementa.

## Mutações

Por quem implementa.

## Recomendações sem aplicar

Por quem implementa.
