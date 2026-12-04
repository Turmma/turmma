# Achados das revisões — `tasks/prd-correcao-e-atencao/7_task.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## tenancy-guardian · 1ª rodada · APROVADO · 2026-12-04 01:17:54 · `tasks/prd-correcao-e-atencao/7_task.md`

VEREDITO: APROVADO

Tabelas verificadas:
- `contestacao_de_questao`, com a migration `0074`, que só troca gatilhos. A tabela tem `escola_id` e `ano_letivo_id`, e o id é UUID (`uuidv7()`). A FK para `tentativa_atividade` é composta por escola, ano, aplicação e aluno. A FK para `gabarito_corrigido` também é composta, por escola, ano e id. A unicidade cobre escola, aplicação, aluno e questão.
- O gatilho novo `contestacao_de_questao_aceita_pelo_autor_da_correcao` confere escola, ano e id do registro de correção, e exige que quem assina a aceita seja quem corrigiu. Como esse registro é da mesma escola e foi conferido como equipe quando entrou, não há como assinar com pessoa de outra escola.
- Nenhuma tabela nova.

Queries verificadas:
- `ContestacaoRepository.save` (`apps/api/src/atividade/contestacao/contestacao.repository.ts:36-51`): escola e ano vêm do contexto (`requireEscolaId()`, `requireAnoEmCurso()`) e o aluno vem da sessão (`requestSessao().usuarioId`). Nada disso vem do argumento.
- `MinhaAtividadeRepository.lockParaGravar` e `diagnostico`: usam o escopo da turma do aluno (escola, ano, vínculo de aluno confirmado na turma, convocado da segunda chamada). O `diagnostico` ainda exige que a correção seja do aluno da sessão e que o lote esteja `aprovada`.
- `GabaritoRepository.registrosDaAplicacao`: filtra escola e ano do contexto e faz os joins pela escola e pelo ano. Ela passou a devolver também `id` e `corrigidoPor`. Conferi os três outros lugares que a chamam: `correcao.service.ts:188-191` monta a resposta campo a campo, e `minha-atividade.service.ts` e `encerramento.ts` não põem os campos novos em resposta nenhuma.
- O corpo é `z.strictObject({ questao, alternativa })` e não há `escolaId` no corpo nem na query string.
- O limite `rl:contestacao` conta por `token.usuarioId`, nunca por IP.
- A ordem é alcance antes de valor: `NAO_ENCONTRADO` vem antes de qualquer `ENTRADA_INVALIDA` sobre a questão ou a alternativa, e quem está de fora recebe a mesma resposta que o id inexistente.
- `@Unscoped()` não aparece. A camada rede está como `nunca` na célula nova, e a rota não tem leitura agregada.
- `tools/guardas/repositories-com-escopo.test.ts` e `apps/api/test/architecture.test.ts` passam (123 de 123).

Teste de isolamento: presente e efetivo.
- `contestacao.int.test.ts:323-351` roda os três repositórios com os ids da escola B no contexto da A, depois só com a escola trocada e depois só com o ano trocado, e confere que leem e gravam no contexto da dona. Tirando o filtro de escola de `#daMinhaTurma`, o caso "só a escola trocada" passa a achar a aplicação, então o teste quebra. Tirando o filtro de ano, o caso "só o ano trocado" quebra do mesmo jeito.
- `contestacao.int.test.ts:284-312` cobre quem está de fora: aluno da 7B, aluno da 7C, aluno de outra escola, professora, coordenação, o aluno transferido e um id aleatório. Todos recebem `NAO_ENCONTRADO`, também com a questão 9 e com a alternativa do gabarito do lote, e nada se grava.

Bloqueantes: nenhum.

Recomendações:
- `packages/core/src/atividade/gabarito.repository.ts:12-16`: `CorrecaoDoGabaritoComAutor` agora carrega `corrigidoPor`, que é id de pessoa, e esse tipo chega ao `LoteMontado` (`correcao.service.ts:38`). Hoje nada vaza, porque a resposta é montada campo a campo. Vale um teste de contrato garantindo que `GET` da correção do lote e `meu-diagnostico` não devolvem `corrigidoPor` nem o `id` do registro, para que um `...correcao` no futuro não exponha o campo.
- Para `ContestacaoRepository.save` em contexto alheio, o teste do repository (`contestacao.int.test.ts:343`) prova o isolamento pela recusa da FK (`23503`). Isso basta, mas uma linha de comentário dizendo que a FK composta é a barreira deixaria explícito por que não se espera `undefined` ali.

## conformidade-reviewer · 1ª rodada · APROVADO · 2026-12-04 01:18:03 · `tasks/prd-correcao-e-atencao/7_task.md`

VEREDITO: APROVADO

**Caminhos de escrita em Nota:** nenhum. A tarefa não grava `Nota` (que não existe, D46) nem `Correcao`, e não chama modelo. A única escrita nova é `contestacao_de_questao`. Quando ela nasce aceita, é assinada pela pessoa que corrigiu o gabarito: `decidida_por` recebe o `corrigido_por`, e o gatilho da migration 0074 confere isso. Todos com autor humano? Sim.

**Decisão autônoma sobre aluno:** ausente. A contestação que nasce aceita é consequência determinística de uma correção de gabarito feita por uma pessoa na 6.0, que já é auditada como `gabarito.corrigido`. Ela não muda acerto nem diagnóstico: o resultado recorrigido continua pendente até um professor aprovar o lote, por isso a resposta vem como `aceita_esperando`. Nada aprova, reprova ou encaminha o aluno.

**Aprovação registrada:** ok. Nenhuma saída de IA passa por esta rota. A exceção do tutor (D47) não aparece.

**Supervisão do tutor:** ok. A tarefa não toca o tutor, e nada da contestação vai para o Tutor, para o Analista nem para indicador por aluno. Não há inferência emocional nem medida de navegação.

**Autonomia declarada e visível:** sim. Nenhum agente foi tocado.

**Bloqueantes:** nenhum.

O que conferi:
- **Discursiva e redação (D55):** a resposta é o `contestacaoDoAlunoSchema` estrito (`packages/shared/src/atividade/contestacao.ts:58`). O pedido também é estrito, só com questão e alternativa, sem texto livre, e `decidida_por` não aparece em nenhuma resposta ao aluno. Não há campo, prompt nem nota sobre texto de aluno.
- **Quem assina a aceita:** a migration 0074 (`packages/core/drizzle/0074_contestacao_aceita_pelo_autor_da_correcao.sql`) deixa a autoria mais forte. Uma aceita assinada por quem não fez a correção ligada dá 23514, tanto no insert quanto no update, inclusive trocando só o registro ligado. Assim fica impossível montar autoria, como assinar com o professor da turma. A escolha (alternativa A) foi do Joaquim, em `.processo/ordens/bloqueio-7.md`, e está registrada na techspec §3.
- **Os campos novos do `GabaritoRepository`:** `id` e `corrigidoPor` não chegam a nenhuma resposta. `correcao.service.ts:191` e `minha-atividade.service.ts` escolhem os campos um a um.
- **Testes rodados:** `contestacao.int.test.ts` passou nos 16 casos e `correcao-e-atencao.int.test.ts` nos 23.

**Recomendações (não bloqueiam):**
1. Na aceita, `decidida_em` é o `now()` do insert (`apps/api/src/atividade/contestacao/contestacao.repository.ts:46`), mas a pessoa agiu antes, no `corrigido_em` do registro ligado. Quando a 8.0, a 12.0 ou o dossiê mostrarem "quem decidiu e quando" uma aceita, é melhor ler o `corrigido_em` pelo `gabarito_corrigido_id`. Assim a auditoria (regra 70, item 6) não mostra uma pessoa agindo num momento em que ela não agiu, às vezes já eliminada.
2. Na tela do professor (8.0 e 12.0), apresentar a aceita automática como "aceita pela sua correção do gabarito de <data>", e não como um ato separado. O professor precisa saber que a decisão em nome dele veio da correção que ele fez.

## infra-guardian · 1ª rodada · APROVADO · 2026-12-04 01:18:07 · `tasks/prd-correcao-e-atencao/7_task.md`

VEREDITO: APROVADO
Caminho quente tocado: nenhum. É uma rota do aluno depois que o lote foi aprovado. A migration só toca `contestacao_de_questao`, que é pequena e recém-criada.
Rate limit: ok. O balde novo `rl:contestacao` dá 30 por minuto a cada aluno e fica no Redis, somado aos limites por usuário e por escola que já existiam. A resposta `JA_CONTESTADA` também conta. O teste usa dois alunos atrás do mesmo IP, e cada um tem os seus 30.
Fila e prioridade: ok. Não há job novo, e o request é curto: uma trava, duas leituras por índice e um `insert`.
Concorrência: protegida.
- Clique duplo: a restrição única `contestacao_de_questao_uma_por_aluno_na_questao` com `on conflict do nothing` resolve. Há teste com `WriteBlockTrigger` no `insert`.
- Contestar ao mesmo tempo que o professor corrige o gabarito: a contestação trava a aplicação em `for share` e a correção em `for update`. Há teste nas duas ordens.
- Não achei caminho de deadlock: a contestação trava uma única aplicação e não trava o artefato.
Índice e paginação: ok. Não há listagem nova. As leituras reaproveitam o `diagnostico` (9.0) e o `registrosDaAplicacao`, que usa o `gabarito_corrigido_questao_idx`, e as duas já tinham `EXPLAIN`. O `insert` usa a chave única, que começa por `escola_id`.
Degradação de IA: não se aplica, a rota não chama modelo.
Migration: compatível. A `0074` só troca gatilhos, sem coluna, índice ou check, e usa `SET LOCAL lock_timeout = '5s'` numa tabela pequena. O código da 6.0 (`apps/api/src/atividade/gabarito/gabarito.repository.ts:174`) grava `decidida_por` com o usuário da sessão, que é o mesmo `corrigido_por`, então continua passando no gatilho novo.
Métrica e alerta: ok. A rota está fora do caminho quente e não cria alerta novo.
Bloqueantes: nenhum.
Recomendações:
- O `@ContestacaoRateLimit` está no controller e não tem teste unitário de guard. Hoje a única prova é o caso de integração com 30 contestações por aluno. Fica como cobertura extra.
- Cada `JA_CONTESTADA` repetida ainda pega a trava `for share` e faz as duas leituras antes de cair no conflito. O balde limita isso a 30 por minuto por aluno, então não pesa. Se o reenvio da tela gerar volume de verdade, vale responder antes da trava (12.0).

Rodei o teste de integração `apps/api/src/atividade/contestacao/contestacao.int.test.ts`: passaram os 16 casos.

Arquivos auditados:
- `apps/api/src/atividade/contestacao/contestacao.service.ts`
- `apps/api/src/atividade/contestacao/contestacao.repository.ts`
- `apps/api/src/atividade/contestacao/contestacao.controller.ts`
- `packages/core/drizzle/0074_contestacao_aceita_pelo_autor_da_correcao.sql`
- `packages/core/src/rate-limit/rate-limit.guard.ts`
- `packages/core/src/rate-limit/rate-limiter.ts`

## privacy-guardian · 1ª rodada · APROVADO · 2026-12-04 01:18:19 · `tasks/prd-correcao-e-atencao/7_task.md`

VEREDITO: APROVADO

A tarefa 7.0 não cria campo pessoal novo e não manda nada para fora. A resposta ao aluno segue um contrato estrito, sem dizer quem decidiu. Quem não alcança a atividade recebe `NAO_ENCONTRADO` antes de qualquer conferência do que enviou.

Campos pessoais tocados: `contestacao_de_questao` (`aluno_id`, `questao`, `alternativa`, `decidida_por`, `decidida_em`, `gabarito_corrigido_id`), que já existiam desde a 1.0. A migration `0074` só troca gatilhos, sem coluna nova. `CorrecaoDoGabaritoComAutor` passa a levar `id` e `corrigidoPor` (`packages/core/src/atividade/gabarito.repository.ts:13-14`). Conferi os três lugares que leem esse tipo: `correcao.service.ts:191` monta só `{ nome }`, `minha-atividade.service.ts:399` só a data, e `contestacao.service.ts` não copia o autor para a resposta. O `apresentado` da validação não recebe esses campos.

Fora da tabela de dados do docs/lgpd.md: nenhum. A contestação está em `docs/lgpd.md:65` e o gabarito corrigido em `docs/lgpd.md:101`. Esta última já diz que o id do professor eliminado fica porque a contestação aceita aponta para ele.

Autorização por objeto: ok.
- `lockParaGravar` e `diagnostico` (`minha-atividade.repository.ts:272` e `:437`) filtram pela turma do aluno da sessão, pela correção dele e pelo lote `aprovada`. O repository grava escola e ano do contexto e o aluno da sessão, nunca de argumento.
- Troquei o id mentalmente e os testes cobrem cada caso com `NAO_ENCONTRADO` e nada gravado: aluno de outra turma (7B e 7C), aluno da turma que não respondeu, aluno de outra escola, professora da turma, coordenação, id inexistente, aluno transferido e escola sem ano em curso. Os testes usam a questão 9, a alternativa do gabarito e uma alternativa válida.
- A célula `minha_atividade.contestar` é `nunca` para professor, coordenação e rede (`packages/shared/src/permissao/matriz.ts:288,339,390`). "Não encontrado" e "sem permissão" respondem igual.
- A checagem da alternativa (`ENTRADA_INVALIDA`) só roda depois do alcance. Ela não revela nada que o aluno já não veja no próprio diagnóstico.

Logs: limpos. Nenhuma linha de log nova no código. A chave do Redis é `rl:contestacao:{usuarioId}`, só com id. O caso "rastro" (`contestacao.int.test.ts:440`) fixa as chaves das linhas de erro só com ids. Ele também prova que o log não contém nome, título, enunciado, a palavra "alternativa" nem "questao", e tem um controle de que o log foi mesmo capturado.

Auditoria: presente onde a regra exige. Criar contestação não é ato da regra 20, item 10. O ato que produz a aceita é a correção do gabarito, e ela já é auditada (`gabarito.corrigido`). A rota não grava nota nem aprova saída de IA.

Envio externo: nenhum. A rota não chama modelo, não usa a porta de IA e não gera `ExecucaoAgente`.

Seed/fixture: sintético ("Aluna Sintética Iara Mota", "Lista sintética …").

Ciclo de vida e pergunta de fechamento:
- A contestação sai com a tentativa (`on delete cascade`) e com a eliminação do aluno.
- Ela entra no arquivo do titular do aluno, nas duas versões, sem `decidida_por` e sem `gabarito_corrigido_id` (`packages/core/src/titular/leitura-do-titular.ts:371-383`).
- A resposta ao aluno usa o `contestacaoDoAlunoSchema`, estrito, sem quem decidiu, e sai com `no-store`.
- Nada é enviado para fora. Se a secretaria pedir tudo o que o sistema guarda sobre um aluno e para onde foi, o código responde.

Bloqueantes: nenhum.

Recomendações:
1. `docs/lgpd.md:65`: dizer por escrito que, na aceita, `decidida_por` é o `corrigido_por` do registro ligado, e que esse id continua na linha mesmo depois de o professor ser eliminado. Hoje isso só está no `techspec.md` §3, no `docs/modelo-de-dados.md` e, de forma indireta, na linha 101 do `lgpd.md`. A tabela de dados é o que a escola lê na compra.
2. A aceita que nasce na sessão do aluno grava um ato em nome do professor que corrigiu o gabarito. É desenho aprovado (bloqueio 7, alternativa A) e o arquivo do titular deixa o autor de fora. Vale registrar na AIA da correção que essa "decisão" é consequência automática de um ato humano já auditado, e não um ato novo do professor.

## revisor-geral · 1ª rodada · APROVADO · 2026-12-04 01:18:22 · `tasks/prd-correcao-e-atencao/7_task.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok
Portão local: carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo)
Bloqueantes: nenhum

**Escopo.** As subtarefas 7.1 a 7.4 e a 7.2a estão feitas. Recusar e a `situacao` na leitura (8.0) ficaram de fora, e a tela (12.0) também. A mudança em `tasks/prd-correcao-e-atencao/8_task.md` só acrescenta duas linhas de contexto para a 8.0 e não traz código.

**Aderência.** A divergência da tarefa está nos lugares certos: a aceita é assinada por quem fez a correção do gabarito, mesmo que essa pessoa tenha sido eliminada. Ela está na `techspec.md` §3 e §5.5, nas duas linhas novas de RF3 no `cenarios.md` e no `docs/modelo-de-dados.md`. A 0074 segue o texto da §3:
- `WHEN` e `UPDATE OF` conferem;
- tem `lock_timeout`;
- só troca gatilhos, então o código da 6.0 continua compatível.

**O que conferi, sem achado:**
- **Ordem das travas.** O serviço trava a aplicação em `for share` (`lockParaGravar`) e só depois confere o alcance, pelo `diagnostico`, que exige lote `aprovada` e a turma do aluno. Depois vêm a questão e a alternativa contra o gabarito do lote. Nessa ordem, quem está de fora recebe `NAO_ENCONTRADO` antes de qualquer conferência de valor.
- **A aceita.** Ela nasce do último registro da questão, ordenado por `asc(id)`, com `decidida_por = corrigidoPor` e nunca com o usuário da sessão. O caso de ida e volta (B → C → B) nasce `aberta`, como deve.
- **O campo novo do repositório.** `corrigidoPor` agora sai de `GabaritoRepository.registrosDaAplicacao`, mas não vaza. `correcao.service.ts:191` e `minha-atividade.service.ts` montam a resposta campo a campo e não o copiam.
- **O limite.** O balde é por `usuarioId`, no mesmo molde de `rl:saida-da-aba`, e não por IP.
- **Os testes.** O arquivo de testes de integração da contestação não tem `.skip`, `any` nem `TODO`.

Recomendações:
1. `apps/api/src/atividade/contestacao/contestacao.service.ts:69-70`: o serviço procura a última correção da questão à mão, mas o projeto já tem `ultimaCorrecaoDaQuestao` (`apps/api/src/atividade/correcao/lote.ts:201`) e `gabaritoEfetivo` no `core`. Com `gabaritoEfetivo(...)[questao-1] === alternativa` e depois `ultimaCorrecaoDaQuestao(registros, questao, alternativa)`, o critério fica escrito do mesmo jeito em todo lugar.
2. `contestacao.service.ts:29-39`: a `situacao` da contestação recém-gravada é montada à parte da função da §5.5. A 8.0 já registrou que precisa decidir isso. Na revisão da 8.0, conferir se ela passa a chamar a função única.
3. Caso de borda sem caminho declarado: se o gabarito do lote difere do artefato e não há nenhum `gabarito_corrigido`, a contestação nasce `aberta` mesmo marcando o efetivo. É coerente com o check de banco que liga `aceita` a `gabarito_corrigido_id`, mas a §5.5 ("o efetivo já difere do lote") não diz isso. Vale uma frase na Tech Spec.

## test-engineer · 1ª rodada · APROVADO · 2026-12-04 01:19:35 · `tasks/prd-correcao-e-atencao/7_task.md`

VEREDITO: APROVADO

**Cenários exigidos** (tabela da 7.0, `cenarios.md` §1 RF3, §2 e §3):
- **Caminho feliz:** o aluno contesta a questão 3 marcando a C com o gabarito em B; a resposta sai com `no-store`.
- **Entrada inválida (`ENTRADA_INVALIDA`):** a alternativa do gabarito, a alternativa fora de A a D, a questão inexistente e a chave a mais. Também o caso em que o gabarito do lote difere do artefato.
- **Lote sem resultado aprovado:** lote pendente, rejeitado ou sem lote.
- **Gabarito já corrigido:** a questão corrigida de B para D e de D para C, com dois autores, nasce `aceita` assinada pelo autor do último registro. Continua assim quando esse autor foi eliminado.
- **Gatilho da 0074:** 23514 para outro professor, para o registro de outro autor e para a troca só do registro. Quem corrigiu passa, também depois de eliminado.
- **Limite por aluno:** 30 por minuto no mesmo IP, contando as `JA_CONTESTADA`; a 31ª é 429; outra rota não conta.
- **Permissão e alcance:** quem está de fora (7B, 7C com a atividade aberta, o aluno que faltou, outra escola, a professora, a coordenação) e o aluno transferido.
- **Isolamento:** escola sem ano em curso, e o repository com ids da B, trocando escola e ano um de cada vez.
- **Corridas:** contestar duas vezes ao mesmo tempo, e contestar × corrigir nas duas ordens.
- **Log:** só ids na linha nova.

**Cobertos:** todos.
- Cada linha da tabela tem o seu teste, citado pelo nome exato, em `apps/api/src/atividade/contestacao/contestacao.int.test.ts` (16 casos, verdes) e `packages/core/src/db/schema/correcao-e-atencao.int.test.ts` (23 casos, verdes). A linha nova de `input-boundary-late-modules.int.test.ts` também passa.
- Os itens juntados por ponto e vírgula foram conferidos um a um:
  - "outra questão e outro aluno passam": linhas 142-144.
  - "a do artefato passa": linha 192.
  - "o aluno não recebe `decidida_por`": `toEqual` com o contrato estrito.
  - "outra rota não conta": as 5 leituras do diagnóstico antes e depois.
- Confrontei a seção "Mutações" com o `git diff`. Toda cláusula nova com condição tem bloco: service, repository, controller, decorator, guard, limitador e os gatilhos da 0074. As três linhas que o `--faltando` ainda lista têm motivo válido:
  - o `DROP TRIGGER` e o `CREATE FUNCTION` são necessários para a migration aplicar;
  - o `token === undefined` só estreita o tipo;
  - os termos de escola e ano na função e no `UPDATE OF` são barrados antes pela FK composta.
- Os blocos de corrida chegam à cláusula. O `WriteBlockTrigger` é `after` por padrão, então a segunda chamada espera de fato pela chave do índice. Sem a trava, a correção não enxerga a linha que ainda não foi gravada, e a aceita viraria aberta.
- As duas corridas são chamadas em paralelo de verdade, sem prazo de relógio. A espera é por `pg_stat_activity` e trava advisory.
- Nenhum `.skip`, nenhum teste comentado, nenhum mock de código nosso. A tarefa não chama IA.

**Bloqueantes:** nenhum.

**Recomendações:**
1. **Retry-After:** o 429 em `contestacao.int.test.ts:276` não confere o `Retry-After` que o guard monta com `retryAfterSeconds(daContestacao.msAteLiberar)`. Basta verificar que o header vem presente e positivo.
2. **Laboratório em paralelo:** no teste do limite (`contestacao.int.test.ts:274-277`) os dois alunos contestam em sequência. Uma rajada em paralelo dos dois (por exemplo, `Promise.all`) chegaria mais perto da escola barulhenta. Não bloqueia, porque a regra provada é balde por aluno e não por IP, e a mutação `'todos'` fica vermelha.
3. **A contestação "outra":** em `contestacao.int.test.ts:397`, a `outra` (marcaD) parte logo antes do `soltar()`, e nada prova que ela concorreu com a correção. A asserção final continua certa nas duas ordens. Vale dizer isso no comentário, ou esperar que ela pare na trava antes de soltar.
4. **Permissão da rota:** o `@RequirePermissao('minha_atividade', 'contestar')` do controller não tem bloco. Tirar o decorator derruba o boot (`permissao-boot-check.ts`). Já trocar a célula por outra não seria pego pela rota, porque o alcance do aluno no service responde `NAO_ENCONTRADO` a professor e coordenação de qualquer jeito. O que protege essa célula é o `matriz.test.ts` da 1.0. Vale citá-lo na autoconferência, item 12.
5. **Tamanho da atividade:** o cenário §2 fala de "questão 9 numa atividade de 8"; o teste usa uma de 5 questões. Prova o mesmo, mas convém alinhar o texto do `cenarios.md` ou o do teste.

## tenancy-guardian · 2ª rodada · APROVADO · 2026-12-04 01:36:16 · `tasks/prd-correcao-e-atencao/7_task.md`

VEREDITO: APROVADO
Tabelas verificadas: nenhuma tabela nova nesta rodada. `contestacao_de_questao` e `gabarito_corrigido` foram vistas na 1ª rodada e o diff não muda o schema nem a migration.
Queries verificadas: em `apps/api/src/atividade/contestacao/contestacao.service.ts:94-95` o código novo lê o gabarito que vale com `gabaritoEfetivo` e acha o registro com `ultimaCorrecaoDaQuestao`. As duas funções são puras (`packages/core/src/atividade/gabarito.ts:26` e `apps/api/src/atividade/correcao/lote.ts:201`). Elas só leem a lista que vem de `GabaritoRepository.registrosDaAplicacao` (`packages/core/src/atividade/gabarito.repository.ts:32-41`). Esse método filtra por `requireEscolaId()` e `requireAnoEmCurso()`, e todo join carrega a escola e o ano. A lista não sai desse escopo e nenhum parâmetro do cliente entra no escopo. O insert continua no `ContestacaoRepository.save`, que a 1ª rodada já aprovou.
Teste de isolamento: presente e efetivo. O caso do repository no `contestacao.int.test.ts` não mudou. Esta rodada só acrescentou o comentário sobre a FK composta da tentativa, e essa explicação está correta. O teste de limite agora roda os dois alunos ao mesmo tempo e ordena o resultado com `sort()`, e continua provando que um aluno não consome o balde do outro. A corrida ganhou uma espera pelas duas travas, e a asserção não ficou mais fraca.
Bloqueantes: nenhum
Recomendações:
- `packages/core/src/atividade/gabarito.repository.ts:40` ordena por `gabaritoCorrigido.id` para chegar a "da mais antiga para a mais nova". Isso só funciona se o UUID for ordenável no tempo (v7). Não é questão de tenancy e já estava assim na 1ª rodada. Vale confirmar, ou ordenar por `corrigido_em` com o `id` como desempate, porque `gabaritoEfetivo` e `ultimaCorrecaoDaQuestao` dependem dessa ordem.

## infra-guardian · 2ª rodada · APROVADO · 2026-12-04 01:36:23 · `tasks/prd-correcao-e-atencao/7_task.md`

VEREDITO: APROVADO
Caminho quente tocado: nenhum (rota de contestação do aluno, fora da sala e da prova; o diff desta rodada mexe só na lógica da aceita dentro da mesma transação e nos testes)
Rate limit: ok (o teste agora faz dois alunos contestarem ao mesmo tempo e do mesmo IP, os dois recebem 30 respostas cada, e a 31ª responde 429 com `Retry-After` maior que zero, em `apps/api/src/atividade/contestacao/contestacao.int.test.ts`. Isso prova que o limite é contado por usuário, não por IP)
Fila e prioridade: ok (não se aplica, sem job)
Concorrência: protegida (a ordem continua: `for share` na aplicação, depois `insert … on conflict do nothing`. O teste contestar × corrigir agora espera as duas contestações paradas na trava antes de soltar a correção, com `esperarNaTrava(..., 2)`, e por isso prova que as duas concorreram de fato)
Índice e paginação: ok (nenhuma query nova. `registrosDaAplicacao` é a mesma leitura da rodada 1, e `gabaritoEfetivo` e `ultimaCorrecaoDaQuestao` rodam em memória sobre o que essa leitura devolve)
Degradação de IA: não se aplica
Migration: compatível (a 0074 não mudou nesta rodada)
Métrica e alerta: ok (rota fora do caminho quente, sem alerta novo)
Bloqueantes: nenhum
Recomendações:
- `apps/api/src/atividade/contestacao/contestacao.service.ts:3` importa `ultimaCorrecaoDaQuestao` de `../correcao/lote.js`, um módulo irmão. Agora a contestação e a correção do lote dependem da mesma função. Se a 8.0 já vai concentrar a regra da `situacao` (§5.5), vale levar essa função para `packages/core/src/atividade/gabarito.ts`, junto de `gabaritoEfetivo`.
- A recomendação da rodada 1 sobre a `JA_CONTESTADA` repetida está no `TODO.md` com a condição certa: só vale se o reenvio da tela do aluno, na 12.0, gerar volume de verdade. Conferir quando a 12.0 for implementada.

## conformidade-reviewer · 2ª rodada · APROVADO · 2026-12-04 01:36:27 · `tasks/prd-correcao-e-atencao/7_task.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum novo nesta rodada. O diff não toca `Nota` nem `lancadaPor`. Todos com autor humano? sim, nada mudou desde a 1ª rodada.

Decisão autônoma sobre aluno: ausente. A contestação só nasce `aceita` quando a assina a última correção humana do gabarito da questão (`decidida_por` = `corrigido_por`). Sem essa correção, nasce `aberta`. O banco garante isso pela restrição `contestacao_de_questao_aceita_com_gabarito` (`packages/core/src/db/schema/contestacao-de-questao.ts:67`), e há teste em `correcao-e-atencao.int.test.ts:397-399`. A nota continua dependendo da aprovação do lote.

Aprovação registrada: ok. A aceita automática não é ato novo da IA nem do sistema. Ela fica ligada ao `gabarito_corrigido` de um professor, que já está auditado.

Supervisão do tutor: ok. O diff não envolve o tutor.

Autonomia declarada e visível: sim. Nada mudou nesta rodada.

Bloqueantes: nenhum.

O que conferi no diff:
- **`contestacao.service.ts:46-49`**: a troca de `registros.filter(...).at(-1)` por `gabaritoEfetivo(...)` + `ultimaCorrecaoDaQuestao(registros, questao, alternativa)` dá o mesmo resultado. Quando a questão tem registro, o gabarito efetivo é a alternativa do último registro dela, e `ultimaCorrecaoDaQuestao` devolve esse mesmo registro. Sem registro, `aceitaPela` fica `undefined` e a contestação nasce `aberta`, como antes. Ninguém além de quem corrigiu assina, nem o professor da turma nem o usuário da sessão.
- **`techspec.md` §5.5**: a frase nova ("sem `gabarito_corrigido` nasce `aberta`… a `aceita` exige o registro que a assina") bate com o código e com a restrição do banco.
- **Testes em `contestacao.int.test.ts`**: as mudanças tratam de limite, `retry-after`, concorrência e um comentário sobre a FK. Nenhuma toca a regra 70.
- **`7_task.md`**: os blocos de mutação foram atualizados para as linhas novas (`:48` e `:49`) e conferem com o código atual. A tabela de recomendações ficou registrada com destino.

Recomendações:
- Seguem de pé as da 1ª rodada, já encaminhadas na tabela da `7_task.md`. São duas. Na 8.0, ler o `corrigido_em` pelo `gabarito_corrigido_id` ao mostrar quem decidiu e quando. Na 11.0, apresentar a aceita automática como "aceita pela sua correção do gabarito de <data>".
- Um caso de integração explícito para "a alternativa marcada é o gabarito do artefato, o do lote é diferente, e a questão não tem registro: nasce `aberta`" deixaria visível na rota a frase nova da techspec. Hoje quem prova isso é a restrição do banco. É só cobertura extra, não bloqueia.

## privacy-guardian · 2ª rodada · APROVADO · 2026-12-04 01:36:33 · `tasks/prd-correcao-e-atencao/7_task.md`

VEREDITO: APROVADO

Campos pessoais tocados: nenhum campo novo nesta rodada. O diff mexe em quatro coisas:
- **Quem assina a aceita automática.** `contestacao.service.ts:47-49` agora decide pelo gabarito efetivo (`gabaritoEfetivo`) e pega a última correção da questão que deu aquela alternativa (`ultimaCorrecaoDaQuestao`). Na aceita, `decidida_por` continua sendo o `corrigido_por` do registro ligado. Nunca é o usuário da sessão nem o professor da turma.
- **Contestação sem correção registrada.** Sem `gabarito_corrigido` na questão, a contestação nasce `aberta`, e isso agora está escrito em `techspec.md` §5.5. Assim, ninguém aparece como tendo decidido algo que não decidiu.
- **Testes.** As mudanças em `contestacao.int.test.ts` só reorganizam casos que já existiam, sem dado novo:
  - o limite agora é testado com os dois alunos ao mesmo tempo, do mesmo IP;
  - a resposta além do limite traz o cabeçalho `Retry-After`;
  - a corrida espera as duas contestações paradas na trava.
- **Documentos.** Os textos da tarefa, dos cenários e da techspec foram ajustados.

Fora da tabela de dados do docs/lgpd.md: nada novo. A minha recomendação da 1ª rodada (dizer na linha da contestação em `docs/lgpd.md` que, na aceita, `decidida_por` é o `corrigido_por`, e que esse id fica na linha depois que o professor é eliminado) foi registrada em `TODO.md:5185`, com dono na 13.0.

Autorização por objeto: ok. A ordem "travar, conferir o alcance e só então validar a questão e a alternativa" não mudou. Fora do alcance a resposta continua `NAO_ENCONTRADO`, igual para quem não pode e para o que não existe. O cenário da questão 9 em `cenarios.md:77` mudou só no texto.

Logs: limpos. Não há logger nem console em `apps/api/src/atividade/contestacao/`.

Auditoria: presente, sem mudança nesta rodada. A aceita automática é consequência da correção do gabarito, que já é auditada. Fazer a AIA dizer isso continua como recomendação para a 13.0.

Envio externo: nenhum. Não há IA nesta rota.

Seed/fixture: sintético. Os testes usam escolas e alunos criados na hora.

Bloqueantes: nenhum.

Recomendações:
- A resposta do contestar (`contestacaoRecemGravada`) continua sem `decididaPor` e sem o id do `gabarito_corrigido`, e o teste estrito de contrato do 201 continua cobrindo isso. Quando a 8.0 passar a resposta para a função única da §5.5, conferir que essa função também não devolve quem decidiu ao aluno.
- Seguem valendo as da 1ª rodada já com destino: `docs/lgpd.md` na 13.0 (pelo `TODO.md`) e a AIA da correção na 13.0.

Arquivos auditados:
- apps/api/src/atividade/contestacao/contestacao.service.ts
- apps/api/src/atividade/contestacao/contestacao.int.test.ts
- apps/api/src/atividade/correcao/lote.ts
- TODO.md
- tasks/prd-correcao-e-atencao/techspec.md

## revisor-geral · 2ª rodada · APROVADO · 2026-12-04 01:36:58 · `tasks/prd-correcao-e-atencao/7_task.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok
Portão local: carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo)
Bloqueantes: nenhum

O que conferi nesta rodada:
- **O service faz o mesmo que antes.** O código novo usa `gabaritoEfetivo` e `ultimaCorrecaoDaQuestao` no lugar do `filter().at(-1)` escrito à mão (`apps/api/src/atividade/contestacao/contestacao.service.ts`, linhas 47-49). Se a questão tem registro de correção, o gabarito que vale é o do último registro. A contestação nasce `aceita` e é assinada por esse registro quando ele marca a alternativa do aluno, como antes. Sem registro, nasce `aberta`, como antes. Agora o service reusa o que o lote já tinha, em vez de ter um segundo jeito de fazer a mesma coisa.
- **A Tech Spec já descreve o caso sem registro.** O parágrafo novo da §5.5 diz que a contestação nasce `aberta` e aponta a trava do banco (`contestacao_de_questao_aceita_com_gabarito`). Não é divergência guardada só no `7_task.md`.
- **As três mutações do `7_task.md` acompanham o código novo.** Conferir se cada uma deixa o teste vermelho é do `test-engineer`.
- **Teste de limite.** Os dois alunos agora contestam ao mesmo tempo, do mesmo IP, e o teste exige `retry-after` maior que zero na 31ª. A comparação das linhas ficou independente da ordem.
- **Teste de corrida.** A nova espera de 2 conexões presas na trava confirma que a segunda contestação também concorreu. O padrão de espera não contém `for share` nem `on conflict`, como o item 10 da tarefa exige.
- **Ajustes de documento.** O item 12 da tarefa agora explica por que a célula `minha_atividade.contestar` da matriz só é provada pelo `matriz.test.ts`, e o raciocínio está certo. Os destinos das recomendações dos guardiões estão registrados, com dono, no `TODO.md` e nas tarefas 8.0, 11.0 e 13.0. A linha do `cenarios.md` só mudou de texto.

Recomendações:
- **Falta um cenário para o caso novo da Tech Spec.** Com o gabarito do lote diferente do artefato e nenhum registro na questão, a contestação que marca o efetivo nasce `aberta`. O caso não tem linha no `cenarios.md` nem teste: o caso das linhas 183-195 do `contestacao.int.test.ts` sempre tem um registro de correção. Se esse estado não pode acontecer, porque o lote só difere do artefato depois de uma correção, basta escrever isso no parágrafo da §5.5. Se pode, falta a linha no `cenarios.md` e um teste.
- **O comentário do passo 4 no service está desatualizado.** O texto ainda fala só em "última correção da questão". Vale citar o gabarito que vale (`gabaritoEfetivo`), que é o que o código compara agora.

## test-engineer · 2ª rodada · APROVADO · 2026-12-04 01:37:16 · `tasks/prd-correcao-e-atencao/7_task.md`

VEREDITO: APROVADO

**Cenários exigidos (rodada 2, só o diff desde a 1ª):**
- O service passou a usar `gabaritoEfetivo` com `ultimaCorrecaoDaQuestao`. Pedi que a regra continuasse a mesma: a contestação nasce aceita só quando o gabarito que vale é a alternativa marcada, e é assinada pela última correção da questão para essa alternativa.
- As três mutações reescritas precisam bater com o código novo e cair no teste citado.
- O limite de 30 por minuto por aluno precisa ser provado com dois alunos do mesmo IP contestando ao mesmo tempo. A 31ª precisa voltar 429 com `Retry-After`.
- Na corrida contestar × corrigir (correção primeiro), as duas contestações precisam estar de fato presas na trava antes de a correção ser solta.

**Cobertos:**
- **A refatoração do service mantém a regra.** Conferi em `packages/core/src/atividade/gabarito.ts:26`. Para cada questão, `gabaritoEfetivo` fica com a alternativa do último registro, ou com a do artefato se não houver registro. Quando o gabarito que vale é a alternativa marcada, o último registro da questão tem essa alternativa, e `ultimaCorrecaoDaQuestao` devolve esse mesmo registro.
- **As três mutações caem no teste certo**, conferidas contra o cenário de `contestacao.int.test.ts:218`. Na questão 2 o gabarito vai de B para D (professora) e de D para C (regente). Depois a questão 4 vai de D para A (professora).
  - 1ª: com `vale` lido do artefato, a contestação que marca C nasceria aberta. O teste espera aceita, então fica vermelho.
  - 2ª: sem a condição `vale ===`, a que marca D nasceria aceita, porque existe o registro (2, D). O teste espera aberta na linha 237, então fica vermelho.
  - 3ª: com `registros.at(-1)`, ela se ligaria ao registro da questão 4 e seria assinada pela professora. O teste espera o registro 1 e o regente na linha 233, então fica vermelho.
- **O limite agora tem concorrência de verdade.** Em `contestacao.int.test.ts:278` os dois alunos contestam do mesmo IP com `Promise.all`. Cada um recebe uma `CRIADA` e 29 `JA_CONTESTADA`. A 31ª volta 429 com `retry-after` maior que zero, e só ficam gravadas duas linhas, comparadas sem depender da ordem.
- **A corrida contestar × corrigir ficou mais forte.** O `esperarNaTrava(apoio, …, 2)` em `contestacao.int.test.ts:404` garante que as duas contestações estão paradas na aplicação antes de a correção ser solta. Antes, a segunda podia chegar depois e não concorrer.
- **Comentário novo no teste de isolamento do repository** (linha 348). Ele explica por que o esperado é a recusa da FK `contestacao_de_questao_tentativa_fk`. Não muda o que o teste afirma.
- **Rodei `npx vitest run apps/api/src/atividade/contestacao/contestacao.int.test.ts`:** 16 de 16 passaram.
- **Não encontrei** `.skip`, teste comentado, mock da regra nem chamada a provedor de IA.

**Bloqueantes:** nenhum.

**Recomendações:**
- O caso novo da `techspec.md` §5.5 diz que, sem `gabarito_corrigido` na questão, a contestação nasce aberta, mesmo que o gabarito do lote difira do artefato e ela marque o que vale. Esse caminho só no ramo "sem registro" não tem teste próprio. Hoje ele não acontece com o modelo de dados: o gabarito do lote só difere do artefato depois de uma correção registrada, e a restrição `contestacao_de_questao_aceita_com_gabarito` já impede o pior caso no banco. Ainda assim, vale escrever ali que ele é defensivo, para ninguém procurar um cenário que não existe.
- O teste do limite usa o balde real do Redis, com janela de 60 s que começa na primeira chamada. São 61 chamadas em poucos segundos e não vi risco de oscilar. Se um dia o balde passar a janela deslizante ou alinhada ao relógio, convém trocar para relógio falso.

Arquivos relevantes:
- `apps/api/src/atividade/contestacao/contestacao.service.ts`
- `apps/api/src/atividade/contestacao/contestacao.int.test.ts`
- `tasks/prd-correcao-e-atencao/7_task.md`
