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
