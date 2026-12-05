# Correção — o desempenho da turma estoura o prazo da consulta com a escola fora da estatística do banco

**Origem:** `TODO.md`, "Da correção 2026-12-05-acertos-com-estatistica-velha, fora dela": o item do `DesempenhoRepository.acertosPorAlunoEHabilidade` e o do `test-engineer` sobre a `AtencaoRepository.acertos`. Pedido do Orquestrador.
**Subagentes obrigatórios:** `infra-guardian`, `tenancy-guardian`, `privacy-guardian`, `conformidade-reviewer`, `test-engineer`, `revisor-geral`
<!-- Os quatro primeiros vieram do PEDIDO do Orquestrador; o `test-engineer` é obrigatório em toda correção, e o `revisor-geral`, porque a correção altera mais de 5 arquivos fora de `tasks/`. -->

## Sintoma

`DesempenhoRepository.acertosPorAlunoEHabilidade` (`apps/api/src/atividade/desempenho/desempenho.repository.ts`), que `GET /v1/turmas/:id/desempenho` lê, junta `entrega`, `atividade_aplicada`, `artefato` e `correcao`, abre o `por_habilidade` com `jsonb_to_recordset` e soma no banco. A correção `2026-12-05-acertos-com-estatistica-velha` mediu 58 s na turma do teto (200 lotes aprovados, 45 alunos) com a escola fora da estatística do banco e outras nele, contra o prazo de consulta de 2 s da API.

## Fora desta correção

Nada.

## Causa

O vício da correção `2026-12-05-acertos-com-estatistica-velha`, na consulta irmã (a junção é da A3, do MVP de apresentação): sem a escola na estatística, o planejador estima uma linha em cada tabela e monta laços aninhados sem o id na condição do índice, e o custo cresce com o produto dos lotes pelas correções.

## Teste que reproduz

`apps/api/src/atividade/atencao/atencao.int.test.ts › o desempenho da turma se lê em proporção ao número de correções, com a escola ainda fora da estatística do banco, e cada consulta presa à escola e ao ano`.

Determinístico, no molde do caso da `acertos`: numa transação desfeita, 4.000 lotes e 40.000 correções de uma escola que não existe, `analyze`, e só então o pior caso da medida (40 lotes, 40 corrigidos em cada); a `AtencaoRepository.acertosPorAlunoEHabilidade` lê com a disciplina e com `todas`, e cada instrução passa por `explain analyze`. Soma as linhas tocadas. **Vermelho antes**, com o caso lendo o `DesempenhoRepository.acertosPorAlunoEHabilidade` antigo: `AssertionError: expected 21156802 to be less than 4800`. Verde depois.

`… › o desempenho da turma é lido numa transação repeatable read`: **vermelho antes**, `expected [ 'begin', 'commit' ] to deeply equal [ 'begin isolation level repeatable read', 'commit' ]`.

`… › o desempenho soma por aluno e habilidade, entre as atividades, só o lote aprovado: o pendente, o rejeitado e o substituído não entram…` fixa o resultado, com o lote pendente (verde na consulta antiga e na nova): original, adaptada e outra somadas; pendente, rejeitado, substituído, outra turma e outra escola fora; Física na leitura com as duas disciplinas na lista e em `todas`. O rejeitado, o substituído e a lista de duas entraram pela 1ª ordem de correção.

Os casos novos estão no arquivo da atenção porque as sementes do pior caso e do acerto estão lá, e as duas leituras passaram a ser uma.

## Correção

O `DesempenhoRepository.acertosPorAlunoEHabilidade` sai. No lugar dele, `AtencaoRepository.acertosPorAlunoEHabilidade` chama `acertos` (quatro leituras de uma tabela cada, com a escola e o ano do contexto em cada uma, `estado = 'aprovada'` na primeira e nenhum nome lido) e soma, por aluno e habilidade, o que ela devolve por atividade; o `DesempenhoService` a lê. `acertos` aceita `todas` nas disciplinas (a leitura da coordenação), e então não filtra o `artefato` por disciplina. A condição `tipo = 'lote_de_correcao'` da consulta antiga é a mesma coisa que o lote ter `atividade_aplicada_id` (`entrega_alvo_do_tipo`), que `acertos` já exige. `DesempenhoService` abre a transação `repeatable read`, que `acertos` pede; não é `read only`, porque a leitura da coordenação grava a auditoria dentro dela. Sem migration, sem índice, sem mudança de prazo.

A soma mora na `AtencaoRepository`, e não no repository do desempenho: um método de lá que só repassasse o banco ficaria sem a prova de escopo que a guarda `repositories-com-escopo` exige no mesmo arquivo (o primeiro portão caiu nisso). O isolamento (`atividade-isolamento` e `atencao-isolamento`) lê o método novo.

Medido pelo repository e pelo service, na turma do teto (200 lotes aprovados, 45 alunos corrigidos em cada, 10 habilidades), numa transação desfeita num banco de teste desta máquina (ambiente 2). A condição "fora da estatística" é a escola que entra depois do `analyze`, com 4.000 lotes e 40.000 correções de outra no banco:

| Cenário | Acerto antes | Acerto depois | Rota (professora) antes | Rota (professora) depois | Rota (coordenação) depois |
|---|---|---|---|---|---|
| Tabelas dadas como vazias | 37 a 79 ms | 217 a 252 ms | 53 a 56 ms | 218 a 229 ms | 199 a 243 ms |
| **Escola fora da estatística** | **26.984 ms** (28.830 em `todas`) | 190 a 228 ms | **27.785 ms** | 210 a 225 ms | 192 a 202 ms |
| Estatística em dia | 17 a 18 ms | 196 a 233 ms | 24 a 26 ms | 217 a 303 ms | 173 a 178 ms |

**Com a estatística em dia a rota ficou mais lenta**, de 25 para cerca de 220 ms: as 9.000 correções do teto vêm para o processo e são somadas nele (as quatro consultas somam de 4 a 6 ms no `explain analyze`). É o mesmo preço da `acertos` na atenção, linear nas correções da turma, abaixo da meta de 500 ms que o item da correção anterior usou e do prazo de 2 s. Os lotes aprovados, os alunos e as descrições, as outras leituras da rota, ficaram em 11 ms ou menos nas três condições.

### A `AtencaoRepository.acertos` com muitas correções de outras turmas (item do `test-engineer`)

Medido com 1.000 lotes aprovados e 40.000 correções de outras turmas da mesma escola, ao lado das 9.000 da turma: 167 ms a turma e 10 ms um aluno com a escola fora da estatística; 155 e 11 ms com ela em dia. Fora da estatística, a `correcao` entra por `correcao_aluno_idx` só com a escola na condição e descarta as 40.000 pelo filtro: o custo é linear nas correções da escola, e não o produto. A consulta não mudou por isso. O caso `… › com muitas correções de outras turmas da mesma escola, ainda fora da estatística, o acerto da turma cresce em linha com as correções da escola, e nada das outras entra` fixa o limite (menos de duas linhas tocadas por correção da escola, somadas a leitura da turma e a de um aluno) e que nada das outras turmas entra no resultado. É cobertura: já era verde.

### As leituras que também juntam a `correcao`: só medidas

Mesmas condições e mesma turma, uma turma só na escola medida (numa escola de verdade, as duas primeiras leem todas as turmas). O pedido falava em duas leituras do `analista.repository.ts`; são **três** as que usam `correcaoDaEntrega`.

| Leitura | Vazias | **Fora da estatística** | Em dia |
|---|---|---|---|
| `AnalistaRepository.acertosPorRecorte` | 61 a 72 ms | **34.611 ms** | 18 a 20 ms |
| `AnalistaRepository.recortesComLotes` | 546 a 572 ms | 879 a 1.061 ms | 13 a 15 ms |
| `AnalistaRepository.acertosDaTurma` | 49 a 53 ms | 336 a 424 ms | 13 a 14 ms |
| `MinhaAtividadeRepository.diagnostico` | 2 a 4 ms | 3 a 5 ms | 2 a 3 ms |

`acertosPorRecorte` passa muito do prazo de 2 s; nada disso foi reescrito aqui. Anotado no `TODO.md`.

### `TODO.md`

Fechados os três itens de "Da correção 2026-12-05-acertos-com-estatistica-velha, fora dela": o do desempenho, o do `test-engineer` e o do comentário do lote de outra escola em `atencao.int.test.ts` (o destino era quem tocasse o arquivo). Aberto o das leituras do Analista.

## Mutações

--faltando: 0 linhas (15 blocos, 0 motivos)

```mutacao
arquivo: apps/api/src/atividade/atencao/atencao.repository.ts
teste: apps/api/src/atividade/atencao/atencao.int.test.ts › o desempenho soma por aluno e habilidade, entre as atividades, só o lote aprovado
-      const chave = JSON.stringify([alunoId, codigo])
+      const chave = JSON.stringify([codigo])
```

```mutacao
arquivo: apps/api/src/atividade/atencao/atencao.repository.ts
teste: apps/api/src/atividade/atencao/atencao.int.test.ts › o desempenho soma por aluno e habilidade, entre as atividades, só o lote aprovado
-      const chave = JSON.stringify([alunoId, codigo])
+      const chave = JSON.stringify([alunoId])
```

```mutacao
arquivo: apps/api/src/atividade/atencao/atencao.repository.ts
teste: apps/api/src/atividade/atencao/atencao.int.test.ts › o desempenho soma por aluno e habilidade, entre as atividades, só o lote aprovado
-      const antes = somas.get(chave) ?? { alunoId, codigo, acertos: 0, total: 0 }
+      const antes = { alunoId, codigo, acertos: 0, total: 0 }
```

```mutacao
arquivo: apps/api/src/atividade/atencao/atencao.repository.ts
teste: apps/api/src/atividade/atencao/atencao.int.test.ts › o desempenho soma por aluno e habilidade, entre as atividades, só o lote aprovado
       const antes = somas.get(chave) ?? { alunoId, codigo, acertos: 0, total: 0 }
-      somas.set(chave, { ...antes, acertos: antes.acertos + acertos, total: antes.total + total })
+      somas.set(chave, { ...antes, acertos: antes.acertos + acertos, total })
```

```mutacao
arquivo: apps/api/src/atividade/atencao/atencao.repository.ts
teste: apps/api/src/atividade/atencao/atencao.int.test.ts › o desempenho soma por aluno e habilidade, entre as atividades, só o lote aprovado
       const antes = somas.get(chave) ?? { alunoId, codigo, acertos: 0, total: 0 }
-      somas.set(chave, { ...antes, acertos: antes.acertos + acertos, total: antes.total + total })
+      somas.set(chave, { ...antes, acertos, total: antes.total + total })
```

```mutacao
arquivo: apps/api/src/atividade/atencao/atencao.repository.ts
teste: apps/api/src/atividade/atencao/atencao.int.test.ts › o desempenho soma por aluno e habilidade, entre as atividades, só o lote aprovado
-      .where(and(eq(artefato.escolaId, escolaId), eq(artefato.anoLetivoId, anoLetivoId), inArray(artefato.id, aplicadas.map((aplicada) => aplicada.artefatoId)), disciplinas === 'todas' ? undefined : inArray(artefato.disciplinaId, [...disciplinas])))
+      .where(and(eq(artefato.escolaId, escolaId), eq(artefato.anoLetivoId, anoLetivoId), inArray(artefato.id, aplicadas.map((aplicada) => aplicada.artefatoId)), undefined))
```

```mutacao
arquivo: apps/api/src/atividade/atencao/atencao.repository.ts
teste: apps/api/src/atividade/atencao/atencao.int.test.ts › o desempenho soma por aluno e habilidade, entre as atividades, só o lote aprovado
-      .where(and(eq(artefato.escolaId, escolaId), eq(artefato.anoLetivoId, anoLetivoId), inArray(artefato.id, aplicadas.map((aplicada) => aplicada.artefatoId)), disciplinas === 'todas' ? undefined : inArray(artefato.disciplinaId, [...disciplinas])))
+      .where(and(eq(artefato.escolaId, escolaId), eq(artefato.anoLetivoId, anoLetivoId), inArray(artefato.id, aplicadas.map((aplicada) => aplicada.artefatoId)), disciplinas === 'todas' ? inArray(artefato.disciplinaId, []) : inArray(artefato.disciplinaId, [...disciplinas])))
```

```mutacao
arquivo: apps/api/src/atividade/atencao/atencao.repository.ts
teste: apps/api/src/atividade/atencao/atencao.int.test.ts › o desempenho soma por aluno e habilidade, entre as atividades, só o lote aprovado
-      .where(and(eq(entrega.escolaId, escolaId), eq(entrega.anoLetivoId, anoLetivoId), eq(entrega.turmaId, turmaId), eq(entrega.estado, 'aprovada')))
+      .where(and(eq(entrega.escolaId, escolaId), eq(entrega.anoLetivoId, anoLetivoId), eq(entrega.turmaId, turmaId), inArray(entrega.estado, ['aprovada', 'rejeitada'])))
```

```mutacao
arquivo: apps/api/src/atividade/atencao/atencao.repository.ts
teste: apps/api/src/atividade/atencao/atencao.int.test.ts › o desempenho soma por aluno e habilidade, entre as atividades, só o lote aprovado
-      .where(and(eq(entrega.escolaId, escolaId), eq(entrega.anoLetivoId, anoLetivoId), eq(entrega.turmaId, turmaId), eq(entrega.estado, 'aprovada')))
+      .where(and(eq(entrega.escolaId, escolaId), eq(entrega.anoLetivoId, anoLetivoId), eq(entrega.turmaId, turmaId), inArray(entrega.estado, ['aprovada', 'substituida'])))
```

```mutacao
arquivo: apps/api/src/atividade/atencao/atencao.repository.ts
teste: apps/api/src/atividade/atencao/atencao.int.test.ts › o desempenho soma por aluno e habilidade, entre as atividades, só o lote aprovado
-      .where(and(eq(entrega.escolaId, escolaId), eq(entrega.anoLetivoId, anoLetivoId), eq(entrega.turmaId, turmaId), eq(entrega.estado, 'aprovada')))
+      .where(and(eq(entrega.escolaId, escolaId), eq(entrega.anoLetivoId, anoLetivoId), eq(entrega.turmaId, turmaId)))
```

```mutacao
arquivo: apps/api/src/atividade/desempenho/desempenho.service.ts
teste: apps/api/src/atividade/atencao/atencao.int.test.ts › o desempenho da turma é lido numa transação repeatable read
-    }, { isolationLevel: 'repeatable read' })
+    })
```

```mutacao
arquivo: apps/api/src/atividade/atencao/atencao.repository.ts
teste: apps/api/src/atividade/atencao/atencao.int.test.ts › o desempenho da turma se lê em proporção ao número de correções
falha: toMatch(/"escola_id"
-      .where(and(eq(artefato.escolaId, escolaId), eq(artefato.anoLetivoId, anoLetivoId), inArray(artefato.id, aplicadas.map((aplicada) => aplicada.artefatoId)), disciplinas === 'todas' ? undefined : inArray(artefato.disciplinaId, [...disciplinas])))
+      .where(and(eq(artefato.anoLetivoId, anoLetivoId), inArray(artefato.id, aplicadas.map((aplicada) => aplicada.artefatoId)), disciplinas === 'todas' ? undefined : inArray(artefato.disciplinaId, [...disciplinas])))
```

```mutacao
arquivo: apps/api/src/atividade/atencao/atencao.repository.ts
teste: apps/api/src/atividade/atencao/atencao.int.test.ts › o desempenho da turma se lê em proporção ao número de correções
falha: toMatch(/"ano_letivo_id"
-      .where(and(eq(artefato.escolaId, escolaId), eq(artefato.anoLetivoId, anoLetivoId), inArray(artefato.id, aplicadas.map((aplicada) => aplicada.artefatoId)), disciplinas === 'todas' ? undefined : inArray(artefato.disciplinaId, [...disciplinas])))
+      .where(and(eq(artefato.escolaId, escolaId), inArray(artefato.id, aplicadas.map((aplicada) => aplicada.artefatoId)), disciplinas === 'todas' ? undefined : inArray(artefato.disciplinaId, [...disciplinas])))
```

```mutacao
arquivo: apps/api/src/atividade/atencao/atencao.repository.ts
teste: apps/api/src/atividade/atencao/atencao.int.test.ts › 45 alunos e 40 atividades de 20 questões
falha: toMatch(pelo)
-      .where(and(eq(artefato.escolaId, escolaId), eq(artefato.anoLetivoId, anoLetivoId), inArray(artefato.id, aplicadas.map((aplicada) => aplicada.artefatoId)), disciplinas === 'todas' ? undefined : inArray(artefato.disciplinaId, [...disciplinas])))
+      .where(and(eq(artefato.escolaId, escolaId), eq(artefato.anoLetivoId, anoLetivoId), disciplinas === 'todas' ? undefined : inArray(artefato.disciplinaId, [...disciplinas])))
```

```mutacao
arquivo: apps/api/src/atividade/desempenho/desempenho.service.ts
teste: apps/api/src/atividade/correcao/correcao.int.test.ts › só soma lote aprovado: pendente e rejeitado não entram em número nenhum
-      const acertos = lotesAprovados === 0 ? [] : await new AtencaoRepository(tx).acertosPorAlunoEHabilidade(turmaId, disciplinas)
+      const acertos: never[] = []
```

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| tenancy-guardian (1ª) | "O desempenho passou a depender da `AtencaoRepository`, de outro submódulo. [...] Vale registrar o acoplamento para a retro, caso o desempenho mude de dono." | Registrado: a seção "Correção" do documento já diz por que a soma mora na `AtencaoRepository`, e esta linha, em "Recomendações sem aplicar", é o registro para a retro |
| conformidade-reviewer (1ª) e privacy-guardian (1ª) | A reescrita das leituras do Analista precisa manter `estado = 'aprovada'`, o escopo do contexto em cada leitura, nenhum nome lido e um caso de lote pendente | `TODO.md`, já escrito no item de "Da correção 2026-12-05-desempenho-com-estatistica-velha, fora dela" |
| infra-guardian (1ª) | "Vale somar direto por aluno e habilidade, sem a ordenação, e incluir a rota num cenário de carga para medir quanto o Node fica travado com várias professoras abrindo o desempenho ao mesmo tempo." | `TODO.md`, antes do piloto: muda o caminho de soma da `acertos`, que a atenção, a evolução e a ficha também usam, pede medir de novo, e o cenário de carga é trabalho próprio |
| revisor-geral (1ª) | "`acertosPorAlunoEHabilidade` herda a ordenação de `somarAcertos`, que o `DesempenhoService` já refaz [...]. A ordenação é feita duas vezes e o custo é pequeno, mas é bom saber." | `TODO.md`, no mesmo item da linha acima |
| revisor-geral (1ª) | "Vale o `infra-guardian` confirmar que esse custo no caso normal é aceitável na manhã de segunda, com várias turmas lendo o desempenho ao mesmo tempo." | Nada a mudar no código: o `infra-guardian` aprovou na mesma rodada; a medida sob carga que ele recomendou está no item da linha do `infra-guardian` acima |
| infra-guardian (1ª) | `AnalistaRepository.acertosPorRecorte`: "Na rodada anterior, o `infra-guardian` pediu uma tarefa com data própria. Esse pedido continua de pé." | `TODO.md`: acrescentar o pedido ao item das leituras do Analista (a data é do dono, Orquestrador) |
| infra-guardian (1ª) e test-engineer (1ª) | No caso do `repeatable read`, "cobrar também que a leitura dos acertos acontece entre elas" (infra); "Um caso que aprova um lote entre a contagem e a leitura do acerto, usando o `esperarNaTrava` já importado, provaria o efeito" (test) | `TODO.md`, os dois no mesmo item: a turma do caso de hoje não tem lote aprovado, e o service então não chama a leitura dos acertos; o registro de consultas é o do `drizzle` inteiro, e a ordem nele não distingue a conexão. A prova do efeito é o caso concorrente, que não cabe em poucas linhas |
| test-engineer (1ª) | "Um caso de proporção pelo `DesempenhoService.read` inteiro, com o mesmo `naEscolaForaDaEstatistica`, protegeria a rota toda." | `TODO.md`: é caso novo de carga pelo service, e o documento mediu `lotesAprovados` e as descrições em 11 ms ou menos nas três condições |
| infra-guardian (2ª) | "O item do `AnalistaRepository.acertosPorRecorte` no `TODO.md` continua só com "antes do piloto". [...] O Orquestrador precisa dar a ele uma tarefa com data própria antes de qualquer cenário de carga com a escola recém-criada." | `TODO.md`, no item das leituras do Analista de "Da correção 2026-12-05-desempenho-com-estatistica-velha, fora dela": acrescentar este pedido (a data é do dono, Orquestrador) |
| infra-guardian, tenancy-guardian, privacy-guardian e revisor-geral (2ª) | Lugar do tipo `DisciplinasDaLeitura`: "Vale levá-lo para um módulo neutro, para não fixar o acoplamento que o `tenancy-guardian` registrou para a retro" (infra); "Vale mover `DisciplinasDaLeitura` para um arquivo comum do módulo `atividade`. Isso entra na retro" (tenancy); "Se o desempenho mudar de dono, vale levar o tipo para um lugar comum aos dois" (privacy); "o tipo ficaria melhor junto da `AtencaoRepository` ou num ponto comum de `atividade/`, com o desempenho importando de lá" (revisor-geral) | `TODO.md`: a próxima tarefa que tocar `apps/api/src/atividade/atencao/atencao.repository.ts`. Recomendação de revisor que aprovou, depois da primeira ordem do documento; esta linha, no documento, é o registro para a retro |
| revisor-geral (2ª) | "Em `apps/api/src/atividade/atencao/atencao.int.test.ts:1090` e `:1245`, os dois `ler` ainda escrevem `'todas' \| readonly string[]` à mão. Vale usar o mesmo tipo." | `TODO.md`, no mesmo item da linha acima |
| conformidade-reviewer (2ª) | "Quando a reescrita das leituras do Analista (`AnalistaRepository`) for feita, leve para lá o mesmo trio de casos deste teste: lote pendente, rejeitado e substituído fora da soma." | `TODO.md`, no item das leituras do Analista |
| test-engineer (2ª) | "O caso das duas disciplinas (`comAsDuas`) prova o resultado, mas nenhum bloco de mutação o cobra sozinho. Um bloco que lesse só a primeira disciplina da lista (`[disciplinas[0]]`) faria dele a prova de "a professora que dá duas disciplinas soma as duas". É cobertura extra, não regra nova." | `TODO.md`: a próxima tarefa que tocar `apps/api/src/atividade/atencao/atencao.int.test.ts` |
| test-engineer (2ª) | As recomendações da 1ª rodada sobre o efeito do `repeatable read` e o caso de proporção pelo `DesempenhoService.read` "Continuam valendo" | Já estão no `TODO.md`, nos itens registrados por esta correção |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.
| 2026-12-05 20:17:59 | 2026-12-05 20:18:34 | `tenancy-guardian` | 1 | APROVADO | ac3699dcc703e576b |
| 2026-12-05 20:18:03 | 2026-12-05 20:18:38 | `conformidade-reviewer` | 1 | APROVADO | a0eed54f6a13f5b88 |
| 2026-12-05 20:18:01 | 2026-12-05 20:18:43 | `privacy-guardian` | 1 | APROVADO | a8c3730affb26060b |
| 2026-12-05 20:18:07 | 2026-12-05 20:18:49 | `revisor-geral` | 1 | APROVADO | adeefed4eff0c689f |
| 2026-12-05 20:17:57 | 2026-12-05 20:19:44 | `infra-guardian` | 1 | APROVADO | a1afe88cc3674ad7c |
| 2026-12-05 20:18:05 | 2026-12-05 20:21:36 | `test-engineer` | 1 | APROVADO | a99696ae0044d5501 |
| 2026-12-05 20:36:06 | 2026-12-05 20:36:20 | `infra-guardian` | 2 | APROVADO | a33f32ba34f63cd40 |
| 2026-12-05 20:36:09 | 2026-12-05 20:36:22 | `tenancy-guardian` | 2 | APROVADO | ab0601f0ac5b498c8 |
| 2026-12-05 20:36:12 | 2026-12-05 20:36:28 | `privacy-guardian` | 2 | APROVADO | adf0ea1c5fffa1e30 |
| 2026-12-05 20:36:16 | 2026-12-05 20:36:31 | `conformidade-reviewer` | 2 | APROVADO | a4edcfae46c77d8e1 |
| 2026-12-05 20:36:22 | 2026-12-05 20:36:38 | `revisor-geral` | 2 | APROVADO | afd1fca1ff27808a7 |
| 2026-12-05 20:36:19 | 2026-12-05 20:37:00 | `test-engineer` | 2 | APROVADO | ac915a97636e6cde7 |
