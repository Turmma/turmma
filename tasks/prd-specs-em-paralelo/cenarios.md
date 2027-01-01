# Cenários — Specs em paralelo

Acompanha a `techspec.md`. A parte A diz cada comando e cada recusa; a B, os casos por RF com a mutação que derruba cada um; a C,
as corridas, com a ordem forçada; a D, os textos.

"Atual" é a spec `a`, e "seguinte", a `b`, nas specs de ensaio. Todo caso de processo roda em repositório temporário, com
`git worktree` de verdade, sem Maestri e sem rede. Onde o comando chama `maestri` ou `gh`, um programa falso no `PATH` grava o que
recebeu, com a saída real guardada em fixture.

## A. Comandos e recusas

| Comando | Faz | Recusa (código 1) quando |
|---|---|---|
| `linhas.ts partida <n> <N>` | como hoje, e imprime `orquestrador: <nome>` | §5.1, itens 1 a 5, e as de hoje |
| `linhas.ts avulsa <n> <checkout>` | dá a linha `n` à correção avulsa do andar, com o ambiente `n` | o checkout não está em `correcao/<slug>`; a linha está em uso e há outra livre (diz qual). Sem nenhuma livre, entra em `espera`, diz a posição e sai com 1 |
| `linhas.ts avulsa --soltar <slug>` | solta a linha ou tira da espera | o slug não tem linha nem espera |
| `linhas.ts segurar <N\|tudo> "<motivo>"` | a tarefa não conta como pronta nem parte | motivo vazio; tarefa fora do `tasks.md`, concluída ou em curso |
| `linhas.ts soltar <N\|tudo>` | desfaz o `segurar` | não estava segurada |
| `linhas.ts tempo <func> [--descontar <de>..<ate>]` | minutos por linha e por motivo | nenhum registro da spec; intervalo que não se lê |
| `lista.ts <func>` | cadeia, arquivo que enfileira, linhas paradas no último terço | acima de uma linha parada, sem `**Fim estreito:** <motivo>` no `tasks.md`; tarefa que nunca parte (ciclo ou dependência que não existe) |
| `estado.ts --pode-gerar-tarefas <func>` | diz se o `criar-tasks` parte e o que ler | há spec com `estado.md`, sem `retro.md` e sem tarefa pendente (diz qual) |
| `migrations.ts conferir` | as quatro condições da §5.2 e as reservas | qualquer uma falha; faixa cruzada com a de outra spec aberta (diz qual) |
| `migrations.ts juntar` | renumera, acerta `when`, refaz o último snapshot | há migration própria já na `develop`; árvore com alteração em `drizzle/` |
| `pouso.ts trazer` | merge da `develop` | árvore suja; esteira da `develop` vermelha ou correndo; conflito (aborta, código 4, com os arquivos) |
| `pouso.ts conferir` | diz se valida e se pousa | `develop` local ou do GitHub fora do HEAD; esteira vermelha, correndo ou ausente |
| `pouso.ts pegar` / `soltar` | a vez do pouso | o `conferir` recusa; a vez é de outra branch (diz qual e desde quando). `soltar` sem a vez |
| `maquina.ts parada "<pergunta>"` / `--limpa` | publica no térreo as paradas de todos, uma por terminal | nunca |

Em todos: `maquina.json` que não se lê é recusa com o caminho, e a trava não obtida em 30 s é recusa com "outro comando está com a
máquina".

## B. Casos por requisito

| RF | Caso | Camada | A mutação que o derruba |
|---|---|---|---|
| RF1 | o passo 11 manda propor a seguinte com os três critérios e só abrir o andar com a confirmação | unidade (texto) | tirar a frase da confirmação |
| RF2 | evidência da F7f no `estado.md`: hora da Tech Spec e da revisão aprovada, com a X9 em construção | validação | — |
| RF3 | `a` com tarefa pendente: pode, e a saída manda ler os achados e "O que falhou" dela | unidade | tirar a condição da tarefa pendente |
| RF3 | `a` com todas concluídas, sem `retro.md`: recusa | unidade | tirar a condição da retro |
| RF3 | `a` pousada, sem `retro.md`: recusa; com `retro.md` na branch: pode | unidade | ler a retro do outro andar, e não da branch |
| RF4 | `criar-tasks` tem a seção da retro que chega depois, com "sem mudar objetivo nem critério de conclusão" | unidade (texto) | tirar a seção |
| RF5 | `a` com duas linhas e `b` com uma: a quarta partida é recusada, em `a` e em `b` | unidade | contar só o quadro da própria spec |
| RF5 | a avulsa ocupa a linha 3: a partida dela em `a` é recusada, com o slug | unidade | não ler `avulsa.json` |
| RF5 | `avulsa.json` copiado para andar de outro slug não ocupa | unidade | não comparar o slug com a branch |
| RF5 | o andar de `b` com checkout da linha 2 aberto e parado não ocupa | unidade | contar linha sem tarefa |
| RF5 | spec sem registro em `specs`, com quadro: conta | unidade | descobrir as specs pelo registro |
| RF6 | `a` sem tarefa pronta: `b` parte | unidade | recusar sempre a seguinte |
| RF6 | uma linha livre e uma tarefa pronta em `a`: `b` recusada; duas livres e uma pronta: `b` parte | unidade | trocar a comparação por "há tarefa pronta" |
| RF6 | tarefa pronta de `a` em `segurando`: `b` parte; `tudo`: idem | unidade | ignorar `segurando` |
| RF6 | tarefa de `a` liberada com as três ocupadas: a próxima linha solta vai para `a`, e nenhuma em curso muda | `processo` | tirar o item 5 |
| RF6 | avulsa em espera e uma linha livre: `a` e `b` recusadas; duas livres: uma parte | unidade | tirar o item 2 |
| RF6 | `b` pousa antes: `a` continua a atual; `a` pousa: `b` passa a atual | unidade | ordenar pelo nome |
| RF6 | `a` com todas as tarefas concluídas e uma correção da validação: a correção parte antes de tarefa de `b` | unidade | apagar `construcaoDesde` no `fechar` |
| RF7 | mesmo arquivo; pasta que cobre arquivo; dois troncos; `a` sem caminho; `b` sem caminho: cinco recusas, com spec, tarefa e arquivo | unidade | uma por condição |
| RF7 | par que não se toca parte, sem autorização no `tasks.md` | unidade | exigir a autorização entre specs |
| RF7 | tarefa de `b` que colide com uma pronta de `a`, ainda sem linha: recusada | unidade | comparar só com as em curso |
| RF8 | o quadro lido de `a` e de `b` mostra as mesmas três linhas, com dono; a de `b` marca a tarefa que prevê arquivo mudado por `a` | `processo` | usar o diff contra o HEAD, e não contra a `develop` |
| RF9 | diário com `when` menor no fim; número repetido; entrada sem `.sql`; snapshot sem a tabela da outra: quatro vermelhos | unidade | uma por condição |
| RF9 | faixa cruzada com a de `b`; faixa abaixo da última da `develop`; sem reserva e com tarefa em `drizzle/`: recusas | unidade | uma por condição |
| RF9 | banco migrado com a de `b`; a de `a`, de `when` menor, não é aplicada e a guarda acusa; depois do `juntar`, é aplicada, e `b` não roda de novo | integração (banco) | tirar o ajuste do `when` |
| RF9 | depois do `juntar`, `db:gerar` responde que não há mudança | integração | não refazer o snapshot |
| RF9 | `D92` nova com título que outro andar já usou, sem commit lá: recusada, com a próxima livre; a mesma `D92` trazida por merge: passa | `processo` | ler só a `develop` |
| RF10 | `develop` andou; esteira vermelha; correndo; ausente: quatro recusas no `conferir` | unidade | uma por condição |
| RF10 | `develop` trouxe código em arquivo de `b`: manda validar de novo; só documento, ou arquivo alheio: não | unidade | comparar sem separar código |
| RF10 | `trazer` com a esteira da `develop` vermelha: nada muda | `processo` | tirar a leitura da esteira |
| RF11 | nos cinco documentos, com trecho real de cada um: duas inserções no mesmo ponto entram, cada uma uma vez | `processo` | ordem trocada; só um lado |
| RF11 | a mesma linha alterada pelos dois; alterada num e apagada no outro; linha nova com a mesma primeira célula e texto diferente: conflito com marca | `processo` | uma por condição |
| RF11 | o driver que falha deixa conflito, e não arquivo de um lado só dado por resolvido | `processo` | sair com 0 no erro |
| RF11 | clone sem o driver configurado: conflito comum | `processo` | — (premissa) |
| RF12 | commit só de documento, sem papel, que passa de 40.000 B: recusado, com os bytes; no limite exato: passa | `processo` | voltar a condição do papel |
| RF12 | índice acima e disco abaixo: recusado | `processo` | ler o disco |
| RF12 | commit que não toca os três caminhos não chama o node | `processo` | tirar o filtro |
| RF12 | o `CLAUDE.md` do repositório tem folga para cinco linhas de índice | unidade | — |
| RF13 | 2.660 casos dão 14; 2.661 dão 15; zero reprova; em nenhuma conta uma fatia passa de 197 | unidade | trocar o arredondamento |
| RF13 | o `ci.yml` usa a saída do `medir` na matriz e `strategy.job-total` no nome e no `--shard`; nenhum número fixo | unidade | escrever `/14` |
| RF13 | o censo lê 15 fatias de uma execução com 15, e acusa a que falta | unidade | lista fixa |
| RF14 | caso de unidade alterado com 2,6 s de 5 s: vermelho, com nome e tempo; 2,4 s: passa; lento e não alterado: passa | unidade | uma por condição |
| RF14 | o mesmo na integração, e no caso com prazo próprio | unidade | usar o prazo padrão |
| RF14 | prazo do `verificar`: mais commits, mais minutos; histórico raso: reprova | unidade | constante |
| RF15 | a lista da F7, copiada como fixture, é acusada e cita `Conversa.tsx`; a de `telas-do-professor` passa | unidade | ignorar arquivo em comum |
| RF15 | com `**Fim estreito:**` e motivo, passa e mostra o motivo; sem motivo, não | unidade | aceitar o rótulo vazio |
| RF15 | segunda tabela na seção de dependências não vira dependência | unidade | ler a seção inteira |
| RF16 | partidas e encontros com hora dada: minutos de tarefa, correção, outra spec e sem trabalho somam o intervalo | unidade | não fechar o intervalo aberto |
| RF16 | `--descontar` tira o intervalo de todas as linhas; a `retro` cita o comando | unidade | — |
| RF17 | limpeza pedida por um terminal não é dada por feita pelo início de sessão do outro | `processo` | um arquivo só |
| RF17 | a vigia de `b`, com só o par de `a` trabalhando, acorda o de `b` | unidade | olhar todos os pares |
| RF17 | a `partida` de `b` imprime o Orquestrador de `b` | unidade | nome fixo |
| RF17 | duas paradas: o status do térreo traz as duas; limpar uma deixa a outra | `processo` | publicar só a própria |
| RF18 | os casos de hoje de `linhas.test.ts` e `vigia.test.ts` passam, sem mudar o que afirmam | unidade | — |
| RF18 | uma spec, três linhas: as mesmas partidas de antes da X9, com a lista da F7 | unidade | aplicar o item 5 a uma spec só |
| RF19 | o ensaio (abaixo) | `processo` | qualquer uma das anteriores |

**O ensaio do RF19**, um caso só, na ordem: `a` abre e ocupa duas linhas; `b` leva a terceira; a partida de `b` que colide é recusada; uma tarefa
de `a` se libera, e a linha que `b` solta vai para `a`; avulsa entra em espera e passa na frente; as duas criam migration, `D` e linha no
mesmo ponto de `docs/lgpd.md`; `a` pousa; `b` tenta conferir e é recusada; traz a `develop`, os documentos se juntam, a guarda acusa a
migration, `juntar` conserta; com a esteira falsa verde, confere, pega a vez e pousa. No fim, a `develop` tem o trabalho das duas, e nenhuma linha
em uso.

## C. Corridas

Cada uma em dois processos. A ordem é forçada segurando a trava da máquina com um `flock` do teste: os dois comandos já estão à espera
quando ele a solta (`/proc/locks` mostra as duas esperas, sem `sleep`).

| Corrida | Resultado | Nas duas ordens? | Mutação |
|---|---|---|---|
| `a` e `b` partem pela última linha | uma recebe, a outra é recusada com o motivo; o quadro de cada uma bate | sim | partida sem a trava da máquina |
| partida de `b` e liberação de tarefa em `a` | `a` antes: `b` recusada. `b` antes: `b` fica, e `a` leva a próxima | cada ordem tem o seu resultado | reler o plano de `a` fora da trava |
| avulsa e partida pela última linha | uma recebe; se a avulsa perde, entra em espera | sim | `avulsa` sem a trava |
| `pegar` duas vezes | uma tem a vez | sim | ler e gravar sem a trava |
| encontro de `a` e partida de `b` na mesma linha | `b` é recusada até o quadro de `a` ser gravado; nunca as duas | sim | gravar o quadro sem renomear |
| processo morto (`SIGKILL`) com a trava | o comando seguinte a obtém | — | trava por arquivo, sem `flock` |
| encontro de `a` com a verificação correndo (minutos) | a partida de `b` noutra linha não espera | — | encontro segurando a trava da máquina |

## D. Textos

Os textos saem em português, com a spec, a tarefa e o comando seguinte. Os que o teste lê por inteiro:

- `RECUSADO: a linha 2 está com a tarefa 5.0 de <spec>. Livre: nenhuma.`
- `RECUSADO: a 4.0 não corre ao lado da 7.0 de <spec>: as duas preveem <arquivo>.`
- `RECUSADO: <spec> é a atual e tem a 6.0 pronta para esta linha.`
- `RECUSADO: a correção <slug> espera linha desde <hora>, e vem antes.`
- `Base fixa em 40.120 B, 120 acima do teto de 40.000 B. Encurte o CLAUDE.md ou uma regra; o teto não sobe.`
- `D92 já é "<título>" em <branch>. A próxima livre é a D93.`
