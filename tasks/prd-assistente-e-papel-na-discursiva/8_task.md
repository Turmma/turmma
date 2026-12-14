# Tarefa 8.0 — Aprovar o papel com as discursivas lançadas, e o aluno lê o resultado

**Funcionalidade:** assistente-e-papel-na-discursiva · **Depende de:** 4.0, 7.0
**Subagentes obrigatórios:** `conformidade-reviewer`, `tenancy-guardian`, `privacy-guardian`, `infra-guardian`
**Porte:** grande

## Objetivo

O lote no papel só aprova com todas as discursivas lançadas, e o registro da validação traz `corrigidas`, `emBranco` e `cega: false`; o aluno lê nível e devolutiva da versão aprovada, sem texto, e o arquivo do titular os traz; o runbook diz como voltar o código.

## Contexto necessário

- `techspec.md` §4 (`meu-diagnostico`), §5.4 ("Aprovar"), §7 (as linhas 62, 64 e a da correção e da resposta), §7c ("Migration e volta")
- `prd.md` RF5, §7
- `cenarios.md` §1 RF5 (o caminho feliz, a pendente, o `meu-diagnostico`), §3 ("Lançamento × aprovação", "Aprovação × lançamento que falta"), §5 (titular, `EXPLAIN`)
- `.claude/rules/10`, `20` (itens 10, 15, 19), `70` (itens 1 e 6), `80`
- Código: `apps/api/src/atividade/correcao/correcao.repository.ts` (`consultaDasPendentes`, `pendentesPorAplicacao`); `apps/api/src/entrega/entrega.service.ts`; `apps/api/src/atividade/minha-atividade/minha-atividade.service.ts`; `docs/runbook.md`, "Voltar o código depois da F6c" (o modelo)

## Subtarefas

- [x] 8.1 — As pendentes e o `apresentado` com o ramo do papel (§5.4)
- [x] 8.2 — `GET …/papel/folhas` com `discursivas { lancadas, total }`, pela mesma função das pendentes
- [x] 8.3 — `meu-diagnostico` no papel com `texto` nulo; o arquivo do titular com as versões aprovadas, sem quem corrigiu
- [x] 8.4 — `docs/runbook.md`, "Voltar o código depois da F6f": esvaziar os jobs de `gerar_rubrica`, listar (primeiro as aprovadas) e apagar as aplicações do papel com discursiva, os artefatos com `citacao` na discursiva ou de rubrica, as execuções e o consumo de `gerar_rubrica`; o caso que roda o bloco
- [x] 8.5 — `docs/lgpd.md`: as linhas 62 e 64 e a da correção e da resposta (§7)
- [x] 8.6 — Testes

## Arquivos previstos

| Arquivo | Novo ou alterado |
|---|---|
| `apps/api/src/atividade/correcao/correcao.repository.ts` | alterado |
| `apps/api/src/atividade/correcao/correcao.service.ts` | alterado |
| `apps/api/src/entrega/entrega.service.ts` | alterado |
| `apps/api/src/atividade/correcao/lote-da-tela.int.test.ts` | alterado |
| `apps/api/src/atividade/minha-atividade/minha-atividade.service.ts` | alterado |
| `apps/api/src/atividade/prova-no-papel/folhas.repository.ts` | não mudou (ver Divergências); o que mudou foi `prova-no-papel.service.ts` |
| `apps/api/src/atividade/prova-no-papel/folhas.int.test.ts` | não mudou (ver Divergências); o caso está em `aprovar-no-papel.int.test.ts` |
| `apps/api/src/atividade/prova-no-papel/aprovar-no-papel.int.test.ts` | novo |
| `apps/api/test/arquivo-do-titular.int.test.ts` | alterado |
| `apps/api/test/volta-da-f6f.int.test.ts` | novo |
| `docs/runbook.md` | alterado |
| `docs/lgpd.md` | alterado |

## Testes que provam a regra

| Cenário | Tipo | O que prova | O que distingue | Caso |
|---|---|---|---|---|
| §1 RF5 "Mista no papel… o lote aprova" | integração | `corrigidas`, `emBranco` e `cega: false` | uma discursiva em branco | `aprovar-no-papel.int.test.ts` › "mista no papel, folha lançada, encerrada e todas as discursivas lançadas" |
| §1 RF5 "Uma discursiva sem lançamento", na API | integração | `podeAprovar` falso, `DISCURSIVAS_PENDENTES` |  | o mesmo arquivo › "uma discursiva sem lançamento" |
| em branco e depois lançada | integração | conta a versão mais nova: 1 corrigida, 0 em branco |  | o mesmo › "em branco e depois lançada" |
| §1 RF5 o `meu-diagnostico` | integração | a pendente não aparece; a aprovada vem com `texto: null` |  | o mesmo › "no papel: nada antes da aprovação" |
| §1 RF5 as folhas com `discursivas { lancadas, total }` | integração | a mesma conta das pendentes do Aprovar | mutação: contar no service do papel à parte | o mesmo › "uma discursiva sem lançamento" (folhas, lista de entregas e Aprovar) e "só a encerrada com discursiva traz `discursivas`" |
| §3 "Lançamento × aprovação" | integração, ordem forçada | `CONFLITO`; na inversa, a aprovação leva a lançada | as duas ordens | o mesmo › "lançamento × aprovação, aprovação primeiro" e "lançamento × aprovação, lançamento primeiro" |
| §3 "Aprovação × lançamento que falta" | integração, ordem forçada | a aprovação vê zero pendentes |  | o mesmo › "aprovação × lançamento que falta" |
| clique duplo em aprovar | integração, `Promise.all` | uma validação no lote do papel |  | o mesmo › "clique duplo em aprovar" |
| o transferido | integração | pendente até lançado, e depois aprova |  | o mesmo › "o transferido depois da prova" |
| §5 `EXPLAIN` | integração | a escola e a entrega, a escola e a aplicação, na `Index Cond` | a escola fora da estatística | `lote-da-tela.int.test.ts` › "o `EXPLAIN` das duas leituras do lote no papel" |
| §5 o arquivo do titular | integração | as versões aprovadas, sem autor nem resposta |  | `arquivo-do-titular.int.test.ts` › "a redação no papel lançada e aprovada pelas rotas" |
| o bloco do runbook | integração | depois dele, nenhuma aplicação do papel com discursiva, artefato com `citacao` ou de rubrica, execução de `gerar_rubrica` | a atividade só objetiva fica | `volta-da-f6f.int.test.ts` › "a lista traz primeiro a aprovada; o bloco apaga" |
| o escopo das leituras novas (regra 10) | integração | os alunos do lote e o que falta lançar só na escola e no ano | outro lote na mesma escola; escola e ano trocados um de cada vez | `aprovar-no-papel.int.test.ts` › "os alunos do lote e o que falta lançar só são lidos" |

## Como testar

- Aprovar: `apps/api/src/atividade/discursiva/aprovar-com-discursiva.int.test.ts › aplicar, responder, encerrar, corrigir e aprovar…` (116) e `› uma discursiva pendente…` (149).
- `EXPLAIN`: `apps/api/src/atividade/correcao/lote-da-tela.int.test.ts › o EXPLAIN da lista da turma desce pelo índice da entrega…` (164), com a escola fora da estatística e a aplicação na `Index Cond`.
- Runbook: o caso da F6c que roda o bloco (`tasks/prd-discursiva-e-redacao/6_task.md`, 6.4).
- Comando: `npx vitest run --project integracao apps/api/src/atividade/prova-no-papel/aprovar-no-papel.int.test.ts apps/api/test/arquivo-do-titular.int.test.ts`.
- Armadilha (retro da F6c, causa 2): a escola fora da estatística.

## Autoconferência

As 13 perguntas do `task-template.md`, respondidas no plano.

## Fora do escopo desta tarefa

As telas (12.0 e 13.0). O parágrafo da proposta `rubrica` no runbook é da 10.0.

## Divergências resolvidas nesta tarefa

| Divergência | Motivo | Onde está na spec |
|---|---|---|
| A conta do papel fica em `pendentesNoPapel`, ao lado de `consultaDasPendentes`, e não num ramo dentro dela | `consultaDasPendentes` é uma consulta montada, que a correção às cegas e o `EXPLAIN` da F6c usam; no papel os dois lados vêm de tabelas diferentes e se cruzam em memória | `techspec.md` §5, "O Aprovar no papel, como a 8.0 o fez"; `cenarios.md`: não descreve |
| A aprovação que espera o lançamento da última pendente responde `CONFLITO`, e não `200` | A conferência vê zero pendentes, mas as contagens que o professor leu mudaram (D56), como na prova online | `techspec.md` §5, o mesmo parágrafo; `cenarios.md` §3, "Aprovação × lançamento que falta" |
| O `EXPLAIN` das leituras do lote no papel mede com mil escolas na estatística; com poucas, a entrega e a aplicação podem sair da `Index Cond` | A escola fora da estatística vale então uma linha, os índices que começam por ela empatam (a altura de cada índice decide) e o plano muda de uma execução para a outra; medido com `correcao_aluno_idx` e `correcao_discursiva_corrigida_por_idx`. É uma passada linear pela escola, uma vez por pedido, o mesmo que `entrega.int.test.ts` aceita | `techspec.md` §5, o parágrafo seguinte; `cenarios.md`: não descreve |
| As `discursivas` das folhas saem de `ProvaNoPapelService`, sem mexer em `folhas.repository.ts`, e o caso delas fica em `aprovar-no-papel.int.test.ts`, e não em `folhas.int.test.ts` | A conta é a mesma das pendentes (`CorrecaoRepository.pendentesNoPapel`), e o repository das folhas não tinha o que ler a mais; o caso usa a mesma montagem dos outros do papel | `techspec.md` §5, "As folhas com as lançadas"; `cenarios.md`: não descreve |
| A função que conta as pendentes por número continua `countPorNumero`, e não `contarPorNumero` (ordem da 1ª rodada, item 11, dispensado) | O verbo técnico é em inglês e o domínio em português (D81; guia §9, "contar → count"), e o lint recusa `contar` (`guardas/verbo-de-mercado`); triagem do Arquiteto | `techspec.md` §5, "As folhas com as lançadas"; `cenarios.md`: não descreve |

## Mutações

`--faltando`: 0 linhas (35 blocos, 5 motivos)

Sem bloco, com o motivo:

- `emBranco: noPapel ? corrigida !== undefined`, em `minha-atividade.service.ts`: sem versão aprovada no número o resultado já seria `false`, e a aprovação do lote no papel exige todas lançadas; a cláusula deixa o caso escrito (ordem da 1ª rodada, item 6).

- `lida.estado === 'pendente'`, em `entrega.service.ts`: `discursivasDaEntrega` já responde `pendentes: 0` para o lote decidido; a cláusula só poupa a leitura.
- `lida.tipo === 'lote_de_correcao'`: fora do lote `discursivasDoLote` é nulo, e `(lida.discursivasDoLote ?? 0) > 0` já o tira.
- `lida.atividadeAplicadaId !== null`: é o que estreita o tipo; o lote de correção sempre tem a aplicação.
- `(lida.discursivasDoLote ?? 0) > 0`: sem ele o lote só de objetivas entraria na conta com nenhuma escrita e nenhum número, e a resposta seria a mesma; a cláusula só poupa a leitura.

```mutacao
arquivo: apps/api/src/atividade/correcao/correcao.repository.ts
teste: apps/api/src/atividade/prova-no-papel/aprovar-no-papel.int.test.ts › uma discursiva sem lançamento:
-const countPorNumero = (pendentes: readonly RespostaSemLancamento[]): Map<number, number> => pendentes.reduce((contagens, { numero }) => contagens.set(numero, (contagens.get(numero) ?? 0) + 1), new Map<number, number>())
+const countPorNumero = (pendentes: readonly RespostaSemLancamento[]): Map<number, number> => pendentes.reduce((contagens, { numero }) => contagens.set(numero, contagens.get(numero)! + 1), new Map<number, number>())
```

```mutacao
arquivo: apps/api/src/atividade/correcao/correcao.repository.ts
teste: apps/api/src/atividade/prova-no-papel/aprovar-no-papel.int.test.ts › uma discursiva sem lançamento:
-      entregaDoPapel === undefined
-        ? new Map((await this.consultaDasPendentes(atividadeAplicadaId)).map(({ numero, quantas }) => [numero, quantas]))
+      true
+        ? new Map((await this.consultaDasPendentes(atividadeAplicadaId)).map(({ numero, quantas }) => [numero, quantas]))
```

```mutacao
arquivo: apps/api/src/atividade/correcao/correcao.repository.ts
teste: apps/api/src/atividade/prova-no-papel/aprovar-no-papel.int.test.ts › os alunos do lote e o que falta lançar só são lidos
-      .where(and(eq(correcao.escolaId, requireEscolaId()), eq(correcao.anoLetivoId, requireAnoEmCurso()), inArray(correcao.entregaId, [...entregaIds])))
+      .where(and(eq(correcao.anoLetivoId, requireAnoEmCurso()), inArray(correcao.entregaId, [...entregaIds])))
```

```mutacao
arquivo: apps/api/src/atividade/correcao/correcao.repository.ts
teste: apps/api/src/atividade/prova-no-papel/aprovar-no-papel.int.test.ts › os alunos do lote e o que falta lançar só são lidos
-      .where(and(eq(correcao.escolaId, requireEscolaId()), eq(correcao.anoLetivoId, requireAnoEmCurso()), inArray(correcao.entregaId, [...entregaIds])))
+      .where(and(eq(correcao.escolaId, requireEscolaId()), inArray(correcao.entregaId, [...entregaIds])))
```

```mutacao
arquivo: apps/api/src/atividade/correcao/correcao.repository.ts
teste: apps/api/src/atividade/prova-no-papel/aprovar-no-papel.int.test.ts › os alunos do lote e o que falta lançar só são lidos
-      .where(and(eq(correcao.escolaId, requireEscolaId()), eq(correcao.anoLetivoId, requireAnoEmCurso()), inArray(correcao.entregaId, [...entregaIds])))
+      .where(and(eq(correcao.escolaId, requireEscolaId()), eq(correcao.anoLetivoId, requireAnoEmCurso())))
```

```mutacao
arquivo: apps/api/src/atividade/correcao/correcao.repository.ts
teste: apps/api/src/atividade/prova-no-papel/aprovar-no-papel.int.test.ts › os alunos do lote e o que falta lançar só são lidos
-    return entregaIds.length === 0 ? [] : this.consultaDosAlunosDosLotes(entregaIds)
+    return this.consultaDosAlunosDosLotes(entregaIds)
```

```mutacao
arquivo: apps/api/src/atividade/correcao/correcao.repository.ts
teste: apps/api/src/atividade/prova-no-papel/aprovar-no-papel.int.test.ts › os alunos do lote e o que falta lançar só são lidos
-    return alunos.length === 0 ? [] : semLancamento(alunos, numeros, await this.corrigidasDasAplicacoes([atividadeAplicadaId]))
+    return semLancamento(alunos, numeros, await this.corrigidasDasAplicacoes([atividadeAplicadaId]))
```

```mutacao
arquivo: apps/api/src/atividade/correcao/correcao.repository.ts
teste: apps/api/src/atividade/prova-no-papel/aprovar-no-papel.int.test.ts › uma discursiva sem lançamento:
-      pendentes.set(atividadeAplicadaId, (pendentes.get(atividadeAplicadaId) ?? 0) + quantas)
+      pendentes.set(atividadeAplicadaId, (pendentes.get(atividadeAplicadaId) ?? 0) + 1)
```

```mutacao
arquivo: apps/api/src/atividade/correcao/correcao.repository.ts
teste: apps/api/src/atividade/prova-no-papel/aprovar-no-papel.int.test.ts › uma discursiva sem lançamento:
-  return lotes.map(({ entregaId, atividadeAplicadaId, numeros }) => [atividadeAplicadaId, semLancamento(alunosPorEntrega.get(entregaId) ?? [], numeros, lancadasPorAplicacao.get(atividadeAplicadaId) ?? []).length])
+  return lotes.map(({ atividadeAplicadaId, numeros }) => [atividadeAplicadaId, semLancamento(doLote.map(({ alunoId }) => alunoId), numeros, lancadasPorAplicacao.get(atividadeAplicadaId) ?? []).length])
```

```mutacao
arquivo: apps/api/src/atividade/correcao/correcao.repository.ts
teste: apps/api/src/atividade/prova-no-papel/aprovar-no-papel.int.test.ts › uma discursiva sem lançamento:
-  return lotes.map(({ entregaId, atividadeAplicadaId, numeros }) => [atividadeAplicadaId, semLancamento(alunosPorEntrega.get(entregaId) ?? [], numeros, lancadasPorAplicacao.get(atividadeAplicadaId) ?? []).length])
+  return lotes.map(({ entregaId, atividadeAplicadaId, numeros }) => [atividadeAplicadaId, semLancamento(alunosPorEntrega.get(entregaId) ?? [], numeros, versoes).length])
```

```mutacao
arquivo: apps/api/src/atividade/correcao/correcao.repository.ts
teste: apps/api/src/atividade/prova-no-papel/aprovar-no-papel.int.test.ts › uma discursiva sem lançamento:
-    const [escritas, corrigidas, doPapel] = await Promise.all([this.escritasDasAplicacoes(aplicacoes), this.corrigidasDasAplicacoes(aplicacoes), this.alunosDosLotes(lotesDoPapel.map(({ entregaId }) => entregaId))])
+    const [escritas, corrigidas, doPapel] = await Promise.all([this.escritasDasAplicacoes(aplicacoes), this.corrigidasDasAplicacoes(aplicacoes), this.alunosDosLotes([])])
```

```mutacao
arquivo: apps/api/src/atividade/correcao/correcao.repository.ts
teste: apps/api/src/atividade/prova-no-papel/aprovar-no-papel.int.test.ts › mista no papel, folha lançada, encerrada
-      .selectDistinctOn([correcaoDiscursiva.alunoId, correcaoDiscursiva.numero], { alunoId: correcaoDiscursiva.alunoId, numero: correcaoDiscursiva.numero, cega: correcaoDiscursiva.cega, corrigidaPor: correcaoDiscursiva.corrigidaPor, emBranco: sql<boolean>`${correcaoDiscursiva.niveis} is null` })
+      .selectDistinctOn([correcaoDiscursiva.alunoId, correcaoDiscursiva.numero], { alunoId: correcaoDiscursiva.alunoId, numero: correcaoDiscursiva.numero, cega: correcaoDiscursiva.cega, corrigidaPor: correcaoDiscursiva.corrigidaPor, emBranco: sql<boolean>`false` })
```

```mutacao
arquivo: apps/api/src/atividade/correcao/correcao.service.ts
teste: apps/api/src/atividade/prova-no-papel/aprovar-no-papel.int.test.ts › mista no papel, folha lançada, encerrada
-    const escritas = lote.modo === 'papel_foto' ? undefined : await correcoes.escritasDaAplicacao(lote.atividadeAplicadaId)
+    const escritas = await correcoes.escritasDaAplicacao(lote.atividadeAplicadaId)
```

```mutacao
arquivo: apps/api/src/atividade/correcao/correcao.service.ts
teste: apps/api/src/atividade/correcao/correcao.int.test.ts › grava a validação e a aprovação juntas
-    if (discursivas === undefined) return undefined
     return correcoes.discursivasPendentes(lote.atividadeAplicadaId, discursivas.map((_, indice) => questoes.length + indice + 1), lote.modo === 'papel_foto' ? lote.entregaId : undefined)
```

```mutacao
arquivo: apps/api/src/atividade/correcao/correcao.service.ts
teste: apps/api/src/atividade/prova-no-papel/aprovar-no-papel.int.test.ts › uma discursiva sem lançamento:
-    return correcoes.discursivasPendentes(lote.atividadeAplicadaId, discursivas.map((_, indice) => questoes.length + indice + 1), lote.modo === 'papel_foto' ? lote.entregaId : undefined)
+    return correcoes.discursivasPendentes(lote.atividadeAplicadaId, discursivas.map((_, indice) => questoes.length + indice + 1), undefined)
```

```mutacao
arquivo: apps/api/src/atividade/correcao/correcao.service.ts
teste: apps/api/src/atividade/correcao/correcao.int.test.ts › grava a validação e a aprovação juntas
-    return Object.values((await this.#pendentesPorDiscursiva(correcoes, lote)) ?? {}).reduce((soma, quantas) => soma + quantas, 0)
+    return Object.values((await this.#pendentesPorDiscursiva(correcoes, lote))!).reduce((soma, quantas) => soma + quantas, 0)
```

```mutacao
arquivo: apps/api/src/atividade/correcao/correcao.service.ts
teste: apps/api/src/atividade/prova-no-papel/aprovar-no-papel.int.test.ts › uma discursiva sem lançamento:
-      if ((await this.#discursivasPendentes(correcoes, lote)) > 0) throw new DomainException(ErrorCode.DISCURSIVAS_PENDENTES)
```

```mutacao
arquivo: apps/api/src/atividade/correcao/lote.ts
teste: apps/api/src/atividade/correcao/lote.test.ts › corrigidas são as escritas com correção
-    if (escritas === undefined) {
+    if (true) {
```

```mutacao
arquivo: apps/api/src/atividade/correcao/lote.ts
teste: apps/api/src/atividade/correcao/lote.test.ts › corrigidas são os lançamentos do lote com níveis
-      const lancadas = ultimas.filter(({ alunoId }) => doLote.has(alunoId))
+      const lancadas = ultimas
```

```mutacao
arquivo: apps/api/src/atividade/correcao/lote.ts
teste: apps/api/src/atividade/correcao/lote.test.ts › corrigidas são os lançamentos do lote com níveis
-      return { corrigidas: lancadas.filter(({ emBranco }) => !emBranco).length, emBranco: lancadas.filter(({ emBranco }) => emBranco).length }
+      return { corrigidas: lancadas.length, emBranco: lancadas.filter(({ emBranco }) => emBranco).length }
```

```mutacao
arquivo: apps/api/src/atividade/correcao/lote.ts
teste: apps/api/src/atividade/correcao/lote.test.ts › pendente é o aluno do lote sem versão no número
-  return alunos.flatMap((alunoId) => numeros.filter((numero) => !lancadas.has(chaveDaResposta(alunoId, numero))).map((numero) => ({ alunoId, numero })))
+  return alunos.flatMap((alunoId) => numeros.map((numero) => ({ alunoId, numero })))
```

```mutacao
arquivo: apps/api/src/atividade/minha-atividade/minha-atividade.service.ts
teste: apps/api/src/atividade/prova-no-papel/aprovar-no-papel.int.test.ts › no papel: nada antes da aprovação
-        texto: noPapel ? null : (texto?.texto ?? ''),
+        texto: texto?.texto ?? '',
```

```mutacao
arquivo: apps/api/src/atividade/minha-atividade/minha-atividade.service.ts
teste: apps/api/src/atividade/prova-no-papel/aprovar-no-papel.int.test.ts › no papel: nada antes da aprovação
-        emBranco: noPapel ? corrigida !== undefined && corrigida.niveis === null : texto?.escrita !== true,
+        emBranco: noPapel ? corrigida !== undefined : texto?.escrita !== true,
```

```mutacao
arquivo: apps/api/src/atividade/minha-atividade/minha-atividade.service.ts
teste: apps/api/src/atividade/prova-no-papel/aprovar-no-papel.int.test.ts › no papel: nada antes da aprovação
-    const [escritos, aprovadas] = await Promise.all([noPapel ? [] : atividades.textosDoDiagnostico(id), atividades.correcoesAprovadasDasDiscursivas(id)])
+    const [escritos, aprovadas] = await Promise.all([atividades.textosDoDiagnostico(id), atividades.correcoesAprovadasDasDiscursivas(id)])
```

```mutacao
arquivo: apps/api/src/entrega/entrega.service.ts
teste: apps/api/src/atividade/prova-no-papel/aprovar-no-papel.int.test.ts › uma discursiva sem lançamento:
-    .map((lida) => ({ entregaId: lida.id, atividadeAplicadaId: lida.atividadeAplicadaId, numeros: Array.from({ length: Number(lida.discursivasDoLote) }, (_, indice) => (lida.objetivasDoLote ?? 0) + indice + 1) }))
+    .map((lida) => ({ entregaId: lida.id, atividadeAplicadaId: lida.atividadeAplicadaId, numeros: Array.from({ length: Number(lida.discursivasDoLote) }, (_, indice) => indice + 1) }))
```

```mutacao
arquivo: docs/runbook.md
teste: apps/api/test/volta-da-f6f.int.test.ts › a lista traz primeiro a aprovada
- order by com_correcao_aprovada desc, a.escola_id, a.id;
+ order by a.escola_id, a.id;
```

```mutacao
arquivo: apps/api/src/atividade/minha-atividade/minha-atividade.service.ts
teste: apps/api/src/atividade/prova-no-papel/aprovar-no-papel.int.test.ts › no papel: nada antes da aprovação
-    const discursivasDoAluno = discursivas === undefined ? undefined : await this.#discursivas(id, diagnostico.modo === 'papel_foto', questoes.length, discursivas, atividades)
+    const discursivasDoAluno = discursivas === undefined ? undefined : await this.#discursivas(id, false, questoes.length, discursivas, atividades)
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/prova-no-papel.service.ts
teste: apps/api/src/atividade/prova-no-papel/aprovar-no-papel.int.test.ts › só a encerrada com discursiva traz
-    if (aplicacao.estado !== 'encerrada' || aplicacao.discursivas === 0) return alunos
+    if (aplicacao.discursivas === 0) return alunos
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/prova-no-papel.service.ts
teste: apps/api/src/atividade/prova-no-papel/aprovar-no-papel.int.test.ts › só a encerrada com discursiva traz
-    if (aplicacao.estado !== 'encerrada' || aplicacao.discursivas === 0) return alunos
+    if (aplicacao.estado !== 'encerrada') return alunos
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/prova-no-papel.service.ts
teste: apps/api/src/atividade/prova-no-papel/aprovar-no-papel.int.test.ts › só a encerrada com discursiva traz
-    const doLote = new Set(alunos.filter(({ situacao }) => situacao === 'lida' || situacao === 'manual').map(({ alunoId }) => alunoId))
+    const doLote = new Set(alunos.filter(({ situacao }) => situacao === 'manual').map(({ alunoId }) => alunoId))
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/prova-no-papel.service.ts
teste: apps/api/src/atividade/prova-no-papel/aprovar-no-papel.int.test.ts › só a encerrada com discursiva traz
-    const doLote = new Set(alunos.filter(({ situacao }) => situacao === 'lida' || situacao === 'manual').map(({ alunoId }) => alunoId))
+    const doLote = new Set(alunos.filter(({ situacao }) => situacao === 'lida').map(({ alunoId }) => alunoId))
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/prova-no-papel.service.ts
teste: apps/api/src/atividade/prova-no-papel/aprovar-no-papel.int.test.ts › só a encerrada com discursiva traz
-    return alunos.map((aluno) => (doLote.has(aluno.alunoId) ? { ...aluno, discursivas: { lancadas: numeros.length - (faltamPorAluno.get(aluno.alunoId) ?? 0), total: numeros.length } } : aluno))
+    return alunos.map((aluno) => ({ ...aluno, discursivas: { lancadas: numeros.length - (faltamPorAluno.get(aluno.alunoId) ?? 0), total: numeros.length } }))
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/prova-no-papel.service.ts
teste: apps/api/src/atividade/prova-no-papel/aprovar-no-papel.int.test.ts › só a encerrada com discursiva traz
-    return alunos.map((aluno) => (doLote.has(aluno.alunoId) ? { ...aluno, discursivas: { lancadas: numeros.length - (faltamPorAluno.get(aluno.alunoId) ?? 0), total: numeros.length } } : aluno))
+    return alunos.map((aluno) => (doLote.has(aluno.alunoId) ? { ...aluno, discursivas: { lancadas: numeros.length, total: numeros.length } } : aluno))
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/prova-no-papel.service.ts
teste: apps/api/src/atividade/prova-no-papel/aprovar-no-papel.int.test.ts › só a encerrada com discursiva traz
-    for (const { alunoId } of pendentes) faltamPorAluno.set(alunoId, (faltamPorAluno.get(alunoId) ?? 0) + 1)
+    for (const { alunoId } of pendentes) faltamPorAluno.set(alunoId, 1)
```

```mutacao
arquivo: apps/api/src/entrega/entrega.service.ts
teste: apps/api/src/atividade/prova-no-papel/aprovar-no-papel.int.test.ts › uma discursiva sem lançamento:
-    .filter((lida) => lida.modoDoLote === 'papel_foto')
+    .filter(() => true)
```


## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| conformidade-reviewer (1ª) | Trava no bloco da volta que recuse rodar se houver escola fora do demo/sintético, antes do piloto de 2027 (D84) | `TODO.md`: muda o comportamento do bloco e pede um jeito de reconhecer escola sintética; não cabe como ajuste desta tarefa |
| conformidade-reviewer (1ª) | "Os testes de integração não rodaram nesta auditoria" | Recusada como item: é ressalva da auditoria, não há o que mudar |
| tenancy-guardian (1ª) | Caso de API com a escola B pedindo `GET …/papel/folhas`, 404 cruzado | Recusada: já existe em `prova-no-papel-isolamento.int.test.ts` › "a aplicação da escola B, com o aluno dela, no contexto da A: `404` nas duas rotas" |
| test-engineer (1ª) | Caso que confirme que o campo `discursivas` não vaza para quem não pode | Recusada: já existe em `prova-no-papel-isolamento.int.test.ts` › "a coordenação, o aluno e a professora de outra escola nas duas rotas: `404`"; o 404 sai antes de o campo ser montado |
| infra-guardian (2ª), revisor-geral (2ª) | Em `aprovar-no-papel.int.test.ts` (caso do `meu-diagnostico` no papel), o `mockRestore` do `vi.spyOn` só roda se o `expect` passar; usar `try/finally` ou `vi.restoreAllMocks()` num `afterEach` | `TODO.md`: recomendação de rodada aprovada; só afeta os casos seguintes quando este já está vermelho |
| revisor-geral (2ª) | Usar `lida.discursivasDoLote ?? 0` em `entrega.service.ts`, `lotesDoPapel`, como o `objetivasDoLote` | Recusada: o valor não chega nulo ali; `lotesDoPapel` só recebe `comDiscursiva`, filtrado por `(lida.discursivasDoLote ?? 0) > 0` |
| conformidade-reviewer (2ª) | Até existir a trava no bloco da volta da F6f, "só com dado sintético" depende de quem roda | `TODO.md`: já anotada na 1ª rodada |
| conformidade-reviewer (2ª) | Não rodou os testes de integração nesta rodada | Recusada como item: é ressalva da auditoria, não há o que mudar |
| test-engineer (2ª) | A cláusula `corrigida !== undefined &&` ficou sem bloco de mutação (mutante equivalente) | Recusada como item: o revisor aceitou o motivo declarado em "Mutações" e deixou o registro para a validação |
| test-engineer (2ª) | O `and t.escola_id = a.escola_id` dos joins do runbook não tem caso que o derrube | Recusada como item: com id UUID é equivalente; o revisor só registrou |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-12-14 01:10:13 | 2026-12-14 01:10:51 | `tenancy-guardian` | 1 | APROVADO | ab9b8aa37e1858954 |
| 2026-12-14 01:10:19 | 2026-12-14 01:11:10 | `infra-guardian` | 1 | APROVADO | a2bb95aef0f67bc94 |
| 2026-12-14 01:10:09 | 2026-12-14 01:11:20 | `conformidade-reviewer` | 1 | APROVADO | ae8cd35cb00a637fb |
| 2026-12-14 01:10:16 | 2026-12-14 01:11:21 | `privacy-guardian` | 1 | APROVADO | a08646d4988356337 |
| 2026-12-14 01:10:25 | 2026-12-14 01:11:30 | `revisor-geral` | 1 | APROVADO | a9196483ee7211696 |
| 2026-12-14 01:10:22 | 2026-12-14 01:12:51 | `test-engineer` | 1 | REPROVADO | a87244e31f4329fbe |
| 2026-12-14 01:59:12 | 2026-12-14 01:59:34 | `tenancy-guardian` | 2 | APROVADO | accc6d0b90ce4a5b7 |
| 2026-12-14 01:59:07 | 2026-12-14 01:59:35 | `conformidade-reviewer` | 2 | APROVADO | a89e954fa97f44c28 |
| 2026-12-14 01:59:16 | 2026-12-14 01:59:45 | `privacy-guardian` | 2 | APROVADO | a3210228eb3078515 |
| 2026-12-14 01:59:20 | 2026-12-14 01:59:48 | `infra-guardian` | 2 | APROVADO | a51d869eaf000ce16 |
| 2026-12-14 01:59:31 | 2026-12-14 01:59:59 | `revisor-geral` | 2 | APROVADO | acc216f4023e2f813 |
| 2026-12-14 01:59:26 | 2026-12-14 02:00:21 | `test-engineer` | 2 | APROVADO | ae67cfe3f36525c45 |
