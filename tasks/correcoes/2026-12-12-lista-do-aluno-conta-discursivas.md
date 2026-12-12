# Correção — a lista de Tarefas do aluno conta só as objetivas na atividade com discursiva

**Origem:** `tasks/prd-discursiva-e-redacao/validacao.md`, rodada 1, C2 (e o item do `TODO.md` aberto pela correção `2026-12-06-situacao-da-redacao-no-aluno`).
**Subagentes obrigatórios:** `tenancy-guardian`, `privacy-guardian`, `conformidade-reviewer`, `frontend-reviewer`, `test-engineer`, `revisor-geral`, `infra-guardian`
<!-- O `infra-guardian` não veio no pedido: o comando `revisores` do portão o exige, e entrou aqui por isso. -->

## Sintoma

Na lista "Atividades" do aluno, a redação já respondida aparece como "Química · 0 questões · Você respondeu 0 de 0. Dá para continuar de onde parou.".
Na mista de 3 objetivas e 2 discursivas, quem marcou as objetivas lê "Você respondeu 3 de 3" com as duas discursivas vazias.

## Fora desta correção

Nada: a árvore estava limpa (o pedido diz "Arquivos da tarefa em curso: nenhum").

## Causa

`MinhaAtividadeRepository.list` lê `questoes` como `jsonb_array_length(conteudo -> 'questoes')`, só as objetivas, e `respondidas` só de `resposta_atividade`. A discursiva-e-redacao trouxe
`conteudo.discursivas` e `resposta_discursiva`, e a lista não foi revista. A web usa `questoes === 0` para saber que a atividade aprovada não tem objetiva
(`detalheDaSituacao`): contar as discursivas em `questoes` pede um sinal próprio no contrato.

## Teste que reproduz

- `apps/api/src/atividade/atividade.int.test.ts` › `a lista do aluno conta as discursivas nas questões e nas respondidas, só o texto escrito por ele nesta aplicação, e diz qual atividade não tem objetiva`
  (vermelho antes: `questoes` 3 em vez de 5).
- `apps/web/src/areas/aluno/atividades.test.ts` › `a atividade só de discursiva ou de redação, aprovada, manda ver a correção e não promete devolutiva, acerto nem habilidade`
  (vermelho antes: com a redação contando 1 item, a tela prometia "acertos por habilidade").

## Correção

- `MinhaAtividadeRepository.list`: `questoes` soma `conteudo.discursivas`; `respondidas` soma as linhas de `resposta_discursiva` do aluno da sessão, na escola, no ano e na aplicação, com
  `discursivaEscrita` (`texto ~ '\S'`, a expressão do gatilho da validação). A subconsulta usa o índice `resposta_discursiva_uma_por_numero` (escola, ano, aplicação, aluno).
- `minhaAtividadeSchema` ganha `semObjetiva?: true`, presente só na atividade sem objetiva: é o que `detalheDaSituacao` lia de `questoes === 0`.
- A prova no papel continua com `respondidas` 0 (`naVistaDoAluno`).
- Fora do sintoma e sem mudança: a resposta de `enviar` (`atividadeEnviadaResponseSchema`) segue com `questoes` e `respondidas` só das objetivas. A web usa dela apenas `enviadaEm`, e as contagens da tela de envio saem de `countRespostas`, que já soma as discursivas.

## EXPLAIN

A consulta da lista (`MinhaAtividadeRepository.list(...).toSQL()`), com `explain (analyze, buffers)` sobre 100 mil linhas sintéticas em `resposta_discursiva` da mesma escola e ano (500 alunos × 200 aplicações), semeadas e desfeitas na mesma transação. A subconsulta das discursivas busca pelo índice, sem varrer a tabela:

```
SubPlan 2
  ->  Aggregate (actual rows=1.00 loops=1)
        Buffers: shared hit=4
        ->  Index Scan using resposta_discursiva_uma_por_numero on resposta_discursiva (actual rows=1.00 loops=1)
              Index Cond: ((escola_id = atividade_aplicada.escola_id) AND (ano_letivo_id = atividade_aplicada.ano_letivo_id) AND (atividade_aplicada_id = atividade_aplicada.id) AND (aluno_id = '<aluno>'::uuid))
              Filter: (texto ~ '\S'::text)
              Index Searches: 1
              Buffers: shared hit=4
```

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| tenancy-guardian (1ª) | Caso com aluno de outra escola com texto na mesma posição | Recusada: o revisor diz que seria redundante hoje e que só vale se a chave estrangeira composta de `resposta_discursiva` mudar |
| privacy-guardian (1ª), conformidade-reviewer (1ª), revisor-geral (1ª), test-engineer (1ª) | A vitrine semear atividade de discursiva ou de redação e fotografar o texto da lista | `TODO.md`: item já aberto pela correção `2026-12-06-situacao-da-redacao-no-aluno`; o Validador fotografa no fim da spec |
| privacy-guardian (1ª) | A resposta de `enviar` segue contando só as objetivas: alinhar as duas definições de `questoes` | `TODO.md`: muda o contrato `atividadeEnviadaResponseSchema`; alinhar quando alguém mexer nele |
| conformidade-reviewer (1ª), frontend-reviewer (1ª), revisor-geral (1ª) | "1 questão" para a redação ("item", "proposta" ou "redação") | `TODO.md`: pede sinal de formato no contrato, e o frontend-reviewer diz que não vale só por isso; conferir o termo na foto quando a vitrine semear redação |
| frontend-reviewer (1ª) | A mista aprovada fala só em "acertos por habilidade", sem citar a correção das discursivas | `TODO.md`: texto anterior a esta correção, e pede sinal novo no contrato |
| infra-guardian (1ª) | `coalesce(..., 0)` também sobre `questoes` | Recusada: o revisor diz que o schema do conteúdo sempre traz `questoes` e que não é bug |
| infra-guardian (1ª) | O cenário de carga chamar `GET /v1/minhas-atividades` | `TODO.md`: quando a lista do aluno fizer parte da rajada de começo de prova |
| revisor-geral (1ª) | Registrar numa linha da §7b da `techspec.md` o sentido novo de `questoes` e o `semObjetiva` | `TODO.md`: dono, o fechamento da spec (a `techspec.md` não é arquivo desta correção) |
| test-engineer (1ª) | Teste da prova no papel com `respondidas` 0 em atividade com discursiva | `TODO.md`: hoje o papel não tem discursiva; o caso entra com a tarefa que admitir |
| revisor-geral (2ª) | A seção "Correção" citar a troca de "marcou" por "respondeu" | Recusada: a mudança de texto já está no próprio documento, no bloco de "Mutações" dela |
| test-engineer (2ª) | O bloco de mutação do `coalesce` ganhar a linha `falha:` (ou o teste conferir `questoes` antes do `parse`) | Recusada: o revisor diz que o vermelho pelo `parse` basta hoje |

## Mutações

`--faltando` hoje: nenhuma linha nova de produção com condição fica sem bloco.

Sem mutação: os termos `${respostaDiscursiva.escolaId} = ...` e `${respostaDiscursiva.anoLetivoId} = ...` da subconsulta são equivalentes para qualquer dado que o banco aceita. A chave estrangeira de
`resposta_discursiva` para `tentativa_atividade` é composta (escola, ano, aplicação, aluno), e o id da aplicação é único: não há linha com a aplicação desta escola e outra escola ou outro ano. Ficam pela regra 10.

```mutacao
arquivo: apps/api/src/atividade/minha-atividade/minha-atividade.repository.ts
teste: apps/api/src/atividade/atividade.int.test.ts › a lista do aluno conta as discursivas nas questões e nas respondidas, só o texto escrito por ele nesta aplicação, e diz qual atividade não tem objetiva
falha: toMatchObject({ situacao: 'em_andamento', questoes: 5, respondidas: 3 })
-        questoes: sql<number>`jsonb_array_length(${artefato.conteudo} -> 'questoes') + coalesce(jsonb_array_length(${artefato.conteudo} -> 'discursivas'), 0)`,
+        questoes: sql<number>`jsonb_array_length(${artefato.conteudo} -> 'questoes')`,
```

```mutacao
arquivo: apps/api/src/atividade/minha-atividade/minha-atividade.repository.ts
teste: apps/api/src/atividade/atividade.int.test.ts › a lista do aluno conta as discursivas nas questões e nas respondidas, só o texto escrito por ele nesta aplicação, e diz qual atividade não tem objetiva
falha: toMatchObject({ questoes: 5, respondidas: 4 })
-        const discursivasEscritas = sql`(select count(*)::int from ${respostaDiscursiva} where ${respostaDiscursiva.escolaId} = ${atividadeAplicada.escolaId} and ${respostaDiscursiva.anoLetivoId} = ${atividadeAplicada.anoLetivoId} and ${respostaDiscursiva.atividadeAplicadaId} = ${atividadeAplicada.id} and ${respostaDiscursiva.alunoId} = ${usuarioId} and ${discursivaEscrita})`
+        const discursivasEscritas = sql`0`
```

```mutacao
arquivo: apps/api/src/atividade/minha-atividade/minha-atividade.repository.ts
teste: apps/api/src/atividade/atividade.int.test.ts › a lista do aluno conta as discursivas nas questões e nas respondidas, só o texto escrito por ele nesta aplicação, e diz qual atividade não tem objetiva
falha: toMatchObject({ situacao: 'em_andamento', questoes: 5, respondidas: 3 })
-        respondidas: sql<number>`${objetivasRespondidas} + ${discursivasEscritas}`,
+        respondidas: sql<number>`${discursivasEscritas}`,
```

```mutacao
arquivo: apps/api/src/atividade/minha-atividade/minha-atividade.repository.ts
teste: apps/api/src/atividade/atividade.int.test.ts › a lista do aluno conta as discursivas nas questões e nas respondidas, só o texto escrito por ele nesta aplicação, e diz qual atividade não tem objetiva
-        questoes: sql<number>`jsonb_array_length(${artefato.conteudo} -> 'questoes') + coalesce(jsonb_array_length(${artefato.conteudo} -> 'discursivas'), 0)`,
+        questoes: sql<number>`jsonb_array_length(${artefato.conteudo} -> 'questoes') + jsonb_array_length(${artefato.conteudo} -> 'discursivas')`,
```

```mutacao
arquivo: apps/api/src/atividade/minha-atividade/minha-atividade.repository.ts
teste: apps/api/src/atividade/atividade.int.test.ts › a lista do aluno conta as discursivas nas questões e nas respondidas, só o texto escrito por ele nesta aplicação, e diz qual atividade não tem objetiva
falha: toMatchObject({ questoes: 5, respondidas: 4 })
-        const discursivasEscritas = sql`(select count(*)::int from ${respostaDiscursiva} where ${respostaDiscursiva.escolaId} = ${atividadeAplicada.escolaId} and ${respostaDiscursiva.anoLetivoId} = ${atividadeAplicada.anoLetivoId} and ${respostaDiscursiva.atividadeAplicadaId} = ${atividadeAplicada.id} and ${respostaDiscursiva.alunoId} = ${usuarioId} and ${discursivaEscrita})`
+        const discursivasEscritas = sql`(select count(*)::int from ${respostaDiscursiva} where ${respostaDiscursiva.escolaId} = ${atividadeAplicada.escolaId} and ${respostaDiscursiva.anoLetivoId} = ${atividadeAplicada.anoLetivoId} and ${respostaDiscursiva.atividadeAplicadaId} = ${atividadeAplicada.id} and ${respostaDiscursiva.alunoId} = ${usuarioId})`
```

```mutacao
arquivo: apps/api/src/atividade/minha-atividade/minha-atividade.repository.ts
teste: apps/api/src/atividade/atividade.int.test.ts › a lista do aluno conta as discursivas nas questões e nas respondidas, só o texto escrito por ele nesta aplicação, e diz qual atividade não tem objetiva
falha: toMatchObject({ questoes: 5, respondidas: 3 })
-        const discursivasEscritas = sql`(select count(*)::int from ${respostaDiscursiva} where ${respostaDiscursiva.escolaId} = ${atividadeAplicada.escolaId} and ${respostaDiscursiva.anoLetivoId} = ${atividadeAplicada.anoLetivoId} and ${respostaDiscursiva.atividadeAplicadaId} = ${atividadeAplicada.id} and ${respostaDiscursiva.alunoId} = ${usuarioId} and ${discursivaEscrita})`
+        const discursivasEscritas = sql`(select count(*)::int from ${respostaDiscursiva} where ${respostaDiscursiva.escolaId} = ${atividadeAplicada.escolaId} and ${respostaDiscursiva.anoLetivoId} = ${atividadeAplicada.anoLetivoId} and ${respostaDiscursiva.atividadeAplicadaId} = ${atividadeAplicada.id} and ${discursivaEscrita})`
```

```mutacao
arquivo: apps/api/src/atividade/minha-atividade/minha-atividade.repository.ts
teste: apps/api/src/atividade/atividade.int.test.ts › a lista do aluno conta as discursivas nas questões e nas respondidas, só o texto escrito por ele nesta aplicação, e diz qual atividade não tem objetiva
falha: toMatchObject({ situacao: 'em_andamento', questoes: 1, respondidas: 0, semObjetiva: true })
-        const discursivasEscritas = sql`(select count(*)::int from ${respostaDiscursiva} where ${respostaDiscursiva.escolaId} = ${atividadeAplicada.escolaId} and ${respostaDiscursiva.anoLetivoId} = ${atividadeAplicada.anoLetivoId} and ${respostaDiscursiva.atividadeAplicadaId} = ${atividadeAplicada.id} and ${respostaDiscursiva.alunoId} = ${usuarioId} and ${discursivaEscrita})`
+        const discursivasEscritas = sql`(select count(*)::int from ${respostaDiscursiva} where ${respostaDiscursiva.escolaId} = ${atividadeAplicada.escolaId} and ${respostaDiscursiva.anoLetivoId} = ${atividadeAplicada.anoLetivoId} and ${respostaDiscursiva.alunoId} = ${usuarioId} and ${discursivaEscrita})`
```

```mutacao
arquivo: apps/api/src/atividade/minha-atividade/minha-atividade.repository.ts
teste: apps/api/src/atividade/atividade.int.test.ts › a lista do aluno conta as discursivas nas questões e nas respondidas, só o texto escrito por ele nesta aplicação, e diz qual atividade não tem objetiva
falha: not.toHaveProperty('semObjetiva')
-        semObjetiva: sql<boolean>`jsonb_array_length(${artefato.conteudo} -> 'questoes') = 0`,
+        semObjetiva: sql<boolean>`jsonb_array_length(${artefato.conteudo} -> 'questoes') >= 0`,
```

```mutacao
arquivo: apps/api/src/atividade/minha-atividade/minha-atividade.service.ts
teste: apps/api/src/atividade/atividade.int.test.ts › a lista do aluno conta as discursivas nas questões e nas respondidas, só o texto escrito por ele nesta aplicação, e diz qual atividade não tem objetiva
falha: not.toHaveProperty('semObjetiva')
-    semObjetiva: lida.semObjetiva ? true : undefined,
+    semObjetiva: true,
```

```mutacao
arquivo: apps/api/src/atividade/minha-atividade/minha-atividade.service.ts
teste: apps/api/src/atividade/atividade.int.test.ts › a lista do aluno conta as discursivas nas questões e nas respondidas, só o texto escrito por ele nesta aplicação, e diz qual atividade não tem objetiva
falha: toMatchObject({ situacao: 'em_andamento', questoes: 1, respondidas: 0, semObjetiva: true })
-    semObjetiva: lida.semObjetiva ? true : undefined,
+    semObjetiva: undefined,
```

```mutacao
arquivo: apps/web/src/areas/aluno/atividades.ts
teste: apps/web/src/areas/aluno/atividades.test.ts › a atividade só de discursiva ou de redação, aprovada, manda ver a correção e não promete devolutiva, acerto nem habilidade
falha: expect(detalheDaSituacao(redacao)).toBe(TEXTO_DA_CORRECAO_SEM_OBJETIVA)
-  if (atividade.semObjetiva === true) return TEXTO_DA_CORRECAO_SEM_OBJETIVA
```

```mutacao
arquivo: apps/api/src/atividade/minha-atividade/minha-atividade.repository.ts
teste: apps/api/src/atividade/atividade.int.test.ts › a lista do aluno conta as discursivas nas questões e nas respondidas, só o texto escrito por ele nesta aplicação, e diz qual atividade não tem objetiva
falha: toMatchObject({ situacao: 'em_andamento', questoes: 5, respondidas: 3 })
-    const objetivasRespondidas = sql`(select count(*)::int from ${respostaAtividade} where ${respostaAtividade.escolaId} = ${atividadeAplicada.escolaId} and ${respostaAtividade.anoLetivoId} = ${atividadeAplicada.anoLetivoId} and ${respostaAtividade.atividadeAplicadaId} = ${atividadeAplicada.id} and ${respostaAtividade.alunoId} = ${usuarioId})`
+    const objetivasRespondidas = sql`0`
```

```mutacao
arquivo: apps/web/src/areas/aluno/atividades.ts
teste: apps/web/src/areas/aluno/atividades.test.ts › a atividade só de discursiva ou de redação, aprovada, manda ver a correção e não promete devolutiva, acerto nem habilidade
falha: expect(detalheDaSituacao(atividade('11'
-  if (atividade.situacao === 'encerrada') return `Quem dá a aula encerrou esta atividade. O que você respondeu ficou guardado. ${TEXTO_DA_ESPERA_PELA_CORRECAO}`
+  if (atividade.situacao === 'encerrada') return `Quem dá a aula encerrou esta atividade. O que você marcou ficou guardado. ${TEXTO_DA_ESPERA_PELA_CORRECAO}`
```

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-12-12 12:02:38 | 2026-12-12 12:02:57 | `tenancy-guardian` | 1 | APROVADO | aaba2e34bea6d5122 |
| 2026-12-12 12:02:41 | 2026-12-12 12:03:08 | `privacy-guardian` | 1 | APROVADO | a32ecf674f5dd3e28 |
| 2026-12-12 12:02:44 | 2026-12-12 12:03:21 | `conformidade-reviewer` | 1 | APROVADO | a9e35914ff5c8ca44 |
| 2026-12-12 12:02:56 | 2026-12-12 12:03:23 | `infra-guardian` | 1 | APROVADO | acd328afac706f7c2 |
| 2026-12-12 12:02:47 | 2026-12-12 12:03:45 | `frontend-reviewer` | 1 | APROVADO | a0847bec6ef27f633 |
| 2026-12-12 12:02:53 | 2026-12-12 12:03:48 | `revisor-geral` | 1 | APROVADO | a416553a4154ecc24 |
| 2026-12-12 12:02:50 | 2026-12-12 12:04:14 | `test-engineer` | 1 | APROVADO | a36a3f514a436ca38 |
| 2026-12-12 12:33:09 | 2026-12-12 12:33:23 | `tenancy-guardian` | 2 | APROVADO | a9aa4235dd77795d9 |
| 2026-12-12 12:33:13 | 2026-12-12 12:33:39 | `privacy-guardian` | 2 | APROVADO | a39732d9916d1b217 |
| 2026-12-12 12:33:18 | 2026-12-12 12:33:41 | `conformidade-reviewer` | 2 | APROVADO | a050b5eed0cf3685c |
| 2026-12-12 12:33:22 | 2026-12-12 12:33:49 | `frontend-reviewer` | 2 | APROVADO | ab3cea2d0a131ea2e |
| 2026-12-12 12:33:34 | 2026-12-12 12:33:51 | `infra-guardian` | 2 | APROVADO | afcd8f37cb1de0fdb |
| 2026-12-12 12:33:30 | 2026-12-12 12:33:59 | `revisor-geral` | 2 | APROVADO | af3228c796098da4e |
| 2026-12-12 12:33:26 | 2026-12-12 12:34:00 | `test-engineer` | 2 | APROVADO | a3e148b2205983925 |
