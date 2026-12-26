# Achados das revisões — `tasks/prd-chat-e-ferramentas-professor/1_task.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## tenancy-guardian · 1ª rodada · APROVADO · 2026-12-22 12:15:53 · `tasks/prd-chat-e-ferramentas-professor/1_task.md`

VEREDITO: APROVADO

**Tabelas verificadas:** nenhuma tabela nova. `thread_agente` ganhou `titulo`, `atualizada_em` e `apagada_em`. Ela mantém `escola_id`, `ano_letivo_id`, FK composta com a escola e id UUID (`uuidv7`). Os dois índices novos começam por `escola_id`, e o `UPDATE` da migration `0080` casa a mensagem por escola e por thread.

**Queries verificadas:**
- **`conversa.repository.ts`:** em `#emUso`, `garantirThread`, `#marcarAtualizada` e `perguntaDaChave`, escola, ano e dono vêm do contexto. Em `anteriores`, a mensagem filtra escola e ano, e o dono vem pela subconsulta `#emUso`. Sem conversa em uso, a lista sai vazia.
- **`troca-de-nome.ts`:** `escola_id` do contexto no `select` e no `update` de cada faixa, agora também em `thread_agente.titulo`.
- **`leitura-do-titular.ts`:** filtra por escola e titular, só na versão `completa`.
- **Outros leitores de `thread_agente`** (`execucao.repository.ts`, `titulares.repository.ts`, expurgo da escola): não mudaram e continuam com escopo.
- **Endpoints e `@Unscoped()`:** nenhum endpoint novo. A rota de envio continua recusando `escolaId` no corpo, e a de conversa, `usuarioId` na query. Nenhum `@Unscoped()` novo.

**Teste de isolamento:** presente e efetivo. Rodei `assistente.int.test.ts` e os 47 testes passaram; as conclusões abaixo sobre remover cláusulas são por leitura, sem executar as mutações.
- **Dono:** sem `usuario_id` em `#emUso`, quebra "a conversa mais nova da colega, e a de outro agente, não são a conversa em uso". Sem ele, a professora da outra escola também seria alcançada.
- **Ano:** sem `ano_letivo_id` em `#emUso`, quebra o caso do ano letivo anterior.
- **Data da última mensagem:** sem `usuario_id` em `#marcarAtualizada`, quebra o caso "a data só sobe em conversa do Assistente".
- **Troca de nome:** o caso do mesmo título na outra escola prova o escopo por escola.
- **Sem teste próprio:** a cláusula `escola_id` em `#emUso` e `#marcarAtualizada` não é distinguida por nenhum caso. Isso está declarado na tarefa e na Tech Spec §6 e é aceitável, porque o `usuario` já é por escola.

**Bloqueantes:** nenhum

**Recomendações:**
1. **`apps/api/src/assistente/proposta.command.ts:58`** (para a 2.0): os turnos vêm da conversa em uso no momento da execução, e não da `pergunta.threadId`. Com várias conversas, a em uso pode mudar entre o `202` e o `preparar`, e o modelo receberia turnos de outra conversa da mesma professora. Não vaza entre pessoas nem entre escolas. Prenda a leitura à thread da pergunta, mantendo a cláusula de dono.
2. **`apps/api/src/assistente/conversa.repository.ts:82` e `:98`** (antes de qualquer rota receber o id da conversa do cliente): `saveDoUsuario` e `saveDoAgente` inserem na thread recebida sem conferir o dono; só a data é protegida. Hoje o id vem de `garantirThread` ou da pergunta relida, então não há caminho de ataque. Quando o id vier do cliente, a conferência de dono precisa estar no repository, com teste usando a thread da colega.

## revisor-geral · 1ª rodada · APROVADO · 2026-12-22 12:16:02 · `tasks/prd-chat-e-ferramentas-professor/1_task.md`

```
VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok. As três divergências do 1_task.md estão na techspec.md (§3, §5, §7) e no cenarios.md §1; o aviso para a 4.0 está no 4_task.md.
Portão local: carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo)
Bloqueantes: nenhum
```

**Recomendações** (nenhuma bloqueia)

1. **O índice único pode não voltar depois do teste.** Em `apps/api/src/assistente/assistente.int.test.ts`, no `afterAll` de "várias conversas por pessoa…", o `create unique index` vem depois de `fila.ociosa()` e do `delete`, sem `try/finally`.
   - O documento da tarefa pede recriar o índice "mesmo com falha". Se um dos dois passos lançar, os casos de concorrência seguintes rodam sem o índice e falham por um motivo enganoso.
   - Ponha a recriação num `finally`.

2. **Conexão aberta quando o teste falha.** No mesmo arquivo, em "a segunda primeira mensagem, que não vê a thread…", `outra.fechar()` só roda se todas as asserções passarem. Leve para o `finally`.

3. **Documento desatualizado.** `docs/mvp-contratos.md:215` ainda lista só `ano_letivo_id, usuario_id, agente, criada_em` em `thread_agente`. Acrescente as três colunas, ou aponte para `docs/modelo-de-dados.md`. A unicidade citada na mesma linha cai na 2.0, então dá para acertar tudo lá.

4. **Limite de 160 repetido.** `packages/shared/src/assistente/conversa.ts` declara `TAMANHO_MAXIMO_DO_TITULO_DE_ARTEFATO = 160`, e o mesmo número está solto em `packages/core/src/titular/troca-de-nome.ts` e no check do banco. Quando a 4.0 passar a gravar o `artefato_gerado`, use uma constante só.

5. **Comentário do schema se contradiz.** O cabeçalho de `packages/core/src/db/schema/thread-agente.ts` diz "uma thread por pessoa, agente e ano" e, mais abaixo, "funciona com mais de uma thread por pessoa". A 2.0 precisa reescrever o primeiro item ao tirar o índice.

## privacy-guardian · 1ª rodada · APROVADO · 2026-12-22 12:17:54 · `tasks/prd-chat-e-ferramentas-professor/1_task.md`

VEREDITO: APROVADO

**Campos pessoais tocados:** `thread_agente.titulo`, `atualizada_em` e `apagada_em`. O titular é o professor, e o título pode citar aluno. Nesta tarefa ele só recebe o valor padrão.

**Fora da tabela de dados do docs/lgpd.md:** nada. A linha 70 cobre os três campos, com finalidade e retenção, o nome parcial que o corte deixa e o apagar sem auditoria. Nenhum campo proibido para aluno foi criado.

**Autorização por objeto:** ok.
- Escola, ano e dono vêm da sessão, tanto na leitura (`#emUso`) quanto na gravação de `atualizada_em`.
- A leitura perdeu o join por dono, mas a subconsulta de `anteriores` mantém o mesmo filtro.
- Os testes cobrem a conversa da colega, a de outro agente, a de outro ano e a apagada.
- Não há rota nova, e o DTO não expõe título nem exclusão.

**Logs:** limpos.

**Auditoria:** presente onde a regra exige.
- Trocar o nome no título não gera entrada por linha, o mesmo tratamento que `mensagem_agente` já tinha.
- Apagar conversa sem auditoria é desvio declarado na Tech Spec, §11. A rota só chega na 3.0.

**Envio externo:** nenhum dado novo. Os turnos que vão ao modelo são só os da conversa em uso, e o título não é enviado. O registro em `ExecucaoAgente` não mudou.

**Seed/fixture:** sintético.

**Ciclo de vida:**
- A troca de nome alcança o título, com corte em 80, sem tocar a outra escola.
- As três colunas saem no arquivo do titular só na versão `completa`.
- A eliminação do professor e o expurgo da thread vazia continuam valendo.

**Pergunta de fechamento:** responde. O que o professor tem sai no arquivo dele, e o nome completo do aluno no título é alcançado na eliminação.

**Testes:**
- **Unidade:** os dois arquivos que rodei passaram, 65 de 65.
- **Eliminação, arquivo do titular e migration:** passaram na integração.
- **`assistente.int.test.ts`:** falhou em três rodadas minhas e passou inteiro na última, 47 de 47. Nas que falharam, os casos variaram, e em uma delas o erro foi `index "thread_agente_uma_por_pessoa" does not exist`. Vi outro vitest com o mesmo arquivo no mesmo banco durante essas rodadas, por isso atribuo as falhas à colisão, não ao código. Minhas rodadas também podem ter derrubado as de outros revisores entre 12:15 e o fim desta auditoria. Falha deles nesse arquivo pede repetição isolada.

**Bloqueantes:** nenhum.

**Recomendações:**
1. `docs/modelo-de-dados.md:99-101`: a lista de colunas da troca de nome não inclui `thread_agente.titulo`. O comentário em `packages/core/src/auditoria/acoes.ts:70-74` também cita só `mensagem_agente` como trocada sem entrada por linha.
2. `docs/lgpd.md:70`: a partir da 2.0 o título virá do pedido do professor. Em conversa sempre ativa, ele pode durar mais que a mensagem que o originou, porque só sai com a thread vazia. Vale escrever isso na linha ou tratar na 2.0.
3. `apps/api/src/assistente/proposta.command.ts` (`preparar`): os turnos vêm da conversa em uso no momento da execução, não da `threadId` da pergunta. Hoje o índice único impede a diferença. A 2.0 precisa prender os turnos à thread da pergunta, para não enviar ao provedor trecho de outra conversa.
4. `apps/api/src/assistente/assistente.int.test.ts:580`: o `drop index` em banco compartilhado quebra rodadas simultâneas. Vale usar um banco próprio, como faz `migracao-conversas.int.test.ts`, ou ao menos `if exists` e `if not exists`.

## test-engineer · 1ª rodada · APROVADO · 2026-12-22 12:18:22 · `tasks/prd-chat-e-ferramentas-professor/1_task.md`

```
VEREDITO: APROVADO

Cenários exigidos: as 20 linhas da tabela "Testes que provam a regra", as linhas (1.0) de cenarios.md §1,
  mais permissão (colega), isolamento (outra escola), ano letivo e concorrência.

Cobertos: todos, cada um com caso existente e citado pelo nome.
  - Migration: título padrão, data da última mensagem, thread vazia, insert do código anterior,
    só expansão, título de 0/1/80/81, índices.
  - Conversa em uso: A, B, E e a apagada C. B não é a primeira nem a última criada, então ordenar por
    criada_em fica vermelho.
  - Permissão e ano: a thread da colega, a de outro agente e a do ano anterior são as mais novas e não são
    escolhidas.
  - Isolamento: o mesmo título na outra escola fica intacto na troca de nome. A cláusula de escola em #emUso
    e #marcarAtualizada não tem caso que a distinga; o documento declara isso, e aceito, porque o usuário é
    por escola.
  - Concorrência: dois envios em Promise.all e duas transações sobrepostas de verdade, com a segunda presa
    na trava.
  - Titular: título só na versão completa, nome trocado, corte em 80 sem violar o check.
  - Mutações: conferidas contra o diff. O --faltando devolve só as 2 linhas do schema do drizzle, com motivo
    válido (o banco nasce da 0080). Não achei bloco vermelho pelo motivo errado, por leitura; não reapliquei
    as mutações.
  - Sem .skip, sem teste comentado, sem provedor pago. O modelo falso só guarda a entrada, não esconde a regra.

Bloqueantes: nenhum

Recomendações:
  1. apps/api/src/assistente/assistente.int.test.ts:579-587: o índice único pode não voltar. O create unique
     index vem depois de fila.ociosa(), que lança em 30 s, e do delete, sem finally. O "Como testar" do
     documento pede recriar "mesmo com falha". Se não voltar, o beforeAll das execuções seguintes falha no
     drop index, e o caso da unicidade em mvp-tables.int.test.ts:885 também quebra. Correção: recriar em
     finally e usar drop index if exists.
  2. Mesmo arquivo, linha 793: outra.fechar() só roda se as asserções passarem. Levar para o finally.
  3. Para a 2.0: em proposta.command.ts:58 os turnos vêm da conversa em uso no momento da execução, e não da
     thread da pergunta. Quando houver várias conversas, falta o caso "outra conversa vira a mais recente
     entre o 202 e o preparar".
  4. Para a 2.0: dois primeiros envios em paralelo sem o índice único. O comentário de garantirThread diz que
     podem nascer duas threads; esse comportamento precisa de caso próprio.
```

**O que rodei**
- **`assistente.int.test.ts`:** 47 de 47, na execução sem outra suíte no banco.
- **Unidade** (`assistente.test.ts` e `leitura-do-titular.test.ts`): 65 de 65.
- **`migracao-conversas`, `eliminar-titular` e `arquivo-do-titular`:** verdes.

**Vermelhos por disputa do banco, para o Orquestrador:** minhas duas primeiras execuções de `assistente.int.test.ts` falharam, com 7 e 6 casos.
- **Causa:** outros revisores rodavam o mesmo arquivo no mesmo ambiente (`educa-teste-2`). A integração supõe um arquivo por vez. Este agora derruba um índice global, então duas execuções juntas se quebram.
- **Por que não é defeito do código:** o arquivo rodado sozinho passou para mim, e os logs do `tenancy-guardian`, do `privacy-guardian` e do `conformidade-reviewer` também mostram 47 de 47.
- **Estado do banco:** o índice sumiu por alguns instantes e já tinha voltado na minha última consulta. Não alterei o banco à mão nem mudei arquivo do repositório.
- **Sugestão:** enquanto esse teste derrubar o índice, os revisores devem rodar a integração um de cada vez.

## conformidade-reviewer · 1ª rodada · APROVADO · 2026-12-22 12:19:23 · `tasks/prd-chat-e-ferramentas-professor/1_task.md`

```
VEREDITO: APROVADO
Caminhos de escrita em Nota: nenhum novo nem alterado nesta tarefa — todos com autor humano? sim (a tarefa só escreve em thread_agente e mensagem_agente; os caminhos antigos não foram reauditados)
Decisão autônoma sobre aluno: ausente
Aprovação registrada: ok (nada aqui chega ao aluno; a exceção D47 não foi estendida a outro agente)
Supervisão do tutor: ok (o Tutor não é tocado)
Autonomia declarada e visível: sim (sem mudança; suspender a função continua recusando o envio)
Bloqueantes: nenhum
Recomendações: 3, abaixo
```

**O que conferi na regra 70**

- **Conversa do professor fora do alcance da coordenação (itens 8 e 9).**
  - A leitura e a escolha da conversa em uso filtram por escola, ano, dono, agente e não apagada, sempre pelo contexto (`apps/api/src/assistente/conversa.repository.ts:48-55`).
  - Não há rota nova.
  - Título, data da última mensagem e data de exclusão só saem na versão `completa` do arquivo do titular. O teste do arquivo confere que o título não vai na versão da coordenação.
- **Apagar sem auditoria.** Nesta tarefa só entra a coluna, sem rota. O desvio está declarado na Tech Spec §11 e em `docs/lgpd.md`, e o motivo é coerente com o item 8 e a D64: a auditoria contaria à coordenação quantas conversas cada professor tem.
- **Discursiva e redação (2a, D55).**
  - O título padrão é fixo, e nenhum campo novo guarda nota, conceito ou devolutiva.
  - O modelo não consegue forjar o `artefato_gerado`: em `proposta.command.ts:80-82` só passam texto ou proposta de ferramenta. Além disso, o banco ainda recusa esse tipo, e na leitura ele vira texto simples.
- **Memória e vigilância (4d, 7).** A coluna `titulo` é da conversa do professor. Entrou no catálogo de texto livre, na troca de nome e em `docs/lgpd.md`.

**Testes que rodei**

- `assistente.int.test.ts`: 47 de 47, em três rodadas seguidas sem outra suíte de integração em paralelo.
- `mvp-tables.int.test.ts` e `migracao-conversas.int.test.ts`: passaram.
- Unidade de `packages/shared/src/assistente` e a guarda da discursiva: 162 de 162.
- Não rodei `arquivo-do-titular.int.test.ts` nem `eliminar-titular.int.test.ts`; esses eu só li.
- Tive falhas enquanto outros revisores usavam o mesmo banco, e nenhuma se repetiu nas rodadas sem concorrência:
  - o índice único de `mvp-tables` (87 testes) não recusou a segunda thread;
  - um caso do Assistente ficou em `rodando` em vez de `concluida`.

**Recomendações**

1. **Índice único derrubado no banco compartilhado** (`apps/api/src/assistente/assistente.int.test.ts`, `beforeAll` de "várias conversas por pessoa"). Quem rodar outra suíte ao mesmo tempo vê falha falsa em `mvp-tables`, e uma corrida interrompida deixa o banco sem o índice. Um `drop index if exists` e a recriação com `if not exists` tornam a suíte recuperável. O trecho sai de cena na 2.0.
2. **Turnos presos à conversa da pergunta** (`apps/api/src/assistente/proposta.command.ts:60`). `anteriores` usa a conversa em uso no momento da execução, e não `pergunta.threadId`. Hoje o índice único impede a diferença. Na 2.0, trocar de conversa entre o envio e a execução levaria ao modelo turnos de outra conversa da mesma professora. Vale confirmar que a 2.0 passa o id da thread.
3. **Título e D55 na 2.0.** O título virá do texto do pedido da professora. Vale a tarefa provar que ele é cópia cortada do que ela escreveu, nunca gerado pelo modelo.

## infra-guardian · 1ª rodada · APROVADO · 2026-12-22 12:21:34 · `tasks/prd-chat-e-ferramentas-professor/1_task.md`

```
VEREDITO: APROVADO
Caminho quente tocado: IA (conversa do professor com o Assistente) | migration
Rate limit: ok (por usuário; esta tarefa não o altera)
Fila e prioridade: ok (sem alteração; `propor_ferramenta` segue na fila `ferramenta`)
Concorrência: protegida (índice único + `on conflict do nothing`; dois testes, um com a ordem das transações forçada)
Índice e paginação: ok
Degradação de IA: não se aplica
Migration: compatível
Métrica e alerta: ok (nenhuma rota, job ou alerta novo)
Bloqueantes: nenhum
Recomendações: 4, abaixo
```

**O que medi**

O banco era só meu, com 10 escolas, 60 professores por escola e 300 mensagens por conversa. Já foi apagado.

| Medida | Resultado |
|---|---|
| `UPDATE` da `0080` (600 threads, 180 mil mensagens) | 113 ms, usando `mensagem_agente_thread_idx` |
| `anteriores` com estatística em dia | 0,1 ms, 57 páginas lidas |
| `anteriores` com a escola fora da estatística | 4,7 ms, 403 páginas lidas |
| Consulta anterior, com junção, na mesma situação | 8,2 ms, 9.267 páginas lidas |

**Testes**

- **Primeira corrida:** duas falhas em `assistente.int.test.ts`. Uma foi `index "thread_agente_uma_por_pessoa" does not exist`; a outra, o caso do limite de pedidos, que devolveu 202 em vez de 429.
- **Causa:** outras corridas de integração deste andar usavam o mesmo compose, `educa-teste-2`, e isso explica a falta do índice. A do limite não reapareceu, mas não isolei a causa dela.
- **Repetição com o compose livre:** 54 de 54 em `assistente.int.test.ts` e `migracao-conversas.int.test.ts`.
- **`eliminar-titular.int.test.ts`:** passou na primeira corrida.
- **`arquivo-do-titular.int.test.ts`:** não rodei.

**Recomendações**

1. **Plano sem estatística**, em `apps/api/src/assistente/conversa.repository.ts` (`anteriores`). Com a escola fora da estatística, o planejador usa `mensagem_agente_criada_em_idx` e lê todas as mensagens da escola (17.700 descartadas pelo filtro). É melhor que antes e o custo é baixo, por isso não bloqueia. Na 2.0, com várias conversas por professor, inclua essa medida, e não só a feita depois do `analyze`.
2. **Data que pode recuar**, em `#marcarAtualizada`, no mesmo arquivo. O comentário diz que `atualizada_em` "só sobe", mas `now()` é o início da transação. Se uma transação mais antiga esperar a trava de outra, ela grava uma data menor. Hoje não tem efeito, com uma thread por pessoa. Antes de a 2.0 ordenar por essa coluna, use `greatest(atualizada_em, now())` ou corrija o comentário.
3. **Índice derrubado no teste**, em `apps/api/src/assistente/assistente.int.test.ts:580`. Se o processo morrer entre o `beforeAll` e o `afterAll`, o banco de teste fica sem o índice, e as corridas seguintes falham no `drop`. Use `drop index if exists` e `create unique index if not exists`.
4. **Turnos da conversa errada, para a 2.0**, em `apps/api/src/assistente/proposta.command.ts:58`. Os turnos vêm da conversa em uso no momento da execução, e a resposta é gravada em `pergunta.threadId`. Com o índice único as duas são a mesma. Com várias conversas podem divergir entre o `202` e a execução, então a 2.0 deve ler os turnos por `pergunta.threadId`.

## revisor-geral · 2ª rodada · APROVADO · 2026-12-22 12:43:21 · `tasks/prd-chat-e-ferramentas-professor/1_task.md`

```
VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok (o diff da rodada não toca a techspec.md nem o cenarios.md; as divergências da 1.0 seguem nos dois)
Portão local: carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo)
Bloqueantes: nenhum
```

Audito aqui só o diff desde a 1ª rodada. Não havia correção exigida. Não rodei a integração de novo.

**Recomendações da minha 1ª rodada**
- **Índice único:** resolvida. A recriação está em `finally`, com `if exists` e `if not exists`.
- **`outra.fechar()`:** resolvida. Está no `finally`.
- **As outras três** (`docs/mvp-contratos.md`, limite de 160 e cabeçalho do schema): adiadas, com destino declarado no `1_task.md`.

**Recomendações desta rodada (nenhuma bloqueia)**

1. **Adiamentos que a tarefa de destino não registra.** A tabela "Recomendações sem aplicar" do `1_task.md` manda itens para a 2.0 e a 4.0, mas quem implementar essas tarefas lê o documento delas, e lá não há nada sobre eles. A 1.0 já fez um aviso assim no `4_task.md` ("Da 1.0: ..."), e o mesmo formato serve. Só o `docs/mvp-contratos.md` (3.0) e os turnos por `pergunta.threadId` (subtarefa 2.4) já estão cobertos.
   - **Faltam no `2_task.md`:**
     - `greatest(atualizada_em, now())` em `#marcarAtualizada`. É o mais importante: a 2.0 passa a ordenar por essa coluna, e a data pode recuar.
     - A conferência de dono dentro de `saveDoUsuario` e `saveDoAgente`. A subtarefa 2.3 confere no envio, mas não diz que a trava fica no repository.
     - O caso de dois primeiros envios em paralelo sem o índice único. A linha de concorrência que existe lá é a da mesma chave.
     - A medida de `anteriores` com a escola fora da estatística.
     - O cabeçalho de `thread-agente.ts`.
   - **Falta no `4_task.md`:** a constante única para o limite de 160 do título de artefato.

2. **Nome de teste em desacordo com o comentário corrigido.** `apps/api/src/assistente/assistente.int.test.ts:739` ainda diz "a data só sobe em conversa do Assistente...", e o comentário de `#marcarAtualizada` agora explica que ela pode recuar. Se a 2.0 adotar o `greatest`, o nome volta a valer. Se não adotar, troque por "só é gravada" e atualize as citações do nome no `1_task.md` (linhas 210, 217 e 224).

## test-engineer · 2ª rodada · APROVADO · 2026-12-22 12:43:36 · `tasks/prd-chat-e-ferramentas-professor/1_task.md`

```
VEREDITO: APROVADO

Cenários exigidos: as 20 linhas da tabela "Testes que provam a regra" de 1_task.md e as linhas (1.0)
  de cenarios.md §1, incluindo permissão (colega), isolamento (outra escola), ano letivo e concorrência.
  A lista não mudou desde a 1ª rodada.

Cobertos: todos, com base na 1ª rodada; nesta auditei só o diff.
  - Nenhuma asserção saiu nem ficou mais fraca. O diff não traz .skip, mock nem provedor pago.
  - O índice único volta em finally aninhado, com "if exists" e "if not exists"
    (assistente.int.test.ts:579-594). Era a minha recomendação 1.
  - "a segunda primeira mensagem, que não vê a thread..." segue com a corrida de verdade: a segunda
    transação espera na trava e as duas asserções continuam. confirmar() e outra.fechar() agora estão em
    finally. Era a minha recomendação 2.
  - Mutações: em código de produção só mudou um comentário, em conversa.repository.ts. Não há cláusula
    nova, então nenhum bloco novo é exigido, e os trechos dos blocos existentes não mudaram.

Correções exigidas na 1ª rodada: nenhuma.

Bloqueantes: nenhum

Recomendações:
  1. tasks/prd-chat-e-ferramentas-professor/1_task.md:399-401 adia três itens para a 2.0, mas o
     2_task.md não cita nenhum deles. Quem implementar a 2.0 lendo só o documento dela não os vê.
     Acrescentar ao 2_task.md:
     a. Dois primeiros envios em paralelo, com chaves diferentes e sem o índice único. As linhas da 2.0
        cobrem "dois envios sem id" (não diz em paralelo) e a corrida com a mesma chave.
     b. greatest(atualizada_em, now()) em #marcarAtualizada, com o caso da transação mais antiga que
        espera a trava e faria a data recuar.
     c. A medida de "anteriores" com a escola fora da estatística.
  2. Na mesma tabela, a linha 396 cita o caso "outra conversa vira a mais recente entre o 202 e o
     preparar". A subtarefa 2.4 cobre a regra, mas a linha de teste "RF1: turnos" (2_task.md:66) só
     distingue "turno em A". Pôr essa troca na coluna "O que distingue".
```

**O que rodei**
- **`assistente.int.test.ts`:** 47 de 47, na primeira execução.
- **Unidade** (`assistente.test.ts` e `leitura-do-titular.test.ts`): 65 de 65.
- **Não repeti** `migracao-conversas`, `eliminar-titular` nem `arquivo-do-titular`. O diff não toca nesses testes nem no código que eles exercitam, e os três passaram na 1ª rodada.
- **Mutações:** conferi por leitura, sem reaplicar.

**Arquivos relevantes**
- `apps/api/src/assistente/assistente.int.test.ts`
- `apps/api/src/assistente/conversa.repository.ts`
- `tasks/prd-chat-e-ferramentas-professor/1_task.md`
- `tasks/prd-chat-e-ferramentas-professor/2_task.md`
