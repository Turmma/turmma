# Achados das revisões — `tasks/prd-assistente-e-papel-na-discursiva/6_task.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## tenancy-guardian · 1ª rodada · APROVADO · 2026-12-13 05:28:41 · `tasks/prd-assistente-e-papel-na-discursiva/6_task.md`

VEREDITO: APROVADO

**Tabelas verificadas:** nenhuma tabela nova nem migration. O diff só usa tabelas que já existem e já têm `escola_id` e `ano_letivo_id`: `tentativa_atividade`, `resposta_atividade`, `folha_resposta`, `resposta_discursiva` e `correcao`.

**Queries verificadas:**
- `apps/api/src/atividade/prova-no-papel/folhas.repository.ts:200`: a subconsulta `daFolha` mudou só a condição de origem (`<> 'manual'`). Ela continua amarrada a `escola_id`, `ano_letivo_id`, `atividade_aplicada_id` e `aluno_id` da `folha_resposta`. A consulta de fora, já filtrada pela escola e pelo ano do token, não mudou.
- `apps/api/src/atividade/prova-no-papel/prova-no-papel.service.ts:173`: a lista vazia só é recusada depois de `#folhaDoAlunoTravada`. Essa função passa por `aplicacaoTravada` e `folhaAtivaTravada`, que já aplicam o escopo, e o diff não a toca. Nenhum `escolaId` chega do corpo nem da query string.
- `apps/api/src/atividade/prova-no-papel/prova-no-papel.service.ts:219`: só deixa de gravar quando a lista de respostas está vazia. Nenhuma query nova.
- `packages/core/src/atividade/encerramento.ts:166-169`: `discursivasEmBrancoDe` decide pelo `modo` e pelo conteúdo da aplicação que já está travada. Quando lê o banco, chama `EncerramentoDaProvaRepository.alunosComDiscursivaEscrita`, que filtra por `requireEscolaId()` e `requireAnoEmCurso()` (`packages/core/src/atividade/encerramento.repository.ts:114-115`). Nenhuma query nova.

**Teste de isolamento:** presente e efetivo. Está em `apps/api/src/atividade/prova-no-papel/presenca-no-papel.int.test.ts`, nas linhas 177-202 e 216-229, sempre com `marcas: []`, que é o caminho novo.
- A professora da escola B e a aplicação da escola B recebem `404 NAO_ENCONTRADO`, e nenhuma tentativa é gravada em nenhuma das duas escolas.
- A aluna da escola B recebe `404 FOLHA_NAO_E_DESTA_PROVA`. O mesmo código vale para o aluno de outra turma e para o aluno que não existe, então a resposta não confirma que ele existe.
- Também cobre a virada do ano letivo (`404`).
- Teste da remoção: se a cláusula de escola sair de `aplicacaoTravada` ou de `folhaAtivaTravada`, o `lancar` com a professora da A na aplicação da B, ou com a aluna da B, passa a gravar a tentativa e responder `204`. O teste quebra.

**Bloqueantes:** nenhum.

**Recomendações:**
- O `DELETE` vindo de outra escola não tem caso no arquivo novo. Ele usa o mesmo `#folhaDoAlunoTravada` e o diff não o toca, mas um caso com a professora da B desfazendo uma presença da A deixaria o caminho da presença coberto de ponta a ponta.

Ids continuam UUID. O diff não acrescenta nada da camada rede nem nenhum `@Unscoped()`.

## privacy-guardian · 1ª rodada · APROVADO · 2026-12-13 05:28:56 · `tasks/prd-assistente-e-papel-na-discursiva/6_task.md`

VEREDITO: APROVADO

**Campos pessoais tocados:** nenhum campo novo. O "Marcar presente" cria uma linha em `tentativa_atividade` (aluno, `envio = 'papel'`, `enviada_em`), sem nenhuma `resposta_atividade` e sem autor. A lista das folhas passa a mostrar o presente sem resposta como `manual`, e não como `lida`. Não há migration, rota nem coluna nova.

**Fora da tabela de dados do docs/lgpd.md:** nada. A tentativa já está na linha 48 de `docs/lgpd.md`, com finalidade, base legal, retenção `trabalho_do_aluno` e eliminação. A origem `manual` está na linha "Origem da resposta da prova no papel". O arquivo do titular já lê `tentativa_atividade`, inclusive o `envio` (`packages/core/src/titular/leitura-do-titular.ts:316`), e por isso a presença entra nele sem nada a acrescentar. Nenhum campo proibido para aluno aparece.

**Autorização por objeto:** ok. `lancar` e `desfazer` passam pelo mesmo `#folhaDoAlunoTravada`, que já existia (`apps/api/src/atividade/prova-no-papel/prova-no-papel.service.ts:194-202`). Primeiro vêm o alcance da aplicação e a prova aberta, que dão `NAO_ENCONTRADO`; depois a folha ativa do aluno, que dá `FOLHA_NAO_E_DESTA_PROVA`. A recusa de `marcas: []` na prova com objetiva só vem depois disso (linha 173), então ela não revela nada a quem não alcança a prova. Troquei o id mentalmente para outra turma, para a escola B, para o aluno que entrou depois e para outro professor: todos recebem o mesmo corpo. O `presenca-no-papel.int.test.ts` cobre esses casos (linhas 185-226). O diff não mexe em nenhuma cláusula de escopo. Em `folhas.repository.ts:200`, a subconsulta só troca `= 'manual'` por `<> 'manual'` e continua presa a escola, ano e aplicação.

**Logs:** limpos. Não há log novo. Os que já existiam em `prova-no-papel.service.ts:151`, `:286` e `:296` só levam ids.

**Auditoria:** presente onde a regra exige. Desfazer a presença usa o mesmo `desfazer`, que audita `prova_papel.respostas_desfeitas` com o aluno como alvo e sem conteúdo (linha 187), e o teste confere isso. A criação da presença não é auditada. A regra 20, item 10, não pede auditoria para esse ato, que não é nota, permissão nem saída de IA.

**Envio externo:** nenhum. O caminho não toca IA.

**Seed/fixture:** sintético. Nomes como "Aluna Sintética Ana" e "Aluno Sintético do 2ºC", "Tema sintético da redação" e títulos com `randomUUID`.

**Bloqueantes:** nenhum.

**Recomendações:**
1. Hoje, quem marcou um aluno como presente não fica registrado: a tentativa não tem autor (Tech Spec §7) e a criação não vai à auditoria. Se a secretaria perguntar quem registrou que o aluno compareceu, o código não responde. A regra 20 não exige isso, mas vale levar à 8.0 a ideia de um registro `prova_papel.presenca_marcada` por alvo, sem conteúdo, ou de assumir a omissão por escrito no `docs/lgpd.md`.
2. Em `docs/lgpd.md`, a linha "Origem da resposta da prova no papel" diz que `manual` é a resposta lançada à mão, com `registrada_por`. A lista das folhas agora devolve `manual` também para o presente que não tem resposta nem `registrada_por`. Vale uma frase na linha, na mesma tarefa que tocar a linha 64 (a 8.0), para o mapa de dados não prometer um autor que não existe nesse caso.

## infra-guardian · 1ª rodada · APROVADO · 2026-12-13 05:29:03 · `tasks/prd-assistente-e-papel-na-discursiva/6_task.md`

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
- `apps/api/src/atividade/prova-no-papel/prova-no-papel.service.ts:173`: a leitura da folha tem contador próprio (`countLeitura`), mas o `lancar` e o `desfazer` não têm. Hoje só a medida geral da rota cobre os dois. Isso já era assim antes desta tarefa e não bloqueia. Vale um contador por escola com o desfecho (`gravada`, `repetida`, `substituida`, `recusada`) quando alguém mexer no arquivo de novo, porque o "Marcar presente" vira um clique por aluno na correção da turma inteira.
- `apps/api/src/atividade/prova-no-papel/folhas.repository.ts:200`: a condição da subconsulta passou de `= 'manual'` para `<> 'manual'`. O prefixo usado no índice (escola, ano, aplicação, aluno) continua o mesmo, então não muda o plano. Se a coluna `origem` puder ficar nula em algum caminho, a linha nula deixa de contar como `lida` e passa a sair como `manual`. Convém confirmar que a coluna é `NOT NULL` no esquema e deixar isso escrito no comentário.

O que sustenta o veredito, sem bloqueante:
- **Rate limit:** as duas rotas já passam pela guarda global, que limita pelo usuário e pela escola do token.
- **Corrida entre presença, desfazer e encerrar:** o "busca, verifica, grava" de `#save` roda com a aplicação travada para leitura e a folha ativa do aluno travada para escrita. A segunda presença espera a trava, encontra a tentativa e volta como `repetida`. O encerrar e a presença (ou o desfazer) ficam em fila na trava da aplicação.
- **Testes de corrida:** `presenca-no-papel.int.test.ts` força as quatro ordens com o encerrar e abre as duas presenças juntas com `Promise.all`. A prova é o efeito: uma tentativa só, e o lote certo.
- **Lote:** só leva quem tem tentativa, porque `respostasPorAluno` parte da tabela de tentativas. A tentativa sem resposta entra com o mapa vazio.
- **Nada pesado no request:** não há IA, fila nova, rota nova nem migration. O encerramento ficou com uma consulta a menos no papel com discursiva.

## conformidade-reviewer · 1ª rodada · APROVADO · 2026-12-13 05:29:24 · `tasks/prd-assistente-e-papel-na-discursiva/6_task.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum novo. O diff não grava em `Nota` nem em `correcao`/`correcao_discursiva` por um caminho novo. A tentativa sem resposta (o "Marcar presente") só decide quem entra no lote. O lote nasce pendente e passa pela aprovação humana de sempre (`aprovarLote`). O teste da redação aprova com a professora como autora, e a `correcao_discursiva` do caso tem `corrigida_por` humano. Todos com autor humano? sim.
Decisão autônoma sobre aluno: ausente. A presença é marcada pelo professor, quem não foi marcado fica fora do lote, e nada é decidido sozinho.
Aprovação registrada: ok. Não há IA no caminho tocado: o encerramento é conta determinística e o destaque é regra fixa.
Supervisão do tutor: ok, o diff não toca no tutor.
Autonomia declarada e visível: sim, o diff não toca nisso.

Item 8 (D55): ok. Nada da IA chega ao texto da discursiva ou da redação no papel. O texto nem entra no sistema, e o diff não traz campo, prompt nem cálculo sobre ele. O `total = 0` da redação é a conta das objetivas, que não existem, e já era assim na redação online da F6c.
Item 9: o diff não toca em indicador de professor.

Bloqueantes: nenhum.

Recomendações:
1. **Atualizar a AIA da correção de objetiva antes de a spec fechar** (`docs/aia/correcao-de-objetiva.md`, linhas 499 e 602-606). A mudança em `packages/core/src/atividade/encerramento.ts:166` tira o destaque "em branco" de todo aluno no papel com discursiva. Isso inclui a prova mista em que a folha das objetivas foi lida toda em branco. Esse é justamente o caso da marca muito fraca, que a AIA trata como risco ainda em aberto, e a rede de proteção dela some na mista no papel. A folha das discursivas é impressa à parte, então o lançamento das discursivas não faz o professor olhar a folha das objetivas.
   - A escolha é defensável: destacar como "Nenhuma questão foi respondida" quem escreveu a discursiva seria afirmar um fato falso (D88). O TODO já está registrado para o Joaquim.
   - Mesmo assim, a AIA é o que o dossiê exporta (D61) e precisa dizer o que o produto faz. O registro novo tem de nomear esse risco e o que o compensa, ou propor outra mitigação, por exemplo levar ao destaque, depois do lançamento das discursivas, a mista com as objetivas todas em branco.
2. **Registrar quem marcou a presença.** Hoje a primeira marcação não fica em lugar nenhum: a tentativa não tem autor (Tech Spec §7) e o teste confirma que só o desfazer é auditado (`apps/api/src/atividade/prova-no-papel/presenca-no-papel.int.test.ts:158`). Não viola a regra 70, porque é ato humano e não saída de IA. Mas a presença decide quem entra no lote e quem passa a aparecer como "não concluiu o que foi atribuído" (D88). Vale levar ao `privacy-guardian` a pergunta se a auditoria deve responder "quem marcou a presença".
3. **Na 11.0 e na 12.0, a tela da prova sem objetiva precisa dizer "presente", e não "(lançada à mão)".** O resumo do papel na aprovação também não pode depender de `origem`. As duas notas de continuidade já estão nas tarefas; fica aqui o registro de que, quando houver foto da tela, essa é a parte que vou conferir.

## revisor-geral · 1ª rodada · APROVADO · 2026-12-13 05:29:25 · `tasks/prd-assistente-e-papel-na-discursiva/6_task.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok
Portão local: carimbo válido (`portão local válido para o código atual (typecheck, lint, segredo, dependencias, unidade, alvo)`)
Bloqueantes: nenhum

**Escopo.** As três subtarefas foram feitas:
- 6.1: `prova-no-papel.service.ts:173` aceita `marcas: []` só quando a prova não tem objetiva, e `:219` cria a tentativa sem gravar resposta.
- 6.2: o lote leva só quem tem tentativa, sem mudar o código de produção. O teste mostra o presente sem resposta entrando no lote (`total: 0`) e quem faltou ficando de fora.
- 6.3: as quatro corridas com o encerrar rodam em ordem forçada, e a presença dupla roda com `Promise.all`.

A tarefa não chega ao que é da 7.0 (lançar as discursivas) nem da 11.0 (a tela). No teste da redação, a correção da discursiva entra por SQL só para fechar a aprovação, e o comentário diz isso. As notas deixadas para a 11.0 e a 12.0 só informam.

**Divergências.** As duas mudanças fora do que a tarefa pedia, em `encerramento.ts` (ninguém é destacado como `em_branco` no papel com discursiva) e em `folhas.repository.ts` (o presente aparece como `manual`), estão registradas na `techspec.md` §5, item 4, e no `cenarios.md` §1, RF5. Nenhuma ficou só no `6_task.md`.

**Recomendações.**
1. **Cabeçalho da seção "Mutações" errado** (`tasks/prd-assistente-e-papel-na-discursiva/6_task.md:91`). Ele diz `--faltando: 6 linhas (10 blocos, 0 motivos)`. Mas `node tools/processo/mutacoes.ts --faltando` responde "Nenhuma linha nova de produção com condição fica sem bloco", e a própria autoconferência (item 1) diz que o `--faltando` sai vazio. Nas outras tarefas, esse número é o de linhas sem bloco, então aqui deveria ser 0.
2. **AIA da correção de objetiva desatualizada** (`docs/aia/correcao-de-objetiva.md:603-605`). Hoje a AIA conta com o destaque `em_branco` da prova inteira em branco para pegar a marca muito fraca lida como branco. Com esta tarefa, na mista no papel esse destaque deixa de existir. A pendência está no `TODO.md` para o Joaquim. Ela precisa ser resolvida antes do piloto, e o `conformidade-reviewer` deve olhar se o lançamento obrigatório das discursivas compensa a perda.
3. **Tipo genérico demais** (`packages/core/src/atividade/encerramento.ts:166`). O parâmetro `discursivas: readonly unknown[] | undefined` só serve para saber se há discursiva. Passar um booleano `temDiscursiva` deixaria a regra mais clara.

Arquivos:
- tasks/prd-assistente-e-papel-na-discursiva/6_task.md
- apps/api/src/atividade/prova-no-papel/prova-no-papel.service.ts
- apps/api/src/atividade/prova-no-papel/folhas.repository.ts
- packages/core/src/atividade/encerramento.ts
- apps/api/src/atividade/prova-no-papel/presenca-no-papel.int.test.ts
- docs/aia/correcao-de-objetiva.md

## test-engineer · 1ª rodada · APROVADO · 2026-12-13 05:29:30 · `tasks/prd-assistente-e-papel-na-discursiva/6_task.md`

VEREDITO: APROVADO

Cenários exigidos:
- **Caminho feliz:** na redação no papel, `marcas: []` cria a tentativa sem resposta. Quem faltou fica sem tentativa. Na lista das folhas o presente sai como `manual`. O lote encerrado tem só os presentes, sem destaque, e aprova.
- **Recusa:** `marcas: []` numa prova com objetiva é `ENTRADA_INVALIDA` e nada é gravado. Vale para só objetiva e para mista, com e sem `substituir`. A letra numa prova sem objetiva também é recusada.
- **`DELETE`:** desfazer, marcar de novo e terminar com uma tentativa só. O desfazer é auditado e quem foi desfeito fica fora do lote.
- **Destaque nos quatro modos:** redação no papel, mista no papel com as objetivas em branco, papel só objetiva e online.
- **Bordas do domínio:** aluno transferido depois da aplicação, aluno que entrou depois da aplicação, aluno de outra turma, aluno que faltou, virada do ano com a prova aberta, Assistente suspenso na escola.
- **Permissão:** colega sem vínculo, vínculo encerrado nesta turma e aberto noutra, outra disciplina, outra turma, coordenação, aluno.
- **Isolamento:** a professora da escola B, a aplicação da B e o aluno da B.
- **Concorrência:** presença × encerrar e desfazer × encerrar, cada uma nas duas ordens forçadas, e presença dupla.

Cobertos: todos. Cada linha da tabela de testes da 6_task.md tem o seu teste citado pelo nome em `apps/api/src/atividade/prova-no-papel/presenca-no-papel.int.test.ts`. Rodei o arquivo e os 14 casos passaram.
- **Mutações batem com o diff:**
  - **Serviço, a condição nova:** cada termo de `pedido.marcas.length === 0 && ordem.questoes.length > 0` tem o seu bloco, e a linha inteira também.
  - **Serviço, a guarda da gravação:** `if (paraGravar.length > 0)` tem bloco.
  - **`folhas.repository.ts`:** a linha da `situacao` e a subconsulta `daFolha` (`<> 'manual'`) têm bloco cada uma.
  - **`encerramento.ts`:** os dois termos da condição do papel com discursiva, a linha inteira e o `return` têm bloco.
  - **Conferência pela ferramenta:** `mutacoes.ts --faltando` diz que nenhuma linha nova com condição fica sem bloco.
- **Asserções sobre o resultado:** os testes leem `tentativa_atividade`, `resposta_atividade`, `correcao` (alunos, `total`, `em_branco`, `destaques`), `auditoria`, a `situacao` na lista das folhas e o código de erro de cada recusa. Nenhum teste prova só o status da rota.
- **Concorrência de verdade:**
  - **Presença dupla:** usa `Promise.all`, uma requisição presa no gatilho do `insert` e a outra esperando a trava da folha (`esperarNaTrava`). A prova é pelo efeito: uma tentativa.
  - **Corridas com o encerrar:** as quatro usam gatilho e espera na trava, e conferem o lote e as tentativas no fim.
- **Sem `.skip`, sem teste comentado e sem mock de coisa nossa.** A tarefa não chama IA.

Bloqueantes: nenhum.

Recomendações:
1. A `techspec.md` §5, item 4, diz que a regra do destaque vale também no recálculo do lote pendente e no lote substituto da reabertura. Nenhum teste cobre o papel com discursiva nesses dois caminhos. Hoje o código garante isso, porque os dois passam por `corrigirOuSubstituir`. Um caso com `substituir` numa redação no papel deixaria a afirmação provada por teste.
2. No cenário da presença dupla, o `cenarios.md` §3 aponta como mutação o "insert sem a chave única". No teste, quem decide a corrida é a trava da folha, que vem antes. Esta tarefa não tocou essa trava, por isso não bloqueia. Mas a coluna "O que distingue" ficaria mais fiel se dissesse que a trava da folha é o que serializa as duas chamadas.
3. Vários casos dependem da ordem em que rodam. O caso da redação, por exemplo, conta com que a Dani, a aluna que entrou depois e a transferida só sejam criadas em casos seguintes. Isso funciona porque o Vitest roda os casos em série. Vale escrever essa dependência num comentário, para que ninguém reordene os casos sem saber.

## tenancy-guardian · 2ª rodada · APROVADO · 2026-12-13 05:43:40 · `tasks/prd-assistente-e-papel-na-discursiva/6_task.md`

VEREDITO: APROVADO

Tabelas verificadas: nenhuma tabela nova nem migration nesta rodada.

Queries verificadas:
- `packages/core/src/atividade/encerramento.ts:155` e `:165-168`. A única mudança é que `discursivasEmBrancoDe` agora recebe `temDiscursiva: boolean` (`discursivas !== undefined`) no lugar do array. A consulta `alunosComDiscursivaEscrita(aplicacao.id)` não mudou: continua rodando no `tx` do encerramento, sobre uma aplicação já travada e resolvida no escopo. A mudança não toca em escopo, parâmetro vindo do cliente nem `@Unscoped()`.
- `apps/api/src/atividade/prova-no-papel/folhas.repository.ts` e `prova-no-papel.service.ts` não mudaram desde a rodada aprovada, então não foram reauditados.

Teste de isolamento: presente e efetivo. A asserção nova em `apps/api/src/atividade/prova-no-papel/presenca-no-papel.int.test.ts:203-204` faz a professora da escola B tentar o `DELETE` da presença de uma aluna da escola A. O teste exige o mesmo `NAO_ENCONTRADO` do id inexistente e confere que a tentativa continua gravada. Se a cláusula de escopo do desfazer saísse, a tentativa seria apagada e a linha 204 quebraria.

Bloqueantes: nenhum. A rodada anterior também não deixou correção exigida.

Recomendações:
- `packages/core/src/atividade/encerramento.ts:155`: com a troca de `(discursivas?.length ?? 0) > 0` por `discursivas !== undefined`, um array `discursivas: []` no papel passa a contar como "tem discursiva" e ninguém sai destacado como em branco. Isso não afeta o isolamento entre escolas, mas vale confirmar que o schema nunca entrega o array vazio, ou registrar a escolha no `achados/6_task.md`.

## infra-guardian · 2ª rodada · APROVADO · 2026-12-13 05:43:46 · `tasks/prd-assistente-e-papel-na-discursiva/6_task.md`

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

O diff de produção desta rodada só troca um parâmetro, em `packages/core/src/atividade/encerramento.ts:155,165-166`. A função recebia o array `discursivas` e agora recebe o booleano `temDiscursiva`, calculado como `discursivas !== undefined`. Antes a condição era `length > 0`, então a troca só seria arriscada se `discursivas` pudesse chegar como array vazio. Não pode: em `packages/shared/src/assistente/conteudo.ts:172`, o schema exige `.min(1)` quando o campo vem. Com isso, `!== undefined` e `length > 0` dão o mesmo resultado. A troca não cria query, chamada externa, estado em memória nem trava. O encerramento continua com uma leitura a menos no papel com discursiva.

O teste novo em `apps/api/src/atividade/prova-no-papel/presenca-no-papel.int.test.ts:203-204` verifica que a professora da escola B recebe `404` ao tentar desfazer a presença de um aluno da escola A, e que a tentativa dele continua gravada. É mais cobertura de isolamento e não muda nada de carga.

Recomendações:
- A AIA da correção de objetiva (`docs/aia/correcao-de-objetiva.md:603-605`) ainda conta com o destaque `em_branco`, que deixa de existir na prova mista aplicada no papel. A pendência já está no `TODO.md` e precisa ser fechada antes do piloto. Não pesa na carga.
- O cabeçalho da seção "Mutações" em `tasks/prd-assistente-e-papel-na-discursiva/6_task.md` diz 6 linhas faltando. O correto é 0, porque `mutacoes.ts --faltando` sai vazio.

## privacy-guardian · 2ª rodada · APROVADO · 2026-12-13 05:43:54 · `tasks/prd-assistente-e-papel-na-discursiva/6_task.md`

VEREDITO: APROVADO

Campos pessoais tocados: nenhum novo. A mudança de produção só troca o tipo de um parâmetro interno de `discursivasEmBrancoDe`, que passa a ser um booleano. Nenhuma coluna, DTO, log ou envio mudou.

Fora da tabela de dados do docs/lgpd.md: nada.

Autorização por objeto: ok. A rodada reforça isso com um caso novo em `apps/api/src/atividade/prova-no-papel/presenca-no-papel.int.test.ts`, perto da linha 202. A professora da escola B tenta desfazer a presença marcada numa aplicação da escola A. Ela recebe o mesmo `NAO_ENCONTRADO` de um id inexistente, e a tentativa da aluna continua gravada. Isso prova a regra 5 e a regra 6 também no `desfazer`, e não só no `lancar`.

Logs: limpos. O diff não acrescenta nenhum log.

Auditoria: nenhuma ação nova que a exija.

Envio externo: nenhum. O caminho não chama IA, porque o encerramento do papel não lê texto de discursiva.

Seed/fixture: sintético. O teste usa a bancada, que cria escolas e sessões com dados gerados.

Bloqueantes: nenhum. Não havia correção exigida na 1ª rodada.

Conferi três coisas:
- **A troca de `(discursivas?.length ?? 0) > 0` por `discursivas !== undefined` em `packages/core/src/atividade/encerramento.ts:155,165-166` não muda o comportamento.** O `conteudoDeAtividadeSchema` exige `.min(1).optional()` (`packages/shared/src/assistente/conteudo.ts:172`), então uma lista vazia não chega até ali. O efeito de privacidade continua o mesmo: no papel com discursiva, ninguém é marcado como "em branco" e não se consulta texto que o sistema não tem.
- **O arquivo de teste na árvore de trabalho é idêntico ao do commit `2c82698`.** Os arquivos de produção também não diferem desse commit.
- **`TODO.md` ganhou uma pendência de métrica por escola, sem dado pessoal**, porque os desfechos são categorias e não identificam aluno.

Recomendações: nenhuma nova. Ficam as da 1ª rodada.

## conformidade-reviewer · 2ª rodada · APROVADO · 2026-12-13 05:44:02 · `tasks/prd-assistente-e-papel-na-discursiva/6_task.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum novo nesta rodada. O diff não toca `Nota`, aprovação de lote nem lançamento. Os caminhos auditados na 1ª rodada continuam iguais: todos com autor humano? sim.

Decisão autônoma sobre aluno: ausente.

Aprovação registrada: ok. O lote continua nascendo pendente. Nesta rodada mudou só como se calcula o destaque de "em branco", que é feito por regra fixa e sem IA. O efeito no papel com discursiva segue o mesmo: nenhum aluno é destacado como em branco, porque o texto não entra no sistema.

Supervisão do tutor: ok, fora do escopo do diff.

Autonomia declarada e visível: sim. O diff não mexe em governança nem em agente.

Bloqueantes: nenhum.

O que conferi no diff:
- **A troca em `encerramento.ts` não muda o comportamento.** Em `packages/core/src/atividade/encerramento.ts:155,165-166`, a condição `(discursivas?.length ?? 0) > 0` virou `discursivas !== undefined`. As duas dão o mesmo resultado porque `conteudoDeAtividadeSchema` só aceita `discursivas` ausente ou com pelo menos um item (`.min(1)` em `packages/shared/src/assistente/conteudo.ts:172`). Não existe lista vazia, e o conteúdo é validado (`parse`) na linha 141 antes de chegar ali.
- **A IA continua fora da discursiva (D55).** Nenhum campo, prompt ou destaque produz nota, conceito ou devolutiva sobre a discursiva. O "em branco" desligado no papel tira um destaque factual e não acrescenta nada.
- **O teste novo em `presenca-no-papel.int.test.ts:201-204`** prova que a professora da escola B não desfaz a presença marcada na escola A: recebe `404` e a presença continua gravada. Isso fecha o lado de apagar do teste de acesso, que antes só provava o lado de gravar. É matéria da regra 10 e não muda nada na regra 70.
- **Correções exigidas na rodada anterior:** nenhuma, então não havia o que conferir.

Recomendações:
- O nome `temDiscursiva` foi escolhido certo. Um teste unitário de `discursivasEmBrancoDe` (papel com discursiva, papel sem discursiva, online) deixaria a equivalência com o `.min(1)` presa por teste, e não só pelo schema. Se alguém afrouxar o `.min(1)` um dia, a troca deixa de ser equivalente sem que nada acuse.
- O working tree tem alterações que não estão no diff informado (`folhas.repository.ts`, `prova-no-papel.service.ts`, `techspec.md`, `11_task.md`, `12_task.md`). Imagino que sejam da 1ª rodada, já aprovada. Se alguma delas mudou depois dessa rodada, precisa voltar para auditoria.

## revisor-geral · 2ª rodada · APROVADO · 2026-12-13 05:44:12 · `tasks/prd-assistente-e-papel-na-discursiva/6_task.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok
Portão local: carimbo válido (typecheck, lint, segredo, dependências, unidade e alvo valem para o código atual)
Bloqueantes: nenhum

Esta rodada conferiu só o diff desde a rodada aprovada. A 1ª rodada não deixou correção exigida.

- **`packages/core/src/atividade/encerramento.ts:155` e `:165-166`:** o comportamento continua o mesmo. Antes o código testava `(discursivas?.length ?? 0) > 0`, agora testa `discursivas !== undefined`. As duas formas dão o mesmo resultado porque o schema exige ao menos uma discursiva quando o campo existe (`.min(1)` em `packages/shared/src/assistente/conteudo.ts:172`). Uma lista vazia de discursivas nunca chega ali. As mutações no `6_task.md` foram atualizadas para a linha nova, e a quinta mutação (`true` fixo) mostra que o argumento agora é verificado por teste.
- **`presenca-no-papel.int.test.ts`:** o caso ganhou o `DELETE` vindo da escola B, que responde `404` e não apaga a presença. Isso fecha a recomendação do `tenancy-guardian` da 1ª rodada. O comentário sobre a independência de ordem entre os casos está correto.
- **`cenarios.md`:** a mutação da "Presença dupla" agora aponta para a trava da folha, que é quem de fato serializa as duas chamadas, com a chave única como segunda barreira. Está coerente com a linha do `6_task.md`.
- **`6_task.md`:** cada recomendação da 1ª rodada tem destino (8.0, 7.0, 11.0/12.0 ou `TODO.md`) ou motivo da recusa. O motivo para recusar o `NOT NULL` de `origem` confere com o gatilho do papel citado.
- **`TODO.md`:** entrou o item do contador do `infra-guardian`, que foi o destino declarado.

Recomendações:
- `encerramento.ts:162-163`: o comentário de `discursivasEmBrancoDe` ainda fala em "discursivas". Com o parâmetro renomeado para `temDiscursiva`, vale citar o nome novo, para quem lê a assinatura e o comentário juntos.

## test-engineer · 2ª rodada · APROVADO · 2026-12-13 05:44:35 · `tasks/prd-assistente-e-papel-na-discursiva/6_task.md`

VEREDITO: APROVADO

Esta é a 2ª rodada. Auditei só o que mudou desde a 1ª, que tinha sido aprovada sem nenhuma correção exigida.

Cenários exigidos: os mesmos da 1ª rodada (`tasks/prd-assistente-e-papel-na-discursiva/6_task.md`, tabela de testes). Nesta rodada eles pedem só três conferências:
- a mudança no `packages/core/src/atividade/encerramento.ts:155,165-166`, em que a função passou a receber `temDiscursiva: boolean`, dado por `discursivas !== undefined`, em vez da lista;
- a asserção nova de isolamento no desfazer;
- o realinhamento da "Presença dupla", no `cenarios.md` §3 e na linha 49 do `6_task.md`.

Cobertos:
- **A troca no `encerramento.ts` não muda o comportamento.** No `packages/shared/src/assistente/conteudo.ts:172`, `discursivas` é `.min(1).optional()`: se o campo existe, a lista tem pelo menos um item. Então `discursivas !== undefined` vale o mesmo que o antigo `(discursivas?.length ?? 0) > 0`.
- **A cláusula nova tem o seu bloco de mutação.** Trocar `discursivas !== undefined` por `true` é pego pelo `encerrar-no-papel.int.test.ts › a linha toda vazia sai em branco…`. Esse caso falha pelo motivo certo: a prova só de objetivas no papel perde o destaque `['em_branco']`.
- **Os três blocos antigos foram atualizados para o texto novo da linha.** O cabeçalho diz "faltando: 0 linhas (11 blocos)".
- **A asserção nova tem efeito** (`apps/api/src/atividade/prova-no-papel/presenca-no-papel.int.test.ts:201-204`). Ela vem depois de a dona marcar a Ana como presente e confere duas coisas: o `desfazer` da professora da B devolve `NAO_ENCONTRADO`, e a tentativa continua lá (`alunosComTentativa(id)` igual a `[ana.usuarioId]`). Se o desfazer apagasse, o teste ficaria vermelho.
- **A mudança no nome do caso não quebrou referência.** Nenhum bloco de mutação cita o caso pelo nome completo, e a linha 50 da tabela usa o prefixo com "…", que ainda casa.
- **A "Presença dupla" agora nomeia o mecanismo certo.** A trava da folha é quem serializa as duas chamadas, e a chave única da tentativa é a segunda barreira. A recomendação que fiz na 1ª rodada foi atendida, e a tabela da tarefa e o `cenarios.md` dizem a mesma coisa. Esta tarefa não mexe nessa trava, então não falta bloco por isso.
- **O teste passa.** `npx vitest run apps/api/src/atividade/prova-no-papel/presenca-no-papel.int.test.ts` deu 14 de 14. Não há `.skip`, mock nem chamada a provedor de IA no diff.

Bloqueantes: nenhum.

Recomendações:
1. `presenca-no-papel.int.test.ts:203`: a recusa ao desfazer da professora da B vem do vínculo, porque ela não tem vínculo nenhum na turma da escola A. Por isso a asserção continuaria verde mesmo sem a cláusula de escola no repository do desfazer. Ela prova que nada é apagado, mas não prova o isolamento por si só. Se a ideia é provar o isolamento, o caso precisa de alguém que passe pela checagem de vínculo e só esbarre no escopo da escola. Fica para a validação.
2. A troca da cláusula nova por `false` não tem bloco próprio. O caso "na redação…" do `presenca-no-papel` a pegaria, porque a redação no papel passaria a ter o destaque `em_branco` e a asserção espera `destaques: []`. O bloco que tira a linha inteira cobre o mesmo efeito. Não bloqueia.
