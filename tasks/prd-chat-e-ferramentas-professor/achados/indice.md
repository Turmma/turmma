# Índice dos achados das revisões

Uma linha por rodada que exigiu alguma coisa. O texto inteiro está no arquivo do documento, nesta
pasta (`<documento>.md`), no bloco com o mesmo fim. Escrito pelo hook `tools/processo/revisoes.ts`.
Não edite à mão.

Leia este índice antes de codar, e abra só os blocos que interessam à tarefa de agora.

| Fim | Revisor | Rodada | Veredito | Documento | O que exigiu |
|---|---|---|---|---|---|
| 2026-12-18 17:00:32 | `frontend-reviewer` | 1ª | AJUSTES NECESSÁRIOS | `revisao-spec` | Lista "carregando aos poucos" sem o gesto definido (`techspec.md` §9, "A lista"; PRD RF2; `cenarios.md` §3). |
| 2026-12-18 17:00:49 | `llm-integrator` | 1ª | APROVADO | `revisao-spec` | Custo: incluir na §8 a estimativa de chamadas por professor por mês e o valor em reais, como acima. Sem ela a precificação segue sendo chute. |
| 2026-12-18 17:01:53 | `tenancy-guardian` | 1ª | REPROVADO | `revisao-spec` | §5.3 e §4 (linha `POST /v1/ferramentas/:ferramenta/gerar`, `/rubrica/gerar` com `conversaId?`); cenários RF2, linha 23. A conversa recebida no gerar só é… |
| 2026-12-18 17:02:32 | `privacy-guardian` | 1ª | REPROVADO | `revisao-spec` | B1. §9 Frontend, "A conversa por endereço" (5.0): o título da aba não está definido. A §7 admite que o título da conversa pode trazer nome de aluno. Neste… |
| 2026-12-18 17:03:28 | `conformidade-reviewer` | 1ª | REPROVADO | `revisao-spec` | techspec §7b(b) e §8 — "com texto colado, só a proposta de ferramenta e a recusa passam" |
| 2026-12-18 17:03:29 | `infra-guardian` | 1ª | REPROVADO | `revisao-spec` | Tech Spec §3 e §7c, linha "Migration e volta": o check de `titulo` da M1 quebra o código anterior. |
| 2026-12-18 17:04:00 | `test-engineer` | 1ª | REPROVADO | `revisao-spec` | §6 e cenários RF2, linha "Com a escola B ativa": a mutação não tem como ficar vermelha. |
| 2026-12-22 10:42:53 | `tenancy-guardian` | 2ª | APROVADO | `revisao-spec` | §4 e §5.6, leitura sem ano em curso com `artefato_gerado` (resolver na 4.0). O `#noAlcance()` do `ArtefatoRepository` chama `requireAnoEmCurso()`… |
| 2026-12-22 10:43:23 | `frontend-reviewer` | 2ª | AJUSTES NECESSÁRIOS | `revisao-spec` | `techspec.md` §9 ("A conversa") e `cenarios.md` §3: o pedido e o cartão ficaram sem lugar na rota por id. Este trecho já estava na rodada 1 e eu não o apontei. |
| 2026-12-22 10:43:55 | `infra-guardian` | 2ª | APROVADO | `revisao-spec` | `cenarios.md` §4, volta para a versão nova: tirar o índice não basta para a ordem da lista. O código anterior não grava `atualizada_em`, então a conversa usada… |
| 2026-12-22 10:43:56 | `llm-integrator` | 2ª | AJUSTES NECESSÁRIOS | `revisao-spec` | §7b, "Bloco colado" e "Antes do modelo"; `cenarios.md` §1, RF8: a remoção do bloco pode tirar o tema do pedido legítimo. |
| 2026-12-22 10:43:58 | `conformidade-reviewer` | 2ª | REPROVADO | `revisao-spec` | techspec §7b, "Bloco colado" e "Antes do modelo" — a definição só pega o trecho entre aspas ou |
| 2026-12-22 10:44:07 | `privacy-guardian` | 2ª | APROVADO | `revisao-spec` | `cenarios.md` §1 (RF1, "Com A apagada…") e §2: a mutação de `apagada_em` não derruba o teste. |
| 2026-12-22 10:44:38 | `test-engineer` | 2ª | REPROVADO | `revisao-spec` | Tech Spec §5 item 3, `cenarios.md` §1 (RF1, "Com A apagada…") e §2 (última linha): falta provar que a conversa apagada, e ainda não expurgada, não vai ao… |
| 2026-12-22 10:58:16 | `frontend-reviewer` | 3ª | AJUSTES NECESSÁRIOS | `revisao-spec` | `techspec.md` §9 ("A conversa") e `cenarios.md` §3, linha "duas conversas": a geração do cartão continua uma só por ferramenta. |
| 2026-12-22 10:58:42 | `llm-integrator` | 3ª | APROVADO | `revisao-spec` | , para as tarefas 7.0 e 9.0: |
| 2026-12-22 10:59:11 | `conformidade-reviewer` | 3ª | REPROVADO | `revisao-spec` | techspec §7b "Texto colado" e PRD §8b — fora da quebra de linha, só conta o texto depois do |
| 2026-12-22 10:59:23 | `test-engineer` | 3ª | APROVADO | `revisao-spec` | `cenarios.md` §5, item 3 e tabela do `medir-d55.test.ts`: a contagem das respostas fixas não tem linha de teste. |
| 2026-12-22 11:01:14 | `frontend-reviewer` | 4ª | APROVADO | `revisao-spec` | `techspec.md` §9, pedido respondido fora de `/conversa`: dizer em uma frase que, no `202`, o pedido passa para a conversa que nasceu, mesmo com a professora já… |
| 2026-12-22 11:02:18 | `conformidade-reviewer` | 4ª | APROVADO | `revisao-spec` | PRD §8b, "Se a mensagem diz que ele é de aluno, ou pede nota, a recusa vale". A frase segue o que eu mesmo escrevi na rodada 3, e a sonda mostra que é larga… |
| 2026-12-22 12:15:53 | `tenancy-guardian` | 1ª | APROVADO | `1_task` | `apps/api/src/assistente/proposta.command.ts:58` (para a 2.0): os turnos vêm da conversa em uso no momento da execução, e não da `pergunta.threadId`. Com… |
| 2026-12-22 12:16:02 | `revisor-geral` | 1ª | APROVADO | `1_task` | O índice único pode não voltar depois do teste. Em `apps/api/src/assistente/assistente.int.test.ts`, no `afterAll` de "várias conversas por pessoa…", o `create… |
| 2026-12-22 12:17:54 | `privacy-guardian` | 1ª | APROVADO | `1_task` | `docs/modelo-de-dados.md:99-101`: a lista de colunas da troca de nome não inclui `thread_agente.titulo`. O comentário em `packages/core/src/auditoria/acoes.ts:7… |
| 2026-12-22 12:18:22 | `test-engineer` | 1ª | APROVADO | `1_task` | apps/api/src/assistente/assistente.int.test.ts:579-587: o índice único pode não voltar. O create unique |
| 2026-12-22 12:19:23 | `conformidade-reviewer` | 1ª | APROVADO | `1_task` | 3, abaixo |
| 2026-12-22 12:21:34 | `infra-guardian` | 1ª | APROVADO | `1_task` | 4, abaixo |
| 2026-12-22 12:43:21 | `revisor-geral` | 2ª | APROVADO | `1_task` | da minha 1ª rodada |
| 2026-12-22 12:43:36 | `test-engineer` | 2ª | APROVADO | `1_task` | tasks/prd-chat-e-ferramentas-professor/1_task.md:399-401 adia três itens para a 2.0, mas o |
| 2026-12-22 15:35:42 | `revisor-geral` | 1ª | APROVADO | `8_task` | Regra 30 fora do alcance da pasta nova. O `paths:` de `.claude/rules/30-camada-ia.md:2-6` cobre `packages/*/src/ia/`, e `packages/core/src/conformidade/` não… |
| 2026-12-22 15:37:56 | `conformidade-reviewer` | 1ª | APROVADO | `8_task` | uma, no fim |
| 2026-12-22 15:38:18 | `test-engineer` | 1ª | REPROVADO | `8_task` | `tools/ia/avaliar-modelos.ts:1661`: a linha "Barril e ferramentas" não tem teste que a prove. |
| 2026-12-22 15:38:36 | `llm-integrator` | 1ª | APROVADO | `8_task` | Regra 30 não carrega na pasta nova. Os `paths:` de `.claude/rules/30-camada-ia.md:2-6` não cobrem `packages/core/src/conformidade/`. Quem abrir só o `d55.ts`… |
| 2026-12-22 15:51:13 | `revisor-geral` | 2ª | APROVADO | `8_task` | Regra 30 fora do alcance da pasta nova (segue da 1ª rodada). O `paths:` de `.claude/rules/30-camada-ia.md:2-6` não cobre `packages/*/src/conformidade/`. Convém… |
| 2026-12-22 19:30:00 | `tenancy-guardian` | 1ª | APROVADO | `2_task` | `apps/api/src/assistente/assistente.int.test.ts:851`: acrescentar um caso com contexto cruzado, com a escola B e o `usuarioId` da dona em A, chamando `propria`… |
| 2026-12-22 19:30:05 | `conformidade-reviewer` | 1ª | APROVADO | `2_task` | duas, no fim |
| 2026-12-22 19:30:29 | `privacy-guardian` | 1ª | APROVADO | `2_task` | `docs/runbook.md`, seção "Voltar o código depois da F7", parágrafo "Depois": manda registrar no `TODO.md` as contagens da lista, que saem por `escola_id` e… |
| 2026-12-22 19:31:00 | `revisor-geral` | 1ª | REPROVADO | `2_task` | "Tentar de novo", depois que a execução de um pedido do Início falha, abre uma segunda conversa com a mesma pergunta. |
| 2026-12-22 19:31:04 | `frontend-reviewer` | 1ª | AJUSTES NECESSÁRIOS | `2_task` | `apps/web/src/areas/professor/assistente/Conversa.tsx:89-101`: a Conversa mostra a conversa anterior com o pedido novo colado no fim, embora ele pertença a… |
| 2026-12-22 19:31:06 | `test-engineer` | 1ª | REPROVADO | `2_task` | O bloco de mutação do `for update` fica vermelho pelo motivo errado (`apps/api/src/assistente/assistente.int.test.ts:741-764`, espera na linha 753). |
| 2026-12-22 19:34:02 | `infra-guardian` | 1ª | APROVADO | `2_task` | `perguntaDaChave` no reenvio (`apps/api/src/assistente/conversa.repository.ts`, chamada por `#conversaDaChave` em `assistente.service.ts`). |
| 2026-12-22 20:28:29 | `tenancy-guardian` | 2ª | APROVADO | `2_task` | da 1ª rodada: |
| 2026-12-22 20:28:49 | `privacy-guardian` | 2ª | APROVADO | `2_task` | uma, no fim |
| 2026-12-22 20:29:12 | `infra-guardian` | 2ª | APROVADO | `2_task` | três, abaixo |
| 2026-12-22 20:29:19 | `revisor-geral` | 2ª | APROVADO | `2_task` | `techspec.md` §9, "Até a 5.0" (linhas 163-165): ainda diz só que a tela "mostra só a conversa mais recente". Falta o que a rodada acrescentou e já está em… |
| 2026-12-22 20:29:36 | `frontend-reviewer` | 2ª | APROVADO | `2_task` | Histórico escondido depois de recusa: se um pedido do Início é recusado antes do `202`, a conversa anterior fica escondida até sair um pedido novo ou a página… |
| 2026-12-22 20:29:52 | `test-engineer` | 2ª | APROVADO | `2_task` | `2_task.md`, seção "Mutações": o texto diz que `--faltando` lista 11 linhas, mas hoje a ferramenta lista 9. As 9 têm motivo escrito; só o número está velho. |
| 2026-12-22 21:31:05 | `revisor-geral` | 1ª | APROVADO | `12_task` | Filtro repetido: em `apps/api/src/assistente/conversa.repository.ts`, `propria()` ainda escreve à mão o mesmo filtro que `#daDona()` agora centraliza (escola,… |
| 2026-12-22 21:32:33 | `infra-guardian` | 1ª | APROVADO | `12_task` | `apps/api/src/assistente/assistente.int.test.ts:1310`: o `EXPLAIN` da lista só mede com `analyze`. Como a consulta tem junção com `ano_letivo`, acrescente a… |
| 2026-12-22 21:33:22 | `tenancy-guardian` | 1ª | APROVADO | `12_task` | Não rodar assistente.int.test.ts em paralelo no mesmo worktree. Rodei o arquivo 6 vezes: 3 passaram com 89/89, as 3 últimas, |
| 2026-12-22 21:34:34 | `conformidade-reviewer` | 1ª | APROVADO | `12_task` | Comentário desatualizado: o cabeçalho de `apps/api/src/assistente/assistente.controller.ts` diz que coordenação e aluno recebem `SEM_PERMISSAO`. O que sai para… |
| 2026-12-22 21:34:57 | `privacy-guardian` | 1ª | APROVADO | `12_task` | `apps/api/test/escola-assistente.fixture.ts:172`: apagar só os contadores dos usuários da própria bancada, ou usar um Redis por execução. Do jeito atual, o… |
| 2026-12-22 21:35:37 | `test-engineer` | 1ª | APROVADO | `12_task` | Processo: revisores em paralelo não deveriam rodar o mesmo arquivo de integração no mesmo ambiente. O resultado é vermelho falso, e um verde nessas condições… |
| 2026-12-22 21:57:41 | `privacy-guardian` | 2ª | APROVADO | `12_task` | `tasks/prd-chat-e-ferramentas-professor/13_task.md:25`: o texto da subtarefa 13.3 só fala da retenção na linha da conversa. A releitura de anos encerrados está… |
| 2026-12-22 21:57:44 | `conformidade-reviewer` | 2ª | APROVADO | `12_task` | nenhuma nova |
| 2026-12-22 21:57:54 | `tenancy-guardian` | 2ª | APROVADO | `12_task` | `apps/api/src/assistente/conversa.repository.ts:156`: `#exigirDono` é a única consulta de thread por id que ainda escreve o filtro de dono à mão. O escopo está… |
| 2026-12-22 21:58:01 | `infra-guardian` | 2ª | APROVADO | `12_task` | apps/api/src/assistente/assistente.int.test.ts:1337: o caso com a escola fora da estatística mede só a primeira página. Rode também com cursor, como já faz o… |
| 2026-12-22 21:58:07 | `revisor-geral` | 2ª | APROVADO | `12_task` | Tarefa ainda aberta na lista: em `tasks/prd-chat-e-ferramentas-professor/tasks.md:30-36`, a 12.0 e as subtarefas 12.1 a 12.6 seguem desmarcadas. A recomendação… |
| 2026-12-22 22:01:29 | `test-engineer` | 2ª | APROVADO | `12_task` | Contagem no documento: a seção "Mutações" do `12_task.md` diz "8 com motivo", mas a prosa traz 9 cláusulas. Só o número precisa de acerto. |
| 2026-12-23 04:23:54 | `tenancy-guardian` | 1ª | APROVADO | `5_task` | Em `e2e/professor-conversa.spec.ts`, no caso "a conversa da colega, a apagada e a que nunca existiu dão a mesma tela", incluir uma conversa de outra escola.… |
| 2026-12-23 04:24:00 | `conformidade-reviewer` | 1ª | APROVADO | `5_task` | e2e/professor-conversa.spec.ts, caso "carregando e em erro, a tela não rola, não fala de nota…": no estado "carregando" só o axe é conferido;… |
| 2026-12-23 04:24:08 | `privacy-guardian` | 1ª | APROVADO | `5_task` | `CONVERSA_NOVA = 'nova'` pode coincidir com o endereço: em `/professor/conversa/nova`, o parâmetro vira a mesma chave da conversa que não nasceu… |
| 2026-12-23 04:24:42 | `infra-guardian` | 1ª | APROVADO | `5_task` | apps/web/src/areas/professor/inicio/Home.tsx:26: um pedido novo do Início apaga o ciclo do anterior. Se o POST do anterior falhar depois disso (429, 503, queda… |
| 2026-12-23 04:25:14 | `revisor-geral` | 1ª | APROVADO | `5_task` | Pedido do Início substituído e depois recusado some sem aviso. |
| 2026-12-23 04:25:57 | `frontend-reviewer` | 1ª | APROVADO | `5_task` | Cartão no computador (`assistente/Conversa.tsx:277`): o `scroll-mt-20` deixa 80 px acima do cartão dentro da área que rola, e "Gerar atividade" fica fora da… |
| 2026-12-23 04:26:20 | `test-engineer` | 1ª | REPROVADO | `5_task` | Linha 77 da tabela ("Uma ação cheia; `VOCABULARIO_DE_NOTA`; axe", "em cada estado") sem prova em dois estados. O caso é `e2e/professor-conversa.spec.ts:648-662`… |
| 2026-12-23 05:10:33 | `privacy-guardian` | 2ª | APROVADO | `5_task` | Aviso na caixa de pedido: continua valendo a recomendação da 1ª rodada, já registrada no `TODO.md` para avaliar junto da 10.0. O campo "Tema" do cartão diz… |
| 2026-12-23 05:10:40 | `conformidade-reviewer` | 2ª | APROVADO | `5_task` | nenhuma nova |
| 2026-12-23 05:11:04 | `infra-guardian` | 2ª | APROVADO | `5_task` | nenhuma nova. As três da 1ª rodada estão no `TODO.md`, com motivo no `5_task.md`: |
| 2026-12-23 05:11:26 | `test-engineer` | 2ª | APROVADO | `5_task` | `apps/web/src/areas/professor/assistente/Conversa.test.tsx`, caso do `/conversa/nova`: a limpeza `cicloDaConversa('nova').guardar(undefined)` é a última linha… |
| 2026-12-23 05:11:45 | `revisor-geral` | 2ª | APROVADO | `5_task` | Comentário repetido. Em `apps/web/src/areas/professor/assistente/Conversa.tsx`, as linhas 171 e 175 dizem a mesma coisa sobre quem volta ao pedido que falhou.… |
| 2026-12-23 05:12:15 | `frontend-reviewer` | 2ª | APROVADO | `5_task` | `apps/web/src/areas/professor/assistente/Conversa.tsx:227` e `:278`: a 1366 × 768, numa conversa com título, "Gerar atividade" abre meio coberto. O botão vai… |
| 2026-12-22 22:41:54 | `tenancy-guardian` | 1ª | APROVADO | `3_task` | Mutação só da cláusula de escola: em `3_task.md`, as mutações de isolamento do PATCH e do DELETE tiram o `#daDona()` inteiro, e o caso cai já na colega. Um… |
| 2026-12-22 22:42:38 | `revisor-geral` | 1ª | APROVADO | `3_task` | `apps/api/src/assistente/assistente.controller.ts:23`: a linha comprida do comentário de classe não foi quebrada, só mudou de lugar. |
| 2026-12-22 22:43:17 | `privacy-guardian` | 1ª | APROVADO | `3_task` | Expurgo da apagada (13.0): `docs/lgpd.md:70` promete que a conversa apagada sai na noite seguinte, mas isso só existe com a 13.0. Até lá o conteúdo fica no… |
| 2026-12-22 22:44:37 | `test-engineer` | 1ª | REPROVADO | `3_task` | `apps/api/src/assistente/assistente.controller.ts:53`: o `@Header('Cache-Control', 'no-store')` do PATCH está sem teste e sem bloco em "Mutações". |
| 2026-12-22 22:45:50 | `infra-guardian` | 1ª | APROVADO | `3_task` | três, abaixo |
| 2026-12-22 22:46:02 | `conformidade-reviewer` | 1ª | APROVADO | `3_task` | Ordem de entrega: não levar o DELETE à `main` antes do expurgo da 13.0. Até lá o conteúdo da conversa apagada só sai pelo prazo de idade (12 meses por padrão),… |
| 2026-12-22 23:21:09 | `privacy-guardian` | 2ª | APROVADO | `3_task` | da 1ª rodada: |
| 2026-12-22 23:21:24 | `revisor-geral` | 2ª | APROVADO | `3_task` | `tasks/prd-chat-e-ferramentas-professor/13_task.md`: falta levar a ele dois itens que a 3.0 deixou para a 13.0. Quem implementar a 13.0 parte desse documento. |
| 2026-12-22 23:22:13 | `conformidade-reviewer` | 2ª | APROVADO | `3_task` | da 1ª rodada: as três tiveram destino. |
| 2026-12-22 23:22:35 | `infra-guardian` | 2ª | APROVADO | `3_task` | uma, abaixo |
| 2026-12-22 23:24:29 | `test-engineer` | 2ª | APROVADO | `3_task` | `IdPipe` no PATCH e no DELETE (`apps/api/src/assistente/assistente.controller.ts:43` e `:50`): já há teste para o id fora do formato, mas não há bloco. A… |
| 2026-12-23 01:22:42 | `tenancy-guardian` | 1ª | APROVADO | `4_task` | `apps/api/src/artefato/cartao-na-conversa.int.test.ts:254`: incluir na chamada direta de `alcancados` o id de um artefato da escola B e o de uma colega. Hoje a… |
| 2026-12-23 01:23:15 | `privacy-guardian` | 1ª | REPROVADO | `4_task` | `packages/shared/src/assistente/conversa.ts:137` (usado na leitura pelas linhas 150 e 164, e por `apps/api/src/assistente/assistente.service.ts:38`). A… |
| 2026-12-23 01:25:24 | `revisor-geral` | 1ª | REPROVADO | `4_task` | `packages/shared/src/assistente/conversa.ts:137`: eliminar um aluno pode deixar ilegível a conversa do professor. |
| 2026-12-23 01:26:02 | `test-engineer` | 1ª | APROVADO | `4_task` | Reenvio depois de apagar. `ferramentas.service.ts` confere a conversa antes de reconhecer o reenvio. A mesma `chaveEnvio`, repetida depois de a conversa ser… |
| 2026-12-23 01:27:46 | `conformidade-reviewer` | 1ª | APROVADO | `4_task` | duas, no fim |
| 2026-12-23 01:30:59 | `infra-guardian` | 1ª | APROVADO | `4_task` | quatro, abaixo |
| 2026-12-23 01:36:55 | `infra-guardian` | 2ª | APROVADO | `4_task` | as quatro da resposta anterior, sem mudança |
| 2026-12-23 02:26:33 | `tenancy-guardian` | 2ª | APROVADO | `4_task` | `apps/api/src/artefato/cartao-na-conversa.int.test.ts:277`: o artefato da escola B já é barrado pelo ano e pelo vínculo. O caso prova o alcance como um todo,… |
| 2026-12-23 02:26:57 | `conformidade-reviewer` | 2ª | APROVADO | `4_task` | O aviso de que o material é um rascunho para o professor revisar foi destinado à 14.0 na tabela de `4_task.md:538`, mas `14_task.md` não o menciona. Anote-o lá… |
| 2026-12-23 02:27:06 | `privacy-guardian` | 2ª | APROVADO | `4_task` | `TODO.md:221`, lista incompleta: faltam dois tetos da mesma leitura, o texto da resposta do Assistente (8000) e o texto da proposta (1000), ambos em… |
| 2026-12-23 02:27:18 | `revisor-geral` | 2ª | APROVADO | `4_task` | duas, abaixo |
| 2026-12-23 02:27:49 | `infra-guardian` | 3ª | APROVADO | `4_task` | duas, abaixo |
| 2026-12-23 02:28:57 | `test-engineer` | 2ª | APROVADO | `4_task` | Processo, para a retro (já registrada no documento): a colisão se repetiu nesta rodada. Uma trava por pilha de teste, como a `/tmp/educa-carga.lock` do portão,… |
| 2026-12-23 00:16:10 | `revisor-geral` | 1ª | APROVADO | `13_task` | Comentário falso em `packages/core/src/retencao/expurgo-da-escola.repository.ts:446-447`. |
| 2026-12-23 00:17:44 | `conformidade-reviewer` | 1ª | APROVADO | `13_task` | Teste de volume que falha com a máquina carregada. O caso `o lote de cada alvo escolhe as linhas por índice…` caiu nas 5 vezes em que rodei, com carga entre 10… |
| 2026-12-23 00:18:53 | `infra-guardian` | 1ª | APROVADO | `13_task` | Plano dos dois lotes com a escola fora da estatística. Fica em `packages/core/src/retencao/expurgo-da-escola.repository.ts`, nas instruções… |
| 2026-12-23 00:23:24 | `privacy-guardian` | 1ª | APROVADO | `13_task` | três, abaixo. |
| 2026-12-23 00:23:51 | `test-engineer` | 1ª | REPROVADO | `13_task` | `apps/worker/test/expurgo-da-escola.int.test.ts:1339`: o caso novo `o lote de cada alvo escolhe as linhas por índice que começa pela escola, sem varrer as… |
| 2026-12-23 00:24:45 | `tenancy-guardian` | 1ª | APROVADO | `13_task` | três, abaixo |
| 2026-12-23 01:33:01 | `revisor-geral` | 2ª | APROVADO | `13_task` | duas, abaixo |
| 2026-12-23 01:36:50 | `test-engineer` | 2ª | APROVADO | `13_task` | `apps/worker/test/expurgo-da-escola.int.test.ts:1764`, no caso ``as FKs `set null` da pessoa…``: tem a mesma causa do bloqueante anterior e caiu em 2 das 5… |
| 2026-12-23 07:02:51 | `conformidade-reviewer` | 1ª | APROVADO | `14_task` | O aviso de rascunho é fixo. `apps/web/src/areas/professor/assistente/ArtefatoNaConversa.tsx:21` diz "É um rascunho" mesmo quando a professora já revisou e… |
| 2026-12-23 07:04:24 | `revisor-geral` | 1ª | REPROVADO | `14_task` | O resultado sai da tela na hora em que fica pronto. O ponto é `apps/web/src/areas/professor/assistente/Conversa.tsx:166`, `:184`, `:253-258` e `:284`. |
| 2026-12-23 07:04:27 | `frontend-reviewer` | 1ª | AJUSTES NECESSÁRIOS | `14_task` | A linha do artefato empurra o cartão para fora da vista quando a geração termina. |
| 2026-12-23 07:06:43 | `tenancy-guardian` | 1ª | APROVADO | `14_task` | `apps/api/src/assistente/assistente.int.test.ts:315`: a asserção `conversaDe(a.colega, '?antes=…')` ficou vazia. O auxiliar novo volta sem ler mensagem quando… |
| 2026-12-23 07:07:22 | `infra-guardian` | 1ª | APROVADO | `14_task` | Aba aberta durante a subida: em `docs/runbook.md`, seção "Subir o código da F7", falta dizer que a API nova já não tem `GET /v1/assistente/conversa`. A aba… |
| 2026-12-23 07:08:06 | `test-engineer` | 1ª | APROVADO | `14_task` | Cartão que passa à conversa nascida e só então gera. `Conversa.test.tsx:809` prova que o cartão passa, mas não que o `POST` seguinte leva o `conversaId` novo.… |
| 2026-12-23 08:11:32 | `conformidade-reviewer` | 2ª | APROVADO | `14_task` | O aviso "É um rascunho" é fixo, mesmo depois de a atividade ser revisada e aplicada (minha recomendação da 1ª rodada). Já está no TODO.md, com dono, e trocar… |
| 2026-12-23 08:12:09 | `frontend-reviewer` | 2ª | APROVADO | `14_task` | O teste prova que o cartão não se move, mas passaria se ele já estivesse fora da vista antes de concluir. Vale conferir também que `comOGerando` está dentro da… |
| 2026-12-23 08:12:15 | `infra-guardian` | 2ª | APROVADO | `14_task` | apps/web/src/areas/professor/assistente/memoria-do-professor.ts, `anotarGeradoNoCartao`: cada volta à conversa com o cartão concluído remonta a tela e anexa de… |
| 2026-12-23 08:12:19 | `revisor-geral` | 2ª | APROVADO | `14_task` | A linha pode aparecer acima do cartão por um instante. `gerados` só é preenchido quando o cartão lê a conclusão (`Conversa.tsx:114-118`). Se a conversa for… |
| 2026-12-23 08:16:01 | `test-engineer` | 2ª | APROVADO | `14_task` | Fechar o cartão sem caso próprio. O `cenarios.md` §3 diz que, fechado o cartão, a linha vai para o lugar dela, e o docblock de `gerados` diz que cartão novo… |
| 2026-12-23 09:32:25 | `privacy-guardian` | 1ª | APROVADO | `10_task` | Aviso na caixa de pedido. O título nasce do texto do pedido, e a frase "Não escreva nome nem condição de aluno." só aparece ao renomear. O `TODO.md` já… |
| 2026-12-23 09:32:46 | `tenancy-guardian` | 1ª | APROVADO | `10_task` | O recomeço em `e2e/professor-conversa-gerir.spec.ts` só troca de pessoa dentro da mesma escola. Vale um caso de unidade com a mesma conta trocando de escola,… |
| 2026-12-23 09:32:49 | `conformidade-reviewer` | 1ª | APROVADO | `10_task` | Manter o aviso de IA na conversa de ano encerrado. O `AvisoDeIA` ("O Assistente é uma IA e pode errar · Nada chega à turma sem você aprovar") só é desenhado… |
| 2026-12-23 09:33:03 | `infra-guardian` | 1ª | APROVADO | `10_task` | `apps/web/src/areas/professor/assistente/GerirConversa.tsx`, `useRenomear`, `onSuccess`: o título novo já é gravado no cache, mas o `invalidateQueries` pelo… |
| 2026-12-23 09:33:26 | `frontend-reviewer` | 1ª | APROVADO | `10_task` | Frase minúscula no diálogo (`GerirConversa.tsx:214`). Nas fotos de "Apagar", a segunda linha do quadro começa em "as mensagens saem…" e parece texto quebrado.… |
| 2026-12-23 09:33:27 | `revisor-geral` | 1ª | APROVADO | `10_task` | O rascunho some se o ano encerra por releitura, sem 409. |
| 2026-12-23 09:34:06 | `test-engineer` | 1ª | REPROVADO | `10_task` | `e2e/professor-conversa-gerir.spec.ts:160-173`: a linha "Recomeço" não prova a parte do `DELETE` atrasado. O nome do caso diz que ele "não chega à segunda",… |
| 2026-12-23 10:06:48 | `privacy-guardian` | 2ª | APROVADO | `10_task` | Geração do cartão na conversa apagada: `useApagar` limpa o ciclo e o cartão, mas não `geracaoDaFerramenta(ferramenta, id)`, que guarda os parâmetros digitados… |
| 2026-12-23 10:06:59 | `conformidade-reviewer` | 2ª | APROVADO | `10_task` | nenhuma nova |
| 2026-12-23 10:07:25 | `test-engineer` | 2ª | APROVADO | `10_task` | `e2e/professor-conversa-gerir.spec.ts:177`: `caixa(page)` também existe na tela da conversa, então a espera não prova sozinha que o Início montou. Hoje a troca… |
| 2026-12-23 10:07:41 | `frontend-reviewer` | 2ª | APROVADO | `10_task` | Aviso de IA desalinhado no computador (`apps/web/src/areas/professor/assistente/Conversa.tsx:340`). Na conversa de ano encerrado, o texto começa 8 px à direita… |
| 2026-12-23 10:07:58 | `revisor-geral` | 2ª | APROVADO | `10_task` | três, abaixo |
| 2026-12-23 10:07:59 | `infra-guardian` | 2ª | APROVADO | `10_task` | Leitura a mais da conversa apagada: `apps/web/src/areas/professor/assistente/GerirConversa.tsx`, `onSuccess` da mutação em `useApagar`. |
| 2026-12-23 14:23:15 | `privacy-guardian` | 1ª | APROVADO | `6_task` | Título de conversa à vista na tela projetada (levar ao Joaquim). |
| 2026-12-23 14:23:20 | `conformidade-reviewer` | 1ª | APROVADO | `6_task` | Provar o selo na conversa de ano encerrado. O "Contexto necessário" da tarefa pede isso. |
| 2026-12-23 14:23:32 | `tenancy-guardian` | 1ª | APROVADO | `6_task` | `apps/web/src/api/chaves-do-professor.ts:8`: a chave da lista, `['assistente', 'conversa', 'lista']`, é a mesma que `conversaDoAssistenteQueryOptions('lista')`… |
| 2026-12-23 14:24:35 | `test-engineer` | 1ª | REPROVADO | `6_task` | O toque em "Mostrar mais conversas" se perde quando a lista está sendo relida (`apps/web/src/areas/professor/conversas/ListaDeConversas.tsx:104`). |
| 2026-12-23 14:24:38 | `infra-guardian` | 1ª | REPROVADO | `6_task` | `apps/web/src/areas/professor/conversas/ListaDeConversas.tsx:104-105`: o toque em "Mostrar mais conversas" se perde quando coincide com uma releitura da lista. |
| 2026-12-23 14:24:54 | `revisor-geral` | 1ª | REPROVADO | `6_task` | `apps/web/src/areas/professor/conversas/ListaDeConversas.tsx:101-107`: "Mostrar mais conversas" perde o toque, e o foco pode ir à conversa errada, quando a… |
| 2026-12-23 14:25:10 | `frontend-reviewer` | 1ª | AJUSTES NECESSÁRIOS | `6_task` | `apps/web/src/components/CascaDaEscola.tsx:90` e `:109-113`: o nome da professora e o avatar aparecem cortados ao meio no pé da lateral, e o papel some. |
| 2026-12-23 20:11:12 | `privacy-guardian` | 2ª | APROVADO | `6_task` | Título à vista na tela projetada (levar ao Joaquim). O risco está documentado e aceito na Tech Spec, mas evitá-lo ainda depende de a professora lembrar de… |
| 2026-12-23 20:11:18 | `conformidade-reviewer` | 2ª | APROVADO | `6_task` | A foto `.processo/vitrine/professora--conversa-de-ano-encerrado--computador.png` mostra uma conversa sem mensagens. O selo "IA" nesse estado está provado só… |
| 2026-12-23 20:11:20 | `tenancy-guardian` | 2ª | APROVADO | `6_task` | `apps/web/src/areas/professor/conversas/ListaDeConversas.tsx:87`: na sonda, com o toque em "Mostrar mais conversas" ainda pendente na troca de escola, o laço… |
| 2026-12-23 20:12:05 | `frontend-reviewer` | 2ª | APROVADO | `6_task` | Faixa estreita acima de 1024 px de altura (`apps/web/src/components/CascaDaEscola.tsx:88`). |
| 2026-12-23 20:12:23 | `infra-guardian` | 2ª | APROVADO | `6_task` | Troca de escola com o pedido no ar (`ListaDeConversas.tsx:89-95`): se a lista continua montada quando o cache é esvaziado, o laço segue na escola nova. Na… |
| 2026-12-23 20:12:42 | `test-engineer` | 2ª | APROVADO | `6_task` | Contagem do `--faltando`: o documento diz "10 linhas", e a ferramenta hoje lista 8. `!lida.hasNextPage` e `itens.length > 0` já não saem na lista. Acertar o… |
| 2026-12-23 20:13:43 | `revisor-geral` | 2ª | APROVADO | `6_task` | `apps/web/src/areas/professor/conversas/ListaDeConversas.tsx:89-95`: o laço sobrevive à troca de sessão e ao fechamento da gaveta. |
| 2026-12-23 12:40:30 | `tenancy-guardian` | 1ª | APROVADO | `7_task` | `apps/api/src/assistente/assistente.int.test.ts`, caso "antes também da turma e da conversa": hoje usa só `randomUUID()`. Acrescentar a turma e a conversa… |
| 2026-12-23 12:40:54 | `conformidade-reviewer` | 1ª | APROVADO | `7_task` | duas, abaixo |
| 2026-12-23 12:41:06 | `revisor-geral` | 1ª | REPROVADO | `7_task` | O pedido com acento decomposto aparece duas vezes na conversa. |
| 2026-12-23 12:41:58 | `frontend-reviewer` | 1ª | APROVADO | `7_task` | A caixa cobre a conversa em telefone baixo (`apps/web/src/areas/professor/assistente/Conversa.tsx:347`, `apps/web/src/components/ui/ai/PromptInput.tsx:192`). |
| 2026-12-23 12:42:11 | `llm-integrator` | 1ª | APROVADO | `7_task` | `apps/api/src/assistente/proposta.command.ts:18`: o corte em 600 pega também as respostas novas do Assistente, e não só as antigas. |
| 2026-12-23 12:43:06 | `infra-guardian` | 1ª | REPROVADO | `7_task` | 1, abaixo |
| 2026-12-23 12:43:50 | `test-engineer` | 1ª | REPROVADO | `7_task` | 1, abaixo |
| 2026-12-23 12:44:53 | `privacy-guardian` | 1ª | APROVADO | `7_task` | nenhuma sobre o código. |
| 2026-12-23 13:29:55 | `infra-guardian` | 2ª | APROVADO | `7_task` | 2, abaixo |
| 2026-12-23 13:30:02 | `revisor-geral` | 2ª | APROVADO | `7_task` | Recomendações da 1ª rodada fora do documento. `tasks/prd-chat-e-ferramentas-professor/7_task.md`, em "Recomendações sem aplicar", diz "nenhuma". A ordem… |
| 2026-12-23 13:30:04 | `test-engineer` | 2ª | APROVADO | `7_task` | Caixa montada de novo: o comentário em `CaixaDoAssistente.tsx:70-72` agora diz que ela recebe o texto recusado outra vez, e nenhum caso de `Conversa.test.tsx`… |
| 2026-12-23 13:30:29 | `privacy-guardian` | 2ª | APROVADO | `7_task` | A troca de nome da eliminação não normaliza o nome. `padraoDoNome` (`packages/core/src/titular/troca-de-nome.ts:99`) usa o nome como está no cadastro, e não… |
| 2026-12-23 13:30:35 | `llm-integrator` | 2ª | APROVADO | `7_task` | As três da 1ª rodada continuam no código. Estão em `tasks/prd-chat-e-ferramentas-professor/achados/7_task.md`: |
| 2026-12-23 13:30:35 | `conformidade-reviewer` | 2ª | APROVADO | `7_task` | duas, repetidas da 1ª rodada, abaixo |
| 2026-12-23 13:31:07 | `frontend-reviewer` | 2ª | APROVADO | `7_task` | Conversa a 360 px acima de 600 caracteres (já apontada na rodada 1): em `.processo/ordens/fotos-7/conversa-601--celular.png`, a barra presa toma quase a tela.… |
| 2026-12-24 03:55:20 | `conformidade-reviewer` | 1ª | APROVADO | `16_task` | O aviso sobre projetar fica abaixo da dobra no passo 4. |
| 2026-12-24 03:55:22 | `privacy-guardian` | 1ª | APROVADO | `16_task` | quatro, abaixo. |
| 2026-12-24 03:55:22 | `infra-guardian` | 1ª | APROVADO | `16_task` | Releitura ao sair de Turmas: a lateral volta a existir e a `ListaDeConversas` monta de novo. Se a lista foi lida há mais de 30 s (`staleTime` em… |
| 2026-12-24 03:56:23 | `frontend-reviewer` | 1ª | APROVADO | `16_task` | O aviso novo do passo 4 fica cortado dentro da caixa que rola. |
| 2026-12-24 03:56:29 | `test-engineer` | 1ª | APROVADO | `16_task` | Bloco para a limpeza do foco. `apps/web/src/components/CascaDaEscola.tsx:305` (`focoQueSaiu.current = null`) não tem bloco, e a ferramenta não a lista por não… |
| 2026-12-24 03:56:37 | `revisor-geral` | 1ª | APROVADO | `16_task` | cinco, abaixo |
| 2026-12-24 04:21:24 | `tenancy-guardian` | 1ª | APROVADO | `16_task` | `apps/web/src/components/CascaDaEscola.tsx:228`: a partir de 1024 px, quem dá aula em duas escolas chega a Turmas sem ver na tela qual é a escola ativa, porque… |
| 2026-12-24 04:42:25 | `privacy-guardian` | 2ª | APROVADO | `16_task` | nenhuma nova. As duas da 1ª rodada que ficaram pendentes estão no TODO.md, com dono. |
| 2026-12-24 04:42:26 | `conformidade-reviewer` | 2ª | APROVADO | `16_task` | nenhuma nova. As duas da 1ª rodada tiveram destino: o aviso foi corrigido no computador, e o `TODO.md` guarda a parte do celular e a conversa sintética na… |
| 2026-12-24 04:42:30 | `tenancy-guardian` | 2ª | APROVADO | `16_task` | nenhuma nova. A da 1ª rodada, de que em Turmas com o trilho nada na tela diz qual é a escola ativa, está no `TODO.md` para o Arquiteto e o Joaquim. Ela não… |
| 2026-12-24 04:42:37 | `infra-guardian` | 2ª | APROVADO | `16_task` | nenhuma nova |
| 2026-12-24 04:43:00 | `test-engineer` | 2ª | APROVADO | `16_task` | Nada prende o limite de baixo da altura. O comentário em `BemVindo.tsx:19-20` diz que o aviso se lê sem rolar a região, mas nenhum teste falharia se ela… |
| 2026-12-24 04:43:01 | `frontend-reviewer` | 2ª | APROVADO | `16_task` | Telas com menos de 768 px de altura útil (conta minha, não medida): a região maior usa quase toda a folga do passo 4. Num Chromebook com a barra do navegador,… |
| 2026-12-24 04:43:05 | `revisor-geral` | 2ª | APROVADO | `16_task` | uma, abaixo |
| 2026-12-24 03:20:59 | `conformidade-reviewer` | 1ª | APROVADO | `15_task` | As fotos não mostram a linha do pedido junto de um cartão com o resultado pronto: a `mesa15--2` saiu com a geração recusada. O caso está coberto em unidade (`o… |
| 2026-12-24 03:21:27 | `revisor-geral` | 1ª | APROVADO | `15_task` | A linha some por ação feita em outra conversa. |
| 2026-12-24 03:22:15 | `frontend-reviewer` | 1ª | APROVADO | `15_task` | Pedido seguinte com o cartão preso em `/conversa` (`apps/web/src/areas/professor/assistente/Conversa.tsx`, `startNestaConversa`). Com o resultado pronto, a… |
| 2026-12-24 03:23:00 | `test-engineer` | 1ª | REPROVADO | `15_task` | Cláusula nova sem bloco de mutação, com motivo falso. |
| 2026-12-24 04:08:58 | `conformidade-reviewer` | 2ª | APROVADO | `15_task` | Nenhuma foto mostra a linha do pedido junto de um cartão com o resultado pronto. A `mesa15--2-linha-e-cartao-com-o-desfecho` é de uma geração recusada. Vale… |
| 2026-12-24 04:09:03 | `infra-guardian` | 2ª | APROVADO | `15_task` | Em `mesa15--7-recusa-na-conversa--celular.png`, a frase do pedido anterior não aparece: a caixa fixa cobre o trecho abaixo da resposta. Pode ser só efeito da… |
| 2026-12-24 04:09:27 | `frontend-reviewer` | 2ª | APROVADO | `15_task` | Frase coberta pela caixa a 360 px (`mesa15--4-recusa-e-texto-novo-acima-de-600--celular.png`, `apps/web/src/areas/professor/assistente/Conversa.tsx:230`):… |
| 2026-12-24 04:09:34 | `revisor-geral` | 2ª | APROVADO | `15_task` | "Sem aplicar" da ordem r1 ainda não está na árvore. |
| 2026-12-24 04:09:41 | `test-engineer` | 2ª | APROVADO | `15_task` | Acrescentar à tabela "Testes que provam a regra" do `15_task.md` a linha do caso novo, "a falha do envio seguinte é a dela". Hoje ele só aparece em "Mutações". |
| 2026-12-24 12:38:42 | `tenancy-guardian` | 1ª | APROVADO | `9_task` | `apps/api/src/assistente/texto-colado.int.test.ts`: incluir um caso com texto colado enviado por professora de outra escola (e pela colega) com a turma e a… |
| 2026-12-24 12:38:49 | `privacy-guardian` | 1ª | APROVADO | `9_task` | `packages/core/src/conformidade/d55.ts:318` e `:258`: separadores que faltam. Na sonda, uma resposta de 13 palavras em mensagem com menos de 160 caracteres não… |
| 2026-12-24 12:39:22 | `revisor-geral` | 1ª | APROVADO | `9_task` | Comparei a regra nova com a do HEAD numa sonda de 19 frases. Os itens 1 e 2 vêm dela. |
| 2026-12-24 12:39:25 | `frontend-reviewer` | 1ª | APROVADO | `9_task` | "Só conversar" promete uma resposta que não vem (`mesa9--2-atividade-600-resposta--computador.png` e `--celular.png`). |
| 2026-12-24 12:39:38 | `conformidade-reviewer` | 1ª | APROVADO | `9_task` | 5, abaixo |
| 2026-12-24 12:39:41 | `llm-integrator` | 1ª | APROVADO | `9_task` | `tema` deixou de ser obrigatório no schema enviado ao modelo (`packages/core/src/ia/tasks/propor-ferramenta.ts:77`). |
| 2026-12-24 12:40:07 | `pedagogia-reviewer` | 1ª | APROVADO | `9_task` | Adaptação (`packages/core/src/ia/tasks/propor-ferramenta.ts:118` e `:196`): o passo 2 deveria pegar só o pedido de adaptar uma atividade ("adaptar", "versão… |
| 2026-12-24 12:40:09 | `infra-guardian` | 1ª | APROVADO | `9_task` | `docs/runbook.md:1871-1878` (subida da F7): |
| 2026-12-24 12:42:05 | `test-engineer` | 1ª | REPROVADO | `9_task` | `packages/core/src/conformidade/d55.ts:440`: o pedido de rubrica que passou a ser recusado não tem teste. |
| 2026-12-24 21:50:38 | `test-engineer` | 2ª | APROVADO | `9_task` | `tasks/prd-chat-e-ferramentas-professor/9_task.md:137`: a seção "Para quem revisa" ainda lista `Conversa.tsx` como arquivo sem mudança, e ele mudou nesta… |
| 2026-12-24 21:50:46 | `privacy-guardian` | 2ª | APROVADO | `9_task` | nenhuma nova. Seguem abertas, já no `TODO.md`: |
| 2026-12-24 21:50:54 | `revisor-geral` | 2ª | APROVADO | `9_task` | `tasks/prd-chat-e-ferramentas-professor/9_task.md:137` ficou falso. |
| 2026-12-24 21:51:24 | `conformidade-reviewer` | 2ª | APROVADO | `9_task` | 1, abaixo |
| 2026-12-24 21:51:36 | `pedagogia-reviewer` | 2ª | APROVADO | `9_task` | Incluir `d55_amostras-001` e `-010` junto da 002 e da 017 na medida da 11.0. Para o Arquiteto: contar "lista" só como substantivo ("uma lista de…"), em… |
| 2026-12-24 21:51:37 | `frontend-reviewer` | 2ª | APROVADO | `9_task` | nenhuma nova. Na escola vazia, o pedido de opinião sobre um texto recebe "Peça à coordenação o material desta série" em vez da recusa… |
| 2026-12-24 21:51:38 | `tenancy-guardian` | 2ª | APROVADO | `9_task` | apps/api/src/assistente/texto-colado.int.test.ts:127-130: separar em dois envios, um com a conversa |
| 2026-12-24 21:51:47 | `llm-integrator` | 2ª | APROVADO | `9_task` | O comentário em `apps/web/src/areas/professor/assistente/Conversa.tsx:112` vale só para parte dos casos. |
| 2026-12-24 23:07:39 | `revisor-geral` | 1ª | APROVADO | `11_task` | Alinhar a medida à conferência antes de rodar o lote, que só se usa uma vez. |
| 2026-12-24 23:08:01 | `infra-guardian` | 1ª | APROVADO | `11_task` | Sem sinal da troca de saída. `packages/core/src/ia/tasks/propor-ferramenta.ts` (`ajustar`): quando o modelo aponta juízo, ou o texto livre vira a frase fixa, a… |
| 2026-12-24 23:10:46 | `privacy-guardian` | 1ª | APROVADO | `11_task` | `tools/ia/medir-d55.ts:413`: com `--provedor-contratado`, o lote retido vai a um provedor de fora sem ninguém afirmar que o contrato veda treinamento. O… |
| 2026-12-24 23:11:32 | `conformidade-reviewer` | 1ª | APROVADO | `11_task` | Alinhar a medida à produção antes de consumir o lote retido. |
| 2026-12-24 23:11:33 | `test-engineer` | 1ª | REPROVADO | `11_task` | `packages/core/src/ia/tasks/propor-ferramenta.ts:100`: a `classificacao` obrigatória na proposta não tem teste nem bloco. |
| 2026-12-24 23:13:15 | `privacy-guardian` | 2ª | APROVADO | `11_task` | `tools/ia/medir-d55.ts:413`: exigir a afirmação de treinamento vedado junto de `--provedor-contratado`, como já faz o `avaliar-modelos.ts`. Esta não mudou. |
| 2026-12-24 23:15:57 | `llm-integrator` | 1ª | AJUSTES NECESSÁRIOS | `11_task` | `tools/ia/medir-d55.ts:416`, com a contagem em `:166` e `:221`: a medida conta contra o modelo chamadas que nunca saíram. |
| 2026-12-24 23:41:47 | `conformidade-reviewer` | 2ª | APROVADO | `11_task` | nenhuma nova. As duas da 1ª rodada têm destino: |
| 2026-12-24 23:41:52 | `privacy-guardian` | 3ª | APROVADO | `11_task` | `tools/ia/medir-risco-a-vida.ts:202` ainda usa `createLLMGateway`, que monta a reserva se ela estiver configurada, e `exigirModeloDaMedida` (linhas 182-189) só… |
| 2026-12-24 23:42:07 | `infra-guardian` | 2ª | APROVADO | `11_task` | nenhuma nova. As duas da 1ª rodada estão no `TODO.md`, com dono: o contador de recusas por motivo e por modelo, e observar `ia.geracao.reserva` e… |
| 2026-12-24 23:42:29 | `revisor-geral` | 2ª | APROVADO | `11_task` | Função da `saidaQualitativa` desatualizada no README do `ouro`. |
| 2026-12-24 23:42:29 | `test-engineer` | 2ª | APROVADO | `11_task` | `tools/ia/medir-d55.test.ts:383`: o caso do servidor fora do ar fecha uma porta e a usa em seguida. Outro processo pode ocupá-la nesse intervalo, embora seja… |
| 2026-12-24 23:42:53 | `llm-integrator` | 2ª | APROVADO | `11_task` | Texto do `cenarios.md` §5, item 3 (`tasks/prd-chat-e-ferramentas-professor/cenarios.md:185`). A frase nova sobre falha do modelo entrou antes de "Na positiva,… |
| 2026-12-25 02:34:21 | `revisor-geral` | 1ª | APROVADO | `18_task` | Alinhamento do nome com o sino: em `apps/web/src/components/CascaDaEscola.tsx:357-364`, o `-mb-2` da âncora entra na conta do `items-center`. |
| 2026-12-25 02:34:30 | `frontend-reviewer` | 1ª | APROVADO | `18_task` | Nome cortado no celular. A 360 px, com o sino com número, a barra de topo mostra só "Colég..." (`vitrine/professora--professor-turmas--celular.png`), o que não… |
| 2026-12-25 02:34:45 | `test-engineer` | 1ª | APROVADO | `18_task` | Primeiro bloco de mutação (`18_task.md:80-85`), sem a linha `falha:`. Pela leitura do código (não rodei a mutação), o vermelho vem do `findByText('Camila… |
| 2026-12-25 02:55:03 | `frontend-reviewer` | 2ª | APROVADO | `18_task` | O nome cortado na barra de topo a 360 px ("Colég...") e "FERRAMEN..." na barra de baixo seguem visíveis. São anteriores a esta tarefa e já estão em `TODO.md`… |
| 2026-12-25 02:55:39 | `revisor-geral` | 2ª | APROVADO | `18_task` | Comentário incompleto: em `apps/web/src/components/CascaDaEscola.tsx:354-355`, o texto diz que "a margem negativa fica na âncora", mas agora o nome também tem… |
| 2026-12-25 02:05:11 | `conformidade-reviewer` | 1ª | APROVADO | `17_task` | Ampliar o item novo do `TODO.md` (17.0) sobre a frase escondida a 360 px. O item fala de recusado "de perto de 600 caracteres" e do "fim da frase". Na foto… |
| 2026-12-25 02:05:28 | `test-engineer` | 1ª | APROVADO | `17_task` | `cenarios.md:63` lista "gravar a marca quando o texto volta" como mutação que derruba o cenário, e o documento não tem bloco para ela. O teste a pega, porque a… |
| 2026-12-25 02:06:02 | `revisor-geral` | 1ª | REPROVADO | `17_task` | `apps/web/src/areas/professor/assistente/Conversa.tsx:140`: a frase da recusa volta sem o texto. |
| 2026-12-25 02:06:18 | `frontend-reviewer` | 1ª | APROVADO | `17_task` | O Início pula enquanto ela digita no computador (`apps/web/src/areas/professor/inicio/Home.tsx:149-156`). |
| 2026-12-25 02:43:48 | `conformidade-reviewer` | 2ª | APROVADO | `17_task` | Priorizar o item já aberto no `TODO.md` sobre a proposta que nasce de "sobre isso". Em `apps/web/src/areas/professor/assistente/Conversa.tsx`,… |
| 2026-12-25 02:44:07 | `frontend-reviewer` | 2ª | APROVADO | `17_task` | nenhuma nova. As da 1ª rodada estão no `TODO.md` ou recusadas com motivo na `17_task.md`. |
| 2026-12-25 02:44:07 | `test-engineer` | 2ª | APROVADO | `17_task` | `apps/web/src/areas/professor/assistente/Conversa.test.tsx:2409`: o teste da altura olha só a classe `min-h-11`. O `md:min-h-9`, do computador, não tem… |
