# Tarefa 6.0 — O professor corrige o gabarito de uma questão, e toda turma onde a atividade foi aplicada é recorrigida

**Funcionalidade:** correcao-e-atencao · **Depende de:** 5.0
**Subagentes obrigatórios:** `tenancy-guardian`, `conformidade-reviewer`, `infra-guardian`, `privacy-guardian`
**Porte:** grande

## Objetivo

`POST …/:id/gabarito` grava a correção no original, aceita as abertas da alternativa nova e recorrige cada aplicação
encerrada; `GET …/:id/gabarito` mostra o que vale e as turmas.

## Contexto necessário

- `techspec.md` §4, §5 "Alcance antes de tudo", §5.1, §7, §7c, §10 (os 2 s)
- `prd.md` RF2, RF4, §6, §7; `cenarios.md` §3, a ordem das travas no topo
- `minha-atividade.repository.ts:253,271`, `folhas.repository.ts:121` (a resposta em `for share`)
- Revisão da spec (`tenancy-guardian`): turmas sem vínculo contadas por turma, nunca por questão e alternativa

## Subtarefas

- [x] 6.1 — A rota, alcance antes de tudo; `:id` sem lote, `NAO_ENCONTRADO`; questão fora, `ENTRADA_INVALIDA`
- [x] 6.2 — A transação da §5.1: artefato `for update`; o efetivo relido (`GABARITO_JA_E_ESTE`); aplicações por id,
  encerradas `for update`, abertas `for share`; grava; aceita as abertas da alternativa nova (`where estado = 'aberta'`);
  auditoria `gabarito.corrigido`; `corrigirLote` pelo estado relido
- [x] 6.3 — `GET …/gabarito`: das turmas, nome e estado; das sem vínculo, a contagem de abertas por turma
- [x] 6.4 — Métrica `correcao.gabarito.duracao`; o tempo de ~30 aplicações anotado, sem asserção; acima de 2 s,
  `DIVERGÊNCIA` (§10). Medido: 30 aplicações aprovadas de 45 alunos e 20 questões em 370 a 550 ms (caso `a medida`)
- [x] 6.5 — Testes

## Arquivos previstos

| Arquivo | Novo ou alterado |
|---|---|
| `apps/api/src/atividade/gabarito/gabarito.controller.ts`, `.service.ts`, `.repository.ts` | novo |
| `apps/api/src/atividade/atividade.module.ts`, `packages/core/src/atividade/gabarito.repository.ts`, `packages/core/src/auditoria/acoes.ts` | alterado |
| `apps/api/src/atividade/gabarito/gabarito.int.test.ts`, `gabarito-corridas.int.test.ts` | novo |

## Testes que provam a regra

`cenarios.md` §1 RF2 (a correção do gabarito), RF4 ("Na Q3…", "`GET …/gabarito`…"); §2, nas rotas do gabarito; §3 "Correção
× encerrar", "× resposta", "× correção". "Recusar × corrigir" é da 8.0.

| Cenário | Tipo | O que prova | O que distingue | Caso |
|---|---|---|---|---|
| 7A e 7B encerradas, 7C aberta | integração | 7A recalculada, 7B com pendente `substitui_id`; 7C encerra no efetivo | 7A pendente, 7B aprovada | `gabarito.int.test.ts › com 7A aprovada, 7B pendente e 7C aberta` (os cenários nomeiam pela letra; no caso, a aprovada é a do 2ºB, e a pendente, a do 2ºC) |
| pelo `:id` da adaptada | integração | grava no original; o lote do original e o da segunda chamada recorrigidos | — | `gabarito.int.test.ts › pelo `:id` da versão adaptada` |
| `sem_lote`, `esperando_a_funcao` | integração | o desfecho; suspensa, o registro gravado e as abertas aceitas | — | `gabarito.int.test.ts › com a função suspensa, o gabarito grava` (os dois desfechos); `› com 7A aprovada` (`sem_lote` da aberta) |
| `:id` sem lote | integração | `NAO_ENCONTRADO`, nada gravado | aberta, e encerrada sem tentativa | `gabarito.int.test.ts › o `:id` sem lote (a aberta, e a encerrada sem ninguém)` |
| B → C → D; D de novo | integração | efetivo D, `anterior` C; D de novo, `GABARITO_JA_E_ESTE`, nada gravado | C de novo é correção válida, com `anterior` D | `gabarito.int.test.ts › B → C → D` (também a questão 6, `ENTRADA_INVALIDA`, e o C depois do D) |
| aceitar por alternativa | integração | as de C aceitas nas duas turmas, com `gabarito_corrigido_id`; D e outra questão intactas | a recusada que marca C | `gabarito.int.test.ts › aceita as abertas da questão que marcaram a alternativa nova` (e a de outra atividade fica aberta) |
| auditoria | integração | os campos, só ids; a cadeia na consulta | a lista de aceitas sem a recusada nem a de D | `gabarito.int.test.ts › a auditoria `gabarito.corrigido` diz quem` |
| `GET …/gabarito` | integração | efetivo e correções; outras turmas, nome e estado; contagem por turma | outra turma com um aluno só | `gabarito.int.test.ts › `GET …/gabarito` traz o efetivo` |
| professor de B | integração | `NAO_ENCONTRADO` | a alternativa efetiva; a questão 9 | `gabarito.int.test.ts › a professora de outra escola recebe` |
| vínculo encerrado, outra disciplina, aluno | integração | `NAO_ENCONTRADO` no `POST` e no `GET` | a aplicação existe | `gabarito.int.test.ts › com o vínculo encerrado naquela turma e aberto em outra` (também pendente e coordenação) |
| duas disciplinas na mesma turma | integração | lê e corrige | só uma das duas é a da atividade, e a outra é vinculada primeiro | `gabarito.int.test.ts › a professora com duas disciplinas na mesma turma` |
| sem ano em curso | integração | `NAO_ENCONTRADO` no `gabarito` e no `correcao`; nada gravado | — | `gabarito.int.test.ts › a escola sem ano em curso` |
| repository | integração | o gabarito e as aplicações do artefato com ids da B: vazio | escola e ano trocados, cada um | `gabarito.int.test.ts › no repository, os ids da dona com a escola ou o ano trocado` (ids da dona lidos com a escola ou o ano de outra: o mesmo cruzamento) |
| clique duplo | integração | uma linha; o outro `GABARITO_JA_E_ESTE` | `esperarNaTrava` no artefato | `gabarito-corridas.int.test.ts › clique duplo` (a consulta que esperava é conferida depois do efeito) |
| questões diferentes juntas | integração | as duas no `gabarito`, duas linhas | — | `gabarito-corridas.int.test.ts › duas correções de questões diferentes ao mesmo tempo` |
| correção × encerrar | integração | nenhum lote no gabarito antigo sem substituto | as duas ordens | `gabarito-corridas.int.test.ts › correção × encerrar, o encerrar primeiro` e `› correção × encerrar, a correção primeiro` |
| a resposta da 7C não espera | integração | `pg_locks` sem a resposta esperando | sem prazo de relógio | `gabarito-corridas.int.test.ts › a resposta da prova aberta noutra turma não espera a correção` |
| `ja_no_gabarito` (divergência) | integração | responde `recorrigida`, nada escrito, fora da auditoria e da métrica | o recorrigido rejeitado | `gabarito.int.test.ts › com o recorrigido rejeitado, voltar ao gabarito do aprovado` |
| as duas métricas | integração | duração em segundos de todo pedido, e aplicações recorrigidas, só com a escola | o pedido recusado conta na duração | `gabarito.int.test.ts › com o recorrigido rejeitado, voltar ao gabarito do aprovado` |
| dois "Corrigir de novo" (da 4.0) | integração | um pendente só, que substitui o aprovado | ordem forçada no insert do lote | `gabarito-corridas.int.test.ts › dois "Corrigir de novo" ao mesmo tempo` |
| `EXPLAIN` das aplicações do artefato | integração | a chave primária e o `artefato_origem_idx` no artefato, o índice da aplicação, os compostos a partir da escola, sem varrer | o `.toSQL()` da consulta do repository | `gabarito.int.test.ts › o `EXPLAIN` das aplicações do artefato` |
| a medida (6.4) | integração | 30 aplicações de 45 alunos e 20 questões recorrigidas; o tempo impresso | todas aprovadas: o pior caso | `gabarito.int.test.ts › 30 aplicações de 45 alunos e 20 questões` |
| a suspensão que não responde | unidade | a consulta que falha não vira "suspensa" nem "ativa" | `IA_INDISPONIVEL` | `funcao-suspension-check.test.ts › a consulta da suspensão que falha` |

## Como testar

- `correcao.int.test.ts › a atividade sem lote…`; `segunda-chamada.int.test.ts:415` (sem ano), `:425` (repository)
- `esperarNaTrava`, `WriteBlockTrigger` (`apps/api/test/write-block-trigger.ts`)
- `aplicarAtividade`, `criarVersaoAdaptada`, `encerrarAtividade`, `aprovarOLote`; contestações por SQL (rota na 7.0)
- `npx vitest run --project integracao apps/api/src/atividade/gabarito/gabarito.int.test.ts`

## Autoconferência

As treze perguntas do modelo (`.claude/skills/criar-tasks/task-template.md`), respondidas por escrito no plano antes de codar.

## Fora do escopo desta tarefa

Contestar (7.0); recusar e a corrida com a recusa (8.0); a tela (10.0); a explicação (9.0).

## Divergências resolvidas nesta tarefa

| Divergência | Motivo | Onde está na spec (`techspec.md` §, id do `cenarios.md`, documento da seção 11) |
|---|---|---|
| A aplicação cujo lote vigente já está no gabarito que passou a valer responde `recorrigida`, sem escrita, e fica fora de `aplicacoesRecorrigidas` e do contador | O contrato só tem os três resultados, e o caso existe: aprovado em B, recorrigido em C rejeitado, correção de volta a B; ou o pendente que a suspensão deixou para trás | `techspec.md` §4, "O gabarito pela rota (6.0)"; `cenarios.md`: não descreve |
| O `GET …/gabarito` leva `turmaNome` em cada aplicação (o contrato da 1.0 não tinha) | A subtarefa 6.3 e o cenário pedem a turma com o nome | `techspec.md` §4, "O gabarito pela rota (6.0)"; `cenarios.md` RF4, "de cada turma, só nome e estado do lote" |
| Segunda métrica, o contador `correcao.gabarito.recorrigidas` | A spec nomeia `correcao.gabarito.duracao`; as "aplicações recorrigidas" não cabem no mesmo instrumento | `techspec.md` §7c, "Carga"; `cenarios.md`: não descreve |
| A auditoria `gabarito.corrigido` é gravada depois do `corrigirLote`, na mesma transação; a suspensão é consultada antes da transação | Ela leva a lista das aplicações em que um lote foi escrito; consultar a suspensão dentro pediria outra conexão com as travas na mão | `techspec.md` §5.1 (item 1 do "Fluxo"); `cenarios.md`: não descreve |
| A mutação "tirar a trava do artefato" não deixa vermelho o caso das questões diferentes | A aplicação do `:id`, encerrada, é travada `for update` pelas duas correções e já as põe em fila; a trava do artefato se prova no clique duplo | `cenarios.md` §3, linha "Correção × correção, questões diferentes" (coluna da mutação corrigida); `techspec.md` §5.1 |

## Mutações

--faltando: 0 linhas (80 blocos, 7 motivos)

Cada bloco sai de uma cláusula que o diff acrescenta e roda o caso que o nome diz. Os de `gabarito.repository.ts` provam o escopo (escola, ano e id de cada consulta, com o repository chamado com a escola e o ano trocados, e com outra atividade na mesma escola), o vínculo, as travas e os filtros das contestações; os de `gabarito.service.ts`, o alcance antes do valor, o efetivo, a recorreção por aplicação, a auditoria, as métricas e a força de cada trava; os demais, a fiação e o `corrigirLote`.

Sem bloco, com o motivo (cada termo em crase, como o `--faltando` o procura):

- `eq(artefato.escolaId, atividadeAplicada.escolaId)` e `eq(artefato.anoLetivoId, atividadeAplicada.anoLetivoId)`, nas junções com o artefato de `aplicacaoNoAlcance` e de `lock`: a FK `atividade_aplicada_artefato_do_ano_da_escola_fk` garante que o artefato da aplicação é da mesma escola e do mesmo ano, e o `artefato.id` é UUID; nenhum dado semeável distingue a junção com o termo da sem ele. Repetem o escopo (regra 10, item 3), e o do `where` tem bloco.
- `eq(atividadeAplicada.escolaId, artefato.escolaId)` e `eq(atividadeAplicada.anoLetivoId, artefato.anoLetivoId)`, na junção das aplicações do artefato: a mesma FK, pelo outro lado.
- `eq(usuario.escolaId, gabaritoCorrigido.escolaId)`, na junção do autor: o `usuario.id` é UUID e o gatilho `exigir_equipe_da_escola` confere a escola do autor na gravação.
- `eq(turma.id, atividadeAplicada.turmaId)` tem bloco (a junção fica só com a escola); `eq(turma.escolaId, atividadeAplicada.escolaId)`: a FK `atividade_aplicada_turma_do_ano_da_escola_fk` e o `turma.id` UUID.
- `eq(atividadeAplicada.escolaId, contestacaoDeQuestao.escolaId)` e `eq(atividadeAplicada.anoLetivoId, contestacaoDeQuestao.anoLetivoId)`, na contagem por turma: a contestação tem FK composta com a tentativa, da mesma escola, ano e aplicação (`contestacao_de_questao_tentativa_fk`).
- `linha === undefined`, o `if` que lança `InvariantException('correção do gabarito não gravada')`: a linha é o contexto do bloco do id devolvido, porque o ramo não se alcança com dado (`insert … returning` sem `on conflict`: a escrita que falha lança antes); é o estreitamento do tipo.
- `erro instanceof DomainException`, em `estaSuspensa`: `exigirFuncaoAtiva` só lança `LLMError` (que é `DomainException`); nenhum erro de outra classe com `codigo` `FUNCAO_SUSPENSA` chega ali. O outro termo tem bloco: a falha da consulta (`IA_INDISPONIVEL`) não vira suspensa.

```mutacao
arquivo: apps/api/src/atividade/gabarito/gabarito.repository.ts
teste: apps/api/src/atividade/gabarito/gabarito.int.test.ts › traz o efetivo, as correções com quem e quando
 .select({ id: atividadeAplicada.id, originalId: sql<string>`coalesce(${artefato.origemId}, ${artefato.id})`, loteId: idDoLoteDaTela(atividadeAplicada) })
 .from(atividadeAplicada)
-.innerJoin(artefato, and(eq(artefato.escolaId, atividadeAplicada.escolaId), eq(artefato.anoLetivoId, atividadeAplicada.anoLetivoId), eq(artefato.id, atividadeAplicada.artefatoId)))
+.innerJoin(artefato, and(eq(artefato.escolaId, atividadeAplicada.escolaId), eq(artefato.anoLetivoId, atividadeAplicada.anoLetivoId)))
```

```mutacao
arquivo: apps/api/src/atividade/gabarito/gabarito.repository.ts
teste: apps/api/src/atividade/gabarito/gabarito.int.test.ts › os ids da dona com a escola ou o ano trocado
 and(
-eq(atividadeAplicada.escolaId, requireEscolaId()),
+
```

```mutacao
arquivo: apps/api/src/atividade/gabarito/gabarito.repository.ts
teste: apps/api/src/atividade/gabarito/gabarito.int.test.ts › os ids da dona com a escola ou o ano trocado
 eq(atividadeAplicada.escolaId, requireEscolaId()),
-eq(atividadeAplicada.anoLetivoId, requireAnoEmCurso()),
+
```

```mutacao
arquivo: apps/api/src/atividade/gabarito/gabarito.repository.ts
teste: apps/api/src/atividade/gabarito/gabarito.int.test.ts › o `:id` sem lote
-eq(atividadeAplicada.id, atividadeAplicadaId),
+
```

```mutacao
arquivo: apps/api/src/atividade/gabarito/gabarito.repository.ts
teste: apps/api/src/atividade/gabarito/gabarito.int.test.ts › com o vínculo encerrado naquela turma
-comVinculoConfirmadoDoProfessor(this.banco, atividadeAplicada, disciplinaDoArtefato(this.banco, atividadeAplicada)),
```

```mutacao
arquivo: apps/api/src/atividade/gabarito/gabarito.repository.ts
teste: apps/api/src/atividade/gabarito/gabarito.int.test.ts › o `:id` sem lote
-return linha === undefined ? undefined : { id: linha.id, originalId: linha.originalId, temLote: linha.loteId !== null }
+return linha === undefined ? undefined : { id: linha.id, originalId: linha.originalId, temLote: true }
```

```mutacao
arquivo: apps/api/src/atividade/gabarito/gabarito.repository.ts
teste: apps/api/src/atividade/gabarito/gabarito.int.test.ts › os ids da dona com a escola ou o ano trocado
-.where(and(eq(artefato.escolaId, requireEscolaId()), eq(artefato.anoLetivoId, requireAnoEmCurso()), eq(artefato.id, artefatoId)))
+.where(and(eq(artefato.anoLetivoId, requireAnoEmCurso()), eq(artefato.id, artefatoId)))
```

```mutacao
arquivo: apps/api/src/atividade/gabarito/gabarito.repository.ts
teste: apps/api/src/atividade/gabarito/gabarito.int.test.ts › os ids da dona com a escola ou o ano trocado
-.where(and(eq(artefato.escolaId, requireEscolaId()), eq(artefato.anoLetivoId, requireAnoEmCurso()), eq(artefato.id, artefatoId)))
+.where(and(eq(artefato.escolaId, requireEscolaId()), eq(artefato.id, artefatoId)))
```

```mutacao
arquivo: apps/api/src/atividade/gabarito/gabarito.repository.ts
teste: apps/api/src/atividade/gabarito/gabarito.int.test.ts › traz o efetivo, as correções com quem e quando
-.where(and(eq(artefato.escolaId, requireEscolaId()), eq(artefato.anoLetivoId, requireAnoEmCurso()), eq(artefato.id, artefatoId)))
+.where(and(eq(artefato.escolaId, requireEscolaId()), eq(artefato.anoLetivoId, requireAnoEmCurso())))
```

```mutacao
arquivo: apps/api/src/atividade/gabarito/gabarito.repository.ts
teste: apps/api/src/atividade/gabarito/gabarito-corridas.int.test.ts › clique duplo
falha: status: 409, codigo: 'GABARITO_JA_E_ESTE'
-const [linha] = await this.#artefato(artefatoId).for('update')
+const [linha] = await this.#artefato(artefatoId)
```

```mutacao
arquivo: apps/api/src/atividade/gabarito/gabarito.repository.ts
teste: apps/api/src/atividade/gabarito/gabarito.int.test.ts › traz o efetivo, as correções com quem e quando
-.leftJoin(usuario, and(eq(usuario.escolaId, gabaritoCorrigido.escolaId), eq(usuario.id, gabaritoCorrigido.corrigidoPor)))
+.leftJoin(usuario, eq(usuario.escolaId, gabaritoCorrigido.escolaId))
```

```mutacao
arquivo: apps/api/src/atividade/gabarito/gabarito.repository.ts
teste: apps/api/src/atividade/gabarito/gabarito.int.test.ts › os ids da dona com a escola ou o ano trocado
-.where(and(eq(gabaritoCorrigido.escolaId, requireEscolaId()), eq(gabaritoCorrigido.anoLetivoId, requireAnoEmCurso()), eq(gabaritoCorrigido.artefatoId, artefatoId)))
+.where(and(eq(gabaritoCorrigido.anoLetivoId, requireAnoEmCurso()), eq(gabaritoCorrigido.artefatoId, artefatoId)))
```

```mutacao
arquivo: apps/api/src/atividade/gabarito/gabarito.repository.ts
teste: apps/api/src/atividade/gabarito/gabarito.int.test.ts › os ids da dona com a escola ou o ano trocado
-.where(and(eq(gabaritoCorrigido.escolaId, requireEscolaId()), eq(gabaritoCorrigido.anoLetivoId, requireAnoEmCurso()), eq(gabaritoCorrigido.artefatoId, artefatoId)))
+.where(and(eq(gabaritoCorrigido.escolaId, requireEscolaId()), eq(gabaritoCorrigido.artefatoId, artefatoId)))
```

```mutacao
arquivo: apps/api/src/atividade/gabarito/gabarito.repository.ts
teste: apps/api/src/atividade/gabarito/gabarito.int.test.ts › traz o efetivo, as correções com quem e quando
-.where(and(eq(gabaritoCorrigido.escolaId, requireEscolaId()), eq(gabaritoCorrigido.anoLetivoId, requireAnoEmCurso()), eq(gabaritoCorrigido.artefatoId, artefatoId)))
+.where(and(eq(gabaritoCorrigido.escolaId, requireEscolaId()), eq(gabaritoCorrigido.anoLetivoId, requireAnoEmCurso())))
```

```mutacao
arquivo: apps/api/src/atividade/gabarito/gabarito.repository.ts
teste: apps/api/src/atividade/gabarito/gabarito.int.test.ts › os ids da dona com a escola ou o ano trocado
-return and(eq(artefato.escolaId, requireEscolaId()), eq(artefato.anoLetivoId, requireAnoEmCurso()), or(eq(artefato.id, originalId), eq(artefato.origemId, originalId)))
+return and(eq(artefato.anoLetivoId, requireAnoEmCurso()), or(eq(artefato.id, originalId), eq(artefato.origemId, originalId)))
```

```mutacao
arquivo: apps/api/src/atividade/gabarito/gabarito.repository.ts
teste: apps/api/src/atividade/gabarito/gabarito.int.test.ts › os ids da dona com a escola ou o ano trocado
-return and(eq(artefato.escolaId, requireEscolaId()), eq(artefato.anoLetivoId, requireAnoEmCurso()), or(eq(artefato.id, originalId), eq(artefato.origemId, originalId)))
+return and(eq(artefato.escolaId, requireEscolaId()), or(eq(artefato.id, originalId), eq(artefato.origemId, originalId)))
```

```mutacao
arquivo: apps/api/src/atividade/gabarito/gabarito.repository.ts
teste: apps/api/src/atividade/gabarito/gabarito.int.test.ts › traz o efetivo, as correções com quem e quando
-return and(eq(artefato.escolaId, requireEscolaId()), eq(artefato.anoLetivoId, requireAnoEmCurso()), or(eq(artefato.id, originalId), eq(artefato.origemId, originalId)))
+return and(eq(artefato.escolaId, requireEscolaId()), eq(artefato.anoLetivoId, requireAnoEmCurso()))
```

```mutacao
arquivo: apps/api/src/atividade/gabarito/gabarito.repository.ts
teste: apps/api/src/atividade/gabarito/gabarito.int.test.ts › pelo `:id` da versão adaptada
-return and(eq(artefato.escolaId, requireEscolaId()), eq(artefato.anoLetivoId, requireAnoEmCurso()), or(eq(artefato.id, originalId), eq(artefato.origemId, originalId)))
+return and(eq(artefato.escolaId, requireEscolaId()), eq(artefato.anoLetivoId, requireAnoEmCurso()), eq(artefato.origemId, originalId))
```

```mutacao
arquivo: apps/api/src/atividade/gabarito/gabarito.repository.ts
teste: apps/api/src/atividade/gabarito/gabarito.int.test.ts › pelo `:id` da versão adaptada
-return and(eq(artefato.escolaId, requireEscolaId()), eq(artefato.anoLetivoId, requireAnoEmCurso()), or(eq(artefato.id, originalId), eq(artefato.origemId, originalId)))
+return and(eq(artefato.escolaId, requireEscolaId()), eq(artefato.anoLetivoId, requireAnoEmCurso()), eq(artefato.id, originalId))
```

```mutacao
arquivo: apps/api/src/atividade/gabarito/gabarito.repository.ts
teste: apps/api/src/atividade/gabarito/gabarito.int.test.ts › traz o efetivo, as correções com quem e quando
-return and(eq(atividadeAplicada.escolaId, artefato.escolaId), eq(atividadeAplicada.anoLetivoId, artefato.anoLetivoId), eq(atividadeAplicada.artefatoId, artefato.id))
+return and(eq(atividadeAplicada.escolaId, artefato.escolaId), eq(atividadeAplicada.anoLetivoId, artefato.anoLetivoId))
```

```mutacao
arquivo: apps/api/src/atividade/gabarito/gabarito.repository.ts
teste: apps/api/src/atividade/gabarito/gabarito.int.test.ts › os ids da dona com a escola ou o ano trocado
 .innerJoin(atividadeAplicada, this.#aplicacaoDoArtefato())
-.where(this.#doOriginal(originalId))
+.where(eq(artefato.escolaId, requireEscolaId()))
```

```mutacao
arquivo: apps/api/src/atividade/gabarito/gabarito.repository.ts
teste: apps/api/src/atividade/gabarito/gabarito.int.test.ts › os ids da dona com a escola ou o ano trocado
 .select({ id: atividadeAplicada.id, turmaId: atividadeAplicada.turmaId, estado: atividadeAplicada.estado, disciplinaId: artefato.disciplinaId, conteudo: artefato.conteudo, modo: atividadeAplicada.modo })
 .from(atividadeAplicada)
-.innerJoin(artefato, and(eq(artefato.escolaId, atividadeAplicada.escolaId), eq(artefato.anoLetivoId, atividadeAplicada.anoLetivoId), eq(artefato.id, atividadeAplicada.artefatoId)))
+.innerJoin(artefato, and(eq(artefato.escolaId, atividadeAplicada.escolaId), eq(artefato.anoLetivoId, atividadeAplicada.anoLetivoId)))
```

```mutacao
arquivo: apps/api/src/atividade/gabarito/gabarito.repository.ts
teste: apps/api/src/atividade/gabarito/gabarito.int.test.ts › os ids da dona com a escola ou o ano trocado
-.where(and(eq(atividadeAplicada.escolaId, requireEscolaId()), eq(atividadeAplicada.anoLetivoId, requireAnoEmCurso()), eq(atividadeAplicada.id, atividadeAplicadaId)))
+.where(and(eq(atividadeAplicada.anoLetivoId, requireAnoEmCurso()), eq(atividadeAplicada.id, atividadeAplicadaId)))
```

```mutacao
arquivo: apps/api/src/atividade/gabarito/gabarito.repository.ts
teste: apps/api/src/atividade/gabarito/gabarito.int.test.ts › os ids da dona com a escola ou o ano trocado
-.where(and(eq(atividadeAplicada.escolaId, requireEscolaId()), eq(atividadeAplicada.anoLetivoId, requireAnoEmCurso()), eq(atividadeAplicada.id, atividadeAplicadaId)))
+.where(and(eq(atividadeAplicada.escolaId, requireEscolaId()), eq(atividadeAplicada.id, atividadeAplicadaId)))
```

```mutacao
arquivo: apps/api/src/atividade/gabarito/gabarito.repository.ts
teste: apps/api/src/atividade/gabarito/gabarito.int.test.ts › os ids da dona com a escola ou o ano trocado
-.where(and(eq(atividadeAplicada.escolaId, requireEscolaId()), eq(atividadeAplicada.anoLetivoId, requireAnoEmCurso()), eq(atividadeAplicada.id, atividadeAplicadaId)))
+.where(and(eq(atividadeAplicada.escolaId, requireEscolaId()), eq(atividadeAplicada.anoLetivoId, requireAnoEmCurso())))
```

```mutacao
arquivo: apps/api/src/atividade/gabarito/gabarito.repository.ts
teste: apps/api/src/atividade/gabarito/gabarito-corridas.int.test.ts › a correção primeiro
-.for(forca, { of: atividadeAplicada })
```

```mutacao
arquivo: apps/api/src/atividade/gabarito/gabarito.repository.ts
teste: apps/api/src/atividade/gabarito/gabarito.int.test.ts › os ids da dona com a escola ou o ano trocado
-if (linha === undefined) throw new InvariantException('aplicação do artefato não encontrada para travar')
```

```mutacao
arquivo: apps/api/src/atividade/gabarito/gabarito.repository.ts
teste: apps/api/src/atividade/gabarito/gabarito.int.test.ts › os ids da dona com a escola ou o ano trocado
 .where(
 and(
-eq(contestacaoDeQuestao.escolaId, requireEscolaId()),
+
```

```mutacao
arquivo: apps/api/src/atividade/gabarito/gabarito.repository.ts
teste: apps/api/src/atividade/gabarito/gabarito.int.test.ts › os ids da dona com a escola ou o ano trocado
 .where(
 and(
 eq(contestacaoDeQuestao.escolaId, requireEscolaId()),
-eq(contestacaoDeQuestao.anoLetivoId, requireAnoEmCurso()),
+
```

```mutacao
arquivo: apps/api/src/atividade/gabarito/gabarito.repository.ts
teste: apps/api/src/atividade/gabarito/gabarito.int.test.ts › aceita as abertas da questão que marcaram
 .where(
 and(
 eq(contestacaoDeQuestao.escolaId, requireEscolaId()),
 eq(contestacaoDeQuestao.anoLetivoId, requireAnoEmCurso()),
-inArray(contestacaoDeQuestao.atividadeAplicadaId, [...atividadeAplicadaIds]),
+
```

```mutacao
arquivo: apps/api/src/atividade/gabarito/gabarito.repository.ts
teste: apps/api/src/atividade/gabarito/gabarito.int.test.ts › aceita as abertas da questão que marcaram
-eq(contestacaoDeQuestao.questao, questao),
```

```mutacao
arquivo: apps/api/src/atividade/gabarito/gabarito.repository.ts
teste: apps/api/src/atividade/gabarito/gabarito.int.test.ts › aceita as abertas da questão que marcaram
-eq(contestacaoDeQuestao.alternativa, alternativa),
```

```mutacao
arquivo: apps/api/src/atividade/gabarito/gabarito.repository.ts
teste: apps/api/src/atividade/gabarito/gabarito.int.test.ts › aceita as abertas da questão que marcaram
 eq(contestacaoDeQuestao.alternativa, alternativa),
-eq(contestacaoDeQuestao.estado, 'aberta'),
+
```

```mutacao
arquivo: apps/api/src/atividade/gabarito/gabarito.repository.ts
teste: apps/api/src/atividade/gabarito/gabarito.int.test.ts › traz o efetivo, as correções com quem e quando
-.innerJoin(turma, and(eq(turma.escolaId, atividadeAplicada.escolaId), eq(turma.id, atividadeAplicada.turmaId)))
+.innerJoin(turma, eq(turma.escolaId, atividadeAplicada.escolaId))
```

```mutacao
arquivo: apps/api/src/atividade/gabarito/gabarito.repository.ts
teste: apps/api/src/atividade/gabarito/gabarito.int.test.ts › traz o efetivo, as correções com quem e quando
 .innerJoin(turma, and(eq(turma.escolaId, atividadeAplicada.escolaId), eq(turma.id, atividadeAplicada.turmaId)))
-.where(this.#doOriginal(originalId))
+.where(eq(artefato.escolaId, requireEscolaId()))
```

```mutacao
arquivo: apps/api/src/atividade/gabarito/gabarito.repository.ts
teste: apps/api/src/atividade/gabarito/gabarito.int.test.ts › traz o efetivo, as correções com quem e quando
-vinculada: sql<boolean>`${comVinculoConfirmadoDoProfessor(this.banco, atividadeAplicada, disciplinaDoArtefato(this.banco, atividadeAplicada))}`,
+vinculada: sql<boolean>`true`,
```

```mutacao
arquivo: apps/api/src/atividade/gabarito/gabarito.repository.ts
teste: apps/api/src/atividade/gabarito/gabarito.int.test.ts › os ids da dona com a escola ou o ano trocado
 return and(
-eq(contestacaoDeQuestao.escolaId, requireEscolaId()),
+
```

```mutacao
arquivo: apps/api/src/atividade/gabarito/gabarito.repository.ts
teste: apps/api/src/atividade/gabarito/gabarito.int.test.ts › os ids da dona com a escola ou o ano trocado
 return and(
 eq(contestacaoDeQuestao.escolaId, requireEscolaId()),
-eq(contestacaoDeQuestao.anoLetivoId, requireAnoEmCurso()),
+
```

```mutacao
arquivo: apps/api/src/atividade/gabarito/gabarito.repository.ts
teste: apps/api/src/atividade/gabarito/gabarito.int.test.ts › traz o efetivo, as correções com quem e quando
 return and(
 eq(contestacaoDeQuestao.escolaId, requireEscolaId()),
 eq(contestacaoDeQuestao.anoLetivoId, requireAnoEmCurso()),
-inArray(contestacaoDeQuestao.atividadeAplicadaId, [...atividadeAplicadaIds]),
+
```

```mutacao
arquivo: apps/api/src/atividade/gabarito/gabarito.repository.ts
teste: apps/api/src/atividade/gabarito/gabarito.int.test.ts › traz o efetivo, as correções com quem e quando
 inArray(contestacaoDeQuestao.atividadeAplicadaId, [...atividadeAplicadaIds]),
-eq(contestacaoDeQuestao.estado, 'aberta'),
+
```

```mutacao
arquivo: apps/api/src/atividade/gabarito/gabarito.repository.ts
teste: apps/api/src/atividade/gabarito/gabarito.int.test.ts › traz o efetivo, as correções com quem e quando
 .from(contestacaoDeQuestao)
-.where(this.#abertas(atividadeAplicadaIds))
+.where(eq(contestacaoDeQuestao.escolaId, requireEscolaId()))
```

```mutacao
arquivo: apps/api/src/atividade/gabarito/gabarito.repository.ts
teste: apps/api/src/atividade/gabarito/gabarito.int.test.ts › traz o efetivo, as correções com quem e quando
-.innerJoin(atividadeAplicada, and(eq(atividadeAplicada.escolaId, contestacaoDeQuestao.escolaId), eq(atividadeAplicada.anoLetivoId, contestacaoDeQuestao.anoLetivoId), eq(atividadeAplicada.id, contestacaoDeQuestao.atividadeAplicadaId)))
+.innerJoin(atividadeAplicada, and(eq(atividadeAplicada.escolaId, contestacaoDeQuestao.escolaId), eq(atividadeAplicada.anoLetivoId, contestacaoDeQuestao.anoLetivoId)))
```

```mutacao
arquivo: apps/api/src/atividade/gabarito/gabarito.repository.ts
teste: apps/api/src/atividade/gabarito/gabarito.int.test.ts › traz o efetivo, as correções com quem e quando
 .innerJoin(atividadeAplicada, and(eq(atividadeAplicada.escolaId, contestacaoDeQuestao.escolaId), eq(atividadeAplicada.anoLetivoId, contestacaoDeQuestao.anoLetivoId), eq(atividadeAplicada.id, contestacaoDeQuestao.atividadeAplicadaId)))
-.where(this.#abertas(atividadeAplicadaIds))
+.where(eq(contestacaoDeQuestao.escolaId, requireEscolaId()))
```

```mutacao
arquivo: apps/api/src/atividade/gabarito/gabarito.service.ts
teste: apps/api/src/atividade/gabarito/gabarito.int.test.ts › a professora de outra escola recebe
-if (alvo === undefined) throw new DomainException(ErrorCode.NAO_ENCONTRADO)
```

```mutacao
arquivo: apps/api/src/atividade/gabarito/gabarito.service.ts
teste: apps/api/src/atividade/gabarito/gabarito.int.test.ts › traz o efetivo, as correções com quem e quando
-const efetivo = gabaritoEfetivo(doArtefato, correcoes)
+const efetivo = doArtefato
```

```mutacao
arquivo: apps/api/src/atividade/gabarito/gabarito.service.ts
teste: apps/api/src/atividade/gabarito/gabarito.int.test.ts › traz o efetivo, as correções com quem e quando
-.filter((correcao) => correcao.questao === indice + 1)
```

```mutacao
arquivo: apps/api/src/atividade/gabarito/gabarito.service.ts
teste: apps/api/src/atividade/gabarito/gabarito.int.test.ts › traz o efetivo, as correções com quem e quando
-abertas: abertas.filter((aberta) => aberta.questao === indice + 1).map(({ alternativa, quantidade }) => ({ alternativa, quantidade })),
+abertas: abertas.map(({ alternativa, quantidade }) => ({ alternativa, quantidade })),
```

```mutacao
arquivo: apps/api/src/atividade/gabarito/gabarito.service.ts
teste: apps/api/src/atividade/gabarito/gabarito.int.test.ts › traz o efetivo, as correções com quem e quando
-.map((correcao) => ({ anterior: correcao.anterior, alternativa: correcao.alternativa, corrigidoPor: correcao.nome === null ? null : { nome: correcao.nome }, corrigidoEm: correcao.corrigidoEm.toISOString() })),
+.map((correcao) => ({ anterior: correcao.anterior, alternativa: correcao.alternativa, corrigidoPor: { nome: correcao.nome ?? '' }, corrigidoEm: correcao.corrigidoEm.toISOString() })),
```

```mutacao
arquivo: apps/api/src/atividade/gabarito/gabarito.service.ts
teste: apps/api/src/atividade/gabarito/gabarito.int.test.ts › traz o efetivo, as correções com quem e quando
-const abertas = await gabarito.abertasPorAlternativa(aplicacoes.filter((aplicacao) => aplicacao.vinculada).map((aplicacao) => aplicacao.atividadeAplicadaId))
+const abertas = await gabarito.abertasPorAlternativa(aplicacoes.map((aplicacao) => aplicacao.atividadeAplicadaId))
```

```mutacao
arquivo: apps/api/src/atividade/gabarito/gabarito.service.ts
teste: apps/api/src/atividade/gabarito/gabarito.int.test.ts › traz o efetivo, as correções com quem e quando
-const deOutrasTurmas = await gabarito.abertasPorTurma(aplicacoes.filter((aplicacao) => !aplicacao.vinculada).map((aplicacao) => aplicacao.atividadeAplicadaId))
+const deOutrasTurmas = await gabarito.abertasPorTurma(aplicacoes.map((aplicacao) => aplicacao.atividadeAplicadaId))
```

```mutacao
arquivo: apps/api/src/atividade/gabarito/gabarito.service.ts
teste: apps/api/src/atividade/gabarito/gabarito.int.test.ts › voltar ao gabarito do aprovado não escreve lote
-this.#recorrigidas.add(recorrigidas, { [ROTULO_ESCOLA]: escolaId })
```

```mutacao
arquivo: apps/api/src/atividade/gabarito/gabarito.service.ts
teste: apps/api/src/atividade/gabarito/gabarito.int.test.ts › voltar ao gabarito do aprovado não escreve lote
-this.#duracao.record((performance.now() - inicio) / 1_000, { [ROTULO_ESCOLA]: escolaId })
+this.#duracao.record(performance.now() - inicio, { [ROTULO_ESCOLA]: escolaId })
```

```mutacao
arquivo: apps/api/src/atividade/gabarito/gabarito.service.ts
teste: apps/api/src/atividade/gabarito/gabarito.int.test.ts › a professora de outra escola recebe
-if (alvo === undefined || !alvo.temLote) throw new DomainException(ErrorCode.NAO_ENCONTRADO)
+if (alvo !== undefined && !alvo.temLote) throw new DomainException(ErrorCode.NAO_ENCONTRADO)
```

```mutacao
arquivo: apps/api/src/atividade/gabarito/gabarito.service.ts
teste: apps/api/src/atividade/gabarito/gabarito.int.test.ts › o `:id` sem lote
-if (alvo === undefined || !alvo.temLote) throw new DomainException(ErrorCode.NAO_ENCONTRADO)
+if (alvo === undefined) throw new DomainException(ErrorCode.NAO_ENCONTRADO)
```

```mutacao
arquivo: apps/api/src/atividade/gabarito/gabarito.service.ts
teste: apps/api/src/atividade/gabarito/gabarito-corridas.int.test.ts › clique duplo
falha: status: 409, codigo: 'GABARITO_JA_E_ESTE'
-const { questoes } = conteudoDeAtividadeSchema.parse(await gabarito.lockArtefato(alvo.originalId))
+const { questoes } = conteudoDeAtividadeSchema.parse(await gabarito.conteudoDoArtefato(alvo.originalId))
```

```mutacao
arquivo: apps/api/src/atividade/gabarito/gabarito.service.ts
teste: apps/api/src/atividade/gabarito/gabarito.int.test.ts › o efetivo é D e a segunda linha
-if (anterior === undefined) throw new DomainException(ErrorCode.ENTRADA_INVALIDA)
```

```mutacao
arquivo: apps/api/src/atividade/gabarito/gabarito.service.ts
teste: apps/api/src/atividade/gabarito/gabarito.int.test.ts › o efetivo é D e a segunda linha
-if (anterior === alternativa) throw new DomainException(ErrorCode.GABARITO_JA_E_ESTE)
```

```mutacao
arquivo: apps/api/src/atividade/gabarito/gabarito.service.ts
teste: apps/api/src/atividade/gabarito/gabarito.int.test.ts › aceita as abertas da questão que marcaram
-const aceitas = await gabarito.aceitarAbertas(travadas.map((aplicacao) => aplicacao.id), questao, alternativa, correcaoId)
+const aceitas = [] as string[]
```

```mutacao
arquivo: apps/api/src/atividade/gabarito/gabarito.service.ts
teste: apps/api/src/atividade/gabarito/gabarito.int.test.ts › com 7A aprovada, 7B pendente e 7C aberta
-const desfecho = aplicacao.estado === 'encerrada' ? await corrigirLote(tx, aplicacao, () => Promise.resolve(suspensa)) : 'sem_lote'
+const desfecho = await corrigirLote(tx, aplicacao, () => Promise.resolve(suspensa))
```

```mutacao
arquivo: apps/api/src/atividade/gabarito/gabarito.service.ts
teste: apps/api/src/atividade/gabarito/gabarito.int.test.ts › com a função suspensa, o gabarito grava
-const desfecho = aplicacao.estado === 'encerrada' ? await corrigirLote(tx, aplicacao, () => Promise.resolve(suspensa)) : 'sem_lote'
+const desfecho = aplicacao.estado === 'encerrada' ? await corrigirLote(tx, aplicacao, () => Promise.resolve(false)) : 'sem_lote'
```

```mutacao
arquivo: apps/api/src/atividade/gabarito/gabarito.service.ts
teste: apps/api/src/atividade/gabarito/gabarito.int.test.ts › voltar ao gabarito do aprovado não escreve lote
-if (desfecho === 'recorrigida') recorrigidas.push(aplicacao.id)
+recorrigidas.push(aplicacao.id)
```

```mutacao
arquivo: apps/api/src/atividade/gabarito/gabarito.service.ts
teste: apps/api/src/atividade/gabarito/gabarito.int.test.ts › voltar ao gabarito do aprovado não escreve lote
-aplicacoes.push({ atividadeAplicadaId: aplicacao.id, turmaId: aplicacao.turmaId, resultado: desfecho === 'ja_no_gabarito' ? 'recorrigida' : desfecho })
+aplicacoes.push({ atividadeAplicadaId: aplicacao.id, turmaId: aplicacao.turmaId, resultado: desfecho as ResultadoDaRecorrecao })
```

```mutacao
arquivo: apps/api/src/atividade/gabarito/gabarito.service.ts
teste: apps/api/src/atividade/gabarito/gabarito.int.test.ts › a auditoria `gabarito.corrigido` diz quem
-await registro.save(tx, 'gabarito.corrigido', { entidadeId: alvo.originalId, antes: { alternativa: anterior }, depois: { questao, alternativa, aplicacoesRecorrigidas: recorrigidas, contestacoesAceitas: aceitas } })
+if (false) await registro.save(tx, 'gabarito.corrigido', { entidadeId: alvo.originalId, antes: { alternativa: anterior }, depois: { questao, alternativa, aplicacoesRecorrigidas: recorrigidas, contestacoesAceitas: aceitas } })
```

```mutacao
arquivo: apps/api/src/atividade/gabarito/gabarito.service.ts
teste: apps/api/src/atividade/gabarito/gabarito.int.test.ts › a auditoria `gabarito.corrigido` diz quem
-await registro.save(tx, 'gabarito.corrigido', { entidadeId: alvo.originalId, antes: { alternativa: anterior }, depois: { questao, alternativa, aplicacoesRecorrigidas: recorrigidas, contestacoesAceitas: aceitas } })
+await registro.save(tx, 'gabarito.corrigido', { entidadeId: alvo.originalId, antes: { alternativa: anterior }, depois: { questao, alternativa, aplicacoesRecorrigidas: [], contestacoesAceitas: aceitas } })
```

```mutacao
arquivo: apps/api/src/atividade/gabarito/gabarito.service.ts
teste: apps/api/src/atividade/gabarito/gabarito.int.test.ts › a auditoria `gabarito.corrigido` diz quem
-await registro.save(tx, 'gabarito.corrigido', { entidadeId: alvo.originalId, antes: { alternativa: anterior }, depois: { questao, alternativa, aplicacoesRecorrigidas: recorrigidas, contestacoesAceitas: aceitas } })
+await registro.save(tx, 'gabarito.corrigido', { entidadeId: alvo.originalId, antes: { alternativa: anterior }, depois: { questao, alternativa, aplicacoesRecorrigidas: recorrigidas, contestacoesAceitas: [] } })
```

```mutacao
arquivo: apps/api/src/atividade/gabarito/gabarito.service.ts
teste: apps/api/src/atividade/gabarito/gabarito-corridas.int.test.ts › a resposta da prova aberta noutra turma
-const travada = await gabarito.lock(id, estado === 'aberta' ? 'share' : 'update')
+const travada = await gabarito.lock(id, 'update')
```

```mutacao
arquivo: apps/api/src/atividade/gabarito/gabarito.service.ts
teste: apps/api/src/atividade/gabarito/gabarito-corridas.int.test.ts › a correção primeiro
falha: [seteA])).rejects
-const travada = await gabarito.lock(id, estado === 'aberta' ? 'share' : 'update')
+const travada = await gabarito.lock(id, 'share')
```

```mutacao
arquivo: apps/api/src/atividade/gabarito/gabarito.service.ts
teste: apps/api/src/atividade/gabarito/gabarito-corridas.int.test.ts › o encerrar primeiro
falha: [seteC])).rejects
-return travada.estado === estado ? travada : gabarito.lock(id, 'update')
+return travada
```

```mutacao
arquivo: apps/api/src/atividade/atividade.module.ts
teste: apps/api/src/atividade/gabarito/gabarito.int.test.ts › voltar ao gabarito do aprovado não escreve lote
-{ provide: CorrecaoDoGabaritoService, useFactory: (banco: Database, conferencia: FuncaoSuspensionCheck) => new CorrecaoDoGabaritoService(banco, conferencia, opcoes.medidor ?? globalMeter()), inject: [DB, FuncaoSuspensionCheck] },
+{ provide: CorrecaoDoGabaritoService, useFactory: (banco: Database, conferencia: FuncaoSuspensionCheck) => new CorrecaoDoGabaritoService(banco, conferencia, globalMeter()), inject: [DB, FuncaoSuspensionCheck] },
```

```mutacao
arquivo: apps/api/src/atividade/atividade-aplicada/atividade-aplicada.service.ts
teste: apps/api/src/atividade/correcao/recorrecao.int.test.ts › com a função suspensa o gabarito corrigido não recorrige nada
-await encerrarProva(tx, travada, () => this.conferencia.estaSuspensa('correcao_de_objetiva'))
+await encerrarProva(tx, travada, () => Promise.resolve(false))
```

```mutacao
arquivo: apps/api/src/ia/funcao-suspension-check.ts
teste: apps/api/src/ia/funcao-suspension-check.test.ts › a consulta da suspensão que falha
-if (erro instanceof DomainException && erro.codigo === ErrorCode.FUNCAO_SUSPENSA) return true
+if (erro instanceof DomainException) return true
```

```mutacao
arquivo: packages/core/src/atividade/encerramento.ts
teste: apps/api/src/atividade/gabarito/gabarito.int.test.ts › com 7A aprovada, 7B pendente e 7C aberta
-if (vigente !== undefined && mesmoGabarito(gabaritoDoLote(vigente.gabarito, doArtefato), efetivo)) return 'ja_no_gabarito'
+if (mesmoGabarito(gabaritoDoLote(vigente.gabarito, doArtefato), efetivo)) return 'ja_no_gabarito'
```

```mutacao
arquivo: packages/core/src/atividade/encerramento.ts
teste: apps/api/src/atividade/gabarito/gabarito.int.test.ts › com 7A aprovada, 7B pendente e 7C aberta
-if (vigente !== undefined && mesmoGabarito(gabaritoDoLote(vigente.gabarito, doArtefato), efetivo)) return 'ja_no_gabarito'
+if (vigente !== undefined) return 'ja_no_gabarito'
```

```mutacao
arquivo: packages/core/src/atividade/encerramento.ts
teste: apps/api/src/atividade/gabarito/gabarito.int.test.ts › com a função suspensa, o gabarito grava
-if (respostas.size === 0) return 'sem_lote'
```

```mutacao
arquivo: packages/core/src/atividade/encerramento.ts
teste: apps/api/src/atividade/gabarito/gabarito.int.test.ts › com a função suspensa, o gabarito grava
-if (await suspensa()) return 'esperando_a_funcao'
```

```mutacao
arquivo: packages/shared/src/atividade/gabarito.ts
teste: packages/shared/src/atividade/correcao-e-atencao.test.ts › o gabarito corrigido: cada correção tem a alternativa de antes
-aplicacoes: z.array(z.strictObject({ atividadeAplicadaId: z.uuid(), turmaId: z.uuid(), turmaNome: z.string().min(1), estadoDoLote: z.enum(ESTADOS_DE_ENTREGA).nullable() })).min(1),
+aplicacoes: z.array(z.strictObject({ atividadeAplicadaId: z.uuid(), turmaId: z.uuid(), turmaNome: z.string(), estadoDoLote: z.enum(ESTADOS_DE_ENTREGA).nullable() })).min(1),
```

```mutacao
arquivo: apps/api/src/atividade/gabarito/gabarito.repository.ts
teste: apps/api/src/atividade/gabarito/gabarito.int.test.ts › com o vínculo encerrado naquela turma
 .innerJoin(artefato, and(eq(artefato.escolaId, atividadeAplicada.escolaId), eq(artefato.anoLetivoId, atividadeAplicada.anoLetivoId), eq(artefato.id, atividadeAplicada.artefatoId)))
-.where(
-and(
+.where(
+or(
```

```mutacao
arquivo: apps/api/src/atividade/gabarito/gabarito.repository.ts
teste: apps/api/src/atividade/gabarito/gabarito.int.test.ts › aceita as abertas da questão que marcaram
 if (linha === undefined) throw new InvariantException('correção do gabarito não gravada')
-return linha.id
+return nova.artefatoId
```

```mutacao
arquivo: apps/api/src/atividade/gabarito/gabarito.repository.ts
teste: apps/api/src/atividade/gabarito/gabarito.int.test.ts › aceita as abertas da questão que marcaram
 .set({ estado: 'aceita', decididaPor: requestSessao().usuarioId, decididaEm: sql`now()`, gabaritoCorrigidoId })
-.where(
-and(
+.where(
+or(
```

```mutacao
arquivo: apps/api/src/atividade/gabarito/gabarito.service.ts
teste: apps/api/src/atividade/gabarito/gabarito.int.test.ts › o efetivo é D e a segunda linha
-const anterior = gabaritoEfetivo(gabaritoDoArtefato(questoes), await gabarito.correcoes(alvo.originalId))[questao - 1]
+const anterior = gabaritoDoArtefato(questoes)[questao - 1]
```

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| `revisor-geral` (1.0, 1ª), vinda para a 6.0 | `.max()` em `correcoes`, `aplicacoes` e `abertasDeOutrasTurmas` do `GET …/gabarito` | Recusada: o produto não limita quantas vezes uma questão é corrigida nem em quantas turmas a atividade é aplicada; um teto no contrato faria a leitura de um estado legítimo responder erro |
| `tenancy-guardian` (1.0, 2ª), vinda para a 6.0 | O texto do `1_task.md` sobre o isolamento por escola | Documento de outra tarefa, não editado; a prova por API com id da escola B é o caso `a professora de outra escola recebe` |
| `conformidade-reviewer` (4.0, 1ª e 2ª), vinda para a 6.0 | Um `lote.recorrigido` próprio na auditoria | Recusada: a lista de auditoria da Tech Spec §7 não o tem, e a cadeia aprovado → `gabarito.corrigido` → `lote.aprovado` com `substituiu` está provada no caso da auditoria; linha marcada no `TODO.md` |
| `tenancy-guardian` (1ª), `revisor-geral` (1ª) | Conferir o alcance antes de consultar a suspensão no `POST` (`gabarito.service.ts:74`) | `TODO.md` (dono: Implementador): muda o comportamento, e a Tech Spec §5.1, item 1, descreve a consulta antes da transação; os dois revisores dizem que a falha não revela se o id existe |
| `conformidade-reviewer` (1ª) | Em `ja_no_gabarito`, a tela não dizer que há lote novo para aprovar (texto próprio ou campo no contrato) | `TODO.md`, para a 10.0 (a tela do professor) |
| `conformidade-reviewer` (1ª) | A tela do aluno mostrar "aceita, aguardando nova aprovação" com a função suspensa | 12.0 (a tela do aluno): o `cenarios.md` §4 já fixa o texto de `aceita_esperando`, "Aceita: o gabarito foi corrigido. O resultado muda quando quem dá a aula aprovar a nova correção." |
| `conformidade-reviewer` (1ª), `privacy-guardian` (1ª) | Registrar que `decidida_por` pode ser professor sem vínculo naquela turma e que professores das outras turmas veem a contagem por turma (`docs/lgpd.md:65`, ou a AIA) | `TODO.md` (dono: Implementador) para o `docs/lgpd.md`, arquivo que a tarefa não toca; a AIA é a 13.0 |
| `privacy-guardian` (1ª) | `docs/lgpd.md:101`: o id da contestação eliminada fica órfão na auditoria `gabarito.corrigido` | `TODO.md`, na mesma linha do `docs/lgpd.md` |
| `infra-guardian` (1ª) | Rótulo `resultado` (`ok`, `recusado`, `erro`) no histograma `correcao.gabarito.duracao` | `TODO.md` (dono: Implementador): muda o contrato da métrica (rótulo, painel e o caso que exige só `escola_id`) |
| `infra-guardian` (1ª) | Anotar o maior número de turmas por atividade numa escola de 60 turmas, ou mandar para job acima de N aplicações (§10) | `TODO.md` (dono: Validador) |
| `infra-guardian` (1ª) | Pôr a correção do gabarito no cenário k6 de prova online | `TODO.md` (dono: Validador): a Tech Spec §7c diz que a correção é rara, e o efeito na prova está no caso do `pg_locks` |
| `revisor-geral` (1ª) | Uma linha na AIA ou no runbook: a janela da suspensão lida fora da transação é de um pedido só | 13.0, subtarefa 13.5 (o monitoramento e a suspensão), com linha no `TODO.md` |
| `revisor-geral` (1ª) | Conferir o p95 de `correcao.gabarito.duracao` no primeiro uso real antes de fechar a §10 | `TODO.md` (dono: Validador) |
| `test-engineer` (1ª) | Ler a cadeia da auditoria por uma consulta de auditoria por lote, e não por SQL direto (`gabarito.int.test.ts:315-316`) | Recusada: o revisor condiciona a "se existir uma consulta de auditoria por lote", e o `AuditoriaRepository` (`packages/core/src/auditoria/auditoria.repository.ts`) não tem leitura da cadeia por lote nem rota |
| `revisor-geral` (2ª) | Uma linha no `cenarios.md` que cite a exceção declarada à regra 10, item 4, para o validador achá-la sem deduzir do RF4 | `TODO.md` (dono: Arquiteto, na próxima edição do `cenarios.md`) |
| `revisor-geral` (2ª) | O comentário de `aplicacoesDoArtefato` dizer que a separação existe pelo `.toSQL()` do `EXPLAIN`, ou juntar os dois métodos | Recusada: o docblock de `consultaDasAplicacoes`, logo acima em `gabarito.repository.ts`, já diz "à parte para o `EXPLAIN` do teste de integração medir a que roda" |
| `revisor-geral` (2ª) | Registrar também no runbook ou na AIA que nenhum outro caminho pode subir a trava da aplicação nem reabrir uma encerrada | `TODO.md`, para a 13.0, junto da linha da janela de suspensão |
| `test-engineer` (2ª) | Dizer na tabela que o caso das duas disciplinas guarda contra regressão e não prova cláusula nova | Recusada como mudança na tabela de cenários: esta linha, copiada para o documento, registra que o caso não tem bloco de mutação próprio porque o alcance é o `EXISTS` de `comVinculoConfirmadoDoProfessor` |
| `test-engineer` (2ª) | O `EXPLAIN` exige `artefato_pkey`, o que depende do planejador; aceitar a chave primária ou um índice composto que comece pela escola | `TODO.md` (dono: Implementador) |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-12-02 04:59:46 | 2026-12-02 05:00:36 | `tenancy-guardian` | 1 | APROVADO | a2240df285a22cdb1 |
| 2026-12-02 04:59:49 | 2026-12-02 05:01:01 | `conformidade-reviewer` | 1 | APROVADO | a38c407572e22ab18 |
| 2026-12-02 04:59:56 | 2026-12-02 05:01:09 | `privacy-guardian` | 1 | APROVADO | a749166ed9c8610f8 |
| 2026-12-02 04:59:52 | 2026-12-02 05:01:21 | `infra-guardian` | 1 | APROVADO | a1c5847550f5ea0c4 |
| 2026-12-02 05:00:02 | 2026-12-02 05:01:36 | `revisor-geral` | 1 | APROVADO | a9253f9c130c194f2 |
| 2026-12-02 04:59:59 | 2026-12-02 05:03:16 | `test-engineer` | 1 | APROVADO | a6e0617dfddce0de9 |
| 2026-12-02 05:32:19 | 2026-12-02 05:32:46 | `revisor-geral` | 2 | APROVADO | a6bb0d37b04b346f4 |
| 2026-12-02 05:32:15 | 2026-12-02 05:33:05 | `test-engineer` | 2 | APROVADO | aee6fb2a30a095f8e |
