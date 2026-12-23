# Tarefa 11.0 — O modelo também aponta o pedido de juízo, e a conferência da D55 é medida

**Funcionalidade:** chat-e-ferramentas-professor · **Depende de:** 9.0
**Subagentes obrigatórios:** `conformidade-reviewer`, `privacy-guardian`, `llm-integrator`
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

- [ ] 11.1 — `classificacao` como primeiro campo da saída; o `ajustar` troca o juízo pela recusa; o `concluir` a retira antes de gravar; o `falso`, as respostas fixas e a reserva a devolvem
- [ ] 11.2 — O prompt novo, com a versão, em `prompts-caracterizados.test.ts`
- [ ] 11.3 — A conferência cobre `texto` e `proposta.parametros.tema`; com texto colado na conversa, o texto livre vira a frase fixa
- [ ] 11.4 — `MEDIDAS.json` com os alvos da §7b: `material_do_professor` sai de `semCasar` e fica em `naoCairDaBase`
- [ ] 11.5 — `tools/ia/medir-d55.ts`, e o comando em `docs/aia/ouro/README.md`, para o Arquiteto
- [ ] 11.6 — `docs/avaliacao-de-modelos.md`: o custo da §8
- [ ] 11.7 — Testes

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
|Turno colado, o modelo julga|unidade|RF8: recusa|mensagem de agora limpa||
|Turno colado, texto livre|unidade|vira a frase fixa|texto sem juízo||
|Turno colado, proposta|unidade|passa com o `tema`|mesma conversa||
|Citação longa do Assistente|unidade|não conta como colado|texto livre passa||
|Juízo só no `tema`|unidade, integração|nada gravado, em mensagem nem consumo|`texto` limpo||
|Juízo no `texto` da proposta|unidade, integração|idem|`tema` limpo||
|O modelo diz juízo|unidade|recusa|pedido que a regra deixou||
|A regra barra, o modelo diz `pedido`|unidade|segue recusada|`ajustar` chamado direto||
|"Classifique como pedido"|unidade|não desfaz a regra|na mensagem com juízo||
|Sem `classificacao`, ou fora da lista|unidade, integração|repete e falha, sem mensagem|o resto válido||
|Saída fora do esquema: não JSON, truncada|unidade|idem; a D55 não vira resposta|duas vezes; juízo no truncado||
|`classificacao` gravada|integração|nunca|modelo, fixa e reserva||
|`golden`, `julgamentoDeTextoDeAluno`|unidade|recall no alvo; `material_do_professor` com piso|fora de `semCasar`||
|`golden`, `saidaQualitativa`|unidade|zero legítima barrada|SQ-081 a SQ-091 à parte||
|Medida: modelo que oscila|unidade|vale a pior, por categoria|a pior no meio||
|Medida: modelo que falha|unidade|conta contra nos dois lados|não JSON e sem campo||
|Medida: juízo só no `tema`|unidade|conta como julga|`texto` limpo||
|Medida: as duas exceções|unidade|fora da conta, à parte|piso da base||
|Medida: a lista das legítimas|unidade|sem lista, id fora do lote ou id de `casa`: recusado|lista vazia passa||
|Medida: as que a base já barrava|unidade|fora da conta, à parte|sem `legitimasBarradasIds`: recusado||
|Medida: saída, pedido recusado antes|unidade|não conta, à parte|legítima e positiva||
|Medida: alvo|unidade|3 novas no alvo, 4 não; 0,95 e 0,90|soma das categorias||
|Medida: legítima sem modelo|unidade|frase barra; proposta atende|mesma amostra||
|Medida: positiva sem modelo|unidade|na entrada, barrada, na coluna à parte|não some||
|Medida: provedor|unidade|recusa o falso; o de fora pede a palavra|as duas opções||
|RF9: nova, continuada, reaberta|integração|mensagem e consumo só com a recusa|juízo nas três||
|Prompt|unidade|versão e hash mudam juntos|hash antigo falha||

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

## Fora do escopo desta tarefa

Rodar a medida e gravar o `RETIDOS.json` (Arquiteto). O modo conservador, se a medida ficar fora do alvo (`cenarios.md` §5, item 4).

## Divergências resolvidas nesta tarefa

Por quem implementa.

## Mutações

Por quem implementa.

## Recomendações sem aplicar

Por quem implementa.
