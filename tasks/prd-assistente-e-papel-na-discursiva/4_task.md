# Tarefa 4.0 — O cartão Rubrica gera pela fila e grava a rubrica como atividade de uma discursiva

**Funcionalidade:** assistente-e-papel-na-discursiva · **Depende de:** 3.0
**Subagentes obrigatórios:** `tenancy-guardian`, `privacy-guardian`, `conformidade-reviewer`
**Porte:** grande

## Objetivo

`POST /v1/ferramentas/rubrica/gerar` recusa com a frase fixa o pedido de juízo, ou devolve o `202`; o comando confere o vínculo, busca o material na escola e grava um `atividade_objetiva` com `questoes: []` e uma discursiva ou redação.

## Contexto necessário

- `techspec.md` §4 (a rota), §5.2, §6, §7 (linha 107, log), §7b (a regra de entrada e o que arma a chave, no cartão; o `fazSozinha` e o `esperaAprovacao`), §7c
- `prd.md` RF2, §7
- `cenarios.md` §1 RF2 (as de integração) e "Borda", §2, §3 (o cartão e o job), §4, §5
- `.claude/rules/10`, `20` (itens 9 e 12), `30`, `70` (itens 2a e 5)
- Código: `apps/api/src/artefato/ferramentas.controller.ts`, `ferramentas.service.ts`, `ferramentas.command.ts`; `apps/api/src/assistente/turma-do-professor.repository.ts`; `packages/core/src/ia/tasks/propor-ferramenta.ts` (as peças de `pedeJulgamentoDeTextoDeAluno`); `__fixtures__/assistente-review-samples.ts`; `tools/ia/amostras/avaliacao-1.json`; `packages/shared/src/time/funcoes.ts:40`

## Subtarefas

- [ ] 4.1 — A rota: vínculo, a regra de entrada do cartão (`enunciadoPedeJuizo`, §7b) só no enunciado (`422`), suspensão, `chaveEnvio`
- [ ] 4.2 — O comando: vínculo de novo, busca na escola sem o recorte de série, o artefato com título sem o enunciado; tira `gerar_rubrica` de `TAREFAS_SEM_CHAMADOR`
- [ ] 4.3 — O `fazSozinha` e o `esperaAprovacao` novos; `docs/agentes.md`; `docs/lgpd.md`, linha 107
- [ ] 4.4 — A sentinela ganha as duas gerações (rubrica e atividade com discursivas)
- [ ] 4.5 — Testes

## Arquivos previstos

- Novos: `apps/api/src/artefato/rubrica.command.ts`, `apps/api/src/artefato/ferramentas-rubrica.int.test.ts`
- Alterados: `packages/core/src/ia/tasks/propor-ferramenta.ts` e o teste; em `apps/api/src/artefato/`, `ferramentas.controller.ts`, `ferramentas.service.ts`, `artefato.module.ts`; em `apps/api/src/ia/`, `montar-comandos.ts`, `registro-de-comandos.ts` e o teste; `apps/api/src/atividade/discursiva/sentinela.int.test.ts`; `apps/api/src/governanca/governanca.int.test.ts`; `packages/shared/src/time/funcoes.ts`; `packages/shared/src/governanca/governanca.test.ts`; `docs/agentes.md`; `docs/lgpd.md`

## Testes que provam a regra

| Cenário | Tipo | O que prova | O que distingue | Caso |
|---|---|---|---|---|
| §1 RF2 "Os quatro pedidos do achado" | integração | geram rubrica, sem recusa | os nomes "0, 40, …, 200" no 4º | |
| §1 RF2 "dá uma nota pra essa redação" | integração | `422` com a frase fixa; nenhuma execução, consumo ou chamada ao falso | a regra antes do `202` | |
| §1 RF2 "Nome de nível nota de 0 a 200" | integração | a regra só lê o enunciado | o mesmo texto no enunciado recusa | |
| §1 RF2 a regra de entrada e o que arma a chave, no cartão | unidade e integração | as 15 passam; os três casos dão `422`; a 013 arma e grava | a função inteira recusa cinco; 159 e 160 caracteres | |
| §1 RF2 "O texto acima…", na integração | integração | sem artefato |  | |
| §1 RF2 "Sem trecho" e "sem o recorte de série" | integração | sem citação; o trecho de outra série é citado | o material da escola B que casa não é citado | |
| §1 RF2 "O artefato nasce com `questoes: []`" | integração | título sem o enunciado, sem entrega; aplica e encerra | "Redação: <gênero>" | |
| §2 o `POST` e o comando | integração | o mesmo `404`, nada gravado | vínculo encerrado nela e aberto noutra; encerrado depois do `202` | |
| §3 "Clique duplo no cartão" | integração, `Promise.all` de 4 | uma execução, um job, um artefato | a chave de outra pessoa não devolve a execução | |
| §3 "Job duplicado" | integração | um artefato |  | |
| teto por pessoa e por escola | integração | `LIMITE_EXCEDIDO` com `Retry-After` | dois da mesma escola somam; a escola B segue | |
| provedor recusando por limite | integração | a execução falha, sem artefato parcial |  | |
| §1 "Borda"; §6 Governança | integração e unidade | `FUNCAO_SUSPENSA` sem execução; `fazSozinha` e `esperaAprovacao` por igualdade |  | |
| §5 log e `consumo_ia`; §4 sentinela | integração | só ids, nem na recusa; `entrada` e `saida` nulas; a sentinela fora das duas gerações | o log capturado no `422` | |

## Como testar

- Idempotência: `apps/api/src/artefato/artefato.int.test.ts › a mesma chave de envio duas vezes ao mesmo tempo…` (823); `apps/api/src/ia/fila-de-ia.int.test.ts › clique duplo…` (367), `› job duplicado…` (381).
- Vínculo depois do `202`: `artefato.int.test.ts › o vínculo encerrado depois do 202, na adaptação…` (431).
- Sentinela: `apps/api/src/atividade/discursiva/sentinela.int.test.ts › o Tutor, o Assistente e o Analista rodaram de verdade…` (113).
- Comando: `npx vitest run --project integracao apps/api/src/artefato/ferramentas-rubrica.int.test.ts`.
- Armadilha: no isolamento, todo id é da escola B, lido no contexto da A.

## Autoconferência

As 13 perguntas do `task-template.md`, respondidas no plano.

## Fora do escopo desta tarefa

A tela (9.0). A conversa (10.0).

## Divergências resolvidas nesta tarefa

Por quem implementa.

## Mutações

Por quem implementa.

## Recomendações sem aplicar

Por quem implementa.
