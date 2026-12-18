# Tarefa 6.0 — A adaptação pendente com a função suspensa só se rejeita

**Funcionalidade:** agentes · **Depende de:** 2.0
**Subagentes obrigatórios:** `conformidade-reviewer`, `tenancy-guardian`, `infra-guardian`, `frontend-reviewer`, `privacy-guardian`
**Porte:** grande

## Objetivo

Com a adaptação suspensa, pela coordenação ou pela Turmma, aprovar a versão adaptada pendente responde `FUNCAO_SUSPENSA` e nada
grava; rejeitar segue; retomada a função, volta a se aprovar; a já aprovada continua valendo. Na tela do professor, Aprovar some,
Rejeitar fica, e o aviso não diz quem suspendeu.

## Contexto necessário

- `techspec.md` §5 "Suspensão" item 4, §7b (a última frase), §7c ("Corridas"), §9 ("Professor"), §13 (a janela residual)
- `prd.md` RF14, §4 (Professor), §6 (a última regra)
- `cenarios.md` §2 (RF14, as duas linhas), §4 ("Aprovar a adaptação × suspender")
- `.claude/rules/70` (item 3), `80` (item 7), `50` (itens 5 e 8)
- Código: `apps/api/src/entrega/entrega.service.ts:94` (`decidir`) e o docblock de `:59`, que hoje diz o contrário;
  `apps/api/src/entrega/entrega.int.test.ts:410` (o caso que prova o contrário, a reescrever) e `apps/api/src/artefato/artefato.int.test.ts:1178`
  (aprova a adaptação pendente com a função suspensa: também a reescrever); `packages/core/src/ia/suspensao.ts`
  (`exigirFuncaoAtiva`); `apps/web/src/areas/professor/artefatos/entregas.ts:79` (`avisoDaFuncaoSuspensa`, que hoje diz "continua esperando a sua decisão") e `:129` (`decideAqui`);
  `apps/web/src/areas/professor/assistente/Time.tsx:340`
- Da 1.0: `SuspensaoRepository` já lê as duas tabelas; o caso "pela Turmma" insere a linha por SQL. O texto "suspensa nesta escola" nos
  outros avisos é da 7.0: aqui só o da adaptação pendente

## Subtarefas

- [x] 6.1 — `decidir`: na aprovação de `versao_adaptada`, `select … for update` da entrega e depois
  `exigirFuncaoAtiva(new SuspensaoRepository(tx), 'adaptacao')` na mesma conexão; rejeitar não consulta; o docblock acompanha
- [x] 6.2 — A tela: com a adaptação suspensa (o `suspensa` do time), Aprovar some e Rejeitar fica; o aviso "Esta função está suspensa nesta
  escola: a versão adaptada só pode ser rejeitada"
- [x] 6.3 — `docs/interface.md`, a entrega do Assistente no Time; busca pelo texto antigo ("continua esperando a sua decisão", "continua podendo ser
  aprovad") em `apps/web/src`, `e2e/` e `docs/`, com cada ocorrência trocada ou justificada
- [x] 6.4 — Testes

## Arquivos previstos

| Arquivo | Novo ou alterado |
|---|---|
| `apps/api/src/entrega/entrega.service.ts` | alterado |
| `apps/api/src/entrega/entrega.repository.ts` | alterado |
| `apps/api/src/entrega/entrega.int.test.ts` | alterado |
| `apps/api/src/artefato/artefato.int.test.ts` | alterado |
| `apps/web/src/areas/professor/artefatos/entregas.ts` | alterado |
| `apps/web/src/areas/professor/artefatos/entregas.test.ts` | alterado |
| `apps/web/src/areas/professor/assistente/Time.tsx` | alterado |
| `apps/web/src/areas/professor/assistente/Time.test.tsx` | alterado |
| `e2e/professor-entregas.spec.ts` | alterado |
| `docs/interface.md` | alterado |

## Testes que provam a regra

| Cenário | Tipo | O que prova | O que distingue | Caso |
|---|---|---|---|---|
| adaptação suspensa pela coordenação: aprovar | integração | `FUNCAO_SUSPENSA`; nada gravado nem auditado | caso de `entrega.int.test.ts` reescrito | `entrega.int.test.ts › suspensa por coordenacao, aprovar é FUNCAO_SUSPENSA` e `› a entrega pendente de uma função suspensa continua na lista` (o caso de hoje, reescrito) |
| o mesmo, suspensa pela Turmma na escola | integração | a porta decide | sem linha da coordenação | `entrega.int.test.ts › suspensa por turmma na escola, aprovar é FUNCAO_SUSPENSA` (confere que não há linha da coordenação) |
| o mesmo, suspensa pela Turmma em todas | integração | | só a linha global | `entrega.int.test.ts › suspensa por turmma em todas, aprovar é FUNCAO_SUSPENSA` |
| rejeitar com a função suspensa | integração | grava, com justificativa | a mesma suspensão | `entrega.int.test.ts › suspensa por coordenacao, rejeitar grava` (e as duas da Turmma): estado, autor, justificativa e a auditoria |
| retomada a função, aprovar | integração | grava | a entrega recusada antes | `entrega.int.test.ts › retomada a função` (as três origens) e `› com as duas origens vigentes, retomar uma não libera` |
| a aprovada antes da suspensão | integração | continua aplicável | aplicada com a função suspensa | `entrega.int.test.ts › a versão aprovada antes da suspensão` (as três origens): a aplicação à turma responde 201 com a função suspensa |
| outra função suspensa | integração | não segura a aprovação | `conversa_e_ferramentas` | `entrega.int.test.ts › a conversa e as ferramentas suspensas, que é outra função` (nas duas origens) |
| adaptação suspensa em B | integração | A aprova | coordenação e Turmma, mesma função | `entrega.int.test.ts › com a adaptação de B suspensa (…), a professora de A não alcança a entrega de B` (as três origens: `NAO_ENCONTRADO`, igual ao inexistente, nunca `FUNCAO_SUSPENSA`), `› a adaptação suspensa só na escola B` (as três origens; "em todas" recusa também em A) e, no repository, `› a entrega de A não é listada nem decidida pela professora de B` (`lock` com o contexto errado) |
| o caso de `artefato.int.test.ts:1178` reescrito | integração | a pendente só se rejeita | hoje ele aprova | `artefato.int.test.ts › com a Adaptação suspensa em A, o POST é recusado` |
| aprovar × suspender, entrega travada por terceira conexão | integração | a aprovação espera e recusa | padrão sem `for update` | `entrega.int.test.ts › a suspensão que se confirma enquanto a aprovação espera a trava da entrega` |
| suspensão depois da leitura da aprovação | integração | fica aprovada (janela da §13) | | `entrega.int.test.ts › a suspensão que se confirma depois de a aprovação ler` (o gatilho de teste para a gravação, com a leitura já feita) |
| a pendente com a adaptação suspensa | unidade de tela | sem Aprovar; Rejeitar fica | com a função ativa, os dois | `Time.test.tsx › com a adaptação suspensa, a pendente perde o Aprovar` e `entregas.test.ts › o Aprovar some com a função suspensa` |
| o aviso da suspensa | unidade de tela | "suspensa nesta escola: … só pode ser rejeitada" | não diz quem | `Time.test.tsx › o aviso diz que a função está suspensa nesta escola` e `entregas.test.ts › D60: a entrega pendente de função suspensa` |
| a professora rejeita a suspensa | e2e `chromebook` e `celular` | aviso, sem Aprovar, rejeita | sem suspensão, Aprovar aparece | `e2e/professor-entregas.spec.ts › Aprovar mostra o que vai acontecer antes de confirmar` (a primeira metade, sem suspensão, aprova; a segunda suspende e rejeita) |
| 1366 × 768 e 360 px, com o aviso | e2e | `paginaNaoRola`; nada rola de lado | | o mesmo caso, com o aviso na tela: `paginaNaoRola` a 1366 × 768, `horizontalOverflow` 0 nos dois |
| estados do Time | unidade de tela | os de hoje; aviso só com a leitura | | `Time.test.tsx › o time ainda carregando, ou com a leitura falhando, não afirma a suspensão` (a metade em que a leitura chega e o Aprovar some é a do caso da tela aberta, logo abaixo) |
| suspensa com a tela aberta, aprovar | unidade de tela | erro no item; relê; Aprovar some | | `Time.test.tsx › suspensa com a tela aberta, aprovar é recusado` (o pedido preso e a releitura presa), `› a entrega que outra aba já decidiu` e `› outro erro da decisão fica no diálogo`; e2e no mesmo caso de cima |
| a professora de B na aba da de A | e2e | não vê o aviso de A | B sem suspensão | o mesmo caso do e2e, no fim: a leitura do time de B presa, o aviso de A como controle, e nem com a leitura presa o aviso de A aparece |
| não se aplicam | — | mesma entrada e resposta atrasada (sem link); log | | não se aplicam: a tela não tem link nem token, e a decisão atrasada de outra entrada é a do pedido preso do caso da tela aberta; a tarefa não escreve linha de log nem lê saída de modelo |

## Como testar

- API: reescreva `apps/api/src/entrega/entrega.int.test.ts › a entrega pendente de uma função suspensa continua na lista…` (l. 410) e
  copie a forma de `apps/api/src/atividade/correcao/correcao.int.test.ts › com a função suspensa na escola o lote pendente não se
  aprova, e nada é gravado; rejeitar continua valendo`.
- Corrida: uma terceira conexão segura `for update` na entrega; `esperarNaTrava` (`apps/api/test/write-block-trigger.ts`) com um
  padrão que só a aprovação casa, e a asserção é o estado no banco, não o prazo. A mutação que tira o `.for('update')` fica vermelha antes dela: sem a trava a aprovação deixa de esperar nela (passa a esperar no `update`, que o padrão não casa), e é o `aguardar` de `esperarNaTrava` que esgota; é o vermelho certo, porque a aprovação deixou de esperar na trava, e a asserção sobre o banco é a que prova o resultado quando a espera acontece.
- Tela: `Time.test.tsx`; o pedido preso com `rede.segurar()`, como em `apps/web/src/areas/professor/atividades/Aprovar.test.tsx`.
- e2e: `e2e/professor-entregas.spec.ts › Aprovar mostra o que vai acontecer antes de confirmar…`, nos projetos `chromebook` e `celular`.
- Comando: `npx vitest run --project integracao apps/api/src/entrega/entrega.int.test.ts`.
- Telas: `professora`, `/professor/time/assistente` (`apps/web/src/paths.ts:25`), a entrega de adaptação pendente com a adaptação suspensa.

## Autoconferência

As 13 perguntas do `task-template.md`, respondidas antes de codar.

1. **Mutações**: um bloco por cláusula, na seção "Mutações": `lock` (o escopo, o id, o `for update`), as duas linhas de guarda de `#conferirAAdaptacaoAtiva` (o `NAO_ENCONTRADO` é motivo), a chamada de `exigirFuncaoAtiva` e a função que ela confere, a ordem trava → leitura, o `if` do `decidir` (tirado e invertido), `avisoDaFuncaoSuspensa`, `canAprovarAqui`, o ramo `FUNCAO_SUSPENSA` do `onError` (cada linha), a linha de `falhaDaDecisao` (um bloco para `decidir.isError`, o `!` e o grupo todo; os dois códigos de erro dentro dele têm motivo, na seção das mutações), `canAprovarAqui(entrega, suspensa)` no JSX e a `funcaoSuspensa` que a tela lê. O `--faltando` está vazio.
2. **O texto novo já aparece na tela?** `grep -rln 'suspensa nesta escola' e2e apps/web/src`: `entregas.ts` (o texto), `entregas.test.ts`, `Time.test.tsx` e `e2e/professor-entregas.spec.ts` são os que o contam. `agentes.spec.ts` e `professor-aprovar.spec.ts` citam outras frases com as mesmas palavras (a da Governança e a da tela de aprovar) e não passam pela tela do Assistente; ficam como estão. O texto antigo da adaptação saiu do e2e que o citava, e o spec foi rodado inteiro (16 casos, nos dois projetos).
3. **O que distingue**: a origem da suspensão (três), a outra função (`conversa_e_ferramentas`), a outra escola (B), a decidida com a função suspensa (o código do erro), e a retomada. O `lock` é lido com o contexto de B, da colega de outra turma e da de outra disciplina, e no ano anterior.
4. **Alguma checagem responde antes?** `porId` (escopo) vem antes da trava, e o `ENTRADA_INVALIDA` do lote vem antes de tudo: o teste de B recebe `NAO_ENCONTRADO` e nunca `FUNCAO_SUSPENSA`. O caso da corrida confere, no banco, que a aprovação **esperou** na trava (`esperarNaTrava`) antes de a suspensão entrar.
5. **A asserção olha o resultado?** O estado, o autor e a auditoria no banco; na tela, o aviso depois de a leitura do time voltar, com a releitura presa, e o `role="alert"` do diálogo vazio enquanto ela está presa.
6. **Guarda nova**: nenhuma.
7. **Comentários**: os docblocks de `entrega.service.ts`, `entrega.ts` (schema), `suspensao.repository.ts`, `ia/README.md`, `docs/mvp-contratos.md` e `docs/mvp-rapido.md` diziam o contrário e foram corrigidos; o `grep` do texto antigo (subtarefa 6.3) vem a seguir.

   **A busca pelo texto antigo (6.3)**, `grep -rn "continua esperando a sua decisão\|continua podendo ser aprovad\|continuam podendo ser aprovad\|continua podendo ser decidid" apps/web/src apps/api/src packages e2e docs`, depois da tarefa:
   
   - `apps/web/src/areas/professor/artefatos/entregas.ts` (o último ramo de `avisoDaFuncaoSuspensa`): fica, **justificada**: é a função que nenhuma entrega de hoje tem, e para ela o texto é verdade;
   - `apps/web/src/areas/coordenacao/governanca/textos-da-governanca.ts` e o teste dele: o `EFEITO_DA_SUSPENSAO` é da 5.0 (RF15), que o troca;
   - `docs/mvp-rapido.md:218`: é a decisão do Joaquim de 04/12/2026, que fica, com a linha da 6.0 acrescentada logo depois;
   - `docs/roteiro-da-demonstracao.md:312` ("O que já foi produzido continua podendo ser decidido pela professora"): é a fala do passo 6, da 5.4, que reescreve o roteiro;
   - trocadas: `entrega.service.ts`, `entrega.ts` (o schema), `suspensao.repository.ts`, `packages/core/src/ia/README.md`, `docs/mvp-contratos.md`, e o e2e (`professor-entregas.spec.ts`) e o `entregas.test.ts`, que citavam o texto da adaptação.

8. **Divergência**: nenhuma de desenho. O que a spec calava (a decidida antes da trava, o diálogo que fecha, a linha do alto) está no `techspec.md` §5, "Ao implementar a 6.0".
9. **Peça que já existe**: `exigirFuncaoAtiva` e `SuspensaoRepository` (a porta), `funcaoSuspensa` da tela, `esperarNaTrava`, `WriteBlockTrigger`; nada novo no `core`.
10. **Corrida**: aprovar × suspender com a ordem forçada (a terceira conexão segura a entrega), e a janela residual com o gatilho de teste `before update` na entrega; as duas aprovações em `Promise.all` com a função ativa.
11. **Isolamento e coluna "Caso"**: a coluna está preenchida; o `lock` tem o caso de repository com o contexto de B, da colega e da de Física, e com o ano anterior.
12. **Guardiões**: `conformidade-reviewer` (regra 70, item 3: a aprovação recusada, a rejeição que grava), `tenancy-guardian` (o `lock` no alcance), `infra-guardian` (a trava da regra 80, item 7, e a leitura na mesma conexão), `frontend-reviewer` (o aviso, o celular a 360 px, a releitura), `privacy-guardian` (nenhum dado novo: a decisão grava o mesmo, a justificativa segue só na linha, e a recusa não grava nem audita). O índice de achados não tem linha da 6.0.
13. **Medida de número da spec**: a tarefa não tem número a medir.

## Fora do escopo desta tarefa

Os outros textos que dizem quem suspendeu e a guarda (7.0). O texto da Governança (5.0).

## Divergências resolvidas nesta tarefa

Nenhuma. O que a Tech Spec não dizia está em `techspec.md` §5, "Ao implementar a 6.0".

## Mutações

--faltando: 0 linhas (27 blocos, 6 motivos)

O bloco que tira `.for('update')` fica vermelho no `aguardar` de `esperarNaTrava`, e não na asserção sobre o banco: sem a trava a aprovação passa a esperar no `update`, que o padrão do caso não casa, e o vermelho é o certo (a aprovação deixou de esperar na trava). Cada bloco foi aplicado, com o teste isolado, e deu vermelho; as mutações dos testes de integração rodam no banco da bancada (`educa-teste`).

```mutacao
arquivo: apps/api/src/entrega/entrega.repository.ts
teste: apps/api/src/entrega/entrega.int.test.ts › a entrega de A não é listada nem decidida pela professora de B
falha: .lock(entregaId))).toBeUndefined()
      .from(entrega)
-      .where(and(this.#noAlcance(), eq(entrega.id, id)))
+      .where(and(eq(entrega.id, id)))
      .for('update')
```

```mutacao
arquivo: apps/api/src/entrega/entrega.repository.ts
teste: apps/api/src/entrega/entrega.int.test.ts › a adaptação pendente com a função suspensa só se rejeita
      .from(entrega)
-      .where(and(this.#noAlcance(), eq(entrega.id, id)))
+      .where(and(this.#noAlcance()))
      .for('update')
```

```mutacao
arquivo: apps/api/src/entrega/entrega.repository.ts
teste: apps/api/src/entrega/entrega.int.test.ts › a suspensão que se confirma enquanto a aprovação espera a trava da entrega
      .where(and(this.#noAlcance(), eq(entrega.id, id)))
-      .for('update')
    return linha?.estado
```

```mutacao
arquivo: apps/api/src/entrega/entrega.service.ts
teste: apps/api/src/entrega/entrega.int.test.ts › a já decidida, com a função suspensa, responde ENTREGA_JA_DECIDIDA
    if (estado === undefined) throw new DomainException(ErrorCode.NAO_ENCONTRADO)
-    if (estado !== 'pendente') throw new DomainException(ErrorCode.ENTREGA_JA_DECIDIDA)
    await exigirFuncaoAtiva(new SuspensaoRepository(tx), 'adaptacao')
```

```mutacao
arquivo: apps/api/src/entrega/entrega.service.ts
teste: apps/api/src/entrega/entrega.int.test.ts › suspensa por coordenacao, aprovar é FUNCAO_SUSPENSA
    if (estado !== 'pendente') throw new DomainException(ErrorCode.ENTREGA_JA_DECIDIDA)
-    await exigirFuncaoAtiva(new SuspensaoRepository(tx), 'adaptacao')
  }
```

```mutacao
arquivo: apps/api/src/entrega/entrega.service.ts
teste: apps/api/src/entrega/entrega.int.test.ts › a conversa e as ferramentas suspensas, que é outra função
    if (estado !== 'pendente') throw new DomainException(ErrorCode.ENTREGA_JA_DECIDIDA)
-    await exigirFuncaoAtiva(new SuspensaoRepository(tx), 'adaptacao')
+    await exigirFuncaoAtiva(new SuspensaoRepository(tx), 'conversa_e_ferramentas')
  }
```

```mutacao
arquivo: apps/api/src/entrega/entrega.service.ts
teste: apps/api/src/entrega/entrega.int.test.ts › a suspensão que se confirma enquanto a aprovação espera a trava da entrega
-    const estado = await entregas.lock(entregaId)
+    await exigirFuncaoAtiva(new SuspensaoRepository(tx), 'adaptacao')
+    const estado = await entregas.lock(entregaId)
    if (estado === undefined) throw new DomainException(ErrorCode.NAO_ENCONTRADO)
    if (estado !== 'pendente') throw new DomainException(ErrorCode.ENTREGA_JA_DECIDIDA)
-    await exigirFuncaoAtiva(new SuspensaoRepository(tx), 'adaptacao')
  }
```

```mutacao
arquivo: apps/api/src/entrega/entrega.service.ts
teste: apps/api/src/entrega/entrega.int.test.ts › suspensa por coordenacao, aprovar é FUNCAO_SUSPENSA
-      if (pedido.decisao === 'aprovar') await this.#conferirAAdaptacaoAtiva(tx, entregas, id)
      const estado = pedido.decisao === 'aprovar' ? 'aprovada' : 'rejeitada'
```

```mutacao
arquivo: apps/api/src/entrega/entrega.service.ts
teste: apps/api/src/entrega/entrega.int.test.ts › suspensa por coordenacao, rejeitar grava
-      if (pedido.decisao === 'aprovar') await this.#conferirAAdaptacaoAtiva(tx, entregas, id)
+      if (pedido.decisao !== 'aprovar') await this.#conferirAAdaptacaoAtiva(tx, entregas, id)
      const estado = pedido.decisao === 'aprovar' ? 'aprovada' : 'rejeitada'
```

```mutacao
arquivo: apps/web/src/areas/professor/artefatos/entregas.ts
teste: apps/web/src/areas/professor/artefatos/entregas.test.ts › D60: a entrega pendente de função suspensa
  if (!suspensa || entrega.estado !== 'pendente') return undefined
-  if (entrega.funcao === 'adaptacao') return AVISO_DA_ADAPTACAO_SUSPENSA
  const decisao = entrega.funcao === 'correcao_de_objetiva'
```

```mutacao
arquivo: apps/web/src/areas/professor/artefatos/entregas.ts
teste: apps/web/src/areas/professor/artefatos/entregas.test.ts › o Aprovar some com a função suspensa e o Rejeitar não
-  return decideAqui(entrega) && !funcaoSuspensa
+  return !funcaoSuspensa
```

```mutacao
arquivo: apps/web/src/areas/professor/artefatos/entregas.ts
teste: apps/web/src/areas/professor/artefatos/entregas.test.ts › o Aprovar some com a função suspensa e o Rejeitar não
-  return decideAqui(entrega) && !funcaoSuspensa
+  return decideAqui(entrega)
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/Time.tsx
teste: apps/web/src/areas/professor/assistente/Time.test.tsx › a entrega que outra aba já decidiu
-      if (erro instanceof ApiError && erro.codigo === ErrorCode.FUNCAO_SUSPENSA) {
+      if (erro instanceof ApiError) {
        definirAviso(AVISO_DA_APROVACAO_RECUSADA_POR_SUSPENSAO)
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/Time.tsx
teste: apps/web/src/areas/professor/assistente/Time.test.tsx › suspensa com a tela aberta, aprovar é recusado
      if (erro instanceof ApiError && erro.codigo === ErrorCode.FUNCAO_SUSPENSA) {
-        definirAviso(AVISO_DA_APROVACAO_RECUSADA_POR_SUSPENSAO)
        await cliente.invalidateQueries({ queryKey: TIME_QUERY_KEY })
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/Time.tsx
teste: apps/web/src/areas/professor/assistente/Time.test.tsx › suspensa com a tela aberta, aprovar é recusado
        definirAviso(AVISO_DA_APROVACAO_RECUSADA_POR_SUSPENSAO)
-        await cliente.invalidateQueries({ queryKey: TIME_QUERY_KEY })
        definirAberta(undefined)
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/Time.tsx
teste: apps/web/src/areas/professor/assistente/Time.test.tsx › suspensa com a tela aberta, aprovar é recusado
        await cliente.invalidateQueries({ queryKey: TIME_QUERY_KEY })
-        definirAberta(undefined)
        return
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/Time.tsx
teste: apps/web/src/areas/professor/assistente/Time.test.tsx › suspensa com a tela aberta, aprovar é recusado
  const turmaDaAberta = aberta === undefined ? undefined : nomes[aberta.entrega.turmaId]
-  const falhaDaDecisao = decidir.isError && !(decidir.error instanceof ApiError && (decidir.error.codigo === ErrorCode.ENTREGA_JA_DECIDIDA || decidir.error.codigo === ErrorCode.FUNCAO_SUSPENSA)) ? errorMessage(decidir.error) : undefined
+  const falhaDaDecisao = !(decidir.error instanceof ApiError && (decidir.error.codigo === ErrorCode.ENTREGA_JA_DECIDIDA || decidir.error.codigo === ErrorCode.FUNCAO_SUSPENSA)) ? errorMessage(decidir.error) : undefined
  const problemaDaJustificativa
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/Time.tsx
teste: apps/web/src/areas/professor/assistente/Time.test.tsx › outro erro da decisão fica no diálogo
  const turmaDaAberta = aberta === undefined ? undefined : nomes[aberta.entrega.turmaId]
-  const falhaDaDecisao = decidir.isError && !(decidir.error instanceof ApiError && (decidir.error.codigo === ErrorCode.ENTREGA_JA_DECIDIDA || decidir.error.codigo === ErrorCode.FUNCAO_SUSPENSA)) ? errorMessage(decidir.error) : undefined
+  const falhaDaDecisao = decidir.isError && (decidir.error instanceof ApiError && (decidir.error.codigo === ErrorCode.ENTREGA_JA_DECIDIDA || decidir.error.codigo === ErrorCode.FUNCAO_SUSPENSA)) ? errorMessage(decidir.error) : undefined
  const problemaDaJustificativa
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/Time.tsx
teste: apps/web/src/areas/professor/assistente/Time.test.tsx › outro erro da decisão fica no diálogo
  const turmaDaAberta = aberta === undefined ? undefined : nomes[aberta.entrega.turmaId]
-  const falhaDaDecisao = decidir.isError && !(decidir.error instanceof ApiError && (decidir.error.codigo === ErrorCode.ENTREGA_JA_DECIDIDA || decidir.error.codigo === ErrorCode.FUNCAO_SUSPENSA)) ? errorMessage(decidir.error) : undefined
+  const falhaDaDecisao = decidir.isError && !(decidir.error instanceof ApiError) ? errorMessage(decidir.error) : undefined
  const problemaDaJustificativa
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/Time.tsx
teste: apps/web/src/areas/professor/assistente/Time.test.tsx › com a adaptação suspensa, a pendente perde o Aprovar
-                            {aprova && <Button variante="oficial" onClick={() => open(entrega, 'aprovar')}>Aprovar<span className="sr-only"> {entrega.titulo}</span></Button>}
+                            {decideAqui(entrega) && <Button variante="oficial" onClick={() => open(entrega, 'aprovar')}>Aprovar<span className="sr-only"> {entrega.titulo}</span></Button>}
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/Time.tsx
teste: apps/web/src/areas/professor/assistente/Time.test.tsx › com a adaptação suspensa, a pendente perde o Aprovar
                    const suspensa = funcaoSuspensa(time.data, entrega.funcao)
-                    const suspensao = avisoDaFuncaoSuspensa(entrega, suspensa)
+                    const suspensao = avisoDaFuncaoSuspensa(entrega, false)
                    const aprova = canAprovarAqui(entrega, suspensa)
                    return (
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/Time.tsx
teste: apps/web/src/areas/professor/assistente/Time.test.tsx › o aviso diz que a função está suspensa nesta escola
-                    const suspensa = funcaoSuspensa(time.data, entrega.funcao)
+                    const suspensa = funcaoSuspensa(time.data, 'conversa_e_ferramentas')
                    const suspensao = avisoDaFuncaoSuspensa(entrega, suspensa)
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/Time.tsx
teste: apps/web/src/areas/professor/assistente/Time.test.tsx › com a adaptação suspensa, a pendente perde o Aprovar
                    const suspensao = avisoDaFuncaoSuspensa(entrega, suspensa)
-                    const aprova = canAprovarAqui(entrega, suspensa)
+                    const aprova = canAprovarAqui(entrega, false)
                    return (
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/Time.tsx
teste: apps/web/src/areas/professor/assistente/Time.test.tsx › com a adaptação suspensa, a pendente perde o Aprovar
-                            {aprova && <Button variante="oficial" onClick={() => open(entrega, 'aprovar')}>Aprovar<span className="sr-only"> {entrega.titulo}</span></Button>}
+                            {aprova && null}
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/Time.tsx
teste: apps/web/src/areas/professor/assistente/Time.test.tsx › a entrega que outra aba já decidiu
-                            {decideAqui(entrega) && <Button variante="perigo" onClick={() => open(entrega, 'rejeitar')}>Rejeitar…<span className="sr-only"> {entrega.titulo}</span></Button>}
+                            {true && <Button variante="perigo" onClick={() => open(entrega, 'rejeitar')}>Rejeitar…<span className="sr-only"> {entrega.titulo}</span></Button>}
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/Time.tsx
teste: apps/web/src/areas/professor/assistente/Time.test.tsx › com a adaptação suspensa, a pendente perde o Aprovar
-                            {decideAqui(entrega) && <Button variante="perigo" onClick={() => open(entrega, 'rejeitar')}>Rejeitar…<span className="sr-only"> {entrega.titulo}</span></Button>}
+                            {decideAqui(entrega) && null}
```

```mutacao
arquivo: apps/api/src/entrega/entrega.service.ts
teste: apps/api/src/entrega/entrega.int.test.ts › a professora de A não alcança a entrega de B
     const decidida = await this.banco.transaction(async (tx) => {
-      const entregas = new EntregaRepository(tx)
+      const entregas = new EntregaRepository(tx)
+      if (pedido.decisao === 'aprovar') await exigirFuncaoAtiva(new SuspensaoRepository(tx), 'adaptacao')
       const pendente = await entregas.porId(id)
```

Os termos e linhas que ficam **sem bloco**, com o motivo:

- `if (estado === undefined) throw new DomainException(ErrorCode.NAO_ENCONTRADO)`: a entrega que sai do alcance **entre** a primeira leitura (`porId`) e a trava (o vínculo desfeito no meio). O banco de teste não força essa ordem sem mudar o código de produção, e sem a linha o caminho cai em `ENTREGA_JA_DECIDIDA`, que também é recusa e também não grava; o que o `lock` devolve com o contexto errado está provado no repository (primeiro bloco).
- `decidir.error instanceof ApiError`: estreita o tipo para ler `codigo`; num erro que não é `ApiError` o `codigo` é indefinido, e as duas comparações dão falso do mesmo jeito.
- `erro instanceof ApiError`: o mesmo, no `onError`.
- `return`: o que vem depois do ramo da suspensão devolve na primeira linha para qualquer código que não seja `ENTREGA_JA_DECIDIDA`; o `return` explícito só diz isso, e tirá-lo não muda o que a tela faz.
- `decidir.error.codigo === ErrorCode.ENTREGA_JA_DECIDIDA` e `decidir.error.codigo === ErrorCode.FUNCAO_SUSPENSA` (e o grupo `!(decidir.error instanceof ApiError && (decidir.error.codigo === ErrorCode.ENTREGA_JA_DECIDIDA || decidir.error.codigo === ErrorCode.FUNCAO_SUSPENSA))` inteiro): são o cinto de segurança da linha, e hoje nenhum caso os alcança. O `useMutation` do TanStack só põe a mutação em `error` **depois** de o `onError` terminar, e o `onError` desses dois códigos fecha o diálogo (`definirAberta(undefined)`) antes disso; enquanto ele espera a releitura a mutação segue `pending` (`decidir.isError` é falso), e o `open` zera a mutação (`decidir.reset()`) antes de abrir outro diálogo. Foi aplicado, no portão, o bloco que tira cada um dos dois códigos e o que tira o grupo, com o caso da releitura presa de cada código (`Time.test.tsx › suspensa com a tela aberta…` e `› a entrega que outra aba já decidiu…`): os três ficaram **verdes**, e por isso saíram do documento em vez de entrar como bloco que não prova nada. O termo `decidir.isError` e o `!` que tiram a falha dos outros erros têm bloco e ficam vermelhos.
- `new SuspensaoRepository(tx)`: ler a suspensão pela mesma conexão ou por outra dá o mesmo resultado no banco de teste, porque a leitura não espera trava; a razão da mesma conexão é não pedir uma segunda ao pool com a entrega travada (como `aprovarLote`, em `correcao.service.ts`).

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| conformidade-reviewer (1ª), revisor-geral (1ª) | `textos-da-governanca.ts:172` e `:184`: `EFEITO_DA_SUSPENSAO.adaptacao` ainda diz que a pendente "continua podendo ser aprovado ou rejeitado"; o `textos-da-governanca.test.ts:170` exige esse texto | Tarefa 5.0 (a 5.3 é a dona da troca, RF15). A tarefa 6.0 declara em "Fora do escopo" o texto da Governança. Tem de estar certo antes de a `spec/agentes` ir à `develop` |
| conformidade-reviewer (1ª) | `docs/roteiro-da-demonstracao.md:312`: "O que já foi produzido continua podendo ser decidido pela professora" | Tarefa 5.4, que reescreve o roteiro (já está na justificativa da busca 6.3) |
| frontend-reviewer (1ª), privacy-guardian (1ª) | `Time.tsx:223` ainda mostra o selo "Suspensa pela coordenação", e o aviso da correção em `entregas.ts` (`avisoDaFuncaoSuspensa`) diz "A coordenação suspendeu a função…": passam a mentir quando quem suspendeu foi a Turmma, e expõem a origem | Tarefa 7.0 (subtarefa 7.4), que troca os outros avisos; a tarefa 6.0 declara em "Fora do escopo" os outros textos que dizem quem suspendeu. A validação confere que a 7.0 fecha o ponto |
| conformidade-reviewer (1ª) | A fala "As discursivas de … estão corrigidas" (`entregas.ts:62`, foto celular-2) no balão com o selo IA encosta na D55; sugere "Você corrigiu as discursivas de…" e um teste que prenda a frase | `TODO.md`: o texto vem de tarefa anterior e está fora do diff da 6.0; entra como item com o parecer do revisor |
| frontend-reviewer (1ª) | Com a suspensão chegando com a tela aberta, a linha de aviso do alto pode ficar fora da vista a 360 px; o foco poderia ir ao item afetado ("gosto") | Recusada: mudar o foco é comportamento novo que o PRD (RF14) e a Tech Spec §9 não pedem; o aviso do item, sob o Rejeitar, cobre o caso quando a professora rola até ele |
| frontend-reviewer (1ª) | A vitrine não tem o estado suspenso: vale uma foto dele na validação, com o aviso sob o Rejeitar a 360 px | Validador, no fim da spec (fotografa cada requisito com tela) |
| infra-guardian (1ª) | `entrega.repository.ts:117`: `.for('no key update')` basta, e evita conflito com o `key share` de chave estrangeira; sem efeito hoje | `TODO.md`, junto com `correcao.repository.ts:204`, que a tarefa não toca; trocar o modo da trava aqui sozinho muda o que a corrida prova e deixa os dois repositórios diferentes |
| test-engineer (2ª) | Uma frase no bloco de mutação de `exigirFuncaoAtiva` antes de `porId`, dizendo que só "turmma em todas" o deixa vermelho | Recusada: o bloco vale como está (o revisor mesmo o diz), e a prova das outras duas origens é o `NAO_ENCONTRADO` igual ao inexistente, que o caso confere nas três |
| test-engineer (2ª) | Citar na tabela "Testes que provam a regra" a asserção nova de que a justificativa não vai para a auditoria | Recusada: a regra 20, item 10 já tem o caso da rejeição fora da suspensão, que confere `JSON.stringify(auditorias)` sem a justificativa |
| revisor-geral (2ª) | O caso do time carregando prova só a metade sem suspensão; a outra metade depende do caso da tela aberta | Sem ação: está coberta (`Time.test.tsx`, caso da tela aberta); o nome do caso já aponta para ele |
| revisor-geral, conformidade-reviewer, privacy-guardian, infra-guardian, frontend-reviewer (2ª) | As mesmas da 1ª rodada: a fala das discursivas, o `.for('no key update')`, o selo e o aviso da coordenação, o `EFEITO_DA_SUSPENSAO` | Já têm destino nas linhas acima (`TODO.md`, tarefas 5.0 e 7.0) |
| frontend-reviewer (2ª) | O Aprovar e o Rejeitar em linha longa única dificultam o diff ("só gosto") | Recusada: a forma é a que o `revisor-geral` pediu na 1ª rodada, para os dois botões seguirem a mesma |


## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-12-17 03:10:07 | 2026-12-17 03:10:39 | `tenancy-guardian` | 1 | APROVADO | ada2ed2ea3086a413 |
| 2026-12-17 03:10:16 | 2026-12-17 03:10:55 | `frontend-reviewer` | 1 | APROVADO | a4a0cbba7955c2c7c |
| 2026-12-17 03:10:21 | 2026-12-17 03:11:00 | `privacy-guardian` | 1 | APROVADO | aaa8d186cc5574269 |
| 2026-12-17 03:10:02 | 2026-12-17 03:11:09 | `conformidade-reviewer` | 1 | APROVADO | a55135c042f7c476c |
| 2026-12-17 03:10:11 | 2026-12-17 03:11:10 | `infra-guardian` | 1 | APROVADO | ae5df0ccedd7852e2 |
| 2026-12-17 03:10:30 | 2026-12-17 03:11:26 | `revisor-geral` | 1 | APROVADO | a3f0bf9c243487740 |
| 2026-12-17 03:10:25 | 2026-12-17 03:12:37 | `test-engineer` | 1 | APROVADO | ae93bc953f5ac2acd |
| 2026-12-17 04:27:22 | 2026-12-17 04:27:50 | `conformidade-reviewer` | 2 | APROVADO | ab78b691d1de2b58a |
| 2026-12-17 04:27:35 | 2026-12-17 04:27:54 | `tenancy-guardian` | 2 | APROVADO | afb790bdb4c54c71d |
| 2026-12-17 04:27:59 | 2026-12-17 04:28:13 | `frontend-reviewer` | 2 | APROVADO | a7ee3a564d5f3a9c1 |
| 2026-12-17 04:27:48 | 2026-12-17 04:28:15 | `infra-guardian` | 2 | APROVADO | addc94d7d721f9236 |
| 2026-12-17 04:28:11 | 2026-12-17 04:28:33 | `privacy-guardian` | 2 | APROVADO | aed9d8ec2ef749a53 |
| 2026-12-17 04:28:42 | 2026-12-17 04:29:02 | `revisor-geral` | 2 | APROVADO | a2f73ed15f668b89f |
| 2026-12-17 04:28:26 | 2026-12-17 04:29:30 | `test-engineer` | 2 | APROVADO | a64048e2b1230d613 |
