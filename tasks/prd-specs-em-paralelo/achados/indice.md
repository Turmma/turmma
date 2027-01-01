# Índice dos achados das revisões

Uma linha por rodada que exigiu alguma coisa. O texto inteiro está no arquivo do documento, nesta
pasta (`<documento>.md`), no bloco com o mesmo fim. Escrito pelo hook `tools/processo/revisoes.ts`.
Não edite à mão.

Leia este índice antes de codar, e abra só os blocos que interessam à tarefa de agora.

| Fim | Revisor | Rodada | Veredito | Documento | O que exigiu |
|---|---|---|---|---|---|
| 2027-01-01 02:47:36 | `tenancy-guardian` | 1ª | REPROVADO | `revisao-spec` | §5.2 (`migrations.ts juntar`) e §6; `cenarios.md` B, RF9, "depois do `juntar`, `db:gerar` responde que não há mudança". |
| 2027-01-01 02:47:49 | `privacy-guardian` | 1ª | REPROVADO | `revisao-spec` | Techspec §5.3 (e `cenarios.md` B, RF11): duas versões do mesmo dado entram caladas no mapa da LGPD quando as inserções não caem no mesmo ponto. |
| 2027-01-01 02:49:01 | `infra-guardian` | 1ª | REPROVADO | `revisao-spec` | §1, §3 e §5.1: quadro copiado vira linha ocupada sem saída. |
| 2027-01-01 02:49:01 | `test-engineer` | 1ª | REPROVADO | `revisao-spec` | B1. A correção da atual não tem prioridade na regra, e o cenário dela não chega à cláusula (§5.1, itens 2, 4 e 5; parte B, RF6, "correção da validação"). |
| 2027-01-01 02:49:52 | `revisor-geral` | 1ª | REPROVADO | `revisao-spec` | "Ocupada" vale para "qualquer quadro" de `git worktree list`. O Maestri copia o `.processo/linhas.json` para o andar que nasce da spec. O comentário de… |
| 2027-01-01 02:57:15 | `privacy-guardian` | 2ª | APROVADO | `revisao-spec` | da 1ª rodada: as sete estão escritas. |
| 2027-01-01 02:57:53 | `tenancy-guardian` | 2ª | REPROVADO | `revisao-spec` | `tasks/prd-specs-em-paralelo/techspec.md:93-95`, `cenarios.md:27` e, na parte B, a linha do RF9 "`juntar` recusa": a recusa por objeto refeito não tem como ser… |
| 2027-01-01 02:59:09 | `test-engineer` | 2ª | REPROVADO | `revisao-spec` | Mutações que não derrubam o caso pelo resultado (`tasks/prd-specs-em-paralelo/cenarios.md`) |
| 2027-01-01 02:59:12 | `infra-guardian` | 2ª | REPROVADO | `revisao-spec` | `techspec.md:111-119` (§5.4) e `cenarios.md:210`: a correção avulsa pousa sem tomar a vez. |
| 2027-01-01 02:59:33 | `revisor-geral` | 2ª | REPROVADO | `revisao-spec` | O passo 2 diz "com dois andares `spec/*`, a funcionalidade é a do seu registro; com um, como hoje". Hoje, um andar só quer dizer "é a minha". |
| 2027-01-01 03:02:44 | `tenancy-guardian` | 3ª | APROVADO | `revisao-spec` | §5.2, "uma que chegou": definir como o `juntar` descobre quais chegaram. Ele roda depois do merge, quando o merge-base já é a própria `develop`. Calculado por… |
| 2027-01-01 03:03:48 | `infra-guardian` | 3ª | REPROVADO | `revisao-spec` | 2, abaixo |
| 2027-01-01 03:03:52 | `test-engineer` | 3ª | REPROVADO | `revisao-spec` | `tasks/prd-specs-em-paralelo/cenarios.md:19` e `techspec.md:37-38` e `74`: o encontro "lê a espera e diz quem avisar", sem caso e sem o dado para isso. |
| 2027-01-01 03:03:57 | `revisor-geral` | 3ª | REPROVADO | `revisao-spec` | O que está errado: a regra diz que a pousada se lê na `develop`, que só não conta a spec "sem `tasks.md`", e que "toda concluída, ou pousada, recusa até a… |
| 2027-01-01 03:06:22 | `revisor-geral` | 4ª | APROVADO | `revisao-spec` | `techspec.md:60`, item 2 do §5.1, diz mais do que deve. |
| 2027-01-01 03:06:27 | `infra-guardian` | 4ª | APROVADO | `revisao-spec` | 3, abaixo |
| 2027-01-01 03:06:55 | `test-engineer` | 4ª | REPROVADO | `revisao-spec` | `techspec.md:60` e `cenarios.md:93`: pela letra do item 2, uma tarefa nova de `a` passa na frente da correção da própria `a`. |
| 2027-01-01 03:08:10 | `test-engineer` | 5ª | APROVADO | `revisao-spec` | `cenarios.md:17` e `techspec.md:60`: o `abrir <n> <checkout>` não recebe para que é a linha. A Tech Spec fala no "`abrir` para ela" sem dizer como o comando… |
| 2027-01-01 13:23:59 | `privacy-guardian` | 1ª | APROVADO | `1_task` | Avisar quem digita que `pergunta` e `motivo` não levam dado de pessoa nem segredo. Hoje isso está só na techspec §7, que quem roda o comando não lê. Basta uma… |
| 2027-01-01 13:24:36 | `revisor-geral` | 1ª | APROVADO | `1_task` | `tools/processo/maquina.ts:284`: `maestri floor status` sem `--floor` publica no andar do terminal que chama, segundo a ajuda do próprio `maestri`. O `cwd:… |
| 2027-01-01 13:24:41 | `infra-guardian` | 1ª | APROVADO | `1_task` | HEAD solto: em `tools/processo/maquina.ts`, `quadroValido` descarta o quadro quando a branch do andar não bate com a dele. Num andar de spec com HEAD solto (um… |
| 2027-01-01 13:27:46 | `test-engineer` | 1ª | REPROVADO | `1_task` | A mutação da C7 fica vermelha pelo prazo, e não pela corrida (`tasks/prd-specs-em-paralelo/1_task.md:246-251`). |
| 2027-01-01 13:59:26 | `privacy-guardian` | 2ª | APROVADO | `1_task` | da 1ª rodada: as duas foram aplicadas. |
| 2027-01-01 13:59:37 | `revisor-geral` | 2ª | APROVADO | `1_task` | `tasks/prd-specs-em-paralelo/tasks.md:9`: a 1.0 continua `[ ]`, e esta recomendação da 1ª rodada não aparece em "Recomendações sem aplicar". Marque a tarefa e… |
| 2027-01-01 13:59:39 | `test-engineer` | 2ª | APROVADO | `1_task` | nenhuma nova. O JSON quebrado em `linhas.json` ou `avulsa.json` e o andar com HEAD solto estão no `TODO.md`, com o pedido de teste e mutação. |
| 2027-01-01 13:59:39 | `infra-guardian` | 2ª | APROVADO | `1_task` | nenhuma nova. As duas da 1ª rodada (HEAD solto e JSON quebrado em `linhas.json` ou `avulsa.json`) estão no `TODO.md`, com o motivo no documento da tarefa. |
