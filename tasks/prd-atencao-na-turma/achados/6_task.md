# Achados das revisões — `tasks/prd-atencao-na-turma/6_task.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## tenancy-guardian · 1ª rodada · APROVADO · 2026-12-05 02:47:45 · `tasks/prd-atencao-na-turma/6_task.md`

VEREDITO: APROVADO
Tabelas verificadas: nenhuma tabela nova nem migration nesta tarefa. As tabelas lidas, `contestacao_de_questao`, `atividade_aplicada`, `artefato`, `correcao`, `entrega`, `tentativa_atividade`, `extensao_de_tempo` e `gabarito_corrigido`, têm `escola_id` e `ano_letivo_id`.
Queries verificadas:
- `AtencaoRepository.contestacoes` (`apps/api/src/atividade/atencao/atencao.repository.ts:208`): o filtro usa `requireEscolaId()`, `requireAnoEmCurso()`, o aluno e as aplicações devolvidas por `aplicacoes`, que já recortam turma e disciplinas pelo token. Todas as junções levam escola e ano. Não sai `justificativa` nem `decidida_por`.
- `AtencaoRepository.tentativas` (linha 171): o filtro por `alunoId` é opcional e se soma ao escopo, que continua lá.
- `AtencaoRepository.extensoes`: só ganhou o retorno antecipado quando a lista vem vazia.
- `GabaritoRepository.registrosDosOriginais` (`packages/core/src/atividade/gabarito.repository.ts:47`): o escopo vem do contexto, escola e ano.
- `FichaService` (`apps/api/src/atividade/atencao/ficha.service.ts`): não há endpoint novo, e nenhum `escolaId` vem do cliente. As contestações cuja aplicação não está entre as lidas são descartadas.
- Camada de rede: não é alcançada. A leitura continua presa ao professor com vínculo confirmado.
- `@Unscoped()`: não aparece. Todos os ids são UUID.

Teste de isolamento: presente e efetivo. Em `apps/api/src/atividade/atencao/atencao-isolamento.int.test.ts` há duas provas:
- `contestacoes` e `tentativas de um aluno` foram incluídas no laço que cruza os contextos. Com dado semeado na B, a leitura traz resultado no contexto da B e lista vazia no da A, com a escola da A e o ano da B, e com um ano que não existe. Se a cláusula de escola ou a de ano sair, o teste quebra; as mutações de 6_task.md cobrem as duas.
- O caso "as contestações e as tentativas de um aluno são as dele" mata a retirada do filtro por aluno e do filtro por aplicação.

Bloqueantes: nenhum.

Recomendações:
- `atencao.repository.ts:208-230`: a consulta das contestações não tem `limit`, e o teto de 700 é aplicado só na memória (`ficha.service.ts:105`). O volume já é recortado por aluno, turma e disciplinas, mas a leitura não tem limite na origem. Vale avaliar `limit(MAXIMO_DE_CONTESTACOES_NA_FICHA + 1)` no repository, para que `truncada` saia da própria consulta. Esse ponto é mais do `infra-guardian`.
- `atencao.repository.ts:224-228`: a junção com `correcao` e `entrega` aprovada repetiria a contestação se o aluno tiver correção em mais de um lote aprovado na mesma aplicação. A semente da 202 cobre só um lote. Convém confirmar que o modelo garante no máximo um lote aprovado por aluno e aplicação, ou provar isso com um caso de teste.

## privacy-guardian · 1ª rodada · APROVADO · 2026-12-05 02:47:52 · `tasks/prd-atencao-na-turma/6_task.md`

VEREDITO: APROVADO

Campos pessoais tocados: a ficha passa a ler a contestação de questão do aluno (`contestacao_de_questao`). Saem atividade, título, questão, a alternativa que o aluno acha certa, a `situacao` calculada na leitura, `criadaEm` e `decididaEm`. A justificativa da recusa e `decidida_por` não saem da consulta (`apps/api/src/atividade/atencao/atencao.repository.ts:208-231`) nem do contrato (`packages/shared/src/atividade/atencao.ts:82-90`, com `strictObject`, e o service ainda passa a resposta por `fichaDoAlunoResponseSchema.parse`). Nenhuma coluna nova e nenhuma migration.

Fora da tabela de dados do docs/lgpd.md: nada. A contestação já está na linha 65, e "só o professor da turma e o próprio aluno a leem; justificativa nunca a log" bate com o que foi feito. A ficha só é lida pelo professor com vínculo `confirmado` na turma e só nas disciplinas dele.

Autorização por objeto: ok.
- A ficha confere o papel (`turma_vinculada`), depois as disciplinas da professora na turma (`disciplinasDaProfessora`), depois o vínculo de aluno daquela pessoa naquela turma no ano em curso. As contestações vêm só das aplicações que `aplicacoes(turmaId, disciplinas)` devolveu.
- Teste de trocar o id: uma turma alheia, um aluno de outra turma ou um id de outra escola dão o mesmo `NAO_ENCONTRADO`. A contestação do mesmo aluno em outra turma e a de outra disciplina (RF5) ficam fora, e há teste para os dois casos em `ficha.int.test.ts`.
- O escopo de escola e de ano vem do contexto em `contestacoes`, em `tentativas` e em `GabaritoRepository.registrosDosOriginais`, que já existia. Os blocos de mutação em `atencao-isolamento.int.test.ts` provam isso.
- Melhora em relação à 5.0: a ficha deixou de ler as tentativas dos colegas e lê só as do aluno pedido (`ficha.service.ts:149`).

Logs: limpos. A tarefa não acrescenta nenhuma chamada de log. Os `logQuery` do diff são o logger do Drizzle gravando as consultas num array dentro do próprio teste, para contá-las, e não vão a destino nenhum.

Auditoria: não é exigida nesta leitura. É o professor da própria turma lendo, não coordenação nem rede, e nada é exportado, alterado ou aprovado. A resposta sai com `Cache-Control: no-store` (`atencao.controller.ts:27`).

Envio externo: nenhum. A ficha não usa IA nem chama provedor.

Seed/fixture: sintético. As linhas são criadas com `randomUUID`, "Justificativa sintética …", "Turma sintética da medida …" e com as fábricas de teste.

Bloqueantes: nenhum.

Recomendações:
1. `docs/lgpd.md:65`: citar a ficha de "Atenção na turma" como lugar onde a contestação é lida (só o professor da turma, só nas disciplinas dele, sem justificativa nem `decidida_por`). Hoje ela entra pela regra geral "o professor da turma lê", e citar o lugar ajuda a responder à secretaria quem lê a contestação e onde.
2. A pergunta de fechamento continua respondida: a contestação já entra no arquivo do titular (`packages/core/src/titular/leitura-do-titular.ts`, com teste em `leitura-do-titular.test.ts:150-161`), e a ficha não cria dado novo nem envia nada para fora.
3. O item novo do `TODO.md` (a consulta `acertos` perto do `statement_timeout` quando as estatísticas do banco estão velhas) é assunto do `infra-guardian`, não meu. Fica registrado porque, se essa consulta estourar o tempo, a ficha falha inteira. Não vaza dado.

## conformidade-reviewer · 1ª rodada · APROVADO · 2026-12-05 02:47:56 · `tasks/prd-atencao-na-turma/6_task.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum. A tarefa só lê. `ficha.service.ts` abre a transação em `repeatable read, read only`, e no diff de `atencao.repository.ts` só há `select`. Os `insert` diretos aparecem apenas nas sementes de teste: `contestacao_de_questao`, `correcao`, `entrega` aprovada e `validacao_do_lote` com `confirmada_por`. A semente do lote aprovado traz o registro de validação humana, no formato da D56. Todos com autor humano? Sim, nenhum caminho novo.

Decisão autônoma sobre aluno: ausente. A `situacao` da contestação é calculada de forma fixa, sem IA, por `situacaoDaContestacao`: compara a alternativa marcada com o gabarito do lote aprovado e com o efetivo. Ela não aplica nada ao aluno. O teste da "aceita pela correção do gabarito" mostra que, depois que o gabarito é corrigido, o lote recorrigido nasce `pendente` (`ficha.int.test.ts`, a asserção `[{ estado: 'aprovada' }, { estado: 'pendente' }]`). A situação só passa de `aceita_esperando` para `aceita_valendo` quando a professora aprova esse lote. Ou seja, a mudança no resultado continua exigindo aprovação humana (D7, D56).

Aprovação registrada: ok. A tarefa não cria saída de IA e não estende a exceção do tutor (D47) a nenhum outro fluxo.

Supervisão do tutor: ok, porque a tarefa não toca o tutor. A guarda estrutural de `atencao-isolamento.int.test.ts` foi estendida: além do repository e dos services da atenção, agora cobre também `ficha.service.ts`, o repository do desempenho, o das quedas e o `gabarito.repository.ts`, e prova que nenhum deles lê o sinal do Tutor, a mensagem do Tutor ou a saída da aba. Isso segue o item 7 da regra 70 e a D88.

Autonomia declarada e visível: sim, não muda nesta tarefa, porque não há agente novo nem nível novo.

Os demais itens da lista:
- **Item 7 (supervisão não é vigilância):** a ficha mostra contestação, acerto por habilidade e entrega. É dificuldade de aprendizagem e caminho de contestação (D88), sem inferência de comportamento ou emoção.
- **Item 8 (sem nota em discursiva e redação, D55):** não há nota, conceito ou sugestão de nota. A contestação é de questão objetiva: o schema só tem `questao` e `alternativa`.
- **Item 9 (medir o professor não é vigiar, D45):** o DTO `contestacaoNaFichaSchema` (`packages/shared/src/atividade/atencao.ts:82`) é `strictObject` e não traz `decidida_por` nem `justificativa`. O teste da recusada confirma isso no corpo da resposta, com a justificativa presente no banco. Assim a ficha não expõe quem decidiu e não cria rastro nominal da decisão do professor.

Bloqueantes: nenhum.

Recomendações:
1. Na tela da 10.0, mostrar a contestação como fato ("a professora ainda vai aprovar a recorreção", "recusada em <data>"), sem texto que sugira consequência para o aluno. Também vale não deixar a contestação parecer motivo de atenção: hoje ela não entra em `motivos`, e isso deve continuar assim.
2. Seria bom ter uma asserção explícita de que `motivos` não muda quando há contestação aberta ou decidida. Hoje isso só se garante porque `motivosDosAlunos` não recebe as contestações. Um teste deixaria claro que contestar não põe o aluno em "Precisa de atenção" (D88).

Arquivos auditados:
- apps/api/src/atividade/atencao/atencao.repository.ts
- apps/api/src/atividade/atencao/ficha.service.ts
- apps/api/src/atividade/atencao/ficha.int.test.ts
- apps/api/src/atividade/atencao/atencao-isolamento.int.test.ts
- packages/shared/src/atividade/atencao.ts
- tasks/prd-atencao-na-turma/6_task.md

## infra-guardian · 1ª rodada · APROVADO · 2026-12-05 02:47:57 · `tasks/prd-atencao-na-turma/6_task.md`

VEREDITO: APROVADO
Caminho quente tocado: nenhum. A tarefa só muda a leitura da ficha pelo professor (`GET /v1/turmas/:id/alunos/:alunoId/ficha`). Não há rota nova, gravação, fila, IA nem migration.
Rate limit: ok. A rota é a mesma da 5.0 e a tarefa não muda o limite.
Fila e prioridade: ok. Nada foi enfileirado e nada demorado roda no request.
Concorrência: protegida. Só há leitura, em transação `repeatable read, read only`, sem "busca, verifica, grava".
Índice e paginação: ok. Cada consulta nova usa um índice que começa pelo escopo:
- `contestacoes` usa `contestacao_de_questao_aluno_idx` `(escola_id, aluno_id)` e filtra pela escola, pelo ano, pelo aluno e pelas aplicações do fato (b).
- `tentativas` com aluno usa a chave única `tentativa_atividade_uma_por_aluno` `(escola_id, ano_letivo_id, atividade_aplicada_id, aluno_id)`.
- `registrosDosOriginais` também tem escopo.
- Cada lista da saída tem teto (60, 200, 200 e 700) e marca `truncada`. O volume lido é só o de um aluno em um ano. A medida no pior caso, com 800 contestações, deu 20 a 33 ms. Não pedi `EXPLAIN`, porque a medida ficou longe dos 500 ms.
Degradação de IA: não se aplica.
Migration: não se aplica.
Métrica e alerta: ok. Não há alerta novo, e a rota continua sob a medição HTTP que já existia.
Bloqueantes: nenhum.
Recomendações:
- **Consulta `acertos` com estatística velha.** Essa consulta (`AtencaoRepository.acertos`, da 3.0) leva cerca de 900 ms quando o `analyze` ainda não passou pelas tabelas, contra o `statement_timeout` de 2 s da API. Ela é usada pela ficha e pelo `/atencao`. É exatamente o que acontece numa segunda de manhã, logo depois de uma aprovação de lote. Hoje está no `TODO.md` só para "a próxima tarefa que mudar a consulta". O ideal é que a próxima tarefa da atencao-na-turma faça isso: conferir o plano com estatística velha, ou ajustar `autovacuum_analyze_scale_factor` em `correcao` e `entrega`, sem esperar alguém mudar a consulta.
- **Ordenação das contestações.** `AtencaoRepository.contestacoes` lê todas as contestações do aluno e corta em memória (`ficha.service.ts`, em `comTetos`). Isso é aceitável, porque o volume é limitado ao aluno e ao ano. Mesmo assim, um `limit 701` na consulta, que já vem na ordem do teto, deixaria a leitura com tamanho fixo.
- **Duas aprovadas para o mesmo aluno.** A junção de `correcao` com a `entrega` `aprovada` supõe um só lote aprovado por aluno e aplicação. Se dois lotes aprovados coexistirem em algum momento, a contestação sai duplicada e conta duas vezes no teto de 700. Vale um caso que prove que isso não acontece, ou um `distinct on`.

Arquivos auditados:
- `apps/api/src/atividade/atencao/atencao.repository.ts`
- `apps/api/src/atividade/atencao/ficha.service.ts`
- `apps/api/src/atividade/atencao/atencao.int.test.ts`
- `packages/core/src/db/schema/contestacao-de-questao.ts`
- `packages/core/src/atividade/gabarito.repository.ts`

## revisor-geral · 1ª rodada · APROVADO · 2026-12-05 02:48:40 · `tasks/prd-atencao-na-turma/6_task.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok
Portão local: carimbo válido (typecheck, lint, segredo, dependências, unidade, alvo)
Bloqueantes: nenhum

**Escopo.** As subtarefas 6.1, 6.2 e 6.3 estão feitas. Nada da tela da 10.0 entrou, e nada em `apps/web` foi alterado. Três coisas ficaram fora do pedido da tarefa e estão todas declaradas:
- a medida em `atencao.int.test.ts`
- o `extensoes([])` sem consulta
- a ordem de `vinculosDoAluno`

As três vieram de recomendações da 5.0 que o `TODO.md` mandou para esta tarefa, e cada uma está na tabela de divergências, na `techspec.md` §4 ("Fixado na 6.0") ou §12, e no `cenarios.md` §1.

**Tech Spec.** A ordem das contestações, o lote aprovado da aplicação como base da `situacao`, as somas da habilidade feitas sobre todas as atividades e os tetos cortados depois dos motivos seguem o que está escrito em `techspec.md:80-86`. A `situacao` é calculada como na F6d:
- a mesma `situacaoDaContestacao`
- `gabaritoDoLote` sobre o lote aprovado
- `gabaritoEfetivo` com as correções do original

`registrosDosOriginais` vai pelo id da atividade (o original), que é o `coalesce(origemId, id)` que `registrosDaAplicacao` usa. A junção com `entrega` aprovada não duplica linha, porque o índice `entrega_um_aprovado_por_aplicacao` só permite um lote aprovado por aplicação. A resposta passa pelo `fichaDoAlunoResponseSchema.parse`, e o schema já limita a 700 contestações.

Recomendações:
1. Em `apps/api/src/atividade/atencao/ficha.service.ts:139`, o comentário que lista a ordem das leituras termina em "o estado dos lotes" e não menciona as contestações, o fato (e) que esta tarefa acrescentou. O comentário ficou desatualizado.
2. Em `apps/api/src/atividade/atencao/atencao.repository.ts:208-232`, `contestacoes` lê todas as contestações do aluno, e o corte em 700 só acontece na memória. O volume é limitado pela restrição `contestacao_de_questao_uma_por_aluno_na_questao` (questões × aplicações do ano), e o caso de 800 contestações rodou em 20 a 33 ms. Mesmo assim, um `.limit(MAXIMO_DE_CONTESTACOES_NA_FICHA + 1)` na consulta deixaria a leitura limitada no banco, como a F6d já faz em `contestacao.repository.ts:117`. Fica para o `infra-guardian` avaliar.
3. O novo item do `TODO.md` sobre a consulta do acerto, que leva cerca de 900 ms quando as estatísticas das tabelas estão velhas, aponta um risco real perto do `statement_timeout` de 2 s. Ele não tem dono com data, só "na próxima tarefa que mudar a consulta". Vale levar à retro.

## test-engineer · 1ª rodada · APROVADO · 2026-12-05 02:49:19 · `tasks/prd-atencao-na-turma/6_task.md`

VEREDITO: APROVADO

**Cenários exigidos:**
- **Caminho feliz:** a contestação aberta sai na ficha com atividade, questão, alternativa, situação e datas.
- **Correção do gabarito:** contestação aceita com o recorrigido pendente sai `aceita_esperando`, e depois de aprovado o novo lote sai `aceita_valendo`.
- **Recusada:** sai na ficha sem a justificativa e sem quem decidiu, e o banco tem as duas.
- **Aluno transferido:** a contestação dele numa atividade da turma antiga não aparece na turma nova.
- **Professor de duas disciplinas (permissão, RF5):** a professora só de Física não vê a contestação de Química, e a professora das duas vê.
- **Colega na mesma aplicação:** a contestação dele não aparece na ficha do aluno.
- **Versão adaptada:** a contestação leva a atividade e o título do original.
- **Sem contestação:** `contestacoes: []`.
- **Ordem:** as abertas primeiro, depois as decididas da decisão mais recente; os empates se resolvem pela data de criação e pelo id.
- **Os tetos, no limite e acima dele:** 200 atividades por habilidade e em `entregas[]`, 60 habilidades, 700 contestações. Também os casos em que só `entregas[]` passa do teto e em que só a habilidade passa. Os motivos são calculados antes do corte e iguais aos de `/atencao`.
- **Isolamento:** escola trocada e ano trocado no fato (e) e nas tentativas de um aluno.
- **Tentativas:** a ficha lê só as do aluno pedido.
- **Lista vazia:** sem aplicação, as contestações e as extensões não consultam o banco.
- **Ordem de `vinculosDoAluno`:** pela data de criação.
- **Log:** a tarefa não acrescenta chamada de log, então a linha sai, como o documento prevê.
- **Concorrência:** não se aplica, porque a leitura é só de consulta. A transação `repeatable read` já está provada na 5.0.

**Cobertos:**
- Cada uma das 10 linhas da tabela "Testes que provam a regra" tem o seu teste, citado pelo nome, em `apps/api/src/atividade/atencao/ficha.int.test.ts` ou em `apps/api/src/atividade/atencao/atencao-isolamento.int.test.ts`. A da recusada confere que a justificativa e o id da professora não estão no corpo inteiro, e não só que os campos faltam.
- A seção "Mutações" bate com o `git diff`. Toda cláusula nova de `atencao.repository.ts` e de `ficha.service.ts` tem bloco, inclusive:
  - os quatro filtros da consulta das contestações (escola, ano, aluno e aplicação);
  - as junções por id e o `estado = 'aprovada'`;
  - o `nulls first`, o `desc` e os dois desempates da ordem;
  - os retornos antecipados para lista vazia;
  - cada `slice` e cada termo de `truncada`, também com `>=` no lugar de `>`;
  - o cálculo dos motivos antes do corte.
- As seis junções que ficaram sem bloco têm o motivo escrito (as chaves estrangeiras já prendem a mesma escola e o mesmo ano), e o motivo se sustenta.
- No isolamento, a contestação é semeada na escola B sobre um lote aprovado, e o teste confere que a leitura acha algo no contexto da B. Então o vazio nos outros contextos não é falta de dado.
- Sem `.skip`, `.only`, `any` nem mock que esconda a regra. Não há IA envolvida.
- Rodei os dois arquivos: `ficha.int.test.ts` com 37 de 37 passando e `atencao-isolamento.int.test.ts` com 19 de 19.

**Bloqueantes:** nenhum.

**Recomendações:**
1. Em `ficha.int.test.ts:878` ("os fatos são lidos numa transação repeatable read, read only"), a turma não tem aplicação. Por isso as consultas das contestações e as de `GabaritoRepository` nem rodam nesse caso, e nada falharia se elas saíssem da transação. Vale semear uma contestação aprovada nesse caso e conferir que toda consulta fica entre o `begin` e o `commit`.
2. Na contestação do aluno transferido, a primeira asserção (`toEqual([])` com a turma nova ainda sem aplicação) passa sempre, porque o retorno antecipado devolve vazio antes de olhar o banco. Quem prova a regra é a segunda asserção. Essa ainda pode ser dupla: o filtro do service por aplicação também tiraria a contestação da turma antiga. O filtro do repository por aplicação está provado no teste de isolamento, então o caso fica coberto; a primeira asserção pode sair, ou ganhar um comentário dizendo que não é ela que prova.
3. O teto de 200 só fica longe do `statement_timeout` de 2 s porque o teste roda `analyze` depois de semear. Com estatística velha, a consulta do acerto leva perto de 900 ms. O item já está no `TODO.md`, com destino ao `infra-guardian`; vale ele conferir o plano dessa consulta antes de a esteira mostrar um vermelho intermitente.
4. O `titulo` da contestação não tem bloco próprio, mas está coberto pelo `toEqual` do objeto inteiro no caso da versão adaptada. Não precisa de ação.

## privacy-guardian · 2ª rodada · APROVADO · 2026-12-05 03:11:49 · `tasks/prd-atencao-na-turma/6_task.md`

VEREDITO: APROVADO

Esta é a 2ª rodada. Auditei só o que mudou entre `aefbf71a` e `87ed4369`. A árvore de trabalho é igual a `87ed4369`, com uma exceção: `achados/6_task.md`, que o hook escreve.

Campos pessoais tocados: nenhum campo novo nem migration. A contestação de questão (`contestacao_de_questao`), que a ficha já lia na 1ª rodada, agora tem limite de leitura (no máximo 701 linhas). Os campos que saem continuam os mesmos.

Fora da tabela de dados do docs/lgpd.md: nada. A linha da contestação de questão em `docs/lgpd.md` (linha 65) passou a declarar a leitura na ficha de "Atenção na turma": só o professor, só nas disciplinas dele naquela turma, sem a justificativa e sem quem decidiu, com `no-store`. Conferi isso no código:
- Sem justificativa e sem quem decidiu: o repository não seleciona nenhum dos dois (`atencao.repository.ts:42`, `:217`), e o DTO montado em `ficha.service.ts:91` também não os traz.
- `no-store`: está nas duas rotas, em `atencao.controller.ts:20` e `:27`.
- Escopo pelas disciplinas: vem de `disciplinasDaProfessora`, em `ficha.service.ts:136`.

O documento descreve o que o código faz.

Autorização por objeto: ok. O `.limit(MAXIMO_DE_CONTESTACOES_NA_FICHA + 1)` (`atencao.repository.ts:231`) não muda o filtro: escola, ano letivo, aluno e aplicações já autorizadas continuam no `where`. "Não encontrado" segue o mesmo caminho (`NAO_ENCONTRADO`, em `ficha.service.ts:137-141`).

Logs: limpos. Nenhum log novo. O `logger` do drizzle no teste da transação só guarda as consultas numa lista em memória, e o pool desse teste tem callback de erro vazio.

Auditoria: presente onde a regra pede. A ficha é leitura do professor da turma, caso em que a regra 20, item 10, não exige auditoria, e este diff não criou ação que exija.

Envio externo: nenhum.

Seed/fixture: sintético ("Aluna Sintética Com Motivo", "Aluno Sintético Sem Motivo", "Justificativa sintética da recusa").

Bloqueantes: nenhum.

Recomendações:
- O teste novo, "contestar não muda os motivos nem põe o aluno em Precisa de atenção" (`ficha.int.test.ts`, por volta da linha 531), também protege a regra 70, item 4d, e a D88: contestar não gera sinal sobre o aluno. Vale citar esse teste na linha "Checagem" da D88 ou da regra, quando alguém mexer nelas.
- Foi removido o `expect` da ficha vazia na turma nova (por volta da linha 582 de `ficha.int.test.ts`). A garantia não se perdeu, porque o caso continua conferindo que a contestação da turma antiga não aparece na nova depois da aprovação. Na retro, vale confirmar que o estado "turma nova sem contestação nenhuma" está coberto em outro caso.

## conformidade-reviewer · 2ª rodada · APROVADO · 2026-12-05 03:11:52 · `tasks/prd-atencao-na-turma/6_task.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum nesta rodada. O diff só lê contestações e os gabaritos corrigidos, e nada passa a gravar nota, correção ou lote. Todos com autor humano? Sim, porque nenhum caminho novo foi aberto.
Decisão autônoma sobre aluno: ausente. O caso novo em `apps/api/src/atividade/atencao/ficha.int.test.ts` ("contestar não muda os motivos nem põe o aluno em Precisa de atenção") prova que a contestação aberta, a recusada e a aceita à espera não mudam os motivos nem a lista de `/atencao`. Ou seja, contestar não vira sinal nem consequência sobre o aluno.
Aprovação registrada: ok. O diff não traz saída de IA nova, e a recusa continua com justificativa pela rota humana `/recusar`.
Supervisão do tutor: ok. O diff não toca no tutor.
Autonomia declarada e visível: sim. Nada mudou na governança.
Bloqueantes: nenhum. A rodada anterior não exigiu correção, e o que o diff muda está conferido:
- `apps/api/src/atividade/atencao/atencao.repository.ts:231`: a consulta passou a ler no máximo 701 contestações. O corte para 700 continua em `ficha.service.ts:105`, e o aviso de lista cortada (`truncada`) em `ficha.service.ts:110`. Não muda nenhum resultado que o professor recebe, e as duas mutações registradas na tarefa provam o limite.
- O caso da transação agora roda com uma conexão só e semeia uma contestação. Ele prova que a contestação e a correção do gabarito são lidas dentro da mesma leitura consistente.
- Na `docs/lgpd.md`, a linha nova diz que o professor lê a contestação na ficha só nas disciplinas dele naquela turma, sem a justificativa, sem quem decidiu e sem cache (`no-store`). Bate com a regra 70 item 7: o professor vê fato de aprendizagem, sem nada que amplie a vigilância sobre o aluno.
Recomendações:
- O item do TODO sobre o plano da consulta de acertos com estatística velha ainda não tem dono com data. Isso é da `infra-guardian` e da retro, não desta regra, e não bloqueia.

## infra-guardian · 2ª rodada · APROVADO · 2026-12-05 03:11:55 · `tasks/prd-atencao-na-turma/6_task.md`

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

A 1ª rodada não exigiu correção, então não havia correção a conferir. Auditei o diff da 2ª rodada (`aefbf71a..87ed4369`) e o `docs/lgpd.md` com `--word-diff`.

- **Teto das contestações:** a consulta de `contestacoes` agora lê no máximo 701 linhas (`.limit(MAXIMO_DE_CONTESTACOES_NA_FICHA + 1)`, em `apps/api/src/atividade/atencao/atencao.repository.ts:231`). Antes não havia limite. O corte não muda o `truncada`: `contestacoesDaFicha` (`apps/api/src/atividade/atencao/ficha.service.ts:80-93`) não descarta nenhuma linha lida, porque os ids vêm das mesmas aplicações, e `comTetos` (`ficha.service.ts:101-111`) corta em 700 e marca o excedente. O teste no repository confere as 701 linhas, e as duas mutações (sem limite e limite exato) têm teste que falha.
- **Transação:** o caso da transação agora roda com um pool de uma conexão só. Uma consulta de contestação ou de correção do gabarito que saísse do `repeatable read read only` ficaria travada, e o pedido cairia. O caso também confere que cada uma dessas duas consultas roda uma única vez. O pool é fechado no `finally`, e nenhum teste chama provedor.
- **Teste de que contestar não muda a atenção:** com a contestação aberta, recusada e aceita à espera, a ficha e o `/atencao` continuam iguais. O caso é só leitura e não cria corrida nova.
- **`docs/lgpd.md`:** só mudou texto (o alcance da leitura na ficha, com `no-store`). Não entrou campo, tabela nem migration.

Recomendações:
- O item do `TODO.md` sobre a consulta `AtencaoRepository.acertos` continua sem dono com data: com estatística velha ela leva cerca de 900 ms, contra o `statement_timeout` de 2 s. Antes do piloto, uma tarefa precisa conferir o plano com `EXPLAIN` ou ajustar `autovacuum_analyze_scale_factor` em `correcao` e `entrega` (isso pede migration). Não deve esperar que alguém mude a consulta. Vale levar à retro.

## revisor-geral · 2ª rodada · APROVADO · 2026-12-05 03:12:10 · `tasks/prd-atencao-na-turma/6_task.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok
Portão local: carimbo válido (typecheck, lint, segredo, dependências, unidade, alvo)
Bloqueantes: nenhum

Recomendações:
- `apps/api/src/atividade/atencao/atencao.repository.ts:231`: o `.limit(701)` só dá o `truncada` certo porque `contestacoesDaFicha` (`apps/api/src/atividade/atencao/ficha.service.ts:82-85`) não descarta nenhuma linha depois do corte, e hoje não descarta, porque a consulta já se limita às aplicações da ficha. Se um filtro novo entrar nesse `flatMap` mais tarde, a ficha pode deixar de marcar `truncada`. Vale escrever isso no JSDoc de `contestacoes`.
- `apps/api/src/atividade/atencao/ficha.int.test.ts:579`: saiu a asserção de que a ficha da turma nova vem sem contestação antes da atividade nova. O caso continua provando a regra pelo `toEqual` exato da linha 586. A troca fica só registrada.
- `TODO.md`: o item sobre o plano da consulta `acertos` quando as estatísticas do banco estão velhas segue sem dono nem data, como o próprio texto diz. Leve-o à retro ou à próxima tarefa da atencao-na-turma, como pediu o `infra-guardian`.

O que conferi no diff desde a 1ª rodada:
- O teto de 701 contestações na consulta já consta na `techspec.md` §4 e no `cenarios.md`, e não só no `6_task.md`. As duas mutações dele estão declaradas.
- O caso da transação semeia uma contestação e roda numa conexão só. Assim ele prova que as consultas das contestações e das correções do gabarito não saem da transação, e as duas mutações dessa leitura estão declaradas.
- O caso "contestar não muda os motivos" prova, com a contestação aberta, a recusada e a aceita à espera, que a lista de "Precisa de atenção" e os motivos da ficha não mudam.
- A linha nova da `docs/lgpd.md` sobre a contestação lida na ficha diz o mesmo que a ficha entrega: sem a justificativa, sem quem decidiu e com `no-store`.
- Desde `87ed4369`, só mudaram arquivos que o hook escreve.

## test-engineer · 2ª rodada · APROVADO · 2026-12-05 03:12:28 · `tasks/prd-atencao-na-turma/6_task.md`

VEREDITO: APROVADO

Cenários exigidos (2ª rodada: só o diff desde a 1ª e o que ele afeta):
- A consulta das contestações lê no máximo uma a mais que o teto, 701.
- As contestações e as correções do gabarito são lidas dentro da transação repeatable read.
- Contestar não muda os motivos nem põe o aluno em "Precisa de atenção". Vale para a contestação aberta, a recusada e a aceita à espera.
- O caso do aluno que mudou de turma continua provando que a contestação da turma antiga não aparece na nova.
- As linhas novas do código de produção têm bloco de mutação.

Cobertos:
- **Teto de 701 no repository:** `apps/api/src/atividade/atencao/ficha.int.test.ts:790-795` semeia 702 contestações e chama o repository direto, esperando 701 linhas. Os dois blocos novos cobrem o `.limit(MAXIMO_DE_CONTESTACOES_NA_FICHA + 1)` de `atencao.repository.ts:231`:
  - tirar o limite derruba `toHaveLength(701)`;
  - trocar por `MAXIMO_DE_CONTESTACOES_NA_FICHA` derruba `truncada`.

  Cada bloco cai pelo motivo certo, porque o cenário chega à cláusula.
- **Leitura dentro da transação:** `ficha.int.test.ts:909-929` semeia uma contestação e roda o serviço num pool de uma conexão só. Uma consulta feita fora da transação teria de esperar a conexão que a transação segura, e cairia em 1 s. Isso não depende de a máquina estar folgada. Os dois blocos novos de `ficha.service.ts` caem nesse caso: as correções do gabarito lidas por `this.banco` e as contestações lidas por um repository fora da transação. O teste também confere que cada tabela é consultada uma vez e que a ficha traz o resultado (`contestacoes: [{ questao: 1, situacao: 'aberta' }]`), e não só que o código rodou.
- **Contestar não mexe nos motivos:** `ficha.int.test.ts:531-553`. Um aluno está abaixo da metade e o outro na metade exata. O teste confere que as situações chegaram mesmo a `['aceita_esperando', 'recusada']` e só então compara `/atencao` e os motivos das duas fichas com a leitura de antes. Não há cláusula de produção nova a mutar aqui: é um teste de regressão, e a asserção é sobre o resultado.
- **Aluno que mudou de turma:** a remoção da asserção intermediária em `ficha.int.test.ts:582` (ficha da turma nova sem aplicação) não deixa o caso sem prova. Sem aplicação não há consulta, e a asserção final, na linha 586, já com aplicação na turma nova, continua provando que a contestação da turma antiga não aparece.
- **Mutações:** o documento diz "faltando: 0 linhas" com 46 blocos, e as linhas novas de `apps/*/src` têm bloco.
- **Execução:** rodei `npx vitest run --project integracao apps/api/src/atividade/atencao/ficha.int.test.ts` e os 38 testes passaram, em 12,5 s.
- **Proibidos:** não há `.skip`, teste comentado, mock que esconda a regra nem chamada a provedor de IA.

Bloqueantes: nenhum.

Recomendações:
- O caso novo ("contestar não muda os motivos…") e a leitura limitada a 701 estão no texto do `cenarios.md` §1, mas não na tabela "Testes que provam a regra" de `tasks/prd-atencao-na-turma/6_task.md`. Vale uma linha para cada um, citando o caso pelo nome, para a validação achar sem ler o parágrafo.
- O item do `TODO.md` sobre o plano da consulta do acerto com estatística velha continua sem dono com data. Como o `revisor-geral` já apontou, vale levar à retro.
