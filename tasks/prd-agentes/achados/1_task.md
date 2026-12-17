# Achados das revisões — `tasks/prd-agentes/1_task.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## conformidade-reviewer · 1ª rodada · APROVADO · 2026-12-16 19:38:27 · `tasks/prd-agentes/1_task.md`

**VEREDITO: APROVADO**

A tarefa não toca em `Nota`, nem em entrega, tutor, tela ou indicador de professor. Ela acrescenta outro jeito de desligar uma função de IA. O que a regra 70 cobra aqui é a suspensão pela Turmma valer onde a da coordenação já vale, não expor o apelido do operador à escola e ter auditoria coerente. Os três estão atendidos e testados.

- **Caminhos de escrita em Nota:** nenhum no diff. O código não grava nada novo: a tabela nova só é lida, e quem vai gravar nela é o repository da operação, na 3.0. Todos com autor humano? Não se aplica.
- **Decisão autônoma sobre aluno:** ausente.
- **Aprovação registrada:** ok. Suspender só recusa execução nova. O que a função já produziu continua indo para a pessoa decidir, e a porta não aprova nem publica nada. A exceção do tutor (D47) não aparece em outro agente.
- **Supervisão do tutor:** ok. O `tutor/turno.command.ts` consulta a mesma porta, então a suspensão pela Turmma também desliga o tutor. A tarefa não muda nada da supervisão.
- **Autonomia declarada e visível:** sim, e esta tarefa não a altera. Mostrar à coordenação as duas origens de suspensão é trabalho da 2.0.

**Bloqueantes:** nenhum.

**O que conferi:**
- **A suspensão vale em todo caminho de execução.** Quem consulta suspensão passa pela porta `SuspensaoDeFuncao` e pelo `SuspensaoRepository`: o gateway, o agendador e o processador de execução, o turno do tutor e os comandos. Se a consulta nova (`union all`) falhar, `exigirFuncaoAtiva` (`packages/core/src/ia/suspensao.ts:43-51`) devolve `IA_INDISPONIVEL`, ou seja, a falha bloqueia em vez de liberar. Sem escola no contexto, a porta lança erro antes de ler, e há caso de teste para isso com uma suspensão global vigente.
- **Uma origem não retoma a outra.** O caso "nenhuma vigente" em `apps/api/src/ia/ia.int.test.ts` retoma as três origens uma a uma, e a função só volta quando a última é retomada.
- **O apelido do operador não chega à escola.** `SuspensaoVigente` (`packages/core/src/ia/suspensao.ts:298-300`) não tem o campo de quem suspendeu, e um teste confere a ausência de `suspensaPor`. Em `docs/lgpd.md`, a linha do operador na auditoria passou a dizer que a escola lê "Turmma".
- **A auditoria responde ao item 6.** A entidade `suspensao_pela_turmma` sem escola é aceita só com `autor_operador`, e a mesma entidade com autor usuário é recusada. `ENTIDADES_DE_AUDITORIA_SEM_ESCOLA` e o check do banco são comparados nos dois sentidos em `packages/core/src/auditoria/auditoria.int.test.ts`.
- **O motivo é de lista fechada, sem texto livre, e chega em português comum.** `NOME_DO_MOTIVO_DA_TURMMA` tem teste que garante que a chave nunca aparece no texto. O check do banco e o `MOTIVOS_DA_TURMMA` são comparados, e o check de função é comparado com `CHAVES_DE_FUNCAO`.
- **Item 6a:** a suspensão é o "procedimento de suspensão do agente" que toda AIA exige. Esta tarefa o leva para a operação da Turmma sem criar funcionalidade de alto risco.

**Recomendações (não bloqueiam):**
1. `packages/core/src/ia/suspensao.repository.ts:21-23`: o docblock novo diz que a entrega de adaptação de uma função suspensa "só se rejeita". Em `apps/api/src` não achei código que faça isso, e a referência "6.0" aponta para tarefa futura. Hoje o comentário afirma algo que o código ainda não faz (pergunta 7 da autoconferência). Vale dizer "a partir da 6.0" ou tirar até lá. Não fere a regra 70: aprovar ou rejeitar continua com a pessoa.
2. Para a 2.0 e a 3.0: a Governança precisa mostrar as duas origens em português comum ("suspensa pela Turmma", com data e motivo, nunca o apelido). A 3.0 precisa gravar `funcao.suspensa_pela_turmma` e `funcao.retomada_pela_turmma` na auditoria da escola afetada. Na linha "em todas as escolas", isso inclui as escolas criadas depois da suspensão. É o que fecha o item 5 ("o que essa IA faz sozinha?" com uma tela para apontar) e o item 6 do lado da escola.
3. O motivo `a_pedido_da_escola` não registra quem, na escola, fez o pedido. Ninguém exige isso hoje. Se a coordenação um dia precisar provar o pedido, o lugar é o chamado ou a auditoria, nunca texto livre na tabela.

**Arquivos lidos:**
- tasks/prd-agentes/1_task.md
- packages/core/drizzle/0079_suspensao_pela_turmma.sql
- packages/core/src/db/schema/suspensao-pela-turmma.ts
- packages/core/src/ia/suspensao.ts
- packages/core/src/ia/suspensao.repository.ts
- packages/core/src/auditoria/auditoria-recorder.ts
- packages/shared/src/operacao/funcoes.ts
- apps/api/src/ia/ia.int.test.ts
- apps/api/test/architecture.test.ts
- docs/lgpd.md

## tenancy-guardian · 1ª rodada · APROVADO · 2026-12-16 19:38:45 · `tasks/prd-agentes/1_task.md`

VEREDITO: APROVADO

Tabelas verificadas:
- `suspensao_pela_turmma` (`packages/core/drizzle/0079_suspensao_pela_turmma.sql`, `packages/core/src/db/schema/suspensao-pela-turmma.ts`):
  - O id é UUID v7, e a tabela tem `escola_id` com FK para `escola`.
  - O `escola_id` só fica nulo na linha "em todas as escolas". Essa exceção à regra 10, item 1, está escrita no item 1 das "Regras transversais" de `docs/modelo-de-dados.md`, e o `architecture.test.ts` confere que ela está lá.
  - Não tem `anoLetivoId`, e isso está certo: a suspensão é da função, não do ano, e continua valendo na virada.
- O check `auditoria_escola_ou_operacao_global` aceita sem escola a entidade `suspensao_pela_turmma` só quando há `autor_operador`. A lista `ENTIDADES_DE_AUDITORIA_SEM_ESCOLA` é igual ao check.
- O índice `execucao_agente_no_limite_idx` começa por `escola_id`.

Queries verificadas:
- `SuspensaoRepository.vigentesDaEscola` (`packages/core/src/ia/suspensao.repository.ts`):
  - A escola vem de `requireEscolaId()`, nunca de argumento.
  - A parte da coordenação filtra por `escola_id = <contexto>`.
  - A parte da Turmma filtra por `escola_id = <contexto> or escola_id is null`, e as duas vão numa consulta só (`union all`).
  - O retorno não traz `suspensa_por` nem o id de quem suspendeu.
  - Nenhum método do repository tem `@Unscoped`.
- `InMemorySuspensoes.vigentes` aplica o mesmo filtro.
- A tarefa não cria endpoint e nada recebe `escolaId` do cliente.
- A camada de rede não alcança essas tabelas.
- A cerca no `architecture.test.ts` só deixa o `SuspensaoRepository` tocar a tabela, em modo leitura, sem `@Unscoped` e com os métodos fixados. Ela tem exemplos que a contornam por import, alias, namespace, reexportação, arquivo do schema e SQL.

Teste de isolamento: presente e efetivo.
- Está em `apps/api/src/ia/ia.int.test.ts`, no bloco "as duas origens…".
- Rodei esse bloco: 6 de 6 passaram. Também passaram o `architecture.test.ts`, o `repositories-com-escopo.test.ts`, o `funcoes.test.ts` e o `suspensao.test.ts` (138 de 138).
- Ele quebra se a cláusula de escola sair:
  - Sem a cláusula da escola na parte da Turmma, o caso "só a da Turmma na escola" falha, porque `estaSuspensaEm(b, 'adaptacao')` passa a responder verdadeiro, e `vigentes()` no contexto de B passaria a trazer as linhas de A.
  - Sem o `isNull`, falha o caso "em todas".
  - Sem `eq(suspensaoDeFuncao.escolaId, …)`, falha o caso "só a da coordenação".
- A tarefa declara essas três remoções como mutações (`1_task.md`, blocos do `suspensao.repository.ts`).
- Também há um caso que confirma que, sem escola no contexto, a porta lança erro antes de ler, mesmo com uma linha global vigente.

Bloqueantes: nenhum.

Recomendações:
- Em `packages/shared/src/privacidade/classificacao.ts`, `suspensao_pela_turmma` está com retenção `FIM_DE_CONTRATO`. A linha global não tem escola, e um expurgo por contrato que filtre por `escola_id` nunca vai chegar a ela. Vale deixar escrito em `docs/lgpd.md` ou na própria classificação qual rotina apaga essa linha, e quando.
- Na 3.0, quando o `SuspensaoPelaTurmmaRepository` entrar em `QUEM_PODE_TOCAR_A_SUSPENSAO_DA_TURMMA`, a cerca deve fixar que ele escreve só nessa tabela e só por rota da operação, nos moldes do grupo do incidente.

## revisor-geral · 1ª rodada · APROVADO · 2026-12-16 19:38:52 · `tasks/prd-agentes/1_task.md`

VEREDITO: APROVADO

Escopo: respeitado. As subtarefas 1.1 a 1.7 estão feitas. Não encontrei nada da 2.0 nem da 3.0 no código: os leitores (Governança, `GET /v1/time`, classificação) continuam como estão, e não há escritor nem endpoint novo. O `tables.ts`, previsto e não alterado, e os arquivos além dos previstos estão registrados em "Divergências resolvidas".

Aderência à Tech Spec: ok.
- As cinco divergências da tarefa estão na `techspec.md`: §3, "Ao implementar a 1.0", itens (a) a (d), e §7.
- Só a da cerca muda cenário, e ela tem linha nova no `cenarios.md` §3. As outras dizem "não descreve" com razão, porque não tocam cenário de teste.
- A tarefa 2.0 tem a subtarefa 2.4, que recebe a cerca da `suspensao_de_funcao` deixada para depois.

Portão local: carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo).

Bloqueantes: nenhum.

Recomendações:
1. **`tasks/prd-agentes/1_task.md:93-97`.** A seção "Como testar" cita testes que não são desta tarefa:
   - `apps/api/test/incidente.int.test.ts › RF8, o banco: o check de categorias…`;
   - `architecture.test.ts › o leitor da escola lê as duas, escreve só na seção da escola…`;
   - `mvp-tables.int.test.ts › no máximo uma suspensão vigente por escola e função…`, que é o caso antigo da coordenação.

   Os três vieram do molde do incidente. A tabela "Testes que provam a regra" está certa; troque essas referências pelos casos que de fato existem: o `describe` "a suspensão pela Turmma e o índice do limite" e "a varredura pega o uso em qualquer forma".
2. **`docs/lgpd.md:22` (linha nova, coluna de retenção).** O texto se contradiz. Primeiro diz "quem aplica é a rotina de fim de contrato (F12)"; logo depois diz que a linha "em todas" "sai por esse prazo e não pelo fim de contrato de uma escola". Hoje nenhuma rotina, nem planejada, apaga a linha de `escola_id` nulo, e o `TODO.md` não registra isso. Vale dizer quem a apaga, ou registrar a lacuna no `TODO.md`. A decisão é do `privacy-guardian`.
3. **`packages/core/src/index.ts:395`.** `porFuncaoEData` saiu na API pública do `@educa/core`, mas ninguém fora de `packages/core/src/ia/` a usa. Só o teste unitário e as duas implementações a importam, todos pelo caminho relativo. Exporte quando a 2.0 precisar.
4. **`packages/core/src/ia/suspensao.repository.ts:43-67`.** O `estaSuspensa` mapeia e ordena as linhas só para depois contar. O `limit(1)` que existia antes sumiu. Com tabela pequena o custo é desprezível, mas um `exists` sobre o `union all` diria a intenção com mais clareza. Fica a critério do `infra-guardian`.
5. **`packages/shared/src/privacidade/classificacao.ts:375`.** A tabela é classificada `FIM_DE_CONTRATO` mesmo tendo linha sem escola. É o mesmo ponto do item 2, visto pelo código.

## privacy-guardian · 1ª rodada · APROVADO · 2026-12-16 19:39:09 · `tasks/prd-agentes/1_task.md`

VEREDITO: APROVADO

Campos pessoais tocados: `suspensao_pela_turmma.suspensa_por` e `retomada_por`. Os dois guardam o apelido do operador da equipe Turmma, que é dado pessoal da nossa equipe e não de pessoa da escola. A tabela guarda também a função, o motivo (lista fechada `MOTIVOS_DA_TURMMA`, sem texto livre) e as duas datas. A tarefa não toca nenhum campo de aluno, professor ou família.

Fora da tabela de dados do docs/lgpd.md: nenhum. A linha nova em `docs/lgpd.md:113` traz finalidade, base legal e retenção. A linha 115 foi corrigida: o apelido do operador não sai para a escola, que lê "Turmma". A classificação também entrou em `packages/shared/src/privacidade/classificacao.ts:132` (`registro_de_decisao`, fora do arquivo do titular, o que está certo porque o operador não é titular da escola).

Autorização por objeto: ok.
- A porta não recebe escola por argumento: ela vem de `requireEscolaId()`, e sem escola no contexto lança antes de ler.
- O `SuspensaoRepository` lê `escola_id = <contexto> OR escola_id IS NULL` (`packages/core/src/ia/suspensao.repository.ts:52`). Só a linha global aparece em qualquer escola, e ela não tem dado de escola.
- `SuspensaoVigente` não leva `suspensaPor`, e `ia.int.test.ts` confere que a chave não aparece no resultado.
- A cerca em `architecture.test.ts` garante que nenhum outro leitor toca a tabela.
- Esta tarefa não cria endpoint.

Logs: limpos. A tarefa não acrescenta nenhum log. O `logger` de `ia.int.test.ts` só conta as consultas SQL para provar que é "uma consulta só".

Auditoria: não se aplica nesta tarefa. O check `auditoria_escola_ou_operacao_global` e `ENTIDADES_DE_AUDITORIA_SEM_ESCOLA` passam a aceitar a entidade `suspensao_pela_turmma` sem escola, mas só com `autor_operador`. Quem escreve a auditoria é a 3.0.

Envio externo: nenhum.

Seed/fixture: sintético. Os apelidos de teste são `operador-teste` e `gabriel-s`, e `'Joaquim Paes'` aparece como valor que o check deve recusar. Os três já são usados assim em `apps/api/src/ops/operador.test.ts`, `packages/core/src/auditoria/auditoria-recorder.test.ts` e `packages/core/src/db/formato-do-operador.int.test.ts`. Nenhum dado de aluno.

Bloqueantes: nenhum.

Recomendações:
1. **Retenção da linha global.** O `docs/lgpd.md:113` diz que a linha "em todas" sai em "vigência + 5 anos, contados da retomada" e não com o fim de contrato de uma escola. Mas a classificação diz `registro_de_decisao` / `FIM_DE_CONTRATO`, e essa rotina apaga por escola: nunca alcança uma linha de `escola_id` nulo. Hoje ninguém aplica esse prazo à linha global. Vale registrar no `TODO.md`, ou na spec da F12, quem aplica o prazo a ela, ou trocar o `aplicadoPor` dessa linha por um texto que diga isso.
2. **"Como a auditoria da operação".** O texto da linha 113 compara o prazo com a `auditoria_operacao`, que está classificada como `equipe_turmma`, mas a tabela nova entrou como `registro_de_decisao`. O prazo final é o mesmo (contrato + 5 anos). Mesmo assim, convém escolher uma das duas referências para que o documento e a classificação não pareçam divergir.
3. **Fim de contrato da escola.** A FK `escola_id` é `ON DELETE no action`, então a rotina da F12 terá de apagar as linhas da escola nesta tabela antes de apagar a escola. Vale anotar isso junto ao item da F12.
4. **Fixtures.** Nos testes novos, trocar `'Joaquim Paes'` e `'gabriel-s'` por valores claramente inventados (como `'Pessoa Sintetica'` e `'operador-b'`). O repositório é público. Não bloqueia, porque os mesmos valores já existem em outros testes.

Pergunta de fechamento: a tarefa não grava nem envia nada sobre aluno, e a tabela nova não tem nenhuma pessoa da escola. O que o sistema já respondia à secretaria continua igual. O apelido do operador fica com a nossa equipe e só sai como "Turmma".

Rodei `funcoes.test.ts`, `suspensao.test.ts` e `architecture.test.ts`: os 87 testes passaram. Não rodei os testes de integração (os `.int.test.ts`, que precisam de banco).

## infra-guardian · 1ª rodada · APROVADO · 2026-12-16 19:39:48 · `tasks/prd-agentes/1_task.md`

VEREDITO: APROVADO
Caminho quente tocado: IA, migration
Rate limit: ok (a tarefa não cria rota nem limite)
Fila e prioridade: ok (a tarefa não cria job)
Concorrência: protegida. A tarefa não escreve nada pelo código. A dupla suspensão é barrada no banco pelo índice único parcial `suspensao_pela_turmma_uma_vigente` com `NULLS NOT DISTINCT`, e há teste para duas vigentes na escola e para duas "em todas".
Índice e paginação: ok. Rodei o `EXPLAIN` da consulta da porta, com `enable_seqscan` desligado para forçar o índice. As duas pernas do `union all` usam índice: `suspensao_de_funcao_escola_idx` e `suspensao_pela_turmma_uma_vigente`, que é parcial e só guarda as suspensões vigentes, então o custo fica limitado. A conta vale para o caminho quente: turno do Tutor, `trecho-search`, encerramento de prova, gateway. As duas tabelas são de operação e não crescem com aluno. Não há junção. O índice novo `execucao_agente_no_limite_idx` começa por `escola_id`.
Degradação de IA: ok. Se a porta não consegue ler, o gateway continua falhando fechado com `IA_INDISPONIVEL`, como já fazia. Os stubs desse caso foram atualizados.
Migration: compatível. Só expande, e o código anterior não grava na tabela nova nem na entidade nova. Tem `lock_timeout` de 5 s, provado no banco descartável com SQLSTATE 55P03 e sem aplicar nada. Nem `auditoria` nem `execucao_agente` são reescritas. A trava `ACCESS EXCLUSIVE` de `auditoria` durante o `VALIDATE` e o índice criado sem `concurrently` seguem a exceção da Tech Spec do F3, §7c, que vale até existir staging. A própria migration declara isso no cabeçalho.
Métrica e alerta: ok. Não entra código novo de medição nem alerta novo: `ia.execucao.no_limite` e o runbook ficam para a 8.0 e a 10.0.
Bloqueantes: nenhum

Recomendações:
1. `TODO.md:323-346`: a 0079 não entrou na lista de migrations a refazer antes do staging. Faltam dois itens:
   - `execucao_agente_no_limite_idx`, criado sem `concurrently` em `execucao_agente`, a tabela que cresce a cada turno do Tutor. Com volume real, entra na conta o `statement_timeout` de 2 s do migrador.
   - O `DROP`, `ADD ... NOT VALID` e `VALIDATE` de `auditoria_escola_ou_operacao_global`, que varre `auditoria` sob `ACCESS EXCLUSIVE` dentro da transação do `migrar`.

   No mesmo trecho, a linha da 0078 (`:346`) nomeia como dono do `VALIDATE` dela o "Implementador da próxima migration que abrir `execucao_agente`". A 0079 abre `execucao_agente`, mas não fez o `VALIDATE` nem repassou o dono. Registre o repasse, por exemplo para quem abrir o staging, para a dívida não ficar sem dono.
2. `packages/core/drizzle/0079_suspensao_pela_turmma.sql:57-62`: o check novo só aceita mais casos que o antigo, então toda linha que já existe passa nele. Quando houver staging, deixe só o `ADD ... NOT VALID` dentro do `migrar`, com trava curta, e mande o `VALIDATE` para uma migration à parte, onde ele leva `SHARE UPDATE EXCLUSIVE` e não para a escrita. Vale anotar isso no item do TODO acima.

Verificação: rodei `migracao-agentes.int.test.ts` e `apps/api/src/ia/ia.int.test.ts` no projeto `integracao`, com 70 de 70 passando. O script do `EXPLAIN` está em `/tmp/claude-1000/s/910099771173/scratchpad/infra-guardian-r1/explain.mts`.

## test-engineer · 1ª rodada · APROVADO · 2026-12-16 19:39:52 · `tasks/prd-agentes/1_task.md`

VEREDITO: APROVADO

Cenários exigidos:
- **Porta:** só a suspensão da coordenação; só a da Turmma na escola; só a da Turmma em todas; nenhuma vigente, com as três origens retomadas; `vigentes()` com as três origens numa consulta só, sem as da escola B e sem quem suspendeu; contexto sem escola, que lança antes de ler mesmo com uma suspensão global vigente.
- **Isolamento:** a escola B não vê as suspensões de A, e a global vale nas duas.
- **Cerca:** só o `SuspensaoRepository` toca a tabela nova. A varredura acusa import, alias, namespace, reexportação, arquivo do schema e SQL, e deixa passar variável, comentário e teste. O leitor só lê, sem `@Unscoped`, com os métodos fixados.
- **Banco:**
  - Duas vigentes na mesma escola são recusadas pelo índice parcial.
  - Duas vigentes "em todas" são recusadas pelo `NULLS NOT DISTINCT`.
  - "Em todas" e "na escola" coexistem.
  - Motivo fora da lista e função fora do catálogo são recusados.
  - Os checks são iguais às listas do contrato.
  - Os checks de retomada têm um caso por cláusula.
  - O formato do apelido segue `FORMATO_OPERADOR`.
  - O índice do limite em `execucao_agente` começa pela escola.
  - O schema do Drizzle e a migration 0079 dizem o mesmo.
- **Auditoria:** a entidade nova sem escola e com operador é aceita. Outra entidade sem escola é recusada, e a nova com autor usuário também. A lista do recorder e o check do banco aceitam e recusam as mesmas entidades.
- **Migração:** sobre dado de antes (só expande, e nem a `auditoria` nem a `execucao_agente` são reescritas). Com a `auditoria` travada, desiste por `lock_timeout` sem aplicar nada. O check termina validado. O que o código de antes grava segue aceito.
- **Unidade:** `NOME_DO_MOTIVO_DA_TURMMA` cobre cada motivo e nenhum nome é a chave. A porta em memória respeita as duas origens, e uma não retoma a outra. A ordem de `porFuncaoEData`.
- **Concorrência (regra 80):** clique duplo em suspender é resolvido no banco pelo índice único parcial. O escritor só chega na 3.0.

Cobertos:
- Toda linha da tabela de testes tem o seu teste com o nome citado, inclusive os dois itens juntados por ";" nas linhas da auditoria recusada e do "código de hoje com a 0079".
- A linha da cerca da `suspensao_de_funcao` saiu de forma declarada para a 2.4, com a divergência registrada na tarefa, no `cenarios.md` e no `techspec.md`.
- Rodei as suítes e passaram: `suspensao.test.ts`, `funcoes.test.ts` e `architecture.test.ts` com 87 casos; `ia.int.test.ts`, `auditoria.int.test.ts` e `migracao-agentes.int.test.ts` com 104; `mvp-tables.int.test.ts` com 87.
- `mutacoes.ts --faltando` está vazio.
- Conferi os 43 blocos de "Mutações" contra o `git diff`. Cada cláusula nova do repository, da porta em memória, da migration, do schema, do recorder e da lista de motivos tem bloco, e cada cenário citado chega à cláusula, então o vermelho vem pelo motivo certo. Alguns exemplos:
  - Tirar `escola_id = <contexto>` faz B ver a suspensão de A.
  - Tirar o `or ... is null` derruba o caso "em todas".
  - Tirar o `lock_timeout` troca o SQLSTATE 55P03 por um `statement_timeout` a 20 s.
  - Tirar o `DROP CONSTRAINT` faz o `ADD` falhar.
  - Tirar o `NULLS NOT DISTINCT` quebra a igualdade textual entre o schema e a migration.
- "Numa consulta só" é provado com o logger do Drizzle contando uma query. "Lança antes de ler" tem uma global vigente que responderia "suspensa" se a leitura viesse antes.
- Nenhum `.skip`, nenhum teste comentado, nenhum mock que esconda a regra. Os stubs novos de `vigentes()` em `llm-gateway.test.ts` e `funcao-suspension-check.test.ts` só completam a interface e não tocam a regra que aqueles casos provam. Não há chamada a provedor de IA.

Bloqueantes: nenhum.

Recomendações:
1. `packages/core/src/ia/suspensao.test.ts:75-76`: `rejects.toThrow()` sem mensagem passa com qualquer erro, até um `TypeError`. Use `'consulta com escopo sem escola no contexto'`, como em `ia.int.test.ts`.
2. `apps/api/src/ia/ia.int.test.ts:468` e `packages/core/src/db/schema/mvp/mvp-tables.int.test.ts:1480`: o `afterEach` apaga **todas** as linhas globais (`escola_id is null`) do banco compartilhado. Hoje é seguro, porque a configuração tem `fileParallelism: false` e ninguém mais grava linha global. Quando a 3.0 trouxer `operacao-funcoes.int.test.ts` com linhas globais, restrinja a limpeza aos ids que o caso criou.
3. `packages/core/src/db/schema/mvp/mvp-tables.int.test.ts:1481`: o `afterEach` apaga a auditoria de todos os `escolas` do arquivo, mais do que o caso criou. Restrinja à ação que o último caso insere.
4. Para a 3.0: o teste de corrida de verdade da dupla suspensão (dois `POST` em paralelo, um 200 e um recusado, uma linha vigente só) e o da dupla retomada. Hoje o índice está provado com inserts em sequência, o que basta para a 1.0, que não tem escritor.

Arquivos auditados:
- tasks/prd-agentes/1_task.md
- apps/api/src/ia/ia.int.test.ts
- apps/api/test/architecture.test.ts
- packages/core/src/db/schema/mvp/mvp-tables.int.test.ts
- packages/core/src/db/migracao-agentes.int.test.ts
- packages/core/src/auditoria/auditoria.int.test.ts
- packages/core/src/ia/suspensao.test.ts
- packages/shared/src/operacao/funcoes.test.ts

## tenancy-guardian · 2ª rodada · APROVADO · 2026-12-16 23:07:46 · `tasks/prd-agentes/1_task.md`

VEREDITO: APROVADO

Tabelas verificadas: `suspensao_pela_turmma` e `auditoria`. Nesta rodada só mudaram o `afterEach` e as fixtures de `packages/core/src/db/schema/mvp/mvp-tables.int.test.ts`. O schema e a migration 0079 não mudaram desde a 1ª rodada.

Queries verificadas:
- `SuspensaoRepository` (`packages/core/src/ia/suspensao.repository.ts`): mudou só o docblock, e o escopo pelo contexto continua o da 1ª rodada.
- `porFuncaoEData` saiu de `packages/core/src/index.ts`. Agora só `suspensao.ts`, `suspensao.repository.ts` e `suspensao.test.ts` a usam, por import interno, e nenhum consumidor fora do pacote quebra.
- A limpeza de `auditoria` no `afterEach` agora filtra por escola do caso, pela ação `funcao.suspensa` e pela entidade `suspensao_de_funcao`. Ela apaga só o que o caso de convivência com a 0079 insere e não alcança linha de outra suíte.

Teste de isolamento: presente e efetivo.
- `packages/core/src/ia/suspensao.test.ts` agora exige a mensagem exata "consulta com escopo sem escola no contexto". Antes bastava qualquer `toThrow()`, que passaria também com um erro sem relação com o escopo. A asserção ficou mais forte.
- O caso "sem escola no contexto, lança antes de ler" de `ia.int.test.ts` não foi tocado.

Bloqueantes: nenhum.

Recomendações:
- A recomendação da 1ª rodada (a cerca deve fixar que o escritor da `suspensao_pela_turmma` escreve só nessa tabela e só por rota da operação) foi levada para a tarefa 3.0 e está registrada em `tasks/prd-agentes/1_task.md`, em "Recomendações sem aplicar". Conferir lá.
- A linha "em todas" (`escola_id` nulo) sem rotina de expurgo está registrada no `TODO.md`, com o Arquiteto como dono e prazo antes da F12. Não é vazamento entre escolas. Fica para a validação.

## infra-guardian · 2ª rodada · APROVADO · 2026-12-16 23:08:03 · `tasks/prd-agentes/1_task.md`

VEREDITO: APROVADO
Caminho quente tocado: nenhum
Rate limit: ok
Fila e prioridade: ok
Concorrência: protegida
Índice e paginação: ok
Degradação de IA: não se aplica
Migration: compatível
Métrica e alerta: ok
Bloqueantes: nenhum
Recomendações:
- Não ficou recomendação nova. Conferi o que o diff da rodada 1 para a 2 afeta:
  - `porFuncaoEData` saiu de `packages/core/src/index.ts`. Só `packages/core/src/ia/suspensao.ts`, `suspensao.repository.ts` e `suspensao.test.ts` o usam, e os três pelo caminho relativo.
  - O `afterEach` de `packages/core/src/db/schema/mvp/mvp-tables.int.test.ts:1481` apaga agora só a ação `funcao.suspensa` em `suspensao_de_funcao`. É a única auditoria que o `describe` grava (linha 1588).
  - Nada do diff toca rota, fila, gateway de IA ou SQL de migration.
- A dívida que pedi na rodada 1 entrou em `TODO.md`. Lá estão:
  - o `execucao_agente_no_limite_idx` criado sem `concurrently`;
  - o `DROP`, o `ADD ... NOT VALID` e o `VALIDATE` de `auditoria_escola_ou_operacao_global` dentro do `migrar`;
  - o repasse do dono do `VALIDATE` da 0078, que agora é quem abrir o staging.

  Vai ser cobrada na migration que abrir o staging, antes do primeiro dado real.

## conformidade-reviewer · 2ª rodada · APROVADO · 2026-12-16 23:08:09 · `tasks/prd-agentes/1_task.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum novo. O diff mexe só em um comentário, um teste, a exportação pública, a documentação e o `TODO.md`. Todos com autor humano? sim (nada mudou desde a 1ª rodada aprovada).
Decisão autônoma sobre aluno: ausente
Aprovação registrada: ok
Supervisão do tutor: ok (o diff não toca o tutor)
Autonomia declarada e visível: sim (sem mudança. O selo das duas origens na Governança ficou com a tarefa 5.0, e a auditoria `funcao.*_pela_turmma` ficou com a subtarefa 3.4, como está registrado em "Recomendações sem aplicar")

**O que conferi das correções**
- **Item 1, o docblock, que era recomendação minha:** foi trocado, mas a frase nova afirma algo falso (primeira recomendação abaixo).
- **Itens 2 a 8:** estão aplicados como a ordem pede.
  - `porFuncaoEData` saiu do `index.ts` e só aparece dentro de `packages/core/src/ia/`.
  - A limpeza do `afterEach` agora pega só `acao = 'funcao.suspensa'` e `entidade = 'suspensao_de_funcao'`, que é o que o caso da linha 1588 insere.
  - Os valores de teste com nome de pessoa viraram dado sintético.
  - O `docs/lgpd.md` não se contradiz mais e aponta a dívida no `TODO.md`.
  - O `TODO.md` traz a 0079 e a linha global sem rotina que a apague.
- **O que ficou sem aplicar:** a recusa do motivo `a_pedido_da_escola` sem campo de quem pediu tem justificativa. Não afeta a regra 70.

Bloqueantes: nenhum

Recomendações:
1. **O comentário novo diz algo que o código não faz.** Fica em `packages/core/src/ia/suspensao.repository.ts:21-22`, que agora diz: "Hoje nenhum código recusa a aprovação; **a partir da 6.0** (agentes), o lote de `correcao_de_objetiva` [...] passa[m] a só se rejeitar". Isso é falso para o lote.
   - Hoje `aprovarLote` já recusa a aprovação com a função suspensa, em `apps/api/src/atividade/correcao/correcao.service.ts:313`, que chama `exigirFuncaoAtiva(..., 'correcao_de_objetiva')`.
   - Isso é testado em `apps/api/src/atividade/correcao/correcao.int.test.ts:401` e `:439` ("o lote pendente não se aprova [...]; rejeitar continua valendo").
   - O texto da 1ª rodada estava certo quanto ao lote. Só a parte da adaptação era futura.
   - Correção sugerida: algo como "o lote de `correcao_de_objetiva` já só se rejeita (AIA da correção, 1.7; `correcao.service.ts`, `aprovarLote`); a entrega de adaptação passa a só se rejeitar a partir da 6.0 (AIA da adaptação, 1.7 e 1.9)".
   - Não bloqueia porque o comportamento está certo e testado; só o comentário está errado. Mas foi a correção do meu próprio item que criou a frase falsa, então vale acertar antes do commit, para a 6.0 não reimplementar o que já existe.
2. **Sem mudança da 1ª rodada:** as recomendações de conformidade estão no destino certo (tarefa 5.0 e subtarefa 3.4). Na rodada da 3.0, confira que a auditoria de cada escola afetada leva "Turmma" e nunca o apelido do operador.

## privacy-guardian · 2ª rodada · APROVADO · 2026-12-16 23:08:34 · `tasks/prd-agentes/1_task.md`

VEREDITO: APROVADO

Esta rodada conferiu só o diff desde a 1ª rodada (6ee9301f → 58225701), mais o que ele afeta. Depois de 58225701, a árvore de trabalho só mudou em registros de processo: a tabela "Revisões" de `tasks/prd-agentes/1_task.md` e os arquivos em `tasks/prd-agentes/achados/`. O código auditado é o mesmo.

Campos pessoais tocados: nenhum campo novo. A linha de retenção do apelido do operador (`suspensao_pela_turmma.suspensa_por` e `retomada_por`) foi reescrita em `docs/lgpd.md`.

Fora da tabela de dados do docs/lgpd.md: nada. A contradição que eu tinha apontado na 1ª rodada foi corrigida. O texto agora usa só `registro_de_decisao`, como em `CLASSIFICACAO_DAS_TABELAS`, e já não cita `auditoria_operacao`. Diz que as linhas das escolas saem pela rotina da F12, que precisa apagá-las antes de apagar a escola porque a FK é `no action`. E diz, sem esconder, que hoje nenhuma rotina apaga a linha "em todas", apontando para o item do `TODO.md`.

Autorização por objeto: ok. O diff não toca rota nem consulta. No `SuspensaoRepository` só mudou o docblock, que agora diz "a partir da 6.0" e não afirma mais o que o código ainda não faz.

Logs: limpos. O diff não acrescenta nenhum log.

Auditoria: presente. Nada do diff muda onde a auditoria é gravada. O `afterEach` de `packages/core/src/db/schema/mvp/mvp-tables.int.test.ts:1481` agora só apaga a ação `funcao.suspensa` em `suspensao_de_funcao` das escolas do caso. É a única auditoria que esse `describe` grava, então a limpeza não alcança registro de outra suíte.

Envio externo: nenhum envio novo neste diff.

Seed/fixture: sintético. A correção que recomendei na 1ª rodada foi aplicada. `'Joaquim Paes'`, `'joaquim@turmma.com'` e `'gabriel-s'` viraram `'Pessoa Sintetica'`, `'pessoa@exemplo.invalid'` e `'operador-b'`. Procurei por `Joaquim`, `gabriel` e `@turmma.com` no arquivo e não sobrou nada.

Conferência das correções da 1ª rodada que eram minhas (só recomendações, nenhuma exigida):
- Os nomes de pessoa real nas fixtures foram trocados (item 4 da ordem).
- A retenção da linha global ficou coerente com a classificação no `docs/lgpd.md` (item 7).
- O `TODO.md:348` registra quem apaga a linha "em todas", com o Arquiteto como dono e prazo antes da F12. Registra também que a rotina tem de apagar as linhas da escola antes de apagar a escola, por causa da FK (item 8).

Quanto ao resto do diff: tirar `porFuncaoEData` da exportação pública não quebra quem a usa. Os três arquivos que a importam estão em `packages/core/src/ia/` e usam o caminho relativo. E o `toThrow` com a mensagem certa deixa o teste de escopo mais forte.

Pergunta de fechamento: a resposta é a mesma da 1ª rodada. Esta tabela não guarda pessoa da escola e fica de fora do arquivo do titular, de propósito. O diff não muda isso.

Bloqueantes: nenhum.

Recomendações: nenhuma nova. A dívida da linha "em todas" sem rotina de expurgo fica para a validação e para a F12, registrada em `TODO.md`.

## test-engineer · 2ª rodada · APROVADO · 2026-12-16 23:08:34 · `tasks/prd-agentes/1_task.md`

VEREDITO: APROVADO

Cenários exigidos (esta rodada audita só o diff desde a 1ª rodada, que foi aprovada sem correções exigidas):
- A limpeza mais estreita da auditoria no `afterEach` ainda apaga tudo o que o bloco grava.
- As fixtures novas do apelido continuam caindo nos mesmos checks.
- A asserção do erro "sem escola no contexto" agora confere a mensagem certa.
- Tirar `porFuncaoEData` da exportação pública não quebra quem a usa.
- O "Como testar" do documento cita testes que existem.

Cobertos:
- **Limpeza da auditoria** (`packages/core/src/db/schema/mvp/mvp-tables.int.test.ts:1481`): o bloco grava na `auditoria` num lugar só (linha 1588), com `funcao.suspensa` / `suspensao_de_funcao`. O helper `suspender` (linha 366) grava apenas em `suspensao_de_funcao`. A limpeza restrita cobre tudo o que o bloco cria e deixa de apagar auditoria que outros blocos do arquivo gravaram.
- **Fixtures sintéticas** (linhas 1541 a 1546): `FORMATO_OPERADOR` é `^[a-z][a-z0-9-]{1,31}$`. Cada fixture nova cai pelo mesmo motivo da antiga:
  - `Pessoa Sintetica` e `Pessoa` têm maiúscula;
  - `p` é curto demais;
  - `pessoa sintetica` tem espaço;
  - `pessoa@exemplo.invalid` tem `@`.

  `operador-b` passa no formato. Os casos de recusa continuam vermelhos pelo motivo certo e saiu o nome de pessoa real das fixtures.
- **Mensagem do erro** (`packages/core/src/ia/suspensao.test.ts:75-76`): a mensagem esperada é a mesma de `requireEscolaId` (`packages/core/src/context/context-escola.ts:11`). O caso agora prova que quem lança é a falta de escola no contexto, e não qualquer outro erro, como deixava passar o `toThrow()` sem argumento.
- **Exportação de `porFuncaoEData`**: nenhum código importa a função de `@educa/core`. Os dois usos são relativos, em `packages/core/src/ia/suspensao.repository.ts:5` e em `suspensao.test.ts:3`.
- **Citações do "Como testar"**: o `describe` "a suspensão pela Turmma e o índice do limite (agentes, 1.0; migration 0079)" existe, assim como o `describe` da cerca em `apps/api/test/architecture.test.ts:636`, o caso "a varredura pega o uso em qualquer forma…" na linha 666 e o arquivo `packages/core/src/db/migracao-agentes.int.test.ts`.
- **Docblock, `docs/lgpd.md` e `TODO.md`**: só texto, sem cláusula nova de produção, então nenhum bloco de mutação novo é exigido.
- **Execução**: rodei `npx vitest run packages/core/src/ia/suspensao.test.ts` (6 casos passando) e o bloco "suspensão pela Turmma" de `mvp-tables.int.test.ts` no projeto de integração (10 casos passando).

Bloqueantes: nenhum.

Recomendações:
- Concordo com o adiamento das minhas duas recomendações da 1ª rodada para a tarefa 3.0, como registrado em "Recomendações sem aplicar": restringir a limpeza das linhas "em todas" aos ids criados por cada caso, e o teste de corrida com dois `POST` em paralelo. A 1.0 não tem quem escreva por rota, e o arquivo roda sozinho (`fileParallelism: false`). Na 3.0, os dois passam a ser exigência.

## revisor-geral · 2ª rodada · REPROVADO · 2026-12-16 23:08:41 · `tasks/prd-agentes/1_task.md`

**VEREDITO: REPROVADO**

**Escopo:** respeitado

**Aderência à Tech Spec:** ok

**Portão local:** carimbo válido (typecheck, lint, segredo, dependências, unidade, alvo)

**Bloqueantes:**

- **O docblock novo diz o contrário do que o código faz numa salvaguarda do CNE.** Arquivo: `packages/core/src/ia/suspensao.repository.ts:66-67`.
  - O texto novo diz: "Hoje nenhum código recusa a aprovação; **a partir da 6.0** (agentes), o lote de `correcao_de_objetiva` e a entrega de adaptação de uma função suspensa passam a só se rejeitar".
  - Isso está errado para o lote da correção. Hoje `aprovarLote` já recusa a aprovação com a função suspensa: `apps/api/src/atividade/correcao/correcao.service.ts:313` chama `await exigirFuncaoAtiva(new SuspensaoRepository(tx), 'correcao_de_objetiva')` dentro da transação.
  - A 6.0 (`tasks/prd-agentes/6_task.md`) só trata a adaptação. O texto antigo estava certo sobre a correção ("enquanto isso só se rejeita"); o único erro dele era a adaptação. A recomendação 1 da ordem foi aplicada além da conta e criou uma afirmação falsa.
  - Por que bloqueia: esse docblock descreve a regra da suspensão, e a própria 6.0 manda o implementador dela atualizá-lo ("o docblock acompanha"). Do jeito que está, quem ler entende que a aprovação da correção de objetiva com a função suspensa é permitida hoje, o que é o contrário da AIA da correção, 1.7.
  - Correção exigida: deixar o lote de `correcao_de_objetiva` como regra que já vale hoje (aprovação recusada, `correcao.service.ts` › `aprovarLote`) e deixar "a partir da 6.0" só para a entrega de adaptação. Por exemplo: "...com a exceção do lote de `correcao_de_objetiva`, que enquanto isso só se rejeita (AIA da correção, 1.7); a entrega de adaptação passa a só se rejeitar a partir da 6.0 (AIA da adaptação, 1.7 e 1.9)."

**As outras sete correções da ordem `.processo/ordens/1_task-r1.md` foram feitas e estão certas:**
- `porFuncaoEData` saiu do `index.ts`, e ninguém fora de `packages/core/src/ia/` a importa.
- `rejects.toThrow` agora confere a mensagem.
- O `afterEach` só apaga a auditoria que o caso grava: `funcao.suspensa` / `suspensao_de_funcao`, a mesma da linha 1588.
- As fixtures de teste agora são sintéticas.
- Os testes citados em "Como testar" existem: o `describe` da linha 1470, os casos das linhas 1523 e 1562, `migracao-agentes.int.test.ts` e o `describe` da linha 636 do `architecture.test.ts`.
- A linha do `docs/lgpd.md` não se contradiz mais e cita o item do `TODO.md` pelo título exato.
- O `TODO.md` ganhou a 0079 (índice, check e repasse do dono do `VALIDATE` da 0078) e a dívida da linha global.

**Recomendações:**
- A tabela "Recomendações sem aplicar" do `1_task.md` repete a da ordem. Ao corrigir o docblock, nenhuma linha dela muda; só confira se algum bloco de "Mutações" cita o texto antigo do docblock.

## revisor-geral · 3ª rodada · APROVADO · 2026-12-16 23:39:12 · `tasks/prd-agentes/1_task.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok
Portão local: carimbo válido (typecheck, lint, segredo, dependências, unidade, alvo)
Bloqueantes: nenhum
Recomendações:
- A correção exigida na 2ª rodada foi feita. O docblock de `packages/core/src/ia/suspensao.repository.ts:19-22` agora diz que o lote de `correcao_de_objetiva` só se rejeita desde já, porque `aprovarLote` recusa a aprovação. É o que o código faz em `apps/api/src/atividade/correcao/correcao.service.ts:313`. O "a partir da 6.0" ficou só na entrega de adaptação.
- Outro ponto do código chama a mesma checagem: `apps/api/src/atividade/discursiva/correcao-discursiva.service.ts:87`, que recusa a reabertura de discursiva quando a função está suspensa. Isso não contradiz o docblock, porque reabrir cria lote novo, ou seja, é "execução nova", e não aprovação. Se o docblock quiser listar todos os pontos que leem a suspensão, pode citar esse também. É só redação.
- A frase do docblock ficou longa, com três orações ligadas por ponto e vírgula. Dividir em duas frases, uma para o lote que já vale e outra para a adaptação a partir da 6.0, facilitaria a leitura.
