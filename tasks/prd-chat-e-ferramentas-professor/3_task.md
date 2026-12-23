# Tarefa 3.0 — O professor renomeia e apaga a conversa

**Funcionalidade:** chat-e-ferramentas-professor · **Depende de:** 12.0
**Subagentes obrigatórios:** `tenancy-guardian`, `privacy-guardian`, `infra-guardian`, `conformidade-reviewer`
**Porte:** grande

## Objetivo

Pela API, o professor renomeia e apaga as próprias conversas, em qualquer ano. A apagada responde como inexistente em todo caminho e não
recebe resposta atrasada.

## Contexto necessário

- `techspec.md` §4, §5 (itens 3, 5, 6 e 7), §6, §7c ("Erro que não diz se gravou"), §11 (apagar não gera auditoria: D64)
- `prd.md` RF3, RF4, RF5; `cenarios.md` §1 e §2: as linhas (3.0), menos as do expurgo
- `.claude/rules/80` (item 7)
- Código: `proposta.command.ts` (`preparar`, `concluir`); `execucao.repository.ts:349` (a mensagem da execução);
  `conversa.repository.ts`
- Da revisão da 12.0: comentar em `#exigirDono` (`conversa.repository.ts`) que é de propósito não conferir `apagadaEm`, para o DELETE não a
  trocar por `#daDona()` sem perceber a mudança (`tenancy-guardian` e `revisor-geral`); e quebrar a linha comprida do comentário de classe
  em `assistente.controller.ts`, que ganha o PATCH e o DELETE (`revisor-geral`)

## Subtarefas

- [x] 3.1 — PATCH `/assistente/conversas/:id`: título aparado, 1 a 80, sem caractere de controle
- [x] 3.2 — DELETE: `apagada_em = now()` onde é nula, 204
- [x] 3.3 — `preparar` e `concluir` releem a conversa (o segundo `for no key update`): apagada ou ausente, `falhou NAO_ENCONTRADO`, sem nova tentativa; no `preparar`, sem modelo
- [x] 3.4 — O `GET` da execução e o reenvio da chave não devolvem nada de conversa apagada
- [x] 3.5 — Testes

## Arquivos previstos

|Arquivo|Novo ou alterado|
|---|---|
|`packages/shared/src/assistente/conversa.ts`|alterado|
|`packages/shared/src/index.ts`|alterado|
|`apps/api/src/assistente/`|alterado|
|`apps/api/src/ia/execucao.repository.ts`|alterado|
|`apps/api/src/ia/ia.int.test.ts`|sem alteração: as mutações usam casos que já existiam nele|
|`apps/api/test/contracts.test.ts`|alterado|
|`docs/mvp-contratos.md`|alterado|

## Testes que provam a regra

|Cenário|Tipo|O que prova|O que distingue|Caso|
|---|---|---|---|---|
|RF3: PATCH válido|integração|1 e 80 gravam, aparados|espaços nas pontas de 80|`o PATCH grava o título aparado: …` (os dois)|
|RF3: PATCH inválido|integração|0, espaços, 81 e controle recusados, título intacto|um caso por valor|`o PATCH com título … é ENTRADA_INVALIDA, e o título fica`|
|RF3: DELETE|integração|204, some da lista|outra conversa segue|`o DELETE responde 204 e tira a conversa da lista…`|
|RF3: apagada, leitura|integração|`NAO_ENCONTRADO`|linha ainda no banco|`a apagada responde como inexistente…`|
|RF3: apagada, PATCH|integração|idem|idem|`a apagada responde como inexistente…`|
|RF3: apagada, DELETE de novo|integração|idem, `apagada_em` do primeiro|data lida do banco|`a apagada responde como inexistente…`|
|RF3: apagada, envio|integração|idem, sem execução|idem|`a apagada responde como inexistente…`|
|RF3: `GET` da execução dela|integração|não devolve a mensagem|execução concluída antes|`o GET da execução devolve a mensagem dela, e deixa de a devolver…`|
|RF3: artefato|integração|segue em `/v1/artefatos`|criado antes de apagar|`o artefato criado antes de apagar a conversa segue em Criados`|
|RF4: ano encerrado|integração|PATCH 200, DELETE 204|thread de 2025|`a conversa de um ano encerrado se renomeia e se apaga`|
|RF4: sem ano em curso|integração|PATCH e DELETE valem|nenhum ano aberto|`sem ano em curso na escola, o PATCH e o DELETE valem`|
|RF5: PATCH alheio|isolamento|`NAO_ENCONTRADO`, título intacto|colega, coordenação, B|`o PATCH e o DELETE da conversa … de outra pessoa…`|
|RF5: DELETE alheio|isolamento|`NAO_ENCONTRADO`, não apaga|as três pessoas|`o PATCH e o DELETE da conversa … de outra pessoa…`|
|D9: suspensa|permissão|PATCH e DELETE seguem|função suspensa|`com a função suspensa, o PATCH e o DELETE seguem`|
|RF1: reenvio de chave da apagada|integração|`NAO_ENCONTRADO`|mesma chave|`o reenvio da chave cuja conversa foi apagada é NAO_ENCONTRADO…`|
|RF1: apagada antes do `preparar`|integração|`falhou`, zero modelo, uma tentativa|sem expurgo|`a conversa apagada entre o 202 e o `preparar`…`|
|§2: thread já expurgada antes do `preparar`|integração|`falhou`, sem modelo, uma tentativa|thread tirada por SQL|`a conversa já expurgada antes do `preparar`…`|
|§2: thread já expurgada antes do `concluir`|integração|`falhou`, uma tentativa, sem mensagem|idem, com o falso segurado|`a conversa expurgada enquanto o modelo responde…`|
|§2: apagar × enviar|concorrência|envio `NAO_ENCONTRADO`, sem execução|DELETE preso depois do update|`apagar × enviar: …`|
|§2: apagar × concluir|concorrência|sem mensagem do agente, uma tentativa|idem|`apagar × concluir: …`|
|§2: concluir × concluir|concorrência|duas `concluida`, uma mensagem de cada|mesma conversa; `for share` daria deadlock|`concluir × concluir: …`|
|§2: renomear × apagar|concorrência|PATCH `NAO_ENCONTRADO`|idem|`renomear × apagar: …`|
|§2: dois DELETE|concorrência|um 204, um `NAO_ENCONTRADO`|`Promise.all`|`dois DELETE ao mesmo tempo: …`|
|D64: apagar|integração|nenhuma linha de auditoria|contagem antes e depois|`o DELETE responde 204 …, e nenhuma auditoria nasce`|
|Log|integração|só ids no PATCH e no DELETE|sentinela no título, também no 400|`o log do PATCH e do DELETE leva os ids e nunca o título, nem no 400`|
|Saída do PATCH|contrato|chaves exatas da §4|chave a mais recusada|`contracts.test.ts`: `F7 3.0: o PATCH da conversa responde a conversa…`|

## Como testar

- **Rotas:** `apps/api/src/assistente/assistente.int.test.ts › a colega da mesma escola, a professora de outra escola e a coordenação…` e `depois do 202, a pergunta que saiu da conversa…`.
- **Corridas:** `apps/api/src/artefato/discursiva-a-mao.int.test.ts › a edição que chegou primeiro segura o artefato…` (`WriteBlockTrigger`, `esperarNaTrava`), com `Promise.race`; o vermelho é o do que ficou gravado, nunca o prazo.
- **Log:** `ferramentas-rubrica.int.test.ts › o log leva os ids e nunca o enunciado…`.
- **Execução em curso:** `FilaDeIa.segurar`, no mesmo arquivo.
- **Comando:** `npx vitest run --project integracao <arquivo>`.
- **Armadilhas:** prove `apagada_em` com a linha ainda no banco, sem expurgo; o padrão do `esperarNaTrava` não pode conter o texto que a mutação tira.

## Autoconferência

As 13 perguntas do `task-template.md`:

1. Cada cláusula tem bloco em "Mutações", também o `for no key update` (tirado, e trocado por `for share`), o `for update` do `aoGravar` e o `apagada_em` do `where` do PATCH e do DELETE. Os decoradores de rota e de permissão não têm bloco: sem eles a rota não responde, ou a matriz a recusa, e os casos de HTTP caem.
2. Não há tela.
3. Sim: duas conversas por dona no título e no DELETE, ano em curso e encerrado, colega, coordenação e escola B, duas respostas na conversa no `GET`.
4. A coordenação é barrada na guarda, antes do repository; a colega e a escola B chegam à consulta, e o contexto cruzado chama o repository direto.
5. Os casos conferem o gravado (`titulo`, `apagada_em`, mensagem do agente, estado da execução), e não só o status.
6. Não há guarda nova.
7. Os comentários do repository, do service, do contrato e de `#exigirDono` foram revistos nesta tarefa.
8. A única divergência está na tabela abaixo, com a linha na `techspec.md` e no `cenarios.md`.
9. `IdPipe`, `ZodValidationPipe`, `#daDona()`, `propria`, `WriteBlockTrigger`, `esperarNaTrava`, `FilaDeIa`.
10. Quatro corridas com ordem forçada pelo gatilho (apagar × enviar, apagar × concluir, concluir × concluir e renomear × apagar), o DELETE entre a gravação e a leitura do PATCH forçado por um espião, e os dois DELETE em paralelo.
11. O isolamento cai sem a cláusula de dono; a coluna "Caso" está preenchida.
12. Guardiões: escopo no repository e 404 igual (tenancy); log só com ids e sem auditoria (privacy, D64); trava e uma tentativa só (infra); nada da D55 muda (conformidade).
13. Não há número de desempenho novo.

## Fora do escopo desta tarefa

O expurgo (13.0). Gerar na conversa apagada (4.0). As telas (10.0).

## Divergências resolvidas nesta tarefa

|Divergência|Motivo|Onde está na spec|
|---|---|---|
|O `concluir` relê a conversa com `for no key update`, e não `for share`|Ele grava `atualizada_em` na linha que travou: duas conclusões da mesma conversa com `for share` dão deadlock e uma resposta já paga se perde. Triada pelo Arquiteto como detalhe (22/12/2026)|`techspec.md` §5, itens 3 e 4; `cenarios.md` §2, "concluir × concluir" e "apagar × concluir"|

## Mutações

`--faltando: 1 linhas (30 blocos, 1 motivos)`

```mutacao
arquivo: apps/api/src/assistente/assistente.service.ts
teste: apps/api/src/assistente/assistente.int.test.ts › a conversa apagada entre a gravação do título e a leitura do PATCH responde NAO_ENCONTRADO
-    if (conversa === undefined) throw new DomainException(ErrorCode.NAO_ENCONTRADO)
     return renomearConversaResponseSchema.parse(resumoParaATela(conversa))
```

```mutacao
arquivo: apps/api/src/assistente/assistente.service.ts
teste: apps/api/src/assistente/assistente.int.test.ts › o PATCH e o DELETE da conversa do ano em curso de outra pessoa são NAO_ENCONTRADO para a colega, a coordenação, o aluno e a escola B, e nada muda
-    if (!(await new ConversaRepository(this.banco).delete(conversaId))) throw new DomainException(ErrorCode.NAO_ENCONTRADO)
+    await new ConversaRepository(this.banco).delete(conversaId)
```

```mutacao
arquivo: apps/api/src/assistente/assistente.service.ts
teste: apps/api/src/assistente/assistente.int.test.ts › apagar × enviar: o envio que chega com o apagar preso espera e é NAO_ENCONTRADO, sem execução
-          reaberta = (await exigirDoAnoEmCurso(conversas, indicada, { trava: 'update' })).reaberta
+          reaberta = (await exigirDoAnoEmCurso(conversas, indicada)).reaberta
```

```mutacao
arquivo: apps/api/src/assistente/conversa.repository.ts
teste: apps/api/src/assistente/assistente.int.test.ts › apagar × concluir: a resposta que chega com o apagar preso não é gravada, e a execução falha numa tentativa só
falha: expect(await mensagensDoAgente(conversaId)).toBe(0)
-    const [linha] = await (trava === undefined ? consulta : consulta.for(trava))
+    const [linha] = await consulta
```

```mutacao
arquivo: apps/api/src/assistente/conversa.repository.ts
teste: apps/api/src/assistente/assistente.int.test.ts › o PATCH e o DELETE da conversa do ano em curso de outra pessoa são NAO_ENCONTRADO para a colega, a coordenação, o aluno e a escola B, e nada muda
falha: renomear(conversaId, 'de outra pessoa'))).toBe(false)
       .set({ titulo })
-      .where(and(this.#daDona(), eq(threadAgente.id, conversaId)))
+      .where(eq(threadAgente.id, conversaId))
```

```mutacao
arquivo: apps/api/src/assistente/conversa.repository.ts
teste: apps/api/src/assistente/assistente.int.test.ts › o PATCH grava o título aparado: uma letra
falha: expect((await linhaDa(outra))?.titulo)
       .set({ titulo })
-      .where(and(this.#daDona(), eq(threadAgente.id, conversaId)))
+      .where(this.#daDona())
```

```mutacao
arquivo: apps/api/src/assistente/conversa.repository.ts
teste: apps/api/src/assistente/assistente.int.test.ts › renomear × apagar: o PATCH que chega com o apagar preso espera, é NAO_ENCONTRADO e não grava o título
falha: expect((await linhaDa(conversaId))?.titulo).toBe('Conversa com o Assistente')
       .set({ titulo })
-      .where(and(this.#daDona(), eq(threadAgente.id, conversaId)))
+      .where(and(eq(threadAgente.escolaId, this.#pessoa().escolaId), eq(threadAgente.usuarioId, this.#pessoa().usuarioId), eq(threadAgente.id, conversaId)))
```

```mutacao
arquivo: apps/api/src/assistente/conversa.repository.ts
teste: apps/api/src/assistente/assistente.int.test.ts › o PATCH e o DELETE da conversa do ano em curso de outra pessoa são NAO_ENCONTRADO para a colega, a coordenação, o aluno e a escola B, e nada muda
       .set({ apagadaEm: sql`now()` })
-      .where(and(this.#daDona(), eq(threadAgente.id, conversaId)))
+      .where(eq(threadAgente.id, conversaId))
```

```mutacao
arquivo: apps/api/src/assistente/conversa.repository.ts
teste: apps/api/src/assistente/assistente.int.test.ts › o DELETE responde 204 e tira a conversa da lista; a outra segue, e nenhuma auditoria nasce
       .set({ apagadaEm: sql`now()` })
-      .where(and(this.#daDona(), eq(threadAgente.id, conversaId)))
+      .where(this.#daDona())
```

```mutacao
arquivo: apps/api/src/assistente/conversa.repository.ts
teste: apps/api/src/assistente/assistente.int.test.ts › dois DELETE ao mesmo tempo: um 204 e um NAO_ENCONTRADO
       .set({ apagadaEm: sql`now()` })
-      .where(and(this.#daDona(), eq(threadAgente.id, conversaId)))
+      .where(and(eq(threadAgente.escolaId, this.#pessoa().escolaId), eq(threadAgente.usuarioId, this.#pessoa().usuarioId), eq(threadAgente.id, conversaId)))
```

```mutacao
arquivo: apps/api/src/assistente/conversa.repository.ts
teste: apps/api/src/assistente/assistente.int.test.ts › o PATCH e o DELETE da conversa do ano em curso de outra pessoa são NAO_ENCONTRADO para a colega, a coordenação, o aluno e a escola B, e nada muda
-    return apagadas.length > 0
+    return true
```

```mutacao
arquivo: apps/api/src/assistente/proposta.command.ts
teste: apps/api/src/assistente/assistente.int.test.ts › depois do 202, a pergunta que saiu da conversa, a disciplina em que a professora não tem vínculo e o material que saiu de uso não chegam à busca nem ao modelo
-    if (pergunta === undefined || (await conversa.propria(pergunta.threadId)) === undefined) throw new DomainException(ErrorCode.NAO_ENCONTRADO)
+    if (pergunta !== undefined && (await conversa.propria(pergunta.threadId)) === undefined) throw new DomainException(ErrorCode.NAO_ENCONTRADO)
```

```mutacao
arquivo: apps/api/src/assistente/proposta.command.ts
teste: apps/api/src/assistente/assistente.int.test.ts › a conversa apagada entre o 202 e o `preparar` falha com NAO_ENCONTRADO numa tentativa só, sem busca e sem modelo
falha: expect(entradas).toEqual([])
-    if (pergunta === undefined || (await conversa.propria(pergunta.threadId)) === undefined) throw new DomainException(ErrorCode.NAO_ENCONTRADO)
+    if (pergunta === undefined) throw new DomainException(ErrorCode.NAO_ENCONTRADO)
```

```mutacao
arquivo: apps/api/src/assistente/proposta.command.ts
teste: apps/api/src/assistente/assistente.int.test.ts › apagar × concluir: a resposta que chega com o apagar preso não é gravada, e a execução falha numa tentativa só
falha: expect(await mensagensDoAgente(conversaId)).toBe(0)
-    if ((await conversas.propria(pergunta.threadId, { trava: 'no key update' })) === undefined) throw new DomainException(ErrorCode.NAO_ENCONTRADO)
```

```mutacao
arquivo: apps/api/src/assistente/proposta.command.ts
teste: apps/api/src/assistente/assistente.int.test.ts › concluir × concluir: duas respostas da mesma conversa que concluem juntas ficam as duas gravadas
-    if ((await conversas.propria(pergunta.threadId, { trava: 'no key update' })) === undefined) throw new DomainException(ErrorCode.NAO_ENCONTRADO)
+    if ((await conversas.propria(pergunta.threadId, { trava: 'share' as never })) === undefined) throw new DomainException(ErrorCode.NAO_ENCONTRADO)
```

```mutacao
arquivo: apps/api/src/ia/execucao.repository.ts
teste: apps/api/src/ia/ia.int.test.ts › a cláusula de escola das mensagens vale por si: com a pessoa de B e a escola A no contexto, a mensagem de B não é achada
-      .where(and(eq(mensagemAgente.escolaId, escolaId), eq(mensagemAgente.anoLetivoId, requireAnoEmCurso()), eq(mensagemAgente.id, id), eq(mensagemAgente.autor, 'agente'), eq(threadAgente.usuarioId, requireUsuarioId()), isNull(threadAgente.apagadaEm)))
+      .where(and(eq(mensagemAgente.anoLetivoId, requireAnoEmCurso()), eq(mensagemAgente.id, id), eq(mensagemAgente.autor, 'agente'), eq(threadAgente.usuarioId, requireUsuarioId()), isNull(threadAgente.apagadaEm)))
```

```mutacao
arquivo: apps/api/src/ia/execucao.repository.ts
teste: apps/api/src/ia/ia.int.test.ts › a resposta do Assistente é do ano letivo em que foi dada: no ano em curso, a de um ano anterior da mesma pessoa não é achada
-      .where(and(eq(mensagemAgente.escolaId, escolaId), eq(mensagemAgente.anoLetivoId, requireAnoEmCurso()), eq(mensagemAgente.id, id), eq(mensagemAgente.autor, 'agente'), eq(threadAgente.usuarioId, requireUsuarioId()), isNull(threadAgente.apagadaEm)))
+      .where(and(eq(mensagemAgente.escolaId, escolaId), eq(mensagemAgente.id, id), eq(mensagemAgente.autor, 'agente'), eq(threadAgente.usuarioId, requireUsuarioId()), isNull(threadAgente.apagadaEm)))
```

```mutacao
arquivo: apps/api/src/ia/execucao.repository.ts
teste: apps/api/src/assistente/assistente.int.test.ts › o GET da execução devolve a mensagem dela, e deixa de a devolver quando a conversa é apagada
-      .where(and(eq(mensagemAgente.escolaId, escolaId), eq(mensagemAgente.anoLetivoId, requireAnoEmCurso()), eq(mensagemAgente.id, id), eq(mensagemAgente.autor, 'agente'), eq(threadAgente.usuarioId, requireUsuarioId()), isNull(threadAgente.apagadaEm)))
+      .where(and(eq(mensagemAgente.escolaId, escolaId), eq(mensagemAgente.anoLetivoId, requireAnoEmCurso()), eq(mensagemAgente.autor, 'agente'), eq(threadAgente.usuarioId, requireUsuarioId()), isNull(threadAgente.apagadaEm)))
```

```mutacao
arquivo: apps/api/src/ia/execucao.repository.ts
teste: apps/api/src/assistente/assistente.int.test.ts › o GET da execução devolve a mensagem dela, e deixa de a devolver quando a conversa é apagada
-      .where(and(eq(mensagemAgente.escolaId, escolaId), eq(mensagemAgente.anoLetivoId, requireAnoEmCurso()), eq(mensagemAgente.id, id), eq(mensagemAgente.autor, 'agente'), eq(threadAgente.usuarioId, requireUsuarioId()), isNull(threadAgente.apagadaEm)))
+      .where(and(eq(mensagemAgente.escolaId, escolaId), eq(mensagemAgente.anoLetivoId, requireAnoEmCurso()), eq(mensagemAgente.id, id), eq(threadAgente.usuarioId, requireUsuarioId()), isNull(threadAgente.apagadaEm)))
```

```mutacao
arquivo: apps/api/src/ia/execucao.repository.ts
teste: apps/api/src/ia/ia.int.test.ts › a mensagem que o resultado aponta só sai se for da conversa de quem pede, mesmo com a referência forjada
-      .where(and(eq(mensagemAgente.escolaId, escolaId), eq(mensagemAgente.anoLetivoId, requireAnoEmCurso()), eq(mensagemAgente.id, id), eq(mensagemAgente.autor, 'agente'), eq(threadAgente.usuarioId, requireUsuarioId()), isNull(threadAgente.apagadaEm)))
+      .where(and(eq(mensagemAgente.escolaId, escolaId), eq(mensagemAgente.anoLetivoId, requireAnoEmCurso()), eq(mensagemAgente.id, id), eq(mensagemAgente.autor, 'agente'), isNull(threadAgente.apagadaEm)))
```

```mutacao
arquivo: apps/api/src/ia/execucao.repository.ts
teste: apps/api/src/assistente/assistente.int.test.ts › o GET da execução devolve a mensagem dela, e deixa de a devolver quando a conversa é apagada
-      .where(and(eq(mensagemAgente.escolaId, escolaId), eq(mensagemAgente.anoLetivoId, requireAnoEmCurso()), eq(mensagemAgente.id, id), eq(mensagemAgente.autor, 'agente'), eq(threadAgente.usuarioId, requireUsuarioId()), isNull(threadAgente.apagadaEm)))
+      .where(and(eq(mensagemAgente.escolaId, escolaId), eq(mensagemAgente.anoLetivoId, requireAnoEmCurso()), eq(mensagemAgente.id, id), eq(mensagemAgente.autor, 'agente'), eq(threadAgente.usuarioId, requireUsuarioId())))
```

```mutacao
arquivo: packages/shared/src/assistente/conversa.ts
teste: apps/api/src/assistente/assistente.int.test.ts › o PATCH grava o título aparado: 80 letras com espaços nas pontas, a última fora do plano básico
-    .trim()
     .min(1)
     .regex(/^\P{Cc}*$/u)
```

```mutacao
arquivo: packages/shared/src/assistente/conversa.ts
teste: apps/api/src/assistente/assistente.int.test.ts › o PATCH com título vazio é ENTRADA_INVALIDA, e o título fica
     .trim()
-    .min(1)
+    .min(0)
     .regex(/^\P{Cc}*$/u)
```

```mutacao
arquivo: packages/shared/src/assistente/conversa.ts
teste: apps/api/src/assistente/assistente.int.test.ts › o PATCH com título com quebra de linha no meio é ENTRADA_INVALIDA, e o título fica
-    .regex(/^\P{Cc}*$/u)
```

```mutacao
arquivo: packages/shared/src/assistente/conversa.ts
teste: apps/api/src/assistente/assistente.int.test.ts › o PATCH com título 81 letras é ENTRADA_INVALIDA, e o título fica
-    .refine((titulo) => [...titulo].length <= TAMANHO_MAXIMO_DO_TITULO_DA_CONVERSA),
+    .refine((titulo) => [...titulo].length <= TAMANHO_MAXIMO_DO_TITULO_DA_CONVERSA + 1),
```

```mutacao
arquivo: packages/shared/src/assistente/conversa.ts
teste: apps/api/src/assistente/assistente.int.test.ts › o PATCH grava o título aparado: 80 letras com espaços nas pontas, a última fora do plano básico
-    .refine((titulo) => [...titulo].length <= TAMANHO_MAXIMO_DO_TITULO_DA_CONVERSA),
+    .refine((titulo) => titulo.length <= TAMANHO_MAXIMO_DO_TITULO_DA_CONVERSA),
```


```mutacao
arquivo: apps/api/src/assistente/conversa.repository.ts
teste: apps/api/src/assistente/assistente.int.test.ts › o PATCH e o DELETE da conversa do ano em curso de outra pessoa são NAO_ENCONTRADO para a colega, a coordenação, o aluno e a escola B, e nada muda
falha: renomear(conversaId, 'de outra pessoa'))).toBe(false)
-    return renomeadas.length > 0
+    return true
```

```mutacao
arquivo: apps/api/src/assistente/conversa.repository.ts
teste: apps/api/src/assistente/assistente.int.test.ts › o PATCH e o DELETE da conversa do ano em curso de outra pessoa são NAO_ENCONTRADO para a colega, a coordenação, o aluno e a escola B, e nada muda
falha: renomear(conversaId, 'de outra pessoa'))).toBe(false)
-    return and(eq(threadAgente.escolaId, escolaId), eq(threadAgente.usuarioId, usuarioId), eq(threadAgente.agente, AGENTE), isNull(threadAgente.apagadaEm))
+    return and(eq(threadAgente.usuarioId, usuarioId), eq(threadAgente.agente, AGENTE), isNull(threadAgente.apagadaEm))
```

```mutacao
arquivo: apps/api/src/assistente/assistente.controller.ts
teste: apps/api/src/assistente/assistente.int.test.ts › a resposta do PATCH, que leva o título, sai com `no-store`
falha: toEqual([200, 'no-store'])
   @RequirePermissao('assistente', 'gerir_conversa')
-  @Header('Cache-Control', 'no-store')
```

```mutacao
arquivo: packages/shared/src/assistente/conversa.ts
teste: apps/api/src/assistente/assistente.int.test.ts › o PATCH com título com campo a mais é ENTRADA_INVALIDA, e o título fica
-export const renomearConversaRequestSchema = z.strictObject({
+export const renomearConversaRequestSchema = z.object({
```

Sem bloco: `!(await conversas.renomear(conversaId, titulo))`. A leitura seguinte tem o mesmo filtro da gravação, e sem o `if` a resposta continua `NAO_ENCONTRADO`; o retorno que o alimenta tem o bloco do `return`, provado no contexto cruzado.

## Recomendações sem aplicar

|Revisor e rodada|Recomendação|Destino ou motivo|
|---|---|---|
|`privacy-guardian` 1ª|**Origem do título:** `docs/lgpd.md:70` diz que o título "vem do pedido do professor". Acrescentar que ele também pode ser escrito pelo próprio professor ao renomear, porque um apelido ou nome parcial de aluno digitado ali também escapa da troca de nome.|Tarefa 13.0, que já altera essa linha de `docs/lgpd.md` (13.3); a 3.0 não toca o arquivo. `TODO.md`, dono 13.0|
|`conformidade-reviewer` 1ª|**Tela (10.0):** a confirmação de apagar deve dizer que o artefato continua em Criados, e não pode ser mais longa que o necessário (D59).|Já previsto para a 10.0: `cenarios.md` §3, linha "apagar", traz o texto do diálogo com "O que você criou nela continua em Criados."|
|`privacy-guardian` 2ª e `revisor-geral` 2ª|O `13_task.md` não traz os dois itens que a 3.0 deixou para a 13.0: a origem do título em `docs/lgpd.md` (o professor também o escreve ao renomear) e o DELETE não ir à `main` antes da 13.0.|Tarefa 13.0. A origem do título está no `TODO.md` e a ordem de entrega no `tasks.md`; a linha do `TODO.md` diz que a 13.0 leva os dois para o documento dela ao começar|
|`revisor-geral` 2ª e `infra-guardian` 2ª|A linha do `perguntaDaChave` no `TODO.md` ainda termina com "se ela atrasar, adiantar a troca antes de entrar escola nova", que falava da 12.0.|`TODO.md`: a sobra sai quando o `/corrigir` dessa linha a fechar|
|`revisor-geral` 2ª|A tabela "Recomendações sem aplicar" do `3_task.md` não traz o plano de `mensagemDoAssistente`, o novo dono de `perguntaDaChave` nem os revisores em paralelo.|Recusada: os três foram aplicados (itens 11 a 13 da ordem r1, que pediam linha no `TODO.md`)|
|`test-engineer` 2ª|O `IdPipe` do PATCH e do DELETE tem teste do id fora do formato, mas não tem bloco de mutação.|Recusada: o caso já existe e a guarda de lint reprova `@Param` sem pipe (o próprio `test-engineer` na 1ª rodada)|
|`test-engineer` 2ª|O vermelho falso da pilha de teste compartilhada se repetiu; vale adiantar o item.|Já no `TODO.md`, dono Arquiteto|

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-12-22 22:41:24 | 2026-12-22 22:41:54 | `tenancy-guardian` | 1 | APROVADO | a632c9fce75c281eb |
| 2026-12-22 22:41:37 | 2026-12-22 22:42:38 | `revisor-geral` | 1 | APROVADO | a51d830ab4cdf2d04 |
| 2026-12-22 22:41:26 | 2026-12-22 22:43:17 | `privacy-guardian` | 1 | APROVADO | a213a364b45ef64b7 |
| 2026-12-22 22:41:34 | 2026-12-22 22:44:37 | `test-engineer` | 1 | REPROVADO | a398b1b4fd9e16dc2 |
| 2026-12-22 22:41:29 | 2026-12-22 22:45:50 | `infra-guardian` | 1 | APROVADO | a11d37ea5dd886639 |
| 2026-12-22 22:41:32 | 2026-12-22 22:46:02 | `conformidade-reviewer` | 1 | APROVADO | a4a4834227e6ac587 |
| 2026-12-22 23:20:36 | 2026-12-22 23:20:55 | `tenancy-guardian` | 2 | APROVADO | a72a17afa0276c487 |
| 2026-12-22 23:20:40 | 2026-12-22 23:21:09 | `privacy-guardian` | 2 | APROVADO | a9e6ee5ac7a0cb268 |
| 2026-12-22 23:20:58 | 2026-12-22 23:21:24 | `revisor-geral` | 2 | APROVADO | af1c187fbab9ea703 |
| 2026-12-22 23:20:48 | 2026-12-22 23:22:13 | `conformidade-reviewer` | 2 | APROVADO | a1cee207391bda264 |
| 2026-12-22 23:20:44 | 2026-12-22 23:22:35 | `infra-guardian` | 2 | APROVADO | ac1683121d5131eb2 |
| 2026-12-22 23:20:54 | 2026-12-22 23:24:29 | `test-engineer` | 2 | APROVADO | a73ba2edc242c0522 |
