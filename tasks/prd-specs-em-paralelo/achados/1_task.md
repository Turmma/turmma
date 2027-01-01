# Achados das revisões — `tasks/prd-specs-em-paralelo/1_task.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## privacy-guardian · 1ª rodada · APROVADO · 2027-01-01 13:23:59 · `tasks/prd-specs-em-paralelo/1_task.md`

```
VEREDITO: APROVADO
```

A tarefa é ferramenta de processo em `tools/processo/`. Não toca `apps/`, `packages/`, banco, endpoint, storage nem porta de IA. Auditei por leitura do código; não executei os testes.

**Campos pessoais tocados:** nenhum de aluno, responsável ou professor.
- O `maquina.json` guarda nome de terminal por função ("Orquestrador", "Arquiteto"), id de terminal, slug de spec, título de decisão e datas.
- Há dois textos livres: `pergunta`, no `maquina.json`, e `motivo`, no `.processo/linhas.json`. A techspec §7 declara que não levam dado de pessoa nem segredo.

**Fora da tabela de dados do docs/lgpd.md:** nada a acrescentar.

**Autorização por objeto:** ok. Não se aplica, porque não há rota nem DTO.

**Logs:** limpos.
- A saída dos comandos traz número de linha, branch, slug e caminho de checkout, só no terminal local.
- O registro mora em `<git-common-dir>/educa/`, fora da árvore versionada. O `.processo/` está no `.gitignore:26`. Nenhum dos dois vai ao repositório público por commit.

**Auditoria:** não se aplica. Nenhuma das ações que a regra 20 manda auditar é tocada.

**Envio externo:** nenhum para provedor de IA. O comando `parada` passa a pergunta ao `maestri` local (`maquina.ts:284`), como lista de argumentos e sem shell.

**Seed/fixture:** sintético. Os repositórios são temporários, com autor `teste` e `teste@exemplo.invalid` (`andares-de-teste.ts`).

**Pergunta de fechamento:** a tarefa não muda a resposta. Nada novo é guardado ou enviado sobre aluno.

**Bloqueantes:** nenhum.

**Recomendações:**
1. Avisar quem digita que `pergunta` e `motivo` não levam dado de pessoa nem segredo. Hoje isso está só na techspec §7, que quem roda o comando não lê. Basta uma frase no cabeçalho de `tools/processo/maquina.ts` e no de `tools/processo/linhas.ts`. A `pergunta` merece mais atenção, porque aparece no status do térreo.
2. Em `docs/processo-sem-maestri.md`, trocar `<nome do Orquestrador>` por algo como `<nome do terminal do Orquestrador>`, para ninguém registrar o nome de uma pessoa.

## revisor-geral · 1ª rodada · APROVADO · 2027-01-01 13:24:36 · `tasks/prd-specs-em-paralelo/1_task.md`

VEREDITO: APROVADO

Escopo: respeitado. As subtarefas 1.1 a 1.8 estão feitas. Prioridade, `construcaoDesde`, espera e o `orquestrador:` impresso na `partida` ficaram de fora, e estão na 2.0 e na 3.0.

Aderência à Tech Spec: ok. Os campos da §3, os itens 1 e 3 da §5.1, a ordem das travas (quadro antes da máquina) e os prazos de 30 s e 5 s conferem. Não achei divergência escondida.

Portão local: carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo)

Bloqueantes: nenhum

Recomendações:
- **`tools/processo/maquina.ts:284`:** `maestri floor status` sem `--floor` publica no andar do terminal que chama, segundo a ajuda do próprio `maestri`. O `cwd: raiz` não muda isso. A `parada` chamada de um terminal fora do térreo não chega ao status do térreo, e a saída diz que deu certo. Diga no cabeçalho que o comando roda num terminal do térreo, e leve isso para os textos da 11.0.
- **`tools/processo/quadro.ts:90` e `tools/processo/maquina.ts:124`:** um `linhas.json` ou `avulsa.json` com JSON quebrado, em qualquer andar, derruba o `abrir`, a `partida` e o `dono --tirar` de todas as specs com stack trace, sem dizer qual arquivo é. Nada é gravado e a trava se solta. Agora que um andar lê o quadro do outro, vale uma recusa com o caminho, como a do `maquina.json`.
- **`tools/processo/reserva.ts:31`:** o erro de reserva ilegível não diz de qual spec é o `tasks.md`. Quando a 5.0 e a 7.0 usarem `reservasDosAndares`, quem lê não saberá o que consertar. Inclua a funcionalidade ou o caminho.
- **`tasks/prd-specs-em-paralelo/3_task.md`:** foi alterado (referências de linha e o formato `Avulsa`), mas não consta nos "Arquivos previstos" do `1_task.md`. A mudança está correta: `linhas.ts:597` e `:661` conferem. Falta só listá-lo.
- **`tasks/prd-specs-em-paralelo/tasks.md`:** a 1.0 ainda está `[ ]`. Marque-a e leve o arquivo no commit, como manda o `executar-task`.

## infra-guardian · 1ª rodada · APROVADO · 2027-01-01 13:24:41 · `tasks/prd-specs-em-paralelo/1_task.md`

VEREDITO: APROVADO
Caminho quente tocado: nenhum. É ferramenta de processo; nada roda em `apps/`, `packages/` ou `infra/`.
Rate limit: ok (não se aplica, não há endpoint)
Fila e prioridade: ok (não se aplica, não há job)
Concorrência: protegida
- **Mesma posse:** em `abrir`, `partida`, `dono`, `decisao` e `parada`, conferir e gravar acontecem dentro de uma só posse do `flock` da máquina.
- **Ordem das travas:** é sempre quadro e depois máquina, sem caminho inverso. O `npm ci` e a verificação do encontro não seguram a trava da máquina.
- **Morte do processo:** SIGKILL solta a trava.
- **Testes:** as corridas C3, C7 e C13 forçam a ordem pela fila de `/proc/locks`, não por tempo. Rodei os seis arquivos de teste de máquina, reserva e linhas: 159 casos passaram.

Índice e paginação: ok (não se aplica, não há query)
Degradação de IA: não se aplica
Migration: não se aplica. `reserva.ts` só lê a faixa reservada, e uma faixa ilegível é erro.
Métrica e alerta: ok (não se aplica)
Bloqueantes: nenhum

Recomendações (as duas primeiras vêm da leitura do código; não as reproduzi):
- **HEAD solto:** em `tools/processo/maquina.ts`, `quadroValido` descarta o quadro quando a branch do andar não bate com a dele. Num andar de spec com HEAD solto (um `rebase` ou `bisect` à mão), a branch vem vazia. As linhas ocupadas dele passam a contar como livres para a outra spec. Convém recusar, como já se faz com a pasta que sumiu, quando o andar está sem branch e tem quadro com linha ocupada.
- **Quadro ou avulsa ilegível:** no mesmo arquivo e em `quadro.ts`, um `linhas.json` ou `avulsa.json` corrompido em qualquer andar faz o `JSON.parse` lançar erro cru nos comandos que leem as ocupações ou o quadro. Nada é gravado e a trava se solta, mas a mensagem não diz qual andar consertar. Convém uma recusa com o caminho, como a do `maquina.json`.

## test-engineer · 1ª rodada · REPROVADO · 2027-01-01 13:27:46 · `tasks/prd-specs-em-paralelo/1_task.md`

VEREDITO: REPROVADO

**Cenários exigidos:**
- RF5.1 a RF5.8, RF9.16, RF12.6, RF17.9 a RF17.11 e RF18.1.
- Corridas C3 (partida contra `abrir`, nas duas ordens, e dois `abrir`), C7 e C13.
- Faixa de migration cruzada, e as partes A, D e E do `cenarios.md`.
- Permissão e isolamento de escola não se aplicam, porque a tarefa não toca dado de escola. O equivalente aqui é uma spec não tomar a linha da outra, e isso está coberto.

**Cobertos:**
- Todas as linhas da tabela têm caso com o nome citado.
- As asserções olham código de saída, texto inteiro e o estado do quadro e do registro no disco.
- Não há `.skip`, teste comentado nem provedor de IA. Só o `maestri` e o `git` do C13 são falsos, e nenhum dos dois esconde a regra.
- C3 e C7 rodam em processos paralelos de verdade, com a fila vista em `/proc/locks`.
- `linhas.test.ts` só perdeu os ajudantes que foram para `andares-de-teste.ts`. Nenhuma asserção mudou.
- O `--faltando` dá as mesmas 23 linhas que o documento declara, e os motivos conferem.

**O que rodei, tudo verde:**

| Execução | Casos |
|---|---|
| Os quatro arquivos de teste da tarefa, mais `linhas.test.ts` | 156 |
| `linhas`, `linhas-sinal`, `estado` e `vigia`, com `MAESTRI_TERMINAL_ID` | 171 |
| Os mesmos quatro, sem a variável, mais `catraca.test.ts` | 189 |

**Bloqueantes:**

1. **A mutação da C7 fica vermelha pelo prazo, e não pela corrida** (`tasks/prd-specs-em-paralelo/1_task.md:246-251`).
   - **O que está errado:** o único bloco que cita a C7 troca `?? PRAZO_DA_MAQUINA_MS` por `?? 0`. Com a trava na mão do teste, o `flock -w 0` desiste na hora. As duas `decisao` saem recusadas com "outro comando está com a máquina", e nenhuma chega a disputar o número.
   - **A regra:** o `cenarios.md`, parte C, exige para a C7 a mutação "ler antes da trava", com o resultado, e não o prazo, derrubando o caso. A "Armadilha" da própria tarefa (linha 85) diz o mesmo. Hoje nada declarado prova que `maquina.int.test.ts:192` pega dois `D<n>` iguais.
   - **Correção exigida:** acrescentar um bloco para o caso `C7. duas` que leia o registro antes de pegar a trava em `comAMaquina` (`tools/processo/maquina.ts:180-185`). Por exemplo, `const antes = lerRegistro(caminhoDoRegistro(raiz))` antes do `pegarTrava`, e `const registro = antes` no lugar de `lerRegistro(arquivo)`. O vermelho esperado é `D1` e `D1` no lugar de `D1` e `D2`. Pela leitura, o teste atual deve pegar isso, mas não rodei essa mutação. O bloco do `?? 0` pode ficar como prova do prazo padrão.

**Recomendações:**
- **RF5.4:** o `cenarios.md` pede "uma por condição", e só a metade da linha parada tem bloco (`.filter(ocupada)` removido). Falta a da abertura: trocar `ocupada` por `comTrabalho` em `maquina.ts:133`, citando `› linha em abertura de outra spec ocupa (RF5.4)`. O caso existe e, pela leitura, cairia.
- **C3, dois `abrir`:** o caso não é citado por nenhum bloco. A mutação do `abrir` que já existe pode ganhar um segundo bloco apontando para ele.
- **Registro ilegível:** o caso `o registro que %s é recusado` (`maquina.test.ts:349`) cobre `dono`, `--tirar`, `decisao`, `parada` e `partida`, mas não o `abrir`. Ele passa pelo mesmo `comAMaquina`. Vale incluí-lo e conferir que o checkout não foi tocado, porque a parte A diz "em todos".
- **`faixasCruzadas`** (`reserva.ts:50`): o `slice(indice + 1)`, que evita o par consigo mesmo e o repetido, tem teste e não tem bloco.

Arquivos relevantes:
- `tasks/prd-specs-em-paralelo/1_task.md`
- `tasks/prd-specs-em-paralelo/cenarios.md`
- `tools/processo/maquina.ts`
- `tools/processo/maquina.int.test.ts`
- `tools/processo/maquina.test.ts`
- `tools/processo/reserva.ts`

## privacy-guardian · 2ª rodada · APROVADO · 2027-01-01 13:59:26 · `tasks/prd-specs-em-paralelo/1_task.md`

VEREDITO: APROVADO

Auditei por leitura o diff da 1ª para a 2ª rodada e o estado atual de `maquina.ts` e `reserva.ts`. Não executei os testes. Não havia correção exigida.

**Recomendações da 1ª rodada:** as duas foram aplicadas.
- O aviso de que `pergunta` e `motivo` não levam dado de pessoa nem segredo está nos cabeçalhos de `tools/processo/maquina.ts:9` e `tools/processo/linhas.ts:10`.
- `docs/processo-sem-maestri.md:44` agora pede `<nome do terminal do Orquestrador>`.

**Campos pessoais tocados:** nenhum de aluno, responsável ou professor. O diff muda cabeçalhos, a mensagem de erro da reserva, testes e documentos da tarefa.

**Fora da tabela de dados do docs/lgpd.md:** nada a acrescentar.

**Autorização por objeto:** ok. Não se aplica, porque não há rota nem DTO.

**Logs:** limpos. O erro de reserva ilegível (`tools/processo/reserva.ts:31`) passou a trazer o caminho do `tasks.md` e a faixa lida. Os dois são dados de processo.

**Auditoria:** não se aplica. Nenhuma ação que a regra 20 manda auditar é tocada.

**Envio externo:** nenhum para provedor de IA. A `parada` segue chamando o `maestri` local, e o diff não mudou essa chamada.

**Seed/fixture:** sintético. Os casos novos usam repositórios temporários e textos inventados. O `achados/1_task.md`, que vai para o repositório público, não traz dado de pessoa nem segredo.

**Pergunta de fechamento:** a resposta não muda. A tarefa não guarda nem envia nada sobre aluno.

**Bloqueantes:** nenhum

**Recomendações:** nenhuma

## revisor-geral · 2ª rodada · APROVADO · 2027-01-01 13:59:37 · `tasks/prd-specs-em-paralelo/1_task.md`

VEREDITO: APROVADO

Escopo: respeitado. O diff da rodada só aplica recomendações da 1ª e acrescenta blocos de mutação. Nada invade a 2.0, a 3.0 ou a 11.0: nos documentos da 3.0 e da 11.0 só mudou texto de contexto.

Aderência à Tech Spec: ok. O código de produção só mudou em `reserva.ts` (caminho na mensagem de erro) e nos cabeçalhos de `maquina.ts` e `linhas.ts`. Não há divergência nova.

Portão local: carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo)

Bloqueantes: nenhum

**O que conferi nesta rodada:**
- **Correções exigidas:** a 1ª rodada não exigiu nenhuma.
- **Recomendações da 1ª:**
  - Aplicadas: o aviso sobre a `parada`, o caminho no erro da reserva e o `3_task.md` nos "Arquivos previstos".
  - O JSON quebrado foi para o `TODO.md`.
  - A parte da `parada` nos textos do protocolo foi para a 11.0.
- **Referências de linha no `3_task.md`:** `linhas.ts:598` e `:662` apontam para os trechos certos.
- **Corridas:** a nova `corrida` em `maquina.int.test.ts` espera cada comando terminar ou chegar ao `npm ci`, e por isso o vermelho vem do resultado. Rodei o arquivo: 12 casos passaram.
- **Mutações:** o `--faltando` dá 23 linhas, como o documento declara. Não executei os blocos novos.

Recomendações:
- **`tasks/prd-specs-em-paralelo/tasks.md:9`:** a 1.0 continua `[ ]`, e esta recomendação da 1ª rodada não aparece em "Recomendações sem aplicar". Marque a tarefa e leve o arquivo no commit, como manda o `executar-task`.

## test-engineer · 2ª rodada · APROVADO · 2027-01-01 13:59:39 · `tasks/prd-specs-em-paralelo/1_task.md`

VEREDITO: APROVADO

**Cenários exigidos:** os da 1ª rodada, sem mudança: RF5.1 a RF5.8, RF9.16, RF12.6, RF17.9 a RF17.11, RF18.1, C3, C7, C13, faixa cruzada e as partes A, D e E do `cenarios.md`. Permissão e isolamento de escola não se aplicam. O equivalente aqui é uma spec não tomar a linha da outra, e isso está coberto.

**Cobertos:** todos. Auditei o diff desde a 1ª rodada e o que ele afeta.

- **Correção exigida (C7): feita.**
  - O bloco novo (`1_task.md:867-878`) lê o registro antes de `pegarTrava` e mantém o prazo padrão.
  - Os dois processos só são soltos depois de vistos na fila de `/proc/locks`, então ambos leem o registro vazio e dão `D1` e `D1`.
  - A linha `falha: toEqual(['D1\n', 'D2\n'])` obriga o vermelho a cair na asserção do resultado. O `mutacoes.ts` recusa o bloco se o caso cair em outra linha.
- **Recomendações da 1ª rodada: as quatro foram aplicadas.**
  - RF5.4 tem bloco próprio para a linha em abertura.
  - O C3 com dois `abrir` tem bloco próprio. A `corrida` agora espera cada comando terminar ou chegar ao `npm ci`. Com a regra removida, os dois saem com 0, e é o resultado que derruba o caso, não o prazo.
  - O registro ilegível agora inclui o `abrir`, e o teste confere que o checkout não foi tocado.
  - O `slice(indice + 1)` de `faixasCruzadas` tem bloco.
- **Cláusula nova:** a `origem` no erro de `lerReserva` tem caso e mutação. Nenhuma outra regra de produção mudou.
- **`--faltando`:** as mesmas 23 linhas que o documento declara, com a numeração atualizada e os motivos válidos.
- **O que mais procurei no diff:** não há `.skip`, teste comentado, mock que esconda a regra nem provedor de IA.

**O que rodei:**
- Os quatro arquivos de teste da tarefa: 86 casos, todos verdes.
- `portao-local.ts conferir`: carimbo válido para o código atual.
- Não rodei as mutações, porque alteram arquivos. A conclusão sobre os blocos novos vem da leitura do código e do carimbo do portão.

**Bloqueantes:** nenhum

**Recomendações:** nenhuma nova. O JSON quebrado em `linhas.json` ou `avulsa.json` e o andar com HEAD solto estão no `TODO.md`, com o pedido de teste e mutação.

Arquivos relevantes:
- `tasks/prd-specs-em-paralelo/1_task.md`
- `tools/processo/maquina.ts`
- `tools/processo/maquina.int.test.ts`
- `tools/processo/maquina.test.ts`
- `tools/processo/reserva.ts`
- `tools/processo/reserva.test.ts`

## infra-guardian · 2ª rodada · APROVADO · 2027-01-01 13:59:39 · `tasks/prd-specs-em-paralelo/1_task.md`

VEREDITO: APROVADO
Caminho quente tocado: nenhum. O diff desde a 1ª rodada mexe em comentários, testes, documentos e na mensagem de erro de `reserva.ts`.
Rate limit: ok (não se aplica, não há endpoint)
Fila e prioridade: ok (não se aplica, não há job)
Concorrência: protegida
- **Código:** `comAMaquina` não mudou de comportamento. Conferir e gravar seguem na mesma posse da trava.
- **Corridas:** a espera nova em `corrida` só solta o `npm ci` quando cada comando terminou ou chegou a ele. Assim, dois vencedores da mesma linha aparecem no resultado, e não no prazo.
- **Testes:** rodei `maquina.test.ts` e `reserva.test.ts` (67 casos) e `maquina.int.test.ts` (12 casos, com C3, C7 e C13), e todos passaram.
- **Mutações:** os blocos novos de C7 e de C3 (dois `abrir`) agora miram a corrida. Conferi pela leitura e não os executei.

Índice e paginação: ok (não se aplica, não há query)
Degradação de IA: não se aplica
Migration: não se aplica. `reserva.ts` só lê a faixa reservada, e o erro agora diz de qual `tasks.md` é.
Métrica e alerta: ok (não se aplica)
Bloqueantes: nenhum
Recomendações: nenhuma nova. As duas da 1ª rodada (HEAD solto e JSON quebrado em `linhas.json` ou `avulsa.json`) estão no `TODO.md`, com o motivo no documento da tarefa.

Arquivos relevantes:
- `tools/processo/maquina.ts`
- `tools/processo/maquina.int.test.ts`
- `tools/processo/reserva.ts`
- `TODO.md`
