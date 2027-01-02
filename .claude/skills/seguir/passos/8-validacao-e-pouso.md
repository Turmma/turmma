## 8. Validação, fechamento e pouso

Não há portão completo no fim: a esteira rodou as suítes inteiras a cada push da spec (D79), e a do
último commit de tarefa corre enquanto o Validador trabalha.

**Validar** (`sem-validacao`). Antes, leia no `TODO.md` os itens que a spec abriu com dono Implementador: o que diz a
um aluno, ou a uma família, o contrário do que aconteceu vira correção agora, e não espera a validação (a C2 da F6c
estava no `TODO.md` havia seis dias). Com o quadro dizendo "Todas as tarefas concluídas", faça o commit de
documento "antes da validação" (passo 4). Com `git -C <andar> status --short` vazio, e se a `develop` andou, traga-a (quando trouxer
código, faça o push e espere a esteira); depois tome a vez do Validador, que é um só para a máquina:

```bash
(cd <andar> && node tools/processo/pouso.ts trazer)
git -C <andar> push
(cd <andar> && node tools/processo/pouso.ts validar)
```

Recusado, a resposta diz o que falta, e o `Validador` não parte. Com a vez, reinicie o `Validador` apontado para o andar e envie o prompt
do passo 2 de `.claude/skills/validar/SKILL.md`. Enquanto ele roda, ninguém usa o ambiente de teste
0, o do andar da spec e do térreo. Ao receber o `RELATÓRIO`, devolva a vez
(`node tools/processo/pouso.ts validar --fim <funcionalidade>`, de qualquer checkout) e confira que o `validacao.md` existe e que `git status` do andar
mostra só ele. Reprovada ou com ressalvas: o commit do passo 4 leva os dois, `git -C <andar> add
tasks/prd-<func>/validacao.md tasks/prd-<func>/estado.md`, e `git -C <andar> status --short` vazio antes do `PEDIDO` da
correção. Na F6b, a rodada 1 ficou 11 h fora do git (`f808e32c` levou só o `estado.md`).

**Fechar** (`validada`). Siga o passo 3 de `validar/SKILL.md`. O fechamento exige as duas coisas no
mesmo ponto: a validação aprovada sobre o último commit que alterou código, e a esteira verde nele.

```bash
(cd <andar> && node tools/processo/esteira.ts --fechamento)
```

Ainda rodando: espere com o `gh run watch` que a resposta traz, em segundo plano. Vermelha: correção
(`corrigir`) na branch, e o documento dela diz de qual tarefa foi. **Correção depois da validação muda
código que o Validador não viu: valide de novo** (o `Validador` reiniciado, rodada nova no topo do
`validacao.md`), em paralelo com a esteira do commit da correção. A exceção é a correção que só muda `e2e/`, `tasks/` e
o `TODO.md`, sem tirar nem mudar asserção: ela passa pela Mesa e pela esteira, e a próxima rodada do Validador, se houver,
a lê (na X4, as rodadas 5 e 6 validaram de novo um código de produção que não tinha mudado). Sem GitHub (a resposta diz que não
conseguiu ler), o portão completo local vale no lugar: peça ao `Implementador`, reiniciado no andar
da spec, `node tools/processo/portao-local.ts --e2e --infra`, em segundo plano e sem alterar arquivo,
e siga com `node tools/processo/portao-local.ts conferir --completo` respondendo que vale. O merge
da `develop` (abaixo) pede a esteira, e validação nova só quando trouxe código em arquivo da spec: o `pouso.ts conferir` diz.

**O censo do e2e** (RF9). Com a esteira verde no último commit que alterou código, e antes de fechar,
pergunte quantos casos de e2e estão perto do prazo: o runner leva perto do dobro do tempo do portão, e
o caso a mais de dois terços do prazo (20 s de 30 s) é a esteira vermelha de uma spec futura.

```bash
(cd <andar> && node tools/processo/esteira.ts --censo)
```

Sai **0**: nenhum caso passa de dois terços do prazo; siga. Sai **1**: a lista (arquivo, linha, projeto,
segundos e prazo). Separe os casos dos arquivos que a spec alterou (`git -C <andar> diff --name-only develop... -- e2e/`):
para esses, abra uma correção (`corrigir`, passo 10) que encurte ou divida cada caso, com a lista no `PEDIDO`, e valide de
novo como acima. Os outros são dívida da `develop`: uma linha no grupo dela no `TODO.md`, com o número da execução, sem
parada; o que passa de 90% do prazo vai ao topo do grupo (na X4, o Joaquim respondeu isso duas vezes). O censo lê a execução terminada mais nova com **todas as fatias de e2e verdes**, mesmo com outro job vermelho (o `verificar`): a primeira linha da saída diz qual
execução leu e o que estava vermelho nela. Sai **2**: não há o que ler (sem execução com o e2e verde, ou fatia sem
relatório ou com artefato expirado; a saída diz qual e o `gh workflow run` que gera outro): rode de
novo com a esteira nova, e, sem GitHub, registre em "O que falhou" e siga com o portão local.

Tudo verde: `(cd <andar> && node tools/processo/linhas.ts fechar)`, o commit de fechamento (passo 4) e o
pedido de pouso. No commit de fechamento, os achados **menores** do `validacao.md` vão ao `TODO.md`, uma
linha por achado, com dono e data (D79 revista); eles não seguram o pouso. Depois do pouso, desfaça o andar de cada linha (`maestri floor delete "<andar> L<n>"`).

**Pousar** (`aguardando-pouso`). O pouso é um de cada vez, com a `develop` dentro da spec e a esteira verde sobre a soma.
Antes de pedir:

```bash
(cd <andar> && node tools/processo/pouso.ts trazer)      # a develop andou (o Gabriel integra lá)? push e esteira
git -C <andar> status --short && git status --short      # os dois limpos
(cd <andar> && npm audit --audit-level=high --omit=dev)  # o alerta novo não espera código novo
(cd <andar> && node tools/processo/pouso.ts conferir)    # antes de pedir o pouso
```

Recusado, atenda o que a resposta diz e rode de novo. `CONFLITO` no `trazer` (código 4) ou no pouso é parada: diga os arquivos.
O `npm audit` muda com a base de alertas, não com o código: verde na última esteira não garante verde no pouso.
Vermelho: correção antes do pouso. Na F6b, o `engine.io` derrubou a `develop` de 07:14 a 10:39.

Só com a palavra do Joaquim, e a partir do térreo:

```bash
(cd <andar> && node tools/processo/pouso.ts pegar)       # toma a vez e confere de novo
maestri floor land "<andar>" --into develop
git push origin develop
node tools/processo/pouso.ts soltar <funcionalidade> --pousou
gh run watch <id da esteira da develop> --exit-status    # em segundo plano
```

A palavra dele para pousar inclui o push da `develop`. A `develop` local só à frente da do GitHub é
normal: são os commits de decisão e de retrospectiva do Arquiteto, e o push os leva; o `trazer` junta as duas. Se o pouso ou o
push não sair, devolva a vez sem a opção: `node tools/processo/pouso.ts soltar <funcionalidade>`.

Se o `maestri floor land` não responder (22/11, F5a: timeout de 10 s, duas vezes, a `develop` intacta), pouse por git, no
térreo: `git merge --ff-only spec/<funcionalidade>` (a `develop` não andou: a conferência acima), `git push origin develop`.
O `maestri floor delete` de cada andar pode responder timeout ou "malformed floorLifecycleVerdictResult frame" e apagar
assim mesmo (20/11 e 22/11): confira com `git worktree list` e `git branch`, e o que ficou, contido na `develop`, sai com
`git worktree remove` e `git branch -d`. O `pegar` e o `soltar` continuam em volta do pouso feito por git.

**Enquanto existir `tools/renomear/mapas/`** (a spec renomeia por onda, X8), o merge da `develop` na spec pode trazer
nome antigo: arquivo novo, import novo, teste novo escrito com o nome de antes. Esse merge vira uma correção (`corrigir`)
que roda `node tools/renomear/reaplicar.ts` e, quando existirem (são da tarefa 2.0 da X8), `node tools/renomear/conferir.ts` e
`node tools/renomear/restos.ts`; o commit dela diz que veio do merge. Sem a correção, o nome antigo pousa na `develop` junto com a spec.

Esteira da `develop` vermelha depois do pouso: correção em andar próprio (`correcao/<slug>`).
Verde: notifique o fim e siga para a retrospectiva e a próxima spec, juntas (abaixo).

**A retro, ao lado da próxima spec** (D86). A retro não trava a spec seguinte: só precisa estar pronta antes do
`criar-tasks` dela. Na ordem:

1. Com a outra spec construindo, não se abre andar: pule este item (`passos/11-duas-specs.md`, "A retro e as tarefas
   pendentes"). Senão, abra a próxima spec, a primeira pendente do `ROADMAP.md` (`node tools/processo/estado.ts <nome>`;
   sem o nome, o script devolve a concluída em `sem-retro`): o andar (passo 3) e o `PEDIDO` ao `Arquiteto` com a fase
   de partida, mais a linha `Retro pendente: <funcionalidade que pousou>`.
2. Com o andar criado e o térreo limpo, reinicie o `Arquiteto 2` no térreo (passo 3) e peça a retrospectiva. Quem
   conversa com o Joaquim sobre ela é ele, no terminal dele.
3. Com o `RELATÓRIO` da retro e o commit dela na `develop`, traga a `develop` para a spec:
   `(cd <andar> && node tools/processo/pouso.ts trazer)` e o push. Com o andar sujo (o `Arquiteto`
   no meio de uma etapa), o comando recusa, e o merge espera o próximo `RELATÓRIO` dele. Se `git -C <andar> diff --name-only HEAD...develop` só
   lista `.md` fora de `docs/runbook.md`, o merge não leva código e dispensa a correção do `reaplicar` (acima).
4. O `Arquiteto` da spec para antes do `criar-tasks` enquanto o `retro.md` não está na branch, e diz isso no `RELATÓRIO`.
   Feito o merge, peça a ele a fase `sem-tarefas`.
5. As propostas de código de processo que a retro aceitou e mandou ao `TODO.md` partem como correção (`corrigir`, passo
   10) enquanto o `Arquiteto` escreve o PRD e a Tech Spec, com as linhas paradas, antes da primeira tarefa da spec. Na
   F6b, a M1 da F6 ainda estava no `TODO.md` e a 17.0 reprovou pelos três ternários que ela ensinaria o `--faltando` a ver.
