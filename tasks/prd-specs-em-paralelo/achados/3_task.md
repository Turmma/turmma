# Achados das revisões — `tasks/prd-specs-em-paralelo/3_task.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## tenancy-guardian · 1ª rodada · APROVADO · 2027-01-02 04:30:09 · `tasks/prd-specs-em-paralelo/3_task.md`

VEREDITO: APROVADO

Tabelas verificadas: nenhuma. O diff não toca `apps/`, `packages/`, migration nem schema (itens 1, 2 e 6 não se aplicam).

Queries verificadas: nenhuma. `espera.ts`, `tempo.ts`, `linhas.ts`, `maquina.ts`, `prioridade.ts` e `quadro.ts` não abrem banco nem importam `packages/core`. Não há endpoint, repository, `@Unscoped()` nem consulta da camada rede (itens 2, 3, 5, 7 e 8 não se aplicam). O registro `linhas.jsonl` leva só número de tarefa, slug e motivo de lista fechada, sem dado de escola.

Também conferi se a mudança em `conferirEntrega` abre caminho para código sem revisão de tenancy. Não abre: o `rev-list` percorre todos os commits que a base não tem, inclusive os trazidos por merge. Cada commit com código segue cobrado pela marca e pela linha `Revisões:`. Do merge, cobra-se só o que ele resolveu.

Teste de isolamento: ausente, e não exigível. A tarefa não cria módulo de domínio nem acesso a dado de escola.

Bloqueantes: nenhum

Recomendações:
- `tools/processo/espera.ts`, `soltarAvulsa`: remove a `avulsa.json`, mas deixa `.processo/ambiente` com o número da linha solta. Se alguém rodar teste nesse andar depois, usa o mesmo ambiente de quem recebeu a linha. Não é vazamento entre escolas, e a avaliação cabe ao `infra-guardian`.

Auditoria feita por leitura do diff; não executei os testes.

## privacy-guardian · 1ª rodada · APROVADO · 2027-01-02 04:30:16 · `tasks/prd-specs-em-paralelo/3_task.md`

VEREDITO: APROVADO

Auditei por leitura do diff, dos arquivos novos e de `tempo.test.ts`. Não executei a suíte nem sondas próprias.

**Campos pessoais tocados:** nenhum. A tarefa só mexe em ferramenta de processo (`tools/processo/`) e em textos de agentes e skills. Não toca tabela, migration, rota, DTO, storage nem tela.
- O `linhas.jsonl` e o `avulsa.json` guardam número de linha e de tarefa, slug de correção, data e motivo de lista fechada.
- A `espera` guarda também o nome de função do terminal ("Orquestrador").

**Fora da tabela de dados do docs/lgpd.md:** nada a incluir, porque não há dado de titular.

**Autorização por objeto:** ok, não se aplica. Não há rota nem consulta ao banco.

**Logs:** limpos.
- O texto livre do `segurar` vira categoria antes de ir para o registro (`tools/processo/tempo.ts:50`, `:57`). `tempo.test.ts` prova isso ao conferir que o motivo digitado não aparece no arquivo.
- A retenção de 90 dias é aplicada a cada gravação (`tools/processo/tempo.ts:64-65`) e tem teste na borda, com 90 e 91 dias.
- Os registros não entram no repositório público: o `linhas.jsonl` fica na pasta comum do git e o `.processo/` está no `.gitignore:26`.

**Auditoria:** não exigida. Não há leitura de dado de aluno, exportação, nota, permissão nem aprovação de saída de IA.

**Envio externo:** nenhum novo. A saída do `tempo`, que a retro cola no `retro.md` público, só tem minutos, motivos de lista fechada e o nome da funcionalidade.

**Seed/fixture:** sintético. Usa specs fictícias e o e-mail `teste@exemplo.invalid`.

**Pergunta de fechamento:** a tarefa não muda a resposta, porque não guarda nem envia nada sobre aluno.

**Bloqueantes:** nenhum

**Recomendações:**
- `.claude/skills/retro/SKILL.md`, seção "Você corre ao lado da spec seguinte": a retro passa a registrar a pergunta com `maquina.ts parada`, que a publica no status do térreo. A restrição "não leva dado de pessoa nem segredo" só está no comentário de `tools/processo/maquina.ts:9`. Vale repeti-la em meia frase na skill, que é o que o agente lê.

## revisor-geral · 1ª rodada · APROVADO · 2027-01-02 04:31:29 · `tasks/prd-specs-em-paralelo/3_task.md`

VEREDITO: APROVADO

Escopo: respeitado. As oito subtarefas foram feitas. O `arquiteto.md`, a lista, o pouso e o passo 10 ficaram para as tarefas 4.0, 7.0 e 11.0, como o documento diz.

Aderência à Tech Spec: ok. As divergências declaradas estão na `techspec.md` (§3, §5.1, §5.5) ou no `cenarios.md` (partes A, B e D). Sobra só a linha C1 desatualizada, listada abaixo.

Portão local: carimbo válido ("portão local válido para o código atual (typecheck, lint, segredo, dependencias, unidade, alvo)").

Bloqueantes: nenhum.

Recomendações:
1. **Entrada velha na espera depois de uma morte no meio da partida.** Os pontos são `tools/processo/linhas.ts` (`gravarPartida`) e `tools/processo/espera.ts` (`naFila`, `avulsa`).
   - Se o processo morre entre gravar a linha e sair da fila, a entrada só deixa de contar enquanto a correção tem linha. Depois do `encontro` ou do `--soltar`, ela volta a contar e segura tarefa nova até alguém rodar `--desistir`.
   - O comentário do topo de `espera.ts` e o `cenarios.md` ("não trava ninguém") prometem mais do que isso.
   - Sugestão: tirar a correção da espera também no `encontro`, no `abandonar` e no `--soltar`.
2. **`--desistir` com slug repetido** (`espera.ts`, `desistir`). Ele filtra só pelo slug. Se uma avulsa e uma correção de spec têm o mesmo slug, caso que `espera.test.ts` trata como duas entradas, as duas saem da fila sem aviso. A saída deveria ao menos dizer de quem era cada entrada retirada.
3. **`ondeAbrir` ignora a linha já aberta e ociosa** (`linhas.ts`). Com a linha 1 ocupada, a 2 aberta e livre e a 3 nunca aberta, pedir a 1 manda abrir a 3, com `npm ci`, quando bastava a 2. Se só a 2 está livre, a recusa não diz qual usar.
4. **Falta pontuação na mesma recusa.** "o encontro dela vem antes A linha 3 está livre" sai sem ponto. A frase está assim no `cenarios.md`, parte D, e no teste.
5. **`--descontar` repetido** (`tempo.ts`, `executarTempo`). O `parseArgs` fica só com o último valor e ignora os outros calado. Uma spec de vários dias tem mais de uma noite desligada, e a retro sairia com a conta errada. Aceitar vários intervalos ou recusar a repetição.
6. **Motivo da linha parada por causa da outra spec** (`tempo.ts`, `fotografia`). A foto só olha o plano da própria spec. A tarefa recusada pelos itens 4 ou 5, ou pela espera, aparece como "tarefa pronta sem partir", e a retro pode ler isso como demora do Orquestrador. Vale um motivo próprio, ou uma nota na §5.5.
7. **`avulsa --soltar` e `abandonar` não avisam quem está na espera.** Só o `encontro` chama `avisoDaEspera`. Uma linha solta por esses dois comandos pode ficar parada até alguém abrir o quadro.
8. **Linha C1 do `cenarios.md` desatualizada.** Ela ainda diz que a perdedora "é recusada com o motivo", mas a correção de `a` que perde agora entra na espera. O teste e a tabela de divergências já dizem isso.

## infra-guardian · 1ª rodada · APROVADO · 2027-01-02 04:32:33 · `tasks/prd-specs-em-paralelo/3_task.md`

VEREDITO: APROVADO
Caminho quente tocado: nenhum (só ferramenta de processo em `tools/processo/` e textos em `.claude/`; nada em `apps/`, `packages/` ou `infra/`)
Rate limit: ok (não se aplica, nenhuma rota)
Fila e prioridade: ok (nenhum job BullMQ; a espera por linha é por ordem de chegada, à frente de tarefa nova)
Concorrência: protegida. `avulsa`, `--soltar`, `--desistir`, `abrir` e `partida` conferem e gravam numa posse só da trava da máquina. A ordem é sempre quadro e depois máquina, sem inversão. A verificação longa do encontro não segura a trava da máquina. C2 e C4 rodam em processos separados, nas duas ordens.
Índice e paginação: ok (não se aplica, nenhuma query; `linhas.jsonl` tem poda de 90 dias sob a trava)
Degradação de IA: não se aplica
Migration: não se aplica
Métrica e alerta: ok (não se aplica)

Rodei dez arquivos de teste e todos passaram (278 testes):
- **Unidade:** `espera`, `tempo`, `prioridade`, `maquina`, `linhas`, `catraca` e `textos-dos-papeis`.
- **Processo:** `espera.int`, `prioridade.int` e `maquina.int`.

Não rodei a suíte inteira, o lint, o typecheck nem as mutações. Nenhum teste lido chama provedor pago.

Bloqueantes: nenhum

Recomendações (as quatro saem da leitura do código, sem sonda que as reproduza):
- **Impasse se a spec atual mudar com correção na fila** (`tools/processo/linhas.ts`, `partirComAMaquina`).
  - Uma correção entra na espera quando a spec dela é a atual, ou quando nenhuma constrói. Se outra spec vira a atual depois, a correção continua em 1º, mas passa a obedecer ao item 5.
  - Com uma linha livre e tarefa pronta na nova atual, a correção é recusada pela tarefa, e a tarefa é recusada pela espera. A linha fica parada até alguém rodar `avulsa --desistir`.
  - É raro e tem saída manual. Sugestão: não aplicar o item 5 à correção que já está na fila, com um caso de teste.
- **`tempo` com registro ilegível** (`tools/processo/tempo.ts`, `lerEventos`). Uma linha corrompida no `linhas.jsonl` faz `linhas.ts tempo` sair com stack trace, e todo `anotar` seguinte perde o evento (com aviso). Sugestão: devolver recusa curta com o caminho do arquivo.
- **`avulsa --soltar` e `abandonar` não dizem quem avisar.** Só o `encontro` chama `avisoDaEspera`. Quem está em 1º na fila não fica sabendo da linha solta por esses dois comandos, e ela pode ficar parada.
- **`--desistir <slug>` tira todas as entradas do mesmo slug** (`tools/processo/espera.ts`, `desistir`). A fila trata a avulsa e a da spec como entradas distintas, mas a desistência remove as duas. Sugestão: dizer na saída o que saiu, com a dona.

## test-engineer · 1ª rodada · REPROVADO · 2027-01-02 04:38:58 · `tasks/prd-specs-em-paralelo/3_task.md`

VEREDITO: REPROVADO

**Cenários exigidos:** RF6.6 a 6.12, 6.14 a 6.16, 6.20, 6.22, 6.23; RF8.1, 8.2; RF10.6, 10.17; RF16.1 a 16.4; RF17.8; RF18.1; partes A, D e E; C2 e C4. Não há dado de escola nem de pessoa, então isolamento entre escolas não se aplica. O equivalente aqui é spec contra spec e avulsa, e está coberto.

**Cobertos:**
- Cada linha da tabela tem teste com asserção sobre resultado (texto por inteiro, código, fila gravada).
- C2 e C4 rodam em processos separados, com a ordem forçada pela trava, nas duas ordens.
- Não há `.skip`, mock que esconda a regra nem chamada a IA.
- Rodei os quatro arquivos novos (78 casos), os vizinhos (288) e `tools/ci/conferir-entregas.test.ts` (59): tudo verde.
- RF16.3 e RF8.2 estão cobertos só em parte, e o item 5 no `abrir` (divergência da §5.1) está sem prova. Ver os bloqueantes.

**Como provei os bloqueantes:** apliquei as mutações numa cópia da árvore no scratchpad, sem tocar no repositório. A cópia sem mutação passa. Em cada item abaixo a cláusula saiu e os testes rodados continuaram verdes. Nenhuma delas tem bloco nem motivo na seção "Mutações", e o `--faltando` não as aponta.

**Bloqueantes:**

1. **`tools/processo/tempo.ts:119`: o recorte do `--descontar` não tem prova (RF16.3).**
   - **O que está errado:** sobrevivem três mutações: tirar o `Math.max(0, …)`, trocar `Math.min(fim, desconto[1])` por `desconto[1]` e trocar `Math.max(cursor, desconto[0])` por `desconto[0]`. O único caso põe o desconto inteiro dentro de um só intervalo entre eventos. No uso real (máquina desligada à noite, com vários eventos), sem o `max(0)` cada intervalo fora do desconto ganharia minutos, e a retro leria número falso.
   - **Correção exigida:** em `tempo.test.ts`, casos com três ou mais eventos: desconto que começa num intervalo e termina em outro, e intervalos inteiros antes e depois dele. Afirmar os minutos por linha. Um bloco de mutação para cada um dos três termos.

2. **`tools/processo/prioridade.ts:155`: o `Math.max(0, …)` de `vagas` não tem prova (RF8.2).**
   - **O que está errado:** com a conta negativa, `partidas.slice(0, vagas)` em `linhas.ts` vira `slice(0, -1)` e lista tarefa que a partida recusa. Exemplo: duas linhas livres, ociosas na spec, duas tarefas prontas e três correções na espera.
   - **Correção exigida:** caso em `espera.test.ts` com mais gente na espera (ou espera mais prontas da atual) do que linhas livres, e ao menos duas ociosas com duas prontas. Afirmar que não há "Partem agora" nem "Sem linha". Mais o bloco.

3. **`tools/processo/prioridade.ts:169`: o `.filter((tarefa) => !tarefa.feita)` da marca não tem prova (RF8.1).**
   - **O que está errado:** o teste "a marca é só da outra spec, na tarefa pendente…" promete "pendente", mas a única tarefa concluída de `b` (a 1.0) não tem documento nem arquivo previsto. Trocado por `true`, tudo passa.
   - **Correção exigida:** nesse teste, uma tarefa concluída de `b` que preveja `apps/web/a.ts`, afirmando que ela não entra na marca. Mais o bloco.

4. **`tools/processo/linhas.ts:320`: o `frente.length` passado a `recusaPelaPrioridade` no `abrir` não tem prova.**
   - **O que está errado:** é a divergência registrada ("o item 5 desconta as linhas que são de quem está na `espera`"). Só a `partida` a prova. Sem o argumento no `abrir`, `espera.test.ts`, `espera.int.test.ts` e `prioridade.test.ts` ficam verdes, e a seguinte abriria a linha que é da tarefa pronta da atual.
   - **Correção exigida:** caso em que `b` roda o `abrir` com duas linhas livres, uma correção na espera e uma tarefa pronta da atual. Afirmar a recusa `exemplo é a atual e tem a 2.0 pronta para esta linha.` e que, após o `--desistir`, o `abrir` passa. Mais o bloco.

**Recomendações:**
- `tools/processo/linhas.ts:877`: tirar o `quadro.segurando` do `distribuir` também deixa verdes os seis arquivos que rodei. O comportamento já existia, mas a linha foi reescrita. Vale um caso com tudo segurado e nada em curso, afirmando "NENHUMA TAREFA LIBERADA".
- Estas cláusulas ficam vermelhas quando mutadas, mas não têm bloco. Vale declará-los:
  - o filtro `livres.includes(numero)` das ociosas;
  - o `- reservadas` e o `- prontas.length` de `vagas`;
  - o `vagas - partem.length`;
  - o `.slice` de `avisoDaEspera`;
  - o `Math.min(…, ate)` de `somar`.
- "Como testar" cita `conferir-entregas.test.ts` sem o caminho. Ele fica em `tools/ci/`, e não em `tools/processo/`.
- RF18.1 pede os casos de hoje "com e sem `MAESTRI_TERMINAL_ID`". A tabela não diz onde isso se prova, e eu rodei só no meu ambiente.

Arquivos relevantes:
- `tools/processo/tempo.ts`
- `tools/processo/prioridade.ts`
- `tools/processo/linhas.ts`
- `tools/processo/tempo.test.ts`
- `tools/processo/espera.test.ts`
- `tasks/prd-specs-em-paralelo/3_task.md`
- Sondas, para repetir: `/tmp/claude-1000/s/849976152689/scratchpad/test-engineer-r1/sondas.mjs` (o filtro no fim do laço hoje só roda três; tire-o para rodar todas)

## tenancy-guardian · 2ª rodada · APROVADO · 2027-01-02 05:09:30 · `tasks/prd-specs-em-paralelo/3_task.md`

VEREDITO: APROVADO

**Tabelas verificadas:** nenhuma. O diff desta rodada só toca `tools/processo/`, a skill `retro`, o `TODO.md` e os documentos da spec. Não há mudança em `apps/`, `packages/` nem `e2e/`, nem migration ou schema (itens 1, 2 e 6 não se aplicam).

**Queries verificadas:** nenhuma. Não há acesso a banco, endpoint, repository, `@Unscoped()` nem consulta da camada rede (itens 2, 3, 5, 7 e 8 não se aplicam). O que mudou no estado local é só processo:
- `sairDaEspera` filtra por `dona` e `slug`, então `encontro`, `abandonar` e `--soltar` não tiram da fila a entrada de outra spec com o mesmo slug.
- O `--desistir` continua tirando todas as entradas do slug, e agora diz de quem era cada uma.
- O `conferirEntrega` não mudou desde a 1ª rodada, e a conclusão de lá continua valendo.

**Teste de isolamento:** ausente, e não exigível. A tarefa não cria módulo de domínio nem acesso a dado de escola.

**Correções exigidas na rodada anterior:** nenhuma.

**Bloqueantes:** nenhum

**Recomendações:** nenhuma nova. A da 1ª rodada (`.processo/ambiente` que fica depois do `avulsa --soltar`) foi recusada com motivo escrito em `3_task.md`. Não é assunto de isolamento entre escolas e não a reabro; não conferi o motivo no `tools/ci/compose.ts`.

Auditoria feita por leitura do diff; não executei testes nem mutações.

## infra-guardian · 2ª rodada · APROVADO · 2027-01-02 05:09:54 · `tasks/prd-specs-em-paralelo/3_task.md`

VEREDITO: APROVADO
Caminho quente tocado: nenhum (só ferramenta de processo em `tools/processo`, textos de skill e de agente, e documentos)
Rate limit: ok (não se aplica, nenhum endpoint)
Fila e prioridade: ok (fila de jobs não tocada; na fila de correções, quem já espera não obedece mais ao item 5 no `abrir` e na `partida`, e o impasse que apontei na 1ª rodada está resolvido)
Concorrência: protegida (as saídas da espera leem e gravam sob a trava da máquina, e a ordem quadro e depois máquina se mantém)
Índice e paginação: ok (não se aplica, nenhuma query)
Degradação de IA: não se aplica
Migration: não se aplica
Métrica e alerta: ok (não se aplica)

Teste: rodei `espera.test.ts`, `espera.int.test.ts`, `tempo.test.ts`, `prioridade.test.ts` e `prioridade.int.test.ts`, com 109 casos verdes. C2 e C4 cobrem as corridas da espera. Nenhum chama provedor pago. Não rodei o portão nem reapliquei as mutações.

Bloqueantes: nenhum

Recomendações:
- **Aviso incompleto no `abandonar`:** em `tools/processo/linhas.ts:530-534`, sem a trava da máquina em 30 s, a entrada velha da correção continua na `espera`. O aviso só diz que o registro de tempo se perdeu. Como a linha já se soltou, a entrada volta a contar na fila. O `encontro` tem o mesmo limite. O aviso poderia citar `avulsa --desistir <slug>` quando a linha era de correção.
- **Gravação sem necessidade:** em `linhas.ts:521-524`, `tirarDaFila` regrava o `maquina.json` mesmo sem correção a tirar (`segurar`, `soltar`, `fechar`, linha de tarefa). Além disso, no `comRegistro`, uma falha de escrita ali vira exceção depois de o quadro já ter mudado, porque só o `encontro` tem `try/catch`. Gravar apenas quando `correcao !== null` reduz os dois casos.

## revisor-geral · 2ª rodada · APROVADO · 2027-01-02 05:10:11 · `tasks/prd-specs-em-paralelo/3_task.md`

VEREDITO: APROVADO

Escopo: respeitado. As mudanças desta rodada respondem só a achados da 1ª rodada, e nada invade a 4.0, a 7.0 ou a 11.0.

Aderência à Tech Spec: ok. As três divergências novas estão onde o `3_task.md` diz:
- A correção que já está na espera não obedece ao item 5: `techspec.md` §5.1 e `cenarios.md`, parte A.
- A correção sai da espera quando deixa a linha: `techspec.md` §5.1 e `cenarios.md`, parte A e "Registro e espera".
- O `--descontar` repetido e o `linhas.jsonl` ilegível são recusa: `cenarios.md`, parte D.

Portão local: carimbo válido ("portão local válido para o código atual (typecheck, lint, segredo, dependencias, unidade, alvo)").

Bloqueantes: nenhum.

A 1ª rodada não exigiu correção minha. Das oito recomendações que fiz, seis foram aplicadas; a 6 entrou como nota na `techspec.md` §5.5. A do `ondeAbrir` e a do aviso no `--soltar` e no `abandonar` foram para o `TODO.md`, com motivo. Auditei por leitura do diff e do código que ele afeta; não executei testes nem mutações.

Recomendações:
1. **Aviso incompleto quando a trava da máquina não sai.** Em `tools/processo/linhas.ts`, `comRegistro` e `avisoDoEncontro` agora também tiram a correção da espera. Sem a trava, a mensagem só diz que o registro de tempo se perdeu. A entrada que uma morte deixou continua na fila e volta a contar, sem ninguém saber. Basta o aviso citar `avulsa --desistir <slug>` quando a linha era de correção.
2. **Comentário desatualizado.** O de `comRegistro`, em `linhas.ts`, ainda diz que a trava da máquina é "só para o registro". Ela agora também muda a espera.
3. **Referência solta no `3_task.md`.** Em "Recomendações sem aplicar", "o item 9 acaba com a conta errada calada" cita um item 9 que não existe no documento. Trocar por "a recusa da repetição".
4. **Tabela da parte A do `cenarios.md`.** A linha do `tempo` lista como recusas só "nenhum registro; intervalo que não se lê". Faltam o `--descontar` repetido e o registro ilegível, que hoje só aparecem na parte D.

Arquivos citados:
- `tools/processo/linhas.ts`
- `tasks/prd-specs-em-paralelo/3_task.md`
- `tasks/prd-specs-em-paralelo/cenarios.md`
- `tasks/prd-specs-em-paralelo/techspec.md`
- `TODO.md`

## test-engineer · 2ª rodada · APROVADO · 2027-01-02 05:10:47 · `tasks/prd-specs-em-paralelo/3_task.md`

VEREDITO: APROVADO

**Cenários exigidos:** as quatro correções da 1ª rodada, mais as regras novas que o diff trouxe:
- a correção que já espera escapa do item 5;
- a entrada deixada por uma morte sai com a linha;
- `--descontar` repetido é recusado;
- `linhas.jsonl` ilegível é recusado;
- `--desistir` diz de quem era cada entrada.

O isolamento entre escolas não se aplica, porque a tarefa não toca dado de escola.

**Cobertos:** conferi as quatro correções termo a termo, por leitura e cálculo dos casos, sem reaplicar as mutações.
1. **`--descontar` (RF16.3): feita.** O caso usa quatro eventos e um desconto de 10:30 a 10:50, que cruza dois intervalos e deixa um inteiro antes e outro depois. Ele afirma os minutos das três linhas. Cada um dos três termos mutados muda um desses números, e cada um tem bloco.
2. **`Math.max(0, …)` de `vagas` (RF8.2): feita.** O caso tem duas linhas livres e ociosas, duas tarefas prontas e três correções na fila. Sem o `max`, `slice(0, -1)` listaria uma tarefa. O bloco exige a falha na asserção certa.
3. **Filtro `!tarefa.feita` da marca (RF8.1): feita.** A 1.0 de `b`, concluída, agora prevê `apps/web/a.ts`. A lista afirmada por inteiro só tem a 2.0. Tem bloco.
4. **`frente.length` no `abrir` (RF6.20): feita.** Com o desconto a conta é 1 >= 1 e o `abrir` recusa. Sem ele seria 1 >= 2 e passaria. O teste afirma o texto exato e a abertura depois do `--desistir`. Tem bloco.

**Regras novas:**
- A isenção do item 5 tem prova no `abrir` e na `partida`. Há também o caso negativo, com outra correção da mesma spec e com o slug de uma avulsa na fila.
- A saída da espera tem prova no `abandonar`, no `--soltar` e no `encontro`, lendo a fila gravada.
- As cláusulas que a 1ª rodada recomendou declarar ganharam bloco, e o caso "tudo segurado" existe.

**O que rodei:**
- Os seis arquivos de unidade da tarefa: 232 casos, todos verdes.
- `espera.int.test.ts` e `prioridade.int.test.ts`: 23 casos, todos verdes.
- `mutacoes.ts --faltando`: 3 linhas, as mesmas que o documento declara.

No diff desta rodada não há `.skip`, mock que esconda a regra nem chamada a IA.

**Bloqueantes:** nenhum

**Recomendações:**
- `tools/processo/espera.test.ts:504`: o nome "o quadro não diz que nada parte" se lê ao contrário do que o caso afirma. Sugestão: "o quadro não lista tarefa nenhuma para partir". A linha RF8.2 da tabela e o bloco citam só o começo do nome, que pode ficar.
- `tools/processo/espera.ts`, `soltarAvulsa`: o `gravar()` novo não tem bloco só dele. O teste já o prova, porque lê a fila gravada depois do `--soltar`. Vale declarar o bloco, como foi feito para o de `tirarDaFila`.

Arquivos relevantes:
- `tools/processo/espera.test.ts`
- `tools/processo/espera.ts`
- `tools/processo/tempo.test.ts`
- `tasks/prd-specs-em-paralelo/3_task.md`
