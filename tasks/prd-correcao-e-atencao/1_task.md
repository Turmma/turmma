# Tarefa 1.0 — O banco aceita o gabarito corrigido, a contestação e o lote substituído; os contratos e a matriz existem

**Funcionalidade:** correcao-e-atencao · **Depende de:** nenhuma
**Subagentes obrigatórios:** `tenancy-guardian`, `privacy-guardian`, `infra-guardian`, `frontend-reviewer`
**Porte:** grande

## Objetivo

O esquema da §3 recusa o inválido; os contratos da §4, a matriz, a classificação e o arquivo do titular conhecem o novo.
Ninguém grava `substituida` ainda: é a expansão da §7c.

## Contexto necessário

- `techspec.md` §3, §4, §7 (arquivo do titular), §7c ("Migration e volta")
- `prd.md` §8
- `docs/lgpd.md`: as linhas "Contestação de questão" e "Gabarito corrigido pelo professor"
- `packages/core/src/db/schema/entrega.ts` (o índice que sai) e `packages/shared/src/assistente/entrega.ts`
- `packages/shared/src/privacidade/classificacao.ts:117-121` (o padrão `fixo('registro_de_decisao', …)`)
- `packages/core/src/titular/leitura-do-titular.ts:391-397` (o `else` que hoje engole o estado desconhecido)
- Retro da F6b, causa 7: `grep -rln "entrega_um_lote_por_aplicacao\|ESTADOS_DE_ENTREGA" apps packages`

## Subtarefas

- [ ] 1.1 — Migration à mão e schema Drizzle da §3: os dois índices parciais criados antes de o antigo sair; checks
  `NOT VALID` e `VALIDATE`; a contagem de linhas de `entrega` e `atividade_aplicada` no documento
- [ ] 1.2 — Contratos da §4, `substituida` em `ESTADOS_DE_ENTREGA`, os três códigos novos com mensagem, as ações da matriz
- [ ] 1.3 — Classificação (§7), cascata na eliminação, arquivo do titular (§7; o substituído como "substituída por nova
  correção", com os números); `docs/modelo-de-dados.md`
- [ ] 1.4 — "Substituída" em todo `Record<EstadoDeEntrega, …>` da web, para a compilação não quebrar
- [ ] 1.5 — Testes

## Arquivos previstos

| Arquivo | Novo ou alterado |
|---|---|
| `packages/core/drizzle/0073_gabarito_corrigido.sql` e `packages/core/drizzle/meta/` | novo |
| `packages/core/src/db/schema/entrega.ts` | alterado |
| `packages/core/src/db/schema/gabarito-corrigido.ts`, `contestacao-de-questao.ts` | novo |
| `packages/core/src/db/schema/atividade-aplicada.ts`, `packages/core/src/index.ts` | alterado |
| `packages/shared/src/assistente/entrega.ts`; `packages/shared/src/atividade/correcao.ts`, `prova.ts`, `atividade-aplicada.ts` | alterado |
| `packages/shared/src/atividade/contestacao.ts`, `packages/shared/src/atividade/gabarito.ts` | novo |
| `packages/shared/src/index.ts` | alterado |
| `packages/shared/src/errors/error-code.ts`, `messages.ts` | alterado |
| `packages/shared/src/permissao/matriz.ts`, `matriz.expectativa.ts` | alterado |
| `packages/shared/src/privacidade/classificacao.ts` | alterado |
| `packages/core/src/titular/leitura-do-titular.ts`, `arquivo-do-titular.repository.ts` | alterado |
| `packages/core/src/db/schema/correcao-e-atencao.int.test.ts` | novo |
| `docs/modelo-de-dados.md` | alterado |
| `apps/web/src/areas/professor/artefatos/criados.ts`; `apps/web/src/areas/coordenacao/governanca/textos-da-governanca.ts`, `api/governanca.ts` | alterado |

## Testes que provam a regra

| Cenário | Tipo | O que prova | O que distingue | Caso |
|---|---|---|---|---|
| um pendente e um aprovado por aplicação | integração | o segundo pendente e o segundo aprovado dão 23505 | um aprovado e um pendente juntos passam; dois rejeitados passam | |
| checks da contestação | integração | `aceita` sem `gabarito_corrigido_id` e `recusada` sem justificativa são recusadas | a aberta com justificativa também | |
| unique da contestação | integração | a segunda do mesmo aluno na mesma questão dá 23505 | outra questão e outro aluno passam | |
| FK composta | integração | `gabarito_corrigido_id` de outra escola e `substitui_id` de outra aplicação são recusados | o mesmo na escola e aplicação certas passa | |
| contratos (`cenarios.md` §1) | unidade | `.strict()`, a justificativa de 8 a 500, `explicacao` opcional, `apresentado` sem acertos por aluno | os dois lados de cada limite | |
| matriz (`cenarios.md` §2 "Coordenação…") | unidade | professor `turma_vinculada`, aluno `proprio`, coordenação e rede `nunca` | cada ação nova, uma por linha da expectativa | |
| arquivo do titular (`cenarios.md` §2, última linha) | integração | a contestação nas versões `completa` e `coordenacao`, sem quem decidiu; o gabarito corrigido só no do professor; o substituído rotulado e com números | um lote `substituida` semeado por SQL | |
| eliminação e expurgo (`cenarios.md` §1, última linha de RF) | integração | apagar o aluno e o expurgo do trabalho levam a contestação | a contestação de outro aluno fica | |
| classificação | integração | a eliminação do professor mantém o gabarito corrigido, só com o id | a linha existe depois **e** não guarda outro dado do professor | |
| o rótulo | unidade | o selo e o vazio de `substituida` dizem "Substituída" | — | |
| outros arquivos | integração | os que citam o índice antigo ou `ESTADOS_DE_ENTREGA` passam | — | |

## Como testar

- Checks e índices: copie `packages/core/src/db/schema/prova-no-papel.int.test.ts` (insert por SQL e o 23505 esperado)
- Titular: `apps/api/test/arquivo-do-titular.int.test.ts` (o tempo adicional); eliminação e expurgo: `apps/api/test/ciclo-de-vida.int.test.ts`
- Matriz: `packages/shared/src/permissao/matriz.test.ts` com `matriz.expectativa.ts`
- `npx vitest run --project integracao packages/core/src/db/schema/correcao-e-atencao.int.test.ts`
- Rode os arquivos que o `grep` do Contexto acha

## Autoconferência

As treze perguntas do modelo (`.claude/skills/criar-tasks/task-template.md`), respondidas por escrito no plano antes de codar.

## Fora do escopo desta tarefa

Gravar `substituida`, `gabarito` e `substitui_id` (4.0, 5.0); o `loteDaTela` (2.0).

## Divergências resolvidas nesta tarefa

| Divergência | Motivo | Onde está na spec (`techspec.md` §, id do `cenarios.md`, documento da seção 11) |
|---|---|---|

## Mutações

Preenchida por quem implementa.

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-12-01 14:57:47 | 2026-12-01 15:02:00 | `test-engineer` | 1 | SEM VEREDITO | a1ea32c7722adad80 |
