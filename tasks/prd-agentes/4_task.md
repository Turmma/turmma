# Tarefa 4.0 — A Operação suspende e retoma uma função em todas as escolas, tudo ou nada

**Funcionalidade:** agentes · **Depende de:** 3.0
**Subagentes obrigatórios:** `tenancy-guardian`, `conformidade-reviewer`, `infra-guardian`
**Porte:** grande

## Objetivo

As rotas `/v1/operacao/funcoes` leem, suspendem e retomam a suspensão da Turmma em todas as escolas, inclusive a criada depois; a
suspensão e a retomada auditam a linha global e uma por escola existente na mesma transação, tudo ou nada, e duas ao mesmo tempo
dão uma só. O runbook diz o que fazer com elas antes de voltar o código.

## Contexto necessário

- `techspec.md` §4 (as linhas em todas), §5 "Suspensão" itens 1 e 2 (em todas), §7c ("Corridas" e "Migration e volta"), §13 (mil
  escolas)
- `prd.md` RF8, RF9, RF10, RF13, §7 (o Tutor suspenso em todas às 10h)
- `cenarios.md` §2 (RF8 linha 2, RF9, RF10 em todas, RF13 em todas e a transação), §4 (suspender × suspender em todas; em todas e
  na escola)
- `.claude/rules/10` (item 9), `70` (item 6), `80` (itens 7 e 9)
- Código: o que a 3.0 criou em `apps/api/src/operacao/funcoes/`; o `insert … select` de `apps/api/src/operacao/painel/painel.repository.ts`;
  as seções "Voltar o código depois da …" do `docs/runbook.md` e o caso que roda o bloco delas, `apps/api/test/volta-da-f6f.int.test.ts`
  (`blocoDoRunbook`)
- Revisão da spec, rodada 4: o par suspensa/retomada da escola criada no meio de uma suspensão em todas vai ao `TODO.md` (F12)

## Subtarefas

- [x] 4.1 — O `GET` e os dois `POST` em todas, com o mesmo `NAO_ENCONTRADO` e os guards da 3.0
- [x] 4.2 — Suspender e retomar em todas numa transação: a linha global e a auditoria global e por escola (`insert … select`)
- [x] 4.3 — `docs/runbook.md`, "Voltar o código depois da 4.0 (rollback)": retomar as da Turmma, ou suspendê-las pela coordenação,
  antes de voltar; com o caso que roda o bloco
- [x] 4.4 — `TODO.md`: o par da escola criada no meio, no dossiê da F12
- [x] 4.5 — Testes

## Arquivos previstos

| Arquivo | Novo ou alterado |
|---|---|
| `apps/api/src/operacao/funcoes/funcoes.controller.ts` | alterado |
| `apps/api/src/operacao/funcoes/funcoes.service.ts` | alterado |
| `apps/api/src/operacao/funcoes/suspensao-pela-turmma.repository.ts` | alterado |
| `apps/api/test/operacao-funcoes-em-todas.int.test.ts` | novo |
| `apps/api/test/volta-da-f11.int.test.ts` | novo |
| `apps/api/test/contracts.test.ts` | alterado |
| `docs/runbook.md` | alterado |
| `TODO.md` | alterado |

## Testes que provam a regra

| Cenário | Tipo | O que prova | O que distingue | Caso |
|---|---|---|---|---|
| a Operação suspende em todas | integração | A e B recusam | nenhuma tem linha própria | `suspende a ferramenta em todas` |
| `GET /v1/operacao/funcoes` | integração | 7 funções; `emTodas` só na suspensa | outra função suspensa só numa escola | `as sete funções na ordem do catálogo` |
| escola criada pelo painel depois da global | integração | o pedido dela recusa (RF9) | nasce depois; ano e professor da fixture | `a escola criada pelo painel depois da global a herda` |
| retomada a global, a escola nova | integração | conclui | | `a escola criada pelo painel depois da global a herda` (o fim do mesmo caso) |
| Turmma em todas, coordenação em A; Turmma retoma | integração | A segue suspensa, B volta | duas escolas | `a Turmma em todas e a coordenação em A` |
| suspender em todas | integração | a global e uma auditoria por escola | três escolas | `suspender em todas: a global, sem escola, e uma linha em cada uma das três escolas` |
| retomar em todas | integração | a global e uma retomada por escola | três escolas | `retomar em todas: a global e a retomada em cada uma das três escolas` |
| a escola lê, como a coordenação, a linha que o `insert … select` gravou | integração | `listDaEscola` de B devolve a suspensa e a retomada com o autor "Turmma", sem usuário | o apelido do operador não está em registro nenhum, e está nas duas linhas do banco | `a coordenação lê a linha que o insert … select gravou na escola` |
| escola criada entre suspender e retomar | integração | tem a retomada, não a suspensa | o que o `TODO.md` registra | `a escola criada entre suspender e retomar tem a retomada e não a suspensa` |
| retomar em todas, auditoria de B lança | integração | `retomada_em` nulo; nenhuma auditoria | a linha global e a suspensão desfeitas (o `insert … select` é uma instrução só, sem ordem entre as escolas), com o gatilho só em B | `retomar em todas com a auditoria de B lançando` |
| suspender em todas, auditoria de B lança | integração | nenhuma vigente; nenhuma auditoria | | `suspender em todas com a auditoria de B lançando` |
| suspender × suspender em todas, a primeira segura | integração | uma global; uma auditoria por escola | espera trava ou resposta; afirma a contagem | `suspender × suspender em todas` |
| em todas e na escola, em sequência | integração | coexistem; retomar uma não retoma a outra | as duas retomadas | `em todas e na escola, em sequência` e `com duas funções suspensas em todas` |
| chave fora do catálogo, em todas | integração | `NAO_ENCONTRADO` | corpo da chave válida | `chave fora do catálogo, em todas` |
| retomar em todas o não suspenso | integração | `NAO_ENCONTRADO` | só a da escola vigente | `retomar em todas o que não está suspenso` |
| desafio sem segundo fator; sessão da coordenação | integração | rota inexistente | | `operacao-isolamento.int.test.ts › sessão de coordenador, professor e aluno, desafio, cookie de escola e nenhuma credencial` |
| acima do `rl:op`, em todas | integração | 429, nada suspenso | | `acima do rl:op do operador` |
| operador desativado durante a escrita | integração | 401, nada em escola nenhuma | três escolas | `E11: o operador desativado no meio da escrita` (`suspender` e `retomar`) |
| contrato das rotas em todas | `contracts.test.ts` | estrito, sem `suspensa_por` | campo a mais recusado | `contracts.test.ts › agentes 4.0: as rotas em todas as escolas respondem a função` |
| log de suspender e retomar em todas | integração | só ids, função, motivo | busca o apelido e o nome da escola | `suspender e retomar em todas logam só o evento e os ids do contexto` |
| volta depois da 4.0: bloco do runbook | integração | lista a da escola e a global | retomada e coordenação fora; depois, vazio | `volta-da-f11.int.test.ts › lista a da escola e a global` |

## Como testar

- Transação tudo ou nada: `WriteBlockTrigger` (`apps/api/test/write-block-trigger.ts`) com um gatilho que lança só na auditoria da
  escola B; conte as linhas pelo `select` do banco.
- Corrida em todas: `esperarNaTrava`, como na 3.0; a asserção é a contagem, não o prazo.
- RF9: a escola nasce por `POST /v1/operacao/escolas` (`painel-escrita.int.test.ts › rede.criada sem escola e escola.criada na escola…`)
  e ganha ano e professor pela fixture.
- Runbook: `apps/api/test/volta-da-f6f.int.test.ts` (`blocoDoRunbook`).
- Comando: `npx vitest run --project integracao apps/api/test/operacao-funcoes-em-todas.int.test.ts`.
- Armadilhas: "em todas" audita uma linha por escola **existente**, e o banco de teste tem milhares de outras: conte só as do caso. A
  linha global alcança as suítes que rodam junto: retome-a no `afterEach`, com uma função que nenhum outro arquivo usa ao mesmo tempo.

## Autoconferência

As 13 perguntas do `task-template.md`, respondidas no plano:

1. **Mutação de cada cláusula:** a seção "Mutações" tem um bloco por cláusula do diff (o `--faltando` está em zero): a escrita em todas pelo `tx` e a auditoria que sai do `tx` (`this.banco`, nos dois sentidos), o `returning` que decide quem audita e quem loga (`if (suspensaoId !== undefined)`, `nasceu`, o `if` do log, o `retomada === undefined`), a conferência do autor nos dois `POST` (`autor(tx)`), o `onConflictDoNothing` e o `where` dele, cada termo dos dois `where` do repository (a escola nula, a função, a vigente; e a escola nula e a vigente da leitura), o ternário do `emTodas` (`find`), as três rotas (`@OperacaoRoute`, `@HttpCode`, `@Header`) e os pipes do `suspender` e do `retomar`; na porta única da auditoria, o `if` de escola no contexto, a lista fechada de ações em todas, as duas gravações e a requisição da global, o `autorUsuarioId ?? null` e o `finalidade` movidos para `#conferida`, e cada coluna do `insert … select` (o `acao`, o `autor_operador`, o `entidade_id`, o `depois` e a requisição, mais o `from escola`). O `pipeDaChave` do `retomar` não tem bloco, como na 3.0: a coluna `funcao` é `text`, e `funcao = 'corretor'` não acha linha, então o serviço responde o mesmo `NAO_ENCONTRADO` com ou sem o pipe.
2. **Texto na tela:** a tarefa não tem tela; a aba Funções é da 12.0.
3. **O que distingue está no teste:** cada caso de escopo tem **a escola** (a linha da escola A ao lado da global: `em todas e na escola, em sequência`; `retomar a de A` não fecha a global) e **a outra função** (`com duas funções suspensas em todas`); a leitura tem a função suspensa só numa escola (`tutor_com_o_aluno` em A, e `adaptacao` em todas); a auditoria tem três escolas e conta o banco inteiro contra `count(*) from escola`. A coordenação tem o caso das quatro combinações (RF10) na 3.0, e aqui a retomada em todas com a coordenação e a escola vigentes.
4. **Checagem anterior que responde antes:** o pedido de A recusado por `FUNCAO_SUSPENSA` não passa por `ENTRADA_INVALIDA` nem por limite (a fila liga, o limite do pedido é zerado no `beforeEach`); os casos de E11 esperam na trava do autor (`ESPERA_DO_AUTOR`), não por tempo; a corrida segura a primeira no gatilho (`WriteBlockTrigger`) e espera a segunda na trava do índice (`esperarNaTrava`), com um padrão que não contém o texto que a mutação tira (`on conflict`).
5. **A asserção olha o resultado:** a resposta da API, a linha do banco, a auditoria (`autor_operador`, `autor_usuario_id`, `antes`, `depois`, `escola_id`) por suspensão e o total contra as escolas existentes; o log, pela linha emitida (o evento e os ids, sem `escolaId`), com o apelido buscado no texto inteiro do log.
6. **A guarda nova tem fixture de quem a contorna:** a cerca de `architecture.test.ts` ganhou os três métodos novos do escritor (a lista é exata); a porta única da auditoria segue só com o módulo de inserção (`porta-unica.test.ts`, o `insert … select` mora lá). A recusa do contexto com escola, do usuário no contexto e da ação que não é de todas (`acao_desconhecida`) tem caso no `auditoria.int.test.ts` do `core`.
7. **Comentário que afirma o que o código não faz:** conferidos os docblocks de `funcoes.service.ts`, do repository, do `AuditoriaRecorder` e de `insertAuditoriaEmCadaEscola`; o do repository diz que a linha global não depende de a escola existir, e a Tech Spec §5 passou a dizer onde mora o `insert … select`. O runbook diz o que o bloco lista (a função e a escola que a volta reabriria, com a coordenação já suspensa de fora) e que não há SQL que suspenda pela coordenação.
8. **Divergência que muda regra:** nenhuma muda regra; as linhas da tabela têm a coluna "Onde está na spec" com a palavra do código (`saveEmTodasAsEscolas`, `insertAuditoriaEmCadaEscola`, `volta-da-f11: lista`), escrita na `techspec.md` §4 e no `cenarios.md` §2 antes da primeira rodada. O `prd.md` (RF8, RF9, RF10, RF13) não diz o contrário.
9. **Peça que já existe:** `autorDaSessao`, `noContextoDaEscola` (não usado: em todas não há escola), `AuditoriaRecorder`, `OperacaoRoute`, `suspenderPelaTurmmaRequestSchema`, os contratos de `packages/shared/src/operacao/funcoes.ts` (já da 3.0) e os fixtures `operador-session.fixture.ts`, `painel.fixture.ts`, `write-block-trigger.ts`, `fila-de-ia.fixture.ts` e `escola-assistente.fixture.ts`. Peças novas: `saveEmTodasAsEscolas` e `insertAuditoriaEmCadaEscola`, na porta única (o `insert … select` que o "Contexto necessário" cita no `painel.repository.ts` **não existe lá**: ver a divergência).
10. **Operação concorrente:** suspender × suspender em todas, com `WriteBlockTrigger` e `esperarNaTrava`; a asserção é a contagem (uma linha global, uma auditoria por escola, a global e o apelido da primeira). Retomar × retomar e aprovar × suspender não são desta tarefa (a 3.0 prova a retomada na escola, e a aprovação é da 6.0).
11. **Isolamento quebra sem a cláusula de escopo:** a leitura e a retomada em todas só alcançam a linha de escola nula: o caso `em todas e na escola, em sequência` tem a linha de A e a global da mesma função, e o bloco que tira `isNull(escolaId)` do `retomarEmTodas` deixa A sem a suspensão (vermelho); o que tira o mesmo termo da leitura deixa `tutor_com_o_aluno` com a suspensão de A como se fosse em todas (vermelho). Cada linha da tabela de testes tem o caso na coluna "Caso".
12. **O que os guardiões pedem:** `tenancy-guardian` (a exceção da regra 10, item 1, só no escritor cercado; `@Unscoped` com "painel do operador"; a retomada pela escola não fecha a global, que é o caso `em todas e na escola`), `conformidade-reviewer` (a Turmma e a coordenação independentes; a auditoria completa, uma por escola, que o dossiê exporta), `infra-guardian` (uma transação, um índice parcial decidindo a corrida, o `insert … select` de uma instrução, o runbook da volta; acima de mil escolas vira lote: `techspec.md` §13). O `achados/indice.md` não traz exigência aberta para a 4.0 além da recomendação do `tenancy-guardian` da 3.0, que o caso acima atende.
13. **Medida que sustenta um número:** a tarefa não tem número da spec que dependa de medida; a conta "acima de mil escolas" é a premissa da §13, e o `insert … select` de uma instrução sobre `escola` é o desenho que a mantém.

## Fora do escopo desta tarefa

A tela (12.0). O procedimento de incidente no runbook (14.0).

## Divergências resolvidas nesta tarefa

| Divergência | Motivo | Onde está na spec (`techspec.md` §, id do `cenarios.md`, documento da seção 11) |
|---|---|---|
| A auditoria em todas mora na porta única da auditoria: `AuditoriaRecorder.saveEmTodasAsEscolas` (a global, sem escola, mais a recusa de contexto com escola e da ação que não é a suspensão nem a retomada pela Turmma: `ACOES_EM_TODAS_AS_ESCOLAS`) e `insertAuditoriaEmCadaEscola` (o `insert into auditoria … select … from escola`, uma instrução, uma linha por escola existente); `AuditoriaRecorder.save` passa a repartir a conferência com `#conferida` | o "Contexto necessário" cita o `insert … select` de `painel.repository.ts`, que não escreve (só lê, três métodos); a regra 20, item 10, e `porta-unica.test.ts` só deixam o módulo `auditoria-insert.repository.ts` escrever em `auditoria`, e o `AuditoriaRecorder` é o único que o importa | `techspec.md` §4, o parágrafo "Agentes, 4.0 (resolvido na implementação)", e §5, Suspensão, itens 1 e 2; `cenarios.md` §2 (o parágrafo depois da tabela, RF13) |
| Em todas, as rotas respondem `{ funcoes: [...] }` no `GET` e `200` com a função nos dois `POST`; suspender o que já está suspenso em todas devolve a função como está, sem segunda linha, auditoria nem log; retomar sem linha **em todas** é `NAO_ENCONTRADO`, também com a da escola e a da coordenação vigentes | a spec dizia "7 funções" e "a função, como no `GET`", sem forma de lista nem status; é a mesma decisão da 3.0 para a escola, e a corrida de suspender × suspender pede que a segunda devolva o estado | `techspec.md` §4, o parágrafo "Agentes, 4.0"; `cenarios.md` §2 (o parágrafo depois da tabela) |
| O runbook "Voltar o código depois da agentes 4.0 (rollback)" tem **um** bloco de SQL, a lista (`volta-da-f11: lista`), e duas saídas em texto: retomar pelas rotas, ou a coordenação suspender na Governança; não há bloco que suspenda pela coordenação | `suspensao_de_funcao.suspensa_por` é uma pessoa da escola, conferida por gatilho, e a Turmma não é pessoa de escola: um `insert` à mão fabricaria um autor (regra 20, item 10); a spec dizia "retomar as da Turmma, ou suspendê-las pela coordenação" | `techspec.md` §7c ("Migration e volta") e o parágrafo "Agentes, 4.0"; `cenarios.md` §2 (o parágrafo depois da tabela); `docs/runbook.md` |
| O log de suspender e de retomar em todas é `operacao.funcao.suspensa` e `operacao.funcao.retomada`, com os ids do contexto e **sem `escolaId`**; a função e o motivo estão na auditoria | em todas não há escola no contexto, e o logger do Nest só emite o nome do evento, como na 3.0 | `techspec.md` §7 (linha "Log") e o parágrafo "Agentes, 4.0"; `cenarios.md` §2 (o parágrafo depois da tabela) |
| Arquivos além dos previstos: `packages/core/src/auditoria/auditoria-insert.repository.ts`, `packages/core/src/auditoria/auditoria-recorder.ts`, `packages/core/src/auditoria/auditoria.int.test.ts` (a porta única), `apps/api/test/registered-routes.ts`, `apps/api/test/architecture.test.ts` e `tools/guardas/escopo-dos-repositories.ts` e `tools/guardas/repositories-com-escopo.test.ts` (a lista fechada de repositories sem escopo no argumento ganha `insertAuditoriaEmCadaEscola`, que grava uma linha por escola existente e lê o contexto só para a requisição), `apps/api/test/escola-turma.fixture.ts` e `apps/api/test/escola-assistente.fixture.ts` (o terceiro argumento opcional `escolaExistente`, para a escola que o painel criou ganhar coordenação, ano, turma e professora pela fixture, e o RF9 pedir pela escola do painel), `apps/api/test/operacao-isolamento.int.test.ts` (as três rotas na lista de `ROTAS_DO_PAINEL`, 14 → 17, e a cerca do escritor com os três métodos), `tasks/prd-agentes/techspec.md` e `cenarios.md` | a porta única é o único lugar que escreve em `auditoria`; as listas de rotas e a cerca são testes de lista fechada que quebram sem a mudança | `techspec.md` §2 (`auditoria/` no `packages/core`) e o parágrafo "Agentes, 4.0"; `cenarios.md` §3 (a cerca) |


## Mutações

--faltando: 0 linhas (40 blocos, 1 motivo)

A suspensão e a retomada em todas, com cada cláusula que decide o resultado: o escopo de cada `where` (a escola nula, a função, a vigente), o `returning` que decide quem audita, a conferência do autor, a auditoria em todas as escolas numa transação só (o `tx` que vira `this.banco`) e a linha por escola do `insert … select`.

Os três `@OperacaoRoute()` das rotas novas não têm bloco: tirar o decorador de uma rota derruba a subida da API (`PermissaoBootCheck` lança `RoutesWithoutPermissaoError`, "rota sem @Permite, @RotaAnonima nem marcador da operação"), e o teste fica vermelho por erro de carga, que o portão recusa como mutação. Quem guarda a rota é essa checagem de boot, e a lista das dezessete rotas do painel e a sessão de coordenador, professor e aluno batendo nelas estão em `registered-routes.ts` e em `operacao-isolamento.int.test.ts › sessão de coordenador, professor e aluno, desafio, cookie de escola e nenhuma credencial`.

```mutacao
arquivo: apps/api/src/operacao/funcoes/funcoes.service.ts
teste: apps/api/test/operacao-funcoes-em-todas.int.test.ts › as sete funções na ordem do catálogo: o emTodas só na função suspensa em todas
-  return { chave, nome: FUNCOES[chave].nome, emTodas: daTurmma(vigentesEmTodas.find((suspensao) => suspensao.funcao === chave)) }
+  return { chave, nome: FUNCOES[chave].nome, emTodas: daTurmma(vigentesEmTodas.find(() => true)) }
```

```mutacao
arquivo: apps/api/src/operacao/funcoes/funcoes.service.ts
teste: apps/api/test/operacao-funcoes-em-todas.int.test.ts › a escola criada entre suspender e retomar
-      if (suspensaoId !== undefined) await registro.saveEmTodasAsEscolas(tx, 'funcao.suspensa_pela_turmma', { entidadeId: suspensaoId, depois: { funcao: chave, motivo, emTodas: true }, autorOperador })
+      await registro.saveEmTodasAsEscolas(tx, 'funcao.suspensa_pela_turmma', { entidadeId: suspensaoId as string, depois: { funcao: chave, motivo, emTodas: true }, autorOperador })
```

```mutacao
arquivo: apps/api/src/operacao/funcoes/funcoes.service.ts
teste: apps/api/test/operacao-funcoes-em-todas.int.test.ts › suspender em todas: a global, sem escola, e uma linha em cada uma das três escolas
-      if (suspensaoId !== undefined) await registro.saveEmTodasAsEscolas(tx, 'funcao.suspensa_pela_turmma', { entidadeId: suspensaoId, depois: { funcao: chave, motivo, emTodas: true }, autorOperador })
+      if (suspensaoId !== undefined) await registro.save(tx, 'funcao.suspensa_pela_turmma', { entidadeId: suspensaoId, depois: { funcao: chave, motivo, emTodas: true }, autorOperador })
```

```mutacao
arquivo: apps/api/src/operacao/funcoes/funcoes.service.ts
teste: apps/api/test/operacao-funcoes-em-todas.int.test.ts › suspender em todas com a auditoria de B lançando
falha: funcao.suspensa_pela_turmma' and escola_id is null")).toHaveLength(globaisAntes.length)
-      if (suspensaoId !== undefined) await registro.saveEmTodasAsEscolas(tx, 'funcao.suspensa_pela_turmma', { entidadeId: suspensaoId, depois: { funcao: chave, motivo, emTodas: true }, autorOperador })
+      if (suspensaoId !== undefined) await registro.saveEmTodasAsEscolas(this.banco, 'funcao.suspensa_pela_turmma', { entidadeId: suspensaoId, depois: { funcao: chave, motivo, emTodas: true }, autorOperador })
```

```mutacao
arquivo: apps/api/src/operacao/funcoes/funcoes.service.ts
teste: apps/api/test/operacao-funcoes-em-todas.int.test.ts › suspender e retomar em todas logam só o evento
-      return { nasceu: suspensaoId !== undefined, funcao: await this.#funcaoEmTodas(tx, chave) }
+      return { nasceu: true, funcao: await this.#funcaoEmTodas(tx, chave) }
```

```mutacao
arquivo: apps/api/src/operacao/funcoes/funcoes.service.ts
teste: apps/api/test/operacao-funcoes-em-todas.int.test.ts › suspender e retomar em todas logam só o evento
-    if (resultado.nasceu) this.#logger.log('operacao.funcao.suspensa')
+    this.#logger.log('operacao.funcao.suspensa')
```

```mutacao
arquivo: apps/api/src/operacao/funcoes/funcoes.service.ts
teste: apps/api/test/operacao-funcoes-em-todas.int.test.ts › retomar em todas o que não está suspenso
-      if (retomada === undefined) throw new DomainException(ErrorCode.NAO_ENCONTRADO)
-      await registro.saveEmTodasAsEscolas(tx, 'funcao.retomada_pela_turmma', {
+      await registro.saveEmTodasAsEscolas(tx, 'funcao.retomada_pela_turmma', {
```

```mutacao
arquivo: apps/api/src/operacao/funcoes/funcoes.service.ts
teste: apps/api/test/operacao-funcoes-em-todas.int.test.ts › retomar em todas: a global e a retomada em cada uma das três escolas
-      await registro.saveEmTodasAsEscolas(tx, 'funcao.retomada_pela_turmma', {
+      await registro.save(tx, 'funcao.retomada_pela_turmma', {
```

```mutacao
arquivo: apps/api/src/operacao/funcoes/funcoes.service.ts
teste: apps/api/test/operacao-funcoes-em-todas.int.test.ts › retomar em todas com a auditoria de B lançando
falha: funcao.retomada_pela_turmma'
-      await registro.saveEmTodasAsEscolas(tx, 'funcao.retomada_pela_turmma', {
+      await registro.saveEmTodasAsEscolas(this.banco, 'funcao.retomada_pela_turmma', {
```

```mutacao
arquivo: apps/api/src/operacao/funcoes/funcoes.service.ts
teste: apps/api/test/operacao-funcoes-em-todas.int.test.ts › suspender: com o desativar segurando a linha do operador
     const resultado = await this.banco.transaction(async (tx) => {
-      const autorOperador = await autor(tx)
+      const autorOperador = 'operador-qualquer'
```

```mutacao
arquivo: apps/api/src/operacao/funcoes/funcoes.service.ts
teste: apps/api/test/operacao-funcoes-em-todas.int.test.ts › retomar: o mesmo; a suspensão em todas segue vigente
     const funcao = await this.banco.transaction(async (tx) => {
-      const autorOperador = await autor(tx)
+      const autorOperador = 'operador-qualquer'
```

```mutacao
arquivo: apps/api/src/operacao/funcoes/suspensao-pela-turmma.repository.ts
teste: apps/api/test/operacao-funcoes-em-todas.int.test.ts › a escola criada entre suspender e retomar
       .values({ escolaId: null, funcao: dados.funcao, motivo: dados.motivo, suspensaPor: dados.suspensaPor })
-      .onConflictDoNothing({ target: [suspensaoPelaTurmma.funcao, suspensaoPelaTurmma.escolaId], where: sql`retomada_em is null` })
       .returning({ id: suspensaoPelaTurmma.id })
```

```mutacao
arquivo: apps/api/src/operacao/funcoes/suspensao-pela-turmma.repository.ts
teste: apps/api/test/operacao-funcoes-em-todas.int.test.ts › suspender × suspender em todas
       .values({ escolaId: null, funcao: dados.funcao, motivo: dados.motivo, suspensaPor: dados.suspensaPor })
-      .onConflictDoNothing({ target: [suspensaoPelaTurmma.funcao, suspensaoPelaTurmma.escolaId], where: sql`retomada_em is null` })
+      .onConflictDoNothing({ target: [suspensaoPelaTurmma.funcao, suspensaoPelaTurmma.escolaId], where: sql`true` })
       .returning({ id: suspensaoPelaTurmma.id })
```

```mutacao
arquivo: apps/api/src/operacao/funcoes/suspensao-pela-turmma.repository.ts
teste: apps/api/test/operacao-funcoes-em-todas.int.test.ts › em todas e na escola, em sequência
-      .where(and(isNull(suspensaoPelaTurmma.escolaId), eq(suspensaoPelaTurmma.funcao, dados.funcao), isNull(suspensaoPelaTurmma.retomadaEm)))
+      .where(and(eq(suspensaoPelaTurmma.funcao, dados.funcao), isNull(suspensaoPelaTurmma.retomadaEm)))
```

```mutacao
arquivo: apps/api/src/operacao/funcoes/suspensao-pela-turmma.repository.ts
teste: apps/api/test/operacao-funcoes-em-todas.int.test.ts › com duas funções suspensas em todas
-      .where(and(isNull(suspensaoPelaTurmma.escolaId), eq(suspensaoPelaTurmma.funcao, dados.funcao), isNull(suspensaoPelaTurmma.retomadaEm)))
+      .where(and(isNull(suspensaoPelaTurmma.escolaId), isNull(suspensaoPelaTurmma.retomadaEm)))
```

```mutacao
arquivo: apps/api/src/operacao/funcoes/suspensao-pela-turmma.repository.ts
teste: apps/api/test/operacao-funcoes-em-todas.int.test.ts › suspender e retomar em todas logam só o evento
-      .where(and(isNull(suspensaoPelaTurmma.escolaId), eq(suspensaoPelaTurmma.funcao, dados.funcao), isNull(suspensaoPelaTurmma.retomadaEm)))
+      .where(and(isNull(suspensaoPelaTurmma.escolaId), eq(suspensaoPelaTurmma.funcao, dados.funcao)))
```

```mutacao
arquivo: apps/api/src/operacao/funcoes/suspensao-pela-turmma.repository.ts
teste: apps/api/test/operacao-funcoes-em-todas.int.test.ts › as sete funções na ordem do catálogo: o emTodas só na função suspensa em todas
-      .where(and(isNull(suspensaoPelaTurmma.escolaId), isNull(suspensaoPelaTurmma.retomadaEm)))
+      .where(isNull(suspensaoPelaTurmma.retomadaEm))
```

```mutacao
arquivo: apps/api/src/operacao/funcoes/suspensao-pela-turmma.repository.ts
teste: apps/api/test/operacao-funcoes-em-todas.int.test.ts › a resposta do POST em todas é a função como o GET a lê
-      .where(and(isNull(suspensaoPelaTurmma.escolaId), isNull(suspensaoPelaTurmma.retomadaEm)))
+      .where(isNull(suspensaoPelaTurmma.escolaId))
```

```mutacao
arquivo: apps/api/src/operacao/funcoes/funcoes.controller.ts
teste: apps/api/test/operacao-funcoes-em-todas.int.test.ts › suspende a ferramenta em todas
   @Post('funcoes/:chave/suspender')
   @OperacaoRoute()
-  @HttpCode(HttpStatus.OK)
   @Header('Cache-Control', 'no-store')
```

```mutacao
arquivo: apps/api/src/operacao/funcoes/funcoes.controller.ts
teste: apps/api/test/operacao-funcoes-em-todas.int.test.ts › suspende a ferramenta em todas
   @Post('funcoes/:chave/retomar')
   @OperacaoRoute()
-  @HttpCode(HttpStatus.OK)
   @Header('Cache-Control', 'no-store')
```

```mutacao
arquivo: apps/api/src/operacao/funcoes/funcoes.controller.ts
teste: apps/api/test/operacao-funcoes-em-todas.int.test.ts › as sete funções na ordem do catálogo: o emTodas só na função suspensa em todas
   @OperacaoRoute()
-  @Header('Cache-Control', 'no-store')
   funcoesEmTodas(): Promise<FuncoesDaOperacaoResponse> {
```

```mutacao
arquivo: apps/api/src/operacao/funcoes/funcoes.controller.ts
teste: apps/api/test/operacao-funcoes-em-todas.int.test.ts › a resposta do POST em todas é a função como o GET a lê
   @HttpCode(HttpStatus.OK)
-  @Header('Cache-Control', 'no-store')
   suspenderEmTodas(
```

```mutacao
arquivo: apps/api/src/operacao/funcoes/funcoes.controller.ts
teste: apps/api/test/operacao-funcoes-em-todas.int.test.ts › a resposta do POST em todas é a função como o GET a lê
   @HttpCode(HttpStatus.OK)
-  @Header('Cache-Control', 'no-store')
   retomarEmTodas(
```

```mutacao
arquivo: apps/api/src/operacao/funcoes/funcoes.controller.ts
teste: apps/api/test/operacao-funcoes-em-todas.int.test.ts › chave fora do catálogo, em todas
   suspenderEmTodas(
-    @Param('chave', pipeDaChave) chave: ChaveDeFuncao,
+    @Param('chave') chave: ChaveDeFuncao,
```

```mutacao
arquivo: apps/api/src/operacao/funcoes/funcoes.controller.ts
teste: apps/api/test/operacao-funcoes-em-todas.int.test.ts › motivo fora da lista, ou corpo com campo a mais
-    @Body(new ZodValidationPipe(suspenderPelaTurmmaRequestSchema)) pedido: SuspenderPelaTurmmaRequest,
+    @Body() pedido: SuspenderPelaTurmmaRequest,
   ): Promise<FuncaoDaOperacao> {
```

```mutacao
arquivo: apps/api/src/operacao/funcoes/funcoes.controller.ts
teste: apps/api/test/operacao-funcoes-em-todas.int.test.ts › motivo fora da lista, ou corpo com campo a mais
-    @Body(new ZodValidationPipe(operadorEmptyBodyRequestSchema.default({}))) _corpo: OperadorEmptyBodyRequest,
+    @Body() _corpo: OperadorEmptyBodyRequest,
   ): Promise<FuncaoDaOperacao> {
```

```mutacao
arquivo: packages/core/src/auditoria/auditoria-recorder.ts
teste: packages/core/src/auditoria/auditoria.int.test.ts › a ação em todas as escolas
-    if (contexto.escolaId !== undefined) throw new AuditoriaRejectedError('sem_escola')
```

```mutacao
arquivo: packages/core/src/auditoria/auditoria-recorder.ts
teste: packages/core/src/auditoria/auditoria.int.test.ts › a ação em todas as escolas
-    if (!ACOES_EM_TODAS_AS_ESCOLAS.includes(acao)) throw new AuditoriaRejectedError('acao_desconhecida')
```

```mutacao
arquivo: packages/core/src/auditoria/auditoria-recorder.ts
teste: packages/core/src/auditoria/auditoria.int.test.ts › a ação em todas as escolas
-    await insertAuditoria(executor, linha)
     await insertAuditoriaEmCadaEscola(executor, linha, contexto.requisicaoId)
```

```mutacao
arquivo: packages/core/src/auditoria/auditoria-recorder.ts
teste: packages/core/src/auditoria/auditoria.int.test.ts › a ação em todas as escolas
     await insertAuditoria(executor, linha)
-    await insertAuditoriaEmCadaEscola(executor, linha, contexto.requisicaoId)
```

```mutacao
arquivo: packages/core/src/auditoria/auditoria-recorder.ts
teste: packages/core/src/auditoria/auditoria.int.test.ts › a ação em todas as escolas
-    await insertAuditoriaEmCadaEscola(executor, linha, contexto.requisicaoId)
+    await insertAuditoriaEmCadaEscola(executor, linha, globalThis.crypto.randomUUID())
```

```mutacao
arquivo: packages/core/src/auditoria/auditoria-recorder.ts
teste: packages/core/src/auditoria/auditoria.int.test.ts › grava escola e requisição do contexto
-        autorUsuarioId: usuarioId ?? null,
+        autorUsuarioId: null,
```

```mutacao
arquivo: packages/core/src/auditoria/auditoria-recorder.ts
teste: packages/core/src/auditoria/auditoria.int.test.ts › o suboperador cadastrado ou encerrado pelo operador
-        finalidade: typeof finalidade === 'string' ? finalidade : null,
+        finalidade: null,
```

```mutacao
arquivo: packages/core/src/auditoria/auditoria-insert.repository.ts
teste: apps/api/test/operacao-funcoes-em-todas.int.test.ts › retomar em todas: a global e a retomada em cada uma das três escolas
-    insert into auditoria (escola_id, autor_operador, acao, entidade, entidade_id, antes, depois, requisicao_id)
+    insert into auditoria (escola_id, autor_operador, acao, entidade, entidade_id, depois, antes, requisicao_id)
```

```mutacao
arquivo: packages/core/src/auditoria/auditoria-insert.repository.ts
teste: apps/api/test/operacao-funcoes-em-todas.int.test.ts › retomar em todas: a global e a retomada em cada uma das três escolas
-    select e.id, ${linha.autorOperador}::text, ${linha.acao}::text, ${linha.entidade}::text, ${linha.entidadeId}::uuid,
+    select e.id, ${linha.autorOperador}::text, 'funcao.suspensa_pela_turmma'::text, ${linha.entidade}::text, ${linha.entidadeId}::uuid,
```

```mutacao
arquivo: packages/core/src/auditoria/auditoria-insert.repository.ts
teste: apps/api/test/operacao-funcoes-em-todas.int.test.ts › suspender em todas: a global, sem escola, e uma linha em cada uma das três escolas
-    select e.id, ${linha.autorOperador}::text, ${linha.acao}::text, ${linha.entidade}::text, ${linha.entidadeId}::uuid,
+    select e.id, 'outro-operador'::text, ${linha.acao}::text, ${linha.entidade}::text, ${linha.entidadeId}::uuid,
```

```mutacao
arquivo: packages/core/src/auditoria/auditoria-insert.repository.ts
teste: apps/api/test/operacao-funcoes-em-todas.int.test.ts › suspender em todas: a global, sem escola, e uma linha em cada uma das três escolas
-    select e.id, ${linha.autorOperador}::text, ${linha.acao}::text, ${linha.entidade}::text, ${linha.entidadeId}::uuid,
+    select e.id, ${linha.autorOperador}::text, ${linha.acao}::text, ${linha.entidade}::text, gen_random_uuid(),
```

```mutacao
arquivo: packages/core/src/auditoria/auditoria-insert.repository.ts
teste: apps/api/test/operacao-funcoes-em-todas.int.test.ts › suspender em todas: a global, sem escola, e uma linha em cada uma das três escolas
-           ${linha.antes}::jsonb, ${linha.depois}::jsonb, ${requisicaoId}::uuid
+           ${linha.antes}::jsonb, null::jsonb, ${requisicaoId}::uuid
```

```mutacao
arquivo: packages/core/src/auditoria/auditoria-insert.repository.ts
teste: packages/core/src/auditoria/auditoria.int.test.ts › a ação em todas as escolas
-           ${linha.antes}::jsonb, ${linha.depois}::jsonb, ${requisicaoId}::uuid
+           ${linha.antes}::jsonb, ${linha.depois}::jsonb, gen_random_uuid()
```

```mutacao
arquivo: packages/core/src/auditoria/auditoria-insert.repository.ts
teste: apps/api/test/operacao-funcoes-em-todas.int.test.ts › suspender em todas: a global, sem escola, e uma linha em cada uma das três escolas
-      from escola e`)
+      from escola e limit 1`)
```



## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| conformidade-reviewer (1ª) | `TODO.md`, item da 4.0: o par suspensa/retomada da escola criada no meio precisa de teste no dossiê da F12 | Já está registrado: `TODO.md`, item `(agentes, 4.0) O dossiê da F12 (D61) …` (subtarefa 4.4). O revisor diz que "o registro está certo" e que é só lembrete a quem abrir o PRD da F12. Nada a fazer |
| conformidade-reviewer (1ª) e revisor-geral (1ª) | `volta-da-f11.int.test.ts:12-18`: o `blocoDoRunbook` é cópia local da função de `volta-da-f6f.int.test.ts`; extrair para um fixture | `TODO.md`, uma linha: a extração mexe em `volta-da-f6f.int.test.ts`, que não é desta tarefa, e em fixture novo; fica para quem abrir o próximo bloco de volta |
| infra-guardian (1ª) | Logar a quantidade de linhas por escola (`rowCount` do `insert … select`) em `operacao.funcao.suspensa` e `operacao.funcao.retomada` | `TODO.md`, junto da premissa de `techspec.md` §13 ("Acima de mil escolas, a auditoria do "em todas" vira lote"): muda o log, que o caso `suspender e retomar em todas logam só o evento` fixa, e pede bloco de mutação novo; a medida só importa perto do limite da §13 |
| infra-guardian (1ª) | Bloco `volta-da-f11: lista`: separar o `join … or t.escola_id is null` em dois `select` com `union all` | Recusada por ora: o volume é o da premissa da `techspec.md` §13 (dez escolas no primeiro ano, lote acima de mil), a lista roda à mão fora do horário letivo (regra 80, item 9) e o bloco é o que `volta-da-f11.int.test.ts` roda. Reavaliar na mesma linha do `TODO.md` do item anterior |
| test-engineer (1ª) | Corrigir o `esperarNaTrava` (ignorar `wait_event = 'advisory'`) e os usos iguais em `operacao-funcoes.int.test.ts:545` e `painel-escrita.int.test.ts:167, :192, :255, :790, :813` | `TODO.md`, como correção à parte (o próprio revisor a pede assim): o helper é de `write-block-trigger.ts`, usado por outras suítes, e a mudança caducaria arquivos que a 4.0 não toca |
| test-engineer (1ª) | Retomar × retomar em todas (clique duplo) não tem caso | A tarefa o deixa de fora (autoconferência 10: "Retomar × retomar … não são desta tarefa"); o revisor diz que "fica registrado para a validação". Destino: o Validador |
| tenancy-guardian (2ª), infra-guardian (2ª), privacy-guardian (2ª), revisor-geral (2ª) | O `afterAll` de `operacao-funcoes-em-todas.int.test.ts` deixou de apagar a escola e a rede criadas pelo painel: cada execução deixa uma escola a mais no banco de teste, e cada "em todas" grava uma linha a mais por elas | `TODO.md`, na mesma linha da premissa de `techspec.md` §13 (lote acima de mil escolas): o banco de integração já tem milhares de escolas e os testes contam no momento da consulta, então nada quebra hoje (os quatro dizem que "nada quebra") |
| infra-guardian (2ª), conformidade-reviewer (2ª), privacy-guardian (2ª) | Se uma das duas ações de `ACOES_EM_TODAS_AS_ESCOLAS` ganhar finalidade em `acoes.ts`, o `insertAuditoriaEmCadaEscola` a descartaria sem aviso: um teste que fixe `finalidade === null` nas duas definições, ou um comentário/asserção no insert | `TODO.md`, uma linha, para quem mexer em `acoes.ts` ou na lista: hoje as duas ações têm `finalidade: null` (`acoes.ts:986` e `:993`) e o `#conferida` recusa qualquer valor, e o `revisor-geral` e o `conformidade-reviewer` dizem que o texto "continua verdadeiro" |
| conformidade-reviewer (2ª) | Reescrever o docblock de `auditoria-insert.repository.ts:35-36` ("sem finalidade, o que o `AuditoriaRecorder` confere antes de chamar") | Recusada: o próprio revisor diz que "o texto continua verdadeiro, mas indiretamente"; é só a forma de dizer |
| revisor-geral (2ª) | `auditoria-recorder.ts:64`: o motivo `acao_desconhecida` é dado a ação conhecida que só não vale para todas; um motivo próprio no `AuditoriaRejectedError` | `TODO.md`, uma linha: é só o nome do motivo ("não muda comportamento"), mas o motivo é de um tipo que o `auditoria.int.test.ts` e a Tech Spec §4 já citam por esse nome |
| test-engineer (2ª) | `operacao-funcoes-em-todas.int.test.ts:349`: `Promise.race([esperarNaTrava(…, 2), segunda])` para uma mensagem melhor se a regressão fizer a segunda responder sem esperar | Recusada: o próprio revisor diz "não bloqueia: o caso fica vermelho de qualquer jeito" (por tempo esgotado) |
| test-engineer (2ª) | Corrigir o `esperarNaTrava` (ignorar `wait_event = 'advisory'`) nos usos de `operacao-funcoes.int.test.ts` e `painel-escrita.int.test.ts` | Já está no `TODO.md` (3ª linha da 1ª ordem, `.processo/ordens/4_task-r1.md`, "Sem aplicar"); nada a fazer |
| test-engineer (2ª) | Retomar × retomar em todas (clique duplo) sem caso | O Validador, como a autoconferência 10 e a 1ª ordem registram; nada a fazer |
| infra-guardian (2ª) | Os itens do `rowCount` por escola e do `union all` no `volta-da-f11: lista` | Já estão no `TODO.md`, com dono (o revisor os confere); nada a fazer |
| privacy-guardian (2ª) | A escola em encerramento continua recebendo a linha com o apelido do operador | Já está no `TODO.md` (a nota da F12, dono: quem abrir o PRD da F12); nada a fazer |
| privacy-guardian (2ª), tenancy-guardian (2ª) | O destino do banco de teste que cresce (limpeza em cascata) | A mesma linha do `TODO.md` da primeira linha desta tabela |


## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-12-17 04:39:28 | 2026-12-17 04:40:22 | `conformidade-reviewer` | 1 | APROVADO | ae0b50091fbfeed42 |
| 2026-12-17 04:39:26 | 2026-12-17 04:40:27 | `tenancy-guardian` | 1 | APROVADO | a1b1126188e38da41 |
| 2026-12-17 04:39:31 | 2026-12-17 04:40:40 | `infra-guardian` | 1 | APROVADO | a5a344afbc3e8028d |
| 2026-12-17 04:39:39 | 2026-12-17 04:40:43 | `privacy-guardian` | 1 | APROVADO | ab74b5d3b525f337c |
| 2026-12-17 04:39:37 | 2026-12-17 04:40:52 | `revisor-geral` | 1 | APROVADO | a940e863f13c7ef49 |
| 2026-12-17 04:39:34 | 2026-12-17 04:42:31 | `test-engineer` | 1 | REPROVADO | a364a4bfc3a3485a8 |
| 2026-12-17 05:22:36 | 2026-12-17 05:23:06 | `tenancy-guardian` | 2 | APROVADO | a890204f08f432e98 |
| 2026-12-17 05:22:50 | 2026-12-17 05:23:18 | `infra-guardian` | 2 | APROVADO | ae714b75f3a1cfb48 |
| 2026-12-17 05:22:43 | 2026-12-17 05:23:26 | `conformidade-reviewer` | 2 | APROVADO | aa9576e59ff067de0 |
| 2026-12-17 05:23:13 | 2026-12-17 05:23:46 | `privacy-guardian` | 2 | APROVADO | a0566f650a2b42cff |
| 2026-12-17 05:22:59 | 2026-12-17 05:23:50 | `test-engineer` | 2 | APROVADO | a96767120e4bd36e6 |
| 2026-12-17 05:23:06 | 2026-12-17 05:24:13 | `revisor-geral` | 2 | APROVADO | afa37b3369b29342e |
