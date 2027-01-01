# Tarefa 4.0 — A lista se confere antes de sair, e a seguinte não espera a retro à toa

**Funcionalidade:** specs-em-paralelo · **Depende de:** 5.0
**Subagentes obrigatórios:** `privacy-guardian`
**Porte:** pequeno

## Objetivo

O `criar-tasks` mede se a lista termina larga, e diz se pode gerar as tarefas da seguinte com a atual ainda construindo.

## Contexto necessário

- `techspec.md` §5.5; `prd.md` RF3, RF4, RF15
- `cenarios.md`, parte A (`lista.ts`, `--pode-gerar-tarefas`) e parte E
- `estado.ts`: `lerDependencias` (lê a seção inteira: é o defeito da RF15.4) e a linha 345, das specs sem `retro.md`
- O `distribuir`, de `linhas.ts`; os andares, de `maquina.ts`
- A F7: uma tabela de apoio na seção de dependências prendeu a 9.0
- `.claude/rules/40-testes.md`. Cada id da tabela de testes está no `cenarios.md`, parte B ou C, com a mutação que o derruba

## Subtarefas

- [ ] 4.1 — `lista.ts`: três linhas, 145 e 105 min, a cadeia, o arquivo que enfileira, o último terço e `**Fim estreito:**`
- [ ] 4.2 — `estado.ts`: `--pode-gerar-tarefas` e só a primeira tabela da seção
- [ ] 4.3 — As fixtures: o `tasks.md` e os "Arquivos previstos" da F7 e de `telas-do-professor`, da árvore
- [ ] 4.4 — `criar-tasks`: os três comandos, a reserva, a retro que chega depois; o modelo do `tasks.md` com `**Migrations reservadas:**`
- [ ] 4.5 — `arquiteto.md`: a espera da retro, o `Arquiteto 2`, `maquina.ts parada` e "que veio no `PEDIDO`"
- [ ] 4.6 — Testes

## Arquivos previstos

|Arquivo|Novo ou alterado|
|---|---|
|`tools/processo/lista.ts`|novo|
|`tools/processo/lista.test.ts`|novo|
|`tools/processo/estado.ts`|alterado|
|`tools/processo/estado.test.ts`|alterado|
|`tools/processo/__fixtures__/listas/`|novo|
|`tools/processo/harness/textos-do-criar-tasks.test.ts`|novo|
|`.claude/skills/criar-tasks/SKILL.md`|alterado|
|`.claude/skills/criar-tasks/tasks-template.md`|alterado|
|`.claude/agents/arquiteto.md`|alterado|

## Testes que provam a regra

|Cenário|Tipo|O que prova|O que distingue|Caso|
|---|---|---|---|---|
|RF3.1|unidade|com pendente, pode, com os achados e o `estado.md`|`tasks.md` mais velho na branch de `b`||
|RF3.2|unidade|toda concluída: recusa|com e sem `retro.md` no andar||
|RF3.3|unidade|pousada sem retro: recusa; com retro: pode|andar apagado||
|RF3.4|unidade|retro só na `develop`: recusa|`a` fora do registro||
|RF3.5|unidade|a F0 não trava|sem `estado.md` nem `retro.md`||
|RF3.6|unidade|sem `tasks.md` não conta|as duas em escrita||
|RF4.1|unidade|a seção da retro que chega depois|a frase inteira||
|RF15.1|unidade|a F7 é acusada e cita `Conversa.tsx`; `telas-do-professor` passa|as duas fixtures||
|RF15.2|unidade|`**Fim estreito:**` só com motivo|rótulo vazio||
|RF15.3|unidade|ciclo e dependência que não existe: recusa|dois casos||
|RF15.4|unidade|a segunda tabela não é dependência|mesma seção||
|RF18.1|unidade|`estado.test.ts` passa como está|—||
|Parte E|unidade|os três comandos no `criar-tasks`; no `arquiteto.md`, os dois e "que veio no `PEDIDO`"|os comandos existem||
|Parte A|unidade|a saída diz a cadeia, o arquivo e as linhas paradas|números da F7: 1,4 linha||

## Como testar

- **Dependências:** `estado.test.ts › só a seção de dependências conta: tabela anterior com o mesmo formato não entra`; a segunda tabela vai depois da primeira
- **Fase, do disco:** `estado.test.ts › lê do disco a validação, a revisão da spec, a retro…` (`repositorio`); para o andar da outra, um `worktree`
- **Simulação:** números conhecidos: F7 dá 1,4 linha parada; `telas-do-professor`, 0,8
- **Texto:** `seguir.test.ts`, `REQUISITOS_DO_TEXTO`
- **Rodar:** `npx vitest run --project unidade tools/processo/lista.test.ts`
- **Armadilha:** a fixture é cópia da árvore, e não exemplo escrito à mão

## Autoconferência

As 13 perguntas do `task-template.md`, respondidas no plano.

## Fora do escopo desta tarefa

O `tempo` e a `retro` (3.0). O passo 11, que manda propor a seguinte (11.0).

## Divergências resolvidas nesta tarefa

Por quem implementa.

## Mutações

Por quem implementa.

## Recomendações sem aplicar

Por quem implementa.
