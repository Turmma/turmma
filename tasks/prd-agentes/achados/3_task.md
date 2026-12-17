# Achados das revisões — `tasks/prd-agentes/3_task.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## infra-guardian · 1ª rodada · APROVADO · 2026-12-17 02:59:36 · `tasks/prd-agentes/3_task.md`

VEREDITO: APROVADO
Caminho quente tocado: nenhum. São só rotas da Operação, `/v1/operacao/escolas/:id/funcoes`, usadas pelo operador da equipe Turmma. O que muda numa rota que a escola usa é o `AuditoriaRepository.listDaEscola`, e a mudança se resume a passar cada registro por `autorParaAEscola` depois da mesma query de antes.
Rate limit: ok. As três rotas usam `@OperacaoRoute`, que conta o limite por operador (`rl:op:{sub}`), não por IP. Um teste prova: acima do limite um operador recebe 429, e outro operador atrás do mesmo IP continua passando.
Fila e prioridade: ok. Nada vai para a fila, e nada demora no request: uma transação curta com um `insert`/`update` e duas leituras pequenas.
Concorrência: protegida.
- Dois pedidos de suspender a mesma função: o índice único parcial `suspensao_pela_turmma_uma_vigente` com `onConflictDoNothing` decide (`suspensao-pela-turmma.repository.ts:43`).
- Dois pedidos de retomar: o `update … where retomada_em is null returning` decide (`:55-59`).
- A auditoria só é gravada com a linha devolvida (`funcoes.service.ts:81`, `:101`).
- Há dois testes de corrida com `WriteBlockTrigger` e `esperarNaTrava`, e cada um confere que ficou uma linha e uma auditoria.
- O operador desativado no meio da escrita (E11) também tem teste.
Índice e paginação: ok. A `suspensao_pela_turmma` não cresce com aluno: tem no máximo uma linha vigente por função e escola, mais o histórico das suspensões. A listagem tem sete itens fixos. Nenhuma das consultas tem junção que dependa da estatística de uma escola recém-criada.
Degradação de IA: não se aplica. Nenhuma chamada de modelo nesta tarefa, e o teste da execução pendente confere que o modelo não foi chamado nenhuma vez.
Migration: não se aplica. Esta tarefa não traz migration; a tabela e o índice parcial vêm da tarefa anterior.
Métrica e alerta: ok. Fora do caminho quente, e não há alerta novo.
Bloqueantes: nenhum.
Recomendações:
- `apps/api/src/operacao/funcoes/suspensao-pela-turmma.repository.ts:75`: o `where (escola_id = $1 or escola_id is null) and retomada_em is null` não aproveita o índice `(funcao, escola_id)`, porque a coluna da frente é `funcao`. Com a tabela do tamanho que tem, a varredura inteira não pesa. Se a mesma leitura passar a rodar por pedido no caminho do tutor ou da ferramenta (a checagem de suspensão), vale um índice parcial que comece por `escola_id` com `where retomada_em is null`, medido com `EXPLAIN`.
- `apps/api/src/operacao/funcoes/funcoes.service.ts:68`: o `GET` faz o `existe` e a leitura fora de uma transação. Não há risco de dado (no pior caso a lista sai sem suspensão para uma escola apagada entre as duas leituras), mas o comportamento poderia ficar registrado no docblock.

## tenancy-guardian · 1ª rodada · APROVADO · 2026-12-17 02:59:37 · `tasks/prd-agentes/3_task.md`

VEREDITO: APROVADO

Tabelas verificadas: nenhuma tabela nova nesta tarefa. `suspensao_pela_turmma` já existia, criada na 1.0. Tem `escola_id` que pode ser nulo: a linha nula é a suspensão "em todas as escolas", exceção da regra 10, item 1, registrada em `docs/modelo-de-dados.md` e coberta pelo `architecture.test.ts`. Não tem `anoLetivoId`, de propósito: a suspensão é da função e atravessa a virada do ano. O id é UUID (`uuidv7()`) e `escola_id` tem chave estrangeira para `escola`. Também verifiquei a `auditoria`, que só ganhou as ações `funcao.suspensa_pela_turmma` e `funcao.retomada_pela_turmma` na escola do contexto.

Queries verificadas:
- `apps/api/src/operacao/funcoes/suspensao-pela-turmma.repository.ts`:
  - `suspender` (:39-46): `insert` com a escola do caminho e `onConflictDoNothing` sobre o índice parcial `(funcao, escola_id)`.
  - `retomar` (:54-61): o `where` filtra por `escola_id = :id`, `funcao` e `retomada_em is null`. Não alcança a linha nula ("em todas") nem a de outra escola.
  - `vigentesDaEscola` (:65-77): lê a linha da escola ou a nula, e só as vigentes.
- `apps/api/src/operacao/funcoes/escola-do-caminho.repository.ts:13`: `existe` devolve só sim ou não.
- `SuspensaoRepository.vigentes()`: lê a escola do contexto, que `noContextoDaEscola` monta com o `:id` do caminho, nunca com o corpo.
- `AuditoriaRepository.listDaEscola` (`packages/core/src/auditoria/auditoria.repository.ts:60-70`): o escopo pela escola do contexto não mudou, e o autor agora passa por `autorParaAEscola`.

Nas rotas, o `:id` passa pelo `IdPipe` e a `:chave` por um pipe que responde `NAO_ENCONTRADO`. O corpo é estrito: só o `motivo` no suspender, vazio no retomar. Nenhuma rota aceita `escolaId` no corpo ou na query. A escola no caminho é o padrão do painel do operador (D76, Tech Spec §6). Pessoas de escola não alcançam as três rotas: a varredura C46 de `operacao-isolamento.int.test.ts` agora as inclui. Escola inexistente, id que não é UUID, chave fora do catálogo e "não está suspensa" devolvem o mesmo corpo `NAO_ENCONTRADO`, e o teste compara os corpos. Nenhum caminho alcança a camada de rede.

Teste de isolamento: presente e efetivo. Conferi mentalmente cada cláusula de escopo:
- Sem o `escola_id` no `where` do `retomar`, o caso `operacao-funcoes.int.test.ts:397` ("retomar em A com a B suspensa") falha: a retomada em A fecharia a de B, e o teste espera 404 com a de B ainda vigente.
- Sem o filtro de escola em `vigentesDaEscola`, o caso `:189` falha: o `GET` de A traria a suspensão de B.
- Se a auditoria fosse gravada fora da escola do caminho, o caso `:425` falha, porque confere que nada foi auditado em B.

Bloqueantes: nenhum.

Recomendações:
- `apps/api/src/operacao/funcoes/` tem quatro métodos `@Unscoped`: três em `SuspensaoPelaTurmmaRepository` e um em `EscolaDoCaminhoRepository`. A regra 10, item 9, diz que um terceiro no mesmo módulo já indica problema no desenho. Aqui está justificado pela Tech Spec §6 e pelo precedente do `PainelRepository`/`OperadorRepository`. Mesmo assim, vale registrar na retro que a área da operação é exceção declarada a essa contagem, para que ninguém a use como precedente fora dela.
- A 4.0 vai gravar a linha "em todas" com `escola_id` nulo. Um caso que suspende em todas e depois chama `retomar` pela rota de uma escola já existe (`:383`). Quando a 4.0 entrar, esse caso deve continuar provando que a rota da escola nunca fecha a linha nula.

## conformidade-reviewer · 1ª rodada · APROVADO · 2026-12-17 02:59:40 · `tasks/prd-agentes/3_task.md`

VEREDITO: APROVADO

Esta tarefa não grava nota nem decide nada sobre aluno, e o tutor não muda. Revisei o diff da tarefa 3.0 e o que ele afeta. Não rodei a suíte: os casos citados abaixo vêm de ler `apps/api/test/operacao-funcoes.int.test.ts`.

Caminhos de escrita em Nota: nenhum. O diff só escreve em `suspensao_pela_turmma` e em `auditoria`. Todos com autor humano? Não se aplica.

Decisão autônoma sobre aluno: ausente. Suspender uma função só bloqueia o que a IA ainda ia fazer. A execução pendente termina como `falhou` com `FUNCAO_SUSPENSA`, `resultado: null` e sem chamar o modelo. Nada é aprovado, rejeitado ou publicado sozinho sobre o aluno.

Aprovação registrada: ok. Nenhuma saída de IA nova nasce aqui, e a exceção do tutor (D47) não é usada em outro agente.

Supervisão do tutor: ok, porque a tarefa não mexe nele. A suspensão de `tutor_com_o_aluno` só desliga a função e não cria uso que o professor não veja.

Autonomia declarada e visível: sim, sem mudança. O que a Governança mostra sobre a suspensão pela Turmma é da 5.0. A suspensão da Turmma e a da coordenação são independentes, e nenhuma das duas retoma a outra: as quatro combinações têm teste, em `operacao-funcoes.int.test.ts:338-394`.

Auditoria (item 6): responde quem e quando.
- Suspender e retomar gravam `funcao.suspensa_pela_turmma` e `funcao.retomada_pela_turmma` em `apps/api/src/operacao/funcoes/funcoes.service.ts:158` e `:179`. Ficam na mesma transação da escrita, com o autor conferido e o motivo de lista fechada.
- A segunda suspensão e a segunda retomada não duplicam o registro.
- A escola lê o autor como "Turmma" e a Operação guarda o apelido. Isso não esconde quem aprovou saída de IA: `autorUsuarioId` passa intacto, em `packages/core/src/auditoria/autor-para-a-escola.ts:21`, e o teste unitário cobre os dois lados.

Supervisão e vigilância (item 7) e professor (itens 8 e 9): nada no diff mede professor ou aluno. O `GET` mostra à Operação a suspensão da coordenação sem dizer quem suspendeu, e o teste busca o id da coordenadora no corpo da resposta (`operacao-funcoes.int.test.ts:186`). O motivo nunca é texto livre, e o caso com "a professora Ana…" é recusado.

D55 (sem nota em discursiva e redação): nenhum campo, prompt ou contrato do diff toca nota, conceito ou devolutiva.

Bloqueantes: nenhum.

Recomendações:
1. `packages/core/src/auditoria/auditoria.repository.ts:69` agora mostra como "Turmma" **todo** registro feito por operador na auditoria da escola, e não só os da suspensão. Isso inclui `retencao.ajustada`, `convite.criado`, `convite.revogado`, a redefinição de segundo fator e `escola.reclassificada`. Mas a linha da retenção em `docs/lgpd.md:116` diz que o apelido serve à "prestação de contas à escola sobre quem mudou o prazo de guarda dela". O doc e o código divergem. É preciso alinhar o texto ("a escola lê 'Turmma'") ou registrar a decisão. Não fere a regra 70; quem decide é o `privacy-guardian`.
2. O que acontece com uma entrega ou um lote de objetiva já pendente de aprovação quando a Turmma suspende `correcao_de_objetiva` é da 6.0 ("aprovar × suspender"). Ao auditar a 6.0, conferir que a suspensão não descarta nem publica nada sozinha: o pendente continua pendente, ou só se rejeita por decisão humana registrada.
3. A seção "Recomendações sem aplicar" de `tasks/prd-agentes/3_task.md` ainda diz "Nenhuma até agora". Registrar lá os itens 1 e 2 para a validação e a retro.

Arquivos que li:
- apps/api/src/operacao/funcoes/funcoes.service.ts
- apps/api/src/operacao/funcoes/suspensao-pela-turmma.repository.ts
- packages/core/src/auditoria/autor-para-a-escola.ts
- packages/core/src/auditoria/auditoria.repository.ts
- packages/core/src/auditoria/acoes.ts
- apps/api/test/operacao-funcoes.int.test.ts
- docs/lgpd.md

## privacy-guardian · 1ª rodada · APROVADO · 2026-12-17 03:00:09 · `tasks/prd-agentes/3_task.md`

VEREDITO: APROVADO

**Campos pessoais tocados:** só um, o apelido do operador da Turmma. Ele é gravado em `suspensao_pela_turmma.suspensa_por` / `retomada_por` e em `auditoria.autor_operador`. A tarefa não toca nenhum dado de aluno, professor ou família. A suspensão da coordenação aparece para a Operação só com a data e o motivo, que vem de lista fechada. O id de quem suspendeu não sai: `funcoes.service.ts:46` monta o objeto campo a campo, o esquema estrito confere, e o teste `operacao-funcoes.int.test.ts:186` busca no corpo o id da coordenadora e não o encontra.

**Fora da tabela de dados do docs/lgpd.md:** nada. As duas linhas que valem estão lá, com finalidade e retenção: "Apelido do operador Turmma na suspensão de função pela Turmma", da tarefa 1.0, e "Identificador do operador Turmma na auditoria". Esta tarefa atualizou a segunda para citar `autorParaAEscola` e as duas ações novas.

**Autorização por objeto:** ok.
- As três rotas são `@OperacaoRoute`, com guarda, segundo fator e `rl:op`.
- O autor é sempre o da sessão, conferido dentro da transação (`escrita-do-operador.ts:12`). Um corpo com `autor` é recusado com `ENTRADA_INVALIDA`, pelo esquema estrito.
- Recebem a mesma resposta `NAO_ENCONTRADO`: escola que não existe, id que não é UUID, chave fora do catálogo e retomar o que não está suspenso. No `GET` isso vem de `EscolaDoCaminhoRepository.existe`; no `POST`, da chave estrangeira (`23503`).
- O `retomar` filtra pela escola do caminho, e trocar o id não alcança a suspensão de outra escola.
- A varredura C46 confirma que nenhuma sessão de escola chega às três rotas.

**Logs:** limpos. `funcoes.service.ts:85` e `:111` registram só o nome do evento e os ids do contexto (escola, operador, requisição). O teste busca o apelido, a função e o motivo nas linhas de log e não os encontra.

**Auditoria:** presente. Suspender e retomar gravam `funcao.suspensa_pela_turmma` e `funcao.retomada_pela_turmma` na escola, na mesma transação, só quando uma linha nasce ou é fechada. O `depois` e o `antes` usam esquema estrito, sem apelido e sem texto livre (teste em `acoes.test.ts`). `listDaEscola` agora devolve o autor como "Turmma" (`auditoria.repository.ts:69`), e o teste confirma que o apelido não aparece em nenhum registro lido pela escola. A leitura da Operação não toca dado de aluno, então essa leitura não precisa de auditoria.

**Envio externo:** nenhum. Não há chamada a provedor de IA, e o teste da execução pendente confirma zero chamadas ao modelo.

**Seed/fixture:** sintético ("Colégio Sintético das Funções", `ana-ops`, `operador-teste`).

**Pergunta de fechamento:** a tarefa não guarda nada sobre aluno. A `suspensao_pela_turmma` fica fora do arquivo do titular, e isso está escrito no `docs/lgpd.md`. A resposta à secretaria continua a mesma de antes desta tarefa.

**Verificação:** os testes de unidade (5 arquivos, 172 casos) e os de integração (`operacao-funcoes`, `ops-escola` e `auditoria.int`, 75 casos) passam.

**Bloqueantes:** nenhum.

**Recomendações:**
1. **"rotina" também vira "Turmma".** `autorParaAEscola` (`packages/core/src/auditoria/autor-para-a-escola.ts:22`) troca qualquer `autorOperador` não nulo por "Turmma", inclusive `'rotina'`. Esse autor aparece, por exemplo, no `extrair-pdf.ts` do worker e na eliminação pelo expurgo (`expurgo-da-escola.repository.ts:487`). A escola deixaria de distinguir um ato automático de um ato de alguém da equipe, o que pesa na pergunta "quem fez" da regra 70, item 6. Não é vazamento, por isso não bloqueia. Sugestão: deixar `AUTOR_DA_ROTINA` passar como está e cobrir isso com um caso no `autor-para-a-escola.test.ts`. Vale levar ao `conformidade-reviewer`.
2. **Nada impede outra leitura da auditoria pela escola.** A regra "toda leitura da escola passa por `autorParaAEscola`" hoje depende só da nota no `TODO.md`. Quando a F12 abrir uma rota ou exportação da auditoria, vale uma guarda estática: nenhum `select` de `auditoria.autorOperador` fora do `AuditoriaRepository`.
3. **O tipo agora mente para a Operação.** `RegistroAuditado.autorOperador` passou a ser `'Turmma' | null`. Se um dia a Operação precisar ler o apelido na auditoria, vai precisar de outro tipo e de outro método; hoje a leitura não tem nenhum chamador em produção.

Arquivos auditados:
- `apps/api/src/operacao/funcoes/funcoes.service.ts`
- `apps/api/src/operacao/funcoes/funcoes.controller.ts`
- `apps/api/src/operacao/funcoes/suspensao-pela-turmma.repository.ts`
- `apps/api/src/operacao/funcoes/escola-do-caminho.repository.ts`
- `apps/api/src/operacao/escrita-do-operador.ts`
- `packages/core/src/auditoria/autor-para-a-escola.ts`
- `packages/core/src/auditoria/auditoria.repository.ts`
- `packages/core/src/auditoria/acoes.ts`
- `packages/shared/src/operacao/funcoes.ts`
- `docs/lgpd.md`
- `apps/api/test/operacao-funcoes.int.test.ts`

## revisor-geral · 1ª rodada · APROVADO · 2026-12-17 03:00:16 · `tasks/prd-agentes/3_task.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok
Portão local: carimbo válido (typecheck, lint, segredo, dependências, unidade, alvo)
Bloqueantes: nenhum

**Escopo.** As seis subtarefas estão feitas. Os contratos da 4.0 em `packages/shared/src/operacao/funcoes.ts` entram aqui porque o documento pede. Nenhuma rota da 4.0 foi registrada: a linha "em todas" dos testes é gravada por SQL. `acoes-por-alvo.ts` não foi alterado, e isso está certo: a `entidade_id` é a suspensão, não uma pessoa.

**Spec.** Cada uma das cinco divergências da tabela da tarefa está escrita no parágrafo "Agentes, 3.0" da `techspec.md` §4 e no `cenarios.md` §2. Conferi o resto contra a spec e está de acordo:
- Suspender e retomar seguem a §5, itens 1, 2 e 5: `insert … on conflict do nothing` sobre o índice parcial, `update … returning` com `retomada_em is null`, auditoria só com a linha devolvida, e `autorParaAEscola` em `listDaEscola`.
- O mesmo `NAO_ENCONTRADO` vale para escola inexistente (pelo `existe` no `GET` e pela FK `23503` no `POST`), para id que não é UUID, para chave fora do catálogo e para retomar o que não está suspenso.
- O `@Unscoped` segue o prefixo "painel do operador", e a cerca do `architecture.test.ts` ganhou o escritor com a lista exata de métodos.
- `listDaEscola` não tem chamador em produção, então trocar o apelido por "Turmma" em todo registro de operador só muda o que os testes leem (`ops-escola.int.test.ts`). É o que a §5, item 5, pede.

**Recomendações (não bloqueiam):**
1. A linha "Log" da `techspec.md` §7 (`tasks/prd-agentes/techspec.md:119`) ainda diz "ids, tarefa, função, código" e só cita `operacao.funcao.suspensa`. A divergência na tabela da tarefa aponta para essa linha, mas ela não foi editada. Alinhar a linha: tirar "função" e acrescentar `operacao.funcao.retomada`.
2. `apps/api/src/operacao/escrita-do-operador.ts:21` e `:29`: `naEscola` e `noContextoDaEscola` são dois jeitos quase iguais de pôr a escola no contexto. O primeiro mantém o `operadorId` da requisição, o segundo o descarta. O porquê dessa diferença não está escrito em nenhum dos dois. Pôr uma frase no docblock, ou juntar os dois num helper com um parâmetro.
3. `apps/api/src/operacao/funcoes/funcoes.service.ts:40`: o `flatMap(... ? [s] : []).find(...)` só existe para estreitar o tipo da união `SuspensaoVigente`. Um type guard (`(s): s is … => s.origem === 'coordenacao'`) dentro de um `find` só se lê melhor.
4. No mesmo arquivo, `funcoesDaEscola` (`:67-69`) faz as duas leituras da montagem (a da Turmma e a da porta) fora de uma transação. Na prática não importa, mas os `POST` montam a função dentro da `tx`, e o `GET` poderia fazer o mesmo, para as três origens virem da mesma foto.

## test-engineer · 1ª rodada · REPROVADO · 2026-12-17 03:01:56 · `tasks/prd-agentes/3_task.md`

VEREDITO: REPROVADO

**Cenários exigidos:**
- **Caminho feliz:** a Turmma suspende `conversa_e_ferramentas` em A, o POST de A recusa e o de B conclui; depois da retomada, A aceita.
- **Suspensão com trabalho já na fila:** a execução pendente de A, criada antes da suspensão, falha sem chamar o modelo e sem gravar consumo.
- **Leitura:** o GET com as três origens juntas (em todas, nesta escola, coordenação), sem mostrar quem suspendeu pela coordenação.
- **Isolamento:** o GET de A com B suspensa pela Turmma e pela coordenação; retomar em A com B suspensa.
- **Entrada recusada:** motivo fora da lista ou texto livre; corpo com autor ou com escola; id que não é UUID; chave fora do catálogo; escola que não existe. Todos respondem o mesmo `NAO_ENCONTRADO`, nunca 500.
- **Permissão:** sessão de escola ou desafio sem segundo fator recebe a resposta de rota inexistente (C46); acima do `rl:op` responde 429, e outro operador atrás do mesmo IP segue.
- **Operador desativado no meio da escrita (E11):** no suspender e no retomar.
- **RF10:** as quatro combinações entre a suspensão da Turmma e a da coordenação, mais "em todas" e "na escola" convivendo.
- **RF13:** auditoria na escola com o apelido do operador; a coordenação lê "Turmma"; log só com ids.
- **Borda:** escola sem ano letivo; suspensão com a data do banco adiantada.
- **Corridas:** suspender × suspender e retomar × retomar na mesma escola, com duas chamadas em paralelo; clique duplo em sequência.
- **Cerca do architecture.test.ts:** o escritor da tabela e os métodos `@Unscoped`.

**Cobertos:** cada linha da tabela "Testes que provam a regra" tem o seu caso, citado pelo nome. Também existem os casos fora da tabela: "em todas e na escola coexistem", "com duas funções suspensas em A" e "a suspensão com a data do banco adiantada".

As duas corridas são paralelas de verdade: `WriteBlockTrigger` mais `esperarNaTrava`, e a prova é pela contagem de linhas e de auditorias, não por tempo. O caso E11 espera na trava do autor (`ESPERA_DO_AUTOR`), não por relógio. O modelo é o adaptador falso, com contagem das chamadas. Não há `.skip` nem teste comentado.

Rodei e passaram:
- `operacao-funcoes.int.test.ts`: 32 casos.
- `architecture.test.ts` e `contracts.test.ts`: 109 casos.
- `autor-para-a-escola.test.ts`, `funcoes.test.ts` e `acoes.test.ts`: 63 casos.

Conferi a seção "Mutações" contra o diff, termo a termo. Os quarenta blocos cobrem:
- todos os termos dos três `where` do repository;
- o `returning` e o `nasceu`;
- o `onConflictDoNothing` e o `greatest`;
- os dois `??` de contexto e o `23503`;
- os dois lados do `autorParaAEscola` e o `listDaEscola`.

**Bloqueantes:**

1. **`apps/api/src/operacao/funcoes/funcoes.controller.ts:41` e `:53`: os `IdPipe` dos dois POST não têm bloco.** São cláusulas novas: sem elas, `nao-e-um-uuid` e `1837` chegam ao banco. O resultado seria `22P02`, que não é `23503`, e a resposta sairia 500 em vez de `NAO_ENCONTRADO`. O teste "escola que não existe, ou id que não é UUID, no GET e nos dois POST" ficaria vermelho, mas a seção "Mutações" só tem o bloco do `IdPipe` do GET (`:32`). A autoconferência, item 1, diz "os três pipes do controller", e o controller tem sete.
   - **Correção:** dois blocos (`@Param('id', IdPipe)` vira `@Param('id')` em `:41` e em `:53`), com `teste: … › escola que não existe, ou id que não é UUID`.

2. **`apps/api/src/operacao/funcoes/funcoes.controller.ts:56`: o pipe do corpo do `retomar` não tem bloco.** É o que torna estrito o corpo do retomar. O teste "corpo com autor, escola ou qualquer campo a mais…, no suspender e no retomar" (`operacao-funcoes.int.test.ts:226`) cobre esse caminho, mas o único bloco existente é o do pipe do suspender (`:43`).
   - **Correção:** um bloco que troque `@Body(new ZodValidationPipe(operadorEmptyBodyRequestSchema.default({})))` por `@Body()`, com `teste: … › corpo com autor, escola ou qualquer campo a mais`.

**Recomendações:**
- **`funcoes.controller.ts:54`, o `pipeDaChave` do `retomar`:** um bloco ficaria verde. `funcao` é `text`, então o `update … where funcao = 'corretor'` não acha linha e o serviço responde o mesmo `NAO_ENCONTRADO`. Não é falha de regra, mas vale uma linha no documento dizendo que, no retomar, quem decide é o `where` e não o pipe. Assim a próxima auditoria não procura esse bloco.
- **Escrita da escola numa transação só (§5, itens 1 e 2; subtarefa 3.3):** nenhum caso da 3.0 prova que a linha da suspensão e a auditoria nascem ou caem juntas. Trocar o `tx` por `this.banco` no `registro.save` (`funcoes.service.ts:81` e `:102`) deixaria tudo verde. O gatilho que faz o insert em `auditoria` lançar (`cenarios.md` §2, RF13, linha 69) é da 4.0 e só exercita o caminho "em todas". Sugiro um caso da escola com o mesmo gatilho: com a auditoria de A lançando, zero linhas vigentes e zero `funcao.suspensa_pela_turmma`.
- **`operacao-funcoes.int.test.ts:599`:** o `export type { TestOperadorSessao }` existe só para usar um import que sobrou. É melhor tirar o import do que exportar um tipo de um arquivo de teste.
- **`funcoes.service.ts:46`:** o ternário do `pelaCoordenacao` tem bloco de um lado só. O outro lado quebra com TypeError e deixaria tudo vermelho, então é só para a lista ficar coerente com a do `autorParaAEscola`.
- **Primeiro caso do arquivo:** ele depende da ordem dos casos. Hoje está protegido pelo `expect(ligada).toBe(false)`, que falha alto. Se um dia a suíte for embaralhada, isolar esse caso num `describe` próprio, com a fila dele.

Arquivos auditados:
- tasks/prd-agentes/3_task.md
- apps/api/test/operacao-funcoes.int.test.ts
- apps/api/src/operacao/funcoes/funcoes.controller.ts
- apps/api/src/operacao/funcoes/funcoes.service.ts
- apps/api/src/operacao/funcoes/suspensao-pela-turmma.repository.ts

## revisor-geral · 2ª rodada · APROVADO · 2026-12-17 03:23:10 · `tasks/prd-agentes/3_task.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok
Portão local: carimbo válido ("portão local válido para o código atual": typecheck, lint, segredo, dependências, unidade, alvo)
Bloqueantes: nenhum
Recomendações: nenhuma nova

**As três recomendações da 1ª rodada foram feitas:**
- **Linha "Log" da §7 da techspec:** agora traz `operacao.funcao.retomada` e tira a "função" do log. Bate com o log do serviço, que leva só o evento e os ids do contexto.
- **Diferença entre `naEscola` e `noContextoDaEscola`:** explicada nos docblocks dos dois, em `apps/api/src/operacao/escrita-do-operador.ts`. Um mantém o `operadorId` para o log e o outro, de propósito, não o leva.
- **GET fora de transação:** o docblock de `funcoesDaEscola`, em `apps/api/src/operacao/funcoes/funcoes.service.ts`, registra as duas leituras e o que acontece se a escola sumir entre elas. A recusa de pôr a leitura numa transação ficou registrada em "Recomendações sem aplicar".

**O que mais entrou neste diff, conferido:**
- **Dois casos novos de "uma transação só"** em `apps/api/test/operacao-funcoes.int.test.ts`. Uma trava do banco faz a confirmação falhar depois de a auditoria já estar gravada. Se a auditoria fosse gravada por outra conexão (`this.banco` no lugar do `tx`), ela ficaria e os casos falhariam: o teste derruba exatamente essas mutações. Os dois `registro.save(tx, …)` do serviço (linhas 84 e 105) são o que os blocos novos de mutação citam. A trava vale só para a escola A e é removida no `finally`.
- **Cinco blocos de mutação novos** no `3_task.md` (contagem 45, `--faltando` 0):
  - Os blocos dos `IdPipe` dos dois POST apontam para o caso da linha 297, que testa `nao-e-um-uuid` e `1837` nos dois POST.
  - O bloco do corpo vazio do `retomar` aponta para o caso da linha 219, que manda campo a mais no retomar.
- **O `pipeDaChave` do `retomar` sem bloco:** a justificativa se sustenta. O `where` do `update` sobre a coluna `text` já responde `NAO_ENCONTRADO` para a chave fora do catálogo, então a mutação que tira o pipe ficaria verde.
- **`TestOperadorSessao`:** a reexportação saiu do teste. Os outros arquivos já usam o tipo, e o carimbo do portão inclui o typecheck, então nada quebrou.
- **`docs/lgpd.md` e `TODO.md`:** a linha da retenção diz que a escola lê "Turmma". As recomendações do `privacy-guardian` e do `infra-guardian` foram para a nota da F12 no `TODO.md`, com dono, e nada foi decidido em silêncio.

**Fica de fora do meu veredito:** o `test-engineer` reprovou a 1ª rodada. Esse bloqueante é dele, e o hook segura o commit até ele aprovar.

## test-engineer · 2ª rodada · APROVADO · 2026-12-17 03:23:31 · `tasks/prd-agentes/3_task.md`

VEREDITO: APROVADO

**Cenários exigidos:**
- Caminho feliz: suspender e retomar numa escola, e o GET das sete funções.
- Bordas:
  - escola que não existe, ou id que não é UUID;
  - chave fora do catálogo;
  - retomar o que não está suspenso;
  - escola sem ano letivo;
  - retomada antes da suspensão (relógio do banco adiantado);
  - a suspensão da Turmma e a da coordenação, e as "em todas" e "na escola", convivendo (RF10).
- Permissão:
  - corpo com autor, escola ou campo a mais;
  - limite `rl:op` por operador, e não por IP;
  - operador desativado no meio da escrita (E11).
- Isolamento: A e B nos dois sentidos, e a função vizinha na mesma escola.
- Concorrência de verdade: suspender × suspender e retomar × retomar.
- Escrita e auditoria numa transação só.

**Cobertos:** todos os acima, em `apps/api/test/operacao-funcoes.int.test.ts`. O arquivo rodou verde aqui: 34 de 34.

As duas correções da 1ª rodada foram feitas:
1. **`IdPipe` dos dois POST** (`funcoes.controller.ts:41` e `:53`): há dois blocos, cada um ancorado pela linha `suspender(` ou `retomar(`, e os dois citam "escola que não existe, ou id que não é UUID". O vermelho vem pelo motivo certo:
   - **Suspender:** `nao-e-um-uuid` e `1837` chegam ao `insert`.
   - **Retomar:** os mesmos ids chegam ao `update`.

   Nos dois, o banco responde `22P02` e a resposta sai 500 em vez de 404 `NAO_ENCONTRADO`, que é o que o teste em `:303-305` exige.
2. **Pipe do corpo do retomar** (`funcoes.controller.ts:56`): o bloco tem o texto exato da linha e cita "corpo com autor, escola ou qualquer campo a mais". Sem o pipe, `{ autor }` passa e o retomar responde 200. O `esperarErro(…, 400, ENTRADA_INVALIDA)` em `:226` fica vermelho pelo motivo certo.

A recomendação da 1ª rodada também foi atendida: há dois casos novos de transação, em `:586-624`, com dois blocos (`tx` vira `this.banco`).
- O gatilho adiado (`deferrable initially deferred`) faz a confirmação falhar depois de a auditoria já estar gravada. Com `this.banco`, a auditoria já estaria confirmada à parte, e as asserções `auditoriasDaTurmma = []` (suspender) e `['funcao.suspensa_pela_turmma']` (retomar) ficariam vermelhas pelo motivo certo.
- Conferi que `auditoria.entidade_id` não tem chave estrangeira (`packages/core/src/db/schema/auditoria.ts:42`). Então a mutação não cai num `23503` → 404, o que seria vermelho pelo motivo errado.
- Os textos dos blocos batem com `funcoes.service.ts:84` e `:105`.

O `pipeDaChave` do retomar ficou sem bloco, e a justificativa se sustenta. Sem ele, a chave chega como texto ao `where funcao = …` do `update`. Nenhuma linha é achada e a resposta é o mesmo `NAO_ENCONTRADO` de `:104`. É uma mutação equivalente, sem efeito observável, e a nota na seção "Mutações" registra isso.

O resto do diff (comentários, `TODO.md`, `lgpd.md`, techspec e a remoção do export de `TestOperadorSessao`) não muda comportamento testado.

**Bloqueantes:** nenhum.

**Recomendações:**
- Os casos de transação em `operacao-funcoes.int.test.ts:591-600` criam e apagam um gatilho de restrição na tabela compartilhada `suspensao_pela_turmma`. O filtro pela `escola_id` de A evita efeito em outros testes, mas o `create trigger` e o `drop trigger` pegam um lock exclusivo e, por um instante, travam qualquer outro arquivo de teste que use a tabela em paralelo. Vale um comentário dizendo que isso é aceito, ou mover esses casos para um arquivo próprio se aparecer lentidão na esteira.
- Os dois casos de transação só conferem o 500. Também poderiam conferir que o corpo do erro é o genérico do filtro global, sem a mensagem `falha injetada na confirmação`, para provar ali mesmo que nada vaza (regra 20, item 11).
