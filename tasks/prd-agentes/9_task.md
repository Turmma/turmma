# Tarefa 9.0 — A execução da fila para no limite, sem adiar, e conta o que já gastou

**Funcionalidade:** agentes · **Depende de:** 8.0
**Subagentes obrigatórios:** `infra-guardian`, `conformidade-reviewer`, `tenancy-guardian`, `llm-integrator`
**Porte:** grande

## Objetivo

A execução cortada termina `falhou LIMITE_DA_EXECUCAO`, definitiva também no lote; a reentrega e o lote que volta de `pendente`
contam o que a execução já gastou; o que saiu antes do corte fica no consumo; o `GET /v1/execucoes/:id` devolve o código em toda
superfície; a pergunta cortada não conta no freio nem no pacote; o pior caminho de cada tarefa conclui; e
`ia.execucao.no_limite` soma uma vez por execução cortada.

## Contexto necessário

- `techspec.md` §5 "Limite" itens 4, 5 e 6, §7b, §7c (todas as linhas da tabela, menos "Corridas"), §13 (o primeiro risco)
- `prd.md` RF2 (o lote), RF3, RF4, RF5, RF6 (a API e o freio), §7 (a classificação à noite; o turno do Tutor na aula)
- `cenarios.md` §1 (RF2 no lote, RF3 da reentrega, RF4 de integração, RF5, RF6 de API e freio, PRD §7, RF7 do contador, §7c)
- `.claude/rules/80` (itens 7, 9, 10, 11), `30` (itens 4 e 8), `70` (item 4; D36)
- Código: `apps/api/src/ia/execucao.processor.ts` (o docblock de `:77` a `:92`, o log de `:287`, o adiamento de `:337`);
  `apps/api/src/ia/metricas-da-execucao.ts`; `apps/api/src/ia/orcamento.repository.ts` (`trocas`, que exclui `falhou`);
  `packages/shared/src/time/execucao.ts:148` (`execucaoResponseSchema`); `infra/k6/justica-entre-escolas.js`
- Da 8.0: o gateway já lança o código e lê o gasto; aqui é o processador, a bancada e a medida

## Subtarefas

- [ ] 9.1 — O processador grava `falhou LIMITE_DA_EXECUCAO`, definitivo também no lote (sem adiar); a classificação soma
  `falhas_seguidas`; `ia.execucao.no_limite{escola,tarefa}` só quando o `update` devolve a linha; o log só com ids
- [ ] 9.2 — `execucaoResponseSchema` aceita o código; a ferramenta, a proposta, o Tutor e o Analista o devolvem como `falhou`
- [ ] 9.3 — A bancada `FilaDeIa` aceita uma tarefa de teste com `limiteDaExecucao` próprio
- [ ] 9.4 — `docs/runbook.md`, "Voltar o código depois da 9.0 (rollback)": o esquema antigo recusa o código; com o caso que o prova
- [ ] 9.5 — A carga `infra/k6/justica-entre-escolas.js`, `FASE=sala` e `FASE=reserva`: zero `LIMITE_DA_EXECUCAO` no banco e o p95 do
  turno contra a base (a §7c a pôs "na tarefa do gateway": esta é a que fecha o caminho do gateway ao banco)
- [ ] 9.6 — Testes

## Arquivos previstos

| Arquivo | Novo ou alterado |
|---|---|
| `apps/api/src/ia/execucao.processor.ts` | alterado |
| `apps/api/src/ia/metricas-da-execucao.ts` | alterado |
| `apps/api/src/ia/limite-da-execucao.int.test.ts` | novo |
| `apps/api/src/ia/execucao-interrompida.int.test.ts` | alterado |
| `apps/api/src/ia/orcamento-teto.int.test.ts` | alterado |
| `apps/api/test/fila-de-ia.fixture.ts` | alterado |
| `apps/api/src/material/classificacao.int.test.ts` | alterado |
| `apps/api/src/tutor/tutor.int.test.ts` | alterado |
| `apps/api/src/governanca/analista.int.test.ts` | alterado |
| `packages/shared/src/time/execucao.ts` | alterado |
| `packages/shared/src/time/execucao.test.ts` | alterado |
| `infra/k6/justica-entre-escolas.js` | alterado |
| `docs/runbook.md` | alterado |

## Testes que provam a regra

| Cenário | Tipo | O que prova | O que distingue | Caso |
|---|---|---|---|---|
| corte sem chamada no lote | integração | grava a linha; `falhou`, sem adiar | `IA_INDISPONIVEL` adia; `ia.lote.adiado` não soma | |
| o job do corte | integração | não volta à fila | | |
| reentrega depois da segunda chamada recusada | integração | só uma sai; termina no limite | limite 3 injetado; erro adiável | |
| pior caminho, por tarefa | integração | conclui | passos 5 reprova | |
| Tutor `assunto_delicado` no pior caminho | integração | conclui e grava `atencao_humana` | | |
| cortada na terceira chamada | integração | as duas linhas, com custo | | |
| as duas linhas no orçamento do mês | integração | entram na soma | | |
| `GET /v1/execucoes/:id`, ferramenta cortada | integração | `LIMITE_DA_EXECUCAO` | não `ERRO_INTERNO` | |
| o mesmo, na proposta | integração | idem | | |
| o mesmo, no turno do Tutor | integração | idem | | |
| o mesmo, no resumo do Analista | integração | idem | | |
| `execucaoResponseSchema` com o código | unidade | aceita | | |
| pedido novo depois do corte | integração | outro `execucaoId`, conclui | a mesma chave devolve a cortada | |
| freio em 1: a cortada e uma nova | integração | a nova é aceita | | |
| pacote da turma no limite menos um | integração | a cortada não consome | | |
| classificação cortada | integração | a seção fica sem classificação | | |
| classificação cortada, `falhas_seguidas` | integração | + 1 em cada seção | a de outra execução não soma | |
| duas entregas; a primeira cortada perde o `update` | integração | contador `ia.execucao.no_limite` = 0 | ordem pelo sinal do falso | |
| o corte que vence | integração | contador + 1, com escola e tarefa | | |
| log do corte | integração | só ids e códigos | | |
| volta depois da 9.0: esquema anterior | unidade | recusa a cortada | caracterização antes da mudança, com hash | |
| volta: bloco de SQL, se houver | integração | depois dele, o esquema anterior aceita | | |
| veredito da carga | unidade | um corte reprova; zero passa | | |
| [C] `--so=sala` e `--so=reserva` | carga | zero cortes; p95 do turno contra a base | "Caso": comando, data, números, máquina | |
| não se aplica | — | isolamento: `daExecucao` (8.0) | | |

## Como testar

- Lote e reentrega: `apps/api/src/ia/orcamento-teto.int.test.ts` (a bancada `FilaDeIa`, `entregarDeNovo`, o relógio) e
  `execucao-interrompida.int.test.ts › duplicada em corrida: a segunda entrega acha \`rodando\` e encerra…` (l. 360, com
  `modeloContado(fila, { segurar: true })`), que é o molde do contador com corrida.
- Classificação: `apps/api/src/material/classificacao.int.test.ts › a recusa de soberania é definitiva: \`falhou\` na hora, sem adiar e
  sem somar \`falhas_seguidas\`` (aqui soma).
- Freio: `execucao-interrompida.int.test.ts › fora do freio: a linha estimada não leva o aluno, e a pergunta da execução interrompida não
  conta no dia`.
- Comando: `npx vitest run --project integracao apps/api/src/ia/limite-da-execucao.int.test.ts`.
- Carga: `docs/runbook.md`, "Quando a carga vale como registro"; a coluna "Caso" leva o comando, a data, os números e a máquina.
- Armadilha: o lote que volta a `pendente` precisa de um erro adiável de verdade (5xx ou prazo, não `sem_vaga`), como o `cenarios.md` diz.

## Autoconferência

As 13 perguntas do `task-template.md`, respondidas no plano.

## Fora do escopo desta tarefa

A contagem e o alerta da Operação (10.0). As mensagens nas telas (11.0).

## Divergências resolvidas nesta tarefa

Por quem implementa.

## Mutações

Por quem implementa.

## Recomendações sem aplicar

Por quem implementa.
