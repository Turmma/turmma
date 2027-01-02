# Cenários — Specs em paralelo

Acompanha a `techspec.md`. Parte A: cada comando, com travas e recusas. B: os casos por RF (`RF6.3` é o
terceiro do RF6), com a mutação que derruba cada um. C: as corridas (`C1`…), com a ordem forçada. D: os textos. E: o que muda em cada skill, papel e documento.

"Atual" é a spec `a`, e "seguinte", a `b`, nas specs de ensaio. Todo caso de processo roda em repositório temporário, com
`git worktree` de verdade, sem Maestri e sem rede. Onde o comando chama `maestri` ou `gh`, um programa falso no `PATH` grava o que
recebeu. A saída real guardada em fixture vai recortada aos campos que o código lê: sem autor, e-mail, caminho da máquina nem id de
terminal (o repositório é público).

## A. Comandos, travas e recusas

Travas: **Q** é a do quadro da spec (`.processo/linhas.lock`); **M**, a da máquina. Quem pega as duas pega Q antes de M.

| Comando | Travas | Faz | Recusa (código 1) quando |
|---|---|---|---|
| `linhas.ts abrir <n> <checkout>` | Q, M (a conferência e a gravação da linha em abertura, na mesma posse; o `npm ci`, fora) | como hoje; no primeiro, e só depois de passar pelas recusas, grava `construcaoDesde` antes do quadro. O comando não diz para que é a linha: com correção da spec na `espera`, conta quem está à frente da primeira dela, e o item 5 não se aplica; sem, a espera inteira | §5.1, itens 1, 2 e 5, e as de hoje |
| `linhas.ts partida <n> <N \| correcao:slug>` | Q, M | como hoje, e imprime `orquestrador: <nome>`. Correção da atual sem linha que ela possa usar (nenhuma livre, ou as livres são de quem está à frente) entra em `espera` e sai com 1, com a posição; com uma que pode usar e não abriu, manda abrir. A correção que já está na `espera` não obedece ao item 5 | §5.1 |
| `linhas.ts encontro`, `abandonar`, `fechar` | Q; M só no fim, para o registro de tempo e, no `encontro`, o aviso | como hoje; a correção que deixa a linha (`encontro`, `abandonar`) sai também da `espera`. O `encontro` lê a espera e a tarefa pronta da outra, e diz quem avisar: cada outra spec, só quando a partida dela aceitaria uma tarefa agora. Sem a trava M em 30 s, avisa que o registro se perdeu ou que não deu para ver a outra, e não desfaz nada | as de hoje |
| `linhas.ts avulsa <n> <checkout>` | M | dá a linha `n` à correção do andar, com o ambiente `n` | checkout fora de `correcao/<slug>`; a avulsa que já tem outra linha; linha em uso com outra livre (diz qual). Sem linha que ela possa usar (§5.1, item 2), entra em `espera`, com o Orquestrador do terminal que pediu; sem registro, `Orquestrador` |
| `linhas.ts avulsa --soltar <slug>`, `--desistir <slug>` | M | solta a linha, e tira a correção da `espera` se a entrada ficou; tira da espera (avulsa ou da spec), e diz de quem era cada entrada | o slug não tem linha; não está na espera |
| `linhas.ts segurar <N\|tudo> "<motivo>"`, `soltar <N\|tudo>` | Q; M só no fim, para o registro de tempo | a tarefa deixa de contar como pronta | motivo vazio; tarefa fora do `tasks.md`, concluída ou em curso; `soltar` do que não estava segurado |
| `linhas.ts tempo <func> [--descontar <de>..<ate>]` | — | minutos por linha e por motivo, e desde quando conta | nenhum registro; intervalo que não se lê |
| `lista.ts <func>` | — | cadeia, arquivo que enfileira, linhas paradas no último terço | acima de uma linha parada, sem `**Fim estreito:** <arquivo e por que não se divide>`; ciclo; dependência que não existe |
| `estado.ts --pode-gerar-tarefas <func>` | — | diz se o `criar-tasks` parte, e o caminho dos achados da outra | §5.5 |
| `migrations.ts gerar` (o `db:gerar`) | — | número da reserva (sem spec, o maior mais um, fora da faixa das outras) e `when` | branch de spec sem reserva; reserva esgotada; `drizzle-kit` sem arquivo novo e sem "No schema changes" |
| `migrations.ts conferir` | — | guarda do diário e reservas | qualquer condição falha; faixa cruzada, ou abaixo da última da `develop` |
| `migrations.ts juntar` | — | §5.2; lista onde o nome antigo aparece (`git grep`) e acerta a linha da reserva. As que chegaram são as que vêm depois do snapshot que o `prevId` da primeira própria cita, e não as do merge-base, que depois do merge é a própria `develop` | própria já na `develop` do GitHub; sem `develop` ou `origin/develop`; `develop` com migration que não está aqui; `prevId` da primeira própria fora do diário da `develop`; `drizzle/` com alteração; própria que refaz objeto refeito por uma que chegou, sem `-- soma: <objeto> de <migration>`, ou citando uma que não é a última |
| `pouso.ts trazer` | Q (na avulsa, nenhuma) | merge da `develop`, em `spec/<func>` ou `correcao/<slug>`; imprime as linhas que entraram em `docs/lgpd.md` | árvore suja; driver fora do `git config`; esteira da `develop` vermelha, correndo ou sem execução no último commit com código; conflito (código 4); teto da base; `develop` local com código que não foi para o GitHub. O `gh` que não responde não recusa: avisa. Na avulsa, a esteira e o código não enviado só avisam |
| `pouso.ts validar` / `validar --fim <func>` | M | toma e devolve a vez do Validador; o `--fim` roda em qualquer checkout | §5.4 (sem GitHub, o carimbo do portão completo, começado depois do último código, vale pela esteira); a correção avulsa, que não se valida; a vez é da outra (diz desde quando); a vez não é de `<func>` |
| `pouso.ts conferir` | — | diz se pousa e, na spec, se é preciso validar de novo. Vale em `spec/<func>` e em `correcao/<slug>` | `develop` local ou do GitHub fora do HEAD; esteira vermelha, correndo ou sem execução; `gh` que não responde, sem o carimbo do portão completo começado depois do último código; `D<n>` repetido com outro título; faixa de migration cruzada; na spec, sem validação aprovada, ou sem o "Commit validado" da rodada do veredito |
| `pouso.ts pegar` / `soltar <func\|slug> [--pousou]` | M | a vez do pouso, da spec ou da avulsa. `pegar` grava o commit, e pedido de novo pela mesma dona confere e regrava; `--pousou` marca a spec pousada e apaga as reservas de D dela. O `soltar` roda em qualquer checkout, com ou sem o andar da dona | na ordem: a vez é da outra; `conferir` recusa, antes ou depois de pegar. A vez não é de `<dona>`; `--pousou` com o commit gravado fora da `develop` do GitHub |
| `maquina.ts dono <func> <nome> [--arquiteto <nome>]`, `--tirar` | M | registra ou regrava o dono, com o `MAESTRI_TERMINAL_ID` (sem a variável, só o nome). `--tirar` leva a vez e a espera dela, com ou sem andar | registrar spec nova sem andar (regravar a pousada passa); `--tirar` com linha em uso |
| `maquina.ts decisao "<título>"` | M | reserva e devolve o próximo `D<n>`: o maior entre a `develop`, os andares (disco), o térreo e as reservas, mais um. Título já reservado devolve o mesmo número | título vazio |
| `maquina.ts parada <terminal> "<pergunta>"` / `--limpa <terminal>` | M, também no `maestri floor status`, com prazo de 5 s | recompõe o status do térreo com as paradas de todos | nunca |

Em todos: `maquina.json` ilegível, andar listado cuja pasta sumiu, e trava não obtida em 30 s ("outro comando está com a máquina")
são recusa, e nada é gravado. Sem o arquivo, ele é criado vazio. A mensagem diz a saída: `git worktree prune` para a pasta que sumiu, e o caminho para o arquivo
ilegível. `maquina.json` é gravado por renomeação, como o quadro: quem lê sem a trava nunca vê metade.

**Registro e espera.** O primeiro `abrir` de spec sem dono a põe no registro com `orquestrador` vazio, lido como `Orquestrador`. Dois quadros sem registro se desempatam pelo nome da spec. A mesma correção pedida de novo mantém o lugar. Quem
está na espera e já tem linha no quadro não conta (a morte entre as duas gravações não trava ninguém, e a entrada que ela deixa sai no `encontro`, no `abandonar` ou no `--soltar`). A spec pousada fica no
registro, sem contar como a atual, até o `retro.md` dela estar na `develop`. O `gravarLinha` preserva o `segurando`. O `linhas.jsonl` só se
grava e se poda sob M.

**O `when`.** O `juntar` dá à primeira própria o `when` da última da `develop` mais 1 ms, e mais 1 ms a cada uma seguinte: nunca no
futuro. O `db:gerar` usa agora, ou o último mais 1 ms, se agora for menor. Saída 0 do `drizzle-kit` sem arquivo novo e sem "No schema
changes" é recusa (é como ele acusa a colisão de `prevId`). Sem spec, `db:gerar` e `juntar` pulam a faixa reservada por outra spec aberta.

**O número que fica.** Própria que já está depois da última da `develop` e fora da faixa das outras specs mantém o número; a linha da
reserva só é regravada quando a `develop` alcançou a faixa.

**O que conta como refazer:** `ADD`, `CREATE` (com ou sem `OR REPLACE`), `DROP` e `RENAME` do mesmo objeto, lidos do texto do `.sql`;
SQL montado em texto com o nome concatenado não se lê, e restrição escrita dentro do `CREATE TABLE` não conta. Em restrição e gatilho, o
`<objeto>` leva a tabela (`auditoria.auditoria_escola_ou_operacao_global`).

**As diferenças aceitas** entre banco e código moram em `packages/core/src/db/esquema-e-banco.diferencas.json`: por objeto, o
texto do banco das migrations, o do esquema e o motivo, com uma linha por objeto. A chave leva a tabela. Coluna se compara por tipo,
nulidade, valor padrão e geração; função, pelo corpo. Nascem da sonda de 01/01/2027, 67 objetos (o gatilho de restrição conta só como gatilho): 23 restrições e 2 índices
diferentes (`ON DELETE SET NULL (coluna)`, `NOT VALID`, `INCLUDE`, `NULLS NOT DISTINCT`, duas listas de tarefa), 1 coluna, 28
gatilhos e 13 funções só nas migrations. A tarefa confere uma a uma que é SQL de propósito; a que não for vira achado, e não linha.

**Banco do ambiente.** O preparo lê `drizzle.__drizzle_migrations` (`hash` e `created_at`) e compara com o diário do checkout, na
ordem. Aplicadas que não são prefixo dele: o projeto do compose inteiro cai com os volumes (o e2e
deixa API, worker e fila presos ao banco antigo) e sobe de novo, e a saída diz por quê. A saída nomeia a primeira aplicada que
sobra pelo número, achado pelo `when` no diário de algum andar; sem andar que a tenha, por `uma migration de <instante>`.
Banco sem a tabela é prefixo. No ambiente 0, do térreo e dos andares de spec, recusa enquanto a vez do Validador for de outra spec. Vale para `tools/testes/integracao.setup.ts` e para
`tools/ci/e2e.ts`, antes de subir a API. Só em banco de teste: o módulo recusa endereço que não é o do compose do ambiente.

Nota de `lista.ts` e de `--pode-gerar-tarefas`: a lista se mede inteira, sem olhar os `[x]`, com a cadeia somada em
tempo; a F7 dá 1,4 linha parada e a `telas-do-professor`, 0,7. No empate do arquivo que enfileira, o código vem antes do
teste e do documento. Também são recusa: lista sem tarefa, tarefa sem `N_task.md`, `develop` que não se lê e pasta do
andar da outra apagada.

## B. Casos por requisito

| RF | Caso | Camada | A mutação que o derruba |
|---|---|---|---|
| RF1.1 | o passo 11 manda propor a seguinte com os três critérios, abrir só com a confirmação, não propor a que depende da atual, e dizer quando não há candidata | unidade (texto) | tirar cada frase |
| RF2.1 | evidência da F7f no `estado.md`: hora da Tech Spec e da revisão aprovada, com a X9 em construção | validação | — |
| RF3.1 | `a` com tarefa pendente, no andar dela: pode, e a saída dá o caminho dos achados e do `estado.md` ("O que falhou") | unidade | ler o `tasks.md` de `a` na branch de `b` |
| RF3.2 | `a` com todas concluídas: recusa, com ou sem `retro.md` no andar dela | unidade | tirar a condição |
| RF3.3 | `a` pousada na `develop`, com o andar apagado e sem a pasta dela na branch de `b`: recusa; com o `retro.md` na branch: pode | unidade | olhar só a branch e os andares; ler a retro do térreo |
| RF3.4 | retro de `a` já na `develop` e fora da branch de `b`, com `a` fora do registro: recusa | unidade | decidir pelo registro |
| RF3.5 | spec antiga na `develop`, toda concluída, sem `estado.md` nem `retro.md` (a F0): não trava, com uma ou duas specs | unidade | tirar a condição do `estado.md` |
| RF3.6 | `a` sem `tasks.md`: não conta, e as duas em escrita não se travam | unidade | contar "sem pendente" como concluída |
| RF4.1 | `criar-tasks` tem a seção da retro que chega depois, com "sem mudar objetivo nem critério de conclusão" | unidade (texto) | tirar a seção |
| RF5.1 | `a` com duas linhas e `b` com uma: a quarta partida é recusada, em `a` e em `b` | unidade | contar só o quadro da própria spec |
| RF5.2 | a avulsa ocupa a linha 3: a partida dela em `a` é recusada, com o slug | unidade | não ler `avulsa.json` |
| RF5.3 | `linhas.json` de `a` copiado para o andar de uma correção, e `avulsa.json` copiado para outro: nenhum ocupa | unidade | não comparar com a branch (uma por arquivo) |
| RF5.4 | o andar de `b` com checkout da linha 2 aberto e parado não ocupa; em abertura, ocupa | unidade | uma por condição |
| RF5.5 | spec com quadro e sem registro: conta nas linhas | unidade | descobrir as specs pelo registro |
| RF5.6 | `segurar` uma tarefa e partir outra: a primeira continua segurada | unidade | `gravarLinha` só com `spec` e `linhas` |
| RF5.7 | máquina reinicia (registro e quadros no disco, nenhum processo): a linha segue ocupada, com dono, lida dos dois andares; `abandonar` a solta | `processo` | soltar linha sem processo vivo |
| RF5.8 | andar listado cuja pasta sumiu: recusa, e a linha dele não fica livre | `processo` | ignorar o andar |
| RF6.1 | `a` sem tarefa pronta: `b` parte | unidade | recusar sempre a seguinte |
| RF6.2 | uma linha livre e uma tarefa pronta em `a`: `b` recusada; duas livres e uma pronta: `b` parte | unidade | trocar a comparação por "há tarefa pronta" |
| RF6.3 | a única pronta de `a` colide com a tarefa em curso de `b`: outra tarefa de `b` parte | unidade | não descontar a que colide |
| RF6.4 | tarefa pronta de `a` em `segurando`: `b` parte; `tudo`: idem | unidade | ignorar `segurando` |
| RF6.5 | tarefa de `a` liberada com as três ocupadas: a próxima linha solta vai para `a`, e nenhuma em curso muda | `processo` | tirar o item 5 |
| RF6.6 | avulsa em espera e uma linha livre: tarefa de `a` e de `b` recusadas; duas livres: uma parte | unidade | tirar o item 2 |
| RF6.7 | duas em espera e uma linha livre: a segunda é recusada, e a **primeira recebe a linha** | unidade | contar a espera inteira; ignorar a espera para quem já está nela |
| RF6.8 | correção de `a` em 1º na espera, linha 3 livre e nunca aberta por `a`: a `partida` manda abrir, o `abrir` passa, e a `partida` também | unidade | contar a espera inteira no `abrir` |
| RF6.9 | avulsa em 1º e correção de `a` em 2º, com uma linha livre: o `abrir` de `a` é recusado | unidade | ignorar a espera para quem está nela |
| RF6.10 | correção de `a` em 1º, sem avulsa, e uma linha livre já aberta por `a`: a tarefa de `a` é recusada, e a correção parte | unidade | aplicar à tarefa a conta da correção |
| RF6.11 | avulsa em 1º, uma linha livre, e chega correção de `a`: entra em 2º, e não é só recusada | unidade | entrar na espera só com nenhuma livre |
| RF6.12 | correção de `a` em 1º, uma linha livre, e chega a avulsa: entra em 2º, e não leva a linha | unidade | a avulsa olhar só se há livre |
| RF6.13 | `abrir` recusado não grava `construcaoDesde` | unidade | gravar antes de conferir |
| RF6.14 | a mesma correção pede duas vezes: uma entrada, no mesmo lugar; quem já tem linha não conta na espera | unidade | uma por condição |
| RF6.15 | avulsa em espera com o andar removido: a tarefa parte | `processo` | contar a espera sem olhar o andar |
| RF6.16 | `a` com tudo concluído e uma correção da validação, sem linha livre: entra em `espera`, e a próxima linha é dela, e não de tarefa de `b` | `processo` | só a avulsa entra em `espera` |
| RF6.17 | correção de `b` com tarefa de `a` pronta e uma linha livre: recusada | unidade | aplicar o item 5 só a tarefa |
| RF6.18 | `a` abriu antes, `b` partiu antes, e `a` ganha tarefa pronta: a linha é de `a`; morte entre o registro e o quadro: idem | unidade | gravar `construcaoDesde` na partida |
| RF6.19 | `a` registrada e `b` com quadro e sem registro: `a` é a atual; spec registrada sem andar nunca é | unidade | tratar o sem registro como o mais antigo; contar spec sem andar |
| RF6.20 | o `abrir` de `b` com a última linha livre e tarefa pronta em `a`, ou correção na espera: recusado | unidade | conferir só o item 1 |
| RF6.21 | o encontro de `b` com tarefa de `a` pronta cita o Orquestrador de `a`; sem ela, não cita | `processo` | citar sempre o próprio |
| RF6.22 | avulsa pedida pelo Orquestrador de `a`, ou correção de `a`, em espera: o encontro de `b` cita o slug e esse Orquestrador | `processo` | não ler a espera |
| RF6.23 | encontro com a trava da máquina presa além do prazo (encurtado): a spec avança, a linha se solta, e a saída avisa do registro perdido | `processo` | tratar como recusa |
| RF6.24 | `b` pousa antes: `a` continua a atual; `a` pousa: `b` passa a atual; `soltar` sem `--pousou`: nada muda | unidade | uma por condição |
| RF6.25 | o plano de `a` é o commitado: `tasks.md` apagado no disco não libera `b` | unidade | ler o disco |
| RF7.1 | mesmo arquivo; pasta que cobre arquivo; dois troncos; `a` sem caminho; `b` sem caminho: cinco recusas, com spec, tarefa e arquivo | unidade | uma por condição |
| RF7.2 | o mesmo no outro sentido: `a` recusada por colidir com tarefa em curso de `b` | unidade | aplicar o item 4 só à seguinte |
| RF7.3 | par que não se toca parte, sem autorização no `tasks.md` | unidade | exigir a autorização entre specs |
| RF7.4 | tarefa de `b` que colide com uma pronta de `a`, ainda sem linha: recusada | unidade | comparar só com as em curso |
| RF8.1 | o quadro lido de `a` e de `b` mostra as mesmas três linhas, com dono; o de `b` marca a tarefa que prevê arquivo mudado por `a` | `processo` | diff contra o HEAD, e não contra a `develop` |
| RF8.2 | "Partem agora" não lista tarefa que a partida recusaria | unidade | usar só o `distribuir` da própria spec |
| RF9.1 | diário com `when` menor no fim; número repetido; entrada sem `.sql`; `prevId` que não é o `id` anterior; snapshot sem a tabela da outra: cinco vermelhos (e o `idx` que não é o número do nome) | unidade | uma por condição |
| RF9.2 | faixa cruzada com a de `b`; faixa abaixo da última da `develop`; sem reserva e com tarefa em `drizzle/`: recusas do `conferir`, que o `criar-tasks` chama; o pouso lê a faixa cruzada pela mesma função (`reserva.ts`) | unidade | uma por condição |
| RF9.3 | `db:gerar`: próximo da reserva; sem spec, o maior mais um; spec sem reserva e reserva esgotada, recusa; `drizzle-kit` que sai 0 sem gerar, recusa | integração | uma por condição |
| RF9.4 | driver do diário: entradas da `develop` antes das próprias, cada uma uma vez; falha do driver: conflito | `processo` | trocar a ordem; sair 0 no erro |
| RF9.5 | banco migrado com a de `b`; **duas** próprias de `a`, de `when` menor: não são aplicadas e a guarda acusa; depois do `juntar`, são aplicadas, e a de `b` não roda de novo | integração (banco) | tirar o ajuste do `when`; refazer só a última |
| RF9.6 | depois do `juntar`, `db:gerar` responde que não há mudança, sem colisão | integração | não refazer o `prevId` |
| RF9.7 | `juntar` recusa: própria já na `develop`; `drizzle/` alterado; a mesma restrição, índice, função e gatilho refeitos pelas duas, sem `-- soma:` | unidade | uma por condição |
| RF9.8 | `-- soma:` que cita a última que refez o objeto: passa; que cita uma anterior, outro objeto, ou o mesmo nome noutra tabela: recusa | unidade | aceitar qualquer declaração; comparar sem a tabela |
| RF9.9 | depois de um `trazer` de verdade, o `juntar` acha as que chegaram e recusa a função que uma delas removeu, e o índice que uma delas renomeou, e a própria refaz | `processo` | calcular pelo merge-base; não contar `DROP`; não contar `RENAME` |
| RF9.10 | `juntar` e `db:gerar` sem spec pulam a faixa reservada pela outra | unidade | usar o maior mais um |
| RF9.11 | FK composta com `escola_id` no código, sem `.sql`: vermelha no banco contra código, **mesmo depois do `juntar`** | integração (banco) | comparar o snapshot no lugar do banco |
| RF9.12 | o mesmo check refeito por duas migrations, a última sem o que a outra pôs; coluna que perdeu o `NOT NULL`; índice único que sumiu: vermelhos | integração (banco) | tirar restrições, colunas ou índices da comparação |
| RF9.13 | função de gatilho refeita sem a linha nas diferenças aceitas: vermelha; diferença aceita que deixou de existir: vermelha | integração (banco) | tirar as funções; tirar os gatilhos; aceitar sobra |
| RF9.14 | banco com migration aplicada fora do diário do checkout: recriado, e a saída diz; prefixo do diário, ou banco vazio: mantido, com os dados; endereço que não é o do ambiente: recusa; ambiente 0 com a vez do Validador de outra: recusa | integração (banco) | uma por condição |
| RF9.15 | o `integracao.setup.ts` e o `tools/ci/e2e.ts` chamam o módulo antes de migrar e de subir a API | unidade | tirar cada chamada |
| RF9.16 | `decisao`: dois títulos dão números seguidos; o mesmo título, o mesmo número; número usado no disco de outro andar, sem commit, é pulado | `processo` | ler só a `develop` |
| RF9.17 | `D92` com títulos diferentes nos dois lados: conflito no merge, e recusa no `conferir` | `processo` | uma por defesa |
| RF10.1 | `conferir`: `develop` andou, na local e só na do GitHub; esteira vermelha; correndo; sem execução; spec sem validação aprovada: seis recusas | unidade | uma por condição |
| RF10.2 | `gh` que não responde: o `trazer` segue e avisa; o `conferir` sem o carimbo do portão completo recusa, e com ele passa | unidade | tratar o erro como esteira sem execução; dispensar o carimbo |
| RF10.3 | `validar` sem a `develop` no HEAD: recusada | unidade | tirar a condição |
| RF10.4 | avulsa com a vez de `b`: recusada; `b` com a vez da avulsa: idem; `conferir` no andar da correção não pede validação | unidade | `pegar` só para spec |
| RF10.5 | `soltar <func> --pousou` no térreo, com o andar já desfeito: solta; com o commit fora da `develop` do GitHub: recusa; `<func>` sem a vez: recusa | `processo` | deduzir a dona da branch; não conferir o commit |
| RF10.6 | vez presa de spec cujo andar sumiu: `dono --tirar` a solta, com a espera; vez de mais de 1 h: o quadro de qualquer andar avisa | unidade | uma por condição |
| RF10.7 | `develop` vermelha, com um commit de documento novo: a avulsa traz, fica verde e pousa; a spec segue recusada | `processo` | a mesma recusa para as duas |
| RF10.8 | `--pousou` apaga só as reservas de D da dona | unidade | apagar todas |
| RF10.9 | `trazer` com o último commit da `develop` só de documento, sobre código verde: traz | unidade | olhar o último commit |
| RF10.10 | `validar`: spec que recebeu código da `develop`, com a esteira correndo: recusada; verde: toma a vez | unidade | exigir só a `develop` no HEAD |
| RF10.11 | `validar`: uma spec só, sem merge de código, com a esteira correndo: parte, como hoje (RF18) | unidade | exigir sempre a esteira |
| RF10.12 | `validar` com a vez da outra: recusada; `--fim` a libera | unidade | ignorar a vez |
| RF10.13 | `develop` trouxe código em arquivo de `b`: manda validar de novo; só documento, ou arquivo alheio: não | unidade | comparar sem separar código; mandar sempre que veio código |
| RF10.14 | `b` pousa primeiro: `a` é recusada no `conferir` até trazer a `develop` | unidade | dispensar a atual |
| RF10.15 | `trazer`: esteira da `develop` vermelha, correndo e sem execução; árvore suja; driver não configurado; conflito (código 4, com os arquivos); base acima do teto na soma: sete recusas, com a árvore e o HEAD como estavam e sem merge aberto | `processo` | uma por condição |
| RF10.16 | o passo 8 chama `trazer` quando a `develop` andou, `validar` antes do Validador, `validar --fim` ao receber o veredito, `conferir` antes de pedir o pouso, `pegar` antes do `land` e `soltar … --pousou` depois do push; o passo 10, `trazer` e os três do pouso | unidade (texto) | tirar cada comando |
| RF11.1 | nos cinco documentos, com trecho real de cada um: duas inserções no mesmo ponto entram, cada uma uma vez | `processo` | ordem trocada; só um lado |
| RF11.2 | a mesma linha alterada pelos dois; alterada num e apagada no outro; **um altera e o outro insere no mesmo trecho**: conflito com marca | `processo` | uma por condição; "um dos dois só inseriu" |
| RF11.3 | o mesmo dado do mapa inserido pelos dois com texto diferente, no mesmo ponto, com uma linha no meio e a 40 linhas: conflito, com as duas marcadas | `processo` | conferir só o trecho em conflito |
| RF11.4 | o mesmo título de seção inserido pelos dois em pontos distantes, com texto diferente: conflito | `processo` | tirar os títulos da conferência |
| RF11.5 | o `trazer` imprime as linhas que entraram no mapa de `docs/lgpd.md`, e nada quando ele não mudou | `processo` | tirar a impressão |
| RF11.6 | o mesmo nome de dado com parêntese, negrito, espaço ou maiúscula diferente: conflito. A mesma primeira célula em tabelas diferentes do `docs/interface.md`: não | `processo` | usar a célula inteira; não normalizar; conferir sem separar tabela |
| RF11.7 | o driver que falha deixa conflito, e não arquivo de um lado só dado por resolvido | `processo` | sair com 0 no erro |
| RF11.8 | o `.gitattributes` do repositório dá o driver aos cinco documentos, e o `prepare` o configura; clone sem ele: a inserção no mesmo ponto é conflito comum, e a distante fica com a recusa do `trazer`; a junção pede o `privacy-guardian` (`guardioesDe`) | unidade e `processo` | trocar por `merge=union`; tirar `git-hooks/` da tabela de guardiões |
| RF11.9 | merge resolvido pelos drivers passa no `ci:conferir-entregas` e no `linhas.ts conferir` | `processo` | — (premissa) |
| RF11.10 | no fim de uma tabela, os dois inserem e o de quem chega leva parágrafo ou seção: juntar tiraria a linha daqui da tabela, e fica conflito, com cada lado inteiro, seja o mesmo dado ou outro. Texto só do lado daqui: entram os dois. Duas seções novas, cada uma com a sua tabela: entram as duas | `processo` | juntar sempre; exigir que nenhum lado tenha texto |
| RF10.17 | merge que trouxe código da `develop`, em `spec/` e em `correcao/`: o `linhas.ts conferir` cobra só o que o merge resolveu; resolução à mão em código, sem marca, segue recusada | `processo` | comparar com o primeiro pai na avulsa; pular todo merge |
| RF12.1 | commit só de documento, sem papel, que passa de 40.000 B: recusado, com os bytes; no limite exato: passa | `processo` | voltar a condição do papel |
| RF12.2 | índice acima e disco abaixo: recusado | `processo` | ler o disco |
| RF12.3 | merge limpo em que cada lado cabe e a soma não: recusado pelo `pre-merge-commit` | `processo` | tirar o hook de merge |
| RF12.4 | commit que só altera `.claude/rules/` e passa do teto: recusado; que não toca os dois caminhos: não chama o node | `processo` | ler só o `CLAUDE.md`; tirar o filtro |
| RF12.5 | folga para quatro linhas de índice: avisa e passa; para cinco: calado | unidade | tirar o aviso |
| RF12.6 | `registrar-decisao` manda a decisão só de processo para a linha que as agrupa, e pede o número ao `maquina.ts decisao` | unidade (texto) | tirar cada frase |
| RF12.7 | folga de cinco linhas de índice no `CLAUDE.md` de hoje | validação | — |
| RF13.1 | 2.660 casos dão 14; 2.661 dão 15; zero reprova; em nenhuma conta uma fatia passa de 197 | unidade | trocar o arredondamento |
| RF13.2 | o `ci.yml` usa a saída do `medir` na matriz e `strategy.job-total` no nome e no `--shard`; nenhum número fixo | unidade | escrever `/14` |
| RF13.3 | o censo lê 15 fatias de uma execução com 15, e acusa a que falta; execução sem job de e2e não é verde | unidade | lista fixa; `every` de lista vazia |
| RF14.1 | caso de unidade alterado com 2,6 s de 5 s, nas duas medidas: vermelho, com nome e tempo; 2,4 s: passa; lento na carga e rápido sozinho: passa; lento e não alterado: passa | unidade | uma por condição |
| RF14.2 | o mesmo na integração, e no caso com prazo próprio já no HEAD, achado pelo arquivo, pelos `describe` e pelo título (o caso movido de arquivo conta como novo) | unidade | usar o prazo padrão |
| RF14.3 | o caso lento que ganha prazo maior na própria tarefa: vermelho | unidade | ler o prazo da árvore |
| RF14.4 | prazo do `verificar`: 2.623 commits dão 16 min, 4.000 dão 17; histórico raso reprova; os commits são os de todas as refs, como o gitleaks varre | unidade | constante; contar só o HEAD |
| RF15.1 | a lista da F7, copiada como fixture, é acusada e cita `Conversa.tsx`; a de `telas-do-professor` passa | unidade | ignorar arquivo em comum |
| RF15.2 | com `**Fim estreito:**` e motivo, passa e mostra o motivo; sem motivo, não | unidade | aceitar o rótulo vazio |
| RF15.3 | ciclo e dependência que não existe: recusas, sem laço infinito | unidade | uma por condição |
| RF15.4 | segunda tabela na seção de dependências não vira dependência | unidade | ler a seção inteira |
| RF16.1 | partidas e encontros com hora dada: minutos de tarefa, correção, outra spec e sem trabalho somam o intervalo | unidade | não fechar o intervalo aberto |
| RF16.2 | intervalo parado que começa por dependência e passa a arquivo em comum: dois motivos, com os minutos de cada um; `segurando` é um terceiro | unidade | um motivo por intervalo |
| RF16.3 | `--descontar` tira o intervalo de todas as linhas | unidade | ignorar a opção |
| RF16.4 | a `retro` cita o comando; registro de mais de 90 dias sai | unidade | uma por condição |
| RF17.1 | limpeza pedida por um não é dada por feita pelo início de sessão do outro; o primeiro usa o arquivo de hoje | `processo` | um arquivo só |
| RF17.2 | o comando de limpeza de cada dono dispara a rotina dele: o passo 6 e o passo 9, afirmados em separado, dão a do `Orquestrador 2`, e o início de sessão repete qual é | unidade (texto) e `processo` | a rotina do primeiro para os dois |
| RF17.3 | `a` pousou e só `b` está aberta: o terminal de `a` recebe "a retro de `a`", e não `b`; com a retro na `develop`, "nenhuma é sua". O inverso, com `b` pousada. Andar sem dono: como hoje | `processo` | decidir pela contagem de andares |
| RF17.4 | vigia de `b`, com `a` registrada: só o par de `a` trabalhando, acorda; o par, o Arquiteto de `b` ou o Validador na vez de `b` trabalhando, não | unidade | olhar todos os pares; olhar só os pares |
| RF17.5 | vigia de `b` com o Validador na vez de `a`: acorda | unidade | contar o Validador sempre |
| RF17.6 | o `vigia-pre-run` acha o terminal e o andar de cada rotina; nenhum caminho de usuário no arquivo | `processo` | pegar o primeiro andar |
| RF17.7 | início de sessão limpa: diz a spec e o andar do terminal; terminal sem registro: mostra os donos e o comando `dono`; depois do `dono`, diz | `processo` | dizer o primeiro andar |
| RF17.8 | a `partida` de `b` imprime o Orquestrador de `b`; Implementador, Mesa, Arquiteto e Validador respondem ao nome do `PEDIDO` | unidade (texto nos papéis) | nome fixo |
| RF17.9 | duas paradas: o status do térreo traz as duas; limpar uma deixa a outra; terminal recriado com o mesmo nome limpa a dele | `processo` | publicar só a própria; chave pelo id |
| RF17.10 | `maestri` falso que não responde: a `parada` termina no prazo, a pergunta fica no arquivo, e o comando seguinte obtém a trava | `processo` | tirar o prazo |
| RF17.11 | spec pousada, com o andar desfeito: `dono` regrava o terminal dela | unidade | exigir andar sempre |
| RF18.1 | os casos de hoje de `linhas.test.ts`, `linhas-sinal.test.ts`, `estado.test.ts` e `vigia.test.ts` passam, sem mudar o que afirmam, com e sem `MAESTRI_TERMINAL_ID` no ambiente. A RF10.17 inverte uma asserção de `linhas.test.ts`: o merge limpo, na correção avulsa, deixa de ser cobrado | unidade | — |
| RF18.2 | uma spec, três linhas: as mesmas partidas de antes da X9, com a lista da F7 | unidade | aplicar o item 5 a uma spec só |
| RF18.3 | vigia com uma spec em validação: só o Validador trabalhando, não acorda | unidade | olhar só os pares |
| RF19.1 | o ensaio (abaixo) | `processo` | uma por etapa, abaixo |
| todos | cada recusa e cada efeito da parte A que não está acima tem caso e mutação próprios no documento da tarefa, com o parecido que passa; `maquina.json` ilegível é recusa em todos, e o arquivo fica como estava | unidade | recriar vazio |

No RF17.4 e no RF17.6, a spec sem dono é do `Orquestrador` e conta como de outro só para quem registrou a sua com outro nome; o par da correção
avulsa não é olhado quando há outro dono, e a vigia acorda.

**O ensaio do RF19** é um arquivo com um caso por etapa, em sequência, sobre o mesmo repositório. Cada etapa fica abaixo de metade do
prazo do projeto `processo`. O banco não entra: a migration de ensaio é um diário com `.sql` e snapshot mínimos, e o banco se prova no RF9.

| Etapa | O que acontece | Mutação que só ela pega |
|---|---|---|
| 1 | `a` abre e ocupa duas linhas; `b` leva a terceira; os dois quadros dizem o mesmo | `abrir` de `a` sem gravar `construcaoDesde` (a etapa 3 cai) |
| 2 | a partida de `b` que colide é recusada; a de `a` que colide com `b` também | — |
| 3 | uma tarefa de `a` se libera; a linha que `b` solta vai para `a`; avulsa entra em espera e passa na frente | a avulsa que recebe a linha não sai da `espera`: a etapa afirma a `espera` gravada vazia |
| 4 | as duas criam migration, pedem D antes de qualquer uma escrever o seu (números diferentes) e escrevem no mesmo ponto de `docs/lgpd.md` | `decisao` sem gravar a reserva |
| 5 | `a` valida, pega a vez e pousa; `b` tenta `pegar` com a vez de `a`: recusada, e o motivo é a vez; o andar de `a` é desfeito, e o `soltar a --pousou` roda no térreo | `a` sem soltar a vez |
| 6 | `b` tenta conferir: recusada; traz a `develop`, os documentos se juntam, o mapa tem as duas linhas, a guarda acusa a migration, `juntar` conserta | `juntar` sem acertar o `when` |
| 7 | a avulsa da etapa 3 pega a vez e pousa, com uma linha de `docs/interface.md` que `b` também alterou: o `trazer` de `b` aborta com código 4; consertada, traz | driver que resolve alteração |
| 8 | `b` é a atual; com a esteira falsa verde, valida, confere, pega e pousa. A `develop` tem o trabalho das duas; nenhuma linha, vez ou espera, e as duas como pousadas | `--pousou` sem marcar a spec |

## C. Corridas

Cada uma em dois processos. **Como se força a ordem, com a trava da máquina:** o teste segura a trava com um `flock` dele, lança o
primeiro comando, espera vê-lo na fila (`/proc/locks`) **ou terminado**, lança o segundo, espera o mesmo, e solta. Para a outra ordem, troca os dois. A
mutação é sempre **"ler o estado antes de pegar a trava"**: os dois leem a linha livre, e o resultado, e não o prazo, derruba o caso.

| Corrida | Como | Resultado | Mutação |
|---|---|---|---|
| C1. correção de `a`, sem tarefa pronta em `a`, e tarefa de `b` partem pela última linha | trava da máquina, nas duas ordens | uma recebe; a outra, se é a tarefa, é recusada com o motivo, e, se é a correção de `a`, entra em espera; cada quadro bate | ler antes da trava |
| C2. avulsa e partida pela última linha | idem | uma recebe; se a avulsa perde, entra em espera | idem |
| C3. `abrir` de `b` e partida de `a` na mesma linha, com duas livres; dois `abrir` | idem | uma recebe; a outra é recusada | conferir antes da trava e gravar depois |
| C4. `--desistir` de uma avulsa e partida de uma correção que sai da `espera`, com duas linhas livres | idem | as duas saem, e nenhuma volta | ler antes da trava |
| C5. avulsa e spec pedem a vez do pouso | idem | uma recebe; a outra é recusada | ler antes da trava |
| C6. `pegar` duas vezes; `validar` duas vezes | idem | uma tem a vez | ler antes da trava |
| C7. `decisao` duas vezes, com títulos diferentes | idem | dois números | idem |
| C8. pouso de `a` entre o `conferir` e o `pegar` de `b` | o `gh` falso de `b` para num arquivo-sinal depois de o primeiro `conferir` já ter lido a `develop`; `a` pousa e solta; o sinal se solta | `b` não fica com a vez | não conferir de novo com a vez na mão |
| C9. liberação de tarefa em `a` e partida de `b` | sem trava comum: o encontro de `a` termina antes, ou é preso por arquivo-sinal na verificação | antes: `b` recusada. Preso: `b` parte, e `a` leva a próxima linha | ler o `tasks.md` de `a` na branch de `b` |
| C10. encontro de `a` e partida de `b` na mesma linha | o encontro preso por `EDUCA_ENCONTRO_SOB_A_TRAVA` | `b` recusada até ele terminar; depois parte | soltar a linha antes de a spec avançar |
| C11. encontro de `a` com a verificação correndo, e partida de `b` noutra linha | idem | `b` parte sem esperar | encontro segurando a trava da máquina |
| C12. `trazer` e encontro na mesma spec | o encontro preso por arquivo-sinal; solta quando o `trazer` entra na fila do quadro ou termina | o HEAD final tem os dois trabalhos | `trazer` sem a trava do quadro |
| C13. processo morto com a trava | `SIGKILL` numa `partida` presa com a trava na mão por um `git` falso no `PATH`, que espera um arquivo-sinal | o comando seguinte a obtém | trava por arquivo, sem `flock` |

## D. Textos

Os textos saem em português, com a spec, a tarefa e o comando seguinte. Os que o teste lê por inteiro:

- `RECUSADO: a linha 2 está com a tarefa 5.0 de <spec>. Livre: nenhuma.`
- `RECUSADO: a 4.0 não corre ao lado da 7.0 de <spec>: as duas preveem <arquivo>.`
- `RECUSADO: <spec> é a atual e tem a 6.0 pronta para esta linha.`
- `RECUSADO: a 4.0 não corre ao lado da 7.0 de <spec>, que é a atual e a tem pronta: as duas preveem <arquivo>.`
- `RECUSADO: a 4.0 não corre ao lado da 7.0 de <spec>: as duas mexem em migration, schema ou contrato compartilhado (<arquivo> e <arquivo>).`
- `RECUSADO: a 4.0 não corre ao lado da 7.0 de <spec>: a 7.0 de <spec> não declara caminho em "Arquivos previstos" (tasks/prd-<spec>/7_task.md).`
- `Avise o <Orquestrador>: <spec> tem tarefa pronta para partir (2.0, 3.0).`
- `RECUSADO: a correção <slug> espera linha desde <hora>, e vem antes.`
- `Sem linha livre: a correção <slug> está na espera, em 1º lugar. Ela recebe a primeira que terminar.`
- `Avise o <Orquestrador>: a correção <slug> espera linha, e a que se soltou é dela.`
- `RECUSADO: a linha 1 está com a correção <slug>; o encontro dela vem antes. A linha 3 está livre: abra-a (…) e rode a partida nela.`
- `RECUSADO: a correção avulsa <slug> já está na linha 2. Solte com …`, `RECUSADO: a correção <slug> não tem linha` e `RECUSADO: a correção <slug> não está na espera`
- `A correção <slug> saiu da espera (avulsa, <spec>).`
- `RECUSADO: o `--descontar` só vale uma vez: use …` e `<caminho do linhas.jsonl> não se lê. Conserte a linha que não é JSON, ou apague o arquivo para recomeçar a conta`
- `<spec> mexe em arquivo que <atual> já mudou: 2.0 (<arquivo>).`
- `A vez do pouso está com <dona> há mais de 1 h, desde <hora>. Se o andar dela sumiu, …` (e a do Validador)
- `Base fixa em 40.120 B, 120 acima do teto de 40.000 B. Encurte o CLAUDE.md ou uma regra; o teto não sobe.`
- `Banco do ambiente 2 recriado: ele tinha a 0084, que não está no diário deste checkout.`
- `Banco do ambiente 2 recriado: ele tinha uma migration de 2027-01-02T10:00:00.000Z, que não está no diário deste checkout.`

## E. O que muda em skills, papéis e documentos

O teste de cada linha lê o termo no arquivo (`tools/processo/harness/seguir.test.ts`, ou o irmão do papel), e falha se o comando citado não
existe no `tools/processo/`. O que só vale com duas specs mora no `passos/11-duas-specs.md`; o resto muda no lugar.

| Arquivo | O que muda | Termo |
|---|---|---|
| `seguir/SKILL.md`, passo 2 | a funcionalidade é a do seu registro, e andar com outro dono não é seu, mesmo que só ele esteja aberto; sem dono, como hoje. Spec sua que pousou: a retro, a esteira da `develop` e propor a próxima. A correção avulsa não para a spec | `maquina.ts dono` |
| `seguir/SKILL.md`, tabela dos passos | a linha do passo 11. Para caber nos 24.000 B a primeira abertura das linhas 2 e 3 passa a entrar pelo passo 3, e saem daqui o último parágrafo da seção 5 ("Enquanto o `Arquiteto` conversa…"), para o `7-paradas.md`, e, do `6-tarefa.md`, as três linhas de `recruit` e `connect` da abertura, que já estão no `3-time-e-andar.md`. A tarefa mede; se faltar, corta explicação repetida, e o teto não sobe | `11-duas-specs.md` |
| `seguir/passos/3-time-e-andar.md` | sai "Uma spec ou uma correção avulsa por vez"; abrir andar registra o dono; quem liga os pares, o Validador e o Arquiteto ao `Orquestrador 2` (`maestri connect`) | `maquina.ts dono`, `connect` |
| `seguir/passos/6-tarefa.md` | o bloco da limpeza fica como está (RF18), e uma linha logo abaixo dele dá ao `Orquestrador 2` o arquivo e a rotina dele | `limpeza-2.json`, `Limpa o Orquestrador 2` |
| `seguir/passos/7-paradas.md` | parada do Joaquim segura só a spec dela (`segurar`); `maquina.ts parada`; desligar só a própria vigia | `segurar`, `maquina.ts parada` |
| `seguir/passos/8-validacao-e-pouso.md` | `validar`, `validar --fim`, `conferir`, `trazer`, `pegar`, `soltar --pousou`; o merge à mão da `develop` sai; "A retro" aponta o passo 11 quando a outra constrói | os seis comandos |
| `seguir/passos/9-vigia-e-contexto.md` | o pre-run aponta `tools/processo/vigia-pre-run.sh`, com o nome da rotina; abaixo do bloco da limpeza, a mesma linha do passo 6 | `vigia-pre-run.sh`, `Limpa o Orquestrador 2` |
| `seguir/passos/10-avulsos.md` | a avulsa pede linha (`avulsa`) e usa o par dela; pousa com `trazer`, `conferir`, `pegar` e `soltar … --pousou`, e solta a linha. `develop` vermelha por dois defeitos: os dois consertos vão na mesma avulsa | `linhas.ts avulsa` e os quatro |
| `seguir/passos/11-duas-specs.md` (novo) | escolher e propor a seguinte; quem é a atual; a retro e as tarefas pendentes; criar as rotinas do `Orquestrador 2`; commit de retro e de decisão na `develop` espera a vez do pouso se soltar; `PEDIDO de comando`, se a premissa da §12 falhar | os de cada RF |
| `seguir/protocolo.md`, itens 3 e 4; `time.md` | dois Orquestradores e dois Arquitetos; quem avisa o Joaquim usa `maquina.ts parada`; o `PEDIDO de comando` | `maquina.ts parada` |
| `vigia/SKILL.md` | "andar ativo" vira o andar da sua spec | `maquina.ts dono` |
| `criar-tasks/SKILL.md` | `--pode-gerar-tarefas` no lugar do laço de hoje; `lista.ts` antes de mostrar; a reserva e o `migrations.ts conferir`; a retro que chega depois | os três comandos |
| `retro/SKILL.md` | `linhas.ts tempo` no lugar da conta à mão; `maquina.ts parada` no lugar do `floor status`; a retro é do Arquiteto que ficou livre, e não só do `Arquiteto 2` | os dois comandos |
| `registrar-decisao/SKILL.md` | RF12 e `maquina.ts decisao` | `maquina.ts decisao` |
| `validar/SKILL.md` | a vez do Validador; o merge que trouxe código em arquivo da spec pede validação nova | `pouso.ts validar` |
| `.claude/agents/arquiteto.md` | a espera da retro pelo `--pode-gerar-tarefas`; o `Arquiteto 2` pode ser o de uma spec; `maquina.ts parada` no lugar do `floor status` | os dois comandos |
| `.claude/agents/arquiteto.md`, `implementador.md`, `mesa-de-revisao.md`, `validador.md`, `corrigir/SKILL.md`, `executar-task/SKILL.md` | "ao Orquestrador" vira "ao Orquestrador que veio no `PEDIDO`" | "que veio no `PEDIDO`" |
| `docs/processo-sem-maestri.md` | registrar o dono pelo nome, sem `MAESTRI_TERMINAL_ID` | `maquina.ts dono` |
| `docs/runbook.md`, "Esteira vermelha no e2e" | a fatia é calculada: sai a lista de onde mudar à mão, fica o histórico em uma linha | `medir.ts` |
| `docs/runbook.md`, "Esteira vermelha no `verificar` ou na unidade", e `README.md`, a linha dos `ci:*` | o prazo do `verificar` e o número de fatias do e2e são calculados; com o `medir` vermelho, o `verificar` e o e2e aparecem pulados | `ci:medir` e `medir.ts` |
| `docs/guia-do-desenvolvedor.md`, `README.md` | `db:gerar` com a reserva; as diferenças aceitas; o `juntar`. No `README.md`, "Como o fluxo funciona" passa a dizer as três linhas e as duas specs | `migrations.ts juntar` |
| `tools/processo/harness/instalacao.test.ts` | o texto do `prepare`, com os drivers | — |

A retro que roda com a outra spec construindo está no `passos/11-duas-specs.md`; o passo 8 o aponta no item 1 (correção `2027-01-02-passo-8-aponta-o-11`).
