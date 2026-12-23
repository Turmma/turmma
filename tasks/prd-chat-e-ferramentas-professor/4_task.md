# Tarefa 4.0 — O que o cartão gera aparece na conversa em que nasceu

**Funcionalidade:** chat-e-ferramentas-professor · **Depende de:** 3.0
**Subagentes obrigatórios:** `tenancy-guardian`, `privacy-guardian`, `infra-guardian`, `conformidade-reviewer`
**Porte:** grande

## Objetivo

Gerar pelo cartão com `conversaId` grava, junto com o artefato, a mensagem que aponta para ele. A conversa o mostra sem link quando a
professora não o alcança mais.

## Contexto necessário

- **Da 1.0:** `conteudoDaMensagemDoAgenteSchema` (`packages/shared/src/assistente/conversa.ts`) lê o `artefato_gerado` e o **transforma em texto** "Criado em Criados: <título>". A 4.0 troca a transformação pela forma que a rota devolve (4.4) e tira o `artefato_gerado` dos turnos (`turnoAnterior`, em `proposta.command.ts`, que hoje o levaria como texto do Assistente).
- `techspec.md` §4 (o parágrafo do `artefato_gerado`), §5 (itens 2, 4 e 6), §6
- `prd.md` RF2, RF4, §7 (virada do ano, vínculo encerrado)
- `cenarios.md` §1 e §2: as linhas (4.0); §4, passos 2 e 4
- `.claude/rules/` 60 e 80 (item 7)
- Código: `ferramentas.service.ts` (`generate`, `generateRubrica`), `ferramentas.command.ts` (`saveArtefato`),
  `rubrica.command.ts` (`concluir`), `artefato.repository.ts` (`#noAlcance` chama `requireAnoEmCurso`: sem ano em curso, não o
  consulte), `shared/time/execucao.ts` (a entrada é `strictObject`)
- A Adaptação tem rota própria e não leva `conversaId`

## Subtarefas

- [x] 4.1 — `conversaId?` nas duas rotas de gerar: a conferência da 2.0 antes da turma e do material, sem execução se recusar
- [x] 4.2 — O id em `execucao_agente.entrada`, fora de `parametros`
- [x] 4.3 — `concluir` relê a thread `for no key update` (a trava da 3.0; dono, não apagada, ano da execução): bate, grava `artefato_gerado` na mesma transação; não bate, só o artefato, sem erro
- [x] 4.4 — A leitura devolve `titulo`, `ferramenta` e `artefatoId`, nulo fora do alcance; `artefato_gerado` não vira turno
- [x] 4.5 — Runbook: passos 2 e 4 da volta, com a conferência, e `volta-da-f7.int.test.ts`
- [x] 4.6 — Testes

## Arquivos previstos

|Arquivo|Novo ou alterado|
|---|---|
|`packages/shared/src/assistente/conversa.ts`|alterado|
|`packages/shared/src/assistente/rubrica.ts`|alterado|
|`packages/shared/src/time/execucao.ts`|alterado|
|`apps/api/src/artefato/`|alterado|
|`apps/api/src/assistente/`|alterado|
|`apps/api/test/contracts.test.ts`|alterado|
|`apps/api/test/volta-da-f7.int.test.ts`|alterado|
|`docs/runbook.md`|alterado|

## Testes que provam a regra

|Cenário|Tipo|O que prova|O que distingue|Caso|
|---|---|---|---|---|
|RF2: cartão com `conversaId`|integração|artefato e `artefato_gerado` na conversa certa|duas conversas|`cartao-na-conversa` › a atividade e o plano com conversaId gravam…|
|RF2: cartão sem `conversaId`|integração|só o artefato|conversa aberta existe|`cartao-na-conversa` › o cartão sem conversaId grava só o artefato…|
|RF2: rubrica, com e sem|integração|o mesmo dos dois|`gerar_rubrica`|`cartao-na-conversa` › a rubrica com conversaId grava a linha dela…|
|RF2: leitura|integração|`titulo`, `ferramenta`, `artefatoId`|título gravado na mensagem|`cartao-na-conversa` › as duas leituras devolvem artefatoId…; `contracts` › F7 4.0|
|RF1: turno|integração|`artefato_gerado` não vai ao falso|envio depois de gerar|`cartao-na-conversa` › o envio depois de gerar leva ao modelo as oito falas…|
|RF2: vínculo em X encerrado, Y aberto|permissão|X nulo e `GET` 404; Y abre|os dois na mesma conversa|`cartao-na-conversa` › com o vínculo de uma turma encerrado…|
|RF2: `concluir` desfeito|integração|nem artefato nem mensagem|execução encerrada no meio|`cartao-na-conversa` › a conclusão que se desfaz…|
|RF2: job repetido|integração|um artefato, uma mensagem|reentrega depois de concluir|`cartao-na-conversa` › o job entregue de novo…|
|Clique duplo em gerar|concorrência|uma execução, uma mensagem|`Promise.all`, mesma chave|`cartao-na-conversa` › quatro cliques com a mesma chave…|
|RF4: ano encerrado|integração|409, sem execução|conversa própria|`cartao-na-conversa` › a conversa de outra pessoa de ano encerrado… (a própria)|
|RF4: thread muda de ano|integração|artefato sem mensagem, sem erro|thread sem mensagem|`cartao-na-conversa` › a conversa que muda de ano entre o 202 e a conclusão…|
|RF4: sem ano, gerar|integração|com id, 409; sem, `NAO_ENCONTRADO`|nenhum ano aberto|`cartao-na-conversa` › sem ano em curso, a conversa com artefato abre…|
|RF4: sem ano, abrir|integração|`artefatoId: null`, sem falhar|conversa com artefato|`cartao-na-conversa` › sem ano em curso, a conversa com artefato abre…|
|RF4: depois da virada|integração|`null`, artefato no banco|ano novo aberto|`cartao-na-conversa` › depois da virada do ano…|
|RF5: gerar em conversa alheia|isolamento|`NAO_ENCONTRADO`, sem execução|colega, coordenação, B|`cartao-na-conversa` › gerar na conversa de outra pessoa…|
|RF5: alheia de ano encerrado|isolamento|nunca 409|as três pessoas|`cartao-na-conversa` › a conversa de outra pessoa de ano encerrado…|
|RF3: gerar na apagada|integração|`NAO_ENCONTRADO`, sem execução|linha ainda no banco|`cartao-na-conversa` › gerar na conversa apagada…|
|Ordem da conferência|integração|conversa antes de turma e material|alheia e série sem material|`cartao-na-conversa` › a conversa é conferida antes da turma e do material…|
|§2: apagar × concluir o cartão|concorrência|artefato fica, sem mensagem|DELETE preso depois do update|`cartao-na-conversa` › apagar × concluir o cartão…|
|§2: concluir × concluir, dois cartões|concorrência|duas `concluida`, um `artefato_gerado` de cada|mesma conversa; `for share` daria deadlock|`cartao-na-conversa` › concluir × concluir: dois cartões…|
|`conversaId` no pedido|integração|fora do que vai ao modelo e ao artefato|entrada do falso|`cartao-na-conversa` › o conversaId não vai ao modelo nem ao artefato|
|Saída com `artefato_gerado`|contrato|chaves exatas da §4|chave a mais recusada|`contracts` › F7 4.0; `shared/assistente.test` › o `artefato_gerado` sai com `artefatoId`…|
|Log do gerar|integração|ids, nunca o título|sentinela no tema|`cartao-na-conversa` › o log do gerar na conversa leva os ids…|
|§4: volta, passo 2|integração|vira o texto fixo; o esquema antigo lê|esquema fixado no teste|`volta-da-f7` › a lista conta por escola…|
|§4: volta, passo 4|integração|`conversaId` sai de `entrada`, o resto fica|execução com e sem|`volta-da-f7` › a lista conta por escola…|
|Rodada 1: o título alongado pela troca de nome|integração|as duas leituras seguem em 200|nome mais curto que `[nome removido]`, título de 158|`cartao-na-conversa` › o título que a troca de nome alonga…|
|Rodada 1: reenvio depois de apagar ou da virada|integração|404 e 409, nada novo nasce|mesma `chaveEnvio`|`cartao-na-conversa` › a mesma chave repetida depois de apagar…|
|Rodada 1: `conversaId` que não é id|integração|400 nas duas rotas, sem execução|`conversa-1`|`cartao-na-conversa` › o `conversaId` que não é um id…|
|Rodada 1: rubrica na conversa com pedido de juízo|integração|422, sem execução nem linha|conversa própria|`cartao-na-conversa` › a rubrica pedida na conversa com enunciado que pede juízo…|

## Como testar

- **Gerar:** `apps/api/src/artefato/ferramentas-rubrica.int.test.ts › quatro cliques com a mesma chave…` e `o job entregue de novo sobre a execução concluída…`; acrescente o `conversaId`.
- **Vínculo:** `artefato.int.test.ts › a professora de Física, com o vínculo de Química encerrado…`. **Desfeito:** nele, `a versão adaptada e a entrega nascem juntas…`.
- **Corrida:** `discursiva-a-mao.int.test.ts › a edição que chegou primeiro segura…`, com `Promise.race`.
- **Volta:** complete `apps/api/test/volta-da-f7.int.test.ts` (2.0).
- **Apoio:** `montarAnoAnterior`, `copiarArtefatoParaOAnoAnterior`.
- **Comando:** `npx vitest run --project integracao <arquivo>`.
- **Armadilha:** `#noAlcance()` do `ArtefatoRepository` chama `requireAnoEmCurso()`: sem ano, a leitura inteira cairia.

## Autoconferência

As 13 perguntas do `task-template.md`:

1. Cada cláusula nova tem bloco em "Mutações", também a trava da conclusão (tirada, e trocada por `for share`), a ordem da conferência (movida para depois do material), a linha gravada fora da transação e os dois comandos do runbook. O que ficou sem bloco está no motivo, acima dos blocos.
2. O texto é o mesmo de antes da tarefa ("Criado em Criados: <título>"): muda de onde ele vem. `grep -rln 'Criado em Criados' e2e/` não acha nada.
3. Sim: duas conversas (a indicada e a outra), duas turmas com vínculo, ano em curso e encerrado, colega, coordenação e escola B, apagada com a linha no banco, e o artefato renomeado depois de gravado.
4. As recusas usam turma e material válidos, para a resposta ser da conversa; o caso da ordem usa Física, sem material, e uma turma que não é dela. No "sem ano em curso", o pedido sem `conversaId` cai no 404 de antes.
5. Os casos conferem o gravado (linha da conversa, `entrada`, artefato, contagem de execuções e consumo), e não só o status.
6. Não há guarda nova.
7. Os docblocks de `conversa.ts`, `ferramentas.service.ts`, `ferramentas.command.ts`, do repository e os textos de `runbook.md`, `lgpd.md`, `mvp-contratos.md` e `techspec.md` foram revistos.
8. As três divergências estão na tabela abaixo, com a linha na `techspec.md` e no `cenarios.md`.
9. `exigirDoAnoEmCurso` saiu do `assistente.service.ts` para `conversa-do-ano.ts`, usado pelos dois; `ConversaRepository.propria` e `saveDoAgente`; o `#noAlcance()` do `ArtefatoRepository`; `FilaDeIa`, `WriteBlockTrigger`, `esperarNaTrava`.
10. Quatro cliques em paralelo, job reentregue, e duas corridas com ordem forçada pelo gatilho (apagar × concluir e concluir × concluir).
11. Sem a cláusula de dono, a colega grava na conversa alheia e o caso de isolamento cai; `alcancados` usa o `#noAlcance()`, e tirá-lo cai no caso do vínculo. A coluna "Caso" está preenchida.
12. Guardiões: dono e 404 igual, também de ano encerrado (tenancy); log só com ids, a linha da conversa e a `entrada` em `lgpd.md`, DTO sem execução nem dono (privacy); trava curta na transação que já existia, sem fila nova nem migration, e o turno filtrado antes do `limit` (infra); nenhum modelo escreve a linha e nada da D55 muda (conformidade); web com o mesmo texto e o selo de IA (frontend).
13. Não há número de desempenho novo.

## Fora do escopo desta tarefa

A tela (14.0).

## Divergências resolvidas nesta tarefa

|Divergência|Motivo|Onde está na spec|
|---|---|---|
|Da 4.0 à 14.0 a web mostra a linha do artefato como o mesmo texto "Criado em Criados: <título>", sem link|A rota já devolve a forma da §4, e a tela é da 14.0: sem o ramo, a linha cairia no desenho da proposta|`techspec.md` §5, último parágrafo; `cenarios.md` §1, a linha do RF6 "Da 4.0 à 14.0"|
|A conferência da conversa no gerar não se repete no `aoGravar`|O agendamento não grava nada na conversa; quem grava é o `concluir`, que a relê com trava. Apagada no intervalo, sobra o artefato em Criados, como no apagar durante a geração|`techspec.md` §5, item 4; `cenarios.md` §2, "apagar × concluir o cartão"|
|O título da linha `artefato_gerado` não tem teto na leitura nem na saída (o da 1.0 tinha 160)|A troca de nome da eliminação o alonga, e a conversa deixaria de abrir (ordem da rodada 1, item 1)|`techspec.md` §4; `cenarios.md` §1, RF2, "A eliminação de um aluno de nome curto"|

## Mutações

`--faltando: 5 linhas (57 blocos, 5 motivos)`

Sem bloco: o `if (conversaId === undefined) return` de `anotarNaConversa` (sem ele, `propria` recebe `undefined`, não casa linha nenhuma e a função sai igual: a linha só poupa a consulta e a trava) e o `gerados.length === 0` de `paraATela` (com a lista vazia a consulta não devolve nada: só a poupa). Também sem bloco: o `eq(mensagemAgente.escolaId, …)` de `anteriores` (defesa em profundidade: a subconsulta da conversa já prende escola e dono; a linha só foi quebrada em várias, e o `.where(` é a mesma linha quebrada) e os tetos de `textoDoAgenteSchema` e `propostaDoAgenteSchema` (8000 e 1000, os mesmos de antes: as duas formas só viraram constantes para o esquema do turno).

```mutacao
arquivo: apps/api/src/artefato/ferramentas.service.ts
teste: apps/api/src/artefato/cartao-na-conversa.int.test.ts › a atividade e o plano com conversaId gravam o artefato
-    const naConversa = await this.#conversaDoCartao(conversaId)
     const parametros: ParametrosDeFerramenta = { ...resto, turmaId: resto.turmaId.toLowerCase(), disciplinaId: resto.disciplinaId.toLowerCase() }
+    const naConversa = {}
```

```mutacao
arquivo: apps/api/src/artefato/ferramentas.service.ts
teste: apps/api/src/artefato/cartao-na-conversa.int.test.ts › a conversa é conferida antes da turma e do material
-    const naConversa = await this.#conversaDoCartao(conversaId)
     const parametros: ParametrosDeFerramenta = { ...resto, turmaId: resto.turmaId.toLowerCase(), disciplinaId: resto.disciplinaId.toLowerCase() }
     const daTurma = await new TurmaDoProfessorRepository(this.banco).turmaComDisciplina(parametros.turmaId, parametros.disciplinaId)
     if (daTurma === undefined) throw new DomainException(ErrorCode.NAO_ENCONTRADO)
     const tarefa = TAREFA_DA_FERRAMENTA[ferramenta]
     // O reenvio da chave que esta pessoa já teve aceita devolve a mesma execução, mesmo que o material tenha saído do alcance depois do `202`: o pedido existe, e quem decide o que ele vira é a execução.
     const reenvio = (await new ExecucaoDaSessaoRepository(this.banco).daChave(chaveEnvio))?.tarefa === tarefa
     // Antes do `202`: sem material da série (o único venceu, ou ainda está `processando`), não há execução, consumo nem chamada ao modelo (RF8).
     if (!reenvio && !(await this.trechos.existeMaterialDaSerie({ serieId: daTurma.serieId, disciplinaId: parametros.disciplinaId }))) throw new DomainException(ErrorCode.SEM_MATERIAL_DA_SERIE)
+    const naConversa = await this.#conversaDoCartao(conversaId)
```

```mutacao
arquivo: apps/api/src/artefato/ferramentas.service.ts
teste: apps/api/src/artefato/cartao-na-conversa.int.test.ts › a rubrica com conversaId grava a linha dela
-    const naConversa = await this.#conversaDoCartao(conversaId)
     const parametros: ParametrosDaRubrica = { ...resto, turmaId: resto.turmaId.toLowerCase(), disciplinaId: resto.disciplinaId.toLowerCase() }
+    const naConversa = {}
```

```mutacao
arquivo: apps/api/src/artefato/ferramentas.service.ts
teste: apps/api/src/artefato/cartao-na-conversa.int.test.ts › a conversa é conferida antes da turma e do material
-    const naConversa = await this.#conversaDoCartao(conversaId)
     const parametros: ParametrosDaRubrica = { ...resto, turmaId: resto.turmaId.toLowerCase(), disciplinaId: resto.disciplinaId.toLowerCase() }
     const daTurma = await new TurmaDoProfessorRepository(this.banco).turmaComDisciplina(parametros.turmaId, parametros.disciplinaId)
     if (daTurma === undefined) throw new DomainException(ErrorCode.NAO_ENCONTRADO)
     if (enunciadoPedeJuizo(parametros.enunciado)) throw new DomainException(ErrorCode.JULGAMENTO_DE_TEXTO_DE_ALUNO)
+    const naConversa = await this.#conversaDoCartao(conversaId)
```

```mutacao
arquivo: apps/api/src/artefato/ferramentas.service.ts
teste: apps/api/src/artefato/cartao-na-conversa.int.test.ts › a atividade e o plano com conversaId gravam o artefato
-    return this.agendador.agendar({ comando: tarefa, chaveEnvio, entradaDaExecucao: { tarefa, parametros, ...naConversa } })
+    return this.agendador.agendar({ comando: tarefa, chaveEnvio, entradaDaExecucao: { tarefa, parametros } })
```

```mutacao
arquivo: apps/api/src/artefato/ferramentas.service.ts
teste: apps/api/src/artefato/cartao-na-conversa.int.test.ts › a rubrica com conversaId grava a linha dela
-    return this.agendador.agendar({ comando: 'gerar_rubrica', chaveEnvio, entradaDaExecucao: { tarefa: 'gerar_rubrica', parametros, ...naConversa } })
+    return this.agendador.agendar({ comando: 'gerar_rubrica', chaveEnvio, entradaDaExecucao: { tarefa: 'gerar_rubrica', parametros } })
```

```mutacao
arquivo: apps/api/src/artefato/ferramentas.service.ts
teste: apps/api/src/artefato/cartao-na-conversa.int.test.ts › o cartão sem conversaId grava só o artefato
-    if (conversaId === undefined) return {}
```

```mutacao
arquivo: apps/api/src/artefato/ferramentas.service.ts
teste: apps/api/src/artefato/cartao-na-conversa.int.test.ts › a atividade e o plano com conversaId gravam o artefato
-    const indicada = conversaId.toLowerCase()
+    const indicada = conversaId
```

```mutacao
arquivo: apps/api/src/artefato/ferramentas.service.ts
teste: apps/api/src/artefato/cartao-na-conversa.int.test.ts › gerar na conversa de outra pessoa
-    await exigirDoAnoEmCurso(new ConversaRepository(this.banco), indicada)
```

```mutacao
arquivo: apps/api/src/artefato/ferramentas.service.ts
teste: apps/api/src/artefato/cartao-na-conversa.int.test.ts › a atividade e o plano com conversaId gravam o artefato
-    return { conversaId: indicada }
+    return {}
```

```mutacao
arquivo: apps/api/src/assistente/conversa-do-ano.ts
teste: apps/api/src/artefato/cartao-na-conversa.int.test.ts › gerar na conversa apagada
-  if (conversa === undefined) throw new DomainException(ErrorCode.NAO_ENCONTRADO)
-  if (conversa.anoLetivoId !== currentContext()?.anoLetivoId) throw new DomainException(ErrorCode.CONVERSA_DE_ANO_ENCERRADO)
+  if (conversa?.anoLetivoId !== currentContext()?.anoLetivoId) throw new DomainException(ErrorCode.CONVERSA_DE_ANO_ENCERRADO)
```

```mutacao
arquivo: apps/api/src/assistente/conversa-do-ano.ts
teste: apps/api/src/artefato/cartao-na-conversa.int.test.ts › a conversa de outra pessoa de ano encerrado
-  if (conversa.anoLetivoId !== currentContext()?.anoLetivoId) throw new DomainException(ErrorCode.CONVERSA_DE_ANO_ENCERRADO)
```

```mutacao
arquivo: apps/api/src/assistente/artefato-na-conversa.ts
teste: apps/api/src/artefato/cartao-na-conversa.int.test.ts › apagar × concluir o cartão
-  const conversa = await conversas.propria(conversaId, { trava: 'no key update' })
+  const conversa = await conversas.propria(conversaId)
```

```mutacao
arquivo: apps/api/src/assistente/artefato-na-conversa.ts
teste: apps/api/src/artefato/cartao-na-conversa.int.test.ts › concluir × concluir
-  const conversa = await conversas.propria(conversaId, { trava: 'no key update' })
+  const conversa = await conversas.propria(conversaId, { trava: 'share' })
```

```mutacao
arquivo: apps/api/src/assistente/artefato-na-conversa.ts
teste: apps/api/src/artefato/cartao-na-conversa.int.test.ts › a conversa que muda de ano
-  if (conversa?.anoLetivoId !== requireAnoEmCurso()) return
+  if (conversa === undefined) return
```

```mutacao
arquivo: apps/api/src/assistente/artefato-na-conversa.ts
teste: apps/api/src/artefato/cartao-na-conversa.int.test.ts › apagar × concluir o cartão
-  if (conversa?.anoLetivoId !== requireAnoEmCurso()) return
+  if (conversa !== undefined && conversa.anoLetivoId !== requireAnoEmCurso()) return
```

```mutacao
arquivo: apps/api/src/assistente/artefato-na-conversa.ts
teste: apps/api/src/artefato/cartao-na-conversa.int.test.ts › a atividade e o plano com conversaId gravam o artefato
-  await conversas.saveDoAgente(conversaId, execucaoId, { tipo: 'artefato_gerado', ...gerado })
```

```mutacao
arquivo: apps/api/src/artefato/ferramentas.command.ts
teste: apps/api/src/artefato/cartao-na-conversa.int.test.ts › a atividade e o plano com conversaId gravam o artefato
-  return { parametros, conversaId, contexto: contextoDaTarefa(turma), entregues }
+  return { parametros, conversaId: undefined, contexto: contextoDaTarefa(turma), entregues }
```

```mutacao
arquivo: apps/api/src/artefato/ferramentas.command.ts
teste: apps/api/src/artefato/cartao-na-conversa.int.test.ts › a atividade e o plano com conversaId gravam o artefato
-  await anotarNaConversa(tx, conversaId, execucaoId, { artefatoId, ferramenta, titulo: gravado.titulo })
```

```mutacao
arquivo: apps/api/src/artefato/ferramentas.command.ts
teste: apps/api/src/artefato/cartao-na-conversa.int.test.ts › a atividade e o plano com conversaId gravam o artefato
-    return saveArtefato('atividade_objetiva', saida, lido, tx, execucaoId, this.#metricas)
+    return saveArtefato('plano_de_aula', saida, lido, tx, execucaoId, this.#metricas)
```

```mutacao
arquivo: apps/api/src/artefato/ferramentas.command.ts
teste: apps/api/src/artefato/cartao-na-conversa.int.test.ts › a atividade e o plano com conversaId gravam o artefato
-    return saveArtefato('plano_de_aula', saida, lido, tx, execucaoId, this.#metricas)
+    return saveArtefato('atividade_objetiva', saida, lido, tx, execucaoId, this.#metricas)
```

```mutacao
arquivo: apps/api/src/artefato/rubrica.command.ts
teste: apps/api/src/artefato/cartao-na-conversa.int.test.ts › a rubrica com conversaId grava a linha dela
-      lido: { parametros, conversaId, disciplina: turma.disciplina, entregues },
+      lido: { parametros, conversaId: undefined, disciplina: turma.disciplina, entregues },
```

```mutacao
arquivo: apps/api/src/artefato/rubrica.command.ts
teste: apps/api/src/artefato/cartao-na-conversa.int.test.ts › a rubrica com conversaId grava a linha dela
-    await anotarNaConversa(tx, conversaId, execucaoId, { artefatoId, ferramenta: 'rubrica', titulo: conteudo.data.titulo })
```

```mutacao
arquivo: apps/api/src/artefato/rubrica.command.ts
teste: apps/api/src/artefato/cartao-na-conversa.int.test.ts › a conclusão que se desfaz
-    await anotarNaConversa(tx, conversaId, execucaoId, { artefatoId, ferramenta: 'rubrica', titulo: conteudo.data.titulo })
+    await anotarNaConversa(this.banco as never, conversaId, execucaoId, { artefatoId, ferramenta: 'rubrica', titulo: conteudo.data.titulo })
```

```mutacao
arquivo: apps/api/src/assistente/assistente.service.ts
teste: apps/api/src/artefato/cartao-na-conversa.int.test.ts › com o vínculo de uma turma encerrado e o de outra aberto
-  return mensagens.map((mensagem) => (mensagem.tipo === 'artefato_gerado' ? { ...mensagem, artefatoId: alcancados.has(mensagem.artefatoId) ? mensagem.artefatoId : null } : mensagem))
+  return mensagens
```

```mutacao
arquivo: apps/api/src/assistente/assistente.service.ts
teste: apps/api/src/artefato/cartao-na-conversa.int.test.ts › sem ano em curso, a conversa com artefato abre
-  const alcancados = gerados.length === 0 || !hasAnoEmCurso() ? new Set<string>() : await new ArtefatoRepository(banco).alcancados(gerados)
+  const alcancados = gerados.length === 0 ? new Set<string>() : await new ArtefatoRepository(banco).alcancados(gerados)
```

```mutacao
arquivo: apps/api/src/artefato/artefato.repository.ts
teste: apps/api/src/artefato/cartao-na-conversa.int.test.ts › com o vínculo de uma turma encerrado e o de outra aberto
-      .where(and(this.#noAlcance(), inArray(artefato.id, [...ids])))
+      .where(inArray(artefato.id, [...ids]))
```

```mutacao
arquivo: apps/api/src/artefato/artefato.repository.ts
teste: apps/api/src/artefato/cartao-na-conversa.int.test.ts › com o vínculo de uma turma encerrado e o de outra aberto
-      .where(and(this.#noAlcance(), inArray(artefato.id, [...ids])))
+      .where(this.#noAlcance())
```

```mutacao
arquivo: apps/api/src/assistente/conversa.repository.ts
teste: apps/api/src/artefato/cartao-na-conversa.int.test.ts › o envio depois de gerar leva ao modelo as oito falas
-          soFalas ? sql`${mensagemAgente.conteudo} ->> 'tipo' <> 'artefato_gerado'` : undefined,
```

```mutacao
arquivo: apps/api/src/assistente/proposta.command.ts
teste: apps/api/src/artefato/cartao-na-conversa.int.test.ts › o envio depois de gerar leva ao modelo as oito falas
-    const turnosAnteriores = (await conversa.anteriores(pergunta.threadId, pergunta.id, TURNOS_ANTERIORES_NA_CONVERSA, { soFalas: true })).reverse().map(turnoAnterior)
+    const turnosAnteriores = (await conversa.anteriores(pergunta.threadId, pergunta.id, TURNOS_ANTERIORES_NA_CONVERSA)).reverse().map(turnoAnterior)
```

```mutacao
arquivo: packages/shared/src/time/execucao.ts
teste: apps/api/src/artefato/cartao-na-conversa.int.test.ts › a atividade e o plano com conversaId gravam o artefato
-  z.strictObject({ tarefa: z.literal('gerar_atividade_objetiva'), parametros: parametrosDeFerramentaSchema, conversaId: z.uuid().optional() }),
+  z.strictObject({ tarefa: z.literal('gerar_atividade_objetiva'), parametros: parametrosDeFerramentaSchema }),
```

```mutacao
arquivo: packages/shared/src/time/execucao.ts
teste: apps/api/src/artefato/cartao-na-conversa.int.test.ts › a atividade e o plano com conversaId gravam o artefato
-  z.strictObject({ tarefa: z.literal('gerar_plano_de_aula'), parametros: parametrosDeFerramentaSchema, conversaId: z.uuid().optional() }),
+  z.strictObject({ tarefa: z.literal('gerar_plano_de_aula'), parametros: parametrosDeFerramentaSchema }),
```

```mutacao
arquivo: packages/shared/src/time/execucao.ts
teste: apps/api/src/artefato/cartao-na-conversa.int.test.ts › a rubrica com conversaId grava a linha dela
-  z.strictObject({ tarefa: z.literal('gerar_rubrica'), parametros: parametrosDaRubricaSchema, conversaId: z.uuid().optional() }),
+  z.strictObject({ tarefa: z.literal('gerar_rubrica'), parametros: parametrosDaRubricaSchema }),
```

```mutacao
arquivo: packages/shared/src/assistente/conversa.ts
teste: apps/api/src/artefato/cartao-na-conversa.int.test.ts › com o vínculo de uma turma encerrado e o de outra aberto
-  z.strictObject({ ...camposDaMensagem, ...artefatoGeradoSchema.shape, autor: z.literal('agente'), artefatoId: z.uuid().nullable() }),
+  z.strictObject({ ...camposDaMensagem, ...artefatoGeradoSchema.shape, autor: z.literal('agente') }),
```

```mutacao
arquivo: packages/shared/src/assistente/conversa.ts
teste: apps/api/src/artefato/cartao-na-conversa.int.test.ts › a rubrica com conversaId grava a linha dela
-  ferramenta: z.enum([...FERRAMENTAS_GERADORAS, 'rubrica']),
+  ferramenta: z.enum(FERRAMENTAS_GERADORAS),
```

```mutacao
arquivo: packages/shared/src/assistente/conversa.ts
teste: packages/shared/src/assistente/assistente.test.ts › o `artefato_gerado` se grava e se lê
-export const conteudoDoTurnoDoAgenteSchema = z.discriminatedUnion('tipo', [textoDoAgenteSchema, propostaDoAgenteSchema])
+export const conteudoDoTurnoDoAgenteSchema = z.discriminatedUnion('tipo', [textoDoAgenteSchema, propostaDoAgenteSchema, artefatoGeradoSchema])
```

```mutacao
arquivo: packages/shared/src/assistente/conversa.ts
teste: apps/api/src/artefato/cartao-na-conversa.int.test.ts › as duas leituras devolvem artefatoId
-export const conteudoDaMensagemDoAgenteSchema = z.discriminatedUnion('tipo', [textoDoAgenteSchema, propostaDoAgenteSchema, artefatoGeradoSchema])
+export const conteudoDaMensagemDoAgenteSchema = z.discriminatedUnion('tipo', [textoDoAgenteSchema, propostaDoAgenteSchema])
```

```mutacao
arquivo: packages/shared/src/assistente/artefato.ts
teste: apps/api/src/artefato/cartao-na-conversa.int.test.ts › a atividade e o plano com conversaId gravam o artefato
-export const gerarComFerramentaRequestSchema = parametrosDeFerramentaSchema.safeExtend({ chaveEnvio: idempotencyKeySchema, conversaId: z.uuid().optional() })
+export const gerarComFerramentaRequestSchema = parametrosDeFerramentaSchema.safeExtend({ chaveEnvio: idempotencyKeySchema })
```

```mutacao
arquivo: packages/shared/src/assistente/rubrica.ts
teste: apps/api/src/artefato/cartao-na-conversa.int.test.ts › a rubrica com conversaId grava a linha dela
-export const gerarRubricaRequestSchema = parametrosDaRubricaSchema.safeExtend({ chaveEnvio: idempotencyKeySchema, conversaId: z.uuid().optional() })
+export const gerarRubricaRequestSchema = parametrosDaRubricaSchema.safeExtend({ chaveEnvio: idempotencyKeySchema })
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/Conversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › sem link e sem texto de proposta
-                  <AIText texto={`Criado em Criados: ${mensagem.titulo}`} citacoes={[]} materiais={titulos} />
+                  <AIText texto={`Criado em Criados: ${mensagem.ferramenta}`} citacoes={[]} materiais={titulos} />
```

```mutacao
arquivo: docs/runbook.md
teste: apps/api/test/volta-da-f7.int.test.ts › a lista conta por escola
-  update mensagem_agente set conteudo = jsonb_build_object('tipo', 'texto', 'texto', 'Aqui foi criado um material, que está em Criados.', 'citacoes', '[]'::jsonb)
-   where conteudo ->> 'tipo' = 'artefato_gerado';
```

```mutacao
arquivo: docs/runbook.md
teste: apps/api/test/volta-da-f7.int.test.ts › a lista conta por escola
-  update execucao_agente set entrada = entrada - 'conversaId' where entrada ? 'conversaId';
```

```mutacao
arquivo: docs/runbook.md
teste: apps/api/test/volta-da-f7.int.test.ts › a lista conta por escola
-  union all
-  select 1 from mensagem_agente where conteudo ->> 'tipo' = 'artefato_gerado'
```

```mutacao
arquivo: docs/runbook.md
teste: apps/api/test/volta-da-f7.int.test.ts › a lista conta por escola
-  union all
-  select 1 from execucao_agente where entrada ? 'conversaId'
```

```mutacao
arquivo: apps/api/src/assistente/assistente.service.ts
teste: apps/api/src/artefato/cartao-na-conversa.int.test.ts › com o vínculo de uma turma encerrado e o de outra aberto
-  const gerados = mensagens.flatMap((mensagem) => (mensagem.tipo === 'artefato_gerado' ? [mensagem.artefatoId] : []))
+  const gerados: string[] = []
```

```mutacao
arquivo: apps/api/src/assistente/assistente.service.ts
teste: apps/api/src/assistente/assistente.int.test.ts › a conversa é paginada para trás, da mais antiga para a mais nova
-  return { mensagens: await paraATela(banco, pagina.reverse()), ...(anterior === undefined ? {} : { anterior }) }
+  return { mensagens: await paraATela(banco, pagina.reverse()), ...{} }
```

```mutacao
arquivo: apps/api/src/assistente/assistente.service.ts
teste: apps/api/src/artefato/cartao-na-conversa.int.test.ts › as duas leituras devolvem artefatoId
-    const pagina = conversaId === undefined ? { mensagens: [] } : await paginaDeMensagens(this.banco, conversaId, antes, limite)
+    const pagina: { mensagens: unknown[] } = { mensagens: [] }
```

```mutacao
arquivo: apps/api/src/assistente/conversa.repository.ts
teste: apps/api/src/assistente/assistente.int.test.ts › os turnos que vão ao modelo são só os da conversa indicada
-          eq(mensagemAgente.threadId, daPessoa),
```

```mutacao
arquivo: apps/api/src/assistente/conversa.repository.ts
teste: apps/api/src/assistente/assistente.int.test.ts › a conversa é paginada para trás, da mais antiga para a mais nova
-          antes === undefined ? undefined : lt(mensagemAgente.id, antes),
```

```mutacao
arquivo: apps/api/src/assistente/proposta.command.ts
teste: apps/api/src/artefato/cartao-na-conversa.int.test.ts › o envio depois de gerar leva ao modelo as oito falas
-  const texto = mensagem.autor === 'usuario' ? conteudoDaMensagemDoUsuarioSchema.parse(mensagem.conteudo).texto : conteudoDoTurnoDoAgenteSchema.parse(mensagem.conteudo).texto
+  const texto = conteudoDaMensagemDoUsuarioSchema.parse(mensagem.conteudo).texto
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/Conversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › sem link e sem texto de proposta
-            if (mensagem.tipo === 'artefato_gerado')
+            if (mensagem.tipo === 'artefato_gerado') return null
+            if (false)
```

```mutacao
arquivo: packages/shared/src/assistente/conversa.ts
teste: packages/shared/src/assistente/assistente.test.ts › o `artefato_gerado` fora da forma não é lido
-  artefatoId: z.uuid(),
+  artefatoId: z.string(),
```

```mutacao
arquivo: packages/shared/src/assistente/conversa.ts
teste: packages/shared/src/assistente/assistente.test.ts › o `artefato_gerado` fora da forma não é lido
   ferramenta: z.enum([...FERRAMENTAS_GERADORAS, 'rubrica']),
-  titulo: z.string().min(1),
+  titulo: z.string(),
```

```mutacao
arquivo: packages/shared/src/assistente/conversa.ts
teste: apps/api/src/artefato/cartao-na-conversa.int.test.ts › o título que a troca de nome alonga
   ferramenta: z.enum([...FERRAMENTAS_GERADORAS, 'rubrica']),
-  titulo: z.string().min(1),
+  titulo: z.string().min(1).max(160),
```

```mutacao
arquivo: apps/api/src/assistente/assistente.service.ts
teste: apps/api/src/artefato/cartao-na-conversa.int.test.ts › sem ano em curso, a conversa com artefato abre
-const hasAnoEmCurso = (): boolean => typeof currentContext()?.anoLetivoId === 'string'
+const hasAnoEmCurso = (): boolean => true
```

```mutacao
arquivo: packages/shared/src/assistente/artefato.ts
teste: apps/api/src/artefato/cartao-na-conversa.int.test.ts › o `conversaId` que não é um id
-export const gerarComFerramentaRequestSchema = parametrosDeFerramentaSchema.safeExtend({ chaveEnvio: idempotencyKeySchema, conversaId: z.uuid().optional() })
+export const gerarComFerramentaRequestSchema = parametrosDeFerramentaSchema.safeExtend({ chaveEnvio: idempotencyKeySchema, conversaId: z.string().optional() })
```

```mutacao
arquivo: packages/shared/src/assistente/rubrica.ts
teste: apps/api/src/artefato/cartao-na-conversa.int.test.ts › o `conversaId` que não é um id
-export const gerarRubricaRequestSchema = parametrosDaRubricaSchema.safeExtend({ chaveEnvio: idempotencyKeySchema, conversaId: z.uuid().optional() })
+export const gerarRubricaRequestSchema = parametrosDaRubricaSchema.safeExtend({ chaveEnvio: idempotencyKeySchema, conversaId: z.string().optional() })
```

## Recomendações sem aplicar

|Revisor e rodada|Recomendação|Destino ou motivo|
|---|---|---|
|`privacy-guardian` 1ª|`artefato.conteudo.titulo` (160), `proposta.parametros.tema` (300) e o texto do professor (2000) também são `jsonb` trocado sem corte e lido com teto|`TODO.md`, seção "LGPD e conformidade": defeito anterior a esta tarefa, que o item 1 da ordem não resolve junto (ele tirou o teto só do título da linha `artefato_gerado`)|
|`conformidade-reviewer` 1ª|Quando a linha ganhar o link, dizer que o material é um rascunho para o professor revisar (`Conversa.tsx`)|Tarefa 14.0|
|`test-engineer` 1ª e `infra-guardian` 1ª|Revisores em paralelo no mesmo ambiente de teste geram falha falsa; um ambiente por revisor ou uma trava|Retro da F7: é do processo, não desta tarefa|
|`privacy-guardian` 2ª e `revisor-geral` 2ª|O item do `TODO.md` sobre textos em `jsonb` não cita o texto da resposta (8000) nem o da proposta (1000), nem que a linha recusada derruba a página; resolver antes da primeira eliminação em escola real|`TODO.md`: o item foi completado|
|`revisor-geral` 2ª e `infra-guardian` 3ª|Levar ao `docs/runbook.md` a ordem de subida da Tech Spec §7c|Tarefa 14.0, subtarefa 14.2, anotado no `14_task.md`|
|`conformidade-reviewer` 2ª|Anotar no `14_task.md` o aviso de rascunho|Tarefa 14.0, subtarefa 14.3, anotado no `14_task.md`|
|`tenancy-guardian` 2ª|Comentar que o artefato da escola B já é barrado por ano e vínculo, e não prova a cláusula `escolaId` sozinha|`TODO.md`|
|`test-engineer` 2ª|Repetir com a rubrica o caso da mesma chave depois de apagar ou virar o ano|Recusada: a ordem da conferência na rota da rubrica já é provada em "a conversa é conferida antes da turma e do material", como o próprio revisor diz|
|`test-engineer` 2ª e `infra-guardian` 3ª|A colisão entre revisores na mesma pilha de teste se repetiu; uma trava por pilha|Retro da F7, já nesta tabela|
|`revisor-geral` 1ª da 1.0, adiada para a 4.0|Uma constante só para o limite de 160 do título de artefato|A cópia que `conversa.ts` declarava saiu com o teto da leitura (ordem da rodada 1, item 1); o 160 da troca de nome, do conteúdo do artefato e do banco é anterior e segue. Item fechado no `TODO.md`|

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-12-23 01:21:46 | 2026-12-23 01:22:42 | `tenancy-guardian` | 1 | APROVADO | a89dc1e8cb73a0a8e |
| 2026-12-23 01:21:50 | 2026-12-23 01:23:15 | `privacy-guardian` | 1 | REPROVADO | aedb997b14f5df68d |
| 2026-12-23 01:22:06 | 2026-12-23 01:25:24 | `revisor-geral` | 1 | REPROVADO | abf182dcaef49a16a |
| 2026-12-23 01:22:02 | 2026-12-23 01:26:02 | `test-engineer` | 1 | APROVADO | a95a47a71a44500e5 |
| 2026-12-23 01:21:58 | 2026-12-23 01:27:46 | `conformidade-reviewer` | 1 | APROVADO | ae01db52d27478ffb |
| 2026-12-23 01:21:54 | 2026-12-23 01:30:59 | `infra-guardian` | 1 | APROVADO | a99436756e16b9d5b |
| 2026-12-23 01:36:52 | 2026-12-23 01:36:55 | `infra-guardian` | 2 | APROVADO | a99436756e16b9d5b |
| 2026-12-23 02:26:08 | 2026-12-23 02:26:33 | `tenancy-guardian` | 2 | APROVADO | ab1abd62340bf2681 |
| 2026-12-23 02:26:27 | 2026-12-23 02:26:57 | `conformidade-reviewer` | 2 | APROVADO | a36879c89e56bfa58 |
| 2026-12-23 02:26:17 | 2026-12-23 02:27:06 | `privacy-guardian` | 2 | APROVADO | ae45e227e90070464 |
| 2026-12-23 02:26:40 | 2026-12-23 02:27:18 | `revisor-geral` | 2 | APROVADO | afdcc456342f0c5b5 |
| 2026-12-23 02:26:22 | 2026-12-23 02:27:49 | `infra-guardian` | 3 | APROVADO | ad4f555d3a4b4c560 |
| 2026-12-23 02:26:32 | 2026-12-23 02:28:57 | `test-engineer` | 2 | APROVADO | ab4f46035f7cf0766 |
