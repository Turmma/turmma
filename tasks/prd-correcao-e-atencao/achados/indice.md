# Índice dos achados das revisões

Uma linha por rodada que exigiu alguma coisa. O texto inteiro está no arquivo do documento, nesta
pasta (`<documento>.md`), no bloco com o mesmo fim. Escrito pelo hook `tools/processo/revisoes.ts`.
Não edite à mão.

Leia este índice antes de codar, e abra só os blocos que interessam à tarefa de agora.

| Fim | Revisor | Rodada | Veredito | Documento | O que exigiu |
|---|---|---|---|---|---|
| 2026-12-01 12:17:29 | `frontend-reviewer` | 1ª | AJUSTES NECESSÁRIOS | `revisao-spec` | Tech Spec §9 e `cenarios.md` §4: carregando e vazio não estão especificados nas telas novas. Vazio está só em "Sem contestação: nada". Isso é omissão, não… |
| 2026-12-01 12:17:46 | `pedagogia-reviewer` | 1ª | AJUSTES NECESSÁRIOS | `revisao-spec` | Tech Spec §5.1, §9 e cenários §4: o motivo `mais_de_uma_certa` e o `nenhuma_certa` não têm desfecho definido. O aluno é induzido a um caminho sem saída, e o… |
| 2026-12-01 12:18:36 | `tenancy-guardian` | 1ª | REPROVADO | `revisao-spec` | A mensagem de erro pode revelar o dado antes de checar o alcance, e nenhum teste pega isso. |
| 2026-12-01 12:19:06 | `privacy-guardian` | 1ª | REPROVADO | `revisao-spec` | Tech Spec §4, parágrafo do `apresentado`, e `cenarios.md` RF2 ("O `recorrecao` do lote novo lista… os alunos cujos acertos mudaram, com antes e agora"). |
| 2026-12-01 12:19:27 | `conformidade-reviewer` | 1ª | REPROVADO | `revisao-spec` | A explicação escrita pela IA chega ao aluno ao lado de um gabarito que ela contradiz (Tech Spec §1, §5.7, §9; cenários §1 RF2). |
| 2026-12-01 12:19:39 | `infra-guardian` | 1ª | REPROVADO | `revisao-spec` | Techspec §5.1 (com §7c "Caminho quente" e `cenarios.md` §3, "Correção × encerrar") |
| 2026-12-01 12:20:52 | `test-engineer` | 1ª | REPROVADO | `revisao-spec` | Nenhuma rota tem cenário de escola sem ano letivo em curso (Tech Spec §4; `cenarios.md` §2). |
| 2026-12-01 12:21:49 | `revisor-geral` | 1ª | REPROVADO | `revisao-spec` | §5.8 deixou de fora três lugares que leem o estado do lote. Com o estado novo `substituida`, cada um quebra de um jeito: |
| 2026-12-01 12:28:19 | `frontend-reviewer` | 2ª | APROVADO | `revisao-spec` | `cenarios.md` §4: a lista de quem mudou está limitada ao lote, mas não diz isso. Vale escrever na tarefa que ela é a mesma lista do lote, que já tem… |
| 2026-12-01 12:28:30 | `pedagogia-reviewer` | 2ª | APROVADO | `revisao-spec` | Teste de `vigente`. `cenarios.md` só tem teste de `vigente` falso para o recorrigido pendente (linha 45). Falta um cenário para cada um dos outros casos:… |
| 2026-12-01 12:28:47 | `privacy-guardian` | 2ª | APROVADO | `revisao-spec` | `tasks/prd-correcao-e-atencao/prd.md:73`: a tabela de dados do PRD §8 ainda diz que a retenção do gabarito corrigido é "a do artefato". Hoje contradiz… |
| 2026-12-01 12:28:54 | `infra-guardian` | 2ª | APROVADO | `revisao-spec` | Estado relido depois da trava (§5.1, `techspec.md:77`). Escrever que a correção decide entre aplicação aberta e encerrada pelo estado relido depois de travar.… |
| 2026-12-01 12:28:58 | `tenancy-guardian` | 2ª | REPROVADO | `revisao-spec` | `tasks/prd-correcao-e-atencao/techspec.md:88` e `cenarios.md:65`. Esta rodada trocou o motivo por `alternativa` e criou uma checagem nova: a alternativa do… |
| 2026-12-01 12:29:37 | `test-engineer` | 2ª | REPROVADO | `revisao-spec` | Contestação aceita com alternativa diferente da corrigida. Locais: `techspec.md:78-79` (§5.1), `techspec.md:89` (§5.5) e `cenarios.md:50`, `:45` e `:91`. |
| 2026-12-01 12:29:40 | `conformidade-reviewer` | 2ª | REPROVADO | `revisao-spec` | da rodada 1 |
| 2026-12-01 12:30:29 | `revisor-geral` | 2ª | REPROVADO | `revisao-spec` | A. A contestação vira "aceita" sem olhar a alternativa que o aluno marcou. Isso nasce da decisão nova do Joaquim (um motivo só, com a alternativa que o aluno… |
| 2026-12-01 12:39:48 | `pedagogia-reviewer` | 3ª | APROVADO | `revisao-spec` | Em `cenarios.md` §4, "Aluno, por questão": para a contestação ainda aberta depois da correção do gabarito, acrescentar uma frase como "Quem dá a aula ainda vai… |
| 2026-12-01 12:39:50 | `tenancy-guardian` | 3ª | APROVADO | `revisao-spec` | `cenarios.md:54`: depois de uma correção, a contagem de abertas das turmas sem vínculo cai exatamente pelo número de alunos dessas turmas que marcaram a… |
| 2026-12-01 12:40:18 | `conformidade-reviewer` | 3ª | APROVADO | `revisao-spec` | Contestação aceita que uma correção seguinte desmente: o aluno marcou C, foi aceita, e depois o gabarito vai de C para D. Ela fica aceita, ligada à correção… |
| 2026-12-01 12:40:30 | `test-engineer` | 3ª | APROVADO | `revisao-spec` | Onde a correção fica presa, em `cenarios.md:92` (contestar × corrigir). A tarefa precisa fixar esse ponto depois do `update` que aceita as contestações, por… |
| 2026-12-01 12:41:17 | `revisor-geral` | 3ª | REPROVADO | `revisao-spec` | `techspec.md:84` (§5.2) e `cenarios.md:35`: o "mesmo número" não vale quando outro lote é substituído no meio. |
| 2026-12-01 12:44:01 | `revisor-geral` | 4ª | REPROVADO | `revisao-spec` | O `vigente` sozinho não separa os textos que o aluno deve ler, e os próprios documentos se contradizem sobre ele. Locais: `techspec.md:60`, `cenarios.md:26`,… |
| 2026-12-01 12:46:04 | `revisor-geral` | 5ª | APROVADO | `revisao-spec` | `techspec.md:59`: a contestação devolve "data", no singular. A frase de `aceita_corrigida_de_novo` ("Aceita em <data>", `cenarios.md:135`) precisa do… |
| 2026-12-01 15:02:00 | `test-engineer` | 1ª | SEM VEREDITO | `1_task` | Veredito: AJUSTES. Há três problemas de ordem entre tarefas, um caso que só passa se a regra estiver errada, cinco cenários do `cenarios.md` sem tarefa e… |
| 2026-12-01 19:49:07 | `tenancy-guardian` | 1ª | APROVADO | `1_task` | Em `correcao-e-atencao.int.test.ts:295` (`substitui_id` de outra escola) e `:330` (artefato da escola B), o caso "de outra escola" não isola a coluna… |
| 2026-12-01 19:49:10 | `frontend-reviewer` | 1ª | AJUSTES NECESSÁRIOS | `1_task` | `apps/web/src/areas/coordenacao/governanca/textos-da-governanca.ts:44-50`, `aprovacaoDoItem`. |
| 2026-12-01 19:49:33 | `privacy-guardian` | 1ª | APROVADO | `1_task` | `apps/web/src/areas/coordenacao/governanca/textos-da-governanca.ts:49`: `aprovacaoDoItem` cai no ramo `rejeitada` para qualquer estado que não seja `aprovada`.… |
| 2026-12-01 19:49:39 | `infra-guardian` | 1ª | APROVADO | `1_task` | Comentário desatualizado. Em `packages/core/src/atividade/correcao-de-objetiva.repository.ts:148-149`, o comentário ainda diz que o índice "um lote não… |
| 2026-12-01 19:49:40 | `revisor-geral` | 1ª | REPROVADO | `1_task` | `apps/web/src/areas/coordenacao/governanca/textos-da-governanca.ts:49` e `apps/web/src/areas/professor/artefatos/entregas.ts:22`. As duas funções que dão o… |
| 2026-12-01 19:50:16 | `test-engineer` | 2ª | REPROVADO | `1_task` | O ano letivo da FK `gabarito_corrigido_artefato_do_ano_da_escola_fk` não tem caso nem bloco, e um mutante sobrevive. |
| 2026-12-01 19:50:17 | `conformidade-reviewer` | 1ª | REPROVADO | `1_task` | O banco aceita lote `substituida` sem o registro da validação (D56; regra 70, itens 1, 3 e 6). |
| 2026-12-01 20:24:17 | `test-engineer` | 3ª | APROVADO | `1_task` | `apps/api/test/arquivo-do-titular.int.test.ts` (caso `a contestação vai nas duas versões`): o `not.toContain` dos dados da escola B não tem controle positivo.… |
| 2026-12-01 20:24:34 | `frontend-reviewer` | 2ª | APROVADO | `1_task` | A coordenação não distingue a correção substituída da aprovada: ambas aparecem como "Aprovado por um professor". O texto vazio do filtro já existe em… |
| 2026-12-01 20:24:35 | `conformidade-reviewer` | 2ª | APROVADO | `1_task` | `apps/web/src/areas/professor/atividades/AtividadesDaTurma.tsx:40` ainda trata como `rejeitada` qualquer estado que não seja `aprovada`, e `Aprovar.tsx:341`… |
| 2026-12-01 20:24:38 | `tenancy-guardian` | 2ª | APROVADO | `1_task` | `tasks/prd-correcao-e-atencao/1_task.md:1269` diz que "a prova do isolamento por escola" é o caso do arquivo do titular com a escola B semeada… |
| 2026-12-01 20:24:42 | `revisor-geral` | 2ª | REPROVADO | `1_task` | `apps/web/src/areas/coordenacao/governanca/textos-da-governanca.ts:49-53` e `apps/web/src/areas/professor/artefatos/entregas.ts:22-25`. A correção da rodada 1… |
| 2026-12-01 20:24:58 | `privacy-guardian` | 2ª | APROVADO | `1_task` | Isolamento por escola: os casos de banco "de outra escola" não isolam sozinho o `escola_id` da FK, e o próprio comentário do teste admite isso. Hoje quem prova… |
| 2026-12-01 20:25:06 | `infra-guardian` | 2ª | APROVADO | `1_task` | A nota de deploy da 0073 fora do horário letivo continua pendente para a tarefa de fechamento. Ela vale mais agora, porque a transação também troca o gatilho… |
| 2026-12-01 20:58:27 | `frontend-reviewer` | 3ª | APROVADO | `1_task` | `apps/web/src/areas/professor/atividades/AtividadesDaTurma.tsx:40`: `estadoDaAtividade` devolve `'rejeitada'` ("Correção rejeitada") para qualquer estado de… |
| 2026-12-01 20:58:28 | `revisor-geral` | 3ª | APROVADO | `1_task` | `apps/web/src/areas/professor/atividades/AtividadesDaTurma.tsx:40` e `Aprovar.tsx:341` ainda tratam como rejeitado qualquer estado que não seja `pendente` nem… |
| 2026-12-01 20:58:36 | `conformidade-reviewer` | 3ª | APROVADO | `1_task` | Concordância. Na Governança e no `approval.ts` padrão, a frase fica "Aprovado por um professor · … · substituída por nova correção": o masculino "Aprovado" ao… |
| 2026-12-01 20:58:45 | `tenancy-guardian` | 3ª | APROVADO | `1_task` | `apps/web/src/areas/coordenacao/governanca/textos-da-governanca.test.ts`: o caso de `substituida` testa o texto, mas não diz que o nome nunca aparece. Vale… |
| 2026-12-01 20:58:59 | `test-engineer` | 4ª | APROVADO | `1_task` | `apps/web/src/areas/professor/atividades/AtividadesDaTurma.tsx:40` ainda transforma qualquer estado diferente de `pendente` e `aprovada` em "Correção… |
| 2026-12-01 20:59:01 | `privacy-guardian` | 3ª | APROVADO | `1_task` | Nenhuma foto tem um lote substituído, porque nada grava esse estado ainda (é a expansão da §7c, nas tarefas 4.0 e 5.0). Quando essas tarefas entrarem, a… |
| 2026-12-01 20:59:02 | `infra-guardian` | 3ª | APROVADO | `1_task` | `apps/web/src/areas/professor/atividades/AtividadesDaTurma.tsx:40` trata todo estado da entrega que não seja `aprovada` como `rejeitada`. Esta rodada não mexeu… |
| 2026-12-01 22:04:25 | `tenancy-guardian` | 1ª | APROVADO | `3_task` | `MINIMO_DE_COLEGAS_PARA_COMPARAR` e `FRACAO_DA_TURMA_QUE_ACERTOU`, em `packages/core/src/atividade/correcao-de-objetiva.ts:523,526`, ainda falam em "colegas" e… |
| 2026-12-01 22:04:39 | `frontend-reviewer` | 1ª | APROVADO | `3_task` | Conserte o seed da vitrine para o `apresentado` passar no `validacaoParaATela` e refaça as fotos do lote. A tela de `Aprovar` com "Quase todos acertaram"… |
| 2026-12-01 22:04:40 | `pedagogia-reviewer` | 1ª | APROVADO | `3_task` | `docs/mvp-rapido.md:149-153` ainda descreve o `padrao_de_erro` como "erro em metade ou mais das questões que 90% dos colegas acertaram" e diz "vale o Joaquim… |
| 2026-12-01 22:04:46 | `infra-guardian` | 1ª | APROVADO | `3_task` | `apps/api/src/atividade/correcao/correcao.service.ts:158` e `:200`: o campo novo muda o `marcaDoApresentado` de todo lote pendente. Quem leu a correção antes… |
| 2026-12-01 22:04:47 | `privacy-guardian` | 1ª | APROVADO | `3_task` | O campo novo muda o hash de `marcaDoApresentado`. Um lote que o professor leu antes do deploy e tenta aprovar depois cai em `CONFLITO` e precisa ser relido.… |
| 2026-12-01 22:04:55 | `conformidade-reviewer` | 1ª | APROVADO | `3_task` | Lote corrigido antes desta tarefa e ainda pendente. A coluna `correcao.destaques` desses lotes guarda `padrao_de_erro` calculado pela regra antiga, que… |
| 2026-12-01 22:05:01 | `revisor-geral` | 1ª | APROVADO | `3_task` | `packages/core/src/atividade/correcao-de-objetiva.ts:625-628`: os nomes `MINIMO_DE_COLEGAS_PARA_COMPARAR` e `FRACAO_DA_TURMA_QUE_ACERTOU` ainda falam em… |
| 2026-12-01 22:06:12 | `test-engineer` | 1ª | REPROVADO | `3_task` | O cenário 1 não tem teste que falharia sem a regra. |
| 2026-12-01 22:26:14 | `revisor-geral` | 2ª | APROVADO | `3_task` | `apps/web/src/areas/professor/atividades/aprovar.test.ts:321-324`: saiu a asserção que confirmava que `PISTA_DO_PADRAO_COM_ANULADA` não existe mais. O… |
| 2026-12-01 22:26:16 | `pedagogia-reviewer` | 2ª | APROVADO | `3_task` | `tasks/prd-correcao-e-atencao/cenarios.md:16` ainda descreve o cenário RF1 como teste de unidade em `correcao-de-objetiva.test.ts`. Alinhe com `3_task.md`, que… |
| 2026-12-01 22:26:21 | `conformidade-reviewer` | 2ª | APROVADO | `3_task` | A tabela "Revisões" em `3_task.md` ainda registra o `test-engineer` 1 como REPROVADO. O commit fica bloqueado até a rodada nova dele constar ali. Isso é… |
| 2026-12-01 22:26:23 | `frontend-reviewer` | 2ª | APROVADO | `3_task` | Arrumar o `apresentado` semeado que derruba a vitrine do lote com 500 ZodError. É anterior a esta tarefa, mas impede a foto da tela. Convém consertá-lo antes… |
| 2026-12-01 22:26:38 | `test-engineer` | 2ª | APROVADO | `3_task` | Asserção que sempre passa. Em `apps/api/src/atividade/correcao/correcao.int.test.ts:163`, o `expect(davi).not.toHaveProperty('motivos')` vale sempre: `outras`… |
