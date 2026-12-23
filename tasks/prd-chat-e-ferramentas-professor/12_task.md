# Tarefa 12.0 — O professor lista as próprias conversas e abre uma pelo id

**Funcionalidade:** chat-e-ferramentas-professor · **Depende de:** 2.0
**Subagentes obrigatórios:** `tenancy-guardian`, `privacy-guardian`, `conformidade-reviewer`, `infra-guardian`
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

- [x] 12.1 — `GET /assistente/conversas`: cursor com `atualizada_em` em texto, com microssegundos, e id; 30, teto 50
- [x] 12.2 — `GET /assistente/conversas/:id/mensagens`, `?antes` preso à conversa
- [x] 12.3 — As duas só com escola e dono, sem `requireAnoEmCurso`; `somenteLeitura` e o ano
- [x] 12.4 — `MATRIZ`: `listar_conversas` e `gerir_conversa`
- [x] 12.5 — `assistente.int.test.ts:323` reescrito: a conversa do ano anterior passa a abrir
- [x] 12.6 — Testes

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
|RF2: ordem|integração|`atualizada_em` desc; mensagem nova sobe a antiga|a antiga criada primeiro|`assistente.int.test.ts` › a lista vem da última mensagem mais nova para a mais antiga, e a mensagem nova na antiga a põe em primeiro|
|RF2: 60 conversas|integração|30, `proximo`, 30; sem repetir nem pular|união dos ids|`assistente.int.test.ts` › 60 conversas vêm em 30 e o `proximo`, depois as outras 30, sem repetir nem pular; a conversa que recebe mensagem entre a primeira e a segunda página não faz as demais se repetirem nem sumirem|
|RF2: empate|integração|desempata pelo id|mesma data na virada da página|`assistente.int.test.ts` › duas conversas com a mesma data na virada da página desempatam pelo id, e as duas aparecem|
|RF2: um microssegundo|integração|as duas aparecem|data gravada pelo banco|`assistente.int.test.ts` › duas conversas a um microssegundo uma da outra na virada da página aparecem as duas|
|RF2: `limite`|integração|50 passa, 51 não|os dois valores|`assistente.int.test.ts` › o `limite` da lista vai até 50: 50 passa, 51 e 0 são ENTRADA_INVALIDA, e campo a mais também|
|RF2: cursor adulterado|integração|`ENTRADA_INVALIDA`, nunca 500|base64 válido, conteúdo não|`assistente.int.test.ts` › o cursor adulterado é ENTRADA_INVALIDA, nunca erro do servidor|
|RF2: escola B ativa|isolamento|não traz a de A (sem mutação)|mesma conta nas duas|`assistente.int.test.ts` › com a escola B ativa, a mesma conta não vê a conversa da escola A; no contexto de outra pessoa, a colega ou a escola B com o usuário da dona|
|Leitura por id|integração|só as mensagens dela, com a proposta|duas conversas|`assistente.int.test.ts` › a leitura por id traz a conversa e só as mensagens dela, com a proposta; a conversa apagada e a de outro agente ficam fora da lista e da leitura|
|Leitura paginada|integração|`?antes` não sai da conversa|cursor de mensagem de outra|`assistente.int.test.ts` › a leitura é paginada para trás, e o cursor com mensagem de outra conversa não sai dela|
|RF4: ano encerrado na lista|integração|`somenteLeitura` e o ano|uma de cada ano|`assistente.int.test.ts` › a lista traz a de ano encerrado com o ano e `somenteLeitura`, e a do ano em curso sem|
|RF4: ano encerrado na leitura|integração|abre com as mensagens|reescreve `assistente.int.test.ts:323`|`assistente.int.test.ts` › a conversa do ano letivo anterior não é a do ano em curso e abre pela leitura por id, só para leitura|
|RF4: sem ano em curso|integração|lista e leitura seguem|nenhum ano aberto|`assistente.int.test.ts` › escola sem ano em curso: a lista e a leitura seguem, tudo como só leitura|
|RF5: lista alheia|isolamento|colega, coordenação, B não veem|conversa de cada ano|`assistente.int.test.ts` › a colega, a coordenação, o aluno e a professora de outra escola não veem na lista a conversa de nenhum ano|
|RF5: leitura alheia|isolamento|`NAO_ENCONTRADO` igual ao inexistente|corpo comparado; um caso por pessoa|`assistente.int.test.ts` › a leitura pelo id da conversa alheia, de qualquer ano, é igual à do inexistente (quatro pessoas)|
|`GET /assistente/conversa`|integração|a mais recente do ano em curso|a de 2025 é mais nova|`assistente.int.test.ts` › a conversa mais nova do ano letivo anterior não é a conversa em uso|
|RF5: `MATRIZ`|unidade|`proprio` ao professor, `nunca` aos demais|expectativa escrita à mão|`matriz.test.ts` › cada célula da matriz está na expectativa escrita à mão|
|RF5: chaves das saídas|contrato|exatas; sem `usuarioId`, execução, consumo|chave a mais recusada|`contracts.test.ts` › F7 12.0: a lista e a leitura por id das conversas saem com as chaves declaradas|
|RF5: fim do vínculo|permissão|A não abre, B não a traz (sem mutação)|ativa em B|`assistente.int.test.ts` › desativada na escola A e ativa na B, a sessão de A não abre e a lista de B não traz a conversa de A|
|Regra 80: 429|integração|estoura uma, a colega segue (sem mutação)|mesmo IP|`assistente.int.test.ts` › a professora que estoura o limite de requisições recebe 429, e a colega do mesmo IP segue|
|D9: suspensa|permissão|lista e leitura seguem|função suspensa|`assistente.int.test.ts` › com a conversa suspensa na escola, a lista e a leitura seguem|
|Regra 80: `EXPLAIN` da lista|integração|usa `thread_agente_lista_idx`, escola e usuário no `Index Cond`|volume com `analyze`|`assistente.int.test.ts` › o `EXPLAIN` da lista entra por `thread_agente_lista_idx`, com a escola e o usuário na condição; o `EXPLAIN (ANALYZE)` da lista, com a escola fora da estatística|

## Como testar

- **Paginação e alheios:** `apps/api/src/assistente/assistente.int.test.ts › a conversa é paginada para trás…` e `a conversa e a execução do ano letivo anterior…` (o esperado se inverte).
- **Contrato:** `apps/api/test/contracts.test.ts › agentes 4.0: as rotas em todas as escolas…`. **Matriz:** `matriz.expectativa.ts`, à mão.
- **`EXPLAIN`:** `apps/api/test/semana-itens.int.test.ts` (`consultasDosItens`, `.toSQL()`), com `volume-do-plano.fixture.ts` estendido a `thread_agente`.
- **Apoio:** `montarAnoAnterior`; sem ano, o `update` de `ferramentas-rubrica.int.test.ts › …escola sem ano em curso…`, desfeito no `finally`.
- **Comando:** `npx vitest run --project integracao <arquivo>`.
- **Armadilha:** pela rota, a cláusula de escola não fica vermelha por mutação (FK composta). No repository, no contexto cruzado, fica: veja "Divergências resolvidas nesta tarefa".

## Autoconferência

As 13 perguntas do `task-template.md`, respondidas no plano.

## Fora do escopo desta tarefa

PATCH, DELETE (3.0). O `artefato_gerado` na leitura (4.0). A lista na tela (6.0).

## Divergências resolvidas nesta tarefa

|Divergência|Motivo|Onde está na spec|
|---|---|---|
|A leitura por id usa `assistente.ler_conversa`; das duas ações novas, `listar_conversas` é a da lista, e `gerir_conversa` fica sem rota até a 3.0|A §4 declara as duas ações e não diz a da leitura; `ler_conversa` já é ler a própria conversa e segue depois da 14.0|`techspec.md` §4, parágrafo depois da tabela; `cenarios.md` §7|
|A cláusula de escola das consultas novas tem mutação, ao contrário do que o "Como testar" previa|No contexto cruzado do repository (escola B com o usuário da dona) só a escola separa; o caso de HTTP segue sem como ficar vermelho|`cenarios.md` §7; `techspec.md` §6 já diz que a escola é defesa em profundidade|

## Mutações

`--faltando`: 38 linhas (30 com bloco, 8 com motivo).

Sem bloco, com o motivo:

- `eq(anoLetivo.escolaId, threadAgente.escolaId)`: o id do ano letivo é chave primária e a FK composta da conversa já o prende à escola; a cláusula é defesa em profundidade.
- `eq(mensagemAgente.escolaId, requireEscolaId())`: o `threadId` sai de uma subconsulta que já filtra a escola, e a FK composta prende a mensagem à escola da conversa.
- `id: z.uuid(),`, `titulo: z.string().min(1),` e `anterior: z.uuid().optional(),`: tipo de campo da saída; o banco só tem id uuid e título de 1 a 80.
- `conversas: z.array(resumoDaConversaSchema).max(MAXIMO_DE_CONVERSAS_POR_PAGINA),` e `mensagens: z.array(mensagemDaConversaSchema).max(MAXIMO_DE_MENSAGENS_POR_PAGINA),`: teto da saída que o `limite` da consulta, com bloco, já não deixa alcançar.
- `.min(1)` do `cursor`: o cursor vazio também é `ENTRADA_INVALIDA` na leitura dele.
- `eq(threadAgente.anoLetivoId, requireAnoEmCurso())`, em `#marcarAtualizada`: o `#exigirDono` já conferiu o ano da conversa antes. A mesma cláusula em `#emUso` tem bloco.

```mutacao
arquivo: apps/api/src/assistente/conversa.repository.ts
teste: apps/api/src/assistente/assistente.int.test.ts › no contexto de outra pessoa
-    return and(eq(threadAgente.escolaId, escolaId), eq(threadAgente.usuarioId, usuarioId), eq(threadAgente.agente, AGENTE), isNull(threadAgente.apagadaEm))
+    return and(eq(threadAgente.usuarioId, usuarioId), eq(threadAgente.agente, AGENTE), isNull(threadAgente.apagadaEm))
```

```mutacao
arquivo: apps/api/src/assistente/conversa.repository.ts
teste: apps/api/src/assistente/assistente.int.test.ts › a colega, a coordenação, o aluno e a professora de outra escola não veem
-    return and(eq(threadAgente.escolaId, escolaId), eq(threadAgente.usuarioId, usuarioId), eq(threadAgente.agente, AGENTE), isNull(threadAgente.apagadaEm))
+    return and(eq(threadAgente.escolaId, escolaId), eq(threadAgente.agente, AGENTE), isNull(threadAgente.apagadaEm))
```

```mutacao
arquivo: apps/api/src/assistente/conversa.repository.ts
teste: apps/api/src/assistente/assistente.int.test.ts › a conversa apagada e a de outro agente ficam fora
-    return and(eq(threadAgente.escolaId, escolaId), eq(threadAgente.usuarioId, usuarioId), eq(threadAgente.agente, AGENTE), isNull(threadAgente.apagadaEm))
+    return and(eq(threadAgente.escolaId, escolaId), eq(threadAgente.usuarioId, usuarioId), isNull(threadAgente.apagadaEm))
```

```mutacao
arquivo: apps/api/src/assistente/conversa.repository.ts
teste: apps/api/src/assistente/assistente.int.test.ts › a conversa apagada e a de outro agente ficam fora
-    return and(eq(threadAgente.escolaId, escolaId), eq(threadAgente.usuarioId, usuarioId), eq(threadAgente.agente, AGENTE), isNull(threadAgente.apagadaEm))
+    return and(eq(threadAgente.escolaId, escolaId), eq(threadAgente.usuarioId, usuarioId), eq(threadAgente.agente, AGENTE))
```

```mutacao
arquivo: apps/api/src/assistente/conversa.repository.ts
teste: apps/api/src/assistente/assistente.int.test.ts › a lista traz a de ano encerrado
-      .innerJoin(anoLetivo, and(eq(anoLetivo.escolaId, threadAgente.escolaId), eq(anoLetivo.id, threadAgente.anoLetivoId)))
+      .innerJoin(anoLetivo, and(eq(anoLetivo.escolaId, threadAgente.escolaId)))
```

```mutacao
arquivo: apps/api/src/assistente/conversa.repository.ts
teste: apps/api/src/assistente/assistente.int.test.ts › a colega, a coordenação, o aluno e a professora de outra escola não veem
-      .where(and(this.#daDona(), depoisDe === undefined ? undefined : sql`(${threadAgente.atualizadaEm}, ${threadAgente.id}) < (${depoisDe.atualizadaEm}::timestamptz, ${depoisDe.id}::uuid)`))
+      .where(and(depoisDe === undefined ? undefined : sql`(${threadAgente.atualizadaEm}, ${threadAgente.id}) < (${depoisDe.atualizadaEm}::timestamptz, ${depoisDe.id}::uuid)`))
```

```mutacao
arquivo: apps/api/src/assistente/conversa.repository.ts
teste: apps/api/src/assistente/assistente.int.test.ts › 60 conversas vêm em 30
-      .where(and(this.#daDona(), depoisDe === undefined ? undefined : sql`(${threadAgente.atualizadaEm}, ${threadAgente.id}) < (${depoisDe.atualizadaEm}::timestamptz, ${depoisDe.id}::uuid)`))
+      .where(and(this.#daDona()))
```

```mutacao
arquivo: apps/api/src/assistente/conversa.repository.ts
teste: apps/api/src/assistente/assistente.int.test.ts › 60 conversas vêm em 30
-      .where(and(this.#daDona(), depoisDe === undefined ? undefined : sql`(${threadAgente.atualizadaEm}, ${threadAgente.id}) < (${depoisDe.atualizadaEm}::timestamptz, ${depoisDe.id}::uuid)`))
+      .where(and(this.#daDona(), depoisDe === undefined ? undefined : sql`(${threadAgente.atualizadaEm}, ${threadAgente.id}) <= (${depoisDe.atualizadaEm}::timestamptz, ${depoisDe.id}::uuid)`))
```

```mutacao
arquivo: apps/api/src/assistente/conversa.repository.ts
teste: apps/api/src/assistente/assistente.int.test.ts › duas conversas com a mesma data na virada da página
-      .where(and(this.#daDona(), depoisDe === undefined ? undefined : sql`(${threadAgente.atualizadaEm}, ${threadAgente.id}) < (${depoisDe.atualizadaEm}::timestamptz, ${depoisDe.id}::uuid)`))
+      .where(and(this.#daDona(), depoisDe === undefined ? undefined : sql`${threadAgente.atualizadaEm} < ${depoisDe.atualizadaEm}::timestamptz`))
```

```mutacao
arquivo: apps/api/src/assistente/conversa.repository.ts
teste: apps/api/src/assistente/assistente.int.test.ts › a lista vem da última mensagem mais nova para a mais antiga
-      .orderBy(desc(threadAgente.atualizadaEm), desc(threadAgente.id))
-      .limit(limite)
-  }
-
-  async lista(
+      .orderBy(desc(threadAgente.criadaEm), desc(threadAgente.id))
+      .limit(limite)
+  }
+
+  async lista(
```

```mutacao
arquivo: apps/api/src/assistente/conversa.repository.ts
teste: apps/api/src/assistente/assistente.int.test.ts › duas conversas com a mesma data na virada da página
-      .orderBy(desc(threadAgente.atualizadaEm), desc(threadAgente.id))
-      .limit(limite)
-  }
-
-  async lista(
+      .orderBy(desc(threadAgente.atualizadaEm), threadAgente.id)
+      .limit(limite)
+  }
+
+  async lista(
```

```mutacao
arquivo: apps/api/src/assistente/conversa.repository.ts
teste: apps/api/src/assistente/assistente.int.test.ts › a leitura pelo id da conversa alheia
-    const [linha] = await this.#resumos().where(and(this.#daDona(), eq(threadAgente.id, conversaId)))
+    const [linha] = await this.#resumos().where(and(eq(threadAgente.id, conversaId)))
```

```mutacao
arquivo: apps/api/src/assistente/conversa.repository.ts
teste: apps/api/src/assistente/assistente.int.test.ts › a conversa apagada e a de outro agente ficam fora
-    const [linha] = await this.#resumos().where(and(this.#daDona(), eq(threadAgente.id, conversaId)))
+    const [linha] = await this.#resumos().where(and(this.#daDona()))
```

```mutacao
arquivo: apps/api/src/assistente/conversa.repository.ts
teste: apps/api/src/assistente/assistente.int.test.ts › escola sem ano em curso: a lista e a leitura seguem
-    const [linha] = await this.#resumos().where(and(this.#daDona(), eq(threadAgente.id, conversaId)))
+    const [linha] = await this.#resumos().where(and(this.#daDona(), eq(threadAgente.anoLetivoId, requireAnoEmCurso()), eq(threadAgente.id, conversaId)))
```

```mutacao
arquivo: apps/api/src/assistente/conversa.repository.ts
teste: apps/api/src/assistente/assistente.int.test.ts › no contexto de outra pessoa
-    const daPessoa = this.banco.select({ id: threadAgente.id }).from(threadAgente).where(and(this.#daDona(), eq(threadAgente.id, conversaId)))
+    const daPessoa = this.banco.select({ id: threadAgente.id }).from(threadAgente).where(and(eq(threadAgente.id, conversaId)))
```

```mutacao
arquivo: apps/api/src/assistente/conversa.repository.ts
teste: apps/api/src/assistente/assistente.int.test.ts › a leitura por id traz a conversa e só as mensagens dela
-    const daPessoa = this.banco.select({ id: threadAgente.id }).from(threadAgente).where(and(this.#daDona(), eq(threadAgente.id, conversaId)))
+    const daPessoa = this.banco.select({ id: threadAgente.id }).from(threadAgente).where(and(this.#daDona(), sql`true`))
```

```mutacao
arquivo: apps/api/src/assistente/conversa.repository.ts
teste: apps/api/src/assistente/assistente.int.test.ts › a conversa do ano letivo anterior não é a do ano em curso
-    const daPessoa = this.banco.select({ id: threadAgente.id }).from(threadAgente).where(and(this.#daDona(), eq(threadAgente.id, conversaId)))
+    const daPessoa = this.banco.select({ id: threadAgente.id }).from(threadAgente).where(and(this.#daDona(), eq(threadAgente.anoLetivoId, requireAnoEmCurso()), eq(threadAgente.id, conversaId)))
```

```mutacao
arquivo: apps/api/src/assistente/conversa.repository.ts
teste: apps/api/src/assistente/assistente.int.test.ts › a leitura é paginada para trás, e o cursor
-      .where(and(eq(mensagemAgente.escolaId, requireEscolaId()), eq(mensagemAgente.threadId, daPessoa), antes === undefined ? undefined : lt(mensagemAgente.id, antes)))
+      .where(and(eq(mensagemAgente.escolaId, requireEscolaId()), antes === undefined ? undefined : lt(mensagemAgente.id, antes)))
```

```mutacao
arquivo: apps/api/src/assistente/conversa.repository.ts
teste: apps/api/src/assistente/assistente.int.test.ts › a leitura é paginada para trás, e o cursor
-      .where(and(eq(mensagemAgente.escolaId, requireEscolaId()), eq(mensagemAgente.threadId, daPessoa), antes === undefined ? undefined : lt(mensagemAgente.id, antes)))
+      .where(and(eq(mensagemAgente.escolaId, requireEscolaId()), eq(mensagemAgente.threadId, daPessoa)))
```

```mutacao
arquivo: apps/api/src/assistente/assistente.service.ts
teste: apps/api/src/assistente/assistente.int.test.ts › a lista traz a de ano encerrado
-    somenteLeitura: conversa.anoLetivoId !== currentContext()?.anoLetivoId,
+    somenteLeitura: conversa.anoLetivoId === currentContext()?.anoLetivoId,
```

```mutacao
arquivo: apps/api/src/assistente/assistente.service.ts
teste: apps/api/src/assistente/assistente.int.test.ts › a leitura é paginada para trás, e o cursor
-  const anterior = linhas.length > limite ? pagina.at(-1)?.id : undefined
+  const anterior = linhas.length >= limite ? pagina.at(-1)?.id : undefined
```

```mutacao
arquivo: apps/api/src/assistente/assistente.service.ts
teste: apps/api/src/assistente/assistente.int.test.ts › a leitura é paginada para trás, e o cursor
-  return { mensagens: pagina.reverse().map(paraATela), ...(anterior === undefined ? {} : { anterior }) }
+  return { mensagens: pagina.reverse().map(paraATela),  }
```

```mutacao
arquivo: apps/api/src/assistente/assistente.service.ts
teste: apps/api/src/assistente/assistente.int.test.ts › a conversa é paginada para trás, da mais antiga
-    const pagina = conversaId === undefined ? { mensagens: [] } : await paginaDeMensagens(conversas, conversaId, antes, limite)
+    const pagina = true ? { mensagens: [] } : await paginaDeMensagens(conversas, conversaId, antes, limite)
```

```mutacao
arquivo: apps/api/src/assistente/assistente.service.ts
teste: apps/api/src/assistente/assistente.int.test.ts › a leitura traz só as mensagens da conversa B
-    return conversaDoAssistenteResponseSchema.parse({ ...(conversaId === undefined ? {} : { conversaId }), ...pagina })
+    return conversaDoAssistenteResponseSchema.parse({ ...pagina })
```

```mutacao
arquivo: apps/api/src/assistente/assistente.service.ts
teste: apps/api/src/assistente/assistente.int.test.ts › 60 conversas vêm em 30
-    const linhas = await new ConversaRepository(this.banco).lista(cursor === undefined ? undefined : readCursor(cursor), limite + 1)
+    const linhas = await new ConversaRepository(this.banco).lista(undefined, limite + 1)
```

```mutacao
arquivo: apps/api/src/assistente/assistente.service.ts
teste: apps/api/src/assistente/assistente.int.test.ts › 60 conversas vêm em 30
-    const ultima = linhas.length > limite ? pagina.at(-1) : undefined
+    const ultima = linhas.length >= limite ? pagina.at(-1) : undefined
```

```mutacao
arquivo: apps/api/src/assistente/assistente.service.ts
teste: apps/api/src/assistente/assistente.int.test.ts › 60 conversas vêm em 30
-    const proximo = ultima === undefined ? undefined : writeCursor({ atualizadaEm: ultima.posicao, id: ultima.id })
+    const proximo = true ? undefined : writeCursor({ atualizadaEm: ultima.posicao, id: ultima.id })
```

```mutacao
arquivo: apps/api/src/assistente/assistente.service.ts
teste: apps/api/src/assistente/assistente.int.test.ts › duas conversas a um microssegundo
-    const proximo = ultima === undefined ? undefined : writeCursor({ atualizadaEm: ultima.posicao, id: ultima.id })
+    const proximo = ultima === undefined ? undefined : writeCursor({ atualizadaEm: ultima.atualizadaEm.toISOString().replace('Z', '000Z'), id: ultima.id })
```

```mutacao
arquivo: apps/api/src/assistente/assistente.service.ts
teste: apps/api/src/assistente/assistente.int.test.ts › 60 conversas vêm em 30
-    return conversasDoAssistenteResponseSchema.parse({ conversas: pagina.map(resumoParaATela), ...(proximo === undefined ? {} : { proximo }) })
+    return conversasDoAssistenteResponseSchema.parse({ conversas: pagina.map(resumoParaATela) })
```

```mutacao
arquivo: apps/api/src/assistente/assistente.service.ts
teste: apps/api/src/assistente/assistente.int.test.ts › a leitura pelo id da conversa alheia
-    const conversa = await conversas.resumo(conversaId)
-    if (conversa === undefined) throw new DomainException(ErrorCode.NAO_ENCONTRADO)
+    const conversa = await conversas.resumo(conversaId)
```

```mutacao
arquivo: apps/api/src/assistente/cursor-da-lista.ts
teste: apps/api/src/assistente/assistente.int.test.ts › o cursor adulterado é ENTRADA_INVALIDA
-  if (!lido.success) throw new DomainException(ErrorCode.ENTRADA_INVALIDA)
+  
```

```mutacao
arquivo: apps/api/src/assistente/cursor-da-lista.ts
teste: apps/api/src/assistente/assistente.int.test.ts › o cursor adulterado é ENTRADA_INVALIDA
-  } catch {
-    throw new DomainException(ErrorCode.ENTRADA_INVALIDA)
+  } catch {
+    throw new Error('cursor')
```

```mutacao
arquivo: apps/api/src/assistente/cursor-da-lista.ts
teste: apps/api/src/assistente/assistente.int.test.ts › o cursor adulterado é ENTRADA_INVALIDA
-const posicaoSchema = z.tuple([z.iso.datetime({ precision: 6 }).refine((data) => !data.startsWith('0000')), z.uuid()])
+const posicaoSchema = z.tuple([z.iso.datetime({ precision: 6 }), z.uuid()])
```

```mutacao
arquivo: apps/api/src/assistente/cursor-da-lista.ts
teste: apps/api/src/assistente/assistente.int.test.ts › o cursor adulterado é ENTRADA_INVALIDA
-const posicaoSchema = z.tuple([z.iso.datetime({ precision: 6 }).refine((data) => !data.startsWith('0000')), z.uuid()])
+const posicaoSchema = z.tuple([z.iso.datetime().refine((data) => !data.startsWith('0000')), z.uuid()])
```

```mutacao
arquivo: apps/api/src/assistente/cursor-da-lista.ts
teste: apps/api/src/assistente/assistente.int.test.ts › o cursor adulterado é ENTRADA_INVALIDA
-const posicaoSchema = z.tuple([z.iso.datetime({ precision: 6 }).refine((data) => !data.startsWith('0000')), z.uuid()])
+const posicaoSchema = z.tuple([z.string().refine((data) => !data.startsWith('0000')), z.uuid()])
```

```mutacao
arquivo: apps/api/src/assistente/cursor-da-lista.ts
teste: apps/api/src/assistente/assistente.int.test.ts › o cursor adulterado é ENTRADA_INVALIDA
-const posicaoSchema = z.tuple([z.iso.datetime({ precision: 6 }).refine((data) => !data.startsWith('0000')), z.uuid()])
+const posicaoSchema = z.tuple([z.iso.datetime({ precision: 6 }).refine((data) => !data.startsWith('0000')), z.string()])
```

```mutacao
arquivo: packages/shared/src/assistente/conversa.ts
teste: apps/api/src/assistente/assistente.int.test.ts › o cursor adulterado é ENTRADA_INVALIDA
-  cursor: z.string().min(1).max(TAMANHO_MAXIMO_DO_CURSOR).optional(),
+  cursor: z.string().min(1).optional(),
```

```mutacao
arquivo: packages/shared/src/assistente/conversa.ts
teste: apps/api/src/assistente/assistente.int.test.ts › o `limite` da lista vai até 50
-  limite: z.coerce.number().int().min(1).max(MAXIMO_DE_CONVERSAS_POR_PAGINA).default(CONVERSAS_PADRAO_POR_PAGINA),
+  limite: z.coerce.number().int().max(MAXIMO_DE_CONVERSAS_POR_PAGINA).default(CONVERSAS_PADRAO_POR_PAGINA),
```

```mutacao
arquivo: packages/shared/src/assistente/conversa.ts
teste: apps/api/src/assistente/assistente.int.test.ts › o `limite` da lista vai até 50
-  limite: z.coerce.number().int().min(1).max(MAXIMO_DE_CONVERSAS_POR_PAGINA).default(CONVERSAS_PADRAO_POR_PAGINA),
+  limite: z.coerce.number().int().min(1).max(MAXIMO_DE_CONVERSAS_POR_PAGINA + 1).default(CONVERSAS_PADRAO_POR_PAGINA),
```

```mutacao
arquivo: packages/shared/src/assistente/conversa.ts
teste: apps/api/src/assistente/assistente.int.test.ts › 60 conversas vêm em 30
-  limite: z.coerce.number().int().min(1).max(MAXIMO_DE_CONVERSAS_POR_PAGINA).default(CONVERSAS_PADRAO_POR_PAGINA),
+  limite: z.coerce.number().int().min(1).max(MAXIMO_DE_CONVERSAS_POR_PAGINA).default(CONVERSAS_PADRAO_POR_PAGINA + 1),
```

```mutacao
arquivo: packages/shared/src/assistente/conversa.ts
teste: apps/api/src/assistente/assistente.int.test.ts › o `limite` da lista vai até 50
-export const conversasDoAssistenteQuerySchema = z.strictObject({
+export const conversasDoAssistenteQuerySchema = z.object({
```

```mutacao
arquivo: packages/shared/src/assistente/conversa.ts
teste: apps/api/test/contracts.test.ts › F7 12.0: a lista e a leitura por id das conversas
-export const resumoDaConversaSchema = z.strictObject({
+export const resumoDaConversaSchema = z.object({
```

```mutacao
arquivo: packages/shared/src/assistente/conversa.ts
teste: apps/api/test/contracts.test.ts › F7 12.0: a lista e a leitura por id das conversas
-  anoLetivo: z.strictObject({ id: z.uuid(), ano: z.number().int() }),
+  anoLetivo: z.object({ id: z.uuid(), ano: z.number().int() }),
```

```mutacao
arquivo: packages/shared/src/assistente/conversa.ts
teste: apps/api/test/contracts.test.ts › F7 12.0: a lista e a leitura por id das conversas
-export const conversasDoAssistenteResponseSchema = z.strictObject({
-  conversas
+export const conversasDoAssistenteResponseSchema = z.strictObject({
+  usuarioId: z.uuid().optional(),
+  conversas
```

```mutacao
arquivo: packages/shared/src/assistente/conversa.ts
teste: apps/api/test/contracts.test.ts › F7 12.0: a lista e a leitura por id das conversas
-export const mensagensDaConversaResponseSchema = z.strictObject({
+export const mensagensDaConversaResponseSchema = z.object({
```

```mutacao
arquivo: packages/shared/src/permissao/matriz.ts
teste: apps/api/src/assistente/assistente.int.test.ts › a lista vem da última mensagem mais nova para a mais antiga
-    time: { ler: 'unidade' },
-    assistente: { ler_conversa: 'proprio', enviar_mensagem: 'proprio', listar_conversas: 'proprio', gerir_conversa: 'proprio' },
+    time: { ler: 'unidade' },
+    assistente: { ler_conversa: 'proprio', enviar_mensagem: 'proprio', listar_conversas: 'nunca', gerir_conversa: 'proprio' },
```

```mutacao
arquivo: packages/shared/src/permissao/matriz.ts
teste: apps/api/src/assistente/assistente.int.test.ts › a colega, a coordenação, o aluno e a professora de outra escola não veem
-    time: { ler: 'unidade' },
-    assistente: { ler_conversa: 'nunca', enviar_mensagem: 'nunca', listar_conversas: 'nunca', gerir_conversa: 'nunca' },
+    time: { ler: 'unidade' },
+    assistente: { ler_conversa: 'nunca', enviar_mensagem: 'nunca', listar_conversas: 'proprio', gerir_conversa: 'nunca' },
```

```mutacao
arquivo: apps/api/src/assistente/assistente.controller.ts
teste: apps/api/src/assistente/assistente.int.test.ts › a leitura por id traz a conversa e só as mensagens dela
-  @Get('conversas')
-  @RequirePermissao('assistente', 'listar_conversas')
-  @Header('Cache-Control', 'no-store')
+  @Get('conversas')
+  @RequirePermissao('assistente', 'listar_conversas')
```

```mutacao
arquivo: apps/api/src/assistente/assistente.controller.ts
teste: apps/api/src/assistente/assistente.int.test.ts › a leitura por id traz a conversa e só as mensagens dela
-  @Get('conversas/:id/mensagens')
-  @RequirePermissao('assistente', 'ler_conversa')
-  @Header('Cache-Control', 'no-store')
+  @Get('conversas/:id/mensagens')
+  @RequirePermissao('assistente', 'ler_conversa')
```

```mutacao
arquivo: apps/api/src/assistente/assistente.controller.ts
teste: apps/api/src/assistente/assistente.int.test.ts › a leitura pelo id da conversa alheia
-  mensagens(@Param('id', IdPipe) conversaId: string, @Query(new ZodValidationPipe(conversaDoAssistenteQuerySchema)) consulta: ConversaDoAssistenteQuery): Promise<MensagensDaConversaResponse> {
+  mensagens(@Param('id') conversaId: string, @Query(new ZodValidationPipe(conversaDoAssistenteQuerySchema)) consulta: ConversaDoAssistenteQuery): Promise<MensagensDaConversaResponse> {
```

```mutacao
arquivo: apps/api/src/assistente/assistente.controller.ts
teste: apps/api/src/assistente/assistente.int.test.ts › a leitura é paginada para trás, e o cursor
-  mensagens(@Param('id', IdPipe) conversaId: string, @Query(new ZodValidationPipe(conversaDoAssistenteQuerySchema)) consulta: ConversaDoAssistenteQuery): Promise<MensagensDaConversaResponse> {
+  mensagens(@Param('id', IdPipe) conversaId: string, @Query() consulta: ConversaDoAssistenteQuery): Promise<MensagensDaConversaResponse> {
```

```mutacao
arquivo: apps/api/src/assistente/conversa.repository.ts
teste: apps/api/src/assistente/assistente.int.test.ts › de outra pessoa é NAO_ENCONTRADO
-      .where(and(this.#daDona(), eq(threadAgente.id, conversaId)))
+      .where(and(eq(threadAgente.id, conversaId)))
     const [linha] = await (travando ? consulta.for('update') : consulta)
```

```mutacao
arquivo: apps/api/src/assistente/conversa.repository.ts
teste: apps/api/src/assistente/assistente.int.test.ts › o id que não é conversa do Assistente dela
-      .where(and(this.#daDona(), eq(threadAgente.id, conversaId)))
+      .where(and(this.#daDona()))
     const [linha] = await (travando ? consulta.for('update') : consulta)
```

```mutacao
arquivo: apps/api/src/assistente/conversa.repository.ts
teste: apps/api/src/assistente/assistente.int.test.ts › a conversa mais nova da colega, e a de outro agente
-      .where(and(this.#daDona(), eq(threadAgente.anoLetivoId, requireAnoEmCurso())))
+      .where(and(eq(threadAgente.anoLetivoId, requireAnoEmCurso())))
```

```mutacao
arquivo: apps/api/src/assistente/conversa.repository.ts
teste: apps/api/src/assistente/assistente.int.test.ts › a conversa mais nova do ano letivo anterior
-      .where(and(this.#daDona(), eq(threadAgente.anoLetivoId, requireAnoEmCurso())))
+      .where(and(this.#daDona()))
```

```mutacao
arquivo: apps/api/src/assistente/conversa.repository.ts
teste: apps/api/src/assistente/assistente.int.test.ts › a data só sobe em conversa do Assistente
-      .where(and(this.#daDona(), eq(threadAgente.anoLetivoId, requireAnoEmCurso()), eq(threadAgente.id, threadId)))
+      .where(and(eq(threadAgente.anoLetivoId, requireAnoEmCurso()), eq(threadAgente.id, threadId)))
```

```mutacao
arquivo: apps/api/src/assistente/conversa.repository.ts
teste: apps/api/src/assistente/assistente.int.test.ts › sobe com a mensagem da professora e de novo com a resposta
-      .where(and(this.#daDona(), eq(threadAgente.anoLetivoId, requireAnoEmCurso()), eq(threadAgente.id, threadId)))
+      .where(and(this.#daDona(), eq(threadAgente.anoLetivoId, requireAnoEmCurso())))
```

```mutacao
arquivo: apps/api/src/assistente/conversa.repository.ts
teste: apps/api/src/assistente/assistente.int.test.ts › a lista traz a de ano encerrado
-      .where(and(this.#daDona(), depoisDe === undefined ? undefined : sql`(${threadAgente.atualizadaEm}, ${threadAgente.id}) < (${depoisDe.atualizadaEm}::timestamptz, ${depoisDe.id}::uuid)`))
+      .where(and(this.#daDona(), eq(threadAgente.anoLetivoId, requireAnoEmCurso()), depoisDe === undefined ? undefined : sql`(${threadAgente.atualizadaEm}, ${threadAgente.id}) < (${depoisDe.atualizadaEm}::timestamptz, ${depoisDe.id}::uuid)`))
```

```mutacao
arquivo: packages/shared/src/assistente/conversa.ts
teste: apps/api/src/assistente/assistente.int.test.ts › o `limite` da lista vai até 50
-  limite: z.coerce.number().int().min(1).max(MAXIMO_DE_CONVERSAS_POR_PAGINA).default(CONVERSAS_PADRAO_POR_PAGINA),
+  limite: z.coerce.number().min(1).max(MAXIMO_DE_CONVERSAS_POR_PAGINA).default(CONVERSAS_PADRAO_POR_PAGINA),
```

## Recomendações sem aplicar

|Revisor e rodada|Recomendação|Destino ou motivo|
|---|---|---|
|infra-guardian (1ª)|"acrescente um caso com limite de linhas lidas para `anteriores`"|`TODO.md`: não é barato aqui; fora da estatística o próprio revisor mediu que o plano descarta linhas, e o mesmo plano já valia antes desta tarefa|
|tenancy-guardian, conformidade-reviewer e test-engineer (1ª)|Revisores em paralelo não rodarem o mesmo arquivo de integração no mesmo ambiente (vermelho falso)|`TODO.md`: é do processo, não de arquivo desta tarefa|
|privacy-guardian (1ª)|`apps/api/test/escola-assistente.fixture.ts`: apagar só os contadores dos usuários da própria bancada, ou usar um Redis por execução|`TODO.md`: a tarefa não toca esse arquivo|
|privacy-guardian (1ª)|`docs/lgpd.md`: registrar que o professor relê as conversas de anos encerrados, só para leitura, até o prazo de retenção|Tarefa 13.0 (subtarefa 13.3, que já edita a linha da conversa)|
|conformidade-reviewer (1ª)|A conversa reaberta, inclusive a de ano encerrado, manter o selo de IA nas mensagens do agente (regra 70, item 4a)|Tarefa 6.0 (tela), como o revisor indicou|
|tenancy-guardian e revisor-geral (2ª)|Comentar em `#exigirDono` que é de propósito não conferir `apagadaEm`, para a 3.0 não trocar por `#daDona()` sem perceber a mudança|Tarefa 3.0, que cria o DELETE: no "Contexto necessário" do `3_task.md`|
|privacy-guardian (2ª)|Incluir no texto da subtarefa 13.3 a releitura de anos encerrados em `docs/lgpd.md`|Tarefa 13.0: a instrução já está no `13_task.md`, citando a 13.3|
|infra-guardian (2ª)|`EXPLAIN (ANALYZE)` com a escola fora da estatística também com cursor|`TODO.md`: não bloqueia; o revisor mediu a página funda na 1ª rodada, pelo mesmo índice, com 31 linhas lidas|
|revisor-geral (2ª)|Quebrar a linha comprida do comentário em `assistente.controller.ts`|Tarefa 3.0, que põe o PATCH e o DELETE nesse controller: no `3_task.md`|
|test-engineer (2ª)|Acertar o "8 com motivo" da seção "Mutações": a prosa traz 9 cláusulas|Recusada: é o número de uma frase; os motivos estão todos escritos|
|test-engineer (2ª)|O título do caso do `limite` cita só 51 e 0, e o caso também cobre `1.5` e `abc`|Recusada: não muda o que o caso prova, e os blocos usam o começo do título|

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-12-22 21:30:16 | 2026-12-22 21:31:05 | `revisor-geral` | 1 | APROVADO | a01f988c7a8a88eee |
| 2026-12-22 21:30:11 | 2026-12-22 21:32:33 | `infra-guardian` | 1 | APROVADO | abaf1a7f388b19357 |
| 2026-12-22 21:30:03 | 2026-12-22 21:33:22 | `tenancy-guardian` | 1 | APROVADO | a1751ced0d00645a6 |
| 2026-12-22 21:30:08 | 2026-12-22 21:34:34 | `conformidade-reviewer` | 1 | APROVADO | a47bf8a8a9e652f7c |
| 2026-12-22 21:30:05 | 2026-12-22 21:34:57 | `privacy-guardian` | 1 | APROVADO | a260b2a5cf48ec7ef |
| 2026-12-22 21:30:14 | 2026-12-22 21:35:37 | `test-engineer` | 1 | APROVADO | ae17fd2615ee5fa4a |
| 2026-12-22 21:57:15 | 2026-12-22 21:57:41 | `privacy-guardian` | 2 | APROVADO | aad769ca66ac1c3f4 |
| 2026-12-22 21:57:19 | 2026-12-22 21:57:44 | `conformidade-reviewer` | 2 | APROVADO | a9783e9ee227d1acf |
| 2026-12-22 21:57:11 | 2026-12-22 21:57:54 | `tenancy-guardian` | 2 | APROVADO | a959479fd3a05537f |
| 2026-12-22 21:57:23 | 2026-12-22 21:58:01 | `infra-guardian` | 2 | APROVADO | ab5063968fb7637be |
| 2026-12-22 21:57:31 | 2026-12-22 21:58:07 | `revisor-geral` | 2 | APROVADO | a530eaed1d982cad5 |
| 2026-12-22 21:57:27 | 2026-12-22 22:01:29 | `test-engineer` | 2 | APROVADO | a8fbd9bf8203fba9e |
