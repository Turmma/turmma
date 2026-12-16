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

- [ ] 8.1 — `limiteDaExecucao` obrigatório na `TaskDefinition`; os valores de cada tarefa, à mão, pelo pior caminho ao preço-teto
  (6 passos com degrau, 4 sem menor)
- [ ] 8.2 — A porta `GastoDaExecucao` e o falso; `ConsumoRepository.daExecucao(execucaoId)` na escola do contexto; a fiação nos três
  lugares que montam o gateway
- [ ] 8.3 — `conferirPasso` em `chamarComDegrau`, antes de cada `chamarContando` e fora do `try`; o corte devolve a vaga e lança
  `LLMError('LIMITE_DA_EXECUCAO')` sem `motivo`; a leitura que falha é `IA_INDISPONIVEL` com `ia.gasto.leitura_falhou`
- [ ] 8.4 — `LIMITE_DA_EXECUCAO` em `ErrorCode` e em `MENSAGENS_DE_ERRO` ("Não deu para terminar este pedido. Tente de novo, com um
  pedido menor.")
- [ ] 8.5 — O desvio da regra 30, item 8, em `docs/arquitetura.md` (camada de IA) e em `packages/core/src/ia/README.md`; `TODO.md`:
  rever os preços-teto com a F5c, e o limite com várias tarefas numa execução (F9)
- [ ] 8.6 — Testes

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

## Testes que provam a regra

| Cenário | Tipo | O que prova | O que distingue | Caso |
|---|---|---|---|---|
| `limiteDaExecucao` no catálogo | unidade | inteiros ≥ 1 | percorre o catálogo | |
| tarefa sem limite | unidade | não compila | `@ts-expect-error` | |
| repetição inválida estoura o custo | unidade | uma chamada; soma ≤ limite | caberia em passos | |
| passos 2, principal fora, reserva | unidade | duas saem, a terceira não | passo em todo destino | |
| passos 2, 429, menor inválido | unidade | duas chamadas, sem a repetição | o 429 é passo | |
| 429, menor mais caro | unidade | o menor não sai | conferir a cada chamada | |
| balde cheio, menor do balde caro | unidade | recusado pelo custo | caberia ao preço do principal | |
| reserva mais cara | unidade | corta | o principal caberia | |
| preço muda entre chamadas | unidade | preço vigente em cada passo | só não cabe no novo | |
| modelo sem preço | unidade | vale o preço-teto | caberia a zero | |
| corte no principal | unidade | sem linha do passo; vaga devolvida | | |
| corte no menor do 429 | unidade | idem; a vaga do principal fica | | |
| corte no menor do balde | unidade | idem | | |
| corte e `errosDaChamada` | unidade | não soma | | |
| primeira já acima do custo | unidade | nada sai; linha sem tokens nem provedor | | |
| passos 3, 429 duas voltas, menor inválido | unidade | três chamadas, sem o segundo menor | `tentativas`, com ou sem +1 | |
| leitura do gasto lança | unidade | `IA_INDISPONIVEL`, sem chamada | pedido interativo | |
| `daExecucao`: uma sem chamada, duas de custos X e Y | integração | `{ 2, X + Y }` | X ≠ Y | |
| custo anterior perto do limite | unidade | a primeira não sai | passos anteriores 0 | |
| `daExecucao` de B no contexto A | integração | zero | com B no contexto, soma | |
| fiação do `ia.module` | integração | gasto gravado corta | falso de gasto zero reprova | |
| fiação do `ia-do-worker.module` | integração | idem | idem | |
| fiação do Tutor | integração | idem | idem | |
| regra fixa da D36, gasto no limite | unidade | sai: não é passo | | |
| pior caminho ao preço-teto | unidade | ≤ `custoMicros` | | |
| `custoMicros` folgado | unidade | ≤ pior × 1,1 | | |
| cada preço do perfil | unidade | pior caminho ≤ limite | | |
| `passos` por tarefa | unidade | 6 com menor; 4 sem | | |
| mensagem de `LIMITE_DA_EXECUCAO` | unidade | a do RF6, sem código | | |
| contadores no passo cortado | unidade | `tentativas` e degrau decididos | corte no menor | |
| resposta não JSON ou truncada | unidade | conta passo e custo | | |
| log `ia.gasto.leitura_falhou` | unidade | só ids, tarefa, código | texto do pedido | |
| não se aplica | — | concorrência: a leitura não grava | | |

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

Por quem implementa.

## Mutações

Por quem implementa.

## Recomendações sem aplicar

Por quem implementa.
