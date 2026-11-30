# Achados das revisões — `tasks/prd-prova-no-papel/10_task.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## tenancy-guardian · 1ª rodada · APROVADO · 2026-11-30 03:04:18 · `tasks/prd-prova-no-papel/10_task.md`

VEREDITO: APROVADO

Tabelas verificadas: nenhuma tabela nova nem migration nesta tarefa. Conferi as tabelas que as consultas novas leem: `resposta_atividade`, `correcao`, `entrega`, `folha_resposta`, `versao_da_prova`, `atividade_aplicada`, `tentativa_atividade` e `saida_da_aba`. Todas já filtram por `escolaId` e, onde a tabela varia por período, por `anoLetivoId`.

Queries verificadas:
- `MinhaAtividadeRepository.anuladas` e `hasDiagnostico` (`apps/api/src/atividade/minha-atividade/minha-atividade.repository.ts:532-552`): as duas passam por `#minha`, que prende escola e ano do contexto, a aplicação e o `alunoId` da sessão.
- `#ordemDoCaderno` no service (`apps/api/src/atividade/minha-atividade/minha-atividade.service.ts:663-670`): chama `FolhasRepository.folhaAtiva` e `ordemDaVersao`, que prendem escola e ano do contexto. O `alunoId` vem de `requestSessao()`, não do cliente, e a chamada só acontece depois de `prova(id)`, que já conferiu que a prova é da turma do aluno (`#daMinhaTurma`).
- `SaidaDaAbaRepository.registrar` (`apps/api/src/atividade/minha-atividade/saida-da-aba.repository.ts:47-57`): o `exists` novo liga a tentativa à aplicação pela escola e pelo id, e só grava para `online_objetiva`.
- `list`, `prova` e `#paraGravar` só ganharam a coluna `modo` no select, e o escopo deles não mudou.
- O controller mudou só um comentário. Nenhum `escolaId` chega pelo corpo nem pela query string, e não há `@Unscoped()` no diff.
- Não há id novo, e nada da camada rede foi tocado.
- Nas recusas, a prova no papel responde `NAO_ENCONTRADO`, igual ao id inexistente. Os testes comparam o corpo do erro com o de um id inexistente, então a resposta não confirma que o registro existe. Os `InvariantException` saem como erro interno, sem dado.

Teste de isolamento: presente e efetivo. Está em `apps/api/src/atividade/prova-no-papel/prova-no-papel-aluno.int.test.ts:395`, no caso do aluno de outra turma, que cobre lista, `prova`, `tempo`, `meu-diagnostico` e as rotas mudas. Removi mentalmente cada cláusula de escopo e o teste quebra:
- Sem o `alunoId` em `hasDiagnostico`, quebra o caso da linha 344 (ausente e tentativa sem correção).
- Sem `#minha` em `anuladas`, quebra o caso da linha 363 (a colega sem anulada).
- Sem `atividade === undefined`, o caso da outra turma cai em `TypeError` e quebra.
- Sem o termo que liga a tentativa à aplicação em `SaidaDaAbaRepository`, quebra o caso da linha 405, porque o teste semeia antes uma prova online da mesma escola.

Bloqueantes: nenhum.

Recomendações:
- O arquivo novo não tem caso com aluno de outra escola nem de outro ano. O portão (`prova(id)` com `#daMinhaTurma`) já tem esse teste em `apps/api/src/atividade/atividade-isolamento.int.test.ts`. Mesmo assim, um caso com um id de prova no papel aprovada de outra escola, passando por `prova` e `meu-diagnostico`, deixaria o isolamento do ramo novo provado dentro do próprio módulo.
- `FolhasRepository.folhaAtiva` e `ordemDaVersao` não conferem o modo nem a turma da aplicação, e dependem de quem chama já ter feito isso. Hoje o único chamador do lado do aluno faz, mas vale uma linha no JSDoc de `#ordemDoCaderno` dizendo que ele só pode rodar depois de `prova(id)` e de `hasDiagnostico`.

## privacy-guardian · 1ª rodada · APROVADO · 2026-11-30 03:04:32 · `tasks/prd-prova-no-papel/10_task.md`

VEREDITO: APROVADO

A tarefa 10.0 não grava nenhum dado pessoal novo e não abre nenhum caminho de exposição. Não rodei a suíte; o veredito vem da leitura do diff e do teste novo.

**Campos pessoais tocados:** só leitura, do próprio aluno, de dados que já existem: a tentativa (`envio = 'papel'`), as respostas, a anulada de `resposta_atividade` e a versão da `folha_resposta`, que serve só para montar a ordem do caderno e não sai na resposta. Saem para o aluno três coisas novas: `modo` e `janela` em `GET prova`, que são da aplicação e não de pessoa, e `anulada: true` em `meu-diagnostico`, que é dele mesmo.

**Fora da tabela de dados do `docs/lgpd.md`:** nada. `folha_resposta`, `versao_da_prova` e a origem da resposta já estão nas linhas 62 e 63, desde a 1.0 e a 5.0.

**Autorização por objeto:** ok.
- `hasDiagnostico` e `anuladas` (`minha-atividade.repository.ts:367-387`) usam `#minha`: escola e ano do contexto, mais o aluno da sessão.
- `#ordemDoCaderno` (`minha-atividade.service.ts:231-237`) chama `folhaAtiva(id, requestSessao().usuarioId)`, com o aluno tirado da sessão e não da URL, depois de `prova(id)` conferir a turma.
- O `insert … select` de `SaidaDaAbaRepository` só grava para a aplicação `online_objetiva`, ligada à tentativa do aluno.
- Trocando o id, o aluno de outra turma recebe 404 em todas as rotas. O caso "aluno de outra turma da escola" prova isso.

**Não encontrado e sem permissão respondem igual:** sim. No papel, `comecar`, `tempo`, `respostas/:questao`, `enviar` e `saidas-da-aba` dão o mesmo `NAO_ENCONTRADO` antes do estado e da janela. A encerrada não vira `ATIVIDADE_ENCERRADA` e a janela de amanhã não vira `PROVA_FORA_DA_JANELA`. Até a aprovação, quem foi lido e quem faltou recebem a mesma resposta em `prova`, na lista e em `meu-diagnostico`, então nada revela ao aluno se a folha dele foi lida. A hora da leitura, que é do professor, não sai: `enviadaEm` vem nulo e `tempo.envio` vem `papel`.

**DTO de saída:** explícito e estrito no `shared`. `contracts.test.ts` ("prova-no-papel 10.0") e a varredura de caminhos no teste de integração recusam `versao`, `origem`, `registrada`, `folha` e `conferida` em `prova` e em `meu-diagnostico`.

**Logs:** limpos. O diff não acrescenta nenhum log, e as duas `InvariantException` novas têm mensagem fixa, sem id e sem conteúdo.

**Auditoria:** presente onde a regra exige, que aqui é em lugar nenhum. A única leitura nova é a do aluno sobre o próprio resultado. Não há leitura por coordenação ou rede, exportação, alteração de nota, de permissão nem aprovação de IA.

**Envio externo:** nenhum. A tarefa não passa por provedor de IA.

**Seed/fixture:** sintético ("Aluna Sintética Ana", "Aluno Sintético do 2ºC", "Prova sintética", UUIDs aleatórios).

**Pergunta de fechamento:** continua respondida. Não há campo novo, e a origem e a folha já entram no arquivo do titular pelas linhas 62 e 63 do `docs/lgpd.md`.

**Bloqueantes:** nenhum.

**Recomendações:**
1. Em `apps/api/src/atividade/minha-atividade/minha-atividade.service.ts:233`, quem escolhe o aluno é o service, ao passar `requestSessao().usuarioId` para `FolhasRepository.folhaAtiva`. Hoje está correto, mas um método só do aluno da sessão, como `minhaFolhaAtiva(aplicacaoId)`, deixaria essa escolha no repository, como pede a regra 10 item 3. Assim um chamador futuro não teria como passar outro aluno.
2. Para a 18.0, que é a tela: conferir na foto que "Prova no papel · dia" vem da `janela` e não mostra a hora da leitura nem a versão do caderno.

## conformidade-reviewer · 1ª rodada · APROVADO · 2026-11-30 03:04:41 · `tasks/prd-prova-no-papel/10_task.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum nesta tarefa. O diff só mexe em leitura do aluno e no `insert … select` de `saida_da_aba`. Não há escrita em `nota`, `correcao` nem `entrega`, e nenhum `lancadaPor` foi tocado. Todos com autor humano? sim, porque não há caminho novo.

Decisão autônoma sobre aluno: ausente. "Anulada conta como errada" é a regra que o professor já fixou na leitura e no lote (7.0). Esta tarefa só a mostra ao aluno, e não decide aprovação, reprovação nem encaminhamento.

Aprovação registrada: ok.
- **Como a tela do aluno abre:** na prova no papel, o aluno só lê alguma coisa depois que o lote passa por aprovação humana. A trava é `MinhaAtividadeRepository.hasDiagnostico` (`apps/api/src/atividade/minha-atividade/minha-atividade.repository.ts:379`): exige uma correção do aluno da sessão numa entrega com `estado = 'aprovada'`. É o mesmo critério que já valia para `comDiagnostico` e `diagnostico`.
- **Lote rejeitado:** como a condição é positiva (`= 'aprovada'`), o lote `rejeitado` (que tem justificativa obrigatória por check no banco) também mantém a prova fechada.
- **O que o teste prova:** o caso "encerrada com o lote pendente" confirma no banco que o lote está `pendente` e verifica `comecou: false` sem `questoes`.
- **Lote de outra prova:** o `beforeAll` deixa um lote aprovado em outra prova da mesma escola, o que prova que a aprovação de uma prova não abre a outra.
- **As respostas não mudam depois de encerrar:** a leitura, o lançamento e a reimpressão recusam a prova encerrada (`apps/api/src/atividade/prova-no-papel/prova-no-papel.service.ts:98,138,192`). Então o que o aluno lê depois da aprovação é o que o professor aprovou.

Supervisão do tutor: não se aplica. A tarefa não toca o tutor.

Saída da aba (D70, regra 70 item 7): fica mais restrita. `SaidaDaAbaRepository.registrar` (`apps/api/src/atividade/minha-atividade/saida-da-aba.repository.ts:47-57`) só grava para aplicação `online_objetiva`. O teste do repository prova que a aplicação no papel não grava chave nem soma, mesmo com tentativa e contexto certos. Isso cumpre "só durante avaliação online".

Autonomia declarada e visível: não se aplica, porque nenhum agente é alterado. A prova no papel não tem IA no caminho (D83).

Supervisão não é vigilância: ok. O aluno não recebe a hora da leitura da folha (`enviadaEm: null`, `iniciadaEm: null`). Esse é o momento em que o professor leu a folha, não um dado de comportamento do aluno.

D55 e D46 (discursiva e redação): não se aplicam, porque a tarefa é só sobre prova objetiva. Nenhum campo de nota proposta aparece. Os contratos novos (`modo`, `janela`, `anulada: true`) não trazem nota, conceito nem pontuação.

D45 e item 8 (medir o professor): não se aplicam. Nada mede o professor.

Bloqueantes: nenhum.

Recomendações:
1. O critério "lote do aluno aprovado" agora está escrito duas vezes: em SQL cru no `comDiagnostico` da lista (`minha-atividade.repository.ts:211`) e no builder em `hasDiagnostico` (`:379`). As duas cópias podem divergir com o tempo. Vale juntá-las numa expressão só, ou ter um teste que compare as duas nos três estados da entrega.
2. Um caso com o lote `rejeitado` (com justificativa) mostraria que a `prova` do papel continua fechada também nesse estado. Hoje isso decorre do `= 'aprovada'`, mas só o estado `pendente` está coberto por teste.
3. O valor de `correta: false` da anulada no `meu-diagnostico` é recalculado das respostas, e não vem da correção aprovada. Está coerente com a 7.0, mas vale a validação confirmar que o acerto por habilidade e o total que o aluno lê batem com o que o professor aprovou no lote.

## revisor-geral · 1ª rodada · APROVADO · 2026-11-30 03:04:52 · `tasks/prd-prova-no-papel/10_task.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok
Portão local: carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo)
Bloqueantes: nenhum

**Sobre escopo e aderência**
- As quatro subtarefas foram feitas. A tela do aluno (18.0) ficou de fora: na web, a tarefa só mexeu no leitor estrito e nas fixtures, para os campos `modo` e `janela`.
- As cinco divergências estão na `techspec.md`, no §7b, parágrafo "Como construído na 10.0", itens a a d. O que muda cenário, que são as divergências 2 e 4, também foi registrado no `cenarios.md`, nas linhas §4 e RF17. A 3 e a 5 são escolha de implementação sem cenário novo, e a mutação "numeração original no lugar da ordem do caderno" já cobre a 3.

**Recomendações**
1. A mesma recusa do papel está escrita de dois jeitos em `apps/api/src/atividade/minha-atividade/minha-atividade.service.ts`. No `comecar` (linha 262) ela usa a função `recusarComecarNoPapel` (linhas 84-86). Em `tempo`, `responder` e `send` (linhas 291, 308 e 327) é a condição `atividade.modo === 'papel_foto'` escrita direto. Vale escolher um dos dois, por exemplo uma função `mudaNoPapel(modo)` usada nas quatro rotas, ou a condição direto em todas.
2. Na mesma `minha-atividade.service.ts`, linhas 230-237, `#ordemDoCaderno` passa `requestSessao().usuarioId` como `alunoId` a `FolhasRepository.folhaAtiva`, que é um repository do lado do professor. O id vem da sessão, então o escopo está certo. Mas a regra 10, item 3, prefere que o repository tire o aluno do contexto, e não que o service o passe. Um método em `MinhaAtividadeRepository`, que já tem `#minha`, para "a ordem da versão da minha folha ativa" tiraria essa dependência entre módulos. Quem decide é o `tenancy-guardian`.
3. No `10_task.md`, alguns blocos de mutação trocam `atividade === undefined || atividade.modo === …` por `atividade.modo === …`. Esse código não passa no typecheck e só falha em execução, com `TypeError` para o aluno de outra turma. A mutação continua válida no Vitest, mas fica frágil se um dia as mutações passarem pelo typecheck.

## infra-guardian · 1ª rodada · APROVADO · 2026-11-30 03:04:58 · `tasks/prd-prova-no-papel/10_task.md`

VEREDITO: APROVADO
Caminho quente tocado: prova
Rate limit: ok
Fila e prioridade: ok
Concorrência: protegida
Índice e paginação: ok
Degradação de IA: não se aplica
Migration: não se aplica
Métrica e alerta: ok
Bloqueantes: nenhum
Recomendações:
- **Rollback separado.** A web nova exige `modo` (nos dois ramos) e `janela` (no `comecou: true`) em `provaAntesDeComecarResponseSchema` e `provaEmAndamentoResponseSchema` (`packages/shared/src/atividade/prova.ts`). Se a API voltar sozinha à versão anterior com a web nova no ar, o leitor tolerante (`aMesmaProvaSemOCampoAMais`, em `apps/web/src/api/atividades-do-aluno.ts:63`) não acha esses campos e recusa a prova online. Sugiro registrar no runbook que a API e a web voltam juntas, ou ler os dois campos como opcionais no lado da web. O sentido inverso está coberto: a web antiga descarta os campos novos.
- **Índice de `hasDiagnostico`.** A consulta (`apps/api/src/atividade/minha-atividade/minha-atividade.repository.ts:377`) usa `correcao_aluno_idx (escola_id, aluno_id, id)` e filtra `atividade_aplicada_id` depois. É o mesmo padrão de `diagnostico` e `comDiagnostico`, e o volume por aluno é de dezenas de linhas por ano, por isso não bloqueia. Se o `EXPLAIN` sob carga mostrar varredura, a correção é um índice `(escola_id, atividade_aplicada_id, aluno_id)`.

O que sustenta o veredito:
- **Sem custo novo na prova online.** O caminho online não ganhou consulta: `hasDiagnostico` e `#ordemDoCaderno` só rodam quando o modo é `papel_foto`, por causa do `&&`. O gargalo do cenário `carga:prova` não muda.
- **Sem escrita nova.** A única escrita alterada é a de `SaidaDaAbaRepository.registrar`, que ganhou um `exists` pela chave primária da aplicação e continua com `onConflictDoNothing`. Não há "busca, verifica, grava" novo.
- **Leituras novas com índice que começa pela escola.** `anuladas` usa `resposta_atividade_uma_por_questao`, `folhaAtiva` usa `folha_resposta_uma_ativa_por_aluno` e `ordemDaVersao` usa `versao_da_prova_numero_unico`. O aluno vem sempre da sessão.
- **Rotas, limite e métrica.** Nenhuma rota nova, então o limite geral por usuário e por escola e as métricas HTTP de hoje continuam cobrindo.
- **Testes.** Rodei `prova-no-papel-aluno.int.test.ts` e `prova-online-aluno.int.test.ts`: 56 de 56 passaram. Nenhum chama provedor de IA.

## test-engineer · 1ª rodada · APROVADO · 2026-11-30 03:06:01 · `tasks/prd-prova-no-papel/10_task.md`

VEREDITO: APROVADO

**Cenários exigidos:**
- **Antes da aprovação, com a prova aberta e com a prova encerrada e o lote pendente:** a rota `prova` responde como prova não começada, com `modo` e `janela`. Vale para o aluno lido e para o ausente.
- **Rotas mudas:** `comecar`, `tempo`, `respostas/:questao`, `enviar` e `saidas-da-aba` respondem `NAO_ENCONTRADO` antes e depois da aprovação, para o aluno lido e para o ausente, sem gravar nem contar nada. O `comecar` é recusado pelo serviço, e não pelo gatilho do banco nem por `PROVA_FORA_DA_JANELA`.
- **A lista do aluno:**
  - antes da aprovação: `respondidas` 0, sem `enviadaEm`, `para_fazer` na aberta e `encerrada` na encerrada;
  - depois: `com_diagnostico` para o lido e `encerrada` para o ausente.
- **Aprovado:**
  - `prova` vem na ordem do caderno do aluno, nas questões e nas alternativas, inclusive com duas versões;
  - `respostas` traz só a letra, mesmo com letra, branco e anulada no mesmo aluno;
  - nenhum campo de versão, origem ou folha;
  - `tempo.envio` é `papel`, sem hora de envio.
- **Ausentes depois da aprovação:** o aluno sem leitura e o aluno com tentativa mas sem correção no lote aprovado veem a prova como não começada.
- **`meu-diagnostico`:**
  - a anulada vem `anulada: true` e errada, e o branco fica sem a chave;
  - a colega sem anulada não recebe a chave;
  - sem versão, origem nem ordem do caderno;
  - antes da aprovação, e para o ausente, responde como o id inexistente.
- **A prova online continua como era:** `modo`, `janela` e a situação `enviada` na lista.
- **Isolamento:**
  - entre turmas da mesma escola;
  - entre alunos: a anulada de uma aluna não aparece na colega, e a correção de outra aluna não abre a prova de quem não tem correção;
  - a aprovação de outra prova da escola não abre a prova pendente.
- **Barreira no repository:** `SaidaDaAbaRepository` só grava para a aplicação `online_objetiva`.
- **Concorrência:** nenhuma operação nova acontece duas vezes ao mesmo tempo. As rotas que gravam são recusadas, e as novas só leem.

**Cobertos:** todos os cenários acima. Cada linha da tabela "Testes que provam a regra" tem o seu caso, citado pelo nome em `apps/api/src/atividade/prova-no-papel/prova-no-papel-aluno.int.test.ts` ou em `apps/api/test/contracts.test.ts` (`prova-no-papel 10.0`). Rodei o arquivo novo: 30 de 30 passaram, em 9,35 s.

O que conferi:
- **As 39 mutações batem com o `git diff`, cláusula por cláusula.** Cada bloco cai num caso que chega à cláusula, e nenhum fica vermelho pelo motivo errado. Três exemplos:
  - O termo `eq(entrega.id, correcao.entregaId)` é distinguido pelo lote aprovado que o `beforeAll` cria na escola.
  - O `#minha` de `hasDiagnostico` é distinguido pela tentativa da Eva sem correção.
  - O `#minha` de `anuladas` é distinguido pela colega Bia, porque a Ana também tem a questão 4 anulada na prova do `beforeAll`.
- **As duas linhas de guarda deixadas sem bloco têm motivo aceitável.** Nenhum dado que o produto cria chega a elas: a reimpressão mantém a versão e não acontece depois de encerrar (`prova-no-papel.service.ts:89-97`).
- **A divergência 5 se sustenta.** Sem cláusula de modo no service, `registrarSaida` (`minha-atividade.service.ts:356-358`) já recusa a tentativa enviada e a aplicação encerrada. Por isso o caso de `saidas-da-aba` em `it.each` nunca distinguiria a regra, e a prova dela é o teste direto do repository, que tem as suas mutações.
- **Duas coisas que poderiam deixar o teste instável, e não deixam:**
  - A distribuição das versões é em rodízio (`distribuicao.ts:23`), então o caso das duas versões sempre tem aluno nas duas.
  - As janelas ficam longe da borda, com folga de 5 e de 90 minutos, então nenhum prazo depende de a máquina estar folgada.
- **Nada proibido.** Não há `.skip`, teste comentado, mock de coisa nossa nem chamada a provedor de IA.

**Bloqueantes:** nenhum.

**Recomendações:**
1. **Caso com aluno da escola B na prova no papel** (`prova`, `tempo` e `meu-diagnostico`), no `describe` "o isolamento e o repository" do arquivo novo. As consultas novas só rodam depois do alcance que já existe e usam `#minha`, que tira escola e ano da sessão, então hoje o isolamento entre escolas é herdado e não está provado neste arquivo.
2. **Caso de lote rejeitado.** A cláusula `entrega.estado = 'aprovada'` está provada só com o lote pendente; um caso em que o professor rejeita o lote e a prova continua como não começada fecha o terceiro estado.
3. **Asserção direta do `iniciadaEm` da tentativa do papel.** Em `prova-no-papel-aluno.int.test.ts:238`, a remoção de `iniciadaEm: null` só é percebida pela `situacao`. Afirmar no próprio caso que a tentativa lida tem `iniciada_em` preenchido, pelo `rastro`, deixa explícito por que a mutação fica vermelha.
4. **Filtro redundante.** Em `prova-no-papel-aluno.int.test.ts:293`, `registrada` já está em `SEM_VERSAO_NEM_ORIGEM` (linha 149). O filtro da linha 293 só acrescenta `anulada` e pode ser reduzido a isso.

## tenancy-guardian · 2ª rodada · APROVADO · 2026-11-30 03:32:44 · `tasks/prd-prova-no-papel/10_task.md`

VEREDITO: APROVADO

Tabelas verificadas: nenhuma tabela nova nem migration nesta rodada. O diff desde a 1ª rodada só toca o service, o teste de integração, o `TODO.md` e o documento da tarefa.

Queries verificadas:
- `apps/api/src/atividade/minha-atividade/minha-atividade.service.ts:84-86, 263, 293, 311, 331`: a recusa do papel virou uma função só, `recusarNoPapel(modo)`, usada nas quatro rotas mudas. A guarda `atividade === undefined` continua antes dela, e a ordem é a mesma de antes: primeiro o alcance, depois o modo, depois o estado. A resposta continua `NAO_ENCONTRADO`, igual à de um id inexistente. O escopo de `leitura`, `lockParaGravar` e `prova` não mudou.
- `minha-atividade.service.ts:229`: o JSDoc de `#ordemDoCaderno` diz que ele só roda depois de `prova(id)` e de `hasDiagnostico`, e isso bate com o único chamador (linhas 208 e 221). Nada de escopo mudou.
- Nenhum `escolaId` entra pelo corpo ou pela query string. Não há `@Unscoped()`, id novo nem consulta da camada rede.

Teste de isolamento: presente e efetivo.
- O caso novo, "aluno de outra escola", em `apps/api/src/atividade/prova-no-papel/prova-no-papel-aluno.int.test.ts:430-440`, usa um aluno de uma segunda escola criada no `beforeAll` (linhas 167-169) e uma prova no papel com lote aprovado na escola `a`. Ele confere que a prova não aparece na lista. Confere também que `prova` responde igual a um id inexistente (linha 435) e que `tempo`, `meu-diagnostico` e as cinco rotas mudas respondem `NAO_ENCONTRADO`. Por último, confere que nada foi gravado para esse aluno.
- O caso "lote rejeitado" (linhas 257-270) confere no banco que o estado é `rejeitada`. Se a cláusula `entrega.estado = 'aprovada'` de `hasDiagnostico` virasse "qualquer estado", a `prova` sairia com `comecou: true` e o caso ficaria vermelho.
- As seis correções pedidas na ordem `10_task-r1.md` foram feitas: o caso de outra escola, o de lote rejeitado, a asserção do `iniciada_em`, o filtro reduzido a `anulada`, a função única de recusa e a precondição no JSDoc.

Bloqueantes: nenhum.

Recomendações:
- O caso de outra escola é defesa em profundidade, e não prova a cláusula `escolaId` sozinha. A turma do aluno da escola B é de outra escola, então a checagem de turma (`#daMinhaTurma`) já barra o acesso mesmo sem a cláusula de escola. A cláusula de escola isolada continua provada em `apps/api/src/atividade/atividade-isolamento.int.test.ts`. Se quiser prová-la aqui, a armadilha está no setup: a sessão do aluno de B teria de apontar para a turma de A, e só a escola diferente deveria barrar.
- A última asserção do caso, em `prova-no-papel-aluno.int.test.ts:439`, só pega gravação vinda das rotas mudas desse mesmo caso. Ela só tem valor porque o `comecar` criaria uma tentativa se a recusa falhasse. Vale um comentário dizendo isso.

## privacy-guardian · 2ª rodada · APROVADO · 2026-11-30 03:33:22 · `tasks/prd-prova-no-papel/10_task.md`

VEREDITO: APROVADO

Esta é a 2ª rodada. Auditei só o diff entre `8b07dff` e a árvore `40dc38d`, que bate com o checkout. O teste novo, que ainda não está no git, é idêntico ao da árvore. A rodada anterior não pediu correções. Os seis itens da ordem `.processo/ordens/10_task-r1.md` foram aplicados.

Campos pessoais tocados: nenhum novo. O diff mexe em código do service, no teste e no `TODO.md`. Não há migration, DTO nem campo novo.

Fora da tabela de dados do docs/lgpd.md: nenhum.

Autorização por objeto: ok.
- A troca para `recusarNoPapel(modo)` em `tempo`, `responder` e `send` mantém a mesma ordem de antes: primeiro o alcance, que dá `NAO_ENCONTRADO` quando a prova não existe, e depois o modo. O comportamento não muda (`apps/api/src/atividade/minha-atividade/minha-atividade.service.ts:84,263,293,311,331`).
- O isolamento entre escolas agora tem prova no próprio módulo. Um aluno da escola B recebe a mesma resposta da prova inexistente em `prova`, `tempo`, `meu-diagnostico` e nas cinco rotas mudas, e nada é gravado em `tentativa_atividade`, `resposta_atividade` nem `saida_da_aba` (`apps/api/src/atividade/prova-no-papel/prova-no-papel-aluno.int.test.ts:430-441`).
- Com o lote rejeitado, o aluno não lê nada: `prova` responde como a não começada e sem `questoes`, e `meu-diagnostico` responde 404. Antes, só o lote pendente estava coberto (mesmo arquivo, `:257-272`).
- O JSDoc de `#ordemDoCaderno` agora escreve a precondição de que ele só roda depois de `prova(id)` e de `hasDiagnostico` (`minha-atividade.service.ts:229`).

Logs: limpos. O diff não acrescenta nenhum log.

Auditoria: presente. Nenhuma ação nova pede registro, e a rejeição do lote no teste passa pela rota que já existe.

Envio externo: nenhum.

Seed/fixture: sintético. Os nomes novos seguem o padrão "Aluno Sintético da Escola B" (`prova-no-papel-aluno.int.test.ts:169`).

Bloqueantes: nenhum.

Recomendações:
- Uma recomendação minha da 1ª rodada não chegou ao destino que lhe foi dado. A tabela "Recomendações sem aplicar" (`tasks/prd-prova-no-papel/10_task.md:406`) manda para `tasks/prd-prova-no-papel/18_task.md` a conferência, na foto, de que "Prova no papel · dia" vem da `janela` e não mostra a hora da leitura nem a versão do caderno. A 18_task.md ainda não tem esse item; ela só cita a 10.0 como dependência e como "As rotas do aluno". Falta acrescentar essa conferência à 18.0 para ela não se perder.
- A outra recomendação minha da 1ª rodada, um método `minhaFolhaAtiva` em `MinhaAtividadeRepository`, foi recusada com motivo: o escopo vem de `requestSessao()`, e o JSDoc novo registra a precondição. Aceito a recusa e não reabro.

## conformidade-reviewer · 2ª rodada · APROVADO · 2026-11-30 03:33:34 · `tasks/prd-prova-no-papel/10_task.md`

VEREDITO: APROVADO

Esta rodada conferiu só o diff `8b07dff6..40dc38d6` e o que ele afeta. As seis recomendações de `.processo/ordens/10_task-r1.md` foram aplicadas, nenhuma muda comportamento, e duas delas reforçam a regra 70.

Caminhos de escrita em Nota: o diff não cria nem altera nenhum. Ele mexe só nas rotas do aluno, que continuam recusando o papel antes de gravar qualquer coisa. Todos com autor humano: sim, sem mudança desde a 1ª rodada.
Decisão autônoma sobre aluno: ausente.
Aprovação registrada: ok. O lote rejeitado, com justificativa, agora tem teste próprio: `apps/api/src/atividade/prova-no-papel/prova-no-papel-aluno.int.test.ts:257` (`encerrada com o lote rejeitado`). O teste confere:
- que a rejeição passa por `/v1/entregas/:id/decidir` com `justificativa` (`apps/api/test/atividade.fixture.ts:134`);
- que o lote fica `rejeitada` no banco;
- que `prova` continua como a não começada, sem `questoes`;
- que a lista mostra `encerrada`;
- que `meu-diagnostico` responde como o id que não existe.

Com isso os três estados do lote estão cobertos, e nada da correção por IA chega ao aluno sem a aprovação do professor (regra 70, item 3).
Supervisão do tutor: ok. O diff não toca o tutor.
Autonomia declarada e visível: sim. O diff não toca a autonomia nem a governança.

Bloqueantes: nenhum.

O que conferi no diff:
- `apps/api/src/atividade/minha-atividade/minha-atividade.service.ts:84-86`: `recusarNoPapel` agora é usada em `comecar`, `tempo`, `responder` e `send`. O `undefined` passou a ser conferido antes, numa linha própria. O comportamento é o mesmo, e a recusa continua vindo antes do estado, então a prova encerrada no papel não vira `ATIVIDADE_ENCERRADA`. Os blocos de mutação de `tasks/prd-prova-no-papel/10_task.md` foram atualizados junto.
- O JSDoc de `#ordemDoCaderno` agora diz que ele só roda depois de `prova(id)` e de `hasDiagnostico`. Isso é documentação; a ordem real no único chamador não mudou.
- No filtro da varredura do DTO, `/anulada|registrada/` virou `/anulada/` (`prova-no-papel-aluno.int.test.ts:318`). A proibição de origem não ficou mais fraca: `registrada` continua em `SEM_VERSAO_NEM_ORIGEM` (linha 150), aplicado na linha 317.
- A asserção nova de `iniciada_em` com `envio: 'papel'` explica por que `iniciadaEm: null` na lista é o que mantém a `situacao` em `para_fazer`. O teste novo de isolamento com um aluno da escola B (linha 430) cobre `prova`, `tempo`, `meu-diagnostico` e as rotas mudas, e confere que nada foi gravado. Esse teste é da regra 10, mas também mostra que a prova aprovada não aparece para o aluno de outra escola.
- As três entradas novas do `TODO.md` são de organização, rollback e índice, sem efeito na regra 70.

Recomendações:
- A da 1ª rodada continua aberta no `TODO.md`: o critério "lote do aluno aprovado" está escrito duas vezes, em `comDiagnostico` e em `hasDiagnostico`. Ele já está coberto nos três estados para `hasDiagnostico`, mas não para `comDiagnostico`. Quando as duas cópias forem juntadas, vale levar o caso do lote rejeitado também para a lista da prova online.

## infra-guardian · 2ª rodada · APROVADO · 2026-11-30 03:33:51 · `tasks/prd-prova-no-papel/10_task.md`

VEREDITO: APROVADO
Caminho quente tocado: prova
Rate limit: ok
Fila e prioridade: ok
Concorrência: protegida
Índice e paginação: ok
Degradação de IA: não se aplica
Migration: não se aplica
Métrica e alerta: ok
Bloqueantes: nenhum
Recomendações:
- O item "Índice `(escola_id, atividade_aplicada_id, aluno_id)` para `hasDiagnostico`" continua só no `TODO.md`. Antes do piloto, rodar o `EXPLAIN` de `hasDiagnostico` com volume de produção e anexá-lo ao teste de carga da prova (`TODO.md`, bloco "Da prova no papel (F6b), tarefa 10.0").
- Rollback separado da web e da API (`provaSemOTempo` com leitor estrito): este item vai para `docs/runbook.md` antes do primeiro deploy da F6b na `main`, e não deve ficar só no `TODO.md`.

O que conferi nesta rodada:
- **Item 5 da ordem (`apps/api/src/atividade/minha-atividade/minha-atividade.service.ts`, linhas 84-86, 262, 291-293, 308-310, 328-330).** A troca para `recusarNoPapel` não muda o comportamento. `responder` e `send` continuam travando a aplicação com `lockParaGravar` antes da recusa. A ordem continua inexistente, depois papel, depois estado, e `tempo` continua só lendo, sem trava. Não entrou consulta nova nem trava nova no caminho quente.
- **Item 6.** É só JSDoc, sem efeito em execução.
- **Itens 1 a 4.** Os testes novos e os ajustados em `apps/api/src/atividade/prova-no-papel/prova-no-papel-aluno.int.test.ts` são de integração e usam fixtures sem provedor de modelo (`montarEscolaComAssistente` não toca em LLM). Nenhum teste chama provedor pago. O arquivo que está no working tree é igual ao do commit `40dc38d`.
- **`TODO.md`.** Recebeu as três recomendações da 1ª rodada, cada uma com dono.

## test-engineer · 2ª rodada · APROVADO · 2026-11-30 03:34:33 · `tasks/prd-prova-no-papel/10_task.md`

VEREDITO: APROVADO

Cenários exigidos: as quatro recomendações da 1ª rodada, que a Mesa mandou aplicar (`.processo/ordens/10_task-r1.md`, itens 1 a 4). São estas:
- aluno de outra escola na prova no papel aprovada;
- lote rejeitado, o terceiro estado do lote;
- asserção direta do `iniciada_em`;
- o filtro repetido na varredura do DTO.

Também conferi o que a troca para `recusarNoPapel` (item 5) muda nos blocos de mutação. A rodada anterior não exigiu nenhuma correção.

Cobertos:
- **Item 1, outra escola.** O caso `aluno de outra escola` (`apps/api/src/atividade/prova-no-papel/prova-no-papel-aluno.int.test.ts:430`) primeiro confirma que a aluna da escola `a` vê a prova. Depois mostra que ela não aparece na lista do aluno da escola B. `prova` responde igual ao id inexistente (o que pede a regra 10, item 6). `tempo`, `meu-diagnostico` e as cinco rotas mudas respondem `NAO_ENCONTRADO`. O `rastro` do aluno da escola B termina vazio. O caso está na tabela de testes do documento (linha 65), pelo nome.
- **Item 2, lote rejeitado.** O caso `encerrada com o lote rejeitado` (`:257`) rejeita o lote pela rota e confere no banco que o lote está `rejeitada`. Depois mostra três coisas: `prova` responde `comecou: false` e não traz `questoes`, a lista diz `encerrada` e `meu-diagnostico` responde como o id inexistente. Se `eq(entrega.estado, 'aprovada')` sair de `hasDiagnostico` ou de `comDiagnostico`, o lote rejeitado passa a contar como aprovado e o caso fica vermelho. Está na tabela (linha 66).
- **Item 3, `iniciada_em`.** O caso agora afirma, pelo `rastro`, que a tentativa do papel tem `envio: 'papel'` e `iniciada_em` preenchido (`:245-247`). Isso deixa escrito por que tirar `iniciadaEm: null` da lista deixa a `situacao` vermelha.
- **Item 4, filtro repetido.** O filtro da varredura ficou só com `/anulada/i` (`:318`). `registrada` continua coberto por `SEM_VERSAO_NEM_ORIGEM` (`:150`).
- **Item 5 nos blocos de mutação.** Os blocos de `comecar`, `tempo`, `respostas/:questao` e `enviar` (`tasks/prd-prova-no-papel/10_task.md:195-242`) agora citam `recusarNoPapel(...)`, e há um bloco que esvazia a própria função (`:201-207`). A linha `atividade === undefined` voltou a ser a que existia antes da tarefa e não precisa de bloco. O documento declara `--faltando: 0 linhas (36 blocos)`.
- **Não há** `.skip`, `.only`, teste comentado nem mock que esconda a regra no arquivo. A tarefa não chama IA.
- **Rodei o arquivo** (`npx vitest run --project integracao …/prova-no-papel-aluno.int.test.ts`): 32 casos passaram.

Bloqueantes: nenhum.

Recomendações:
- O caso da escola B prova que a escola `a` não vaza para a B. Mas o aluno da escola B também está fora da turma da prova, então o caso não separa o filtro de escola do filtro de turma dentro de `#minha`, que já existia antes da tarefa. O caso de fato protege o comportamento. Um aluno da escola B com o mesmo `turmaId` não é montável, porque o id é UUID, então não há o que mudar nesta tarefa. Fica registrado para quem for mexer em `#minha`.

## revisor-geral · 2ª rodada · APROVADO · 2026-11-30 03:34:41 · `tasks/prd-prova-no-papel/10_task.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok. Nada mudou de arquitetura nesta rodada. As três divergências da 1ª rodada continuam como estavam, registradas em `techspec.md` §7b e em `cenarios.md`.
Portão local: carimbo válido. O `conferir` passou para o código atual, com typecheck, lint, segredo, dependências, unidade e alvo.
Bloqueantes: nenhum.

Os seis itens da ordem `.processo/ordens/10_task-r1.md` foram feitos.

1. **Aluno de outra escola.** `prova-no-papel-aluno.int.test.ts:430-440` monta a escola B e testa `prova`, `tempo` e `meu-diagnostico`. Testa também as cinco rotas mudas, a ausência na lista e a igualdade com a resposta do id inexistente.
2. **Lote rejeitado.** O caso está em `:257-272`. Ele confere no banco que o estado é `rejeitada`, que `prova` sai como não começada e sem `questoes`, que a lista lê `encerrada` e que `meu-diagnostico` responde `NAO_ENCONTRADO`.
3. **`iniciada_em`.** `:245-247` afirma direto, pelo `rastro`, que a tentativa do papel tem `iniciada_em` preenchido. O comentário diz por que a `situacao` depende de `iniciadaEm: null`.
4. **Filtro repetido.** `:318` ficou só com `/anulada/i`.
5. **Recusa em um jeito só.** `minha-atividade.service.ts:84-86` virou `recusarNoPapel(modo)`, usada nas quatro rotas (`:263`, `:293`, `:311`, `:331`). Em `tempo`, `responder` e `send`, a guarda `atividade === undefined` voltou a ficar separada e vem antes da recusa. Os blocos de mutação de `10_task.md:195-242` foram reescritos para a linha nova e acompanham o código atual.
6. **JSDoc de `#ordemDoCaderno`.** `minha-atividade.service.ts:229` escreve a precondição: antes dele, `prova(id)` prende a atividade à turma e ao ano do aluno, e `hasDiagnostico` confere o lote aprovado.

A tabela "Sem aplicar" foi copiada para "Recomendações sem aplicar" (`10_task.md:396-406`). A linha do revisor-geral foi atualizada: ficou superada pelo item 5. Os três itens que iam para o `TODO.md` estão lá, com dono.

Recomendações:
- `prova-no-papel-aluno.int.test.ts:439`: `rastro(id, deB)` igual a vazio é verdade de saída, porque a escola B nunca teve tentativa naquela prova. Para provar que nada foi gravado pelas rotas mudas, compare com o `rastro` de antes das chamadas, como fazem os casos de `it.each`.
- `minha-atividade.service.ts:83`: o JSDoc de `recusarNoPapel` lista as quatro rotas que a usam. Vale dizer, em meia linha, que `saidas-da-aba` fica muda por outro caminho, o filtro de `modo` em `SaidaDaAbaRepository`. Assim ninguém acha que a quinta rota foi esquecida.

Arquivos auditados:
- `apps/api/src/atividade/minha-atividade/minha-atividade.service.ts`
- `apps/api/src/atividade/prova-no-papel/prova-no-papel-aluno.int.test.ts`
- `tasks/prd-prova-no-papel/10_task.md`
- `TODO.md`
