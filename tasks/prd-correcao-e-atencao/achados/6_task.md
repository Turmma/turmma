# Achados das revisões — `tasks/prd-correcao-e-atencao/6_task.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## tenancy-guardian · 1ª rodada · APROVADO · 2026-12-02 05:00:36 · `tasks/prd-correcao-e-atencao/6_task.md`

VEREDITO: APROVADO

**Tabelas verificadas:** esta tarefa não cria nenhuma tabela nova. Conferi as tabelas que ela lê ou escreve: `gabarito_corrigido` (escreve, com `escolaId`, `anoLetivoId` e autor tirados do contexto), `contestacao_de_questao` (atualiza), `atividade_aplicada`, `artefato`, `turma`, `usuario` e `vinculo`. Todas têm `escolaId`, e as que variam por período têm `anoLetivoId`. Os ids são UUID: as rotas usam `IdPipe` e o contrato de saída usa `z.uuid()`.

**Queries verificadas:** todas as de `apps/api/src/atividade/gabarito/gabarito.repository.ts`.
- Nove delas filtram por escola e ano da sessão: `aplicacaoNoAlcance`, `#artefato` (usada por `conteudoDoArtefato` e `lockArtefato`), `correcoes`, `consultaDasAplicacoes`, `aplicacoesNaTela`, `lock`, `save`, `aceitarAbertas` e `#abertas` (usada por `abertasPorAlternativa` e `abertasPorTurma`). Os dois valores vêm de `requireEscolaId()` e `requireAnoEmCurso()`.
- `aplicacaoNoAlcance` também exige vínculo confirmado do usuário da sessão na turma e na disciplina (`comVinculoConfirmadoDoProfessor`).
- Também conferi o que a tarefa chama em outros arquivos: `corrigirLote` e `GabaritoRepository.registrosDaAplicacao` em `packages/core`, ambos com escopo pela sessão.
- O corpo da requisição é estrito e só aceita `{questao, alternativa}`. Nenhum endpoint recebe `escolaId` nem `anoLetivoId` do cliente.
- Não há `@Unscoped()`.
- Na matriz de permissão, a rede tem `gabarito: nunca` e só a célula do professor é `turma_vinculada`. A camada rede não alcança dado individual por estas rotas.

**Teste de isolamento:** presente e efetivo, em `apps/api/src/atividade/gabarito/gabarito.int.test.ts`.
- **Linhas 368 a 377:** a professora da escola B recebe exatamente a mesma resposta que um id inexistente. Vale com a alternativa que já é a efetiva (que, para quem alcança, daria `GABARITO_JA_E_ESTE`) e com uma questão que a atividade não tem (que daria `ENTRADA_INVALIDA`), e nada é gravado. Isso prova que o alcance é conferido antes do valor e que o erro não revela que o dado existe.
- **Linhas 379 a 397:** recebem `NAO_ENCONTRADO` o professor com vínculo encerrado, o de vínculo pendente, o de outra disciplina, a coordenação e o aluno.
- **Linhas 414 a 460:** cada método do repository é chamado com a escola trocada e depois com o ano trocado, e nada é achado nem alterado. No contexto da escola dona, as mesmas leituras acham o dado.
- **Teste mental:** se a cláusula de escola sair de `aplicacaoNoAlcance`, o vínculo da professora A continua valendo e a linha volta, então o caso da linha 441 quebra. Essas cláusulas também aparecem como blocos de mutação no `6_task.md`.

**Bloqueantes:** nenhum.

**Recomendações:**
1. `gabarito.service.ts:74`: a consulta da suspensão roda antes do alcance. Se essa consulta falhar, quem está fora do alcance recebe `IA_INDISPONIVEL` em vez de `NAO_ENCONTRADO`. Não vaza a existência do dado, porque o resultado não depende do id. Mesmo assim, a ordem "alcance antes de tudo" ficaria mais limpa se o alcance fosse conferido primeiro.
2. `gabarito.repository.ts:62-63` e `gabarito.service.ts:86-99`: a professora escreve lote e aceita contestações em turmas da mesma escola onde não tem vínculo. Isso segue o PRD §6 e está documentado. Vale citar essa exceção ao item 4 da regra 10 no `techspec.md` §5, para que a próxima auditoria não a leia como furo.

## conformidade-reviewer · 1ª rodada · APROVADO · 2026-12-02 05:01:01 · `tasks/prd-correcao-e-atencao/6_task.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: o resultado que vale para o aluno é o lote de correção aprovado. Esta tarefa não grava nenhum lote aprovado. Ela grava ou recalcula lotes **pendentes**, pelo `corrigirLote`, que é o mesmo miolo do encerrar. Pelo `POST …/gabarito` saem três escritas: `gabarito_corrigido.corrigido_por`, `contestacao_de_questao.decidida_por` e o autor da auditoria. As três vêm de `requestSessao().usuarioId`, nunca de um parâmetro. O único lote aprovado do diff está no caso `a medida` do teste, e leva `decidida_por` e a `validacao_do_lote` (D56). Todos com autor humano? sim.

Decisão autônoma sobre aluno: ausente. Corrigir o gabarito é ato do professor, sem modelo. Toda recorreção nasce pendente; o aprovado anterior continua valendo até um professor aprovar o novo. O caso `› a auditoria gabarito.corrigido diz quem` prova o `substitui_id` e o elo `lote.aprovado` com `substituiu`.

Aprovação registrada: ok.
- O lote recorrigido continua passando pela aprovação com validação registrada (D56), entregue na 4.0 e na 5.0.
- A contestação aceita fica ligada à correção, com autor e data (`gabarito.repository.ts:173`).
- As contestações de outra alternativa ficam abertas, para a recusa com justificativa (8.0).
- A exceção do tutor não aparece aqui.

Supervisão do tutor: não se aplica a esta tarefa.

Autonomia declarada e visível: sim, sem mudança. A função continua sendo `correcao_de_objetiva`. A suspensão dela agora é respeitada também na correção do gabarito: suspensa, nada é recorrigido e a resposta é `esperando_a_funcao`. Se a consulta da suspensão falhar, ela não vira "ativa": sobe como `IA_INDISPONIVEL` (`funcao-suspension-check.ts:19-27`, com teste próprio).

Auditoria: responde. O `gabarito.corrigido` grava o autor, o antes, o depois, as aplicações recorrigidas e as contestações aceitas, só com ids (`acoes.ts:917-927`). Na mesma transação vem o elo até o `lote.aprovado` do substituto. O teste cobre a ordem temporal da cadeia.

Supervisão não é vigilância e medida do professor (D45, D64): ok.
- As métricas `correcao.gabarito.duracao` e `correcao.gabarito.recorrigidas`, e os painéis do Grafana, só têm `escola_id` como rótulo.
- Não há rótulo de professor nem ranking.
- As turmas sem vínculo aparecem só como contagem por turma.

Discursiva e redação (D46, D55): nada tocado. A tarefa só mexe no gabarito de objetiva, e nenhum campo novo guarda nota ou sugestão de nota.

Bloqueantes: nenhum.

Recomendações:
1. `gabarito.service.ts:126`: o desfecho `ja_no_gabarito` responde `recorrigida` sem ter escrito lote. A tela da 10.0 não deve dizer ao professor que há um lote novo para aprovar nessa aplicação, porque o aprovado atual já está no gabarito que vale. Vale um texto próprio na tela, ou um campo no contrato numa revisão futura.
2. Com a função suspensa, a contestação é aceita (`gabarito.int.test.ts:165`), mas o resultado do aluno não muda até a função voltar e alguém encerrar de novo. A tela do aluno (7.0 e 10.0) deve mostrar "aceita, aguardando nova aprovação", e não dar a entender que o resultado já mudou.
3. A professora de uma turma aceita contestações de turmas em que não tem vínculo (`aceitarAbertas` recebe todas as aplicações travadas). Isso segue o PRD (RF4, §6) e tem autor humano. Convém o `docs/lgpd.md` ou a AIA da correção de objetiva registrarem que `decidida_por` pode ser professor sem vínculo naquela turma, para a explicação ao aluno (art. 20).

Arquivos lidos:
- apps/api/src/atividade/gabarito/gabarito.service.ts
- apps/api/src/atividade/gabarito/gabarito.repository.ts
- apps/api/src/atividade/gabarito/gabarito.int.test.ts
- apps/api/src/ia/funcao-suspension-check.ts
- packages/core/src/atividade/encerramento.ts
- packages/core/src/auditoria/acoes.ts

## privacy-guardian · 1ª rodada · APROVADO · 2026-12-02 05:01:09 · `tasks/prd-correcao-e-atencao/6_task.md`

VEREDITO: APROVADO

**Campos pessoais tocados:** a tarefa não cria campo nem migration. Ela usa o que a 1.0 já criou:
- `gabarito_corrigido`: quem corrigiu e quando.
- `contestacao_de_questao`: passa para `aceita`, com `decidida_por`, `decidida_em` e `gabarito_corrigido_id`.

Na saída, o `GET …/gabarito` mostra `corrigidoPor.nome`, o nome do professor que corrigiu, e ganha `turmaNome`. Nome de turma não é dado de pessoa.

**Fora da tabela de dados do docs/lgpd.md:** nada. As duas tabelas estão em `docs/lgpd.md:65` e `docs/lgpd.md:101`, com finalidade e retenção. A linha 101 já diz que o nome do autor e a hora aparecem ao professor da turma. O arquivo do titular já cobre as duas tabelas (`packages/core/src/titular/leitura-do-titular.ts:378-391`): a correção é ato do professor e sai sem `corrigido_por`; a contestação sai sem `decidida_por`.

**Autorização por objeto:** ok.
- O `:id` passa por `aplicacaoNoAlcance` (`apps/api/src/atividade/gabarito/gabarito.repository.ts:70-84`), que confere escola e ano do contexto e o vínculo confirmado na turma e na disciplina. Essa conferência vem antes de olhar a questão e a alternativa.
- O `POST` responde `NAO_ENCONTRADO` igual para o id inexistente, para o de outra escola, para a alternativa que já vale e para a questão que a atividade não tem (`gabarito.int.test.ts:368-377`).
- O mesmo vale para vínculo encerrado, vínculo pendente, outra disciplina, coordenação e aluno, no `POST` e no `GET` (`:379-397`).
- Na matriz, `gabarito.ler` e `gabarito.corrigir` são `nunca` para a rede (`packages/shared/src/permissao/matriz.ts:290,341,443`).
- Das turmas em que a professora não tem vínculo, o `GET` devolve só o id, o nome e o estado do lote de cada turma, e as contestações abertas em contagem por turma. Não sai aluno, questão nem alternativa. Os schemas são `strictObject` (`gabarito.repository.ts:225-233`, `packages/shared/src/atividade/gabarito.ts:64-65`). O teste cobre a turma com um aluno só por questão (`gabarito.int.test.ts:338-362`).
- A saída é DTO explícito, montada à mão e passada pelo schema (`gabarito.service.ts:67-80` e `:130`).

**Logs:** limpos. Nenhum `logger` nem `console` nos arquivos novos ou alterados. As duas métricas levam só `escola_id` (`packages/core/src/telemetry/metrics.ts:308-316`, e as consultas do painel do Grafana). O caso da medida imprime só a duração.

**Auditoria:** presente. A ação `gabarito.corrigido` é gravada na mesma transação da correção (`gabarito.service.ts:129`). O schema aceita só ids e números (`packages/core/src/auditoria/acoes.ts:917-927`), e o teste recusa aluno e texto (`acoes.test.ts:271-281`). A cadeia lote aprovado → `gabarito.corrigido` → `lote.aprovado` com `substituiu` está provada em `gabarito.int.test.ts:294-317`. A leitura pelo professor da própria turma não exige auditoria.

**Envio externo:** nenhum. A correção é uma conta, sem modelo. `corrigirLote` e `FuncaoSuspensionCheck.estaSuspensa` não chamam a porta de IA, então não há o que registrar em `ExecucaoAgente`. Quando a consulta da suspensão falha, o erro sobe como `IA_INDISPONIVEL`: não vira "suspensa" nem "ativa" (`funcao-suspension-check.test.ts:20-24`).

**Seed/fixture:** sintético. `apps/api/test/gabarito.fixture.ts` usa "Aluna Sintética Ana Lima" e turmas "2ºB/2ºC/2ºD". O caso da medida usa "Aluno sintético da medida".

**Pergunta de fechamento:** o código responde. A correção do gabarito entra no arquivo do professor, e a contestação aceita entra no do aluno, sem quem decidiu. Nada foi enviado para fora.

**Bloqueantes:** nenhum.

**Recomendações:**
1. `docs/lgpd.md:65` diz que só o professor da turma e o próprio aluno leem a contestação. Com esta tarefa, duas coisas novas acontecem e o texto não diz:
   - A correção do gabarito aceita a contestação em turmas onde quem corrigiu não tem vínculo, e grava essa pessoa em `decidida_por` (`gabarito.repository.ts:170-186`).
   - Professores dessas outras turmas veem a contagem por turma.
   
   Vale uma frase dizendo isso, para o mapa de dados contar o que o código faz. As duas coisas estão de acordo com o PRD §6 e não vazam conteúdo, por isso não bloqueia.
2. A auditoria `gabarito.corrigido` guarda os ids das contestações aceitas. Quando o aluno é eliminado, a contestação sai e o id fica órfão na auditoria. Isso é aceitável, porque fica só o id, mas a frase poderia entrar na linha 101 do `docs/lgpd.md`, junto do que já se diz sobre o registro da validação.

Arquivos auditados:
- apps/api/src/atividade/gabarito/gabarito.controller.ts
- apps/api/src/atividade/gabarito/gabarito.service.ts
- apps/api/src/atividade/gabarito/gabarito.repository.ts
- apps/api/src/atividade/gabarito/gabarito.int.test.ts
- apps/api/test/gabarito.fixture.ts
- packages/core/src/auditoria/acoes.ts
- packages/core/src/atividade/encerramento.ts
- apps/api/src/ia/funcao-suspension-check.ts
- docs/lgpd.md

## infra-guardian · 1ª rodada · APROVADO · 2026-12-02 05:01:21 · `tasks/prd-correcao-e-atencao/6_task.md`

VEREDITO: APROVADO
Caminho quente tocado: prova (a correção trava as aplicações abertas e encerradas da atividade), migration: nenhuma
Rate limit: ok. As duas rotas passam pelo `RateLimitGuard` global, que limita pelo usuário e pela escola do token. Nada é limitado por IP.
Fila e prioridade: ok. A correção é síncrona, como manda a Tech Spec §10. O caso `a medida` (30 aplicações aprovadas, 45 alunos, 20 questões) mediu entre 370 e 550 ms, abaixo do teto de 2 s. A tarefa não usa fila.
Concorrência: protegida.
- A trava do artefato `for update` tem dois efeitos: no clique duplo, a segunda correção relê o efetivo e responde `GABARITO_JA_E_ESTE`; e duas correções do mesmo artefato rodam uma depois da outra.
- As aplicações são travadas em ordem de id. A aberta usa `for share`, que convive com a resposta e com o começar da prova; o `pg_locks` mostra a resposta sem esperar a correção.
- As travas seguem sempre a mesma ordem, sem ciclo com o encerrar nem com o aprovar: artefato, depois aplicação, depois lote pendente, depois lote aprovado.
- O `aceitarAbertas` tem `estado = 'aberta'` no próprio `update`.
- Os testes de corrida estão em `apps/api/src/atividade/gabarito/gabarito-corridas.int.test.ts`. Cobrem o clique duplo, questões diferentes, as duas ordens de correção × encerrar, a resposta da prova aberta e dois "Corrigir de novo".
Índice e paginação: ok.
- `artefato_origem_idx` e `atividade_aplicada_artefato_idx` atendem às aplicações do artefato, com `EXPLAIN` no teste.
- `gabarito_corrigido_questao_idx` e `contestacao_de_questao_aplicacao_idx` atendem às outras consultas.
- Todos os índices começam por `escola_id`.
- O `GET` devolve listas que crescem com o número de turmas e de correções, não com o de alunos. As contestações vêm só em contagem.
Degradação de IA: não se aplica. A tarefa não chama modelo. Se a consulta da suspensão falhar, a falha sobe como `IA_INDISPONIVEL` e não vira "ativa" nem "suspensa"; há teste de unidade para isso. A consulta roda fora da transação.
Migration: não se aplica. A tarefa não tem migration.
Métrica e alerta: ok. Mede `correcao.gabarito.duracao` e `correcao.gabarito.recorrigidas`, por escola, com painel no Grafana e nomes conferidos no `infra/test/metricas.int.test.ts`. A tarefa não cria alerta, de propósito (ato raro do professor), então não precisa de runbook.
Bloqueantes: nenhum

Recomendações:
1. `apps/api/src/atividade/gabarito/gabarito.service.ts:63`. O histograma de duração não tem rótulo de desfecho: o pedido recusado e o que deu certo caem no mesmo balde. Hoje o erro só aparece na métrica HTTP genérica da rota. Um rótulo `resultado` com valores fixos (`ok`, `recusado`, `erro`) deixaria o p95 do painel sem mistura.
2. `apps/api/src/atividade/gabarito/gabarito.service.ts:111-112`. A aplicação que encerrou durante a espera tem a trava promovida de `for share` para `for update`. Nenhum caminho de hoje faz essa mesma promoção, então não há deadlock. Vale um comentário dizendo que outro caminho que promova a trava da aplicação cria esse risco.
3. Quantas aplicações a transação recorrige depende de quantas turmas aplicaram a atividade, e não há teto. Ficou abaixo de 2 s na medida de 30 turmas. Na validação, vale anotar o maior número de turmas por atividade numa escola de 60 turmas, ou mandar para job acima de N aplicações, como prevê a §10.
4. O cenário do k6 não foi atualizado. A Tech Spec diz que a correção é rara, e o efeito na prova está provado pelo teste do `pg_locks`. Se a validação quiser, dá para pôr a correção do gabarito no meio do cenário de prova online.

## revisor-geral · 1ª rodada · APROVADO · 2026-12-02 05:01:36 · `tasks/prd-correcao-e-atencao/6_task.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok
Portão local: carimbo válido ("portão local válido para o código atual (typecheck, lint, segredo, dependencias, unidade, alvo)")
Bloqueantes: nenhum

**Escopo.** As subtarefas 6.1 a 6.5 estão feitas: a rota, a transação da §5.1, o `GET`, as duas métricas com a medida anotada (370 a 550 ms, abaixo dos 2 s da §10) e os testes. Nada de contestar (7.0), recusar (8.0), tela (10.0) ou explicação (9.0) entrou. Três mudanças ficam fora dos arquivos previstos, e cada uma tem motivo:
- O `estaSuspensa` subiu para `FuncaoSuspensionCheck`, porque o encerrar e a correção usam o mesmo código.
- O `corrigirLote` passou a ser exportado e a devolver o desfecho.
- O painel do Grafana entrou porque `infra/test/painel.test.ts` exige painel para toda métrica.

**Tech Spec.** As cinco divergências da tarefa estão na `techspec.md`: §4, "O gabarito pela rota (6.0)"; §5.1, item 1; e §7c. A coluna de cada uma cita o `cenarios.md` ou diz "cenarios.md: não descreve", como pede a convenção do `executar-task`. A mudança na linha "Correção × correção, questões diferentes" do `cenarios.md` §3 está registrada. Os nomes dos casos na tabela "Testes que provam a regra" batem com os arquivos de teste.

Recomendações:
1. **Ordem do alcance no `POST`.** Em `apps/api/src/atividade/gabarito/gabarito.service.ts:74`, o `estaSuspensa` roda antes do `aplicacaoNoAlcance`. Se a consulta da suspensão falhar, um id fora do alcance recebe `IA_INDISPONIVEL` em vez de `NAO_ENCONTRADO`. Isso não revela que o id existe, porque a falha não depende dele. Mas inverte a regra "alcance antes de tudo" da §5. Uma saída é ler o alcance antes, fora da transação, e conferi-lo de novo dentro dela.
2. **Suspensão lida fora da transação.** Uma suspensão gravada entre a consulta e o commit não é respeitada nesse pedido. A troca está escrita na §5.1, mas vale uma linha no AIA ou no runbook dizendo que a janela é de um pedido só.
3. **Re-trava em `gabarito.service.ts:110-113`.** Quando a aplicação encerra durante a espera, a transação passa de `for share` para `for update` na mesma linha. Hoje está certo, porque nada reabre uma aplicação. O docblock podia dizer que essa premissa existe, para quem um dia criar um "reabrir".
4. **Nomes parecidos em `gabarito.repository.ts`.** `aplicacoesDoArtefato` só repassa `consultaDasAplicacoes`, que existe à parte por causa do `EXPLAIN`. Um comentário de uma linha em `aplicacoesDoArtefato`, ou um nome mais distinto, evita que alguém ache que são duas consultas.
5. **A medida foi tirada na máquina de desenvolvimento.** Vale conferir o p95 de `correcao.gabarito.duracao` no primeiro uso real antes de dar a §10 por fechada.

Arquivos principais revisados:
- apps/api/src/atividade/gabarito/gabarito.service.ts
- apps/api/src/atividade/gabarito/gabarito.repository.ts
- apps/api/src/atividade/gabarito/gabarito.controller.ts
- packages/core/src/atividade/encerramento.ts
- apps/api/src/ia/funcao-suspension-check.ts
- tasks/prd-correcao-e-atencao/6_task.md

## test-engineer · 1ª rodada · APROVADO · 2026-12-02 05:03:16 · `tasks/prd-correcao-e-atencao/6_task.md`

VEREDITO: APROVADO

**Cenários exigidos:** os 22 da tabela "Testes que provam a regra" do `6_task.md`. Eles vêm do `cenarios.md`: §1 RF2 (linhas 26, 32, 33, 35, 36, 42 e 46), RF4 (60 e 63), §2 (73, 77 a 79 e 81 a 83, só nas rotas do gabarito) e §3 (correção × encerrar, × resposta, × correção, clique duplo). Entram também a corrida de dois "Corrigir de novo", herdada da 4.0, e a consulta de suspensão que falha (unidade).

**Cobertos:** todas as linhas da tabela têm o seu caso, com o nome citado. Os casos estão em `apps/api/src/atividade/gabarito/gabarito.int.test.ts` (16), `apps/api/src/atividade/gabarito/gabarito-corridas.int.test.ts` (6) e `apps/api/src/ia/funcao-suspension-check.test.ts`. As duas rotas novas também entraram em `apps/api/test/input-boundary-late-modules.int.test.ts:125-126`.

- **Isolamento:**
  - A professora da escola B recebe exatamente a mesma resposta que um id inexistente, mesmo com a alternativa efetiva e com a questão 9.
  - Vínculo encerrado, vínculo pendente, outra disciplina, coordenação e aluno recebem `NAO_ENCONTRADO` no `POST` e no `GET`.
  - Escola sem ano em curso: `NAO_ENCONTRADO`.
  - Repository: cada uma das 9 leituras roda com a escola trocada e com o ano trocado. Há contraprova no contexto da escola dona, e `lock` e `save` lançam erro.
- **Concorrência de verdade, com duas chamadas em paralelo e ordem forçada por `WriteBlockTrigger`:**
  - Clique duplo, conferindo que a consulta que esperava era o `select … from "artefato" … for update`.
  - Questões diferentes.
  - Correção × encerrar, nas duas ordens. Os dois casos conferem o modo da trava (`for share nowait` com `55P03`).
  - Resposta da prova aberta sem esperar, sem prazo de relógio.
  - Dois "Corrigir de novo".
- **Asserções sobre o resultado, não sobre a execução:** lotes, `substitui_id`, gabarito gravado, acertos por aluno, contestações (estado, `decidida_por`, `gabarito_corrigido_id`), auditoria com `toEqual` exato no `depois`, e as métricas só com o rótulo `escola_id`, com o pedido recusado incluído na contagem da duração.
- **Nenhum mock esconde a regra:** sem `.skip`, sem `.only` e sem teste comentado. A suspensão nos casos de integração é uma linha real em `suspensao_de_funcao`. Nenhum teste chama provedor de IA.
- **Mutações:** a seção bate com o diff. As cláusulas novas de `gabarito.repository.ts`, `gabarito.service.ts`, `encerramento.ts`, `funcao-suspension-check.ts`, `atividade.module.ts`, `atividade-aplicada.service.ts` e `shared/gabarito.ts` têm bloco. As sem bloco têm motivo plausível: FK composta, UUID ou estreitamento de tipo. Os blocos com `falha:` apontam o motivo certo (o `409` do clique duplo, o `rejects` do `for share nowait`).
- **Pontos já cobertos pela 4.0:** "retomada a função, encerrar recorrige" (linha 36) e "correção × aprovar" estão em `recorrecao.int.test.ts:301` e `:499`.
- **Testes que rodei:** só os quatro arquivos de unidade tocados, 82 casos, todos verdes. Os de integração não rodei; foram provados pelo portão.

**Bloqueantes:** nenhum.

**Recomendações:**
1. `gabarito.int.test.ts:315-316`: a ordem dos três `em` da auditoria é quase tautológica, porque segue a sequência do próprio teste. A cadeia já se prova por `aplicacoesRecorrigidas` com `seteA` e por `substituiu = aprovado.id`. Se existir uma consulta de auditoria por lote, vale ler a cadeia por ela, como o `cenarios.md:46` pede ("a consulta de auditoria do lote responde a cadeia"), e não por SQL direto.
2. `gabarito.int.test.ts:462-497`: o nome do caso diz "o id e o `origem_id`", mas só o `artefato_origem_idx` é conferido; falta o índice da chave primária do artefato. Além disso, com `enable_seqscan = off`, a ausência de `Seq Scan` vale pouco. Vale conferir também que o `Index Cond` começa por `escola_id` (regra 80, item 8).
3. `gabarito.int.test.ts:212-230`: a coluna "O que distingue" da tabela diz "C de novo seria correção válida", e o caso não exercita isso. Hoje está coberto só indiretamente, pelo C → B do caso "voltar ao gabarito do aprovado". Bastaria pedir C depois de D e esperar `200`.
4. Fica sem caso o professor que dá duas disciplinas na mesma turma, com só uma delas igual à da atividade: ele deve alcançar a correção. O "outra disciplina" prova só a recusa.
5. `cenarios.md:26` pede a mutação "`anterior` lido do artefato" e ela não tem bloco. A linha não tem condição, então o `--faltando` não a aponta, e o caso B → C → D a derrubaria. Fica opcional, só para registro.

## revisor-geral · 2ª rodada · APROVADO · 2026-12-02 05:32:46 · `tasks/prd-correcao-e-atencao/6_task.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok
Portão local: carimbo válido ("portão local válido para o código atual (typecheck, lint, segredo, dependencias, unidade, alvo)")
Bloqueantes: nenhum
Recomendações:
- A mudança na Tech Spec §5.1 está certa. Ela registra o alcance da correção do gabarito sobre as turmas em que quem corrige não tem vínculo como exceção à regra 10, item 4, em vez de deixá-lo implícito. A base é o PRD, seção 6, e o `cenarios.md`, RF4 (linha 63), já cobre o que o `GET` devolve dessas turmas. Mesmo assim, uma exceção a uma regra que não se negocia merece uma linha no `cenarios.md` que cite a própria exceção. Assim o validador a encontra sem precisar deduzir do RF4.
  tasks/prd-correcao-e-atencao/techspec.md
  tasks/prd-correcao-e-atencao/cenarios.md
- Em `gabarito.repository.ts`, perto da linha 136, `aplicacoesDoArtefato` só repassa a chamada para `consultaDasAplicacoes`, e o comentário novo apenas explica isso. Se o método existe só para que o teste do `EXPLAIN` use o `.toSQL()` da consulta, o comentário deveria dizer isso. Se não for esse o motivo, os dois métodos podem virar um.
  apps/api/src/atividade/gabarito/gabarito.repository.ts
- Em `gabarito.service.ts`, linhas 113 a 120, o comentário sobre o risco de deadlock ao subir a trava de `for share` para `for update` documenta uma regra que nenhuma guarda checa: nenhum outro caminho pode subir a trava da aplicação nem reabrir uma aplicação encerrada. Vale registrar essa regra também no runbook ou na AIA da 13.0, junto da janela de suspensão que já está no `TODO.md`.
  apps/api/src/atividade/gabarito/gabarito.service.ts

Conferido nesta rodada, a partir do diff `65f92ebf..88f0a166`:
- **Casos novos de teste:** o caso "C depois de D" agora passa a valer como correção, com `anterior` D, e a mutação nova cobre a linha 81 do service. O caso das duas disciplinas na mesma turma vincula primeiro a de outra disciplina (física) e só depois a da atividade (química).
- **`EXPLAIN`:** a asserção agora exige que os índices compostos comecem pela escola e que escola e ano estejam no filtro do artefato.
- **Documentos:** as recomendações da 1ª rodada estão no `TODO.md` com dono, e a contagem de mutações foi atualizada para 80.

A rodada anterior não tinha nenhuma correção exigida.

## test-engineer · 2ª rodada · APROVADO · 2026-12-02 05:33:05 · `tasks/prd-correcao-e-atencao/6_task.md`

VEREDITO: APROVADO

Cenários exigidos: os mesmos da 1ª rodada. Esta rodada traz três mudanças: (a) depois de B → C → D, pedir C de novo é uma correção válida, com `anterior` D; (b) professora com duas disciplinas na mesma turma, sendo só uma delas a da atividade; (c) o `EXPLAIN` agora confere que os índices compostos começam pela escola, e que a consulta do artefato passa pela chave primária com escola e ano no filtro. Entrou também o bloco de mutação novo para o `anterior` lido do gabarito efetivo.

Cobertos:
- **Mudança (a).** O caso `B → C → D` em `apps/api/src/atividade/gabarito/gabarito.int.test.ts:230-234` confere a terceira linha (`{questao: 2, anterior: 3, alternativa: 2}`) e o gabarito do lote recorrigido.
- **Bloco de mutação novo.** Ele bate com a linha 81 de `gabarito.service.ts`. Com a mutação, o `anterior` passa a vir do gabarito original (B), e o teste fica vermelho onde a segunda linha deveria ter `anterior` C. É o motivo certo. A contagem de blocos foi de 79 para 80, o que confere.
- **Mudança (b).** O caso novo, nas linhas 404-416 do mesmo arquivo, é fiel ao que a tabela pede. A atividade é de `quimica`, pelo fixture `gabarito.fixture.ts:28`, e o vínculo de `fisica` é criado primeiro. O teste confere o 200 na leitura e o `corrigido_por` da professora no registro gravado. A tabela do `6_task.md` ganhou a linha, com o teste citado pelo nome.
- **Mudança (c).** As asserções novas, nas linhas 514-522, olham a condição de cada índice e não só o nome dele.
- **Execução.** Rodei `npx vitest run apps/api/src/atividade/gabarito/gabarito.int.test.ts` da raiz do repositório: 16 de 16 passaram.
- **Restante do diff.** O resto é comentário (`gabarito.repository.ts:136`, `gabarito.service.ts:109-111`), texto da Tech Spec (a exceção declarada à regra 10, item 4) e linhas no `TODO.md`. Nenhum desses arquivos ganhou cláusula de código que peça mutação.
- **Correções exigidas.** A 1ª rodada não teve bloqueante, então não havia correção a conferir.

Bloqueantes: nenhum.

Recomendações:
- O caso das duas disciplinas guarda contra regressão, mas não prova cláusula nova. O alcance é um `EXISTS` (`comVinculoConfirmadoDoProfessor`), e um "primeiro vínculo" não falharia nele hoje. Vale dizer isso numa linha da tabela, para ninguém procurar um bloco de mutação dele.
- O `EXPLAIN` agora exige `artefato_pkey` e o filtro `escola_id`/`ano_letivo_id` no primeiro nó de `artefato`. Isso depende da escolha do planejador com o pouco dado do teste. Se a base de teste crescer, o planejador pode trocar de índice e o caso fica vermelho sem ter regredido. Uma saída é aceitar a chave primária ou um índice composto que comece pela escola.
