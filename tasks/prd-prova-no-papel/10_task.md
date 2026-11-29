# Tarefa 10.0 — As rotas do aluno ficam mudas até a aprovação, e depois mostram o resultado sem versão nem origem

**Funcionalidade:** prova-no-papel · **Depende de:** 7.0
**Subagentes obrigatórios:** `tenancy-guardian`, `privacy-guardian`, `conformidade-reviewer`
**Porte:** grande

## Objetivo

Na prova no papel, o aluno não começa, não responde e não vê leitura antes do lote aprovado; aprovado, `prova` e
`meu-diagnostico` mostram o resultado na ordem do caderno dele, com a anulada, sem `versao` nem origem.

## Contexto necessário

- `techspec.md` §4 (`prova`, `meu-diagnostico`), §7b (inteira)
- `prd.md` RF17
- `cenarios.md` §1 RF17 (as linhas de API), c:24 (diagnóstico), c:54 (rota)
- `apps/api/src/atividade/minha-atividade/`: `minha-atividade.service.ts` (`#emAndamento`, a lista, a `situacao`)

## Subtarefas

- [ ] 10.1 — `comecar` recusa no papel (erro do serviço, antes do gatilho); `tempo`, `respostas/:questao`, `enviar` e
  `saidas-da-aba` sempre como a prova não começada; `prova` até o lote aprovado
- [ ] 10.2 — A lista: `respondidas` 0, sem `iniciadaEm` nem `enviadaEm`, `situacao` pelo estado da aplicação
- [ ] 10.3 — Aprovado: `prova` como a online corrigida (ordem do caderno; `respostas` só com letra); `modo` nos dois ramos,
  `janela` no `comecou: true`; `meu-diagnostico` com `anulada: true`
- [ ] 10.4 — Testes

## Arquivos previstos

| Arquivo | Novo ou alterado |
|---|---|
| `apps/api/src/atividade/minha-atividade/minha-atividade.service.ts`, `apps/api/src/atividade/minha-atividade/minha-atividade.repository.ts`, `apps/api/src/atividade/minha-atividade/minha-atividade.controller.ts` | alterados |
| `apps/api/src/atividade/minha-atividade/saida-da-aba.repository.ts` | alterado |
| `apps/api/src/atividade/prova-no-papel/prova-no-papel-aluno.int.test.ts` | novo |
| `apps/api/test/contracts.test.ts` | alterado |

## Testes que provam a regra

| Cenário | Tipo | O que prova | O que distingue | Caso |
|---|---|---|---|---|
| lida e não aprovada, aberta | integração | `prova` como não começada | — | |
| encerrada com lote pendente | integração | idem | — | |
| aprovada: `prova` `200` na ordem do caderno | integração | — | versão ≠ ordem original | |
| aprovada: `respostas` só com a letra | integração | branco e anulada fora | letra, branco e anulada no mesmo aluno | |
| aprovada: sem `versao` nem origem | integração | — | — | |
| `modo` nos dois ramos; `janela` no `comecou: true` | integração | — | — | |
| aprovada com `tempo.envio` `papel` passa por `provaOnlineResponseSchema` | integração | — | — | |
| `tempo` antes e depois da aprovação | integração | como não começada, um caso cada | — | |
| `respostas/:questao` antes e depois | integração | recusada, um caso cada | — | |
| `enviar` antes e depois | integração | recusado, um caso cada | — | |
| `saidas-da-aba` antes e depois | integração | recusada, nada contado | — | |
| `comecar` | integração | recusado pelo serviço | o código do serviço, não o erro do gatilho | |
| depois da aprovação: o lido `com_diagnostico`, o ausente `encerrada` | integração | um caso cada | — | |
| `prova` do ausente | integração | como não começada | — | |
| antes: `respondidas` 0, sem `iniciadaEm` nem `enviadaEm` | integração | — | aluno lido com 20 respostas | |
| antes: aberta e lida `para_fazer`; encerrada, lido e ausente, `encerrada` | integração | um caso cada | — | |
| `meu-diagnostico` sem `versao` nem `origem` | integração | — | — | |
| `meu-diagnostico`: a anulada `anulada: true`, errada | integração | não "em branco" | branco e anulada no mesmo aluno | |
| `meu-diagnostico` sem `ordem`, `gabarito`, `explicacao` | integração | DTO | — | |
| aluno de outra turma da escola | integração | a prova no papel não aparece na lista dele | — | |

## Como testar

- `apps/api/src/atividade/prova-online-aluno.int.test.ts › antes de abre_em e depois de fecha_em é PROVA_FORA_DA_JANELA…`
  (o molde das rotas do aluno), com a prova lida pela rota da 5.0 e aprovada por `aprovarOLote`
- Contrato: `apps/api/test/contracts.test.ts`, perto da linha 319
- `npx vitest run --project integracao apps/api/src/atividade/prova-no-papel/prova-no-papel-aluno.int.test.ts`

## Autoconferência

As perguntas do modelo (`.claude/skills/criar-tasks/task-template.md`). Na 4: o `comecar` cai no gatilho da 1.0 se o serviço
não recusar antes; o teste lê o código de erro.

## Fora do escopo desta tarefa

A tela do aluno (18.0): ela lê `modo` e não chama `comecar` no papel.

## Divergências resolvidas nesta tarefa

| Divergência | Motivo | Onde está na spec |
|---|---|---|

## Mutações

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
