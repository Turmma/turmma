# Tarefa 1.0 — O banco aceita várias conversas, e o código continua com uma

**Funcionalidade:** chat-e-ferramentas-professor · **Depende de:** nenhuma
**Subagentes obrigatórios:** `tenancy-guardian`, `privacy-guardian`, `infra-guardian`, `conformidade-reviewer`
**Porte:** grande

## Objetivo

A conversa ganha título, data da última mensagem e exclusão lógica, sem mudar nada para a professora. O código desta tarefa
funciona também com o banco da 2.0 (sem o índice único).

## Contexto necessário

- `techspec.md` §3 (M1), §7, §7c ("Migration"), §11
- `prd.md` RF6, §8
- `cenarios.md` §1: as linhas (1.0)
- `.claude/rules/` 60 e 80 (itens 8 e 9)
- Código: `conversa.repository.ts` (`garantirThread`, `#thread`, `anteriores`); `titular/troca-de-nome.ts` (`ColunaDaTroca.tabela`
  e a prova do índice de cada coluna); `titular/leitura-do-titular.ts:254`; `shared/privacidade/classificacao.ts:48`

## Subtarefas

- [x] 1.1 — `0080`, só expansão: as três colunas, `atualizada_em` da última mensagem (ou `criada_em`), o check de 1 a 80, `thread_agente_lista_idx` e o índice que a troca de nome pede
- [x] 1.2 — Conversa em uso = a mais recente não apagada (`atualizada_em desc, id desc`); só insere se não há nenhuma; `anteriores` e `#thread` presos a ela; a mensagem nova grava `atualizada_em`
- [x] 1.3 — `conteudoDaMensagemDoAgenteSchema` lê `artefato_gerado`; a rota de hoje o devolve como texto "Criado em Criados: <título>"
- [x] 1.4 — `thread_agente.titulo` na troca de nome (limite 80)
- [x] 1.5 — As três colunas no arquivo do titular, só na `completa`, e em `classificacao.ts`
- [x] 1.6 — `docs/lgpd.md`, a linha da conversa: título, nome parcial que o corte deixa, várias conversas, apagar sem auditoria (desvio da §11) e "a mensagem longa não é gravada"; `docs/modelo-de-dados.md`
- [x] 1.7 — Testes

## Arquivos previstos

|Arquivo|Novo ou alterado|
|---|---|
|`packages/core/drizzle/0080_conversas_do_professor.sql`|novo|
|`packages/core/drizzle/meta/`|alterado|
|`packages/core/src/db/schema/thread-agente.ts`|alterado|
|`packages/core/src/db/migracao-conversas.int.test.ts`|novo|
|`apps/api/src/assistente/conversa.repository.ts`|alterado|
|`apps/api/src/assistente/assistente.service.ts`|alterado|
|`apps/api/src/assistente/assistente.int.test.ts`|alterado|
|`packages/shared/src/assistente/conversa.ts`|alterado|
|`packages/shared/src/assistente/assistente.test.ts`|alterado|
|`packages/shared/src/privacidade/classificacao.ts`|alterado|
|`packages/core/src/titular/troca-de-nome.ts`|alterado|
|`packages/core/src/titular/leitura-do-titular.ts`|alterado|
|`packages/core/src/titular/leitura-do-titular.test.ts`|alterado|
|`apps/worker/test/eliminar-titular.int.test.ts`|alterado|
|`apps/api/test/arquivo-do-titular.int.test.ts`|alterado|
|`packages/core/src/db/schema/mvp/mvp-tables.int.test.ts`|alterado (`thread_agente.titulo` no catálogo de texto livre, D66)|
|`docs/lgpd.md`|alterado|
|`docs/modelo-de-dados.md`|alterado|

## Testes que provam a regra

|Cenário|Tipo|O que prova|O que distingue|Caso|
|---|---|---|---|---|
|RF6: M1 na thread antiga|migration|ganha o título padrão|banco parado na migration anterior|`packages/core/src/db/migracao-conversas.int.test.ts › a thread antiga ganha o título padrão, e nenhuma nasce apagada`|
|RF6: `atualizada_em`|migration|é a da última mensagem|mensagem dias depois de `criada_em`|`` packages/core/src/db/migracao-conversas.int.test.ts › `atualizada_em` é a da última mensagem da própria thread, dias depois de `criada_em` ``|
|Thread vazia|migration|`atualizada_em` = `criada_em`, sem nulo|thread sem mensagem|`` packages/core/src/db/migracao-conversas.int.test.ts › a thread sem mensagem fica com `atualizada_em` igual a `criada_em`, sem nulo ``|
|RF6: insert do código anterior|migration|passa sem `titulo`|insert literal, sem a coluna|`` packages/core/src/db/migracao-conversas.int.test.ts › o `insert` do código anterior, sem `titulo`, passa e ganha os padrões ``|
|M1 só expande|migration|nenhuma coluna nem mensagem some|retrato antes e depois|`packages/core/src/db/migracao-conversas.int.test.ts › só expande: nenhuma coluna nem mensagem some, as linhas continuam como eram e as três colunas novas são a única diferença`|
|Check do título|migration|1 e 80 entram; 0 e 81 não|os quatro valores|`packages/core/src/db/migracao-conversas.int.test.ts › o título aceita 1 e 80 letras, e recusa 0 e 81, pelo check`|
|RF6: dois envios sem o índice único|integração|caem na B, nenhuma thread nasce|A antiga, B recente, C apagada e mais nova|`apps/api/src/assistente/assistente.int.test.ts › dois envios caem na conversa B, a mais recente não apagada, e nenhuma thread nasce`|
|RF6: leitura|integração|só mensagens da B|mensagem em A e em C|`apps/api/src/assistente/assistente.int.test.ts › a leitura traz só as mensagens da conversa B, nenhuma da A, da E ou da apagada`|
|RF6: turnos|integração|o falso recebe só os da B|turno em A|`apps/api/src/assistente/assistente.int.test.ts › os turnos que vão ao modelo são só os da conversa B`|
|RF6: envio|integração|`atualizada_em` da B sobe|data anterior gravada pelo banco|`` apps/api/src/assistente/assistente.int.test.ts › a `atualizada_em` da conversa sobe com a mensagem da professora e de novo com a resposta, e a das outras fica ``|
|Só apagadas|integração|o envio cria uma thread|só C existe|`apps/api/src/assistente/assistente.int.test.ts › só há conversa apagada: o envio cria uma thread, e a apagada não recebe nada`|
|Dono|integração|a thread da colega não é escolhida|a da colega é a mais nova|`apps/api/src/assistente/assistente.int.test.ts › a conversa mais nova da colega, e a de outro agente, não são a conversa em uso`|
|Ano|integração|a thread de 2025 não é escolhida|a de 2025 é a mais nova|`apps/api/src/assistente/assistente.int.test.ts › a conversa mais nova do ano letivo anterior não é a conversa em uso`|
|Dois primeiros envios em paralelo|concorrência|uma thread, duas mensagens|`Promise.all`, sem thread antes, índice presente|`apps/api/src/assistente/assistente.int.test.ts › dois primeiros envios ao mesmo tempo, sem conversa antes: uma thread, com as duas mensagens`|
|RF6: `artefato_gerado`|unidade|lido como "Criado em Criados: <título>"|tipo que esta versão não grava|`` packages/shared/src/assistente/assistente.test.ts › o `artefato_gerado`, que esta versão não grava, é lido como o texto "Criado em Criados: <título>", sem citação ``|
|Regra 20: troca de nome|worker|nome sai do `titulo`|nome só no `titulo`|`apps/worker/test/eliminar-titular.int.test.ts › o nome que só está no título da conversa sai dele, e o mesmo título na outra escola fica`|
|Regra 20: outra escola|worker|título igual em B fica|mesmo nome em B|`apps/worker/test/eliminar-titular.int.test.ts › o nome que só está no título da conversa sai dele, e o mesmo título na outra escola fica`|
|Regra 20: título de 78 a 80|worker|corta em 80, sem violar o check|troca que alonga|`apps/worker/test/eliminar-titular.int.test.ts › o título de 80 letras em que o nome curto alonga o texto é cortado em 80, em vez de o check derrubar a eliminação`|
|Regra 20: arquivo `completa`|integração|traz as três colunas|título e `apagada_em` preenchidos|`apps/api/test/arquivo-do-titular.int.test.ts › o professor: cada tabela que ele tem aparece, com o e-mail da conta, e nada do colega nem de outra escola da mesma conta`|
|Regra 20: `coordenacao`|unidade|segue sem a conversa|mesma professora, com thread|`packages/core/src/titular/leitura-do-titular.test.ts › a versão da coordenação não lê a conversa do professor, a entrada das execuções, o texto do modelo nem a justificativa`|

## Como testar

- **Migration:** `packages/core/src/db/migracao-f4b.int.test.ts › só expande: nenhuma coluna nem linha some…`; muda a tag de `pastaAte` e o dado semeado.
- **Convivência:** `apps/api/src/assistente/assistente.int.test.ts › a conversa anterior acompanha a nova como turnos…` e `a mesma chave de envio duas vezes ao mesmo tempo…`; tire o índice no `beforeAll` e recrie no `afterAll`, mesmo com falha.
- **Titular:** `apps/worker/test/eliminar-titular.int.test.ts › o nome curto que alonga o texto…`; `packages/core/src/titular/leitura-do-titular.test.ts › a versão da coordenação não lê a conversa do professor…`.
- **Apoio:** `montarEscolaComAssistente`, `FilaDeIa`.
- **Comando:** `npx vitest run --project integracao <arquivo>` (unidade: `--project unidade`).
- **Armadilha:** a mutação da troca de nome só fica vermelha com o nome apenas no `titulo`.

## Autoconferência

As 13 perguntas do `task-template.md`.

1. **Mutações:** na seção própria; o que o `--faltando` não vê (ordenação, as duas chamadas de `#marcarAtualizada`, o `update` da migration, o membro da união) também tem bloco.
2. **Texto na tela:** nenhuma tela muda. `grep -rn 'Criado em Criados' e2e apps/web/src` não devolveu nada.
3. **Segundo dado:** quatro conversas (A, B, E e a apagada C), em que a mais recente não é a primeira nem a última criada; colega, outro agente e ano anterior com conversa mais nova; nome de aluno só no título; escola B com o mesmo título.
4. **Checagem anterior:** o envio passa por turma e material antes de `garantirThread` (`montarEscolaComAssistente` cria os dois). Os casos sem o índice o derrubam no `beforeAll`: com ele, "inserir antes de ler" não se vê.
5. **Resultado:** thread de cada mensagem gravada, contagem de threads, entrada entregue ao modelo falso, texto e data lidos do banco.
6. **Guarda nova:** nenhuma.
7. **Comentários e docs:** o que é de tarefa futura (várias conversas, apagar, mensagem longa) leva o número dela em `docs/lgpd.md`. "Nada grava o `artefato_gerado`": `grep -rn 'artefato_gerado' apps/*/src packages/*/src`, sem os testes, só devolve `packages/shared/src/assistente/conversa.ts`. "Sete colunas" da troca de nome: `grep -rn 'sete colunas'` em `docs/`, `apps/*/src`, `packages/*/src`, `techspec.md` e `cenarios.md` voltou vazio.
8. **Divergências:** abaixo.
9. **Peça que já existe:** `ConversaRepository`, `FilaDeIa`, `montarAnoAnterior`, `esperarNaTrava`, `SessaoFixtures` (segundo pool).
10. **Concorrência:** dois primeiros envios em `Promise.all` e a ordem forçada de duas transações em `garantirThread`.
11. **Isolamento:** a colega da mesma escola; a cláusula de escola é defesa em profundidade, porque o `usuario` é por escola (Tech Spec §6).
12. **Guardiões:** tenancy, escopo do contexto no repository; privacy, `docs/lgpd.md`, arquivo do titular e troca de nome; infra, migration só de expansão, `lock_timeout`, tabela de uma linha por professor e ano, índices começando pela escola. `achados/indice.md`: só a revisão da spec; o `default` do título e a tolerância sem o índice (infra-guardian) e a linha da `lgpd.md` (privacy-guardian) estão atendidos.
13. **Medida:** nenhum número de RF a medir nesta tarefa.

## Fora do escopo desta tarefa

O índice único e o check do conteúdo (2.0). Gravar `artefato_gerado` (4.0). Nenhuma rota nova.

## Divergências resolvidas nesta tarefa

| Divergência | Motivo | Onde está na spec |
|---|---|---|
| `thread_agente_escola_id_idx` `(escola_id, id)`, além do índice da lista que a §3 desenhava | é o índice que a troca de nome pede (subtarefa 1.1): cada faixa desce por ele | `techspec.md` §3 (M1); `cenarios.md` §1 (RF6, índices da M1) |
| `CLASSIFICACAO_DAS_TABELAS` não ganha coluna: só o comentário muda (subtarefa 1.5) | a classificação é por tabela | `techspec.md` §7 (Arquivo do titular); `cenarios.md` §1 (RF6, arquivo `completa`) |
| Até a 4.0, o `artefato_gerado` lido entra também nos turnos, como texto | a leitura o transforma em texto no esquema, e nada o grava antes da 4.0, que o tira dos turnos | `techspec.md` §5, depois do item 7; `cenarios.md` §1 (RF6, turnos até a 4.0) |

## Mutações

`--faltando`: 18 linhas (13 blocos, 5 motivos). Os 5 motivos:

- `eq(threadAgente.escolaId, escolaId)`, nas duas consultas de `conversa.repository.ts`: o `usuario` é por escola, e o id da thread é único; nenhum caso distingue (defesa em profundidade, Tech Spec §6).
- `eq(threadAgente.anoLetivoId, anoLetivoId)` no `update` de `#marcarAtualizada`: o id é único, e a mensagem de outro ano cai antes na FK. A da consulta `#emUso` tem bloco.
- `thread-agente.ts` (índice e check do drizzle): o banco nasce da migration `0080`, onde estão os blocos; o schema em TypeScript não é executado.

```mutacao
arquivo: apps/api/src/assistente/conversa.repository.ts
teste: apps/api/src/assistente/assistente.int.test.ts › a conversa mais nova do ano letivo anterior não é a conversa em uso
- .where(and(eq(threadAgente.escolaId, escolaId), eq(threadAgente.anoLetivoId, anoLetivoId), eq(threadAgente.usuarioId, usuarioId), eq(threadAgente.agente, AGENTE), isNull(threadAgente.apagadaEm)))
+ .where(and(eq(threadAgente.escolaId, escolaId), eq(threadAgente.usuarioId, usuarioId), eq(threadAgente.agente, AGENTE), isNull(threadAgente.apagadaEm)))
```

```mutacao
arquivo: apps/api/src/assistente/conversa.repository.ts
teste: apps/api/src/assistente/assistente.int.test.ts › a conversa mais nova da colega, e a de outro agente, não são a conversa em uso
- .where(and(eq(threadAgente.escolaId, escolaId), eq(threadAgente.anoLetivoId, anoLetivoId), eq(threadAgente.usuarioId, usuarioId), eq(threadAgente.agente, AGENTE), isNull(threadAgente.apagadaEm)))
+ .where(and(eq(threadAgente.escolaId, escolaId), eq(threadAgente.anoLetivoId, anoLetivoId), eq(threadAgente.agente, AGENTE), isNull(threadAgente.apagadaEm)))
```

```mutacao
arquivo: apps/api/src/assistente/conversa.repository.ts
teste: apps/api/src/assistente/assistente.int.test.ts › a conversa mais nova da colega, e a de outro agente, não são a conversa em uso
- .where(and(eq(threadAgente.escolaId, escolaId), eq(threadAgente.anoLetivoId, anoLetivoId), eq(threadAgente.usuarioId, usuarioId), eq(threadAgente.agente, AGENTE), isNull(threadAgente.apagadaEm)))
+ .where(and(eq(threadAgente.escolaId, escolaId), eq(threadAgente.anoLetivoId, anoLetivoId), eq(threadAgente.usuarioId, usuarioId), isNull(threadAgente.apagadaEm)))
```

```mutacao
arquivo: apps/api/src/assistente/conversa.repository.ts
teste: apps/api/src/assistente/assistente.int.test.ts › só há conversa apagada: o envio cria uma thread, e a apagada não recebe nada
- .where(and(eq(threadAgente.escolaId, escolaId), eq(threadAgente.anoLetivoId, anoLetivoId), eq(threadAgente.usuarioId, usuarioId), eq(threadAgente.agente, AGENTE), isNull(threadAgente.apagadaEm)))
+ .where(and(eq(threadAgente.escolaId, escolaId), eq(threadAgente.anoLetivoId, anoLetivoId), eq(threadAgente.usuarioId, usuarioId), eq(threadAgente.agente, AGENTE)))
```

```mutacao
arquivo: apps/api/src/assistente/conversa.repository.ts
teste: apps/api/src/assistente/assistente.int.test.ts › dois envios caem na conversa B, a mais recente não apagada, e nenhuma thread nasce
- .orderBy(desc(threadAgente.atualizadaEm), desc(threadAgente.id))
+ .orderBy(threadAgente.criadaEm, desc(threadAgente.id))
```

```mutacao
arquivo: apps/api/src/assistente/conversa.repository.ts
teste: apps/api/src/assistente/assistente.int.test.ts › dois envios caem na conversa B, a mais recente não apagada, e nenhuma thread nasce
- .orderBy(desc(threadAgente.atualizadaEm), desc(threadAgente.id))
+ .orderBy(desc(threadAgente.criadaEm), desc(threadAgente.id))
```

```mutacao
arquivo: apps/api/src/assistente/conversa.repository.ts
teste: apps/api/src/assistente/assistente.int.test.ts › duas conversas atualizadas no mesmo instante: vale a de id maior
- .orderBy(desc(threadAgente.atualizadaEm), desc(threadAgente.id))
+ .orderBy(desc(threadAgente.atualizadaEm), threadAgente.id)
```

```mutacao
arquivo: apps/api/src/assistente/conversa.repository.ts
teste: apps/api/src/assistente/assistente.int.test.ts › dois envios caem na conversa B, a mais recente não apagada, e nenhuma thread nasce
- if (emUso !== undefined) return emUso
```

```mutacao
arquivo: apps/api/src/assistente/conversa.repository.ts
teste: apps/api/src/assistente/assistente.int.test.ts › a segunda primeira mensagem, que não vê a thread ainda não confirmada da primeira, espera e usa a mesma, sem erro
- .onConflictDoNothing()
```

```mutacao
arquivo: apps/api/src/assistente/conversa.repository.ts
teste: apps/api/src/assistente/assistente.int.test.ts › a leitura traz só as mensagens da conversa B, nenhuma da A, da E ou da apagada
- eq(mensagemAgente.threadId, this.#emUso()),
```

```mutacao
arquivo: apps/api/src/assistente/conversa.repository.ts
teste: apps/api/src/assistente/assistente.int.test.ts › a `atualizada_em` da conversa sobe com a mensagem da professora e de novo com a resposta, e a das outras fica
  disciplinaId: mensagem.disciplinaId,
  })
- await this.#marcarAtualizada(threadId)
```

```mutacao
arquivo: apps/api/src/assistente/conversa.repository.ts
teste: apps/api/src/assistente/assistente.int.test.ts › a `atualizada_em` da conversa sobe com a mensagem da professora e de novo com a resposta, e a das outras fica
  if (gravada === undefined) throw new InvariantException('mensagem do Assistente não gravada')
- await this.#marcarAtualizada(threadId)
```

```mutacao
arquivo: apps/api/src/assistente/conversa.repository.ts
teste: apps/api/src/assistente/assistente.int.test.ts › a data só sobe em conversa do Assistente, não apagada, de quem grava: a da colega, a apagada e a de outro agente ficam
- .where(and(eq(threadAgente.escolaId, escolaId), eq(threadAgente.anoLetivoId, anoLetivoId), eq(threadAgente.usuarioId, usuarioId), eq(threadAgente.agente, AGENTE), isNull(threadAgente.apagadaEm), eq(threadAgente.id, threadId)))
+ .where(and(eq(threadAgente.escolaId, escolaId), eq(threadAgente.anoLetivoId, anoLetivoId), eq(threadAgente.agente, AGENTE), isNull(threadAgente.apagadaEm), eq(threadAgente.id, threadId)))
```

```mutacao
arquivo: apps/api/src/assistente/conversa.repository.ts
teste: apps/api/src/assistente/assistente.int.test.ts › a data só sobe em conversa do Assistente, não apagada, de quem grava: a da colega, a apagada e a de outro agente ficam
- .where(and(eq(threadAgente.escolaId, escolaId), eq(threadAgente.anoLetivoId, anoLetivoId), eq(threadAgente.usuarioId, usuarioId), eq(threadAgente.agente, AGENTE), isNull(threadAgente.apagadaEm), eq(threadAgente.id, threadId)))
+ .where(and(eq(threadAgente.escolaId, escolaId), eq(threadAgente.anoLetivoId, anoLetivoId), eq(threadAgente.usuarioId, usuarioId), isNull(threadAgente.apagadaEm), eq(threadAgente.id, threadId)))
```

```mutacao
arquivo: apps/api/src/assistente/conversa.repository.ts
teste: apps/api/src/assistente/assistente.int.test.ts › a data só sobe em conversa do Assistente, não apagada, de quem grava: a da colega, a apagada e a de outro agente ficam
- .where(and(eq(threadAgente.escolaId, escolaId), eq(threadAgente.anoLetivoId, anoLetivoId), eq(threadAgente.usuarioId, usuarioId), eq(threadAgente.agente, AGENTE), isNull(threadAgente.apagadaEm), eq(threadAgente.id, threadId)))
+ .where(and(eq(threadAgente.escolaId, escolaId), eq(threadAgente.anoLetivoId, anoLetivoId), eq(threadAgente.usuarioId, usuarioId), eq(threadAgente.agente, AGENTE), eq(threadAgente.id, threadId)))
```

```mutacao
arquivo: apps/api/src/assistente/conversa.repository.ts
teste: apps/api/src/assistente/assistente.int.test.ts › a `atualizada_em` da conversa sobe com a mensagem da professora e de novo com a resposta, e a das outras fica
- .where(and(eq(threadAgente.escolaId, escolaId), eq(threadAgente.anoLetivoId, anoLetivoId), eq(threadAgente.usuarioId, usuarioId), eq(threadAgente.agente, AGENTE), isNull(threadAgente.apagadaEm), eq(threadAgente.id, threadId)))
+ .where(and(eq(threadAgente.escolaId, escolaId), eq(threadAgente.anoLetivoId, anoLetivoId), eq(threadAgente.usuarioId, usuarioId), eq(threadAgente.agente, AGENTE), isNull(threadAgente.apagadaEm)))
```

```mutacao
arquivo: packages/core/drizzle/0080_conversas_do_professor.sql
teste: packages/core/src/db/migracao-conversas.int.test.ts › o título aceita 1 e 80 letras, e recusa 0 e 81, pelo check
- ALTER TABLE "thread_agente" ADD CONSTRAINT "thread_agente_titulo_valido" CHECK (char_length("thread_agente"."titulo") between 1 and 80);
+ ALTER TABLE "thread_agente" ADD CONSTRAINT "thread_agente_titulo_valido" CHECK (char_length("thread_agente"."titulo") between 1 and 81);
```

```mutacao
arquivo: packages/core/drizzle/0080_conversas_do_professor.sql
teste: packages/core/src/db/migracao-conversas.int.test.ts › o título aceita 1 e 80 letras, e recusa 0 e 81, pelo check
- ALTER TABLE "thread_agente" ADD CONSTRAINT "thread_agente_titulo_valido" CHECK (char_length("thread_agente"."titulo") between 1 and 80);
+ ALTER TABLE "thread_agente" ADD CONSTRAINT "thread_agente_titulo_valido" CHECK (char_length("thread_agente"."titulo") between 0 and 80);
```

```mutacao
arquivo: packages/core/drizzle/0080_conversas_do_professor.sql
teste: packages/core/src/db/migracao-conversas.int.test.ts › a thread antiga ganha o título padrão, e nenhuma nasce apagada
- ALTER TABLE "thread_agente" ADD COLUMN "titulo" text DEFAULT 'Conversa com o Assistente' NOT NULL;--> statement-breakpoint
+ ALTER TABLE "thread_agente" ADD COLUMN "titulo" text DEFAULT 'Conversa' NOT NULL;--> statement-breakpoint
```

```mutacao
arquivo: packages/core/drizzle/0080_conversas_do_professor.sql
teste: packages/core/src/db/migracao-conversas.int.test.ts › `atualizada_em` é a da última mensagem da própria thread, dias depois de `criada_em`
- (SELECT max(m."criada_em") FROM "mensagem_agente" m WHERE m."escola_id" = t."escola_id" AND m."thread_id" = t."id"),
```

```mutacao
arquivo: packages/core/drizzle/0080_conversas_do_professor.sql
teste: packages/core/src/db/migracao-conversas.int.test.ts › `atualizada_em` é a da última mensagem da própria thread, dias depois de `criada_em`
- (SELECT max(m."criada_em") FROM "mensagem_agente" m WHERE m."escola_id" = t."escola_id" AND m."thread_id" = t."id"),
+ (SELECT min(m."criada_em") FROM "mensagem_agente" m WHERE m."escola_id" = t."escola_id" AND m."thread_id" = t."id"),
```

```mutacao
arquivo: packages/core/drizzle/0080_conversas_do_professor.sql
teste: packages/core/src/db/migracao-conversas.int.test.ts › `atualizada_em` é a da última mensagem da própria thread, dias depois de `criada_em`
- (SELECT max(m."criada_em") FROM "mensagem_agente" m WHERE m."escola_id" = t."escola_id" AND m."thread_id" = t."id"),
+ (SELECT max(m."criada_em") FROM "mensagem_agente" m WHERE m."escola_id" = t."escola_id"),
```

```mutacao
arquivo: packages/core/drizzle/0080_conversas_do_professor.sql
teste: packages/core/src/db/migracao-conversas.int.test.ts › a thread sem mensagem fica com `atualizada_em` igual a `criada_em`, sem nulo
  (SELECT max(m."criada_em") FROM "mensagem_agente" m WHERE m."escola_id" = t."escola_id" AND m."thread_id" = t."id"),
- t."criada_em"
+ now()
```

```mutacao
arquivo: packages/core/drizzle/0080_conversas_do_professor.sql
teste: packages/core/src/db/migracao-conversas.int.test.ts › o índice da lista é parcial e na ordem da consulta, o da troca de nome começa pela escola, e o único por pessoa continua
- CREATE INDEX "thread_agente_lista_idx" ON "thread_agente" USING btree ("escola_id","usuario_id","atualizada_em" DESC NULLS FIRST,"id" DESC NULLS FIRST) WHERE "thread_agente"."agente" = 'assistente_de_ensino' and "thread_agente"."apagada_em" is null;--> statement-breakpoint
+ CREATE INDEX "thread_agente_lista_idx" ON "thread_agente" USING btree ("escola_id","usuario_id","atualizada_em" DESC NULLS FIRST,"id" DESC NULLS FIRST) WHERE "thread_agente"."agente" = 'assistente_de_ensino';--> statement-breakpoint
```

```mutacao
arquivo: packages/core/drizzle/0080_conversas_do_professor.sql
teste: packages/core/src/db/migracao-conversas.int.test.ts › o índice da lista é parcial e na ordem da consulta, o da troca de nome começa pela escola, e o único por pessoa continua
- CREATE INDEX "thread_agente_escola_id_idx" ON "thread_agente" USING btree ("escola_id","id");--> statement-breakpoint
```

```mutacao
arquivo: packages/core/src/titular/troca-de-nome.ts
teste: apps/worker/test/eliminar-titular.int.test.ts › o nome que só está no título da conversa sai dele, e o mesmo título na outra escola fica
- { tabela: 'thread_agente', coluna: 'titulo', tipo: 'text', anulavel: false, limite: 80 },
```

```mutacao
arquivo: packages/core/src/titular/troca-de-nome.ts
teste: apps/worker/test/eliminar-titular.int.test.ts › o título de 80 letras em que o nome curto alonga o texto é cortado em 80, em vez de o check derrubar a eliminação
- { tabela: 'thread_agente', coluna: 'titulo', tipo: 'text', anulavel: false, limite: 80 },
+ { tabela: 'thread_agente', coluna: 'titulo', tipo: 'text', anulavel: false },
```

```mutacao
arquivo: packages/core/src/titular/leitura-do-titular.ts
teste: packages/core/src/titular/leitura-do-titular.test.ts › a versão da coordenação não lê a conversa do professor, a entrada das execuções, o texto do modelo nem a justificativa
- sql`select ${selectColumns('id', 'ano_letivo_id', 'agente', 'titulo', 'criada_em', 'atualizada_em', 'apagada_em')} from thread_agente t where t.escola_id = ${escolaId} and t.usuario_id = ${titularId}`,
+ sql`select ${selectColumns('id', 'ano_letivo_id', 'agente', 'criada_em', 'atualizada_em', 'apagada_em')} from thread_agente t where t.escola_id = ${escolaId} and t.usuario_id = ${titularId}`,
```

```mutacao
arquivo: packages/core/src/titular/leitura-do-titular.ts
teste: packages/core/src/titular/leitura-do-titular.test.ts › a versão da coordenação não lê a conversa do professor, a entrada das execuções, o texto do modelo nem a justificativa
- sql`select ${selectColumns('id', 'ano_letivo_id', 'agente', 'titulo', 'criada_em', 'atualizada_em', 'apagada_em')} from thread_agente t where t.escola_id = ${escolaId} and t.usuario_id = ${titularId}`,
+ sql`select ${selectColumns('id', 'ano_letivo_id', 'agente', 'titulo', 'criada_em', 'apagada_em')} from thread_agente t where t.escola_id = ${escolaId} and t.usuario_id = ${titularId}`,
```

```mutacao
arquivo: packages/core/src/titular/leitura-do-titular.ts
teste: packages/core/src/titular/leitura-do-titular.test.ts › a versão da coordenação não lê a conversa do professor, a entrada das execuções, o texto do modelo nem a justificativa
- sql`select ${selectColumns('id', 'ano_letivo_id', 'agente', 'titulo', 'criada_em', 'atualizada_em', 'apagada_em')} from thread_agente t where t.escola_id = ${escolaId} and t.usuario_id = ${titularId}`,
+ sql`select ${selectColumns('id', 'ano_letivo_id', 'agente', 'titulo', 'criada_em', 'atualizada_em')} from thread_agente t where t.escola_id = ${escolaId} and t.usuario_id = ${titularId}`,
```

```mutacao
arquivo: packages/core/src/titular/leitura-do-titular.ts
teste: apps/api/test/architecture.test.ts › as tabelas lidas são exatamente as que a classificação põe no arquivo, e nenhuma coluna fica sem destino
- colunas: ['id', 'ano_letivo_id', 'agente', 'titulo', 'criada_em', 'atualizada_em', 'apagada_em'],
+ colunas: ['id', 'ano_letivo_id', 'agente', 'criada_em', 'atualizada_em', 'apagada_em'],
```

```mutacao
arquivo: packages/shared/src/assistente/conversa.ts
teste: packages/shared/src/assistente/assistente.test.ts › o `artefato_gerado`, que esta versão não grava, é lido como o texto "Criado em Criados: <título>", sem citação
- artefatoGeradoSchema,
```

```mutacao
arquivo: packages/shared/src/assistente/conversa.ts
teste: packages/shared/src/assistente/assistente.test.ts › o `artefato_gerado` fora da forma não é lido: campo a mais, id que não é uuid, ferramenta de fora da conversa e título vazio ou de 161 letras
falha: toBe(false)
- .strictObject({ tipo: z.literal('artefato_gerado'), artefatoId: z.uuid(), ferramenta: z.enum([...FERRAMENTAS_GERADORAS, 'rubrica']), titulo: z.string().min(1).max(TAMANHO_MAXIMO_DO_TITULO_DE_ARTEFATO) })
+ .object({ tipo: z.literal('artefato_gerado'), artefatoId: z.uuid(), ferramenta: z.enum([...FERRAMENTAS_GERADORAS, 'rubrica']), titulo: z.string().min(1).max(TAMANHO_MAXIMO_DO_TITULO_DE_ARTEFATO) })
```

```mutacao
arquivo: packages/shared/src/assistente/conversa.ts
teste: packages/shared/src/assistente/assistente.test.ts › o `artefato_gerado` fora da forma não é lido: campo a mais, id que não é uuid, ferramenta de fora da conversa e título vazio ou de 161 letras
falha: toBe(false)
- .strictObject({ tipo: z.literal('artefato_gerado'), artefatoId: z.uuid(), ferramenta: z.enum([...FERRAMENTAS_GERADORAS, 'rubrica']), titulo: z.string().min(1).max(TAMANHO_MAXIMO_DO_TITULO_DE_ARTEFATO) })
+ .strictObject({ tipo: z.literal('artefato_gerado'), artefatoId: z.string(), ferramenta: z.enum([...FERRAMENTAS_GERADORAS, 'rubrica']), titulo: z.string().min(1).max(TAMANHO_MAXIMO_DO_TITULO_DE_ARTEFATO) })
```

```mutacao
arquivo: packages/shared/src/assistente/conversa.ts
teste: packages/shared/src/assistente/assistente.test.ts › o `artefato_gerado` fora da forma não é lido: campo a mais, id que não é uuid, ferramenta de fora da conversa e título vazio ou de 161 letras
falha: toBe(false)
- .strictObject({ tipo: z.literal('artefato_gerado'), artefatoId: z.uuid(), ferramenta: z.enum([...FERRAMENTAS_GERADORAS, 'rubrica']), titulo: z.string().min(1).max(TAMANHO_MAXIMO_DO_TITULO_DE_ARTEFATO) })
+ .strictObject({ tipo: z.literal('artefato_gerado'), artefatoId: z.uuid(), ferramenta: z.enum([...FERRAMENTAS_GERADORAS, 'rubrica', 'adaptacao']), titulo: z.string().min(1).max(TAMANHO_MAXIMO_DO_TITULO_DE_ARTEFATO) })
```

```mutacao
arquivo: packages/shared/src/assistente/conversa.ts
teste: packages/shared/src/assistente/assistente.test.ts › o `artefato_gerado` fora da forma não é lido: campo a mais, id que não é uuid, ferramenta de fora da conversa e título vazio ou de 161 letras
falha: toBe(false)
- .strictObject({ tipo: z.literal('artefato_gerado'), artefatoId: z.uuid(), ferramenta: z.enum([...FERRAMENTAS_GERADORAS, 'rubrica']), titulo: z.string().min(1).max(TAMANHO_MAXIMO_DO_TITULO_DE_ARTEFATO) })
+ .strictObject({ tipo: z.literal('artefato_gerado'), artefatoId: z.uuid(), ferramenta: z.enum([...FERRAMENTAS_GERADORAS, 'rubrica']), titulo: z.string().min(0).max(TAMANHO_MAXIMO_DO_TITULO_DE_ARTEFATO) })
```

```mutacao
arquivo: packages/shared/src/assistente/conversa.ts
teste: packages/shared/src/assistente/assistente.test.ts › o `artefato_gerado` fora da forma não é lido: campo a mais, id que não é uuid, ferramenta de fora da conversa e título vazio ou de 161 letras
falha: toBe(false)
- const TAMANHO_MAXIMO_DO_TITULO_DE_ARTEFATO = 160
+ const TAMANHO_MAXIMO_DO_TITULO_DE_ARTEFATO = 161
```

```mutacao
arquivo: packages/shared/src/assistente/conversa.ts
teste: packages/shared/src/assistente/assistente.test.ts › o `artefato_gerado`, que esta versão não grava, é lido como o texto "Criado em Criados: <título>", sem citação
- const TAMANHO_MAXIMO_DO_TITULO_DE_ARTEFATO = 160
+ const TAMANHO_MAXIMO_DO_TITULO_DE_ARTEFATO = 159
```

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| tenancy-guardian, privacy-guardian, test-engineer, conformidade-reviewer, infra-guardian (1ª) | `proposta.command.ts` (`preparar`): ler os turnos pela `pergunta.threadId`, mantendo a cláusula de dono, com o caso "outra conversa vira a mais recente entre o 202 e o preparar" | Tarefa 2.0, subtarefa 2.4 ("Turnos só da conversa da pergunta") |
| tenancy-guardian (1ª) | `saveDoUsuario` e `saveDoAgente` conferem o dono da thread, com teste usando a thread da colega, antes de o id vir do cliente | Tarefa 2.0, que recebe `conversaId` (subtarefa 2.3) |
| conformidade-reviewer (1ª) | Provar que o título é cópia cortada do que a professora escreveu, nunca gerado pelo modelo | Tarefa 2.0, subtarefa 2.2 (`tituloDaConversa`) |
| test-engineer (1ª) | Caso próprio para dois primeiros envios em paralelo sem o índice único | Tarefa 2.0, que tira o índice |
| infra-guardian (1ª) | Medir `anteriores` também com a escola fora da estatística | Tarefa 2.0 |
| infra-guardian (1ª) | `greatest(atualizada_em, now())` em `#marcarAtualizada` | Tarefa 2.0: muda comportamento e a 2.0 é quem passa a ter várias conversas ordenadas por essa coluna |
| revisor-geral (1ª) | Cabeçalho de `thread-agente.ts` ("uma thread por pessoa, agente e ano") | Tarefa 2.0, que tira o índice e altera o schema |
| revisor-geral (1ª) | `docs/mvp-contratos.md:215` sem as três colunas | Tarefa 3.0, que já lista o arquivo; a 1.0 não o toca |
| revisor-geral (1ª) | Uma constante só para o limite de 160 do título de artefato | Tarefa 4.0, que passa a gravar o `artefato_gerado` |
| privacy-guardian (1ª) | O comentário de `packages/core/src/auditoria/acoes.ts:70-74` cita só `mensagem_agente` como trocada sem entrada por linha | `TODO.md`: a 1.0 não toca o arquivo, e nenhuma tarefa da F7 o lista |
| test-engineer (1ª) | Revisores rodarem a integração um de cada vez enquanto o teste derrubar o índice | Processo, não é da tarefa: fica em `achados/` para a retro; o trecho que derruba o índice sai com a 2.0 |
| revisor-geral (2ª), test-engineer (2ª) | O `2_task.md` e o `4_task.md` não registram os itens adiados pela 1.0, e quem os implementar não os vê. Na 2.0: dois primeiros envios em paralelo sem o índice único, `greatest(atualizada_em, now())` com o caso da transação mais antiga, conferência de dono no repository, medida de `anteriores` sem estatística e cabeçalho de `thread-agente.ts`. Na 4.0: constante única do limite de 160 | `TODO.md`: uma linha mandando quem fizer a 2.0 e a 4.0 ler a tabela "Recomendações sem aplicar" da 1.0 |
| test-engineer (2ª) | A linha "RF1: turnos" do `2_task.md` só distingue "turno em A"; pôr o caso "outra conversa vira a mais recente entre o 202 e o preparar" na coluna "O que distingue" | Tarefa 2.0, pela mesma linha do `TODO.md` |
| revisor-geral (2ª) | O nome do caso "a data só sobe em conversa do Assistente" (`assistente.int.test.ts:739`) não combina com o comentário de `#marcarAtualizada`, que agora diz que a data pode recuar; se a 2.0 não adotar o `greatest`, trocar por "só é gravada" e atualizar as citações no `1_task.md` | Tarefa 2.0, que decide o `greatest`, pela mesma linha do `TODO.md` |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-12-22 12:15:06 | 2026-12-22 12:15:53 | `tenancy-guardian` | 1 | APROVADO | aa16b20a4a976333f |
| 2026-12-22 12:15:24 | 2026-12-22 12:16:02 | `revisor-geral` | 1 | APROVADO | af0b570c1ed079711 |
| 2026-12-22 12:15:09 | 2026-12-22 12:17:54 | `privacy-guardian` | 1 | APROVADO | a552197b992cc8f19 |
| 2026-12-22 12:15:20 | 2026-12-22 12:18:22 | `test-engineer` | 1 | APROVADO | ab4e29fdc375273f5 |
| 2026-12-22 12:15:17 | 2026-12-22 12:19:23 | `conformidade-reviewer` | 1 | APROVADO | aa6fc72dda1ae718f |
| 2026-12-22 12:15:13 | 2026-12-22 12:21:34 | `infra-guardian` | 1 | APROVADO | ad7cbf8f59c4f1e46 |
| 2026-12-22 12:42:57 | 2026-12-22 12:43:21 | `revisor-geral` | 2 | APROVADO | a4576dadd101dd2bd |
| 2026-12-22 12:42:52 | 2026-12-22 12:43:36 | `test-engineer` | 2 | APROVADO | afcd6e065ea95ea70 |
