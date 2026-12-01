# Tarefa 6.0 — O professor corrige o gabarito de uma questão, e toda turma onde a atividade foi aplicada é recorrigida

**Funcionalidade:** correcao-e-atencao · **Depende de:** 5.0
**Subagentes obrigatórios:** `tenancy-guardian`, `conformidade-reviewer`, `infra-guardian`
**Porte:** grande

## Objetivo

`POST …/:id/gabarito` grava a correção no original, aceita as abertas da alternativa nova e recorrige cada aplicação
encerrada; `GET …/:id/gabarito` mostra o que vale e as turmas.

## Contexto necessário

- `techspec.md` §4, §5 "Alcance antes de tudo", §5.1, §7, §7c, §10 (os 2 s)
- `prd.md` RF2, RF4, §6, §7; `cenarios.md` §3, a ordem das travas no topo
- `minha-atividade.repository.ts:253,271`, `folhas.repository.ts:121` (a resposta em `for share`)
- Revisão da spec (`tenancy-guardian`): turmas sem vínculo contadas por turma, nunca por questão e alternativa

## Subtarefas

- [ ] 6.1 — A rota, alcance antes de tudo; `:id` sem lote, `NAO_ENCONTRADO`; questão fora, `ENTRADA_INVALIDA`
- [ ] 6.2 — A transação da §5.1: artefato `for update`; o efetivo relido (`GABARITO_JA_E_ESTE`); aplicações por id,
  encerradas `for update`, abertas `for share`; grava; aceita as abertas da alternativa nova (`where estado = 'aberta'`);
  auditoria `gabarito.corrigido`; `corrigirLote` pelo estado relido
- [ ] 6.3 — `GET …/gabarito`: das turmas, nome e estado; das sem vínculo, a contagem de abertas por turma
- [ ] 6.4 — Métrica `correcao.gabarito.duracao`; o tempo de ~30 aplicações anotado, sem asserção; acima de 2 s,
  `DIVERGÊNCIA` (§10)
- [ ] 6.5 — Testes

## Arquivos previstos

| Arquivo | Novo ou alterado |
|---|---|
| `apps/api/src/atividade/gabarito/gabarito.controller.ts`, `.service.ts`, `.repository.ts` | novo |
| `apps/api/src/atividade/atividade.module.ts`, `packages/core/src/atividade/gabarito.repository.ts`, `packages/core/src/auditoria/acoes.ts` | alterado |
| `apps/api/src/atividade/gabarito/gabarito.int.test.ts`, `gabarito-corridas.int.test.ts` | novo |

## Testes que provam a regra

`cenarios.md` §1 RF2 (a correção do gabarito), RF4 ("Na Q3…", "`GET …/gabarito`…"); §2, nas rotas do gabarito; §3 "Correção
× encerrar", "× resposta", "× correção". "Recusar × corrigir" é da 8.0.

| Cenário | Tipo | O que prova | O que distingue | Caso |
|---|---|---|---|---|
| 7A e 7B encerradas, 7C aberta | integração | 7A recalculada, 7B com pendente `substitui_id`; 7C encerra no efetivo | 7A pendente, 7B aprovada | |
| pelo `:id` da adaptada | integração | grava no original; o lote do original e o da segunda chamada recorrigidos | — | |
| `sem_lote`, `esperando_a_funcao` | integração | o desfecho; suspensa, o registro gravado e as abertas aceitas | — | |
| `:id` sem lote | integração | `NAO_ENCONTRADO`, nada gravado | aberta, e encerrada sem tentativa | |
| B → C → D; D de novo | integração | efetivo D, `anterior` C; D de novo, `GABARITO_JA_E_ESTE`, nada gravado | C de novo seria correção válida | |
| aceitar por alternativa | integração | as de C aceitas nas duas turmas, com `gabarito_corrigido_id`; D e outra questão intactas | a recusada que marca C | |
| auditoria | integração | os campos, só ids; a cadeia na consulta | a lista de aceitas sem a recusada nem a de D | |
| `GET …/gabarito` | integração | efetivo e correções; outras turmas, nome e estado; contagem por turma | outra turma com um aluno só | |
| professor de B | integração | `NAO_ENCONTRADO` | a alternativa efetiva; a questão 9 | |
| vínculo encerrado, outra disciplina, aluno | integração | `NAO_ENCONTRADO` no `POST` e no `GET` | a aplicação existe | |
| sem ano em curso | integração | `NAO_ENCONTRADO` no `gabarito` e no `correcao`; nada gravado | — | |
| repository | integração | o gabarito e as aplicações do artefato com ids da B: vazio | escola e ano trocados, cada um | |
| clique duplo | integração | uma linha; o outro `GABARITO_JA_E_ESTE` | `esperarNaTrava` no artefato | |
| questões diferentes juntas | integração | as duas no `gabarito`, duas linhas | — | |
| correção × encerrar | integração | nenhum lote no gabarito antigo sem substituto | as duas ordens | |
| a resposta da 7C não espera | integração | `pg_locks` sem a resposta esperando | sem prazo de relógio | |

## Como testar

- `correcao.int.test.ts › a atividade sem lote…`; `segunda-chamada.int.test.ts:415` (sem ano), `:425` (repository)
- `esperarNaTrava`, `WriteBlockTrigger` (`apps/api/test/write-block-trigger.ts`)
- `aplicarAtividade`, `criarVersaoAdaptada`, `encerrarAtividade`, `aprovarOLote`; contestações por SQL (rota na 7.0)
- `npx vitest run --project integracao apps/api/src/atividade/gabarito/gabarito.int.test.ts`

## Autoconferência

As treze perguntas do modelo (`.claude/skills/criar-tasks/task-template.md`), respondidas por escrito no plano antes de codar.

## Fora do escopo desta tarefa

Contestar (7.0); recusar e a corrida com a recusa (8.0); a tela (10.0); a explicação (9.0).

## Divergências resolvidas nesta tarefa

| Divergência | Motivo | Onde está na spec (`techspec.md` §, id do `cenarios.md`, documento da seção 11) |
|---|---|---|

## Mutações

Preenchida por quem implementa.

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
