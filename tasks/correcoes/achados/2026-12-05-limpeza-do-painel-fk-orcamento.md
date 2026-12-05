# Achados das revisões — `tasks/correcoes/2026-12-05-limpeza-do-painel-fk-orcamento.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## infra-guardian · 1ª rodada · APROVADO · 2026-12-05 07:11:11 · `tasks/correcoes/2026-12-05-limpeza-do-painel-fk-orcamento.md`

VEREDITO: APROVADO
Caminho quente tocado: nenhum. Só mudaram o apoio do e2e (`e2e/support/painel.ts`) e o teste dele (`tools/ci/painel-do-e2e.int.test.ts`); nenhum código de produção mudou.
Rate limit: ok (não se aplica)
Fila e prioridade: ok (a `OrcamentoGauge` não mudou)
Concorrência: protegida. A limpeza agora roda numa transação que começa com `select … for update` nas linhas da escola, antes de apagar qualquer coisa. Assim, quem grava uma linha que aponta para a escola espera a limpeza terminar e falha com `23503`, em vez de gravar no meio dela. Os dois casos novos forçam a janela com `pg_blocking_pids`, sem depender de relógio, e partem de uma escola sem retrato. Por isso eles provam a trava, não só a transação.
Índice e paginação: ok (não se aplica)
Degradação de IA: não se aplica
Migration: não se aplica
Métrica e alerta: ok (não se aplica)
Bloqueantes: nenhum
Recomendações:
- `tools/ci/painel-do-e2e.int.test.ts`, caso `removerEscolaSemConvite não cai na FK…`: o `delete from conta` da conta criada pelo caso fica no fim do corpo do teste. Se uma das conferências falhar, a conta sintética fica no banco de teste. Vale mover essa remoção para um `try/finally`, ou para o fim do caso com tolerância a erro.
- `e2e/support/painel.ts`, `removerComAsEscolasTravadas`: o comentário confia no `end` da conexão para desfazer a transação quando algo falha. Funciona, mas um `rollback` explícito num `catch` deixa a intenção visível e não depende do comportamento do driver ao fechar.
- O limite de deadlock (`40P01`) registrado na tarefa vale só para o ambiente de teste. Se um job do worker passar a gravar duas tabelas filhas da escola na mesma transação, a limpeza do e2e precisa ser revista. Vale deixar essa condição anotada junto da `OrcamentoGauge` ou no texto da correção de 21/11.

## tenancy-guardian · 1ª rodada · APROVADO · 2026-12-05 07:11:12 · `tasks/correcoes/2026-12-05-limpeza-do-painel-fk-orcamento.md`

VEREDITO: APROVADO
Tabelas verificadas: nenhuma tabela nova e nenhuma migration. As tabelas tocadas são `escola`, `conta`, `rede`, `usuario`, `orcamento_ia_do_mes` e as filhas de `escola` que `apagarDadosDasEscolas` acha no catálogo. Todas são apagadas só pelos ids das escolas do próprio seed.
Queries verificadas: as de `e2e/support/painel.ts`. A linha 249 trava a escola com `select 1 from escola where id = any($1::uuid[]) for update`. A linha 250 chama `apagarDadosDasEscolas`, que filtra cada tabela por `"<coluna>" = any($1::uuid[])`. As linhas 260 a 262 e 327 a 328 apagam conta, escola e rede pelos ids do seed. Nenhum delete sai sem `where`, nenhum fica sem escopo e nenhum endpoint, repository ou código de produção mudou. Os dois casos novos de `tools/ci/painel-do-e2e.int.test.ts` só gravam e leem linhas das escolas sintéticas que eles mesmos criam.
Teste de isolamento: não se aplica. É uma correção da limpeza do e2e e não cria módulo, rota nem query de produto. O teste da limpeza é efetivo para o que a correção muda: ele força a corrida com `for update` e `pg_blocking_pids` e confere antes que a escola não tem retrato do orçamento. Sem a trava, o `delete from escola` cai na FK. O caso já existente "…e só elas" continua garantindo que a limpeza não alcança escola de outra execução.
Bloqueantes: nenhum.
Recomendações:
- No segundo caso, a conta sintética criada no teste só é apagada no fim (`tools/ci/painel-do-e2e.int.test.ts`, última linha do caso). Se uma asserção anterior falhar, ela fica no banco de teste. Mover esse delete para um `try/finally`, depois das conferências, evita o acúmulo. O dado é sintético e não afeta o isolamento.

## conformidade-reviewer · 1ª rodada · APROVADO · 2026-12-05 07:11:15 · `tasks/correcoes/2026-12-05-limpeza-do-painel-fk-orcamento.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum. A correção não cria nem altera escrita em `Nota`. Os dois arquivos alterados só apagam dados de escolas sintéticas na limpeza do e2e e testam essa limpeza. Autor humano: não se aplica, porque não há escrita.

Decisão autônoma sobre aluno: ausente.

Aprovação registrada: ok. Nenhuma saída de IA chega ao aluno nesta tarefa. O único dado de IA que aparece é `orcamento_ia_do_mes`, uma medida de custo por escola. O teste grava nele por conta própria para forçar a corrida com a limpeza, e isso não afeta nenhum aluno.

Supervisão do tutor: ok. A tarefa não toca o tutor. A menção a `conversa_tutor` em `tools/ci/painel-do-e2e.int.test.ts:49` já existia antes. É só a categoria de uma linha de `expurgo_execucao`, com 0 linhas apagadas, e não traz conteúdo de conversa.

Autonomia declarada e visível: sim. A tarefa não muda nenhum agente nem o nível de autonomia de nenhum.

Bloqueantes: nenhum.
- `e2e/support/painel.ts:238-254`: a nova `removerComAsEscolasTravadas` abre uma transação, trava as linhas das escolas com `for update` e então apaga. Ela só é usada por `removerPainel` e `removerEscolaSemConvite`, as duas limpezas do e2e. Não grava nada no produto e não cria caminho para nota, decisão sobre aluno, aprovação, tutor, autonomia ou auditoria.
- `tools/ci/painel-do-e2e.int.test.ts:78-157`: os dois casos novos são sintéticos. Um deles cria um usuário `coordenador` com e-mail `@educa.invalid` e nome genérico. Nenhum mede professor, faz ranking, infere emoção ou observa comportamento. Supervisão não vira vigilância (item 7), e medir o professor não vira vigiar (item 8).
- Nada desta tarefa toca discursiva, redação ou sugestão de nota (D55). O prompt não trouxe fotos da tela, e a tarefa não tem tela.

Recomendações: nenhuma pela regra 70. A tarefa é infraestrutura de teste e não toca nenhum ponto da regra 70 nem de `docs/regulacao.md`.

## privacy-guardian · 1ª rodada · APROVADO · 2026-12-05 07:11:15 · `tasks/correcoes/2026-12-05-limpeza-do-painel-fk-orcamento.md`

VEREDITO: APROVADO

A mudança fica toda no apoio de teste (`e2e/support`) e no teste de integração da limpeza. O produto não muda: não há migration, rota, DTO, log, auditoria nem envio externo novos.

Campos pessoais tocados: nenhum campo novo. O teste grava, só no banco de teste, uma `conta.email` sintética (`limpeza-<uuid>@educa.invalid`) e um `usuario.nome` de papel `coordenador` ("Coordenadora sintética da limpeza"). Os dois são campos que já existem, não são de aluno, e a conta é apagada no fim do caso.
Fora da tabela de dados do docs/lgpd.md: nada.
Autorização por objeto: não se aplica, porque não há rota nova. A limpeza apaga só as escolas cujos ids vêm do seed (`painel.escolas`, `escola.id`), nunca por padrão de nome nem por varredura. O teste confere que nada dessas escolas sobra (`tabelasComLinhaDeEscola`).
Logs: limpos. Não há `console` nem `logger` em `e2e/support/painel.ts` nem em `tools/ci/painel-do-e2e.int.test.ts`. A mensagem de erro que o teste guarda só aparece no `expect` e não traz dado.
Auditoria: não se aplica. Nenhuma ação desta tarefa pede auditoria: não é leitura por coordenação ou rede, exportação, nota, permissão nem aprovação de IA.
Envio externo: nenhum.
Seed/fixture: sintético. Rede, escola e coordenadora têm nome marcado como "sintética", e o e-mail usa o domínio reservado `.invalid`.
Bloqueantes: nenhum.
Recomendações:
- No caso `removerEscolaSemConvite … no meio da limpeza`, a conta criada (`painel-do-e2e.int.test.ts:146`) só é apagada na última linha. Se um `expect` falhar antes, ela fica no banco de teste. É sintética e não traz risco de dado, mas um `try/finally` ou um `onTestFinished` evita o resíduo.
- `removerComAsEscolasTravadas` (`painel.ts:247-255`) depende do `end` da conexão para desfazer a transação quando algo falha. O comentário já diz isso. Um `rollback` explícito num `catch` deixaria a intenção clara para quem ler depois e não muda o comportamento.

Pergunta de fechamento: a mudança não mexe no que o sistema guarda sobre um aluno nem em para onde isso é enviado. O arquivo do titular e a lista de compartilhamento ficam como estavam.

## revisor-geral · 1ª rodada · APROVADO · 2026-12-05 07:11:32 · `tasks/correcoes/2026-12-05-limpeza-do-painel-fk-orcamento.md`

VEREDITO: APROVADO

Escopo: respeitado. A correção mexe só em `e2e/support/painel.ts` e no teste. O código do produto e a parte que a spec ainda vai fazer ficaram como estavam.

Aderência à Tech Spec: ok. É uma correção de apoio de teste e não toca a arquitetura. O documento conta por que a corrida ficou aberta: a correção `2026-11-21-limpeza-do-e2e-com-orcamento-do-mes` a deixou registrada como recomendação sem aplicar, para virar trabalho se a falha voltasse.

Portão local: carimbo válido. O `conferir` passa para a árvore atual com typecheck, lint, segredo, dependências, unidade e alvo.

Bloqueantes: nenhum.

O que conferi no código:
- **A causa bate com o produto.** `regravarRetrato` (`packages/core/src/ia/orcamento-do-mes.repository.ts:297`) grava o retrato com um único `insert … on conflict do update`, sem transação que segure outra linha da escola. Por isso o ciclo `40P01` que o documento aponta como limite não acontece com a medida do orçamento.
- **A falha numa escola não derruba a volta.** O comentário de `OrcamentoGauge` diz que a escola que falha fica sem série naquela volta, como o documento afirma.
- **A trava resolve a corrida.** O `for update` nas linhas da escola, posto antes de apagar qualquer coisa, conflita com o `for key share` que a conferência da FK pede ao gravar numa tabela filha. A medida que chega no meio espera a limpeza terminar e falha com `23503`.
- **As mutações provam a trava.** O teste força a corrida sem depender do relógio. As cinco mutações pegam a transação, a força da trava, a posição dela, o `commit` e a ligação de cada removedor. O documento também explica por que a escola medida precisa começar sem retrato: na primeira versão do teste ela tinha um, e as mutações passavam verdes.

Recomendações (nenhuma bloqueia):
1. `tools/ci/painel-do-e2e.int.test.ts:103`: a espera conta quantas conexões o `segurador` bloqueia, sem conferir que é a da limpeza. Se outra conexão do compose parar na mesma linha, a espera passa antes da hora. Hoje isso é improvável, porque a linha é uma conta ou um usuário que o próprio teste criou. Ainda assim, ficaria mais firme guardar o pid da conexão da limpeza e esperar por ele, como o caso já faz com o `medidor` na linha 119.
2. `e2e/support/painel.ts:246-254`: quando algo falha, a transação só é desfeita pelo `end` da conexão. Funciona, e o comentário avisa. Um `rollback` explícito num `catch` deixaria isso claro sem depender do comentário.
3. `tools/ci/painel-do-e2e.int.test.ts:156`: se uma asserção falhar antes, a conta criada no caso de `removerEscolaSemConvite` fica no banco. É dado sintético e de pouco peso, mas pode acumular em quem roda a suíte várias vezes na máquina.

## test-engineer · 1ª rodada · APROVADO · 2026-12-05 07:11:56 · `tasks/correcoes/2026-12-05-limpeza-do-painel-fk-orcamento.md`

VEREDITO: APROVADO

**Cenários exigidos:**
- **Caminho feliz:** a limpeza de cada removedor apaga as escolas semeadas e tudo o que tem FK para elas.
- **Borda 1, a corrida da esteira:** a medida do orçamento grava numa escola semeada no meio da limpeza, depois de o `orcamento_ia_do_mes` já ter sido apagado e antes do `delete from escola`. Precisa valer para os dois removedores.
- **Borda 2:** a escola medida pela primeira vez, ainda sem retrato. Se já tivesse um, o `on conflict` esperaria pela própria linha e esconderia a falta da trava na escola.
- **Borda 3:** a limpeza termina inteira ou é desfeita inteira, sem deixar a escola pela metade.
- **Permissão:** não se aplica. É código de apoio de teste (`e2e/support`), sem rota nem papel.
- **Isolamento:** a limpeza não toca a escola de fora do seed.
- **Concorrência:** duas conexões de verdade, em paralelo com a limpeza.

**Cobertos:**
- **Caminho feliz e isolamento:** os casos que já existiam no arquivo cobrem os dois. A escola `foraDoSeed` continua conferida.
- **Corrida, nos dois removedores:** os dois casos novos de `tools/ci/painel-do-e2e.int.test.ts`. A concorrência é real e não depende de relógio:
  - uma conexão segura com `for update` uma linha que a limpeza só apaga depois do orçamento;
  - o teste espera a limpeza parar nela, conferindo `pg_blocking_pids`;
  - outra conexão manda o `insert … on conflict`, e o teste espera esse `insert` terminar ou parar na trava antes de soltar.
- **Escola sem retrato:** cada caso confere antes que a escola ainda não tem retrato (`contar('orcamento_ia_do_mes', …)` igual a 0).
- **Asserções sobre o resultado:** `{ limpeza: 'limpou', medida: '23503' }`, escola apagada e nenhuma tabela com FK guardando linha dela, lido do catálogo.
- **Os cinco blocos de mutação:** conferi cada um contra o diff, e cada um cai pelo motivo certo, no mesmo `expect(fim).toEqual`:
  - **sem `begin`:** a trava sai na hora, a medida grava e a limpeza cai na FK;
  - **`for no key update`:** não conflita com o `for key share` da conferência da FK, então a medida grava;
  - **trava depois de `apagarDadosDasEscolas`:** no caso da escola sem convite, a limpeza para no `usuario` sem a escola travada, porque o `usuario` sai depois do orçamento pela ordem das FKs;
  - **sem `commit`:** o `end` da conexão desfaz tudo, a escola continua lá e a medida grava;
  - **fiação de `removerEscolaSemConvite`:** voltando ao código antigo, o caso dela fica vermelho.
- **Teste rodado:** `npx vitest run tools/ci/painel-do-e2e.int.test.ts` passou 4 de 4.
- **Proibições:** não há `.skip`, teste comentado, mock nem chamada de IA.

**Bloqueantes:** nenhum.

**Recomendações:**
1. **Fiação de `removerPainel`** (`e2e/support/painel.ts:259`). A troca da chamada não tem bloco próprio. Ela está provada por tabela: os blocos 1, 2 e 4 ficam vermelhos pelo caso do `removerPainel`, e isso só acontece se ele passa pela função nova. O texto da seção "Mutações" diz "a fiação de cada removedor", mas só há bloco para o `removerEscolaSemConvite`. Vale corrigir o texto ou acrescentar um bloco espelho.
2. **Conta que sobra quando o caso falha** (`tools/ci/painel-do-e2e.int.test.ts`, último caso novo). O `delete from conta` só roda se todas as asserções passarem. Se o caso falhar, a conta, o usuário e a escola ficam no banco de teste. Um `try/finally` evitaria o acúmulo. É resíduo sintético, por isso não bloqueia.
3. **O ciclo com `40P01` descrito em "Limite" não tem teste.** Está registrado como limite conhecido e a medida atual não abre esse caso. Fica para a retro, se algum trabalho do worker passar a gravar duas linhas filhas da escola na mesma transação.

## revisor-geral · 2ª rodada · APROVADO · 2026-12-05 07:29:20 · `tasks/correcoes/2026-12-05-limpeza-do-painel-fk-orcamento.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok. É uma correção só no apoio do e2e e no teste dele. O documento descreve o `rollback` em "Correção" e lista as recomendações recusadas com o motivo de cada uma.
Portão local: carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo)
Bloqueantes: nenhum
Recomendações:
- `e2e/support/painel.ts:255`: se a conexão cair, o próprio `await banco.query('rollback')` também falha. O erro dele então sobe no lugar do erro original, e quem ler a falha da limpeza vê "conexão encerrada" em vez da causa. A correção sugerida é envolver o `rollback` num `.catch(() => {})` antes do `throw erro`, já que o `end` do `comBanco` desfaz a transação de qualquer forma. O bloco "Sem bloco" do documento já parte dessa mesma premissa.
- `tools/ci/painel-do-e2e.int.test.ts:169`: se uma das asserções intermediárias do caso novo falhar, o `removerPainel(painel)` final não roda e as 30 escolas ficam no banco. O caso vizinho, o da escola sem convite, ganhou `try/finally` nesta rodada. A limpeza deste caso pode ir para um `finally` do mesmo jeito, por coerência.

## test-engineer · 2ª rodada · APROVADO · 2026-12-05 07:29:27 · `tasks/correcoes/2026-12-05-limpeza-do-painel-fk-orcamento.md`

VEREDITO: APROVADO

Cenários exigidos:
- O caso que a ordem da 1ª rodada trouxe: quando a limpeza falha no fim, o erro sobe e a transação é desfeita, sem escola nem linha dela apagada pela metade.
- A fiação de cada removedor com seu próprio bloco de mutação.
- O caso do `removerEscolaSemConvite` não deixa sujeira mesmo quando a limpeza está quebrada.
- A justificativa do "Sem bloco" do `rollback`.

Cobertos:
- Rodei `npx vitest run tools/ci/painel-do-e2e.int.test.ts` e passaram 5 de 5, contra o Postgres do compose de teste.
- Caso novo, em `tools/ci/painel-do-e2e.int.test.ts:167`. Confere três coisas: o erro com o código `22P02`, as 30 escolas ainda no banco e o `orcamento_ia_do_mes` ainda lá. Ele falha se o `begin` sair, porque cada instrução seria gravada sozinha e as escolas sumiriam. Também falha se o `throw erro` sair, porque a promessa resolveria. Essa segunda mutação está declarada com `rejects.toMatchObject` e falha pelo motivo certo.
- Bloco novo da fiação do `removerPainel` (`e2e/support/painel.ts:264`). Ele troca a transação travada por `comBanco` e `apagarDadosDasEscolas`. O teste citado ("removerPainel não cai na FK…", linha 132) usa o `removerPainel`. Sem a trava, o `insert` da medida grava e a limpeza cai na FK, então o `expect(fim).toEqual` fica vermelho pelo motivo certo.
- O "Sem bloco" do `rollback` (`painel.ts:255`) está correto. O `comBanco` fecha a conexão no `finally` (`painel.ts:28-29`) e o Postgres desfaz a transação aberta. Nenhum teste consegue distinguir a linha, e o documento escreve isso em vez de declarar um bloco que não ficaria vermelho.
- O `try/finally` do caso do `removerEscolaSemConvite` (linhas 150-164) limpa o usuário, a escola, a rede e a conta, mesmo com a limpeza quebrada.
- A tabela de testes e o "Verde depois" (5 de 5) batem com o arquivo. Não há `.skip`, teste comentado nem mock, e nada chama IA. A concorrência continua provada com duas conexões de verdade e a trava observada em `pg_stat_activity`.

Bloqueantes: nenhum.

Recomendações:
1. `tools/ci/painel-do-e2e.int.test.ts:167-180`: o caso novo não tem `try/finally`. Se a asserção do `rejects` falhar, como na mutação do `throw erro`, o `removerPainel(painel)` real nunca roda. As 30 escolas, a rede e as contas ficam no banco de teste local a cada execução da mutação. Vale o mesmo `finally` que o caso da linha 144 ganhou.
2. O caso novo depende de o `delete from rede` ser a última instrução do `removerPainel`, e o comentário da linha 172 já avisa. Se alguém mover essa instrução para antes das outras, o caso continua verde sem provar o desfazer. Um `expect` antes do `removerPainel` quebrado ajudaria, por exemplo confirmando que as escolas têm linhas em tabelas filhas, ou então documentar a ordem junto de `painel.ts:262`.
3. `e2e/support/painel.ts:255`: se a falha for a própria conexão caindo, o `rollback` também lança e o erro original some no lugar do novo. É improvável num apoio de teste. Uma opção é ignorar o erro do `rollback` (`.catch(() => {})`) e relançar o original.
