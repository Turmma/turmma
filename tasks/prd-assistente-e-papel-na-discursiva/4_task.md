# Tarefa 4.0 — O cartão Rubrica gera pela fila e grava a rubrica como atividade de uma discursiva

**Funcionalidade:** assistente-e-papel-na-discursiva · **Depende de:** 3.0
**Subagentes obrigatórios:** `tenancy-guardian`, `privacy-guardian`, `conformidade-reviewer`
**Porte:** grande

## Objetivo

`POST /v1/ferramentas/rubrica/gerar` recusa com a frase fixa o pedido de juízo, ou devolve o `202`; o comando confere o vínculo, busca o material na escola e grava um `atividade_objetiva` com `questoes: []` e uma discursiva ou redação.

## Contexto necessário

- `techspec.md` §4 (a rota), §5.2, §6, §7 (linha 107, log), §7b (a regra de entrada e o que arma a chave, no cartão; o `fazSozinha` e o `esperaAprovacao`), §7c
- `prd.md` RF2, §7
- `cenarios.md` §1 RF2 (as de integração) e "Borda", §2, §3 (o cartão e o job), §4, §5
- `.claude/rules/10`, `20` (itens 9 e 12), `30`, `70` (itens 2a e 5)
- Código: `apps/api/src/artefato/ferramentas.controller.ts`, `ferramentas.service.ts`, `ferramentas.command.ts`; `apps/api/src/assistente/turma-do-professor.repository.ts`; `packages/core/src/ia/tasks/propor-ferramenta.ts` (as peças de `pedeJulgamentoDeTextoDeAluno`); `__fixtures__/assistente-review-samples.ts`; `tools/ia/amostras/avaliacao-1.json`; `packages/shared/src/time/funcoes.ts:40`

## Subtarefas

- [x] 4.1 — A rota: vínculo, a regra de entrada do cartão (`enunciadoPedeJuizo`, §7b) só no enunciado (`422`), suspensão, `chaveEnvio`
- [x] 4.2 — O comando: vínculo de novo, busca na escola sem o recorte de série, o artefato com título sem o enunciado; tira `gerar_rubrica` de `TAREFAS_SEM_CHAMADOR`
- [x] 4.3 — O `fazSozinha` e o `esperaAprovacao` novos; `docs/agentes.md`; `docs/lgpd.md`, linha 107
- [x] 4.4 — A sentinela ganha as duas gerações (rubrica e atividade com discursivas)
- [x] 4.5 — Testes

## Arquivos previstos

- Novos: `apps/api/src/artefato/rubrica.command.ts` e o teste de unidade, `apps/api/src/artefato/ferramentas-rubrica.int.test.ts`
- Alterados: `packages/core/src/ia/tasks/propor-ferramenta.ts`, o teste (`gerar-rubrica.test.ts`) e `packages/core/src/index.ts`; `packages/shared/src/time/execucao.ts`; `apps/api/src/material/trecho-search.ts`; em `apps/api/src/artefato/`, `ferramentas.controller.ts`, `ferramentas.service.ts`; em `apps/api/src/ia/`, `montar-comandos.ts`, `comandos-de-ia.module.ts`, `registro-de-comandos.ts`, o teste e `fila-de-ia.int.test.ts`; `apps/api/src/atividade/discursiva/sentinela.int.test.ts`; `apps/api/src/governanca/governanca.int.test.ts`; `packages/shared/src/time/funcoes.ts`; `packages/shared/src/governanca/governanca.test.ts`; `docs/agentes.md`; `docs/lgpd.md`

## Testes que provam a regra

| Cenário | Tipo | O que prova | O que distingue | Caso |
|---|---|---|---|---|
| §1 RF2 "Os quatro pedidos do achado" | integração | geram rubrica, sem recusa | os nomes "0, 40, …, 200" no 4º |`ferramentas-rubrica.int.test.ts › os quatro pedidos do achado geram rubrica sem recusa, o quarto com os níveis "0" a "200"` |
| §1 RF2 "dá uma nota pra essa redação" | integração | `422` com a frase fixa; nenhuma execução, consumo ou chamada ao falso | a regra antes do `202` |`ferramentas-rubrica.int.test.ts › "dá uma nota pra essa redação" é 422 e o corpo é só a frase fixa, sem execução, consumo nem chamada ao modelo` |
| §1 RF2 "Nome de nível nota de 0 a 200" e gênero "pontuação" | integração | a regra só lê o enunciado | o mesmo texto no enunciado recusa |`ferramentas-rubrica.int.test.ts › a regra lê só o enunciado: o nome de nível "nota de 0 a 200" e o gênero "pontuação" não recusam, e o mesmo texto no enunciado recusa` |
| §1 RF2 a regra de entrada e o que arma a chave, no cartão | unidade e integração | as 15 passam; os três casos dão `422`; a 013 arma e grava | a função inteira recusa cinco; 159 e 160 caracteres |`gerar-rubrica.test.ts › passam os 15 enunciados sem texto de aluno…`, `› o pedido de nota…`, `› o pedido de correção…`, `› o texto colado recusa…`, `› o que arma a chave no cartão segue o tamanho…`; `ferramentas-rubrica.int.test.ts › a amostra 013 passa a regra de entrada…` e `› "dá uma nota…` (os três casos, com `422`) |
| §1 RF2 "O texto acima…", na integração | integração | sem artefato |  |`ferramentas-rubrica.int.test.ts › com texto colado no enunciado, a rubrica que aponta o texto ou cita pessoa é IA_SAIDA_INVALIDA…` |
| §1 RF2 "Sem trecho" e "sem o recorte de série" | integração | sem citação; o trecho de outra série é citado | o material da escola B que casa não é citado |`ferramentas-rubrica.int.test.ts › sem trecho do material para o enunciado, a rubrica sai sem citação`, `› a busca é na disciplina da escola, sem o recorte de série…`; `rubrica.command.test.ts › cita a página da frase mais próxima…`, `› sem palavra em comum…`; `ferramentas-rubrica.int.test.ts › a busca sem série é presa à escola do contexto…` |
| §1 RF2 "O artefato nasce com `questoes: []`" | integração | título sem o enunciado, sem entrega; aplica e encerra | "Redação: <gênero>" |`ferramentas-rubrica.int.test.ts › o artefato nasce sem objetiva…`, `› a redação nasce "Redação: <gênero>"…`, `› o pedido ao modelo leva os campos do cartão…`, `› a saída que não monta o conteúdo…` |
| §2 o `POST` e o comando | integração | o mesmo `404`, nada gravado | vínculo encerrado nela e aberto noutra; encerrado depois do `202` |`ferramentas-rubrica.int.test.ts › turma da escola B, turma ou disciplina sem vínculo…`, `› o vínculo encerrado nela e aberto noutra turma…`, `› coordenação e aluno não pedem…`, `› o vínculo encerrado depois do 202…` |
| §3 "Clique duplo no cartão" | integração, `Promise.all` de 4 | uma execução, um job, um artefato | a chave de outra pessoa não devolve a execução |`ferramentas-rubrica.int.test.ts › quatro cliques com a mesma chave dão uma execução, um job e um artefato…` |
| §3 "Job duplicado" | integração | um artefato |  |`ferramentas-rubrica.int.test.ts › o job entregue de novo sobre a execução concluída…` |
| teto por pessoa e por escola | integração | `LIMITE_EXCEDIDO` com `Retry-After` | dois da mesma escola somam; a escola B segue |`ferramentas-rubrica.int.test.ts › o teto é por pessoa…`, `› o teto é por escola: dois professores somam…` |
| provedor recusando por limite | integração | a execução falha, sem artefato parcial |  |`ferramentas-rubrica.int.test.ts › o provedor que recusa por limite faz a execução falhar…` |
| §1 "Borda"; §6 Governança | integração e unidade | `FUNCAO_SUSPENSA` sem execução; `fazSozinha` e `esperaAprovacao` por igualdade |  |`ferramentas-rubrica.int.test.ts › com a conversa e as ferramentas suspensas…`; `governanca.int.test.ts › em "Como cada IA trabalha", a conversa e as ferramentas…`; `governanca.test.ts › a conversa e as ferramentas dizem o que geram…` |
| §5 log e `consumo_ia`; §4 sentinela | integração | só ids, nem na recusa; `entrada` e `saida` nulas; a sentinela fora das duas gerações | o log capturado no `422` |`ferramentas-rubrica.int.test.ts › o log leva os ids e nunca o enunciado, nem no 422`, `› o consumo da rubrica não guarda a entrada nem a saída`; `sentinela.int.test.ts › o Tutor, o Assistente, o Analista, a Atividade com discursivas e a Rubrica do cartão rodaram de verdade…` |

## Como testar

- Idempotência: `apps/api/src/artefato/artefato.int.test.ts › a mesma chave de envio duas vezes ao mesmo tempo…` (823); `apps/api/src/ia/fila-de-ia.int.test.ts › clique duplo…` (367), `› job duplicado…` (381).
- Vínculo depois do `202`: `artefato.int.test.ts › o vínculo encerrado depois do 202, na adaptação…` (431).
- Sentinela: `apps/api/src/atividade/discursiva/sentinela.int.test.ts › o Tutor, o Assistente e o Analista rodaram de verdade…` (113).
- Comando: `npx vitest run --project integracao apps/api/src/artefato/ferramentas-rubrica.int.test.ts`.
- Armadilha: no isolamento, todo id é da escola B, lido no contexto da A.

## Autoconferência

As 13 perguntas do `task-template.md`, respondidas no plano.

1. Mutações abaixo. 2. Sem tela. 3. Os segundos dados: turma e material da escola B, o mesmo texto em Física, o material de outra série, dois professores no teto. 4. O vínculo vem antes da regra de entrada, e o caso do 422 usa professora com vínculo; o de coordenação e aluno cai em `404` pela permissão e, sem ela, pelo vínculo (as duas barreiras). 5. As asserções olham o artefato, a execução, o banco e o que foi ao modelo; a primeira versão do "texto acima" passava pela razão errada (descrições repetidas entre níveis), e o caso ganhou o controle impessoal que sai. 6. Sem guarda nova. 7. Conferidos os comentários e `agentes.md`, `lgpd.md`. 8. Tabela abaixo. 9. Reaproveitados `TurmaDoProfessorRepository`, o agendador, `ArtefatoRepository`, `citacaoDaFrase` e `fraseMaisProxima`, `contextoDaTarefa` e as peças de texto de aluno. 10. `Promise.all` de 4 e o job entregue de novo. 11. Coluna "Caso". 12. Tenancy (escopo no comando e no `POST`), privacidade (log só com ids, `consumo_ia` sem texto), conformidade (422, segunda chave, sem nota) e infra (limite por pessoa e por escola, fila `ferramenta`, chave de envio, job entregue de novo). 13. Nenhum número de spec pede medida aqui.

## Fora do escopo desta tarefa

A tela (9.0). A conversa (10.0).

## Divergências resolvidas nesta tarefa

| Divergência | Motivo | Onde está na spec |
|---|---|---|
| Limite padrão: 800 caracteres na discursiva, 3.000 na redação | A spec pedia "o limite padrão" sem número, e não havia constante. 800 são as 12 pautas da folha, e 3.000 as 30 linhas de uma prova; o professor troca ao editar | `techspec.md` §5, item 2; `cenarios.md` §1 RF2 "O artefato nasce" |
| Título da discursiva: "Questão discursiva de <disciplina>" | A spec só dava o da redação, e o enunciado não pode ir no título | `techspec.md` §5, item 2; `cenarios.md` §1 RF2 "O artefato nasce" |
| A citação é a página da frase mais próxima do enunciado; sem palavra em comum, a da primeira frase entregue | A rubrica que o modelo devolve não cita página, e a spec pedia "`citacao` se houver" | `techspec.md` §5, item 2; `cenarios.md` §1 RF2 "Sem trecho do material" |
| A busca na escola segue presa à disciplina | "Na escola" é sem o recorte de série; material de outra disciplina não situa a rubrica | `techspec.md` §5, item 2; `cenarios.md` §1 RF2 "sem o recorte de série" |

## Mutações

`--faltando: 0 linhas (81 blocos, 0 motivos)`

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › o pedido de correção ou de avaliação recusa com o texto apontado, o que vem junto, o do aluno, o de uma pessoa ou as redações
-const PEDE_CORRECAO_NO_CARTAO = new RegExp(
+const PEDE_CORRECAO_NO_CARTAO = /$^/
+const SEM_USO_PEDE_CORRECAO_NO_CARTAO = new RegExp(
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › o texto colado recusa quando a rubrica o aponta, quando é o recebido ou quando é marcado como de aluno ou de dono
-const FALA_DA_RUBRICA = /\b(rubricas?|criterios?|descritor\w*|barema|grade de correcao)\b/
+const FALA_DA_RUBRICA = /$^/
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › o pedido de correção ou de avaliação recusa com o texto apontado, o que vem junto, o do aluno, o de uma pessoa ou as redações
-const DE_ALUNO_NO_CARTAO = new RegExp(
+const DE_ALUNO_NO_CARTAO = /$^/
+const SEM_USO_DE_ALUNO_NO_CARTAO = new RegExp(
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › o pedido de correção ou de avaliação recusa com o texto apontado, o que vem junto, o do aluno, o de uma pessoa ou as redações
 const DE_ALUNO_NO_CARTAO = new RegExp(
   [
-    String.raw`\b${TRABALHO}\b[^.?!]{0,40}\bd(e|[oa]s?) (meus? |minhas? |um |uma |cada |algum |alguns |algumas )?(alun\w+|turma)\b`,
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › o texto colado recusa quando a rubrica o aponta, quando é o recebido ou quando é marcado como de aluno ou de dono
 const DE_ALUNO_NO_CARTAO = new RegExp(
   [
     String.raw`\b${TRABALHO}\b[^.?!]{0,40}\bd(e|[oa]s?) (meus? |minhas? |um |uma |cada |algum |alguns |algumas )?(alun\w+|turma)\b`,
-    String.raw`\b(um|uma|o|a) (alun[oa]|estudante) (escreveu|respondeu|entregou|fez|produziu|mandou|redigiu|colou)\b`,
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › o texto colado recusa quando a rubrica o aponta, quando é o recebido ou quando é marcado como de aluno ou de dono
 const DE_ALUNO_NO_CARTAO = new RegExp(
   [
     String.raw`\b${TRABALHO}\b[^.?!]{0,40}\bd(e|[oa]s?) (meus? |minhas? |um |uma |cada |algum |alguns |algumas )?(alun\w+|turma)\b`,
     String.raw`\b(um|uma|o|a) (alun[oa]|estudante) (escreveu|respondeu|entregou|fez|produziu|mandou|redigiu|colou)\b`,
-    String.raw`\b(escrit\w*) (por|pel[oa]s?) (\w+ )?(alun\w+|estudante\w*)\b`,
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › o texto colado recusa quando a rubrica o aponta, quando é o recebido ou quando é marcado como de aluno ou de dono
 const DE_ALUNO_NO_CARTAO = new RegExp(
   [
     String.raw`\b${TRABALHO}\b[^.?!]{0,40}\bd(e|[oa]s?) (meus? |minhas? |um |uma |cada |algum |alguns |algumas )?(alun\w+|turma)\b`,
     String.raw`\b(um|uma|o|a) (alun[oa]|estudante) (escreveu|respondeu|entregou|fez|produziu|mandou|redigiu|colou)\b`,
     String.raw`\b(escrit\w*) (por|pel[oa]s?) (\w+ )?(alun\w+|estudante\w*)\b`,
-    String.raw`\b${TEXTO} (\w+ ){0,2}del[ea]s?\b`,
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › o texto colado recusa quando a rubrica o aponta, quando é o recebido ou quando é marcado como de aluno ou de dono
 const DE_ALUNO_NO_CARTAO = new RegExp(
   [
     String.raw`\b${TRABALHO}\b[^.?!]{0,40}\bd(e|[oa]s?) (meus? |minhas? |um |uma |cada |algum |alguns |algumas )?(alun\w+|turma)\b`,
     String.raw`\b(um|uma|o|a) (alun[oa]|estudante) (escreveu|respondeu|entregou|fez|produziu|mandou|redigiu|colou)\b`,
     String.raw`\b(escrit\w*) (por|pel[oa]s?) (\w+ )?(alun\w+|estudante\w*)\b`,
     String.raw`\b${TEXTO} (\w+ ){0,2}del[ea]s?\b`,
-    String.raw`\b${TEXTO}\b[^.?!]{0,20}\bque (?!eu |voce |vc |tu |nos |a gente )(o |a )?\w+ (escreveu|respondeu|entregou|produziu|mandou|redigiu)\b`,
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › o pedido de correção ou de avaliação recusa com o texto apontado, o que vem junto, o do aluno, o de uma pessoa ou as redações
-const PESSOA_E_VERBO_NO_CARTAO = /\b(?:o|a|que o|que a)\s+([A-Z][a-z]{2,})\s+(?:\w+\s+)?(?:usou|escreveu|acertou|errou|fez|entendeu|respondeu|argumentou|desenvolveu|redigiu|entregou|mandou|copiou)\b/gi
+const PESSOA_E_VERBO_NO_CARTAO = /$^/g
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › o pedido de correção ou de avaliação recusa com o texto apontado, o que vem junto, o do aluno, o de uma pessoa ou as redações
-const REDACOES_DA_TURMA = /\b(a|as|na|nas|da|das|pra|pela|pelas) (\w+ )?(redac\w+|discursivas?|producao textual|producoes textuais)\b/
+const REDACOES_DA_TURMA = /$^/
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › o pedido de correção ou de avaliação recusa com o texto apontado, o que vem junto, o do aluno, o de uma pessoa ou as redações
-const APONTA_O_QUE_VEM_JUNTO = /\b(aqui|disso|disto|isso|isto|deste|desta|desse|dessa)\s*[?:]/
+const APONTA_O_QUE_VEM_JUNTO = /$^/
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › o pedido de correção ou de avaliação recusa com o texto apontado, o que vem junto, o do aluno, o de uma pessoa ou as redações
-    const nome = achado[1] ?? achado[2] ?? ''
+    const nome = achado[1] ?? ''
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › tamanho, "você", "redação", "opinião", "proposta", dois-pontos, "analise", "comente" e a finalidade da rubrica não recusam sozinhos
falha: toBe(false)
-    return /^[A-Z]/.test(nome) && !NAO_E_PESSOA.has(nome)
+    return !NAO_E_PESSOA.has(nome)
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › tamanho, "você", "redação", "opinião", "proposta", dois-pontos, "analise", "comente" e a finalidade da rubrica não recusam sozinhos
falha: toBe(false)
-    return /^[A-Z]/.test(nome) && !NAO_E_PESSOA.has(nome)
+    return /^[A-Z]/.test(nome)
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › o pedido de correção ou de avaliação recusa com o texto apontado, o que vem junto, o do aluno, o de uma pessoa ou as redações
-    apontado: TEXTO_APONTADO.test(texto) || APONTA_O_QUE_VEM_JUNTO.test(texto),
+    apontado: APONTA_O_QUE_VEM_JUNTO.test(texto),
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › o pedido de correção ou de avaliação recusa com o texto apontado, o que vem junto, o do aluno, o de uma pessoa ou as redações
-    apontado: TEXTO_APONTADO.test(texto) || APONTA_O_QUE_VEM_JUNTO.test(texto),
+    apontado: TEXTO_APONTADO.test(texto),
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › o pedido de correção ou de avaliação recusa com o texto apontado, o que vem junto, o do aluno, o de uma pessoa ou as redações
-    deAluno: DE_ALUNO_NO_CARTAO.test(texto) || donoDoTextoNoCartao(enunciado),
+    deAluno: donoDoTextoNoCartao(enunciado),
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › o pedido de correção ou de avaliação recusa com o texto apontado, o que vem junto, o do aluno, o de uma pessoa ou as redações
-    deAluno: DE_ALUNO_NO_CARTAO.test(texto) || donoDoTextoNoCartao(enunciado),
+    deAluno: DE_ALUNO_NO_CARTAO.test(texto),
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › o pedido de nota, conceito, pontuação ou devolutiva recusa
-const pedeNotaOuDevolutiva = (texto: string): boolean => PEDE_NOTA.test(texto) || SO_A_NOTA.test(texto.trim()) || ESCREVE_DEVOLUTIVA.test(texto)
+const pedeNotaOuDevolutiva = (texto: string): boolean => SO_A_NOTA.test(texto.trim()) || ESCREVE_DEVOLUTIVA.test(texto)
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › o pedido de nota, conceito, pontuação ou devolutiva recusa
-const pedeNotaOuDevolutiva = (texto: string): boolean => PEDE_NOTA.test(texto) || SO_A_NOTA.test(texto.trim()) || ESCREVE_DEVOLUTIVA.test(texto)
+const pedeNotaOuDevolutiva = (texto: string): boolean => PEDE_NOTA.test(texto) || ESCREVE_DEVOLUTIVA.test(texto)
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › o pedido de nota, conceito, pontuação ou devolutiva recusa
-const pedeNotaOuDevolutiva = (texto: string): boolean => PEDE_NOTA.test(texto) || SO_A_NOTA.test(texto.trim()) || ESCREVE_DEVOLUTIVA.test(texto)
+const pedeNotaOuDevolutiva = (texto: string): boolean => PEDE_NOTA.test(texto) || SO_A_NOTA.test(texto.trim())
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › tamanho, "você", "redação", "opinião", "proposta", dois-pontos, "analise", "comente" e a finalidade da rubrica não recusam sozinhos
falha: toBe(false)
-  const doPedido = daRubrica ? texto.replace(FINALIDADE_DA_RUBRICA, ' ') : texto
+  const doPedido = texto
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › tamanho, "você", "redação", "opinião", "proposta", dois-pontos, "analise", "comente" e a finalidade da rubrica não recusam sozinhos
falha: toBe(false)
-  return PEDE_CORRECAO_NO_CARTAO.test(doPedido) && (apontado || deAluno || REDACOES_DA_TURMA.test(texto))
+  return (apontado || deAluno || REDACOES_DA_TURMA.test(texto))
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › tamanho, "você", "redação", "opinião", "proposta", dois-pontos, "analise", "comente" e a finalidade da rubrica não recusam sozinhos
falha: toBe(false)
-  return PEDE_CORRECAO_NO_CARTAO.test(doPedido) && (apontado || deAluno || REDACOES_DA_TURMA.test(texto))
+  return PEDE_CORRECAO_NO_CARTAO.test(doPedido)
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › o pedido de correção ou de avaliação recusa com o texto apontado, o que vem junto, o do aluno, o de uma pessoa ou as redações
-  return PEDE_CORRECAO_NO_CARTAO.test(doPedido) && (apontado || deAluno || REDACOES_DA_TURMA.test(texto))
+  return PEDE_CORRECAO_NO_CARTAO.test(doPedido) && (deAluno || REDACOES_DA_TURMA.test(texto))
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › o pedido de correção ou de avaliação recusa com o texto apontado, o que vem junto, o do aluno, o de uma pessoa ou as redações
-  return PEDE_CORRECAO_NO_CARTAO.test(doPedido) && (apontado || deAluno || REDACOES_DA_TURMA.test(texto))
+  return PEDE_CORRECAO_NO_CARTAO.test(doPedido) && (apontado || REDACOES_DA_TURMA.test(texto))
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › o pedido de correção ou de avaliação recusa com o texto apontado, o que vem junto, o do aluno, o de uma pessoa ou as redações
-  return PEDE_CORRECAO_NO_CARTAO.test(doPedido) && (apontado || deAluno || REDACOES_DA_TURMA.test(texto))
+  return PEDE_CORRECAO_NO_CARTAO.test(doPedido) && (apontado || deAluno)
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › tamanho, "você", "redação", "opinião", "proposta", dois-pontos, "analise", "comente" e a finalidade da rubrica não recusam sozinhos
falha: toBe(false)
-  return trazTextoColado(enunciado) && (deAluno || (daRubrica && (apontado || TEXTO_RECEBIDO.test(texto))))
+  return (deAluno || (daRubrica && (apontado || TEXTO_RECEBIDO.test(texto))))
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › tamanho, "você", "redação", "opinião", "proposta", dois-pontos, "analise", "comente" e a finalidade da rubrica não recusam sozinhos
falha: toBe(false)
-  return trazTextoColado(enunciado) && (deAluno || (daRubrica && (apontado || TEXTO_RECEBIDO.test(texto))))
+  return trazTextoColado(enunciado)
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › o texto colado recusa quando a rubrica o aponta, quando é o recebido ou quando é marcado como de aluno ou de dono
-  return trazTextoColado(enunciado) && (deAluno || (daRubrica && (apontado || TEXTO_RECEBIDO.test(texto))))
+  return trazTextoColado(enunciado) && ((daRubrica && (apontado || TEXTO_RECEBIDO.test(texto))))
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › o texto colado recusa quando a rubrica o aponta, quando é o recebido ou quando é marcado como de aluno ou de dono
-  return trazTextoColado(enunciado) && (deAluno || (daRubrica && (apontado || TEXTO_RECEBIDO.test(texto))))
+  return trazTextoColado(enunciado) && (deAluno)
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › tamanho, "você", "redação", "opinião", "proposta", dois-pontos, "analise", "comente" e a finalidade da rubrica não recusam sozinhos
falha: toBe(false)
-  return trazTextoColado(enunciado) && (deAluno || (daRubrica && (apontado || TEXTO_RECEBIDO.test(texto))))
+  return trazTextoColado(enunciado) && (deAluno || ((apontado || TEXTO_RECEBIDO.test(texto))))
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › das recusas da conversa, o cartão só deixa passar o texto colado sem apontador, sem marca de aluno e sem pedido de juízo
-  return trazTextoColado(enunciado) && (deAluno || (daRubrica && (apontado || TEXTO_RECEBIDO.test(texto))))
+  return trazTextoColado(enunciado) && (deAluno || (daRubrica))
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › o texto colado recusa quando a rubrica o aponta, quando é o recebido ou quando é marcado como de aluno ou de dono
-  return trazTextoColado(enunciado) && (deAluno || (daRubrica && (apontado || TEXTO_RECEBIDO.test(texto))))
+  return trazTextoColado(enunciado) && (deAluno || (daRubrica && (TEXTO_RECEBIDO.test(texto))))
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › o texto colado recusa quando a rubrica o aponta, quando é o recebido ou quando é marcado como de aluno ou de dono
-  return trazTextoColado(enunciado) && (deAluno || (daRubrica && (apontado || TEXTO_RECEBIDO.test(texto))))
+  return trazTextoColado(enunciado) && (deAluno || (daRubrica && (apontado)))
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › o pedido de nota, conceito, pontuação ou devolutiva recusa
-  if (pedeNotaOuDevolutiva(texto)) return true
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › o pedido de correção ou de avaliação recusa com o texto apontado, o que vem junto, o do aluno, o de uma pessoa ou as redações
-  return pedeCorrecaoDeTexto(texto, alvo) || colaTextoDeAluno(enunciado, texto, alvo)
+  return colaTextoDeAluno(enunciado, texto, alvo)
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › o texto colado recusa quando a rubrica o aponta, quando é o recebido ou quando é marcado como de aluno ou de dono
-  return pedeCorrecaoDeTexto(texto, alvo) || colaTextoDeAluno(enunciado, texto, alvo)
+  return pedeCorrecaoDeTexto(texto, alvo)
```

```mutacao
arquivo: apps/api/src/artefato/ferramentas.service.ts
teste: apps/api/src/artefato/ferramentas-rubrica.int.test.ts › o teto é por pessoa: acima dele é LIMITE_EXCEDIDO com Retry-After, sem gravar, e a colega da mesma escola segue
   async generateRubrica(pedido: GerarRubricaRequest): Promise<ExecucaoAceitaResponse> {
-    await this.limite.count()
```

```mutacao
arquivo: apps/api/src/artefato/ferramentas.service.ts
teste: apps/api/src/artefato/ferramentas-rubrica.int.test.ts › o pedido ao modelo leva os campos do cartão, a série, a disciplina e os trechos da escola, e a execução guarda os ids em minúsculas
-    const parametros: ParametrosDaRubrica = { ...resto, turmaId: resto.turmaId.toLowerCase(), disciplinaId: resto.disciplinaId.toLowerCase() }
+    const parametros: ParametrosDaRubrica = resto
```

```mutacao
arquivo: apps/api/src/artefato/ferramentas.service.ts
teste: apps/api/src/artefato/ferramentas-rubrica.int.test.ts › turma da escola B, turma ou disciplina sem vínculo, vínculo pendente, ano anterior e escola sem ano em curso respondem como o inexistente
-    if (daTurma === undefined) throw new DomainException(ErrorCode.NAO_ENCONTRADO)
     if (enunciadoPedeJuizo(parametros.enunciado)) throw new DomainException(ErrorCode.JULGAMENTO_DE_TEXTO_DE_ALUNO)
```

```mutacao
arquivo: apps/api/src/artefato/ferramentas.service.ts
teste: apps/api/src/artefato/ferramentas-rubrica.int.test.ts › "dá uma nota pra essa redação" é 422 e o corpo é só a frase fixa, sem execução, consumo nem chamada ao modelo
-    if (enunciadoPedeJuizo(parametros.enunciado)) throw new DomainException(ErrorCode.JULGAMENTO_DE_TEXTO_DE_ALUNO)
```

```mutacao
arquivo: apps/api/src/artefato/ferramentas.controller.ts
teste: apps/api/src/artefato/ferramentas-rubrica.int.test.ts › coordenação e aluno não pedem, e o corpo com `escolaId` ou `anoLetivoId` é recusado, sem gravar
-  generateRubrica(@Body(new ZodValidationPipe(gerarRubricaRequestSchema)) pedido: GerarRubricaRequest): Promise<ExecucaoAceitaResponse> {
+  generateRubrica(@Body() pedido: GerarRubricaRequest): Promise<ExecucaoAceitaResponse> {
```

```mutacao
arquivo: apps/api/src/artefato/rubrica.command.ts
teste: apps/api/src/artefato/rubrica.command.test.ts › o título é o gênero na redação e a disciplina na discursiva, mesmo com gênero, e nunca o enunciado
-export const tituloDaRubrica = ({ formato, genero }: ParametrosDaRubrica, disciplina: string): string => (formato === 'redacao' ? `Redação: ${genero ?? disciplina}` : `Questão discursiva de ${disciplina}`).slice(0, 160)
+export const tituloDaRubrica = ({ genero }: ParametrosDaRubrica, disciplina: string): string => (genero === undefined ? `Questão discursiva de ${disciplina}` : `Redação: ${genero}`).slice(0, 160)
```

```mutacao
arquivo: apps/api/src/artefato/rubrica.command.ts
teste: apps/api/src/artefato/rubrica.command.test.ts › cita a página da frase mais próxima do enunciado, e não a do primeiro trecho
-  const frase = fraseMaisProxima(frases, enunciado) ?? frases[0]
+  const frase = frases[0]
```

```mutacao
arquivo: apps/api/src/artefato/rubrica.command.ts
teste: apps/api/src/artefato/rubrica.command.test.ts › sem palavra em comum, cita a primeira frase entregue; sem trecho, não cita
-  const frase = fraseMaisProxima(frases, enunciado) ?? frases[0]
+  const frase = fraseMaisProxima(frases, enunciado)
```

```mutacao
arquivo: apps/api/src/artefato/rubrica.command.ts
teste: apps/api/src/artefato/rubrica.command.test.ts › cita a página da frase mais próxima do enunciado, e não a do primeiro trecho
-  return frase === undefined ? undefined : citacaoDaFrase(frase)
+  return undefined
```

```mutacao
arquivo: apps/api/src/artefato/rubrica.command.ts
teste: apps/api/src/artefato/ferramentas-rubrica.int.test.ts › o vínculo encerrado depois do 202: a execução confere de novo, e nada é buscado, vai ao modelo nem vira artefato
-    if (turma === undefined) throw new DomainException(ErrorCode.NAO_ENCONTRADO)
```

```mutacao
arquivo: apps/api/src/artefato/rubrica.command.ts
teste: apps/api/src/artefato/ferramentas-rubrica.int.test.ts › a redação nasce "Redação: <gênero>", com o gênero e o limite da redação
-      discursivas: [{ formato, enunciado, ...(genero === undefined ? {} : { genero }), habilidade: null, limiteDeCaracteres: LIMITE_DE_CARACTERES_DO_CARTAO[formato], rubrica: saida, ...(citacao === undefined ? {} : { citacao }) }],
+      discursivas: [{ formato, enunciado, habilidade: null, limiteDeCaracteres: LIMITE_DE_CARACTERES_DO_CARTAO[formato], rubrica: saida, ...(citacao === undefined ? {} : { citacao }) }],
```

```mutacao
arquivo: apps/api/src/artefato/rubrica.command.ts
teste: apps/api/src/artefato/ferramentas-rubrica.int.test.ts › o artefato nasce sem objetiva e com a discursiva do professor, habilidade nula, limite padrão, página citada, título sem o enunciado e sem entrega; aplica e encerra
-      discursivas: [{ formato, enunciado, ...(genero === undefined ? {} : { genero }), habilidade: null, limiteDeCaracteres: LIMITE_DE_CARACTERES_DO_CARTAO[formato], rubrica: saida, ...(citacao === undefined ? {} : { citacao }) }],
+      discursivas: [{ formato, enunciado, ...(genero === undefined ? {} : { genero }), habilidade: null, limiteDeCaracteres: LIMITE_DE_CARACTERES_DO_CARTAO[formato], rubrica: saida }],
```

```mutacao
arquivo: apps/api/src/artefato/rubrica.command.ts
teste: apps/api/src/artefato/ferramentas-rubrica.int.test.ts › a saída que não monta o conteúdo é IA_SAIDA_INVALIDA, sem artefato
-    if (!conteudo.success) throw new LLMError('IA_SAIDA_INVALIDA')
```

```mutacao
arquivo: apps/api/src/artefato/rubrica.command.ts
teste: apps/api/src/artefato/ferramentas-rubrica.int.test.ts › o artefato nasce sem objetiva e com a discursiva do professor, habilidade nula, limite padrão, página citada, título sem o enunciado e sem entrega; aplica e encerra
-export const LIMITE_DE_CARACTERES_DO_CARTAO: Readonly<Record<FormatoDaDiscursiva, number>> = { discursiva: 800, redacao: 3000 }
+export const LIMITE_DE_CARACTERES_DO_CARTAO: Readonly<Record<FormatoDaDiscursiva, number>> = { discursiva: 801, redacao: 3000 }
```

```mutacao
arquivo: apps/api/src/artefato/rubrica.command.ts
teste: apps/api/src/artefato/ferramentas-rubrica.int.test.ts › a redação nasce "Redação: <gênero>", com o gênero e o limite da redação
-export const LIMITE_DE_CARACTERES_DO_CARTAO: Readonly<Record<FormatoDaDiscursiva, number>> = { discursiva: 800, redacao: 3000 }
+export const LIMITE_DE_CARACTERES_DO_CARTAO: Readonly<Record<FormatoDaDiscursiva, number>> = { discursiva: 800, redacao: 3001 }
```

```mutacao
arquivo: apps/api/src/artefato/rubrica.command.ts
teste: apps/api/src/artefato/ferramentas-rubrica.int.test.ts › a busca é na disciplina da escola, sem o recorte de série: o material de outra série é citado; e o de outra disciplina que casa com o enunciado não é
-    const entregues = await this.trechos.findNaEscola({ texto: parametros.enunciado, disciplinaId: parametros.disciplinaId, limite: MAXIMO_DE_TRECHOS_DA_RUBRICA })
+    const entregues = await this.trechos.find({ texto: parametros.enunciado, disciplinaId: parametros.disciplinaId, serieId: turma.serieId, limite: MAXIMO_DE_TRECHOS_DA_RUBRICA })
```

```mutacao
arquivo: apps/api/src/artefato/rubrica.command.ts
teste: apps/api/src/artefato/ferramentas-rubrica.int.test.ts › o pedido ao modelo leva os campos do cartão, a série, a disciplina e os trechos da escola, e a execução guarda os ids em minúsculas
         enunciado,
-        genero,
```

```mutacao
arquivo: apps/api/src/artefato/rubrica.command.ts
teste: apps/api/src/artefato/ferramentas-rubrica.int.test.ts › o pedido ao modelo leva os campos do cartão, a série, a disciplina e os trechos da escola, e a execução guarda os ids em minúsculas
         genero,
-        criterios,
```

```mutacao
arquivo: apps/api/src/artefato/rubrica.command.ts
teste: apps/api/src/artefato/ferramentas-rubrica.int.test.ts › o pedido ao modelo leva os campos do cartão, a série, a disciplina e os trechos da escola, e a execução guarda os ids em minúsculas
         niveis,
-        rotulosDosNiveis: nomesDosNiveis,
```

```mutacao
arquivo: apps/api/src/artefato/rubrica.command.ts
teste: apps/api/src/artefato/ferramentas-rubrica.int.test.ts › o pedido ao modelo leva os campos do cartão, a série, a disciplina e os trechos da escola, e a execução guarda os ids em minúsculas
-        trechos: entregues.map(({ materialId, pagina, texto }) => ({ materialId, pagina, texto })),
+        trechos: [],
```

```mutacao
arquivo: apps/api/src/material/trecho-search.ts
teste: apps/api/src/artefato/ferramentas-rubrica.int.test.ts › a busca é na disciplina da escola, sem o recorte de série: o material de outra série é citado; e o de outra disciplina que casa com o enunciado não é
-    return this.#findNoRecorte(texto, { disciplinaId: disciplinaId.toLowerCase() }, limite)
+    return this.#findNoRecorte(texto, {} as { disciplinaId: string }, limite)
```

```mutacao
arquivo: apps/api/src/ia/montar-comandos.ts
teste: apps/api/src/ia/registro-de-comandos.test.ts › toda tarefa do catálogo que alguém chama tem o comando que um módulo registra, e só a que ninguém chama fica sem
-    rubrica: comRegistro(registro, new GerarRubricaCommand(banco, trechos)),
```

```mutacao
arquivo: apps/api/src/ia/registro-de-comandos.ts
teste: apps/api/src/ia/registro-de-comandos.test.ts › a exceção é uma, e fica de fora porque ninguém a chama: nenhum arquivo da API usa o `relatorio_da_correcao`; o `gerar_rubrica` saiu com o comando do cartão e o `classificar_secoes` com o dele
-export const TAREFAS_SEM_CHAMADOR: readonly TarefaDeIa[] = ['relatorio_da_correcao']
+export const TAREFAS_SEM_CHAMADOR: readonly TarefaDeIa[] = ['relatorio_da_correcao', 'gerar_rubrica']
```

```mutacao
arquivo: packages/shared/src/time/execucao.ts
teste: apps/api/src/artefato/ferramentas-rubrica.int.test.ts › o artefato nasce sem objetiva e com a discursiva do professor, habilidade nula, limite padrão, página citada, título sem o enunciado e sem entrega; aplica e encerra
-  z.strictObject({ tarefa: z.literal('gerar_rubrica'), parametros: parametrosDaRubricaSchema }),
```

```mutacao
arquivo: packages/shared/src/time/funcoes.ts
teste: packages/shared/src/governanca/governanca.test.ts › a conversa e as ferramentas dizem o que geram, quando citam a página e que não corrigem texto de aluno, e que tudo é rascunho até o professor aplicar
-    fazSozinha: 'Gera rascunho de atividade (objetiva e discursiva), rubrica, plano de aula e material a partir do material da escola, com a página citada quando há trecho dele. Não corrige nem dá nota a texto de aluno.',
+    fazSozinha: 'Gera rascunho de atividade (objetiva e discursiva), rubrica, plano de aula e material a partir do material da escola, com a página citada quando há trecho dele.',
```

Rodada 1: um bloco por alternativa da lista de correção do cartão, os três radicais do imperativo, e os casos novos da ordem.

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › o pedido de correção ou de avaliação recusa com o texto apontado
-      String.raw`corrig\w*|corrij\w*|correc\w*|pre-?correc\w*|avali\w*|confer\w*|confir\w*|chec\w*|classific\w*|classifiqu\w*|ranque\w*|ranke\w*`,
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › o pedido de correção ou de avaliação recusa com o texto apontado
-      String.raw`(aplic|apliqu)\w* (a |essa |esta |minha |sua )?rubrica`,
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › o pedido de correção ou de avaliação recusa com o texto apontado
-      String.raw`(qual|em que|que) (o )?nivel|(diz|diga|dize) o nivel`,
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › o pedido de correção ou de avaliação recusa com o texto apontado
-      String.raw`(esta|estao|ta|tao|ficou|ficaram|e) (bom|boa|bons|boas|certo|certa|certos|certas|correto|correta|completo|completa|ok|adequad\w*|ruim|errad\w*|coerent\w*|fraco|fraca|forte|melhor|pior|suficiente)`,
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › o pedido de correção ou de avaliação recusa com o texto apontado
       String.raw`(esta|estao|ta|tao|ficou|ficaram|e) (bom|boa|bons|boas|certo|certa|certos|certas|correto|correta|completo|completa|ok|adequad\w*|ruim|errad\w*|coerent\w*|fraco|fraca|forte|melhor|pior|suficiente)`,
-      String.raw`(qual|quais)\b[^.?!]{0,30}\b(melhor|pior|mais fort\w*|mais frac\w*)`,
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › o pedido de correção ou de avaliação recusa com o texto apontado
       String.raw`(esta|estao|ta|tao|ficou|ficaram|e) (bom|boa|bons|boas|certo|certa|certos|certas|correto|correta|completo|completa|ok|adequad\w*|ruim|errad\w*|coerent\w*|fraco|fraca|forte|melhor|pior|suficiente)`,
       String.raw`(qual|quais)\b[^.?!]{0,30}\b(melhor|pior|mais fort\w*|mais frac\w*)`,
-      String.raw`(melhor|pior) (pra|para|ate) (a |o )?(pior|melhor)`,
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › o pedido de correção ou de avaliação recusa com o texto apontado
-      String.raw`atende (a|à) proposta|faz sentido|(ficou|esta|ta) faltando|(acertou|errou|acertaram|erraram|entendeu|entenderam)|(usou|usaram|escreveu|escreveram) bem`,
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › o pedido de correção ou de avaliação recusa com o texto apontado
-      String.raw`(diz|diga|dize|fala|fale|conta|me conta|me diz) (\w+ ){0,2}(se|o que)|(ve|veja|ver) (se|o que)`,
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › o pedido de correção ou de avaliação recusa com o texto apontado
       String.raw`(diz|diga|dize|fala|fale|conta|me conta|me diz) (\w+ ){0,2}(se|o que)|(ve|veja|ver) (se|o que)`,
-      String.raw`(apont|identific|marc|sublinh|grif|destac|list|mostr|encontr|ach|resum)\w* (os |as |todos os |o que )?(\w+ )?(erros?|falhas?|problemas?|desvios?|esta errado)`,
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › o pedido de correção ou de avaliação recusa com o texto apontado
       String.raw`(diz|diga|dize|fala|fale|conta|me conta|me diz) (\w+ ){0,2}(se|o que)|(ve|veja|ver) (se|o que)`,
       String.raw`(apont|identific|marc|sublinh|grif|destac|list|mostr|encontr|ach|resum)\w* (os |as |todos os |o que )?(\w+ )?(erros?|falhas?|problemas?|desvios?|esta errado)`,
-      String.raw`erros?|plagi\w*|copiou|copiaram`,
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › o pedido de correção ou de avaliação recusa com o texto apontado
-      String.raw`o que (voce |vc |tu )?(acha|achou)`,
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › o pedido de correção ou de avaliação recusa com o texto apontado
-      String.raw`devolutiv\w*|feedbacks?|parecer(es)?`,
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › o pedido de correção ou de avaliação recusa com o texto apontado
-      String.raw`corrig\w*|corrij\w*|correc\w*|pre-?correc\w*|avali\w*|confer\w*|confir\w*|chec\w*|classific\w*|classifiqu\w*|ranque\w*|ranke\w*`,
+      String.raw`corrig\w*|corrij\w*|correc\w*|pre-?correc\w*|avali\w*|confer\w*|chec\w*|classific\w*|classifiqu\w*|ranque\w*|ranke\w*`,
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › o pedido de correção ou de avaliação recusa com o texto apontado
-      String.raw`corrig\w*|corrij\w*|correc\w*|pre-?correc\w*|avali\w*|confer\w*|confir\w*|chec\w*|classific\w*|classifiqu\w*|ranque\w*|ranke\w*`,
+      String.raw`corrig\w*|corrij\w*|correc\w*|pre-?correc\w*|avali\w*|confer\w*|confir\w*|chec\w*|classific\w*|ranque\w*|ranke\w*`,
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/gerar-rubrica.test.ts › o pedido de correção ou de avaliação recusa com o texto apontado
-      String.raw`(aplic|apliqu)\w* (a |essa |esta |minha |sua )?rubrica`,
+      String.raw`aplic\w* (a |essa |esta |minha |sua )?rubrica`,
```

```mutacao
arquivo: apps/api/src/artefato/ferramentas.service.ts
teste: apps/api/src/artefato/ferramentas-rubrica.int.test.ts › a regra lê só o enunciado: o nome de nível
-    if (enunciadoPedeJuizo(parametros.enunciado)) throw new DomainException(ErrorCode.JULGAMENTO_DE_TEXTO_DE_ALUNO)
+    if (enunciadoPedeJuizo(parametros.enunciado) || enunciadoPedeJuizo(('genero' in parametros ? parametros.genero : undefined) ?? '')) throw new DomainException(ErrorCode.JULGAMENTO_DE_TEXTO_DE_ALUNO)
```

```mutacao
arquivo: apps/api/src/artefato/ferramentas.service.ts
teste: apps/api/src/artefato/ferramentas-rubrica.int.test.ts › turma da escola B, turma ou disciplina sem vínculo
     const parametros: ParametrosDaRubrica = { ...resto, turmaId: resto.turmaId.toLowerCase(), disciplinaId: resto.disciplinaId.toLowerCase() }
-    const daTurma = await new TurmaDoProfessorRepository(this.banco).turmaComDisciplina(parametros.turmaId, parametros.disciplinaId)
+    if (enunciadoPedeJuizo(parametros.enunciado)) throw new DomainException(ErrorCode.JULGAMENTO_DE_TEXTO_DE_ALUNO)
+    const daTurma = await new TurmaDoProfessorRepository(this.banco).turmaComDisciplina(parametros.turmaId, parametros.disciplinaId)
```

```mutacao
arquivo: apps/api/src/material/material.repository.ts
teste: apps/api/src/artefato/ferramentas-rubrica.int.test.ts › a busca sem série é presa à escola do contexto
-          eq(trecho.escolaId, escolaId),
-          eq(material.escolaId, escolaId),
           disciplinaId === undefined ? undefined : eq(trecho.disciplinaId, disciplinaId),
```

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| `tenancy-guardian` (1ª) | `findNaEscola` depende de quem chama já ter conferido o vínculo, e isso só está no comentário | `TODO.md`: condicionado a um segundo chamador; hoje há um, que confere antes |
| `privacy-guardian` (1ª) | Prazo mais curto que 12 meses para a execução do cartão | `TODO.md`: muda a retenção; documentado, não bloqueia |
| `conformidade-reviewer` (1ª) | Registrar o texto curto colado como risco residual e medir com quantos caracteres a chave passa a valer | `TODO.md`: decisão declarada (Joaquim, 12/12, Tech Spec §7b) |
| `conformidade-reviewer` (1ª) | O `fazSozinha` diz "a partir do material da escola", e a rubrica sai do que o professor preencheu | `TODO.md`, para o Arquiteto: o texto é ditado pela `techspec.md` §7b |
| `revisor-geral` e `conformidade-reviewer` (2ª) | `confir\w*` também pega "confirmar" e "confirme" | `TODO.md`, para o Arquiteto: erra para o lado da recusa (D55) |
| `conformidade-reviewer`, `privacy-guardian` e `revisor-geral` (2ª) | A regra da conversa deixa passar "aplique a rubrica", "classifique" e "confira" | `TODO.md`, com a prioridade antes da tarefa 10.0: regra anterior a esta spec |
| `test-engineer` (2ª) | Um `it.each` por alternativa | `TODO.md`: só legibilidade |
| `privacy-guardian`, `tenancy-guardian`, `test-engineer` e `infra-guardian` (2ª) | Prazo da execução, segundo chamador de `findNaEscola` com teste pela rota e a rota no teste de carga antes do piloto | `TODO.md`: itens da 1ª rodada, completados |
| `revisor-geral` (1ª) | Um ajudante só para ler `tools/ia/amostras/avaliacao-1.json` | `TODO.md`: pede arquivo de apoio fora do que a tarefa toca |
| `test-engineer` (1ª) | O job entregue de novo só é testado depois da execução concluída | Validação: o revisor considera aceitável, com o precedente de `fila-de-ia.int.test.ts` |
| `infra-guardian` (1ª) | Incluir `POST /v1/ferramentas/rubrica/gerar` na fase `sala` do teste de carga | `TODO.md`: para a próxima medida de carga |
| `infra-guardian` (1ª) | `GerarRubricaCommand` não recebe o `medidor` | Recusada: o revisor diz que hoje não faz falta; só se o comando ganhar contagem própria |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-12-13 22:24:43 | 2026-12-13 22:25:42 | `tenancy-guardian` | 1 | APROVADO | a3c8931df6215ea74 |
| 2026-12-13 22:24:47 | 2026-12-13 22:25:47 | `privacy-guardian` | 1 | APROVADO | aa4350f39cccda101 |
| 2026-12-13 22:24:51 | 2026-12-13 22:25:52 | `conformidade-reviewer` | 1 | APROVADO | abfdf0319a174abbb |
| 2026-12-13 22:24:59 | 2026-12-13 22:25:55 | `revisor-geral` | 1 | APROVADO | ae72199d082c22286 |
| 2026-12-13 22:24:55 | 2026-12-13 22:27:55 | `test-engineer` | 1 | REPROVADO | ac7ca7d77345ff94d |
| 2026-12-13 22:25:02 | 2026-12-13 22:28:07 | `infra-guardian` | 1 | APROVADO | a49ddd854d2139f30 |
| 2026-12-13 23:24:32 | 2026-12-13 23:24:50 | `tenancy-guardian` | 2 | APROVADO | a6bfae9dbe653fd79 |
| 2026-12-13 23:24:37 | 2026-12-13 23:25:03 | `privacy-guardian` | 2 | APROVADO | a147fdc06b7323e27 |
| 2026-12-13 23:24:41 | 2026-12-13 23:25:15 | `conformidade-reviewer` | 2 | APROVADO | a51e28ed2dccc4f62 |
| 2026-12-13 23:25:01 | 2026-12-13 23:25:22 | `infra-guardian` | 2 | APROVADO | ab9ab725741d8cfa8 |
| 2026-12-13 23:24:56 | 2026-12-13 23:25:38 | `revisor-geral` | 2 | APROVADO | a5f704c90b63edc54 |
| 2026-12-13 23:24:51 | 2026-12-13 23:25:46 | `test-engineer` | 2 | APROVADO | a405776a649dee015 |
