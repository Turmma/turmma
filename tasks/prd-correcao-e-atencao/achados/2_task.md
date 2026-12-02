# Achados das revisões — `tasks/prd-correcao-e-atencao/2_task.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## privacy-guardian · 1ª rodada · APROVADO · 2026-12-01 22:16:25 · `tasks/prd-correcao-e-atencao/2_task.md`

VEREDITO: APROVADO

Campos pessoais tocados: nenhum campo novo. A tarefa só lê o que já existe. Ela muda qual lote de `entrega` a correção, a lista da turma e a Semana mostram, e muda as contagens agregadas da governança. Não cria coluna, migration nem DTO com dado de pessoa. Os contratos `correcaoDoLoteResponseSchema.entrega` e `atividadeAplicadaSchema.entrega` continuam `strictObject({ id, estado })` e passaram a aceitar menos estados: `ESTADOS_DO_LOTE_DA_TELA` não tem `substituida`.

Fora da tabela de dados do docs/lgpd.md: nada.

Autorização por objeto: ok.
- `loteDaTela`, em `packages/core/src/atividade/lote-da-tela.ts:27-41`, é uma subconsulta que se apoia na escola, no ano, na turma e no id da aplicação da consulta de fora. Ela não recebe escopo do cliente.
- Os três lugares que a chamam já filtram escola e ano pelo contexto da sessão e conferem o vínculo da professora:
  - `#lotes`, em `apps/api/src/atividade/correcao/correcao.repository.ts:108-116`, com `#escopo()` e `comVinculoConfirmadoDoProfessor`;
  - `#lidas`, em `atividade-aplicada.repository.ts:146-154`;
  - a Semana, com `escolaId` e `anoLetivoId` do contexto e `#daProfessora`.
- Troca do id da aplicação na URL: o teste `lote-da-tela.int.test.ts:136-158` mostra que a aplicação da escola B responde com o mesmo status e o mesmo código que um id inexistente. O corpo não traz o id do lote da B, o repository no contexto da A devolve vazio, e o mesmo código no contexto da B acha o pendente, o que prova que o vazio vem do escopo.
- Quando a aplicação só tem o lote substituído, a correção responde 404, igual ao caso de não existir.

Logs: limpos. O diff não acrescenta nenhum `logger` nem `console`.

Auditoria: sem mudança. A tarefa não cria leitura nominal pela coordenação, exportação, alteração de nota, alteração de permissão nem aprovação. A governança continua lendo só números agregados por escola. O fixture `semearLote` grava `validacao_do_lote` junto com o aprovado e o substituído, então o registro da validação (D56) continua presente no dado de teste.

Envio externo: nenhum. A tarefa não chama modelo, e o `ExecucaoAgente` não é afetado.

Seed/fixture: sintético. `semearLote` e `idDeLoteNaPosicao`, em `apps/api/test/atividade.fixture.ts:193-248`, usam ids gerados, a escola e a professora das fixtures, uma justificativa fixa ("Gabarito errado na questão 2.") e um resumo numérico sem nome. O volume do `EXPLAIN` usa `gen_random_uuid()` e termina em `rollback`.

Pergunta de fechamento: continua respondida. O lote substituído não é apagado (RF2: "o registro anterior fica"). Ele só sai da tela e segue em `entrega`, com `substitui_id` ligando o lote novo ao anterior. Então o rastro de quem aprovou e quando continua consultável. Este diff não mexe no arquivo do titular nem na lista de compartilhamento.

Bloqueantes: nenhum.

Recomendações:
1. O caso `lote-da-tela.int.test.ts:128-134`, da aplicação que só tem o lote substituído, compara apenas o status 404. Vale comparar também o `erro.codigo` com o de um id inexistente, como o caso de isolamento faz na linha 144. Assim a regra 20, item 6, fica provada também nesse caminho.
2. O filtro da governança agora ignora `?estado=substituida` só na web (`textos-da-governanca.ts:378-382`). A API provavelmente continua aceitando esse valor. Não vaza dado, porque a lista é da própria escola e não identifica a pessoa, mas a próxima tarefa que mexer na rota deveria confirmar que a resposta para esse estado é a mesma, sem campo a mais.

## tenancy-guardian · 1ª rodada · APROVADO · 2026-12-01 22:16:26 · `tasks/prd-correcao-e-atencao/2_task.md`

VEREDITO: APROVADO

Tabelas verificadas: nenhuma tabela nova. `loteCandidato` não é tabela, é um alias de `entrega` (`packages/core/src/atividade/lote-da-tela.ts:7`), e `entrega` já tem `escola_id` e `ano_letivo_id`. A entrada dele em `tools/guardas/tabelas-do-nucleo.mjs` põe o alias também sob a guarda `tabela-so-no-repository`.

Queries verificadas:
- `loteDaTela` e `idDoLoteDaTela` (`packages/core/src/atividade/lote-da-tela.ts:27-46`): a subconsulta se liga à aplicação de fora pela escola, pelo ano, pela turma e pelo id. Ela não recebe escola de parâmetro.
- `AtividadeAplicadaRepository.consultaDaLista` e `list` (`apps/api/src/atividade/atividade-aplicada/atividade-aplicada.repository.ts:218-228`): o escopo continua vindo de `#lidas`, que aplica `requireEscolaId()`, `requireAnoEmCurso()` e o vínculo da professora.
- `CorrecaoRepository.loteDaAplicacao` (`apps/api/src/atividade/correcao/correcao.repository.ts:123`): o filtro novo `entrega.id = idDoLoteDaTela(atividadeAplicada)` fica dentro de `#lotes`, com o `#escopo()` do contexto, o join escopado `aplicacaoDaEntrega` e `comVinculoConfirmadoDoProfessor`.
- `SemanaRepository`, consulta dos lotes (`packages/core/src/semana/semana.repository.ts:233-253`): a escola e o ano vêm do contexto, e o filtro novo se liga à `atividadeAplicada`, que já está no join escopado.
- `GovernancaRepository.numeros` (`apps/api/src/governanca/governanca.repository.ts:88-100`): só mudaram as contagens. O `where` por escola e ano do contexto continua igual, e a consulta só devolve contagens, sem dado individual.
- Nenhum endpoint passou a aceitar `escolaId` do corpo ou da query string. A rota da correção responde 404 tanto para a aplicação que só tem o lote substituído quanto para a de outra escola, igual ao id inexistente. Os ids continuam UUID (v7). Não há `@Unscoped()` novo.

Teste de isolamento: presente e efetivo. O caso é `apps/api/src/atividade/correcao/lote-da-tela.int.test.ts:136-158`. Ele faz três coisas:
- Pela rota, compara o status e o código do erro da aplicação da escola B com os de um id inexistente.
- Pelo repository, no contexto da escola A, confere que a aplicação da B volta sem lote.
- No contexto da B, roda o mesmo código e acha o pendente.

Esse último ponto é o que dá efeito ao teste: o vazio na escola A vem do escopo, e não de a aplicação estar sem lote. Se a cláusula de escola sair de `#escopo`, o caso fica vermelho (o vínculo da professora também barra, como defesa a mais). A cláusula de escola de dentro da subconsulta, sozinha, não muda resultado: a FK composta `entrega_atividade_aplicada_da_turma_fk` impede lote de outra escola na mesma aplicação. Por isso a mutação dela é provada pelo `EXPLAIN` (`entrega_turma_idx` começando por `escola_id`), e não pelo caso de isolamento. Isso está declarado na seção de mutações de `tasks/prd-correcao-e-atencao/2_task.md`.

Bloqueantes: nenhum

Recomendações:
1. `packages/core/src/atividade/lote-da-tela.ts:9-15,27`: escrever no JSDoc de `AplicacaoDoLote` e de `loteDaTela` que as colunas precisam vir de uma consulta já escopada pelo contexto. O trecho só herda o escopo de quem o chama, e um uso futuro sobre uma `atividadeAplicada` sem `where` de escola não seria barrado pela guarda.
2. `apps/api/src/atividade/atividade-aplicada/atividade-aplicada.repository.ts:218`: `consultaDaLista` ficou pública só para o `EXPLAIN` do teste. Vale uma checagem (lint ou knip) de que nenhum código de produção a chama fora de `list`, para ela não virar porta para montar a lista sem `#contandoAsVencidas`.

## conformidade-reviewer · 1ª rodada · APROVADO · 2026-12-01 22:16:49 · `tasks/prd-correcao-e-atencao/2_task.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum novo. A tarefa só muda leituras. Os únicos inserts novos estão na fixture de teste `semearLote` (`apps/api/test/atividade.fixture.ts:211-248`). Ela grava a `entrega` com `decidida_por` igual à professora e grava `validacao_do_lote` com `confirmada_por` humano na mesma transação, então o gatilho adiado da D56 continua valendo. Todos com autor humano? sim.

Decisão autônoma sobre aluno: ausente. O `loteDaTela` só escolhe qual lote a tela mostra. A aprovação continua sendo do lote que a professora pediu, pelo `entregaId`: `aprovarLote` usa `lockLote`, que trava a linha, confere que o lote está `pendente` e exige que a leitura bata com o que foi apresentado (`correcao.service.ts:186-197`). Nada é aprovado ou aplicado sozinho. O recorrigido continua nascendo pendente.

Aprovação registrada: ok.
- Com o novo critério, a tela mostra primeiro o lote pendente. Assim, o que a professora abre é o que ainda precisa da decisão dela, e a marca de leitura da D56 continua só no pendente (`correcao.service.ts:157`).
- O lote `substituida` continua contando como "Aprovado por gente" (`governanca.repository.ts:94`). Isso é verdade: ele foi aprovado por uma pessoa, e o `decidida_por` e o `decidida_em` dele ficam guardados (checagem da tarefa 1.0).
- A auditoria do item continua inteira na lista da governança. O substituído aparece em "Todos" com a variante dele, então a pergunta "o que a IA gerou, quem aprovou, quando" continua respondida.

Supervisão do tutor: ok. A tarefa não mexe no tutor.

Autonomia declarada e visível: sim. Nada mudou aqui.

Os itens 7, 8 e 9 estão sem achado. A tarefa não tem inferência emocional nem janela de comportamento. Não toca em discursiva ou redação, e não cria campo de nota. Os números da governança são da escola inteira, sem nome de professor e sem ranking. O filtro "Estado" perde uma entrada e não ganha nenhum recorte por professor.

Rodei `packages/shared/src/atividade/correcao-e-atencao.test.ts` e `apps/web/src/areas/coordenacao/governanca/textos-da-governanca.test.ts`: 46 de 46 passam. Os testes de integração não rodei; li os casos e eles cobrem o que a tabela da tarefa promete.

Bloqueantes: nenhum.

Recomendações:
1. Os números da governança podem não fechar entre si (`apps/api/src/governanca/governanca.repository.ts:92-94`). "Gerado por IA" deixa de contar o recorrigido (o lote com `substitui_id`), mas "Esperando" e "Aprovado por gente" continuam contando. Com várias recorreções, aprovado + rejeitado + esperando pode passar do total gerado. O texto de apoio dos cards em `apps/web/src/areas/coordenacao/governanca/Governanca.tsx:91-92` e em `apps/web/src/areas/coordenacao/painel/Painel.tsx:138-139` não explica por quê. Sugiro uma linha no apoio, ou na AIA da correção de objetiva, dizendo que a correção refeita depois de um gabarito corrigido não é saída nova da IA, mas passa de novo pela aprovação. Vale levar à tarefa da tela (5.0) ou à validação.
2. Quando a 5.0 começar a gravar `substituida`, o Analista continua contando só `aprovada` (`apps/api/src/governanca/analista.repository.ts:128`). Isso é coerente com "um aprovado vigente por aplicação", mas convém um caso que prove que o lote substituído não entra em dobro nem some do agregado.

## infra-guardian · 1ª rodada · APROVADO · 2026-12-01 22:17:24 · `tasks/prd-correcao-e-atencao/2_task.md`

VEREDITO: APROVADO
Caminho quente tocado: nenhum. A tarefa só muda leituras: a lista da turma, a correção do lote, a Semana e as contagens da governança. Não há endpoint novo, nem job, nem IA, nem migration.
Rate limit: ok. Nenhuma rota nova e nenhum limite novo.
Fila e prioridade: ok. Não se aplica, porque nenhum job foi criado ou alterado.
Concorrência: protegida. A tarefa só lê. Em `apps/api/src/atividade/correcao/correcao.repository.ts:124` o `loteDaAplicacao(…, true)` continua travando em `for share` a linha do lote escolhido. A aprovação continua em `lockLote`, com `for update`, e não mudou.
Índice e paginação: ok.
- A subconsulta `loteDaTela`, em `packages/core/src/atividade/lote-da-tela.ts`, desce por `entrega_turma_idx` (escola, turma). Os `EXPLAIN` provam isso para a lista paginada (`lote-da-tela.int.test.ts`) e para a Semana (`semana-itens.int.test.ts`).
- Também rodei à mão o `EXPLAIN` do `loteDaAplicacao` com o volume de 4000 lotes. Antes da mudança, a correção fazia `Seq Scan on entrega`. Agora usa `entrega_ano_idx` com `id = (SubPlan)` como condição do índice. Melhorou, não regrediu.
Degradação de IA: não se aplica.
Migration: não se aplica.
Métrica e alerta: ok. As rotas são as mesmas, com a instrumentação HTTP que já existia, e não há alerta novo.
Bloqueantes: nenhum.
Recomendações:
- Falta um `EXPLAIN` para a consulta da correção (`CorrecaoRepository.loteDaAplicacao`). Hoje ele só existe para a lista e para a Semana. O plano bom (`entrega_ano_idx` com a subconsulta na condição do índice) depende de o planejador empurrar a SubPlan, e nenhum teste segura isso.
- O `entrega_turma_idx` não tem `atividade_aplicada_id` nem `ano_letivo_id`. Por isso cada execução da subconsulta lê todos os lotes da turma, de todos os anos, e filtra depois. Hoje o custo é pequeno e já era assim antes. Quando o volume por turma crescer ou na 5.0, vale um índice `(escola_id, atividade_aplicada_id, id)` parcial em `tipo = 'lote_de_correcao'`.
- Fica para a 5.0: o `for share` do `loteDaAplicacao` agora depende de uma SubPlan na releitura que o Postgres faz depois da trava. Quando a 5.0 gravar `substituida` e aprovar o recorrigido, precisa de teste de concorrência entre abrir destaque e aprovar o recorrigido ao mesmo tempo. Nesse caso o lote da tela muda de id durante a espera.
- Rodei `lote-da-tela.int.test.ts`, `semana-itens.int.test.ts` e `governanca.int.test.ts`: 67 de 67 passaram.

## revisor-geral · 1ª rodada · APROVADO · 2026-12-01 22:17:25 · `tasks/prd-correcao-e-atencao/2_task.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok
Portão local: carimbo válido ("portão local válido para o código atual (typecheck, lint, segredo, dependencias, unidade, alvo)")
Bloqueantes: nenhum

As três divergências (o contrato `ESTADOS_DO_LOTE_DA_TELA`, um item de correção por aplicação na Semana e o filtro "Estado" que ignora `?estado=substituida`) estão registradas na `techspec.md` §5.8 item 8 e no `cenarios.md` §1. Elas não ficaram só no `2_task.md`. A regra do lote da tela existe num lugar só, `packages/core/src/atividade/lote-da-tela.ts`, e os três leitores usam essa expressão: `loteDaTelaDaAplicacao`, `loteDaAplicacao` e a consulta dos lotes da Semana. Sobrou um único `order by entrega.id desc` fora dela, e é de listagem, não de lote por aplicação. Desempenho, Tutor, `minha-atividade` e Analista continuam filtrando `aprovada`, como a tarefa pede. A tarefa não grava `substituida` (isso é da 5.0) nem mexe no histórico com corte (4.0).

Recomendações:
1. `apps/web/src/areas/coordenacao/governanca/api/governanca.ts:67`: a entrada `substituida` de `CONSULTAS_POR_ESTADO` virou código morto. O `Governanca.tsx:65` agora só chama com `EstadoDoFiltro`. Dá para tirar a entrada e tipar o `Record` e o `resumoPorEstadoQueryOptions` com `EstadoDoFiltro`.
2. A governança agora conta o `substituida` em "Aprovado por pessoa", mas o filtro "Aprovados" (`?estado=aprovada`, `governanca.repository.ts:158`) não lista essa linha. Ela só aparece em "Todos". Com um lote substituído, o número fica maior que a lista filtrada. Isso segue a divergência registrada, mas vale levar ao Validador junto com a decisão da quinta opção do filtro.
3. `tools/guardas/tabelas-do-nucleo.mjs:52` (`loteCandidato`) foi alterado e não aparece em "Arquivos previstos". A mudança é consequência obrigatória de exportar o alias pelo `@educa/core`. Só falta a linha na tabela do `2_task.md`.
4. `apps/api/src/atividade/atividade-aplicada/atividade-aplicada.repository.ts:218`: `consultaDaLista` ficou pública só para o `EXPLAIN` do teste. O projeto já faz isso com `consultasDosItens` e aqui está declarado no comentário. Fica registrado para a retro como superfície de produção moldada pelo teste.
5. `packages/core/src/index.ts:463-464`: o export de `lote-da-tela` entrou entre o `CorrecaoDeObjetivaRepository` e o `export type` do mesmo módulo. É questão de ordem, puramente cosmética.
6. `packages/core/src/semana/semana.repository.ts:234`: o `sql<EstadoDeItemDoDia>` estreita o tipo por cast. Quem garante que nunca vem `substituida` é a cláusula `eq(entrega.id, idDoLoteDaTela(...))`, e o `parse` do service segura em tempo de execução. Vale um comentário curto ligando as duas coisas, para ninguém tirar a cláusula achando que o tipo protege.

## test-engineer · 1ª rodada · APROVADO · 2026-12-01 22:19:24 · `tasks/prd-correcao-e-atencao/2_task.md`

VEREDITO: APROVADO

**Cenários exigidos**
- **Caminho feliz:** com um lote aprovado e um recorrigido pendente na mesma aplicação, a tela mostra o pendente.
- **Casos de borda do domínio:**
  - o recorrigido rejeitado, que é o mais novo, e a tela mostra o aprovado;
  - o lote substituído, com o novo aprovado;
  - a aplicação que só tem o lote substituído;
  - só lotes rejeitados;
  - duas aplicações no mesmo 2ºB;
  - a professora em duas turmas;
  - nota alterada depois de lançada, que é o recorrigido, inclusive na governança;
  - a Semana com um item por aplicação.
- **Permissão:** a professora sem vínculo e o aluno não leem a correção.
- **Isolamento:** a escola A não alcança a aplicação da escola B.
- **Concorrência:** a tarefa só lê. A trava `for share` de `loteDaAplicacao` precisa continuar valendo com a subconsulta nova.

**Cobertos**
- As 11 linhas da tabela "Testes que provam a regra" têm cada uma o seu teste, citado pelo nome:
  - `apps/api/src/atividade/correcao/lote-da-tela.int.test.ts`, 10 casos;
  - os três casos 2.0 e o caso 1.0 de `apps/api/test/semana-itens.int.test.ts`;
  - o caso 2.0 de `apps/api/src/governanca/governanca.int.test.ts`;
  - o contrato em `packages/shared/src/atividade/correcao-e-atencao.test.ts`;
  - o filtro em `apps/web/src/areas/coordenacao/governanca/textos-da-governanca.test.ts`.
- **Ordem por id:** os casos que poderiam passar pela ordem de criação põem a ordem na mão do caso (`idDeLoteNaPosicao`). O pendente é mais velho que o rejeitado e o aprovado é mais novo que o pendente, então a ordem só por id não basta.
- **Asserções:** comparam o `{id, estado}` do lote que a tela lê, na correção e na lista. A Semana compara a lista `[estado, dia]` de cada aplicação, e a governança compara os quatro números.
- **Isolamento:** a rota da escola A com a aplicação da B responde igual à do id inexistente, status e código. O repository no contexto da A devolve vazio, e o mesmo código no contexto da B acha o pendente.
- **Mutações:** os 24 blocos cobrem cada cláusula nova do `loteDaTela`, do `idDoLoteDaTela` nos três leitores, da governança, dos contratos e do filtro. As duas cláusulas sem bloco (o ano e o tipo) têm motivo escrito, que vem do banco (a FK composta e o check `entrega_alvo_do_tipo`).
- **Proibidos:** não há `.skip`, `.only`, teste comentado nem mock. A tarefa não chama modelo.
- **Testes rodados agora, todos verdes:**
  - `lote-da-tela.int.test.ts`: 10 de 10;
  - `semana-itens.int.test.ts` e `governanca.int.test.ts`: 57 de 57;
  - os dois testes de unidade: 46 de 46;
  - `correcao.int.test.ts`: 25 de 25, incluindo as três aberturas de destaque ao mesmo tempo, que passam pela trava `for share` com a subconsulta nova;
  - `atividade-isolamento.int.test.ts`: 13 de 13, que cobre a permissão da rota da correção, que a tarefa não mudou.

**Bloqueantes:** nenhum.

**Recomendações**
1. **O relógio dentro da fixture.** `apps/api/test/atividade.fixture.ts:180`: `idDeLoteNaPosicao` lê `Date.now()` a cada chamada. No caso `com o lote substituído e o novo aprovado` (`lote-da-tela.int.test.ts:84-85`), o lote da posição 5 é semeado antes do da posição 4. Se o primeiro `insert` com a validação levar mais de 1 s, o substituído deixa de ser o mais novo por id, e a coluna "O que distingue" da tabela deixa de valer sem nenhum teste ficar vermelho. Hoje nenhuma mutação depende disso, porque o `case` já põe `substituida` no `else`. Sugestão: tomar o instante base uma vez só, no módulo ou no caso, e somar a posição a ele.
2. **O `EXPLAIN` da Semana não olha a subconsulta.** `apps/api/test/semana-itens.int.test.ts:456` usa `find`, que pega o primeiro nó de `entrega`. Assim a subconsulta do lote da tela não é conferida pelo índice; só a ausência de `Seq Scan` vale para ela. O `EXPLAIN` da lista (`lote-da-tela.int.test.ts:195-199`) confere todos os nós de `entrega`. Vale alinhar os dois, já que a tabela diz que a consulta dos lotes "agora leva a subconsulta".
3. **O 404 do caso do só substituído.** `lote-da-tela.int.test.ts:131` confere só o status 404. Comparar também o código com o do id inexistente, como faz o caso de isolamento, prova que é "responde como inexistente" de verdade (regra 10, item 6).

## tenancy-guardian · 2ª rodada · APROVADO · 2026-12-01 22:38:42 · `tasks/prd-correcao-e-atencao/2_task.md`

VEREDITO: APROVADO
Tabelas verificadas: nenhuma tabela nova nesta rodada. O diff não traz migration. `entrega` e `atividade_aplicada` só aparecem em consulta.
Queries verificadas: `SemanaRepository.consultasDosItens`, na parte dos lotes (`packages/core/src/semana/semana.repository.ts:233-262`). A mudança só reformata o `select` e acrescenta um comentário. O `where` continua filtrando pela escola e pelo ano do contexto, pelo tipo, pelo `idDoLoteDaTela` e por `#daProfessora`. `loteDaTela` (`packages/core/src/atividade/lote-da-tela.ts`) só ganhou documentação, que agora avisa que ele não aplica escopo e depende do escopo de quem o chama. A lógica dele não mudou. O EXPLAIN da Semana passou a conferir todos os nós de `entrega`. O nó `entrega_pkey` é aceito só quando a condição é `id = (SubPlan)`, e o teste exige que a subconsulta passe por `entrega_turma_idx` com `escola_id` e `turma_id` na condição.
Teste de isolamento: presente e efetivo. O caso do 404 no lote-da-tela.int.test.ts agora compara o status e o código de erro da aplicação que só tem o lote substituído com os de um UUID inexistente. Isso cobre a regra 10, item 6: se as duas respostas divergirem, o teste quebra.
Bloqueantes: nenhum. As oito recomendações da rodada 1 aparecem no diff: comentário do `loteDaTela`, caso do 404, fixture, EXPLAIN da Semana, ordem do export, comentário do cast, linha em "Arquivos previstos" e TODO.md.
Recomendações:
- `apps/api/test/atividade.fixture.ts:197-202`: a constante `INSTANTE_BASE_DOS_LOTES` entrou entre o JSDoc de `idDeLoteNaPosicao` e a função. Com isso o bloco de documentação da função não fica mais ligado a ela. A constante e o comentário dela devem ir para antes desse JSDoc.

## conformidade-reviewer · 2ª rodada · APROVADO · 2026-12-01 22:38:48 · `tasks/prd-correcao-e-atencao/2_task.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum novo nesta rodada. O diff desde a 1ª rodada só mexe em teste, fixture, comentário, ordem de export, `TODO.md` e no próprio `2_task.md`. Nenhum caminho de escrita em `Nota` mudou. Na rodada 1 a tarefa só lia; todos com autor humano? sim
Decisão autônoma sobre aluno: ausente
Aprovação registrada: ok. Nada nesta rodada toca a aprovação, a validação ou a auditoria. A cláusula `idDoLoteDaTela` continua escondendo o lote substituído da tela. O comentário novo em `packages/core/src/semana/semana.repository.ts:232` deixa claro que é essa cláusula, e não o tipo, que garante isso.
Supervisão do tutor: ok (fora do escopo, nada mudou)
Autonomia declarada e visível: sim (nada mudou; os textos da governança são os da rodada 1)

Conferência das correções da ordem `.processo/ordens/2_task-r1.md` (eram recomendações, não exigências):
- 1, o 404 do lote só substituído: feito. `lote-da-tela.int.test.ts:131-134` compara o status e o `erro.codigo` com os de um id inexistente.
- 2, o escopo herdado: feito. O JSDoc de `AplicacaoDoLote` e o de `loteDaTela` (`packages/core/src/atividade/lote-da-tela.ts:87-90` e `:29-30`) dizem que o escopo vem de quem chama.
- 3, o relógio da fixture: feito. `INSTANTE_BASE_DOS_LOTES` é tomado uma vez só (`apps/api/test/atividade.fixture.ts:202`).
- 4, o `EXPLAIN` da Semana: feito. Agora confere todos os nós de `entrega` e exige que o `entrega_turma_idx` apareça no plano.
- 5, `Arquivos previstos`: a linha de `tools/guardas/tabelas-do-nucleo.mjs` entrou.
- 6, a ordem dos exports em `packages/core/src/index.ts`: corrigida.
- 7, o comentário do cast: feito. O bloco de mutação do `2_task.md:229` cita o comentário do `where`, que continua igual em `semana.repository.ts:254`, então o bloco ainda casa.

Minhas recomendações da 1ª rodada foram encaminhadas:
- **Números da governança que não fecham entre si:** entraram no `TODO.md` com o caminho para o Validador.
- **Analista sem contar o substituído em dobro:** ficou com a 5.0. A tabela de testes dela (`5_task.md:48`) já pede "desempenho e histórico contam a aplicação uma vez".

Bloqueantes: nenhum
Recomendações:
- Na 5.0, o caso "desempenho e histórico contam a aplicação uma vez" deveria citar o Analista pelo nome (`analista.repository.ts:128`, que conta só `aprovada`). Assim a cobertura não fica implícita na palavra "desempenho".

## privacy-guardian · 2ª rodada · APROVADO · 2026-12-01 22:38:55 · `tasks/prd-correcao-e-atencao/2_task.md`

VEREDITO: APROVADO

Esta é a rodada 2. Auditei só o diff desde a rodada 1 (`.processo/ordens/diff-2task-r2.txt`) e o que ele afeta. A rodada 1 não exigiu nenhuma correção. As duas recomendações que fiz foram aplicadas.

Campos pessoais tocados: nenhum. O diff mexe em teste, fixture, comentários, na ordem dos exports, na quebra de linha de um select e em documentos do processo. Não há migration nem coluna nova, e nenhum DTO de saída mudou.

Fora da tabela de dados do docs/lgpd.md: nada.

Autorização por objeto: ok.
- O que eu tinha recomendado na rodada 1 foi feito. A aplicação que só tem o lote substituído agora é comparada com um id inexistente, pelo status e pelo `erro.codigo` (`apps/api/src/atividade/correcao/lote-da-tela.int.test.ts:131-134`). A comparação segue o mesmo modelo do caso de isolamento entre escolas, nas linhas 142-147. Com isso a regra 20, item 6, fica provada também nesse caminho.
- O JSDoc de `AplicacaoDoLote` e o de `loteDaTela` agora dizem que as colunas têm de vir de uma consulta já limitada pela escola do contexto, e que o trecho não faz esse filtro sozinho (`packages/core/src/atividade/lote-da-tela.ts:9-12` e `:29-30`). Eram a recomendação 2 da ordem, do tenancy-guardian.

Logs: limpos. O diff não adiciona nenhum log.

Auditoria: presente. A tarefa só lê, e o diff não cria leitura nova por coordenação ou rede, exportação nem alteração de nota ou de permissão.

Envio externo: nenhum.

Seed/fixture: sintético. `INSTANTE_BASE_DOS_LOTES` em `apps/api/test/atividade.fixture.ts:202` só muda como os ids dos lotes semeados são ordenados. Não entra dado de pessoa.

Bloqueantes: nenhum.

O resto do diff não afeta a regra 20:
- O `EXPLAIN` da Semana agora confere todos os nós de `entrega`, e não só o primeiro.
- O cast de `estado` ganhou um comentário dizendo que quem o garante é a cláusula `idDoLoteDaTela`.
- Os exports de `packages/core/src/index.ts` foram reordenados.
- Entrou uma linha em "Arquivos previstos" do `2_task.md`.
- O `TODO.md` ganhou três itens, que citam só arquivos e regras, sem dado de pessoa.

Recomendações: nenhuma nova. Continua valendo a da rodada 1 que não foi aplicada, agora registrada em "Recomendações sem aplicar" do `2_task.md` e destinada ao Validador: a API ainda pode aceitar `?estado=substituida` na rota da governança. A próxima tarefa que mexer nessa rota deve confirmar que a resposta continua sem campo a mais.

## revisor-geral · 2ª rodada · APROVADO · 2026-12-01 22:39:23 · `tasks/prd-correcao-e-atencao/2_task.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok
Portão local: carimbo válido ("portão local válido para o código atual (typecheck, lint, segredo, dependencias, unidade, alvo)")
Bloqueantes: nenhum

As sete correções da ordem `.processo/ordens/2_task-r1.md` estão na árvore.

1. **Código do erro no 404.** O caso do lote só substituído agora compara status e `erro.codigo` com os de um id inexistente (`apps/api/src/atividade/correcao/lote-da-tela.int.test.ts:131-134`).
2. **Escopo herdado documentado.** O comentário de `AplicacaoDoLote` e o de `loteDaTela` dizem que o escopo vem de quem chama (`packages/core/src/atividade/lote-da-tela.ts`).
3. **Instante-base fixo.** A fixture toma o instante uma vez só (`INSTANTE_BASE_DOS_LOTES`), e a ordem por id deixa de depender da demora do `insert`.
4. **`EXPLAIN` da Semana.** O teste confere todos os nós de `entrega`, não só o primeiro. O nó lido pela chave primária só passa se a condição for exatamente `id = (SubPlan)`, e o índice da turma tem de aparecer no plano (`apps/api/test/semana-itens.int.test.ts:456-474`).
5. **Arquivo que faltava.** `tools/guardas/tabelas-do-nucleo.mjs` entrou na tabela "Arquivos previstos".
6. **Ordem do export.** O export de `lote-da-tela` saiu do meio dos exports do `correcao-de-objetiva.repository` (`packages/core/src/index.ts`).
7. **Comentário do cast.** Há um comentário ligando o `sql<EstadoDeItemDoDia>` à cláusula `idDoLoteDaTela` (`packages/core/src/semana/semana.repository.ts:239`).

O bloco de mutação da Semana continua casando com o código, inclusive com a linha de comentário que ele cita. A tabela "Sem aplicar" foi copiada para o documento e as três entradas novas do `TODO.md` também estão lá.

Recomendações:
- **Comentário da fixture separado da função.** Em `apps/api/test/atividade.fixture.ts:197-202`, a constante nova entrou entre o comentário de `idDeLoteNaPosicao` e a função. Agora há dois comentários seguidos acima da constante, e a função ficou sem o dela.
  - Mover `INSTANTE_BASE_DOS_LOTES`, com o comentário próprio, para antes do comentário da função.
  - Trocar "uma hora à frente de agora" por "uma hora à frente do instante em que a fixture carregou".
- **Número de linha velho no documento.** O "Ler antes" do `2_task.md` aponta `semana.repository.ts:233,267`, mas essas linhas mudaram. Vale citar a consulta pelo nome (`lotes`) em vez do número.

## infra-guardian · 2ª rodada · APROVADO · 2026-12-01 22:39:25 · `tasks/prd-correcao-e-atencao/2_task.md`

VEREDITO: APROVADO
Caminho quente tocado: nenhum. É leitura na tela do professor: correção, lista da turma, Semana e governança. Não há escrita nova, fila, IA nem migration.
Rate limit: ok. Nenhuma rota nova ou alterada nesta rodada.
Fila e prioridade: ok. Não se aplica nesta rodada.
Concorrência: protegida. A 2.0 só lê. O caso de abrir o destaque enquanto o recorrigido é aprovado foi passado à 5.0, subtarefa 5.4.
Índice e paginação: ok. O `EXPLAIN` da Semana (`apps/api/test/semana-itens.int.test.ts:456-475`) agora confere todo nó de `entrega`. O lote lido entra por `entrega_pkey` com `id = (SubPlan n)`, e a subconsulta desce por `entrega_turma_idx` com `escola_id` e `turma_id` na condição. Não há `Seq Scan`. O portão em `.processo/portao-2.log` (22:37, depois do diff) saiu verde contra o Postgres 18 do compose, com as 24 mutações vermelhas.
Degradação de IA: não se aplica.
Migration: não se aplica.
Métrica e alerta: ok. Nenhum caminho quente novo.
Bloqueantes: nenhum.

As 7 correções da ordem `.processo/ordens/2_task-r1.md` foram feitas:
1. O 404 do lote só substituído agora compara status e `erro.codigo` com os de um id inexistente (`lote-da-tela.int.test.ts:131-134`).
2. O JSDoc de `AplicacaoDoLote` e o de `loteDaTela` dizem que o escopo vem de quem chama.
3. O instante-base da fixture é tomado uma vez só, em `INSTANTE_BASE_DOS_LOTES`.
4. O `EXPLAIN` da Semana confere todo nó de `entrega`, e não só o primeiro.
5. `tools/guardas/tabelas-do-nucleo.mjs` entrou em "Arquivos previstos".
6. O export de `lote-da-tela` em `packages/core/src/index.ts` foi reordenado.
7. O cast `sql<EstadoDeItemDoDia>` em `semana.repository.ts:232` ganhou o comentário que o liga à cláusula `idDoLoteDaTela`.

O TODO.md e a tabela "Recomendações sem aplicar" do `2_task.md` também receberam o que a ordem pedia.

Recomendações:
- `apps/api/test/atividade.fixture.ts:197-203`: o `INSTANTE_BASE_DOS_LOTES` ficou entre o JSDoc de `idDeLoteNaPosicao` e a função. O editor agora mostra esse JSDoc na constante e não na função. Basta subir a constante para antes do bloco de comentário.
- `apps/api/test/semana-itens.int.test.ts:466`: a regex `^\(id = \(SubPlan \d+\)\)$` depende de como o Postgres escreve a subconsulta no `EXPLAIN`. Se uma versão futura mudar esse rótulo, o teste fica vermelho por formato, e não por regressão de índice. Vale casar só `id = (SubPlan` ou registrar isso para quando o Postgres for atualizado.

## test-engineer · 2ª rodada · APROVADO · 2026-12-01 22:39:39 · `tasks/prd-correcao-e-atencao/2_task.md`

VEREDITO: APROVADO

Cenários exigidos: esta rodada só confere as quatro mudanças de teste que a ordem da rodada 1 exigia (`.processo/ordens/2_task-r1.md`). O que não mudou desde a rodada 1 aprovada não foi reauditado.
- Item 1: a aplicação que só tem o lote substituído tem de responder igual a uma aplicação que não existe, no status e no código do erro.
- Item 3: a ordem dos lotes semeados não pode depender de quanto tempo o `insert` de cada um leva.
- Item 4: o `EXPLAIN` da Semana tem de conferir todos os nós de `entrega`, inclusive a subconsulta do lote da tela.
- Os itens 2, 6 e 7 da ordem mexem só em comentário e na ordem dos exports. Conferi que o bloco de mutação da Semana (`2_task.md:227-232`) ainda acha o comentário do `where`, que não mudou.

Cobertos:
- **Item 1, o código do erro no 404** (`lote-da-tela.int.test.ts:131-134`). O caso agora compara status e código com os de um id sorteado, igual ao caso de isolamento da linha 147, e o `toBe(404)` separado impede que dois corpos sem erro passem como iguais.
- **Item 3, o instante-base dos ids** (`atividade.fixture.ts:202`). `INSTANTE_BASE_DOS_LOTES` é lido uma vez, quando o módulo carrega, então a ordem entre as posições 4 e 5 do caso do substituído não muda com o tempo do `insert`. A folga de uma hora sobre os lotes que a rota cria continua valendo dentro de uma execução.
- **Item 4, o `EXPLAIN` da Semana** (`semana-itens.int.test.ts:457-471`). A asserção ficou mais forte, não mais fraca:
  - todo nó de `entrega` passa pelo `entrega_turma_idx`, com condição que cita escola e turma;
  - a única exceção é o `entrega_pkey`, e só com a condição exata `(id = (SubPlan n))`;
  - o plano dos lotes tem de conter um nó que desce pelo índice da turma (a subconsulta);
  - continua a exigência de nenhum `Seq Scan`.

  Antes, o `find` só pegava o primeiro nó e não olhava os outros.
- **Rodei os testes:** `npx vitest run` dos dois arquivos deu 2 arquivos e 29 casos verdes.
- Não há `.skip`, teste comentado nem mock novo, e esta rodada não toca IA nem concorrência.

Bloqueantes: nenhum.

Recomendações:
- `apps/api/test/atividade.fixture.ts:197-202`: o comentário novo da constante entrou entre o JSDoc de `idDeLoteNaPosicao` e a função. Com isso, o JSDoc antigo passa a documentar a `const`, e a função fica sem documentação no editor. A correção é pôr a constante e o comentário dela acima do bloco antigo. No mesmo bloco, "uma hora à frente de agora" pode passar a dizer "do instante em que o módulo carrega".
- `apps/api/test/semana-itens.int.test.ts:462`: a regex `^\(id = \(SubPlan \d+\)\)$` depende de como o Postgres escreve a SubPlan, e essa escrita já mudou entre versões. Se a imagem do banco de teste for atualizada, o caso pode ficar vermelho sem nenhuma regressão. Vale anotar isso perto da regex, ou aceitar também a forma nova, que é `(SubPlan n).col1`.
