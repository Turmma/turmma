# Achados das revisões — `tasks/prd-chat-e-ferramentas-professor/13_task.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## revisor-geral · 1ª rodada · APROVADO · 2026-12-23 00:16:10 · `tasks/prd-chat-e-ferramentas-professor/13_task.md`

```
VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok (§5 item 5, §7 "Retenção"; cenarios.md §1 RF3 e RF4 do expurgo, §2 "expurgo × envio"). O 13_task.md não declara divergência, e não achei nenhuma em silêncio.
Portão local: carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo)
Bloqueantes: nenhum
```

**Recomendações**

1. **Comentário falso em `packages/core/src/retencao/expurgo-da-escola.repository.ts:446-447`.**
   - O texto diz que a mensagem nova, sem a thread, "é recusada pela FK: o professor manda de novo e a thread nasce outra vez". Isso não vale para o envio com `conversaId`, que relê a conversa com `for update` e responde `NAO_ENCONTRADO`. O teste novo desta tarefa (`apps/api/test/expurgo-da-conversa.int.test.ts:37`) prova o contrário do comentário.
   - O item está aberto em `TODO.md:6196-6197`, com "Dono: tarefa 13.0". A tarefa editou o arquivo, não corrigiu o trecho e registrou "Recomendações sem aplicar: Nenhuma".
   - Corrija o texto e marque o item do `TODO.md` ainda nesta tarefa. Se adiar, registre o motivo no `13_task.md`.

2. **Ordem da corrida pouco amarrada em `apps/api/test/expurgo-da-conversa.int.test.ts:52`.**
   - `esperarNaTrava(bancada.pool, '%')` aceita qualquer sessão do banco parada em trava, não só a do envio.
   - O `Promise.race` com `envio` também aceita o envio que terminou sem esperar.
   - Nos dois casos o expurgo pode confirmar antes da hora. O envio cairia então na primeira conferência com o mesmo 404, e o teste passaria sem exercitar a releitura travada.
   - Use um padrão que case a consulta da conversa (por exemplo `%thread_agente%for update%`). Afirme também que o envio ainda estava pendente quando a trava foi vista.

3. **Frase truncada em `docs/modelo-de-dados.md:889-891`.** "em lotes de 5.000 pelo índice `(escola_id, <data>)`" descreve só a regra de idade. Os dois alvos novos não descem por data: a escolha é por `apagada_em`, sem `order by`. Vale meia frase, para quem ler o plano do lote não procurar um índice de data.

## conformidade-reviewer · 1ª rodada · APROVADO · 2026-12-23 00:17:44 · `tasks/prd-chat-e-ferramentas-professor/13_task.md`

VEREDITO: APROVADO

**Caminhos de escrita em Nota:** nenhum neste diff. Os dois lotes novos só apagam linhas de `mensagem_agente` e `thread_agente`. Todos com autor humano? Sim: a tarefa não cria nem altera caminho de escrita em `Nota`.

**Decisão autônoma sobre aluno:** ausente. O que dispara a exclusão é o ato do professor (`apagada_em`); o job só a executa.

**Aprovação registrada:** ok.
- A única FK para `thread_agente` é a de `mensagem_agente`, e nenhuma aponta para `mensagem_agente`. O expurgo da conversa não alcança `artefato`, `entrega`, auditoria nem `consumo_ia`.
- A linha de `execucao_agente` fica, então "o que a IA gerou, quem aprovou, quando" continua respondendo.
- O texto da resposta do chat sai junto. Ele não chega ao aluno sem virar artefato aprovado.

**Supervisão do tutor:** ok, não tocada. `conversa_tutor` segue com o alvo e o prazo dela, e a exceção da D47 não foi estendida.

**Autonomia declarada e visível:** sim, sem mudança. Nenhum agente ganha função ou nível.

**Medir o professor (itens 8 e 9; D45, D64):** ok.
- `expurgo_execucao` guarda só categoria e contagem por escola, sem pessoa. O único leitor na API é o `ops:privacidade` (`apps/api/src/ops/contagens-de-privacidade.repository.ts:54`), e ele lê `concluida` e `em`, não `linhas`.
- Apagar sem auditoria é desvio já declarado na Tech Spec §11 e em `docs/lgpd.md`, com o motivo certo: a auditoria contaria à coordenação quantas conversas cada professor tem.

**D55 e fotos da tela:** não se aplicam. Não há campo, prompt nem tela nova.

**Bloqueantes:** nenhum.

**Recomendações:**
1. **Teste de volume que falha com a máquina carregada.** O caso `o lote de cada alvo escolhe as linhas por índice…` caiu nas 5 vezes em que rodei, com carga entre 10 e 12 e outros revisores no mesmo banco.
   - Em 4 delas o erro foi `canceling statement due to statement timeout`, no insert de 40.000 threads (`apps/worker/test/expurgo-da-escola.int.test.ts:1339`). Na outra, a conexão já estava fechada no `rollback` (linha 1371).
   - Um teste antigo do mesmo tipo (`o lote de cada alvo desce pelo índice dele…`) caiu pelo mesmo motivo na rodada em que o incluí. Isso indica disputa de máquina, e não defeito do expurgo, mas não vi o caso novo passar.
   - Sugiro dar prazo de preparação ao volume, como `QueueFixtures.explicar` já faz com `set local statement_timeout`, e rodar com a máquina livre antes do commit. O julgamento do plano de execução é do `infra-guardian`.
   - Os outros 18 casos que rodei nos dois arquivos passaram, incluindo o do expurgo contra o envio.
2. **Provar que o resto fica.** O texto de confirmação previsto em `cenarios.md` promete que "o que você criou nela continua em Criados". Hoje isso vale pela estrutura do banco, sem teste depois do expurgo. Um caso que apague a conversa, rode a noite e confira que `execucao_agente` e `artefato` seguem lá prenderia a promessa e o item 6 da regra 70.

Arquivos centrais da auditoria:
- `packages/core/src/retencao/expurgo-da-escola.repository.ts`
- `apps/worker/src/processors/expurgar-escola.ts`
- `apps/worker/test/expurgo-da-escola.int.test.ts`
- `apps/api/test/expurgo-da-conversa.int.test.ts`
- `docs/lgpd.md`

## infra-guardian · 1ª rodada · APROVADO · 2026-12-23 00:18:53 · `tasks/prd-chat-e-ferramentas-professor/13_task.md`

VEREDITO: **APROVADO**
Caminho quente tocado: fila (lote noturno, fora da janela letiva)
Rate limit: ok (a tarefa não cria rota)
Fila e prioridade: ok (os dois alvos novos entram no job de lote que já existe, com a janela letiva conferida antes de cada lote de 5.000)
Concorrência: protegida. A escolha das linhas usa `skip locked`, e a mensagem é travada sem prender a thread. O envio e a conclusão releem a conversa com trava (`assistente.service.ts:186` e `proposta.command.ts:88`), então a instrução única da thread apagada é segura.
Índice e paginação: ok com a escola na estatística. Fora dela o plano piora (recomendação 1).
Degradação de IA: não se aplica
Migration: não se aplica
Métrica e alerta: ok (a contagem vai para `conversa_professor`, e o alerta de noites incompletas já cobre a categoria)
Bloqueantes: nenhum

Recomendações:

1. **Plano dos dois lotes com a escola fora da estatística.** Fica em `packages/core/src/retencao/expurgo-da-escola.repository.ts`, nas instruções `mensagem_agente_apagada` e `thread_agente_apagada`.
   - **O que acontece:** o planejador entra por `mensagem_agente_criada_em_idx` e filtra `thread_id` depois. O custo vira conversas apagadas × mensagens da escola.
   - **O que medi:** usei um Postgres 18 descartável, com 20 outras escolas e cerca de 80 mil mensagens já analisadas.

   | Escola nova, fora da estatística | Lote das mensagens | Lote das threads já sem mensagem |
   |---|---|---|
   | 8 mil mensagens, 80 conversas apagadas | 82 ms | 70 ms |
   | 8 mil mensagens, 400 conversas apagadas | 416 ms | 253 ms |
   | 20 mil mensagens, 1.000 conversas apagadas | 1,5 s | 2,05 s |

   - **Por que não bloqueia:** só o último caso passa do `statement_timeout` de 2 s, e as 20 mil mensagens dele são 25% da tabela. Pelo padrão do Postgres, o autovacuum reanalisa a tabela em torno de 10% de mudança. Nos cenários de 8 mil mensagens, depois do `analyze`, os lotes levaram de 0,4 a 9 ms. O job também roda à noite, tenta de novo e tem alerta.
   - **O que fazer:** o teste `o lote de cada alvo escolhe as linhas por índice que começa pela escola…` só mede com `analyze` e não vê esse caso. Vale acrescentar a medida com a escola fora da estatística, ou escolher primeiro os ids das threads apagadas e só depois ler as mensagens por `(escola_id, thread_id)`.

2. **Mesmo formato na thread vazia.** `THREAD_VAZIA_E_VENCIDA`, que já existia, usa o mesmo `not exists`. Se a recomendação 1 for aplicada, vale tratar as duas juntas.

Não rodei as suítes de teste; a conclusão vem da leitura do código e das medidas acima. O contêiner da sonda já foi removido, e os scripts estão em `/tmp/claude-1000/s/755505079979/scratchpad/infra-guardian-r1/`.

## privacy-guardian · 1ª rodada · APROVADO · 2026-12-23 00:23:24 · `tasks/prd-chat-e-ferramentas-professor/13_task.md`

```
VEREDITO: APROVADO
Campos pessoais tocados: nenhum novo. A tarefa apaga dados que já existem: `mensagem_agente.conteudo` (texto do professor, que pode citar aluno) e a linha de `thread_agente`, com o `titulo`.
Fora da tabela de dados do docs/lgpd.md: nada. A linha da conversa foi atualizada na própria tarefa: sai na noite seguinte, sem esperar o prazo, de qualquer ano, e o professor relê as de ano encerrado até o prazo (pendência da 12.0, cumprida).
Autorização por objeto: ok. Não há rota nova. A escola vem do contexto e está nas duas cláusulas de cada instrução. A conversa apagada responde NAO_ENCONTRADO, igual à inexistente.
Logs: limpos. O job registra só categoria e contagens.
Auditoria: ausente ao apagar a conversa, por decisão declarada (Tech Spec §11, `docs/lgpd.md`; regra 70, item 8; D64). O expurgo grava em `expurgo_execucao` só categoria e contagem, somadas em `conversa_professor`. Nenhuma rota da coordenação lê essa tabela.
Envio externo: nenhum.
Seed/fixture: sintético.
Bloqueantes: nenhum
Recomendações: três, abaixo.
```

**O que sustenta o veredito**
- **O apagar é de fato:** saem as mensagens e depois a thread, com o título, sem olhar idade nem ano. A execução que fica guarda só ids e parâmetros, nunca o texto da conversa.
- **Nada novo nasce na conversa apagada:** o envio e a conclusão da resposta releem a thread com trava antes de gravar. O caso expurgo × envio passou, com 404 e sem execução nova.
- **O isolamento tem teste que distingue:** a apagada da escola B, mais antiga que a de A, fica.

**Testes que rodei**
- O teste da API e os 9 de unidade passaram.
- A suíte `apps/worker/test/expurgo-da-escola.int.test.ts` não ficou verde inteira em nenhuma das duas rodadas:
  - **Primeira:** 7 falhas. Só vi o fim da saída, e as duas visíveis eram de tempo.
  - **Segunda:** 2 falhas, ambas por `statement timeout`, em casos que já existiam. Os 11 casos novos passaram.
- A máquina estava com carga de 10 a 18 e outras suítes em paralelo. Falta uma rodada verde com ela livre.

**Recomendações**
1. **Teste do plano instável, para o `infra-guardian` (regra 80):** o caso `apps/worker/test/expurgo-da-escola.int.test.ts:1331` precisa ser estabilizado.
   - Numa rodada isolada ele falhou de verdade: `mensagem_agente_apagada` saiu com `Seq Scan`.
   - Em outras 8 repetições, 6 falharam por tempo esgotado ao semear o volume e 2 passaram.
   - Não achei a causa do `Seq Scan`: em 12 sorteios numa tabela temporária, o plano sempre usou índice.
   - Não bloqueio porque o caso prova desempenho. As regras de privacidade têm casos próprios, que passaram nas duas rodadas em que vi o resultado de cada um.
2. **Exceção ao "noite seguinte":** a linha da conversa em `docs/lgpd.md` deveria dizer que mensagem travada, ou janela letiva aberta no meio, empurra a saída para a noite posterior. O `docs/modelo-de-dados.md` já cita a trava.
3. **Resumo do expurgo:** em `docs/lgpd.md` (linhas 162 e 163), o texto diz que o job apaga "o que passou do prazo". Falta citar a conversa apagada pelo professor, que sai antes dele.

**Pergunta de fechamento:** sim, o código continua respondendo o que guarda sobre uma pessoa e para onde foi. Esta tarefa só reduz o que fica guardado. Até a noite do expurgo, a conversa apagada segue prevista na versão completa do arquivo do professor (Tech Spec §7).

## test-engineer · 1ª rodada · REPROVADO · 2026-12-23 00:23:51 · `tasks/prd-chat-e-ferramentas-professor/13_task.md`

VEREDITO: REPROVADO

**Cenários exigidos** (tabela do documento, `cenarios.md` §1 RF3 e RF4, §2 "expurgo × envio"):
- apagada no prazo
- mais de um lote
- não apagada do mesmo dia
- apagada da escola B
- apagada de ano encerrado
- contagem em `conversa_professor`
- linha travada
- expurgo × envio
- plano do lote

**Cobertos:** as nove linhas têm teste com o nome citado e conferem o que sobrou no banco ou em `expurgo_execucao`. O caso do plano, porém, está instável (bloqueante 1).
- As bordas distinguem a regra: B é mais antiga que A, a mensagem de 11 meses está dentro do prazo de 12, e a não apagada tem a mesma data, com e sem mensagem.
- Não há `.skip`, mock que esconda a regra nem provedor pago.
- Conferi os 15 blocos de "Mutações" contra o diff por leitura. As condições novas têm bloco, menos as duas igualdades redundantes da recomendação 2.
- **Permissão:** não se aplica, porque o expurgo não passa por rota. O job sem escola no contexto já é recusado por teste existente.

**O que rodei:**

| Teste | Resultado |
|---|---|
| Unidade (`expurgo-da-escola.test.ts`) | 9 de 9 verdes |
| `expurgo-da-conversa.int.test.ts` | verde (1 caso) |
| `expurgo-da-escola.int.test.ts`, inteiro, 3 vezes | vermelho nas três: 4, 3 e 1 falhas |
| O mesmo arquivo, só o bloco "a conversa apagada" | 11 de 11 verdes |

Havia outros processos usando a máquina, entre eles um portão da linha l3 e outra execução deste mesmo arquivo.

**Bloqueantes:**

1. **`apps/worker/test/expurgo-da-escola.int.test.ts:1339`: o caso novo `o lote de cada alvo escolhe as linhas por índice que começa pela escola, sem varrer as tabelas` só passa com a máquina folgada.**
   - **O que acontece:** ele caiu em 2 das 4 execuções, com `canceling statement due to statement timeout`. A falha vem na semeadura, antes de ler qualquer plano, então o vermelho não diz nada sobre a regra.
   - **Causa:** o caso insere 40.000 threads (e depois 40.000 mensagens) numa instrução só, pelo `bancada.pool`, que tem o prazo de 2 s de produção (`queue.fixture.ts:56`).
   - **Correção exigida:** semear e explicar com o prazo da preparação. O padrão já existe em `apps/worker/test/queue.fixture.ts:378` (`explicar`, com `preparar`), que sobe o `statement_timeout` do servidor e o `query_timeout` do cliente. Subir só o do servidor não basta, porque o cliente corta em 4 s. Se o `explain` sem `analyze` for mantido, usar o mesmo prazo nos dois lados. As asserções do plano ficam como estão.

**Recomendações:**

1. **`apps/api/test/expurgo-da-conversa.int.test.ts:52`:** `esperarNaTrava(pool, '%')` aceita qualquer backend parado em trava, e o caso não confere que o envio esperou.
   - Se outra espera o satisfizer antes, o expurgo confirma cedo, o 404 vem da primeira conferência e o teste passa sem chegar à releitura travada.
   - Usar `'%_agente"%'`, que casa com o `select … for update` da thread e, na mutação, com o `insert` da mensagem.
   - Afirmar o desfecho do `Promise.race`, como em `assistente.int.test.ts:760` e `:1776`.
2. **`13_task.md`, autoconferência 1:** diz que toda cláusula tem bloco, mas `m.escola_id = t.escola_id`, no `join` e no `not exists`, não tem. Pela FK composta da mensagem, tirá-la não muda o resultado. Registrar como mutação equivalente, com esse motivo.
3. **Artefato depois do expurgo:** `cenarios.md:36` cita a 13.0 na linha do "artefato segue em Criados", e hoje isso só é provado antes do expurgo (`assistente.int.test.ts:1193`). O artefato não aponta para a thread, então o risco é baixo. Basta afirmar, num caso existente, que o artefato e a execução da mensagem continuam.
4. **Dois jobs da mesma escola em paralelo:** falta um `[P]` com os dois alvos novos, somando as contagens, como os alvos da 4.0 e da 5.0 têm. O `skip locked` já está provado com uma segunda transação real.
5. **Fora desta tarefa, para o `TODO.md`:** `o lote de cada alvo desce pelo índice dele…` (`:1553`) tem a mesma fragilidade de prazo e caiu em 2 das 3 execuções completas. As outras três falhas foram uma vez cada, em casos que o diff não toca: duas por prazo e uma por um job já `publicado`. Parecem interferência do ambiente compartilhado, mas não investiguei.

## tenancy-guardian · 1ª rodada · APROVADO · 2026-12-23 00:24:45 · `tasks/prd-chat-e-ferramentas-professor/13_task.md`

```
VEREDITO: APROVADO
Tabelas verificadas: nenhuma nova. `thread_agente` e `mensagem_agente` já têm `escolaId`, `anoLetivoId`, id UUID e FK composta com a escola.
Queries verificadas: `mensagem_agente_apagada` e `thread_agente_apagada`. A escola vem de `requireEscolaId()` e está no `delete`, na escolha das linhas e na ligação entre mensagem e thread. O ano fica fora de propósito (RF4: a apagada sai de qualquer ano).
Teste de isolamento: presente e efetivo
Bloqueantes: nenhum
Recomendações: três, abaixo
```

**Isolamento**
- **Endpoint:** a tarefa não cria nenhum, e nenhuma escola chega pelo cliente. No envio com conversa expurgada, a resposta é 404 `NAO_ENCONTRADO`, igual à de id inexistente.
- **`@Unscoped()`:** nenhum. A camada de rede não é tocada.
- **O teste cairia sem o escopo?** Sim, por leitura; não apliquei a mutação. Em `a apagada da escola B fica, mesmo mais antiga que a de A`, sem a escola nas duas cláusulas, a mensagem de B sairia no primeiro lote e a thread vazia de B no segundo. O caso `%s: o lote apaga no máximo o limite…` confere o mesmo, alvo por alvo.
- **Execução:** o teste da API passou. Na rodada do arquivo do worker com saída completa, passaram 165 de 166, com os casos de isolamento entre eles. A falha foi a da recomendação 1. Uma rodada anterior teve 5 falhas, cujos nomes perdi porque cortei a saída; na seguinte só restou essa.

**Recomendações**
1. **Estabilizar o teste de plano** (`apps/worker/test/expurgo-da-escola.int.test.ts:1331`).
   - **O que vi:** com a máquina carregada e outros revisores no mesmo banco, ele falhou em 6 de 11 execuções identificadas. Quatro foram `statement timeout`. Uma foi falha real do plano: `Seq Scan` em `mensagem_agente_apagada`. Da outra não guardei a causa.
   - **Causa do `Seq Scan`:** não achei. Repeti as instruções do teste no mesmo banco e o plano sempre usou o índice da escola.
   - **Por que não bloqueia:** o caso prova desempenho (regra 80), não isolamento. Mas a regra 40 pede que ele passe também com o banco acumulado.
   - **O que fazer:** dar prazo próprio à preparação do volume, investigar o `Seq Scan` e obter uma rodada verde com a máquina livre antes do commit.
2. **Mutações do escopo:** os blocos tiram a escola das duas cláusulas juntas, porque sozinha cada uma é coberta pela outra. Vale dizer isso num comentário do repository, para ninguém remover uma delas como redundante.
3. **Corrida do envio** (`apps/api/test/expurgo-da-conversa.int.test.ts:52`): `esperarNaTrava(…, '%')` aceita a trava de qualquer sessão do banco. Restrinja o padrão à consulta da conversa.

Minhas sondas inseriram volume em transações desfeitas nos bancos de teste 2 (deste andar) e 3 (de outro ambiente). Nenhuma linha ficou, só espaço morto até o autovacuum. Não editei arquivo do repositório.

## revisor-geral · 2ª rodada · APROVADO · 2026-12-23 01:33:01 · `tasks/prd-chat-e-ferramentas-professor/13_task.md`

```
VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok (§5 item 5, §7 "Retenção"; cenarios.md §1 RF3 e RF4, §2 "expurgo × envio"). Nenhuma divergência declarada, e não achei nenhuma em silêncio.
Portão local: carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo)
Bloqueantes: nenhum
Recomendações: duas, abaixo
```

Não rodei as suítes; o veredito vem da leitura do código e do carimbo.

**Rodada nova**

Os 11 itens da ordem `13_task-r1.md` estão no diff, com uma ressalva no item 1 (recomendação 1). As minhas três recomendações da 1ª rodada foram aplicadas:
- **Comentário de `expurgarLote`:** agora diz que o envio que indica a conversa a relê com `for update` e responde `NAO_ENCONTRADO`. Confere com `apps/api/src/assistente/assistente.service.ts`. O item do `TODO.md` foi marcado.
- **Corrida expurgo × envio:** o padrão ficou restrito a `%_agente"%`, e o teste afirma que o envio esperou na trava.
- **`docs/modelo-de-dados.md`:** separa o índice por data da escolha por `apagadaEm`.

**Recomendações**

1. **O `Seq Scan` visto na 1ª rodada ficou sem destino.**
   - O `privacy-guardian` e o `tenancy-guardian` viram o caso `o lote de cada alvo escolhe as linhas por índice…` (`apps/worker/test/expurgo-da-escola.int.test.ts`) falhar pelo plano, e não por prazo. O `tenancy-guardian` pediu que isso fosse investigado, e o pedido está no item 1 da ordem.
   - O diff resolve o prazo e melhora a mensagem de falha, com tabela e linhas estimadas. Mas nem "Recomendações sem aplicar" do `13_task.md` nem o `TODO.md` dizem se a causa foi achada.
   - Registre a causa ou abra um item no `TODO.md` com dono. Sem isso, a próxima queda volta a parecer lentidão da máquina.

2. **`numaTransacaoDePreparacao` repete lógica da bancada.**
   - A função nova em `apps/worker/test/expurgo-da-escola.int.test.ts` refaz o `begin`, os dois prazos, o `rollback` e o descarte da conexão perdida. Tudo isso já existe em `#comPrazoDaPreparacao` (`apps/worker/test/queue.fixture.ts:383`).
   - `explicar` não serve direto, porque estes casos leem vários planos na mesma transação.
   - Vale mover a função para `QueueFixtures` e fazer o método privado usá-la, para o prazo ter um lugar só.

## test-engineer · 2ª rodada · APROVADO · 2026-12-23 01:36:50 · `tasks/prd-chat-e-ferramentas-professor/13_task.md`

VEREDITO: APROVADO

**Cenários exigidos:**
- apagada no prazo
- mais de um lote
- não apagada do mesmo dia
- apagada da escola B
- apagada de ano encerrado
- artefato e execução ficam
- dois jobs em paralelo
- contagem em `conversa_professor`
- linha travada (mensagem e thread)
- expurgo × envio
- plano do lote

O caso de permissão não se aplica, porque o expurgo não passa por rota.

**Cobertos:** todos, cada um com o teste citado pelo nome na tabela.

**Correção exigida na 1ª rodada: feita.** `numaTransacaoDePreparacao` (`apps/worker/test/expurgo-da-escola.int.test.ts:179`) sobe o prazo no servidor e no cliente, inclusive para o `explain`. As asserções do plano ficaram como estavam, e só a mensagem de falha ganhou tabela e linhas estimadas.

**O resto do diff:**
- **Expurgo × envio:** o teste agora afirma que o envio esperou na trava, com o padrão restrito a `%_agente"%`. O 404 não pode mais vir só da primeira conferência.
- **`[P]` dos dois jobs:** as chamadas são paralelas de verdade, e a soma tem de dar 12.
- **Mutações:** `--faltando` não lista nenhuma linha. A igualdade `m.escola_id = t.escola_id` está registrada como mutação equivalente, com o motivo da FK composta.
- Não há `.skip`, mock que esconda a regra nem provedor pago.

**O que rodei:**

| Teste | Resultado |
|---|---|
| `expurgo-da-escola.int.test.ts`, inteiro, 5 vezes | 3 verdes (168 de 168) e 2 com 1 falha, sempre no mesmo caso antigo (recomendação 1) |
| Só o caso novo do plano, 1 vez | verde; somando as 5 rodadas inteiras, passou em 6 de 6 |
| `expurgo-da-conversa.int.test.ts` | verde |

**Bloqueantes:** nenhum. As duas falhas são de um caso que o diff não toca e que não prova regra desta tarefa.

**Recomendações:**

1. **`apps/worker/test/expurgo-da-escola.int.test.ts:1764`, no caso ``as FKs `set null` da pessoa…``:** tem a mesma causa do bloqueante anterior e caiu em 2 das 5 rodadas inteiras.
   - **O que acontece:** o insert de 10.000 artefatos passa pelo `bancada.pool`, com o prazo de 2 s, e dá `canceling statement due to statement timeout` antes de ler o plano.
   - **O que fazer:** usar `numaTransacaoDePreparacao`, que já está no arquivo. O caso vizinho, `o lote do trabalho do aluno desce…` (`:1703`), semeia do mesmo jeito. Não o vi cair, mas vale trocar junto.
   - **Se ficar para depois:** corrigir o item do `TODO.md` que fala em "três falhas, uma vez cada", "não investigadas". Esta tem nome, linha, causa e se repete. Enquanto não for corrigida, pode deixar o portão ou a esteira vermelhos.
2. **`Seq Scan` da 1ª rodada, no caso novo do plano:** o `privacy-guardian` e o `tenancy-guardian` o viram uma vez, e a causa não foi achada. Ele não apareceu nas minhas 6 execuções, o que não prova que sumiu. Falta um item no `TODO.md` com dono. A mensagem nova já traz os dados para investigar se voltar.
3. **`numaTransacaoDePreparacao` repete `#comPrazoDaPreparacao`** (`apps/worker/test/queue.fixture.ts:383`). Movê-la para `QueueFixtures` deixa o prazo num lugar só.

Não editei nenhum arquivo.
