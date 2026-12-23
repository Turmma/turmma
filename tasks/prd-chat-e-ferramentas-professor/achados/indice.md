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
