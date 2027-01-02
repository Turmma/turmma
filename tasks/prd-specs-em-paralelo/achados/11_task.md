# Achados das revisões — `tasks/prd-specs-em-paralelo/11_task.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## infra-guardian · 1ª rodada · APROVADO · 2027-01-02 07:06:56 · `tasks/prd-specs-em-paralelo/11_task.md`

```
VEREDITO: APROVADO
Caminho quente tocado: nenhum (ferramenta de processo e textos; não toca apps/, packages/, fila, IA nem banco)
Rate limit: ok (não se aplica)
Fila e prioridade: ok (não se aplica)
Concorrência: protegida
Índice e paginação: ok (nenhuma query)
Degradação de IA: não se aplica
Migration: não se aplica
Métrica e alerta: ok (não se aplica; cada disparo do pre-run deixa uma linha de log, sem dado pessoal)
Bloqueantes: nenhum
Recomendações:
- tools/processo/vigia-pre-run.sh, em `decide()`: se o `linhas.ts` falhar, ou o `cd "$andar"` falhar, o erro se perde no pipe com o `grep` e a vigia se cala. O comentário logo acima promete "na dúvida, acorda". Guardar a saída e o código do `linhas.ts` antes do `grep`, e imprimir `/vigia` quando o código for diferente de 0. O script antigo, em `~/.local/bin`, já fazia o mesmo, então não é regressão.
- tools/processo/vigia.ts, em `gravarFeita`: a gravação é direta, e não por renomeação como a do registro. Uma vigia que leia o arquivo no meio da escrita acorda à toa. O erro é para o lado seguro.
- tools/processo/vigia.ts, em `mundoComRegistro` e `doInicio`: os `spawnSync('git', …)` não têm `timeout`, e o `maestri` tem 15 s. Um git preso segura o início de sessão até o prazo do hook.
```

**Concorrência (item 6):**
- Cada Orquestrador grava em arquivos próprios: `limpeza.json` e `vigia.json`, ou os mesmos com `-2`.
- O registro da máquina é só lido aqui. Quem o grava é o `maquina.ts`, sob trava e por renomeação.
- Terminal que não se identifica, havendo donos no registro, não grava em arquivo nenhum. Há teste disso em `dois-orquestradores.int.test.ts`.

**Testes que rodei:**
- `vigia.test.ts` e `seguir.test.ts`: 238 casos passaram.
- `dois-orquestradores.int.test.ts`: 17 casos passaram, com o `maestri` falso.
- Não rodei as mutações listadas no documento da tarefa nem o pre-run contra o Maestri real.

## revisor-geral · 1ª rodada · APROVADO · 2027-01-02 07:07:10 · `tasks/prd-specs-em-paralelo/11_task.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok. As quatro divergências do `11_task.md` estão registradas: as duas primeiras na `techspec.md` §9 e no `cenarios.md`, e a do passo 8 no fim da parte E do `cenarios.md`. A da fixture é só de teste e está marcada como "não descreve".
Portão local: carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo)
Bloqueantes: nenhum

Recomendações:
Os caminhos são relativos a ``.

1. **Referência errada no passo 3.** Em `.claude/skills/seguir/passos/3-time-e-andar.md`, o texto "Os dois últimos comandos não são opcionais" apontava para o `rm` do carimbo e o `npm ci`. Com o `maquina.ts dono` no fim do bloco, a frase passou a apontar para outra coisa. Nomeie os comandos: "O `rm` do carimbo e o `npm ci` não são opcionais".

2. **Passo 8 sem o apontamento para o passo 11.** A parte E do `cenarios.md` pede que "A retro" aponte o passo 11 quando a outra spec constrói. A falta está registrada, mas sem dono. Quem ler só o `.claude/skills/seguir/passos/8-validacao-e-pouso.md` vai seguir o item 1 e abrir um terceiro andar. Dê dono a essa linha antes do pouso da X9, numa correção ou na 12.0.

3. **Premissa já provada, ainda como não verificada.** A `tasks/prd-specs-em-paralelo/techspec.md` §12 mantém "Dois terminais Maestro" com `NÃO VERIFICADO`. O `estado.md` (linha 14) registra que a prova passou, com a ressalva do `connect`. Atualize a premissa com esse resultado.

4. **Cabeçalho desatualizado.** Em `tools/processo/vigia.ts:15-16`, o comentário diz que o `--pre-run` não roda e que o filtro é o primeiro passo da skill da vigia. O `vigia-pre-run.sh` desta tarefa e a skill ("Não rode o filtro de novo aqui") dizem o contrário. O trecho é antigo, mas o bloco foi reescrito agora.

5. **Parágrafo difícil de seguir no passo 10.** Em `.claude/skills/seguir/passos/10-avulsos.md`, o item "Correção avulsa" junta pedir linha, conferir, pousar, soltar e ditar guardiões num parágrafo só. A sequência do pouso ficaria mais segura num bloco de comandos, como no passo 8.

## test-engineer · 1ª rodada · REPROVADO · 2027-01-02 07:07:57 · `tasks/prd-specs-em-paralelo/11_task.md`

VEREDITO: REPROVADO

**Cenários exigidos:** RF1.1, RF2.1 (validação), RF17.1 a RF17.7, RF18.1, RF18.3, Parte E e orçamento. Permissão e isolamento de escola não se aplicam: a tarefa não toca dado de escola.

**Cobertos:** todos têm teste citado pelo nome, exceto o RF2.1, que é evidência na validação.
- **Execuções:** `vigia.test.ts` e `seguir.test.ts` passam com 238 casos, e `dois-orquestradores.int.test.ts`, com 17. `vigia.test.ts` também passa com e sem `MAESTRI_TERMINAL_ID` (74 casos cada).
- **RF18.1:** o diff de `vigia.test.ts` só acrescenta casos; nenhuma asserção antiga mudou.
- **Proibições:** não há `.skip`, teste comentado nem provedor de IA. Os mocks são só do `maestri` e do `linhas.ts` de cada andar.
- **Concorrência:** não achei operação nova que peça teste em paralelo; cada Orquestrador grava no seu arquivo.

**Bloqueantes:**

O `--faltando: 0 linhas` do documento não cobre o `vigia-pre-run.sh`: `ehArquivoDoFaltando` (`tools/processo/mutacoes.ts:841`) só lê extensões js/ts. Conferi o `.sh` à mão, mutando uma cópia no meu scratchpad. Três cláusulas novas não têm bloco, e os 17 casos continuam verdes sem elas.

1. **`tools/processo/vigia-pre-run.sh:44`, `|| saida="/vigia"`.**
   - Errado: é o "na dúvida, acorda" quando o filtro quebra. Trocado por `|| saida=""`, nada falha. Com o `vigia.ts` caindo só no filtro, a vigia pode se calar com o time parado, que é o erro caro. O caso `andar que não se sabe achar` só quebra o `--andar`.
   - Correção: um caso em que só o filtro sai com código diferente de 0 e o `--andar` funciona, na rotina cujo quadro diz "Sem linha", esperando `/vigia`. E o bloco de mutação.

2. **`vigia-pre-run.sh:48`, `[ -n "$andar" ] &&`.**
   - Errado: sem a cláusula, nada falha. Nenhum caso cobre o dono sem andar aberto, em que o `cd ""` pode deixar o quadro rodar no térreo.
   - Correção: um caso com o `--andar` vazio e o filtro calado, e um `linhas.ts` no térreo que diga `Partem agora`, esperando código 1 e saída vazia. E o bloco.

3. **`vigia-pre-run.sh:36`, `[ -n "$ids" ]`.**
   - Errado: trocada por `if true`, nada falha. Nenhum caso cobre a rotina ausente do `routines.json`, em que o id herdado do ambiente seria apagado.
   - Correção: um caso com nome de rotina inexistente e `MAESTRI_TERMINAL_ID` herdado, provando que o id herdado vale (a linha do log o mostra). E o bloco.

4. **`vigia-pre-run.sh:45`, `if [ -n "$saida" ]`, e `:14`, `${1:-Vigia do processo}`.**
   - Errado: são cláusulas novas sem bloco na seção "Mutações". A 45 tem teste que a prova: mutada, cai `o time do dono da rotina parado…`. A 14 é exercida por `sem nome de rotina vale a primeira…`, mas não a mutei.
   - Correção: só acrescentar os dois blocos.

**Recomendações:**
- Nas linhas 19 a 29 do `vigia-pre-run.sh` (descoberta do CLI, do `node` e do socket), escreva no documento por que ficam sem mutação: dependem de `/tmp` e do AppImage.
- No documento, diga que o `--faltando` não lê `.sh`, para o "0 linhas" não parecer cobertura completa. Vale levar à retro a leitura de `.sh` por ele.
- Em `.claude/hooks/contexto-inicial.sh`, o `[ -z "$dono" ] ||` não tem bloco. O efeito é só uma linha em branco a mais; um caso de saída idêntica à de antes, sem registro, o provaria.
- Em `seguir.test.ts` › `todo comando citado existe`, a regex não alcança `conferir` e `pegar` no passo 10, citados sem o prefixo `pouso.ts`. Hoje quem prova que existem é `textos-do-pouso.test.ts`, pelo passo 8. Inclua os dois na lista de `esperado`, ou cite esse teste na linha "Parte E".

## infra-guardian · 2ª rodada · APROVADO · 2027-01-02 07:30:24 · `tasks/prd-specs-em-paralelo/11_task.md`

VEREDITO: APROVADO
Caminho quente tocado: nenhum (ferramenta de processo e textos)
Rate limit: ok (não se aplica)
Fila e prioridade: ok (não se aplica)
Concorrência: protegida
Índice e paginação: ok (nenhuma query)
Degradação de IA: não se aplica
Migration: não se aplica
Métrica e alerta: ok (não se aplica; cada disparo do pre-run segue deixando uma linha de log, sem dado pessoal)
Bloqueantes: nenhum
Recomendações: nenhuma nova

**Recomendações da 1ª rodada:**
- **`vigia-pre-run.sh`, `decide()`: feita.** O código do `linhas.ts` e do `cd` é lido antes do `grep`, e a falha acorda a vigia. Andar de spec ainda sem quadro sai com 0, pela leitura de `contextoDe` e `quadro` no `linhas.ts`. Por isso, a fase de PRD não passa a acordar à toa. Há caso de teste para o quadro que não roda e para o andar que sumiu.
- **`vigia.ts`, `gravarFeita`: feita.** A gravação é por arquivo provisório com o pid e `renameSync`, na mesma pasta, com caso de teste.
- **`git` sem `timeout` em `mundoComRegistro` e `doInicio`: não aplicada.** Está no `TODO.md`, com motivo aceitável: só o prazo faria o `git` preso passar por "sem registro".

**Testes que rodei:**
- `vigia.test.ts` e `seguir.test.ts`: 241 casos passaram.
- `dois-orquestradores.int.test.ts`: 21 casos passaram.
- Não rodei as mutações declaradas no documento nem o pre-run contra o Maestri real.

## revisor-geral · 2ª rodada · APROVADO · 2027-01-02 07:30:47 · `tasks/prd-specs-em-paralelo/11_task.md`

VEREDITO: APROVADO

Escopo: respeitado. O único arquivo fora dos previstos é o `arquiteto.md`. O `TODO.md` dava esse item à 11.0, e a mudança está declarada nas divergências.

Aderência à Tech Spec: ok. A §12 traz agora o resultado da prova dos dois terminais Maestro, igual ao `estado.md`. As divergências de comportamento estão na §9 e no `cenarios.md`.

Portão local: carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo)

Bloqueantes: nenhum

**Recomendações da 1ª rodada:**
- **Aplicadas:** a referência do passo 3, a premissa da §12, o cabeçalho do `vigia.ts` e os blocos de comando do passo 10.
- **Adiada:** o apontamento do passo 8 para o passo 11 foi ao `TODO.md`, com dono e prazo.

**Sonda do pre-run:** ele agora acorda quando o `linhas.ts` sai com código diferente de 0. Testei se isso faria a vigia acordar à toa na fase de PRD e Tech Spec. Num andar `spec/<nome>` ainda sem `tasks.md`, o quadro sai com código 0, então não acorda.

Recomendações:
1. **Caminho errado no item do passo 8.** Em `TODO.md`, o item novo manda corrigir o passo 8 "em correção avulsa antes do pouso da X9". O passo 10, reescrito nesta tarefa, diz que "Defeito de uma spec em curso se corrige na branch dela", e avulsa é só o que não é de spec em curso. Troque por "em correção na branch da spec, antes do pouso da X9". A linha correspondente em "Recomendações sem aplicar" do `11_task.md` diz só "correção" e pode ficar.
2. **Pouso da avulsa sem o caso de falha.** Em `.claude/skills/seguir/passos/10-avulsos.md`, o bloco novo só traz `soltar <slug> --pousou`. Quem copiar o bloco sem abrir o passo 8 não vê que, se o pouso ou o push falhar, a vez se devolve sem o `--pousou`. Basta um comentário na linha do `soltar`.

## test-engineer · 2ª rodada · APROVADO · 2027-01-02 07:31:07 · `tasks/prd-specs-em-paralelo/11_task.md`

VEREDITO: APROVADO

Auditei o diff desde a 1ª rodada e o que ele afeta, não a tarefa inteira de novo.

**Cenários exigidos:** os da 1ª rodada, que não mudaram (RF1.1, RF2.1 na validação, RF17.1 a RF17.7, RF18.1, RF18.3, parte E e orçamento), mais os quatro itens de correção. Permissão e isolamento de escola não se aplicam: a tarefa não toca dado de escola.

**Cobertos:** todas as correções exigidas foram feitas. Mutei uma cópia do `vigia-pre-run.sh` no scratchpad, sem tocar na árvore.

| Correção exigida | Teste em `dois-orquestradores.int.test.ts` | Com a mutação |
|---|---|---|
| 1. `\|\| saida="/vigia"` | `filtro que quebra, com o --andar de pé…` | vermelho: saída vazia |
| 2. `[ -n "$andar" ]` | `dono sem andar a olhar…` | vermelho: acorda quando devia calar |
| 3. `[ -n "$ids" ]` | `rotina que não está no routines.json…` | vermelho: o log mostra `terminal=?` |
| 4. `${1:-Vigia do processo}` | `sem nome de rotina vale a primeira…` | vermelho: sai 0 em vez de 1 |
| 4. `if [ -n "$saida" ]` | `o time do dono da rotina parado…` | bloco acrescentado; já provada na 1ª rodada, não repeti |

- **Como mutei:** os itens 2 e 4 (`${1:-…}`) foram provados isolados. O 1, o 3 e o do quadro, abaixo, ficaram vermelhos numa cópia com as cinco mutações juntas, cada um na asserção própria.
- **Cláusulas novas desta rodada:**
  - O `|| { echo "/vigia"; return; }` do quadro tem bloco, e o teste fica vermelho sem ele.
  - A gravação por renomeação em `gravarFeita` e o `[ -z "$dono" ] ||` do hook têm bloco e asserção que os distingue. Não mutei esses dois.
- **Execuções na árvore real:** `dois-orquestradores.int.test.ts` passa com 21 casos; `vigia.test.ts` e `seguir.test.ts`, com 241.
- **Tabela de testes:** a linha RF17.6 cita os quatro casos novos pelo nome.
- **Documento:** diz que o `--faltando` não lê `.sh` e por que a descoberta do CLI, do `node` e do socket fica sem mutação. A leitura de `.sh` está no `TODO.md`, para a retro.
- **Proibições:** o diff não traz `.skip`, teste comentado nem mock que esconda a regra. Nenhum teste chama provedor de IA.

**Bloqueantes:** nenhum

**Recomendações:**
- Em `tools/processo/dois-orquestradores.int.test.ts:314`, o caso `quadro que não roda, ou andar que sumiu` junta dois cenários. Na mutação, o primeiro `expect` falha e o do andar que sumiu nem roda. Separar em dois `it` mostraria cada um por si.
