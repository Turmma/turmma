# Tarefa 4.0 — A entrega na segunda chamada aberta pelo limite efetivo

**Funcionalidade:** atencao-na-turma · **Depende de:** 3.0
**Subagentes obrigatórios:** `tenancy-guardian`, `privacy-guardian`, `conformidade-reviewer`, `infra-guardian`
**Porte:** grande

## Objetivo

O aluno cujo limite efetivo venceu numa segunda chamada ainda aberta deixa de aparecer com "Não enviou", como a tela dele
("enviada") e o acompanhamento ("Tempo esgotado") já dizem.

## Contexto necessário

- `techspec.md` §5 passos 1 (fato (c)) e 3, §7b (suspensão), §7c, §12
- `prd.md` §7, borda 1
- `revisao-spec.md`, rodadas 5 a 8: por que a janela da rotina não serve (só grava ao encerrar a aplicação inteira)
- `cenarios.md` §1, as linhas RF1 da segunda chamada aberta
- `.claude/rules/80` (item 6), `10`
- `packages/shared/src/atividade/limite-da-tentativa.ts:65` (`limiteDaTentativa`: o ponto fixo; a queda só soma na parte
  entre o começo da tentativa e o limite)
- `apps/api/src/atividade/minha-atividade/minha-atividade.service.ts:40` (`limiteDaTentativaDoAluno`: o que ler e em
  que transação) e `minha-atividade.repository.ts:324` e `:339` (`extensoes`, `extensoesDas`: filtradas pela sessão do
  aluno; aqui vale de **cada** aluno)
- `packages/core/src/atividade/quedas-da-api.repository.ts` (`leituraDesde`)
- `apps/api/src/atividade/atividade-aplicada/extensao.service.ts:9-18` (o `tempo_esgotado` do acompanhamento)

## Subtarefas

- [x] 4.1 — No `atencao.repository.ts`, as extensões das aplicações do fato (b), por aluno (as dele e as da turma), com o
  escopo; as quedas e o pulso por `QuedasDaApiRepository.leituraDesde`, na mesma transação, desde a tentativa mais antiga
  aberta
- [x] 4.2 — No service, o limite de cada tentativa sem `enviada_em` em aplicação aberta por `limiteDaTentativa`, passado a
  `envioDaTentativa` (no lugar do `null` da 3.0)
- [x] 4.3 — Medida (§7c, §12), com todas as consultas de `/atencao` já feitas: 45 alunos e 40 atividades de 20 questões
  na transação desfeita, `EXPLAIN` de cada consulta pelo `.toSQL()` do repository; o tempo vai na coluna "Caso" (comando,
  data). Acima de 500 ms, índice por `(escola_id, …)`
- [x] 4.4 — Testes

## Arquivos previstos

| Arquivo | Novo ou alterado |
|---|---|
| `apps/api/src/atividade/atencao/atencao.repository.ts` | alterado |
| `apps/api/src/atividade/atencao/atencao.service.ts` | alterado |
| `apps/api/src/atividade/atencao/atencao.int.test.ts` | alterado |
| `apps/api/src/atividade/atencao/atencao-isolamento.int.test.ts` | alterado |

## Testes que provam a regra

As linhas de `cenarios.md` §1 (RF1, segunda chamada aberta), na lista de `/atencao`. A ficha (`enviadaEm`) é da 5.0.

| Cenário | Tipo | O que prova | O que distingue | Caso |
|---|---|---|---|---|
| sem extensão, base vencido, pulso fresco | integração | sem `nao_enviou` | mata tirar o limite vencido | `atencao.int.test.ts › sem extensão, o limite base vencido e o pulso fresco` |
| base vencido há 20 min, extensão do aluno de 10 | integração | sem `nao_enviou` | o efetivo também venceu | `atencao.int.test.ts › o limite base vencido há 20 min e a extensão do aluno de 10` |
| base vencido há 5 min, extensão do aluno de 10 | integração | segue `nao_enviou` | mata comparar com `limite_base_em` | `atencao.int.test.ts › o limite base vencido há 5 min e a extensão de 10 de um aluno` (quem tem a extensão) |
| base vencido há 5 min, extensão da turma de 10 | integração | segue | mata ler só a do aluno | `atencao.int.test.ts › o limite base vencido há 5 min e a extensão de 10 da turma`; `› a extensão da turma numa aplicação não segura a tentativa vencida noutra` |
| base vencido há 5 min, a extensão de **outro** aluno de 10 | integração | não segura este | mata ler a extensão de todos | `atencao.int.test.ts › o limite base vencido há 5 min e a extensão de 10 de um aluno` (o colega) |
| sem extensão, `iniciada_em` há 20 min, base vencido há 5 min, indisponibilidade fechada de 10 min começando antes do limite | integração | segue | mata não ler as indisponibilidades | `atencao.int.test.ts › uma queda fechada de 10 min`; `› as quedas são lidas desde a tentativa mais antiga ainda aberta` |
| sem extensão, `iniciada_em` há 20 min, base vencido há 5 min, pulso parado há 10 min (a lacuna começa dentro da tentativa e antes do limite) | integração | segue; o pulso volta no fim | mata `pulso: null` | `atencao.int.test.ts › o pulso parado há 10 min` (o pulso volta no `afterEach`) |
| sem extensão, `iniciada_em` há 20 min, base vencido há 5 min, pulso parado há 2 min | integração | sai; o pulso volta no fim | mata dar a prova como no tempo com o pulso velho | `atencao.int.test.ts › o pulso parado há 2 min` (o pulso volta no `afterEach`) |
| extensões da aplicação de outra escola e de outro ano | integração | nada, no método novo | escola ou ano trocados | `atencao-isolamento.int.test.ts › no repository, cada leitura com os ids da B` (`extensoes`) |
| medida 45 × 40 | integração | plano por índice de escola | volume em toda tabela da junção | `atencao.int.test.ts › 45 alunos e 40 atividades de 20 questões`. `npx vitest run --project integracao apps/api/src/atividade/atencao/`, 04/12/2026: 54 a 125 ms (5 leituras por execução, em banco novo e acumulado, service sem HTTP, máquina de desenvolvimento); sem índice novo |
| a leitura num instante só, com o limite | integração | extensões, pulso e quedas na transação da lista | extensão e queda gravadas com a leitura parada | `atencao.int.test.ts › as extensões, o pulso e as quedas são do mesmo instante da lista` |
| base vencido há 15 min, a extensão de 10 da turma e a de 10 do aluno na mesma tentativa | integração | só com a da turma é entrega; com as duas segue `nao_enviou` | mata ficar com uma extensão só | `atencao.int.test.ts › a extensão de 10 do aluno e a de 10 da turma somam na mesma tentativa` |
| sem tentativa que o limite decida | integração | não lê extensões nem pulso; com uma, lê cada um uma vez | enviada, sem limite base e de aplicação encerrada, cada uma com os outros dois termos verdadeiros | `atencao.int.test.ts › sem tentativa que o limite decida` |

## Como testar

- `pulsoFresco` é local em `apps/api/src/atividade/extensao.int.test.ts:110`: copie e chame antes de cada leitura.
- A extensão pela rota de estender, como em `extensao.int.test.ts` (`estender`).
- Indisponibilidade e pulso são globais: semeie e desfaça no próprio teste, como `apps/api/src/atividade/pulso/pulso.int.test.ts`;
  os arquivos de integração rodam um de cada vez (`fileParallelism: false`).
- `iniciada_em` e `limite_base_em` levados para trás por SQL, depois de `responderProva(…, enviar = false)`; datas pelo banco.
- `EXPLAIN` e volume em transação desfeita: `apps/api/test/semana-itens.int.test.ts:418-474`.
- Comando: `npx vitest run --project integracao apps/api/src/atividade/atencao/`.
- Sem tela.

## Autoconferência

As 13 perguntas do modelo (`.claude/skills/criar-tasks/task-template.md`), respondidas no plano antes de codar.

**Plano.** `atencao.repository.ts`: `tentativas` passa a trazer `iniciada_em` e `limite_base_em`, e nasce `extensoes(ids)`.
`atencao.service.ts`: `comLimiteEfetivo` (as extensões e `leituraDesde` na transação, `limiteDaTentativa` por tentativa), e
`entregas` passa o limite a `envioDaTentativa`; a ficha (5.0) reaproveita a tentativa com o limite. Testes nos dois arquivos
de integração, e a medida em `atencao.int.test.ts`.

1. **Mutações:** os três termos da consulta nova, o `alunoId` do `select`, os três termos de quem o limite decide, o começo
   mais antigo, a saída sem leitura, cada argumento do `limiteDaTentativa`, o limite passado à entrega, a transação e o termo
   de escola das tentativas contra o plano.
2. **Texto na tela:** nenhum; a tarefa não tem tela.
3. **O que distingue:** a extensão de outro aluno e a de outra aplicação ao lado da que vale; a queda que só alcança a
   tentativa mais antiga; a lacuna do pulso antes e depois do limite.
4. **Checagem anterior:** o limite só decide na tentativa sem envio de aplicação aberta: os casos usam a segunda chamada
   aberta e conferem `enviada_em` nulo; as quedas recentes de outro arquivo são apagadas antes de cada caso.
5. **Resultado:** as asserções comparam o corpo inteiro. O `EXPLAIN` usa o texto e os parâmetros que os repositories mandam.
6. **Guarda nova:** nenhuma.
7. **Comentários:** conferidos contra o código; o "(4.0)" que a 3.0 deixou saiu.
8. **Divergência:** as três da tabela abaixo.
9. **Peça que já existe:** `limiteDaTentativa`, `QuedasDaApiRepository.leituraDesde`, `envioDaTentativa`,
   `semearVolumeDoPlano`, `tirarAsOutrasEscolas`.
10. **Concorrência:** a rota só lê. A corrida é a leitura contra uma extensão e uma queda gravadas no meio, com a ordem
    forçada por `lock table extensao_de_tempo` e `esperarNaTrava`.
11. **Isolamento:** `extensoes` com o id da B no contexto da A, com a escola e com o ano trocados.
12. **Guardiões:** `tenancy`: escopo no repository novo; os ids vêm das aplicações da turma. `privacy`: os minutos da
    extensão não saem na resposta nem em log. `conformidade`: o limite diz só se houve entrega; nada vira sinal nem soma por
    aluno. `infra`: no máximo duas consultas a mais por leitura, nenhuma por aluno; a medida da 4.3.
13. **Medida:** o pior caso fica no repositório (o caso "45 alunos e 40 atividades"), com o tempo impresso.

## Fora do escopo desta tarefa

A ficha (5.0) mostra o `enviadaEm` = limite efetivo, com estes mesmos fatos.

## Divergências resolvidas nesta tarefa

| Divergência | Motivo | Onde está na spec (`techspec.md` §, id do `cenarios.md`, documento da seção 11) |
|---|---|---|
| As extensões lidas são as das aplicações **abertas** do fato (b), e extensões, pulso e quedas só se leem quando há tentativa sem envio, com limite base, em aplicação aberta | nas outras tentativas o limite não decide a entrega, e sem a saída antecipada não há "tentativa mais antiga aberta" de onde ler as quedas | `techspec.md` §4, "Fixado na 4.0"; `cenarios.md` §1, "No limite efetivo da lista (4.0, …)" |
| O `EXPLAIN` usa o texto e os parâmetros do registro de consultas do drizzle, e não o `.toSQL()` chamado no repository | é o mesmo par, e a leitura passa por `DesempenhoRepository`, `QuedasDaApiRepository` e `BnccRepository`, cujos métodos executam sem devolver a consulta: assim as nove entram, e uma nova reprova o caso | `techspec.md` §7c, linha "Medida"; `cenarios.md` §1, "No limite efetivo da lista (4.0, …)" |
| Casos a mais na tabela: a extensão de outra aplicação, a soma da extensão do aluno com a da turma, as quedas desde a tentativa mais antiga, a leitura num instante só e a leitura que não acontece | cada um prova uma cláusula nova que as linhas da tabela não alcançavam | `cenarios.md` §1, "No limite efetivo da lista (4.0, …)"; `techspec.md` §4, "Fixado na 4.0" |

## Mutações

--faltando: 0 linhas (26 blocos, 0 motivos)

```mutacao
arquivo: apps/api/src/atividade/atencao/atencao.repository.ts
teste: apps/api/src/atividade/atencao/atencao-isolamento.int.test.ts › no repository, cada leitura com os ids da B não acha nada no contexto da A, nem com a escola ou o ano trocados; no contexto da B, acha
falha: .toEqual([])
-      .where(and(eq(extensaoDeTempo.escolaId, requireEscolaId()), eq(extensaoDeTempo.anoLetivoId, requireAnoEmCurso()), inArray(extensaoDeTempo.atividadeAplicadaId, [...atividadeAplicadaIds])))
+      .where(and(eq(extensaoDeTempo.anoLetivoId, requireAnoEmCurso()), inArray(extensaoDeTempo.atividadeAplicadaId, [...atividadeAplicadaIds])))
```

```mutacao
arquivo: apps/api/src/atividade/atencao/atencao.repository.ts
teste: apps/api/src/atividade/atencao/atencao-isolamento.int.test.ts › no repository, cada leitura com os ids da B não acha nada no contexto da A, nem com a escola ou o ano trocados; no contexto da B, acha
falha: .toEqual([])
-      .where(and(eq(extensaoDeTempo.escolaId, requireEscolaId()), eq(extensaoDeTempo.anoLetivoId, requireAnoEmCurso()), inArray(extensaoDeTempo.atividadeAplicadaId, [...atividadeAplicadaIds])))
+      .where(and(eq(extensaoDeTempo.escolaId, requireEscolaId()), inArray(extensaoDeTempo.atividadeAplicadaId, [...atividadeAplicadaIds])))
```

```mutacao
arquivo: apps/api/src/atividade/atencao/atencao.repository.ts
teste: apps/api/src/atividade/atencao/atencao-isolamento.int.test.ts › no repository, cada leitura com os ids da B não acha nada no contexto da A, nem com a escola ou o ano trocados; no contexto da B, acha
falha: toEqual([{ atividadeAplicadaId: daB
-      .where(and(eq(extensaoDeTempo.escolaId, requireEscolaId()), eq(extensaoDeTempo.anoLetivoId, requireAnoEmCurso()), inArray(extensaoDeTempo.atividadeAplicadaId, [...atividadeAplicadaIds])))
+      .where(and(eq(extensaoDeTempo.escolaId, requireEscolaId()), eq(extensaoDeTempo.anoLetivoId, requireAnoEmCurso())))
```

```mutacao
arquivo: apps/api/src/atividade/atencao/atencao.repository.ts
teste: apps/api/src/atividade/atencao/atencao.int.test.ts › o limite base vencido há 5 min e a extensão de 10 de um aluno: ele segue com nao_enviou, e a extensão dele não segura o colega
-      .select({ atividadeAplicadaId: extensaoDeTempo.atividadeAplicadaId, alunoId: extensaoDeTempo.alunoId, minutos: extensaoDeTempo.minutos })
+      .select({ atividadeAplicadaId: extensaoDeTempo.atividadeAplicadaId, alunoId: sql<null>`null`, minutos: extensaoDeTempo.minutos })
```

```mutacao
arquivo: apps/api/src/atividade/atencao/atencao.repository.ts
teste: apps/api/src/atividade/atencao/atencao.int.test.ts › 45 alunos e 40 atividades de 20 questões: a duração é impressa, e cada consulta da leitura entra nas tabelas por índice que começa pela escola
falha: toMatch(pelo)
-      .where(and(eq(tentativaAtividade.escolaId, requireEscolaId()), eq(tentativaAtividade.anoLetivoId, requireAnoEmCurso()), inArray(tentativaAtividade.atividadeAplicadaId, [...atividadeAplicadaIds])))
+      .where(and(eq(tentativaAtividade.anoLetivoId, requireAnoEmCurso()), inArray(tentativaAtividade.atividadeAplicadaId, [...atividadeAplicadaIds])))
```

```mutacao
arquivo: apps/api/src/atividade/atencao/atencao.service.ts
teste: apps/api/src/atividade/atencao/atencao.int.test.ts › dois lotes aprovados em EF07MA01 com 1 de 4: o motivo traz 1, 4 e 2 atividades, com a descrição oficial, e o colega com 3 de 4 fica fora
-    if (lidas === undefined) daAplicacao.set(linha.atividadeAplicadaId, [linha])
+    if (linha !== undefined) daAplicacao.set(linha.atividadeAplicadaId, [linha])
```

```mutacao
arquivo: apps/api/src/atividade/atencao/atencao.service.ts
teste: apps/api/src/atividade/atencao/atencao.int.test.ts › sem tentativa que o limite decida, só com a enviada, a sem limite base e a de aplicação encerrada, não lê as extensões nem o pulso; com uma, lê cada um uma vez
falha: toEqual([0, 0])
-  const abertas = new Set(aplicacoes.filter((aplicacao) => aplicacao.estado === 'aberta').map((aplicacao) => aplicacao.id))
+  const abertas = new Set(aplicacoes.filter((aplicacao) => aplicacao.id.length > 0).map((aplicacao) => aplicacao.id))
```

```mutacao
arquivo: apps/api/src/atividade/atencao/atencao.service.ts
teste: apps/api/src/atividade/atencao/atencao.int.test.ts › sem tentativa que o limite decida, só com a enviada, a sem limite base e a de aplicação encerrada, não lê as extensões nem o pulso; com uma, lê cada um uma vez
falha: toEqual([0, 0])
-  const decididasPeloLimite = new Set(tentativas.filter((tentativa) => tentativa.enviadaEm === null && tentativa.limiteBaseEm !== null && abertas.has(tentativa.atividadeAplicadaId)))
+  const decididasPeloLimite = new Set(tentativas.filter((tentativa) => tentativa.limiteBaseEm !== null && abertas.has(tentativa.atividadeAplicadaId)))
```

```mutacao
arquivo: apps/api/src/atividade/atencao/atencao.service.ts
teste: apps/api/src/atividade/atencao/atencao.int.test.ts › sem tentativa que o limite decida, só com a enviada, a sem limite base e a de aplicação encerrada, não lê as extensões nem o pulso; com uma, lê cada um uma vez
falha: toEqual([0, 0])
-  const decididasPeloLimite = new Set(tentativas.filter((tentativa) => tentativa.enviadaEm === null && tentativa.limiteBaseEm !== null && abertas.has(tentativa.atividadeAplicadaId)))
+  const decididasPeloLimite = new Set(tentativas.filter((tentativa) => tentativa.enviadaEm === null && abertas.has(tentativa.atividadeAplicadaId)))
```

```mutacao
arquivo: apps/api/src/atividade/atencao/atencao.service.ts
teste: apps/api/src/atividade/atencao/atencao.int.test.ts › sem tentativa que o limite decida, só com a enviada, a sem limite base e a de aplicação encerrada, não lê as extensões nem o pulso; com uma, lê cada um uma vez
falha: toEqual([0, 0])
-  const decididasPeloLimite = new Set(tentativas.filter((tentativa) => tentativa.enviadaEm === null && tentativa.limiteBaseEm !== null && abertas.has(tentativa.atividadeAplicadaId)))
+  const decididasPeloLimite = new Set(tentativas.filter((tentativa) => tentativa.enviadaEm === null && tentativa.limiteBaseEm !== null))
```

```mutacao
arquivo: apps/api/src/atividade/atencao/atencao.service.ts
teste: apps/api/src/atividade/atencao/atencao.int.test.ts › sem extensão, o limite base vencido e o pulso fresco: a tentativa sem envio é entrega, e quem não começou segue com nao_enviou
-  const desde = [...decididasPeloLimite].reduce<Date | undefined>((menor, { iniciadaEm }) => (menor === undefined || iniciadaEm < menor ? iniciadaEm : menor), undefined)
+  const desde = [...decididasPeloLimite].reduce<Date | undefined>((menor, { iniciadaEm }) => (iniciadaEm < menor ? iniciadaEm : menor), undefined)
```

```mutacao
arquivo: apps/api/src/atividade/atencao/atencao.service.ts
teste: apps/api/src/atividade/atencao/atencao.int.test.ts › as quedas são lidas desde a tentativa mais antiga ainda aberta, e cada uma conta só as da tentativa dela
-  const desde = [...decididasPeloLimite].reduce<Date | undefined>((menor, { iniciadaEm }) => (menor === undefined || iniciadaEm < menor ? iniciadaEm : menor), undefined)
+  const desde = [...decididasPeloLimite].reduce<Date | undefined>((menor, { iniciadaEm }) => (menor === undefined || iniciadaEm > menor ? iniciadaEm : menor), undefined)
```

```mutacao
arquivo: apps/api/src/atividade/atencao/atencao.service.ts
teste: apps/api/src/atividade/atencao/atencao.int.test.ts › sem tentativa que o limite decida, só com a enviada, a sem limite base e a de aplicação encerrada, não lê as extensões nem o pulso; com uma, lê cada um uma vez
falha: toEqual([0, 0])
-  if (desde === undefined) return tentativas.map((tentativa) => ({ ...tentativa, limite: null }))
   const extensoes = porAplicacao(await new AtencaoRepository(tx).extensoes([...abertas]))
-  const quedas = await new QuedasDaApiRepository(tx).leituraDesde(desde)
+  const quedas = await new QuedasDaApiRepository(tx).leituraDesde(desde ?? new Date())
```

```mutacao
arquivo: apps/api/src/atividade/atencao/atencao.service.ts
teste: apps/api/src/atividade/atencao/atencao.int.test.ts › o limite base vencido há 5 min e a extensão de 10 da turma, sem a do aluno: segue com nao_enviou
-  const extensoes = porAplicacao(await new AtencaoRepository(tx).extensoes([...abertas]))
+  const extensoes = porAplicacao(await new AtencaoRepository(tx).extensoes([]))
```

```mutacao
arquivo: apps/api/src/atividade/atencao/atencao.service.ts
teste: apps/api/src/atividade/atencao/atencao.int.test.ts › sem extensão, o limite base vencido e o pulso fresco: a tentativa sem envio é entrega, e quem não começou segue com nao_enviou
-    limite: decididasPeloLimite.has(tentativa)
+    limite: !decididasPeloLimite.has(tentativa)
```

```mutacao
arquivo: apps/api/src/atividade/atencao/atencao.service.ts
teste: apps/api/src/atividade/atencao/atencao.int.test.ts › o limite base vencido há 5 min e a extensão de 10 de um aluno: ele segue com nao_enviou, e a extensão dele não segura o colega
-      ? limiteDaTentativa({ alunoId: tentativa.alunoId, iniciadaEm: tentativa.iniciadaEm, limiteBase: tentativa.limiteBaseEm, extensoes: extensoes.get(tentativa.atividadeAplicadaId) ?? [], ...quedas })
+      ? limiteDaTentativa({ alunoId: '', iniciadaEm: tentativa.iniciadaEm, limiteBase: tentativa.limiteBaseEm, extensoes: extensoes.get(tentativa.atividadeAplicadaId) ?? [], ...quedas })
```

```mutacao
arquivo: apps/api/src/atividade/atencao/atencao.service.ts
teste: apps/api/src/atividade/atencao/atencao.int.test.ts › as quedas são lidas desde a tentativa mais antiga ainda aberta, e cada uma conta só as da tentativa dela
-      ? limiteDaTentativa({ alunoId: tentativa.alunoId, iniciadaEm: tentativa.iniciadaEm, limiteBase: tentativa.limiteBaseEm, extensoes: extensoes.get(tentativa.atividadeAplicadaId) ?? [], ...quedas })
+      ? limiteDaTentativa({ alunoId: tentativa.alunoId, iniciadaEm: desde, limiteBase: tentativa.limiteBaseEm, extensoes: extensoes.get(tentativa.atividadeAplicadaId) ?? [], ...quedas })
```

```mutacao
arquivo: apps/api/src/atividade/atencao/atencao.service.ts
teste: apps/api/src/atividade/atencao/atencao.int.test.ts › o limite base vencido há 5 min e a extensão de 10 da turma, sem a do aluno: segue com nao_enviou
-      ? limiteDaTentativa({ alunoId: tentativa.alunoId, iniciadaEm: tentativa.iniciadaEm, limiteBase: tentativa.limiteBaseEm, extensoes: extensoes.get(tentativa.atividadeAplicadaId) ?? [], ...quedas })
+      ? limiteDaTentativa({ alunoId: tentativa.alunoId, iniciadaEm: tentativa.iniciadaEm, limiteBase: tentativa.limiteBaseEm, extensoes: [], ...quedas })
```

```mutacao
arquivo: apps/api/src/atividade/atencao/atencao.service.ts
teste: apps/api/src/atividade/atencao/atencao.int.test.ts › a extensão da turma numa aplicação não segura a tentativa vencida noutra
-      ? limiteDaTentativa({ alunoId: tentativa.alunoId, iniciadaEm: tentativa.iniciadaEm, limiteBase: tentativa.limiteBaseEm, extensoes: extensoes.get(tentativa.atividadeAplicadaId) ?? [], ...quedas })
+      ? limiteDaTentativa({ alunoId: tentativa.alunoId, iniciadaEm: tentativa.iniciadaEm, limiteBase: tentativa.limiteBaseEm, extensoes: [...extensoes.values()].flat(), ...quedas })
```

```mutacao
arquivo: apps/api/src/atividade/atencao/atencao.service.ts
teste: apps/api/src/atividade/atencao/atencao.int.test.ts › uma queda fechada de 10 min que começa dentro da tentativa e antes do limite devolve o tempo: segue com nao_enviou; sem ela, é entrega
-      ? limiteDaTentativa({ alunoId: tentativa.alunoId, iniciadaEm: tentativa.iniciadaEm, limiteBase: tentativa.limiteBaseEm, extensoes: extensoes.get(tentativa.atividadeAplicadaId) ?? [], ...quedas })
+      ? limiteDaTentativa({ alunoId: tentativa.alunoId, iniciadaEm: tentativa.iniciadaEm, limiteBase: tentativa.limiteBaseEm, extensoes: extensoes.get(tentativa.atividadeAplicadaId) ?? [], pulso: quedas.pulso, indisponibilidades: [] })
```

```mutacao
arquivo: apps/api/src/atividade/atencao/atencao.service.ts
teste: apps/api/src/atividade/atencao/atencao.int.test.ts › o pulso parado há 10 min, uma lacuna que começa dentro da tentativa e antes do limite: segue com nao_enviou
-      ? limiteDaTentativa({ alunoId: tentativa.alunoId, iniciadaEm: tentativa.iniciadaEm, limiteBase: tentativa.limiteBaseEm, extensoes: extensoes.get(tentativa.atividadeAplicadaId) ?? [], ...quedas })
+      ? limiteDaTentativa({ alunoId: tentativa.alunoId, iniciadaEm: tentativa.iniciadaEm, limiteBase: tentativa.limiteBaseEm, extensoes: extensoes.get(tentativa.atividadeAplicadaId) ?? [], pulso: null, indisponibilidades: quedas.indisponibilidades })
```

```mutacao
arquivo: apps/api/src/atividade/atencao/atencao.service.ts
teste: apps/api/src/atividade/atencao/atencao.int.test.ts › o pulso parado há 2 min, uma lacuna que começa depois do limite: não soma, e a tentativa é entrega
falha: toEqual(lista())
-      ? limiteDaTentativa({ alunoId: tentativa.alunoId, iniciadaEm: tentativa.iniciadaEm, limiteBase: tentativa.limiteBaseEm, extensoes: extensoes.get(tentativa.atividadeAplicadaId) ?? [], ...quedas })
+      ? limiteDaTentativa({ alunoId: tentativa.alunoId, iniciadaEm: tentativa.iniciadaEm, limiteBase: tentativa.limiteBaseEm, extensoes: extensoes.get(tentativa.atividadeAplicadaId) ?? [], ...quedas, ...(quedas.pulso !== null && quedas.pulso.agora.getTime() - quedas.pulso.ultimoEm.getTime() > 30_000 ? { limiteBase: null } : {}) })
```

```mutacao
arquivo: apps/api/src/atividade/atencao/atencao.service.ts
teste: apps/api/src/atividade/atencao/atencao.int.test.ts › sem extensão, o limite base vencido e o pulso fresco: a tentativa sem envio é entrega, e quem não começou segue com nao_enviou
-      (daAplicacao.get(aplicacao.id) ?? []).filter((tentativa) => envioDaTentativa(tentativa, aplicacao.estado, tentativa.limite).envio !== null).map((tentativa) => entregaDe(tentativa.alunoId, aplicacao.atividadeId)),
+      (daAplicacao.get(aplicacao.id) ?? []).filter((tentativa) => envioDaTentativa(tentativa, aplicacao.estado, null).envio !== null).map((tentativa) => entregaDe(tentativa.alunoId, aplicacao.atividadeId)),
```

```mutacao
arquivo: apps/api/src/atividade/atencao/atencao.service.ts
teste: apps/api/src/atividade/atencao/atencao.int.test.ts › o limite base vencido há 5 min e a extensão de 10 de um aluno: ele segue com nao_enviou, e a extensão dele não segura o colega
-      (daAplicacao.get(aplicacao.id) ?? []).filter((tentativa) => envioDaTentativa(tentativa, aplicacao.estado, tentativa.limite).envio !== null).map((tentativa) => entregaDe(tentativa.alunoId, aplicacao.atividadeId)),
+      (daAplicacao.get(aplicacao.id) ?? []).filter((tentativa) => envioDaTentativa(tentativa, aplicacao.estado, tentativa.limiteBaseEm).envio !== null).map((tentativa) => entregaDe(tentativa.alunoId, aplicacao.atividadeId)),
```

```mutacao
arquivo: apps/api/src/atividade/atencao/atencao.service.ts
teste: apps/api/src/atividade/atencao/atencao.int.test.ts › as extensões, o pulso e as quedas são do mesmo instante da lista: o que é gravado com a leitura no meio só vale na seguinte
falha: toEqual(lista())
-        const tentativas = await comLimiteEfetivo(tx, aplicacoes, await fatos.tentativas(aplicacoes.map((aplicacao) => aplicacao.id)))
+        const tentativas = await comLimiteEfetivo(this.banco, aplicacoes, await fatos.tentativas(aplicacoes.map((aplicacao) => aplicacao.id)))
```

```mutacao
arquivo: packages/shared/src/atividade/limite-da-tentativa.ts
teste: apps/api/src/atividade/atencao/atencao.int.test.ts › a extensão de 10 do aluno e a de 10 da turma somam na mesma tentativa, com o base vencido há 15 min: só com a da turma é entrega, e com as duas segue com nao_enviou
falha: toEqual(lista(await emAtencao(aluna
-    .reduce((soma, extensao) => soma + extensao.minutos * MS_POR_MINUTO, 0)
+    .reduce((soma, extensao) => Math.max(soma, extensao.minutos * MS_POR_MINUTO), 0)
```

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| `conformidade-reviewer` (1ª) | a etapa 6 da AIA do diagnóstico explicar à família e à professora, em português comum, que quem esgotou o tempo da segunda chamada conta como quem entregou | Tarefa 12.0 (12.1) |
| `infra-guardian` (1ª) | `extensoes([...abertas])` buscar só as aplicações que têm tentativa em `decididasPeloLimite` | Recusada: a Tech Spec §4, "Fixado na 4.0", fixa a leitura das extensões "das aplicações abertas do (b)"; o resultado é o mesmo, como diz o revisor, e a medida ficou em 54 a 125 ms, abaixo dos 500 ms da §7c |
| `infra-guardian` (1ª) | quando o cenário de carga ganhar as telas do professor, incluir `/atencao` com a turma de 45 alunos (a medida da 4.3 foi no service, sem HTTP, na máquina de desenvolvimento) | `TODO.md` |
| `revisor-geral` (1ª) | `decididasPeloLimite` como `Set` de pares `alunoId` e `atividadeAplicadaId`, no lugar do `Set` de objetos | Recusada: o revisor diz que funciona, e o `Set` nasce e é consultado na mesma função, sobre as mesmas instâncias; a chave composta traria dois termos novos a provar em linhas que os blocos de "Mutações" já cobrem |
| `test-engineer` (1ª) | registrar na retro que o limite de 500 ms da medida é impresso e não conferido no teste (como a §7c manda), e depende de alguém ler o número | `TODO.md`, para a retro da F6e |
| `revisor-geral` (2ª) | tirar o `?.` de `outra?.id` em `atencao-isolamento.int.test.ts`, já que a linha anterior garante que `outra` existe | Recusada: com `noUncheckedIndexedAccess` (`tsconfig.base.json`), o `expect(…).toBeDefined()` não estreita o tipo de `outra`, que segue possivelmente `undefined`; o revisor diz que funciona |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-12-04 19:59:22 | 2026-12-04 19:59:46 | `tenancy-guardian` | 1 | APROVADO | acbdadb2357e56ef2 |
| 2026-12-04 19:59:25 | 2026-12-04 19:59:55 | `conformidade-reviewer` | 1 | APROVADO | ad12a86a1bc6ae2b6 |
| 2026-12-04 19:59:24 | 2026-12-04 19:59:58 | `privacy-guardian` | 1 | APROVADO | a75c6c6839708843f |
| 2026-12-04 19:59:27 | 2026-12-04 20:00:12 | `infra-guardian` | 1 | APROVADO | a432d87817e13d728 |
| 2026-12-04 19:59:30 | 2026-12-04 20:00:35 | `revisor-geral` | 1 | APROVADO | a0ff92ff981453377 |
| 2026-12-04 19:59:29 | 2026-12-04 20:01:38 | `test-engineer` | 1 | APROVADO | ac1c879deb684dc5e |
| 2026-12-04 20:24:06 | 2026-12-04 20:24:27 | `revisor-geral` | 2 | APROVADO | a46dd5c3be7060291 |
| 2026-12-04 20:24:03 | 2026-12-04 20:25:00 | `test-engineer` | 2 | APROVADO | a6c534db97c6752f3 |
