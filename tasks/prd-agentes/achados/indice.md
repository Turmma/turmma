# Índice dos achados das revisões

Uma linha por rodada que exigiu alguma coisa. O texto inteiro está no arquivo do documento, nesta
pasta (`<documento>.md`), no bloco com o mesmo fim. Escrito pelo hook `tools/processo/revisoes.ts`.
Não edite à mão.

Leia este índice antes de codar, e abra só os blocos que interessam à tarefa de agora.

| Fim | Revisor | Rodada | Veredito | Documento | O que exigiu |
|---|---|---|---|---|---|
| 2026-12-16 12:23:38 | `frontend-reviewer` | 1ª | AJUSTES NECESSÁRIOS | `revisao-spec` | B1. Governança, estado com suspensão só da Turmma (§9, cenários §4). |
| 2026-12-16 12:23:45 | `llm-integrator` | 1ª | AJUSTES NECESSÁRIOS | `revisao-spec` | A conferência não cobre toda chamada que sai, e `passos` contado por `gasto.tentativas` subconta. Seções §5.1 e §5.3, contra… |
| 2026-12-16 12:24:38 | `privacy-guardian` | 1ª | REPROVADO | `revisao-spec` | A promessa "a escola vê Turmma, nunca o apelido" não tem leitor nem teste. |
| 2026-12-16 12:24:50 | `tenancy-guardian` | 1ª | REPROVADO | `revisao-spec` | Tech Spec §6, segundo item, e `cenarios.md` §1 (RF3, linha 25) e §2 (linha 52). O teste de isolamento do gasto anterior não tem como ser montado como está… |
| 2026-12-16 12:24:56 | `test-engineer` | 1ª | REPROVADO | `revisao-spec` | Classificação parada no limite (PRD §7, linha 1; Tech Spec §5, passo 4). Nenhum cenário confere que a seção fica sem classificação e que `falhas_seguidas` sobe… |
| 2026-12-16 12:26:36 | `conformidade-reviewer` | 1ª | REPROVADO | `revisao-spec` | Seção 5, passo 2 da suspensão ("Todo leitor de hoje passa a ver as duas sem mudar de chamada"): a afirmação é falsa. Dois leitores leem `suspensao_de_funcao`… |
| 2026-12-16 12:26:42 | `infra-guardian` | 1ª | REPROVADO | `revisao-spec` | techspec §5 "Limite", passos 1 e 3, e o RF4: a conferência não pega toda chamada que sai. |
| 2026-12-16 12:31:53 | `frontend-reviewer` | 2ª | APROVADO | `revisao-spec` | §9 e cenarios §5: nomear os estados carregando, vazio e erro da aba Funções, da lista de escolas (busca sem resultado: convidar a limpar o filtro) e do detalhe… |
| 2026-12-16 12:32:15 | `llm-integrator` | 2ª | APROVADO | `revisao-spec` | TechSpec §5, Suspensão, 1 e 2: "retomar em todas" não diz se audita uma linha por escola, como o suspender. A tarefa deve fixar a simetria, e o RF13 deve… |
| 2026-12-16 12:32:51 | `tenancy-guardian` | 2ª | APROVADO | `revisao-spec` | A cerca está contraditória (cenarios.md:77, techspec §3 l. 31-33). O texto diz que só o `SuspensaoRepository` lê `suspensao_pela_turmma`. Mas o… |
| 2026-12-16 12:32:51 | `privacy-guardian` | 2ª | APROVADO | `revisao-spec` | Tech Spec §5, Suspensão, 5: fazer o listDaEscola devolver já pela autorParaAEscola (ou trocar RegistroAuditado.autorOperador por autor), em vez de depender só… |
| 2026-12-16 12:33:45 | `conformidade-reviewer` | 2ª | REPROVADO | `revisao-spec` | Tech Spec §9 ("Textos desmentidos" e "Professor") e cenários §2 (RF12 e RF14, tela): a fala ao professor continua dizendo que a coordenação suspendeu quando… |
| 2026-12-16 12:33:48 | `infra-guardian` | 2ª | REPROVADO | `revisao-spec` | `tasks/prd-agentes/techspec.md:72` (§5 Limite, passo 3): o corte vira chamada fantasma. |
| 2026-12-16 12:34:17 | `test-engineer` | 2ª | REPROVADO | `revisao-spec` | Tech Spec §5, Limite, 3, e cenarios §1, RF2: a contagem de passos por `gasto.chamadas.length` não tem cenário que a prove. É cláusula nova, exigida pelo… |
| 2026-12-16 12:36:32 | `conformidade-reviewer` | 3ª | REPROVADO | `revisao-spec` | techspec.md §9 ("Textos desmentidos") e cenarios.md §2 (RF11, textos): a lista para em quatro arquivos e deixa de fora: |
| 2026-12-16 12:37:29 | `infra-guardian` | 3ª | APROVADO | `revisao-spec` | §5 Limite 3, vaga a devolver no degrau do 429. O texto deveria dizer qual vaga volta: a do menor. A do principal fica com a estimativa, porque o 429 dele saiu.… |
| 2026-12-16 12:38:50 | `test-engineer` | 3ª | REPROVADO | `revisao-spec` | O gasto anterior lido do banco não tem cenário que o prove. `techspec.md:68-70` manda somar `tentativas` (a linha sem chamada vale 0) e `custo_micros`. |
| 2026-12-16 12:40:35 | `test-engineer` | 4ª | APROVADO | `revisao-spec` | cenarios.md:68. O gatilho lança para toda a entidade `suspensao_pela_turmma`, então quebra já no primeiro insert de auditoria. Com isso sobrevive um commit… |
| 2026-12-16 12:40:38 | `conformidade-reviewer` | 4ª | APROVADO | `revisao-spec` | Docblocks fora da guarda. Três textos falam da suspensão como se fosse sempre da coordenação e ficam fora tanto da guarda quanto da lista da §9: |
| 2026-12-16 19:38:27 | `conformidade-reviewer` | 1ª | APROVADO | `1_task` | `packages/core/src/ia/suspensao.repository.ts:21-23`: o docblock novo diz que a entrega de adaptação de uma função suspensa "só se rejeita". Em `apps/api/src`… |
| 2026-12-16 19:38:45 | `tenancy-guardian` | 1ª | APROVADO | `1_task` | Em `packages/shared/src/privacidade/classificacao.ts`, `suspensao_pela_turmma` está com retenção `FIM_DE_CONTRATO`. A linha global não tem escola, e um expurgo… |
| 2026-12-16 19:38:52 | `revisor-geral` | 1ª | APROVADO | `1_task` | `tasks/prd-agentes/1_task.md:93-97`. A seção "Como testar" cita testes que não são desta tarefa: |
| 2026-12-16 19:39:09 | `privacy-guardian` | 1ª | APROVADO | `1_task` | Retenção da linha global. O `docs/lgpd.md:113` diz que a linha "em todas" sai em "vigência + 5 anos, contados da retomada" e não com o fim de contrato de uma… |
| 2026-12-16 19:39:48 | `infra-guardian` | 1ª | APROVADO | `1_task` | `TODO.md:323-346`: a 0079 não entrou na lista de migrations a refazer antes do staging. Faltam dois itens: |
| 2026-12-16 19:39:52 | `test-engineer` | 1ª | APROVADO | `1_task` | `packages/core/src/ia/suspensao.test.ts:75-76`: `rejects.toThrow()` sem mensagem passa com qualquer erro, até um `TypeError`. Use `'consulta com escopo sem… |
| 2026-12-16 23:07:46 | `tenancy-guardian` | 2ª | APROVADO | `1_task` | A recomendação da 1ª rodada (a cerca deve fixar que o escritor da `suspensao_pela_turmma` escreve só nessa tabela e só por rota da operação) foi levada para a… |
| 2026-12-16 23:08:03 | `infra-guardian` | 2ª | APROVADO | `1_task` | Não ficou recomendação nova. Conferi o que o diff da rodada 1 para a 2 afeta: |
| 2026-12-16 23:08:09 | `conformidade-reviewer` | 2ª | APROVADO | `1_task` | O comentário novo diz algo que o código não faz. Fica em `packages/core/src/ia/suspensao.repository.ts:21-22`, que agora diz: "Hoje nenhum código recusa a… |
| 2026-12-16 23:08:34 | `privacy-guardian` | 2ª | APROVADO | `1_task` | nenhuma nova. A dívida da linha "em todas" sem rotina de expurgo fica para a validação e para a F12, registrada em `TODO.md`. |
| 2026-12-16 23:08:34 | `test-engineer` | 2ª | APROVADO | `1_task` | Concordo com o adiamento das minhas duas recomendações da 1ª rodada para a tarefa 3.0, como registrado em "Recomendações sem aplicar": restringir a limpeza das… |
| 2026-12-16 23:08:41 | `revisor-geral` | 2ª | REPROVADO | `1_task` | O docblock novo diz o contrário do que o código faz numa salvaguarda do CNE. Arquivo: `packages/core/src/ia/suspensao.repository.ts:66-67`. |
| 2026-12-16 23:39:12 | `revisor-geral` | 3ª | APROVADO | `1_task` | A correção exigida na 2ª rodada foi feita. O docblock de `packages/core/src/ia/suspensao.repository.ts:19-22` agora diz que o lote de `correcao_de_objetiva` só… |
| 2026-12-17 01:14:39 | `tenancy-guardian` | 1ª | APROVADO | `2_task` | Limpeza dos testes, em `governanca.int.test.ts` (`suspenderPelaTurmma`), `agendamento.int.test.ts` (`limpar`) e `entrega.int.test.ts` (o `onTestFinished` do… |
| 2026-12-17 01:14:43 | `privacy-guardian` | 1ª | APROVADO | `2_task` | Na 5.0, quando `suspensaoPelaTurmma` entrar na Governança, prove no `contracts.test.ts` (linha RF13 do `cenarios.md`) que o DTO rejeita `suspensa_por` e o… |
| 2026-12-17 01:14:46 | `infra-guardian` | 1ª | APROVADO | `2_task` | `apps/api/src/artefato/artefato.int.test.ts:468` e `:500`: a limpeza apaga toda linha global da `suspensao_pela_turmma`, de qualquer função (`escola_id is… |
| 2026-12-17 01:14:56 | `conformidade-reviewer` | 1ª | APROVADO | `2_task` | `apps/web/src/areas/coordenacao/painel/Painel.tsx:86` conta as funções suspensas por `funcao.suspensao !== null`. Com só a suspensão da Turmma, o aviso "Uma… |
| 2026-12-17 01:15:34 | `revisor-geral` | 1ª | APROVADO | `2_task` | `packages/core/src/material/agendamento-da-classificacao.repository.ts:82`: o `requireEscolaId()` solto, sem usar o valor, só existe para satisfazer a guarda… |
| 2026-12-17 01:15:54 | `test-engineer` | 1ª | APROVADO | `2_task` | Há um quinto consumidor de `funcaoEstaAtiva` sem caso da Turmma: `refazOsRecortes`, em `apps/worker/src/processors/agendar-classificacao.ts:164` (a mudança de… |
| 2026-12-17 01:42:11 | `conformidade-reviewer` | 2ª | APROVADO | `2_task` | `apps/web/src/areas/coordenacao/painel/Painel.tsx:86` ainda conta como suspensas só as funções com `funcao.suspensao !== null`. Por isso, uma suspensão só da… |
| 2026-12-17 01:42:14 | `tenancy-guardian` | 2ª | APROVADO | `2_task` | A frase nova de `docs/modelo-de-dados.md:613` diz que o `architecture.test.ts` fecha os três arquivos que leem e escrevem `suspensao_de_funcao`. Se um leitor… |
| 2026-12-17 01:42:15 | `infra-guardian` | 2ª | APROVADO | `2_task` | Da minha 1ª rodada, `vigentes()` sem filtro de função em `suspensao.repository.ts`, com `EXPLAIN` sobre histórico retomado: ficou para a 3.0, como está… |
| 2026-12-17 01:42:27 | `privacy-guardian` | 2ª | APROVADO | `2_task` | nenhuma nova. A recomendação da 1ª rodada, provar na 5.0 que o DTO rejeita `suspensa_por` e o apelido, está registrada em `2_task.md` com a 5.0 como destino.… |
| 2026-12-17 01:42:44 | `revisor-geral` | 2ª | APROVADO | `2_task` | nenhuma nova |
| 2026-12-17 01:43:02 | `test-engineer` | 2ª | APROVADO | `2_task` | `refazOsRecortes`: a mudança de recorte pelo `PATCH`, em `agendar-classificacao.ts`, não tem caso próprio para a suspensão. Se alguém tirar a chamada a… |
| 2026-12-17 01:00:23 | `tenancy-guardian` | 1ª | APROVADO | `8_task` | `InMemoryConsumo.daExecucao` não tem teste de unidade com duas escolas. Hoje só o falso de `llm-gateway.test.ts` (um stub próprio) exercita o gateway. Um caso… |
| 2026-12-17 01:01:12 | `privacy-guardian` | 1ª | APROVADO | `8_task` | O `GastoDaExecucao` é opcional em `LLMGatewayDependencies`, e a divergência está registrada no `8_task.md`. Hoje quem garante que a produção o recebe são os… |
| 2026-12-17 01:01:19 | `revisor-geral` | 1ª | APROVADO | `8_task` | `TODO.md`, item da F5c: ainda cita "R$ 0,22, R$ 3,54, R$ 40,16" como os números da Tech Spec §5. A spec agora diz R$ 3,42 e R$ 40,04. Trocar os números. |
| 2026-12-17 01:02:01 | `infra-guardian` | 1ª | APROVADO | `8_task` | A leitura do gasto, nova em todo turno do Tutor, não tem métrica própria. A falha só gera o log `ia.gasto.leitura_falhou`, e a latência só aparece dentro da… |
| 2026-12-17 01:02:06 | `conformidade-reviewer` | 1ª | REPROVADO | `8_task` | Quando o novo limite corta um turno do Tutor, a pergunta some da supervisão do professor (regra 70, item 4; D8, D47). |
| 2026-12-17 01:03:20 | `test-engineer` | 1ª | APROVADO | `8_task` | "Fiação do Tutor" e "fiação do `ia.module`" estão com o nome errado. Em `apps/*/src`, o único lugar que monta o gateway é `ia-do-worker.module.ts:110`; o… |
| 2026-12-17 01:03:30 | `llm-integrator` | 1ª | APROVADO | `8_task` | O teto do resumo do Analista é R$ 41 por execução (`resumo-do-analista.ts`, `custoMicros: 41_000_000`). Ele protege contra defeito, mas é oito vezes o teto de… |
| 2026-12-17 01:31:22 | `infra-guardian` | 2ª | APROVADO | `8_task` | Às 10h de segunda, a única mudança no caminho quente é que `#semResposta` passa a filtrar por uma lista com um código a mais… |
| 2026-12-17 01:31:24 | `tenancy-guardian` | 2ª | APROVADO | `8_task` | `tasks/prd-agentes/8_task.md`, seção "Mutações": a nota diz que tirar o termo de escola da linha 226 "não muda o resultado", e isso está certo, porque a… |
| 2026-12-17 01:31:29 | `llm-integrator` | 2ª | APROVADO | `8_task` | `sem-resposta.int.test.ts` e o `passageiros.test.ts` provam a lista `SEM_RESPOSTA_DO_TUTOR` e a leitura da professora. Não existe teste que fixe, no lado da… |
| 2026-12-17 01:32:09 | `privacy-guardian` | 2ª | APROVADO | `8_task` | A guarda estática que exige `gasto` em todo `createLLMGateway`, recomendada na 1ª rodada, já está no `TODO.md`. Nada a acrescentar. |
| 2026-12-17 01:32:13 | `test-engineer` | 2ª | APROVADO | `8_task` | O caminho de ponta a ponta do código novo. Em `sem-resposta.int.test.ts:173`, o `it.each` "no worker" passa pelo caminho de verdade: `POST`, job e `comModelo`.… |
| 2026-12-17 01:32:21 | `revisor-geral` | 2ª | APROVADO | `8_task` | `tasks/prd-agentes/cenarios.md` §1 não tem linha para a (h): a pergunta cortada por `LIMITE_DA_EXECUCAO` conta em `semRespostaHoje` e o aluno aparece no uso. O… |
| 2026-12-17 01:32:36 | `conformidade-reviewer` | 2ª | APROVADO | `8_task` | O caso de `LIMITE_DA_EXECUCAO` em `sem-resposta.int.test.ts` grava a execução que falhou direto no banco, sem passar pelo `POST` do aluno, pelo worker e pelo… |
| 2026-12-17 02:59:36 | `infra-guardian` | 1ª | APROVADO | `3_task` | `apps/api/src/operacao/funcoes/suspensao-pela-turmma.repository.ts:75`: o `where (escola_id = $1 or escola_id is null) and retomada_em is null` não aproveita o… |
| 2026-12-17 02:59:37 | `tenancy-guardian` | 1ª | APROVADO | `3_task` | `apps/api/src/operacao/funcoes/` tem quatro métodos `@Unscoped`: três em `SuspensaoPelaTurmmaRepository` e um em `EscolaDoCaminhoRepository`. A regra 10, item… |
| 2026-12-17 02:59:40 | `conformidade-reviewer` | 1ª | APROVADO | `3_task` | `packages/core/src/auditoria/auditoria.repository.ts:69` agora mostra como "Turmma" todo registro feito por operador na auditoria da escola, e não só os da… |
| 2026-12-17 03:00:09 | `privacy-guardian` | 1ª | APROVADO | `3_task` | "rotina" também vira "Turmma". `autorParaAEscola` (`packages/core/src/auditoria/autor-para-a-escola.ts:22`) troca qualquer `autorOperador` não nulo por… |
| 2026-12-17 03:00:16 | `revisor-geral` | 1ª | APROVADO | `3_task` | A linha "Log" da `techspec.md` §7 (`tasks/prd-agentes/techspec.md:119`) ainda diz "ids, tarefa, função, código" e só cita `operacao.funcao.suspensa`. A… |
| 2026-12-17 03:01:56 | `test-engineer` | 1ª | REPROVADO | `3_task` | `apps/api/src/operacao/funcoes/funcoes.controller.ts:41` e `:53`: os `IdPipe` dos dois POST não têm bloco. São cláusulas novas: sem elas, `nao-e-um-uuid` e… |
| 2026-12-17 03:23:10 | `revisor-geral` | 2ª | APROVADO | `3_task` | nenhuma nova |
| 2026-12-17 03:23:31 | `test-engineer` | 2ª | APROVADO | `3_task` | Os casos de transação em `operacao-funcoes.int.test.ts:591-600` criam e apagam um gatilho de restrição na tabela compartilhada `suspensao_pela_turmma`. O… |
| 2026-12-17 04:40:22 | `conformidade-reviewer` | 1ª | APROVADO | `4_task` | `docs/runbook.md:1706`: "Cada retomada audita e avisa a escola". O código das rotas não manda aviso nenhum (`funcoes.service.ts:150-179`). A escola só fica… |
| 2026-12-17 04:40:27 | `tenancy-guardian` | 1ª | APROVADO | `4_task` | `apps/api/src/operacao/funcoes/suspensao-pela-turmma.repository.ts:22-29`: o docblock da classe ainda diz que a Operação suspende "numa escola" e que "a escola… |
| 2026-12-17 04:40:40 | `infra-guardian` | 1ª | APROVADO | `4_task` | `packages/core/src/auditoria/auditoria-insert.repository.ts:39`: o custo da instrução cresce com o número de escolas, e nada avisa quando chega perto do limite… |
| 2026-12-17 04:40:43 | `privacy-guardian` | 1ª | APROVADO | `4_task` | Em `apps/api/test/operacao-funcoes-em-todas.int.test.ts`, um caso que leia, pela `AuditoriaRepository.listDaEscola` de uma das três escolas, a linha que… |
| 2026-12-17 04:40:52 | `revisor-geral` | 1ª | APROVADO | `4_task` | `packages/core/src/auditoria/auditoria-recorder.ts:52`: `saveEmTodasAsEscolas` aceita qualquer `AcaoDeAuditoria` cuja entidade possa ficar sem escola. Hoje… |
| 2026-12-17 04:42:31 | `test-engineer` | 1ª | REPROVADO | `4_task` | `apps/api/test/operacao-funcoes-em-todas.int.test.ts:320`: a corrida suspender × suspender não garante que a segunda chamada esteja de fato esperando, então na… |
| 2026-12-17 05:23:06 | `tenancy-guardian` | 2ª | APROVADO | `4_task` | O `afterAll` de `operacao-funcoes-em-todas.int.test.ts` não apaga mais as escolas e redes que o painel cria. Elas ficam no banco de teste como as da bancada, e… |
| 2026-12-17 05:23:18 | `infra-guardian` | 2ª | APROVADO | `4_task` | O `saveEmTodasAsEscolas` (`packages/core/src/auditoria/auditoria-recorder.ts`) deixou de recusar `finalidade` e passou a aceitar só as ações de… |
| 2026-12-17 05:23:26 | `conformidade-reviewer` | 2ª | APROVADO | `4_task` | O docblock de `packages/core/src/auditoria/auditoria-insert.repository.ts:35-36` ainda diz "sem finalidade, o que o `AuditoriaRecorder` confere antes de… |
| 2026-12-17 05:23:46 | `privacy-guardian` | 2ª | APROVADO | `4_task` | A escola em encerramento continua recebendo a linha com o apelido do operador, porque `insertAuditoriaEmCadaEscola` não filtra pelo estado da escola… |
| 2026-12-17 05:23:50 | `test-engineer` | 2ª | APROVADO | `4_task` | Em `operacao-funcoes-em-todas.int.test.ts:349`, se uma regressão fizer a segunda chamada responder sem esperar, o caso fica vermelho por tempo esgotado do… |
| 2026-12-17 05:24:13 | `revisor-geral` | 2ª | APROVADO | `4_task` | `tasks/prd-agentes/4_task.md:95`, autoconferência 6: o texto ainda diz que há caso para a recusa "da entidade que exige escola e da ação com finalidade". Esses… |
