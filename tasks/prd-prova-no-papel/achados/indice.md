# Índice dos achados das revisões

Uma linha por rodada que exigiu alguma coisa. O texto inteiro está no arquivo do documento, nesta
pasta (`<documento>.md`), no bloco com o mesmo fim. Escrito pelo hook `tools/processo/revisoes.ts`.
Não edite à mão.

Leia este índice antes de codar, e abra só os blocos que interessam à tarefa de agora.

| Fim | Revisor | Rodada | Veredito | Documento | O que exigiu |
|---|---|---|---|---|---|
| 2026-11-29 02:12:10 | `frontend-reviewer` | 1ª | AJUSTES NECESSÁRIOS | `revisao-spec` | RF14 sem fonte de dado (§4 e §9). |
| 2026-11-29 02:12:42 | `tenancy-guardian` | 1ª | REPROVADO | `revisao-spec` | O `alunoId` na URL não tem autorização por objeto. Onde: Tech Spec §4 (rotas `GET /papel/cadernos.pdf?alunoId=`, `POST /papel/folhas/:alunoId/reimpressao`,… |
| 2026-11-29 02:13:50 | `conformidade-reviewer` | 1ª | REPROVADO | `revisao-spec` | Tech Spec §3 (`resposta_atividade + origem text?, registrada_por uuid?`) e `cenarios.md` §1. |
| 2026-11-29 02:13:54 | `privacy-guardian` | 1ª | REPROVADO | `revisao-spec` | Techspec §4 e §6, e cenarios.md §2: o `alunoId` da rota não é conferido contra a turma da aplicação. |
| 2026-11-29 02:14:51 | `test-engineer` | 1ª | REPROVADO | `revisao-spec` | Escola sem ano letivo em curso (Tech Spec §4, §6; cenarios §2). Nenhuma das seis rotas novas tem esse cenário: GET `folhas`, GET `cadernos.pdf`, POST… |
| 2026-11-29 02:15:30 | `infra-guardian` | 1ª | REPROVADO | `revisao-spec` | Tech Spec §7c, "Limite por escola", com §5 passo 2 e §11 (regra 00, item 4). |
| 2026-11-29 02:17:17 | `revisor-geral` | 1ª | REPROVADO | `revisao-spec` | §3, §4 e §7b: o aluno vê a leitura da folha antes da aprovação. |
| 2026-11-29 02:22:56 | `frontend-reviewer` | 2ª | APROVADO | `revisao-spec` | `cenarios.md` §5, "Duas leituras (`409`)": diz "as duas lado a lado", e o §6 só prevê coluna única para a conferência. A 360 px isso gera rolagem horizontal.… |
| 2026-11-29 02:23:15 | `tenancy-guardian` | 2ª | APROVADO | `revisao-spec` | `tasks/prd-prova-no-papel/techspec.md:103`: o texto diz "Toda rota com `:alunoId`", mas o PDF recebe o aluno por `?alunoId=`, na query string. Escrever… |
| 2026-11-29 02:23:31 | `conformidade-reviewer` | 2ª | APROVADO | `revisao-spec` | techspec.md §3 (linhas 40–44): gatilho em resposta_atividade que exija origem não nula quando a tentativa tem envio = 'papel', com caso "banco" em cenarios.md.… |
| 2026-11-29 02:24:18 | `privacy-guardian` | 2ª | REPROVADO | `revisao-spec` | `techspec.md:103-104` (§6), `techspec.md:79-81` (§5.1 e 5.2) e `cenarios.md:45` e `:67`: na segunda chamada, o aluno é conferido contra a turma, quando devia… |
| 2026-11-29 02:25:04 | `infra-guardian` | 2ª | REPROVADO | `revisao-spec` | `tasks/prd-prova-no-papel/techspec.md` §7c "Limite", com §5 passo 3 e `cenarios.md` §4 última linha. |
| 2026-11-29 02:25:09 | `revisor-geral` | 2ª | REPROVADO | `revisao-spec` | `techspec.md:120-122` (§7b) e `cenarios.md:43`: o campo `situacao` da lista continua contando que a folha foi lida. |
| 2026-11-29 02:26:26 | `test-engineer` | 2ª | REPROVADO | `revisao-spec` | da rodada 1, um a um |
| 2026-11-29 02:29:37 | `privacy-guardian` | 3ª | APROVADO | `revisao-spec` | cenarios §1: um caso para o aluno que saiu da turma antes do dia da prova, com folha criada no aplicar. Pela §6 ele continua lido e lançado; deixar dito se é o… |
| 2026-11-29 02:31:11 | `revisor-geral` | 3ª | REPROVADO | `revisao-spec` | `techspec.md` §7b (linha 122) e `cenarios.md` §1, RF17 (linha 48): a correção da rodada 2 calou o `GET prova` "também depois" da aprovação, e com isso o aluno… |
| 2026-11-29 02:31:55 | `infra-guardian` | 3ª | REPROVADO | `revisao-spec` | `tasks/prd-prova-no-papel/techspec.md:132` e `tasks/prd-prova-no-papel/cenarios.md:125`. A spec promete "três por escola", mas o mecanismo é um `SET NX PX` na… |
| 2026-11-29 02:31:59 | `test-engineer` | 3ª | REPROVADO | `revisao-spec` | O teto da escola não tem teste possível, por causa do teto por instância (`techspec.md:132`, `cenarios.md:125-126`). A correção da rodada 2 abriu esta lacuna. |
| 2026-11-29 02:34:45 | `infra-guardian` | 4ª | REPROVADO | `revisao-spec` | techspec.md:133 e cenarios.md:137-140. O PDF agora passa por três limites: a vaga do usuário, a vaga da escola e o teto da instância. A spec não diz em que… |
| 2026-11-29 02:35:39 | `revisor-geral` | 4ª | REPROVADO | `revisao-spec` | techspec.md:124-125 (§7b) e cenarios.md:51. O texto diz que o `prova` aprovado traz "as respostas" como a online. O contrato dessas respostas não aceita… |
| 2026-11-29 02:36:03 | `test-engineer` | 4ª | REPROVADO | `revisao-spec` | A correção da rodada 3 abriu uma lacuna: a vaga ocupada não é devolvida quando um limite seguinte recusa (`techspec.md:133`; `cenarios.md:137-140`). Concordo… |
| 2026-11-29 02:37:50 | `infra-guardian` | 5ª | REPROVADO | `revisao-spec` | O bloqueante da rodada 4 foi resolvido no texto da spec, mas metade da regra ficou sem teste. O `techspec.md` §7c, linha "Limite"… |
| 2026-11-29 02:38:01 | `test-engineer` | 5ª | REPROVADO | `revisao-spec` | A vaga da instância nunca é provada devolvida. Esse é o vazamento mais grave da §7c. O semáforo da instância fica na memória do processo e não vence, ao… |
| 2026-11-29 02:38:56 | `revisor-geral` | 5ª | REPROVADO | `revisao-spec` | A correção deixou uma lacuna nova: o aluno não recebe nada que diga que a prova é no papel, nem o dia dela. |
| 2026-11-29 02:40:34 | `infra-guardian` | 6ª | APROVADO | `revisao-spec` | `cenarios.md:144`: falta provar que a vaga da escola sai no `finally` quando o gerador lança erro. Cada semáforo devolve a própria vaga separadamente… |
| 2026-11-29 02:41:00 | `test-engineer` | 6ª | REPROVADO | `revisao-spec` | `cenarios.md:144`: a coluna de mutação diz que a linha derruba "não soltar no `finally` a vaga do Redis". Para `rl:pdf:u` isso vale. Para `rl:pdf:e`, não: |
| 2026-11-29 02:41:43 | `revisor-geral` | 6ª | REPROVADO | `revisao-spec` | O aluno nunca vê o resultado da prova no papel. A falha está em `techspec.md` §7b (linha 120) e §9 (linhas 155 e 156), e em `cenarios.md` §1, linha 55. |
| 2026-11-29 02:43:49 | `revisor-geral` | 7ª | APROVADO | `revisao-spec` | Rota de foco depois da aprovação. Se o aluno do papel digitar a rota de foco (`/prova`), `provaEmFocoQueryOptions` recebe `comecou: true` e monta… |
| 2026-11-29 02:44:10 | `test-engineer` | 7ª | APROVADO | `revisao-spec` | `cenarios.md:77`: incluir no caso do banco "tentativa com `envio = 'papel'` sem `enviada_em` (ou sem `iniciada_em`): recusada". Se o check trocado for escrito… |
| 2026-11-29 06:07:49 | `conformidade-reviewer` | 1ª | APROVADO | `1_task` | `packages/core/src/db/schema/mvp/mvp-tables.int.test.ts:1222`: hoje o teste confere a definição do check de `origem` com `toContain`. Hoje isso já trava um… |
| 2026-11-29 06:07:53 | `tenancy-guardian` | 1ª | APROVADO | `1_task` | `packages/core/drizzle/0070_prova_no_papel.sql:90`: a consulta do gatilho `exigir_envio_papel_na_prova_no_papel` lê a aplicação só pelo `id`: |
| 2026-11-29 06:08:26 | `privacy-guardian` | 1ª | APROVADO | `1_task` | O professor não acha no próprio arquivo as respostas que ele lançou. `resposta_atividade.registrada_por` não entra no arquivo de quem registrou. O item 2 do… |
| 2026-11-29 06:08:31 | `infra-guardian` | 1ª | REPROVADO | `1_task` | `packages/core/drizzle/0070_prova_no_papel.sql:4` |
| 2026-11-29 06:08:38 | `revisor-geral` | 1ª | APROVADO | `1_task` | "Arquivos previstos" diz uma coisa e o diff faz outra. |
| 2026-11-29 06:11:06 | `test-engineer` | 1ª | REPROVADO | `1_task` | `packages/core/drizzle/0070_prova_no_papel.sql:112`: o gatilho `resposta_atividade_registrada_por_da_equipe` dispara em `AFTER INSERT OR UPDATE OF "escola_id",… |
| 2026-11-29 06:39:11 | `privacy-guardian` | 2ª | APROVADO | `1_task` | Seguem valendo as da rodada 1 que estão no `TODO.md`. A do gerador base32 de Crockford nos testes também vale para a fábrica `codigo()` nova em… |
| 2026-11-29 06:39:12 | `infra-guardian` | 2ª | APROVADO | `1_task` | nenhuma nova. As da 1ª rodada estão registradas no `TODO.md`, na seção "Da prova no papel (F6b), tarefa 1.0, fora dela", com dono. |
| 2026-11-29 06:39:43 | `conformidade-reviewer` | 2ª | APROVADO | `1_task` | as da 1ª rodada estão no TODO.md com dono; nenhuma nova |
| 2026-11-29 06:39:43 | `revisor-geral` | 2ª | APROVADO | `1_task` | O `encerrar-provas.int.test.ts` não foi mexido nesta rodada. Na rodada anterior, `infra-guardian` e `test-engineer` reprovaram, e o diff mostra o que mudou… |
| 2026-11-29 06:39:48 | `test-engineer` | 2ª | APROVADO | `1_task` | `apps/api/test/arquivo-do-titular.int.test.ts:1418-1422`: a matrícula repetida é só montagem, porque o arquivo não lê `credencial_matricula` para escolher as… |
| 2026-11-29 07:38:23 | `privacy-guardian` | 1ª | APROVADO | `2_task` | A auditoria de `atividade.aplicada` (`atividade-aplicada.service.ts:105-108`) poderia registrar também `modo`, `versoes` e quantas folhas foram geradas. Assim… |
| 2026-11-29 07:38:32 | `infra-guardian` | 1ª | APROVADO | `2_task` | `apps/api/src/atividade/atividade-aplicada/atividade-aplicada.service.ts:111`: se dois códigos de folha colidirem, o 23505 de `folha_resposta_codigo_unico` sai… |
| 2026-11-29 07:38:33 | `conformidade-reviewer` | 1ª | APROVADO | `2_task` | O registro `atividade.aplicada` (`atividade-aplicada.service.ts:107`) não guarda `modo` nem `versoes`. Hoje isso só está na linha da aplicação. Incluir os dois… |
| 2026-11-29 07:38:33 | `tenancy-guardian` | 1ª | APROVADO | `2_task` | `aplicar-no-papel.int.test.ts:83-89`: o helper `ativosDaTurma` não filtra `ano_letivo_id`. Com isso, a conferência "folhas = alunos ativos" do caso de 3… |
| 2026-11-29 07:39:38 | `revisor-geral` | 1ª | APROVADO | `2_task` | Fisher–Yates escrito duas vezes. `apps/api/src/atividade/prova-no-papel/distribuicao.ts:9-16` (`embaralharLista`) copia o `permutar` privado de… |
| 2026-11-29 07:40:46 | `test-engineer` | 1ª | REPROVADO | `2_task` | Cláusulas novas dos esquemas sem teste nem bloco. O item 1 da Autoconferência diz que cada `min`, `max` e campo de esquema novo tem bloco. Não é verdade para… |
| 2026-11-29 08:35:33 | `tenancy-guardian` | 2ª | APROVADO | `2_task` | Em `packages/core/src/auditoria/acoes.ts:792`, `versoes: z.number().nullable()` aceita valor fracionário e fora da faixa. O comentário da ação diz "de 1 a 4",… |
| 2026-11-29 08:35:41 | `privacy-guardian` | 2ª | APROVADO | `2_task` | `packages/core/src/auditoria/acoes.ts:792`: `versoes: z.number().nullable()` aceita qualquer número. Trocar por `z.number().int().min(1).max(4).nullable()`,… |
| 2026-11-29 08:35:54 | `infra-guardian` | 2ª | APROVADO | `2_task` | `packages/core/src/auditoria/acoes.ts:792`: `versoes: z.number().nullable()` aceita 0, 7 ou 2,5 na auditoria. Use `z.number().int().min(VERSOES_MINIMAS_DA_PROVA… |
| 2026-11-29 08:35:58 | `conformidade-reviewer` | 2ª | APROVADO | `2_task` | `packages/core/src/auditoria/acoes.ts:792`: `versoes: z.number().nullable()` aceita fracionário, zero e valores acima de 4, mas o comentário da linha 780 diz… |
| 2026-11-29 08:36:32 | `revisor-geral` | 2ª | APROVADO | `2_task` | `packages/core/src/auditoria/acoes.ts:792`: `versoes: z.number().nullable()` aceita zero, fração e valor acima de 4, e o comentário da ação diz "de 1 a 4". A… |
| 2026-11-29 08:36:54 | `test-engineer` | 2ª | APROVADO | `2_task` | `packages/core/src/auditoria/acoes.ts:792`: o comentário diz que `versoes` vai "de 1 a 4 no papel", mas o esquema aceita qualquer número, com… |
| 2026-11-29 09:46:28 | `frontend-reviewer` | 1ª | APROVADO | `11_task` | Nas fotos, "Abre em" e "Fecha em" aparecem como `mm/dd/yyyy`. É a localidade do Chromium de teste, e o campo `datetime-local` segue a do aparelho. Só vale… |
| 2026-11-29 09:46:35 | `infra-guardian` | 1ª | APROVADO | `11_task` | O POST do papel passa pela mesma trava `decidindo` (`apps/web/src/areas/professor/atividades/AplicacaoDoArtefato.tsx:284-287`) e pelo mesmo `useMutation` que o… |
| 2026-11-29 09:46:39 | `privacy-guardian` | 1ª | APROVADO | `11_task` | No papel, o tempo adicional que o professor marcou é descartado sem aviso, porque "o tempo é o da sala". Não é falha de privacidade: o dado sensível deixa de… |
| 2026-11-29 09:46:56 | `conformidade-reviewer` | 1ª | APROVADO | `11_task` | No papel, a descrição de "É avaliativa" ainda diz "(ou até o fim do tempo de quem recebeu mais)" (`apps/web/src/areas/professor/atividades/aprovar.ts:141`;… |
| 2026-11-29 09:47:11 | `revisor-geral` | 1ª | APROVADO | `11_task` | Textos novos fora do `cenarios.md` §5. Três textos novos só estão no código e no `docs/interface.md`: |
| 2026-11-29 09:47:38 | `test-engineer` | 1ª | APROVADO | `11_task` | Linha 4 da tabela de testes (`tasks/prd-prova-no-papel/11_task.md:49`): ela diz "o `400` da 2.0 no campo", mas o que se prova é a conferência da própria tela.… |
| 2026-11-29 10:01:46 | `revisor-geral` | 2ª | APROVADO | `11_task` | nenhuma nova. As da 1ª rodada estão registradas na seção "Recomendações sem aplicar", cada uma com destino e motivo. |
| 2026-11-29 10:01:50 | `test-engineer` | 2ª | APROVADO | `11_task` | Em `AplicacaoDoArtefato.test.tsx:801`, o caso marca "Embaralhar questões", mas o `toMatchObject` não confere o `embaralhar`. Pôr `embaralhar: { questoes: true,… |
| 2026-11-29 08:58:40 | `tenancy-guardian` | 1ª | APROVADO | `8_task` | Incluir no bloco `o escopo (regra 10)` um caso com a prova no papel: uma prova `papel_foto` da escola B, dentro da janela, lida no contexto da A com a turma da… |
| 2026-11-29 08:58:40 | `conformidade-reviewer` | 1ª | APROVADO | `8_task` | Se uma prova no papel tiver `fecha_em` nulo, o retorno antecipado em `tutor.repository.ts:295` pausa o Tutor enquanto ela estiver aberta. É o lado seguro e não… |
| 2026-11-29 08:58:41 | `privacy-guardian` | 1ª | APROVADO | `8_task` | Para o papel, a consulta ainda traz `iniciadaEm` e `limiteBaseEm` (`tutor.repository.ts:250-251`), que a ramificação do papel descarta. Não vaza nada, porque… |
| 2026-11-29 08:58:43 | `revisor-geral` | 1ª | APROVADO | `8_task` | `apps/api/src/tutor/tutor.repository.ts:296-297`: o comentário de duas linhas repete o que a linha 280 da docstring de `avaliativaAberta` já diz. Basta deixar… |
| 2026-11-29 08:58:52 | `infra-guardian` | 1ª | APROVADO | `8_task` | O título do caso em `apps/api/src/tutor/tutor-trava-da-prova.int.test.ts` é "a primeira por id" e depende de a ordenação de texto do JS bater com a ordem de… |
| 2026-11-29 08:59:28 | `test-engineer` | 1ª | APROVADO | `8_task` | No arquivo `tasks/prd-prova-no-papel/8_task.md`, o quarto bloco de mutação (linhas 105 a 111) não tem a linha `falha:`. Ela é opcional, mas com `falha:… |
| 2026-11-29 09:16:42 | `revisor-geral` | 2ª | APROVADO | `8_task` | `apps/api/src/tutor/tutor-trava-da-prova.int.test.ts:413-417`: o caso novo, com uma prova no papel e uma online, depende de o papel ter id menor que a online.… |
| 2026-11-29 09:16:59 | `test-engineer` | 2ª | APROVADO | `8_task` | O caso misto prova o `continue`, mas só o caso das duas provas no papel está num bloco de mutação. Um bloco a mais em "Mutações", com a mesma troca e `teste:`… |
| 2026-11-29 12:50:24 | `tenancy-guardian` | 1ª | APROVADO | `3_task` | Em `folhas.repository.ts:80`, a `lista(aplicacaoId, turmaId)` recebe a turma como argumento, separada da aplicação. Hoje o service passa a turma da aplicação… |
| 2026-11-29 12:50:29 | `conformidade-reviewer` | 1ª | APROVADO | `3_task` | Os docblocks de `apps/api/src/atividade/prova-no-papel/prova-no-papel.service.ts` poderiam dizer em uma linha que a situação `manual` vem da… |
| 2026-11-29 12:50:40 | `privacy-guardian` | 1ª | APROVADO | `3_task` | `prova-no-papel-isolamento.int.test.ts:117` testa coordenação, aluno e professora de outra escola, mas não o papel `rede`. A matriz e o `matriz.test.ts` já… |
| 2026-11-29 12:51:09 | `infra-guardian` | 1ª | APROVADO | `3_task` | `packages/core/drizzle/0071_modo_da_prova_no_papel_imutavel.sql`: `DROP TRIGGER` pede `ACCESS EXCLUSIVE` em `tentativa_atividade`, que cresce com o número de… |
| 2026-11-29 12:52:27 | `revisor-geral` | 1ª | REPROVADO | `3_task` | `apps/api/src/atividade/prova-no-papel/prova-no-papel.service.ts:45`. A techspec §4, linha 75, diz: "Um só `404 FOLHA_NAO_E_DESTA_PROVA`, para código e… |
| 2026-11-29 12:53:53 | `test-engineer` | 1ª | APROVADO | `3_task` | `tasks/prd-prova-no-papel/3_task.md:118`: a linha "--faltando: 13 linhas (92 blocos, 6 motivos)" está velha, porque a ferramenta hoje não acusa nenhuma linha.… |
| 2026-11-29 13:46:49 | `revisor-geral` | 2ª | APROVADO | `3_task` | `tasks/prd-prova-no-papel/3_task.md:101`: o item 8 diz que o `grep` "acha os dois em `techspec.md` §4 e `cenarios.md` §2". O `cenarios.md` não tem… |
| 2026-11-29 13:46:54 | `infra-guardian` | 2ª | APROVADO | `3_task` | `apps/api/src/atividade/prova-no-papel/folhas.int.test.ts`, caso `a lista acima do teto`: quando a lista passa do teto, a resposta é `500 ERRO_INTERNO`. Em uma… |
| 2026-11-29 13:46:54 | `conformidade-reviewer` | 2ª | APROVADO | `3_task` | nenhuma nova. Na 5.0 e na 6.0, confirmar que a leitura da folha por foto (D83 e D89, sem IA) chega a `Nota` só pela aprovação do lote com o registro da… |
| 2026-11-29 13:46:56 | `tenancy-guardian` | 2ª | APROVADO | `3_task` | `apps/api/src/atividade/prova-no-papel/folhas.repository.ts:39`: o comentário da classe ainda diz "o mesmo `404` do inexistente" para o aluno fora das duas… |
| 2026-11-29 13:47:05 | `privacy-guardian` | 2ª | APROVADO | `3_task` | duas, no fim |
| 2026-11-29 13:48:51 | `test-engineer` | 2ª | APROVADO | `3_task` | A linha "quem não é aluno confirmado da turma de agora" da tabela de testes do `3_task.md` ainda diz só `404` na reimpressão, mas o teste fixa… |
| 2026-11-29 11:28:09 | `tenancy-guardian` | 1ª | APROVADO | `14_task` | Na 15.0 e na 16.0, o código lido do QR é texto vindo do cliente. A procura dele tem de valer só dentro da lista que `GET /papel/folhas` devolveu, com escopo de… |
| 2026-11-29 11:28:44 | `conformidade-reviewer` | 1ª | APROVADO | `14_task` | `apps/web/src/areas/professor/prova-no-papel/leitor/__fixtures__/folha-gerada.json:2`: o campo `comoFoiFeita` ainda diz `gerarFotoDeTeste`, mas a função foi… |
| 2026-11-29 11:29:02 | `privacy-guardian` | 1ª | APROVADO | `14_task` | `apps/web/src/areas/professor/prova-no-papel/leitor/sem-exif-nas-fotos.test.ts:21-35`: a guarda acusa só o APP1 `Exif\0\0`. O XMP (APP1… |
| 2026-11-29 11:29:30 | `infra-guardian` | 1ª | APROVADO | `14_task` | `apps/web/src/areas/professor/prova-no-papel/leitor/processar-pedido.ts:115`: o `readFolha` roda fora do `try`. Se ele lançar (por exemplo, o `RangeError` de… |
| 2026-11-29 11:30:46 | `revisor-geral` | 1ª | REPROVADO | `14_task` | A foto é aberta no tamanho original, não a 1280 px. O problema está em `apps/web/src/areas/professor/prova-no-papel/leitor/leitor-folha.worker.ts:26`, e o… |
| 2026-11-29 11:33:02 | `test-engineer` | 1ª | REPROVADO | `14_task` | A regra da anisotropia não tem teste que chegue a ela. |
| 2026-11-29 12:00:41 | `tenancy-guardian` | 2ª | APROVADO | `14_task` | `tasks/prd-prova-no-papel/15_task.md:27-28`: o texto copiado da recomendação diz que o repository busca a folha por "`escolaId` do contexto mais o código", e… |
| 2026-11-29 12:00:50 | `revisor-geral` | 2ª | APROVADO | `14_task` | `apps/web/src/areas/professor/prova-no-papel/leitor/leitor-folha.worker.ts:28`: só `resizeWidth`, sem olhar o tamanho de origem, também amplia a foto com menos… |
| 2026-11-29 12:01:05 | `infra-guardian` | 2ª | APROVADO | `14_task` | `leitor-folha.worker.ts`, na abertura da foto: o `resizeWidth` fixo também amplia a foto com menos de 1280 px de largura, e a foto gravada em pé abre com mais… |
| 2026-11-29 12:01:07 | `privacy-guardian` | 2ª | APROVADO | `14_task` | da 1ª rodada: |
| 2026-11-29 12:01:08 | `conformidade-reviewer` | 2ª | APROVADO | `14_task` | Entrada que falta no `TODO.md`: o `tasks/prd-prova-no-papel/14_task.md`, na tabela "Recomendações sem aplicar" (linha do conformidade-reviewer), aponta o… |
| 2026-11-29 12:01:34 | `test-engineer` | 2ª | APROVADO | `14_task` | O comentário de `tinta.ts:303` contradiz o teste. Ele diz que "de 0,35 a 0,88 do papel" a bolinha cheia vai à conferência. Já o `leitor.test.ts` trata 0,35… |
