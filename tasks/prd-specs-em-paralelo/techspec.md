# Tech Spec — Specs em paralelo

**PRD:** `tasks/prd-specs-em-paralelo/prd.md`
**Status:** rascunho

## 1. Resumo da abordagem

O quadro de cada spec continua no andar dela (`.processo/linhas.json`). A visão da **máquina** é lida dos quadros de todos os
andares (`git worktree list`), sem cópia; só o que não pertence a um andar vai para um arquivo na pasta comum do git. Tetos,
junção e pouso usam o que o git, o GitHub Actions, o Vitest e o Drizzle já oferecem (D81).

## 2. Módulos afetados

| Módulo (`tools/processo/`, salvo dito) | O quê | RF |
|---|---|---|
| `maquina.ts` (novo) | `maquina.json`, trava, leitura dos quadros, registro de tempo, paradas | 5, 8, 16, 17 |
| `linhas.ts` | partida pela máquina, prioridade, `avulsa`, `segurar`, `tempo` | 5 a 8, 16, 18 |
| `lista.ts` (novo) | simula a lista com o `distribuir` de verdade | 15 |
| `estado.ts` | `--pode-gerar-tarefas`; só a primeira tabela da seção é dependência (retro da F7) | 3, 15 |
| `migrations.ts` e guarda em `tools/guardas/` (novos) | reserva, diário em ordem, último snapshot | 9 |
| `git-hooks/pre-commit`, `pre-merge-commit`, `base-fixa.ts` (novos) | teto da base fixa, número de D | 9, 12 |
| `pouso.ts` (novo) | `trazer`, `conferir`, `pegar`, `soltar` | 10 |
| `juncao-de-documento.ts` (novo), `.gitattributes`, `prepare` | driver de merge | 11 |
| `tools/ci/medir.ts` (novo), `ci.yml`, `esteira.ts` | fatias e prazo calculados | 13, 14 |
| `tools/testes/duracao-dos-casos.ts` (novo), `portao-local.ts` | caso lento | 14 |
| `vigia.ts`, `vigia-pre-run.sh`, `contexto-inicial.sh` | um por Orquestrador | 17 |
| skills `seguir` (novo `passos/11-duas-specs.md`), `criar-tasks`, `retro`, `registrar-decisao` | fases e textos | 1 a 4, 17 |

O Orquestrador lê 23.999 de 24.000 B por tarefa (`seguir.test.ts`): texto novo vai ao passo 11, e o teto não sobe.

## 3. Modelo de dados

Nenhuma tabela. Na pasta `<git-common-dir>/educa/`, fora do git:

```
maquina.json   specs[]  funcionalidade, orquestrador, terminalId, construcaoDesde
               espera[] slug, desde               (correção avulsa sem linha)
               pouso    branch, desde | null
               paradas[] terminal, pergunta
linhas.jsonl   quando, dono, linha, evento, tarefa | correcao, presas[]   (só acrescenta)
```

`linhas.json` ganha `segurando[]` (tarefa ou `tudo`, motivo, desde). A correção avulsa guarda a linha dela em
`.processo/avulsa.json`, no próprio andar; vale só se o `slug` é o da branch, porque o Maestri copia o que o git ignora.

## 4. Comandos

Cada comando e cada recusa estão em `cenarios.md`, parte A. Recusa sai com código 1 e o motivo.

## 5. Fluxo

### 5.1 Partida (RF5 a RF8)

"Ocupada" é a linha com tarefa ou correção em **qualquer** quadro, ou de uma avulsa. O número `n` é o do ambiente de teste e o
do par de terminais: um número, um dono, e por isso a soma não passa de três. Checkout aberto e parado não ocupa.

Na ordem, sob a trava da máquina, a partida recusa se:

1. `n` está ocupada por outra spec ou avulsa;
2. as livres não passam das avulsas em `espera` (elas vêm antes de tarefa nova das duas);
3. a tarefa está em `segurando`;
4. ela não corre ao lado do que a **outra** spec tem em curso: mesmo arquivo, dois troncos, ou uma sem caminho. É o
   `porQueNaoJuntas` sem a autorização do `tasks.md`, que só vale dentro da spec. A recusa cita spec, tarefa e arquivo;
5. quem pede é a seguinte, e tirar esta linha deixaria sem linha uma tarefa que a atual pode começar agora (`distribuir` sobre o
   plano dela, sem as seguradas), ou a tarefa colide (item 4) com uma pronta da atual.

**A atual** é a de `construcaoDesde` mais antigo, gravado na primeira partida e mantido até o pouso. Spec com
quadro e sem registro conta como a mais antiga. Nenhuma tarefa em curso é interrompida.

Correção dentro de uma spec não declara arquivo e não passa pelo item 4, como hoje. Ao soltar uma linha, o encontro diz qual
Orquestrador avisar; sem o aviso, a vigia o acorda em até 30 min. Com uma spec só, os itens 4 e 5 nunca se aplicam (RF18).

O quadro mostra as três linhas com o dono e, na seguinte, as tarefas que preveem arquivo de
`git diff --name-only develop...<spec atual>`.

### 5.2 Migrations (RF9)

`**Migrations reservadas:** 0083 a 0085` no `tasks.md`. `npm run db:gerar` passa a chamar o `drizzle-kit` e renumerar o que ele
gerou para o próximo número da reserva; sem spec, o maior mais um. A faixa não pode cruzar a de outra spec aberta nem ficar
abaixo da última da `develop`.

Medido: o migrador pula sem erro a migration de `when` menor que o da última aplicada (`drizzle-orm`, `dialect.js:57`), e o
`drizzle-kit check` **não** acusa. A guarda de unidade exige: `when` e número crescentes na ordem do diário, cada entrada com
`.sql`, e o último snapshot igual ao esquema do código (`generateDrizzleJson`).

No merge, um driver do `_journal.json` põe as entradas da `develop` antes das próprias, sem conflito. Se a guarda reprova,
`migrations.ts juntar` renumera as próprias depois da última da `develop`, ajusta `when` e refaz o snapshot, numa correção com
revisores.

### 5.3 Decisões e documentos (RF9, RF11, RF12)

O `pre-commit` roda em **todo** commit, com ou sem papel, e só chama o node se o índice leva `CLAUDE.md`, `.claude/rules/` ou
`docs/decisoes.md`. Lê o índice, não o disco. Recusa a base acima de 40.000 B, dizendo quantos sobram, e a `D<n>` nova que já
existe com outro título na `develop` ou em outro andar, dizendo a próxima livre. Com folga para menos de cinco
linhas do índice, avisa (hoje sobram 989 B). O `commit-msg` não muda.

O driver `documento` vale para os quatro do RF11 e para o `CLAUDE.md`, cujo índice as duas specs editam. Ele roda
`git merge-file --diff3` e só resolve o trecho em que **os dois lados apenas inseriram**: entram os dois, o da `develop` antes. Fica
conflito se um lado alterou ou apagou linha da base, ou se as inserções têm a mesma chave (primeira célula da tabela, título ou
`D<n>`) com texto diferente. O `merge=union` guardaria as duas, caladas.

### 5.4 Pouso (RF10)

`trazer`: recusa com a esteira da `develop` vermelha ou correndo; senão faz o merge. Conflito: aborta, lista os
arquivos, e é parada do Joaquim. `conferir`, antes da validação e do pouso, exige a `develop` (local e do GitHub) ancestral do HEAD e a
esteira verde no último commit com código (`situacaoDoFechamento`). Manda validar de novo quando a `develop` trouxe código em arquivo
que a spec mudou. `pegar` exige o `conferir` e a vez livre; depois do push, `soltar`. A avulsa usa a mesma vez.

### 5.5 Lista e tempo (RF15, RF16)

`lista.ts` corre o plano em três linhas com o `distribuir`, 145 min por tarefa grande e 105 por pequena (medianas da F7: 144 e 103).
Mostra a cadeia mais longa, o arquivo que mais enfileira e a média de linhas paradas no último terço. **Acima de uma, acusa.**
Medido em 29 listas: a da F7 dá 1,4 e é acusada; `telas-do-professor`, 0,8, passa; as outras 27 também seriam acusadas. O
motivo escrito basta.

`tempo` soma, por linha, minutos com tarefa, com correção, com a outra spec e sem trabalho, este pelo motivo gravado em `presas` ou
`segurando`.

## 6. Isolamento (obrigatório)

Nenhuma query nem rota. O risco da regra 10 é a migration pulada deixar banco sem restrição de escola: a guarda reprova, e a
integração aplica a sequência corrigida num banco que já tinha a outra.

## 7. Dado pessoal (obrigatório)

Nenhum campo de pessoa, nem em log, nem enviado. Os arquivos da máquina guardam spec, tarefa, caminho e a pergunta da parada, fora
do git. No `docs/lgpd.md` só muda a junção (§5.3).

## 7b. Conformidade CNE

Não se aplica: sem IA no caminho do aluno.

## 7c. Carga e falha (obrigatório)

Fora do caminho quente: nada roda em produção.

**Ordem das travas, nunca a inversa:** fila de carga → quadro da spec → máquina. A da máquina (`flock`, 30 s de espera) dura
milissegundos; quem só solta linha não a pega. O processo que morre com ela a solta (kernel).

| Estado | Entra | Sai | Prazo | Se o processo morre |
|---|---|---|---|---|
| linha ocupada | `partida`, `avulsa` | `encontro`, `abandonar`, `avulsa --soltar` | sem | continua, com dono no quadro; só comando solta |
| avulsa em `espera` | `avulsa` sem linha livre | `avulsa` com linha, `--soltar` | sem | continua; o quadro mostra desde quando |
| tarefa em `segurando` | `segurar` | `soltar` | sem | continua, com o motivo |
| vez do pouso | `pegar` | `soltar` | aviso depois de 1 h | continua; `soltar` funciona de qualquer andar |
| spec em `specs` | primeira `partida` | pouso | sem | andar que não existe é ignorado |

As corridas, com ordem forçada, estão em `cenarios.md`, parte C.

| Item | Resposta |
|---|---|
| `maquina.json` ilegível | os comandos recusam e dizem o caminho; não recriam calados |
| GitHub fora do ar | `conferir` aceita o portão completo local, como hoje |
| Volta do código | os quadros de hoje são lidos sem mudança; campo novo ausente vale vazio |

**A esteira.** O plano Free dá 20 jobs simultâneos ([limites](https://docs.github.com/en/actions/reference/limits)), e cada push pede
23: os últimos já esperam uns 10 min. Com duas specs, o segundo push espera a vez. Aceito: só o pouso espera o veredito (D79).

`medir`, primeiro job, conta os casos (`playwright test --list`, 5 s) e os commits, e publica a lista de fatias e o prazo do
`verificar`. São `⌈casos ÷ 190⌉` fatias, abaixo do limite de 197: 14 hoje. O prazo é `13 + ⌈commits × 0,06 s⌉` minutos, o dobro do tempo medido do gitleaks:
16 hoje. Zero caso ou histórico raso reprova. O total no nome e no `--shard` vem de `strategy.job-total`, e o censo lê o total do nome do job.

Um repórter do Vitest grava linha, duração e prazo de cada caso; o portão cruza com as linhas do diff, como no e2e, e reprova acima
de metade do prazo.

## 8. Uso de IA

Nenhum.

## 9. Frontend

Nenhuma tela.

**Dois Orquestradores (RF17).** `Orquestrador` e `Orquestrador 2`. A `partida` imprime o nome, e o `PEDIDO` já o leva na linha
`Orquestrador:`. Limpeza e vigia gravam num arquivo por `MAESTRI_TERMINAL_ID`, com uma rotina para cada um, e a vigia olha só os
pares das linhas da sua spec. O `vigia-pre-run`, hoje fora do repositório e preso ao primeiro andar que acha, entra nele e recebe a
rotina.

## 10. Testes

Unidade para contas e textos das skills; integração (`processo`) para corridas, hooks, merges e o ensaio do RF19; integração com
banco para a migration corrigida. Sem e2e. Por RF, com mutação: `cenarios.md`.

 São **12 tarefas**: máquina; prioridade e avulsa; lado a lado e quadro; lista e tempo; migrations;
hook de documento; pouso; driver; fatias e prazo; duração dos casos; dois Orquestradores e fases; ensaio.

## 11. Conformidade com as regras

Regra 10: §5.2 e §6. Regra 20: §5.3 e §7. Regra 40: `cenarios.md`. Regra 80: §7c. D81: mecanismo próprio só onde já havia (o
quadro, D79). Nenhum desvio.

## 12. Premissas não verificadas

- `⚠️ NÃO VERIFICADO` **Dois terminais Maestro ao mesmo tempo.** O Orquestrador prova na primeira subtarefa da 11.0. Se não der, o `Orquestrador 2` pede ao primeiro cada `floor`, `recruit` e `routine`, por
  `PEDIDO de comando`.
- `⚠️ NÃO VERIFICADO` **De que pasta o git chama o driver**, e que clone sem ele configurado cai no merge comum. Primeiro teste da 8.0.
- `⚠️ NÃO VERIFICADO` **Matriz vinda da saída de outro job.** `needs` é aceito em `strategy` e em `timeout-minutes`
  ([contextos](https://docs.github.com/en/actions/reference/workflows-and-actions/contexts)). Se a execução da branch falhar, a lista
  volta ao YAML, e o `medir` reprova quando ela não bate.

## 13. Riscos técnicos

- **A X9 muda a ferramenta que a constrói.** Os quadros abertos seguem válidos (§7c).
- **`packages/shared` inteiro é tronco**, e duas specs o tocam quase sempre. A retro do primeiro par diz se a regra se estreita.
