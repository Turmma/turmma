# Tarefa 7.0 — O aluno contesta uma questão marcando a alternativa que acha certa

**Funcionalidade:** correcao-e-atencao · **Depende de:** 6.0
**Subagentes obrigatórios:** `tenancy-guardian`, `conformidade-reviewer`, `infra-guardian`, `privacy-guardian`
**Porte:** grande

## Objetivo

`POST …/:id/contestacoes` grava a contestação do aluno no resultado aprovado, uma por questão: nasce `aceita` quando o
gabarito já foi corrigido para a alternativa que ele marcou, e `aberta` nos outros casos; o limite é por aluno.

## Contexto necessário

- `techspec.md` §3 (a aceita), §4 (a rota do aluno), §5 "Alcance antes de tudo", §5.5, §7c (rate limit)
- `prd.md` RF3, §10.2; regra 80, item 1
- `apps/api/src/atividade/minha-atividade/minha-atividade.controller.ts` e `.service.ts` (o alcance do aluno da F6)
- `apps/api/src/credencial/senha-provisoria.service.ts:30` (`rl:provisoria:aluno`, o balde por aluno de precedente)
- 6.0: a ordem das travas (techspec §5.1)

## Subtarefas

- [x] 7.1 — A rota: alcance do aluno antes de tudo; trava a aplicação em `for share`; exige a correção dele em lote
  `aprovada`, a questão na atividade e a alternativa diferente do gabarito do lote
- [x] 7.2 — Nasce `aceita` (com o último `gabarito_corrigido`, assinada pelo autor dele) se o efetivo difere do lote e é a alternativa marcada; senão `aberta`; `insert … on conflict do nothing`, sem linha, `JA_CONTESTADA`
- [x] 7.2a — Migration `0074`, à mão (techspec §3)
- [x] 7.3 — `rl:contestacao`, 30/min por aluno, contando as `JA_CONTESTADA`; 429
- [x] 7.4 — Testes

## Arquivos previstos

| Arquivo | Novo ou alterado |
|---|---|
| `apps/api/src/atividade/contestacao/contestacao.controller.ts`, `apps/api/src/atividade/contestacao/contestacao.service.ts`, `apps/api/src/atividade/contestacao/contestacao.repository.ts` | novo |
| `apps/api/src/atividade/atividade.module.ts` | alterado |
| `packages/core/drizzle/0074_contestacao_aceita_pelo_autor_da_correcao.sql` | novo |
| `packages/core/drizzle/meta/_journal.json`, `correcao-e-atencao.int.test.ts` (esquema) | alterado |
| `apps/api/src/atividade/contestacao/contestacao.int.test.ts` | novo |

## Testes que provam a regra

`cenarios.md` §1 RF3 ("Aluno com resultado aprovado contesta…", "Marcando a própria alternativa…", "Lote pendente,
rejeitado…", "Questão já corrigida…", "O autor…", "O banco recusa…", "Dois alunos do mesmo laboratório…"); §2 "Aluno de outra turma… questão 9", "Aluno da
7C…", "Aluno transferido…", sem ano em curso (`POST …/contestacoes`), repository; §3 "Contestar duas vezes", "Contestar ×
corrigir a mesma questão".

| Cenário | Tipo | O que prova | O que distingue | Caso |
|---|---|---|---|---|
| contesta a 3 marcando C (gabarito B) | integração | 201, `aberta`; a segunda, marcando D, `JA_CONTESTADA`, a linha segue em C | outra questão do mesmo aluno passa | "contesta a questão 3 marcando a C, com o gabarito em B: 201, `aberta`, sem quem decidiu; a segunda, marcando a D, é `JA_CONTESTADA` e a linha segue em C; outra questão e outro aluno passam"; "a resposta sai com `no-store`" |
| a alternativa do gabarito, a 5, chave a mais | integração | `ENTRADA_INVALIDA`, nada gravado | gabarito do lote ≠ do artefato: a do lote recusa, a do artefato passa | "a alternativa do gabarito, a alternativa fora de A a D, a questão que a atividade não tem e a chave a mais: `ENTRADA_INVALIDA`, nada gravado"; "o gabarito do lote difere do artefato: a alternativa do lote é recusada, e a do artefato passa" |
| lote pendente, rejeitado, sem lote | integração | `NAO_ENCONTRADO`, sem linha | o aluno tem correção nos três | "com o lote pendente, rejeitado ou sem lote: `NAO_ENCONTRADO`, sem linha, mesmo com o aluno tendo outro resultado aprovado" |
| já corrigida, pendente | integração | a que marca o efetivo: `aceita`, do último registro, assinada pelo autor; a outra, `aberta` | B → D → C, dois autores | "a que marca o gabarito que vale nasce `aceita`, ligada ao último registro da questão e assinada pelo autor dele; as outras nascem `abertas`" |
| autor eliminado | integração | nasce `aceita`, assinada por ele | — | "o autor do último registro foi eliminado: nasce `aceita` mesmo assim, assinada por ele" |
| o gatilho da aceita | integração | outro autor: 23514; o autor eliminado passa | o update que troca só o `gabarito_corrigido_id` | `correcao-e-atencao.int.test.ts`: "a aceita é assinada por quem fez a correção ligada, desde a 0074: outro professor da escola, o registro de outro autor e a troca só do registro dão 23514; quem corrigiu passa"; "o autor da correção que saiu do cadastro continua assinando a aceita, desde a 0074; a recusada assinada por ele, não" |
| limite por aluno | integração | 30 de cada um de dois alunos no mesmo IP passam; a 31ª do mesmo aluno, 429; outra rota não conta | as `JA_CONTESTADA` contam | "30 de cada um de dois alunos no mesmo IP passam, contando as `JA_CONTESTADA`; a 31ª do mesmo aluno é 429; outra rota não conta" |
| quem está de fora | integração | `NAO_ENCONTRADO` com a questão 9 e com a alternativa do gabarito do lote | o aluno da 7C com a mesma atividade aberta; o transferido | "quem está de fora recebe `NAO_ENCONTRADO` com a questão que não existe e com a alternativa do gabarito do lote, e nada se grava"; "o aluno transferido de turma, com a correção na antiga, recebe `NAO_ENCONTRADO` com a alternativa do gabarito do lote e com a outra" |
| sem ano em curso | integração | `NAO_ENCONTRADO`, nada gravado | — | "a escola sem ano em curso: `NAO_ENCONTRADO`, e nada se grava" |
| repository com ids da B | integração | vazio | escola e ano trocados, cada um | "no repository, os ids da escola B no contexto da A, ou com só a escola ou só o ano trocado, não acham nem gravam; no contexto da dona, acham e gravam" |
| contestar duas vezes, ao mesmo tempo | integração | uma linha; o outro `JA_CONTESTADA` | `WriteBlockTrigger` no insert | "contestar duas vezes ao mesmo tempo: uma linha, a primeira; a outra, `JA_CONTESTADA`" |
| contestar × corrigir | integração | as duas ordens da §3 | a correção presa **depois** do `update` que aceita (`WriteBlockTrigger` na auditoria `gabarito.corrigido`) | "contestar × corrigir, a correção primeiro: a contestação espera a aplicação; a que marca a alternativa nova nasce `aceita`, ligada à correção, e a outra, `aberta`"; "contestar × corrigir, a contestação primeiro: a correção espera a aplicação e aceita a que marcou a alternativa nova" |
| log | integração | só ids na linha nova | — | "contestar criada e aceita não escreve linha; a repetida e a recusada escrevem só o erro, com ids: nem nome, nem título, nem a alternativa" |

## Como testar

- Alcance do aluno e transferido: `correcao.int.test.ts › aluno transferido`
- Limite: `apps/api/test/sala-rate-limits.int.test.ts › L4, em paralelo…` e `apps/api/test/senha-provisoria.int.test.ts`
- Travas: `WriteBlockTrigger`, `esperarNaTrava` (`apps/api/test/`)
- O gabarito corrigido: a rota da 6.0
- O gatilho: `correcao-e-atencao.int.test.ts › quem decide é professor ou coordenação…`; modelo, a `0073`
- Eliminar: `ciclo-de-vida.int.test.ts › isolamento: a eliminação…`
- `npx vitest run --project integracao apps/api/src/atividade/contestacao/contestacao.int.test.ts`

## Autoconferência

As treze perguntas do modelo (`.claude/skills/criar-tasks/task-template.md`), uma linha cada:

1. Mutações: um bloco por cláusula, na seção própria, com os motivos do que não se isola.
2. Escopo: o repository novo só insere, com escola, ano e aluno do contexto; as leituras são as de `MinhaAtividadeRepository` e `GabaritoRepository`, já escopadas.
3. Alcance antes do valor: `diagnostico` responde antes de qualquer conferência de questão e alternativa; quem está de fora tem caso com a questão que não existe e com a alternativa do lote.
4. Dado pessoal: nenhum campo novo; a resposta é o `contestacaoDoAlunoSchema`, estrito, sem quem decidiu; nenhuma linha de log nova.
5. Nota e IA: a rota não grava nota nem chama modelo; a aceita é assinada pela pessoa que corrigiu o gabarito.
6. Auditoria: criar contestação não é ato auditado (techspec §7); a correção que aceita já é (`gabarito.corrigido`).
7. Limite: balde por aluno no Redis, nunca por IP; a `JA_CONTESTADA` conta.
8. Migration: só troca gatilhos, com `lock_timeout`; o código da 6.0 grava a aceita assinada por quem corrigiu e continua passando.
9. Tela: a tarefa não tem tela.
10. Corridas: o clique duplo com o gatilho no `insert`; contestar × corrigir nas duas ordens; os padrões de espera não contêm `for share` nem `on conflict`.
11. Isolamento: no repository, os ids são da B, e a escola e o ano se trocam um de cada vez.
12. Guardiões: alcance e escopo (tenancy), autor humano e aluno sem quem decidiu (conformidade), limite, concorrência e migration (infra); as linhas de `achados/indice.md` da 1.0, 6.0 e 9.0 não pedem nada desta rota. A célula `minha_atividade.contestar` da rota é protegida pelo `packages/shared/src/permissao/matriz.test.ts` (1.0): trocá-la não apareceria pela rota, porque o alcance do aluno no service responde `NAO_ENCONTRADO` a professor e coordenação de qualquer jeito; tirar o `@RequirePermissao` derruba o boot (`permissao-boot-check.ts`).
13. Medida: nenhum número da spec depende desta tarefa.

## Fora do escopo desta tarefa

Recusar e a `situacao` (8.0); a tela (12.0).

## Divergências resolvidas nesta tarefa

| Divergência | Motivo | Onde está na spec (`techspec.md` §, id do `cenarios.md`, documento da seção 11) |
|---|---|---|
| A contestação que nasce `aceita` grava em `decidida_por` o `corrigido_por` do último `gabarito_corrigido` da questão, nunca o usuário da sessão nem o professor da turma, também com o autor eliminado; a migration `0074` limita o gatilho de equipe à recusada e cria o `contestacao_de_questao_aceita_pelo_autor_da_correcao` (bloqueio `.processo/ordens/bloqueio-7.md`, alternativa A) | O gatilho da `0073` recusaria a aceita assinada por quem já saiu do cadastro, e a sessão é a do aluno | `techspec.md` §3 ("A aceita assina com o autor da correção") e §5.5; `cenarios.md` RF3 ("O autor do último `gabarito_corrigido`…" e "O banco recusa a aceita…"); `docs/modelo-de-dados.md` |
| No caso "sem lote" não há correção do aluno naquela aplicação; os três casos dão a ele um resultado aprovado em outra atividade, e no pendente e no rejeitado ele tem a correção | A linha da tabela de testes pedia correção nos três, e a correção pertence a um lote | `cenarios.md` RF3 ("Lote pendente, rejeitado ou sem lote") |

## Mutações

--faltando: 3 linhas (34 blocos, 7 motivos)

As três linhas que o `--faltando` ainda lista são o `DROP TRIGGER` e o `CREATE FUNCTION` da `0074` e o `if (token === undefined)` do guard, cada uma com o motivo abaixo (a linha de um termo só sai da lista com bloco).

Sem bloco, com o motivo (cada termo em crase, como o `--faltando` o procura):

- `!anonima`, no guard: a rota é autenticada; `anonima` só vale em rota pública, que não leva o decorator, e o termo repete o dos outros baldes.
- `if (token === undefined) throw new DomainException(ErrorCode.NAO_AUTENTICADO)`: numa rota autenticada o token já foi exigido antes; a linha estreita o tipo, como nos outros baldes.
- `DROP TRIGGER "contestacao_de_questao_decidida_por_da_equipe" ON "contestacao_de_questao";--> statement-breakpoint`: sem ela o `CREATE` do mesmo nome falha, a migration não aplica e nenhum caso roda.
- `CREATE FUNCTION "exigir_autor_da_correcao_na_aceita"() RETURNS trigger LANGUAGE plpgsql AS $$`: sem a função o gatilho não se cria; cada condição dela tem bloco, salvo as do motivo seguinte.
- `g."escola_id" = NEW."escola_id"` e `g."ano_letivo_id" = NEW."ano_letivo_id"`, na função: a FK `contestacao_de_questao_gabarito_corrigido_fk` é composta com a escola e o ano e recusa antes; nenhum dado semeável distingue. Repetem o escopo (regra 10, item 3).
- `"escola_id", "ano_letivo_id"`, no `UPDATE OF` do gatilho novo: trocar só a escola ou só o ano da linha viola antes a FK da tentativa e a do gabarito.
- `NEW."decidida_por" IS NOT NULL`, no `WHEN` do gatilho de equipe recriado: vem da `0073`, e a própria `exigir_equipe_da_escola` sai sem erro com o autor nulo; tirar o termo não muda resultado nenhum.

```mutacao
arquivo: apps/api/src/atividade/contestacao/contestacao.service.ts
teste: apps/api/src/atividade/contestacao/contestacao.int.test.ts › contestar × corrigir, a correção primeiro: a contestação espera a aplicação; a que marca a alternativa nova nasce `aceita`, ligada à correção, e a outra, `aberta`
falha: expect(emCurso.respondeu).toBe(false)
-       await atividades.lockParaGravar(atividadeAplicadaId)
+       await atividades.leitura(atividadeAplicadaId)
```

```mutacao
arquivo: apps/api/src/atividade/contestacao/contestacao.service.ts
teste: apps/api/src/atividade/contestacao/contestacao.int.test.ts › contestar × corrigir, a contestação primeiro: a correção espera a aplicação e aceita a que marcou a alternativa nova
falha: expect(emCurso.respondeu).toBe(false)
-       await atividades.lockParaGravar(atividadeAplicadaId)
+       await atividades.leitura(atividadeAplicadaId)
```

```mutacao
arquivo: apps/api/src/atividade/contestacao/contestacao.service.ts
teste: apps/api/src/atividade/contestacao/contestacao.int.test.ts › com o lote pendente, rejeitado ou sem lote: `NAO_ENCONTRADO`, sem linha, mesmo com o aluno tendo outro resultado aprovado
-       if (diagnostico === undefined) throw new DomainException(ErrorCode.NAO_ENCONTRADO)
```

```mutacao
arquivo: apps/api/src/atividade/contestacao/contestacao.service.ts
teste: apps/api/src/atividade/contestacao/contestacao.int.test.ts › a alternativa do gabarito, a alternativa fora de A a D, a questão que a atividade não tem e a chave a mais: `ENTRADA_INVALIDA`, nada gravado
-       if (doLote === undefined || doLote === alternativa) throw new DomainException(ErrorCode.ENTRADA_INVALIDA)
+       if (doLote === alternativa) throw new DomainException(ErrorCode.ENTRADA_INVALIDA)
```

```mutacao
arquivo: apps/api/src/atividade/contestacao/contestacao.service.ts
teste: apps/api/src/atividade/contestacao/contestacao.int.test.ts › a alternativa do gabarito, a alternativa fora de A a D, a questão que a atividade não tem e a chave a mais: `ENTRADA_INVALIDA`, nada gravado
-       if (doLote === undefined || doLote === alternativa) throw new DomainException(ErrorCode.ENTRADA_INVALIDA)
+       if (doLote === undefined) throw new DomainException(ErrorCode.ENTRADA_INVALIDA)
```

```mutacao
arquivo: apps/api/src/atividade/contestacao/contestacao.service.ts
teste: apps/api/src/atividade/contestacao/contestacao.int.test.ts › o gabarito do lote difere do artefato: a alternativa do lote é recusada, e a do artefato passa
-       const doLote = gabaritoDoLote(diagnostico.gabarito, gabaritoDoArtefato(questoes))[questao - 1]
+       const doLote = gabaritoDoArtefato(questoes)[questao - 1]
```

```mutacao
arquivo: apps/api/src/atividade/contestacao/contestacao.service.ts
teste: apps/api/src/atividade/contestacao/contestacao.int.test.ts › a que marca o gabarito que vale nasce `aceita`, ligada ao último registro da questão e assinada pelo autor dele; as outras nascem `abertas`
-       const vale = gabaritoEfetivo(gabaritoDoArtefato(questoes), registros)[questao - 1]
+       const vale = gabaritoDoArtefato(questoes)[questao - 1]
```

```mutacao
arquivo: apps/api/src/atividade/contestacao/contestacao.service.ts
teste: apps/api/src/atividade/contestacao/contestacao.int.test.ts › a que marca o gabarito que vale nasce `aceita`, ligada ao último registro da questão e assinada pelo autor dele; as outras nascem `abertas`
-       const aceitaPela = vale === alternativa ? ultimaCorrecaoDaQuestao(registros, questao, alternativa) : undefined
+       const aceitaPela = ultimaCorrecaoDaQuestao(registros, questao, alternativa)
```

```mutacao
arquivo: apps/api/src/atividade/contestacao/contestacao.service.ts
teste: apps/api/src/atividade/contestacao/contestacao.int.test.ts › a que marca o gabarito que vale nasce `aceita`, ligada ao último registro da questão e assinada pelo autor dele; as outras nascem `abertas`
-       const aceitaPela = vale === alternativa ? ultimaCorrecaoDaQuestao(registros, questao, alternativa) : undefined
+       const aceitaPela = vale === alternativa ? registros.at(-1) : undefined
```

```mutacao
arquivo: apps/api/src/atividade/contestacao/contestacao.service.ts
teste: apps/api/src/atividade/contestacao/contestacao.int.test.ts › a que marca o gabarito que vale nasce `aceita`, ligada ao último registro da questão e assinada pelo autor dele; as outras nascem `abertas`
-       const gravada = await new ContestacaoRepository(tx).save({ atividadeAplicadaId, questao, alternativa, ...(aceitaPela === undefined ? {} : { aceitaPela }) })
+       const gravada = await new ContestacaoRepository(tx).save({ atividadeAplicadaId, questao, alternativa })
```

```mutacao
arquivo: apps/api/src/atividade/contestacao/contestacao.service.ts
teste: apps/api/src/atividade/contestacao/contestacao.int.test.ts › contesta a questão 3 marcando a C, com o gabarito em B: 201, `aberta`, sem quem decidiu; a segunda, marcando a D, é `JA_CONTESTADA` e a linha segue em C; outra questão e outro aluno passam
-       if (gravada === undefined) throw new DomainException(ErrorCode.JA_CONTESTADA)
```

```mutacao
arquivo: apps/api/src/atividade/contestacao/contestacao.service.ts
teste: apps/api/src/atividade/contestacao/contestacao.int.test.ts › a que marca o gabarito que vale nasce `aceita`, ligada ao último registro da questão e assinada pelo autor dele; as outras nascem `abertas`
-         situacao: gravada.estado === 'aceita' ? 'aceita_esperando' : 'aberta',
+         situacao: 'aberta',
```

```mutacao
arquivo: apps/api/src/atividade/contestacao/contestacao.service.ts
teste: apps/api/src/atividade/contestacao/contestacao.int.test.ts › contesta a questão 3 marcando a C, com o gabarito em B: 201, `aberta`, sem quem decidiu; a segunda, marcando a D, é `JA_CONTESTADA` e a linha segue em C; outra questão e outro aluno passam
-         situacao: gravada.estado === 'aceita' ? 'aceita_esperando' : 'aberta',
+         situacao: 'aceita_esperando',
```

```mutacao
arquivo: apps/api/src/atividade/contestacao/contestacao.service.ts
teste: apps/api/src/atividade/contestacao/contestacao.int.test.ts › a que marca o gabarito que vale nasce `aceita`, ligada ao último registro da questão e assinada pelo autor dele; as outras nascem `abertas`
-         decididaEm: gravada.decididaEm?.toISOString() ?? null,
+         decididaEm: null,
```

```mutacao
arquivo: apps/api/src/atividade/contestacao/contestacao.repository.ts
teste: apps/api/src/atividade/contestacao/contestacao.int.test.ts › a que marca o gabarito que vale nasce `aceita`, ligada ao último registro da questão e assinada pelo autor dele; as outras nascem `abertas`
-         ...(aceitaPela === undefined ? {} : { estado: 'aceita' as const, gabaritoCorrigidoId: aceitaPela.id, decididaPor: aceitaPela.corrigidoPor, decididaEm: sql`now()` }),
```

```mutacao
arquivo: apps/api/src/atividade/contestacao/contestacao.repository.ts
teste: apps/api/src/atividade/contestacao/contestacao.int.test.ts › o autor do último registro foi eliminado: nasce `aceita` mesmo assim, assinada por ele
-         ...(aceitaPela === undefined ? {} : { estado: 'aceita' as const, gabaritoCorrigidoId: aceitaPela.id, decididaPor: aceitaPela.corrigidoPor, decididaEm: sql`now()` }),
+         ...(aceitaPela === undefined ? {} : { estado: 'aceita' as const, gabaritoCorrigidoId: aceitaPela.id, decididaPor: requestSessao().usuarioId, decididaEm: sql`now()` }),
```

```mutacao
arquivo: apps/api/src/atividade/contestacao/contestacao.repository.ts
teste: apps/api/src/atividade/contestacao/contestacao.int.test.ts › contestar duas vezes ao mesmo tempo: uma linha, a primeira; a outra, `JA_CONTESTADA`
-       .onConflictDoNothing({ target: [contestacaoDeQuestao.escolaId, contestacaoDeQuestao.atividadeAplicadaId, contestacaoDeQuestao.alunoId, contestacaoDeQuestao.questao] })
```

```mutacao
arquivo: apps/api/src/atividade/contestacao/contestacao.controller.ts
teste: apps/api/src/atividade/contestacao/contestacao.int.test.ts › a alternativa do gabarito, a alternativa fora de A a D, a questão que a atividade não tem e a chave a mais: `ENTRADA_INVALIDA`, nada gravado
-   contestar(@Param('id', IdPipe) id: string, @Body(new ZodValidationPipe(contestarQuestaoRequestSchema)) pedido: ContestarQuestaoRequest): Promise<ContestacaoDoAluno> {
+   contestar(@Param('id', IdPipe) id: string, @Body() pedido: ContestarQuestaoRequest): Promise<ContestacaoDoAluno> {
```

```mutacao
arquivo: apps/api/src/atividade/contestacao/contestacao.controller.ts
teste: apps/api/src/atividade/contestacao/contestacao.int.test.ts › 30 de cada um de dois alunos no mesmo IP passam, contando as `JA_CONTESTADA`; a 31ª do mesmo aluno é 429; outra rota não conta
-   @ContestacaoRateLimit()
```

```mutacao
arquivo: apps/api/src/atividade/contestacao/contestacao.controller.ts
teste: apps/api/src/atividade/contestacao/contestacao.int.test.ts › a resposta sai com `no-store`
-   @Header('Cache-Control', 'no-store')
```

```mutacao
arquivo: packages/core/src/rate-limit/contestacao-rate-limit.decorator.ts
teste: apps/api/src/atividade/contestacao/contestacao.int.test.ts › 30 de cada um de dois alunos no mesmo IP passam, contando as `JA_CONTESTADA`; a 31ª do mesmo aluno é 429; outra rota não conta
-   return SetMetadata(CONTESTACAO_RATE_LIMIT_KEY, true)
+   return SetMetadata(CONTESTACAO_RATE_LIMIT_KEY, false)
```

```mutacao
arquivo: packages/core/src/rate-limit/rate-limit.guard.ts
teste: apps/api/src/atividade/contestacao/contestacao.int.test.ts › 30 de cada um de dois alunos no mesmo IP passam, contando as `JA_CONTESTADA`; a 31ª do mesmo aluno é 429; outra rota não conta
-     if (!anonima && this.reflector.getAllAndOverride<boolean | undefined>(CONTESTACAO_RATE_LIMIT_KEY, alvos) === true) {
+     if (!anonima) {
```

```mutacao
arquivo: packages/core/src/rate-limit/rate-limit.guard.ts
teste: apps/api/src/atividade/contestacao/contestacao.int.test.ts › 30 de cada um de dois alunos no mesmo IP passam, contando as `JA_CONTESTADA`; a 31ª do mesmo aluno é 429; outra rota não conta
        const daContestacao = await this.limitador.consumeDaContestacao(token.usuarioId)
-       if (!daContestacao.aceita) {
+       if (false) {
```

```mutacao
arquivo: packages/core/src/rate-limit/rate-limiter.ts
teste: apps/api/src/atividade/contestacao/contestacao.int.test.ts › 30 de cada um de dois alunos no mesmo IP passam, contando as `JA_CONTESTADA`; a 31ª do mesmo aluno é 429; outra rota não conta
-     return this.#consumeUmaChave(this.#contestacao, usuarioId)
+     return this.#consumeUmaChave(this.#contestacao, 'todos')
```

```mutacao
arquivo: packages/core/src/rate-limit/rate-limiter.ts
teste: apps/api/src/atividade/contestacao/contestacao.int.test.ts › 30 de cada um de dois alunos no mesmo IP passam, contando as `JA_CONTESTADA`; a 31ª do mesmo aluno é 429; outra rota não conta
-     this.#contestacao = createLimite(cliente, PREFIXO_LIMITE_CONTESTACAO, LIMITE_DA_CONTESTACAO_POR_MINUTO, config.instancias)
+     this.#contestacao = createLimite(cliente, PREFIXO_LIMITE_CONTESTACAO, LIMITE_DA_CONTESTACAO_POR_MINUTO + 1, config.instancias)
```

```mutacao
arquivo: packages/core/drizzle/0074_contestacao_aceita_pelo_autor_da_correcao.sql
teste: packages/core/src/db/schema/correcao-e-atencao.int.test.ts › o autor da correção que saiu do cadastro continua assinando a aceita, desde a 0074; a recusada assinada por ele, não
-   FOR EACH ROW WHEN (NEW."decidida_por" IS NOT NULL AND NEW."gabarito_corrigido_id" IS NULL)
+   FOR EACH ROW WHEN (NEW."decidida_por" IS NOT NULL)
```

```mutacao
arquivo: packages/core/drizzle/0074_contestacao_aceita_pelo_autor_da_correcao.sql
teste: packages/core/src/db/schema/correcao-e-atencao.int.test.ts › quem decide é professor ou coordenação da escola: o aluno e a pessoa de outra escola são recusados, e a aberta, sem autor, passa
- CREATE CONSTRAINT TRIGGER "contestacao_de_questao_decidida_por_da_equipe" AFTER INSERT OR UPDATE OF "escola_id", "decidida_por" ON "contestacao_de_questao"
-   FOR EACH ROW WHEN (NEW."decidida_por" IS NOT NULL AND NEW."gabarito_corrigido_id" IS NULL)
-   EXECUTE FUNCTION "exigir_equipe_da_escola"('decidida_por', 'contestacao_de_questao_decidida_por_da_escola_fk');--> statement-breakpoint
```

```mutacao
arquivo: packages/core/drizzle/0074_contestacao_aceita_pelo_autor_da_correcao.sql
teste: packages/core/src/db/schema/correcao-e-atencao.int.test.ts › a aceita é assinada por quem fez a correção ligada, desde a 0074: outro professor da escola, o registro de outro autor e a troca só do registro dão 23514; quem corrigiu passa
-       AND g."id" = NEW."gabarito_corrigido_id"
```

```mutacao
arquivo: packages/core/drizzle/0074_contestacao_aceita_pelo_autor_da_correcao.sql
teste: packages/core/src/db/schema/correcao-e-atencao.int.test.ts › a aceita é assinada por quem fez a correção ligada, desde a 0074: outro professor da escola, o registro de outro autor e a troca só do registro dão 23514; quem corrigiu passa
        AND g."id" = NEW."gabarito_corrigido_id"
-       AND g."corrigido_por" = NEW."decidida_por";
+       ;
```

```mutacao
arquivo: packages/core/drizzle/0074_contestacao_aceita_pelo_autor_da_correcao.sql
teste: packages/core/src/db/schema/correcao-e-atencao.int.test.ts › a aceita é assinada por quem fez a correção ligada, desde a 0074: outro professor da escola, o registro de outro autor e a troca só do registro dão 23514; quem corrigiu passa
-   IF NOT FOUND THEN
+   IF false THEN
```

```mutacao
arquivo: packages/core/drizzle/0074_contestacao_aceita_pelo_autor_da_correcao.sql
teste: packages/core/src/db/schema/correcao-e-atencao.int.test.ts › a aceita é assinada por quem fez a correção ligada, desde a 0074: outro professor da escola, o registro de outro autor e a troca só do registro dão 23514; quem corrigiu passa
- CREATE CONSTRAINT TRIGGER "contestacao_de_questao_aceita_pelo_autor_da_correcao" AFTER INSERT OR UPDATE OF "escola_id", "ano_letivo_id", "decidida_por", "gabarito_corrigido_id" ON "contestacao_de_questao"
+ CREATE CONSTRAINT TRIGGER "contestacao_de_questao_aceita_pelo_autor_da_correcao" AFTER INSERT OR UPDATE OF "escola_id", "ano_letivo_id", "decidida_por" ON "contestacao_de_questao"
```

```mutacao
arquivo: packages/core/drizzle/0074_contestacao_aceita_pelo_autor_da_correcao.sql
teste: packages/core/src/db/schema/correcao-e-atencao.int.test.ts › a aceita é assinada por quem fez a correção ligada, desde a 0074: outro professor da escola, o registro de outro autor e a troca só do registro dão 23514; quem corrigiu passa
- CREATE CONSTRAINT TRIGGER "contestacao_de_questao_aceita_pelo_autor_da_correcao" AFTER INSERT OR UPDATE OF "escola_id", "ano_letivo_id", "decidida_por", "gabarito_corrigido_id" ON "contestacao_de_questao"
+ CREATE CONSTRAINT TRIGGER "contestacao_de_questao_aceita_pelo_autor_da_correcao" AFTER INSERT OR UPDATE OF "escola_id", "ano_letivo_id", "gabarito_corrigido_id" ON "contestacao_de_questao"
```

```mutacao
arquivo: packages/core/drizzle/0074_contestacao_aceita_pelo_autor_da_correcao.sql
teste: packages/core/src/db/schema/correcao-e-atencao.int.test.ts › a aceita é assinada por quem fez a correção ligada, desde a 0074: outro professor da escola, o registro de outro autor e a troca só do registro dão 23514; quem corrigiu passa
- CREATE CONSTRAINT TRIGGER "contestacao_de_questao_aceita_pelo_autor_da_correcao" AFTER INSERT OR UPDATE OF "escola_id", "ano_letivo_id", "decidida_por", "gabarito_corrigido_id" ON "contestacao_de_questao"
+ CREATE CONSTRAINT TRIGGER "contestacao_de_questao_aceita_pelo_autor_da_correcao" AFTER UPDATE OF "escola_id", "ano_letivo_id", "decidida_por", "gabarito_corrigido_id" ON "contestacao_de_questao"
```

```mutacao
arquivo: packages/core/drizzle/0074_contestacao_aceita_pelo_autor_da_correcao.sql
teste: packages/core/src/db/schema/correcao-e-atencao.int.test.ts › quem decide é professor ou coordenação da escola: o aluno e a pessoa de outra escola são recusados, e a aberta, sem autor, passa
-   FOR EACH ROW WHEN (NEW."gabarito_corrigido_id" IS NOT NULL)
+   FOR EACH ROW
```

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| tenancy-guardian (1ª) | Teste de contrato garantindo que o `GET` da correção do lote e o `meu-diagnostico` não devolvem `corrigidoPor` nem o `id` do registro | Tarefa 8.0, que altera `correcao.service.ts` e `minha-atividade.service.ts` |
| conformidade-reviewer (1ª) | Ao mostrar quem decidiu e quando uma aceita, ler o `corrigido_em` pelo `gabarito_corrigido_id`, e não o `decidida_em` | Tarefa 8.0 (e o dossiê); muda leitura que esta tarefa não tem |
| conformidade-reviewer (1ª) | Na tela do professor, apresentar a aceita automática como "aceita pela sua correção do gabarito de <data>" | Tarefa 11.0, a tela das contestações do professor |
| infra-guardian (1ª) | Teste unitário de guard para o `@ContestacaoRateLimit` | Recusada: o limite é provado pela integração desta tarefa (30 por minuto por aluno no mesmo IP, a 31ª é 429, outra rota não conta), e o test-engineer conferiu que as cláusulas novas do guard e do limitador têm bloco de mutação; o próprio revisor a chama de cobertura extra |
| infra-guardian (1ª) | Responder a `JA_CONTESTADA` repetida antes da trava, se o reenvio da tela gerar volume de verdade (12.0) | `TODO.md`, com a condição; o balde de 30 por minuto limita o peso hoje |
| privacy-guardian (1ª) | Dizer em `docs/lgpd.md` (linha da contestação) que, na aceita, `decidida_por` é o `corrigido_por` do registro ligado, e que o id continua na linha depois de o professor ser eliminado | `TODO.md`; a tarefa não toca `docs/lgpd.md`, e a regra está na `techspec.md` §3 e no `docs/modelo-de-dados.md` |
| privacy-guardian (1ª) | Registrar na AIA da correção que a aceita automática é consequência de um ato humano já auditado, e não um ato novo do professor | Tarefa 13.0 (`docs/aia/correcao-de-objetiva.md`) |
| revisor-geral (1ª) | A `situacao` da recém-gravada é montada à parte da função da §5.5; conferir se a 8.0 passa a chamar a função única | Tarefa 8.0, que já registra essa decisão no "Contexto necessário" |
| tenancy-guardian (2ª) | Confirmar que a ordem "da mais antiga para a mais nova" por `gabaritoCorrigido.id` vale (UUID v7), ou ordenar por `corrigido_em` | Recusada: o `id` de `gabarito_corrigido` nasce de `uuidv7()` (`packages/core/src/db/schema/gabarito-corrigido.ts:25`), ordenável no tempo |
| infra-guardian (2ª) | Levar `ultimaCorrecaoDaQuestao` para `packages/core/src/atividade/gabarito.ts`, junto de `gabaritoEfetivo`, se a 8.0 concentrar a regra da `situacao` | Tarefa 8.0 |
| revisor-geral, conformidade-reviewer e test-engineer (2ª) | O ramo "sem `gabarito_corrigido`, nasce `aberta` mesmo marcando o efetivo" (§5.5) não tem cenário nem teste próprio: escrever na §5.5 que é defensivo, ou, se o estado puder acontecer, pôr a linha no `cenarios.md` e o teste | `TODO.md` (dono: quem implementar a 8.0); o test-engineer conferiu que o estado não acontece com o modelo de dados de hoje, e a restrição `contestacao_de_questao_aceita_com_gabarito` impede o pior caso no banco |
| revisor-geral (2ª) | O comentário do passo 4 em `contestacao.service.ts` ainda fala só em "última correção da questão"; citar o gabarito que vale (`gabaritoEfetivo`) | Tarefa 8.0, que altera `contestacao.service.ts` |
| privacy-guardian (2ª) | Ao passar a resposta do contestar para a função única da §5.5, conferir que ela não devolve quem decidiu ao aluno | Tarefa 8.0 |
| test-engineer (2ª) | Trocar o balde real do Redis por relógio falso no teste do limite se a janela passar a deslizante ou alinhada ao relógio | Recusada: vale só para uma mudança que não existe; o revisor não viu risco de oscilar hoje |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-12-04 01:16:34 | 2026-12-04 01:17:54 | `tenancy-guardian` | 1 | APROVADO | a58d9a357b8430e77 |
| 2026-12-04 01:16:38 | 2026-12-04 01:18:03 | `conformidade-reviewer` | 1 | APROVADO | a11ad4572df306076 |
| 2026-12-04 01:16:41 | 2026-12-04 01:18:07 | `infra-guardian` | 1 | APROVADO | a06e6f023cbfc092b |
| 2026-12-04 01:16:44 | 2026-12-04 01:18:19 | `privacy-guardian` | 1 | APROVADO | a7b64af9a9c88584a |
| 2026-12-04 01:16:50 | 2026-12-04 01:18:22 | `revisor-geral` | 1 | APROVADO | ac604581b82f2a35d |
| 2026-12-04 01:16:47 | 2026-12-04 01:19:35 | `test-engineer` | 1 | APROVADO | a00334e7cd884efa1 |
| 2026-12-04 01:35:55 | 2026-12-04 01:36:16 | `tenancy-guardian` | 2 | APROVADO | ad352105cc2ef1167 |
| 2026-12-04 01:36:04 | 2026-12-04 01:36:23 | `infra-guardian` | 2 | APROVADO | ad3bf56fad9b40a9d |
| 2026-12-04 01:36:00 | 2026-12-04 01:36:27 | `conformidade-reviewer` | 2 | APROVADO | a1ca535d73bf6e54a |
| 2026-12-04 01:36:08 | 2026-12-04 01:36:33 | `privacy-guardian` | 2 | APROVADO | a3f621e5c56b824a4 |
| 2026-12-04 01:36:17 | 2026-12-04 01:36:58 | `revisor-geral` | 2 | APROVADO | a64193ba805181c7c |
| 2026-12-04 01:36:13 | 2026-12-04 01:37:16 | `test-engineer` | 2 | APROVADO | a470a1b68c21772fb |
