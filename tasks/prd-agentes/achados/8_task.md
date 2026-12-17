# Achados das revisões — `tasks/prd-agentes/8_task.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## tenancy-guardian · 1ª rodada · APROVADO · 2026-12-17 01:00:23 · `tasks/prd-agentes/8_task.md`

VEREDITO: APROVADO

Tabelas verificadas: nenhuma tabela nova e nenhuma migration nesta tarefa. A leitura nova usa `consumo_ia`, que já tem `escola_id`, ids UUID e a FK composta `(escola_id, execucao_id)` apontando para `execucao_agente`. O índice `consumo_ia_execucao_idx` em `(escola_id, execucao_id)` começa pelo escopo (`packages/core/src/db/schema/consumo-ia.ts:87`).

Queries verificadas:
- `ConsumoRepository.daExecucao` (`apps/api/src/ia/consumo.repository.ts:52-58`): filtra por `escolaId = requireEscolaId()` e `execucaoId`. A escola vem do contexto autenticado e não de parâmetro. Sem escola no contexto, lança antes de consultar. Um id de execução de outra escola devolve `{0, 0}`, igual a uma execução sem gasto, então a resposta não revela que o registro existe.
- `InMemoryConsumo.daExecucao` (`packages/core/src/ia/consumo.ts`): o falso filtra pela escola do contexto, como o repository.
- `LLMGateway.readGastoAnterior` (`packages/core/src/ia/llm-gateway.ts`): passa só o `execucaoId` do pedido montado no servidor. Nenhum endpoint novo e nenhum `escolaId` vindo de corpo ou de query string. O log `ia.gasto.leitura_falhou` leva só ids e código.
- A fiação está em `ia-do-worker.module.ts` (`GASTO_DA_EXECUCAO`) e em `fila-de-ia.fixture.ts`. Nenhum `@Unscoped()` novo. Nenhuma consulta da camada rede foi tocada.

Teste de isolamento: presente e efetivo. Em `apps/api/src/ia/consumo.repository.int.test.ts`, o caso "a execução da escola B, lida no contexto da A, dá zero" grava 2 passos e 2.000 micros na escola B. Sem a cláusula `eq(consumoIa.escolaId, ...)`, a leitura no contexto da escola A devolveria `{2, 2000}` e o teste quebraria. O caso "sem escola no contexto" prova que `requireEscolaId()` lança antes de consultar.

Bloqueantes: nenhum.

Recomendações:
- `InMemoryConsumo.daExecucao` não tem teste de unidade com duas escolas. Hoje só o falso de `llm-gateway.test.ts` (um stub próprio) exercita o gateway. Um caso com uma linha em `ESCOLA_B` lida no contexto de `ESCOLA_A` impede que o falso e o repository divirjam.

## privacy-guardian · 1ª rodada · APROVADO · 2026-12-17 01:01:12 · `tasks/prd-agentes/8_task.md`

VEREDITO: APROVADO

Campos pessoais tocados: nenhum. A tarefa não cria coluna nem migration. `ConsumoRepository.daExecucao` (`apps/api/src/ia/consumo.repository.ts:38`) lê só `sum(tentativas)` e `sum(custo_micros)` de `consumo_ia` e devolve `{ passos, custoMicros }`. Esses dois números são contagens operacionais e não dizem nada sobre pessoa.

Fora da tabela de dados do docs/lgpd.md: nada.

Autorização por objeto: ok.
- `daExecucao` filtra por `requireEscolaId()` do contexto e por `execucaoId`. O id de execução de outra escola devolve zero, a mesma resposta de uma execução sem linhas, então a leitura não confirma que o registro existe.
- O teste de isolamento é efetivo: `apps/api/src/ia/consumo.repository.int.test.ts`, caso "a execução da escola B, lida no contexto da A". Ele tem a linha na B, e a mutação que tira a cláusula de escola está registrada no `8_task.md`.
- O falso `InMemoryConsumo.daExecucao` (`packages/core/src/ia/consumo.ts:231`) tem o mesmo escopo.
- Nenhuma rota nova. `LIMITE_DA_EXECUCAO` só chega ao cliente pelo `GET /v1/execucoes/:id`, que já existia, como código e mensagem fixa.

Logs: limpos.
- O único log novo é `ia.gasto.leitura_falhou` (`packages/core/src/ia/llm-gateway.ts:338`). Ele leva `tipo`, `codigo`, `escolaId` e `execucaoId`. Não leva o pedido, a entrada nem a mensagem do erro do banco, porque o `catch` não captura o erro.
- O teste prova isso: a entrada traz o tema marcado, o erro do banco traz o mesmo texto, e o caso confere que nenhum dos dois aparece no log (`packages/core/src/ia/llm-gateway.test.ts`, "a leitura do gasto que lança").
- O corte reaproveita o `ia.geracao.falhou` de `avisar`, que só leva ids.

Auditoria: não se aplica. A tarefa não lê dado de aluno por coordenação ou rede, não exporta, não altera nota nem permissão e não aprova saída de IA.

Envio externo: nenhum envio novo, e o rastro de para onde o dado foi continua íntegro.
- O corte acontece antes de `chamarContando` e fora do `try`, então o passo cortado não sai do sistema.
- As chamadas que saíram antes do corte continuam gravando a linha delas em `consumo_ia`, com provedor e envio, pelo `catch` de `generate` (`llm-gateway.ts:384`).
- O corte na primeira chamada grava a linha com `SEM_ENVIO_EXTERNO` e `tentativas` 0 (`llm-gateway.ts:879`). O arquivo do titular, portanto, não diz que algo foi enviado quando nada foi.
- A falha na leitura do gasto termina em `IA_INDISPONIVEL` sem chamada nenhuma.
- O registro em `ExecucaoAgente` segue o caminho que já existia: o worker grava o código em `execucao_agente.erro`.

Seed/fixture: sintético. Os testes novos usam ids gerados com `randomUUID`, tema "estequiometria", modelo `falso-deterministico` e as entradas de `__fixtures__/inputs`. Nenhum nome, matrícula ou conteúdo real.

Pergunta de fechamento: o código responde. Cada chamada que saiu continua com a sua linha em `consumo_ia`, com o provedor e a execução, e o corte não apaga nem falsifica nenhuma delas.

Conferido nesta rodada: `npx vitest run --project unidade packages/core/src/ia/llm-gateway.test.ts packages/core/src/ia/limite-da-execucao.test.ts` passou, com 265 testes. Os testes de integração de `consumo.repository.int.test.ts` eu só li, não rodei.

Bloqueantes: nenhum.

Recomendações:
- O `GastoDaExecucao` é opcional em `LLMGatewayDependencies`, e a divergência está registrada no `8_task.md`. Hoje quem garante que a produção o recebe são os testes de fiação. Uma guarda estática que exija `gasto` em todo `createLLMGateway` dentro de `apps/*/src` evitaria que um quarto lugar de montagem nasça sem ele. Isso é robustez do limite, não privacidade.

## revisor-geral · 1ª rodada · APROVADO · 2026-12-17 01:01:19 · `tasks/prd-agentes/8_task.md`

VEREDITO: APROVADO

Escopo: respeitado. As subtarefas 8.1 a 8.6 estão feitas. O processador, o lote, a classificação, o contador e as telas (9.0, 10.0 e 11.0) ficaram de fora.

Aderência à Tech Spec: ok. As sete divergências, de (a) a (g), estão na tabela do `8_task.md`, no parágrafo "Ao implementar a 8.0" da `techspec.md` §5 e, onde o cenário é afetado, nas duas linhas do RF4 do `cenarios.md`. A decisão da rodada 4 (o corte não soma em `tentativas` e o degrau `modelo_menor` fica contado) está escrita no docblock de `conferirPasso`.

Portão local: carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo).

Bloqueantes: nenhum.

Conferi três pontos de risco no código:
- **Passos lidos do banco e passos desta volta:** contam a mesma coisa. Cada linha de chamada grava `tentativas: 1` (`llm-gateway.ts:892`) e a linha sem chamada grava 0 (`:879`). Por isso `sum(tentativas)` de `daExecucao` equivale a `gasto.chamadas.length`, mesmo no degrau 429 mais menor, em que `gasto.tentativas` sobe uma vez só.
- **Vaga devolvida no corte:** é a do passo cortado. No corte do menor volta só a vaga do menor, e a do principal, cujo 429 saiu, fica.
- **O corte no lote:** grava a linha e não adia, porque `LIMITE_DA_EXECUCAO` não é `semEnvio` (`llm-gateway.ts:382-385`).

Recomendações:
1. **`TODO.md`, item da F5c:** ainda cita "R$ 0,22, R$ 3,54, R$ 40,16" como os números da Tech Spec §5. A spec agora diz R$ 3,42 e R$ 40,04. Trocar os números.
2. **Docblock de `conferirPasso`** (`packages/core/src/ia/llm-gateway.ts:688-689`): diz que "a linha de consumo do pedido cortado leva `tentativas` 0". Isso só vale quando nada saiu antes. Se chamadas saíram, ficam só as linhas delas, cada uma com 1, e o corte não deixa linha própria. Ajustar a frase para não sugerir uma linha extra.
3. **`apps/api/src/ia/consumo.repository.int.test.ts`, describe "a fiação do `ia.module`":** o caso prova a bancada `FilaDeIa`, não o `ia.module.ts`, que só declara o símbolo. Na verdade o Tutor também roda pela bancada. Renomear para "a bancada `FilaDeIa`", como diz a (d) da Tech Spec, e trocar o nome também na tabela de testes do `8_task.md`.
4. **`GASTO_DA_EXECUCAO` exportado em `apps/api/src/ia/ia-do-worker.module.ts`:** nenhum módulo o injeta além da fábrica do próprio gateway. Ou sai do `exports`, ou a 9.0 justifica o uso.
5. **`GastoDaExecucao` opcional em `LLMGatewayDependencies`:** a divergência está registrada. Mas o gateway montado sem a porta desliga em silêncio a leitura do gasto anterior. Vale uma guarda que exija `gasto` em todo `createLLMGateway` dentro de `apps/*/src`, como já se faz para outras portas. Fica para quem mexer no gateway de novo.

Arquivos relevantes:
- `packages/core/src/ia/llm-gateway.ts`
- `packages/core/src/ia/limite-da-execucao.ts`
- `packages/core/src/ia/gasto-da-execucao.ts`
- `apps/api/src/ia/consumo.repository.ts`
- `apps/api/src/ia/consumo.repository.int.test.ts`
- `TODO.md`

## infra-guardian · 1ª rodada · APROVADO · 2026-12-17 01:02:01 · `tasks/prd-agentes/8_task.md`

VEREDITO: APROVADO
Caminho quente tocado: tutor | IA | fila
Rate limit: ok
Fila e prioridade: ok
Concorrência: protegida
Índice e paginação: ok
Degradação de IA: ok
Migration: não se aplica
Métrica e alerta: ok
Bloqueantes: nenhum

**Por que cada item passa**

- **Rate limit:** a tarefa não cria rota nem limite. O freio por aluno e o pacote por turma continuam antes da leitura nova, em `exigirOrcamento`.
- **Fila e prioridade:** `ConsumoRepository.daExecucao` é uma leitura agregada, feita uma vez por pedido. Roda no worker, depois do orçamento e antes de reservar vaga de tokens, então nada fica preso durante a leitura.
  - No lote, o corte cai em `marcarFalhou`, definitivo: `adiavelNoLote` em `apps/api/src/ia/execucao.processor.ts:338` só adia `IA_INDISPONIVEL`. O job não fica voltando.
  - A leitura que falha devolve `IA_INDISPONIVEL` sem `motivo`. O lote é adiado sem gastar tentativa, e a pergunta do Tutor termina com o erro tipado.
- **Concorrência:** a leitura não grava. Duas entregas da mesma execução não rodam juntas, porque `marcarRodando` é um `update` condicional. Cada execução faz um `ia.generate` só (`apps/api/src/ia/execucao-command.ts:106`). Cada turno do Tutor é uma execução nova. Não há "busca, verifica, grava" entre processos.
- **Índice:** a consulta é de uma tabela só e usa o índice parcial `consumo_ia_execucao_idx (escola_id, execucao_id)`. Medi no banco da bancada `educa-teste-3`, com plano genérico (`force_generic_plan`) e `enable_seqscan=off`: deu `Index Scan using consumo_ia_execucao_idx`, condição `escola_id = $1 AND execucao_id = $2`. Como não há junção, não depende da estimativa do planejador para escola nova. O prazo da consulta (`statement_timeout`) vem do pool da aplicação (`packages/core/src/db/database.ts:66`).
- **Degradação de IA:**
  - O corte acontece fora do `try` de `chamarContando`, então não dispara a reserva nem o degrau do menor, e não soma em `errosDaChamada`.
  - A vaga volta com `acertar(0)`; no degrau do 429, volta só a vaga do menor.
  - A regra fixa da D36 não lê o gasto e sai mesmo com o gasto no limite.
  - `LIMITE_DA_EXECUCAO` tem mensagem em `MENSAGENS_DE_ERRO`, e `execucaoResponseSchema` aceita o código porque `erro` é `z.enum(ErrorCode)`.
- **Teste:** os casos novos usam o adaptador roteirizado, o falso e `InMemoryConsumo`. Nenhum chama provedor pago.

**Recomendações**

1. A leitura do gasto, nova em todo turno do Tutor, não tem métrica própria. A falha só gera o log `ia.gasto.leitura_falhou`, e a latência só aparece dentro da duração do pedido. Vale um histograma de duração e um contador de falha, como `pedidosAcimaDoTeto` já faz em `packages/core/src/ia/llm-gateway.ts:143`. O contador do corte, `ia.execucao.no_limite`, é da 9.1.
2. O cenário de carga ainda não mede a consulta extra por turno. A 9.5 (`infra/k6/justica-entre-escolas.js`, `FASE=sala` e `FASE=reserva`) precisa comparar o p95 do turno com a medida de base, para fechar o item 11 no caminho quente.
3. Rollback: depois desta tarefa, o worker já grava `execucao_agente.erro = 'LIMITE_DA_EXECUCAO'`. Se o código voltar para a versão anterior, o `execucaoResponseSchema` antigo recusa o código e `GET /v1/execucoes/:id` dessa execução quebra. A 9.4 escreve isso no runbook. Até lá, a branch não deve ir para produção entre a 8.0 e a 9.0.
4. `PRECO_TETO_POR_PERFIL` não foi verificado contra preço real de provedor. Se a F5c trouxer modelo acima do teto, o pior caminho legítimo passa a ser cortado. O guarda "cada preço de `PRECO_DOS_MODELOS` dentro do teto" segura isso, mas a revisão com a F5c, já anotada no `TODO.md`, precisa acontecer antes do modelo real entrar.

Arquivos que conferi:
- `packages/core/src/ia/llm-gateway.ts`
- `packages/core/src/ia/limite-da-execucao.ts`
- `apps/api/src/ia/consumo.repository.ts`
- `apps/api/src/ia/ia-do-worker.module.ts`
- `apps/api/src/ia/execucao.processor.ts`

## conformidade-reviewer · 1ª rodada · REPROVADO · 2026-12-17 01:02:06 · `tasks/prd-agentes/8_task.md`

VEREDITO: REPROVADO

Caminhos de escrita em Nota: nenhum nesta tarefa. A tarefa não mexe em `Nota`, em `Correcao` nem em migration. Todos com autor humano? Sim, nada mudou.

Decisão autônoma sobre aluno: ausente.

Aprovação registrada: ok. O fluxo de entrega e a exceção do Tutor (D47) não mudaram. O corte não grava saída nenhuma.

Supervisão do tutor: lacuna em `apps/api/src/tutor/supervisao.repository.ts:222-227` e `:273`, junto com `packages/shared/src/tutor/passageiros.ts:13-23`.

Autonomia declarada e visível: sim. Nada mudou aqui.

Bloqueantes:

1. **Quando o novo limite corta um turno do Tutor, a pergunta some da supervisão do professor (regra 70, item 4; D8, D47).**
   - **O que acontece.** A tarefa liga o limite ao Tutor em produção: `ia-do-worker.module.ts` entrega o gasto ao gateway, e `consumo.repository.int.test.ts:150` prova que "o Tutor (limite 4 passos) é cortado pelo gasto gravado". Quando o passo não cabe, `llm-gateway.ts:698` lança `LLMError('LIMITE_DA_EXECUCAO')`. Esse erro é uma `DomainException`, então `execucao.processor.ts:350` já grava `falhou` com o erro `LIMITE_DA_EXECUCAO`. A pergunta do aluno já estava gravada antes, em `tutor.service.ts:135`.
   - **Por que o professor não vê.** O código não está em `PASSAGEIROS`. Por isso `#semResposta` (`supervisao.repository.ts:226`) não pega essa pergunta, e o filtro de `ultimasTrocas` (`:273`, "não falhou, ou ficou sem resposta") também a deixa de fora.
   - **O resultado.** O aluno perguntou, e até três chamadas com a conversa dele já tinham ido ao modelo. Mesmo assim, se essa for a única pergunta dele, ele não aparece em `GET /v1/tutor/uso`, e a pergunta não entra em `semRespostaHoje`. É uso do Tutor que o professor não consegue ver.
   - **O teste trava esse comportamento.** Em `apps/api/src/tutor/sem-resposta.int.test.ts:221-228`, o caso "nenhum outro código de erro conta" percorre `Object.values(ErrorCode)`. Ele agora afirma que a pergunta cortada pelo limite não conta.
   - **O corte é alcançável.** Há três caminhos: a reentrega (D49, ao menos uma vez), que lê o gasto anterior; a reserva mais cara; e o preço que muda entre duas chamadas. Os três estão nos testes da própria tarefa.
   - **Nenhuma tarefa da spec cobre isto.** A 9.0 cuida da gravação, e a 11.0 só da tela do aluno.
   - **Correção exigida, em três partes.**
     - Fazer o critério de "sem resposta" da supervisão contar `LIMITE_DA_EXECUCAO`. Uma lista própria, por exemplo `SEM_RESPOSTA_DO_TUTOR = [...PASSAGEIROS, LIMITE_DA_EXECUCAO]` em `packages/shared`, usada em `#semResposta`, evita mudar `aparenciaDaFalha` da ferramenta. A outra saída é entrar em `PASSAGEIROS`, com a consequência na tela registrada. O freio e o pacote continuam sem contar a pergunta (PRD RF6).
     - Escrever em `sem-resposta.int.test.ts` o caso "aluno cuja única pergunta terminou `LIMITE_DA_EXECUCAO` aparece em `/tutor/uso` com `trocasHoje: 0` e `semRespostaHoje: 1`", e ajustar o caso "nenhum outro código".
     - Registrar a decisão no `techspec.md` §5 "Limite".

Recomendações:

- O docblock de `passageiros.ts` diz que "código novo de IA entra nesta lista junto do `ErrorCode`". A 8.0 acrescentou o código e não o pôs na lista. Seja qual for a escolha da correção acima, deixe escrito ali por que `LIMITE_DA_EXECUCAO` fica fora dela.
- Até a 11.0 entrar, a tela do Tutor mostraria ao aluno, pelo ramo `explicada` de `apps/web/src/areas/aluno/tutor.ts:120`, a mensagem do catálogo, "Tente de novo, com um pedido menor." A 11.0 já resolve isso. Só convém não liberar o Tutor a uma escola entre a 8.0 e a 11.0.
- Nas outras tarefas (`relatorio-da-correcao`, `resumo-do-analista`, `adaptar-atividade`), só entrou o `limiteDaExecucao` numérico. Não há mudança de prompt nem de saída, então D46, D55, regra 70 itens 8 e 9 e `docs/regulacao.md` não são afetados.

## test-engineer · 1ª rodada · APROVADO · 2026-12-17 01:03:20 · `tasks/prd-agentes/8_task.md`

VEREDITO: APROVADO

**Cenários exigidos:** os do `cenarios.md` §1 que são desta tarefa e a linha 2 do §3:
- **RF1:** limite declarado, inteiro e ao menos 1, em cada tarefa; a tarefa sem limite não compila.
- **RF2, de unidade:**
  - repetição que estoura o custo;
  - passos 2 com a reserva;
  - passos 2 com 429 e o menor com saída inválida;
  - passos 3 com 429 nas duas voltas;
  - menor mais caro no 429;
  - menor do balde cheio mais caro;
  - reserva mais cara;
  - preço que muda entre duas chamadas;
  - modelo sem preço;
  - o corte em cada saída (sem linha, vaga devolvida, `errosDaChamada` sem somar);
  - primeira chamada já acima do custo;
  - leitura do gasto que lança, num pedido interativo.
- **RF3:** `daExecucao` no repository e no falso; custo anterior a menos de um passo do limite.
- **RF4, de unidade:** o pior caminho ao preço-teto cabe no limite com no máximo 10% de folga; cada preço da tabela; 6 ou 4 passos; o pior caminho montado no falso, por tarefa.
- **Isolamento (§3):** `daExecucao` de uma execução da escola B, lida no contexto da A, dá zero.
- **Fiação:** nos lugares que montam o gateway.

**Cobertos:** cada uma das 33 linhas da tabela "Testes que provam a regra" tem o seu caso, com o nome citado.
- As linhas que dividem um caso (corte no principal, corte no menor do 429, `errosDaChamada`, contadores no passo cortado, log da leitura que falha) têm a asserção própria dentro dele: `limite.acertos` `[120, 0]`, `acertosPorModelo`, os pontos de `errosDaChamadaDeIa`, `tentativas` no log e o degrau `modelo_menor`, a linha exata do log sem o tema e sem a mensagem do banco.
- Os 32 blocos de mutação conferem com o `git diff`. Cada cláusula nova tem o seu bloco: as duas condições de `readGastoAnterior`, os dois termos de `passoCabe`, `vaga.modelo ??`, o preço-teto como reserva, `daVolta.passos` e `daVolta.custoMicros`, `acertar(0)`, a ordem entre a conferência e `tentativas += 1`, a conferência do menor, a leitura fora do bloco da regra fixa, a falha da leitura, os dois termos do `where` do repository e do falso, o `sum` contra `count(*)` e `max`, e a fiação no worker e na bancada.
- Não há `.skip`, `.only`, teste comentado nem chamada a provedor pago: só `ScriptedAdapter`, `FakeAdapter` e preços de teste. O prazo do balde cheio usa relógio falso (`vi.useFakeTimers`).
- Uma sonda em `/tmp/claude-1000/s/486554508614/scratchpad/test-engineer-r1/sonda-ts/` confirmou que o `@ts-expect-error` de `tarefas.test.ts:206` erra pelo motivo certo. A tarefa com todos os campos, atribuída a `TaskDefinition<unknown, unknown>`, compila; sem `limiteDaExecucao`, o tsc reclama justamente do campo faltando (TS2379).
- Rodei os testes:
  - `llm-gateway.test.ts`, `limite-da-execucao.test.ts` e `tarefas.test.ts`: 356 passaram;
  - `consumo.repository.int.test.ts`: 8 passaram, no banco da bancada.

**Bloqueantes:** nenhum.

**Recomendações:**
1. **"Fiação do Tutor" e "fiação do `ia.module`" estão com o nome errado.** Em `apps/*/src`, o único lugar que monta o gateway é `ia-do-worker.module.ts:110`; o `ia.module.ts` só declara o símbolo. Os casos de `apps/api/src/ia/consumo.repository.int.test.ts:128-155` usam o gateway que a bancada monta (`fila.falso()`). O teste do Tutor prova o limite de 4 passos dele sobre esse gateway, e não uma montagem própria do Tutor. Vale corrigir o texto da divergência (d), em `techspec.md` §5 e no `8_task.md`: "três lugares" são, na verdade, a bancada e o worker.
2. **A justificativa "não se aplica: a leitura não grava" da concorrência é fraca** (`8_task.md:99`). O limite é do tipo "verifica e depois age", e as chamadas em andamento só viram linha no fim do pedido. O que impede duas passadas simultâneas da mesma execução é a reentrega de `rodando` terminar `EXECUCAO_INTERROMPIDA` sem chamar o modelo (`techspec.md` §5, item 5). A linha deveria citar isso. A corrida com duas entregas em paralelo fica para o RF7 da 9.0.
3. **O teste do pior caminho no falso não exercita o lado do custo** (`packages/core/src/ia/limite-da-execucao.test.ts:118`). A resposta inválida (`'{"campo":['`) é curta, então a correção de verdade fica muito abaixo do teto. A asserção de custo passa com folga, e o lado do custo só é guardado pela conta pura de `custoDoPiorCaminho`. Uma resposta inválida de `maximoDeTokensDeSaida × 4` caracteres faria o gateway percorrer o pior custo de fato.
4. **`fila: 'interativa' as never`** (`packages/core/src/ia/llm-gateway.test.ts`, caso "a leitura do gasto que lança"): `'interativa'` é um valor válido de `FilaDeTokens`. Basta aceitar a fila no tipo de `pedidoCom`, em vez de usar o cast.
5. **Linha que não faz nada** no caso "o preço muda entre duas chamadas": `agora = new Date('2026-10-05T13:00:00Z')`, antes do `semMudar`, não tem efeito, porque o segundo `montar` recebe um relógio fixo próprio. Pode sair.

## llm-integrator · 1ª rodada · APROVADO · 2026-12-17 01:03:30 · `tasks/prd-agentes/8_task.md`

VEREDITO: APROVADO

Perfis usados: nenhum perfil novo, e a tarefa não adiciona chamada de modelo. O limite vale para o catálogo existente: `rapido` em propor-ferramenta, relatório da correção, Tutor e classificação (a confirmar). `padrao` e `complexo` nos outros. Conferi o preço-teto no código (`PRECO_TETO_POR_PERFIL`) e os números de `limiteDaExecucao` em cada tarefa. Não reabri a escolha de perfil, que não mudou nesta tarefa.

Custo estimado por professor/mês: esta tarefa não cria chamadas, então não há custo novo por professor. Ela fixa o teto por execução, no pior caminho (duas voltas com 429, o modelo menor e a reserva), aos preços-teto de R$ 2 e R$ 8 por milhão no `rapido` e de R$ 10 e R$ 40 nos outros. Esses preços não são de provedor (a revisão fica com a F5c). Tetos por execução:

| Tarefa | Teto por execução |
|---|---|
| Tutor | R$ 0,23 |
| relatório da correção | R$ 0,18 |
| propor ferramenta | R$ 0,28 |
| classificação | R$ 1,05 |
| rubrica | R$ 1,55 |
| plano de aula e adaptação | R$ 3,00 |
| atividade objetiva | R$ 3,55 |
| resumo do Analista | R$ 41,00 |

O custo real fica abaixo disso, porque o teto é o pior caminho. O custo por professor por mês continua sendo estimativa da tarefa que usa cada tarefa de IA.

Prompt versionado: sim. O diff não toca prompt.

Validação de schema: sim. O diff não mexe nela, e o corte por limite não escapa pelo caminho de saída inválida.

Aprovação humana no caminho: não se aplica. O limite é guarda de custo e de passos, e não decide nada oficial.

Bloqueantes: nenhum.

Conferi o seguinte:
- **Corte antes do passo:** `conferirPasso` roda em `chamarComDegrau` (`llm-gateway.ts:639`) e antes do menor no 429 (`:656`), fora do `try`. O `LIMITE_DA_EXECUCAO` não é `isQueda` nem `isLimite` (`:256-265`, sem `motivo`), então não cai na reserva nem desce ao menor.
- **Vaga e contagem:** a vaga volta com `acertar(0)`. O corte não soma em `tentativas`, e o degrau `modelo_menor` fica contado, como a spec pediu.
- **Contagem de passos:** `sum(tentativas)` em `daExecucao` conta as chamadas de verdade. `linhasDeConsumo` grava uma linha por chamada com `tentativas: 1`, e a linha sem chamada grava 0 (`llm-gateway.ts:879-892`).
- **Preço por modelo:** o custo do passo usa o preço vigente do modelo que recebe o passo, e o preço-teto do perfil quando o modelo não tem preço na tabela.
- **Isolamento de escola:** `ConsumoRepository.daExecucao` filtra por `requireEscolaId()` e `execucaoId`. O índice `consumo_ia_execucao_idx` já existe, e o teste de isolamento cobre a execução da escola B lida no contexto da A.
- **Falha na leitura:** a leitura do gasto que falha fecha com `IA_INDISPONIVEL`, sem chamada. O log `ia.gasto.leitura_falhou` leva só tarefa, ids e código (regra 20, item 9).
- **Regra fixa da D36:** não lê o gasto e sai com o gasto no limite.
- **Fiação em produção:** o gasto está ligado no provedor do worker (`ia-do-worker.module.ts`) e na bancada `FilaDeIa`. O teste de integração prova que o gasto gravado corta a atividade e o Tutor.
- **Testes sem provedor:** rodam com adaptador falso e `InMemoryConsumo`, sem chamada a provedor pago. Rodei `llm-gateway.test.ts`, `limite-da-execucao.test.ts` e `tarefas.test.ts` (356 verdes). Rodei também `consumo.repository.int.test.ts` no banco da bancada (8 verdes) e `tools/guardas` (734 verdes).
- **`tsc`:** o `tsc --noEmit -p apps/api` não imprimiu nenhum erro.
- **Desvio da regra 30, item 8:** o limite é constante por tarefa e não configuração por escola. O desvio está justificado e documentado em `docs/arquitetura.md` e em `packages/core/src/ia/README.md`. O orçamento por escola continua configurável.

Recomendações:
1. O teto do resumo do Analista é R$ 41 por execução (`resumo-do-analista.ts`, `custoMicros: 41_000_000`). Ele protege contra defeito, mas é oito vezes o teto de R$ 5 por aluno por mês da D39. Quem usar o Analista precisa de uma estimativa real de execuções por escola por mês e do orçamento próprio dele (regra 30, item 8). Anexe a estimativa quando o Analista for ligado.
2. A premissa de 8 problemas de 300 caracteres na correção do pior caminho continua não verificada. O README e o `TODO.md` já registram isso para a F5c. Sugiro medir com o primeiro modelo real.
3. O `TODO.md` já cobre a revisão dos preços-teto com a F5c e o limite com várias tarefas por execução (F9). Mantenha esses itens abertos até lá.

## infra-guardian · 2ª rodada · APROVADO · 2026-12-17 01:31:22 · `tasks/prd-agentes/8_task.md`

VEREDITO: APROVADO
Caminho quente tocado: IA, tutor
Rate limit: ok
Fila e prioridade: ok
Concorrência: protegida
Índice e paginação: ok
Degradação de IA: ok
Migration: não se aplica
Métrica e alerta: ok
Bloqueantes: nenhum
Recomendações:
- Às 10h de segunda, a única mudança no caminho quente é que `#semResposta` passa a filtrar por uma lista com um código a mais (`apps/api/src/tutor/supervisao.repository.ts:226`). A subconsulta continua presa à execução pela chave primária e pela escola, então não mudam índice, paginação nem custo por pedido. Não há escrita nova, então não há corrida nova.
- A linha de concorrência agora diz que é a reentrega de `rodando` terminar `EXECUCAO_INTERROMPIDA` que impede duas passadas da mesma execução, e que o limite não as impede (`tasks/prd-agentes/8_task.md`, tabela de testes). Isso confere com `apps/api/src/ia/execucao-interrompida.int.test.ts`. A corrida com duas entregas em paralelo fica para o RF7 da 9.0 e não pode sair dela.
- Os pontos de infra da rodada 1 ficaram registrados e não bloqueiam:
  - Duração e falha da leitura do gasto: estão no `TODO.md` e devem ser medidas na 9.1, além do `ia.execucao.no_limite`.
  - O p95 do turno com a consulta extra: fica para a 9.5.
  - O rollback do `execucaoResponseSchema`: fica para a 9.4.
- A branch não deve ir à produção entre a 8.0 e a 9.0, como está escrito na tabela de recomendações.
- `GASTO_DA_EXECUCAO` saiu dos `exports` de `apps/api/src/ia/ia-do-worker.module.ts`, mas continua sendo injetado no provedor do próprio módulo (linhas 73 e 122). A fiação do worker não foi afetada.
- Nenhum teste novo ou alterado chama provedor pago. O pior caminho em `packages/core/src/ia/limite-da-execucao.test.ts` roda com adaptadores falsos.

## tenancy-guardian · 2ª rodada · APROVADO · 2026-12-17 01:31:24 · `tasks/prd-agentes/8_task.md`

VEREDITO: APROVADO

Tabelas verificadas: nenhuma tabela nova nesta rodada. `execucao_agente`, `mensagem_tutor` e `resposta_fixa_do_turno` continuam lidas com `escolaId` na subconsulta `#semResposta`.

Queries verificadas:
- `apps/api/src/tutor/supervisao.repository.ts:226`: a única mudança é trocar `PASSAGEIROS` por `SEM_RESPOSTA_DO_TUTOR`. O termo `eq(execucaoAgente.escolaId, mensagemTutor.escolaId)` continua na consulta. O escopo de fora ainda vem do token, pelo `#escopo()` (linhas 256 e 268), e não depende de nada que o cliente mande.
- `apps/api/src/ia/ia-do-worker.module.ts:128`: `GASTO_DA_EXECUCAO` sai dos `exports`. Não muda o escopo, e `daExecucao` continua exigindo escola no contexto, como a rodada 1 já tinha conferido.
- Nenhum endpoint passou a receber `escolaId` do corpo ou da query string. Não entrou id novo, `@Unscoped()` nem consulta da camada de rede.
- Os arquivos novos e ainda não versionados (`consumo.repository.int.test.ts`, `gasto-da-execucao.ts`, `limite-da-execucao.ts`, `limite-da-execucao.test.ts`) são idênticos aos do commit auditado, 1d05cc91.

Teste de isolamento: presente e efetivo. Está em `apps/api/src/tutor/sem-resposta.int.test.ts:418`, no caso "a cortada de um aluno da escola B, com a professora da A". Ele confere duas coisas:
- a escola B vê a própria pergunta cortada, o que mostra que o caso é real;
- lida no contexto da A, a contagem vem vazia, e o GET da turma de B responde igual ao de uma turma inexistente.

Se o filtro de escola da leitura do uso, na linha 268, for retirado, o teste quebra. Os outros casos de isolamento são os mesmos da rodada 1 e não mudaram.

Bloqueantes: nenhum.

Recomendações:
- `tasks/prd-agentes/8_task.md`, seção "Mutações": a nota diz que tirar o termo de escola da linha 226 "não muda o resultado", e isso está certo, porque a subconsulta já se prende ao id da execução. Mas ninguém relendo o texto deve concluir que o termo sobra. Vale acrescentar que ele é a segunda barreira de escopo exigida pela regra 10 e que não deve ser removido como redundante. O documento já sugere isso; falta dizer com todas as letras.

## llm-integrator · 2ª rodada · APROVADO · 2026-12-17 01:31:29 · `tasks/prd-agentes/8_task.md`

VEREDITO: APROVADO

Perfis usados: sem mudança nesta rodada. O diff não toca perfil, prompt nem chamada de modelo. Os perfis da rodada 1 continuam valendo: Tutor, atividade e Analista, cada tarefa no perfil que já declarava.

Custo estimado por professor/mês: sem chamada nova, então a estimativa da rodada 1 vale. Os pisos do pior caminho continuam em R$ 0,22 no Tutor, R$ 3,42 na atividade e R$ 40,04 no Analista. Isso é teto por execução, não consumo esperado. A Tech Spec e o `TODO.md` passaram a dizer R$ 3,42 e R$ 40,04.

Prompt versionado: sim, sem alteração.

Validação de schema: sim, sem alteração.

Aprovação humana no caminho: sim. A mudança reforça a regra 70, item 4. A pergunta do Tutor cortada por `LIMITE_DA_EXECUCAO` agora entra em `SEM_RESPOSTA_DO_TUTOR` em `packages/shared/src/tutor/passageiros.ts`. `PASSAGEIROS` não mudou, então a tela não oferece "Tentar de novo" para um corte que se repetiria. A professora continua vendo que o aluno perguntou e ficou sem resposta. O freio diário e o pacote continuam sem contar a pergunta cortada.

Verificações que fiz:
- `supervisao.repository.ts` usa a lista nova só em `#semResposta`, e o escopo de escola continua na consulta. O único outro consumidor de `PASSAGEIROS` fora do contrato é `apps/web/src/api/ciclo-de-execucao.ts`, que não mudou. O "Tentar de novo" segue só com os `PASSAGEIROS`.
- Tirar `GASTO_DA_EXECUCAO` dos `exports` de `ia-do-worker.module.ts` é seguro. O símbolo vem de `ia.module.ts` e só é injetado dentro do próprio módulo do worker, como provider e como `inject` do provedor de LLM. Ninguém de fora o injeta.
- No `limite-da-execucao.test.ts`, o pior caminho usa resposta inválida de `maximoDeTokensDeSaida × 4` caracteres. A nova asserção exige gasto acima de 90% do limite e abaixo do teto, então o custo da correção passa a mexer no resultado. Rodei esse arquivo e o `passageiros.test.ts`: 43 testes passaram, sem chamada a provedor.
- Em `llm-gateway.ts` só o docblock de `conferirPasso` mudou. A descrição de `tentativas` do corte agora bate com o comportamento.
- Nos testes, `fila: 'interativa' as const` substitui `as never`. A atribuição morta de `agora` saiu.

Bloqueantes: nenhum.

Recomendações (registradas, não bloqueiam):
- `sem-resposta.int.test.ts` e o `passageiros.test.ts` provam a lista `SEM_RESPOSTA_DO_TUTOR` e a leitura da professora. Não existe teste que fixe, no lado da tela, que o corte `LIMITE_DA_EXECUCAO` não oferece "Tentar de novo". O `passageiros.test.ts` já prova que ele está fora de `PASSAGEIROS`, o que basta por ora. A 11.0 deveria cobrir o comportamento da tela.
- As três recomendações da rodada 1 já estão no `TODO.md` e no documento da tarefa:
  - o teto do Analista, com a estimativa de execuções por escola por mês quando ele for ligado;
  - a guarda estática de `gasto` em todo `createLLMGateway`;
  - a premissa dos 300 caracteres por problema.

## privacy-guardian · 2ª rodada · APROVADO · 2026-12-17 01:32:09 · `tasks/prd-agentes/8_task.md`

VEREDITO: APROVADO

Esta é a 2ª rodada. Auditei só o diff desde a 1ª (o patch em `/tmp/claude-1000/s/486554508614/scratchpad/diff-8-r1-r2.patch`, conferido contra a árvore de trabalho). O código está igual ao do diff. Fora dele, só mudou a tabela de revisões do `8_task.md`, que é escrita pelo hook.

Campos pessoais tocados: nenhum campo novo. A mudança é no critério de uma contagem que já existia, `semRespostaHoje`: a pergunta do aluno ao Tutor cortada por `LIMITE_DA_EXECUCAO` passa a contar como pergunta sem resposta. A consulta continua lendo só `alunoId` e `count()`, sem o texto da pergunta, sem as citações e sem o código do erro (`apps/api/src/tutor/supervisao.repository.ts:334-354`). O contrato `usoDoTutorResponseSchema` não mudou; só o comentário de `packages/shared/src/tutor/uso.ts:40` mudou.

Fora da tabela de dados do docs/lgpd.md: nada.

Autorização por objeto: ok. `#semResposta` (`supervisao.repository.ts:222-232`) continua sendo usado só dentro de `ultimasTrocas` e de `semRespostaDeHoje`. As duas filtram pela escola e pelo ano do contexto, pela turma, e pelo que este professor alcança: a disciplina dele, ou a pergunta feita fora de atividade e de material, que todo professor da turma vê. A subconsulta se amarra à escola e ao id da execução, que é UUID. Assim, a lista nova só aumenta a contagem que o professor da turma já via (D34). Nenhum outro papel ganha leitura, e a camada de rede não alcança nada disso.

Logs: limpos. O diff não adiciona nenhum log. Em `packages/core/src/ia/llm-gateway.test.ts:3278` só mudou o tipo do campo `fila` (`as never` virou `as const`). O caso continua provando que o log `ia.gasto.leitura_falhou` não leva o tema nem a mensagem do banco.

Auditoria: presente onde a regra exige. Contagem lida pelo professor da própria turma não é leitura de coordenação nem de rede, então não pede auditoria nova.

Envio externo: nenhum envio novo. Tirar `GASTO_DA_EXECUCAO` dos `exports` de `apps/api/src/ia/ia-do-worker.module.ts:128` não muda o que sai nem para onde. O registro em `ExecucaoAgente` continua igual ao da 1ª rodada.

Seed/fixture: sintético. Os alunos do teste se chamam `Aluno Sintético ${randomUUID()}` (`apps/api/src/tutor/sem-resposta.int.test.ts:62`), e as turmas e disciplinas levam nomes aleatórios. No `limite-da-execucao.test.ts`, o preenchimento com `'x'` é só um texto gerado do tamanho máximo da resposta.

Pergunta de fechamento: a resposta não piora. A pergunta cortada continua em `mensagem_tutor`, ligada à `execucao_agente` dela. Agora ela também aparece na supervisão em vez de sumir, o que deixa mais completo o que o sistema consegue dizer sobre o uso do Tutor por aquele aluno.

Bloqueantes: nenhum.

Recomendações:
- A guarda estática que exige `gasto` em todo `createLLMGateway`, recomendada na 1ª rodada, já está no `TODO.md`. Nada a acrescentar.
- O caso novo de `sem-resposta.int.test.ts`, "o aluno cuja única pergunta terminou LIMITE_DA_EXECUCAO aparece no uso", poderia conferir também que o corpo da resposta não repete o texto da pergunta cortada, como o arquivo já faz em outros casos. Isso deixaria a garantia de "só a contagem" presa a este código específico.

## test-engineer · 2ª rodada · APROVADO · 2026-12-17 01:32:13 · `tasks/prd-agentes/8_task.md`

VEREDITO: APROVADO

**Cenários exigidos (rodada 2, sobre o diff desde a rodada 1):**
- **Correção do conformidade-reviewer.** O aluno cuja única pergunta terminou em `LIMITE_DA_EXECUCAO` aparece na supervisão do professor, com `trocasHoje` 0 e `semRespostaHoje` 1.
- **A lista nova.** `SEM_RESPOSTA_DO_TUTOR` é igual aos `PASSAGEIROS` mais `LIMITE_DA_EXECUCAO`, e esse código não entra em `PASSAGEIROS`, para a tela não oferecer "Tentar de novo".
- **Qualquer outro código** fora da lista não conta.
- **O pior caminho perto do teto.** A resposta inválida tem `maximoDeTokensDeSaida × 4` caracteres, e o gasto fica acima de 90% do limite.
- **A justificativa da concorrência** na linha "não se aplica".
- **`GASTO_DA_EXECUCAO` saiu dos `exports` do worker.**

**Cobertos:**
- **A pergunta cortada pelo limite.** O caso está em `apps/api/src/tutor/sem-resposta.int.test.ts:221`. A mutação `.slice(0, -1)` o deixa vermelho: a linha do aluno some ou a contagem cai para 0. O mesmo `#semResposta` filtra as `ultimasTrocas` (`supervisao.repository.ts:273`), então o "aparece" também prova esse filtro.
- **A lista parametrizada** está em `sem-resposta.int.test.ts:208`, a soma de um de cada código em `:214`, e o "nenhum outro código" em `:228`, que agora exclui pela lista nova.
- **A composição da lista** está em `packages/shared/src/tutor/passageiros.test.ts`: ela é exatamente a soma, o código não é passageiro, e nenhum código se repete. Há um bloco de mutação para ela.
- **O piso de 90%** está em `packages/core/src/ia/limite-da-execucao.test.ts:174`. É determinístico, sem relógio nem carga. Ele fecha a lacuna da rodada 1: um falso que gastasse pouco nunca chegava perto do limite.
- **A tabela de testes do `8_task.md`.** A linha nova cita os dois testes pelo nome, e os dois existem. A linha de concorrência agora explica por quê: a reentrega de `rodando` termina `EXECUCAO_INTERROMPIDA`, e a corrida com duas entregas é o RF7 da 9.0.
- **Os quatro blocos de mutação novos** batem com o diff. Dois termos ficaram sem bloco, com motivo escrito: o `escolaId` e o `estado = 'falhou'`. Eles não são cláusula nova, só a lista renomeada. O isolamento da leitura tem caso próprio, a escola B em `:418`.
- **A retirada do export** não muda comportamento, e o motivo está escrito.
- **Rodados aqui:**
  - `passageiros.test.ts`, `limite-da-execucao.test.ts` e `llm-gateway.test.ts`: 271 testes, todos verdes.
  - `sem-resposta.int.test.ts`: 33 testes, todos verdes.
  - Não há `.skip` nem `.only`.
  - Os testes de IA rodam com adaptador roteirizado e `InMemoryConsumo`, sem provedor pago.

**Bloqueantes:** nenhum.

**Recomendações:**
1. **O caminho de ponta a ponta do código novo.** Em `sem-resposta.int.test.ts:173`, o `it.each` "no worker" passa pelo caminho de verdade: `POST`, job e `comModelo`. Ele cobre quatro códigos, mas não `LIMITE_DA_EXECUCAO`, que hoje só é gravado direto pela `semear`. Falta provar que o worker grava `execucao_agente.erro = 'LIMITE_DA_EXECUCAO'` quando o gateway corta. Pôr o código nesse `it.each`, ou registrar que essa prova é da 9.0 com o processador, fecha a lacuna.
2. **O nome no bloco de mutação.** O primeiro bloco novo do `8_task.md` cita o teste só como "duas cortadas e uma respondida". O nome bate pelo prefixo e o portão o aceitou. Citar o nome inteiro deixaria a ligação ao teste à prova de outro caso com o mesmo começo.

Arquivos relevantes:
- `apps/api/src/tutor/sem-resposta.int.test.ts`
- `packages/shared/src/tutor/passageiros.test.ts`
- `packages/core/src/ia/limite-da-execucao.test.ts`
- `tasks/prd-agentes/8_task.md`

## revisor-geral · 2ª rodada · APROVADO · 2026-12-17 01:32:21 · `tasks/prd-agentes/8_task.md`

VEREDITO: APROVADO

Escopo: respeitado. A lista `SEM_RESPOSTA_DO_TUTOR` e a mudança em `#semResposta` foram pedidas na rodada 1 pelo `conformidade-reviewer` e estão registradas como divergência (h). A tela continua fora: `apps/web/src/api/ciclo-de-execucao.ts:121` segue lendo `PASSAGEIROS`, e a mensagem do Tutor fica para a 11.0, como já estava registrado.

Aderência à Tech Spec: ok. As divergências (d), (h) e (i) do `8_task.md` estão no `techspec.md` §5, "Ao implementar a 8.0". Para a (h), o `cenarios.md` não tem linha (ver recomendação 1).

Portão local: carimbo válido. As suítes cobertas são typecheck, lint, segredo, dependências, unidade e alvo. Como a última árvore auditada não tem os arquivos ainda não versionados, conferi também a árvore atual contra ela: só mudam as linhas de `## Revisões` no `8_task.md`.

Bloqueantes: nenhum.

Correções desta rodada:
- As quatro recomendações aplicadas estão no diff e estão certas:
  - os números R$ 3,42 e R$ 40,04 em `TODO.md`;
  - o docblock de `conferirPasso` em `packages/core/src/ia/llm-gateway.ts`, que agora diz certo quando o corte deixa linha com `tentativas` 0 e quando ficam só as linhas das chamadas;
  - o nome "bancada `FilaDeIa`" no describe, na tabela e na divergência (d);
  - a saída de `GASTO_DA_EXECUCAO` dos `exports` de `ia-do-worker.module.ts`.
- A quinta, a guarda estática de `gasto`, entrou no `TODO.md` com dono.
- A linha `agora = new Date(...)` tirada de `llm-gateway.test.ts` era código morto: a segunda montagem usa relógio próprio. Também saiu um `as never`, trocado pelo tipo certo da fila.
- A nova checagem de que o gasto passa de 90% do limite, em `limite-da-execucao.test.ts`, fortalece o teste do pior caminho: sem o custo da correção no tamanho do teto de saída, ele ficaria verde por folga.

Recomendações:
1. `tasks/prd-agentes/cenarios.md` §1 não tem linha para a (h): a pergunta cortada por `LIMITE_DA_EXECUCAO` conta em `semRespostaHoje` e o aluno aparece no uso. O documento da tarefa registra "cenarios.md: não descreve". Mas, ao contrário das divergências (d), (e) e (g), esta é um comportamento observável e já tem teste. Quem ler o `cenarios.md` na 9.0 ou na 11.0 não a encontra. Falta uma linha com camada (integração, `sem-resposta.int.test.ts`) e mutação (`SEM_RESPOSTA_DO_TUTOR.slice(0, -1)`).
2. O docblock de `#semResposta` em `apps/api/src/tutor/supervisao.repository.ts:215` ainda diz que "código passageiro novo entra na contagem sozinho". Isso continua certo, mas não diz que código não passageiro, como o `LIMITE_DA_EXECUCAO`, entra só por `SEM_RESPOSTA_DO_TUTOR`. Uma frase sobre isso evita que o próximo código de corte fique fora da supervisão em silêncio.

## conformidade-reviewer · 2ª rodada · APROVADO · 2026-12-17 01:32:36 · `tasks/prd-agentes/8_task.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum nesta tarefa. A 8.0 mexe no limite de execução do gateway e na supervisão do Tutor, e não grava `Nota`. Todos com autor humano? Não se aplica.
Decisão autônoma sobre aluno: ausente.
Aprovação registrada: ok. O corte por `LIMITE_DA_EXECUCAO` não produz saída de IA que chegue ao aluno, e a exceção do tutor (D47) não se estende a outro agente.
Supervisão do tutor: ok. A lacuna da 1ª rodada foi fechada.
Autonomia declarada e visível: sim. Esta tarefa não a muda.

**As três partes da correção exigida na 1ª rodada foram feitas:**

- **(a) A pergunta cortada volta a aparecer para o professor.**
  - A lista nova `SEM_RESPOSTA_DO_TUTOR = [...PASSAGEIROS, ErrorCode.LIMITE_DA_EXECUCAO]` está em `packages/shared/src/tutor/passageiros.ts:33` e é exportada em `packages/shared/src/index.ts:1198`.
  - Ela é o critério de `#semResposta` em `apps/api/src/tutor/supervisao.repository.ts:226`. Esse mesmo método alimenta o filtro de `ultimasTrocas` (`:273`) e `semRespostaDeHoje` (`:348`), então as duas leituras do professor contam o corte.
  - `PASSAGEIROS` não muda. A web continua a lê-la só para decidir o "Tentar de novo" (`apps/web/src/api/ciclo-de-execucao.ts:121`).
  - O freio e o pacote continuam sem contar a pergunta cortada (RF6).
- **(b) Os testes cobrem o caso.**
  - Em `apps/api/src/tutor/sem-resposta.int.test.ts`:
    - o caso novo: o aluno cuja única pergunta terminou `LIMITE_DA_EXECUCAO` aparece, com `trocasHoje: 0` e `semRespostaHoje: 1`;
    - a lista parametrizada agora percorre `SEM_RESPOSTA_DO_TUTOR`;
    - "nenhum outro código" foi ajustado para filtrar pela lista nova.
  - `passageiros.test.ts` fixa a composição da lista nova e confirma que `LIMITE_DA_EXECUCAO` fica fora de `PASSAGEIROS`.
  - Há quatro blocos de mutação registrados em `8_task.md`.
  - Rodei os dois arquivos: `sem-resposta.int.test.ts` passou 33 de 33, contra o banco de teste, e `passageiros.test.ts` passou 6 de 6.
- **(c) A decisão está escrita.** O item (h) em `tasks/prd-agentes/techspec.md` §5 "Limite" diz que a supervisão conta o corte, que `LIMITE_DA_EXECUCAO` não entra em `PASSAGEIROS` e por quê, e que o freio e o pacote seguem sem contar (RF6).

O resto do diff não mexe na regra 70: tirar `GASTO_DA_EXECUCAO` dos `exports` do worker, o docblock de `conferirPasso`, o tamanho da resposta inválida no teste do pior caminho, o tipo da `fila` no teste do gateway e os ajustes de documento e `TODO.md`.

Bloqueantes: nenhum.

Recomendações:
- O caso de `LIMITE_DA_EXECUCAO` em `sem-resposta.int.test.ts` grava a execução que falhou direto no banco, sem passar pelo `POST` do aluno, pelo worker e pelo gateway. Quando a 9.0 montar o processador com o limite (o `limite-da-execucao.int.test.ts`), vale um caso de ponta a ponta: um turno do Tutor cortado pelo gasto gravado aparece em `/v1/tutor/uso`. Hoje isso está provado em duas metades: o gateway corta, em `consumo.repository.int.test.ts`, e a leitura conta, aqui.
- Continua valendo a recomendação da 1ª rodada, que a Mesa levou ao Orquestrador com destino 11.0: não liberar o Tutor a uma escola entre a 8.0 e a 11.0. Até lá, a mensagem do catálogo para `LIMITE_DA_EXECUCAO` ("Tente de novo, com um pedido menor", `packages/shared/src/errors/messages.ts:44`) chegaria ao aluno sem o tratamento da tela.
