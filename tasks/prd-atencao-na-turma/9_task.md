# Tarefa 9.0 — Alunos › "Precisam de atenção"

**Funcionalidade:** atencao-na-turma · **Depende de:** 3.0, 8.0
**Subagentes obrigatórios:** `frontend-reviewer`, `privacy-guardian`, `conformidade-reviewer`, `tenancy-guardian`, `infra-guardian`
**Porte:** grande

## Objetivo

Na aba Alunos da turma aberta, acima de "Por aluno", a professora vê quem precisa de atenção, em ordem de nome, com cada
motivo escrito e a frase da regra, sem cor de erro, média nem posição.

## Contexto necessário

- `techspec.md` §9 ("Alunos › Precisam de atenção", "Altura"), §4 (motivo), §7c (falha)
- `prd.md` RF1, RF5
- `cenarios.md` §4 (Atenção: carregando, vazio, erro, com dado), §4b
- `.claude/rules/50` (estados, texto, 44 px, D51), `20` (item 5), `70` (item 7)
- `apps/web/src/areas/professor/turmas/AlunosDaTurma.tsx` (a seção "Por aluno", linha ~147) e
  `alunos-da-turma.ts`
- `apps/web/src/areas/professor/atividades/api/atividades.ts:99-107`: a chave sob `DESEMPENHO_QUERY_KEY`, que a aprovação invalida
- `techspec.md` §13 ("Vitrine incoerente") e `tools/vitrine/escola.ts`

## Subtarefas

- [x] 9.1 — `apps/web/src/areas/professor/turmas/api/atencao.ts`: `useAtencaoDaTurma(turmaId)` com o schema da 1.0
- [x] 9.2 — A seção acima de "Por aluno", como a §9: a frase da regra; o nome em texto (o botão é da 10.0); os motivos
  em lista; com `truncada`, a linha do corte
- [x] 9.3 — Estados de `cenarios.md` §4 (Atenção)
- [x] 9.4 — A semente da vitrine: duas atividades aprovadas em EF07MA01, uma encerrada sem envio de um aluno e um
  transferido; nomes inventados (regra 20, item 17)
- [x] 9.5 — `docs/interface.md` 1.7, a parte de Alunos
- [x] 9.6 — Testes

## Arquivos previstos

| Arquivo | Novo ou alterado |
|---|---|
| `apps/web/src/areas/professor/turmas/api/atencao.ts` | novo |
| `apps/web/src/areas/professor/turmas/AlunosDaTurma.tsx` | alterado |
| `apps/web/src/areas/professor/turmas/AlunosDaTurma.test.tsx` | alterado |
| `apps/web/src/areas/professor/turmas/textos-da-atencao.ts` | novo |
| `apps/web/src/areas/professor/turmas/textos-da-atencao.test.ts` | novo |
| `e2e/professor-turma-alunos.spec.ts` | alterado |
| `tools/vitrine/escola.ts` | alterado |
| `docs/interface.md` | alterado |

## Testes que provam a regra

| Cenário | Tipo | O que prova | O que distingue | Caso |
|---|---|---|---|---|
| a frase de cada motivo | unidade | "Abaixo da metade em EF07MA01: 3 de 8, em 2 atividades"; "Não enviou: Prova de frações" | | `textos-da-atencao.test.ts` › "o motivo de habilidade diz o código, os acertos sobre o total e em quantas atividades"; "o motivo de entrega diz o título da atividade"; "a regra diz os dois mínimos da D88, a entrega e de onde vêm os números; o corte diz o teto" |
| carregando | componente | "Carregando quem precisa de atenção…" | | `AlunosDaTurma.test.tsx` › "carregando: diz que carrega, sem o vazio e sem erro antes de a leitura terminar; "Por aluno" não espera por ela" |
| vazio, depois da leitura | componente | "Ninguém precisa de atenção agora" e a frase da regra | só com a leitura terminada e sem erro | idem › "vazio, com a leitura terminada: "Ninguém precisa de atenção agora" com a regra, e o convite, sem lista"; o "sem erro" e o "só terminada" são as asserções de ausência dos casos "carregando" e "erro" |
| erro da atenção | componente | o texto do erro e "Tentar de novo"; "Por aluno" continua com dado | | idem › "erro: o texto da falha e "Tentar de novo", sem o vazio, e "Por aluno" continua com dado; tentar de novo relê, o erro sai e a lista aparece"; a releitura que falha: "a releitura que falha com a lista na tela não tira a lista nem põe o erro no lugar"; o texto no `alert` da peça: `estados.test.tsx` › "com `mensagem`, é ela que o `alert` diz, no lugar da do catálogo, e o "Tentar de novo" continua" |
| com dado | componente | a ordem da API mantida; motivos em lista; nenhuma classe da família `erro` | | `AlunosDaTurma.test.tsx` › "com dado: a regra, os alunos na ordem da API, cada motivo em lista e em texto, sem cor de erro, sem controle e sem linha de corte; fica acima de "Por aluno"" |
| `truncada` | componente | a linha do corte | | idem › "`truncada`: a linha do corte"; sem corte, a linha não sai: o caso "com dado" |
| as rotas lidas | componente | o teste "a web lê… nenhuma outra rota" (`AlunosDaTurma.test.tsx:136`) passa a incluir `/atencao` | | idem › "a web lê a lista de cem em cem, sem `?anoLetivoId` e sem finalidade, os acertos de lote aprovado e quem precisa de atenção: nenhuma outra rota de aluno" |
| a aprovação do lote relê a atenção | componente | a chave fica sob `DESEMPENHO_QUERY_KEY` | invalidar e contar o pedido | idem › "a aprovação do lote relê a atenção: a chave fica sob a do desempenho" |
| e2e contra a API real, semente sintética | e2e | o aluno com o motivo; o transferido fora | `chromebook` e `celular` | `e2e/professor-turma-alunos.spec.ts` › "quem precisa aparece em ordem de nome com cada motivo, o transferido e quem está em dia ficam fora, sem nota nem ranking; a 1366 × 768 a página fica parada" |
| 1366 × 768 sem a página rolar; 360 × 800 sem rolagem de lado | e2e | `soOPainelDaAbaRola`, `scrollWidth` | | idem: o caso acima (1366 × 768, no `chromebook`) e "360 × 800: sem rolagem de lado, com o título de uma atividade comprido e sem espaço no motivo, e a aba não tem violação grave" |
| vocabulário proibido e sem ranking | e2e | `VOCABULARIO_DE_NOTA`, `PALAVRAS_DE_RANKING` | | idem › "quem precisa aparece em ordem de nome com cada motivo…" |
| recomeço: resposta atrasada da turma anterior | e2e | não mostra a atenção da outra turma | `page.route` segurando `/atencao` | idem › "resposta atrasada: a atenção da primeira turma, ainda a caminho quando a professora abre a segunda, não aparece nela nem fica no cache"; na unidade: "cada turma lê a sua, e os nomes não ficam no cache depois de a aba sair" e "a leitura ainda no ar quando a aba sai é abortada: a resposta com nome não chega a lugar nenhum" |
| recomeço: a segunda professora na mesma aba, sem reload | e2e | nada da atenção da primeira | `professor-sino.spec.ts:251` | `e2e/professor-sino.spec.ts` › "recomeço: a segunda professora da mesma escola, na mesma aba, não herda o sino, as turmas nem as contagens da anterior" (o caso de antes, com a atenção semeada na turma da primeira) |
| recomeço: falha e "Tentar de novo" | componente | relê, o erro sai e a lista aparece | | `AlunosDaTurma.test.tsx` › "erro: o texto da falha e "Tentar de novo"…" |
| recomeço: a mesma entrada de novo | — | não se aplica: sem link, token nem formulário; o endereço da turma relê | | não se aplica |
| acessibilidade | e2e | `seriousViolations` vazio | | `e2e/professor-turma-alunos.spec.ts` › "360 × 800: sem rolagem de lado… e a aba não tem violação grave", nos dois projetos |
| quem saiu da turma com a senha provisória aberta sai também da atenção | componente | a confirmação que acha o aluno fora relê a atenção | o pedido contado | `AlunosDaTurma.test.tsx` › "o aluno que saiu com a confirmação da senha aberta sai também de "Precisam de atenção": a atenção é relida" |
| a semente da vitrine | integração e unidade | a turma é da professora, três listas aprovadas, as respostas batendo com cada correção, o transferido em outra turma; o endereço no resumo | o vínculo encerrado e o confirmado do transferido | `tools/vitrine/escola.int.test.ts` › "a turma com "Precisam de atenção" é da professora, tem três listas aprovadas com as respostas batendo com cada correção, e o transferido está em outra turma"; `tools/vitrine/escola.test.ts` › "dá o endereço da turma com "Precisam de atenção" só na escola que a tem" |

## Como testar

- Componente: `AlunosDaTurma.test.tsx` (`rede.responderPor`, ~53, ~136; o carregando, ~245).
- E2E: `e2e/professor-turma-alunos.spec.ts` › "resposta atrasada…" (linha ~187) e "1366 × 768…" (linha ~218). Para a semente
  real: `e2e/support/atividade-db.ts` (`criarAtividadeNoBanco`, `encerrarNoBanco`) e `e2e/support/seed.ts`
  (`matricularAlunosNaTurmaNoBanco`).
- Comandos: `npx vitest run --project unidade apps/web/src/areas/professor/turmas/`;
  `node tools/ci/e2e.ts --manter-ambiente e2e/professor-turma-alunos.spec.ts`.
- Armadilha (F6d): a vitrine semeada tinha lote de 1 aluno; confira a foto com os dois motivos.
- Telas: `professora`, `/professor/turmas/:id?aba=alunos` (`apps/web/src/paths.ts`, `turma`), `text=Alunos`; com dado e
  vazia.

## Autoconferência

As 13 perguntas do modelo (`.claude/skills/criar-tasks/task-template.md`), respondidas no plano antes de codar.

## Fora do escopo desta tarefa

O nome como botão e a ficha (10.0).

## Divergências resolvidas nesta tarefa

| Divergência | Motivo | Onde está na spec (`techspec.md` §, id do `cenarios.md`, documento da seção 11) |
|---|---|---|
| O `ErrorState` ganhou a prop `mensagem` (`ErrorState.tsx` e `estados.test.tsx`, fora dos arquivos previstos) | `cenarios.md` §4 dá um texto próprio ao erro, e a peça só dizia o do catálogo; refazer a caixa na tela duplicaria a peça | `techspec.md` §9, "Fixado na 9.0"; `cenarios.md` §4 (Atenção, erro); `docs/interface.md` 10.2 |
| Textos que a spec não dava: a descrição do vazio e a linha do corte | o vazio é convite (regra 50, item 5), e a §9 só pedia a linha | `techspec.md` §9, "Fixado na 9.0"; `cenarios.md` §4, "Na lista (9.0, …)" |
| A confirmação da senha provisória que acha o aluno fora relê também a atenção | o aviso da tela diz que a lista foi atualizada, e o transferido ficaria nesta | `techspec.md` §9, "Fixado na 9.0"; `cenarios.md` §4, "Na lista (9.0, …)" |
| A vitrine ganhou uma turma de Matemática do 7º ano para a professora, com três listas; a semente é `e2e/support/atencao-db.ts`, a mesma do e2e (`habilidadeOficial` passou a ser exportada de `governanca.ts`; `escola.test.ts` e `escola.int.test.ts` acompanham) | a professora da vitrine dá Química no Ensino Médio, e EF07MA01 não cabe na turma dela; a encerrada sem envio precisa ser uma terceira, senão a habilidade não teria 2 atividades de quem não enviou | `techspec.md` §9, "Fixado na 9.0"; `cenarios.md` §4b |
| A prova da segunda professora na mesma aba entrou no caso de recomeço que já existia em `e2e/professor-sino.spec.ts` (fora dos arquivos previstos), e não como caso próprio | medido como caso próprio, com 2 trabalhadores: 18 a 22 s, acima de metade do prazo; no caso que já era `test.slow()`: 25 a 28 s de 90 | `cenarios.md` §4, "Na lista (9.0, …)" |
| Contra a API real inteira vai o caso da lista; o de 360 px e o da resposta atrasada simulam o resto da casca e os acertos (`mockAssistenteApi`), e a atenção continua a real | com tudo real, os dois passavam ou ficavam rente a metade do prazo na máquina carregada | `cenarios.md` §4b |

## Mutações

--faltando: 0 linhas (31 blocos, 1 motivos)

Sem bloco, o termo `leitura.data !== undefined` de `{leitura.data !== undefined && <QuemPrecisa dados={leitura.data} />}`: é o estreitamento de tipo, e tirá-lo deixando o outro termo como está derruba a renderização por exceção, que não prova cláusula. O ramo sem dado se prova pelo bloco que põe no lugar dele o vazio `{ alunos: [], truncada: false }` (cai o caso "carregando") e o do outro termo, pelo que o troca por `null`.

Sem bloco: as asserções novas dos e2e (a lista contra a API real, `VOCABULARIO_DE_NOTA`, `PALAVRAS_DE_RANKING`, `soOPainelDaAbaRola`, `scrollWidth`, `seriousViolations`, o recomeço) não têm cláusula nova no código além das que os blocos abaixo matam na unidade e no componente.

```mutacao
arquivo: apps/web/src/areas/professor/turmas/api/atencao.ts
teste: apps/web/src/areas/professor/turmas/AlunosDaTurma.test.tsx › a aprovação do lote relê a atenção
-    queryKey: [...DESEMPENHO_QUERY_KEY, 'atencao', turmaId],
+    queryKey: ['atencao', turmaId],
```

```mutacao
arquivo: apps/web/src/areas/professor/turmas/api/atencao.ts
teste: apps/web/src/areas/professor/turmas/AlunosDaTurma.test.tsx › cada turma lê a sua
-    queryKey: [...DESEMPENHO_QUERY_KEY, 'atencao', turmaId],
+    queryKey: [...DESEMPENHO_QUERY_KEY, 'atencao'],
```

```mutacao
arquivo: apps/web/src/areas/professor/turmas/api/atencao.ts
teste: apps/web/src/areas/professor/turmas/AlunosDaTurma.test.tsx › cada turma lê a sua
falha: findAll({ queryKey: ['desempenho', 'atencao'] })
-    gcTime: 0,
```

```mutacao
arquivo: apps/web/src/areas/professor/turmas/api/atencao.ts
teste: apps/web/src/areas/professor/turmas/AlunosDaTurma.test.tsx › a leitura ainda no ar quando a aba sai é abortada
falha: expect(sinal?.aborted).toBe(true)
-    queryFn: ({ signal }) => authedGet(`/v1/turmas/${encodeURIComponent(turmaId)}/atencao`, atencaoDaTurmaResponseSchema, signal),
+    queryFn: ({ signal }) => authedGet(`/v1/turmas/${encodeURIComponent(turmaId)}/atencao`, atencaoDaTurmaResponseSchema),
```

```mutacao
arquivo: apps/web/src/areas/professor/turmas/AlunosDaTurma.tsx
teste: apps/web/src/areas/professor/turmas/AlunosDaTurma.test.tsx › o aluno que saiu com a confirmação da senha aberta
             // Quem saiu da turma sai também de "Precisam de atenção": o aviso diz que a lista foi atualizada.
-            void atencao.refetch()
```

```mutacao
arquivo: apps/web/src/areas/professor/turmas/AlunosDaTurma.tsx
teste: apps/web/src/areas/professor/turmas/AlunosDaTurma.test.tsx › erro: o texto da falha
-      {listaLida && linhas.length > 0 && (
+      {listaLida && linhas.length > 0 && !atencao.isError && (
```

```mutacao
arquivo: apps/web/src/areas/professor/turmas/AlunosDaTurma.tsx
teste: apps/web/src/areas/professor/turmas/AlunosDaTurma.test.tsx › vazio, com a leitura terminada
-      <SectionHeader id={idDoTitulo} titulo={TITULO_DA_ATENCAO} apoio={REGRA_DA_ATENCAO} />
+      <SectionHeader id={idDoTitulo} titulo={TITULO_DA_ATENCAO} />
```

```mutacao
arquivo: apps/web/src/areas/professor/turmas/AlunosDaTurma.tsx
teste: apps/web/src/areas/professor/turmas/AlunosDaTurma.test.tsx › com dado: a regra, os alunos na ordem da API
falha: queryByText(CARREGANDO)).toBeNull()
-      {leitura.isPending && <LoadingState rotulo={TEXTO_DA_ATENCAO_QUE_CARREGA} />}
+      {true && <LoadingState rotulo={TEXTO_DA_ATENCAO_QUE_CARREGA} />}
```

```mutacao
arquivo: apps/web/src/areas/professor/turmas/AlunosDaTurma.tsx
teste: apps/web/src/areas/professor/turmas/AlunosDaTurma.test.tsx › carregando: diz que carrega
-      {leitura.isPending && <LoadingState rotulo={TEXTO_DA_ATENCAO_QUE_CARREGA} />}
+      {leitura.isPending && null}
```

```mutacao
arquivo: apps/web/src/areas/professor/turmas/AlunosDaTurma.tsx
teste: apps/web/src/areas/professor/turmas/AlunosDaTurma.test.tsx › carregando: diz que carrega
falha: queryByRole('alert')).toBeNull()
-      {leitura.isError && leitura.data === undefined && <ErrorState erro={leitura.error} mensagem={TEXTO_DA_ATENCAO_QUE_FALHOU} aoTentarDeNovo={() => void leitura.refetch()} />}
+      {leitura.data === undefined && <ErrorState erro={leitura.error} mensagem={TEXTO_DA_ATENCAO_QUE_FALHOU} aoTentarDeNovo={() => void leitura.refetch()} />}
```

```mutacao
arquivo: apps/web/src/areas/professor/turmas/AlunosDaTurma.tsx
teste: apps/web/src/areas/professor/turmas/AlunosDaTurma.test.tsx › a releitura que falha com a lista na tela
falha: queryByRole('alert')).toBeNull()
-      {leitura.isError && leitura.data === undefined && <ErrorState erro={leitura.error} mensagem={TEXTO_DA_ATENCAO_QUE_FALHOU} aoTentarDeNovo={() => void leitura.refetch()} />}
+      {leitura.isError && <ErrorState erro={leitura.error} mensagem={TEXTO_DA_ATENCAO_QUE_FALHOU} aoTentarDeNovo={() => void leitura.refetch()} />}
```

```mutacao
arquivo: apps/web/src/areas/professor/turmas/AlunosDaTurma.tsx
teste: apps/web/src/areas/professor/turmas/AlunosDaTurma.test.tsx › erro: o texto da falha
-      {leitura.isError && leitura.data === undefined && <ErrorState erro={leitura.error} mensagem={TEXTO_DA_ATENCAO_QUE_FALHOU} aoTentarDeNovo={() => void leitura.refetch()} />}
+      {leitura.isError && leitura.data === undefined && null}
```

```mutacao
arquivo: apps/web/src/areas/professor/turmas/AlunosDaTurma.tsx
teste: apps/web/src/areas/professor/turmas/AlunosDaTurma.test.tsx › erro: o texto da falha
-      {leitura.isError && leitura.data === undefined && <ErrorState erro={leitura.error} mensagem={TEXTO_DA_ATENCAO_QUE_FALHOU} aoTentarDeNovo={() => void leitura.refetch()} />}
+      {leitura.isError && leitura.data === undefined && <ErrorState erro={leitura.error} mensagem={TEXTO_DA_ATENCAO_QUE_FALHOU} aoTentarDeNovo={() => undefined} />}
```

```mutacao
arquivo: apps/web/src/areas/professor/turmas/AlunosDaTurma.tsx
teste: apps/web/src/areas/professor/turmas/AlunosDaTurma.test.tsx › com dado: a regra, os alunos na ordem da API
-      {leitura.data !== undefined && <QuemPrecisa dados={leitura.data} />}
+      {leitura.data !== undefined && null}
```

```mutacao
arquivo: apps/web/src/areas/professor/turmas/AlunosDaTurma.tsx
teste: apps/web/src/areas/professor/turmas/AlunosDaTurma.test.tsx › carregando: diz que carrega
falha: queryByText(NINGUEM)).toBeNull()
-      {leitura.data !== undefined && <QuemPrecisa dados={leitura.data} />}
+      {<QuemPrecisa dados={leitura.data ?? { alunos: [], truncada: false }} />}
```

```mutacao
arquivo: apps/web/src/areas/professor/turmas/AlunosDaTurma.tsx
teste: apps/web/src/areas/professor/turmas/AlunosDaTurma.test.tsx › com dado: a regra, os alunos na ordem da API
falha: queryByText(NINGUEM)).toBeNull()
-      {dados.alunos.length === 0 && <EmptyState titulo={TITULO_SEM_NINGUEM_EM_ATENCAO} descricao={TEXTO_SEM_NINGUEM_EM_ATENCAO} />}
+      {true && <EmptyState titulo={TITULO_SEM_NINGUEM_EM_ATENCAO} descricao={TEXTO_SEM_NINGUEM_EM_ATENCAO} />}
```

```mutacao
arquivo: apps/web/src/areas/professor/turmas/AlunosDaTurma.tsx
teste: apps/web/src/areas/professor/turmas/AlunosDaTurma.test.tsx › vazio, com a leitura terminada
-      {dados.alunos.length === 0 && <EmptyState titulo={TITULO_SEM_NINGUEM_EM_ATENCAO} descricao={TEXTO_SEM_NINGUEM_EM_ATENCAO} />}
+      {dados.alunos.length === 0 && null}
```

```mutacao
arquivo: apps/web/src/areas/professor/turmas/AlunosDaTurma.tsx
teste: apps/web/src/areas/professor/turmas/AlunosDaTurma.test.tsx › vazio, com a leitura terminada
falha: queryByRole('list')).toBeNull()
-      {dados.alunos.length > 0 && <ListaDeQuemPrecisa alunos={dados.alunos} />}
+      {true && <ListaDeQuemPrecisa alunos={dados.alunos} />}
```

```mutacao
arquivo: apps/web/src/areas/professor/turmas/AlunosDaTurma.tsx
teste: apps/web/src/areas/professor/turmas/AlunosDaTurma.test.tsx › com dado: a regra, os alunos na ordem da API
-      {dados.alunos.length > 0 && <ListaDeQuemPrecisa alunos={dados.alunos} />}
+      {dados.alunos.length > 0 && null}
```

```mutacao
arquivo: apps/web/src/areas/professor/turmas/AlunosDaTurma.tsx
teste: apps/web/src/areas/professor/turmas/AlunosDaTurma.test.tsx › com dado: a regra, os alunos na ordem da API
-          {alunos.map((aluno) => (
+          {[...alunos].sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR')).map((aluno) => (
```

```mutacao
arquivo: apps/web/src/areas/professor/turmas/AlunosDaTurma.tsx
teste: apps/web/src/areas/professor/turmas/AlunosDaTurma.test.tsx › com dado: a regra, os alunos na ordem da API
-                    {textoDoMotivo(motivo)}
+                    {motivo.tipo}
```

```mutacao
arquivo: apps/web/src/areas/professor/turmas/AlunosDaTurma.tsx
teste: apps/web/src/areas/professor/turmas/AlunosDaTurma.test.tsx › com dado: a regra, os alunos na ordem da API
falha: queryByText(CORTE)).toBeNull()
-      {dados.truncada && <p className="t-apoio text-sutil">{TEXTO_DO_CORTE_DA_ATENCAO}</p>}
+      {true && <p className="t-apoio text-sutil">{TEXTO_DO_CORTE_DA_ATENCAO}</p>}
```

```mutacao
arquivo: apps/web/src/areas/professor/turmas/AlunosDaTurma.tsx
teste: apps/web/src/areas/professor/turmas/AlunosDaTurma.test.tsx › a linha do corte
-      {dados.truncada && <p className="t-apoio text-sutil">{TEXTO_DO_CORTE_DA_ATENCAO}</p>}
+      {dados.truncada && null}
```

```mutacao
arquivo: apps/web/src/areas/professor/turmas/textos-da-atencao.ts
teste: apps/web/src/areas/professor/turmas/textos-da-atencao.test.ts › o motivo de habilidade diz o código
     case 'abaixo_da_metade':
-      return `Abaixo da metade em ${motivo.habilidade.codigo}: ${String(motivo.acertos)} de ${String(motivo.total)}, em ${formatQuantity(motivo.atividades, 'atividade', 'atividades')}`
+      return `Abaixo da metade em ${motivo.habilidade.codigo}: ${String(motivo.acertos)} de ${String(motivo.total)}`
```

```mutacao
arquivo: apps/web/src/areas/professor/turmas/textos-da-atencao.ts
teste: apps/web/src/areas/professor/turmas/textos-da-atencao.test.ts › o motivo de entrega diz o título
     case 'nao_enviou':
-      return `Não enviou: ${motivo.titulo}`
+      return 'Não enviou'
```

```mutacao
arquivo: apps/web/src/areas/professor/turmas/textos-da-atencao.ts
teste: apps/web/src/areas/professor/turmas/textos-da-atencao.test.ts › a regra diz os dois mínimos
-export const TEXTO_DO_CORTE_DA_ATENCAO = `A lista mostra os ${String(MAXIMO_DE_ALUNOS_NA_ATENCAO)} primeiros alunos em ordem de nome. Há mais alunos que precisam de atenção.`
+export const TEXTO_DO_CORTE_DA_ATENCAO = `A lista mostra os ${String(MINIMO_DE_QUESTOES_NA_HABILIDADE)} primeiros alunos em ordem de nome. Há mais alunos que precisam de atenção.`
```

```mutacao
arquivo: apps/web/src/components/states/ErrorState.tsx
teste: apps/web/src/components/states/estados.test.tsx › é ela que o `alert` diz
-        {mensagem ?? errorMessage(erro)}
+        {errorMessage(erro)}
```

```mutacao
arquivo: apps/web/src/components/states/ErrorState.tsx
teste: apps/web/src/components/states/estados.test.tsx › o `alert` é só a mensagem do catálogo
-        {mensagem ?? errorMessage(erro)}
+        {mensagem}
```

```mutacao
arquivo: tools/vitrine/escola.ts
teste: tools/vitrine/escola.test.ts › dá o endereço da turma com
-    ...(atencao === undefined ? [] : [`    "Precisam de atenção" (Matemática, turma ${atencao.turma}): ${url}/professor/turmas/${atencao.turmaId}?aba=alunos`]),
+    ...([] as string[]),
```

```mutacao
arquivo: tools/vitrine/escola.ts
teste: tools/vitrine/escola.int.test.ts › tem três listas aprovadas com as respostas batendo
-  await semearAtencaoNaTurma(escolaId, alocacao.turmaId, professoraId)
```

```mutacao
arquivo: apps/web/src/areas/professor/turmas/AlunosDaTurma.tsx
teste: apps/web/src/areas/professor/turmas/AlunosDaTurma.test.tsx › dois alunos com o mesmo nome na atenção
falha: String(chamada[0]).includes('same key')
-        <li key={aluno.alunoId} className="flex min-w-0 flex-col gap-1 px-4 py-3">
+        <li key={aluno.nome} className="flex min-w-0 flex-col gap-1 px-4 py-3">
```

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| infra-guardian (1ª) | O `void atencao.refetch()` da confirmação da senha provisória usar `{ cancelRefetch: false }`, como a releitura da lista | Tarefa 10.0 (toca `AlunosDaTurma.tsx`): muda o comportamento da releitura |
| revisor-geral (1ª) | O `ErrorState` da atenção passar `{ cancelRefetch: false }` e `tentando={leitura.isFetching}`, como os outros do arquivo | Tarefa 10.0 (toca `AlunosDaTurma.tsx`): muda o que a tela faz e mostra na nova tentativa |
| frontend-reviewer (1ª, 3ª) | Depois de "Tentar de novo", levar o foco ao título da seção | Tarefa 10.0 (toca `AlunosDaTurma.tsx`; o revisor aponta o mesmo título como reserva do foco ao fechar a ficha): muda comportamento |
| frontend-reviewer (1ª, 6ª) | A ficha mostrar a descrição da habilidade, que o contrato já traz | Tarefa 10.0 (a ficha) |
| infra-guardian (1ª) | Incluir `GET /v1/turmas/:id/atencao` no cenário de carga do professor na próxima revisão do teste de carga | `TODO.md` (anotar neste ciclo) |
| frontend-reviewer (1ª, 1ª) | Teto de motivos por aluno na lista, com "e mais N" e o resto na ficha | `TODO.md` (anotar neste ciclo): o próprio revisor diz que, como o RF1 pede o motivo escrito, é decisão de produto |
| frontend-reviewer (1ª, 2ª) | Manter a mensagem do catálogo quando o erro é `RespostaForaDoContrato` | `TODO.md` (anotar neste ciclo): muda o texto que a tela mostra, hoje o de `cenarios.md` §4 |
| frontend-reviewer (1ª, 4ª) | Texto próprio no vazio da turma sem nenhuma correção aprovada, com o próximo passo | `TODO.md` (anotar neste ciclo): muda o texto que a tela mostra; o revisor diz que exige mudar `cenarios.md` §4 |
| frontend-reviewer (1ª, 5ª); conformidade-reviewer (1ª, 2ª) | A 1366 × 768 a primeira dobra mostra só o título e a regra: avaliar caixas vazias mais baixas ou a seção mais acima quando tiver dado | `TODO.md` (anotar neste ciclo): muda o desenho da aba; a posição segue a `techspec.md` §9 ("acima de \"Por aluno\""), como o `frontend-reviewer` registra |
| privacy-guardian (1ª, 1ª) | Tirar `atividadeId` e `encerradaEm` do motivo `nao_enviou`, se a ficha também não usar | Recusada: a `techspec.md` §4 ("Motivo") fixa `{ tipo: 'nao_enviou', atividadeId, titulo, encerradaEm }`; tirar muda o contrato, em arquivo que esta tarefa não toca |
| privacy-guardian (1ª, 3ª) | O título "Precisam de atenção" e a ausência de rótulo de comportamento são assunto do `conformidade-reviewer` | Recusada: não pede mudança (o revisor registra que, pela regra dele, está ok), e o `conformidade-reviewer` aprovou |
| tenancy-guardian (1ª) | Mover a semente compartilhada para um módulo de ferramenta, se a vitrine passar a rodar fora do ambiente de teste | Recusada: a condição não ocorre; a vitrine precisa do ambiente de teste de pé (`tools/vitrine/vitrine.ts`, cabeçalho), e a semente única para os dois está nas divergências desta tarefa |
| test-engineer (1ª, 4ª) | Dizer no nome do caso da professora que ele afirma o vínculo na turma de Química, não a exclusividade | Coberta pelo item 2: com a contagem das turmas dela, o caso volta a afirmar quais são |
| revisor-geral (1ª, 5ª) | A barra de baixo aparece no meio da foto do celular; confirmação com o `frontend-reviewer` | Recusada: o `frontend-reviewer` (1ª), que leu as mesmas fotos, registrou que é efeito da captura de página inteira com barra fixa |
| frontend-reviewer (1ª, 7ª) | No celular a casca corta "FERRAMEN..." e o nome da escola no topo | Já está em `TODO.md` ("Barra de baixo a 360 px corta FERRAMEN…" e o nome da escola truncado no celular); é da casca, fora desta tarefa |
| test-engineer (2ª, 1ª) | No caso "dois alunos com o mesmo nome", o `vi.spyOn(console, 'error')` só é desfeito no fim do caso: usar `vi.restoreAllMocks()` num `afterEach`, ou `try/finally` | Tarefa 10.0 (toca `AlunosDaTurma.test.tsx`) |
| test-engineer (2ª, 2ª) | A prova da chave depende do texto do aviso do React (`'same key'`): uma asserção de comportamento, como reordenar os dois na releitura e conferir que cada motivo segue o seu aluno, não dependeria do texto | Tarefa 10.0 (toca `AlunosDaTurma.test.tsx`) |
| revisor-geral (2ª, 1ª) | `expect(lista.daAtencao).toEqual([turma.turmaId])` exige exatamente um pedido; para o papel de controle, `toContain(turma.turmaId)` basta | Tarefa 10.0 (toca `e2e/professor-turma-alunos.spec.ts`) |
| revisor-geral (2ª, 2ª) | Repetir no cabeçalho de `e2e/support/atencao-db.ts` o aviso de que a semente aprova sem auditoria, para quem a usar na vitrine e não ler o miolo | `TODO.md` (anotar neste ciclo) |
| test-engineer (2ª, 4ª) | Nenhum teste de auditoria passar a usar a semente da atenção | Recusada: não pede mudança agora; o revisor registra que o comentário da semente já diz que ela aprova sem a linha de `auditoria` |
| test-engineer (2ª, 3ª) | No `Promise.race` dos dois `waitForEvent`, o evento que não acontece continua esperando até o fim do caso | Recusada: o próprio revisor diz que o padrão já existe em `e2e/professor-prova.spec.ts:229` e que "fica só o registro" |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-12-04 20:54:55 | 2026-12-04 20:55:28 | `tenancy-guardian` | 1 | APROVADO | ad6806ffda26552b9 |
| 2026-12-04 20:55:01 | 2026-12-04 20:55:33 | `infra-guardian` | 1 | APROVADO | aba31706ef58311fa |
| 2026-12-04 20:54:42 | 2026-12-04 20:55:36 | `privacy-guardian` | 1 | APROVADO | a5c658cbca4ee13f8 |
| 2026-12-04 20:54:48 | 2026-12-04 20:55:46 | `conformidade-reviewer` | 1 | APROVADO | a99fc36d5ed86b96a |
| 2026-12-04 20:54:35 | 2026-12-04 20:56:17 | `frontend-reviewer` | 1 | APROVADO | a9d63f9faf3db4b33 |
| 2026-12-04 20:55:15 | 2026-12-04 20:56:24 | `revisor-geral` | 1 | APROVADO | aaa0b3c18fd26d7e8 |
| 2026-12-04 20:55:08 | 2026-12-04 20:57:03 | `test-engineer` | 1 | APROVADO | ab9d9ba1114a49ae3 |
| 2026-12-05 01:02:01 | 2026-12-05 01:02:44 | `test-engineer` | 2 | APROVADO | a9505cfdff15816fe |
| 2026-12-05 01:02:07 | 2026-12-05 01:02:46 | `revisor-geral` | 2 | APROVADO | a4b75f028969f6c93 |
