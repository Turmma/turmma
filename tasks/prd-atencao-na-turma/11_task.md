# Tarefa 11.0 — Hoje › "Acerto por habilidade" lê `/evolucao`

**Funcionalidade:** atencao-na-turma · **Depende de:** 7.0, 10.0
**Subagentes obrigatórios:** `frontend-reviewer`, `privacy-guardian`, `tenancy-guardian`, `conformidade-reviewer`, `infra-guardian`
**Porte:** grande

## Objetivo

A aba Hoje deixa de pedir `/desempenho` (que traz nome) e mostra o acerto por habilidade e, recolhido, "Atividade a
atividade", pela `/evolucao`, com o piso de 3 em todo número.

## Contexto necessário

- `techspec.md` §9 (Hoje, piso, texto desmentido), §4
- `prd.md` RF3, RF4
- `cenarios.md` §1 (RF3) e §4 (Hoje)
- `.claude/rules/50`, `20` (item 5)
- `apps/web/src/areas/professor/turmas/TurmaHoje.tsx` (a seção "Acerto por habilidade" e `detalheDaHabilidade`, linha ~309)
- `apps/web/src/areas/professor/atividades/api/atividades.ts:103-107` (a leitura de `/desempenho` que Hoje usa hoje)
- `docs/roteiro-da-demonstracao.md:248` (passo 4) e `e2e/roteiro-da-demonstracao.spec.ts`

## Subtarefas

- [x] 11.1 — `apps/web/src/areas/professor/turmas/api/evolucao.ts`: `useEvolucaoDaTurma(turmaId)`, chave sob
  `DESEMPENHO_QUERY_KEY`, `staleTime` de 60 s, sem releitura sozinha
- [x] 11.2 — A barra de hoje por habilidade e, recolhido, "Atividade a atividade" (pontos em ordem de data); a linha sem
  habilidade como hoje
- [x] 11.3 — Os textos do piso, de `cenarios.md` §4
- [x] 11.4 — Hoje não importa mais a leitura de `/desempenho`
- [x] 11.5 — Texto antigo: `grep -rn 'acertaram menos da metade\|acertou menos da metade' e2e/ docs/ apps/web/src`, cada
  ocorrência trocada ou justificada (`e2e/professor-turma-aberta.spec.ts:72-73`); `docs/interface.md` 1.7 (Hoje); o
  roteiro conferido passo a passo contra `e2e/roteiro-da-demonstracao.spec.ts`. **Depois da troca**, sobram só as da regra
  de "Precisam de atenção" ("Quem acertou menos da metade numa habilidade…"), que é outro texto e continua valendo:
  `textos-da-atencao.ts` (`CRITERIO_DA_ATENCAO`), `textos-da-atencao.test.ts`, `AlunosDaTurma.test.tsx`,
  `FichaDoAluno.test.tsx` e `e2e/professor-turma-alunos.spec.ts`; em `docs/` não sobra nenhuma
- [x] 11.6 — Testes

## Arquivos previstos

| Arquivo | Novo ou alterado |
|---|---|
| `apps/web/src/areas/professor/turmas/api/evolucao.ts` | novo |
| `apps/web/src/areas/professor/turmas/TurmaHoje.tsx` | alterado |
| `apps/web/src/areas/professor/turmas/TurmaHoje.test.tsx` | alterado |
| `apps/web/src/areas/professor/turmas/Turma.test.tsx` | alterado |
| `e2e/professor-turma-aberta.spec.ts` | alterado |
| `e2e/roteiro-da-demonstracao.spec.ts` | alterado |
| `docs/roteiro-da-demonstracao.md` | alterado |
| `docs/interface.md` | alterado |

## Testes que provam a regra

| Cenário | Tipo | O que prova | O que distingue | Caso |
|---|---|---|---|---|
| Hoje não pede `/desempenho` | componente | nenhuma chamada a ele | o pedido contado na rede falsa | `TurmaHoje.test.tsx` › "Hoje não pede `/desempenho`, que traz nome: o acerto vem de `/evolucao`, lida uma vez, e nenhum aluno vai à aba"; `Turma.test.tsx` › "Hoje lê a evolução, sem nome, e não o desempenho, que é de Alunos" |
| evolução carregando | componente | "Carregando o desempenho da turma…" | | `TurmaHoje.test.tsx` › "carregando: cada bloco diz que está lendo, e nenhum diz que não há nada" |
| `lotesAprovados: 0` | componente | o vazio tracejado de hoje | só com a leitura terminada | `TurmaHoje.test.tsx` › "só de correção aprovada: com `lotesAprovados` zero não há barra, e o vazio diz o que falta", e o caso "carregando…" |
| ponto pequeno | componente | "Menos de 3 alunos corrigidos" | mata número cru | `TurmaHoje.test.tsx` › "\"Atividade a atividade\" vem recolhido; aberto, mostra os pontos na ordem de data que a API manda, e o de menos de 3 corrigidos sem número" |
| barra sem ponto que conte | componente | "Nenhuma atividade com 3 ou mais alunos corrigidos" | mata "0 de 0" | `TurmaHoje.test.tsx` › "a habilidade sem atividade que entre na soma não desenha barra nem \"0 de 0\": diz isso e, ao lado, a contagem abaixo da metade" |
| sem ponto que conte e 3 abaixo da metade | componente | os dois textos, lado a lado | mata esconder a contagem | o mesmo caso da linha de cima |
| contagem `menos_de_3` | componente | "Menos de 3 alunos abaixo da metade nesta habilidade" | | `TurmaHoje.test.tsx` › "a contagem abaixo da metade %s é dita como \"%s\", sem número cru de 1 ou 2" |
| "Atividade a atividade" recolhido e aberto | componente | os pontos em ordem de data | | `TurmaHoje.test.tsx` › "\"Atividade a atividade\" vem recolhido; aberto, …" |
| a evolução cai e os sinais não | componente | o erro da seção com "Tentar de novo"; os sinais continuam | | `TurmaHoje.test.tsx` › "erro de uma leitura só: o bloco dela mostra o erro, e o outro segue com o dado" |
| e2e de Hoje contra a API real | e2e | a barra e "Menos de 3 alunos corrigidos" | a semente tem uma atividade com 2 corrigidos e outra com 3 ou mais na mesma habilidade | `professor-turma-aberta.spec.ts` › "com lote aprovado, Hoje mostra o acerto da API de verdade com o piso de 3, \"Atividade a atividade\" recolhido, barra neutra e nem nota, ranking nem aluno" |
| recomeço: resposta atrasada de `/evolucao` da turma anterior | e2e | não entra na turma aberta | `page.route` segurando a resposta | `professor-turma-aberta.spec.ts` › "resposta atrasada: a evolução da primeira turma, ainda a caminho quando a professora abre a segunda, não aparece nela nem fica no cache" |
| recomeço: a segunda professora na mesma aba, sem reload | e2e | nada da evolução da primeira | `professor-sino.spec.ts:251` | `professor-sino.spec.ts` › "recomeço: a segunda professora da mesma escola, na mesma aba, não herda o sino, as turmas nem as contagens da anterior" |
| recomeço: falha e "Tentar de novo" | componente | relê; o erro sai | | `TurmaHoje.test.tsx` › "a evolução falha e \"Tentar de novo\" relê: a releitura é anunciada, o erro sai e os sinais continuam na tela" |
| recomeço: a mesma entrada de novo | — | não se aplica: sem link, token nem formulário | | não se aplica |
| barra neutra | e2e | cinza, nunca vermelha (o caso de `professor-turma-aberta.spec.ts:75`) | | o caso "com lote aprovado, Hoje mostra o acerto da API de verdade…" |
| 1366 × 768 e 360 × 800 | e2e | só o painel rola; sem rolagem de lado | `soOPainelDaAbaRola` | `professor-turma-aberta.spec.ts` › "1366 × 768 com \"Atividade a atividade\" aberto: …" e "360 × 800 com …" |
| vocabulário proibido | e2e | `VOCABULARIO_DE_NOTA` | | o caso "com lote aprovado, Hoje mostra o acerto da API de verdade…" |
| roteiro, passo 4 | e2e | `roteiro-da-demonstracao.spec.ts` verde com o texto novo | | `roteiro-da-demonstracao.spec.ts` › "do painel da operação à governança, na ordem da reunião, com o adaptador falso", passo "a turma mostra o acerto por habilidade, e a aluna vê o diagnóstico, com quem aprovou, sem nota" |

## Como testar

- Componente: `TurmaHoje.test.tsx` › "carregando…" (~146), "erro de uma leitura só…" (~177), "sem sinal… sem correção
  aprovada…" (~187); a rede falsa (`rede.responderPor`, linha ~89) troca `/desempenho` por `/evolucao`.
- E2E: `e2e/professor-turma-aberta.spec.ts` (a região "Acerto por habilidade", linha ~68).
- Comandos: `npx vitest run --project unidade apps/web/src/areas/professor/turmas/`;
  `node tools/ci/e2e.ts --manter-ambiente e2e/professor-turma-aberta.spec.ts e2e/roteiro-da-demonstracao.spec.ts`.
- Autoconferência 2: procure cada texto novo em `e2e/` e rode os specs que o contam.
- Telas: `professora`, `/professor/turmas/:id?aba=hoje`; a barra, e "Atividade a atividade" aberto.

## Autoconferência

As 13 perguntas do modelo (`.claude/skills/criar-tasks/task-template.md`), respondidas no plano antes de codar.

## Fora do escopo desta tarefa

Os sinais e a atenção humana (8.0). "Por aluno" continua lendo `/desempenho`.

## Divergências resolvidas nesta tarefa

| Divergência | Motivo | Onde está na spec (`techspec.md` §, id do `cenarios.md`, documento da seção 11) |
|---|---|---|
| Textos que a spec não dava: a contagem zero, o apoio com a regra do "abaixo da metade" e do que fica fora da soma, o vazio de lote aprovado só de quem saiu e a linha do `truncada` | a §9 e `cenarios.md` §4 fixam só parte deles, e a seção ficaria em branco ou o número sem origem | `techspec.md` §9, "Fixado na 11.0"; `cenarios.md` §4, "Em Hoje (11.0, …)"; `docs/interface.md` 1.7 |
| A habilidade sem atividade que entre na soma não desenha barra, e a linha sem habilidade não leva contagem, só a explicação | barra vazia diria 0 de acerto; a API não manda `alunosAbaixoDaMetade` na linha sem habilidade | `techspec.md` §9, "Fixado na 11.0"; `cenarios.md` §4, "Em Hoje (11.0, …)"; `docs/interface.md` 1.7 |
| `e2e/support/atencao-db.ts` ganha `comListaDeDois`, e o recomeço entra em `e2e/professor-sino.spec.ts`, fora dos arquivos previstos | a semente não tinha, na mesma habilidade, uma atividade com 2 corrigidos e outra com 3 ou mais; a linha do recomeço da segunda professora, na tabela de testes, aponta o caso do sino | `techspec.md` §9, "Fixado na 11.0"; `cenarios.md` §4b |

## Mutações

--faltando: 0 linhas (47 blocos, 3 motivos)

Sem bloco, as classes que a ordem da 1ª rodada trouxe (o filete entre as habilidades, `border-t border-linha pt-4 first:border-t-0 first:pt-0`, e o respiro do resumo, `-mx-2 rounded-controle px-2`): são só desenho, sem condição, texto nem papel, e o jsdom não aplica o CSS. Foram vistas na vitrine, a 1366 × 768 e a 360 px.

Sem bloco, o termo `detalhe !== undefined` da linha sem barra: sem a condição sobra um parágrafo vazio, sem texto, papel nem nome; só o respiro muda. O outro termo da linha tem o bloco dele.

Sem bloco, o termo `sinais.isFetching` de `tentando={sinais.isFetching || evolucao.isFetching}`: o `ErrorState` dos sinais só existe com os sinais sem dado, e o TanStack Query os devolve a `pending` ao reler, quando o bloco sai da tela; o termo não é observável. A linha é a de antes, com a segunda leitura trocada.

Sem bloco: as asserções novas dos e2e (a soma e o piso contra a API real, a cor neutra, `VOCABULARIO_DE_NOTA`, `soOPainelDaAbaRola`, `scrollWidth`, `seriousViolations`, a resposta atrasada e a segunda professora) não têm cláusula nova no código além das que os blocos abaixo matam no componente.

```mutacao
arquivo: apps/web/src/areas/professor/turmas/api/evolucao.ts
teste: apps/web/src/areas/professor/turmas/TurmaHoje.test.tsx › Hoje não pede
falha: /desempenho`)).toBe(0)
-    queryFn: ({ signal }) => authedGet(`/v1/turmas/${encodeURIComponent(turmaId)}/evolucao`, evolucaoDaTurmaResponseSchema, signal),
+    queryFn: ({ signal }) => {
+      void authedGet(`/v1/turmas/${turmaId}/desempenho`, evolucaoDaTurmaResponseSchema, signal).catch(() => undefined)
+      return authedGet(`/v1/turmas/${encodeURIComponent(turmaId)}/evolucao`, evolucaoDaTurmaResponseSchema, signal)
+    },
```

```mutacao
arquivo: apps/web/src/areas/professor/turmas/api/evolucao.ts
teste: apps/web/src/areas/professor/turmas/TurmaHoje.test.tsx › o que a aprovação de um lote invalida relê a evolução aberta
-    queryKey: [...DESEMPENHO_QUERY_KEY, 'evolucao', turmaId],
+    queryKey: ['evolucao', turmaId],
```

```mutacao
arquivo: apps/web/src/areas/professor/turmas/api/evolucao.ts
teste: apps/web/src/areas/professor/turmas/TurmaHoje.test.tsx › outra turma no mesmo cliente não mostra a evolução da anterior
-    queryKey: [...DESEMPENHO_QUERY_KEY, 'evolucao', turmaId],
+    queryKey: [...DESEMPENHO_QUERY_KEY, 'evolucao'],
```

```mutacao
arquivo: apps/web/src/areas/professor/turmas/api/evolucao.ts
teste: apps/web/src/areas/professor/turmas/TurmaHoje.test.tsx › não há releitura sozinha: o tempo passar não relê
falha: expect(vezesQue(rede, EVOLUCAO_DA_TURMA)).toBe(1)
-    staleTime: FRESCOR_DA_EVOLUCAO_MS,
+    staleTime: 0,
```

```mutacao
arquivo: apps/web/src/areas/professor/turmas/api/evolucao.ts
teste: apps/web/src/areas/professor/turmas/TurmaHoje.test.tsx › não há releitura sozinha: o tempo passar não relê
-    staleTime: FRESCOR_DA_EVOLUCAO_MS,
+    staleTime: 600_000,
```

```mutacao
arquivo: apps/web/src/areas/professor/turmas/api/evolucao.ts
teste: apps/web/src/areas/professor/turmas/TurmaHoje.test.tsx › não há releitura sozinha: o tempo passar não relê
falha: expect(vezesQue(rede, EVOLUCAO_DA_TURMA)).toBe(1)
-    staleTime: FRESCOR_DA_EVOLUCAO_MS,
+    staleTime: FRESCOR_DA_EVOLUCAO_MS,
+    refetchInterval: 30_000,
```

```mutacao
arquivo: apps/web/src/areas/professor/turmas/api/evolucao.ts
teste: apps/web/src/areas/professor/turmas/TurmaHoje.test.tsx › com a aba fora da tela, a evolução e a chave com o id da turma saem da memória
-    gcTime: 0,
```

```mutacao
arquivo: apps/web/src/areas/professor/turmas/TurmaHoje.tsx
teste: apps/web/src/areas/professor/turmas/TurmaHoje.test.tsx › os sinais ainda carregando e a evolução em erro
-  const caiuTudo = sinais.isError && sinais.data === undefined && evolucao.isError && dados === undefined
+  const caiuTudo = sinais.data === undefined && evolucao.isError && dados === undefined
```

```mutacao
arquivo: apps/web/src/areas/professor/turmas/TurmaHoje.tsx
teste: apps/web/src/areas/professor/turmas/TurmaHoje.test.tsx › a releitura dos sinais que falha com eles na tela, e a evolução em erro
-  const caiuTudo = sinais.isError && sinais.data === undefined && evolucao.isError && dados === undefined
+  const caiuTudo = sinais.isError && evolucao.isError && dados === undefined
```

```mutacao
arquivo: apps/web/src/areas/professor/turmas/TurmaHoje.tsx
teste: apps/web/src/areas/professor/turmas/TurmaHoje.test.tsx › os sinais em erro e a evolução ainda carregando
falha: queryByText(/Também não foi possível carregar o acerto/)
-  const caiuTudo = sinais.isError && sinais.data === undefined && evolucao.isError && dados === undefined
+  const caiuTudo = sinais.isError && sinais.data === undefined && dados === undefined
```

```mutacao
arquivo: apps/web/src/areas/professor/turmas/TurmaHoje.tsx
teste: apps/web/src/areas/professor/turmas/TurmaHoje.test.tsx › a releitura da evolução que falha com ela na tela, e os sinais em erro
falha: queryByText(/Também não foi possível carregar o acerto/)
-  const caiuTudo = sinais.isError && sinais.data === undefined && evolucao.isError && dados === undefined
+  const caiuTudo = sinais.isError && sinais.data === undefined && evolucao.isError
```

```mutacao
arquivo: apps/web/src/areas/professor/turmas/TurmaHoje.tsx
teste: apps/web/src/areas/professor/turmas/TurmaHoje.test.tsx › as duas leituras caem, e a releitura em que os sinais falham de novo
-            tentando={sinais.isFetching || evolucao.isFetching}
+            tentando={sinais.isFetching}
```

```mutacao
arquivo: apps/web/src/areas/professor/turmas/TurmaHoje.tsx
teste: apps/web/src/areas/professor/turmas/TurmaHoje.test.tsx › erro das duas leituras: um erro só
-              if (evolucao.isError) void evolucao.refetch({ cancelRefetch: false })
+              if (false) void evolucao.refetch({ cancelRefetch: false })
```

```mutacao
arquivo: apps/web/src/areas/professor/turmas/TurmaHoje.tsx
teste: apps/web/src/areas/professor/turmas/TurmaHoje.test.tsx › dos sinais não relê a evolução que não falhou
falha: expect(vezesQue(rede, EVOLUCAO_DA_TURMA)).toBe(1)
-              if (evolucao.isError) void evolucao.refetch({ cancelRefetch: false })
+              void evolucao.refetch({ cancelRefetch: false })
```

```mutacao
arquivo: apps/web/src/areas/professor/turmas/TurmaHoje.tsx
teste: apps/web/src/areas/professor/turmas/TurmaHoje.test.tsx › com habilidade na resposta, o aviso de que ninguém de agora foi corrigido não aparece
-        {evolucao.isPending && <LoadingState rotulo="Carregando o desempenho da turma…" />}
+        {<LoadingState rotulo="Carregando o desempenho da turma…" />}
```

```mutacao
arquivo: apps/web/src/areas/professor/turmas/TurmaHoje.tsx
teste: apps/web/src/areas/professor/turmas/TurmaHoje.test.tsx › carregando: cada bloco diz que está lendo
-        {evolucao.isPending && <LoadingState rotulo="Carregando o desempenho da turma…" />}
+        {evolucao.isPending && null}
```

```mutacao
arquivo: apps/web/src/areas/professor/turmas/TurmaHoje.tsx
teste: apps/web/src/areas/professor/turmas/TurmaHoje.test.tsx › carregando: cada bloco diz que está lendo
falha: queryByRole('alert')
-        {evolucao.isError && dados === undefined && !caiuTudo && (
+        {dados === undefined && !caiuTudo && (
```

```mutacao
arquivo: apps/web/src/areas/professor/turmas/TurmaHoje.tsx
teste: apps/web/src/areas/professor/turmas/TurmaHoje.test.tsx › a releitura da evolução que falha com ela na tela, e os sinais em erro
falha: within(acerto()).queryByRole('alert')
-        {evolucao.isError && dados === undefined && !caiuTudo && (
+        {evolucao.isError && !caiuTudo && (
```

```mutacao
arquivo: apps/web/src/areas/professor/turmas/TurmaHoje.tsx
teste: apps/web/src/areas/professor/turmas/TurmaHoje.test.tsx › erro das duas leituras: um erro só
falha: findByRole('alert')
-        {evolucao.isError && dados === undefined && !caiuTudo && (
+        {evolucao.isError && dados === undefined && (
```

```mutacao
arquivo: apps/web/src/areas/professor/turmas/TurmaHoje.tsx
teste: apps/web/src/areas/professor/turmas/TurmaHoje.test.tsx › erro de uma leitura só
-        {evolucao.isError && dados === undefined && !caiuTudo && (
-          <ErrorState erro={evolucao.error} tentando={evolucao.isFetching} aoTentarDeNovo={() => void evolucao.refetch({ cancelRefetch: false })} />
-        )}
+        {evolucao.isError && dados === undefined && !caiuTudo && null}
```

```mutacao
arquivo: apps/web/src/areas/professor/turmas/TurmaHoje.tsx
teste: apps/web/src/areas/professor/turmas/TurmaHoje.test.tsx › com lote aprovado: uma barra por habilidade
falha: not.toMatch(/Nenhuma atividade com|Aparecem até
-        {dados?.lotesAprovados === 0 && (
+        {dados !== undefined && (
```

```mutacao
arquivo: apps/web/src/areas/professor/turmas/TurmaHoje.tsx
teste: apps/web/src/areas/professor/turmas/TurmaHoje.test.tsx › só de correção aprovada: com
-        {dados?.lotesAprovados === 0 && (
-          <EmptyState
-            variante="tracejado"
-            icone={ChartNoAxesColumn}
-            titulo="Ainda não há correção aprovada nesta turma"
-            descricao="O acerto por habilidade aparece aqui depois que você aprovar a correção de uma atividade aplicada à turma. Correção que ainda espera você não entra na conta."
-          />
-        )}
+        {dados?.lotesAprovados === 0 && null}
```

```mutacao
arquivo: apps/web/src/areas/professor/turmas/TurmaHoje.tsx
teste: apps/web/src/areas/professor/turmas/TurmaHoje.test.tsx › com habilidade na resposta, o aviso de que ninguém de agora foi corrigido não aparece
falha: not.toContain('Nenhum aluno que está na turma agora')
-        {dados?.porHabilidade.length === 0 && dados.lotesAprovados > 0 && (
+        {dados !== undefined && dados.lotesAprovados > 0 && (
```

```mutacao
arquivo: apps/web/src/areas/professor/turmas/TurmaHoje.tsx
teste: apps/web/src/areas/professor/turmas/TurmaHoje.test.tsx › só de correção aprovada: com
falha: not.toContain('Nenhum aluno que está na turma agora')
-        {dados?.porHabilidade.length === 0 && dados.lotesAprovados > 0 && (
+        {dados?.porHabilidade.length === 0 && (
```

```mutacao
arquivo: apps/web/src/areas/professor/turmas/TurmaHoje.tsx
teste: apps/web/src/areas/professor/turmas/TurmaHoje.test.tsx › com lote aprovado só de quem já saiu da turma
-        {dados?.porHabilidade.length === 0 && dados.lotesAprovados > 0 && (
-          <EmptyState
-            variante="tracejado"
-            icone={ChartNoAxesColumn}
-            titulo="Nenhum aluno que está na turma agora tem correção aprovada"
-            descricao="O acerto soma só quem está na turma hoje. Ele aparece quando você aprovar uma correção com algum desses alunos."
-          />
-        )}
+        {dados?.porHabilidade.length === 0 && dados.lotesAprovados > 0 && null}
```

```mutacao
arquivo: apps/web/src/areas/professor/turmas/TurmaHoje.tsx
teste: apps/web/src/areas/professor/turmas/TurmaHoje.test.tsx › carregando: cada bloco diz que está lendo
-        {dados !== undefined && dados.porHabilidade.length > 0 && (
+        {dados.porHabilidade.length > 0 && (
```

```mutacao
arquivo: apps/web/src/areas/professor/turmas/TurmaHoje.tsx
teste: apps/web/src/areas/professor/turmas/TurmaHoje.test.tsx › só de correção aprovada: com
falha: toEqual([])
-        {dados !== undefined && dados.porHabilidade.length > 0 && (
+        {dados !== undefined && (
```

```mutacao
arquivo: apps/web/src/areas/professor/turmas/TurmaHoje.tsx
teste: apps/web/src/areas/professor/turmas/TurmaHoje.test.tsx › com lote aprovado: uma barra por habilidade
-        {dados !== undefined && dados.porHabilidade.length > 0 && (
-          <div className="flex min-w-0 flex-col gap-4 rounded-cartao border border-linha bg-superficie p-4">
-            {dados.porHabilidade.map((item) => (
-              <HabilidadeDaTurma key={item.habilidade?.codigo ?? 'sem-habilidade'} item={item} />
-            ))}
-          </div>
-        )}
+        {dados !== undefined && dados.porHabilidade.length > 0 && null}
```

```mutacao
arquivo: apps/web/src/areas/professor/turmas/TurmaHoje.tsx
teste: apps/web/src/areas/professor/turmas/TurmaHoje.test.tsx › a questão sem habilidade
-              <HabilidadeDaTurma key={item.habilidade?.codigo ?? 'sem-habilidade'} item={item} />
+              <HabilidadeDaTurma key={(item.habilidade as { codigo: string }).codigo} item={item} />
```

```mutacao
arquivo: apps/web/src/areas/professor/turmas/TurmaHoje.tsx
teste: apps/web/src/areas/professor/turmas/TurmaHoje.test.tsx › com lote aprovado: uma barra por habilidade
falha: not.toMatch(/Nenhuma atividade com|Aparecem até
-        {dados?.truncada === true && <p className="min-w-0 text-sm break-words text-sutil">{TEXTO_DO_CORTE_DA_EVOLUCAO}</p>}
+        {<p className="min-w-0 text-sm break-words text-sutil">{TEXTO_DO_CORTE_DA_EVOLUCAO}</p>}
```

```mutacao
arquivo: apps/web/src/areas/professor/turmas/TurmaHoje.tsx
teste: apps/web/src/areas/professor/turmas/TurmaHoje.test.tsx › a resposta cortada pelo teto diz o que ficou de fora
-        {dados?.truncada === true && <p className="min-w-0 text-sm break-words text-sutil">{TEXTO_DO_CORTE_DA_EVOLUCAO}</p>}
+        {dados?.truncada === true && null}
```

```mutacao
arquivo: apps/web/src/areas/professor/turmas/TurmaHoje.tsx
teste: apps/web/src/areas/professor/turmas/TurmaHoje.test.tsx › com lote aprovado: uma barra por habilidade
-  if (contagem === 0) return 'Nenhum aluno abaixo da metade nesta habilidade'
+  if (false) return 'Nenhum aluno abaixo da metade nesta habilidade'
```

```mutacao
arquivo: apps/web/src/areas/professor/turmas/TurmaHoje.tsx
teste: apps/web/src/areas/professor/turmas/TurmaHoje.test.tsx › a contagem abaixo da metade menos_de_3 é dita
-  const quantos = contagem === 'menos_de_3' ? `Menos de ${String(PISO_DA_TELA_PROJETADA)}` : String(contagem)
+  const quantos = String(contagem)
```

```mutacao
arquivo: apps/web/src/areas/professor/turmas/TurmaHoje.tsx
teste: apps/web/src/areas/professor/turmas/TurmaHoje.test.tsx › a contagem abaixo da metade 3 é dita
-  const quantos = contagem === 'menos_de_3' ? `Menos de ${String(PISO_DA_TELA_PROJETADA)}` : String(contagem)
+  const quantos = `Menos de ${String(PISO_DA_TELA_PROJETADA)}`
```

```mutacao
arquivo: apps/web/src/areas/professor/turmas/TurmaHoje.tsx
teste: apps/web/src/areas/professor/turmas/TurmaHoje.test.tsx › a questão sem habilidade
-  if (habilidade === null) return EXPLICACAO_SEM_HABILIDADE
+  if (false) return EXPLICACAO_SEM_HABILIDADE
```

```mutacao
arquivo: apps/web/src/areas/professor/turmas/TurmaHoje.tsx
teste: apps/web/src/areas/professor/turmas/TurmaHoje.test.tsx › a habilidade que chega sem a contagem abaixo da metade não ganha a linha dela
falha: not.toMatch(/alunos? abaixo da metade nesta|undefined/)
-  return alunosAbaixoDaMetade === undefined ? undefined : textoAbaixoDaMetade(alunosAbaixoDaMetade)
+  return textoAbaixoDaMetade(alunosAbaixoDaMetade as ContagemProjetada)
```

```mutacao
arquivo: apps/web/src/areas/professor/turmas/TurmaHoje.tsx
teste: apps/web/src/areas/professor/turmas/TurmaHoje.test.tsx › sem os acertos
-  if (acertos === undefined || total === undefined) return `${textoDaAtividade(titulo, data)}: ${TEXTO_DO_PONTO_PEQUENO}`
+  if (total === undefined) return `${textoDaAtividade(titulo, data)}: ${TEXTO_DO_PONTO_PEQUENO}`
```

```mutacao
arquivo: apps/web/src/areas/professor/turmas/TurmaHoje.tsx
teste: apps/web/src/areas/professor/turmas/TurmaHoje.test.tsx › sem o total
-  if (acertos === undefined || total === undefined) return `${textoDaAtividade(titulo, data)}: ${TEXTO_DO_PONTO_PEQUENO}`
+  if (acertos === undefined) return `${textoDaAtividade(titulo, data)}: ${TEXTO_DO_PONTO_PEQUENO}`
```

```mutacao
arquivo: apps/web/src/areas/professor/turmas/TurmaHoje.tsx
teste: apps/web/src/areas/professor/turmas/TurmaHoje.test.tsx › com lote aprovado: uma barra por habilidade
-  const rotulo = habilidade === null ? ROTULO_SEM_HABILIDADE : `${habilidade.codigo} · ${habilidade.descricao}`
+  const rotulo = ROTULO_SEM_HABILIDADE
```

```mutacao
arquivo: apps/web/src/areas/professor/turmas/TurmaHoje.tsx
teste: apps/web/src/areas/professor/turmas/TurmaHoje.test.tsx › a questão sem habilidade
-  const nomeCurto = habilidade === null ? ROTULO_SEM_HABILIDADE : habilidade.codigo
+  const nomeCurto = String(habilidade?.codigo)
```

```mutacao
arquivo: apps/web/src/areas/professor/turmas/TurmaHoje.tsx
teste: apps/web/src/areas/professor/turmas/TurmaHoje.test.tsx › sem os acertos
-      {acertos === undefined || total === undefined ? (
+      {total === undefined ? (
```

```mutacao
arquivo: apps/web/src/areas/professor/turmas/TurmaHoje.tsx
teste: apps/web/src/areas/professor/turmas/TurmaHoje.test.tsx › sem o total
-      {acertos === undefined || total === undefined ? (
+      {acertos === undefined ? (
```

```mutacao
arquivo: apps/web/src/areas/professor/turmas/TurmaHoje.tsx
teste: apps/web/src/areas/professor/turmas/TurmaHoje.test.tsx › a habilidade sem atividade que entre na soma não desenha barra
-          {detalhe !== undefined && <p className="min-w-0 break-words text-sutil">{detalhe}</p>}
+          {detalhe !== undefined && null}
```

```mutacao
arquivo: apps/web/src/areas/professor/turmas/TurmaHoje.tsx
teste: apps/web/src/areas/professor/turmas/TurmaHoje.test.tsx › com lote aprovado: uma barra por habilidade
-        <ProgressBar rotulo={rotulo} valor={acertos} maximo={total} texto={`${String(acertos)} de ${String(total)}`} {...(detalhe === undefined ? {} : { detalhe })} />
+        <ProgressBar rotulo={rotulo} valor={acertos} maximo={total} texto={`${String(acertos)} de ${String(total)}`} />
```

```mutacao
arquivo: apps/web/src/areas/professor/turmas/TurmaHoje.tsx
teste: apps/web/src/areas/professor/turmas/TurmaHoje.test.tsx › vem recolhido; aberto, mostra os pontos na ordem de data
falha: expect(recolhido.open).toBe(false)
-      <details className="group min-w-0">
+      <details open className="group min-w-0">
```

```mutacao
arquivo: apps/web/src/areas/professor/turmas/TurmaHoje.tsx
teste: apps/web/src/areas/professor/turmas/TurmaHoje.test.tsx › vem recolhido; aberto, mostra os pontos na ordem de data
-          {item.atividades.map((ponto) => (
+          {[...item.atividades].reverse().map((ponto) => (
```

```mutacao
arquivo: apps/web/src/areas/professor/turmas/TurmaHoje.tsx
teste: apps/web/src/areas/professor/turmas/TurmaHoje.test.tsx › com lote aprovado: uma barra por habilidade
-const APOIO_DO_ACERTO = `Só das correções que você já aprovou, nas suas disciplinas. Abaixo da metade: menos da metade das questões da habilidade, em ao menos ${String(MINIMO_DE_ATIVIDADES_NA_HABILIDADE)} atividades e ${String(MINIMO_DE_QUESTOES_NA_HABILIDADE)} questões dela. Atividade com menos de ${String(PISO_DA_TELA_PROJETADA)} alunos corrigidos não entra na soma.`
+const APOIO_DO_ACERTO = `Só das correções que você já aprovou, na sua disciplina. Abaixo da metade: menos da metade das questões da habilidade, em ao menos ${String(MINIMO_DE_ATIVIDADES_NA_HABILIDADE)} atividades e ${String(MINIMO_DE_QUESTOES_NA_HABILIDADE)} questões dela. Atividade com menos de ${String(PISO_DA_TELA_PROJETADA)} alunos corrigidos não entra na soma.`
```

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| frontend-reviewer 1ª | 1. Texto do apoio sem o verbo | `TODO.md`, para quem revisar os textos de Hoje (dono: Joaquim). A frase sugerida traz "quem acertou menos da metade", texto que a subtarefa 11.5 tira desta tela e de `docs/` ("em `docs/` não sobra nenhuma") |
| frontend-reviewer 1ª (4) e conformidade-reviewer 1ª | "Nenhum aluno abaixo da metade nesta habilidade" logo abaixo de "Nenhuma atividade com 3 ou mais alunos corrigidos" pode soar como boa notícia | `TODO.md`, junto do item "Aba Hoje: 'Nenhum aluno abaixo da metade nesta habilidade' repete em toda habilidade" (dono: Joaquim). Muda o que a tela mostra, e o `cenarios.md` §4 fixa a contagem. O `conformidade-reviewer`: "Fica para a validação e a retro" |
| conformidade-reviewer 1ª | A frase repetida em toda habilidade | Já está no `TODO.md`; o revisor: "Sem ação desta auditoria" |
| frontend-reviewer 1ª | 5. Lista recolhida já montada no DOM | `TODO.md`, para quem tocar `TurmaHoje.tsx` se pesar no computador fraco (dono: Implementador). Muda quando a lista é montada; o revisor: "No volume realista não pesa" |
| frontend-reviewer 1ª | 6. A 360 px, "FERRAMEN..." e "Colég..." (casca) | Já está no `TODO.md` (item da 10.0 de atencao-na-turma, "a 360 px a barra de baixo mostra 'FERRAMEN...' e o topo corta o nome da escola"); sem linha nova |
| infra-guardian 1ª | Incluir `/evolucao` no cenário de carga do professor | Já está no `TODO.md` (item da 7.0, "Incluir `/evolucao` no cenário de carga junto com `/atencao` e a ficha"); sem linha nova |
| infra-guardian 1ª | `EXPLAIN` das consultas de `/evolucao` em staging, com o volume sintético de dez escolas, antes do piloto | `TODO.md`, junto do mesmo item da 7.0 (dono: Arquiteto) |
| privacy-guardian 1ª | 1. `/v1/sinais` traz `aluno.nome` para a memória da aba com o painel fechado | Já está no `TODO.md`, item "(X3, validação e 10.0) Hoje: o nome do aluno chega ao navegador antes do 'Ver quem'", parte (a) (dono: Joaquim). A 8.0, que o revisor cita, já está concluída |
| privacy-guardian 1ª | 2. Barra de baixo no meio da foto do celular | Recusada: é a barra fixa da casca na foto de página inteira (`frontend-reviewer`, 1ª) |
| revisor-geral 1ª | 2. O rótulo continua "Carregando o desempenho da turma…" | Recusada: o `cenarios.md` §4, linha "Hoje, evolução carregando", fixa esse texto; o revisor: "não é defeito" |
| revisor-geral 1ª | 3. A frase nova do roteiro depende também do piso dos sinais da 8.0 | Sem ação: a 8.0 está concluída; a observação vale "se a 8.0 for revista" |
| test-engineer 1ª | 3. `tentando={evolucao.isFetching}` do `ErrorState` da seção pode ser código morto | `TODO.md`, para a retro da F6e (dono: Orquestrador) |
| frontend-reviewer 2ª, conformidade-reviewer 2ª e test-engineer 2ª | `TurmaHoje.tsx:264`, no bloco do Tutor, ainda diz "Você vê aqui os sinais e o uso da turma na sua disciplina", na mesma aba em que o apoio do acerto diz "nas suas disciplinas"; o `frontend-reviewer`: "Não conferi se os sinais e o uso somam mais de uma disciplina" | `TODO.md`, seção "Da atencao-na-turma, tarefa 11.0, fora dela", para quem revisar os textos de Hoje, conferindo o RF5 (dono: Joaquim) |
| revisor-geral 2ª | `TurmaHoje.tsx:359`: o comentário antes do `<div>` "descreve uma escolha de desenho que a classe já mostra. Pode sair" | `TODO.md`, mesma seção, para a próxima tarefa que mudar `TurmaHoje.tsx` (dono: Implementador) |
| revisor-geral 2ª | `e2e/professor-turma-aberta.spec.ts:142-143`: o comentário "tem uma linha bem longa e quebra no meio da frase" | `TODO.md`, mesma seção, para a próxima tarefa que mudar o spec (dono: Implementador) |
| frontend-reviewer 2ª e conformidade-reviewer 2ª | "Nenhum aluno abaixo da metade nesta habilidade" logo abaixo de "Nenhuma atividade com 3 ou mais alunos corrigidos" | Já está no `TODO.md` (item da aba Hoje); sem linha nova. O `conformidade-reviewer`: "Fica para a validação e a retro" |
| infra-guardian 2ª | `/evolucao` no cenário de carga e `EXPLAIN` em staging, antes do piloto | Já está no `TODO.md` (item da 7.0, dono: Arquiteto); sem linha nova |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-12-05 08:14:30 | 2026-12-05 08:14:55 | `tenancy-guardian` | 1 | APROVADO | a508447ddfdf0610d |
| 2026-12-05 08:14:44 | 2026-12-05 08:15:16 | `infra-guardian` | 1 | APROVADO | a0714b6406d977bb8 |
| 2026-12-05 08:14:23 | 2026-12-05 08:15:21 | `privacy-guardian` | 1 | APROVADO | aaba240756d7c519e |
| 2026-12-05 08:14:37 | 2026-12-05 08:15:23 | `conformidade-reviewer` | 1 | APROVADO | a769a9e5c3f29717a |
| 2026-12-05 08:14:16 | 2026-12-05 08:15:43 | `frontend-reviewer` | 1 | APROVADO | ac91dee4c3ad16533 |
| 2026-12-05 08:14:57 | 2026-12-05 08:16:01 | `revisor-geral` | 1 | APROVADO | a7bd36d0bb7a1ab00 |
| 2026-12-05 08:14:50 | 2026-12-05 08:16:19 | `test-engineer` | 1 | APROVADO | a3dd6dffe79c2ca4d |
| 2026-12-05 08:41:42 | 2026-12-05 08:41:57 | `tenancy-guardian` | 2 | APROVADO | a95b2d1caefeef692 |
| 2026-12-05 08:41:33 | 2026-12-05 08:42:01 | `privacy-guardian` | 2 | APROVADO | a5454230808e52c3c |
| 2026-12-05 08:41:24 | 2026-12-05 08:42:15 | `frontend-reviewer` | 2 | APROVADO | a6689b4725605e3a0 |
| 2026-12-05 08:41:59 | 2026-12-05 08:42:15 | `infra-guardian` | 2 | APROVADO | a12ab11f97d35e116 |
| 2026-12-05 08:41:50 | 2026-12-05 08:42:20 | `conformidade-reviewer` | 2 | APROVADO | a06890490ba3ffd4d |
| 2026-12-05 08:42:08 | 2026-12-05 08:42:46 | `test-engineer` | 2 | APROVADO | a0a091b453f9b921c |
| 2026-12-05 08:42:17 | 2026-12-05 08:42:56 | `revisor-geral` | 2 | APROVADO | a407792d0b438a8a0 |
