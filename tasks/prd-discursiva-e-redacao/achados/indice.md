# Índice dos achados das revisões

Uma linha por rodada que exigiu alguma coisa. O texto inteiro está no arquivo do documento, nesta
pasta (`<documento>.md`), no bloco com o mesmo fim. Escrito pelo hook `tools/processo/revisoes.ts`.
Não edite à mão.

Leia este índice antes de codar, e abra só os blocos que interessam à tarefa de agora.

| Fim | Revisor | Rodada | Veredito | Documento | O que exigiu |
|---|---|---|---|---|---|
| 2026-12-05 16:17:01 | `frontend-reviewer` | 1ª | AJUSTES NECESSÁRIOS | `revisao-spec` | Tech Spec §9 ("Aprovar") e §5 passo 6: a confirmação de aprovar e a de "Corrigir de novo" não dizem o que fica à vista. |
| 2026-12-05 16:17:14 | `pedagogia-reviewer` | 1ª | APROVADO | `revisao-spec` | `cega` por salvar. Definir que `cega` é gravado a cada salvamento como `correcaoCega` da atividade E (não `revelada`). Assim a edição pós-revelação e a versão… |
| 2026-12-05 16:18:45 | `tenancy-guardian` | 1ª | REPROVADO | `revisao-spec` | Tech Spec §3, "Tabelas novas", `correcao_discursiva.validacaoId null (FK validacao_do_lote)`. |
| 2026-12-05 16:19:55 | `privacy-guardian` | 1ª | REPROVADO | `revisao-spec` | §7b(a), em confronto com a §2 e a §5: a guarda "discursiva fora da IA" contradiz o desenho e deixa passar SQL cru. |
| 2026-12-05 16:20:29 | `test-engineer` | 1ª | REPROVADO | `revisao-spec` | Escola sem ano letivo em curso, sem cenário (`cenarios.md` §2, Tech Spec §6). Nenhuma rota nova tem o caso. Já existe precedente em… |
| 2026-12-05 16:20:31 | `infra-guardian` | 1ª | REPROVADO | `revisao-spec` | techspec §7c, linhas "Manhã de segunda" e "Métrica e carga": a carga foi medida para uma turma, não para a manhã. |
| 2026-12-05 16:21:44 | `conformidade-reviewer` | 1ª | REPROVADO | `revisao-spec` | Redação aparece com resultado numérico e com a assinatura da IA de correção (item 8, D55; e saída de IA marcada como IA). Trechos: Tech Spec §3 (linha… |
| 2026-12-05 17:40:50 | `frontend-reviewer` | 2ª | AJUSTES NECESSÁRIOS | `revisao-spec` | Tech Spec §9, "Aprovar", contra cenários RF15 (linha 65) e §6 (linha 137). O diálogo mostra turma, avaliação, discursivas corrigidas, em branco, se foi às… |
| 2026-12-05 17:41:01 | `tenancy-guardian` | 2ª | APROVADO | `revisao-spec` | §3 e §4, semente nula. `semente_da_cega uuid null` depende de todo caminho de insert de `atividade_aplicada` (aplicar, segunda chamada, papel) gerar a semente.… |
| 2026-12-05 17:42:27 | `privacy-guardian` | 2ª | APROVADO | `revisao-spec` | §7b(a) e cenarios §4: no código as tabelas são importadas pelo barril `@educa/core` |
| 2026-12-05 17:42:54 | `conformidade-reviewer` | 2ª | APROVADO | `revisao-spec` | Teste da D55 (Tech Spec §3 e §7b). O teste `packages/core/src/db/schema/mvp/mvp-tables.int.test.ts:1211` recusa qualquer coluna `devolutiva` nas tabelas do… |
| 2026-12-05 17:43:37 | `test-engineer` | 2ª | REPROVADO | `revisao-spec` | `cenarios.md` §3, linha "Texto em duas abas": a trava descrita não segura a segunda gravação. |
| 2026-12-05 17:44:55 | `infra-guardian` | 2ª | REPROVADO | `revisao-spec` | da rodada 1 |
| 2026-12-05 17:47:39 | `frontend-reviewer` | 3ª | APROVADO | `revisao-spec` | O e2e de medida só cobre a Corrigir. Vale estender o `scrollWidth <= 360` ao Aprovar, ao Aluno (editor com redação longa) e ao Resultado, e checar alvo de… |
| 2026-12-05 17:49:10 | `infra-guardian` | 3ª | REPROVADO | `revisao-spec` | Tech Spec §3 (linha de `atividade_aplicada`, `semente_da_cega`) e §7c ("Migration e volta"). Este problema nasceu na correção da rodada 2. |
| 2026-12-05 17:50:37 | `test-engineer` | 3ª | REPROVADO | `revisao-spec` | Tech Spec §5.6 e §2; `cenarios.md` §3 (problema novo, nascido da correção do bloqueante 3). |
| 2026-12-05 17:53:10 | `infra-guardian` | 4ª | REPROVADO | `revisao-spec` | Tech Spec §3, linha `atividade_aplicada`, e §7c, "Migration e volta" |
| 2026-12-05 17:54:06 | `test-engineer` | 4ª | REPROVADO | `revisao-spec` | Tech Spec §3 (gatilho `correcao_discursiva_aprovada_imutavel`) × §7 Retenção × cenários §1 RF16 e §5 "Expurgo e eliminação". É um problema que a correção criou. |
| 2026-12-05 17:55:58 | `infra-guardian` | 5ª | APROVADO | `revisao-spec` | Arquivo do teste (cenários §5). As duas linhas da migration dizem só "integração, a migration". Vale nomear o arquivo, por exemplo… |
| 2026-12-05 17:56:56 | `test-engineer` | 5ª | APROVADO | `revisao-spec` | cenarios.md:126 (§4, guarda). A Tech Spec §7b(a) ganhou a exceção "não o nome da ação de auditoria", mas a tabela não tem um caso para ela. Falta um caso em… |
| 2026-12-05 19:43:40 | `tenancy-guardian` | 1ª | APROVADO | `1_task` | Leituras do arquivo do titular: a cláusula `t.escola_id = ${escolaId}` não tem mutação própria, porque o `aluno_id` / `corrigida_por` já basta para o… |
| 2026-12-05 19:44:16 | `conformidade-reviewer` | 1ª | APROVADO | `1_task` | packages/core/drizzle/0075_discursiva_e_redacao.sql:33-34 e |
| 2026-12-05 19:44:23 | `infra-guardian` | 1ª | APROVADO | `1_task` | Trava longa na migration. Em `packages/core/drizzle/0075_discursiva_e_redacao.sql:45-53`, o `UPDATE` da semente e os dois `VALIDATE` rodam na mesma transação… |
| 2026-12-05 19:44:40 | `privacy-guardian` | 1ª | APROVADO | `1_task` | Professor de outra escola: o caso de teste da linha 58 da tarefa cita "o professor de outra escola", mas não conferi o corpo do caso em… |
| 2026-12-05 19:44:47 | `revisor-geral` | 1ª | APROVADO | `1_task` | `tasks/prd-discursiva-e-redacao/1_task.md:93`: a seção "Fora do escopo" ainda diz "arquivo do titular (10.0)", o que contradiz a divergência registrada no… |
| 2026-12-05 19:46:21 | `test-engineer` | 1ª | APROVADO | `1_task` | `discursiva.int.test.ts:159-183`: o caso "o schema do Drizzle e a migration 0075 dizem o mesmo" compara checks, nomes, colunas e condição dos índices. Não… |
| 2026-12-05 20:08:33 | `revisor-geral` | 2ª | APROVADO | `1_task` | O check `(aprovada_em is null) = (validacao_id is null)` em `correcao_discursiva` foi adiado para a 8.0, pelo `TODO.md`. Ele é barato e fecha um caminho em que… |
| 2026-12-05 20:09:30 | `test-engineer` | 2ª | APROVADO | `1_task` | O check `(aprovada_em is null) = (validacao_id is null)` foi para o `TODO.md`, com a 8.0 como dona, e por isso esta tarefa não tem caso para ele. Quando a 8.0… |
| 2026-12-05 21:28:42 | `tenancy-guardian` | 1ª | APROVADO | `2_task` | Algumas cláusulas de escopo têm outra cláusula que faz o mesmo papel, então nenhum teste prova cada uma isoladamente: |
| 2026-12-05 21:29:14 | `privacy-guardian` | 1ª | APROVADO | `2_task` | Na tarefa 8.0, quando `apresentado.discursivas.corrigidasPor` passar a ser gravado, acrescentar os ids de professor em `validacao_do_lote` à linha "Registro da… |
| 2026-12-05 21:29:15 | `conformidade-reviewer` | 1ª | APROVADO | `2_task` | Garantir no banco o que o rótulo supõe. O sinal "escrito à mão" depende de `execucao_id` ser nulo, e hoje só a disciplina dos chamadores de `create` garante… |
| 2026-12-05 21:29:44 | `revisor-geral` | 1ª | APROVADO | `2_task` | `packages/shared/src/assistente/artefato.ts:57`: `escritoAMao` é opcional no contrato, mas a §4 diz que o artefato sempre o responde. Torná-lo obrigatório… |
| 2026-12-05 21:30:08 | `infra-guardian` | 1ª | REPROVADO | `2_task` | `apps/api/src/artefato/artefato.service.ts:238-245`, `packages/shared/src/atividade/discursiva.ts:19`, `apps/api/src/artefato/artefato.repository.ts:276`. |
| 2026-12-05 21:30:54 | `llm-integrator` | 1ª | APROVADO | `2_task` | A versão feita sem modelo ainda seria apresentada como obra da IA. |
| 2026-12-05 21:31:44 | `test-engineer` | 1ª | APROVADO | `2_task` | Clique duplo em `POST /v1/artefatos/a-mao` (`apps/api/src/artefato/artefato.controller.ts:64`). Não há chave de idempotência nem rota de apagar, então dois… |
| 2026-12-05 22:12:19 | `conformidade-reviewer` | 2ª | APROVADO | `2_task` | Hoje, a mesma chave reenviada pela mesma pessoa com outro título ou outro conteúdo responde o artefato antigo sem avisar. O teste mostra isso com "Outro título… |
| 2026-12-05 22:12:21 | `tenancy-guardian` | 2ª | APROVADO | `2_task` | `artefato.repository.ts:299`: se `#noAlcance()` sair de `porChaveDeEnvio`, nenhum teste quebra. Isso está declarado nas mutações da tarefa, e `read(id)` repõe… |
| 2026-12-05 22:12:21 | `privacy-guardian` | 2ª | APROVADO | `2_task` | `artefato.chave_envio` continua gravada depois que o expurgo de `autoria_de_artefato` anula `criado_por`. Não vaza nada, mas depois disso o mesmo professor que… |
| 2026-12-05 22:12:26 | `infra-guardian` | 2ª | APROVADO | `2_task` | A chave repetida devolve o artefato gravado mesmo que o corpo do segundo pedido seja diferente: outro título, outra turma ou outras discursivas. A semântica… |
| 2026-12-05 22:13:10 | `llm-integrator` | 2ª | APROVADO | `2_task` | Pendente da 1ª rodada: a versão feita sem modelo ainda seria apresentada como obra da IA. |
| 2026-12-05 22:13:11 | `revisor-geral` | 2ª | APROVADO | `2_task` | Import duplicado: `packages/shared/src/atividade/prova.ts:2-3` importa duas vezes do mesmo módulo (`../assistente/conteudo.js`). Basta juntar o… |
| 2026-12-05 22:14:05 | `test-engineer` | 2ª | APROVADO | `2_task` | Reenvio com turma ou disciplina diferente: falta um caso em que a mesma pessoa reenvia a chave mudando a turma ou a disciplina, não só o título. Ele… |
| 2026-12-05 22:35:17 | `tenancy-guardian` | 1ª | APROVADO | `3_task` | Em `apps/api/src/artefato/discursiva-a-mao.int.test.ts:386`, o bloco "o PDF (3.0)" poderia ter um caso de defesa em profundidade: a versão adaptada de um… |
| 2026-12-05 22:35:29 | `privacy-guardian` | 1ª | APROVADO | `3_task` | `pdf-do-artefato.ts:43`: hoje, quando `escritoAMao` não é informado, o PDF sai com o aviso de IA. É o lado seguro para a regra 70, item 4a, e o service passa o… |
| 2026-12-05 22:35:31 | `revisor-geral` | 1ª | APROVADO | `3_task` | `apps/api/src/artefato/pdf-do-artefato.ts:349`: uma atividade gerada pela IA que ganhou discursivas escritas à mão sai com o `AVISO_DE_IA_NO_PDF`, que diz que… |
| 2026-12-05 22:36:24 | `conformidade-reviewer` | 1ª | APROVADO | `3_task` | O PDF agora tira o aviso de IA com base em "`execucao_id` nulo quer dizer que nenhum modelo escreveu". Isso hoje se sustenta por disciplina, e não por… |
| 2026-12-05 22:36:43 | `infra-guardian` | 1ª | REPROVADO | `3_task` | `apps/api/src/artefato/pdf-do-artefato.ts:333`, com o custo vindo de `escreverDiscursivas` (249) e `Folha.tabela` (191). |
| 2026-12-05 22:37:16 | `test-engineer` | 1ª | APROVADO | `3_task` | O teste da fonte ampliada não prova a parte da rubrica. O nome dele é "a fonte ampliada da versão adaptada alcança as discursivas e a rubrica"… |
| 2026-12-06 00:27:04 | `tenancy-guardian` | 2ª | APROVADO | `3_task` | `apps/api/src/artefato/artefato.module.ts:148`: a vaga por usuário usa só a chave `usuarioId`, sem a escola. Um professor com vínculo em duas escolas divide… |
| 2026-12-06 00:27:19 | `conformidade-reviewer` | 2ª | APROVADO | `3_task` | nenhuma nova. O excesso de rótulo de IA no PDF da atividade gerada que ganhou discursiva escrita à mão já está registrado no `TODO.md` para a tarefa 11.0. |
| 2026-12-06 00:28:32 | `revisor-geral` | 2ª | APROVADO | `3_task` | Risco de derrubar o processo. Em `apps/api/src/artefato/pdf-do-artefato.ts`, a promessa `terminou` é criada antes dos `await ceder()` e só ganha tratador no… |
| 2026-12-06 00:29:28 | `infra-guardian` | 2ª | APROVADO | `3_task` | Contar a recusa por `escola_id` e `motivo`, como faz o `prova_papel.pdf.recusa`, e escrever em `docs/runbook.md` um parágrafo sobre "PDF do artefato recusado… |
| 2026-12-06 00:29:33 | `test-engineer` | 2ª | APROVADO | `3_task` | Não consegui rodar os testes aqui. O `packages/shared/dist` está velho: foi gerado às 19:01 e o código-fonte é das 22:07, então o schema de lá não conhece… |
| 2026-12-05 22:49:12 | `tenancy-guardian` | 1ª | APROVADO | `4_task` | O papel com discursiva só foi testado contra fora do alcance com `a.colega`, da mesma escola. Vale acrescentar ao mesmo caso a professora da escola B aplicando… |
| 2026-12-05 22:49:13 | `conformidade-reviewer` | 1ª | APROVADO | `4_task` | A auditoria `atividade.aplicada` (`apps/api/src/atividade/atividade-aplicada/atividade-aplicada.service.ts:131`) e a `atividade.segunda_chamada_aplicada` não… |
| 2026-12-05 22:49:28 | `privacy-guardian` | 1ª | APROVADO | `4_task` | `consultaDasRespostasDiscursivas` (`minha-atividade.repository.ts:509`) ficou pública só para o teste de `EXPLAIN`. A consulta é filtrada pelo contexto e não… |
| 2026-12-05 22:49:34 | `infra-guardian` | 1ª | APROVADO | `4_task` | apps/api/src/atividade/minha-atividade/minha-atividade.service.ts:300 — quando o aluno começa a prova pela primeira vez, a tentativa acabou de nascer e não… |
| 2026-12-05 22:50:00 | `revisor-geral` | 1ª | APROVADO | `4_task` | `apps/api/src/atividade/atividade-aplicada/atividade-aplicada.service.ts:127-130`: a auditoria `atividade.aplicada` não guarda `mostrarRubrica` nem… |
| 2026-12-05 22:50:26 | `test-engineer` | 1ª | APROVADO | `4_task` | A §2 do `cenarios.md` pede, para `prova`, também a turma sem vínculo, o vínculo encerrado e o vínculo pendente ou contestado. A tabela desta tarefa ficou com… |
| 2026-12-05 23:04:03 | `revisor-geral` | 2ª | APROVADO | `4_task` | A trava para métodos de repository públicos só por causa do `EXPLAIN` ficou para a retro. O `@internal` é só convenção: hoje nada impede uma chamada nova a… |
| 2026-12-05 23:04:20 | `test-engineer` | 2ª | APROVADO | `4_task` | A linha 122 não prova sozinha o escopo de `artefatoParaAplicar`. A disciplina é da escola (`packages/core/src/db/schema/disciplina.ts:20`), então, se o escopo… |
| 2026-12-06 03:57:25 | `privacy-guardian` | 1ª | APROVADO | `11_task` | O aviso para não pôr nome de aluno no enunciado, no tema ou no texto motivador continua sem entrar. A tarefa já registra isso em "Recomendações sem aplicar" e… |
| 2026-12-06 03:57:32 | `tenancy-guardian` | 1ª | APROVADO | `11_task` | `e2e/support/assistente.ts` (rota `escreverDiscursivas`): o mock responde 404 só para artefato que não existe. Cobrir também o `PUT` num artefato de outra… |
| 2026-12-06 03:57:50 | `infra-guardian` | 1ª | APROVADO | `11_task` | `apps/web/src/areas/professor/artefatos/EditorDeDiscursivas.tsx:549`: o salvar só se protege do clique duplo pelo `salvar.isPending`, que depende do estado da… |
| 2026-12-06 03:58:13 | `frontend-reviewer` | 1ª | APROVADO | `11_task` | `apps/web/src/areas/professor/artefatos/EditorDeDiscursivas.tsx`, linha do botão "Acrescentar nível": o `aria-label` "Acrescentar um nível ao critério N" não… |
| 2026-12-06 03:58:45 | `revisor-geral` | 1ª | REPROVADO | `11_task` | `apps/web/src/areas/professor/artefatos/EscreverAMao.tsx:195-197`. O diálogo "Escrever à mão" faz uma leitura própria (`useInfiniteQuery(meusVinculosQueryOption… |
| 2026-12-06 03:59:14 | `conformidade-reviewer` | 1ª | APROVADO | `11_task` | A vitrine mostra um conteúdo com cara de IA como "Escrita por você." Nas fotos `professora--professor-artefatos-01a249cc-...--computador.png`,… |
| 2026-12-06 03:59:59 | `test-engineer` | 1ª | REPROVADO | `11_task` | Recomeço (3) não testa nada. `e2e/professor-discursiva-editor.spec.ts:234-250` |
| 2026-12-06 04:55:38 | `revisor-geral` | 2ª | APROVADO | `11_task` | Comentário colado no fim de uma linha. Em `e2e/professor-discursiva-editor.spec.ts:210`, o comentário "// Aplicar com discursiva: …" está no fim da linha do… |
| 2026-12-06 04:55:43 | `tenancy-guardian` | 2ª | APROVADO | `11_task` | `e2e/support/professor/criados.ts:24`: o parâmetro `discursivas: readonly object[]` aceita qualquer objeto. Tipá-lo com o contrato da discursiva em… |
| 2026-12-06 04:55:47 | `privacy-guardian` | 2ª | APROVADO | `11_task` | Os seeds de e2e de atividade gerada gravam sem `execucao_agente`. Já está em `TODO.md`, e o registro em `ExecucaoAgente` é o que responde à pergunta de… |
| 2026-12-06 04:55:51 | `conformidade-reviewer` | 2ª | APROVADO | `11_task` | As fotos do editor aberto, do só leitura e do "Aplicar" com discursiva continuam faltando, e para isso a vitrine precisa de uma atividade com discursiva. Já… |
| 2026-12-06 04:55:52 | `infra-guardian` | 2ª | APROVADO | `11_task` | A da 1ª rodada continua aberta e já está em `TODO.md`: pôr versão no `PUT /v1/artefatos/:id/discursivas` e responder `CONFLITO` quando a versão não bater. Hoje… |
| 2026-12-06 04:56:12 | `frontend-reviewer` | 2ª | APROVADO | `11_task` | `EscreverAMao.tsx:246-250`: se a releitura dos vínculos falhar depois de já haver turmas, `isError` fica verdadeiro com dado na mão. A tela mostraria o… |
| 2026-12-06 04:56:17 | `test-engineer` | 2ª | APROVADO | `11_task` | Em `11_task.md`, a linha do diálogo "Escrever à mão" junta "a habilidade se escolhe depois" a outros itens, mas não cita o caso que confere a frase. A asserção… |
