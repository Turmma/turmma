# Tarefa 1.0 — A máquina tem três linhas, e as duas specs as enxergam

**Funcionalidade:** specs-em-paralelo · **Depende de:** nenhuma
**Subagentes obrigatórios:** `infra-guardian`, `tenancy-guardian`, `privacy-guardian`, `conformidade-reviewer`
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

- [x] 1.1 — `quadro.ts`: move para lá o quadro e a trava; `linhas.ts` os reexporta, e os testes de hoje não mudam
- [x] 1.2 — `maquina.ts`: `maquina.json` por renomeação, a trava M (30 s, `comAMaquina`), os quadros dos andares e `avulsa.json`, que só valem se são da branch do próprio andar. O arquivo nasce com todos os campos da §3, com `espera`, `pouso`, `validacao` e `pousada`. A pousada sai do registro quando o `retro.md` dela está na `develop`
- [x] 1.3 — `reserva.ts`: lê `**Migrations reservadas:**` no `tasks.md` de cada andar e acha a faixa cruzada (a 5.0 e a 7.0 a usam)
- [x] 1.4 — `abrir` e `partida` recusam o item 1 da §5.1, com o dono; `segurar` e `soltar`, com o item 3
- [x] 1.5 — `dono`, `--tirar`, `decisao` e `parada`
- [x] 1.6 — `andares-de-teste.ts`: extrai de `linhas.test.ts` o `andares`, o `andaresComOrigem`, o `rodar`, o `preso` e o `encontroPreso`, e acrescenta a segunda spec e o `flock` da parte C
- [x] 1.7 — `registrar-decisao` (número e RF12) e `docs/processo-sem-maestri.md`, com o termo testado
- [x] 1.8 — Testes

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
|`eslint-suppressions.json`|alterado: a contagem de complexidade do `linhas.ts` baixa de 5 para 4, porque uma função complexa saiu para o `quadro.ts` e o `eslint` falha com supressão que sobra|
|`tools/guardas/catraca.test.ts`|alterado: o `TETO` de complexidade baixa de 230 para 229, com a supressão que saiu|
|`tools/renomear/mapas/9.json`|alterado: o `Linha` que a onda 9 deixou ficar no `linhas.ts` mudou para o `quadro.ts`, e a classificação `fica` o acompanha|
|`tasks/prd-specs-em-paralelo/3_task.md`|alterado: as linhas do `linhas.ts` que ela cita e o formato `Avulsa`|
|`tasks/prd-specs-em-paralelo/11_task.md`|alterado: a `parada` roda num terminal do térreo|
|`TODO.md`|alterado: as duas recomendações da revisão que mudam comportamento|

## Testes que provam a regra

|Cenário|Tipo|O que prova|O que distingue|Caso|
|---|---|---|---|---|
|RF5.1|unidade|a quarta partida é recusada, em `a` e em `b`|duas linhas em `a`, uma em `b`|`maquina.test.ts › com duas linhas em `a` e uma em `b`, a quarta partida é recusada, em `a` e em `b`, com o dono (RF5.1, parte D)`|
|RF5.2|unidade|a avulsa ocupa a 3|o slug na recusa|`maquina.test.ts › a correção avulsa ocupa a linha dela, e a recusa traz o slug (RF5.2)`|
|RF5.3|unidade|arquivo copiado não ocupa|um caso por arquivo|`maquina.test.ts › o `linhas.json` de uma spec copiado … (RF5.3)` e `› o `avulsa.json` copiado … (RF5.3)`|
|RF5.4|unidade|checkout parado não ocupa; em abertura, sim|as duas metades|`maquina.test.ts › linha aberta e parada de outra spec não ocupa (RF5.4)` e `› linha em abertura de outra spec ocupa (RF5.4)`|
|RF5.5|unidade|spec sem registro conta|quadro com tarefa|`maquina.test.ts › a spec conta pelo quadro dela, sem estar no registro (RF5.5)`|
|RF5.6|unidade|o `segurando` sobrevive à partida|outra tarefa parte|`maquina.test.ts › a segurada não parte … (RF5.6, item 3)`|
|RF5.7|processo|depois de reiniciar, a linha segue ocupada|nenhum processo vivo|`maquina.int.test.ts › sem nenhum processo vivo, a linha segue ocupada, com o dono, lida dos dois andares; `abandonar` a solta`|
|RF5.8|processo|pasta de andar que sumiu: recusa|`git worktree list` ainda a lista|`maquina.int.test.ts › o andar que `git worktree list` ainda lista sem a pasta recusa …`|
|RF9.16|processo|`decisao`: seguidos, mesmo título, disco de outro andar|D escrito sem commit|`maquina.int.test.ts › dois títulos dão números seguidos, o mesmo título o mesmo número …`|
|RF12.6|unidade|texto do `registrar-decisao`|cada frase|`harness/textos-da-maquina.test.ts › estão todos nos arquivos` e `› sem "$termo" em $arquivo, vermelho`|
|RF17.9|processo|duas paradas; limpar uma deixa a outra|terminal recriado, outro id|`maquina.int.test.ts › duas paradas aparecem juntas; limpar uma deixa a outra …`|
|RF17.10|processo|`maestri` que não responde: 5 s|o comando seguinte obtém a trava|`maquina.int.test.ts › o `maestri` que não responde não prende ninguém …`|
|RF17.11|unidade|`dono` regrava a pousada sem andar|spec nova sem andar: recusa|`maquina.test.ts › a pousada sem andar é regravada (RF17.11)` e `› spec nova sem andar é recusada, e nada é gravado (RF17.11)`|
|RF18.1|unidade|os testes de hoje passam|com e sem `MAESTRI_TERMINAL_ID`|`linhas.test.ts › duas linhas se encontram na spec …`, e os quatro arquivos de antes (`linhas`, `linhas-sinal`, `estado`, `vigia`): 171 casos passaram com a variável e sem ela|
|C3|processo|dois `abrir`; `abrir` e partida|as duas ordens|`maquina.int.test.ts › C3. o `abrir` de `b` e a partida de `a` …` (as duas ordens) e `› C3. dois `abrir` na mesma linha …`|
|C7|processo|duas `decisao`|títulos diferentes|`maquina.int.test.ts › C7. duas `decisao` com títulos diferentes, na fila da máquina, dão dois números`|
|C13|processo|`SIGKILL` com a trava na mão|o seguinte a obtém|`maquina.int.test.ts › C13. a partida morta com SIGKILL com a trava na mão não a deixa presa`|
|faixa cruzada|unidade|as reservas de dois andares que se cruzam são achadas|encostadas passam; `nenhuma`; linha ausente|`reserva.test.ts › se cruzam quando dividem um número …`, `› acha só os pares …`, `› lê o `tasks.md` de cada spec no andar dela …`, `› `nenhuma` e a linha ausente não reservam`, `› a reserva ilegível diz de qual `tasks.md` é`|
|Parte A|unidade|cada recusa e efeito dos comandos acima, com o parecido que passa|`maquina.json` ilegível fica como estava; a pousada fica até a retro na `develop`|`maquina.test.ts › o `abrir` recusa a linha em uso por outra spec …`, `› o que o `segurar` recusa …`, `› o `soltar` do que não estava segurado …`, `› o `--tirar` com linha em uso …`, `› sem título, recusa e não reserva`, `› o registro que %s é recusado e fica como estava`, `› a spec pousada fica no registro …`|
|Parte D|unidade|"a linha 2 está com a tarefa 5.0…"|por inteiro|o caso do RF5.1: a frase inteira, com `toEqual`|
|Parte E|unidade|`maquina.ts dono` em `docs/processo-sem-maestri.md`; `maquina.ts decisao` na skill|o comando citado existe|`harness/textos-da-maquina.test.ts › estão todos nos arquivos` e `› o comando citado existe`|

## Como testar

- **Andares:** `linhas.test.ts › duas linhas se encontram na spec…` (o `andares`); para a segunda spec, outro `worktree` com `spec/b`
- **Corrida:** `linhas.test.ts › a partida da linha 2 durante o encontro da linha 1 espera…` (`rodar`, `preso`). Espere pela fila em `/proc/locks` (`fila-de-carga.test.ts › lê /proc/locks…`), e nunca por tempo
- **`maestri` falso:** `vigia.test.ts`, `montar`
- **Texto:** `seguir.test.ts`, `REQUISITOS_DO_TEXTO`; o teste também confere que o comando citado existe
- **Rodar:** `npx vitest run --project unidade tools/processo/maquina.test.ts`; `--project processo` para o `.int.test.ts`
- **Armadilha:** o vermelho vem do resultado, e não do prazo

## Autoconferência

As 13 perguntas do `task-template.md`:

1. Mutações: seção "Mutações".
2. Não há tela.
3. Cada caso tem o segundo dado: duas linhas em `a` e uma em `b`; linha parada e linha em abertura; quadro copiado; registro com outra spec; faixa encostada e faixa cruzada; branch que não é de spec.
4. A partida confere a própria spec antes do item 1: os casos partem tarefa válida em linha própria ociosa, e a frase inteira da recusa prova que foi o item 1 ou o 3.
5. As asserções olham código de saída, texto, quadro e registro no disco.
6. Não há guarda de lint nem de estrutura nova. O teste de texto tira cada termo numa amostra e confere que o comando citado existe.
7. Os cabeçalhos de `maquina.ts` e `reserva.ts` dizem só o que o código de hoje faz.
8. Não há divergência.
9. O quadro e a trava saíram de `linhas.ts` para `quadro.ts`, sem cópia; os ajudantes de teste, para `andares-de-teste.ts`.
10. C3, C7 e C13, com a ordem forçada pela fila de `/proc/locks` e por um `git` de mentira, nunca por tempo.
11. Não há banco nem escola. Cada linha da tabela tem caso.
12. `infra-guardian`: item 6 (concorrência), pela trava da máquina com a conferência e a gravação na mesma posse, e o item 11, pelas corridas. Os demais não se aplicam (sem servidor, banco, fila ou IA). `tenancy-guardian`: sem tabela nem repository. `privacy-guardian`: o registro guarda nome de terminal, funcionalidade e a pergunta da parada, sem dado de escola ou de pessoa, e os testes usam dado sintético. `conformidade-reviewer`: sem nota, correção, Tutor ou indicador. O `achados/indice.md` só tem a revisão da spec.
13. Os prazos (30 s e 5 s) são da spec; a tarefa não mede número nenhum.

## Fora do escopo desta tarefa

Prioridade e espera: os itens 2, 4 e 5 (2.0, 3.0). O passo 7 e o protocolo citam `segurar` e `parada` na 11.0. A vez do pouso (7.0).

## Divergências resolvidas nesta tarefa

nenhuma

## Mutações

--faltando: 23 linhas (128 blocos, 23 motivos)

Motivos do que o `--faltando` lista sem bloco:

- **`andares-de-teste.ts` (86, 89, 146, 154, 173 e 190):** é ajudante de teste; quem o prova são os casos que o usam, e as corridas (C3, C7, C13) ficam vermelhas se a espera pela fila falha. `(linha) => linha.includes('->')`, `() => comando.jaSaiu()` e `naFila(caminho) >= depois` são termos dele.
- **`linhas.ts` 180:** é o ramo do ternário cuja condição o bloco `segurada === null` troca.
- **`linhas.ts` 435, 440, 507 e 509 a 512, e `quadro.ts` 39, 83, 84, 86, 90, 111, 112 e 139:** linhas de `linhas.ts` que só mudaram de arquivo, de recuo (para dentro da trava da máquina) ou ganharam `export`; os casos de `linhas.test.ts` seguem a prová-las, e o arquivo não mudou asserção. Os termos: `linha.tarefa !== null`, `linha.correcao !== null`, `comTrabalho(linha)`, `linha.abrindo === true`.
- **`maquina.ts` 135:** sem o `?? []`, o andar sem quadro lança. **274:** `split` sempre devolve um item; o `?? ''` é só do tipo. **285:** é o ramo do bloco `paradas.length < 0`.
- **`maquina.ts` 315, termo `terminal === undefined`:** os argumentos são posicionais, e sem o terminal também falta a pergunta; o termo só estreita o tipo.
- **`linhas.ts` 576, termo `alvo === null`:** nenhum item segurado tem `tarefa` nula, e a contagem já recusa; o termo só estreita o tipo.
- **`reserva.ts` 29, termo `valor === undefined`:** o bloco o tira.


```mutacao
arquivo: tools/processo/maquina.ts
teste: tools/processo/maquina.test.ts › o prazo da trava da máquina vem do ambiente
- return prazo > 0 ? { prazoDaMaquinaMs: prazo } : {}
+ return { prazoDaMaquinaMs: prazo }
```
```mutacao
arquivo: tools/processo/maquina.ts
teste: tools/processo/maquina.test.ts › os andares são os do git
- const valor = (chave: string) => bloco.split('\n').find((linha) => linha.startsWith(`${chave} `))?.slice(chave.length + 1) ?? ''
+ const valor = (chave: string) => bloco.split('\n').find((linha) => linha.startsWith(`${chave} `))?.slice(chave.length + 1) ?? '?'
```
```mutacao
arquivo: tools/processo/maquina.ts
teste: tools/processo/maquina.test.ts › os andares são os do git
- return { pasta: valor('worktree'), branch: valor('branch').replace(/^refs\/heads\//, '') }
+ return { pasta: valor('worktree'), branch: valor('branch') }
```
```mutacao
arquivo: tools/processo/maquina.ts
teste: tools/processo/maquina.test.ts › o `linhas.json` de uma spec copiado
- return quadro?.spec === andar.branch ? quadro : null
+ return quadro
```
```mutacao
arquivo: tools/processo/maquina.ts
teste: tools/processo/maquina.test.ts › a quarta partida é recusada
- if (!existsSync(caminho)) return null
```
```mutacao
arquivo: tools/processo/maquina.ts
teste: tools/processo/maquina.test.ts › o `avulsa.json` copiado
- return andar.branch === `${PREFIXO_DA_BRANCH_DE_CORRECAO}${avulsa.slug}` ? avulsa : null
+ return avulsa
```
```mutacao
arquivo: tools/processo/maquina.ts
teste: tools/processo/maquina.test.ts › linha aberta e parada de outra spec não ocupa
- .filter(ocupada)
```
```mutacao
arquivo: tools/processo/maquina.ts
teste: tools/processo/maquina.test.ts › a correção avulsa ocupa a linha dela
- return [...dasSpecs, ...(avulsa === null ? [] : [{ linha: avulsa.linha, dona: andar.branch, oQue: `a correção avulsa ${avulsa.slug}` }])]
+ return [...dasSpecs, ]
```
```mutacao
arquivo: tools/processo/maquina.ts
teste: tools/processo/maquina.test.ts › a recusa diz quais linhas estão livres
- const deOutra = emUso.find((ocupacao) => ocupacao.linha === numero && ocupacao.dona !== dona)
+ const deOutra = emUso.find((ocupacao) => ocupacao.dona !== dona)
```
```mutacao
arquivo: tools/processo/maquina.ts
teste: tools/processo/maquina.test.ts › só a linha pedida, e de outra dona, recusa
- const deOutra = emUso.find((ocupacao) => ocupacao.linha === numero && ocupacao.dona !== dona)
+ const deOutra = emUso.find((ocupacao) => ocupacao.linha === numero)
```
```mutacao
arquivo: tools/processo/maquina.ts
teste: tools/processo/maquina.test.ts › só a linha pedida, e de outra dona, recusa
- if (deOutra === undefined) return null
+ if (deOutra === undefined) return ''
```
```mutacao
arquivo: tools/processo/maquina.ts
teste: tools/processo/maquina.test.ts › a recusa diz quais linhas estão livres
- const livres = Array.from({ length: MAXIMO_DE_LINHAS }, (_, indice) => indice + 1).filter((linha) => !emUso.some((ocupacao) => ocupacao.linha === linha))
+ const livres = Array.from({ length: MAXIMO_DE_LINHAS }, (_, indice) => indice + 1)
```
```mutacao
arquivo: tools/processo/maquina.ts
teste: tools/processo/maquina.test.ts › a quarta partida é recusada
- return `a linha ${String(numero)} está com ${deOutra.oQue}. Livre: ${livres.length === 0 ? 'nenhuma' : livres.join(', ')}.`
+ return `a linha ${String(numero)} está com ${deOutra.oQue}. Livre: ${livres.join(', ')}.`
```
```mutacao
arquivo: tools/processo/maquina.ts
teste: tools/processo/maquina.test.ts › a quarta partida é recusada
- if (!existsSync(caminho)) return registroVazio()
```
```mutacao
arquivo: tools/processo/maquina.ts
teste: tools/processo/maquina.test.ts › o registro que não tem espera
- return LISTAS.every((lista) => Array.isArray(dado?.[lista])) ? (dado as Registro) : null
+ return dado as Registro
```
```mutacao
arquivo: tools/processo/maquina.ts
teste: tools/processo/maquina.test.ts › o registro que não tem specs
- const LISTAS = ['specs', 'espera', 'decisoes', 'paradas'] as const
+ const LISTAS = ['espera', 'decisoes', 'paradas'] as const
```
```mutacao
arquivo: tools/processo/maquina.ts
teste: tools/processo/maquina.test.ts › o registro que não tem espera
- const LISTAS = ['specs', 'espera', 'decisoes', 'paradas'] as const
+ const LISTAS = ['specs', 'decisoes', 'paradas'] as const
```
```mutacao
arquivo: tools/processo/maquina.ts
teste: tools/processo/maquina.test.ts › o registro que não tem decisoes
- const LISTAS = ['specs', 'espera', 'decisoes', 'paradas'] as const
+ const LISTAS = ['specs', 'espera', 'paradas'] as const
```
```mutacao
arquivo: tools/processo/maquina.ts
teste: tools/processo/maquina.test.ts › o registro que não tem paradas
- const LISTAS = ['specs', 'espera', 'decisoes', 'paradas'] as const
+ const LISTAS = ['specs', 'espera', 'decisoes'] as const
```
```mutacao
arquivo: tools/processo/maquina.ts
teste: tools/processo/maquina.test.ts › o registro que não é JSON
  } catch {
- return null
+ return registroVazio()
```
```mutacao
arquivo: tools/processo/maquina.ts
teste: tools/processo/maquina.int.test.ts › C7. duas
- const trava = await pegarTrava(caminhoDaTravaDaMaquina(raiz), opcoes.prazoDaMaquinaMs ?? PRAZO_DA_MAQUINA_MS)
+ const trava = await pegarTrava(caminhoDaTravaDaMaquina(raiz), opcoes.prazoDaMaquinaMs ?? 0)
```
```mutacao
arquivo: tools/processo/maquina.ts
teste: tools/processo/maquina.test.ts › a trava da máquina presa além do prazo
- if (typeof trava === 'string') return recusa(trava === 'prazo' ? OUTRO_COMANDO : SEM_FLOCK)
+ if (typeof trava === 'string') return recusa(SEM_FLOCK)
```
```mutacao
arquivo: tools/processo/maquina.ts
teste: tools/processo/maquina.int.test.ts › sem o `flock` na máquina
- if (typeof trava === 'string') return recusa(trava === 'prazo' ? OUTRO_COMANDO : SEM_FLOCK)
+ if (typeof trava === 'string') return recusa(OUTRO_COMANDO)
```
```mutacao
arquivo: tools/processo/maquina.ts
teste: tools/processo/maquina.test.ts › o registro que é null
- if (registro === null) return recusa(`${arquivo} não se lê. Conserte o arquivo; nada foi gravado.`)
+ if (registro === null) return { codigo: 0, texto: '' }
```
```mutacao
arquivo: tools/processo/maquina.ts
teste: tools/processo/maquina.test.ts › a pasta de andar que sumiu recusa
- if (sumido !== undefined) return recusa(`a pasta do andar ${sumido.pasta} sumiu, e não se sabe o que a linha dele fazia. Se ele foi apagado, rode \`git worktree prune\`.`)
```
```mutacao
arquivo: tools/processo/maquina.ts
teste: tools/processo/maquina.test.ts › a spec pousada fica no registro
- const vivas = registro.specs.filter((spec) => !(spec.pousada && tenta(raiz, 'cat-file', '-e', `develop:tasks/prd-${spec.funcionalidade}/retro.md`).ok))
+ const vivas = registro.specs.filter((spec) => !(tenta(raiz, 'cat-file', '-e', `develop:tasks/prd-${spec.funcionalidade}/retro.md`).ok))
```
```mutacao
arquivo: tools/processo/maquina.ts
teste: tools/processo/maquina.test.ts › a spec pousada fica no registro
- const vivas = registro.specs.filter((spec) => !(spec.pousada && tenta(raiz, 'cat-file', '-e', `develop:tasks/prd-${spec.funcionalidade}/retro.md`).ok))
+ const vivas = registro.specs.filter((spec) => !(spec.pousada))
```
```mutacao
arquivo: tools/processo/maquina.ts
teste: tools/processo/maquina.test.ts › sem o arquivo, ele nasce vazio
- if (!existsSync(arquivo) || saiuAlguma) gravar()
+ if (saiuAlguma) gravar()
```
```mutacao
arquivo: tools/processo/maquina.ts
teste: tools/processo/maquina.test.ts › a spec pousada fica no registro
- if (!existsSync(arquivo) || saiuAlguma) gravar()
+ if (!existsSync(arquivo)) gravar()
```
```mutacao
arquivo: tools/processo/maquina.ts
teste: tools/processo/maquina.test.ts › registra o Orquestrador com o terminal
- terminalId: opcoes.terminalId ?? null,
+ terminalId: opcoes.terminalId ?? anterior?.terminalId ?? null,
```
```mutacao
arquivo: tools/processo/maquina.ts
teste: tools/processo/maquina.test.ts › registra o Orquestrador com o terminal
- arquiteto: opcoes.arquiteto ?? anterior?.arquiteto ?? null,
+ arquiteto: anterior?.arquiteto ?? null,
```
```mutacao
arquivo: tools/processo/maquina.ts
teste: tools/processo/maquina.test.ts › registra o Orquestrador com o terminal
- arquiteto: opcoes.arquiteto ?? anterior?.arquiteto ?? null,
+ arquiteto: opcoes.arquiteto ?? null,
```
```mutacao
arquivo: tools/processo/maquina.ts
teste: tools/processo/maquina.test.ts › registra o Orquestrador com o terminal
- construcaoDesde: anterior?.construcaoDesde ?? null,
+ construcaoDesde: null,
```
```mutacao
arquivo: tools/processo/maquina.ts
teste: tools/processo/maquina.test.ts › registra o Orquestrador com o terminal
- pousada: anterior?.pousada ?? false,
+ pousada: false,
```
```mutacao
arquivo: tools/processo/maquina.ts
teste: tools/processo/maquina.test.ts › spec nova sem andar é recusada
- const anterior = registro.specs.find((spec) => spec.funcionalidade === funcionalidade)
+ const anterior = registro.specs[0]
```
```mutacao
arquivo: tools/processo/maquina.ts
teste: tools/processo/maquina.test.ts › a pousada sem andar é regravada
- if (anterior === undefined && !andares.some((andar) => andar.branch === branch)) {
+ if (!andares.some((andar) => andar.branch === branch)) {
```
```mutacao
arquivo: tools/processo/maquina.ts
teste: tools/processo/maquina.test.ts › registra o Orquestrador com o terminal
- if (anterior === undefined && !andares.some((andar) => andar.branch === branch)) {
+ if (anterior === undefined) {
```
```mutacao
arquivo: tools/processo/maquina.ts
teste: tools/processo/maquina.test.ts › registra o Orquestrador com o terminal
- registro.specs = [...registro.specs.filter((spec) => spec.funcionalidade !== funcionalidade), donoRegistrado(anterior, funcionalidade, orquestrador, opcoes)]
+ registro.specs = [...registro.specs, donoRegistrado(anterior, funcionalidade, orquestrador, opcoes)]
```
```mutacao
arquivo: tools/processo/maquina.ts
teste: tools/processo/maquina.test.ts › a linha em uso de outra spec não segura
- const emUso = ocupacoes(andares).filter((ocupacao) => ocupacao.dona === branch)
+ const emUso = ocupacoes(andares)
```
```mutacao
arquivo: tools/processo/maquina.ts
teste: tools/processo/maquina.test.ts › o `--tirar` com linha em uso é recusado
- if (emUso.length > 0) return recusa(emUso.map((ocupacao) => `a linha ${String(ocupacao.linha)} está com ${ocupacao.oQue}`).join('; '))
```
```mutacao
arquivo: tools/processo/maquina.ts
teste: tools/processo/maquina.test.ts › o `--tirar` leva a spec
- registro.specs = registro.specs.filter((spec) => spec.funcionalidade !== funcionalidade)
```
```mutacao
arquivo: tools/processo/maquina.ts
teste: tools/processo/maquina.test.ts › o `--tirar` leva a spec
- registro.espera = registro.espera.filter((item) => item.dona !== funcionalidade)
```
```mutacao
arquivo: tools/processo/maquina.ts
teste: tools/processo/maquina.test.ts › o `--tirar` leva a spec
- if (registro.pouso?.dona === funcionalidade) registro.pouso = null
```
```mutacao
arquivo: tools/processo/maquina.ts
teste: tools/processo/maquina.test.ts › o `--tirar` leva a spec
- if (registro.pouso?.dona === funcionalidade) registro.pouso = null
+ registro.pouso = null
```
```mutacao
arquivo: tools/processo/maquina.ts
teste: tools/processo/maquina.test.ts › o `--tirar` leva a spec
- if (registro.validacao?.dona === funcionalidade) registro.validacao = null
```
```mutacao
arquivo: tools/processo/maquina.ts
teste: tools/processo/maquina.test.ts › o `--tirar` leva a spec
- if (registro.validacao?.dona === funcionalidade) registro.validacao = null
+ registro.validacao = null
```
```mutacao
arquivo: tools/processo/maquina.ts
teste: tools/processo/maquina.test.ts › o maior da `develop` conta
- const maiorDecisao = (texto: string) => Math.max(0, ...[...texto.matchAll(/^\*\*D(\d+) —/gm)].map((achado) => Number(achado[1])))
+ const maiorDecisao = (texto: string) => Math.max(0, ...[...texto.matchAll(/\*\*D(\d+) —/gm)].map((achado) => Number(achado[1])))
```
```mutacao
arquivo: tools/processo/maquina.ts
teste: tools/processo/maquina.test.ts › o maior da `develop` conta
- return Math.max(naDevelop.ok ? maiorDecisao(naDevelop.saida) : 0, ...emDisco, ...reservadas.map((item) => item.numero))
+ return Math.max(0, ...emDisco, ...reservadas.map((item) => item.numero))
```
```mutacao
arquivo: tools/processo/maquina.ts
teste: tools/processo/maquina.test.ts › o maior da `develop` conta
- return Math.max(naDevelop.ok ? maiorDecisao(naDevelop.saida) : 0, ...emDisco, ...reservadas.map((item) => item.numero))
+ return Math.max(naDevelop.ok ? maiorDecisao(naDevelop.saida) : 0, ...emDisco)
```
```mutacao
arquivo: tools/processo/maquina.ts
teste: tools/processo/maquina.int.test.ts › dois títulos dão números seguidos
- return Math.max(naDevelop.ok ? maiorDecisao(naDevelop.saida) : 0, ...emDisco, ...reservadas.map((item) => item.numero))
+ return Math.max(naDevelop.ok ? maiorDecisao(naDevelop.saida) : 0, ...reservadas.map((item) => item.numero))
```
```mutacao
arquivo: tools/processo/maquina.ts
teste: tools/processo/maquina.test.ts › sem título, recusa e não reserva
- if (limpo === '') return recusa('a decisão pede o título entre aspas')
```
```mutacao
arquivo: tools/processo/maquina.ts
teste: tools/processo/maquina.test.ts › sem título, recusa e não reserva
- const limpo = titulo.trim()
+ const limpo = titulo
```
```mutacao
arquivo: tools/processo/maquina.ts
teste: tools/processo/maquina.test.ts › o maior da `develop` conta
- const reservada = registro.decisoes.find((item) => item.titulo === limpo)
+ const reservada = registro.decisoes[0]
```
```mutacao
arquivo: tools/processo/maquina.ts
teste: tools/processo/maquina.test.ts › o maior da `develop` conta
- if (reservada !== undefined) return { codigo: 0, texto: `D${String(reservada.numero)}` }
```
```mutacao
arquivo: tools/processo/maquina.ts
teste: tools/processo/maquina.test.ts › pedida da branch spec/exemplo--l1
- .replace(/^(spec|correcao)\//, '')
+ .replace(/^(correcao)\//, '')
```
```mutacao
arquivo: tools/processo/maquina.ts
teste: tools/processo/maquina.test.ts › pedida da branch correcao/fuso
- .replace(/^(spec|correcao)\//, '')
+ .replace(/^(spec)\//, '')
```
```mutacao
arquivo: tools/processo/maquina.ts
teste: tools/processo/maquina.int.test.ts › duas paradas aparecem juntas
- paradas.length === 0
+ paradas.length < 0
```
```mutacao
arquivo: tools/processo/maquina.ts
teste: tools/processo/maquina.int.test.ts › o `maestri` que não responde
- return spawnSync('maestri', argumentos, { cwd: raiz, stdio: 'ignore', timeout: PRAZO_DO_MAESTRI_MS, killSignal: 'SIGKILL' }).status === 0
+ return spawnSync('maestri', argumentos, { cwd: raiz, stdio: 'ignore', timeout: PRAZO_DO_MAESTRI_MS, killSignal: 'SIGKILL' }).status !== 1
```
```mutacao
arquivo: tools/processo/maquina.ts
teste: tools/processo/maquina.int.test.ts › o `maestri` que não responde
- return spawnSync('maestri', argumentos, { cwd: raiz, stdio: 'ignore', timeout: PRAZO_DO_MAESTRI_MS, killSignal: 'SIGKILL' }).status === 0
+ return spawnSync('maestri', argumentos, { cwd: raiz, stdio: 'ignore', killSignal: 'SIGKILL' }).status === 0
```
```mutacao
arquivo: tools/processo/maquina.ts
teste: tools/processo/maquina.int.test.ts › duas paradas aparecem juntas
- registro.paradas = registro.paradas.filter((item) => item.terminal !== terminal)
```
```mutacao
arquivo: tools/processo/maquina.ts
teste: tools/processo/maquina.int.test.ts › duas paradas aparecem juntas
- if (pergunta !== null) registro.paradas.push({ terminal, pergunta })
+ registro.paradas.push({ terminal, pergunta: String(pergunta) })
```
```mutacao
arquivo: tools/processo/maquina.ts
teste: tools/processo/maquina.int.test.ts › duas paradas aparecem juntas
- const feito = pergunta === null ? `Parada de ${terminal} limpa.` : `Parada de ${terminal} registrada.`
+ const feito = pergunta === '' ? `Parada de ${terminal} limpa.` : `Parada de ${terminal} registrada.`
```
```mutacao
arquivo: tools/processo/maquina.ts
teste: tools/processo/maquina.int.test.ts › o `maestri` que não responde
- if (publicarNoTerreo(raiz, registro.paradas)) return { codigo: 0, texto: feito }
+ if (publicarNoTerreo(raiz, registro.paradas) || true) return { codigo: 0, texto: feito }
```
```mutacao
arquivo: tools/processo/maquina.ts
teste: tools/processo/maquina.test.ts › `--tirar` sem funcionalidade
- if (funcionalidade === undefined) return null
```
```mutacao
arquivo: tools/processo/maquina.ts
teste: tools/processo/maquina.test.ts › o `dono` lê o terminal do ambiente
- if (valores.tirar === true) return tirarDono(raiz, funcionalidade, opcoesDaMaquina(ambiente))
```
```mutacao
arquivo: tools/processo/maquina.ts
teste: tools/processo/maquina.test.ts › `dono` sem o nome
- if (orquestrador === undefined) return null
```
```mutacao
arquivo: tools/processo/maquina.ts
teste: tools/processo/maquina.int.test.ts › duas paradas aparecem juntas
- if (limpa !== undefined) return parada(raiz, limpa, null, opcoes)
```
```mutacao
arquivo: tools/processo/maquina.ts
teste: tools/processo/maquina.test.ts › `parada` sem a pergunta
- if (terminal === undefined || pergunta === undefined) return null
+ if (terminal === undefined) return null
```
```mutacao
arquivo: tools/processo/maquina.ts
teste: tools/processo/maquina.test.ts › opção que não existe
  } catch {
- return recusa(USO)
+ return { codigo: 0, texto: '' }
```
```mutacao
arquivo: tools/processo/maquina.ts
teste: tools/processo/maquina.test.ts › o `dono` lê o terminal do ambiente
- if (comando === 'dono') pedido = doDono(raiz, resto, lidos.values, ambiente)
+ if (comando === 'dona') pedido = doDono(raiz, resto, lidos.values, ambiente)
```
```mutacao
arquivo: tools/processo/maquina.ts
teste: tools/processo/maquina.test.ts › sem título, recusa e não reserva
- else if (comando === 'decisao') pedido = decisao(raiz, resto[0] ?? '', opcoes)
+ else if (comando === 'decisao') pedido = decisao(raiz, resto[0] ?? 'x', opcoes)
```
```mutacao
arquivo: tools/processo/maquina.ts
teste: tools/processo/maquina.int.test.ts › duas paradas aparecem juntas
- else if (comando === 'parada') pedido = daParada(raiz, resto, lidos.values.limpa, opcoes)
+ else if (comando === 'paradas') pedido = daParada(raiz, resto, lidos.values.limpa, opcoes)
```
```mutacao
arquivo: tools/processo/maquina.ts
teste: tools/processo/maquina.test.ts › comando que não existe
- return pedido ?? recusa(USO)
+ return pedido ?? { codigo: 0, texto: '' }
```
```mutacao
arquivo: tools/processo/maquina.ts
teste: tools/processo/maquina.int.test.ts › dois títulos dão números seguidos
- if (import.meta.filename === process.argv[1]) {
+ if (process.argv.length < 0) {
```
```mutacao
arquivo: tools/processo/quadro.ts
teste: tools/processo/maquina.test.ts › a segurada não parte
- gravarQuadro(raiz, { ...quadroDoDisco, spec, linhas: [...quadroDoDisco.linhas.filter((linha) => linha.numero !== numero), ...(nova === null ? [] : [nova])] })
+ gravarQuadro(raiz, { spec, linhas: [...quadroDoDisco.linhas.filter((linha) => linha.numero !== numero), ...(nova === null ? [] : [nova])] })
```
```mutacao
arquivo: tools/processo/quadro.ts
teste: tools/processo/maquina.int.test.ts › C13. a partida morta
- const filho = spawn('flock', ['-w', String(prazoMs / 1000), '-E', String(SAIDA_DE_PRAZO_DO_FLOCK), caminho, 'sh', '-c', 'echo travado; cat >/dev/null'], {
+ const filho = spawn('flock', ['-w', String(prazoMs / 1000), '-E', String(SAIDA_DE_PRAZO_DO_FLOCK), caminho, 'sh', '-c', 'echo travado; read x || sleep 20'], {
  // O `flock` lê o prazo com a vírgula do idioma da máquina: "0.3" é inválido em português. Em C é sempre o ponto.
  env: { ...process.env, LC_ALL: 'C' },
  stdio: ['pipe', 'pipe', 'ignore'],
  })
  filho.stdin.on('error', () => undefined)
  const acabou = new Promise<number | null>((fim) => filho.once('close', fim))
  return new Promise((resolver) => {
  filho.once('error', () => resolver('falhou'))
- filho.stdout.once('data', () => resolver({ soltar: async () => { filho.stdin.end(); await acabou } }))
+ filho.stdout.once('data', () => resolver({ soltar: async () => { filho.stdin.end('fim\n'); await acabou } }))
```
```mutacao
arquivo: tools/processo/linhas.ts
teste: tools/processo/maquina.test.ts › o quadro lista a segurada entre as presas
  const motivo =
- segurada !== undefined
+ segurada === null
```
```mutacao
arquivo: tools/processo/linhas.ts
teste: tools/processo/maquina.test.ts › `tudo` segura todas
- const seguradaDa = (segurando: readonly Segurada[], numero: number) => segurando.find((item) => item.tarefa === 'tudo' || item.tarefa === numero)
+ const seguradaDa = (segurando: readonly Segurada[], numero: number) => segurando.find((item) => item.tarefa === numero)
```
```mutacao
arquivo: tools/processo/linhas.ts
teste: tools/processo/maquina.test.ts › a segurada não parte
- const seguradaDa = (segurando: readonly Segurada[], numero: number) => segurando.find((item) => item.tarefa === 'tudo' || item.tarefa === numero)
+ const seguradaDa = (segurando: readonly Segurada[], numero: number) => segurando.find((item) => item.tarefa === 'tudo')
```
```mutacao
arquivo: tools/processo/linhas.ts
teste: tools/processo/maquina.test.ts › o `abrir` recusa a linha em uso
  return comAMaquina(raiz, opcoes, ({ andares }): Resultado | Abertura => {
  const deOutra = recusaDaLinhaDeOutra(ocupacoes(andares), numero, spec)
- if (deOutra !== null) return recusa(deOutra)
```
```mutacao
arquivo: tools/processo/linhas.ts
teste: tools/processo/maquina.test.ts › a quarta partida é recusada
  return comAMaquina(raiz, opcoes, ({ andares }): Resultado => {
  const deOutra = recusaDaLinhaDeOutra(ocupacoes(andares), numero, spec)
- if (deOutra !== null) return recusa(deOutra)
```
```mutacao
arquivo: tools/processo/linhas.ts
teste: tools/processo/maquina.int.test.ts › C3. o `abrir` de `b` e a partida de `a` na mesma linha, com duas livres .a partida primeiro
+ const { andaresDoGit } = await import('./maquina.ts')
+ const antes = ocupacoes(andaresDoGit(raiz))
  return comAMaquina(raiz, opcoes, ({ andares }): Resultado | Abertura => {
- const deOutra = recusaDaLinhaDeOutra(ocupacoes(andares), numero, spec)
+ const deOutra = recusaDaLinhaDeOutra(antes, numero, spec)
```
```mutacao
arquivo: tools/processo/linhas.ts
teste: tools/processo/maquina.int.test.ts › C3. o `abrir` de `b` e a partida de `a` na mesma linha, com duas livres .o abrir primeiro
+ const { andaresDoGit } = await import('./maquina.ts')
+ const antes = ocupacoes(andaresDoGit(raiz))
  return comAMaquina(raiz, opcoes, ({ andares }): Resultado => {
- const deOutra = recusaDaLinhaDeOutra(ocupacoes(andares), numero, spec)
+ const deOutra = recusaDaLinhaDeOutra(antes, numero, spec)
```
```mutacao
arquivo: tools/processo/linhas.ts
teste: tools/processo/maquina.test.ts › `tudo` segura todas
- const segurada = tarefa === null ? undefined : seguradaDa(quadro.segurando ?? [], tarefa)
+ const segurada = seguradaDa(quadro.segurando ?? [], tarefa as number)
```
```mutacao
arquivo: tools/processo/linhas.ts
teste: tools/processo/maquina.test.ts › a segurada não parte
- if (segurada !== undefined) return recusa(`a ${String(tarefa)}.0 está segurada: ${segurada.motivo}. Solte com \`node tools/processo/linhas.ts soltar ${String(segurada.tarefa)}\``)
```
```mutacao
arquivo: tools/processo/linhas.ts
teste: tools/processo/maquina.test.ts › `tudo` segura todas
- const alvoDaSegurada = (texto: string): Segurada['tarefa'] | null => (texto === 'tudo' ? 'tudo' : /^\d+(\.0)?$/.test(texto) ? Number.parseInt(texto, 10) : null)
+ const alvoDaSegurada = (texto: string): Segurada['tarefa'] | null => (/^\d+(\.0)?$/.test(texto) ? Number.parseInt(texto, 10) : null)
```
```mutacao
arquivo: tools/processo/linhas.ts
teste: tools/processo/maquina.test.ts › o que o `segurar` recusa
- const alvoDaSegurada = (texto: string): Segurada['tarefa'] | null => (texto === 'tudo' ? 'tudo' : /^\d+(\.0)?$/.test(texto) ? Number.parseInt(texto, 10) : null)
+ const alvoDaSegurada = (texto: string): Segurada['tarefa'] | null => (texto === 'tudo' ? 'tudo' : /^\d+/.test(texto) ? Number.parseInt(texto, 10) : null)
```
```mutacao
arquivo: tools/processo/linhas.ts
teste: tools/processo/maquina.test.ts › segurar de novo troca o motivo
- const alvoDaSegurada = (texto: string): Segurada['tarefa'] | null => (texto === 'tudo' ? 'tudo' : /^\d+(\.0)?$/.test(texto) ? Number.parseInt(texto, 10) : null)
+ const alvoDaSegurada = (texto: string): Segurada['tarefa'] | null => (texto === 'tudo' ? 'tudo' : /^\d+$/.test(texto) ? Number.parseInt(texto, 10) : null)
```
```mutacao
arquivo: tools/processo/linhas.ts
teste: tools/processo/maquina.test.ts › `tudo` segura todas
- const nomeDaSegurada = (alvo: Segurada['tarefa']) => (alvo === 'tudo' ? 'tudo' : `a ${String(alvo)}.0`)
+ const nomeDaSegurada = (alvo: Segurada['tarefa']) => `a ${String(alvo)}.0`
```
```mutacao
arquivo: tools/processo/linhas.ts
teste: tools/processo/maquina.test.ts › o que o `segurar` recusa
  function segurarSobATrava(raiz: string, texto: string, motivo: string): Resultado {
  const contexto = contextoDe(raiz)
- if (typeof contexto === 'string') return recusa(contexto)
+ if (typeof contexto === 'string') return { codigo: 0, texto: '' }
```
```mutacao
arquivo: tools/processo/linhas.ts
teste: tools/processo/maquina.test.ts › o `soltar` do que não estava segurado
  function soltarSobATrava(raiz: string, texto: string): Resultado {
  const contexto = contextoDe(raiz)
- if (typeof contexto === 'string') return recusa(contexto)
+ if (typeof contexto === 'string') return { codigo: 0, texto: '' }
```
```mutacao
arquivo: tools/processo/linhas.ts
teste: tools/processo/maquina.test.ts › o que o `segurar` recusa
- if (alvo === null) return recusa(`"${texto}" não é tarefa (5 ou 5.0) nem tudo`)
```
```mutacao
arquivo: tools/processo/linhas.ts
teste: tools/processo/maquina.test.ts › o que o `segurar` recusa
- if (motivo.trim() === '') return recusa('segurar pede o motivo entre aspas')
```
```mutacao
arquivo: tools/processo/linhas.ts
teste: tools/processo/maquina.test.ts › `tudo` segura todas
- if (alvo !== 'tudo') {
+ if (alvo !== null) {
```
```mutacao
arquivo: tools/processo/linhas.ts
teste: tools/processo/maquina.test.ts › o que o `segurar` recusa
- const doPlano = lerPlano(raiz, funcionalidade).find((tarefa) => tarefa.numero === alvo)
+ const doPlano = lerPlano(raiz, funcionalidade)[1]
```
```mutacao
arquivo: tools/processo/linhas.ts
teste: tools/processo/maquina.test.ts › o que o `segurar` recusa
  const doPlano = lerPlano(raiz, funcionalidade).find((tarefa) => tarefa.numero === alvo)
- if (!doPlano) return recusa(`a ${String(alvo)}.0 não está no tasks.md`)
+ if (!doPlano) return { codigo: 0, texto: '' }
```
```mutacao
arquivo: tools/processo/linhas.ts
teste: tools/processo/maquina.test.ts › o que o `segurar` recusa
  if (!doPlano) return recusa(`a ${String(alvo)}.0 não está no tasks.md`)
- if (doPlano.feita) return recusa(`a ${String(alvo)}.0 já está concluída`)
```
```mutacao
arquivo: tools/processo/linhas.ts
teste: tools/processo/maquina.test.ts › o que o `segurar` recusa
- if (emCursoNo(quadro).includes(alvo)) return recusa(`a ${String(alvo)}.0 está em curso: o que a segura é o encontro ou o abandonar`)
```
```mutacao
arquivo: tools/processo/linhas.ts
teste: tools/processo/maquina.test.ts › segurar de novo troca o motivo
- gravarQuadro(raiz, { ...quadro, segurando: [...(quadro.segurando ?? []).filter((item) => item.tarefa !== alvo), { tarefa: alvo, motivo: motivo.trim() }] })
+ gravarQuadro(raiz, { ...quadro, segurando: [...(quadro.segurando ?? []), { tarefa: alvo, motivo: motivo.trim() }] })
```
```mutacao
arquivo: tools/processo/linhas.ts
teste: tools/processo/maquina.test.ts › o `soltar` do que não estava segurado
- const resto = (quadro.segurando ?? []).filter((item) => item.tarefa !== alvo)
+ const resto = (quadro.segurando ?? []).filter(() => false)
```
```mutacao
arquivo: tools/processo/linhas.ts
teste: tools/processo/maquina.test.ts › o `soltar` do que não estava segurado
- if (alvo === null || resto.length === (quadro.segurando ?? []).length) return recusa(`"${texto}" não está segurada em ${funcionalidade}`)
+ if (alvo === null) return recusa(`"${texto}" não está segurada em ${funcionalidade}`)
```
```mutacao
arquivo: tools/processo/linhas.ts
teste: tools/processo/maquina.test.ts › o quadro lista a segurada entre as presas
- const { presas } = situacaoDasPendentes(plano, emCurso, quadro.segurando)
+ const { presas } = situacaoDasPendentes(plano, emCurso)
```
```mutacao
arquivo: tools/processo/linhas.ts
teste: tools/processo/maquina.test.ts › o quadro lista a segurada entre as presas
- const { partidas, semLinha } = distribuir(plano, emCurso, quadro.linhas.filter((linha) => !ocupada(linha)).map((linha) => linha.numero), quadro.segurando)
+ const { partidas, semLinha } = distribuir(plano, emCurso, quadro.linhas.filter((linha) => !ocupada(linha)).map((linha) => linha.numero))
```
```mutacao
arquivo: tools/processo/linhas.ts
teste: tools/processo/maquina.int.test.ts › `segurar` e `soltar` mudam o quadro
- if (comando === 'segurar') return segurar(raiz, primeiro, segundo, opcoes)
```
```mutacao
arquivo: tools/processo/linhas.ts
teste: tools/processo/maquina.int.test.ts › `segurar` e `soltar` mudam o quadro
- if (comando === 'soltar') return soltar(raiz, primeiro, opcoes)
```
```mutacao
arquivo: tools/processo/reserva.ts
teste: tools/processo/reserva.test.ts › lê a faixa e o número só
- const achado = /^(\d{4})(?: a (\d{4}))?$/.exec(valor)
+ const achado = /^(\d{4})(?: a (\d{4}))$/.exec(valor)
```
```mutacao
arquivo: tools/processo/reserva.ts
teste: tools/processo/reserva.test.ts › linha que não se lê
- const achado = /^(\d{4})(?: a (\d{4}))?$/.exec(valor)
+ const achado = /^(\d{4})(?: a (\d{4}))?/.exec(valor)
```
```mutacao
arquivo: tools/processo/reserva.ts
teste: tools/processo/reserva.test.ts › linha que não se lê
- return achado === null ? null : { de: Number(achado[1]), ate: Number(achado[2] ?? achado[1]) }
+ return { de: Number(achado[1]), ate: Number(achado[2] ?? achado[1]) }
```
```mutacao
arquivo: tools/processo/reserva.ts
teste: tools/processo/reserva.test.ts › lê a faixa e o número só
- return achado === null ? null : { de: Number(achado[1]), ate: Number(achado[2] ?? achado[1]) }
+ return achado === null ? null : { de: Number(achado[1]), ate: Number(achado[2]) }
```
```mutacao
arquivo: tools/processo/reserva.ts
teste: tools/processo/reserva.test.ts › `nenhuma` e a linha ausente
- const valor = /^\*\*Migrations reservadas:\*\*(.*)$/m.exec(conteudoTasks)?.[1]?.trim()
+ const valor = /\*\*Migrations reservadas:\*\*(.*)$/m.exec(conteudoTasks)?.[1]?.trim()
```
```mutacao
arquivo: tools/processo/reserva.ts
teste: tools/processo/reserva.test.ts › `nenhuma` e a linha ausente
- if (valor === undefined || /^nenhuma\b/.test(valor)) return null
+ if (/^nenhuma\b/.test(valor)) return null
```
```mutacao
arquivo: tools/processo/quadro.ts
teste: tools/processo/linhas.test.ts › a partida da linha 2 durante o encontro da linha 1 espera
- const trava = await pegarTrava(join(raiz, CAMINHO_DA_TRAVA), opcoes.prazoDaTravaMs ?? PRAZO_DA_TRAVA_MS)
+ const trava = await pegarTrava(join(raiz, CAMINHO_DA_TRAVA), opcoes.prazoDaTravaMs ?? 0)
```
```mutacao
arquivo: tools/processo/quadro.ts
teste: tools/processo/linhas.test.ts › quem espera a trava além do prazo sai com
- if (typeof trava === 'string') return recusa(trava === 'prazo' ? ENCONTRO_EM_CURSO : SEM_FLOCK)
+ if (typeof trava === 'string') return recusa(SEM_FLOCK)
```
```mutacao
arquivo: tools/processo/linhas.ts
teste: tools/processo/linhas.test.ts › a volta do abrir à trava espera o encontro que a segura
- const trava = await pegarTrava(join(raiz, CAMINHO_DA_TRAVA), opcoes.prazoDaTravaMs ?? PRAZO_DA_TRAVA_MS)
+ const trava = await pegarTrava(join(raiz, CAMINHO_DA_TRAVA), opcoes.prazoDaTravaMs ?? 0)
```
```mutacao
arquivo: tools/processo/reserva.ts
teste: tools/processo/reserva.test.ts › `nenhuma` e a linha ausente
- if (valor === undefined || /^nenhuma\b/.test(valor)) return null
+ if (valor === undefined) return null
```
```mutacao
arquivo: tools/processo/reserva.ts
teste: tools/processo/reserva.test.ts › linha que não se lê
- if (faixa === null || faixa.de > faixa.ate) throw new Error(`reserva de migrations ilegível em ${origem}: "${valor}"`)
+ if (faixa !== null && faixa.de > faixa.ate) throw new Error(`reserva de migrations ilegível em ${origem}: "${valor}"`)
```
```mutacao
arquivo: tools/processo/reserva.ts
teste: tools/processo/reserva.test.ts › linha que não se lê
- if (faixa === null || faixa.de > faixa.ate) throw new Error(`reserva de migrations ilegível em ${origem}: "${valor}"`)
+ if (faixa === null) throw new Error(`reserva de migrations ilegível em ${origem}: "${valor}"`)
```
```mutacao
arquivo: tools/processo/reserva.ts
teste: tools/processo/reserva.test.ts › a spec sem `tasks.md`
- .filter((andar) => andar.branch.startsWith(PREFIXO_DA_BRANCH_DE_SPEC) && !andar.branch.includes(SUFIXO_DA_LINHA))
+ .filter((andar) => !andar.branch.includes(SUFIXO_DA_LINHA))
```
```mutacao
arquivo: tools/processo/reserva.ts
teste: tools/processo/reserva.test.ts › lê o `tasks.md` de cada spec
- .filter((andar) => andar.branch.startsWith(PREFIXO_DA_BRANCH_DE_SPEC) && !andar.branch.includes(SUFIXO_DA_LINHA))
+ .filter((andar) => andar.branch.startsWith(PREFIXO_DA_BRANCH_DE_SPEC))
```
```mutacao
arquivo: tools/processo/reserva.ts
teste: tools/processo/reserva.test.ts › a spec sem `tasks.md`
- const faixa = existsSync(caminho) ? lerReserva(readFileSync(caminho, 'utf8'), caminho) : null
+ const faixa = lerReserva(readFileSync(caminho, 'utf8'), caminho)
```
```mutacao
arquivo: tools/processo/reserva.ts
teste: tools/processo/reserva.test.ts › a reserva ilegível diz de qual
- const faixa = existsSync(caminho) ? lerReserva(readFileSync(caminho, 'utf8'), caminho) : null
+ const faixa = existsSync(caminho) ? lerReserva(readFileSync(caminho, 'utf8')) : null
```
```mutacao
arquivo: tools/processo/reserva.ts
teste: tools/processo/reserva.test.ts › acha só os pares que se cruzam
- return reservas.flatMap((uma, indice) => reservas.slice(indice + 1).filter((outra) => seCruzam(uma, outra)).map((outra): [Reserva, Reserva] => [uma, outra]))
+ return reservas.flatMap((uma) => reservas.filter((outra) => seCruzam(uma, outra)).map((outra): [Reserva, Reserva] => [uma, outra]))
```
```mutacao
arquivo: tools/processo/maquina.ts
teste: tools/processo/maquina.int.test.ts › C7. duas
falha: toEqual(['D1\n', 'D2\n'])
+ const antesDaTrava = lerRegistro(caminhoDoRegistro(raiz))
  const trava = await pegarTrava(caminhoDaTravaDaMaquina(raiz), opcoes.prazoDaMaquinaMs ?? PRAZO_DA_MAQUINA_MS)
  if (typeof trava === 'string') return recusa(trava === 'prazo' ? OUTRO_COMANDO : SEM_FLOCK)
  try {
  const arquivo = caminhoDoRegistro(raiz)
- const registro = lerRegistro(arquivo)
+ const registro = antesDaTrava
```
```mutacao
arquivo: tools/processo/maquina.ts
teste: tools/processo/maquina.test.ts › linha em abertura de outra spec ocupa
falha: a abertura em curso de b
- .filter(ocupada)
+ .filter((linha) => linha.tarefa !== null || linha.correcao !== null)
```
```mutacao
arquivo: tools/processo/linhas.ts
teste: tools/processo/maquina.int.test.ts › C3. dois
falha: toEqual([0, 1])
  return comAMaquina(raiz, opcoes, ({ andares }): Resultado | Abertura => {
  const deOutra = recusaDaLinhaDeOutra(ocupacoes(andares), numero, spec)
- if (deOutra !== null) return recusa(deOutra)
```
```mutacao
arquivo: tools/processo/reserva.ts
teste: tools/processo/reserva.test.ts › a spec sem `tasks.md`
- return faixa === null ? [] : [{ funcionalidade, ...faixa }]
+ return [{ funcionalidade, ...faixa }]
```
```mutacao
arquivo: tools/processo/reserva.ts
teste: tools/processo/reserva.test.ts › se cruzam quando dividem um número
- export const seCruzam = (uma: FaixaDeMigrations, outra: FaixaDeMigrations) => uma.de <= outra.ate && outra.de <= uma.ate
+ export const seCruzam = (uma: FaixaDeMigrations, outra: FaixaDeMigrations) => outra.de <= uma.ate
```
```mutacao
arquivo: tools/processo/reserva.ts
teste: tools/processo/reserva.test.ts › se cruzam quando dividem um número
- export const seCruzam = (uma: FaixaDeMigrations, outra: FaixaDeMigrations) => uma.de <= outra.ate && outra.de <= uma.ate
+ export const seCruzam = (uma: FaixaDeMigrations, outra: FaixaDeMigrations) => uma.de <= outra.ate
```

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| `revisor-geral` e `infra-guardian`, 1ª | `linhas.json` ou `avulsa.json` com JSON quebrado derruba os comandos com erro cru, sem dizer o arquivo | `TODO.md` ("Processo e dívida do F0"): muda o comportamento e pede teste e mutação |
| `infra-guardian`, 1ª | andar de spec com HEAD solto tem as linhas ocupadas contadas como livres (o revisor não reproduziu) | `TODO.md` ("Processo e dívida do F0"): recusa nova, pede teste e mutação |
| `revisor-geral`, 1ª | levar aos textos do protocolo e dos passos que a `parada` roda num terminal do térreo | tarefa 11.0, que escreve esses textos |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2027-01-01 13:23:29 | 2027-01-01 13:23:49 | `tenancy-guardian` | 1 | APROVADO | a3e247b38af2490af |
| 2027-01-01 13:23:32 | 2027-01-01 13:23:59 | `privacy-guardian` | 1 | APROVADO | af884c3545b7d975d |
| 2027-01-01 13:23:35 | 2027-01-01 13:23:59 | `conformidade-reviewer` | 1 | APROVADO | a542f20c2952a418f |
| 2027-01-01 13:23:40 | 2027-01-01 13:24:36 | `revisor-geral` | 1 | APROVADO | ab237f74f9066c6b0 |
| 2027-01-01 13:23:27 | 2027-01-01 13:24:41 | `infra-guardian` | 1 | APROVADO | a0ddc9b4892ac6bc7 |
| 2027-01-01 13:23:37 | 2027-01-01 13:27:46 | `test-engineer` | 1 | REPROVADO | a2b4f3e0da78c6b93 |
| 2027-01-01 13:59:13 | 2027-01-01 13:59:20 | `tenancy-guardian` | 2 | APROVADO | ad5b160e656553f81 |
| 2027-01-01 13:59:17 | 2027-01-01 13:59:26 | `privacy-guardian` | 2 | APROVADO | a975916ba480b2ef9 |
| 2027-01-01 13:59:21 | 2027-01-01 13:59:30 | `conformidade-reviewer` | 2 | APROVADO | a2ce1914f2501231e |
| 2027-01-01 13:59:06 | 2027-01-01 13:59:37 | `revisor-geral` | 2 | APROVADO | a0e6e5efd585f46eb |
| 2027-01-01 13:59:02 | 2027-01-01 13:59:39 | `test-engineer` | 2 | APROVADO | af3822aaccf61bf50 |
| 2027-01-01 13:59:09 | 2027-01-01 13:59:39 | `infra-guardian` | 2 | APROVADO | a9ed325c55ff79da0 |
