# Achados das revisões — `tasks/correcoes/2026-12-12-extensao-e-segunda-chamada-com-queda-registrada.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## infra-guardian · 1ª rodada · APROVADO · 2026-12-12 13:44:00 · `tasks/correcoes/2026-12-12-extensao-e-segunda-chamada-com-queda-registrada.md`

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

A correção mexe só em teste e no `TODO.md`. Não muda código de produção, query, migration, fila nem chamada de IA. A regra 80, item 6 (o tempo da queda volta ao limite da tentativa) segue igual. Os dois arquivos agora começam cada caso sem queda nenhuma e devolvem ao banco o que ele tinha antes. Antes, a manhã de segunda dependia de um banco de teste limpo para o teste ficar verde. Agora a regra vale com quedas já acumuladas, que é o que acontece num ambiente de verdade.

Pedido da revisão anterior (`infra-guardian`), conferido: antes de escolher o remédio para `segunda-chamada`, a correção investigou a causa. O limite do Caio fica 10 min atrás, e com mais de 10 min de quedas somadas dentro da tentativa dele, ele ainda não está vencido no encerramento. A queda semeada no `beforeAll` reproduz isso: são duas de 10 min, 20 min ao todo.

`guardarOPulso` roda antes de `subirApi`, e a devolução vem depois de `api.app.close()`, nos dois arquivos. O `delete from indisponibilidade` sem filtro conta com `fileParallelism: false`, que continua em `vitest.config.ts:29`.

Recomendações:
- No `afterAll` de `apps/api/src/atividade/extensao.int.test.ts` e de `apps/api/src/atividade/segunda-chamada.int.test.ts`, se `subirApi` falhar no `beforeAll`, `api.app.close()` quebra com `api` indefinido e `devolverOPulso` não roda. As quedas semeadas ficam no banco de teste. Usar `api?.app.close()`, ou rodar a devolução num `finally`.
- O caso de `saida-da-aba.int.test.ts` já está no `TODO.md` com prazo e dono. Ele precisa fechar antes da próxima validação, como o item registra.

## tenancy-guardian · 1ª rodada · APROVADO · 2026-12-12 13:44:01 · `tasks/correcoes/2026-12-12-extensao-e-segunda-chamada-com-queda-registrada.md`

VEREDITO: APROVADO
Tabelas verificadas: nenhuma tabela nova e nenhuma migration. A tarefa só mexe em teste. Ela apaga e semeia linhas em `indisponibilidade` e `pulso_da_api`, que são tabelas operacionais globais já existentes, sem dono por escola. Tudo pelo banco de teste, com `guardarOPulso` (`apps/api/test/pulso-global.fixture.ts`) guardando o estado antes e devolvendo no `afterAll`, depois de `api.app.close()`.
Queries verificadas: nenhuma query de repository nem endpoint foi alterado. No diff há só SQL de fixture nos dois arquivos de teste: o `insert` das quedas semeadas no `beforeAll`, o `delete from indisponibilidade` no `beforeEach` e a troca do guardar e devolver próprio de `segunda-chamada` por `guardarOPulso`. Nenhum endpoint passou a aceitar `escolaId` do cliente. Nada de `@Unscoped()` novo.
Teste de isolamento: presente e efetivo. No caso "nos repositories, o id certo com a escola trocada…" de `apps/api/src/atividade/segunda-chamada.int.test.ts`, entre as linhas 433 e 490, as checagens de escopo ficaram como estavam. São elas:
- escola trocada, ano de ninguém e escola B com a professora A, para `originalDaSegundaChamada` e `quemEnviou`;
- `saveConvocados` com escola ou ano trocado rejeitado pela FK composta;
- o lado do aluno com o colega não convocado, a escola trocada e o ano de ninguém;
- o repository sem contexto rejeitado.

A única expectativa que ficava vermelha era a da linha 457, `quemEnviou` com o Caio no contexto da própria dona. Ela depende do tempo de queda devolvido, não do escopo, o que confirma a causa descrita na tarefa. Se a cláusula de escola ou de ano sair do repository, as checagens das linhas 447 a 453 e 479 a 486 continuam quebrando.
Bloqueantes: nenhum
Recomendações: nenhuma nova. Seguem no `TODO.md` a guarda de `current_database()` em `guardarOPulso` e a guarda contra integração em paralelo, porque o `delete from indisponibilidade` sem filtro só é seguro no banco de teste, um arquivo por vez.

## privacy-guardian · 1ª rodada · APROVADO · 2026-12-12 13:44:05 · `tasks/correcoes/2026-12-12-extensao-e-segunda-chamada-com-queda-registrada.md`

VEREDITO: APROVADO

Campos pessoais tocados: nenhum. A correção mexe só em dois testes de integração e no `TODO.md`. Os testes leem e gravam apenas `indisponibilidade` (`id`, `inicio`, `fim`) e `pulso_da_api` (`ultimo_em`), que são fatos globais da API, sem escola e sem pessoa (`packages/core/src/db/schema/prova-online.ts:142`).

Fora da tabela de dados do docs/lgpd.md: nada. Não há coluna nova nem migration.

Autorização por objeto: ok. Nenhuma rota, repository ou query de produção mudou. A tarefa responde à dúvida da 1ª rodada: em "nos repositories, o id certo com a escola trocada…", a expectativa que falhava era só a de `quemEnviou` com o Caio, no contexto da própria dona da prova. As expectativas de escopo continuam no arquivo e não foram alteradas.

Logs: limpos. Os dois arquivos não ganharam `console` nem `logger`.

Auditoria: não se aplica. Não há leitura de dado de aluno por coordenação ou rede, nem exportação, nota, permissão ou saída de IA.

Envio externo: nenhum.

Seed/fixture: sintético. As quedas semeadas são intervalos relativos a `now()`. Os alunos e escolas continuam vindo das fixtures que já existiam (`SessaoFixtures`, `montarEscolaComAssistente`).

Bloqueantes: nenhum.

O que pedi na 1ª rodada da correção anterior foi feito. Nos dois arquivos, `guardarOPulso` roda antes de `subirApi`, e a devolução vem depois de `api.app.close()` e antes de `bancada.fechar()`:
- `apps/api/src/atividade/extensao.int.test.ts`, linhas 153 e 177
- `apps/api/src/atividade/segunda-chamada.int.test.ts`, linhas 105 e 138

Em `segunda-chamada`, o ajudante substituiu a rotina de guardar e devolver que o arquivo tinha. Ela não devolvia queda apagada e lia o pulso como `Date`, perdendo os microssegundos. Agora o estado global volta como estava, com o mesmo id.

Recomendações:
- O `delete from indisponibilidade` sem filtro no `beforeEach` dos dois arquivos aumenta o estrago se a integração rodar fora do banco de teste. Isso reforça o item que já está aberto no `TODO.md`: `guardarOPulso` deve conferir `current_database()` e recusar outro banco, e precisa de uma guarda que impeça a integração de rodar em paralelo. Os dois itens continuam valendo e não bloqueiam esta correção, porque nenhum dado de pessoa está em jogo.
- `saida-da-aba.int.test.ts` tem o mesmo defeito e já está registrado no `TODO.md`, com prazo e dono. Na correção dele, use o mesmo padrão: guardar antes de subir a API e devolver depois de `close()`.

Pergunta de fechamento: a correção não muda o que o sistema guarda sobre um aluno nem para onde isso é enviado. O arquivo do titular (`apps/api/test/arquivo-do-titular.int.test.ts`) continua cobrindo essa resposta.

## conformidade-reviewer · 1ª rodada · APROVADO · 2026-12-12 13:44:10 · `tasks/correcoes/2026-12-12-extensao-e-segunda-chamada-com-queda-registrada.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum nesta tarefa. Ela só mexe nos dois testes de integração e no `TODO.md`, e nenhuma linha do diff grava, lê ou cria `Nota`, `Correcao` ou campo de avaliação. Todos com autor humano? sim (nada mudou)
Decisão autônoma sobre aluno: ausente
Aprovação registrada: ok (fluxo não tocado)
Supervisão do tutor: ok (não tocado)
Autonomia declarada e visível: sim (não tocado)
Bloqueantes: nenhum

**O que conferi**

- **Era só o tempo, não o escopo.** A rodada anterior me pediu para confirmar que o caso "nos repositories, o id certo com a escola trocada…" falhava só pelo tempo da queda, e não por escopo. Confirmo. Em `apps/api/src/atividade/segunda-chamada.int.test.ts`, as checagens de escopo ficam nas linhas 444–455: escola trocada, ano de ninguém, e escola da B com a professora da A. Elas rodam antes da expectativa que caía, na linha 457 (`quemEnviou(original.id, [ana, caio])`). Essa expectativa roda no contexto da própria escola dona e depende só de o Caio estar gravado como enviado no limite, o que a queda somada atrasava. Nenhuma expectativa de isolamento entre escolas foi mudada nem afrouxada; o diff não toca o corpo dos casos.
- **A regra do limite continua provada.** Apagar as quedas no `beforeEach` não deixa a regra 80, item 6, sem teste: os casos que provam a devolução do tempo criam a própria queda e conferem o efeito. São as linhas 392–393, 476–477 e 678 de `apps/api/src/atividade/extensao.int.test.ts`. A mutação que tira o `delete` faz cair os cinco casos do sintoma, então a correção é necessária, não decorativa.
- **Nada da regra 70 foi tocado.** O diff não chega a discursiva ou redação, ao tutor, à autonomia de agente, à auditoria nem a indicador de professor. `indisponibilidade` e `pulso_da_api` são tabelas globais de operação, sem dado de aluno nem saída de IA.

**Recomendações**

1. Fazer logo o item novo do `TODO.md` sobre `apps/api/src/atividade/saida-da-aba.int.test.ts`. Aquele arquivo prova a exceção da D70 (a vencida devolve 404), e um vermelho causado pelo ambiente nele mascara a prova dessa regra. O prazo "antes da próxima validação" está certo.
2. Os comentários dos dois `beforeEach` repetem a ressalva de "só no banco de teste". A trava de verdade é o item já aberto de fazer `guardarOPulso` conferir `current_database()`. Vale ligá-lo a esta correção na retro, já que agora há mais dois arquivos que apagam `indisponibilidade` sem filtro.

## revisor-geral · 1ª rodada · APROVADO · 2026-12-12 13:44:15 · `tasks/correcoes/2026-12-12-extensao-e-segunda-chamada-com-queda-registrada.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok. A correção mexe só em teste, nenhum código de produção mudou e não há divergência de arquitetura a registrar.
Portão local: carimbo válido. O `conferir` confirmou typecheck, lint, segredo, dependências, unidade e alvo para o código atual.
Bloqueantes: nenhum.

O que conferi:
- **As três exigências da 1ª rodada foram atendidas:**
  - O `guardarOPulso` roda antes de `subirApi`, e a devolução vem depois de `api.app.close()` nos dois arquivos.
  - A causa em `segunda-chamada` foi investigada antes de escolher o remédio: o Caio é montado com o limite 10 min atrás, e mais de 10 min de queda somados empurram esse limite.
  - O documento separa o caso "nos repositories, o id certo com a escola trocada…" das expectativas de escopo: a única que caía era a de `quemEnviou`, por causa do tempo devolvido.
- **O `beforeEach` que apaga as quedas não estraga outros casos:**
  - Em `extensao`, os casos que gravam uma queda (linhas 392–393, 476–477 e 678) fazem isso depois do `beforeEach`, e cada um apaga a sua no `finally`.
  - Em `segunda-chamada`, nenhum caso depende de queda deixada por outro.
- **A semente do `beforeAll` torna o vermelho reproduzível** sem depender do que o banco já tem, e as linhas `falha:` das cinco mutações existem nos arquivos: extensao 405, 684 e o `toHaveLength(1)` da 489; segunda-chamada 193 e 457.
- **O guardar e devolver próprio de `segunda-chamada` foi trocado pelo ajudante comum.** O código antigo não devolvia a queda apagada e lia o pulso como `Date`, perdendo precisão. Agora só existe um jeito de fazer isso.
- **O caso que ficou de fora (`saida-da-aba.int.test.ts`)** está registrado no `TODO.md`, com dono e prazo. O item antigo foi marcado como feito, com a causa achada.

Recomendações:
1. Agora há dois jeitos de tirar as quedas do caminho: o `semQuedaNemLacuna()` chamado em cada caso de `prova-online-aluno.int.test.ts` e o `beforeEach` com `delete from indisponibilidade` destes dois arquivos. A correção de `saida-da-aba` já vai precisar do mesmo; vale levar um só ajudante para `apps/api/test/pulso-global.fixture.ts`, junto da cláusula de `current_database()` que já está pendente no `TODO.md`.
2. Os textos do JSDoc do `beforeEach` (`extensao.int.test.ts:168-171` e `segunda-chamada.int.test.ts:128-131`) repetem quase igual o que já está no cabeçalho do ajudante. Um link para ele, mais a frase do motivo específico do arquivo (o caso do Caio), bastaria.

Arquivos auditados:
- tasks/correcoes/2026-12-12-extensao-e-segunda-chamada-com-queda-registrada.md
- apps/api/src/atividade/extensao.int.test.ts
- apps/api/src/atividade/segunda-chamada.int.test.ts
- apps/api/test/pulso-global.fixture.ts
- TODO.md

## test-engineer · 1ª rodada · APROVADO · 2026-12-12 13:45:10 · `tasks/correcoes/2026-12-12-extensao-e-segunda-chamada-com-queda-registrada.md`

VEREDITO: APROVADO

**Cenários exigidos:** a correção mexe só em teste. A regra que ela precisa provar é esta: os dois arquivos ficam verdes seja qual for a queda que o banco de teste já tenha guardada, e voltam a ficar vermelhos quando sai o `delete` do `beforeEach`. Para isso, cada um dos cinco casos do sintoma precisa de um bloco de mutação. Também conferi duas coisas:
- se o vermelho de "nos repositories, o id certo com a escola trocada…" vem do tempo devolvido, e não de escopo entre escolas;
- se o banco volta ao que era no fim, com `guardarOPulso` chamado antes de subir a API e a devolução feita depois de `api.app.close()`.

**Cobertos:**
- **Os cinco casos do sintoma têm bloco de mutação e falham pelo motivo certo.**
  - "quem não começou…": a queda semeada (30 a 20 min atrás) cai dentro da tentativa da Bia, que começou há 30 min. O limite anda perto de 10 min a mais e a asserção `toBe(10 * MINUTO)` cai.
  - "lê numa consulta só…": a tentativa da Ana começou há 30 min, então a leitura traz 2 quedas, e `toHaveLength(1)` cai.
  - "a queda fechada da API…": depois que o caso apaga a queda dele, a semeada ainda adia em 10 min o limite da Ana, que começou há 60 min. A contagem fica em 0 enviada no lugar de 1, e a linha 684 cai.
  - Os dois de `segunda-chamada`: as duas quedas de 10 min caem dentro da tentativa do Caio, que começou há 50 min com o limite 10 min atrás. Somam 20 min, o limite passa a ser daqui a 10, e o encerramento não o grava como `envio: 'limite'`.
  - A explicação de por que passava com uma queda só (o limite empatava com o instante do encerramento) bate com o código.
- **O caso dos repositories falha pelo tempo, não por escopo.** As asserções de escopo (linhas 444-455) vêm antes e não dependem do Caio. A única que depende dele é a de `quemEnviou` com `[ana, caio]` (linha 457), no contexto da própria dona.
- **O banco volta ao que era no fim.** Nos dois arquivos, `guardarOPulso` roda antes de `subirApi`, e a devolução vem depois de `api.app.close()`. Em `segunda-chamada`, o guardar e devolver feito à mão (que não devolvia a queda apagada e lia o pulso como `Date`) foi trocado pelo ajudante.
- **Nada no arquivo depende de uma queda que sobra de um caso para o outro.** Os casos que gravam queda (linhas 392, 476, 678) apagam a deles no `finally`, e o `beforeEach` não atrapalha nenhum.
- `fileParallelism: false` está confirmado em `vitest.config.ts:29`, que é a condição para o `delete` sem filtro ser seguro.
- Não há `.skip`, teste comentado nem mock. Não há IA envolvida.
- Rodei cada arquivo uma vez, sem alterar nada: `extensao` deu 25 de 25 e `segunda-chamada` deu 18 de 18.
- O `--faltando` dá 0 linhas, o que é coerente com uma correção só de teste (a RF17 não se aplica).

**Bloqueantes:** nenhum.

**Recomendações:**
1. Em `apps/api/src/atividade/extensao.int.test.ts:176-180` e `apps/api/src/atividade/segunda-chamada.int.test.ts:136-140`, a queda semeada pode ficar presa no banco se o `beforeAll` falhar.
   - Como acontece: a semeadura roda antes de `subirApi`. Se `subirApi` ou a montagem da escola falharem, `api` fica indefinido, `api.app.close()` lança erro e `devolverOPulso` nunca roda. Como o vitest pula os casos, o `beforeEach` também não roda.
   - Consequência: a queda semeada fica no banco de teste compartilhado e derruba os arquivos seguintes, que é exatamente o defeito que esta correção ataca.
   - Correção: usar `await api?.app.close()`, ou pôr a devolução num `finally`.
   - O mesmo padrão existe em `prova-online-aluno.int.test.ts:98-99`. Fica para a próxima tarefa que tocar esses arquivos, ou para quem fizer a correção de `saida-da-aba` que já está no `TODO.md`.
2. O comentário da semeadura no `beforeAll` poderia dizer que ela só aparece quando falta o `delete` (ela existe para a mutação e para a reprodução), para ninguém achar que é cenário do caso.
3. O item novo do `TODO.md` sobre `saida-da-aba.int.test.ts` está bem registrado. Quando essa correção for feita, vale que ela use a mesma semeadura e os mesmos blocos de mutação desta.

## revisor-geral · 2ª rodada · APROVADO · 2026-12-12 13:55:01 · `tasks/correcoes/2026-12-12-extensao-e-segunda-chamada-com-queda-registrada.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok. É uma correção que mexe só nos dois arquivos de teste, sem tocar em código de produção nem na arquitetura.
Portão local: carimbo válido. O `conferir` cobre typecheck, lint, segredo, dependências, unidade e alvo.
Bloqueantes: nenhum

Esta rodada não tinha correções exigidas. O que mudou foi isto:
- O `afterAll` dos dois arquivos agora chama `api?.app.close()`. Se o `beforeAll` falhar antes de a API subir, a devolução das quedas ainda roda.
- Os comentários ficaram mais curtos e mandam para o JSDoc de `guardarOPulso`, em `apps/api/test/pulso-global.fixture.ts`. Esse JSDoc explica que apagar sem filtro só é seguro no banco de teste, com um arquivo rodando por vez.
- O documento da correção registra a evidência do `?.` e as recomendações da 1ª rodada, cada uma com destino.
- O item do `TODO.md` sobre `saida-da-aba` agora inclui o padrão a seguir e as duas recomendações que ficaram de fora: o mesmo `afterAll` em `prova-online-aluno.int.test.ts` e um ajudante único com a conferência de `current_database()`.

Nada disso muda o que os casos provam. Os blocos `mutacao` continuam batendo com as linhas, porque o `select 1` mantém a numeração.

Recomendações:
- Nos dois arquivos (`extensao.int.test.ts:69`, `segunda-chamada.int.test.ts:28`), `api` é declarado `let api: TestApi`, sem `| undefined`. O `?.` em `extensao.int.test.ts:174` e em `segunda-chamada.int.test.ts:134` fica coberto só pelo comentário, e o tipo não mostra que o valor pode faltar.
- Se `api.app.close()` lançar erro, o `devolverOPulso` não roda e as quedas semeadas ficam no banco. Um `try/finally` no `afterAll` resolveria. Cabe levar isso para o ajudante único que já está no `TODO.md`.

## test-engineer · 2ª rodada · APROVADO · 2026-12-12 13:55:07 · `tasks/correcoes/2026-12-12-extensao-e-segunda-chamada-com-queda-registrada.md`

VEREDITO: APROVADO

Cenários exigidos: o caminho feliz é que as duas suítes passem mesmo com quedas já gravadas no banco. Os casos de borda são uma queda só (`extensao`) e várias acumuladas, somando mais de 10 min dentro da tentativa do Caio (`segunda-chamada`). O terceiro cenário, novo nesta rodada, é o `beforeAll` falhar antes de a API subir: a devolução do pulso precisa rodar assim mesmo. Esta correção mexe só em teste, por isso não há cenário de permissão nem de isolamento novo. O caso de escopo em "nos repositories, o id certo com a escola trocada…" já existia e não mudou.

Cobertos:
- **O que mudou desde a 1ª rodada.** Nos dois arquivos, só três coisas:
  - comentários reescritos no `beforeAll` (`extensao.int.test.ts:154`, `segunda-chamada.int.test.ts:106`) e no `beforeEach` (`:168` e `:128`);
  - `api?.app.close()` no `afterAll`;
  - o documento da correção ganhou a tabela de recomendações e a linha nova em "Correção".
  
  Não mudou nenhuma asserção, nenhum caso e nenhuma linha que os blocos `mutacao` leem. O `delete from indisponibilidade` continua em `:170` e `:130`, e os cinco blocos seguem valendo para o código atual.
- **A cláusula nova sem bloco `mutacao`.** O `?.` no `afterAll` só age quando nenhum caso roda, então não dá para escrever um bloco que o prove. O documento diz isso por escrito e registra a evidência manual: com um `throw` no lugar do `subirApi`, sobram 0 quedas com o `?.` e 3 sem ele. É limpeza de fixture, não regra de negócio, e não conto como cláusula sem teste.
- **As recomendações da 1ª rodada.** Cada uma tem destino escrito na tabela do documento, e o item de `saida-da-aba` no `TODO.md` foi ampliado com o padrão a seguir, com prazo ("antes da próxima validação") e dono.
- **Os quatro pontos de sempre.** Não há `.skip`, nenhum mock esconde a regra e nenhum teste chama provedor de IA. Concorrência não se aplica a esta correção.

Bloqueantes: nenhum.

Recomendações:
- Não consegui rodar os dois arquivos neste worktree (`npx vitest run` nos dois em `apps/api`). O vitest para antes de qualquer caso com "Failed to resolve entry for package `@educa/core`". O pacote não está compilado aqui, e compilar escreveria arquivos, coisa que esta rodada não permite. Pelo que mudou, só comentários e o `?.`, não espero efeito nenhum nos 43 casos. Mesmo assim, antes do commit, a última corrida dos dois arquivos deveria ficar registrada, num ambiente com o `@educa/core` compilado.
- Em `extensao.int.test.ts:69` e `segunda-chamada.int.test.ts:28`, `api` está tipado como `TestApi`, sem `| undefined`. Um lint com `no-unnecessary-condition` pode marcar o `?.` como desnecessário. Declarar `let api: TestApi | undefined`, ou confirmar que o lint do repositório aceita, deixa o tipo de acordo com a intenção do comentário.

Arquivos relevantes:
- apps/api/src/atividade/extensao.int.test.ts
- apps/api/src/atividade/segunda-chamada.int.test.ts
- tasks/correcoes/2026-12-12-extensao-e-segunda-chamada-com-queda-registrada.md
