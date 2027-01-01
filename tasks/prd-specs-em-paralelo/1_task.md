# Tarefa 1.0 — A máquina tem três linhas, e as duas specs as enxergam

**Funcionalidade:** specs-em-paralelo · **Depende de:** nenhuma
**Subagentes obrigatórios:** `infra-guardian`
**Porte:** grande

## Objetivo

A partida e a abertura recusam a linha que outra spec ou correção avulsa ocupa, lendo os quadros de todos os andares. Nasce o registro da máquina: dono de cada spec, número de decisão e paradas.

## Contexto necessário

- `techspec.md` §3, §5.1 (até o item 1), §5.2 (o número de D), §7c, §9; `prd.md` RF5, RF9, RF17, RF18
- `cenarios.md`, parte A: `abrir`, `partida`, `segurar`, `maquina.ts` e "Em todos"; parte C, o modo de forçar a ordem
- `linhas.ts`: `lerQuadro`, `gravarLinha`, `pegarTrava`, `sobATrava`
- A guarda de camadas recusa ciclo: `linhas.ts` e `estado.ts` (na 4.0) importam `maquina.ts`; ele, o `quadro.ts` e o `reserva.ts` não importam nenhum dos dois. O `PREFIXO_DA_BRANCH_DE_SPEC` vai para o `quadro.ts`, e o `estado.ts` o reexporta
- A M2 (`trava-por-ambiente`) já está na branch
- `.claude/rules/40-testes.md`. Cada id da tabela de testes está no `cenarios.md`, parte B ou C, com a mutação que o derruba

## Subtarefas

- [ ] 1.1 — `quadro.ts`: move para lá o quadro e a trava; `linhas.ts` os reexporta, e os testes de hoje não mudam
- [ ] 1.2 — `maquina.ts`: `maquina.json` por renomeação, a trava M (30 s, `comAMaquina`), os quadros dos andares e `avulsa.json`, que só valem se são da branch do próprio andar. O arquivo nasce com todos os campos da §3, com `espera`, `pouso`, `validacao` e `pousada`. A pousada sai do registro quando o `retro.md` dela está na `develop`
- [ ] 1.3 — `reserva.ts`: lê `**Migrations reservadas:**` no `tasks.md` de cada andar e acha a faixa cruzada (a 5.0 e a 7.0 a usam)
- [ ] 1.4 — `abrir` e `partida` recusam o item 1 da §5.1, com o dono; `segurar` e `soltar`, com o item 3
- [ ] 1.5 — `dono`, `--tirar`, `decisao` e `parada`
- [ ] 1.6 — `andares-de-teste.ts`: extrai de `linhas.test.ts` o `andares`, o `andaresComOrigem`, o `rodar`, o `preso` e o `encontroPreso`, e acrescenta a segunda spec e o `flock` da parte C
- [ ] 1.7 — `registrar-decisao` (número e RF12) e `docs/processo-sem-maestri.md`, com o termo testado
- [ ] 1.8 — Testes

## Arquivos previstos

|Arquivo|Novo ou alterado|
|---|---|
|`tools/processo/maquina.ts`|novo|
|`tools/processo/quadro.ts`|novo|
|`tools/processo/reserva.ts`|novo|
|`tools/processo/reserva.test.ts`|novo|
|`tools/processo/andares-de-teste.ts`|novo|
|`tools/processo/maquina.test.ts`|novo|
|`tools/processo/maquina.int.test.ts`|novo|
|`tools/processo/harness/textos-da-maquina.test.ts`|novo|
|`tools/processo/linhas.ts`|alterado|
|`tools/processo/linhas.test.ts`|alterado|
|`tools/processo/estado.ts`|alterado|
|`.claude/skills/registrar-decisao/SKILL.md`|alterado|
|`docs/processo-sem-maestri.md`|alterado|

## Testes que provam a regra

|Cenário|Tipo|O que prova|O que distingue|Caso|
|---|---|---|---|---|
|RF5.1|unidade|a quarta partida é recusada, em `a` e em `b`|duas linhas em `a`, uma em `b`||
|RF5.2|unidade|a avulsa ocupa a 3|o slug na recusa||
|RF5.3|unidade|arquivo copiado não ocupa|um caso por arquivo||
|RF5.4|unidade|checkout parado não ocupa; em abertura, sim|as duas metades||
|RF5.5|unidade|spec sem registro conta|quadro com tarefa||
|RF5.6|unidade|o `segurando` sobrevive à partida|outra tarefa parte||
|RF5.7|processo|depois de reiniciar, a linha segue ocupada|nenhum processo vivo||
|RF5.8|processo|pasta de andar que sumiu: recusa|`git worktree list` ainda a lista||
|RF9.16|processo|`decisao`: seguidos, mesmo título, disco de outro andar|D escrito sem commit||
|RF12.6|unidade|texto do `registrar-decisao`|cada frase||
|RF17.9|processo|duas paradas; limpar uma deixa a outra|terminal recriado, outro id||
|RF17.10|processo|`maestri` que não responde: 5 s|o comando seguinte obtém a trava||
|RF17.11|unidade|`dono` regrava a pousada sem andar|spec nova sem andar: recusa||
|RF18.1|unidade|os testes de hoje passam|com e sem `MAESTRI_TERMINAL_ID`||
|C3|processo|dois `abrir`; `abrir` e partida|as duas ordens||
|C7|processo|duas `decisao`|títulos diferentes||
|C13|processo|`SIGKILL` com a trava na mão|o seguinte a obtém||
|faixa cruzada|unidade|as reservas de dois andares que se cruzam são achadas|encostadas passam; `nenhuma`; linha ausente||
|Parte A|unidade|cada recusa e efeito dos comandos acima, com o parecido que passa|`maquina.json` ilegível fica como estava; a pousada fica até a retro na `develop`||
|Parte D|unidade|"a linha 2 está com a tarefa 5.0…"|por inteiro||
|Parte E|unidade|`maquina.ts dono` em `docs/processo-sem-maestri.md`; `maquina.ts decisao` na skill|o comando citado existe||

## Como testar

- **Andares:** `linhas.test.ts › duas linhas se encontram na spec…` (o `andares`); para a segunda spec, outro `worktree` com `spec/b`
- **Corrida:** `linhas.test.ts › a partida da linha 2 durante o encontro da linha 1 espera…` (`rodar`, `preso`). Espere pela fila em `/proc/locks` (`fila-de-carga.test.ts › lê /proc/locks…`), e nunca por tempo
- **`maestri` falso:** `vigia.test.ts`, `montar`
- **Texto:** `seguir.test.ts`, `REQUISITOS_DO_TEXTO`; o teste também confere que o comando citado existe
- **Rodar:** `npx vitest run --project unidade tools/processo/maquina.test.ts`; `--project processo` para o `.int.test.ts`
- **Armadilha:** o vermelho vem do resultado, e não do prazo

## Autoconferência

As 13 perguntas do `task-template.md`, respondidas no plano.

## Fora do escopo desta tarefa

Prioridade e espera: os itens 2, 4 e 5 (2.0, 3.0). O passo 7 e o protocolo citam `segurar` e `parada` na 11.0. A vez do pouso (7.0).

## Divergências resolvidas nesta tarefa

Por quem implementa.

## Mutações

Por quem implementa.

## Recomendações sem aplicar

Por quem implementa.
