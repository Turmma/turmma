# Tarefa 2.0 — Cada pedido abre uma conversa nova, ou continua a que o professor indicou

**Funcionalidade:** chat-e-ferramentas-professor · **Depende de:** 1.0
**Subagentes obrigatórios:** `tenancy-guardian`, `conformidade-reviewer`, `infra-guardian`
**Porte:** grande

## Objetivo

Pela API, o pedido sem `conversaId` cria uma conversa com título, e o pedido com ele continua só a própria, do ano em curso. Os turnos de uma
não entram em outra. **Só parte com a correção P3 (`esperarNaTrava`) na branch.**

## Contexto necessário

- `techspec.md` §3 (M2), §4, §5 (itens 1, 2, 6 e 7), §6, §7c, §13; `prd.md` RF1, RF4, RF5
- `cenarios.md` §1 e §2: as linhas (2.0); §4
- `.claude/rules/` 60 e 80 (itens 7 e 9)
- Código: `assistente.service.ts` (`send`, `aoGravar`), `conversa.repository.ts`, `execucao.scheduler.ts:54`,
  `telemetry/metrics.ts` (`METRICS_WITH_ESCOLA`), `docs/runbook.md:1546` (o padrão da F6f)
- `GET /assistente/conversa` fica até a 14.0

## Subtarefas

- [ ] 2.1 — `0081`: tira `thread_agente_uma_por_pessoa` e amplia o check do conteúdo, `not valid`; `0082`: `validate`
- [ ] 2.2 — `tituloDaConversa`, `conversaId?` e a resposta `{ execucaoId, conversaId }` em `shared`; `CONVERSA_DE_ANO_ENCERRADO` (409)
- [ ] 2.3 — No envio, dono e apagada antes do ano, e de novo `for update` no `aoGravar`; a resposta leva a conversa da pergunta da chave
- [ ] 2.4 — Turnos só da conversa da pergunta
- [ ] 2.5 — `assistente_conversa_reaberta_total`, rótulo só da escola; `docs/infra.md`
- [ ] 2.6 — Runbook "Voltar o código depois da F7 (rollback)": lista, passos 1, 5 e 6, conferência e roll-forward, rodados por `volta-da-f7.int.test.ts` (extraia `blocoDoRunbook`, `TODO.md:485`)
- [ ] 2.7 — `mvp-tables.int.test.ts:885` e `professor-semana-painel.spec.ts:80-82`, que contam com uma thread só
- [ ] 2.8 — Testes

## Arquivos previstos

|Arquivo|Novo ou alterado|
|---|---|
|`packages/core/drizzle/0081_varias_conversas.sql`|novo|
|`packages/core/drizzle/0082_valida_conteudo_da_mensagem.sql`|novo|
|`packages/core/drizzle/meta/`|alterado|
|`packages/core/src/db/schema/`|alterado|
|`packages/core/src/db/migracao-conversas.int.test.ts`|alterado|
|`packages/core/src/telemetry/metrics.ts`|alterado|
|`packages/shared/src/`|alterado|
|`apps/api/src/assistente/`|alterado|
|`apps/api/test/contracts.test.ts`|alterado|
|`apps/api/test/volta-da-f7.int.test.ts`|novo|
|`apps/api/test/bloco-do-runbook.ts`|novo|
|`apps/api/test/volta-da-f6f.int.test.ts`|alterado|
|`apps/api/test/volta-da-f11.int.test.ts`|alterado|
|`e2e/professor-semana-painel.spec.ts`|alterado|
|`docs/runbook.md`|alterado|
|`docs/infra.md`|alterado|
|`TODO.md`|alterado|

## Testes que provam a regra

|Cenário|Tipo|O que prova|O que distingue|Caso|
|---|---|---|---|---|
|M2: índice único|migration|duas threads da mesma pessoa e ano entram|mesmo dono, ano e agente||
|M2: check do conteúdo|migration|aceita `artefato_gerado` do agente, recusa do usuário; validado|os dois autores||
|RF1: dois envios sem id|integração|duas threads, cada uma com seu título|pedidos diferentes||
|RF1: custo do título|integração|uma chamada ao falso por envio|contagem do falso||
|RF1: `tituloDaConversa`, corte|unidade|`.`, `?`, `!`, quebra; 44; espaços; palavra de 60|44 e 45 letras; um caso por sinal||
|RF1: `tituloDaConversa`, começo vazio|unidade|pula o vazio; "..." e "?!" dão o padrão|"?⏎plano de aula"||
|RF1: envio de "..."|integração|`202` com o título padrão|título derivado vazio||
|Envio com `conversaId`|integração|grava só nela|id da conversa mais antiga||
|RF1: turnos|integração|o falso recebe só os de B|turno em A||
|RF1: D55 por conversa|integração|texto colado em A não fecha B|mesmo pedido em B||
|RF1: reenvio da chave|integração|mesma `conversaId`, uma thread|sem `conversaId` no reenvio||
|§2: dois envios, mesma chave|concorrência|uma thread, mesma resposta|o primeiro preso na trava||
|RF4: ano encerrado|integração|409, sem execução|conversa da própria professora||
|RF4: sem ano, com e sem id|integração|409 e `NAO_ENCONTRADO`|nenhum ano aberto||
|RF5: colega, coordenação, escola B|isolamento|`NAO_ENCONTRADO`, sem execução|um caso por pessoa||
|RF5: conversa alheia de ano encerrado|isolamento|nunca 409|as três pessoas||
|D9: suspensa|permissão|o envio recusa, nada gravado|com `conversaId`||
|D64: reaberta|integração|sobe só com última mensagem de outro dia|23h30 e 0h30 de São Paulo; nova; mesmo dia||
|D64: rótulo|integração|só a escola|chaves exatas do ponto||
|Log do envio|integração|ids, nunca título nem texto|palavra sentinela no pedido||
|§4: volta, passos 1 e 5|integração|apagada sai; uma thread por pessoa, mensagens em ordem|três conversas, duas pessoas||
|§4: código de antes|integração|consultas antigas leem; insert sem `titulo` passa|consultas fixadas no teste||
|§4: conferência|integração|dá 0 depois, e não antes|contagem nas duas pontas||
|§4: roll-forward|integração|tira o índice, recalcula `atualizada_em`|mensagem gravada depois da volta||

## Como testar

- **Envio:** `apps/api/src/assistente/assistente.int.test.ts › a mesma chave de envio duas vezes ao mesmo tempo…` e `a colega da mesma escola, a professora de outra escola e a coordenação…`.
- **Quebram e mudam:** os casos em :145, :505, :538, :673 e :714 contam com a thread única; passam o `conversaId`. `mvp-tables.int.test.ts` :885 afirma o índice.
- **Corrida:** `apps/api/src/artefato/discursiva-a-mao.int.test.ts › clique duplo: dois POST a-mao…`, com `Promise.race`; depende da correção do `esperarNaTrava` (`TODO.md:492`).
- **Volta:** `apps/api/test/volta-da-f6f.int.test.ts › a lista traz primeiro a aprovada…`; extraia `blocoDoRunbook` (`TODO.md:485`).
- **Métrica:** `MedidorDeTeste` (`tools/testes/metricas.ts`).
- **Comando:** `npx vitest run --project integracao <arquivo>`.
- **Armadilha:** o índice sai no `afterAll`, mesmo com falha.

## Autoconferência

As 13 perguntas do `task-template.md`, respondidas no plano.

## Fora do escopo desta tarefa

A lista e a leitura por id (12.0). PATCH e DELETE (3.0). `conversaId` no gerar (4.0). Telas.

## Divergências resolvidas nesta tarefa

Por quem implementa.

## Mutações

Por quem implementa.

## Recomendações sem aplicar

Por quem implementa.
