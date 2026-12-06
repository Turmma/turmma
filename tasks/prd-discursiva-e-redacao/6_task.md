# Tarefa 6.0 — Encerrar com discursivas: total zero, em branco e as pendentes por questão

**Funcionalidade:** discursiva-e-redacao · **Depende de:** 5.0
**Subagentes obrigatórios:** `tenancy-guardian`, `conformidade-reviewer`, `infra-guardian`, `privacy-guardian`
**Porte:** pequeno

## Objetivo

Encerrar uma atividade com discursiva produz o lote como hoje (a redação, com `total = 0`), o destaque `em_branco` olha a prova
inteira, e `GET :id/correcao` diz quantas discursivas esperam o professor em cada questão; o runbook diz como voltar o código.

## Contexto necessário

- `techspec.md` §4 (a última frase: `discursivasPendentes`), §5.4, §7c ("Migration e volta")
- `prd.md` RF11, RF14, §6 (o diagnóstico por habilidade segue só das objetivas)
- `cenarios.md` §1 (RF2 "redação à mão… `total = 0`", RF11 as duas linhas, RF14, RF15 "correção suspensa", o lado do
  encerramento), §3 ("Texto × encerramento", o lado das pendências)
- `.claude/rules/70` (2a: nada de IA sobre o texto; a contagem é do sistema), `80` (itens 8 e 9)
- Código: `packages/core/src/atividade/correcao-de-objetiva.ts:122-132` (`em_branco` hoje: "nenhuma questão respondida");
  `packages/core/src/atividade/encerramento.ts`; `apps/api/src/atividade/correcao/correcao.service.ts` (o `GET :id/correcao`);
  `docs/runbook.md`, "Voltar o código depois da correcao-e-atencao 5.0" (o modelo da seção e do caso)

## Subtarefas

- [x] 6.1 — O encerramento corrige as objetivas como hoje; sem objetiva, a `correcao` nasce com `total = 0` e `por_habilidade`
  vazio
- [x] 6.2 — `em_branco` (D33) só quando a prova inteira está em branco: objetivas sem resposta **e** toda discursiva sem linha ou
  só com espaços
- [x] 6.3 — `discursivasPendentes` por número em `GET :id/correcao`, numa consulta agregada (`count … group by numero`) sobre o
  índice `(escola, aplicação, numero)`: resposta não vazia sem correção pendente nem aprovada. A em branco e quem não abriu a
  prova não contam
- [x] 6.4 — `docs/runbook.md`, "Voltar o código depois da F6c (rollback)": o bloco que apaga antes as atividades com
  discursiva e os lotes de `total = 0`, a conferência por contagem, e o caso que roda o bloco
- [x] 6.5 — Testes

## Arquivos previstos

| Arquivo | Novo ou alterado |
|---|---|
| `packages/core/src/atividade/correcao-de-objetiva.ts` | alterado |
| `packages/core/src/atividade/correcao-de-objetiva.test.ts` | alterado |
| `packages/core/src/atividade/encerramento.ts` | alterado |
| `packages/core/src/atividade/encerramento.repository.ts` | alterado |
| `packages/core/src/index.ts` | alterado |
| `apps/api/src/atividade/correcao/correcao.service.ts` | alterado |
| `apps/api/src/atividade/correcao/correcao.repository.ts` | alterado |
| `apps/api/src/atividade/discursiva/encerrar-com-discursiva.int.test.ts` | novo |
| `docs/runbook.md` | alterado |

## Testes que provam a regra

| Cenário | Tipo | O que prova | O que distingue | Caso |
|---|---|---|---|---|
| redação à mão aplicada e encerrada | integração | `correcao` com `total = 0`, `por_habilidade` vazio | sem `em_branco` com a redação escrita | `encerrada, a correção de quem escreveu tem `total = 0` e a habilidade vazia, e a prova não é destacada como em branco` |
| a mesma redação deixada em branco | integração | `em_branco` | só espaços conta como branco | `a mesma redação deixada em branco, sem linha ou só com espaço, tabulação e quebra de linha, é destacada como em branco; a escrita, do lado, não` |
| mista com as objetivas em branco e uma discursiva escrita | integração | sem `em_branco` | com as discursivas vazias, `em_branco` | `objetivas em branco com uma discursiva escrita não são prova em branco; com as discursivas vazias, são; objetiva respondida com a discursiva vazia não é` |
| 30 alunos, 5 em branco na discursiva 4 | integração | `discursivasPendentes = {4: 25, 5: …}` | a em branco não é pendente | `com 30 alunos e 5 em branco na discursiva 4, a 4 tem 25 pendentes e a 5, 20: a em branco e quem não tem linha não contam, e todas as discursivas aparecem` |
| aluno que abriu a prova e não tocou na 5 | integração | fora das pendentes | o que não abriu fica fora | `o aluno que abriu a prova e não tocou na 5 fica fora da contagem, e a atividade só objetiva não traz o campo` |
| uma correção pendente e uma aprovada (inseridas no banco) | integração | a contagem baixa com cada uma | | `uma correção pendente e uma aprovada baixam a contagem da questão e só dela; a correção da resposta em branco não mexe nela` |
| transferido depois de escrever | integração | o texto confirmado entra nas pendências da turma de origem | ler a turma atual do aluno deixa vermelho | `o aluno transferido depois de escrever segue nas pendências da turma de origem` |
| texto × encerramento, o texto primeiro | integração | o encerramento o conta nas pendências | | `o texto que chegou antes do encerramento entra nas pendências, e o que chega depois é recusado e não entra` |
| `correcao_de_objetiva` suspensa | integração | encerra sem lote, as pendentes aparecem | | `com a função de correção suspensa, a atividade encerra sem lote e as pendentes continuam contadas; retomada a função, o lote nasce com a mesma contagem` |
| a consulta das pendentes | integração | `EXPLAIN` do `.toSQL()` usa o índice pela escola, com a escola fora da estatística | | `lê as duas tabelas pelo índice que começa na escola, com a escola nova fora da estatística` |
| o log depois de escrever, encerrar e ler a correção | integração | nenhuma linha de log com texto de aluno nem nome | log capturado e não vazio (a asserção de ausência não passa por log vazio) | `depois de escrever, encerrar e ler a correção, nenhuma linha de log tem o texto de um aluno nem o nome de aluno ou da professora` |
| o bloco do runbook | integração | depois dele, nenhum artefato com `discursivas` nem `correcao` de `total = 0` | a atividade só objetiva fica | `o bloco apaga as atividades com discursiva (a mista aprovada, a redação, a versão adaptada e o artefato que aponta para ela) e os lotes de `total = 0`, e a atividade só objetiva, com o lote aprovado dela, fica` |
| isolamento das pendentes pela rota: escola B e professora sem vínculo na turma (o ano anterior, no repository, na linha de baixo) | integração | 404 igual ao do id inexistente em `GET :id/correcao` | | `a professora de outra escola e a de outra turma recebem o 404 do inexistente em `GET :id/correcao`, e o mesmo corpo` |
| a consulta das pendentes no contexto da escola A com os ids da B; o ano anterior | integração | nada | tirar o `eq(escolaId)` ou o `eq(anoLetivoId)` deixa vermelho | `a consulta no contexto da escola A com a aplicação da B, ou com a do ano anterior, não acha nada; a da própria escola e do próprio ano acha` |

## Como testar

- Em branco: `packages/core/src/atividade/correcao-de-objetiva.test.ts › a prova sem resposta nenhuma é destacada como em
  branco…` (109).
- Suspensa: `apps/api/src/atividade/atividade.int.test.ts › com a função de correção suspensa, a atividade encerra e nada é
  corrigido…` (531).
- Runbook e caso: `apps/api/src/atividade/correcao/substituicao.int.test.ts`, `describe('voltar o código depois da 5.0')` (498),
  que lê o bloco SQL do runbook pelo comentário com o nome.
- `EXPLAIN`: `apps/api/test/semana-itens.int.test.ts` (`consultasDosItens`), sem `analyze` depois de semear (pergunta 5).
- Montagem: `apps/api/test/atividade.fixture.ts` (`encerrarAtividade`, `alunosComSessao`); o texto, pela rota da 5.0.
- Comando: `npx vitest run --project integracao apps/api/src/atividade/discursiva/encerrar-com-discursiva.int.test.ts`.
- Sem tela.

## Autoconferência

As 13 perguntas do modelo (`.claude/skills/criar-tasks/task-template.md`), respondidas no plano antes de codar.

1. **Mutação de cada cláusula:** um bloco por cláusula e por termo do diff (seção "Mutações"): a prova inteira em branco (`emBranco` das objetivas `&&` as discursivas, e o padrão `= true`), a leitura de quem escreveu (escola, ano, aplicação,
   `discursivaEscrita` e a expressão `~ '\S'`), a consulta das pendentes (os quatro termos de fora, o `notExists` e os quatro de dentro) e o service (o ternário, a numeração depois das objetivas e a inclusão no retorno). O `--faltando` está no começo da seção.
2. **O texto na tela:** nenhum; a tarefa não tem tela.
3. **O que distingue está no teste:** a Dani escreve noutra aplicação e fica em branco nesta (o filtro da aplicação); a correção do mesmo aluno e da mesma questão em **outra** aplicação não baixa a contagem; a correção da 4 de um aluno não baixa a 5 dele
   nem a 4 de outro; o espaço, a tabulação e a quebra de linha sozinhos não contam; a escola da A com o ano da B e o ano anterior da própria escola são dois casos, cada um com a cláusula que o separa.
4. **Checagem anterior que responde antes:** `GET :id/correcao` do ano anterior ou da escola B cai no `NAO_ENCONTRADO` do lote antes das pendentes, e por isso o escopo da consulta é provado **no repository**, com o contexto trocado, e não só pela rota.
   Com a função suspensa não há lote e a rota responde 404 (ver "Divergências"): a contagem se prova pelo repository.
5. **Asserção olha o resultado:** todas comparam a contagem ou os destaques que a rota e o banco devolvem. O `EXPLAIN` roda o `.toSQL()` da consulta do repository (`consultaDasPendentes`), com volume de 40 escolas
   em duas tabelas, `analyze`, e a escola da A inserida **depois** dele (fora da estatística); com `enable_seqscan` e `enable_bitmapscan` desligados, exige índice com a escola nos dois nós, e o caso confere que o volume existe (20.000 + 20.000 linhas).
6. **Guarda nova:** nenhuma. A `tools/guardas/discursiva-fora-da-ia.ts` é da 1.0/4.0; as duas leituras novas estão em `packages/core/src/atividade/` e em `apps/api/src/atividade/correcao/`, que ela já permite.
7. **Comentário que afirma o que o código não faz:** o runbook diz o que o bloco apaga e o que deixa, e o teste o roda contra um banco com cinco artefatos (a mista aprovada, a redação, a versão adaptada, o artefato que aponta para ela pela origem e a só objetiva) e confere cada contagem;
   a frase sobre o código anterior (`questoes` com `min(1)`) vem do histórico do `conteudo.ts`.
8. **Divergência:** uma, a da função suspensa; vai à `techspec.md` §4 antes dos revisores.
9. **Peça que já existe:** `discursivaEscrita` é uma só, no `core`, usada pelo encerramento e pela consulta das pendentes; `corrigirLote` e `novasCorrecoes` já eram o miolo do encerrar, da rotina e da correção do gabarito, e o `destaquesDaTentativa` já era
   o do `em_branco`.
10. **Duas ao mesmo tempo:** o texto que chega depois do encerramento é recusado (`ATIVIDADE_ENCERRADA`) e não entra, e o que chegou antes entra: é a corrida "Texto × encerramento" do `cenarios.md` §3, que a trava da 5.0 já resolve e o caso daqui confere
    do lado do encerramento. Não há escrita nova sem trava nesta tarefa: o encerramento só lê o texto sob a trava da aplicação.
11. **Linha da tabela → caso:** a coluna "Caso" abaixo.
12. **Expressão nova de SQL que o runbook roda:** o bloco é um `do` (um comando, tudo ou nada); o teste o roda e confere a contagem antes e depois.
13. **Documento que descreve a regra antiga:** `grep -rn -e "nenhuma questão respondida" -e "prova em branco" docs apps/web/src packages/shared/src` acha `docs/mvp-rapido.md:149` ("`em_branco`, nenhuma questão respondida"), que segue certo para a atividade sem discursiva e fica
    curto para a com discursiva (a prova inteira); a AIA e `docs/agentes.md` dizem só "prova em branco", que continua valendo. Nenhum contradiz o código; a linha do `mvp-rapido.md` vai em "Para o Joaquim" do relatório, sem edição aqui (é documento de decisão dele).

## Fora do escopo desta tarefa

Ler e corrigir as respostas (7.0); aprovar com as pendentes (8.0); a fala da entrega e a fila do início na tela (14.0).

## Divergências resolvidas nesta tarefa

| Divergência | Motivo | Onde está na spec (`techspec.md` §, id do `cenarios.md`, documento da seção 11) |
|---|---|---|
| Com `correcao_de_objetiva` suspensa não há lote, e `GET :id/correcao`, que lê o lote, responde 404: as pendentes "aparecem" pelo `CorrecaoRepository.discursivasPendentes`, que a 7.0 e a 14.0 levam às telas, e não pela rota. `discursivasPendentes` traz uma entrada por discursiva (0 onde nada espera) | a rota é do lote (`loteDaAplicacao`) e mudar o contrato dela para responder sem lote é decisão de desenho que a tarefa não tem; o 404 é o de hoje, e a contagem existe e é provada | `techspec.md` §4 (o parágrafo depois da tabela), `cenarios.md` §1 (RF15, a linha da função suspensa) |

## Mutações

--faltando: 3 linhas (24 blocos, 1 motivo)

Sem bloco próprio, com o motivo (as 3 que o `--faltando` lista):

- `.where(` (`consultaDasPendentes`, a subconsulta `jaCorrigida` e a da leitura de quem escreveu, em `alunosComDiscursivaEscrita`): cada argumento do `and` tem o bloco dele, e o `notExists(jaCorrigida)` também.

Os 24 blocos foram aplicados à mão, um a um, com o caso citado isolado: todos ficam vermelhos (os dois de `encerramento.ts`, o `!escreveramDiscursiva.has(alunoId)` trocado por `escreveramDiscursiva.has(alunoId)` e por `true`, também) (o do filtro da aplicação na consulta das pendentes ficou verde até o caso plantar o texto da Ana numa segunda aplicação). O `.where(` do `EncerramentoDaProvaRepository.encerrar` e o resto do que o diff não toca ficam como estavam.

```mutacao
arquivo: packages/core/src/atividade/correcao-de-objetiva.ts
teste: packages/core/src/atividade/correcao-de-objetiva.test.ts › a objetiva respondida com a discursiva em branco não é prova em branco
-  const emBranco = correcao.emBranco === correcao.total && discursivasEmBranco
+  const emBranco = true && discursivasEmBranco
```

```mutacao
arquivo: packages/core/src/atividade/correcao-de-objetiva.ts
teste: packages/core/src/atividade/correcao-de-objetiva.test.ts › as objetivas em branco com uma discursiva escrita não são prova em branco
-  const emBranco = correcao.emBranco === correcao.total && discursivasEmBranco
+  const emBranco = correcao.emBranco === correcao.total && true
```

```mutacao
arquivo: packages/core/src/atividade/correcao-de-objetiva.ts
teste: packages/core/src/atividade/correcao-de-objetiva.test.ts › sem dizer nada das discursivas, a prova só objetiva em branco segue em branco
-export function destaquesDaTentativa({ questoes, respostas, correcao, historico, discursivasEmBranco = true }: TentativaParaDestacar): MotivoDeDestaque[] {
+export function destaquesDaTentativa({ questoes, respostas, correcao, historico, discursivasEmBranco = false }: TentativaParaDestacar): MotivoDeDestaque[] {
```

```mutacao
arquivo: packages/core/src/atividade/encerramento.repository.ts
teste: apps/api/src/atividade/discursiva/encerrar-com-discursiva.int.test.ts › objetivas em branco com uma discursiva escrita não são prova em branco; com as discursivas vazias, são; objetiva respondida com a discursiva vazia não é
-export const discursivaEscrita = sql`${respostaDiscursiva.texto} ~ '\\S'`
+export const discursivaEscrita = sql`${respostaDiscursiva.texto} ~ '.'`
```

```mutacao
arquivo: packages/core/src/atividade/encerramento.repository.ts
teste: apps/api/src/atividade/discursiva/encerrar-com-discursiva.int.test.ts › a consulta no contexto da escola A com a aplicação da B, ou com a do ano anterior, não acha nada; a da própria escola e do próprio ano acha
-          eq(respostaDiscursiva.escolaId, requireEscolaId()),
```

```mutacao
arquivo: packages/core/src/atividade/encerramento.repository.ts
teste: apps/api/src/atividade/discursiva/encerrar-com-discursiva.int.test.ts › a consulta no contexto da escola A com a aplicação da B, ou com a do ano anterior, não acha nada; a da própria escola e do próprio ano acha
-          eq(respostaDiscursiva.anoLetivoId, requireAnoEmCurso()),
```

```mutacao
arquivo: packages/core/src/atividade/encerramento.repository.ts
teste: apps/api/src/atividade/discursiva/encerrar-com-discursiva.int.test.ts › objetivas em branco com uma discursiva escrita não são prova em branco; com as discursivas vazias, são; objetiva respondida com a discursiva vazia não é
-          eq(respostaDiscursiva.atividadeAplicadaId, atividadeAplicadaId),
```

```mutacao
arquivo: packages/core/src/atividade/encerramento.repository.ts
teste: apps/api/src/atividade/discursiva/encerrar-com-discursiva.int.test.ts › objetivas em branco com uma discursiva escrita não são prova em branco; com as discursivas vazias, são; objetiva respondida com a discursiva vazia não é
-          discursivaEscrita,
```

```mutacao
arquivo: apps/api/src/atividade/correcao/correcao.repository.ts
teste: apps/api/src/atividade/discursiva/encerrar-com-discursiva.int.test.ts › a consulta no contexto da escola A com a aplicação da B, ou com a do ano anterior, não acha nada; a da própria escola e do próprio ano acha
-          eq(respostaDiscursiva.escolaId, requireEscolaId()),
```

```mutacao
arquivo: apps/api/src/atividade/correcao/correcao.repository.ts
teste: apps/api/src/atividade/discursiva/encerrar-com-discursiva.int.test.ts › a consulta no contexto da escola A com a aplicação da B, ou com a do ano anterior, não acha nada; a da própria escola e do próprio ano acha
-          eq(respostaDiscursiva.anoLetivoId, requireAnoEmCurso()),
```

```mutacao
arquivo: apps/api/src/atividade/correcao/correcao.repository.ts
teste: apps/api/src/atividade/discursiva/encerrar-com-discursiva.int.test.ts › com 30 alunos e 5 em branco na discursiva 4, a 4 tem 25 pendentes e a 5, 20: a em branco e quem não tem linha não contam, e todas as discursivas aparecem
-          eq(respostaDiscursiva.atividadeAplicadaId, atividadeAplicadaId),
```

```mutacao
arquivo: apps/api/src/atividade/correcao/correcao.repository.ts
teste: apps/api/src/atividade/discursiva/encerrar-com-discursiva.int.test.ts › com 30 alunos e 5 em branco na discursiva 4, a 4 tem 25 pendentes e a 5, 20: a em branco e quem não tem linha não contam, e todas as discursivas aparecem
-          discursivaEscrita,
           notExists(jaCorrigida),
```

```mutacao
arquivo: apps/api/src/atividade/correcao/correcao.repository.ts
teste: apps/api/src/atividade/discursiva/encerrar-com-discursiva.int.test.ts › uma correção pendente e uma aprovada baixam a contagem da questão e só dela; a correção da resposta em branco não mexe nela
-          notExists(jaCorrigida),
```

```mutacao
arquivo: apps/api/src/atividade/correcao/correcao.repository.ts
teste: apps/api/src/atividade/discursiva/encerrar-com-discursiva.int.test.ts › lê as duas tabelas pelo índice que começa na escola, com a escola nova fora da estatística
-          eq(correcaoDiscursiva.escolaId, requireEscolaId()),
```

```mutacao
arquivo: apps/api/src/atividade/correcao/correcao.repository.ts
teste: apps/api/src/atividade/discursiva/encerrar-com-discursiva.int.test.ts › uma correção pendente e uma aprovada baixam a contagem da questão e só dela; a correção da resposta em branco não mexe nela
-          eq(correcaoDiscursiva.atividadeAplicadaId, atividadeAplicadaId),
```

```mutacao
arquivo: apps/api/src/atividade/correcao/correcao.repository.ts
teste: apps/api/src/atividade/discursiva/encerrar-com-discursiva.int.test.ts › uma correção pendente e uma aprovada baixam a contagem da questão e só dela; a correção da resposta em branco não mexe nela
-          eq(correcaoDiscursiva.alunoId, respostaDiscursiva.alunoId),
```

```mutacao
arquivo: apps/api/src/atividade/correcao/correcao.repository.ts
teste: apps/api/src/atividade/discursiva/encerrar-com-discursiva.int.test.ts › uma correção pendente e uma aprovada baixam a contagem da questão e só dela; a correção da resposta em branco não mexe nela
-          eq(correcaoDiscursiva.numero, respostaDiscursiva.numero),
```

```mutacao
arquivo: apps/api/src/atividade/correcao/correcao.repository.ts
teste: apps/api/src/atividade/discursiva/encerrar-com-discursiva.int.test.ts › o aluno transferido depois de escrever segue nas pendências da turma de origem
-    return Object.fromEntries(numeros.map((numero) => [String(numero), contagens.get(numero) ?? 0]))
+    return Object.fromEntries(numeros.map((numero) => [String(numero), contagens.get(numero) ?? 1]))
```

```mutacao
arquivo: apps/api/src/atividade/correcao/correcao.service.ts
teste: apps/api/src/atividade/discursiva/encerrar-com-discursiva.int.test.ts › o aluno que abriu a prova e não tocou na 5 fica fora da contagem, e a atividade só objetiva não traz o campo
-      discursivas === undefined ? undefined : await correcoes.discursivasPendentes(lote.atividadeAplicadaId, discursivas.map((_, indice) => questoes.length + indice + 1))
+      discursivas === undefined ? {} : await correcoes.discursivasPendentes(lote.atividadeAplicadaId, discursivas.map((_, indice) => questoes.length + indice + 1))
```

```mutacao
arquivo: apps/api/src/atividade/correcao/correcao.service.ts
teste: apps/api/src/atividade/discursiva/encerrar-com-discursiva.int.test.ts › com 30 alunos e 5 em branco na discursiva 4, a 4 tem 25 pendentes e a 5, 20: a em branco e quem não tem linha não contam, e todas as discursivas aparecem
-      discursivas === undefined ? undefined : await correcoes.discursivasPendentes(lote.atividadeAplicadaId, discursivas.map((_, indice) => questoes.length + indice + 1))
+      discursivas === undefined ? undefined : await correcoes.discursivasPendentes(lote.atividadeAplicadaId, discursivas.map((_, indice) => indice + 1))
```

```mutacao
arquivo: apps/api/src/atividade/correcao/correcao.service.ts
teste: apps/api/src/atividade/discursiva/encerrar-com-discursiva.int.test.ts › com 30 alunos e 5 em branco na discursiva 4, a 4 tem 25 pendentes e a 5, 20: a em branco e quem não tem linha não contam, e todas as discursivas aparecem
-      discursivas === undefined ? undefined : await correcoes.discursivasPendentes(lote.atividadeAplicadaId, discursivas.map((_, indice) => questoes.length + indice + 1))
+      discursivas === undefined ? undefined : await correcoes.discursivasPendentes(lote.atividadeAplicadaId, discursivas.map((_, indice) => questoes.length + indice))
```

```mutacao
arquivo: apps/api/src/atividade/correcao/correcao.service.ts
teste: apps/api/src/atividade/discursiva/encerrar-com-discursiva.int.test.ts › com 30 alunos e 5 em branco na discursiva 4, a 4 tem 25 pendentes e a 5, 20: a em branco e quem não tem linha não contam, e todas as discursivas aparecem
-      ...(discursivasPendentes === undefined ? {} : { discursivasPendentes }),
+      ...(discursivasPendentes === undefined ? {} : {}),
```

```mutacao
arquivo: packages/core/src/atividade/encerramento.ts
teste: apps/api/src/atividade/discursiva/encerrar-com-discursiva.int.test.ts › objetivas em branco com uma discursiva escrita não são prova em branco; com as discursivas vazias, são; objetiva respondida com a discursiva vazia não é
-    return { alunoId, ...correcao, destaques: destaquesDaTentativa({ questoes: questoesNoEfetivo, respostas: marcadas, correcao, historico: historico.get(alunoId), discursivasEmBranco: !escreveramDiscursiva.has(alunoId) }) }
+    return { alunoId, ...correcao, destaques: destaquesDaTentativa({ questoes: questoesNoEfetivo, respostas: marcadas, correcao, historico: historico.get(alunoId), discursivasEmBranco: escreveramDiscursiva.has(alunoId) }) }
```

```mutacao
arquivo: packages/core/src/atividade/encerramento.ts
teste: apps/api/src/atividade/discursiva/encerrar-com-discursiva.int.test.ts › encerrada, a correção de quem escreveu tem `total = 0` e a habilidade vazia, e a prova não é destacada como em branco
-    return { alunoId, ...correcao, destaques: destaquesDaTentativa({ questoes: questoesNoEfetivo, respostas: marcadas, correcao, historico: historico.get(alunoId), discursivasEmBranco: !escreveramDiscursiva.has(alunoId) }) }
+    return { alunoId, ...correcao, destaques: destaquesDaTentativa({ questoes: questoesNoEfetivo, respostas: marcadas, correcao, historico: historico.get(alunoId), discursivasEmBranco: true }) }
```

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| tenancy-guardian (1ª) | `eq(correcaoDiscursiva.anoLetivoId, …)` na subconsulta `jaCorrigida` (`correcao.repository.ts:322-325`) | Recusada: a aplicação fixa o ano e a subconsulta está presa à linha de fora, que já tem o ano do contexto; a cláusula não vazaria nada e nenhum caso a distingue, então o bloco de mutação dela ficaria verde (autoconferência, pergunta 1) |
| privacy-guardian (1ª) | `discursivasPendentes` não confere quem pede; quem chamar sem o lote precisa provar a turma do professor | Tarefas 7.0 e 14.0, que chamam o método sem passar pelo lote (`techspec.md` §4, a divergência desta tarefa); entra na auditoria delas |
| privacy-guardian (1ª), conformidade-reviewer (1ª), infra-guardian (1ª) | O bloco `volta-da-f6c` não recusa escola real por código; apaga aprovação humana e lê a tabela inteira | `TODO.md`: antes da primeira escola real, a tolerância do código anterior ou o pouso da F6c substitui o bloco, como o runbook já diz; o bloco só vale para dado sintético por decisão do Joaquim de 05/12 |
| infra-guardian (1ª) | `EXPLAIN` com `enable_seqscan` e `enable_bitmapscan` desligados prova o índice possível, não o escolhido | Recusada: é o padrão de `semana-itens.int.test.ts` (autoconferência, pergunta 5), o resultado tem teto por aplicação (35 alunos × 20 questões) e não há paginação a proteger |
| conformidade-reviewer (1ª) | O lote de `total = 0` é uma `entrega` de `correcao_de_objetiva`; a governança o conta como gerado por IA; a ramificação não vai à `release` sem as duas tarefas | Tarefa 10.0, subtarefa 10.3; `techspec.md` §7b(d)(e) |
| conformidade-reviewer (1ª) | `discursivasEmBranco` vale `true` quando omitido em `destaquesDaTentativa` | Recusada: o único chamador (`novasCorrecoes`) sempre informa, e o terceiro bloco de "Mutações" prova o padrão; tornar o parâmetro obrigatório muda o contrato da função e os blocos 1 a 3 |
| conformidade-reviewer (1ª), revisor-geral (1ª) | `docs/mvp-rapido.md:149` diz "nenhuma questão respondida" | Já vai em "Para o Joaquim" do relatório do Implementador; é documento de decisão dele, sem edição aqui |
| revisor-geral (1ª) | `read` lê e valida o conteúdo do lote duas vezes (`correcao.service.ts:211`, e `questoesDoLote` na linha 102) | Tarefa 7.0, que mexe no mesmo service para ler as respostas; refatorar aqui anula todos os carimbos por ganho nenhum de comportamento |
| revisor-geral (1ª) | A conta `questoes.length + indice + 1` aparece em três lugares (`correcao.service.ts:213`, `pdf-do-artefato.ts:265`, `minha-atividade.service.ts:87`) | `TODO.md`: função única em `packages/shared`; dois dos três arquivos estão fora desta tarefa |
| revisor-geral (1ª) | `discursivaEscrita` ficaria melhor junto de `db/schema/discursiva.ts` do que em `encerramento.repository.ts:16` | `TODO.md`: mover o símbolo muda o `index.ts` do `core` e os dois importadores, sem mudar comportamento |
| revisor-geral (1ª) | O histórico aprovado inclui lotes de `total = 0` e eles ocupam as 10 vagas de `MAXIMO_DE_LOTES_NO_HISTORICO` (`correcao-de-objetiva.repository.ts:156`) | Tarefa 8.0, subtarefas 8.3 e 8.4 (RF17: o lote de `total = 0` sem resumo de acerto); a contagem das 10 vagas entra junto da tela |
| test-engineer (1ª) | Nenhum caso confere que, numa mista, o `em_branco` sobrevive à recorreção do gabarito (`gabarito.service.ts:95`) | Tarefa 8.0, subtarefa 8.2 ("o gabarito corrigido na mista") |
| test-engineer (1ª) | Conferir também, no teste paralelo da 5.0 (`resposta-discursiva.int.test.ts:303`), que o aluno cujo texto entrou durante a espera não é destacado e conta nas pendentes | Recusada: o arquivo é da 5.0 e está fora dos "Arquivos previstos"; o lado do encerramento já é conferido em sequência no caso `o texto que chegou antes do encerramento entra nas pendências…` |
| test-engineer (1ª) | O `eq(correcaoDiscursiva.escolaId, …)` da subconsulta só é provado pelo `EXPLAIN` | Recusada: o revisor mesmo diz que basta, porque o id da aplicação já é único entre escolas; fica registrado |
| tenancy-guardian (2ª), conformidade-reviewer (2ª), infra-guardian (2ª), privacy-guardian (2ª) | A busca pela origem no bloco `volta-da-f6c` desce um nível só: um neto (artefato cuja origem é o filho) faria o `delete` falhar | Recusada: `packages/core/src/db/schema/artefato.ts` (comentário da versão adaptada) diz que não se adapta uma versão adaptada, então não há cadeia de mais de um nível; o revisor-geral (2ª) chegou à mesma conclusão. Se falhasse, o bloco é um `do` só e desfaz tudo |
| privacy-guardian (2ª) | Trava no SQL do bloco que recuse escola não sintética | Já em "Sem aplicar" da 1ª rodada (`TODO.md`, antes da primeira escola real) |
| infra-guardian (2ª), conformidade-reviewer (2ª), privacy-guardian (2ª), revisor-geral (2ª), test-engineer (2ª) | `6_task.md`: a coluna "Caso" da tabela (linha do bloco do runbook) ainda traz o nome antigo do teste, que agora inclui "e o artefato que aponta para ela" | Texto do documento da tarefa, sem código nem teste: o Implementador alinha o nome ao copiar esta tabela, se o `revisores` seguir em "nada pendente" depois da edição; senão, fica como está e a validação procura o caso pelo arquivo |
| revisor-geral (2ª), test-engineer (2ª) | `6_task.md`: a autoconferência (pergunta 7) ainda fala em "quatro atividades"; o caso de log novo não tem linha na tabela "Testes que provam a regra"; "Os 22 primeiros blocos…" não diz se os 2 blocos novos de `encerramento.ts` ficaram vermelhos | Mesmo destino da linha acima: texto do documento da tarefa, alinhado pelo Implementador ao copiar a tabela, sem nova rodada |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-12-06 03:05:23 | 2026-12-06 03:05:55 | `tenancy-guardian` | 1 | APROVADO | a2d49f689576d9c60 |
| 2026-12-06 03:05:29 | 2026-12-06 03:06:22 | `privacy-guardian` | 1 | APROVADO | ac85da38342eb05d7 |
| 2026-12-06 03:05:27 | 2026-12-06 03:06:34 | `infra-guardian` | 1 | APROVADO | a4d4bba932561cfcf |
| 2026-12-06 03:05:25 | 2026-12-06 03:06:36 | `conformidade-reviewer` | 1 | APROVADO | a0ecfb9d0e10b7473 |
| 2026-12-06 03:05:33 | 2026-12-06 03:07:09 | `revisor-geral` | 1 | APROVADO | a7242a5edc36a81f7 |
| 2026-12-06 03:05:31 | 2026-12-06 03:08:09 | `test-engineer` | 1 | REPROVADO | a139f2a736a3c7156 |
| 2026-12-06 03:24:02 | 2026-12-06 03:24:18 | `tenancy-guardian` | 2 | APROVADO | af7f1ecbedcd802fc |
| 2026-12-06 03:24:05 | 2026-12-06 03:24:26 | `conformidade-reviewer` | 2 | APROVADO | a68e33e51dcbacf47 |
| 2026-12-06 03:24:08 | 2026-12-06 03:24:26 | `infra-guardian` | 2 | APROVADO | a17f7dd692eb92937 |
| 2026-12-06 03:24:12 | 2026-12-06 03:24:32 | `privacy-guardian` | 2 | APROVADO | a116e844c6c4912d4 |
| 2026-12-06 03:24:20 | 2026-12-06 03:25:00 | `revisor-geral` | 2 | APROVADO | a18a296d34f97641a |
| 2026-12-06 03:24:17 | 2026-12-06 03:25:17 | `test-engineer` | 2 | APROVADO | af128a9bc33026298 |
