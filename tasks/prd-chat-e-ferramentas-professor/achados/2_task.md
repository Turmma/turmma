# Achados das revisões — `tasks/prd-chat-e-ferramentas-professor/2_task.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## tenancy-guardian · 1ª rodada · APROVADO · 2026-12-22 19:30:00 · `tasks/prd-chat-e-ferramentas-professor/2_task.md`

VEREDITO: APROVADO

**Tabelas verificadas:** nenhuma tabela nova.
- `thread_agente` e `mensagem_agente` mantêm `escola_id`, `ano_letivo_id`, id UUID e as FKs compostas com a escola.
- `0081` tira o índice único por pessoa e amplia o check do conteúdo. `0082` valida o check.

**Queries verificadas:**
- **`conversa.repository.ts`** (`#emUso`, `propria`, `create`, `#exigirDono`, `saveDoUsuario`, `saveDoAgente`, `#marcarAtualizada`, `perguntaDaChave`, `anteriores`): escola e dono vêm sempre do contexto autenticado. O ano também, exceto em `propria`, que lê qualquer ano de propósito para o service conferir depois.
- **`daChave`** em `execucao.repository.ts`, e o uso de `anteriores(pergunta.threadId, …)` em `proposta.command.ts`.
- **Entrada do cliente:** o único id novo é `conversaId`, com a posse conferida no envio e de novo com `for update`, dentro da transação. `escolaId`, `anoLetivoId`, `usuarioId` e `threadId` são recusados pelo contrato estrito.
- **Mensagem de erro:** a conversa alheia, apagada, de outro agente ou inexistente responde `NAO_ENCONTRADO`. O 409 `CONVERSA_DE_ANO_ENCERRADO` só sai para a própria dona.
- **SQL do runbook da F7:** age em todas as escolas, com aviso escrito. As junções e a partição usam escola, ano, pessoa e agente, e nenhuma mensagem muda de escola.
- **Rede e `@Unscoped()`:** nenhum uso novo. A métrica leva só a escola no rótulo.

**Teste de isolamento:** presente e efetivo, por leitura.
- Sem o filtro do dono em `propria`, o caso "a conversa … de outra pessoa é NAO_ENCONTRADO para a colega, a coordenação e a escola B" quebra, no ano em curso e no encerrado.
- Tirar só `eq(threadAgente.escolaId, …)` não quebra teste nenhum. Não há vazamento, porque `usuario` é por escola e a FK composta impede a linha cruzada. A tarefa declara isso como defesa em profundidade.
- **Não rodei os testes de integração.** O setup recusou porque há workers de pé no compose `educa-teste-2`, e não os derrubei. Rodei a guarda de escopo, a de arquitetura, os contratos e o teste do `shared`: 203 passaram.

**Bloqueantes:** nenhum

**Recomendações:**
- **`apps/api/src/assistente/assistente.int.test.ts:851`:** acrescentar um caso com contexto cruzado, com a escola B e o `usuarioId` da dona em A, chamando `propria` e `anteriores` pelo `comoPessoa`. Ele provaria a cláusula de escola sozinha. A guarda `repositories-com-escopo` também não acusa essa remoção: tirei a cláusula em cada uma das 7 linhas, numa sonda, e ela passou em todas.
- **`docs/mvp-contratos.md:215`:** ainda diz que `thread_agente` é "Única por `(escola_id, ano_letivo_id, usuario_id, agente)`" e não lista `titulo`, `atualizada_em` e `apagada_em`. A `0081` tirou essa unicidade.
- **`apps/api/src/assistente/conversa.repository.ts:99`:** `#exigirDono` não olha `apagada_em`. A resposta de uma execução em curso ainda é gravada numa conversa apagada depois do `202`. Fica na conversa da própria dona, sem vazar, mas a 3.0, que traz o DELETE, precisa decidir o comportamento.

## conformidade-reviewer · 1ª rodada · APROVADO · 2026-12-22 19:30:05 · `tasks/prd-chat-e-ferramentas-professor/2_task.md`

```
VEREDITO: APROVADO
Caminhos de escrita em Nota: nenhum. Não existe tabela `nota` nesta fatia (packages/core/src/db/schema/correcao.ts:13, D46), e o diff não toca correção, validação do lote nem entrega. O mais próximo de nota é a aprovação do lote (correcao.repository.ts, `saveValidacao` e `aprovar`), que grava a pessoa da sessão e recusa sem sessão. Todos com autor humano? sim
Decisão autônoma sobre aluno: ausente
Aprovação registrada: ok. O envio só grava a pergunta, a execução e a conversa; gerar continua sendo outro pedido, e nada novo chega ao aluno
Supervisão do tutor: ok (a tarefa não mexe no Tutor; em `packages/shared/src/tutor/passageiros.ts` só entra o código novo como `nao_conta`)
Autonomia declarada e visível: sim (sem mudança; a função suspensa recusa também o envio com `conversaId`, com teste)
Bloqueantes: nenhum
Recomendações: duas, no fim
```

Li o diff, os testes e as oito fotos. Não rodei os testes: o ambiente é compartilhado com os outros revisores. O log de e2e que já estava na pasta temporária mostra 16 passados.

**O que conferi na regra 70**

- **Conversa só do dono (item 8):**
  - `propria`, `anteriores`, `#exigirDono` e `perguntaDaChave` filtram pelo `usuario_id` da sessão.
  - Colega, coordenação e a outra escola recebem `NAO_ENCONTRADO`, inclusive para conversa de ano encerrado, sem o 409 que confirmaria que ela existe.
  - A versão `coordenacao` do arquivo do titular continua sem a conversa, segundo o contrato em `leitura-do-titular.ts`, que o diff não toca. A tarefa não abre leitura nova do título.
- **Discursiva e redação (D55, item 2a):**
  - A conferência da entrada e da saída não mudou, e agora recebe só os turnos da conversa da pergunta.
  - Separar as conversas não abre contorno: o texto colado em A não vai ao modelo em B, então não há o que julgar ali.
  - O teste "D55 por conversa" cobre os dois lados: A recusa e B responde.
  - O título é um pedaço do que o professor escreveu, sem chamada de modelo.
- **Medir o professor (D45, D64):** `assistente_conversa_reaberta_total` leva só `escola_id`, e o teste confere as chaves exatas. Fica no Grafana da operação, sem alerta, e não aparece em tela da coordenação.
- **Volta do código:** o bloco do runbook junta conversas só dentro da mesma escola, ano, pessoa e agente. A lista e a conferência trazem só contagem.
- **Fotos:**
  - O Início mostra "Assistente de ensino" com o selo "IA".
  - Início e Conversa trazem "O Assistente é uma IA e pode errar · Nada chega à turma sem você aprovar".
  - Não há nota nem sugestão de nota, nem nada que induza uso, e "Sair" está à vista.
  - A Conversa aparece vazia, então o selo na mensagem do Assistente não foi visto em foto.

**Recomendações**

1. `packages/shared/src/assistente/conversa.ts:126`: o comentário diz que o check do banco "ainda recusa" o `artefato_gerado`. A migration `0081` passou a aceitá-lo; corrija o texto aqui ou na 4.0.
2. `docs/runbook.md:1871`: o texto diz que só se perdem as conversas já apagadas. O bloco também apaga os títulos das conversas juntadas e a separação entre elas, e o roll-forward não os traz de volta. Vale dizer isso a quem estiver de plantão.

## privacy-guardian · 1ª rodada · APROVADO · 2026-12-22 19:30:29 · `tasks/prd-chat-e-ferramentas-professor/2_task.md`

```
VEREDITO: APROVADO
```

**Campos pessoais tocados:**
- `thread_agente.titulo` é o único que muda de conteúdo. Agora traz até 44 letras tiradas do pedido do professor, e pode ter nome de aluno.
- A conversa do professor passa a ser várias por pessoa e ano.
- `conversaId` é um UUID opaco. Não há coluna nova nem dado novo de aluno.

**Fora da tabela de dados do `docs/lgpd.md`:** nada. A linha 70 já declara:
- o título e o risco de nome parcial;
- as várias conversas (2.0);
- a retenção de 12 meses, com o título durando enquanto a thread tiver mensagem.

**Autorização por objeto:** ok.
- `ConversaRepository.propria` filtra escola, dono, agente e não apagada, tudo da sessão.
- Trocar o `conversaId` pelo da colega, da coordenação ou de outra escola dá `NAO_ENCONTRADO`, também quando a conversa é de ano encerrado. O 409 só sai depois de conferido o dono, então não confirma que a conversa alheia existe.
- A conferência se repete com `for update` dentro da transação.
- `anteriores` repete o filtro de dono, ano e não apagada.
- O reenvio da chave só devolve a conversa de quem fez o pedido.

**DTO:** o `202` leva só `execucaoId` e `conversaId`. O `GET` acrescenta só `conversaId`, sem título nem dono, e `contracts.test.ts` prova isso.

**Logs:** limpos. Um teste com palavra sentinela cobre o título e o texto do pedido. O contador `assistente_conversa_reaberta_total` leva só a escola no rótulo, e o teste confere as chaves exatas.

**Auditoria:** presente onde a regra exige. A tarefa não cria leitura por coordenação, exportação, alteração de nota nem de permissão. A exclusão pelo professor é da 3.0, com o desvio já declarado.

**Envio externo:** nenhum destino nem campo novo.
- O título é derivado em código, sem modelo.
- O contexto enviado diminui: vão só os turnos da conversa da pergunta.
- O registro em `execucao_agente` e `consumo_ia` não muda.

**Ciclo de vida:**
- O arquivo do titular, a troca de nome, o expurgo e a eliminação em cascata já trabalham por conjunto de threads, e seguem valendo com várias.
- O bloco de volta do runbook apaga de fato as conversas apagadas, para o código anterior não as mostrar de novo. Ele não mistura pessoa, ano nem escola.

**Navegador:** o `conversaId` do `202` fica só em memória (`createTabStore`) e é esvaziado na troca de sessão.

**Seed/fixture:** sintético.

**Fotos da tela:** li as oito. Aparecem só o nome da própria professora, a escola e a turma sintéticas. Não há nome de aluno, matrícula nem conteúdo de conversa. A tela com mensagens não foi vista em foto, porque a vitrine não semeia conversa.

**Pergunta de fechamento:** o código responde. A tarefa não abre lugar novo onde dado de aluno fique fora do arquivo, da troca de nome ou da lista de compartilhamento. O limite do texto livre do professor já está declarado no `docs/lgpd.md`.

**O que rodei:** `contracts.test.ts`, `assistente.test.ts`, `Conversa.test.tsx` e `metrics.test.ts`, com 107 testes passando. Os testes de integração (`assistente.int`, `volta-da-f7.int`, `migracao-conversas.int`) eu li e não executei.

**Bloqueantes:** nenhum.

**Recomendações:**
1. `docs/runbook.md`, seção "Voltar o código depois da F7", parágrafo "Depois": manda registrar no `TODO.md` as contagens da lista, que saem por `escola_id` e incluem as conversas apagadas. O repositório é público, e numa escola com um só professor a contagem descreve uma pessoa. Sugiro registrar só o total, sem `escola_id`.
2. `packages/core/src/retencao/expurgo-da-escola.repository.ts`, comentário de `expurgarLote` ("o professor manda de novo e a thread nasce outra vez"): deixou de valer para o envio com `conversaId`, que agora recebe `NAO_ENCONTRADO`. Ajustar quando a 13.0 mexer no arquivo.

## revisor-geral · 1ª rodada · REPROVADO · 2026-12-22 19:31:00 · `tasks/prd-chat-e-ferramentas-professor/2_task.md`

VEREDITO: REPROVADO

**Escopo:** respeitado. As nove subtarefas estão feitas e nada invade a 3.0, a 4.0, a 5.0 ou a 12.0.

**Aderência à Tech Spec:** divergência em §9 ("Até a 5.0"), só no "Tentar de novo" da Conversa. É o bloqueante abaixo. As divergências declaradas no `2_task.md` já estão na `techspec.md`. O `cenarios.md` traz a da web até a 5.0 e não descreve o e2e da 2.7.

**Portão local:** carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo).

**Fotos:** as oito conferem com a spec e não mostram nada que a tarefa não pediu.

## Bloqueantes

1. **"Tentar de novo", depois que a execução de um pedido do Início falha, abre uma segunda conversa com a mesma pergunta.**

   **Onde:** `apps/web/src/areas/professor/assistente/Conversa.tsx:81` e `:195`, que ligam o `repetir` do ciclo direto a `FalhaDoPedido`.

   **O que acontece:**
   - O pedido do Início sai sem `conversaId`, recebe o `202` com a conversa B e a pergunta fica gravada em B.
   - A execução termina em `falhou` com erro passageiro (por exemplo, `IA_INDISPONIVEL`), e a tela oferece "Tentar de novo".
   - `retry` (`apps/web/src/api/ciclo-de-execucao.ts:48`) reenvia `atual.pedido` com chave nova. Esse pedido nunca recebeu o `conversaId`, porque só `startNestaConversa` (`Conversa.tsx:101`) o acrescenta.
   - A API cria a conversa C, com o mesmo título. B fica com uma pergunta sem resposta e vai aparecer duplicada na lista da 12.0 e da 6.0.

   **Por que bloqueia:**
   - A Tech Spec §9 manda a Conversa enviar o id do `202` do ciclo atual enquanto a resposta não foi relida, e é esse o estado aqui.
   - Pelo RF1, quem abre conversa nova é o pedido enviado em Início, e não a repetição na Conversa.
   - A falha passageira do provedor é o caso comum desse botão.
   - Nenhum teste cobre isto: o e2e `professor-conversa.spec.ts:224-229` compara só o texto e a chave.

   **Prova:** rodei um caso com o ciclo em `falhou` (com `execucaoId`), `CONVERSA_ACEITA` com a mesma chave e id B, e cliquei em "Tentar de novo". O corpo do `POST` saiu com `texto`, `turmaId`, `disciplinaId` e `chaveEnvio`, sem `conversaId`. A sonda está em `/tmp/claude-1000/s/814732521629/scratchpad/revisor-geral-r1/sonda.test.tsx`.

   **Correção exigida:**
   - Na repetição após execução que falhou, o pedido leva o `conversaId` do `202` daquele ciclo.
   - O reenvio de um envio que não foi aceito (mesma chave) continua igual.
   - Incluir o caso em `Conversa.test.tsx`, com o bloco de mutação, e a linha em `cenarios.md` §1 (RF1, "Até a 5.0").
   - Registrar no `5_task.md` a "falha depois do `202`". Hoje ele só cobre "Falha antes do 202", e a 5.0 vai refazer esse trecho.

## Recomendações

- **`Conversa.tsx:100` e `:216`:** a caixa aparece assim que os vínculos carregam, mesmo com a conversa ainda carregando ou com erro de leitura. O pedido enviado nesse intervalo vai sem `conversaId` e abre outra conversa em silêncio. Vale segurar o envio até a leitura terminar, ou declarar o comportamento na §9.
- **`2_task.md`, "Arquivos previstos":** faltam arquivos que a tarefa alterou:
  - `apps/api/src/app.module.ts`
  - `apps/api/test/volta-da-9-0.int.test.ts`
  - `apps/web/src/paths.ts`
  - `infra/grafana/paineis/fundacao.json`
  - `infra/test/metricas.int.test.ts`
  - `packages/core/src/error/domain.exception.ts`
  - `packages/core/src/telemetry/metrics.test.ts`
  - `tools/testes/metricas.ts`

## frontend-reviewer · 1ª rodada · AJUSTES NECESSÁRIOS · 2026-12-22 19:31:04 · `tasks/prd-chat-e-ferramentas-professor/2_task.md`

VEREDITO: AJUSTES NECESSÁRIOS

Tela vista: sim (8 fotos lidas, cheia e vazia, a 1366 px e 360 px). A vitrine não semeia conversa, então a Conversa com mensagens foi conferida pelo código e por uma sonda em jsdom.

Estados: ok. Carregando e erro foram conferidos pelo código, e o vazio convida a fazer um pedido.

Acessibilidade: a tarefa não mudou marcação, foco nem rótulos.

Chromebook fraco: sem risco novo. A lista continua paginada de 50 em 50. Não testei com throttling de rede e de CPU.

Celular: sem rolagem horizontal nem controle cortado nas fotos, e nada depende de hover. A tarefa não mudou o desenho das telas.

Ação oficial protegida: sim. Nada mudou nesse caminho.

**Bloqueantes**

1. `apps/web/src/areas/professor/assistente/Conversa.tsx:89-101`: a Conversa mostra a conversa anterior com o pedido novo colado no fim, embora ele pertença a outra conversa.
   - **Como acontece:** o Início agora abre uma conversa nova a cada pedido (`inicio/Home.tsx:46,87`). A Conversa ainda desenha o que está no cache (`staleTime` de 30 s), ou o que o `GET` devolveu antes de o `POST` gravar, e acrescenta o pedido por baixo.
   - **Se a resposta dá certo:** o histórico antigo aparece e depois some quando a conversa é relida.
   - **Se a execução falha:** nada é relido (`chavesParaInvalidar` só roda em `concluida`), e a mistura fica na tela. O pedido seguinte vai para a conversa nova enquanto a professora vê a antiga. Ela acredita que o Assistente tem aquele contexto, e ele não tem (RF1).
   - **Se o envio é recusado antes do `202`:** o pedido seguinte entra na conversa antiga.
   - **Contra a spec:** a `techspec.md` §9 ("Até a 5.0") diz que a tela mostra só a conversa mais recente.
   - **Prova:** reproduzi a falha da execução com os componentes reais (`/tmp/claude-1000/s/814732521629/scratchpad/frontend-reviewer-r1/sonda.test.tsx`). A tela ficou com "PERGUNTA ANTIGA sobre mitose", a resposta antiga, "o que é mol?" e o aviso de falha. O envio seguinte levou o `conversaId` da conversa nova.

   **Correção exigida:**
   - Calcular a conversa do ciclo: `aceita.conversaId` quando a `chaveEnvio` bate, senão `ciclo.pedido.conversaId`.
   - Enquanto houver pendente e essa conversa for diferente de `conversa.data.pages[0].conversaId`, não mostrar as mensagens lidas nem o "Ver mensagens anteriores".
   - No mesmo caso, o envio seguinte usa a conversa do ciclo, ou vai sem `conversaId` se o pedido não chegou a ser aceito.
   - Limpar só o cache não basta, porque o `GET` disputa com o `POST`.
   - Acrescentar em `Conversa.test.tsx` o caso de um pedido vindo do Início, com o `GET` devolvendo outra conversa e a execução falhando. O caso "o `202` de um pedido que já não é o da tela" pode precisar de `conversaId` no pedido da fixture.

**Recomendações**

- `Conversa.tsx:158`: "Ver mensagens anteriores" busca na conversa mais recente do servidor, não na que está na tela. Se outra passar à frente, a página vem vazia ou misturada. A leitura por id (12.0) resolve.
- `Conversa.tsx:220`: a caixa aceita pedido enquanto a conversa ainda carrega, e nesse caso abre uma conversa nova sem avisar. Em rede lenta, vale esperar o `conversa.isPending`.
- `CONVERSA_DE_ANO_ENCERRADO` diz "comece uma nova", mas a Conversa não terá essa ação até a 5.0. Na prática, só aparece na virada do ano.
- Anterior a esta tarefa e fora do diff: a 360 px a barra de baixo mostra "FERRAMEN..." e o topo corta o nome da escola ("Colég..."). Vale registrar no `TODO.md`.

## test-engineer · 1ª rodada · REPROVADO · 2026-12-22 19:31:06 · `tasks/prd-chat-e-ferramentas-professor/2_task.md`

```
VEREDITO: REPROVADO
```

São dois bloqueantes, os dois de prova. Não encontrei defeito no código de produção.

**O que rodei**
- Passaram os 6 arquivos de unidade, web e contrato que a tarefa mudou (141 casos).
- `assistente.int.test.ts` **não rodou**: há despachante e workers de pé no compose `educa-teste-2`, e o setup recusa. Não os derrubei, porque podem ser de outra pessoa.
- `volta-da-f7.int.test.ts` eu não rodei: ele age sobre o banco de teste inteiro, que outros revisores usam agora.
- `migracao-conversas.int.test.ts` e `mvp-tables.int.test.ts` também não rodei.
- A auditoria desses quatro é por leitura.

**Cenários exigidos:** as 27 linhas da tabela do `2_task.md`, as linhas (2.0) de `cenarios.md` §1 e §2, e a volta da §4.

**Cobertos:** todas as linhas têm teste citado pelo nome e com asserção sobre o resultado, com a ressalva do bloqueante 2 na conferência da volta.
- **Caminho feliz:** duas conversas com título próprio e continuação pela mais antiga.
- **Borda:**
  - pedido "...", ano encerrado e escola sem ano em curso;
  - conversa apagada no meio do envio;
  - reenvio da chave;
  - 23h30 e 0h30 de São Paulo.
- **Permissão:** função suspensa e coordenação.
- **Isolamento:** colega, coordenação e escola B, no ano em curso e no encerrado.
- **Concorrência:** a mesma chave em paralelo de verdade, com o primeiro envio parado.
- Não há `.skip` nem provedor pago. O único dublê novo, o `TrechoSearch` que apaga a conversa no meio, não esconde a regra.

**Bloqueantes:**

1. **O bloco de mutação do `for update` fica vermelho pelo motivo errado** (`apps/api/src/assistente/assistente.int.test.ts:741-764`, espera na linha 753).
   - **O que está errado:** sem o `for update`, o `update … set apagada_em` não espera. A pergunta só prende a conversa pela FK (`for key share`), que não barra esse `update`. O teste então cai no prazo de 15 s do `esperarNaTrava` ("não aconteceu a tempo").
   - A asserção final (`perguntasDe` com as duas perguntas) passaria do mesmo jeito, porque `#exigirDono` não olha `apagada_em`. Só o prazo distingue.
   - `cenarios.md` §2 proíbe isso ("nunca o do prazo"), e o "Como testar" da tarefa pede `Promise.race`.
   - **Correção exigida:** correr a espera contra o próprio apagar e afirmar quem chegou primeiro. Por exemplo: `const desfecho = await Promise.race([esperarNaTrava(…).then(() => 'esperou'), apagar.then(() => 'passou')])` e `expect(desfecho).toBe('esperou')`. Depois, rodar o bloco de novo e conferir que o vermelho é o dessa asserção.

2. **Duas cláusulas do SQL da volta não têm bloco, motivo escrito nem caso que as distinga** (`docs/runbook.md`). O `--faltando` não acusa, porque não lê o runbook.
   - **Linha 1920, `group by … having count(*) > 1` da conferência:** se ela sair, `volta-da-f7.int.test.ts` segue verde. Antes do bloco, a conversa apagada já deixa a contagem acima de 0 (`:135`). Depois dele dá 0 (`:139`), e o caso final só prova a apagada (`:157-158`). A linha "§4: conferência" fica provada pela metade.
     **Correção exigida:** depois do bloco, tirar o índice, gravar uma segunda conversa não apagada da mesma pessoa e exigir que a conferência dê 1, com o bloco de mutação dessa linha.
   - **Linhas 1901 e 1906, o termo `agente`** (`partition by …, agente` e `o.agente = t.agente`): a montagem só tem conversas do Assistente. Sem o termo, a volta juntaria ou apagaria a conversa de outro agente, e nenhum teste cairia. Hoje só o Assistente grava nessa tabela, então o risco é futuro, mas `cenarios.md` §4, passo 5, exige a separação.
     **Correção exigida:** pôr na montagem uma conversa mais antiga da professora com `analista_de_desempenho_escolar`, exigir que ela sobreviva com a mensagem dela, e declarar um bloco para cada linha.

**Recomendações:**
- `assistente.int.test.ts:1016` (mesma chave em paralelo): usar também `Promise.race`, como a tarefa pede. Aqui o bloco declarado cai na asserção certa, por isso não bloqueia.
- `assistente.service.ts`, "o envio desfeito não conta": nenhum caso prova. Contar dentro do `aoGravar` passaria. Bastaria um envio que falha depois da releitura, e um reenvio da chave em conversa de outro dia, ambos sem subir o contador.
- `0081_varias_conversas.sql`: tirar o `NOT VALID` não derruba teste nenhum. Vale um bloco, ou uma linha com o motivo.
- Falta um caso da professora que dá duas disciplinas e continua a mesma conversa com outra disciplina: a pergunta deve gravar a disciplina nova, na mesma conversa.
- Antes do carimbo, rodar `assistente.int.test.ts` com os workers do `educa-teste-2` parados por quem os subiu.

## infra-guardian · 1ª rodada · APROVADO · 2026-12-22 19:34:02 · `tasks/prd-chat-e-ferramentas-professor/2_task.md`

```
VEREDITO: APROVADO
Caminho quente tocado: IA (envio ao Assistente) | migration
Rate limit: ok (12/min por usuário e 120/min por escola, contados antes de qualquer consulta)
Fila e prioridade: ok (sem mudança; fila `ferramenta`, job no outbox na mesma transação)
Concorrência: protegida (chave única `(escola_id, chave_envio)`, conversa criada na transação da execução, `for update` na continuação)
Índice e paginação: ok nas consultas novas; `perguntaDaChave` tem plano ruim com a escola fora da estatística (recomendação 1)
Degradação de IA: ok (sem mudança; o título não chama modelo)
Migration: compatível (ressalva na recomendação 2)
Métrica e alerta: ok (contador só com `escola_id`, painel novo, sem alerta novo)
Bloqueantes: nenhum
```

**O que não rodei:** `assistente.int`, `volta-da-f7.int` e `migracao-conversas.int`. O setup recusou porque há workers de pé no `educa-teste-2`, e não os derrubei. Esses três auditei por leitura; precisam rodar antes do carimbo. Três arquivos de unidade e guarda passaram (105 testes).

**Medidas**

Foram feitas em tabelas temporárias no `educa-teste-2`, com `rollback`. A base tinha 9 escolas, 270 mil execuções e 540 mil mensagens analisadas. Depois do `analyze` entrou uma escola nova com 3.000 execuções e 6.000 mensagens.

| Consulta | Escola fora da estatística | Escola dentro da estatística |
|---|---|---|
| `anteriores` | 1,0 ms, 570 buffers | 0,08 ms, 21 buffers (base de 100 escolas) |
| `propria` com `for update` | 0,013 ms (base de 100 escolas) | não medida |
| `perguntaDaChave` | **529 ms**, 435 mil buffers | 0,04 a 0,16 ms (bases menores) |
| Pergunta por `execucao_id`, só em `mensagem_agente` | 0,8 ms | não medida |

O `VALIDATE` da 0082 levou 100 ms com 546 mil mensagens. Mesmo com a trava da 0081 ainda presa, a parada é curta.

**Recomendações**

1. **`perguntaDaChave` no reenvio** (`apps/api/src/assistente/conversa.repository.ts`, chamada por `#conversaDaChave` em `assistente.service.ts`).
   - **Problema:** a junção de três tabelas vira laço aninhado quando a escola está fora da estatística. O custo cresce com perguntas × execuções da escola. Com cerca de 6.000 de cada, a projeção é encostar no `statement_timeout` de 2 s.
   - **Por que não bloqueia:** a consulta é anterior à tarefa e não mudou. Na requisição ela só roda no reenvio da chave, e ficou abaixo do prazo no volume medido.
   - **Correção no reenvio:** o `agendar` já devolve o `execucaoId`. Basta ler `thread_id` em `mensagem_agente` por `(escola_id, execucao_id, autor)` e conferir com `propria`.
   - **O `preparar` do worker** usa a mesma consulta em toda mensagem. Se a reescrita não couber aqui, registre no `TODO.md` com dono. O item atual só cita `anteriores`.

2. **API antiga na janela do deploy** (`techspec.md` §7c).
   - A linha que aceitava esse caso saiu do texto, mas ele continua existindo.
   - Sem o índice único, o `garantirThread` da `main` insere uma conversa vazia a cada envio e grava a mensagem em qualquer uma delas.
   - A conversa vazia pode ficar como a mais recente, e o `GET /assistente/conversa` novo abriria sem o histórico.
   - Devolva a linha à spec e diga no procedimento de deploy para parar a API antes do `migrar`, ou para apagar depois as conversas sem mensagem.

3. **Teste de carga** (`infra/k6/justica-entre-escolas.js:518`).
   - O contrato segue válido, mas agora todo envio abre uma conversa nova, sem turnos anteriores.
   - O cenário deixou de exercitar o histórico no prompt e não passa pelo `for update`. Mande `conversaId` em parte das iterações.

4. **Runbook da F7, "Antes de voltar"**: a 4.0 precisa completar o bloco para o `artefato_gerado` (subtarefa 4.5). Até lá, a coluna `artefatos_na_conversa` deve dar 0. Vale escrever "se não der 0, não siga".

## tenancy-guardian · 2ª rodada · APROVADO · 2026-12-22 20:28:29 · `tasks/prd-chat-e-ferramentas-professor/2_task.md`

VEREDITO: APROVADO

**Tabelas verificadas:** nenhuma tabela nova nem alterada desde a 1ª rodada.
- As migrations `0081` e `0082` não aparecem no diff entre as rodadas.
- `thread_agente` e `mensagem_agente` mantêm `escola_id`, `ano_letivo_id`, id UUID e FKs compostas com a escola.

**Queries verificadas:**
- **`conversa.repository.ts` e `assistente.service.ts`:** não mudaram desde a rodada aprovada. Escola e dono vêm da sessão. O `conversaId` do cliente é conferido por `propria` antes do envio e de novo com `for update`, dentro da transação.
- **`Conversa.tsx`:** o `conversaId` que "Tentar de novo" agora envia é só uma indicação. O servidor confere a posse, então a mudança não abre acesso.
- **SQL do runbook da F7:** os três blocos e a conferência não mudaram, só o texto em volta. A partição e a junção usam escola, ano, pessoa e agente.
- **Registro no `TODO.md`:** o runbook agora manda anotar só o total, sem `escola_id`, o que evita expor contagem por escola num repositório público.
- **Rede e `@Unscoped()`:** nenhum uso novo.

**Teste de isolamento:** presente e efetivo.
- **Caso novo:** `assistente.int.test.ts:861` usa a escola B com o `usuarioId` da dona em A. Em `propria`, só `eq(threadAgente.escolaId, …)` separa esse caso. Sem a cláusula, a linha é achada e o `toBeUndefined()` quebra, no ano em curso e no encerrado.
- **Mutação:** essa remoção tem bloco no `2_task.md`. O carimbo do portão registra 74 mutações, e não as repeti.
- **`anteriores` e `#exigirDono`:** tirar só a cláusula de escola continua sem derrubar teste. Não há vazamento, porque o ano letivo do contexto e a FK composta barram a linha cruzada. A tarefa declara o motivo.
- **O que rodei:** os 2 casos de isolamento em integração passaram. Passaram também a guarda de escopo, a de arquitetura, os contratos e o `Conversa.test.tsx` (192 testes). O `volta-da-f7.int.test.ts` eu só li.

**Recomendações da 1ª rodada:**
- Contexto cruzado no teste: feito.
- `docs/mvp-contratos.md`, linha de `thread_agente`: corrigida.
- `#exigirDono` sem olhar `apagada_em`: registrada no `TODO.md`, com a 3.0 como dona.

**Bloqueantes:** nenhum

**Recomendações:** nenhuma nova

## privacy-guardian · 2ª rodada · APROVADO · 2026-12-22 20:28:49 · `tasks/prd-chat-e-ferramentas-professor/2_task.md`

```
VEREDITO: APROVADO
Campos pessoais tocados: nenhum novo desde a 1ª rodada. Seguem o título derivado do pedido do professor (thread_agente.titulo) e o conversaId, um UUID opaco.
Fora da tabela de dados do docs/lgpd.md: nada (a linha 70 cobre o título, o risco de nome de aluno nele, as várias conversas e a retenção de 12 meses)
Autorização por objeto: ok
Logs: limpos
Auditoria: presente onde a regra exige; o diff não cria ação que a peça
Envio externo: nada novo; mesmo destino e mesmo registro, só com os turnos da conversa da pergunta
Seed/fixture: sintético
Bloqueantes: nenhum
Recomendações: uma, no fim
```

**Escopo:** auditei o diff entre as rodadas e o que ele afeta. O código, os testes e os documentos na árvore são os do diff. Só o arquivo de achados mudou depois dele.

**Recomendações da 1ª rodada** (não havia correção exigida)
- **Contagens no `TODO.md`:** feito. Em `docs/runbook.md`, seção "Voltar o código depois da F7 (rollback)", o "Depois" agora pede só o total, sem `escola_id` e sem contagem por escola, e explica o motivo.
- **Comentário de `expurgarLote`:** registrado no `TODO.md`, com a tarefa 13.0 como dona.

**O que o diff muda na regra 20**
- **`Conversa.tsx`:** a tela mostra menos do que antes. O pedido do Início não aparece mais junto com a conversa anterior.
    - O `conversaId` enviado vem do `202`, do pedido ou da leitura da própria professora. A API confere a posse no envio e de novo na gravação, com a linha presa.
    - O `conversaId` do `202` fica só em memória e é esvaziado na troca de sessão.
- **Isolamento:** entrou o caso da escola B com o usuário da dona. Ele prova sozinho a cláusula de escola em `propria`.
- **Erro:** o novo caso de envio desfeito termina em 500. O filtro responde só o código e a mensagem do catálogo, e o log leva um resumo do erro, sem a mensagem nem a consulta.
- **Volta do código:** o runbook agora diz que os títulos e a separação das conversas se perdem. A conversa com outro agente fica separada, com teste. Nenhuma mensagem passa de uma pessoa, ano ou escola para outra.
- **`TODO.md` e achados:** trazem só medidas em base sintética, sem dado de pessoa.

**Fotos da tela:** li as oito. Aparecem o nome da própria professora, a escola e a turma, todos sintéticos. Não há nome de aluno, matrícula nem conteúdo de conversa. A Conversa com mensagens não foi vista em foto; conferi pelo código e pelos testes de unidade.

**O que rodei:** `Conversa.test.tsx`, `assistente.test.ts` e `contracts.test.ts`, com 96 testes passando. Os de integração (`assistente.int`, `volta-da-f7.int`) eu li e não executei.

**Pergunta de fechamento:** o código responde. O diff não abre lugar novo para dado de aluno nem destino externo novo. O limite do texto livre do professor já está declarado no `docs/lgpd.md`.

**Recomendação** (anterior a esta tarefa, não bloqueia)
- **`docs/runbook.md:1865`**, no "Depois" da seção anterior à da F7: ainda manda registrar no `TODO.md` as provas no papel "só contagem por escola". É o mesmo risco corrigido na F7, porque o repositório é público. Vale trocar pelo total.

## infra-guardian · 2ª rodada · APROVADO · 2026-12-22 20:29:12 · `tasks/prd-chat-e-ferramentas-professor/2_task.md`

```
VEREDITO: APROVADO
Caminho quente tocado: IA (envio ao Assistente) | migration (sem mudança nesta rodada)
Rate limit: ok
Fila e prioridade: ok
Concorrência: protegida
Índice e paginação: ok (o plano ruim de `perguntaDaChave` está no TODO.md com dono)
Degradação de IA: ok
Migration: compatível (ressalva da janela do deploy no TODO.md, recomendação 1)
Métrica e alerta: ok
Bloqueantes: nenhum
Recomendações: três, abaixo
```

**O que auditei:** o diff desde a 1ª rodada. A árvore atual é igual à do diff. A API, as migrations e a métrica não mudaram; no código de produção, mudaram só `Conversa.tsx` e um comentário em `conversa.ts`. A 1ª rodada não tinha correção exigida por este revisor.

**O que conferi no diff**
- **"Tentar de novo" (`Conversa.tsx`):**
  - O envio que não foi aceito, e a consulta que não respondeu, repetem com a mesma `chaveEnvio`. A API devolve a mesma execução.
  - Só a execução que falhou de fato leva chave nova, agora na mesma conversa. Não há execução em dobro nem requisição a mais.
- **Testes de concorrência:** o apagar no meio do envio e a mesma chave em paralelo agora usam `Promise.race`. Sem a trava, quem falha é a asserção, e não o prazo.
- **Contador `assistente_conversa_reaberta_total`:** um caso novo prova que o envio desfeito e o reenvio da chave não contam.
- **Runbook da F7:** traz "se não der 0, não siga" e descreve o que se perde. O teste da volta cobre outro agente e a segunda conversa não apagada.

**O que rodei:** `assistente.int`, `volta-da-f7.int` e `migracao-conversas.int`, que faltaram na 1ª rodada, com 78 testes passando. Os testes de unidade da pasta do Assistente na web também passaram (67). Não rodei as mutações nem o teste de carga.

**Recomendações** (as três já estão no `TODO.md`, com dono)
1. **API antiga na janela do deploy:** resolver antes do pouso na `main`, como está escrito. Sem o índice único, o `garantirThread` da `main` insere uma conversa vazia a cada envio, porque usa `onConflictDoNothing()` sem alvo. Não dá erro, mas a vazia pode virar a conversa em uso. A `techspec.md` §7c ainda não traz essa linha.
2. **`perguntaDaChave` com a escola fora da estatística:** o `preparar` do worker usa essa consulta em toda mensagem. Se a tarefa 12.0 atrasar, adiante a troca pela leitura por `(escola_id, execucao_id, autor)`, antes de entrar escola nova.
3. **`infra/k6/justica-entre-escolas.js`:** mandar `conversaId` em parte das iterações, para o teste de carga voltar a exercitar o histórico e o `for update`.

## revisor-geral · 2ª rodada · APROVADO · 2026-12-22 20:29:19 · `tasks/prd-chat-e-ferramentas-professor/2_task.md`

VEREDITO: APROVADO

**Escopo:** respeitado. As correções da rodada ficam no provisório "Até a 5.0", no runbook, nos testes e nos documentos. Nada invade a 3.0, a 4.0, a 5.0 ou a 12.0.

**Aderência à Tech Spec:** ok. O "Tentar de novo" agora segue a §9 ("Até a 5.0"). As duas divergências do `2_task.md` estão na `techspec.md`.

**Portão local:** carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo).

**Correções exigidas na 1ª rodada:** todas feitas.
- **Repetição após execução que falhou:** `retryDoPedido` (`Conversa.tsx:111-114`) reenvia pela `startNestaConversa`, com chave nova e o `conversaId` do `202` daquele ciclo.
- **Envio não aceito:** continua pelo `repetir`, com a mesma chave e o mesmo corpo. Vale também quando só a consulta da execução cai, porque esse ciclo falha sem `execucaoId`.
- **Teste:** `Conversa.test.tsx` cobre as duas falhas, e há três blocos de mutação. Rodei `Conversa.test.tsx` e `Home.test.tsx`: 50 passaram. Não rodei os testes de integração.
- **Documentos:** a linha nova está em `cenarios.md` §1 (RF1), e "Falha depois do 202" está no `5_task.md`.

**Fotos:** as oito conferem com a spec e não mostram nada que a tarefa não pediu. A Conversa aparece vazia, então o pedido do Início sozinho na tela eu conferi só pelo código e pelos testes.

**Bloqueantes:** nenhum.

**Recomendações:**
- **`techspec.md` §9, "Até a 5.0" (linhas 163-165):** ainda diz só que a tela "mostra só a conversa mais recente". Falta o que a rodada acrescentou e já está em `cenarios.md`:
  - o pedido do Início ainda não lido aparece sozinho, sem a conversa anterior;
  - se ele foi recusado antes do `202`, o pedido seguinte vai sem `conversaId`.
- **`cenarios.md` §4 (linhas 140-141):** diz que "só as conversas apagadas pela professora se perdem". O runbook agora diz que se perdem também os títulos e a separação entre as conversas. Alinhar o texto.
- **`techspec.md` §7c, linha "Erro que não diz se gravou":** a API antiga na janela do deploy saiu do texto, e a pendência ficou só no `TODO.md`, com o Arquiteto. Precisa voltar à spec antes do pouso na `main`.
- **`2_task.md`:**
  - "Recomendações sem aplicar" ainda diz "Nenhuma até a primeira rodada", mas há várias adiadas no `TODO.md`. Apontar para elas.
  - "Arquivos previstos" marca `e2e/professor-semana-painel.spec.ts` como alterado, e a própria tarefa registra que ele não mudou.

## frontend-reviewer · 2ª rodada · APROVADO · 2026-12-22 20:29:36 · `tasks/prd-chat-e-ferramentas-professor/2_task.md`

VEREDITO: APROVADO

Tela vista: sim (8 fotos lidas, cheia e vazia, a 1366 px e 360 px). A vitrine não semeia conversa, então a Conversa com mensagens foi conferida pelo código e pelos testes.

Estados: ok. Carregando e erro foram conferidos pelo código, e o vazio convida a fazer um pedido.

Acessibilidade: a correção não mudou marcação, foco nem rótulos.

Chromebook fraco: sem risco novo, porque a correção não faz requisição a mais. Não testei com throttling de rede e de CPU.

Celular: sem rolagem horizontal e sem dependência de hover. O log `/tmp/claude-1000/s/814732521629/scratchpad/e2e-r2.log` mostra 16 testes passados, com os projetos `chromebook` e `celular`; eu li o log e não rodei o e2e.

Ação oficial protegida: sim. Nada mudou nesse caminho.

Bloqueantes: nenhum

**Correção exigida na 1ª rodada: feita.** O código está em `apps/web/src/areas/professor/assistente/Conversa.tsx`.

| Exigência | Onde |
|---|---|
| Conversa do ciclo: a do `202` se a chave bate, senão a do pedido | linha 90 |
| Enquanto for outra conversa, esconder as mensagens lidas e o "Ver mensagens anteriores" | linhas 95-97 e 170 |
| O envio seguinte usa a conversa do ciclo, ou vai sem `conversaId` | linhas 107-108 |
| "Tentar de novo" depois de a execução falhar continua na conversa do `202` | linhas 111-114 |
| Casos novos em `Conversa.test.tsx` (execução falhada, envio recusado, "Tentar de novo") | presentes |

Rodei `Conversa.test.tsx`, `conversa.test.ts` e `Home.test.tsx`: 65 testes passaram. Também conferi no código o caso em que a conversa anterior termina com uma pergunta de texto igual ao do pedido novo. O histórico antigo continua escondido e o pedido aparece.

Recomendações:
- **Histórico escondido depois de recusa:** se um pedido do Início é recusado antes do `202`, a conversa anterior fica escondida até sair um pedido novo ou a página ser recarregada. Com a função suspensa nesse intervalo, a caixa fica desligada e só recarregar traz o histórico. A 5.0, que refaz esse trecho, deve dar um caminho de volta.
- **360 px, anterior à tarefa:** as fotos ainda mostram "FERRAMEN..." na barra de baixo e o nome da escola cortado no topo. Já está no `TODO.md`, para o Orquestrador abrir a correção.

## test-engineer · 2ª rodada · APROVADO · 2026-12-22 20:29:52 · `tasks/prd-chat-e-ferramentas-professor/2_task.md`

```
VEREDITO: APROVADO
```

**O que rodei nesta rodada, tudo verde**
- `assistente.int.test.ts`: 67 casos. Na 1ª rodada ele não tinha rodado.
- `volta-da-f7.int.test.ts` e `migracao-conversas.int.test.ts`: 11 casos.
- `Conversa.test.tsx`: 29 casos.
- O carimbo do portão registra as 74 mutações do documento. Não refiz nenhuma: conferi por leitura se as novas ficam vermelhas pelo motivo certo.

**Correções exigidas na 1ª rodada**
1. **`for update`: feita.**
   - `assistente.int.test.ts:756-757` corre a espera contra o próprio apagar e afirma `'o apagar esperou'`.
   - Sem a trava, o `update` passa pela FK e quem cai é essa asserção, não o prazo de 15 s.
2. **SQL da volta: feita nas três cláusulas, cada uma com bloco.**
   - **`having count(*) > 1`:** `volta-da-f7.int.test.ts:163-167` tira o índice, grava uma segunda conversa não apagada e exige 1. Com `having false` daria 0.
   - **`agente` no `partition by`:** a mensagem do outro agente iria para a conversa do Assistente, e cairiam os autores e os textos (`:146-147`).
   - **`o.agente = t.agente`:** a conversa do outro agente sairia, e a contagem de 4 cairia (`:141`).

**Cenários exigidos:** as 32 linhas da tabela do `2_task.md`, as linhas (2.0) de `cenarios.md` §1 e §2, e a volta da §4.

**Cobertos:** todos, com teste citado pelo nome e asserção sobre o resultado. O que entrou nesta rodada:
- **Pedido do Início na Conversa:** aparece sozinho, tanto com a execução que falha quanto com o envio recusado. A falha só é desenhada depois da leitura, então o teste não passa por a conversa ainda estar carregando.
- **"Tentar de novo":** cobre as duas falhas, conferindo `conversaId` e chave.
- **D64:** o envio desfeito e o reenvio da chave não contam.
- **Duas disciplinas:** a mesma conversa grava a disciplina nova na pergunta.
- **Isolamento:** o contexto cruzado (escola B com o usuário da dona) prova sozinho a cláusula de escola de `propria`.
- **Mesma chave em paralelo:** agora também com `Promise.race`.

Não há `.skip`, `.only` nem provedor pago nos arquivos de teste que conferi. Nenhum dublê esconde a regra testada.

**Bloqueantes:** nenhum.

**Recomendações:**
- **`2_task.md`, seção "Mutações":** o texto diz que `--faltando` lista 11 linhas, mas hoje a ferramenta lista 9. As 9 têm motivo escrito; só o número está velho.
- **`2_task.md`, "Recomendações sem aplicar":** ainda diz "Nenhuma até a primeira rodada". Aponte para os itens que foram ao `TODO.md` e ao `5_task.md`.
- **Tarefa 3.0:** ao decidir o que acontece com a resposta que chega em conversa já apagada (`#exigirDono` não olha `apagada_em`), rever `assistente.int.test.ts:1022-1025`. Esse caso fixa hoje que a mensagem é gravada na apagada.
