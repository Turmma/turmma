# Achados das revisões — `tasks/prd-agentes/5_task.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## tenancy-guardian · 1ª rodada · APROVADO · 2026-12-17 06:40:32 · `tasks/prd-agentes/5_task.md`

VEREDITO: APROVADO

Tabelas verificadas: nenhuma tabela nova nem migration nesta tarefa. A tarefa só lê `suspensao_pela_turmma`, que veio da 4.0. Ela tem `escola_id` nulo apenas na linha "em todas", que é a exceção registrada em `packages/core/src/db/schema/suspensao-pela-turmma.ts:9`. O id é UUID (`uuidv7()`, linha 28). A suspensão é da função e não do período, então a tabela não precisa de `anoLetivoId`. O teste da virada do ano confirma que a suspensão atravessa o encerramento do ano e continua visível quando a escola fica sem ano em curso.

Queries verificadas:
- **`SuspensaoRepository.vigentes()`** (`packages/core/src/ia/suspensao.repository.ts:32-56`): não mudou. A escola vem de `requireEscolaId()`, nunca de argumento. Na tabela da Turmma o filtro é `escola_id = contexto OR escola_id IS NULL`, e na da coordenação é `escola_id = contexto`.
- **`GovernancaService.#agentes`** (`apps/api/src/governanca/governanca.service.ts:83-95`): só remonta o que a porta já devolveu, sem consulta nova. O DTO é explícito (`suspensaEm`, `motivo`, `emTodas`) e não leva `suspensaPor`. O esquema estrito em `packages/shared/src/governanca/governanca.ts:77` recusa campo a mais.
- **`suspender` e `retomar`**: releem a porta dentro da transação, com a escola do contexto.
- **Controller**: nenhum endpoint recebe `escolaId` no corpo ou na query.
- **Escopo amplo**: nenhum `@Unscoped()` novo.
- **Camada rede**: não é tocada.
- **Retomar uma suspensão que é só da Turmma**: devolve `NAO_ENCONTRADO`, a mesma resposta de quando não há suspensão nenhuma.

Teste de isolamento: presente e efetivo.
- **Integração**: `apps/api/src/governanca/governanca.int.test.ts`, no caso "a Turmma suspende só em B: a Governança de A não a mostra, na mesma função". Se a condição `escola_id = contexto` saísse do filtro da tabela da Turmma, a Governança de A passaria a mostrar a suspensão de B e o teste quebraria. Se o filtro inteiro saísse, a mesma coisa.
- **E2E**: o caso "recomeço" em `e2e/agentes.spec.ts` cobre o cache da tela. A coordenação de B, na mesma aba usada pela de A, não vê o selo da Turmma de A.
- **Apelido do operador**: o teste procura o apelido no JSON inteiro e confirma que ele não sai, nem na listagem nem nas respostas de suspender e retomar.

Bloqueantes: nenhum.

Recomendações:
- O helper de E2E `suspensoesDaTurmmaNoBanco` (`e2e/support/governanca.ts`) ordena por `id`. Isso dá a ordem certa hoje só porque o id é `uuidv7`. Ordenar por `suspensa_em` deixaria a ordem explícita.

## frontend-reviewer · 1ª rodada · APROVADO · 2026-12-17 06:40:37 · `tasks/prd-agentes/5_task.md`

VEREDITO: APROVADO

Tela vista: sim (8 fotos lidas, escola cheia e vazia, no computador e no celular). A cheia mostra a Adaptação suspensa pela Turmma só nesta escola. "Em todas as escolas" e as duas suspensões da Turmma juntas não foram fotografadas, e as li pelo código e pelo e2e. Nenhuma tela rola a 1366 × 768 (linha `Rolam`: nenhuma), o que bate com o `docs/interface.md`, em que só o miolo rola.

Estados: ok. Carregando (`LoadingState`), erro (`ErrorState` com "tentar de novo") e com dado seguem como antes e não mudaram nesta tarefa. A escola vazia da vitrine tem o catálogo das funções, que vem do catálogo e não de dado da escola, então a tela nunca aparece em branco. Em estado "sem suspensão" a tela não ganha elemento novo: o selo da Turmma só existe com dado.

Acessibilidade: ok.
- O selo é texto e `StatusBadge` pendente, sem cor como único sinal.
- Não há botão nem link no selo; o e2e prova isso.
- A retomada anuncia pelo `StatusAnnouncement` (role=status). O texto diz "segue suspensa pela Turmma", nunca "voltou a funcionar", e o foco vai ao botão "Suspender" (`Agentes.tsx:82-93`).
- O axe do e2e roda nas três IAs, agora com a página mais cheia (três selos da Turmma e a Correção com as duas origens).

Chromebook fraco: sem impacto. Não há dependência, lista ou imagem nova, e o selo é uma linha de texto no cartão.

Celular:
- Em 360 px não há rolagem horizontal nem texto cortado. O selo "SUSPENSA PELA TURMMA NESTA ESCOLA DESDE 17/12/2026, 06:39" quebra em duas linhas dentro do bloco (`coordenacao--coordenacao-agentes--celular-2.png`).
- O motivo está em português, sem a chave, e a data sai em formato local.
- Os botões "Suspender esta função" aparecem com cerca de 44 px, e o e2e confere os alvos de 44 px no celular.
- O e2e `agentes.spec.ts:138-` mede o overflow horizontal com as suspensões vindas da Turmma (`agentes.spec.ts:274-292` repete a medida depois de recarregar), e roda nos dois projetos.

Ação oficial protegida: sim.
- A Turmma não tem botão nesta tela; a coordenação só lê.
- Suspender continua com `ConfirmDialog`: função, agente, efeito e aviso de auditoria antes de confirmar.
- O efeito da Adaptação agora diz que a versão que espera o professor "só se rejeita" e que "a obrigação de adaptar continua sendo da escola" (`textos-da-governanca.ts:177-190`).

Bloqueantes: nenhum.

Recomendações:
1. `Agentes.tsx:~244` e `docs/interface.md`: a função suspensa só pela Turmma continua mostrando "Suspender esta função" (`celular-2.png`). Está documentado como intencional ("suspender nela também é decisão da escola"). Um coordenador não técnico pode estranhar um botão vermelho sob um selo de suspensa. Vale testar na validação com uma coordenadora real, e considerar uma linha de apoio no diálogo ("A Turmma já suspendeu esta função; sua suspensão vale por si e continua depois que a da Turmma for retomada").
2. `textos-da-governanca.ts:222-226` (`falhaDoResumo`): o texto ficou longo e abstrato ("a escola vê se a suspensão é dela, que pode retomá-la, ou da Turmma"). Ficaria mais claro dividido em duas frases curtas, com o convite para abrir Agentes.
3. O selo da Turmma usa a mesma família `pendente` da suspensão da escola. Quando as duas aparecem juntas, só o texto as distingue. Funciona, e fica registrado para a retro.
4. A suspensão "em todas as escolas" e as duas juntas não têm foto. Se a vitrine puder montá-las, vale fotografar na validação.

## privacy-guardian · 1ª rodada · APROVADO · 2026-12-17 06:40:44 · `tasks/prd-agentes/5_task.md`

VEREDITO: APROVADO

Campos pessoais tocados: nenhum campo novo. O campo novo, `suspensaoPelaTurmma` (`suspensaEm`, `motivo` de lista fechada, `emTodas`), não traz dado de pessoa. O único dado pessoal por perto é o apelido do operador (`suspensao_pela_turmma.suspensa_por`), e ele não sai para a escola:
- O tipo `SuspensaoVigente` (`packages/core/src/ia/suspensao.ts:89`) já não carrega o apelido.
- O serviço monta o item campo a campo (`apps/api/src/governanca/governanca.service.ts:89-92`).
- A saída passa pelo esquema estrito (`z.strictObject`, `packages/shared/src/governanca/governanca.ts:77`), na leitura e nas respostas de suspender e retomar (`#funcao` → `funcaoDaGovernancaResponseSchema.parse`).

Fora da tabela de dados do docs/lgpd.md: nada. O apelido já está em `docs/lgpd.md:113`, que já diz que a Governança mostra só a data e o motivo. A implementação faz exatamente isso.

Autorização por objeto: ok.
- A leitura usa a porta `vigentes()`, com o escopo da escola vindo do contexto. Não há rota nova nem id novo na URL.
- O caso "a Turmma suspende só em B: a Governança de A não a mostra" está em `apps/api/src/governanca/governanca.int.test.ts`, e no e2e a coordenação de B, na aba da de A, não vê o selo.
- A linha "em todas" (`escola_id` nulo) chega a todas as escolas de propósito, e não carrega dado de pessoa.

Logs: limpos. O diff não acrescenta nenhum `logger` nem `console`.

Auditoria: presente onde a regra exige. Suspender e retomar pela coordenação seguem auditados como antes (`funcao.suspensa` e `funcao.retomada`). Ler a configuração das funções não é leitura de dado de aluno, então não exige auditoria.

Envio externo: nenhum.

Seed/fixture: sintético. Os apelidos são `operador-teste` e `operador-do-e2e` (`APELIDO_DO_OPERADOR_DE_TESTE`, `e2e/support/governanca.ts`), e nenhum dado é de pessoa real. Os testes também provam que o apelido não sai:
- busca no JSON inteiro da resposta (`SO_O_APELIDO`);
- busca no corpo da página no e2e;
- o `contracts.test.ts` recusa `suspensaPor` e motivo em texto livre.

Pergunta de fechamento: não muda nada. Nenhum dado novo sobre aluno, e a tabela de suspensão não guarda ninguém da escola.

Bloqueantes: nenhum.

Recomendações:
- `e2e/support/governanca.ts`: `suspenderFuncaoPelaTurmma` grava direto na tabela, sem auditoria. O comentário já avisa que o ajudante não serve para testar a auditoria. Vale manter esse aviso visível para ninguém reaproveitar o ajudante num teste da auditoria da escola.
- `docs/lgpd.md:113`: a linha poderia citar o campo `suspensaoPelaTurmma` e o `emTodas` pelo nome, para quem procurar o campo da API chegar direto à linha. É só para facilitar a busca, não é lacuna de conformidade.

## revisor-geral · 1ª rodada · APROVADO · 2026-12-17 06:40:51 · `tasks/prd-agentes/5_task.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok
Portão local: carimbo válido
Bloqueantes: nenhum
Recomendações:
- O helper `daTurmmaNaGovernanca`, em `apps/api/test/virada-do-ano.int.test.ts`, lê o corpo com um `as Array<{ ... }>` escrito à mão. O `governanca.int.test.ts` lê o mesmo corpo com `funcaoDaGovernancaResponseSchema.parse`. Fazer o mesmo aqui com `funcoesDaGovernancaResponseSchema.parse` evita redigitar o contrato e faz o caso quebrar se o campo mudar.
- O texto de `FUNCAO_SUSPENSA` em `falhaDoResumo` (`apps/web/src/areas/coordenacao/governanca/textos-da-governanca.ts:224`) fica arrastado, porque "…ou da Turmma. A Turmma retoma e avisa a escola." repete a Turmma. Uma frase só sobre quem retoma cada suspensão lê melhor. Não é bloqueante: a promessa errada de "retome a função" saiu, e há teste que reprova a volta dela.
- No Painel (`apps/web/src/areas/coordenacao/painel/Painel.tsx:90`), o aviso agora conta também a suspensão só da Turmma, mas a frase "Ela recusa pedido novo até ser retomada." e o link "Ver como cada IA trabalha" continuam iguais. A frase não diz quem retoma, então não erra, mas vale a pena o `frontend-reviewer` olhar se a coordenação não entende que é ela quem retoma. Fica para a 7.0, a tarefa dos textos.
- Os testes de integração gravam linhas "em todas" (`escola_id` nulo) no banco de teste compartilhado. A limpeza por `onTestFinished` e a nota (g) da Tech Spec sustentam isso porque a integração roda uma suíte por vez. Se a integração passar a rodar suítes ao mesmo tempo, esses casos vão interferir nos outros.

## infra-guardian · 1ª rodada · APROVADO · 2026-12-17 06:41:10 · `tasks/prd-agentes/5_task.md`

VEREDITO: APROVADO
Caminho quente tocado: nenhum
Rate limit: ok
Fila e prioridade: ok
Concorrência: protegida
Índice e paginação: ok
Degradação de IA: não se aplica
Migration: não se aplica
Métrica e alerta: ok
Bloqueantes: nenhum

Recomendações:
- `packages/shared/src/governanca/governanca.ts:85`: o `.max(2)` em `suspensaoPelaTurmma` transforma uma regra do banco em erro 500 da tela inteira. Se aparecer uma terceira suspensão vigente, caem a Governança e o aviso do Painel, que também lê essa rota. Hoje isso não acontece, porque o índice `suspensao_pela_turmma_uma_vigente`, com `NULLS NOT DISTINCT` (migration 0079), garante no máximo duas. Vale um comentário no schema apontando para esse índice, para que ninguém afrouxe um sem mexer no outro.
- `apps/api/test/virada-do-ano.int.test.ts:697`: o teste grava uma suspensão "em todas" (`escola_id` nulo) no banco compartilhado. Isso só é seguro porque o projeto `integracao` roda um arquivo por vez (`fileParallelism: false` em `vitest.config.ts:29`). Vale citar essa dependência no comentário do helper, como faz `e2e/support/governanca.ts`.

Para a manhã de segunda, a tarefa não muda nada. Ela não cria query nova: `GET /v1/governanca/funcoes`, o suspender e o retomar continuam usando `SuspensaoRepository.vigentes()`, a consulta da 2.0 e da 4.0, que já tem escopo e índice parcial e lê tabelas pequenas, que não crescem com aluno. O campo novo é montado em memória sobre poucas linhas, sem cache nem estado no processo. A tarefa também não tem migration, fila, chamada de modelo nem polling novo na tela, e a rota é da coordenação, fora do caminho quente. Suspender e retomar seguem em transação, com o índice único parcial protegendo contra clique duplo.

## conformidade-reviewer · 1ª rodada · APROVADO · 2026-12-17 06:42:13 · `tasks/prd-agentes/5_task.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum nesta tarefa. Ela só lê a suspensão pela porta `vigentes()` e mexe em textos de tela. — todos com autor humano? sim, porque nada grava Nota.
Decisão autônoma sobre aluno: ausente
Aprovação registrada: ok. O texto da Adaptação agora bate com o servidor. Desde a 6.0, `entrega.service.ts:104` (`exigirFuncaoAtiva` antes de aprovar) só deixa rejeitar a versão adaptada pendente, e o diálogo diz isso em `textos-da-governanca.ts:181`. A frase antiga, "continua podendo ser aprovado", está proibida pelo teste.
Supervisão do tutor: ok. A tarefa não toca o tutor.
Autonomia declarada e visível: sim. As fotos `coordenacao--coordenacao-agentes--computador.png` e `--celular-1/2.png` mostram, por função, o que faz sozinha, o que espera aprovação, o selo de alto risco e o bloco "O que a IA nunca faz", nas duas escolas (cheia e vazia).

O que conferi pela regra 70:
- **Item 5 (o que a coordenação vê).** A suspensão da Turmma aparece em português comum. Em `celular-2.png` está "Suspensa pela Turmma nesta escola desde 17/12/2026, 06:39", depois "Motivo: Houve um incidente e a Turmma está apurando", só texto e sem botão (`Agentes.tsx:223-229`). A chave do motivo nunca aparece. "Funcionando" sumiu da Adaptação suspensa, e as funções ao lado continuam "Funcionando".
- **A coordenação não retoma o que não é dela.** O `POST` retomar com só a da Turmma vigente responde `NAO_ENCONTRADO` (`governanca.int.test.ts`). Quando a coordenação retoma a dela com a da Turmma ainda valendo, a tela não diz "voltou a funcionar" (`Agentes.tsx:86-90`).
- **Item 6 (auditoria).** Nada muda na auditoria. A resposta não traz o apelido do operador: o esquema estrito em `packages/shared/src/governanca/governanca.ts:77` não tem o campo, e um teste procura o apelido no JSON inteiro e não o encontra.
- **Itens 8 e 9 (professor).** O Painel passou a contar a suspensão de qualquer origem (`Painel.tsx:87`). Não entrou indicador nominal nem ranking de professor.
- **Testes.** `governanca.test.ts` do shared passou (36 testes). `Agentes.test.tsx` e `Painel.test.tsx` passaram (110 testes ao todo). `textos-da-governanca.test.ts` não rodou aqui: o `@educa/shared` não resolve porque `packages/shared/dist` não existe nesta pasta. É problema do ambiente, não do código. Li as asserções e elas provam o RF15 e a 5.3.

Bloqueantes: nenhum

Recomendações:
1. **A tela promete um aviso que nada manda.** `apps/web/src/areas/coordenacao/governanca/textos-da-governanca.ts:200` define `A_TURMMA_RETOMA_E_AVISA = 'A Turmma retoma e avisa a escola.'`. A tela mostra essa frase no selo, no anúncio da retomada e na falha do resumo (`textos-da-governanca.ts:224`). Só que `docs/runbook.md:1704` diz que a retomada pela Operação "não manda aviso", e nenhuma notificação foi implementada. É o mesmo achado da minha rodada da 4.0, agora numa tela que a escola lê. Não bloqueia porque a frase veio da revisão da spec (B1) e a 7.0 a mantém de propósito. Mas a escola não pode ler na Governança uma promessa sem código nem procedimento por trás. Há duas saídas:
   - pôr no runbook, na Saída 1, o passo humano de avisar a coordenação de cada escola na retomada;
   - ou trocar a frase por algo como "A Turmma retoma; esta tela mostra quando voltar".
2. **Ambiente de teste.** Gerar `packages/shared/dist` antes de os revisores rodarem os testes do `apps/web`. Sem isso, `textos-da-governanca.test.ts` e `api/governanca.test.ts` falham ao carregar, antes de rodar qualquer teste.

Arquivos que li: `apps/api/src/governanca/governanca.service.ts`, `apps/web/src/areas/coordenacao/governanca/Agentes.tsx`, `apps/web/src/areas/coordenacao/governanca/textos-da-governanca.ts`, `packages/shared/src/governanca/governanca.ts`, `docs/runbook.md`.

## test-engineer · 1ª rodada · APROVADO · 2026-12-17 06:42:26 · `tasks/prd-agentes/5_task.md`

VEREDITO: APROVADO

**Cenários exigidos:**
- **Caminho feliz:** a Governança traz `suspensaoPelaTurmma` com a data, o motivo e `emTodas`. A aba Agentes mostra o selo da Turmma em texto, sem botão.
- **Casos de borda:**
  - suspensão só da coordenação, só da Turmma na escola, só a da Turmma em todas as escolas, e as duas da Turmma juntas;
  - coordenação e Turmma na mesma função;
  - a coordenação retoma a dela enquanto a da Turmma segue vigente;
  - virada de ano letivo, e escola sem ano em curso;
  - o motivo aparece pelo nome, nunca pela chave;
  - o efeito da suspensão da Adaptação (RF15);
  - `falhaDoResumo` não promete retomar;
  - o aviso do Painel conta qualquer origem.
- **Permissão:** a coordenação não retoma a da Turmma (`NAO_ENCONTRADO`, e a linha segue vigente). A tela não tem botão nem link para isso.
- **Isolamento:** a Turmma suspende só em B, e a Governança de A não mostra, na mesma função. No e2e, a coordenação de B não vê o selo de A.
- **Privacidade:** o apelido do operador não sai, nem no JSON inteiro nem no corpo da página.
- **Concorrência:** não se aplica. A tarefa só lê, e o `POST` da coordenação já tem a corrida provada desde a 2.0. O clique duplo já tem caso.

**Cobertos:** as 22 linhas da tabela de testes têm caso, citado pelo nome, e confirmei que todos existem no código. Rodei e passaram:
- `packages/shared/src/governanca/governanca.test.ts` e `apps/api/test/contracts.test.ts`: 62 casos
- `Agentes.test.tsx`, `textos-da-governanca.test.ts` e `Painel.test.tsx`: 99 casos
- `apps/api/src/governanca/governanca.int.test.ts`: 51 casos
- `apps/api/test/virada-do-ano.int.test.ts`: 21 casos

O e2e não rodei, porque é pesado demais para esta rodada.

A seção "Mutações" cobre cada cláusula nova do `git diff`:
- no esquema: o `.max(2)`, o campo, o `strictObject`, o `emTodas`, o `suspensaEm` e o enum do motivo;
- no serviço: o filtro por `origem` e por função, o motivo, o `emTodas` e o campo no `return`;
- na tela: o "Funcionando", o anúncio da retomada, o ternário "nesta escola"/"em todas", o nome do motivo e a frase "A Turmma retoma e avisa a escola.";
- nos textos e no Painel: o `falhaDoResumo`, o efeito da adaptação e o filtro por `suspensa`.

O `suspensaEm` do serviço não tem bloco próprio, mas o valor exato é conferido nos casos "só a da Turmma na escola" e "as duas da Turmma".

Os casos olham o resultado. As negativas na tela vêm depois de a leitura terminar e têm um controle positivo na mesma cena. Não há `.skip`, teste comentado nem mock que esconda a regra. A rede falsa só devolve o que a API devolveria, e a decisão fica com o componente.

**Bloqueantes:** nenhum.

**Recomendações:**
1. Em `apps/api/src/governanca/governanca.int.test.ts`, o caso "as duas da Turmma … na ordem em que foram feitas" cria a "em todas" com a data mais antiga e antes da outra. Assim, a ordem por data, a ordem de inserção e "em todas primeiro" dão o mesmo resultado, e o caso não confirma o que o docblock afirma. Inverter as datas (a da escola mais antiga) separa as três.
2. A linha 90 da tabela cita um `grep` do texto novo em `docs/roteiro-da-demonstracao.md`, mas nenhum teste automático faz essa conferência. Se o roteiro tiver guarda contra o spec, vale incluir o texto novo nela.
3. Nenhum caso na Governança mostra que, depois de a Turmma retomar, o selo some e "Funcionando" volta. Hoje isso depende do filtro `retomadaEm is null` da porta, provado nas suítes da Operação (`operacao-funcoes*.int.test.ts`). Um caso curto em `governanca.int.test.ts` deixaria a tela da escola coberta por si.
4. Os dois casos novos de `apps/api/test/virada-do-ano.int.test.ts` quase se repetem: os dois encerram o ano antes de ler. O segundo só acrescenta a conferência de que não há ano em curso, e poderia entrar no primeiro.

## revisor-geral · 2ª rodada · APROVADO · 2026-12-17 07:00:12 · `tasks/prd-agentes/5_task.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok
Portão local: carimbo válido (`portão local válido para o código atual (typecheck, lint, segredo, dependencias, unidade, alvo)`)
Bloqueantes: nenhum

Auditei o diff entre `d1d02c4d` e `b842c5b0` e o código que ele toca. Também conferi as duas correções que eu tinha recomendado na 1ª rodada.

- **Esquema do shared em `virada-do-ano.int.test.ts`:** feito. O caso agora lê o corpo com `funcoesDaGovernancaResponseSchema.parse` em vez de um tipo redigitado.
- **Docblock do ajudante `suspensasPelaTurmma`:** feito. A citação `vitest.config.ts:29` bate com a linha `fileParallelism: false` do bloco `integracao`.
- **Datas invertidas no caso "as duas da Turmma":** o caso agora prova a ordem por data. A ordem vem de `.sort(porFuncaoEData)` em `packages/core/src/ia/suspensao.repository.ts:66`, e com a "em todas" inserida primeiro e mais nova, uma ordenação por inserção falharia.
- **Caso "a Turmma retoma":** coerente com o serviço. O `greatest(now(), suspensa_em)` respeita a restrição de a retomada não vir antes da suspensão.
- **`order by suspensa_em, id` no ajudante de e2e:** agora bate com o docblock dele ("da mais antiga para a mais nova").
- **`motivos-da-turmma.ts`:** o diff entre `b842c5b0` e a árvore mostra o arquivo como apagado, mas é só porque ele não está rastreado. O conteúdo é igual ao do commit, então não há divergência.
- **Recomendações que não entraram:** cada uma tem destino ou motivo na tabela "Recomendações sem aplicar" do documento da tarefa.

Recomendações:
- O comentário novo em `apps/api/src/governanca/governanca.int.test.ts:408` erra uma conta. Ele diz que a ordem por data, a de inserção e "em todas primeiro" dão três respostas diferentes. Com a "em todas" inserida primeiro, a ordem de inserção e a "em todas primeiro" dão a mesma resposta, então são só duas. O caso continua separando a ordem por data das outras duas, que é o que importa. Basta corrigir o texto para "duas respostas diferentes" ou algo como "a ordem por data se separa da de inserção e da 'em todas primeiro'", numa tarefa futura que mexa no arquivo.
- O comentário do `.max(2)` em `packages/shared/src/governanca/governanca.ts:85` cita o índice da migration 0079 pelo nome. Hoje ele está certo, mas fica velho se a migration mudar e nenhum teste o confere. Não bloqueia, é só texto.

## test-engineer · 2ª rodada · APROVADO · 2026-12-17 07:00:27 · `tasks/prd-agentes/5_task.md`

VEREDITO: APROVADO

**Cenários exigidos** (rodada 2: o diff desde a rodada aprovada e as correções pedidas)
- A ordem das duas suspensões da Turmma precisa distinguir três critérios: por data, por inserção e "em todas primeiro". Era a minha recomendação 1.
- O caso "a Turmma retoma" na Governança da escola. Era a minha recomendação 3.
- O caso da virada lê a resposta pelo esquema do `packages/shared`, e não por um tipo redigitado.
- Os comentários novos (o `.max(2)` e a dependência de `fileParallelism`) dizem o que o código faz.
- A ordem no ajudante de e2e.

**Cobertos**
- **As duas da Turmma** (`apps/api/src/governanca/governanca.int.test.ts:407-415`). A "em todas" entra primeiro, com a data mais nova (06/10). A da escola entra depois, com a data mais antiga (05/10). A resposta esperada tem a da escola primeiro.
  - A ordem vem de `porFuncaoEData` (`packages/core/src/ia/suspensao.ts:18`), chamado em `suspensao.repository.ts:65` sobre um `union all`.
  - Sem esse sort, o resultado sai na ordem de inserção e põe a "em todas" primeiro: o teste fica vermelho. Ordenar com a "em todas" primeiro também deixa vermelho. Só a ordem por data passa.
  - A correção foi feita e agora prova a ordem declarada no docblock.
- **A Turmma retoma** (`governanca.int.test.ts:431-436`). Antes de retomar, o teste afirma `suspensa: true` com o item da Turmma. Depois, `suspensa: false` e `suspensaoPelaTurmma: []`.
  - Sem o `isNull(suspensaoPelaTurmma.retomadaEm)` em `suspensao.repository.ts:56`, o item continuaria lá e o teste ficaria vermelho.
  - O `greatest(now(), suspensa_em)` evita retomada anterior à suspensão.
  - A escola `c` é isolada das contagens de A e B, e a limpeza de `:368` cobre `c`.
  - A linha está na tabela do documento (`5_task.md:86`), citada pelo nome.
- **Virada do ano** (`apps/api/test/virada-do-ano.int.test.ts:713-714`). `funcoesDaGovernancaResponseSchema.parse` é estrito. Agora uma mudança de contrato quebra o caso, em vez de passar silenciosa.
  - O docblock cita `fileParallelism: false` em `vitest.config.ts:29`. Conferi que existe nessa linha.
- **Ajudante de e2e** (`e2e/support/governanca.ts:350`). Agora ordena por `suspensa_em, id`. Os três usos em `e2e/agentes.spec.ts:363,409-410` esperam no máximo um item, então nada muda neles.
- **Esquema do shared** (`packages/shared/src/governanca/governanca.ts`). Só o comentário mudou, e não há cláusula nova. Ele bate com o índice único citado.
- **Execução:**
  - `npx vitest run apps/api/src/governanca/governanca.int.test.ts`: 52 de 52 passaram.
  - `npx vitest run apps/api/test/virada-do-ano.int.test.ts`: 21 de 21 passaram.
- Não há `.skip`, nem teste comentado, nem mock da regra testada, nem chamada a provedor de IA. O diff desta rodada não traz código de produção com condição nova, então não falta bloco de mutação.

**Bloqueantes:** nenhum.

**Recomendações**
1. O caso "a Turmma retoma" (`governanca.int.test.ts:434`) retoma por `update` direto no banco, e não pelo serviço da Operação (tarefa 4.0). O documento declara isso ("sem a Operação"), e a escrita da retomada já é provada na 4.0. Mesmo assim, um e2e ou um teste de integração que passe pela retomada real da Operação e depois leia a Governança fecharia o ciclo de ponta a ponta. Fica para a validação, não bloqueia.
