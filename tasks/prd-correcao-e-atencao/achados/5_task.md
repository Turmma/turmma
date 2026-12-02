# Achados das revisões — `tasks/prd-correcao-e-atencao/5_task.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## tenancy-guardian · 1ª rodada · APROVADO · 2026-12-02 02:14:01 · `tasks/prd-correcao-e-atencao/5_task.md`

VEREDITO: APROVADO

**Tabelas verificadas:** nenhuma tabela nova nem migration nesta tarefa. A tarefa lê ou escreve em `entrega`, `correcao`, `gabarito_corrigido`, `usuario` e `atividade_aplicada`. Todas filtram por `escolaId`, e as que variam por ano também por `anoLetivoId`. Os ids são UUID: `substituiu` é validado com `z.uuid()` em `packages/core/src/auditoria/acoes.ts:908`.

**Queries verificadas:**
- `CorrecaoRepository.loteSubstituido` (`apps/api/src/atividade/correcao/correcao.repository.ts:252`): usa `#escopo()` (escola e ano do contexto), o id do lote e o id da aplicação.
- `CorrecaoRepository.substituir` (`correcao.repository.ts:264`): usa `#escopo()`, o id do lote, o id da aplicação e `estado = 'aprovada'`.
- `CorrecaoRepository.correcoesDoLote` (`correcao.repository.ts:198`), já existia e agora também roda sobre o lote substituído: filtra por escola e ano do contexto.
- `GabaritoRepository.registrosDaAplicacao` (`packages/core/src/atividade/gabarito.repository.ts`): o filtro continua com a escola e o ano do contexto. O `leftJoin` novo em `usuario` liga pela escola e pelo id do autor.

Nenhum endpoint novo. Nada lê `escolaId` do corpo nem da query. O `substituiId` vem do lote que a professora alcança por `lote()` (escopo e vínculo da professora). Não aparece `@Unscoped()` novo. Esta tarefa não toca a camada rede. O `GET …/correcao` agora mostra os nomes dos alunos que mudaram de acerto, mas só para a professora do lote e só da escola dela. O registro da validação guarda só a contagem.

**Teste de isolamento:** presente e efetivo.
- `substituicao.int.test.ts:239`: a professora da escola B tenta aprovar o recorrigido da escola A, recebe `NAO_ENCONTRADO` (404, o mesmo de um id que não existe), e o teste confere no banco que os estados não mudaram.
- `substituicao.int.test.ts:436`: chama `substituir` e `loteSubstituido` com ids reais da escola A, no contexto da escola B e com outro ano letivo. Se o `#escopo()` sair, as duas funções acham o lote, `substituir` devolve `true` e o teste quebra. Os blocos de mutação da tarefa aplicam exatamente essa remoção a esses casos.

**Bloqueantes:** nenhum.

**Recomendações:**
- Em `packages/core/src/atividade/gabarito.repository.ts`, o filtro de escola no `leftJoin` de `usuario` não tem teste que o distinga da junção sem ele. A tarefa documenta o motivo: o gatilho `exigir_equipe_da_escola` já garante isso na gravação. Fica registrado para a retro: se esse gatilho mudar um dia, o filtro passa a ser a única defesa.
- `loteSubstituido` e `substituir` não conferem o vínculo da professora. Hoje está correto, porque só `aprovarLote` e `#recorrecao` as chamam, depois de `lote()`, e a guarda `quemUsa(/correcoes\.substituir\(/)` cobre apenas `substituir`. Vale estender a mesma guarda a `loteSubstituido`, para que nenhum outro chamador apareça sem o alcance da professora.

## revisor-geral · 1ª rodada · REPROVADO · 2026-12-02 02:14:50 · `tasks/prd-correcao-e-atencao/5_task.md`

VEREDITO: REPROVADO
Escopo: respeitado
Aderência à Tech Spec: ok. As duas divergências estão na `techspec.md` (§4, parágrafo "A `recorrecao` (5.0)"; §7c, linha "Migration e volta") e no `cenarios.md` §1, e não só no `5_task.md`.
Portão local: carimbo válido
Bloqueantes:

- `docs/runbook.md:1368-1751`: a edição do runbook quebrou o arquivo. O `HEAD` tem 2340 linhas e a árvore tem 2724; das 384 linhas acrescentadas, cerca de 340 repetem seções que já existiam.
  - **Seções repetidas.** Depois da seção nova, estas seis aparecem de novo, inteiras: "pedidos de conta da escola pendentes" (1075 e 1416), "chave da turma" (1109 e 1450), "F4" (1149 e 1490), "classificacao-bncc 2.0" (1245 e 1586), "classificacao-bncc 10.0" (1295 e 1636) e "5.0 (a IA no worker)" (1317 e 1658).
  - **Fim da seção nova trocado.** A primeira cópia da seção da 5.0 (1368) termina com o fim da seção "eliminação agendada". Os parágrafos "Na volta para a versão nova", "Não faça" e "Depois" falam de `eliminacao_agendada_em` e de pedido `agendado`. O roll-forward, o "Não faça" e o "Depois" da 5.0 ficaram de fora.
  - **Segunda cópia velha e contraditória.** A segunda cópia da seção (1709) descreve três passos e diz "(1) rejeita o recorrigido que ainda espera a aprovação". Isso contradiz o próprio SQL, a §7c da Tech Spec e a divergência registrada na tarefa, que deixam o pendente fora do bloco.
  - **Conferência errada.** A frase "`… estado = 'aprovada' and substitui_id is not null` deve dar 0" falha numa cadeia A→B→C. O bloco rejeita C e devolve B a `aprovada`, e B continua com `substitui_id = A`, então a contagem dá 1. A pessoa de plantão leria isso como falha da volta. O caso do teste não pega o erro: ele lê só o primeiro bloco `sql`, e o texto em volta não é provado.
  - **Correção exigida.** Restaure as seções 1043–1367 e 1752 em diante como estão no `HEAD`. Insira uma única seção "Voltar o código depois da correcao-e-atencao 5.0" no lugar da 1368, com o texto de dois passos e com os parágrafos "Na subida da versão nova", "Na volta para a versão nova", "Não faça" e "Depois" da própria 5.0. Corrija a conferência da cadeia: a frase "deve dar 0" precisa excluir o anterior devolvido, ou contar só o recorrigido que o bloco rejeitou, pela justificativa fixa. Depois confira com `grep -n '^## ' docs/runbook.md | sort -k2 | uniq -f1 -d`, que deve sair vazio. Como a árvore muda, o carimbo do portão local precisa ser refeito.

Recomendações:

- `apps/api/src/atividade/correcao/correcao.service.ts:183` e `:194`: as duas `InvariantException` ficam no caminho do `GET …/correcao`. Se surgir um dado inconsistente, a professora perde a tela inteira da correção (erro 500), e não só a `recorrecao`. O argumento da FK cobre o primeiro caso. O segundo depende de toda correção gravar linha mesmo quando volta à alternativa de antes. Vale um comentário curto apontando o teste da 4.0 que garante isso.
- `apps/api/src/atividade/correcao/correcao.service.ts:164`: o objeto `recorrecao` do `apresentado`, todo numa linha só com dois spreads aninhados, é difícil de ler. Uma função pequena, `recorrecaoApresentada(recorrecao)`, ao lado de `loteApresentado` em `lote.ts`, deixaria visível a regra de que só a contagem vai para o registro.
- `apps/api/src/atividade/correcao/recorrecao.int.test.ts:680-682`: `comAutor` só existe para ser usado por `daAplicacao`. Juntar os dois em uma função só deixa o teste mais claro.

## conformidade-reviewer · 1ª rodada · REPROVADO · 2026-12-02 02:14:53 · `tasks/prd-correcao-e-atencao/5_task.md`

**VEREDITO: REPROVADO**

O código da 5.0 cumpre a regra 70. O que reprova é o `docs/runbook.md`: a edição duplicou cerca de 340 linhas, e as duas cópias da seção nova se contradizem. A segunda cópia manda rejeitar sem uma pessoa, o que a regra proíbe.

- **Caminhos de escrita em Nota:** a tarefa não grava `Nota`. As duas escritas novas ficam dentro de `aprovarLote` (`correcao.service.ts:629`), na mesma transação, depois de `saveValidacao`: o `substituir` e a aprovação do recorrigido. Só o professor chama essa rota, e um teste garante que só o service chama `substituir` (`correcao.int.test.ts:430`). Todos com autor humano? **sim**.
- **Decisão autônoma sobre aluno:** ausente. O lote recorrigido nasce pendente. O aprovado só é trocado quando o professor aprova o novo, e ninguém decide aprovação, reprovação ou encaminhamento do aluno.
- **Aprovação registrada:** ok. O recorrigido ganha um registro de validação próprio. Os destaques não passam do lote antigo para o novo nem para o lote recalculado, e há teste para os dois casos. A auditoria `lote.aprovado` leva `substituiu` (`acoes.ts:908`, `strictObject`). O registro da validação guarda só a contagem de quem mudou. A exceção do tutor (D47) não aparece neste fluxo.
- **Supervisão do tutor:** a tarefa não mexe no tutor.
- **Autonomia declarada e visível:** sim, sem mudança nesta tarefa.
- **Vigilância e D55:** nada de inferência emocional. "Quem mudou" é número de acertos em objetiva, nada de discursiva ou redação, e nenhum campo de nota ou conceito. O nome de quem corrigiu o gabarito é autoria de um ato, não métrica sobre o professor (item 8).

**Bloqueantes**

1. **`docs/runbook.md:1368-1750`: o bloco inserido está corrompido.**
   - **Seção nova duas vezes:** "Voltar o código depois da correcao-e-atencao 5.0" aparece em `:1368` e de novo em `:1709`, com textos diferentes.
   - **Seções antigas repetidas:** as linhas `:1416-1708` repetem seis seções antigas ("pedidos de conta", "chave da turma", "F4", "classificacao-bncc 2.0 e 10.0", "5.0 (a IA no worker)"), que já existem em `:1075-1366`.
   - **Texto alheio na primeira cópia:** o "Na volta para a versão nova", o "Não faça" e o "Depois" da primeira cópia (`:1403-1414`) são os da seção de eliminação agendada. A seção da 5.0 fica sem as instruções dela.
   - **A segunda cópia contradiz o SQL e a regra 70, item 3.** Em `:1735-1736` ela diz que o passo 1 "rejeita o recorrigido que ainda espera a aprovação". Seria uma rejeição sem pessoa. O próprio bloco não faz isso, e o teste prova que o pendente fica pendente (`substituicao.int.test.ts:508`).
   - **A conferência da segunda cópia falha sempre.** Em `:1741`, a consulta `estado = 'pendente' and substitui_id is not null` "deve dar 0", mas nunca dá, porque o bloco não toca o pendente. Quem estiver de plantão seria levado a rejeitar os pendentes à mão, com o nome do professor que não decidiu.
   - **O teste não pega o problema:** a regex de `substituicao.int.test.ts:486` lê só a primeira cópia, e o SQL das duas é igual.
   - **Correção exigida:** voltar o runbook ao da HEAD mais uma única seção da 5.0, inserida entre a "5.0 (a IA no worker)" e a "camada-ia 1.0". Ela deve ter:
     - o texto da primeira cópia (o pendente não é tocado; o bloco rejeita o recorrigido aprovado e devolve a `aprovada` o anterior);
     - a conferência `estado = 'aprovada' and substitui_id is not null` dá 0;
     - "Na subida da versão nova", "Na volta para a versão nova", "Não faça" e "Depois", tirados da segunda cópia e acertados para a numeração de dois passos.
     
     Um teste deve falhar se o marcador `-- volta-da-correcao-e-atencao-5.0` aparecer mais de uma vez, ou se um título `## ` se repetir no runbook.

**Recomendações**

- **Bloco de volta sem rastro de quem desfez.** O bloco grava `rejeitada` mantendo `decidida_por`/`decidida_em` de quem aprovou e não grava nenhuma auditoria. A trilha passa a mostrar, como autor da rejeição, um professor que não rejeitou nada. O dado do aluno muda (de 5 para 4 acertos) sem registro de quem o fez. A pergunta "quem aprovou o que vale" continua respondida pela validação original do anterior, por isso não bloqueia. Vale uma linha de auditoria de sistema para a volta, ou ao menos os ids dos lotes no "Depois", e a tela que mostra lote rejeitado não deve exibir o `decidida_por` como autor da rejeição quando a justificativa for a fixa do bloco.
- **Comentário de `loteSubstituido` (`correcao.repository.ts:471`).** Ele não filtra por estado de propósito, porque o `GET` do lote já aprovado lê o `substituida`. Vale dizer isso no comentário, para ninguém "consertar" depois.

Arquivos relevantes:
- `docs/runbook.md`
- `apps/api/src/atividade/correcao/correcao.service.ts`
- `apps/api/src/atividade/correcao/correcao.repository.ts`
- `apps/api/src/atividade/correcao/substituicao.int.test.ts`

## infra-guardian · 1ª rodada · REPROVADO · 2026-12-02 02:14:55 · `tasks/prd-correcao-e-atencao/5_task.md`

VEREDITO: REPROVADO
Caminho quente tocado: nenhum (a aprovação do lote é feita pelo professor; o `registrosDaAplicacao` também é usado pelo `encerrar`, e ganhou uma junção por chave em `usuario`)
Rate limit: ok (nenhuma rota nova)
Fila e prioridade: ok (nada novo vai para a fila; o trabalho no request fica limitado ao tamanho da turma)
Concorrência: protegida. O `lockLote` trava a aplicação em `key share` e depois o lote em `for update`. O `substituir` tem `where estado = 'aprovada'` e roda antes do `aprovar`, com o índice `entrega_um_aprovado_por_aplicacao` como segunda barreira. Há teste para dois cliques ao mesmo tempo (`substituicao.int.test.ts:200`).
Índice e paginação: ok. `loteSubstituido` e `substituir` buscam pela chave da `entrega`. `correcoesDoLote` usa `correcao_uma_por_aluno_no_lote (escola_id, entrega_id, aluno_id)`. A lista de quem mudou é do tamanho da turma.
Degradação de IA: não se aplica
Migration: não se aplica (não há migration)
Métrica e alerta: ok (a rota já existia, não há alerta novo)

Bloqueantes:

1. **`docs/runbook.md:1368-1751`: o runbook ficou corrompido.** A edição acrescentou 384 linhas (o diff contra o HEAD não remove nenhuma), e o resultado é este:
   - **Seção duplicada no meio.** As linhas 1416 a 1707 repetem as linhas 1075 a 1366. São as seções "pedidos de conta da escola", "chave da turma", "F4", "classificacao-bncc 2.0 e 10.0" e "5.0 (a IA no worker)", todas duas vezes.
   - **A primeira seção "Voltar o código depois da correcao-e-atencao 5.0" (linha 1368) termina com o texto de outra seção.** As linhas 1404 a 1413 trazem os parágrafos "Na volta para a versão nova", "Não faça" e "Depois" da eliminação agendada (`eliminacao_agendada_em`, `titular.eliminar`, "pedidos `agendado`"). Quem estiver fazendo a volta lê o procedimento errado.
   - **A segunda seção com o mesmo título (linha 1709) contradiz o SQL.** O texto fala em três passos e diz que o passo (1) "rejeita o recorrigido que ainda espera a aprovação". A conferência manda `estado = 'pendente' and substitui_id is not null` dar 0. O bloco de SQL, porém, tem só dois `update` e não toca o pendente. A Tech Spec §7c e a própria tarefa dizem que o bloco não toca o pendente, porque o banco exige `decidida_por`.
   - **O teste não pega nada disso.** O regex de `substituicao.int.test.ts:486` pega só o primeiro bloco `volta-da-correcao-e-atencao-5.0`, e os dois blocos são iguais. O teste passa com o documento errado.

   **Correção exigida:**
   - Apagar a duplicata, deixando uma única seção da correcao-e-atencao 5.0 com o texto da primeira versão: dois passos, o pendente não é tocado.
   - Tirar dela os parágrafos da eliminação agendada e pôr no lugar os parágrafos certos dela: subida com `CONFLITO` na marca, roll-forward, "Não faça", "Depois".
   - Fazer o teste falhar se o marcador `-- volta-da-correcao-e-atencao-5.0` aparecer mais de uma vez no runbook.
   - Conferir que `git diff docs/runbook.md` traz só a seção nova.

2. **`docs/runbook.md:1401-1402` (e a cópia em 1734-1735): a conferência que vem depois do bloco está errada quando há duas recorreções seguidas.** Exemplo: C substitui B, que substitui A. O bloco rejeita C e devolve B a `aprovada`, e B continua com `substitui_id` apontando para A. A consulta `estado = 'aprovada' and substitui_id is not null` então não dá 0, e quem está fazendo a volta conclui que o bloco falhou.

   **Correção exigida:**
   - Trocar a conferência por uma que só dê 0 quando o bloco deu certo. Exemplos: `aprovada` cujo `substitui_id` aponta para um anterior que ainda está `substituida` e que tem outro substituto rejeitado com a frase fixa; ou "nenhuma aplicação sem lote `aprovada` que tenha lote `substituida`".
   - Acrescentar ao caso "voltar o código depois da 5.0" a cadeia de duas recorreções, conferindo B `aprovada`, A `substituida` e C `rejeitada`.

Recomendações:
- `correcao.service.ts:176-187`: com `substitui_id`, cada `GET …/correcao` e cada aprovação fazem duas leituras a mais (o lote substituído e as correções dele), e a aprovação as faz dentro da transação com o lote travado. Hoje o custo é desprezível porque a lista tem o tamanho de uma turma. Registrar no `EXPLAIN` do caso, se a tela da 10.0 passar a ler isso em polling.
- `gabarito.repository.ts:35`: a junção nova com `usuario` também roda no `encerrar` (`encerramento.ts:123`), que não usa o nome. Se o `encerrar` entrar no cenário de carga, considerar uma variante sem o autor.

Arquivos:
- docs/runbook.md
- apps/api/src/atividade/correcao/substituicao.int.test.ts
- apps/api/src/atividade/correcao/correcao.service.ts
- packages/core/src/atividade/gabarito.repository.ts

## privacy-guardian · 1ª rodada · REPROVADO · 2026-12-02 02:15:00 · `tasks/prd-correcao-e-atencao/5_task.md`

VEREDITO: REPROVADO

O código está correto para a regra 20. A reprovação vem só do `docs/runbook.md`: o entregável 5.3 entrou duplicado e com duas versões que se contradizem.

**Campos pessoais tocados:**
- Nome do aluno e acertos antes e agora, em `recorrecao.alunosQueMudaram`, só no `GET …/correcao`.
- Nome de quem corrigiu o gabarito e a hora (`corrigidoPor`, `corrigidoEm`), que o `registrosDaAplicacao` agora traz pelo `leftJoin` em `usuario`.
- No registro da validação entram só as questões, o id do lote substituído e quantos alunos mudaram (`mudaram`). Na auditoria `lote.aprovado` entra só o id `substituiu`.

**Fora da tabela de dados do `docs/lgpd.md`:** nenhum.
- `docs/lgpd.md:102` já prevê no registro da validação as questões, o lote substituído e "quantos alunos mudaram, nunca quem". O `recorrecaoApresentadaSchema`, estrito, recusa a lista por aluno.
- `docs/lgpd.md:101` cobre o autor da correção do gabarito.

**Autorização por objeto:** ok.
- `GET …/correcao` (`correcao.ler`) é `turma_vinculada` só para o professor; coordenação e rede estão em `nunca` (`packages/shared/src/permissao/matriz.ts:289,340,391,442`).
- O `substituiId` vem do lote que já foi achado no alcance da professora.
- `loteSubstituido`, `substituir` (`correcao.repository.ts:252-271`) e `correcoesDoLote` filtram por escola, ano e aplicação a partir do contexto.
- Professora de outra escola recebe `NAO_ENCONTRADO`. O caso com todo id da escola A lido no contexto da escola B está em `substituicao.int.test.ts:239,436`.

**Logs:** limpos. A tarefa não escreve nenhuma linha de log nova. O caso `substituicao.int.test.ts:471` confere o fluxo inteiro com nomes sintéticos.

**Auditoria:** presente. `lote.aprovado` ganha `substituiu`, só o id (`acoes.ts:908`). A validação do recorrigido é própria (D56). O GET não tem leitura por coordenação ou rede, então não pede auditoria de leitura.

**Envio externo:** nenhum.

**Seed/fixture:** sintético (Ana, Bia, Caio, Davi, "Sintética").

**Pergunta de fechamento:** o código responde. `leitura-do-titular.ts:418-424` já devolve o lote `substituida` como `substituida_por_nova_correcao`, com os acertos. A recorreção não cria dado novo por aluno fora do que já está na `correcao`.

**Bloqueantes:**

1. **`docs/runbook.md:1403-1414`.** A seção nova "Voltar o código depois da correcao-e-atencao 5.0" termina com um trecho de outra seção, a volta da eliminação do titular. O mesmo texto está na linha 1064: "a guarda, a renovação, o login e o seletor…", "`eliminar_em` não se move", "Não faça: gravar `eliminacao_agendada_em` à mão". Quem estiver de plantão vai ler instruções de eliminação dentro do rollback da correção.

2. **`docs/runbook.md:1416-1708`.** A edição colou de novo, sem mudar nada, as linhas 1075-1367: as voltas de reivindicação de conta, chave da turma, F4, classificacao-bncc 2.0 e 10.0, e 5.0 da IA no worker. Conferi com `diff` e são iguais. Ficam duas cópias de procedimentos, inclusive o de pedido do titular, que vão divergir na próxima edição.

3. **`docs/runbook.md:1709-1750`.** Há uma segunda seção "correcao-e-atencao 5.0" que contradiz a primeira e o SQL.
   - O passo "(1) rejeita o recorrigido que ainda espera a aprovação" não existe no bloco. A Tech Spec §7c e o caso `substituicao.int.test.ts:507` provam o contrário: o pendente fica.
   - A conferência "`estado = 'pendente' and substitui_id is not null` deve dar 0" é falsa depois desse bloco.
   - O teste lê só o primeiro bloco SQL que acha (`substituicao.int.test.ts:486`). A segunda cópia não tem prova nenhuma.

**Correção exigida:** deixar uma única seção 5.0 e apagar as cópias das linhas 1403-1414 e 1416-1708.
- Da primeira versão ficam a descrição dos dois passos (linhas 1394-1398) e a conferência por `aprovada and substitui_id is not null` (linhas 1400-1401).
- Da segunda ficam os parágrafos "Na subida da versão nova…" (`CONFLITO`; o índice de achados da 4.0 pede essa linha), "Na volta para a versão nova", "Não faça" e "Depois" (linhas 1743-1750).
- Conferir depois que `grep -c '^## Voltar o código depois da correcao-e-atencao 5.0' docs/runbook.md` dá 1 e que nenhum título `##` aparece duas vezes.

**Recomendações (não bloqueiam):**
- `docs/lgpd.md:101`: dizer na linha do gabarito corrigido que o nome do autor e a hora aparecem ao professor da turma na tela da correção. Hoje a linha fala só do arquivo do professor.
- `packages/core/src/atividade/gabarito.repository.ts:30`: o `encerramento.ts:123` agora recebe o nome do autor, que não usa. Um método separado, ou uma projeção sem `usuario`, tiraria o nome e o `join` do caminho do encerramento (minimização). O `infra-guardian` deve olhar o custo do `join`.

## test-engineer · 1ª rodada · REPROVADO · 2026-12-02 02:15:46 · `tasks/prd-correcao-e-atencao/5_task.md`

VEREDITO: REPROVADO

Cenários exigidos:
- Caminho feliz: aprovar o recorrigido troca o lote anterior por `substituida`, o novo fica `aprovada`, cada um com a sua validação, a auditoria leva `substituiu`, o aluno lê o novo e o desempenho conta a aplicação uma vez só.
- Casos de borda do domínio (nota alterada depois de lançada):
  - o lote que ele diz substituir não está aprovado;
  - duas correções antes de reaprovar, com aluno que muda e depois volta ao que era;
  - segundo recorrigido sobre um aprovado que já foi corrigido;
  - lote que nasceu no gabarito já corrigido;
  - questão devolvida à alternativa do aprovado;
  - autor da correção já eliminado;
  - destaques que não passam para o lote novo (aluno que entregou em branco).
- Permissão: a professora de outra escola não aprova nem troca.
- Isolamento: `substituir` e `loteSubstituido` com escola, ano e aplicação trocados.
- Concorrência: dois cliques em aprovar, em paralelo de verdade.
- Volta do código (runbook) e o que vai para o log.

Cobertos: cada linha da tabela da tarefa tem o seu caso, e conferi os nomes um a um contra `apps/api/src/atividade/correcao/substituicao.int.test.ts` e `lote.test.ts`. Os 18 casos passam (`npx vitest run --project integracao …/substituicao.int.test.ts`).
- **Mutações:** conferi a seção contra o `git diff`. Todo termo novo de `correcao.service.ts`, `correcao.repository.ts`, `lote.ts`, `gabarito.repository.ts` e `acoes.ts` tem bloco, e os quatro que ficaram sem bloco têm motivo que se sustenta. No caso do `eq(usuario.escolaId, …)`, o `usuario.id` é PK sozinho, então nenhum dado distingue a junção com o termo da junção sem ele.
- **Dois cliques:** as duas chamadas rodam em paralelo de verdade, com `WriteBlockTrigger`. Sem a trava do lote, o segundo esperaria na linha do anterior e responderia `CONFLITO` em vez de `ENTREGA_JA_DECIDIDA`, então o caso distingue.
- **Asserções:** olham o resultado (estados e contagens lidos do banco, diagnóstico pela rota do aluno). Não há `.skip`, nem mock de coisa nossa, nem chamada a provedor de IA.

Bloqueantes:
1. **O runbook ficou corrompido.** A tarefa acrescenta 384 linhas, quando a seção nova tem cerca de 45.
   - `docs/runbook.md:1384-1708` é uma cópia inteira de `1043-1367`: as seções de eliminação agendada, pedidos de conta, chave da turma, F4, classificacao-bncc 2.0 e 10.0, e "5.0 (a IA no worker)".
   - A seção "correcao-e-atencao 5.0" aparece duas vezes, nas linhas 1368 e 1709.
   - A primeira cópia termina com texto da seção de eliminação (`1403-1414`: "a marca continua na coluna…", `eliminacao_agendada_em`).
   - A segunda cópia descreve um bloco de três passos que rejeita o recorrigido pendente (`1735-1738`). Isso contradiz o SQL e a divergência registrada na tarefa.
   - A conferência da segunda cópia (`1741`) diz que pendente com `substitui_id` deve dar 0, o que é falso depois do bloco. A pessoa de plantão leria que o procedimento falhou.

   **Correção exigida:**
   - Apagar `1403-1708` e a segunda cópia do cabeçalho e do corpo da 5.0 (`1709-1742`).
   - Deixar uma única seção 5.0: o corpo da primeira cópia (`1368-1401`) seguido do final da segunda (`1743-1750`: a linha do `CONFLITO` na subida, o roll-forward, "Não faça" com "sem o passo 1", e "Depois").
2. **O caso do runbook não percebe bloco duplicado.** Em `substituicao.int.test.ts:484-489`, `blocoDoRunbook` usa `exec` e prova só a primeira ocorrência de `-- volta-da-correcao-e-atencao-5.0`. Com duas cópias, uma pode divergir sem que nada fique vermelho, e foi exatamente o que aconteceu com a prosa.

   **Correção exigida:** contar as ocorrências com `matchAll` e exigir exatamente uma antes de rodar o bloco.

Recomendações:
- **Mutação de ordem:** acrescentar um bloco que move `await this.#substituirOAprovado(correcoes, lote)` para depois de `correcoes.aprovar`, contra "o anterior passa a". Hoje a ordem do código só está provada por tabela: o caso "a ordem dos" prova o índice do banco, e a frase final dele ("Na ordem do código o mesmo par passa") só confere que o lote seguiu `pendente`.
- **`recorrecao` no lote já aprovado:** a Tech Spec §4 diz que o `GET` do lote aprovado continua trazendo `recorrecao`, lendo o lote `substituida`, mas nenhum caso confere `lerCorrecao(...).recorrecao` depois de aprovar. Hoje só o 500 de um `InvariantException` pegaria a falta.
- **Caso do log:** o caso "nenhuma linha de log" passaria com a captura vazia. Exigir `linhasDeLog.length > 0` antes do `not.toContain`.
- **Unidade de `alunosQueMudaram`:** acrescentar o aluno que está só no aprovado (aluno transferido) e conferir que ele não entra na lista.

## tenancy-guardian · 2ª rodada · APROVADO · 2026-12-02 02:55:28 · `tasks/prd-correcao-e-atencao/5_task.md`

VEREDITO: APROVADO

Tabelas verificadas: nenhuma nova. `entrega` (o `substitui_id` e o estado `substituida`) e `gabarito_corrigido` já foram auditadas na 1ª rodada e não mudaram nesta.

Queries verificadas:
- `CorrecaoRepository.loteSubstituido` (`apps/api/src/atividade/correcao/correcao.repository.ts:253`): o escopo continua vindo de `#escopo()` (escola e ano, a partir do contexto), mais o id e a aplicação. A única mudança é um comentário que explica por que a query não filtra por estado. Isso não tira escopo nenhum.
- `CorrecaoRepository.substituir` (`:265`): não mudou.
- `recorrecaoApresentada` (`lote.ts`): é uma função pura e não lê o banco. Grava só as questões, o `substitui` e a contagem, sem ids de aluno.
- `GET` do lote já aprovado: lê o lote `substituida` pelo mesmo `loteSubstituido`. Esse lote só é alcançado depois de `lote()`, que confere o vínculo da professora. A guarda `quemUsa` agora prova que só o service faz essa chamada (`correcao.int.test.ts:432`).
- Blocos SQL do runbook (a volta e a conferência): as junções e o `not exists` amarram `escola_id` entre `novo`, `anterior` e `c`. É uma rotina do operador e não um endpoint.

Teste de isolamento: presente e efetivo. Os casos da 1ª rodada (`substituicao.int.test.ts`: "a professora de outra escola não aprova" e "só alcançam o lote da aplicação pedida") não mudaram. Também ficou coberto o `quemUsa` de `loteSubstituido`, que eu tinha recomendado na 1ª rodada.

Correções exigidas na rodada anterior: nenhuma, porque ela não teve bloqueante. A recomendação de cobrir `loteSubstituido` na guarda `quemUsa` foi aplicada.

Bloqueantes: nenhum.

Recomendações:
- A linha nova de `quemUsa(/correcoes\.loteSubstituido\(/u)` e o comentário acima dela, em `apps/api/src/atividade/correcao/correcao.int.test.ts:431-432`, estão com indentação diferente das linhas vizinhas. É só cosmético.

## privacy-guardian · 2ª rodada · APROVADO · 2026-12-02 02:55:39 · `tasks/prd-correcao-e-atencao/5_task.md`

VEREDITO: APROVADO

Esta é a 2ª rodada. Auditei o diff de 7ec4d48 para 407e311 e o que ele afeta. A árvore de trabalho bate com 407e311 em todos os arquivos rastreados.

**Correção exigida na 1ª rodada (`docs/runbook.md`): feita.**
- `grep -c '^## Voltar o código depois da correcao-e-atencao 5.0'` dá 1, e nenhum título `##` aparece duas vezes. As cópias que estavam nas linhas 1403-1708 voltaram a ser como no HEAD.
- A seção que ficou (`docs/runbook.md:1368-1422`) traz os dois passos do bloco, as seções "Na subida da versão nova…" (com `CONFLITO`), "Na volta para a versão nova", "Não faça" e "Depois".
- A conferência por `aprovada and substitui_id is not null` foi trocada por uma contagem mais precisa, em `:1405-1413`. A troca está certa. A consulta antiga daria mais de 0 numa cadeia A→B→C, porque B volta a `aprovada` e ainda aponta para A. A nova está provada no caso "na cadeia A, B, C", que cobre os dois lados: mais de 0 antes do bloco e 0 depois.
- Um caso novo, "o runbook não repete", falha se um título `##` ou o marcador do bloco aparecer duas vezes. Com ele, uma cópia colada de novo não passa sem ninguém ver.

**Recomendação da 1ª rodada sobre `docs/lgpd.md`: aplicada.** A linha do gabarito corrigido (`docs/lgpd.md:101`) agora diz que o professor da turma vê o nome do autor e a hora, e que o registro da validação não guarda nenhum dos dois.

**O que mudou no código, do ponto de vista da regra 20:**
- `lote.ts:147`: o que vai para o registro da validação agora sai de uma função só, `recorrecaoApresentada`. Ela guarda as questões, o lote substituído e quantos alunos mudaram, nunca quem mudou nem os acertos. Um teste de unidade cobre isso, com mutações para o caso de alguém tentar pôr a lista de alunos no registro.
- `correcao.repository.ts:253`: `loteSubstituido` deixou de filtrar por estado, de propósito. O filtro de escola, de ano e de aplicação continua (`#escopo()` e `atividadeAplicadaId`). Só o service chama essa função, e só depois de `lote()`, que confere se a turma é da professora. Isso está travado pelo `quemUsa` em `correcao.int.test.ts:432`.
- O `GET` do lote já aprovado continua mostrando a lista de quem mudou, com nome e acertos, mas só para a professora da turma, que já passou pela checagem de `lote()`.
- No caso do log, entrou uma checagem de que alguma linha foi capturada. Antes, o teste de "nenhum nome no log" passaria mesmo sem log nenhum.

Campos pessoais tocados: nenhum campo novo. O que se lê é o nome do autor do gabarito corrigido (para o professor da turma), e o nome e os acertos de quem mudou (só na tela da professora da turma).
Fora da tabela de dados do docs/lgpd.md: nada.
Autorização por objeto: ok. O `loteSubstituido` só é alcançado depois de `lote()`, e o `quemUsa` garante isso.
Logs: limpos. Não há linha de log nova, e o caso do log agora prova que capturou alguma coisa.
Auditoria: presente (`lote.aprovado` com `substituiu`). O bloco SQL da volta não grava auditoria. Isso está dito no runbook, com o registro dos ids no `TODO.md`.
Envio externo: nenhum.
Seed/fixture: sintético.

Bloqueantes: nenhum.

Recomendações:
1. `tasks/prd-correcao-e-atencao/5_task.md`: a tabela de recomendações diz que dois itens vão para o `TODO.md` (a versão de `registrosDaAplicacao` sem o autor no `encerrar`, e a auditoria de sistema da volta). Nenhum dos dois está no `TODO.md` hoje (`grep 'correcao-e-atencao, 5.0' TODO.md` não acha nada). Precisam entrar antes do commit.
2. `docs/runbook.md:1400-1401`: sobrou uma linha em branco duplicada. É só aparência.
3. `docs/runbook.md:1422` (o "Depois") manda registrar os ids dos lotes no `TODO.md`, e o repositório é público. Ids de entrega não identificam ninguém sem acesso ao banco, então está dentro da regra. Ainda assim, vale dizer explicitamente no texto: nunca turma, escola por nome nem aluno.

## conformidade-reviewer · 2ª rodada · APROVADO · 2026-12-02 02:55:43 · `tasks/prd-correcao-e-atencao/5_task.md`

VEREDITO: APROVADO

A correção que exigi na 1ª rodada foi feita. Nesta rodada li só o diff entre as árvores `7ec4d480` e `407e311e` e o que ele afeta. Não consegui rodar os testes aqui: o vitest parou em `Failed to resolve entry for package "@educa/core"` porque o pacote não está compilado, e eu não compilo, porque não altero nada no repositório. O resultado abaixo vem da leitura do código e do SQL.

**Caminhos de escrita em Nota:** o diff não abre caminho novo. As duas escritas continuam dentro de `aprovarLote`: `substituir` e a aprovação do recorrigido. Todas têm autor humano? **sim**. O diff também passa a exigir que só o service chame `loteSubstituido` (`correcao.int.test.ts:432`).

**Decisão autônoma sobre aluno:** ausente.

**Aprovação registrada:** ok.
- Agora o runbook diz que o bloco não toca o recorrigido pendente e que é a professora quem o rejeita na tela. Isso segue a regra 70, item 3.
- O registro da validação continua guardando só as questões, o lote que substitui e quantos alunos mudaram. A montagem foi para `recorrecaoApresentada` (`lote.ts:186`), com teste de unidade.

**Supervisão do tutor:** a tarefa não mexe no tutor.

**Autonomia declarada e visível:** sim, sem mudança nesta tarefa.

**Conferência das correções exigidas**

1. **O runbook está limpo.**
   - Comparado à HEAD, `git diff HEAD -- docs/runbook.md` mostra uma única seção nova, `docs/runbook.md:1368-1421`, entre a "5.0 (a IA no worker)" e a "camada-ia 1.0".
   - Nenhum título `## ` se repete, e cada marcador aparece uma vez.
   - A seção tem o que pedi: o texto da primeira cópia, "Na subida da versão nova", "Na volta para a versão nova", "Não faça" e "Depois", com os ids dos lotes.
   - **A conferência não é a que pedi, e a de agora está mais certa.** Pedi `estado = 'aprovada' and substitui_id is not null` dá 0. Numa cadeia A→B→C, essa consulta conta o B depois do bloco, porque ele volta a `aprovada` e continua apontando para o A. A consulta escrita (`:1408-1414`) tira esse caso e mantém o objetivo: nenhum recorrigido aprovado fica valendo sobre um anterior `substituida`. Refiz o SQL à mão para a cadeia: o passo 1 rejeita só o C, e o passo 2 devolve só o B. O teste `substituicao.int.test.ts:540` prova isso: a contagem dá mais de 0 antes do bloco e 0 depois.
2. **O teste que trava a duplicação existe** (`substituicao.int.test.ts:507`). Ele falha se um título `## ` se repetir, ou se um dos dois marcadores aparecer mais de uma vez. `blocoDoRunbook` também falha com mais de uma cópia. As duas mutações no `5_task.md` cobrem esses casos.
3. **Recomendações da 1ª rodada:**
   - O comentário de `loteSubstituido` foi aplicado (`correcao.repository.ts:251`).
   - Os ids dos lotes entraram no "Depois".
   - A auditoria de sistema da volta foi para o `TODO.md` e a tarefa 10.0, como diz a tabela de recomendações do `5_task.md`.

**Bloqueantes:** nenhum.

**Recomendações**
- **`docs/runbook.md:1402`:** o passo "Antes de rodar o bloco, anote os ids" vem depois do bloco de SQL. Quem segue a seção de cima para baixo roda o bloco em "Antes de voltar" antes de ler esse passo. Não bloqueia, porque a frase fixa na justificativa ainda acha os lotes depois. Vale levar o `select` dos ids para "Antes de voltar", antes do bloco, e tirar a linha em branco dobrada em `:1400`.
- **`TODO.md`:** a tabela de recomendações do `5_task.md` manda para o `TODO.md` a auditoria de sistema da volta e a variante de `registrosDaAplicacao` sem a junção. O `TODO.md` não está no diff e nenhuma das duas linhas está lá. Precisam ser escritas antes do commit, senão a recomendação some.
- **`docs/lgpd.md:101`:** o professor da turma agora vê o nome e a hora de quem corrigiu o gabarito. Isso é autoria de um ato, não métrica sobre o professor, e não fere o item 8. Na 10.0, confira que a coordenação não recebe essa informação somada por professor.

Arquivos relevantes:
- docs/runbook.md
- apps/api/src/atividade/correcao/substituicao.int.test.ts
- apps/api/src/atividade/correcao/lote.ts
- apps/api/src/atividade/correcao/correcao.repository.ts
- tasks/prd-correcao-e-atencao/5_task.md

## infra-guardian · 2ª rodada · APROVADO · 2026-12-02 02:55:55 · `tasks/prd-correcao-e-atencao/5_task.md`

VEREDITO: APROVADO
Caminho quente tocado: nenhum (a aprovação e o `GET` do lote são ações da professora. O diff desta rodada só refatora `recorrecaoApresentada`, troca comentários, acrescenta testes e mexe em documentação)
Rate limit: ok (nada mudou nesta rodada)
Fila e prioridade: ok (não se aplica, a tarefa não cria job)
Concorrência: protegida (nada mudou desde a 1ª rodada, quando já estava protegida)
Índice e paginação: ok (o `EXPLAIN` das leituras a mais do `GET` ficou para a tarefa 10.0, como pedi)
Degradação de IA: não se aplica
Migration: não se aplica (a 5.0 não tem migration. A volta está em `docs/runbook.md:1368-1421`)
Métrica e alerta: ok (não há métrica nem alerta novo, e a seção do runbook é um procedimento)

Bloqueantes: nenhum.

As duas correções da 1ª rodada foram feitas:

1. **Runbook corrompido.** Feito.
   - `git diff HEAD -- docs/runbook.md` traz só a seção nova, com 55 linhas.
   - O marcador `-- volta-da-correcao-e-atencao-5.0` aparece uma vez no runbook.
   - O bloco tem dois passos e não toca o pendente.
   - Os parágrafos da eliminação agendada saíram. No lugar deles estão a subida com `CONFLITO`, o roll-forward, o "Não faça" e o "Depois".
   - O caso `substituicao.int.test.ts › o runbook não repete` falha se o bloco, o bloco da conferência ou qualquer título `## ` aparecer duas vezes.

2. **Conferência depois do bloco.** Feito. A contagem nova (`-- confere-a-volta-da-correcao-e-atencao-5.0`, linhas 1403-1411) só dá 0 quando o bloco deu certo. Conferi três cenários:
   - **Cadeia A→B:** B fica `rejeitada` e A volta a `aprovada`. Como A não tem `substitui_id`, a contagem não o pega.
   - **Cadeia A→B→C:** B volta a `aprovada` e continua apontando para A, que está `substituida`. A contagem o deixa de fora porque C está rejeitado com a frase fixa e `substitui_id = B`.
   - **Um D aprovado sobre um B que uma volta anterior já tinha devolvido:** o `not exists` procura um rejeitado com `substitui_id = D`, então o D continua contado até o bloco rodar. Não aparece 0 falso.

   O caso `› na cadeia A, B, C` usa o SQL do próprio runbook. Ele confere que a contagem dá mais de 0 antes do bloco e 0 depois, com B `aprovada`, A `substituida` e C `rejeitada`. Rodei o `describe('voltar o código depois da 5.0')` no ambiente de integração: 3 de 3 passaram.

Recomendações:
- `docs/runbook.md:1401`: o passo "Antes de rodar o bloco, anote os ids" está escrito depois do bloco, e quem copia de cima para baixo roda o bloco antes de anotar. Vale mover a consulta dos ids para o parágrafo "Antes de voltar" (linha 1379), antes do bloco.
- `docs/runbook.md:1399-1400`: há duas linhas em branco seguidas (só aparência).

## revisor-geral · 2ª rodada · APROVADO · 2026-12-02 02:56:19 · `tasks/prd-correcao-e-atencao/5_task.md`

**VEREDITO: APROVADO**

**Escopo:** respeitado. As mudanças desta rodada aplicam o que a ordem `.processo/ordens/5_task-r1.md` pediu e não puxam trabalho da 10.0.

**Aderência à Tech Spec:** ok. O `GET` do lote já aprovado continua trazendo a `recorrecao`, lida do lote `substituida`, como diz a seção 4. Agora isso está documentado no comentário de `loteSubstituido` e tem um caso de teste próprio.

**Portão local:** o carimbo vale para o código atual (typecheck, lint, segredo, dependências, unidade e alvo).

**Bloqueantes:** nenhum. As duas correções que exigi na 1ª rodada foram feitas.
- **O runbook voltou a ficar inteiro.** `git diff HEAD -- docs/runbook.md` traz só a seção nova "Voltar o código depois da correcao-e-atencao 5.0", uma vez, antes da seção da camada-ia 1.0. Ela tem os parágrafos pedidos: "Na subida", "Na volta", "Não faça" e "Depois", este agora com os ids dos lotes. O comando `grep -n '^## ' … | uniq -f1 -d` sai vazio. Também entrou um teste (`substituicao.int.test.ts`, "o runbook não repete") que impede a duplicação de voltar.
- **A conferência da cadeia A→B→C agora está certa.** A contagem em `docs/runbook.md` (o bloco `confere-a-volta-da-correcao-e-atencao-5.0`) deixa de fora o lote do meio que voltou a `aprovada`, porque o C dele foi rejeitado com a justificativa fixa. Refiz a conta: antes do bloco dá 1 (o C) e depois dá 0. O caso "na cadeia A, B, C" roda o próprio SQL do runbook nos dois momentos e confere os estados finais (A `substituida`, B `aprovada`, C `rejeitada`).
- **As recomendações da 1ª rodada também foram aplicadas:**
  - as duas `InvariantException` ganharam comentário (`correcao.service.ts:177` e `:189`);
  - `recorrecaoApresentada` foi para `lote.ts`, com teste de unidade e mutações;
  - `comAutor` e `daAplicacao` viraram uma função só em `recorrecao.int.test.ts:680`.

**Recomendações:**
1. **O bloco da volta não pode rodar duas vezes** (`docs/runbook.md`, primeiro `update` do bloco). Numa cadeia A→B→C, uma segunda execução rejeitaria também o B: ele está `aprovada` e o anterior dele, o A, continua `substituida`. Isso desfaria duas recorreções em vez de uma. Sugestão: acrescentar ao passo 1 o mesmo `not exists` da conferência (nenhum substituto rejeitado com a frase fixa). Assim o bloco passa a poder ser repetido sem estrago.
2. **Indentação errada em `correcao.int.test.ts:431-432`.** O comentário e o `expect` de `loteSubstituido` estão com 4 espaços, e as linhas em volta têm 6.
3. **Duas linhas em branco seguidas** em `docs/runbook.md`, antes de "Antes de rodar o bloco, anote os ids".
4. **Duas linhas prometidas para o `TODO.md` ainda não estão lá:** a auditoria de sistema da volta e a variante de `registrosDaAplicacao` sem a junção com `usuario`. As duas estão na tabela "Recomendações sem aplicar" de `5_task.md`. Se o registro não for feito por outra etapa do processo, elas se perdem.

## test-engineer · 2ª rodada · APROVADO · 2026-12-02 02:57:03 · `tasks/prd-correcao-e-atencao/5_task.md`

VEREDITO: APROVADO

As duas correções exigidas foram feitas, e as quatro recomendações que a ordem mandou aplicar também. Os testes passam: `substituicao.int.test.ts` com 21 de 21 e `lote.test.ts` com 27 de 27.

**Cenários exigidos:**
- **Caminho feliz:** o lote anterior passa a `substituida` e o novo a `aprovada`. Cada lote tem a sua validação, a auditoria leva `substituiu`, e o aluno lê o lote novo.
- **Casos de borda (nota alterada depois de lançada):**
  - o lote apontado como substituído não está aprovado;
  - duas correções do gabarito antes de reaprovar;
  - um segundo recorrigido sobre um lote aprovado;
  - um lote que nasceu no gabarito já corrigido;
  - uma questão devolvida à alternativa de antes;
  - o autor da correção do gabarito já foi eliminado;
  - os destaques não passam para o lote novo;
  - um aluno transferido, que só existe no lote aprovado;
  - uma cadeia de duas recorreções aprovadas (A, B, C) seguida da volta do código.
- **Permissão:** a professora de outra escola não aprova nem troca o lote.
- **Isolamento:** `substituir` e `loteSubstituido` com escola, ano e aplicação trocados.
- **Concorrência:** dois cliques em aprovar, em paralelo de verdade.
- **Operação:** a volta do código pelo runbook, o runbook sem seção nem bloco repetido, e o que vai para o log.

**Cobertos:**
- **Correção 1 (o runbook corrompido):** feita. `git diff HEAD -- docs/runbook.md` traz só 55 linhas acrescentadas. É uma seção 5.0 única, entre "5.0 (a IA no worker)" e "camada-ia 1.0", com o texto de dois passos (o pendente não é tocado), a subida com `CONFLITO`, o roll-forward, o "Não faça" com "sem o passo 1" e o "Depois". A conferência agora é um bloco próprio, `confere-a-volta-da-correcao-e-atencao-5.0`, que dá 0 também na cadeia A, B, C.
- **Correção 2 (o teste não via bloco duplicado):** feita. `blocoDoRunbook` (`substituicao.int.test.ts:508-512`) usa `matchAll` e lança erro se o bloco não aparece exatamente uma vez. O caso "o runbook não repete" (`:514`) também falha com título `## ` repetido ou marcador duplicado. Cada uma dessas duas falhas tem o seu bloco de mutação no documento.
- **Recomendações aplicadas:**
  - **Ordem do `substituir` e do `aprovar`:** há um bloco que move `#substituirOAprovado` para depois de `correcoes.aprovar`. Ele confere com `correcao.service.ts:278-279`. Com o anterior ainda `aprovada`, o índice único recusa a aprovação e o caso "o anterior passa a" falha.
  - **O `GET` do lote já aprovado:** novo caso em `:370`. Se alguém puser um filtro de estado em `loteSubstituido`, o `InvariantException` derruba a leitura e o caso fica vermelho. O comentário do repository agora explica por que não há filtro.
  - **Log:** `linhasDeLog.length > 0` (`:492`), com um bloco de mutação que esvazia a captura.
  - **Aluno transferido:** está em `lote.test.ts` "quem mudou é quem tem correção", com um bloco de mutação que põe na lista quem só está no aprovado.
- **Cadeia A, B, C:** novo caso (`:539`). Ele confere B `aprovada`, A `substituida` e C `rejeitada`, e confere que a conferência do runbook dá mais de 0 antes do bloco e 0 depois. Se a cláusula `not exists` da conferência for tirada, a contagem dá 1 depois do bloco e o caso falha. O SQL do runbook fica fora do `--faltando` (`mutacoes.ts:837`), então a prova é o caso que roda o bloco.
- **`recorrecaoApresentada`, nova em `lote.ts`:** tem cinco blocos de mutação (tirar o spread, `mudaram: 0`, vazar `alunosQueMudaram`, `false ?` e `questoes: []`), todos sobre o caso de unidade "o que o registro guarda da recorreção". O ramo sem substituição é conferido na segunda asserção.
- A nova guarda `quemUsa(/correcoes\.loteSubstituido\(/)` (`correcao.int.test.ts:432`) atende a recomendação do `tenancy-guardian`.
- Cada linha nova da tabela de testes tem o seu caso, citado pelo nome. Não há `.skip`, mock de código nosso nem chamada a provedor de IA.

**Bloqueantes:** nenhum.

**Recomendações:**
- **O bloco da volta não aguenta ser rodado duas vezes numa cadeia** (`docs/runbook.md`, no primeiro `update` do bloco). Depois da primeira rodada, B fica `aprovada` com A `substituida`. Uma segunda rodada rejeita B também e devolve A, e a volta anda duas casas em vez de uma. Duas saídas:
  - acrescentar ao primeiro `update` um `not exists` igual ao da conferência (nenhum substituto de `novo` rejeitado com a frase fixa), com um caso que roda o bloco duas vezes na cadeia;
  - ou dizer no "Não faça" que o bloco não se roda de novo depois de dar certo.
- **Texto do runbook:**
  - a frase "Antes de rodar o bloco, anote os ids" está depois do bloco: subir a frase para antes dele;
  - sobrou uma linha em branco dupla antes dessa frase;
  - a consulta que anota os ids não é rodada por nenhum caso.
- **Tabela do `5_task.md`:** na linha "`GET` do lote já aprovado", a crase dentro do nome citado quebra o código em linha do markdown. Citar o caso como "o GET do lote já aprovado continua trazendo", sem crase interna.

Arquivos relevantes:
- docs/runbook.md
- apps/api/src/atividade/correcao/substituicao.int.test.ts
- apps/api/src/atividade/correcao/lote.ts
- apps/api/src/atividade/correcao/lote.test.ts
- apps/api/src/atividade/correcao/correcao.service.ts
- tasks/prd-correcao-e-atencao/5_task.md
