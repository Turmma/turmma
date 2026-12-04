# Achados das revisões — `tasks/prd-correcao-e-atencao/8_task.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## conformidade-reviewer · 1ª rodada · APROVADO · 2026-12-04 02:43:39 · `tasks/prd-correcao-e-atencao/8_task.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum nesta tarefa. A 8.0 grava em `contestacao_de_questao` (a recusa) e em `auditoria`, e não toca em `nota` nem no lote. A contestação aceita só passa a valer (`aceita_valendo`) depois que o lote recorrigido é aprovado por uma pessoa (`situacaoDaContestacao`, `packages/core/src/atividade/situacao-da-contestacao.ts:19`). Todos com autor humano? sim.

Decisão autônoma sobre aluno: ausente. A recusa é feita pelo professor da turma (`decidida_por` = o usuário da sessão, `contestacao.repository.ts`, método `recusar`), com justificativa obrigatória de 8 a 500 caracteres. A `situacao` é só uma leitura calculada a partir do estado e do gabarito. Ela não grava nada e não decide nada. Não há IA em nenhum ponto do fluxo.

Aprovação registrada: ok. Não há saída de IA aqui. A decisão humana fica registrada: a recusa grava autor, data e justificativa na linha e gera a auditoria `contestacao.recusada`, só com ids, cujo autor é a professora (`recusa.int.test.ts:409`). A aceita continua assinada por quem corrigiu o gabarito, como na 7.0.

Supervisão do tutor: ok. A tarefa não toca o Tutor, e nenhum consumidor de `contestacao_de_questao` fica fora do módulo da atividade, da gabarito, da leitura do titular e da auditoria. A contestação não alimenta o Tutor, o Analista, sinal nem alerta (regra 70, itens 4d e 7).

Autonomia declarada e visível: sim. Nada muda, porque não há agente nesta tarefa.

Os outros pontos da regra:
- **Item 6 (auditoria):** "quem recusou e quando" sai da auditoria (`contestacao.recusada`); "quem aceitou" sai de `gabarito.corrigido`.
- **Item 7 (supervisão não é vigilância):** o lote e a lista da turma levam só contagens de abertas por questão, sem aluno. A lista nominal vai só ao professor da turma e da disciplina. A coordenação e o professor fora do vínculo recebem `NAO_ENCONTRADO`, e há teste para isso. Não nasce indicador por aluno.
- **Itens 8 e 9 (medir o professor):** não surge nenhuma métrica do professor. A recusa não vira indicador dele.
- **D55:** a contestação só existe em questão objetiva (alternativa). Não há discursiva nem redação, nem nota proposta.
- **D85:** o aluno não recebe quem decidiu. O contrato `contestacaoDoAlunoSchema` não tem o campo, e `recusa.int.test.ts:313` prova que `corrigidoPor` não vai ao diagnóstico.

Bloqueantes: nenhum.

Recomendações:
- A lista da professora (`contestacaoDoProfessorSchema`) também não mostra quem aceitou uma contestação aceita. A pergunta "quem decidiu" se responde pela auditoria, que basta para o item 6. O dossiê deve ler o `corrigido_em` pelo `gabarito_corrigido_id`, e não o `decidida_em`. Isso já está no `TODO.md`, então só confirmo que continua valendo.
- Com o teto de 700 itens no `GET …/contestacoes`, em turma maior que 35 alunos uma recusada pode sumir da lista da professora. Nenhuma aberta some e o aluno continua lendo a dele, então não fere a regra 70. Vale fechar com o Arquiteto antes do piloto, para que a professora nunca perca o próprio registro do que decidiu. Também já está no `TODO.md`.

Arquivos auditados:
- apps/api/src/atividade/contestacao/contestacao.service.ts
- apps/api/src/atividade/contestacao/contestacao.repository.ts
- apps/api/src/atividade/contestacao/contestacao-do-aluno.ts
- packages/core/src/atividade/situacao-da-contestacao.ts
- apps/api/src/atividade/minha-atividade/minha-atividade.service.ts
- packages/core/src/auditoria/acoes.ts
- apps/api/src/atividade/contestacao/recusa.int.test.ts

## privacy-guardian · 1ª rodada · APROVADO · 2026-12-04 02:43:45 · `tasks/prd-correcao-e-atencao/8_task.md`

VEREDITO: APROVADO

A tarefa 8.0 passou na regra 20 e no `docs/lgpd.md` sem bloqueante. Os dois testes de unidade da tarefa rodaram e passaram (`situacao-da-contestacao.test.ts` e `acoes.test.ts`, 62 casos). O `recusa.int.test.ts` eu não rodei: os achados sobre ele vêm da leitura do código e dos casos.

Campos pessoais tocados: na tabela `contestacao_de_questao`, a tarefa lê e grava o estado, a justificativa (texto do professor), quem decidiu e quando. Para a lista do professor, ela junta o nome do aluno (`usuario.nome`). Nenhuma coluna nova. A `situacao` é calculada na hora da leitura e não é gravada. A tarefa não toca campo proibido para aluno nem necessidade específica.

Fora da tabela de dados do `docs/lgpd.md`: nada. A linha 65 já cobre a contestação: decisão, quem decidiu, quando, a justificativa fora de log e de auditoria, e leitura só pelo professor da turma e pelo próprio aluno.

Autorização por objeto: ok.
- **Lista (`GET …/contestacoes`):** o alcance vem antes da leitura, pelo `CorrecaoDoGabaritoRepository.aplicacaoNoAlcance`, que exige vínculo confirmado na turma e na disciplina (`contestacao.service.ts`, método `list`).
- **Recusa (`POST /v1/contestacoes/:id/recusar`):** o `noAlcance` parte do id da contestação e confere escola, ano e vínculo antes do `update` (`contestacao.repository.ts:703-718`).
- **Existência não vaza:** a contestação já recusada de outra turma responde `NAO_ENCONTRADO`, e não `CONTESTACAO_JA_DECIDIDA`. O teste da linha 419 cobre isso.
- **Coordenação e rede:** a matriz dá `nunca` para `contestacao.ler` e `contestacao.recusar` (`matriz.expectativa.ts:120-121, 264-265`), e o teste da linha 447 prova o `NAO_ENCONTRADO`.
- **Aluno:** no `meu-diagnostico`, a leitura filtra pelo aluno da sessão (`contestacao.repository.ts:658-663`).
- **Lote e lista da turma:** recebem só contagem de abertas, sem aluno.
- **DTO:** é explícito e estrito (`contestacaoDoProfessorSchema`, `contestacaoDoAlunoSchema`). Nenhum dos dois traz quem decidiu, e o teste da linha 292 confere que o id de quem corrigiu o gabarito não sai na correção nem no diagnóstico.
- **Cache:** a lista e a recusa saem com `Cache-Control: no-store`.

Logs: limpos. O código novo não chama logger. O teste da linha 397 usa uma justificativa com nome de aluno e confere que nem o nome nem o texto chegam ao log, com controle de que o log está sendo capturado.

Auditoria: presente.
- **Recusa:** grava `contestacao.recusada` com `depois` estrito, só com o id da aplicação e o do aluno (`acoes.ts`). O `acoes.test.ts` recusa justificativa, nome e questão nesse registro.
- **Recusas ao mesmo tempo:** a concorrente grava uma auditoria só (teste da linha 244).
- **Aceite:** é a correção do gabarito, já auditada em `gabarito.corrigido`.
- **Leitura pela coordenação:** não acontece, porque a matriz a bloqueia. Não falta auditoria de leitura por isso.

Envio externo: nenhum. Não há IA nesta tarefa.

Seed/fixture: sintético ("Aluna Sintética Ana Beatriz", "Aluno Sintético Zeca Moura", "Justificativa sintética").

Pergunta de fechamento: o código responde. A `contestacao_de_questao` já entra no arquivo do titular (`packages/core/src/titular/leitura-do-titular.ts`), e nada desta tarefa é enviado para fora.

Bloqueantes: nenhum.

Recomendações:
1. Na linha 65 do `docs/lgpd.md`, registrar que a lista do professor traz o nome do aluno e sai com `no-store`, e que a `situacao` é calculada e nunca gravada. Isso documenta o que o código já faz. Pode entrar junto com a linha do TODO deixada pela 7.0 para a 13.0.
2. O teto de 700 itens na lista já está no `TODO.md`, com o Arquiteto como dono. Não é questão de privacidade, porque as abertas vêm primeiro e nada vaza.

Arquivos relevantes:
- apps/api/src/atividade/contestacao/contestacao.repository.ts
- apps/api/src/atividade/contestacao/contestacao.service.ts
- apps/api/src/atividade/contestacao/contestacao-do-aluno.ts
- apps/api/src/atividade/contestacao/recusa.int.test.ts
- packages/core/src/auditoria/acoes.ts
- packages/shared/src/atividade/contestacao.ts
- docs/lgpd.md

## revisor-geral · 1ª rodada · APROVADO · 2026-12-04 02:43:50 · `tasks/prd-correcao-e-atencao/8_task.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok
Portão local: carimbo válido (typecheck, lint, segredo, dependências, unidade, alvo)
Bloqueantes: nenhum

O que conferi:
- **Escopo.** As subtarefas 8.1 a 8.4 foram feitas, sem tela (11.0, 12.0) e sem a explicação (9.0).
- **Divergência registrada.** O teto de 700 itens, com as abertas primeiro, está na `techspec.md` §4, no `cenarios.md` §1 RF4 e na linha nova do `TODO.md`. O caso do professor de B, que estava em `contestacao.int.test.ts`, foi para `recusa.int.test.ts`, e o `cenarios.md` §2 foi atualizado.
- **Pendência da 7.0.** O ramo defensivo da §5.5 agora está escrito na spec, e a linha do `TODO.md` foi fechada.
- **A `situacao`.** `situacaoDaContestacao` segue a §5.5 caso a caso. O `POST …/contestacoes` passou a chamá-la com o gabarito do lote e o efetivo da questão contestada, e a resposta ao aluno é a mesma de antes (`aceita_esperando` na que nasce aceita, `aberta` na outra).
- **Alcance e recusa.** O alcance vem antes da leitura do estado na lista e na recusa: a lista usa `aplicacaoNoAlcance`, a recusa usa `noAlcance` com vínculo confirmado na turma e na disciplina. A recusa é feita por `update … where estado = 'aberta'`, e a auditoria `contestacao.recusada` leva só ids.
- **Dado pessoal.** O DTO é explícito nas duas saídas, e nenhuma delas leva `decidida_por` nem `gabarito_corrigido_id`. A justificativa não vai à auditoria nem ao log.
- **Testes.** Nenhum `.skip`, `.only`, `any` ou `TODO` nos arquivos da tarefa.

Recomendações (não bloqueiam):
1. Em `apps/api/src/atividade/contestacao/contestacao.repository.ts`, `daTurma` e `abertasPorQuestao` só repassam `consultaDaTurma` e `consultaDasAbertas`, que ficaram públicas para o `EXPLAIN` do teste. Se o projeto já tem um jeito de expor a consulta ao `EXPLAIN`, usar esse jeito em vez de criar um segundo.
2. O `meuDiagnostico` (`apps/api/src/atividade/minha-atividade/minha-atividade.service.ts`) passou de três para quatro conexões do pool no `Promise.all`. A linha do `TODO.md` já registra isso; o `infra-guardian` decide se pede medida agora.
3. `contestacaoParaAProfessora` monta o DTO da professora dentro do `contestacao.service.ts`, e o do aluno foi para um arquivo próprio (`contestacao-do-aluno.ts`). Pôr os dois no mesmo arquivo de DTO deixaria a montagem num lugar só.

## tenancy-guardian · 1ª rodada · APROVADO · 2026-12-04 02:43:52 · `tasks/prd-correcao-e-atencao/8_task.md`

VEREDITO: APROVADO

**Tabelas verificadas:** `contestacao_de_questao`. A tarefa não cria tabela nem migration. A tabela já tem `escola_id` e `ano_letivo_id`, o id é UUID (`uuidv7()`), a FK composta para a tentativa prende escola, ano, aplicação e aluno, e os índices começam pela escola.

**Queries verificadas:**
- `ContestacaoRepository.#daAplicacao`: escola e ano vêm do contexto. Usam essa base `doAlunoDaSessao` (o aluno vem de `requestSessao()`), `consultaDaTurma`/`daTurma` e `consultaDasAbertas`/`abertasPorQuestao`.
- `ContestacaoRepository.noAlcance`: escola e ano do contexto, mais `comVinculoConfirmadoDoProfessor` com o usuário da sessão, a turma e a disciplina.
- `ContestacaoRepository.recusar`: escola e ano do contexto e `estado = 'aberta'` no próprio `update`.
- `contestacoesAbertasDaAplicacao` em `atividade-aplicada.repository.ts`: subconsulta ligada à linha da aplicação, que já vem filtrada pelo escopo. Devolve só a contagem.
- `CorrecaoService`, nova leitura de `abertasPorQuestao`: roda depois de o lote ser achado no alcance. Devolve só a contagem por questão, sem aluno.
- `MinhaAtividadeService`, `meu-diagnostico`: o aluno vem da sessão e a resposta não leva `decidida_por`.
- `ContestacaoService.list`: o alcance vem antes, por `CorrecaoDoGabaritoRepository.aplicacaoNoAlcance` (escola e ano do contexto, mais o vínculo confirmado). Fora do alcance responde `NAO_ENCONTRADO`, nunca uma lista vazia.
- Nenhum endpoint aceita `escolaId` no corpo ou na query. Os ids passam por `IdPipe` e os corpos são estritos; o `input-boundary-late-modules` ganhou as duas rotas novas.
- Nenhum `@Unscoped()`.
- A camada de rede não alcança nada: `contestacao` é `nunca` para `rede` na matriz.

**Teste de isolamento:** presente e efetivo.
- `apps/api/src/atividade/contestacao/recusa.int.test.ts:477`: no repository, testa três contextos alheios (todo o contexto da escola A, só a escola trocada, só o ano trocado) para as cinco consultas, com o controle no contexto da escola dona. Tirar a cláusula de escola ou a de ano quebra o teste, porque o caso de só a outra dimensão trocada passaria a achar a contestação.
- `recusa.int.test.ts:419`: pela rota, dão `NAO_ENCONTRADO` o professor da escola B, o de vínculo encerrado, o de outra disciplina e o aluno, inclusive na recusa de uma contestação já recusada. Isso impede que `CONTESTACAO_JA_DECIDIDA` confirme que ela existe.
- `recusa.int.test.ts:447` e `:461`: a coordenação e a escola sem ano em curso também recebem `NAO_ENCONTRADO`.
- Rodei `recusa.int.test.ts` (21 de 21 passaram), `repositories-com-escopo.test.ts` e `situacao-da-contestacao.test.ts`, todos verdes.

**Bloqueantes:** nenhum.

**Recomendações:**
- Em `apps/api/src/atividade/contestacao/contestacao.repository.ts`, `daTurma`, `abertasPorQuestao` e `recusar` aplicam escola e ano, mas não conferem o vínculo da professora. Essa conferência fica no caminho do service: `aplicacaoNoAlcance` ou `noAlcance` antes, na mesma transação. Hoje está correto. Um caller futuro que pule esse passo vazaria dado entre turmas da mesma escola, então vale um nome que deixe isso explícito (por exemplo `daTurmaJaNoAlcance`) ou passar a receber o resultado do alcance como argumento tipado.
- `consultaDaTurma` e `consultaDasAbertas` são públicos só para o `EXPLAIN` do teste. Vale marcá-los como uso de teste, para ninguém os chamar em produção sem a conferência de alcance.

## infra-guardian · 1ª rodada · APROVADO · 2026-12-04 02:43:54 · `tasks/prd-correcao-e-atencao/8_task.md`

VEREDITO: APROVADO

Caminho quente tocado: nenhum. A rota `meu-diagnostico` do aluno ganha uma leitura nova, mas não é login, tutor, sala ao vivo nem prova em andamento.

Rate limit: ok. As duas rotas novas passam pelo limite global por usuário e por escola, registrado em `apps/api/src/app.module.ts:186-189`. Não há bloqueio por IP.

Fila e prioridade: ok. Não há job novo, e nada demorado entrou no request. O que a recusa faz é um `update`, mais a auditoria na mesma transação.

Concorrência: protegida.
- A recusa grava com `update … where estado = 'aberta'` (`apps/api/src/atividade/contestacao/contestacao.repository.ts:267-281`). O `noAlcance` que vem antes só confere o alcance. Quem decide o estado é o banco.
- Não há ciclo de travas com a correção do gabarito. A recusa segura só a linha da contestação, e a correção segura a aplicação e depois a contestação.
- O teste prova as três corridas: duas recusas ao mesmo tempo, corrigir primeiro e recusar primeiro. Usa `WriteBlockTrigger`, em `apps/api/src/atividade/contestacao/recusa.int.test.ts:244,515,543`.

Índice e paginação: ok.
- A lista, as abertas por questão e a contagem na lista da turma usam `contestacao_de_questao_aplicacao_idx (escola_id, atividade_aplicada_id, estado)`. O `EXPLAIN` está no teste (`recusa.int.test.ts:597`).
- A leitura do aluno usa a única `(escola_id, atividade_aplicada_id, aluno_id, questao)`, e o `noAlcance` busca pela chave primária.
- A lista não tem página, mas tem teto de 700 por aplicação. A divergência está registrada na Tech Spec e tem teste.

Degradação de IA: não se aplica.

Migration: não se aplica.

Métrica e alerta: ok. Não há caminho quente novo nem alerta novo, e as rotas ficam na métrica HTTP que todas as rotas já têm.

Bloqueantes: nenhum.

Recomendações:
1. Em `apps/api/src/atividade/minha-atividade/minha-atividade.service.ts:380`, o `meu-diagnostico` passou de três para quatro consultas em `Promise.all` sobre o pool. Quando a nota de uma prova sai, a turma inteira abre o diagnóstico junta, e cada pedido ocupa quatro conexões ao mesmo tempo. Vale incluir essa rota no cenário `rajada` do teste de carga e acompanhar a espera do pool, cujo limite é 100 ms (regra 80, item 5).
2. A lista do professor corta em 700 sem avisar a tela. Na turma acima de 35 alunos, a professora não sabe que há contestações decididas fora da lista. Um campo `truncada` (ou o total) no `ListaDeContestacoesResponse` resolve, e cabe na 11.0.
3. O `GET …/correcao` faz a contagem de abertas depois das outras leituras, uma por vez (`apps/api/src/atividade/correcao/correcao.service.ts:203`). É uma ida a mais ao banco, pequena. Pode ir para o `Promise.all` quando essa função for mexida de novo.

## test-engineer · 1ª rodada · APROVADO · 2026-12-04 02:45:13 · `tasks/prd-correcao-e-atencao/8_task.md`

VEREDITO: APROVADO

Cenários exigidos:
- `situacao`: os seis valores na função pura, calculados pela alternativa marcada contra o lote vigente e o efetivo, sem olhar a data (casos A → B → C pendente, C → D pendente e reaprovado, C → B reaprovado).
- `situacao` na rota: aceita com o lote pendente, rejeitado e com a função suspensa dá `aceita_esperando`; reaprovado dá `aceita_valendo`; C → D reaprovado dá `aceita_corrigida_de_novo`; A → B aprovado com B → C pendente dá `aceita_esperando`.
- A recusada que depois vira a certa: com a correção pendente, segue `recusada`; reaprovada, `recusada_e_corrigida`; no banco continua `recusada`.
- Caminho feliz: o professor lista (nome, questão, alternativa, estado, as abertas primeiro, só daquela aplicação) e recusa; o aluno lê estado e justificativa, sem saber quem decidiu; as respostas saem com `no-store`.
- Justificativa vazia, com 7 ou com 501 caracteres, só espaços em volta de 7, e com campo a mais, dá `ENTRADA_INVALIDA`; 8 e 500 passam.
- Recusar a aceita ou a já recusada dá `CONTESTACAO_JA_DECIDIDA`, e nada muda.
- Abertas no lote, por questão, e na lista da turma: só as daquela aplicação e só as abertas.
- Auditoria `contestacao.recusada` só com ids; a justificativa com nome de aluno fica fora da auditoria e do log.
- Permissão: professor de outra escola, de vínculo encerrado, de outra disciplina, o aluno e a coordenação recebem `NAO_ENCONTRADO` (com a contestação já recusada, onde cabe).
- Escola sem ano em curso; isolamento no repository (escola e ano trocados juntos e um de cada vez).
- Concorrência: duas recusas ao mesmo tempo; corrigir × recusar; recusar × corrigir.
- Teto de 700 com as abertas primeiro; `EXPLAIN` mostrando que a consulta desce por índice.

Cobertos (todos em `apps/api/src/atividade/contestacao/recusa.int.test.ts`, salvo onde digo outro arquivo):
- **Linhas da tabela:** cada uma das doze tem o seu teste, encontrado pelo nome. Os quatro casos de unidade estão em `packages/core/src/atividade/situacao-da-contestacao.test.ts`, e o caso `correcao-e-atencao 8.0` em `packages/core/src/auditoria/acoes.test.ts`.
- **Os itens juntados por ponto e vírgula no `cenarios.md` (§1 RF3 e RF4, §2, §3):** cada um tem asserção própria.
- **Asserções:** comparam o resultado inteiro (`toEqual` da lista, da resposta da recusa, da auditoria e da `contestacao` no diagnóstico), conferem o estado final no banco e checam que nada mudou nos casos de recusa. Os testes de ausência têm controle: os dois erros no log, a recorreção presente na resposta, e o `saiu` lendo a outra turma.
- **Concorrência:** as três corridas têm duas chamadas de verdade em paralelo, seguradas pela `WriteBlockTrigger` e por espera no `pg_stat_activity`, sem prazo de relógio. A de duas recusas confere uma auditoria só.
- **Mutações:** 43 blocos, e `--faltando` dá 0. As três cláusulas sem bloco têm motivo escrito: são o escopo repetido em junções que a FK composta da tentativa já prende, e nenhum dado semeável as distingue. Aceito. Conferi alguns blocos à mão (o teto de 700, as abertas primeiro, o `estado = 'aberta'` no `update`, a ordem do alcance antes do estado): o teste citado chega à cláusula e falha pelo motivo certo.
- **Sem `.skip`, sem teste comentado, sem mock de coisa nossa e sem IA:** tudo com Postgres real.
- **Rodei os dois testes de integração:** `recusa.int.test.ts` passou (21 de 21). Rodei também `contestacao.int.test.ts` (16 de 16). O portão não o roda, porque o arquivo não mudou, mas a 8.0 trocou a `situacao` montada à mão no `POST …/contestacoes` pela função nova, e esse é o teste que confere `aceita_esperando` e `aberta` na resposta. O comportamento ficou igual.

Bloqueantes: nenhum

Recomendações:
1. O teste de `EXPLAIN` (`recusa.int.test.ts:597`) desliga `seqscan`, `bitmapscan`, `nestloop` e `mergejoin`. Ele prova que existe um caminho pelo índice que começa pela escola e pela aplicação, não que o planejador o escolhe. O comentário já diz isso. Fica para o cenário de carga confirmar com estatísticas reais.
2. Falta o caso de borda do aluno transferido depois de contestar: a lista da professora junta só com `usuario` e mostra a contestação dele. Vale uma linha no `cenarios.md` dizendo se é o esperado (ela continua respondendo a quem saiu) e um teste que fixe isso.
3. O professor que dá duas disciplinas na mesma turma não tem caso explícito. O `deFisica` cobre outra disciplina, mas não a mesma pessoa com duas disciplinas e só uma delas a da atividade.
4. Na tabela da tarefa, alguns nomes estão encurtados em relação ao nome real do caso (por exemplo, `a aceita de C: pendente e rejeitado dão aceita_esperando` é o começo de um nome mais longo). Citar o nome inteiro facilita a busca da validação.
5. Na unidade, `aceita, B para C pendente…` e `aceita, A para B aprovado e B para C pendente` têm a mesma entrada. Pode ficar um só, com o nome dos dois.

## revisor-geral · 2ª rodada · APROVADO · 2026-12-04 03:03:10 · `tasks/prd-correcao-e-atencao/8_task.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok
Portão local: carimbo válido (typecheck, lint, segredo, dependências, unidade, alvo)
Bloqueantes: nenhum

Esta rodada mudou só testes, comentários e documentos. Nenhum comportamento da API mudou. A rodada anterior não exigiu correções.

O que conferi no diff:
- **Comentários de `consultaDaTurma` e `consultaDasAbertas`** (`apps/api/src/atividade/contestacao/contestacao.repository.ts`). Agora dizem que as duas são públicas só para o `EXPLAIN` do teste e que não conferem quem pede. Era a recomendação do `tenancy-guardian`.
- **Teste novo do aluno transferido** (`apps/api/src/atividade/contestacao/recusa.int.test.ts`):
  - O teste confere que a contestação continua na lista e na contagem da turma em que a prova foi feita, e que a professora dessa turma a recusa.
  - O bloco de mutação novo exige vínculo confirmado atual. Com isso a lista sai vazia e o teste quebra.
  - A linha nova do `cenarios.md` (RF4) bate com o que o `docs/lgpd.md` já diz: o professor da turma antiga continua vendo o trabalho feito lá.
  - O cenário também diz que o aluno recebe a contestação pelo arquivo do titular. Isso é verdade: `leitura-do-titular.ts:381` lê `estado` e `justificativa` da `contestacao_de_questao`.
  - Não muda contrato nem arquitetura, então não precisa entrar na `techspec.md`.
- **Teste novo da professora de Física e Química.** O vínculo de Física é criado primeiro, de propósito. Com isso, um alcance que aceitasse qualquer vínculo da pessoa na turma deixaria o teste passar e não o recusaria. A recusa da contestação ainda aberta confere que ela continua `aberta`. Esse teste fecha a recomendação 3 do `test-engineer`.
- **Documento da tarefa e `TODO.md`.**
  - Os nomes dos casos na tabela agora estão inteiros.
  - O contador de mutações está certo: 44 blocos, 0 faltando.
  - Cada recomendação da 1ª rodada tem destino ou motivo de recusa. Os motivos das três recusadas se sustentam: o `consultaDa…` público já existe em `gabarito.repository.ts` e em `atividade-aplicada.repository.ts`, e o DTO do aluno é usado por dois services.

Recomendações:
- O pedido de que `daTurma`, `abertasPorQuestao` e `recusar` mostrem no nome que não conferem o vínculo foi recusado (seção "Recomendações sem aplicar" de `tasks/prd-correcao-e-atencao/8_task.md`). A defesa hoje depende só do comentário. Vale rever se aparecer um segundo caller fora do `ContestacaoService`.

## test-engineer · 2ª rodada · APROVADO · 2026-12-04 03:03:37 · `tasks/prd-correcao-e-atencao/8_task.md`

VEREDITO: APROVADO

Cenários exigidos: esta é a 2ª rodada. Audito só o diff desde a 1ª (`.processo/ordens/diff-8task-r2.txt`). A 1ª não exigiu correções. Dela ficaram em aberto duas recomendações minhas que viraram teste nesta rodada:
- o aluno transferido de turma depois de contestar;
- o professor que dá duas disciplinas na mesma turma.

Uma terceira recomendação, citar os nomes inteiros dos casos na tabela, também foi feita.

Cobertos:
- **Aluno transferido** (`apps/api/src/atividade/contestacao/recusa.int.test.ts:195`).
  - **O que o teste confere:** a contestação continua na lista da professora da turma onde a prova foi feita, com o mesmo id, o nome, e o estado `aberta`. Continua também na contagem do lote, a professora consegue recusá-la, e o aluno recebe `NAO_ENCONTRADO` ao abrir o diagnóstico da turma antiga.
  - **O bloco de mutação novo** junta a lista ao vínculo atual do aluno e deixa a lista vazia. A asserção `toMatchObject([...])` sobre o array falha por isso, que é o motivo certo.
  - **No `cenarios.md`,** a linha nova de RF4 diz que esse comportamento é o esperado.
- **Física e Química na mesma turma** (`recusa.int.test.ts:463`).
  - O vínculo de Física é criado primeiro, de propósito. Depois de encerrado só o de Química, o teste confere `NAO_ENCONTRADO` na lista e na recusa, e que a contestação continua `aberta` no banco.
  - Se a cláusula de disciplina do alcance sumisse, o vínculo de Física bastaria e o teste falharia. O teste é efetivo.
  - Não precisa de bloco de mutação novo, porque a tarefa não acrescentou cláusula: a de disciplina já existia.
- **Tabela de testes da tarefa:** as doze linhas citam agora o nome inteiro de cada caso. Conferi cada nome contra o `it(...)` correspondente e todos batem, inclusive o caso `correcao-e-atencao 8.0` do `acoes.test.ts:284`.
- **Seção "Mutações":** passou a 44 blocos, `--faltando` dá 0, e as três cláusulas sem bloco seguem com motivo escrito. O código de produção desta rodada só mudou comentários (o JSDoc de `consultaDaTurma` e de `consultaDasAbertas`). Nenhuma cláusula nova ficou sem bloco.
- **Os testes:** rodei `recusa.int.test.ts` e passaram os 23 casos (eram 21, mais os dois novos). Não há `.skip`, mock de coisa nossa nem IA.

Bloqueantes: nenhum.

Recomendações:
1. `recusa.int.test.ts:207`: o `NAO_ENCONTRADO` do diagnóstico não tem um caso de controle que mostre o aluno lendo algo pela turma nova. Hoje esse resultado sairia igual se o vínculo novo não funcionasse. Uma leitura da turma nova antes da asserção mostraria que o 404 vem do alcance pela turma atual.
2. A linha nova de RF4 no `tasks/prd-correcao-e-atencao/cenarios.md` diz que o aluno transferido "a recebe pelo arquivo do titular". Isso não tem asserção em `recusa.int.test.ts`, que é o teste citado na própria linha. Vale citar o teste do arquivo do titular que prova isso, ou dizer que a afirmação vem de regra anterior.

Arquivos relevantes:
- apps/api/src/atividade/contestacao/recusa.int.test.ts
- apps/api/src/atividade/contestacao/contestacao.repository.ts
- tasks/prd-correcao-e-atencao/8_task.md
- tasks/prd-correcao-e-atencao/cenarios.md
