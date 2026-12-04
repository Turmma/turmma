# Tarefa 8.0 — O professor lista e recusa com justificativa, e o aluno lê a situação da contestação

**Funcionalidade:** correcao-e-atencao · **Depende de:** 7.0, 9.0
**Subagentes obrigatórios:** `tenancy-guardian`, `privacy-guardian`, `conformidade-reviewer`, `infra-guardian`
**Porte:** grande

## Objetivo

O professor lê as contestações da aplicação e recusa a aberta com justificativa; o lote e a lista da turma trazem as
abertas; o aluno lê, no `meu-diagnostico`, a contestação dele com a `situacao` calculada no servidor, sem quem decidiu.

## Contexto necessário

- `techspec.md` §4 (`GET …/contestacoes`, `recusar`, `meu-diagnostico`, a lista da turma), §5.5 (`situacao`), §5.6, §7
- `prd.md` RF4, §8 (o aluno não vê quem decidiu)
- `apps/api/src/atividade/minha-atividade/minha-atividade.service.ts` (o `meu-diagnostico`; a 9.0 já mexeu nele)
- `apps/api/src/atividade/correcao/correcao.service.ts` (o `GET …/correcao`)
- 7.0: `apps/api/src/atividade/contestacao/`. A resposta do `POST …/contestacoes` monta a `situacao` à mão em
  `contestacao.service.ts` (`aceita_esperando` na que nasce aceita, `aberta` na outra, os dois únicos valores de quem
  acabou de nascer): ao criar a função da §5.5, decidir se ele passa a chamá-la
- `techspec.md` §3 ("A aceita assina com o autor da correção"): a aceita semeada por SQL tem `decidida_por` = o
  `corrigido_por` do `gabarito_corrigido` ligado, senão o gatilho da `0074` a recusa (23514)

## Subtarefas

- [x] 8.1 — `GET …/contestacoes` (até 35 × 20) e `POST /v1/contestacoes/:id/recusar` (`update … where estado = 'aberta'`;
  sem linha, `CONTESTACAO_JA_DECIDIDA`; auditoria `contestacao.recusada`, só ids), alcance antes de tudo
- [x] 8.2 — As abertas por questão no `GET …/correcao` e a contagem na lista da turma, só da aplicação, só `aberta`
- [x] 8.3 — `situacao` (função pura da §5.5) e a contestação do aluno no `meu-diagnostico`, com `criada_em` e `decidida_em`
- [x] 8.4 — Testes

## Arquivos previstos

| Arquivo | Novo ou alterado |
|---|---|
| `apps/api/src/atividade/contestacao/contestacao.controller.ts`, `apps/api/src/atividade/contestacao/contestacao.service.ts`, `apps/api/src/atividade/contestacao/contestacao.repository.ts` | alterado |
| `packages/core/src/atividade/situacao-da-contestacao.ts`, `packages/core/src/atividade/situacao-da-contestacao.test.ts` | novo |
| `packages/core/src/index.ts`, `packages/core/src/auditoria/acoes.ts` | alterado |
| `apps/api/src/atividade/correcao/correcao.service.ts`, `apps/api/src/atividade/atividade-aplicada/atividade-aplicada.repository.ts` | alterado |
| `apps/api/src/atividade/minha-atividade/minha-atividade.service.ts` | alterado |
| `apps/api/src/atividade/contestacao/recusa.int.test.ts` | novo |

## Testes que provam a regra

`cenarios.md` §1 RF3 ("A `situacao` de uma aceita…", "A recusada que marcou C…"); RF4 ("O professor lista…",
"Justificativa vazia…", "Recusar a aceita…", "As abertas por questão…", "A auditoria `contestacao.recusada`…"); §2 "Professor
de B…", vínculo encerrado, outra disciplina e aluno (`GET …/contestacoes`, `recusar`), sem ano em curso, "Coordenação em
`GET …/contestacoes`…", repository; §3 "Corrigir × recusar", "Recusar × corrigir a questão".

| Cenário | Tipo | O que prova | O que distingue | Caso |
|---|---|---|---|---|
| a `situacao`, cada valor | unidade | os seis valores pela alternativa contra o lote vigente e o efetivo | os casos A → B → C pendente, C → D pendente e reaprovado, C → B | `situacao-da-contestacao.test.ts`: `aceita, A para B aprovado e B para C pendente`; `aceita, C para D pendente: nada novo antes da reaprovação`; `aceita, C para B reaprovado, de volta ao que era`; `recusada, corrigida para C e reaprovada` |
| a `situacao` na rota | integração | a do aluno nos casos da linha "A `situacao`…" | rejeitado e função suspensa dão `aceita_esperando` | `recusa.int.test.ts`: `a aceita de C: pendente e rejeitado dão aceita_esperando; reaprovado, aceita_valendo; C para D pendente segue aceita_valendo; C para D reaprovado, aceita_corrigida_de_novo`; `a aceita de C com o gabarito corrigido de volta para B e reaprovado é aceita_corrigida_de_novo`; `com A para B aprovado e B para C pendente, a que marcou C é aceita_esperando`; `com a função suspensa, a aceita é aceita_esperando` |
| a recusada que vira certa | integração | `recusada`, depois `recusada_e_corrigida`; no banco segue `recusada` | — | `a recusada que marcou C, com o gabarito corrigido para C: pendente, segue recusada; reaprovado, recusada_e_corrigida; no banco continua recusada` |
| o professor lista e recusa | integração | nome, questão, alternativa, estado; recusa com 8 a 500 | o aluno lê estado e justificativa, sem `decidida_por` | `lista as da aplicação com o nome, a questão, a alternativa e o estado, as abertas primeiro; recusa com justificativa, e cada aluno lê só as dele daquela atividade, sem quem decidiu`; `a contestação do aluno transferido de turma depois de contestar continua na lista da professora da turma em que fez a prova, que a recusa; ele já não lê o diagnóstico dela`; `a lista e a recusa saem com no-store`; `a correção e o diagnóstico não levam o id de quem corrigiu o gabarito nem o do registro`; `com mais contestações que o teto, a lista responde com 700, todas as abertas entre elas` |
| justificativa vazia, 7, 501 | integração | `ENTRADA_INVALIDA` | 8 e 500 passam | `a justificativa vazia, de 7 ou de 501 caracteres é ENTRADA_INVALIDA e nada muda; a de 8 e a de 500 passam` |
| recusar a aceita ou a recusada | integração | `CONTESTACAO_JA_DECIDIDA`; estado e justificativa originais intactos | — | `recusar a aceita ou a já recusada é CONTESTACAO_JA_DECIDIDA, e o estado e a justificativa de antes ficam`; `duas recusas ao mesmo tempo: a primeira grava, a outra espera e é CONTESTACAO_JA_DECIDIDA, com uma auditoria só` |
| abertas no lote e na lista | integração | só da aplicação, só `aberta` | uma aceita e uma de outra aplicação | `o lote conta por questão e a lista da turma conta o total, só as abertas e só as daquela aplicação`; `o EXPLAIN da lista, das abertas por questão e da contagem na lista da turma desce por índice da contestação que começa pela escola e pela aplicação` |
| auditoria e log | integração | só ids; a justificativa fora dos dois | uma justificativa com nome de aluno | `a recusa grava a auditoria contestacao.recusada só com ids, e a justificativa com nome de aluno não vai à auditoria nem ao log`; `acoes.test.ts`: ``correcao-e-atencao 8.0: `contestacao.recusada` é da contestação e leva só os ids da aplicação e do aluno: nem a justificativa, nem o nome, nem a questão`` |
| quem está de fora | integração | `NAO_ENCONTRADO` no `GET …/contestacoes` e no `recusar` (a de A **já recusada**) | professor de B, vínculo encerrado, outra disciplina, aluno | `o professor de outra escola, o de vínculo encerrado na turma, o de outra disciplina e o aluno recebem NAO_ENCONTRADO na lista e na recusa da já recusada, e nada muda`; `a professora que dá Física e Química na mesma turma alcança a contestação da atividade de Química; encerrado só o vínculo de Química, o de Física não basta: NAO_ENCONTRADO` |
| coordenação e sem ano | integração | `NAO_ENCONTRADO`; nada gravado | a contestação existe e está aberta | `a coordenação não lê nem recusa uma contestação aberta: NAO_ENCONTRADO, e ela segue aberta`; `a escola sem ano em curso: NAO_ENCONTRADO na lista, na recusa, na correção e no diagnóstico, e a contestação segue aberta` |
| repository | integração | ids da B: vazio | escola e ano trocados, cada um | `no repository, com os ids da escola B no contexto da A, ou com só a escola ou só o ano trocado, nada é achado nem recusado; no contexto da dona, acha e recusa` |
| corrigir × recusar | integração | a recusa `CONTESTACAO_JA_DECIDIDA`; final `aceita` | a correção segura a contestação | `corrigir primeiro: a recusa espera a contestação que a correção segura e é CONTESTACAO_JA_DECIDIDA; o estado final é aceita` |
| recusar × corrigir | integração | a correção responde com sucesso; a recusada fica | a recusa segura a contestação (`WriteBlockTrigger`) | `recusar primeiro: a correção espera a contestação, responde com sucesso e grava o gabarito, e a recusada fica como está` |

## Como testar

- Diagnóstico do aluno: `correcao.int.test.ts › nada chega ao aluno sem aprovação › depois de aprovado, o diagnóstico existe…`
- Coordenação: `correcao.int.test.ts › desempenho da turma › a professora lê sem registro; a coordenação só com finalidade…`
- Log: `correcao.int.test.ts › rastro`; a guarda `guardas/log-sem-conteudo-montado`
- Travas: `WriteBlockTrigger` (`apps/api/test/write-block-trigger.ts`); a correção pela rota da 6.0
- A `situacao`: tabela de casos na unidade, sem banco
- `npx vitest run --project integracao apps/api/src/atividade/contestacao/recusa.int.test.ts`

## Autoconferência

As treze perguntas do modelo (`.claude/skills/criar-tasks/task-template.md`), respondidas por escrito no plano antes de codar.

## Fora do escopo desta tarefa

As telas (11.0, 12.0); a explicação (9.0).

## Divergências resolvidas nesta tarefa

| Divergência | Motivo | Onde está na spec (`techspec.md` §, id do `cenarios.md`, documento da seção 11) |
|---|---|---|
| O `GET …/contestacoes` responde no máximo 700 itens (o teto do contrato), as abertas primeiro: na turma que passe de 35 alunos, o que fica de fora é o já decidido | Nada limita a turma a 35 alunos, e 45 × 20 = 900 estouraria o contrato na resposta (500 para a professora) | `techspec.md` §4, "A lista de contestações no teto (8.0)"; `cenarios.md` §1, RF4 |
| O caso "professor de B recusa uma contestação já recusada" fica em `recusa.int.test.ts`, e não em `contestacao.int.test.ts` | O arquivo novo é o previsto pela tarefa para a recusa | `cenarios.md` §2 |

## Mutações

--faltando: 0 linhas (44 blocos, 3 motivos)

Sem bloco, com o motivo (cada termo em crase, como o `--faltando` o procura):

- `eq(usuario.escolaId, contestacaoDeQuestao.escolaId)`, na junção do nome do aluno: o aluno da linha é o da tentativa, e a FK composta da tentativa o prende à escola; nenhum dado semeável distingue. Repete o escopo (regra 10, item 3).
- `eq(atividadeAplicada.escolaId, contestacaoDeQuestao.escolaId)` e `eq(atividadeAplicada.anoLetivoId, contestacaoDeQuestao.anoLetivoId)`, na junção de `noAlcance`: a FK composta da tentativa prende a aplicação à escola e ao ano da contestação, e o `id` é único. Os termos de escola e ano do `where`, que usam o contexto, têm bloco.
- A escola e o ano correlacionados na contagem da lista da turma (`contestacoesAbertasDaAplicacao`): a aplicação da linha já vem filtrada pelo escopo, e a mesma FK impede contestação de outra escola ou de outro ano nela.

```mutacao
arquivo: packages/core/src/atividade/situacao-da-contestacao.ts
teste: packages/core/src/atividade/situacao-da-contestacao.test.ts › aberta, com o lote e o efetivo em C
-   if (estado === 'aberta') return 'aberta'
```

```mutacao
arquivo: packages/core/src/atividade/situacao-da-contestacao.ts
teste: packages/core/src/atividade/situacao-da-contestacao.test.ts › recusada, corrigida para C e reaprovada
-   if (estado === 'recusada') return noLoteVigente ? 'recusada_e_corrigida' : 'recusada'
+   if (estado === 'recusada') return 'recusada'
```

```mutacao
arquivo: packages/core/src/atividade/situacao-da-contestacao.ts
teste: packages/core/src/atividade/situacao-da-contestacao.test.ts › recusada, com o gabarito em B
-   if (estado === 'recusada') return noLoteVigente ? 'recusada_e_corrigida' : 'recusada'
+   if (estado === 'recusada') return 'recusada_e_corrigida'
```

```mutacao
arquivo: packages/core/src/atividade/situacao-da-contestacao.ts
teste: packages/core/src/atividade/situacao-da-contestacao.test.ts › recusada, com o gabarito em B
-   if (estado === 'recusada') return noLoteVigente ? 'recusada_e_corrigida' : 'recusada'
```

```mutacao
arquivo: packages/core/src/atividade/situacao-da-contestacao.ts
teste: packages/core/src/atividade/situacao-da-contestacao.test.ts › aceita, B para C reaprovado
-   if (noLoteVigente) return 'aceita_valendo'
```

```mutacao
arquivo: packages/core/src/atividade/situacao-da-contestacao.ts
teste: packages/core/src/atividade/situacao-da-contestacao.test.ts › aceita, C para B reaprovado, de volta ao que era
-   return marcada === efetivo ? 'aceita_esperando' : 'aceita_corrigida_de_novo'
+   return 'aceita_esperando'
```

```mutacao
arquivo: packages/core/src/atividade/situacao-da-contestacao.ts
teste: packages/core/src/atividade/situacao-da-contestacao.test.ts › aceita, B para C pendente, rejeitado ou com a função suspensa
-   return marcada === efetivo ? 'aceita_esperando' : 'aceita_corrigida_de_novo'
+   return 'aceita_corrigida_de_novo'
```

```mutacao
arquivo: apps/api/src/atividade/contestacao/contestacao-do-aluno.ts
teste: apps/api/src/atividade/contestacao/recusa.int.test.ts › lista as da aplicação com o nome, a questão, a alternativa e o estado, as abertas primeiro; recusa com justificativa, e cada aluno lê só as dele daquela atividade, sem quem decidiu
-     decididaEm: lida.decididaEm?.toISOString() ?? null,
+     decididaEm: null,
```

```mutacao
arquivo: apps/api/src/atividade/contestacao/contestacao.service.ts
teste: apps/api/src/atividade/contestacao/recusa.int.test.ts › lista as da aplicação com o nome, a questão, a alternativa e o estado, as abertas primeiro; recusa com justificativa, e cada aluno lê só as dele daquela atividade, sem quem decidiu
-   decididaEm: lida.decididaEm?.toISOString() ?? null,
+   decididaEm: null,
```

```mutacao
arquivo: apps/api/src/atividade/minha-atividade/minha-atividade.service.ts
teste: apps/api/src/atividade/contestacao/recusa.int.test.ts › lista as da aplicação com o nome, a questão, a alternativa e o estado, as abertas primeiro; recusa com justificativa, e cada aluno lê só as dele daquela atividade, sem quem decidiu
-           ...(contestacao === undefined ? {} : { contestacao: contestacaoParaOAluno(contestacao, gabarito, efetivo[indice]) }),
+           ...{},
```

```mutacao
arquivo: apps/api/src/atividade/minha-atividade/minha-atividade.service.ts
teste: apps/api/src/atividade/contestacao/recusa.int.test.ts › a aceita de C: pendente e rejeitado dão aceita_esperando; reaprovado, aceita_valendo; C para D pendente segue aceita_valendo; C para D reaprovado, aceita_corrigida_de_novo
-           ...(contestacao === undefined ? {} : { contestacao: contestacaoParaOAluno(contestacao, gabarito, efetivo[indice]) }),
+           ...(contestacao === undefined ? {} : { contestacao: contestacaoParaOAluno(contestacao, efetivo[indice], efetivo[indice]) }),
```

```mutacao
arquivo: apps/api/src/atividade/minha-atividade/minha-atividade.service.ts
teste: apps/api/src/atividade/contestacao/recusa.int.test.ts › a aceita de C: pendente e rejeitado dão aceita_esperando; reaprovado, aceita_valendo; C para D pendente segue aceita_valendo; C para D reaprovado, aceita_corrigida_de_novo
-           ...(contestacao === undefined ? {} : { contestacao: contestacaoParaOAluno(contestacao, gabarito, efetivo[indice]) }),
+           ...(contestacao === undefined ? {} : { contestacao: contestacaoParaOAluno(contestacao, gabarito, gabarito) }),
```

```mutacao
arquivo: apps/api/src/atividade/contestacao/contestacao.service.ts
teste: apps/api/src/atividade/contestacao/recusa.int.test.ts › o professor de outra escola, o de vínculo encerrado na turma, o de outra disciplina e o aluno recebem NAO_ENCONTRADO na lista e na recusa da já recusada, e nada muda
-     if (alvo === undefined) throw new DomainException(ErrorCode.NAO_ENCONTRADO)
+     if (alvo === undefined) return listaDeContestacoesResponseSchema.parse({ atividadeAplicadaId, contestacoes: [] })
```

```mutacao
arquivo: apps/api/src/atividade/contestacao/contestacao.service.ts
teste: apps/api/src/atividade/contestacao/recusa.int.test.ts › o professor de outra escola, o de vínculo encerrado na turma, o de outra disciplina e o aluno recebem NAO_ENCONTRADO na lista e na recusa da já recusada, e nada muda
-       if (contestacao === undefined) throw new DomainException(ErrorCode.NAO_ENCONTRADO)
+       if (contestacao === undefined) throw new DomainException(ErrorCode.CONTESTACAO_JA_DECIDIDA)
```

```mutacao
arquivo: apps/api/src/atividade/contestacao/contestacao.service.ts
teste: apps/api/src/atividade/contestacao/recusa.int.test.ts › recusar a aceita ou a já recusada é CONTESTACAO_JA_DECIDIDA, e o estado e a justificativa de antes ficam
-       if (recusa === undefined) throw new DomainException(ErrorCode.CONTESTACAO_JA_DECIDIDA)
+       if (recusa === undefined) throw new DomainException(ErrorCode.NAO_ENCONTRADO)
```

```mutacao
arquivo: apps/api/src/atividade/contestacao/contestacao.service.ts
teste: apps/api/src/atividade/contestacao/recusa.int.test.ts › a recusa grava a auditoria contestacao.recusada só com ids, e a justificativa com nome de aluno não vai à auditoria nem ao log
-       await registro.save(tx, 'contestacao.recusada', { entidadeId: contestacao.id, depois: { atividadeAplicadaId: contestacao.atividadeAplicadaId, alunoId: contestacao.alunoId } })
```

```mutacao
arquivo: apps/api/src/atividade/contestacao/contestacao.repository.ts
teste: apps/api/src/atividade/contestacao/recusa.int.test.ts › lista as da aplicação com o nome, a questão, a alternativa e o estado, as abertas primeiro; recusa com justificativa, e cada aluno lê só as dele daquela atividade, sem quem decidiu
- const alunoDaContestacao = and(eq(usuario.escolaId, contestacaoDeQuestao.escolaId), eq(usuario.id, contestacaoDeQuestao.alunoId))
+ const alunoDaContestacao = eq(usuario.escolaId, contestacaoDeQuestao.escolaId)
```

```mutacao
arquivo: apps/api/src/atividade/contestacao/contestacao.repository.ts
teste: apps/api/src/atividade/contestacao/recusa.int.test.ts › no repository, com os ids da escola B no contexto da A, ou com só a escola ou só o ano trocado, nada é achado nem recusado; no contexto da dona, acha e recusa
-     return and(eq(contestacaoDeQuestao.escolaId, requireEscolaId()), eq(contestacaoDeQuestao.anoLetivoId, requireAnoEmCurso()), eq(contestacaoDeQuestao.atividadeAplicadaId, atividadeAplicadaId))
+     return and(eq(contestacaoDeQuestao.anoLetivoId, requireAnoEmCurso()), eq(contestacaoDeQuestao.atividadeAplicadaId, atividadeAplicadaId))
```

```mutacao
arquivo: apps/api/src/atividade/contestacao/contestacao.repository.ts
teste: apps/api/src/atividade/contestacao/recusa.int.test.ts › no repository, com os ids da escola B no contexto da A, ou com só a escola ou só o ano trocado, nada é achado nem recusado; no contexto da dona, acha e recusa
-     return and(eq(contestacaoDeQuestao.escolaId, requireEscolaId()), eq(contestacaoDeQuestao.anoLetivoId, requireAnoEmCurso()), eq(contestacaoDeQuestao.atividadeAplicadaId, atividadeAplicadaId))
+     return and(eq(contestacaoDeQuestao.escolaId, requireEscolaId()), eq(contestacaoDeQuestao.atividadeAplicadaId, atividadeAplicadaId))
```

```mutacao
arquivo: apps/api/src/atividade/contestacao/contestacao.repository.ts
teste: apps/api/src/atividade/contestacao/recusa.int.test.ts › lista as da aplicação com o nome, a questão, a alternativa e o estado, as abertas primeiro; recusa com justificativa, e cada aluno lê só as dele daquela atividade, sem quem decidiu
-     return and(eq(contestacaoDeQuestao.escolaId, requireEscolaId()), eq(contestacaoDeQuestao.anoLetivoId, requireAnoEmCurso()), eq(contestacaoDeQuestao.atividadeAplicadaId, atividadeAplicadaId))
+     return and(eq(contestacaoDeQuestao.escolaId, requireEscolaId()), eq(contestacaoDeQuestao.anoLetivoId, requireAnoEmCurso()))
```

```mutacao
arquivo: apps/api/src/atividade/contestacao/contestacao.repository.ts
teste: apps/api/src/atividade/contestacao/recusa.int.test.ts › lista as da aplicação com o nome, a questão, a alternativa e o estado, as abertas primeiro; recusa com justificativa, e cada aluno lê só as dele daquela atividade, sem quem decidiu
-       .where(and(this.#daAplicacao(atividadeAplicadaId), eq(contestacaoDeQuestao.alunoId, requestSessao().usuarioId)))
+       .where(eq(contestacaoDeQuestao.alunoId, requestSessao().usuarioId))
```

```mutacao
arquivo: apps/api/src/atividade/contestacao/contestacao.repository.ts
teste: apps/api/src/atividade/contestacao/recusa.int.test.ts › lista as da aplicação com o nome, a questão, a alternativa e o estado, as abertas primeiro; recusa com justificativa, e cada aluno lê só as dele daquela atividade, sem quem decidiu
-       .where(and(this.#daAplicacao(atividadeAplicadaId), eq(contestacaoDeQuestao.alunoId, requestSessao().usuarioId)))
+       .where(this.#daAplicacao(atividadeAplicadaId))
```

```mutacao
arquivo: apps/api/src/atividade/contestacao/contestacao.repository.ts
teste: apps/api/src/atividade/contestacao/recusa.int.test.ts › lista as da aplicação com o nome, a questão, a alternativa e o estado, as abertas primeiro; recusa com justificativa, e cada aluno lê só as dele daquela atividade, sem quem decidiu
        .innerJoin(usuario, alunoDaContestacao)
-       .where(this.#daAplicacao(atividadeAplicadaId))
+       .where(undefined)
        .orderBy(sql`${contestacaoDeQuestao.estado} <> 'aberta'`, asc(contestacaoDeQuestao.questao), asc(usuario.nome), asc(contestacaoDeQuestao.id))
```

```mutacao
arquivo: apps/api/src/atividade/contestacao/contestacao.repository.ts
teste: apps/api/src/atividade/contestacao/recusa.int.test.ts › com mais contestações que o teto, a lista responde com 700, todas as abertas entre elas
-       .orderBy(sql`${contestacaoDeQuestao.estado} <> 'aberta'`, asc(contestacaoDeQuestao.questao), asc(usuario.nome), asc(contestacaoDeQuestao.id))
+       .orderBy(asc(contestacaoDeQuestao.questao), asc(usuario.nome), asc(contestacaoDeQuestao.id))
```

```mutacao
arquivo: apps/api/src/atividade/contestacao/contestacao.repository.ts
teste: apps/api/src/atividade/contestacao/recusa.int.test.ts › lista as da aplicação com o nome, a questão, a alternativa e o estado, as abertas primeiro; recusa com justificativa, e cada aluno lê só as dele daquela atividade, sem quem decidiu
-       .orderBy(sql`${contestacaoDeQuestao.estado} <> 'aberta'`, asc(contestacaoDeQuestao.questao), asc(usuario.nome), asc(contestacaoDeQuestao.id))
+       .orderBy(sql`${contestacaoDeQuestao.estado} <> 'aberta'`, asc(contestacaoDeQuestao.questao), asc(contestacaoDeQuestao.id))
```

```mutacao
arquivo: apps/api/src/atividade/contestacao/contestacao.repository.ts
teste: apps/api/src/atividade/contestacao/recusa.int.test.ts › com mais contestações que o teto, a lista responde com 700, todas as abertas entre elas
-       .limit(MAXIMO_DE_CONTESTACOES_POR_APLICACAO)
```

```mutacao
arquivo: apps/api/src/atividade/contestacao/contestacao.repository.ts
teste: apps/api/src/atividade/contestacao/recusa.int.test.ts › o lote conta por questão e a lista da turma conta o total, só as abertas e só as daquela aplicação
-       .where(and(this.#daAplicacao(atividadeAplicadaId), eq(contestacaoDeQuestao.estado, 'aberta')))
+       .where(eq(contestacaoDeQuestao.estado, 'aberta'))
```

```mutacao
arquivo: apps/api/src/atividade/contestacao/contestacao.repository.ts
teste: apps/api/src/atividade/contestacao/recusa.int.test.ts › o lote conta por questão e a lista da turma conta o total, só as abertas e só as daquela aplicação
-       .where(and(this.#daAplicacao(atividadeAplicadaId), eq(contestacaoDeQuestao.estado, 'aberta')))
+       .where(this.#daAplicacao(atividadeAplicadaId))
```

```mutacao
arquivo: apps/api/src/atividade/contestacao/contestacao.repository.ts
teste: apps/api/src/atividade/contestacao/recusa.int.test.ts › o professor de outra escola, o de vínculo encerrado na turma, o de outra disciplina e o aluno recebem NAO_ENCONTRADO na lista e na recusa da já recusada, e nada muda
-       .innerJoin(atividadeAplicada, and(eq(atividadeAplicada.escolaId, contestacaoDeQuestao.escolaId), eq(atividadeAplicada.anoLetivoId, contestacaoDeQuestao.anoLetivoId), eq(atividadeAplicada.id, contestacaoDeQuestao.atividadeAplicadaId)))
+       .innerJoin(atividadeAplicada, and(eq(atividadeAplicada.escolaId, contestacaoDeQuestao.escolaId), eq(atividadeAplicada.anoLetivoId, contestacaoDeQuestao.anoLetivoId), sql`true`))
```

```mutacao
arquivo: apps/api/src/atividade/contestacao/contestacao.repository.ts
teste: apps/api/src/atividade/contestacao/recusa.int.test.ts › no repository, com os ids da escola B no contexto da A, ou com só a escola ou só o ano trocado, nada é achado nem recusado; no contexto da dona, acha e recusa
        .where(
          and(
-           eq(contestacaoDeQuestao.escolaId, requireEscolaId()),
            eq(contestacaoDeQuestao.anoLetivoId, requireAnoEmCurso()),
            eq(contestacaoDeQuestao.id, contestacaoId),
            comVinculoConfirmadoDoProfessor(this.banco, atividadeAplicada, disciplinaDoArtefato(this.banco, atividadeAplicada)),
```

```mutacao
arquivo: apps/api/src/atividade/contestacao/contestacao.repository.ts
teste: apps/api/src/atividade/contestacao/recusa.int.test.ts › no repository, com os ids da escola B no contexto da A, ou com só a escola ou só o ano trocado, nada é achado nem recusado; no contexto da dona, acha e recusa
-           eq(contestacaoDeQuestao.anoLetivoId, requireAnoEmCurso()),
            eq(contestacaoDeQuestao.id, contestacaoId),
            comVinculoConfirmadoDoProfessor(this.banco, atividadeAplicada, disciplinaDoArtefato(this.banco, atividadeAplicada)),
```

```mutacao
arquivo: apps/api/src/atividade/contestacao/contestacao.repository.ts
teste: apps/api/src/atividade/contestacao/recusa.int.test.ts › o professor de outra escola, o de vínculo encerrado na turma, o de outra disciplina e o aluno recebem NAO_ENCONTRADO na lista e na recusa da já recusada, e nada muda
-           eq(contestacaoDeQuestao.id, contestacaoId),
            comVinculoConfirmadoDoProfessor(this.banco, atividadeAplicada, disciplinaDoArtefato(this.banco, atividadeAplicada)),
```

```mutacao
arquivo: apps/api/src/atividade/contestacao/contestacao.repository.ts
teste: apps/api/src/atividade/contestacao/recusa.int.test.ts › o professor de outra escola, o de vínculo encerrado na turma, o de outra disciplina e o aluno recebem NAO_ENCONTRADO na lista e na recusa da já recusada, e nada muda
            eq(contestacaoDeQuestao.id, contestacaoId),
-           comVinculoConfirmadoDoProfessor(this.banco, atividadeAplicada, disciplinaDoArtefato(this.banco, atividadeAplicada)),
```

```mutacao
arquivo: apps/api/src/atividade/contestacao/contestacao.repository.ts
teste: apps/api/src/atividade/contestacao/recusa.int.test.ts › no repository, com os ids da escola B no contexto da A, ou com só a escola ou só o ano trocado, nada é achado nem recusado; no contexto da dona, acha e recusa
        .where(
          and(
-           eq(contestacaoDeQuestao.escolaId, requireEscolaId()),
            eq(contestacaoDeQuestao.anoLetivoId, requireAnoEmCurso()),
            eq(contestacaoDeQuestao.id, contestacaoId),
            eq(contestacaoDeQuestao.estado, 'aberta'),
```

```mutacao
arquivo: apps/api/src/atividade/contestacao/contestacao.repository.ts
teste: apps/api/src/atividade/contestacao/recusa.int.test.ts › no repository, com os ids da escola B no contexto da A, ou com só a escola ou só o ano trocado, nada é achado nem recusado; no contexto da dona, acha e recusa
-           eq(contestacaoDeQuestao.anoLetivoId, requireAnoEmCurso()),
            eq(contestacaoDeQuestao.id, contestacaoId),
            eq(contestacaoDeQuestao.estado, 'aberta'),
```

```mutacao
arquivo: apps/api/src/atividade/contestacao/contestacao.repository.ts
teste: apps/api/src/atividade/contestacao/recusa.int.test.ts › no repository, com os ids da escola B no contexto da A, ou com só a escola ou só o ano trocado, nada é achado nem recusado; no contexto da dona, acha e recusa
-           eq(contestacaoDeQuestao.id, contestacaoId),
            eq(contestacaoDeQuestao.estado, 'aberta'),
```

```mutacao
arquivo: apps/api/src/atividade/contestacao/contestacao.repository.ts
teste: apps/api/src/atividade/contestacao/recusa.int.test.ts › recusar a aceita ou a já recusada é CONTESTACAO_JA_DECIDIDA, e o estado e a justificativa de antes ficam
            eq(contestacaoDeQuestao.id, contestacaoId),
-           eq(contestacaoDeQuestao.estado, 'aberta'),
```

```mutacao
arquivo: apps/api/src/atividade/contestacao/contestacao.repository.ts
teste: apps/api/src/atividade/contestacao/recusa.int.test.ts › corrigir primeiro: a recusa espera a contestação que a correção segura e é CONTESTACAO_JA_DECIDIDA; o estado final é aceita
            eq(contestacaoDeQuestao.id, contestacaoId),
-           eq(contestacaoDeQuestao.estado, 'aberta'),
```

```mutacao
arquivo: apps/api/src/atividade/gabarito/gabarito.repository.ts
teste: apps/api/src/atividade/contestacao/recusa.int.test.ts › recusar primeiro: a correção espera a contestação, responde com sucesso e grava o gabarito, e a recusada fica como está
            eq(contestacaoDeQuestao.alternativa, alternativa),
-           eq(contestacaoDeQuestao.estado, 'aberta'),
```

```mutacao
arquivo: apps/api/src/atividade/correcao/correcao.service.ts
teste: apps/api/src/atividade/contestacao/recusa.int.test.ts › o lote conta por questão e a lista da turma conta o total, só as abertas e só as daquela aplicação
        ...(montado.recorrecao === undefined ? {} : { recorrecao: this.#recorrecaoDaTela(montado, montado.recorrecao) }),
-       contestacoesAbertas,
+       contestacoesAbertas: [],
```

```mutacao
arquivo: apps/api/src/atividade/atividade-aplicada/atividade-aplicada.repository.ts
teste: apps/api/src/atividade/contestacao/recusa.int.test.ts › o lote conta por questão e a lista da turma conta o total, só as abertas e só as daquela aplicação
- const contestacoesAbertasDaAplicacao = sql<number>`(select count(*)::int from ${contestacaoDeQuestao} where ${contestacaoDeQuestao.escolaId} = ${atividadeAplicada.escolaId} and ${contestacaoDeQuestao.anoLetivoId} = ${atividadeAplicada.anoLetivoId} and ${contestacaoDeQuestao.atividadeAplicadaId} = ${atividadeAplicada.id} and ${contestacaoDeQuestao.estado} = 'aberta')`
+ const contestacoesAbertasDaAplicacao = sql<number>`(select count(*)::int from ${contestacaoDeQuestao} where ${contestacaoDeQuestao.escolaId} = ${atividadeAplicada.escolaId} and ${contestacaoDeQuestao.anoLetivoId} = ${atividadeAplicada.anoLetivoId} and ${contestacaoDeQuestao.estado} = 'aberta')`
```

```mutacao
arquivo: apps/api/src/atividade/atividade-aplicada/atividade-aplicada.repository.ts
teste: apps/api/src/atividade/contestacao/recusa.int.test.ts › o lote conta por questão e a lista da turma conta o total, só as abertas e só as daquela aplicação
- const contestacoesAbertasDaAplicacao = sql<number>`(select count(*)::int from ${contestacaoDeQuestao} where ${contestacaoDeQuestao.escolaId} = ${atividadeAplicada.escolaId} and ${contestacaoDeQuestao.anoLetivoId} = ${atividadeAplicada.anoLetivoId} and ${contestacaoDeQuestao.atividadeAplicadaId} = ${atividadeAplicada.id} and ${contestacaoDeQuestao.estado} = 'aberta')`
+ const contestacoesAbertasDaAplicacao = sql<number>`(select count(*)::int from ${contestacaoDeQuestao} where ${contestacaoDeQuestao.escolaId} = ${atividadeAplicada.escolaId} and ${contestacaoDeQuestao.anoLetivoId} = ${atividadeAplicada.anoLetivoId} and ${contestacaoDeQuestao.atividadeAplicadaId} = ${atividadeAplicada.id})`
```

```mutacao
arquivo: apps/api/src/atividade/atividade-aplicada/atividade-aplicada.service.ts
teste: apps/api/src/atividade/contestacao/recusa.int.test.ts › o lote conta por questão e a lista da turma conta o total, só as abertas e só as daquela aplicação
-     contestacoesAbertas: lida.contestacoesAbertas,
+     contestacoesAbertas: 0,
```

```mutacao
arquivo: apps/api/src/atividade/contestacao/contestacao.repository.ts
teste: apps/api/src/atividade/contestacao/recusa.int.test.ts › a contestação do aluno transferido de turma depois de contestar continua na lista da professora da turma em que fez a prova, que a recusa; ele já não lê o diagnóstico dela
        .innerJoin(usuario, alunoDaContestacao)
-       .where(this.#daAplicacao(atividadeAplicadaId))
+       .where(and(this.#daAplicacao(atividadeAplicadaId), sql`exists (select 1 from vinculo v join atividade_aplicada aa on aa.turma_id = v.turma_id where aa.id = ${atividadeAplicadaId} and v.usuario_id = ${contestacaoDeQuestao.alunoId} and v.estado = 'confirmado')`))
        .orderBy(sql`${contestacaoDeQuestao.estado} <> 'aberta'`, asc(contestacaoDeQuestao.questao), asc(usuario.nome), asc(contestacaoDeQuestao.id))
```

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| conformidade-reviewer (1ª) | O dossiê deve ler o `corrigido_em` pelo `gabarito_corrigido_id`, e não o `decidida_em` | `TODO.md`, linha já escrita nesta tarefa (dono: quem implementar o dossiê) |
| conformidade-reviewer e privacy-guardian (1ª) | Teto de 700 no `GET …/contestacoes`: em turma maior que 35 alunos uma recusada pode sumir da lista da professora; fechar com o Arquiteto antes do piloto | `TODO.md`, linha do teto de 700 já escrita nesta tarefa (dono: Arquiteto), com "antes do piloto" |
| infra-guardian (1ª) | Um campo `truncada` (ou o total) no `ListaDeContestacoesResponse` para a lista que corta em 700; cabe na 11.0 | `TODO.md`, na mesma linha do teto de 700: muda o contrato, e a `techspec.md` §4 ("A lista de contestações no teto (8.0)") fixa a resposta de hoje |
| privacy-guardian (1ª) | Na linha da contestação do `docs/lgpd.md`, registrar que a lista do professor traz o nome do aluno e sai com `no-store`, e que a `situacao` é calculada e nunca gravada | `TODO.md`, junto da linha da 7.0 sobre o `docs/lgpd.md` (dono: quem implementar a 13.0); a tarefa não toca `docs/lgpd.md` |
| infra-guardian e revisor-geral (1ª) | O `meuDiagnostico` passou a quatro consultas no `Promise.all`: incluir a rota no cenário `rajada` do teste de carga e acompanhar a espera do pool (100 ms) | `TODO.md`, linha da 9.0 do `Promise.all` do `meuDiagnostico`, atualizada nesta tarefa, com o cenário `rajada` |
| infra-guardian (1ª) | A contagem de abertas do `GET …/correcao` pode ir para o `Promise.all` quando essa função for mexida de novo | `TODO.md`, com essa condição, que é a do próprio revisor |
| test-engineer (1ª) | O `EXPLAIN` prova que existe caminho pelo índice, não que o planejador o escolhe; confirmar no cenário de carga com estatísticas reais | `TODO.md` (dono: quem escrever o cenário de carga com o diagnóstico do aluno) |
| tenancy-guardian (1ª) | `daTurma`, `abertasPorQuestao` e `recusar` não conferem o vínculo: nome que o deixe explícito (`daTurmaJaNoAlcance`) ou receber o resultado do alcance como argumento tipado | Recusada: o alcance conferido por quem chama é o desenho escrito no comentário da classe (`contestacao.repository.ts`) e nos de `daTurma` e `recusar`; o revisor confirma que hoje está correto |
| revisor-geral (1ª) | Usar o jeito que o projeto já tem de expor a consulta ao `EXPLAIN`, em vez de criar um segundo | Recusada: `consultaDa…` público é o jeito da casa (`gabarito.repository.ts` `consultaDasAplicacoes`, `atividade-aplicada.repository.ts` `consultaDaLista`, `tutor.repository.ts` `consultaDasAvaliativasAbertas`) |
| revisor-geral (1ª) | Pôr o DTO da professora e o do aluno no mesmo arquivo | Recusada: o do aluno está à parte porque dois services o usam (`contestacao.service.ts` e `minha-atividade.service.ts`); o da professora só o `contestacao.service.ts` usa |
| test-engineer (1ª) | `aceita, B para C pendente…` e `aceita, A para B aprovado e B para C pendente` têm a mesma entrada; pode ficar um só | Recusada: o revisor a deixa opcional; são dois cenários da spec com a mesma entrada, um citado na tabela da tarefa e o outro num bloco de mutação |
| revisor-geral (2ª) | A recusa do nome que mostre que `daTurma`, `abertasPorQuestao` e `recusar` não conferem o vínculo deixa a defesa só no comentário; vale rever se aparecer um segundo caller fora do `ContestacaoService` | Recusada por ora: vale para mudança futura. O caller de fora que há hoje, `abertasPorQuestao` em `correcao.service.ts`, roda depois de o lote ser achado no alcance (conferido pelo tenancy-guardian na 1ª rodada) |
| test-engineer (2ª) | No caso do aluno transferido (`recusa.int.test.ts`), o `NAO_ENCONTRADO` do diagnóstico não tem controle que mostre o aluno lendo algo pela turma nova | `TODO.md` (dono: quem tocar `recusa.int.test.ts`) |
| test-engineer (2ª) | A linha nova de RF4 no `cenarios.md` diz que o aluno transferido "a recebe pelo arquivo do titular", sem asserção no teste citado: citar o teste do arquivo do titular que prova isso, ou dizer que a afirmação vem de regra anterior | `TODO.md` (dono: quem implementar a 13.0) |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-12-04 02:42:50 | 2026-12-04 02:43:39 | `conformidade-reviewer` | 1 | APROVADO | a438e523c1ffc831a |
| 2026-12-04 02:42:47 | 2026-12-04 02:43:45 | `privacy-guardian` | 1 | APROVADO | a884c0c45122c4a4f |
| 2026-12-04 02:43:00 | 2026-12-04 02:43:50 | `revisor-geral` | 1 | APROVADO | a1d922d812b8a4f9c |
| 2026-12-04 02:42:44 | 2026-12-04 02:43:52 | `tenancy-guardian` | 1 | APROVADO | acadbd1b96eaf8937 |
| 2026-12-04 02:42:54 | 2026-12-04 02:43:54 | `infra-guardian` | 1 | APROVADO | a5d0a7dd2ab708b20 |
| 2026-12-04 02:42:57 | 2026-12-04 02:45:13 | `test-engineer` | 1 | APROVADO | ae61d9cd19c30bb07 |
| 2026-12-04 03:02:44 | 2026-12-04 03:03:10 | `revisor-geral` | 2 | APROVADO | a42670159b63bf0ba |
| 2026-12-04 03:02:40 | 2026-12-04 03:03:37 | `test-engineer` | 2 | APROVADO | a41415e7b4577e6cd |
