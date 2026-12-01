# Tarefa 12.0 — Na tela, o aluno contesta uma questão e lê a resposta

**Funcionalidade:** correcao-e-atencao · **Depende de:** 8.0, 9.0
**Subagentes obrigatórios:** `frontend-reviewer`, `conformidade-reviewer`, `pedagogia-reviewer`
**Porte:** pequeno

## Objetivo

No resultado aprovado, cada questão oferece "Contestar esta questão": o aluno marca a alternativa que acha certa, sem campo
de texto; depois lê uma frase por `situacao`.

## Contexto necessário

- `techspec.md` §8 ("Aluno")
- `cenarios.md` §4 ("Estados"; a tabela de erros: `JA_CONTESTADA`, 429, prazo ou conexão; "Textos": "Aluno, por
  questão", "Como estou indo"; "Acessibilidade e aparelho")
- `prd.md` RF3; regra 70, item 4b (sair não é mais difícil que entrar)
- `apps/web/src/areas/aluno/Atividade.tsx` (o resultado; a 9.0 já tirou a explicação da questão corrigida)
- `apps/web/src/areas/aluno/como-estou-indo.ts:15`
- Recomendação da revisão da spec (`pedagogia-reviewer`): a frase do gabarito corrigido também para quem não contestou

## Subtarefas

- [ ] 12.1 — "Contestar esta questão" → "Qual você acha que é a resposta certa?", as alternativas (sem a do gabarito), o
  efeito antes de enviar, cancelar com um toque; nenhum campo de texto
- [ ] 12.2 — Uma frase por `situacao` (`cenarios.md` §4), escolhida só por ela; `aria-live="polite"` no resultado de enviar
- [ ] 12.3 — "Como estou indo": a frase de `como-estou-indo.ts:15` trocada
- [ ] 12.4 — Testes

## Arquivos previstos

| Arquivo | Novo ou alterado |
|---|---|
| `apps/web/src/areas/aluno/Atividade.tsx`, `apps/web/src/areas/aluno/Atividade.test.tsx` | alterado |
| `apps/web/src/areas/aluno/Contestar.tsx`, `apps/web/src/areas/aluno/Contestar.test.tsx` | novo |
| `apps/web/src/areas/aluno/contestacao.ts`, `apps/web/src/areas/aluno/contestacao.test.ts` | novo |
| `apps/web/src/areas/aluno/como-estou-indo.ts`, `apps/web/src/areas/aluno/como-estou-indo.test.ts` | alterado |

## Testes que provam a regra

`cenarios.md` §1 RF3 ("A tela escolhe a frase só pela `situacao`").

| Cenário | Tipo | O que prova | O que distingue | Caso |
|---|---|---|---|---|
| sem campo de texto | unidade (componente) | o diálogo só tem as alternativas | — | |
| a alternativa do gabarito | unidade (componente) | não é oferecida | — | |
| uma frase por `situacao` | unidade | os seis valores, cada um com o texto do `cenarios.md` §4 | a mesma `situacao` com estados diferentes | |
| a questão corrigida sem contestação | unidade (componente) | "O gabarito desta questão foi corrigido por um professor da escola em <data>." | sem `gabaritoCorrigidoEm`, nada | |
| `JA_CONTESTADA`, 429, conexão | unidade (componente) | a frase e a ação da tabela | — | |
| "Como estou indo" | unidade | a frase nova | — | |
| estados da tela | e2e (na 11.0) | carregando, erro, com dado; o foco depois de enviar | — | |
| 360 px | e2e (na 11.0) | sem rolar de lado; alvo de toque pela peça | — | |

## Como testar

- `apps/web/src/areas/aluno/Atividade.test.tsx` (o resultado aprovado) e `como-estou-indo.test.ts`
- `npx vitest run apps/web/src/areas/aluno/Contestar.test.tsx`
- Telas: `aluno`, `caminhoDaAtividadeDoAluno(id)` (`apps/web/src/paths.ts`), a atividade com o resultado aprovado →
  "Contestar esta questão"

## Autoconferência

As treze perguntas do modelo (`.claude/skills/criar-tasks/task-template.md`), respondidas por escrito no plano antes de codar.

## Fora do escopo desta tarefa

O e2e do fluxo (11.0); a explicação (9.0).

## Divergências resolvidas nesta tarefa

| Divergência | Motivo | Onde está na spec (`techspec.md` §, id do `cenarios.md`, documento da seção 11) |
|---|---|---|

## Mutações

Preenchida por quem implementa.

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
