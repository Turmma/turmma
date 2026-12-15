# Achados das revisões — `tasks/correcoes/2026-12-15-papel-fora-da-correcao-online.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## infra-guardian · 1ª rodada · APROVADO · 2026-12-15 04:14:14 · `tasks/correcoes/2026-12-15-papel-fora-da-correcao-online.md`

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
- `tasks/correcoes/2026-12-15-papel-fora-da-correcao-online.md`: a seção "Correção" chama a função de `exigirModoOnline`, mas o código e os blocos de mutação usam `exigirProvaOnline`. Alinhar o nome no texto.
- No `PUT`, o `exigirProvaOnline` roda dentro do `acharOAluno`, depois que `aplicacaoTravada` (`apps/api/src/atividade/discursiva/correcao-discursiva.service.ts:117`) já travou a linha da aplicação. A transação desfaz tudo e não grava nada, então não bloqueia. O custo é uma trava curta e sem utilidade em cada pedido indevido. Se o núcleo um dia aceitar uma conferência antes da trava, a recusa pode subir para antes dela.

## tenancy-guardian · 1ª rodada · APROVADO · 2026-12-15 04:14:19 · `tasks/correcoes/2026-12-15-papel-fora-da-correcao-online.md`

VEREDITO: APROVADO

Tabelas verificadas: nenhuma tabela nova e nenhuma migration nesta tarefa. Conferi as tabelas que a mudança alcança: `atividade_aplicada`, `artefato`, `correcao_discursiva` e `resposta_discursiva`. Todas são filtradas por `escolaId` e `anoLetivoId` no `CorrecaoDiscursivaRepository`.

Queries verificadas: nenhuma query nova. O `exigirProvaOnline` confere o `modo` de uma linha que já foi lida com escopo. Ele roda dentro de `read`, depois de `repositorio.aplicacao(id)`, e dentro do `acharOAluno` de `corrigir`, depois de `aplicacaoTravada(id)`. As duas leituras passam por `#noAlcance`, que pega `requireEscolaId()` e `requireAnoEmCurso()` do contexto e exige o vínculo confirmado do professor (`apps/api/src/atividade/discursiva/correcao-discursiva.repository.ts:67-74`). Os demais pontos:
- Nenhum endpoint passou a aceitar `escolaId` do cliente.
- Não apareceu nenhum `@Unscoped()`.
- O id continua UUID.
- A camada de rede não é tocada.
- O núcleo compartilhado `corrigirDiscursiva` não mudou, e o lançamento do papel continua passando pelo mesmo escopo.

Teste de isolamento: presente e efetivo. Esta correção não muda o escopo de tenant. O que ela fecha é um caminho por objeto: a prova do papel aberta pela rota online. O caso novo, em `apps/api/src/atividade/discursiva/correcao-discursiva.int.test.ts:144-174`, compara o `GET` e o `PUT` da prova do papel com o 404 de um id inexistente, pelo corpo inteiro (`toEqual(inexistente)`), e prova que nada foi gravado. Atende o item 6 da regra 10. Removendo mentalmente a chamada em `read` ou em `acharOAluno`, ou a condição dentro de `exigirProvaOnline`, o caso quebra na asserção da rota afetada. O isolamento entre escolas e entre turmas do módulo continua coberto pelos testes que já existiam, como o do transferido na linha 554 e o do `EXPLAIN` com escola na linha 575.

Bloqueantes: nenhum.

Recomendações:
- `tasks/correcoes/2026-12-15-papel-fora-da-correcao-online.md`, seção "Correção": o texto chama a função de `exigirModoOnline`, mas o código e a seção "Mutações" usam `exigirProvaOnline`. Alinhar o nome no texto.

## conformidade-reviewer · 1ª rodada · APROVADO · 2026-12-15 04:14:22 · `tasks/correcoes/2026-12-15-papel-fora-da-correcao-online.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum caminho novo. A tarefa só fecha caminhos. Agora o `GET` e o `PUT …/discursivas/:numero/respostas` recusam a prova do papel antes de ler ou gravar qualquer coisa. O núcleo `corrigirDiscursiva` continua igual, e a correção da discursiva continua sendo gravada pelo professor, tanto na correção online quanto no lançamento do papel, e nasce pendente para a validação do lote. Todos com autor humano? sim.

Decisão autônoma sobre aluno: ausente.

Aprovação registrada: ok. A correção da discursiva continua indo para um lote pendente e para a reabertura com lote substituto (`loteDaReabertura`). O diff não mexe nisso.

Supervisão do tutor: ok, fora do escopo. O diff não toca o tutor.

Autonomia declarada e visível: sim. Nada muda, nenhum agente foi tocado.

O que conferi no diff (`apps/api/src/atividade/discursiva/correcao-discursiva.service.ts`):
- **A IA continua fora da correção (D55, regra 70 item 2a).** A função nova `exigirProvaOnline` olha só o `modo` da aplicação. Nenhum dos dois caminhos chama a porta de IA, e nenhum campo novo guarda nota, conceito ou devolutiva gerada por IA.
- **A recusa vem antes de qualquer gravação.** No `PUT`, a recusa roda dentro de `acharOAluno`. Esse passo vem depois de `aplicacaoTravada` e antes de `niveisConferem`, `isReabertura`, `loteDaReabertura` e `repositorio.save`, então a prova do papel não chega a abrir lote, registrar auditoria nem gravar versão. No `GET`, a recusa vem antes de ler nome, resposta ou correção.
- **O papel segue com o próprio caminho.** O lançamento do papel passa pelo mesmo núcleo e continua gravando. O teste prova as duas coisas (`apps/api/src/atividade/discursiva/correcao-discursiva.int.test.ts`, bloco "só a prova online"):
  - o 404 da prova do papel é igual ao de um id inexistente;
  - `gravadas(id)` fica vazio depois do `PUT` recusado;
  - o lançamento do papel depois grava os níveis `[5, 1]`.
- **O caminho fechado não servia a nada legítimo.** Ele abria uma lista só de respostas em branco para a prova do papel. Fechá-lo não tira do professor nenhum meio de lançar.

Bloqueantes: nenhum.

Recomendações:
- Corrigir o nome da função no arquivo da tarefa (`tasks/correcoes/2026-12-15-papel-fora-da-correcao-online.md`). A seção "Correção" fala em `exigirModoOnline`, mas o código e os blocos de mutação usam `exigirProvaOnline`. É só texto, mas a retro e a validação leem por esse nome.
- Verificar como a web reage ao 404 quando alguém abre `/professor/corrigir/:id/:numero` numa prova do papel. O melhor seria levar à tela de lançamento do papel, ou dizer que a página não existe. Uma correção vazia ou quebrada seria ruim. Isso é com o `frontend-reviewer` e não afeta a regra 70.

## privacy-guardian · 1ª rodada · APROVADO · 2026-12-15 04:14:25 · `tasks/correcoes/2026-12-15-papel-fora-da-correcao-online.md`

VEREDITO: APROVADO

Campos pessoais tocados: nenhum campo novo. A correção só reduz o que sai. Com o filtro, as rotas `GET` e `PUT …/discursivas/:numero/respostas` deixam de devolver `aluno: { id, nome }` e a `ref` dos alunos de uma prova `papel_foto`. O filtro roda antes de qualquer leitura de nome, resposta ou correção (`apps/api/src/atividade/discursiva/correcao-discursiva.service.ts:158` e `:187`).

Fora da tabela de dados do docs/lgpd.md: nada. Não há coluna, migration nem DTO novos.

Autorização por objeto: ok. A conferência de `modo` se soma às que já existiam (estado encerrado, número da discursiva, `ref` do aluno). O 404 da prova do papel tem o mesmo corpo do id inexistente. O teste prova isso comparando o status e o código de erro com uma leitura de UUID aleatório, sem o `requisicaoId` (`correcao-discursiva.int.test.ts`, caso "a prova do papel não abre a correção online"). No `PUT`, o `exigirProvaOnline` roda dentro de `acharOAluno`. Nesse ponto o núcleo `corrigirDiscursiva` só travou e leu a aplicação, sem gravar nada e sem registrar auditoria (`correcao-discursiva.service.ts:116-121`). O teste confirma que `gravadas(id)` fica vazio.

Logs: limpos. A correção não acrescenta nenhum log, e o `DomainException` leva só o código.

Auditoria: presente onde a regra exige. Não há ação nova que exija auditoria. A leitura é do professor da própria turma, não de coordenação nem de rede. A reabertura auditada (`correcao_discursiva.reaberta`) e o lançamento do papel continuam no mesmo núcleo, e o teste mostra o lançamento do papel ainda gravando `[5, 1]`.

Envio externo: nenhum. A tarefa não chama provedor nem gera `ExecucaoAgente`.

Seed/fixture: sintético. O teste usa "Aluna Sintética Ana" e títulos com `randomUUID()`.

Bloqueantes: nenhum.

Recomendações:
- O nome da função muda entre a tarefa e o código. A seção "Correção" de `tasks/correcoes/2026-12-15-papel-fora-da-correcao-online.md` diz `exigirModoOnline`, e o código e os blocos de mutação dizem `exigirProvaOnline`. Vale alinhar o texto da tarefa para a retro.
- O teste prova o 404 só em uma prova do papel encerrada. A prova do papel ainda aberta já cai no 404 pelo `estado`, antes da conferência de modo, então não há lacuna de vazamento. Um caso explícito só deixaria documentado que as duas condições respondem igual.

Pergunta de fechamento: a correção não muda o que o sistema guarda nem para onde envia, e a resposta à secretaria continua a mesma de antes desta tarefa. Ela só fecha uma rota que listava alunos da prova do papel por um caminho que não era o dela.

## test-engineer · 1ª rodada · APROVADO · 2026-12-15 04:15:22 · `tasks/correcoes/2026-12-15-papel-fora-da-correcao-online.md`

VEREDITO: APROVADO

Cenários exigidos:
- Caminho feliz: as rotas online (`GET` e `PUT …/discursivas/:numero/respostas`) continuam servindo a prova online, e o lançamento do papel continua gravando pelo mesmo núcleo `corrigirDiscursiva`.
- Borda 1: na prova `papel_foto` encerrada, com tentativa criada pelo "marcar presente", o `GET` online responde o mesmo 404 de um id inexistente, com o corpo igual e não só o status.
- Borda 2: na mesma prova, o `PUT` online responde o 404 do inexistente e não grava nada.
- Borda 3: depois do bloqueio, o lançamento do papel (`…/papel/alunos/:alunoId/discursivas/:numero`) segue gravando.
- Permissão e isolamento: esta correção não muda o escopo. O filtro só estreita rotas que já tinham escopo, depois da checagem de existência e estado, e o 404 é o mesmo do inexistente (regra 10, item 6).
- Concorrência: não se aplica. O `modo` não muda depois da aplicação, e o `PUT` lê a aplicação já travada com `for update` no núcleo.

Cobertos:
- Bordas 1, 2 e 3 estão todas no mesmo caso, "a prova do papel não abre a correção online: …", em `apps/api/src/atividade/discursiva/correcao-discursiva.int.test.ts:143-174`. Rodei com `vitest --project integracao -t …` e passou.
- O caminho feliz online já é coberto pelos outros 26 casos do mesmo arquivo, que não mudaram.
- O documento declara 3 blocos de mutação e `--faltando: 0 linhas`. Conferindo com o `git diff`, as três linhas novas têm cada uma o seu bloco:
  - tirar a chamada do `read` faz o `GET` responder 200;
  - tirar a chamada do `corrigir` faz o `PUT` cair em `NIVEL_INVALIDO` (422), porque o papel não tem escrita;
  - tirar a condição dentro de `exigirProvaOnline` faz as duas rotas abrirem a prova do papel.
- Em todos os três casos o vermelho vem da cláusula certa: o cenário passa por estado encerrado e `numero` válido antes de chegar ao filtro.
- Procurei nos outros testes com `papel_foto` alguma chamada às rotas online de discursiva. A única ocorrência é em `aprovar-com-discursiva.int.test.ts`, e lá as rotas online são usadas em provas online. O caso do papel nesse arquivo grava por SQL e não passa por elas, então nenhum teste existente quebra com o filtro.
- Não há `.skip`, teste comentado, mock nem IA envolvida.

Bloqueantes: nenhum.

Recomendações:
1. Em `correcao-discursiva.int.test.ts:166-167`, a asserção "sem gravar" (`gravadas(id)` vazio) não pega nada. O `PUT` vai com `NIVEIS`, e na resposta em branco isso já dá `NIVEL_INVALIDO` antes de gravar, com ou sem o filtro. O pedido que de fato gravaria pela rota online é `{ niveis: null }`, a correção em branco. Repetir o `PUT` com `niveis: null` faria a asserção pegar a gravação de verdade.
2. Falta um caso com a correção do papel já lançada: chamar o `GET` e o `PUT` online depois do lançamento de `[5, 1]` e conferir que continua 404 e que a versão lançada não muda. Sem o filtro, um `PUT` em branco pela rota online criaria uma versão nova por cima do lançamento do professor. Hoje o filtro cobre isso, mas nenhum teste prova esse estado.
3. Texto: a seção "Correção" do documento chama a função de `exigirModoOnline`, e no código e na seção "Mutações" ela se chama `exigirProvaOnline`. Vale alinhar o nome em `tasks/correcoes/2026-12-15-papel-fora-da-correcao-online.md:34`.

## test-engineer · 2ª rodada · APROVADO · 2026-12-15 04:25:17 · `tasks/correcoes/2026-12-15-papel-fora-da-correcao-online.md`

VEREDITO: APROVADO

**Cenários exigidos:**
- Caminho feliz: o lançamento do papel continua gravando pelo núcleo que ele divide com a correção online.
- Borda: a prova do papel encerrada, aberta pela URL direta da correção online, tanto no `GET` quanto no `PUT`.
- Borda: o `PUT` online que de fato gravaria numa prova do papel, ou seja, a correção em branco com `niveis: null`.
- Borda: nota alterada depois de lançada. Com o papel já lançado em `[5, 1]`, a rota online não pode criar uma versão por cima.
- Permissão e não enumeração: a prova do papel responde o mesmo 404 do id inexistente.
- Isolamento: não muda nada aqui. As rotas e o escopo são os que já existiam, e o caso aberto da linha 120 continua valendo.

**Cobertos:** todos, no caso de `apps/api/src/atividade/discursiva/correcao-discursiva.int.test.ts:144-180`. As três correções que a rodada anterior pediu foram feitas:

1. **`PUT` com `niveis: null`** (linhas 166-169). O pedido agora chega à gravação. Sem a chamada de `exigirProvaOnline` em `corrigir` (`correcao-discursiva.service.ts:187`), o caminho fica assim:
   - `alunoDaRef` acha a Ana, porque "marcar presente" criou a tentativa dela.
   - `escrita` volta `false`: o papel não tem linha em `resposta_discursiva` (`correcao-discursiva.repository.ts:171-176`).
   - `niveisConferem(null, …, false)` aceita.
   - `isReabertura` dá `false`, porque não existe correção anterior e o lote não foi aprovado. Se o lote estivesse aprovado, daria `CONFLITO`. Os dois casos são diferentes de 404.
   - A gravação acontece e responde 200.
   
   O bloco 2 cai, portanto, na linha 168, `expect(semRequisicao(doPapel)).toEqual(`, que é o texto que a cláusula `falha:` do bloco cita. Antes ele não chegava à gravação e dava `NIVEL_INVALIDO` com ou sem o filtro. Isso foi corrigido.
2. **Caso depois do lançamento** (linhas 176-179). Está presente: um `GET` e dois `PUT` (com `null` e com `NIVEIS`), e a versão 1 de `[5, 1]` não muda.
3. **Texto.** O documento agora diz `exigirProvaOnline`, como o código e os blocos.

**A prosa de "Mutações" confere com os três blocos:**
- Bloco 1 (tira a chamada em `read`): o `GET` responde 200 e o caso cai na linha 165. Citação correta.
- Bloco 2 (tira a chamada em `corrigir`): o caso cai na linha 168, como dito acima. Citação correta.
- Bloco 3 (tira a condição dentro de `exigirProvaOnline`): as duas rotas abrem, e o `GET` da linha 165 cai primeiro. Citação correta.

Sobre a pergunta (b): o trecho novo, depois do lançamento, não é alcançado por nenhuma das três mutações, porque cada uma derruba o caso antes, nas linhas 165 ou 168. O documento diz isso com honestidade: o trecho fica como guarda do estado "versão nova por cima do lançamento", e nenhum bloco o cita. Ele não prova esse estado no sentido da regra 40. Não é bloqueante, porque a cláusula de produção já tem bloco vermelho pelo motivo certo, e nenhuma cláusula nova ficou sem bloco.

Não rodei o teste. `npx vitest run` de dentro de `apps/api` não carrega `@educa/core` e cai antes de executar qualquer caso. A conferência acima foi feita lendo o código. O vermelho de cada bloco já foi provado pelo portão da tarefa.

**Bloqueantes:** nenhum.

**Recomendações:**
- **Tornar o trecho depois do lançamento uma prova de verdade.** Hoje, em `correcao-discursiva.int.test.ts:176-179`, ele não pode falhar sozinho. Ele provaria a regra se fosse um `it` próprio: marcar presente, encerrar, lançar `[5, 1]` pelo papel e só então chamar o `GET` e o `PUT` online. Com um quarto bloco ` ```mutacao ` tirando a linha 187 do service e citando esse caso, ele cairia no `PUT` com `niveis: null`, que gravaria a versão 2 por cima do lançamento e responderia 200.
- **Nome do caso.** O nome ainda diz "sem gravar". Com o trecho novo, ele poderia mencionar também "nem por cima do lançamento", ou ficar só no caso separado sugerido acima.

Os dois arquivos auditados são `apps/api/src/atividade/discursiva/correcao-discursiva.int.test.ts` e `tasks/correcoes/2026-12-15-papel-fora-da-correcao-online.md`.
