# Tarefa 7.0 — `GET /v1/turmas/:id/evolucao`: a evolução da turma, sem nome e com o piso de 3

**Funcionalidade:** atencao-na-turma · **Depende de:** 6.0
**Subagentes obrigatórios:** `privacy-guardian`, `tenancy-guardian`, `conformidade-reviewer`, `infra-guardian`
**Porte:** grande

## Objetivo

Hoje ganha rota própria, sem id nem nome de aluno: o acerto por habilidade e a evolução atividade a atividade, sem contagem
de 1 ou 2 alunos nem acerto de menos de 3 corrigidos.

## Contexto necessário

- `techspec.md` §4, §5 (alcance, passos 1, 2, 6), §7
- `prd.md` RF3, RF4, RF5
- `cenarios.md` §1 (RF3, RF4), §2
- `revisao-spec.md`, rodadas 1 a 4: a soma só dos pontos com 3 ou mais; `alunosAbaixoDaMetade` sobre todos
- `.claude/rules/20` (itens 4 e 5), `10` (item 8)
- `apps/api/src/atividade/desempenho/desempenho.service.ts`: a soma dos alunos na turma agora e a linha `habilidade: null`
- `apps/api/src/atividade/atencao/` (3.0 a 6.0): os fatos, reaproveitados

## Subtarefas

- [x] 7.1 — `evolucao.service.ts`: `alcanceDe(papel, 'atencao_na_turma', 'ler_evolucao')`; por habilidade e por atividade
  (§1), só dos alunos na turma agora
- [x] 7.2 — O piso da §5 passo 6, palavra por palavra
- [x] 7.3 — A linha `habilidade: null`: acertos com o piso, sem `alunosAbaixoDaMetade`, nunca somada a uma habilidade
- [x] 7.4 — Tetos da §4, depois de somar; rota com `IdPipe` e `no-store`
- [x] 7.5 — Testes

## Arquivos previstos

| Arquivo | Novo ou alterado |
|---|---|
| `apps/api/src/atividade/atencao/evolucao.service.ts` | novo |
| `apps/api/src/atividade/atencao/atencao.controller.ts` | alterado |
| `apps/api/src/atividade/atencao/evolucao.int.test.ts` | novo |
| `apps/api/src/atividade/atencao/atencao-isolamento.int.test.ts` | alterado |
| `apps/api/src/atividade/atividade.module.ts` | alterado |

## Testes que provam a regra

| Cenário | Tipo | O que prova | O que distingue | Caso |
|---|---|---|---|---|
| segunda chamada somada à original | integração | um ponto por atividade | mata ponto por aplicação | `evolucao.int.test.ts`: a original, a segunda chamada e a versão adaptada somam num ponto só |
| pontos em ordem de data | integração | a ordem | atividades criadas fora da ordem de data (a mais nova primeiro) | `evolucao.int.test.ts`: os pontos saem em ordem de data, e não na de criação |
| transferido; desativado | integração | fora da soma | com acerto aprovado na turma antiga | `evolucao.int.test.ts`: o transferido, com acerto aprovado na turma, e o desativado ficam fora (os dois no mesmo caso) |
| o corpo não contém id nem nome de aluno da semente | integração | RF3 | busca no texto da resposta | `evolucao.int.test.ts`: o corpo não leva id nem nome de nenhum aluno da turma |
| ponto com 2 corrigidos; com 3 | integração | `menos_de_3` sem acertos; os números | mata o piso só na tela | `evolucao.int.test.ts`: o ponto com 2 corrigidos sai menos_de_3 e sem acertos, fora da soma; o de 3 sai com os números |
| habilidade com um ponto de 2 | integração | sem acertos, `alunosCorrigidos: 0` | | `evolucao.int.test.ts`: a habilidade com um ponto só, de 2 corrigidos |
| dois pontos de 2 alunos diferentes | integração | idem | mata contar alunos de todos os pontos | `evolucao.int.test.ts`: dois pontos de 2 alunos diferentes cada |
| um ponto de 25 e um de 2 | integração | acertos, total e `alunosCorrigidos` do ponto de 25 | mata somar todos | `evolucao.int.test.ts`: um ponto de 25 corrigidos e um de 2 outros alunos |
| 2 abaixo da metade | integração | `'menos_de_3'` | mata número cru | `evolucao.int.test.ts`: 2 alunos abaixo da metade na habilidade |
| ponto de 25 e de 2, A e B abaixo somando os dois | integração | `'menos_de_3'` | mata contar só os pontos que somam | `evolucao.int.test.ts`: um ponto de 25 e um de 2, com os dois do ponto pequeno abaixo da metade |
| 3 que cumprem, 1 na metade, 1 com 1 atividade | integração | `3` | mata outra regra | `evolucao.int.test.ts`: 3 que cumprem a regra, um exatamente na metade e um com uma atividade só |
| triângulo (X: A e B; Y: B e C; Z: A e C) | integração | `alunosCorrigidos: 0`, sem acertos, `alunosAbaixoDaMetade: 3` | | `evolucao.int.test.ts`: o triângulo, três pontos de 2 corrigidos |
| questões sem habilidade | integração | a linha `null`, sem `alunosAbaixoDaMetade` | mata somar a `null` a uma habilidade | `evolucao.int.test.ts`: as questões sem habilidade são uma linha própria |
| 201 atividades; a mais antiga com 3 ou mais, segunda de um aluno abaixo | integração | 200 mais recentes, `truncada`, números de antes do corte | mata cortar antes de somar; ficar com as antigas | `evolucao.int.test.ts`: 200 atividades cabem; com 201, ficam as 200 mais recentes |
| 61 habilidades fora da ordem do código | integração | as 60 primeiras por código, `truncada` | | `evolucao.int.test.ts`: 60 habilidades cabem; com 61, semeadas fora da ordem do código |
| RF5: Física não vê Matemática | integração | nada | a das duas vê | `evolucao.int.test.ts`: o lote aprovado de Química não aparece, nem na contagem de lotes (na bancada as duas disciplinas são Química e Física) |
| §2 turma da escola B | integração | `NAO_ENCONTRADO` igual | | `atencao-isolamento.int.test.ts`: evolução: a turma da escola B pelo token da A |
| §2 vínculo da professora encerrado, `pendente`, `contestado` | integração | idem | | `atencao-isolamento.int.test.ts`: evolução: o vínculo da professora encerrado nesta turma |
| §2 escola sem ano em curso | integração | idem | | `atencao-isolamento.int.test.ts`: evolução: a escola sem ano em curso |
| §2 `:id` malformado | integração | idem | | `atencao-isolamento.int.test.ts`: evolução: o :id malformado; `input-boundary-late-modules.int.test.ts`: a borda de GET /v1/turmas/:id/evolucao |
| §2 coordenação, aluno, rede | integração | idem | | `atencao-isolamento.int.test.ts`: evolução: a coordenação e o aluno não têm a rota; evolução: chamado direto, o service recusa coordenação, aluno e rede |
| `no-store` | integração | o cabeçalho | | `evolucao.int.test.ts`: a resposta sai com Cache-Control: no-store |

## Como testar

- Montagem: `semearLote` (`apps/api/test/atividade.fixture.ts`) dá os corrigidos sem passar pela prova.
- Ausência de nome: o `JSON.stringify` da resposta contra os nomes e ids semeados.
- Comando: `npx vitest run --project integracao apps/api/src/atividade/atencao/evolucao.int.test.ts`.
- Sem tela.

## Autoconferência

As 13 perguntas do modelo (`.claude/skills/criar-tasks/task-template.md`), respondidas no plano antes de codar.

## Fora do escopo desta tarefa

A tela de Hoje continua lendo `/desempenho` até a 11.0.

## Divergências resolvidas nesta tarefa

| Divergência | Motivo | Onde está na spec (`techspec.md` §, id do `cenarios.md`, documento da seção 11) |
|---|---|---|
| `lotesAprovados` conta os lotes aprovados da turma nas disciplinas, quem quer que esteja corrigido neles; o ponto só existe com alguém da turma agora corrigido na habilidade; a habilidade sem ponto que conte continua na lista, com os pontos dela; a linha sem habilidade é a última | a spec não dizia; é o `lotesAprovados` do desempenho | `techspec.md` §4, "Fixado na 7.0"; `cenarios.md` §1, "Na evolução (7.0)" |
| Medida de `/evolucao` no pior caso, em `atencao.int.test.ts`, fora da tabela da tarefa | a §12 a marcava como não verificada | `techspec.md` §12; `cenarios.md` §1, "Na evolução (7.0)" |

## Mutações

--faltando: 0 linhas (46 blocos, 3 motivos)

Sem bloco, com o motivo:

- `@RequirePermissao('atencao_na_turma', 'ler_evolucao')` na rota: na matriz as três ações de `atencao_na_turma` têm a mesma célula em cada papel, e trocar uma pela outra não muda resposta nenhuma; sem a marcação a API não sobe (`packages/core/src/permissao/permissao-boot-check.ts`), e o vermelho é de carga. O alcance do service tem bloco, e a recusa por papel tem caso
- `EvolucaoService` no `atividade.module.ts`: sem o provedor, a API não sobe, e o vermelho seria erro de carga
- `evolucaoDaTurmaResponseSchema.parse` na saída: é a segunda conferência do contrato; o que o service monta já cumpre o esquema, e os casos conferem o corpo com o mesmo esquema

```mutacao
arquivo: apps/api/src/atividade/atencao/evolucao.service.ts
teste: apps/api/src/atividade/atencao/atencao-isolamento.int.test.ts › evolução: chamado direto, o service recusa coordenação, aluno e rede
-    if (alcanceDe(requestSessao().papel, 'atencao_na_turma', 'ler_evolucao') !== 'turma_vinculada') throw new DomainException(ErrorCode.NAO_ENCONTRADO)
```

```mutacao
arquivo: apps/api/src/atividade/atencao/evolucao.service.ts
teste: apps/api/src/atividade/atencao/atencao-isolamento.int.test.ts › evolução: a turma da escola B pelo token da A
-        if (disciplinas.length === 0) throw new DomainException(ErrorCode.NAO_ENCONTRADO)
```

```mutacao
arquivo: apps/api/src/atividade/atencao/evolucao.service.ts
teste: apps/api/src/atividade/atencao/evolucao.int.test.ts › os fatos são lidos numa transação repeatable read, read only
-      { isolationLevel: 'repeatable read', accessMode: 'read only' },
+      { accessMode: 'read only' },
```

```mutacao
arquivo: apps/api/src/atividade/atencao/evolucao.service.ts
teste: apps/api/src/atividade/atencao/evolucao.int.test.ts › os fatos são lidos numa transação repeatable read, read only
-      { isolationLevel: 'repeatable read', accessMode: 'read only' },
+      { isolationLevel: 'repeatable read' },
```

```mutacao
arquivo: apps/api/src/atividade/atencao/evolucao.service.ts
teste: apps/api/src/atividade/atencao/evolucao.int.test.ts › os fatos são lidos numa transação repeatable read, read only
-        const desempenho = new DesempenhoRepository(tx)
+        const desempenho = new DesempenhoRepository(this.banco)
```

```mutacao
arquivo: apps/api/src/atividade/atencao/evolucao.service.ts
teste: apps/api/src/atividade/atencao/evolucao.int.test.ts › os fatos são lidos numa transação repeatable read, read only
-        const fatos = new AtencaoRepository(tx)
+        const fatos = new AtencaoRepository(this.banco)
```

```mutacao
arquivo: apps/api/src/atividade/atencao/evolucao.service.ts
teste: apps/api/src/atividade/atencao/evolucao.int.test.ts › o lote aprovado de Química não aparece
-        const lotesAprovados = await desempenho.lotesAprovados(turmaId, disciplinas)
+        const lotesAprovados = await desempenho.lotesAprovados(turmaId, 'todas')
```

```mutacao
arquivo: apps/api/src/atividade/atencao/evolucao.service.ts
teste: apps/api/src/atividade/atencao/evolucao.int.test.ts › os pontos saem em ordem de data, e não na de criação
-        const descricoes = await desempenho.descricoesDasHabilidades(turmaId, disciplinas)
+        const descricoes = new Map<string, string>()
```

```mutacao
arquivo: apps/api/src/atividade/atencao/evolucao.service.ts
teste: apps/api/src/atividade/atencao/evolucao.int.test.ts › o transferido, com acerto aprovado na turma, e o desativado ficam fora
-        const acertos = lidos.filter((acerto) => naTurma.has(acerto.alunoId))
+        const acertos = lidos
```

```mutacao
arquivo: apps/api/src/atividade/atencao/evolucao.service.ts
teste: apps/api/src/atividade/atencao/evolucao.int.test.ts › o transferido, com acerto aprovado na turma, e o desativado ficam fora
-        const abaixo = quantosAbaixoPorCodigo(acertos)
+        const abaixo = quantosAbaixoPorCodigo(lidos)
```

```mutacao
arquivo: apps/api/src/atividade/atencao/evolucao.service.ts
teste: apps/api/src/atividade/atencao/evolucao.int.test.ts › o triângulo, três pontos de 2 corrigidos
-        const abaixo = quantosAbaixoPorCodigo(acertos)
+        const abaixo = quantosAbaixoPorCodigo(acertos.filter((um) => acertos.filter((outro) => outro.codigo === um.codigo && outro.atividadeId === um.atividadeId).length >= 3))
```

```mutacao
arquivo: apps/api/src/atividade/atencao/evolucao.service.ts
teste: apps/api/src/atividade/atencao/evolucao.int.test.ts › um ponto de 25 e um de 2, com os dois do ponto pequeno abaixo da metade
-        const abaixo = quantosAbaixoPorCodigo(acertos)
+        const abaixo = quantosAbaixoPorCodigo(acertos.filter((um) => acertos.filter((outro) => outro.codigo === um.codigo && outro.atividadeId === um.atividadeId).length >= 3))
```

```mutacao
arquivo: apps/api/src/atividade/atencao/evolucao.service.ts
teste: apps/api/src/atividade/atencao/evolucao.int.test.ts › 3 que cumprem a regra, um exatamente na metade
-        const abaixo = quantosAbaixoPorCodigo(acertos)
+        const abaixo = quantosAbaixoPorCodigo(acertos.flatMap((um) => [um, { ...um, atividadeId: 'outra' }]))
```

```mutacao
arquivo: apps/api/src/atividade/atencao/evolucao.service.ts
teste: apps/api/src/atividade/atencao/evolucao.int.test.ts › 3 que cumprem a regra, um exatamente na metade
-          habilidadeNaEvolucao({ codigo, acertos: daHabilidade, atividades, abaixo: abaixo.get(codigo) ?? 0, descricoes }),
+          habilidadeNaEvolucao({ codigo, acertos: daHabilidade, atividades, abaixo: [...abaixo.values()].reduce((total, um) => total + um, 0), descricoes }),
```

```mutacao
arquivo: apps/api/src/atividade/atencao/evolucao.service.ts
teste: apps/api/src/atividade/atencao/evolucao.int.test.ts › os pontos saem em ordem de data, e não na de criação
-    const daHabilidade = porCodigo.get(acerto.codigo) ?? new Map<string, AcertoNaAtividade[]>()
+    const daHabilidade = new Map<string, AcertoNaAtividade[]>()
```

```mutacao
arquivo: apps/api/src/atividade/atencao/evolucao.service.ts
teste: apps/api/src/atividade/atencao/evolucao.int.test.ts › os pontos saem em ordem de data, e não na de criação
-    const daAtividade = daHabilidade.get(acerto.atividadeId) ?? []
+    const daAtividade = []
```

```mutacao
arquivo: apps/api/src/atividade/atencao/evolucao.service.ts
teste: apps/api/src/atividade/atencao/evolucao.int.test.ts › os pontos saem em ordem de data, e não na de criação
-  const pontos = atividades.flatMap((atividade) => {
+  const pontos = [...atividades].sort((um, outro) => um.id.localeCompare(outro.id)).flatMap((atividade) => {
```

```mutacao
arquivo: apps/api/src/atividade/atencao/evolucao.service.ts
teste: apps/api/src/atividade/atencao/evolucao.int.test.ts › 200 atividades cabem; com 201
-  const pontos = atividades.flatMap((atividade) => {
+  const pontos = atividades.slice(-MAXIMO_DE_ATIVIDADES_NA_ATENCAO).flatMap((atividade) => {
```

```mutacao
arquivo: apps/api/src/atividade/atencao/evolucao.service.ts
teste: apps/api/src/atividade/atencao/evolucao.int.test.ts › as questões sem habilidade são uma linha própria
-    return corrigidos === undefined ? [] : [{ atividade, corrigidos }]
+    return [{ atividade, corrigidos: corrigidos ?? [] }]
```

```mutacao
arquivo: apps/api/src/atividade/atencao/evolucao.service.ts
teste: apps/api/src/atividade/atencao/evolucao.int.test.ts › o ponto com 2 corrigidos sai menos_de_3 e sem acertos
-const entraNaSoma = (corrigidos: readonly AcertoNaAtividade[]): boolean => corrigidos.length >= PISO_DA_TELA_PROJETADA
+const entraNaSoma = (corrigidos: readonly AcertoNaAtividade[]): boolean => corrigidos.length > PISO_DA_TELA_PROJETADA
```

```mutacao
arquivo: apps/api/src/atividade/atencao/evolucao.service.ts
teste: apps/api/src/atividade/atencao/evolucao.int.test.ts › o ponto com 2 corrigidos sai menos_de_3 e sem acertos
-const entraNaSoma = (corrigidos: readonly AcertoNaAtividade[]): boolean => corrigidos.length >= PISO_DA_TELA_PROJETADA
+const entraNaSoma = (corrigidos: readonly AcertoNaAtividade[]): boolean => corrigidos.length >= PISO_DA_TELA_PROJETADA - 1
```

```mutacao
arquivo: apps/api/src/atividade/atencao/evolucao.service.ts
teste: apps/api/src/atividade/atencao/evolucao.int.test.ts › um ponto de 25 corrigidos e um de 2 outros alunos
-  const somados = pontos.filter((ponto) => entraNaSoma(ponto.corrigidos)).flatMap((ponto) => ponto.corrigidos)
+  const somados = pontos.flatMap((ponto) => ponto.corrigidos)
```

```mutacao
arquivo: apps/api/src/atividade/atencao/evolucao.service.ts
teste: apps/api/src/atividade/atencao/evolucao.int.test.ts › dois pontos de 2 alunos diferentes cada
-    alunosCorrigidos: pisoDeTres(new Set(somados.map((acerto) => acerto.alunoId)).size),
+    alunosCorrigidos: pisoDeTres(new Set(pontos.flatMap((ponto) => ponto.corrigidos).map((acerto) => acerto.alunoId)).size),
```

```mutacao
arquivo: apps/api/src/atividade/atencao/evolucao.service.ts
teste: apps/api/src/atividade/atencao/evolucao.int.test.ts › os pontos saem em ordem de data, e não na de criação
-    alunosCorrigidos: pisoDeTres(new Set(somados.map((acerto) => acerto.alunoId)).size),
+    alunosCorrigidos: pisoDeTres(somados.length),
```

```mutacao
arquivo: apps/api/src/atividade/atencao/evolucao.service.ts
teste: apps/api/src/atividade/atencao/evolucao.int.test.ts › as questões sem habilidade são uma linha própria
-    habilidade: codigo === null ? null : habilidadeDe(codigo, descricoes),
+    habilidade: habilidadeDe(codigo ?? 'sem', descricoes),
```

```mutacao
arquivo: apps/api/src/atividade/atencao/evolucao.service.ts
teste: apps/api/src/atividade/atencao/evolucao.int.test.ts › as questões sem habilidade são uma linha própria
-    ...(codigo === null ? {} : { alunosAbaixoDaMetade: pisoDeTres(abaixo) }),
+    alunosAbaixoDaMetade: pisoDeTres(abaixo),
```

```mutacao
arquivo: apps/api/src/atividade/atencao/evolucao.service.ts
teste: apps/api/src/atividade/atencao/evolucao.int.test.ts › 2 alunos abaixo da metade na habilidade
-    ...(codigo === null ? {} : { alunosAbaixoDaMetade: pisoDeTres(abaixo) }),
+    ...(codigo === null ? {} : { alunosAbaixoDaMetade: abaixo }),
```

```mutacao
arquivo: apps/api/src/atividade/atencao/evolucao.service.ts
teste: apps/api/src/atividade/atencao/evolucao.int.test.ts › a habilidade com um ponto só, de 2 corrigidos
-    ...(somados.length === 0 ? {} : soma(somados)),
+    ...soma(somados),
```

```mutacao
arquivo: apps/api/src/atividade/atencao/evolucao.service.ts
teste: apps/api/src/atividade/atencao/evolucao.int.test.ts › o ponto com 2 corrigidos sai menos_de_3 e sem acertos
-      alunosCorrigidos: pisoDeTres(corrigidos.length),
+      alunosCorrigidos: corrigidos.length,
```

```mutacao
arquivo: apps/api/src/atividade/atencao/evolucao.service.ts
teste: apps/api/src/atividade/atencao/evolucao.int.test.ts › o ponto com 2 corrigidos sai menos_de_3 e sem acertos
-      ...(entraNaSoma(corrigidos) ? soma(corrigidos) : {}),
+      ...soma(corrigidos),
```

```mutacao
arquivo: apps/api/src/atividade/atencao/evolucao.service.ts
teste: apps/api/src/atividade/atencao/evolucao.int.test.ts › o corpo não leva id nem nome de nenhum aluno
falha: not.toContain(id)
-      titulo: atividade.titulo,
+      titulo: corrigidos[0]?.alunoId ?? atividade.titulo,
```

```mutacao
arquivo: apps/api/src/atividade/atencao/evolucao.service.ts
teste: apps/api/src/atividade/atencao/evolucao.int.test.ts › 60 habilidades cabem; com 61
-    porHabilidade: porHabilidade.slice(0, MAXIMO_DE_HABILIDADES_NA_ATENCAO).map((parte) => ({ ...parte, atividades: parte.atividades.slice(-MAXIMO_DE_ATIVIDADES_NA_ATENCAO) })),
+    porHabilidade: porHabilidade.slice(-MAXIMO_DE_HABILIDADES_NA_ATENCAO).map((parte) => ({ ...parte, atividades: parte.atividades.slice(-MAXIMO_DE_ATIVIDADES_NA_ATENCAO) })),
```

```mutacao
arquivo: apps/api/src/atividade/atencao/evolucao.service.ts
teste: apps/api/src/atividade/atencao/evolucao.int.test.ts › 200 atividades cabem; com 201
-    porHabilidade: porHabilidade.slice(0, MAXIMO_DE_HABILIDADES_NA_ATENCAO).map((parte) => ({ ...parte, atividades: parte.atividades.slice(-MAXIMO_DE_ATIVIDADES_NA_ATENCAO) })),
+    porHabilidade: porHabilidade.slice(0, MAXIMO_DE_HABILIDADES_NA_ATENCAO).map((parte) => ({ ...parte, atividades: parte.atividades.slice(0, MAXIMO_DE_ATIVIDADES_NA_ATENCAO) })),
```

```mutacao
arquivo: apps/api/src/atividade/atencao/evolucao.service.ts
teste: apps/api/src/atividade/atencao/evolucao.int.test.ts › 60 habilidades cabem; com 61
-    truncada: porHabilidade.length > MAXIMO_DE_HABILIDADES_NA_ATENCAO || porHabilidade.some((parte) => parte.atividades.length > MAXIMO_DE_ATIVIDADES_NA_ATENCAO),
+    truncada: porHabilidade.some((parte) => parte.atividades.length > MAXIMO_DE_ATIVIDADES_NA_ATENCAO),
```

```mutacao
arquivo: apps/api/src/atividade/atencao/evolucao.service.ts
teste: apps/api/src/atividade/atencao/evolucao.int.test.ts › 200 atividades cabem; com 201
-    truncada: porHabilidade.length > MAXIMO_DE_HABILIDADES_NA_ATENCAO || porHabilidade.some((parte) => parte.atividades.length > MAXIMO_DE_ATIVIDADES_NA_ATENCAO),
+    truncada: porHabilidade.length > MAXIMO_DE_HABILIDADES_NA_ATENCAO,
```

```mutacao
arquivo: apps/api/src/atividade/atencao/evolucao.service.ts
teste: apps/api/src/atividade/atencao/evolucao.int.test.ts › 60 habilidades cabem; com 61
-    truncada: porHabilidade.length > MAXIMO_DE_HABILIDADES_NA_ATENCAO || porHabilidade.some((parte) => parte.atividades.length > MAXIMO_DE_ATIVIDADES_NA_ATENCAO),
+    truncada: porHabilidade.length >= MAXIMO_DE_HABILIDADES_NA_ATENCAO || porHabilidade.some((parte) => parte.atividades.length > MAXIMO_DE_ATIVIDADES_NA_ATENCAO),
```

```mutacao
arquivo: apps/api/src/atividade/atencao/evolucao.service.ts
teste: apps/api/src/atividade/atencao/evolucao.int.test.ts › 200 atividades cabem; com 201
-    truncada: porHabilidade.length > MAXIMO_DE_HABILIDADES_NA_ATENCAO || porHabilidade.some((parte) => parte.atividades.length > MAXIMO_DE_ATIVIDADES_NA_ATENCAO),
+    truncada: porHabilidade.length > MAXIMO_DE_HABILIDADES_NA_ATENCAO || porHabilidade.some((parte) => parte.atividades.length >= MAXIMO_DE_ATIVIDADES_NA_ATENCAO),
```

```mutacao
arquivo: apps/api/src/atividade/atencao/atencao.controller.ts
teste: apps/api/src/atividade/atencao/evolucao.int.test.ts › a resposta sai com Cache-Control: no-store
   @RequirePermissao('atencao_na_turma', 'ler_evolucao')
-  @Header('Cache-Control', 'no-store')
```

```mutacao
arquivo: apps/api/src/atividade/atencao/atencao.controller.ts
teste: apps/api/test/input-boundary-late-modules.int.test.ts › a borda de GET /v1/turmas/:id/evolucao
-  readEvolucao(@Param('id', IdPipe) turmaId: string): Promise<EvolucaoDaTurmaResponse> {
+  readEvolucao(@Param('id') turmaId: string): Promise<EvolucaoDaTurmaResponse> {
```

```mutacao
arquivo: apps/api/src/atividade/atencao/evolucao.service.ts
teste: apps/api/src/atividade/atencao/evolucao.int.test.ts › os pontos saem em ordem de data, e não na de criação
-          habilidadeNaEvolucao({ codigo, acertos: daHabilidade, atividades, abaixo: abaixo.get(codigo) ?? 0, descricoes }),
+          habilidadeNaEvolucao({ codigo, acertos: daHabilidade, atividades, abaixo: abaixo.get(codigo) ?? 1, descricoes }),
```

```mutacao
arquivo: apps/api/src/atividade/atencao/evolucao.service.ts
teste: apps/api/src/atividade/atencao/evolucao.int.test.ts › 3 que cumprem a regra, um exatamente na metade
-  for (const { codigo } of abaixoDaMetade(acertos)) quantos.set(codigo, (quantos.get(codigo) ?? 0) + 1)
+  for (const { codigo } of abaixoDaMetade(acertos)) quantos.set(codigo, 1)
```

```mutacao
arquivo: apps/api/src/atividade/atencao/evolucao.service.ts
teste: apps/api/src/atividade/atencao/evolucao.int.test.ts › 3 que cumprem a regra, um exatamente na metade
-  for (const { codigo } of abaixoDaMetade(acertos)) quantos.set(codigo, (quantos.get(codigo) ?? 0) + 1)
+  for (const { codigo } of abaixoDaMetade(acertos)) quantos.set(codigo, (quantos.get(codigo) ?? 1) + 1)
```

```mutacao
arquivo: apps/api/src/atividade/atencao/atencao.repository.ts
teste: apps/api/src/atividade/atencao/evolucao.int.test.ts › a nota alterada depois de lançada
           eq(entrega.turmaId, turmaId),
-          eq(entrega.estado, 'aprovada'),
+          inArray(entrega.estado, ['aprovada', 'substituida']),
           inArray(artefato.disciplinaId, [...disciplinas]),
           alunoId === undefined ? undefined : eq(correcao.alunoId, alunoId),
```

```mutacao
arquivo: apps/api/src/atividade/atencao/atencao.repository.ts
teste: apps/api/src/atividade/atencao/evolucao.int.test.ts › a nota alterada depois de lançada
           eq(entrega.turmaId, turmaId),
-          eq(entrega.estado, 'aprovada'),
+          inArray(entrega.estado, ['aprovada', 'rejeitada']),
           inArray(artefato.disciplinaId, [...disciplinas]),
           alunoId === undefined ? undefined : eq(correcao.alunoId, alunoId),
```

```mutacao
arquivo: apps/api/src/atividade/atencao/atencao.repository.ts
teste: apps/api/src/atividade/atencao/evolucao.int.test.ts › a nota alterada depois de lançada
           eq(entrega.turmaId, turmaId),
-          eq(entrega.estado, 'aprovada'),
+          inArray(entrega.estado, ['aprovada', 'pendente']),
           inArray(artefato.disciplinaId, [...disciplinas]),
           alunoId === undefined ? undefined : eq(correcao.alunoId, alunoId),
```

```mutacao
arquivo: apps/api/src/atividade/atencao/evolucao.service.ts
teste: apps/api/src/atividade/atencao/evolucao.int.test.ts › quem saiu e voltou à turma conta com todo acerto aprovado nela
-        const acertos = lidos.filter((acerto) => naTurma.has(acerto.alunoId))
+        const acertos = lidos.filter((acerto) => alunos.some((aluno) => aluno.alunoId === acerto.alunoId && aplicacoes.some((uma) => uma.atividadeId === acerto.atividadeId && uma.aplicadaEm >= aluno.desde)))
```

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| `tenancy-guardian` (1ª) | Caso com professora com vínculo nas duas escolas, para provar sozinha a cláusula `vinculo.escolaId` de `disciplinasDaProfessora` | Recusada: o caso não distinguiria a cláusula. `usuario` é de uma escola só (`escola_id` obrigatório) e o vínculo referencia `(escola_id, usuario_id)` (`vinculo_usuario_da_escola_fk`, `packages/core/src/db/schema/vinculo.ts`); a mesma conta em duas escolas tem um `usuarioId` em cada uma (`sessaoDaMesmaConta`, `apps/api/test/sessao.fixture.ts`), e a cláusula `vinculo.usuarioId` já exclui o vínculo da outra |
| `infra-guardian` (1ª) | Incluir `/evolucao` no cenário de carga junto com `/atencao` e a ficha, para medir a espera do pool com as três abas | `TODO.md`, junto do item da 4.0 "Incluir `/atencao` no cenário de carga" (dono: Arquiteto) |
| `infra-guardian` (1ª) | "Se a carga de uma consulta crescer, por exemplo se `acertos` passar a ler mais de uma turma, vale guardar o `EXPLAIN` dela ao lado da medida" | `TODO.md`, junto do item da 6.0 sobre o plano de `AtencaoRepository.acertos` |
| `infra-guardian` (1ª) | Limite folgado (por exemplo 500 ms) no caso "a evolução da turma no mesmo pior caso" | `TODO.md`, para a retro da F6e, junto do item da 4.0 sobre o limite impresso e não conferido: as três medidas do arquivo seguem a mesma forma, e a decisão vale para todas |
| `revisor-geral` (1ª), `privacy-guardian` (1ª) | Tirar `habilidadeDe`, `atividadesPorData` e `AtividadeDaFicha` para um módulo neutro em `atencao/` | `TODO.md`: próxima tarefa que mudar `atencao.service.ts`, que esta não altera |
| `revisor-geral` (1ª) | Escrever `nulls last` no `orderBy` de `AtencaoRepository.acertos` | `TODO.md`: próxima tarefa que mudar a consulta; `atencao.repository.ts` não é alterado nesta, e o caso "as questões sem habilidade são uma linha própria, a última" cobre a ordem de hoje |
| `privacy-guardian` (1ª) | Registrar o risco de deduzir o acerto de um aluno comparando a tela ao longo do tempo (ponto de 3 corrigidos que passa a 4) | Tarefa 12.0 (12.1), na AIA do diagnóstico. A parte "talvez na pendência da tela 11.0: projetar só pontos fechados ou com folga acima do piso" vai para o `TODO.md` (dono: Arquiteto) |
| `test-engineer` (1ª) | Registrar na retro que nenhuma das três rotas testa a rede pela rota | `TODO.md`, para a retro da F6e |
| `test-engineer` (1ª) | Medir `/evolucao` no teto de 200 atividades, ou registrar na §12 que o plano das consultas não é conferido (decisão deixada ao `infra-guardian`) | Recusada: a `techspec.md` §12 já registra que "o plano das consultas dela não é conferido por caso", a §7c fixa a medida em 45 alunos e 40 atividades, e o `infra-guardian` (1ª): "A medida no pior caso é suficiente agora" |
| `tenancy-guardian` (2ª) | "Os casos novos alteram `vinculo` e `usuario` direto por SQL. Para isolamento isso basta, mas o caminho real de encerrar e refazer o vínculo não passa pela rota. É só cobertura extra e cabe na retro" | `TODO.md`, para a retro da F6e, junto do item de que nenhuma das três rotas testa a rede pela rota |
| `infra-guardian` (2ª) | O cenário de carga ainda não inclui `/evolucao`: "Ela precisa ser feita antes do piloto, e não só na retro" | `TODO.md`, no item da 7.0 "Incluir `/evolucao` no cenário de carga", acrescentando a frase |
| `infra-guardian` (2ª) | O plano de `AtencaoRepository.acertos` com estatística desatualizada: "Ainda não há dono com data: alguém precisa conferir o plano com `EXPLAIN` ou ajustar `autovacuum_analyze_scale_factor` em `correcao` e `entrega` (por migration) antes do piloto" | `TODO.md`, no item já aberto em "Da atencao-na-turma, tarefa 6.0", acrescentando a frase |
| `conformidade-reviewer` (2ª) | "Vale que a AIA do diagnóstico (12.0, 12.1) cite o item 6a da regra 70 ao registrá-lo, e não só a regra 20" (o risco de deduzir o acerto quando um ponto passa de 3 para 4 corrigidos) | Tarefa 12.0 (12.1) |
| `privacy-guardian` (2ª) | Mantém a recomendação da 1ª: "A regra do caso \"saiu e voltou\" (o acerto de antes da saída entra) aumenta um pouco essa diferença entre telas. Vale citá-la na mesma análise da AIA" | Tarefa 12.0 (12.1); a parte da tela já está no `TODO.md`, para a 11.0 |
| `revisor-geral` (2ª) | No caso "quem saiu e voltou", acrescentar `and estado = 'confirmado'` no `update vinculo` que encerra, para o caso ficar firme se a fixture mudar | `TODO.md`: próxima tarefa que mudar `evolucao.int.test.ts`. O revisor diz que hoje funciona |
| `revisor-geral` (2ª) | A mutação `abaixo.get(codigo) ?? 1` é morta pelo caso "os pontos saem em ordem de data": "Um caso com nome dessa regra deixaria a ligação legível" | `TODO.md`: próxima tarefa que mudar `evolucao.int.test.ts` |
| `test-engineer` (2ª) | Um caso da nota alterada depois de lançada também em `atencao.int.test.ts`, para cada rota ter a sua prova "para quando alguém separar as consultas" | `TODO.md`: para quando as consultas de `/atencao`, da ficha e da evolução forem separadas, ou a próxima tarefa que mudar o filtro de estado do lote |
| `test-engineer` (2ª) | No caso da nota alterada, o lote `substituida` é semeado sem a cadeia completa de `substitui_id` | Recusada: o próprio revisor registra "Hoje basta, porque a regra filtra por estado"; só muda se a regra passar a seguir a cadeia |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-12-05 04:08:41 | 2026-12-05 04:09:12 | `tenancy-guardian` | 1 | APROVADO | a46731e902d032fbc |
| 2026-12-05 04:08:48 | 2026-12-05 04:09:21 | `infra-guardian` | 1 | APROVADO | ace0894528d5a1128 |
| 2026-12-05 04:08:52 | 2026-12-05 04:09:31 | `revisor-geral` | 1 | APROVADO | adea0617381e8bd05 |
| 2026-12-05 04:08:46 | 2026-12-05 04:09:40 | `conformidade-reviewer` | 1 | APROVADO | af9bccfb58fb7d98a |
| 2026-12-05 04:08:44 | 2026-12-05 04:09:43 | `privacy-guardian` | 1 | APROVADO | a5b6a7fafbd7b7e43 |
| 2026-12-05 04:08:50 | 2026-12-05 04:10:46 | `test-engineer` | 1 | APROVADO | a51ec08c85f89daad |
| 2026-12-05 04:38:00 | 2026-12-05 04:38:19 | `tenancy-guardian` | 2 | APROVADO | ae628e02345ef467a |
| 2026-12-05 04:38:10 | 2026-12-05 04:38:24 | `infra-guardian` | 2 | APROVADO | acfa1f91462f23079 |
| 2026-12-05 04:38:07 | 2026-12-05 04:38:25 | `conformidade-reviewer` | 2 | APROVADO | a0de2f09a3ccf9b84 |
| 2026-12-05 04:38:03 | 2026-12-05 04:38:32 | `privacy-guardian` | 2 | APROVADO | a372a2dd7dbd6b3b6 |
| 2026-12-05 04:38:17 | 2026-12-05 04:38:51 | `revisor-geral` | 2 | APROVADO | a255e830a57229da2 |
| 2026-12-05 04:38:14 | 2026-12-05 04:39:09 | `test-engineer` | 2 | APROVADO | a148f92ff4eed323f |
