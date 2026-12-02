# Tarefa 2.0 — Toda leitura do lote mostra um por aplicação, e a governança conta o substituído

**Funcionalidade:** correcao-e-atencao · **Depende de:** 1.0
**Subagentes obrigatórios:** `tenancy-guardian`, `conformidade-reviewer`, `privacy-guardian`, `infra-guardian`
**Porte:** grande

## Objetivo

Com um aprovado e um recorrigido na mesma aplicação, a correção, a lista da turma e a Semana mostram o lote da tela
(o pendente, senão o aprovado, senão o rejeitado mais novo; nunca o substituído), e a governança conta o substituído como
aprovado por pessoa, sem contar o recorrigido como saída da IA.

## Contexto necessário

- `techspec.md` §5.8, §7c ("Migration e volta")
- `prd.md` RF2 ("o registro anterior fica"), §7 "O professor rejeita o lote recorrigido"
- `apps/api/src/atividade/atividade-aplicada/atividade-aplicada.repository.ts:105` (`loteMaisNovo`)
- `apps/api/src/atividade/correcao/correcao.repository.ts:121` (`loteDaAplicacao`)
- `packages/core/src/semana/semana.repository.ts:233,267` e `packages/shared/src/semana/semana.ts:53` (o contrato da Semana
  não aceita `substituida`, e `semana.service.ts` faz `parse` da resposta: o `loteDaTela` nunca o devolve)
- `apps/api/src/governanca/governanca.repository.ts:101` (`geradoPorIa`) e os números de aprovadas
- Os leitores que filtram `aprovada` (desempenho, histórico, Tutor, `minha-atividade`, Analista) **não mudam**

## Subtarefas

- [x] 2.1 — `loteDaTela`, uma expressão só, usada no lugar de `loteMaisNovo`, de `loteDaAplicacao` e da leitura de lote da
  Semana
- [x] 2.2 — Governança: `aprovada` e `substituida` nas contagens de aprovadas por pessoa; o `geradoPorIa` sem o lote com
  `substitui_id`
- [x] 2.3 — Testes, com os lotes semeados por SQL (ninguém grava `substituida` até a 5.0)

## Arquivos previstos

| Arquivo | Novo ou alterado |
|---|---|
| `apps/api/src/atividade/atividade-aplicada/atividade-aplicada.repository.ts` | alterado |
| `apps/api/src/atividade/correcao/correcao.repository.ts` | alterado |
| `packages/core/src/semana/semana.repository.ts` | alterado |
| `packages/core/src/atividade/lote-da-tela.ts` | novo |
| `packages/core/src/index.ts` | alterado |
| `apps/api/src/governanca/governanca.repository.ts` | alterado |
| `apps/api/src/atividade/correcao/lote-da-tela.int.test.ts` | novo |
| `apps/api/test/semana-itens.int.test.ts`, `apps/api/src/governanca/governanca.int.test.ts` | alterado (a Semana, nos itens do dia: o caso que a 1.0 deixou mora aí, e não em `semana.int.test.ts`) |
| `apps/api/test/atividade.fixture.ts` | alterado (`semearLote`, `idDeLoteNaPosicao`) |
| `packages/shared/src/assistente/entrega.ts`, `packages/shared/src/index.ts`; `packages/shared/src/atividade/atividade-aplicada.ts`, `packages/shared/src/atividade/correcao.ts`; `packages/shared/src/atividade/correcao-e-atencao.test.ts` | alterado (`ESTADOS_DO_LOTE_DA_TELA`: o `entrega` da correção e o da lista recusam `substituida`) |
| `apps/web/src/areas/coordenacao/governanca/textos-da-governanca.ts` e `.test.ts`; `e2e/support/assistente.ts` | alterado (o filtro "Estado" vale só o que oferece; o estado decidido do ajudante do e2e) |
| `tools/guardas/tabelas-do-nucleo.mjs` | alterado (`loteCandidato`, o alias que o `@educa/core` exporta, entra na lista de tabelas do núcleo que a guarda `tabela-so-no-repository` lê) |

## Testes que provam a regra

`cenarios.md` §1 RF2 ("Com aprovado e recorrigido pendente…", "Governança…").

| Cenário | Tipo | O que prova | O que distingue | Caso |
|---|---|---|---|---|
| aprovado e recorrigido pendente | integração | `GET …/correcao` e a lista da turma mostram o pendente | o pendente é mais **velho** que um rejeitado da mesma aplicação (id v7 menor), para a ordem por id não bastar; e o pendente vale mais que o aprovado mesmo quando o aprovado é o mais novo | `lote-da-tela.int.test.ts › com o aprovado e o recorrigido pendente, a correção e a lista mostram o pendente` e `› o pendente vale mais que o aprovado` |
| aprovado e recorrigido rejeitado | integração | mostram o aprovado | o rejeitado é o mais novo | `lote-da-tela.int.test.ts › com o aprovado e o recorrigido rejeitado` |
| substituído e o novo aprovado | integração | mostram o novo; nunca o substituído; sem lote da tela (só o substituído) a correção responde 404 e a lista traz `entrega: null` | o substituído é o mais novo por id | `lote-da-tela.int.test.ts › com o lote substituído e o novo aprovado` e `› a aplicação que só tem o lote substituído` |
| só rejeitados; duas aplicações; duas turmas | integração | o rejeitado mais novo; cada aplicação mostra o seu lote; a lista da turma só traz a turma pedida | o rejeitado mais velho; as duas aplicações do mesmo 2ºB; a professora em duas turmas | `lote-da-tela.int.test.ts › sem pendente nem aprovado`, `› o lote da tela é o da aplicação, e não o da turma` e `› a lista traz só as aplicações da turma pedida` |
| Semana com um substituído na semana | integração | responde 200, sem o substituído; e **um item por aplicação** (o do lote da tela, no dia dele) | sem a mudança, o `parse` dá 500, e com o aprovado, o pendente e o rejeitado na mesma semana seriam três itens | `semana-itens.int.test.ts › correcao-e-atencao 1.0: o lote`, `› correcao-e-atencao 2.0: com o aprovado e o recorrigido pendente na mesma semana`, `› com o aprovado e o recorrigido rejeitado, a Semana mostra o aprovado` e `› com o lote substituído e o novo aprovado, a Semana mostra só o novo` |
| o contrato do lote da tela | unidade | o `entrega` da correção e o da lista aceitam pendente, aprovada e rejeitada e recusam `substituida` | cada um dos quatro estados, nos dois contratos | `correcao-e-atencao.test.ts › a correção e a lista da turma aceitam o lote pendente, aprovado e rejeitado, e recusam o` (em `packages/shared`) |
| o filtro "Estado" da governança | unidade | o endereço `?estado=substituida` é ignorado: nenhuma opção ficaria marcada | os três estados do filtro continuam valendo; "todos" e o lixo, também ignorados | `textos-da-governanca.test.ts › o estado do endereço vale só se for uma das opções do filtro` e `› o vazio de cada estado` |
| governança: aprovadas por pessoa | integração | `aprovada` e `substituida` contam | um rejeitado e um pendente não contam | `governanca.int.test.ts › correcao-e-atencao 2.0: o lote substituído conta como aprovado por pessoa` |
| governança: gerado por IA | integração | o lote com `substitui_id` não conta | o mesmo lote sem `substitui_id` conta (a mesma linha, depois do `update`) | `governanca.int.test.ts › correcao-e-atencao 2.0: o lote substituído conta como aprovado por pessoa` |
| isolamento | integração | o `loteDaTela` na escola A com a aplicação da B: vazio, pela rota (404 igual ao inexistente) e pelo repository | a aplicação da B tem os três estados, e o mesmo código no contexto da B acha o pendente | `lote-da-tela.int.test.ts › o lote da escola A não é lido com a aplicação da B` |
| `EXPLAIN` da lista da turma e da Semana | integração | pelo índice de `entrega` que começa pela escola e pela turma | volume da escola semeado com `analyze` | `` lote-da-tela.int.test.ts › o `EXPLAIN` da lista da turma desce pelo índice da entrega `` e `` semana-itens.int.test.ts › o `EXPLAIN` das três consultas dos itens `` (a consulta dos lotes agora leva a subconsulta) |

## Como testar

- Lotes por SQL: o `insert` de `entrega` com estado, como `apps/api/test/arquivo-do-titular.int.test.ts:395` e
  `apps/api/test/atividade.fixture.ts:94`, mais `substitui_id`
- Semana: `apps/api/test/semana.int.test.ts`; o `EXPLAIN`, `apps/api/test/semana-itens.int.test.ts` (`consultasDosItens`)
- Governança: `apps/api/src/governanca/governanca.int.test.ts`
- `npx vitest run --project integracao apps/api/src/atividade/correcao/lote-da-tela.int.test.ts`
- Armadilha: id v7 segue o instante da criação; o teste que confia na ordem por id passa sem a regra

## Autoconferência

As treze perguntas do modelo (`.claude/skills/criar-tasks/task-template.md`), respondidas por escrito no plano antes de codar.

1. Mutações: cada cláusula do `loteDaTela` (uma por linha no código), do `idDoLoteDaTela` nos três leitores, da governança, do contrato e do filtro tem bloco ou motivo, na seção "Mutações".
2. O texto novo na tela: nenhum (o filtro perde uma entrada, e o vazio dela era inalcançável); `grep -rn "Nenhuma correção substituída" e2e/ apps/web/src` não acha uso.
3. O que distingue: o pendente mais velho que o rejeitado, o substituído mais novo que o aprovado, o aprovado mais novo que o pendente, duas aplicações do mesmo 2ºB, a professora em duas turmas, a escola B com os três estados (tabela acima).
4. A checagem anterior que responderia antes: a aplicação sem lote responde `NAO_ENCONTRADO` na correção, e o caso `a aplicação que só tem o lote substituído` chega à linha do `loteDaTela`, porque o lote existe (e o 404 vem de ele ser filtrado).
5. As asserções comparam o id e o estado do lote que a tela lê, e a Semana compara a lista `[estado, dia]` da aplicação, depois da resposta da rota.
6. Guarda nova: não há.
7. Comentários: o `loteDaAplicacao`, o `loteDaTela` e o texto do filtro descrevem o que o SQL faz; o `1_task.md` não diz o contrário.
8. As três divergências acima estão na `techspec.md` §5.8 e no `cenarios.md` §1, com as palavras do código (`ESTADOS_DO_LOTE_DA_TELA`, `idDoLoteDaTela`, `estadoDoEndereco`); o `prd.md` não as contradiz (RF2: "o registro anterior fica").
9. Peça que já existe: o `semearLote` nasce na fixture, para os três arquivos de teste; o `loteDaTela` é um só, no `core`.
10. Concorrência: a tarefa só lê; a aprovação do recorrigido (5.0) é quem a tem. `loteDaAplicacao(…, travar)` continua travando a linha do lote escolhido em `for share`.
11. Coluna "Caso" preenchida na tabela.
12. Sem tela nova nem estilo; o e2e não muda (só o ajudante, que ganhou o tipo certo).
13. Sem saída de modelo.

## Fora do escopo desta tarefa

Gravar `substituida` (5.0); o rótulo na web (1.0); o histórico com corte (4.0).

## Divergências resolvidas nesta tarefa

| Divergência | Motivo | Onde está na spec (`techspec.md` §, id do `cenarios.md`, documento da seção 11) |
|---|---|---|
| O `entrega` da correção e o da lista da turma passam a aceitar só `pendente`, `aprovada` e `rejeitada` (`ESTADOS_DO_LOTE_DA_TELA`), e a web não ganha ramo para `substituida` em `Aprovar.tsx` nem em `AtividadesDaTurma.tsx` | O lote da tela nunca é o substituído; o ramo `senão rejeitada` daqueles dois arquivos (que a 1.0 deixou para esta tarefa) passa a ser exaustivo pelo tipo, em vez de um estado que a API nunca manda | `techspec.md` §5.8, item 8 ("O contrato do lote da tela"); `cenarios.md` §1, a linha "A Semana mostra um item de correção por aplicação" |
| A Semana mostra **um** item de correção por aplicação (o `idDoLoteDaTela`), no dia em que esse lote nasceu, e não um por lote | `cenarios.md` §1 diz que a Semana "mostra o pendente (ou o aprovado)", o que é um por aplicação; um item por lote mostraria o aprovado e o pendente juntos | `techspec.md` §5.8, item 8; `cenarios.md` §1, a mesma linha |
| O filtro "Estado" da governança continua com as quatro opções; `?estado=substituida` é ignorado, e a linha substituída fica em "Todos" (o `VAZIO_DO_FILTRO` perde a entrada do `substituida`) | O `SegmentedControl` vai até quatro opções (`docs/interface.md` 10.2); uma quinta é decisão de desenho do Validador, que a revisão da 1.0 deixou aberta | `techspec.md` §5.8, item 8; `cenarios.md` §1, a mesma linha |

## Mutações

--faltando: 9 linhas (24 blocos, 2 motivos), todas com bloco; as do SQL do `lote-da-tela.ts` e da governança, que ele não vê, têm bloco ou motivo abaixo

Cada bloco tira ou troca uma cláusula e roda o caso que a prova. As do `lote-da-tela.ts` (o SQL do lote da tela, uma cláusula por linha) rodam o `lote-da-tela.int.test.ts`, com os lotes semeados por SQL na ordem de id que o caso pede (`semearLote`, `idDeLoteNaPosicao`): o pendente mais velho que o rejeitado, o substituído mais novo que o aprovado, o aprovado mais novo que o pendente. As do `semana.repository.ts` rodam o caso novo do `semana-itens.int.test.ts`, as da governança o caso novo do `governanca.int.test.ts`, as dos contratos o caso novo de `correcao-e-atencao.test.ts` (`packages/shared`) e as da web o de `textos-da-governanca.test.ts`.

Duas cláusulas do SQL do lote da tela não têm bloco, e o motivo está no banco:
- `${loteCandidato.anoLetivoId} = ${aplicacao.anoLetivoId}`: o ano de uma aplicação é um só, e a FK composta `entrega_atividade_aplicada_da_turma_fk` (escola, ano, turma, aplicação) impede um lote do mesmo id de aplicação em outro ano; tirar a cláusula não muda nenhum resultado possível, e ela fica para o índice (`entrega_turma_idx` não tem o ano, e a regra 10 pede o ano em tabela que varia por período).
- `${loteCandidato.tipo} = 'lote_de_correcao'`: a versão adaptada não tem `atividade_aplicada_id` (o check `entrega_alvo_do_tipo` liga o tipo ao alvo), então a cláusula da aplicação já a exclui; fica como a leitura do que a regra diz.

```mutacao
arquivo: packages/core/src/atividade/lote-da-tela.ts
teste: apps/api/src/atividade/correcao/lote-da-tela.int.test.ts › o `EXPLAIN` da lista da turma desce pelo índice da entrega que começa pela escola e pela turma, com o volume da escola
-      where ${loteCandidato.escolaId} = ${aplicacao.escolaId}
+      where true
         and ${loteCandidato.anoLetivoId} = ${aplicacao.anoLetivoId}
```

```mutacao
arquivo: packages/core/src/atividade/lote-da-tela.ts
teste: apps/api/src/atividade/correcao/lote-da-tela.int.test.ts › o `EXPLAIN` da lista da turma desce pelo índice da entrega que começa pela escola e pela turma, com o volume da escola
         and ${loteCandidato.anoLetivoId} = ${aplicacao.anoLetivoId}
-        and ${loteCandidato.turmaId} = ${aplicacao.turmaId}
         and ${loteCandidato.atividadeAplicadaId} = ${aplicacao.id}
```

```mutacao
arquivo: packages/core/src/atividade/lote-da-tela.ts
teste: apps/api/src/atividade/correcao/lote-da-tela.int.test.ts › o lote da tela é o da aplicação, e não o da turma: duas aplicações do 2ºB mostram cada uma o seu, pela correção e pela lista
         and ${loteCandidato.turmaId} = ${aplicacao.turmaId}
-        and ${loteCandidato.atividadeAplicadaId} = ${aplicacao.id}
         and ${loteCandidato.tipo} = 'lote_de_correcao'
```

```mutacao
arquivo: packages/core/src/atividade/lote-da-tela.ts
teste: apps/api/src/atividade/correcao/lote-da-tela.int.test.ts › a aplicação que só tem o lote substituído não tem lote da tela: a correção responde como inexistente e a lista traz `entrega: null`
         and ${loteCandidato.tipo} = 'lote_de_correcao'
-        and ${loteCandidato.estado} <> 'substituida'
       order by case ${loteCandidato.estado} when 'pendente' then 0 when 'aprovada' then 1 else 2 end,
```

```mutacao
arquivo: packages/core/src/atividade/lote-da-tela.ts
teste: apps/api/src/atividade/correcao/lote-da-tela.int.test.ts › com o aprovado e o recorrigido pendente, a correção e a lista mostram o pendente, mesmo com um rejeitado mais novo na aplicação
-      order by case ${loteCandidato.estado} when 'pendente' then 0 when 'aprovada' then 1 else 2 end,
+      order by case ${loteCandidato.estado} when 'pendente' then 2 when 'aprovada' then 1 else 2 end,
```

```mutacao
arquivo: packages/core/src/atividade/lote-da-tela.ts
teste: apps/api/src/atividade/correcao/lote-da-tela.int.test.ts › o pendente vale mais que o aprovado, também quando o aprovado é o mais novo por id
-      order by case ${loteCandidato.estado} when 'pendente' then 0 when 'aprovada' then 1 else 2 end,
+      order by case ${loteCandidato.estado} when 'pendente' then 1 when 'aprovada' then 1 else 2 end,
```

```mutacao
arquivo: packages/core/src/atividade/lote-da-tela.ts
teste: apps/api/src/atividade/correcao/lote-da-tela.int.test.ts › com o aprovado e o recorrigido rejeitado, a correção e a lista mostram o aprovado, e o rejeitado é o mais novo
-      order by case ${loteCandidato.estado} when 'pendente' then 0 when 'aprovada' then 1 else 2 end,
+      order by case ${loteCandidato.estado} when 'pendente' then 0 when 'aprovada' then 2 else 2 end,
```

```mutacao
arquivo: packages/core/src/atividade/lote-da-tela.ts
teste: apps/api/src/atividade/correcao/lote-da-tela.int.test.ts › com o aprovado e o recorrigido pendente, a correção e a lista mostram o pendente, mesmo com um rejeitado mais novo na aplicação
-      order by case ${loteCandidato.estado} when 'pendente' then 0 when 'aprovada' then 1 else 2 end,
+      order by case ${loteCandidato.estado} when 'pendente' then 0 when 'aprovada' then 1 else 0 end,
```

```mutacao
arquivo: packages/core/src/atividade/lote-da-tela.ts
teste: apps/api/src/atividade/correcao/lote-da-tela.int.test.ts › sem pendente nem aprovado, a tela mostra o rejeitado mais novo, e não o mais velho
-               ${loteCandidato.id} desc
+               ${loteCandidato.id} asc
```

```mutacao
arquivo: packages/core/src/atividade/lote-da-tela.ts
teste: apps/api/src/atividade/correcao/lote-da-tela.int.test.ts › com o aprovado e o recorrigido pendente, a correção e a lista mostram o pendente, mesmo com um rejeitado mais novo na aplicação
                ${loteCandidato.id} desc
-      limit 1
    )`
```

```mutacao
arquivo: apps/api/src/atividade/atividade-aplicada/atividade-aplicada.repository.ts
teste: apps/api/src/atividade/correcao/lote-da-tela.int.test.ts › com o aprovado e o recorrigido pendente, a correção e a lista mostram o pendente, mesmo com um rejeitado mais novo na aplicação
-   entrega: loteDaTelaDaAplicacao,
+   entrega: sql<null>`null`,
```

```mutacao
arquivo: apps/api/src/atividade/atividade-aplicada/atividade-aplicada.repository.ts
teste: apps/api/src/atividade/atividade.int.test.ts › a listagem da turma é paginada, da mais nova para a mais antiga, e exige a turma
-     return this.#lidas(and(eq(atividadeAplicada.turmaId, turmaId), pagina === undefined ? undefined : lt(atividadeAplicada.id, pagina)))
+     return this.#lidas(and(eq(atividadeAplicada.turmaId, turmaId), undefined))
```

```mutacao
arquivo: apps/api/src/atividade/atividade-aplicada/atividade-aplicada.repository.ts
teste: apps/api/src/atividade/correcao/lote-da-tela.int.test.ts › a lista traz só as aplicações da turma pedida, com o lote da tela de cada uma, mesmo com a professora em duas turmas da escola
-     return this.#lidas(and(eq(atividadeAplicada.turmaId, turmaId), pagina === undefined ? undefined : lt(atividadeAplicada.id, pagina)))
+     return this.#lidas(and(pagina === undefined ? undefined : lt(atividadeAplicada.id, pagina)))
```

```mutacao
arquivo: apps/api/src/atividade/correcao/correcao.repository.ts
teste: apps/api/src/atividade/correcao/lote-da-tela.int.test.ts › o lote da tela é o da aplicação, e não o da turma: duas aplicações do 2ºB mostram cada uma o seu, pela correção e pela lista
-     const consulta = this.#lotes(and(eq(entrega.atividadeAplicadaId, atividadeAplicadaId), eq(entrega.id, idDoLoteDaTela(atividadeAplicada)))).limit(1)
+     const consulta = this.#lotes(and(eq(entrega.id, idDoLoteDaTela(atividadeAplicada)))).limit(1)
```

```mutacao
arquivo: apps/api/src/atividade/correcao/correcao.repository.ts
teste: apps/api/src/atividade/correcao/lote-da-tela.int.test.ts › com o aprovado e o recorrigido pendente, a correção e a lista mostram o pendente, mesmo com um rejeitado mais novo na aplicação
-     const consulta = this.#lotes(and(eq(entrega.atividadeAplicadaId, atividadeAplicadaId), eq(entrega.id, idDoLoteDaTela(atividadeAplicada)))).limit(1)
+     const consulta = this.#lotes(and(eq(entrega.atividadeAplicadaId, atividadeAplicadaId))).limit(1)
```

```mutacao
arquivo: packages/core/src/semana/semana.repository.ts
teste: apps/api/test/semana-itens.int.test.ts › correcao-e-atencao 2.0: com o aprovado e o recorrigido pendente na mesma semana, a Semana tem um item de correção por aplicação, o pendente, mesmo com um rejeitado mais novo; sem a regra seriam três
            // Um item por aplicação: o lote da tela (o pendente, senão o aprovado, senão o rejeitado mais novo), nunca o substituído, que o contrato do item não aceita.
-           eq(entrega.id, idDoLoteDaTela(atividadeAplicada)),
            naSemana(entrega.criadaEm, segunda, domingo),
```

```mutacao
arquivo: apps/api/src/governanca/governanca.repository.ts
teste: apps/api/src/governanca/governanca.int.test.ts › correcao-e-atencao 2.0: o lote substituído conta como aprovado por pessoa junto do que o substituiu, o rejeitado e o pendente não, e o recorrigido com substitui_id não conta como gerado pela IA
-         lotes: sql<number>`count(*) filter (where ${entrega.tipo} = 'lote_de_correcao' and ${entrega.substituiId} is null)::int`,
+         lotes: sql<number>`count(*) filter (where ${entrega.tipo} = 'lote_de_correcao')::int`,
```

```mutacao
arquivo: apps/api/src/governanca/governanca.repository.ts
teste: apps/api/src/governanca/governanca.int.test.ts › correcao-e-atencao 2.0: o lote substituído conta como aprovado por pessoa junto do que o substituiu, o rejeitado e o pendente não, e o recorrigido com substitui_id não conta como gerado pela IA
-         aprovadas: sql<number>`count(*) filter (where ${entrega.estado} in ('aprovada', 'substituida'))::int`,
+         aprovadas: sql<number>`count(*) filter (where ${entrega.estado} = 'aprovada')::int`,
```

```mutacao
arquivo: apps/api/src/governanca/governanca.repository.ts
teste: apps/api/src/governanca/governanca.int.test.ts › correcao-e-atencao 2.0: o lote substituído conta como aprovado por pessoa junto do que o substituiu, o rejeitado e o pendente não, e o recorrigido com substitui_id não conta como gerado pela IA
-         aprovadas: sql<number>`count(*) filter (where ${entrega.estado} in ('aprovada', 'substituida'))::int`,
+         aprovadas: sql<number>`count(*) filter (where ${entrega.estado} in ('aprovada', 'substituida', 'rejeitada'))::int`,
```

```mutacao
arquivo: apps/web/src/areas/coordenacao/governanca/textos-da-governanca.ts
teste: apps/web/src/areas/coordenacao/governanca/textos-da-governanca.test.ts › o estado do endereço vale só se for uma das opções do filtro: o `substituida`, que nenhuma opção marca, qualquer outro valor e "todos" são ignorados
falha: toBeUndefined()
-   return OPCOES_DO_ESTADO.map((opcao) => opcao.valor).find((estado): estado is EstadoDoFiltro => estado !== 'todos' && estado === valor)
+   return OPCOES_DO_ESTADO.map((opcao) => opcao.valor).find((estado): estado is EstadoDoFiltro => estado === valor)
```

```mutacao
arquivo: apps/web/src/areas/coordenacao/governanca/textos-da-governanca.ts
teste: apps/web/src/areas/coordenacao/governanca/textos-da-governanca.test.ts › o estado do endereço vale só se for uma das opções do filtro: o `substituida`, que nenhuma opção marca, qualquer outro valor e "todos" são ignorados
-   return OPCOES_DO_ESTADO.map((opcao) => opcao.valor).find((estado): estado is EstadoDoFiltro => estado !== 'todos' && estado === valor)
+   return OPCOES_DO_ESTADO.map((opcao) => opcao.valor).find((estado): estado is EstadoDoFiltro => estado !== 'todos')
```

```mutacao
arquivo: packages/shared/src/atividade/atividade-aplicada.ts
teste: packages/shared/src/atividade/correcao-e-atencao.test.ts › a correção e a lista da turma aceitam o lote pendente, aprovado e rejeitado, e recusam o `substituida`: a tela lê um lote por aplicação
-   entrega: z.strictObject({ id: z.uuid(), estado: z.enum(ESTADOS_DO_LOTE_DA_TELA) }).nullable(),
+   entrega: z.strictObject({ id: z.uuid(), estado: z.enum(['pendente', 'aprovada', 'rejeitada', 'substituida']) }).nullable(),
```

```mutacao
arquivo: packages/shared/src/atividade/correcao.ts
teste: packages/shared/src/atividade/correcao-e-atencao.test.ts › a correção e a lista da turma aceitam o lote pendente, aprovado e rejeitado, e recusam o `substituida`: a tela lê um lote por aplicação
-   entrega: z.strictObject({ id: z.uuid(), estado: z.enum(ESTADOS_DO_LOTE_DA_TELA) }),
+   entrega: z.strictObject({ id: z.uuid(), estado: z.enum(['pendente', 'aprovada', 'rejeitada', 'substituida']) }),
```

```mutacao
arquivo: packages/shared/src/assistente/entrega.ts
teste: packages/shared/src/atividade/correcao-e-atencao.test.ts › a correção e a lista da turma aceitam o lote pendente, aprovado e rejeitado, e recusam o `substituida`: a tela lê um lote por aplicação
- export const ESTADOS_DO_LOTE_DA_TELA = ['pendente', 'aprovada', 'rejeitada'] as const
+ export const ESTADOS_DO_LOTE_DA_TELA = ['pendente', 'aprovada', 'rejeitada', 'substituida'] as const
```

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| privacy-guardian (1ª) | O filtro da governança ignora `?estado=substituida` só na web; a API provavelmente ainda o aceita, e a próxima tarefa que mexer na rota deveria confirmar que a resposta é a mesma, sem campo a mais | Decisão de desenho do Validador sobre o filtro "Estado" (a divergência 3 desta tarefa, `techspec.md` §5.8 item 8). Mexe em rota e contrato, e nenhuma tarefa restante toca a rota da governança |
| tenancy-guardian (1ª), revisor-geral (1ª) | `consultaDaLista` ficou pública só para o `EXPLAIN` do teste: checar por lint ou knip que produção só a chama por `list` | Retro da funcionalidade (o revisor-geral pede o registro dela: superfície de produção moldada pelo teste, como `consultasDosItens`) |
| conformidade-reviewer (1ª) | Os números da governança podem não fechar entre si (o recorrigido sai de "Gerado por IA" e continua em "Esperando" e "Aprovado por gente"); falta uma linha de apoio nos cards (`Governanca.tsx:91-92`, `Painel.tsx:138-139`) | `TODO.md`, e levar ao Validador. É texto novo de tela, e a tarefa declara que não tem texto novo (autoconferência, item 2); nenhuma tarefa restante toca esses dois arquivos |
| conformidade-reviewer (1ª) | Quando a 5.0 gravar `substituida`, o Analista continua contando só `aprovada` (`analista.repository.ts:128`); convém um caso que prove que o substituído não entra em dobro nem some | Tarefa 5.0, subtarefa 5.4 (Testes): é a que passa a gravar `substituida` |
| infra-guardian (1ª) | Falta `EXPLAIN` da consulta da correção (`CorrecaoRepository.loteDaAplicacao`); o plano bom depende de o planejador empurrar a SubPlan para a condição do índice | Tarefa 5.0, 5.4: ela mexe em `correcao.repository.ts:133` e é quem depende do `for share` com a subconsulta. `loteDaAplicacao` não é público hoje, e expô-lo é mudança de superfície |
| infra-guardian (1ª) | `entrega_turma_idx` não tem `atividade_aplicada_id` nem `ano_letivo_id`; a subconsulta lê todos os lotes da turma e filtra depois. Índice `(escola_id, atividade_aplicada_id, id)` parcial em `tipo = 'lote_de_correcao'` | `TODO.md`: é migration, e o custo hoje é pequeno e já era assim antes. Reabrir quando o volume por turma crescer |
| infra-guardian (1ª) | Teste de concorrência entre abrir destaque e aprovar o recorrigido ao mesmo tempo, porque o lote da tela muda de id durante a espera | Tarefa 5.0, 5.4: a 2.0 só lê, e quem grava `substituida` e aprova o recorrigido é a 5.0 |
| revisor-geral (1ª) | A entrada `substituida` de `CONSULTAS_POR_ESTADO` (`apps/web/src/areas/coordenacao/governanca/api/governanca.ts:67`) virou código morto; tipar o `Record` com `EstadoDoFiltro` | `TODO.md`: o arquivo não é da tarefa (fora de "Arquivos previstos") e a mudança toca o tipo de `resumoPorEstadoQueryOptions`; nenhuma tarefa restante o toca |
| revisor-geral (1ª) | Com um lote substituído, o número "Aprovado por pessoa" fica maior que a lista do filtro "Aprovados" (`governanca.repository.ts:158`); o substituído só aparece em "Todos" | Validador, junto com a decisão da quinta opção do filtro: é o que a divergência 3 desta tarefa já deixa aberto (`techspec.md` §5.8 item 8) |
| tenancy-guardian (2ª), infra-guardian (2ª), test-engineer (2ª), revisor-geral (2ª) | `apps/api/test/atividade.fixture.ts:197-202`: `INSTANTE_BASE_DOS_LOTES` entrou entre o JSDoc de `idDeLoteNaPosicao` e a função, e o JSDoc passa a documentar a constante; subir a constante, com o comentário dela, para antes do bloco, e trocar "uma hora à frente de agora" por "do instante em que o módulo carrega" | `TODO.md`, dono: a tarefa que tocar `atividade.fixture.ts` (a 5.0 usa `semearLote`). Só comentário e posição de uma constante de teste, sem efeito no que o caso prova; aplicar agora caducaria o `test-engineer` e o `revisor-geral` de uma tarefa já aprovada |
| infra-guardian (2ª), test-engineer (2ª) | `apps/api/test/semana-itens.int.test.ts:462-466`: a regex `^\(id = \(SubPlan \d+\)\)$` depende de como o Postgres escreve a SubPlan no `EXPLAIN`; casar só `id = (SubPlan` ou aceitar também `(SubPlan n).col1` | `TODO.md`, dono: quem atualizar a imagem do Postgres do compose de teste. O portão desta tarefa saiu verde no Postgres 18 que o compose fixa, e a regex fica estreita de propósito (acusa o plano que deixa de usar a SubPlan) |
| conformidade-reviewer (2ª) | Na 5.0, o caso "desempenho e histórico contam a aplicação uma vez" deveria citar o Analista pelo nome (`analista.repository.ts:128`, que conta só `aprovada`) | Tarefa 5.0, 5.4 (Testes): é a mesma recomendação da rodada 1 sobre o Analista, agora com o ponto exato da tabela de testes da 5.0 (`5_task.md:48`) |
| revisor-geral (2ª) | O "Contexto necessário" do `2_task.md` cita `semana.repository.ts:233,267`, e essas linhas mudaram; citar a consulta pelo nome (`lotes`) | Recusada: o "Contexto necessário" aponta o código **de onde a tarefa partiu**, e a linha era a do código antes da tarefa; a linha antiga é a referência do que a tarefa mudou, e o nome da consulta já está no bloco de mutação da Semana |
| privacy-guardian (2ª) | A API ainda pode aceitar `?estado=substituida` na rota da governança; a próxima tarefa que mexer na rota confirma que a resposta é a mesma, sem campo a mais | Já está na tabela da rodada 1 (Validador, divergência 3); sem linha nova |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-12-01 22:15:45 | 2026-12-01 22:16:25 | `privacy-guardian` | 1 | APROVADO | ad65177eb9838a226 |
| 2026-12-01 22:15:39 | 2026-12-01 22:16:26 | `tenancy-guardian` | 1 | APROVADO | a80ee5a28d1313a20 |
| 2026-12-01 22:15:42 | 2026-12-01 22:16:49 | `conformidade-reviewer` | 1 | APROVADO | a64b1bb634c7c89ab |
| 2026-12-01 22:15:48 | 2026-12-01 22:17:24 | `infra-guardian` | 1 | APROVADO | a5e40b549d1ce50dd |
| 2026-12-01 22:15:55 | 2026-12-01 22:17:25 | `revisor-geral` | 1 | APROVADO | a2b25afacd4284535 |
| 2026-12-01 22:15:51 | 2026-12-01 22:19:24 | `test-engineer` | 1 | APROVADO | aae4517532d006947 |
| 2026-12-01 22:38:24 | 2026-12-01 22:38:42 | `tenancy-guardian` | 2 | APROVADO | a776ef2f139128396 |
| 2026-12-01 22:38:30 | 2026-12-01 22:38:48 | `conformidade-reviewer` | 2 | APROVADO | a9338b81ba42ad317 |
| 2026-12-01 22:38:36 | 2026-12-01 22:38:55 | `privacy-guardian` | 2 | APROVADO | ada0f4505a662c3c4 |
| 2026-12-01 22:38:55 | 2026-12-01 22:39:23 | `revisor-geral` | 2 | APROVADO | aa80cd8b8dd80e039 |
| 2026-12-01 22:38:42 | 2026-12-01 22:39:25 | `infra-guardian` | 2 | APROVADO | a5d6a2c16fc4faed7 |
| 2026-12-01 22:38:49 | 2026-12-01 22:39:39 | `test-engineer` | 2 | APROVADO | ad727a10e4dc34912 |
