# Correção — o acerto da turma custa o produto dos lotes pelas correções com a escola fora da estatística do banco

**Origem:** `TODO.md`, "Da retrospectiva da F6e (atencao-na-turma, 05/12/2026)", item (F6e, retro, M2), pedido do Orquestrador. A consulta é da 3.0 da atencao-na-turma.
**Subagentes obrigatórios:** `infra-guardian`, `tenancy-guardian`, `test-engineer`, `revisor-geral`, `privacy-guardian`, `conformidade-reviewer`
<!-- Os quatro primeiros vieram do PEDIDO do Orquestrador; o `privacy-guardian` e o `conformidade-reviewer`, do `portao-local.ts revisores`, pelo caminho. -->

## Sintoma

`AtencaoRepository.acertos` (`apps/api/src/atividade/atencao/atencao.repository.ts`), que `/atencao`, a ficha e `/evolucao` leem, juntava `entrega`, `atividade_aplicada`, `artefato` e `correcao`, abria o `por_habilidade` com `jsonb_to_recordset` e somava no banco. A 6.0 registrou cerca de 900 ms com 200 lotes aprovados e as tabelas dadas como vazias.

Medido nesta correção, pelo repository, no volume do teto (uma turma com 200 lotes aprovados e 45 alunos corrigidos em cada, 10 habilidades por correção), numa transação desfeita num banco de teste novo desta máquina (ambiente 2), três leituras:

| Cenário | Turma (`/atencao`, `/evolucao`) | Um aluno (ficha) |
|---|---|---|
| Tabelas dadas como vazias (`truncate` e `analyze` antes de a escola entrar) | 290 a 344 ms | 15 a 17 ms |
| **Escola fora da estatística, com 4.000 lotes e 40.000 correções de outras no banco** | **43,7 a 55,3 s** (75 s no `explain analyze`) | 44 a 61 ms |
| Estatística em dia | 402 a 639 ms | 9 a 14 ms |

O prazo de consulta da API é 2 s (`BANCO_TIMEOUT_CONSULTA_MS`): no segundo cenário, `/atencao` e `/evolucao` da turma falham sempre. É o caso da escola que acabou de entrar num banco que já tem outras. A meta do item é 500 ms.

## Fora desta correção

Nada.

## Causa

O mesmo vício das correções `2026-12-05-transferencia-501-estoura-prazo-na-esteira` e `2026-12-05-lista-da-virada-em-laco-aninhado`: sem a escola na estatística, o planejador estima uma linha em cada tabela e monta laços aninhados sem o id na condição do índice. No plano da turma, a `correcao` entra só por `escola_id` (9.000 linhas) e, para cada uma, a junção de `atividade_aplicada` com `entrega` é refeita inteira: 1.800.000 passadas no índice dos lotes aprovados.

## Teste que reproduz

`apps/api/src/atividade/atencao/atencao.int.test.ts › o acerto se lê em proporção ao número de correções, com a escola ainda fora da estatística do banco, e cada consulta presa à escola e ao ano`.

Determinístico: numa transação desfeita, entram nas tabelas do acerto 4.000 lotes (com a aplicação e o artefato de cada um) e 40.000 correções de uma escola que não existe, o `analyze` roda, e só então entra o pior caso da medida da 4.3 (40 lotes, 40 corrigidos em cada); o repository lê a turma e um aluno, e cada instrução passa por `explain analyze`. Soma as linhas tocadas, sem medir tempo. **Vermelho antes:** `AssertionError: expected 10875332 to be less than 4800`. Verde depois.

`o acerto como o repository o lê › soma por aluno, habilidade e atividade só o lote aprovado da turma nas disciplinas dadas…`, no mesmo arquivo, fixa o resultado (as linhas e a ordem dos códigos eram verdes na consulta antiga): original e adaptada somadas, pendente, outra disciplina e outra turma fora, a questão sem habilidade no fim, o lote de outra escola com a mesma turma, disciplina, ano e aluno fora, a turma sem lote aprovado com uma consulta só e a sem lote na disciplina pedida com três.

## Correção

`AtencaoRepository.acertos` passa a quatro leituras de uma tabela cada: os lotes `aprovada` da turma na `entrega`; as aplicações deles; os artefatos delas **nas disciplinas pedidas**; e as correções só desses lotes (com `alunoId`, só as dele). A soma por aluno, habilidade e atividade e a ordem (o código, com a questão sem habilidade no fim) passam a `somarAcertos`, no mesmo arquivo. A junção fica no método do repository, como nas duas correções citadas: a assinatura e os três services não mudam. Cada leitura leva o `escola_id` e o `ano_letivo_id` do contexto, e nenhuma lê nome. Sem lote aprovado, para na primeira; sem lote nas disciplinas pedidas, na terceira (1ª ordem de correção). Os três services já chamam dentro de uma transação `repeatable read, read only`, e as quatro leituras são do mesmo instante.

A ordem sem habilidade no fim, que o item da 7.0 pedia escrever no `orderBy` (`nulls last`), agora é escrita em `porCodigo`.

Medido depois, nas mesmas condições da tabela acima:

| Cenário | `acertos` da turma | `acertos` de um aluno | `/atencao` inteiro | Ficha inteira | `/evolucao` inteiro |
|---|---|---|---|---|---|
| Tabelas dadas como vazias | 118 a 130 ms | 7 a 13 ms | 192 a 252 ms | 56 a 86 ms | 195 a 222 ms |
| Escola fora da estatística, com outras | 96 a 151 ms | 10 a 19 ms | 161 a 180 ms | 36 a 40 ms | 198 a 215 ms |
| Estatística em dia | 98 a 115 ms | 6 a 7 ms | 145 a 165 ms | 25 a 26 ms | 147 a 196 ms |

A semente desta medida não tem tentativas nem contestações; com elas, no pior caso das medidas da 4.3, 6.0 e 7.0 (40 atividades, estatística em dia), as três rotas ficaram entre 24 e 59 ms depois da reescrita.

Quase todo o tempo que sobra na turma é levar e somar as 9.000 correções: as quatro consultas somam de 2 a 6 ms no `explain analyze`. Com a escola fora da estatística, a `correcao` da turma pode entrar por um índice que só tem a escola na condição e filtrar os lotes: o custo é linear nas correções da escola, e não mais o produto.

Sem migration, sem índice, sem mudança de prazo nem de `autovacuum`.

A `techspec.md` da atencao-na-turma, seção 5, passo 1 (a), passou a dizer as quatro leituras.

**Fora daqui:** `DesempenhoRepository.acertosPorAlunoEHabilidade` (`GET /v1/turmas/:id/desempenho`) é a mesma junção e levou **58 s** na mesma escola fora da estatística. Foi para o `TODO.md`. Os alunos, os vínculos, as aplicações, o estado dos lotes, os lotes aprovados e as descrições, do mesmo caminho, ficaram em 18 ms ou menos nessa condição; as tentativas, as extensões e as contestações não tinham linhas na semente, e essa medida não as prova.

No `TODO.md`: fechados o M2 da retro da F6e, o item da 6.0 sobre o plano da `acertos` (que ganhou a frase da 7.0, só presente na cópia) e o da 7.0 sobre o `nulls last`; apagadas as repetições do `merge=union` (os três itens da 6.0 repetidos sob a 10.0, e o M2 da F6d ainda `[ ]`, cujo texto voltou para o item `[x]`).

## Mutações

--faltando: 1 linhas (23 blocos, 1 motivos)

Sem bloco, com o motivo:

- `return atividadeId === undefined ? [] : [{ ...lida, atividadeId }]`: o ramo é inalcançável, porque as correções lidas são só as dos lotes que estão no mapa; ele existe pelo tipo.

Como as quatro leituras se cobrem (a primeira já filtra a escola e o ano, e as outras partem dos ids dela), tirar **um** `escola_id` ou `ano_letivo_id` não muda o resultado: a falta de cada um é pega pelo texto da consulta, no caso da leitura em proporção. A falta do recorte por id na `atividade_aplicada`, no `artefato` e na `correcao` também não muda o resultado, e é pega pela condição do índice, no caso do plano.

```mutacao
arquivo: apps/api/src/atividade/atencao/atencao.repository.ts
teste: apps/api/src/atividade/atencao/atencao.int.test.ts › soma por aluno, habilidade e atividade só o lote aprovado
-const porCodigo = (um: AcertoNaAtividade, outro: AcertoNaAtividade): number => Number(um.codigo === null) - Number(outro.codigo === null) || (um.codigo ?? '').localeCompare(outro.codigo ?? '')
+const porCodigo = (um: AcertoNaAtividade, outro: AcertoNaAtividade): number => (um.codigo ?? '').localeCompare(outro.codigo ?? '')
```

```mutacao
arquivo: apps/api/src/atividade/atencao/atencao.repository.ts
teste: apps/api/src/atividade/atencao/atencao.int.test.ts › soma por aluno, habilidade e atividade só o lote aprovado
-const porCodigo = (um: AcertoNaAtividade, outro: AcertoNaAtividade): number => Number(um.codigo === null) - Number(outro.codigo === null) || (um.codigo ?? '').localeCompare(outro.codigo ?? '')
+const porCodigo = (um: AcertoNaAtividade, outro: AcertoNaAtividade): number => Number(um.codigo === null) - Number(outro.codigo === null)
```

```mutacao
arquivo: apps/api/src/atividade/atencao/atencao.repository.ts
teste: apps/api/src/atividade/atencao/atencao.int.test.ts › soma por aluno, habilidade e atividade só o lote aprovado
-      const antes = somas.get(chave) ?? { alunoId, codigo, atividadeId, acertos: 0, total: 0 }
+      const antes = { alunoId, codigo, atividadeId, acertos: 0, total: 0 }
```

```mutacao
arquivo: apps/api/src/atividade/atencao/atencao.repository.ts
teste: apps/api/src/atividade/atencao/atencao.int.test.ts › soma por aluno, habilidade e atividade só o lote aprovado
-      const chave = JSON.stringify([alunoId, codigo, atividadeId])
+      const chave = JSON.stringify([alunoId, codigo])
```

```mutacao
arquivo: apps/api/src/atividade/atencao/atencao.repository.ts
teste: apps/api/src/atividade/atencao/atencao.int.test.ts › o acerto se lê em proporção ao número de correções
falha: toMatch(/"escola_id"
-      .where(and(eq(entrega.escolaId, escolaId), eq(entrega.anoLetivoId, anoLetivoId), eq(entrega.turmaId, turmaId), eq(entrega.estado, 'aprovada')))
+      .where(and(eq(entrega.anoLetivoId, anoLetivoId), eq(entrega.turmaId, turmaId), eq(entrega.estado, 'aprovada')))
```

```mutacao
arquivo: apps/api/src/atividade/atencao/atencao.repository.ts
teste: apps/api/src/atividade/atencao/atencao.int.test.ts › o acerto se lê em proporção ao número de correções
falha: toMatch(/"ano_letivo_id"
-      .where(and(eq(entrega.escolaId, escolaId), eq(entrega.anoLetivoId, anoLetivoId), eq(entrega.turmaId, turmaId), eq(entrega.estado, 'aprovada')))
+      .where(and(eq(entrega.escolaId, escolaId), eq(entrega.turmaId, turmaId), eq(entrega.estado, 'aprovada')))
```

```mutacao
arquivo: apps/api/src/atividade/atencao/atencao.repository.ts
teste: apps/api/src/atividade/atencao/atencao.int.test.ts › soma por aluno, habilidade e atividade só o lote aprovado
-      .where(and(eq(entrega.escolaId, escolaId), eq(entrega.anoLetivoId, anoLetivoId), eq(entrega.turmaId, turmaId), eq(entrega.estado, 'aprovada')))
+      .where(and(eq(entrega.escolaId, escolaId), eq(entrega.anoLetivoId, anoLetivoId), eq(entrega.estado, 'aprovada')))
```

```mutacao
arquivo: apps/api/src/atividade/atencao/atencao.repository.ts
teste: apps/api/src/atividade/atencao/atencao.int.test.ts › soma por aluno, habilidade e atividade só o lote aprovado
-      .where(and(eq(entrega.escolaId, escolaId), eq(entrega.anoLetivoId, anoLetivoId), eq(entrega.turmaId, turmaId), eq(entrega.estado, 'aprovada')))
+      .where(and(eq(entrega.escolaId, escolaId), eq(entrega.anoLetivoId, anoLetivoId), eq(entrega.turmaId, turmaId)))
```

```mutacao
arquivo: apps/api/src/atividade/atencao/atencao.repository.ts
teste: apps/api/src/atividade/atencao/atencao.int.test.ts › soma por aluno, habilidade e atividade só o lote aprovado
falha: consultas).toHaveLength(1)
-    const lotes = aprovadas.flatMap(({ id, atividadeAplicadaId }) => (atividadeAplicadaId === null ? [] : [{ id, atividadeAplicadaId }]))
+    const lotes = aprovadas.flatMap(({ id, atividadeAplicadaId }) => [{ id, atividadeAplicadaId: atividadeAplicadaId ?? id }])
```

```mutacao
arquivo: apps/api/src/atividade/atencao/atencao.repository.ts
teste: apps/api/src/atividade/atencao/atencao.int.test.ts › soma por aluno, habilidade e atividade só o lote aprovado
falha: consultas).toHaveLength(1)
-    if (lotes.length === 0) return []
+    // sem o retorno antecipado
```

```mutacao
arquivo: apps/api/src/atividade/atencao/atencao.repository.ts
teste: apps/api/src/atividade/atencao/atencao.int.test.ts › soma por aluno, habilidade e atividade só o lote aprovado
falha: consultas).toHaveLength(3)
-    if (atividadeDoLote.size === 0) return []
+    // sem o retorno antecipado das disciplinas
```

```mutacao
arquivo: apps/api/src/atividade/atencao/atencao.repository.ts
teste: apps/api/src/atividade/atencao/atencao.int.test.ts › o acerto se lê em proporção ao número de correções
falha: toMatch(/"escola_id"
-      .where(and(eq(atividadeAplicada.escolaId, escolaId), eq(atividadeAplicada.anoLetivoId, anoLetivoId), inArray(atividadeAplicada.id, lotes.map((lote) => lote.atividadeAplicadaId))))
+      .where(and(eq(atividadeAplicada.anoLetivoId, anoLetivoId), inArray(atividadeAplicada.id, lotes.map((lote) => lote.atividadeAplicadaId))))
```

```mutacao
arquivo: apps/api/src/atividade/atencao/atencao.repository.ts
teste: apps/api/src/atividade/atencao/atencao.int.test.ts › o acerto se lê em proporção ao número de correções
falha: toMatch(/"ano_letivo_id"
-      .where(and(eq(atividadeAplicada.escolaId, escolaId), eq(atividadeAplicada.anoLetivoId, anoLetivoId), inArray(atividadeAplicada.id, lotes.map((lote) => lote.atividadeAplicadaId))))
+      .where(and(eq(atividadeAplicada.escolaId, escolaId), inArray(atividadeAplicada.id, lotes.map((lote) => lote.atividadeAplicadaId))))
```

```mutacao
arquivo: apps/api/src/atividade/atencao/atencao.repository.ts
teste: apps/api/src/atividade/atencao/atencao.int.test.ts › 45 alunos e 40 atividades de 20 questões
falha: toMatch(pelo)
-      .where(and(eq(atividadeAplicada.escolaId, escolaId), eq(atividadeAplicada.anoLetivoId, anoLetivoId), inArray(atividadeAplicada.id, lotes.map((lote) => lote.atividadeAplicadaId))))
+      .where(and(eq(atividadeAplicada.escolaId, escolaId), eq(atividadeAplicada.anoLetivoId, anoLetivoId)))
```

```mutacao
arquivo: apps/api/src/atividade/atencao/atencao.repository.ts
teste: apps/api/src/atividade/atencao/atencao.int.test.ts › o acerto se lê em proporção ao número de correções
falha: toMatch(/"escola_id"
-      .where(and(eq(artefato.escolaId, escolaId), eq(artefato.anoLetivoId, anoLetivoId), inArray(artefato.id, aplicadas.map((aplicada) => aplicada.artefatoId)), inArray(artefato.disciplinaId, [...disciplinas])))
+      .where(and(eq(artefato.anoLetivoId, anoLetivoId), inArray(artefato.id, aplicadas.map((aplicada) => aplicada.artefatoId)), inArray(artefato.disciplinaId, [...disciplinas])))
```

```mutacao
arquivo: apps/api/src/atividade/atencao/atencao.repository.ts
teste: apps/api/src/atividade/atencao/atencao.int.test.ts › o acerto se lê em proporção ao número de correções
falha: toMatch(/"ano_letivo_id"
-      .where(and(eq(artefato.escolaId, escolaId), eq(artefato.anoLetivoId, anoLetivoId), inArray(artefato.id, aplicadas.map((aplicada) => aplicada.artefatoId)), inArray(artefato.disciplinaId, [...disciplinas])))
+      .where(and(eq(artefato.escolaId, escolaId), inArray(artefato.id, aplicadas.map((aplicada) => aplicada.artefatoId)), inArray(artefato.disciplinaId, [...disciplinas])))
```

```mutacao
arquivo: apps/api/src/atividade/atencao/atencao.repository.ts
teste: apps/api/src/atividade/atencao/atencao.int.test.ts › 45 alunos e 40 atividades de 20 questões
falha: toMatch(pelo)
-      .where(and(eq(artefato.escolaId, escolaId), eq(artefato.anoLetivoId, anoLetivoId), inArray(artefato.id, aplicadas.map((aplicada) => aplicada.artefatoId)), inArray(artefato.disciplinaId, [...disciplinas])))
+      .where(and(eq(artefato.escolaId, escolaId), eq(artefato.anoLetivoId, anoLetivoId), inArray(artefato.disciplinaId, [...disciplinas])))
```

```mutacao
arquivo: apps/api/src/atividade/atencao/atencao.repository.ts
teste: apps/api/src/atividade/atencao/atencao.int.test.ts › soma por aluno, habilidade e atividade só o lote aprovado
falha: not.toContain(loteDeFisica)
-      .where(and(eq(artefato.escolaId, escolaId), eq(artefato.anoLetivoId, anoLetivoId), inArray(artefato.id, aplicadas.map((aplicada) => aplicada.artefatoId)), inArray(artefato.disciplinaId, [...disciplinas])))
+      .where(and(eq(artefato.escolaId, escolaId), eq(artefato.anoLetivoId, anoLetivoId), inArray(artefato.id, aplicadas.map((aplicada) => aplicada.artefatoId))))
```

```mutacao
arquivo: apps/api/src/atividade/atencao/atencao.repository.ts
teste: apps/api/src/atividade/atencao/atencao.int.test.ts › soma por aluno, habilidade e atividade só o lote aprovado
falha: not.toContain(loteDeFisica)
-        return atividadeId === undefined ? [] : [[id, atividadeId] as const]
+        return [[id, atividadeId ?? id] as const]
```

```mutacao
arquivo: apps/api/src/atividade/atencao/atencao.repository.ts
teste: apps/api/src/atividade/atencao/atencao.int.test.ts › o acerto se lê em proporção ao número de correções
falha: toMatch(/"escola_id"
-          eq(correcao.escolaId, escolaId),
           eq(correcao.anoLetivoId, anoLetivoId),
           inArray(correcao.entregaId, [...atividadeDoLote.keys()]),
```

```mutacao
arquivo: apps/api/src/atividade/atencao/atencao.repository.ts
teste: apps/api/src/atividade/atencao/atencao.int.test.ts › o acerto se lê em proporção ao número de correções
falha: toMatch(/"ano_letivo_id"
           eq(correcao.escolaId, escolaId),
-          eq(correcao.anoLetivoId, anoLetivoId),
           inArray(correcao.entregaId, [...atividadeDoLote.keys()]),
```

```mutacao
arquivo: apps/api/src/atividade/atencao/atencao.repository.ts
teste: apps/api/src/atividade/atencao/atencao.int.test.ts › 45 alunos e 40 atividades de 20 questões
falha: toMatch(pelo)
           eq(correcao.escolaId, escolaId),
           eq(correcao.anoLetivoId, anoLetivoId),
-          inArray(correcao.entregaId, [...atividadeDoLote.keys()]),
```

```mutacao
arquivo: apps/api/src/atividade/atencao/atencao.repository.ts
teste: apps/api/src/atividade/atencao/atencao.int.test.ts › soma por aluno, habilidade e atividade só o lote aprovado
           inArray(correcao.entregaId, [...atividadeDoLote.keys()]),
-          alunoId === undefined ? undefined : eq(correcao.alunoId, alunoId),
```

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| infra-guardian (1ª) | "O portão precisa rodar o caso "o acerto se lê em proporção ao número de correções…" antes do commit" (medidas não reproduzidas por ele) | Nada a mudar: o portão da tarefa roda depois desta ordem. Nesta rodada o test-engineer rodou `apps/api/src/atividade/atencao/`, 130 de 130 |
| infra-guardian (1ª) | `porCodigo`: "uma comparação por código de caractere (`<`) seria determinística em qualquer ambiente" | Recusada: troca a comparação da ordem, e o próprio revisor diz que "Para códigos BNCC a ordem dá igual". A diferença entre a ordem do Node e a do banco fica registrada no JSDoc (item 4, revisor-geral) |
| revisor-geral (1ª) | Repetir o `DesempenhoRepository.acertosPorAlunoEHabilidade` na seção "Fora desta correção", que diz "Nada" | Recusada: essa seção lista os arquivos de tarefa em curso que não estão em revisão (`revisar-tarefa`, passo 1.2), e não há nenhum. O item já está em "Fora daqui", na seção "Correção", e no `TODO.md` |
| revisor-geral (2ª), test-engineer (2ª) | revisor-geral: "o lote da outra escola só aparece no resultado se o `escola_id` sair das quatro leituras ao mesmo tempo. [...] o comentário do caso promete mais ("só a escola o separa"). Vale dizer ali que o caso prova as quatro leituras juntas, e não cada uma." test-engineer: "O comentário "só a escola o separa" pode dizer isso, para ninguém achar que esse lote prova cada cláusula sozinho." (`atencao.int.test.ts:1131-1133`) | `TODO.md`: a próxima tarefa que tocar `apps/api/src/atividade/atencao/atencao.int.test.ts`. Recomendação de revisor que aprovou, depois da primeira ordem do documento |
| test-engineer (2ª), infra-guardian (2ª) | O caso com muitas correções de outras turmas da mesma escola, junto da reescrita do `DesempenhoRepository` | Já está no `TODO.md`, no item registrado por esta correção (test-engineer, 1ª) |
| infra-guardian (2ª) | "o item do `DesempenhoRepository.acertosPorAlunoEHabilidade` segue com prazo "antes do piloto" e sem data. [...] ela precisa sair junto com a próxima tarefa de desempenho, com as leituras de `analista.repository.ts` e `minha-atividade.repository.ts`, que ainda não foram medidas." | Já está no `TODO.md`, no item do `DesempenhoRepository`, com a data a cargo do dono (Orquestrador) |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.
| 2026-12-05 18:40:27 | 2026-12-05 18:40:55 | `conformidade-reviewer` | 1 | APROVADO | aa849b27e01649c9c |
| 2026-12-05 18:40:25 | 2026-12-05 18:40:57 | `privacy-guardian` | 1 | APROVADO | a9eee46d85530b6bb |
| 2026-12-05 18:40:21 | 2026-12-05 18:40:57 | `tenancy-guardian` | 1 | APROVADO | a523cceac50bb0548 |
| 2026-12-05 18:40:20 | 2026-12-05 18:41:07 | `infra-guardian` | 1 | APROVADO | a5148235e9256ff2c |
| 2026-12-05 18:40:24 | 2026-12-05 18:41:19 | `revisor-geral` | 1 | APROVADO | a8942c9ed50a73a1c |
| 2026-12-05 18:40:23 | 2026-12-05 18:43:27 | `test-engineer` | 1 | APROVADO | a631eb1c674c0cc27 |
| 2026-12-05 19:01:08 | 2026-12-05 19:01:29 | `tenancy-guardian` | 2 | APROVADO | a2c46f5debf56baaa |
| 2026-12-05 19:01:06 | 2026-12-05 19:01:31 | `infra-guardian` | 2 | APROVADO | a5da13d30c926fd53 |
| 2026-12-05 19:01:18 | 2026-12-05 19:01:32 | `conformidade-reviewer` | 2 | APROVADO | a962bb706736d219c |
| 2026-12-05 19:01:16 | 2026-12-05 19:01:32 | `privacy-guardian` | 2 | APROVADO | a57321228cc949384 |
| 2026-12-05 19:01:13 | 2026-12-05 19:01:38 | `revisor-geral` | 2 | APROVADO | aa2ee0aa7015bba6d |
| 2026-12-05 19:01:11 | 2026-12-05 19:01:53 | `test-engineer` | 2 | APROVADO | a9e72c519dc5f0d9d |
