# Índice dos achados das revisões

Uma linha por rodada que exigiu alguma coisa. O texto inteiro está no arquivo do documento, nesta
pasta (`<documento>.md`), no bloco com o mesmo fim. Escrito pelo hook `tools/processo/revisoes.ts`.
Não edite à mão.

Leia este índice antes de codar, e abra só os blocos que interessam à tarefa de agora.

| Fim | Revisor | Rodada | Veredito | Documento | O que exigiu |
|---|---|---|---|---|---|
| 2026-12-04 13:12:57 | `frontend-reviewer` | 1ª | APROVADO | `revisao-spec` | Acrescentar em `cenarios.md` §4 os estados carregando, vazio ("Nenhuma correção aprovada ainda: aprove o lote de uma atividade para ver a evolução") e erro de… |
| 2026-12-04 13:13:20 | `tenancy-guardian` | 1ª | APROVADO | `revisao-spec` | Techspec §5, passo 5: a ficha trata só o vínculo de aluno `confirmado` (ficha inteira), o `encerrado` e o usuário desativado (`saiuDaTurma`), e a ausência de… |
| 2026-12-04 13:14:13 | `privacy-guardian` | 1ª | REPROVADO | `revisao-spec` | Tech Spec §4, linha de `/evolucao`, e §5 passo 6. O piso de 3 (decisão 4, RF4, D88 item 5) vale para |
| 2026-12-04 13:15:09 | `conformidade-reviewer` | 1ª | REPROVADO | `revisao-spec` | Tech Spec §5 passo 3 (`atividadesDevidas`), §4 ("Entrega" na ficha) e `cenarios.md` §1 RF1. O "Não enviou" é calculado como "sem tentativa enviada". Mas quando… |
| 2026-12-04 13:15:17 | `test-engineer` | 1ª | REPROVADO | `revisao-spec` | A corrida da `cenarios.md` §3 não tem ordem que chegue à cláusula, e não fica vermelha na troca. |
| 2026-12-04 13:18:27 | `privacy-guardian` | 2ª | APROVADO | `revisao-spec` | §4 e §5.6: definir de quais pontos vem o `alunosCorrigidos` da habilidade. O mais coerente é contar só os alunos dos pontos que entram na soma, para que a… |
| 2026-12-04 13:19:20 | `conformidade-reviewer` | 2ª | REPROVADO | `revisao-spec` | Tech Spec §5 passo 3, §7b e `cenarios.md` §1 RF1 (linha "tentativa começada e não enviada, sem correção"). |
| 2026-12-04 13:20:01 | `test-engineer` | 2ª | REPROVADO | `revisao-spec` | Tetos pela metade (§4 da Tech Spec e `cenarios.md` §1, linha "Tetos"). |
| 2026-12-04 13:22:16 | `conformidade-reviewer` | 3ª | APROVADO | `revisao-spec` | cenarios.md, precedentes: citar apps/api/src/atividade/atividade.int.test.ts:531 (encerrar com `correcao_de_objetiva` suspensa, por `suspensao_de_funcao`) como… |
| 2026-12-04 13:23:32 | `test-engineer` | 3ª | REPROVADO | `revisao-spec` | Tech Spec §5.6, ainda sem resposta: de quais pontos sai `alunosAbaixoDaMetade` da habilidade. A correção da rodada 2 diz que "a habilidade soma só os pontos… |
| 2026-12-04 13:26:15 | `test-engineer` | 4ª | REPROVADO | `revisao-spec` | O limite vencido é a cláusula nova da §5 passo 3, e o cenário dela não prova o que a cláusula diz (Tech Spec §5 passos 1 e 3, §4 "Entrega"; `cenarios.md` §1,… |
| 2026-12-04 13:28:35 | `conformidade-reviewer` | 4ª | REPROVADO | `revisao-spec` | Tech Spec §5 passo 3, `tasks/prd-atencao-na-turma/techspec.md:71-72`: a janela declarada "cerca de 1 min" é falsa, e isso gera um fato falso numa marcação de… |
| 2026-12-04 13:29:40 | `test-engineer` | 5ª | REPROVADO | `revisao-spec` | O `enviada_em` de uma tentativa vencida só é gravado quando a aplicação inteira é encerrada. Quem grava é `registrarVencidas`, chamado só em `encerrarProva` e… |
| 2026-12-04 13:31:44 | `conformidade-reviewer` | 5ª | APROVADO | `revisao-spec` | techspec.md §7b, "Suspensão": hoje diz que conta como entrega "na encerrada, quem começou a prova". Falta o outro caso da §5.3: na segunda chamada aberta, a… |
| 2026-12-04 13:32:41 | `test-engineer` | 6ª | REPROVADO | `revisao-spec` | `cenarios.md` §1, RF1, linha do "limite base vencido": a mutação "`enviadaEm` = `limite_base_em`" não morre. |
| 2026-12-04 13:35:23 | `test-engineer` | 7ª | REPROVADO | `revisao-spec` | `cenarios.md` RF1, linha 29 (pulso parado), e o "Idem" das linhas 28 e 29. A linha fica vermelha pelo motivo errado ou a mutação sobrevive. |
| 2026-12-04 13:37:44 | `test-engineer` | 8ª | REPROVADO | `revisao-spec` | `cenarios.md:30`, o par oposto do pulso: a mutação declarada não morre com esse cenário. |
| 2026-12-04 13:39:12 | `test-engineer` | 9ª | APROVADO | `revisao-spec` | `cenarios.md:30`: dizer o que se verifica nas duas pontas. Na lista, sem `nao_enviou`; na ficha, `enviou` com `enviadaEm` igual ao limite base. Hoje a linha… |
| 2026-12-04 13:53:24 | `test-engineer` | 10ª | REPROVADO | `revisao-spec` | `1_task.md:66-67`: a L38 pede o schema estrito de `/atencao` sem posição, média nem cor. Não há linha para isso; só existem as de `/evolucao` e da ficha.… |
| 2026-12-04 13:58:39 | `test-engineer` | 1ª | REPROVADO | `5_task` | `5_task.md:60-64` (5.0). Este bloqueante é novo e eu o deixei passar na rodada anterior. A §5.5 (`techspec.md:77-80`) decide a ficha pelo vínculo do aluno… |
| 2026-12-04 13:59:19 | `test-engineer` | 2ª | APROVADO | `5_task` | Na linha 67 de `tasks/prd-atencao-na-turma/5_task.md`, dizer também que, no contexto da dona, a mesma leitura acha o vínculo. O modelo citado já faz isso, mas… |
| 2026-12-04 15:29:00 | `tenancy-guardian` | 1ª | APROVADO | `1_task` | O comentário de `packages/core/src/atividade/atencao.ts:4` diz que o escopo (escola, ano, turma, disciplinas) é de quem chama essas funções. Na auditoria da… |
| 2026-12-04 15:29:02 | `infra-guardian` | 1ª | APROVADO | `1_task` | Os tetos de `/evolucao` e da ficha permitem resposta grande no pior caso. Em `/evolucao` são 60 habilidades × 200 pontos, ou seja, 12.000 objetos, numa tela… |
| 2026-12-04 15:29:17 | `revisor-geral` | 1ª | APROVADO | `1_task` | `packages/shared/src/atividade/atencao.ts:121-128`: a §4 diz que a linha `habilidade: null` de `/evolucao` sai sem `alunosAbaixoDaMetade`, mas o schema aceita… |
| 2026-12-04 15:29:18 | `conformidade-reviewer` | 1ª | APROVADO | `1_task` | `abaixoDaMetade` confia que quem a chama passa só fatos de lote aprovado; o comentário em `packages/core/src/atividade/atencao.ts:4-5` diz isso. Da 3.0 à 7.0,… |
| 2026-12-04 15:29:26 | `privacy-guardian` | 1ª | APROVADO | `1_task` | `packages/shared/src/atividade/atencao.ts:107-128`: o schema aceita um ponto ou uma habilidade com `alunosCorrigidos: 'menos_de_3'` junto com `acertos` e… |
| 2026-12-04 15:30:16 | `test-engineer` | 1ª | REPROVADO | `1_task` | Seis campos de data do contrato não têm bloco nem caso de recusa. O documento afirma, na autoconferência 1, que todo limite tem bloco e que as exceções estão… |
| 2026-12-04 15:48:15 | `test-engineer` | 2ª | APROVADO | `1_task` | Os seis blocos citam o teste por um prefixo curto ("na ficha, os ids são uuid"), que hoje é único no arquivo. Se outro caso da ficha começar com o mesmo texto,… |
| 2026-12-04 15:48:31 | `revisor-geral` | 2ª | APROVADO | `1_task` | O item 7 dos critérios em `tasks/prd-atencao-na-turma/1_task.md` foi reescrito nesta rodada para caber nos comentários que já estavam escritos. Antes ele dizia… |
| 2026-12-04 17:24:52 | `tenancy-guardian` | 1ª | APROVADO | `8_task` | O piso de 3 só existe na tela. A API continua mandando ao navegador a contagem exata e o nome de cada aluno, e o "Ver quem" depende disso (decisão 3 da… |
| 2026-12-04 17:24:56 | `infra-guardian` | 1ª | APROVADO | `8_task` | `e2e/professor-tutor.spec.ts:88-90`: o caso agora entra pela API (`prepararSemEntrar` e `abrirJaEntrando`) para caber nos 15 s do portão. O login pela tela… |
| 2026-12-04 17:25:14 | `conformidade-reviewer` | 1ª | APROVADO | `8_task` | Título singular com texto no plural no painel. Dentro do "Ver quem" com um aluno só, o título diz "Um aluno precisa de um adulto", mas o texto logo abaixo diz… |
| 2026-12-04 17:25:16 | `privacy-guardian` | 1ª | APROVADO | `8_task` | No painel "Ver quem", com um aluno só, o texto do que fazer fica no plural ("mostrou a cada um", "procure cada aluno") embaixo de "Um aluno precisa de um… |
| 2026-12-04 17:25:34 | `frontend-reviewer` | 1ª | APROVADO | `8_task` | `apps/web/src/areas/professor/turmas/sinais.ts:80` (usado em `TurmaHoje.tsx:370`): no painel com um aluno só, a foto `professora--professor-turmas-01a2426d-cb71… |
| 2026-12-04 17:25:48 | `revisor-geral` | 1ª | APROVADO | `8_task` | Em `apps/web/src/areas/professor/turmas/sinais.ts:80`, o `textoDaAtencaoHumana()` ficou sem parâmetro e devolve um texto fixo. Ficaria mais claro como… |
| 2026-12-04 17:25:53 | `test-engineer` | 1ª | APROVADO | `8_task` | Em `apps/web/src/areas/professor/turmas/TurmaHoje.test.tsx:265`, a asserção `toContain('3 alunos precisam de um adulto')` também passaria com "Menos de 3… |
| 2026-12-04 18:10:32 | `privacy-guardian` | 2ª | APROVADO | `8_task` | A divergência entre o título no singular e o texto no plural no painel, com um aluno só, já está registrada no `TODO.md` com dono. Não há nada a acrescentar. |
| 2026-12-04 18:10:42 | `infra-guardian` | 2ª | APROVADO | `8_task` | nenhuma nova. |
| 2026-12-04 18:10:44 | `conformidade-reviewer` | 2ª | APROVADO | `8_task` | O singular e o plural misturados no painel "Ver quem" com um aluno só ("Um aluno precisa de um adulto", seguido de "mostrou a cada um", em… |
| 2026-12-04 18:10:47 | `frontend-reviewer` | 2ª | APROVADO | `8_task` | No painel "Ver quem" com um aluno só, o título está no singular e o texto abaixo no plural ("mostrou a cada um", "procure cada aluno"). A foto… |
| 2026-12-04 18:11:09 | `test-engineer` | 2ª | APROVADO | `8_task` | O que a 1ª rodada recusou foi recusado com motivo verificável. Sobre o `alunos: 0`, o contrato tem `min(1)` em `packages/shared/src/tutor/sinal.ts`. Sobre o… |
| 2026-12-04 18:11:11 | `revisor-geral` | 2ª | APROVADO | `8_task` | Dúvida que vem de antes desta tarefa: a lista do "Ver quem" mostra uma linha por aviso, não por aluno (`TurmaHoje.tsx:364`). Já o título conta alunos únicos… |
| 2026-12-04 16:21:09 | `privacy-guardian` | 1ª | APROVADO | `2_task` | A guarda `tools/guardas/envio-da-tentativa-unico.ts` já declara que não pega uma cópia com outro nome. Quando 3.0 e 4.0 (atenção e ficha) passarem a usar a… |
| 2026-12-04 16:21:09 | `conformidade-reviewer` | 1ª | APROVADO | `2_task` | A unificação serve para a 3.0 e a 4.0 ("Precisa de atenção" e a ficha) dizerem "enviou" igual à tela do aluno. Na auditoria dessas tarefas, vale conferir que… |
| 2026-12-04 16:21:18 | `infra-guardian` | 1ª | APROVADO | `2_task` | `apps/api/src/atividade/minha-atividade/minha-atividade.service.ts:49` e `:75`: o parâmetro `venceu: boolean` tem o mesmo nome da função `venceu` que agora vem… |
| 2026-12-04 16:21:36 | `revisor-geral` | 1ª | APROVADO | `2_task` | `tools/guardas/envio-da-tentativa-unico.ts:66`: o comentário de `DO_CORE` é difícil de entender. Ele cita `guardas/tabela-so-no-repository`, uma guarda de… |
| 2026-12-04 16:22:10 | `test-engineer` | 1ª | APROVADO | `2_task` | Em `envio-da-tentativa.test.ts:34-36`, o `limiteBaseEm` extra no objeto não é lido pela função, porque `TentativaDoEnvio` não tem esse campo. O que distingue… |
| 2026-12-04 16:38:29 | `infra-guardian` | 2ª | APROVADO | `2_task` | A pré-filtragem na linha 140 do serviço ainda chama `venceu` com `limiteBaseEm`. Ela continua correta, porque a decisão final na linha 151 usa o limite… |
| 2026-12-04 16:38:37 | `conformidade-reviewer` | 2ª | APROVADO | `2_task` | Nas tarefas 3.0 e 4.0, `envio = 'limite'` e `'encerramento'` devem chegar ao professor como fato da entrega. Não podem virar sinal de comportamento nem ser… |
| 2026-12-04 16:38:41 | `privacy-guardian` | 2ª | APROVADO | `2_task` | As da 1ª rodada já estão encaminhadas na seção "Recomendações sem aplicar" da `2_task.md`. A principal é conferir na 3.0 e na 4.0 que nenhuma das duas volta a… |
| 2026-12-04 16:39:01 | `test-engineer` | 2ª | APROVADO | `2_task` | O bloco que cita `atividade.int.test.ts › a lista do aluno acompanha a situação` usa um prefixo do nome. Hoje ele é único no arquivo. Se outro caso começar com… |
| 2026-12-04 17:59:38 | `tenancy-guardian` | 1ª | APROVADO | `3_task` | `atencao.repository.ts:113`: `tentativas([])` chama `inArray` com lista vazia quando a turma não tem aplicação. Funciona e o escopo segue, mas devolver `[]`… |
| 2026-12-04 17:59:55 | `conformidade-reviewer` | 1ª | APROVADO | `3_task` | O teste de leitura do código em `apps/api/src/atividade/atencao/atencao.int.test.ts:398` confere só `atencao.repository.ts` e `atencao.service.ts`. O service… |
| 2026-12-04 17:59:59 | `privacy-guardian` | 1ª | APROVADO | `3_task` | Antes de a spec fechar, o mapa de `docs/lgpd.md` precisa da nota "calculado na leitura, não gravado" para "Precisa de atenção" e da linha de "Saiu da turma",… |
| 2026-12-04 18:00:09 | `infra-guardian` | 1ª | APROVADO | `3_task` | A medida 45 alunos × 40 atividades com `EXPLAIN` (subtarefa 4.3, techspec §7c e §12) ainda está marcada como "NÃO VERIFICADO". Ela tem de rodar antes da… |
| 2026-12-04 18:00:49 | `revisor-geral` | 1ª | APROVADO | `3_task` | `apps/api/src/atividade/atencao/atencao.service.ts:63`: quando falta a descrição, `descricoes.get(codigo) ?? codigo` repete o código no lugar dela sem avisar.… |
| 2026-12-04 18:01:32 | `test-engineer` | 1ª | APROVADO | `3_task` | `atencao.int.test.ts:335` (vínculo sem `decidido_em`): o primeiro bloco de mutação fica vermelho porque a rota cai com 500, não porque a lista sai errada. Uma… |
| 2026-12-04 18:48:59 | `privacy-guardian` | 2ª | APROVADO | `3_task` | Quando `docs/lgpd.md` for atualizado na tarefa 12.0 (12.3), cite o teste `a leitura não grava nada` como a prova de "calculado na leitura, não gravado". |
| 2026-12-04 18:49:02 | `infra-guardian` | 2ª | APROVADO | `3_task` | A medida com `EXPLAIN` para 45 alunos × 40 atividades, em `acertos` e `tentativas`, continua prevista para a tarefa 4.0 (4.3). Ela precisa acontecer antes da… |
| 2026-12-04 18:49:10 | `conformidade-reviewer` | 2ª | APROVADO | `3_task` | O teste estático de `atencao.int.test.ts:398-401` procura nomes de tabela com uma expressão regular. Se um dia o service passar a importar outro repository, a… |
| 2026-12-04 18:49:13 | `revisor-geral` | 2ª | APROVADO | `3_task` | `apps/api/src/atividade/atencao/atencao.int.test.ts`: em `a leitura não grava nada`, guardar `antes` só depois de a turma estar montada já está certo. Contar… |
| 2026-12-04 18:49:35 | `test-engineer` | 2ª | APROVADO | `3_task` | Não consegui rodar `npx vitest run src/atividade/atencao/atencao.int.test.ts` aqui. O `@educa/shared` não está compilado (`packages/shared/dist` não existe) e… |
