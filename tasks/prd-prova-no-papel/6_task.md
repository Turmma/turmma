# Tarefa 6.0 — O professor lança à mão e desfaz as respostas de um aluno

**Funcionalidade:** prova-no-papel · **Depende de:** 5.0
**Subagentes obrigatórios:** `tenancy-guardian`, `privacy-guardian`, `conformidade-reviewer`, `infra-guardian`, `test-engineer`, `revisor-geral`
**Porte:** grande

## Objetivo

`PUT …/papel/alunos/:alunoId/respostas` grava as letras na numeração do caderno com origem `manual`; o `DELETE` desfaz a
tentativa; os dois exigem folha ativa, vão pela ordem de travas e auditam o que troca ou apaga.

## Contexto necessário

- `techspec.md` §4 (`respostas`, PUT e DELETE), §5.5, §6, §7 (auditoria), §7c (ordem das travas)
- `prd.md` RF12; casos de borda "Colegas trocaram de folha", "Marcou no caderno e não na folha"
- `cenarios.md` §1 RF12, c:36, c:37 (gravação), c:41, c:49, c:75, c:85; §2; §4 "manual × leitura", "manual × manual",
  "desfazer × leitura"
- 5.0: `respostas-do-papel.repository.ts` e `marcas.ts`, a gravação e a comparação reaproveitadas
- 5.0: `prova_papel.respostas_desfeitas` já está em `acoes.ts`, na lista por alvo e no índice (`0072`); aqui só se grava
  (`techspec.md` §7, "Como entra"). Sem migration nesta tarefa
- **Finalidade das duas ações: fica `null`** (Arquiteto, 29/11; `techspec.md` §7), como as outras sete da lista por alvo
- Do `TODO.md` (5.0, 2ª rodada): no caso do transferido de `leituras.int.test.ts`, o `404` da lista também sem o `codigo`;
  no comentário do `catch` da leitura (`prova-no-papel.service.ts:161`), `recusada` inclui a aplicação fora do alcance.
  Os dois saem do `TODO.md` com `[x]` no commit da tarefa

## Subtarefas

- [x] 6.1 — `PUT`: sem tentativa, cria com `envio = 'papel'`, iniciada e enviada; mesmas marcas, `204` e a origem fica; outras
  por cima, `409` sem `substituir`, e com ele troca e audita `prova_papel.leitura_substituida`
- [x] 6.2 — `DELETE`: apaga tentativa e respostas, audita `prova_papel.respostas_desfeitas` (aluno como alvo, sem letras);
  sem respostas, `204`
- [x] 6.3 — Folha ativa exigida nos dois, sob a trava
- [x] 6.4 — Testes
- [x] 6.5 — As duas do `TODO.md`: o `codigo` fora do `404` no caso do transferido (`leituras.int.test.ts`) e o comentário do
  `catch` da leitura com a aplicação fora do alcance

## Arquivos previstos

| Arquivo | Novo ou alterado |
|---|---|
| `apps/api/src/atividade/prova-no-papel/prova-no-papel.controller.ts`, `apps/api/src/atividade/prova-no-papel/prova-no-papel.service.ts`, `apps/api/src/atividade/prova-no-papel/respostas-do-papel.repository.ts` | alterados |
| `apps/api/src/atividade/prova-no-papel/lancamento.int.test.ts` | novo |
| `apps/api/src/atividade/prova-no-papel/leituras.int.test.ts` (6.5), `TODO.md` | alterados |
| `apps/api/src/atividade/prova-no-papel/prova-no-papel-isolamento.int.test.ts`, `apps/api/test/contracts.test.ts` | alterados |
| `packages/core/src/auditoria/acoes.ts` | alterado |

## Testes que provam a regra

| Cenário | Tipo | O que prova | O que distingue | Caso |
|---|---|---|---|---|
| manual sem tentativa | integração | tentativa `papel`, iniciada e enviada; origem `manual` | — | ``lancamento.int.test.ts › sem tentativa: `204`, a tentativa `papel` já iniciada e enviada`` |
| um lido e um manual, mesma versão e mesmas letras | integração | `resposta_atividade` idêntica | posições ≠ original | ``lancamento.int.test.ts › um lido e um manual da mesma versão, com as mesmas letras`` |
| manual por cima, outras marcas, sem `substituir` | integração | `409` | — | ``lancamento.int.test.ts › outras marcas sem `substituir`, por cima de um lançamento e de uma leitura`` |
| idem com `substituir` | integração | troca e audita | — | ``lancamento.int.test.ts › outras marcas com `substituir`: troca as respostas`` |
| mesmas marcas com `substituir: true` | integração | nada muda, nenhuma auditoria | — | ``lancamento.int.test.ts › as mesmas marcas com `substituir: true`, por cima de um lançamento e de uma leitura`` |
| o mesmo `PUT` duas vezes | integração | `204` nas duas, uma tentativa, nenhuma auditoria | — | ``lancamento.int.test.ts › o mesmo `PUT` duas vezes: `204` nas duas`` |
| manual com as marcas de uma leitura | integração | `204`; a origem fica `leitura` | — | ``lancamento.int.test.ts › as marcas de uma leitura: `204`, e a origem e a autora ficam as da leitura`` |
| segundo professor lança | integração | `registrada_por` é ele | — | ``lancamento.int.test.ts › a segunda professora da turma e da disciplina lança`` |
| desfazer | integração | a tentativa some | — | ``lancamento.int.test.ts › apaga a tentativa e as respostas do aluno, e só as dele nesta aplicação`` |
| depois de desfazer, a folha lê de novo | integração | o `PUT` de leitura grava | o mesmo código | ``lancamento.int.test.ts › depois de desfazer, a folha lê de novo com o mesmo código e grava`` |
| auditoria `respostas_desfeitas` | integração | aluno como alvo, sem letras | as letras procuradas no registro | ``lancamento.int.test.ts › audita `prova_papel.respostas_desfeitas` com o aluno como alvo`` |
| desfazer sem respostas | integração | `204` | — | ``lancamento.int.test.ts › sem respostas: `204`, nada muda e nenhuma auditoria nasce`` |
| clique duplo em desfazer | integração | `204` nos dois `DELETE` ao mesmo tempo, uma só auditoria | dois autores | ``lancamento.int.test.ts › o clique duplo em "Desfazer" (dois `DELETE` ao mesmo tempo): `204` nos dois, e uma só auditoria do desfazer`` |
| colegas trocaram de folha, versões diferentes | integração | desfazer as duas e lançar pelo caderno de cada um grava a numeração certa | ordens diferentes nas duas | ``lancamento.int.test.ts › colegas trocaram de folha, em versões diferentes`` |
| manual para `sem_folha` | integração | `404`, nada gravado | aluno ativo da turma | ``lancamento.int.test.ts › o lançamento para o aluno sem folha`` |
| desfazer para `sem_folha` | integração | `404` | — | ``lancamento.int.test.ts › o desfazer para o aluno sem folha`` |
| manual depois de encerrar | integração | `404`, respostas intactas | encerrada por SQL com `set_config` | ``lancamento.int.test.ts › o lançamento depois de encerrar`` |
| desfazer depois de encerrar | integração | idem | idem | ``lancamento.int.test.ts › o desfazer depois de encerrar`` |
| transferido: manual e desfazer | integração | valem pela folha ativa, um caso cada | vínculo encerrado | ``lancamento.int.test.ts › o transferido depois da prova (vínculo encerrado na turma, aberto noutra): o lançamento vale pela folha dele``; ``lancamento.int.test.ts › o transferido depois da prova: o desfazer vale pela folha dele`` |
| saiu antes do dia, com folha | integração | o manual grava | — | ``lancamento.int.test.ts › o aluno que saiu da turma antes do dia, com folha do aplicar: o lançamento grava`` |
| manual × leitura | integração | o manual sem `substituir`: `409`; uma tentativa | a leitura parada no INSERT | ``lancamento.int.test.ts › manual × leitura, a leitura primeiro``; ``lancamento.int.test.ts › leitura × manual, o manual primeiro`` |
| manual × manual, marcas diferentes | integração | o segundo `409`; sem mistura | `WriteBlockTrigger` nas respostas | ``lancamento.int.test.ts › manual × manual, marcas diferentes`` |
| manual × manual, mesmas marcas | integração | duas `204`, uma tentativa | idem | ``lancamento.int.test.ts › manual × manual, as mesmas marcas`` |
| desfazer × leitura | integração | a leitura depois grava; nunca meia tentativa | o desfazer parado no DELETE | ``lancamento.int.test.ts › desfazer × leitura, o desfazer primeiro``; ``lancamento.int.test.ts › leitura × desfazer, a leitura primeiro`` |
| aplicação da B; os três vínculos; sem ano em curso (PUT e DELETE) | integração | `404`, um caso por rota | — | ``prova-no-papel-isolamento.int.test.ts › a aplicação da escola B, com o aluno dela, no contexto da A: `404` do inexistente nas duas rotas``; ``prova-no-papel-isolamento.int.test.ts › sem vínculo na turma; com vínculo encerrado nela e aberto noutra; com vínculo na turma, mas noutra disciplina; a colega de outra turma: `404` em cada rota, e a tentativa da aluna fica``; ``prova-no-papel-isolamento.int.test.ts › escola sem ano letivo em curso (a virada do ano com a prova aberta): `404` nas duas rotas, e nada é gravado nem apagado`` |
| `alunoId` de outra turma da A (PUT e DELETE) | integração | `404`, nada gravado | — | ``prova-no-papel-isolamento.int.test.ts › o `alunoId` de outra turma da A: `404` de "não é desta prova" nas duas rotas, nada gravado, e a tentativa dele noutra prova fica`` |
| `alunoId` da B (PUT e DELETE) | integração | `404`, não `23503` | — | ``prova-no-papel-isolamento.int.test.ts › o `alunoId` da escola B, o professor, a coordenação e o inexistente: `404` igual ao do aluno de outra turma (não `23503`) nas duas rotas, e nada é gravado`` |
| coordenação (PUT e DELETE) | integração | `404` | — | ``prova-no-papel-isolamento.int.test.ts › a coordenação, o aluno e a professora de outra escola: `404`, o do inexistente (a guarda da matriz), e não `403`, nas duas rotas; nada é gravado nem apagado`` |

## Como testar

- Precedente direto: `apps/api/src/atividade/prova-no-papel/leituras.int.test.ts` (5.0), as corridas e o `409`
- Ordem forçada: `WriteBlockTrigger` e `esperarNaTrava` (`apps/api/test/write-block-trigger.ts`)
- `npx vitest run --project integracao apps/api/src/atividade/prova-no-papel/lancamento.int.test.ts`
- Armadilha (item 10(a)): cada direção de corrida é um caso

## Autoconferência

As doze perguntas do modelo (`.claude/skills/criar-tasks/task-template.md`), respondidas antes de codar e conferidas no fim. O plano está nas respostas e nas subtarefas: as duas rotas no controller e no service; a trava da aplicação e da folha ativa em um só método (`#folhaDoAlunoTravada`), na ordem da §7c; o miolo que a leitura e o lançamento repartem (`#save`) tirado do `readFolha` da 5.0; o `desfazer` e o `#deleteRespostas` no repository de respostas.

1. **Mutação de cada cláusula:** a seção "Mutações" tem um bloco por condição nova ou movida do service (o desfazer só audita com tentativa, a aplicação inexistente e a encerrada, a folha que não é da prova, a ordem sem versão, a tentativa nova, as mesmas marcas, o `409`, a troca e a auditoria), por termo do `where` do `delete` da tentativa e do das respostas, pela origem `manual`, pelas duas travas e pelo decorador do controller (`HttpCode`, `Header`, `IdPipe`, `ZodValidationPipe`). A ação da permissão não tem bloco, e o motivo está na seção.
2. **Texto na tela:** a tarefa não tem tela; nada novo para procurar em `e2e/`. Nenhuma mensagem nova: o `409` é o `LEITURA_DIFERENTE` da 5.0.
3. **O que distingue está no teste:** a ordem posta à mão, com duas versões de ordens diferentes (para as folhas trocadas entre colegas: lançar na numeração original, não na do caderno errado); o aluno sem folha (entrou depois) e o de outra turma, que a lista e o isolamento separam; a segunda professora, para o `registrada_por`; a colega da mesma prova, para o desfazer só apagar o aluno; a mesma aluna em outra prova, para o escopo da aplicação; as respostas escritas por extenso e não calculadas pela conta do código.
4. **Checagem anterior que responde antes:** o alcance da aplicação (`NAO_ENCONTRADO`) e a guarda da matriz (coordenação, aluno) respondem antes da folha; por isso cada caso de "não é desta prova" tem a aplicação alcançada e aberta, e o de prova encerrada tem a folha ativa, senão a recusa viria da folha. O teste cria o que precisa (escolas, alunos, vínculos, aplicação).
5. **A asserção olha o resultado:** respostas e tentativas são lidas do banco, por SQL; o `409` se prova pelo corpo parseado pelo contrato; a auditoria, pela linha inteira (ação, entidade, alvo, autor, `depois`, finalidade nula) e pela ausência das letras; a trava da aplicação, por um `for update nowait` que tem de falhar com a escrita parada; o `500` do defeito de dados, pela `InvariantException` no log.
6. **Guarda nova:** nenhuma. O `contracts.test.ts` ganhou o caso da 6.0 (nenhum esquema de resposta; o corpo estrito não aceita autor, origem, versão nem `conferida`). Se o portão reprovar uma guarda existente, a correção entra aqui.
7. **Comentário que afirma o que o código não faz:** conferi os docblocks do controller, do service (`lancar`, `desfazer`, `#folhaDoAlunoTravada`, `#save`, o `catch` da leitura da 6.5) e do repository contra o código depois da última mudança, e o de `prova_papel.respostas_desfeitas` em `acoes.ts` ("só quando havia tentativa").
8. **A divergência registrada:** cinco, na tabela abaixo, cada uma com o texto no `techspec.md`. Nenhuma baixa critério de aceite: a coordenação recebe o `404` (e não o `403` da linha da tabela de testes), como o `cenarios.md` §2 e a regra 10 mandam.
9. **Peça que já existe:** as contas de marcas são as de `marcas.ts` (`paraANumeracaoOriginal`, `paraAPosicaoDoCaderno`, `mesmasMarcas`), importadas e não copiadas; a trava e o alcance são os de `FolhasRepository`; o recorder de auditoria, as duas ações de `acoes.ts`, o esquema do corpo em `packages/shared`, o `WriteBlockTrigger` e o `esperarNaTrava` já existiam.
10. **Corrida:** cada direção é um caso (manual × leitura, leitura × manual, manual × manual com marcas diferentes e iguais, desfazer × leitura e leitura × desfazer), com a escrita parada no `WriteBlockTrigger` e a outra esperando a trava; depois de soltar, o teste confere a tentativa única e as respostas da primeira.
11. **Isolamento:** cada linha da tabela do isolamento tem o caso (coluna "Caso"), e o repository tem os seus, sozinho, em três contextos de outra escola e de outro ano; tirar o `escolaId`, o `anoLetivoId` ou a aplicação do `where` de qualquer `delete` novo deixa um caso vermelho (os blocos de mutação o mostram).
12. **Guardiões:** `tenancy-guardian` (os `delete` prendem escola, ano, aplicação e aluno; a aplicação é travada antes da folha; o `404` é igual para as recusas); `privacy-guardian` (nenhum campo pessoal novo; a auditoria leva o aluno como alvo e nenhuma letra; `docs/lgpd.md` já cita as duas ações); `conformidade-reviewer` (a IA não participa: a letra é do professor, com autor humano em `registrada_por`, e o desfazer é auditado).

## Fora do escopo desta tarefa

A correção do lido e do manual (7.0); a tela (13.0).

## Divergências resolvidas nesta tarefa

| Divergência | Motivo | Onde está na spec |
|---|---|---|
| Coordenação no `PUT` e no `DELETE`: a linha "coordenação (PUT e DELETE)" da tabela de testes diz `403`, e o caso afirma `404` | A matriz dá `nunca` à coordenação, e a guarda da matriz responde o `404` do inexistente em toda rota de `atividade_aplicada` (regra 10, item 6): o `403` confirmaria que o id existe. É o que as outras rotas do papel já provam | `techspec.md` §4 ("Coordenação, rede e aluno nas rotas do papel recebem o `404` do inexistente") e `cenarios.md` §2, última linha |
| O `409` do lançamento à mão é o `LEITURA_DIFERENTE` da leitura, com as marcas na posição do caderno | A Tech Spec diz só "`409`"; um código só serve a tela da 13.0 (as duas leituras lado a lado) e o contrato já tem o corpo (`leituraDiferenteResponseSchema`) | `techspec.md` §5, passo 5 ("O `409` do manual é o `LEITURA_DIFERENTE`") |
| Prova encerrada no lançamento e no desfazer: `NAO_ENCONTRADO`, como a reimpressão (a leitura responde `FOLHA_NAO_E_DESTA_PROVA`, porque o código é o que ela procura) | A Tech Spec diz só `404`; as três rotas de `alunoId` ficam com um código só para a aplicação que não se alcança, e o `alunoId` sem folha é o `FOLHA_NAO_E_DESTA_PROVA` | `techspec.md` §5, passo 5 ("encerrada, `NAO_ENCONTRADO`, como a reimpressão") |
| O desfazer de quem não tem tentativa é `204` **sem** auditoria; a `respostas_desfeitas` só nasce quando havia tentativa a desfazer | O `204` repetido não pode criar um registro por clique (idempotência, como o `PUT` repetido) | `techspec.md` §5, passo 5 ("só quando havia tentativa") e `acoes.ts` |
| O `alunoId` fora do formato de UUID é `NAO_ENCONTRADO` (o `IdPipe`), e não `FOLHA_NAO_E_DESTA_PROVA` | É o que a reimpressão da 3.0 já faz e testa; o formato errado não diz nada sobre a existência de um id | `techspec.md` §4 (a frase do `404` único) |

## Mutações

--faltando: 0 linhas (41 blocos, 0 motivos)

Cada bloco sai do service, do repository ou do controller, e roda o caso que o nome diz, na integração (`lancamento.int.test.ts`, `prova-no-papel-isolamento.int.test.ts` e `leituras.int.test.ts`, que sobem a API e o banco de teste). A gravação que a leitura e o lançamento repartem (`#save`) e o `#deleteRespostas` saíram do `readFolha` e do `substituir` da 5.0: as linhas movidas têm bloco aqui, com o caso do manual onde ele distingue. Os dois termos do `if` de `#folhaDoAlunoTravada` têm um bloco cada. A ação da permissão (`'lancar'`, `'desfazer'`) não tem bloco: sem o decorador a API não sobe (`permissao-boot-check.ts`, o que seria erro de carga), e as duas ações têm a mesma célula na matriz (`matriz.test.ts`).

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/prova-no-papel.service.ts
teste: apps/api/src/atividade/prova-no-papel/lancamento.int.test.ts › sem respostas: `204`, nada muda e nenhuma auditoria nasce
falha: auditoriasDe(id)).toEqual([])
-if (await new RespostasDoPapelRepository(tx).desfazer(aplicacaoId, alunoId)) await registro.save(tx, 'prova_papel.respostas_desfeitas', { entidadeId: alunoId, depois: { atividadeAplicadaId: aplicacaoId } })
+await new RespostasDoPapelRepository(tx).desfazer(aplicacaoId, alunoId)
+await registro.save(tx, 'prova_papel.respostas_desfeitas', { entidadeId: alunoId, depois: { atividadeAplicadaId: aplicacaoId } })
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/prova-no-papel.service.ts
teste: apps/api/src/atividade/prova-no-papel/lancamento.int.test.ts › audita `prova_papel.respostas_desfeitas` com o aluno como alvo
-if (await new RespostasDoPapelRepository(tx).desfazer(aplicacaoId, alunoId)) await registro.save(tx, 'prova_papel.respostas_desfeitas', { entidadeId: alunoId, depois: { atividadeAplicadaId: aplicacaoId } })
+await new RespostasDoPapelRepository(tx).desfazer(aplicacaoId, alunoId)
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/prova-no-papel.service.ts
teste: apps/api/src/atividade/prova-no-papel/lancamento.int.test.ts › audita `prova_papel.respostas_desfeitas` com o aluno como alvo
-if (await new RespostasDoPapelRepository(tx).desfazer(aplicacaoId, alunoId)) await registro.save(tx, 'prova_papel.respostas_desfeitas', { entidadeId: alunoId, depois: { atividadeAplicadaId: aplicacaoId } })
+if (await new RespostasDoPapelRepository(tx).desfazer(aplicacaoId, alunoId)) await registro.save(tx, 'prova_papel.respostas_desfeitas', { entidadeId: aplicacaoId, depois: { atividadeAplicadaId: aplicacaoId } })
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/prova-no-papel.service.ts
teste: apps/api/src/atividade/prova-no-papel/lancamento.int.test.ts › o desfazer para o aluno sem folha
 async desfazer(aplicacaoId: string, alunoId: string): Promise<void> {
 await this.banco.transaction(async (tx) => {
-await this.#folhaDoAlunoTravada(tx, aplicacaoId, alunoId)
 if (await new RespostasDoPapelRepository(tx).desfazer(aplicacaoId, alunoId)) await registro.save(tx, 'prova_papel.respostas_desfeitas', { entidadeId: alunoId, depois: { atividadeAplicadaId: aplicacaoId } })
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/prova-no-papel.service.ts
teste: apps/api/src/atividade/prova-no-papel/lancamento.int.test.ts › sem tentativa: `204`, a tentativa `papel` já iniciada e enviada
-const paraGravar = paraANumeracaoOriginal(pedido.marcas, ordem).map(({ questao, alternativa, anulada }): RespostaParaGravar => ({ questao, alternativa, anulada, origem: 'manual' }))
+const paraGravar = paraANumeracaoOriginal(pedido.marcas, ordem).map(({ questao, alternativa, anulada }): RespostaParaGravar => ({ questao, alternativa, anulada, origem: 'leitura' }))
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/prova-no-papel.service.ts
teste: apps/api/src/atividade/prova-no-papel/lancamento.int.test.ts › o branco grava `alternativa` nula e a anulada grava `anulada`
-const paraGravar = paraANumeracaoOriginal(pedido.marcas, ordem).map(({ questao, alternativa, anulada }): RespostaParaGravar => ({ questao, alternativa, anulada, origem: 'manual' }))
+const paraGravar = paraANumeracaoOriginal(pedido.marcas, ordem).map(({ questao, alternativa }): RespostaParaGravar => ({ questao, alternativa, anulada: false, origem: 'manual' }))
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/prova-no-papel.service.ts
teste: apps/api/src/atividade/prova-no-papel/lancamento.int.test.ts › o lançamento segura a aplicação em `for share` até o fim
-const aplicacao = await folhas.aplicacaoTravada(aplicacaoId)
+const aplicacao = await folhas.aplicacao(aplicacaoId)
 // Depois de encerrar não se lança nem se desfaz: o lote já foi corrigido.
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/prova-no-papel.service.ts
teste: apps/api/src/atividade/prova-no-papel/lancamento.int.test.ts › o desfazer segura a aplicação em `for share` até o fim
-const aplicacao = await folhas.aplicacaoTravada(aplicacaoId)
+const aplicacao = await folhas.aplicacao(aplicacaoId)
 // Depois de encerrar não se lança nem se desfaz: o lote já foi corrigido.
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/prova-no-papel.service.ts
teste: apps/api/src/atividade/prova-no-papel/lancamento.int.test.ts › manual × leitura, a leitura primeiro
-const folha = await folhas.folhaAtivaTravada(aplicacaoId, alunoId)
+const folha = await folhas.folhaAtiva(aplicacaoId, alunoId)
 if (folha === undefined) throw new DomainException(ErrorCode.FOLHA_NAO_E_DESTA_PROVA)
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/prova-no-papel.service.ts
teste: apps/api/src/atividade/prova-no-papel/lancamento.int.test.ts › desfazer × leitura, o desfazer primeiro
-const folha = await folhas.folhaAtivaTravada(aplicacaoId, alunoId)
+const folha = await folhas.folhaAtiva(aplicacaoId, alunoId)
 if (folha === undefined) throw new DomainException(ErrorCode.FOLHA_NAO_E_DESTA_PROVA)
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/prova-no-papel.service.ts
teste: apps/api/src/atividade/prova-no-papel/lancamento.int.test.ts › leitura × desfazer, a leitura primeiro
-const folha = await folhas.folhaAtivaTravada(aplicacaoId, alunoId)
+const folha = await folhas.folhaAtiva(aplicacaoId, alunoId)
 if (folha === undefined) throw new DomainException(ErrorCode.FOLHA_NAO_E_DESTA_PROVA)
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/prova-no-papel.service.ts
teste: apps/api/src/atividade/prova-no-papel/prova-no-papel-isolamento.int.test.ts › a aplicação da escola B, com o aluno dela, no contexto da A: `404` do inexistente
 // Depois de encerrar não se lança nem se desfaz: o lote já foi corrigido.
-if (aplicacao === undefined || aplicacao.estado !== 'aberta') throw new DomainException(ErrorCode.NAO_ENCONTRADO)
+if (aplicacao.estado !== 'aberta') throw new DomainException(ErrorCode.NAO_ENCONTRADO)
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/prova-no-papel.service.ts
teste: apps/api/src/atividade/prova-no-papel/lancamento.int.test.ts › o lançamento depois de encerrar
 // Depois de encerrar não se lança nem se desfaz: o lote já foi corrigido.
-if (aplicacao === undefined || aplicacao.estado !== 'aberta') throw new DomainException(ErrorCode.NAO_ENCONTRADO)
+if (aplicacao === undefined) throw new DomainException(ErrorCode.NAO_ENCONTRADO)
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/prova-no-papel.service.ts
teste: apps/api/src/atividade/prova-no-papel/lancamento.int.test.ts › o desfazer depois de encerrar
 // Depois de encerrar não se lança nem se desfaz: o lote já foi corrigido.
-if (aplicacao === undefined || aplicacao.estado !== 'aberta') throw new DomainException(ErrorCode.NAO_ENCONTRADO)
+if (aplicacao === undefined) throw new DomainException(ErrorCode.NAO_ENCONTRADO)
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/prova-no-papel.service.ts
teste: apps/api/src/atividade/prova-no-papel/lancamento.int.test.ts › o lançamento para o aluno sem folha
 const folha = await folhas.folhaAtivaTravada(aplicacaoId, alunoId)
-if (folha === undefined) throw new DomainException(ErrorCode.FOLHA_NAO_E_DESTA_PROVA)
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/prova-no-papel.service.ts
teste: apps/api/src/atividade/prova-no-papel/lancamento.int.test.ts › o desfazer para o aluno sem folha
 const folha = await folhas.folhaAtivaTravada(aplicacaoId, alunoId)
-if (folha === undefined) throw new DomainException(ErrorCode.FOLHA_NAO_E_DESTA_PROVA)
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/prova-no-papel.service.ts
teste: apps/api/src/atividade/prova-no-papel/lancamento.int.test.ts › a ordem da versão que é o `null` do JSON
 const ordem = readOrdem(await folhas.ordemDaVersao(aplicacaoId, versao))
-if (ordem === null) throw new InvariantException('versão da prova sem ordem')
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/prova-no-papel.service.ts
teste: apps/api/src/atividade/prova-no-papel/lancamento.int.test.ts › o mesmo `PUT` duas vezes: `204` nas duas
-if (!(await respostas.hasTentativa(aplicacaoId, alunoId))) {
+if (true) {
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/prova-no-papel.service.ts
teste: apps/api/src/atividade/prova-no-papel/lancamento.int.test.ts › o mesmo `PUT` duas vezes: `204` nas duas
-if (mesmasMarcas(anteriores, pedido.marcas)) return 'repetida'
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/prova-no-papel.service.ts
teste: apps/api/src/atividade/prova-no-papel/lancamento.int.test.ts › outras marcas sem `substituir`, por cima de um lançamento e de uma leitura
-if (!pedido.substituir) throw new DomainException(ErrorCode.LEITURA_DIFERENTE, undefined, undefined, undefined, anteriores)
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/prova-no-papel.service.ts
teste: apps/api/src/atividade/prova-no-papel/lancamento.int.test.ts › outras marcas com `substituir`: troca as respostas
-await registro.save(tx, 'prova_papel.leitura_substituida', { entidadeId: alunoId, depois: { atividadeAplicadaId: aplicacaoId } })
 return 'substituida'
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/prova-no-papel.service.ts
teste: apps/api/src/atividade/prova-no-papel/lancamento.int.test.ts › outras marcas com `substituir`: troca as respostas
-await respostas.substituir(aplicacaoId, alunoId, paraGravar)
 await registro.save(tx, 'prova_papel.leitura_substituida', { entidadeId: alunoId, depois: { atividadeAplicadaId: aplicacaoId } })
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/respostas-do-papel.repository.ts
teste: apps/api/src/atividade/prova-no-papel/prova-no-papel-isolamento.int.test.ts › o repository, sozinho, com o contexto de outra escola e de outro ano: o desfazer não apaga
 .delete(tentativaAtividade)
-.where(and(eq(tentativaAtividade.escolaId, requireEscolaId()), eq(tentativaAtividade.anoLetivoId, requireAnoEmCurso()), eq(tentativaAtividade.atividadeAplicadaId, aplicacaoId), eq(tentativaAtividade.alunoId, alunoId)))
+.where(and(eq(tentativaAtividade.anoLetivoId, requireAnoEmCurso()), eq(tentativaAtividade.atividadeAplicadaId, aplicacaoId), eq(tentativaAtividade.alunoId, alunoId)))
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/respostas-do-papel.repository.ts
teste: apps/api/src/atividade/prova-no-papel/prova-no-papel-isolamento.int.test.ts › o repository, sozinho, com o contexto de outra escola e de outro ano: o desfazer não apaga
 .delete(tentativaAtividade)
-.where(and(eq(tentativaAtividade.escolaId, requireEscolaId()), eq(tentativaAtividade.anoLetivoId, requireAnoEmCurso()), eq(tentativaAtividade.atividadeAplicadaId, aplicacaoId), eq(tentativaAtividade.alunoId, alunoId)))
+.where(and(eq(tentativaAtividade.escolaId, requireEscolaId()), eq(tentativaAtividade.atividadeAplicadaId, aplicacaoId), eq(tentativaAtividade.alunoId, alunoId)))
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/respostas-do-papel.repository.ts
teste: apps/api/src/atividade/prova-no-papel/lancamento.int.test.ts › apaga a tentativa e as respostas do aluno, e só as dele nesta aplicação
 .delete(tentativaAtividade)
-.where(and(eq(tentativaAtividade.escolaId, requireEscolaId()), eq(tentativaAtividade.anoLetivoId, requireAnoEmCurso()), eq(tentativaAtividade.atividadeAplicadaId, aplicacaoId), eq(tentativaAtividade.alunoId, alunoId)))
+.where(and(eq(tentativaAtividade.escolaId, requireEscolaId()), eq(tentativaAtividade.anoLetivoId, requireAnoEmCurso()), eq(tentativaAtividade.alunoId, alunoId)))
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/respostas-do-papel.repository.ts
teste: apps/api/src/atividade/prova-no-papel/lancamento.int.test.ts › apaga a tentativa e as respostas do aluno, e só as dele nesta aplicação
 .delete(tentativaAtividade)
-.where(and(eq(tentativaAtividade.escolaId, requireEscolaId()), eq(tentativaAtividade.anoLetivoId, requireAnoEmCurso()), eq(tentativaAtividade.atividadeAplicadaId, aplicacaoId), eq(tentativaAtividade.alunoId, alunoId)))
+.where(and(eq(tentativaAtividade.escolaId, requireEscolaId()), eq(tentativaAtividade.anoLetivoId, requireAnoEmCurso()), eq(tentativaAtividade.atividadeAplicadaId, aplicacaoId)))
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/respostas-do-papel.repository.ts
teste: apps/api/src/atividade/prova-no-papel/lancamento.int.test.ts › sem respostas: `204`, nada muda e nenhuma auditoria nasce
falha: auditoriasDe(id)).toEqual([])
-return apagadas.length > 0
+return true
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/respostas-do-papel.repository.ts
teste: apps/api/src/atividade/prova-no-papel/leituras.int.test.ts › a troca que tira uma questão
 async substituir(aplicacaoId: string, alunoId: string, respostas: readonly RespostaParaGravar[]): Promise<void> {
-await this.#deleteRespostas(aplicacaoId, alunoId)
 await this.saveRespostas(aplicacaoId, alunoId, respostas)
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/respostas-do-papel.repository.ts
teste: apps/api/src/atividade/prova-no-papel/prova-no-papel-isolamento.int.test.ts › a troca das respostas, sozinha, com o contexto de outra escola e de outro ano
 .delete(respostaAtividade)
-.where(and(eq(respostaAtividade.escolaId, requireEscolaId()), eq(respostaAtividade.anoLetivoId, requireAnoEmCurso()), eq(respostaAtividade.atividadeAplicadaId, aplicacaoId), eq(respostaAtividade.alunoId, alunoId)))
+.where(and(eq(respostaAtividade.anoLetivoId, requireAnoEmCurso()), eq(respostaAtividade.atividadeAplicadaId, aplicacaoId), eq(respostaAtividade.alunoId, alunoId)))
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/respostas-do-papel.repository.ts
teste: apps/api/src/atividade/prova-no-papel/prova-no-papel-isolamento.int.test.ts › a troca das respostas, sozinha, com o contexto de outra escola e de outro ano
 .delete(respostaAtividade)
-.where(and(eq(respostaAtividade.escolaId, requireEscolaId()), eq(respostaAtividade.anoLetivoId, requireAnoEmCurso()), eq(respostaAtividade.atividadeAplicadaId, aplicacaoId), eq(respostaAtividade.alunoId, alunoId)))
+.where(and(eq(respostaAtividade.escolaId, requireEscolaId()), eq(respostaAtividade.atividadeAplicadaId, aplicacaoId), eq(respostaAtividade.alunoId, alunoId)))
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/respostas-do-papel.repository.ts
teste: apps/api/src/atividade/prova-no-papel/leituras.int.test.ts › a troca só mexe nas respostas da aluna desta aplicação
 .delete(respostaAtividade)
-.where(and(eq(respostaAtividade.escolaId, requireEscolaId()), eq(respostaAtividade.anoLetivoId, requireAnoEmCurso()), eq(respostaAtividade.atividadeAplicadaId, aplicacaoId), eq(respostaAtividade.alunoId, alunoId)))
+.where(and(eq(respostaAtividade.escolaId, requireEscolaId()), eq(respostaAtividade.anoLetivoId, requireAnoEmCurso()), eq(respostaAtividade.alunoId, alunoId)))
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/respostas-do-papel.repository.ts
teste: apps/api/src/atividade/prova-no-papel/leituras.int.test.ts › a troca só mexe nas respostas da aluna desta aplicação
 .delete(respostaAtividade)
-.where(and(eq(respostaAtividade.escolaId, requireEscolaId()), eq(respostaAtividade.anoLetivoId, requireAnoEmCurso()), eq(respostaAtividade.atividadeAplicadaId, aplicacaoId), eq(respostaAtividade.alunoId, alunoId)))
+.where(and(eq(respostaAtividade.escolaId, requireEscolaId()), eq(respostaAtividade.anoLetivoId, requireAnoEmCurso()), eq(respostaAtividade.atividadeAplicadaId, aplicacaoId)))
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/prova-no-papel.controller.ts
teste: apps/api/src/atividade/prova-no-papel/lancamento.int.test.ts › sem tentativa: `204`, a tentativa `papel` já iniciada e enviada
 @RequirePermissao('atividade_aplicada', 'lancar')
-@HttpCode(HttpStatus.NO_CONTENT)
 @Header('Cache-Control', 'no-store')
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/prova-no-papel.controller.ts
teste: apps/api/src/atividade/prova-no-papel/lancamento.int.test.ts › apaga a tentativa e as respostas do aluno, e só as dele nesta aplicação
 @RequirePermissao('atividade_aplicada', 'desfazer')
-@HttpCode(HttpStatus.NO_CONTENT)
 @Header('Cache-Control', 'no-store')
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/prova-no-papel.controller.ts
teste: apps/api/src/atividade/prova-no-papel/lancamento.int.test.ts › a resposta não fica em cache
 @HttpCode(HttpStatus.NO_CONTENT)
-@Header('Cache-Control', 'no-store')
 async lancar(
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/prova-no-papel.controller.ts
teste: apps/api/src/atividade/prova-no-papel/lancamento.int.test.ts › a resposta não fica em cache
 @HttpCode(HttpStatus.NO_CONTENT)
-@Header('Cache-Control', 'no-store')
 async desfazer(@Param('id', IdPipe) atividadeAplicadaId: string, @Param('alunoId', IdPipe) alunoId: string): Promise<void> {
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/prova-no-papel.controller.ts
teste: apps/api/src/atividade/prova-no-papel/lancamento.int.test.ts › o corpo fora do contrato é `400` e nada é gravado
-@Body(new ZodValidationPipe(lancarRespostasRequestSchema)) corpo: LancarRespostasLido,
+@Body() corpo: LancarRespostasLido,
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/prova-no-papel.controller.ts
teste: apps/api/src/atividade/prova-no-papel/prova-no-papel-isolamento.int.test.ts › o `alunoId` ou a aplicação fora do formato de UUID
 @Param('id', IdPipe) atividadeAplicadaId: string,
-@Param('alunoId', IdPipe) alunoId: string,
+@Param('alunoId') alunoId: string,
 @Body(new ZodValidationPipe(lancarRespostasRequestSchema)) corpo: LancarRespostasLido,
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/prova-no-papel.controller.ts
teste: apps/api/src/atividade/prova-no-papel/prova-no-papel-isolamento.int.test.ts › o `alunoId` ou a aplicação fora do formato de UUID
-async desfazer(@Param('id', IdPipe) atividadeAplicadaId: string, @Param('alunoId', IdPipe) alunoId: string): Promise<void> {
+async desfazer(@Param('id', IdPipe) atividadeAplicadaId: string, @Param('alunoId') alunoId: string): Promise<void> {
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/prova-no-papel.controller.ts
teste: apps/api/src/atividade/prova-no-papel/prova-no-papel-isolamento.int.test.ts › o `alunoId` ou a aplicação fora do formato de UUID
-async desfazer(@Param('id', IdPipe) atividadeAplicadaId: string, @Param('alunoId', IdPipe) alunoId: string): Promise<void> {
+async desfazer(@Param('id') atividadeAplicadaId: string, @Param('alunoId', IdPipe) alunoId: string): Promise<void> {
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/prova-no-papel.controller.ts
teste: apps/api/src/atividade/prova-no-papel/prova-no-papel-isolamento.int.test.ts › o `alunoId` ou a aplicação fora do formato de UUID
-@Param('id', IdPipe) atividadeAplicadaId: string,
+@Param('id') atividadeAplicadaId: string,
 @Param('alunoId', IdPipe) alunoId: string,
 @Body(new ZodValidationPipe(lancarRespostasRequestSchema)) corpo: LancarRespostasLido,
```

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| privacy-guardian (1ª) | Escrever na linha 63 do `docs/lgpd.md` que o desfazer é correção e apaga de fato, para não parecer desvio da regra 20, item 15 | `TODO.md`: `docs/lgpd.md` não é arquivo desta tarefa; entra na tarefa que fechar a documentação da funcionalidade |
| privacy-guardian (1ª), infra-guardian (1ª) | Um log só com ids (`evento`, `escolaId`, `aplicacaoId`, `alunoId`) e um contador do resultado em `lancar` e `desfazer`, para ver em que escola a câmera não está lendo | `TODO.md`, com o Arquiteto: a lista de métricas da Tech Spec §7 (linha 177) traz `.leitura` por resultado e não traz o lançamento nem o desfazer; acrescentar é mudar contrato de observabilidade, não é correção |
| infra-guardian (1ª) | Na corrida entre reimpressão e lançamento, quem esperava a trava recebe `404 FOLHA_NAO_E_DESTA_PROVA`; a tela deve recarregar a lista, e não mostrar erro final | Contexto da 13.0 (a tela que consome essas rotas) |
| conformidade-reviewer (1ª) | A validação do lote (7.0) precisa levar `{ lidas, conferidas, manuais }` ao registro da validação (D56) | Contexto da 7.0, para o `conformidade-reviewer` dela conferir |
| revisor-geral (1ª) | `#folhaDoAlunoTravada` calcula a ordem da versão também no `desfazer`, que não a usa; versão com ordem corrompida faz o desfazer cair em `500` | `TODO.md`, com o Arquiteto: tirar a leitura da ordem do desfazer muda o comportamento no erro (hoje `500`, depois `204`) e o contrato que `lancamento.int.test.ts` fixa; não cabe como recomendação barata |
| revisor-geral (1ª) | `#save` repete `new DomainException(ErrorCode.LEITURA_DIFERENTE, undefined, undefined, undefined, anteriores)` | Já está no `TODO.md`, com o Arquiteto; fica como está |
| revisor-geral (2ª) | `auditoriasDe` (`lancamento.int.test.ts:122-126`) não filtra mais pela aplicação: num caso que aplique duas provas, chamado com o id da primeira ele também conta as auditorias da segunda. Hoje nenhum caso depende disso; se um futuro aplicar duas provas e contar auditorias, filtrar também pelo `atividadeAplicadaId` ou pelo `entidade_id` | `TODO.md`, dono: quem tocar o `lancamento.int.test.ts` de novo |
| test-engineer (2ª) | O caso do clique duplo prova o resultado (uma só auditoria), mas o `Promise.all` não garante que as duas transações se cruzem: um desfazer sem a trava ainda pode passar por sorte do horário. Registro para a validação, sem bloquear | Contexto do Validador (a conferência da regra 80 na validação da funcionalidade); o padrão de concorrência já foi aceito neste arquivo na 1ª rodada |
| test-engineer (2ª) | O caso `prova-no-papel-isolamento.int.test.ts:476` aplica uma prova a mais na escola A, que fica para os casos seguintes do arquivo. Hoje não muda nada, porque cada caso mede a diferença entre antes e depois; um caso futuro que conte registros absolutos da escola precisa levar isso em conta | `TODO.md`, dono: quem tocar o `prova-no-papel-isolamento.int.test.ts` de novo |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-11-29 21:07:51 | 2026-11-29 21:08:51 | `tenancy-guardian` | 1 | APROVADO | ae21398afdb8fafcf |
| 2026-11-29 21:07:53 | 2026-11-29 21:08:51 | `privacy-guardian` | 1 | APROVADO | a262f6d1c38929c9f |
| 2026-11-29 21:07:55 | 2026-11-29 21:08:52 | `conformidade-reviewer` | 1 | APROVADO | a3463df9cb3a7d6c8 |
| 2026-11-29 21:07:57 | 2026-11-29 21:08:53 | `infra-guardian` | 1 | APROVADO | a64d192d79d610c67 |
| 2026-11-29 21:08:01 | 2026-11-29 21:09:02 | `revisor-geral` | 1 | APROVADO | a574bb2d08d9fb9c5 |
| 2026-11-29 21:07:59 | 2026-11-29 21:11:21 | `test-engineer` | 1 | REPROVADO | a33def3768f155a7f |
| 2026-11-29 21:34:31 | 2026-11-29 21:34:59 | `revisor-geral` | 2 | APROVADO | ad27bd1f87a51bdc8 |
| 2026-11-29 21:34:24 | 2026-11-29 21:36:11 | `test-engineer` | 2 | APROVADO | afb91d3be59056915 |
