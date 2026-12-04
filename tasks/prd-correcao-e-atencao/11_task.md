# Tarefa 11.0 — Na tela, o professor vê as contestações abertas e as aceita ou recusa

**Funcionalidade:** correcao-e-atencao · **Depende de:** 8.0, 10.0, 12.0
**Subagentes obrigatórios:** `frontend-reviewer`, `privacy-guardian`, `conformidade-reviewer`, `tenancy-guardian`, `infra-guardian`
**Porte:** pequeno

## Objetivo

Em `Aprovar`, cada questão mostra as contestações abertas, com "Aceitar" (abre o diálogo da 10.0 com a alternativa do aluno)
e "Recusar" (com o aluno, a questão e a justificativa); a lista da turma diz "N contestações abertas". O e2e prova o fluxo
do aluno ao professor e de volta.

## Contexto necessário

- `techspec.md` §8 ("Por questão, as abertas…", "Atividades da turma")
- `cenarios.md` §4 ("Estados", o vazio das contestações; a tabela de erros: `CONTESTACAO_JA_DECIDIDA`; "Textos": "Recusar",
  "Atividades da turma"), §4b (a segunda linha)
- `prd.md` RF4, §8 (a justificativa é sobre a questão)
- 10.0: `CorrigirGabarito.tsx`; 8.0: `GET …/contestacoes`, `recusar`, as abertas no `GET …/correcao`
- 12.0: o "Contestar" do aluno, que o e2e usa
- `cenarios.md` §4b, "Cabe na janela, em `Aprovar`" (triagem da 10.0, 02/12): a página de `Aprovar` já rolava a 1366 × 768;
  aqui se mede o diálogo de recusar, e o `paginaNaoRola` vale só para a tela do aluno

## Subtarefas

- [x] 11.1 — Por questão, as abertas (nome, alternativa marcada), com "Aceitar" e "Recusar"
- [x] 11.2 — O diálogo de recusa: aluno e questão no alto; justificativa de 8 a 500 com "Escreva sobre a questão, não sobre
  o aluno. O aluno lê o que você escrever."; a prévia "O aluno vai ler:"
- [x] 11.3 — "N contestações abertas" em Atividades da turma; o vazio que diz o que aparece ali
- [x] 11.4 — e2e `aluno-contestacao`; testes de componente

## Arquivos previstos

| Arquivo | Novo ou alterado |
|---|---|
| `apps/web/src/areas/professor/atividades/Aprovar.tsx`, `apps/web/src/areas/professor/atividades/Aprovar.test.tsx` | alterado |
| `apps/web/src/areas/professor/atividades/ContestacoesDaQuestao.tsx`, `apps/web/src/areas/professor/atividades/ContestacoesDaQuestao.test.tsx` | novo |
| `apps/web/src/areas/professor/atividades/api/contestacoes.ts` | novo |
| `apps/web/src/areas/professor/atividades/AtividadesDaTurma.tsx`, `apps/web/src/areas/professor/atividades/AtividadesDaTurma.test.tsx` | alterado |
| `e2e/aluno-contestacao.spec.ts` | novo |
| `apps/web/src/areas/professor/atividades/CorrigirGabarito.tsx` (`escolhaInicial`), `apps/web/src/areas/professor/atividades/aprovar.ts` (`situacaoNaLista`) | alterado (não previsto: o "Aceitar" abre o diálogo que já existe, e a linha da lista tem a frase dela) |
| `e2e/support/assistente.ts` (as duas rotas simuladas), `e2e/support/aluno-api.ts` (`contestarPelaApi`), `e2e/support/atividade-db.ts` (`recusarContestacao`) | alterado (não previsto: o apoio do e2e) |
| `docs/interface.md` (1.4), `tasks/prd-correcao-e-atencao/cenarios.md` (§4, §4b) | alterado |

## Testes que provam a regra

| Cenário | Tipo | O que prova | O que distingue | Caso |
|---|---|---|---|---|
| as abertas da questão | unidade (componente) | nome e a alternativa que o aluno acha certa; nenhuma aceita nem recusada | uma de cada estado na mesma questão | `ContestacoesDaQuestao.test.tsx` › cada questão com aberta traz o nome e a alternativa que o aluno acha certa…; duas da mesma questão ficam juntas… |
| "Aceitar" | unidade (componente) | abre o diálogo da 10.0 com a alternativa do aluno; confirmada a correção, a aceita sai da lista | duas abertas de alternativas diferentes; a que fica | `Aprovar.test.tsx` › "Aceitar" a de %s abre o diálogo da questão dela…; aceitar e confirmar relê a lista…; o diálogo aberto pelo resumo… vem sem alternativa; `ContestacoesDaQuestao.test.tsx` › duas da mesma questão… |
| o que fica na memória | unidade | a lista, que tem nome de aluno, sai do cache sem observador | o mesmo cache antes e depois | `ContestacoesDaQuestao.test.tsx` › fora da tela a lista não fica guardada… |
| a recusa | unidade (componente) | aluno e questão no alto; a prévia é o texto digitado | — | `ContestacoesDaQuestao.test.tsx` › traz no alto o aluno, a questão e a alternativa…; recusada: a lista é relida antes de o diálogo sair… |
| justificativa fora do limite | unidade (componente) | 7 e 501 não enviam; 8 e 500 enviam | — | `ContestacoesDaQuestao.test.tsx` › com 7 caracteres (os espaços das pontas não contam)…; com %i caracteres colados… |
| `CONTESTACAO_JA_DECIDIDA` | unidade (componente) | a frase e a lista relida | — | `ContestacoesDaQuestao.test.tsx` › `CONTESTACAO_JA_DECIDIDA`: o diálogo fecha, a frase é dita e a lista é relida |
| a contagem na lista | unidade (componente) | "N contestações abertas" só com N > 0 | — | `AtividadesDaTurma.test.tsx` › com %s contestações abertas, a linha diz %s; na tela, só a linha da atividade com contestação a diz… |
| estados da tela | e2e | carregando, erro, vazio, com dado; o foco volta a quem abriu a recusa | — | `aluno-contestacao` › na tela da professora: as contestações carregando…; o diálogo de recusar cabe na janela… o foco volta a quem o abriu |
| recomeço da tela | e2e | a lista recarregada com o diálogo aberto | — | `aluno-contestacao` › recomeço: a resposta que se perde relê a lista por baixo do diálogo… |
| o fluxo | e2e | o aluno contesta, a professora recusa com justificativa, o aluno lê; a justificativa digitada na tela é a que o servidor guarda | nos perfis `chromebook` e `celular`, com axe | `aluno-contestacao` › os quatro "o fluxo, contra a API real: …" |
| a tela do aluno (da 12.0) | e2e | carregando, erro, com dado; o foco depois de enviar; a 360 px sem rolar de lado | — | `aluno-contestacao` › a tela do aluno: o resultado carregando…; a tela do aluno: depois de enviar o foco fica na resposta… |
| cabe na janela, uma ação cheia, vocabulário | e2e | em `Aprovar`, o diálogo de recusar dentro da janela a 1366 × 768, `larguraExcedenteDoDialogo` e `horizontalOverflow` zero (a página já rolava: `cenarios.md` §4b); na tela do aluno, `paginaNaoRola`; `VOCABULARIO_DE_NOTA` | — | `aluno-contestacao` › o diálogo de recusar cabe na janela…; as duas da tela do aluno |

## Como testar

- `e2e/professor-aprovar.spec.ts › rejeitar a correção exige justificativa…` (o diálogo com justificativa)
- `e2e/aluno-atividade.spec.ts › enviar pede confirmação…` (até o resultado aprovado) e `› a 360 px: sem rolagem lateral…`
- Peças: `paginaNaoRola`, `VOCABULARIO_DE_NOTA`
- `node tools/ci/e2e.ts --manter-ambiente e2e/aluno-contestacao.spec.ts`
- Telas: `professora`, `/aprovar/:atividadeAplicadaId`, a questão com contestação; Atividades da turma

## Autoconferência

As treze perguntas do modelo (`.claude/skills/criar-tasks/task-template.md`), respondidas por escrito no plano antes de codar.

## Fora do escopo desta tarefa

O "Contestar" do aluno (12.0).

## Divergências resolvidas nesta tarefa

| Divergência | Motivo | Onde está na spec (`techspec.md` §, id do `cenarios.md`, documento da seção 11) |
|---|---|---|
| O fluxo do aluno à professora e de volta em quatro casos de e2e contra a API real, um por tela; o que vem antes de cada um é feito pela API | As cargas de tela com o perfil, juntas, não cabem nos 15 s que o portão cobra de um caso novo. Neles a primeira carga vai sem a rede do perfil (`loadUnthrottled`, com a CPU limitada), que volta antes das ações; as mesmas telas carregam na rede do perfil nos casos simulados | `cenarios.md` §4b (a segunda linha: o arquivo e os perfis seguem os mesmos) |
| O 501 da justificativa não tem como sair da tela: o campo corta em 500 (`Textarea`), e o teste prova que o que se envia é 500; o 501 recusado é do contrato (8.0) | É o desenho da peça de texto longo do sistema | `cenarios.md` §4 (limites da recusa) |
| Frases que a spec não escrevia: o título e o apoio da seção, o vazio quando só há contestações respondidas, o rótulo e o efeito do diálogo de recusar, o aviso de recusada e o singular na lista | A tela precisava de uma frase para cada estado | `cenarios.md` §4 "Na tela das contestações (11.0)"; `docs/interface.md` 1.4 |

## Mutações

--faltando: 0 linhas

Sem bloco, com o motivo (cada termo em crase, como o `--faltando` o procura):

- `erro instanceof ApiError`: só estreita o tipo. Todo erro que sai de `authedRequest` já é `ApiError`, inclusive a conexão que cai.

```mutacao
arquivo: apps/web/src/areas/professor/atividades/Aprovar.tsx
teste: apps/web/src/areas/professor/atividades/Aprovar.test.tsx › abre o diálogo da questão dela com a alternativa
-          {...(noDialogo?.escolha === undefined ? {} : { escolhaInicial: noDialogo.escolha })}
+          {...{}}
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/Aprovar.tsx
teste: apps/web/src/areas/professor/atividades/Aprovar.test.tsx › abre o diálogo da questão dela com a alternativa
-            <Contestacoes atividadeAplicadaId={atividadeAplicadaId} aoAceitar={(contestacao) => definirNoDialogo({ questao: contestacao.questao, escolha: contestacao.alternativa })} />
+            <Contestacoes atividadeAplicadaId={atividadeAplicadaId} aoAceitar={(contestacao) => definirNoDialogo({ questao: contestacao.questao, })} />
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/ContestacoesDaQuestao.tsx
teste: apps/web/src/areas/professor/atividades/ContestacoesDaQuestao.test.tsx › outro erro diz a frase do catálogo no diálogo, sem reler a lista
-const isJaDecidida = (erro: unknown) => erro instanceof ApiError && erro.codigo === ErrorCode.CONTESTACAO_JA_DECIDIDA
+const isJaDecidida = (erro: unknown) => erro instanceof ApiError
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/ContestacoesDaQuestao.tsx
teste: apps/web/src/areas/professor/atividades/ContestacoesDaQuestao.test.tsx › o navegador pula o desenho das linhas fora da vista
-          <li key={contestacao.id} className={`flex min-w-0 flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between ${longa ? '[contain-intrinsic-size:auto_4.5rem] [content-visibility:auto]' : ''}`}>
+          <li key={contestacao.id} className={`flex min-w-0 flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between `}>
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/ContestacoesDaQuestao.tsx
teste: apps/web/src/areas/professor/atividades/ContestacoesDaQuestao.test.tsx › a lista é relida antes de o diálogo sair
-    onSuccess: () => recarregarDepoisDoLote(cliente),
+    onSuccess: () => void recarregarDepoisDoLote(cliente),
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/ContestacoesDaQuestao.tsx
teste: apps/web/src/areas/professor/atividades/ContestacoesDaQuestao.test.tsx › o diálogo fecha, a frase é dita e a lista é relida
-    onError: (erro) => (isJaDecidida(erro) || isSalvamentoIncerto(erro) ? recarregarDepoisDoLote(cliente) : undefined),
+    onError: (erro) => (isSalvamentoIncerto(erro) ? recarregarDepoisDoLote(cliente) : undefined),
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/ContestacoesDaQuestao.tsx
teste: apps/web/src/areas/professor/atividades/ContestacoesDaQuestao.test.tsx › não se sabe se salvou
-    onError: (erro) => (isJaDecidida(erro) || isSalvamentoIncerto(erro) ? recarregarDepoisDoLote(cliente) : undefined),
+    onError: (erro) => (isJaDecidida(erro) ? recarregarDepoisDoLote(cliente) : undefined),
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/ContestacoesDaQuestao.tsx
teste: apps/web/src/areas/professor/atividades/ContestacoesDaQuestao.test.tsx › dois cliques no mesmo instante mandam uma recusa só
-    if (enviando.current) return
+    if (false) return
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/ContestacoesDaQuestao.tsx
teste: apps/web/src/areas/professor/atividades/ContestacoesDaQuestao.test.tsx › o diálogo fecha, a frase é dita e a lista é relida
-      onError: (erro) => (isJaDecidida(erro) ? aoResolver(errorMessage(erro)) : undefined),
+      onError: (erro) => undefined,
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/ContestacoesDaQuestao.tsx
teste: apps/web/src/areas/professor/atividades/ContestacoesDaQuestao.test.tsx › outro erro diz a frase do catálogo no diálogo, sem reler a lista
-  if (erro === null) return undefined
+  if (false) return undefined
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/ContestacoesDaQuestao.tsx
teste: apps/web/src/areas/professor/atividades/ContestacoesDaQuestao.test.tsx › não se sabe se salvou
-  return isSalvamentoIncerto(erro) ? AVISO_DE_SALVAMENTO_INCERTO : errorMessage(erro)
+  return errorMessage(erro)
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/ContestacoesDaQuestao.tsx
teste: apps/web/src/areas/professor/atividades/ContestacoesDaQuestao.test.tsx › os espaços das pontas não contam
-    if (problema === undefined) send(escrito)
+    send(escrito)
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/ContestacoesDaQuestao.tsx
teste: apps/web/src/areas/professor/atividades/ContestacoesDaQuestao.test.tsx › outro erro diz a frase do catálogo no diálogo, sem reler a lista
-      {...(falha === undefined ? {} : { falha })}
+      {...{}}
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/ContestacoesDaQuestao.tsx
teste: apps/web/src/areas/professor/atividades/ContestacoesDaQuestao.test.tsx › os espaços das pontas não contam
-        erro={tentou ? problema : undefined}
+        erro={problema}
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/ContestacoesDaQuestao.tsx
teste: apps/web/src/areas/professor/atividades/ContestacoesDaQuestao.test.tsx › traz no alto o aluno, a questão e a alternativa
-  if (texto === '') return null
+  if (false) return null
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/ContestacoesDaQuestao.tsx
teste: apps/web/src/areas/professor/atividades/ContestacoesDaQuestao.test.tsx › duas da mesma questão ficam juntas
-  for (const contestacao of abertas) grupos.set(contestacao.questao, [...(grupos.get(contestacao.questao) ?? []), contestacao])
+  for (const contestacao of abertas) grupos.set(contestacao.questao, [contestacao])
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/ContestacoesDaQuestao.tsx
teste: apps/web/src/areas/professor/atividades/ContestacoesDaQuestao.test.tsx › a aceita e a recusada não vêm
-  const abertas = contestacoes.filter((contestacao) => contestacao.estado === 'aberta')
+  const abertas = contestacoes
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/ContestacoesDaQuestao.tsx
teste: apps/web/src/areas/professor/atividades/ContestacoesDaQuestao.test.tsx › o vazio diz o que aparece ali
-  if (abertas.length === 0) return <EmptyState titulo={contestacoes.length === 0 ? 'Nenhuma contestação nesta atividade.' : 'Nenhuma contestação aberta nesta atividade.'} descricao={QUANDO_APARECE} />
+  if (false) return <EmptyState titulo={contestacoes.length === 0 ? 'Nenhuma contestação nesta atividade.' : 'Nenhuma contestação aberta nesta atividade.'} descricao={QUANDO_APARECE} />
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/ContestacoesDaQuestao.tsx
teste: apps/web/src/areas/professor/atividades/ContestacoesDaQuestao.test.tsx › só com contestações já respondidas
-  if (abertas.length === 0) return <EmptyState titulo={contestacoes.length === 0 ? 'Nenhuma contestação nesta atividade.' : 'Nenhuma contestação aberta nesta atividade.'} descricao={QUANDO_APARECE} />
+  if (abertas.length === 0) return <EmptyState titulo={'Nenhuma contestação nesta atividade.'} descricao={QUANDO_APARECE} />
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/ContestacoesDaQuestao.tsx
teste: apps/web/src/areas/professor/atividades/ContestacoesDaQuestao.test.tsx › abrir outra recusa apaga o aviso
-    definirAviso('')
+    void 0
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/ContestacoesDaQuestao.tsx
teste: apps/web/src/areas/professor/atividades/ContestacoesDaQuestao.test.tsx › carregando; depois, com dado
-      {leitura.data !== undefined ? (
+      {false ? (
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/ContestacoesDaQuestao.tsx
teste: apps/web/src/areas/professor/atividades/ContestacoesDaQuestao.test.tsx › que lê de novo e mostra a lista
-      ) : leitura.isError ? (
+      ) : false ? (
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/ContestacoesDaQuestao.tsx
teste: apps/web/src/areas/professor/atividades/ContestacoesDaQuestao.test.tsx › traz no alto o aluno, a questão e a alternativa
-      {recusando !== undefined && <RecusarContestacao key={recusando.id} contestacao={recusando} aoFechar={() => definirRecusando(undefined)} aoResolver={resolver} focoDeReserva={() => secao.current?.focus()} />}
+      {true && <RecusarContestacao key={recusando.id} contestacao={recusando} aoFechar={() => definirRecusando(undefined)} aoResolver={resolver} focoDeReserva={() => secao.current?.focus()} />}
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/ContestacoesDaQuestao.tsx
teste: apps/web/src/areas/professor/atividades/ContestacoesDaQuestao.test.tsx › traz no alto o aluno, a questão e a alternativa
-      {recusando !== undefined && <RecusarContestacao key={recusando.id} contestacao={recusando} aoFechar={() => definirRecusando(undefined)} aoResolver={resolver} focoDeReserva={() => secao.current?.focus()} />}
+      {recusando !== undefined && null}
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/aprovar.ts
teste: apps/web/src/areas/professor/atividades/AtividadesDaTurma.test.tsx › contestações abertas, a linha diz
-  const abertas = aplicada.contestacoesAbertas ?? 0
+  const abertas = aplicada.contestacoesAbertas as number
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/aprovar.ts
teste: apps/web/src/areas/professor/atividades/AtividadesDaTurma.test.tsx › contestações abertas, a linha diz
-  if (abertas === 0) return situacao
+  if (false) return situacao
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/aprovar.ts
teste: apps/web/src/areas/professor/atividades/AtividadesDaTurma.test.tsx › contestações abertas, a linha diz
-  return `${situacao} · ${abertas === 1 ? '1 contestação aberta' : `${String(abertas)} contestações abertas`}`
+  return `${situacao} · ${false ? '1 contestação aberta' : `${String(abertas)} contestações abertas`}`
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/AtividadesDaTurma.tsx
teste: apps/web/src/areas/professor/atividades/AtividadesDaTurma.test.tsx › só a linha da atividade com contestação a diz
-                  abaixo={situacaoNaLista(aplicada)}
+                  abaixo={situacaoDaAplicacao(aplicada)}
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/CorrigirGabarito.tsx
teste: apps/web/src/areas/professor/atividades/Aprovar.test.tsx › abre o diálogo da questão dela com a alternativa
-  const [escolha, definirEscolha] = useState<number | undefined>(escolhaInicial)
+  const [escolha, definirEscolha] = useState<number | undefined>(undefined)
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/api/contestacoes.ts
teste: apps/web/src/areas/professor/atividades/ContestacoesDaQuestao.test.tsx › sem observador, o cache não guarda nome nenhum
-    gcTime: 0,
+    gcTime: 60_000,
```

```mutacao
arquivo: apps/web/src/areas/professor/atividades/api/contestacoes.ts
teste: apps/web/src/areas/professor/atividades/Aprovar.test.tsx › aceitar e confirmar relê a lista
-    queryKey: [...CORRECAO_QUERY_KEY, 'contestacoes', atividadeAplicadaId],
+    queryKey: ['contestacoes', atividadeAplicadaId],
```

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| infra-guardian 1ª | `staleTime` curto no `GET …/contestacoes` | `TODO.md`: o revisor condiciona à medida da rajada da manhã mostrar esse GET entre os mais chamados |
| conformidade-reviewer 1ª | O rótulo "Aceitar" pode enganar: corrige o gabarito de todos | `TODO.md`: conferir com a professora no piloto (retro) |
| privacy-guardian 1ª | O aviso "Escreva sobre a questão…" como candidato a lembrete também na tela do aluno ou na AIA | `TODO.md` (retro) |
| privacy-guardian 1ª | O nome do aluno do `aria-label` aparece nos nomes de arquivo de `.processo/vitrine/` | Recusada: não pede mudança no código; `.processo/` não entra no git e a vitrine é sintética |
| revisor-geral 1ª | O nome do arquivo `ContestacoesDaQuestao.tsx` difere da exportação que a tela importa (`Contestacoes`) | Recusada: é o nome dos "Arquivos previstos" do documento, e renomear mexe nos dois arquivos, no import e nos blocos de "Mutações" |
| revisor-geral 1ª | `escolhaInicial` igual ao gabarito vigente abre o diálogo com o botão desligado, sem frase | `TODO.md`: caso raro, pede frase de tela nova |
| revisor-geral 1ª | "Recusando…" espera o lote ser relido; medir no perfil de rede | `TODO.md`: é medida, e o comportamento é o desenhado |
| test-engineer 1ª | Dois alunos com o mesmo nome na mesma questão: "(1 de 2)" no botão e no diálogo | `TODO.md`: muda o nome acessível e o diálogo |
| frontend-reviewer 1ª | Caminho até as contestações a partir do painel da atividade (link ou contagem na aba) | `TODO.md`: controle e texto novos |
| frontend-reviewer 1ª | Depois de "Aceitar", o foco voltar à seção das contestações | `TODO.md`: muda o comportamento do foco do diálogo da 10.0 |
| frontend-reviewer 1ª | Letras do gabarito em maiúscula na tabela "Por questão" | `TODO.md`: muda a tabela que é anterior à tarefa |
| frontend-reviewer 1ª | A semente da vitrine não bate (acerto médio × "Em branco 1") | `TODO.md`: fora desta tarefa; conferir antes da validação |
| frontend-reviewer 2ª | O resultado do aluno diz "corrigido para a alternativa que você marcou", ambíguo ao lado de "Você marcou" (`contestacao.ts:47`); corrigir antes da validação da spec | `TODO.md`: texto da 12.0, já há item sobre o fim dessa frase (pedagogia-reviewer, 12.0); anotar nele que o revisor o pede antes da validação |
| frontend-reviewer 2ª; conformidade-reviewer 2ª | Alinhar o diálogo do gabarito ("1 contestação marcou D e será aceita.", o plural, o caso sem nenhuma, "marcaram outra alternativa" e a frase das outras turmas) ao novo termo | `TODO.md`: textos da 10.0, que mudam o `cenarios.md` §4 |
| frontend-reviewer 2ª | O comentário de `escolhaInicial` em `CorrigirGabarito.tsx:238` ainda diz "a que o aluno marcou" | `TODO.md`: revisor que aprovou, depois da primeira ordem; junto do item acima |
| frontend-reviewer 2ª; revisor-geral 2ª | A subtarefa 11.1 ainda diz "alternativa marcada" | Recusada: é a lista de subtarefas como foi criada; o texto vigente está no `cenarios.md` §4 e na tabela de testes |
| tenancy-guardian 2ª | A chave da consulta não leva a escola ativa; confirmar que a troca de escola limpa o cache do professor | `TODO.md` (retro): padrão anterior à tarefa |
| privacy-guardian 2ª | Estender o teste de cache às outras consultas com nome de aluno | `TODO.md` (retro) |
| test-engineer 2ª | O mock do gabarito em `Aprovar.test.tsx` descobre o POST pela última chamada registrada | Recusada: funciona como está; o `revisor-geral` (2ª) conferiu que a rede falsa registra a chamada antes de responder |
| test-engineer 2ª | A linha "o fluxo" da tabela de testes podia dizer qual dos quatro casos confere o servidor | Recusada: é o caso da recusa, o único que digita a justificativa na tela |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-12-04 05:55:06 | 2026-12-04 05:55:29 | `tenancy-guardian` | 1 | APROVADO | a384680dfbaa247e6 |
| 2026-12-04 05:55:15 | 2026-12-04 05:55:42 | `infra-guardian` | 1 | APROVADO | acc911259ae610a12 |
| 2026-12-04 05:54:58 | 2026-12-04 05:55:44 | `conformidade-reviewer` | 1 | APROVADO | a7b140d984484ab30 |
| 2026-12-04 05:54:49 | 2026-12-04 05:55:52 | `privacy-guardian` | 1 | APROVADO | ac4247ae18895a15b |
| 2026-12-04 05:55:32 | 2026-12-04 05:56:49 | `revisor-geral` | 1 | APROVADO | a0f6853e0613eeae9 |
| 2026-12-04 05:55:23 | 2026-12-04 05:57:14 | `test-engineer` | 1 | APROVADO | a0f3dfc43e9b00c11 |
| 2026-12-04 05:54:40 | 2026-12-04 05:57:46 | `frontend-reviewer` | 1 | AJUSTES NECESSÁRIOS | a5eeb685bcee3b991 |
| 2026-12-04 06:16:11 | 2026-12-04 06:16:26 | `tenancy-guardian` | 2 | APROVADO | a7723a14310be1e2e |
| 2026-12-04 06:15:53 | 2026-12-04 06:16:31 | `privacy-guardian` | 2 | APROVADO | a57b75bc397d4d9ad |
| 2026-12-04 06:16:20 | 2026-12-04 06:16:34 | `infra-guardian` | 2 | APROVADO | a548d7336546aad19 |
| 2026-12-04 06:16:02 | 2026-12-04 06:16:41 | `conformidade-reviewer` | 2 | APROVADO | a127d9954078f335b |
| 2026-12-04 06:15:43 | 2026-12-04 06:17:15 | `frontend-reviewer` | 2 | APROVADO | aa325da3ff2c32f53 |
| 2026-12-04 06:16:29 | 2026-12-04 06:17:18 | `test-engineer` | 2 | APROVADO | a9804e78c421d7f90 |
| 2026-12-04 06:16:39 | 2026-12-04 06:17:30 | `revisor-geral` | 2 | APROVADO | a1f8867e6453ba11f |
