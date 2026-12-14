# Tarefa 6.0 — "Marcar presente" na prova só discursiva, e o lote só com quem veio

**Funcionalidade:** assistente-e-papel-na-discursiva · **Depende de:** 5.0
**Subagentes obrigatórios:** `tenancy-guardian`, `infra-guardian`, `privacy-guardian`, `conformidade-reviewer`
**Porte:** grande

## Objetivo

Na prova no papel sem objetiva, o lançamento à mão com `marcas: []` cria a tentativa do aluno presente e o `DELETE` a desfaz; encerrada, o lote tem só os presentes.

## Contexto necessário

- `techspec.md` §3 (`marcas: []`), §4 (o `PUT …/respostas`), §5.4 ("Presença sem objetiva"), §7c
- `prd.md` RF5, §7 (quem faltou)
- `cenarios.md` §1 RF5 ("Redação no papel", "`marcas: []` numa prova com objetiva"), §2 (`PUT …/respostas`), §3 ("Presença × encerrar", "Presença dupla", "Desfazer × encerrar")
- `.claude/rules/10`, `80` (nenhuma resposta se perde)
- Código: `apps/api/src/atividade/prova-no-papel/prova-no-papel.service.ts` (o lançamento à mão e o `DELETE`), `respostas-do-papel.repository.ts`; `encerrar-no-papel.int.test.ts`
- Da 1.0: o contrato já aceita `marcas: []`, e `ProvaNoPapelService.lancar` a recusa em **qualquer** prova; ponha a condição "só sem objetiva". O `questoes` de `folhasResponseSchema` já aceita 0, e `discursivas?` já está em `folhaNaListaSchema`

## Subtarefas

- [x] 6.1 — `marcas: []` só sem objetiva (`ENTRADA_INVALIDA` na prova com objetiva); cria a tentativa sem autor; o `DELETE` desfaz
- [x] 6.2 — O encerramento leva ao lote só quem tem tentativa
- [x] 6.3 — Testes, com as três corridas em ordem forçada

## Arquivos previstos

| Arquivo | Novo ou alterado |
|---|---|
| `apps/api/src/atividade/prova-no-papel/prova-no-papel.service.ts` | alterado |
| `apps/api/src/atividade/prova-no-papel/folhas.repository.ts` | alterado |
| `packages/core/src/atividade/encerramento.ts` | alterado |
| `apps/api/src/atividade/prova-no-papel/presenca-no-papel.int.test.ts` | novo |
| `tasks/prd-assistente-e-papel-na-discursiva/techspec.md`, `cenarios.md`, `11_task.md`, `12_task.md` | alterado |
| `TODO.md` | alterado |

O `respostas-do-papel.repository.ts`, o `lancamento.int.test.ts` e o `encerrar-no-papel.int.test.ts` não mudaram: o
repository segue recusando a lista vazia (o isolamento já o afirma), e o service é que não o chama.

## Testes que provam a regra

| Cenário | Tipo | O que prova | O que distingue | Caso |
|---|---|---|---|---|
| §1 RF5 "Redação no papel: Marcar presente" | integração | a tentativa nasce; o lote só com os presentes, e aprova | 3 alunos, um faltou | `presenca-no-papel.int.test.ts › na redação, a lista de marcas vazia cria a tentativa do papel sem resposta…` |
| §1 RF5 "`marcas: []` numa prova com objetiva" | integração | `ENTRADA_INVALIDA`, nada gravado | só objetiva e mista; com e sem `substituir` | `presenca-no-papel.int.test.ts › com objetiva, a lista de marcas vazia é `400` e nada é gravado; na prova sem objetiva, a letra é `400`` |
| o `DELETE` | integração | marca, desfaz e encerra: fora do lote; marcar de novo dá uma tentativa | dois alunos; o desfazer é auditado | `presenca-no-papel.int.test.ts › marcar, desfazer e marcar de novo dá uma tentativa…` |
| §3 "Presença × encerrar" | integração, ordem forçada | `404` depois do encerrar; na inversa, entra no lote | as duas ordens | `presenca-no-papel.int.test.ts › presença × encerrar, o encerrar primeiro…` e `› encerrar × presença, a presença primeiro…` |
| §3 "Desfazer × encerrar" | integração, ordem forçada | `404` depois do encerrar; na inversa, sai do lote | as duas ordens | `presenca-no-papel.int.test.ts › desfazer × encerrar, o encerrar primeiro…` e `› encerrar × desfazer, o desfazer primeiro…` |
| §3 "Presença dupla" | integração, `Promise.all` | uma tentativa | as transações abertas juntas; quem serializa as duas é a trava da folha, e a chave única da tentativa é a segunda barreira | `presenca-no-papel.int.test.ts › presença dupla, as duas transações abertas juntas…` |
| §2 `marcas: []` | integração | os casos da F6b rodados com `marcas: []` | o ramo novo, não o antigo | `presenca-no-papel.int.test.ts › a colega sem vínculo, o vínculo encerrado nela e aberto noutra…`, `› escola sem ano letivo em curso…` e `› o aluno de outra turma, o da escola B…` |
| borda: aluno de outra turma; o que entrou depois da aplicação; o transferido | integração | `404`; o transferido é marcado pela folha dele | | `presenca-no-papel.int.test.ts › o aluno de outra turma, o da escola B, o que entrou depois…` e `› o aluno transferido depois da aplicação é marcado…` |
| §1 "Borda", a presença | integração | segue com `conversa_e_ferramentas` suspensa | | `presenca-no-papel.int.test.ts › com o Assistente suspenso na escola, o "Marcar presente" segue` |
| §1 RF5 "Destaque no papel com discursiva" | integração | o presente da redação e a mista com as objetivas em branco não têm `em_branco`; o papel só objetiva e a online não mudam | os quatro modos | `presenca-no-papel.int.test.ts › na redação, …` e `› na mista, a aluna com as objetivas todas em branco…`; `encerrar-no-papel.int.test.ts › a linha toda vazia sai em branco…`; `encerrar-com-discursiva.int.test.ts › a mesma redação deixada em branco…` |

## Como testar

- Lançamento: `apps/api/src/atividade/prova-no-papel/lancamento.int.test.ts › sem tentativa: 204, a tentativa papel já iniciada e enviada…` (163) e `› o corpo fora do contrato é 400…` (210).
- Corridas: `apps/api/test/write-block-trigger.ts` (`esperarNaTrava`), uma direção por caso; o encerramento de `encerrar-no-papel.int.test.ts`.
- Comando: `npx vitest run --project integracao apps/api/src/atividade/prova-no-papel/presenca-no-papel.int.test.ts`.
- Armadilha: a corrida se prova pelo efeito (uma tentativa, não duas), e a espera não casa o texto que a mutação tira.

## Autoconferência

1. Uma mutação por cláusula, na seção "Mutações"; o `--faltando` sai vazio. A trava da folha é anterior, e o diff não a toca.
2. Sem texto de tela.
3. Três alunos com um ausente; só objetiva e mista na recusa; as quatro combinações de modo no destaque.
4. A recusa da lista vazia vem depois do alcance e da folha: a prova com objetiva do caso é do próprio professor, com folha.
5. As asserções leem as tentativas, as correções e a resposta da rota.
6. Sem guarda nova.
7. Os comentários de `lancar`, da classe do service e de `lista` acompanham o código.
8. As duas divergências abaixo estão na `techspec.md` §5, item 4, e no `cenarios.md` §1.
9. O `PUT` e o `DELETE` da F6b, o encerramento do `core` e o `esperarNaTrava`: nenhuma peça nova.
10. `Promise.all` na presença dupla, com as duas presas; as quatro corridas com o encerrar em ordem forçada.
11. O caso da escola B está nos de `marcas: []`; o diff não acrescenta cláusula de escopo (a subconsulta de `lista` só troca o termo da origem).
12. `tenancy`: os casos do §2; `infra`: sem rota, índice nem migration, e uma escrita por clique; `privacy`: a tentativa sem autor, sem log novo, sem dado novo (a linha 64 do `lgpd.md` é da 8.0).
13. A tarefa não sustenta número.

## Fora do escopo desta tarefa

O lançamento das discursivas (7.0). A tela (11.0). A linha 64 do `docs/lgpd.md` é da 8.0.

## Divergências resolvidas nesta tarefa

| Divergência | Motivo | Onde está na spec |
|---|---|---|
| No papel com discursiva ninguém é destacado como `em_branco` (triagem do Arquiteto); muda `encerramento.ts` | o texto não entra no sistema: todo presente da redação sairia como "Nenhuma questão foi respondida" | `techspec.md` §5, item 4; `cenarios.md` §1, RF5, "Destaque no papel com discursiva" |
| O presente sai na lista das folhas como `manual`; muda `folhas.repository.ts` | sem resposta, a regra anterior ("senão `lida`") diria que uma folha foi lida | `techspec.md` §5, item 4; `cenarios.md` §1, RF5, "Redação no papel" |

## Mutações

--faltando: 0 linhas (11 blocos, 0 motivos)

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/prova-no-papel.service.ts
teste: apps/api/src/atividade/prova-no-papel/presenca-no-papel.int.test.ts › na mista, a aluna com as objetivas todas em branco não é destacada como em branco
falha: toBe(204)
-      if (pedido.marcas.length === 0 && ordem.questoes.length > 0) throw new DomainException(ErrorCode.ENTRADA_INVALIDA)
+      if (ordem.questoes.length > 0) throw new DomainException(ErrorCode.ENTRADA_INVALIDA)
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/prova-no-papel.service.ts
teste: apps/api/src/atividade/prova-no-papel/presenca-no-papel.int.test.ts › na redação, a lista de marcas vazia cria a tentativa do papel sem resposta; encerrada, o lote tem só os presentes, sem destaque, e aprova sem o que faltou
falha: toBe(204)
-      if (pedido.marcas.length === 0 && ordem.questoes.length > 0) throw new DomainException(ErrorCode.ENTRADA_INVALIDA)
+      if (pedido.marcas.length === 0) throw new DomainException(ErrorCode.ENTRADA_INVALIDA)
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/prova-no-papel.service.ts
teste: apps/api/src/atividade/prova-no-papel/presenca-no-papel.int.test.ts › com objetiva, a lista de marcas vazia é `400` e nada é gravado; na prova sem objetiva, a letra é `400`
falha: toEqual([nome, ENTRADA_INVALIDA])
-      if (pedido.marcas.length === 0 && ordem.questoes.length > 0) throw new DomainException(ErrorCode.ENTRADA_INVALIDA)
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/prova-no-papel.service.ts
teste: apps/api/src/atividade/prova-no-papel/presenca-no-papel.int.test.ts › marcar, desfazer e marcar de novo dá uma tentativa; o desfazer é auditado, e quem foi desfeito fica fora do lote
falha: toBe(204)
-      if (paraGravar.length > 0) await respostas.saveRespostas(aplicacaoId, alunoId, paraGravar)
+      await respostas.saveRespostas(aplicacaoId, alunoId, paraGravar)
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/folhas.repository.ts
teste: apps/api/src/atividade/prova-no-papel/presenca-no-papel.int.test.ts › na redação, a lista de marcas vazia cria a tentativa do papel sem resposta; encerrada, o lote tem só os presentes, sem destaque, e aprova sem o que faltou
falha: toEqual(['manual', 'manual', 'falta'])
-      const situacao: SituacaoDaFolha = aluno.tentativaId === null ? 'falta' : aluno.daFolha ? 'lida' : 'manual'
+      const situacao: SituacaoDaFolha = aluno.tentativaId === null ? 'falta' : 'lida'
```

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/folhas.repository.ts
teste: apps/api/src/atividade/prova-no-papel/folhas.int.test.ts › um item por aluno, com o código da folha ativa e a situação: falta, lida, manual e sem folha; quem entrou depois vem sem código, e a ordem é alfabética
falha: situacao: 'lida'
-    const daFolha = sql<boolean>`exists (select 1 from ${respostaAtividade} where ${respostaAtividade.escolaId} = ${folhaResposta.escolaId} and ${respostaAtividade.anoLetivoId} = ${folhaResposta.anoLetivoId} and ${respostaAtividade.atividadeAplicadaId} = ${folhaResposta.atividadeAplicadaId} and ${respostaAtividade.alunoId} = ${folhaResposta.alunoId} and ${respostaAtividade.origem} <> 'manual')`
+    const daFolha = sql<boolean>`exists (select 1 from ${respostaAtividade} where ${respostaAtividade.escolaId} = ${folhaResposta.escolaId} and ${respostaAtividade.anoLetivoId} = ${folhaResposta.anoLetivoId} and ${respostaAtividade.atividadeAplicadaId} = ${folhaResposta.atividadeAplicadaId} and ${respostaAtividade.alunoId} = ${folhaResposta.alunoId} and ${respostaAtividade.origem} = 'manual')`
```

```mutacao
arquivo: packages/core/src/atividade/encerramento.ts
teste: apps/api/src/atividade/discursiva/encerrar-com-discursiva.int.test.ts › a mesma redação deixada em branco, sem linha ou só com espaço, tabulação e quebra de linha, é destacada como em branco; a escrita, do lado, não
falha: toEqual(['em_branco'])
-  if (aplicacao.modo === 'papel_foto' && temDiscursiva) return () => false
+  if (temDiscursiva) return () => false
```

```mutacao
arquivo: packages/core/src/atividade/encerramento.ts
teste: apps/api/src/atividade/prova-no-papel/encerrar-no-papel.int.test.ts › a linha toda vazia sai em branco sem conferência e vira o destaque "em branco"; toda anulada, não: a anulada é resposta
falha: destaques: ['em_branco']
-  if (aplicacao.modo === 'papel_foto' && temDiscursiva) return () => false
+  if (aplicacao.modo === 'papel_foto') return () => false
```

```mutacao
arquivo: packages/core/src/atividade/encerramento.ts
teste: apps/api/src/atividade/prova-no-papel/presenca-no-papel.int.test.ts › na redação, a lista de marcas vazia cria a tentativa do papel sem resposta; encerrada, o lote tem só os presentes, sem destaque, e aprova sem o que faltou
falha: destaques: [] }))
-  if (aplicacao.modo === 'papel_foto' && temDiscursiva) return () => false
```

```mutacao
arquivo: packages/core/src/atividade/encerramento.ts
teste: apps/api/src/atividade/discursiva/encerrar-com-discursiva.int.test.ts › a mesma redação deixada em branco, sem linha ou só com espaço, tabulação e quebra de linha, é destacada como em branco; a escrita, do lado, não
falha: toEqual([])
-  return (alunoId) => !escreveram.has(alunoId)
+  return () => true
```

```mutacao
arquivo: packages/core/src/atividade/encerramento.ts
teste: apps/api/src/atividade/prova-no-papel/encerrar-no-papel.int.test.ts › a linha toda vazia sai em branco sem conferência e vira o destaque "em branco"; toda anulada, não: a anulada é resposta
falha: destaques: ['em_branco']
-  const novas = novasCorrecoes(questoesNoEfetivo, respostas, historico, await discursivasEmBrancoDe(tx, aplicacao, discursivas !== undefined))
+  const novas = novasCorrecoes(questoesNoEfetivo, respostas, historico, await discursivasEmBrancoDe(tx, aplicacao, true))
```

## Recomendações sem aplicar

Da ordem da 1ª rodada (`.processo/ordens/6_task-r1.md`), como a Mesa escreveu:

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| `privacy-guardian` 1ª e `conformidade-reviewer` 1ª | Quem marcou o aluno como presente não fica registrado: auditar (`prova_papel.presenca_marcada`, por alvo, sem conteúdo) ou assumir a omissão por escrito no `docs/lgpd.md` | Tarefa 8.0, que já mexe no `docs/lgpd.md`; muda comportamento, e a Tech Spec §5, item 4, diz hoje que a tentativa não tem autor |
| `privacy-guardian` 1ª | `docs/lgpd.md`, "Origem da resposta da prova no papel": `manual` na lista das folhas também é o presente sem resposta nem `registrada_por` | Tarefa 8.0, subtarefa 8.5 |
| `infra-guardian` 1ª | Contador por escola do `lancar` e do `desfazer`, com o desfecho (`gravada`, `repetida`, `substituida`, `recusada`) | `TODO.md` (acrescentar o item): métrica nova, e o revisor a pede "quando alguém mexer no arquivo de novo"; já era assim antes desta tarefa |
| `infra-guardian` 1ª | Confirmar que `origem` é `NOT NULL` e escrever isso no comentário de `folhas.repository.ts` | Recusada: a coluna aceita nulo (`resposta-atividade.ts:44`; a online não tem origem). No papel, o gatilho `resposta_atividade_origem_no_papel` exige a origem (`resposta-atividade.ts:26`), e a lista das folhas é só do papel |
| `conformidade-reviewer` 1ª e `revisor-geral` 1ª | A AIA da correção de objetiva (`docs/aia/correcao-de-objetiva.md`) não diz que no papel com discursiva ninguém é destacado como "em branco"; nomear o risco da marca fraca e o que o compensa | `TODO.md`, no item que esta tarefa já abriu para o Joaquim. A `conformidade-reviewer` pede antes de a spec fechar; o `revisor-geral`, antes do piloto |
| `conformidade-reviewer` 1ª | Na tela da prova sem objetiva, dizer "presente", e não "(lançada à mão)"; o resumo do papel não depende de `origem` | Tarefas 11.0 e 12.0, que já trazem a nota "Da 6.0" |
| `test-engineer` 1ª | Um caso com `substituir` numa redação no papel (recálculo do pendente e lote substituto da reabertura) | Tarefa 7.0: a reabertura no papel nasce nela (`substituirOAprovado` só é chamado pela correção da discursiva) |

Da 2ª rodada (`.processo/ordens/6_task-r2.md`):

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| `test-engineer` 2ª | A recusa do `DELETE` à professora da B vem do vínculo que ela não tem: a asserção de `presenca-no-papel.int.test.ts:203` prova que nada é apagado, mas seguiria verde sem a cláusula de escola no repository. Para provar o isolamento, falta quem passe pela checagem de vínculo e só esbarre no escopo | `TODO.md` (acrescentar o item), para o Validador conferir na validação, como o revisor pede. O `tenancy-guardian` 2ª leu o contrário (sem o escopo, a linha 204 quebraria): o item registra as duas leituras |
| `conformidade-reviewer` 2ª | Teste unitário de `discursivasEmBrancoDe` (papel com discursiva, papel sem, online), para a equivalência com o `.min(1)` não depender só do schema | `TODO.md` (acrescentar o item) |
| `revisor-geral` 2ª | O comentário de `discursivasEmBrancoDe` (`encerramento.ts`) citar o parâmetro `temDiscursiva` | `TODO.md` (acrescentar o item), para a próxima tarefa que tocar o arquivo |
| `test-engineer` 2ª | A troca da cláusula nova por `false` não tem bloco de mutação próprio | Recusada: o revisor diz que o bloco que tira a linha inteira cobre o mesmo efeito |
| `tenancy-guardian` 2ª | Confirmar que o schema nunca entrega `discursivas: []` | Nada a fazer: confirmado, `.min(1).optional()` em `packages/shared/src/assistente/conteudo.ts:172` |
| `infra-guardian` 2ª | O cabeçalho de "Mutações" diz 6 linhas, e o correto é 0 | Nada a fazer: a linha 91 do `6_task.md` já diz 0 linhas (11 blocos) |
| `infra-guardian` 2ª | A AIA da correção de objetiva ainda conta com o destaque `em_branco` na mista no papel | Já no `TODO.md`, no item aberto para o Joaquim |
| `conformidade-reviewer` 2ª | Arquivos alterados fora do diff informado, se mudaram depois da 1ª rodada, voltam para auditoria | Nada a fazer: `folhas.repository.ts`, `prova-no-papel.service.ts`, `techspec.md`, `11_task.md` e `12_task.md` não mudaram entre as fotografias das duas rodadas |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-12-13 05:28:16 | 2026-12-13 05:28:41 | `tenancy-guardian` | 1 | APROVADO | a02c2208779557d97 |
| 2026-12-13 05:28:20 | 2026-12-13 05:28:56 | `privacy-guardian` | 1 | APROVADO | a5fa2e35d59d7207a |
| 2026-12-13 05:28:18 | 2026-12-13 05:29:03 | `infra-guardian` | 1 | APROVADO | adb1eb6b75f1de25b |
| 2026-12-13 05:28:22 | 2026-12-13 05:29:24 | `conformidade-reviewer` | 1 | APROVADO | ae7ccbf1edacc843f |
| 2026-12-13 05:28:27 | 2026-12-13 05:29:25 | `revisor-geral` | 1 | APROVADO | a4df44d9f5abcb813 |
| 2026-12-13 05:28:24 | 2026-12-13 05:29:30 | `test-engineer` | 1 | APROVADO | a85077e0cee77dc48 |
| 2026-12-13 05:43:23 | 2026-12-13 05:43:40 | `tenancy-guardian` | 2 | APROVADO | aacff9d98e85a2487 |
| 2026-12-13 05:43:28 | 2026-12-13 05:43:46 | `infra-guardian` | 2 | APROVADO | aac9e3d3644f5b32b |
| 2026-12-13 05:43:34 | 2026-12-13 05:43:54 | `privacy-guardian` | 2 | APROVADO | a9a840a7cbb1d2071 |
| 2026-12-13 05:43:39 | 2026-12-13 05:44:02 | `conformidade-reviewer` | 2 | APROVADO | a4b610d7be2eb56f4 |
| 2026-12-13 05:43:52 | 2026-12-13 05:44:12 | `revisor-geral` | 2 | APROVADO | a3b784ad5d76203f8 |
| 2026-12-13 05:43:46 | 2026-12-13 05:44:35 | `test-engineer` | 2 | APROVADO | adffa7105464811e8 |
