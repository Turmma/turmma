# Tarefa 2.0 — A spec atual tem prioridade, e as duas não mexem no mesmo arquivo

**Funcionalidade:** specs-em-paralelo · **Depende de:** 1.0
**Subagentes obrigatórios:** `infra-guardian`
**Porte:** grande

## Objetivo

A linha que a atual não consegue usar vai para a seguinte; quando a atual volta a precisar, leva a próxima que se soltar. Tarefas que se tocam não correm juntas, de uma spec para a outra.

## Contexto necessário

- `techspec.md` §5.1, §7c; `prd.md` RF6, RF7, RF18, §7
- `cenarios.md`, parte A (`abrir`, `partida`, `encontro`, "Registro e espera"), parte C e parte D
- `linhas.ts`: `porQueNaoJuntas`, `situacaoDasPendentes`, `distribuir`, `lerPlano`, `partidaSobATrava`
- `maquina.ts` e `andares-de-teste.ts`, da 1.0. O item 2 (a espera) é da 3.0: aqui a ordem dos itens já o deixa no lugar
- `.claude/rules/40-testes.md`. Cada id da tabela de testes está no `cenarios.md`, parte B ou C, com a mutação que o derruba

## Subtarefas

- [ ] 2.1 — `plano.ts`: move para lá o plano e o `distribuir`; `linhas.ts` os reexporta
- [ ] 2.2 — `construcaoDesde` no primeiro `abrir`, depois das recusas e antes do quadro; quem é a atual
- [ ] 2.3 — Item 4: o mesmo arquivo, dois troncos ou sem caminho, entre specs, nos dois sentidos
- [ ] 2.4 — Item 5: o plano **commitado** da atual, sem as seguradas nem as que colidem com o que a seguinte tem em curso. Vale para tarefa, correção da seguinte e `abrir`
- [ ] 2.5 — O encontro cita o Orquestrador da outra quando a tarefa dela ficou pronta
- [ ] 2.6 — Testes

## Arquivos previstos

|Arquivo|Novo ou alterado|
|---|---|
|`tools/processo/plano.ts`|novo|
|`tools/processo/prioridade.ts`|novo|
|`tools/processo/prioridade.test.ts`|novo|
|`tools/processo/prioridade.int.test.ts`|novo|
|`tools/processo/linhas.ts`|alterado|
|`tools/processo/linhas.test.ts`|alterado|

## Testes que provam a regra

|Cenário|Tipo|O que prova|O que distingue|Caso|
|---|---|---|---|---|
|RF6.1|unidade|atual sem tarefa pronta: `b` parte|—||
|RF6.2|unidade|uma livre e uma pronta: recusada; duas livres: parte|os dois números||
|RF6.3|unidade|a pronta que colide com `b` não segura|outra tarefa de `b`||
|RF6.4|unidade|a segurada não segura; `tudo` também|um caso por forma||
|RF6.5|processo|a próxima linha solta vai para `a`|as três ocupadas||
|RF6.13|unidade|`abrir` recusado não grava a data|registro antes e depois||
|RF6.17|unidade|correção de `b` com tarefa de `a` pronta: recusada|uma linha livre||
|RF6.18|unidade|`a` abriu antes, `b` partiu antes: a linha é de `a`|morte entre registro e quadro||
|RF6.19|unidade|sem registro é a mais nova; sem andar nunca é a atual|um caso por metade||
|RF6.20|unidade|o `abrir` de `b` na última linha: recusado|só tarefa pronta em `a`; a espera é da 3.0||
|RF6.21|processo|o encontro cita quem avisar|sem tarefa pronta, não cita||
|RF6.24|unidade|quem é a atual depois do pouso|`pousada` gravada no registro; o `soltar` é da 7.0||
|RF6.25|unidade|vale o plano commitado|`tasks.md` apagado no disco||
|RF7.1|unidade|as cinco recusas, com spec, tarefa e arquivo|um caso por motivo||
|RF7.2|unidade|o mesmo no outro sentido|`b` em curso||
|RF7.3|unidade|o par que não se toca parte|sem autorização||
|RF7.4|unidade|colide com a pronta ainda sem linha: recusada|nenhuma em curso||
|RF18.1|unidade|os testes de hoje passam|sem mudar o que afirmam||
|RF18.2|unidade|uma spec: as mesmas partidas|a lista da F7||
|C1|processo|a última linha, nas duas ordens|cada ordem, um vencedor||
|C9|processo|liberação em `a` e partida de `b`|encontro antes, e preso||
|C10|processo|encontro e partida na mesma linha|—||
|C11|processo|a verificação do encontro não prende `b`|outra linha||
|Parte A|unidade|dois quadros sem registro: desempate pelo nome da spec|os dois nomes||
|Parte D|unidade|"a 4.0 não corre ao lado…" e "<spec> é a atual e tem…"|por inteiro||

## Como testar

- **Plano:** `linhas.test.ts › pendente só é livre com as dependências concluídas…` e a fábrica `tarefa()`
- **Andares e partida:** `linhas.test.ts › o quadro diz quem parte, e a partida recusa o que não corre junto`, com a segunda spec de `andares-de-teste.ts`
- **Encontro preso:** `linhas.test.ts › dois encontros ao mesmo tempo…` (`encontroPreso`)
- **C1:** a trava segurada pelo teste, como na 1.0
- **Rodar:** `npx vitest run --project unidade tools/processo/prioridade.test.ts`
- **Armadilha:** uma recusa anterior responde pela sua. Afirme o motivo, e não só o código 1
- **Mutação por item:** tirar um item deixa só o caso dele vermelho

## Autoconferência

As 13 perguntas do `task-template.md`, respondidas no plano.

## Fora do escopo desta tarefa

A espera, a avulsa, o quadro e o tempo (3.0). A vez do pouso (7.0). O texto do passo 11 (11.0).

## Divergências resolvidas nesta tarefa

Por quem implementa.

## Mutações

Por quem implementa.

## Recomendações sem aplicar

Por quem implementa.
