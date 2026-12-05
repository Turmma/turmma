# Tarefa 5.0 — `GET /v1/turmas/:id/alunos/:alunoId/ficha`: a ficha do aluno, por habilidade e com as entregas

**Funcionalidade:** atencao-na-turma · **Depende de:** 4.0
**Subagentes obrigatórios:** `tenancy-guardian`, `privacy-guardian`, `conformidade-reviewer`, `infra-guardian`
**Porte:** grande

## Objetivo

A professora lê a ficha de um aluno da turma: por habilidade, atividade a atividade; o que enviou; os motivos. As
contestações e os tetos são da 6.0.

## Contexto necessário

- `techspec.md` §4, §5, §7, §7b; `prd.md` RF2, RF5, §7
- `cenarios.md` §1 (RF2 e o que diz "na ficha"), §2, §3
- `.claude/rules/10`, `20`, `70`
- `apps/api/src/atividade/atencao/` (3.0, 4.0): os fatos e o service, reaproveitados

## Subtarefas

- [x] 5.1 — No fato (c), o estado do lote, só para a `correcao` da entrega
- [x] 5.2 — `ficha.service.ts`: `alcanceDe(papel, 'atencao_na_turma', 'ler_ficha')`; §5.5: com `confirmado` e usuário
  ativo, a ficha inteira; só com `encerrado`, ou desativado, `saiuDaTurma: true` e o resto vazio; sem `confirmado` nem
  `encerrado` nesta turma, `NAO_ENCONTRADO`. Entregas desde `desde` (§4). Os motivos pela mesma função de `/atencao`
- [x] 5.3 — Rota com `IdPipe` nos dois ids e `no-store`; `contestacoes: []` até a 6.0
- [x] 5.4 — Testes

## Arquivos previstos

| Arquivo | Novo ou alterado |
|---|---|
| `apps/api/src/atividade/atencao/atencao.repository.ts` | alterado |
| `apps/api/src/atividade/atencao/ficha.service.ts` | novo |
| `apps/api/src/atividade/atencao/atencao.controller.ts` | alterado |
| `apps/api/src/atividade/atencao/ficha.int.test.ts` | novo |
| `apps/api/src/atividade/atencao/atencao-isolamento.int.test.ts` | alterado |
| `apps/api/src/atividade/atividade.module.ts` | alterado |

## Testes que provam a regra

| Cenário | Tipo | O que prova | O que distingue | Caso |
|---|---|---|---|---|
| atividade a atividade, em ordem de data | integração | título do original, data fora da segunda chamada | adaptada e segunda chamada em outras datas | `ficha.int.test.ts`: em ordem de data, com o título do original e a menor aplicada_em fora das segundas chamadas |
| motivos da ficha e de `/atencao` | integração | iguais | | `ficha.int.test.ts`: os motivos são os mesmos de /atencao para o aluno |
| entregas só desde `desde` | integração | a anterior não aparece | | `ficha.int.test.ts`: só as atividades aplicadas desde que ele está na turma |
| `enviou` na aberta já enviada; `aberta`; `nao_enviou` | integração | os três estados | | `ficha.int.test.ts`: na aberta já enviada, enviou com a hora |
| correção `aprovada`, `esperando_voce`, nenhuma | integração | os três | | `ficha.int.test.ts`: a correção da entrega: aprovada com o lote aprovado |
| encerrada com o aluno no tempo | integração | `enviou`, `enviadaEm: null` | correção ativa e suspensa (nenhuma) | `ficha.int.test.ts`: encerrada pela professora com o aluno no tempo; encerrada com o aluno no tempo e a correção de objetiva suspensa |
| papel | integração | `enviou`, `enviadaEm: null`; a folha não lançada, `nao_enviou` | o banco tem `enviada_em` | `ficha.int.test.ts`: prova no papel: a folha lançada é enviou sem hora |
| limite base há 20 min, extensão vencida de 10; base há 5 min com a extensão de 10 | integração | `enviadaEm` = base + 10 min; com o tempo ainda correndo, `nao_enviou` | mata `limite_base_em` | `ficha.int.test.ts`: o limite base vencido há 20 min e a extensão do aluno de 10; o limite base vencido há 5 min e a extensão do aluno de 10 |
| segunda chamada aberta, original encerrada | integração | entrega `nao_enviou`, não `aberta` | | `ficha.int.test.ts`: a segunda chamada aberta com a original encerrada |
| base vencido há 5 min, pulso parado há 10 min | integração | sem `enviou` | lacuna dentro da tentativa | `ficha.int.test.ts`: o limite base vencido há 5 min e o pulso parado há 10 |
| base vencido há 5 min, pulso parado há 2 min | integração | `enviou`, `enviadaEm` = base | | `ficha.int.test.ts`: o limite base vencido há 5 min e o pulso parado há 2 |
| sinal `travou` e saídas da aba, aluno acima da metade | integração | sem motivo | | `ficha.int.test.ts`: o sinal travou do Tutor e as saídas da aba não são motivo |
| transferido | integração | `saiuDaTurma: true`, sem número | tem dado na turma | `ficha.int.test.ts`: o transferido, com dado na turma antiga |
| desativado | integração | idem | | `ficha.int.test.ts`: o desativado com o vínculo confirmado |
| vínculo `encerrado` e outro `pendente` | integração | idem | | `ficha.int.test.ts`: o vínculo encerrado com outro pendente na turma |
| `pendente`, `contestado`, `recusado`; aluno de outra turma | integração | `NAO_ENCONTRADO` | | `atencao-isolamento.int.test.ts`: ficha: a pessoa com o vínculo de aluno pendente ou contestado (o último passo é a pessoa sem vínculo, o "recusado"); ficha: o alunoId de outra turma da mesma professora |
| recorrigido pendente | integração | o aprovado anterior; depois o novo, uma vez | | `ficha.int.test.ts`: o gabarito corrigido: com o recorrigido pendente |
| RF5: Física não vê Matemática | integração | nem acerto nem `entregas[]` | um caso por fato; a das duas vê | `ficha.int.test.ts`: o acerto de Química aprovado não aparece; a atividade de Química encerrada sem envio; a entrega enviada e corrigida em Química |
| corrida (`cenarios.md` §3) | integração | `esperando_voce` e a atividade fora de `porHabilidade` | `lock table` no fato (c) | `ficha.int.test.ts`: a aprovação gravada com a leitura no meio não entra pela metade |
| §2: turma da escola B | integração | `NAO_ENCONTRADO` igual | | `atencao-isolamento.int.test.ts`: ficha: a turma da escola B pelo token da A |
| §2: professora com vínculo encerrado, `pendente`, `contestado` | integração | idem | | `atencao-isolamento.int.test.ts`: ficha: o vínculo da professora encerrado nesta turma |
| §2: escola sem ano em curso | integração | idem | | `atencao-isolamento.int.test.ts`: ficha: a escola sem ano em curso |
| §2: coordenação, aluno, rede | integração | idem | | `atencao-isolamento.int.test.ts`: ficha: a coordenação e o aluno não têm a rota; ficha: chamado direto, o service recusa |
| §2: `alunoId` de outra escola, de professor, inexistente; ids malformados | integração | idem | | `atencao-isolamento.int.test.ts`: ficha: o alunoId de outra turma da mesma professora, de outra escola; ficha: o :id e o :alunoId malformados |
| §2: a leitura do vínculo do aluno (§5.5) com os ids da escola B no contexto da A, e com o ano trocado | integração | nada | `segunda-chamada.int.test.ts:425`; no contexto da dona, acha | `atencao-isolamento.int.test.ts`: no repository, cada leitura com os ids da B não acha nada (`vinculosDoAluno`) |
| `no-store` | integração | o cabeçalho | | `ficha.int.test.ts`: a resposta sai com Cache-Control: no-store |

## Como testar

- Montagem: `apps/api/test/atividade.fixture.ts`.
- Corrida: `esperarNaTrava` (`apps/api/test/write-block-trigger.ts`); aprovação por SQL, sem tocar `tentativa_atividade`.
- `pulsoFresco` (`extensao.int.test.ts:110`) antes de cada leitura.
- Comando: `npx vitest run --project integracao apps/api/src/atividade/atencao/`.
- Sem tela.

## Autoconferência

As 13 perguntas do modelo (`.claude/skills/criar-tasks/task-template.md`), respondidas no plano antes de codar.

## Fora do escopo desta tarefa

As contestações e os tetos (6.0); `/evolucao` (7.0); a tela (10.0).

## Divergências resolvidas nesta tarefa

| Divergência | Motivo | Onde está na spec (`techspec.md` §, id do `cenarios.md`, documento da seção 11) |
|---|---|---|
| Com mais de uma entrega da mesma atividade, `enviadaEm` é a hora conhecida mais tarde, e nula só quando nenhuma tem hora | a spec não dizia qual das horas sai, e a atividade é uma linha só | `techspec.md` §4, "Fixado na 5.0"; `cenarios.md` §1, "Na ficha (5.0, …)" |
| `correcao`: `aprovada` com o aluno em lote aprovado de qualquer aplicação da atividade; senão, `esperando_voce` com o pendente; rejeitado e substituído, nenhuma | o mesmo "o aprovado anterior vale" do acerto, para a entrega e o `porHabilidade` não se desmentirem | `techspec.md` §4, "Fixado na 5.0"; `cenarios.md` §1, "Na ficha (5.0, …)" |
| Vínculo de aluno "recusado" não existe como estado: o caso é o da pessoa sem vínculo na turma | o check `vinculo_estado_valido` só tem `pendente`, `confirmado`, `contestado` e `encerrado`, e a reivindicação recusada não cria vínculo | `techspec.md` §4, "Fixado na 5.0"; `cenarios.md` §1, "Na ficha (5.0, …)" |
| A data de "desde" das entregas saiu de dentro de `atividadesDevidas` para `atividadesAplicadasDesde`, no `packages/core` (arquivo fora dos previstos) | as entregas e a atividade devida usam a mesma regra, sem cópia | `techspec.md` §4, "Fixado na 5.0"; `cenarios.md`: não descreve |
| Casos a mais na tabela: as duas entregas, o lote rejeitado, quem voltou à turma, a turma sem aplicação e os lotes de um aluno no repository | cada um prova uma cláusula que as linhas da tabela não alcançavam | `cenarios.md` §1, "Na ficha (5.0, …)" |
| O acerto não é cortado pelo `desde`: quem saiu e voltou tem o aprovado de antes em `porHabilidade[]` e nos motivos (recomendação do `revisor-geral` na 3.0, destinada a esta tarefa) | a §5 não corta o acerto, e a ficha e `/atencao` usam o mesmo recorte; o `desde` corta `entregas[]` e o `nao_enviou` | `techspec.md` §4, "Fixado na 5.0"; `cenarios.md` §1, "Na ficha (5.0, …)" |

## Mutações

--faltando: 0 linhas (53 blocos, 3 motivos)

Sem bloco, porque o banco já garante a igualdade e o corte não muda resultado nenhum:

- `eq(usuario.escolaId, vinculo.escolaId)`: `usuario.id` é chave primária, e a FK `vinculo_usuario_da_escola_fk` prende o vínculo ao usuário da mesma escola. O termo que sobra na junção, o do id, tem bloco
- `eq(entrega.escolaId, correcao.escolaId)`: a junção é pelo id da entrega (chave primária, com bloco), e a FK `correcao_lote_da_aplicacao_da_escola_fk` prende a correção ao lote da mesma escola
- `eq(entrega.anoLetivoId, correcao.anoLetivoId)`: a correção (pela tentativa) e o lote prendem o ano à mesma atividade aplicada, que tem um ano só

```mutacao
arquivo: apps/api/src/atividade/atencao/atencao.repository.ts
teste: apps/api/src/atividade/atencao/atencao-isolamento.int.test.ts › no repository, os lotes de um aluno são os dele e só os das aplicações pedidas
-const usuarioDoVinculo = and(eq(usuario.escolaId, vinculo.escolaId), eq(usuario.id, vinculo.usuarioId))
+const usuarioDoVinculo = and(eq(usuario.escolaId, vinculo.escolaId))
```

```mutacao
arquivo: apps/api/src/atividade/atencao/atencao.repository.ts
teste: apps/api/src/atividade/atencao/atencao-isolamento.int.test.ts › no repository, cada leitura com os ids da B não acha nada no contexto da A
falha: .toEqual([])
   vinculosDoAluno(turmaId: string, alunoId: string): Promise<VinculoDoAlunoNaTurma[]> {
     return this.banco
       .select({ alunoId: usuario.id, nome: usuario.nome, desde: inicioDoVinculo, estado: vinculo.estado, desativadoEm: usuario.desativadoEm })
       .from(vinculo)
       .innerJoin(usuario, usuarioDoVinculo)
       .where(
         and(
-          eq(vinculo.escolaId, requireEscolaId()),
```

```mutacao
arquivo: apps/api/src/atividade/atencao/atencao.repository.ts
teste: apps/api/src/atividade/atencao/atencao-isolamento.int.test.ts › no repository, cada leitura com os ids da B não acha nada no contexto da A
falha: .toEqual([])
   vinculosDoAluno(turmaId: string, alunoId: string): Promise<VinculoDoAlunoNaTurma[]> {
     return this.banco
       .select({ alunoId: usuario.id, nome: usuario.nome, desde: inicioDoVinculo, estado: vinculo.estado, desativadoEm: usuario.desativadoEm })
       .from(vinculo)
       .innerJoin(usuario, usuarioDoVinculo)
       .where(
         and(
           eq(vinculo.escolaId, requireEscolaId()),
-          eq(vinculo.anoLetivoId, requireAnoEmCurso()),
```

```mutacao
arquivo: apps/api/src/atividade/atencao/atencao.repository.ts
teste: apps/api/src/atividade/atencao/atencao-isolamento.int.test.ts › ficha: o alunoId de outra turma da mesma professora
falha: toEqual(NAO_ENCONTRADO)
   vinculosDoAluno(turmaId: string, alunoId: string): Promise<VinculoDoAlunoNaTurma[]> {
     return this.banco
       .select({ alunoId: usuario.id, nome: usuario.nome, desde: inicioDoVinculo, estado: vinculo.estado, desativadoEm: usuario.desativadoEm })
       .from(vinculo)
       .innerJoin(usuario, usuarioDoVinculo)
       .where(
         and(
           eq(vinculo.escolaId, requireEscolaId()),
           eq(vinculo.anoLetivoId, requireAnoEmCurso()),
-          eq(vinculo.turmaId, turmaId),
```

```mutacao
arquivo: apps/api/src/atividade/atencao/atencao.repository.ts
teste: apps/api/src/atividade/atencao/atencao-isolamento.int.test.ts › ficha: o alunoId de outra turma da mesma professora
falha: toEqual(NAO_ENCONTRADO)
   vinculosDoAluno(turmaId: string, alunoId: string): Promise<VinculoDoAlunoNaTurma[]> {
     return this.banco
       .select({ alunoId: usuario.id, nome: usuario.nome, desde: inicioDoVinculo, estado: vinculo.estado, desativadoEm: usuario.desativadoEm })
       .from(vinculo)
       .innerJoin(usuario, usuarioDoVinculo)
       .where(
         and(
           eq(vinculo.escolaId, requireEscolaId()),
           eq(vinculo.anoLetivoId, requireAnoEmCurso()),
           eq(vinculo.turmaId, turmaId),
-          eq(vinculo.usuarioId, alunoId),
```

```mutacao
arquivo: apps/api/src/atividade/atencao/atencao.repository.ts
teste: apps/api/src/atividade/atencao/atencao-isolamento.int.test.ts › ficha: o alunoId de outra turma da mesma professora
falha: toEqual(NAO_ENCONTRADO)
   vinculosDoAluno(turmaId: string, alunoId: string): Promise<VinculoDoAlunoNaTurma[]> {
     return this.banco
       .select({ alunoId: usuario.id, nome: usuario.nome, desde: inicioDoVinculo, estado: vinculo.estado, desativadoEm: usuario.desativadoEm })
       .from(vinculo)
       .innerJoin(usuario, usuarioDoVinculo)
       .where(
         and(
           eq(vinculo.escolaId, requireEscolaId()),
           eq(vinculo.anoLetivoId, requireAnoEmCurso()),
           eq(vinculo.turmaId, turmaId),
           eq(vinculo.usuarioId, alunoId),
-          eq(vinculo.papel, 'aluno'),
```

```mutacao
arquivo: apps/api/src/atividade/atencao/atencao.repository.ts
teste: apps/api/src/atividade/atencao/atencao-isolamento.int.test.ts › ficha: a pessoa com o vínculo de aluno pendente ou contestado
falha: toEqual(NAO_ENCONTRADO)
   vinculosDoAluno(turmaId: string, alunoId: string): Promise<VinculoDoAlunoNaTurma[]> {
     return this.banco
       .select({ alunoId: usuario.id, nome: usuario.nome, desde: inicioDoVinculo, estado: vinculo.estado, desativadoEm: usuario.desativadoEm })
       .from(vinculo)
       .innerJoin(usuario, usuarioDoVinculo)
       .where(
         and(
           eq(vinculo.escolaId, requireEscolaId()),
           eq(vinculo.anoLetivoId, requireAnoEmCurso()),
           eq(vinculo.turmaId, turmaId),
           eq(vinculo.usuarioId, alunoId),
           eq(vinculo.papel, 'aluno'),
-          inArray(vinculo.estado, ['confirmado', 'encerrado']),
```

```mutacao
arquivo: apps/api/src/atividade/atencao/atencao.repository.ts
teste: apps/api/src/atividade/atencao/atencao-isolamento.int.test.ts › no repository, os lotes de um aluno são os dele e só os das aplicações pedidas
falha: expect(await alunosDosAcertos(c.aluno.usuarioId))
-          alunoId === undefined ? undefined : eq(correcao.alunoId, alunoId),
+          undefined,
```

```mutacao
arquivo: apps/api/src/atividade/atencao/atencao.repository.ts
teste: apps/api/src/atividade/atencao/atencao-isolamento.int.test.ts › no repository, os lotes de um aluno são os dele e só os das aplicações pedidas
falha: expect(consultas).toHaveLength(1)
   lotesDoAluno(atividadeAplicadaIds: readonly string[], alunoId: string): Promise<LoteDoAluno[]> {
-    if (atividadeAplicadaIds.length === 0) return Promise.resolve([])
```

```mutacao
arquivo: apps/api/src/atividade/atencao/ficha.service.ts
teste: apps/api/src/atividade/atencao/ficha.int.test.ts › quem saiu e voltou à turma
-          desde: naTurma.desde.toISOString(),
+          desde: lido.desde.toISOString(),
```

```mutacao
arquivo: apps/api/src/atividade/atencao/atencao.repository.ts
teste: apps/api/src/atividade/atencao/atencao-isolamento.int.test.ts › no repository, os lotes de um aluno são os dele e só os das aplicações pedidas
-      .innerJoin(entrega, and(eq(entrega.escolaId, correcao.escolaId), eq(entrega.anoLetivoId, correcao.anoLetivoId), eq(entrega.id, correcao.entregaId)))
+      .innerJoin(entrega, and(eq(entrega.escolaId, correcao.escolaId), eq(entrega.anoLetivoId, correcao.anoLetivoId)))
```

```mutacao
arquivo: apps/api/src/atividade/atencao/atencao.repository.ts
teste: apps/api/src/atividade/atencao/atencao-isolamento.int.test.ts › no repository, cada leitura com os ids da B não acha nada no contexto da A
falha: .toEqual([])
-      .where(and(eq(correcao.escolaId, requireEscolaId()), eq(correcao.anoLetivoId, requireAnoEmCurso()), eq(correcao.alunoId, alunoId), inArray(correcao.atividadeAplicadaId, [...atividadeAplicadaIds])))
+      .where(and(eq(correcao.anoLetivoId, requireAnoEmCurso()), eq(correcao.alunoId, alunoId), inArray(correcao.atividadeAplicadaId, [...atividadeAplicadaIds])))
```

```mutacao
arquivo: apps/api/src/atividade/atencao/atencao.repository.ts
teste: apps/api/src/atividade/atencao/atencao-isolamento.int.test.ts › no repository, cada leitura com os ids da B não acha nada no contexto da A
falha: .toEqual([])
-      .where(and(eq(correcao.escolaId, requireEscolaId()), eq(correcao.anoLetivoId, requireAnoEmCurso()), eq(correcao.alunoId, alunoId), inArray(correcao.atividadeAplicadaId, [...atividadeAplicadaIds])))
+      .where(and(eq(correcao.escolaId, requireEscolaId()), eq(correcao.alunoId, alunoId), inArray(correcao.atividadeAplicadaId, [...atividadeAplicadaIds])))
```

```mutacao
arquivo: apps/api/src/atividade/atencao/atencao.repository.ts
teste: apps/api/src/atividade/atencao/atencao-isolamento.int.test.ts › no repository, os lotes de um aluno são os dele e só os das aplicações pedidas
-      .where(and(eq(correcao.escolaId, requireEscolaId()), eq(correcao.anoLetivoId, requireAnoEmCurso()), eq(correcao.alunoId, alunoId), inArray(correcao.atividadeAplicadaId, [...atividadeAplicadaIds])))
+      .where(and(eq(correcao.escolaId, requireEscolaId()), eq(correcao.anoLetivoId, requireAnoEmCurso()), inArray(correcao.atividadeAplicadaId, [...atividadeAplicadaIds])))
```

```mutacao
arquivo: apps/api/src/atividade/atencao/atencao.repository.ts
teste: apps/api/src/atividade/atencao/atencao-isolamento.int.test.ts › no repository, os lotes de um aluno são os dele e só os das aplicações pedidas
-      .where(and(eq(correcao.escolaId, requireEscolaId()), eq(correcao.anoLetivoId, requireAnoEmCurso()), eq(correcao.alunoId, alunoId), inArray(correcao.atividadeAplicadaId, [...atividadeAplicadaIds])))
+      .where(and(eq(correcao.escolaId, requireEscolaId()), eq(correcao.anoLetivoId, requireAnoEmCurso()), eq(correcao.alunoId, alunoId)))
```

```mutacao
arquivo: apps/api/src/atividade/atencao/atencao.service.ts
teste: apps/api/src/atividade/atencao/ficha.int.test.ts › os motivos são os mesmos de /atencao para o aluno, com a descrição oficial na habilidade
-export const habilidadeDe = (codigo: string, descricoes: ReadonlyMap<string, string>): { codigo: string; descricao: string } => ({ codigo, descricao: descricoes.get(codigo) ?? codigo })
+export const habilidadeDe = (codigo: string, descricoes: ReadonlyMap<string, string>): { codigo: string; descricao: string } => ({ codigo, descricao: codigo })
```

```mutacao
arquivo: apps/api/src/atividade/atencao/atencao.service.ts
teste: apps/api/src/atividade/atencao/ficha.int.test.ts › a segunda chamada aberta com a original encerrada: nao_enviou, e não aberta
-    for (const tentativa of daAplicacao.get(aplicacao.id) ?? []) {
+    for (const tentativa of daAplicacao.get(aplicacao.id) as TentativaComLimite[]) {
```

```mutacao
arquivo: apps/api/src/atividade/atencao/atencao.service.ts
teste: apps/api/src/atividade/atencao/ficha.int.test.ts › na aberta já enviada, enviou com a hora
-      if (envio === null) continue
+      
```

```mutacao
arquivo: apps/api/src/atividade/atencao/atencao.service.ts
teste: apps/api/src/atividade/atencao/ficha.int.test.ts › encerrada pela professora com o aluno no tempo: enviou sem hora
-      const conhecidas = [horas.get(chave), enviadaEm].flatMap((hora) => hora ?? [])
+      const conhecidas = [horas.get(chave), enviadaEm].flatMap((hora) => hora as Date)
```

```mutacao
arquivo: apps/api/src/atividade/atencao/atencao.service.ts
teste: apps/api/src/atividade/atencao/ficha.int.test.ts › com a original e a adaptada enviadas, a atividade é uma linha
-      horas.set(chave, conhecidas.length === 0 ? null : new Date(Math.max(...conhecidas.map(Number))))
+      horas.set(chave, conhecidas.length >= 0 ? null : new Date(Math.max(...conhecidas.map(Number))))
```

```mutacao
arquivo: apps/api/src/atividade/atencao/atencao.service.ts
teste: apps/api/src/atividade/atencao/ficha.int.test.ts › com a original e a adaptada enviadas, a atividade é uma linha
-      horas.set(chave, conhecidas.length === 0 ? null : new Date(Math.max(...conhecidas.map(Number))))
+      horas.set(chave, conhecidas.length === 0 ? null : new Date(Math.min(...conhecidas.map(Number))))
```

```mutacao
arquivo: apps/api/src/atividade/atencao/atencao.service.ts
teste: apps/api/src/atividade/atencao/ficha.int.test.ts › com a original e a adaptada enviadas, a atividade é uma linha
-      const conhecidas = [horas.get(chave), enviadaEm].flatMap((hora) => hora ?? [])
+      const conhecidas = [enviadaEm].flatMap((hora) => hora ?? [])
```

```mutacao
arquivo: apps/api/src/atividade/atencao/ficha.service.ts
teste: apps/api/src/atividade/atencao/ficha.int.test.ts › em ordem de data, com o título do original e a menor aplicada_em fora das segundas chamadas
-    if (segundaChamadaDe !== null || datadas.has(atividadeId)) continue
+    if (datadas.has(atividadeId)) continue
```

```mutacao
arquivo: apps/api/src/atividade/atencao/ficha.service.ts
teste: apps/api/src/atividade/atencao/ficha.int.test.ts › em ordem de data, com o título do original e a menor aplicada_em fora das segundas chamadas
-    if (segundaChamadaDe !== null || datadas.has(atividadeId)) continue
+    if (segundaChamadaDe !== null) continue
```

```mutacao
arquivo: apps/api/src/atividade/atencao/ficha.service.ts
teste: apps/api/src/atividade/atencao/ficha.int.test.ts › em ordem de data, com o título do original e a menor aplicada_em fora das segundas chamadas
-    const doCodigo = porCodigo.get(acerto.codigo) ?? new Map<string, AcertoNaAtividade>()
+    const doCodigo = new Map<string, AcertoNaAtividade>()
```

```mutacao
arquivo: apps/api/src/atividade/atencao/ficha.service.ts
teste: apps/api/src/atividade/atencao/ficha.int.test.ts › em ordem de data, com o título do original e a menor aplicada_em fora das segundas chamadas
-      return acerto === undefined ? [] : [{ id, titulo, data: data.toISOString(), acertos: acerto.acertos, total: acerto.total }]
+      return [{ id, titulo, data: data.toISOString(), acertos: acerto?.acertos ?? 0, total: acerto?.total ?? 1 }]
```

```mutacao
arquivo: apps/api/src/atividade/atencao/ficha.service.ts
teste: apps/api/src/atividade/atencao/ficha.int.test.ts › em ordem de data, com o título do original e a menor aplicada_em fora das segundas chamadas
-      habilidade: codigo === null ? null : habilidadeDe(codigo, descricoes),
+      habilidade: habilidadeDe(codigo ?? 'sem', descricoes),
```

```mutacao
arquivo: apps/api/src/atividade/atencao/ficha.service.ts
teste: apps/api/src/atividade/atencao/ficha.int.test.ts › a correção da entrega: aprovada com o lote aprovado
-  const comLote = (estado: LoteDoAluno['estado']) => new Set(lotes.filter((lote) => lote.estado === estado).map((lote) => atividadeDaAplicacao.get(lote.atividadeAplicadaId)))
+  const comLote = (estado: LoteDoAluno['estado']) => new Set(lotes.filter((lote) => lote.estado.length > 0 && estado.length > 0).map((lote) => atividadeDaAplicacao.get(lote.atividadeAplicadaId)))
```

```mutacao
arquivo: apps/api/src/atividade/atencao/ficha.service.ts
teste: apps/api/src/atividade/atencao/ficha.int.test.ts › só as atividades aplicadas desde que ele está na turma
-    .filter((atividade) => desdeEntao.has(atividade.id))
+    .filter((atividade) => atividade.id.length > 0)
```

```mutacao
arquivo: apps/api/src/atividade/atencao/ficha.service.ts
teste: apps/api/src/atividade/atencao/ficha.int.test.ts › na aberta já enviada, enviou com a hora
-      const situacao: SituacaoDaEntregaNaFicha = entregues.has(chave) ? 'enviou' : devidas.has(id) ? 'nao_enviou' : 'aberta'
+      const situacao: SituacaoDaEntregaNaFicha = devidas.has(id) ? 'nao_enviou' : 'aberta'
```

```mutacao
arquivo: apps/api/src/atividade/atencao/ficha.service.ts
teste: apps/api/src/atividade/atencao/ficha.int.test.ts › a segunda chamada aberta com a original encerrada: nao_enviou, e não aberta
-      const situacao: SituacaoDaEntregaNaFicha = entregues.has(chave) ? 'enviou' : devidas.has(id) ? 'nao_enviou' : 'aberta'
+      const situacao: SituacaoDaEntregaNaFicha = entregues.has(chave) ? 'enviou' : 'aberta'
```

```mutacao
arquivo: apps/api/src/atividade/atencao/ficha.service.ts
teste: apps/api/src/atividade/atencao/ficha.int.test.ts › na aberta já enviada, enviou com a hora
-      const situacao: SituacaoDaEntregaNaFicha = entregues.has(chave) ? 'enviou' : devidas.has(id) ? 'nao_enviou' : 'aberta'
+      const situacao: SituacaoDaEntregaNaFicha = entregues.has(chave) ? 'enviou' : 'nao_enviou'
```

```mutacao
arquivo: apps/api/src/atividade/atencao/ficha.service.ts
teste: apps/api/src/atividade/atencao/ficha.int.test.ts › o gabarito corrigido: com o recorrigido pendente a ficha lê o lote aprovado anterior
-      const correcao: CorrecaoDaEntregaNaFicha | null = aprovadas.has(id) ? 'aprovada' : pendentes.has(id) ? 'esperando_voce' : null
+      const correcao: CorrecaoDaEntregaNaFicha | null = pendentes.has(id) ? 'esperando_voce' : null
```

```mutacao
arquivo: apps/api/src/atividade/atencao/ficha.service.ts
teste: apps/api/src/atividade/atencao/ficha.int.test.ts › a correção da entrega: aprovada com o lote aprovado
-      const correcao: CorrecaoDaEntregaNaFicha | null = aprovadas.has(id) ? 'aprovada' : pendentes.has(id) ? 'esperando_voce' : null
+      const correcao: CorrecaoDaEntregaNaFicha | null = aprovadas.has(id) ? 'aprovada' : null
```

```mutacao
arquivo: apps/api/src/atividade/atencao/ficha.service.ts
teste: apps/api/src/atividade/atencao/ficha.int.test.ts › com a original e a adaptada enviadas, a atividade é uma linha
-      return { atividadeId: id, titulo, data: data.toISOString(), situacao, enviadaEm: entregues.get(chave)?.toISOString() ?? null, correcao }
+      return { atividadeId: id, titulo, data: data.toISOString(), situacao, enviadaEm: null, correcao }
```

```mutacao
arquivo: apps/api/src/atividade/atencao/ficha.service.ts
teste: apps/api/src/atividade/atencao/atencao-isolamento.int.test.ts › ficha: chamado direto
falha: rejects.toEqual
-    if (alcanceDe(requestSessao().papel, 'atencao_na_turma', 'ler_ficha') !== 'turma_vinculada') throw new DomainException(ErrorCode.NAO_ENCONTRADO)
+    
```

```mutacao
arquivo: apps/api/src/atividade/atencao/ficha.service.ts
teste: apps/api/src/atividade/atencao/atencao-isolamento.int.test.ts › ficha: a turma da escola B pelo token da A
falha: toEqual(NAO_ENCONTRADO)
-        if (disciplinas.length === 0) throw new DomainException(ErrorCode.NAO_ENCONTRADO)
+        
```

```mutacao
arquivo: apps/api/src/atividade/atencao/ficha.service.ts
teste: apps/api/src/atividade/atencao/atencao-isolamento.int.test.ts › ficha: o alunoId de outra turma da mesma professora
falha: toEqual(NAO_ENCONTRADO)
-        if (lido === undefined) throw new DomainException(ErrorCode.NAO_ENCONTRADO)
+        if (lido === undefined) return fichaDeQuemSaiu({ id: alunoId, nome: 'x' })
```

```mutacao
arquivo: apps/api/src/atividade/atencao/ficha.service.ts
teste: apps/api/src/atividade/atencao/ficha.int.test.ts › o transferido, com dado na turma antiga
-        const naTurma = vinculos.find((vinculo) => vinculo.estado === 'confirmado' && vinculo.desativadoEm === null)
+        const naTurma = vinculos.find((vinculo) => vinculo.desativadoEm === null)
```

```mutacao
arquivo: apps/api/src/atividade/atencao/ficha.service.ts
teste: apps/api/src/atividade/atencao/ficha.int.test.ts › o desativado com o vínculo confirmado
-        const naTurma = vinculos.find((vinculo) => vinculo.estado === 'confirmado' && vinculo.desativadoEm === null)
+        const naTurma = vinculos.find((vinculo) => vinculo.estado === 'confirmado')
```

```mutacao
arquivo: apps/api/src/atividade/atencao/ficha.service.ts
teste: apps/api/src/atividade/atencao/ficha.int.test.ts › o transferido, com dado na turma antiga
-        if (naTurma === undefined) return fichaDeQuemSaiu(aluno)
+        
```

```mutacao
arquivo: apps/api/src/atividade/atencao/ficha.service.ts
teste: apps/api/src/atividade/atencao/ficha.int.test.ts › em ordem de data, com o título do original e a menor aplicada_em fora das segundas chamadas
-        const acertos = await fatos.acertos(turmaId, disciplinas, alunoId)
+        const acertos = await fatos.acertos(turmaId, disciplinas)
```

```mutacao
arquivo: apps/api/src/atividade/atencao/ficha.service.ts
teste: apps/api/src/atividade/atencao/ficha.int.test.ts › os motivos são os mesmos de /atencao para o aluno, com a descrição oficial na habilidade
-          motivos: motivosDosAlunos({ alunos: [naTurma], aplicacoes, acertos, tentativas, descricoes }).flatMap((doAluno) => doAluno.motivos),
+          motivos: [],
```

```mutacao
arquivo: apps/api/src/atividade/atencao/ficha.service.ts
teste: apps/api/src/atividade/atencao/ficha.int.test.ts › a aprovação gravada com a leitura no meio não entra pela metade
falha: expect(await pedido)
-      { isolationLevel: 'repeatable read', accessMode: 'read only' },
+      { isolationLevel: 'read committed', accessMode: 'read only' },
```

```mutacao
arquivo: apps/api/src/atividade/atencao/ficha.service.ts
teste: apps/api/src/atividade/atencao/ficha.int.test.ts › os fatos são lidos numa transação repeatable read, read only
-      { isolationLevel: 'repeatable read', accessMode: 'read only' },
+      { isolationLevel: 'repeatable read' },
```

```mutacao
arquivo: apps/api/src/atividade/atencao/atencao.controller.ts
teste: apps/api/src/atividade/atencao/ficha.int.test.ts › a resposta sai com Cache-Control: no-store
   @RequirePermissao('atencao_na_turma', 'ler_ficha')
-  @Header('Cache-Control', 'no-store')
```

```mutacao
arquivo: apps/api/src/atividade/atencao/atencao.controller.ts
teste: apps/api/src/atividade/atencao/atencao-isolamento.int.test.ts › ficha: o :id e o :alunoId malformados
-  readFicha(@Param('id', IdPipe) turmaId: string, @Param('alunoId', IdPipe) alunoId: string): Promise<FichaDoAlunoResponse> {
+  readFicha(@Param('id') turmaId: string, @Param('alunoId', IdPipe) alunoId: string): Promise<FichaDoAlunoResponse> {
```

```mutacao
arquivo: apps/api/src/atividade/atencao/atencao.controller.ts
teste: apps/api/src/atividade/atencao/atencao-isolamento.int.test.ts › ficha: o :id e o :alunoId malformados
-  readFicha(@Param('id', IdPipe) turmaId: string, @Param('alunoId', IdPipe) alunoId: string): Promise<FichaDoAlunoResponse> {
+  readFicha(@Param('id', IdPipe) turmaId: string, @Param('alunoId') alunoId: string): Promise<FichaDoAlunoResponse> {
```

```mutacao
arquivo: packages/core/src/atividade/atencao.ts
teste: packages/core/src/atividade/atencao.test.ts › segunda chamada aplicada depois de o aluno entrar, com a original antes, não torna devida
-const foraDasSegundasChamadas = (aplicacoes: readonly AplicacaoDaAtividade[]): AplicacaoDaAtividade[] => aplicacoes.filter((aplicacao) => aplicacao.segundaChamadaDe === null)
+const foraDasSegundasChamadas = (aplicacoes: readonly AplicacaoDaAtividade[]): AplicacaoDaAtividade[] => aplicacoes.filter((aplicacao) => aplicacao.atividadeId.length > 0)
```

```mutacao
arquivo: packages/core/src/atividade/atencao.ts
teste: packages/core/src/atividade/atencao.test.ts › aplicada antes de o aluno entrar não é devida
-  return new Set(foraDasSegundasChamadas(aplicacoes).filter((aplicacao) => aplicacao.aplicadaEm.getTime() >= desde.getTime()).map((aplicacao) => aplicacao.atividadeId))
+  return new Set(foraDasSegundasChamadas(aplicacoes).filter((aplicacao) => desde.getTime() > 0).map((aplicacao) => aplicacao.atividadeId))
```

```mutacao
arquivo: packages/core/src/atividade/atencao.ts
teste: packages/core/src/atividade/atencao.test.ts › aplicada no mesmo instante em que o aluno entrou é devida
-  return new Set(foraDasSegundasChamadas(aplicacoes).filter((aplicacao) => aplicacao.aplicadaEm.getTime() >= desde.getTime()).map((aplicacao) => aplicacao.atividadeId))
+  return new Set(foraDasSegundasChamadas(aplicacoes).filter((aplicacao) => aplicacao.aplicadaEm.getTime() > desde.getTime()).map((aplicacao) => aplicacao.atividadeId))
```

```mutacao
arquivo: packages/core/src/atividade/atencao.ts
teste: packages/core/src/atividade/atencao.test.ts › aberta não é devida
-  const abertas = new Set(foraDasSegundasChamadas(aplicacoes).filter((aplicacao) => estaAberta(aplicacao.estado)).map((aplicacao) => aplicacao.atividadeId))
+  const abertas = new Set(foraDasSegundasChamadas(aplicacoes).filter((aplicacao) => !estaAberta(aplicacao.estado) && false).map((aplicacao) => aplicacao.atividadeId))
```

```mutacao
arquivo: apps/api/src/atividade/atencao/ficha.service.ts
teste: apps/api/src/atividade/atencao/ficha.int.test.ts › o limite base vencido há 20 min e a extensão do aluno de 10
-        const tentativas = await comLimiteEfetivo(tx, aplicacoes, await fatos.tentativas(ids))
+        const tentativas = (await fatos.tentativas(ids)).map((tentativa) => ({ ...tentativa, limite: null }))
```

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| `tenancy-guardian` (1ª), `privacy-guardian` (1ª), `infra-guardian` (1ª) | ler só as tentativas do aluno pedido na ficha (hoje as da turma inteira, com extensões e pulso), antes de `comLimiteEfetivo` | `TODO.md`, para a 6.0, que altera `ficha.service.ts` e `atencao.repository.ts`: a Tech Spec §4, "Fixado na 5.0", fixa hoje "as tentativas, as das aplicações do (b), como na lista", e a mudança leva essa linha junto; nada das tentativas dos colegas sai na resposta |
| `revisor-geral` (1ª) | mover `entregas`, `comLimiteEfetivo`, `habilidadeDe` e `entregaDe` para um módulo próprio de fatos e regras da atenção | `TODO.md`: não cabe em poucas linhas (arquivo novo, código movido entre dois services e os blocos de "Mutações" que apontam para ele) |
| `revisor-geral` (1ª), `infra-guardian` (1ª) | medir a ficha abaixo de 500 ms (45 alunos, 40 atividades), que a Tech Spec §12 marca como NÃO VERIFICADO | `TODO.md`, para medir na 6.0, com os tetos e as contestações, como o `infra-guardian` pede |
| `privacy-guardian` (1ª), `infra-guardian` (1ª) | os tetos com `truncada`: acima do `max` do schema, o `parse` falha em vez de cortar; a 6.0 antes de a spec ir para a `develop` | Tarefa 6.0 (6.2) |
| `privacy-guardian` (1ª) | o `docs/lgpd.md` registrar o "calculado na leitura" e o "Saiu da turma", com o nome de quem saiu visível à professora da turma | Tarefa 12.0 (12.3) |
| `conformidade-reviewer` (1ª) | a auditoria da 6.0 e da 10.0 conferir que a contestação aparece na ficha e que a tela explica cada motivo em português comum | Tarefas 6.0 e 10.0, que têm o `conformidade-reviewer` entre os revisores |
| `conformidade-reviewer` (1ª) | na tela, o rótulo de `esperando_voce` não dar a entender que já existe resultado | Tarefa 10.0 (10.2) |
| `conformidade-reviewer` (1ª) | se a ficha for um dia aberta a outro papel, rever a ausência de auditoria | Recusada como mudança agora: o revisor diz que o comentário está de acordo com a regra 20, item 10, e nenhum outro papel alcança a rota |
| `test-engineer` (3ª) | `atividadesAplicadasDesde` não tem teste de unidade próprio | Recusada: o revisor diz que ela é provada pelos testes de `atividadesDevidas` e pelo caso "só desde"; o `atencao.test.ts` não é arquivo que a tarefa altera, e os blocos de "Mutações" de `packages/core/src/atividade/atencao.ts` já caem nele |
| `tenancy-guardian` (2ª) | `AtencaoRepository.extensoes` não tem o retorno antecipado para lista vazia que `tentativas` e `lotesDoAluno` têm | `TODO.md`, para a 6.0, que altera `atencao.repository.ts` |
| `test-engineer` (4ª) | o `orderBy` de `vinculosDoAluno` não tem bloco de mutação nem motivo em "Sem bloco": provar a ordem no caso do repository, com um aluno que saiu e voltou, ou escrever por que não tem bloco | `TODO.md`, para a 6.0, que altera `atencao.repository.ts` |
| `tenancy-guardian` (2ª), `privacy-guardian` (2ª), `infra-guardian` (2ª) | ler só as tentativas do aluno pedido na ficha; a medida abaixo de 500 ms também falta. O `infra-guardian`: "Não faça os tetos da 6.0 antes delas" | `TODO.md`: as duas linhas já estão lá para a 6.0; acrescentar a elas a frase do `infra-guardian` sobre a ordem |
| `revisor-geral` (2ª) | ao mover `comLimiteEfetivo` para o módulo próprio, juntar o caso de passar `[]` para `tentativas` ao comportamento de `lotesDoAluno` sem aplicação | `TODO.md`: na linha do módulo próprio, que já está lá |
| `revisor-geral` (2ª) | `ficha.int.test.ts` ainda desestrutura `turma.alunos as [TestSessao, ...]`; os dois arquivos poderiam criar o aluno de teste do mesmo jeito que `alunoNovo` | Recusada: o revisor diz que não é urgente; é uniformidade entre testes, sem defeito |
| `test-engineer` (4ª) | as conversões duplas nos testes (`as unknown as Database`, `PAPEL_DE_REDE`): um tipo de teste próprio para o banco com logger | Recusada: o revisor diz que as duas têm justificativa, e ficam só em teste |
| `test-engineer` (4ª) | contar consultas pelo logger prende o teste à implementação; manter a primeira asserção (uma consulta na chamada normal) | Recusada como mudança: a asserção já está no caso e o revisor pede só que seja mantida |
| `privacy-guardian` (2ª) | `PAPEL_DE_REDE` não deve ser importada por código fora de `apps/api/test/` | Recusada como mudança: a Mesa conferiu que o único importador é `atencao-isolamento.int.test.ts`, um teste de `apps/api/src`; nenhum código de produção a importa |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-12-04 13:56:59 | 2026-12-04 13:58:39 | `test-engineer` | 1 | REPROVADO | a4a3d94794fdf6bcb |
| 2026-12-04 13:59:01 | 2026-12-04 13:59:19 | `test-engineer` | 2 | APROVADO | a9352f1ff8e90aa26 |
| 2026-12-05 00:51:57 | 2026-12-05 00:52:33 | `tenancy-guardian` | 1 | APROVADO | ab8c06ee11d77a1d3 |
| 2026-12-05 00:52:02 | 2026-12-05 00:52:52 | `conformidade-reviewer` | 1 | APROVADO | a7c1c81dca0837d6e |
| 2026-12-05 00:52:10 | 2026-12-05 00:53:00 | `revisor-geral` | 1 | APROVADO | add47d4e7e231bca7 |
| 2026-12-05 00:52:00 | 2026-12-05 00:53:04 | `privacy-guardian` | 1 | APROVADO | a795ad430739b5752 |
| 2026-12-05 00:52:05 | 2026-12-05 00:53:11 | `infra-guardian` | 1 | APROVADO | a0340d83f7a3b421f |
| 2026-12-05 00:52:07 | 2026-12-05 00:55:29 | `test-engineer` | 3 | APROVADO | af617f6bcf099bb73 |
| 2026-12-05 01:49:34 | 2026-12-05 01:49:53 | `tenancy-guardian` | 2 | APROVADO | a1ed71c1f4110b4a4 |
| 2026-12-05 01:49:37 | 2026-12-05 01:50:00 | `privacy-guardian` | 2 | APROVADO | a74d15f68d29a6b01 |
| 2026-12-05 01:49:41 | 2026-12-05 01:50:01 | `conformidade-reviewer` | 2 | APROVADO | a0225101e18193fb4 |
| 2026-12-05 01:49:44 | 2026-12-05 01:50:01 | `infra-guardian` | 2 | APROVADO | a0e13716c85f8b4fa |
| 2026-12-05 01:49:52 | 2026-12-05 01:50:12 | `revisor-geral` | 2 | APROVADO | a42e475bd993390f7 |
| 2026-12-05 01:49:48 | 2026-12-05 01:51:12 | `test-engineer` | 4 | APROVADO | a6f881c0592b34b1e |
