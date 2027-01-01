# Tarefa 3.0 — A correção espera na frente, e o quadro mostra a máquina inteira

**Funcionalidade:** specs-em-paralelo · **Depende de:** 2.0
**Subagentes obrigatórios:** `infra-guardian`
**Porte:** grande

## Objetivo

A correção avulsa, ou a da atual, que não acha linha entra numa espera e leva a primeira que se soltar. O quadro mostra as três linhas com o dono, e o tempo de cada uma sai de registro.

## Contexto necessário

- `techspec.md` §3, §5.1 (item 2, "Correção" e quadro), §5.5 (`tempo`), §7c; `prd.md` RF6, RF8, RF16, RF17, §7
- `cenarios.md`, parte A: `avulsa`, `tempo`, `partida`, `encontro`, "Registro e espera"; partes C, D e E
- `maquina.ts` (1.0) e `prioridade.ts` (2.0). O `avulsa.json` que esta tarefa grava tem o formato `Avulsa` de `maquina.ts` (`slug`, `linha`, `desde`), que a 1.0 já lê
- `linhas.ts:598` e `:662`: a comparação com o primeiro pai, que a RF10.17 corrige
- `.claude/rules/40-testes.md`. Cada id da tabela de testes está no `cenarios.md`, parte B ou C, com a mutação que o derruba

## Subtarefas

- [ ] 3.1 — `espera.ts`: o item 2, a fila e quem está à frente
- [ ] 3.2 — `avulsa`, `--soltar` e `--desistir`; o encontro lê a espera e cita o Orquestrador
- [ ] 3.3 — O quadro com as três linhas, os cinco itens em "Partem agora", a marca de arquivo mudado pela atual e a vez presa há mais de 1 h
- [ ] 3.4 — `linhas.jsonl` sob M, com poda de 90 dias, e `tempo` com `--descontar`
- [ ] 3.5 — A `partida` imprime o Orquestrador; os papéis, `corrigir` e `executar-task` respondem ao "que veio no `PEDIDO`" (o `arquiteto.md` é da 4.0)
- [ ] 3.6 — `linhas.ts conferir` usa o `--remerge-diff` também em `correcao/`
- [ ] 3.7 — `retro`: `tempo` e `parada`
- [ ] 3.8 — Testes

## Arquivos previstos

|Arquivo|Novo ou alterado|
|---|---|
|`tools/processo/espera.ts`|novo|
|`tools/processo/espera.test.ts`|novo|
|`tools/processo/espera.int.test.ts`|novo|
|`tools/processo/tempo.ts`|novo|
|`tools/processo/tempo.test.ts`|novo|
|`tools/processo/harness/textos-dos-papeis.test.ts`|novo|
|`tools/processo/linhas.ts`|alterado|
|`tools/processo/linhas.test.ts`|alterado|
|`.claude/skills/retro/SKILL.md`|alterado|
|`.claude/skills/corrigir/SKILL.md`|alterado|
|`.claude/skills/executar-task/SKILL.md`|alterado|
|`.claude/agents/implementador.md`|alterado|
|`.claude/agents/mesa-de-revisao.md`|alterado|
|`.claude/agents/validador.md`|alterado|

## Testes que provam a regra

|Cenário|Tipo|O que prova|O que distingue|Caso|
|---|---|---|---|---|
|RF6.6|unidade|avulsa em espera segura a tarefa das duas|uma livre e duas livres||
|RF6.7|unidade|a segunda é recusada; a primeira recebe|duas em espera||
|RF6.8|unidade|a correção abre a linha que faltava|linha nunca aberta por `a`||
|RF6.9|unidade|atrás da avulsa, o `abrir` é recusado|correção em 2º||
|RF6.10|unidade|a tarefa de `a` não fura a correção de `a`|sem avulsa, linha aberta||
|RF6.11|unidade|correção atrás da avulsa entra em 2º|uma livre||
|RF6.12|unidade|avulsa atrás da correção entra em 2º|uma livre||
|RF6.14|unidade|uma entrada, no mesmo lugar|quem já tem linha não conta||
|RF6.15|processo|andar removido não segura|—||
|RF6.16|processo|correção da validação leva a próxima|`a` toda concluída||
|RF6.22|processo|o encontro cita slug e Orquestrador|avulsa e correção||
|RF6.23|processo|registro perdido avisa, e a spec avança|trava presa, prazo curto||
|RF6.20|unidade|o `abrir` de `b` com correção na espera: recusado|`b` sem correção na fila; última linha livre||
|RF8.1|processo|as mesmas três linhas, dos dois andares|arquivo mudado por `a`||
|RF8.2|unidade|"Partem agora" só lista o que parte|tarefa que a partida recusa||
|RF10.6|unidade|vez presa: `--tirar` solta; 1 h avisa|dois casos||
|RF10.17|processo|merge com código da `develop` passa no `conferir`|`spec/`, `correcao/` e a resolução à mão||
|RF16.1|unidade|os minutos somam o intervalo|hora dada, intervalo aberto||
|RF16.2|unidade|três motivos, cada um com os minutos|motivo que muda no meio||
|RF16.3|unidade|`--descontar`|todas as linhas||
|RF16.4|unidade|a `retro` cita; 90 dias saem|um caso cada||
|RF17.8|unidade|a `partida` e os papéis|nome de `b`||
|RF18.1|unidade|os testes de hoje passam|—||
|Parte A|unidade|`avulsa`: fora de `correcao/`; linha em uso com outra livre, e diz qual; `--soltar` e `--desistir` sem nada a tirar|um caso cada, com o que passa||
|Parte A|unidade|avulsa sem registro grava `Orquestrador`; `tempo` sem registro e com intervalo ilegível|três casos||
|Parte D|unidade|"a correção <slug> espera linha desde…" e "Sem linha livre: a correção…"|por inteiro||
|Parte E|unidade|`linhas.ts tempo` e `maquina.ts parada` na `retro`|os comandos existem||
|C2|processo|avulsa e partida|as duas ordens||
|C4|processo|`--desistir` e partida|duas livres||

## Como testar

- **Espera:** os casos de `prioridade.test.ts` (2.0), com `espera[]` gravada
- **Conferir:** `linhas.test.ts › a linha que traz outra linha por merge só é cobrada…` e `› a correção avulsa se confere no andar dela…`; a resolução à mão, `conferir-entregas.test.ts › o merge com conflito resolvido em código, sem marca…`
- **Tempo:** hora dada por `opcoes.agora`, nunca `Date.now()`
- **Papéis:** a lista de arquivos da parte E, e um `grep` de "ao Orquestrador" justificado no documento
- **Rodar:** `npx vitest run --project unidade tools/processo/espera.test.ts`
- **Armadilha:** com uma linha livre, a recusa pode vir do item 5: afirme o motivo

## Autoconferência

As 13 perguntas do `task-template.md`, respondidas no plano.

## Fora do escopo desta tarefa

O `arquiteto.md` e a lista (4.0). Os comandos de pouso (7.0). O passo 10, que cita `avulsa` (11.0).

## Divergências resolvidas nesta tarefa

Por quem implementa.

## Mutações

Por quem implementa.

## Recomendações sem aplicar

Por quem implementa.
