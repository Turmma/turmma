# Tarefa 9.0 — Rever a correção depois de aprovar, e o substituto rejeitado descarta

**Funcionalidade:** discursiva-e-redacao · **Depende de:** 8.0
**Subagentes obrigatórios:** `tenancy-guardian`, `conformidade-reviewer`, `infra-guardian`, `test-engineer`, `revisor-geral`, `privacy-guardian`
**Porte:** grande

## Objetivo

Depois da aprovação, o professor muda a correção de um aluno com `reabrir`: nasce a versão seguinte, pendente, num lote que
espera uma validação nova, e o aluno segue lendo a aprovada; rejeitar esse lote substituto descarta as versões pendentes, com
auditoria, e nada rejeitado chega ao aluno.

## Contexto necessário

- `techspec.md` §2 (a linha de `entrega.service.ts`), §5.5 (depois da primeira aprovação), §5.6 (a rejeição), §5.7, §7
  ("Auditoria")
- `prd.md` RF16, RF14 (a em branco sem correção)
- `cenarios.md` §1 (RF16, as seis linhas de integração; RF14/RF16), §3 ("Reabrir duas vezes", "Reabrir dois alunos", "Reabrir ×
  gabarito corrigido", "Rejeição × reabertura", "Aprovar × rejeitar o substituto")
- `revisao-spec.md`, rodada 4: a aprovação para depois do `lockLote`, e o vermelho do mutante é 40P01
- `.claude/rules/70` (itens 1, 3, 6), `80` (item 7), `20` (item 10)
- Código: `apps/api/src/entrega/entrega.service.ts:51` (`decidir`) e `entrega.repository.ts:102`; `createLote` com
  `substituiId` em `packages/core/src/atividade/correcao-de-objetiva.repository.ts`; o recálculo do gabarito corrigido em
  `apps/api/src/atividade/gabarito/gabarito.service.ts`

## Subtarefas

- [x] 9.1 — `reabrir: true` no `PUT` da 7.0: aplicação `for update`; a versão seguinte (ou a 1, na em branco sem correção),
  pendente; com lote pendente (outra reabertura, o gabarito corrigido), junta-se a ele; senão, `createLote` com `substituiId` e as
  objetivas recorrigidas iguais; auditoria `correcao_discursiva.reaberta`, por alvo, sem texto
- [x] 9.2 — `EntregaService.decidir` de um lote de correção: aplicação `for key share`, lote `for update`; no substituto, apaga
  as pendentes (função em `packages/core/src/atividade/`) com auditoria `correcao_discursiva.descartada`, e decide; o primeiro
  lote rejeitado não apaga nada
- [x] 9.3 — Testes

## Arquivos previstos

| Arquivo | Novo ou alterado |
|---|---|
| `apps/api/src/atividade/discursiva/correcao-discursiva.service.ts` | alterado |
| `apps/api/src/atividade/discursiva/correcao-discursiva.repository.ts` | alterado |
| `apps/api/src/entrega/entrega.service.ts` | alterado |
| `packages/core/src/atividade/descarte-de-discursiva.ts` | novo |
| `packages/core/src/atividade/correcao-de-objetiva.repository.ts` | alterado |
| `packages/core/src/index.ts` | alterado |
| `apps/api/src/atividade/discursiva/rever-correcao.int.test.ts` | novo |

## Testes que provam a regra

| Cenário | Tipo | O que prova | O que distingue | Caso |
|---|---|---|---|---|
| aprovado, `PUT` sem `reabrir` | integração | `CONFLITO` | |  `reabrir › o lote aprovado, PUT sem reabrir` |
| com `reabrir` | integração | versão 2 pendente, lote pendente com `substituiId`, a auditoria; o aluno lê a 1 | atualizar a 1 no lugar deixa vermelho |  `reabrir › com reabrir: a versão 2 nasce pendente…` |
| a versão da reabertura | integração | `cega = false` | a da correção cega antes de revelar era verdadeiro |  `reabrir › a versão da reabertura grava cega = false…` |
| reaprovado | integração | o anterior `substituida`, duas validações, o aluno lê a 2, as objetivas iguais; a versão 1 mantém a `validacao_id` e o `aprovada_em` da primeira | |  `reabrir › reaprovado: o lote anterior fica substituida…` |
| primeiro lote rejeitado (sem substituto) | integração | as pendentes ficam | apagar em toda rejeição deixa vermelho |  `rejeitar o lote › o primeiro lote rejeitado (sem substituto)…` |
| em branco sem correção, depois da aprovação | integração | sem `reabrir`, `CONFLITO`; com, versão 1 num lote pendente | |  `reabrir › a resposta em branco sem correção, depois da aprovação…` |
| rejeitar o substituto | integração | a 2 apagada, `correcao_discursiva.descartada`; o aluno lê a 1 | |  `rejeitar o lote › rejeitar o substituto: a versão 2 é apagada…` |
| depois disso, reabrir outro aluno | integração | o lote novo aprova só a versão nova dele | o `meu-diagnostico` lendo pelo lote mais novo deixa vermelho |  `rejeitar o lote › depois de rejeitar o substituto, reabrir outro aluno…` |
| reabrir duas vezes, o primeiro segurando a aplicação | integração | uma versão 2, um lote novo | o segundo esperado com `esperarNaTrava`; sem trava, vermelho |  `as corridas › reabrir duas vezes, o primeiro segurando a aplicação…` |
| reabrir dois alunos, um na trava | integração | um lote pendente, as duas versões; a aprovação marca as duas | |  `as corridas › reabrir dois alunos, o primeiro segurando a aplicação…` |
| reabrir × gabarito corrigido, nas duas ordens | integração | um lote pendente só | 23505 é o vermelho da mutação |  `as corridas › reabrir × gabarito corrigido` (os dois casos, uma por ordem) |
| rejeição × reabertura, nas duas ordens | integração | lote novo sem a descartada; ou as duas descartadas | estado final: nenhuma pendente presa a lote rejeitado |  `as corridas › rejeição × reabertura` (os dois casos) |
| aprovar × rejeitar o substituto, nas duas ordens | integração | `ENTREGA_JA_DECIDIDA` e a 2 aprovada; ou recusada, a 2 apagada, sem validação nova | a aprovação parada depois do `lockLote` |  `as corridas › aprovar × rejeitar o substituto` (os dois casos) |
| a auditoria das duas ações | integração | por alvo, sem texto nem devolutiva | |  `rejeitar o lote › a auditoria das duas ações…` |

## Como testar

- Substituição: `apps/api/src/atividade/correcao/substituicao.int.test.ts › o anterior passa a substituida…` (113), `› a ordem dos
  update…` (182) e `› duas correções antes de reaprovar: um pendente só…` (348).
- Gabarito: `apps/api/src/atividade/gabarito/gabarito-corridas.int.test.ts`, para as duas ordens com a trava.
- Corridas: `WriteBlockTrigger` e `esperarNaTrava` (`apps/api/test/write-block-trigger.ts`); parar a aprovação depois do
  `lockLote` com o `WriteBlockTrigger` no `update` de `correcao_discursiva`. O padrão do `esperarNaTrava` não contém `for update`
  (pergunta 10, item d).
- Montagem: `semearLote`, `aprovarOLote`, `corrigirGabaritoNoBanco` (`apps/api/test/atividade.fixture.ts`).
- Comando: `npx vitest run --project integracao apps/api/src/atividade/discursiva/rever-correcao.int.test.ts`; rode o arquivo cinco
  vezes antes da rodada.
- Sem tela.

## Autoconferência

As 13 perguntas do modelo (`.claude/skills/criar-tasks/task-template.md`), respondidas no plano antes de codar.

1. **Mutação de cada cláusula:** um bloco por cláusula nova de produção, na seção "Mutações": cada termo do `#reabre` (a versão pendente, o lote nunca aprovado, o `!reabrir`), o `pendente !== undefined` do `#loteDaReabertura`, a `exigirFuncaoAtiva`, o `reabre ? … : undefined`, a auditoria `reaberta`, o `substituiId !== null`, o `tipo === 'lote_de_correcao'` do `decidir`, os quatro termos do `where` do `deleteDiscursivasPendentes` e os termos de `corrigirLote`/`substituirOAprovado`. As duas guardas de invariante estão em "Sem bloco", com o motivo.
2. **O texto na tela:** nenhum; a tarefa não tem tela (a de "Rever correção" é da 14.0).
3. **O que distingue está no teste:** a versão 2 criada no lugar da 1 (a versão 1 mantém `validacao_id` e `aprovada_em`), a reabertura que cai no lote pendente em vez de criar outro (um lote pendente só), o primeiro lote rejeitado (sem `substitui_id`) que não apaga, o descarte preso à aplicação (a outra aplicação da turma e a outra escola ficam), a aprovada que não sai.
4. **Checagem anterior que responde antes:** o 404 da aplicação e da `ref` (sem aluno) responde antes do `CONFLITO` e do `reabrir`; o `CONFLITO` da aprovada responde antes de qualquer lote; a `FUNCAO_SUSPENSA` responde antes de gravar a versão (nada fica gravado).
5. **Asserção olha o resultado:** as linhas de `correcao_discursiva` (`versao`, `aprovada_em`, `validacao_id`, `cega`), as de `entrega` (`estado`, `substitui_id`), as de `validacao_do_lote` e as de `auditoria`, e o que o aluno lê no `meu-diagnostico`.
6. **Guarda nova:** nenhuma. `tools/guardas/discursiva-fora-da-ia.ts` é da 10.0; o `descartarDiscursivasPendentes` e o `deleteDiscursivasPendentes` só apagam e leem o aluno, o número e a versão (nunca texto, nível nem devolutiva), e a revisão (`conformidade-reviewer`) garante que nenhum caminho da IA chega aqui (D55).
7. **Comentário que afirma o que o código não faz:** os docblocks de `#reabre`, `#loteDaReabertura`, `substituirOAprovado`, `descartarDiscursivasPendentes`, `deleteDiscursivasPendentes` e `#lockERejeitarOLote` dizem a ordem das travas e o que cada um faz; cada afirmação tem caso (o `40P01` do descarte antes do lote é o do caso "aprovar × rejeitar", com a aprovação parada).
8. **Divergência:** as três da tabela abaixo; vão à `techspec.md` §5.7 e ao `cenarios.md` antes dos revisores. O `prd.md` não as contradiz (RF16 não diz o que fazer com `reabrir` sem o que reabrir nem com a função suspensa).
9. **Peça que já existe:** `corrigirLote` (agora com `substituirOAprovado` ao lado), `lotesVigentes`, `lockLote`, `exigirFuncaoAtiva`, `AuditoriaRecorder`, o gatilho `correcao_discursiva_aprovada_imutavel` e o índice parcial de uma pendente por resposta, `semearLote`, `aprovarOLote`, `WriteBlockTrigger` e `esperarNaTrava`.
10. **Duas ao mesmo tempo:** as oito corridas da seção "as corridas" (reabrir duas vezes, dois alunos, × gabarito corrigido nas duas ordens, rejeição × reabertura nas duas ordens, aprovar × rejeitar nas duas ordens), cada uma com a ordem forçada pela trava.
11. **Linha da tabela → caso:** a coluna "Caso" acima.
12. **Expressão nova de SQL que o runbook roda:** nenhuma; o `delete` é de `drizzle`, com o escopo do contexto. **Índice:** o `delete … where escola, ano, aplicação, aprovada_em is null` entra por `correcao_discursiva_uma_pendente` `(escola, aplicação, aluno, número) where aprovada_em is null`, o índice parcial que só tem as pendentes, pelo prefixo `(escola, aplicação)`.
13. **Documento que descreve a regra antiga:** `techspec.md` §5.7 e `cenarios.md` (as três linhas novas) ganham as divergências; `docs/` não descreve rejeitar o lote de correção apagando nada.

## Fora do escopo desta tarefa

"Rever correção" na tela (14.0); o arquivo do titular com as versões (10.0).

## Divergências resolvidas nesta tarefa

| Divergência | Motivo | Onde está na spec (`techspec.md` §, id do `cenarios.md`, documento da seção 11) |
|---|---|---|
| `reabrir: true` só tem efeito na resposta sem versão pendente de uma aplicação que já tem o lote aprovado; nos outros casos (a resposta com versão pendente, a aplicação que nunca teve lote aprovado) o `PUT` grava no lugar e o `reabrir` é ignorado | criar a versão 2 sobre a pendente violaria o índice parcial (uma pendente por resposta), e sem lote aprovado não há o que substituir | `techspec.md` §5.7 ("Como a 9.0 fechou a reabertura e a rejeição"), `cenarios.md` §1 (RF16, "`reabrir` onde não há o que reabrir") |
| Com a correção de objetiva suspensa, a reabertura que precisaria criar o lote responde `FUNCAO_SUSPENSA` e não grava nada; a que se junta a um lote pendente não consulta a suspensão | a versão pendente ficaria sem lote: retomada a função o lote vigente já está no gabarito e a rotina não o escreveria | `techspec.md` §5.7 (o mesmo parágrafo), `cenarios.md` §1 (RF16, "`correcao_de_objetiva` suspensa: a reabertura") |
| O lote substituto nasce de `substituirOAprovado` (`encerramento.ts`), que recalcula as objetivas no gabarito efetivo e escreve o lote mesmo com o aprovado já nele, em vez de copiar o lote aprovado; arquivos além dos previstos: `encerramento.ts`, `acoes.ts` e `acoes.test.ts` (as duas ações no catálogo fechado); e o `correcao-discursiva.repository.ts`, que já estava previsto, passa a ler a turma, a disciplina e o modo da aplicação | o corte do histórico (`criadaEm`) fica coerente com o lote novo, e o `corrigirLote` tinha o atalho `ja_no_gabarito` que impedia o lote | `techspec.md` §5.7 (o mesmo parágrafo), `cenarios.md: não descreve` (a escolha é de como o lote nasce) |
| `correcao-discursiva.int.test.ts` deixa de devolver a versão da Bia a pendente por SQL sem gatilhos e passa a reabrir pela rota: a pendente que se edita é a versão 2, e a 1 segue aprovada | a recomendação da 8.0 (conformidade-reviewer e revisor-geral, 1ª rodada) mandava trocar quando a reabertura existisse | `cenarios.md: não descreve` (é de teste) |

## Mutações

Um bloco por cláusula nova de produção (a lista do `--faltando`), cada um aplicado com o caso citado isolado.

```mutacao
arquivo: apps/api/src/atividade/discursiva/correcao-discursiva.service.ts
teste: apps/api/src/atividade/discursiva/rever-correcao.int.test.ts › reabrir duas vezes
-if (ultima?.aprovadaEm === null || !(await repositorio.loteJaAprovado(id))) return false
+if (!(await repositorio.loteJaAprovado(id))) return false
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/correcao-discursiva.service.ts
teste: apps/api/src/atividade/discursiva/rever-correcao.int.test.ts › `reabrir` onde não há o que reabrir
-if (ultima?.aprovadaEm === null || !(await repositorio.loteJaAprovado(id))) return false
+if (ultima?.aprovadaEm === null) return false
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/correcao-discursiva.service.ts
teste: apps/api/src/atividade/discursiva/rever-correcao.int.test.ts › o lote aprovado, `PUT` sem `reabrir`
-if (!reabrir) throw new DomainException(ErrorCode.CONFLITO)
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/correcao-discursiva.service.ts
teste: apps/api/src/atividade/discursiva/rever-correcao.int.test.ts › reabrir o segundo aluno com o substituto pendente
-if (pendente !== undefined) return pendente.id
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/correcao-discursiva.service.ts
teste: apps/api/src/atividade/discursiva/rever-correcao.int.test.ts › com `reabrir`: a versão 2 nasce pendente
-const entregaId = reabre ? await this.#loteDaReabertura(tx, aplicacao) : undefined
+const entregaId = undefined
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/correcao-discursiva.service.ts
teste: apps/api/src/atividade/discursiva/rever-correcao.int.test.ts › com `reabrir`: a versão 2 nasce pendente
-if (entregaId !== undefined) await registro.save(tx, 'correcao_discursiva.reaberta', { entidadeId: id, depois: { alunoId, numero, versao: salva.versao, entregaId } })
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/correcao-discursiva.service.ts
teste: apps/api/src/atividade/discursiva/rever-correcao.int.test.ts › reabrir sem lote pendente é recusado sem gravar nada
-await exigirFuncaoAtiva(new SuspensaoRepository(tx), 'correcao_de_objetiva')
```

```mutacao
arquivo: apps/api/src/entrega/entrega.service.ts
teste: apps/api/src/atividade/discursiva/rever-correcao.int.test.ts › rejeitar o substituto: a versão 2 é apagada
-if (lote.substituiId !== null) await descartarDiscursivasPendentes(tx, lote.atividadeAplicadaId, entregaId)
```

```mutacao
arquivo: apps/api/src/entrega/entrega.service.ts
teste: apps/api/src/atividade/discursiva/rever-correcao.int.test.ts › o primeiro lote rejeitado
-if (lote.substituiId !== null) await descartarDiscursivasPendentes(tx, lote.atividadeAplicadaId, entregaId)
+await descartarDiscursivasPendentes(tx, lote.atividadeAplicadaId, entregaId)
```

```mutacao
arquivo: apps/api/src/entrega/entrega.service.ts
teste: apps/api/src/atividade/discursiva/rever-correcao.int.test.ts › rejeitar o substituto: a versão 2 é apagada
-if (pendente.tipo === 'lote_de_correcao') await this.#lockERejeitarOLote(tx, id)
```

```mutacao
arquivo: apps/api/src/entrega/entrega.service.ts
teste: apps/api/src/atividade/discursiva/rever-correcao.int.test.ts › aprovar × rejeitar o substituto, a aprovação primeiro
-    const lote = await new CorrecaoRepository(tx).lockLote(entregaId)
+    const previa = await new CorrecaoRepository(tx).lote(entregaId)
+    if (previa !== undefined && previa.substituiId !== null) await descartarDiscursivasPendentes(tx, previa.atividadeAplicadaId, entregaId)
+    const lote = await new CorrecaoRepository(tx).lockLote(entregaId)
```

```mutacao
arquivo: packages/core/src/atividade/correcao-de-objetiva.repository.ts
teste: apps/api/src/atividade/discursiva/rever-correcao.int.test.ts › no repository, o descarte das pendentes
 .delete(correcaoDiscursiva)
 .where(
 and(
-eq(correcaoDiscursiva.escolaId, requireEscolaId()),
```

```mutacao
arquivo: packages/core/src/atividade/correcao-de-objetiva.repository.ts
teste: apps/api/src/atividade/discursiva/rever-correcao.int.test.ts › no repository, o descarte das pendentes
 .where(
 and(
 eq(correcaoDiscursiva.escolaId, requireEscolaId()),
-eq(correcaoDiscursiva.anoLetivoId, requireAnoEmCurso()),
```

```mutacao
arquivo: packages/core/src/atividade/correcao-de-objetiva.repository.ts
teste: apps/api/src/atividade/discursiva/rever-correcao.int.test.ts › o descarte é da aplicação do lote rejeitado
 eq(correcaoDiscursiva.anoLetivoId, requireAnoEmCurso()),
-eq(correcaoDiscursiva.atividadeAplicadaId, atividadeAplicadaId),
```

```mutacao
arquivo: packages/core/src/atividade/correcao-de-objetiva.repository.ts
teste: apps/api/src/atividade/discursiva/rever-correcao.int.test.ts › rejeitar o substituto: a versão 2 é apagada
 eq(correcaoDiscursiva.atividadeAplicadaId, atividadeAplicadaId),
-isNull(correcaoDiscursiva.aprovadaEm),
```

```mutacao
arquivo: packages/core/src/atividade/encerramento.ts
teste: apps/api/src/atividade/discursiva/rever-correcao.int.test.ts › com `reabrir`: a versão 2 nasce pendente
-if (!substituir && jaNoEfetivo(vigente, doArtefato, efetivo)) return 'ja_no_gabarito'
+if (jaNoEfetivo(vigente, doArtefato, efetivo)) return 'ja_no_gabarito'
```

```mutacao
arquivo: packages/core/src/atividade/encerramento.ts
teste: apps/api/src/atividade/discursiva/encerrar-com-discursiva.int.test.ts › encerrada, a correção de quem escreveu tem
-const jaNoEfetivo = (vigente: LoteVigente | undefined, doArtefato: readonly number[], efetivo: readonly number[]): boolean => vigente !== undefined && mesmoGabarito(gabaritoDoLote(vigente.gabarito, doArtefato), efetivo)
+const jaNoEfetivo = (vigente: LoteVigente | undefined, doArtefato: readonly number[], efetivo: readonly number[]): boolean => mesmoGabarito(gabaritoDoLote(vigente.gabarito, doArtefato), efetivo)
```

```mutacao
arquivo: packages/core/src/atividade/encerramento.ts
teste: apps/api/src/atividade/gabarito/gabarito-corridas.int.test.ts › dois "Corrigir de novo"
-const jaNoEfetivo = (vigente: LoteVigente | undefined, doArtefato: readonly number[], efetivo: readonly number[]): boolean => vigente !== undefined && mesmoGabarito(gabaritoDoLote(vigente.gabarito, doArtefato), efetivo)
+const jaNoEfetivo = (vigente: LoteVigente | undefined, doArtefato: readonly number[], efetivo: readonly number[]): boolean => vigente !== undefined
```

```mutacao
arquivo: packages/core/src/atividade/encerramento.ts
teste: apps/api/src/atividade/gabarito/gabarito.int.test.ts › com o recorrigido rejeitado, voltar ao gabarito do aprovado
-if (!substituir && jaNoEfetivo(vigente, doArtefato, efetivo)) return 'ja_no_gabarito'
+if (!substituir && false) return 'ja_no_gabarito'
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/correcao-discursiva.service.ts
teste: apps/api/src/atividade/discursiva/rever-correcao.int.test.ts › com `reabrir`: a versão 2 nasce pendente
-if (nova === undefined) throw new InvariantException('lote da reabertura não criado')
+if (nova !== undefined) throw new InvariantException('lote da reabertura não criado')
```

```mutacao
arquivo: apps/api/src/entrega/entrega.service.ts
teste: apps/api/src/atividade/discursiva/rever-correcao.int.test.ts › rejeitar o substituto: a versão 2 é apagada
-if (lote === undefined) throw new DomainException(ErrorCode.NAO_ENCONTRADO)
+if (lote !== undefined) throw new DomainException(ErrorCode.NAO_ENCONTRADO)
```

As duas guardas de invariante (`nova === undefined` e `lote === undefined`) não têm entrada que as alcance: depois de `substituirOAprovado` sem função suspensa, com respostas e a aplicação travada, sempre sobra um pendente, e a entrega do tipo `lote_de_correcao` que `porId` achou tem o lote (chave estrangeira). O bloco prova só o sentido da condição.

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| conformidade-reviewer (1ª) | `reabrir: true` ignorado em silêncio quando não há o que reabrir: a tela "Rever correção" não deve prometer "volta a esperar aprovação" sem confirmar pelo estado do lote, ou o DTO devolve se houve reabertura | 14.0 (a tela "Rever correção", "Fora do escopo desta tarefa"); mudar o DTO é mudar contrato. A divergência 1 da tarefa registra o comportamento |
| conformidade-reviewer (1ª) | frase no dossiê de conformidade (D61) dizendo que a versão rejeitada não fica guardada | `TODO.md`: o dossiê não é arquivo desta tarefa |
| revisor-geral (1ª) | `descartarDiscursivasPendentes` devolve a contagem que o único chamador descarta: virar `void` ou usar o número | `TODO.md`: muda a assinatura de função exportada em `packages/core/src/index.ts`, o que caduca todos os revisores por uma limpeza sem efeito |
| revisor-geral (1ª), tenancy-guardian (1ª) | mover `deleteDiscursivasPendentes` para um repository da discursiva no `core` | `TODO.md`, para a 10.0 (arquivo do titular com as versões), que mexe nas leituras de `correcao_discursiva`; o comentário do item 9 cobre o intervalo |
| privacy-guardian (1ª) | decidir se `correcao_discursiva.reaberta` e `.descartada` entram na lista fechada do arquivo do titular (D85, `acoes-por-alvo.ts`) | `TODO.md` (seção da 9.0), com dono vivo e com quem prova a decisão: a 10.0 não a tratou, e a Tech Spec §7 fechou o arquivo sem elas |
| infra-guardian (1ª) | histograma de duração da reabertura por escola, como o do `gabarito.service.ts` | `TODO.md`: métrica nova, muda comportamento observável; o `http.server.request.duration` por rota já mede |
| infra-guardian (1ª) | auditoria do descarte em `insert` em lote, em vez de uma linha por vez no laço | `TODO.md`: muda a escrita da auditoria na transação que segura as travas; o número de linhas tem teto (as versões reabertas de uma aplicação) |
| test-engineer (1ª) | caso com duas rejeições do substituto ao mesmo tempo, uma na trava | recusada: o `cenarios.md` §3 lista as corridas da 9.0 (reabrir × reabrir, dois alunos, × gabarito, rejeição × reabertura, aprovar × rejeitar) e RF16 não trata de rejeição dupla; a sequência está provada em `rever-correcao.int.test.ts` ("rejeitar de novo o lote já rejeitado") |
| revisor-geral (2ª) | os padrões `'select "entrega"."id", "entrega"."estado", "entrega"."criada_em"%'` (`rever-correcao.int.test.ts:77` e `:87`) copiam a ordem de `colunasDoLote` e dependem do corte do texto da consulta; trocar por `pg_locks` ou uma constante ao lado de `colunasDoLote` | `TODO.md`: refatoração de teste sem efeito em comportamento; o padrão hoje prova a ordem certa e estoura o tempo se as colunas mudarem (dono: a próxima tarefa que mexa em `colunasDoLote` ou em `esperarNaTrava`) |
| revisor-geral (2ª) | o comentário da parada, em `rever-correcao.int.test.ts:65-66`, cabe numa frase | recusada: é redação de comentário de teste, sem efeito; o texto de hoje diz a ordem das travas e o `40P01` |
| test-engineer (2ª) | o `aprovarLote` da escola B passa por `marcaLida` no Redis antes da transação; o 404 depende do alcance do `lockLote` | nenhuma ação: o próprio revisor diz para manter o caso como está, que prova a resposta igual à do inexistente |
| test-engineer (2ª) | observação para a validação e a retro: duas rejeições do substituto em paralelo ficam sem teste, só a sequência provada | já em "Recomendações sem aplicar" do documento (recusada na 1ª rodada, com o motivo); o Validador a vê ali |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-12-06 10:24:21 | 2026-12-06 10:25:07 | `tenancy-guardian` | 1 | APROVADO | aa2dbb2fc6a772b97 |
| 2026-12-06 10:24:23 | 2026-12-06 10:25:31 | `conformidade-reviewer` | 1 | APROVADO | a67609d1dfc51bbf4 |
| 2026-12-06 10:24:30 | 2026-12-06 10:25:51 | `revisor-geral` | 1 | APROVADO | aa394fe2ed3a77ae9 |
| 2026-12-06 10:24:32 | 2026-12-06 10:26:11 | `privacy-guardian` | 1 | APROVADO | ae13b8808904b0721 |
| 2026-12-06 10:24:26 | 2026-12-06 10:26:19 | `infra-guardian` | 1 | APROVADO | a3a81b6afc6030367 |
| 2026-12-06 10:24:28 | 2026-12-06 10:29:00 | `test-engineer` | 1 | APROVADO | ad36a3afdb5512d4c |
| 2026-12-06 10:48:47 | 2026-12-06 10:49:37 | `revisor-geral` | 2 | APROVADO | a4bb195ec4e1b82bb |
| 2026-12-06 10:48:40 | 2026-12-06 10:50:15 | `test-engineer` | 2 | APROVADO | a9c6cb68bd2951aa2 |
