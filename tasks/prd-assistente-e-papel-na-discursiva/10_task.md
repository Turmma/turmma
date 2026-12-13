# Tarefa 10.0 — A conversa aponta o cartão Rubrica, sem chamar o modelo

**Funcionalidade:** assistente-e-papel-na-discursiva · **Depende de:** 8.0, 9.0
**Subagentes obrigatórios:** `conformidade-reviewer`, `privacy-guardian`, `llm-integrator`, `frontend-reviewer`
**Porte:** grande

## Objetivo

O pedido de rubrica na conversa recebe, sem modelo, a proposta `rubrica` com texto fixo, que abre o cartão vazio só com turma e disciplina; as recusas de hoje seguem antes dela.

## Contexto necessário

- `techspec.md` §5.3, §7b, §7c (a proposta `rubrica` na volta do código)
- `prd.md` RF3, §7
- `cenarios.md` §1 RF3 (todas), §6 (Conversa; os textos desmentidos: `RECUSA_DE_CORRECAO_DE_TEXTO_DE_ALUNO`, o `falso`, a linha de rubrica do prompt de `propor_ferramenta`)
- `.claude/rules/50` (tela), `docs/interface.md` (a seção "Discursiva e redação"); a 1366 × 768 sem a página rolar (`paginaNaoRola`, `e2e/support/coordenacao.ts`), 360 px sem rolagem lateral, alvos de 44 px, `VOCABULARIO_DE_NOTA` (`e2e/support/professor/scenario.ts`)
- Código: `packages/core/src/ia/tasks/propor-ferramenta.ts` (`semModelo`, `semProposta`, `isRubricaInteira`); `packages/core/src/ia/prompts/propor-ferramenta.ts`; `apps/api/src/assistente/assistente.service.ts`, `proposta.command.ts`; `apps/web/src/areas/professor/assistente/Conversa.tsx`

## Subtarefas

- [ ] 10.1 — `pedeRubrica` (o `PEDE_RUBRICA_NO_PEDIDO` exportado) depois da recusa fixa; `semProposta` com o texto que aponta o cartão; a reserva devolve a proposta
- [ ] 10.2 — A API grava e relê a proposta `rubrica`, com turma e disciplina do Assistente
- [ ] 10.3 — A Conversa mostra as duas opções com o mesmo peso e abre o cartão
- [ ] 10.4 — Os textos desmentidos; `docs/interface.md` (Conversa); `docs/runbook.md`, a proposta `rubrica` na seção "Voltar o código depois da F6f"
- [ ] 10.5 — Testes

## Arquivos previstos

| Arquivo | Novo ou alterado |
|---|---|
| `packages/core/src/ia/tasks/propor-ferramenta.ts` | alterado |
| `packages/core/src/ia/prompts/propor-ferramenta.ts` | alterado |
| `packages/core/src/ia/tasks/numeros.test.ts` | alterado |
| `packages/core/src/ia/__fixtures__/assistente-review-samples.ts` | alterado |
| `apps/api/src/assistente/assistente.service.ts` | alterado |
| `apps/api/src/assistente/proposta.command.ts` | alterado |
| `apps/api/src/assistente/assistente.int.test.ts` | alterado |
| `apps/web/src/areas/professor/assistente/` | alterado |
| `e2e/a2-assistente.spec.ts` | alterado |
| `e2e/professor-conversa.spec.ts` | alterado |
| `docs/interface.md` | alterado |
| `docs/runbook.md` | alterado |

## Testes que provam a regra

| Cenário | Tipo | O que prova | O que distingue | Caso |
|---|---|---|---|---|
| §1 RF3 "Os quatro pedidos… na conversa" | unidade e integração | proposta só com turma e disciplina; o falso não é chamado | a mensagem com texto colado, e nada dele na proposta | |
| §1 RF3 as recusas seguem | unidade | a recusa antes da rubrica |  | |
| §1 RF3 `semProposta` | unidade | só o texto fixo que aponta o cartão |  | |
| §1 RF3 "não reconhece" | unidade | `isRubricaInteira` reprova e a reserva devolve a proposta |  | |
| saída fora do esquema | unidade | o texto que não é JSON vai à reserva, contado |  | |
| §1 RF3 relê pela página | integração | o esquema novo na leitura |  | |
| §6 os textos desmentidos | unidade | `grep` vazio |  | |
| §6 Conversa | unidade de tela e e2e | duas opções com o mesmo peso; o cartão abre vazio; duas disciplinas |  | |
| recomeço | e2e | a proposta anterior não preenche o cartão; o mesmo clique duas vezes abre um; resposta atrasada; troca de escola ativa |  | |
| 360 px, 44 px e `paginaNaoRola` | e2e | os botões da proposta |  | |
| o parágrafo do runbook | integração | o bloco converte ou apaga a proposta `rubrica` e a página relê com o esquema anterior |  | |

## Como testar

- Unidade: `packages/core/src/ia/tasks/numeros.test.ts` (`PEDIDOS_DE_RUBRICA_DO_ACHADO`, `AMOSTRAS_DA_REVISAO`).
- Integração: `apps/api/src/assistente/assistente.int.test.ts`, com o falso contado (nenhuma chamada no pedido de rubrica).
- E2E: `e2e/a2-assistente.spec.ts › "Só conversar" recebe a resposta em texto… e o pedido de corrigir redação recebe a recusa…` (139).
- Comando: `npx vitest run packages/core/src/ia/tasks/numeros.test.ts apps/web/src/areas/professor/assistente/` e `node tools/ci/e2e.ts --manter-ambiente e2e/a2-assistente.spec.ts`.
- **Telas** (`professora`): a Conversa com o pedido de rubrica (a proposta), e o cartão aberto por ela. Mockup: nenhum.

## Autoconferência

As 13 perguntas do `task-template.md`, respondidas no plano.

## Fora do escopo desta tarefa

O cartão (9.0).

## Divergências resolvidas nesta tarefa

Por quem implementa.

## Mutações

Por quem implementa.

## Recomendações sem aplicar

Por quem implementa.
