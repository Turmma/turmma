# Tarefa 7.0 — Pousa uma de cada vez, com a soma verde

**Funcionalidade:** specs-em-paralelo · **Depende de:** 1.0, 6.0
**Subagentes obrigatórios:** `privacy-guardian`, `infra-guardian`
**Porte:** grande

## Objetivo

Uma spec ou avulsa só valida e pousa com a `develop` nova dentro dela e a esteira verde sobre a soma, e com a vez na mão.

## Contexto necessário

- `techspec.md` §5.4, §7, §7c; `prd.md` RF10, RF11, §7
- `cenarios.md`, parte A (`pouso.ts` e "Em todos"), parte C e parte E
- `esteira.ts`: `situacaoDoFechamento`, `execucoesDoGh`, `ehSoDocumento`; não o altere (a 9.0 altera)
- `portao.ts`: `lerCarimbo`, para o GitHub fora do ar
- `sobATrava`, de `quadro.ts`, e `comAMaquina`, da 1.0. A ordem é Q antes de M
- `reserva.ts` (1.0), para a faixa cruzada; o `migrations.ts` é da 5.0 e não entra aqui
- `.claude/rules/40-testes.md`. Cada id da tabela de testes está no `cenarios.md`, parte B ou C, com a mutação que o derruba

## Subtarefas

- [ ] 7.1 — `trazer`: recusas, merge, `--abort` no conflito (código 4) e no teto, e as linhas que entraram em `docs/lgpd.md`
- [ ] 7.2 — `validar` e `--fim`; `conferir`, na spec e em `correcao/`
- [ ] 7.3 — `pegar`, que confere de novo com a vez; `soltar <dona> [--pousou]`, de qualquer checkout
- [ ] 7.4 — O passo 8 (os seis comandos no lugar do merge à mão) e `validar/SKILL.md`
- [ ] 7.5 — Testes

## Arquivos previstos

|Arquivo|Novo ou alterado|
|---|---|
|`tools/processo/pouso.ts`|novo|
|`tools/processo/pouso.test.ts`|novo|
|`tools/processo/pouso.int.test.ts`|novo|
|`tools/processo/gh-de-teste.ts`|novo|
|`tools/processo/harness/textos-do-pouso.test.ts`|novo|
|`.claude/skills/seguir/passos/8-validacao-e-pouso.md`|alterado|
|`.claude/skills/validar/SKILL.md`|alterado|

## Testes que provam a regra

|Cenário|Tipo|O que prova|O que distingue|Caso|
|---|---|---|---|---|
|RF6.24|unidade|`soltar` sem `--pousou` não grava `pousada`; com ela, grava|o registro antes e depois||
|RF9.17|unidade|`D` repetido: recusa no `conferir`|títulos diferentes||
|RF10.1|unidade|seis recusas do `conferir`|uma por condição||
|RF10.2|unidade|sem GitHub: `trazer` segue, `conferir` pede o carimbo|com e sem carimbo||
|RF10.3|unidade|`validar` sem a `develop`: recusa|—||
|RF10.4|unidade|a vez vale entre spec e avulsa|os dois sentidos||
|RF10.5|processo|`--pousou` no térreo, sem o andar|fora da `develop`; sem a vez||
|RF10.7|processo|avulsa traz a `develop` vermelha; a spec não|documento novo na `develop`||
|RF10.8|unidade|apaga só as reservas da dona|reserva da outra||
|RF10.9|unidade|documento sobre código verde: traz|último commit de documento||
|RF10.10|unidade|com código recebido, exige verde|correndo e verde||
|RF10.11|unidade|uma spec só: como hoje|correndo||
|RF10.12|unidade|a vez da outra; `--fim` libera|—||
|RF10.13|unidade|quando manda validar de novo|código dela, alheio, documento||
|RF10.14|unidade|`b` pousa antes: `a` traz|`a` é a atual||
|RF10.15|processo|sete recusas do `trazer`|árvore e HEAD como estavam||
|RF10.16|unidade|o passo 8 cita os comandos, na ordem|cada um||
|RF11.5|processo|imprime o mapa; nada se não mudou|os dois casos||
|C5|processo|avulsa e spec pedem a vez|—||
|C6|processo|`pegar` e `validar` em dobro|—||
|C8|processo|pouso entre o `conferir` e o `pegar`|o `gh` falso para no sinal||
|C12|processo|`trazer` e encontro|o HEAD tem os dois||
|Parte A|unidade|cada recusa e efeito de `pouso.ts`, com a faixa cruzada|`pegar` de novo regrava||
|Parte E|unidade|`pouso.ts validar` na skill `validar`|o comando existe||

## Como testar

- **`gh`:** a saída real recortada em `__fixtures__/esteira/`, servida por um `gh` falso no `PATH` (`gh-de-teste.ts`, que a 12.0 também usa), como o `npm` de `linhas.test.ts › sem lock novo: npm run typecheck…`
- **Situação da esteira:** `esteira.test.ts › o verde de um commit só de documento posterior ao código vale…`
- **Merge e origem:** `andaresComOrigem`, em `andares-de-teste.ts`
- **Corridas:** a trava segurada pelo teste (parte C); C8 e C12 com arquivo-sinal
- **Rodar:** `npx vitest run --project processo tools/processo/pouso.int.test.ts`
- **Armadilhas:** a fixture sai sem login nem e-mail; em cada recusa, afirme o motivo

## Autoconferência

As 13 perguntas do `task-template.md`, respondidas no plano.

## Fora do escopo desta tarefa

O passo 10 (11.0). O aviso de vez presa no quadro (3.0) e o `--tirar` (1.0). O driver (6.0).

## Divergências resolvidas nesta tarefa

Por quem implementa.

## Mutações

Por quem implementa.

## Recomendações sem aplicar

Por quem implementa.
