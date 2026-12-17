# Achados das revisões — `tasks/prd-agentes/4_task.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## conformidade-reviewer · 1ª rodada · APROVADO · 2026-12-17 04:40:22 · `tasks/prd-agentes/4_task.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum nesta tarefa. A 4.0 grava em `suspensao_pela_turmma` (linha de escola nula) e em `auditoria`, e não toca `Nota`, `Correcao` nem lote. Todos com autor humano? Não se aplica: não há caminho novo.

Decisão autônoma sobre aluno: ausente. A suspensão em todas é uma trava que um operador aciona à mão e que fica na auditoria. Ela só desliga a função e não decide nada sobre a trajetória de nenhum aluno.

Aprovação registrada: ok. Nenhuma saída de IA nova chega ao aluno. A porta da suspensão (`packages/core/src/ia/suspensao.repository.ts:57`) já lê a linha global (`or(eq(escolaId), isNull(escolaId))`). Por isso a global tem sobre o lote pendente o mesmo efeito da suspensão na escola (RF12): o lote só pode ser rejeitado e nada é publicado sem humano. A exceção da D47 continua só no tutor.

Supervisão do tutor: ok. A suspensão em todas desliga o Tutor por igual, e o caso `suspende a ferramenta em todas` mostra o `FUNCAO_SUSPENSA` em A e em B. O que o professor vê do uso não muda.

Autonomia declarada e visível: sim. A coordenação continua vendo a suspensão da Turmma, global inclusive, pela porta `SuspensaoRepository.vigentes`. Cada escola existente recebe sua linha `funcao.suspensa_pela_turmma` / `funcao.retomada_pela_turmma`, e ela aparece como "Turmma", sem o apelido do operador (`autorParaAEscola`, `packages/core/src/auditoria/acoes.ts:977-993`). Isso responde ao item 6: o que foi desligado, por quem (Turmma) e quando, na auditoria da escola e no dossiê. A Turmma e a coordenação continuam independentes (RF10), como mostram os casos `a Turmma em todas e a coordenação em A` e `em todas e na escola, em sequência`.

Itens 7 a 9: nada a observar. A tarefa não cria sinal sobre o aluno nem sobre o professor, nem indicador, ranking ou leitura de conversa. O log leva só o evento e os ids (`funcoes.service.ts:159` e `:177`), e o teste procura o apelido no texto inteiro do log.

Também conferi:
- **Tudo ou nada.** A auditoria passa pelo `tx` em `saveEmTodasAsEscolas`, e os dois casos com o gatilho em B mostram que nada fica gravado.
- **A porta única da auditoria se manteve.** `insertAuditoriaEmCadaEscola` mora em `auditoria-insert.repository.ts` e só é chamado pelo `AuditoriaRecorder`. Ele recusa contexto com escola, usuário no contexto e ação com finalidade (`auditoria-recorder.ts:690-692`), e cada recusa tem caso em `auditoria.int.test.ts`.
- **O runbook da volta trata o risco do item 6.** O código anterior reabriria uma função suspensa por incidente. A lista `volta-da-f11` mostra o que seria reaberto, e as duas saídas (retomar pelas rotas, ou a coordenação suspender) deixam registro. O runbook proíbe fabricar a suspensão da coordenação com um `insert` à mão.

Bloqueantes: nenhum.

Recomendações:
1. `docs/runbook.md:1706`: "Cada retomada audita e avisa a escola". O código das rotas não manda aviso nenhum (`funcoes.service.ts:150-179`). A escola só fica sabendo pela linha de auditoria e pela Governança. Sugiro trocar por "audita, na escola, o que a Governança mostra" para o runbook não prometer uma notificação que não existe.
2. `TODO.md`, item da 4.0: quando a F12 for implementada, o par suspensa/retomada da escola criada no meio de uma suspensão em todas precisa de teste no dossiê. Sem ele, a auditoria da escola nova mostra "retomada" sem a "suspensa" antes. O registro está certo; isto é só um lembrete para quem abrir o PRD da F12.
3. `apps/api/test/volta-da-f11.int.test.ts:12-18`: o `blocoDoRunbook` é uma cópia local da função de `volta-da-f6f.int.test.ts`. Extraí-lo para um fixture compartilhado evitaria que as duas cópias se separem com o tempo.

Arquivos auditados:
- apps/api/src/operacao/funcoes/funcoes.service.ts
- apps/api/src/operacao/funcoes/suspensao-pela-turmma.repository.ts
- apps/api/src/operacao/funcoes/funcoes.controller.ts
- packages/core/src/auditoria/auditoria-recorder.ts
- packages/core/src/auditoria/auditoria-insert.repository.ts
- packages/core/src/ia/suspensao.repository.ts
- apps/api/test/operacao-funcoes-em-todas.int.test.ts
- apps/api/test/volta-da-f11.int.test.ts
- docs/runbook.md
- TODO.md

## tenancy-guardian · 1ª rodada · APROVADO · 2026-12-17 04:40:27 · `tasks/prd-agentes/4_task.md`

VEREDITO: APROVADO

Tabelas verificadas: nenhuma tabela nova nesta tarefa. A `suspensao_pela_turmma` já vinha da 3.0, com a linha global de `escola_id` nulo como exceção da regra 10, item 1, declarada no `docs/modelo-de-dados.md`. A `auditoria` não mudou de esquema: ganha a linha global e uma linha por escola existente, cada uma com o `escola_id` real dela. Não há `anoLetivoId`, e não precisa: a suspensão não varia por período. Os ids são UUID.

Queries verificadas:
- `apps/api/src/operacao/funcoes/suspensao-pela-turmma.repository.ts:84` (`suspenderEmTodas`): o insert tem `escolaId: null` fixo e nenhuma escola vem do cliente. O `onConflictDoNothing` cai sobre o índice parcial.
- `.../suspensao-pela-turmma.repository.ts:98` (`retomarEmTodas`): o `where` tem `escola_id is null`, a função e `retomada_em is null`. Não alcança a linha de uma escola nem a da coordenação.
- `.../suspensao-pela-turmma.repository.ts:109` (`vigentesEmTodas`): lê só a linha de escola nula que ainda vale.
- `packages/core/src/auditoria/auditoria-insert.repository.ts:40` (`insertAuditoriaEmCadaEscola`): é um `insert … select from escola`. Só o `AuditoriaRecorder.saveEmTodasAsEscolas` chama, e ele recusa contexto com escola, usuário no contexto, entidade que exige escola e ação com finalidade. Está registrado na lista fechada de `tools/guardas/escopo-dos-repositories.ts`.
- As três rotas novas de `apps/api/src/operacao/funcoes/funcoes.controller.ts` não recebem `escolaId` nem no corpo nem na query. O corpo é estrito: `suspenderPelaTurmmaRequestSchema` recusa `escolaId`, o que `contracts.test.ts` prova, e o retomar só aceita corpo vazio. As rotas são `@OperacaoRoute` e estão na varredura C46 de `operacao-isolamento.int.test.ts` (17 rotas): uma sessão de escola recebe a mesma resposta de uma rota que não existe.
- A linha de auditoria que vai para cada escola leva só a função, o motivo de lista fechada e `emTodas`. Repete o `entidade_id` da global, o que não revela nenhum dado de outra escola.
- Chave fora do catálogo e retomada do que não está suspenso respondem o mesmo `NAO_ENCONTRADO`, com teste.
- Os métodos `@Unscoped` (linhas 84, 98 e 109) têm justificativa escrita "painel do operador: …", conferida por `architecture.test.ts`, cuja lista de métodos é exata.
- Não há consulta da camada rede.

Teste de isolamento: presente e efetivo, em `apps/api/test/operacao-funcoes-em-todas.int.test.ts`. Tirando mentalmente as cláusulas de escopo:
- Sem o `isNull(escolaId)` em `retomarEmTodas`, a linha de A também fecha. O caso `em todas e na escola, em sequência` quebra (`daEscolaNoBanco(a)` vazio, linha 352).
- Sem o mesmo termo em `vigentesEmTodas`, `tutor_com_o_aluno`, suspensa só em A, aparece em `emTodas`. O caso `as sete funções…` quebra (linhas 220-221).
- Sem o termo da função, o caso `com duas funções suspensas em todas` quebra.

Bloqueantes: nenhum.

Recomendações:
- `apps/api/src/operacao/funcoes/suspensao-pela-turmma.repository.ts:22-29`: o docblock da classe ainda diz que a Operação suspende "numa escola" e que "a escola vem do caminho". Não vale mais para os três métodos em todas, que não têm escola. Atualizar o texto.
- O módulo `operacao/funcoes` passou para sete métodos `@Unscoped` (seis no `SuspensaoPelaTurmmaRepository` e um no `EscolaDoCaminhoRepository`). A regra 10, item 9, trata uma terceira exceção no mesmo módulo como sinal de problema no desenho. Na 3.0 isso foi para a retro como exceção declarada da Operação, e agora pesa mais: vale registrar na regra, ou na `techspec.md` §6, que o painel do operador é a exceção declarada a essa contagem, em vez de deixá-la só na retro.

## infra-guardian · 1ª rodada · APROVADO · 2026-12-17 04:40:40 · `tasks/prd-agentes/4_task.md`

VEREDITO: APROVADO
Caminho quente tocado: nenhum. São rotas do painel da Operação. O pedido e a fila já liam a linha global desde a 3.0 (`packages/core/src/ia/suspensao.repository.ts:57`), e esta tarefa não muda essa leitura.
Rate limit: ok. O `rl:op` conta por operador, não por IP. O caso `acima do rl:op do operador` prova o 429 sem nada suspenso e prova que outro operador segue atendido.
Fila e prioridade: ok. Nenhum job foi criado. O `insert … select` sobre `escola` é uma instrução só, dentro da transação. Com dez escolas a escrita é trivial, e a passagem para lote acima de mil escolas já está na `techspec.md` §13.
Concorrência: protegida.
- Suspender duas vezes ao mesmo tempo esbarra no índice único parcial `suspensao_pela_turmma_uma_vigente`, com `NULLS NOT DISTINCT` (o nulo conta como valor), mais `onConflictDoNothing` com `returning`. Só quem criou a linha audita e loga.
- Na retomada, o `update … where retomada_em is null returning` decide sozinho quem fecha a linha.
- A auditoria global e a de cada escola estão na mesma transação, então ou grava tudo ou não grava nada. Os casos `suspender em todas com a auditoria de B lançando` e `retomar em todas com a auditoria de B lançando` provam isso.
- A corrida tem teste com `WriteBlockTrigger` e `esperarNaTrava`, e a asserção é a contagem de linhas, não o tempo.
- As chaves estrangeiras de `auditoria.escola_id` põem `FOR KEY SHARE` nas linhas de `escola` por milissegundos. Nenhum caminho quente trava `escola` com `FOR UPDATE`.
Índice e paginação: ok. `suspensao_pela_turmma` não cresce com aluno, e as leituras novas usam o índice parcial de `(funcao, escola_id)`. O `insert` em `auditoria` não tem leitura com junção que dependa de estatística. A lista do runbook roda à mão, fora do horário de aula.
Degradação de IA: não se aplica.
Migration: não se aplica. A tarefa não tem migration, e a `0079` (1.0) só expande. O runbook ganhou "Voltar o código depois da agentes 4.0 (rollback)", e `volta-da-f11.int.test.ts` roda o bloco dela.
Métrica e alerta: ok. Fora do caminho quente, as rotas ficam com a métrica HTTP geral. Não há alerta novo.
Bloqueantes: nenhum.

Os 23 casos de `operacao-funcoes-em-todas.int.test.ts` e `volta-da-f11.int.test.ts` passaram nesta rodada.

Recomendações:
- `packages/core/src/auditoria/auditoria-insert.repository.ts:39`: o custo da instrução cresce com o número de escolas, e nada avisa quando chega perto do limite da §13. Vale emitir, nos logs `operacao.funcao.suspensa` e `operacao.funcao.retomada`, a quantidade de linhas por escola gravadas (o `rowCount` do `insert … select`), só o número. Assim a troca para lote é decidida por medida, não por contagem manual.
- `docs/runbook.md`, bloco `volta-da-f11: lista`: o `join escola e on e.id = t.escola_id or t.escola_id is null` cruza cada suspensão global com todas as escolas. Com dez escolas é irrelevante. Se `escola` passar de centenas de linhas, vale separar em dois `select` com `union all`, um da linha de escola e outro da global, para a lista continuar instantânea na hora da volta.

Arquivos auditados:
- apps/api/src/operacao/funcoes/funcoes.service.ts
- apps/api/src/operacao/funcoes/suspensao-pela-turmma.repository.ts
- packages/core/src/auditoria/auditoria-insert.repository.ts
- packages/core/src/auditoria/auditoria-recorder.ts
- apps/api/test/operacao-funcoes-em-todas.int.test.ts
- apps/api/test/volta-da-f11.int.test.ts
- docs/runbook.md

## privacy-guardian · 1ª rodada · APROVADO · 2026-12-17 04:40:43 · `tasks/prd-agentes/4_task.md`

VEREDITO: APROVADO

Campos pessoais tocados: só o apelido do operador da Turmma. Ele fica em `suspensao_pela_turmma.suspensa_por` e `retomada_por` na linha de escola nula, e em `auditoria.autor_operador`, na linha global e numa linha por escola existente. Nenhum dado de aluno, professor ou coordenação é lido, gravado ou devolvido. Os campos `antes` e `depois` da auditoria guardam só a função, o motivo, que vem de lista fechada, as datas e `emTodas`.

Fora da tabela de dados do docs/lgpd.md: nada. A tabela já cobre os dois usos:
- linha 113: a `suspensao_pela_turmma` com `escola_id` nulo na linha "em todas";
- linha 115: o apelido na auditoria da escola, que a escola lê como "Turmma".

Autorização por objeto: ok.
- As três rotas novas usam `@OperacaoRoute()`. Sessão de coordenador, professor ou aluno, desafio sem segundo fator, cookie de escola ou nenhuma credencial recebem a mesma resposta de rota inexistente (`apps/api/test/operacao-isolamento.int.test.ts`).
- Não há id de escola na URL nem no corpo: `suspenderPelaTurmmaRequestSchema` é estrito e recusa `escolaId`.
- Chave fora do catálogo e retomar o que não está suspenso respondem o mesmo `NAO_ENCONTRADO`.
- `retomarEmTodas` alcança só a linha de escola nula, então não fecha a suspensão da escola nem a da coordenação.

Logs: limpos. `funcoes.service.ts` só emite `operacao.funcao.suspensa` e `operacao.funcao.retomada`, com os ids do contexto. O caso `suspender e retomar em todas logam só o evento…` procura no log inteiro o apelido, os nomes sintéticos, a função e o motivo, e não acha nenhum.

Auditoria: presente. Suspender e retomar em todas gravam a linha global e uma por escola existente, na mesma transação, tudo ou nada. Isso está provado com o gatilho que lança na auditoria da escola B. Para a escola, `listDaEscola` troca o apelido por "Turmma" (`packages/core/src/auditoria/autor-para-a-escola.ts`). A troca vale para qualquer linha, então cobre também as que o `insert … select` grava.

Envio externo: nenhum. A tarefa não chama IA.

Seed/fixture: sintético. São apelidos e escolas criados pelos fixtures, como `ana-ops`, "Escola sintética" e "Professora Sintética".

Pergunta de fechamento: a tarefa não muda o que o sistema guarda sobre um aluno nem para onde isso vai. As linhas novas da auditoria são sobre a escola e não têm titular escolar, e o arquivo do titular já tira o autor do ato (D85, `packages/core/src/titular/leitura-do-titular.ts:594`).

Bloqueantes: nenhum.

Recomendações:
1. Em `apps/api/test/operacao-funcoes-em-todas.int.test.ts`, um caso que leia, pela `AuditoriaRepository.listDaEscola` de uma das três escolas, a linha que `insertAuditoriaEmCadaEscola` gravou, e confira `autorOperador === 'Turmma'` sem o apelido. Hoje isso só está provado pelo caminho da 3.0 (`apps/api/test/operacao-funcoes.int.test.ts:476`), não pela linha que nasce do `insert … select` cru.
2. `insertAuditoriaEmCadaEscola` (`packages/core/src/auditoria/auditoria-insert.repository.ts:40-46`) grava em toda linha de `escola`, sem filtro de estado. Quando a F12 trouxer o fim de contrato, a escola em encerramento continuaria recebendo linhas com o apelido do operador. Vale registrar isso junto da nota da F12 que esta tarefa já pôs no `TODO.md`.
3. Em cada suspensão em todas, o apelido vai para N linhas de auditoria, uma por escola. Está coberto pela linha 115 do `docs/lgpd.md` e sai com a retenção de cada escola. Vale citar na mesma linha que, "em todas", vai uma cópia para cada escola, para quem atende a um pedido do próprio operador saber onde procurar.

Arquivos auditados:
- apps/api/src/operacao/funcoes/funcoes.service.ts
- apps/api/src/operacao/funcoes/funcoes.controller.ts
- apps/api/src/operacao/funcoes/suspensao-pela-turmma.repository.ts
- packages/core/src/auditoria/auditoria-insert.repository.ts
- packages/core/src/auditoria/auditoria-recorder.ts
- apps/api/test/contracts.test.ts
- apps/api/test/operacao-funcoes-em-todas.int.test.ts
- docs/runbook.md (o bloco SQL da volta lista só a função, o id da escola e `em_todas`)

## revisor-geral · 1ª rodada · APROVADO · 2026-12-17 04:40:52 · `tasks/prd-agentes/4_task.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok. As quatro divergências estão registradas no `N_task.md`, na `techspec.md` §4 (o parágrafo "Agentes, 4.0") e no `cenarios.md` §2. Conferi que o `painel.repository.ts` não tem nenhum `insert … select` que escreva, então levar a escrita para a porta única da auditoria era o caminho que a regra 20, item 10, permitia.
Portão local: carimbo válido (typecheck, lint, segredo, dependências, unidade e alvo, sobre o código atual)
Bloqueantes: nenhum

Recomendações:
1. `packages/core/src/auditoria/auditoria-recorder.ts:52`: `saveEmTodasAsEscolas` aceita qualquer `AcaoDeAuditoria` cuja entidade possa ficar sem escola. Hoje `rede.criada`, `rede.orcamento_ia_alterado`, `job.reprocessado` e `job.descartado` passariam pelas recusas e gravariam uma linha na auditoria de cada escola. O docblock de `insertAuditoriaEmCadaEscola` diz que só a suspensão e a retomada a usam, mas a restrição está só no texto, e o tipo aceita as outras. Sugestão: restringir o parâmetro de tipo a `'funcao.suspensa_pela_turmma' | 'funcao.retomada_pela_turmma'` ou recusar com uma lista fechada, com um caso no `auditoria.int.test.ts`.
2. `apps/api/src/operacao/funcoes/suspensao-pela-turmma.repository.ts:22-29`: o docblock da classe ainda diz "suspende e retoma uma função numa escola" e "a escola vem do caminho". Isso não vale para os três métodos em todas. O `tenancy-guardian` já apontou; repito porque é comentário afirmando o que o código não faz (pergunta 7 da autoconferência).
3. `docs/runbook.md:1704-1714`: o texto anuncia "decida **uma** das duas saídas" e em seguida numera três itens. O item 1 (listar) é um passo, não uma saída. Sugestão: tirar a lista da numeração e deixar só as duas saídas. Na mesma seção, "Cada retomada audita e avisa a escola" promete um aviso que o código não envia (o `conformidade-reviewer` já apontou).
4. `apps/api/test/volta-da-f11.int.test.ts:14-19`: `blocoDoRunbook` é uma cópia da função de `volta-da-f6f.int.test.ts`. Isso é um segundo jeito de fazer algo que o projeto já faz; vale extrair para um fixture compartilhado.
5. `apps/api/test/operacao-funcoes-em-todas.int.test.ts:133` e `volta-da-f11.int.test.ts:40`: o `afterEach` apaga toda linha global (`escola_id is null`), e não só as da função do caso. Hoje é seguro porque `fileParallelism: false` faz os arquivos rodarem um de cada vez. Se a integração passar a rodar arquivos em paralelo, estes dois `afterEach` apagam a global de outra suíte. O caso de `classificacao-da-coordenacao.int.test.ts:34` filtra pela função, e é o modelo a seguir.

## test-engineer · 1ª rodada · REPROVADO · 2026-12-17 04:42:31 · `tasks/prd-agentes/4_task.md`

VEREDITO: REPROVADO

**Cenários exigidos:**
- **Caminho feliz:** suspender em todas faz A e B recusarem. Retomar em todas faz as duas voltarem a aceitar.
- **GET das sete funções:** `emTodas` aparece só na função suspensa em todas, e uma função suspensa só numa escola não aparece nele.
- **RF9:** a escola criada pelo painel depois da suspensão global herda a suspensão, e depois da retomada o pedido dela passa.
- **RF10:** a suspensão da Turmma em todas e a da coordenação em A são independentes. Também a em todas e a da escola, nos dois sentidos, e duas funções suspensas em todas.
- **RF13, auditoria:** a linha global mais uma por escola existente, ao suspender e ao retomar. A escola criada no meio tem a retomada e não a suspensa.
- **Tudo ou nada:** a auditoria de B lança e nada fica, ao suspender e ao retomar.
- **Corrida:** suspender × suspender em todas.
- **Entrada:** chave fora do catálogo; retomar o que não está suspenso; corpo inválido.
- **Permissão:** sem segundo fator, ou com sessão de escola, a rota responde como inexistente; acima do `rl:op` dá 429.
- **E11:** o operador desativado no meio da escrita.
- **Contrato, log e runbook:** contrato estrito; o log sem apelido, função, motivo nem escola; o bloco do runbook para a volta.

**Cobertos:** todas as linhas da tabela têm caso com o nome citado. Rodei `operacao-funcoes-em-todas.int.test.ts`, `volta-da-f11.int.test.ts` e `auditoria.int.test.ts`: 58 casos, todos verdes. Os 40 blocos de mutação batem com as cláusulas do diff, e não achei bloco vermelho pelo motivo errado. Não há `.skip`, mock que esconda a regra nem provedor pago: a fila é de verdade, com o adaptador falso. O tudo ou nada usa gatilho só em B e conta as linhas no banco. As contagens por escola comparam com `count(*) from escola`, e isso é estável porque a integração roda um arquivo por vez (`fileParallelism: false`).

**Bloqueantes:**
1. `apps/api/test/operacao-funcoes-em-todas.int.test.ts:320`: a corrida suspender × suspender não garante que a segunda chamada esteja de fato esperando, então na prática o caso roda em sequência.
   - **Por quê:** o `WriteBlockTrigger` segura a primeira em `pg_advisory_xact_lock_shared`. Essa espera aparece no `pg_stat_activity` com `wait_event_type = 'Lock'` (evento `advisory`), e a consulta visível é o próprio `insert into "suspensao_pela_turmma"…`. Logo `esperarNaTrava(pool, '%insert into "suspensao_pela_turmma"%')`, que espera só um backend, já é satisfeito pela primeira, assim que `esperarParadas()` retorna. O teste solta a trava sem que a segunda tenha chegado ao banco. Como ela ainda passa pelas guardas, pela sessão, pelo limite e pelo `for share` do autor, quase sempre chega depois do commit da primeira.
   - **Consequência:** o caso fica verde com um "verifica e depois grava" (regra 80, item 7), que só quebra quando as duas se sobrepõem. O cenário do `cenarios.md` §4 e a tabela da tarefa pedem "espera trava ou resposta" da segunda; hoje não se espera nenhuma das duas.
   - **Correção:** esperar dois backends na trava (a primeira na consultiva, a segunda no índice), por exemplo `esperarNaTrava(pool, '%insert into "suspensao_pela_turmma"%', 2)`. Para aceitar também a segunda concluída, como o cenário prevê sob mutação, use `Promise.race([esperarNaTrava(…, 2), segunda])`. Outra saída é filtrar por `wait_event = 'transactionid'`.

**Recomendações:**
- **Mesmo padrão em outros arquivos:** `apps/api/test/operacao-funcoes.int.test.ts:545` (3.0) e `apps/api/test/painel-escrita.int.test.ts:167`, `:192`, `:255`, `:790` e `:813` esperam do mesmo jeito. Vale corrigir no próprio `esperarNaTrava`, ignorando `wait_event = 'advisory'`, numa correção à parte.
- **RF9 diverge da letra do cenário:** a escola nascida pelo painel (`nova`) só é lida pela Operação. Quem faz o pedido e é recusada é outra escola, montada só pela fixture (`depois`, linhas 183–189). O cenário pede o pedido da escola do painel, com ano e professor pela fixture. Ou dê ano e professor à `nova` e faça o pedido dela, ou ajuste o texto.
- **"Retomada, conclui"** só confere o 202 (linhas 163–164 e 189). Falta afirmar que a execução concluiu depois de `fila.ociosa()`.
- **"Gatilho só em B, A antes"** (tudo ou nada): o `insert … select` não tem ordem, e a instrução é atômica sozinha. O que prova a transação é a linha global e a suspensão desfeitas, e isso o teste afirma. Ajuste o texto da tabela.
- **Linha 304:** a contagem da auditoria global de suspensão espera zero absoluto. Já o caso E11 (linha 446) compara com o que havia antes. Faça o mesmo aqui, para não quebrar com sobra de uma execução que morreu no meio.
- **Retomar × retomar em todas em paralelo** (clique duplo) não tem caso. O `where retomada_em is null` resolve a corrida no banco, e a tarefa a deixa de fora. Fica registrado para a validação.

## tenancy-guardian · 2ª rodada · APROVADO · 2026-12-17 05:23:06 · `tasks/prd-agentes/4_task.md`

VEREDITO: APROVADO

Tabelas verificadas: nenhuma tabela nova e nenhuma migration nesta rodada. Fora isso, olhei `suspensao_pela_turmma`, onde a linha de `escola_id` nulo segue a exceção que já está documentada, e `auditoria`, onde `insertAuditoriaEmCadaEscola` grava uma linha por escola.

Queries verificadas:
- `apps/api/src/operacao/funcoes/suspensao-pela-turmma.repository.ts`: só o comentário mudou. A justificativa dos três métodos `@Unscoped` "em todas" diz que eles não têm escola no caminho nem no contexto. Nenhuma query mudou.
- `packages/core/src/auditoria/auditoria-recorder.ts`: `saveEmTodasAsEscolas` agora só aceita as ações de `ACOES_EM_TODAS_AS_ESCOLAS`. A restrição vale no tipo e também em tempo de execução, onde a recusa sai como `acao_desconhecida`. Isso reduz o que pode ser copiado para a auditoria de todas as escolas. A verificação de `finalidade` saiu, e isso é seguro: as duas ações da lista têm `finalidade: null` em `acoes.ts`, e `conferido` continua recusando qualquer valor.
- O fixture `montarEscolaComTurma(…, escolaExistente)` só é usado em teste e tira a sessão da própria escola. A limpeza dos testes passou a apagar só as globais das funções que cada arquivo usa, então um arquivo não apaga mais a linha global de outra suíte.

Teste de isolamento: presente e efetivo. O caso novo em `apps/api/test/operacao-funcoes-em-todas.int.test.ts` lê a auditoria pelo `listDaEscola` no contexto da escola B. Ele quebraria em dois casos:
- Sem o escopo por escola, `listDaEscola` traria também as linhas de A e C, e o `toEqual` de duas linhas falharia.
- Sem `autorParaAEscola`, o apelido do operador apareceria, e o `not.toContain` falharia.

Também conferi que o conteúdo das duas suítes não rastreadas no Git é igual ao do commit `07d3e3e2`.

Bloqueantes: nenhum

Recomendações:
- O `afterAll` de `operacao-funcoes-em-todas.int.test.ts` não apaga mais as escolas e redes que o painel cria. Elas ficam no banco de teste como as da bancada, e cada suíte "em todas" que rodar depois grava uma linha a mais de auditoria nelas. Os testes contam as escolas no banco na hora da consulta, então nada quebra hoje. Ainda assim, vale registrar a decisão no `TODO.md` caso o volume de escolas que sobram comece a pesar no tempo das suítes.

## infra-guardian · 2ª rodada · APROVADO · 2026-12-17 05:23:18 · `tasks/prd-agentes/4_task.md`

VEREDITO: APROVADO
Caminho quente tocado: nenhum. A rodada 2 muda o texto do docblock em `suspensao-pela-turmma.repository.ts` e uma checagem em memória em `auditoria-recorder.ts`. As rotas da Operação e as queries ficaram como estavam na 1ª rodada.
Rate limit: ok. Nada mudou desde a 1ª rodada.
Fila e prioridade: ok. Nenhum job novo e nenhuma fila mexida.
Concorrência: protegida. A correção 1 da ordem está feita. `apps/api/test/operacao-funcoes-em-todas.int.test.ts` agora espera dois backends na trava (`esperarNaTrava(pool, '%insert into "suspensao_pela_turmma"%', 2)`). O primeiro é o que o gatilho para na trava consultiva. O segundo é a outra chamada, parada no índice parcial único. Com isso, a corrida suspender × suspender se sobrepõe de verdade, e um "busca, verifica, grava" seria pego. O helper conta qualquer `wait_event_type = 'Lock'`, então a espera de dois só fecha quando a segunda chamada já está no banco.
Índice e paginação: ok. Nenhuma query nova desde a rodada aprovada.
Degradação de IA: não se aplica.
Migration: não se aplica. A 4.0 não tem migration.
Métrica e alerta: ok. Nenhum código novo no caminho quente e nenhum alerta novo.
Bloqueantes: nenhum.
Recomendações:
- O `saveEmTodasAsEscolas` (`packages/core/src/auditoria/auditoria-recorder.ts`) deixou de recusar `finalidade` e passou a aceitar só as ações de `ACOES_EM_TODAS_AS_ESCOLAS`. As duas ações dessa lista declaram `finalidade: null` em `acoes.ts`, e `#conferida` já recusa finalidade em ação que não a aceita, então não perdemos proteção. Se alguém incluir na lista uma ação com finalidade, vale trazer de volta a checagem que saiu.
- O `afterAll` de `operacao-funcoes-em-todas.int.test.ts` não apaga mais a escola nem a rede que o painel criou. Cada execução deixa uma escola a mais no banco de teste. Hoje o `insertAuditoriaEmCadaEscola` grava uma linha por escola, então essas sobras fazem cada suspensão ou retomada em todas gravar mais auditoria nas execuções seguintes. Isso não muda nenhum resultado, mas uma limpeza periódica do banco de integração resolveria.
- Os dois itens que mandei para o `TODO.md` na 1ª rodada estão lá, com dono. São o log do `rowCount` por escola e a troca do `or t.escola_id is null` por `union all` no bloco `volta-da-f11: lista`. Os dois só valem quando chegar a premissa da §13.

## conformidade-reviewer · 2ª rodada · APROVADO · 2026-12-17 05:23:26 · `tasks/prd-agentes/4_task.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum neste diff. A tarefa trata da suspensão e da retomada de função pela Operação e da auditoria disso. Nenhum dos 12 arquivos alterados escreve em `Nota`, `Correcao` ou num campo de discursiva. Todos com autor humano? Sim, porque não há escrita.

Decisão autônoma sobre aluno: ausente.

Aprovação registrada: ok. Este diff não muda nenhum fluxo de entrega de IA. Os pedidos de teste que agora vão até a execução concluída (`pedidoConcluido` em `apps/api/test/operacao-funcoes-em-todas.int.test.ts:78-82`) geram rubrica antes da aplicação. A D55 permite isso, e a rubrica não é nada sobre o texto de um aluno.

Supervisão do tutor: ok, este diff não toca o tutor.

Autonomia declarada e visível: sim, nada mudou desde a 1ª rodada.

Rodada nova:
- Conferi o diff `5f853b30..07d3e3e2`. Os dois arquivos ainda não registrados no git são idênticos ao snapshot.
- Esta mesa não exigiu correção na 1ª rodada. A minha recomendação daquela rodada foi o item 10 da ordem `.processo/ordens/4_task-r1.md`: o runbook prometia um aviso à escola que o código não manda. Está feito. `docs/runbook.md:1704` agora diz "grava a auditoria da escola … e não manda aviso", e a lista saiu da numeração das duas saídas.
- Os itens que mexem na regra 70, item 6 (a auditoria responde "o que a IA gerou, quem aprovou e quando"), estão corretos:
  - **Item 6 da ordem:** há um caso novo em `operacao-funcoes-em-todas.int.test.ts:272-286`. Ele lê a linha gravada pelo `insert … select` do mesmo jeito que a tela da escola (`listDaEscola`). O autor aparece como "Turmma", sem usuário. O apelido do operador não aparece em nenhum registro e continua nas duas linhas do banco, onde só a Operação lê.
  - **Item 8 da ordem:** `saveEmTodasAsEscolas` agora só aceita as ações de `ACOES_EM_TODAS_AS_ESCOLAS` (`packages/core/src/auditoria/auditoria-recorder.ts:29,62-64`). O tipo restringe isso na compilação e a lista fechada restringe na execução, provada com `@ts-expect-error` em `auditoria.int.test.ts:190-195`. Com isso, uma ação de rede, de suboperador ou de job não vai mais parar na auditoria de todas as escolas.
  - **Item 13 da ordem:** `docs/lgpd.md:115` agora diz que vai uma cópia por escola.
- O resto do diff são correções de teste e textos: a corrida com dois backends esperando, o RF9 com a escola criada pelo painel, a contagem relativa ao que o banco já tinha, os `afterEach` filtrados por função, a §6 da Tech Spec e o `TODO.md`. Nada disso muda o que a regra 70 garante.

Bloqueantes: nenhum.

Recomendações:
- O docblock de `packages/core/src/auditoria/auditoria-insert.repository.ts:35-36` ainda diz "sem finalidade, o que o `AuditoriaRecorder` confere antes de chamar". O diff tirou essa checagem explícita do recorder (o antigo `if (linha.finalidade !== null)`). Hoje a garantia vem de outro lugar: as duas ações estão definidas com `finalidade: null` em `acoes.ts`, e `#conferida` recusa qualquer valor. O texto continua verdadeiro, mas indiretamente. Vale reescrevê-lo para "pela lista fechada e pela definição das duas ações, sem finalidade".
- Do mesmo jeito, se um dia uma das duas ações ganhar finalidade em `acoes.ts`, `insertAuditoriaEmCadaEscola` vai descartá-la sem aviso, porque não a insere. Um teste de unidade que fixe `finalidade === null` nas duas definições de `ACOES_EM_TODAS_AS_ESCOLAS` evitaria isso. Cobertura extra, não bloqueia.

## privacy-guardian · 2ª rodada · APROVADO · 2026-12-17 05:23:46 · `tasks/prd-agentes/4_task.md`

VEREDITO: APROVADO

Campos pessoais tocados: nenhum campo novo. Muda só onde aparece um campo que já existia: o apelido do operador Turmma em `auditoria.autor_operador`. Na suspensão e na retomada "em todas", ele passa a ir para uma linha em cada escola existente, além da linha geral sem escola. Nenhum dado de aluno, professor ou coordenação foi tocado.

Fora da tabela de dados do docs/lgpd.md: nada. A linha "Identificador do operador Turmma na auditoria" (`docs/lgpd.md:115`) agora descreve essa linha por escola, quanto tempo ela fica guardada (o mesmo prazo de cada escola) e como achar tudo de um operador que faça um pedido como titular: procurar por `autor_operador` em todas as escolas.

Autorização por objeto: ok. Nenhuma rota mudou nesta rodada. A conferência que recusava ação com finalidade virou uma lista fechada de ações aceitas (`ACOES_EM_TODAS_AS_ESCOLAS`, em `packages/core/src/auditoria/auditoria-recorder.ts:29` e `:62-69`). Ela trava pelo tipo e também em execução (`acao_desconhecida`, provado em `auditoria.int.test.ts` com `@ts-expect-error`), e ficou mais estrita. Em `acoes.ts:982-994`, as duas ações aceitas declaram que não levam finalidade, e a conferência recusa qualquer uma. Por isso `insertAuditoriaEmCadaEscola` não perde finalidade ao gravar sem a coluna.

Logs: limpos. Nenhum log mudou.

Auditoria: presente. O caso novo em `apps/api/test/operacao-funcoes-em-todas.int.test.ts` (o da coordenação lendo a linha que o `insert … select` gravou) prova que a coordenação lê "Turmma" como autor pelo mesmo caminho da tela dela (`listDaEscola`). Prova também que o apelido do operador não aparece em nenhum registro que ela recebe e que só a Operação o lê no banco. Esse caso fecha uma lacuna de teste que existia desde a 3.0.

Envio externo: nenhum. O caso alterado só confirma que a execução terminou (`execucaoTerminada`, provedor da fila de teste).

Seed/fixture: sintético. O parâmetro `escolaExistente` em `escola-turma.fixture.ts` e `escola-assistente.fixture.ts` só cria a coordenação de teste (`bancada.sessao`) sobre a escola que o painel criou, sem nenhum dado real.

Bloqueantes: nenhum.

Recomendações (nada disso bloqueia):
1. A escola em encerramento continua recebendo a linha com o apelido do operador, porque `insertAuditoriaEmCadaEscola` não filtra pelo estado da escola (`packages/core/src/auditoria/auditoria-insert.repository.ts:40-45`). A dívida está registrada no `TODO.md` com dono (o PRD da F12). Hoje não é bloqueante, porque o dado é do operador e sai com o expurgo da escola. Quem abrir a F12 precisa fechá-la.
2. `insertAuditoriaEmCadaEscola` grava sem a coluna `finalidade` e depende da lista fechada do recorder para isso. Um comentário ou uma asserção ali, dizendo que a linha que chega tem finalidade nula, evitaria que um chamador futuro perdesse a finalidade sem perceber.
3. Os testes agora não apagam a escola e a rede criadas pelo painel (`afterAll` de `operacao-funcoes-em-todas.int.test.ts`). São dados sintéticos, mas deixam o banco de teste cada vez maior. Vale limpar quando houver uma limpeza em cascata da estrutura da escola.

Pergunta de fechamento: o código responde. Esta rodada não muda nada do que o sistema guarda sobre um aluno nem para onde isso é enviado, e o arquivo do titular continua como na rodada aprovada.

## test-engineer · 2ª rodada · APROVADO · 2026-12-17 05:23:50 · `tasks/prd-agentes/4_task.md`

VEREDITO: APROVADO

Cenários exigidos:
- A correção exigida na 1ª rodada: na corrida suspender × suspender em todas, a segunda chamada precisa estar de fato esperando no banco antes de a trava soltar ("espera trava ou resposta"; `cenarios.md` §4 e a linha da tabela da tarefa).
- O que esta rodada mudou:
  - a lista fechada `ACOES_EM_TODAS_AS_ESCOLAS` na porta única da auditoria;
  - o caso novo da tabela, "a coordenação lê a linha que o `insert … select` gravou";
  - o RF9 agora exige a execução concluída, e não só o `202`;
  - a limpeza do `afterEach` ficou restrita às funções de cada arquivo.

Cobertos:
- **Correção 1, feita.** Em `apps/api/test/operacao-funcoes-em-todas.int.test.ts:349` o teste agora espera dois backends em `wait_event_type = 'Lock'` com o `insert` na tela: `esperarNaTrava(pool, …, 2)`, usando o parâmetro `quantos`, que já existia em `write-block-trigger.ts:23`.
  - A primeira chamada está na trava consultiva do gatilho. A segunda só conta quando chega ao banco e espera no índice parcial, em `transactionid`.
  - Se a regra virar "verifica e depois grava", a segunda ainda bate no índice e espera. Se o `on conflict` sair, ela espera e depois dá 500, e o `[200, 200]` fica vermelho.
  - A corrida agora é de fato paralela.
- **Lista fechada na porta única.** O caso em `packages/core/src/auditoria/auditoria.int.test.ts` chama `suboperador.cadastrado` com `@ts-expect-error`, espera `acao_desconhecida` e confere que a contagem da auditoria não mudou.
  - O bloco de mutação foi trocado para o `if (!ACOES_EM_TODAS_AS_ESCOLAS.includes(acao))`.
  - Sem a lista, a ação passaria por `#conferida`, porque o contexto tem `autorOperador` e não tem escola, e gravaria. O teste ficaria vermelho.
- **Linha nova da tabela.** Ela tem teste citado pelo nome: "a coordenação lê a linha que o insert … select gravou na escola".
  - Afirma o resultado: `listDaEscola` de B traz as duas ações com `autorOperador` "Turmma" e sem usuário, e o apelido não aparece em nenhum registro.
  - Confere também que o apelido continua nas duas linhas do banco.
- **RF9.** `pedidoConcluido` exige `estado: 'concluida', erro: null` da execução, e não só o `202`. A escola criada pelo painel agora recebe a estrutura pela fixture, por `escolaExistente`. Assim a recusa e a retomada são provadas na própria escola que herdou a suspensão global.
- **Limpeza.** O `FUNCOES_DO_ARQUIVO` cobre todas as funções que o arquivo suspende em todas. São seis: `conversa_e_ferramentas`, `adaptacao`, `correcao_de_objetiva`, `resumo_e_alerta`, `tutor_com_o_aluno` e `sinais_para_o_professor`.
  - Os dois arquivos repetem funções entre si, mas isso não causa problema: `fileParallelism: false` em `vitest.config.ts:29`.
- **Caso da auditoria de B lançando.** A global agora é contada contra `globaisAntes`, e as escolas seguem exigindo zero. O `falha:` do bloco de mutação foi atualizado para casar com a nova asserção.
- **Execução.** Rodei `npx vitest run apps/api/test/operacao-funcoes-em-todas.int.test.ts`: 21 casos, todos verdes.
- Não há `.skip`, teste comentado nem mock da coisa nossa no que mudou.

Bloqueantes: nenhum.

Recomendações:
1. Em `operacao-funcoes-em-todas.int.test.ts:349`, se uma regressão fizer a segunda chamada responder sem esperar, o caso fica vermelho por tempo esgotado do `aguardar`, e não por uma asserção que diga o motivo. Um `Promise.race([esperarNaTrava(…, 2), segunda])`, como sugeri na 1ª rodada, daria uma mensagem mais clara. Não bloqueia: o caso fica vermelho de qualquer jeito.
2. Continua de pé a correção à parte do `esperarNaTrava` (ignorar `wait_event = 'advisory'`), nos usos de `operacao-funcoes.int.test.ts` e de `painel-escrita.int.test.ts`. Ela já está registrada no `TODO.md`.
3. Retomar × retomar em todas (clique duplo) segue sem caso. Fica para o Validador, como a tarefa registra.

## revisor-geral · 2ª rodada · APROVADO · 2026-12-17 05:24:13 · `tasks/prd-agentes/4_task.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok. A recusa na auditoria em todas mudou de "ação com finalidade" (`dados_fora_do_schema`) para a lista fechada `ACOES_EM_TODAS_AS_ESCOLAS` (`acao_desconhecida`). A mudança já está escrita na `techspec.md` §4, no parágrafo "Agentes, 4.0", e na tabela de divergências da tarefa. A exceção do painel à contagem de métodos `@Unscoped` está na §6.
Portão local: carimbo válido (typecheck, lint, segredo, dependências, unidade, alvo)
Bloqueantes: nenhum

As 13 correções da ordem da 1ª rodada foram feitas:
- **Item 1 (corrida suspender × suspender):** a espera agora pede 2 backends. O helper `esperarNaTrava` aceita o parâmetro `quantos` (`write-block-trigger.ts:23`).
- **Item 2 (RF9):** o pedido parte da escola que o painel criou, que ganha coordenação, ano, turma e professora pela fixture (`escolaExistente`). Isso bate com o `cenarios.md` §2, RF9.
- **Item 3 (retomada conclui):** `pedidoConcluido` confere `estado: 'concluida'` pelo `execucaoTerminada`, e não só o 202.
- **Item 4 (contagem da auditoria):** a global é contada contra o que o banco já tinha.
- **Item 6 (leitura pela escola):** o caso novo lê, pelo `listDaEscola` de B, a linha que o `insert … select` gravou, e confere o autor "Turmma" sem o apelido.
- **Item 7 (`afterEach`):** os dois arquivos filtram por `FUNCOES_DO_ARQUIVO`. Conferi: as listas cobrem toda função que cada arquivo suspende em todas. Em `volta-da-f11.int.test.ts`, a `adaptacao` está na lista e nenhum caso a suspende, o que é inofensivo.
- **Item 8 (`saveEmTodasAsEscolas`):** a ação está restrita no tipo e também em tempo de execução. Retirar a checagem de `finalidade` não abre furo: as duas ações têm `finalidade: null` em `acoes.ts:986` e `acoes.ts:993`, e o `#conferida` já recusa qualquer valor.
- **Itens 5 e 9 a 13:** os textos do runbook, do docblock, do `docs/lgpd.md`, da techspec e do `TODO.md` foram ajustados. A tabela "Sem aplicar" foi copiada para a tarefa.

Recomendações:
- `tasks/prd-agentes/4_task.md:95`, autoconferência 6: o texto ainda diz que há caso para a recusa "da entidade que exige escola e da ação com finalidade". Esses dois casos saíram do `auditoria.int.test.ts`. No lugar deles entrou a recusa da ação que não é de todas (`acao_desconhecida`). Trocar o texto, para a autoconferência não afirmar o que o teste não faz.
- `packages/core/src/auditoria/auditoria-recorder.ts:64`: o motivo `acao_desconhecida` é dado para uma ação conhecida que só não vale para todas as escolas. O motivo próprio do `AuditoriaRejectedError` deixaria o diagnóstico mais claro. É só o nome, não muda o comportamento.
- `apps/api/test/operacao-funcoes-em-todas.int.test.ts:153`: as escolas e redes criadas pelo painel agora ficam no banco de teste depois do `afterAll`. É o mesmo padrão das escolas da bancada, e a regra 40 já prevê banco com milhares de escolas. Mesmo assim, cada execução aumenta o `count(*) from escola` que todo "em todas" percorre. Vale anotar isso junto da premissa da §13 no `TODO.md`.
