# Achados das revisões — `tasks/correcoes/2026-12-12-tempo-esgotado-com-queda-registrada.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## tenancy-guardian · 1ª rodada · APROVADO · 2026-12-12 12:01:54 · `tasks/correcoes/2026-12-12-tempo-esgotado-com-queda-registrada.md`

VEREDITO: APROVADO

**Tabelas verificadas:** nenhuma tabela nova e nenhuma migration nesta tarefa. A tabela `indisponibilidade`, que o teste agora limpa e depois devolve, é global por desenho: registra queda da API e não tem dono. Não é tabela de domínio de escola, e a tarefa não muda o estado dela.

**Queries verificadas:** só SQL de fixture dentro de `apps/api/src/atividade/discursiva/resposta-discursiva.int.test.ts`:
- em `indisponibilidade`: `delete`, `insert` com o id original e `select ... ::text`
- em `pulso_da_api`: `update`

Nenhum repository, service, endpoint ou query de produção foi alterado. Nenhum `escolaId` vem do cliente, nenhum `@Unscoped()` foi adicionado e nenhuma consulta agregada de rede foi tocada.

**Teste de isolamento:** não se aplica. A tarefa não cria módulo, repository nem endpoint. A mudança deixa o teste do limite independente do que o banco já tinha. O escopo por escola dos casos do arquivo continua como estava.

**Bloqueantes:** nenhum.

**Recomendações:**
- `afterAll` em `resposta-discursiva.int.test.ts`, linhas 95-96: o arquivo apaga tudo de `indisponibilidade` e depois reinsere. Isso só é seguro porque os arquivos de integração rodam um por vez. Se essa premissa mudar, o comentário do topo e o da linha 86 deixam de valer. Vale amarrar isso ao arquivo de configuração que serializa os testes, como uma referência no comentário, para que quem paralelizar a suíte encontre a dependência.

## conformidade-reviewer · 1ª rodada · APROVADO · 2026-12-12 12:01:58 · `tasks/correcoes/2026-12-12-tempo-esgotado-com-queda-registrada.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum nesta tarefa, então todos com autor humano: sim. O diff não toca `Nota`, correção, schema, job, seed, importação nem webhook. Só mexe em infraestrutura de teste: as tabelas globais `indisponibilidade` e `pulso_da_api`, no `beforeAll`, no `afterAll` e em dois casos.
Decisão autônoma sobre aluno: ausente. A regra de `TEMPO_ESGOTADO` e o tempo devolvido pela queda (regra 80, item 6) seguem como estavam. Só o teste passou a controlar a pré-condição.
Aprovação registrada: ok. A tarefa não tem fluxo de saída de IA.
Supervisão do tutor: ok. O tutor não é tocado.
Autonomia declarada e visível: sim. Nada mudou na governança.

Bloqueantes: nenhum.

Itens da regra 70 que conferi no diff:
- **D55 / item 2a:** nenhum campo, prompt ou registro com nota, conceito ou devolutiva de IA sobre o texto da discursiva. A sentinela do caso "as três recusas registram o erro sem o texto" segue conferindo que o texto recusado não vai para o log nem volta no corpo do erro. O teste foi reforçado com `quedaAntiga()` antes de `semQuedaNemLacuna()` e não ficou mais fraco.
- **Itens 7 e 8:** nada de navegação, tempo ocioso ou indicador de professor.
- **`docs/regulacao.md`:** não foi alterado, e a correção não pede mudança nele.
- **Nada se perde, de forma indireta:** como o caso que prova "nada confirmado se perde" agora fica vermelho de forma estável, a garantia da prova ficou mais forte. A mutação declarada (tirar o `delete from indisponibilidade`) derruba os dois casos.

Recomendações:
- `apps/api/src/atividade/discursiva/resposta-discursiva.int.test.ts`: o `delete from indisponibilidade` sem filtro, no `finally` do caso de tempo devolvido e em `semQuedaNemLacuna`, só é seguro porque os arquivos de integração rodam um por vez. O comentário no topo do arquivo já diz isso. Vale uma guarda ou uma nota na configuração do Vitest para que uma futura paralelização não apague quedas reais de outro arquivo. Isso não é desta regra, fica para o `infra-guardian` e o `test-engineer`.
- `TODO.md`: a pendência de `prova-online-aluno.int.test.ts` (mesmo defeito, 2 vermelhos com uma queda já no banco) está registrada e tem dono. Convém que entre antes da validação final de discursiva-e-redacao, para a esteira não ficar dependendo do estado do banco.

## privacy-guardian · 1ª rodada · APROVADO · 2026-12-12 12:02:01 · `tasks/correcoes/2026-12-12-tempo-esgotado-com-queda-registrada.md`

VEREDITO: APROVADO

Campos pessoais tocados: nenhum. A tarefa altera só o teste `apps/api/src/atividade/discursiva/resposta-discursiva.int.test.ts`, uma entrada no `TODO.md` e o arquivo da correção. A única tabela tocada é `indisponibilidade`, que guarda só `id`, `inicio` e `fim` (`packages/core/src/db/schema/prova-online.ts:142-150`). É um registro global de queda da API, sem escola e sem pessoa.

Fora da tabela de dados do docs/lgpd.md: nada. Não há campo novo, migration nem schema.

Autorização por objeto: ok. Nenhuma rota, repository ou DTO mudou. Os casos que provam a recusa por tempo esgotado seguem no arquivo e agora não dependem do que o banco de teste já tem.

Logs: limpos. O caso "as três recusas registram o erro sem o texto" continua conferindo que o log e o corpo do erro não trazem o texto do aluno. A troca de `pulsar` por `quedaAntiga` + `semQuedaNemLacuna` deixou esse caso mais confiável: antes ele podia ficar vermelho por causa de uma queda antiga no banco, sem relação com a regra que prova.

Auditoria: não se aplica. A tarefa não tem leitura de dado de aluno por coordenação ou rede, exportação, alteração de nota, alteração de permissão nem aprovação de saída de IA.

Envio externo: nenhum.

Seed/fixture: sintético. Os nomes são "Aluna Sintética Ana", "Aluna Sintética Bia", "Aluno Sintético Transferido" e "Aluno Sintético Parado", e a sentinela é "Sentinela sintética recusada <uuid>". As quedas semeadas são instantes relativos ao relógio do banco. O que o `beforeAll` lê e o `afterAll` devolve são só as linhas de queda do banco de teste, com o mesmo id. Nenhum dado de pessoa é lido nem regravado.

Pergunta de fechamento: a tarefa não muda o que o sistema guarda sobre um aluno nem para onde isso é enviado. A resposta continua a mesma de antes.

Bloqueantes: nenhum.

Recomendações:
- Se o processo do teste cair entre o `beforeAll` e o `afterAll`, as quedas que o banco de teste já tinha se perdem, porque `semQuedaNemLacuna` apaga tudo sem filtro. É só o banco de teste e não tem dado pessoal, então não é questão de LGPD. Fica registrado para o `infra-guardian` e o `test-engineer` avaliarem.
- O `prova-online-aluno.int.test.ts` tem o mesmo problema e já está no `TODO.md` com dono. Quando for corrigido, vale o mesmo cuidado: a sentinela de texto de prova continua fora do log e do corpo do erro.

## infra-guardian · 1ª rodada · APROVADO · 2026-12-12 12:02:16 · `tasks/correcoes/2026-12-12-tempo-esgotado-com-queda-registrada.md`

VEREDITO: APROVADO
Caminho quente tocado: nenhum. Só o teste de integração da prova (discursiva) mudou. O código de produção (`limiteDaTentativa`, pulso, `indisponibilidade`) não mudou.
Rate limit: ok. Não foi tocado.
Fila e prioridade: ok. Não foi tocada.
Concorrência: protegida. O apagar sem filtro em `indisponibilidade` depende de os arquivos de integração rodarem um por vez, e rodam: `fileParallelism: false` no projeto `integracao` de `vitest.config.ts`. No primeiro `describe` a API sobe sem `PulsoService.start()`, que só é chamado em `apps/api/src/main.ts:111`. Então nenhum tique grava lacuna entre o `delete` e o `update pulso_da_api` de `semQuedaNemLacuna`. O segundo `describe` ("pulso parado") lê os ids no `beforeAll` dele, depois que o `afterAll` do primeiro já devolveu as quedas, e por isso continua coerente.
Índice e paginação: ok. Não foram tocados.
Degradação de IA: não se aplica.
Migration: não se aplica.
Métrica e alerta: ok. Não foram tocados.
Bloqueantes: nenhum.

Isto foi conferido lendo o código. Não rodei os testes de integração e uso a contagem da tarefa (22 de 22, dez vezes seguidas). O vermelho reproduzido não depende mais do estado do banco: `quedaAntiga` semeia a queda antes de cada caso, e a mutação que tira o `delete from indisponibilidade` derruba os dois casos. A restauração devolve tudo o que a tabela tem: ela só tem `id`, `inicio` e `fim` (`packages/core/src/db/schema/prova-online.ts:142-150`). As datas são lidas como `::text`, que guarda os microssegundos, e voltam com o mesmo id.

Recomendações:
- `apps/api/src/atividade/prova-online-aluno.int.test.ts` tem a mesma fragilidade: 2 casos ficam vermelhos quando o banco já tem uma queda, e o caso "a professora encerrando…" apaga quedas e não as devolve. Já está no `TODO.md` com dono, e precisa entrar numa correção própria antes da próxima validação. Sem isso, a validação num ambiente que ficou parado por dias reprova de novo pelo mesmo motivo.
- A garantia de que os arquivos de integração rodam um por vez está só no comentário do arquivo e no `vitest.config.ts`. Vale um helper compartilhado para salvar e restaurar `indisponibilidade` e `pulso_da_api`, usado por este arquivo, pelo `tutor-trava-da-prova.int.test.ts` e pelo `prova-online-aluno.int.test.ts`, no lugar de três cópias do mesmo remédio.
- Se o processo morrer no meio do arquivo (kill, timeout do hook), as quedas que o banco de teste tinha se perdem. É só no banco de teste e não bloqueia. Fica registrado.

## revisor-geral · 1ª rodada · APROVADO · 2026-12-12 12:02:29 · `tasks/correcoes/2026-12-12-tempo-esgotado-com-queda-registrada.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok
Portão local: carimbo válido (typecheck, lint, segredo, dependências, unidade, alvo)
Bloqueantes: nenhum

**Por que aprovo:**
- **Escopo.** A correção mexe só no arquivo de teste e no `TODO.md`, como o documento pede.
- **Causa.** A causa bate com o C1 da `validacao.md`: uma queda que já estava em `indisponibilidade` caía dentro da tentativa fabricada e devolvia o tempo.
- **Correção.** Ela segue o padrão que `tutor-trava-da-prova.int.test.ts` já usa: apaga as quedas antes do caso e, no `afterAll`, devolve as linhas com o mesmo id.
- **Apagar sem filtro é seguro.** O `delete from indisponibilidade` só é seguro porque os arquivos de integração rodam um por vez, e isso conferi: `vitest.config.ts:28` tem `fileParallelism: false`.
- **Restauração.** A tabela tem só `id`, `inicio` e `fim` (`packages/core/src/db/schema/prova-online.ts:142-150`), então nenhuma coluna se perde. Ler as datas em `::text` guarda o fuso e os microssegundos.
- **Ordem das leituras.** No `beforeAll`, as quedas são lidas antes de `subirApi`. Assim, a lacuna que a API grava ao subir também sai no `afterAll`.
- **Bloco "com o pulso parado".** Ele roda depois do `afterAll` do primeiro bloco, então lê o banco já devolvido ao que era.
- **Mutações.** As duas têm alvo efetivo: sem a linha do `delete`, a queda semeada por `quedaAntiga` devolve o tempo e o `PUT` passa a responder 200.

Recomendações:
1. `apps/api/src/atividade/discursiva/resposta-discursiva.int.test.ts:525-540`: o bloco "o texto da discursiva com o pulso parado" ainda usa o jeito antigo (`idsDeIndisponibilidadeAntes` e apagar só as quedas novas). O arquivo agora tem duas formas de guardar e devolver `indisponibilidade`. O caso desse bloco não depende do limite, então não há bug. Mas a próxima correção que tocar o arquivo pode juntar os dois blocos num ajudante só.
2. `apps/api/src/atividade/discursiva/resposta-discursiva.int.test.ts:145-146` e `:375-376`: `quedaAntiga()` seguida de `semQuedaNemLacuna()` parece código morto para quem lê o caso, porque a queda é inserida e apagada em seguida. Ela só tem sentido como semente da mutação. Uma linha no próprio caso dizendo isso ajudaria. Hoje o motivo está só no comentário da definição, na linha 54.
3. `tasks/correcoes/2026-12-12-tempo-esgotado-com-queda-registrada.md:13-15`: a seção "Fora desta correção" diz "nada", mas o documento registra adiante (linhas 45-46) e no `TODO.md` o mesmo defeito em `prova-online-aluno.int.test.ts`. Seria mais claro citá-lo também nessa seção.
4. Sobre o item que entrou no `TODO.md`: o caso de `prova-online-aluno.int.test.ts` que apaga as quedas das últimas 3 h sem devolvê-las também mexe no estado global do banco. A correção própria que vai cuidar desse arquivo deve tratar isso junto.

## test-engineer · 1ª rodada · APROVADO · 2026-12-12 12:02:57 · `tasks/correcoes/2026-12-12-tempo-esgotado-com-queda-registrada.md`

VEREDITO: APROVADO

Cenários exigidos (a correção mexe só no teste, numa regra que já existia: regra 80, item 6, e o TEMPO_ESGOTADO da discursiva):
- **Reprodução:** com uma queda já registrada no banco, que cai dentro da tentativa fabricada, os dois casos ficavam vermelhos pelo motivo que a validação viu (200 no lugar de 503).
- **Correção:** com a mesma queda semeada, os dois casos ficam verdes, porque as quedas saem do caminho antes do caso.
- **Banco devolvido:** as quedas que o banco tinha antes do arquivo voltam no `afterAll`, com o mesmo id, e as criadas pelo arquivo (inclusive a da subida da API) não ficam.
- **"A indisponibilidade devolve o tempo"** (o fim do primeiro caso) continua provado com a queda que o próprio caso insere.
- Permissão e isolamento entre escolas não se aplicam: nada de produção mudou, e `indisponibilidade` é global e sem escola.

Cobertos:
- **Reprodução:** a queda de 30 a 20 minutos atrás (`quedaAntiga`, linha 55) é semeada antes de `semQuedaNemLacuna` nos dois casos (linhas 145-146 e 375-376). Fiz a conta: ela fica dentro das duas posições, de -39 a +1 e de -41 a -1. Sem a neutralização, o limite andaria 10 minutos, e o `PUT` responderia 200. O vermelho deixa de depender do que o banco traz.
- **Mutações:** os dois blocos tiram o `delete from indisponibilidade` de `semQuedaNemLacuna` e apontam um para cada caso. Os dois chegam ao motivo certo, porque a queda semeada fica no caminho e empurra o limite. Nenhum código de produção mudou, então o RF17 não exige bloco. Os blocos existem mesmo assim e provam o que o documento diz.
- **Asserções:** os casos conferem o resultado, e não só que o código rodou: o código `TEMPO_ESGOTADO`, o texto salvo que continua o anterior, e o log e o corpo sem a sentinela.
- **Restauração:** o `beforeAll` lê as quedas antes de `subirApi`, com `inicio` e `fim` em texto, sem perder os microssegundos. O `afterAll` apaga tudo e reinsere com o mesmo id. A tabela tem só `id`, `inicio` e `fim` (`packages/core/src/db/schema/prova-online.ts:142`), então nada se perde na volta.
- **Apagar sem filtro:** depende de `fileParallelism: false` na integração (`vitest.config.ts:28`). Nenhum teste de `infra/**/*.int.test.ts` toca em `indisponibilidade`. É o mesmo padrão de `tutor-trava-da-prova.int.test.ts`.
- **Os outros casos que posicionam a tentativa:** só esses dois. O "antes da janela" também chama `semQuedaNemLacuna`.
- Não há `.skip`, teste comentado, mock da regra nem provedor de IA.
- Rodei o arquivo uma vez: 22 de 22 verdes.

Bloqueantes: nenhum.

Recomendações:
1. `apps/api/src/atividade/discursiva/resposta-discursiva.int.test.ts:92`: `ultimoPulsoAntes` ainda é lido como `Date` e perde os microssegundos. `apps/api/test/pulso-global.fixture.ts` lê em texto (`ultimo_em::text`). A linha já era assim antes desta correção, e vale alinhar.
2. O par "tirar as quedas do caminho e devolver com o mesmo id" agora se repete em `tutor-trava-da-prova.int.test.ts` e neste arquivo, e vai para `prova-online-aluno.int.test.ts` pelo item novo do `TODO.md`. Vale passar isso para `apps/api/test/pulso-global.fixture.ts`. Hoje `guardarOPulso` só apaga as quedas novas e não serve para este caso.
3. Na seção "Fora desta correção", o documento diz "nada", mas no fim registra os 2 vermelhos de `prova-online-aluno.int.test.ts`, já levados ao `TODO.md`. O "Fora desta correção" pode apontar para esse item.
4. O bloco "o texto da discursiva com o pulso parado" (linhas 525-541) continua com o padrão antigo, que apaga só as quedas novas. Hoje não faz diferença, porque a tentativa começa agora e uma queda antiga não cai dentro dela. Se um dia o caso posicionar a tentativa no passado, ele herda o mesmo defeito.

Arquivos: `apps/api/src/atividade/discursiva/resposta-discursiva.int.test.ts`, `tasks/correcoes/2026-12-12-tempo-esgotado-com-queda-registrada.md`, `apps/api/test/pulso-global.fixture.ts`

## revisor-geral · 2ª rodada · APROVADO · 2026-12-12 12:13:38 · `tasks/correcoes/2026-12-12-tempo-esgotado-com-queda-registrada.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok
Portão local: carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo)
Bloqueantes: nenhum

**Esta rodada.** A 1ª rodada não exigiu correção. O diff desta só aplica recomendações e não muda código de produção.
- `resposta-discursiva.int.test.ts:18-19`: o topo do arquivo agora diz que o arquivo depende do `fileParallelism: false`. Conferi a linha 28 de `vitest.config.ts`, e a configuração existe.
- `resposta-discursiva.int.test.ts:146` e `:377`: cada caso explica por que semeia uma queda que sai em seguida.
- `resposta-discursiva.int.test.ts:93` e `:99`: o pulso é lido em texto e devolvido com `::timestamptz`, sem perder os microssegundos.
- `TODO.md:5701`: o item já existente ganhou o prazo ("antes da próxima validação"). Também recebeu, com dono, as recomendações que a correção não aplicou: o ajudante compartilhado, o caso que apaga as quedas das últimas 3 h, a sentinela e a nota no `vitest.config.ts`.

**Tabela "Recomendações sem aplicar".** Cada linha aponta o destino ou o motivo da recusa. As duas recusas estão justificadas: a seção "Fora desta correção" e as quedas perdidas se o processo morrer no meio, que só afetam o banco de teste.

Recomendações:
1. O mesmo arquivo continua com dois jeitos de guardar o pulso. O bloco "o texto da discursiva com o pulso parado" lê `ultimo_em` como `Date`, perdendo os microssegundos, e o devolve sem o cast (`resposta-discursiva.int.test.ts:534` e `:544`). O primeiro bloco já usa texto (`:93` e `:99`). A unificação está no item do `TODO.md`. Quando o ajudante compartilhado (`apps/api/test/pulso-global.fixture.ts`) entrar, ela precisa cobrir também esse bloco.
2. A coluna "Destino ou motivo" da primeira linha da tabela (`tasks/correcoes/2026-12-12-tempo-esgotado-com-queda-registrada.md:78`) está escrita como ordem ao Implementador ("acrescente…, e cite no seu relatório"), e não como o destino que foi dado. Vale reescrever no registro final, por exemplo: "`TODO.md`, prazo acrescentado ao item existente".

Arquivos lidos:
- tasks/correcoes/2026-12-12-tempo-esgotado-com-queda-registrada.md
- apps/api/src/atividade/discursiva/resposta-discursiva.int.test.ts
- TODO.md
- .processo/ordens/2026-12-12-tempo-esgotado-com-queda-registrada-r2.diff

## test-engineer · 2ª rodada · APROVADO · 2026-12-12 12:13:42 · `tasks/correcoes/2026-12-12-tempo-esgotado-com-queda-registrada.md`

VEREDITO: APROVADO

Cenários exigidos (rodada 2: audito só o diff `d4cad509..42dffa48` e o que ele afeta):
- Os dois casos de `TEMPO_ESGOTADO` ("depois do limite, pelo relógio do banco…" e "as três recusas registram o erro sem o texto…") continuam vermelhos sem a neutralização e verdes com ela, e não dependem do que o banco de teste já tem.
- O pulso global (`pulso_da_api`) volta exatamente ao que era no `afterAll`, agora lido e gravado em texto.
- As quedas que o banco tinha voltam com o mesmo id.
- Permissão e isolamento entre escolas não se aplicam: nenhum código de produção mudou, e `indisponibilidade` e `pulso_da_api` são globais e sem escola.

Cobertos:
- **Correções exigidas na 1ª rodada:** não havia nenhuma.
- **Mutações:** o diff desta rodada não traz cláusula nova. Os dois blocos de mutação continuam com alvo válido: a linha `delete from indisponibilidade` segue em `semQuedaNemLacuna` (`resposta-discursiva.int.test.ts:52`), e os dois casos semeiam `quedaAntiga()` antes de chamá-la. Os comentários novos (linhas 145 e 376 no diff) explicam por que a queda é semeada e não mudam o comportamento.
- **Pulso:** `ultimoPulsoAntes` agora é lido como `ultimo_em::text` (linha 93) e devolvido com `$1::timestamptz` (linha 99). Isso fecha a recomendação 1 do test-engineer da 1ª rodada. O caso não tem teste próprio porque é o `afterAll`. O documento diz que foi conferido à mão, com o pulso em `12:00:00.123456`. Isso basta para limpeza de fixture.
- **Topo do arquivo (linhas 18 e 19):** agora aponta o `fileParallelism: false` de `vitest.config.ts`. Fecha a recomendação do tenancy-guardian.
- **`TODO.md`:** o item de `prova-online-aluno.int.test.ts` ganhou o prazo "antes da próxima validação" e junta, com dono, as recomendações que ficaram para depois: o ajudante compartilhado, o bloco "com o pulso parado", as quedas das últimas 3 h que não são devolvidas, a sentinela fora do log e a guarda em `vitest.config.ts`.
- **O que rodei:** o arquivo uma vez, `npx vitest run --project integracao apps/api/src/atividade/discursiva/resposta-discursiva.int.test.ts`, com 22 de 22 verdes.
- Não há `.skip`, teste comentado, mock da regra nem chamada a provedor de IA.

Bloqueantes: nenhum.

Recomendações:
1. Fica para a correção própria já registrada no `TODO.md`: em `apps/api/src/atividade/prova-online-aluno.int.test.ts`, dois casos ficam vermelhos quando o banco já tem uma queda, e um caso apaga as quedas das últimas 3 h sem devolvê-las. Como o item agora tem prazo antes da próxima validação, o Orquestrador precisa abrir essa correção antes de pedir a validação de novo.
2. O ajudante compartilhado em `apps/api/test/pulso-global.fixture.ts` está registrado no mesmo item do `TODO.md`. Quando for feito, este arquivo deve passar a usá-lo também no bloco "o texto da discursiva com o pulso parado", para não ficarem duas formas de guardar e devolver `indisponibilidade` no mesmo arquivo.

Arquivos:
- `apps/api/src/atividade/discursiva/resposta-discursiva.int.test.ts`
- `tasks/correcoes/2026-12-12-tempo-esgotado-com-queda-registrada.md`
- `TODO.md`
