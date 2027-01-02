## 9. Vigia e contexto

A rotina `Vigia do processo` roda a cada 30 minutos e só manda **`/vigia`** quando há o que olhar:
antes de acordar você, o `--pre-run` dela roda o filtro `tools/processo/vigia.ts` e o quadro das linhas,
e com o time trabalhando não manda nada. A skill da vigia é própria e curta (`.claude/skills/vigia/SKILL.md`).
Ligue a rotina enquanto houver trabalho correndo e desligue-a no fim e em toda parada em que nenhuma tarefa
segue (passo 7), **com a esteira do último encontro já lida**: sem tarefa a partir (acabou a lista, ou ela espera o
Joaquim), ninguém mais a leria. Espere o veredito com `gh run watch <id> --exit-status` em segundo plano, que o acorda, e
`VERMELHA` vira correção (passo 6). Na F7, um vermelho das 03:36 só virou correção às 12:21.
Só crie a rotina se `maestri routine list` não a mostrar, para não ficar com duas:

```bash
maestri routine show "Vigia do processo"         # o comando é {{output}}, com o --pre-run abaixo?
maestri routine enable "Vigia do processo"       # e disable ao parar
# só se não existir, e do térreo; a que aponta outro script se corrige com `routine edit`
maestri routine create "Vigia do processo" --command "{{output}}" --pre-run "$(git rev-parse --show-toplevel)/tools/processo/vigia-pre-run.sh 'Vigia do processo'" --every 30m --no-notify
```

O `Orquestrador 2` tem as dele, `Vigia do processo 2` e `Limpa o Orquestrador 2` (passo 11), e o
`tools/processo/vigia-pre-run.sh` leva o nome da rotina: é por ele que acha, em `~/.maestri/routines.json`, o terminal
que ela acorda, e o andar da spec dele. O Maestri o roda por `$SHELL -i -c`. Ele imprime `/vigia` e sai 0 quando há o
que olhar, e sai 1 sem imprimir quando não há (com código 0 e saída vazia, o Maestri digitaria `{{output}}` literal).
Para conferir: uma linha por disparo em `~/.local/state/vigia-pre-run.log`; sem linha nova depois de um disparo, o
script não rodou. `vigia-pre-run.sh "Vigia do processo" --teste` imprime a decisão e sai 0.

Com outro Orquestrador no registro (`maquina.ts dono`), cada vigia olha só os pares das linhas da sua spec, o seu
`Arquiteto` e o `Validador` quando a vez é dela.

**O seu contexto é limpo a cada tarefa** (D78). O time recomeça
a sessão a cada tarefa, e você também. Você não consegue digitar `/clear`: quem digita é a rotina
`Limpa o Orquestrador`, pausada, que só dispara quando alguém manda. E ela pula o disparo se o seu
terminal estiver ocupado, por isso não adianta dispará-la de dentro do turno: você solta um processo
que espera o turno acabar e dispara com você já parado. É o **último comando do turno**, num Bash
comum (não em segundo plano, que devolveria um aviso à sessão limpa):

```bash
d="$(git rev-parse --git-common-dir)/../.processo" && mkdir -p "$d" && date -u +'{"pedida":"%FT%TZ"}' >"$d/limpeza.json"; nohup setsid sh -c 'sleep 25; maestri routine run "Limpa o Orquestrador"' >/dev/null 2>&1 &
```

O `Orquestrador 2` usa, no comando, `limpeza-2.json` e a rotina `Limpa o Orquestrador 2`.

Depois dele, encerre o turno em uma linha, sem rodar mais nada: se o turno durar mais de 25 segundos,
a rotina encontra o terminal ocupado e pula. O comando grava `pedida` em
`.processo/limpeza.json` do térreo, de onde quer que rode (pelo `git`); o início da sessão limpa (`source: clear`, sem papel, no térreo) acrescenta
`feita`. **Pedida há mais de 10 minutos sem `feita` depois dela, a limpeza se perdeu e o filtro da vigia
(`tools/processo/vigia.ts`) manda você olhar**, mesmo com o time trabalhando: grave o "Agora" e refaça o
comando no fim do turno, que grava uma `pedida` nova.

- **Quando:** depois de pedir uma tarefa nova (passo 6, item 6) ou a validação (passo 8), e depois
  do commit de fechamento. Nunca no meio de uma tarefa, nem com um pedido ainda
  por conferir, nem no turno em que você faz uma pergunta ao Joaquim: a resposta dele chega nessa conversa.
- **Antes:** o "Agora" do `estado.md` diz o que você espera, de quem, em que tentativa a tarefa está,
  e **tudo o que você ainda deve fazer** (um merge combinado, um pedido ao Arquiteto, uma pendência da
  validação). Depois da limpeza é só isso que existe.
- **Depois:** o aviso do hook de início de sessão manda reler este texto, o protocolo e as duas
  seções do diário (passo 2). Mensagem curta do time pode chegar como comando, e aí este texto já vem
  com ela; a longa chega colada, e é o aviso que vale.
- **A rotina** já existe no workspace. Só a crie se `maestri routine list` não a mostrar:
  `maestri routine create "Limpa o Orquestrador" --command "/clear" --weekly sun@04:00 --disabled --no-notify`
  (o Maestri exige um horário; pausada, ela nunca dispara sozinha, e o `routine run` a dispara mesmo assim).

**Por isso, antes de encerrar qualquer turno em que algo mudou** (um pedido enviado, uma resposta
recebida, uma decisão sua), o "Agora" do `estado.md` diz o que você espera e de quem. O que só está na
conversa pode não estar mais lá no turno seguinte. A compactação aos 400 mil tokens
(`autoCompactWindow`, em `.claude/settings.json`) continua, para o time e como rede para uma tarefa sua
que dure demais; ela só vale para sessão iniciada depois de a configuração existir.

Nunca interrompa agente que está trabalhando, e nunca edite arquivo que ele está editando.
