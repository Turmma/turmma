# Tarefa 3.0 — A Operação suspende e retoma uma função numa escola, com auditoria "Turmma"

**Funcionalidade:** agentes · **Depende de:** 2.0
**Subagentes obrigatórios:** `tenancy-guardian`, `privacy-guardian`, `conformidade-reviewer`
**Porte:** grande

## Objetivo

As rotas `/v1/operacao/escolas/:id/funcoes` leem, suspendem e retomam a suspensão da Turmma numa escola, com motivo de lista
fechada; cada uma audita na escola (o autor lido como "Turmma") e na Operação (o apelido), e a da coordenação segue independente:
nenhuma das duas retoma a outra.

## Contexto necessário

- `techspec.md` §4 (as linhas da escola), §5 "Suspensão" itens 1, 2 e 5 (na escola), §6, §7, §7c ("Corridas")
- `prd.md` RF8, RF10, RF13, §4 (Operação e Coordenador), §6 (motivo de lista fechada), §8
- `cenarios.md` §2 (RF8 linhas 6 e 7, RF10, RF13 na escola), §3 (linha 3), §4 (corridas na mesma escola e retomar × retomar)
- `.claude/rules/10` (itens 3, 6, 9), `20` (itens 4, 9, 10), `70` (item 6)
- Código: `apps/api/src/operacao/painel/painel.controller.ts`, `painel.service.ts`, `painel.repository.ts` (guard, segundo fator,
  `rl:op`, o autor conferido na transação, `@Unscoped` "painel do operador"); `apps/api/src/governanca/governanca.repository.ts:258`
  (`suspender` com `onConflictDoNothing`) e `:271` (`retomar` com `returning`); `packages/core/src/auditoria/acoes.ts:963`
  (`funcao.suspensa`); `packages/core/src/auditoria/auditoria.repository.ts:58` (`listDaEscola`)
- Da 1.0: a cerca do `architecture.test.ts` ganha aqui o escritor, `SuspensaoPelaTurmmaRepository`. As rotas em todas são da 4.0

## Subtarefas

- [x] 3.1 — Os contratos estritos em `packages/shared/src/operacao/funcoes.ts` (os da 4.0 também, já aqui) e no `contracts.test.ts`;
  nenhum leva `suspensa_por` da coordenação
- [x] 3.2 — `SuspensaoPelaTurmmaRepository` e o módulo `apps/api/src/operacao/funcoes/`: o `GET` e os dois `POST` da escola, o mesmo
  `NAO_ENCONTRADO` para escola que não existe, chave fora do catálogo e retomar o que não está suspenso
- [x] 3.3 — Suspender e retomar numa transação, com `on conflict do nothing` e `returning`, auditando só com a linha
- [x] 3.4 — As ações `funcao.suspensa_pela_turmma` e `funcao.retomada_pela_turmma`; `autorParaAEscola`, e `listDaEscola` por ela
- [x] 3.5 — `docs/lgpd.md` (a linha do operador na auditoria diz que o apelido não sai para a escola); `TODO.md`: o dossiê da F12 lê
  por `autorParaAEscola`
- [x] 3.6 — Testes

## Arquivos previstos

| Arquivo | Novo ou alterado |
|---|---|
| `packages/shared/src/operacao/funcoes.ts` | alterado |
| `packages/shared/src/operacao/funcoes.test.ts` | alterado |
| `packages/shared/src/index.ts` | alterado |
| `packages/core/src/auditoria/acoes.ts` | alterado |
| `packages/core/src/auditoria/acoes-por-alvo.ts` | alterado |
| `packages/core/src/auditoria/autor-para-a-escola.ts` | novo |
| `packages/core/src/auditoria/autor-para-a-escola.test.ts` | novo |
| `packages/core/src/auditoria/auditoria.repository.ts` | alterado |
| `packages/core/src/index.ts` | alterado |
| `apps/api/src/operacao/funcoes/funcoes.controller.ts` | novo |
| `apps/api/src/operacao/funcoes/funcoes.service.ts` | novo |
| `apps/api/src/operacao/funcoes/suspensao-pela-turmma.repository.ts` | novo |
| `apps/api/src/operacao/operacao.module.ts` | alterado |
| `apps/api/test/operacao-funcoes.int.test.ts` | novo |
| `apps/api/test/operacao-isolamento.int.test.ts` | alterado |
| `apps/api/test/contracts.test.ts` | alterado |
| `apps/api/test/architecture.test.ts` | alterado |
| `docs/lgpd.md` | alterado |
| `TODO.md` | alterado |

## Testes que provam a regra

| Cenário | Tipo | O que prova | O que distingue | Caso |
|---|---|---|---|---|
| suspende a ferramenta em A | integração | `POST` de A recusa | B conclui | `apps/api/test/operacao-funcoes.int.test.ts` › suspende a ferramenta em A: o POST de A recusa FUNCAO_SUSPENSA… (o de B conclui; retomada, o de A é aceito) |
| a `pendente` de A, de antes | integração | falha sem modelo | chamadas = 0 | `apps/api/test/operacao-funcoes.int.test.ts` › a execução pendente de A, de antes da suspensão… (fila desligada até a suspensão; `chamadas` do modelo e `consumo_ia` iguais ao antes) |
| `GET` da escola A | integração | três linhas, sem quem | três vigentes, mesma função | `apps/api/test/operacao-funcoes.int.test.ts` › as sete funções na ordem do catálogo… (a adaptação com a em todas, a da escola e a da coordenação; o id da coordenadora não está no corpo) |
| o mesmo, com B suspensa | integração | nada de B | A sem nenhuma | `apps/api/test/operacao-funcoes.int.test.ts` › com a B suspensa pela Turmma e pela coordenação… |
| motivo fora da lista | integração | `ENTRADA_INVALIDA` | "incidente grave" | `apps/api/test/operacao-funcoes.int.test.ts` › motivo fora da lista (it.each: incidente grave, texto livre com nome, sem motivo, nulo, o motivo da coordenação) |
| corpo com autor ou campo a mais | integração | `ENTRADA_INVALIDA` | no suspender e no retomar | `apps/api/test/operacao-funcoes.int.test.ts` › corpo com autor, escola ou qualquer campo a mais… |
| desafio sem segundo fator; sessões de escola | integração | rota inexistente | lista inclui as rotas novas | `apps/api/test/operacao-isolamento.int.test.ts` › C46: nenhuma credencial de escola alcança rota da operação com sessão (a varredura passa a incluir as três rotas, e o caso confere os nomes) |
| acima do `rl:op` | integração | 429, nada suspenso | outro operador, mesmo IP, segue | `apps/api/test/operacao-funcoes.int.test.ts` › acima do rl:op do operador… |
| operador desativado durante a escrita | integração | 401, nada gravado | suspender e retomar | `apps/api/test/operacao-funcoes.int.test.ts` › E11… › suspender: com o desativar segurando a linha do operador…; › retomar: o mesmo… |
| escola inexistente ou id não UUID, `GET` e `POST` | integração | `NAO_ENCONTRADO`, nunca 500 | corpo da escola sem suspensão | `apps/api/test/operacao-funcoes.int.test.ts` › escola que não existe, ou id que não é UUID, no GET e nos dois POST… |
| chave fora do catálogo | integração | `NAO_ENCONTRADO` | corpo da chave válida | `apps/api/test/operacao-funcoes.int.test.ts` › chave fora do catálogo, no suspender e no retomar… |
| retomar o não suspenso | integração | `NAO_ENCONTRADO` | coordenação vigente | `apps/api/test/operacao-funcoes.int.test.ts` › retomar o que não está suspenso: NAO_ENCONTRADO sem auditoria… |
| só a da coordenação; Operação retoma | integração | `NAO_ENCONTRADO` | | `apps/api/test/operacao-funcoes.int.test.ts` › só a da coordenação: a Operação retoma e recebe NAO_ENCONTRADO… |
| as duas; coordenação retoma | integração | a da Turmma segue | | `apps/api/test/operacao-funcoes.int.test.ts` › as duas; a coordenação retoma a dela… |
| as duas; Operação retoma | integração | a outra segue | | `apps/api/test/operacao-funcoes.int.test.ts` › as duas; a Operação retoma a dela… |
| só a da Turmma; coordenação retoma | integração | `NAO_ENCONTRADO` | | `apps/api/test/operacao-funcoes.int.test.ts` › só a da Turmma; a coordenação tenta retomar… |
| suspender em A | integração | auditoria em A, com apelido | a repetida não audita | `apps/api/test/operacao-funcoes.int.test.ts` › suspender em A: uma funcao.suspensa_pela_turmma em A… |
| retomar duas vezes, em sequência | integração | a segunda não audita | | `apps/api/test/operacao-funcoes.int.test.ts` › retomar duas vezes, em sequência… |
| `autorParaAEscola` | unidade | "Turmma", nunca o apelido | apelido sem "Turmma" | `packages/core/src/auditoria/autor-para-a-escola.test.ts` (o apelido do caso é `ana-ops`) |
| coordenação lê a auditoria | integração | "Turmma" | apelido buscado no JSON | `apps/api/test/operacao-funcoes.int.test.ts` › a coordenação lê a auditoria da escola… |
| contrato da Operação | `contracts.test.ts` | estrito, sem `suspensa_por` | | `apps/api/test/contracts.test.ts` › agentes 3.1…; `packages/shared/src/operacao/funcoes.test.ts` › os contratos da Operação sobre a suspensão da Turmma… |
| escola sem ano em curso | integração | `GET` e `POST` funcionam | | `apps/api/test/operacao-funcoes.int.test.ts` › a escola criada pelo painel, sem ano letivo… |
| suspender × suspender, mesma escola | integração | uma linha, uma auditoria | a primeira segura | `apps/api/test/operacao-funcoes.int.test.ts` › suspender × suspender na mesma escola… (`WriteBlockTrigger` e `esperarNaTrava`) |
| retomar × retomar | integração | uma auditoria; outra `NAO_ENCONTRADO` | a primeira segura | `apps/api/test/operacao-funcoes.int.test.ts` › retomar × retomar… |
| cerca: escritor e `@Unscoped` de `funcoes` | unidade | com justificativa | método a mais reprova | `apps/api/test/architecture.test.ts` › a escrita é só do SuspensaoPelaTurmmaRepository… (os métodos são exatamente `retomar`, `suspender` e `vigentesDaEscola`, e a lista de quem toca a tabela ganhou o escritor) |
| log de suspender e retomar | integração | só ids, função, motivo | busca o apelido | `apps/api/test/operacao-funcoes.int.test.ts` › o log de suspender e de retomar… (só o evento e os ids; a função e o motivo estão na auditoria, ver a divergência) |

## Como testar

- Suspender e retomar: `apps/api/src/governanca/governanca.int.test.ts › suspender grava a suspensão vigente com quem suspendeu…` e
  `› retomar fecha a vigente com quem retomou e audita…`; a API do painel sobe com `subirApiDoPainel`, o erro com `esperarErro`
  (`apps/api/test/painel.fixture.ts`).
- Segundo fator, 429 e E11: `apps/api/test/painel-escrita.int.test.ts › acima do rl:op do operador, 429 LIMITE_EXCEDIDO com
  Retry-After…` e `› pelo painel, com o desativar segurando a linha…` (`segurarODesativar`).
- `NAO_ENCONTRADO`: `painel-escrita.int.test.ts › escola e rede inexistentes, e id que não é UUID, são NAO_ENCONTRADO…`.
- Corrida: `WriteBlockTrigger` e `esperarNaTrava` (`apps/api/test/write-block-trigger.ts`), como em `painel-escrita.int.test.ts ›
  POST /escolas: o mesmo, esperando nos índices do id e do slug`.
- Comando: `npx vitest run --project integracao apps/api/test/operacao-funcoes.int.test.ts`.
- Armadilha: no isolamento, todo id é da escola B, lido no contexto da A.

## Autoconferência

As 13 perguntas do `task-template.md`, respondidas no plano:

1. **Mutação de cada cláusula:** a seção "Mutações" tem um bloco por cláusula de produção do diff (o `--faltando` está em zero): a conferência do autor (`autorDaSessao`), os dois contextos (`naEscola` e `noContextoDaEscola`, cada `??` com o teste que o derruba: o log leva o `operadorId` do contexto e a auditoria leva a mesma `requisicaoId` do log), a escola que não existe (o `where` e o `return` do `existe`, o `if` da leitura, o `23503` da escrita), o `returning` que decide a auditoria (`if (suspensaoId !== undefined)`, `nasceu`, o `if` do log, o `retomada === undefined` com dois casos), cada termo dos três `where` do repository (escola, função, vigente; e a escola ou "em todas" da leitura), o `onConflictDoNothing`, o `greatest`, o `emTodas` da leitura, os três filtros por origem e por função da montagem das sete funções, o ternário do `autorParaAEscola` (dois lados, dois blocos), o `listDaEscola` por ela, os quatro esquemas de `packages/shared` com limite (o regex do apelido, o `min(1)` do nome, os dois `length(7)`) e os sete pipes do controller: seis têm bloco (o `id` do `GET` e o dos dois `POST`, a `chave` e o corpo do `suspender`, e o corpo do `retomar`) e o sétimo, o `pipeDaChave` do `retomar`, não tem, porque não pode ficar vermelho (ver a nota no começo da seção "Mutações"). A escrita e a auditoria numa transação só têm dois blocos (o `tx` vira `this.banco` no `suspender` e no `retomar`), provados por uma confirmação que falha depois de a auditoria já estar gravada. Cada bloco aponta o caso que fica vermelho; as linhas que protegem sem condição (a fiação do módulo e as três rotas na lista de `ROTAS_DO_PAINEL`) ficam vermelhas pelo `architecture.test.ts` e pela varredura de rotas.
2. **Texto na tela:** a tarefa não tem tela; os textos das telas são da 12.0 e da 5.0.
3. **O que distingue está no teste:** cada caso de escopo tem a **outra escola** (B com a mesma função suspensa, ou sem nenhuma) e a **outra função** (a vizinha na mesma escola, no caso novo "a retomada fecha só a função pedida"); o da coordenação tem as quatro combinações, e o `GET` tem a adaptação com as três origens juntas e as outras seis sem nenhuma. A suspensão "em todas" é inserida por SQL (as rotas dela são da 4.0), com apelido diferente do do operador, para o teste saber de qual origem veio cada campo.
4. **Checagem anterior que responde antes:** o `POST` de B não passa por `FUNCAO_SUSPENSA` de A (o teste de B é o que conclui), e a execução `pendente` de A nasce com a fila **desligada** (`semConsumir`) e só é ligada depois da suspensão, senão o worker a rodaria antes; o caso do 429 usa um segundo `AppModule` com `LIMITE_REQ_OPERADOR_MIN` baixo, e o E11 espera na trava do autor (`ESPERA_DO_AUTOR`), não por tempo. O `NAO_ENCONTRADO` da escola inexistente vem do `existe` no `GET` e da chave estrangeira no `POST`, e os dois casos estão no mesmo teste.
5. **A asserção olha o resultado:** a resposta da API, a linha do banco, a auditoria (`autor_operador`, `entidade_id`, `antes`, `depois`) e o que `AuditoriaRepository.listDaEscola` devolve à coordenação, com o apelido buscado no JSON inteiro. Os dois casos de corrida e o de log provam pelo efeito (uma linha, uma auditoria, uma linha de log), não por espera. A cerca estática olha texto de arquivo, e cada método dela tem o caso de que a lista é exata.
6. **A guarda nova tem fixture de quem a contorna:** a cerca da 1.0 ganhou o escritor na lista de quem toca a tabela, e o caso novo prova que só ele escreve nela (varredura de `ESCREVE_NO_BANCO` sobre o repositório todo), que ele só toca a tabela dela, que os métodos são exatamente os três e que só o `funcoes.service.ts` o importa. A fixture da 1.0 (a varredura "pega o uso em qualquer forma") continua valendo, e ela já citava `apps/api/src/operacao/funcoes/funcoes.service.ts` como arquivo que não pode importar a tabela.
7. **Comentário que afirma o que o código não faz:** conferidos os docblocks de `funcoes.service.ts`, do repository, do controller, de `autor-para-a-escola.ts` e de `listDaEscola`. O do `docs/lgpd.md` diz o que `listDaEscola` faz e cita as duas ações; a nota do `TODO.md` cita o arquivo. O comentário de `architecture.test.ts` que dizia "(a escrita ... entra na 3.0)" foi atualizado, e o das "onze rotas" virou "catorze" nos três lugares (`registered-routes.ts`, `architecture.test.ts` e `operacao-isolamento.int.test.ts`).
8. **Divergência que muda regra:** nenhuma muda regra; as linhas da tabela têm a coluna "Onde está na spec" com a palavra do código, escrita na `techspec.md` §4 e no `cenarios.md` §2 antes da primeira rodada.
9. **Peça que já existe:** `autorDaSessao` e `naEscola` (movidos do `painel.service.ts` para `escrita-do-operador.ts`, e não copiados), `SuspensaoRepository.vigentes()` (a leitura da coordenação, sem id de pessoa), `AuditoriaRecorder`, `OperacaoRoute`, `IdPipe`, os fixtures `painel.fixture.ts`, `operador-session.fixture.ts`, `write-block-trigger.ts`, `fila-de-ia.fixture.ts` e `escola-assistente.fixture.ts`. Uma peça nova: `EscolaDoCaminhoRepository`, porque a cerca do `PainelRepository` é de três métodos (ver a divergência).
10. **Operação concorrente:** suspender × suspender e retomar × retomar na mesma escola, com `WriteBlockTrigger` e `esperarNaTrava`, e o padrão da espera não contém o texto que as mutações tiram (`on conflict`). Em todas e na escola, e a coordenação × a Turmma, são sequenciais: as quatro combinações. Aprovar × suspender é da 6.0.
11. **Isolamento quebra sem a cláusula de escopo:** o caso "retomar em A com a B suspensa" tem todo id de B lido no contexto de A, e o bloco que tira o `escola_id` do `where` do `retomar` o deixa vermelho (a retomada de A fecharia a de B); o `GET` de A com a B suspensa pela Turmma e pela coordenação deixa vermelho o bloco que tira a escola da leitura. A coordenação de uma escola não alcança a Operação: a varredura C46 inclui as três rotas.
12. **O que os guardiões pedem:** `tenancy-guardian` (escopo no repository pelo caminho, `@Unscoped` com "painel do operador", nenhuma escola vinda do corpo, NAO_ENCONTRADO igual), `privacy-guardian` (o apelido só na Operação e na linha de auditoria, "Turmma" para a escola, log só com ids, `docs/lgpd.md` atualizado), `conformidade-reviewer` (a suspensão da Turmma e a da coordenação independentes, auditoria de quem suspendeu, nenhuma função decide sobre aluno).
13. **Medida que sustenta um número:** a tarefa não tem número da spec que dependa de medida.

## Fora do escopo desta tarefa

As rotas em todas (4.0). A tela da aba Funções (12.0). O que a Governança mostra (5.0).

## Divergências resolvidas nesta tarefa

| Divergência | Motivo | Onde está na spec (`techspec.md` §, id do `cenarios.md`, documento da seção 11) |
|---|---|---|
| O `GET …/escolas/:id/funcoes` responde `{ funcoes: [...] }` (`funcoesDaEscolaNaOperacaoResponseSchema`), os dois `POST` respondem `200` com a função (`funcaoDaEscolaNaOperacaoResponseSchema`), suspender duas vezes devolve a função sem segunda auditoria, e retomar sem linha da Turmma **nesta escola** (só a da coordenação, ou só a "em todas") é `NAO_ENCONTRADO` | a spec dizia "7 funções" e "a função, como no `GET`", sem forma de lista nem status; as outras listas da Operação são objetos (`itens`, `meses`), e a corrida de suspender × suspender pede que a segunda devolva o estado em vez de erro | `techspec.md` §4, o parágrafo "Agentes, 3.0 (resolvido na implementação)"; `cenarios.md` §2 (o parágrafo depois da tabela) |
| O log de suspender e de retomar leva só o evento e os ids do contexto (`operacao.funcao.suspensa`, `operacao.funcao.retomada`), sem a função e o motivo | o logger do Nest só emite o nome do evento (os objetos são trocados pela ponte), e a spec §7 lista a função como o que o log **pode** levar, não como obrigação; a função e o motivo estão na auditoria | `techspec.md` §7 (linha "Log") e o parágrafo da §4; `cenarios.md` §2 |
| A conferência de que a escola do caminho existe é de uma classe nova, `EscolaDoCaminhoRepository` (`existe`), e não um método do `PainelRepository` | a cerca `architecture.test.ts` › "a leitura entre escolas mora só no PainelRepository, com três métodos" proíbe o quarto método (é "mudança da spec" daquela tarefa), e a cerca do nome de classe só deixa o `painel.service.ts` usá-lo | `techspec.md` §6 ("os métodos `@Unscoped` do módulo `funcoes` têm a justificativa 'painel do operador'") e o parágrafo da §4; `cenarios.md` §2 |
| `retomar` grava `retomada_em` como `greatest(now(), suspensa_em)` | o `now()` de uma transação que começou antes de a suspensão confirmar fica antes dela e violaria o check `suspensao_pela_turmma_retomada_depois` (500 em vez de retomar); o caso "a suspensão com a data do banco adiantada" prova | `techspec.md` §4 (o parágrafo); `cenarios.md` §2 |
| Arquivos além dos previstos: `apps/api/src/operacao/escrita-do-operador.ts` (novo: `autorDaSessao` e `naEscola` saem do `painel.service.ts`, e entra `noContextoDaEscola`), `apps/api/src/operacao/funcoes/escola-do-caminho.repository.ts` (novo), `apps/api/src/operacao/painel/painel.service.ts` (só os dois imports), `apps/api/test/registered-routes.ts` (as três rotas), `apps/api/test/ops-escola.int.test.ts` (o autor da escola agora é "Turmma", e as duas rotas entram na lista das conferidas), `packages/core/src/auditoria/acoes.test.ts`; e `acoes-por-alvo.ts` **não** foi alterado | as duas funções eram locais do painel e a 3.0 precisa delas: mover é a regra 9 do template (não copiar); a lista das rotas e o `ops-escola` quebram sem a mudança; as ações novas têm a entidade `suspensao_pela_turmma` e o `entidade_id` é a suspensão, e não uma pessoa, então o mapa de ações por alvo não muda | `techspec.md` §2 ("`operacao/funcoes/` novo") e o parágrafo da §4 (`escrita-do-operador.ts`, `noContextoDaEscola`); `cenarios.md` §2 (o parágrafo depois da tabela, que cita o `EscolaDoCaminhoRepository`) |

## Mutações

--faltando: 0 linhas (45 blocos, 0 motivos)

No `retomar`, quem decide a `:chave` é o `where` do `update` (a coluna `funcao` é `text`, e `funcao = 'corretor'` não acha linha, então o serviço responde o mesmo `NAO_ENCONTRADO`), e não o `pipeDaChave`: por isso o `pipeDaChave` do `retomar` não tem bloco, já que a mutação que o tira deixaria o teste verde. O do `suspender`, em que a chave chega ao `insert` e quebraria o check do banco, tem o seu.

A suspensão e a retomada da Turmma numa escola, com cada cláusula que decide o resultado: o escopo de cada `where` do repository, o `returning` que decide quem audita, a conferência do autor, a escola que não existe, o contexto da requisição e o "Turmma" da auditoria da escola. Os blocos de escopo tiram um termo e deixam os irmãos.

```mutacao
arquivo: apps/api/src/operacao/escrita-do-operador.ts
teste: apps/api/test/operacao-funcoes.int.test.ts › suspender: com o desativar segurando a linha do operador
falha: esperarErro(await pedido, 401
-    if (apelido === undefined) throw new DomainException(ErrorCode.SESSAO_ENCERRADA)
```

```mutacao
arquivo: apps/api/src/operacao/escrita-do-operador.ts
teste: apps/api/test/operacao-funcoes.int.test.ts › o log de suspender e de retomar
-  runInContext({ ...(currentContext() ?? { requisicaoId: randomUUID() }), escolaId }, logar)
+  runInContext({ requisicaoId: randomUUID(), escolaId }, logar)
```

```mutacao
arquivo: apps/api/src/operacao/escrita-do-operador.ts
teste: apps/api/test/operacao-funcoes.int.test.ts › o log de suspender e de retomar
-  return runInContext({ requisicaoId: currentContext()?.requisicaoId ?? randomUUID(), escolaId }, trabalho)
+  return runInContext({ requisicaoId: randomUUID(), escolaId }, trabalho)
```

```mutacao
arquivo: apps/api/src/operacao/funcoes/escola-do-caminho.repository.ts
teste: apps/api/test/operacao-funcoes.int.test.ts › escola que não existe, ou id que não é UUID
-    const [linha] = await this.banco.select({ id: escola.id }).from(escola).where(eq(escola.id, escolaId)).limit(1)
+    const [linha] = await this.banco.select({ id: escola.id }).from(escola).limit(1)
```

```mutacao
arquivo: apps/api/src/operacao/funcoes/escola-do-caminho.repository.ts
teste: apps/api/test/operacao-funcoes.int.test.ts › escola que não existe, ou id que não é UUID
-    return linha !== undefined
+    return true
```

```mutacao
arquivo: apps/api/src/operacao/funcoes/funcoes.service.ts
teste: apps/api/test/operacao-funcoes.int.test.ts › as sete funções na ordem do catálogo
-  if (suspensao === undefined) return null
```

```mutacao
arquivo: apps/api/src/operacao/funcoes/funcoes.service.ts
teste: apps/api/test/operacao-funcoes.int.test.ts › só a da Turmma; a coordenação tenta retomar
falha: expect([funcao.emTodas, funcao.pelaCoordenacao]).toEqual([null, null])
-  const coordenacao = vigentes.flatMap((suspensao) => (suspensao.origem === 'coordenacao' ? [suspensao] : [])).find((suspensao) => suspensao.funcao === chave)
+  const coordenacao = vigentes.find((suspensao) => suspensao.funcao === chave)
```

```mutacao
arquivo: apps/api/src/operacao/funcoes/funcoes.service.ts
teste: apps/api/test/operacao-funcoes.int.test.ts › as sete funções na ordem do catálogo
falha: funcao.emTodas === null && funcao.naEscola === null
-    emTodas: daTurmma(vigentesDaTurmma.find((suspensao) => suspensao.funcao === chave && suspensao.emTodas)),
+    emTodas: daTurmma(vigentesDaTurmma.find((suspensao) => suspensao.emTodas)),
```

```mutacao
arquivo: apps/api/src/operacao/funcoes/funcoes.service.ts
teste: apps/api/test/operacao-funcoes.int.test.ts › as duas; a coordenação retoma a dela
falha: expect(funcao.emTodas).toBeNull()
-    emTodas: daTurmma(vigentesDaTurmma.find((suspensao) => suspensao.funcao === chave && suspensao.emTodas)),
+    emTodas: daTurmma(vigentesDaTurmma.find((suspensao) => suspensao.funcao === chave)),
```

```mutacao
arquivo: apps/api/src/operacao/funcoes/funcoes.service.ts
teste: apps/api/test/operacao-funcoes.int.test.ts › as sete funções na ordem do catálogo
falha: funcao.emTodas === null && funcao.naEscola === null
-    naEscola: daTurmma(vigentesDaTurmma.find((suspensao) => suspensao.funcao === chave && !suspensao.emTodas)),
+    naEscola: daTurmma(vigentesDaTurmma.find((suspensao) => !suspensao.emTodas)),
```

```mutacao
arquivo: apps/api/src/operacao/funcoes/funcoes.service.ts
teste: apps/api/test/operacao-funcoes.int.test.ts › em todas e na escola coexistem
-    naEscola: daTurmma(vigentesDaTurmma.find((suspensao) => suspensao.funcao === chave && !suspensao.emTodas)),
+    naEscola: daTurmma(vigentesDaTurmma.find((suspensao) => suspensao.funcao === chave)),
```

```mutacao
arquivo: apps/api/src/operacao/funcoes/funcoes.service.ts
teste: apps/api/test/operacao-funcoes.int.test.ts › as sete funções na ordem do catálogo
-    pelaCoordenacao: coordenacao === undefined ? null : { suspensaEm: coordenacao.suspensaEm.toISOString(), motivo: coordenacao.motivo },
+    pelaCoordenacao: null,
```

```mutacao
arquivo: apps/api/src/operacao/funcoes/funcoes.service.ts
teste: apps/api/test/operacao-funcoes.int.test.ts › escola que não existe, ou id que não é UUID
-    if (!(await new EscolaDoCaminhoRepository(this.banco).existe(escolaId))) throw new DomainException(ErrorCode.NAO_ENCONTRADO)
```

```mutacao
arquivo: apps/api/src/operacao/funcoes/funcoes.service.ts
teste: apps/api/test/operacao-funcoes.int.test.ts › suspender em A: uma funcao.suspensa_pela_turmma em A
-          if (suspensaoId !== undefined) await registro.save(tx, 'funcao.suspensa_pela_turmma', { entidadeId: suspensaoId, depois: { funcao: chave, motivo, emTodas: false }, autorOperador })
+          await registro.save(tx, 'funcao.suspensa_pela_turmma', { entidadeId: suspensaoId, depois: { funcao: chave, motivo, emTodas: false }, autorOperador })
```

```mutacao
arquivo: apps/api/src/operacao/funcoes/funcoes.service.ts
teste: apps/api/test/operacao-funcoes.int.test.ts › o log de suspender e de retomar
falha: linhasComEvento('operacao.funcao.suspensa')).toEqual
-          return { nasceu: suspensaoId !== undefined, funcao: await this.#funcao(tx, escolaId, chave) }
+          return { nasceu: true, funcao: await this.#funcao(tx, escolaId, chave) }
```

```mutacao
arquivo: apps/api/src/operacao/funcoes/funcoes.service.ts
teste: apps/api/test/operacao-funcoes.int.test.ts › o log de suspender e de retomar
falha: linhasComEvento('operacao.funcao.suspensa')).toEqual
-      if (resultado.nasceu) naEscola(escolaId, () => this.#logger.log('operacao.funcao.suspensa'))
+      naEscola(escolaId, () => this.#logger.log('operacao.funcao.suspensa'))
```

```mutacao
arquivo: apps/api/src/operacao/funcoes/funcoes.service.ts
teste: apps/api/test/operacao-funcoes.int.test.ts › escola que não existe, ou id que não é UUID
-      if (postgresErrorIn(erro)?.code === '23503') throw new DomainException(ErrorCode.NAO_ENCONTRADO)
```

```mutacao
arquivo: apps/api/src/operacao/funcoes/funcoes.service.ts
teste: apps/api/test/operacao-funcoes.int.test.ts › retomar × retomar
-        if (retomada === undefined) throw new DomainException(ErrorCode.NAO_ENCONTRADO)
```

```mutacao
arquivo: apps/api/src/operacao/funcoes/funcoes.service.ts
teste: apps/api/test/operacao-funcoes.int.test.ts › retomar o que não está suspenso: NAO_ENCONTRADO sem auditoria
-        if (retomada === undefined) throw new DomainException(ErrorCode.NAO_ENCONTRADO)
```

```mutacao
arquivo: apps/api/src/operacao/funcoes/suspensao-pela-turmma.repository.ts
teste: apps/api/test/operacao-funcoes.int.test.ts › suspender em A: uma funcao.suspensa_pela_turmma em A
-      .onConflictDoNothing({ target: [suspensaoPelaTurmma.funcao, suspensaoPelaTurmma.escolaId], where: sql`retomada_em is null` })
```

```mutacao
arquivo: apps/api/src/operacao/funcoes/suspensao-pela-turmma.repository.ts
teste: apps/api/test/operacao-funcoes.int.test.ts › retomar em A com a B suspensa
-      .where(and(eq(suspensaoPelaTurmma.escolaId, dados.escolaId), eq(suspensaoPelaTurmma.funcao, dados.funcao), isNull(suspensaoPelaTurmma.retomadaEm)))
+      .where(and(eq(suspensaoPelaTurmma.funcao, dados.funcao), isNull(suspensaoPelaTurmma.retomadaEm)))
```

```mutacao
arquivo: apps/api/src/operacao/funcoes/suspensao-pela-turmma.repository.ts
teste: apps/api/test/operacao-funcoes.int.test.ts › com duas funções suspensas em A
-      .where(and(eq(suspensaoPelaTurmma.escolaId, dados.escolaId), eq(suspensaoPelaTurmma.funcao, dados.funcao), isNull(suspensaoPelaTurmma.retomadaEm)))
+      .where(and(eq(suspensaoPelaTurmma.escolaId, dados.escolaId), isNull(suspensaoPelaTurmma.retomadaEm)))
```

```mutacao
arquivo: apps/api/src/operacao/funcoes/suspensao-pela-turmma.repository.ts
teste: apps/api/test/operacao-funcoes.int.test.ts › retomar duas vezes, em sequência
-      .where(and(eq(suspensaoPelaTurmma.escolaId, dados.escolaId), eq(suspensaoPelaTurmma.funcao, dados.funcao), isNull(suspensaoPelaTurmma.retomadaEm)))
+      .where(and(eq(suspensaoPelaTurmma.escolaId, dados.escolaId), eq(suspensaoPelaTurmma.funcao, dados.funcao)))
```

```mutacao
arquivo: apps/api/src/operacao/funcoes/suspensao-pela-turmma.repository.ts
teste: apps/api/test/operacao-funcoes.int.test.ts › com a B suspensa pela Turmma e pela coordenação
-      .where(and(or(eq(suspensaoPelaTurmma.escolaId, escolaId), isNull(suspensaoPelaTurmma.escolaId)), isNull(suspensaoPelaTurmma.retomadaEm)))
+      .where(isNull(suspensaoPelaTurmma.retomadaEm))
```

```mutacao
arquivo: apps/api/src/operacao/funcoes/suspensao-pela-turmma.repository.ts
teste: apps/api/test/operacao-funcoes.int.test.ts › as sete funções na ordem do catálogo
-      .where(and(or(eq(suspensaoPelaTurmma.escolaId, escolaId), isNull(suspensaoPelaTurmma.escolaId)), isNull(suspensaoPelaTurmma.retomadaEm)))
+      .where(and(isNull(suspensaoPelaTurmma.escolaId), isNull(suspensaoPelaTurmma.retomadaEm)))
```

```mutacao
arquivo: apps/api/src/operacao/funcoes/suspensao-pela-turmma.repository.ts
teste: apps/api/test/operacao-funcoes.int.test.ts › as sete funções na ordem do catálogo
-      .where(and(or(eq(suspensaoPelaTurmma.escolaId, escolaId), isNull(suspensaoPelaTurmma.escolaId)), isNull(suspensaoPelaTurmma.retomadaEm)))
+      .where(and(eq(suspensaoPelaTurmma.escolaId, escolaId), isNull(suspensaoPelaTurmma.retomadaEm)))
```

```mutacao
arquivo: apps/api/src/operacao/funcoes/suspensao-pela-turmma.repository.ts
teste: apps/api/test/operacao-funcoes.int.test.ts › o id da suspensão que a auditoria guarda é um UUID
-      .where(and(or(eq(suspensaoPelaTurmma.escolaId, escolaId), isNull(suspensaoPelaTurmma.escolaId)), isNull(suspensaoPelaTurmma.retomadaEm)))
+      .where(or(eq(suspensaoPelaTurmma.escolaId, escolaId), isNull(suspensaoPelaTurmma.escolaId)))
```

```mutacao
arquivo: apps/api/src/operacao/funcoes/suspensao-pela-turmma.repository.ts
teste: apps/api/test/operacao-funcoes.int.test.ts › as sete funções na ordem do catálogo
-    return linhas.map((linha) => ({ funcao: linha.funcao, motivo: linha.motivo, suspensaPor: linha.suspensaPor, suspensaEm: linha.suspensaEm, emTodas: linha.escolaId === null }))
+    return linhas.map((linha) => ({ funcao: linha.funcao, motivo: linha.motivo, suspensaPor: linha.suspensaPor, suspensaEm: linha.suspensaEm, emTodas: false }))
```

```mutacao
arquivo: packages/core/src/auditoria/autor-para-a-escola.ts
teste: packages/core/src/auditoria/autor-para-a-escola.test.ts › o registro de operador sai com "Turmma"
falha: expect(lido).toEqual({ autorUsuarioId: null, autorOperador: 'Turmma' })
-  return { autorUsuarioId: autor.autorUsuarioId, autorOperador: autor.autorOperador === null ? null : AUTOR_DA_TURMMA }
+  return { autorUsuarioId: autor.autorUsuarioId, autorOperador: autor.autorOperador }
```

```mutacao
arquivo: packages/core/src/auditoria/autor-para-a-escola.ts
teste: packages/core/src/auditoria/autor-para-a-escola.test.ts › o registro de pessoa da escola passa como está
-  return { autorUsuarioId: autor.autorUsuarioId, autorOperador: autor.autorOperador === null ? null : AUTOR_DA_TURMMA }
+  return { autorUsuarioId: autor.autorUsuarioId, autorOperador: AUTOR_DA_TURMMA }
```

```mutacao
arquivo: packages/core/src/auditoria/auditoria.repository.ts
teste: apps/api/test/operacao-funcoes.int.test.ts › a coordenação lê a auditoria da escola
falha: expect(daTurmma.map((registro) => [registro.acao, registro.autorOperador, registro.autorUsuarioId])).toEqual([
-    return registros.map((registro) => ({ ...registro, ...autorParaAEscola(registro) }))
+    return registros
```

```mutacao
arquivo: apps/api/src/operacao/funcoes/suspensao-pela-turmma.repository.ts
teste: apps/api/test/operacao-funcoes.int.test.ts › suspender × suspender na mesma escola
-      .onConflictDoNothing({ target: [suspensaoPelaTurmma.funcao, suspensaoPelaTurmma.escolaId], where: sql`retomada_em is null` })
```

```mutacao
arquivo: packages/shared/src/operacao/funcoes.ts
teste: packages/shared/src/operacao/funcoes.test.ts › a suspensão da Turmma leva o apelido do operador
falha: expect(suspensaoDaTurmmaSchema.safeParse(invalido).success, JSON.stringify(invalido)).toBe(false)
-export const suspensaoDaTurmmaSchema = z.strictObject({ suspensaEm: z.iso.datetime(), motivo: z.enum(MOTIVOS_DA_TURMMA), suspensaPor: z.string().regex(FORMATO_OPERADOR) })
+export const suspensaoDaTurmmaSchema = z.strictObject({ suspensaEm: z.iso.datetime(), motivo: z.enum(MOTIVOS_DA_TURMMA), suspensaPor: z.string() })
```

```mutacao
arquivo: packages/shared/src/operacao/funcoes.ts
teste: packages/shared/src/operacao/funcoes.test.ts › a função da escola leva as três origens
falha: expect(funcaoDaEscolaNaOperacaoSchema.safeParse(invalido).success, JSON.stringify(invalido)).toBe(false)
-export const funcaoDaOperacaoSchema = z.strictObject({ chave: chaveDeFuncaoSchema, nome: z.string().min(1), emTodas: suspensaoDaTurmmaSchema.nullable() })
+export const funcaoDaOperacaoSchema = z.strictObject({ chave: chaveDeFuncaoSchema, nome: z.string(), emTodas: suspensaoDaTurmmaSchema.nullable() })
```

```mutacao
arquivo: packages/shared/src/operacao/funcoes.ts
teste: packages/shared/src/operacao/funcoes.test.ts › a lista em todas
falha: expect(funcoesDaOperacaoResponseSchema.safeParse({ funcoes: todas.slice(1) }).success).toBe(false)
-export const funcoesDaOperacaoResponseSchema = z.strictObject({ funcoes: z.array(funcaoDaOperacaoSchema).length(CHAVES_DE_FUNCAO.length) })
+export const funcoesDaOperacaoResponseSchema = z.strictObject({ funcoes: z.array(funcaoDaOperacaoSchema) })
```

```mutacao
arquivo: packages/shared/src/operacao/funcoes.ts
teste: packages/shared/src/operacao/funcoes.test.ts › a lista da escola tem exatamente as sete funções
falha: expect(funcoesDaEscolaNaOperacaoResponseSchema.safeParse({ funcoes: todas.slice(1) }).success).toBe(false)
-export const funcoesDaEscolaNaOperacaoResponseSchema = z.strictObject({ funcoes: z.array(funcaoDaEscolaNaOperacaoSchema).length(CHAVES_DE_FUNCAO.length) })
+export const funcoesDaEscolaNaOperacaoResponseSchema = z.strictObject({ funcoes: z.array(funcaoDaEscolaNaOperacaoSchema) })
```

```mutacao
arquivo: apps/api/src/operacao/funcoes/suspensao-pela-turmma.repository.ts
teste: apps/api/test/operacao-funcoes.int.test.ts › a suspensão com a data do banco adiantada
-      .set({ retomadaPor: dados.retomadaPor, retomadaEm: sql`greatest(now(), ${suspensaoPelaTurmma.suspensaEm})` })
+      .set({ retomadaPor: dados.retomadaPor, retomadaEm: sql`now()` })
```

```mutacao
arquivo: apps/api/src/operacao/funcoes/funcoes.controller.ts
teste: apps/api/test/operacao-funcoes.int.test.ts › corpo com autor, escola ou qualquer campo a mais
-    @Body(new ZodValidationPipe(suspenderPelaTurmmaRequestSchema)) pedido: SuspenderPelaTurmmaRequest,
+    @Body() pedido: SuspenderPelaTurmmaRequest,
```

```mutacao
arquivo: apps/api/src/operacao/funcoes/funcoes.controller.ts
teste: apps/api/test/operacao-funcoes.int.test.ts › chave fora do catálogo
-    @Param('chave', pipeDaChave) chave: ChaveDeFuncao,
+    @Param('chave') chave: ChaveDeFuncao,
     @Body(new ZodValidationPipe(suspenderPelaTurmmaRequestSchema)) pedido: SuspenderPelaTurmmaRequest,
```

```mutacao
arquivo: apps/api/src/operacao/funcoes/funcoes.controller.ts
teste: apps/api/test/operacao-funcoes.int.test.ts › escola que não existe, ou id que não é UUID
-  funcoesDaEscola(@Param('id', IdPipe) escolaId: string): Promise<FuncoesDaEscolaNaOperacaoResponse> {
+  funcoesDaEscola(@Param('id') escolaId: string): Promise<FuncoesDaEscolaNaOperacaoResponse> {
```

```mutacao
arquivo: apps/api/src/operacao/funcoes/funcoes.controller.ts
teste: apps/api/test/operacao-funcoes.int.test.ts › escola que não existe, ou id que não é UUID
 suspender(
-    @Param('id', IdPipe) escolaId: string,
+    @Param('id') escolaId: string,
```

```mutacao
arquivo: apps/api/src/operacao/funcoes/funcoes.controller.ts
teste: apps/api/test/operacao-funcoes.int.test.ts › escola que não existe, ou id que não é UUID
 retomar(
-    @Param('id', IdPipe) escolaId: string,
+    @Param('id') escolaId: string,
```

```mutacao
arquivo: apps/api/src/operacao/funcoes/funcoes.controller.ts
teste: apps/api/test/operacao-funcoes.int.test.ts › corpo com autor, escola ou qualquer campo a mais
-    @Body(new ZodValidationPipe(operadorEmptyBodyRequestSchema.default({}))) _corpo: OperadorEmptyBodyRequest,
+    @Body() _corpo: OperadorEmptyBodyRequest,
```

```mutacao
arquivo: apps/api/src/operacao/funcoes/funcoes.service.ts
teste: apps/api/test/operacao-funcoes.int.test.ts › suspender: a confirmação que falha desfaz a linha e a auditoria
-          if (suspensaoId !== undefined) await registro.save(tx, 'funcao.suspensa_pela_turmma', { entidadeId: suspensaoId, depois: { funcao: chave, motivo, emTodas: false }, autorOperador })
+          if (suspensaoId !== undefined) await registro.save(this.banco, 'funcao.suspensa_pela_turmma', { entidadeId: suspensaoId, depois: { funcao: chave, motivo, emTodas: false }, autorOperador })
```

```mutacao
arquivo: apps/api/src/operacao/funcoes/funcoes.service.ts
teste: apps/api/test/operacao-funcoes.int.test.ts › retomar: a confirmação que falha desfaz a retomada e a auditoria
-        await registro.save(tx, 'funcao.retomada_pela_turmma', {
+        await registro.save(this.banco, 'funcao.retomada_pela_turmma', {
```

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| privacy-guardian (1ª) | `autorParaAEscola` troca também o autor `'rotina'` (`AUTOR_DA_ROTINA`) por "Turmma"; a escola não distingue ato automático de ato da equipe, o que pesa na pergunta "quem fez" (regra 70, item 6) | Muda comportamento e a techspec §5, Suspensão, item 5, diz "`autor_operador` vira "Turmma"": decisão de desenho, não correção barata. `TODO.md`, junto da nota do dossiê da F12, que lê por `autorParaAEscola`: decidir lá se `rotina` passa como está, com um caso no `autor-para-a-escola.test.ts` |
| privacy-guardian (1ª) | Guarda estática: nenhum `select` de `auditoria.autorOperador` fora do `AuditoriaRepository` | F12 (a primeira rota ou exportação da auditoria pela escola); `TODO.md`, na mesma nota |
| privacy-guardian (1ª) | `RegistroAuditado.autorOperador` passou a `'Turmma' \| null`; a Operação, se ler o apelido, precisa de outro tipo e de outro método | Hoje `listDaEscola` não tem chamador em produção; fica para quando a Operação ler a auditoria (`TODO.md`, na mesma nota) |
| infra-guardian (1ª) | Índice parcial por `escola_id` com `where retomada_em is null`, medido com `EXPLAIN`, se `vigentesDaEscola` rodar por pedido | Tabela de poucas linhas; `TODO.md`: reabrir quando a checagem da suspensão passar a ler isto por pedido |
| tenancy-guardian (1ª) | Registrar na retro que a Operação é exceção declarada à contagem de `@Unscoped` por módulo (regra 10, item 9) | Retro da funcionalidade (Arquiteto); nenhuma mudança de código |
| tenancy-guardian (1ª) | Quando a 4.0 gravar a linha "em todas", o caso de `retomar` pela rota da escola deve seguir provando que ela nunca fecha a linha nula | Tarefa 4.0 |
| conformidade-reviewer (1ª) | Ao auditar a 6.0, conferir que suspender `correcao_de_objetiva` não descarta nem publica entrega ou lote pendente sozinho | Tarefa 6.0 ("aprovar × suspender") |
| revisor-geral (1ª) | Trocar o `flatMap(… ? [s] : []).find(…)` por um type guard dentro do `find` | Recusada: só estilo, e o bloco de mutação da linha cita o texto de hoje; o `flatMap` estreita o tipo e lê-se |
| revisor-geral (1ª) | Fazer o `GET` ler as três origens dentro de uma transação | Recusada: muda o comportamento da leitura sem ganho (o `infra-guardian` confirma que não há risco de dado); o docblock do item 9 registra |
| test-engineer (1ª) | Bloco só de um lado para o ternário do `pelaCoordenacao` | Recusada: o outro lado quebra com `TypeError` e deixa tudo vermelho; nenhum caso novo a provar |
| test-engineer (1ª) | O primeiro caso do arquivo depende da ordem dos casos | Hoje protegido pelo `expect(ligada).toBe(false)`, que falha alto; isolar em `describe` próprio se a suíte vier a ser embaralhada |
| test-engineer (2ª) | Os dois casos de transação criam e apagam um gatilho de restrição na tabela compartilhada `suspensao_pela_turmma` (lock exclusivo por um instante): comentar que é aceito, ou mover os casos para arquivo próprio se aparecer lentidão na esteira | Não aplicada: a recomendação só entra em ordem uma vez por documento e esta vem de quem aprovou; o gatilho é filtrado pela `escola_id` de A e removido no `finally`. Reabrir se a esteira mostrar lentidão |
| test-engineer (2ª) | Os dois casos de transação só conferem o 500; poderiam conferir que o corpo do erro é o genérico, sem a mensagem `falha injetada na confirmação` (regra 20, item 11) | Não aplicada, pelo mesmo motivo; o erro tipado curto já é guardado por `apps/api/test/error.int.test.ts` e pela guarda `erro-tipado` |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-12-17 02:58:56 | 2026-12-17 02:59:36 | `infra-guardian` | 1 | APROVADO | a87781080190dd2c2 |
| 2026-12-17 02:58:40 | 2026-12-17 02:59:37 | `tenancy-guardian` | 1 | APROVADO | a341e127c5ede8bed |
| 2026-12-17 02:58:47 | 2026-12-17 02:59:40 | `conformidade-reviewer` | 1 | APROVADO | a1b7e89e9a92641e0 |
| 2026-12-17 02:58:44 | 2026-12-17 03:00:09 | `privacy-guardian` | 1 | APROVADO | a63b436e57c525ccb |
| 2026-12-17 02:58:53 | 2026-12-17 03:00:16 | `revisor-geral` | 1 | APROVADO | a96c2182a79d6f858 |
| 2026-12-17 02:58:50 | 2026-12-17 03:01:56 | `test-engineer` | 1 | REPROVADO | a3439c24ff55b23f3 |
| 2026-12-17 03:22:45 | 2026-12-17 03:23:10 | `revisor-geral` | 2 | APROVADO | a922a54756bb6354a |
| 2026-12-17 03:22:39 | 2026-12-17 03:23:31 | `test-engineer` | 2 | APROVADO | ad2f6e5b3a5bac23d |
