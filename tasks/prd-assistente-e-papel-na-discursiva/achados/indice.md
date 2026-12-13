# Índice dos achados das revisões

Uma linha por rodada que exigiu alguma coisa. O texto inteiro está no arquivo do documento, nesta
pasta (`<documento>.md`), no bloco com o mesmo fim. Escrito pelo hook `tools/processo/revisoes.ts`.
Não edite à mão.

Leia este índice antes de codar, e abra só os blocos que interessam à tarefa de agora.

| Fim | Revisor | Rodada | Veredito | Documento | O que exigiu |
|---|---|---|---|---|---|
| 2026-12-12 21:41:35 | `llm-integrator` | 1ª | APROVADO | `revisao-spec` | Em §8 ou na tarefa, listar as variáveis explícitas do prompt de `gerar_rubrica`: enunciado, gênero, critérios, níveis, série e disciplina. Também dizer que o… |
| 2026-12-12 21:41:46 | `frontend-reviewer` | 1ª | APROVADO | `revisao-spec` | Carregando e erro de carga. A §9 e o `cenarios.md` §6 não os descrevem em nenhuma das telas novas ou alteradas. Faltam: |
| 2026-12-12 21:41:51 | `pedagogia-reviewer` | 1ª | APROVADO | `revisao-spec` | Revisar a lista fechada de juízo da §8 para não reprovar rubrica legítima, com cenário que a prove. |
| 2026-12-12 21:42:02 | `tenancy-guardian` | 1ª | APROVADO | `revisao-spec` | Cenários §2: falta o caso de corpo com `escolaId` ou `anoLetivoId` recusado pelo esquema estrito. Vale para `parametrosDaRubricaSchema`, para o corpo do `PUT… |
| 2026-12-12 21:43:21 | `privacy-guardian` | 1ª | REPROVADO | `revisao-spec` | Tech Spec §7, linha "Campos novos", e §7b. A spec admite que um texto de aluno colado no enunciado do cartão chega ao modelo, e por isso declara as duas… |
| 2026-12-12 21:43:28 | `test-engineer` | 1ª | REPROVADO | `revisao-spec` | Faltam a escola sem ano letivo e o vínculo encerrado com outro aberto nas rotas novas (cenarios.md §2). |
| 2026-12-12 21:43:35 | `conformidade-reviewer` | 1ª | REPROVADO | `revisao-spec` | Tech Spec §7b, "Resto declarado", e §8, "Conferência da saída" de `gerar_rubrica`. A proteção descrita não cobre a sugestão de nota sobre texto de aluno colado… |
| 2026-12-12 21:44:54 | `infra-guardian` | 1ª | REPROVADO | `revisao-spec` | Tech Spec §7c, linha "PDF", e §5.4, "Aplicar e imprimir": o caderno com discursivas é gerado dentro do request, e o próprio precedente mostra que não cabe. |
| 2026-12-13 01:11:24 | `llm-integrator` | 2ª | APROVADO | `revisao-spec` | Registrar na tarefa da rubrica a conta real de tokens de saída do pior caso, que é 15 objetivas mais 1 discursiva (cerca de 5.900), para a margem ficar visível. |
| 2026-12-13 01:11:33 | `tenancy-guardian` | 2ª | APROVADO | `revisao-spec` | §4: declarar que `discursivas.pdf` não aceita query string. Um parâmetro que a rota não conhece deve responder o mesmo `404`, como já faz o… |
| 2026-12-13 01:12:28 | `conformidade-reviewer` | 2ª | APROVADO | `revisao-spec` | Texto curto sem a chave armada (§7b). Com `atribuiNotaOuConceito` desligado nos níveis, um texto de aluno curto colado no enunciado, sem dois-pontos, sem aspas… |
| 2026-12-13 01:13:00 | `test-engineer` | 2ª | REPROVADO | `revisao-spec` | Tech Spec §3 (`parametrosDeFerramentaSchema`) e `cenarios.md` §1, linha 20: a mutação "teto 5" não deixa a linha vermelha. |
| 2026-12-13 01:13:15 | `infra-guardian` | 2ª | APROVADO | `revisao-spec` | §3 e §7c, o check de `consumo_ia`. O `migrar` roda tudo numa transação só. Por isso o `ADD … NOT VALID` seguido do `VALIDATE` varre a `consumo_ia` inteira com… |
| 2026-12-13 01:13:16 | `privacy-guardian` | 2ª | REPROVADO | `revisao-spec` | Tech Spec §7b, "Resto declarado", e §7, linha "Provedor externo"; `cenarios.md` §1, linha 28 (nova nesta rodada). |
| 2026-12-13 01:17:09 | `privacy-guardian` | 3ª | APROVADO | `revisao-spec` | §7, linha "Provedor externo": escrever na própria Tech Spec o que hoje só está no consolidado do `revisao-spec.md`. A atividade segue como hoje: o tema… |
| 2026-12-13 01:17:12 | `conformidade-reviewer` | 3ª | APROVADO | `revisao-spec` | A palavra "segue" na §7b está errada. Hoje a conferência de nota (`atribuiNotaOuConceito`) só roda em `propor_ferramenta`… |
| 2026-12-13 01:17:37 | `test-engineer` | 3ª | APROVADO | `revisao-spec` | `cenarios.md` §1, linha 21: tirar a mutação "ausente contando 0" da coluna, ou dizer que ela não muda o resultado. |
| 2026-12-13 01:17:48 | `infra-guardian` | 3ª | REPROVADO | `revisao-spec` | Tech Spec §3 ("Migrations", item `0077`) e §7c ("Migration e volta"). A spec diz que a 0077 cria só o check `consumo_ia_rubrica_sem_conversa`. Isso não basta.… |
| 2026-12-13 01:19:48 | `infra-guardian` | 4ª | APROVADO | `revisao-spec` | §7c, volta do código. Pode haver job de `gerar_rubrica` ainda na fila `ferramenta` quando o código anterior voltar. O worker anterior não conhece a tarefa, e o… |
| 2026-12-13 03:15:11 | `tenancy-guardian` | 1ª | APROVADO | `1_task` | `packages/core/drizzle/0077_discursiva_no_papel.sql`: nenhum teste distingue as três cláusulas de escopo do ramo do papel (`a."escola_id"/"ano_letivo_id"`,… |
| 2026-12-13 03:15:23 | `conformidade-reviewer` | 1ª | APROVADO | `1_task` | Na tela "Lançar as discursivas" e no diagnóstico (tarefas seguintes), não somar os níveis num total nem mostrar o nome do nível como pontuação do aluno. O… |
| 2026-12-13 03:15:35 | `infra-guardian` | 1ª | APROVADO | `1_task` | Em `apps/api/src/atividade/prova-no-papel/prova-no-papel.service.ts:168`, a recusa de `marcas` vazia acontece depois de `#folhaDoAlunoTravada`. Ela não depende… |
| 2026-12-13 03:15:42 | `privacy-guardian` | 1ª | APROVADO | `1_task` | `apps/api/test/contracts.test.ts`: quando as rotas do `GET` e do `PUT` do lançamento entrarem (5.0/6.0), registrar `discursivasDoAlunoNoPapelResponseSchema` e… |
| 2026-12-13 03:16:20 | `revisor-geral` | 1ª | APROVADO | `1_task` | `apps/web/src/areas/professor/assistente/Conversa.tsx:33` e `:116-118`: se uma proposta `rubrica` chegasse, a tela mostraria "Usar a ferramenta Rubrica",… |
| 2026-12-13 03:16:55 | `test-engineer` | 1ª | REPROVADO | `1_task` | `packages/core/drizzle/0077_discursiva_no_papel.sql:32` e `:34`: duas cláusulas novas de chave sem bloco, e nenhum teste as distingue. |
| 2026-12-13 03:34:01 | `tenancy-guardian` | 2ª | APROVADO | `1_task` | Nenhum teste prova a cláusula `art."ano_letivo_id" = NEW."ano_letivo_id"` em `0077_discursiva_no_papel.sql:36`. Ela é redundante por causa da FK composta,… |
| 2026-12-13 03:34:03 | `test-engineer` | 2ª | APROVADO | `1_task` | No sentido (a), a mista não tem lançamento nenhum. Uma variante com só a discursiva 5 de um aluno faltando provaria também que o ramo usa a contagem `q`/`d` do… |
| 2026-12-13 03:34:18 | `conformidade-reviewer` | 2ª | APROVADO | `1_task` | Na tarefa 4.0, confira que o cartão Rubrica nasce pendente, com autor, data e rejeição com justificativa (regra 70, item 3). O registro está em `1_task.md`,… |
| 2026-12-13 03:34:28 | `infra-guardian` | 2ª | APROVADO | `1_task` | O gatilho pressupõe que o artefato aplicado nunca muda e que existe um único modo de papel, `papel_foto`. Hoje essas duas premissas estão só em comentário na… |
| 2026-12-13 03:34:40 | `privacy-guardian` | 2ª | APROVADO | `1_task` | As recomendações de privacidade da 1ª rodada continuam valendo para as tarefas que já as receberam em `1_task.md`. A 7.0 precisa registrar os dois esquemas do… |
| 2026-12-13 04:47:58 | `privacy-guardian` | 1ª | APROVADO | `2_task` | O teste do log em `apps/api/test/geracao-pela-secao.int.test.ts` procura no log só o enunciado. Valeria procurar também uma descrição de nível da rubrica, que… |
| 2026-12-13 04:48:02 | `tenancy-guardian` | 1ª | APROVADO | `2_task` | `apps/api/src/artefato/artefato.service.ts:149`: a conferência de "citação igual a uma gravada" depende de quem chama passar `gravadas` vindas de um artefato… |
| 2026-12-13 04:48:21 | `infra-guardian` | 1ª | APROVADO | `2_task` | `packages/core/src/ia/tasks/gerar-atividade-objetiva.ts:269-276`: `copiaTrechoLongo` normaliza o texto de todos os trechos de novo para cada discursiva, até… |
| 2026-12-13 04:48:23 | `conformidade-reviewer` | 1ª | APROVADO | `2_task` | Nome do critério sem conferência de nota. Em `packages/core/src/ia/tasks/gerar-atividade-objetiva.ts:479`, um critério chamado, por exemplo, "Argumentação… |
| 2026-12-13 04:48:56 | `revisor-geral` | 1ª | APROVADO | `2_task` | `tasks/prd-assistente-e-papel-na-discursiva/techspec.md:147`: ainda diz que a reserva da atividade é "~37.300", e a linha 164, acrescentada nesta tarefa, diz… |
| 2026-12-13 04:49:11 | `pedagogia-reviewer` | 1ª | AJUSTES NECESSÁRIOS | `2_task` | Conteúdo da matéria é lido como juízo sobre a pessoa (`packages/core/src/ia/rubrica-gerada.ts:13`, `:15`, `:26`). |
| 2026-12-13 04:50:06 | `llm-integrator` | 1ª | APROVADO | `2_task` | Conferência de nota com falso positivo (`packages/core/src/ia/tasks/gerar-atividade-objetiva.ts:88`). Executei `atribuiNotaOuConceito` e ela recusa descrições… |
| 2026-12-13 04:50:20 | `test-engineer` | 1ª | APROVADO | `2_task` | Cláusulas de esquema sem bloco nem motivo, em `packages/core/src/ia/tasks/gerar-atividade-objetiva.ts`: |
| 2026-12-13 05:09:06 | `privacy-guardian` | 2ª | APROVADO | `2_task` | O comentário novo em `artefato.service.ts:148` diz que `gravadas` "nunca" vem do cliente. Hoje só a revisão garante isso. Um teste de integração mandando no… |
| 2026-12-13 05:09:09 | `conformidade-reviewer` | 2ª | APROVADO | `2_task` | O nome do critério escapa da conferência. "Argumentação (vale 2 pontos)" passa (`packages/core/src/ia/tasks/gerar-atividade-objetiva.ts:204`), embora o prompt… |
| 2026-12-13 05:09:23 | `tenancy-guardian` | 2ª | APROVADO | `2_task` | `apps/api/src/artefato/discursiva-a-mao.int.test.ts:205-209`: o caso novo só prova o caminho positivo (a citação de uma objetiva do próprio artefato passa).… |
| 2026-12-13 05:09:37 | `infra-guardian` | 2ª | APROVADO | `2_task` | Incluir pedido com `discursivas` no cenário `FASE=sala` do teste de carga, para medir a fila `ferramenta` com o pedido maior. Já está no `TODO.md`. Continua… |
| 2026-12-13 05:09:46 | `llm-integrator` | 2ª | APROVADO | `2_task` | `packages/core/src/ia/tasks/gerar-atividade-objetiva.ts`, `problemasDasDiscursivas`: os 12 trechos agora são normalizados mesmo com a lista de discursivas… |
| 2026-12-13 05:10:10 | `pedagogia-reviewer` | 2ª | APROVADO | `2_task` | 3.0, a mais importante: em `gerar_rubrica`, a lista de juízo não pode rodar no nome de critério ou de nível que o professor escreveu… |
| 2026-12-13 05:10:28 | `revisor-geral` | 2ª | APROVADO | `2_task` | `packages/core/src/ia/prompts/gerar-atividade-objetiva.ts` e `prompts-caracterizados.test.ts:16`: o texto do prompt mudou, mas a `versao` continua… |
| 2026-12-13 05:11:08 | `test-engineer` | 2ª | APROVADO | `2_task` | O parágrafo novo da seção "Mutações" em `2_task.md` admite que estas cláusulas sobreviveriam à mutação: |
| 2026-12-13 04:20:53 | `tenancy-guardian` | 1ª | APROVADO | `5_task` | O caso de isolamento da folha das discursivas não separa o efeito da cláusula `atividadeAplicada.escolaId` do efeito do filtro de vínculo. Um caso com uma… |
| 2026-12-13 04:21:06 | `privacy-guardian` | 1ª | APROVADO | `5_task` | Na 8.0, a linha 62 de `docs/lgpd.md` deve registrar a folha das discursivas, para o mapa responder por escrito o que hoje só o código e o teste mostram: |
| 2026-12-13 04:21:31 | `conformidade-reviewer` | 1ª | APROVADO | `5_task` | Até as tarefas 7.0 e 8.0 entrarem, quem tentar aprovar o lote de uma prova mista no papel recebe a recusa do gatilho do banco, e não um erro tipado. O motivo é… |
| 2026-12-13 04:21:35 | `infra-guardian` | 1ª | APROVADO | `5_task` | Para a 11.0: a vaga por usuário é uma só para os dois PDFs. Se a tela "Imprimir" disparar `cadernos.pdf` e `discursivas.pdf` juntos, o segundo volta `429… |
| 2026-12-13 04:21:38 | `revisor-geral` | 1ª | APROVADO | `5_task` | O teste da folha da mista não toca o código que separa as objetivas. Em `apps/web/src/areas/professor/prova-no-papel/leitor/conjunto-da-mista.test.ts:12,24`, o… |
| 2026-12-13 04:22:31 | `test-engineer` | 1ª | APROVADO | `5_task` | `conjunto-da-mista.test.ts:24`: o teste fixa `geometriaDaFolha(3)` e não passa por nenhum código que saiba da discursiva, então não falharia se a folha da… |
| 2026-12-13 04:38:59 | `tenancy-guardian` | 2ª | APROVADO | `5_task` | A recomendação da 1ª rodada sobre a dependência de duas camadas (a cláusula `atividadeAplicada.escolaId` e `comVinculoConfirmadoDoProfessor`, que amarra a… |
| 2026-12-13 04:39:08 | `infra-guardian` | 2ª | APROVADO | `5_task` | O cenário de carga dos dois PDFs do papel (três professores imprimindo às 7h20) continua só no TODO.md. Ele precisa entrar no k6 "impressão às 7h20" quando a… |
| 2026-12-13 04:39:13 | `privacy-guardian` | 2ª | APROVADO | `5_task` | O `TODO.md` agora registra a pendência do dossiê (D61) sobre não haver correção às cegas no papel. Esse destino é suficiente, e não peço nada a mais nesta… |
| 2026-12-13 04:39:29 | `conformidade-reviewer` | 2ª | APROVADO | `5_task` | Não chegar à `develop` sem a 8.0 (subtarefa 8.1): aprovar o lote de uma prova mista no papel tem que responder com erro tipado, não com a recusa crua do… |
| 2026-12-13 04:39:41 | `revisor-geral` | 2ª | APROVADO | `5_task` | `cadernos.int.test.ts:669-670`: `geradaDaOrigem?.origem as string` só cala o compilador. Se a consulta voltar vazia, o erro aparece longe dali, dentro da… |
| 2026-12-13 04:40:24 | `test-engineer` | 2ª | APROVADO | `5_task` | Falta o caso contrário do ramo `else` de `escritoAMao`: a versão adaptada de uma atividade escrita à mão, sem execução própria, sai sem o aviso. Hoje a mutação… |
| 2026-12-13 05:28:41 | `tenancy-guardian` | 1ª | APROVADO | `6_task` | O `DELETE` vindo de outra escola não tem caso no arquivo novo. Ele usa o mesmo `#folhaDoAlunoTravada` e o diff não o toca, mas um caso com a professora da B… |
| 2026-12-13 05:28:56 | `privacy-guardian` | 1ª | APROVADO | `6_task` | Hoje, quem marcou um aluno como presente não fica registrado: a tentativa não tem autor (Tech Spec §7) e a criação não vai à auditoria. Se a secretaria… |
| 2026-12-13 05:29:03 | `infra-guardian` | 1ª | APROVADO | `6_task` | `apps/api/src/atividade/prova-no-papel/prova-no-papel.service.ts:173`: a leitura da folha tem contador próprio (`countLeitura`), mas o `lancar` e o `desfazer`… |
| 2026-12-13 05:29:24 | `conformidade-reviewer` | 1ª | APROVADO | `6_task` | Atualizar a AIA da correção de objetiva antes de a spec fechar (`docs/aia/correcao-de-objetiva.md`, linhas 499 e 602-606). A mudança em… |
| 2026-12-13 05:29:25 | `revisor-geral` | 1ª | APROVADO | `6_task` | . |
| 2026-12-13 05:29:30 | `test-engineer` | 1ª | APROVADO | `6_task` | A `techspec.md` §5, item 4, diz que a regra do destaque vale também no recálculo do lote pendente e no lote substituto da reabertura. Nenhum teste cobre o… |
| 2026-12-13 05:43:40 | `tenancy-guardian` | 2ª | APROVADO | `6_task` | `packages/core/src/atividade/encerramento.ts:155`: com a troca de `(discursivas?.length ?? 0) > 0` por `discursivas !== undefined`, um array `discursivas: []`… |
| 2026-12-13 05:43:46 | `infra-guardian` | 2ª | APROVADO | `6_task` | A AIA da correção de objetiva (`docs/aia/correcao-de-objetiva.md:603-605`) ainda conta com o destaque `em_branco`, que deixa de existir na prova mista aplicada… |
| 2026-12-13 05:43:54 | `privacy-guardian` | 2ª | APROVADO | `6_task` | nenhuma nova. Ficam as da 1ª rodada. |
| 2026-12-13 05:44:02 | `conformidade-reviewer` | 2ª | APROVADO | `6_task` | O nome `temDiscursiva` foi escolhido certo. Um teste unitário de `discursivasEmBrancoDe` (papel com discursiva, papel sem discursiva, online) deixaria a… |
| 2026-12-13 05:44:12 | `revisor-geral` | 2ª | APROVADO | `6_task` | `encerramento.ts:162-163`: o comentário de `discursivasEmBrancoDe` ainda fala em "discursivas". Com o parâmetro renomeado para `temDiscursiva`, vale citar o… |
| 2026-12-13 05:44:35 | `test-engineer` | 2ª | APROVADO | `6_task` | `presenca-no-papel.int.test.ts:203`: a recusa ao desfazer da professora da B vem do vínculo, porque ela não tem vínculo nenhum na turma da escola A. Por isso a… |
