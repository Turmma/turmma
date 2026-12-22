# Tarefa 12.0 — O professor lista as próprias conversas e abre uma pelo id

**Funcionalidade:** chat-e-ferramentas-professor · **Depende de:** 2.0
**Subagentes obrigatórios:** `tenancy-guardian`, `privacy-guardian`, `conformidade-reviewer`
**Porte:** grande

## Objetivo

Pela API, o professor lista em páginas só as próprias conversas da escola ativa, de qualquer ano, e lê uma pelo id. A de ano encerrado vem
marcada como só leitura.

## Contexto necessário

- `techspec.md` §4, §5 (itens 6 e 7), §6; `prd.md` RF2, RF4, RF5
- `cenarios.md` §1: as linhas (2.0) de RF2, RF4 e RF5 sobre lista, leitura, `MATRIZ` e saídas
- `.claude/rules/` 60 e 80 (item 8)
- Código: `assistente.controller.ts` (`RequirePermissao`), `conversa.repository.ts`, `shared/permissao/matriz.ts:138` e
  `matriz.expectativa.ts`
- `GET /assistente/conversa` fica até a 14.0, com a mais recente do ano em curso

## Subtarefas

- [ ] 12.1 — `GET /assistente/conversas`: cursor com `atualizada_em` em texto, com microssegundos, e id; 30, teto 50
- [ ] 12.2 — `GET /assistente/conversas/:id/mensagens`, `?antes` preso à conversa
- [ ] 12.3 — As duas só com escola e dono, sem `requireAnoEmCurso`; `somenteLeitura` e o ano
- [ ] 12.4 — `MATRIZ`: `listar_conversas` e `gerir_conversa`
- [ ] 12.5 — `assistente.int.test.ts:323` reescrito: a conversa do ano anterior passa a abrir
- [ ] 12.6 — Testes

## Arquivos previstos

|Arquivo|Novo ou alterado|
|---|---|
|`packages/shared/src/assistente/conversa.ts`|alterado|
|`packages/shared/src/index.ts`|alterado|
|`packages/shared/src/permissao/`|alterado|
|`apps/api/src/assistente/`|alterado|
|`apps/api/test/contracts.test.ts`|alterado|
|`apps/api/test/volume-do-plano.fixture.ts`|alterado|
|`docs/mvp-contratos.md`|alterado|

## Testes que provam a regra

|Cenário|Tipo|O que prova|O que distingue|Caso|
|---|---|---|---|---|
|RF2: ordem|integração|`atualizada_em` desc; mensagem nova sobe a antiga|a antiga criada primeiro||
|RF2: 60 conversas|integração|30, `proximo`, 30; sem repetir nem pular|união dos ids||
|RF2: empate|integração|desempata pelo id|mesma data na virada da página||
|RF2: um microssegundo|integração|as duas aparecem|data gravada pelo banco||
|RF2: `limite`|integração|50 passa, 51 não|os dois valores||
|RF2: cursor adulterado|integração|`ENTRADA_INVALIDA`, nunca 500|base64 válido, conteúdo não||
|RF2: escola B ativa|isolamento|não traz a de A (sem mutação)|mesma conta nas duas||
|Leitura por id|integração|só as mensagens dela, com a proposta|duas conversas||
|Leitura paginada|integração|`?antes` não sai da conversa|cursor de mensagem de outra||
|RF4: ano encerrado na lista|integração|`somenteLeitura` e o ano|uma de cada ano||
|RF4: ano encerrado na leitura|integração|abre com as mensagens|reescreve `assistente.int.test.ts:323`||
|RF4: sem ano em curso|integração|lista e leitura seguem|nenhum ano aberto||
|RF5: lista alheia|isolamento|colega, coordenação, B não veem|conversa de cada ano||
|RF5: leitura alheia|isolamento|`NAO_ENCONTRADO` igual ao inexistente|corpo comparado; um caso por pessoa||
|`GET /assistente/conversa`|integração|a mais recente do ano em curso|a de 2025 é mais nova||
|RF5: `MATRIZ`|unidade|`proprio` ao professor, `nunca` aos demais|expectativa escrita à mão||
|RF5: chaves das saídas|contrato|exatas; sem `usuarioId`, execução, consumo|chave a mais recusada||
|RF5: fim do vínculo|permissão|A não abre, B não a traz (sem mutação)|ativa em B||
|Regra 80: 429|integração|estoura uma, a colega segue (sem mutação)|mesmo IP||
|D9: suspensa|permissão|lista e leitura seguem|função suspensa||
|Regra 80: `EXPLAIN` da lista|integração|usa `thread_agente_lista_idx`, escola e usuário no `Index Cond`|volume com `analyze`||

## Como testar

- **Paginação e alheios:** `apps/api/src/assistente/assistente.int.test.ts › a conversa é paginada para trás…` e `a conversa e a execução do ano letivo anterior…` (o esperado se inverte).
- **Contrato:** `apps/api/test/contracts.test.ts › agentes 4.0: as rotas em todas as escolas…`. **Matriz:** `matriz.expectativa.ts`, à mão.
- **`EXPLAIN`:** `apps/api/test/semana-itens.int.test.ts` (`consultasDosItens`, `.toSQL()`), com `volume-do-plano.fixture.ts` estendido a `thread_agente`.
- **Apoio:** `montarAnoAnterior`; sem ano, o `update` de `ferramentas-rubrica.int.test.ts › …escola sem ano em curso…`, desfeito no `finally`.
- **Comando:** `npx vitest run --project integracao <arquivo>`.
- **Armadilha:** a cláusula de escola não fica vermelha por mutação (FK composta); escreva "sem mutação", com o motivo.

## Autoconferência

As 13 perguntas do `task-template.md`, respondidas no plano.

## Fora do escopo desta tarefa

PATCH, DELETE (3.0). O `artefato_gerado` na leitura (4.0). A lista na tela (6.0).

## Divergências resolvidas nesta tarefa

Por quem implementa.

## Mutações

Por quem implementa.

## Recomendações sem aplicar

Por quem implementa.
