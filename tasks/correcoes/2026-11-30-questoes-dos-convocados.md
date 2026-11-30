# Correção — o teste da lista dos convocados da segunda chamada não confere `questoes`

**Origem:** `tasks/prd-prova-no-papel/9_task.md`, o item de "Contexto" da `techspec.md` §4 e §9 "Leitura" (Arquiteto, 29/11, na 15.0): "o teste da lista dos convocados confere também `questoes` da aplicação da segunda chamada". Pedido do Orquestrador: a 9.0 ficou sem isso.
**Subagentes obrigatórios:** `test-engineer`, `revisor-geral`, `tenancy-guardian`, `privacy-guardian`, `conformidade-reviewer`, `infra-guardian`
<!-- Os quatro primeiros vieram no PEDIDO do Orquestrador; os dois últimos, a conferência `portao-local.ts revisores` os exigiu para esta correção. -->

## Sintoma

O pedido diz que `GET /papel/folhas` não traz `questoes` na lista dos convocados da segunda chamada. Na árvore, a rota **traz**: a 15.0 acrescentou `questoes` ao `folhas.repository.ts` (`aplicacao`, com `jsonb_array_length(artefato.conteudo -> 'questoes')`) e ao `prova-no-papel.service.ts` (`folhasResponseSchema.parse({ questoes: aplicacao.questoes, … })`). O que **falta** é o teste que a 9.0 devia
ter: `segunda-chamada-no-papel.int.test.ts` › "`GET /papel/folhas` traz só os convocados…" confere `alunos` e `contagens`, e nenhum caso da segunda chamada olha `questoes`. Se alguém tirar `questoes` da resposta para a segunda chamada, nada fica vermelho.

## Fora desta correção

Nada: a árvore estava limpa, sem tarefa em curso.

## Causa

A 9.0 abriu a segunda chamada no papel e escreveu o caso da lista dos convocados antes de a 15.0 (Arquiteto, 29/11) acrescentar `questoes` à rota e pedir, na `9_task.md`, que o caso da segunda chamada o conferisse. O código da 15.0 vale para toda aplicação do papel, a segunda chamada inclusive
(`aplicacao()` lê o artefato da própria aplicação); o que ficou de fora foi a asserção.

## Teste que reproduz

`apps/api/src/atividade/prova-no-papel/segunda-chamada-no-papel.int.test.ts` › "`GET /papel/folhas` da segunda chamada traz `questoes`, o número de questões do artefato da aplicação dos convocados".

Como o código já devolve o campo, o caso nasce **verde** (rodado sozinho: 1 passou). O vermelho é o das duas mutações (blocos em "Mutações"), que o portão aplicou e deu `vermelho` nas duas: com `questoes: 1` no service, e com a leitura do artefato trocada por `1` no repository, o caso cai. O defeito não está no código, está no teste que faltava.

## Correção

Um caso novo na integração da segunda chamada: abre a segunda chamada para dois convocados e confere que `questoes` da lista é o `jsonb_array_length` do artefato da aplicação (lido no banco), é um inteiro maior que 1, e é o mesmo da lista da original. Nenhum código de `apps/*/src` muda.

## Mutações

--faltando: 0 linhas (2 blocos, 0 motivos)

A correção só acrescenta teste: nenhum código de `apps/*/src` muda, e o RF17 não pede bloco. Os dois abaixo são a prova do vermelho que o caso novo não tem por si (ele nasce verde, porque a 15.0 já devolve o campo): um tira o número do `questoes` na resposta,
o outro troca a leitura do artefato no repository por uma constante. O nome do caso não tem parênteses nem outro caractere de expressão regular.

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/prova-no-papel.service.ts
teste: apps/api/src/atividade/prova-no-papel/segunda-chamada-no-papel.int.test.ts › `GET /papel/folhas` da segunda chamada traz `questoes`, o número de questões do artefato da aplicação dos convocados
-    return folhasResponseSchema.parse({ questoes: aplicacao.questoes, alunos, contagens: { alunos: alunos.length, lidas: quantos('lida'), manuais: quantos('manual'), faltam: quantos('falta'), semFolha: quantos('sem_folha') } })
+    return folhasResponseSchema.parse({ questoes: 1, alunos, contagens: { alunos: alunos.length, lidas: quantos('lida'), manuais: quantos('manual'), faltam: quantos('falta'), semFolha: quantos('sem_folha') } })
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/folhas.repository.ts
teste: apps/api/src/atividade/prova-no-papel/segunda-chamada-no-papel.int.test.ts › `GET /papel/folhas` da segunda chamada traz `questoes`, o número de questões do artefato da aplicação dos convocados
-      .select({ ...COLUNAS_DA_APLICACAO, questoes: sql<number>`jsonb_array_length(${artefato.conteudo} -> 'questoes')` })
+      .select({ ...COLUNAS_DA_APLICACAO, questoes: sql<number>`1` })
```

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| test-engineer (1ª) | `9_task.md:57`: acrescentar à tabela de testes a linha do caso novo | Recusada: `9_task.md` não é arquivo desta correção e a 9.0 está fechada. O documento da correção já cita o caso pelo nome completo, e a validação da spec lê as correções. |
| revisor-geral (1ª) | Pôr as três linhas de `expect` no caso existente em vez de um caso separado | Recusada: as duas mutações do documento apontam o caso pelo nome, e o pedido do Arquiteto (`9_task.md`) pede o cenário com a segunda chamada aberta para dois convocados; o caso existente não mede a original. Custo é só tempo de suíte. |
| revisor-geral (1ª) | `questoesNoBanco` como constante, e não função declarada no caso | Recusada: depende do id da aplicação, que só existe dentro do caso; a função é o formato certo. |
| revisor-geral (1ª) | Lembrar na retro que a 9.0 saiu sem cumprir um item do próprio contexto | Destino: retro da F6b (`/retro`), Arquiteto. |
| privacy-guardian (1ª), infra-guardian (1ª), conformidade-reviewer (1ª) | Manter o padrão `escola_id` no SQL de teste; helper de fixture com `escolaId` explícito se o padrão se repetir | Destino: nenhum agora. O caso é o único com esse SQL; vira helper só se um segundo aparecer (ficou no item 3 o que cabe hoje). |
| test-engineer (2ª), revisor-geral (2ª) | `expect(total).toBeGreaterThan(1)` ficou redundante ao lado de `toBe(5)` e pode sair | Não aplicada: os dois aprovaram nesta rodada, e recomendação de quem aprova só entra em ordem uma vez por documento (já entrou na 1ª). É limpeza sem efeito no resultado; o `> 1` é inofensivo. Destino: recusada; apagar a linha mudaria o teste depois da aprovação e pediria rodada nova só por limpeza. |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-11-30 03:17:52 | 2026-11-30 03:18:10 | `privacy-guardian` | 1 | APROVADO | ab0f9bbc8458f0bfc |
| 2026-11-30 03:17:54 | 2026-11-30 03:18:13 | `infra-guardian` | 1 | APROVADO | a59f554ad1d46f5f1 |
| 2026-11-30 03:17:49 | 2026-11-30 03:18:13 | `revisor-geral` | 1 | APROVADO | a02eb3678ebace9bb |
| 2026-11-30 03:17:53 | 2026-11-30 03:18:13 | `conformidade-reviewer` | 1 | APROVADO | a012f701357b36284 |
| 2026-11-30 03:17:50 | 2026-11-30 03:18:16 | `tenancy-guardian` | 1 | APROVADO | a541ad6e88dcc86f4 |
| 2026-11-30 03:17:48 | 2026-11-30 03:18:48 | `test-engineer` | 1 | APROVADO | a5057bc2ac1e00d8e |
| 2026-11-30 03:47:33 | 2026-11-30 03:47:49 | `revisor-geral` | 2 | APROVADO | abfdcdb4155a6cea0 |
| 2026-11-30 03:47:29 | 2026-11-30 03:48:16 | `test-engineer` | 2 | APROVADO | abc4ba66ce2a8fc2d |
