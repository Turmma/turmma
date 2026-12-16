# Tarefa 2.0 — A suspensão da Turmma vale em todo pedido e em toda execução

**Funcionalidade:** agentes · **Depende de:** 1.0
**Subagentes obrigatórios:** `conformidade-reviewer`, `tenancy-guardian`, `infra-guardian`
**Porte:** grande

## Objetivo

Os leitores diretos da suspensão passam pela porta: a Governança, o `GET /v1/time` e a classificação (o `reclassificar`, o comando, a
rotina das 19h e a extração do PDF). Com a suspensão da Turmma, na escola ou em todas, o pedido novo recusa `FUNCAO_SUSPENSA`, a
execução da fila falha sem chamar o modelo, a que já roda termina, e os efeitos da suspensão da coordenação valem igual (RF12).

## Contexto necessário

- `techspec.md` §5 "Suspensão" item 3, §6, §7b (a D36)
- `prd.md` RF8, RF9, RF12, §6 (as regras 3 e 4), §7 (o Tutor suspenso às 10h)
- `cenarios.md` §2 (RF8 linhas 1 a 5, RF9, RF12), §3 (linha 1)
- `.claude/rules/10` (item 3), `70` (itens 3 e 4), `80` (item 4)
- Código: `apps/api/src/governanca/governanca.repository.ts:246` (`suspensoesVigentes`, sai) e `governanca.service.ts:75`;
  `apps/api/src/assistente/suspensoes-da-escola.repository.ts` (sai) e `time.service.ts:17`;
  `packages/core/src/material/agendamento-da-classificacao.repository.ts:77` (`funcaoEstaAtiva`) e quem o chama
  (`apps/api/src/material/material.service.ts:618`, `apps/api/src/ops/reclassificar-escola.ts:92`, `apps/worker/src/processors/`)
- Da 1.0: a porta já lê as duas tabelas. Aqui a suspensão da Turmma nasce por SQL no teste. A Governança passa a ler pela porta e
  continua mostrando só a da coordenação (campo `suspensao`) até a 5.0
- A cerca da `suspensao_de_funcao` (lida só pelo `SuspensaoRepository` e pela leitura do titular, escrita só pelo
  `GovernancaRepository`) fecha aqui, com os leitores fora

## Subtarefas

- [ ] 2.1 — A Governança lê pela porta (sai `suspensoesVigentes()`); com só a da Turmma, o campo `suspensao` fica nulo
- [ ] 2.2 — O `GET /v1/time` lê pela porta; sai `suspensoes-da-escola.repository.ts`
- [ ] 2.3 — `funcaoEstaAtiva` lê pela porta
- [ ] 2.4 — A cerca da `suspensao_de_funcao` no `architecture.test.ts`
- [ ] 2.5 — Testes: o RF12 com `describe.each` sobre a origem

## Arquivos previstos

| Arquivo | Novo ou alterado |
|---|---|
| `apps/api/src/governanca/governanca.repository.ts` | alterado |
| `apps/api/src/governanca/governanca.service.ts` | alterado |
| `apps/api/src/governanca/governanca.int.test.ts` | alterado |
| `apps/api/src/assistente/suspensoes-da-escola.repository.ts` | removido |
| `apps/api/src/assistente/time.service.ts` | alterado |
| `packages/core/src/material/agendamento-da-classificacao.repository.ts` | alterado |
| `apps/api/src/material/agendamento.int.test.ts` | alterado |
| `apps/api/test/classificacao-da-coordenacao.int.test.ts` | alterado |
| `apps/worker/test/extrair-pdf.int.test.ts` | alterado |
| `apps/api/src/artefato/ferramentas-rubrica.int.test.ts` | alterado |
| `apps/api/src/artefato/artefato.int.test.ts` | alterado |
| `apps/api/src/atividade/correcao/correcao.int.test.ts` | alterado |
| `apps/api/src/tutor/tutor.int.test.ts` | alterado |
| `apps/api/src/entrega/entrega.int.test.ts` | alterado |
| `apps/api/test/architecture.test.ts` | alterado |

## Testes que provam a regra

| Cenário | Tipo | O que prova | O que distingue | Caso |
|---|---|---|---|---|
| Turmma suspende a ferramenta em A: o `POST` de A recusa | integração | `FUNCAO_SUSPENSA`, sem execução nem consumo | B conclui o mesmo pedido | |
| a `pendente` de A, de antes da suspensão | integração | falha sem chamar o modelo | existe antes; chamadas do falso = 0 | |
| em todas: A e B recusam o `POST` e a `pendente` | integração | a global alcança toda escola | nenhuma tem linha própria | |
| classificação: `POST …/reclassificar` | integração | recusa: `funcaoEstaAtiva` lê a porta | sem linha da coordenação; nenhuma execução | |
| classificação: comando `reclassificar-escola` | integração | recusa | sem linha da coordenação | |
| classificação: rotina das 19h | integração | não agenda | a de B não segura A | |
| classificação: extração do PDF | integração | não agenda | material `pronto`, seções sem execução | |
| `GET /v1/time` com só a da Turmma | integração | `suspensa: true` pela porta | a outra função segue `false` | |
| Tutor rodando, a Turmma suspende em todas, o modelo solta | integração | o turno conclui | insert com a chamada presa, por sinal | |
| a pergunta seguinte ao Tutor | integração | `FUNCAO_SUSPENSA` | mesma turma e mesmo aluno | |
| escola criada depois da linha global | integração | o pedido dela recusa (RF9) | o id nasce depois do insert | |
| retomada a global, a mesma escola nova | integração | conclui | mesmo pedido do caso anterior | |
| RF12 por origem: o lote pendente | integração | só se rejeita | Turmma sem linha da coordenação | |
| RF12 por origem: o aprovado e o recorrigido pendente | integração | o aprovado fica; o recorrigido não se aprova | aprovado antes da suspensão | |
| RF12 por origem: assunto delicado e `atencao_humana` | integração | continuam (D36) | Tutor e sinais suspensos juntos | |
| Governança com só a da Turmma | integração | `suspensao` nulo; sem "Retomar" | mutação: `vigentes()` inteiro em `suspensao` | |
| Turmma suspende só em B: A executa | integração | isolamento (§3/82) | mesma função nas duas | |
| concorrência e log | — | não se aplicam: linhas por SQL | | |

"Por origem": `describe.each` sobre coordenação, Turmma na escola e Turmma em todas.

## Como testar

- Classificação: `apps/api/src/material/agendamento.int.test.ts › a função suspensa na escola: nenhuma execução, e a retomada volta a
  agendar; a suspensão da B não vale para a A`, com o `insert` trocado pelo da tabela nova (na escola e com `escola_id` nulo).
- Pedido e fila: `ferramentas-rubrica.int.test.ts › com a conversa e as ferramentas suspensas, o POST é FUNCAO_SUSPENSA…` e
  `artefato.int.test.ts › a função suspensa depois do 202…`.
- RF12: `describe.each(['coordenacao', 'turmma_na_escola', 'turmma_em_todas'])` sobre `correcao.int.test.ts › com a função suspensa na
  escola o lote pendente não se aprova…` e `tutor.int.test.ts › passa na frente do pacote do mês esgotado e da suspensão…`.
- Turno rodando: copie `modeloContado` de `apps/api/src/ia/execucao-interrompida.int.test.ts:244` (não é exportado), com
  `{ segurar: true }`; o `insert` entra com a chamada presa.
- Comando: `npx vitest run --project integracao apps/api/src/material/agendamento.int.test.ts`.
- Armadilha: a linha global alcança as suítes que rodam junto (veja a 1.0).

## Autoconferência

As 13 perguntas do `task-template.md`, respondidas no plano.

## Fora do escopo desta tarefa

Os endpoints da Operação (3.0, 4.0). O campo `suspensaoPelaTurmma` e o selo da Governança (5.0). O `decidir` da adaptação (6.0).

## Divergências resolvidas nesta tarefa

Por quem implementa.

## Mutações

Por quem implementa.

## Recomendações sem aplicar

Por quem implementa.
