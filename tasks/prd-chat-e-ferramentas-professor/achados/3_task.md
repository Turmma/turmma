# Achados das revisões — `tasks/prd-chat-e-ferramentas-professor/3_task.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## tenancy-guardian · 1ª rodada · APROVADO · 2026-12-22 22:41:54 · `tasks/prd-chat-e-ferramentas-professor/3_task.md`

VEREDITO: APROVADO

**Tabelas verificadas:** nenhuma tabela nova e nenhuma migration. As queries alteradas usam `thread_agente` e `mensagem_agente`, que já têm `escola_id` e `ano_letivo_id`.

**Queries verificadas:**
- **`ConversaRepository.renomear` e `delete`:** filtram por `#daDona()` (escola, dono, agente, não apagada) mais o id. Escola e usuário vêm da sessão. A falta do filtro de ano é intencional (RF4) e está documentada.
- **`ConversaRepository.propria` com `trava`:** mesmo filtro. É usada no envio, no `preparar` e no `concluir`.
- **`ConversaRepository.resumo`:** é a leitura depois do PATCH, com o mesmo filtro da gravação.
- **`ConversaRepository.#exigirDono`:** segue com escola, ano, dono e agente. Não conferir `apagada_em` está justificado no comentário, e quem chama no envio e no `concluir` relê a conversa com trava.
- **`ExecucaoDaSessaoRepository.mensagemDoAssistente`:** escola, ano, dono e `apagada_em is null`.
- **`PATCH` e `DELETE /v1/assistente/conversas/:id`:**
  - O id passa pelo `IdPipe`.
  - O corpo é `strictObject` só com `titulo`, e `escolaId` no corpo dá `ENTRADA_INVALIDA`, com teste.
  - A permissão `assistente.gerir_conversa` é `proprio` só para o professor e `nunca` para rede, coordenação e aluno.
  - Conversa alheia, de outra escola, apagada ou inexistente responde o mesmo `NAO_ENCONTRADO`.
- **`@Unscoped()`:** nenhum novo.
- **Camada de rede:** não alcança nada do que mudou.

**Teste de isolamento:** presente e efetivo. É o caso `o PATCH e o DELETE da conversa … de outra pessoa são NAO_ENCONTRADO…`, em `apps/api/src/assistente/assistente.int.test.ts`. A conferência foi por leitura; não rodei a suíte.
- **Sem a cláusula de dono:** a colega gravaria título e `apagada_em`, e a comparação da linha cai.
- **Sem a cláusula de escola:** o contexto da escola B com o usuário da dona chama o repository direto e alcançaria a linha, então o teste também cai.
- **Cobertura:** vale para ano em curso e ano encerrado, e confere o que ficou gravado, não só o status.

**Bloqueantes:** nenhum

**Recomendações:**
- **Mutação só da cláusula de escola:** em `3_task.md`, as mutações de isolamento do PATCH e do DELETE tiram o `#daDona()` inteiro, e o caso cai já na colega. Um bloco que tire só `eq(threadAgente.escolaId, escolaId)` de `#daDona()`, apontando para este caso, registraria que o contexto cruzado prova a escola sozinha também na escrita.

## revisor-geral · 1ª rodada · APROVADO · 2026-12-22 22:42:38 · `tasks/prd-chat-e-ferramentas-professor/3_task.md`

```
VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok
Portão local: carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo)
Bloqueantes: nenhum
```

A única divergência é o `for no key update` no lugar de `for share` no `concluir`. Ela está no `3_task.md`, na `techspec.md` §5 (itens 3 e 4) e no `cenarios.md` §2, e já foi levada à 4.0.

**Recomendações**

1. **`apps/api/src/assistente/assistente.controller.ts:23`**: a linha comprida do comentário de classe não foi quebrada, só mudou de lugar.
   - O documento da tarefa pedia a quebra em "Contexto necessário". A linha 22 foi cortada em 120 colunas, mas a seguinte ficou com 163.
   - Refluir o parágrafo inteiro.

2. **`packages/shared/src/assistente/conversa.ts:7`**: mesmo defeito. O diff alongou uma linha de comentário que já passava da largura do arquivo.

3. **`apps/api/src/assistente/conversa.repository.ts`, `renomear`**: devolve `void`, e o service descobre se gravou por uma segunda leitura.
   - O `delete` ao lado e o `ArtefatoRepository.renomear` devolvem `boolean`. É um segundo jeito de fazer a mesma coisa.
   - Se um DELETE entrar entre o update e a leitura, o PATCH grava e responde `NAO_ENCONTRADO`. É inofensivo, porque a conversa está apagada.
   - Devolver `boolean` alinharia com o padrão da casa.

4. **`tasks/prd-chat-e-ferramentas-professor/3_task.md`**: dois pontos não batem com o que foi feito.
   - A autoconferência 10 fala em "cinco corridas com ordem forçada pelo gatilho". São quatro: apagar × enviar, apagar × concluir, concluir × concluir e renomear × apagar.
   - "Arquivos previstos" marca `apps/api/src/ia/ia.int.test.ts` como alterado, e ele não mudou. As mutações usam casos que já existiam nele.

## privacy-guardian · 1ª rodada · APROVADO · 2026-12-22 22:43:17 · `tasks/prd-chat-e-ferramentas-professor/3_task.md`

VEREDITO: APROVADO

**Campos pessoais tocados:** `thread_agente.titulo` (agora escrito pelo professor no PATCH, texto livre que pode trazer nome de aluno) e `thread_agente.apagada_em`. Não há campo nem migration nova.

**Fora da tabela de dados do docs/lgpd.md:** nenhum. A linha 70 já cobre o título, a data de exclusão, a finalidade e a retenção. A troca de nome da eliminação alcança `thread_agente.titulo`, e o arquivo do titular traz `titulo` e `apagada_em`.

**Autorização por objeto:** ok.
- PATCH e DELETE em `/v1/assistente/conversas/:id` filtram por escola, dono, agente e não apagada, tudo vindo da sessão.
- Trocar o id na URL dá `NAO_ENCONTRADO` para a colega, a coordenação e a outra escola, igual à conversa inexistente ou já apagada. Vale para o ano em curso e o encerrado, com teste que confere a linha gravada.
- `gerir_conversa` é `nunca` para rede, coordenação e aluno.
- `GET /v1/execucoes/:id` e o reenvio da chave também não devolvem nada de conversa apagada.
- A resposta do PATCH é um DTO estrito, sem `usuarioId`, conferido em `contracts.test.ts`.

**Logs:** limpos. O `ZodValidationPipe` lança só o código, sem repetir o valor enviado. Um teste com sentinela no título cobre o 200, o 400 e o DELETE.

**Auditoria:** ausente no apagar, de propósito. O desvio da regra 20, item 15, está declarado em `docs/lgpd.md` (linha 70) e na `techspec.md` §11, porque o registro contaria à coordenação as conversas por professor (D64; regra 70, item 8). Nenhuma outra ação desta tarefa exige auditoria.

**Envio externo:** nada novo.
- A conversa apagada antes do `preparar` não chega à busca nem ao modelo.
- Na apagada durante a resposta, a mensagem não é gravada. O consumo é registrado pelo gateway fora da transação do `concluir`, então o envio que já saiu continua registrado (conferido por leitura).

**Seed/fixture:** sintético.

**Pergunta de fechamento:** responde. A conversa apagada e ainda não expurgada continua no arquivo completo do titular, com a data da exclusão.

**Testes que rodei:**
- `contracts.test.ts`: 29 de 29.
- `assistente.int.test.ts`, só os casos de renomear e apagar, reenvio da chave e log: 4 rodadas.
  - As duas últimas passaram inteiras (35 de 35).
  - As duas primeiras tiveram 2 e 3 falhas: `404` na leitura da execução e linha de log ausente.
  - Na segunda rodada vi outros revisores rodando o mesmo arquivo, com os mesmos contêineres de teste. A causa provável é essa disputa pela fila, mas não a isolei. Vale a confirmação do portão, com a suíte rodando sozinha.

**Bloqueantes:** nenhum

**Recomendações:**
1. **Expurgo da apagada (13.0):** `docs/lgpd.md:70` promete que a conversa apagada sai na noite seguinte, mas isso só existe com a 13.0. Até lá o conteúdo fica no banco pelo prazo normal, 12 meses por padrão. A 3.0 não deve ir a produção sem a 13.0; registrar essa dependência em `tasks/prd-chat-e-ferramentas-professor/tasks.md` ou no roteiro de deploy.
2. **Origem do título:** `docs/lgpd.md:70` diz que o título "vem do pedido do professor". Acrescentar que ele também pode ser escrito pelo próprio professor ao renomear, porque um apelido ou nome parcial de aluno digitado ali também escapa da troca de nome.

## test-engineer · 1ª rodada · REPROVADO · 2026-12-22 22:44:37 · `tasks/prd-chat-e-ferramentas-professor/3_task.md`

```
VEREDITO: REPROVADO
```

Falta uma prova só: o `no-store` do PATCH não tem teste nem bloco de mutação. As demais regras da tarefa têm caso que cai sem elas.

**Cenários exigidos:** as 26 linhas da tabela de `3_task.md` e as linhas (3.0) de `cenarios.md` §1 e §2.

**Cobertos:** todos, cada um com caso nomeado.
- **Caminho feliz:** títulos de 1 e 80 letras, aparados. No DELETE, 204 e a outra conversa segue.
- **Borda:** ano encerrado, escola sem ano em curso, conversa expurgada antes do `preparar` e antes do `concluir`, reenvio da chave da conversa apagada, artefato que permanece.
- **Permissão e isolamento:** colega, coordenação e escola B, nos dois anos. O contexto cruzado chama o repository direto, e o teste compara a linha gravada.
- **Concorrência:** quatro corridas com ordem forçada por gatilho e dois DELETE em `Promise.all`. O `esperarNaTrava` ignora quem está parado no gatilho, então a ordem é real.
- **IA:** só adaptador falso ou modelo de mentira. Não há `.skip` nem mock que esconda a regra.

**Bloqueantes:**

1. **`apps/api/src/assistente/assistente.controller.ts:53`: o `@Header('Cache-Control', 'no-store')` do PATCH está sem teste e sem bloco em "Mutações".**
   - **O que está errado:** tirando a linha, nenhum teste cai. O único que confere o cabeçalho no Assistente (`assistente.int.test.ts:1571-1574`) percorre só os dois GET da 12.0. Os casos do PATCH usam `chamar`, que não devolve cabeçalhos.
   - **Por que conta como regra:** o comentário da classe promete que "a conversa sai com `no-store`", e a resposta do PATCH leva o título. A 12.0 declarou uma mutação para esse mesmo decorador em cada GET (`12_task.md:460-478`).
   - **A autoconferência não cobre:** o item 1 dispensa só os decoradores de rota e de permissão. O `--faltando` também não acusa, porque a linha não tem condição.
   - **Correção exigida:** conferir `200` e `no-store` na resposta crua de um PATCH válido, e acrescentar o bloco que tira o `@Header`, apontando para esse caso.

**Recomendações:**

1. **`apagar × concluir` (`assistente.int.test.ts:1315`):** pela ordem das asserções, sem a trava a execução termina `concluida` e o `GET` dá 404. O caso então cai em "a execução não foi lida", antes de `mensagensDoAgente`. Pôr a contagem de mensagens primeiro e declarar `falha:` no bloco, porque o documento promete o vermelho do que ficou gravado.
2. **Id fora do formato no PATCH e no DELETE:** nenhum caso o envia. Não bloqueia, porque a guarda de lint reprova `@Param` sem pipe, mas a 12.0 tem esse caso na leitura.
3. **`z.strictObject` do pedido:** os casos "com campo a mais" e o de contrato já o provam. Falta só registrar o bloco.
4. **Aluno no PATCH e no DELETE:** a recusa está só na matriz. Vale incluí-lo na lista de sessões do caso de isolamento.
5. **Autoconferência, item 10:** são quatro corridas com gatilho, e não cinco.

**Testes que rodei:**
- **`assistente.int.test.ts`:** 119 de 119, sozinho. A primeira rodada teve 11 falhas, com outro revisor rodando o mesmo arquivo nos mesmos contêineres. As falhas batem com um worker consumindo o job do outro: resposta do falso padrão e linha de log ausente. Não as conto contra a tarefa.
- **`ia.int.test.ts`:** 65 de 65.
- **Mutações:** conferi os 26 blocos contra o diff por leitura, sem aplicá-los.

## infra-guardian · 1ª rodada · APROVADO · 2026-12-22 22:45:50 · `tasks/prd-chat-e-ferramentas-professor/3_task.md`

```
VEREDITO: APROVADO
Caminho quente tocado: IA (o `preparar` e o `concluir` do Assistente, na fila `ferramenta`)
Rate limit: ok (o envio segue contado por usuário e por escola; PATCH e DELETE não têm balde próprio, como as outras edições simples da API; nada só por IP)
Fila e prioridade: ok
Concorrência: protegida
Índice e paginação: ok
Degradação de IA: não se aplica (a chamada de modelo não muda; a apagada antes do `preparar` não gasta modelo)
Migration: não se aplica
Métrica e alerta: ok (`http.server.request.duration` por rota cobre PATCH e DELETE)
Bloqueantes: nenhum
Recomendações: três, abaixo
```

**Conferido por execução**
- **Testes:** `assistente.int.test.ts` e `ia.int.test.ts` passaram inteiros, 184 de 184. As corridas e os casos de conversa apagada ou expurgada passaram em 3 rodadas seguidas, 10 de 10 em cada uma.
- **Falha que não é da tarefa:** minha primeira rodada teve 4 falhas em 28. Outros revisores rodavam o mesmo arquivo na mesma pilha (`educa-teste-2`), e a causa provável é um worker de outra rodada ter pegado os jobs. Sem ninguém em paralelo, deu 28 de 28.
- **Plano com a escola fora da estatística** (tabelas de sonda, 10 escolas, 30 mil mensagens em cada): a busca da conversa no `propria` com trava, no PATCH e no DELETE desce por `(escola_id, id)` e lê 4 a 5 buffers.
- **Ordem das travas, por leitura:** o envio e o `concluir` prendem a conversa, e cada um só toca a própria execução. Não há ciclo.

**Recomendações**
1. **`apps/api/src/ia/execucao.repository.ts:343` (`mensagemDoAssistente`).**
   - Com a escola fora da estatística, a consulta lê 477 buffers (cerca de 1 ms), contra 7 dentro dela. O custo cresce com as mensagens da escola até o autovacuum.
   - O plano é o mesmo sem o `apagada_em is null`, então não veio desta tarefa.
   - A saída é ler a mensagem pelo id e conferir a conversa em outra leitura. Falta a linha no `TODO.md`.
2. **`perguntaDaChave` está sem dono real.** A linha do `TODO.md` (529 ms com a escola fora da estatística) aponta para a 12.0, já implementada, e segue aberta. O `preparar` já chama `propria` logo depois, o que deixa pronta metade da saída proposta. Dê um novo dono à linha antes de entrar escola nova.
3. **Revisores em paralelo na mesma pilha de teste** produzem falha falsa em arquivo que usa a fila de IA. Vale registrar na retro: um ambiente por revisor, ou rodadas em série.

## conformidade-reviewer · 1ª rodada · APROVADO · 2026-12-22 22:46:02 · `tasks/prd-chat-e-ferramentas-professor/3_task.md`

VEREDITO: APROVADO

**Caminhos de escrita em Nota:** nenhum no diff. A tarefa grava só em `thread_agente` (`titulo` e `apagada_em`), e a resposta do Assistente continua em `mensagem_agente`. Todos com autor humano? Não se aplica, nenhum caminho novo ou alterado.

**Decisão autônoma sobre aluno:** ausente.

**Aprovação registrada:** ok, sem mudança.
- A conversa é do professor com o Assistente e não chega ao aluno.
- O artefato gerado antes de apagar continua em Criados, com teste.
- A exceção do tutor (D47) não foi estendida a outro agente.

**Supervisão do tutor:** ok, não foi tocada. `mensagemDoTutor`, em `execucao.repository.ts`, não mudou.

**Autonomia declarada e visível:** sim, sem mudança. Com a função suspensa, enviar e gerar seguem recusando; renomear e apagar funcionam.

**O que conferi na regra 70:**
- **Item 8 (D45), conversa fora do alcance da coordenação:** ok.
  - `gerir_conversa` é `proprio` para o professor e `nunca` para coordenação, rede e aluno.
  - Renomear e apagar filtram por escola, dono e agente.
  - Colega, coordenação e escola B recebem `NAO_ENCONTRADO`, no ano em curso e no encerrado.
- **Item 9 (D64), sem indicador por professor:** ok. Apagar não gera auditoria, para não contar conversas por professor. O desvio da regra 20, item 15, está escrito na `techspec.md` §11 e em `docs/lgpd.md`, linha 70, e tem teste. A única métrica do módulo é por escola.
- **Item 6, o que a IA gerou:** ok. Apagar não mexe em `execucao_agente`, `consumo_ia` nem no artefato.
- **Item 2a (D55):** ok. O diff não mexe na recusa por regra fixa nem na conferência da saída. A releitura no `concluir` vem depois da validação e só acrescenta recusa.
- **Item 4b (D59):** ok na API. Apagar é um pedido só, e vale em qualquer ano e com a função suspensa.
- **Resposta atrasada:** a conversa apagada não chega à busca nem ao modelo, não recebe a resposta, e o `GET` da execução deixa de devolvê-la.

**Testes que rodei:** o bloco "renomear e apagar" de `assistente.int.test.ts`, duas vezes, sem mudança no código entre elas.
- **1ª rodada:** 3 falhas em 28: "conversa expurgada enquanto o modelo responde", "apagar × concluir" e "concluir × concluir". Outros revisores rodavam o mesmo arquivo ao mesmo tempo.
- **2ª rodada, sem as outras:** 28 de 28.
- **Causa provável:** o worker de uma rodada pegou o job da outra, porque o Redis de teste é o mesmo. É inferência minha, não provei.

**Bloqueantes:** nenhum.

**Recomendações:**
1. **Ordem de entrega:** não levar o DELETE à `main` antes do expurgo da 13.0. Até lá o conteúdo da conversa apagada só sai pelo prazo de idade (12 meses por padrão), e o PRD (RF3) promete que ele sai no expurgo.
2. **Tela (10.0):** a confirmação de apagar deve dizer que o artefato continua em Criados, e não pode ser mais longa que o necessário (D59).
3. **Bancada de teste:** registrar no `TODO.md` que rodadas paralelas de `assistente.int.test.ts` podem dar vermelho falso nas corridas. Outro revisor desta rodada pode ver as mesmas 3 falhas; vale repetir sozinho antes de reprovar por elas.

Saídas das rodadas:
- `/tmp/claude-1000/s/297772576509/scratchpad/conformidade-reviewer-r1/int.txt`
- `/tmp/claude-1000/s/297772576509/scratchpad/conformidade-reviewer-r1/int2.txt`

## privacy-guardian · 2ª rodada · APROVADO · 2026-12-22 23:21:09 · `tasks/prd-chat-e-ferramentas-professor/3_task.md`

VEREDITO: APROVADO

**Escopo:** auditei só o diff desde a 1ª rodada e o que ele afeta. A árvore de trabalho é igual ao fim desse diff, fora a pasta `achados/`. A 1ª rodada não exigiu correção.

**Campos pessoais tocados:** nenhum novo. `thread_agente.titulo` e `thread_agente.apagada_em` são os mesmos da 1ª rodada, sem migration.

**Fora da tabela de dados do docs/lgpd.md:** nenhum. A linha 70 cobre o título, a data de exclusão, a finalidade e a retenção.

**Autorização por objeto:** ok.
- **Gravação:** `renomear` diz agora se gravou, com o mesmo filtro de escola, dono, agente e não apagada. O service responde `NAO_ENCONTRADO` quando nada foi gravado.
- **Apagar no meio do PATCH:** a conversa apagada entre a gravação e a leitura também responde `NAO_ENCONTRADO`, sem devolver o título. Há teste novo para isso.
- **Troca de id na URL:** o teste de isolamento inclui agora o aluno, além da colega, da coordenação e da escola B. No contexto cruzado (escola B com o usuário da dona), exige `false` do repository.
- **Id fora do formato:** responde o mesmo `NAO_ENCONTRADO` no PATCH e no DELETE, com teste.
- **Cache:** a resposta do PATCH, que leva o título, sai com `no-store`, agora com teste.

**Logs:** limpos. O diff não acrescenta nenhuma linha de log.

**Auditoria:** ausente no apagar, de propósito. O desvio está declarado em `docs/lgpd.md:70` e na `techspec.md` §11 (D64; regra 70, item 8), e nada mudou nisso.

**Envio externo:** nada novo.

**Seed/fixture:** sintético. Os testes novos usam só textos como "novo" e "no meio".

**Pergunta de fechamento:** responde, como na 1ª rodada. O diff não toca o arquivo do titular nem o registro de envio.

**Testes:** não rodei nenhum nesta rodada. Havia outras execuções do Vitest em andamento, e a disputa pela pilha já deu vermelho falso. O veredito vem da leitura do código e dos testes; a execução fica para o portão.

**Recomendações da 1ª rodada:**
- **Expurgo da apagada:** atendida. `tasks.md` diz agora que o DELETE da 3.0 não vai à `main` antes da 13.0.
- **Origem do título:** encaminhada à 13.0 pelo `TODO.md` e pela tabela da `3_task.md`.

**Bloqueantes:** nenhum

**Recomendações:**
1. **Origem do título na tarefa 13.0:** `tasks/prd-chat-e-ferramentas-professor/13_task.md:18` só pede registrar a releitura dos anos encerrados. Falta dizer que o professor também pode escrever o título ao renomear. Quem abrir a 13.0 sem ler o `TODO.md` não verá o pedido; basta acrescentá-lo nessa linha.

## revisor-geral · 2ª rodada · APROVADO · 2026-12-22 23:21:24 · `tasks/prd-chat-e-ferramentas-professor/3_task.md`

```
VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok
Portão local: carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo)
Bloqueantes: nenhum
```

A minha 1ª rodada não exigiu correção, e as quatro recomendações dela foram atendidas. A única divergência continua sendo o `for no key update` no lugar do `for share`. Ela está no `3_task.md`, na `techspec.md` §5 (itens 3 e 4) e no `cenarios.md` §2. Conferi tudo por leitura e não rodei testes.

**Recomendações**

1. **`tasks/prd-chat-e-ferramentas-professor/13_task.md`: falta levar a ele dois itens que a 3.0 deixou para a 13.0.** Quem implementar a 13.0 parte desse documento.
   - **Origem do título em `docs/lgpd.md`:** o título também pode ser escrito pelo professor ao renomear. Isso está só no `TODO.md` e no `3_task.md`. O "Contexto necessário" da 13.0 já cita essa linha do `lgpd.md`, mas só pela releitura de anos encerrados.
   - **Ordem de entrega:** o DELETE não vai à `main` antes da 13.0. Isso está só no `tasks.md:46`.

2. **`TODO.md:6204` (`perguntaDaChave`): sobrou um trecho do dono antigo.** "Se ela atrasar, adiantar a troca antes de entrar escola nova" falava da 12.0. Com o novo dono, "ela" não aponta para nada e a condição já está dita na linha de cima. Apagar o trecho.

3. **`3_task.md`, "Recomendações sem aplicar": a tabela está incompleta.** Faltam três itens que foram só para o `TODO.md`: o plano de `mensagemDoAssistente`, o novo dono de `perguntaDaChave` e os revisores em paralelo na mesma pilha de teste.

## conformidade-reviewer · 2ª rodada · APROVADO · 2026-12-22 23:22:13 · `tasks/prd-chat-e-ferramentas-professor/3_task.md`

VEREDITO: APROVADO

**Caminhos de escrita em Nota:** nenhum. O diff só muda `thread_agente.titulo` e `apagada_em`, e a resposta do Assistente continua em `mensagem_agente`. Todos com autor humano? Não se aplica, porque nenhum caminho de nota foi criado ou alterado.

**Decisão autônoma sobre aluno:** ausente.

**Aprovação registrada:** ok, sem mudança. A conversa é do professor e não chega ao aluno. O artefato criado antes de apagar continua em Criados. A exceção do tutor (D47) não foi estendida a outro agente.

**Supervisão do tutor:** ok, não foi tocada.

**Autonomia declarada e visível:** sim, sem mudança.

**O que conferi no diff desde a 1ª rodada:**
- **Correções exigidas:** não havia nenhuma minha. O código de `apps/` e `packages/` é igual ao do diff que recebi.
- **Conversa do professor fora do alcance da coordenação (regra 70, item 8):** ok.
  - `gerir_conversa` é `proprio` só para o professor, e `nunca` para coordenação, rede e aluno.
  - `renomear` agora diz se gravou, e o service responde `NAO_ENCONTRADO` quando não gravou. O filtro de escola, dono, agente e não apagada é o mesmo.
  - O teste de isolamento passou a incluir o aluno e a exigir `false` no contexto cruzado, com a escola B e o usuário da dona.
- **Sem indicador por professor (item 9, D64):** ok. Apagar segue sem auditoria, e o motivo está no código e em `docs/mvp-contratos.md`.
- **Discursiva e redação (item 2a, D55):** ok. O diff não toca em prompt, saída da IA nem na recusa.
- **Sair não é mais difícil que entrar (item 4b, D59):** ok na API. Apagar é um pedido só.

**Recomendações da 1ª rodada:** as três tiveram destino.
- **Ordem de entrega:** `tasks.md`, na 13.0, diz que o DELETE não vai à `main` antes do expurgo.
- **Texto da confirmação de apagar:** já está em `cenarios.md`, linha 129, para a 10.0.
- **Vermelho falso com revisores em paralelo:** registrado no `TODO.md`, com dono.

**Teste que rodei:** `assistente.int.test.ts` inteiro, 122 de 122. Esperei terminarem as duas execuções de outros revisores que estavam no ar, e não havia outra ao começar nem ao terminar a minha. As falhas de corrida da 1ª rodada não se repetiram. Saída em `/tmp/claude-1000/s/297772576509/scratchpad/conformidade-reviewer-r2/int.txt`.

**Bloqueantes:** nenhum.

**Recomendações:** nenhuma nova.

## infra-guardian · 2ª rodada · APROVADO · 2026-12-22 23:22:35 · `tasks/prd-chat-e-ferramentas-professor/3_task.md`

```
VEREDITO: APROVADO
Caminho quente tocado: IA (o `preparar` e o `concluir` do Assistente); o diff desta rodada só muda o PATCH, os testes e a documentação
Rate limit: ok (sem mudança; nada só por IP)
Fila e prioridade: ok (sem mudança)
Concorrência: protegida
Índice e paginação: ok (o `returning` do PATCH não muda o filtro nem o acesso por `(escola_id, id)`)
Degradação de IA: não se aplica (a chamada de modelo não mudou)
Migration: não se aplica
Métrica e alerta: ok (sem mudança)
Bloqueantes: nenhum
Recomendações: uma, abaixo
```

**Correções exigidas na 1ª rodada:** nenhuma. As três recomendações foram para o `TODO.md`, com dono: `mensagemDoAssistente`, novo dono do `perguntaDaChave`, e revisores em paralelo na mesma pilha.

**Conferido no diff**
- **PATCH** (`apps/api/src/assistente/assistente.service.ts:131`): continua com uma gravação e uma leitura. A gravação filtra dono e `apagada_em` no próprio `update`, sem "busca, verifica, grava". Se a conversa for apagada entre as duas, a resposta é `NAO_ENCONTRADO`, com teste.
- **Código auditado:** `apps/`, `packages/` e `docs/` estão iguais ao commit final do diff.

**Conferido por execução** (só os casos de PATCH, DELETE, corridas e conversa apagada ou expurgada de `assistente.int.test.ts`)
- **Com a pilha livre:** 36 de 36, sem outro vitest no ar durante a rodada.
- **Antes disso, com outro revisor rodando o mesmo arquivo:** 3 falhas em 36, entre elas "apagar × concluir" e uma conversa apagada antes do `preparar`. A causa provável é um worker da outra execução ter pegado os jobs. Não a isolei, mas as falhas não se repetiram com a pilha livre.

**Recomendação**
1. **`TODO.md:6204`:** a linha do `perguntaDaChave` ganhou novo dono, mas ainda termina com "se ela atrasar, adiantar a troca antes de entrar escola nova", que se referia à 12.0. Tire o trecho, porque o prazo já está na frase anterior.

## test-engineer · 2ª rodada · APROVADO · 2026-12-22 23:24:29 · `tasks/prd-chat-e-ferramentas-professor/3_task.md`

```
VEREDITO: APROVADO
```

**Correção exigida na 1ª rodada: feita.**
- **Teste:** `a resposta do PATCH, que leva o título, sai com no-store` (`apps/api/src/assistente/assistente.int.test.ts:1115`) faz um PATCH válido com `fetch` cru e confere `[200, 'no-store']` na mesma asserção.
- **Mutação:** o bloco que tira o `@Header` está em "Mutações". Ele é ancorado no `@RequirePermissao('assistente', 'gerir_conversa')` seguido do `@Header`, par que só existe no PATCH. A linha `falha:` aponta para essa asserção, então o vermelho vem pelo motivo certo.

**Cenários exigidos:** os 26 da tabela do documento, mais o que mudou desde a 1ª rodada:
- `no-store` no PATCH
- `renomear` que diz se gravou
- conversa apagada entre a gravação e a leitura do PATCH
- aluno sem permissão
- id fora do formato
- cláusula de escola isolada
- campo a mais no corpo do PATCH

**Cobertos:** todos.
- **`return renomeadas.length > 0` e a cláusula de escola do `#daDona()`:** provados chamando o repository direto. O contexto é o da escola B com o usuário da dona, onde só a escola separa. A asserção `.toBe(false)` cai sem cada uma das duas.
- **Apagada no meio do PATCH:** o espião chama o método original e só força a ordem, sem esconder a regra. O caso confere que o título foi gravado, o que prova que quem respondeu foi a leitura.
- **`apagar × concluir`:** a contagem de mensagens passou para antes da leitura da execução. A mutação da trava agora cai no que ficou gravado, e não num 404 lateral.
- **`!(await conversas.renomear(...))` sem bloco:** é a única linha que o `--faltando` lista. Aceito o motivo escrito: a leitura seguinte usa o mesmo filtro, então tirar o `if` não muda a resposta.
- **Concorrência:** quatro corridas têm a ordem forçada por gatilho, e os dois DELETE vão em paralelo de verdade.
- **Outros pontos:** não há `.skip` nem teste comentado no diff, e a IA dos testes é o adaptador falso.

**Execuções**
- **`assistente.int.test.ts`, 1ª vez:** 5 falhas em 122, nenhuma nos casos de renomear e apagar. Quatro acusaram modelo falso chamado de menos e uma, a consulta de material que não aconteceu. Outros revisores usavam a mesma pilha, o que combina com outro processo consumindo a fila.
- **`assistente.int.test.ts`, 2ª vez:** conferi que não havia outro vitest rodando e repeti sem mudar nada. Passaram 122 de 122.
- **`contracts.test.ts`:** 29 de 29.
- **Árvore:** `apps` e `packages` estão iguais ao ponto auditado (`76572ebe`).

**Bloqueantes:** nenhum.

**Recomendações:**
- **`IdPipe` no PATCH e no DELETE** (`apps/api/src/assistente/assistente.controller.ts:43` e `:50`): já há teste para o id fora do formato, mas não há bloco. A autoconferência só dispensa os decoradores de rota e de permissão. Acrescentar um bloco por rota, ou citar o `IdPipe` nessa dispensa.
- **Pilha de teste compartilhada:** o vermelho falso se repetiu nesta rodada. O item já está no `TODO.md`, com o Arquiteto como dono. Vale adiantá-lo, porque cada revisor gasta uma execução a mais para separar a colisão de um defeito.
