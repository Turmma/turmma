# Tarefa 4.0 — "Corrigir de novo" recorrige o lote pelo gabarito efetivo

**Funcionalidade:** correcao-e-atencao · **Depende de:** 2.0, 3.0
**Subagentes obrigatórios:** `tenancy-guardian`, `conformidade-reviewer`, `infra-guardian`
**Porte:** grande

## Objetivo

Com um `gabarito_corrigido` na questão, o `encerrar` ("Corrigir de novo") recalcula o pendente no lugar, ou dá ao aprovado
um pendente com `substitui_id`; o aluno lê o aprovado, pelo gabarito gravado nele.

## Contexto necessário

- `techspec.md` §1, §5.2, §5.4, §5.7 (`gabaritoDoLote`, `gabaritoEfetivo`), §7c
- `prd.md` RF2, §7
- `packages/core/src/atividade/encerramento.ts` (`corrigirLote`; `:119`, o histórico) e
  `correcao-de-objetiva.repository.ts:114` (`historicoAprovado`)
- `apps/api/src/atividade/correcao/correcao.service.ts:182` (o histórico na abertura do destaque)
- `minha-atividade.service.ts` (lê o gabarito do artefato)
- O efetivo é por questão do artefato original: a adaptada lê o do `origem_id`

## Subtarefas

- [ ] 4.1 — `gabaritoEfetivo` e `gabaritoDoLote` (nulo, o do artefato); todo lote novo grava o `gabarito`
- [ ] 4.2 — `corrigirLote` pela §5.2: vigente no efetivo, nada; função suspensa, nada; pendente desatualizado travado,
  recalculado no lugar (aberturas perdidas, `substitui_id` mantido); aprovado desatualizado sem pendente ganha o
  substituto; o papel corrige pela numeração original
- [ ] 4.3 — `historicoAprovado` com `excetoAplicacao` e o corte do instante, no cálculo e na abertura do destaque
- [ ] 4.4 — `gabaritoDesatualizado` no `GET …/correcao` e na lista da turma; `meu-diagnostico` pelo `gabaritoDoLote`
- [ ] 4.5 — Testes; por SQL o `gabarito_corrigido` (rota na 6.0) e, no histórico, o `substituida` com o substituto `aprovada`

## Arquivos previstos

| Arquivo | Novo ou alterado |
|---|---|
| `packages/core/src/atividade/encerramento.ts` | alterado |
| `packages/core/src/atividade/correcao-de-objetiva.repository.ts` | alterado |
| `packages/core/src/atividade/gabarito.ts`, `packages/core/src/atividade/gabarito.repository.ts`, `packages/core/src/atividade/gabarito.test.ts` | novo |
| `packages/core/src/index.ts` | alterado |
| `apps/api/src/atividade/correcao/correcao.service.ts`, `apps/api/src/atividade/correcao/correcao.repository.ts` | alterado |
| `apps/api/src/atividade/atividade-aplicada/atividade-aplicada.repository.ts` | alterado |
| `apps/api/src/atividade/minha-atividade/minha-atividade.service.ts` | alterado |
| `apps/api/src/atividade/correcao/recorrecao.int.test.ts`, `apps/api/test/atividade.fixture.ts` | novo, alterado |
| `apps/api/src/atividade/atividade-aplicada/atividade-aplicada.service.ts`, `apps/api/src/atividade/minha-atividade/minha-atividade.repository.ts` | alterado (o `gabaritoDesatualizado` na lista; o `gabarito` do lote no diagnóstico do aluno) |
| `apps/api/src/atividade/atividade-isolamento.int.test.ts`, `apps/api/src/atividade/prova-no-papel/encerrar-no-papel.int.test.ts`, `apps/api/src/atividade/correcao/correcao.int.test.ts` | alterado (o repository ganhou `lotesVigentes` e o corte do histórico; o campo novo na correção; o `expect` que sempre passava) |
| `docs/mvp-contratos.md`, `TODO.md` | alterado (a frase "um lote não rejeitado por aplicação"; a linha do `expect` da 3.0 marcada) |

## Testes que provam a regra

`cenarios.md` §1 RF2 (as linhas "Lote aprovado…", "Lote pendente…", "Prova no papel…", "O encerrar repetido…",
"Rejeitar o recorrigido…", "O histórico…", "Lote de antes da F6d…", a parte "retomada" de "Função suspensa…"); §3
"Correção × aprovar", "Rejeitar × corrigir de novo".

| Cenário | Tipo | O que prova | O que distingue | Caso |
|---|---|---|---|---|
| aprovado desatualizado | integração | nasce um pendente com `substitui_id`; o aluno e o desempenho leem o aprovado | o lote em B, o efetivo em C, o pendente presente | `recorrecao.int.test.ts › o aprovado desatualizado ganha um pendente com `substitui_id`, e o aluno e o desempenho continuam lendo o aprovado, no gabarito dele` |
| pendente desatualizado | integração | o mesmo lote recalculado; a leitura anterior não aprova (`CONFLITO`) | um aluno cujo acerto muda; a coluna `gabarito` conferida; a abertura do destaque perdida; `corrigida_em` anda e o id da correção é o mesmo | `recorrecao.int.test.ts › o pendente desatualizado é recalculado no lugar: o mesmo lote, o `gabarito` novo, as aberturas perdidas, e a leitura anterior não aprova (`CONFLITO`)` |
| papel com 2 versões | integração | pelo gatilho `encerrar_papel`, quem marcou a nova na versão 2 passa a acertar | a versão 2 com a ordem trocada | `recorrecao.int.test.ts › a prova no papel de duas versões é corrigida pela numeração original: quem marcou a alternativa nova, na versão 2, passa a acertar, pelo gatilho `encerrar_papel`` |
| encerrar repetido no efetivo | integração | nada é escrito (nem `corrigida_em`); depois de aprovado, o aluno lê o gabarito do lote | o lote já no efetivo e o artefato com outro gabarito | `recorrecao.int.test.ts › o encerrar repetido, com o lote já no efetivo e o artefato em outro gabarito, não escreve nada` |
| rejeitado | integração | o aprovado vale; `gabaritoDesatualizado` verdadeiro, também na lista; o `encerrar` cria outro recorrigido; a lista traz a aplicação sem lote e a sem correção do gabarito | o artefato em B e o lote em C; a mesma atividade ainda sem lote | `recorrecao.int.test.ts › rejeitar o recorrigido deixa o aprovado valendo, com `gabaritoDesatualizado` verdadeiro na correção e na lista, e o `encerrar` cria outro recorrigido sobre o aprovado` |
| histórico: cálculo e abertura | integração | mesmo número; sem a própria aplicação; o instante do lote, também no recalculado no lugar | os casos A a G (substituído antes e depois do corte, rejeitado, cadeia de duas trocas, o corte exato); a Bia, que tem histórico só depois do lote | `recorrecao.int.test.ts › o repository lê o lote aprovado **naquele instante**…`; `… › o `fora_do_historico` do recorrigido não conta a aplicação dele mesma, e a abertura do destaque mostra o mesmo histórico`; `… › o pendente recalculado no lugar lê o histórico de quando o lote nasceu: a atividade aprovada depois não entra` |
| lote de antes da F6d | integração | lê o gabarito do artefato | `gabarito` nulo e um efetivo diferente | `recorrecao.int.test.ts › o lote de antes da F6d (`gabarito` nulo) lê o gabarito do artefato, mesmo com o efetivo diferente, e o `encerrar` o recorrige` |
| suspensa, depois retomada | integração | suspensa, nada; retomada, `encerrar` recorrige | o efetivo difere nas duas | `recorrecao.int.test.ts › com a função suspensa o gabarito corrigido não recorrige nada; retomada a função, o `encerrar` recorrige` |
| a adaptada | integração | o lote da adaptada nasce no efetivo do original, e a lista dela pede "Corrigir de novo" depois de outra correção | o original com registro e a adaptada sem nenhum | `recorrecao.int.test.ts › a versão adaptada aplicada lê o gabarito corrigido do original: o lote dela nasce no efetivo` |
| unidade do efetivo | unidade | o último registro por questão; a adaptada lê o do original | dois registros da mesma questão | `packages/core/src/atividade/gabarito.test.ts` (os dez casos: `o gabarito efetivo`, `o gabarito do lote`, `gabaritoDesatualizado`) |
| isolamento do `gabarito.repository` | integração | ids da B: vazio; o gabarito de uma aplicação é o do artefato dela | escola e ano trocados, cada um; duas atividades da A, cada uma com registro | `recorrecao.int.test.ts › o `gabarito.repository` lê o gabarito do artefato da aplicação no contexto da dona, e nada com os ids de outra escola, com a escola trocada ou com o ano trocado` |
| isolamento de `lotesVigentes` e de `recalcularLote` | integração | cada um acha e recalcula só o lote da aplicação pedida, no contexto da dona | escola e ano trocados; aplicação, id e estado errados; só pendente, só aprovado | `recorrecao.int.test.ts › `lotesVigentes` acha o pendente e o aprovado **da aplicação pedida**, e nada com a escola trocada ou o ano trocado`; `… › `recalcularLote` só recalcula o pendente da aplicação pedida, no contexto da dona: escola, ano, aplicação, id e estado errados lançam, e nada muda`; `… › recalcular o pendente de uma atividade não mexe no lote nem nas correções de outra atividade da mesma turma, com os mesmos alunos`; `… › aprovar o lote de outra escola e aprovar um id que não existe respondem igual, `NAO_ENCONTRADO`, e o lote da outra escola segue pendente` |
| correção × aprovar | integração | as duas ordens da §3, sem deadlock; a aprovação de uma atividade não segura a outra | `WriteBlockTrigger` em `validacao_do_lote`; `esperarNaFilaOuTerminar` na trava da aplicação | `recorrecao.int.test.ts › correção × aprovar: a aprovação segura o pendente; a correção espera, acha o aprovado desatualizado e cria o recorrigido`; `… › aprovar × correção: a correção segura o pendente e o recalcula; a aprovação, que leu o lote de antes, responde `CONFLITO` e o lote segue pendente`; `… › a aprovação de uma atividade não segura o `encerrar` de outra da mesma escola…` |
| rejeitar × corrigir de novo | integração | outro recorrigido sobre o aprovado; o rejeitado fica | a rejeição segura o pendente numa transação aberta | `recorrecao.int.test.ts › rejeitar × corrigir de novo: a rejeição segura o pendente; a correção cria outro recorrigido sobre o aprovado, e o rejeitado fica rejeitado` |
| sem ano em curso no `encerrar` | integração | `NAO_ENCONTRADO`, nada gravado | o efetivo difere | `recorrecao.int.test.ts › a escola sem ano letivo em curso: o `encerrar` é `NAO_ENCONTRADO`, mesmo com o efetivo diferente, e nada se grava` |
| `EXPLAIN` do histórico | integração | a correção lida por `correcao_aluno_idx` e nenhuma tabela da consulta varrida, com 4000 lotes | o volume da escola, o `substituto` presente no plano | `recorrecao.int.test.ts › a consulta do histórico lê a correção pelo índice do aluno e nunca varre `entrega`, `correcao`, a aplicação nem o artefato, com o volume da escola` |
| o que a 3.0 deixou (`TODO.md`) | integração | sem a asserção que sempre passava | `lote.destaques` vazio e o Davi em `outras`, com `toMatchObject` | `correcao.int.test.ts › o destaque não compara o aluno com a turma (D88)`: o `expect(davi).not.toHaveProperty('motivos')` saiu |

## Como testar

- Base: `correcao.int.test.ts › destaque pelo histórico do próprio aluno`
- Fixture nova `corrigirGabaritoNoBanco(escola, artefatoId, questao, alternativa)` em `atividade.fixture.ts`
- Travas: `esperarNaTrava` (`apps/api/test/write-block-trigger.ts`)
- Papel: `apps/api/src/atividade/prova-no-papel/encerrar-no-papel.int.test.ts`
- Sem ano: `segunda-chamada.int.test.ts:415`
- `npx vitest run --project integracao apps/api/src/atividade/correcao/recorrecao.int.test.ts`

## Autoconferência

As treze perguntas do modelo (`.claude/skills/criar-tasks/task-template.md`), respondidas por escrito no plano antes de codar.

1. **Mutação de cada cláusula:** cada condição de `where`, `if`, ternário e `??` que o diff acrescenta tem bloco em "Mutações" (a lista do `--faltando` foi fechada linha a linha: o que sobra tem motivo escrito lá, com a crase do termo). Entram também as linhas sem condição que protegem: o argumento `[]` de `gabaritoEfetivo`, o `new Date(0)` do corte, o `excetoAplicacaoId`, a coluna `gabarito` do lote, o `.for('key share')` do `lockLote` e a linha do `lockLote` que devolve `undefined`.
2. **Texto na tela:** a tarefa não tem tela e nenhum texto novo ou removido em `apps/web/src`; `grep -rln gabaritoDesatualizado e2e apps/web/src` não acha nada (o campo é da API; o botão "Corrigir de novo" é da 10.3).
3. **"O que distingue" está no teste:** cada linha da tabela tem o segundo dado que torna a cláusula observável (o aluno que muda de acerto, o lote em B e o efetivo em C, a aplicação irmã com os mesmos alunos, o `gabarito` nulo, a atividade sem lote ao lado da recorrigida, o aprovado exatamente no instante do corte).
4. **Checagem anterior que responde antes da regra:** o `encerrar` passa pelo `lock` da aplicação, pela suspensão e pelas respostas antes de chegar ao `corrigirLote`; cada caso cria a condição (a aplicação respondida, o registro em `gabarito_corrigido` por SQL, o lote semeado, a suspensão e a retomada) e o `NAO_ENCONTRADO` sem ano em curso só vem do `requireAnoEmCurso`, com um efetivo que difere (senão nada seria escrito de qualquer jeito).
5. **A asserção olha o resultado:** os casos leem `entrega` e `correcao` depois da chamada (estados, `gabarito`, `substitui_id`, `corrigida_em`, ids das linhas) e a resposta que o aluno e a professora recebem, e a ausência (nada escrito, o aprovado intacto) é provada contra o dado que existia antes. O `EXPLAIN` roda o `.toSQL()` de `consultaDoHistorico`, a mesma consulta que o `historicoAprovado` executa, com o volume da escola numa transação desfeita.
6. **Guarda nova:** nenhuma.
7. **Comentários e docs:** conferi os docblocks de `corrigirLote`, `lotesVigentes`, `recalcularLote`, `historicoAprovado`, `lockLote` e do `GabaritoRepository` contra o código; a frase "um lote não rejeitado por aplicação" de `docs/mvp-contratos.md` deixou de ser verdade (o pendente e o aprovado coexistem) e foi trocada.
8. **Divergência:** nenhuma. Uma mudança **fora do plano**, que a spec pede (a ordem de travas da seção 5.2 é aplicação, depois lote) e que o código da F6 não seguia: o `lockLote` da aprovação trava o lote e só depois chega à aplicação (a FK da `validacao_do_lote` toma `KEY SHARE`), e agora que o `encerrar` espera o lote com a aplicação já travada, as duas se prendem (`40P01`, achado pelo caso "correção × aprovar", que viu um 500). O `lockLote` passou a travar a aplicação (`for key share`) antes do lote. Está dito aqui e no relatório, para o `infra-guardian` e o `tenancy-guardian` verem.
9. **Peças que já existem:** `loteDaTela`, `corrigirTentativa`, `destaquesDaTentativa`, `semearLote`, `WriteBlockTrigger` e `aguardar` foram reaproveitados; `gabarito.ts` e `gabarito.repository.ts` são novos porque o `core` não tinha o gabarito efetivo.
10. **Concorrência:** três corridas por ordem forçada (`WriteBlockTrigger` no `validacao_do_lote` e no `update` da correção, e a transação aberta que rejeita), mais o caso que prova que a aprovação de uma atividade não segura o `encerrar` de outra. `Promise.all` não é usado. O padrão de espera não contém o texto que o bloco tira, e a espera termina quando a chamada acaba (`esperarNaFilaOuTerminar`), de modo que, com a mutação, o vermelho vem da asserção do estado e não do `aguardar`. O `pg_stat_activity.query` corta a consulta em 1024 bytes: o padrão da trava da aplicação é o começo da consulta, e não o `for update` do fim.
11. **Isolamento e coluna "Caso":** o isolamento tem caso para cada repository novo ou alterado (`gabarito.repository`, `lotesVigentes`, `recalcularLote`), com os ids da B no contexto da A, a escola trocada e o ano trocado, cada um; e a rota `aprovar-lote` responde igual para o lote de outra escola e para o id que não existe. A coluna "Caso" tem o título de cada caso, e conferi cada um abrindo o caso.
12. **Guardiões e índice de achados:** li o `achados/indice.md`: a 1.0 e a 2.0 deixaram o comentário do índice único, o caso do ano da FK e o `EXPLAIN` da correção, e nada disso muda aqui. `tenancy-guardian`: o escopo vem do contexto em `GabaritoRepository`, `lotesVigentes`, `recalcularLote` e `lockLote`, e há o caso das três trocas. `conformidade-reviewer`: o recorrigido nasce pendente e o aluno lê o aprovado até a aprovação humana (5.0); nenhum campo guarda texto sobre aluno. `infra-guardian`: a ordem das travas, o `EXPLAIN` com volume, o `statement_timeout` de 2 s que corta quem espera, e nenhuma chamada demorada nova no request.
13. **Medida:** a tarefa não traz número de spec que dependa de medida; o `EXPLAIN` com 4000 lotes e 4000 correções (a escola grande) é o que sustenta o histórico.

## Fora do escopo desta tarefa

Aprovar o recorrigido e o "depois de reaprovar" (5.0); a rota do gabarito (6.0); a explicação (9.0).

## Divergências resolvidas nesta tarefa

| Divergência | Motivo | Onde está na spec (`techspec.md` §, id do `cenarios.md`, documento da seção 11) |
|---|---|---|
| nenhuma | A única mudança fora do plano, a ordem de travas do `lockLote`, é a da própria spec (aplicação, depois lote) e está na Autoconferência, item 8 | `techspec.md` §5.2; `cenarios.md` §3, "Correção × aprovar" |

## Mutações

--faltando: 4 linhas (90 blocos; as 4 linhas que sobram têm o motivo abaixo)

Cada bloco sai de uma cláusula que o diff acrescenta e roda o caso que o nome diz. Os blocos trocam a **linha inteira**, deixando os termos irmãos como estavam, para o `--faltando` ver o termo que saiu. Os blocos de `encerramento.ts` provam o `corrigirLote` (vigente no efetivo, suspensa, o corte do histórico, `substitui_id`, a coluna `gabarito`); os de `correcao-de-objetiva.repository.ts`, o `lotesVigentes`, o `recalcularLote` e o `historicoAprovado` (cada termo do `where`, e o corte nos dois lados: `lt` contra `lte` com o lote aprovado no instante exato, o substituto antes e depois do corte); os de `gabarito.repository.ts`, o escopo (escola, ano, id da aplicação, o artefato da aplicação e o `origem_id` da adaptada) e a ordem, que é a de quem corrigiu primeiro; os de `gabarito.ts`, a unidade; os de `atividade-aplicada.repository.ts` e do serviço, o `gabaritoDesatualizado` da lista (o pendente, o aprovado, a adaptada, a aplicação sem lote e o lote sem correção); os de `correcao.service.ts`, o gabarito do lote na tela e o corte da abertura do destaque; os de `correcao.repository.ts`, a trava da aplicação antes do lote (`.for('key share')`, que sem ela deixa a corrida "correção × aprovar" em `40P01`) e o `id` da aplicação nessa trava (sem ele a aprovação de uma atividade seguraria o `encerrar` de qualquer outra da escola); os do aluno, o gabarito do lote que ele lê.

Sem bloco, com o motivo (cada termo em crase, como o `--faltando` o procura):

- `eq(atividadeAplicada.escolaId, requireEscolaId())` e `eq(atividadeAplicada.anoLetivoId, requireAnoEmCurso())`, na trava da aplicação do `lockLote`: a linha é achada pelo `id` do lote (UUID), que a FK composta já prende a uma escola e a um ano, e o lote já foi lido no escopo pelo `#lotes` uma linha acima; os dois termos repetem o escopo (regra 10, item 3) e nenhum dado distingue a trava com eles da trava sem eles. O isolamento de quem aprova está no caso "aprovar o lote de outra escola e aprovar um id que não existe respondem igual".
- `.for('share')`, no lote aprovado do `lotesVigentes`: é a ordem da seção 5.2 e o que a FK do recorrigido pediria; o único escritor concorrente do lote aprovado é a aprovação do recorrigido, que é a 5.0, e é lá que a corrida "Aprovar o recorrigido" prova a trava. Na 4.0 nenhum caso a distingue.
- `if (linha === undefined) throw new InvariantException('relógio do banco sem resposta')`, no `agora()`: um `select` sem `from` devolve sempre uma linha; o `if` é só o estreitamento do tipo (`noUncheckedIndexedAccess`).
- `notExists(` e o `.where(` da subconsulta do histórico só abrem a chamada: tirar um deles quebra a sintaxe, e o que a subconsulta decide tem bloco por termo (`eq(substituto.substituiId, entrega.id)`, o estado e a hora do substituto). `eq(substituto.escolaId, entrega.escolaId)`, `eq(substituto.turmaId, entrega.turmaId)` e `eq(substituto.atividadeAplicadaId, entrega.atividadeAplicadaId)` repetem o que a FK composta do `substitui_id` já fixa (um lote só substitui outro da mesma escola, turma e aplicação): nenhum dado os distingue, e ficam para a consulta casar o índice `entrega_turma_idx` (escola e turma); o `EXPLAIN` do histórico confere que o `substituto` não varre.
- `eq(correcao.escolaId, escolaId)` e `eq(correcao.anoLetivoId, anoLetivoId)`, no `update` das correções do `recalcularLote`: a linha é achada pelo `entregaId` e pelo `alunoId`, e o `UNIQUE (escola_id, entrega_id, aluno_id)` e a FK composta fazem os dois ids valerem só dentro da escola e do ano; o escopo do lote já foi provado pelo caso do `recalcularLote` com a escola e o ano trocados.
- `eq(artefato.escolaId, atividadeAplicada.escolaId)`, `eq(artefato.anoLetivoId, atividadeAplicada.anoLetivoId)`, `eq(gabaritoCorrigido.escolaId, artefato.escolaId)` e `eq(gabaritoCorrigido.anoLetivoId, artefato.anoLetivoId)`, nas junções do `registrosDaAplicacao`: as chaves são UUID e as FKs compostas (`aplicação → artefato`, `gabarito_corrigido_artefato_do_ano_da_escola_fk`) já fixam escola e ano de cada par; o escopo que importa, o da aplicação pedida, tem os blocos do `where`.
- **Mutação de teste (rodada 2, só local, desfeita):** no caso da prova no papel de duas versões, trocar `has(semMarca[0] ?? '')` por `has(daVersao2.aluno_id)` deixa o caso vermelho (`expected true to be false`): a asserção distingue quem tem linha de correção de quem não tem. O caso, rodado 15 vezes seguidas, passou nas 15 (antes falhava cerca de 1 vez em 3, pelo sorteio das versões).
- `new GabaritoRepository(banco)`, no `#build` (a ordem da rodada 1 troca o `this.banco` pelo `banco` que a chamada recebe): a única diferença é a leitura entrar na transação de `aprovarLote` e de `openDestaque`; nada escreve `gabarito_corrigido` dentro delas, e nenhum caso vê a diferença, de modo que a linha não tem bloco para ela (a que a troca por `[]` quebra tem).
- `if (originalIds.length === 0) return porOriginal`, no `registrosDosOriginais`: com a lista vazia o `inArray` do drizzle (0.45) escreve `false` e a consulta devolve vazio, o mesmo resultado; a guarda só poupa a ida ao banco.

Os casos que cada bloco cita não chamam a mutação pelo nome do caso inteiro: o nome é um trecho do título, sem caractere de expressão regular (o `-t` do Vitest o lê como expressão), conferido na corrida limpa de cada par.

```mutacao
arquivo: packages/core/src/atividade/encerramento.ts
teste: apps/api/src/atividade/correcao/recorrecao.int.test.ts › o encerrar repetido, com o lote já no efetivo
-if (vigente !== undefined && mesmoGabarito(gabaritoDoLote(vigente.gabarito, doArtefato), efetivo)) return
+if (vigente !== undefined && false) return
```

```mutacao
arquivo: packages/core/src/atividade/encerramento.ts
teste: apps/api/src/atividade/correcao/recorrecao.int.test.ts › o encerrar repetido, com o lote já no efetivo
-gabaritoDoLote(vigente.gabarito, doArtefato)
+gabaritoDoLote(null, doArtefato)
```

```mutacao
arquivo: packages/core/src/atividade/encerramento.ts
teste: apps/api/src/atividade/correcao/recorrecao.int.test.ts › o encerrar repetido, com o lote já no efetivo
-const vigente = pendente ?? aprovado
+const vigente = pendente
```

```mutacao
arquivo: packages/core/src/atividade/encerramento.ts
teste: apps/api/src/atividade/correcao/recorrecao.int.test.ts › com a função suspensa
-if (await suspensa()) return
 const respostas = await correcoes.respostasPorAluno(aplicacao.id)
```

```mutacao
arquivo: packages/core/src/atividade/encerramento.ts
teste: apps/api/src/atividade/correcao/recorrecao.int.test.ts › o pendente recalculado no lugar lê o histórico de quando o lote nasceu
-const antes = pendente?.criadaEm ?? (await correcoes.agora())
+const antes = await correcoes.agora()
```

```mutacao
arquivo: packages/core/src/atividade/encerramento.ts
teste: apps/api/src/atividade/correcao/recorrecao.int.test.ts › não conta a aplicação dele mesma
-const antes = pendente?.criadaEm ?? (await correcoes.agora())
+const antes = pendente?.criadaEm ?? new Date(0)
```

```mutacao
arquivo: packages/core/src/atividade/encerramento.ts
teste: apps/api/src/atividade/correcao/recorrecao.int.test.ts › o pendente recalculado no lugar lê o histórico de quando o lote nasceu
-{ antes, excetoAplicacaoId: aplicacao.id }
+{ antes: new Date(8.64e15), excetoAplicacaoId: aplicacao.id }
```

```mutacao
arquivo: packages/core/src/atividade/encerramento.ts
teste: apps/api/src/atividade/correcao/recorrecao.int.test.ts › não conta a aplicação dele mesma
-{ antes, excetoAplicacaoId: aplicacao.id }
+{ antes, excetoAplicacaoId: '00000000-0000-0000-0000-000000000000' }
```

```mutacao
arquivo: packages/core/src/atividade/encerramento.ts
teste: apps/api/src/atividade/correcao/recorrecao.int.test.ts › o pendente desatualizado é recalculado no lugar
-correcoes.recalcularLote(pendente.id, aplicacao.id, efetivo, novas)
+correcoes.recalcularLote(pendente.id, aplicacao.id, doArtefato, novas)
```

```mutacao
arquivo: packages/core/src/atividade/encerramento.ts
teste: apps/api/src/atividade/correcao/recorrecao.int.test.ts › o aprovado desatualizado ganha um pendente com
-{ gabarito: efetivo, ...(aprovado
+{ gabarito: doArtefato, ...(aprovado
```

```mutacao
arquivo: packages/core/src/atividade/encerramento.ts
teste: apps/api/src/atividade/correcao/recorrecao.int.test.ts › o aprovado desatualizado ganha um pendente com
-const questoesNoEfetivo = comOGabarito(questoes, efetivo)
+const questoesNoEfetivo = questoes
```

```mutacao
arquivo: packages/core/src/atividade/encerramento.ts
teste: apps/api/src/atividade/correcao/recorrecao.int.test.ts › o aprovado desatualizado ganha um pendente com
-gabaritoEfetivo(doArtefato, await new GabaritoRepository(tx).registrosDaAplicacao(aplicacao.id))
+gabaritoEfetivo(doArtefato, [])
```

```mutacao
arquivo: packages/core/src/atividade/encerramento.ts
teste: apps/api/src/atividade/correcao/recorrecao.int.test.ts › o aprovado desatualizado ganha um pendente com
-if (vigente !== undefined && mesmoGabarito(gabaritoDoLote(vigente.gabarito, doArtefato), efetivo)) return
+if (mesmoGabarito(gabaritoDoLote(vigente.gabarito, doArtefato), efetivo)) return
```

```mutacao
arquivo: packages/core/src/atividade/encerramento.ts
teste: apps/api/src/atividade/correcao/recorrecao.int.test.ts › o pendente desatualizado é recalculado no lugar
-if (pendente !== undefined) await correcoes.recalcularLote(pendente.id, aplicacao.id, efetivo, novas)
+if (false) await correcoes.recalcularLote(pendente.id, aplicacao.id, efetivo, novas)
```

```mutacao
arquivo: packages/core/src/atividade/encerramento.ts
teste: apps/api/src/atividade/correcao/recorrecao.int.test.ts › o aprovado desatualizado ganha um pendente com
-else await correcoes.createLote(aplicacao, novas, { gabarito: efetivo, ...(aprovado === undefined ? {} : { substituiId: aprovado.id }) })
+else await correcoes.createLote(aplicacao, novas, { gabarito: efetivo })
```

```mutacao
arquivo: packages/core/src/atividade/correcao-de-objetiva.repository.ts
teste: apps/api/src/atividade/correcao/recorrecao.int.test.ts › acha o pendente e o aprovado
-.where(and(this.#escopoDoLote(), eq(entrega.atividadeAplicadaId, atividadeAplicadaId), eq(entrega.estado, 'pendente')))
+.where(and(eq(entrega.atividadeAplicadaId, atividadeAplicadaId), eq(entrega.estado, 'pendente')))
```

```mutacao
arquivo: packages/core/src/atividade/correcao-de-objetiva.repository.ts
teste: apps/api/src/atividade/correcao/recorrecao.int.test.ts › acha o pendente e o aprovado
-.where(and(this.#escopoDoLote(), eq(entrega.atividadeAplicadaId, atividadeAplicadaId), eq(entrega.estado, 'pendente')))
+.where(and(this.#escopoDoLote(), eq(entrega.estado, 'pendente')))
```

```mutacao
arquivo: packages/core/src/atividade/correcao-de-objetiva.repository.ts
teste: apps/api/src/atividade/correcao/recorrecao.int.test.ts › acha o pendente e o aprovado
-eq(entrega.atividadeAplicadaId, atividadeAplicadaId), eq(entrega.estado, 'pendente')
+eq(entrega.atividadeAplicadaId, atividadeAplicadaId), eq(entrega.estado, 'rejeitada')
```

```mutacao
arquivo: packages/core/src/atividade/correcao-de-objetiva.repository.ts
teste: apps/api/src/atividade/correcao/recorrecao.int.test.ts › rejeitar × corrigir de novo
 .limit(1)
-.for('update')
```

```mutacao
arquivo: packages/core/src/atividade/correcao-de-objetiva.repository.ts
teste: apps/api/src/atividade/correcao/recorrecao.int.test.ts › acha o pendente e o aprovado
-.where(and(this.#escopoDoLote(), eq(entrega.atividadeAplicadaId, atividadeAplicadaId), eq(entrega.estado, 'aprovada')))
+.where(and(eq(entrega.atividadeAplicadaId, atividadeAplicadaId), eq(entrega.estado, 'aprovada')))
```

```mutacao
arquivo: packages/core/src/atividade/correcao-de-objetiva.repository.ts
teste: apps/api/src/atividade/correcao/recorrecao.int.test.ts › acha o pendente e o aprovado
-.where(and(this.#escopoDoLote(), eq(entrega.atividadeAplicadaId, atividadeAplicadaId), eq(entrega.estado, 'aprovada')))
+.where(and(this.#escopoDoLote(), eq(entrega.estado, 'aprovada')))
```

```mutacao
arquivo: packages/core/src/atividade/correcao-de-objetiva.repository.ts
teste: apps/api/src/atividade/correcao/recorrecao.int.test.ts › acha o pendente e o aprovado
-eq(entrega.atividadeAplicadaId, atividadeAplicadaId), eq(entrega.estado, 'aprovada')
+eq(entrega.atividadeAplicadaId, atividadeAplicadaId), eq(entrega.estado, 'rejeitada')
```

```mutacao
arquivo: packages/core/src/atividade/correcao-de-objetiva.repository.ts
teste: apps/api/src/atividade/correcao/recorrecao.int.test.ts › o pendente desatualizado é recalculado no lugar
-return { ...(pendente === undefined ? {} : { pendente }), ...(aprovado === undefined ? {} : { aprovado }) }
+return { ...(aprovado === undefined ? {} : { aprovado }) }
```

```mutacao
arquivo: packages/core/src/atividade/correcao-de-objetiva.repository.ts
teste: apps/api/src/atividade/correcao/recorrecao.int.test.ts › o repository lê o lote aprovado
-inArray(entrega.estado, ['aprovada', 'substituida']),
+inArray(entrega.estado, ['aprovada']),
```

```mutacao
arquivo: packages/core/src/atividade/correcao-de-objetiva.repository.ts
teste: apps/api/src/atividade/correcao/recorrecao.int.test.ts › o repository lê o lote aprovado
-inArray(entrega.estado, ['aprovada', 'substituida']),
+inArray(entrega.estado, ['substituida']),
```

```mutacao
arquivo: packages/core/src/atividade/correcao-de-objetiva.repository.ts
teste: apps/api/src/atividade/correcao/recorrecao.int.test.ts › o repository lê o lote aprovado
-lt(entrega.decididaEm, corte.antes),
+lte(entrega.decididaEm, corte.antes),
```

```mutacao
arquivo: packages/core/src/atividade/correcao-de-objetiva.repository.ts
teste: apps/api/src/atividade/correcao/recorrecao.int.test.ts › o repository lê o lote aprovado
-ne(correcao.atividadeAplicadaId, corte.excetoAplicacaoId),
+
```

```mutacao
arquivo: packages/core/src/atividade/correcao-de-objetiva.repository.ts
teste: apps/api/src/atividade/correcao/recorrecao.int.test.ts › o repository lê o lote aprovado
-eq(substituto.substituiId, entrega.id),
+
```

```mutacao
arquivo: packages/core/src/atividade/correcao-de-objetiva.repository.ts
teste: apps/api/src/atividade/correcao/recorrecao.int.test.ts › o repository lê o lote aprovado
-inArray(substituto.estado, ['aprovada', 'substituida']),
+inArray(substituto.estado, ['aprovada']),
```

```mutacao
arquivo: packages/core/src/atividade/correcao-de-objetiva.repository.ts
teste: apps/api/src/atividade/correcao/recorrecao.int.test.ts › o repository lê o lote aprovado
-lt(substituto.decididaEm, corte.antes),
+
```

```mutacao
arquivo: packages/core/src/atividade/correcao-de-objetiva.repository.ts
teste: apps/api/src/atividade/correcao/recorrecao.int.test.ts › não conta a aplicação dele mesma
-sql<Date>`now()`.mapWith(entrega.criadaEm)
+sql<Date>`now() - interval '1 day'`.mapWith(entrega.criadaEm)
```

```mutacao
arquivo: packages/core/src/atividade/correcao-de-objetiva.repository.ts
teste: apps/api/src/atividade/correcao/recorrecao.int.test.ts › só recalcula o pendente da aplicação pedida
-this.#escopoDoLote(), eq(entrega.id, entregaId), eq(entrega.atividadeAplicadaId, aplicacaoId), eq(entrega.estado, 'pendente')
+eq(entrega.id, entregaId), eq(entrega.atividadeAplicadaId, aplicacaoId), eq(entrega.estado, 'pendente')
```

```mutacao
arquivo: packages/core/src/atividade/correcao-de-objetiva.repository.ts
teste: apps/api/src/atividade/correcao/recorrecao.int.test.ts › só recalcula o pendente da aplicação pedida
-this.#escopoDoLote(), eq(entrega.id, entregaId), eq(entrega.atividadeAplicadaId, aplicacaoId), eq(entrega.estado, 'pendente')
+this.#escopoDoLote(), eq(entrega.atividadeAplicadaId, aplicacaoId), eq(entrega.estado, 'pendente')
```

```mutacao
arquivo: packages/core/src/atividade/correcao-de-objetiva.repository.ts
teste: apps/api/src/atividade/correcao/recorrecao.int.test.ts › só recalcula o pendente da aplicação pedida
-this.#escopoDoLote(), eq(entrega.id, entregaId), eq(entrega.atividadeAplicadaId, aplicacaoId), eq(entrega.estado, 'pendente')
+this.#escopoDoLote(), eq(entrega.id, entregaId), eq(entrega.estado, 'pendente')
```

```mutacao
arquivo: packages/core/src/atividade/correcao-de-objetiva.repository.ts
teste: apps/api/src/atividade/correcao/recorrecao.int.test.ts › só recalcula o pendente da aplicação pedida
-this.#escopoDoLote(), eq(entrega.id, entregaId), eq(entrega.atividadeAplicadaId, aplicacaoId), eq(entrega.estado, 'pendente')
+this.#escopoDoLote(), eq(entrega.id, entregaId), eq(entrega.atividadeAplicadaId, aplicacaoId)
```

```mutacao
arquivo: packages/core/src/atividade/correcao-de-objetiva.repository.ts
teste: apps/api/src/atividade/correcao/recorrecao.int.test.ts › só recalcula o pendente da aplicação pedida
-if (recalculados.length === 0) throw new InvariantException('lote pendente não recalculado')
+
```

```mutacao
arquivo: packages/core/src/atividade/correcao-de-objetiva.repository.ts
teste: apps/api/src/atividade/correcao/recorrecao.int.test.ts › o pendente desatualizado é recalculado no lugar
-destaqueAbertoEm: null, destaqueAbertoPor: null, corrigidaEm: sql`now()`
+destaqueAbertoPor: null, corrigidaEm: sql`now()`
```

```mutacao
arquivo: packages/core/src/atividade/correcao-de-objetiva.repository.ts
teste: apps/api/src/atividade/correcao/recorrecao.int.test.ts › o pendente desatualizado é recalculado no lugar
-destaqueAbertoEm: null, destaqueAbertoPor: null, corrigidaEm: sql`now()`
+destaqueAbertoEm: null, corrigidaEm: sql`now()`
```

```mutacao
arquivo: packages/core/src/atividade/correcao-de-objetiva.repository.ts
teste: apps/api/src/atividade/correcao/recorrecao.int.test.ts › o pendente desatualizado é recalculado no lugar
-destaqueAbertoEm: null, destaqueAbertoPor: null, corrigidaEm: sql`now()`
+destaqueAbertoEm: null, destaqueAbertoPor: null
```

```mutacao
arquivo: packages/core/src/atividade/correcao-de-objetiva.repository.ts
teste: apps/api/src/atividade/correcao/recorrecao.int.test.ts › a consulta do histórico lê a correção pelo índice do aluno
-inArray(correcao.alunoId, [...alunoIds]),
+
```

```mutacao
arquivo: packages/core/src/atividade/correcao-de-objetiva.repository.ts
teste: apps/api/src/atividade/correcao/recorrecao.int.test.ts › o aprovado desatualizado ganha um pendente com
-.values({ escolaId, anoLetivoId, turmaId: aplicacao.turmaId, funcao: 'correcao_de_objetiva', tipo: 'lote_de_correcao', atividadeAplicadaId: aplicacao.id, gabarito: [...extras.gabarito], substituiId: extras.substituiId ?? null })
+.values({ escolaId, anoLetivoId, turmaId: aplicacao.turmaId, funcao: 'correcao_de_objetiva', tipo: 'lote_de_correcao', atividadeAplicadaId: aplicacao.id, gabarito: null, substituiId: extras.substituiId ?? null })
```

```mutacao
arquivo: packages/core/src/atividade/correcao-de-objetiva.repository.ts
teste: apps/api/src/atividade/correcao/recorrecao.int.test.ts › o aprovado desatualizado ganha um pendente com
-.values({ escolaId, anoLetivoId, turmaId: aplicacao.turmaId, funcao: 'correcao_de_objetiva', tipo: 'lote_de_correcao', atividadeAplicadaId: aplicacao.id, gabarito: [...extras.gabarito], substituiId: extras.substituiId ?? null })
+.values({ escolaId, anoLetivoId, turmaId: aplicacao.turmaId, funcao: 'correcao_de_objetiva', tipo: 'lote_de_correcao', atividadeAplicadaId: aplicacao.id, gabarito: [...extras.gabarito], substituiId: null })
```

```mutacao
arquivo: packages/core/src/atividade/correcao-de-objetiva.repository.ts
teste: apps/api/src/atividade/correcao/recorrecao.int.test.ts › não mexe no lote nem nas correções de outra atividade
-.where(and(eq(correcao.escolaId, escolaId), eq(correcao.anoLetivoId, anoLetivoId), eq(correcao.entregaId, entregaId), eq(correcao.alunoId, alunoId)))
+.where(and(eq(correcao.escolaId, escolaId), eq(correcao.anoLetivoId, anoLetivoId), eq(correcao.alunoId, alunoId)))
```

```mutacao
arquivo: packages/core/src/atividade/correcao-de-objetiva.repository.ts
teste: apps/api/src/atividade/correcao/recorrecao.int.test.ts › o pendente desatualizado é recalculado no lugar
-.where(and(eq(correcao.escolaId, escolaId), eq(correcao.anoLetivoId, anoLetivoId), eq(correcao.entregaId, entregaId), eq(correcao.alunoId, alunoId)))
+.where(and(eq(correcao.escolaId, escolaId), eq(correcao.anoLetivoId, anoLetivoId), eq(correcao.entregaId, entregaId)))
```

```mutacao
arquivo: packages/core/src/atividade/correcao-de-objetiva.repository.ts
teste: apps/api/src/atividade/correcao/recorrecao.int.test.ts › acha o pendente e o aprovado
-.where(and(this.#escopoDoLote(), eq(entrega.atividadeAplicadaId, atividadeAplicadaId), eq(entrega.estado, 'pendente')))
+.where(and(this.#escopoDoLote(), eq(entrega.atividadeAplicadaId, atividadeAplicadaId)))
```

```mutacao
arquivo: packages/core/src/atividade/correcao-de-objetiva.repository.ts
teste: apps/api/src/atividade/correcao/recorrecao.int.test.ts › acha o pendente e o aprovado
-.where(and(this.#escopoDoLote(), eq(entrega.atividadeAplicadaId, atividadeAplicadaId), eq(entrega.estado, 'aprovada')))
+.where(and(this.#escopoDoLote(), eq(entrega.atividadeAplicadaId, atividadeAplicadaId)))
```

```mutacao
arquivo: packages/core/src/atividade/gabarito.repository.ts
teste: apps/api/src/atividade/correcao/recorrecao.int.test.ts › lê o gabarito do artefato da aplicação no contexto da dona
-eq(atividadeAplicada.escolaId, requireEscolaId()), eq(atividadeAplicada.anoLetivoId, requireAnoEmCurso()), eq(atividadeAplicada.id, atividadeAplicadaId)
+eq(atividadeAplicada.anoLetivoId, requireAnoEmCurso()), eq(atividadeAplicada.id, atividadeAplicadaId)
```

```mutacao
arquivo: packages/core/src/atividade/gabarito.repository.ts
teste: apps/api/src/atividade/correcao/recorrecao.int.test.ts › lê o gabarito do artefato da aplicação no contexto da dona
-eq(atividadeAplicada.escolaId, requireEscolaId()), eq(atividadeAplicada.anoLetivoId, requireAnoEmCurso()), eq(atividadeAplicada.id, atividadeAplicadaId)
+eq(atividadeAplicada.escolaId, requireEscolaId()), eq(atividadeAplicada.id, atividadeAplicadaId)
```

```mutacao
arquivo: packages/core/src/atividade/gabarito.repository.ts
teste: apps/api/src/atividade/correcao/recorrecao.int.test.ts › lê o gabarito do artefato da aplicação no contexto da dona
-eq(atividadeAplicada.escolaId, requireEscolaId()), eq(atividadeAplicada.anoLetivoId, requireAnoEmCurso()), eq(atividadeAplicada.id, atividadeAplicadaId)
+eq(atividadeAplicada.escolaId, requireEscolaId()), eq(atividadeAplicada.anoLetivoId, requireAnoEmCurso())
```

```mutacao
arquivo: packages/core/src/atividade/gabarito.repository.ts
teste: apps/api/src/atividade/correcao/recorrecao.int.test.ts › lê o gabarito do artefato da aplicação no contexto da dona
 eq(atividadeAplicada.id, atividadeAplicadaId)))
-.orderBy(asc(gabaritoCorrigido.id))
+.orderBy(sql`${gabaritoCorrigido.id} desc`)
```

```mutacao
arquivo: packages/core/src/atividade/gabarito.repository.ts
teste: apps/api/src/atividade/correcao/recorrecao.int.test.ts › lê o gabarito do artefato da aplicação no contexto da dona
 inArray(gabaritoCorrigido.artefatoId, [...originalIds])))
-.orderBy(asc(gabaritoCorrigido.id))
+.orderBy(sql`${gabaritoCorrigido.id} desc`)
```

```mutacao
arquivo: packages/core/src/atividade/gabarito.repository.ts
teste: apps/api/src/atividade/correcao/recorrecao.int.test.ts › a versão adaptada aplicada
-.innerJoin(gabaritoCorrigido, and(eq(gabaritoCorrigido.escolaId, artefato.escolaId), eq(gabaritoCorrigido.anoLetivoId, artefato.anoLetivoId), eq(gabaritoCorrigido.artefatoId, sql`coalesce(${artefato.origemId}, ${artefato.id})`)))
+.innerJoin(gabaritoCorrigido, and(eq(gabaritoCorrigido.escolaId, artefato.escolaId), eq(gabaritoCorrigido.anoLetivoId, artefato.anoLetivoId), eq(gabaritoCorrigido.artefatoId, artefato.id)))
```

```mutacao
arquivo: packages/core/src/atividade/gabarito.repository.ts
teste: apps/api/src/atividade/correcao/recorrecao.int.test.ts › lê o gabarito do artefato da aplicação no contexto da dona
-.where(and(eq(gabaritoCorrigido.escolaId, requireEscolaId()), eq(gabaritoCorrigido.anoLetivoId, requireAnoEmCurso()), inArray(gabaritoCorrigido.artefatoId, [...originalIds])))
+.where(and(eq(gabaritoCorrigido.anoLetivoId, requireAnoEmCurso()), inArray(gabaritoCorrigido.artefatoId, [...originalIds])))
```

```mutacao
arquivo: packages/core/src/atividade/gabarito.repository.ts
teste: apps/api/src/atividade/correcao/recorrecao.int.test.ts › lê o gabarito do artefato da aplicação no contexto da dona
-.where(and(eq(gabaritoCorrigido.escolaId, requireEscolaId()), eq(gabaritoCorrigido.anoLetivoId, requireAnoEmCurso()), inArray(gabaritoCorrigido.artefatoId, [...originalIds])))
+.where(and(eq(gabaritoCorrigido.escolaId, requireEscolaId()), inArray(gabaritoCorrigido.artefatoId, [...originalIds])))
```

```mutacao
arquivo: packages/core/src/atividade/gabarito.repository.ts
teste: apps/api/src/atividade/correcao/recorrecao.int.test.ts › lê o gabarito do artefato da aplicação no contexto da dona
-.where(and(eq(gabaritoCorrigido.escolaId, requireEscolaId()), eq(gabaritoCorrigido.anoLetivoId, requireAnoEmCurso()), inArray(gabaritoCorrigido.artefatoId, [...originalIds])))
+.where(and(eq(gabaritoCorrigido.escolaId, requireEscolaId()), eq(gabaritoCorrigido.anoLetivoId, requireAnoEmCurso())))
```

```mutacao
arquivo: packages/core/src/atividade/gabarito.repository.ts
teste: apps/api/src/atividade/correcao/recorrecao.int.test.ts › lê o gabarito do artefato da aplicação no contexto da dona
-.innerJoin(artefato, and(eq(artefato.escolaId, atividadeAplicada.escolaId), eq(artefato.anoLetivoId, atividadeAplicada.anoLetivoId), eq(artefato.id, atividadeAplicada.artefatoId)))
+.innerJoin(artefato, and(eq(artefato.escolaId, atividadeAplicada.escolaId), eq(artefato.anoLetivoId, atividadeAplicada.anoLetivoId)))
```

```mutacao
arquivo: packages/core/src/atividade/gabarito.repository.ts
teste: apps/api/src/atividade/correcao/recorrecao.int.test.ts › lê o gabarito do artefato da aplicação no contexto da dona
-for (const { artefatoId, ...registro } of linhas) porOriginal.set(artefatoId, [...(porOriginal.get(artefatoId) ?? []), registro])
+for (const { artefatoId, ...registro } of linhas) porOriginal.set(artefatoId, [registro])
```

```mutacao
arquivo: packages/core/src/atividade/gabarito.ts
teste: packages/core/src/atividade/gabarito.test.ts › o último registro de cada questão vale
-ultimo.set(questao, alternativa)
+if (!ultimo.has(questao)) ultimo.set(questao, alternativa)
```

```mutacao
arquivo: packages/core/src/atividade/gabarito.ts
teste: packages/core/src/atividade/gabarito.test.ts › lê o do artefato; o lote novo lê o que gravou
-return gravado ?? doArtefato
+return doArtefato
```

```mutacao
arquivo: packages/core/src/atividade/gabarito.ts
teste: packages/core/src/atividade/gabarito.test.ts › o rejeitado, o substituído e a aplicação sem lote
-estadoDoLoteDaTela !== 'pendente' && estadoDoLoteDaTela !== 'aprovada'
+false && estadoDoLoteDaTela !== 'aprovada'
```

```mutacao
arquivo: packages/core/src/atividade/gabarito.ts
teste: packages/core/src/atividade/gabarito.test.ts › o rejeitado, o substituído e a aplicação sem lote
-estadoDoLoteDaTela !== 'pendente' && estadoDoLoteDaTela !== 'aprovada'
+estadoDoLoteDaTela !== 'pendente' && false
```

```mutacao
arquivo: packages/core/src/atividade/gabarito.ts
teste: packages/core/src/atividade/gabarito.test.ts › o lote no gabarito efetivo não está
-mesmoGabarito(gabaritoDoLote(gravadoNoLote, doArtefato), gabaritoEfetivo(doArtefato, registros))
+mesmoGabarito(doArtefato, gabaritoEfetivo(doArtefato, registros))
```

```mutacao
arquivo: packages/core/src/atividade/gabarito.ts
teste: packages/core/src/atividade/gabarito.test.ts › o último registro de cada questão vale
-return doArtefato.map((gabarito, indice) => ultimo.get(indice + 1) ?? gabarito)
+return doArtefato.map((gabarito, indice) => ultimo.get(indice) ?? gabarito)
```

```mutacao
arquivo: packages/core/src/atividade/gabarito.ts
teste: packages/core/src/atividade/gabarito.test.ts › duas leituras são o mesmo gabarito
-return a.length === b.length && a.every((alternativa, indice) => alternativa === b[indice])
+return a.every((alternativa, indice) => alternativa === b[indice])
```

```mutacao
arquivo: packages/core/src/atividade/gabarito.ts
teste: packages/core/src/atividade/gabarito.test.ts › duas leituras são o mesmo gabarito
-return a.length === b.length && a.every((alternativa, indice) => alternativa === b[indice])
+return a.length === b.length
```

```mutacao
arquivo: packages/core/src/atividade/gabarito.ts
teste: packages/core/src/atividade/gabarito.test.ts › as questões saem com o gabarito dado
-return questoes.map((questao, indice) => ({ ...questao, gabarito: gabarito[indice] ?? questao.gabarito }))
+return questoes.map((questao, indice) => ({ ...questao, gabarito: questao.gabarito }))
```

```mutacao
arquivo: apps/api/src/atividade/atividade-aplicada/atividade-aplicada.repository.ts
teste: apps/api/src/atividade/correcao/recorrecao.int.test.ts › a versão adaptada aplicada
-.map((bruta) => bruta.origemId ?? bruta.artefatoId)
+.map((bruta) => bruta.artefatoId)
```

```mutacao
arquivo: apps/api/src/atividade/atividade-aplicada/atividade-aplicada.repository.ts
teste: apps/api/src/atividade/correcao/recorrecao.int.test.ts › o pendente desatualizado é recalculado no lugar
-'gabarito', ${loteCandidato.gabarito}
+'gabarito', null
```

```mutacao
arquivo: apps/api/src/atividade/atividade-aplicada/atividade-aplicada.repository.ts
teste: apps/api/src/atividade/correcao/recorrecao.int.test.ts › rejeitar o recorrigido deixa o aprovado valendo
-'$.questoes[*].gabarito'
+'$.questoes[*].enunciado'
```

```mutacao
arquivo: apps/api/src/atividade/atividade-aplicada/atividade-aplicada.service.ts
teste: apps/api/src/atividade/correcao/recorrecao.int.test.ts › o pendente desatualizado é recalculado no lugar
-gabaritoDesatualizado: lida.gabaritoDesatualizado,
+gabaritoDesatualizado: false,
```

```mutacao
arquivo: apps/api/src/atividade/atividade-aplicada/atividade-aplicada.repository.ts
teste: apps/api/src/atividade/correcao/recorrecao.int.test.ts › o pendente desatualizado é recalculado no lugar
-const originaisDosVigentes = brutas.filter((bruta) => bruta.entrega?.estado === 'pendente' || bruta.entrega?.estado === 'aprovada').map((bruta) => bruta.origemId ?? bruta.artefatoId)
+const originaisDosVigentes = brutas.filter((bruta) => bruta.entrega?.estado === 'aprovada').map((bruta) => bruta.origemId ?? bruta.artefatoId)
```

```mutacao
arquivo: apps/api/src/atividade/atividade-aplicada/atividade-aplicada.repository.ts
teste: apps/api/src/atividade/correcao/recorrecao.int.test.ts › rejeitar o recorrigido deixa o aprovado valendo
-const originaisDosVigentes = brutas.filter((bruta) => bruta.entrega?.estado === 'pendente' || bruta.entrega?.estado === 'aprovada').map((bruta) => bruta.origemId ?? bruta.artefatoId)
+const originaisDosVigentes = brutas.filter((bruta) => bruta.entrega?.estado === 'pendente').map((bruta) => bruta.origemId ?? bruta.artefatoId)
```

```mutacao
arquivo: apps/api/src/atividade/atividade-aplicada/atividade-aplicada.repository.ts
teste: apps/api/src/atividade/correcao/recorrecao.int.test.ts › a versão adaptada aplicada
-gabaritoDesatualizado: gabaritoDesatualizado(lote?.estado ?? null, lote?.gabarito ?? null, gabaritoDoArtefato, registros.get(origemId ?? resto.artefatoId) ?? []),
+gabaritoDesatualizado: gabaritoDesatualizado(lote?.estado ?? null, lote?.gabarito ?? null, gabaritoDoArtefato, registros.get(resto.artefatoId) ?? []),
```

```mutacao
arquivo: apps/api/src/atividade/atividade-aplicada/atividade-aplicada.repository.ts
teste: apps/api/src/atividade/correcao/recorrecao.int.test.ts › rejeitar o recorrigido deixa o aprovado valendo
-gabaritoDesatualizado: gabaritoDesatualizado(lote?.estado ?? null, lote?.gabarito ?? null, gabaritoDoArtefato, registros.get(origemId ?? resto.artefatoId) ?? []),
+gabaritoDesatualizado: gabaritoDesatualizado(lote?.estado ?? null, lote?.gabarito ?? null, gabaritoDoArtefato, registros.get(origemId ?? resto.artefatoId)),
```

```mutacao
arquivo: apps/api/src/atividade/atividade-aplicada/atividade-aplicada.repository.ts
teste: apps/api/src/atividade/correcao/recorrecao.int.test.ts › rejeitar o recorrigido deixa o aprovado valendo
-gabaritoDesatualizado: gabaritoDesatualizado(lote?.estado ?? null, lote?.gabarito ?? null, gabaritoDoArtefato, registros.get(origemId ?? resto.artefatoId) ?? []),
+gabaritoDesatualizado: gabaritoDesatualizado(lote?.estado ?? 'pendente', lote?.gabarito ?? null, gabaritoDoArtefato, registros.get(origemId ?? resto.artefatoId) ?? []),
```

```mutacao
arquivo: apps/api/src/atividade/atividade-aplicada/atividade-aplicada.repository.ts
teste: apps/api/src/atividade/correcao/recorrecao.int.test.ts › o pendente desatualizado é recalculado no lugar
-gabaritoDesatualizado: gabaritoDesatualizado(lote?.estado ?? null, lote?.gabarito ?? null, gabaritoDoArtefato, registros.get(origemId ?? resto.artefatoId) ?? []),
+gabaritoDesatualizado: gabaritoDesatualizado(lote?.estado ?? null, null, gabaritoDoArtefato, registros.get(origemId ?? resto.artefatoId) ?? []),
```

```mutacao
arquivo: apps/api/src/atividade/atividade-aplicada/atividade-aplicada.repository.ts
teste: apps/api/src/atividade/correcao/recorrecao.int.test.ts › rejeitar o recorrigido deixa o aprovado valendo
-entrega: lote === null ? null : { id: lote.id, estado: lote.estado },
+entrega: lote === null ? { id: '00000000-0000-0000-0000-000000000000', estado: 'pendente' } : { id: lote.id, estado: lote.estado },
```

```mutacao
arquivo: apps/api/src/atividade/correcao/correcao.service.ts
teste: apps/api/src/atividade/correcao/recorrecao.int.test.ts › o aprovado desatualizado ganha um pendente com
-return { questoes: comOGabarito(questoes, gabaritoDoLote(lote.gabarito, doArtefato)), doArtefato }
+return { questoes: comOGabarito(questoes, doArtefato), doArtefato }
```

```mutacao
arquivo: apps/api/src/atividade/correcao/correcao.service.ts
teste: apps/api/src/atividade/correcao/recorrecao.int.test.ts › o pendente desatualizado é recalculado no lugar
-gabaritoDesatualizado(lote.estado, lote.gabarito,
+gabaritoDesatualizado(lote.estado, null,
```

```mutacao
arquivo: apps/api/src/atividade/correcao/correcao.service.ts
teste: apps/api/src/atividade/correcao/recorrecao.int.test.ts › o pendente desatualizado é recalculado no lugar
-const registros = await new GabaritoRepository(banco).registrosDaAplicacao(lote.atividadeAplicadaId)
+const registros: Array<{ questao: number; alternativa: number }> = []
```

```mutacao
arquivo: apps/api/src/atividade/correcao/correcao.service.ts
teste: apps/api/src/atividade/correcao/recorrecao.int.test.ts › rejeitar o recorrigido deixa o aprovado valendo
-gabaritoDesatualizado: montado.gabaritoDesatualizado,
+gabaritoDesatualizado: false,
```

```mutacao
arquivo: apps/api/src/atividade/correcao/correcao.service.ts
teste: apps/api/src/atividade/correcao/recorrecao.int.test.ts › não conta a aplicação dele mesma
-excetoAplicacaoId: lote.atividadeAplicadaId
+excetoAplicacaoId: lote.id
```

```mutacao
arquivo: apps/api/src/atividade/correcao/correcao.service.ts
teste: apps/api/src/atividade/correcao/recorrecao.int.test.ts › o pendente recalculado no lugar lê o histórico de quando o lote nasceu
-{ antes: lote.criadaEm, excetoAplicacaoId
+{ antes: new Date(8.64e15), excetoAplicacaoId
```

```mutacao
arquivo: apps/api/src/atividade/correcao/correcao.repository.ts
teste: apps/api/src/atividade/correcao/recorrecao.int.test.ts › o aprovado desatualizado ganha um pendente com
-gabarito: entrega.gabarito,
+gabarito: sql<number[] | null>`null`,
```

```mutacao
arquivo: apps/api/src/atividade/correcao/correcao.repository.ts
teste: apps/api/src/atividade/correcao/recorrecao.int.test.ts › correção × aprovar
-.for('key share')
+
```

```mutacao
arquivo: apps/api/src/atividade/correcao/correcao.repository.ts
teste: apps/api/src/atividade/correcao/recorrecao.int.test.ts › não segura o `encerrar` de outra da mesma escola
-.where(and(eq(atividadeAplicada.escolaId, requireEscolaId()), eq(atividadeAplicada.anoLetivoId, requireAnoEmCurso()), eq(atividadeAplicada.id, previa.atividadeAplicadaId)))
+.where(and(eq(atividadeAplicada.escolaId, requireEscolaId()), eq(atividadeAplicada.anoLetivoId, requireAnoEmCurso())))
```

```mutacao
arquivo: apps/api/src/atividade/correcao/correcao.repository.ts
teste: apps/api/src/atividade/correcao/recorrecao.int.test.ts › aprovar o lote de outra escola e aprovar um id que não existe respondem igual
-if (previa === undefined) return undefined
+
```

```mutacao
arquivo: apps/api/src/atividade/minha-atividade/minha-atividade.service.ts
teste: apps/api/src/atividade/correcao/recorrecao.int.test.ts › o encerrar repetido, com o lote já no efetivo
-const gabarito = gabaritos[indice] ?? questao.gabarito
+const gabarito = questao.gabarito
```

```mutacao
arquivo: apps/api/src/atividade/minha-atividade/minha-atividade.service.ts
teste: apps/api/src/atividade/correcao/recorrecao.int.test.ts › o encerrar repetido, com o lote já no efetivo
-gabaritoDoLote(diagnostico.gabarito, gabaritoDoArtefato(questoes))
+gabaritoDoArtefato(questoes)
```

```mutacao
arquivo: apps/api/src/atividade/minha-atividade/minha-atividade.service.ts
teste: apps/api/src/atividade/correcao/recorrecao.int.test.ts › o encerrar repetido, com o lote já no efetivo
-correta: alternativa === gabarito,
+correta: alternativa === questao.gabarito,
```

```mutacao
arquivo: apps/api/src/atividade/minha-atividade/minha-atividade.repository.ts
teste: apps/api/src/atividade/correcao/recorrecao.int.test.ts › o encerrar repetido, com o lote já no efetivo
-gabarito: entrega.gabarito,
+gabarito: sql<number[] | null>`null`,
```

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| infra-guardian (1ª) | `lockLote` (`correcao.repository.ts`): a `previa` roda a consulta inteira do lote só para achar `atividadeAplicadaId`; basta ler o id da aplicação, no escopo | Recusada, com motivo: a consulta de `#lotes` é o que aplica o escopo e o vínculo da professora com a turma e a disciplina antes de travar; trocar por leitura só do id repetiria essa autorização à mão (regra 10, item 4). Não há RF que peça o contrário |
| infra-guardian (1ª) | `recalcularLote` faz um `UPDATE` por aluno (~40 por turma) com a aplicação presa em `for update`; um único `UPDATE ... FROM (VALUES ...)` encurta a trava | `TODO.md` (otimização; muda a forma da escrita e pede mutação nova) |
| infra-guardian (1ª) | Falta índice parcial em `entrega (escola_id, substitui_id) where substitui_id is not null` | `TODO.md`: migration seguinte, expandindo (a FK é da 1.0, regra 80 item 9) |
| revisor-geral (1ª), conformidade-reviewer (1ª) | `recalcularLote`: lançar `InvariantException` quando a contagem de linhas atualizadas diferir; "exigir uma linha por aluno, ou provar que as respostas ficam congeladas depois do encerramento, inclusive no lançamento à mão do papel" | `TODO.md`; a premissa fica escrita no docblock (item 3 da ordem). A conformidade diz que a regra 70 não cai (a professora aprova o que vê) |
| revisor-geral (1ª) | `agora()` em `correcao-de-objetiva.repository.ts`: `select now()` direto, sem `from(sql\`(select 1) as relogio\`)` nem `requireEscolaId()` | Recusada: o `tenancy-guardian` registrou como virtude que `agora()` "exige escola no contexto"; tirar a chamada desfaz o que ele conferiu |
| revisor-geral (1ª) | `AtividadeAplicadaRepository.porId` faz mais uma consulta ao `gabarito_corrigido` em toda chamada com lote vigente; conferir caminho quente | Respondida pelo `infra-guardian` (1ª): "Índice e paginação: ok. … `registrosDosOriginais` usa `gabarito_corrigido_questao_idx`, uma consulta por página da lista, que já é paginada". Sem ação |
| revisor-geral (1ª) | `cenarios.md:20` aponta o caso do aprovado desatualizado para `gabarito.int.test.ts`, mas a tarefa o pôs em `recorrecao.int.test.ts` | O `cenarios.md` é do Arquiteto: `TODO.md`, para a próxima edição dele |
| conformidade-reviewer (1ª) | O "Corrigir de novo" não deixa registro próprio na auditoria (recálculo no lugar e substituto criado); um `lote.recorrigido` com `substitui` deixaria o dossiê (D61) mais direto | 6.0 (`gabarito.corrigido`) e 5.0 (`lote.aprovado` ganha `substituiu`), como o próprio revisor aponta; a 6.0 decide se acrescenta `lote.recorrigido` |
| privacy-guardian (1ª) | Uma linha no `docs/lgpd.md:102` (ou na AIA da correção) dizendo que o histórico mostrado à professora é o do lote aprovado naquele instante | `docs/lgpd.md` não é arquivo desta tarefa: `TODO.md`, ou a 9.0 se tocar a linha |
| test-engineer (1ª) | Falta corrida de dois "Corrigir de novo" (dois `encerrar`) em paralelo sobre o aprovado desatualizado: nasce um pendente só | 6.0, junto de "Correção × correção", como o próprio revisor sugere |
| tenancy-guardian (2ª) | `recorrecao.int.test.ts:655`: a regex `/escola_id.*turma_id/` também passa se `escola_id` aparecer depois de outra coluna no `Index Cond`; ancorar no início da condição | `TODO.md` (endurecimento do teste do `EXPLAIN`; a asserção já é mais forte que a da rodada 1) |
| revisor-geral (2ª) | `recorrecao.int.test.ts:652-655`: se o planejador trocar para `Bitmap Heap Scan`, o `Index Cond` fica no nó filho sem `Alias` e o teste quebra com o índice certo; aceitar também `Recheck Cond`, ou olhar o nó filho | `TODO.md`, junto da anterior (mesmas linhas do `EXPLAIN`) |
| revisor-geral (2ª) | `correcao.service.ts:132`: um docblock de uma linha no `#build` dizendo o que o lote montado inclui | `TODO.md` (comentário; o arquivo muda na 5.0, que reabre o `#build` com o `recorrecao`) |
| infra-guardian (2ª) | `correcao.service.ts:147`: o `#build` roda `registrosDaAplicacao` também dentro da transação de `aprovarLote`; pode ficar fora do `#build`, só na leitura, para encurtar a trava | `TODO.md`: é a mesma troca de lugar que o item 2 da ordem da rodada 1 pediu a seis revisores; reverter exigiria desfazer o `banco` do parâmetro. A consulta é pequena e usa índice (palavras do próprio revisor) |
| conformidade-reviewer (2ª) | Quando a 6.0 decidir sobre `lote.recorrigido`, a consulta "o que a IA gerou, quem aprovou e quando" deve mostrar a cadeia inteira (aprovado antigo, substituto, aprovação nova) | 6.0 (`gabarito.corrigido`), junto da decisão de `lote.recorrigido` que já está lá |
| revisor-geral (3ª) | `recorrecao.int.test.ts:274` é redundante: o `toEqual` da linha 272 já compara o `Map` inteiro | Recusada: o próprio revisor diz que "pode ficar como documentação"; o test-engineer (3ª) diz que a repetição é inofensiva e a mutação `has(daVersao2.aluno_id)` a deixa vermelha |
| revisor-geral (3ª) | `4_task.md:125`: o registro "Mutação de teste (rodada 2, só local, desfeita)" está na lista "Sem bloco, com o motivo"; ficaria mais claro numa nota própria | `TODO.md` (clareza do documento; não muda o que o `--faltando` conta) |
| test-engineer (3ª) | Fixar o sorteio das versões no teste para a execução ser reproduzível | Recusada: o teste agora passa seja qual for o sorteio (15 execuções verdes do Implementador, 2 do revisor); fixar esconderia a distribuição de produção, que é o que o caso exercita |
| test-engineer (3ª) | Itens da rodada 2 no `TODO.md` (regex e `Recheck Cond` do `EXPLAIN`, docblock do `#build`, `registrosDaAplicacao` fora da transação) e a corrida de dois "Corrigir de novo" | Já registrados: `TODO.md` e 6.0 |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-12-02 00:23:52 | 2026-12-02 00:24:33 | `tenancy-guardian` | 1 | APROVADO | ab21c22db4983015d |
| 2026-12-02 00:24:06 | 2026-12-02 00:25:06 | `privacy-guardian` | 1 | APROVADO | a7e08dcc1e6bd1c83 |
| 2026-12-02 00:23:55 | 2026-12-02 00:25:17 | `conformidade-reviewer` | 1 | APROVADO | ad5bcfc3369e5a5dc |
| 2026-12-02 00:24:04 | 2026-12-02 00:25:56 | `revisor-geral` | 1 | APROVADO | ac2e2474d8096fc56 |
| 2026-12-02 00:23:58 | 2026-12-02 00:26:01 | `infra-guardian` | 1 | APROVADO | ab6215047e0256457 |
| 2026-12-02 00:24:01 | 2026-12-02 00:27:17 | `test-engineer` | 1 | REPROVADO | ad1c0e24c378e650e |
| 2026-12-02 00:52:02 | 2026-12-02 00:52:17 | `tenancy-guardian` | 2 | APROVADO | afea86258f2091bb3 |
| 2026-12-02 00:52:07 | 2026-12-02 00:52:33 | `conformidade-reviewer` | 2 | APROVADO | a53f8cee413edb532 |
| 2026-12-02 00:52:13 | 2026-12-02 00:52:34 | `infra-guardian` | 2 | APROVADO | a3773fa80706c16eb |
| 2026-12-02 00:52:18 | 2026-12-02 00:52:42 | `privacy-guardian` | 2 | APROVADO | a735949473896bc5c |
| 2026-12-02 00:52:23 | 2026-12-02 00:52:55 | `revisor-geral` | 2 | APROVADO | a820a2b0d83f3e9ba |
| 2026-12-02 00:52:29 | 2026-12-02 00:54:42 | `test-engineer` | 2 | REPROVADO | ac56b414062347a96 |
| 2026-12-02 01:20:52 | 2026-12-02 01:21:10 | `revisor-geral` | 3 | APROVADO | ad81cafb61c8f8c28 |
| 2026-12-02 01:20:47 | 2026-12-02 01:21:41 | `test-engineer` | 3 | APROVADO | acdf3ff947c671f62 |
