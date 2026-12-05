# Correção — a leitura dos alunos da virada de ano custa o quadrado deles com a escola fora da estatística do banco

**Origem:** `TODO.md`, "Da correção 2026-12-05-transferencia-501-estoura-prazo-na-esteira, fora dela", pedido do Orquestrador. A consulta é da F2 (onboarding por convite, tarefa 10.0).
**Subagentes obrigatórios:** `test-engineer`, `infra-guardian`, `tenancy-guardian`, `privacy-guardian`, `conformidade-reviewer`
<!-- Os quatro primeiros vieram do PEDIDO do Orquestrador; o `conformidade-reviewer`, do `portao-local.ts revisores`, pelo caminho. -->

## Sintoma

`ListaRepository.daVirada` (`packages/core/src/estrutura/lista.repository.ts`) juntava `credencial_matricula` e `usuario` com um `not exists` na `lista_nome` e um `exists` no `vinculo`. Ela roda na prévia, no gravar e nos passos (2) e (3) do job, só quando a planilha de alunos é do ano planejado.

Medido nesta correção, pelo repository, numa transação desfeita no banco de teste desta máquina (planilha com a matrícula de cada aluno; "fora da estatística" é o `analyze` antes de os alunos entrarem):

| Alunos na escola / linhas da planilha | Ano planejado | Fora da estatística | Estatística em dia |
|---|---|---|---|
| 500 / 500 | vazio | 16 ms, 255.501 linhas tocadas | 6 ms, 2.842 |
| 500 / 500 | já gravado | 26 ms, 751.001 | 3 ms, 3.881 |
| 1.000 / 1.000 | vazio | 58 ms, 2.003.001 | 8 ms, 5.347 |
| 1.000 / 1.000 | já gravado | 89 ms, 3.002.001 | 4 ms, 7.386 |
| 3.000 / 3.000 (teto da planilha) | vazio | 483 ms, 18.009.001 | 13 ms, 15.352 |
| 3.000 / 3.000 | já gravado | 844 ms, 27.006.001 | 12 ms, 12.392 |
| 4.500 / 3.000 | já gravado | 633 ms, 18.012.000 | não medido |
| 6.000 / 3.000 | vazio | **2.098 ms**, 72.015.000 | não medido |
| 6.000 / 3.000 | já gravado | 1.468 ms, 36.006.000 | não medido |

Com a escola na estatística e só as linhas do planejado ainda fora dela: 3 ms com 500, 15 ms e 1.005.349 linhas com 1.000, 15 ms e 9.346 com 3.000.

Os prazos são 2 s na API (`BANCO_TIMEOUT_CONSULTA_MS`) e 1,5 s de `statement_timeout` no passo (3) do job (`motor.ts`). **No caso normal da virada (a escola na estatística) a consulta não chega perto deles.** O estouro é do caso fora da estatística: passou dos 2 s com 6.000 alunos na escola nesta máquina, e o `TODO.md` registrava uma consulta escrita à mão, com 3.000, sem terminar em 60 s, que a medida pelo repository não reproduziu.

## Fora desta correção

Nada.

## Causa

O mesmo vício da `paraReimportar` (`2026-12-05-transferencia-501-estoura-prazo-na-esteira`): sem a escola na estatística, o planejador estima uma linha em cada tabela e monta laços aninhados em que o `usuario_id` não entra na condição de índice. No plano de 3.000 alunos, a `credencial_matricula` é relida 3.000 vezes e o `join filter` descarta 4,5 milhões de linhas; o `not exists` da `lista_nome` relê, por aluno, as linhas aprovadas do ano (`rows=1500.5 loops=3000`).

## Teste que reproduz

`apps/worker/test/transferencia-pela-planilha.int.test.ts › os alunos da virada se leem em proporção ao número deles, com a escola ainda fora da estatística do banco, e cada consulta presa à escola`.

Determinístico, do mesmo tipo do caso dos aprovados: numa transação desfeita, o `analyze` roda antes de os 500 alunos entrarem, metade deles já com linha e vínculo no planejado, o repository lê, e cada instrução passa por `EXPLAIN ANALYZE`. Soma as linhas tocadas, sem medir tempo. **Vermelho antes:** `AssertionError: expected 501258 to be less than 10000`. Verde depois.

O mesmo arquivo ganhou `a leitura da virada traz quem a matrícula acha e não tem linha aprovada no ano de destino…`, que fixa o recorte (verde antes e depois): linha no planejado, vínculo aberto, encerrado e de outro papel, desativado, quem não é aluno, quem não está na planilha e a mesma matrícula noutra escola.

Os quatro arquivos da importação (`transferencia-pela-planilha`, `desligamento-pela-planilha`, `gravar-planilha-alunos` e `importacao-alunos`): 102 de 102.

## Correção

`packages/core/src/estrutura/lista.repository.ts`: `daVirada` passa a até quatro leituras de uma tabela cada, juntadas em memória: a `credencial_matricula` pelas matrículas; o `usuario_id` das linhas `aprovado` do ano de destino; o `usuario` aluno (o id e se está desativado) e o vínculo de aluno aberto do ano, os dois só de quem a credencial achou e não tem linha. Cada leitura leva o `escola_id` do contexto, e nenhuma lê nome. O resultado é o mesmo, linha a linha (o caso do recorte, verde antes e depois).

Sem credencial achada que esteja sem linha no ano, volta vazio depois das duas primeiras (1ª ordem de correção): o caso do recorte conta as duas consultas.

Medido depois, com a escola fora da estatística, pelo repository, antes desse retorno antecipado (nas linhas "já gravado" são hoje duas leituras, e não quatro):

| Alunos na escola / linhas | Ano planejado | Antes | Depois |
|---|---|---|---|
| 3.000 / 3.000 | vazio | 483 ms, 18.009.001 linhas | 45 ms, 6.000 |
| 3.000 / 3.000 | já gravado | 844 ms, 27.006.001 | 16 ms, 9.000 |
| 6.000 / 3.000 | vazio | 2.098 ms, 72.015.000 | 33 ms, 18.000 |
| 6.000 / 3.000 | já gravado | 1.468 ms, 36.006.000 | 18 ms, 12.000 |

`classificarAgora` passa de oito para onze consultas no máximo, e nenhuma cresce com o número de linhas (comentários de `importacao/tipos/alunos.ts` e `importacao.repository.ts`). A leitura da lista traz o `usuario_id` dos aprovados do ano de destino inteiro, e não só o das matrículas citadas, como a `paraReimportar`.

As quatro leituras deixam de ser um retrato só do banco. A prévia e o passo (2) comparam a assinatura, e o passo (3) lê de novo depois das travas.

Sem migration, sem índice, sem mudança de prazo.

## Mutações

--faltando: 0 linhas (15 blocos, 3 motivos)

Sem bloco, com o motivo:

- `eq(listaNome.estado, 'aprovado')`: só o aprovado tem `usuario_id` (check `lista_nome_aprovado_sem_nome`), e a linha sem usuário não casa com credencial nenhuma; o filtro evita ler o resto da lista do ano.
- `inArray(usuario.id, ids)`: sem ele vêm todas as pessoas da escola, e o resultado, montado a partir das credenciais sem linha, é o mesmo.
- `inArray(vinculo.usuarioId, ids)`: sem ele vêm todos os vínculos de aluno abertos do ano, e só se consultam os das credenciais sem linha.

Como as quatro leituras se cobrem (o ano é de uma escola só, e o `usuario` filtra a escola), tirar **um** `escola_id` não muda o resultado: a remoção de cada filtro é pega pelo texto da consulta, no caso da leitura em proporção.

```mutacao
arquivo: packages/core/src/estrutura/lista.repository.ts
teste: apps/worker/test/transferencia-pela-planilha.int.test.ts › a leitura da virada traz quem a matrícula acha
falha: consultas).toHaveLength(2)
-    if (ids.length === 0) return []
+    // sem o retorno antecipado
```

```mutacao
arquivo: packages/core/src/estrutura/lista.repository.ts
teste: apps/worker/test/transferencia-pela-planilha.int.test.ts › os alunos da virada se leem em proporção ao número deles
falha: toMatch(/"escola_id"
     const credenciais = await this.banco
       .select({ usuarioId: credencialMatricula.usuarioId, matricula: credencialMatricula.matricula })
       .from(credencialMatricula)
-      .where(and(eq(credencialMatricula.escolaId, escolaId), inArray(credencialMatricula.matricula, [...matriculas])))
+      .where(and(inArray(credencialMatricula.matricula, [...matriculas])))
```

```mutacao
arquivo: packages/core/src/estrutura/lista.repository.ts
teste: apps/worker/test/transferencia-pela-planilha.int.test.ts › a leitura da virada traz quem a matrícula acha
falha: lidos].sort(porId)).toEqual(
     const credenciais = await this.banco
       .select({ usuarioId: credencialMatricula.usuarioId, matricula: credencialMatricula.matricula })
       .from(credencialMatricula)
-      .where(and(eq(credencialMatricula.escolaId, escolaId), inArray(credencialMatricula.matricula, [...matriculas])))
+      .where(and(eq(credencialMatricula.escolaId, escolaId)))
```

```mutacao
arquivo: packages/core/src/estrutura/lista.repository.ts
teste: apps/worker/test/transferencia-pela-planilha.int.test.ts › os alunos da virada se leem em proporção ao número deles
falha: toMatch(/"escola_id"
     const aprovadosNoAno = await this.banco
       .select({ usuarioId: listaNome.usuarioId })
       .from(listaNome)
-      .where(and(eq(listaNome.escolaId, escolaId), eq(listaNome.anoLetivoId, anoLetivoId), eq(listaNome.estado, 'aprovado')))
+      .where(and(eq(listaNome.anoLetivoId, anoLetivoId), eq(listaNome.estado, 'aprovado')))
```

```mutacao
arquivo: packages/core/src/estrutura/lista.repository.ts
teste: apps/worker/test/transferencia-pela-planilha.int.test.ts › a leitura da virada traz quem a matrícula acha
falha: lidos].sort(porId)).toEqual(
     const aprovadosNoAno = await this.banco
       .select({ usuarioId: listaNome.usuarioId })
       .from(listaNome)
-      .where(and(eq(listaNome.escolaId, escolaId), eq(listaNome.anoLetivoId, anoLetivoId), eq(listaNome.estado, 'aprovado')))
+      .where(and(eq(listaNome.escolaId, escolaId), eq(listaNome.estado, 'aprovado')))
```

```mutacao
arquivo: packages/core/src/estrutura/lista.repository.ts
teste: apps/worker/test/transferencia-pela-planilha.int.test.ts › a leitura da virada traz quem a matrícula acha
falha: lidos].sort(porId)).toEqual(
-    const semLinha = credenciais.filter(({ usuarioId }) => !comLinha.has(usuarioId))
+    const semLinha = credenciais.filter(({ usuarioId }) => true)
```

```mutacao
arquivo: packages/core/src/estrutura/lista.repository.ts
teste: apps/worker/test/transferencia-pela-planilha.int.test.ts › os alunos da virada se leem em proporção ao número deles
falha: toMatch(/"escola_id"
       .select({ id: usuario.id, desativado: sql<boolean>`${usuario.desativadoEm} is not null` })
       .from(usuario)
-      .where(and(eq(usuario.escolaId, escolaId), inArray(usuario.id, ids), eq(usuario.papel, 'aluno')))
+      .where(and(inArray(usuario.id, ids), eq(usuario.papel, 'aluno')))
```

```mutacao
arquivo: packages/core/src/estrutura/lista.repository.ts
teste: apps/worker/test/transferencia-pela-planilha.int.test.ts › a leitura da virada traz quem a matrícula acha
falha: lidos].sort(porId)).toEqual(
       .select({ id: usuario.id, desativado: sql<boolean>`${usuario.desativadoEm} is not null` })
       .from(usuario)
-      .where(and(eq(usuario.escolaId, escolaId), inArray(usuario.id, ids), eq(usuario.papel, 'aluno')))
+      .where(and(eq(usuario.escolaId, escolaId), inArray(usuario.id, ids)))
```

```mutacao
arquivo: packages/core/src/estrutura/lista.repository.ts
teste: apps/worker/test/transferencia-pela-planilha.int.test.ts › a leitura da virada traz quem a matrícula acha
falha: lidos].sort(porId)).toEqual(
     if (ids.length === 0) return []
     const alunos = await this.banco
-      .select({ id: usuario.id, desativado: sql<boolean>`${usuario.desativadoEm} is not null` })
+      .select({ id: usuario.id, desativado: sql<boolean>`${usuario.desativadoEm} is null` })
```

```mutacao
arquivo: packages/core/src/estrutura/lista.repository.ts
teste: apps/worker/test/transferencia-pela-planilha.int.test.ts › os alunos da virada se leem em proporção ao número deles
falha: toMatch(/"escola_id"
       .select({ usuarioId: vinculo.usuarioId })
       .from(vinculo)
-      .where(and(eq(vinculo.escolaId, escolaId), eq(vinculo.anoLetivoId, anoLetivoId), inArray(vinculo.usuarioId, ids), eq(vinculo.papel, 'aluno'), ne(vinculo.estado, 'encerrado')))
+      .where(and(eq(vinculo.anoLetivoId, anoLetivoId), inArray(vinculo.usuarioId, ids), eq(vinculo.papel, 'aluno'), ne(vinculo.estado, 'encerrado')))
```

```mutacao
arquivo: packages/core/src/estrutura/lista.repository.ts
teste: apps/worker/test/transferencia-pela-planilha.int.test.ts › a leitura da virada traz quem a matrícula acha
falha: lidos].sort(porId)).toEqual(
       .select({ usuarioId: vinculo.usuarioId })
       .from(vinculo)
-      .where(and(eq(vinculo.escolaId, escolaId), eq(vinculo.anoLetivoId, anoLetivoId), inArray(vinculo.usuarioId, ids), eq(vinculo.papel, 'aluno'), ne(vinculo.estado, 'encerrado')))
+      .where(and(eq(vinculo.escolaId, escolaId), inArray(vinculo.usuarioId, ids), eq(vinculo.papel, 'aluno'), ne(vinculo.estado, 'encerrado')))
```

```mutacao
arquivo: packages/core/src/estrutura/lista.repository.ts
teste: apps/worker/test/transferencia-pela-planilha.int.test.ts › a leitura da virada traz quem a matrícula acha
falha: lidos].sort(porId)).toEqual(
       .select({ usuarioId: vinculo.usuarioId })
       .from(vinculo)
-      .where(and(eq(vinculo.escolaId, escolaId), eq(vinculo.anoLetivoId, anoLetivoId), inArray(vinculo.usuarioId, ids), eq(vinculo.papel, 'aluno'), ne(vinculo.estado, 'encerrado')))
+      .where(and(eq(vinculo.escolaId, escolaId), eq(vinculo.anoLetivoId, anoLetivoId), inArray(vinculo.usuarioId, ids), ne(vinculo.estado, 'encerrado')))
```

```mutacao
arquivo: packages/core/src/estrutura/lista.repository.ts
teste: apps/worker/test/transferencia-pela-planilha.int.test.ts › a leitura da virada traz quem a matrícula acha
falha: lidos].sort(porId)).toEqual(
       .select({ usuarioId: vinculo.usuarioId })
       .from(vinculo)
-      .where(and(eq(vinculo.escolaId, escolaId), eq(vinculo.anoLetivoId, anoLetivoId), inArray(vinculo.usuarioId, ids), eq(vinculo.papel, 'aluno'), ne(vinculo.estado, 'encerrado')))
+      .where(and(eq(vinculo.escolaId, escolaId), eq(vinculo.anoLetivoId, anoLetivoId), inArray(vinculo.usuarioId, ids), eq(vinculo.papel, 'aluno')))
```

```mutacao
arquivo: packages/core/src/estrutura/lista.repository.ts
teste: apps/worker/test/transferencia-pela-planilha.int.test.ts › a leitura da virada traz quem a matrícula acha
falha: lidos].sort(porId)).toEqual(
-      return desativado === undefined ? [] : [{ usuarioId, matricula, desativado, comVinculo: comVinculo.has(usuarioId) }]
+      return [{ usuarioId, matricula, desativado: desativado ?? false, comVinculo: comVinculo.has(usuarioId) }]
```

```mutacao
arquivo: packages/core/src/estrutura/lista.repository.ts
teste: apps/worker/test/transferencia-pela-planilha.int.test.ts › a leitura da virada traz quem a matrícula acha
falha: lidos].sort(porId)).toEqual(
-      return desativado === undefined ? [] : [{ usuarioId, matricula, desativado, comVinculo: comVinculo.has(usuarioId) }]
+      return desativado === undefined ? [] : [{ usuarioId, matricula, desativado, comVinculo: false }]
```

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| privacy-guardian (1ª) e infra-guardian (1ª) | Prender a leitura `aprovadosNoAno` aos `usuario_id` das credenciais já lidas: "Se o ano planejado crescer muito, vale avaliar" (privacy); "Se aparecer escola de rede com dezenas de milhares de alunos, vale prender a leitura" (infra) | `TODO.md`, item novo, com essa condição: os dois dizem que no tamanho de hoje está bem, e a mudança é de consulta |
| test-engineer (1ª) | O limite `quantos * 20` também conta as linhas que uma leitura da tabela inteira descartaria; "Se ele ficar vermelho sem ter havido regressão", trocar a soma | `TODO.md`, no item já aberto "O limite `quantos * 20` também conta as linhas que uma leitura da tabela inteira descartaria" (condicional; o caso não ficou vermelho sem regressão) |
| infra-guardian (1ª) | Não rodou os testes (`@educa/core` sem compilar): "O \"102 de 102\" e o vermelho de antes vêm do relato da tarefa [...] e precisam ser confirmados na esteira" | Sem mudança de arquivo: confirmado pelo portão da tarefa depois desta ordem e pela esteira do push. O test-engineer (1ª) rodou `transferencia-pela-planilha.int.test.ts`: 25 casos passaram |
| infra-guardian (2ª) | "Na tabela \"Medido depois\" [...] os números de \"já gravado\" foram medidos antes do retorno antecipado. O texto já diz isso. Se houver nova medição, vale trocar os números" | Recusada: o documento já diz que a medida é anterior ao retorno e que essas linhas são hoje duas leituras; o próprio revisor condiciona a troca a haver nova medição |
| infra-guardian (2ª) | No caso da proporção, "a escolha do \"último por id\" depende de `APROVADOS_NO_PLANEJADO` (linha 80) gravar os primeiros por `order by id` [...] Vale apontar a dependência no comentário, ou ler direto um aluno sem linha no planejado em vez de usar o último por id" | `TODO.md`, item novo: a próxima tarefa ou correção que mudar `transferencia-pela-planilha.int.test.ts` (dono: Implementador) |
| test-engineer (2ª) | "pôr o `expect(ultimo).toHaveLength(1)` antes do `arrayContaining`. Com a lista vazia, o `arrayContaining([])` passa sozinho. A ordem de hoje ainda pega o erro, mas a leitura fica mais clara" | `TODO.md`, no mesmo item novo do arquivo de teste |
| test-engineer (2ª) | "o comentário diz que \"toda credencial achada já [está] gravada no planejado\", mas o teste não confere que a credencial do `jaTem` foi achada. Se ela sumisse, o mesmo ramo do retorno rodaria por outro motivo. Dá para resolver juntando ao `logQuery` os valores da primeira consulta, ou conferindo antes que a credencial do `jaTem` existe" | `TODO.md`, no mesmo item novo do arquivo de teste |
| privacy-guardian (2ª) | Em `TODO.md`, a seção nova "## Da correção 2026-12-05-lista-da-virada-em-laco-aninhado" "foi inserida antes de itens `[x]` de `atencao-na-turma` (5.0) que já existiam. Agora esses itens aparecem sob o título errado. Vale mover o título para depois deles ou levar os itens de volta à seção certa" | `TODO.md`, item novo: a próxima tarefa que escrever no arquivo põe os três itens sob o título certo (dono: Implementador). Antes desta correção eles já estavam sob o título da correção da transferência |
| infra-guardian (2ª) | "Continua em aberto o item do `analyze` em banco compartilhado, que já está no `TODO.md` [...] Só observar se aparece teste intermitente nos arquivos vizinhos" | `TODO.md`, item já aberto, que a 1ª ordem estendeu a este caso: sem mudança |
| tenancy-guardian (2ª) | A leitura `aprovadosNoAno` "já está registrada no `TODO.md` com a condição de quando corrigir, então fica como está" | `TODO.md`, item já aberto: sem mudança |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-12-05 03:55:05 | 2026-12-05 03:55:23 | `conformidade-reviewer` | 1 | APROVADO | aa15ca6a04e457fcb |
| 2026-12-05 03:55:04 | 2026-12-05 03:55:30 | `privacy-guardian` | 1 | APROVADO | afc4f8266e4c94c86 |
| 2026-12-05 03:55:02 | 2026-12-05 03:55:32 | `tenancy-guardian` | 1 | APROVADO | af62295c72a749aed |
| 2026-12-05 03:55:01 | 2026-12-05 03:55:55 | `infra-guardian` | 1 | APROVADO | a8affb6654dd9f254 |
| 2026-12-05 03:54:59 | 2026-12-05 03:56:24 | `test-engineer` | 1 | APROVADO | a7478430866039500 |
| 2026-12-05 04:23:27 | 2026-12-05 04:23:41 | `tenancy-guardian` | 2 | APROVADO | a9642b353029246e4 |
| 2026-12-05 04:23:33 | 2026-12-05 04:23:46 | `conformidade-reviewer` | 2 | APROVADO | a63a5ba605f8de046 |
| 2026-12-05 04:23:25 | 2026-12-05 04:23:46 | `infra-guardian` | 2 | APROVADO | a85115368612905f2 |
| 2026-12-05 04:23:30 | 2026-12-05 04:23:47 | `privacy-guardian` | 2 | APROVADO | a7b9209b1a659f70a |
| 2026-12-05 04:23:22 | 2026-12-05 04:24:12 | `test-engineer` | 2 | APROVADO | af7a71f3fea3d7863 |
