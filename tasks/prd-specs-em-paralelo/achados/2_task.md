# Achados das revisões — `tasks/prd-specs-em-paralelo/2_task.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## revisor-geral · 1ª rodada · APROVADO · 2027-01-02 02:45:17 · `tasks/prd-specs-em-paralelo/2_task.md`

VEREDITO: APROVADO

Escopo: respeitado. A espera (item 2), o quadro das três linhas e o registro de tempo ficaram para a 3.0, e o `soltar` do pouso, para a 7.0.

Aderência à Tech Spec: ok. As divergências que mudam comportamento ou texto estão na `techspec.md` §5.1 e no `cenarios.md`, partes A e D. A quinta é só montagem de teste da 1.0 e não muda o que os casos afirmam.

Portão local: carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo).

Bloqueantes: nenhum

Recomendações:
- **"Arquivos previstos" incompleto:** em `tasks/prd-specs-em-paralelo/2_task.md:28-37`, a tabela não traz `maquina.ts`, `maquina.test.ts` nem `maquina.int.test.ts`, que a tarefa alterou. Ela lista `linhas.test.ts`, que não mudou. É essa tabela que o item 4 usa para decidir colisão, então um arquivo omitido deixa passar um par que se toca.
- **Referência de linha velha:** `tasks/prd-specs-em-paralelo/3_task.md:16` aponta para `linhas.ts:598` e `:662`. Mover o plano para `plano.ts` tirou mais de cem linhas do arquivo, e os números já não levam à comparação com o primeiro pai. Cite o nome da função.
- **Nome pouco claro:** em `tools/processo/prioridade.ts`, `como(funcionalidade, tarefas)` não diz que monta a lista de `Tocada`. `tarefasDe` ou `daSpec` seria mais claro.
- **Aviso para spec que ainda não abriu linha:** `quemAvisar`, no mesmo arquivo, cita uma spec com `tasks.md` commitado e nenhuma linha aberta. O texto diz "tem tarefa pronta para partir", mas a `partida` responderia que a linha não está aberta. O passo seguinte ali é o `abrir`. Vale dizer isso na mensagem, ou registrar o caso quando a 3.0 mexer no aviso.

## infra-guardian · 1ª rodada · APROVADO · 2027-01-02 02:45:41 · `tasks/prd-specs-em-paralelo/2_task.md`

VEREDITO: APROVADO
Caminho quente tocado: nenhum (ferramenta de processo em `tools/processo/`, fora de `apps/` e `packages/`)
Rate limit: ok (não se aplica, sem endpoint)
Fila e prioridade: ok (sem job do produto; a prioridade entre specs segue a techspec §5.1)
Concorrência: protegida. Conferência e gravação ocorrem na mesma posse da trava da máquina, no `abrir` e na `partida`. C1 (duas ordens), C9, C10 e C11 rodam em processos separados. Rodei os testes `prioridade*`, `maquina*` e `linhas*`: 180 passaram.
Índice e paginação: ok (não se aplica, sem query)
Degradação de IA: não se aplica
Migration: não se aplica (`maquina.json` mantém o formato)
Métrica e alerta: ok (não se aplica)

Bloqueantes: nenhum

Recomendações:
- **Aviso do encontro pode derrubar o resultado já obtido.** Em `tools/processo/linhas.ts`, no `encontroSobATrava`, o `quemAvisar` roda depois do push e da soltura da linha.
  - **O que trata hoje:** só a recusa do `comAMaquina` (trava não obtida, registro ilegível, andar sumido). Uma exceção escapa.
  - **Prova:** com `.processo/linhas.json` do outro andar ilegível, o encontro avançou a spec e soltou a linha, mas terminou em `SyntaxError`. O texto final se perdeu, inclusive o "O PUSH FALHOU" e o código 3.
  - **Por que não bloqueia:** o quadro é gravado por renomeação, então o caso é raro, e nada é desfeito.
  - **Sugestão:** capturar a exceção, trocá-la pelo mesmo "Não deu para ver se a outra spec tem tarefa pronta", e cobrir com teste.
- **"Arquivos previstos" incompleto.** Em `tasks/prd-specs-em-paralelo/2_task.md`, faltam `tools/processo/maquina.ts`, `maquina.test.ts` e `maquina.int.test.ts`, que a tarefa alterou. É essa tabela que a ferramenta usa para decidir quais tarefas correm juntas.

## test-engineer · 1ª rodada · REPROVADO · 2027-01-02 02:48:15 · `tasks/prd-specs-em-paralelo/2_task.md`

VEREDITO: REPROVADO

O código está certo nos dois pontos abaixo. O que falta é teste: inverti cada ordem numa cópia no scratchpad e os 180 testes de `prioridade*`, `maquina*` e `linhas*` continuaram verdes. A árvore não foi alterada.

**Cenários exigidos:** RF6.1 a 6.5, 6.13, 6.17 a 6.21, 6.24, 6.25; RF7.1 a 7.4; RF18.1 e 18.2; C1, C9, C10, C11; partes A e D. Das divergências, o momento do aviso e o aviso à seguinte.

**Cobertos:** todos têm o caso citado pelo nome, com asserção sobre o resultado, menos a segunda metade do RF6.18 (bloqueante 1).
- **Execução:** na árvore, passaram 157 testes de unidade (`prioridade`, `linhas`, `maquina`) e 20 de processo (`prioridade.int`, `maquina.int`).
- **Concorrência:** C1, C9, C10 e C11 usam processos separados, com a ordem forçada.
- **Proibições:** não há `.skip`, mock que esconda a regra nem IA.
- **Mutações:** as 17 linhas do `--faltando` batem com os motivos escritos.
- **Isolamento entre escolas:** não se aplica, porque não há dado de escola.
- **RF5.5 e C3:** a montagem mudou, e o que eles afirmam continua igual.

**Bloqueantes:**

1. **`tools/processo/linhas.ts:307`: a data gravada antes do quadro não tem teste (RF6.18, subtarefa 2.2, techspec §5.1).**
   - **O que está errado:** passei `registrarConstrucao` e `gravar()` para depois do `gravarLinha`, e nada ficou vermelho. O caso em `prioridade.test.ts:191` apaga o `linhas.json` depois de tudo gravado. Ele prova o estado "data sem quadro", e não que o `abrir` o produz. Com a ordem trocada, uma morte entre as duas gravações deixa quadro sem data, e a atual passa a valer como a mais nova.
   - **Correção exigida:** um caso em que a gravação do quadro falha no `abrir` e o registro já tem a `construcaoDesde`, com um bloco de mutação que troque a ordem. Uma montagem que funcionou: criar uma pasta em `.processo/linhas.json.<process.pid>.tmp` antes do `abrir`. Passou no código atual e ficou vermelha com a troca.

2. **`tools/processo/linhas.ts:649`: o aviso calculado depois de a linha se soltar não tem teste (techspec §5.1, "O aviso do encontro"; divergência 2).**
   - **O que está errado:** passei o `quemAvisar` para antes do `gravarLinha` que solta a linha, e nada ficou vermelho. Com as três linhas ocupadas, o encontro da atual deixa de citar a seguinte, que poderia levar a linha recém-solta. O RF6.21 só testa o encontro de `b` citando a atual, e esse aviso não depende das linhas livres.
   - **Correção exigida:** um caso em que `exemplo` tem a 2.0 na linha 1, uma correção na 2 e `segurar tudo`, e `b` tem a 2.0 na linha 3. O encontro da linha 1 deve citar `b tem tarefa pronta para partir (3.0)`. Inclua o bloco de mutação que inverte a ordem. Essa montagem também passou no código atual e ficou vermelha com a troca.

**Recomendações:**
- "Arquivos previstos" lista `linhas.test.ts` como alterado, e ele não mudou. Faltam `maquina.ts`, `maquina.test.ts` e `maquina.int.test.ts`, que mudaram. É dessa tabela que o item 4 tira as colisões.
- `prioridade.ts:119`: sem linha livre e sem tarefa pronta, `0 >= 0` monta o texto "tem a undefined.0 pronta". Hoje ele não chega à tela, porque só o `quemAvisar` passa por ali e descarta o texto. Vale tratar o caso antes que a 3.0 reaproveite a função.
- A ordem dos itens 4 e 5 (`prioridade.ts:130`) só é provada de lado, por "a tarefa em curso que o plano commitado não tem". Um bloco de mutação próprio a deixaria explícita.

Arquivos da sondagem:
- `tools/processo/sonda.test.ts`
- `/tmp/claude-1000/s/888804759237/scratchpad/test-engineer-r1/mutar.py`

## revisor-geral · 2ª rodada · APROVADO · 2027-01-02 03:08:19 · `tasks/prd-specs-em-paralelo/2_task.md`

VEREDITO: APROVADO

Escopo: respeitado. O diff desta rodada só trata as recomendações e os bloqueantes da 1ª rodada. Não invade a 3.0, a 7.0 nem a 11.0.

Aderência à Tech Spec: ok. O novo comportamento do aviso, quando a outra spec não pode ser lida, está na `techspec.md` §5.1. O texto ainda falta no `cenarios.md` (primeira recomendação).

Portão local: carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo).

Bloqueantes: nenhum. A 1ª rodada não exigiu correção minha.

Recomendações:
- **`cenarios.md` atrás da Tech Spec:** em `tasks/prd-specs-em-paralelo/cenarios.md:19`, a linha do `encontro` só prevê "Sem a trava M em 30 s". A `techspec.md` §5.1 e o `avisoDoEncontro` (`tools/processo/linhas.ts`) agora cobrem também a outra spec ilegível. Acrescente "ou sem conseguir ler a outra".
- **"Recomendações sem aplicar: nenhuma" não confere:** em `tasks/prd-specs-em-paralelo/2_task.md:596-598`. Duas recomendações minhas da 1ª rodada seguem abertas, sem motivo registrado. Aplique-as ou registre-as ali:
  - **Referência de linha velha:** `tasks/prd-specs-em-paralelo/3_task.md:16` ainda aponta para `linhas.ts:598` e `:662`, números anteriores à mudança do plano para `plano.ts`. Cite o nome da função.
  - **Aviso para spec sem linha aberta:** `quemAvisar`, em `tools/processo/prioridade.ts`, diz "tem tarefa pronta para partir" mesmo quando a spec ainda não abriu linha. Nesse caso o passo seguinte é o `abrir`, e não a `partida`. Diga isso na mensagem ou deixe o caso anotado para a 3.0.
- **Linha longa demais:** em `tools/processo/prioridade.ts`, na `recusaDaSeguinte`, o `if` junta a conta das linhas, um ternário e dois textos. Um bloco com dois `return` ficaria mais legível. Os blocos de mutação que citam essa linha mudariam junto.

## infra-guardian · 2ª rodada · APROVADO · 2027-01-02 03:08:54 · `tasks/prd-specs-em-paralelo/2_task.md`

VEREDITO: APROVADO
Caminho quente tocado: nenhum (ferramenta de processo em `tools/processo/`, sem `apps/` nem `packages/`)
Rate limit: ok (não se aplica, sem endpoint)
Fila e prioridade: ok (não há job do produto)
Concorrência: protegida. O `avisoDoEncontro` captura a exceção fora do `comAMaquina`, que solta a trava no `finally`. No `abrir`, a data e o quadro seguem gravados na mesma posse da trava. Rodei `prioridade`, `maquina` e `linhas`: passaram 162 testes de unidade e 20 de processo, com C1, C9, C10 e C11 entre eles.
Índice e paginação: ok (não se aplica, sem query)
Degradação de IA: não se aplica
Migration: não se aplica (o diff não muda o formato do `maquina.json`)
Métrica e alerta: ok (não se aplica)

Bloqueantes: nenhum

Recomendações: nenhuma nova. As duas da 1ª rodada foram aplicadas:
- **Aviso do encontro:** com o quadro da outra spec ilegível, o encontro mantém o código 3 e o texto "O PUSH FALHOU". Há caso em `tools/processo/prioridade.test.ts` e bloco de mutação declarado, que não executei.
- **"Arquivos previstos":** a tabela de `tasks/prd-specs-em-paralelo/2_task.md` agora traz `maquina.ts`, `maquina.test.ts` e `maquina.int.test.ts`.

## test-engineer · 2ª rodada · APROVADO · 2027-01-02 03:09:10 · `tasks/prd-specs-em-paralelo/2_task.md`

VEREDITO: APROVADO

Auditei só o diff desde a 1ª rodada e o que ele afeta. Rodei cinco arquivos de teste, todos verdes: os dois de prioridade (44 casos) e `linhas.test.ts`, `maquina.test.ts` e `maquina.int.test.ts` (138 casos). Não reapliquei as mutações nesta rodada. Conferi os blocos lendo o código, e a prova de execução é a do portão.

**Cenários exigidos:**
1. A data da construção fica gravada antes do quadro (RF6.18).
2. O aviso do encontro é calculado depois de a linha se soltar (techspec §5.1).
3. As cláusulas novas desta rodada têm teste e bloco de mutação: a falha de leitura da outra spec no aviso, a recusa sem tarefa pronta e a ordem entre os itens 4 e 5.

**Cobertos:**
- **Correção 1, feita.**
  - O caso é `prioridade.test.ts` › "o `abrir` que morre ao gravar o quadro já deixou a data no registro (RF6.18)". Ele faz a gravação do quadro falhar com `EISDIR` e afirma que não há quadro e que `construcaoDesde` está no registro.
  - O bloco que troca a ordem corresponde a `linhas.ts:307-309`. Com a troca, a exceção vem antes de `gravar()`, e o registro sai sem a spec. O vermelho é pelo motivo certo.
- **Correção 2, feita.**
  - O caso é `prioridade.test.ts` › "o aviso se calcula com a linha já solta…". Ele ocupa as três linhas e exige `b tem tarefa pronta para partir (3.0)`.
  - O bloco inverte `linhas.ts:647-649`. Com a troca há zero linhas livres, `recusaDaSeguinte` recusa e a citação some.
- **Falha ao ler a outra spec (`avisoDoEncontro`).** O caso do quadro ilegível exige o código 3, `O PUSH FALHOU`, a frase de que não deu para ver e a linha solta. O bloco é `throw erro`.
- **`Nenhuma linha está livre.`** O caso "a recusa não inventa tarefa" afirma o texto inteiro, e o bloco volta ao `undefined.0`.
- **Ordem entre os itens 4 e 5.** O caso monta os dois motivos ao mesmo tempo e afirma o texto do item 4. O bloco inverte a ordem.
- **Blocos que citavam linhas renomeadas** (`tarefasDe`, `primeira`, `semVer`): atualizados, e correspondem ao código atual.
- **Permissão e isolamento de escola:** não se aplicam, porque é ferramenta de processo, sem dado de escola. A concorrência (C1, C9, C10 e C11) não mudou nesta rodada.
- Não há `.skip`, `.only`, `.todo` nem `vi.mock` nos arquivos de teste de prioridade e de máquina.

**Bloqueantes:** nenhum.

**Recomendações:**
- O texto novo `Nenhuma linha está livre.` (`tools/processo/prioridade.ts:120`) não entrou na techspec §5.1, na parte D do `cenarios.md` nem na tabela "Divergências resolvidas". O diff desta rodada não mexe nesses trechos. Vale registrar, como foi feito com os outros textos que a parte D não trazia.
- A tabela "Testes que provam a regra" não tem linha para três casos novos: o aviso com a linha já solta, o quadro ilegível da outra e a ordem entre os itens 4 e 5. Eles só aparecem na seção "Mutações". O primeiro caberia na linha da RF6.21.

Arquivos relevantes:
- tools/processo/linhas.ts
- tools/processo/prioridade.ts
- tools/processo/prioridade.test.ts
- tasks/prd-specs-em-paralelo/2_task.md
