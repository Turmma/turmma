# Achados das revisões — `tasks/prd-assistente-e-papel-na-discursiva/1_task.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## tenancy-guardian · 1ª rodada · APROVADO · 2026-12-13 03:15:11 · `tasks/prd-assistente-e-papel-na-discursiva/1_task.md`

VEREDITO: APROVADO

Tabelas verificadas: nenhuma tabela nem coluna nova. A `0077_discursiva_no_papel.sql` só troca o corpo de `exigir_discursivas_do_lote_corrigidas`. Conferi as chaves compostas que dão suporte ao gatilho:
- `atividade_aplicada` → `artefato` por `(escola_id, ano_letivo_id, artefato_id)`
- `validacao_do_lote` → `entrega` e → `atividade_aplicada` com `escola_id` (e o ano, na da aplicação)
- `correcao_discursiva` → `tentativa_atividade` por `(escola_id, ano_letivo_id, atividade_aplicada_id, aluno_id)`

Queries verificadas:
- **Ramo `papel_foto` do gatilho:**
  - `atividade_aplicada` por `escola_id`, `ano_letivo_id` e `id` de `NEW`
  - `artefato` por `escola_id` e `id`
  - `correcao` por `escola_id` e `entrega_id`
  - `correcao_discursiva` por `escola_id`, aplicação, aluno e número, com `FOR SHARE`

  Todas partem de `NEW`, que é a linha escrita pelo servidor, e não de parâmetro do cliente.
- **`artefato.service.ts`** (recusa da `citacao`) e **`prova-no-papel.service.ts`** (recusa de `marcas: []`): as duas checagens entram em fluxos que já tinham escopo. No `lancar`, a recusa vem depois de `#folhaDoAlunoTravada`, então um id de outra escola continua caindo no "não encontrado" de antes, sem revelar que existe.
- **Contratos novos:** `parametrosDaRubricaSchema`, `gerarRubricaRequestSchema`, a proposta `rubrica`, `parametrosDeFerramentaSchema` com `discursivas`, `lancarDiscursivaRequestSchema`, `discursivasDoAlunoNoPapelResponseSchema` e `folhaNaListaSchema.discursivas`. Todos são estritos e nenhum aceita `escolaId` ou `anoLetivoId`. Os ids são `z.uuid()`.
- **Matriz:** `ferramenta.gerar`, `atividade_aplicada.imprimir`, `ver_folhas` e `lancar` dão `turma_vinculada` ao professor e `nunca` a coordenador, aluno e rede. A rede não alcança nada individual.
- **`@Unscoped()`:** nenhum novo.

Teste de isolamento: não se aplica a esta tarefa, porque ela não cria repository nem endpoint. As rotas chegam da 2.0 à 10.0, e cada uma deve trazer o seu teste com a troca de id entre escolas. O que esta tarefa testa é efetivo:
- `assistente.test.ts › escola e ano não vêm do cliente…`, `› o pedido de gerar leva o mesmo peso e continua estrito` e `› a proposta de rubrica leva só a turma e a disciplina…`.
- `prova-no-papel.test.ts › o PUT aceita niveis nulo…` recusa `escolaId` no corpo.
- A mutação de `strictObject` para `object` derruba esses testes, como a própria tarefa registra.

Bloqueantes: nenhum.

Recomendações:
1. `packages/core/drizzle/0077_discursiva_no_papel.sql`: nenhum teste distingue as três cláusulas de escopo do ramo do papel (`a."escola_id"/"ano_letivo_id"`, `art."escola_id"`, `d."escola_id"`), como a tarefa já admite em "Mutações". Hoje as chaves compostas tornam essas cláusulas redundantes, então não há vazamento. Mas se alguém afrouxar uma dessas chaves, nada avisa. Vale um teste de esquema que afirme as chaves compostas de `atividade_aplicada → artefato` e de `validacao_do_lote → atividade_aplicada`, se ainda não existir um.
2. A mesma migration lê o `artefato` só por `escola_id` e `id`. Acrescentar `art."ano_letivo_id" = NEW."ano_letivo_id"` deixa a leitura coerente com a da aplicação e com o índice do escopo.
3. Quando entrarem as rotas `GET/PUT …/papel/alunos/:alunoId/discursivas[/:numero]` (6.0) e `POST /v1/ferramentas/rubrica/gerar` (2.0/9.0), as tarefas delas precisam de:
   - teste de troca de id para aplicação de outra escola, aluno de outra turma e `numero` fora da prova, todos com a mesma resposta de "não encontrado";
   - prova de que turma e disciplina da rubrica passam pela checagem de vínculo confirmado.

Arquivos auditados:
- packages/core/drizzle/0077_discursiva_no_papel.sql
- packages/shared/src/assistente/rubrica.ts
- packages/shared/src/assistente/conversa.ts
- packages/shared/src/atividade/prova-no-papel.ts
- packages/shared/src/permissao/matriz.ts
- apps/api/src/artefato/artefato.service.ts
- apps/api/src/atividade/prova-no-papel/prova-no-papel.service.ts

## conformidade-reviewer · 1ª rodada · APROVADO · 2026-12-13 03:15:23 · `tasks/prd-assistente-e-papel-na-discursiva/1_task.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum novo. A tarefa não toca `Nota`. O lançamento da discursiva no papel grava em `correcao_discursiva`. Nessa tabela, `corrigida_por` é obrigatório (`packages/core/src/db/schema/discursiva.ts:87`) e o gatilho da 0075 exige que quem corrigiu seja professor ou coordenação da escola. No `PUT`, o autor vem da sessão. Todos com autor humano? sim

Decisão autônoma sobre aluno: ausente

Aprovação registrada: ok. A 0077 reforça a aprovação. No papel, o lote só se valida com uma linha de `correcao_discursiva`, escrita por uma pessoa, para cada discursiva de cada aluno do lote, inclusive a em branco. A regra fica no banco, então vale também para insert direto, job ou repository que esqueça dela. O teste prova isso no banco (`packages/core/src/db/schema/discursiva.int.test.ts`, os quatro casos do papel e o da trava, em que o descarte espera a aprovação) e pelo fluxo real (`apps/api/src/atividade/discursiva/aprovar-com-discursiva.int.test.ts`). A rubrica gerada pela IA e a passagem dela pelo pendente são de tarefas seguintes; aqui só entra o contrato.

Supervisão do tutor: ok, a tarefa não toca o tutor

Autonomia declarada e visível: sim, a tarefa não muda a governança

Conferências desta tarefa:
- **D55 (item 8).** Nada no contrato gera nota ou devolutiva sobre o texto do aluno:
  - `correcaoDaDiscursivaNoPapelSchema` e `lancarDiscursivaRequestSchema` (`packages/shared/src/atividade/prova-no-papel.ts`) guardam nível e devolutiva escritos pelo professor. Não há campo de total, conceito nem sugestão.
  - `texto` nulo no diagnóstico do papel faz o texto do aluno nem entrar no sistema.
  - `parametrosDaRubricaSchema` (`packages/shared/src/assistente/rubrica.ts`) é estrito e só leva o que o professor quer avaliar.
  - A proposta de `rubrica` do Assistente leva só `turmaId` e `disciplinaId`, então o que o professor escreveu na conversa não chega ao cartão (`packages/shared/src/assistente/conversa.ts`, a união da proposta).
  - A recusa fixa `JULGAMENTO_DE_TEXTO_DE_ALUNO` (422) já está no contrato.
- **Correção cega.** `correcaoCega` perdeu o padrão no contrato, mas a prova online continua nascendo cega. O repository omite o campo `undefined` no insert (`apps/api/src/atividade/atividade-aplicada/atividade-aplicada.repository.ts:348`), e a coluna tem `default(true)` (`packages/core/src/db/schema/atividade-aplicada.ts:75`).
- **Matriz.** As rotas novas usam ações que já são só do professor da turma, e há teste disso (`packages/shared/src/permissao/matriz.test.ts`). Coordenação, rede e aluno não alcançam o lançamento.
- **Testes.** Rodei os de unidade alterados (shared, matriz, `conversa.test.ts` da web e `domain.exception.test.ts`): 158 passaram. Não rodei os de integração.

Bloqueantes: nenhum

Recomendações:
1. Na tela "Lançar as discursivas" e no diagnóstico (tarefas seguintes), não somar os níveis num total nem mostrar o nome do nível como pontuação do aluno. O contrato aceita nomes numéricos ("120"), e a soma viraria um conceito que a D55 não permite sem que nenhum esquema o tenha previsto. Vale um teste de tela que afirme que não há total.
2. O ramo do gatilho na 0077 testa `modo = 'papel_foto'` por igualdade. Se surgir outro modo de papel, a validação passaria sem pedir lançamento. Vale um comentário na 0077 ou na regra 70 lembrando de rever o gatilho quando entrar um modo novo.
3. Na tarefa que gera a rubrica, conferir que ela entra como artefato pendente, com aprovação registrada e possibilidade de rejeitar, antes de chegar ao aluno pelo `mostrarRubrica`. A exceção da D47 não vale para ela.

## infra-guardian · 1ª rodada · APROVADO · 2026-12-13 03:15:35 · `tasks/prd-assistente-e-papel-na-discursiva/1_task.md`

VEREDITO: APROVADO
Caminho quente tocado: migration
Rate limit: ok (a tarefa não cria rota nova nem limite)
Fila e prioridade: ok (não se aplica, nenhum job novo)
Concorrência: protegida. O ramo `papel_foto` da 0077 trava com `FOR SHARE` a versão que conferiu, até o commit. O caso em que o descarte espera a aprovação e depois é recusado está testado em `packages/core/src/db/schema/discursiva.int.test.ts:490`. A unicidade `correcao_discursiva_uma_pendente` continua valendo.
Índice e paginação: ok. Cada leitura do gatilho é numa tabela só, sem junção, então não depende da estimativa do planejador quando o lote acaba de nascer:
- a aplicação e o artefato são lidos pela chave, com a escola;
- os alunos do lote saem de `correcao` pelo prefixo de `correcao_uma_por_aluno_no_lote (escola_id, entrega_id, aluno_id)`;
- cada discursiva sai de `correcao_discursiva_uma_por_versao (escola_id, atividade_aplicada_id, aluno_id, numero, …)`.

  No pior caso são uns 40 alunos × 4 discursivas, ou seja, cerca de 160 buscas por índice, uma vez por aprovação de lote.
Degradação de IA: não se aplica
Migration: compatível.
- A `0077_discursiva_no_papel.sql` só faz `CREATE OR REPLACE FUNCTION`, com `lock_timeout` de 5 s. Não trava nenhuma tabela, não cria coluna e não renomeia nada.
- O código anterior não aplica prova no papel com discursiva, então o ramo novo não encontra nenhum lote existente para bloquear.
- A prova no papel só de objetivas tem `discursivas = 0` (`coalesce`), e o laço fica vazio.
- Voltar atrás é regravar o corpo da função da 0075.
- `correcaoCega` sem padrão no contrato não muda o que se grava: o `undefined` some do insert e o banco grava o padrão `true`.

Métrica e alerta: ok. Nada novo no caminho quente: a aprovação do lote é ação do professor, e as duas recusas novas nos serviços são checagens em memória.
Bloqueantes: nenhum
Recomendações:
- Em `apps/api/src/atividade/prova-no-papel/prova-no-papel.service.ts:168`, a recusa de `marcas` vazia acontece depois de `#folhaDoAlunoTravada`. Ela não depende da prova, então pode vir antes da transação, sem pegar a trava nem ir ao banco. Na 6.0, quando a condição passar a ser "só na prova sem objetiva", aí sim ela precisa da leitura.
- A 0077 lê `conteudo -> 'questoes'` do artefato atual. Isso só está certo porque o artefato aplicado não muda depois de gravado (comentário em `packages/core/src/db/schema/atividade-aplicada.ts:13`). Vale citar essa premissa no comentário do SQL, para que uma futura "edição do artefato aplicado" não quebre a numeração em silêncio.

Rodei `npx vitest run packages/shared/src/assistente packages/shared/src/atividade/prova-no-papel.test.ts`: os 89 passaram. Os testes de integração do gatilho não rodei.

## privacy-guardian · 1ª rodada · APROVADO · 2026-12-13 03:15:42 · `tasks/prd-assistente-e-papel-na-discursiva/1_task.md`

VEREDITO: APROVADO

Campos pessoais tocados: nenhuma coluna nova. Mudaram só contratos e o corpo de um gatilho:
- `texto` passa a aceitar nulo em `discursivaDoDiagnosticoSchema` (`packages/shared/src/atividade/discursiva.ts:152`). No papel, a resposta fica na folha, então a mudança reduz o que é exposto.
- Novo `discursivasDoAlunoNoPapelResponseSchema`, com `aluno { id, nome }`, enunciado, rubrica, nível e devolutiva do professor, e sem texto do aluno (`packages/shared/src/atividade/prova-no-papel.ts:133-139`).
- `discursivas { lancadas, total }` nas folhas: são só contagens.
- `citacao` (material, página e trecho) é dado de material, não de pessoa.

Fora da tabela de dados do docs/lgpd.md: nada. `correcao_discursiva` e `resposta_discursiva` já estão mapeadas (`docs/lgpd.md:48` e `:50`). A 0077 não cria campo, só passa a exigir a linha que já existe.

Autorização por objeto: ok no que esta tarefa entrega. As quatro rotas novas usam células que já existem (`ferramenta.gerar`, `atividade_aplicada.imprimir`, `ver_folhas`, `lancar`). `packages/shared/src/permissao/matriz.test.ts:68-73` prova que o alcance é `turma_vinculada` para o professor e `nunca` para coordenador, aluno e rede. As rotas em si, e o teste de trocar o id na URL, ficam para as tarefas 2.0 a 6.0, fora deste escopo. A proposta de `rubrica` na conversa leva só `turmaId` e `disciplinaId`, num objeto estrito (`packages/shared/src/assistente/conversa.ts:60`). Nada do que o professor escreveu vai para o cartão.

Logs: limpos. O diff não acrescenta logger nem console. O `RAISE EXCEPTION` da 0077 tem texto fixo, sem id nem dado de aluno.

Auditoria: nenhuma ação nova que a exija nesta tarefa. A escrita de nota e o lançamento entram nas tarefas seguintes. O gatilho reforça a D56: o lote no papel não se valida sem lançamento humano de cada discursiva de cada aluno do lote.

Envio externo: nenhum nesta tarefa. `parametrosDaRubricaSchema` só define o contrato. O envio ao modelo é da 2.0.

Seed/fixture: sintético ("Aluna Sintética", "Texto sintético da Ana", "Trecho sintético.").

Erro: `JULGAMENTO_DE_TEXTO_DE_ALUNO` é tipado, responde 422 (`packages/core/src/error/domain.exception.ts:78`) e a mensagem não leva dado. O mesmo vale para `ENTRADA_INVALIDA` da `citacao` (`apps/api/src/artefato/artefato.service.ts:149`) e de `marcas: []` (`apps/api/src/atividade/prova-no-papel/prova-no-papel.service.ts:168`).

`correcaoCega` sem padrão no contrato: conferi que a aplicação online continua gravando `true` quando o campo vem ausente. O repository passa `undefined`, a coluna tem `.default(true)` e `apps/api/src/atividade/discursiva/aplicar-com-discursiva.int.test.ts:80` afirma `correcao_cega: true`. A correção cega da prova online não se perdeu.

Pergunta de fechamento: responde. Esta tarefa não cria armazenamento novo nem destino novo. O que o papel vai gravar (`correcao_discursiva`) já sai no arquivo do titular, no expurgo e na eliminação.

Bloqueantes: nenhum.

Recomendações:
1. `apps/api/test/contracts.test.ts`: quando as rotas do `GET` e do `PUT` do lançamento entrarem (5.0/6.0), registrar `discursivasDoAlunoNoPapelResponseSchema` e `correcaoDaDiscursivaNoPapelSchema` na lista de campos de saída, com `aluno.nome` declarado ali. No papel não há correção cega, e o nome só se justifica porque o leitor é o professor da turma.
2. `docs/lgpd.md`: na 2.0, registrar que o `enunciado` do cartão Rubrica (até 1.200 caracteres) vai ao provedor de modelo e não pode levar texto nem nome de aluno. A recusa `JULGAMENTO_DE_TEXTO_DE_ALUNO` pega o pedido de avaliação. Um texto de aluno colado sem verbo de correção pode passar, e o aviso da tela mais a linha no mapa de dados precisam cobrir esse caso.
3. `docs/lgpd.md:50`: a linha de `correcao_discursiva` diz "se foi corrigida às cegas". Quando o lançamento no papel existir, anotar que ali a coluna `cega` é sempre `false` e que a origem é a folha física.

Arquivos auditados:
- packages/core/drizzle/0077_discursiva_no_papel.sql
- packages/shared/src/assistente/rubrica.ts
- packages/shared/src/assistente/conversa.ts
- packages/shared/src/atividade/prova-no-papel.ts
- packages/shared/src/atividade/discursiva.ts
- packages/shared/src/permissao/matriz.ts
- apps/api/src/artefato/artefato.service.ts
- apps/api/src/atividade/prova-no-papel/prova-no-papel.service.ts

## revisor-geral · 1ª rodada · APROVADO · 2026-12-13 03:16:20 · `tasks/prd-assistente-e-papel-na-discursiva/1_task.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok
Portão local: carimbo válido ("portão local válido para o código atual (typecheck, lint, segredo, dependencias, unidade, alvo)")
Bloqueantes: nenhum

**Escopo.** As seis subtarefas foram feitas. Duas recusas entraram no serviço:
- a `citacao` vinda no corpo, em `artefato.service.ts:148`;
- a lista `marcas: []`, em `prova-no-papel.service.ts:167`.

As duas só mantêm o comportamento de hoje enquanto as tarefas 2.0 e 6.0 não chegam, e não invadem essas tarefas: ficaram registradas na `2_task` e na `6_task`. A web mudou só o necessário para compilar com a nova união de propostas (`cartaoDaProposta`).

**Aderência à Tech Spec.** As seis divergências da tabela do `1_task.md` estão também na `techspec.md` (§3 e §4) e no `cenarios.md` (fim do §1). Uma delas contraria a §3, que dizia que o padrão `true` de `correcaoCega` continuava. A troca foi registrada nos três documentos e na `5_task`, e o banco continua gravando `true` na prova online pelo padrão da coluna: o serviço passa `undefined` e o repository aceita.

Conferi a 0077 contra a 0075. O caminho da prova online ficou idêntico, e o caminho novo do papel segue a §3: leitura por chave, a variação de `q+1` a `q+d` e `FOR SHARE`. A proposta que o modelo devolve continua presa às ferramentas geradoras (`propostaDoAssistenteSchema` em `packages/core/src/ia/tasks/propor-ferramenta.ts:41`). Por isso a proposta `rubrica` não tem como nascer antes da tarefa 3.0.

**Recomendações:**
1. `apps/web/src/areas/professor/assistente/Conversa.tsx:33` e `:116-118`: se uma proposta `rubrica` chegasse, a tela mostraria "Usar a ferramenta Rubrica", guardaria a escolha e não abriria nada. Hoje isso não acontece, mas a tarefa que liberar essa proposta precisa ligar o cartão no mesmo passo. Vale anotar isso na tarefa correspondente.
2. `packages/shared/src/assistente/conversa.ts:430` (no diff): `discursivas` passa a ser aceito também em `plano_de_aula`, e em `atividade_objetiva` é ignorado em silêncio até a 2.0. É aceitável no tronco, mas a 2.0 deveria recusar ou ignorar de propósito no plano de aula, com um teste.
3. `packages/shared/src/index.ts:724-725` e `:1476-1479`: `MAXIMO_DE_DISCURSIVAS_GERADAS` e `PESO_DA_DISCURSIVA_NA_GERACAO` ficaram fora da ordem do bloco, e os exports de `rubrica.ts` e da prova no papel foram colados no fim do arquivo, em vez de ficarem junto dos seus módulos.
4. `apps/api/src/atividade/discursiva/aprovar-com-discursiva.int.test.ts:172`: o título diz "pelo fluxo de aplicar, lançar e encerrar", mas o lançamento das discursivas, a troca do artefato e a validação são feitos direto em SQL. O nome promete mais do que o teste prova. Sugiro dizer "aplicar e encerrar pela rota; lançamento e validação por SQL".
5. `packages/core/src/db/schema/discursiva.int.test.ts:160-170`: o `atePararNaTravaOuTerminar` repete o `esperarNaTrava` da API. A troca está justificada (`packages` não importa de `apps`), mas se aparecer um terceiro caso vale mover um ajudante único para `packages/core`.

Arquivos citados:
- apps/web/src/areas/professor/assistente/Conversa.tsx
- packages/shared/src/assistente/conversa.ts
- packages/shared/src/index.ts
- apps/api/src/atividade/discursiva/aprovar-com-discursiva.int.test.ts
- packages/core/src/db/schema/discursiva.int.test.ts
- packages/core/drizzle/0077_discursiva_no_papel.sql

## test-engineer · 1ª rodada · REPROVADO · 2026-12-13 03:16:55 · `tasks/prd-assistente-e-papel-na-discursiva/1_task.md`

**VEREDITO: REPROVADO**

**Cenários exigidos:**
- Peso da discursiva no teto de 20: 5+3 e 15+1 passam, 6+3 é recusado. Quando `quantidade` não vem, conta o padrão 5.
- Rubrica: a discursiva passa sem gênero; a redação sem gênero é recusada; nomes dos níveis em número diferente de `niveis` é recusado.
- `escolaId` e `anoLetivoId` vindos do cliente são recusados nos três esquemas.
- Na união, a proposta `rubrica` só leva turma e disciplina.
- `texto: null` no diagnóstico do papel e `niveis: null` no `PUT`, com campo ausente diferente de `null`.
- Gatilho 0077 na prova mista (q=3, d=2): falta a discursiva 4 ou a 5 de um aluno do lote. Na redação (q=0), a única discursiva bloqueia.
- Bordas: aluno que faltou não segura a validação; versão lançada noutra aplicação não conta; aluno de lote rejeitado não conta; prova no papel só de objetivas valida sem lançamento.
- Regressão do ramo online.
- Concorrência entre gatilho e descarte, com duas transações abertas.
- Matriz: coordenação, rede e aluno negados.
- Isolamento: o gatilho só lê dado da escola de `NEW`.

**Cobertos:** cada linha da tabela "Testes que provam a regra" tem o teste citado pelo nome, e conferi que todos existem.
- A concorrência tem um teste de verdade: duas transações, com o descarte parado na trava até o commit, em `packages/core/src/db/schema/discursiva.int.test.ts` › "a versão que liberou a validação fica travada até o commit".
- Não há `.skip`, `.only`, teste comentado nem mock nosso. Não há chamada de IA.
- Os blocos novos em `artefato.service.ts` (a `citacao` no corpo), `prova-no-papel.service.ts` (`marcas: []`) e `conversa.ts` / `Conversa.tsx` (proposta `rubrica`) têm bloco, e os testes citados existem.
- As três cláusulas `escola_id` sem bloco que a tarefa justifica são de fato equivalentes. As chaves estrangeiras são compostas: `validacao_do_lote_aplicacao_do_ano_da_escola_fk` e `correcao_discursiva_tentativa_fk`. Isso também cobre o isolamento, sem teste próprio.
- Os testes de unidade alterados rodaram verdes: 7 arquivos, 158 casos. Os de integração eu não rodei; quem os prova é o portão da tarefa.

**Bloqueantes:**

1. **`packages/core/drizzle/0077_discursiva_no_papel.sql:32` e `:34`: duas cláusulas novas de chave sem bloco, e nenhum teste as distingue.**
   - **As cláusulas:** `a."id" = NEW."atividade_aplicada_id"` (linha 32) e `art."id" = aplicacao."artefato_id"` (linha 34).
   - **Por que o portão não viu:** o `--faltando` só lista linha de migration com `CHECK`, `TRIGGER`, `WHEN` ou `REFERENCES`, então o corpo da função não aparece. O motivo escrito na seção "Mutações" cobre só as cláusulas `escola_id` e `ano_letivo_id` dessas linhas, não as de chave.
   - **Por que a mutação sobrevive:** cada `novoCenario()` cria uma escola nova.
     - Nos casos "na mista, cada discursiva…", "na mista, a primeira…" e no da trava, a escola tem uma aplicação e um artefato só. Tirar qualquer das duas cláusulas não muda o resultado.
     - No caso "na redação…", as duas aplicações têm o mesmo formato (q=0, d=1), e o resultado também não muda.
     - No caso "a prova no papel só de objetivas… e a online…", o `SELECT … INTO` sem a chave pega a primeira linha da escola, que tende a ser a de só objetivas. O caso passa igual.
   - **O defeito real que fica sem teste:** numa escola com outra aplicação, o ramo lê o `modo` ou o artefato errado. Aí um lote no papel com discursiva sem lançamento valida, que é exatamente o que a 0077 existe para impedir (D55, D56).
   - **Correção exigida:**
     - Um caso em `discursiva.int.test.ts` com duas aplicações no papel na mesma escola, cada uma com um artefato de formato diferente, testado nos dois sentidos para não depender da ordem do heap.
       - (a) A de só objetivas criada antes da mista: validar a mista com uma discursiva pendente tem de ser recusado.
       - (b) A mista criada antes da de só objetivas: validar a de só objetivas tem de passar.
     - Dois blocos `mutacao`, um tirando cada cláusula, com esse caso citado.

**Recomendações:**
- Pôr blocos próprios para `objetivas := jsonb_array_length(conteudo_do_artefato -> 'questoes')` (linha 35) e para o `RAISE` do ramo do papel (linha 46). Hoje só o bloco que renomeia a função os alcança, e de forma grossa. Pela minha leitura, o caso da mista já mata `objetivas := 0`, então é só registrar.
- O nome do caso em `apps/api/src/atividade/discursiva/aprovar-com-discursiva.int.test.ts` diz "pelo fluxo de aplicar, lançar e encerrar". Só que o lançamento das discursivas e a validação entram por insert direto. Vale dizer isso no nome, ou trocar o teste pelo fluxo real quando a rota existir (5.0 e 6.0).
- O teste da matriz (`packages/shared/src/permissao/matriz.test.ts`) passaria antes desta tarefa também, porque as células já existiam. Serve como documentação, não como prova. Quando as rotas nascerem (2.0, 6.0), o teste de permissão por objeto na integração é que tem de existir: coordenação, rede, aluno, e professor de outra turma com 404.

## tenancy-guardian · 2ª rodada · APROVADO · 2026-12-13 03:34:01 · `tasks/prd-assistente-e-papel-na-discursiva/1_task.md`

VEREDITO: APROVADO

Tabelas verificadas: nenhuma tabela nova nem coluna nova nesta rodada. A 0077 só troca o corpo de `exigir_discursivas_do_lote_corrigidas`. Conferi `validacao_do_lote`, `atividade_aplicada` e `artefato`, que o gatilho lê.

Queries verificadas:
- `packages/core/drizzle/0077_discursiva_no_papel.sql:36`: a leitura do artefato agora filtra por `escola_id`, `ano_letivo_id` e `id`, os dois primeiros tirados de `NEW`. O filtro de ano não recusa um caso válido. A FK `atividade_aplicada_artefato_do_ano_da_escola_fk` (`packages/core/src/db/schema/atividade-aplicada.ts:95-97`) exige que o artefato seja do mesmo ano da aplicação. A FK de `validacao_do_lote` (`packages/core/src/db/schema/validacao-do-lote.ts:63-64`) amarra o ano de `NEW` ao da aplicação.
- `0077_discursiva_no_papel.sql:33-34`, `41` e `44-46`: sem mudança desde a 1ª rodada. A escola e o ano continuam vindo de `NEW`.
- `packages/shared/src/index.ts`: só reordena exports, sem efeito no escopo.
- `apps/api/src/atividade/discursiva/aprovar-com-discursiva.int.test.ts:172`: só muda o título do teste.

Teste de isolamento: presente e efetivo. O caso novo em `packages/core/src/db/schema/discursiva.int.test.ts:467-481` coloca a prova do lote entre duas vizinhas da mesma escola, nas duas combinações. Se a chave `id` sair da leitura da aplicação ou do artefato, o gatilho pega uma vizinha e um dos dois lados quebra. O teste entre escolas da 1ª rodada não mudou.

Bloqueantes: nenhum.

Correções exigidas na rodada anterior: nenhuma, então não havia o que conferir.

Recomendações:
- Nenhum teste prova a cláusula `art."ano_letivo_id" = NEW."ano_letivo_id"` em `0077_discursiva_no_papel.sql:36`. Ela é redundante por causa da FK composta, então não bloqueia. Se quiserem guardá-la, um caso com artefato de outro ano letivo da mesma escola faria isso. Por enquanto a FK impede esse estado.
- Se o artefato não for encontrado, o gatilho falha fechado, mas com um erro genérico do PL/pgSQL: o limite nulo do `FOR` em `0077_discursiva_no_papel.sql:43` estoura antes do `check_violation`. Um `IF conteudo_do_artefato IS NULL THEN RAISE ... check_violation` daria uma recusa tipada. Hoje as FKs impedem esse estado.

## test-engineer · 2ª rodada · APROVADO · 2026-12-13 03:34:03 · `tasks/prd-assistente-e-papel-na-discursiva/1_task.md`

VEREDITO: APROVADO

**Cenários exigidos:** a correção exigida na 1ª rodada. É um caso com várias provas no papel na mesma escola, cada uma com um artefato de formato diferente, testado nos dois sentidos:
- (a) a mista com discursiva pendente tem de ser recusada;
- (b) a de só objetivas tem de validar.

Também são exigidos dois blocos `mutacao`, um para cada cláusula de chave do ramo `papel_foto` da 0077: `a."id" = NEW."atividade_aplicada_id"` (linha 34) e `art."id" = aplicacao."artefato_id"` (linha 36).

**Cobertos:**
- **O caso novo:** `packages/core/src/db/schema/discursiva.int.test.ts:467`, "com outras provas no papel na mesma escola, o ramo lê a aplicação e o artefato do lote…". O caso ficou mais forte que o exigido: a prova do lote fica no meio de duas vizinhas do outro formato. Assim, sem a chave, o `SELECT … INTO` pega uma vizinha de formato errado, seja qual for a ordem da leitura (do heap, ou do índice com id v7). Nos dois sentidos, as duas mutações deixam o teste vermelho pelo motivo certo:
  - Sem `a."id"`, em (a) o ramo lê uma aplicação de só objetivas, o artefato vem sem discursiva e a validação passa, contra o `PENDENTE` esperado. Em (b) lê uma mista, o ramo pede o lançamento das discursivas 4 e 5 e a validação é recusada, contra o `rowCount: 1` esperado.
  - Sem `art."id"`, o artefato lido é o de uma vizinha, com o mesmo efeito nos dois sentidos.
- **Os dois blocos:** estão em `tasks/prd-assistente-e-papel-na-discursiva/1_task.md:103-115` e citam o caso por um trecho do nome. O `-t` do vitest casa por trecho, então o bloco alcança o caso.
- **A cláusula nova `art."ano_letivo_id" = NEW."ano_letivo_id"`:** entrou no parágrafo "Sem bloco" (linhas 98-101), com o motivo: a chave já é única e a FK prende a escola e o ano. É o mesmo motivo já aceito para as cláusulas de escopo irmãs.
- **A tabela de testes:** a linha de RF5 (linha 59) cita o caso novo pelo nome, e também o caso de `aprovar-com-discursiva.int.test.ts` com o nome novo. O nome mudou e a asserção ficou igual.
- **O teste roda verde:** `npx vitest run --project integracao packages/core/src/db/schema/discursiva.int.test.ts -t "o lote no papel não se valida"` passou com 6 casos.
- **O resto do diff:**
  - Em `packages/shared/src/index.ts`, os exports só mudaram de ordem.
  - Na 0077, entraram comentários.
  - Em `aprovar-com-discursiva.int.test.ts`, só o nome do caso mudou.

  Nada disso pede teste novo.

**Bloqueantes:** nenhum.

**Recomendações:**
- No sentido (a), a mista não tem lançamento nenhum. Uma variante com só a discursiva 5 de um aluno faltando provaria também que o ramo usa a contagem `q`/`d` do artefato certo, e não só se o artefato tem discursiva. Hoje quem prova a contagem é o caso "na mista, cada discursiva…", com uma aplicação só.
- Nos blocos `mutacao`, citar o caso pelo começo do nome ("com outras provas no papel na mesma escola"), como os outros blocos fazem. Fica mais fácil de achar, e o comportamento não muda.

Arquivos auditados:
- `packages/core/drizzle/0077_discursiva_no_papel.sql`
- `packages/core/src/db/schema/discursiva.int.test.ts`
- `tasks/prd-assistente-e-papel-na-discursiva/1_task.md`

## conformidade-reviewer · 2ª rodada · APROVADO · 2026-12-13 03:34:18 · `tasks/prd-assistente-e-papel-na-discursiva/1_task.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum novo nesta rodada. O diff não toca em `Nota`. A única mudança de código está no gatilho `exigir_discursivas_do_lote_corrigidas` (0077). Ele só segura a validação do lote, e passou a fazer isso com mais precisão. Todos com autor humano? sim, sem mudança desde a 1ª rodada.

Decisão autônoma sobre aluno: ausente.

Aprovação registrada: ok. O diff não traz nenhuma saída de IA nova. O gatilho continua exigindo o lançamento do professor em `correcao_discursiva` para cada discursiva de cada aluno do lote no papel, inclusive a deixada em branco, antes de a validação passar. Isso é o que a D55 e a D56 pedem.

Supervisão do tutor: ok. O tutor não foi tocado.

Autonomia declarada e visível: sim. Não foi tocada.

O que mudou e conferi:
- **A leitura do artefato agora filtra também pelo ano letivo** (`packages/core/drizzle/0077_discursiva_no_papel.sql:36`). Uma prova aplicada só pode apontar para um artefato do mesmo ano, por causa da regra do banco `atividade_aplicada_artefato_do_ano_da_escola_fk` (`packages/core/src/db/schema/atividade-aplicada.ts:94-98`). Então o filtro nunca deixa de achar um artefato válido. Também não abre caminho para validar sem o lançamento.
- **Novo teste em `packages/core/src/db/schema/discursiva.int.test.ts:467-481`.** Ele põe a prova do lote entre outras provas no papel da mesma escola. Se o gatilho lesse a aplicação ou o artefato sem a chave, pegaria uma prova vizinha e o teste quebraria. As duas mutações correspondentes estão registradas em `1_task.md`. Com isso, a recusa da validação enquanto falta um lançamento fica provada por teste, e não só pela forma da consulta.
- **Os comentários novos da 0077 (linhas 5 e 6)** dizem quando o gatilho precisa ser revisto: se o artefato aplicado passar a ser editável, ou se surgir um novo modo de prova no papel. Isso ajuda a regra 70, item 2a, a continuar valendo no futuro.
- **O teste renomeado em `aprovar-com-discursiva.int.test.ts`** e a reordenação em `packages/shared/src/index.ts` não mudam comportamento.
- **Documentos da tarefa** (`1_task.md`, `cenarios.md`, `techspec.md`): estão de acordo com o código. As recomendações da minha 1ª rodada foram encaminhadas a tarefas concretas: não somar níveis nem mostrar nível como pontuação vai para a 12.0 e a 13.0, e a rubrica pendente, com aprovação registrada e rejeição, vai para a 4.0.

Bloqueantes: nenhum.

Recomendações:
- Na tarefa 4.0, confira que o cartão Rubrica nasce pendente, com autor, data e rejeição com justificativa (regra 70, item 3). O registro está em `1_task.md`, mas só valida quando a 4.0 for auditada.
- Nas tarefas 12.0 e 13.0, as telas do lançamento e do aluno não podem mostrar nível somado nem nome de nível como nota sugerida (D55).

## infra-guardian · 2ª rodada · APROVADO · 2026-12-13 03:34:28 · `tasks/prd-assistente-e-papel-na-discursiva/1_task.md`

VEREDITO: APROVADO
Caminho quente tocado: migration (só o corpo da função do gatilho da validação do lote)
Rate limit: ok (a tarefa não cria rota nova)
Fila e prioridade: ok (a tarefa não cria job)
Concorrência: protegida (o `FOR SHARE` em `correcao_discursiva` não mudou desde a rodada aprovada)
Índice e paginação: ok
Degradação de IA: não se aplica
Migration: compatível
Métrica e alerta: ok (não há rota nem job novo no caminho quente)
Bloqueantes: nenhum

O que conferi no diff desde a 1ª rodada:

- **Filtro novo do ano no artefato:** `packages/core/drizzle/0077_discursiva_no_papel.sql`, linha 36. A leitura agora filtra também `art."ano_letivo_id" = NEW."ano_letivo_id"`.
  - **Não deixa o lote passar sem pedir lançamento.** O medo era o artefato ficar vazio por ser de outro ano. Isso não acontece: a validação está presa à aplicação pela chave `(escola, ano, aplicação)`, e a aplicação está presa ao artefato pela chave `atividade_aplicada_artefato_do_ano_da_escola_fk` `(escola, ano, artefato)`. Os três têm sempre o mesmo ano.
  - **A busca usa índice.** Ela desce pelo índice único `artefato_escola_ano_id_unico` `(escola_id, ano_letivo_id, id)` e lê uma tabela só, sem junção. Por isso não depende da estimativa do planejador quando a escola ou o lote acabaram de nascer.
- **Migration:** continua só `CREATE OR REPLACE FUNCTION`, com `lock_timeout` de 5s. Não mexe em tabela, coluna nem índice, e o código anterior continua funcionando com ela.
- **Teste novo de "outras provas no papel na mesma escola"** (`packages/core/src/db/schema/discursiva.int.test.ts`, linha 467): é um teste de integração que só toca o banco e não chama provedor pago. Ele derruba as duas mutações que tiram o `id` da leitura da aplicação e da do artefato.
- **`packages/shared/src/index.ts`:** só mudou a ordem dos exports. Todos os símbolos que eram exportados antes continuam exportados.
- **Renome do teste em `aprovar-com-discursiva.int.test.ts`:** só o título mudou, e o comportamento ficou igual.

Recomendações:
- O gatilho pressupõe que o artefato aplicado nunca muda e que existe um único modo de papel, `papel_foto`. Hoje essas duas premissas estão só em comentário na migration. Quando alguém tocar em `modo` ou na edição do artefato aplicado, vale um teste de esquema ou uma guarda que falhe, para não depender de alguém ler o comentário.

## privacy-guardian · 2ª rodada · APROVADO · 2026-12-13 03:34:40 · `tasks/prd-assistente-e-papel-na-discursiva/1_task.md`

VEREDITO: APROVADO

Campos pessoais tocados: nenhum novo. O diff desta rodada mexe em quatro pontos. O corpo do gatilho `exigir_discursivas_do_lote_corrigidas` ganhou comentários e uma cláusula de escopo. Entrou um teste de integração. Um teste foi renomeado. O `index.ts` do `shared` só teve exports reordenados: o par de `+` e `-` de cada símbolo confere, então nada foi tirado nem acrescentado.
Fora da tabela de dados do docs/lgpd.md: nada. Não há coluna nem tabela nova, e a 0077 continua só trocando o corpo da função.
Autorização por objeto: ok. O gatilho continua lendo tudo a partir de `NEW` (a linha que o servidor grava), sem nenhum valor vindo do cliente. Agora a leitura do `artefato` também filtra por `ano_letivo_id` (`packages/core/drizzle/0077_discursiva_no_papel.sql:36`), o que deixa o escopo mais fechado. Era a recomendação 2 do `tenancy-guardian` na 1ª rodada. O teste novo (`packages/core/src/db/schema/discursiva.int.test.ts`, "com outras provas no papel na mesma escola…") prova que o gatilho lê a aplicação e o artefato pela chave do próprio lote e não pega uma prova vizinha. As mutações registradas em `1_task.md` derrubam esse teste. Esta tarefa não cria rota nova, então a troca de id na URL ainda não se aplica: fica para as tarefas 4.0 e 7.0, como já estava registrado.
Logs: limpos. O diff não acrescenta nenhum log. A mensagem do `RAISE EXCEPTION` não traz id nem conteúdo.
Auditoria: não se aplica a este diff. Nenhuma ação dele exige auditoria (o gatilho só recusa a validação).
Envio externo: nenhum neste diff.
Seed/fixture: sintético. O teste novo usa os construtores `novoCenario` e `aplicacaoNoPapel`, que montam o cenário sem dado real.
Bloqueantes: nenhum. A 1ª rodada não deixou correção exigida, e o diff não abre furo novo.
Recomendações:
- As recomendações de privacidade da 1ª rodada continuam valendo para as tarefas que já as receberam em `1_task.md`. A 7.0 precisa registrar os dois esquemas do lançamento em `apps/api/test/contracts.test.ts`, com `aluno.nome` declarado. A 4.0 precisa pôr no `docs/lgpd.md` que o `enunciado` do cartão Rubrica vai ao provedor. A 8.0 precisa pôr no `docs/lgpd.md` que, no papel, `cega` é sempre `false` e a origem é a folha.

Arquivos auditados:
- packages/core/drizzle/0077_discursiva_no_papel.sql
- packages/core/src/db/schema/discursiva.int.test.ts
- apps/api/src/atividade/discursiva/aprovar-com-discursiva.int.test.ts
- packages/shared/src/index.ts
- tasks/prd-assistente-e-papel-na-discursiva/1_task.md
