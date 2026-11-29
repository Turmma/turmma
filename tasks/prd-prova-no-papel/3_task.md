# Tarefa 3.0 — Lista das folhas e reimpressão: o código antigo deixa de valer, e quem entrou depois ganha a primeira folha

**Funcionalidade:** prova-no-papel · **Depende de:** 2.0
**Subagentes obrigatórios:** `tenancy-guardian`, `privacy-guardian`, `infra-guardian`
**Porte:** grande

## Objetivo

`GET /papel/folhas` traz quem tem folha, a situação e as contagens; a reimpressão troca o código na mesma versão, e o
aluno sem folha ganha a primeira na versão com menos folhas. Leva também as decisões do Arquiteto de 29/11 sobre o que a
1.0 e a 2.0 deixaram: a 0071, as versões distintas e a ordem das recusas da extensão.

## Contexto necessário

- `techspec.md` §4 (`folhas`, `reimpressao`), §5.2, §6 (o alcance: é desta tarefa), §7c (ordem das travas)
- `prd.md` RF4, RF14; casos de borda "Aluno entrou depois", "Transferido", "Mesmo nome"
- `cenarios.md` §1 RF4, c:17 (reimpressão), c:21, c:24, c:45, c:75 e c:85 (lista); §2; §4 "reimpressão × reimpressão",
  "primeira folha × primeira folha"
- `apps/api/src/atividade/atividade-aplicada/atividade-aplicada.repository.ts`: a conferência do vínculo de hoje
- 3.5: `techspec.md` §3 ("A 0071"), §4 (extensão), §5 passo 1; `TODO.md`, tarefa 2.0, o item de `acoes.ts`

## Subtarefas

- [ ] 3.1 — Módulo `prova-no-papel` (controller, service, repository) registrado em `atividade.module.ts`
- [ ] 3.2 — O alcance da §6, numa transação: folha ativa vale; primeira folha só para `alunosDaTurmaEntre`
- [ ] 3.3 — `GET /papel/folhas` com `situacao` e `contagens`
- [ ] 3.4 — `POST …/reimpressao`: `FOR SHARE` na aplicação, `FOR UPDATE` na folha, código novo; sem folha, `ON CONFLICT …
  DO NOTHING` e relê a ativa
- [ ] 3.5 — Decisões de 29/11: a `0071` (envio do modo nos dois sentidos; `modo` e `versoes` imutáveis), com os comentários do
  schema, `docs/modelo-de-dados.md` e uma linha no runbook; versões distintas e `ordensPossiveis` (`distribuicao.ts`), o
  aplicar recusando acima delas; `versoes` em `acoes.ts`
- [ ] 3.6 — Testes

## Arquivos previstos

| Arquivo | Novo ou alterado |
|---|---|
| `apps/api/src/atividade/prova-no-papel/prova-no-papel.module.ts`, `apps/api/src/atividade/prova-no-papel/prova-no-papel.controller.ts` | novos |
| `apps/api/src/atividade/prova-no-papel/prova-no-papel.service.ts`, `apps/api/src/atividade/prova-no-papel/folhas.repository.ts` | novos |
| `apps/api/src/atividade/atividade.module.ts` | alterado |
| `apps/api/src/atividade/prova-no-papel/folhas.int.test.ts`, `apps/api/src/atividade/prova-no-papel/prova-no-papel-isolamento.int.test.ts` | novos |
| `apps/api/test/contracts.test.ts` | alterado |
| `packages/core/drizzle/0071_*.sql` e `meta/` (à mão, como a 0070); `packages/core/src/db/schema/prova-no-papel.int.test.ts`, `mvp/mvp-tables.int.test.ts`, `tentativa-atividade.ts`, `atividade-aplicada.ts` | novo; alterados |
| `apps/api/src/atividade/prova-no-papel/distribuicao.ts` e `.test.ts`, `aplicar-no-papel.int.test.ts`; `atividade-aplicada/atividade-aplicada.service.ts`; `apps/api/src/atividade/extensao.int.test.ts` | alterados |
| `packages/core/src/auditoria/acoes.ts`; `docs/modelo-de-dados.md`, `docs/runbook.md` | alterados |

## Testes que provam a regra

| Cenário | Tipo | O que prova | O que distingue | Caso |
|---|---|---|---|---|
| `GET /papel/folhas` | integração | um item por aluno com folha, com `codigo` e `situacao` | situações diferentes na lista | |
| contagens batem com tentativas e folhas ativas | integração | `contagens` | lida e manual por SQL | |
| a substituída conta uma vez | integração | idem | uma substituída e uma ativa | |
| saída sem `versao`, `ordem`, `gabarito`, `explicacao` (folhas e reimpressão) | integração | DTO | as chaves procuradas no JSON inteiro | |
| duas "Ana Souza" | integração | cada uma com o seu `alunoId` | o mesmo nome | |
| reimprimir em sequência | integração | código novo a cada vez, mesma versão | aluno na versão 2 | |
| a antiga marcada `substituida_em` | integração | deixa de ser ativa | o `404` da leitura é da 5.0 | |
| aluno sem folha, versões em 8, 8, 7, 7 | integração | `sem_folha` na lista; a reimpressão cria na versão 3 | a 3 e a 4 empatam; a versão fixa 1 erra | |
| reimpressão com tentativa gravada | integração | a tentativa fica | tentativa por SQL | |
| transferido depois da prova | integração | a lista o traz com o código | vínculo encerrado, aberto noutra turma | |
| saiu antes do dia, com folha | integração | a lista o traz | — | |
| reimpressão depois de encerrar | integração | `404`, nada gravado | encerrada por SQL com `set_config` | |
| reimpressão × reimpressão | integração | o mesmo código nas duas; uma ativa, uma substituída | `WriteBlockTrigger` no UPDATE da folha | |
| primeira folha × primeira folha | integração | o mesmo código, uma folha, nenhum `23505` | `WriteBlockTrigger` no INSERT | |
| aplicação da B (nas duas rotas) | integração | `404` | ids da B no contexto da A | |
| sem vínculo; vínculo encerrado nela e aberto noutra; noutra disciplina | integração | `404`, um caso cada, por rota | o vínculo aberto existe | |
| `alunoId` de outra turma da A | integração | `404`, nada gravado | o aluno é da escola | |
| `alunoId` da B | integração | `404`, não `23503` | — | |
| escola sem ano em curso | integração | `404` | a aplicação é do ano anterior | |
| coordenação nas duas rotas | integração | `403` | — | |
| 3.5: as cinco linhas do `cenarios.md` §1 (0071, extensão encerrada, versões distintas) | banco; unidade; integração | as decisões de 29/11 | as mutações da tabela de lá | |

## Como testar

- Isolamento: `apps/api/src/atividade/atividade-isolamento.int.test.ts` e `apps/api/test/calendario.int.test.ts:152`
  (todo id da B, lido no contexto da A)
- Corrida com `ON CONFLICT`: `apps/api/src/atividade/prova-online-aluno.int.test.ts › (a) começar × começar…`
- Contrato: o mecanismo de `apps/api/test/contracts.test.ts`
- Turma longa e alunos: `alunosComSessao` (`apps/api/test/atividade.fixture.ts`)
- `npx vitest run --project integracao apps/api/src/atividade/prova-no-papel/folhas.int.test.ts`
- Armadilha (item 10(b)): `esperarNaTrava` conta também quem segura a trava
- 3.5: `prova-no-papel.int.test.ts › a tentativa no papel › na aplicação do papel só nasce…` (`recusa()`, `tentativa(c, …)`),
  com aplicação online e `envio: 'papel'`; `extensao.int.test.ts › 0 e 121 minutos…`, com o papel encerrado por SQL e
  `set_config`. Armadilha: o sorteio que repete consome outros números; confira os casos de sequência fixa

## Autoconferência

As perguntas do modelo (`.claude/skills/criar-tasks/task-template.md`). Na 3: o desempate da versão precisa das quatro
contagens, não de duas iguais.

## Fora do escopo desta tarefa

O PDF (4.0); o `404` do código antigo na leitura (5.0); o alcance dos convocados (9.0). O alcance da §6 nasce aqui: a 4.0,
a 5.0 e a 6.0 o reaproveitam.

## Divergências resolvidas nesta tarefa

| Divergência | Motivo | Onde está na spec |
|---|---|---|

## Mutações

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
