## 11. Duas specs

Cada spec tem o seu Orquestrador: o primeiro conduz a atual, o `Orquestrador 2`, a seguinte (D90). O que não está aqui
segue como nos outros passos.

### Propor a seguinte

Quando a atual entra em construção, proponha a seguinte ao Joaquim, numa mensagem só, com o motivo em uma linha. Os três
critérios:

- pendente no `ROADMAP.md`;
- com as dependências concluídas;
- a que menos toca as áreas da atual.

A que depende da própria atual não é candidata: espera o pouso. Sem candidata, diga isso, e a atual corre só, com as três
linhas. O andar da seguinte só abre com a confirmação do Joaquim. As perguntas do PRD dela chegam a ele num bloco só.

### Quem é a atual

Entre as specs com andar que constroem e não pousaram, a que começou a construir antes. Ela tem prioridade nas linhas: a
linha que ela não consegue usar vai para a seguinte, e a que se solta volta para ela quando ela pede. Quem decide é o
quadro (`linhas.ts`), e a partida recusa o que não pode correr junto. O encontro que diz `Avise o <Orquestrador>: …` é para
o outro: repasse a ele, `maestri ask "<ele>" "/seguir RELATÓRIO de <seu nome>: <a linha>"`.

### A retro e as tarefas pendentes

As tarefas da seguinte não esperam a retro da atual enquanto a atual tem tarefa pendente: o `criar-tasks` mede
(`node tools/processo/estado.ts --pode-gerar-tarefas <funcionalidade>`). Quando a retro da atual chega à branch da seguinte
(`node tools/processo/pouso.ts trazer`), peça ao `Arquiteto` dela que a aplique às tarefas ainda pendentes, antes da
partida seguinte (`criar-tasks`, "A retro que chega depois"). Pousada uma com a outra construindo, a retro dela roda como
no passo 8 ("A retro", itens 2 e 3), e não se abre andar: a seguinte já está aberta.

O commit de retro e de decisão na `develop`, no térreo, espera a vez do pouso se soltar: a `develop` que anda com a vez
tomada desfaz a soma que a outra conferiu.

### O `Orquestrador 2`

1. Ele é um terminal Maestro no térreo, com o nome `Orquestrador 2`. Registre a spec de cada um, cada qual com o seu nome:
   `node tools/processo/maquina.ts dono <funcionalidade> <seu nome> --arquiteto "<o Arquiteto dela>"`.
2. Quem liga a ele os pares, o `Validador` e o `Arquiteto` dele é o primeiro, uma vez: `maestri connect "<Terminal>"
   "Orquestrador 2"`.
3. As rotinas dele, criadas uma vez, do terminal dele:

   ```bash
   maestri routine create "Limpa o Orquestrador 2" --command "/clear" --weekly sun@04:00 --disabled --no-notify
   maestri routine create "Vigia do processo 2" --command "{{output}}" --pre-run "$(git rev-parse --show-toplevel)/tools/processo/vigia-pre-run.sh 'Vigia do processo 2'" --every 30m --no-notify
   ```

Cada um liga, desliga e limpa só as suas. Comando do Maestri que o `Orquestrador 2` não conseguir (ele não alcança terminal
fora da árvore dele, nem para `connect`): `PEDIDO de comando de Orquestrador 2`, ao primeiro, com o comando inteiro; o
primeiro o roda e devolve a saída.
