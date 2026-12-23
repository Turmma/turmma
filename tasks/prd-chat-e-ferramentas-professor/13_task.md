# Tarefa 13.0 — A conversa apagada sai do banco na noite seguinte

**Funcionalidade:** chat-e-ferramentas-professor · **Depende de:** 3.0
**Subagentes obrigatórios:** `tenancy-guardian`, `privacy-guardian`, `infra-guardian`, `conformidade-reviewer`
**Porte:** grande

## Objetivo

O expurgo noturno da escola tira as mensagens e as conversas apagadas, dentro do prazo ou não, sem tocar as outras nem as de outra escola.

## Contexto necessário

- `techspec.md` §5 (item 5, o expurgo), §7 ("Retenção"); `prd.md` RF3, §8
- `cenarios.md` §1: a linha RF3 do expurgo; §2: "expurgo × envio"
- `.claude/rules/80` (itens 2, 3, 7 e 8)
- Código: `expurgo-da-escola.repository.ts:48,376-442` (os lotes, a thread vazia e a trava em duas instruções) e o job do worker (ordem dos
  alvos, categoria `conversa_professor`)
- `docs/lgpd.md`, a linha da conversa (13.3): registrar que o professor relê as conversas de anos encerrados, só para leitura, até o prazo de
  retenção (recomendação do `privacy-guardian` na 12.0)

## Subtarefas

- [x] 13.1 — Antes da regra de idade, as mensagens das apagadas e depois as threads, em lotes, `for update skip locked`, no escopo do contexto
- [x] 13.2 — A contagem delas na categoria `conversa_professor`
- [x] 13.3 — `docs/modelo-de-dados.md:889` e a retenção na linha da conversa de `docs/lgpd.md`
- [x] 13.4 — Testes

## Arquivos previstos

|Arquivo|Novo ou alterado|
|---|---|
|`packages/core/src/retencao/`|alterado|
|`apps/worker/test/expurgo-da-escola.int.test.ts`|alterado|
|`apps/api/test/expurgo-da-conversa.int.test.ts`|novo|
|`docs/modelo-de-dados.md`|alterado|
|`docs/lgpd.md`|alterado|

## Testes que provam a regra

|Cenário|Tipo|O que prova|O que distingue|Caso|
|---|---|---|---|---|
|RF3: apagada no prazo|worker|mensagens e thread saem na noite|mensagem de hoje|`a apagada no prazo sai na noite, as mensagens de hoje e a thread, e a sem mensagem, criada hoje, também`|
|RF3: mais de um lote|worker|tudo sai, em lotes do limite|mais linhas que o limite|`mais de um lote: com o limite de 2, cinco mensagens e três conversas apagadas saem na mesma noite`; `%s: o lote apaga no máximo o limite…` (os dois alvos novos)|
|RF3: não apagada do mesmo dia|worker|fica|mesma data, `apagada_em` nulo|`a não apagada do mesmo dia fica, com a mensagem, e a não apagada sem mensagem…`|
|RF3: apagada da escola B|isolamento|fica|mais antiga que a de A|`a apagada da escola B fica, mesmo mais antiga que a de A`|
|RF4: apagada de ano encerrado|worker|sai|thread de 2025|`a apagada de ano letivo encerrado sai`|
|RF3 e regra 70: o que a conversa gerou fica|worker|artefato e execução seguem depois da noite|conversa apagada com artefato da execução dela|`o artefato gerado e a execução da mensagem ficam depois que a noite leva a conversa apagada`|
|Dois jobs da mesma escola|concorrência|cada linha sai uma vez, e as contagens somam|duas noites em paralelo|`[P] dois jobs da mesma escola ao mesmo tempo levam cada conversa apagada uma vez…`|
|Contagem|worker|soma em `conversa_professor`|vencida e apagada juntas|`a contagem da conversa do professor soma a vencida pela idade e a apagada`|
|Linha travada|concorrência|o lote pula, sem esperar|outra transação com `for update`|`a mensagem travada é pulada sem espera…`; `a thread que outra transação está mudando não segura as mensagens dela…`|
|§2: expurgo × envio|concorrência|envio `NAO_ENCONTRADO`, nunca erro de FK|thread vazia e vencida|`apps/api/test/expurgo-da-conversa.int.test.ts › o expurgo segura a thread vazia e vencida…`|
|Regra 80: plano do lote|worker|índice que começa pela escola|volume com `analyze`|`o lote de cada alvo escolhe as linhas por índice que começa pela escola, sem varrer as tabelas`|

## Como testar

- **Expurgo:** `apps/worker/test/expurgo-da-escola.int.test.ts › a thread com mensagem no prazo fica…` (auxiliares `thread`, `mensagemAgente`, `existe`, `rodar`); muda só `apagada_em`.
- **Lotes, trava e plano:** no mesmo arquivo, `%s: o lote apaga no máximo o limite…`, `%s: o lote leva primeiro a mais antiga…`, `o lote de cada alvo desce pelo índice dele…`.
- **Expurgo × envio:** `a thread que ganhou mensagem entre a visão da escolha e a trava não sai…`, com a ordem invertida.
- **Comando:** `npx vitest run --project integracao apps/worker/test/expurgo-da-escola.int.test.ts`.

## Autoconferência

As 13 perguntas do `task-template.md`:

1. Cada cláusula das duas instruções novas e a ordem dos alvos têm bloco em "Mutações". A escola aparece em duas cláusulas por instrução (a de fora e a da escolha): o bloco tira as duas juntas, porque sozinha cada uma é coberta pela outra. Sem bloco fica só `m.escola_id = t.escola_id`, no `join` e no `not exists`: é mutação equivalente, porque a FK composta `(escola_id, ano_letivo_id, thread_id)` da mensagem não deixa existir mensagem de uma escola numa thread de outra, e tirar o termo não muda o resultado.
2. Não há tela nem texto novo na web.
3. Sim: apagada × não apagada do mesmo dia, com e sem mensagem; escola B mais antiga que A; ano encerrado; mais linhas que o limite; mensagem travada e thread travada.
4. O expurgo não passa por rota. No caso do envio, a primeira conferência passa (a thread ainda existe) e o envio chega à releitura travada.
5. Os casos conferem o que sobrou no banco e a linha de `expurgo_execucao`, e não só o retorno do lote.
6. Não há guarda nova.
7. Os comentários do repository dizem a instrução única da thread apagada; a frase vale porque o envio e a conclusão releem a conversa com trava (`assistente.service.ts`, `proposta.command.ts:88`). Conferido com `grep -rn "trava: '" apps/api/src/assistente/*.ts`: `trava: 'update'` no envio e `trava: 'no key update'` na conclusão. A frase de `docs/lgpd.md` sobre reler o ano encerrado: `grep -n "somenteLeitura: true" apps/api/src/assistente/assistente.int.test.ts` acha a leitura da conversa de 2025. As duas frases da ordem em `docs/lgpd.md`: a janela que abre no meio da noite (`grep -n "estaNaJanela(janela" apps/worker/src/processors/expurgar-escola.ts`, a conferência antes de cada lote) e o título escrito ao renomear (`grep -n "async renomear" apps/api/src/assistente/conversa.repository.ts`).
8. Sem divergência.
9. `expurgarLote`, `depoisDeTravar`, `WriteBlockTrigger`/`esperarNaTrava`, `semearAnosDoVolume`, `expurgoSchoolBatchStatement`.
10. Expurgo × envio com a ordem forçada pela janela `depoisDeTravar`; linha travada por outra conexão.
11. O isolamento cai sem as cláusulas de escola; a coluna "Caso" está preenchida.
12. Guardiões: escopo nas duas cláusulas (tenancy); eliminação de fato e só contagem no registro (privacy); lote curto, `skip locked`, sem cascata fora do lote e leitura por índice da escola (infra).
13. Não há número de desempenho novo.

## Fora do escopo desta tarefa

A releitura da conversa no `preparar` e no `concluir` (3.0).

## Divergências resolvidas nesta tarefa

Nenhuma.

## Mutações

`--faltando: 0 linhas`

```mutacao
arquivo: packages/core/src/retencao/expurgo-da-escola.repository.ts
teste: apps/worker/test/expurgo-da-escola.int.test.ts › a apagada da escola B fica, mesmo mais antiga que a de A
-    delete from mensagem_agente
-    where escola_id = ${escolaId} and id = any(array(
-      select m.id from thread_agente t
+    delete from mensagem_agente
+    where id = any(array(
+      select m.id from thread_agente t
       join mensagem_agente m on m.escola_id = t.escola_id and m.thread_id = t.id
-      where t.escola_id = ${escolaId} and t.apagada_em is not null
+      where t.apagada_em is not null
```

```mutacao
arquivo: packages/core/src/retencao/expurgo-da-escola.repository.ts
teste: apps/worker/test/expurgo-da-escola.int.test.ts › a não apagada do mesmo dia fica
falha: toEqual({ thread: true, mensagens: 1 })
       join mensagem_agente m on m.escola_id = t.escola_id and m.thread_id = t.id
-      where t.escola_id = ${escolaId} and t.apagada_em is not null
+      where t.escola_id = ${escolaId}
```

```mutacao
arquivo: packages/core/src/retencao/expurgo-da-escola.repository.ts
teste: apps/worker/test/expurgo-da-escola.int.test.ts › a não apagada do mesmo dia fica
falha: toEqual({ thread: true, mensagens: 1 })
-      join mensagem_agente m on m.escola_id = t.escola_id and m.thread_id = t.id
+      join mensagem_agente m on m.escola_id = t.escola_id
```

```mutacao
arquivo: packages/core/src/retencao/expurgo-da-escola.repository.ts
teste: apps/worker/test/expurgo-da-escola.int.test.ts › mensagem_agente_apagada: o lote apaga no máximo o limite
       where t.escola_id = ${escolaId} and t.apagada_em is not null
-      limit ${limite}
       for update of m skip locked
```

```mutacao
arquivo: packages/core/src/retencao/expurgo-da-escola.repository.ts
teste: apps/worker/test/expurgo-da-escola.int.test.ts › a mensagem travada é pulada sem espera
       where t.escola_id = ${escolaId} and t.apagada_em is not null
       limit ${limite}
-      for update of m skip locked
+      for update of m
```

```mutacao
arquivo: packages/core/src/retencao/expurgo-da-escola.repository.ts
teste: apps/worker/test/expurgo-da-escola.int.test.ts › a thread que outra transação está mudando não segura
       where t.escola_id = ${escolaId} and t.apagada_em is not null
       limit ${limite}
-      for update of m skip locked
+      for update skip locked
```

```mutacao
arquivo: packages/core/src/retencao/expurgo-da-escola.repository.ts
teste: apps/worker/test/expurgo-da-escola.int.test.ts › a apagada da escola B fica, mesmo mais antiga que a de A
-    delete from thread_agente
-    where escola_id = ${escolaId} and id = any(array(
-      select t.id from thread_agente t
-      where t.escola_id = ${escolaId} and t.apagada_em is not null
+    delete from thread_agente
+    where id = any(array(
+      select t.id from thread_agente t
+      where t.apagada_em is not null
```

```mutacao
arquivo: packages/core/src/retencao/expurgo-da-escola.repository.ts
teste: apps/worker/test/expurgo-da-escola.int.test.ts › a não apagada do mesmo dia fica
falha: expect(await existe('thread_agente', vazia.threadId)).toBe(true)
       select t.id from thread_agente t
-      where t.escola_id = ${escolaId} and t.apagada_em is not null
+      where t.escola_id = ${escolaId}
```

```mutacao
arquivo: packages/core/src/retencao/expurgo-da-escola.repository.ts
teste: apps/worker/test/expurgo-da-escola.int.test.ts › a mensagem travada é pulada sem espera
-        and not exists (select 1 from mensagem_agente m where m.escola_id = t.escola_id and m.thread_id = t.id)
       limit ${limite}
       for update skip locked
     ))
   `,
   mensagem_agente: (escolaId, { agora, meses }, limite) => sql`
```

```mutacao
arquivo: packages/core/src/retencao/expurgo-da-escola.repository.ts
teste: apps/worker/test/expurgo-da-escola.int.test.ts › a não apagada do mesmo dia fica
-        and not exists (select 1 from mensagem_agente m where m.escola_id = t.escola_id and m.thread_id = t.id)
+        and not exists (select 1 from mensagem_agente m where m.escola_id = t.escola_id)
       limit ${limite}
       for update skip locked
```

```mutacao
arquivo: packages/core/src/retencao/expurgo-da-escola.repository.ts
teste: apps/worker/test/expurgo-da-escola.int.test.ts › thread_agente_apagada: o lote apaga no máximo o limite
         and not exists (select 1 from mensagem_agente m where m.escola_id = t.escola_id and m.thread_id = t.id)
-      limit ${limite}
```

```mutacao
arquivo: packages/core/src/retencao/expurgo-da-escola.repository.ts
teste: apps/worker/test/expurgo-da-escola.int.test.ts › a thread que outra transação está mudando não segura
       limit ${limite}
-      for update skip locked
+      for update
     ))
   `,
   mensagem_agente: (escolaId, { agora, meses }, limite) => sql`
```

```mutacao
arquivo: packages/core/src/retencao/expurgo-da-escola.repository.ts
teste: apps/worker/test/expurgo-da-escola.int.test.ts › a apagada no prazo sai na noite
-  conversa_professor: ['mensagem_agente_apagada', 'thread_agente_apagada', 'mensagem_agente', 'thread_agente'],
+  conversa_professor: ['thread_agente_apagada', 'mensagem_agente', 'thread_agente'],
```

```mutacao
arquivo: packages/core/src/retencao/expurgo-da-escola.repository.ts
teste: apps/worker/test/expurgo-da-escola.int.test.ts › a apagada no prazo sai na noite
-  conversa_professor: ['mensagem_agente_apagada', 'thread_agente_apagada', 'mensagem_agente', 'thread_agente'],
+  conversa_professor: ['mensagem_agente_apagada', 'mensagem_agente', 'thread_agente'],
```

```mutacao
arquivo: packages/core/src/retencao/expurgo-da-escola.repository.ts
teste: packages/core/src/retencao/expurgo-da-escola.test.ts › na conversa do professor, o que ele apagou sai antes da regra de idade
-  conversa_professor: ['mensagem_agente_apagada', 'thread_agente_apagada', 'mensagem_agente', 'thread_agente'],
+  conversa_professor: ['mensagem_agente', 'thread_agente', 'mensagem_agente_apagada', 'thread_agente_apagada'],
```

```mutacao
arquivo: apps/api/src/assistente/assistente.service.ts
teste: apps/api/test/expurgo-da-conversa.int.test.ts › o expurgo segura a thread vazia e vencida
-          reaberta = (await exigirDoAnoEmCurso(conversas, indicada, { trava: 'update' })).reaberta
+          reaberta = (await exigirDoAnoEmCurso(conversas, indicada)).reaberta
```

## Recomendações sem aplicar

Da ordem `13_task-r1.md`:

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| `privacy-guardian` e `tenancy-guardian` 1ª (item 1) | Investigar o `Seq Scan` visto uma vez no plano de `mensagem_agente_apagada` | Não reproduzido e sem causa achada: os dois casos de plano passaram 6 vezes seguidas isolados e nas duas rodadas do arquivo inteiro depois da ordem. A falha, se voltar, agora diz a tabela e as linhas estimadas de cada nó. `TODO.md` (ordem `13_task-r2.md`) |
| `infra-guardian` 1ª | Plano dos dois lotes com a escola fora da estatística: o planejador entra por `mensagem_agente_criada_em_idx` e filtra `thread_id` depois; com 20 mil mensagens e 1.000 conversas apagadas, 1,5 s e 2,05 s. Medir fora da estatística, ou escolher primeiro os ids das threads e ler as mensagens por `(escola_id, thread_id)` | `TODO.md`. Muda a forma das duas instruções e os blocos de "Mutações"; o revisor não bloqueia: só o caso com 25% da tabela fora da estatística passa dos 2 s, e o job roda à noite, tenta de novo e tem alerta |
| `infra-guardian` 1ª | `THREAD_VAZIA_E_VENCIDA` usa o mesmo `not exists`; tratar as duas juntas | `TODO.md`, no mesmo item da linha acima |
| `test-engineer` 1ª | Outras três falhas, uma vez cada, em casos que o diff não toca: duas por prazo e uma por um job já `publicado`; não investigadas | `TODO.md`. Fora do diff e sem causa conhecida |

Da ordem `13_task-r2.md`:

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| `test-engineer` 2ª | ``as FKs `set null` da pessoa…`` (`apps/worker/test/expurgo-da-escola.int.test.ts:1764`) tem a mesma causa do bloqueante da 1ª rodada e caiu em 2 das 5 rodadas inteiras: o insert de 10.000 artefatos passa pelo `bancada.pool`, com o prazo de 2 s. Usar `numaTransacaoDePreparacao`; `o lote do trabalho do aluno desce…` (`:1703`) semeia do mesmo jeito. Enquanto não for corrigido, pode deixar o portão ou a esteira vermelhos | `TODO.md` (dono: Implementador, em `/corrigir`), com nome, linha e causa. Corrigir o item que diz "três falhas, uma vez cada", "não investigadas": esta tem causa e se repete |
| `revisor-geral` 2ª e `test-engineer` 2ª | O `Seq Scan` que o `privacy-guardian` e o `tenancy-guardian` viram na 1ª rodada, em `o lote de cada alvo escolhe as linhas por índice…`, segue sem causa achada e sem item com dono. A mensagem nova do caso já traz os dados para investigar se voltar | `TODO.md` (dono: Implementador, em `/corrigir`). A linha que hoje está em "Recomendações sem aplicar" passa a apontar para o item |
| `revisor-geral` 2ª e `test-engineer` 2ª | `numaTransacaoDePreparacao` repete `#comPrazoDaPreparacao` (`apps/worker/test/queue.fixture.ts:383`); movê-la para `QueueFixtures` e fazer o método privado usá-la | `TODO.md` (dono: Implementador, em `/corrigir`), junto do item da primeira linha |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-12-23 00:15:17 | 2026-12-23 00:16:10 | `revisor-geral` | 1 | APROVADO | aa87f697dfaf0e1f0 |
| 2026-12-23 00:15:13 | 2026-12-23 00:17:44 | `conformidade-reviewer` | 1 | APROVADO | a26443a7e7f9a026d |
| 2026-12-23 00:15:11 | 2026-12-23 00:18:53 | `infra-guardian` | 1 | APROVADO | a911ae32718332c29 |
| 2026-12-23 00:15:10 | 2026-12-23 00:23:24 | `privacy-guardian` | 1 | APROVADO | ae7c89f5d63d00cb4 |
| 2026-12-23 00:15:15 | 2026-12-23 00:23:51 | `test-engineer` | 1 | REPROVADO | a8c711c74f46bd25d |
| 2026-12-23 00:15:08 | 2026-12-23 00:24:45 | `tenancy-guardian` | 1 | APROVADO | a988599cec5e50598 |
| 2026-12-23 01:32:22 | 2026-12-23 01:33:01 | `revisor-geral` | 2 | APROVADO | a33a6cc122d64f2d6 |
| 2026-12-23 01:32:19 | 2026-12-23 01:36:50 | `test-engineer` | 2 | APROVADO | a865c3808cd48c6d6 |
