# Achados das revisões — `tasks/prd-atencao-na-turma/2_task.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## privacy-guardian · 1ª rodada · APROVADO · 2026-12-04 16:21:09 · `tasks/prd-atencao-na-turma/2_task.md`

VEREDITO: APROVADO

Campos pessoais tocados: nenhum. A tarefa move `envioDaTentativa` e `venceu` de `apps/api/src/atividade/minha-atividade/minha-atividade.service.ts` para `packages/core/src/atividade/envio-da-tentativa.ts` com o mesmo corpo. As duas funções são puras. Recebem `enviadaEm`, `envio`, `agora`, o estado da aplicação e o limite, e não recebem nada que identifique o aluno. O tipo de entrada, `TentativaDoEnvio`, tem só esses três campos, menos do que o `Pick<TentativaLida, ...>` anterior trazia.

Fora da tabela de dados do docs/lgpd.md: nada. Não há migration, coluna nem campo novo.

Autorização por objeto: ok. Nenhuma rota é nova ou alterada, e o serviço do aluno só trocou a cópia local pela importação do `@educa/core`. A saída da tela do aluno não muda: o `papel` continua sem hora, como pede a §7b.

Logs: limpos. As funções e a guarda não registram nada em log.

Auditoria: não se aplica. A tarefa não lê dado de aluno por coordenação ou rede, não exporta, não altera nota nem permissão e não aprova saída de IA.

Envio externo: nenhum. A tarefa não envolve IA nem `ExecucaoAgente`.

Seed/fixture: sintético. O teste de unidade usa só datas fixas. As fixtures em `tools/guardas/__fixtures__/envio-da-tentativa-unico/` são formas sintáticas da função (declaração, arrow, método, `#privado`, propriedade) e não têm nome, matrícula nem conteúdo.

Bloqueantes: nenhum.

Recomendações:
- A guarda `tools/guardas/envio-da-tentativa-unico.ts` já declara que não pega uma cópia com outro nome. Quando 3.0 e 4.0 (atenção e ficha) passarem a usar a função, vale olhar na revisão se nenhum dos dois volta a calcular "enviou" por conta própria. A preocupação aqui é de dado, não de forma: uma cópia divergente pode mostrar ao professor algo diferente do que o aluno vê.
- A linha 140 do serviço do aluno ainda chama `venceu(lida.limiteBaseEm, lida.agora)` com o limite base e não com o efetivo. Isso já era assim antes e não foi mexido nesta tarefa, e não envolve dado pessoal. Fica registrado para o `infra-guardian` e o `conformidade-reviewer` (relógio da prova, regra 80, item 6).

Pergunta de fechamento: esta tarefa não muda o que o sistema guarda sobre o aluno nem para onde isso é enviado. A resposta à secretaria continua sendo a do arquivo do titular, que a tarefa não alterou.

## conformidade-reviewer · 1ª rodada · APROVADO · 2026-12-04 16:21:09 · `tasks/prd-atencao-na-turma/2_task.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum nesta tarefa. `envioDaTentativa` e `venceu` são funções puras que não leem nem gravam nada. O serviço do aluno só trocou de onde vem a função. Todos com autor humano? Sim, por vacuidade, porque nenhum caminho foi criado nem alterado.
Decisão autônoma sobre aluno: ausente. A função diz se a tentativa conta como enviada, e como (`aluno`, `limite`, `encerramento`, `papel`), com o mesmo corpo de antes. Isso é um fato sobre a entrega, não aprovação, reprovação nem encaminhamento. Nenhuma IA participa.
Aprovação registrada: ok. A tarefa não tem saída de IA.
Supervisão do tutor: ok. O tutor não é tocado, e a tarefa não mede navegação, tempo ocioso nem comportamento. A regra de "vencida sem envio conta como enviada" é a mesma, e `limiteDaTentativa` com a queda da API continua onde estava (regra 80, item 6).
Autonomia declarada e visível: sim. Nenhum agente foi criado ou alterado.

Bloqueantes: nenhum.

O que conferi:
- **Corpo igual ao que foi apagado.** O corpo em `packages/core/src/atividade/envio-da-tentativa.ts:22-28` é idêntico, linha a linha, ao removido de `minha-atividade.service.ts`. `venceu` (linha 11) continua com `>`.
- **Tipos equivalentes.** O tipo do estado passou de `MinhaAtividadeLida['estado']` para `EstadoDeAtividadeAplicada`. São o mesmo tipo: o repository declara `estado: EstadoDeAtividadeAplicada` em `apps/api/src/atividade/minha-atividade/minha-atividade.repository.ts:33,59,82`.
- **Nada muda para o aluno.** As chamadas do serviço continuam as mesmas (linhas 140, 151, 159, 278, 299, 317 e 344), agora importando do `@educa/core`.
- **Nada da D55 e da regra 70 item 2a.** A tarefa não toca discursiva nem redação, e não cria campo de nota ou conceito. As fixtures da guarda ficam em `tools/guardas/__fixtures__/` e não carregam dado pessoal nem nota.
- **Nada da D45 e da regra 70 item 8.** A tarefa não tem métrica de professor nem tela.

Recomendações:
- A unificação serve para a 3.0 e a 4.0 ("Precisa de atenção" e a ficha) dizerem "enviou" igual à tela do aluno. Na auditoria dessas tarefas, vale conferir que `envio = 'limite'` e `envio = 'encerramento'` aparecem para o professor como um fato da entrega. Não podem virar sinal de comportamento do aluno nem ser somados por aluno (regra 70 item 7; D88).
- O docblock cita `registrarVencidas` como quem grava a vencida de verdade. Se essa rotina mudar de nome, o comentário fica para trás em silêncio, porque nenhuma guarda o confere. Fica para a retro.

## infra-guardian · 1ª rodada · APROVADO · 2026-12-04 16:21:18 · `tasks/prd-atencao-na-turma/2_task.md`

VEREDITO: APROVADO
Caminho quente tocado: prova (só a origem da função muda; nenhuma consulta, rota ou gravação mudou)
Rate limit: ok (nenhuma rota nova nem alterada)
Fila e prioridade: ok (nenhum job)
Concorrência: protegida (função pura, não lê nem grava nada; as gravações da prova em `minha-atividade.service.ts:299/317/344` continuam iguais e em transação)
Índice e paginação: ok (nenhuma consulta nova)
Degradação de IA: não se aplica
Migration: não se aplica
Métrica e alerta: ok (nenhum código novo de I/O no caminho quente; a medição atual da tela do aluno continua valendo)
Bloqueantes: nenhum

Recomendações:
- `apps/api/src/atividade/minha-atividade/minha-atividade.service.ts:49` e `:75`: o parâmetro `venceu: boolean` tem o mesmo nome da função `venceu` que agora vem do `@educa/core` na linha 1. Hoje não quebra, porque essas funções não chamam `venceu()`, mas uma edição futura dentro delas pegaria o booleano no lugar da função. Vale renomear para `vencida`.
- `apps/api/src/atividade/minha-atividade/minha-atividade.service.ts:140`: a pré-filtragem chama `venceu(lida.limiteBaseEm, ...)` com o limite base. A regra é a mesma de antes e está fora do escopo desta tarefa. Fica registrado para a 4.0: a atenção deve chamar `venceu` sempre com o limite efetivo de `limiteDaTentativa`, nunca com o base.

O que rodei:
- Os testes de unidade (`envio-da-tentativa.test.ts` e `envio-da-tentativa-unico.test.ts`) passaram: 37 testes.
- A checagem de tipos de `apps/api` não deu erro.
- Não rodei os testes de integração (`prova-online-aluno.int.test.ts` e `extensao.int.test.ts`). A tarefa os cita como prova de que a tela do aluno não mudou. O corpo da função é idêntico ao anterior, e `MinhaAtividadeLida['estado']` tem o mesmo tipo que `EstadoDeAtividadeAplicada`.

## revisor-geral · 1ª rodada · APROVADO · 2026-12-04 16:21:36 · `tasks/prd-atencao-na-turma/2_task.md`

VEREDITO: APROVADO

Escopo: respeitado. As quatro subtarefas estão feitas. A tarefa não adianta nada da 3.0 nem da 4.0: o `core` só exporta `envioDaTentativa`, `venceu` e `TentativaDoEnvio`, e a função ainda não é usada fora da tela do aluno. Três arquivos não estavam previstos, e os três estão registrados na tabela de divergências da tarefa: a regra da guarda em arquivo próprio, as fixtures e a linha no `docs/guia-do-desenvolvedor.md`.

Aderência à Tech Spec: ok.
- A função saiu de `atencao.ts` e foi para `envio-da-tentativa.ts`. A mudança está na §2 da `techspec.md` (linha 24) e no `cenarios.md` §1 (linhas 75 a 80). Não foi decidida em silêncio.
- O corpo da função é igual ao original nas quatro cláusulas e no retorno final.
- O tipo do estado passou de `MinhaAtividadeLida['estado']` para `EstadoDeAtividadeAplicada`, do `shared`. É o mesmo tipo: o repository já o declara em `minha-atividade.repository.ts:33`.
- O docblock só mudou nas referências, e a autoconferência explica a troca no item 7.
- Os quatro casos da §5, passo 3, estão preservados: papel, enviada, encerrada e limite efetivo vencido.

Portão local: carimbo válido (typecheck, lint, segredo, dependências, unidade, alvo).

Bloqueantes: nenhum.

Recomendações:
1. `tools/guardas/envio-da-tentativa-unico.ts:66`: o comentário de `DO_CORE` é difícil de entender. Ele cita `guardas/tabela-so-no-repository`, uma guarda de tabelas, para justificar uma expressão regular de import. Basta dizer que a expressão casa o pacote exato e recusa os subcaminhos.
2. `apps/api/src/atividade/minha-atividade/minha-atividade.service.ts:49` e `:75`: o parâmetro `venceu: boolean` de `situacao` e de `paraATela` agora tem o mesmo nome da função importada do `core`. Antes ele repetia o nome de uma função local, então o problema não é novo, mas renomear (por exemplo, `vencida`) evita confundir quem lê.
3. `tasks/prd-atencao-na-turma/cenarios.md:34` ainda cita `tools/guardas/camadas.test.ts` como precedente. A tarefa seguiu `executor-so-na-bancada.test.ts`. Vale alinhar o texto.
4. `packages/core/src/atividade/envio-da-tentativa.test.ts:36`: o caso que passa `limiteBaseEm` no objeto é só documental. A assinatura `TentativaDoEnvio` não alcança esse campo, então quem distingue o limite efetivo do limite base é o valor diferente dos dois. Não é defeito, mas o nome do teste promete mais do que a função consegue errar.

Arquivos revisados:
- packages/core/src/atividade/envio-da-tentativa.ts
- packages/core/src/atividade/envio-da-tentativa.test.ts
- tools/guardas/envio-da-tentativa-unico.ts
- tools/guardas/envio-da-tentativa-unico.test.ts
- apps/api/src/atividade/minha-atividade/minha-atividade.service.ts

## test-engineer · 1ª rodada · APROVADO · 2026-12-04 16:22:10 · `tasks/prd-atencao-na-turma/2_task.md`

VEREDITO: APROVADO

**Cenários exigidos:**
- **Caminho feliz:** a tentativa que o aluno enviou mostra a hora gravada no banco e `envio: 'aluno'` quando a linha não diz outro envio. A tentativa em andamento, aberta e no prazo, ainda não conta como enviada.
- **Bordas do domínio:**
  - **Prova no papel:** a hora está no banco, mas não aparece na leitura.
  - **Aluno que não fez a prova:** aplicação encerrada sem envio dá `encerramento`, mesmo com o prazo também vencido.
  - **Prazo estendido (extensão ou queda):** a hora da entrega é o limite efetivo recebido, e não o limite original da tentativa.
  - **No instante exato do limite:** ainda não foi enviada. **1 ms depois:** já foi.
  - **Tentativa sem limite:** nunca vence.
  - **Linha antiga sem `envio`:** é lida como `aluno`.
- **Permissão:** não se aplica. A tarefa não cria rota nem muda quem pode chamar.
- **Isolamento:** não se aplica. Não muda repository nem consulta. O serviço só passa a importar a função do `core`.
- **Concorrência:** não se aplica. A função é pura, não lê nem grava nada.
- **Guarda:** recusa cópia da função em `apps/` em cada forma de declarar. Não acusa o vizinho que só importa, chama, reexporta, desestrutura ou cita o nome. Reprova quando a função some do `core` ou quando a tela do aluno deixa de importá-la de lá.

**Cobertos:** cada linha da tabela de testes tem o teste com o nome citado, e conferi cada um no arquivo:
- `packages/core/src/atividade/envio-da-tentativa.test.ts`: 10 casos.
- `tools/guardas/envio-da-tentativa-unico.test.ts`:
  - 8 fixtures de cópia e o vizinho legítimo.
  - A leitura da pasta: `.tsx`, `src/dist` lido, `dist` e `node_modules` da raiz do app fora.
  - Os 4 casos de "função some" e os 8 de "tela do aluno sem import".
  - Os arquivos apagados sem lançar.
  - O repositório de verdade.

`prova-online-aluno.int.test.ts:268` olha `envio: 'limite'` no `/tempo`, na prova e na lista. Por isso a mutação que tira a linha do limite chega à regra pela fiação real.

Conferi os 45 blocos de mutação contra o `git diff`, um a um. Cada condição e cada termo novo da função e da guarda tem bloco, e o import do serviço também. O cenário de cada bloco chega à cláusula: toda fixture cita o nome, então o pré-filtro por texto não responde antes. Os três termos sem bloco têm motivo escrito e procedente: um é redundante, os outros dois os blocos com conversão de tipo já tiram.

Rodei os dois arquivos de unidade: 37 de 37 verdes, em 460 ms. A guarda sobre o repositório real não depende de máquina folgada. Não há `.skip`, teste comentado, mock nem IA. Os dois testes de integração da tela do aluno não mudaram.

**Bloqueantes:** nenhum.

**Recomendações:**
1. Em `envio-da-tentativa.test.ts:34-36`, o `limiteBaseEm` extra no objeto não é lido pela função, porque `TentativaDoEnvio` não tem esse campo. O que distingue de verdade é o valor de `limite` passado, comparado com `AGORA`. A diferença entre limite base e limite efetivo só se prova em quem chama. A integração da 4.0 (cenarios.md, linha 25 do RF1: base vencida há 20 min, mais 10 de extensão) precisa afirmar `enviadaEm` = base + 10 min.
2. `venceu` também foi para o `core` e é exportado, mas a guarda só recusa cópia de `envioDaTentativa`. Uma cópia local de `venceu` em `apps/` passaria. O limite está declarado no cabeçalho, e vale registrar para a retro.
3. A cópia como método de objeto literal (`{ envioDaTentativa() {} }`) passa pelo mesmo `isMethodDeclaration` da fixture de classe, mas não tem fixture própria. Ficaria barata.
4. A guarda também acusa `const envioDaTentativa = core.envioDaTentativa`, que é um apelido e não uma cópia. A rigidez é aceitável, mas não está escrita no cabeçalho de `tools/guardas/envio-da-tentativa-unico.ts`.

## infra-guardian · 2ª rodada · APROVADO · 2026-12-04 16:38:29 · `tasks/prd-atencao-na-turma/2_task.md`

VEREDITO: APROVADO
Caminho quente tocado: prova. Só mudou o nome de um parâmetro em `minha-atividade.service.ts`. Nenhuma consulta, rota, gravação ou comportamento mudou.
Rate limit: ok. Nenhuma rota nova ou alterada.
Fila e prioridade: ok. Nenhum job.
Concorrência: protegida. As gravações da prova nas linhas 299, 317 e 344 de `apps/api/src/atividade/minha-atividade/minha-atividade.service.ts` não mudaram e continuam em transação, com `venceu` sobre o limite efetivo.
Índice e paginação: ok. Nenhuma consulta nova.
Degradação de IA: não se aplica.
Migration: não se aplica.
Métrica e alerta: ok. Não há código novo de I/O no caminho quente.
Bloqueantes: nenhum.

A recomendação da 1ª rodada que era minha foi feita. O parâmetro `venceu: boolean` passou a se chamar `vencida` em `situacao` e em `paraATela`, nas linhas 49, 51, 75 e 81. O nome não colide mais com a função `venceu` que vem do `@educa/core`. Os dois blocos de mutação novos citam testes que existem: `atividade.int.test.ts:160` e `prova-online-aluno.int.test.ts:398`.

Recomendações:
- A pré-filtragem na linha 140 do serviço ainda chama `venceu` com `limiteBaseEm`. Ela continua correta, porque a decisão final na linha 151 usa o limite efetivo. A cobrança passa para a 4.0: a atenção chama `venceu` só com o limite efetivo de `limiteDaTentativa`.
- Quando as rotas da atenção entrarem (3.0, 4.0 e 7.0), elas precisam de métrica de latência e de erro, e do cenário de carga. A pendência já está no `TODO.md` e deve ser cobrada nessas tarefas.

## conformidade-reviewer · 2ª rodada · APROVADO · 2026-12-04 16:38:37 · `tasks/prd-atencao-na-turma/2_task.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum nesta rodada. O diff não cria nem altera escrita em `Nota`. A pergunta "todos com autor humano?" não se aplica, porque não há caminho novo.
Decisão autônoma sobre aluno: ausente. A única mudança de código em produção é renomear o parâmetro `venceu` para `vencida` em `situacao` e em `paraATela`, nas linhas 49, 51, 75 e 81 de `apps/api/src/atividade/minha-atividade/minha-atividade.service.ts`. O comportamento continua o mesmo. A situação diz um fato da entrega e não decide aprovação, reprovação nem encaminhamento. Nenhuma IA participa.
Aprovação registrada: ok. A tarefa não tem saída de IA.
Supervisão do tutor: ok. O tutor não foi tocado, e nada passa a medir navegação, tempo ocioso ou comportamento.
Autonomia declarada e visível: sim. Nenhum agente foi criado nem alterado.

Bloqueantes: nenhum.

O que conferi no diff `fae3d36d..1997b76f`:
- **A 1ª rodada não tinha correção exigida.** As recomendações que deixei nela estão registradas em `tasks/prd-atencao-na-turma/2_task.md`, na seção "Recomendações sem aplicar":
  - A de `envio = 'limite'` e `'encerramento'` aparecerem só como fato da entrega foi para as tarefas 3.0 e 4.0, que me têm entre os revisores obrigatórios.
  - A do docblock que cita `registrarVencidas` foi recusada com motivo procedente: o nome existe hoje em `packages/core/src/atividade/encerramento.repository.ts:125`, e o caso fica para a retro.
- **O nome do parâmetro não sombreia mais a função.** As chamadas a `venceu()` nas linhas 140, 151, 299, 317 e 344 continuam usando a função importada do `@educa/core`, e não o booleano.
- **Os dois blocos de mutação novos citam testes que existem.** Um é `atividade.int.test.ts:160`, "a lista do aluno acompanha a situação…". O outro é `prova-online-aluno.int.test.ts:398`, "a lista conta como vencida a tentativa em andamento sem extensão…". Não rodei esses dois testes. O que conferi é que cada um existe no arquivo citado e que mira a cláusula mutada.
- **A guarda mudou pouco.** Entrou a fixture `metodo-do-objeto.ts`, de conteúdo sintético e sem nota nem dado pessoal. O cabeçalho agora diz que o apelido também é acusado. O comentário de `DO_CORE` foi simplificado. Nada disso toca a regra 70.
- **Os documentos mudaram só no que não é norma.** `TODO.md`, `cenarios.md` e os arquivos de `achados/` foram atualizados. Nada da D45, da D46 ou da D55 foi tocado: não há tela, campo de nota ou conceito, nem métrica de professor.

Recomendações:
- Nas tarefas 3.0 e 4.0, `envio = 'limite'` e `'encerramento'` devem chegar ao professor como fato da entrega. Não podem virar sinal de comportamento nem ser somados por aluno (regra 70, item 7; D88).

## privacy-guardian · 2ª rodada · APROVADO · 2026-12-04 16:38:41 · `tasks/prd-atencao-na-turma/2_task.md`

VEREDITO: APROVADO

Esta é a 2ª rodada. Auditei só o diff desde a 1ª, gravado em `.processo/ordens/2_task-r2.diff`. A 1ª rodada não deixou correção exigida.

Campos pessoais tocados: nenhum. No código, a rodada só fez três coisas:
- renomeou o parâmetro booleano `venceu` para `vencida` em `situacao` e `paraATela`, em `apps/api/src/atividade/minha-atividade/minha-atividade.service.ts:49,51,75,81`;
- criou uma fixture nova, `tools/guardas/__fixtures__/envio-da-tentativa-unico/metodo-do-objeto.ts`;
- reescreveu dois comentários da guarda, em `tools/guardas/envio-da-tentativa-unico.ts:10,62`.

O resto do diff mexe só em documentos de processo (`TODO.md`, `2_task.md`, `achados/`, `cenarios.md`). O DTO `paraATela` devolve os mesmos campos de antes; mudou só o nome do parâmetro. Conferi que a troca de nome não sobrou pela metade: as chamadas de `venceu(...)` nas linhas 140, 151, 299, 317 e 344 continuam chamando a função do `@educa/core`, e nenhuma pega o booleano por engano.

Fora da tabela de dados do docs/lgpd.md: nada. A rodada não traz migration, coluna nem campo novo.

Autorização por objeto: ok. Nenhuma rota é nova ou alterada, e a resposta `NAO_ENCONTRADO`, igual para prova enviada e vencida (linha 344), continua como estava.

Logs: limpos. O diff não acrescenta nenhum `logger` nem `console`.

Auditoria: não se aplica. A rodada não lê dado de aluno por coordenação ou rede, não exporta, não altera nota nem permissão e não aprova saída de IA.

Envio externo: nenhum. A rodada não tem IA nem `ExecucaoAgente`.

Seed/fixture: sintético. A fixture nova é um objeto literal com o método `envioDaTentativa(enviadaEm)`, sem nome, matrícula nem conteúdo de aluno.

Bloqueantes: nenhum.

Recomendações:
- As da 1ª rodada já estão encaminhadas na seção "Recomendações sem aplicar" da `2_task.md`. A principal é conferir na 3.0 e na 4.0 que nenhuma das duas volta a calcular "enviou" por conta própria. Não há recomendação nova.

Pergunta de fechamento: a rodada não muda o que o sistema guarda sobre um aluno nem para onde isso é enviado, então a resposta continua sendo a do arquivo do titular, que não foi tocado.

## test-engineer · 2ª rodada · APROVADO · 2026-12-04 16:39:01 · `tasks/prd-atencao-na-turma/2_task.md`

VEREDITO: APROVADO

**Rodada 2.** Audito o diff desde a 1ª rodada (`fae3d36d..1997b76f`). A 1ª rodada não exigiu nenhuma correção. O diff aplica as recomendações e muda o seguinte:

1. **Parâmetro renomeado no serviço do aluno.** Em `apps/api/src/atividade/minha-atividade/minha-atividade.service.ts`, o parâmetro `venceu` de `situacao` e de `paraATela` passou a se chamar `vencida`. A lógica não mudou. Como a linha `if (lida.enviadaEm !== null || vencida) return 'enviada'` agora aparece no diff, ganhou dois blocos de mutação, um para cada termo do `||`:
   - **Tirar `lida.enviadaEm !== null`** (fica `if (vencida)`). O teste citado é `atividade.int.test.ts:160` (`a lista do aluno acompanha a situação…`). Ele chega à cláusula: depois de `rotas.enviar`, a tentativa está dentro do prazo, então `vencida` é falso. Com a mutação, a situação vira `em_andamento`, e a asserção da linha 169, que espera `situacao: 'enviada'`, falha.
   - **Tirar `vencida`** (fica só `lida.enviadaEm !== null`). O teste citado é `prova-online-aluno.int.test.ts:398` (`a lista conta como vencida a tentativa em andamento sem extensão…`). Ele chega à cláusula: `semExtensao` passou do limite há 3 min sem envio gravado. Com a mutação, a situação vira `em_andamento`, e falham as asserções das linhas 426 e 429, que esperam `situacao: 'enviada'` para `semExtensao` e para `deOutro`.
2. **Fixture nova da guarda.** `metodo-do-objeto.ts` cobre a cópia como método de objeto literal e entrou no `it.each` com a linha 2. Era a minha recomendação 3 da 1ª rodada. A tabela de testes cita o caso.
3. **A recomendação 2 da 1ª rodada (a cópia local de `venceu` passa pela guarda) foi registrada no `TODO.md`.** A recomendação 4 (o apelido também é acusado) foi escrita no cabeçalho da guarda. O resto do diff é comentário, a correção do precedente no `cenarios.md` e registro do hook.

**O que rodei**
- `npx vitest run` nos dois arquivos de unidade: 38 de 38 verdes. São os 37 da 1ª rodada mais a fixture nova.
- `node tools/processo/mutacoes.ts --faltando` no documento da tarefa: nenhuma linha nova com condição fica sem bloco.
- Os dois testes de integração não rodaram aqui: li os casos citados e o que cada mutação muda. Quem prova o vermelho é o portão da tarefa.

**Cenários exigidos** (os mesmos da 1ª rodada; o diff não muda a regra):
- Caminho feliz: o envio feito pelo aluno conta.
- Bordas: prova no papel; aplicação encerrada sem envio; prazo estendido por extensão ou queda; o instante exato do limite e 1 ms depois; tentativa sem limite; linha antiga sem `envio`.
- Para o diff desta rodada: a lista do aluno diz "enviada" quando ele enviou dentro do prazo, e também quando a tentativa venceu sem envio.
- A guarda recusa a cópia da função em cada forma de declarar, agora também como método de objeto literal.
- Permissão, isolamento e concorrência não se aplicam: a função é pura e nenhuma rota nem repository mudou.

**Cobertos:** todos. As duas mutações novas citam testes que existem e chegam à cláusula pelo motivo certo. A fixture nova está no `it.each` e verde. Cada linha da tabela de testes tem o teste citado pelo nome.

**Bloqueantes:** nenhum. Não há `.skip`, teste comentado, mock nem chamada a provedor de IA.

**Recomendações:**
- O bloco que cita `atividade.int.test.ts › a lista do aluno acompanha a situação` usa um prefixo do nome. Hoje ele é único no arquivo. Se outro caso começar com o mesmo texto, o bloco passa a apontar para dois testes. Vale citar o nome inteiro, ou um prefixo mais longo.
