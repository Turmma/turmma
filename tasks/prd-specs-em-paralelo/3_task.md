# Tarefa 3.0 — A correção espera na frente, e o quadro mostra a máquina inteira

**Funcionalidade:** specs-em-paralelo · **Depende de:** 2.0
**Subagentes obrigatórios:** `infra-guardian`, `tenancy-guardian`, `privacy-guardian`, `conformidade-reviewer`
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

- [x] 3.1 — `espera.ts`: o item 2, a fila e quem está à frente
- [x] 3.2 — `avulsa`, `--soltar` e `--desistir`; o encontro lê a espera e cita o Orquestrador
- [x] 3.3 — O quadro com as três linhas, os cinco itens em "Partem agora", a marca de arquivo mudado pela atual e a vez presa há mais de 1 h
- [x] 3.4 — `linhas.jsonl` sob M, com poda de 90 dias, e `tempo` com `--descontar`
- [x] 3.5 — A `partida` imprime o Orquestrador; os papéis, `corrigir` e `executar-task` respondem ao "que veio no `PEDIDO`" (o `arquiteto.md` é da 4.0)
- [x] 3.6 — `linhas.ts conferir` usa o `--remerge-diff` também em `correcao/`
- [x] 3.7 — `retro`: `tempo` e `parada`
- [x] 3.8 — Testes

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
|`tools/processo/prioridade.ts`|alterado|
|`tools/processo/prioridade.test.ts`|alterado|
|`tools/processo/prioridade.int.test.ts`|alterado|
|`tools/processo/maquina.ts`|alterado|
|`tools/processo/maquina.test.ts`|alterado|
|`tools/processo/quadro.ts`|alterado|
|`tools/processo/andares-de-teste.ts`|alterado|
|`eslint-suppressions.json`|alterado (encolhe: uma função do `linhas.ts` a menos)|
|`tools/guardas/catraca.test.ts`|alterado (o `TETO` de complexidade desce de 229 para 228)|

## Testes que provam a regra

|Cenário|Tipo|O que prova|O que distingue|Caso|
|---|---|---|---|---|
|RF6.6|unidade|avulsa em espera segura a tarefa das duas|uma livre e duas livres|`espera.test.ts` › com uma avulsa na espera, uma linha livre não vai para tarefa|
|RF6.7|unidade|a segunda é recusada; a primeira recebe|duas em espera|`espera.test.ts` › duas na espera e uma linha livre|
|RF6.8|unidade|a correção abre a linha que faltava|linha nunca aberta por `a`|`espera.test.ts` › a correção em 1º na espera abre a linha que a spec nunca abriu|
|RF6.9|unidade|atrás da avulsa, o `abrir` é recusado|correção em 2º|`espera.test.ts` › atrás da avulsa, o `abrir` da correção da spec é recusado|
|RF6.10|unidade|a tarefa de `a` não fura a correção de `a`|sem avulsa, linha aberta|`espera.test.ts` › a tarefa não fura a correção da própria spec|
|RF6.11|unidade|correção atrás da avulsa entra em 2º|uma livre|`espera.test.ts` › a correção da spec que chega atrás da avulsa|
|RF6.12|unidade|avulsa atrás da correção entra em 2º|uma livre|`espera.test.ts` › a avulsa que chega atrás da correção da spec|
|RF6.14|unidade|uma entrada, no mesmo lugar|quem já tem linha não conta|`espera.test.ts` › duas na espera e uma linha livre; quem já tem linha não conta na espera|
|RF6.15|processo|andar removido não segura|—|`espera.int.test.ts` › o andar da correção removido|
|RF6.16|processo|correção da validação leva a próxima|`a` toda concluída|`espera.int.test.ts` › a correção da validação, com a spec toda concluída|
|RF6.22|processo|o encontro cita slug e Orquestrador|avulsa e correção|`espera.int.test.ts` › o encontro de `b` cita a correção (avulsa e da spec)|
|RF6.23|processo|registro perdido avisa, e a spec avança|trava presa, prazo curto|`espera.int.test.ts` › com a trava da máquina presa|
|RF6.20|unidade|o `abrir` de `b` com correção na espera: recusado|`b` sem correção na fila; última linha livre|`espera.test.ts` › o `abrir` de `b`, sem correção na fila; o `abrir` da seguinte desconta a linha|
|RF8.1|processo|as mesmas três linhas, dos dois andares|arquivo mudado por `a`|`espera.int.test.ts` › o quadro lido dos dois andares; `espera.test.ts` › a marca é só da outra spec|
|RF8.2|unidade|"Partem agora" só lista o que parte|tarefa que a partida recusa|`espera.test.ts` › "Partem agora" e "Sem linha" só listam; não lista a que se toca; as linhas livres que a espera já tem|
|RF10.6|unidade|vez presa: `--tirar` solta; 1 h avisa|dois casos|`espera.test.ts` › a vez presa há mais de 1 h|
|RF10.17|processo|merge com código da `develop` passa no `conferir`|`spec/`, `correcao/` e a resolução à mão|`espera.int.test.ts` › o merge limpo passa; o conflito resolvido à mão (em `spec/` e em `correcao/`)|
|RF16.1|unidade|os minutos somam o intervalo|hora dada, intervalo aberto|`tempo.test.ts` › somam o intervalo; a linha de outra spec é "outra spec"|
|RF16.2|unidade|três motivos, cada um com os minutos|motivo que muda no meio|`tempo.test.ts` › somam o intervalo (linha 3: os três motivos)|
|RF16.3|unidade|`--descontar`|todas as linhas|`tempo.test.ts` › o `--descontar`; o desconto que começa num intervalo e acaba em outro|
|RF16.4|unidade|a `retro` cita; 90 dias saem|um caso cada|`tempo.test.ts` › o registro com mais de 90 dias; `textos-dos-papeis.test.ts` › os termos estão todos|
|RF17.8|unidade|a `partida` e os papéis|nome de `b`|`espera.test.ts` › a `partida` imprime o Orquestrador; `textos-dos-papeis.test.ts` › os termos estão todos|
|RF18.1|unidade|os testes de hoje passam|—|`linhas.test.ts`, `linhas-sinal.test.ts`, `estado.test.ts` e `vigia.test.ts` (uma asserção invertida pela RF10.17): 171 casos passaram com `MAESTRI_TERMINAL_ID` no ambiente e sem ela (`env -u`)|
|Parte A|unidade|`avulsa`: fora de `correcao/`; linha em uso com outra livre, e diz qual; `--soltar` e `--desistir` sem nada a tirar|um caso cada, com o que passa|`espera.test.ts` › recusa o número fora de 1 a 3; a linha de outra dona; soltar o que não tem linha|
|Parte A|unidade|avulsa sem registro grava `Orquestrador`; `tempo` sem registro e com intervalo ilegível|três casos|`espera.test.ts` › a espera grava o Orquestrador; `tempo.test.ts` › sem registro, ou com intervalo que não se lê|
|Parte D|unidade|"a correção <slug> espera linha desde…" e "Sem linha livre: a correção…"|por inteiro|`espera.test.ts` › com uma avulsa na espera; duas na espera (os textos por inteiro)|
|Parte E|unidade|`linhas.ts tempo` e `maquina.ts parada` na `retro`|os comandos existem|`textos-dos-papeis.test.ts` › os termos estão todos; os comandos citados existem|
|RF6 (espera)|unidade|a correção na fila não passa a obedecer ao item 5; a entrada deixada por uma morte sai com a linha|a atual muda; `abandonar`, `--soltar` e `encontro`|`espera.test.ts` › a correção que já espera não passa a obedecer; a entrada que a morte deixa|
|RF8.2|unidade|com a fila maior que as linhas livres, nada "parte agora"|a conta negativa|`espera.test.ts` › com mais gente na espera do que linhas livres|
|C2|processo|avulsa e partida|as duas ordens|`espera.int.test.ts` › C2. (as duas ordens)|
|C4|processo|`--desistir` e partida|duas livres|`espera.int.test.ts` › C4. (as duas ordens)|

## Como testar

- **Espera:** os casos de `prioridade.test.ts` (2.0), com `espera[]` gravada
- **Conferir:** `linhas.test.ts › a linha que traz outra linha por merge só é cobrada…` e `› a correção avulsa se confere no andar dela…`; a resolução à mão, `tools/ci/conferir-entregas.test.ts › o merge com conflito resolvido em código, sem marca…`
- **Tempo:** hora dada por `opcoes.agora`, nunca `Date.now()`
- **Papéis:** a lista de arquivos da parte E, e um `grep` de "ao Orquestrador" justificado no documento
- **Rodar:** `npx vitest run --project unidade tools/processo/espera.test.ts`
- **Armadilha:** com uma linha livre, a recusa pode vir do item 5: afirme o motivo

## Autoconferência

As 13 perguntas do `task-template.md`, respondidas no plano.

O `grep` de "ao Orquestrador" e "com o Orquestrador" sem o nome do pedido, em `.claude/agents/` e `.claude/skills/`, deixa só o que não é
desta tarefa: o `arquiteto.md` (4.0), e `protocolo.md`, `validar` e `revisar-tarefa`, que a parte E não põe nesta mudança.

## Fora do escopo desta tarefa

O `arquiteto.md` e a lista (4.0). Os comandos de pouso (7.0). O passo 10, que cita `avulsa` (11.0).

## Divergências resolvidas nesta tarefa

|Divergência|Motivo|Onde está na spec|
|---|---|---|
|`segurar` e `soltar` tomam a trava da máquina no fim|o registro de tempo só se grava sob ela, e a tarefa segurada muda o motivo da linha parada|`cenarios.md`, parte A, a linha do `segurar`|
|O `linhas.jsonl` leva `prontas[]`, e os motivos da linha parada são uma lista fechada, com o de maior prioridade|"tarefa pronta sem partir" e "sem tarefa pendente" não saem de `presas[]`; o texto do `segurar` não pode ir para um arquivo de 90 dias|`techspec.md` §3 e §5.5; `cenarios.md`: não descreve|
|O item 5 desconta as linhas que são de quem está na `espera`|sem isso a seguinte levava a linha que sobrava para a tarefa pronta da atual|`techspec.md` §5.1; `cenarios.md`: não descreve|
|A RF10.17 inverte uma asserção de `linhas.test.ts` (o merge limpo na correção avulsa passa)|é o que a RF10.17 pede, e contradiz o "sem mudar o que afirmam" da RF18.1|`cenarios.md`, RF18.1|
|A correção da atual sem linha entra na espera, e muda o que `maquina.test.ts` (RF5.1) e o C1 de `prioridade.int.test.ts` afirmavam sobre quem perde a última linha|os casos são da própria X9, escritos antes de a espera existir|`cenarios.md`, parte A, `partida` (já descrevia)|
|Texto novo do aviso da espera no encontro|a parte D não trazia o texto|`cenarios.md`, parte D|
|A avulsa que já tem linha não recebe outra|ocuparia duas linhas, e o `avulsa.json` guarda uma|`cenarios.md`, parte A, `avulsa`|
|O quadro lista "Na espera" e, sem conseguir ver a máquina, não lista o que parte|a fila não aparecia em lugar nenhum; e o que parte depende da máquina|`techspec.md` §5.1; `cenarios.md`: não descreve|
|A correção que já está na `espera` não obedece ao item 5|se a atual mudasse depois, ela era recusada pela tarefa e a tarefa pela espera, e a linha ficava parada|`cenarios.md`, parte A, `partida` e `abrir`; `techspec.md` §5.1|
|A correção que deixa a linha sai da `espera` (`encontro`, `abandonar`, `--soltar`)|a entrada que uma morte deixava voltava a contar|`cenarios.md`, parte A e "Registro e espera"; `techspec.md` §5.1|
|`--descontar` repetido é recusado, e o `linhas.jsonl` ilegível é recusa com o caminho|um saía com a conta errada calada; o outro, com stack trace|`cenarios.md`, parte D|

## Mutações

--faltando: 3 linhas (199 blocos, 8 motivos)

Motivos do que o `--faltando` lista sem bloco. Cada um foi aplicado à mão, contra o arquivo de teste inteiro, e ficou verde por não mudar
resultado nenhum:

- **`espera.ts`, `andar === undefined` no `soltarAvulsa`:** sem andar, a linha de cima já deixa `ocupacao` indefinida; o termo só estreita o tipo.
- **`linhas.ts`, `tarefa: correcao === null`:** o texto que casa com `correcao:<slug>` nunca casa com o número de tarefa.
- **`prioridade.ts`, `nome === null`:** sem spec atual a lista de prontas sai vazia, e a conta das linhas já foi feita pelos itens 1 e 2.
- **`prioridade.ts`, as duas saídas cedo de `marcasDaSeguinte` (`atual === null` e `!diff.ok`):** sem atual ou sem `develop`, o `git diff` falha e a mensagem dele não é caminho que um arquivo previsto cubra.
- **`tempo.ts`, `primeiro === undefined` e `ultimo === undefined`:** os dois só faltam juntos, com a lista vazia; um basta, e o outro estreita o tipo.
- **`tempo.ts`, `evento.linha === null`:** sem o `continue`, o evento sem linha só apaga a chave `null`, que não existe.

As corridas C2 e C4 do `cenarios.md` têm o bloco delas, com o estado lido antes da trava; os de `tempo.ts` que encurtam a lista `['segurada', 'arquivo em comum', 'dependência']`
tiram cada palavra que o `--alternativas` aponta.

```mutacao
arquivo: tools/processo/espera.ts
teste: tools/processo/espera.test.ts › com uma avulsa na espera, uma linha livre
- item.dona === DONA_AVULSA ? `${PREFIXO_DA_BRANCH_DE_CORRECAO}${item.slug}` : `${PREFIXO_DA_BRANCH_DE_SPEC}${item.dona}`
+ `${PREFIXO_DA_BRANCH_DE_SPEC}${item.dona}`
```
```mutacao
arquivo: tools/processo/espera.ts
teste: tools/processo/espera.test.ts › quem já tem linha não conta
- item.dona === DONA_AVULSA ? ocupacoes([andar]).length > 0 : (quadroValido(andar)?.linhas.some((linha) => linha.correcao === item.slug) ?? false)
+ false
```
```mutacao
arquivo: tools/processo/espera.ts
teste: tools/processo/espera.int.test.ts › o andar da correção removido
- const andar = andares.find((candidato) => candidato.branch === branchDeQuemEspera(item))
+ const andar = andares.find((candidato) => candidato.branch !== '')
```
```mutacao
arquivo: tools/processo/espera.ts
teste: tools/processo/espera.int.test.ts › o andar da correção removido
- return andar !== undefined && !temLinha(andar, item)
+ return andar === undefined || !temLinha(andar, item)
```
```mutacao
arquivo: tools/processo/espera.ts
teste: tools/processo/espera.test.ts › quem já tem linha não conta
- return andar !== undefined && !temLinha(andar, item)
+ return andar !== undefined
```
```mutacao
arquivo: tools/processo/espera.ts
teste: tools/processo/espera.test.ts › duas na espera e uma linha livre
- return posicao === -1 ? [...fila] : fila.slice(0, posicao)
+ return [...fila]
```
```mutacao
arquivo: tools/processo/espera.ts
teste: tools/processo/espera.test.ts › sem ninguém à frente
falha: toBeNull()
- if (primeira === undefined || livres > frente.length) return null
+ if (livres > frente.length) return null
```
```mutacao
arquivo: tools/processo/espera.ts
teste: tools/processo/espera.test.ts › com uma avulsa na espera, uma linha livre
- if (primeira === undefined || livres > frente.length) return null
+ if (primeira === undefined) return null
```
```mutacao
arquivo: tools/processo/espera.ts
teste: tools/processo/espera.test.ts › de mesmo slug
- const ehA = (dona: string, slug: string | null) => (item: EmEspera) => item.dona === dona && item.slug === slug
+ const ehA = (dona: string, slug: string | null) => (item: EmEspera) => item.slug === slug
```
```mutacao
arquivo: tools/processo/espera.ts
teste: tools/processo/espera.test.ts › duas na espera e uma linha livre
- const ehA = (dona: string, slug: string | null) => (item: EmEspera) => item.dona === dona && item.slug === slug
+ const ehA = (dona: string, slug: string | null) => (item: EmEspera) => item.dona === dona
```
```mutacao
arquivo: tools/processo/espera.ts
teste: tools/processo/espera.test.ts › duas na espera e uma linha livre
- if (!registro.espera.some(mesma)) {
+ if (true) {
```
```mutacao
arquivo: tools/processo/espera.ts
teste: tools/processo/espera.test.ts › recusa o número fora
- if (!Number.isInteger(numero) || numero < 1 || numero > MAXIMO_DE_LINHAS) return recusa(`a linha é um inteiro de 1 a ${String(MAXIMO_DE_LINHAS)}`)
+ if (numero < 1 || numero > MAXIMO_DE_LINHAS) return recusa(`a linha é um inteiro de 1 a ${String(MAXIMO_DE_LINHAS)}`)
```
```mutacao
arquivo: tools/processo/espera.ts
teste: tools/processo/espera.test.ts › recusa o número fora
- if (!Number.isInteger(numero) || numero < 1 || numero > MAXIMO_DE_LINHAS) return recusa(`a linha é um inteiro de 1 a ${String(MAXIMO_DE_LINHAS)}`)
+ if (!Number.isInteger(numero) || numero > MAXIMO_DE_LINHAS) return recusa(`a linha é um inteiro de 1 a ${String(MAXIMO_DE_LINHAS)}`)
```
```mutacao
arquivo: tools/processo/espera.ts
teste: tools/processo/espera.test.ts › recusa o número fora
- if (!Number.isInteger(numero) || numero < 1 || numero > MAXIMO_DE_LINHAS) return recusa(`a linha é um inteiro de 1 a ${String(MAXIMO_DE_LINHAS)}`)
+ if (!Number.isInteger(numero) || numero < 1) return recusa(`a linha é um inteiro de 1 a ${String(MAXIMO_DE_LINHAS)}`)
```
```mutacao
arquivo: tools/processo/espera.ts
teste: tools/processo/espera.test.ts › recusa o número fora
- if (!existsSync(checkout)) return recusa(`${checkout} não existe`)
+ if (false) return recusa(`${checkout} não existe`)
```
```mutacao
arquivo: tools/processo/espera.ts
teste: tools/processo/espera.test.ts › recusa o número fora
- if (!branch.startsWith(PREFIXO_DA_BRANCH_DE_CORRECAO)) return recusa(`${checkout} está na branch "${branch}", e a linha avulsa é de um andar ${PREFIXO_DA_BRANCH_DE_CORRECAO}<slug>`)
+ if (false) return recusa(`${checkout} está na branch "${branch}", e a linha avulsa é de um andar ${PREFIXO_DA_BRANCH_DE_CORRECAO}<slug>`)
```
```mutacao
arquivo: tools/processo/espera.ts
teste: tools/processo/espera.test.ts › recusa o número fora
- if (comum(checkout) !== comum(raiz)) return recusa(`${checkout} não é um checkout deste repositório`)
+ if (false) return recusa(`${checkout} não é um checkout deste repositório`)
```
```mutacao
arquivo: tools/processo/espera.ts
teste: tools/processo/espera.test.ts › dá a linha com o ambiente
- const jaTem = emUso.find((ocupacao) => ocupacao.dona === branch)
+ const jaTem = emUso.find((ocupacao) => false)
```
```mutacao
arquivo: tools/processo/espera.ts
teste: tools/processo/espera.test.ts › dá a linha com o ambiente
- if (jaTem !== undefined && jaTem.linha !== numero) {
+ if (true && jaTem.linha !== numero) {
```
```mutacao
arquivo: tools/processo/espera.ts
teste: tools/processo/espera.test.ts › dá a linha com o ambiente
- if (jaTem !== undefined && jaTem.linha !== numero) {
+ if (jaTem !== undefined) {
```
```mutacao
arquivo: tools/processo/espera.ts
teste: tools/processo/espera.test.ts › dá a linha com o ambiente
- if (jaTem === undefined) {
+ if (true) {
```
```mutacao
arquivo: tools/processo/espera.ts
teste: tools/processo/espera.test.ts › duas na espera e uma linha livre
- if (livres.length <= aFrenteDe(naFila(registro, andares), ehA(DONA_AVULSA, slug)).length) {
+ if (false) {
```
```mutacao
arquivo: tools/processo/espera.ts
teste: tools/processo/espera.test.ts › a avulsa que chega atrás
- if (livres.length <= aFrenteDe(naFila(registro, andares), ehA(DONA_AVULSA, slug)).length) {
+ if (livres.length === 0) {
```
```mutacao
arquivo: tools/processo/espera.ts
teste: tools/processo/espera.test.ts › a espera grava o Orquestrador
- const orquestrador = registro.specs.find((spec) => spec.terminalId === opcoes.terminalId)?.orquestrador || ORQUESTRADOR_SEM_DONO
+ const orquestrador = ORQUESTRADOR_SEM_DONO
```
```mutacao
arquivo: tools/processo/espera.ts
teste: tools/processo/espera.test.ts › a espera grava o Orquestrador
- const orquestrador = registro.specs.find((spec) => spec.terminalId === opcoes.terminalId)?.orquestrador || ORQUESTRADOR_SEM_DONO
+ const orquestrador = registro.specs.find((spec) => spec.terminalId === opcoes.terminalId)?.orquestrador || ''
```
```mutacao
arquivo: tools/processo/espera.ts
teste: tools/processo/espera.test.ts › a linha de outra dona
- if (deOutra !== null) return recusa(deOutra)
+ if (false) return recusa(deOutra)
```
```mutacao
arquivo: tools/processo/espera.ts
teste: tools/processo/espera.test.ts › dá a linha com o ambiente
- gravarPorRenomeacao(join(checkout, CAMINHO_DA_AVULSA), { slug, linha: numero, desde: (opcoes.agora ?? new Date()).toISOString() })
+ gravarPorRenomeacao(join(checkout, CAMINHO_DA_AVULSA), { slug, linha: numero, desde: new Date().toISOString() })
```
```mutacao
arquivo: tools/processo/espera.ts
teste: tools/processo/espera.test.ts › dá a linha com o ambiente
- return { codigo: 0, texto: [feito, aviso].filter((parte) => parte !== '').join('\n') }
+ return { codigo: 0, texto: [feito, aviso].join('\n') }
```
```mutacao
arquivo: tools/processo/espera.ts
teste: tools/processo/espera.test.ts › dá a linha com o ambiente
- const andar = andares.find((candidato) => candidato.branch === `${PREFIXO_DA_BRANCH_DE_CORRECAO}${slug}`)
+ const andar = andares.find((candidato) => candidato.branch !== '')
```
```mutacao
arquivo: tools/processo/espera.ts
teste: tools/processo/espera.test.ts › soltar o que não tem linha
- const [ocupacao] = andar === undefined ? [] : ocupacoes([andar])
+ const [ocupacao] = ocupacoes([andar!])
```
```mutacao
arquivo: tools/processo/espera.ts
teste: tools/processo/espera.test.ts › soltar o que não tem linha
- if (andar === undefined || ocupacao === undefined) return recusa(`a correção ${slug} não tem linha`)
+ if (andar === undefined) return recusa(`a correção ${slug} não tem linha`)
```
```mutacao
arquivo: tools/processo/espera.ts
teste: tools/processo/espera.test.ts › dá a linha com o ambiente
- return { codigo: 0, texto: [`Linha ${String(ocupacao.linha)} solta: a correção avulsa ${slug} deixou de ser dela.`, aviso].filter((parte) => parte !== '').join('\n') }
+ return { codigo: 0, texto: [`Linha ${String(ocupacao.linha)} solta: a correção avulsa ${slug} deixou de ser dela.`, aviso].join('\n') }
```
```mutacao
arquivo: tools/processo/espera.ts
teste: tools/processo/espera.test.ts › soltar o que não tem linha
- const saem = registro.espera.filter((item) => item.slug === slug)
+ const saem = registro.espera.filter(() => true)
```
```mutacao
arquivo: tools/processo/espera.ts
teste: tools/processo/espera.test.ts › soltar o que não tem linha
- if (saem.length === 0) return recusa(`a correção ${slug} não está na espera`)
+ if (false) return recusa(`a correção ${slug} não está na espera`)
```
```mutacao
arquivo: tools/processo/linhas.ts
teste: tools/processo/espera.test.ts › a correção em 1º na espera abre a linha
- const frente = aFrenteDe(fila, daSpec)
+ const frente = aFrenteDe(fila, () => false)
```
```mutacao
arquivo: tools/processo/linhas.ts
teste: tools/processo/espera.test.ts › atrás da avulsa, o
- const negada = recusaDaEspera(frente, linhasLivres(emUso).length) ?? (fila.some(daSpec) ? null : recusaPelaPrioridade(raiz, { registro, andares }, funcionalidade, null, frente.length))
+ const negada = (fila.some(daSpec) ? null : recusaPelaPrioridade(raiz, { registro, andares }, funcionalidade, null, frente.length))
```
```mutacao
arquivo: tools/processo/linhas.ts
teste: tools/processo/prioridade.test.ts › o `abrir` da seguinte na última linha
- const negada = recusaDaEspera(frente, linhasLivres(emUso).length) ?? (fila.some(daSpec) ? null : recusaPelaPrioridade(raiz, { registro, andares }, funcionalidade, null, frente.length))
+ const negada = recusaDaEspera(frente, linhasLivres(emUso).length)
```
```mutacao
arquivo: tools/processo/linhas.ts
teste: tools/processo/espera.test.ts › atrás da avulsa, o
  const negada = recusaDaEspera(frente, linhasLivres(emUso).length) ?? (fila.some(daSpec) ? null : recusaPelaPrioridade(raiz, { registro, andares }, funcionalidade, null, frente.length))
- if (negada !== null) return recusa(negada)
+ if (false) return recusa(negada)
```
```mutacao
arquivo: tools/processo/linhas.ts
teste: tools/processo/tempo.test.ts › sem a trava da máquina, ou com o registro
- const comAviso = (texto: string, aviso: string) => (aviso === '' ? texto : `${texto}\n${aviso}`)
+ const comAviso = (texto: string, aviso: string) => (texto)
```
```mutacao
arquivo: tools/processo/linhas.ts
teste: tools/processo/espera.test.ts › a correção em 1º na espera abre a linha
- linha === undefined ? `a linha ${String(numero)} não está aberta (linhas.ts abrir)` : recusaPorUso(linha, 'o encontro dela vem antes')
+ `a linha ${String(numero)} não está aberta (linhas.ts abrir)`
```
```mutacao
arquivo: tools/processo/linhas.ts
teste: tools/processo/linhas.test.ts › correção corre numa linha
- const correcao = /^correcao:([a-z0-9-]+)$/.exec(texto)?.[1] ?? null
+ const correcao = /^correcao:([a-z0-9-]+)$/.exec(texto)?.[1] ?? 'x'
```
```mutacao
arquivo: tools/processo/linhas.ts
teste: tools/processo/linhas.test.ts › correção corre numa linha
- return { correcao, tarefa: correcao === null && /^\d+(\.0)?$/.test(texto) ? Number.parseInt(texto, 10) : null }
+ return { correcao, tarefa: correcao === null ? Number.parseInt(texto, 10) : null }
```
```mutacao
arquivo: tools/processo/linhas.ts
teste: tools/processo/linhas.test.ts › o quadro diz quem parte
- const doPlano = plano.find((candidata) => candidata.numero === tarefa)
+ const doPlano = plano.find((candidata) => true)
```
```mutacao
arquivo: tools/processo/linhas.ts
teste: tools/processo/linhas.test.ts › o quadro diz quem parte
- if (!doPlano) return `a ${String(tarefa)}.0 não está no tasks.md`
+ if (false) return `a ${String(tarefa)}.0 não está no tasks.md`
```
```mutacao
arquivo: tools/processo/linhas.ts
teste: tools/processo/linhas.test.ts › o quadro diz quem parte
- if (doPlano.feita) return `a ${String(tarefa)}.0 já está concluída`
+ if (false) return `a ${String(tarefa)}.0 já está concluída`
```
```mutacao
arquivo: tools/processo/linhas.ts
teste: tools/processo/linhas.test.ts › o quadro diz quem parte
- if (emCursoNo(quadro).includes(tarefa)) return `a ${String(tarefa)}.0 já corre em outra linha`
+ if (false) return `a ${String(tarefa)}.0 já corre em outra linha`
```
```mutacao
arquivo: tools/processo/linhas.ts
teste: tools/processo/linhas.test.ts › o quadro diz quem parte
- const presa = situacaoDasPendentes(plano, emCursoNo(quadro)).presas.find((candidata) => candidata.numero === tarefa)
+ const presa = situacaoDasPendentes(plano, emCursoNo(quadro)).presas.find((candidata) => false)
```
```mutacao
arquivo: tools/processo/linhas.ts
teste: tools/processo/linhas.test.ts › o quadro diz quem parte
- return presa ? `a ${String(tarefa)}.0 não parte agora: ${presa.motivo}` : doPlano
+ return doPlano
```
```mutacao
arquivo: tools/processo/linhas.ts
teste: tools/processo/espera.test.ts › a correção em 1º na espera abre a linha
- if (!semTeto || pedido.quadro.linhas.some((aberta) => aberta.correcao === slug)) return null
+ if (pedido.quadro.linhas.some((aberta) => aberta.correcao === slug)) return null
```
```mutacao
arquivo: tools/processo/linhas.ts
teste: tools/processo/espera.test.ts › a correção que já corre
- if (!semTeto || pedido.quadro.linhas.some((aberta) => aberta.correcao === slug)) return null
+ if (!semTeto) return null
```
```mutacao
arquivo: tools/processo/linhas.ts
teste: tools/processo/espera.test.ts › a recusa manda abrir a linha livre
- const porAbrir = livres.find((livre) => !quadro.linhas.some((aberta) => aberta.numero === livre))
+ const porAbrir = livres.find((livre) => true)
```
```mutacao
arquivo: tools/processo/linhas.ts
teste: tools/processo/espera.test.ts › a recusa manda abrir a linha livre
- if (correcaoDaAtual === null || porAbrir === undefined) return ''
+ if (porAbrir === undefined) return ''
```
```mutacao
arquivo: tools/processo/linhas.ts
teste: tools/processo/espera.test.ts › a correção que já corre
- if (correcaoDaAtual === null || porAbrir === undefined) return ''
+ if (correcaoDaAtual === null) return ''
```
```mutacao
arquivo: tools/processo/linhas.ts
teste: tools/processo/maquina.test.ts › a correção de uma spec ocupa a linha como a tarefa
- recusaDaLinhaDeOutra(emUso, numero, spec) ??
+ null ??
```
```mutacao
arquivo: tools/processo/linhas.ts
teste: tools/processo/espera.test.ts › com uma avulsa na espera, uma linha livre
  recusaDaLinhaDeOutra(emUso, numero, spec) ??
- recusaDaEspera(frente, linhasLivres(emUso).length) ??
+ null ??
```
```mutacao
arquivo: tools/processo/linhas.ts
teste: tools/processo/maquina.test.ts › a segurada não parte
- recusaDaSegurada(quadro, pedida?.numero ?? null) ??
+ null ??
```
```mutacao
arquivo: tools/processo/linhas.ts
teste: tools/processo/maquina.int.test.ts › C3.
- const oQue = pedida !== null ? `tarefa ${String(pedida.numero)}.0 — ${pedida.titulo}\n  documento: tasks/prd-${funcionalidade}/${String(pedida.numero)}_task.md` : `correção ${correcao ?? ''}`
+ const oQue = `correção ${correcao ?? ''}`
```
```mutacao
arquivo: tools/processo/linhas.ts
teste: tools/processo/linhas.test.ts › o quadro diz quem parte
- const tarefa = pedida?.numero ?? null
+ const tarefa = null
```
```mutacao
arquivo: tools/processo/linhas.ts
teste: tools/processo/espera.test.ts › a linha ocupada responde antes
  const tarefa = pedida?.numero ?? null
- if (sujeira(checkout).length > 0) return recusa(`${checkout} tem alteração na árvore:\n${sujeira(checkout).join('\n')}`)
+ if (false) return recusa(`${checkout} tem alteração na árvore:\n${sujeira(checkout).join('\n')}`)
```
```mutacao
arquivo: tools/processo/linhas.ts
teste: tools/processo/espera.test.ts › a linha ocupada responde antes
- if (!ponta.ok) return recusa(`a linha ${String(numero)} tem commit que a ${spec} não tem: falta o encontro dela.\n${ponta.saida}`)
+ if (false) return recusa(`a linha ${String(numero)} tem commit que a ${spec} não tem: falta o encontro dela.\n${ponta.saida}`)
```
```mutacao
arquivo: tools/processo/linhas.ts
teste: tools/processo/espera.test.ts › a linha ocupada responde antes
  if (!ponta.ok) return recusa(`a linha ${String(numero)} tem commit que a ${spec} não tem: falta o encontro dela.\n${ponta.saida}`)
- const desde = (opcoes.agora ?? new Date()).toISOString()
+ const desde = new Date().toISOString()
```
```mutacao
arquivo: tools/processo/linhas.ts
teste: tools/processo/espera.test.ts › a tarefa não fura a correção
falha: filaDe(a.spec)).toEqual([])
  gravarLinha(raiz, spec, numero, (atual) => (atual === undefined ? null : { ...atual, tarefa, correcao, desde }))
- if (correcao !== null) {
+ if (false) {
```
```mutacao
arquivo: tools/processo/linhas.ts
teste: tools/processo/espera.test.ts › de mesmo slug
- const frente = aFrenteDe(naFila(registro, andares), (item) => item.dona === funcionalidade && item.slug === correcao)
+ const frente = aFrenteDe(naFila(registro, andares), (item) => item.slug === correcao)
```
```mutacao
arquivo: tools/processo/linhas.ts
teste: tools/processo/espera.test.ts › duas correções da spec na espera
- const frente = aFrenteDe(naFila(registro, andares), (item) => item.dona === funcionalidade && item.slug === correcao)
+ const frente = aFrenteDe(naFila(registro, andares), (item) => item.dona === funcionalidade)
```
```mutacao
arquivo: tools/processo/linhas.ts
teste: tools/processo/espera.test.ts › a tarefa não fura a correção
- const frente = aFrenteDe(naFila(registro, andares), (item) => item.dona === funcionalidade && item.slug === correcao)
+ const frente = correcao === null ? [] : aFrenteDe(naFila(registro, andares), (item) => item.dona === funcionalidade && item.slug === correcao)
```
```mutacao
arquivo: tools/processo/linhas.ts
teste: tools/processo/espera.test.ts › a correção da seguinte não entra
- const correcaoDaAtual = ehAAtual(registro, andares, funcionalidade) ? correcao : null
+ const correcaoDaAtual = correcao
```
```mutacao
arquivo: tools/processo/linhas.ts
teste: tools/processo/espera.test.ts › a correção da spec que chega atrás
- if (correcaoDaAtual !== null) {
+ if (false) {
```
```mutacao
arquivo: tools/processo/linhas.ts
teste: tools/processo/espera.test.ts › a correção da spec que chega atrás
- const espera = esperaDaCorrecao(maquina, pedido, correcaoDaAtual, livres.length <= frente.length, opcoes)
+ const espera = esperaDaCorrecao(maquina, pedido, correcaoDaAtual, livres.length === 0, opcoes)
```
```mutacao
arquivo: tools/processo/linhas.ts
teste: tools/processo/espera.test.ts › a correção da spec que chega atrás
- if (espera !== null) return espera
+ if (false) return espera
```
```mutacao
arquivo: tools/processo/linhas.ts
teste: tools/processo/espera.test.ts › a correção em 1º na espera abre a linha
- if (linha === undefined || ocupada(linha)) return recusa(`${recusaDaLinhaDoQuadro(linha, numero)}${ondeAbrir(quadro, livres, correcaoDaAtual)}`)
+ if (ocupada(linha)) return recusa(`${recusaDaLinhaDoQuadro(linha, numero)}${ondeAbrir(quadro, livres, correcaoDaAtual)}`)
```
```mutacao
arquivo: tools/processo/linhas.ts
teste: tools/processo/espera.test.ts › a correção em 1º na espera abre a linha
- if (linha === undefined || ocupada(linha)) return recusa(`${recusaDaLinhaDoQuadro(linha, numero)}${ondeAbrir(quadro, livres, correcaoDaAtual)}`)
+ if (linha === undefined) return recusa(`${recusaDaLinhaDoQuadro(linha, numero)}${ondeAbrir(quadro, livres, correcaoDaAtual)}`)
```
```mutacao
arquivo: tools/processo/linhas.ts
teste: tools/processo/espera.test.ts › com uma avulsa na espera, uma linha livre
- return negada === null ? gravarPartida(raiz, maquina, pedido, linha.checkout, opcoes) : recusa(negada)
+ return gravarPartida(raiz, maquina, pedido, linha.checkout, opcoes)
```
```mutacao
arquivo: tools/processo/linhas.ts
teste: tools/processo/linhas.test.ts › o quadro diz quem parte
- const linha = contexto.quadro.linhas.find((candidata) => candidata.numero === numero)
+ const linha = contexto.quadro.linhas.find((candidata) => true)
```
```mutacao
arquivo: tools/processo/linhas.ts
teste: tools/processo/linhas.test.ts › o quadro diz quem parte
- if ((linha === undefined || ocupada(linha)) && correcao === null) return recusa(recusaDaLinhaDoQuadro(linha, numero))
+ if (correcao === null) return recusa(recusaDaLinhaDoQuadro(linha, numero))
```
```mutacao
arquivo: tools/processo/linhas.ts
teste: tools/processo/espera.test.ts › a correção em 1º na espera abre a linha
- if ((linha === undefined || ocupada(linha)) && correcao === null) return recusa(recusaDaLinhaDoQuadro(linha, numero))
+ if ((ocupada(linha)) && correcao === null) return recusa(recusaDaLinhaDoQuadro(linha, numero))
```
```mutacao
arquivo: tools/processo/linhas.ts
teste: tools/processo/espera.test.ts › a linha ocupada responde antes
- if ((linha === undefined || ocupada(linha)) && correcao === null) return recusa(recusaDaLinhaDoQuadro(linha, numero))
+ if ((linha === undefined) && correcao === null) return recusa(recusaDaLinhaDoQuadro(linha, numero))
```
```mutacao
arquivo: tools/processo/linhas.ts
teste: tools/processo/espera.test.ts › a tarefa não fura a correção
- if ((linha === undefined || ocupada(linha)) && correcao === null) return recusa(recusaDaLinhaDoQuadro(linha, numero))
+ if ((linha === undefined || ocupada(linha))) return recusa(recusaDaLinhaDoQuadro(linha, numero))
```
```mutacao
arquivo: tools/processo/linhas.ts
teste: tools/processo/espera.test.ts › a tarefa não fura a correção
- const pedida = tarefa === null ? null : tarefaQueParte(raiz, contexto, tarefa)
+ const pedida = tarefaQueParte(raiz, contexto, tarefa!)
```
```mutacao
arquivo: tools/processo/linhas.ts
teste: tools/processo/linhas.test.ts › o quadro diz quem parte
- if (typeof pedida === 'string') return recusa(pedida)
+ if (false) return recusa(pedida)
```
```mutacao
arquivo: tools/processo/linhas.ts
teste: tools/processo/tempo.test.ts › o comando recusado não anota
- if (feito.codigo !== 0) return feito
+ if (false) return feito
```
```mutacao
arquivo: tools/processo/linhas.ts
teste: tools/processo/espera.int.test.ts › o merge limpo passa
  .split('\n')
- .filter((arquivo) => arquivo !== '')
+ .filter((arquivo) => true)
```
```mutacao
arquivo: tools/processo/linhas.ts
teste: tools/processo/espera.int.test.ts › o merge limpo passa
- return git(checkout, 'show', '--remerge-diff', '--format=', '--name-only', sha)
+ return git(checkout, 'show', '--diff-merges=first-parent', '--format=', '--name-only', sha)
```
```mutacao
arquivo: tools/processo/linhas.ts
teste: tools/processo/espera.int.test.ts › o conflito resolvido à mão
- return git(checkout, 'show', '--remerge-diff', '--format=', '--name-only', sha)
+ return git(checkout, 'show', '--diff-merges=off', '--format=', '--name-only', sha)
```
```mutacao
arquivo: tools/processo/linhas.ts
teste: tools/processo/linhas.test.ts › um commit de documento depois do código
- if (soDocumento(arquivosDoCommit(checkout, sha))) continue
+ if (false) continue
```
```mutacao
arquivo: tools/processo/linhas.ts
teste: tools/processo/prioridade.test.ts › o quadro ilegível da outra
- const semVer = (motivo: string) => [registro, `Não deu para ver se a outra spec tem tarefa pronta. ${motivo}`].filter((parte) => parte !== '').join(' ')
+ const semVer = (motivo: string) => [registro, `Não deu para ver se a outra spec tem tarefa pronta. ${motivo}`].join(' ')
```
```mutacao
arquivo: tools/processo/linhas.ts
teste: tools/processo/espera.int.test.ts › cita a correção
- return Array.isArray(lido) ? [registro, ...lido].filter((parte) => parte !== '').join('\n') : semVer(lido.texto)
+ return semVer(lido.texto)
```
```mutacao
arquivo: tools/processo/linhas.ts
teste: tools/processo/espera.int.test.ts › cita a correção
- return [...avisoDaEspera(maquina), quemAvisar(raiz, maquina, funcionalidade)]
+ return [quemAvisar(raiz, maquina, funcionalidade)]
```
```mutacao
arquivo: tools/processo/linhas.ts
teste: tools/processo/espera.int.test.ts › com a trava da máquina presa
- codigo: enviado.ok ? 0 : 3,
+ codigo: enviado.ok && !aviso.includes('Não deu') ? 0 : 1,
```
```mutacao
arquivo: tools/processo/linhas.ts
teste: tools/processo/espera.test.ts › sem conseguir ver a máquina
- return typeof lida === 'string' ? lida : { ...lida, emUso: ocupacoes(lida.andares) }
+ return typeof lida === 'string' ? 'x' : { ...lida, emUso: ocupacoes(lida.andares) }
```
```mutacao
arquivo: tools/processo/linhas.ts
teste: tools/processo/linhas.test.ts › o quadro diz quem parte
- `  linha ${String(linha.numero)}: ${oQueFaz(linha)}${ocupada(linha) ? ` desde ${hora(linha.desde)}` : ''} — ${linha.checkout}`
+ `  linha ${String(linha.numero)}: ${oQueFaz(linha)}${''} — ${linha.checkout}`
```
```mutacao
arquivo: tools/processo/linhas.ts
teste: tools/processo/espera.test.ts › as três linhas, com o dono
- const propria = quadro.linhas.find((linha) => linha.numero === numero)
+ const propria = quadro.linhas.find((linha) => false)
```
```mutacao
arquivo: tools/processo/linhas.ts
teste: tools/processo/espera.test.ts › as três linhas, com o dono
- const deOutra = emUso.find((ocupacao) => ocupacao.linha === numero && ocupacao.dona !== spec)
+ const deOutra = emUso.find((ocupacao) => ocupacao.dona !== spec)
```
```mutacao
arquivo: tools/processo/linhas.ts
teste: tools/processo/linhas.test.ts › o quadro diz quem parte
- const deOutra = emUso.find((ocupacao) => ocupacao.linha === numero && ocupacao.dona !== spec)
+ const deOutra = emUso.find((ocupacao) => ocupacao.linha === numero)
```
```mutacao
arquivo: tools/processo/linhas.ts
teste: tools/processo/espera.test.ts › as três linhas, com o dono
- if (propria !== undefined && deOutra === undefined) return textoDaLinhaAberta(propria)
+ if (deOutra === undefined) return textoDaLinhaAberta(propria)
```
```mutacao
arquivo: tools/processo/linhas.ts
teste: tools/processo/espera.test.ts › as três linhas, com o dono
- if (propria !== undefined && deOutra === undefined) return textoDaLinhaAberta(propria)
+ if (propria !== undefined) return textoDaLinhaAberta(propria)
```
```mutacao
arquivo: tools/processo/linhas.ts
teste: tools/processo/espera.test.ts › as três linhas, com o dono
- return deOutra === undefined ? `  linha ${String(numero)}: livre, não aberta aqui` : `  linha ${String(numero)}: com ${deOutra.oQue}`
+ return `  linha ${String(numero)}: com ${deOutra.oQue}`
```
```mutacao
arquivo: tools/processo/linhas.ts
teste: tools/processo/espera.test.ts › a vez presa há mais
- vez === null || agora.getTime() - Date.parse(vez.desde) <= VEZ_PRESA_MS
+ agora.getTime() - Date.parse(vez.desde) <= VEZ_PRESA_MS
```
```mutacao
arquivo: tools/processo/linhas.ts
teste: tools/processo/espera.test.ts › a vez presa há mais
falha: avisos()).toEqual([])
- vez === null || agora.getTime() - Date.parse(vez.desde) <= VEZ_PRESA_MS
+ vez === null
```
```mutacao
arquivo: tools/processo/linhas.ts
teste: tools/processo/espera.test.ts › a vez presa há mais
falha: avisos()).toEqual([])
  vez === null || agora.getTime() - Date.parse(vez.desde) <= VEZ_PRESA_MS
- ? []
+ ? ['A vez de ninguém']
```
```mutacao
arquivo: tools/processo/linhas.ts
teste: tools/processo/espera.test.ts › as três linhas, com o dono
- if (fila.length > 0) texto.push(`Na espera: ${fila.map((item, indice) => `${String(indice + 1)}º a correção ${item.slug} (${item.dona}), desde ${hora(item.desde)}`).join('; ')}`)
+ if (false) texto.push(`Na espera: ${fila.map((item, indice) => `${String(indice + 1)}º a correção ${item.slug} (${item.dona}), desde ${hora(item.desde)}`).join('; ')}`)
```
```mutacao
arquivo: tools/processo/linhas.ts
teste: tools/processo/maquina.test.ts › o quadro lista a segurada
- const { partidas, semLinha } = distribuir(plano, emCursoNo(quadro), ociosas, [...(quadro.segurando ?? []), ...forasDaVez])
+ const { partidas, semLinha } = distribuir(plano, emCursoNo(quadro), ociosas, [...forasDaVez])
```
```mutacao
arquivo: tools/processo/linhas.ts
teste: tools/processo/espera.test.ts › as linhas livres que a espera já tem
falha: not.toContain('Partem agora')
- const partem = partidas.slice(0, vagas)
+ const partem = partidas
```
```mutacao
arquivo: tools/processo/linhas.ts
teste: tools/processo/espera.test.ts › só listam o que a partida aceita
- if (partem.length > 0) texto.push(`Partem agora: ${partem.map(({ linha, tarefa }) => `linha ${String(linha)} → ${String(tarefa)}.0`).join('; ')}`)
+ if (false) texto.push(`Partem agora: ${partem.map(({ linha, tarefa }) => `linha ${String(linha)} → ${String(tarefa)}.0`).join('; ')}`)
```
```mutacao
arquivo: tools/processo/linhas.ts
teste: tools/processo/espera.test.ts › só listam o que a partida aceita
falha: not.toMatch(/Partem agora|Sem linha/)
- if (cabem > 0) texto.push(`Sem linha: ${semLinha.slice(0, cabem).map((numero) => `${String(numero)}.0`).join(', ')}. Abra ${cabem === 1 ? 'mais uma linha' : `mais ${String(cabem)} linhas`}.`)
+ if (cabem >= 0) texto.push(`Sem linha: ${semLinha.slice(0, cabem).map((numero) => `${String(numero)}.0`).join(', ')}. Abra ${cabem === 1 ? 'mais uma linha' : `mais ${String(cabem)} linhas`}.`)
```
```mutacao
arquivo: tools/processo/linhas.ts
teste: tools/processo/espera.test.ts › só listam o que a partida aceita
falha: not.toContain('NENHUMA TAREFA LIBERADA')
- if (prontas.length === 0 && emCurso.length === 0 && plano.some((tarefa) => !tarefa.feita)) {
+ if (emCurso.length === 0 && plano.some((tarefa) => !tarefa.feita)) {
```
```mutacao
arquivo: tools/processo/linhas.ts
teste: tools/processo/linhas.test.ts › o quadro diz quem parte
falha: not.toContain('NENHUMA TAREFA LIBERADA')
- if (prontas.length === 0 && emCurso.length === 0 && plano.some((tarefa) => !tarefa.feita)) {
+ if (prontas.length === 0 && plano.some((tarefa) => !tarefa.feita)) {
```
```mutacao
arquivo: tools/processo/linhas.ts
teste: tools/processo/espera.test.ts › o quadro diz que acabou
falha: not.toContain('NENHUMA TAREFA LIBERADA')
- if (prontas.length === 0 && emCurso.length === 0 && plano.some((tarefa) => !tarefa.feita)) {
+ if (prontas.length === 0 && emCurso.length === 0) {
```
```mutacao
arquivo: tools/processo/linhas.ts
teste: tools/processo/linhas.test.ts › abrir dá à linha o ambiente
- if (typeof contexto === 'string') return `RECUSADO: ${contexto}`
+ if (false) return `RECUSADO: ${contexto}`
```
```mutacao
arquivo: tools/processo/linhas.ts
teste: tools/processo/espera.test.ts › sem conseguir ver a máquina
- ? [...quadro.linhas.map(textoDaLinhaAberta), `Não deu para ver a máquina (${olhar}): o que é de outra spec e o que parte agora não se sabe.`]
+ ? [`Não deu para ver a máquina (${olhar}): o que é de outra spec e o que parte agora não se sabe.`]
```
```mutacao
arquivo: tools/processo/linhas.ts
teste: tools/processo/espera.test.ts › a vez presa há mais
- : [...linhasDoQuadro(spec, quadro, olhar.emUso), ...oQueAMaquinaDiz(raiz, contexto, plano, olhar, opcoes.agora ?? new Date())]
+ : [...linhasDoQuadro(spec, quadro, olhar.emUso), ...oQueAMaquinaDiz(raiz, contexto, plano, olhar, new Date())]
```
```mutacao
arquivo: tools/processo/linhas.ts
teste: tools/processo/espera.int.test.ts › rodam pela linha de comando
- if (primeiro === '--soltar') return soltarAvulsa(raiz, segundo, opcoes)
+ if (false) return soltarAvulsa(raiz, segundo, opcoes)
```
```mutacao
arquivo: tools/processo/linhas.ts
teste: tools/processo/espera.int.test.ts › C4.
- if (primeiro === '--desistir') return desistir(raiz, segundo, opcoes)
+ if (false) return desistir(raiz, segundo, opcoes)
```
```mutacao
arquivo: tools/processo/linhas.ts
teste: tools/processo/espera.int.test.ts › rodam pela linha de comando
- if (comando === 'avulsa') return daAvulsa(raiz, primeiro, segundo, opcoes)
+ if (false) return daAvulsa(raiz, primeiro, segundo, opcoes)
```
```mutacao
arquivo: tools/processo/linhas.ts
teste: tools/processo/espera.int.test.ts › rodam pela linha de comando
- if (comando === 'tempo') return executarTempo(raiz, argumentos)
+ if (false) return executarTempo(raiz, argumentos)
```
```mutacao
arquivo: tools/processo/maquina.ts
teste: tools/processo/espera.test.ts › imprime o Orquestrador da spec
- registro.specs.find((spec) => spec.funcionalidade === funcionalidade)?.orquestrador || ORQUESTRADOR_SEM_DONO
+ ORQUESTRADOR_SEM_DONO
```
```mutacao
arquivo: tools/processo/maquina.ts
teste: tools/processo/espera.test.ts › imprime o Orquestrador da spec
- registro.specs.find((spec) => spec.funcionalidade === funcionalidade)?.orquestrador || ORQUESTRADOR_SEM_DONO
+ registro.specs.find((spec) => spec.funcionalidade === funcionalidade)?.orquestrador || ''
```
```mutacao
arquivo: tools/processo/maquina.ts
teste: tools/processo/maquina.test.ts › é recusado e fica como estava
- if (registro === null) return `${arquivo} não se lê. Conserte o arquivo; nada foi gravado.`
+ if (false) return `${arquivo} não se lê. Conserte o arquivo; nada foi gravado.`
```
```mutacao
arquivo: tools/processo/maquina.ts
teste: tools/processo/maquina.test.ts › a pasta de andar que sumiu recusa
- if (sumido !== undefined) return `a pasta do andar ${sumido.pasta} sumiu, e não se sabe o que a linha dele fazia. Se ele foi apagado, rode \`git worktree prune\`.`
+ if (false) return `a pasta do andar ${sumido.pasta} sumiu, e não se sabe o que a linha dele fazia. Se ele foi apagado, rode \`git worktree prune\`.`
```
```mutacao
arquivo: tools/processo/maquina.ts
teste: tools/processo/maquina.test.ts › é recusado e fica como estava
- if (typeof lida === 'string') return recusa(lida)
+ if (false) return recusa(lida)
```
```mutacao
arquivo: tools/processo/prioridade.ts
teste: tools/processo/espera.test.ts › sem ninguém à frente
- (specAtual(registro, andares) ?? funcionalidade) === funcionalidade
+ (specAtual(registro, andares)) === funcionalidade
```
```mutacao
arquivo: tools/processo/prioridade.ts
teste: tools/processo/espera.test.ts › a tarefa não fura a correção
- if (nome === null || nome === funcionalidade) return null
+ if (nome === null) return null
```
```mutacao
arquivo: tools/processo/prioridade.ts
teste: tools/processo/espera.test.ts › a seguinte não leva a linha que sobra
- const ladoDaSpec = (spec: string) => andaresDeSpec(andares).filter((candidata) => candidata.funcionalidade === spec).map((candidata) => ladoDe(raiz, candidata))
+ const ladoDaSpec = (spec: string) => andaresDeSpec(andares).filter((candidata) => true).map((candidata) => ladoDe(raiz, candidata))
```
```mutacao
arquivo: tools/processo/prioridade.ts
teste: tools/processo/linhas.test.ts › o quadro diz quem parte
- if (atual === null) return null
+ if (false) return null
```
```mutacao
arquivo: tools/processo/prioridade.ts
teste: tools/processo/espera.test.ts › a seguinte não leva a linha que sobra
- if (prontas.length >= linhasLivres(ocupacoes(maquina.andares)).length - reservadas) {
+ if (prontas.length >= linhasLivres(ocupacoes(maquina.andares)).length) {
```
```mutacao
arquivo: tools/processo/prioridade.ts
teste: tools/processo/espera.test.ts › a seguinte não leva a linha que sobra
- return primeira === undefined ? 'Nenhuma linha está livre.' : `${nome} é a atual e tem a ${String(primeira.numero)}.0 pronta para esta linha.`
+ return 'Nenhuma linha está livre.'
```
```mutacao
arquivo: tools/processo/prioridade.ts
teste: tools/processo/prioridade.test.ts › a que se toca com uma pronta da atual
- return pedida === null ? null : recusaDoToque({ funcionalidade, tarefa: pedida }, tarefasDe(nome, prontas), ', que é a atual e a tem pronta')
+ return null
```
```mutacao
arquivo: tools/processo/prioridade.ts
teste: tools/processo/prioridade.test.ts › quando os itens 4 e 5 a negam
- return emCurso ?? recusaDaSeguinte(raiz, maquina, funcionalidade, pedida, reservadas)
+ return recusaDaSeguinte(raiz, maquina, funcionalidade, pedida, reservadas)
```
```mutacao
arquivo: tools/processo/prioridade.ts
teste: tools/processo/espera.test.ts › as três linhas, com o dono
- const prontas = atual?.prontas ?? []
+ const prontas = atual!.prontas
```
```mutacao
arquivo: tools/processo/prioridade.ts
teste: tools/processo/espera.test.ts › não lista a que se toca
- const outras = [...emCursoDasOutras(raiz, maquina.andares, funcionalidade), ...tarefasDe(atual?.nome ?? '', prontas)]
+ const outras = [...emCursoDasOutras(raiz, maquina.andares, funcionalidade)]
```
```mutacao
arquivo: tools/processo/prioridade.ts
teste: tools/processo/espera.test.ts › não lista a que se toca
- const tocam = plano.filter((tarefa) => recusaDoToque({ funcionalidade, tarefa }, outras) !== null).map((tarefa) => tarefa.numero)
+ const tocam = plano.filter((tarefa) => recusaDoToque({ funcionalidade, tarefa }, outras) === 'nada').map((tarefa) => tarefa.numero)
```
```mutacao
arquivo: tools/processo/prioridade.ts
teste: tools/processo/espera.int.test.ts › o quadro lido dos dois andares
- const diff = tenta(raiz, 'diff', '--name-only', `develop...${PREFIXO_DA_BRANCH_DE_SPEC}${atual}`)
+ const diff = tenta(raiz, 'diff', '--name-only', `HEAD...${PREFIXO_DA_BRANCH_DE_SPEC}${atual}`)
```
```mutacao
arquivo: tools/processo/prioridade.ts
teste: tools/processo/espera.test.ts › a marca é só da outra spec
- .filter((outra) => outra.funcionalidade !== atual)
+ .filter((outra) => true)
```
```mutacao
arquivo: tools/processo/prioridade.ts
teste: tools/processo/espera.test.ts › a marca é só da outra spec
- return arquivo === undefined ? [] : [`${String(tarefa.numero)}.0 (${arquivo})`]
+ return [`${String(tarefa.numero)}.0 (${arquivo})`]
```
```mutacao
arquivo: tools/processo/prioridade.ts
teste: tools/processo/espera.test.ts › a marca é só da outra spec
falha: marcas()).toEqual([])
- return marcadas.length === 0 ? [] : [`${outra.funcionalidade} mexe em arquivo que ${atual} já mudou: ${marcadas.join('; ')}.`]
+ return [`${outra.funcionalidade} mexe em arquivo que ${atual} já mudou: ${marcadas.join('; ')}.`]
```
```mutacao
arquivo: tools/processo/prioridade.ts
teste: tools/processo/espera.test.ts › o aviso cita os primeiros
- if (linhasLivres(ocupacoes(andares)).length <= reservadas) return ''
+ if (linhasLivres(ocupacoes(andares)).length <= 0) return ''
```
```mutacao
arquivo: tools/processo/prioridade.ts
teste: tools/processo/espera.test.ts › a seguinte não leva a linha que sobra
falha: .toBe('')
- const partem = prontasDe(lado, doOutro).filter((tarefa) => recusaDaSeguinte(raiz, maquina, lado.funcionalidade, tarefa, reservadas) === null)
+ const partem = prontasDe(lado, doOutro).filter((tarefa) => recusaDaSeguinte(raiz, maquina, lado.funcionalidade, tarefa, reservadas) !== 'nada')
```
```mutacao
arquivo: tools/processo/quadro.ts
teste: tools/processo/espera.test.ts › as três linhas, com o dono
- export const hora = (iso: string | null) => (iso === null ? '' : new Date(iso).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }))
+ export const hora = (iso: string | null) => ('')
```
```mutacao
arquivo: tools/processo/quadro.ts
teste: tools/processo/espera.test.ts › dá a linha com o ambiente
- export const terminaisDa = (numero: number) => (numero === 1 ? 'Implementador e Mesa' : `Implementador ${String(numero)} e Mesa ${String(numero)}`)
+ export const terminaisDa = (numero: number) => ('Implementador e Mesa')
```
```mutacao
arquivo: tools/processo/tempo.ts
teste: tools/processo/tempo.test.ts › cada comando que muda
- if (!existsSync(caminho)) return []
+ if (false) return []
```
```mutacao
arquivo: tools/processo/tempo.ts
teste: tools/processo/tempo.test.ts › cada comando que muda
- .filter((linha) => linha !== '')
+ .filter((linha) => true)
```
```mutacao
arquivo: tools/processo/tempo.ts
teste: tools/processo/tempo.test.ts › somam o intervalo
- const categoria = (motivo: string): Presa => (motivo.startsWith('segurada:') ? 'segurada' : motivo.startsWith('espera ') ? 'dependência' : 'arquivo em comum')
+ const categoria = (motivo: string): Presa => ('arquivo em comum')
```
```mutacao
arquivo: tools/processo/tempo.ts
teste: tools/processo/tempo.test.ts › somam o intervalo
- const emCurso = (quadro?.linhas ?? []).flatMap((linha) => (linha.tarefa === null ? [] : [linha.tarefa]))
+ const emCurso = [] as number[]
```
```mutacao
arquivo: tools/processo/tempo.ts
teste: tools/processo/tempo.test.ts › com mais de 90 dias
- const eventos = [...lerEventos(raiz).filter((antigo) => Date.parse(antigo.quando) >= corte), evento]
+ const eventos = [...lerEventos(raiz).filter((antigo) => true), evento]
```
```mutacao
arquivo: tools/processo/tempo.ts
teste: tools/processo/tempo.test.ts › sem a trava da máquina, ou com o registro
- return typeof feito === 'string' ? feito : `${PERDIDO}: ${feito.texto}`
+ return String(feito)
```
```mutacao
arquivo: tools/processo/tempo.ts
teste: tools/processo/tempo.test.ts › da avulsa é correção
- if (prontas.length > 0) return 'tarefa pronta sem partir'
+ if (false) return 'tarefa pronta sem partir'
```
```mutacao
arquivo: tools/processo/tempo.ts
teste: tools/processo/tempo.test.ts › somam o intervalo
- return (['segurada', 'arquivo em comum', 'dependência'] as const).find((motivo) => presas.some((presa) => presa.motivo === motivo)) ?? 'sem tarefa pendente'
+ return 'sem tarefa pendente'
```
```mutacao
arquivo: tools/processo/tempo.ts
teste: tools/processo/tempo.test.ts › encerra a conta
- const proprios = eventos.filter((evento) => evento.dono === funcionalidade)
+ const proprios = eventos.filter((evento) => true)
```
```mutacao
arquivo: tools/processo/tempo.ts
teste: tools/processo/tempo.test.ts › encerra a conta
- const ate = ultimo.evento === 'fechar' ? Date.parse(ultimo.quando) : agora
+ const ate = agora
```
```mutacao
arquivo: tools/processo/tempo.ts
teste: tools/processo/tempo.test.ts › da avulsa é correção
- if (fim <= cursor) return
+ if (false) return
```
```mutacao
arquivo: tools/processo/tempo.ts
teste: tools/processo/tempo.test.ts › tira o intervalo de todas
- const descontado = desconto === null ? 0 : Math.max(0, Math.min(fim, desconto[1]) - Math.max(cursor, desconto[0]))
+ const descontado = 0
```
```mutacao
arquivo: tools/processo/tempo.ts
teste: tools/processo/tempo.test.ts › somam o intervalo
- if (quem === undefined) parcelas.parada[motivo] = (parcelas.parada[motivo] ?? 0) + duracao
+ if (false) parcelas.parada[motivo] = (parcelas.parada[motivo] ?? 0) + duracao
```
```mutacao
arquivo: tools/processo/tempo.ts
teste: tools/processo/tempo.test.ts › somam o intervalo
- else if (quem.dono !== funcionalidade && quem.dono !== DONA_AVULSA) parcelas.outra += duracao
+ else if (quem.dono !== DONA_AVULSA) parcelas.outra += duracao
```
```mutacao
arquivo: tools/processo/tempo.ts
teste: tools/processo/tempo.test.ts › da avulsa é correção
- else if (quem.dono !== funcionalidade && quem.dono !== DONA_AVULSA) parcelas.outra += duracao
+ else if (quem.dono !== funcionalidade) parcelas.outra += duracao
```
```mutacao
arquivo: tools/processo/tempo.ts
teste: tools/processo/tempo.test.ts › tira o intervalo de todas
- else if (quem.tarefa !== null) parcelas.tarefa += duracao
+ else if (true) parcelas.tarefa += duracao
```
```mutacao
arquivo: tools/processo/tempo.ts
teste: tools/processo/tempo.test.ts › da avulsa é correção
- if (evento.dono === funcionalidade) motivo = motivoDe(evento)
+ if (true) motivo = motivoDe(evento)
```
```mutacao
arquivo: tools/processo/tempo.ts
teste: tools/processo/tempo.test.ts › somam o intervalo
- if (evento.evento === 'partida' || evento.evento === 'avulsa') ocupantes.set(evento.linha, evento)
+ if (evento.evento === 'avulsa') ocupantes.set(evento.linha, evento)
```
```mutacao
arquivo: tools/processo/tempo.ts
teste: tools/processo/tempo.test.ts › da avulsa é correção
- if (evento.evento === 'partida' || evento.evento === 'avulsa') ocupantes.set(evento.linha, evento)
+ if (evento.evento === 'partida') ocupantes.set(evento.linha, evento)
```
```mutacao
arquivo: tools/processo/tempo.ts
teste: tools/processo/tempo.test.ts › somam o intervalo
- const porMotivo = motivos.length === 0 ? '' : ` (${motivos.map(([motivo, ms]) => `${motivo} ${minutos(ms)}`).join(', ')})`
+ const porMotivo = ` (${motivos.map(([motivo, ms]) => `${motivo} ${minutos(ms)}`).join(', ')})`
```
```mutacao
arquivo: tools/processo/tempo.ts
teste: tools/processo/tempo.test.ts › o intervalo se lê com data
falha: toBeUndefined()
- return ate > de ? [de, ate] : undefined
+ return [de, ate]
```
```mutacao
arquivo: tools/processo/tempo.ts
teste: tools/processo/tempo.test.ts › tira o intervalo de todas
- const desconto = opcoes.descontar === undefined ? null : lerIntervalo(opcoes.descontar)
+ const desconto = null
```
```mutacao
arquivo: tools/processo/tempo.ts
teste: tools/processo/tempo.test.ts › sem registro, ou com intervalo
- if (desconto === undefined) return recusa(`"${opcoes.descontar ?? ''}" não é um intervalo: use <de>..<ate>, com data e hora (2027-01-01T18:00..2027-01-02T08:00)`)
+ if (false) return recusa(`"${opcoes.descontar ?? ''}" não é um intervalo: use <de>..<ate>, com data e hora (2027-01-01T18:00..2027-01-02T08:00)`)
```
```mutacao
arquivo: tools/processo/tempo.ts
teste: tools/processo/tempo.test.ts › somam o intervalo
- const soma = somar(eventos, funcionalidade, (opcoes.agora ?? new Date()).getTime(), desconto)
+ const soma = somar(eventos, funcionalidade, new Date().getTime(), desconto)
```
```mutacao
arquivo: tools/processo/tempo.ts
teste: tools/processo/tempo.test.ts › sem registro, ou com intervalo
- if (soma === null) return recusa(`não há registro de tempo de ${funcionalidade}`)
+ if (false) return recusa(`não há registro de tempo de ${funcionalidade}`)
```
```mutacao
arquivo: tools/processo/tempo.ts
teste: tools/processo/tempo.test.ts › sem registro, ou com intervalo
- return funcionalidade === undefined ? recusa(USO) : tempo(raiz, funcionalidade, { descontar })
+ return tempo(raiz, funcionalidade, { descontar })
```
```mutacao
arquivo: tools/processo/espera.ts
teste: tools/processo/espera.int.test.ts › C2. a avulsa e a tarefa
- return comAMaquina(raiz, opcoes, (maquina): Resultado => {
-     const { registro, andares, gravar } = maquina
-     const emUso = ocupacoes(andares)
+ const antes = ocupacoes((await import('./maquina.ts')).andaresDoGit(raiz))
+   return comAMaquina(raiz, opcoes, (maquina): Resultado => {
+     const { registro, andares, gravar } = maquina
+     const emUso = antes
```
```mutacao
arquivo: tools/processo/espera.ts
teste: tools/processo/espera.int.test.ts › C4. o
falha: filaDe(a.spec)).toEqual([])
-   return comAMaquina(raiz, opcoes, ({ registro, gravar }): Resultado => {
-     const saem = registro.espera.filter((item) => item.slug === slug)
-     if (saem.length === 0) return recusa(`a correção ${slug} não está na espera`)
-     registro.espera = registro.espera.filter((item) => item.slug !== slug)
-     gravar()
+   const antes = (await import('./maquina.ts')).lerAMaquina(raiz) as { registro: Registro }
+   return comAMaquina(raiz, opcoes, ({ registro, gravar }): Resultado => {
+     const saem = antes.registro.espera.filter((item) => item.slug === slug)
+     if (saem.length === 0) return recusa(`a correção ${slug} não está na espera`)
+     registro.espera = antes.registro.espera.filter((item) => item.slug !== slug)
+     gravar()
```
```mutacao
arquivo: tools/processo/tempo.ts
teste: tools/processo/tempo.test.ts › somam o intervalo
- return (['segurada', 'arquivo em comum', 'dependência'] as const).find((motivo) => presas.some((presa) => presa.motivo === motivo)) ?? 'sem tarefa pendente'
+ return (['arquivo em comum', 'dependência'] as const).find((motivo) => presas.some((presa) => presa.motivo === motivo)) ?? 'sem tarefa pendente'
```
```mutacao
arquivo: tools/processo/tempo.ts
teste: tools/processo/tempo.test.ts › somam o intervalo
- return (['segurada', 'arquivo em comum', 'dependência'] as const).find((motivo) => presas.some((presa) => presa.motivo === motivo)) ?? 'sem tarefa pendente'
+ return (['segurada', 'dependência'] as const).find((motivo) => presas.some((presa) => presa.motivo === motivo)) ?? 'sem tarefa pendente'
```
```mutacao
arquivo: tools/processo/tempo.ts
teste: tools/processo/tempo.test.ts › somam o intervalo
- return (['segurada', 'arquivo em comum', 'dependência'] as const).find((motivo) => presas.some((presa) => presa.motivo === motivo)) ?? 'sem tarefa pendente'
+ return (['segurada', 'arquivo em comum'] as const).find((motivo) => presas.some((presa) => presa.motivo === motivo)) ?? 'sem tarefa pendente'
```
```mutacao
arquivo: tools/processo/espera.ts
teste: tools/processo/espera.test.ts › soltar o que não tem linha
- registro.espera = registro.espera.filter((item) => item.slug !== slug)
+ registro.espera = []
```
```mutacao
arquivo: tools/processo/espera.ts
teste: tools/processo/espera.test.ts › soltar o que não tem linha
- return { codigo: 0, texto: `A correção ${slug} saiu da espera (${saem.map((item) => item.dona).join(', ')}).` }
+ return { codigo: 0, texto: `A correção ${slug} saiu da espera ().` }
```
```mutacao
arquivo: tools/processo/linhas.ts
teste: tools/processo/espera.test.ts › a correção em 1º na espera abre a linha
- const daSpec = (item: EmEspera) => item.dona === funcionalidade
+ const daSpec = (item: EmEspera) => item.dona === ''
```
```mutacao
arquivo: tools/processo/linhas.ts
teste: tools/processo/espera.test.ts › a correção que já espera não passa
- const negada = recusaDaEspera(frente, linhasLivres(emUso).length) ?? (fila.some(daSpec) ? null : recusaPelaPrioridade(raiz, { registro, andares }, funcionalidade, null, frente.length))
+ const negada = recusaDaEspera(frente, linhasLivres(emUso).length) ?? recusaPelaPrioridade(raiz, { registro, andares }, funcionalidade, null, frente.length)
```
```mutacao
arquivo: tools/processo/linhas.ts
teste: tools/processo/espera.test.ts › da seguinte desconta a linha
- const negada = recusaDaEspera(frente, linhasLivres(emUso).length) ?? (fila.some(daSpec) ? null : recusaPelaPrioridade(raiz, { registro, andares }, funcionalidade, null, frente.length))
+ const negada = recusaDaEspera(frente, linhasLivres(emUso).length) ?? (fila.some(daSpec) ? null : recusaPelaPrioridade(raiz, { registro, andares }, funcionalidade, null))
```
```mutacao
arquivo: tools/processo/linhas.ts
teste: tools/processo/espera.test.ts › a correção que já espera não passa
- (esperava ? null : recusaPelaPrioridade(raiz, { registro, andares }, funcionalidade, pedida, frente.length))
+ recusaPelaPrioridade(raiz, { registro, andares }, funcionalidade, pedida, frente.length)
```
```mutacao
arquivo: tools/processo/linhas.ts
teste: tools/processo/espera.test.ts › só a correção que espera escapa
- const esperava = registro.espera.some((item) => item.dona === funcionalidade && item.slug === correcao)
+ const esperava = registro.espera.some((item) => item.slug === correcao)
```
```mutacao
arquivo: tools/processo/linhas.ts
teste: tools/processo/espera.test.ts › só a correção que espera escapa
- const esperava = registro.espera.some((item) => item.dona === funcionalidade && item.slug === correcao)
+ const esperava = registro.espera.some((item) => item.dona === funcionalidade)
```
```mutacao
arquivo: tools/processo/linhas.ts
teste: tools/processo/espera.test.ts › a entrada que a morte deixa
- const correcao = lerQuadro(raiz)?.linhas.find((linha) => linha.numero === numero)?.correcao ?? null
+ const correcao = lerQuadro(raiz)?.linhas.find((linha) => linha.numero !== numero)?.correcao ?? null
```
```mutacao
arquivo: tools/processo/linhas.ts
teste: tools/processo/espera.test.ts › a entrada que a morte deixa
- const correcao = lerQuadro(raiz)?.linhas.find((linha) => linha.numero === numero)?.correcao ?? null
+ const correcao = null
```
```mutacao
arquivo: tools/processo/espera.ts
teste: tools/processo/espera.test.ts › a entrada que a morte deixa
- rmSync(join(andar.pasta, CAMINHO_DA_AVULSA))
- sairDaEspera(registro, DONA_AVULSA, slug)
- gravar()
+ rmSync(join(andar.pasta, CAMINHO_DA_AVULSA))
+ gravar()
```
```mutacao
arquivo: tools/processo/linhas.ts
teste: tools/processo/espera.test.ts › a entrada que a morte deixa
- function tirarDaFila({ registro, gravar }: Maquina, dona: string, correcao: string | null): void {
- sairDaEspera(registro, dona, correcao)
- gravar()
+ function tirarDaFila({ registro, gravar }: Maquina, dona: string, correcao: string | null): void {
+ gravar()
```
```mutacao
arquivo: tools/processo/linhas.ts
teste: tools/processo/espera.test.ts › a entrada que a morte deixa
- sairDaEspera(registro, dona, correcao)
- gravar()
- }
+ sairDaEspera(registro, dona, correcao)
+ }
```
```mutacao
arquivo: tools/processo/linhas.ts
teste: tools/processo/espera.test.ts › a entrada que a morte deixa
falha: filaDe(a.spec)).toEqual([])
- tirarDaFila(maquina, funcionalidade, correcao)
```
```mutacao
arquivo: tools/processo/tempo.ts
teste: tools/processo/tempo.test.ts › o desconto que começa num intervalo
- const descontado = desconto === null ? 0 : Math.max(0, Math.min(fim, desconto[1]) - Math.max(cursor, desconto[0]))
+ const descontado = desconto === null ? 0 : Math.min(fim, desconto[1]) - Math.max(cursor, desconto[0])
```
```mutacao
arquivo: tools/processo/tempo.ts
teste: tools/processo/tempo.test.ts › o desconto que começa num intervalo
- const descontado = desconto === null ? 0 : Math.max(0, Math.min(fim, desconto[1]) - Math.max(cursor, desconto[0]))
+ const descontado = desconto === null ? 0 : Math.max(0, desconto[1] - Math.max(cursor, desconto[0]))
```
```mutacao
arquivo: tools/processo/tempo.ts
teste: tools/processo/tempo.test.ts › o desconto que começa num intervalo
- const descontado = desconto === null ? 0 : Math.max(0, Math.min(fim, desconto[1]) - Math.max(cursor, desconto[0]))
+ const descontado = desconto === null ? 0 : Math.max(0, Math.min(fim, desconto[1]) - desconto[0])
```
```mutacao
arquivo: tools/processo/tempo.ts
teste: tools/processo/tempo.test.ts › encerra a conta
- acumular(Math.min(Date.parse(evento.quando), ate))
+ acumular(Date.parse(evento.quando))
```
```mutacao
arquivo: tools/processo/tempo.ts
teste: tools/processo/tempo.test.ts › sem registro, ou com intervalo
- const [descontar, repetido] = lidos.values.descontar ?? []
+ const [descontar, repetido] = lidos.values.descontar as string[]
```
```mutacao
arquivo: tools/processo/tempo.ts
teste: tools/processo/tempo.test.ts › sem registro, ou com intervalo
- if (repetido !== undefined) return recusa(`o \`--descontar\` só vale uma vez: ${USO}`)
+ if (false) return recusa(`o \`--descontar\` só vale uma vez: ${USO}`)
```
```mutacao
arquivo: tools/processo/tempo.ts
teste: tools/processo/tempo.test.ts › sem a trava da máquina, ou com o registro
- throw new Error(`${caminho} não se lê. Conserte a linha que não é JSON, ou apague o arquivo para recomeçar a conta`)
+ return []
```
```mutacao
arquivo: tools/processo/tempo.ts
teste: tools/processo/tempo.test.ts › sem a trava da máquina, ou com o registro
- return recusa((erro as Error).message)
+ throw erro
```
```mutacao
arquivo: tools/processo/prioridade.ts
teste: tools/processo/espera.test.ts › com mais gente na espera
falha: not.toMatch(/Partem agora|Sem linha/)
- return { vagas: Math.max(0, linhasLivres(ocupacoes(maquina.andares)).length - reservadas - prontas.length), tocam }
+ return { vagas: linhasLivres(ocupacoes(maquina.andares)).length - reservadas - prontas.length, tocam }
```
```mutacao
arquivo: tools/processo/prioridade.ts
teste: tools/processo/espera.test.ts › as linhas livres que a espera já tem
falha: not.toContain('Partem agora')
- return { vagas: Math.max(0, linhasLivres(ocupacoes(maquina.andares)).length - reservadas - prontas.length), tocam }
+ return { vagas: Math.max(0, linhasLivres(ocupacoes(maquina.andares)).length - prontas.length), tocam }
```
```mutacao
arquivo: tools/processo/prioridade.ts
teste: tools/processo/espera.test.ts › só listam o que a partida aceita
falha: not.toMatch(/Partem agora|Sem linha/)
- return { vagas: Math.max(0, linhasLivres(ocupacoes(maquina.andares)).length - reservadas - prontas.length), tocam }
+ return { vagas: Math.max(0, linhasLivres(ocupacoes(maquina.andares)).length - reservadas), tocam }
```
```mutacao
arquivo: tools/processo/prioridade.ts
teste: tools/processo/espera.test.ts › a marca é só da outra spec
- .filter((tarefa) => !tarefa.feita)
+ .filter((tarefa) => true)
```
```mutacao
arquivo: tools/processo/linhas.ts
teste: tools/processo/espera.test.ts › com tudo segurado
- const prontas = distribuir(plano, emCurso, [], quadro.segurando).semLinha
+ const prontas = distribuir(plano, emCurso, []).semLinha
```
```mutacao
arquivo: tools/processo/linhas.ts
teste: tools/processo/espera.test.ts › só listam o que a partida aceita
- const ociosas = quadro.linhas.map((linha) => linha.numero).filter((numero) => livres.includes(numero))
+ const ociosas = quadro.linhas.map((linha) => linha.numero)
```
```mutacao
arquivo: tools/processo/linhas.ts
teste: tools/processo/espera.test.ts › só listam o que a partida aceita
falha: not.toContain('Sem linha')
- const cabem = Math.min(semLinha.length, vagas - partem.length)
+ const cabem = Math.min(semLinha.length, vagas)
```
```mutacao
arquivo: tools/processo/espera.ts
teste: tools/processo/espera.test.ts › o aviso cita os primeiros
falha: avisos()).toEqual([''])
- .slice(0, linhasLivres(ocupacoes(andares)).length)
+ .slice(0)
```

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| revisor-geral 1ª | `ondeAbrir` ignora a linha já aberta e ociosa, e manda abrir outra | `TODO.md`: muda o que a recusa manda fazer e pede texto que a parte D do `cenarios.md` não traz; o quadro já mostra a linha livre |
| revisor-geral 1ª e infra-guardian 1ª | `avulsa --soltar` e `abandonar` não avisam quem está na espera | `TODO.md`: a `techspec.md` §5.1 e a tabela de comandos do `cenarios.md` põem o aviso só no `encontro`; a linha continua reservada para quem está na fila |
| revisor-geral 1ª | aceitar vários intervalos no `--descontar` | `TODO.md`: muda o contrato do comando; a recusa da repetição acaba com a conta errada calada |
| tenancy-guardian 1ª | `soltarAvulsa` deixa `.processo/ambiente` com o número da linha solta | recusada: sem o arquivo o checkout cai no ambiente 0, que os outros checkouts dividem (`tools/ci/compose.ts`, `numeroDoAmbienteDeTeste`) |
| infra-guardian 2ª e revisor-geral 2ª | sem a trava da máquina, `abandonar` e `encontro` deixam a entrada na `espera` e só avisam do registro de tempo; citar `avulsa --desistir <slug>` quando a linha era de correção | `TODO.md`: só acontece com a trava presa além do prazo, e tem saída manual |
| infra-guardian 2ª | `tirarDaFila` regrava o `maquina.json` mesmo sem correção a tirar, e uma falha de escrita ali vira exceção depois de o quadro mudar; gravar só quando `correcao !== null` | `TODO.md` |
| revisor-geral 2ª | o comentário de `comRegistro` ainda diz que a trava da máquina é "só para o registro" | `TODO.md`: comentário, para a próxima tarefa que tocar `linhas.ts` |
| revisor-geral 2ª | a linha do `tempo` na parte A do `cenarios.md` não lista o `--descontar` repetido nem o registro ilegível | `TODO.md`: as duas recusas já estão na parte D |
| test-engineer 2ª | o nome do teste "o quadro não diz que nada parte" (`espera.test.ts`) se lê ao contrário do que o caso afirma | `TODO.md` |
| test-engineer 2ª | o `gravar()` novo de `soltarAvulsa` não tem bloco de mutação só dele | recusada: o teste já o prova, porque lê a fila gravada depois do `--soltar` (o próprio revisor) |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2027-01-02 04:29:47 | 2027-01-02 04:30:09 | `tenancy-guardian` | 1 | APROVADO | a92ee0a6e6bb8715c |
| 2027-01-02 04:29:51 | 2027-01-02 04:30:16 | `privacy-guardian` | 1 | APROVADO | a2fe4a614becfb402 |
| 2027-01-02 04:29:54 | 2027-01-02 04:30:16 | `conformidade-reviewer` | 1 | APROVADO | a7b6248e172c46a10 |
| 2027-01-02 04:30:00 | 2027-01-02 04:31:29 | `revisor-geral` | 1 | APROVADO | acd8fe3ce38c8b4c1 |
| 2027-01-02 04:29:44 | 2027-01-02 04:32:33 | `infra-guardian` | 1 | APROVADO | ac56bafc19044918f |
| 2027-01-02 04:29:57 | 2027-01-02 04:38:58 | `test-engineer` | 1 | REPROVADO | afa1533ee9ecfa2b2 |
| 2027-01-02 05:09:19 | 2027-01-02 05:09:30 | `tenancy-guardian` | 2 | APROVADO | a6094097f22c86573 |
| 2027-01-02 05:09:23 | 2027-01-02 05:09:36 | `privacy-guardian` | 2 | APROVADO | a1be324a7a6486f41 |
| 2027-01-02 05:09:27 | 2027-01-02 05:09:38 | `conformidade-reviewer` | 2 | APROVADO | a5d5d2ca14ea740ba |
| 2027-01-02 05:09:15 | 2027-01-02 05:09:54 | `infra-guardian` | 2 | APROVADO | a819369f0ea0a0bc9 |
| 2027-01-02 05:09:41 | 2027-01-02 05:10:11 | `revisor-geral` | 2 | APROVADO | a4537176f7ba8e87c |
| 2027-01-02 05:09:37 | 2027-01-02 05:10:47 | `test-engineer` | 2 | APROVADO | a02ffda4828c7f799 |
