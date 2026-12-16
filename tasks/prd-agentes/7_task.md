# Tarefa 7.0 — Nenhuma tela diz quem suspendeu: os avisos dizem "suspensa nesta escola"

**Funcionalidade:** agentes · **Depende de:** 5.0, 6.0
**Subagentes obrigatórios:** `conformidade-reviewer`, `frontend-reviewer`
**Porte:** grande

## Objetivo

Com a suspensão vinda da coordenação ou da Turmma, o professor e o aluno leem o mesmo aviso, que diz que a função está suspensa
nesta escola e o que ainda podem fazer, sem atribuir a suspensão a ninguém; uma guarda sobre `apps/web/src` impede que a
atribuição volte. Os docblocks que dizem que só a coordenação suspende passam a dizer a verdade.

## Contexto necessário

- `techspec.md` §9 ("Textos desmentidos" e "Professor"), §5 "Suspensão" item 3
- `prd.md` RF11, RF12, §4 (Aluno e Professor)
- `cenarios.md` §2 (a linha da guarda, RF11; RF12 "com a suspensão vinda da Turmma")
- `.claude/rules/50` (itens 11 e 12), `70` (itens 4 e 4b: a pausa do Tutor continua dizendo o ponto de parada)
- Código, cada ocorrência de hoje: `apps/web/src/areas/aluno/tutor.ts:47` e `:77`; `apps/web/src/areas/professor/assistente/Time.tsx:211`
  e `api/time.ts:8`; `apps/web/src/areas/professor/turmas/TurmaHoje.tsx:242`; `apps/web/src/areas/professor/ferramentas/Ferramentas.tsx:50`,
  `:73`, `:110`; `apps/web/src/areas/professor/atividades/aprovar.ts:195` e `:415`, `corrigir-de-novo.ts:7`, `AtividadesDaTurma.tsx:31`;
  `apps/web/src/areas/professor/comum/avisos.tsx:14` e `:15`; `apps/web/src/areas/professor/artefatos/entregas.ts:79`;
  `packages/shared/src/errors/error-code.ts:65`, `packages/shared/src/atividade/gabarito.ts:19`; `packages/core/src/ia/suspensao.ts`,
  `suspensao.repository.ts`, `README.md`; `docs/interface.md:225`, `:408`
- A guarda que serve de molde: `tools/guardas/discursiva-fora-da-ia.ts` (a exclusão por caminho a partir da raiz, e a falha quando o
  alvo some)

## Subtarefas

- [ ] 7.1 — Os textos de tela: o selo vira "Suspensa nesta escola"; os avisos de `avisos.tsx`, `aprovar.ts`, `corrigir-de-novo.ts`,
  `entregas.ts` e a pausa do Tutor do aluno (`avisoDaPausa('suspenso')`) dizem "suspensa nesta escola", sem "coordenação"; o caminho de
  quem fala com quem continua ("chame quem dá a aula", "fale com a coordenação para saber quando volta")
- [ ] 7.2 — Os docblocks de `apps/web/src`, `packages/shared`, `packages/core/src/ia/` e o `README.md` da IA; `acoes.ts:960` fica (é a
  ação da coordenação), com a justificativa no documento
- [ ] 7.3 — A guarda `tools/guardas/suspensao-sem-autor.test.ts` sobre `apps/web/src`, fora os testes
- [ ] 7.4 — Busca pelos textos antigos em `apps/web/src`, `e2e/` e `docs/` (`grep -rn 'Suspensa pela coordenação\|coordenação suspendeu\|coordenação pausou'`),
  com cada ocorrência trocada ou justificada; `docs/interface.md`, as telas que mostram o selo e os avisos
- [ ] 7.5 — Testes

## Arquivos previstos

| Arquivo | Novo ou alterado |
|---|---|
| `apps/web/src/areas/aluno/tutor.ts` | alterado |
| `apps/web/src/areas/aluno/tutor.test.ts` | alterado |
| `apps/web/src/areas/professor/assistente/Time.tsx` | alterado |
| `apps/web/src/areas/professor/assistente/api/time.ts` | alterado |
| `apps/web/src/areas/professor/turmas/TurmaHoje.tsx` | alterado |
| `apps/web/src/areas/professor/ferramentas/Ferramentas.tsx` | alterado |
| `apps/web/src/areas/professor/ferramentas/Ferramentas.test.tsx` | alterado |
| `apps/web/src/areas/professor/atividades/aprovar.ts` | alterado |
| `apps/web/src/areas/professor/atividades/corrigir-de-novo.ts` | alterado |
| `apps/web/src/areas/professor/atividades/AtividadesDaTurma.tsx` | alterado |
| `apps/web/src/areas/professor/comum/avisos.tsx` | alterado |
| `apps/web/src/areas/professor/artefatos/entregas.ts` | alterado |
| `apps/web/src/areas/professor/artefatos/entregas.test.ts` | alterado |
| `packages/shared/src/errors/error-code.ts` | alterado |
| `packages/shared/src/atividade/gabarito.ts` | alterado |
| `packages/core/src/ia/suspensao.ts` | alterado |
| `packages/core/src/ia/suspensao.repository.ts` | alterado |
| `packages/core/src/ia/README.md` | alterado |
| `tools/guardas/suspensao-sem-autor.ts` | novo |
| `tools/guardas/suspensao-sem-autor.test.ts` | novo |
| `e2e/professor-entregas.spec.ts` | alterado |
| `e2e/aluno-tutor.spec.ts` | alterado |
| `e2e/professor-ferramentas.spec.ts` | alterado |
| `e2e/professor-conversa.spec.ts` | alterado |
| `e2e/professor-aplicacao.spec.ts` | alterado |
| `docs/interface.md` | alterado |

## Testes que provam a regra

| Cenário | Tipo | O que prova | O que distingue | Caso |
|---|---|---|---|---|
| `apps/web/src`, fora testes, contra o regex do `cenarios.md`/70 | guarda | nenhuma tela diz quem suspendeu | repositório real | |
| as ocorrências de hoje, como fixture no caminho real | guarda | cada uma acusada | acusações = lista do `grep` | |
| contorno: "Coordenação suspendeu", maiúscula no começo | guarda | acusado | o regex de hoje não pega | |
| contorno: quebra de linha ou dois espaços no JSX | guarda | acusado | | |
| contorno: concatenação e template literal | guarda | acusado | | |
| contorno: sem acento e com escape unicode | guarda | acusado | | |
| contorno: palavra no meio ("coordenação da escola suspendeu") | guarda | acusado | | |
| vizinho legítimo: o texto à própria coordenação | guarda | passa | | |
| teste excluído pelo caminho, não pelo nome | guarda | | `teste-da-pausa.ts` comum segue lido | |
| `apps/web/src` ausente ou sem `.ts` lido | guarda | reprova: o alvo não existe | | |
| `avisoDaPausa('suspenso')` do aluno | unidade | sem atribuição; "não é com você" | `not.toMatch(/coordena/)` | |
| avisos do professor | unidade | "suspensa nesta escola" | um caso por texto | |
| selo em `Time`, `TurmaHoje`, `Ferramentas` | unidade de tela | "Suspensa nesta escola" | | |
| Tutor com a suspensão da Turmma | e2e | o aviso igual ao da coordenação | as duas origens, uma de cada vez | |
| conversa da professora com a da Turmma | e2e | selo e aviso iguais | | |
| o texto antigo em `e2e/` e `docs/` | `grep` no documento | trocado ou justificado | o spec que conta o texto roda | |
| não se aplicam | — | 1366 e 360 (mesmo texto, mesmo lugar); recomeço; concorrência; log | | |

## Como testar

- Guarda: copie a estrutura de `tools/guardas/discursiva-fora-da-ia.test.ts` (`describe('a exceção do papel é só a pasta dele')`, o
  vizinho legítimo que passa) e as fixtures em `tools/guardas/__fixtures__/`.
- Textos: `apps/web/src/areas/aluno/tutor.test.ts` (`avisoDaPausa`), `entregas.test.ts` (`avisoDaFuncaoSuspensa`).
- Antes da rodada, rode isolados os e2e que citam os textos trocados (`grep -rln 'suspensa nesta escola' e2e/`), nos dois projetos.
- Comando: `npx vitest run --project unidade tools/guardas/suspensao-sem-autor.test.ts`.
- Telas: `professora`, `/professor/time/assistente` e a Turma de hoje, com uma função suspensa; `aluno`, o Tutor com o Tutor suspenso
  (`apps/web/src/areas/aluno/Tutor.tsx`).

## Autoconferência

As 13 perguntas do `task-template.md`, respondidas no plano.

## Fora do escopo desta tarefa

A mensagem do limite (11.0). O selo da Turmma na Governança (5.0), que diz "A Turmma retoma e avisa a escola" de propósito: a
guarda olha só a atribuição à coordenação.

## Divergências resolvidas nesta tarefa

Por quem implementa.

## Mutações

Por quem implementa.

## Recomendações sem aplicar

Por quem implementa.
