# Achados das revisões — `tasks/correcoes/2026-12-12-lista-do-aluno-conta-discursivas.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## tenancy-guardian · 1ª rodada · APROVADO · 2026-12-12 12:02:57 · `tasks/correcoes/2026-12-12-lista-do-aluno-conta-discursivas.md`

VEREDITO: APROVADO

Tabelas verificadas: nenhuma tabela nova nem migration nesta correção. `resposta_discursiva` é tabela já existente, só lida aqui, e tem `escolaId`, `anoLetivoId` e id UUID.

Queries verificadas:
- `MinhaAtividadeRepository.list` (`apps/api/src/atividade/minha-atividade/minha-atividade.repository.ts:237-239`):
  - A nova subconsulta em `resposta_discursiva` filtra por escola, ano e aplicação, todos vindos da linha de `atividade_aplicada`. Essa linha já está presa por `#daMinhaTurma()` a `requireEscolaId()` e `requireAnoEmCurso()` (linhas 179-183, ou seja, vêm do token). O aluno vem de `requestSessao().usuarioId`.
  - `questoes` e `semObjetiva` leem só `artefato.conteudo`, e o artefato entra pelo join já escopado (`artefatoDaAplicacao`, linha 159).
- Não há parâmetro novo vindo do cliente, nem endpoint novo, nem `@Unscoped()`.
- `semObjetiva` é um booleano sobre a atividade da própria turma do aluno e não revela nada de outra escola.
- A camada rede não foi tocada.

Teste de isolamento: presente e efetivo. O teste `apps/api/src/atividade/atividade.int.test.ts:177` põe o texto da colega na mesma aplicação e o texto do próprio aluno em outra aplicação. Removendo mentalmente as cláusulas:
- Sem a cláusula do aluno, o teste quebra (`respondidas` 5 em vez de 3).
- Sem a cláusula da aplicação, o teste quebra (a redação passa a contar o texto da mista).
- As cláusulas de escola e de ano dão o mesmo resultado com ou sem elas, porque a chave estrangeira de `resposta_discursiva` para a tentativa é composta. A tarefa registra isso.

Bloqueantes: nenhum.

Recomendações:
- O teste não cobre aluno de outra escola. Cobrir seria redundante hoje, porque o filtro pelo aluno da sessão, com id UUID global, já isola. Se um dia a chave estrangeira composta de `resposta_discursiva` mudar, vale um caso com uma escola B que tenha texto na mesma posição.

## privacy-guardian · 1ª rodada · APROVADO · 2026-12-12 12:03:08 · `tasks/correcoes/2026-12-12-lista-do-aluno-conta-discursivas.md`

VEREDITO: APROVADO

Campos pessoais tocados: nenhum campo novo. A lista "Tarefas" do aluno agora conta, na própria contagem `respondidas`, também as discursivas que ele escreveu. A tela já existia e o dado é dele. `semObjetiva` é um dado da atividade, não da pessoa.

Fora da tabela de dados do docs/lgpd.md: nada. Não há migration, coluna nova nem campo pessoal novo.

Autorização por objeto: ok.
- A nova subconsulta em `apps/api/src/atividade/minha-atividade/minha-atividade.repository.ts:238` filtra `resposta_discursiva` por escola, ano, aplicação e `alunoId = requestSessao().usuarioId`.
- O aluno vem da sessão, nunca do cliente.
- A lista continua presa a `#daMinhaTurma()`, com vínculo de aluno confirmado.
- O teste em `apps/api/src/atividade/atividade.int.test.ts:177` prova duas coisas: o texto do colega na mesma aplicação não entra na conta, e o texto de outra aplicação não passa para a redação.
- Mutação conferida: tirar o filtro de aluno ou o de aplicação quebra o teste.
- Nenhuma rota nova, então não há id novo na URL para trocar.

Logs: limpos. O diff não acrescenta log. A subconsulta só conta (`count(*)`): o texto da discursiva não sai da consulta.

Auditoria: não se aplica. É o aluno lendo um dado dele mesmo, e não há leitura por coordenação ou rede, exportação, alteração de nota nem de permissão.

Envio externo: nenhum.

Seed/fixture: sintético ("Aluna Sintética Colega", "Texto sintético", "Tema sintético", "Enunciado sintético").

DTO de saída: explícito. `paraATela` (`minha-atividade.service.ts:106-121`) monta o objeto campo a campo, e `minhaAtividadeSchema` continua `strictObject`. O campo novo `semObjetiva` é `z.literal(true).optional()`: só diz se a atividade tem objetiva, sem número, nota nem conteúdo.

Fotos da tela (`.processo/vitrine/aluno--aluno-atividades--{computador,celular}.png` e `vazia--...`):
- Mostram só atividades objetivas e o estado vazio, como o prompt avisa.
- O único dado de pessoa visível é o nome do próprio aluno logado, no menu da pessoa. Não aparece dado de colega, nota nem conteúdo de resposta.
- Nenhuma foto mostra o caso alterado: atividade com discursiva ou redação.

Bloqueantes: nenhum.

Recomendações:
- A vitrine (`tools/vitrine/`) ainda não semeia atividade com discursiva ou de redação. Por isso nenhuma foto confirma o texto "N de M" e o `semObjetiva` vistos pelo aluno. O item já está aberto no `TODO.md`; fica registrado de novo para o Validador.
- A resposta de `enviar` (`atividadeEnviadaResponseSchema`) segue contando só as objetivas, e a correção declara isso. Não vaza nada, mas são duas definições de `questoes` no mesmo domínio. Vale alinhar quando alguém mexer nesse contrato, para a web não passar a usar um número inconsistente.

## conformidade-reviewer · 1ª rodada · APROVADO · 2026-12-12 12:03:21 · `tasks/correcoes/2026-12-12-lista-do-aluno-conta-discursivas.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum nesta tarefa. A correção só lê e conta: `questoes` soma `conteudo.discursivas`, `respondidas` soma as linhas de `resposta_discursiva` com texto escrito, e entra o sinal `semObjetiva`. Não há insert nem update em nota, correção ou devolutiva. Todos com autor humano? Sim, porque não há caminho novo.

Decisão autônoma sobre aluno: ausente. A lista conta o que o próprio aluno escreveu. Nada decide, sugere nem encaminha.

Aprovação registrada: ok. Não há saída de IA nova. O texto `com_diagnostico` da atividade sem objetiva (`TEXTO_DA_CORRECAO_SEM_OBJETIVA`, `apps/web/src/areas/aluno/atividades.ts:109`) só aparece depois da aprovação e aponta para a "correção de quem dá a aula". Não atribui nada à IA. Enviada e encerrada continuam sem dizer o que a correção achou (`atividades.ts:115-118`).

Supervisão do tutor: ok. O tutor não foi tocado.

Autonomia declarada e visível: sim. Nada mudou aqui.

Conferências da regra 70 nesta tarefa:
- **D55 / item 2a (nenhuma nota em discursiva e redação):** o contrato novo só traz contagem de itens e `semObjetiva: z.literal(true).optional()` (`packages/shared/src/atividade/prova.ts:63-67`). Não há campo de nota, conceito, pontuação nem devolutiva. `respondidas` conta texto escrito pelo aluno (`discursivaEscrita`), não o que alguém achou dele. O teste da web segue barrando `nota|conceito|média|posição|ranking` nos textos da lista, agora nas duas variantes, com e sem objetiva (`apps/web/src/areas/aluno/atividades.test.ts`, laço `for (const semObjetiva of [undefined, true])`). Também segue barrando `devolutiva|acert|habilidade|resultado|nota|conceito` no texto da atividade sem objetiva.
- **Item 7 (supervisão não é vigilância):** a contagem é do próprio aluno e fica na tela dele. Não vai ao professor, não mede tempo nem navegação e não tira inferência nenhuma. O teste de integração prova que o texto do colega na mesma aplicação não entra na conta (`apps/api/src/atividade/atividade.int.test.ts`, caso novo). Por isso também não vaza dado de colega.
- **Prova no papel:** `naVistaDoAluno` continua zerando `respondidas` em `papel_foto` (`apps/api/src/atividade/minha-atividade/minha-atividade.service.ts:63-65`). A soma das discursivas não reabre o que a folha leu antes da aprovação.
- **Itens 8 e 9 (medir o professor):** nada foi tocado.

Fotos da tela: `.processo/vitrine/aluno--aluno-atividades--computador.png` e `.processo/vitrine/aluno--aluno-atividades--celular.png` mostram só objetivas corrigidas, com "Física · 4 questões" e "A correção foi aprovada. Abra para ver os seus acertos por habilidade.", produzido por `apps/web/src/areas/aluno/atividades.ts:120`. Nenhuma nota, conceito, sugestão de nota nem saída de IA sem rótulo. As fotos da escola vazia (`vazia--aluno--aluno-atividades--computador.png`, `vazia--aluno--aluno-atividades--celular.png`) mostram só o estado vazio. Nada induz uso nem prende a pessoa. Como a vitrine não semeia atividade com discursiva, o texto novo não aparece em foto. Ele está coberto pelo teste unitário da web.

Bloqueantes: nenhum.

Recomendações:
1. Na redação, `resumoDaAtividade` (`apps/web/src/areas/aluno/atividades.ts:102`) passa a mostrar "Química · 1 questão", e na mista "5 questões" junta objetivas e discursivas. A palavra "questão" para uma redação não fere a regra 70. Fica para o `frontend-reviewer` avaliar se "item" ou "proposta" lê melhor.
2. A pendência do `TODO.md` sobre a vitrine sem atividade de discursiva ou redação continua aberta e está certa. Quando a vitrine semear uma, convém fotografar a linha `com_diagnostico` sem objetiva, para que a regra 70 seja conferida também pela foto.

Arquivos relevantes:
- `apps/api/src/atividade/minha-atividade/minha-atividade.repository.ts`
- `apps/api/src/atividade/minha-atividade/minha-atividade.service.ts`
- `packages/shared/src/atividade/prova.ts`
- `apps/web/src/areas/aluno/atividades.ts`
- `apps/web/src/areas/aluno/atividades.test.ts`
- `apps/api/src/atividade/atividade.int.test.ts`

## infra-guardian · 1ª rodada · APROVADO · 2026-12-12 12:03:23 · `tasks/correcoes/2026-12-12-lista-do-aluno-conta-discursivas.md`

VEREDITO: APROVADO
Caminho quente tocado: prova
Rate limit: ok
Fila e prioridade: ok
Concorrência: protegida
Índice e paginação: ok
Degradação de IA: não se aplica
Migration: não se aplica
Métrica e alerta: ok
Bloqueantes: nenhum

Recomendações:
- Anexar o `EXPLAIN` à tarefa. A consulta que conta as respostas escritas em `resposta_discursiva` está em `apps/api/src/atividade/minha-atividade/minha-atividade.repository.ts:238`. Ela filtra por igualdade nas quatro primeiras colunas de `resposta_discursiva_uma_por_numero` (escola, ano, aplicação, aluno), e por isso não depende da estimativa do planejador. Ela roda uma vez por linha de uma página com `limite + 1` linhas. O teste com regex fica limitado às poucas linhas de um aluno numa aplicação. O `EXPLAIN` registraria que a busca usa o índice e não varre a tabela.
- `apps/api/src/atividade/minha-atividade/minha-atividade.repository.ts:237` e `:239`: se faltar a chave `questoes`, `jsonb_array_length` devolve nulo, e `questoes` e `semObjetiva` saem nulos. Hoje o schema do conteúdo sempre traz `questoes`, então isso não é bug. Um `coalesce(..., 0)` deixaria a conta igual à de `discursivas`.
- O cenário de carga não chama `GET /v1/minhas-atividades`. A mudança não justifica atualizá-lo agora. Ele deve entrar quando a lista do aluno fizer parte da rajada de começo de prova.

## frontend-reviewer · 1ª rodada · APROVADO · 2026-12-12 12:03:45 · `tasks/correcoes/2026-12-12-lista-do-aluno-conta-discursivas.md`

VEREDITO: APROVADO

Tela vista: sim (4 fotos lidas, cheia e vazia, computador e celular). As fotos só têm atividades objetivas, porque a vitrine não semeia discursiva nem redação. Os textos novos para esses casos conferi pelo código e pelo teste de unidade, não por foto. Não rodei a suíte nem a vitrine.

Estados: ok. Carregando, erro e vazio estão em `apps/web/src/areas/aluno/Atividades.tsx` e não mudaram. O vazio convida ("Quando quem dá a aula passar uma atividade para a turma, ela aparece aqui") e o com dado aparece nas fotos.

Acessibilidade: sem mudança de marcação, foco, contraste ou alvo de toque. Só mudam os números e o critério do texto da linha, que continua dentro do link.

Chromebook fraco: sem custo novo na web. A lista continua paginada, com "Ver mais tarefas". A contagem nova é uma subconsulta no servidor.

Celular: ok. Nas fotos a 360 px não há rolagem horizontal nem conteúdo sobreposto. O título da atividade sai com reticências em uma linha, que é o padrão do `ListItem` para título vindo de dado (`docs/interface.md`, linha 2268), anterior a esta correção.

Ação oficial protegida: sim. A tela do aluno não tem ação oficial, e a correção não cria nenhuma.

Conferências desta correção:
- A lista e a tela da atividade contam igual. A discursiva vale como respondida só com algum caractere que não seja espaço (`/\S/` na web, `texto ~ '\S'` na API), então "Você respondeu X de Y" bate com o que o aluno vê ao abrir.
- O Início e a escolha de atividade usam o mesmo `resumoDaAtividade`, e passam a mostrar o total certo sem mudança de layout.
- A atividade sem objetiva continua sem prometer acerto nem habilidade, agora pelo sinal `semObjetiva`.
- A prova no papel segue com zero respondidas.

Bloqueantes: nenhum.

Recomendações (todas em `apps/web/src/areas/aluno/atividades.ts`):
- Na atividade encerrada, "O que você marcou ficou guardado" soa errado para quem escreveu uma redação. "O que você respondeu ficou guardado" serve aos dois casos. O texto é anterior a esta correção.
- Na redação, a linha passa a dizer "Química · 1 questão". Está correto na contagem, mas "1 redação" seria mais natural. Isso pediria um sinal de formato no contrato e não vale a pena só por isso.
- Na atividade mista aprovada, a linha fala só em "acertos por habilidade" e não menciona a correção de quem dá a aula nas discursivas. Também é anterior a esta correção.

## revisor-geral · 1ª rodada · APROVADO · 2026-12-12 12:03:48 · `tasks/correcoes/2026-12-12-lista-do-aluno-conta-discursivas.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok
Portão local: carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo)
Bloqueantes: nenhum

**Por que aprovo:**
- A correção faz o que a validação pediu na C2 (`tasks/prd-discursiva-e-redacao/validacao.md:104-115`). Na lista do aluno, `questoes` passa a contar as discursivas e `respondidas` passa a contar as linhas de `resposta_discursiva` com `discursivaEscrita`, a mesma regra do gatilho. O caso está na integração e em `atividades.test.ts`.
- O teste de integração cobre o que importa:
  - o texto do colega na mesma aplicação não entra na conta do aluno;
  - um texto só de espaço, tabulação e quebra de linha conta como em branco;
  - uma aplicação não herda o texto escrito em outra;
  - a mista não traz `semObjetiva`, e a redação traz.
- Nada saiu do sintoma. A resposta de `enviar` não mudou, e o documento diz por quê. A prova no papel segue com `respondidas` 0 (`naVistaDoAluno`).
- As fotos dizem só o que o código diz. A escola cheia mostra só objetivas ("4 questões", "acertos por habilidade"), e a vazia mostra "Nada para fazer agora". A vitrine não semeia atividade com discursiva, e o item disso no `TODO.md` segue aberto.

**Recomendações:**
1. O contrato ganhou um campo e mudou o sentido de outro, em `packages/shared/src/atividade/prova.ts:63-67`. O campo novo é `semObjetiva?: true`, e `questoes` deixa de ser "só as objetivas". Nada disso está na `techspec.md`, que não descreve `minhaAtividadeSchema`. Não é divergência: nada ali dizia o contrário. Mesmo assim, vale registrar numa linha da §7b no fechamento, para a próxima tarefa que ler `questoes` não supor de novo que são só as objetivas.
2. A subconsulta de `respondidas` ficou numa linha só, longa, com duas subconsultas somadas, em `apps/api/src/atividade/minha-atividade/minha-atividade.repository.ts:238`. Separar cada parte numa constante `SQL` com nome (`objetivasRespondidas`, `discursivasEscritas`) deixa claro o que se soma e facilita mutar cada parte.
3. Na lista, a redação passa a aparecer como "Química · 1 questão" (`resumoDaAtividade`). Isso bate com o contador de dentro da prova ("1 de 1 questão com resposta"). Ainda assim, quando a vitrine semear redação, vale confirmar na foto que "questão" é o termo que o glossário quer para a redação.

## test-engineer · 1ª rodada · APROVADO · 2026-12-12 12:04:14 · `tasks/correcoes/2026-12-12-lista-do-aluno-conta-discursivas.md`

VEREDITO: APROVADO

Cenários exigidos:
- **Caminho feliz.** Na mista de 3 objetivas e 2 discursivas, com só as objetivas marcadas, a lista mostra `questoes` 5 e `respondidas` 3. Depois que ele escreve numa discursiva, mostra 4. A redação em andamento mostra 1 item e 0 respondidas, e depois do texto, 1 de 1.
- **Borda:** a discursiva preenchida só com espaço, tabulação ou quebra de linha não conta como respondida, igual ao gatilho da validação.
- **Borda:** a mesma pessoa tem texto em outra aplicação, e a redação não pode herdá-lo.
- **Borda:** a atividade só de objetivas, sem a chave `discursivas` no conteúdo (`conteudoDeAtividadeSchema` a deixa opcional), segue contando só as objetivas e não pode virar `null`.
- **Borda:** a mista aprovada mantém o texto "acertos por habilidade". Só a atividade sem objetiva troca de texto, agora por `semObjetiva` e não mais por `questoes === 0`.
- **Permissão:** o texto de um colega, na mesma aplicação, não entra na conta deste aluno.
- **Isolamento:** a escola e o ano da subconsulta nova.
- **Concorrência:** não se aplica, porque a tarefa só muda leitura.

Cobertos:
- **API.** Um teste em `apps/api/src/atividade/atividade.int.test.ts:177-204` (`a lista do aluno conta as discursivas nas questões e nas respondidas, só o texto escrito por ele nesta aplicação, e diz qual atividade não tem objetiva`) cobre:
  - a mista antes e depois do texto (5/3 e 5/4);
  - o texto do colega (linhas 190-192, continua 5/3);
  - o texto em branco (linhas 194-196);
  - a outra aplicação (linhas 199-200, redação com 0);
  - `semObjetiva` ausente na mista e presente na redação.
- As escritas passam pelas rotas de verdade (`rotas.escrever`), sem mock que esconda a regra.
- **Web.** Em `apps/web/src/areas/aluno/atividades.test.ts:35-45`:
  - a redação aprovada com `questoes: 1, semObjetiva: true` mostra `TEXTO_DA_CORRECAO_SEM_OBJETIVA`;
  - a mista (`questoes: 3`, sem o sinal) mostra o texto de acertos;
  - o laço de textos proibidos, nas linhas 50-51, passa pelos dois valores de `semObjetiva`.
- **Mutações.** Conferi os 9 blocos contra o `git diff` e contra o teste:
  - cada bloco cai na linha que diz e pelo motivo certo;
  - o bloco sem `alunoId` falha na linha 192, depois do texto do colega;
  - o bloco sem `atividadeAplicadaId` falha na linha 200, porque o texto da mista entraria na redação.
- O `node tools/processo/mutacoes.ts --faltando` sobre o documento responde: "Nenhuma linha nova de produção com condição fica sem bloco".
- O `coalesce(..., 0)` não tem bloco próprio. Sem ele, a atividade só de objetivas devolveria `questoes` nulo e o `minhasAtividadesResponseSchema.parse` dos testes que já existem (linhas 167, 474, 480, 646) quebraria. Fica coberto de forma indireta.
- **Sem mutação nos termos de escola e ano da subconsulta.** O motivo está escrito e procede: a chave estrangeira composta de `resposta_discursiva` para `tentativa_atividade` (escola, ano, aplicação, aluno) junto com o id único da aplicação torna os dois termos equivalentes.
- Não há `.skip`, teste comentado nem chamada de IA.

Rodei:
- `npx vitest run src/areas/aluno/atividades.test.ts` (em `apps/web`): verde, 35 de 35.
- O teste de integração **não rodou aqui**. O compose de teste `educa-teste-2` está com despachantes e workers de pé (vitrine ou e2e de outra pessoa), e o setup recusa rodar assim. Não derrubei nada. A prova vermelha e verde é a do portão.

Bloqueantes: nenhum.

Recomendações:
1. `tasks/correcoes/2026-12-12-lista-do-aluno-conta-discursivas.md:39`: a linha solta "--faltando: 2 linhas (2 blocos, 0 motivos)" contradiz o que o `--faltando` imprime hoje ("nenhuma linha... fica sem bloco"). Melhor tirá-la ou trocá-la pela saída atual, para a validação não ler isso como falta.
2. Uma asserção direta de que a atividade só de objetivas devolve `questoes` igual ao número de objetivas e sem `semObjetiva` provaria o `coalesce` de forma explícita, em vez de depender do `parse` dos outros testes.
3. Nenhum teste prova que a prova no papel continua com `respondidas` 0 numa atividade que tenha discursiva. Hoje isso não acontece, porque o papel não tem discursiva. Quando a F6b admitir discursiva, o caso pede teste.
4. A vitrine segue sem atividade só de discursiva ou de redação: as quatro fotos não mostram o texto novo. O item já está aberto no `TODO.md`, e o Validador fotografa no fim da spec.

## tenancy-guardian · 2ª rodada · APROVADO · 2026-12-12 12:33:23 · `tasks/correcoes/2026-12-12-lista-do-aluno-conta-discursivas.md`

VEREDITO: APROVADO

Tabelas verificadas: nenhuma tabela nova e nenhuma migration nesta rodada. `resposta_atividade` e `resposta_discursiva` já existiam, e esta rodada só as lê.

Queries verificadas:
- Em `MinhaAtividadeRepository.list` (`apps/api/src/atividade/minha-atividade/minha-atividade.repository.ts:228-240`), as duas subconsultas passaram para as constantes `objetivasRespondidas` e `discursivasEscritas`, e a refatoração não mudou o significado.
  - As duas mantêm as mesmas cláusulas de antes: escola, ano e aplicação vêm da linha de `atividade_aplicada`, e o aluno vem de `requestSessao().usuarioId`. A discursiva conserva também o filtro `discursivaEscrita`.
  - A linha da aplicação continua presa a `#daMinhaTurma()`, que usa `requireEscolaId()` e `requireAnoEmCurso()` (linhas 179-183, linha 266).
  - Não entrou parâmetro vindo do cliente, endpoint novo nem `@Unscoped()`, e a camada de rede não foi tocada.
- A árvore de trabalho é igual ao diff auditado em `apps/` e `packages/`.
- A troca de "marcou" por "respondeu" em `apps/web/src/areas/aluno/atividades.ts:119` não afeta o isolamento.

Teste de isolamento: presente e efetivo, sem mudança desde a 1ª rodada.
- Tirar a cláusula do aluno ou a da aplicação continua quebrando `apps/api/src/atividade/atividade.int.test.ts` nos mesmos pontos.
- As mutações do documento da tarefa foram refeitas sobre as constantes novas.
- O caso novo, só de objetivas (`atividade.int.test.ts:186-189`), não trata de isolamento. Ele cobre o `coalesce` e a ausência de `semObjetiva`.

Bloqueantes: nenhum.

Recomendações: nenhuma nova. A da 1ª rodada (um caso com aluno de outra escola, caso a chave estrangeira composta de `resposta_discursiva` mude) foi recusada com o motivo registrado na tarefa, e o motivo procede.

## privacy-guardian · 2ª rodada · APROVADO · 2026-12-12 12:33:39 · `tasks/correcoes/2026-12-12-lista-do-aluno-conta-discursivas.md`

VEREDITO: APROVADO

Esta rodada só muda o código e não toca na regra 20. As duas contagens de `respondidas` passaram para constantes nomeadas, um texto da tela trocou "marcou" por "respondeu", e entraram um caso de teste e itens no `TODO.md`. A árvore de trabalho é igual ao diff da rodada.

Campos pessoais tocados: nenhum novo. A lista continua lendo `resposta_atividade` e `resposta_discursiva` só para contar: sai um número, e o texto da resposta não sai. O filtro `discursivaEscrita` fica dentro do SQL e não chega à saída.

Fora da tabela de dados do docs/lgpd.md: nenhum. Não há migration nem campo novo.

Autorização por objeto: ok. As duas subconsultas em `apps/api/src/atividade/minha-atividade/minha-atividade.repository.ts:228-229` mantêm os mesmos filtros: escola, ano letivo, a aplicação daquela linha, e o aluno igual ao `usuarioId` tirado de `requestSessao()`, nunca de um parâmetro. A lista continua presa a `#daMinhaTurma()` (linha 268). As mutações registradas provam isso: tirar o filtro de aluno ou o de aplicação quebra o teste.

Logs: limpos. Nenhum log foi adicionado no repository, no service ou em `atividades.ts`.

Auditoria: não se aplica. É o aluno lendo a própria lista, não coordenação nem rede.

Envio externo: nenhum. Não há IA no caminho.

Seed/fixture: sintético. O caso novo em `apps/api/src/atividade/atividade.int.test.ts:186-189` usa "Só objetivas sintética". O EXPLAIN da tarefa rodou sobre 100 mil linhas sintéticas, criadas e desfeitas na mesma transação, e o plano publicado traz `'<aluno>'` no lugar do id real.

Fotos da tela:
- **Escola cheia**, `.processo/vitrine/aluno--aluno-atividades--computador.png` e `--celular.png`: o aluno vê o próprio nome sintético e escola sintética. Cada linha mostra título, disciplina, número de questões e o texto da situação. Não aparece nota, acerto nem dado de colega.
- **Escola vazia**, `.processo/vitrine/vazia--aluno--aluno-atividades--computador.png` e `--celular.png`: só o estado vazio.
- **O que as fotos não cobrem**: a vitrine não semeia atividade com discursiva ou redação, nem atividade encerrada. Por isso as fotos não mostram nem a contagem nova nem o texto trocado em `apps/web/src/areas/aluno/atividades.ts:119`. O teste em `apps/web/src/areas/aluno/atividades.test.ts:44` cobre esse texto, e a mudança não envolve dado pessoal.

Pergunta de fechamento: o que o sistema guarda sobre o aluno e para onde foi enviado não mudou nesta rodada. A correção só soma contagens que já existiam e não abre caminho novo para o dado.

Bloqueantes: nenhum.

Recomendações:
- Fica a que já está no `TODO.md`: a vitrine semear uma atividade só de discursiva ou de redação, uma mista e uma encerrada. Assim as fotos mostrariam o texto que o aluno recebe nesses casos.

## conformidade-reviewer · 2ª rodada · APROVADO · 2026-12-12 12:33:41 · `tasks/correcoes/2026-12-12-lista-do-aluno-conta-discursivas.md`

VEREDITO: APROVADO

A 1ª rodada não deixou correção exigida. Auditei só o diff da 2ª rodada (`.processo/ordens/2026-12-12-lista-do-aluno-conta-discursivas-r2.diff`) e o que ele afeta.

Caminhos de escrita em Nota: nenhum. O diff só refatora uma leitura e troca um texto. Todos com autor humano? sim, porque não há caminho novo.
Decisão autônoma sobre aluno: ausente.
Aprovação registrada: ok. Não há saída de IA nova.
Supervisão do tutor: ok. O tutor não foi tocado.
Autonomia declarada e visível: sim. Nada mudou.

O que conferi na rodada 2:
- **A subconsulta separada em duas partes** (`apps/api/src/atividade/minha-atividade/minha-atividade.repository.ts:228-229` e `:240`). `objetivasRespondidas` e `discursivasEscritas` têm os mesmos filtros de antes: escola, ano, aplicação, o aluno da sessão e `discursivaEscrita`. Não acrescenta campo, e nada guarda nota, conceito, pontuação nem devolutiva. Continua só contagem do que o próprio aluno escreveu (D55, item 2a).
- **A troca "O que você marcou" por "O que você respondeu"**, na atividade encerrada (`apps/web/src/areas/aluno/atividades.ts:119`). O texto continua sem dizer o que a correção achou antes da aprovação e não fala em nota nem em acerto. Ele passa pelo laço de textos proibidos (`apps/web/src/areas/aluno/atividades.test.ts`, caso "nenhum texto da lista fala em nota, conceito..."), com e sem `semObjetiva`, e está fixado no caso da atividade só de discursiva ou de redação.
- **A asserção nova na atividade só de objetivas** (`apps/api/src/atividade/atividade.int.test.ts:186-189`). Prova `questoes` 2 e a ausência de `semObjetiva`. É cobertura do contrato e não toca a regra 70.
- **O que mudou nos documentos da tarefa.** O `TODO.md`, o documento da correção e os achados só registram recomendações, o `EXPLAIN` e os blocos de mutação, e não mexem em regra.

Fotos da tela:
- `.processo/vitrine/aluno--aluno-atividades--computador.png` e `.processo/vitrine/aluno--aluno-atividades--celular.png`: só objetivas corrigidas, com "Física · 4 questões" e "A correção foi aprovada. Abra para ver os seus acertos por habilidade." (`apps/web/src/areas/aluno/atividades.ts:121`). Não aparece nota, conceito nem sugestão de nota, nada induz uso e "Sair" está à vista.
- `.processo/vitrine/vazia--aluno--aluno-atividades--computador.png` e `.processo/vitrine/vazia--aluno--aluno-atividades--celular.png`: só o estado vazio, com um convite e sem cobrança.
- Nenhuma foto mostra o texto alterado nesta rodada, porque a vitrine não semeia atividade encerrada nem com discursiva. A unidade cobre esse texto.

Bloqueantes: nenhum.

Recomendações:
- Seguem as da 1ª rodada, já registradas no `TODO.md`: a vitrine semear uma atividade só de discursiva ou de redação, e uma encerrada, para conferir pela foto a linha sem objetiva e o texto "O que você respondeu ficou guardado".

## frontend-reviewer · 2ª rodada · APROVADO · 2026-12-12 12:33:49 · `tasks/correcoes/2026-12-12-lista-do-aluno-conta-discursivas.md`

VEREDITO: APROVADO
Tela vista: sim (4 fotos lidas, cheia e vazia, computador e celular). As fotos não mostram atividade encerrada, com discursiva ou de redação, porque a vitrine não as semeia. Conferi o texto que mudou pelo código e pelo teste de unidade, que rodei (`atividades.test.ts`, 35 de 35).

Estados: ok. Esta rodada não mexe em carregando, erro, vazio nem na lista com dado. Nas fotos, o vazio convida e o com dado aparece.

Acessibilidade: sem mudança de marcação, foco, contraste ou rótulo.

Chromebook fraco: sem custo novo na web. Nenhuma tela rola a 1366 × 768.

Celular: ok. Nas fotos a 360 px não há rolagem horizontal nem sobreposição. A frase que mudou fica um pouco maior, na linha de detalhe, que já quebra em várias linhas.

Ação oficial protegida: sim. A tela do aluno não tem ação oficial.

Correção da rodada anterior: não havia bloqueante. A recomendação sobre o texto foi aplicada em `apps/web/src/areas/aluno/atividades.ts:119`, que agora diz "O que você respondeu ficou guardado" e serve a objetiva e a redação. O teste acompanha em `apps/web/src/areas/aluno/atividades.test.ts:44`. Não sobrou "O que você marcou ficou guardado" em `apps/web` nem no `e2e`.

A separação em `objetivasRespondidas` e `discursivasEscritas`, no repository, não muda o que a tela recebe.

Bloqueantes: nenhum

Recomendações: nenhuma nova. As três recomendações anteriores que ficaram abertas estão no `TODO.md`: a vitrine sem discursiva nem redação, o termo "1 questão" para a redação e a atividade mista que só fala em acertos por habilidade.

## infra-guardian · 2ª rodada · APROVADO · 2026-12-12 12:33:51 · `tasks/correcoes/2026-12-12-lista-do-aluno-conta-discursivas.md`

VEREDITO: APROVADO
Caminho quente tocado: prova
Rate limit: ok
Fila e prioridade: ok
Concorrência: protegida
Índice e paginação: ok
Degradação de IA: não se aplica
Migration: não se aplica
Métrica e alerta: ok
Bloqueantes: nenhum

Esta rodada conferiu só o diff desde a 1ª, que não tinha correção bloqueante exigida. Quatro coisas mudaram:

- **Repository** (`apps/api/src/atividade/minha-atividade/minha-atividade.repository.ts:228-240`): as duas subconsultas de `respondidas` saíram da linha única e viraram as constantes `objetivasRespondidas` e `discursivasEscritas`. O SQL é o mesmo, com os mesmos filtros e o mesmo escopo. As duas continuam presas a `#daMinhaTurma()` e à página com `limite + 1` linhas.
- **EXPLAIN** anexado à tarefa. A subconsulta das discursivas usa `Index Scan using resposta_discursiva_uma_por_numero`, com igualdade nas quatro colunas do começo do índice (escola, ano, aplicação, aluno), 1 busca no índice e 4 buffers. É uma leitura de uma tabela só, correlacionada, e não depende da estimativa do planejador. Por isso basta a medida com `analyze` sobre os 100 mil registros sintéticos.
- **Teste novo** (`apps/api/src/atividade/atividade.int.test.ts:186-189`): a atividade só de objetivas devolve `questoes` igual ao número de objetivas e não traz `semObjetiva`. Isso prova o `coalesce` de forma direta.
- **Texto** "O que você respondeu ficou guardado" (`apps/web/src/areas/aluno/atividades.ts:119`): só muda a frase, e o teste e a mutação foram atualizados junto.

Recomendações:
- Fica no `TODO.md`: o cenário de carga ainda não chama `GET /v1/minhas-atividades`. Ele deve entrar quando a lista do aluno fizer parte da rajada de começo de prova.
- Fica no `TODO.md`: alinhar `questoes` e `respondidas` da resposta de `enviar` (`atividadeEnviadaResponseSchema`) com a lista, que agora conta também as discursivas. Hoje a web não lê essas contagens dessa resposta, então não é bug.

## revisor-geral · 2ª rodada · APROVADO · 2026-12-12 12:33:59 · `tasks/correcoes/2026-12-12-lista-do-aluno-conta-discursivas.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok
Portão local: carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo)
Bloqueantes: nenhum

Esta rodada conferiu só o diff desde a 1ª rodada. A 1ª não exigiu nenhuma correção. O diff traz quatro mudanças:

- **Repository.** `apps/api/src/atividade/minha-atividade/minha-atividade.repository.ts:228-240`: as duas subconsultas de `respondidas` saíram para `objetivasRespondidas` e `discursivasEscritas`. É só reorganização. O filtro continua o mesmo (escola, ano, aplicação, aluno da sessão e `discursivaEscrita`), e as mutações do documento continuam batendo com as linhas novas.
- **Teste.** `apps/api/src/atividade/atividade.int.test.ts:186-189`: entrou o caso da atividade só de objetivas. Ele confere `questoes: 2` e `respondidas: 0`, e que `semObjetiva` não vem. É o lado negativo do sinal, que faltava.
- **Texto da encerrada.** Em `apps/web/src/areas/aluno/atividades.ts:119`, "O que você marcou ficou guardado" virou "O que você respondeu ficou guardado". Foi recomendação do `frontend-reviewer` na 1ª rodada, na mesma função que a correção já mexia, e não invade escopo. Nenhum e2e nem outro teste dependia do texto antigo. Só restam citações em documentos de achado, que são histórico. O teste foi atualizado em `apps/web/src/areas/aluno/atividades.test.ts:44`, e o documento traz a mutação dessa linha.
- **`TODO.md`.** Ganhou seis itens com origem, revisor e dono, e batem com a tabela "Recomendações sem aplicar" do documento da tarefa.

Fotos: as quatro mostram só objetivas corrigidas ("4 questões", "acertos por habilidade") e o estado vazio. Não aparece nada fora da tarefa. A vitrine não semeia atividade com discursiva nem de redação, então o texto novo não aparece em nenhuma foto. Isso já está no `TODO.md`, com o Validador fotografando no fim da spec.

Recomendações:
- A seção "Correção" de `tasks/correcoes/2026-12-12-lista-do-aluno-conta-discursivas.md` não cita a troca de "marcou" por "respondeu". Ela só aparece no bloco de mutação. Vale uma linha ali, para a validação achar a mudança de texto sem ler o diff.

## test-engineer · 2ª rodada · APROVADO · 2026-12-12 12:34:00 · `tasks/correcoes/2026-12-12-lista-do-aluno-conta-discursivas.md`

VEREDITO: APROVADO

Cenários exigidos (2ª rodada, só sobre o diff desde a rodada aprovada):
- A refatoração de `respondidas` em duas constantes, `objetivasRespondidas` e `discursivasEscritas`, conta o mesmo que antes. Cada parte tem a sua mutação.
- A atividade só de objetivas, cujo conteúdo não tem a chave `discursivas`, conta só as objetivas e não traz `semObjetiva`. Isso prova o `coalesce` de forma direta, como pedia a minha recomendação 2 da 1ª rodada.
- O texto da atividade encerrada mudou de "O que você marcou" para "O que você respondeu", e tem teste e mutação próprios.
- A linha solta "--faltando: 2 linhas" do documento sumiu (minha recomendação 1 da 1ª rodada).

Cobertos:
- **O caso só de objetivas** está em `apps/api/src/atividade/atividade.int.test.ts:186-189`. O conteúdo vem de `conteudoDeTeste` (`apps/api/test/atividade.fixture.ts:29-41`), que monta o conteúdo sem a chave `discursivas`. Por isso o bloco que tira o `coalesce` (documento, linhas 97-102) deixa `questoes` nulo, e o caso cai no `parse` de `linhaDe` antes da asserção. A primeira asserção que chega ao `soObjetivas` vem antes de qualquer outra coisa no caso, então o vermelho é pelo motivo certo.
- **As mutações de `respondidas`** foram reescritas sobre as constantes novas:
  - `discursivasEscritas` vira `` sql`0` ``;
  - `respondidas` fica só com `discursivasEscritas`;
  - `objetivasRespondidas` vira `` sql`0` ``;
  - sai o filtro `discursivaEscrita`, sai o filtro de aluno e sai o filtro de aplicação.

  Cada bloco tem `falha:` que aponta para a asserção que de fato cai. A mista em 5/3, por exemplo, só sai certa com as objetivas somadas, e o texto do colega só fica de fora com o filtro de aluno.
- **O texto da encerrada:** `apps/web/src/areas/aluno/atividades.test.ts:44` confere a frase nova inteira, e o bloco do documento (linhas 167-173) prova que a frase antiga deixa o teste vermelho. Nenhum e2e cita a frase antiga, conferido com grep em `e2e/` e `apps/web/src`.
- **Rodei** `npx vitest run src/areas/aluno/atividades.test.ts` em `apps/web`: verde, 35 de 35. Não rodei o teste de integração; a prova vermelha e verde dele é a do portão.
- Não há `.skip`, teste comentado, mock da regra nem chamada de IA. Concorrência não se aplica, porque a correção só muda leitura.

Bloqueantes: nenhum.

Recomendações:
1. O bloco da mutação do `coalesce` (`tasks/correcoes/2026-12-12-lista-do-aluno-conta-discursivas.md:97-102`) não tem a linha `falha:`. O caso cai num `ZodError` dentro de `linhaDe`, e não num `expect`. Isso basta hoje, mas fica mais forte se o teste conferir `questoes` antes do `parse`, ou se o bloco ganhar uma `falha:` que cite a linha 188.
2. Continuam abertas no `TODO.md`:
   - o teste da prova no papel com `respondidas` 0 numa atividade com discursiva;
   - a foto da vitrine com uma atividade de discursiva ou de redação.

Arquivos relevantes:
- apps/api/src/atividade/atividade.int.test.ts
- apps/api/src/atividade/minha-atividade/minha-atividade.repository.ts
- apps/web/src/areas/aluno/atividades.ts
- apps/web/src/areas/aluno/atividades.test.ts
- tasks/correcoes/2026-12-12-lista-do-aluno-conta-discursivas.md
