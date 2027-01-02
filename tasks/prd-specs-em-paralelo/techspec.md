# Tech Spec — Specs em paralelo

**PRD:** `tasks/prd-specs-em-paralelo/prd.md`
**Status:** aprovada

## 1. Resumo da abordagem

O quadro de cada spec continua no andar dela (`.processo/linhas.json`). A visão da **máquina** é lida dos quadros de todos os
andares (`git worktree list`); só o que não é de um andar vai para a pasta comum do git. O resto é do git, do GitHub
Actions, do Vitest e do Drizzle (D81).

## 2. Módulos afetados

| Módulo (`tools/processo/`, salvo dito) | O quê | RF |
|---|---|---|
| `maquina.ts` (novo) | `maquina.json`, trava, quadros, tempo, dono, paradas, número de D | 5, 8, 9, 16, 17 |
| `linhas.ts` | partida pela máquina, prioridade, espera, `avulsa`, `segurar`, `tempo` | 5 a 8, 16, 18 |
| `lista.ts` (novo) | simula a lista com o `distribuir` | 15 |
| `estado.ts` | `--pode-gerar-tarefas`; só a primeira tabela da seção é dependência (retro da F7) | 3, 15 |
| `migrations.ts` e guarda em `tools/guardas/` (novos) | reserva, diário, snapshots | 9 |
| `packages/core/src/db/esquema-e-banco.int.test.ts`, `tools/ci/banco-do-ambiente.ts` (novos) | banco igual ao código; banco velho recriado | 9 |
| `git-hooks/pre-commit`, `pre-merge-commit`, `base-fixa.ts` (novos) | teto da base fixa | 12 |
| `git-hooks/juncao-de-documento.ts` (novo), `.gitattributes`, `prepare` | drivers de merge | 9, 11 |
| `pouso.ts` (novo) | `trazer`, `validar`, `conferir`, `pegar`, `soltar` | 10 |
| `tools/ci/medir.ts` (novo), `ci.yml`, `esteira.ts` | fatias e prazo calculados | 13, 14 |
| `tools/testes/duracao-dos-casos.ts` (novo), `portao-local.ts` | caso lento | 14 |
| `vigia.ts`, `vigia-pre-run.sh`, `.claude/hooks/contexto-inicial.sh` | um por Orquestrador | 17 |
| skills, papéis e documentos | `cenarios.md`, parte E | 1 a 4, 17 |

## 3. Modelo de dados

Nenhuma tabela. Em `<git-common-dir>/educa/`, fora do git:

```
maquina.json   specs[]     funcionalidade, orquestrador, terminalId, arquiteto, construcaoDesde | null, pousada
               espera[]    slug, dona (avulsa | funcionalidade), orquestrador, desde
               pouso, validacao   dona (funcionalidade | slug), desde, commit | null
               decisoes[]  numero, titulo, funcionalidade
               paradas[]   terminal (nome), pergunta
linhas.jsonl   quando, dono, linha, evento, tarefa | correcao, presas[], prontas[]
```

No `linhas.jsonl`, `evento` é o comando (`abrir`, `partida`, `encontro`, `abandonar`, `segurar`, `soltar`, `fechar`, `avulsa`, `soltou`),
`linha` é nula no que não é de uma linha, e `presas[]` e `prontas[]` são a foto das pendentes da spec naquele instante, com o motivo de uma
lista fechada (`segurada`, `arquivo em comum`, `dependência`): o texto do `segurar` não vai para o registro.

`linhas.json` ganha `segurando[]` (tarefa ou `tudo`, motivo). A avulsa guarda a linha dela em `.processo/avulsa.json`. **Os dois só
valem se a spec ou o slug é o da branch do próprio andar:** o Maestri copia o que o git ignora.

## 4. Comandos

Cada comando, com as travas e as recusas: `cenarios.md`, parte A.

## 5. Fluxo

### 5.1 Partida (RF5 a RF8)

"Ocupada" é a linha em abertura, com tarefa ou com correção, em qualquer quadro válido, ou de uma avulsa. O `n` é o do
ambiente de teste e do par de terminais: a soma não passa de três.

Sob a trava da máquina, a partida recusa se, na ordem (o `abrir` obedece a 1, 2 e 5; ao 5, não, quando a spec tem correção na espera):

1. `n` está ocupada por outra spec ou avulsa;
2. as livres não passam de quem está em `espera`: a tarefa conta todos; a correção, e o `abrir` para ela, só quem está à frente;
3. a tarefa está em `segurando`;
4. a tarefa não corre ao lado do que a **outra** spec tem em curso: mesmo arquivo, dois troncos, ou uma sem caminho
   (`porQueNaoJuntas`, sem a autorização do `tasks.md`). Vale para as duas;
5. quem pede é a seguinte, e isso deixaria sem linha uma tarefa que a atual pode começar agora, ou a tarefa colide (item 4) com
   uma dessas. "Pode começar": o `distribuir` sobre o plano commitado da atual, sem as seguradas **nem as que colidem com o que a
   seguinte tem em curso**.

No item 5, as linhas livres que são de quem está em `espera` não sobram para a atual: a conta da seguinte as desconta.

**Correção.** A avulsa e a da atual que não acham linha entram em `espera`, por ordem de chegada, à frente de tarefa nova das
duas. A da seguinte obedece ao item 5. O item 4 não vale para correção, como hoje. A correção que já está na `espera` não
obedece ao item 5, mesmo que a atual mude depois. Ela sai da `espera` quando recebe a linha; a entrada que uma morte deixa sai
no `encontro`, no `abandonar` ou no `--soltar`.

**A atual** é a de `construcaoDesde` mais antigo, gravado no primeiro `abrir` **antes** do quadro e mantido até o pouso. Quadro
sem registro vale como o mais novo; spec sem andar nunca é a atual. O encontro diz qual Orquestrador avisar.

O primeiro `abrir` de uma spec sem dono a põe no registro com `orquestrador` vazio, e o aviso lê o vazio como `Orquestrador`.

**O aviso do encontro.** Depois de a linha se soltar, o `encontro` toma a trava da máquina, lê o quadro da outra e o registro, e cita
cada outra spec, atual ou seguinte, só quando a partida dela aceitaria uma tarefa agora. Sem a trava, ou sem conseguir ler a outra, diz
que não deu para ver, e não desfaz nada.

**Textos.** O item 4 começa por `a N.0 não corre ao lado da M.0 de <spec>:` e termina no arquivo em comum, nos dois caminhos de tronco
ou na tarefa sem caminho, com o documento dela. A colisão do item 5 diz, depois de `<spec>`, `que é a atual e a tem pronta`
(`cenarios.md`, parte D).

O quadro mostra as três linhas com o dono, aplica os cinco itens ao "Partem agora" e marca as tarefas da seguinte que preveem
arquivo de `git diff --name-only develop...<atual>`. Com uma spec só, 4 e 5 não se aplicam.

O quadro também lista quem está na `espera`. Sem conseguir ver a máquina, mostra só as linhas da spec, diz o motivo e não lista o que parte.

### 5.2 Migrations e decisões (RF9)

`**Migrations reservadas:** 0083 a 0085` no `tasks.md`. O `db:gerar` renumera para o próximo da reserva (sem spec, o maior mais um);
esgotada, recusa. O `criar-tasks` e o `conferir` recusam faixa cruzada com a de outra spec.

O migrador pula calado a migration de `when` menor que o da última aplicada, e o `drizzle-kit check` não acusa. Três defesas:

1. **Guarda do diário** (unidade): `when` e número crescentes, `.sql` em cada entrada, `prevId` igual ao `id` do snapshot
   anterior, último snapshot igual ao esquema do código.
2. **Banco contra código** (integração): um banco nasce das migrations e outro do esquema (`generateMigration`), e os catálogos do
   Postgres se comparam: colunas, restrições, índices, gatilhos e funções. As 67
   diferenças de hoje, de SQL escrito à mão, ficam num arquivo versionado; qualquer outra reprova.
3. **Banco do ambiente:** o preparo da integração e do e2e recria o banco cujas migrations aplicadas não são prefixo do diário.

`migrations.ts juntar`, numa correção com revisores, põe as próprias depois da última da `develop`, refaz número, `when`, `id` e
`prevId` de **todas** e o conteúdo do último snapshot. Própria que refaz restrição, índice, função ou gatilho refeito por uma que
chegou só passa com a linha `-- soma: <objeto> de <migration>` no `.sql`, citando a **última** que o refez.

Na branch de spec sem reserva (`nenhuma`, ou sem a linha) o `db:gerar` recusa. O `drizzle.config.ts` lista os arquivos de esquema
sem os `.test.ts` que moram ao lado, que o `drizzle-kit` não carrega. O esquema do código em forma de snapshot, para o último do
`juntar` e para a guarda, sai de uma geração numa pasta vazia, com a condição `source`, sem build. A guarda também exige que o
`idx` seja o número do nome.

Própria é a que está no diário do checkout e não no da `develop` local. As próprias que já estão depois da `develop` e fora da
faixa das outras specs mantêm o número, e mudam só `when`, `id` e `prevId`; a linha da reserva só é regravada quando a `develop`
alcançou a faixa.

O número de D se reserva com `maquina.ts decisao "<título>"`. Repetido é conflito no driver e recusa no `conferir`.

### 5.3 Documentos (RF11, RF12)

O `pre-commit` e o `pre-merge-commit` rodam com ou sem papel, e só chamam o node se o índice leva `CLAUDE.md` ou `.claude/rules/`.
Recusam a base do índice acima de 40.000 B, com os bytes que sobram, e avisam perto dele.

O driver `documento` vale para os quatro do RF11 e para o `CLAUDE.md`. Roda `git merge-file --diff3` e só resolve o trecho em que
**os dois lados apenas inseriram**: entram os dois, o de quem chega antes. Se o trecho daqui começa numa linha de tabela e o de
quem chega tem texto que não é de tabela, juntar tiraria a linha da tabela dela: fica em conflito. Saída do `merge-file`
diferente de 0 sem conflito que se leia (erro dele, ou documento em CRLF) é falha do driver. Depois confere o **documento inteiro**: chave que não se
repetia em nenhum dos lados e agora se repete na mesma tabela (ou título, ou `D<n>`) vira conflito, com as duas marcadas. A chave
é a primeira célula até o primeiro `(`, `:` ou `;`. Driver que falha deixa conflito. O do `_journal.json` põe antes as entradas de quem
chega.

### 5.4 Pouso (RF10)

- `trazer` faz o merge da `develop`, com a esteira dela verde no último commit com código. Conflito (parada do Joaquim) ou teto:
  aborta, e nada muda.
- `validar` toma a vez do Validador, que é um só. Exige a `develop` no HEAD e, **se a spec recebeu código dela por merge**, a
  esteira verde sobre a soma. Senão, é como hoje.
- `conferir` exige sempre as duas, e manda validar de novo quando a `develop` trouxe código em arquivo da spec.
- `pegar` toma a vez e, **com ela na mão, confere de novo**; se falha, devolve. `soltar <dona> --pousou` exige o commit dela na
  `develop` do GitHub e a marca pousada; sem a opção, desiste. Roda no térreo, com ou sem o andar.
- **A avulsa usa os mesmos comandos**, no andar dela, e a mesma vez. Ali o `trazer` só avisa da esteira vermelha, que é ela quem
  conserta, e o `conferir` exige verde sobre a soma.

Como o `pouso.ts` decide o que os itens acima não dizem:

- `trazer`: junta a `develop` local e a do GitHub quando uma não contém a outra. Commit de código que só está na local não rodou
  em esteira: a spec recusa, e a avulsa avisa. Na falha de um merge, ou acima do teto (conferido também depois do merge, que o
  avanço simples não passa pelo `pre-merge-commit`), volta ao commit de antes com `git reset --hard`, e não com `merge --abort`,
  que não desfaria o primeiro merge.
- Sem o GitHub, o carimbo do portão completo só vale se o portão começou depois do último commit com código.
- `conferir`: o commit que o Validador viu é o da linha "Commit validado" da mesma rodada do veredito; sem ela, ou com um commit
  que não existe, recusa.
- `validar` recusa a correção avulsa: a vez do Validador é de uma funcionalidade.
- `conferir` e `validar` avisam quando não conseguem buscar a `develop` do GitHub, como o `trazer`.
- O que o git lista (o código do último commit, o que o merge da `develop` trouxe, os arquivos da spec) é lido sem detecção de
  renomeação. Arquivo da spec é o que os commits dela mudaram, pelo nome de então, e o que difere da `develop` no HEAD, pelo nome
  de agora: contam os dois.

### 5.5 Escrita, lista e tempo (RF3, RF15, RF16)

`--pode-gerar-tarefas` lê o `tasks.md` da outra **no andar dela**, e o `retro.md` na branch de quem pede. Pousada é a pasta
da **`develop`** com `estado.md`. Sem `tasks.md` não conta; com pendente, parte, e a saída dá os achados e o `estado.md`; toda
concluída, ou pousada, recusa até a retro chegar.

`lista.ts` simula três linhas, com 145 min por tarefa grande e 105 por pequena (medianas da F7). Mostra a cadeia
mais longa, o arquivo que enfileira e as linhas paradas no último terço. **Acima de uma, em média, acusa.**

O `lista.ts` mede a lista inteira, sem olhar os `[x]`, e soma a cadeia em tempo. O último terço é medido em tempo: a F7
dá 1,4 linha parada e a `telas-do-professor`, 0,7. O arquivo que enfileira é o que mais tempo segurou tarefa pronta
nele; no empate, o código vem antes do teste e do documento. Lista sem tarefa e tarefa sem `N_task.md` são recusa. O
`--pode-gerar-tarefas` também recusa quando a `develop` não se lê e quando a pasta do andar da outra sumiu. O
`criar-tasks` gera os arquivos, confere com o `lista.ts` e só então mostra a lista.

`tempo` soma, por linha, os minutos com tarefa, correção, outra spec e sem trabalho, este por motivo.

Os motivos da linha sem trabalho, o primeiro que a última foto tiver: tarefa pronta sem partir, segurada, arquivo em comum, dependência e,
sem pendente presa nem pronta, sem tarefa pendente. A foto só olha o plano da própria spec: a tarefa recusada pelos itens 4
ou 5, ou pela espera, sai como "tarefa pronta sem partir", e a retro não a lê como demora do Orquestrador.

## 6. Isolamento (obrigatório)

Nenhuma query nem rota. Migration pulada, ou desfeita pela da outra spec, deixaria o banco sem restrição de escola: as defesas 1 e
2 e o `juntar` recusam (§5.2).

## 7. Dado pessoal (obrigatório)

Nenhum campo de pessoa. `pergunta` e `motivo` são texto livre, sem dado de pessoa nem segredo. O `linhas.jsonl` guarda 90 dias. No
`docs/lgpd.md` só muda a junção (§5.3), e o `trazer` imprime o que entrou.

## 7b. Conformidade CNE

Não se aplica: sem IA no caminho do aluno.

## 7c. Carga e falha (obrigatório)

Nada em produção. **Ordem das travas:** fila de carga → quadro da spec → máquina. Toda gravação de
`maquina.json` é sob a da máquina (`flock`, espera de 30 s, posse de milissegundos; até 5 s na `parada`).

| Estado | Entra | Sai | Se o processo morre |
|---|---|---|---|
| linha ocupada | `abrir`, `partida`, `avulsa` | `encontro`, `abandonar`, `avulsa --soltar` | continua, com dono; só comando solta |
| correção em `espera` | `partida`, `avulsa` | a que recebe linha, `--desistir` | continua; andar apagado não conta |
| tarefa em `segurando` | `segurar` | `soltar` | continua, com o motivo |
| vez do pouso e do Validador | `pegar`, `validar` | `soltar`, `validar --fim`, com a dona, de qualquer checkout | continua; o quadro avisa depois de 1 h |
| spec em `specs` | `dono`, ao abrir o andar | retro na `develop`, `dono --tirar` (leva a vez e a espera) | terminal recriado: `dono` regrava o id |
| parada | `parada` | `--limpa`, pelo nome do terminal | quem volta limpa a própria |
| número de D | `decisao` | pouso | fica o buraco, sem dano |

Pasta de andar que sumiu, ou `maquina.json` ilegível: recusa. GitHub fora do ar: `trazer` segue;
`validar` e `conferir` exigem o portão completo local. Corridas: parte C.

**A esteira.** São 20 jobs simultâneos ([limites](https://docs.github.com/en/actions/reference/limits)), e cada push pedirá 24: o
segundo espera (D79).

`medir`, primeiro job, dá `⌈casos ÷ 190⌉` fatias (14 hoje; o limite é 197 casos) e `13 + ⌈commits × 0,06 s ÷ 60⌉` minutos ao
`verificar` (16 hoje). Execução sem job de e2e nunca é verde.

Com o `medir` vermelho, o `verificar` e o e2e aparecem pulados. A seção "Esteira vermelha no `verificar` ou na unidade" do
`docs/runbook.md` e a linha dos `ci:*` do `README.md` dizem que os dois números são calculados.

Um repórter do Vitest grava a duração dos casos de unidade e integração. O caso do diff que passa de metade do prazo **do HEAD**,
como no e2e, é medido de novo sozinho. Acima outra vez, reprova.

Na unidade e na integração o prazo do HEAD se acha pelo arquivo, pelos títulos dos `describe` e pelo do caso: o caso movido de arquivo
conta como novo (no e2e ele leva o prazo, achado pelo título em qualquer spec).

## 8. Uso de IA

Nenhum.

## 9. Frontend

Nenhuma tela.

**Dois Orquestradores (RF17).** `maquina.ts dono` registra a spec, o nome e o terminal. Andar com outro dono não é seu, nem
sozinho; sem dono, como hoje. O início de sessão diz a cada um o que é dele: a
spec, ou a retro da que pousou. O primeiro usa a limpeza e as rotinas de hoje; o `Orquestrador 2`, as mesmas com `2` no nome. Com
outro registrado, a vigia olha só os pares das linhas, o Arquiteto e a vez do Validador do seu;
senão, o time todo.

A spec sem dono é do `Orquestrador`: conta como de outro só para quem registrou a sua com outro nome. O par da linha de uma correção avulsa não é
olhado quando há outro dono, porque o registro não diz de quem ela é: a vigia acorda com ele trabalhando.

## 10. Testes

Por RF, com camada e mutação: `cenarios.md`. Sem e2e. São **12 tarefas**.

## 11. Conformidade com as regras

Regra 10: §5.2. Regra 20: §5.3. Regra 40: `cenarios.md`. Regra 80: §7c.

## 12. Premissas não verificadas

- **Dois terminais Maestro (provado em 01/01, `estado.md`):** o segundo, Maestro, roda `floor`, `routine`, `recruit` e `dismiss`
  dos próprios terminais. Não alcança terminal fora da árvore dele, nem para `connect`: quem liga os pares ao `Orquestrador 2` é
  o primeiro, uma vez. O `PEDIDO de comando` fica para o que ele não alcançar.
- **Drivers (verificado na 6.0, git 2.56):** o git os chama na raiz do checkout, também num worktree com o comando pedido de uma
  subpasta, e o `--remerge-diff` do `conferir-entregas` refaz o merge com eles (`tools/processo/juncao-de-documento.int.test.ts`).
- `VERIFICADO em 02/01/2027` **Matriz vinda de outro job.** `fromJSON(needs.<job>.outputs.<saída>)` na matriz e `needs` em
  `timeout-minutes` e `strategy` em `name` funcionam: na execução 53285798837, à mão, na branch da linha, depois do commit da
  9.0, o `medir` entregou 14 fatias, nasceram os jobs `e2e 1/14` a `e2e 14/14` e o `verificar` começou.

## 13. Riscos técnicos

- **A X9 muda a própria ferramenta.** O quadro de hoje segue válido.
- **`packages/shared` inteiro é tronco** e enfileira.
