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
