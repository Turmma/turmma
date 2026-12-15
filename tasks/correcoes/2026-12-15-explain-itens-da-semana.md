# Correção — o `EXPLAIN` dos itens da Semana não aceita a busca do lote pelo único `(escola_id, id)`

**Origem:** esteira run 49444770596 (em `9fdb8c9`, encontro da tarefa 10.0 da assistente-e-papel-na-discursiva), job
"integração 3/3". Veio da esteira depois da 10.0.
**Subagentes obrigatórios:** `infra-guardian`, `test-engineer`, `tenancy-guardian`, `privacy-guardian`, `conformidade-reviewer`
<!-- `infra-guardian` veio no PEDIDO do Orquestrador; os três últimos, do `portao-local.ts revisores`, que lista quem o caminho pede. -->

## Sintoma

`apps/api/test/semana-itens.int.test.ts` › "o `EXPLAIN` das três consultas dos itens desce pela turma, pelo índice da atividade
aplicada e pelo da entrega", consulta `lotes`:

```
AssertionError: lotes: …
  > Index Scan entrega entrega_escola_id_unico ((escola_id = '…'::uuid) AND (id = (SubPlan 1)))
  > Limit > Sort
  > Index Scan entrega entrega_turma_idx ((escola_id = atividade_aplicada.escola_id) AND (turma_id = atividade_aplicada.turma_id))
  …: expected [ 'entrega_turma_idx' ] to include 'entrega_escola_id_unico'
```

## Fora desta correção

Nada.

## Causa

O plano mudou com o banco do runner, e não com o código: a consulta `lotes`, o `SemanaRepository`, o `lote-da-tela.ts`, o esquema
da `entrega` e as migrations são os mesmos da última esteira verde (`b3e43bdb`, run 49307398101). O nó que caiu é a busca do lote
**já escolhido** pela subconsulta (`id = (SubPlan 1)`), com a escola na condição; a subconsulta continuou no `entrega_turma_idx`.
Para uma linha só, os índices que acham a linha pelo id empatam, e desempata o tamanho que cada um ganhou no banco de teste. O
teste só abria a exceção para a `entrega_pkey`; qualquer outro índice caía na asserção do índice da turma. A consulta não piorou:
é uma busca de uma linha por índice. A fragilidade é do teste, da F2b (tarefa 3.0), ajustada na correcao-e-atencao (2.0, ver
`TODO.md`), e a 10.0 desta spec só foi o push em que apareceu.

**O mesmo padrão no repositório.** Entre os `*.int.test.ts` que leem `Index Name` e citam a `entrega` (11 arquivos), só o
`semana-itens` prende o nome de um índice numa busca do lote pelo id. O `lote-da-tela` exige o `entrega_turma_idx` na lista da
turma, cujo plano só lê a `entrega` pela subconsulta, e o `atencao` confere a condição (escola e turma), sem prender nome.

## Teste que reproduz

`apps/api/test/semana-itens.int.test.ts` › "a busca do lote pelo id aceita os índices que acham a linha pelo id…": com a regra do
`HEAD` extraída para a função, vermelho no nó da esteira (`expected 'entrega_escola_id_unico' to be 'entrega_pkey'`).

No plano de verdade: no `HEAD`, o caso do `EXPLAIN` passa no banco acumulado desta linha (empate). Com um
`alter table entrega drop constraint entrega_pkey cascade` posto só dentro da transação desfeita do caso (linha temporária, não
commitada), falha com a mesma mensagem da esteira. Depois da correção, o mesmo caso passa com a chave primária fora, com ela e o
`(escola_id, id)` fora, e com os dois e o `entrega_ano_idx` fora (sobra o `(escola_id, id, atividade_aplicada_id)`).

**Estabilidade:** arquivo inteiro, 20 de 20; o caso do `EXPLAIN` e o da busca pelo id, dez execuções seguidas, 10 de 10 verdes.

## Correção

Só teste. A busca do lote pelo id passa por `aceitarBuscaDoLotePeloId`, chamada só nos nós da `entrega`, que aceita os quatro índices que acham a linha pelo id
(`entrega_pkey`, `entrega_escola_id_unico`, `entrega_escola_id_aplicacao_unico` e `entrega_ano_idx`) e exige:

- na chave primária, a condição inteira igual a `(id = (SubPlan n))`, como antes;
- nos três compostos, o `id = (SubPlan n)` e a escola do caso, pelo uuid (o que antes não era aceito de jeito nenhum).

O `entrega_ano_idx` entrou porque, com os dois primeiros fora, o planejador vai para ele (`escola_id`, `ano_letivo_id` e o id):
é o empate seguinte na mesma linha. Ler o ano inteiro por ele, sem o id, continua recusado. O resto do caso não muda: a
subconsulta tem de descer pelo `entrega_turma_idx`, com escola e turma, e nenhum `Seq Scan` é aceito.

## Mutações

--faltando: 0 linhas (9 blocos, 0 motivos)

Nenhum código de produção, migration ou índice mudou; os blocos provam as cláusulas que o teste ganhou. Nos blocos com `falha:`,
a linha tirada dá lugar a outra: o arquivo mutado é o próprio teste, e a ferramenta lê o trecho no arquivo já restaurado, pelo
número da linha. O `tabela === 'entrega'` só diz a intenção (a lista só tem índices da `entrega`, e tirá-lo não muda o
resultado): o que o último bloco prova é que, apontado para a outra tabela, o caso cai.

```mutacao
arquivo: apps/api/test/semana-itens.int.test.ts
teste: apps/api/test/semana-itens.int.test.ts › a busca do lote pelo id aceita os índices que acham a linha pelo id
falha: 'entrega_escola_id_unico', daEscola)).toThrow()
-  expect(condicao, resumo).toMatch(/\(id = \(SubPlan \d+\)\)/)
+  // sem a exigência do id no composto
```

```mutacao
arquivo: apps/api/test/semana-itens.int.test.ts
teste: apps/api/test/semana-itens.int.test.ts › a busca do lote pelo id aceita os índices que acham a linha pelo id
falha: 'entrega_escola_id_unico', '(id = (SubPlan 1))')).toThrow()
-  expect(condicao, resumo).toContain(`(escola_id = '${escolaId}'::uuid)`)
+  // sem a exigência da escola no composto
```

```mutacao
arquivo: apps/api/test/semana-itens.int.test.ts
teste: apps/api/test/semana-itens.int.test.ts › a busca do lote pelo id aceita os índices que acham a linha pelo id
falha: b.escolaId}'::uuid) AND (id = (SubPlan 1)))`)).toThrow()
-  expect(condicao, resumo).toContain(`(escola_id = '${escolaId}'::uuid)`)
+  expect(condicao, resumo).toMatch(/escola_id = /)
```

```mutacao
arquivo: apps/api/test/semana-itens.int.test.ts
teste: apps/api/test/semana-itens.int.test.ts › a busca do lote pelo id aceita os índices que acham a linha pelo id
falha: 'entrega_pkey', '(id = atividade_aplicada.id)')).toThrow()
-    expect(condicao, resumo).toMatch(/^\(id = \(SubPlan \d+\)\)$/)
+    // sem a exigência na chave primária
```

```mutacao
arquivo: apps/api/test/semana-itens.int.test.ts
teste: apps/api/test/semana-itens.int.test.ts › a busca do lote pelo id aceita os índices que acham a linha pelo id
falha: AND (id = atividade_aplicada.id))')).toThrow()
-    expect(condicao, resumo).toMatch(/^\(id = \(SubPlan \d+\)\)$/)
+    expect(condicao, resumo).toMatch(/\(id = \(SubPlan \d+\)\)/)
```

```mutacao
arquivo: apps/api/test/semana-itens.int.test.ts
teste: apps/api/test/semana-itens.int.test.ts › a busca do lote pelo id aceita os índices que acham a linha pelo id
-  if (no['Index Name'] === 'entrega_pkey') {
+  if (no['Index Name'] === 'nenhum') {
```

```mutacao
arquivo: apps/api/test/semana-itens.int.test.ts
teste: apps/api/test/semana-itens.int.test.ts › a busca do lote pelo id aceita os índices que acham a linha pelo id
-const INDICES_DO_LOTE_PELO_ID: readonly string[] = ['entrega_pkey', 'entrega_escola_id_unico', 'entrega_escola_id_aplicacao_unico', 'entrega_ano_idx']
+const INDICES_DO_LOTE_PELO_ID: readonly string[] = ['entrega_pkey', 'entrega_escola_id_aplicacao_unico', 'entrega_ano_idx']
```

```mutacao
arquivo: apps/api/test/semana-itens.int.test.ts
teste: apps/api/test/semana-itens.int.test.ts › o `EXPLAIN` das três consultas dos itens
-          if (tabela === 'entrega' && aceitarBuscaDoLotePeloId(no, a.escolaId, resumo)) continue
```

```mutacao
arquivo: apps/api/test/semana-itens.int.test.ts
teste: apps/api/test/semana-itens.int.test.ts › o `EXPLAIN` das três consultas dos itens
-          if (tabela === 'entrega' && aceitarBuscaDoLotePeloId(no, a.escolaId, resumo)) continue
+          if (tabela === 'atividade_aplicada' && aceitarBuscaDoLotePeloId(no, a.escolaId, resumo)) continue
```

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| infra-guardian (1ª) | Ponto anterior a esta correção: o caso do `EXPLAIN` mede com `analyze` depois de semear e de tirar as outras escolas, e a consulta `lotes` roda logo depois de o lote nascer; avaliar se precisa de uma medida com a escola fora da estatística (item 7 da auditoria) | `TODO.md`, para a retro avaliar, como o revisor pediu |
| test-engineer (1ª) | Não deixar o `drop constraint` no teste; registro para a retro de que o `EXPLAIN` local provavelmente passa pelo ramo da `pkey` | Nada a mudar: o `drop` não está no teste. O registro fica nesta tabela |
| test-engineer (1ª) | O `lote` da subconsulta segue preso ao `entrega_turma_idx`, e os três índices únicos parciais `(escola_id, atividade_aplicada_id)` podem empatar com ele | `TODO.md`, junto da fragilidade já registrada, como o revisor pediu |
| test-engineer (1ª) | Encurtar o nome do caso novo para "aceita a busca do lote pelo id por qualquer índice que tenha o id, com a escola no composto" | Recusada: a função aceita quatro índices nomeados, e não "qualquer índice que tenha o id" (o `entrega_justificativa_idx` tem o id e é recusado); o nome atual é o que os blocos de "Mutações" citam |
| test-engineer (2ª) | O ramo dos índices compostos dentro do `EXPLAIN` real só é provado pelo caso sintético; no banco local o plano passa pela chave primária | Nada a mudar: o revisor diz que não pede mudança agora, e o ponto já está nesta tabela (test-engineer, 1ª) |
| test-engineer (2ª) | A linha `falha:` do bloco 3 de "Mutações" começa no meio de uma interpolação; um trecho que comece em `'entrega_escola_id_unico'` seria mais claro | Recusada: funciona, porque a ferramenta casa por trecho (o próprio revisor o diz), e o ganho é só de leitura de um bloco de mutação |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-12-15 00:34:25 | 2026-12-15 00:34:36 | `conformidade-reviewer` | 1 | APROVADO | a2accaf5eb385fc9b |
| 2026-12-15 00:34:24 | 2026-12-15 00:34:37 | `privacy-guardian` | 1 | APROVADO | a6c55e905641e3323 |
| 2026-12-15 00:34:23 | 2026-12-15 00:34:40 | `tenancy-guardian` | 1 | APROVADO | ae3f38665ef46eb7f |
| 2026-12-15 00:34:21 | 2026-12-15 00:34:44 | `infra-guardian` | 1 | APROVADO | a06c3c6abc0952ad8 |
| 2026-12-15 00:34:22 | 2026-12-15 00:35:25 | `test-engineer` | 1 | APROVADO | a953cc5872cd1f3bf |
| 2026-12-15 00:57:26 | 2026-12-15 00:58:03 | `test-engineer` | 2 | APROVADO | aef834155f51c6636 |
