# Tarefa 8.0 — Toda tarefa declara o limite da execução, e o gateway corta antes do passo

**Funcionalidade:** agentes · **Depende de:** nenhuma
**Subagentes obrigatórios:** `infra-guardian`, `tenancy-guardian`, `llm-integrator`
**Porte:** grande

## Objetivo

Toda `TaskDefinition` tem `limiteDaExecucao = { passos, custoMicros }`, e o gateway confere, antes de cada chamada que sai, se o
passo cabe no que a execução já gastou (lido do banco) mais o que gastou nesta volta mais o pior caso do passo, ao preço do modelo
que recebe. Não cabendo, a chamada não sai e o pedido termina em `LIMITE_DA_EXECUCAO`.

## Contexto necessário

- `techspec.md` §5 "Limite" itens 1, 2 e 3, §6 (a segunda frase), §7 (log), §11 (regra 30, item 8), §12
- `prd.md` RF1, RF2, RF3, RF4, §6 (as duas primeiras), §7 (o preço que muda)
- `cenarios.md` §1 (RF1, RF2 de unidade, RF3 do repository e do falso, RF4 de unidade), §3 (linha 2)
- `.claude/rules/30` (itens 4 e 8), `80` (item 4), `10` (item 3)
- Código: `packages/core/src/ia/llm-gateway.ts:607` (`chamarComDegrau`, as duas chamadas a `chamarContando` em `:620` e `:634`),
  `:553` (`devolverAVaga`); `packages/core/src/ia/task.ts:37`; `packages/core/src/ia/teto-de-entrada.ts` (o pior pedido);
  `packages/core/src/ia/consumo.ts` (`PRECO_DOS_MODELOS`, o custo); `apps/api/src/ia/consumo.repository.ts`;
  `apps/api/src/ia/ia.module.ts`, `ia-do-worker.module.ts`, `apps/api/test/fila-de-ia.fixture.ts` (onde o gateway é montado)
- Revisão da spec, rodada 4: decidir aqui se o corte soma em `tentativas` e em `descer('modelo_menor')`, e escrever no docblock

## Subtarefas

- [x] 8.1 — `limiteDaExecucao` obrigatório na `TaskDefinition`; os valores de cada tarefa, à mão, pelo pior caminho ao preço-teto
  (6 passos com degrau, 4 sem menor)
- [x] 8.2 — A porta `GastoDaExecucao` e o falso; `ConsumoRepository.daExecucao(execucaoId)` na escola do contexto; a fiação nos três
  lugares que montam o gateway
- [x] 8.3 — `conferirPasso` em `chamarComDegrau`, antes de cada `chamarContando` e fora do `try`; o corte devolve a vaga e lança
  `LLMError('LIMITE_DA_EXECUCAO')` sem `motivo`; a leitura que falha é `IA_INDISPONIVEL` com `ia.gasto.leitura_falhou`
- [x] 8.4 — `LIMITE_DA_EXECUCAO` em `ErrorCode` e em `MENSAGENS_DE_ERRO` ("Não deu para terminar este pedido. Tente de novo, com um
  pedido menor.")
- [x] 8.5 — O desvio da regra 30, item 8, em `docs/arquitetura.md` (camada de IA) e em `packages/core/src/ia/README.md`; `TODO.md`:
  rever os preços-teto com a F5c, e o limite com várias tarefas numa execução (F9)
- [x] 8.6 — Testes

## Arquivos previstos

| Arquivo | Novo ou alterado |
|---|---|
| `packages/core/src/ia/task.ts` | alterado |
| `packages/core/src/ia/tasks/*.ts` (as nove do catálogo: adaptar, classificar, objetiva, plano, rubrica, ferramenta, relatório, resumo, Tutor) | alterado |
| `packages/core/src/ia/tasks/tarefas.test.ts` | alterado |
| `packages/core/src/ia/limite-da-execucao.ts` | novo |
| `packages/core/src/ia/limite-da-execucao.test.ts` | novo |
| `packages/core/src/ia/llm-gateway.ts` | alterado |
| `packages/core/src/ia/llm-gateway.test.ts` | alterado |
| `packages/core/src/ia/errors.ts` | alterado |
| `packages/core/src/ia/README.md` | alterado |
| `packages/core/src/index.ts` | alterado |
| `packages/shared/src/errors/error-code.ts` | alterado |
| `packages/shared/src/errors/messages.ts` | alterado |
| `apps/api/src/ia/consumo.repository.ts` | alterado |
| `apps/api/src/ia/consumo.repository.int.test.ts` | novo |
| `apps/api/src/ia/ia.module.ts` | alterado |
| `apps/api/src/ia/ia-do-worker.module.ts` | alterado |
| `apps/api/test/fila-de-ia.fixture.ts` | alterado |
| `docs/arquitetura.md` | alterado |
| `TODO.md` | alterado |
| `packages/shared/src/tutor/passageiros.ts` (a lista `SEM_RESPOSTA_DO_TUTOR`; ordem da rodada 1) | alterado |
| `packages/shared/src/tutor/passageiros.test.ts` | alterado |
| `packages/shared/src/tutor/uso.ts` (só o comentário) | alterado |
| `packages/shared/src/index.ts` (o export da lista nova) | alterado |
| `apps/api/src/tutor/supervisao.repository.ts` | alterado |
| `apps/api/src/tutor/sem-resposta.int.test.ts` | alterado |

## Testes que provam a regra

| Cenário | Tipo | O que prova | O que distingue | Caso |
|---|---|---|---|---|
| `limiteDaExecucao` no catálogo | unidade | inteiros ≥ 1 | percorre o catálogo | `packages/core/src/ia/tasks/tarefas.test.ts` › declara o limite da execução: passos e custo são inteiros de ao menos 1 |
| tarefa sem limite | unidade | não compila | `@ts-expect-error` | `packages/core/src/ia/tasks/tarefas.test.ts` › a tarefa sem `limiteDaExecucao` não compila: o limite é obrigatório em defineTask |
| repetição inválida estoura o custo | unidade | uma chamada; soma ≤ limite | caberia em passos | `packages/core/src/ia/llm-gateway.test.ts` › a repetição por saída inválida que estoura o custo não sai |
| passos 2, principal fora, reserva | unidade | duas saem, a terceira não | passo em todo destino | `packages/core/src/ia/llm-gateway.test.ts` › passos 2, principal fora e reserva ligada: duas saem |
| passos 2, 429, menor inválido | unidade | duas chamadas, sem a repetição | o 429 é passo | `packages/core/src/ia/llm-gateway.test.ts` › passos 2, 429 no principal e o menor com saída inválida |
| 429, menor mais caro | unidade | o menor não sai | conferir a cada chamada | `packages/core/src/ia/llm-gateway.test.ts` › 429 no principal e o menor mais caro: o 429 deixa a linha |
| balde cheio, menor do balde caro | unidade | recusado pelo custo | caberia ao preço do principal | `packages/core/src/ia/llm-gateway.test.ts` › balde do principal cheio, menor do balde mais caro |
| reserva mais cara | unidade | corta | o principal caberia | `packages/core/src/ia/llm-gateway.test.ts` › a reserva mais cara que o principal corta onde o principal caberia |
| preço muda entre chamadas | unidade | preço vigente em cada passo | só não cabe no novo | `packages/core/src/ia/llm-gateway.test.ts` › o preço muda entre duas chamadas: cada passo é conferido pelo preço vigente nele |
| modelo sem preço | unidade | vale o preço-teto | caberia a zero | `packages/core/src/ia/llm-gateway.test.ts` › modelo sem preço na tabela: vale o preço-teto do perfil |
| corte no principal | unidade | sem linha do passo; vaga devolvida | | `packages/core/src/ia/llm-gateway.test.ts` › a repetição por saída inválida que estoura o custo não sai (`limite.acertos` `[120, 0]`, uma linha só) |
| corte no menor do 429 | unidade | idem; a vaga do principal fica | | `packages/core/src/ia/llm-gateway.test.ts` › 429 no principal e o menor mais caro: o 429 deixa a linha (`acertosPorModelo` só do menor) |
| corte no menor do balde | unidade | idem | | `packages/core/src/ia/llm-gateway.test.ts` › balde do principal cheio, menor do balde mais caro (`acertosPorModelo` só do menor, nenhuma chamada) |
| corte e `errosDaChamada` | unidade | não soma | | `packages/core/src/ia/llm-gateway.test.ts` › 429 no principal e o menor mais caro: o 429 deixa a linha (o contador só leva o 429, nunca o código do limite) |
| primeira já acima do custo | unidade | nada sai; linha sem tokens nem provedor | | `packages/core/src/ia/llm-gateway.test.ts` › primeira chamada já acima do custo, no lote |
| passos 3, 429 duas voltas, menor inválido | unidade | três chamadas, sem o segundo menor | `tentativas`, com ou sem +1 | `packages/core/src/ia/llm-gateway.test.ts` › passos 3, 429 nas duas voltas do principal e o menor da primeira com saída inválida |
| leitura do gasto lança | unidade | `IA_INDISPONIVEL`, sem chamada | pedido interativo | `packages/core/src/ia/llm-gateway.test.ts` › a leitura do gasto que lança: o pedido interativo termina `IA_INDISPONIVEL` |
| `daExecucao`: uma sem chamada, duas de custos X e Y | integração | `{ 2, X + Y }` | X ≠ Y | `apps/api/src/ia/consumo.repository.int.test.ts` › soma os passos e o custo das linhas da execução; e, no falso, `packages/core/src/ia/limite-da-execucao.test.ts` › soma `tentativas` e `custoMicros` da execução |
| custo anterior perto do limite | unidade | a primeira não sai | passos anteriores 0 | `packages/core/src/ia/llm-gateway.test.ts` › o gasto anterior da execução conta: a primeira chamada não sai |
| `daExecucao` de B no contexto A | integração | zero | com B no contexto, soma | `apps/api/src/ia/consumo.repository.int.test.ts` › a execução da escola B, lida no contexto da A, dá zero; no contexto da B, soma |
| fiação da bancada `FilaDeIa` (o `ia.module.ts` só declara o símbolo `GASTO_DA_EXECUCAO`) | integração | gasto gravado corta | falso de gasto zero reprova | `apps/api/src/ia/consumo.repository.int.test.ts` › seis passos gravados cortam a atividade (limite 6) |
| fiação do `ia-do-worker.module` | integração | idem | idem | `apps/api/src/ia/consumo.repository.int.test.ts` › seis passos gravados cortam a atividade no provedor do worker |
| fiação do Tutor (roda pelo mesmo gateway da bancada: o caso prova o limite de 4 passos) | integração | idem | idem | `apps/api/src/ia/consumo.repository.int.test.ts` › o Tutor (limite 4 passos) é cortado pelo gasto gravado |
| o corte do limite na supervisão do professor | integração | o aluno cuja única pergunta terminou `LIMITE_DA_EXECUCAO` aparece, `trocasHoje` 0 e `semRespostaHoje` 1 | a lista só com `PASSAGEIROS` o esconde | `apps/api/src/tutor/sem-resposta.int.test.ts` › o aluno cuja única pergunta terminou LIMITE_DA_EXECUCAO aparece no uso; e `packages/shared/src/tutor/passageiros.test.ts` › são os passageiros e o corte do limite da execução, e só ele a mais |
| regra fixa da D36, gasto no limite | unidade | sai: não é passo | | `packages/core/src/ia/llm-gateway.test.ts` › a regra fixa da D36 sai com o gasto no limite |
| pior caminho ao preço-teto | unidade | ≤ `custoMicros` | | `packages/core/src/ia/limite-da-execucao.test.ts` › o pior caminho ao preço-teto do perfil cabe no custo |
| `custoMicros` folgado | unidade | ≤ pior × 1,1 | | `packages/core/src/ia/limite-da-execucao.test.ts` › o pior caminho ao preço-teto do perfil cabe no custo, e o custo não passa do pior mais a margem |
| cada preço do perfil | unidade | pior caminho ≤ limite | | `packages/core/src/ia/limite-da-execucao.test.ts` › cada preço de PRECO_DOS_MODELOS fica dentro do preço-teto |
| `passos` por tarefa | unidade | 6 com menor; 4 sem | | `packages/core/src/ia/limite-da-execucao.test.ts` › os passos são 6 se o catálogo lhe dá o modelo menor e 4 se não |
| mensagem de `LIMITE_DA_EXECUCAO` | unidade | a do RF6, sem código | | `packages/core/src/ia/llm-gateway.test.ts` › o código novo tem a mensagem do RF6 |
| contadores no passo cortado | unidade | `tentativas` e degrau decididos | corte no menor | `packages/core/src/ia/llm-gateway.test.ts` › 429 no principal e o menor mais caro: o 429 deixa a linha (`tentativas` 1 no log e o degrau `modelo_menor` contado) |
| resposta não JSON ou truncada | unidade | conta passo e custo | | `packages/core/src/ia/llm-gateway.test.ts` › a resposta $caso conta passo e custo |
| log `ia.gasto.leitura_falhou` | unidade | só ids, tarefa, código | texto do pedido | `packages/core/src/ia/llm-gateway.test.ts` › a leitura do gasto que lança: o pedido interativo termina `IA_INDISPONIVEL` (o log não leva o tema nem a mensagem do banco) |
| não se aplica | — | concorrência: duas passadas da mesma execução ao mesmo tempo | | não se aplica nesta tarefa: o limite é do tipo "verifica e depois age", e as chamadas em andamento só viram linha no fim do pedido; o que impede duas passadas é a reentrega de `rodando` terminar `EXECUCAO_INTERROMPIDA` sem chamar o modelo (`techspec.md` §5, "Limite", item 5, já provado no `execucao-interrompida.int.test.ts`); a corrida com duas entregas em paralelo é o RF7 da 9.0 |

## Como testar

- Gateway: `packages/core/src/ia/llm-gateway.test.ts › degrau 2: passados os 8 s sem vaga, vai ao modelo menor do perfil…` e
  `› o modelo menor que falha: o consumo de \`falhou\` grava o menor…` (o falso, `InMemoryConsumo`, `precos` injetável); o 429 em
  `› a repetição do 429 espera o recuo da configuração…`.
- Pior pedido e catálogo: `packages/core/src/ia/teto-de-entrada.test.ts › o catálogo tem as tarefas do contrato, e nenhuma fica sem ser
  conferida`; `tarefas.test.ts › o DECLARADO tem uma linha por tarefa do catálogo…`.
- Repository e isolamento: no caso, todo id é da escola B, lido no contexto da A.
- Comando: `npx vitest run --project unidade packages/core/src/ia/llm-gateway.test.ts packages/core/src/ia/limite-da-execucao.test.ts`.
- Armadilhas: no degrau, só a vaga do menor volta; a do principal, cujo 429 saiu, fica. A linha sem chamada não conta passo.

## Autoconferência

As 13 perguntas do `task-template.md`, respondidas no plano.

## Fora do escopo desta tarefa

O processador, o lote, a classificação, o contador e a carga (9.0). A contagem na Operação (10.0). As mensagens nas telas (11.0).

## Divergências resolvidas nesta tarefa

| Divergência | Motivo | Onde está na spec (`techspec.md` §, id do `cenarios.md`, documento da seção 11) |
|---|---|---|
| Os custos do pior caminho são **R$ 3,42** na atividade e **R$ 40,04** no Analista (R$ 0,22 no Tutor, como estava), e não R$ 3,54 e R$ 40,16; o `custoMicros` de cada tarefa fica entre o pior caminho e esse valor mais 10% | a conta da spec supunha a correção com `maximoDeTokensDeSaida` tokens; a repetição de verdade leva a resposta anterior cortada em 6.000 caracteres (o teto de saída da tarefa em caracteres) e até oito problemas de 300 caracteres, que é o que `buildMensagens` monta | `techspec.md` §5, "Limite", item 1 (a linha dos reais) e o parágrafo "Ao implementar a 8.0", (a); `cenarios.md`: não descreve |
| "A cada preço de `PRECO_DOS_MODELOS` do perfil, o pior caminho ≤ limite" vale, até a F5c, como **cada vigência da tabela dentro do maior preço-teto entre os perfis** (R$ 10 e R$ 40 por milhão), e não por perfil | a tabela não diz a que perfil cada modelo serve (só o catálogo e a configuração dizem), e só há preços do falso; o mapa modelo → perfil nasce com os preços reais. Fica no `TODO.md` | `techspec.md` §5, "Limite", parágrafo "Ao implementar a 8.0", (c); `cenarios.md` §1, a linha do RF4 "Por tarefa: o pior caminho ao preço-teto…" (o teste mantém a frase "cada preço de `PRECO_DOS_MODELOS`") |
| O corte **não soma em `tentativas`**, e o degrau `modelo_menor` **fica contado** quando é o menor que o limite corta | decisão que a rodada 4 da revisão da spec mandou tomar aqui: `conferirPasso` vem antes de `gasto.tentativas += 1` (passo que não saiu não é tentativa, e a linha de consumo do pedido cortado leva 0, que `daExecucao` não conta como passo); a descida ao menor aconteceu, e a métrica mede a pressão sobre o principal | `techspec.md` §5, "Limite", parágrafo "Ao implementar a 8.0", (b); `cenarios.md` §1, as linhas do RF2 "passos 3" e "tentativas" (já pedem o caso) |
| `GastoDaExecucao` é **opcional** em `LLMGatewayDependencies` (como a `soberania`); sem ele vale só o gasto da volta | os ~35 lugares que montam o gateway em testes e ferramentas de medição não têm execução gravada; a fiação de produção é provada nos dois lugares que montam o gateway com o banco (a bancada `FilaDeIa`, que o `ia.module.ts` só nomeia com o símbolo `GASTO_DA_EXECUCAO`, e o provedor do módulo do worker), com o gasto gravado cortando o passo; o Tutor roda pelo mesmo gateway da bancada, e o caso dele prova o limite de 4 passos | `techspec.md` §5, "Limite", parágrafo "Ao implementar a 8.0", (d); `cenarios.md`: não descreve |
| O método da leitura é `readGastoAnterior`, e não `lerGastoAnterior` | a guarda `guardas/verbo-de-mercado` (D81) recusa o verbo técnico em português | `techspec.md` §5, "Limite", parágrafo "Ao implementar a 8.0", (e); `cenarios.md`: não descreve |
| Arquivos além dos previstos: `packages/core/src/ia/gasto-da-execucao.ts` (novo), `apps/api/src/ia/fila-de-ia.int.test.ts` (alterado) e o teste do `InMemoryConsumo` dentro de `limite-da-execucao.test.ts` | os tipos `LimiteDaExecucao`, `GastoAnterior` e `GastoDaExecucao` e a constante `SEM_GASTO_ANTERIOR` ficaram num arquivo sem importação: definidos em `limite-da-execucao.ts`, que lê `task.ts` e `consumo.ts`, fechavam um ciclo (`tools/guardas/camadas.test.ts`); o caso novo de `fila-de-ia.int.test.ts` prova o `destinoDaReserva` que o `forRoot` do worker passou a chamar (o limite de linhas do lint, `max-lines-per-function`) | `techspec.md` §5, "Limite", parágrafo "Ao implementar a 8.0", (e) e (g); `cenarios.md`: não descreve |
| O cenário "o pior caminho montado no falso (429 e menor nas duas voltas, depois a reserva) conclui, por tarefa" (`cenarios.md` §1, RF4) fica como teste de **unidade** em `limite-da-execucao.test.ts` (`LLMGateway` com adaptadores roteirizados e `InMemoryConsumo`), e não de integração | a 8.0 não tem arquivo de integração para ele (o `limite-da-execucao.int.test.ts` é da 9.0, com o processador); o que o cenário prova (cada tarefa conclui o pior caminho sem corte, com o gasto somado) não precisa do banco | `techspec.md` §5, "Limite", parágrafo "Ao implementar a 8.0", (g); `cenarios.md` §1, a linha do RF4 "O pior caminho montado no falso" |
| A pergunta do Tutor cortada por `LIMITE_DA_EXECUCAO` **conta como sem resposta** na supervisão do professor (`semRespostaHoje` e o filtro de `ultimasTrocas`), por uma lista nova, `SEM_RESPOSTA_DO_TUTOR = [...PASSAGEIROS, LIMITE_DA_EXECUCAO]`, e o código **não** entra em `PASSAGEIROS` | a ordem da rodada 1 (conformidade-reviewer): sem isso o aluno cuja pergunta foi cortada depois de a conversa dele ter ido ao modelo some da supervisão (regra 70, item 4; D8, D47); `PASSAGEIROS` decide o "Tentar de novo" da tela, e o corte do limite repete o mesmo corte | `techspec.md` §5, "Limite", parágrafo "Ao implementar a 8.0", (h); `cenarios.md`: não descreve |
| O que impede duas passadas simultâneas da mesma execução é a reentrega de `rodando` terminar `EXECUCAO_INTERROMPIDA`, e não o limite; a corrida com duas entregas em paralelo é o RF7 da 9.0 | o limite é "verifica e depois age"; a linha "não se aplica" da tabela de testes passou a dizer isto, e não "a leitura não grava" | `techspec.md` §5, "Limite", parágrafo "Ao implementar a 8.0", (i); `cenarios.md` §1, a linha do RF7 "Contador: duas entregas em paralelo" |

## Mutações

--faltando: 0 linhas (36 blocos, 2 motivos)

Cada bloco foi aplicado, com o teste isolado, e deu vermelho; as mutações dos testes de integração rodam no banco da bancada (`educa-teste`).

```mutacao
arquivo: apps/api/src/ia/consumo.repository.ts
teste: apps/api/src/ia/consumo.repository.int.test.ts › a execução da escola B, lida no contexto da A
-      .where(and(eq(consumoIa.escolaId, requireEscolaId()), eq(consumoIa.execucaoId, execucaoId)))
+      .where(and(eq(consumoIa.execucaoId, execucaoId)))
```

```mutacao
arquivo: apps/api/src/ia/consumo.repository.ts
teste: apps/api/src/ia/consumo.repository.int.test.ts › a execução sem linha não gastou nada
-      .where(and(eq(consumoIa.escolaId, requireEscolaId()), eq(consumoIa.execucaoId, execucaoId)))
+      .where(and(eq(consumoIa.escolaId, requireEscolaId())))
```

```mutacao
arquivo: apps/api/src/ia/consumo.repository.ts
teste: apps/api/src/ia/consumo.repository.int.test.ts › soma os passos e o custo das linhas da execução
-      .select({ passos: sql<string>`coalesce(sum(${consumoIa.tentativas}), 0)`, custoMicros: sql<string>`coalesce(sum(${consumoIa.custoMicros}), 0)` })
+      .select({ passos: sql<string>`coalesce(count(*), 0)`, custoMicros: sql<string>`coalesce(sum(${consumoIa.custoMicros}), 0)` })
```

```mutacao
arquivo: apps/api/src/ia/consumo.repository.ts
teste: apps/api/src/ia/consumo.repository.int.test.ts › soma os passos e o custo das linhas da execução
-      .select({ passos: sql<string>`coalesce(sum(${consumoIa.tentativas}), 0)`, custoMicros: sql<string>`coalesce(sum(${consumoIa.custoMicros}), 0)` })
+      .select({ passos: sql<string>`coalesce(sum(${consumoIa.tentativas}), 0)`, custoMicros: sql<string>`coalesce(max(${consumoIa.custoMicros}), 0)` })
```

```mutacao
arquivo: packages/core/src/ia/consumo.ts
teste: packages/core/src/ia/limite-da-execucao.test.ts › a execução da escola B, lida no contexto da A, dá zero; no contexto da B, soma
-    const daExecucao = this.registros.filter((registro) => registro.escolaId === escolaId && registro.execucaoId === execucaoId)
+    const daExecucao = this.registros.filter((registro) => registro.execucaoId === execucaoId)
```

```mutacao
arquivo: packages/core/src/ia/consumo.ts
teste: packages/core/src/ia/limite-da-execucao.test.ts › soma `tentativas` e `custoMicros` da execução
-    const daExecucao = this.registros.filter((registro) => registro.escolaId === escolaId && registro.execucaoId === execucaoId)
+    const daExecucao = this.registros.filter((registro) => registro.escolaId === escolaId)
```

```mutacao
arquivo: packages/core/src/ia/limite-da-execucao.ts
teste: packages/core/src/ia/limite-da-execucao.test.ts › os passos são 6 se o catálogo lhe dá o modelo menor e 4 se não
-  const voltasDoPrincipal = VOLTAS_POR_DESTINO * (TAREFAS_SEM_MODELO_MENOR.has(tarefa.nome) ? 1 : CHAMADAS_POR_VOLTA_COM_MENOR)
+  const voltasDoPrincipal = VOLTAS_POR_DESTINO * (TAREFAS_SEM_MODELO_MENOR.has(tarefa.nome) ? CHAMADAS_POR_VOLTA_COM_MENOR : 1)
```

```mutacao
arquivo: packages/core/src/ia/limite-da-execucao.ts
teste: packages/core/src/ia/limite-da-execucao.test.ts › os passos: o sexto cabe e o sétimo não
-  return anterior.passos + daVolta.passos + 1 <= limite.passos && anterior.custoMicros + daVolta.custoMicros + doPasso <= limite.custoMicros
+  return anterior.custoMicros + daVolta.custoMicros + doPasso <= limite.custoMicros
```

```mutacao
arquivo: packages/core/src/ia/limite-da-execucao.ts
teste: packages/core/src/ia/limite-da-execucao.test.ts › o custo: o que resta cabe até o último micro
-  return anterior.passos + daVolta.passos + 1 <= limite.passos && anterior.custoMicros + daVolta.custoMicros + doPasso <= limite.custoMicros
+  return anterior.passos + daVolta.passos + 1 <= limite.passos
```

```mutacao
arquivo: packages/core/src/ia/llm-gateway.ts
teste: packages/core/src/ia/llm-gateway.test.ts › a repetição por saída inválida que estoura o custo
-    if (gasto === undefined || pedido.execucaoId === undefined) return SEM_GASTO_ANTERIOR
+    if (pedido.execucaoId === undefined) return SEM_GASTO_ANTERIOR
```

```mutacao
arquivo: packages/core/src/ia/llm-gateway.ts
teste: packages/core/src/ia/llm-gateway.test.ts › o gasto lido é o da execução do pedido
-    if (gasto === undefined || pedido.execucaoId === undefined) return SEM_GASTO_ANTERIOR
+    if (gasto === undefined) return SEM_GASTO_ANTERIOR
```

```mutacao
arquivo: packages/core/src/ia/llm-gateway.ts
teste: packages/core/src/ia/llm-gateway.test.ts › balde do principal cheio, menor do balde mais caro
-    const modelo = vaga.modelo ?? alvo.adaptador.modeloDoPerfil(tarefa.perfil)
+    const modelo = alvo.adaptador.modeloDoPerfil(tarefa.perfil)
```

```mutacao
arquivo: packages/core/src/ia/llm-gateway.ts
teste: packages/core/src/ia/llm-gateway.test.ts › modelo sem preço na tabela: vale o preço-teto
-    const preco = precoDoModelo(chaveDoPreco(alvo.adaptador.identidade, modelo), this.relogio.agora(), this.dependencias.precos) ?? PRECO_TETO_POR_PERFIL[tarefa.perfil]
+    const preco = precoDoModelo(chaveDoPreco(alvo.adaptador.identidade, modelo), this.relogio.agora(), this.dependencias.precos) ?? { entradaMicrosPorMilTokens: 0, saidaMicrosPorMilTokens: 0 }
```

```mutacao
arquivo: packages/core/src/ia/llm-gateway.ts
teste: packages/core/src/ia/llm-gateway.test.ts › a repetição por saída inválida que estoura o custo
-    if (passoCabe({ limite: tarefa.limiteDaExecucao, anterior: gasto.anterior, daVolta, custoDoPasso: custoDoPasso(tarefa, tokensDoPedido(tarefa, entrada, correcao), preco) })) return
+    if (true || passoCabe({ limite: tarefa.limiteDaExecucao, anterior: gasto.anterior, daVolta, custoDoPasso: custoDoPasso(tarefa, tokensDoPedido(tarefa, entrada, correcao), preco) })) return
```

```mutacao
arquivo: packages/core/src/ia/llm-gateway.ts
teste: packages/core/src/ia/llm-gateway.test.ts › o gasto anterior da execução conta
-    if (passoCabe({ limite: tarefa.limiteDaExecucao, anterior: gasto.anterior, daVolta, custoDoPasso: custoDoPasso(tarefa, tokensDoPedido(tarefa, entrada, correcao), preco) })) return
+    if (passoCabe({ limite: tarefa.limiteDaExecucao, anterior: SEM_GASTO_ANTERIOR, daVolta, custoDoPasso: custoDoPasso(tarefa, tokensDoPedido(tarefa, entrada, correcao), preco) })) return
```

```mutacao
arquivo: packages/core/src/ia/llm-gateway.ts
teste: packages/core/src/ia/llm-gateway.test.ts › passos 2, 429 no principal e o menor com saída inválida
-    const daVolta = { passos: gasto.chamadas.length, custoMicros: gasto.chamadas.reduce((soma, chamada) => soma + chamada.custoMicros, 0) }
+    const daVolta = { passos: 0, custoMicros: gasto.chamadas.reduce((soma, chamada) => soma + chamada.custoMicros, 0) }
```

```mutacao
arquivo: packages/core/src/ia/llm-gateway.ts
teste: packages/core/src/ia/llm-gateway.test.ts › 429 no principal e o menor mais caro
-    const daVolta = { passos: gasto.chamadas.length, custoMicros: gasto.chamadas.reduce((soma, chamada) => soma + chamada.custoMicros, 0) }
+    const daVolta = { passos: gasto.chamadas.length, custoMicros: gasto.chamadas.reduce((soma, chamada) => soma, 0) }
```

```mutacao
arquivo: packages/core/src/ia/llm-gateway.ts
teste: packages/core/src/ia/llm-gateway.test.ts › a repetição por saída inválida que estoura o custo
-    await vaga.reserva?.acertar(0)
     throw new LLMError('LIMITE_DA_EXECUCAO')
```

```mutacao
arquivo: packages/core/src/ia/llm-gateway.ts
teste: packages/core/src/ia/llm-gateway.test.ts › primeira chamada já acima do custo
-    await this.conferirPasso(pedido, entrada, correcao, gasto, alvo, vaga)
-    gasto.tentativas += 1
+    gasto.tentativas += 1
+    await this.conferirPasso(pedido, entrada, correcao, gasto, alvo, vaga)
```

```mutacao
arquivo: packages/core/src/ia/llm-gateway.ts
teste: packages/core/src/ia/llm-gateway.test.ts › 429 no principal e o menor mais caro
-      await this.conferirPasso(pedido, entrada, correcao, gasto, alvo, menor)
```

```mutacao
arquivo: packages/core/src/ia/llm-gateway.ts
teste: packages/core/src/ia/llm-gateway.test.ts › primeira chamada já acima do custo
-    await this.conferirPasso(pedido, entrada, correcao, gasto, alvo, vaga)
     gasto.tentativas += 1
```

```mutacao
arquivo: packages/core/src/ia/llm-gateway.ts
teste: packages/core/src/ia/llm-gateway.test.ts › a regra fixa da D36 sai com o gasto no limite
-      anterior = await this.readGastoAnterior(pedido, inicio)
     }
+    anterior = await this.readGastoAnterior(pedido, inicio)
```

```mutacao
arquivo: packages/core/src/ia/llm-gateway.ts
teste: packages/core/src/ia/llm-gateway.test.ts › a leitura do gasto que lança
       this.avisar(pedido, 'IA_INDISPONIVEL', inicio, 0)
-      throw new LLMError('IA_INDISPONIVEL')
+      return SEM_GASTO_ANTERIOR
```

```mutacao
arquivo: packages/core/src/ia/tasks/gerar-atividade-objetiva.ts
teste: packages/core/src/ia/limite-da-execucao.test.ts › o pior caminho ao preço-teto do perfil cabe no custo
-  limiteDaExecucao: { passos: 6, custoMicros: 3_550_000 },
+  limiteDaExecucao: { passos: 6, custoMicros: 3_000_000 },
```

```mutacao
arquivo: packages/core/src/ia/tasks/turno-do-tutor.ts
teste: packages/core/src/ia/limite-da-execucao.test.ts › os passos são 6 se o catálogo
-  limiteDaExecucao: { passos: 4, custoMicros: 230_000 },
+  limiteDaExecucao: { passos: 6, custoMicros: 230_000 },
```

```mutacao
arquivo: packages/shared/src/errors/messages.ts
teste: packages/core/src/ia/llm-gateway.test.ts › o código novo tem a mensagem do RF6
-  LIMITE_DA_EXECUCAO: 'Não deu para terminar este pedido. Tente de novo, com um pedido menor.',
+  LIMITE_DA_EXECUCAO: 'Não deu para terminar este pedido. Tente de novo.',
```

```mutacao
arquivo: packages/core/src/error/domain.exception.ts
teste: packages/core/src/ia/llm-gateway.test.ts › o código novo tem a mensagem do RF6
-  LIMITE_DA_EXECUCAO: 422,
+  LIMITE_DA_EXECUCAO: 500,
```

```mutacao
arquivo: packages/core/src/ia/errors.ts
teste: packages/core/src/ia/llm-gateway.test.ts › o código novo tem a mensagem do RF6
-  ErrorCode.LIMITE_DA_EXECUCAO,
```

```mutacao
arquivo: apps/api/src/ia/ia-do-worker.module.ts
teste: apps/api/src/ia/consumo.repository.int.test.ts › seis passos gravados cortam a atividade no provedor do worker
-              gasto,
```

```mutacao
arquivo: apps/api/test/fila-de-ia.fixture.ts
teste: apps/api/src/ia/consumo.repository.int.test.ts › seis passos gravados cortam a atividade
-      gasto: new ConsumoRepository(this.banco),
```

```mutacao
arquivo: apps/api/src/ia/consumo.repository.ts
teste: apps/api/src/ia/consumo.repository.int.test.ts › soma os passos e o custo das linhas da execução
-    return { passos: Number(soma?.passos ?? 0), custoMicros: Number(soma?.custoMicros ?? 0) }
+    return { passos: Number(soma?.passos ?? 0), custoMicros: 0 }
```

```mutacao
arquivo: apps/api/src/ia/ia-do-worker.module.ts
teste: apps/api/src/ia/fila-de-ia.int.test.ts › monta o destino da reserva com o que o adaptador dela diz
-  return reserva === undefined ? null : { origem: reserva.origem, envio: reserva.envio, identidade: reserva.identidade, modeloDoPerfil: (perfil) => reserva.modeloDoPerfil(perfil) }
+  return null
```

Da ordem de correção da rodada 1 (item 1, a supervisão do professor conta o corte do limite):

```mutacao
arquivo: apps/api/src/tutor/supervisao.repository.ts
teste: apps/api/src/tutor/sem-resposta.int.test.ts › duas cortadas e uma respondida
-      .where(and(eq(execucaoAgente.escolaId, mensagemTutor.escolaId), eq(execucaoAgente.id, mensagemTutor.execucaoId), eq(execucaoAgente.estado, 'falhou'), inArray(execucaoAgente.erro, [...SEM_RESPOSTA_DO_TUTOR])))
+      .where(and(eq(execucaoAgente.escolaId, mensagemTutor.escolaId), eq(execucaoAgente.estado, 'falhou'), inArray(execucaoAgente.erro, [...SEM_RESPOSTA_DO_TUTOR])))
```

```mutacao
arquivo: apps/api/src/tutor/supervisao.repository.ts
teste: apps/api/src/tutor/sem-resposta.int.test.ts › nenhum outro código de erro conta
-      .where(and(eq(execucaoAgente.escolaId, mensagemTutor.escolaId), eq(execucaoAgente.id, mensagemTutor.execucaoId), eq(execucaoAgente.estado, 'falhou'), inArray(execucaoAgente.erro, [...SEM_RESPOSTA_DO_TUTOR])))
+      .where(and(eq(execucaoAgente.escolaId, mensagemTutor.escolaId), eq(execucaoAgente.id, mensagemTutor.execucaoId), eq(execucaoAgente.estado, 'falhou')))
```

```mutacao
arquivo: apps/api/src/tutor/supervisao.repository.ts
teste: apps/api/src/tutor/sem-resposta.int.test.ts › o aluno cuja única pergunta terminou LIMITE_DA_EXECUCAO aparece no uso
-      .where(and(eq(execucaoAgente.escolaId, mensagemTutor.escolaId), eq(execucaoAgente.id, mensagemTutor.execucaoId), eq(execucaoAgente.estado, 'falhou'), inArray(execucaoAgente.erro, [...SEM_RESPOSTA_DO_TUTOR])))
+      .where(and(eq(execucaoAgente.escolaId, mensagemTutor.escolaId), eq(execucaoAgente.id, mensagemTutor.execucaoId), eq(execucaoAgente.estado, 'falhou'), inArray(execucaoAgente.erro, [...SEM_RESPOSTA_DO_TUTOR.slice(0, -1)])))
```

```mutacao
arquivo: packages/shared/src/tutor/passageiros.ts
teste: packages/shared/src/tutor/passageiros.test.ts › são os passageiros e o corte do limite da execução
-export const SEM_RESPOSTA_DO_TUTOR: readonly ErrorCode[] = [...PASSAGEIROS, ErrorCode.LIMITE_DA_EXECUCAO]
+export const SEM_RESPOSTA_DO_TUTOR: readonly ErrorCode[] = [...PASSAGEIROS]
```

Dois termos da mesma linha de `#semResposta` ficam sem bloco, porque tirá-los não muda o resultado (foi aplicado, e o caso continuou verde): `eq(execucaoAgente.escolaId, mensagemTutor.escolaId)` (a subconsulta já se amarra pelo `id` da execução, que é UUID único; o termo é a cláusula de escola da regra 10, mantida de propósito, e o isolamento da leitura é provado pelo caso da escola B) e `eq(execucaoAgente.estado, 'falhou')` (toda execução com `erro` de `SEM_RESPOSTA_DO_TUTOR` já está `falhou`; o `erro` só é gravado na falha). São linhas que o item 1 só renomeou (`PASSAGEIROS` → `SEM_RESPOSTA_DO_TUTOR`).

`GASTO_DA_EXECUCAO` fora dos `exports` de `ia-do-worker.module.ts` (item 6) não tem comportamento a mutar: é a retirada de uma exportação que ninguém injeta.

Os dois `?? 0` da linha de `daExecucao` são a saída do tipo (`soma` é `T | undefined`): o `select` de agregado sem `group by` devolve sempre uma linha, e o `coalesce` do SQL já dá 0 para a execução sem linha. O bloco acima tira o custo e prova a soma; nenhum caminho produz o `?? 0`.
`destinoDaReserva` é a lógica do provider `DESTINO_DA_RESERVA` de antes, movida para uma função só para o `forRoot` caber no limite de linhas do lint (`max-lines-per-function`, 80); o comportamento é o mesmo, e o caso novo de `fila-de-ia.int.test.ts` a prova (antes não havia teste do módulo).

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| implementador (autoria) | rever os preços-teto (`PRECO_TETO_POR_PERFIL`) com os preços reais da F5c, e trocar a guarda "cada preço de `PRECO_DOS_MODELOS` dentro do teto" por um mapa modelo → perfil | `TODO.md`, seção "Da agentes, tarefa 8.0 (limite da execução), fora dela" (F5c) |
| implementador (autoria) | rever o `limiteDaExecucao` quando a F9 rodar várias tarefas numa execução | `TODO.md`, a mesma seção (F9) |
| tenancy-guardian (1ª) | `InMemoryConsumo.daExecucao` sem teste de unidade com duas escolas | Recusada: já existe. `packages/core/src/ia/limite-da-execucao.test.ts` › a execução da escola B, lida no contexto da A, dá zero; no contexto da B, soma, e a mutação do `consumo.ts` no documento a prova |
| privacy-guardian (1ª), revisor-geral (1ª) | guarda estática que exija `gasto` em todo `createLLMGateway` dentro de `apps/*/src` | `TODO.md`, seção "Da agentes, tarefa 8.0 (limite da execução), fora dela": guarda nova, fica para quem mexer no gateway de novo |
| infra-guardian (1ª) | histograma de duração e contador de falha da leitura do gasto, como `pedidosAcimaDoTeto` | `TODO.md`, mesma seção: a 9.1 mede só o corte (`ia.execucao.no_limite`) |
| infra-guardian (1ª) | a carga ainda não mede a consulta extra por turno | 9.5 (`infra/k6/justica-entre-escolas.js`, `FASE=sala` e `FASE=reserva`): o p95 do turno contra a medida de base |
| infra-guardian (1ª) | rollback depois da 8.0: o `execucaoResponseSchema` antigo recusa o código novo | 9.4 (`docs/runbook.md`, "Voltar o código depois da 9.0 (rollback)"); até lá, a branch não vai à produção entre a 8.0 e a 9.0 |
| infra-guardian (1ª), llm-integrator (1ª) | `PRECO_TETO_POR_PERFIL` sem verificar contra preço real; a premissa dos 300 caracteres por problema | já registradas: `TODO.md` (F5c) e `packages/core/src/ia/README.md` |
| llm-integrator (1ª) | o teto de R$ 41 por execução do resumo do Analista é oito vezes o de R$ 5 por aluno por mês (D39) | `TODO.md`, mesma seção: anexar a estimativa de execuções por escola por mês quando o Analista for ligado |
| conformidade-reviewer (1ª) | até a 11.0 a tela do Tutor mostraria "com um pedido menor": não liberar o Tutor a uma escola entre a 8.0 e a 11.0 | 11.0 (as mensagens nas telas); a liberação por escola é do Orquestrador, e vai no relatório da tarefa |
| tenancy-guardian (2ª) | dizer na seção "Mutações" que o termo de escola da linha de `#semResposta` é a segunda barreira da regra 10 e não sobra | Recusada: o docblock de `#semResposta` (`supervisao.repository.ts`) já diz que "as subconsultas se amarram à escola da linha de `mensagem_tutor`", e o isolamento da leitura tem caso próprio (`sem-resposta.int.test.ts`, a escola B com a professora da A) |
| infra-guardian (2ª) | a corrida com duas entregas é do RF7 da 9.0; duração e falha da leitura do gasto na 9.1; p95 do turno na 9.5; rollback na 9.4 | já registradas na ordem da rodada 1 (9.0, 9.1 e `TODO.md`, 9.5, 9.4); nada novo |
| llm-integrator (2ª) | nenhum teste fixa, do lado da tela, que o corte `LIMITE_DA_EXECUCAO` não oferece "Tentar de novo" | 11.0 (as mensagens nas telas); o lado do contrato já está em `passageiros.test.ts` |
| privacy-guardian (2ª) | o caso novo de `sem-resposta.int.test.ts` conferir também que o corpo da resposta não repete o texto da pergunta cortada | 9.0, o caso do Tutor no pior caminho de ponta a ponta (a linha "o mesmo, no turno do Tutor"): o mesmo caso pode conferir o corpo |
| test-engineer (2ª), conformidade-reviewer (2ª) | provar de ponta a ponta que o worker grava `execucao_agente.erro = 'LIMITE_DA_EXECUCAO'` quando o gateway corta o Tutor e que o aluno aparece em `/v1/tutor/uso` | 9.0 (`limite-da-execucao.int.test.ts`, com o processador): hoje a prova é em duas metades, o gateway corta em `consumo.repository.int.test.ts` e a leitura conta em `sem-resposta.int.test.ts` |
| test-engineer (2ª) | citar o nome inteiro do teste no primeiro bloco de mutação novo do `8_task.md` | Recusada: o portão aceitou o nome pelo prefixo e o bloco ficou vermelho pelo caso certo; o nome inteiro não muda o que a mutação prova |
| revisor-geral (2ª) | uma linha no `cenarios.md` §1 para a divergência (h): a pergunta cortada pelo limite conta em `semRespostaHoje` e o aluno aparece no uso | 9.0, que abre o `cenarios.md` §1 para o caso do Tutor de ponta a ponta (a mesma linha do item acima) |
| revisor-geral (2ª) | uma frase no docblock de `#semResposta` dizendo que código não passageiro, como `LIMITE_DA_EXECUCAO`, entra na contagem só por `SEM_RESPOSTA_DO_TUTOR` | `TODO.md`, seção "Da agentes, tarefa 8.0 (limite da execução), fora dela": quem acrescentar o próximo código de corte ao `ErrorCode` |
| conformidade-reviewer (2ª) | não liberar o Tutor a escola entre a 8.0 e a 11.0 (a mensagem "com um pedido menor" chegaria ao aluno sem o tratamento da tela) | 11.0; a liberação por escola é do Orquestrador, e vai no relatório da tarefa |
| implementador (autoria) | medir o tamanho real do problema de uma saída inválida (a premissa dos 300 caracteres por problema, na conta da correção do pior caminho) | `packages/core/src/ia/README.md` e o docblock de `custoDoPiorCaminho` a declaram não verificada; a F5c, com saída real de modelo, a mede |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-12-17 00:59:59 | 2026-12-17 01:00:23 | `tenancy-guardian` | 1 | APROVADO | ac38b6d3b7e7d1181 |
| 2026-12-17 01:00:16 | 2026-12-17 01:01:12 | `privacy-guardian` | 1 | APROVADO | a21d998ea5a4f2f13 |
| 2026-12-17 01:00:12 | 2026-12-17 01:01:19 | `revisor-geral` | 1 | APROVADO | a03e94f01b16bb2e5 |
| 2026-12-17 00:59:55 | 2026-12-17 01:02:01 | `infra-guardian` | 1 | APROVADO | a0da00da6787aeafb |
| 2026-12-17 01:00:20 | 2026-12-17 01:02:06 | `conformidade-reviewer` | 1 | REPROVADO | a663df072a4f53fea |
| 2026-12-17 01:00:07 | 2026-12-17 01:03:20 | `test-engineer` | 1 | APROVADO | a5bd0ac1d39095f35 |
| 2026-12-17 01:00:03 | 2026-12-17 01:03:30 | `llm-integrator` | 1 | APROVADO | af85a4caaf9bdf56c |
| 2026-12-17 01:30:54 | 2026-12-17 01:31:22 | `infra-guardian` | 2 | APROVADO | ac903f49b1f04f05a |
| 2026-12-17 01:31:03 | 2026-12-17 01:31:24 | `tenancy-guardian` | 2 | APROVADO | a040918b9fd9f29b0 |
| 2026-12-17 01:31:12 | 2026-12-17 01:31:29 | `llm-integrator` | 2 | APROVADO | ad791a68399ca595c |
| 2026-12-17 01:31:40 | 2026-12-17 01:32:09 | `privacy-guardian` | 2 | APROVADO | aad621be5bd6260cd |
| 2026-12-17 01:31:22 | 2026-12-17 01:32:13 | `test-engineer` | 2 | APROVADO | a375ea4489b2829b1 |
| 2026-12-17 01:31:31 | 2026-12-17 01:32:21 | `revisor-geral` | 2 | APROVADO | a1aaa696245da6671 |
| 2026-12-17 01:31:52 | 2026-12-17 01:32:36 | `conformidade-reviewer` | 2 | APROVADO | a03c16cfafce0b0e7 |
