# Tarefa 1.0 — O banco guarda a suspensão da Turmma, e a porta da suspensão a lê

**Funcionalidade:** agentes · **Depende de:** nenhuma
**Subagentes obrigatórios:** `tenancy-guardian`, `conformidade-reviewer`, `infra-guardian`
**Porte:** grande

## Objetivo

A `0079` cria `suspensao_pela_turmma` (e o índice parcial de `execucao_agente` que a 10.0 lê), e a porta `SuspensaoDeFuncao`
passa a responder "suspensa" com qualquer suspensão vigente: a da coordenação, a da Turmma na escola ou a da Turmma em todas,
com `vigentes()` numa consulta. Uma cerca garante que só a porta lê as duas tabelas.

## Contexto necessário

- `techspec.md` §3 (inteira), §5 "Suspensão" item 3 (a porta), §6, §7 (os campos novos), §7c ("Migration e volta"), §11
- `prd.md` RF9, RF10 (a porta: qualquer uma vigente), §6, §8
- `cenarios.md` §2 (RF8 e RF9, a leitura), §3 (a linha da cerca), §5 ("Motivos")
- `.claude/rules/10` (itens 1, 3, 7, 9), `20` (item 1), `70` (item 6a), `80` (item 9)
- Código: `packages/core/src/ia/suspensao.ts`, `suspensao.repository.ts`, `packages/core/src/db/schema/suspensao-de-funcao.ts`;
  `packages/core/src/auditoria/auditoria-recorder.ts:23` (`ENTIDADES_DE_AUDITORIA_SEM_ESCOLA`); a trava de
  `packages/core/drizzle/0052_licenca_de_material.sql`, `0058_fila_ferramenta.sql`, `0062_execucao_classificacao.sql`; a cerca do
  incidente em `apps/api/test/architecture.test.ts:291` e `:579`
- Os leitores (Governança, `GET /v1/time`, classificação) passam pela porta na 2.0; o escritor e os endpoints são da 3.0

## Subtarefas

- [ ] 1.1 — `0079`, só expansão: a tabela, o único parcial `NULLS NOT DISTINCT`, os checks (motivo, retomada, `FORMATO_OPERADOR`), o
  check `auditoria_escola_ou_operacao_global` com a entidade nova, o índice parcial de `execucao_agente`; o schema
- [ ] 1.2 — `MOTIVOS_DA_TURMMA` e `NOME_DO_MOTIVO_DA_TURMMA` em `packages/shared`; o check da migration tem a mesma lista
- [ ] 1.3 — `ENTIDADES_DE_AUDITORIA_SEM_ESCOLA` com a entidade nova, igual ao check
- [ ] 1.4 — `vigentes()` e `estaSuspensa` sobre as duas tabelas, numa consulta; `InMemorySuspensoes` ganha a da Turmma
- [ ] 1.5 — A cerca no `architecture.test.ts`: só o `SuspensaoRepository` lê a tabela nova, sem `@Unscoped`, com os métodos fixados
- [ ] 1.6 — `docs/modelo-de-dados.md` (a exceção da regra 10, item 1) e `docs/lgpd.md` (a linha nova do apelido, com a retenção da
  linha global)
- [ ] 1.7 — Testes

## Arquivos previstos

| Arquivo | Novo ou alterado |
|---|---|
| `packages/core/drizzle/0079_suspensao_pela_turmma.sql` | novo |
| `packages/core/drizzle/meta/_journal.json` | alterado |
| `packages/core/src/db/schema/suspensao-pela-turmma.ts` | novo |
| `packages/core/src/db/schema/auditoria.ts` | alterado |
| `packages/core/src/db/schema/execucao-agente.ts` | alterado |
| `packages/core/src/db/schema/mvp/tables.ts` | alterado |
| `packages/core/src/db/schema/mvp/mvp-tables.int.test.ts` | alterado |
| `packages/core/src/auditoria/auditoria-recorder.ts` | alterado |
| `packages/core/src/auditoria/auditoria.int.test.ts` | alterado |
| `packages/core/src/ia/suspensao.ts` | alterado |
| `packages/core/src/ia/suspensao.repository.ts` | alterado |
| `packages/core/src/index.ts` | alterado |
| `packages/shared/src/operacao/funcoes.ts` | novo |
| `packages/shared/src/operacao/funcoes.test.ts` | novo |
| `packages/shared/src/index.ts` | alterado |
| `apps/api/src/ia/ia.int.test.ts` | alterado |
| `apps/api/test/architecture.test.ts` | alterado |
| `docs/modelo-de-dados.md` | alterado |
| `docs/lgpd.md` | alterado |

## Testes que provam a regra

| Cenário | Tipo | O que prova | O que distingue | Caso |
|---|---|---|---|---|
| `estaSuspensa`, só a da coordenação | integração | o de hoje segue | outra função e B ativas | |
| `estaSuspensa`, só a da Turmma na escola | integração | lê a tabela nova | sem linha da coordenação; B ativa | |
| `estaSuspensa`, só a global | integração | vale na escola do contexto | A e B sem linha própria | |
| `estaSuspensa`, nenhuma vigente | integração | retomada não conta | as três origens retomadas | |
| `vigentes()`: coordenação, `emTodas` e escola, numa consulta | integração | | as três vigentes; a de B fora | |
| porta sem escola no contexto | integração | lança antes de ler | uma global vigente | |
| cerca: só `SuspensaoRepository` toca a tabela nova | unidade | | `existsSync` de cada permitido | |
| cerca acusa import, alias, namespace, reexportação, schema, SQL | unidade | quem contorna é acusado | variável, comentário e teste passam | |
| `SuspensaoRepository`: só lê, sem `@Unscoped` | unidade | | métodos fixados | |
| `suspensao_de_funcao`: escreve só `GovernancaRepository`; leem porta e titular | unidade | leitores diretos saíram | | |
| duas vigentes, mesma função e escola | integração | índice parcial recusa | retomada a primeira, entra | |
| duas vigentes em todas, mesma função | integração | `NULLS NOT DISTINCT` recusa | escola nula nas duas | |
| em todas e na escola, mesma função | integração | coexistem | | |
| motivo fora da lista; função fora do catálogo | integração | recusados | um caso por check | |
| check de motivo = `MOTIVOS_DA_TURMMA` | integração | banco e contrato iguais | lê a definição do check | |
| checks de retomada | integração | | um caso por cláusula | |
| auditoria da entidade nova, sem escola, com operador | integração | aceita | | |
| outra entidade sem escola; a nova com usuário | integração | recusadas | | |
| `RegistroDeAuditoria` × check | integração | aceitam e recusam o mesmo | | |
| índice parcial do limite em `execucao_agente` | integração | colunas e predicado | | |
| o que o código de hoje grava, com a 0079 | integração | segue aceito (§7c) | suspensão da coordenação; auditorias de hoje | |
| `NOME_DO_MOTIVO_DA_TURMMA` cobre cada motivo | unidade | §5/105 | nenhum nome é a chave | |
| concorrência e log | — | não se aplicam: linhas por SQL | | |

## Como testar

- Porta: `apps/api/src/ia/ia.int.test.ts` (o `SuspensaoRepository` e o caso "sem escola no contexto, lança antes de ler"), com a
  linha da Turmma inserida por SQL.
- Banco: `packages/core/src/db/schema/mvp/mvp-tables.int.test.ts › no máximo uma suspensão vigente por escola e função…`; o check igual
  ao contrato, `apps/api/test/incidente.int.test.ts › RF8, o banco: o check de categorias da seção tem exatamente as categorias do
  contrato`; a auditoria sem escola, `packages/core/src/auditoria/auditoria.int.test.ts`.
- Cerca: `architecture.test.ts › o leitor da escola lê as duas, escreve só na seção da escola…` e `› a varredura pega o uso em qualquer
  forma…`.
- Comando: `npx vitest run --project integracao apps/api/src/ia/ia.int.test.ts`.
- Armadilha: a linha global (`escola_id` nulo) fica no banco compartilhado e alcança as outras suítes que rodam junto: retome-a no
  `afterEach`, com uma função que nenhum outro arquivo usa ao mesmo tempo.

## Autoconferência

As 13 perguntas do `task-template.md`, respondidas no plano.

## Fora do escopo desta tarefa

Os leitores pela porta e os efeitos (2.0). O escritor, os endpoints, a auditoria e `autorParaAEscola` (3.0, 4.0).

## Divergências resolvidas nesta tarefa

Por quem implementa.

## Mutações

Por quem implementa.

## Recomendações sem aplicar

Por quem implementa.
