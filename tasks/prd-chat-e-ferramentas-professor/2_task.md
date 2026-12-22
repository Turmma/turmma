# Tarefa 2.0 — Cada pedido abre uma conversa nova, ou continua a que o professor indicou

**Funcionalidade:** chat-e-ferramentas-professor · **Depende de:** 1.0
**Subagentes obrigatórios:** `tenancy-guardian`, `conformidade-reviewer`, `infra-guardian`, `frontend-reviewer`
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

- [x] 2.1 — `0081`: tira `thread_agente_uma_por_pessoa` e amplia o check do conteúdo, `not valid`; `0082`: `validate`
- [x] 2.2 — `tituloDaConversa`, `conversaId?` e a resposta `{ execucaoId, conversaId }` em `shared`; `CONVERSA_DE_ANO_ENCERRADO` (409)
- [x] 2.3 — No envio, dono e apagada antes do ano, e de novo `for update` no `aoGravar`; a resposta leva a conversa da pergunta da chave
- [x] 2.4 — Turnos só da conversa da pergunta
- [x] 2.5 — `assistente_conversa_reaberta_total`, rótulo só da escola; `docs/infra.md`
- [x] 2.6 — Runbook "Voltar o código depois da F7 (rollback)": lista, passos 1, 5 e 6, conferência e roll-forward, rodados por `volta-da-f7.int.test.ts` (extraia `blocoDoRunbook`, `TODO.md:485`)
- [x] 2.7 — `mvp-tables.int.test.ts:885` e `professor-semana-painel.spec.ts:80-82`, que contam com uma thread só
- [x] 2.8 — Testes
- [x] 2.9 — A web até a 5.0 (`techspec.md` §9, "Até a 5.0"): o contrato do `202`, o `conversaId?` no `GET /assistente/conversa` e no envio da Conversa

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
|`apps/web/src/areas/professor/assistente/`|alterado|
|`apps/web/src/areas/professor/inicio/Home.test.tsx`|alterado|
|`e2e/support/assistente.ts`|alterado|
|`docs/mvp-contratos.md`|alterado|
|`e2e/professor-semana-painel.spec.ts`|alterado|
|`docs/runbook.md`|alterado|
|`docs/infra.md`|alterado|
|`TODO.md`|alterado|
|`apps/api/src/app.module.ts`|alterado|
|`apps/api/test/volta-da-9-0.int.test.ts`|alterado|
|`apps/web/src/paths.ts`|alterado|
|`infra/grafana/paineis/fundacao.json`|alterado|
|`infra/test/metricas.int.test.ts`|alterado|
|`packages/core/src/error/domain.exception.ts`|alterado|
|`packages/core/src/telemetry/metrics.test.ts`|alterado|
|`tools/testes/metricas.ts`|alterado|

## Testes que provam a regra

|Cenário|Tipo|O que prova|O que distingue|Caso|
|---|---|---|---|---|
|M2: índice único|migration|duas threads da mesma pessoa e ano entram|mesmo dono, ano e agente|`migracao-conversas.int` › "a mesma pessoa passa a ter duas threads…"|
|M2: check do conteúdo|migration|aceita `artefato_gerado` do agente, recusa do usuário; validado|os dois autores|`migracao-conversas.int` › "o check do conteúdo aceita `artefato_gerado` do agente…"|
|RF1: dois envios sem id|integração|duas threads, cada uma com seu título|pedidos diferentes|`assistente.int` › "dois envios sem `conversaId` criam duas conversas…"|
|RF1: custo do título|integração|uma chamada ao falso por envio|contagem do falso|`assistente.int` › "o título não custa chamada de modelo…"|
|RF1: `tituloDaConversa`, corte|unidade|`.`, `?`, `!`, quebra; 44; espaços; palavra de 60|44 e 45 letras; um caso por sinal|`shared assistente.test` › "é a primeira frase do pedido…"; `shared assistente.test` › "passando de 44 letras…"|
|RF1: `tituloDaConversa`, começo vazio|unidade|pula o vazio; "..." e "?!" dão o padrão|"?⏎plano de aula"|`shared assistente.test` › "começo vazio é pulado…"|
|RF1: envio de "..."|integração|`202` com o título padrão|título derivado vazio|`assistente.int` › "o pedido "..." é aceito…"|
|Envio com `conversaId`|integração|grava só nela|id da conversa mais antiga|`assistente.int` › "com o `conversaId` da conversa mais antiga…"|
|RF1: turnos|integração|o falso recebe só os de B|turno em A|`assistente.int` › "os turnos que vão ao modelo são só os da conversa indicada…"|
|RF1: D55 por conversa|integração|texto colado em A não fecha B|mesmo pedido em B|`assistente.int` › "o texto colado numa conversa não faz a outra recusar…"|
|RF1: reenvio da chave|integração|mesma `conversaId`, uma thread|sem `conversaId` no reenvio|`assistente.int` › "o reenvio da chave, com ou sem `conversaId`…"; `assistente.int` › "o reenvio da chave cuja conversa foi apagada…"|
|§2: dois envios, mesma chave|concorrência|uma thread, mesma resposta|o primeiro preso na trava|`assistente.int` › "dois envios sem `conversaId` com a mesma chave ao mesmo tempo…"|
|RF4: ano encerrado|integração|409, sem execução|conversa da própria professora|`assistente.int` › "a conversa de um ano encerrado…"|
|RF4: sem ano, com e sem id|integração|409 e `NAO_ENCONTRADO`|nenhum ano aberto|`assistente.int` › "escola sem ano em curso…"|
|RF5: colega, coordenação, escola B|isolamento|`NAO_ENCONTRADO`, sem execução|um caso por pessoa|`assistente.int` › "a conversa do ano em curso de outra pessoa…"; `assistente.int` › "o id que não é conversa do Assistente dela…"|
|RF5: conversa alheia de ano encerrado|isolamento|nunca 409|as três pessoas|`assistente.int` › "a conversa de um ano encerrado de outra pessoa…"|
|D9: suspensa|permissão|o envio recusa, nada gravado|com `conversaId`|`assistente.int` › "com a conversa suspensa, o envio que indica a conversa também é recusado…"|
|D64: reaberta|integração|sobe só com última mensagem de outro dia|23h30 e 0h30 de São Paulo; nova; mesmo dia|`assistente.int` › "conta a conversa retomada em outro dia de São Paulo…"|
|D64: rótulo|integração|só a escola|chaves exatas do ponto|`assistente.int` › "conta a conversa retomada em outro dia de São Paulo…"|
|Log do envio|integração|ids, nunca título nem texto|palavra sentinela no pedido|`assistente.int` › "o log do envio leva os ids…"|
|Web: envio de Início|unidade|sem `conversaId`|corpo do `POST`|`Home.test` › "o pedido do Início vai sem `conversaId`…"|
|Web: envio da Conversa|unidade|o id do `GET`|corpo do `POST`|`Conversa.test` › "o pedido escrito na conversa leva o `conversaId`…"; `Conversa.test` › "o `202` de um pedido que já não é o da tela…"|
|Web: "Só conversar" antes da releitura|unidade|o id do `202`|`GET` em cache com outro id|`Conversa.test` › ""Só conversar" antes de a conversa ser relida…"|
|§4: volta, passos 1 e 5|integração|apagada sai; uma thread por pessoa, mensagens em ordem|três conversas, duas pessoas|`volta-da-f7.int` › "a lista conta por escola; o bloco apaga a apagada…"|
|§4: código de antes|integração|consultas antigas leem; insert sem `titulo` passa|consultas fixadas no teste|`volta-da-f7.int` › "a lista conta por escola; o bloco apaga a apagada…"|
|§4: conferência|integração|dá 0 depois, e não antes|contagem nas duas pontas|`volta-da-f7.int` › "a lista conta por escola; o bloco apaga a apagada…"|
|§4: roll-forward|integração|tira o índice, recalcula `atualizada_em`|mensagem gravada depois da volta|`volta-da-f7.int` › "o roll-forward tira o índice único…"|
|RF1: até a 5.0, pedido do Início sozinho|unidade|não mostra a conversa anterior nem "Ver mensagens anteriores"; o seguinte vai para a do ciclo, ou sem `conversaId`|`GET` com outra conversa; execução falhada e envio recusado|`Conversa.test` › "o pedido do Início cuja execução falha…"; `Conversa.test` › "o pedido do Início recusado antes do `202`…"|
|RF1: até a 5.0, "Tentar de novo"|unidade|execução falha leva o `conversaId`, chave nova; envio não aceito repete igual|as duas falhas|`Conversa.test` › ""Tentar de novo" depois de a execução falhar…"|
|§2: apagar no meio do envio|concorrência|o apagar espera o envio terminar|`Promise.race` entre a espera e o apagar|`assistente.int` › "a gravação segura a conversa até o fim…"|
|D64: envio desfeito|integração|não conta; o reenvio da chave também não|escrita que falha depois da releitura|`assistente.int` › "o envio desfeito não conta…"|
|Duas disciplinas na mesma conversa|integração|a pergunta grava a disciplina nova, na mesma conversa|professora de Química e Física|`assistente.int` › "a professora de duas disciplinas…"|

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

A lista e a leitura por id (12.0). PATCH e DELETE (3.0). `conversaId` no gerar (4.0). Telas, fora a 2.9: endereço, estados e textos são da 5.0.

## Divergências resolvidas nesta tarefa

| Divergência | Motivo | Onde está na spec |
|---|---|---|
| A 2.0 leva o mínimo da web, provisório até a 5.0: o `202` do envio traz o `conversaId`, o Início abre conversa nova, e a Conversa e o "Só conversar" enviam o da conversa à vista (subtarefa 2.9) | sem isso, cada envio da Conversa abriria uma conversa nova entre a 2.0 e a 5.0 (triagem do Arquiteto, saída A) | `techspec.md` §4, §7c e §9 ("Até a 5.0"); `cenarios.md` §1 (RF1) |
| `professor-semana-painel.spec.ts` não mudou (subtarefa 2.7) | ele conta as threads da escola antes e depois do "Preparar", e a conta segue valendo com várias por pessoa; passou sem mudança | `techspec.md` §13; `cenarios.md`: não descreve |

## Medida

`anteriores` de uma conversa de 30 mensagens, numa escola com 200 conversas e 6.000 mensagens inseridas **depois** do `analyze` (100 escolas e 300.000 mensagens já analisadas), em cópias `like … including all` de `thread_agente` e `mensagem_agente`, numa transação desfeita no fim, no Postgres do compose de teste:

| Estatística | Índice da mensagem | Buffers | Linhas descartadas pelo filtro |
|---|---|---|---|
| sem a escola | `(escola_id, id)`, de trás para a frente | 217 | 5.970 |
| com a escola (`analyze` depois de inserir) | `(escola_id, thread_id, id)` | 7 | 0 |

Para repetir: criar as duas cópias, inserir `uuidv7()` por escola como acima, e rodar `explain (analyze, buffers)` com a consulta do repository (`thread_id = (select id from thread_agente where escola, ano, usuário, agente, apagada_em is null, id)`, `order by id desc limit 51`). Ficou no `TODO.md`, para a 12.0.

## Mutações

`--faltando`: 11 linhas (74 blocos, 10 motivos). `--alternativas`: nada sem bloco. Os motivos:

- `eq(threadAgente.escolaId, escolaId)`, em `#exigirDono` e `anteriores` (o de `propria` tem bloco): o `usuario` é por escola e o id da thread é único; nenhum caso distingue (defesa em profundidade, Tech Spec §6).
- `eq(threadAgente.anoLetivoId, anoLetivoId)` em `#exigirDono` e em `anteriores`: o envio confere o ano antes (`exigirDoAnoEmCurso`), e a FK `(escola, ano, thread)` e o filtro do ano na mensagem barram a de outro ano.
- `ciclo?.etapa === 'falhou'`, no `retryDoPedido` (`Conversa.tsx`): guarda de tipo; o botão só existe com o pedido falho.
- `aceita !== undefined &&`, no `conversaDoCiclo`: guarda de tipo; sem o `202` não há chave nem conversa a comparar.
- `conversaId === undefined ? [] :` (a leitura sem conversa) e `pergunta === undefined ||` (o reenvio): guardas de tipo; sem conversa não há o que consultar, e nenhuma rota deixa a execução da chave sem pergunta.
- `conversa.data === undefined ? [] :` (`todas`): guarda de tipo, a mesma linha de antes com outro nome.
- `Conversa.tsx`, o termo `conversa.hasNextPage` e o `pendente?.erro !== undefined`: condições de antes desta tarefa; a linha mudou no `!outraConversa`, que tem bloco, e no botão, que tem bloco.
- `if (nova === undefined)`: o `insert` sem `on conflict` sempre devolve a linha.
- `desligada={suspensa || cartaoOcupaATela}`, o termo `cartaoOcupaATela`: a linha mudou só no `start`; a regra é de antes desta tarefa.
- `conversa.ts`, os dois `conversaId: z.uuid().optional()`: são duas linhas iguais, que o bloco não distingue; o do pedido é provado por `assistente.test.ts` (o `parse` com `conversaId`) e o da leitura por `contracts.test.ts`.
- `mensagem-agente.ts`, o check do drizzle: o banco nasce da migration `0081`, onde estão os blocos; o schema em TypeScript não é executado.
- `0081_varias_conversas.sql`, o `NOT VALID`: só muda o tempo em que a tabela fica travada durante a migration. O estado final é o mesmo com ou sem ele, porque a `0082` valida o check.

```mutacao
arquivo: apps/api/src/assistente/assistente.service.ts
teste: apps/api/src/assistente/assistente.int.test.ts › a conversa apagada entre a primeira conferência e a gravação não recebe a pergunta, e nenhuma execução nasce
- if (conversa === undefined) throw new DomainException(ErrorCode.NAO_ENCONTRADO)
```

```mutacao
arquivo: apps/api/src/assistente/assistente.service.ts
teste: apps/api/src/assistente/assistente.int.test.ts › a conversa de um ano encerrado é CONVERSA_DE_ANO_ENCERRADO, sem execução nem mensagem
- if (conversa.anoLetivoId !== currentContext()?.anoLetivoId) throw new DomainException(ErrorCode.CONVERSA_DE_ANO_ENCERRADO)
```

```mutacao
arquivo: apps/api/src/assistente/assistente.service.ts
teste: apps/api/src/assistente/assistente.int.test.ts › a leitura traz só as mensagens da conversa B, nenhuma da A, da E ou da apagada, e diz o id dela
- return conversaDoAssistenteResponseSchema.parse({ ...(conversaId === undefined ? {} : { conversaId }), mensagens: pagina.reverse().map(paraATela), ...(anterior === undefined ? {} : { anterior }) })
+ return conversaDoAssistenteResponseSchema.parse({ mensagens: pagina.reverse().map(paraATela), ...(anterior === undefined ? {} : { anterior }) })
```

```mutacao
arquivo: apps/api/src/assistente/assistente.service.ts
teste: apps/api/src/assistente/assistente.int.test.ts › o reenvio da chave cuja conversa foi apagada é NAO_ENCONTRADO, sem gravar nada
- if (pergunta === undefined || (await conversas.propria(pergunta.threadId)) === undefined) throw new DomainException(ErrorCode.NAO_ENCONTRADO)
+ if (pergunta === undefined) throw new DomainException(ErrorCode.NAO_ENCONTRADO)
```

```mutacao
arquivo: apps/api/src/assistente/assistente.service.ts
teste: apps/api/src/assistente/assistente.int.test.ts › escola sem ano em curso: com o `conversaId` da própria conversa, CONVERSA_DE_ANO_ENCERRADO; sem ele, NAO_ENCONTRADO
- if (indicada !== undefined) await exigirDoAnoEmCurso(new ConversaRepository(this.banco), indicada)
```

```mutacao
arquivo: apps/api/src/assistente/assistente.service.ts
teste: apps/api/src/assistente/assistente.int.test.ts › com o `conversaId` da conversa mais antiga, o envio grava só nela, responde o id dela e nenhuma thread nasce
- if (indicada === undefined) gravadaEm = await conversas.create(tituloDaConversa(pedido.texto))
+ if (indicada !== ''.concat('x')) gravadaEm = await conversas.create(tituloDaConversa(pedido.texto))
```

```mutacao
arquivo: apps/api/src/assistente/assistente.service.ts
teste: apps/api/src/assistente/assistente.int.test.ts › dois envios sem `conversaId` criam duas conversas, cada uma com o título tirado do seu pedido
- if (indicada === undefined) gravadaEm = await conversas.create(tituloDaConversa(pedido.texto))
+ if (indicada === undefined) gravadaEm = await conversas.create(pedido.texto.slice(0, 80))
```

```mutacao
arquivo: apps/api/src/assistente/assistente.service.ts
teste: apps/api/src/assistente/assistente.int.test.ts › conta a conversa retomada em outro dia de São Paulo, só com a escola no rótulo; a nova e a do mesmo dia não contam
- if (reaberta) this.#reabertas.add(1, { [ROTULO_ESCOLA]: requireEscolaId() })
+ if (indicada !== undefined) this.#reabertas.add(1, { [ROTULO_ESCOLA]: requireEscolaId() })
```

```mutacao
arquivo: apps/api/src/assistente/assistente.service.ts
teste: apps/api/src/assistente/assistente.int.test.ts › conta a conversa retomada em outro dia de São Paulo, só com a escola no rótulo; a nova e a do mesmo dia não contam
- if (reaberta) this.#reabertas.add(1, { [ROTULO_ESCOLA]: requireEscolaId() })
+ if (reaberta) this.#reabertas.add(1, { [ROTULO_ESCOLA]: requireEscolaId(), usuario_id: 'x' })
```

```mutacao
arquivo: apps/api/src/assistente/assistente.service.ts
teste: apps/api/src/assistente/assistente.int.test.ts › o reenvio da chave, com ou sem `conversaId`, devolve a conversa da pergunta, e nenhuma nasce
- return { execucaoId, conversaId: gravadaEm ?? (await this.#conversaDaChave(pedido.chaveEnvio)) }
+ return { execucaoId, conversaId: gravadaEm ?? '' }
```

```mutacao
arquivo: apps/api/src/assistente/assistente.service.ts
teste: apps/api/src/assistente/assistente.int.test.ts › dois envios sem `conversaId` com a mesma chave ao mesmo tempo: o primeiro segura a chave, e o segundo devolve a mesma conversa; há uma thread só
- const { execucaoId } = await this.agendador.agendar({
+ if (indicada === undefined) await new ConversaRepository(this.banco).create('antes da chave')
+ const { execucaoId } = await this.agendador.agendar({
```

```mutacao
arquivo: apps/api/src/app.module.ts
teste: apps/api/src/assistente/assistente.int.test.ts › conta a conversa retomada em outro dia de São Paulo, só com a escola no rótulo; a nova e a do mesmo dia não contam
- AssistenteModule.forRoot({ chaveContador: config.login.chaveContador, instancias: config.limite.instancias, logger: opcoes.logger ?? createLogger({ servico: 'api' }), ...(opcoes.medidor === undefined ? {} : { medidor: opcoes.medidor }) }),
+ AssistenteModule.forRoot({ chaveContador: config.login.chaveContador, instancias: config.limite.instancias, logger: opcoes.logger ?? createLogger({ servico: 'api' }) }),
```

```mutacao
arquivo: apps/api/src/assistente/assistente.module.ts
teste: apps/api/src/assistente/assistente.int.test.ts › conta a conversa retomada em outro dia de São Paulo, só com a escola no rótulo; a nova e a do mesmo dia não contam
- useFactory: (banco: Database, agendador: ExecucaoScheduler, limite: IaRequestRateLimit, trechos: TrechoSearch) => new AssistenteService(banco, agendador, limite, trechos, medidor ?? globalMeter()),
+ useFactory: (banco: Database, agendador: ExecucaoScheduler, limite: IaRequestRateLimit, trechos: TrechoSearch) => new AssistenteService(banco, agendador, limite, trechos, globalMeter()),
```

```mutacao
arquivo: apps/api/src/assistente/proposta.command.ts
teste: apps/api/src/assistente/assistente.int.test.ts › os turnos que vão ao modelo são só os da conversa indicada, mesmo com outra virando a mais recente entre o 202 e o `preparar`
- const turnosAnteriores = (await conversa.anteriores(pergunta.threadId, pergunta.id, TURNOS_ANTERIORES_NA_CONVERSA)).reverse().map(turnoAnterior)
+ const turnosAnteriores = (await conversa.anteriores((await conversa.conversaEmUso()) ?? '', pergunta.id, TURNOS_ANTERIORES_NA_CONVERSA)).reverse().map(turnoAnterior)
```

```mutacao
arquivo: apps/api/src/assistente/conversa.repository.ts
teste: apps/api/src/assistente/assistente.int.test.ts › a conversa do ano em curso de outra pessoa é NAO_ENCONTRADO para a colega, a coordenação e a escola B, sem execução
- .where(and(eq(threadAgente.escolaId, escolaId), eq(threadAgente.usuarioId, usuarioId), eq(threadAgente.agente, AGENTE), isNull(threadAgente.apagadaEm), eq(threadAgente.id, conversaId)))
+ .where(and(eq(threadAgente.escolaId, escolaId), eq(threadAgente.agente, AGENTE), isNull(threadAgente.apagadaEm), eq(threadAgente.id, conversaId)))
```

```mutacao
arquivo: apps/api/src/assistente/conversa.repository.ts
teste: apps/api/src/assistente/assistente.int.test.ts › o id que não é conversa do Assistente dela, inexistente ou de outro agente, é NAO_ENCONTRADO, e nunca 409 pelas conversas de um ano encerrado
- .where(and(eq(threadAgente.escolaId, escolaId), eq(threadAgente.usuarioId, usuarioId), eq(threadAgente.agente, AGENTE), isNull(threadAgente.apagadaEm), eq(threadAgente.id, conversaId)))
+ .where(and(eq(threadAgente.escolaId, escolaId), eq(threadAgente.usuarioId, usuarioId), isNull(threadAgente.apagadaEm), eq(threadAgente.id, conversaId)))
```

```mutacao
arquivo: apps/api/src/assistente/conversa.repository.ts
teste: apps/api/src/assistente/assistente.int.test.ts › a conversa apagada entre a primeira conferência e a gravação não recebe a pergunta, e nenhuma execução nasce
- .where(and(eq(threadAgente.escolaId, escolaId), eq(threadAgente.usuarioId, usuarioId), eq(threadAgente.agente, AGENTE), isNull(threadAgente.apagadaEm), eq(threadAgente.id, conversaId)))
+ .where(and(eq(threadAgente.escolaId, escolaId), eq(threadAgente.usuarioId, usuarioId), eq(threadAgente.agente, AGENTE), eq(threadAgente.id, conversaId)))
```

```mutacao
arquivo: apps/api/src/assistente/conversa.repository.ts
teste: apps/api/src/assistente/assistente.int.test.ts › o id que não é conversa do Assistente dela, inexistente ou de outro agente, é NAO_ENCONTRADO, e nunca 409 pelas conversas de um ano encerrado
- .where(and(eq(threadAgente.escolaId, escolaId), eq(threadAgente.usuarioId, usuarioId), eq(threadAgente.agente, AGENTE), isNull(threadAgente.apagadaEm), eq(threadAgente.id, conversaId)))
+ .where(and(eq(threadAgente.escolaId, escolaId), eq(threadAgente.usuarioId, usuarioId), eq(threadAgente.agente, AGENTE), isNull(threadAgente.apagadaEm)))
```

```mutacao
arquivo: apps/api/src/assistente/conversa.repository.ts
teste: apps/api/src/assistente/assistente.int.test.ts › a gravação segura a conversa até o fim: o apagar que chega no meio espera o envio terminar
- const [linha] = await (travando ? consulta.for('update') : consulta)
+ const [linha] = await consulta
```

```mutacao
arquivo: apps/api/src/assistente/conversa.repository.ts
teste: apps/api/src/assistente/assistente.int.test.ts › conta a conversa retomada em outro dia de São Paulo, só com a escola no rótulo; a nova e a do mesmo dia não contam
- .select({ anoLetivoId: threadAgente.anoLetivoId, reaberta: sql<boolean>`(${threadAgente.atualizadaEm} at time zone ${FUSO_DO_USO})::date < (now() at time zone ${FUSO_DO_USO})::date` })
+ .select({ anoLetivoId: threadAgente.anoLetivoId, reaberta: sql<boolean>`(${threadAgente.atualizadaEm} at time zone 'UTC')::date < (now() at time zone 'UTC')::date` })
```

```mutacao
arquivo: apps/api/src/assistente/conversa.repository.ts
teste: apps/api/src/assistente/assistente.int.test.ts › a data só sobe em conversa do Assistente, não apagada, de quem grava
- .where(and(eq(threadAgente.escolaId, escolaId), eq(threadAgente.anoLetivoId, anoLetivoId), eq(threadAgente.usuarioId, usuarioId), eq(threadAgente.agente, AGENTE), eq(threadAgente.id, threadId)))
+ .where(and(eq(threadAgente.escolaId, escolaId), eq(threadAgente.anoLetivoId, anoLetivoId), eq(threadAgente.agente, AGENTE), eq(threadAgente.id, threadId)))
```

```mutacao
arquivo: apps/api/src/assistente/conversa.repository.ts
teste: apps/api/src/assistente/assistente.int.test.ts › a data só sobe em conversa do Assistente, não apagada, de quem grava
- .where(and(eq(threadAgente.escolaId, escolaId), eq(threadAgente.anoLetivoId, anoLetivoId), eq(threadAgente.usuarioId, usuarioId), eq(threadAgente.agente, AGENTE), eq(threadAgente.id, threadId)))
+ .where(and(eq(threadAgente.escolaId, escolaId), eq(threadAgente.anoLetivoId, anoLetivoId), eq(threadAgente.usuarioId, usuarioId), eq(threadAgente.id, threadId)))
```

```mutacao
arquivo: apps/api/src/assistente/conversa.repository.ts
teste: apps/api/src/assistente/assistente.int.test.ts › a data só sobe em conversa do Assistente, não apagada, de quem grava
- .where(and(eq(threadAgente.escolaId, escolaId), eq(threadAgente.anoLetivoId, anoLetivoId), eq(threadAgente.usuarioId, usuarioId), eq(threadAgente.agente, AGENTE), eq(threadAgente.id, threadId)))
+ .where(and(eq(threadAgente.escolaId, escolaId), eq(threadAgente.anoLetivoId, anoLetivoId), eq(threadAgente.usuarioId, usuarioId), eq(threadAgente.agente, AGENTE)))
```

```mutacao
arquivo: apps/api/src/assistente/conversa.repository.ts
teste: apps/api/src/assistente/assistente.int.test.ts › a data só sobe em conversa do Assistente, não apagada, de quem grava
- if (linha === undefined) throw new DomainException(ErrorCode.NAO_ENCONTRADO)
```

```mutacao
arquivo: apps/api/src/assistente/conversa.repository.ts
teste: apps/api/src/assistente/assistente.int.test.ts › a `atualizada_em` não volta: a mensagem gravada depois de uma data mais nova a deixa como está
- .set({ atualizadaEm: sql`greatest(${threadAgente.atualizadaEm}, now())` })
+ .set({ atualizadaEm: sql`now()` })
```

```mutacao
arquivo: apps/api/src/assistente/conversa.repository.ts
teste: apps/api/src/assistente/assistente.int.test.ts › a conversa do ano em curso de outra pessoa é NAO_ENCONTRADO para a colega, a coordenação e a escola B, sem execução
- .where(and(eq(threadAgente.escolaId, escolaId), eq(threadAgente.anoLetivoId, anoLetivoId), eq(threadAgente.usuarioId, usuarioId), eq(threadAgente.agente, AGENTE), isNull(threadAgente.apagadaEm), eq(threadAgente.id, conversaId)))
+ .where(and(eq(threadAgente.escolaId, escolaId), eq(threadAgente.anoLetivoId, anoLetivoId), eq(threadAgente.agente, AGENTE), isNull(threadAgente.apagadaEm), eq(threadAgente.id, conversaId)))
```

```mutacao
arquivo: apps/api/src/assistente/conversa.repository.ts
teste: apps/api/src/assistente/assistente.int.test.ts › a leitura pelo id de uma conversa apagada é vazia
- .where(and(eq(threadAgente.escolaId, escolaId), eq(threadAgente.anoLetivoId, anoLetivoId), eq(threadAgente.usuarioId, usuarioId), eq(threadAgente.agente, AGENTE), isNull(threadAgente.apagadaEm), eq(threadAgente.id, conversaId)))
+ .where(and(eq(threadAgente.escolaId, escolaId), eq(threadAgente.anoLetivoId, anoLetivoId), eq(threadAgente.usuarioId, usuarioId), isNull(threadAgente.apagadaEm), eq(threadAgente.id, conversaId)))
```

```mutacao
arquivo: apps/api/src/assistente/conversa.repository.ts
teste: apps/api/src/assistente/assistente.int.test.ts › a leitura pelo id de uma conversa apagada é vazia
- .where(and(eq(threadAgente.escolaId, escolaId), eq(threadAgente.anoLetivoId, anoLetivoId), eq(threadAgente.usuarioId, usuarioId), eq(threadAgente.agente, AGENTE), isNull(threadAgente.apagadaEm), eq(threadAgente.id, conversaId)))
+ .where(and(eq(threadAgente.escolaId, escolaId), eq(threadAgente.anoLetivoId, anoLetivoId), eq(threadAgente.usuarioId, usuarioId), eq(threadAgente.agente, AGENTE), eq(threadAgente.id, conversaId)))
```

```mutacao
arquivo: apps/api/src/assistente/conversa.repository.ts
teste: apps/api/src/assistente/assistente.int.test.ts › os turnos que vão ao modelo são só os da conversa indicada, mesmo com outra virando a mais recente entre o 202 e o `preparar`
- .where(and(eq(threadAgente.escolaId, escolaId), eq(threadAgente.anoLetivoId, anoLetivoId), eq(threadAgente.usuarioId, usuarioId), eq(threadAgente.agente, AGENTE), isNull(threadAgente.apagadaEm), eq(threadAgente.id, conversaId)))
+ .where(and(eq(threadAgente.escolaId, escolaId), eq(threadAgente.anoLetivoId, anoLetivoId), eq(threadAgente.usuarioId, usuarioId), eq(threadAgente.agente, AGENTE), isNull(threadAgente.apagadaEm)))
```

```mutacao
arquivo: apps/api/src/assistente/conversa.repository.ts
teste: apps/api/src/assistente/assistente.int.test.ts › os turnos que vão ao modelo são só os da conversa indicada, mesmo com outra virando a mais recente entre o 202 e o `preparar`
- eq(mensagemAgente.threadId, daPessoa),
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/Conversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › o pedido escrito na conversa leva o `conversaId` que a leitura trouxe; sem conversa, vai sem ele
- const startNestaConversa = (pedido: PedidoDaConversa) => iniciar(conversaAVista === undefined ? pedido : { ...pedido, conversaId: conversaAVista })
+ const startNestaConversa = (pedido: PedidoDaConversa) => iniciar(pedido)
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/Conversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › só "Usar a ferramenta" abre o cartão, com a turma e o que o Assistente entendeu do pedido
- if (escolha === 'conversa' && !startNestaConversa(pedidoDeSoConversar(mensagem.proposta))) return
+ if (!startNestaConversa(pedidoDeSoConversar(mensagem.proposta))) return
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/Conversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › "Só conversar" antes de a conversa ser relida leva o `conversaId` do `202`, e não o da leitura que está em cache
- if (escolha === 'conversa' && !startNestaConversa(pedidoDeSoConversar(mensagem.proposta))) return
+ if (escolha === 'conversa' && !iniciar(pedidoDeSoConversar(mensagem.proposta))) return
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/Conversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › função suspensa pela escola: o aviso que explica, a caixa desligada e o menu "Ferramenta" desligado, sem pedido
- <CaixaDoAssistente turmas={turmas} turma={turma} start={startNestaConversa} respondendo={emCurso(ciclo)} desligada={suspensa || cartaoOcupaATela} />
+ <CaixaDoAssistente turmas={turmas} turma={turma} start={startNestaConversa} respondendo={emCurso(ciclo)} desligada={cartaoOcupaATela} />
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/Conversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › o pedido escrito na conversa leva o `conversaId` que a leitura trouxe; sem conversa, vai sem ele
- <CaixaDoAssistente turmas={turmas} turma={turma} start={startNestaConversa} respondendo={emCurso(ciclo)} desligada={suspensa || cartaoOcupaATela} />
+ <CaixaDoAssistente turmas={turmas} turma={turma} start={iniciar} respondendo={emCurso(ciclo)} desligada={suspensa || cartaoOcupaATela} />
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/memoria-do-professor.ts
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › "Só conversar" antes de a conversa ser relida leva o `conversaId` do `202`, e não o da leitura que está em cache
- CONVERSA_ACEITA.guardar({ chaveEnvio, conversaId: aceita.conversaId })
```

```mutacao
arquivo: packages/shared/src/assistente/conversa.ts
teste: packages/shared/src/assistente/assistente.test.ts › é a primeira frase do pedido: corta no ponto, na interrogação, na exclamação e na quebra de linha, e junta os espaços
- .split(/[.?!\r\n]/u)
+ .split(/[.?!]/u)
```

```mutacao
arquivo: packages/shared/src/assistente/conversa.ts
teste: packages/shared/src/assistente/assistente.test.ts › é a primeira frase do pedido: corta no ponto, na interrogação, na exclamação e na quebra de linha, e junta os espaços
- .map((parte) => parte.replace(/\s+/gu, ' ').trim())
+ .map((parte) => parte.trim())
```

```mutacao
arquivo: packages/shared/src/assistente/conversa.ts
teste: packages/shared/src/assistente/assistente.test.ts › começo vazio é pulado; sem frase nenhuma, o título padrão
- .find((parte) => parte !== '')
+ .find((parte) => parte !== undefined)
```

```mutacao
arquivo: packages/shared/src/assistente/conversa.ts
teste: packages/shared/src/assistente/assistente.test.ts › começo vazio é pulado; sem frase nenhuma, o título padrão
- if (frase === undefined) return TITULO_PADRAO_DA_CONVERSA
+ if (frase === undefined) return ''
```

```mutacao
arquivo: packages/shared/src/assistente/conversa.ts
teste: packages/shared/src/assistente/assistente.test.ts › passando de 44 letras, corta em 44 e põe reticências; com 44, fica inteira; a letra acentuada e o emoji contam um
- return letras.length <= TAMANHO_DO_TITULO_DERIVADO ? frase : `${letras.slice(0, TAMANHO_DO_TITULO_DERIVADO).join('').trimEnd()}…`
+ return letras.length < TAMANHO_DO_TITULO_DERIVADO ? frase : `${letras.slice(0, TAMANHO_DO_TITULO_DERIVADO).join('').trimEnd()}…`
```

```mutacao
arquivo: packages/shared/src/assistente/conversa.ts
teste: packages/shared/src/assistente/assistente.test.ts › a conversa devolve as mensagens do professor e do agente, com teto, e não aceita filtro de outra pessoa
- export const mensagemAceitaResponseSchema = z.strictObject({ execucaoId: z.uuid(), conversaId: z.uuid() })
+ export const mensagemAceitaResponseSchema = z.object({ execucaoId: z.uuid(), conversaId: z.uuid() })
```

```mutacao
arquivo: packages/core/drizzle/0081_varias_conversas.sql
teste: packages/core/src/db/migracao-conversas.int.test.ts › a mesma pessoa passa a ter duas threads do Assistente no mesmo ano, e o índice único saiu
- DROP INDEX "thread_agente_uma_por_pessoa";--> statement-breakpoint
```

```mutacao
arquivo: packages/core/drizzle/0081_varias_conversas.sql
teste: packages/core/src/db/migracao-conversas.int.test.ts › o check do conteúdo aceita `artefato_gerado` do agente e o recusa do professor, segue recusando tipo de fora, e está validado
- ALTER TABLE "mensagem_agente" ADD CONSTRAINT "mensagem_agente_conteudo_do_autor" CHECK (jsonb_typeof("mensagem_agente"."conteudo") = 'object' and (coalesce("mensagem_agente"."conteudo" ->> 'tipo', '') = 'texto' or ("mensagem_agente"."autor" = 'agente' and coalesce("mensagem_agente"."conteudo" ->> 'tipo', '') in ('proposta_de_ferramenta', 'artefato_gerado')))) NOT VALID;
+ ALTER TABLE "mensagem_agente" ADD CONSTRAINT "mensagem_agente_conteudo_do_autor" CHECK (jsonb_typeof("mensagem_agente"."conteudo") = 'object' and (coalesce("mensagem_agente"."conteudo" ->> 'tipo', '') = 'texto' or (coalesce("mensagem_agente"."conteudo" ->> 'tipo', '') in ('proposta_de_ferramenta', 'artefato_gerado')))) NOT VALID;
```

```mutacao
arquivo: packages/core/drizzle/0081_varias_conversas.sql
teste: packages/core/src/db/migracao-conversas.int.test.ts › o check do conteúdo aceita `artefato_gerado` do agente e o recusa do professor, segue recusando tipo de fora, e está validado
- ALTER TABLE "mensagem_agente" ADD CONSTRAINT "mensagem_agente_conteudo_do_autor" CHECK (jsonb_typeof("mensagem_agente"."conteudo") = 'object' and (coalesce("mensagem_agente"."conteudo" ->> 'tipo', '') = 'texto' or ("mensagem_agente"."autor" = 'agente' and coalesce("mensagem_agente"."conteudo" ->> 'tipo', '') in ('proposta_de_ferramenta', 'artefato_gerado')))) NOT VALID;
+ ALTER TABLE "mensagem_agente" ADD CONSTRAINT "mensagem_agente_conteudo_do_autor" CHECK (jsonb_typeof("mensagem_agente"."conteudo") = 'object' and (coalesce("mensagem_agente"."conteudo" ->> 'tipo', '') = 'texto' or ("mensagem_agente"."autor" = 'agente' and coalesce("mensagem_agente"."conteudo" ->> 'tipo', '') in ('proposta_de_ferramenta')))) NOT VALID;
```

```mutacao
arquivo: packages/core/drizzle/0082_valida_conteudo_da_mensagem.sql
teste: packages/core/src/db/migracao-conversas.int.test.ts › o check do conteúdo aceita `artefato_gerado` do agente e o recusa do professor, segue recusando tipo de fora, e está validado
- ALTER TABLE "mensagem_agente" VALIDATE CONSTRAINT "mensagem_agente_conteudo_do_autor";
```

```mutacao
arquivo: docs/runbook.md
teste: apps/api/test/volta-da-f7.int.test.ts › a lista conta por escola; o bloco apaga a apagada e junta o resto numa conversa por pessoa, na mais recente, e o código de antes lê e grava
- coalesce(sum((select count(*) from mensagem_agente m where m.escola_id = t.escola_id and m.thread_id = t.id and m.conteudo ->> 'tipo' = 'artefato_gerado')), 0) as artefatos_na_conversa
+ coalesce(sum((select count(*) from mensagem_agente m where m.escola_id = t.escola_id and m.thread_id = t.id and m.conteudo ->> 'tipo' = 'proposta')), 0) as artefatos_na_conversa
```

```mutacao
arquivo: docs/runbook.md
teste: apps/api/test/volta-da-f7.int.test.ts › a lista conta por escola; o bloco apaga a apagada e junta o resto numa conversa por pessoa, na mais recente, e o código de antes lê e grava
- delete from thread_agente where apagada_em is not null;
```

```mutacao
arquivo: docs/runbook.md
teste: apps/api/test/volta-da-f7.int.test.ts › a lista conta por escola; o bloco apaga a apagada e junta o resto numa conversa por pessoa, na mais recente, e o código de antes lê e grava
- from (select escola_id, id, first_value(id) over (partition by escola_id, ano_letivo_id, usuario_id, agente order by atualizada_em desc, id desc) as fica from thread_agente) j
+ from (select escola_id, id, first_value(id) over (partition by escola_id, ano_letivo_id, agente order by atualizada_em desc, id desc) as fica from thread_agente) j
```

```mutacao
arquivo: docs/runbook.md
teste: apps/api/test/volta-da-f7.int.test.ts › a lista conta por escola; o bloco apaga a apagada e junta o resto numa conversa por pessoa, na mais recente, e o código de antes lê e grava
- from (select escola_id, id, first_value(id) over (partition by escola_id, ano_letivo_id, usuario_id, agente order by atualizada_em desc, id desc) as fica from thread_agente) j
+ from (select escola_id, id, first_value(id) over (partition by escola_id, ano_letivo_id, usuario_id, agente order by atualizada_em, id) as fica from thread_agente) j
```

```mutacao
arquivo: docs/runbook.md
teste: apps/api/test/volta-da-f7.int.test.ts › a lista conta por escola; o bloco apaga a apagada e junta o resto numa conversa por pessoa, na mais recente, e o código de antes lê e grava
- where j.escola_id = m.escola_id and j.id = m.thread_id and j.id <> j.fica;
+ where j.escola_id = m.escola_id and j.id = m.thread_id and false;
```

```mutacao
arquivo: docs/runbook.md
teste: apps/api/test/volta-da-f7.int.test.ts › a lista conta por escola; o bloco apaga a apagada e junta o resto numa conversa por pessoa, na mais recente, e o código de antes lê e grava
- and (o.atualizada_em, o.id) > (t.atualizada_em, t.id));
+ and (o.atualizada_em, o.id) < (t.atualizada_em, t.id) and false);
```

```mutacao
arquivo: docs/runbook.md
teste: apps/api/test/volta-da-f7.int.test.ts › a lista conta por escola; o bloco apaga a apagada e junta o resto numa conversa por pessoa, na mais recente, e o código de antes lê e grava
- create unique index thread_agente_uma_por_pessoa on thread_agente (escola_id, ano_letivo_id, usuario_id, agente);
```

```mutacao
arquivo: docs/runbook.md
teste: apps/api/test/volta-da-f7.int.test.ts › a lista conta por escola; o bloco apaga a apagada e junta o resto numa conversa por pessoa, na mais recente, e o código de antes lê e grava
- select 1 from thread_agente where apagada_em is not null
+ select 1 from thread_agente where false
```

```mutacao
arquivo: docs/runbook.md
teste: apps/api/test/volta-da-f7.int.test.ts › o roll-forward tira o índice único e recalcula a `atualizada_em` pela última mensagem, ou pela criação da conversa sem mensagem
- drop index if exists thread_agente_uma_por_pessoa;
+ null;
```

```mutacao
arquivo: docs/runbook.md
teste: apps/api/test/volta-da-f7.int.test.ts › o roll-forward tira o índice único e recalcula a `atualizada_em` pela última mensagem, ou pela criação da conversa sem mensagem
- update thread_agente t set atualizada_em = coalesce((select max(m.criada_em) from mensagem_agente m where m.escola_id = t.escola_id and m.thread_id = t.id), t.criada_em);
+ update thread_agente t set atualizada_em = t.criada_em;
```

```mutacao
arquivo: docs/runbook.md
teste: apps/api/test/volta-da-f7.int.test.ts › o roll-forward tira o índice único e recalcula a `atualizada_em` pela última mensagem, ou pela criação da conversa sem mensagem
- update thread_agente t set atualizada_em = coalesce((select max(m.criada_em) from mensagem_agente m where m.escola_id = t.escola_id and m.thread_id = t.id), t.criada_em);
+ update thread_agente t set atualizada_em = coalesce((select max(m.criada_em) from mensagem_agente m where m.escola_id = t.escola_id and m.thread_id = t.id), t.atualizada_em);
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/Conversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › o `202` de um pedido que já não é o da tela, ou de resposta já relida, não vale: vai o `conversaId` da leitura
- const conversaDoCiclo = aceita !== undefined && aceita.chaveEnvio === ciclo?.chaveEnvio ? aceita.conversaId : ciclo?.pedido.conversaId
+ const conversaDoCiclo = aceita !== undefined ? aceita.conversaId : ciclo?.pedido.conversaId
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/Conversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › o `202` de um pedido que já não é o da tela, ou de resposta já relida, não vale: vai o `conversaId` da leitura
- const conversaDoCiclo = aceita !== undefined && aceita.chaveEnvio === ciclo?.chaveEnvio ? aceita.conversaId : ciclo?.pedido.conversaId
+ const conversaDoCiclo = aceita !== undefined && aceita.chaveEnvio === ciclo?.chaveEnvio ? aceita.conversaId : undefined
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/Conversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › o pedido do Início cuja execução falha aparece sozinho, sem a conversa anterior nem o "Ver mensagens anteriores" dela, e o seguinte vai para a conversa nova
- const conversaDoCiclo = aceita !== undefined && aceita.chaveEnvio === ciclo?.chaveEnvio ? aceita.conversaId : ciclo?.pedido.conversaId
+ const conversaDoCiclo = aceita !== undefined && aceita.chaveEnvio === ciclo?.chaveEnvio ? ciclo?.pedido.conversaId : ciclo?.pedido.conversaId
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/Conversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › com dado: o `log` com o nome de sempre, as mensagens na ordem, a caixa presa embaixo com o menu "Ferramenta" e a frase de IA depois dela
- const outraConversa = pendenteNaConversa(todas, ciclo) !== undefined && conversaDoCiclo !== conversaLidaNaApi
+ const outraConversa = conversaDoCiclo !== conversaLidaNaApi
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/Conversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › "Só conversar" manda o pedido ao Assistente e não abre cartão
- const outraConversa = pendenteNaConversa(todas, ciclo) !== undefined && conversaDoCiclo !== conversaLidaNaApi
+ const outraConversa = pendenteNaConversa(todas, ciclo) !== undefined
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/Conversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › o pedido do Início cuja execução falha aparece sozinho, sem a conversa anterior nem o "Ver mensagens anteriores" dela, e o seguinte vai para a conversa nova
- const lidas = outraConversa ? [] : todas
+ const lidas = todas
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/Conversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › o pedido do Início cuja execução falha aparece sozinho, sem a conversa anterior nem o "Ver mensagens anteriores" dela, e o seguinte vai para a conversa nova
- const conversaAVista = pendente !== undefined ? conversaDoCiclo : conversaLidaNaApi
+ const conversaAVista = conversaLidaNaApi
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/Conversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › o `202` de um pedido que já não é o da tela, ou de resposta já relida, não vale: vai o `conversaId` da leitura
- const conversaAVista = pendente !== undefined ? conversaDoCiclo : conversaLidaNaApi
+ const conversaAVista = conversaDoCiclo
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/Conversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › "Tentar de novo" depois de a execução falhar leva o `conversaId` do `202`, com chave nova; o envio não aceito repete como estava, com a mesma chave
- if (ciclo?.etapa === 'falhou' && ciclo.execucaoId !== undefined) startNestaConversa(ciclo.pedido)
+ if (ciclo?.etapa === 'falhou') startNestaConversa(ciclo.pedido)
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/Conversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › "Tentar de novo" depois de a execução falhar leva o `conversaId` do `202`, com chave nova; o envio não aceito repete como estava, com a mesma chave
- if (ciclo?.etapa === 'falhou' && ciclo.execucaoId !== undefined) startNestaConversa(ciclo.pedido)
+ if (ciclo?.etapa === 'falhou' && ciclo.execucaoId !== undefined) repetir()
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/Conversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › "Tentar de novo" depois de a execução falhar leva o `conversaId` do `202`, com chave nova; o envio não aceito repete como estava, com a mesma chave
- {pendente?.erro !== undefined && <FalhaDoPedido erro={pendente.erro} funcao="conversa_e_ferramentas" aoTentarDeNovo={retryDoPedido} />}
+ {pendente?.erro !== undefined && <FalhaDoPedido erro={pendente.erro} funcao="conversa_e_ferramentas" aoTentarDeNovo={repetir} />}
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/Conversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › o pedido do Início cuja execução falha aparece sozinho, sem a conversa anterior nem o "Ver mensagens anteriores" dela, e o seguinte vai para a conversa nova
- {conversa.hasNextPage && !outraConversa && (
+ {conversa.hasNextPage && (
```

```mutacao
arquivo: docs/runbook.md
teste: apps/api/test/volta-da-f7.int.test.ts › a lista conta por escola; o bloco apaga a apagada e junta o resto numa conversa por pessoa, na mais recente, e o código de antes lê e grava
- select 1 from thread_agente group by escola_id, ano_letivo_id, usuario_id, agente having count(*) > 1
+ select 1 from thread_agente group by escola_id, ano_letivo_id, usuario_id, agente having false
```

```mutacao
arquivo: docs/runbook.md
teste: apps/api/test/volta-da-f7.int.test.ts › a lista conta por escola; o bloco apaga a apagada e junta o resto numa conversa por pessoa, na mais recente, e o código de antes lê e grava
- from (select escola_id, id, first_value(id) over (partition by escola_id, ano_letivo_id, usuario_id, agente order by atualizada_em desc, id desc) as fica from thread_agente) j
+ from (select escola_id, id, first_value(id) over (partition by escola_id, ano_letivo_id, usuario_id order by atualizada_em desc, id desc) as fica from thread_agente) j
```

```mutacao
arquivo: docs/runbook.md
teste: apps/api/test/volta-da-f7.int.test.ts › a lista conta por escola; o bloco apaga a apagada e junta o resto numa conversa por pessoa, na mais recente, e o código de antes lê e grava
- where o.escola_id = t.escola_id and o.ano_letivo_id = t.ano_letivo_id and o.usuario_id = t.usuario_id and o.agente = t.agente
+ where o.escola_id = t.escola_id and o.ano_letivo_id = t.ano_letivo_id and o.usuario_id = t.usuario_id
```

```mutacao
arquivo: apps/api/src/assistente/assistente.service.ts
teste: apps/api/src/assistente/assistente.int.test.ts › o envio desfeito não conta a conversa retomada, e o reenvio da chave também não
- reaberta = (await exigirDoAnoEmCurso(conversas, indicada, { travando: true })).reaberta
+ reaberta = (await exigirDoAnoEmCurso(conversas, indicada, { travando: true })).reaberta
+ if (reaberta) this.#reabertas.add(1, { [ROTULO_ESCOLA]: requireEscolaId() })
```

```mutacao
arquivo: apps/api/src/assistente/conversa.repository.ts
teste: apps/api/src/assistente/assistente.int.test.ts › a conversa do ano em curso de outra pessoa é NAO_ENCONTRADO para a colega, a coordenação e a escola B, sem execução
- .where(and(eq(threadAgente.escolaId, escolaId), eq(threadAgente.usuarioId, usuarioId), eq(threadAgente.agente, AGENTE), isNull(threadAgente.apagadaEm), eq(threadAgente.id, conversaId)))
+ .where(and(eq(threadAgente.usuarioId, usuarioId), eq(threadAgente.agente, AGENTE), isNull(threadAgente.apagadaEm), eq(threadAgente.id, conversaId)))
```

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| `tenancy-guardian` 1ª | `#exigirDono` não olha `apagada_em`: a resposta em curso é gravada em conversa apagada depois do `202` | `TODO.md`, dono: 3.0, que traz o DELETE e decide o comportamento |
| `privacy-guardian` 1ª | Comentário de `expurgarLote` ("a thread nasce outra vez") não vale com `conversaId` | `TODO.md`, dono: 13.0, como o revisor indicou; a 2.0 não toca o arquivo |
| `revisor-geral` e `frontend-reviewer` 1ª | A caixa aceita pedido com a conversa carregando ou em erro, e abre outra em silêncio (RF1) | 5.0 (`5_task.md`): muda comportamento, e o trecho é o provisório da `techspec.md` §9, que a 5.0 troca pelo endereço. Acrescente a linha no `5_task.md` |
| `frontend-reviewer` 1ª | "Ver mensagens anteriores" busca na conversa mais recente do servidor, não na da tela | 12.0 (leitura por id), como o revisor indicou. `TODO.md`, dono: 12.0 |
| `frontend-reviewer` 1ª | `CONVERSA_DE_ANO_ENCERRADO` diz "comece uma nova", e a Conversa não tem a ação até a 5.0 | 5.0 (`5_task.md`), que traz a ação. Acrescente a linha no `5_task.md` |
| `frontend-reviewer` 1ª | A 360 px, "FERRAMEN..." na barra de baixo e nome da escola cortado no topo | `TODO.md`: anterior à tarefa e fora do diff, como o revisor indicou |
| `infra-guardian` 1ª | `perguntaDaChave` tem plano ruim com a escola fora da estatística (reenvio e `preparar`) | `TODO.md`, dono: 12.0, que mexe no `conversa.repository.ts`: consulta anterior à tarefa e sem mudança. Copie a medida de `achados/2_task.md` |
| `infra-guardian` 1ª | API antiga na janela do deploy: devolver a linha à `techspec.md` §7c e mudar o procedimento de deploy | `TODO.md`, dono: Arquiteto, antes do pouso na `main`: muda a spec e o procedimento de deploy |
| `infra-guardian` 1ª | O k6 `justica-entre-escolas.js` deixou de exercitar o histórico e o `for update` | `TODO.md`: a 2.0 não toca o arquivo, e o contrato segue válido |
| `privacy-guardian` 2ª | O "Depois" da seção do runbook anterior à da F7 ainda manda registrar no `TODO.md` contagem por escola das provas no papel (repositório público) | `TODO.md`: anterior à tarefa. Dono: quem abrir a próxima correção no `docs/runbook.md` |
| `infra-guardian` 2ª | API antiga na janela do deploy, antes do pouso na `main` | Já no `TODO.md`, dono Arquiteto |
| `infra-guardian` 2ª | `perguntaDaChave` com a escola fora da estatística; se a 12.0 atrasar, adiantar a troca antes de entrar escola nova | Já no `TODO.md`, dono 12.0: acrescente a condição ao item |
| `infra-guardian` 2ª | O k6 `justica-entre-escolas.js` mandar `conversaId` em parte das iterações | Já no `TODO.md` |
| `revisor-geral` 2ª | `techspec.md` §9 "Até a 5.0" não diz que o pedido do Início aparece sozinho nem que, recusado, o seguinte vai sem `conversaId` | 5.0, que substitui o provisório pelo endereço; a regra de agora está em `cenarios.md` §1 |
| `revisor-geral` 2ª | `cenarios.md` §4 diz que só as conversas apagadas se perdem; perdem-se também os títulos e a separação | `TODO.md`, dono Arquiteto |
| `revisor-geral` 2ª | `techspec.md` §7c: a linha da API antiga na janela do deploy precisa voltar antes do pouso na `main` | O mesmo item do `TODO.md`, dono Arquiteto |
| `revisor-geral` 2ª | "Arquivos previstos" marca `e2e/professor-semana-painel.spec.ts` como alterado, e ele não mudou | Recusada: a tabela "Divergências resolvidas nesta tarefa" do mesmo documento já o registra |
| `frontend-reviewer` 2ª | Pedido do Início recusado antes do `202` deixa a conversa anterior escondida até novo pedido ou recarga | 5.0 (`5_task.md`): acrescente a linha, pedindo o caminho de volta |
| `frontend-reviewer` 2ª | A 360 px, "FERRAMEN..." e nome da escola cortado | Já no `TODO.md` |
| `test-engineer` 2ª | "Mutações" diz que `--faltando` lista 11 linhas, e hoje lista 9 | Recusada: só o número está velho, e as 9 têm motivo escrito |
| `test-engineer` 2ª | A 3.0, ao decidir sobre conversa apagada, rever o caso de `assistente.int.test.ts:1022-1025`, que fixa a gravação nela | `TODO.md`, no item do `#exigirDono` (dono 3.0): acrescente a referência |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-12-22 19:28:37 | 2026-12-22 19:30:00 | `tenancy-guardian` | 1 | APROVADO | aa5cc5dba9eca8b38 |
| 2026-12-22 19:28:46 | 2026-12-22 19:30:05 | `conformidade-reviewer` | 1 | APROVADO | af41e5a2c44ee3f24 |
| 2026-12-22 19:29:26 | 2026-12-22 19:30:29 | `privacy-guardian` | 1 | APROVADO | a95547b54fd961660 |
| 2026-12-22 19:29:18 | 2026-12-22 19:31:00 | `revisor-geral` | 1 | REPROVADO | ad1e5b2b287766b60 |
| 2026-12-22 19:29:02 | 2026-12-22 19:31:04 | `frontend-reviewer` | 1 | AJUSTES NECESSÁRIOS | aa766c9a08280ae25 |
| 2026-12-22 19:29:10 | 2026-12-22 19:31:06 | `test-engineer` | 1 | REPROVADO | a5055955304726ab5 |
| 2026-12-22 19:28:54 | 2026-12-22 19:34:02 | `infra-guardian` | 1 | APROVADO | a60ae7e0094e75b17 |
| 2026-12-22 20:27:48 | 2026-12-22 20:28:25 | `conformidade-reviewer` | 2 | APROVADO | a4928982209bffbc6 |
| 2026-12-22 20:27:39 | 2026-12-22 20:28:29 | `tenancy-guardian` | 2 | APROVADO | a83717340efdad9a4 |
| 2026-12-22 20:28:06 | 2026-12-22 20:28:49 | `privacy-guardian` | 2 | APROVADO | a80879ab7b24ea5b3 |
| 2026-12-22 20:27:57 | 2026-12-22 20:29:12 | `infra-guardian` | 2 | APROVADO | aae57e21745c0d409 |
| 2026-12-22 20:28:19 | 2026-12-22 20:29:19 | `revisor-geral` | 2 | APROVADO | a3d2af2736523df51 |
| 2026-12-22 20:28:31 | 2026-12-22 20:29:36 | `frontend-reviewer` | 2 | APROVADO | aeed1ee4db3e1d9e7 |
| 2026-12-22 20:28:45 | 2026-12-22 20:29:52 | `test-engineer` | 2 | APROVADO | a0215d341803ea3d5 |
