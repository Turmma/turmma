# Correção — a leitura dos alunos aprovados da planilha custava o quadrado deles e estourou o prazo de 2 s na esteira

**Origem:** esteira run 47477049171 (commit `cea4112`, integração 2/3), pedido do Orquestrador. O vermelho apareceu no push da tarefa 9.0 da atencao-na-turma; o teste e a consulta são da F2 (onboarding por convite, tarefas 8.0 e 9.0).
**Subagentes obrigatórios:** `test-engineer`, `infra-guardian`, `tenancy-guardian`, `privacy-guardian`, `conformidade-reviewer`
<!-- `infra-guardian`, `tenancy-guardian` e `privacy-guardian` vieram do PEDIDO do Orquestrador; o `conformidade-reviewer`, do `portao-local.ts revisores`, pelo caminho. -->

## Sintoma

`apps/worker/test/transferencia-pela-planilha.int.test.ts › mais transferidos do que cabem num lote (500): 501 alunos aprovados passam da 8A à 8B…`: 1 caso vermelho em 1.590. A prévia da planilha caiu em `canceling statement due to statement timeout` (57014) em `ListaRepository.paraReimportar`, na junção `lista_nome` × `usuario` × `credencial_matricula` com 502 matrículas no `in`. O prazo é o do pool da bancada, 2 s, igual ao de produção (`BANCO_TIMEOUT_CONSULTA_MS=2000`).

## Fora desta correção

Nada.

## Causa

`ListaRepository.paraReimportar` buscava os aprovados com um `join` de `lista_nome`, `usuario` e `credencial_matricula`. Numa escola que acabou de entrar no banco e ainda não está na estatística, o planejador estima **uma linha** em cada tabela e monta laços aninhados em que o `usuario_id` não entra na condição de índice nenhum: cada lado de dentro lê as linhas da escola inteira (pelo índice, só com o `escola_id`) e descarta pelo `join filter`. O custo cresce com o quadrado dos alunos. Índice não resolve: com o custo empatado em uma linha, o planejador fica com o caminho sem parâmetro, mesmo quando o índice com o `usuario_id` existe (`credencial_matricula_usuario_unico` foi escolhido só com o `escola_id`). A consulta é da F2 (8.0); nenhuma tarefa da atencao-na-turma a mudou.

Medido nesta correção (plano com `EXPLAIN ANALYZE`, banco descartável com o esquema do repositório, 27 combinações de estatística × três formatos de acumulado para 502 alunos):

| Alunos aprovados | Escola fora da estatística | Estatística em dia |
|---|---|---|
| 502 | 16 a 51 ms | 1 ms |
| 1.000 | 107 ms | 1 ms |
| 3.000 (teto da planilha) | 1.323 ms | 2 ms |

A fatia 2/3 da integração rodada aqui, em banco novo e com `auto_explain`, passou (1.625 de 1.625) e mostrou o mesmo plano no caso dos 501: `Rows Removed by Join Filter: 253512` e `126756`, em 25 a 43 ms.

**O que não ficou provado:** por que no runner a consulta de 502 passou de 2 s, quarenta vezes o pior tempo medido aqui. O log do Postgres da execução não traz o plano nem outra atividade naquele segundo, e nada acima reproduziu o tempo. O que está provado é o custo quadrático da consulta que estourou: no teto da planilha ele chega a 1,3 s nesta máquina, contra os 2 s de produção, e é a prévia da coordenação que cairia. A correção tira esse custo; uma parada da máquina que segure qualquer consulta por 2 s ela não evita.

## Teste que reproduz

`apps/worker/test/transferencia-pela-planilha.int.test.ts › os alunos já aprovados da planilha se leem em proporção ao número deles, com a escola ainda fora da estatística do banco, e cada consulta presa à escola`.

Determinístico: numa transação desfeita, o `analyze` roda antes de os 500 alunos entrarem (o autovacuum não vê o que a transação grava), o repository lê, e cada instrução que ele mandou passa por `EXPLAIN ANALYZE`. O caso soma as linhas tocadas (devolvidas e descartadas, vezes os laços) e não mede tempo. **Vermelho antes:** `AssertionError: expected 502000 to be less than 10000`. Verde depois.

O mesmo arquivo ganhou `a leitura dos aprovados traz quem a planilha cita pela matrícula ou pela turma…`, que fixa o recorte da leitura (verde antes e depois): matrícula ou turma, ativo, aluno, do ano pedido, com linha na lista, e o aprovado com duas linhas só pela turma citada. Ele também semeia outra escola com a mesma matrícula aprovada e exige que ela não apareça. Como as três leituras se cobrem (o ano é de uma escola só), tirar **um** `escola_id` não muda o resultado: a remoção de cada filtro continua pega pelo texto da consulta, no caso da leitura em proporção.

**Estabilidade (teste intermitente):** o caso dos 501 e o novo, juntos e isolados, dez vezes seguidas: 2 de 2 verdes nas dez. Os oito arquivos vizinhos da importação (com `importacao-alunos`, `gravar-planilha-alunos` e `virada-do-ano`): 194 de 194.

## Correção

`packages/core/src/estrutura/lista.repository.ts`: os aprovados saem de três leituras de uma tabela cada (`lista_nome` aprovada do ano; `credencial_matricula` pela matrícula ou pelos alunos das turmas citadas; `usuario` ativo e aluno pelos ids), juntadas em memória. Sem `join` no banco, o custo é linear com qualquer estatística. O resultado é o mesmo, linha a linha. Cada leitura leva o `escola_id` do contexto. `paraReimportar` passa de duas para quatro consultas, e `classificarAgora` (`importacao/tipos/alunos.ts`, só comentário) de seis para oito no máximo; nenhuma cresce com o número de linhas da planilha. A leitura da lista traz os aprovados do ano inteiro da escola (duas colunas), e não só os do recorte.

Depois, com 3.000 alunos e a escola fora da estatística, as quatro consultas somadas levaram 1,6 ms.

Sem migration, sem índice, sem mudança de prazo.

**Fora daqui:** `ListaRepository.daVirada` junta as mesmas tabelas e tem o mesmo vício; este caso não a exercita (só roda em ano planejado). Foi para o `TODO.md`.

## Mutações

--faltando: 0 linhas (14 blocos, 4 motivos)

Sem bloco, com o motivo:

- `eq(listaNome.estado, 'aprovado')`: só o aprovado tem `usuario_id` (check `lista_nome_aprovado_sem_nome`), e a linha sem usuário é descartada em seguida; o filtro evita ler o resto da lista.
- `or(inArray(credencialMatricula.matricula, [...matriculas]), inArray(credencialMatricula.usuarioId, dasTurmas))`: sem ele vêm todas as credenciais da escola, e o último filtro devolve o mesmo; cada lado tem o seu bloco.
- `inArray(usuario.id, [...matriculaDe.keys()])`: sem ele vêm todas as pessoas da escola, e o resultado, montado a partir das linhas da lista, é o mesmo.
- `matricula === undefined`: quem não tem credencial lida também não entra na busca do `usuario`, e o `nome === undefined` já o descarta.

```mutacao
arquivo: packages/core/src/estrutura/lista.repository.ts
teste: apps/worker/test/transferencia-pela-planilha.int.test.ts › a leitura dos aprovados traz quem a planilha cita pela matrícula ou pela turma
falha: naoAprovados.map
-    if (matriculas.length > 0) daNaoAprovada.push(inArray(matriculaDoIndice, [...matriculas]))
+    // sem a matrícula
```

```mutacao
arquivo: packages/core/src/estrutura/lista.repository.ts
teste: apps/worker/test/transferencia-pela-planilha.int.test.ts › a leitura dos aprovados traz quem a planilha cita pela matrícula ou pela turma
falha: naoAprovados.map
-    if (turmaIds.length > 0) daNaoAprovada.push(inArray(listaNome.turmaId, [...turmaIds]))
+    // sem a turma
```

```mutacao
arquivo: packages/core/src/estrutura/lista.repository.ts
teste: apps/worker/test/transferencia-pela-planilha.int.test.ts › os alunos já aprovados da planilha se leem em proporção ao número deles
falha: toMatch(/"escola_id"
-      .where(and(eq(listaNome.escolaId, escolaId), eq(listaNome.anoLetivoId, anoLetivoId), eq(listaNome.estado, 'aprovado')))
+      .where(and(eq(listaNome.anoLetivoId, anoLetivoId), eq(listaNome.estado, 'aprovado')))
```

```mutacao
arquivo: packages/core/src/estrutura/lista.repository.ts
teste: apps/worker/test/transferencia-pela-planilha.int.test.ts › a leitura dos aprovados traz quem a planilha cita pela matrícula ou pela turma
falha: lidos.aprovados].sort(porId)).toEqual(
-      .where(and(eq(listaNome.escolaId, escolaId), eq(listaNome.anoLetivoId, anoLetivoId), eq(listaNome.estado, 'aprovado')))
+      .where(and(eq(listaNome.escolaId, escolaId), eq(listaNome.estado, 'aprovado')))
```

```mutacao
arquivo: packages/core/src/estrutura/lista.repository.ts
teste: apps/worker/test/transferencia-pela-planilha.int.test.ts › os alunos já aprovados da planilha se leem em proporção ao número deles
falha: toMatch(/"escola_id"
-      .where(and(eq(credencialMatricula.escolaId, escolaId), or(inArray(credencialMatricula.matricula, [...matriculas]), inArray(credencialMatricula.usuarioId, dasTurmas))))
+      .where(and(or(inArray(credencialMatricula.matricula, [...matriculas]), inArray(credencialMatricula.usuarioId, dasTurmas))))
```

```mutacao
arquivo: packages/core/src/estrutura/lista.repository.ts
teste: apps/worker/test/transferencia-pela-planilha.int.test.ts › a leitura dos aprovados traz quem a planilha cita pela matrícula ou pela turma
falha: lidos.aprovados].sort(porId)).toEqual(
-      .where(and(eq(credencialMatricula.escolaId, escolaId), or(inArray(credencialMatricula.matricula, [...matriculas]), inArray(credencialMatricula.usuarioId, dasTurmas))))
+      .where(and(eq(credencialMatricula.escolaId, escolaId), or(inArray(credencialMatricula.usuarioId, dasTurmas))))
```

```mutacao
arquivo: packages/core/src/estrutura/lista.repository.ts
teste: apps/worker/test/transferencia-pela-planilha.int.test.ts › a leitura dos aprovados traz quem a planilha cita pela matrícula ou pela turma
falha: lidos.aprovados].sort(porId)).toEqual(
-      .where(and(eq(credencialMatricula.escolaId, escolaId), or(inArray(credencialMatricula.matricula, [...matriculas]), inArray(credencialMatricula.usuarioId, dasTurmas))))
+      .where(and(eq(credencialMatricula.escolaId, escolaId), or(inArray(credencialMatricula.matricula, [...matriculas]))))
```

```mutacao
arquivo: packages/core/src/estrutura/lista.repository.ts
teste: apps/worker/test/transferencia-pela-planilha.int.test.ts › os alunos já aprovados da planilha se leem em proporção ao número deles
falha: toMatch(/"escola_id"
-      .where(and(eq(usuario.escolaId, escolaId), inArray(usuario.id, [...matriculaDe.keys()]), eq(usuario.papel, 'aluno'), isNull(usuario.desativadoEm)))
+      .where(and(inArray(usuario.id, [...matriculaDe.keys()]), eq(usuario.papel, 'aluno'), isNull(usuario.desativadoEm)))
```

```mutacao
arquivo: packages/core/src/estrutura/lista.repository.ts
teste: apps/worker/test/transferencia-pela-planilha.int.test.ts › a leitura dos aprovados traz quem a planilha cita pela matrícula ou pela turma
falha: lidos.aprovados].sort(porId)).toEqual(
-      .where(and(eq(usuario.escolaId, escolaId), inArray(usuario.id, [...matriculaDe.keys()]), eq(usuario.papel, 'aluno'), isNull(usuario.desativadoEm)))
+      .where(and(eq(usuario.escolaId, escolaId), inArray(usuario.id, [...matriculaDe.keys()]), isNull(usuario.desativadoEm)))
```

```mutacao
arquivo: packages/core/src/estrutura/lista.repository.ts
teste: apps/worker/test/transferencia-pela-planilha.int.test.ts › a leitura dos aprovados traz quem a planilha cita pela matrícula ou pela turma
falha: lidos.aprovados].sort(porId)).toEqual(
-      .where(and(eq(usuario.escolaId, escolaId), inArray(usuario.id, [...matriculaDe.keys()]), eq(usuario.papel, 'aluno'), isNull(usuario.desativadoEm)))
+      .where(and(eq(usuario.escolaId, escolaId), inArray(usuario.id, [...matriculaDe.keys()]), eq(usuario.papel, 'aluno')))
```

```mutacao
arquivo: packages/core/src/estrutura/lista.repository.ts
teste: apps/worker/test/transferencia-pela-planilha.int.test.ts › a leitura dos aprovados traz quem a planilha cita pela matrícula ou pela turma
falha: lidos.aprovados].sort(porId)).toEqual(
-      if (matricula === undefined || nome === undefined) return []
+      if (matricula === undefined) return []
```

```mutacao
arquivo: packages/core/src/estrutura/lista.repository.ts
teste: apps/worker/test/transferencia-pela-planilha.int.test.ts › a leitura dos aprovados traz quem a planilha cita pela matrícula ou pela turma
falha: lidos.aprovados].sort(porId)).toEqual(
-      return matriculas.has(matricula) || turmas.has(turmaId) ? [{ usuarioId, turmaId, nome, matricula }] : []
+      return turmas.has(turmaId) ? [{ usuarioId, turmaId, nome, matricula }] : []
```

```mutacao
arquivo: packages/core/src/estrutura/lista.repository.ts
teste: apps/worker/test/transferencia-pela-planilha.int.test.ts › a leitura dos aprovados traz quem a planilha cita pela matrícula ou pela turma
falha: lidos.aprovados].sort(porId)).toEqual(
-      return matriculas.has(matricula) || turmas.has(turmaId) ? [{ usuarioId, turmaId, nome, matricula }] : []
+      return matriculas.has(matricula) ? [{ usuarioId, turmaId, nome, matricula }] : []
```

A condição sobre o usuário nulo só estreita o tipo (o banco não o devolve com o filtro de `aprovado`); o bloco abaixo a inverte para provar que as linhas passam por ela.

```mutacao
arquivo: packages/core/src/estrutura/lista.repository.ts
teste: apps/worker/test/transferencia-pela-planilha.int.test.ts › a leitura dos aprovados traz quem a planilha cita pela matrícula ou pela turma
falha: lidos.aprovados].sort(porId)).toEqual(
-    const linhas = doAno.flatMap(({ usuarioId, turmaId }) => (usuarioId === null ? [] : [{ usuarioId, turmaId }]))
+    const linhas = doAno.flatMap(({ usuarioId, turmaId }) => (usuarioId !== null ? [] : [{ usuarioId, turmaId }]))
```

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| `infra-guardian` 1ª | "`daVirada`, urgente. [...] a virada de ano acontece entre dezembro e janeiro, ou seja, agora. É preciso medir pelo repository antes que as escolas comecem a importar a planilha do ano planejado. Se o resultado confirmar, ela deve ser reescrita em leituras de uma tabela cada, como a `paraReimportar`." | `TODO.md`, no item do `daVirada` já aberto: acrescentar a urgência e o prazo com as palavras do revisor. Fora desta correção: é outra consulta, que o caso daqui não exercita e que ainda precisa ser medida. Citar a urgência no relatório ao Orquestrador |
| `privacy-guardian` 1ª | "`ListaRepository.daVirada` [...] Quando for reescrita, deve manter o mesmo padrão: `escola_id` do contexto em cada leitura e só ids na leitura larga." | `TODO.md`, no mesmo item do `daVirada` |
| `test-engineer` 1ª | "O item do `TODO.md` sobre `ListaRepository.daVirada` está correto e tem dono. Quando a correção for feita, ela deve trazer um caso do mesmo tipo do da linha 416, com a escola fora da estatística e o ano planejado." | `TODO.md`, no mesmo item do `daVirada` |
| `test-engineer` 1ª | "O limite `quantos * 20` [...] também conta as linhas que uma leitura da tabela inteira descartaria. [...] Hoje os índices tornam isso improvável. Se acontecer, troque a soma por \"nenhum nó com `Actual Loops` maior que 1 e com descarte de junção\", que mede o vício direto." | `TODO.md`, na seção desta correção: a troca é condicionada pelo próprio revisor a o caso ficar vermelho sem regressão |
| `infra-guardian` 1ª | "`analyze` no banco compartilhado dos testes. [...] pode mudar o plano de consultas de outros testes que rodam ao mesmo tempo. Observar se aparece teste intermitente nos arquivos vizinhos." | `TODO.md`, na seção desta correção: é observação, sem mudança pedida agora |
| `infra-guardian` 1ª | "O porquê dos 2 s na esteira não foi provado. [...] Se o estouro voltar em outra consulta, vale ligar o `auto_explain` no Postgres da esteira." | `TODO.md`, na seção desta correção: condicionada a o estouro voltar |
| `infra-guardian` 1ª | "O texto da tarefa se contradiz. [...] diz \"Fora desta correção: Nada.\" e, mais abaixo, \"Fora daqui: `daVirada`…\". É preciso alinhar as duas seções." | Recusada: a seção "Fora desta correção" lista os arquivos de uma tarefa em curso na árvore, que ficam fora da revisão (`revisar-tarefa`, passo 1, item 2), e aqui não há nenhum. O "Fora daqui" é o defeito vizinho que ficou para o `TODO.md` |
| `tenancy-guardian` 1ª | "A leitura de `lista_nome` [...] traz todos os aprovados do ano da escola, e não só o recorte da planilha. Isso não afeta o isolamento, mas vale o `infra-guardian` confirmar o volume no teto de alunos." | Recusada por já respondida na mesma rodada: o `infra-guardian` aprovou com "A leitura não é paginada, mas o tamanho dela é o de uma escola, não cresce com o sistema inteiro", e o documento mede as quatro consultas com 3.000 alunos em 1,6 ms |
| `test-engineer` 2ª | "O caso novo de outra escola não derruba nenhuma mutação, nem tirando todos os filtros de `escola_id` de uma vez. A leitura da `lista_nome` filtra pelo `ano_letivo_id`, que pertence a uma escola só, e por isso a linha da outra escola nunca entra. O documento já reconhece que tirar um `escola_id` só não muda o resultado. Mas a frase \"exige que ela não apareça\" [...] dá a entender uma proteção que o caso não dá contra a remoção do escopo de escola. Quem protege o filtro de escola é a conferência do texto da consulta no caso da leitura em proporção. Vale escrever no documento que o caso novo só serve como guarda contra regressão caso o filtro por ano deixe de existir ou mude, para a validação não contar com ele como teste de isolamento." | Recusada como ordem nova: recomendação de quem aprovou, depois da primeira ordem do documento (`revisar-tarefa`, passo 4). O que o revisor quer que a validação saiba fica escrito nesta linha, com as palavras dele |
| `test-engineer` 2ª | "O comentário novo do repository diz para não reaproveitar o método num caminho de escrita sem uma nova leitura. Isso não tem teste, e por ser só comentário não precisa. Fica registrado para a retro: se outro caminho passar a chamar esse método, ele vai precisar do teste de concorrência dele." | Recusada: o próprio revisor diz que não precisa de teste agora. Fica para a retro, registrada em `achados/` |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-12-05 02:59:42 | 2026-12-05 03:00:02 | `conformidade-reviewer` | 1 | APROVADO | a2799358f6397ec93 |
| 2026-12-05 02:59:41 | 2026-12-05 03:00:11 | `privacy-guardian` | 1 | APROVADO | a2d734721aa21ac20 |
| 2026-12-05 02:59:39 | 2026-12-05 03:00:22 | `tenancy-guardian` | 1 | APROVADO | aa14ad055c761aba4 |
| 2026-12-05 02:59:38 | 2026-12-05 03:00:48 | `infra-guardian` | 1 | APROVADO | a4ce85bfbc75f6a70 |
| 2026-12-05 02:59:36 | 2026-12-05 03:01:18 | `test-engineer` | 1 | APROVADO | a82d9b2d467a61fd7 |
| 2026-12-05 03:18:34 | 2026-12-05 03:19:04 | `test-engineer` | 2 | APROVADO | a1931e4b56564e172 |
