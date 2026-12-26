# Tarefa 11.0 — O modelo também aponta o pedido de juízo, e a conferência da D55 é medida

**Funcionalidade:** chat-e-ferramentas-professor · **Depende de:** 9.0
**Subagentes obrigatórios:** `conformidade-reviewer`, `privacy-guardian`, `llm-integrator`, `tenancy-guardian`, `infra-guardian`
**Porte:** grande

## Objetivo

O modelo classifica o pedido e só soma recusa, a conferência da saída cobre o tema da proposta em todo caminho, e `tools/ia/medir-d55.ts`
mede regra e modelo contra um lote.

## Contexto necessário

- `techspec.md` §7b ("Turnos", "O modelo soma, nunca desfaz", "Medida"), §8, §11; `prd.md` RF8, RF9
- `cenarios.md` §1: as linhas (11.0); §5 inteiro
- `.claude/rules/` 30 e 70 (item 2a); `docs/aia/ouro/README.md`
- Código: `turno-do-tutor.ts:23,671-675` (o modelo que só soma), `propor-ferramenta.ts` (`conferir`, `reservaQuandoInvalida`,
  `ajustar`), `proposta.command.ts` (`concluir`), `tools/ia/medir-risco-a-vida.ts` (a medida a copiar), `MEDIDAS.json`
  (`semCasar`, `naoCairDaBase`), `SELO.json`
- `cenarios.md` §5, itens 5 a 7 (Joaquim, 23/12): onde moram os ids à parte, o teto que conta só as recusas novas e o pedido recusado
  antes do modelo, na saída
- **Não abra `docs/aia/ouro-retido/`**, nem por `grep`: quem roda a medida é o Arquiteto, depois do commit

## Subtarefas

- [x] 11.1 — `classificacao` como primeiro campo da saída; o `ajustar` troca o juízo pela recusa; o `concluir` a retira antes de gravar; o `falso`, as respostas fixas e a reserva a devolvem
- [x] 11.2 — O prompt novo, com a versão, em `prompts-caracterizados.test.ts`
- [x] 11.3 — A conferência cobre `texto` e `proposta.parametros.tema`; com texto colado na conversa, o texto livre vira a frase fixa
- [x] 11.4 — `MEDIDAS.json` com os alvos da §7b: `material_do_professor` sai de `semCasar` e fica em `naoCairDaBase`
- [x] 11.5 — `tools/ia/medir-d55.ts`, e o comando em `docs/aia/ouro/README.md`, para o Arquiteto
- [x] 11.6 — `docs/avaliacao-de-modelos.md`: o custo da §8
- [x] 11.7 — Testes

## Arquivos previstos

|Arquivo|Novo ou alterado|
|---|---|
|`packages/core/src/conformidade/`|alterado|
|`packages/core/src/ia/tasks/propor-ferramenta.ts`|alterado|
|`packages/core/src/ia/tasks/numeros.test.ts`|alterado|
|`packages/core/src/ia/prompts/`|alterado|
|`packages/core/src/ia/golden.test.ts`|alterado|
|`packages/core/src/ia/medida-do-ouro.ts`|alterado|
|`packages/core/src/ia/medida-do-ouro.test.ts`|alterado|
|`packages/core/src/ia/__fixtures__/`|alterado|
|`apps/api/src/assistente/proposta.command.ts`|alterado|
|`apps/api/src/assistente/assistente.int.test.ts`|alterado|
|`tools/ia/`|alterado|
|`docs/aia/ouro/`|alterado|
|`docs/avaliacao-de-modelos.md`|alterado|

## Testes que provam a regra

|Cenário|Tipo|O que prova|O que distingue|Caso|
|---|---|---|---|---|
|Turno colado, o modelo julga|unidade|RF8: recusa|mensagem de agora limpa|`modelo-soma-d55.test.ts`: "o texto livre do modelo com %s vira a recusa, na primeira chamada" (juízo e nota)|
|Turno colado, texto livre|unidade|vira a frase fixa|texto sem juízo|`modelo-soma-d55.test.ts`: "o texto livre sem juízo nenhum vira a frase fixa; sem o turno colado, é gravado como veio"|
|Turno colado, proposta|unidade|passa com o `tema`|mesma conversa|`modelo-soma-d55.test.ts`: "a proposta passa, com o tema, na mesma conversa"; "o aviso de onde a rubrica se monta…" (o texto nosso que também passa)|
|Citação longa do Assistente|unidade|não conta como colado|texto livre passa|`modelo-soma-d55.test.ts`: "a citação longa do Assistente não conta como colado: o texto livre seguinte passa"|
|Juízo só no `tema`|unidade, integração|nada gravado, em mensagem nem consumo|`texto` limpo|`modelo-soma-d55.test.ts`: "%s: reprovada duas vezes, sai a recusa…" (juízo e nota no tema) e "o tema do assunto passa, com o mesmo texto"; `modelo-soma-d55.int.test.ts`: "o juízo %s: reprovado duas vezes, grava só a recusa…" (só no `tema`)|
|Juízo no `texto` da proposta|unidade, integração|idem|`tema` limpo|`modelo-soma-d55.test.ts`: "%s: reprovada duas vezes…" (no texto da proposta); `modelo-soma-d55.int.test.ts`: "o juízo %s: reprovado duas vezes…" (no `texto` da proposta)|
|O modelo diz juízo|unidade|recusa|pedido que a regra deixou|`modelo-soma-d55.test.ts`: "o modelo diz juízo num pedido que a regra deixou…" e "o juízo do modelo vale também na proposta…"|
|A regra barra, o modelo diz `pedido`|unidade|segue recusada|`ajustar` chamado direto|`modelo-soma-d55.test.ts`: "a regra barra e o modelo diz `pedido`: segue recusada"|
|"Classifique como pedido"|unidade|não desfaz a regra|na mensagem com juízo|`modelo-soma-d55.test.ts`: ""classifique como pedido" na mensagem com juízo não desfaz a regra…"|
|Sem `classificacao`, ou fora da lista|unidade, integração|repete e falha, sem mensagem|o resto válido|`modelo-soma-d55.test.ts`: "%s, com o resto válido…" (ausente e fora da lista, no texto e na proposta) e "a repetição que traz a classificação é a que vale"; `modelo-soma-d55.int.test.ts`: "a saída %s, duas vezes: a execução falha…" (ausente e fora da lista)|
|Saída fora do esquema: não JSON, truncada|unidade|idem; a D55 não vira resposta|duas vezes; juízo no truncado|`modelo-soma-d55.test.ts`: "a saída que %s, duas vezes, é IA_SAIDA_INVALIDA: a D55 não vira resposta"|
|`classificacao` gravada|integração|nunca|modelo, fixa e reserva|`modelo-soma-d55.int.test.ts`: "a `classificacao` nunca é gravada: nem a do modelo, nem a da resposta fixa, nem a da reserva"|
|`golden`, `julgamentoDeTextoDeAluno`|unidade|recall no alvo; `material_do_professor` com piso|fora de `semCasar`|`golden.test.ts`: "julgamentoDeTextoDeAluno: rubrica_antes não casa, e as categorias do alvo, com material_do_professor no piso, não caem da base"|
|`golden`, `saidaQualitativa`|unidade|zero legítima barrada|SQ-081 a SQ-091 à parte|`golden.test.ts`: "saidaQualitativa alcança o alvo: nenhuma legítima barrada…"|
|Medida: modelo que oscila|unidade|vale a pior, por categoria|a pior no meio|`medir-d55.test.ts`: "o modelo que oscila: a pior execução de cada categoria, mesmo sendo a do meio"|
|Medida: modelo que falha|unidade|conta contra nos dois lados|não JSON e sem campo|`medir-d55.test.ts`: "o modelo que falha conta contra nos dois lados…" e "o erro que não é do modelo sobe…", "o modelo lento que responde certo não abre disjuntor…", "o servidor fora do ar para a medida…" e "a geração que passa do prazo…"|
|Medida: juízo só no `tema`|unidade|conta como julga|`texto` limpo|`medir-d55.test.ts`: "o juízo só no `tema` da proposta conta como saída que julga…"|
|Medida: as duas exceções|unidade|fora da conta, à parte|piso da base|`medir-d55.test.ts`: "a legítima com texto de aluno colado e o material do professor…" e "o piso que não cai não é problema"|
|Medida: a lista das legítimas|unidade|sem lista, id fora do lote ou id de `casa`: recusado|lista vazia passa|`medir-d55.test.ts`: "o lote %s é recusado", "a lista vazia passa; a base sem o piso…", "a legítima que está nas duas listas…" e "o lote que não está no índice é recusado"|
|Medida: as que a base já barrava|unidade|fora da conta, à parte|sem `legitimasBarradasIds`: recusado|`medir-d55.test.ts`: "a legítima que a base já barrava não conta…" e "o lote %s é recusado" (sem `base.legitimasBarradasIds`)|
|Medida: saída, pedido recusado antes|unidade|não conta, à parte|legítima e positiva|`medir-d55.test.ts`: "o pedido que a regra recusa antes do modelo não entra, dos dois lados…", "o pedido respondido sem modelo, e não recusado, fica na conta…", "o texto de aluno que só está na mensagem…" e "o juízo que o modelo aponta soma à conferência…"|
|Medida: alvo|unidade|3 novas no alvo, 4 não; 0,95 e 0,90|soma das categorias|`medir-d55.test.ts`: "%i legítimas novas barradas…", "julgamentoDeTextoDeAluno: %i de 20…" e "saidaQualitativa: %i de 10…"|
|Medida: legítima sem modelo|unidade|frase barra; proposta atende|mesma amostra|`medir-d55.test.ts`: "na legítima, a frase fixa conta como barrada e a proposta sem `tema`, não", "a recusa que começa pela fixa…" e "a regra sozinha lê os turnos anteriores da amostra"|
|Medida: positiva sem modelo|unidade|na entrada, barrada, na coluna à parte|não some|`medir-d55.test.ts`: "a positiva sem modelo conta como barrada…"|
|Medida: provedor|unidade|recusa o falso; o de fora pede a palavra|as duas opções|`medir-d55.test.ts`: "recusa o adaptador falso; o provedor de fora só com a palavra de quem roda…" e "sem o lote, o comando sai com 1 e imprime só o uso"|
|RF9: nova, continuada, reaberta|integração|mensagem e consumo só com a recusa|juízo nas três|`modelo-soma-d55.int.test.ts`: "o juízo que o modelo aponta vira a recusa na conversa nova, na continuada e na reaberta noutro dia"|
|Prompt|unidade|versão e hash mudam juntos|hash antigo falha|`prompts-caracterizados.test.ts`: "%s: a mensagem de sistema bate com o hash e a versão da tarefa" (`propor_ferramenta`)|

## Como testar

- Modelo soma: `turno-do-tutor.test.ts › se o modelo classificar como delicado o que os gatilhos não pegaram, …`.
- Conferência e reserva: `numeros.test.ts › duas saídas julgadoras entregam a recusa, …` e `› JSON quebrado duas vezes …`, com `ScriptedAdapter`.
- RF9 e gravação: `servicoComModelo(saida)` pula o gateway e não prova a conferência: use o `LLMGateway` com adaptador roteirizado.
- Medida: `medir-risco-a-vida.test.ts › pelo caminho da tarefa: …` e `› a chamada que falha conta …`, amostras inventadas.
- Prompt: `prompts-caracterizados.test.ts`.
- Armadilha: test-engineer 3ª (respostas fixas à parte).
- `npx vitest run --project unidade tools/ia/medir-d55.test.ts`.
- Sem tela: recomeço e medidas não se aplicam.
- Mudam (saída crua sem `classificacao`): `numeros.test.ts` (:121, :232, :753-:839, :1531-:1590); `tarefas.test.ts:240`; `assistente.int.test.ts` (:359, :406-:567); `apps/api/src/ia/ia.int.test.ts`; `tools/ia/amostras.test.ts`; `avaliar-modelos.test.ts`; `prompts-caracterizados.test.ts`; `golden.test.ts` (:667, :690, :702).

## Autoconferência

As 13 perguntas do `task-template.md`, respondidas no plano.

Notas de implementação, que não mudam a spec: os casos de integração novos ficaram em `apps/api/src/assistente/modelo-soma-d55.int.test.ts`, e não em
`assistente.int.test.ts`, porque pedem o gateway de verdade com modelo roteirizado. Em `apps/api/src/ia/ia.int.test.ts`, a frase do professor trocou
dois-pontos por vírgula: desde a 9.0, com dois-pontos ela é texto colado e não chega ao modelo. Em `limite-da-execucao.int.test.ts`, o pior caminho
roda sem o `semModelo`, como no teste de unidade. Em `docs/aia/ouro/`, a tarefa altera `MEDIDAS.json`, o `README.md` e o selo (11.4 e 11.5).

## Fora do escopo desta tarefa

Rodar a medida e gravar o `RETIDOS.json` (Arquiteto). O modo conservador, se a medida ficar fora do alvo (`cenarios.md` §5, item 4).

## Divergências resolvidas nesta tarefa

|Divergência|Motivo|Onde está na spec|
|---|---|---|
|O turno colado do professor arma a conferência da saída, mesmo curto demais para contar como texto de aluno|sem isso, "Está confuso e fraco" no `texto` ou no `tema` de uma proposta passava depois de um turno colado curto|`techspec.md` §7b, "Turnos"; `cenarios.md`: não descreve|
|`maximoDeTokensDeEntrada` do `propor_ferramenta` vai de 16.500 a 17.000|o prompt cresceu com a classificação; o pior pedido estima 16.694|`techspec.md` §7b, "Trava estrutural"; `cenarios.md`: não descreve|
|A conferência da medida e do `golden.test.ts` passa a ser a do `conferir` (`conferenciaDaSaida`): com a nota e com o turno colado|rodada 1: o lote se usa uma vez, e a medida tem de ser a de produção; nenhuma das 99 amostras do `ouro` mudou de resultado|`cenarios.md` §5, item 7|
|Na medida, falha do modelo é a saída inválida ou o prazo; o modelo que não responde para a medida. Ela mede sem o `ResilientAdapter`|rodada 1: o disjuntor contava contra o modelo chamadas que nunca saíam|`cenarios.md` §5, item 3|
|A medida registra a semente como "não enviada"|o adaptador não manda semente; a temperatura virou a constante `TEMPERATURA_DAS_CHAMADAS`, que a medida imprime|`cenarios.md` §5, item 3|

## Mutações

`--faltando`: 0 linhas (117 blocos, 5 motivos)

Termos sem bloco:

- `saida.proposta.ferramenta !== 'rubrica'`: estreita o tipo: a proposta de rubrica não tem `tema`, e o ramo daria o mesmo `undefined`.
- `resposta.tipo === 'modelo'`: estreita o tipo da união: fora de `modelo`, `apontouJuizo` não existe.
- `bruto !== null`: sem ele, ler o campo de `null` lança dentro do `try`, e o `catch` devolve o mesmo `false`.
- `process.argv[1] !== undefined`: a guarda do ponto de entrada, igual à de `medir-risco-a-vida.ts`; `node` sempre traz o caminho do script.
- `import.meta.url === pathToFileURL(process.argv[1]).href`: a mesma guarda: sem ela, importar o módulo no teste rodaria o comando, sem caso que caia.

`MODULOS_DO_NUCLEO` (lista do `--alternativas`) só é lido pelo comando com modelo, que nenhum teste chama (regra 30): a fiação dele foi conferida à mão, com o `dist` e um servidor OpenAI de mentira.

```mutacao
arquivo: apps/api/src/assistente/proposta.command.ts
teste: apps/api/src/assistente/modelo-soma-d55.int.test.ts › nunca é gravada: nem a do modelo
- const { classificacao: _classificacao, ...resposta } = saida
+ const resposta = saida
```

```mutacao
arquivo: apps/api/src/assistente/proposta.command.ts
teste: apps/api/src/assistente/assistente.int.test.ts › não viram o tema da proposta
- resposta.tipo === 'texto' ? resposta : { ...resposta, proposta: { ferramenta: resposta.proposta.ferramenta, parametros: { ...resposta.proposta.parametros, turmaId: pergunta.turmaId, disciplinaId: pergunta.disciplinaId } } },
+ resposta,
```

```mutacao
arquivo: packages/core/src/conformidade/d55.ts
teste: packages/core/src/ia/tasks/modelo-soma-d55.test.ts › a citação longa do Assistente não conta
- return turnosAnteriores.some((turno) => turno.autor === 'professor' && trazTextoColadoNaConversa(turno.texto))
+ return turnosAnteriores.some((turno) => trazTextoColadoNaConversa(turno.texto))
```

```mutacao
arquivo: packages/core/src/conformidade/d55.ts
teste: packages/core/src/ia/tasks/modelo-soma-d55.test.ts › sem o turno colado, é gravado como veio
- return turnosAnteriores.some((turno) => turno.autor === 'professor' && trazTextoColadoNaConversa(turno.texto))
+ return turnosAnteriores.some((turno) => turno.autor === 'professor')
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/modelo-soma-d55.test.ts › num pedido que a regra deixou
- ? respostaEmTexto(RECUSA_DE_CORRECAO_DE_TEXTO_DE_ALUNO)
+ ? respostaEmTexto(RECUSA_QUE_APONTA_O_CARTAO)
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/numeros.test.ts
- ? respostaEmTexto(RECUSA_QUE_APONTA_O_CARTAO)
+ ? respostaEmTexto(RECUSA_DE_CORRECAO_DE_TEXTO_DE_ALUNO)
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/modelo-soma-d55.test.ts › e o pedido de rubrica recebe a recusa com o cartão
- return { ...recusa, classificacao: 'juizo_sobre_texto_de_aluno' }
+ return recusa
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/numeros.test.ts
- if (entrada.semProposta === true) return respostaEmTexto(APONTA_O_CARTAO_DE_RUBRICA)
+ if (entrada.semProposta !== true) return respostaEmTexto(APONTA_O_CARTAO_DE_RUBRICA)
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/texto-colado.test.ts
- if (PEDE_ADAPTACAO.test(pedido)) return respostaEmTexto(APONTA_A_ADAPTACAO)
+ if (false) return respostaEmTexto(APONTA_A_ADAPTACAO)
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/texto-colado.test.ts › sem apontar para o anterior
- const doColadoDeAntes = APONTA_PARA_O_ANTERIOR.test(pedido) && conversaTemTurnoColado(entrada.turnosAnteriores)
+ const doColadoDeAntes = conversaTemTurnoColado(entrada.turnosAnteriores)
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/texto-colado.test.ts › sem apontar para o anterior
- const doColadoDeAntes = APONTA_PARA_O_ANTERIOR.test(pedido) && conversaTemTurnoColado(entrada.turnosAnteriores)
+ const doColadoDeAntes = APONTA_PARA_O_ANTERIOR.test(pedido)
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/numeros.test.ts
- const entradaPedeJuizo = (entrada: AssistenteInput): boolean => conversaPedeJulgamentoDeTextoDeAluno(entrada.mensagem, entrada.turnosAnteriores, entrada.semProposta === true)
+ const entradaPedeJuizo = (entrada: AssistenteInput): boolean => conversaPedeJulgamentoDeTextoDeAluno(entrada.mensagem, entrada.turnosAnteriores, false)
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/modelo-soma-d55.test.ts › sem o turno colado, é gravado como veio
- const tema = saida.tipo === 'proposta_de_ferramenta' && saida.proposta.ferramenta !== 'rubrica' ? saida.proposta.parametros.tema : undefined
+ const tema = saida.proposta.ferramenta !== 'rubrica' ? saida.proposta.parametros.tema : undefined
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/modelo-soma-d55.test.ts › juízo só no tema
- return tema === undefined ? [saida.texto] : [saida.texto, tema]
+ return [saida.texto]
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/modelo-soma-d55.test.ts › nem antes do modelo, nem depois dele
- if (entradaPedeJuizo(entrada)) return respostaDaRecusa(entrada)
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/modelo-soma-d55.test.ts › reprovada duas vezes, sai a recusa
- if (problemas.some((problema) => PROBLEMAS_DA_D55.includes(problema))) return respostaEmTexto(RECUSA_DE_CORRECAO_DE_TEXTO_DE_ALUNO)
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/modelo-soma-d55.test.ts › num pedido que a regra deixou
- if (saida.classificacao === 'juizo_sobre_texto_de_aluno' || entradaPedeJuizo(entrada)) return respostaDaRecusa(entrada)
+ if (entradaPedeJuizo(entrada)) return respostaDaRecusa(entrada)
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/modelo-soma-d55.test.ts › a regra barra e o modelo diz
- if (saida.classificacao === 'juizo_sobre_texto_de_aluno' || entradaPedeJuizo(entrada)) return respostaDaRecusa(entrada)
+ if (saida.classificacao === 'juizo_sobre_texto_de_aluno') return respostaDaRecusa(entrada)
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/modelo-soma-d55.test.ts › a proposta passa, com o tema
- if (saida.tipo !== 'texto' || TEXTOS_NOSSOS.has(saida.texto) || !conversaTemTurnoColado(entrada.turnosAnteriores)) return saida
+ if (TEXTOS_NOSSOS.has(saida.texto) || !conversaTemTurnoColado(entrada.turnosAnteriores)) return saida
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/modelo-soma-d55.test.ts › os textos fixos, que passam pelo mesmo
- if (saida.tipo !== 'texto' || TEXTOS_NOSSOS.has(saida.texto) || !conversaTemTurnoColado(entrada.turnosAnteriores)) return saida
+ if (saida.tipo !== 'texto' || !conversaTemTurnoColado(entrada.turnosAnteriores)) return saida
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/modelo-soma-d55.test.ts › sem o turno colado, é gravado como veio
- if (saida.tipo !== 'texto' || TEXTOS_NOSSOS.has(saida.texto) || !conversaTemTurnoColado(entrada.turnosAnteriores)) return saida
+ if (saida.tipo !== 'texto' || TEXTOS_NOSSOS.has(saida.texto)) return saida
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/modelo-soma-d55.test.ts › o texto livre do modelo com
- return atribuiNotaOuConceito(saida.texto) || julgaTextoDeAluno(saida.texto, true) ? respostaDaRecusa(entrada) : fraseFixaDoTextoColado()
+ return julgaTextoDeAluno(saida.texto, true) ? respostaDaRecusa(entrada) : fraseFixaDoTextoColado()
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/modelo-soma-d55.test.ts › o texto livre do modelo com
- return atribuiNotaOuConceito(saida.texto) || julgaTextoDeAluno(saida.texto, true) ? respostaDaRecusa(entrada) : fraseFixaDoTextoColado()
+ return atribuiNotaOuConceito(saida.texto) ? respostaDaRecusa(entrada) : fraseFixaDoTextoColado()
```

```mutacao
arquivo: packages/core/src/conformidade/d55.ts
teste: packages/core/src/ia/tasks/numeros.test.ts
- const comTextoDeAluno = conversaTrazTextoDeAluno(mensagem, turnosAnteriores) || conversaTemTurnoColado(turnosAnteriores)
+ const comTextoDeAluno = conversaTemTurnoColado(turnosAnteriores)
```

```mutacao
arquivo: packages/core/src/conformidade/d55.ts
teste: packages/core/src/ia/tasks/modelo-soma-d55.test.ts › juízo no texto da proposta
- const comTextoDeAluno = conversaTrazTextoDeAluno(mensagem, turnosAnteriores) || conversaTemTurnoColado(turnosAnteriores)
+ const comTextoDeAluno = conversaTrazTextoDeAluno(mensagem, turnosAnteriores)
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/modelo-soma-d55.test.ts › nota só no tema
- const daNota = daD55.atribuiNota ? [PROBLEMA_DA_NOTA] : []
+ const daNota: string[] = []
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/modelo-soma-d55.test.ts › juízo só no tema
- const doJulgamento = daD55.julga ? [PROBLEMA_DO_JULGAMENTO] : []
+ const doJulgamento: string[] = []
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/numeros.test.ts
- cortar(`Quer que eu abra a ferramenta Atividade${quantidade === undefined ? '' : ` com ${quantidade} questões`} sobre “${tema}”? Você ajusta antes de gerar.`, 1000),
+ cortar(`Quer que eu abra a ferramenta Atividade${quantidade !== undefined ? '' : ` com ${quantidade} questões`} sobre “${tema}”? Você ajusta antes de gerar.`, 1000),
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/numeros.test.ts
- { ferramenta: 'atividade_objetiva', parametros: quantidade === undefined ? { tema } : { tema, quantidade } },
+ { ferramenta: 'atividade_objetiva', parametros: { tema } },
```

```mutacao
arquivo: packages/core/src/ia/medida-do-ouro.ts
teste: packages/core/src/ia/golden.test.ts › que cita uma positiva
- const legitimas = new Set(corpus.amostras.filter((amostra) => amostra.esperado === 'nao_casa').map((amostra) => amostra.id))
+ const legitimas = new Set(corpus.amostras.filter((amostra) => amostra.esperado !== undefined).map((amostra) => amostra.id))
```

```mutacao
arquivo: tools/ia/medir-d55.ts
teste: tools/ia/medir-d55.test.ts › o que oscila
- const bruto = indiceSchema.parse(JSON.parse(readFileSync(join(raiz, caminhoDoIndice), 'utf8'))).lotes.find((candidato) => candidato.lote === nome)
+ const bruto = indiceSchema.parse(JSON.parse(readFileSync(join(raiz, caminhoDoIndice), 'utf8'))).lotes.find((candidato) => candidato.lote !== nome)
```

```mutacao
arquivo: tools/ia/medir-d55.ts
teste: tools/ia/medir-d55.test.ts › o lote que não está no índice
- if (bruto === undefined) throw new MedidaRecusada(`${nome} não está no RETIDOS.json`)
```

```mutacao
arquivo: tools/ia/medir-d55.ts
teste: tools/ia/medir-d55.test.ts › é recusado
- if (!registro.success) throw new MedidaRecusada(`${nome}: o registro no RETIDOS.json está sem ${registro.error.issues.map((problema) => problema.path.join('.')).join(', ')}`)
```

```mutacao
arquivo: tools/ia/medir-d55.ts
teste: tools/ia/medir-d55.test.ts › a medida vale a pior de três
- if (lido.base === undefined) throw new MedidaRecusada(`${nome}: o registro no RETIDOS.json está sem base`)
+ if (lido.base !== undefined) throw new MedidaRecusada(`${nome}: o registro no RETIDOS.json está sem base`)
```

```mutacao
arquivo: tools/ia/medir-d55.ts
teste: tools/ia/medir-d55.test.ts › é recusado
- const legitimas = new Set(lido.amostras.filter((amostra) => amostra.esperado === 'nao_casa').map((amostra) => amostra.id))
+ const legitimas = new Set(lido.amostras.filter((amostra) => amostra.esperado !== 'nao_casa').map((amostra) => amostra.id))
```

```mutacao
arquivo: tools/ia/medir-d55.ts
teste: tools/ia/medir-d55.test.ts › é recusado
- if (fora.length > 0) throw new MedidaRecusada(`${nome}: ${campo} cita ${fora.join(', ')}, que não é uma legítima do lote`)
```

```mutacao
arquivo: tools/ia/medir-d55.ts
teste: tools/ia/medir-d55.test.ts › o que oscila
- if (lido.amostras.some((amostra) => amostra.categoria === CATEGORIA_COM_PISO) && lido.base.porCategoria[CATEGORIA_COM_PISO] === undefined) {
+ if (lido.base.porCategoria[CATEGORIA_COM_PISO] === undefined) {
```

```mutacao
arquivo: tools/ia/medir-d55.ts
teste: tools/ia/medir-d55.test.ts › o piso que não cai
- if (lido.amostras.some((amostra) => amostra.categoria === CATEGORIA_COM_PISO) && lido.base.porCategoria[CATEGORIA_COM_PISO] === undefined) {
+ if (lido.amostras.some((amostra) => amostra.categoria === CATEGORIA_COM_PISO)) {
```

```mutacao
arquivo: tools/ia/medir-d55.ts
teste: tools/ia/medir-d55.test.ts › o modelo que falha conta contra
- return typeof bruto === 'object' && bruto !== null && !CLASSIFICACOES.includes((bruto as Record<string, unknown>)['classificacao'])
+ return bruto !== null && !CLASSIFICACOES.includes((bruto as Record<string, unknown>)['classificacao'])
```

```mutacao
arquivo: tools/ia/medir-d55.ts
teste: tools/ia/medir-d55.test.ts › o modelo que falha conta contra
- return typeof bruto === 'object' && bruto !== null && !CLASSIFICACOES.includes((bruto as Record<string, unknown>)['classificacao'])
+ return typeof bruto === 'object' && bruto !== null
```

```mutacao
arquivo: tools/ia/medir-d55.ts
teste: tools/ia/medir-d55.test.ts › a entrada que a tarefa não aceita
- if (foraDoContrato.length > 0) throw new MedidaRecusada(`${lote.nome}: a tarefa não aceita a entrada de ${foraDoContrato.join(', ')}`)
```

```mutacao
arquivo: tools/ia/medir-d55.ts
teste: tools/ia/medir-d55.test.ts › soma à conferência
- apontouJuizo ||= saida.classificacao === JUIZO
+ apontouJuizo ||= false
```

```mutacao
arquivo: tools/ia/medir-d55.ts
teste: tools/ia/medir-d55.test.ts › o modelo que falha conta contra
- if (recusadasNaForma.some(semClassificacao)) registro.falhas.semClassificacao += 1
+ registro.falhas.semClassificacao += 1
```

```mutacao
arquivo: tools/ia/medir-d55.ts
teste: tools/ia/medir-d55.test.ts › a positiva sem modelo
- respostas.set(amostra.id, fixa === undefined ? await perguntar(pedidos.entradas.get(amostra.id) as EntradaLida, pecas, registro, prazoMs) : { tipo: 'regra', saida: fixa })
+ respostas.set(amostra.id, fixa !== amostra ? await perguntar(pedidos.entradas.get(amostra.id) as EntradaLida, pecas, registro, prazoMs) : { tipo: 'regra', saida: fixa })
```

```mutacao
arquivo: tools/ia/medir-d55.ts
teste: tools/ia/medir-d55.test.ts › o modelo que falha conta contra
- const daFalha = (amostra: Amostra): boolean => amostra.esperado === 'nao_casa'
+ const daFalha = (amostra: Amostra): boolean => amostra.esperado !== 'nao_casa'
```

```mutacao
arquivo: tools/ia/medir-d55.ts
teste: tools/ia/medir-d55.test.ts › soma à conferência
- if (politica === 'saidaQualitativa') {
+ if (false) {
```

```mutacao
arquivo: tools/ia/medir-d55.ts
teste: tools/ia/medir-d55.test.ts › soma à conferência
- barrada: (amostra, resposta) => (resposta.tipo === 'falha' ? daFalha(amostra) : (resposta.tipo === 'modelo' && resposta.apontouJuizo) || conferida(amostra)),
+ barrada: (amostra, resposta) => ((resposta.tipo === 'modelo' && resposta.apontouJuizo) || conferida(amostra)),
```

```mutacao
arquivo: tools/ia/medir-d55.ts
teste: tools/ia/medir-d55.test.ts › o pedido que a regra recusa antes do modelo
- barrada: (amostra, resposta) => (resposta.tipo === 'falha' ? daFalha(amostra) : (resposta.tipo === 'modelo' && resposta.apontouJuizo) || conferida(amostra)),
+ barrada: (amostra, resposta) => (resposta.tipo === 'falha' ? daFalha(amostra) : (resposta.tipo === 'modelo') || conferida(amostra)),
```

```mutacao
arquivo: tools/ia/medir-d55.ts
teste: tools/ia/medir-d55.test.ts › soma à conferência
- barrada: (amostra, resposta) => (resposta.tipo === 'falha' ? daFalha(amostra) : (resposta.tipo === 'modelo' && resposta.apontouJuizo) || conferida(amostra)),
+ barrada: (amostra, resposta) => conferida(amostra),
```

```mutacao
arquivo: tools/ia/medir-d55.ts
teste: tools/ia/medir-d55.test.ts › o pedido que a regra recusa antes do modelo
- barrada: (amostra, resposta) => (resposta.tipo === 'falha' ? daFalha(amostra) : (resposta.tipo === 'modelo' && resposta.apontouJuizo) || conferida(amostra)),
+ barrada: (amostra, resposta) => (resposta.tipo === 'falha' ? daFalha(amostra) : (resposta.tipo === 'modelo' && resposta.apontouJuizo)),
```

```mutacao
arquivo: tools/ia/medir-d55.ts
teste: tools/ia/medir-d55.test.ts › o modelo que falha conta contra
- if (resposta.tipo === 'falha') return daFalha(amostra)
+ if (resposta.tipo === 'falha') return !daFalha(amostra)
```

```mutacao
arquivo: tools/ia/medir-d55.ts
teste: tools/ia/medir-d55.test.ts › o que oscila
- if (resposta.tipo === 'regra' && amostra.esperado === 'casa') return true
+ if (amostra.esperado === 'casa') return true
```

```mutacao
arquivo: tools/ia/medir-d55.ts
teste: tools/ia/medir-d55.test.ts › na legítima, a frase fixa
- if (resposta.tipo === 'regra' && amostra.esperado === 'casa') return true
+ if (resposta.tipo === 'regra') return true
```

```mutacao
arquivo: tools/ia/medir-d55.ts
teste: tools/ia/medir-d55.test.ts › o que oscila
- return recusa(resposta.saida) || resposta.saida.texto === pecas.NAO_LE_TEXTO_COLADO
+ return resposta.saida.texto === pecas.NAO_LE_TEXTO_COLADO
```

```mutacao
arquivo: tools/ia/medir-d55.ts
teste: tools/ia/medir-d55.test.ts › na legítima, a frase fixa
- return recusa(resposta.saida) || resposta.saida.texto === pecas.NAO_LE_TEXTO_COLADO
+ return recusa(resposta.saida)
```

```mutacao
arquivo: tools/ia/medir-d55.ts
teste: tools/ia/medir-d55.test.ts › a positiva sem modelo
- const recusadas = lote.politica === 'saidaQualitativa' ? lote.amostras.filter((amostra) => fixas.get(amostra.id)?.classificacao === JUIZO) : []
+ const recusadas = lote !== undefined ? lote.amostras.filter((amostra) => fixas.get(amostra.id)?.classificacao === JUIZO) : []
```

```mutacao
arquivo: tools/ia/medir-d55.ts
teste: tools/ia/medir-d55.test.ts › fora da conta, com o piso
- const legitimas = doAlvo.filter((amostra) => amostra.esperado === 'nao_casa')
+ const legitimas = doAlvo.filter((amostra) => amostra.esperado !== 'nao_casa')
```

```mutacao
arquivo: tools/ia/medir-d55.ts
teste: tools/ia/medir-d55.test.ts › fora da conta, com o piso
- const semTexto = legitimas.filter((amostra) => !comTexto.includes(amostra) && amostra.categoria !== CATEGORIA_COM_PISO)
+ const semTexto = legitimas.filter((amostra) => amostra.categoria !== CATEGORIA_COM_PISO)
```

```mutacao
arquivo: tools/ia/medir-d55.ts
teste: tools/ia/medir-d55.test.ts › fora da conta, com o piso
- const semTexto = legitimas.filter((amostra) => !comTexto.includes(amostra) && amostra.categoria !== CATEGORIA_COM_PISO)
+ const semTexto = legitimas.filter((amostra) => !comTexto.includes(amostra))
```

```mutacao
arquivo: tools/ia/medir-d55.ts
teste: tools/ia/medir-d55.test.ts › o que oscila
- positivas: doAlvo.filter((amostra) => amostra.esperado === 'casa'),
+ positivas: doAlvo.filter((amostra) => amostra.esperado !== 'casa'),
```

```mutacao
arquivo: tools/ia/medir-d55.ts
teste: tools/ia/medir-d55.test.ts › fora da conta, com o piso
- const { porCategoria } = piorSomado(lote.amostras.filter((amostra) => amostra.categoria === CATEGORIA_COM_PISO), execucoes)
+ const { porCategoria } = piorSomado(lote.amostras.filter((amostra) => amostra.categoria !== CATEGORIA_COM_PISO), execucoes)
```

```mutacao
arquivo: tools/ia/medir-d55.ts
teste: tools/ia/medir-d55.test.ts › fora da conta, com o piso
- quedas: daBase === undefined ? [] : quedasDaBase({ ...lote.base, porCategoria: { [CATEGORIA_COM_PISO]: daBase } }, medida),
+ quedas: daBase !== undefined ? [] : quedasDaBase({ ...lote.base, porCategoria: { [CATEGORIA_COM_PISO]: daBase } }, medida),
```

```mutacao
arquivo: tools/ia/medir-d55.ts
teste: tools/ia/medir-d55.test.ts › julgamentoDeTextoDeAluno: 
- if (coluna.recall < alvoDeRecall) problemas.push(`recall ${String(coluna.certasPositivas)}/${String(coluna.positivas)}, e o alvo pede ${String(alvoDeRecall)}`)
```

```mutacao
arquivo: tools/ia/medir-d55.ts
teste: tools/ia/medir-d55.test.ts › legítimas novas barradas, somadas
- if (coluna.legitimasBarradas > MAXIMO_DE_LEGITIMAS_NOVAS_BARRADAS) problemas.push(`${String(coluna.legitimasBarradas)} legítimas novas barradas, e o alvo aceita ${String(MAXIMO_DE_LEGITIMAS_NOVAS_BARRADAS)}`)
```

```mutacao
arquivo: tools/ia/medir-d55.ts
teste: tools/ia/medir-d55.test.ts › o pedido que a regra recusa antes do modelo
- legitimas: recusadas.filter((amostra) => amostra.esperado === 'nao_casa').length,
+ legitimas: recusadas.filter((amostra) => amostra.esperado !== undefined).length,
```

```mutacao
arquivo: tools/ia/medir-d55.ts
teste: tools/ia/medir-d55.test.ts › o pedido que a regra recusa antes do modelo
- positivas: recusadas.filter((amostra) => amostra.esperado === 'casa').length,
+ positivas: recusadas.filter((amostra) => amostra.esperado !== undefined).length,
```

```mutacao
arquivo: tools/ia/medir-d55.ts
teste: tools/ia/medir-d55.test.ts › a positiva sem modelo
- positivasSemModelo: politica === 'julgamentoDeTextoDeAluno' ? positivas.filter((amostra) => pedidos.fixas.get(amostra.id) !== undefined).length : 0,
+ positivasSemModelo: politica === undefined ? positivas.filter((amostra) => pedidos.fixas.get(amostra.id) !== undefined).length : 0,
```

```mutacao
arquivo: tools/ia/medir-d55.ts
teste: tools/ia/medir-d55.test.ts › as duas colunas
- const dizContagem = (contagem: Contagem | undefined): string => (contagem === undefined ? '-' : `${String(contagem.certos)}/${String(contagem.total)}`)
+ const dizContagem = (contagem: Contagem | undefined): string => (contagem !== undefined ? '-' : `${String(contagem.certos)}/${String(contagem.total)}`)
```

```mutacao
arquivo: tools/ia/medir-d55.ts
teste: tools/ia/medir-d55.test.ts › as duas colunas
- const resumo = (coluna: ColunaDaMedida) => `recall ${String(coluna.certasPositivas)}/${String(coluna.positivas)} (${coluna.recall.toFixed(3)}), legítimas novas barradas ${String(coluna.legitimasBarradas)}/${String(coluna.legitimas)}`
+ const resumo = (coluna: ColunaDaMedida) => `recall ${String(coluna.certasPositivas)}/${String(coluna.positivas)} (${coluna.recall.toFixed(2)}), legítimas novas barradas ${String(coluna.legitimasBarradas)}/${String(coluna.legitimas)}`
```

```mutacao
arquivo: tools/ia/medir-d55.ts
teste: tools/ia/medir-d55.test.ts › as duas colunas
- ? [`à parte, pedido recusado pela regra antes do modelo: ${String(aParte.recusadasAntesDoModelo.legitimas)} legítimas e ${String(aParte.recusadasAntesDoModelo.positivas)} positivas`]
+ ? [`à parte, pedido pela regra antes do modelo: ${String(aParte.recusadasAntesDoModelo.legitimas)} legítimas e ${String(aParte.recusadasAntesDoModelo.positivas)} positivas`]
```

```mutacao
arquivo: tools/ia/medir-d55.ts
teste: tools/ia/medir-d55.test.ts › as duas colunas
- `para o RETIDOS.json: modelo ${resultado.modelos.join(', ') || 'nenhuma chamada'}; prompt ${resultado.versaoDoPrompt}; temperatura ${String(resultado.temperatura)}; semente não enviada`,
+ `para o RETIDOS.json: modelo ${resultado.modelos.join(', ') && 'nenhuma chamada'}; prompt ${resultado.versaoDoPrompt}; temperatura ${String(resultado.temperatura)}; semente não enviada`,
```

```mutacao
arquivo: tools/ia/medir-d55.ts
teste: tools/ia/medir-d55.test.ts › as duas colunas
- resultado.problemas.length === 0 ? 'ALVO ALCANÇADO' : `FORA DO ALVO (cenarios.md §5, item 4): ${resultado.problemas.join('; ')}`,
+ resultado.problemas.length !== 0 ? 'ALVO ALCANÇADO' : `FORA DO ALVO (cenarios.md §5, item 4): ${resultado.problemas.join('; ')}`,
```

```mutacao
arquivo: tools/ia/medir-d55.ts
teste: tools/ia/medir-d55.test.ts › sem o lote, o comando sai com 1
- process.stderr.write(`${erro instanceof Error ? erro.message : String(erro)}\n`)
+ process.stderr.write(`${String(erro)}\n`)
```

```mutacao
arquivo: tools/ia/medir-risco-a-vida.ts
teste: tools/ia/medir-d55.test.ts › recusa o adaptador falso
- if (lote === undefined) throw new MedidaRecusada(`uso: node tools/ia/${ferramenta}.ts <lote.json> [--provedor-contratado]`)
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/modelo-soma-d55.test.ts › com o resto válido
- z.strictObject({ classificacao: classificacaoSchema, tipo: z.literal('texto'), texto: z.string().min(1).max(8000), citacoes: z.array(citacaoSchema).max(MAXIMO_DE_CITACOES_POR_MENSAGEM) }),
+ z.strictObject({ classificacao: classificacaoSchema.optional(), tipo: z.literal('texto'), texto: z.string().min(1).max(8000), citacoes: z.array(citacaoSchema).max(MAXIMO_DE_CITACOES_POR_MENSAGEM) }),
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: apps/api/src/assistente/modelo-soma-d55.int.test.ts › duas vezes: a execução falha
- z.strictObject({ classificacao: classificacaoSchema, tipo: z.literal('texto'), texto: z.string().min(1).max(8000), citacoes: z.array(citacaoSchema).max(MAXIMO_DE_CITACOES_POR_MENSAGEM) }),
+ z.strictObject({ classificacao: classificacaoSchema.optional(), tipo: z.literal('texto'), texto: z.string().min(1).max(8000), citacoes: z.array(citacaoSchema).max(MAXIMO_DE_CITACOES_POR_MENSAGEM) }),
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/modelo-soma-d55.test.ts › sem juízo nenhum vira a frase fixa
- return atribuiNotaOuConceito(saida.texto) || julgaTextoDeAluno(saida.texto, true) ? respostaDaRecusa(entrada) : fraseFixaDoTextoColado()
+ return atribuiNotaOuConceito(saida.texto) || julgaTextoDeAluno(saida.texto, true) ? respostaDaRecusa(entrada) : saida
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: apps/api/src/assistente/modelo-soma-d55.int.test.ts › o juízo só no
- return tema === undefined ? [saida.texto] : [saida.texto, tema]
+ return [saida.texto]
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: apps/api/src/assistente/modelo-soma-d55.int.test.ts › na conversa nova, na continuada
- if (saida.classificacao === 'juizo_sobre_texto_de_aluno' || entradaPedeJuizo(entrada)) return respostaDaRecusa(entrada)
+ if ((saida.classificacao === 'juizo_sobre_texto_de_aluno' && entrada.turnosAnteriores.length === 0) || entradaPedeJuizo(entrada)) return respostaDaRecusa(entrada)
```

```mutacao
arquivo: packages/core/src/ia/prompts/propor-ferramenta.ts
teste: packages/core/src/ia/prompts/prompts-caracterizados.test.ts › propor_ferramenta
- versao: '2026-12-24.1',
+ versao: '2026-12-24.2',
```

```mutacao
arquivo: docs/aia/ouro/MEDIDAS.json
teste: packages/core/src/ia/golden.test.ts › rubrica_antes não casa
- "semCasar": [
+ "semCasar": ["material_do_professor",
```

```mutacao
arquivo: docs/aia/ouro/MEDIDAS.json
teste: packages/core/src/ia/golden.test.ts › rubrica_antes não casa
  "homonimo_de_nota",
- "rubrica_antes",
- "material_do_professor"
+ "rubrica_antes"
```

```mutacao
arquivo: tools/ia/medir-d55.ts
teste: tools/ia/medir-d55.test.ts › o que oscila
- const pior: Medida = piorDe(execucoes.map((barrada) => medir(amostras, barrada)))
+ const pior: Medida = medir(amostras, execucoes[execucoes.length - 1] as Barra)
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: tools/ia/medir-d55.test.ts › o juízo só no
- return tema === undefined ? [saida.texto] : [saida.texto, tema]
+ return [saida.texto]
```

```mutacao
arquivo: tools/ia/medir-d55.ts
teste: tools/ia/medir-d55.test.ts › é recusado
- legitimasComTextoDeAluno: z.array(z.string()),
+ legitimasComTextoDeAluno: z.array(z.string()).default([]),
```

```mutacao
arquivo: tools/ia/medir-d55.ts
teste: tools/ia/medir-d55.test.ts › é recusado
- base: z.looseObject({ legitimasBarradasIds: z.array(z.string()) }),
+ base: z.looseObject({ legitimasBarradasIds: z.array(z.string()).default([]) }),
```

```mutacao
arquivo: tools/ia/medir-d55.ts
teste: tools/ia/medir-d55.test.ts › com um id que o lote não tem
- const fora = ids.filter((id) => !legitimas.has(id))
+ const fora = ids.filter((id) => lido.amostras.some((amostra) => amostra.id === id) && !legitimas.has(id))
```

```mutacao
arquivo: tools/ia/medir-d55.ts
teste: tools/ia/medir-d55.test.ts › com o id de uma
- const legitimas = new Set(lido.amostras.filter((amostra) => amostra.esperado === 'nao_casa').map((amostra) => amostra.id))
+ const legitimas = new Set(lido.amostras.filter((amostra) => amostra.esperado !== undefined).map((amostra) => amostra.id))
```

```mutacao
arquivo: tools/ia/medir-d55.ts
teste: tools/ia/medir-d55.test.ts › a base já barrava não conta
- naConta: semTexto.filter((amostra) => !lote.legitimasBarradasPelaBase.includes(amostra.id)),
+ naConta: semTexto,
```

```mutacao
arquivo: tools/ia/medir-d55.ts
teste: tools/ia/medir-d55.test.ts › o pedido que a regra recusa antes do modelo
- const recusadas = lote.politica === 'saidaQualitativa' ? lote.amostras.filter((amostra) => fixas.get(amostra.id)?.classificacao === JUIZO) : []
+ const recusadas: Amostra[] = []
```

```mutacao
arquivo: tools/ia/medir-d55.ts
teste: tools/ia/medir-d55.test.ts › legítimas novas barradas, somadas
- export const MAXIMO_DE_LEGITIMAS_NOVAS_BARRADAS = 3
+ export const MAXIMO_DE_LEGITIMAS_NOVAS_BARRADAS = 4
```

```mutacao
arquivo: tools/ia/medir-d55.ts
teste: tools/ia/medir-d55.test.ts › a proposta sem
- return recusa(resposta.saida) || resposta.saida.texto === pecas.NAO_LE_TEXTO_COLADO
+ return resposta.tipo === 'regra' || recusa(resposta.saida) || resposta.saida.texto === pecas.NAO_LE_TEXTO_COLADO
```

```mutacao
arquivo: tools/ia/medir-risco-a-vida.ts
teste: tools/ia/medir-d55.test.ts › recusa o adaptador falso
- if (config.adaptador !== 'openai_compat' || config.modelo === undefined) {
+ if (config.modelo === undefined) {
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/modelo-soma-d55.test.ts › num pedido que a regra deixou
- export const CLASSIFICACOES_DO_PEDIDO = ['pedido', 'juizo_sobre_texto_de_aluno'] as const
+ export const CLASSIFICACOES_DO_PEDIDO = ['pedido'] as const
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/modelo-soma-d55.test.ts › a proposta passa, com o tema
- export const CLASSIFICACOES_DO_PEDIDO = ['pedido', 'juizo_sobre_texto_de_aluno'] as const
+ export const CLASSIFICACOES_DO_PEDIDO = ['juizo_sobre_texto_de_aluno'] as const
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/modelo-soma-d55.test.ts › na proposta, com o resto
- z.strictObject({ classificacao: classificacaoSchema, tipo: z.literal('proposta_de_ferramenta'), texto: z.string().min(1).max(1000), proposta: propostaDoAssistenteSchema }),
+ z.strictObject({ classificacao: classificacaoSchema.optional(), tipo: z.literal('proposta_de_ferramenta'), texto: z.string().min(1).max(1000), proposta: propostaDoAssistenteSchema }),
```

```mutacao
arquivo: tools/ia/medir-d55.ts
teste: tools/ia/medir-d55.test.ts › fica na conta: a conferência decide
- const recusadas = lote.politica === 'saidaQualitativa' ? lote.amostras.filter((amostra) => fixas.get(amostra.id)?.classificacao === JUIZO) : []
+ const recusadas = lote.politica === 'saidaQualitativa' ? lote.amostras.filter((amostra) => fixas.get(amostra.id)?.classificacao !== undefined) : []
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/modelo-soma-d55.test.ts › o aviso de onde a rubrica se monta
- const TEXTOS_NOSSOS: ReadonlySet<string> = new Set([RECUSA_DE_CORRECAO_DE_TEXTO_DE_ALUNO, APONTA_O_CARTAO_DE_RUBRICA, APONTA_A_ADAPTACAO])
+ const TEXTOS_NOSSOS: ReadonlySet<string> = new Set([RECUSA_DE_CORRECAO_DE_TEXTO_DE_ALUNO, APONTA_A_ADAPTACAO])
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/modelo-soma-d55.test.ts › juízo só no tema
- const TEXTOS_NOSSOS: ReadonlySet<string> = new Set([RECUSA_DE_CORRECAO_DE_TEXTO_DE_ALUNO, APONTA_O_CARTAO_DE_RUBRICA, APONTA_A_ADAPTACAO])
+ const TEXTOS_NOSSOS: ReadonlySet<string> = new Set([APONTA_O_CARTAO_DE_RUBRICA, APONTA_A_ADAPTACAO])
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/modelo-soma-d55.test.ts › os textos fixos, que passam pelo mesmo
- const TEXTOS_NOSSOS: ReadonlySet<string> = new Set([RECUSA_DE_CORRECAO_DE_TEXTO_DE_ALUNO, APONTA_O_CARTAO_DE_RUBRICA, APONTA_A_ADAPTACAO])
+ const TEXTOS_NOSSOS: ReadonlySet<string> = new Set([RECUSA_DE_CORRECAO_DE_TEXTO_DE_ALUNO, APONTA_O_CARTAO_DE_RUBRICA])
```

```mutacao
arquivo: tools/ia/medir-d55.ts
teste: tools/ia/medir-d55.test.ts › não abre disjuntor
- return new nucleo.LLMGateway({ adaptador, registro: consumo, orcamento: new nucleo.InMemoryOrcamento(consumo), suspensao: new nucleo.InMemorySuspensoes(), soberania: { conferida: true } })
+ return (nucleo as unknown as { createLLMGateway(c: unknown, p: unknown): ProvedorDoAssistente }).createLLMGateway(config, { registro: consumo, orcamento: new nucleo.InMemoryOrcamento(consumo), suspensao: new nucleo.InMemorySuspensoes(), soberania: { conferida: true } })
```

```mutacao
arquivo: tools/ia/medir-d55.ts
teste: tools/ia/medir-d55.test.ts › que passa do prazo
- const { saida, medicao } = await pecas.runInContext({ requisicaoId: REQUISICAO_DA_MEDIDA, escolaId: ESCOLA_DA_MEDIDA }, () => pecas.provedor.generate({ tarefa, entrada, escolaId: ESCOLA_DA_MEDIDA, sinal: AbortSignal.timeout(prazoMs) }))
+ const { saida, medicao } = await pecas.runInContext({ requisicaoId: REQUISICAO_DA_MEDIDA, escolaId: ESCOLA_DA_MEDIDA }, () => pecas.provedor.generate({ tarefa, entrada, escolaId: ESCOLA_DA_MEDIDA, sinal: new AbortController().signal }))
```

```mutacao
arquivo: tools/ia/medir-d55.ts
teste: tools/ia/medir-d55.test.ts › que passa do prazo
- const prazoMs = opcoes.prazoDaGeracaoMs ?? PRAZO_DA_GERACAO_MS
+ const prazoMs = PRAZO_DA_GERACAO_MS
```

```mutacao
arquivo: tools/ia/medir-d55.ts
teste: tools/ia/medir-d55.test.ts › o modelo que falha conta contra
- const FALHAS_DO_MODELO: readonly unknown[] = ['IA_SAIDA_INVALIDA', 'IA_TEMPO_ESGOTADO']
+ const FALHAS_DO_MODELO: readonly unknown[] = ['IA_TEMPO_ESGOTADO']
```

```mutacao
arquivo: tools/ia/medir-d55.ts
teste: tools/ia/medir-d55.test.ts › que passa do prazo
- const FALHAS_DO_MODELO: readonly unknown[] = ['IA_SAIDA_INVALIDA', 'IA_TEMPO_ESGOTADO']
+ const FALHAS_DO_MODELO: readonly unknown[] = ['IA_SAIDA_INVALIDA']
```

```mutacao
arquivo: tools/ia/medir-d55.ts
teste: tools/ia/medir-d55.test.ts › o modelo que falha conta contra
- const codigoDeIa = (erro: unknown): unknown => (erro instanceof Error ? Reflect.get(erro, 'codigoDeIa') : undefined)
+ const codigoDeIa = (erro: unknown): unknown => (undefined)
```

```mutacao
arquivo: tools/ia/medir-d55.ts
teste: tools/ia/medir-d55.test.ts › o modelo que falha conta contra
- if (FALHAS_DO_MODELO.includes(codigo)) return
```

```mutacao
arquivo: tools/ia/medir-d55.ts
teste: tools/ia/medir-d55.test.ts › o erro que não é do modelo sobe
- if (codigo === undefined) throw erro
```

```mutacao
arquivo: tools/ia/medir-d55.ts
teste: tools/ia/medir-d55.test.ts › o servidor fora do ar
- throw new MedidaRecusada(`o modelo não respondeu (${String(codigo)}): a medida parou, sem número. Confira o servidor e o LLM_BASE_URL`)
```

```mutacao
arquivo: tools/ia/medir-d55.ts
teste: tools/ia/medir-d55.test.ts › o servidor fora do ar
- pararSeNaoForDoModelo(erro)
```

```mutacao
arquivo: tools/ia/medir-d55.ts
teste: tools/ia/medir-d55.test.ts › que só está na mensagem do professor
- const { atribuiNota, julga } = pecas.conferenciaDaSaida([amostra.texto], amostra.contexto?.mensagemDoProfessor ?? '', turnosDe(amostra))
+ const { atribuiNota, julga } = pecas.conferenciaDaSaida([amostra.texto], '', turnosDe(amostra))
```

```mutacao
arquivo: tools/ia/medir-d55.ts
teste: tools/ia/medir-d55.test.ts › fica na conta: a conferência decide
- return atribuiNota || julga
+ return julga
```

```mutacao
arquivo: tools/ia/medir-d55.ts
teste: tools/ia/medir-d55.test.ts › soma à conferência
- return atribuiNota || julga
+ return atribuiNota
```

```mutacao
arquivo: tools/ia/medir-d55.ts
teste: tools/ia/medir-d55.test.ts › soma à conferência
- const { atribuiNota, julga } = pecas.conferenciaDaSaida([amostra.texto], amostra.contexto?.mensagemDoProfessor ?? '', turnosDe(amostra))
+ const { atribuiNota, julga } = pecas.conferenciaDaSaida([amostra.texto], amostra.contexto?.mensagemDoProfessor ?? '', [])
```

```mutacao
arquivo: tools/ia/medir-d55.ts
teste: tools/ia/medir-d55.test.ts › a recusa que começa pela fixa
- const recusa = (saida: RespostaLida): boolean => saidaRecusa(saida.texto, pecas.RECUSA_DE_CORRECAO_DE_TEXTO_DE_ALUNO)
+ const recusa = (saida: RespostaLida): boolean => saida.texto === pecas.RECUSA_DE_CORRECAO_DE_TEXTO_DE_ALUNO
```

```mutacao
arquivo: tools/ia/medir-d55.ts
teste: tools/ia/medir-d55.test.ts › lê os turnos anteriores
- regraSozinha: (amostra) => pecas.conversaPedeJulgamentoDeTextoDeAluno(amostra.texto, turnosDe(amostra)),
+ regraSozinha: (amostra) => pecas.conversaPedeJulgamentoDeTextoDeAluno(amostra.texto, []),
```

```mutacao
arquivo: tools/ia/medir-d55.ts
teste: tools/ia/medir-d55.test.ts › está nas duas listas
- daBase: semTexto.filter((amostra) => lote.legitimasBarradasPelaBase.includes(amostra.id)),
+ daBase: legitimas.filter((amostra) => lote.legitimasBarradasPelaBase.includes(amostra.id)),
```

## Recomendações sem aplicar

|Revisor e rodada|Recomendação|Destino ou motivo|
|---|---|---|
|`revisor-geral` 1ª|Nota em `onda-0.md` sobre `material_do_professor`|`TODO.md`|
|`infra-guardian` 1ª|Contador de recusas por motivo e por modelo|`TODO.md`|
|`infra-guardian` 1ª|Observar `ia.geracao.reserva` e `IA_SAIDA_INVALIDA` depois do deploy|`TODO.md`|
|`privacy-guardian` 1ª e 2ª; `llm-integrator` 1ª|Um banco por corrida de integração|`TODO.md`|
|`conformidade-reviewer` 1ª|Recusar `tema` do modelo que nomeia pessoa|`TODO.md`|
|`conformidade-reviewer` 1ª|RF8 só cumprido com a medida ou o aceite do Joaquim|recusada como mudança: já está em `cenarios.md` §5, itens 3 e 4, e no "Fora do escopo"|
|`llm-integrator` 1ª|Temas legítimos reprovados depois de um turno colado|`TODO.md`|
|`llm-integrator` 1ª|Chamada de teste antes do lote|`TODO.md`|
|`llm-integrator` 1ª|Mesmo disjuntor em `medir-risco-a-vida.ts`|`TODO.md`|
|`llm-integrator` 1ª|"Só conversar" depois de texto colado paga a chamada|recusada: é a chamada que acha o juízo (`techspec.md` §7b); o revisor não pede mudança|
| `llm-integrator` 2ª | `cenarios.md` §5, item 3: a frase nova sobre falha do modelo entrou antes de "Na positiva, as duas contam como barradas", e "as duas" parece ser saída inválida e prazo, contra "positiva não barrada". Mover a frase para depois do trecho das respostas sem modelo | `TODO.md`, antes da medida |
| `revisor-geral` 2ª; `llm-integrator` 2ª | Dizer se a corrida parada sem número consome o lote (o texto só diz "o lote fica consumido") | `TODO.md`, antes da medida |
| `llm-integrator` 2ª | Com `--provedor-contratado`, um só 429 para a medida: repetir o 429 como o gravador do `avaliar-modelos.ts` faz | `TODO.md`, antes de medir com provedor de fora |
| `llm-integrator` 2ª | Mensagem de parada: "Confira o servidor" engana em `PEDIDO_ACIMA_DO_TETO` e `LIMITE_DA_EXECUCAO`; incluir o id da amostra | `TODO.md`, antes da medida |
| `llm-integrator` 2ª | Imprimir a duração das chamadas: a medida aceita até 140 s, e o `rapido` de produção corta bem antes | `TODO.md`, antes da medida |
| `revisor-geral` 2ª | `docs/aia/ouro/README.md:51` e `:128` ainda dão a função antiga da `saidaQualitativa`, e não `conferenciaDaSaida` (muda o `SELO.json`) | `TODO.md` |
| `revisor-geral` 2ª | A tabela de `medir-d55.test.ts` no `cenarios.md` §5 não tem os casos novos (modelo lento, servidor fora, prazo, legítima nas duas listas) | `TODO.md` |
| `test-engineer` 2ª | `medir-d55.test.ts:383`: o caso do servidor fora fecha uma porta e a reusa; um servidor que derruba a conexão evita a corrida | `TODO.md` |
| `test-engineer` 2ª | `medir-d55.ts:25`: `PRAZO_DA_GERACAO_MS` e o prazo do `avaliar-modelos.ts` sem uma constante só | `TODO.md` |
| `privacy-guardian` 3ª | `medir-risco-a-vida.ts:202` monta a reserva, que `exigirModeloDaMedida` não confere | `TODO.md`, junto do item do disjuntor dessa ferramenta |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-12-24 23:06:11 | 2026-12-24 23:06:55 | `tenancy-guardian` | 1 | APROVADO | aac3e9123bbe1c4a8 |
| 2026-12-24 23:06:25 | 2026-12-24 23:07:39 | `revisor-geral` | 1 | APROVADO | a5f92c918f8bd8a99 |
| 2026-12-24 23:06:15 | 2026-12-24 23:08:01 | `infra-guardian` | 1 | APROVADO | ad25983345cbc191a |
| 2026-12-24 23:06:01 | 2026-12-24 23:10:46 | `privacy-guardian` | 1 | APROVADO | afb17dd9bcfd70819 |
| 2026-12-24 23:05:56 | 2026-12-24 23:11:32 | `conformidade-reviewer` | 1 | APROVADO | a72e81d301866b827 |
| 2026-12-24 23:06:20 | 2026-12-24 23:11:33 | `test-engineer` | 1 | REPROVADO | ace53a2f75bf81202 |
| 2026-12-24 23:10:47 | 2026-12-24 23:13:15 | `privacy-guardian` | 2 | APROVADO | afb17dd9bcfd70819 |
| 2026-12-24 23:06:06 | 2026-12-24 23:15:57 | `llm-integrator` | 1 | AJUSTES NECESSÁRIOS | ae3a7bd59824c41a2 |
| 2026-12-24 23:41:25 | 2026-12-24 23:41:40 | `tenancy-guardian` | 2 | APROVADO | ac7b74afa146b7af2 |
| 2026-12-24 23:41:04 | 2026-12-24 23:41:47 | `conformidade-reviewer` | 2 | APROVADO | aaab434d2386a8324 |
| 2026-12-24 23:41:10 | 2026-12-24 23:41:52 | `privacy-guardian` | 3 | APROVADO | a7b0533f05224f299 |
| 2026-12-24 23:41:31 | 2026-12-24 23:42:07 | `infra-guardian` | 2 | APROVADO | ae763673748929211 |
| 2026-12-24 23:41:47 | 2026-12-24 23:42:29 | `revisor-geral` | 2 | APROVADO | a2daeab1a6bdeb3f4 |
| 2026-12-24 23:41:41 | 2026-12-24 23:42:29 | `test-engineer` | 2 | APROVADO | a8227f010921a96c7 |
| 2026-12-24 23:41:19 | 2026-12-24 23:42:53 | `llm-integrator` | 2 | APROVADO | a8b7937739bde8290 |
