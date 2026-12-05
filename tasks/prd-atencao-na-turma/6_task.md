# Tarefa 6.0 — A ficha do aluno: as contestações e os tetos

**Funcionalidade:** atencao-na-turma · **Depende de:** 5.0
**Subagentes obrigatórios:** `tenancy-guardian`, `privacy-guardian`, `conformidade-reviewer`, `infra-guardian`
**Porte:** grande

## Objetivo

A ficha passa a trazer as contestações do aluno nas atividades da professora (o caminho de contestação do RF2 e da D88),
e cada lista dela tem teto, cortado depois dos motivos, com `truncada`.

## Contexto necessário

- `techspec.md` §4 (contestação, tetos), §5 passo 1 (fato (e)), §7
- `prd.md` RF2, RF5
- `cenarios.md` §1 (RF2: contestações e tetos), §2
- `.claude/rules/10`, `20` (itens 4 e 9), `70` (item 6)
- `docs/lgpd.md`, a linha da contestação (~65): quem lê, e o que nunca sai (justificativa, quem decidiu)
- `situacaoDaContestacao` (`packages/core/src/atividade/situacao-da-contestacao.ts`) e
  `apps/api/src/atividade/contestacao/contestacao.repository.ts` (como a F6d lê a contestação)
- `apps/api/src/atividade/atencao/` (3.0 a 5.0): o fato (b) e o `ficha.service.ts`

## Subtarefas

- [x] 6.1 — Fato (e) no `atencao.repository.ts`: as contestações do aluno **nas aplicações do fato (b)**, com atividade,
  questão, a alternativa que o aluno acha certa, `situacao` (por `situacaoDaContestacao`) e datas; sem `justificativa`
  nem `decidida_por`; com o escopo
- [x] 6.2 — Tetos no `ficha.service.ts`, cortados **depois** dos motivos: 60 habilidades por código; as 200 atividades
  mais recentes em cada habilidade e em `entregas[]`; 700 contestações, as abertas primeiro e depois as decididas mais
  recentes; `truncada`
- [x] 6.3 — Testes

## Arquivos previstos

| Arquivo | Novo ou alterado |
|---|---|
| `apps/api/src/atividade/atencao/atencao.repository.ts` | alterado |
| `apps/api/src/atividade/atencao/ficha.service.ts` | alterado |
| `apps/api/src/atividade/atencao/ficha.int.test.ts` | alterado |
| `apps/api/src/atividade/atencao/atencao-isolamento.int.test.ts` | alterado |

## Testes que provam a regra

| Cenário | Tipo | O que prova | O que distingue | Caso |
|---|---|---|---|---|
| contestação aceita com recorrigido pendente | integração | `situacao: 'aceita_esperando'` | | `ficha.int.test.ts`: a aceita pela correção do gabarito: com o recorrigido pendente é aceita_esperando; a contestação da versão adaptada leva a atividade e o título do original |
| contestação recusada | integração | sem `justificativa` nem `decidida_por` no corpo | a justificativa existe no banco | `ficha.int.test.ts`: a recusada: a ficha traz a situação e as datas, sem a justificativa nem quem decidiu |
| contestação do mesmo aluno em outra turma | integração | não aparece | mata ler contestação de outra turma | `ficha.int.test.ts`: a contestação do mesmo aluno numa atividade de outra turma não aparece |
| contestação em atividade de outra professora da turma (outra disciplina) | integração | não aparece (RF5) | a professora das duas disciplinas vê | `ficha.int.test.ts`: a contestação em atividade de Química não aparece na ficha da professora só de Física |
| sem contestação | integração | `contestacoes: []` | | `ficha.int.test.ts`: a aceita pela correção do gabarito (a primeira leitura, antes de contestar, é `contestacoes: []`) |
| 202 atividades, uma habilidade com 201; a entrega mais antiga é um `nao_enviou`; o aluno abaixo da metade nas 201, a mais antiga inclusive | integração | as 200 mais recentes em `entregas[]` e na habilidade, `truncada`, os dois motivos iguais aos de `/atencao` (`atividades` = 201) | mata tirar o `limit`; ficar com as mais antigas; cortar antes dos motivos | `ficha.int.test.ts`: 200 atividades cabem; com 202, ficam as 200 mais recentes |
| 61 habilidades semeadas fora da ordem do código | integração | as 60 primeiras por código, `truncada` | mata habilidades por id ou por inserção | `ficha.int.test.ts`: 60 habilidades cabem; com 61, semeadas fora da ordem do código |
| 701 contestações, as abertas as mais antigas | integração | todas as abertas, depois as decididas mais recentes, `truncada` | mata ordenar sem as abertas primeiro; ficar com as decididas mais antigas | `ficha.int.test.ts`: 700 contestações cabem; com 701; a ordem inteira, com os empates, em: as abertas saem primeiro, a criada por último na frente |
| fato (e) com a escola ou o ano trocados | integração | nada | `segunda-chamada.int.test.ts:425` | `atencao-isolamento.int.test.ts`: no repository, cada leitura com os ids da B não acha nada no contexto da A (`contestacoes` e `tentativas de um aluno`); no repository, as contestações e as tentativas de um aluno são as dele |
| a contestação no log | integração | nenhuma justificativa nem alternativa (regra 20, item 9) | sai se não houver log novo | sai, como a linha prevê: a tarefa não acrescenta chamada de log |

## Como testar

- Contestação: `apps/api/src/atividade/contestacao/contestacao.int.test.ts` (o aluno contesta pela rota) e
  `recusa.int.test.ts` (a recusa com justificativa); a aceita pela correção do gabarito (`corrigirGabaritoNoBanco`).
- Teto das 700 com as abertas: `recusa.int.test.ts:613` ("com mais contestações que o teto…"), o mesmo desenho.
- Tetos de atividade e habilidade: `prova-no-papel/folhas.int.test.ts:250`; semeie por SQL, com datas separadas por construção.
- Comando: `npx vitest run --project integracao apps/api/src/atividade/atencao/ficha.int.test.ts`.
- Sem tela.

## Autoconferência

As 13 perguntas do modelo (`.claude/skills/criar-tasks/task-template.md`), respondidas no plano antes de codar.

## Fora do escopo desta tarefa

A tela das contestações na ficha (10.0).

## Divergências resolvidas nesta tarefa

| Divergência | Motivo | Onde está na spec (`techspec.md` §, id do `cenarios.md`, documento da seção 11) |
|---|---|---|
| A ficha passa a ler só as tentativas do aluno pedido; as extensões continuam as das aplicações abertas | recomendação da 5.0 (`tenancy-guardian`, `privacy-guardian`, `infra-guardian`) destinada a esta tarefa no `TODO.md`: o dado dos colegas não precisa ser lido | `techspec.md` §4, "Fixado na 5.0"; `cenarios.md` §1, "Nas contestações e nos tetos da ficha (6.0)" |
| Ordem das contestações: abertas primeiro, a criada por último na frente; decididas da decisão mais recente para a mais antiga; no empate, a criada por último e o id | a spec dizia só "abertas primeiro" e "as decididas mais recentes" | `techspec.md` §4, "Fixado na 6.0"; `cenarios.md` §1, "Nas contestações e nos tetos da ficha (6.0)" |
| A `situacao` compara com o gabarito do lote aprovado em que o aluno está naquela aplicação, e as contestações não são cortadas pelo `desde` | é o lote que o aluno lê (F6d); a subtarefa pede as das aplicações do fato (b) | `techspec.md` §4, "Fixado na 6.0"; `cenarios.md` §1, "Nas contestações e nos tetos da ficha (6.0)" |
| Os `acertos` e o `total` da habilidade contam todas as atividades, também as que o teto tira de `atividades[]` | o teto é de saída, e a soma tem de fechar com o motivo | `techspec.md` §4, "Fixado na 6.0"; `cenarios.md` §1, "Nas contestações e nos tetos da ficha (6.0)" |
| Medida da ficha em `atencao.int.test.ts` (arquivo fora dos previstos), sem `EXPLAIN` | reaproveita a semente do pior caso da lista; recomendação da 5.0 destinada a esta tarefa; 20 a 33 ms, longe dos 500 ms que pediriam o plano | `techspec.md` §12; `cenarios.md` §1, "Nas contestações e nos tetos da ficha (6.0)" |
| `extensoes([])` sem consulta e a ordem de `vinculosDoAluno` provada no repository | recomendações da 5.0 (`tenancy-guardian`, `test-engineer`) destinadas a esta tarefa | `techspec.md`: não muda; `cenarios.md` §1, "Nas contestações e nos tetos da ficha (6.0)" |

## Mutações

--faltando: 0 linhas (46 blocos, 6 motivos)

Sem bloco, porque o banco já garante a igualdade e o corte não muda resultado nenhum (as junções de `contestacoes`, no `atencao.repository.ts`):

- `eq(atividadeAplicada.escolaId, contestacaoDeQuestao.escolaId)`: a junção é pelo id da aplicação (chave primária, com bloco), e as FKs da contestação para a tentativa, e da tentativa para a aplicação, prendem a mesma escola
- `eq(atividadeAplicada.anoLetivoId, contestacaoDeQuestao.anoLetivoId)`: a mesma cadeia de FKs prende o ano, e a aplicação tem um ano só
- `eq(correcao.escolaId, contestacaoDeQuestao.escolaId)`: a correção é achada pela aplicação e pelo aluno (os dois com bloco), e a aplicação é de uma escola só
- `eq(correcao.anoLetivoId, contestacaoDeQuestao.anoLetivoId)`: a mesma aplicação tem um ano só
- `eq(entrega.escolaId, correcao.escolaId)`: a junção é pelo id da entrega (chave primária, com bloco), e a FK `correcao_lote_da_aplicacao_da_escola_fk` prende a correção ao lote da mesma escola
- `eq(entrega.anoLetivoId, correcao.anoLetivoId)`: a correção (pela tentativa) e o lote prendem o ano à mesma atividade aplicada, que tem um ano só

```mutacao
arquivo: apps/api/src/atividade/atencao/atencao.repository.ts
teste: apps/api/src/atividade/atencao/atencao-isolamento.int.test.ts › no repository, cada leitura com os ids da B não acha nada no contexto da A
falha: .toEqual([])
-      .where(
-        and(
-          eq(tentativaAtividade.escolaId, requireEscolaId()),
+      .where(
+        and(
```

```mutacao
arquivo: apps/api/src/atividade/atencao/atencao.repository.ts
teste: apps/api/src/atividade/atencao/atencao-isolamento.int.test.ts › no repository, cada leitura com os ids da B não acha nada no contexto da A
falha: .toEqual([])
           eq(tentativaAtividade.escolaId, requireEscolaId()),
-          eq(tentativaAtividade.anoLetivoId, requireAnoEmCurso()),
```

```mutacao
arquivo: apps/api/src/atividade/atencao/atencao.repository.ts
teste: apps/api/src/atividade/atencao/atencao-isolamento.int.test.ts › no repository, as contestações e as tentativas de um aluno são as dele
falha: .toEqual([outra])
           eq(tentativaAtividade.anoLetivoId, requireAnoEmCurso()),
-          inArray(tentativaAtividade.atividadeAplicadaId, [...atividadeAplicadaIds]),
```

```mutacao
arquivo: apps/api/src/atividade/atencao/atencao.repository.ts
teste: apps/api/src/atividade/atencao/atencao-isolamento.int.test.ts › no repository, as contestações e as tentativas de um aluno são as dele
falha: expect(await comTentativa(colega.usuarioId))
-          alunoId === undefined ? undefined : eq(tentativaAtividade.alunoId, alunoId),
+          undefined,
```

```mutacao
arquivo: apps/api/src/atividade/atencao/atencao.repository.ts
teste: apps/api/src/atividade/atencao/atencao-isolamento.int.test.ts › no repository, as contestações e as tentativas de um aluno são as dele
falha: expect(consultas).toHaveLength(antes)
   contestacoes(atividadeAplicadaIds: readonly string[], alunoId: string): Promise<ContestacaoDoAlunoNaAplicacao[]> {
-    if (atividadeAplicadaIds.length === 0) return Promise.resolve([])
```

```mutacao
arquivo: apps/api/src/atividade/atencao/atencao.repository.ts
teste: apps/api/src/atividade/atencao/atencao-isolamento.int.test.ts › no repository, as contestações e as tentativas de um aluno são as dele
falha: expect(consultas).toHaveLength(antes)
   extensoes(atividadeAplicadaIds: readonly string[]): Promise<ExtensaoDaAplicacao[]> {
-    if (atividadeAplicadaIds.length === 0) return Promise.resolve([])
```

```mutacao
arquivo: apps/api/src/atividade/atencao/atencao.repository.ts
teste: apps/api/src/atividade/atencao/ficha.int.test.ts › a aceita pela correção do gabarito: com o recorrigido pendente é aceita_esperando
-      .innerJoin(atividadeAplicada, and(eq(atividadeAplicada.escolaId, contestacaoDeQuestao.escolaId), eq(atividadeAplicada.anoLetivoId, contestacaoDeQuestao.anoLetivoId), eq(atividadeAplicada.id, contestacaoDeQuestao.atividadeAplicadaId)))
+      .innerJoin(atividadeAplicada, and(eq(atividadeAplicada.escolaId, contestacaoDeQuestao.escolaId), eq(atividadeAplicada.anoLetivoId, contestacaoDeQuestao.anoLetivoId)))
```

```mutacao
arquivo: apps/api/src/atividade/atencao/atencao.repository.ts
teste: apps/api/src/atividade/atencao/ficha.int.test.ts › a aceita pela correção do gabarito: com o recorrigido pendente é aceita_esperando
-        and(eq(correcao.escolaId, contestacaoDeQuestao.escolaId), eq(correcao.anoLetivoId, contestacaoDeQuestao.anoLetivoId), eq(correcao.atividadeAplicadaId, contestacaoDeQuestao.atividadeAplicadaId), eq(correcao.alunoId, contestacaoDeQuestao.alunoId)),
+        and(eq(correcao.escolaId, contestacaoDeQuestao.escolaId), eq(correcao.anoLetivoId, contestacaoDeQuestao.anoLetivoId), eq(correcao.alunoId, contestacaoDeQuestao.alunoId)),
```

```mutacao
arquivo: apps/api/src/atividade/atencao/atencao.repository.ts
teste: apps/api/src/atividade/atencao/ficha.int.test.ts › a aceita pela correção do gabarito: com o recorrigido pendente é aceita_esperando
-        and(eq(correcao.escolaId, contestacaoDeQuestao.escolaId), eq(correcao.anoLetivoId, contestacaoDeQuestao.anoLetivoId), eq(correcao.atividadeAplicadaId, contestacaoDeQuestao.atividadeAplicadaId), eq(correcao.alunoId, contestacaoDeQuestao.alunoId)),
+        and(eq(correcao.escolaId, contestacaoDeQuestao.escolaId), eq(correcao.anoLetivoId, contestacaoDeQuestao.anoLetivoId), eq(correcao.atividadeAplicadaId, contestacaoDeQuestao.atividadeAplicadaId)),
```

```mutacao
arquivo: apps/api/src/atividade/atencao/atencao.repository.ts
teste: apps/api/src/atividade/atencao/ficha.int.test.ts › a aceita pela correção do gabarito: com o recorrigido pendente é aceita_esperando
-      .innerJoin(entrega, and(eq(entrega.escolaId, correcao.escolaId), eq(entrega.anoLetivoId, correcao.anoLetivoId), eq(entrega.id, correcao.entregaId), eq(entrega.estado, 'aprovada')))
+      .innerJoin(entrega, and(eq(entrega.escolaId, correcao.escolaId), eq(entrega.anoLetivoId, correcao.anoLetivoId), eq(entrega.estado, 'aprovada')))
```

```mutacao
arquivo: apps/api/src/atividade/atencao/atencao.repository.ts
teste: apps/api/src/atividade/atencao/ficha.int.test.ts › a aceita pela correção do gabarito: com o recorrigido pendente é aceita_esperando
-      .innerJoin(entrega, and(eq(entrega.escolaId, correcao.escolaId), eq(entrega.anoLetivoId, correcao.anoLetivoId), eq(entrega.id, correcao.entregaId), eq(entrega.estado, 'aprovada')))
+      .innerJoin(entrega, and(eq(entrega.escolaId, correcao.escolaId), eq(entrega.anoLetivoId, correcao.anoLetivoId), eq(entrega.id, correcao.entregaId)))
```

```mutacao
arquivo: apps/api/src/atividade/atencao/atencao.repository.ts
teste: apps/api/src/atividade/atencao/atencao-isolamento.int.test.ts › no repository, cada leitura com os ids da B não acha nada no contexto da A
falha: .toEqual([])
-      .where(and(eq(contestacaoDeQuestao.escolaId, requireEscolaId()), eq(contestacaoDeQuestao.anoLetivoId, requireAnoEmCurso()), eq(contestacaoDeQuestao.alunoId, alunoId), inArray(contestacaoDeQuestao.atividadeAplicadaId, [...atividadeAplicadaIds])))
+      .where(and(eq(contestacaoDeQuestao.anoLetivoId, requireAnoEmCurso()), eq(contestacaoDeQuestao.alunoId, alunoId), inArray(contestacaoDeQuestao.atividadeAplicadaId, [...atividadeAplicadaIds])))
```

```mutacao
arquivo: apps/api/src/atividade/atencao/atencao.repository.ts
teste: apps/api/src/atividade/atencao/atencao-isolamento.int.test.ts › no repository, cada leitura com os ids da B não acha nada no contexto da A
falha: .toEqual([])
-      .where(and(eq(contestacaoDeQuestao.escolaId, requireEscolaId()), eq(contestacaoDeQuestao.anoLetivoId, requireAnoEmCurso()), eq(contestacaoDeQuestao.alunoId, alunoId), inArray(contestacaoDeQuestao.atividadeAplicadaId, [...atividadeAplicadaIds])))
+      .where(and(eq(contestacaoDeQuestao.escolaId, requireEscolaId()), eq(contestacaoDeQuestao.alunoId, alunoId), inArray(contestacaoDeQuestao.atividadeAplicadaId, [...atividadeAplicadaIds])))
```

```mutacao
arquivo: apps/api/src/atividade/atencao/atencao.repository.ts
teste: apps/api/src/atividade/atencao/atencao-isolamento.int.test.ts › no repository, as contestações e as tentativas de um aluno são as dele
falha: expect(await contestadas([outra], c.aluno.usuarioId))
-      .where(and(eq(contestacaoDeQuestao.escolaId, requireEscolaId()), eq(contestacaoDeQuestao.anoLetivoId, requireAnoEmCurso()), eq(contestacaoDeQuestao.alunoId, alunoId), inArray(contestacaoDeQuestao.atividadeAplicadaId, [...atividadeAplicadaIds])))
+      .where(and(eq(contestacaoDeQuestao.escolaId, requireEscolaId()), eq(contestacaoDeQuestao.anoLetivoId, requireAnoEmCurso()), inArray(contestacaoDeQuestao.atividadeAplicadaId, [...atividadeAplicadaIds])))
```

```mutacao
arquivo: apps/api/src/atividade/atencao/atencao.repository.ts
teste: apps/api/src/atividade/atencao/atencao-isolamento.int.test.ts › no repository, as contestações e as tentativas de um aluno são as dele
falha: expect(await contestadas([lida], c.aluno.usuarioId))
-      .where(and(eq(contestacaoDeQuestao.escolaId, requireEscolaId()), eq(contestacaoDeQuestao.anoLetivoId, requireAnoEmCurso()), eq(contestacaoDeQuestao.alunoId, alunoId), inArray(contestacaoDeQuestao.atividadeAplicadaId, [...atividadeAplicadaIds])))
+      .where(and(eq(contestacaoDeQuestao.escolaId, requireEscolaId()), eq(contestacaoDeQuestao.anoLetivoId, requireAnoEmCurso()), eq(contestacaoDeQuestao.alunoId, alunoId)))
```

```mutacao
arquivo: apps/api/src/atividade/atencao/atencao.repository.ts
teste: apps/api/src/atividade/atencao/ficha.int.test.ts › a aceita pela correção do gabarito: com o recorrigido pendente é aceita_esperando
-        gabaritoDoArtefato: sql<number[]>`jsonb_path_query_array(${artefato.conteudo}, '$.questoes[*].gabarito')`,
+        gabaritoDoArtefato: sql<number[]>`jsonb_path_query_array(${artefato.conteudo}, '$.questoes[*].ausente')`,
```

```mutacao
arquivo: apps/api/src/atividade/atencao/atencao.repository.ts
teste: apps/api/src/atividade/atencao/ficha.int.test.ts › 700 contestações cabem; com 701
-      .orderBy(sql`${contestacaoDeQuestao.decididaEm} desc nulls first`, desc(contestacaoDeQuestao.criadaEm), desc(contestacaoDeQuestao.id))
+      .orderBy(sql`${contestacaoDeQuestao.decididaEm} desc nulls last`, desc(contestacaoDeQuestao.criadaEm), desc(contestacaoDeQuestao.id))
```

```mutacao
arquivo: apps/api/src/atividade/atencao/atencao.repository.ts
teste: apps/api/src/atividade/atencao/ficha.int.test.ts › 700 contestações cabem; com 701
-      .orderBy(sql`${contestacaoDeQuestao.decididaEm} desc nulls first`, desc(contestacaoDeQuestao.criadaEm), desc(contestacaoDeQuestao.id))
+      .orderBy(sql`${contestacaoDeQuestao.decididaEm} asc nulls first`, desc(contestacaoDeQuestao.criadaEm), desc(contestacaoDeQuestao.id))
```

```mutacao
arquivo: apps/api/src/atividade/atencao/atencao.repository.ts
teste: apps/api/src/atividade/atencao/ficha.int.test.ts › as abertas saem primeiro, a criada por último na frente
-      .orderBy(sql`${contestacaoDeQuestao.decididaEm} desc nulls first`, desc(contestacaoDeQuestao.criadaEm), desc(contestacaoDeQuestao.id))
+      .orderBy(sql`${contestacaoDeQuestao.decididaEm} desc nulls first`, desc(contestacaoDeQuestao.id))
```

```mutacao
arquivo: apps/api/src/atividade/atencao/atencao.repository.ts
teste: apps/api/src/atividade/atencao/ficha.int.test.ts › as abertas saem primeiro, a criada por último na frente
-      .orderBy(sql`${contestacaoDeQuestao.decididaEm} desc nulls first`, desc(contestacaoDeQuestao.criadaEm), desc(contestacaoDeQuestao.id))
+      .orderBy(sql`${contestacaoDeQuestao.decididaEm} desc nulls first`, desc(contestacaoDeQuestao.criadaEm))
```

```mutacao
arquivo: apps/api/src/atividade/atencao/atencao.repository.ts
teste: apps/api/src/atividade/atencao/atencao-isolamento.int.test.ts › no repository, os vínculos do aluno na turma saem do mais antigo para o mais novo
-      .orderBy(asc(vinculo.criadoEm), asc(vinculo.id))
+      .orderBy(desc(vinculo.criadoEm), asc(vinculo.id))
```

```mutacao
arquivo: apps/api/src/atividade/atencao/ficha.service.ts
teste: apps/api/src/atividade/atencao/ficha.int.test.ts › a ficha lê só as tentativas do aluno pedido
falha: toContain(aluno.usuarioId)
-        const tentativas = await comLimiteEfetivo(tx, aplicacoes, await fatos.tentativas(ids, alunoId))
+        const tentativas = await comLimiteEfetivo(tx, aplicacoes, await fatos.tentativas(ids))
```

```mutacao
arquivo: apps/api/src/atividade/atencao/ficha.service.ts
teste: apps/api/src/atividade/atencao/ficha.int.test.ts › a aceita pela correção do gabarito: com o recorrigido pendente é aceita_esperando
-        const contestacoes = await contestacoesDaFicha(tx, aplicacoes, await fatos.contestacoes(ids, alunoId))
+        const contestacoes = await contestacoesDaFicha(tx, aplicacoes, [])
```

```mutacao
arquivo: apps/api/src/atividade/atencao/ficha.service.ts
teste: apps/api/src/atividade/atencao/ficha.int.test.ts › a aceita pela correção do gabarito: com o recorrigido pendente é aceita_esperando
-    return aplicacao === undefined ? [] : [{ ...lida, atividadeId: aplicacao.atividadeId, titulo: aplicacao.titulo }]
+    return aplicacao !== undefined ? [] : [{ ...lida, atividadeId: aplicacao.atividadeId, titulo: aplicacao.titulo }]
```

```mutacao
arquivo: apps/api/src/atividade/atencao/ficha.service.ts
teste: apps/api/src/atividade/atencao/ficha.int.test.ts › a contestação da versão adaptada leva a atividade e o título do original
-    return aplicacao === undefined ? [] : [{ ...lida, atividadeId: aplicacao.atividadeId, titulo: aplicacao.titulo }]
+    return aplicacao === undefined ? [] : [{ ...lida, atividadeId: aplicacao.id, titulo: aplicacao.titulo }]
```

```mutacao
arquivo: apps/api/src/atividade/atencao/ficha.service.ts
teste: apps/api/src/atividade/atencao/ficha.int.test.ts › a aceita pela correção do gabarito: com o recorrigido pendente é aceita_esperando
-  const correcoes = await new GabaritoRepository(tx).registrosDosOriginais([...new Set(comAtividade.map((lida) => lida.atividadeId))])
+  const correcoes = await new GabaritoRepository(tx).registrosDosOriginais([])
```

```mutacao
arquivo: apps/api/src/atividade/atencao/ficha.service.ts
teste: apps/api/src/atividade/atencao/ficha.int.test.ts › a aceita pela correção do gabarito: com o recorrigido pendente é aceita_esperando
-    const efetivo = gabaritoEfetivo(gabaritoDoArtefato, correcoes.get(atividadeId) ?? [])[questao - 1]
+    const efetivo = gabaritoEfetivo(gabaritoDoArtefato, [])[questao - 1]
```

```mutacao
arquivo: apps/api/src/atividade/atencao/ficha.service.ts
teste: apps/api/src/atividade/atencao/ficha.int.test.ts › a aceita pela correção do gabarito: com o recorrigido pendente é aceita_esperando
-    const doLote = gabaritoDoLote(gravado, gabaritoDoArtefato)[questao - 1]
+    const doLote = gabaritoDoLote(null, gabaritoDoArtefato)[questao - 1]
```

```mutacao
arquivo: apps/api/src/atividade/atencao/ficha.service.ts
teste: apps/api/src/atividade/atencao/ficha.int.test.ts › a aceita pela correção do gabarito: com o recorrigido pendente é aceita_esperando
-    return { atividadeId, titulo, questao, alternativa, situacao, criadaEm: criadaEm.toISOString(), decididaEm: decididaEm?.toISOString() ?? null }
+    return { atividadeId, titulo, questao, alternativa, situacao, criadaEm: criadaEm.toISOString(), decididaEm: null }
```

```mutacao
arquivo: apps/api/src/atividade/atencao/ficha.service.ts
teste: apps/api/src/atividade/atencao/ficha.int.test.ts › 60 habilidades cabem; com 61
-    porHabilidade: porHabilidade.slice(0, MAXIMO_DE_HABILIDADES_NA_ATENCAO).map((parte) => ({ ...parte, atividades: parte.atividades.slice(-MAXIMO_DE_ATIVIDADES_NA_ATENCAO) })),
+    porHabilidade: porHabilidade.slice(-MAXIMO_DE_HABILIDADES_NA_ATENCAO).map((parte) => ({ ...parte, atividades: parte.atividades.slice(-MAXIMO_DE_ATIVIDADES_NA_ATENCAO) })),
```

```mutacao
arquivo: apps/api/src/atividade/atencao/ficha.service.ts
teste: apps/api/src/atividade/atencao/ficha.int.test.ts › 200 atividades cabem; com 202
-    porHabilidade: porHabilidade.slice(0, MAXIMO_DE_HABILIDADES_NA_ATENCAO).map((parte) => ({ ...parte, atividades: parte.atividades.slice(-MAXIMO_DE_ATIVIDADES_NA_ATENCAO) })),
+    porHabilidade: porHabilidade.slice(0, MAXIMO_DE_HABILIDADES_NA_ATENCAO).map((parte) => ({ ...parte, atividades: parte.atividades.slice(0, MAXIMO_DE_ATIVIDADES_NA_ATENCAO) })),
```

```mutacao
arquivo: apps/api/src/atividade/atencao/ficha.service.ts
teste: apps/api/src/atividade/atencao/ficha.int.test.ts › 200 atividades cabem; com 202
-    entregas: entregas.slice(-MAXIMO_DE_ATIVIDADES_NA_ATENCAO),
+    entregas: entregas.slice(0, MAXIMO_DE_ATIVIDADES_NA_ATENCAO),
```

```mutacao
arquivo: apps/api/src/atividade/atencao/ficha.service.ts
teste: apps/api/src/atividade/atencao/ficha.int.test.ts › 700 contestações cabem; com 701
-    contestacoes: contestacoes.slice(0, MAXIMO_DE_CONTESTACOES_NA_FICHA),
+    contestacoes: contestacoes.slice(-MAXIMO_DE_CONTESTACOES_NA_FICHA),
```

```mutacao
arquivo: apps/api/src/atividade/atencao/ficha.service.ts
teste: apps/api/src/atividade/atencao/ficha.int.test.ts › 60 habilidades cabem; com 61
falha: expect(await lidos()).toEqual({ codigos: [codigo(1)
-      porHabilidade.length > MAXIMO_DE_HABILIDADES_NA_ATENCAO ||
```

```mutacao
arquivo: apps/api/src/atividade/atencao/ficha.service.ts
teste: apps/api/src/atividade/atencao/ficha.int.test.ts › 200 atividades cabem; com 202
falha: soAHabilidade.truncada
-      porHabilidade.some((parte) => parte.atividades.length > MAXIMO_DE_ATIVIDADES_NA_ATENCAO) ||
```

```mutacao
arquivo: apps/api/src/atividade/atencao/ficha.service.ts
teste: apps/api/src/atividade/atencao/ficha.int.test.ts › 200 atividades cabem; com 202
falha: expect(comUmaSemEnvio.truncada).toBe(true)
-      entregas.length > MAXIMO_DE_ATIVIDADES_NA_ATENCAO ||
```

```mutacao
arquivo: apps/api/src/atividade/atencao/ficha.service.ts
teste: apps/api/src/atividade/atencao/ficha.int.test.ts › 700 contestações cabem; com 701
falha: expect(cheia.truncada).toBe(true)
-      contestacoes.length > MAXIMO_DE_CONTESTACOES_NA_FICHA,
+      false,
```

```mutacao
arquivo: apps/api/src/atividade/atencao/ficha.service.ts
teste: apps/api/src/atividade/atencao/ficha.int.test.ts › 60 habilidades cabem; com 61
falha: expect(await lidos()).toEqual({ codigos: deDoisA(61)
-      porHabilidade.length > MAXIMO_DE_HABILIDADES_NA_ATENCAO ||
+      porHabilidade.length >= MAXIMO_DE_HABILIDADES_NA_ATENCAO ||
```

```mutacao
arquivo: apps/api/src/atividade/atencao/ficha.service.ts
teste: apps/api/src/atividade/atencao/ficha.int.test.ts › 200 atividades cabem; com 202
falha: expect(noTeto.truncada).toBe(false)
-      porHabilidade.some((parte) => parte.atividades.length > MAXIMO_DE_ATIVIDADES_NA_ATENCAO) ||
+      porHabilidade.some((parte) => parte.atividades.length >= MAXIMO_DE_ATIVIDADES_NA_ATENCAO) ||
```

```mutacao
arquivo: apps/api/src/atividade/atencao/ficha.service.ts
teste: apps/api/src/atividade/atencao/ficha.int.test.ts › 200 atividades cabem; com 202
falha: expect(noTeto.truncada).toBe(false)
-      entregas.length > MAXIMO_DE_ATIVIDADES_NA_ATENCAO ||
+      entregas.length >= MAXIMO_DE_ATIVIDADES_NA_ATENCAO ||
```

```mutacao
arquivo: apps/api/src/atividade/atencao/ficha.service.ts
teste: apps/api/src/atividade/atencao/ficha.int.test.ts › 700 contestações cabem; com 701
falha: expect(noTeto.truncada).toBe(false)
-      contestacoes.length > MAXIMO_DE_CONTESTACOES_NA_FICHA,
+      contestacoes.length >= MAXIMO_DE_CONTESTACOES_NA_FICHA,
```

```mutacao
arquivo: apps/api/src/atividade/atencao/ficha.service.ts
teste: apps/api/src/atividade/atencao/ficha.int.test.ts › 200 atividades cabem; com 202
-          motivos: motivosDosAlunos({ alunos: [naTurma], aplicacoes, acertos, tentativas, descricoes }).flatMap((doAluno) => doAluno.motivos),
+          motivos: motivosDosAlunos({ alunos: [naTurma], aplicacoes: aplicacoes.slice(-MAXIMO_DE_ATIVIDADES_NA_ATENCAO), acertos, tentativas, descricoes }).flatMap((doAluno) => doAluno.motivos),
```

```mutacao
arquivo: apps/api/src/atividade/atencao/atencao.repository.ts
teste: apps/api/src/atividade/atencao/ficha.int.test.ts › 700 contestações cabem; com 701
falha: expect(doRepository).toHaveLength(701)
       .orderBy(sql`${contestacaoDeQuestao.decididaEm} desc nulls first`, desc(contestacaoDeQuestao.criadaEm), desc(contestacaoDeQuestao.id))
-      .limit(MAXIMO_DE_CONTESTACOES_NA_FICHA + 1)
```

```mutacao
arquivo: apps/api/src/atividade/atencao/atencao.repository.ts
teste: apps/api/src/atividade/atencao/ficha.int.test.ts › 700 contestações cabem; com 701
falha: expect(cheia.truncada).toBe(true)
-      .limit(MAXIMO_DE_CONTESTACOES_NA_FICHA + 1)
+      .limit(MAXIMO_DE_CONTESTACOES_NA_FICHA)
```

```mutacao
arquivo: apps/api/src/atividade/atencao/ficha.service.ts
teste: apps/api/src/atividade/atencao/ficha.int.test.ts › os fatos são lidos numa transação repeatable read, read only
falha: resolves.toMatchObject
-        const contestacoes = await contestacoesDaFicha(tx, aplicacoes, await fatos.contestacoes(ids, alunoId))
+        const contestacoes = await contestacoesDaFicha(this.banco as never, aplicacoes, await fatos.contestacoes(ids, alunoId))
```

```mutacao
arquivo: apps/api/src/atividade/atencao/ficha.service.ts
teste: apps/api/src/atividade/atencao/ficha.int.test.ts › os fatos são lidos numa transação repeatable read, read only
falha: resolves.toMatchObject
-        const contestacoes = await contestacoesDaFicha(tx, aplicacoes, await fatos.contestacoes(ids, alunoId))
+        const contestacoes = await contestacoesDaFicha(tx, aplicacoes, await new AtencaoRepository(this.banco).contestacoes(ids, alunoId))
```

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| `tenancy-guardian` (1ª), `infra-guardian` (1ª) | Provar que não há dois lotes aprovados por aluno e aplicação (ou `distinct on`), para a contestação não sair duplicada | Recusada: o banco já garante e há teste. Índice único `entrega_um_aprovado_por_aplicacao` (`packages/core/src/db/schema/entrega.ts`), provado em `correcao-e-atencao.int.test.ts` ("o segundo pendente e o segundo aprovado da mesma aplicação dão 23505"). O `revisor-geral` (1ª) conferiu o mesmo |
| `infra-guardian` (1ª), `test-engineer` (1ª), `revisor-geral` (1ª), `privacy-guardian` (1ª) | Consulta `acertos` perto do `statement_timeout` com estatística velha: conferir o plano, ou ajustar `autovacuum_analyze_scale_factor` em `correcao` e `entrega` | Não nesta tarefa: é a consulta da 3.0, e a correção muda o plano ou pede migration. `TODO.md`, no item já aberto em "Da atencao-na-turma, tarefa 6.0", acrescentando nele o pedido do `infra-guardian` ("O ideal é que a próxima tarefa da atencao-na-turma faça isso [...] sem esperar alguém mudar a consulta") e o do `revisor-geral` ("Ele não tem dono com data [...] Vale levar à retro") |
| `conformidade-reviewer` (1ª) | Na tela, a contestação como fato, sem texto que sugira consequência, e sem parecer motivo de atenção | Tarefa 10.0 (10.2, `FichaDoAluno`) |
| `test-engineer` (1ª) | `titulo` da contestação sem bloco próprio | Nada a fazer: o próprio revisor registra que o caso da versão adaptada cobre e "Não precisa de ação" |
| `infra-guardian` (2ª), `revisor-geral` (2ª), `test-engineer` (2ª), `conformidade-reviewer` (2ª) | O item do `TODO.md` sobre o plano da consulta `AtencaoRepository.acertos` com estatística velha segue sem dono nem data | `TODO.md`, no mesmo item, acrescentando a frase do `infra-guardian` (2ª): "Antes do piloto, uma tarefa precisa conferir o plano com `EXPLAIN` ou ajustar `autovacuum_analyze_scale_factor` em `correcao` e `entrega` (isso pede migration). Não deve esperar que alguém mude a consulta. Vale levar à retro." O `revisor-geral` (2ª): "Leve-o à retro ou à próxima tarefa da atencao-na-turma" |
| `revisor-geral` (2ª) | O `.limit(701)` só dá o `truncada` certo porque `contestacoesDaFicha` não descarta linha depois do corte: "Vale escrever isso no JSDoc de `contestacoes`" | `TODO.md`: para a próxima tarefa que mudar `contestacoes` ou `contestacoesDaFicha` |
| `privacy-guardian` (2ª) | Citar o teste "contestar não muda os motivos nem põe o aluno em Precisa de atenção" na linha "Checagem" da D88 ou da regra 70, item 4d, "quando alguém mexer nelas" | `TODO.md`: para quando a D88 ou a regra 70 forem revistas |
| `privacy-guardian` (2ª), `revisor-geral` (2ª) | Saiu a asserção da ficha vazia na turma nova antes da atividade nova; o `privacy-guardian`: "Na retro, vale confirmar que o estado \"turma nova sem contestação nenhuma\" está coberto em outro caso" | Retrospectiva da funcionalidade. O `revisor-geral` e o `test-engineer` (2ª) registram que o caso continua provando a regra pela asserção final |
| `test-engineer` (2ª) | Uma linha na tabela "Testes que provam a regra" para o caso "contestar não muda os motivos…" e outra para a leitura limitada a 701 | Recusada: o próprio revisor registra que os dois estão no texto do `cenarios.md` §1; o revisor aprovou, e a recomendação não muda prova nenhuma |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-12-05 02:47:13 | 2026-12-05 02:47:45 | `tenancy-guardian` | 1 | APROVADO | a9d5b7412c51cd817 |
| 2026-12-05 02:47:15 | 2026-12-05 02:47:52 | `privacy-guardian` | 1 | APROVADO | a94ee2cf895db32e1 |
| 2026-12-05 02:47:16 | 2026-12-05 02:47:56 | `conformidade-reviewer` | 1 | APROVADO | ad8b99c9727607365 |
| 2026-12-05 02:47:18 | 2026-12-05 02:47:57 | `infra-guardian` | 1 | APROVADO | af295b23c541bda6b |
| 2026-12-05 02:47:22 | 2026-12-05 02:48:40 | `revisor-geral` | 1 | APROVADO | a15f3f8db5e65c7ff |
| 2026-12-05 02:47:20 | 2026-12-05 02:49:19 | `test-engineer` | 1 | APROVADO | a1b4bf83f2fd3d2fd |
| 2026-12-05 03:11:24 | 2026-12-05 03:11:40 | `tenancy-guardian` | 2 | APROVADO | a981e9ac8ccf8c410 |
| 2026-12-05 03:11:27 | 2026-12-05 03:11:49 | `privacy-guardian` | 2 | APROVADO | a6f1c0c7b38de5e27 |
| 2026-12-05 03:11:31 | 2026-12-05 03:11:52 | `conformidade-reviewer` | 2 | APROVADO | ac82ea26dd4d6a602 |
| 2026-12-05 03:11:34 | 2026-12-05 03:11:55 | `infra-guardian` | 2 | APROVADO | a7f7ffc65d92f9159 |
| 2026-12-05 03:11:40 | 2026-12-05 03:12:10 | `revisor-geral` | 2 | APROVADO | a080a11e5fb6f074e |
| 2026-12-05 03:11:37 | 2026-12-05 03:12:28 | `test-engineer` | 2 | APROVADO | a3916e3b83a20e927 |
