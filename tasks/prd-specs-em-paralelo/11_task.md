# Tarefa 11.0 — Dois Orquestradores conduzem sem se atropelar

**Funcionalidade:** specs-em-paralelo · **Depende de:** 2.0, 3.0, 4.0, 7.0
**Subagentes obrigatórios:** `infra-guardian`
**Porte:** grande

## Objetivo

Cada Orquestrador sabe qual spec é a dele, com a sua vigia e a sua limpeza, e os passos do `/seguir` dizem como conduzir duas specs.

## Contexto necessário

- `techspec.md` §9, §12 (dois Maestros); `prd.md` RF1, RF2, RF17, RF18
- `cenarios.md`, parte E: as linhas do `seguir/`, do `protocolo.md`, do `time.md` e da `vigia`
- `vigia.ts`; `contexto-inicial.sh`; os passos 6 e 9, com o comando da limpeza
- `maquina.ts parada` (1.0): o `maestri floor status` publica no andar do terminal que chama. O texto que manda usar a `parada` diz que ela roda num terminal do térreo
- A resposta do Orquestrador sobre dois terminais Maestro (`estado.md`). Não dá: o `PEDIDO de comando` entra no passo 11
- `SKILL.md`, `protocolo.md` e passo 6 somam 23.999 B, e o teto é 24.000
- Entrada do registro com `orquestrador` vazio é spec sem dono (o primeiro `abrir` da 2.0 a cria): os passos que registram o dono e a `vigia` a tratam assim
- `.claude/rules/40-testes.md`. Cada id da tabela de testes está no `cenarios.md`, parte B ou C, com a mutação que o derruba

## Subtarefas

- [ ] 11.1 — **Primeiro**, os cortes que a parte E nomeia, medidos
- [ ] 11.2 — O início de sessão: dono pelo terminal, a retro da que pousou, `limpeza-2.json`
- [ ] 11.3 — `vigia.ts` e `vigia-pre-run.sh`: os pares das linhas, o Arquiteto e a vez do Validador do seu; com um só dono, como hoje
- [ ] 11.4 — O passo 11; os passos 3, 6, 7, 9 e 10; `SKILL.md`, `protocolo.md`, `time.md` e a `vigia`
- [ ] 11.5 — Testes

## Arquivos previstos

|Arquivo|Novo ou alterado|
|---|---|
|`tools/processo/vigia.ts`|alterado|
|`tools/processo/vigia.test.ts`|alterado|
|`tools/processo/vigia-pre-run.sh`|novo|
|`tools/processo/dois-orquestradores.int.test.ts`|novo|
|`tools/processo/harness/seguir.test.ts`|alterado|
|`.claude/hooks/contexto-inicial.sh`|alterado|
|`.claude/skills/vigia/SKILL.md`|alterado|
|`.claude/skills/seguir/SKILL.md`|alterado|
|`.claude/skills/seguir/protocolo.md`|alterado|
|`.claude/skills/seguir/time.md`|alterado|
|`.claude/skills/seguir/passos/3-time-e-andar.md`|alterado|
|`.claude/skills/seguir/passos/6-tarefa.md`|alterado|
|`.claude/skills/seguir/passos/7-paradas.md`|alterado|
|`.claude/skills/seguir/passos/9-vigia-e-contexto.md`|alterado|
|`.claude/skills/seguir/passos/10-avulsos.md`|alterado|
|`.claude/skills/seguir/passos/11-duas-specs.md`|novo|

## Testes que provam a regra

|Cenário|Tipo|O que prova|O que distingue|Caso|
|---|---|---|---|---|
|RF1.1|unidade|o passo 11 propõe a seguinte|cada frase||
|RF2.1|validação|as horas da F7f no `estado.md`|—||
|RF17.1|processo|a limpeza de um não conta para o outro|o arquivo de hoje||
|RF17.2|unidade e processo|a rotina de cada dono|passo 6 e passo 9 em separado||
|RF17.3|processo|"a retro de `a`", e não `b`; sem dono, como hoje|o inverso; retro na `develop`||
|RF17.4|unidade|quem acorda a vigia de `b`|par de `a`; par, Arquiteto e Validador de `b`||
|RF17.5|unidade|Validador na vez de `a`: acorda|—||
|RF17.6|processo|o pre-run acha terminal e andar|nenhum caminho de usuário||
|RF17.7|processo|o início diz a spec e o andar; sem registro, os donos|antes e depois do `dono`||
|RF18.1|unidade|`vigia.test.ts` passa como está|—||
|RF18.3|unidade|uma spec, só o Validador: não acorda|—||
|Parte E|unidade|o termo de cada linha, e o comando citado existe|`segurar`, `parada`, `avulsa` e os quatro do pouso||
|orçamento|unidade|os três arquivos em até 24.000 B|o caso de hoje||

## Como testar

- **Início de sessão:** `vigia.test.ts › source clear, sem papel, no térreo: grava a feita agora e mantém a pedida` (`terreo`, `iniciar`)
- **Limpeza:** `› %s: roda no térreo, grava a pedida de agora e dispara a rotina` (`rodarOComando`)
- **Vigia:** `› com o time trabalhando e a limpeza em dia…` (`montar`, o `maestri` falso); a fixture com `Orquestrador 2` sai do `maestri list` real, recortada
- **Textos e bytes:** `seguir.test.ts › os três acima de 24.000 B…` e `REQUISITOS_DO_TEXTO`
- **Rodar:** `npx vitest run --project unidade tools/processo/vigia.test.ts tools/processo/harness/seguir.test.ts`
- **Armadilha:** o passo 6 não pode citar o passo 3 (`› o passo 3 quebrado em duas linhas…`)

## Autoconferência

As 13 perguntas do `task-template.md`, respondidas no plano.

## Fora do escopo desta tarefa

O passo 8 (7.0). O `arquiteto.md` e o `criar-tasks` (4.0). Os outros papéis (3.0).

## Divergências resolvidas nesta tarefa

Por quem implementa.

## Mutações

Por quem implementa.

## Recomendações sem aplicar

Por quem implementa.
