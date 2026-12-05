# Achados das revisões — `tasks/correcoes/2026-12-04-pulso-parado-40-min-intermitente.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## conformidade-reviewer · 1ª rodada · APROVADO · 2026-12-04 18:58:14 · `tasks/correcoes/2026-12-04-pulso-parado-40-min-intermitente.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum. A correção mexe só em teste e na bancada de teste, e nenhum dos arquivos lê ou grava `Nota`, `Correcao` ou `lancadaPor`. Todos com autor humano? Não se aplica, porque não há caminho novo.
Decisão autônoma sobre aluno: ausente. A conta do limite da tentativa (`limiteDaTentativa`) não mudou. O teste só passa a semear e a apagar ele mesmo as quedas de `indisponibilidade` que ele lê. É regra 80, a de não perder resposta de prova, e não decide nada sobre a trajetória do aluno.
Aprovação registrada: ok. A correção não cria nenhuma saída de IA.
Supervisão do tutor: ok. O tutor não é tocado.
Autonomia declarada e visível: sim. Agente, governança e a tela da coordenação ficaram como estavam.
Bloqueantes: nenhum.
Recomendações:
- O item novo do `TODO.md` diz que a sobra do `test:e2e` e do `test:infra` ainda pode entrar no limite de `saida-da-aba`, `extensao` e `segunda-chamada`. Isso é bancada de teste, não regra 70. Mesmo assim, quando o dono pegar o item, vale ter uma prova de que o limite de prova do aluno não fica dependendo da ordem dos arquivos. Um limite errado ali é tempo de prova errado para o aluno, mesmo que só no teste.

O que conferi: o arquivo da tarefa `tasks/correcoes/2026-12-04-pulso-parado-40-min-intermitente.md` e o diff destes arquivos:
- `apps/api/src/atividade/pulso/pulso.int.test.ts`
- `apps/api/test/rate-limit.int.test.ts`
- `apps/api/test/pulso-global.fixture.ts`
- `apps/api/test/pulso-global.int.test.ts`
- `TODO.md`

O que fica fora do escopo:
- Os itens 7, 8 e 9 do checklist: nenhum indicador de professor, nenhuma medida de comportamento do aluno e nenhuma inferência emocional entram por esta correção.
- `docs/regulacao.md` não mudou.
- A tarefa não traz fotos da tela, porque não mexe em interface.

## tenancy-guardian · 1ª rodada · APROVADO · 2026-12-04 18:58:15 · `tasks/correcoes/2026-12-04-pulso-parado-40-min-intermitente.md`

VEREDITO: APROVADO

Tabelas verificadas: nenhuma tabela nova. As duas que a correção toca, `pulso_da_api` e `indisponibilidade` (`packages/core/src/db/schema/prova-online.ts:130-150`), já existiam. São globais, sem escola, e não guardam dado de pessoa nem de escola: só instantes de pulso e de queda da API. O id das duas é UUID (`uuidv7()`). Nenhuma migration mudou.

Queries verificadas:
- `apps/api/test/pulso-global.fixture.ts` (`guardarOPulso`): lê e devolve só as duas tabelas globais.
- `apps/api/src/atividade/pulso/pulso.int.test.ts:121-123`: o caso insere uma queda e depois apaga as que terminam após `iniciadaEm`.
- `apps/api/test/rate-limit.int.test.ts:559,567`: guarda o pulso antes do `up` e devolve depois do `stop`.
- `apps/api/test/pulso-global.int.test.ts`: usa o `PulsoRepository` direto.

Tudo isso é código de teste. Nenhum repository, service, controller ou endpoint de produção mudou. Nenhuma query alcança tabela de domínio, nada recebe `escolaId` do cliente, não há `@Unscoped()` novo e nenhuma consulta da camada rede mudou.

Teste de isolamento: não se aplica. A correção não cria módulo, tabela nem leitura com escopo de escola, então não há cláusula de escopo para o teste provar. Os testes novos provam o que a correção muda (a devolução do pulso e das quedas, e a ordem no teste da borda), e os blocos de mutação da tarefa os ligam a essas cláusulas.

Bloqueantes: nenhum.

Recomendações:
- `apps/api/test/pulso-global.fixture.ts`: se `pulso_da_api` estava vazia antes do `up`, a devolução não apaga a linha que o contêiner criou, e o `update` sem `where` não volta ao estado vazio. Isso não toca o isolamento entre escolas. É limpeza da bancada, para o `test-engineer` ou o `infra-guardian` decidirem.

## privacy-guardian · 1ª rodada · APROVADO · 2026-12-04 18:58:18 · `tasks/correcoes/2026-12-04-pulso-parado-40-min-intermitente.md`

VEREDITO: APROVADO

Campos pessoais tocados: nenhum. A correção mexe só em `pulso_da_api` (`id`, `ultimo_em`) e `indisponibilidade` (`id`, `inicio`, `fim`), em `packages/core/src/db/schema/prova-online.ts:131-150`. As duas tabelas são globais, técnicas e sem titular. O `alunoId` que aparece em `pulso.int.test.ts` é um `randomUUID()` que só entra na conta do limite e não é gravado como pessoa.

Fora da tabela de dados do docs/lgpd.md: nada. Não há campo novo nem migration.

Autorização por objeto: não se aplica. Nenhuma rota, endpoint ou repository de produção mudou.

Logs: limpos. Não há log novo. Os comentários e os testes só mencionam instantes e ids de queda.

Auditoria: não se aplica. A tarefa não lê dado de aluno, não exporta, não altera nota nem permissão e não aprova saída de IA.

Envio externo: nenhum. Não há chamada a provedor de IA nem a serviço de terceiro.

Seed/fixture: sintético. `apps/api/test/pulso-global.fixture.ts` guarda e devolve só ids de queda e o instante do pulso. `apps/api/test/pulso-global.int.test.ts:46` grava uma queda com data fixa de 2020, e o `pulso.int.test.ts` grava uma queda relativa a `now()`. Tudo roda no banco de teste, sem dado real.

Bloqueantes: nenhum.

Recomendações:
- `apps/api/test/pulso-global.fixture.ts:10`: o `delete ... where id <> all($1)` apaga toda queda que não existia no momento em que o estado foi guardado, inclusive uma que outro processo grave em paralelo no mesmo banco. Em banco de teste isso não traz risco à LGPD. Vale só deixar escrito no comentário que a fixture não pode rodar contra banco de desenvolvimento compartilhado, nem contra um banco que tenha dado de verdade.
- A pendência registrada no `TODO.md`, de o `test:e2e` e o `test:infra` também devolverem o pulso, não é assunto da regra 20. Fica para o dono indicado.

Pergunta de fechamento: a tarefa não muda o que o sistema guarda sobre um aluno nem para onde isso é enviado. A resposta continua a mesma de antes, pelo arquivo do titular.

Arquivos auditados:
- apps/api/test/pulso-global.fixture.ts
- apps/api/test/pulso-global.int.test.ts
- apps/api/test/rate-limit.int.test.ts
- apps/api/src/atividade/pulso/pulso.int.test.ts
- TODO.md
- tasks/correcoes/2026-12-04-pulso-parado-40-min-intermitente.md

## infra-guardian · 1ª rodada · APROVADO · 2026-12-04 18:58:22 · `tasks/correcoes/2026-12-04-pulso-parado-40-min-intermitente.md`

VEREDITO: APROVADO
Caminho quente tocado: nenhum. A tarefa mexe só no banco de teste compartilhado e não altera código de produção em `apps/*/src` nem em `packages/*/src`.
Rate limit: ok. O código do limite não mudou; o `describe` da borda só ganhou o guardar e o devolver em volta do `up` e do `stop`.
Fila e prioridade: ok. A tarefa não mexe em fila.
Concorrência: protegida. `pulso_da_api` continua com a restrição de linha única (`pulso_da_api_linha_unica`). As limpezas globais nos testes (`delete from indisponibilidade ...`) só são seguras porque os arquivos de integração rodam um de cada vez, e é isso que o próprio comentário do arquivo declara.
Índice e paginação: ok. Não há query nova em produção.
Degradação de IA: não se aplica.
Migration: não se aplica.
Métrica e alerta: ok. O caminho quente não ganhou código novo.
Bloqueantes: nenhum.
Recomendações:
- `apps/api/test/pulso-global.fixture.ts:11`: se `pulso_da_api` estiver vazia quando o pulso é guardado (o caso "tabela vazia" do `pulso.int.test.ts` apaga a linha), o laço de `update` não roda nenhuma vez e a linha que o contêiner criou fica com o pulso dele. Quando `pulsos` vier vazio, a devolução deve apagar a linha (ou apagar e inserir, como o `afterAll` do `pulso.int.test.ts:70-72`) para voltar de fato ao estado guardado.
- `apps/api/test/pulso-global.int.test.ts:48-53`: a ordem guardar, subir, parar, devolver é conferida por `indexOf` sobre o texto do arquivo. Basta reformatar a chamada do `compose` (quebra de linha, outra ordem de argumentos) para o teste ficar vermelho sem a regra ter quebrado. Fica aceito como limite declarado; vale reavaliar se o trecho mudar.
- O que sobra de `test:e2e` e `test:infra` no limite de `saida-da-aba`, `extensao` e `segunda-chamada` já está no `TODO.md`. Quando for tratado, a mesma função `guardarOPulso` deve ser usada nos dois lugares, para não surgir uma segunda forma de devolver o pulso.

## test-engineer · 1ª rodada · APROVADO · 2026-12-04 18:59:41 · `tasks/correcoes/2026-12-04-pulso-parado-40-min-intermitente.md`

VEREDITO: APROVADO

**Cenários exigidos:**
- **Caminho feliz da devolução.** O pulso de verdade (`PulsoRepository.pulsar`, a mesma instrução que o contêiner roda), com o banco parado há 8 min, grava uma queda. A devolução apaga essa queda e volta o pulso ao instante guardado, com os microssegundos.
- **Borda: queda que já existia.** A queda que estava no banco antes de guardar fica. É a de 2020 semeada pelo caso.
- **Borda: devolução que apaga demais.** A devolução não pode apagar todas as quedas.
- **Borda: sobra de outro processo.** O "parado 40 min" tem de passar com uma queda deixada por outro processo dentro da janela da tentativa, como a do compose da borda, do e2e ou do infra.
- **Ordem no teste da borda.** Guardar antes do `up` e devolver depois do `stop`. Se devolvesse antes do `stop`, as APIs ainda de pé pulsariam de novo.
- **Processo morto no meio do `describe` da borda.** Fica como limite declarado, e a limpeza do próprio caso do pulso continua defendendo.
- **Permissão e isolamento entre escolas.** Não se aplicam: `pulso_da_api` e `indisponibilidade` são globais, sem `escola_id` (migration 0068), e a mudança é só de bancada de teste, sem código de produção.
- **Concorrência.** Não se aplica: os arquivos de integração rodam um por vez, e a corrida pulso × pulso já tem caso próprio, sem mudança.

**Cobertos:**
- **Caminho feliz, queda antiga e devolução que apaga demais.** Caso `apps/api/test/pulso-global.int.test.ts` › "o pulso de verdade com o banco parado há 8 min…", nas linhas 32 a 46.
  - Ele afirma o resultado: a lista de ids volta igual à de antes e o pulso volta ao mesmo texto. Também confere a premissa: houve uma queda a mais e o pulso andou.
  - As mutações 2, 3 e 4 caem nas asserções das linhas 44 e 45, pelo motivo certo. A 3 (apagar todas) quebra porque a queda de 2020 sumiria.
- **Sobra de outro processo.** Caso `apps/api/src/atividade/pulso/pulso.int.test.ts` › "parado 40 min e de volta", nas linhas 120 a 123.
  - O próprio caso semeia a queda de 8 min no meio da prova.
  - Na mutação 1, a queda semeada entra em `gravadas()` depois da de 40 min, que começa antes. Por isso `queda.inicio === parou` continua valendo, e o vermelho vem da linha 137 (`fechada === base + duracao`), a asserção que o documento cita. É a cláusula de verdade.
- **Ordem guardar, subir, parar, devolver.** Caso `apps/api/test/pulso-global.int.test.ts` › "o teste da borda guarda o pulso…", nas linhas 48 a 53, lendo o código-fonte.
  - Tirar a devolução dá −1 (mutação 5). Pôr a devolução antes do `stop` dá ordem errada (mutação 6).
  - Tirar ou mover o `guardarOPulso` também quebraria, pelo −1 ou pela ordem, embora não haja bloco de mutação para isso.
- **Nenhum outro teste de integração sobe a API de verdade.** Procurei nos `*.int.test.ts`: os outros `compose up` sobem só `redis-fila`, `postgres` e `oidc-falso`. A correção na borda cobre a única fonte dentro da integração.
- **Pulso com tabela vazia.** A migration 0068 semeia a linha única do pulso, então guardar com a tabela vazia não acontece num banco novo.
- **Testes passando.** Rodei os dois arquivos: 17 de 17 verdes.
- **Proibições da regra 40.** Não há `.skip`, teste comentado, mock que esconda a regra, nem chamada a provedor de IA.
- **Mutações.** Os 6 blocos batem com o `git diff`, e o `--faltando` dá 0. Nenhum código de produção mudou.

**Bloqueantes:** nenhum.

**Recomendações:**
1. **`apps/api/test/pulso-global.int.test.ts:50`: a ordem é conferida só pela posição dos trechos no arquivo inteiro.** O teste não verifica que `guardarOPulso` está no `beforeAll` e a devolução no `afterAll` do mesmo `describe` da borda. Se a guarda fosse para um `describe` anterior, a ordem continuaria passando. Uma saída é recortar o texto a partir de `describe('pela borda` antes de procurar os trechos.
2. **O `guardarOPulso` antes do `up` não tem bloco de mutação próprio** (`apps/api/test/rate-limit.int.test.ts:559`). O teste por leitura já o pega, então um bloco que o remova deixaria a prova declarada no documento.
3. **`apps/api/test/pulso-global.fixture.ts:11`: se a tabela do pulso estiver vazia ao guardar e o contêiner criar a linha, a devolução não a apaga.** Num banco novo isso não acontece, porque a migration 0068 semeia a linha. Basta uma frase no comentário do topo dizendo que a fixture conta com a linha única.
4. **O documento se contradiz sobre o que ficou de fora.** "Fora desta correção" diz "Nada", mas "Limites" e o `TODO.md` registram a sobra de `test:e2e` e `test:infra` nos casos `saida-da-aba`, `extensao` e `segunda-chamada`. Convém listar isso na seção de fora.
5. **O item novo do `TODO.md` não tem `(dono: …)`,** ao contrário dos itens vizinhos.

## test-engineer · 2ª rodada · APROVADO · 2026-12-04 19:19:00 · `tasks/correcoes/2026-12-04-pulso-parado-40-min-intermitente.md`

VEREDITO: APROVADO

**Cenários exigidos** (o que esta rodada mudou):
1. O teste da borda guarda o pulso antes de subir as APIs do compose e o devolve depois de pará-las. A ordem conta só dentro do `describe` da borda.
2. Uma guarda posta antes do `describe` da borda não pode passar como se estivesse nele. Lá ela devolveria o banco antes de as APIs subirem.
3. A devolução com o `PulsoRepository` de verdade. Esta rodada não mexeu nela, e na 1ª rodada já estava coberta.

**Cobertos:**
- Cenário 1 pelo caso `o teste da borda guarda o pulso antes de subir as APIs do compose e o devolve depois de pará-las` (`apps/api/test/pulso-global.int.test.ts:57`). Conferi no `apps/api/test/rate-limit.int.test.ts` que o `describe('pela borda` começa na linha 549, é o último do arquivo e tem os quatro passos na ordem (linhas 559, 560, 566 e 567).
- O bloco de mutação que tira o `guardarOPulso` do rate-limit derruba esse caso por `-1` em `posicoes`. É o motivo certo: o cenário chega à cláusula.
- Cenário 2 pelo caso `a guarda posta antes do describe da borda não conta` (`:63`). A função `posicoesNaBorda` (`:52`) é cláusula nova e tem bloco próprio: sem o recorte (`const borda = arquivo`), a guarda é achada na posição 0 e `expect(posicoes[0]).toBe(-1)` cai. Ou seja, vermelho pelo motivo certo.
- O caso também confere que os outros três passos continuam sendo achados. Assim ele não passa à toa por um `describe` mal escrito.
- Se o texto `describe('pela borda` sumir do arquivo, `indexOf` devolve -1 e o `slice(-1)` deixa só o último caractere. Os quatro passos dão -1 e o caso do cenário 1 fica vermelho, então não há falso verde.
- Rodei `npx vitest run apps/api/test/pulso-global.int.test.ts` uma vez: 3 de 3 passaram.
- A tabela do documento e a contagem `--faltando` (8 blocos, 0 motivos) batem com o diff.
- Não há `.skip`, teste comentado nem mock que esconda a regra, e nada chama provedor de IA.
- Não há operação concorrente nova nesta rodada.

**Bloqueantes:** nenhum.

**Recomendações:**
- `apps/api/test/pulso-global.int.test.ts:53`: o recorte vai do `describe('pela borda` até o fim do arquivo. Hoje ele é o último `describe`, e o comentário em `:51` diz isso. Se alguém puser um `describe` depois dele com outra chamada a `guardarOPulso` ou a `devolverOPulso`, essa chamada contaria como sendo da borda. Vale cortar também no `describe(` seguinte, ou ter um caso que confira que a borda continua sendo o último.
- O caso em `:63` testa a própria função de leitura, com texto montado no teste, e não o arquivo real. Isso basta como prova do recorte, mas é bom saber que a garantia sobre o rate-limit vem do caso em `:57`.
