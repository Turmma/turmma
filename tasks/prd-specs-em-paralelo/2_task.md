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

- [x] 2.1 — `plano.ts`: move para lá o plano e o `distribuir`; `linhas.ts` os reexporta
- [x] 2.2 — `construcaoDesde` no primeiro `abrir`, depois das recusas e antes do quadro; quem é a atual
- [x] 2.3 — Item 4: o mesmo arquivo, dois troncos ou sem caminho, entre specs, nos dois sentidos
- [x] 2.4 — Item 5: o plano **commitado** da atual, sem as seguradas nem as que colidem com o que a seguinte tem em curso. Vale para tarefa, correção da seguinte e `abrir`
- [x] 2.5 — O encontro cita o Orquestrador da outra quando a tarefa dela ficou pronta
- [x] 2.6 — Testes

## Arquivos previstos

|Arquivo|Novo ou alterado|
|---|---|
|`tools/processo/plano.ts`|novo|
|`tools/processo/prioridade.ts`|novo|
|`tools/processo/prioridade.test.ts`|novo|
|`tools/processo/prioridade.int.test.ts`|novo|
|`tools/processo/linhas.ts`|alterado|
|`tools/processo/maquina.ts`|alterado|
|`tools/processo/maquina.test.ts`|alterado|
|`tools/processo/maquina.int.test.ts`|alterado|

## Testes que provam a regra

|Cenário|Tipo|O que prova|O que distingue|Caso|
|---|---|---|---|---|
|RF6.1|unidade|atual sem tarefa pronta: `b` parte|—|`prioridade.test.ts` › sem tarefa pronta na atual, a seguinte leva a última linha|
|RF6.2|unidade|uma livre e uma pronta: recusada; duas livres: parte|os dois números|`prioridade.test.ts` › uma linha livre e uma tarefa pronta|
|RF6.3|unidade|a pronta que colide com `b` não segura|outra tarefa de `b`|`prioridade.test.ts` › a pronta que se toca com o que a seguinte tem em curso|
|RF6.4|unidade|a segurada não segura; `tudo` também|um caso por forma|`prioridade.test.ts` › a tarefa segurada não segura a linha (`3` e `tudo`)|
|RF6.5|processo|a próxima linha solta vai para `a`|as três ocupadas|`prioridade.int.test.ts` › a linha que a seguinte solta vai para a atual|
|RF6.13|unidade|`abrir` recusado não grava a data|registro antes e depois|`prioridade.test.ts` › o `abrir` recusado, pela prioridade ou pelo commit a mais|
|RF6.17|unidade|correção de `b` com tarefa de `a` pronta: recusada|uma linha livre|`prioridade.test.ts` › a correção da seguinte também não leva a linha|
|RF6.18|unidade|`a` abriu antes, `b` partiu antes: a linha é de `a`|morte entre registro e quadro|`prioridade.test.ts` › a que abriu antes é a atual; o `abrir` que morre ao gravar o quadro|
|RF6.19|unidade|sem registro é a mais nova; sem andar nunca é a atual|um caso por metade|`prioridade.test.ts` › a spec com quadro e sem registro; a spec registrada sem andar|
|RF6.20|unidade|o `abrir` de `b` na última linha: recusado|só tarefa pronta em `a`; a espera é da 3.0|`prioridade.test.ts` › o `abrir` da seguinte na última linha|
|RF6.21|processo|o encontro cita quem avisar|sem tarefa pronta, não cita|`prioridade.int.test.ts` › o encontro de `b` cita o Orquestrador de `exemplo`|
|RF6.24|unidade|quem é a atual depois do pouso|`pousada` gravada no registro; o `soltar` é da 7.0|`prioridade.test.ts` › a pousada deixa de ser a atual|
|RF6.25|unidade|vale o plano commitado|`tasks.md` apagado no disco|`prioridade.test.ts` › vale o plano commitado da atual|
|RF7.1|unidade|as cinco recusas, com spec, tarefa e arquivo|um caso por motivo|`prioridade.test.ts` › recusada com a spec, a tarefa e o arquivo (cinco casos)|
|RF7.2|unidade|o mesmo no outro sentido|`b` em curso|`prioridade.test.ts` › a atual também é recusada|
|RF7.3|unidade|o par que não se toca parte|sem autorização|`prioridade.test.ts` › o par que não se toca parte; o tronco de um lado só|
|RF7.4|unidade|colide com a pronta ainda sem linha: recusada|nenhuma em curso|`prioridade.test.ts` › a que se toca com uma pronta da atual|
|RF18.1|unidade|os testes de hoje passam|sem mudar o que afirmam|`linhas.test.ts`, `linhas-sinal.test.ts`, `estado.test.ts` e `vigia.test.ts`, sem mudança|
|RF18.2|unidade|uma spec: as mesmas partidas|a lista da F7|`prioridade.test.ts` › com a lista da F7 em três linhas|
|C1|processo|a última linha, nas duas ordens|cada ordem, um vencedor|`prioridade.int.test.ts` › C1. (as duas ordens)|
|C9|processo|liberação em `a` e partida de `b`|encontro antes, e preso|`prioridade.int.test.ts` › C9. (antes e preso)|
|C10|processo|encontro e partida na mesma linha|—|`prioridade.int.test.ts` › C10.|
|C11|processo|a verificação do encontro não prende `b`|outra linha|`prioridade.int.test.ts` › C11.|
|Parte A|unidade|dois quadros sem registro: desempate pelo nome da spec|os dois nomes|`prioridade.test.ts` › dois quadros sem registro se desempatam pelo nome|
|Parte D|unidade|"a 4.0 não corre ao lado…" e "<spec> é a atual e tem…"|por inteiro|`prioridade.test.ts` › uma linha livre e uma tarefa pronta; o mesmo arquivo|

## Como testar

- **Plano:** `linhas.test.ts › pendente só é livre com as dependências concluídas…` e a fábrica `tarefa()`
- **Andares e partida:** `linhas.test.ts › o quadro diz quem parte, e a partida recusa o que não corre junto`, com a segunda spec de `andares-de-teste.ts`
- **Encontro preso:** `linhas.test.ts › dois encontros ao mesmo tempo…` (`encontroPreso`)
- **C1:** a trava segurada pelo teste, como na 1.0
- **Rodar:** `npx vitest run --project unidade tools/processo/prioridade.test.ts`
- **Armadilha:** uma recusa anterior responde pela sua. Afirme o motivo, e não só o código 1
- **Mutação por item:** tirar um item deixa só o caso dele vermelho

## Autoconferência

As 13 perguntas do `task-template.md`:

1. **Mutações:** seção "Mutações", com as dos `cenarios.md` e as linhas de guarda sem condição.
2. **Texto na tela:** não há tela; os textos são da CLI e os testes os leem.
3. **O que distingue:** cada caso tem o segundo dado (duas livres, outra tarefa de `b`, os dois lados do tronco).
4. **Checagem anterior:** as recusas de dentro da spec vêm antes; os casos afirmam o texto da recusa, e seguram ou abandonam o que responderia no lugar.
5. **Resultado:** saída, quadro e registro gravados.
6. **Guarda nova:** nenhuma regra de lint nem teste estrutural.
7. **Comentários:** os de `plano.ts`, `prioridade.ts` e os novos de `linhas.ts` e `maquina.ts`, relidos contra o código.
8. **Divergência:** as linhas apontam para trechos escritos nesta tarefa.
9. **Peça existente:** `porQueNaoJuntas` e `distribuir` (movidos), `comAMaquina`, `ocupacoes`, `quadroValido` e `tenta`.
10. **Ao mesmo tempo:** C1 nas duas ordens, C9, C10 e C11, em processos separados.
11. **Isolamento:** ferramenta de processo, sem banco nem dado de escola.
12. **Guardiões (`infra-guardian`):** a decisão que grava roda sob as travas Q e M; o quadro e o registro alheios são gravados por renomeação; `maquina.json` só ganha a entrada da spec, e o código anterior lê o mesmo formato. Sem rate limit, fila, IA, migration nem índice.
13. **Número medido:** nenhum.

## Fora do escopo desta tarefa

A espera, a avulsa, o quadro e o tempo (3.0). A vez do pouso (7.0). O texto do passo 11 (11.0).

## Divergências resolvidas nesta tarefa

|Divergência|Motivo|Onde está na spec|
|---|---|---|
|O primeiro `abrir` de uma spec sem dono a põe no registro com `orquestrador` vazio; quem avisa lê o vazio como `Orquestrador`|a `construcaoDesde` precisa de uma entrada, e o nome padrão faria o andar parecer ter dono|`techspec.md` §5.1, o parágrafo depois de "A atual"; `cenarios.md`, parte A, "Registro e espera"; `11_task.md`, "Contexto necessário"|
|O `encontro` pega a trava da máquina no fim, depois de a linha se soltar, e não só para o registro de tempo|ler o quadro da outra e o registro para dizer quem avisar|`techspec.md` §5.1; `cenarios.md`, parte A, `encontro`|
|O `encontro` cita cada outra spec, atual ou seguinte, só quando a partida dela aceitaria uma tarefa agora|citar a seguinte que o item 5 recusaria manda o Orquestrador tentar à toa|`techspec.md` §5.1; `cenarios.md`, parte A, `encontro`|
|Textos que a parte D não trazia: a colisão com a pronta da atual, os dois troncos e a tarefa sem caminho|a RF7.1 pede spec, tarefa e arquivo em cada recusa|`techspec.md` §5.1; `cenarios.md`, parte D|
|Os cenários RF5.5 (`maquina.test.ts`) e C3 (`maquina.int.test.ts`), da 1.0, mudaram de montagem, sem mudar o que afirmam: o primeiro esvazia o registro, o segundo segura a 3.0 de `exemplo`|o `abrir` agora grava no registro, e o item 5 passou a alcançar o `abrir` de `b`|`cenarios.md`: não descreve a montagem|

## Mutações

--faltando: 17 linhas (75 blocos, 17 motivos)

Motivos do que o `--faltando` lista sem bloco:

- **`plano.ts`, o que veio de `linhas.ts` sem mudar** (conferido linha a linha, com `grep -qxF`, contra o `linhas.ts` do commit anterior: 24, 33 a 41, 48, 56, 61, 82, 101, 106 a 110, 130, 133, 149, 154 e 155): `linhas.test.ts` segue a provar, sem asserção mudada. Os termos: `/^[\w.@-]+(\/[\w.@*[\]-]+)+\/?$/.test(candidato)`, `/^[\w.@-]+\/$/.test(candidato)`, `/^[\w@-][\w.@-]*\.[A-Za-z0-9]*[A-Za-z][A-Za-z0-9]*$/.test(candidato)`, `a === b`, `(a.endsWith('/') && b.startsWith(a))`, `a.endsWith('/')`, `b.startsWith(a)`, `(b.endsWith('/') && a.startsWith(b))`, `b.endsWith('/')`, `a.startsWith(b)`, `!uma.paralelaCom.includes(outra.numero)`, `!outra.paralelaCom.includes(uma.numero)`, `tarefa.feita`, `emCurso.includes(tarefa.numero)`, `motivo === undefined`, `motivo === null`.
- **`TRONCO`, no `--alternativas` (`^`, `\/`, `\.ts$`):** a expressão veio de `linhas.ts` sem mudar; quem a prova é o caso do tronco de `linhas.test.ts`.
- **`plano.ts` 116:** `seguradaDa` só ganhou `export`; os casos da tarefa segurada, em `maquina.test.ts`, seguem a provar. Os termos: `(item) => item.tarefa === 'tudo'`, `item.tarefa === numero`.
- **`prioridade.ts`, `!andar.branch.includes(SUFIXO_DA_LINHA)`:** o quadro de um andar de linha nunca vale (o `spec` dele é o da spec) e `spec/<func>--l<n>` não tem plano: sem o termo nada muda de resultado, só há leitura a mais.
- **`prioridade.ts`, `nomeDaAtual === null`:** sem atual, a lista de prontas sai vazia e nada se recusa; o termo poupa a leitura e estreita o tipo.

```mutacao
arquivo: tools/processo/linhas.ts
teste: tools/processo/prioridade.test.ts › da seguinte na última linha, com tarefa pronta na atual
- if (daAtual !== null) return recusa(daAtual)
```
```mutacao
arquivo: tools/processo/linhas.ts
teste: tools/processo/prioridade.test.ts › a que abriu antes é a atual
- registrarConstrucao(registro, funcionalidade, desde)
```
```mutacao
arquivo: tools/processo/linhas.ts
teste: tools/processo/prioridade.test.ts › a que abriu antes é a atual
- registrarConstrucao(registro, funcionalidade, desde)
-     gravar()
+ registrarConstrucao(registro, funcionalidade, desde)
```
```mutacao
arquivo: tools/processo/linhas.ts
teste: tools/processo/prioridade.test.ts › recusado, pela prioridade ou pelo commit a mais
falha: toEqual(antes)
- return comAMaquina(raiz, opcoes, ({ registro, andares, gravar }): Resultado | Abertura => {
+ return comAMaquina(raiz, opcoes, ({ registro, andares, gravar }): Resultado | Abertura => {
+     registrarConstrucao(registro, funcionalidade, new Date().toISOString())
+     gravar()
```
```mutacao
arquivo: tools/processo/linhas.ts
teste: tools/processo/maquina.test.ts › a segurada não parte, com o motivo
- return segurada === undefined ? null : `a ${String(tarefa)}.0 está segurada: ${segurada.motivo}. Solte com \`node tools/processo/linhas.ts soltar ${String(segurada.tarefa)}\``
+ return null
```
```mutacao
arquivo: tools/processo/linhas.ts
teste: tools/processo/maquina.test.ts › segura todas as tarefas da spec
- const segurada = tarefa === null ? undefined : seguradaDa(quadro.segurando ?? [], tarefa)
+ const segurada = seguradaDa(quadro.segurando ?? [], tarefa ?? 0)
```
```mutacao
arquivo: tools/processo/linhas.ts
teste: tools/processo/prioridade.test.ts › uma linha livre e uma tarefa pronta
- const negada = recusaDaSegurada(quadro, tarefa) ?? recusaPelaPrioridade(raiz, { registro, andares }, funcionalidade, pedida)
+ const negada = recusaDaSegurada(quadro, tarefa)
```
```mutacao
arquivo: tools/processo/linhas.ts
teste: tools/processo/prioridade.test.ts › uma linha livre e uma tarefa pronta
- if (negada !== null) return recusa(negada)
```
```mutacao
arquivo: tools/processo/linhas.ts
teste: tools/processo/maquina.int.test.ts › C3. o `abrir` de `b` e a partida de `a`
- const oQue = pedida !== null ? `tarefa ${String(pedida.numero)}.0 — ${pedida.titulo}\n  documento: tasks/prd-${funcionalidade}/${String(pedida.numero)}_task.md` : `correção ${correcao ?? ''}`
+ const oQue = `correção ${correcao ?? ''}`
```
```mutacao
arquivo: tools/processo/linhas.ts
teste: tools/processo/prioridade.int.test.ts › C1. a correção da atual
- return comAMaquina(raiz, opcoes, ({ registro, andares }): Resultado => {
-     const deOutra = recusaDaLinhaDeOutra(ocupacoes(andares), numero, spec)
+ const antes = ocupacoes((await import('./maquina.ts')).andaresDoGit(raiz))
+   return comAMaquina(raiz, opcoes, ({ registro, andares }): Resultado => {
+     const deOutra = recusaDaLinhaDeOutra(antes, numero, spec)
```
```mutacao
arquivo: tools/processo/linhas.ts
teste: tools/processo/prioridade.int.test.ts › C10. a partida da seguinte na mesma linha
- const { veredito, comando, prazoMs } = await verificarOMerge(checkout, antes, opcoes)
+ gravarLinha(raiz, spec, numero, (atual) => (atual === undefined ? null : { ...atual, tarefa: null, correcao: null, desde: null }))
+   const { veredito, comando, prazoMs } = await verificarOMerge(checkout, antes, opcoes)
```
```mutacao
arquivo: tools/processo/linhas.ts
teste: tools/processo/prioridade.int.test.ts › C11. a verificação do encontro não prende
- const { veredito, comando, prazoMs } = await verificarOMerge(checkout, antes, opcoes)
+ await pegarTrava(join(raiz, '.git/educa/maquina.lock'), 1000)
+   const { veredito, comando, prazoMs } = await verificarOMerge(checkout, antes, opcoes)
```
```mutacao
arquivo: tools/processo/linhas.ts
teste: tools/processo/prioridade.int.test.ts › cita o Orquestrador de
- const lido = await comAMaquina(raiz, opcoes, (maquina) => quemAvisar(raiz, maquina, funcionalidade))
+ const lido = await comAMaquina(raiz, opcoes, () => '')
```
```mutacao
arquivo: tools/processo/linhas.ts
teste: tools/processo/prioridade.test.ts › que não consegue a trava da máquina
- return typeof lido === 'string' ? lido : `${semVer} ${lido.texto}`
+ return typeof lido === 'string' ? lido : ''
```
```mutacao
arquivo: tools/processo/linhas.ts
teste: tools/processo/prioridade.int.test.ts › cita o Orquestrador de
falha: not.toContain('\n\n\n')
- ...(aviso === '' ? [] : [aviso]),
+ aviso,
```
```mutacao
arquivo: tools/processo/maquina.ts
teste: tools/processo/prioridade.test.ts › uma linha livre e uma tarefa pronta
- Array.from({ length: MAXIMO_DE_LINHAS }, (_, indice) => indice + 1).filter((linha) => !emUso.some((ocupacao) => ocupacao.linha === linha))
+ Array.from({ length: MAXIMO_DE_LINHAS }, (_, indice) => indice + 1)
```
```mutacao
arquivo: tools/processo/plano.ts
teste: tools/processo/prioridade.test.ts › a da atual sem caminho
- if (tarefa.arquivos.length === 0) return { semCaminho: tarefa }
```
```mutacao
arquivo: tools/processo/plano.ts
teste: tools/processo/prioridade.test.ts › a pasta que cobre o arquivo
- if (comum !== undefined) return { arquivo: arquivo.length <= comum.length ? arquivo : comum }
+ if (comum !== undefined) return { arquivo }
```
```mutacao
arquivo: tools/processo/plano.ts
teste: tools/processo/prioridade.test.ts › o tronco de um lado só
- return daUma !== undefined && daOutra !== undefined ? { tronco: [daUma, daOutra] } : null
+ return daOutra !== undefined ? { tronco: [daUma ?? '', daOutra] } : null
```
```mutacao
arquivo: tools/processo/plano.ts
teste: tools/processo/linhas.test.ts › só com a autorização do Arquiteto
- return daUma !== undefined && daOutra !== undefined ? { tronco: [daUma, daOutra] } : null
+ return daUma !== undefined ? { tronco: [daUma, daOutra ?? ''] } : null
```
```mutacao
arquivo: tools/processo/plano.ts
teste: tools/processo/linhas.test.ts › só com a autorização do Arquiteto
- if (toque === null) return null
+ if (toque === null) return 'se tocam'
```
```mutacao
arquivo: tools/processo/plano.ts
teste: tools/processo/linhas.test.ts › só com a autorização do Arquiteto
- if ('semCaminho' in toque) return `a ${String(toque.semCaminho.numero)}.0 não declara caminho em "Arquivos previstos"`
```
```mutacao
arquivo: tools/processo/plano.ts
teste: tools/processo/linhas.test.ts › só com a autorização do Arquiteto
- if ('arquivo' in toque) return `a ${a} e a ${b} preveem ${toque.arquivo}`
```
```mutacao
arquivo: tools/processo/plano.ts
teste: tools/processo/prioridade.test.ts › sem tarefa pronta na outra, não cita ninguém
- if (conteudo === null) return []
```
```mutacao
arquivo: tools/processo/plano.ts
teste: tools/processo/linhas.test.ts › o quadro diz quem parte, e a partida recusa
- arquivos: documento === null ? [] : lerArquivosPrevistos(documento),
+ arquivos: [],
```
```mutacao
arquivo: tools/processo/plano.ts
teste: tools/processo/linhas.test.ts › o quadro diz quem parte, e a partida recusa
- return montarPlano((caminho) => (existsSync(join(raiz, caminho)) ? readFileSync(join(raiz, caminho), 'utf8') : null), funcionalidade)
+ return montarPlano(() => null, funcionalidade)
```
```mutacao
arquivo: tools/processo/plano.ts
teste: tools/processo/prioridade.test.ts › uma linha livre e uma tarefa pronta
- return lido.ok ? lido.saida : null
+ return null
```
```mutacao
arquivo: tools/processo/plano.ts
teste: tools/processo/prioridade.int.test.ts › C9. o encontro antes
- const lido = tenta(raiz, 'show', `${PREFIXO_DA_BRANCH_DE_SPEC}${funcionalidade}:${caminho}`)
+ const lido = tenta(raiz, 'show', `HEAD:${caminho}`)
```
```mutacao
arquivo: tools/processo/plano.ts
teste: tools/processo/prioridade.test.ts › apagado no disco não libera a seguinte
- const lido = tenta(raiz, 'show', `${PREFIXO_DA_BRANCH_DE_SPEC}${funcionalidade}:${caminho}`)
-     return lido.ok ? lido.saida : null
+ const blocos = tenta(raiz, 'worktree', 'list', '--porcelain').saida.split('\n\n')
+     const pasta = blocos.find((bloco) => `${bloco}\n`.includes(`refs/heads/${PREFIXO_DA_BRANCH_DE_SPEC}${funcionalidade}\n`))?.split('\n')[0]?.slice('worktree '.length) ?? ''
+     return existsSync(join(pasta, caminho)) ? readFileSync(join(pasta, caminho), 'utf8') : null
```
```mutacao
arquivo: tools/processo/prioridade.ts
teste: tools/processo/prioridade.test.ts › a spec registrada sem andar nunca é a atual
- .filter((andar) => andar.branch.startsWith(PREFIXO_DA_BRANCH_DE_SPEC) && !andar.branch.includes(SUFIXO_DA_LINHA))
+ .filter((andar) => !andar.branch.includes(SUFIXO_DA_LINHA))
```
```mutacao
arquivo: tools/processo/prioridade.ts
teste: tools/processo/prioridade.test.ts › a pousada deixa de ser a atual
- const registrada = registro.specs.find((spec) => spec.funcionalidade === funcionalidade)
-     const desde
+ const registrada = registro.specs.find(() => true)
+     const desde
```
```mutacao
arquivo: tools/processo/prioridade.ts
teste: tools/processo/prioridade.test.ts › a spec com quadro e sem registro é a mais nova
- const desde = registrada?.construcaoDesde ?? null
+ const desde = registrada?.construcaoDesde ?? ''
```
```mutacao
arquivo: tools/processo/prioridade.ts
teste: tools/processo/prioridade.test.ts › a pousada deixa de ser a atual
- if (registrada?.pousada === true) return []
```
```mutacao
arquivo: tools/processo/prioridade.ts
teste: tools/processo/prioridade.test.ts › a que abriu antes é a atual
- if (desde === null && quadroValido(andar) === null) return []
+ if (quadroValido(andar) === null) return []
```
```mutacao
arquivo: tools/processo/prioridade.ts
teste: tools/processo/prioridade.test.ts › dois quadros sem registro se desempatam pelo nome
- if (desde === null && quadroValido(andar) === null) return []
+ if (desde === null) return []
```
```mutacao
arquivo: tools/processo/prioridade.ts
teste: tools/processo/prioridade.test.ts › a spec registrada sem andar nunca é a atual
- if (desde === null && quadroValido(andar) === null) return []
```
```mutacao
arquivo: tools/processo/prioridade.ts
teste: tools/processo/prioridade.test.ts › a spec com quadro e sem registro é a mais nova
- return [{ funcionalidade, ordem: `${desde ?? '~'} ${funcionalidade}` }]
+ return [{ funcionalidade, ordem: `${desde ?? ''} ${funcionalidade}` }]
```
```mutacao
arquivo: tools/processo/prioridade.ts
teste: tools/processo/prioridade.test.ts › a que abriu antes é a atual
- return candidatas.sort((a, b) => (a.ordem < b.ordem ? -1 : 1))[0]?.funcionalidade ?? null
+ return candidatas.sort((a, b) => (a.ordem < b.ordem ? 1 : -1))[0]?.funcionalidade ?? null
```
```mutacao
arquivo: tools/processo/prioridade.ts
teste: tools/processo/prioridade.test.ts › dois quadros sem registro se desempatam pelo nome
- return candidatas.sort((a, b) => (a.ordem < b.ordem ? -1 : 1))[0]?.funcionalidade ?? null
+ return candidatas.sort((a, b) => (a.ordem < b.ordem ? -1 : 1))[0]?.funcionalidade as string | null
```
```mutacao
arquivo: tools/processo/prioridade.ts
teste: tools/processo/prioridade.test.ts › recusado, pela prioridade ou pelo commit a mais
- const registrada = registro.specs.find((spec) => spec.funcionalidade === funcionalidade)
-   if (registrada === undefined)
+ const registrada = registro.specs.find(() => true)
+   if (registrada === undefined)
```
```mutacao
arquivo: tools/processo/prioridade.ts
teste: tools/processo/prioridade.test.ts › a que abriu antes é a atual
- if (registrada === undefined) registro.specs.push({ funcionalidade, orquestrador: '', terminalId: null, arquiteto: null, construcaoDesde: desde, pousada: false })
+ if (registrada === undefined) return
```
```mutacao
arquivo: tools/processo/prioridade.ts
teste: tools/processo/prioridade.test.ts › a data é a do primeiro
- else registrada.construcaoDesde ??= desde
+ else registrada.construcaoDesde = desde
```
```mutacao
arquivo: tools/processo/prioridade.ts
teste: tools/processo/prioridade.test.ts › a tarefa em curso que o plano commitado não tem
- const emCurso = (quadro?.linhas ?? []).flatMap((linha) => (linha.tarefa === null ? [] : [plano.find((tarefa) => tarefa.numero === linha.tarefa) ?? foraDoPlano(linha.tarefa)]))
+ const emCurso = (quadro?.linhas ?? []).flatMap((linha) => (linha.tarefa === null ? [] : plano.filter((tarefa) => tarefa.numero === linha.tarefa)))
```
```mutacao
arquivo: tools/processo/prioridade.ts
teste: tools/processo/prioridade.test.ts › a tarefa segurada não segura a linha
- const emCurso = (quadro?.linhas ?? []).flatMap((linha) => (linha.tarefa === null ? [] : [plano.find((tarefa) => tarefa.numero === linha.tarefa) ?? foraDoPlano(linha.tarefa)]))
+ const emCurso = (quadro?.linhas ?? []).flatMap((linha) => [plano.find((tarefa) => tarefa.numero === linha.tarefa) ?? foraDoPlano(linha.tarefa ?? 0)])
```
```mutacao
arquivo: tools/processo/prioridade.ts
teste: tools/processo/prioridade.test.ts › a tarefa segurada não segura a linha
- return { funcionalidade, plano, emCurso, segurando: quadro?.segurando ?? [] }
+ return { funcionalidade, plano, emCurso, segurando: [] }
```
```mutacao
arquivo: tools/processo/prioridade.ts
teste: tools/processo/prioridade.test.ts › a pronta que se toca com o que a seguinte tem em curso
- const tocam = lado.plano.filter((tarefa) => doOutro.some((outra) => comoSeTocam(tarefa, outra) !== null)).map((tarefa) => ({ tarefa: tarefa.numero, motivo: 'se toca com a outra spec' }))
+ const tocam: Segurada[] = []
```
```mutacao
arquivo: tools/processo/prioridade.ts
teste: tools/processo/prioridade.test.ts › o mesmo arquivo: recusada
- if ('arquivo' in toque) return `as duas preveem ${toque.arquivo}.`
```
```mutacao
arquivo: tools/processo/prioridade.ts
teste: tools/processo/prioridade.test.ts › dois troncos: recusada
- if ('tronco' in toque) return `as duas mexem em migration, schema ou contrato compartilhado (${toque.tronco.join(' e ')}).`
```
```mutacao
arquivo: tools/processo/prioridade.ts
teste: tools/processo/prioridade.test.ts › a da seguinte sem caminho
- const { funcionalidade, tarefa } = toque.semCaminho === pedida.tarefa ? pedida : outra
+ const { funcionalidade, tarefa } = outra
```
```mutacao
arquivo: tools/processo/prioridade.ts
teste: tools/processo/prioridade.test.ts › a da atual sem caminho
- const { funcionalidade, tarefa } = toque.semCaminho === pedida.tarefa ? pedida : outra
+ const { funcionalidade, tarefa } = pedida
```
```mutacao
arquivo: tools/processo/prioridade.ts
teste: tools/processo/prioridade.test.ts › o mesmo arquivo: recusada
- if (toque !== null) {
+ if (toque !== null && outras.length < 0) {
```
```mutacao
arquivo: tools/processo/prioridade.ts
teste: tools/processo/prioridade.test.ts › o par que não se toca parte
- const toque = comoSeTocam(pedida.tarefa, outra.tarefa)
+ const toque = pedida.tarefa.paralelaCom.includes(outra.tarefa.numero) ? comoSeTocam(pedida.tarefa, outra.tarefa) : { arquivo: 'sem autorização' }
```
```mutacao
arquivo: tools/processo/prioridade.ts
teste: tools/processo/prioridade.test.ts › a tarefa em curso que o plano commitado não tem
- andaresDeSpec(andares)
-     .filter((outra) => outra.funcionalidade !== funcionalidade)
-     .flatMap((outra) => tarefasDe(
+ andaresDeSpec(andares)
+     .flatMap((outra) => tarefasDe(
```
```mutacao
arquivo: tools/processo/prioridade.ts
teste: tools/processo/prioridade.test.ts › com a lista da F7 em três linhas
- if (nomeDaAtual === null || nomeDaAtual === funcionalidade) return null
+ if (nomeDaAtual === null) return null
```
```mutacao
arquivo: tools/processo/prioridade.ts
teste: tools/processo/prioridade.test.ts › sem tarefa pronta na atual, a seguinte leva
- const ladoDaSpec = (nome: string) => andaresDeSpec(andares).filter((spec) => spec.funcionalidade === nome).map((spec) => ladoDe(raiz, spec))
+ const ladoDaSpec = (nome: string) => andaresDeSpec(andares).map((spec) => ladoDe(raiz, spec))
```
```mutacao
arquivo: tools/processo/prioridade.ts
teste: tools/processo/prioridade.test.ts › uma linha livre e uma tarefa pronta
- if (prontas.length >= linhasLivres(ocupacoes(andares)).length) return primeira === undefined ? 'Nenhuma linha está livre.' : `${nomeDaAtual} é a atual e tem a ${String(primeira.numero)}.0 pronta para esta linha.`
+ if (prontas.length > linhasLivres(ocupacoes(andares)).length) return primeira === undefined ? 'Nenhuma linha está livre.' : `${nomeDaAtual} é a atual e tem a ${String(primeira.numero)}.0 pronta para esta linha.`
```
```mutacao
arquivo: tools/processo/prioridade.ts
teste: tools/processo/prioridade.test.ts › uma linha livre e uma tarefa pronta
- if (prontas.length >= linhasLivres(ocupacoes(andares)).length) return primeira === undefined ? 'Nenhuma linha está livre.' : `${nomeDaAtual} é a atual e tem a ${String(primeira.numero)}.0 pronta para esta linha.`
+ if (prontas.length > 0) return primeira === undefined ? 'Nenhuma linha está livre.' : `${nomeDaAtual} é a atual e tem a ${String(primeira.numero)}.0 pronta para esta linha.`
```
```mutacao
arquivo: tools/processo/prioridade.ts
teste: tools/processo/prioridade.test.ts › a correção da seguinte também não leva
- if (prontas.length >= linhasLivres(ocupacoes(andares)).length) return primeira === undefined ? 'Nenhuma linha está livre.' : `${nomeDaAtual} é a atual e tem a ${String(primeira.numero)}.0 pronta para esta linha.`
+ if (pedida !== null && prontas.length >= linhasLivres(ocupacoes(andares)).length) return primeira === undefined ? 'Nenhuma linha está livre.' : `${nomeDaAtual} é a atual e tem a ${String(primeira.numero)}.0 pronta para esta linha.`
```
```mutacao
arquivo: tools/processo/prioridade.ts
teste: tools/processo/prioridade.test.ts › ainda sem linha, é recusada
- return pedida === null ? null : recusaDoToque({ funcionalidade, tarefa: pedida }, tarefasDe(nomeDaAtual, prontas), ', que é a atual e a tem pronta')
+ return null
```
```mutacao
arquivo: tools/processo/prioridade.ts
teste: tools/processo/prioridade.test.ts › a atual também é recusada
- const emCurso = pedida === null ? null : recusaDoToque({ funcionalidade, tarefa: pedida }, emCursoDasOutras(raiz, maquina.andares, funcionalidade))
+ const emCurso = pedida === null || specAtual(maquina.registro, maquina.andares) === funcionalidade ? null : recusaDoToque({ funcionalidade, tarefa: pedida }, emCursoDasOutras(raiz, maquina.andares, funcionalidade))
```
```mutacao
arquivo: tools/processo/prioridade.ts
teste: tools/processo/prioridade.test.ts › o mesmo arquivo: recusada
- return emCurso ?? recusaDaSeguinte(raiz, maquina, funcionalidade, pedida)
+ return recusaDaSeguinte(raiz, maquina, funcionalidade, pedida)
```
```mutacao
arquivo: tools/processo/prioridade.ts
teste: tools/processo/prioridade.test.ts › uma linha livre e uma tarefa pronta
- return emCurso ?? recusaDaSeguinte(raiz, maquina, funcionalidade, pedida)
+ return emCurso
```
```mutacao
arquivo: tools/processo/prioridade.ts
teste: tools/processo/prioridade.test.ts › o dono da outra que tem o que partir
- return andaresDeSpec(andares)
-     .filter((outra) => outra.funcionalidade !== funcionalidade)
-     .flatMap((outra) => {
+ return andaresDeSpec(andares)
+     .flatMap((outra) => {
```
```mutacao
arquivo: tools/processo/prioridade.ts
teste: tools/processo/prioridade.test.ts › o dono da outra que tem o que partir
falha: toBe('')
- const partem = prontasDe(lado, doOutro).filter((tarefa) => recusaDaSeguinte(raiz, maquina, lado.funcionalidade, tarefa) === null)
+ const partem = prontasDe(lado, doOutro)
```
```mutacao
arquivo: tools/processo/prioridade.ts
teste: tools/processo/prioridade.test.ts › a pronta que se toca com o que quem avisa
- const partem = prontasDe(lado, doOutro).filter(
+ const partem = prontasDe(lado, []).filter(
```
```mutacao
arquivo: tools/processo/prioridade.ts
teste: tools/processo/prioridade.test.ts › sem tarefa pronta na outra, não cita ninguém
falha: toBe('')
- if (partem.length === 0) return []
```
```mutacao
arquivo: tools/processo/prioridade.ts
teste: tools/processo/prioridade.test.ts › o dono da outra que tem o que partir
- const orquestrador = registro.specs.find((spec) => spec.funcionalidade === lado.funcionalidade)?.orquestrador || ORQUESTRADOR_SEM_DONO
+ const orquestrador = registro.specs.find((spec) => spec.funcionalidade === lado.funcionalidade)?.orquestrador
```
```mutacao
arquivo: tools/processo/prioridade.ts
teste: tools/processo/prioridade.test.ts › o dono da outra que tem o que partir
- const orquestrador = registro.specs.find((spec) => spec.funcionalidade === lado.funcionalidade)?.orquestrador || ORQUESTRADOR_SEM_DONO
+ const orquestrador = registro.specs.find(() => true)?.orquestrador || ORQUESTRADOR_SEM_DONO
```
```mutacao
arquivo: tools/processo/prioridade.ts
teste: tools/processo/prioridade.int.test.ts › cita o Orquestrador de
- const orquestrador = registro.specs.find((spec) => spec.funcionalidade === lado.funcionalidade)?.orquestrador || ORQUESTRADOR_SEM_DONO
+ const orquestrador = registro.specs.find((spec) => spec.funcionalidade === funcionalidade)?.orquestrador || ORQUESTRADOR_SEM_DONO
```
```mutacao
arquivo: tools/processo/prioridade.ts
teste: tools/processo/prioridade.test.ts › sem tarefa pronta na atual, a seguinte leva
- if (prontas.length >= linhasLivres(ocupacoes(andares)).length) return primeira === undefined ? 'Nenhuma linha está livre.' : `${nomeDaAtual} é a atual e tem a ${String(primeira.numero)}.0 pronta para esta linha.`
+ if (prontas.length >= 0) return primeira === undefined ? 'Nenhuma linha está livre.' : `${nomeDaAtual} é a atual e tem a ${String(primeira.numero)}.0 pronta para esta linha.`
```
```mutacao
arquivo: tools/processo/linhas.ts
teste: tools/processo/prioridade.test.ts › o aviso se calcula com a linha já solta
- gravarLinha(raiz, spec, numero, (atual) => (atual === undefined ? null : { ...atual, tarefa: null, correcao: null, desde: null }))
-   // Depois de a linha se soltar: é ela que a outra spec pode levar.
-   const aviso = await avisoDoEncontro(raiz, funcionalidade, opcoes)
+ const aviso = await avisoDoEncontro(raiz, funcionalidade, opcoes)
+   gravarLinha(raiz, spec, numero, (atual) => (atual === undefined ? null : { ...atual, tarefa: null, correcao: null, desde: null }))
```
```mutacao
arquivo: tools/processo/linhas.ts
teste: tools/processo/prioridade.test.ts › que morre ao gravar o quadro
- registrarConstrucao(registro, funcionalidade, desde)
-     gravar()
-     gravarLinha(raiz, spec, numero, () => ({ numero, checkout, tarefa: null, correcao: null, desde, base: spec, abrindo: true, abertura }))
+ gravarLinha(raiz, spec, numero, () => ({ numero, checkout, tarefa: null, correcao: null, desde, base: spec, abrindo: true, abertura }))
+     registrarConstrucao(registro, funcionalidade, desde)
+     gravar()
```
```mutacao
arquivo: tools/processo/linhas.ts
teste: tools/processo/prioridade.test.ts › o quadro ilegível da outra
- return `${semVer} ${(erro as Error).message}`
+ throw erro
```
```mutacao
arquivo: tools/processo/prioridade.ts
teste: tools/processo/prioridade.test.ts › a recusa não inventa tarefa
- if (prontas.length >= linhasLivres(ocupacoes(andares)).length) return primeira === undefined ? 'Nenhuma linha está livre.' : `${nomeDaAtual} é a atual e tem a ${String(primeira.numero)}.0 pronta para esta linha.`
+ if (prontas.length >= linhasLivres(ocupacoes(andares)).length) return `${nomeDaAtual} é a atual e tem a ${String(primeira?.numero)}.0 pronta para esta linha.`
```
```mutacao
arquivo: tools/processo/prioridade.ts
teste: tools/processo/prioridade.test.ts › quando os itens 4 e 5 a negam
- return emCurso ?? recusaDaSeguinte(raiz, maquina, funcionalidade, pedida)
+ return recusaDaSeguinte(raiz, maquina, funcionalidade, pedida) ?? emCurso
```

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| revisor-geral 1ª e 2ª | `3_task.md:16` aponta para `linhas.ts:598` e `:662`, números que já não valem depois de o plano ir para `plano.ts`; citar o nome da função | tarefa 3.0: o documento é dela e esta tarefa não o toca |
| revisor-geral 1ª e 2ª | `quemAvisar` cita spec com `tasks.md` commitado e nenhuma linha aberta, em que o passo seguinte é o `abrir`; dizer isso na mensagem ou anotar o caso | tarefa 3.0, que mexe no aviso: muda o texto da CLI, e o próprio revisor ofereceu esse destino |
| revisor-geral 2ª | `cenarios.md:19`, linha do `encontro`, só prevê "Sem a trava M em 30 s"; acrescentar "ou sem conseguir ler a outra", como na `techspec.md` §5.1 | tarefa 3.0, que muda o `encontro` |
| test-engineer 2ª | o texto `Nenhuma linha está livre.` não está na techspec §5.1, na parte D do `cenarios.md` nem em "Divergências resolvidas" | tarefa 3.0, que reaproveita a recusa e escreve os textos do item 2 |
| revisor-geral 2ª | o `if` de `recusaDaSeguinte` junta a conta das linhas, um ternário e dois textos; dois `return` leriam melhor | recusada: preferência de leitura, sem defeito; o lint passa |
| test-engineer 2ª | "Testes que provam a regra" não tem linha para o aviso com a linha já solta, o quadro ilegível da outra e a ordem entre os itens 4 e 5 | recusada: os três têm teste e bloco em "Mutações", que é o que o portão confere |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2027-01-02 02:44:19 | 2027-01-02 02:45:17 | `revisor-geral` | 1 | APROVADO | ae21287ff4d1a95f8 |
| 2027-01-02 02:44:15 | 2027-01-02 02:45:41 | `infra-guardian` | 1 | APROVADO | a11d24f5f78c9ef40 |
| 2027-01-02 02:44:17 | 2027-01-02 02:48:15 | `test-engineer` | 1 | REPROVADO | a1ac07bb101283b93 |
| 2027-01-02 03:07:59 | 2027-01-02 03:08:19 | `revisor-geral` | 2 | APROVADO | ac545f5841ed62ca2 |
| 2027-01-02 03:07:50 | 2027-01-02 03:08:54 | `infra-guardian` | 2 | APROVADO | a73f1fe854b6b0a98 |
| 2027-01-02 03:07:56 | 2027-01-02 03:09:10 | `test-engineer` | 2 | APROVADO | aff3e33d29703f322 |
