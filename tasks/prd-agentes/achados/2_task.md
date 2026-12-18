# Achados das revisões — `tasks/prd-agentes/2_task.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## tenancy-guardian · 1ª rodada · APROVADO · 2026-12-17 01:14:39 · `tasks/prd-agentes/2_task.md`

VEREDITO: APROVADO

Tabelas verificadas: nenhuma tabela nova nesta tarefa. Duas tabelas são lidas aqui. A `suspensao_de_funcao` tem `escola_id`. A `suspensao_pela_turmma` vem da 1.0, e o `escola_id` dela é nulo de propósito, para a suspensão em todas as escolas (RF9). Nenhuma das duas varia por período, então `anoLetivoId` não se aplica. Os ids são UUID.

Queries verificadas:
- `SuspensaoRepository.vigentesDaEscola` (`packages/core/src/ia/suspensao.repository.ts`): a escola vem de `requireEscolaId()`, nunca de argumento. Na `suspensao_de_funcao` filtra `escola_id = <contexto>`. Na `suspensao_pela_turmma` filtra `escola_id = <contexto> or escola_id is null`.
- Agora passam pela porta:
  - `GovernancaService.funcoes`, `suspender` e `retomar` (`apps/api/src/governanca/governanca.service.ts:76,108,122`)
  - `TimeService.read` (`apps/api/src/assistente/time.service.ts:18`)
  - `AgendamentoDaClassificacaoRepository.funcaoEstaAtiva` (`packages/core/src/material/agendamento-da-classificacao.repository.ts:85`)
- Saíram, sem nenhuma referência restante: `GovernancaRepository.suspensoesVigentes` e `SuspensoesDaEscolaRepository`.
- A leitura do titular na `suspensao_de_funcao` não mudou e filtra `escola_id = ${escolaId}` (`packages/core/src/titular/leitura-do-titular.ts:571-572`).
- Nenhum endpoint novo, e nenhum aceita `escolaId` do corpo ou da query.
- Nenhum `@Unscoped()` novo. A tarefa não toca agregado da camada rede.
- A cerca nova no `architecture.test.ts` e a guarda `repositories-com-escopo` passaram aqui: 135 de 135.
- O campo `suspensao` da Governança traz só a da coordenação. Pela Governança, a escola não fica sabendo quem suspendeu (`suspensa_por`) nem da suspensão de outra escola.
- O `retomar` da coordenação sobre uma função suspensa só pela Turmma responde `NAO_ENCONTRADO`, igual ao de uma função sem suspensão.

Teste de isolamento: presente e efetivo. Removendo o `escola_id = <contexto>` do ramo da Turmma, quebram estes casos:
- `apps/api/src/governanca/governanca.int.test.ts`, "a da Turmma só em B não alcança a Governança de A": A passaria a ver `suspensa: true`.
- `apps/api/src/material/agendamento.int.test.ts`, o caso "na escola": A teria 0 jobs, e o teste espera 1.
- `apps/api/src/entrega/entrega.int.test.ts`: o `/v1/time` de B diria `suspensa: true` quando a suspensão é só da escola.

Bloqueantes: nenhum.

Recomendações:
- Limpeza dos testes, em `governanca.int.test.ts` (`suspenderPelaTurmma`), `agendamento.int.test.ts` (`limpar`) e `entrega.int.test.ts` (o `onTestFinished` do bloco novo). Cada uma apaga toda linha `escola_id is null` da função, inclusive uma linha global que outra suíte rodando junto tenha criado. Ao apagar, filtrar também pelo `suspensa_por` que o próprio caso gravou, ou por um id devolvido pelo `insert ... returning id`.
- `packages/core/src/material/agendamento-da-classificacao.repository.ts:84`: esse `requireEscolaId()` sem uso só serve para a guarda enxergar o escopo no método, porque a porta já faz a mesma checagem. Vale o comentário dizer isso, ou a guarda passar a aceitar a chamada à porta como prova de escopo.

## privacy-guardian · 1ª rodada · APROVADO · 2026-12-17 01:14:43 · `tasks/prd-agentes/2_task.md`

VEREDITO: APROVADO

Campos pessoais tocados: nenhum novo. A tarefa só lê o estado da suspensão: função, data, motivo e se vale para todas as escolas. O único campo pessoal das duas tabelas é `suspensa_por`, que é o id da coordenação em `suspensao_de_funcao` e o apelido do operador em `suspensao_pela_turmma`. A porta não o seleciona (`packages/core/src/ia/suspensao.repository.ts`, `vigentesDaEscola`), e por isso ele não chega à Governança nem ao `GET /v1/time`.

Fora da tabela de dados do docs/lgpd.md: nada. Não há migration nem coluna nova.

Autorização por objeto: ok.
- As três leituras novas (`apps/api/src/governanca/governanca.service.ts`, `apps/api/src/assistente/time.service.ts` e `packages/core/src/material/agendamento-da-classificacao.repository.ts`) tiram a escola de `requireEscolaId()`, nunca de um argumento.
- A suspensão da Turmma só em B não aparece na Governança de A. O teste `governanca.int.test.ts` › "a da Turmma só em B não alcança a Governança de A" prova isso.
- A rota de retomar da coordenação, chamada sobre uma suspensão que só a Turmma fez, responde o mesmo `NAO_ENCONTRADO` de uma função que não está suspensa, e nada é auditado.

Logs: limpos. O diff não acrescenta nenhum log.

Auditoria: presente. A tarefa não cria ação que a regra 20, item 10, mande auditar. `funcao.suspensa` e `funcao.retomada` continuam auditadas como antes, e retomar sem suspensão vigente não deixa registro.

Envio externo: nenhum novo. O modelo do Tutor no teste é falso, montado sobre a `FilaDeIa`. A tarefa só faz a execução da fila falhar antes de chamar o modelo. Isso reduz o que sai para o provedor, não aumenta.

Seed/fixture: sintético. As linhas da Turmma entram por SQL com `suspensa_por = 'operador-teste'`. As frases do aluno ("meu pai morreu", "não entendi a questão") são as fixtures que já existiam. As linhas "em todas" são apagadas por `onTestFinished`, mesmo quando o caso falha.

Bloqueantes: nenhum.

Pontos conferidos:
- **Cerca da `suspensao_de_funcao`.** Saíram `suspensoes-da-escola.repository.ts` e `GovernancaRepository.suspensoesVigentes()`. Em código de produção, sobram três arquivos que tocam a tabela: a porta (só lê), a leitura do titular (só lê) e o `GovernancaRepository` (o único que escreve). As outras ocorrências do nome são schema, barrel, o catálogo de ações da auditoria e a classificação de privacidade. A leitura do titular não mudou: o arquivo do titular segue lendo a tabela, então a pergunta de fechamento continua respondida para quem suspendeu. Rodei `apps/api/test/architecture.test.ts`: 84 de 84 passaram, cerca incluída.
- **DTOs de saída.** Seguem estritos (`z.strictObject`). Na Governança, `suspensao` só traz `{ suspensaEm, motivo }` da suspensão da coordenação. O motivo da Turmma e quem suspendeu não aparecem, e o campo próprio da Turmma (sem o apelido) fica para a 5.0.
- **D36.** O assunto delicado continua indo para um humano e gravando `atencao_humana` com o Tutor e os sinais suspensos pela Turmma (`tutor.int.test.ts`, `it.each` sobre as duas origens da Turmma).

Recomendações:
- Na 5.0, quando `suspensaoPelaTurmma` entrar na Governança, prove no `contracts.test.ts` (linha RF13 do `cenarios.md`) que o DTO rejeita `suspensa_por` e o apelido. Hoje isso está garantido porque a porta não seleciona a coluna, e não por um teste de contrato.

## infra-guardian · 1ª rodada · APROVADO · 2026-12-17 01:14:46 · `tasks/prd-agentes/2_task.md`

VEREDITO: APROVADO
Caminho quente tocado: IA (a suspensão conferida antes da execução de ferramenta, Tutor e classificação); fila (o agendamento da classificação e a extração do PDF)
Rate limit: ok (a tarefa não mexe em limite)
Fila e prioridade: ok. A rotina das 19h e a extração continuam fazendo uma conferência por lote, sem laço novo e sem job novo. A recusa chega antes de gravar a execução ou o job.
Concorrência: protegida. A tarefa só lê. Em `suspender` e `retomar`, a Governança agora lê pela porta dentro da mesma transação (`new SuspensaoRepository(tx)`), então enxerga a linha que acabou de gravar. A corrida entre dois cliques continua resolvida pelo índice único parcial que já existia.
Índice e paginação: ok. Cada leitura continua sendo uma consulta só, como antes, agora com `union all` sobre `suspensao_de_funcao` e `suspensao_pela_turmma`. As duas tabelas só crescem com ação da coordenação ou da operação, não com aluno. As vigentes ficam no máximo em 7 por escola, mais 7 globais. O `GET /v1/time` é lido só pelas telas do professor e da coordenação, não pelo aluno.
Degradação de IA: não se aplica. O gateway, o limitador e o timeout não mudaram. O caso do turno em voo prova que a suspensão não corta a chamada que já saiu (RF8).
Migration: não se aplica (a tarefa não tem migration; a 0079 é da 1.0)
Métrica e alerta: ok. Não entra código novo medível no caminho quente, só a troca de leitor. O log `classificacao.agendada` com `estado: 'suspensa'` continua sendo emitido, e o teste de `agendamento.int.test.ts` o confere.
Bloqueantes: nenhum
Recomendações:
- `apps/api/src/artefato/artefato.int.test.ts:468` e `:500`: a limpeza apaga toda linha global da `suspensao_pela_turmma`, de qualquer função (`escola_id is null`, sem filtro de `funcao`). Hoje não causa problema, porque a integração roda com `fileParallelism: false`. Se a suíte um dia passar a rodar com um banco por trabalhador, ela apagaria a linha global de outra suíte. Vale filtrar por `funcao`, como fazem os outros arquivos (`ferramentas-rubrica`, `tutor`, `entrega`, `agendamento`).
- `packages/core/src/ia/suspensao.repository.ts` (da 1.0, citado aqui porque agora é a porta de todos os leitores): em `vigentes()`, sem filtro de função, a parte da Turmma filtra por `(escola_id = X or escola_id is null) and retomada_em is null`. O único índice é o parcial `(funcao, escola_id)`, então essa parte deve ler a tabela inteira. A tabela é pequena e só cresce com o histórico da operação, por isso não bloqueia. Quando a 3.0 trouxer o escritor, vale um `EXPLAIN` com algumas centenas de linhas retomadas, para confirmar.

## conformidade-reviewer · 1ª rodada · APROVADO · 2026-12-17 01:14:56 · `tasks/prd-agentes/2_task.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum caminho novo nem alterado. O diff de produção só mexe na leitura da suspensão (`time.service.ts`, `governanca.service.ts`, `governanca.repository.ts`, `agendamento-da-classificacao.repository.ts`) e em docblocks do `packages/shared`. A aprovação do lote continua passando por `exigirFuncaoAtiva` em `apps/api/src/atividade/correcao/correcao.service.ts:313`, que já lê pela porta, e por isso respeita também a suspensão da Turmma. Todos com autor humano? sim.

Decisão autônoma sobre aluno: ausente.

Aprovação registrada: ok.
- A suspensão, de qualquer uma das três origens, só bloqueia execução nova e a aprovação do lote. Rejeitar continua valendo.
- O lote aprovado antes da suspensão continua aprovado.
- Com a suspensão, nada é gravado em `validacao_do_lote` nem em `lote.aprovado`.
- O `describe.each` de `apps/api/src/atividade/correcao/correcao.int.test.ts` prova isso para as três origens (coordenação, Turmma na escola, Turmma em todas). Nas origens da Turmma ele confere que não há linha em `suspensao_de_funcao`, então a recusa vem da porta e não da tabela antiga.
- Nenhum agente além do Tutor ganhou a exceção da D47.

Supervisão do tutor: ok.
- O turno que já estava rodando termina e a resposta é gravada em `mensagem_tutor`, então o professor continua vendo. A pergunta seguinte recebe `FUNCAO_SUSPENSA` sem gerar job.
- A D36 passa na frente da suspensão da Turmma, na escola e em todas, com Tutor e sinais suspensos juntos: o assunto delicado é encaminhado e grava `atencao_humana` (`apps/api/src/tutor/tutor.int.test.ts`, bloco "a suspensão da Turmma (agentes, 2.0)").
- A troca do `modeloContado` pelo `modeloEmVoo` faz sentido: segurar a chamada antes do gateway provaria o contrário do RF8. A divergência está registrada na `techspec.md` §5 e no `cenarios.md`.

Autonomia declarada e visível: sim. O catálogo `FUNCOES` e o `buildTime` não mudaram. O `GET /v1/time` e a Governança continuam mostrando nível, "faz sozinha" e "espera aprovação". Agora `suspensa` também fica verdadeiro quando a suspensão é da Turmma.

Os demais pontos da lista:
- **Auditoria:** a tarefa não toca nela. A suspensão da coordenação continua auditada como antes, e a da Turmma é da 3.0.
- **Vigilância:** a tarefa não acrescenta nada que vigie o aluno.
- **Nota em discursiva e redação (D55):** a tarefa não toca.
- **Medir o professor:** a tarefa não toca.
- **Privacidade:** a porta não devolve `suspensa_por`, e a Governança não leva o apelido do operador.

Rodei `apps/api/test/architecture.test.ts`, com a nova cerca da `suspensao_de_funcao`: 84 de 84 passaram. Os testes de integração eu não rodei; a conclusão sobre eles vem da leitura do diff.

Bloqueantes: nenhum.

Recomendações:
1. `apps/web/src/areas/coordenacao/painel/Painel.tsx:86` conta as funções suspensas por `funcao.suspensao !== null`. Com só a suspensão da Turmma, o aviso "Uma função de IA está suspensa nesta escola" não aparece no Painel da coordenação, e nenhuma tarefa da spec o lista: a busca na `techspec.md`, no `prd.md` e nas tarefas 5.0 e 7.0 não achou nada. Convém incluir na 5.0 que o aviso passe a contar por `suspensa`.
2. `apps/web/src/areas/coordenacao/governanca/Agentes.tsx:210-236`: até a 5.0, uma função suspensa só pela Turmma aparece como "Funcionando", com o botão "Suspender esta função", enquanto o servidor recusa a execução. A 5.0 (subtarefa 5.2) já cobre isso. Fica registrado que a coordenação vê um estado errado entre a 2.0 e a 5.0, e que a 5.0 não deve ser separada da 2.0 numa entrega ao piloto.
3. `apps/web/src/areas/professor/assistente/Time.tsx:211` e `apps/web/src/areas/professor/turmas/TurmaHoje.tsx:242`: com esta tarefa, o selo "Suspensa pela coordenação" passa a aparecer também quando quem suspendeu foi a Turmma, o que atribui à coordenação um ato que não é dela. A tarefa já reconhece isso e o adia para a 7.0 (subtarefa 7.4). Vale a mesma observação: a 2.0 e a 7.0 devem chegar juntas a uma escola real.

## revisor-geral · 1ª rodada · APROVADO · 2026-12-17 01:15:34 · `tasks/prd-agentes/2_task.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok
Portão local: carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo)
Bloqueantes: nenhum

**Escopo.** As subtarefas 2.1 a 2.5 foram feitas e nada da 3.0, da 5.0 ou da 6.0 entrou: não há endpoint da Operação, nem `suspensaoPelaTurmma`, nem mudança no `decidir`.
- O `SuspensoesDaEscolaRepository` e o `suspensoesVigentes()` saíram, e não sobrou referência a eles em código nem em `docs/`.
- A tela da Governança decide por `suspensao` (`Agentes.tsx:210`, `Painel.tsx:86`). Com só a suspensão da Turmma, ela continua sem "Retomar", como a tarefa pede.

**Tech Spec.** As três divergências que mudam comportamento estão na `techspec.md` §5 ("Ao implementar a 2.0", itens a, b e c) e no `cenarios.md` §2 (linha RF10 nova, RF8 do Tutor e RF12). São estas:
- `suspensa` passa a valer para qualquer origem e `suspensao` fica só com a da coordenação.
- O teste do Tutor usa o `modeloEmVoo` no lugar do `modeloContado`.
- No Tutor, o RF12 é testado com `it.each` sobre as duas origens da Turmma.

A quarta divergência (arquivos além dos previstos, só docblocks) está registrada como "não descreve", e não muda regra.

**Recomendações**
1. `packages/core/src/material/agendamento-da-classificacao.repository.ts:82`: o `requireEscolaId()` solto, sem usar o valor, só existe para satisfazer a guarda `repositories-com-escopo`. A porta já exige a escola na linha seguinte. É contornar a guarda com código morto: melhor a guarda reconhecer a chamada à porta como prova de escopo.
2. `apps/api/src/artefato/artefato.int.test.ts:468` e `:500`: a limpeza apaga toda linha global de `suspensao_pela_turmma`, de qualquer função. Os outros arquivos da tarefa já restringem pela função. Hoje não quebra nada, porque o projeto `integracao` roda com `fileParallelism: false`. Mas é o mesmo ponto que o test-engineer da 1.0 já empurrou para a 3.0.
3. `docs/modelo-de-dados.md:611`: o documento registra a cerca da `suspensao_pela_turmma` (l. 966), mas não a nova cerca da `suspensao_de_funcao`. Ela é lida só pela porta e pela leitura do titular, e escrita só pelo `GovernancaRepository`. Vale uma frase ali, para quem procurar a regra fora do `architecture.test.ts`.
4. Até a 7.0, o `Time.tsx` e o `TurmaHoje.tsx` vão dizer "Suspensa pela coordenação" quando quem suspendeu foi a Turmma. Está previsto na `techspec.md` §9. Só não deixe a 7.0 sair do sequenciamento antes de a branch ir para `develop`.

## test-engineer · 1ª rodada · APROVADO · 2026-12-17 01:15:54 · `tasks/prd-agentes/2_task.md`

VEREDITO: APROVADO

**Cenários exigidos:**
- **Caminho feliz:** a Turmma suspende a função na escola A. O `POST` de A recusa com `FUNCAO_SUSPENSA`, e a execução `pendente` falha sem chamar o modelo e sem consumo.
- **Suspensão em todas as escolas:** A e B recusam o `POST` e a `pendente`, e a escola criada depois da linha global já nasce suspensa (RF9). Retomada a global, o mesmo pedido conclui.
- **Classificação:** com a suspensão da Turmma, o `reclassificar`, o comando, a rotina das 19h e a extração do PDF recusam ou não agendam, sem linha da coordenação.
- **Leitura:** o `GET /v1/time` e a Governança leem pela porta. Só com a da Turmma, `suspensao` fica nulo e a rota de retomar da coordenação responde `NAO_ENCONTRADO`. Com as duas, a coordenação retoma a dela e a da Turmma continua valendo.
- **Tutor já rodando:** o turno que está rodando termina, e a pergunta seguinte do mesmo aluno recebe `FUNCAO_SUSPENSA`.
- **RF12 por origem:** o lote só se rejeita, o lote já aprovado continua valendo e o recorrigido não se aprova. O assunto delicado e o `atencao_humana` passam na frente da suspensão (D36).
- **Isolamento:** a suspensão da Turmma só em B não alcança A, nem na Governança nem na execução.
- **Cerca:** nenhum leitor direto da `suspensao_de_funcao` além da porta e da leitura do titular, e só o `GovernancaRepository` escreve nela.
- **Concorrência e log:** não se aplicam. A tarefa só lê, e as linhas da Turmma nascem por SQL no teste.

**Cobertos:** todas as 17 linhas da tabela "Testes que provam a regra" têm o seu teste no diff, conferidas uma a uma pelo nome citado:
- **Pedido, pendente, global e escola nova:** `apps/api/src/artefato/ferramentas-rubrica.int.test.ts` (o `POST` na escola e em todas, e a escola nova do RF9 com a retomada) e `apps/api/src/artefato/artefato.int.test.ts` (o `it.each` sobre as três origens, e a `pendente` de B na suspensão em todas).
- **Classificação:**
  - `apps/api/test/classificacao-da-coordenacao.int.test.ts`: o `POST` e o comando.
  - `apps/api/src/material/agendamento.int.test.ts`: a rotina das 19h, com a B que não segura a A.
  - `apps/worker/test/extrair-pdf.int.test.ts`: a extração.
- **Leitura:**
  - `apps/api/src/entrega/entrega.int.test.ts`: o time, com a outra função seguindo `false`.
  - `apps/api/src/governanca/governanca.int.test.ts`: só a da Turmma, as duas juntas, e a de B que não alcança A.
- **Tutor:** em `apps/api/src/tutor/tutor.int.test.ts`, o turno com a chamada em voo e a pergunta seguinte, e o D36 com as duas origens da Turmma.
- **RF12:** `apps/api/src/atividade/correcao/correcao.int.test.ts`, com `describe.each` sobre as três origens. Nas origens da Turmma o caso confere que a `suspensao_de_funcao` tem zero linhas.
- **Cerca:** `apps/api/test/architecture.test.ts`, com os casos de quem contorna e dos vizinhos inocentes. Rodei os 6 casos e passaram.

**O que conferi nos testes:**
- **Mutações:** os 17 blocos cobrem as cláusulas do diff de produção. O `requireEscolaId()` solto em `funcaoEstaAtiva` não tem bloco, e é mutante equivalente: a porta já chama `requireEscolaId()` em `packages/core/src/ia/suspensao.repository.ts:29`.
- **Tutor em voo:** o `modeloEmVoo` chama o gateway de verdade antes de segurar a resposta. A divergência registrada contra o `modeloContado` está correta.
- **Asserções:** olham o resultado: a resposta da API, a linha do banco, a contagem de execução, artefato, consumo e entrega, os jobs e as chamadas do modelo falso.
- **Nada escondido:** nenhum `.skip`, `.only` ou `.todo` nas linhas acrescentadas, e nenhum mock esconde a regra. O teste de IA usa o adaptador falso da `FilaDeIa`, nunca provedor pago.
- **Linha global:** cada caso que grava a linha "em todas" a apaga com `onTestFinished` ou `afterEach`, mesmo falhando. Com `fileParallelism: false` no projeto de integração, ela não vaza para outro arquivo.

**Bloqueantes:** nenhum.

**Recomendações:**
1. Há um quinto consumidor de `funcaoEstaAtiva` sem caso da Turmma: `refazOsRecortes`, em `apps/worker/src/processors/agendar-classificacao.ts:164` (a mudança de recorte pelo `PATCH`). A autoconferência fala em quatro consumidores. O mutante da leitura já fica vermelho nos outros quatro, por isso não bloqueia. Ainda assim, vale um caso "a Turmma suspende: limpa e não agenda" ou uma linha no documento dizendo que este consumidor fica coberto pelos outros.
2. Em `ferramentas-rubrica.int.test.ts`, no caso "só na escola A", a escola B só tem conferido o 202. A tabela diz "B conclui o mesmo pedido", e conferir o estado `concluida` da execução de B depois de `fila.ociosa()` deixaria o teste dizer o que a tabela diz.
3. A linha do RF8 no `cenarios.md` lista "o `reclassificar` recusa" e "o `POST` do material recusa" como itens separados, mas o único `POST` que chama `funcaoEstaAtiva` é o próprio `reclassificar` (`apps/api/src/material/material.service.ts:618`). A redação podia apontar o comando `reclassificar-escola`, para não parecer que falta um caso.
4. O título do caso de `extrair-pdf.int.test.ts` ("a outra escola segue classificando só quando a suspensão é dela") lê-se ao contrário do que o teste prova. Algo como "a outra escola segue classificando quando a suspensão é só da escola C" fica mais claro.
5. A Turmma suspendendo no meio do comando, entre dois lotes, só tem hoje o caso da coordenação. Como a conferência é a mesma função, não bloqueia; fica como cobertura extra para a 3.0.

## conformidade-reviewer · 2ª rodada · APROVADO · 2026-12-17 01:42:11 · `tasks/prd-agentes/2_task.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum neste diff. A rodada nova não muda nada que grave `Nota`, e o que foi auditado na 1ª rodada (APROVADO) segue igual. Todos com autor humano? sim.
Decisão autônoma sobre aluno: ausente
Aprovação registrada: ok
Supervisão do tutor: ok
Autonomia declarada e visível: sim. A ressalva do `Painel.tsx` continua, agora registrada com destino (ver Recomendações).

**O que auditei nesta rodada.** Li o diff de `/tmp/claude-1000/s/333012681847/scratchpad/diff-2.0-r2-para-revisores.txt` e comparei com a árvore de trabalho. `git diff e21d3731` não mostra nada além dele. A 1ª rodada não exigiu correção, então só havia o diff a conferir.

- **`apps/api/src/artefato/artefato.int.test.ts`, linhas 468 e 500:** a limpeza de `suspensao_pela_turmma` agora apaga só as funções que o caso usa, em vez de toda linha da escola ou toda linha global. O que o teste prova não muda, e um caso não apaga mais a suspensão de outro.
- **`apps/api/src/artefato/ferramentas-rubrica.int.test.ts`, linhas 463 a 465:** antes, o caso da escola B só esperava a fila esvaziar com `fila.ociosa()`. Agora ele confere com `execucaoTerminada` que a execução de B terminou `concluida` e sem erro. A prova de que B segue funcionando quando a suspensão é só de A ficou mais forte.
- **`apps/worker/test/extrair-pdf.int.test.ts`, linha 1259:** só o nome do caso mudou, sem mexer na asserção.
- **`docs/modelo-de-dados.md`, linha 613:** registra quem lê e quem escreve `suspensao_de_funcao` e aponta o `architecture.test.ts` que fecha esses três arquivos. A documentação bate com o código.
- **`tasks/prd-agentes/cenarios.md` e `tasks/prd-agentes/2_task.md`:** agora citam `refazOsRecortes`, coberto pela mesma conferência `funcaoEstaAtiva`. A tabela "Recomendações sem aplicar" está preenchida, e cada linha diz o destino ou por que não foi aplicada.
- **`TODO.md`, linhas 9 e 10:** a minha recomendação da 1ª rodada sobre o `Painel.tsx` entrou com dono (Arquiteto) e prazo (5.0).

Nada no diff toca nota, discursiva ou redação, aprovação de saída de IA, o que o professor vê do tutor, indicador de professor ou o que é mostrado como vigilância. Não há nada de inferência emocional nem de ranking.

Bloqueantes: nenhum

Recomendações:
- `apps/web/src/areas/coordenacao/painel/Painel.tsx:86` ainda conta como suspensas só as funções com `funcao.suspensao !== null`. Por isso, uma suspensão só da Turmma não aparece para o coordenador no Painel. Na tela Agentes, a função aparece como "Funcionando", e `Time.tsx` e `TurmaHoje.tsx` dizem "Suspensa pela coordenação" quando quem suspendeu foi a Turmma. Isso já tem destino (`TODO.md` e as subtarefas 5.2 e 7.4). Repito o que disse na 1ª rodada: a 2.0 não deve chegar a uma escola real antes da 5.0 e da 7.0, porque, até lá, o coordenador não vê corretamente qual função está suspensa nem quem a suspendeu (regra 70, item 5).

## tenancy-guardian · 2ª rodada · APROVADO · 2026-12-17 01:42:14 · `tasks/prd-agentes/2_task.md`

VEREDITO: APROVADO

Tabelas verificadas: nenhuma tabela nova nesta rodada. O diff desde a rodada aprovada (`875c57df..e21d3731`) muda só testes e documentos. Nele `suspensao_pela_turmma` e `suspensao_de_funcao` aparecem apenas na limpeza e nas asserções dos testes, e a migration não mudou.

Queries verificadas: nenhuma query de produção mudou. Conferi as quatro limpezas de teste alteradas: as duas de `apps/api/src/artefato/artefato.int.test.ts:468` e `:500`, a de `apps/api/src/artefato/ferramentas-rubrica.int.test.ts` e a de `apps/worker/test/extrair-pdf.int.test.ts:1265`. Agora todas filtram por `funcao` e pela escola (ou pela linha global). A limpeza ficou mais restrita: um teste não apaga mais a suspensão de outra função que outra suíte tenha gravado.

Teste de isolamento: presente e efetivo. Em `apps/api/src/artefato/ferramentas-rubrica.int.test.ts:463-465`, o caso "só na escola A" passou a exigir que a execução da escola B termine `concluida` com `erro: null`. Antes bastava o 202 seguido de `fila.ociosa()`. Se a cláusula de escola sair da leitura da porta, a suspensão de A alcança B e o caso quebra. O mesmo vale para o `POST` de B, que voltaria 409. O caso ficou mais forte que na 1ª rodada. Em `extrair-pdf.int.test.ts:1259` mudou só o nome do caso, e a asserção `(await execucoes(daOutra)).length > 0).toBe(!emTodas)` continua separando as escolas.

Bloqueantes: nenhum.

Recomendações:
- A frase nova de `docs/modelo-de-dados.md:613` diz que o `architecture.test.ts` fecha os três arquivos que leem e escrevem `suspensao_de_funcao`. Se um leitor ou escritor novo entrar, o teste e essa frase têm de mudar juntos. A próxima tarefa que tocar a cerca deve citar as duas.
- As recomendações da 1ª rodada estão registradas com destino em `tasks/prd-agentes/2_task.md` ("Recomendações sem aplicar") e no `TODO.md`. A da guarda `repositories-com-escopo` aceitar a chamada à porta ficou com o Arquiteto. Nada a acrescentar.

## infra-guardian · 2ª rodada · APROVADO · 2026-12-17 01:42:15 · `tasks/prd-agentes/2_task.md`

VEREDITO: APROVADO
Caminho quente tocado: nenhum. A rodada 2 não muda código de produção, só testes e documentos. O que a 2.0 tocou no caminho quente (`funcaoEstaAtiva` na fila e na classificação, `/v1/time` e Governança) foi auditado e aprovado na 1ª rodada e não mudou.
Rate limit: ok
Fila e prioridade: ok
Concorrência: protegida
Índice e paginação: ok
Degradação de IA: não se aplica
Migration: não se aplica
Métrica e alerta: ok
Bloqueantes: nenhum
Recomendações:
- Da minha 1ª rodada, `vigentes()` sem filtro de função em `suspensao.repository.ts`, com `EXPLAIN` sobre histórico retomado: ficou para a 3.0, como está registrado em `tasks/prd-agentes/2_task.md`, na seção "Recomendações sem aplicar". Mantenho.

O que conferi no diff `875c57df..e21d3731`:
- A limpeza dos testes agora filtra por função e por escola, em `apps/api/src/artefato/artefato.int.test.ts:468` e `:500`. Antes ela apagava qualquer linha global e podia derrubar a suspensão de outro caso.
- Em `apps/api/src/artefato/ferramentas-rubrica.int.test.ts:463-465`, o `fila.ociosa()` deu lugar a `execucaoTerminada`, que confere `concluida` na escola B. Com isso o teste prova que B segue funcionando, em vez de só esperar a fila esvaziar. O auxiliar existe em `apps/api/test/escola-assistente.fixture.ts:142` e não chama provedor pago.
- O resto da rodada não toca código: o nome de um caso de teste do worker, `TODO.md`, `docs/modelo-de-dados.md`, `cenarios.md` e o documento da tarefa.
- O diretório de trabalho não tem nada além de `e21d3731` fora de `tasks/prd-agentes/achados/`.

## privacy-guardian · 2ª rodada · APROVADO · 2026-12-17 01:42:27 · `tasks/prd-agentes/2_task.md`

VEREDITO: APROVADO

Esta é a 2ª rodada. Auditei só o diff 875c57df..e21d3731, fora de `tasks/prd-agentes/achados/`, e o que ele afeta. A 1ª rodada não deixou nenhuma correção exigida para conferir.

Campos pessoais tocados: nenhum. O diff muda a limpeza de dois testes da API, um passo de outro teste da API, o nome de um caso do worker e quatro documentos (`TODO.md`, `docs/modelo-de-dados.md`, `cenarios.md` e `2_task.md`). Nenhum arquivo de produção, migration, DTO ou rota.

Fora da tabela de dados do docs/lgpd.md: nada. Não entra campo novo.

Autorização por objeto: ok. Nenhuma rota nova nem alterada. As duas limpezas novas de `onTestFinished` em `apps/api/src/artefato/artefato.int.test.ts:468` e `:500` ficaram mais estreitas: agora filtram também pela função, e não só pela escola ou por `escola_id is null`. Em `apps/api/src/artefato/ferramentas-rubrica.int.test.ts:463-465`, o caso da escola B passou de "a fila ficou ociosa" para "a execução foi concluída sem erro" (`execucaoTerminada`). Isso deixa o caso do isolamento mais forte.

Logs: limpos. O diff não acrescenta nenhum log.

Auditoria: presente. Nenhuma ação nova pede registro. A linha nova de `docs/modelo-de-dados.md:613` está de acordo com o código. Conferi que `suspensao_de_funcao` é lida só pela porta e por `packages/core/src/titular/leitura-do-titular.ts`, e escrita só pelo `GovernancaRepository`. O teste de arquitetura trava os três arquivos: `apps/api/test/architecture.test.ts:320` e `:720`. A leitura do titular continua alcançando a tabela, então a pergunta de fechamento continua respondida.

Envio externo: nenhum novo.

Seed/fixture: sintético. Só aparecem `operador-teste`, o tema "reagente limitante" e escolas criadas pela fixture.

Bloqueantes: nenhum.

Recomendações: nenhuma nova. A recomendação da 1ª rodada, provar na 5.0 que o DTO rejeita `suspensa_por` e o apelido, está registrada em `2_task.md` com a 5.0 como destino. Ela é coberta pela linha RF13 de `cenarios.md` §2, e o destino está certo.

## revisor-geral · 2ª rodada · APROVADO · 2026-12-17 01:42:44 · `tasks/prd-agentes/2_task.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok
Portão local: carimbo válido ("portão local válido para o código atual (typecheck, lint, segredo, dependencias, unidade, alvo)")
Bloqueantes: nenhum
Recomendações: nenhuma nova

O que conferi nesta rodada, que só mudou testes e documentos, sem código de produção:

- **Limpeza dos testes.** Em `apps/api/src/artefato/artefato.int.test.ts`, as duas limpezas de `suspensao_pela_turmma` (linhas 468 e 500) agora filtram também pela função. Antes, a de baixo apagava toda linha global de qualquer função. Agora seguem o mesmo filtro de `ferramentas-rubrica.int.test.ts` e de `extrair-pdf.int.test.ts`.
- **Caso da escola B no teste da rubrica.** Em `apps/api/src/artefato/ferramentas-rubrica.int.test.ts`, linhas 463 a 465, o caso deixou de esperar só o 202 e passou a esperar a execução terminar como `concluida` e sem erro. É uma prova mais forte de que a escola B segue funcionando. `execucaoTerminada` já vem importado na linha 10.
- **Título do teste do worker.** Em `apps/worker/test/extrair-pdf.int.test.ts`, linha 1258, o novo título agora bate com o que o teste verifica: `(execucoes(daOutra)).length > 0` igual a `!emTodas`.
- **`refazOsRecortes`.** A explicação de que ele não tem caso próprio aparece igual no `2_task.md`, pergunta 1, e no `cenarios.md`, linha RF8. Ele chama o mesmo `funcaoEstaAtiva` (em `apps/worker/src/processors/agendar-classificacao.ts:164`) que os quatro consumidores que têm teste por origem. É só documentação, sem divergência escondida.
- **`docs/modelo-de-dados.md`.** O texto diz que a tabela é lida só pela porta e pela leitura do titular, e escrita só pelo `GovernancaRepository`. É o que a cerca de `apps/api/test/architecture.test.ts` verifica (linhas 315 a 323 e 726 a 745).
- **Recomendações da 1ª rodada.** As que eram minhas (o `requireEscolaId()` solto e os avisos de `Agentes.tsx`, `Time.tsx` e `TurmaHoje.tsx`) estão na tabela "Recomendações sem aplicar". A primeira vai ao `TODO.md` com dono, e as telas ficam com as tarefas 5.0 e 7.0. As duas novas entradas do `TODO.md` dizem a origem, o dono e o momento.

## test-engineer · 2ª rodada · APROVADO · 2026-12-17 01:43:02 · `tasks/prd-agentes/2_task.md`

VEREDITO: APROVADO

Cenários exigidos: os mesmos da 1ª rodada, e esta rodada não traz cenário novo. São eles:
- A Turmma suspende uma função, só na escola ou em todas, sem linha da coordenação. Isso vale para o `POST` da ferramenta, para a execução `pendente` depois do 202 (A e B) e para a classificação (rotina das 19h, extração do PDF, `POST` e comando de reclassificar).
- A escola criada depois da suspensão em todas já nasce suspensa.
- O Tutor com um turno em voo.
- A Governança com as duas origens juntas.
- O `GET /v1/time`.
- A cerca de arquitetura.
- O isolamento: a outra escola segue quando a suspensão é só da escola A ou da C.

Cobertos: todos, como na 1ª rodada. O diff desde então (`/tmp/claude-1000/s/333012681847/scratchpad/diff-2.0-r2-para-revisores.txt`) não muda código de produção, e cada mudança nos testes deixa o teste igual ou mais forte.
- **`apps/api/src/artefato/ferramentas-rubrica.int.test.ts:463-465`:** a escola B, quando a suspensão é só da A, antes só esperava a fila ficar parada (`fila.ociosa()`). Agora o teste confere o resultado: a execução de B termina com `estado: 'concluida', erro: null`. Se o escopo da suspensão vazasse para B, o caso fica vermelho, o que antes não acontecia.
- **`apps/api/src/artefato/artefato.int.test.ts:468` e `:500`:** a limpeza agora apaga só as funções do próprio caso. Isso não muda nenhuma asserção, e o caso deixa de apagar linhas globais de outras funções.
- **`apps/worker/test/extrair-pdf.int.test.ts:1259`:** só o nome do caso mudou, e agora descreve o que a linha 1276 confere. O documento da tarefa (`tasks/prd-agentes/2_task.md:66` e `:163`) e o filtro da mutação citam um prefixo do nome, que continua igual, então os dois ainda acham o caso.
- **`2_task.md` e `cenarios.md`:** o texto novo deixa a mudança de recorte (`refazOsRecortes`, pelo `PATCH`) explícita e diz que ela usa a mesma `funcaoEstaAtiva` dos quatro consumidores que têm caso próprio. A chamada já existia e a cláusula nova está dentro de `funcaoEstaAtiva`, cuja mutação já tem bloco.

Rodei os casos alterados com `npx vitest run` e todos passaram:
- `ferramentas-rubrica.int.test.ts`, filtro "suspendendo a conversa e as ferramentas": 2 passaram.
- `artefato.int.test.ts`, filtro "FUNCAO_SUSPENSA": 5 passaram.
- `extrair-pdf.int.test.ts`, filtro "suspende a classificação, sem linha da coordenação": 2 passaram.

Não há `.skip` novo, teste comentado nem mock que esconda a regra. A IA segue no adaptador falso (`comModelo`). Nenhum arquivo foi alterado.

Bloqueantes: nenhum.

Recomendações:
- **`refazOsRecortes`:** a mudança de recorte pelo `PATCH`, em `agendar-classificacao.ts`, não tem caso próprio para a suspensão. Se alguém tirar a chamada a `funcaoEstaAtiva` só ali, nenhum teste falha. A chamada é anterior a esta tarefa, então isso não bloqueia. Vale um caso de uma linha na 3.0, junto do caso "a Turmma suspende no meio do `reclassificar-escola`", que já ficou para lá.
- **Escola B nos casos da coordenação:** `apps/api/src/artefato/ferramentas-rubrica.int.test.ts:433-434` (B com a suspensão da coordenação) ainda só espera a fila parar, com `fila.ociosa()`. Dá para aplicar ali a mesma troca da linha 465, que confere `concluida`.
