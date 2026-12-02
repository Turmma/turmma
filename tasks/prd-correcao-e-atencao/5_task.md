# Tarefa 5.0 — Aprovar o recorrigido substitui o anterior com nova validação; rejeitar mantém o aprovado

**Funcionalidade:** correcao-e-atencao · **Depende de:** 4.0
**Subagentes obrigatórios:** `conformidade-reviewer`, `privacy-guardian`, `infra-guardian`, `tenancy-guardian`
**Porte:** grande

## Objetivo

Aprovar o lote que substitui passa o anterior a `substituida` e aprova o novo, na mesma transação, com um registro de
validação próprio que guarda a `recorrecao` em números; o professor vê, no `GET …/correcao`, quem mudou, antes e agora.

## Contexto necessário

- `techspec.md` §4 (`recorrecao` no `GET` e no `apresentado`), §5.3, §7 (auditoria), §7c ("Voltar o código")
- `prd.md` RF2; D56 em `docs/decisoes.md`
- `apps/api/src/atividade/correcao/correcao.service.ts` (`aprovarLote`, `lockLote`) e `correcao.repository.ts:133`
- `packages/core/src/auditoria/acoes.ts:896` (`lote.aprovado`, `strictObject`: ganha `substituiu`)
- `docs/lgpd.md`, a linha do registro da validação (só a contagem de quem mudou)
- Recomendação da revisão da spec: a lista de quem mudou é a do lote, e a tela a virtualiza acima de ~60 linhas (10.0)

## Subtarefas

- [x] 5.1 — `aprovarLote`: com `substitui_id`, o anterior a `substituida` (`where estado = 'aprovada'`) **antes** de aprovar
  o novo; `lote.aprovado` com `substituiu`
- [x] 5.2 — `recorrecao` no `GET …/correcao` (as questões antes e depois; com `substitui`, cada aluno que mudou, antes e
  agora, contra o **aprovado**) e no `apresentado` (só questões, `substitui` e a contagem)
- [x] 5.3 — `docs/runbook.md`, "Voltar o código depois da 5.0": devolver o anterior a `aprovada` e rejeitar o novo, com o
  caso que prova o SQL
- [x] 5.4 — Testes

## Arquivos previstos

| Arquivo | Novo ou alterado |
|---|---|
| `apps/api/src/atividade/correcao/correcao.service.ts`, `apps/api/src/atividade/correcao/correcao.repository.ts` | alterado |
| `apps/api/src/atividade/correcao/lote.ts`, `apps/api/src/atividade/correcao/lote.test.ts` | alterado |
| `packages/core/src/auditoria/acoes.ts` | alterado |
| `apps/api/src/atividade/correcao/substituicao.int.test.ts` | novo |
| `docs/runbook.md`, `docs/lgpd.md` | alterado (a seção da volta; a linha do gabarito corrigido diz que o professor da turma vê o autor e a hora) |
| `packages/core/src/atividade/gabarito.repository.ts`, `packages/core/src/index.ts` | alterado (`registrosDaAplicacao` com o autor e a hora; o tipo exportado) |
| `apps/api/src/atividade/correcao/recorrecao.int.test.ts`, `apps/api/src/atividade/correcao/correcao.int.test.ts`, `apps/api/test/atividade.fixture.ts` | alterado (o caso do `gabarito.repository` lê só a questão e a alternativa; `quemUsa` do `substituir`; o comentário da fixture) |
| `tasks/prd-correcao-e-atencao/techspec.md`, `tasks/prd-correcao-e-atencao/cenarios.md` | alterado (as divergências abaixo) |

## Testes que provam a regra

`cenarios.md` §1 RF2 ("Aprovar o recorrigido…", "…sem reabrir os destaques", "Duas correções antes de reaprovar…",
"`recorrecao` no `GET`…", a parte "depois de reaprovar" de "Rejeitar o recorrigido…"); §3 "Aprovar o recorrigido", "Dois cliques em aprovar o recorrigido".

| Cenário | Tipo | O que prova | O que distingue | Caso |
|---|---|---|---|---|
| aprovar o recorrigido | integração | anterior `substituida`, novo `aprovada`, duas validações, `substituiu` na auditoria; o aluno lê o novo | desempenho e histórico contam a aplicação uma vez | `substituicao.int.test.ts › o anterior passa a` (o estado dos dois, as duas validações, `substituiu` só no novo, o diagnóstico da Ana em 5 e o desempenho em 5 e 3 de 5, com um lote aprovado) |
| lote que ele substitui não está aprovado | integração | `CONFLITO`, nada gravado | o rejeitado não vira `substituida` | `substituicao.int.test.ts › só é trocado se está` |
| destaques não herdados | integração | `DESTAQUES_NAO_ABERTOS`; o `apresentado` sem abertura herdada | no recalculado no lugar e no substituto | `substituicao.int.test.ts › nasce com os destaques fechados` (o substituto, a `aberto` nova diferente da antiga) e `› perde a abertura` (o recalculado no lugar) |
| duas correções antes de reaprovar | integração | um pendente; `recorrecao` lista as duas; quem mudou contra o aprovado | um aluno que mudou na 1ª e voltou na 2ª não conta | `substituicao.int.test.ts › duas correções antes de reaprovar` (Caio e Ana mudam e voltam ao 4; só a Bia conta, 5 para 3) |
| o segundo recorrigido | integração | só a questão nova; quem mudou contra o aprovado que já foi corrigido | a base é o aprovado, não o artefato | `substituicao.int.test.ts › o segundo recorrigido, sobre um aprovado que já foi corrigido` |
| `recorrecao` no `GET` e no `apresentado` | integração | antes e agora por aluno no `GET`; no `apresentado` gravado, só a contagem | um aluno que mudou e outro que não | `substituicao.int.test.ts › traz as questões, quem corrigiu e quando` (Davi não muda e não aparece) e `› leva só as questões, o lote que substitui` (nenhum id nem nome no registro) |
| `recorrecao` sem aprovado a substituir, ou sem diferença | integração | sem `substitui` nem lista; sem diferença, nem a chave | lote sem correção, e o pendente devolvido ao aprovado | `substituicao.int.test.ts › o lote que nasceu no gabarito já corrigido` e `› devolvida à alternativa do aprovado` |
| autor eliminado | integração | `corrigidoPor` nulo, o registro fica | o nome some, a questão não | `substituicao.int.test.ts › que a escola já eliminou sai sem nome` |
| ordem dos `update` | integração | o anterior antes do novo; invertido, 23505 | — | `substituicao.int.test.ts › a ordem dos` (o 23505 pelo SQL; a ordem do código, no caso do aprovar) |
| dois cliques ao mesmo tempo | integração | uma validação, uma substituição; o outro `ENTREGA_JA_DECIDIDA` | `WriteBlockTrigger` no `update … 'substituida'` | `substituicao.int.test.ts › dois cliques ao mesmo tempo gravam uma validação e uma substituição` |
| depois de reaprovar | integração | `gabaritoDesatualizado` falso no `GET` e na lista | antes de reaprovar, verdadeiro | `substituicao.int.test.ts › depois de reaprovar, ` (rejeitado: verdadeiro nos dois; reaprovado: falso nos dois) |
| isolamento entre escolas | integração | o professor de B não aprova nem troca o recorrigido de A; o repository só alcança a aplicação e o ano da dona | todo id do repository é da A, lido no contexto da B | `substituicao.int.test.ts › a professora de outra escola não aprova` e `› só alcançam o lote da aplicação pedida` |
| runbook | integração | o SQL do parágrafo devolve o estado de antes | o aluno volta a ler o anterior | `substituicao.int.test.ts › o bloco devolve o anterior a` (o pendente e o lote comum ficam) |
| `GET` do lote já aprovado | integração | `recorrecao` continua lida do lote `substituida` | a tela depois da aprovação | `substituicao.int.test.ts › o `GET` do lote já aprovado continua trazendo` |
| cadeia A, B, C na volta | integração | o bloco rejeita só a última, devolve a do meio; a conferência do runbook dá 0 depois e mais de 0 antes | o do meio volta a `aprovada` e ainda aponta para o A | `substituicao.int.test.ts › na cadeia A, B, C` |
| o runbook não repete | integração | título único e o marcador do bloco uma vez | seção copiada duas vezes | `substituicao.int.test.ts › o runbook não repete` |
| o que o registro guarda | unidade | só as questões, o lote que substitui e a contagem | a lista por aluno fora do registro | `lote.test.ts › o que o registro guarda da recorreção` |
| aluno transferido | unidade | quem está só no aprovado não entra | — | `lote.test.ts › quem mudou é quem tem correção` |
| log | integração | nada de nome nem acerto na linha nova | o lote com nome de aluno no `GET` | `substituicao.int.test.ts › nenhuma linha de log, nem a auditoria` (a tarefa não escreve linha de log nova: o caso confere que o fluxo inteiro, com o nome no `GET`, não vaza) |
| unidade das funções da recorreção | unidade | as questões, quem mudou, a última correção da questão, o `apresentado` | cada termo da condição, com o dado que a tira | `lote.test.ts › as questões recorrigidas`, `› quem mudou é quem tem correção`, `› a última correção da questão`, `› o apresentado leva a recorreção` |

## Como testar

- `correcao.int.test.ts › aprovar o lote › grava a validação e a aprovação juntas…` e `› dois cliques ao mesmo tempo…`
- Recorrigido: a fixture `corrigirGabaritoNoBanco` da 4.0 e o `encerrar`
- Travas: `WriteBlockTrigger` (`apps/api/test/write-block-trigger.ts`)
- `npx vitest run --project integracao apps/api/src/atividade/correcao/substituicao.int.test.ts`

## Autoconferência

As treze perguntas do modelo (`.claude/skills/criar-tasks/task-template.md`), respondidas antes de pedir a rodada.

1. **Mutação de cada cláusula:** a seção "Mutações" tem um bloco por termo que o `--faltando` lista (30 itens) e os que ele não vê (`.set({ estado })`, a coluna `substituiId` do `colunasDoLote`, a ordem do `.at(-1)`, o `substituiu` do esquema da auditoria, o `numero, para` da autoria); o que não tem bloco tem o motivo.
2. **Texto na tela:** nenhum (a tarefa é da API); a web não lê `recorrecao` ainda (10.0).
3. **O que distingue:** a Bia muda e Caio e Ana voltam (a base é o aprovado); Davi não muda; o segundo recorrigido tem base corrigida; dois lotes de aplicações diferentes no repository (`y.id`, `randomUUID()`), escola e ano trocados.
4. **Checagem anterior que responde antes:** o alcance da professora responde `NAO_ENCONTRADO` antes do estado (caso da outra escola); o `lockLote` responde `ENTREGA_JA_DECIDIDA` antes do `substituir`, e é o que o caso dos dois cliques prova (com a trava do lote, e não com o `where`); o `where estado = 'aprovada'` tem o caso do rejeitado (`CONFLITO`) e o do repository.
5. **A asserção olha o resultado:** os estados e as contagens vêm do banco; "o aluno lê o novo" vem da rota; o `not.toHaveProperty('recorrecao')` vem depois de a rota responder 200 com o lote; o 23505 é conferido pelo nome do índice.
6. **Guarda nova:** nenhuma. O `quemUsa(/correcoes\.substituir\(/)` do caso "só uma pessoa aprova" estende a guarda existente (só o service chama).
7. **Comentários:** o do runbook diz o que o bloco prova (o caso, por nome); a frase "o bloco não toca o recorrigido pendente" está na Tech Spec §7c e é provada no mesmo caso.
8. **Divergências:** duas, abaixo, com a decisão na Tech Spec (§4, §7c) e no `cenarios.md` (§1); a primeira ganhou linha própria na tabela de testes.
9. **Peça que já existe:** `registrosDaAplicacao` ganhou o autor e a hora em vez de um segundo método com o mesmo `where`; `correcoesDoLote` serve aos dois lotes; `loteDaTela`/`lockLote` seguem.
10. **Concorrência:** dois cliques com `WriteBlockTrigger` no `update … 'substituida'` do anterior e a espera do segundo na trava do lote (sem a trava ele termina, e o caso cai na asserção do estado final). A corrida "correção × aprovar" já é da 4.0 e não muda.
11. **Isolamento:** o repository novo (`loteSubstituido`, `substituir`) tem o caso com todo id da A lido no contexto da B, e com o ano trocado.
12. **O que os guardiões pedem:** `conformidade-reviewer` (nota só com validação nova e autor humano: o recorrigido nasce pendente, a abertura não se herda, a validação é própria); `privacy-guardian` (o registro só em contagem, o nome só na tela do professor, nenhum log novo); `infra-guardian` (a transação única, a ordem das travas, a leitura a mais do substituído, a volta do código). O `achados/indice.md` da 4.0 pede, ao tocar o runbook, a linha do `CONFLITO` no deploy (abaixo).
13. **Medida de número da spec:** nenhuma; a tarefa não afirma tempo nem taxa.

## Fora do escopo desta tarefa

A tela do recorrigido (10.0); a rota do gabarito (6.0).

## Divergências resolvidas nesta tarefa

| Divergência | Motivo | Onde está na spec (`techspec.md` §, id do `cenarios.md`, documento da seção 11) |
|---|---|---|
| A `recorrecao` do lote **sem aprovado a substituir** (o pendente recalculado antes da primeira aprovação, o lote que nasceu no gabarito já corrigido) leva as questões contra o gabarito do artefato; sem diferença não há `recorrecao`. A spec só dizia "as questões; com `substitui`, os alunos" | o `apresentado` do pendente sem aprovado também guarda a recorreção (1.0, `recorrecaoApresentadaSchema`, `substitui` opcional), e alguma base tem de existir | `techspec.md` §4, parágrafo "A `recorrecao` (5.0)"; `cenarios.md` §1, linhas "O lote que nasceu no gabarito já corrigido…" e "O segundo recorrigido…" |
| O bloco do runbook **não rejeita o recorrigido ainda `pendente`**; a Tech Spec dizia só "devolver o anterior a `aprovada` e rejeitar o novo" | o banco exige `decidida_por` e `decidida_em` na rejeitada (`entrega_decisao_registrada`), e o bloco não é uma pessoa; o aprovado do pendente continua valendo | `techspec.md` §7c, linha "Migration e volta"; `cenarios.md` §1, linha "Voltar o código: o bloco do runbook…" |

## Mutações

--faltando: 0 linhas (52 blocos, 2 motivos)

Cada bloco sai de uma cláusula que o diff acrescenta e roda o caso que o nome diz; os que trocam um termo deixam os irmãos como estavam, para o `--faltando` ver o termo que saiu. Os de `correcao.service.ts` provam o `#recorrecao` (a base, a diferença, quem mudou contra o aprovado), o `#recorrecaoDaTela` (o autor e a hora), a troca do aprovado antes da aprovação e a auditoria com `substituiu`; os de `correcao.repository.ts`, o escopo de `loteSubstituido` e de `substituir` (escola, ano, id do lote, aplicação e estado, um bloco por termo); os de `lote.ts`, a unidade das três funções; o de `gabarito.repository.ts`, o autor.

Sem bloco, com o motivo (cada termo em crase, como o `--faltando` o procura):

- `substituido === undefined`, o `if` que lança `InvariantException('lote substituído não achado')`: a linha é o contexto do bloco da base do lote substituído, porque o ramo não se alcança com dado: o estreitamento do tipo de uma leitura que o banco já garante, porque o `substitui_id` tem FK composta com a escola e a aplicação (`entrega_substitui_da_aplicacao_fk`) e o `loteSubstituido` acha no mesmo escopo; nenhum dado semeado chega ao ramo sem violar a FK.
- `corrigida === undefined`, o `if` que lança `InvariantException('correção do gabarito do lote não achada')`: a linha é o contexto do bloco do autor, porque o ramo não se alcança com dado: o gabarito do lote só difere da base por um registro de `gabarito_corrigido`, inclusive o que devolve a alternativa ao artefato (a correção grava uma linha mesmo para a alternativa de antes); o `if` é o estreitamento do tipo (`noUncheckedIndexedAccess`).
- `eq(usuario.escolaId, gabaritoCorrigido.escolaId)`, na junção do autor: o `usuario.id` é UUID e a escola do autor já é a da correção (o gatilho `exigir_equipe_da_escola` a confere na gravação); nenhum dado distingue a junção com o termo da sem ele. O termo repete o escopo (regra 10, item 3), e o isolamento da leitura está nos blocos do `where` de `registrosDaAplicacao`, da 4.0.
- O SQL do runbook não tem bloco: ele é `docs/runbook.md` (fora das pastas que o `--faltando` lê), e o caso "voltar o código" roda o bloco inteiro e confere os três estados (o novo rejeitado, o anterior aprovado, o lote comum e o pendente intactos).

Os casos que cada bloco cita não chamam a mutação pelo nome do caso inteiro: o nome é um trecho do título, sem caractere de expressão regular (o `-t` do Vitest o lê como expressão).

```mutacao
arquivo: apps/api/src/atividade/correcao/correcao.service.ts
teste: apps/api/src/atividade/prova-no-papel/encerrar-no-papel.int.test.ts › o registro da validação guarda as três contagens
-...(origens === undefined ? {} : { origens }),
```

```mutacao
arquivo: apps/api/src/atividade/correcao/correcao.service.ts
teste: apps/api/src/atividade/correcao/substituicao.int.test.ts › leva só as questões, o lote que substitui
-...(recorrecao === undefined ? {} : { recorrecao: recorrecaoApresentada(recorrecao) }),
```

```mutacao
arquivo: apps/api/src/atividade/correcao/lote.ts
teste: apps/api/src/atividade/correcao/lote.test.ts › o que o registro guarda da recorreção
-...(substituicao === undefined ? {} : { substitui: substituicao.substitui, mudaram: substituicao.alunosQueMudaram.length }),
```
```mutacao
arquivo: apps/api/src/atividade/correcao/lote.ts
teste: apps/api/src/atividade/correcao/lote.test.ts › o que o registro guarda da recorreção
-...(substituicao === undefined ? {} : { substitui: substituicao.substitui, mudaram: substituicao.alunosQueMudaram.length }),
+...(substituicao === undefined ? {} : { substitui: substituicao.substitui, mudaram: 0 }),
```
```mutacao
arquivo: apps/api/src/atividade/correcao/lote.ts
teste: apps/api/src/atividade/correcao/lote.test.ts › o que o registro guarda da recorreção
-...(substituicao === undefined ? {} : { substitui: substituicao.substitui, mudaram: substituicao.alunosQueMudaram.length }),
+...(substituicao === undefined ? {} : { substitui: substituicao.substitui, mudaram: substituicao.alunosQueMudaram.length, alunosQueMudaram: substituicao.alunosQueMudaram }),
```
```mutacao
arquivo: apps/api/src/atividade/correcao/lote.ts
teste: apps/api/src/atividade/correcao/lote.test.ts › o que o registro guarda da recorreção
-...(substituicao === undefined ? {} : { substitui: substituicao.substitui, mudaram: substituicao.alunosQueMudaram.length }),
+...(false ? {} : { substitui: substituicao.substitui, mudaram: substituicao.alunosQueMudaram.length }),
```
```mutacao
arquivo: apps/api/src/atividade/correcao/lote.ts
teste: apps/api/src/atividade/correcao/lote.test.ts › quem mudou é quem tem correção
-return agora.flatMap(({ alunoId, nome, acertos, total }) => {
+return [...agora, ...antes.map((aluno) => ({ ...aluno, nome: 'transferido', acertos: -1 }))].flatMap(({ alunoId, nome, acertos, total }) => {
```
```mutacao
arquivo: docs/runbook.md
teste: apps/api/src/atividade/correcao/substituicao.int.test.ts › o runbook não repete
--- volta-da-correcao-e-atencao-5.0: bloco, antes de subir o código anterior
+-- volta-da-correcao-e-atencao-5.0: bloco, antes de subir o código anterior
+-- volta-da-correcao-e-atencao-5.0: cópia
```
```mutacao
arquivo: docs/runbook.md
teste: apps/api/src/atividade/correcao/substituicao.int.test.ts › o runbook não repete
-## Voltar o código depois da camada-ia 1.0 (rollback)
+## Voltar o código depois da correcao-e-atencao 5.0 (rollback)
```
```mutacao
arquivo: apps/api/src/atividade/correcao/substituicao.int.test.ts
teste: apps/api/src/atividade/correcao/substituicao.int.test.ts › nenhuma linha de log
falha: linhasDeLog.length
-api = await subirApi(medidor.medidor, { ambiente: { LIMITE_REQ_USUARIO_MIN: '2000', LIMITE_REQ_ESCOLA_MIN: '2000' } }, linhasDeLog)
+api = await subirApi(medidor.medidor, { ambiente: { LIMITE_REQ_USUARIO_MIN: '2000', LIMITE_REQ_ESCOLA_MIN: '2000' } }, [])
```
```mutacao
arquivo: apps/api/src/atividade/correcao/lote.ts
teste: apps/api/src/atividade/correcao/lote.test.ts › o que o registro guarda da recorreção
-questoes: [...recorrecao.questoes],
+questoes: [],
```
```mutacao
arquivo: apps/api/src/atividade/correcao/correcao.service.ts
teste: apps/api/src/atividade/correcao/substituicao.int.test.ts › o anterior passa a
-await this.#substituirOAprovado(correcoes, lote)
 if (!(await correcoes.aprovar(entregaId))) throw new DomainException(ErrorCode.ENTREGA_JA_DECIDIDA)
+await this.#substituirOAprovado(correcoes, lote)
```

```mutacao
arquivo: apps/api/src/atividade/correcao/correcao.service.ts
teste: apps/api/src/atividade/correcao/substituicao.int.test.ts › o lote que nasceu no gabarito já corrigido
-if (lote.substituiId === null) {
+if (false) {
```

```mutacao
arquivo: apps/api/src/atividade/correcao/correcao.service.ts
teste: apps/api/src/atividade/correcao/substituicao.int.test.ts › traz as questões, quem corrigiu e quando
-return questoes.length === 0 ? undefined : { questoes }
+return { questoes }
```

```mutacao
arquivo: apps/api/src/atividade/correcao/correcao.service.ts
teste: apps/api/src/atividade/correcao/substituicao.int.test.ts › o lote que nasceu no gabarito já corrigido
-const gabaritoAgora = gabaritoDoLote(lote.gabarito, doArtefato)
+const gabaritoAgora = doArtefato
```

```mutacao
arquivo: apps/api/src/atividade/correcao/correcao.service.ts
teste: apps/api/src/atividade/correcao/substituicao.int.test.ts › o lote que nasceu no gabarito já corrigido
-const questoes = questoesRecorrigidas(doArtefato, gabaritoAgora)
+const questoes = questoesRecorrigidas(gabaritoAgora, gabaritoAgora)
```

```mutacao
arquivo: apps/api/src/atividade/correcao/correcao.service.ts
teste: apps/api/src/atividade/correcao/substituicao.int.test.ts › o segundo recorrigido, sobre um aprovado que já foi corrigido
 if (substituido === undefined) throw new InvariantException('lote substituído não achado')
-const questoes = questoesRecorrigidas(gabaritoDoLote(substituido.gabarito, doArtefato), gabaritoAgora)
+const questoes = questoesRecorrigidas(doArtefato, gabaritoAgora)
```

```mutacao
arquivo: apps/api/src/atividade/correcao/correcao.service.ts
teste: apps/api/src/atividade/correcao/substituicao.int.test.ts › devolvida à alternativa do aprovado
-if (questoes.length === 0) return undefined
```

```mutacao
arquivo: apps/api/src/atividade/correcao/correcao.service.ts
teste: apps/api/src/atividade/correcao/substituicao.int.test.ts › traz as questões, quem corrigiu e quando
-alunosQueMudaram(await correcoes.correcoesDoLote(substituido.entregaId), doLote)
+alunosQueMudaram(doLote, doLote)
```

```mutacao
arquivo: apps/api/src/atividade/correcao/correcao.service.ts
teste: apps/api/src/atividade/correcao/substituicao.int.test.ts › que a escola já eliminou sai sem nome
 if (corrigida === undefined) throw new InvariantException('correção do gabarito do lote não achada')
-return { numero, de, para, corrigidoPor: corrigida.nome === null ? null : { nome: corrigida.nome }, corrigidoEm: corrigida.corrigidoEm.toISOString() }
+return { numero, de, para, corrigidoPor: { nome: corrigida.nome ?? 'Sem nome' }, corrigidoEm: corrigida.corrigidoEm.toISOString() }
```

```mutacao
arquivo: apps/api/src/atividade/correcao/correcao.service.ts
teste: apps/api/src/atividade/correcao/substituicao.int.test.ts › traz as questões, quem corrigiu e quando
-return { numero, de, para, corrigidoPor: corrigida.nome === null ? null : { nome: corrigida.nome }, corrigidoEm: corrigida.corrigidoEm.toISOString() }
+return { numero, de, para, corrigidoPor: null, corrigidoEm: corrigida.corrigidoEm.toISOString() }
```

```mutacao
arquivo: apps/api/src/atividade/correcao/correcao.service.ts
teste: apps/api/src/atividade/correcao/substituicao.int.test.ts › traz as questões, quem corrigiu e quando
-ultimaCorrecaoDaQuestao(montado.correcoesDoGabarito, numero, para)
+ultimaCorrecaoDaQuestao(montado.correcoesDoGabarito, numero, de)
```

```mutacao
arquivo: apps/api/src/atividade/correcao/correcao.service.ts
teste: apps/api/src/atividade/correcao/substituicao.int.test.ts › traz as questões, quem corrigiu e quando
-...(recorrecao.substituicao === undefined ? {} : { substitui: recorrecao.substituicao.substitui, alunosQueMudaram: [...recorrecao.substituicao.alunosQueMudaram] }),
```

```mutacao
arquivo: apps/api/src/atividade/correcao/correcao.service.ts
teste: apps/api/src/atividade/correcao/substituicao.int.test.ts › traz as questões, quem corrigiu e quando
-alunosQueMudaram: [...recorrecao.substituicao.alunosQueMudaram]
+alunosQueMudaram: []
```

```mutacao
arquivo: apps/api/src/atividade/correcao/correcao.service.ts
teste: apps/api/src/atividade/correcao/substituicao.int.test.ts › traz as questões, quem corrigiu e quando
-...(montado.recorrecao === undefined ? {} : { recorrecao: this.#recorrecaoDaTela(montado, montado.recorrecao) }),
```

```mutacao
arquivo: apps/api/src/atividade/correcao/correcao.service.ts
teste: apps/api/src/atividade/correcao/substituicao.int.test.ts › traz as questões, quem corrigiu e quando
-correcoesDoGabarito: registros,
+correcoesDoGabarito: [],
```

```mutacao
arquivo: apps/api/src/atividade/correcao/correcao.service.ts
teste: apps/api/src/atividade/correcao/substituicao.int.test.ts › com duas validações e
-if (lote.substituiId !== null && !(await correcoes.substituir(lote.substituiId, lote.atividadeAplicadaId))) throw new DomainException(ErrorCode.CONFLITO)
```

```mutacao
arquivo: apps/api/src/atividade/correcao/correcao.service.ts
teste: apps/api/src/atividade/correcao/substituicao.int.test.ts › o lote que nasceu no gabarito já corrigido
-if (lote.substituiId !== null && !(await correcoes.substituir(lote.substituiId, lote.atividadeAplicadaId))) throw new DomainException(ErrorCode.CONFLITO)
+if (!(await correcoes.substituir(lote.substituiId, lote.atividadeAplicadaId))) throw new DomainException(ErrorCode.CONFLITO)
```

```mutacao
arquivo: apps/api/src/atividade/correcao/correcao.service.ts
teste: apps/api/src/atividade/correcao/substituicao.int.test.ts › só é trocado se está
-if (lote.substituiId !== null && !(await correcoes.substituir(lote.substituiId, lote.atividadeAplicadaId))) throw new DomainException(ErrorCode.CONFLITO)
+if (lote.substituiId !== null) await correcoes.substituir(lote.substituiId, lote.atividadeAplicadaId)
```

```mutacao
arquivo: apps/api/src/atividade/correcao/correcao.service.ts
teste: apps/api/src/atividade/correcao/substituicao.int.test.ts › com duas validações e
-...(lote.substituiId === null ? {} : { substituiu: lote.substituiId }),
```

```mutacao
arquivo: apps/api/src/atividade/correcao/correcao.service.ts
teste: apps/api/src/atividade/correcao/substituicao.int.test.ts › o lote que nasceu no gabarito já corrigido
-...(lote.substituiId === null ? {} : { substituiu: lote.substituiId }),
+substituiu: lote.substituiId,
```

```mutacao
arquivo: packages/core/src/auditoria/acoes.ts
teste: apps/api/src/atividade/correcao/substituicao.int.test.ts › com duas validações e
-substituiu: z.uuid().optional(),
```

```mutacao
arquivo: apps/api/src/atividade/correcao/correcao.repository.ts
teste: apps/api/src/atividade/correcao/substituicao.int.test.ts › com duas validações e
-substituiId: entrega.substituiId,
+substituiId: sql<string | null>`null`,
```

```mutacao
arquivo: apps/api/src/atividade/correcao/correcao.repository.ts
teste: apps/api/src/atividade/correcao/substituicao.int.test.ts › só alcançam o lote da aplicação pedida
-.where(and(this.#escopo(), eq(entrega.id, substituiId), eq(entrega.atividadeAplicadaId, atividadeAplicadaId)))
+.where(and(eq(entrega.id, substituiId), eq(entrega.atividadeAplicadaId, atividadeAplicadaId)))
```

```mutacao
arquivo: apps/api/src/atividade/correcao/correcao.repository.ts
teste: apps/api/src/atividade/correcao/substituicao.int.test.ts › só alcançam o lote da aplicação pedida
-.where(and(this.#escopo(), eq(entrega.id, substituiId), eq(entrega.atividadeAplicadaId, atividadeAplicadaId)))
+.where(and(this.#escopo(), eq(entrega.atividadeAplicadaId, atividadeAplicadaId)))
```

```mutacao
arquivo: apps/api/src/atividade/correcao/correcao.repository.ts
teste: apps/api/src/atividade/correcao/substituicao.int.test.ts › só alcançam o lote da aplicação pedida
-.where(and(this.#escopo(), eq(entrega.id, substituiId), eq(entrega.atividadeAplicadaId, atividadeAplicadaId)))
+.where(and(this.#escopo(), eq(entrega.id, substituiId)))
```

```mutacao
arquivo: apps/api/src/atividade/correcao/correcao.repository.ts
teste: apps/api/src/atividade/correcao/substituicao.int.test.ts › só alcançam o lote da aplicação pedida
-.where(and(this.#escopo(), eq(entrega.id, substituiId), eq(entrega.atividadeAplicadaId, atividadeAplicadaId), eq(entrega.estado, 'aprovada')))
+.where(and(eq(entrega.id, substituiId), eq(entrega.atividadeAplicadaId, atividadeAplicadaId), eq(entrega.estado, 'aprovada')))
```

```mutacao
arquivo: apps/api/src/atividade/correcao/correcao.repository.ts
teste: apps/api/src/atividade/correcao/substituicao.int.test.ts › só alcançam o lote da aplicação pedida
-.where(and(this.#escopo(), eq(entrega.id, substituiId), eq(entrega.atividadeAplicadaId, atividadeAplicadaId), eq(entrega.estado, 'aprovada')))
+.where(and(this.#escopo(), eq(entrega.atividadeAplicadaId, atividadeAplicadaId), eq(entrega.estado, 'aprovada')))
```

```mutacao
arquivo: apps/api/src/atividade/correcao/correcao.repository.ts
teste: apps/api/src/atividade/correcao/substituicao.int.test.ts › só alcançam o lote da aplicação pedida
-.where(and(this.#escopo(), eq(entrega.id, substituiId), eq(entrega.atividadeAplicadaId, atividadeAplicadaId), eq(entrega.estado, 'aprovada')))
+.where(and(this.#escopo(), eq(entrega.id, substituiId), eq(entrega.estado, 'aprovada')))
```

```mutacao
arquivo: apps/api/src/atividade/correcao/correcao.repository.ts
teste: apps/api/src/atividade/correcao/substituicao.int.test.ts › só é trocado se está
-.where(and(this.#escopo(), eq(entrega.id, substituiId), eq(entrega.atividadeAplicadaId, atividadeAplicadaId), eq(entrega.estado, 'aprovada')))
+.where(and(this.#escopo(), eq(entrega.id, substituiId), eq(entrega.atividadeAplicadaId, atividadeAplicadaId)))
```

```mutacao
arquivo: apps/api/src/atividade/correcao/correcao.repository.ts
teste: apps/api/src/atividade/correcao/substituicao.int.test.ts › só alcançam o lote da aplicação pedida
-return substituidas.length > 0
+return true
```

```mutacao
arquivo: apps/api/src/atividade/correcao/correcao.repository.ts
teste: apps/api/src/atividade/correcao/substituicao.int.test.ts › com duas validações e
-.set({ estado: 'substituida' })
+.set({ estado: 'rejeitada' })
```

```mutacao
arquivo: packages/core/src/atividade/gabarito.repository.ts
teste: apps/api/src/atividade/correcao/substituicao.int.test.ts › traz as questões, quem corrigiu e quando
-.leftJoin(usuario, and(eq(usuario.escolaId, gabaritoCorrigido.escolaId), eq(usuario.id, gabaritoCorrigido.corrigidoPor)))
+.leftJoin(usuario, and(eq(usuario.escolaId, gabaritoCorrigido.escolaId), eq(usuario.id, gabaritoCorrigido.id)))
```

```mutacao
arquivo: apps/api/src/atividade/correcao/lote.ts
teste: apps/api/src/atividade/correcao/lote.test.ts › o apresentado leva a recorreção
-...(dados.recorrecao === undefined ? {} : { recorrecao: dados.recorrecao }),
```

```mutacao
arquivo: apps/api/src/atividade/correcao/lote.ts
teste: apps/api/src/atividade/correcao/lote.test.ts › o apresentado leva a recorreção
-...(dados.recorrecao === undefined ? {} : { recorrecao: dados.recorrecao }),
+recorrecao: dados.recorrecao,
```

```mutacao
arquivo: apps/api/src/atividade/correcao/lote.ts
teste: apps/api/src/atividade/correcao/lote.test.ts › as questões recorrigidas são
-return de === undefined || de === para ? [] : [{ numero: indice + 1, de, para }]
+return de === para ? [] : [{ numero: indice + 1, de, para }]
```

```mutacao
arquivo: apps/api/src/atividade/correcao/lote.ts
teste: apps/api/src/atividade/correcao/lote.test.ts › as questões recorrigidas são
-return de === undefined || de === para ? [] : [{ numero: indice + 1, de, para }]
+return de === undefined ? [] : [{ numero: indice + 1, de, para }]
```

```mutacao
arquivo: apps/api/src/atividade/correcao/lote.ts
teste: apps/api/src/atividade/correcao/lote.test.ts › quem mudou é quem tem correção
-return anterior === undefined || anterior.acertos === acertos ? [] : [{ alunoId, nome, antes: { acertos: anterior.acertos, total: anterior.total }, agora: { acertos, total } }]
+return anterior.acertos === acertos ? [] : [{ alunoId, nome, antes: { acertos: anterior.acertos, total: anterior.total }, agora: { acertos, total } }]
```

```mutacao
arquivo: apps/api/src/atividade/correcao/lote.ts
teste: apps/api/src/atividade/correcao/lote.test.ts › quem mudou é quem tem correção
-return anterior === undefined || anterior.acertos === acertos ? [] : [{ alunoId, nome, antes: { acertos: anterior.acertos, total: anterior.total }, agora: { acertos, total } }]
+return anterior === undefined ? [] : [{ alunoId, nome, antes: { acertos: anterior.acertos, total: anterior.total }, agora: { acertos, total } }]
```

```mutacao
arquivo: apps/api/src/atividade/correcao/lote.ts
teste: apps/api/src/atividade/correcao/lote.test.ts › a última correção da questão
-.filter((correcao) => correcao.questao === numero && correcao.alternativa === para)
+.filter((correcao) => correcao.alternativa === para)
```

```mutacao
arquivo: apps/api/src/atividade/correcao/lote.ts
teste: apps/api/src/atividade/correcao/lote.test.ts › a última correção da questão
-.filter((correcao) => correcao.questao === numero && correcao.alternativa === para)
+.filter((correcao) => correcao.questao === numero)
```

```mutacao
arquivo: apps/api/src/atividade/correcao/lote.ts
teste: apps/api/src/atividade/correcao/lote.test.ts › a última correção da questão
-.at(-1)
+.at(0)
```

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| `tenancy-guardian` 1ª | O filtro de escola no `leftJoin` de `usuario` em `registrosDaAplicacao` não tem teste que o distinga da junção sem ele; "se esse gatilho mudar um dia, o filtro passa a ser a única defesa" | Recusada: `usuario.id` é chave primária sozinho e o gatilho `exigir_equipe_da_escola` garante a escola na gravação; nenhum dado distingue as duas junções. Fica para a retro da funcionalidade (`/retro`) |
| `conformidade-reviewer` 1ª | Uma linha de auditoria de sistema para a volta; a tela que mostra lote rejeitado não deve exibir `decidida_por` como autor da rejeição quando a justificativa for a fixa do bloco | A auditoria de sistema muda contrato e roda fora do código (SQL à mão): `TODO.md`. A parte da tela vai para a tarefa 10.0, que lê `recorrecao` e mostra o lote rejeitado |
| `infra-guardian` 1ª | Registrar no `EXPLAIN` do caso o custo das duas leituras a mais do `GET …/correcao` com `substitui_id`, se a tela passar a ler em polling | Tarefa 10.0, que põe a tela a ler `recorrecao`; hoje o custo é do tamanho de uma turma |
| `infra-guardian` 1ª, `privacy-guardian` 1ª | `registrosDaAplicacao` também roda no `encerrar` (`encerramento.ts:123`), que não usa o nome do autor: uma variante sem a junção com `usuario` | `TODO.md`: muda a assinatura de um método de `packages/core` usado por outra tarefa; a junção é por chave primária e o nome não sai do `encerrar` |
| `conformidade-reviewer` 1ª | Registrada a ida ao `TODO.md`: a auditoria de sistema da volta e a tela que não mostra `decidida_por` como autor da rejeição | `TODO.md` (seção da 5.0) |
| `infra-guardian` 1ª, `privacy-guardian` 1ª | Registrada a ida ao `TODO.md`: `registrosDaAplicacao` sem a junção com `usuario` | `TODO.md` (seção da 5.0) |
| `revisor-geral` 2ª, `test-engineer` 2ª | O bloco SQL da volta não aguenta rodar duas vezes numa cadeia A→B→C: a segunda execução rejeitaria também o B e desfaria duas recorreções. Sugestão: o mesmo `not exists` da conferência no primeiro `update`, com um caso que rode o bloco duas vezes; ou dizer no "Não faça" que ele não se roda de novo | `TODO.md`, com o texto das duas saídas: muda o SQL que o caso prova e caduca todas as aprovações; a volta do código é procedimento do operador, rodada uma vez, e não vai ao ar com a 5.0 |
| `conformidade-reviewer` 2ª, `infra-guardian` 2ª, `test-engineer` 2ª | No runbook, "Antes de rodar o bloco, anote os ids" está escrito depois do bloco; a consulta dos ids não é rodada por nenhum caso | `TODO.md`, junto da linha anterior |
| `privacy-guardian` 2ª | O "Depois" manda registrar ids de lote no `TODO.md`, e o repositório é público: dizer no texto "nunca turma, escola por nome nem aluno" | `TODO.md`, junto das linhas anteriores |
| `privacy-guardian` 2ª, `infra-guardian` 2ª, `revisor-geral` 2ª, `test-engineer` 2ª | Linha em branco dupla em `docs/runbook.md`; crase dentro do nome do caso na tabela do `5_task.md` | Recusada: só aparência; ficam para a próxima edição desse trecho |
| `tenancy-guardian` 2ª, `revisor-geral` 2ª | Indentação de `correcao.int.test.ts:431-432` | Recusada: só aparência; o `lint` do portão não a reprova |
| `conformidade-reviewer` 2ª | Na 10.0, conferir que a coordenação não recebe o nome de quem corrigiu o gabarito somado por professor (regra 70, item 8) | Tarefa 10.0 (a que lê `recorrecao` na tela) |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-12-02 02:13:26 | 2026-12-02 02:14:01 | `tenancy-guardian` | 1 | APROVADO | a91853d8c32283e6a |
| 2026-12-02 02:13:30 | 2026-12-02 02:14:50 | `revisor-geral` | 1 | REPROVADO | a74b34ad27567a0dc |
| 2026-12-02 02:13:20 | 2026-12-02 02:14:53 | `conformidade-reviewer` | 1 | REPROVADO | a3ade89a309db4311 |
| 2026-12-02 02:13:24 | 2026-12-02 02:14:55 | `infra-guardian` | 1 | REPROVADO | a2f4ce3678d6c669f |
| 2026-12-02 02:13:22 | 2026-12-02 02:15:00 | `privacy-guardian` | 1 | REPROVADO | a327ea31b60d39667 |
| 2026-12-02 02:13:28 | 2026-12-02 02:15:46 | `test-engineer` | 1 | REPROVADO | a32e4765271b79583 |
| 2026-12-02 02:55:09 | 2026-12-02 02:55:28 | `tenancy-guardian` | 2 | APROVADO | a29bbbf9ba6ce127a |
| 2026-12-02 02:54:56 | 2026-12-02 02:55:39 | `privacy-guardian` | 2 | APROVADO | a8ee7128f01ad9ffd |
| 2026-12-02 02:54:48 | 2026-12-02 02:55:43 | `conformidade-reviewer` | 2 | APROVADO | a665086dd486ffe1b |
| 2026-12-02 02:55:03 | 2026-12-02 02:55:55 | `infra-guardian` | 2 | APROVADO | aa4201aad9776e631 |
| 2026-12-02 02:55:24 | 2026-12-02 02:56:19 | `revisor-geral` | 2 | APROVADO | a296d088474506e5b |
| 2026-12-02 02:55:17 | 2026-12-02 02:57:03 | `test-engineer` | 2 | APROVADO | a278f9038b51d2e30 |
