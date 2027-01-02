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
| 2027-01-01 13:03:42 | `infra-guardian` | 1ª | APROVADO | `10_task` | Projetos sem medição: `tools/testes/duracao-dos-casos.ts`, em `projetoMedido`, não mede `infra` nem `processo`, que têm o mesmo prazo de 60 s e também podem… |
| 2027-01-01 13:04:39 | `test-engineer` | 1ª | REPROVADO | `10_task` | testei os dois com mutantes numa cópia em scratchpad, sem tocar a árvore. Nos dois, os 43 casos da régua continuaram verdes. O único vermelho foi da própria… |
| 2027-01-01 13:04:47 | `revisor-geral` | 1ª | APROVADO | `10_task` | Brecha no `.tsx`: `tools/ci/duracao-do-e2e.ts`, `stripCommentsAndTrim`, lê o trecho sempre como `.ts`. |
| 2027-01-02 02:38:37 | `revisor-geral` | 2ª | APROVADO | `10_task` | Skill ainda desatualizada: `.claude/skills/executar-task/SKILL.md:152` diz que o portão mede só os casos de e2e. |
| 2027-01-01 13:23:59 | `privacy-guardian` | 1ª | APROVADO | `1_task` | Avisar quem digita que `pergunta` e `motivo` não levam dado de pessoa nem segredo. Hoje isso está só na techspec §7, que quem roda o comando não lê. Basta uma… |
| 2027-01-01 13:24:36 | `revisor-geral` | 1ª | APROVADO | `1_task` | `tools/processo/maquina.ts:284`: `maestri floor status` sem `--floor` publica no andar do terminal que chama, segundo a ajuda do próprio `maestri`. O `cwd:… |
| 2027-01-01 13:24:41 | `infra-guardian` | 1ª | APROVADO | `1_task` | HEAD solto: em `tools/processo/maquina.ts`, `quadroValido` descarta o quadro quando a branch do andar não bate com a dele. Num andar de spec com HEAD solto (um… |
| 2027-01-01 13:27:46 | `test-engineer` | 1ª | REPROVADO | `1_task` | A mutação da C7 fica vermelha pelo prazo, e não pela corrida (`tasks/prd-specs-em-paralelo/1_task.md:246-251`). |
| 2027-01-01 13:59:26 | `privacy-guardian` | 2ª | APROVADO | `1_task` | da 1ª rodada: as duas foram aplicadas. |
| 2027-01-01 13:59:37 | `revisor-geral` | 2ª | APROVADO | `1_task` | `tasks/prd-specs-em-paralelo/tasks.md:9`: a 1.0 continua `[ ]`, e esta recomendação da 1ª rodada não aparece em "Recomendações sem aplicar". Marque a tarefa e… |
| 2027-01-01 13:59:39 | `test-engineer` | 2ª | APROVADO | `1_task` | nenhuma nova. O JSON quebrado em `linhas.json` ou `avulsa.json` e o andar com HEAD solto estão no `TODO.md`, com o pedido de teste e mutação. |
| 2027-01-01 13:59:39 | `infra-guardian` | 2ª | APROVADO | `1_task` | nenhuma nova. As duas da 1ª rodada (HEAD solto e JSON quebrado em `linhas.json` ou `avulsa.json`) estão no `TODO.md`, com o motivo no documento da tarefa. |
| 2027-01-01 12:33:39 | `conformidade-reviewer` | 1ª | APROVADO | `6_task` | duas, abaixo |
| 2027-01-01 12:34:06 | `privacy-guardian` | 1ª | REPROVADO | `6_task` | 1, abaixo |
| 2027-01-01 12:34:23 | `revisor-geral` | 1ª | REPROVADO | `6_task` | `tools/processo/git-hooks/juncao-de-documento.ts:154` (função `repetidas`): a conferência de repetição ignora o lado que chega dentro de um conflito. |
| 2027-01-01 12:34:32 | `infra-guardian` | 1ª | APROVADO | `6_task` | Documento em CRLF: conflito dado por resolvido. `tools/processo/git-hooks/juncao-de-documento.ts:53-65`. |
| 2027-01-01 12:34:50 | `test-engineer` | 1ª | REPROVADO | `6_task` | `tools/processo/git-hooks/juncao-de-documento.ts:44`: o `lado = 'daqui'` que reabre cada conflito não tem teste nem bloco de mutação. |
| 2027-01-01 13:12:48 | `tenancy-guardian` | 2ª | APROVADO | `6_task` | Fora do escopo de tenancy: em `tasks/prd-specs-em-paralelo/6_task.md`, seção "Mutações", o bloco "já se repetia num dos lados" que troca `every` por `some`… |
| 2027-01-01 13:13:16 | `conformidade-reviewer` | 2ª | APROVADO | `6_task` | `tools/processo/base-fixa.ts`, comentário de `julgarBaseFixa`: ele diz que o teste "acusa o item que sai". O teste confere só o número do item, então um item… |
| 2027-01-01 13:13:33 | `infra-guardian` | 2ª | APROVADO | `6_task` | Conflito dado por resolvido em documento com fim de linha misto: `tools/processo/git-hooks/juncao-de-documento.ts`, no fim de `juntarPeloGit`. |
| 2027-01-01 13:13:44 | `test-engineer` | 2ª | REPROVADO | `6_task` | `tasks/prd-specs-em-paralelo/6_task.md:629`: o bloco de mutação `every` → `some` fica vermelho pelo motivo errado. |
| 2027-01-01 13:13:48 | `privacy-guardian` | 2ª | APROVADO | `6_task` | Conferir o número de conflitos lidos (`juncao-de-documento.ts:57`). A falha só é acusada quando nenhum conflito foi lido. |
| 2027-01-01 13:13:59 | `revisor-geral` | 2ª | APROVADO | `6_task` | Chave repetida em dois conflitos diferentes não ganha aviso de repetição. |
| 2027-01-01 13:47:45 | `revisor-geral` | 3ª | APROVADO | `6_task` | nenhuma nova. Seguem no `TODO.md` a contagem de conflitos contra `saida.status` (fim de linha misto) e a declaração, nos "Limites" do driver, da chave repetida… |
| 2027-01-01 13:47:52 | `test-engineer` | 3ª | APROVADO | `6_task` | nenhuma nova. A da 2ª rodada, sobre o `mutacoes.ts` não perceber erro de execução em processo filho, está registrada no `TODO.md` com dono. |
| 2027-01-02 02:45:17 | `revisor-geral` | 1ª | APROVADO | `2_task` | "Arquivos previstos" incompleto: em `tasks/prd-specs-em-paralelo/2_task.md:28-37`, a tabela não traz `maquina.ts`, `maquina.test.ts` nem `maquina.int.test.ts`,… |
| 2027-01-02 02:45:41 | `infra-guardian` | 1ª | APROVADO | `2_task` | Aviso do encontro pode derrubar o resultado já obtido. Em `tools/processo/linhas.ts`, no `encontroSobATrava`, o `quemAvisar` roda depois do push e da soltura… |
| 2027-01-02 02:48:15 | `test-engineer` | 1ª | REPROVADO | `2_task` | `tools/processo/linhas.ts:307`: a data gravada antes do quadro não tem teste (RF6.18, subtarefa 2.2, techspec §5.1). |
| 2027-01-02 03:08:19 | `revisor-geral` | 2ª | APROVADO | `2_task` | `cenarios.md` atrás da Tech Spec: em `tasks/prd-specs-em-paralelo/cenarios.md:19`, a linha do `encontro` só prevê "Sem a trava M em 30 s". A `techspec.md` §5.1… |
| 2027-01-02 03:08:54 | `infra-guardian` | 2ª | APROVADO | `2_task` | nenhuma nova. As duas da 1ª rodada foram aplicadas: |
| 2027-01-02 03:09:10 | `test-engineer` | 2ª | APROVADO | `2_task` | O texto novo `Nenhuma linha está livre.` (`tools/processo/prioridade.ts:120`) não entrou na techspec §5.1, na parte D do `cenarios.md` nem na tabela… |
| 2027-01-01 14:46:33 | `conformidade-reviewer` | 1ª | APROVADO | `5_task` | Mudança de coluna não conta como refazer. Em `tools/processo/migrations.ts`, `objetosRefeitos` não lê `ALTER COLUMN ... SET/DROP NOT NULL`. Se duas specs… |
| 2027-01-01 14:46:58 | `tenancy-guardian` | 1ª | APROVADO | `5_task` | `tools/processo/migrations.ts:10-12`: o comentário de limites poderia dizer que `ALTER COLUMN ... SET/DROP NOT NULL`, `DROP COLUMN` e `DROP TABLE` não pedem… |
| 2027-01-01 14:47:11 | `revisor-geral` | 1ª | APROVADO | `5_task` | `DROP` com lista só conta o primeiro nome. |
| 2027-01-01 14:47:39 | `infra-guardian` | 1ª | APROVADO | `5_task` | Caminho quente tocado: migration (ferramenta de geração e junção; nada em packages/core/drizzle/ muda, nem o migrate.ts que roda no deploy) |
| 2027-01-01 14:48:20 | `test-engineer` | 1ª | REPROVADO | `5_task` | Ordenação sem teste e sem bloco de mutação, em `tools/processo/migrations.ts:285` e `:367`. |
| 2027-01-01 15:14:46 | `conformidade-reviewer` | 2ª | APROVADO | `5_task` | nenhuma nova. O `DROP INDEX` ou `DROP FUNCTION` com lista já está no `TODO.md`, com dono. |
| 2027-01-01 15:15:12 | `tenancy-guardian` | 2ª | APROVADO | `5_task` | nenhuma nova. A lista em `DROP INDEX`/`DROP FUNCTION` e a renumeração fora da reserva já estão no `TODO.md`, com dono. |
| 2027-01-01 15:15:28 | `infra-guardian` | 2ª | APROVADO | `5_task` | 1, abaixo |
| 2027-01-01 15:15:33 | `test-engineer` | 2ª | APROVADO | `5_task` | Caso direto para a ordem (`tools/processo/migrations.ts:287-289`): o comentário diz que, fora da ordem da geração, o `juntar` recusa. Um caso com as duas… |
| 2027-01-02 02:24:34 | `revisor-geral` | 2ª | APROVADO | `5_task` | O comentário promete mais do que o código garante. |
| 2027-01-02 04:09:38 | `revisor-geral` | 1ª | REPROVADO | `7_task` | `tools/processo/pouso.ts:193`, usado em `:311`: o `conferir` libera o pouso de código que o Validador não viu. |
| 2027-01-02 04:11:16 | `infra-guardian` | 1ª | APROVADO | `7_task` | `pouso.ts:335`, vez comparada só pelo nome. `spec/exemplo` e `correcao/exemplo` têm a mesma `dona`. |
| 2027-01-02 04:14:56 | `test-engineer` | 1ª | REPROVADO | `7_task` | A "soma verde" não está provada quando o código da spec já estava verde antes do merge. |
| 2027-01-02 04:41:57 | `infra-guardian` | 2ª | APROVADO | `7_task` | `tools/processo/pouso.ts:408`: o `pegar` que dá certo descarta o aviso. |
| 2027-01-02 04:42:43 | `revisor-geral` | 2ª | REPROVADO | `7_task` | `tools/processo/pouso.ts:316-317`: o `conferir` ainda libera o pouso de código que o Validador não viu, quando a renomeação da `develop` entrou antes da… |
| 2027-01-02 04:44:46 | `test-engineer` | 2ª | REPROVADO | `7_task` | A isenção "recebeu só documento, parte sem a esteira" não tem mais teste que a prove. |
| 2027-01-02 05:35:35 | `infra-guardian` | 3ª | APROVADO | `7_task` | nenhuma nova |
| 2027-01-02 05:36:00 | `revisor-geral` | 3ª | APROVADO | `7_task` | uma (abaixo) |
| 2027-01-02 04:30:09 | `tenancy-guardian` | 1ª | APROVADO | `3_task` | `tools/processo/espera.ts`, `soltarAvulsa`: remove a `avulsa.json`, mas deixa `.processo/ambiente` com o número da linha solta. Se alguém rodar teste nesse… |
| 2027-01-02 04:30:16 | `privacy-guardian` | 1ª | APROVADO | `3_task` | `.claude/skills/retro/SKILL.md`, seção "Você corre ao lado da spec seguinte": a retro passa a registrar a pergunta com `maquina.ts parada`, que a publica no… |
| 2027-01-02 04:31:29 | `revisor-geral` | 1ª | APROVADO | `3_task` | Entrada velha na espera depois de uma morte no meio da partida. Os pontos são `tools/processo/linhas.ts` (`gravarPartida`) e `tools/processo/espera.ts`… |
| 2027-01-02 04:32:33 | `infra-guardian` | 1ª | APROVADO | `3_task` | Impasse se a spec atual mudar com correção na fila (`tools/processo/linhas.ts`, `partirComAMaquina`). |
| 2027-01-02 04:38:58 | `test-engineer` | 1ª | REPROVADO | `3_task` | `tools/processo/tempo.ts:119`: o recorte do `--descontar` não tem prova (RF16.3). |
| 2027-01-02 05:09:30 | `tenancy-guardian` | 2ª | APROVADO | `3_task` | nenhuma nova. A da 1ª rodada (`.processo/ambiente` que fica depois do `avulsa --soltar`) foi recusada com motivo escrito em `3_task.md`. Não é assunto de… |
| 2027-01-02 05:09:54 | `infra-guardian` | 2ª | APROVADO | `3_task` | Aviso incompleto no `abandonar`: em `tools/processo/linhas.ts:530-534`, sem a trava da máquina em 30 s, a entrada velha da correção continua na `espera`. O… |
| 2027-01-02 05:10:11 | `revisor-geral` | 2ª | APROVADO | `3_task` | Aviso incompleto quando a trava da máquina não sai. Em `tools/processo/linhas.ts`, `comRegistro` e `avisoDoEncontro` agora também tiram a correção da espera.… |
| 2027-01-02 05:10:47 | `test-engineer` | 2ª | APROVADO | `3_task` | `tools/processo/espera.test.ts:504`: o nome "o quadro não diz que nada parte" se lê ao contrário do que o caso afirma. Sugestão: "o quadro não lista tarefa… |
| 2027-01-02 03:40:30 | `revisor-geral` | 1ª | APROVADO | `4_task` | Instrução contraditória até a 11.0. `.claude/skills/seguir/protocolo.md:79-83` ainda manda o Arquiteto usar `maestri floor status … --state blocked` e… |
| 2027-01-02 03:40:50 | `test-engineer` | 1ª | APROVADO | `4_task` | `tools/processo/estado.test.ts`: falta o caso com duas outras specs ao mesmo tempo, uma pendente (que libera) e outra concluída ou pousada sem retro (que… |
| 2027-01-02 03:58:43 | `test-engineer` | 2ª | APROVADO | `4_task` | `tools/processo/harness/textos-do-criar-tasks.test.ts:44`: esta asserção ficou redundante, porque a da linha 45 já contém o mesmo trecho. Pode sair. |
| 2027-01-02 03:58:46 | `revisor-geral` | 2ª | APROVADO | `4_task` | Frase provisória sem dono. `.claude/agents/arquiteto.md` agora diz "Para a parada, vale este papel, e não o comando que o `protocolo.md` ainda cita". A frase… |
| 2027-01-02 06:49:45 | `revisor-geral` | 1ª | APROVADO | `9_task` | Prova da 9.1: tem de acontecer antes do encontro, como o documento manda. Até lá, o `⚠️ NÃO VERIFICADO` da `techspec.md` §12 fica. Se a expressão não funcionar… |
| 2027-01-02 06:50:07 | `infra-guardian` | 1ª | APROVADO | `9_task` | Caminho quente tocado: nenhum (só esteira de CI e ferramenta de processo) |
| 2027-01-02 06:50:17 | `test-engineer` | 1ª | APROVADO | `9_task` | Mutações do `ci.yml`: faltam blocos para `needs: medir` (no `verificar` e no `e2e`), para `id: medir` e para a saída `minutos-do-verificar`. Não bloqueia: não… |
| 2027-01-02 07:37:44 | `revisor-geral` | 2ª | APROVADO | `9_task` | Prova da 9.1: continua obrigatória antes do encontro, com o número da execução no `9_task.md` e na `techspec.md` §12. Nada local prova que o GitHub expande a… |
| 2027-01-02 07:38:01 | `infra-guardian` | 2ª | APROVADO | `9_task` | Subtarefa 9.1, ainda aberta: depois do push do commit, provar na esteira a matriz por `fromJSON` e registrar o número da execução antes do encontro. Conferir o… |
| 2027-01-02 07:38:10 | `test-engineer` | 2ª | APROVADO | `9_task` | `docs/runbook.md:2721-2722`: a frase nova da seção do e2e, sobre os jobs pulados com o `medir` vermelho, não tem asserção. O caso "a seção do e2e cita o… |
| 2027-01-02 05:24:45 | `privacy-guardian` | 1ª | APROVADO | `8_task` | `packages/core/src/db/esquema-e-banco.int.test.ts`, consulta `gatilho`: incluir `g.tgenabled` no texto comparado. `pg_get_triggerdef` não mostra gatilho… |
| 2027-01-02 05:24:45 | `conformidade-reviewer` | 1ª | APROVADO | `8_task` | 2, abaixo |
| 2027-01-02 05:25:27 | `tenancy-guardian` | 1ª | APROVADO | `8_task` | `packages/core/src/db/esquema-e-banco.int.test.ts`, consulta `gatilho`: incluir `g.tgenabled` no texto. `pg_get_triggerdef` não mostra gatilho desligado, então… |
| 2027-01-02 05:25:28 | `revisor-geral` | 1ª | APROVADO | `8_task` | O e2e pode derrubar volumes sem a trava do ambiente. |
| 2027-01-02 05:25:43 | `infra-guardian` | 1ª | REPROVADO | `8_task` | `tools/ci/prazo-do-e2e.ts:139-154` (com `tools/ci/e2e.ts:9` e `tools/ci/banco-do-ambiente.ts:116-121`): o e2e derruba o banco do ambiente sem ter a trava do… |
| 2027-01-02 05:26:16 | `test-engineer` | 1ª | APROVADO | `8_task` | O e2e não toma a trava do ambiente. Só `tools/testes/integracao.setup.ts:41` e `tools/processo/portao-local.ts:286` a tomam. A etapa nova em… |
| 2027-01-02 05:53:04 | `tenancy-guardian` | 2ª | APROVADO | `8_task` | nenhuma nova. As duas da 1ª rodada (`pg_get_functiondef`; views e políticas de RLS) estão no TODO.md, com dono. |
| 2027-01-02 05:53:08 | `privacy-guardian` | 2ª | APROVADO | `8_task` | nenhuma nova |
| 2027-01-02 05:53:15 | `conformidade-reviewer` | 2ª | APROVADO | `8_task` | nenhuma nova |
| 2027-01-02 05:53:50 | `infra-guardian` | 2ª | APROVADO | `8_task` | nenhuma nova; as da 1ª rodada que ficaram sem aplicar estão no `TODO.md`, com dono. |
| 2027-01-02 05:53:57 | `revisor-geral` | 2ª | APROVADO | `8_task` | 3, abaixo |
| 2027-01-02 05:54:29 | `test-engineer` | 2ª | APROVADO | `8_task` | `tools/ci/banco-do-ambiente.int.test.ts`, `portaLivre`: a porta inicial sai de `process.pid % 1_000`. Duas corridas com o mesmo resto ainda podem escolher a… |
| 2027-01-02 07:06:56 | `infra-guardian` | 1ª | APROVADO | `11_task` | tools/processo/vigia-pre-run.sh, em `decide()`: se o `linhas.ts` falhar, ou o `cd "$andar"` falhar, o erro se perde no pipe com o `grep` e a vigia se cala. O… |
| 2027-01-02 07:07:10 | `revisor-geral` | 1ª | APROVADO | `11_task` | Os caminhos são relativos a ``. |
| 2027-01-02 07:07:57 | `test-engineer` | 1ª | REPROVADO | `11_task` | O `--faltando: 0 linhas` do documento não cobre o `vigia-pre-run.sh`: `ehArquivoDoFaltando` (`tools/processo/mutacoes.ts:841`) só lê extensões js/ts. Conferi o… |
| 2027-01-02 07:30:24 | `infra-guardian` | 2ª | APROVADO | `11_task` | nenhuma nova |
| 2027-01-02 07:30:47 | `revisor-geral` | 2ª | APROVADO | `11_task` | da 1ª rodada: |
| 2027-01-02 07:31:07 | `test-engineer` | 2ª | APROVADO | `11_task` | Em `tools/processo/dois-orquestradores.int.test.ts:314`, o caso `quadro que não roda, ou andar que sumiu` junta dois cenários. Na mutação, o primeiro `expect`… |
| 2027-01-02 06:58:11 | `infra-guardian` | 1ª | APROVADO | `12_task` | tasks/prd-specs-em-paralelo/12_task.md:71 diz "Cada etapa levou até 1,5 s nesta máquina". Com duas execuções simultâneas, a etapa 3 levou 1,7 s. Diga que a… |
| 2027-01-02 06:58:30 | `test-engineer` | 1ª | APROVADO | `12_task` | Marca do RF8 no quadro: o RF19 diz que o ensaio cobre do RF5 ao RF11, mas nenhuma etapa afirma a parte do RF8 que mostra quais tarefas da seguinte mexem em… |
| 2027-01-02 06:58:37 | `revisor-geral` | 1ª | APROVADO | `12_task` | Etapa 8, a virada da atual: o `cenarios.md` diz "`b` é a atual", e nenhuma asserção prova isso. Em `tools/processo/ensaio-de-duas-specs.int.test.ts:218`, o… |
| 2027-01-02 07:22:09 | `test-engineer` | 2ª | APROVADO | `12_task` | `tasks/prd-specs-em-paralelo/12_task.md:71`: o documento diz que cada etapa levou de 1,3 a 2,3 s. Na minha corrida foram de 0,97 a 1,58 s, com três etapas… |
| 2027-01-02 07:22:12 | `revisor-geral` | 2ª | APROVADO | `12_task` | Seção "Recomendações sem aplicar": em `tasks/prd-specs-em-paralelo/12_task.md`, ela diz "nenhuma", mas as duas abaixo ficaram sem aplicar. Aplique-as ou… |
