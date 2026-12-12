# Achados das revisões — `tasks/correcoes/2026-12-12-prova-online-com-queda-registrada.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## infra-guardian · 1ª rodada · APROVADO · 2026-12-12 12:49:07 · `tasks/correcoes/2026-12-12-prova-online-com-queda-registrada.md`

VEREDITO: APROVADO
Caminho quente tocado: nenhum (a mudança é só em teste, no ajudante de teste e num comentário do `vitest.config.ts`; nenhum código de produção mudou)
Rate limit: ok (o caso do balde do `comecar`, "31ª é 429, outro aluno atrás do mesmo IP passa", continua no arquivo sem mudança de regra)
Fila e prioridade: ok (não se aplica)
Concorrência: protegida (os casos (a), (b) e (c) de começar × começar, mudar a janela × começar e enviar × responder seguem iguais, só com `semQuedaNemLacuna` no lugar de `pulsar`)
Índice e paginação: ok (não se aplica)
Degradação de IA: não se aplica
Migration: não se aplica
Métrica e alerta: ok (não se aplica)
Bloqueantes: nenhum

Recomendações:
- `apps/api/src/atividade/extensao.int.test.ts` e `apps/api/src/atividade/segunda-chamada.int.test.ts` têm o mesmo defeito: o resultado do teste depende das quedas que já estão no banco. Estão no `TODO.md` com prazo "antes da próxima validação". Se a validação rodar antes dessa correção, reprova de novo pelo mesmo motivo. Em `segunda-chamada`, a causa dos dois casos vermelhos com várias quedas acumuladas não foi investigada e precisa ser antes de aplicar o mesmo remédio.
- `semQuedaNemLacuna` (`apps/api/src/atividade/prova-online-aluno.int.test.ts:252`) apaga `indisponibilidade` sem filtro. Isso só é seguro enquanto a integração rodar um arquivo por vez (`fileParallelism: false`), o que a nota no `vitest.config.ts` agora registra. Vale trocar a nota por uma guarda que falhe se alguém ligar o paralelismo sem antes dar um banco a cada trabalhador.
- Não rodei a suíte nesta auditoria. As contagens (52 de 52, 21 de 21 e as dez rodadas estáveis) vêm do registro da tarefa em `tasks/correcoes/2026-12-12-prova-online-com-queda-registrada.md`.

## tenancy-guardian · 1ª rodada · APROVADO · 2026-12-12 12:49:08 · `tasks/correcoes/2026-12-12-prova-online-com-queda-registrada.md`

VEREDITO: APROVADO
Tabelas verificadas: nenhuma tabela nova nem migration. `indisponibilidade` e `pulso_da_api` já existiam e são globais e sem escola por exceção já registrada (`packages/core/src/db/schema/prova-online.ts:23-25`, que remete ao item 1 de `docs/modelo-de-dados.md`). O id dessas quedas é UUID: o ajudante faz o cast para `uuid[]`.
Queries verificadas: o diff não toca repository, controller nem schema. Só mudam SQL de teste e de ajudante de teste em quatro arquivos:
- `apps/api/test/pulso-global.fixture.ts`
- `apps/api/src/atividade/prova-online-aluno.int.test.ts`
- `apps/api/src/atividade/discursiva/resposta-discursiva.int.test.ts`
- `apps/api/test/pulso-global.int.test.ts`

Essas queries só alcançam as duas tabelas globais. Nenhuma lê ou grava dado de escola fora de escopo. Nenhum endpoint passou a aceitar `escolaId` do cliente, e não surgiu nenhum `@Unscoped()`.
Teste de isolamento: presente e efetivo. Os casos de "alcance e isolamento" e os de repository com a escola ou o ano trocado, em `prova-online-aluno.int.test.ts`, mantêm as asserções. Neles só a preparação mudou, de `pulsar()` para `semQuedaNemLacuna()`, o que não muda o que provam sobre o escopo.
Bloqueantes: nenhum
Recomendações:
- O `delete from indisponibilidade` sem filtro em `prova-online-aluno.int.test.ts:253` só é seguro porque a integração roda com `fileParallelism: false`. Hoje isso está garantido apenas por comentário em `vitest.config.ts`. Uma guarda que recuse rodar a integração em paralelo, ou fora do banco de teste, tornaria isso estrutural.
- `extensao.int.test.ts` e `segunda-chamada.int.test.ts` ainda têm o mesmo defeito. Já estão no `TODO.md` com prazo, e não há impacto em tenancy.

## privacy-guardian · 1ª rodada · APROVADO · 2026-12-12 12:49:12 · `tasks/correcoes/2026-12-12-prova-online-com-queda-registrada.md`

VEREDITO: APROVADO

Campos pessoais tocados: nenhum. A mudança só mexe em teste, num ajudante de teste e num comentário de configuração. As tabelas alteradas são `indisponibilidade` (id, início e fim de cada queda) e `pulso_da_api` (um instante). As duas são globais, não têm escola e não guardam nenhum dado de pessoa.

Fora da tabela de dados do docs/lgpd.md: nada. Nenhuma migration e nenhum campo novo.

Autorização por objeto: ok. As rotas, os repositories e o escopo não mudaram. Os casos de isolamento de `prova-online-aluno.int.test.ts` continuam iguais: outra turma e outra escola recebem NAO_ENCONTRADO, o aluno transferido também, a escola sem ano em curso também, e o repository com escola trocada ou ano trocado não acha nada. A única troca nesses casos é `pulsar()` por `semQuedaNemLacuna()`.

Logs: limpos. A sentinela que prova que o texto da discursiva fica fora do log, do corpo do erro e da auditoria não mudou (`apps/api/src/atividade/discursiva/resposta-discursiva.int.test.ts:347-394`). O `linhasDeLog` continua passado ao `subirApi` (linha 89).

Auditoria: não se aplica. Nenhuma ação auditável foi criada ou alterada.

Envio externo: nenhum.

Seed/fixture: sintético. Os alunos são "Aluna Sintética Ana", "Aluno Sintético Caio" e assim por diante. As quedas semeadas são instantes inventados (`em(-30)`/`em(-20)` e `2020-03-02 10:00:00.123456`). O ajudante só alcança o banco de teste: `SessaoFixtures` cria o pool a partir de `urlDoBancoDeTeste()` (`apps/api/test/sessao.fixture.ts:85`). O cabeçalho de `apps/api/test/pulso-global.fixture.ts` proíbe usá-lo em banco compartilhado ou com dado real, e a nota nova em `vitest.config.ts:27-28` explica por que os arquivos de integração rodam um por vez.

Pergunta de fechamento: a mudança não toca nenhum caminho por onde a resposta passa (arquivo do titular, auditoria, `ExecucaoAgente`), então a resposta continua a mesma de antes.

Bloqueantes: nenhum.

Recomendações:
- O `guardarOPulso` (`apps/api/test/pulso-global.fixture.ts:11`) apaga toda a tabela `indisponibilidade` e põe de volta o que guardou. Hoje ele só fica no banco de teste por dois motivos: os pools que o chamam vêm de `urlDoBancoDeTeste()`, e o comentário pede isso. Uma checagem barata no próprio ajudante deixaria isso garantido por código e não só por disciplina. Por exemplo: `select current_database()` comparado ao nome do banco de teste, recusando se for outro.
- `extensao.int.test.ts` e `segunda-chamada.int.test.ts` já estão no `TODO.md` com prazo "antes da próxima validação". Na correção desses dois, vale manter o mesmo padrão: guardar com `guardarOPulso` antes de subir a API e devolver depois de `api.app.close()`.

## conformidade-reviewer · 1ª rodada · APROVADO · 2026-12-12 12:49:17 · `tasks/correcoes/2026-12-12-prova-online-com-queda-registrada.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum nesta tarefa. Todos com autor humano? Sim. O diff não toca em `Nota`, `Correcao` nem em nenhum caminho de escrita: só muda testes de integração, um ajudante de teste e um comentário de configuração.

Decisão autônoma sobre aluno: ausente. A regra do limite da tentativa (o tempo da queda devolvido ao aluno, `TEMPO_ESGOTADO`, a vencida gravada com `envio=limite`) é a mesma de antes. A correção tira do caminho a queda que o banco de teste já tinha, para o teste medir a regra e não o estado do banco. Nenhuma asserção sobre o resultado da prova ficou mais fraca.

Aprovação registrada: ok. Nenhuma saída de IA nem fluxo de aprovação foi tocado.

Supervisão do tutor: ok. O tutor não foi tocado.

Autonomia declarada e visível: sim. A governança e a declaração de autonomia não foram tocadas.

Pontos conferidos que dizem respeito à regra 70:
- **D55 (discursiva e redação).** Em `apps/api/src/atividade/discursiva/resposta-discursiva.int.test.ts` só mudaram o `beforeAll` e o `afterAll` dos dois blocos, que passam a usar `guardarOPulso`. Os casos da sentinela do texto da discursiva fora do log e do corpo do erro estão intactos. Nada no diff cria campo, prompt ou tela com nota, conceito ou devolutiva de IA sobre o texto do aluno.
- **Regra 70, item 7 (supervisão não é vigilância) e D70.** Nenhum dado novo sobre o aluno é medido. `indisponibilidade` e `pulso_da_api` medem a disponibilidade da API, são globais e não guardam aluno, tempo ocioso nem navegação. `saida-da-aba.int.test.ts` não foi tocado.
- **Regra 70, itens 8 e 9 (professor e adoção).** Nada no diff toca indicador de professor.
- **Os arquivos de checagem citados na regra 70** (`mvp-tables.int.test.ts`, `assistente.int.test.ts`, `entrega.int.test.ts`, `artefato.int.test.ts`, `tutor.int.test.ts`, `governanca.int.test.ts`, `auditoria.int.test.ts`, `sentinela.int.test.ts`, `discursiva-fora-da-ia.test.ts`) estão fora do diff, então nenhuma prova da regra perdeu cobertura.
- **`docs/regulacao.md`** não foi alterado, e a correção não pede que seja.
- **Foi dado sintético?** Sim. A queda semeada por `quedaAntiga` e a do novo caso de `pulso-global.int.test.ts` são instantes fabricados, sem pessoa.

Bloqueantes: nenhum.

Recomendações:
- Os mesmos testes com o mesmo defeito em `extensao.int.test.ts` (3 vermelhos com uma queda) e em `segunda-chamada.int.test.ts` (2 vermelhos com várias quedas acumuladas, causa não investigada) ficaram no `TODO.md` com prazo "antes da próxima validação". O código da regra não muda, mas um vermelho de teste do tempo devolvido ao aluno na validação vira de novo achado de quem audita a prova online. A correção própria precisa sair antes dela, como o item já diz.
- Nas duas causas de vermelho de `segunda-chamada.int.test.ts`, vale confirmar na correção própria que o caso "nos repositories, o id certo com a escola trocada…" falha só pelo tempo devolvido e não por escopo. É assunto do `tenancy-guardian`, mas fica registrado aqui porque a causa não foi investigada.

## revisor-geral · 1ª rodada · APROVADO · 2026-12-12 12:49:22 · `tasks/correcoes/2026-12-12-prova-online-com-queda-registrada.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok
Portão local: carimbo válido (`portão local válido para o código atual (typecheck, lint, segredo, dependencias, unidade, alvo)`)
Bloqueantes: nenhum

Recomendações:
- `apps/api/src/atividade/prova-online-aluno.int.test.ts:345`: o comentário "Uma queda gravada nos últimos 35 min … andaria o limite que o caso compara" sobrou de quando só este caso apagava as quedas. Agora todo caso chama `semQuedaNemLacuna`, e a explicação já está no docstring do arquivo e no do ajudante. Pode sair.
- `apps/api/src/atividade/prova-online-aluno.int.test.ts:248` e `:316`: os dois casos semeiam uma queda (`quedaAntiga`) e a apagam na linha seguinte. O motivo é fazer a mutação do `delete` dar vermelho mesmo num banco sem queda, e o comentário diz isso. Mas quem lê o caso sem o documento da correção estranha. Tirar a semeadura do corpo do caso e pôr num ajudante com nome que diga a intenção, como `comQuedaJaRegistrada`, deixaria isso claro.
- `apps/api/test/pulso-global.fixture.ts:443`: a devolução reinsere só `id`, `inicio` e `fim`. Hoje isso basta, porque a tabela só tem essas três colunas (`packages/core/src/db/schema/prova-online.ts:142`). Coluna nova em `indisponibilidade` voltaria com o valor padrão, sem aviso. Vale uma linha no docstring do ajudante, ou um teste que compare as colunas de `information_schema` com as três que ele devolve.
- O `TODO.md` registra o mesmo defeito em `extensao.int.test.ts` e `segunda-chamada.int.test.ts`, com prazo "antes da próxima validação". Ficar fora desta correção está certo, porque o documento não pediu esses arquivos. Mas a validação de discursiva-e-redacao pode reprovar de novo por eles, então a próxima correção precisa sair antes dela.

## test-engineer · 1ª rodada · APROVADO · 2026-12-12 12:50:13 · `tasks/correcoes/2026-12-12-prova-online-com-queda-registrada.md`

VEREDITO: APROVADO

**Cenários exigidos:**
- **O que falhava:** com uma queda já registrada no banco de teste, de 30 a 20 minutos atrás, os dois casos têm de ficar verdes. São "um minuto antes do limite grava…" e "a lista conta como vencida a tentativa…".
- **Sem depender do banco:** o vermelho tem de aparecer mesmo com o banco sem queda nenhuma, porque o próprio caso semeia a queda antes de tirá-la.
- **O ajudante `guardarOPulso`:**
  - a queda apagada depois de guardar volta com o mesmo id e os mesmos microssegundos;
  - a queda que não foi apagada não quebra a devolução;
  - a queda nova sai e o pulso volta ao instante guardado.
- **As três cópias** passam a usar o ajudante, com a devolução depois de `api.app.close()`.
- **O caso que apagava as quedas das últimas 3 h** passa a tê-las devolvidas no fim.
- **Fora de escopo:** isolamento, permissão e concorrência. A mudança é só de teste e de ajudante de teste, sem código de produção.

**Cobertos:**
- **Os dois casos da prova online:** `apps/api/src/atividade/prova-online-aluno.int.test.ts:272` e `:403` semeiam `quedaAntiga()` e chamam `semQuedaNemLacuna()` em seguida.
  - O primeiro posiciona a tentativa em -41/-1 e o segundo em -41/-3. A queda de -30 a -20 cai dentro das duas e devolveria 10 min. Sem o `delete`, o primeiro daria 200 e o segundo `em_andamento`.
  - O vermelho, portanto, vem da cláusula certa e não depende do que o banco já tinha.
- **Reinserção da queda apagada:** `apps/api/test/pulso-global.int.test.ts:48`, "a queda apagada depois de guardar volta…". Compara id, `inicio` e `fim` em texto antes e depois, então pega também a leitura como `Date`: o `pg` serializa com milissegundos, `.123` contra `.123456`.
- **`on conflict do nothing`:** `apps/api/test/pulso-global.int.test.ts:32`. A queda de 2020-03-01 continua no banco, e a reinserção sem `on conflict` daria chave duplicada dentro do caso.
- **Mutações:** os cinco blocos do documento batem com o `git diff`, e cada um alcança a sua cláusula. Como a tarefa não toca `apps/*/src` nem `packages/*/src` fora de teste, o RF17 não se aplica. Mesmo assim, toda condição nova do ajudante tem bloco.
- **Três cópias:**
  - `resposta-discursiva.int.test.ts` usa o ajudante nos dois blocos, em `:44`/`:57` e em `:525`/`:538`;
  - `prova-online-aluno.int.test.ts` em `:144`/`:159`;
  - a devolução vem depois de `api.app.close()` nos três.
- **O caso das últimas 3 h** (`:473`) agora usa `semQuedaNemLacuna()`, e o `afterAll` devolve as quedas apagadas.
- **Corrida com o pulso:** não há corrida entre o `delete` e o `update` de `semQuedaNemLacuna`. A API em processo não pulsa sozinha, porque só o `main.ts` liga o `PulsoService` (`ouvirDepoisDoPrimeiroPulso`).
- **Sem `.skip` e sem teste comentado** nos arquivos alterados.
- **Rodada:** `npx vitest run` com `pulso-global`, `prova-online-aluno` e `resposta-discursiva` deu 52 de 52.

**Bloqueantes:** nenhum.

**Recomendações:**
1. **Caso de `indisponibilidade` vazia:** `apps/api/test/pulso-global.int.test.ts` não tem caso para a tabela vazia na hora de guardar. Nesse caso, `$1::uuid[]` vazio no `<> all` apaga tudo e o `unnest` vazio não insere nada. O comportamento está certo, mas hoje só a leitura do código o garante.
2. **Ordem fixada por teste:** só o `rate-limit.int.test.ts` tem a ordem "guardar antes de subir, devolver depois de parar" fixada por teste (`posicoesNaBorda`). Em `prova-online-aluno` e `resposta-discursiva` o risco é baixo, porque a API em processo não pulsa. Se um dia ela passar a pulsar, vale estender a guarda.
3. **Comentário desatualizado:** o de `prova-online-aluno.int.test.ts:474` ("Uma queda gravada nos últimos 35 min…") ainda descreve o filtro de 3 h que saiu. Agora o caso tira todas as quedas.
4. **Mesmo defeito em mais dois arquivos:** `extensao.int.test.ts` tem 3 vermelhos com uma queda. `segunda-chamada.int.test.ts` teve 2 vermelhos com várias quedas acumuladas, de causa não investigada. Os dois estão no `TODO.md` com prazo "antes da próxima validação". Como a validação anterior reprovou por esse mesmo motivo, a correção própria deles deveria vir antes dela, e não depois.

Arquivos auditados:
- tasks/correcoes/2026-12-12-prova-online-com-queda-registrada.md
- apps/api/src/atividade/prova-online-aluno.int.test.ts
- apps/api/src/atividade/discursiva/resposta-discursiva.int.test.ts
- apps/api/test/pulso-global.fixture.ts
- apps/api/test/pulso-global.int.test.ts
- vitest.config.ts
- TODO.md

## revisor-geral · 2ª rodada · APROVADO · 2026-12-12 13:03:04 · `tasks/correcoes/2026-12-12-prova-online-com-queda-registrada.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok
Portão local: carimbo válido (`portão local válido para o código atual (typecheck, lint, segredo, dependencias, unidade, alvo)`)
Bloqueantes: nenhum

Esta rodada só mexeu no que a 1ª deixou como recomendação, e cada mudança fecha a sua.

- **O ajudante `comQuedaJaRegistrada`** (`apps/api/src/atividade/prova-online-aluno.int.test.ts:58`) ficou no lugar da queda semeada e apagada dentro dos dois casos (`:281`, `:410`). O comentário que explica por que a queda é semeada agora está no ajudante.
- **O comentário velho dos "últimos 35 min"** saiu. `quedaAntiga` não aparece mais no código nem no documento.
- **O comentário do `guardarOPulso`** (`apps/api/test/pulso-global.fixture.ts:5-6`) avisa agora que coluna nova em `indisponibilidade` precisa entrar na devolução.
- **O caso novo da tabela vazia** (`apps/api/test/pulso-global.int.test.ts:59`) cobre o que antes só a leitura do código garantia: com `ids` vazio, o `<> all` apaga tudo. O caso apaga as quedas no começo, mas o `afterAll` do arquivo devolve o banco como estava. A mutação registrada para ele (`= any`) não apaga nada, então a queda nova fica e o caso dá vermelho.
- **As recomendações dos guardiões que ficaram sem aplicar** estão no documento, na tabela "Recomendações sem aplicar", e no `TODO.md`, com dono. A recusa da do `test-engineer` vem com o motivo.

Recomendações:
- A mutação do caso novo (`delete … where id = any(...)`) inverte a cláusula inteira e quebraria também os outros casos do ajudante. A frase do documento fala em "sem tirar as novas quando não havia nenhuma", e quem quisesse provar só isso faria uma mutação mais estreita, como pular o `delete` quando `ids` está vazio. A que está registrada vale, só é mais larga do que a frase descreve.

## test-engineer · 2ª rodada · APROVADO · 2026-12-12 13:03:09 · `tasks/correcoes/2026-12-12-prova-online-com-queda-registrada.md`

VEREDITO: APROVADO

Cenários exigidos: os mesmos da 1ª rodada, para uma correção que só mexe em teste e em ajudante de teste.
- Os dois casos da prova online ficam certos mesmo quando o banco já tem uma queda registrada: "um minuto antes do limite…" e "a lista conta como vencida…".
- A devolução de `guardarOPulso`:
  - tira a queda nova;
  - mantém a que já havia;
  - devolve a queda apagada com o mesmo id e os mesmos microssegundos;
  - volta o pulso ao instante guardado.
- Caso novo nesta rodada: na hora de guardar não havia queda nenhuma, e a devolução precisa tirar a que apareceu depois.

Cobertos:
- **`apps/api/test/pulso-global.int.test.ts:59`**, "sem nenhuma queda na hora de guardar, a devolução tira a que apareceu depois". Com a lista de ids vazia, `id <> all('{}')` vale para toda linha e o `delete` tira tudo. Na mutação para `id = any($1)`, o `delete` não tira nada, a queda continua e o `toEqual([])` falha. O bloco 1 da seção "Mutações" é o deste caso, e o vermelho vem pelo motivo certo. A asserção confere a lista de ids, não só que o código rodou.
- **`apps/api/src/atividade/prova-online-aluno.int.test.ts:58`**, `comQuedaJaRegistrada`. Ele semeia a queda de 30 a 20 minutos atrás e depois chama `semQuedaNemLacuna`. Usado nos dois casos do sintoma, nas linhas 281 e 410. Os blocos 2 e 3 tiram o `delete` de `semQuedaNemLacuna` na linha 50. Sem ele, a queda semeada continua e devolve o tempo à tentativa: o caso recebe 200 no lugar de `TEMPO_ESGOTADO` e `em_andamento` no lugar de `enviada`. Os dois blocos continuam chegando à cláusula depois da troca, e o vermelho deixa de depender do que o banco já tinha.
- **`apps/api/test/pulso-global.fixture.ts:5-6`**: muda só o comentário, que agora diz que coluna nova em `indisponibilidade` precisa entrar na devolução. Não há cláusula nova.
- **Seção "Mutações" contra o diff:** nenhuma cláusula de código nova ficou sem bloco. As cláusulas do ajudante já tinham bloco desde a 1ª rodada, e o diff desta rodada só acrescentou teste, comentário e a reorganização dos ajudantes.
- **Rodada local:** `npx vitest run apps/api/test/pulso-global.int.test.ts apps/api/src/atividade/prova-online-aluno.int.test.ts` passou, 31 de 31 (os dois arquivos).
- Não há `.skip`, teste comentado, mock que esconda a regra nem chamada a provedor de IA. Concorrência não se aplica: o vínculo com rodar um arquivo por vez (`fileParallelism: false`) continua escrito na nota de `vitest.config.ts` e no comentário do ajudante.

Bloqueantes: nenhum.

Recomendações:
- `apps/api/src/atividade/prova-online-aluno.int.test.ts:478`: saiu o comentário que explicava por que o caso "a professora encerrando…" começa sem queda: uma queda dos últimos 35 minutos andaria o limite que ele compara. O comentário geral da linha 19 cobre o motivo em parte. Vale deixar uma linha ali, porque esse é o caso mais sensível à queda que sobra.
- O caso novo de `pulso-global` começa com `delete from indisponibilidade`. Isso está correto, porque o `afterAll` devolve tudo, mas o caso depende da ordem dos anteriores para ter algo a apagar. Não muda o resultado; fica só como registro.
- Os itens de `extensao.int.test.ts` e `segunda-chamada.int.test.ts` continuam no `TODO.md` com prazo "antes da próxima validação". Isso está de acordo com o documento.

Arquivos auditados:
- tasks/correcoes/2026-12-12-prova-online-com-queda-registrada.md
- apps/api/test/pulso-global.int.test.ts
- apps/api/test/pulso-global.fixture.ts
- apps/api/src/atividade/prova-online-aluno.int.test.ts
