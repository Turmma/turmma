# Tarefa 5.0 — A leitura grava pelo código, com origem e autor; ler de novo não duplica, e a troca é auditada

**Funcionalidade:** prova-no-papel · **Depende de:** 4.0
**Subagentes obrigatórios:** `tenancy-guardian`, `privacy-guardian`, `infra-guardian`, `conformidade-reviewer`
**Porte:** grande

## Objetivo

`PUT …/papel/leituras/:codigo` grava as marcas, levadas da posição do caderno à numeração original, com origem e
`registrada_por` da sessão; as cinco recusas têm a mesma resposta, e a leitura diferente pede `substituir`, que é auditado.

## Contexto necessário

- `techspec.md` §3 (marcas), §4 (`leituras`), §5.5, §6, §7 (auditoria, log), §7b, §7c (ordem das travas, métrica)
- `prd.md` RF6, RF7, RF8, RF11; §6
- `cenarios.md` §1 RF6 (schema), RF7, RF8 (API), RF11, c:21, c:24, c:49, c:75, c:84, c:85, c:87; §2; §4 "leitura × leitura",
  "reimpressão antes da leitura", "leitura antes da reimpressão"
- `apps/api/src/atividade/minha-atividade/ordem-da-prova.ts`: a conversão da ordem embaralhada
- `packages/core/src/auditoria/acoes.ts`: a ação nova, na lista por alvo (D85)

## Subtarefas

- [x] 5.1 — A rota, com o alcance da 3.0: `FOR SHARE` na aplicação, `FOR UPDATE` na folha ativa; o código procurado com a
  escola do contexto e a aplicação da rota
- [x] 5.2 — Gravação: tentativa `envio = 'papel'`, iniciada e enviada; origem `leitura` ou `conferida`; branco e anulada
- [x] 5.3 — Mesmas marcas por posição (sem contar `conferida`): nada muda; outras: `409 LEITURA_DIFERENTE` com as gravadas na
  posição do caderno; com `substituir`, troca e audita `prova_papel.leitura_substituida`, sem letras
- [x] 5.4 — Métrica `prova_papel.leitura` por resultado; log só com ids
- [x] 5.5 — Testes

## Arquivos previstos

| Arquivo | Novo ou alterado |
|---|---|
| `apps/api/src/atividade/prova-no-papel/prova-no-papel.controller.ts`, `apps/api/src/atividade/prova-no-papel/prova-no-papel.service.ts` | alterados |
| `apps/api/src/atividade/prova-no-papel/respostas-do-papel.repository.ts`, `apps/api/src/atividade/prova-no-papel/marcas.ts`, `apps/api/src/atividade/prova-no-papel/marcas.test.ts` | novos |
| `apps/api/src/atividade/prova-no-papel/leituras.int.test.ts` | novo |
| `apps/api/src/atividade/prova-no-papel/prova-no-papel-isolamento.int.test.ts`, `apps/api/test/contracts.test.ts` | alterados |
| `packages/core/src/auditoria/acoes.ts`, `packages/core/src/auditoria/acoes-por-alvo.ts`, `packages/core/src/titular/leitura-do-titular.ts`, `packages/core/src/db/schema/auditoria.ts` | alterados: as duas ações da prova no papel entram na lista por alvo (D85; ver "Divergências") |
| `packages/core/drizzle/0072_auditoria_por_alvo_prova_papel.sql`, `packages/core/drizzle/meta/0072_snapshot.json`, `packages/core/drizzle/meta/_journal.json` | novos e alterado: o índice parcial por alvo recriado com as nove ações |
| `apps/api/src/atividade/prova-no-papel/folhas.repository.ts` | alterado: `folhaDoCodigoTravada` e `ordemDaVersao` |
| `packages/shared/src/atividade/prova-no-papel.ts`, `packages/shared/src/errors/error-code.ts`, `packages/shared/src/errors/messages.ts`, `packages/shared/src/index.ts`, `packages/core/src/error/domain.exception.ts`, `packages/core/src/error/all-exceptions.filter.ts` | alterados: `LEITURA_DIFERENTE`, o `409` e as `marcas` do envelope |
| `packages/core/src/telemetry/metrics.ts`, `tools/testes/metricas.ts`, `infra/test/metricas.int.test.ts`, `packages/core/src/telemetry/metrics.test.ts` | alterados: a métrica `prova_papel.leitura` |
| `apps/api/test/architecture.test.ts`, `apps/api/test/arquivo-do-titular.int.test.ts`, `packages/core/src/db/schema/auditoria-por-alvo.int.test.ts`, `packages/core/src/titular/leitura-do-titular.test.ts` | alterados: a lista por alvo de sete para nove |
| `infra/grafana/paineis/fundacao.json`, `docs/arquitetura.md`, `docs/runbook.md` | alterados: o painel da leitura por resultado e o texto dele (sem alerta) |
| `docs/lgpd.md`, `tasks/prd-prova-no-papel/techspec.md`, `tasks/prd-prova-no-papel/6_task.md` | alterados: a lista por alvo; o `techspec.md` e a `6_task.md` são do Arquiteto, deixados na árvore e levados neste commit |

## Testes que provam a regra

| Cenário | Tipo | O que prova | O que distingue | Caso |
|---|---|---|---|---|
| caminho feliz | integração | `{ alunoId }`; tentativa `papel`, iniciada e enviada | — |  `leituras.int.test.ts` › caminho feliz… |
| posição do caderno → numeração original | integração | questão e alternativa convertidas | versão com as duas fora da original |  `leituras.int.test.ts` › caminho feliz…; `marcas.test.ts` › a posição vira a questão original… |
| `conferida: true` grava `conferida`; `false`, `leitura` | integração | a origem | as duas na mesma folha |  `leituras.int.test.ts` › a origem acompanha a conferência… |
| branco | integração | `alternativa` nula com origem | — |  `leituras.int.test.ts` › branco grava `alternativa` nula… |
| `anulada` com `conferida: false` | integração | `400` | com `true` passa |  `leituras.int.test.ts` › anulada sem `conferida` é `400`… |
| duas "Ana Souza" | integração | cada código, o `alunoId` certo | o mesmo nome |  `leituras.int.test.ts` › duas "Ana Souza" na turma… |
| `200` e `409` sem `versao`, `ordem`, `gabarito`, `explicacao` | integração | DTO | — |  `leituras.int.test.ts` › o `200` e o `409` não trazem versão…; `contracts.test.ts` › prova-no-papel 5.0… |
| as cinco recusas: código de outra prova, de outra turma do professor, da B com a aplicação da A, substituído, de prova encerrada | integração | `404` de corpo idêntico ao do inexistente, um caso cada | o corpo inteiro comparado; vínculo nas duas turmas; a encerrada por SQL com `set_config` |  `leituras.int.test.ts` › o código de outra prova da turma… |
| o mesmo `PUT` duas vezes | integração | `200` nas duas, uma tentativa | — |  `leituras.int.test.ts` › o mesmo `PUT` duas vezes… |
| outra letra sem `substituir` | integração | `409` com as marcas na posição do caderno, iguais às do primeiro | posição ≠ numeração original |  `leituras.int.test.ts` › outra letra sem `substituir`… |
| outra letra com `substituir` | integração | troca e audita, aluno como alvo, sem letras | — |  `leituras.int.test.ts` › outra letra com `substituir`…; a troca só mexe nas respostas da aluna desta aplicação… |
| mesmas marcas, `conferida` diferente | integração | `200`, nada muda, nem a origem | — |  `leituras.int.test.ts` › as mesmas marcas com a `conferida` diferente… |
| mesmas marcas com `substituir: true` | integração | nenhuma auditoria | — |  `leituras.int.test.ts` › as mesmas marcas com `substituir: true`… |
| segundo professor da turma e da disciplina lê | integração | `registrada_por` é ele | o corpo traz outro id |  `leituras.int.test.ts` › a segunda professora da turma e da disciplina lê…; o autor no corpo é `400` (o corpo fora do contrato…) |
| transferido depois da prova | integração | grava pela folha ativa; a turma nova não vê a tentativa | vínculo encerrado |  `leituras.int.test.ts` › o transferido depois da prova… |
| saiu antes do dia, com folha | integração | grava | — |  `leituras.int.test.ts` › o aluno que saiu antes do dia… |
| virada do ano | integração | `404` | — |  `leituras.int.test.ts` › a virada do ano com a prova aberta…; `prova-no-papel-isolamento.int.test.ts` › escola sem ano letivo em curso… |
| métrica e log da leitura | unidade; integração | rótulos `escola_id` e resultado; log sem nome, código nem marcas | o código de 12 caracteres não cabe num UUID |  `leituras.int.test.ts` › cada leitura conta um resultado…; o log leva só os ids… |
| leitura × leitura, letras diferentes | integração | a segunda `409` com as da primeira; uma tentativa | `WriteBlockTrigger` no INSERT da tentativa |  `leituras.int.test.ts` › leitura × leitura, letras diferentes… |
| leitura × leitura, mesmas letras | integração | duas `200`, uma tentativa | idem |  `leituras.int.test.ts` › leitura × leitura, as mesmas letras… |
| reimpressão antes da leitura | integração | o código antigo `404`, nada gravado | a reimpressão parada no UPDATE da folha |  `leituras.int.test.ts` › reimpressão antes da leitura… |
| leitura antes da reimpressão | integração | a reimpressão vale; a tentativa fica | a leitura parada no INSERT |  `leituras.int.test.ts` › leitura antes da reimpressão… |
| aplicação da B; os três vínculos; sem ano em curso | integração | `404`, um caso cada | — |  `prova-no-papel-isolamento.int.test.ts` › o código da escola A lido por quem não alcança a aplicação…; o código da B na aplicação da A…; escola sem ano letivo em curso…; os repositories, sozinhos… |
| coordenação | integração | `404` (a guarda da matriz, como o `cenarios.md` §2 manda), e não `403` | — |  `prova-no-papel-isolamento.int.test.ts` › a coordenação e o aluno não leem folha: `404`, e não `403` |

## Como testar

- Idempotência e `409`: `apps/api/src/atividade/atividade.int.test.ts › a resposta é gravada de forma idempotente…`
- Ordem embaralhada: `apps/api/src/atividade/embaralhamento.int.test.ts › sorteio fixo, dois alunos…`
- Auditoria por alvo: `apps/api/src/atividade/prova-online.int.test.ts › +25%, +50% e +100%…` (a auditoria sem o dado)
- `npx vitest run --project integracao apps/api/src/atividade/prova-no-papel/leituras.int.test.ts`
- Armadilha (item 10(d)): o padrão de `esperarNaTrava` sem `for update`

## Autoconferência

As doze perguntas do modelo (`.claude/skills/criar-tasks/task-template.md`), respondidas antes de codar e conferidas no fim. O plano está nas respostas e nas subtarefas: a rota (`PUT …/papel/leituras/:codigo`) no controller e no service; a conversão das marcas em `marcas.ts`, sem banco; a gravação em `respostas-do-papel.repository.ts`; a trava da folha pelo código em `folhas.repository.ts`; a lista por alvo com as duas ações, a migration `0072` e a leitura do titular; a métrica e o log.

1. **Mutação de cada cláusula:** a seção "Mutações" tem um bloco por termo do `where` de cada leitura nova dos dois repositories (escola, ano, aplicação, código, folha ativa, versão, aluno), por `if` de `marcas.ts` e do service (o alcance, a prova encerrada, a folha que não é da prova, a origem, a tentativa nova, a leitura repetida, o `409`, a troca e a auditoria), pelos dois ramos da origem e da métrica, pela trava `for update`, pelo cabeçalho `no-store`, pelo pipe do código, pelo `marcas` do envelope e pelas quatro linhas do `case` e do `not in` da leitura do titular. O que não tem bloco tem o motivo escrito lá. O `--faltando` está em zero.
2. **Texto na tela:** a tarefa não tem tela; nada novo para procurar em `e2e/`. A mensagem nova (`LEITURA_DIFERENTE`) é de `packages/shared/src/errors/messages.ts`, e a 16.0 a mostra.
3. **O que distingue está no teste:** a ordem posta à mão (a posição 1 é a questão 2, e cada questão tem as alternativas numa ordem que não é a original, nem a de outra) para que a conta da posição e a da letra falhem separadas; duas "Ana Souza"; a segunda professora da turma, para o `registrada_por`; a colega da mesma prova e a mesma aluna em outra prova, para a troca; duas aplicações com ordens diferentes, para o repository; o código certo da prova encerrada (a folha ativa existe); o `409` com a posição 5 gravada como a questão 1.
4. **Checagem anterior que responde antes:** o alcance da aplicação (`NAO_ENCONTRADO`) e a guarda da matriz (coordenação, aluno) respondem antes do código; por isso o "código de outra turma da professora" tem o vínculo nas duas turmas, e a prova encerrada tem a folha ativa e o código certo, senão a recusa viria da folha. O teste cria o que precisa (escolas, alunos, vínculos, as aplicações); o log é procurado por valores que não cabem num UUID (o nome e o código de 12 caracteres).
5. **A asserção olha o resultado:** as respostas são lidas do banco, por SQL, na numeração original e escritas por extenso (e não calculadas pela mesma conta do código); o `409` se prova pelo corpo parseado pelo contrato; a auditoria, pela linha inteira (ação, entidade, alvo, autor, `antes`, `depois`) e pela ausência das letras; a métrica, pelo ponto do medidor com os rótulos; a corrida, pela ordem final das escritas e pela espera na trava, nunca por tempo.
6. **Guarda nova:** nenhuma. As existentes reprovaram nomes (`verbo-de-mercado`, `nome-de-mercado`) e a chave do log (`resultado`, trocada por `tipo`); o `contracts.test.ts` ganhou o caso da leitura, o `painel.test.ts` reprovou a métrica sem painel (o painel entrou, e o texto em `docs/arquitetura.md` e no `docs/runbook.md`) e o `restos.test.ts` reprovou o nome `Marca` do teste (virou `MarcaLida`).
7. **Comentário que afirma o que o código não faz:** conferi os docblocks de `marcas.ts`, do repository de respostas, do `folhaDoCodigoTravada`, do service e do controller contra o código depois da última mudança (o nome dos métodos mudou com a guarda de verbo), e o texto novo de `docs/lgpd.md` contra a lista de `acoes-por-alvo.ts`.
8. **A divergência registrada:** são três, na tabela abaixo, cada uma com o texto no `techspec.md`. Nenhuma baixa critério: a lista por alvo é a triagem do Arquiteto, o `marcas` no envelope é o que o `409` já pedia, e o log troca só o nome da chave. O `404` da coordenação na tabela de testes (que dizia `403`) é o que o `cenarios.md` §2 já manda, e a tabela foi corrigida; não é divergência.
9. **Peça que já existe:** a ordem é a de `ordem-da-prova.ts` (`readOrdem`, a mesma conta de `naOrdemDoAluno` ao contrário); a trava e o alcance são os da 3.0 (`aplicacaoTravada`); o recorder de auditoria, o `senha_provisoria.gerada` como precedente da lista por alvo, o `WriteBlockTrigger` e o `esperarNaTrava` dos testes de corrida, e o `MedidorDeTeste`, todos já existiam.
10. **Corrida:** cada caso força a ordem com o `WriteBlockTrigger` (na `INSERT` da tentativa, e no `UPDATE` da folha para a reimpressão) e só segue quando a escrita parou; a espera na trava é do padrão `%folha_resposta%`, que não traz o texto `for update` que a mutação tira; depois de soltar, o teste confere a tentativa única e as respostas da primeira.
11. **Isolamento:** cada linha da tabela do isolamento tem o caso (coluna "Caso"), e os repositories têm os seus, sozinhos, na escola B com o ano dela, no ano da B com a escola A e na escola B com o ano da A; tirar o `escolaId`, o `anoLetivoId` ou o id da aplicação de qualquer leitura nova deixa um caso vermelho (os blocos de mutação o mostram).
12. **Guardiões:** `tenancy-guardian` (as leituras novas prendem escola e ano, a aplicação é travada antes da folha, e o `404` é igual para as cinco recusas); `privacy-guardian` (nenhum campo pessoal novo; o log leva ids; a auditoria leva o aluno como alvo e nenhuma letra; o id do aluno não chega ao arquivo do professor); `conformidade-reviewer` (a IA não corrige nada: a leitura grava o que o professor viu e conferiu, com origem e autor humano, e a troca é auditada). O `achados/indice.md` da funcionalidade foi lido: nenhuma linha toca a leitura.

## Fora do escopo desta tarefa

Manual e desfazer (6.0), que reaproveitam a gravação e a comparação desta; o `FOR SHARE` contra o encerrar (7.0); a
conferência na tela (16.0).

## Divergências resolvidas nesta tarefa

| Divergência | Motivo | Onde está na spec |
|---|---|---|
| As duas ações, `prova_papel.leitura_substituida` e `prova_papel.respostas_desfeitas`, entram já na 5.0 na lista por alvo do arquivo do titular (de sete para nove ações, migration `0072`, papel "professor" na leitura por alvo, fora do arquivo do professor, `docs/lgpd.md`) | Triagem do Arquiteto em 29/11 (opção A ampliada): a ação precisa estar na lista fechada para o índice parcial e o arquivo do aluno a trazerem, e a 6.0 só grava | `techspec.md` §7, linha "Auditoria" ("Como entra (triagem da 5.0, 29/11)") |
| `LEITURA_DIFERENTE` leva as `marcas` gravadas no envelope do erro (`erro.marcas`), como `PDF_OCUPADO` leva o `motivo` | A tela da 16.0 mostra a leitura anterior ao lado da nova, e o envelope só levava código, mensagem e requisição; o campo é opcional e só este código o preenche (`all-exceptions.filter.ts`) | `techspec.md` §4 (linha do `PUT /papel/leituras/:codigo`: "`409 LEITURA_DIFERENTE` com as marcas gravadas na posição do caderno") |
| O log da leitura leva `evento`, `escolaId`, `aplicacaoId`, `alunoId` e `tipo` (o resultado), e a métrica leva `escola_id` e `resultado` | A guarda de log só aceita valor sob chave de id ou operacional (`tipo`, `evento`, `*Id`); nome, código e marcas ficam de fora | `techspec.md` §7c, linha "Métrica" (o log levando `evento`, `escolaId`, `aplicacaoId` e `tipo`; a métrica `.leitura` por resultado) |

## Mutações

--faltando: 0 linhas (60 blocos, 0 motivos)

Cada bloco sai do `marcas.ts`, dos dois repositories, do service, do controller, do filtro de erro ou da leitura do titular, e roda o caso que o nome diz. Os de `marcas.ts` rodam na unidade (`marcas.test.ts`, sem banco); os demais, na integração, com o caso escolhido (`leituras.int.test.ts`, `prova-no-papel-isolamento.int.test.ts` e `arquivo-do-titular.int.test.ts`), que sobe a API e o banco de teste.

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/folhas.repository.ts
teste: apps/api/src/atividade/prova-no-papel/prova-no-papel-isolamento.int.test.ts › o código da A, a ordem da versão e a tentativa voltam vazios
-.where(and(eq(folhaResposta.escolaId, requireEscolaId()), eq(folhaResposta.anoLetivoId, requireAnoEmCurso()), eq(folhaResposta.atividadeAplicadaId, aplicacaoId), eq(folhaResposta.codigo, codigo), isNull(folhaResposta.substituidaEm)))
+.where(and(eq(folhaResposta.anoLetivoId, requireAnoEmCurso()), eq(folhaResposta.atividadeAplicadaId, aplicacaoId), eq(folhaResposta.codigo, codigo), isNull(folhaResposta.substituidaEm)))
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/folhas.repository.ts
teste: apps/api/src/atividade/prova-no-papel/prova-no-papel-isolamento.int.test.ts › o código da A, a ordem da versão e a tentativa voltam vazios
-.where(and(eq(folhaResposta.escolaId, requireEscolaId()), eq(folhaResposta.anoLetivoId, requireAnoEmCurso()), eq(folhaResposta.atividadeAplicadaId, aplicacaoId), eq(folhaResposta.codigo, codigo), isNull(folhaResposta.substituidaEm)))
+.where(and(eq(folhaResposta.escolaId, requireEscolaId()), eq(folhaResposta.atividadeAplicadaId, aplicacaoId), eq(folhaResposta.codigo, codigo), isNull(folhaResposta.substituidaEm)))
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/folhas.repository.ts
teste: apps/api/src/atividade/prova-no-papel/prova-no-papel-isolamento.int.test.ts › sem os outros termos
-.where(and(eq(folhaResposta.escolaId, requireEscolaId()), eq(folhaResposta.anoLetivoId, requireAnoEmCurso()), eq(folhaResposta.atividadeAplicadaId, aplicacaoId), eq(folhaResposta.codigo, codigo), isNull(folhaResposta.substituidaEm)))
+.where(and(eq(folhaResposta.escolaId, requireEscolaId()), eq(folhaResposta.anoLetivoId, requireAnoEmCurso()), eq(folhaResposta.codigo, codigo), isNull(folhaResposta.substituidaEm)))
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/folhas.repository.ts
teste: apps/api/src/atividade/prova-no-papel/prova-no-papel-isolamento.int.test.ts › sem os outros termos
-.where(and(eq(folhaResposta.escolaId, requireEscolaId()), eq(folhaResposta.anoLetivoId, requireAnoEmCurso()), eq(folhaResposta.atividadeAplicadaId, aplicacaoId), eq(folhaResposta.codigo, codigo), isNull(folhaResposta.substituidaEm)))
+.where(and(eq(folhaResposta.escolaId, requireEscolaId()), eq(folhaResposta.anoLetivoId, requireAnoEmCurso()), eq(folhaResposta.atividadeAplicadaId, aplicacaoId), isNull(folhaResposta.substituidaEm)))
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/folhas.repository.ts
teste: apps/api/src/atividade/prova-no-papel/leituras.int.test.ts › o código de outra prova da turma
-.where(and(eq(folhaResposta.escolaId, requireEscolaId()), eq(folhaResposta.anoLetivoId, requireAnoEmCurso()), eq(folhaResposta.atividadeAplicadaId, aplicacaoId), eq(folhaResposta.codigo, codigo), isNull(folhaResposta.substituidaEm)))
+.where(and(eq(folhaResposta.escolaId, requireEscolaId()), eq(folhaResposta.anoLetivoId, requireAnoEmCurso()), eq(folhaResposta.atividadeAplicadaId, aplicacaoId), eq(folhaResposta.codigo, codigo)))
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/folhas.repository.ts
teste: apps/api/src/atividade/prova-no-papel/prova-no-papel-isolamento.int.test.ts › o código da A, a ordem da versão e a tentativa voltam vazios
-.where(and(eq(versaoDaProva.escolaId, requireEscolaId()), eq(versaoDaProva.anoLetivoId, requireAnoEmCurso()), eq(versaoDaProva.atividadeAplicadaId, aplicacaoId), eq(versaoDaProva.numero, versao)))
+.where(and(eq(versaoDaProva.anoLetivoId, requireAnoEmCurso()), eq(versaoDaProva.atividadeAplicadaId, aplicacaoId), eq(versaoDaProva.numero, versao)))
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/folhas.repository.ts
teste: apps/api/src/atividade/prova-no-papel/prova-no-papel-isolamento.int.test.ts › o código da A, a ordem da versão e a tentativa voltam vazios
-.where(and(eq(versaoDaProva.escolaId, requireEscolaId()), eq(versaoDaProva.anoLetivoId, requireAnoEmCurso()), eq(versaoDaProva.atividadeAplicadaId, aplicacaoId), eq(versaoDaProva.numero, versao)))
+.where(and(eq(versaoDaProva.escolaId, requireEscolaId()), eq(versaoDaProva.atividadeAplicadaId, aplicacaoId), eq(versaoDaProva.numero, versao)))
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/folhas.repository.ts
teste: apps/api/src/atividade/prova-no-papel/prova-no-papel-isolamento.int.test.ts › sem os outros termos
-.where(and(eq(versaoDaProva.escolaId, requireEscolaId()), eq(versaoDaProva.anoLetivoId, requireAnoEmCurso()), eq(versaoDaProva.atividadeAplicadaId, aplicacaoId), eq(versaoDaProva.numero, versao)))
+.where(and(eq(versaoDaProva.escolaId, requireEscolaId()), eq(versaoDaProva.anoLetivoId, requireAnoEmCurso()), eq(versaoDaProva.numero, versao)))
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/folhas.repository.ts
teste: apps/api/src/atividade/prova-no-papel/prova-no-papel-isolamento.int.test.ts › sem os outros termos
-.where(and(eq(versaoDaProva.escolaId, requireEscolaId()), eq(versaoDaProva.anoLetivoId, requireAnoEmCurso()), eq(versaoDaProva.atividadeAplicadaId, aplicacaoId), eq(versaoDaProva.numero, versao)))
+.where(and(eq(versaoDaProva.escolaId, requireEscolaId()), eq(versaoDaProva.anoLetivoId, requireAnoEmCurso()), eq(versaoDaProva.atividadeAplicadaId, aplicacaoId)))
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/respostas-do-papel.repository.ts
teste: apps/api/src/atividade/prova-no-papel/prova-no-papel-isolamento.int.test.ts › o código da A, a ordem da versão e a tentativa voltam vazios
-.where(and(eq(tentativaAtividade.escolaId, requireEscolaId()), eq(tentativaAtividade.anoLetivoId, requireAnoEmCurso()), eq(tentativaAtividade.atividadeAplicadaId, aplicacaoId), eq(tentativaAtividade.alunoId, alunoId)))
+.where(and(eq(tentativaAtividade.anoLetivoId, requireAnoEmCurso()), eq(tentativaAtividade.atividadeAplicadaId, aplicacaoId), eq(tentativaAtividade.alunoId, alunoId)))
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/respostas-do-papel.repository.ts
teste: apps/api/src/atividade/prova-no-papel/prova-no-papel-isolamento.int.test.ts › o código da A, a ordem da versão e a tentativa voltam vazios
-.where(and(eq(tentativaAtividade.escolaId, requireEscolaId()), eq(tentativaAtividade.anoLetivoId, requireAnoEmCurso()), eq(tentativaAtividade.atividadeAplicadaId, aplicacaoId), eq(tentativaAtividade.alunoId, alunoId)))
+.where(and(eq(tentativaAtividade.escolaId, requireEscolaId()), eq(tentativaAtividade.atividadeAplicadaId, aplicacaoId), eq(tentativaAtividade.alunoId, alunoId)))
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/respostas-do-papel.repository.ts
teste: apps/api/src/atividade/prova-no-papel/prova-no-papel-isolamento.int.test.ts › sem os outros termos
-.where(and(eq(tentativaAtividade.escolaId, requireEscolaId()), eq(tentativaAtividade.anoLetivoId, requireAnoEmCurso()), eq(tentativaAtividade.atividadeAplicadaId, aplicacaoId), eq(tentativaAtividade.alunoId, alunoId)))
+.where(and(eq(tentativaAtividade.escolaId, requireEscolaId()), eq(tentativaAtividade.anoLetivoId, requireAnoEmCurso()), eq(tentativaAtividade.alunoId, alunoId)))
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/respostas-do-papel.repository.ts
teste: apps/api/src/atividade/prova-no-papel/prova-no-papel-isolamento.int.test.ts › sem os outros termos
-.where(and(eq(tentativaAtividade.escolaId, requireEscolaId()), eq(tentativaAtividade.anoLetivoId, requireAnoEmCurso()), eq(tentativaAtividade.atividadeAplicadaId, aplicacaoId), eq(tentativaAtividade.alunoId, alunoId)))
+.where(and(eq(tentativaAtividade.escolaId, requireEscolaId()), eq(tentativaAtividade.anoLetivoId, requireAnoEmCurso()), eq(tentativaAtividade.atividadeAplicadaId, aplicacaoId)))
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/respostas-do-papel.repository.ts
teste: apps/api/src/atividade/prova-no-papel/prova-no-papel-isolamento.int.test.ts › o código da A, a ordem da versão e a tentativa voltam vazios
 .from(respostaAtividade)
-.where(and(eq(respostaAtividade.escolaId, requireEscolaId()), eq(respostaAtividade.anoLetivoId, requireAnoEmCurso()), eq(respostaAtividade.atividadeAplicadaId, aplicacaoId), eq(respostaAtividade.alunoId, alunoId)))
+.where(and(eq(respostaAtividade.anoLetivoId, requireAnoEmCurso()), eq(respostaAtividade.atividadeAplicadaId, aplicacaoId), eq(respostaAtividade.alunoId, alunoId)))
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/respostas-do-papel.repository.ts
teste: apps/api/src/atividade/prova-no-papel/prova-no-papel-isolamento.int.test.ts › o código da A, a ordem da versão e a tentativa voltam vazios
 .from(respostaAtividade)
-.where(and(eq(respostaAtividade.escolaId, requireEscolaId()), eq(respostaAtividade.anoLetivoId, requireAnoEmCurso()), eq(respostaAtividade.atividadeAplicadaId, aplicacaoId), eq(respostaAtividade.alunoId, alunoId)))
+.where(and(eq(respostaAtividade.escolaId, requireEscolaId()), eq(respostaAtividade.atividadeAplicadaId, aplicacaoId), eq(respostaAtividade.alunoId, alunoId)))
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/respostas-do-papel.repository.ts
teste: apps/api/src/atividade/prova-no-papel/prova-no-papel-isolamento.int.test.ts › sem os outros termos
 .from(respostaAtividade)
-.where(and(eq(respostaAtividade.escolaId, requireEscolaId()), eq(respostaAtividade.anoLetivoId, requireAnoEmCurso()), eq(respostaAtividade.atividadeAplicadaId, aplicacaoId), eq(respostaAtividade.alunoId, alunoId)))
+.where(and(eq(respostaAtividade.escolaId, requireEscolaId()), eq(respostaAtividade.anoLetivoId, requireAnoEmCurso()), eq(respostaAtividade.alunoId, alunoId)))
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/respostas-do-papel.repository.ts
teste: apps/api/src/atividade/prova-no-papel/prova-no-papel-isolamento.int.test.ts › sem os outros termos
 .from(respostaAtividade)
-.where(and(eq(respostaAtividade.escolaId, requireEscolaId()), eq(respostaAtividade.anoLetivoId, requireAnoEmCurso()), eq(respostaAtividade.atividadeAplicadaId, aplicacaoId), eq(respostaAtividade.alunoId, alunoId)))
+.where(and(eq(respostaAtividade.escolaId, requireEscolaId()), eq(respostaAtividade.anoLetivoId, requireAnoEmCurso()), eq(respostaAtividade.atividadeAplicadaId, aplicacaoId)))
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/respostas-do-papel.repository.ts
teste: apps/api/src/atividade/prova-no-papel/prova-no-papel-isolamento.int.test.ts › a troca das respostas, sozinha
 .delete(respostaAtividade)
-.where(and(eq(respostaAtividade.escolaId, requireEscolaId()), eq(respostaAtividade.anoLetivoId, requireAnoEmCurso()), eq(respostaAtividade.atividadeAplicadaId, aplicacaoId), eq(respostaAtividade.alunoId, alunoId)))
+.where(and(eq(respostaAtividade.anoLetivoId, requireAnoEmCurso()), eq(respostaAtividade.atividadeAplicadaId, aplicacaoId), eq(respostaAtividade.alunoId, alunoId)))
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/respostas-do-papel.repository.ts
teste: apps/api/src/atividade/prova-no-papel/prova-no-papel-isolamento.int.test.ts › a troca das respostas, sozinha
 .delete(respostaAtividade)
-.where(and(eq(respostaAtividade.escolaId, requireEscolaId()), eq(respostaAtividade.anoLetivoId, requireAnoEmCurso()), eq(respostaAtividade.atividadeAplicadaId, aplicacaoId), eq(respostaAtividade.alunoId, alunoId)))
+.where(and(eq(respostaAtividade.escolaId, requireEscolaId()), eq(respostaAtividade.atividadeAplicadaId, aplicacaoId), eq(respostaAtividade.alunoId, alunoId)))
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/respostas-do-papel.repository.ts
teste: apps/api/src/atividade/prova-no-papel/prova-no-papel-isolamento.int.test.ts › a troca das respostas, sozinha
 .delete(respostaAtividade)
-.where(and(eq(respostaAtividade.escolaId, requireEscolaId()), eq(respostaAtividade.anoLetivoId, requireAnoEmCurso()), eq(respostaAtividade.atividadeAplicadaId, aplicacaoId), eq(respostaAtividade.alunoId, alunoId)))
+.where(and(eq(respostaAtividade.escolaId, requireEscolaId()), eq(respostaAtividade.anoLetivoId, requireAnoEmCurso()), eq(respostaAtividade.alunoId, alunoId)))
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/respostas-do-papel.repository.ts
teste: apps/api/src/atividade/prova-no-papel/prova-no-papel-isolamento.int.test.ts › a troca das respostas, sozinha
 .delete(respostaAtividade)
-.where(and(eq(respostaAtividade.escolaId, requireEscolaId()), eq(respostaAtividade.anoLetivoId, requireAnoEmCurso()), eq(respostaAtividade.atividadeAplicadaId, aplicacaoId), eq(respostaAtividade.alunoId, alunoId)))
+.where(and(eq(respostaAtividade.escolaId, requireEscolaId()), eq(respostaAtividade.anoLetivoId, requireAnoEmCurso()), eq(respostaAtividade.atividadeAplicadaId, aplicacaoId)))
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/marcas.ts
teste: apps/api/src/atividade/prova-no-papel/marcas.test.ts › a posição que a prova não tem
-if (questao === undefined) throw new DomainException(ErrorCode.ENTRADA_INVALIDA)
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/marcas.ts
teste: apps/api/src/atividade/prova-no-papel/marcas.test.ts › branco e anulada não têm alternativa
-if (marca === 'branco' || marca === 'anulada') return { questao, alternativa: null, anulada: marca === 'anulada', conferida: conferida === true }
+if (false || marca === 'anulada') return { questao, alternativa: null, anulada: marca === 'anulada', conferida: conferida === true }
```


```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/marcas.ts
teste: apps/api/src/atividade/prova-no-papel/marcas.test.ts › uma ordem sem as alternativas da questão
-if (alternativa === undefined) throw new InvariantException('ordem da prova sem as alternativas da questão')
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/marcas.ts
teste: apps/api/src/atividade/prova-no-papel/marcas.test.ts › a linha de uma questão que a versão não tem
-if (posicao === 0) throw new InvariantException('resposta de questão que a versão não tem')
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/marcas.ts
teste: apps/api/src/atividade/prova-no-papel/marcas.test.ts › a anulada ganha da ausência de alternativa
-if (anulada) return { posicao, marca: 'anulada' }
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/marcas.ts
teste: apps/api/src/atividade/prova-no-papel/marcas.test.ts › a anulada ganha da ausência de alternativa
-if (alternativa === null) return { posicao, marca: 'branco' }
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/marcas.ts
teste: apps/api/src/atividade/prova-no-papel/marcas.test.ts › uma ordem sem as alternativas da questão
-const indice = ordem.alternativas[questao - 1]?.indexOf(alternativa) ?? -1
+const indice = ordem.alternativas[questao - 1]?.indexOf(alternativa) ?? 0
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/marcas.ts
teste: apps/api/src/atividade/prova-no-papel/marcas.test.ts › a linha de uma questão que a versão não tem
-if (letra === undefined) throw new InvariantException('resposta com alternativa que a versão não tem')
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/marcas.ts
teste: apps/api/src/atividade/prova-no-papel/marcas.test.ts › uma marca a mais ou a menos
-if (a.length !== b.length) return false
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/marcas.ts
teste: apps/api/src/atividade/prova-no-papel/marcas.test.ts › uma letra diferente, uma posição diferente
-return sortByPosicao(a).every((marca, indice) => marca.posicao === segundas[indice]?.posicao && marca.marca === segundas[indice]?.marca)
+return sortByPosicao(a).every((marca, indice) => true && marca.marca === segundas[indice]?.marca)
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/marcas.ts
teste: apps/api/src/atividade/prova-no-papel/marcas.test.ts › uma letra diferente, uma posição diferente
-return sortByPosicao(a).every((marca, indice) => marca.posicao === segundas[indice]?.posicao && marca.marca === segundas[indice]?.marca)
+return sortByPosicao(a).every((marca, indice) => marca.posicao === segundas[indice]?.posicao && true)
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/prova-no-papel.service.ts
teste: apps/api/src/atividade/prova-no-papel/leituras.int.test.ts › a aplicação que não existe é o
 const aplicacao = await folhas.aplicacaoTravada(aplicacaoId)
-if (aplicacao === undefined) throw new DomainException(ErrorCode.NAO_ENCONTRADO)
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/prova-no-papel.service.ts
teste: apps/api/src/atividade/prova-no-papel/leituras.int.test.ts › o código de outra prova da turma
-if (aplicacao.estado !== 'aberta') throw new DomainException(ErrorCode.FOLHA_NAO_E_DESTA_PROVA)
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/prova-no-papel.service.ts
teste: apps/api/src/atividade/prova-no-papel/leituras.int.test.ts › o código de outra prova da turma
-if (folha === undefined) throw new DomainException(ErrorCode.FOLHA_NAO_E_DESTA_PROVA)
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/prova-no-papel.service.ts
teste: apps/api/src/atividade/prova-no-papel/leituras.int.test.ts › a origem acompanha a conferência
-const paraGravar = paraANumeracaoOriginal(pedido.marcas, ordem).map(({ conferida, ...resposta }): RespostaParaGravar => ({ ...resposta, origem: conferida ? 'conferida' : 'leitura' }))
+const paraGravar = paraANumeracaoOriginal(pedido.marcas, ordem).map(({ conferida, ...resposta }): RespostaParaGravar => ({ ...resposta, origem: 'leitura' }))
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/prova-no-papel.service.ts
teste: apps/api/src/atividade/prova-no-papel/leituras.int.test.ts › a origem acompanha a conferência
-const paraGravar = paraANumeracaoOriginal(pedido.marcas, ordem).map(({ conferida, ...resposta }): RespostaParaGravar => ({ ...resposta, origem: conferida ? 'conferida' : 'leitura' }))
+const paraGravar = paraANumeracaoOriginal(pedido.marcas, ordem).map(({ conferida, ...resposta }): RespostaParaGravar => ({ ...resposta, origem: 'conferida' }))
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/prova-no-papel.service.ts
teste: apps/api/src/atividade/prova-no-papel/leituras.int.test.ts › caminho feliz
-if (!(await respostas.hasTentativa(aplicacaoId, folha.alunoId))) {
+if ((await respostas.hasTentativa(aplicacaoId, folha.alunoId))) {
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/prova-no-papel.service.ts
teste: apps/api/src/atividade/prova-no-papel/leituras.int.test.ts › caminho feliz
-await respostas.createTentativa(aplicacaoId, folha.alunoId)
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/prova-no-papel.service.ts
teste: apps/api/src/atividade/prova-no-papel/leituras.int.test.ts › caminho feliz
-await respostas.saveRespostas(aplicacaoId, folha.alunoId, paraGravar)
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/prova-no-papel.service.ts
teste: apps/api/src/atividade/prova-no-papel/leituras.int.test.ts › o mesmo `PUT` duas vezes
-if (mesmasMarcas(anteriores, pedido.marcas)) return { alunoId: folha.alunoId, resultado: 'repetida' as const }
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/prova-no-papel.service.ts
teste: apps/api/src/atividade/prova-no-papel/leituras.int.test.ts › outra letra sem
-if (!pedido.substituir) throw new DomainException(ErrorCode.LEITURA_DIFERENTE, undefined, undefined, undefined, anteriores)
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/prova-no-papel.service.ts
teste: apps/api/src/atividade/prova-no-papel/leituras.int.test.ts › outra letra com
-await respostas.substituir(aplicacaoId, folha.alunoId, paraGravar)
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/prova-no-papel.service.ts
teste: apps/api/src/atividade/prova-no-papel/leituras.int.test.ts › outra letra com
-await registro.save(tx, 'prova_papel.leitura_substituida', { entidadeId: folha.alunoId, depois: { atividadeAplicadaId: aplicacaoId } })
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/prova-no-papel.service.ts
teste: apps/api/src/atividade/prova-no-papel/leituras.int.test.ts › cada leitura conta um resultado
-countLeitura(tipo)
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/prova-no-papel.service.ts
teste: apps/api/src/atividade/prova-no-papel/leituras.int.test.ts › o log leva só os ids e o resultado
-this.#logger.info({ evento: 'prova_papel.leitura', escolaId, aplicacaoId, alunoId, tipo })
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/prova-no-papel.service.ts
teste: apps/api/src/atividade/prova-no-papel/leituras.int.test.ts › a ordem da versão que não é uma ordem de verdade
-if (erro instanceof DomainException) countLeitura(erro.codigo === ErrorCode.LEITURA_DIFERENTE ? 'diferente' : 'recusada')
+if (true) countLeitura(erro.codigo === ErrorCode.LEITURA_DIFERENTE ? 'diferente' : 'recusada')
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/prova-no-papel.service.ts
teste: apps/api/src/atividade/prova-no-papel/leituras.int.test.ts › cada leitura conta um resultado
-if (erro instanceof DomainException) countLeitura(erro.codigo === ErrorCode.LEITURA_DIFERENTE ? 'diferente' : 'recusada')
+if (erro instanceof DomainException) countLeitura(erro.codigo === ErrorCode.LEITURA_DIFERENTE ? 'recusada' : 'diferente')
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/prova-no-papel.controller.ts
teste: apps/api/src/atividade/prova-no-papel/leituras.int.test.ts › o código de outra prova da turma
-@Param('codigo', new ZodValidationPipe(codigoDaFolhaSchema, { errorCode: ErrorCode.FOLHA_NAO_E_DESTA_PROVA })) codigo: CodigoDaFolha,
+@Param('codigo', new ZodValidationPipe(codigoDaFolhaSchema)) codigo: CodigoDaFolha,
```

```mutacao
arquivo: packages/core/src/error/all-exceptions.filter.ts
teste: apps/api/src/atividade/prova-no-papel/leituras.int.test.ts › outra letra sem
-erro: { codigo: erro.codigo, mensagem: MENSAGENS_DE_ERRO[erro.codigo], requisicaoId, ...(erro.motivoDoPdf === undefined ? {} : { motivo: erro.motivoDoPdf }), ...(erro.marcasGravadas === undefined ? {} : { marcas: erro.marcasGravadas }) },
+erro: { codigo: erro.codigo, mensagem: MENSAGENS_DE_ERRO[erro.codigo], requisicaoId, ...(erro.motivoDoPdf === undefined ? {} : { motivo: erro.motivoDoPdf }) },
```

```mutacao
arquivo: packages/core/src/titular/leitura-do-titular.ts
teste: apps/api/test/arquivo-do-titular.int.test.ts › o ato do professor sobre outro aluno entra sem o dado do aluno
-where t.escola_id = ${escolaId} and t.autor_usuario_id = ${titularId} and t.acao not in ('senha_provisoria.gerada', 'senha_provisoria.alvo_lido', ${AS_DA_PROVA_NO_PAPEL})`,
+where t.escola_id = ${escolaId} and t.autor_usuario_id = ${titularId} and t.acao not in ('senha_provisoria.gerada', 'senha_provisoria.alvo_lido')`,
```

```mutacao
arquivo: packages/core/src/titular/leitura-do-titular.ts
teste: apps/api/test/arquivo-do-titular.int.test.ts › D85: a senha_provisoria.gerada feita pelo professor mostra
-when t.acao = 'senha_provisoria.gerada' then case t.depois->>'papel' ${PAPEL_DA_GERACAO} end
```

```mutacao
arquivo: packages/core/src/titular/leitura-do-titular.ts
teste: apps/api/test/arquivo-do-titular.int.test.ts › D85: a senha_provisoria.usada, que o aluno assina
-when t.acao = 'senha_provisoria.usada' then 'aluno'
```

```mutacao
arquivo: packages/core/src/titular/leitura-do-titular.ts
teste: apps/api/test/arquivo-do-titular.int.test.ts › aparece no arquivo do alvo com o papel de quem fez
-${PAPEL_DA_PROVA_NO_PAPEL}
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/prova-no-papel.controller.ts
teste: apps/api/src/atividade/prova-no-papel/leituras.int.test.ts › a resposta do `PUT` não fica em cache
 @RequirePermissao('atividade_aplicada', 'ler_folha')
-@Header('Cache-Control', 'no-store')
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/folhas.repository.ts
teste: apps/api/src/atividade/prova-no-papel/leituras.int.test.ts › leitura × leitura, letras diferentes
 .where(and(eq(folhaResposta.escolaId, requireEscolaId()), eq(folhaResposta.anoLetivoId, requireAnoEmCurso()), eq(folhaResposta.atividadeAplicadaId, aplicacaoId), eq(folhaResposta.codigo, codigo), isNull(folhaResposta.substituidaEm)))
-.for('update')
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/marcas.ts
teste: apps/api/src/atividade/prova-no-papel/marcas.test.ts › branco e anulada não têm alternativa
-if (marca === 'branco' || marca === 'anulada') return { questao, alternativa: null, anulada: marca === 'anulada', conferida: conferida === true }
+if (marca === 'branco' || false) return { questao, alternativa: null, anulada: false, conferida: conferida === true }
```

```mutacao
arquivo: packages/core/src/titular/leitura-do-titular.ts
teste: apps/api/test/arquivo-do-titular.int.test.ts › aparece no arquivo do alvo com o papel de quem fez
 sql`select ${selectColumns('id', 'acao', 'entidade', 'entidade_id', 'finalidade', 'em')},
-case
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/prova-no-papel.service.ts
teste: apps/api/src/atividade/prova-no-papel/leituras.int.test.ts › a ordem da versão que não é uma ordem de verdade, ou que é nula
 const ordem = readOrdem(await folhas.ordemDaVersao(aplicacaoId, folha.versao))
-if (ordem === null) throw new InvariantException('versão da prova sem ordem')
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/respostas-do-papel.repository.ts
teste: apps/api/src/atividade/prova-no-papel/prova-no-papel-isolamento.int.test.ts › a troca das respostas, sozinha
-if (respostas.length === 0) throw new InvariantException('gravação sem respostas')
```

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| tenancy-guardian (1ª) | "O `404` da prova encerrada (`FOLHA_NAO_E_DESTA_PROVA`) é diferente do `404` da aplicação fora do alcance (`NAO_ENCONTRADO`). […] Vale uma linha no techspec §6 dizendo que a distinção é intencional" | `techspec.md` é do Arquiteto: `TODO.md`, dono o Arquiteto (a próxima vez que abrir a Tech Spec) |
| conformidade-reviewer (1ª) | "Confirmar na 7.0, ou na tela da 16.0, que a validação do lote (D56) mostra a origem (`leitura`, `conferida` ou `manual`) ao professor antes de ele aprovar" | Tarefa 16.0 (a tela) e 7.0 (o lote): entra na linha "Contexto necessário" de cada uma, com o Arquiteto |
| conformidade-reviewer (1ª) | "Na 7.0, ou quando o encerramento corrigir a tentativa do papel, conferir que nenhum acerto ou desempenho calculado dessas respostas chega ao aluno, à família ou ao diagnóstico sem passar pelo lote aprovado" | Tarefa 7.0, com o Arquiteto |
| privacy-guardian (1ª) | "as duas ações novas têm `finalidade: null`. Há precedente, mas a regra 20, item 10, descreve a auditoria "com autor, data e finalidade"" | Não aplica: dar finalidade muda o que o arquivo do aluno mostra (comportamento do arquivo do titular, D85). Tarefa 6.0, que também grava a ação, com decisão do Arquiteto; `TODO.md` |
| infra-guardian (1ª) | "a gravação não tem `on conflict` e depende só da trava `for update` da folha. […] A 6.0 (lançar à mão e desfazer) precisa pegar a mesma trava e ter o teste de corrida "leitura × lançamento"" | Tarefa 6.0 (`6_task.md`, do Arquiteto) |
| infra-guardian (1ª) | "Quando a 16.0 der tela à leitura […] vale um cenário k6 da rajada de `PUT …/papel/leituras/:codigo` por escola" | Tarefa 16.0, com o Arquiteto |
| revisor-geral (1ª) | "`new DomainException(ErrorCode.LEITURA_DIFERENTE, undefined, undefined, undefined, anteriores)` é difícil de ler. […] vale trocar os argumentos opcionais por um objeto de opções nomeadas" | Não aplica: muda a assinatura de `DomainException`, que o repositório inteiro usa (`packages/core/src/error/domain.exception.ts`); `TODO.md` |
| revisor-geral (1ª) | "a terceira divergência que a tarefa declara (o log da leitura) aponta para a §7c, mas a §7c só descreve o log da recusa e o da falha do PDF. […] Vale o Arquiteto escrever isso na §7c, e a lista por alvo das duas ações no `cenarios.md` (§1, perto da linha 92)" | `techspec.md` e `cenarios.md` são do Arquiteto: `TODO.md`, dono o Arquiteto. A mesma linha da §7c é a que a tabela "Divergências resolvidas nesta tarefa" cita como "Onde está na spec" |
| test-engineer (1ª) | "não há caso de duas trocas em paralelo, as duas com `substituir: true` e letras diferentes, conferindo que fica uma auditoria por troca efetiva" | Não aplica: o próprio revisor diz que a trava da folha já está provada pelo "leitura × leitura"; cobertura extra. Tarefa 6.0, se o "leitura × lançamento" a pedir |
| test-engineer (1ª) | "o caso de permissão cobre coordenação e aluno. A camada de rede depende só da guarda da matriz, sem caso próprio na rota nova" | Não aplica: a matriz tem `ler_folha` como `nunca` para a rede, e `matriz.test.ts` (regra 10, item 8) é quem prova isso; a tarefa não altera a matriz |
| test-engineer (2ª) | "`leituras.int.test.ts:423`: o `not.toContain(transferido.usuarioId)` é quase redundante, porque o `404` já não leva lista. Para provar que a turma nova não vê a folha, valeria conferir também, no mesmo corpo, a ausência do código da folha (`codigo`). Não bloqueia." | Não aplica nesta rodada (recomendação de quem aprovou). Destino: `TODO.md`, dono quem tocar o `leituras.int.test.ts` de novo (6.0) |
| revisor-geral (2ª) | "`prova-no-papel.service.ts:161`: o comentário ainda diz que `recusada` é "a folha que não é desta prova, a posição que a prova não tem". Falta a aplicação fora do alcance, que o `metrics.ts` e o `runbook.md` já citam." | Não aplica nesta rodada (só comentário). Destino: `TODO.md`, dono quem tocar o `prova-no-papel.service.ts` de novo (6.0) |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-11-29 19:07:12 | 2026-11-29 19:08:02 | `tenancy-guardian` | 1 | APROVADO | adfb32b2cfbc4ad8e |
| 2026-11-29 19:07:27 | 2026-11-29 19:08:39 | `conformidade-reviewer` | 1 | APROVADO | afe070eb2545a504b |
| 2026-11-29 19:07:17 | 2026-11-29 19:08:48 | `privacy-guardian` | 1 | APROVADO | ae25b47b5895145bf |
| 2026-11-29 19:07:22 | 2026-11-29 19:08:53 | `infra-guardian` | 1 | APROVADO | a8996d5d376da26b3 |
| 2026-11-29 19:07:36 | 2026-11-29 19:09:08 | `revisor-geral` | 1 | APROVADO | aa4d1d391093eb646 |
| 2026-11-29 19:07:32 | 2026-11-29 19:10:39 | `test-engineer` | 1 | APROVADO | a25422d45184c1795 |
| 2026-11-29 19:52:05 | 2026-11-29 19:52:33 | `tenancy-guardian` | 2 | APROVADO | aa4ef121b6dafefa7 |
| 2026-11-29 19:52:20 | 2026-11-29 19:52:51 | `privacy-guardian` | 2 | APROVADO | a59e00e760f4ef225 |
| 2026-11-29 19:52:35 | 2026-11-29 19:52:58 | `infra-guardian` | 2 | APROVADO | a581200f0d662766c |
| 2026-11-29 19:52:50 | 2026-11-29 19:53:14 | `conformidade-reviewer` | 2 | APROVADO | a713d85da08dbacc8 |
| 2026-11-29 19:53:06 | 2026-11-29 19:53:42 | `test-engineer` | 2 | APROVADO | a845107f328aca79e |
| 2026-11-29 19:53:21 | 2026-11-29 19:53:45 | `revisor-geral` | 2 | APROVADO | a919b195779d7192c |
