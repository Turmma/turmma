# Tarefa 2.0 — A suspensão da Turmma vale em todo pedido e em toda execução

**Funcionalidade:** agentes · **Depende de:** 1.0
**Subagentes obrigatórios:** `conformidade-reviewer`, `tenancy-guardian`, `infra-guardian`, `privacy-guardian`
**Porte:** grande

## Objetivo

Os leitores diretos da suspensão passam pela porta: a Governança, o `GET /v1/time` e a classificação (o `reclassificar`, o comando, a
rotina das 19h e a extração do PDF). Com a suspensão da Turmma, na escola ou em todas, o pedido novo recusa `FUNCAO_SUSPENSA`, a
execução da fila falha sem chamar o modelo, a que já roda termina, e os efeitos da suspensão da coordenação valem igual (RF12).

## Contexto necessário

- `techspec.md` §5 "Suspensão" item 3, §6, §7b (a D36)
- `prd.md` RF8, RF9, RF12, §6 (as regras 3 e 4), §7 (o Tutor suspenso às 10h)
- `cenarios.md` §2 (RF8 linhas 1 a 5, RF9, RF12), §3 (linha 1)
- `.claude/rules/10` (item 3), `70` (itens 3 e 4), `80` (item 4)
- Código: `apps/api/src/governanca/governanca.repository.ts:246` (`suspensoesVigentes`, sai) e `governanca.service.ts:75`;
  `apps/api/src/assistente/suspensoes-da-escola.repository.ts` (sai) e `time.service.ts:17`;
  `packages/core/src/material/agendamento-da-classificacao.repository.ts:77` (`funcaoEstaAtiva`) e quem o chama
  (`apps/api/src/material/material.service.ts:618`, `apps/api/src/ops/reclassificar-escola.ts:92`, `apps/worker/src/processors/`)
- Da 1.0: a porta já lê as duas tabelas. Aqui a suspensão da Turmma nasce por SQL no teste. A Governança passa a ler pela porta e
  continua mostrando só a da coordenação (campo `suspensao`) até a 5.0
- A cerca da `suspensao_de_funcao` (lida só pelo `SuspensaoRepository` e pela leitura do titular, escrita só pelo
  `GovernancaRepository`) fecha aqui, com os leitores fora

## Subtarefas

- [x] 2.1 — A Governança lê pela porta (sai `suspensoesVigentes()`); com só a da Turmma, o campo `suspensao` fica nulo
- [x] 2.2 — O `GET /v1/time` lê pela porta; sai `suspensoes-da-escola.repository.ts`
- [x] 2.3 — `funcaoEstaAtiva` lê pela porta
- [x] 2.4 — A cerca da `suspensao_de_funcao` no `architecture.test.ts`
- [x] 2.5 — Testes: o RF12 com `describe.each` sobre a origem

## Arquivos previstos

| Arquivo | Novo ou alterado |
|---|---|
| `apps/api/src/governanca/governanca.repository.ts` | alterado |
| `apps/api/src/governanca/governanca.service.ts` | alterado |
| `apps/api/src/governanca/governanca.int.test.ts` | alterado |
| `apps/api/src/assistente/suspensoes-da-escola.repository.ts` | removido |
| `apps/api/src/assistente/time.service.ts` | alterado |
| `packages/core/src/material/agendamento-da-classificacao.repository.ts` | alterado |
| `apps/api/src/material/agendamento.int.test.ts` | alterado |
| `apps/api/test/classificacao-da-coordenacao.int.test.ts` | alterado |
| `apps/worker/test/extrair-pdf.int.test.ts` | alterado |
| `apps/api/src/artefato/ferramentas-rubrica.int.test.ts` | alterado |
| `apps/api/src/artefato/artefato.int.test.ts` | alterado |
| `apps/api/src/atividade/correcao/correcao.int.test.ts` | alterado |
| `apps/api/src/tutor/tutor.int.test.ts` | alterado |
| `apps/api/src/entrega/entrega.int.test.ts` | alterado |
| `apps/api/test/architecture.test.ts` | alterado |

## Testes que provam a regra

| Cenário | Tipo | O que prova | O que distingue | Caso |
|---|---|---|---|---|
| Turmma suspende a ferramenta em A: o `POST` de A recusa | integração | `FUNCAO_SUSPENSA`, sem execução nem consumo | B conclui o mesmo pedido | `apps/api/src/artefato/ferramentas-rubrica.int.test.ts` › com $origem suspendendo a conversa e as ferramentas, sem linha da coordenação: o POST de A é FUNCAO_SUSPENSA sem execução, e a B recusa só quando é em todas (o da "só na escola A") |
| a `pendente` de A, de antes da suspensão | integração | falha sem chamar o modelo | existe antes; chamadas do falso = 0 | `apps/api/src/artefato/artefato.int.test.ts` › a função suspensa depois do 202, nas três tarefas do módulo… (origem: $origem), o de `turmma_na_escola` |
| em todas: A e B recusam o `POST` e a `pendente` | integração | a global alcança toda escola | nenhuma tem linha própria | o `POST` de A e de B: `ferramentas-rubrica.int.test.ts` › com $origem suspendendo… (o da "em todas"); a `pendente` de A: `artefato.int.test.ts` › a função suspensa depois do 202… (origem: turmma_em_todas); a de B: `artefato.int.test.ts` › a Turmma suspende em todas depois do 202: a pendente da escola B… |
| classificação: `POST …/reclassificar` | integração | recusa: `funcaoEstaAtiva` lê a porta | sem linha da coordenação; nenhuma execução | `apps/api/test/classificacao-da-coordenacao.int.test.ts` › com $origem suspendendo a função, sem linha da coordenação: `FUNCAO_SUSPENSA`, nenhuma execução nasce, e a retomada reclassifica |
| classificação: comando `reclassificar-escola` | integração | recusa | sem linha da coordenação | `apps/api/test/classificacao-da-coordenacao.int.test.ts` › com $origem suspendendo a função, sem linha da coordenação: o comando recusa (`FUNCAO_SUSPENSA`) e não toca nada |
| classificação: rotina das 19h | integração | não agenda | a de B não segura A | `apps/api/src/material/agendamento.int.test.ts` › $origem suspende a classificação, sem linha da coordenação: a rotina das 19h não agenda… (na escola, a suspensão da B não segura a A) |
| classificação: extração do PDF | integração | não agenda | material `pronto`, seções sem execução | `apps/worker/test/extrair-pdf.int.test.ts` › [I] $origem suspende a classificação, sem linha da coordenação: as seções entram sem execução, o material fica `pronto`… |
| `GET /v1/time` com só a da Turmma | integração | `suspensa: true` pela porta | a outra função segue `false` | `apps/api/src/entrega/entrega.int.test.ts` › com $origem suspendendo a adaptação, sem linha da coordenação: o time diz `suspensa` na A (e na B só em todas), a outra função segue `false`… |
| Tutor rodando, a Turmma suspende em todas, o modelo solta | integração | o turno conclui | insert com a chamada presa, por sinal | `apps/api/src/tutor/tutor.int.test.ts` › o turno que roda quando a Turmma suspende o Tutor em todas as escolas conclui, e a pergunta seguinte… |
| a pergunta seguinte ao Tutor | integração | `FUNCAO_SUSPENSA` | mesma turma e mesmo aluno | o mesmo caso, depois de concluir: `enviar` do mesmo aluno, na mesma atividade e questão |
| escola criada depois da linha global | integração | o pedido dela recusa (RF9) | o id nasce depois do insert | `apps/api/src/artefato/ferramentas-rubrica.int.test.ts` › a escola criada depois da suspensão em todas já nasce suspensa (RF9)… |
| retomada a global, a mesma escola nova | integração | conclui | mesmo pedido do caso anterior | o mesmo caso: depois de `retomarPelaTurmma(null)`, o mesmo `pedir(nova.professora, corpo(nova))` responde 202 |
| RF12 por origem: o lote pendente | integração | só se rejeita | Turmma sem linha da coordenação | `apps/api/src/atividade/correcao/correcao.int.test.ts` › suspensa por %s › com a função suspensa na escola o lote pendente não se aprova, e nada é gravado; rejeitar continua valendo (as três origens, com a conta de `suspensao_de_funcao` em 0 nas da Turmma) |
| RF12 por origem: o aprovado e o recorrigido pendente | integração | o aprovado fica; o recorrigido não se aprova | aprovado antes da suspensão | `apps/api/src/atividade/correcao/correcao.int.test.ts` › suspensa por %s › o recorrigido pendente também não se aprova com a função suspensa… (as três origens); a retomada: › retomada a função, o lote que ficou pendente volta a se aprovar |
| RF12 por origem: assunto delicado e `atencao_humana` | integração | continuam (D36) | Tutor e sinais suspensos juntos | `apps/api/src/tutor/tutor.int.test.ts` › passa na frente da suspensão de $origem, do Tutor e dos sinais juntos, sem linha da coordenação… (as duas da Turmma; a da coordenação é o caso de hoje, › passa na frente do pacote do mês esgotado e da suspensão, do Tutor e dos sinais) |
| Governança com só a da Turmma | integração | `suspensao` nulo; sem "Retomar" | mutação: `vigentes()` inteiro em `suspensao` | `apps/api/src/governanca/governanca.int.test.ts` › com só $origem: a função está suspensa, mas o campo `suspensao` fica nulo, sem nada para a coordenação retomar; e › com as duas, `suspensao` é só a da coordenação… |
| Turmma suspende só em B: A executa | integração | isolamento (§3/82) | mesma função nas duas | `apps/api/src/governanca/governanca.int.test.ts` › a da Turmma só em B não alcança a Governança de A…; a execução: os casos da "só na escola" de `agendamento.int.test.ts` (a suspensão é da B, a A agenda) e de `ferramentas-rubrica.int.test.ts` (a B conclui o pedido) |
| concorrência e log | — | não se aplicam: linhas por SQL | | não se aplica: a tarefa não escreve a tabela da Turmma nem loga; o escritor é da 3.0 |

"Por origem": `describe.each` sobre coordenação, Turmma na escola e Turmma em todas.

## Como testar

- Classificação: `apps/api/src/material/agendamento.int.test.ts › a função suspensa na escola: nenhuma execução, e a retomada volta a
  agendar; a suspensão da B não vale para a A`, com o `insert` trocado pelo da tabela nova (na escola e com `escola_id` nulo).
- Pedido e fila: `ferramentas-rubrica.int.test.ts › com a conversa e as ferramentas suspensas, o POST é FUNCAO_SUSPENSA…` e
  `artefato.int.test.ts › a função suspensa depois do 202…`.
- RF12: `describe.each(['coordenacao', 'turmma_na_escola', 'turmma_em_todas'])` sobre `correcao.int.test.ts › com a função suspensa na
  escola o lote pendente não se aprova…` e `tutor.int.test.ts › passa na frente do pacote do mês esgotado e da suspensão…`.
- Turno rodando: copie `modeloContado` de `apps/api/src/ia/execucao-interrompida.int.test.ts:244` (não é exportado), com
  `{ segurar: true }`; o `insert` entra com a chamada presa.
- Comando: `npx vitest run --project integracao apps/api/src/material/agendamento.int.test.ts`.
- Armadilha: a linha global alcança as suítes que rodam junto (veja a 1.0).

## Autoconferência

As 13 perguntas do `task-template.md`, respondidas no plano:

1. **Mutação de cada cláusula:** a seção "Mutações" tem um bloco por cláusula do diff de produção: a leitura e o `!` do `funcaoEstaAtiva` (cinco consumidores: a rotina, o `POST`, o comando e a extração têm caso por origem; `refazOsRecortes`, a mudança de recorte pelo `PATCH` em `agendar-classificacao.ts`, usa a mesma conferência e fica coberto por eles, sem caso próprio), a origem que vira `suspensao`, o conjunto de `suspensa`, a leitura pela porta nas três saídas da Governança (`funcoes`, `suspender`, `retomar`), a leitura e o conjunto do `GET /v1/time`, e os três da cerca (um leitor, um escritor e um `select` da Governança). O `--faltando` está vazio. O que ele não vê: o `if (suspensaoId !== undefined)` da Governança é de antes e não mudou.
2. **Texto na tela:** a tarefa não tem tela. Os avisos "Suspensa pela coordenação" de `Time.tsx` e `TurmaHoje.tsx` seguem iguais até a 7.0: o `/v1/time` já traz `suspensa: true` pela Turmma, e o texto errado de quem suspendeu é daquela tarefa (`techspec.md` §9).
3. **O que distingue está no teste:** cada caso da classificação, do pedido e da fila tem a outra escola (B com linha própria da coordenação ou sem nenhuma) e a outra função; o da global tem a escola que nasce **depois** da linha; o da Governança tem as duas origens juntas e a retomada de uma com a outra de pé.
4. **Checagem anterior que responde antes:** o `POST` da ferramenta cai em `exigirFuncaoAtiva` do `ExecucaoScheduler` antes de gravar, e é essa a linha provada (o caso confere `gravado` igual antes e depois); o caso do Tutor tem a pergunta **gravada e a chamada em voo** antes da suspensão, senão a recusa viria do `POST`; a escola criada depois da global passa por `montarEscolaComAssistente` inteira (ano letivo, professor, material).
5. **A asserção olha o resultado:** os casos leem a resposta da API, a linha do banco e a contagem de execuções e de consumo, nunca o texto do repository; as duas guardas novas olham texto de arquivo (a cerca), e por isso cada uma tem o seu caso de equivalência com o resultado (a Governança grava `suspensa: true` com a leitura pela porta).
6. **A guarda nova tem fixture de quem a contorna:** a cerca da `suspensao_de_funcao` tem o caso "a varredura pega o uso em qualquer forma" (import, alias, namespace, reexportação, arquivo do schema, SQL aspeado e com `public.`), o vizinho que não pode calar (variável, comentário, teste, fixture da guarda de tabela, o barrel e o schema) e o caso da escrita em cada forma (`.insert(`, `.update(`, `.delete(`, `insert into`, `update`, `delete from`).
7. **Comentário que afirma o que o código não faz:** conferidos os docblocks do `time.service.ts`, do `governanca.service.ts` (a lista de funções), do `agendamento-da-classificacao.repository.ts` (`funcaoEstaAtiva`) e os dois de `packages/shared` (`suspensa` e `suspensao`), que diziam "a coordenação" onde agora vale qualquer origem. O `grep` do termo antigo nos arquivos de `docs/` está na divergência da Governança.
8. **Divergência que muda regra:** nenhuma muda regra; as três linhas da tabela têm a coluna "Onde está na spec" com a palavra do código, escrita na `techspec.md` §5 e no `cenarios.md` antes da primeira rodada.
9. **Peça que já existe:** `SuspensaoRepository` (as duas leituras), `InMemorySuspensoes` (já tinha a Turmma), o padrão de cerca da 1.0 (`usosDoGrupo`, `GrupoDeTabelas`) e `modeloContado` de `execucao-interrompida.int.test.ts` (adaptado, ver a divergência do Tutor). Nada foi duplicado em código de produção.
10. **Operação concorrente:** nenhuma: a tarefa só lê. A corrida de suspender × suspender e a de aprovar × suspender são da 3.0 e da 6.0 (`cenarios.md` §4). O turno que roda quando a suspensão chega é a ordem forçada que importa aqui, e se prova com a chamada em voo, sem espera por tempo.
11. **Isolamento quebra sem a cláusula de escopo:** a leitura da `suspensao_pela_turmma` (escola do contexto ou nula) é da 1.0 e já tem os blocos; aqui o caso "a Turmma só em B" na Governança e na classificação deixa A funcionando, e tirar o `escola_id = <contexto>` da porta o deixaria vermelho (bloco da 1.0). Cada linha da tabela de testes tem o caso na coluna "Caso".
12. **O que os guardiões pedem:** `conformidade-reviewer` (a suspensão por qualquer origem vale em toda saída; o D36 passa antes; o lote só se rejeita), `tenancy-guardian` (a cerca fecha, nenhum leitor direto da tabela antiga; a Governança de A não vê a de B), `infra-guardian` (a leitura da suspensão continua uma consulta por chamada, sem laço novo) e `privacy-guardian` (a porta nunca devolve `suspensa_por`; a Governança não leva o apelido). O `achados/indice.md` da 1.0 não exige nada que toque esta tarefa além do que a "Recomendações sem aplicar" dela já aponta para a 3.0.
13. **Medida que sustenta um número:** a tarefa não tem número da spec que dependa de medida.

## Fora do escopo desta tarefa

Os endpoints da Operação (3.0, 4.0). O campo `suspensaoPelaTurmma` e o selo da Governança (5.0). O `decidir` da adaptação (6.0).

## Divergências resolvidas nesta tarefa

| Divergência | Motivo | Onde está na spec (`techspec.md` §, id do `cenarios.md`, documento da seção 11) |
|---|---|---|
| Na Governança, `suspensa` passa a valer com **qualquer** suspensão vigente (a da coordenação, a da Turmma na escola ou em todas), e `suspensao` é só a da coordenação | a spec dizia só que o campo `suspensao` continua sendo a da coordenação até a 5.0; `suspensa` vem do `funcaoDoTimeSchema`, o mesmo do `GET /v1/time`, e este já responde pela porta (`suspensa: true` com só a da Turmma); deixá-lo "da coordenação" na Governança faria as duas telas dizerem coisas diferentes da mesma função | `techspec.md` §5 "Suspensão", o parágrafo "Ao implementar a 2.0", (a); `cenarios.md` §2, a linha RF10 da Governança; `packages/shared/src/time/time.ts` e `governanca/governanca.ts`, os docblocks de `suspensa` e `suspensao` |
| O turno do Tutor que "já roda" (RF8) se prova com `modeloEmVoo`, local ao `tutor.int.test.ts` (o gateway de verdade confere a suspensão e responde, e a resposta só chega ao turno depois do `insert`), e **não** com o `modeloContado(fila, { segurar: true })` de `execucao-interrompida.int.test.ts` que o "Como testar" mandava copiar | o `modeloContado` segura **antes** do gateway: ao soltar, o gateway confere a suspensão e recusa, o turno falha com `FUNCAO_SUSPENSA` (visto no primeiro caso, `ia.geracao.falhou` com `tentativas: 0`), e o caso provaria o contrário do RF8. O mutante "conferir a suspensão de novo depois da resposta" fica vermelho só com a chamada em voo (último bloco de "Mutações") | `techspec.md` §5 "Suspensão", o parágrafo "Ao implementar a 2.0", (c); `cenarios.md` §2, a linha RF8 do Tutor e o cabeçalho que cita o `modeloContado` |
| O RF12 no Tutor é um caso próprio com `it.each` sobre as duas origens da Turmma (na escola e em todas), com o Tutor e os sinais suspensos juntos, e o caso de hoje (a coordenação, misturado com o pacote esgotado e o 429) fica como está; no lote da correção o `describe.each` cobre as três origens | o caso "passa na frente do pacote do mês esgotado e da suspensão…" tem três assuntos num só; repeti-lo por origem triplicaria o pacote esgotado e o 429 sem provar nada a mais, e o que a origem muda é só o `insert` | `cenarios.md` §2, a linha RF12 (a frase sobre o Tutor) |
| Arquivos além dos previstos: `packages/shared/src/time/time.ts` e `packages/shared/src/governanca/governanca.ts` (só docblocks, dizendo que `suspensa` é de qualquer origem e `suspensao` só da coordenação), `tasks/prd-agentes/techspec.md` e `cenarios.md` (as linhas acima) | o docblock antigo dizia "a coordenação a desligou" e passaria a afirmar o que o código não faz (autoconferência 7) | `cenarios.md: não descreve` (`grep -n 'shared/src/time\|shared/src/governanca'` na `techspec.md` e no `cenarios.md`, vazio) |

## Mutações

--faltando: 0 linhas (17 blocos, 0 motivos)

A porta responde pelas duas origens, e cada leitor direto da suspensão da coordenação saiu. Os blocos de `funcaoEstaAtiva` fazem a classificação ler só a coordenação (a mutação do `cenarios.md` §2, RF8) e tiram o `!`; os da Governança trocam a origem que vira `suspensao`, o conjunto de `suspensa` e a leitura pela porta; os do `GET /v1/time` esvaziam a leitura e o conjunto; os da cerca acrescentam um leitor e um escritor fora da lista.

```mutacao
arquivo: packages/core/src/material/agendamento-da-classificacao.repository.ts
teste: apps/api/src/material/agendamento.int.test.ts › suspende a classificação, sem linha da coordenação
falha: execucao_id).toBeNull()
-    return !(await new SuspensaoRepository(this.tx).estaSuspensa(FUNCAO_DA_CLASSIFICACAO))
+    return !(await new SuspensaoRepository(this.tx).vigentes()).some((suspensao) => suspensao.origem === 'coordenacao' && suspensao.funcao === FUNCAO_DA_CLASSIFICACAO)
```

```mutacao
arquivo: packages/core/src/material/agendamento-da-classificacao.repository.ts
teste: apps/api/src/material/agendamento.int.test.ts › a função suspensa na escola: nenhuma execução, e a retomada volta a agendar
falha: not.toBeNull()
-    return !(await new SuspensaoRepository(this.tx).estaSuspensa(FUNCAO_DA_CLASSIFICACAO))
+    return await new SuspensaoRepository(this.tx).estaSuspensa(FUNCAO_DA_CLASSIFICACAO)
```

```mutacao
arquivo: packages/core/src/material/agendamento-da-classificacao.repository.ts
teste: apps/api/test/classificacao-da-coordenacao.int.test.ts › suspendendo a função, sem linha da coordenação: `FUNCAO_SUSPENSA`
-    return !(await new SuspensaoRepository(this.tx).estaSuspensa(FUNCAO_DA_CLASSIFICACAO))
+    return !(await new SuspensaoRepository(this.tx).vigentes()).some((suspensao) => suspensao.origem === 'coordenacao' && suspensao.funcao === FUNCAO_DA_CLASSIFICACAO)
```

```mutacao
arquivo: packages/core/src/material/agendamento-da-classificacao.repository.ts
teste: apps/api/test/classificacao-da-coordenacao.int.test.ts › suspendendo a função, sem linha da coordenação: o comando recusa
-    return !(await new SuspensaoRepository(this.tx).estaSuspensa(FUNCAO_DA_CLASSIFICACAO))
+    return !(await new SuspensaoRepository(this.tx).vigentes()).some((suspensao) => suspensao.origem === 'coordenacao' && suspensao.funcao === FUNCAO_DA_CLASSIFICACAO)
```

```mutacao
arquivo: packages/core/src/material/agendamento-da-classificacao.repository.ts
teste: apps/worker/test/extrair-pdf.int.test.ts › suspende a classificação, sem linha da coordenação: as seções entram sem execução
-    return !(await new SuspensaoRepository(this.tx).estaSuspensa(FUNCAO_DA_CLASSIFICACAO))
+    return !(await new SuspensaoRepository(this.tx).vigentes()).some((suspensao) => suspensao.origem === 'coordenacao' && suspensao.funcao === FUNCAO_DA_CLASSIFICACAO)
```

```mutacao
arquivo: apps/api/src/governanca/governanca.service.ts
teste: apps/api/src/governanca/governanca.int.test.ts › a função está suspensa, mas o campo `suspensao` fica nulo
-    const daCoordenacao = new Map(vigentes.flatMap((suspensao) => (suspensao.origem === 'coordenacao' ? [[suspensao.funcao, suspensao] as const] : [])))
+    const daCoordenacao = new Map(vigentes.flatMap((suspensao) => (suspensao.funcao.length > 0 ? [[suspensao.funcao, suspensao] as const] : [])))
```

```mutacao
arquivo: apps/api/src/governanca/governanca.service.ts
teste: apps/api/src/governanca/governanca.int.test.ts › a função está suspensa, mas o campo `suspensao` fica nulo
-    return buildTime(new Set(vigentes.map((suspensao) => suspensao.funcao))).agentes.map((agente) => ({
+    return buildTime(new Set(daCoordenacao.keys())).agentes.map((agente) => ({
```

```mutacao
arquivo: apps/api/src/governanca/governanca.service.ts
teste: apps/api/src/governanca/governanca.int.test.ts › suspender grava a suspensão vigente com quem suspendeu
-        return { ...funcao, suspensao: suspensao === undefined ? null : { suspensaEm: suspensao.suspensaEm.toISOString(), motivo: suspensao.motivo } }
+        return { ...funcao, suspensao: null }
```

```mutacao
arquivo: apps/api/src/governanca/governanca.service.ts
teste: apps/api/src/governanca/governanca.int.test.ts › a função está suspensa, mas o campo `suspensao` fica nulo
-    return funcoesDaGovernancaResponseSchema.parse({ agentes: this.#agentes(await new SuspensaoRepository(this.banco).vigentes()) })
+    return funcoesDaGovernancaResponseSchema.parse({ agentes: this.#agentes([]) })
```

```mutacao
arquivo: apps/api/src/governanca/governanca.service.ts
teste: apps/api/src/governanca/governanca.int.test.ts › suspender grava a suspensão vigente com quem suspendeu
      if (suspensaoId !== undefined) await registro.save(tx, 'funcao.suspensa', { entidadeId: suspensaoId, depois: { funcao: chave, motivo: motivo ?? null } })
-      return this.#funcao(await new SuspensaoRepository(tx).vigentes(), chave)
+      return this.#funcao([], chave)
```

```mutacao
arquivo: apps/api/src/governanca/governanca.service.ts
teste: apps/api/src/governanca/governanca.int.test.ts › com as duas, `suspensao` é só a da coordenação
        depois: { retomadaEm: retomada.retomadaEm.toISOString() },
      })
-      return this.#funcao(await new SuspensaoRepository(tx).vigentes(), chave)
+      return this.#funcao([], chave)
```

```mutacao
arquivo: apps/api/src/assistente/time.service.ts
teste: apps/api/src/entrega/entrega.int.test.ts › suspendendo a adaptação, sem linha da coordenação
-    const vigentes = await new SuspensaoRepository(this.banco).vigentes()
+    const vigentes: { funcao: never }[] = []
```

```mutacao
arquivo: apps/api/src/assistente/time.service.ts
teste: apps/api/src/entrega/entrega.int.test.ts › suspendendo a adaptação, sem linha da coordenação
-    return timeResponseSchema.parse(buildTime(new Set(vigentes.map((suspensao) => suspensao.funcao))))
+    return timeResponseSchema.parse(buildTime(new Set()))
```

```mutacao
arquivo: apps/api/src/assistente/time.service.ts
teste: apps/api/test/architecture.test.ts › só a porta, a leitura do titular e o GovernancaRepository a tocam
falha: toEqual([...QUEM_PODE_TOCAR_A_SUSPENSAO_DA_COORDENACAO].sort())
-import { SuspensaoRepository, type Database } from '@educa/core'
+import { SuspensaoRepository, suspensaoDeFuncao, type Database } from '@educa/core'
```

```mutacao
arquivo: apps/api/src/assistente/time.service.ts
teste: apps/api/test/architecture.test.ts › escreve só o GovernancaRepository
falha: toEqual([ESCRITOR_DA_SUSPENSAO_DA_COORDENACAO])
-    const vigentes = await new SuspensaoRepository(this.banco).vigentes()
+    const vigentes = await new SuspensaoRepository(this.banco).vigentes(); void this.banco.delete(suspensaoDeFuncao)
```

```mutacao
arquivo: apps/api/src/governanca/governanca.repository.ts
teste: apps/api/test/architecture.test.ts › a Governança lê a suspensão só pela porta
falha: not.toMatch(
-    const [criada] = await this.banco
+    void this.banco.select({ id: suspensaoDeFuncao.id }).from(suspensaoDeFuncao)
+    const [criada] = await this.banco
```

O último bloco é a mutação do `cenarios.md` §2 (RF8, o Tutor com o turno rodando): conferir a suspensão de novo depois da resposta do modelo, o que o RF8 proíbe ("a que já roda termina no prazo dela"). Sem ele o caso do turno em voo passaria também com um código que não o deixasse terminar.

```mutacao
arquivo: apps/api/src/tutor/turno.command.ts
teste: apps/api/src/tutor/tutor.int.test.ts › o turno que roda quando a Turmma suspende o Tutor em todas as escolas conclui
-    const mensagemId = await tutor.saveResposta(pergunta, { tipo: 'texto', texto: saida.resposta, citacoes: saida.citacoes })
+    if (await this.suspensao.estaSuspensa('tutor_com_o_aluno')) throw new DomainException(ErrorCode.FUNCAO_SUSPENSA)
+    const mensagemId = await tutor.saveResposta(pergunta, { tipo: 'texto', texto: saida.resposta, citacoes: saida.citacoes })
```

## Recomendações sem aplicar

Da 1ª rodada (a ordem `.processo/ordens/2_task-r1.md`); as linhas com destino `TODO.md` estão lá, com `(agentes, 2.0, <revisor>, 1ª)`.

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| tenancy-guardian (1ª), revisor-geral (1ª) | `agendamento-da-classificacao.repository.ts:82`: o `requireEscolaId()` solto só satisfaz a guarda `repositories-com-escopo`; a guarda deveria aceitar a chamada à porta como prova de escopo | Não aplicar: o comentário da linha 81 já diz o porquê, e ensinar a guarda a aceitar a porta muda `tools/guardas/` e o contrato da regra 10, item 3, fora desta tarefa. Destino: `TODO.md` (dono: Arquiteto) |
| tenancy-guardian (1ª) | Limpeza de `governanca.int.test.ts` (`suspenderPelaTurmma`), `agendamento.int.test.ts` (`limpar`) e `entrega.int.test.ts` (`onTestFinished`): filtrar também pelo `suspensa_por` ou por id devolvido | Não aplicar: os três já filtram por função e por escola; `suspensa_por` é o mesmo `operador-teste` em todos os casos e não distingue nada; a integração roda com `fileParallelism: false` (infra-guardian, test-engineer). Destino: 3.0, que traz o escritor da Turmma e a limpeza por id devolvido |
| infra-guardian (1ª) | `suspensao.repository.ts` (da 1.0), `vigentes()` sem filtro de função: o índice parcial `(funcao, escola_id)` não ajuda a parte da Turmma; fazer `EXPLAIN` com algumas centenas de linhas retomadas | Não aplicar: arquivo da 1.0, tabela pequena. Destino: 3.0, quando o escritor trouxer o histórico |
| privacy-guardian (1ª) | Na 5.0, provar no `contracts.test.ts` que o DTO rejeita `suspensa_por` e o apelido | Já coberto: `cenarios.md` §2, linha RF13 do DTO "da Operação e da Governança estritos… nenhum leva `suspensa_por`" (`contracts.test.ts`). Destino: 5.0 |
| conformidade-reviewer (1ª) | `Painel.tsx:86` conta suspensas por `funcao.suspensao !== null`: com só a da Turmma o aviso "Uma função de IA está suspensa nesta escola" não aparece; nenhuma tarefa da spec o lista | Não aplicar: é tela (7.0/5.0), fora da 2.0 e sem tela aqui. Destino: `TODO.md` (dono: Arquiteto, para a 5.0 decidir que o aviso conte por `suspensa`) |
| conformidade-reviewer (1ª), revisor-geral (1ª) | `Agentes.tsx` (função suspensa só pela Turmma aparece "Funcionando" até a 5.0) e `Time.tsx`/`TurmaHoje.tsx` ("Suspensa pela coordenação" quando foi a Turmma, até a 7.0): a 2.0 não deve chegar a escola real sem a 5.0 e a 7.0 | Já previstos: 5.0 (subtarefa 5.2) e 7.0 (subtarefa 7.4), `techspec.md` §9. A ordem de chegada ao piloto é do Orquestrador |
| test-engineer (1ª) | A Turmma suspendendo no meio do comando `reclassificar-escola`, entre dois lotes | Não aplicar: a conferência é a mesma função e o caso da coordenação já a prova; cobertura extra. Destino: 3.0 |

Da 2ª rodada (`.processo/ordens/2_task-r2.md`), todas sem ordem, porque os seis revisores aprovaram:

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| test-engineer (2ª) | `refazOsRecortes` (`agendar-classificacao.ts:164`, o `PATCH` de recorte) não tem caso próprio da suspensão: tirar só ali a chamada a `funcaoEstaAtiva` não quebra teste | Não aplicar: a chamada é anterior à tarefa e o documento já diz que ela fica coberta pelos quatro casos. Destino: 3.0, junto do caso "a Turmma suspende no meio do `reclassificar-escola`", que já está para lá |
| test-engineer (2ª) | `ferramentas-rubrica.int.test.ts:433-434` (B com a suspensão da coordenação) só espera `fila.ociosa()`; aplicar ali a troca da linha 465, que confere `concluida` | Não aplicar: é caso de antes da tarefa (suspensão da coordenação), fora das linhas do diff. Destino: 3.0, que reabre o arquivo para o escritor da Turmma |
| tenancy-guardian (2ª) | A frase nova de `docs/modelo-de-dados.md:613` e a cerca do `architecture.test.ts` têm de mudar juntas; a próxima tarefa que tocar a cerca cita as duas | Destino: 3.0 (o escritor da Turmma toca a cerca) |
| conformidade-reviewer (2ª) | Repete a 1ª: `Painel.tsx:86`, `Agentes.tsx`, `Time.tsx` e `TurmaHoje.tsx` mostram estado errado até a 5.0 e a 7.0; a 2.0 não deve chegar a escola real antes delas | Já registrado: `TODO.md` (Painel) e as subtarefas 5.2 e 7.4 (`techspec.md` §9). A ordem de chegada ao piloto é do Orquestrador |
| infra-guardian (2ª) | Repete a 1ª: `EXPLAIN` de `vigentes()` com histórico retomado | Destino: 3.0 (já na tabela da 1ª rodada) |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-12-17 01:13:53 | 2026-12-17 01:14:39 | `tenancy-guardian` | 1 | APROVADO | a36120bebe624121e |
| 2026-12-17 01:13:59 | 2026-12-17 01:14:43 | `privacy-guardian` | 1 | APROVADO | aee4e347616721d68 |
| 2026-12-17 01:13:56 | 2026-12-17 01:14:46 | `infra-guardian` | 1 | APROVADO | ad2d1699e13fb4758 |
| 2026-12-17 01:13:50 | 2026-12-17 01:14:56 | `conformidade-reviewer` | 1 | APROVADO | affb821855abbaeda |
| 2026-12-17 01:14:05 | 2026-12-17 01:15:34 | `revisor-geral` | 1 | APROVADO | a7356811a92a23f67 |
| 2026-12-17 01:14:02 | 2026-12-17 01:15:54 | `test-engineer` | 1 | APROVADO | a1ae550319c212e9f |
| 2026-12-17 01:41:49 | 2026-12-17 01:42:11 | `conformidade-reviewer` | 2 | APROVADO | ad5744ee812b3de48 |
| 2026-12-17 01:41:54 | 2026-12-17 01:42:14 | `tenancy-guardian` | 2 | APROVADO | aef3ac0281f35cf2c |
| 2026-12-17 01:42:00 | 2026-12-17 01:42:15 | `infra-guardian` | 2 | APROVADO | a4eda4046a9255cc9 |
| 2026-12-17 01:42:05 | 2026-12-17 01:42:27 | `privacy-guardian` | 2 | APROVADO | a7230e86e90940b30 |
| 2026-12-17 01:42:16 | 2026-12-17 01:42:44 | `revisor-geral` | 2 | APROVADO | a1d6a615e2c5a808c |
| 2026-12-17 01:42:10 | 2026-12-17 01:43:02 | `test-engineer` | 2 | APROVADO | a24025a05f7ed6b51 |
