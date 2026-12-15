# Achados das revisões — `tasks/correcoes/2026-12-15-explain-itens-da-semana.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## privacy-guardian · 1ª rodada · APROVADO · 2026-12-15 00:34:37 · `tasks/correcoes/2026-12-15-explain-itens-da-semana.md`

VEREDITO: APROVADO

Campos pessoais tocados: nenhum. A correção muda só o teste `apps/api/test/semana-itens.int.test.ts` e o registro da tarefa `tasks/correcoes/2026-12-15-explain-itens-da-semana.md`. Nenhuma migration, esquema, repository, DTO ou rota mudou.

Fora da tabela de dados do docs/lgpd.md: nada. Não entrou campo novo.

Autorização por objeto: ok. O escopo não mudou e ficou mais apertado no teste. Antes, o teste aceitava `entrega_pkey` só com `id = (SubPlan)` e recusava qualquer outro índice. Agora aceita os quatro índices que acham a linha pelo id e passa a exigir `escola_id = '<escola>'` na condição dos três compostos. A subconsulta continua obrigada a descer pelo `entrega_turma_idx`, com escola e turma, e nenhum `Seq Scan` é aceito. Ler o ano inteiro pelo `entrega_ano_idx` sem o id continua recusado, e o novo caso unitário prova isso.

Logs: limpos. O diff não tem nenhuma chamada de log. A mensagem das asserções (`resumo`) leva o plano do `EXPLAIN` com UUIDs de fixture, só no teste.

Auditoria: não se aplica. Nenhuma ação que a regra 20.10 manda auditar foi criada ou alterada.

Envio externo: nenhum. Não há chamada a provedor de IA nem a serviço de terceiro.

Seed/fixture: sintético. O teste usa o `SessaoFixtures` que já existia. Os valores novos são só strings de plano montadas com `a.escolaId` e `a.anoLetivoId` da fixture.

Bloqueantes: nenhum

Recomendações:
- O nome `conferirSeForBuscaPeloId` mistura duas coisas: retorna se o índice está na lista e também faz asserções. Um nome como `aceitarBuscaDoLotePeloId` deixaria mais claro que ela pode falhar. É só nome e não afeta a regra 20.
- Pergunta de fechamento: a correção não muda o que o sistema guarda sobre o aluno nem para onde envia. A resposta continua com o arquivo do titular e a lista de compartilhamento que já existem (`apps/api/test/arquivo-do-titular.int.test.ts`), e este diff não tocou neles.

## tenancy-guardian · 1ª rodada · APROVADO · 2026-12-15 00:34:40 · `tasks/correcoes/2026-12-15-explain-itens-da-semana.md`

VEREDITO: APROVADO

Tabelas verificadas: `entrega` (mudança só no teste, sem tabela, migration ou índice novo). Conferi no esquema que os índices aceitos existem, em `packages/core/src/db/schema/entrega.ts`, linhas 73, 74 e 108. Todos começam por `escola_id`, menos a chave primária.

Queries verificadas: `SemanaRepository.consultasDosItens` (a consulta `lotes`) pelo `EXPLAIN` do teste. Nenhum código de produção mudou e nenhum endpoint mudou. O escopo continua sendo cobrado em dois lugares:
- **A subconsulta** tem de usar o `entrega_turma_idx`, com `escola_id` e `turma_id` na condição.
- **A busca do lote pelo id**, quando usa um dos três índices compostos, tem de ter `(escola_id = '<escola do token>'::uuid)` e `(id = (SubPlan n))` na condição. Antes, essa busca só era aceita pela chave primária.

O índice do ano lido sem o id continua recusado, e o `Seq Scan` também.

Teste de isolamento: presente e efetivo. O caso entre escolas da Semana, por volta da linha 429 de `apps/api/test/semana-itens.int.test.ts`, não foi tocado. O caso novo, que testa só a função de conferência, prova as duas exigências por recusa: um índice composto sem a escola tem de falhar, e um nó sem o id da subconsulta também. Sem a cláusula da escola no composto, o caso quebra.

Bloqueantes: nenhum

Recomendações:
- `apps/api/test/semana-itens.int.test.ts:43`: para a `entrega_pkey`, a condição era conferida por regex ancorada (`^\(id = \(SubPlan \d+\)\)$`) e agora não é mais. Hoje não faz diferença, porque a chave primária só tem a coluna `id`. Se quiserem manter o rigor de antes, basta ancorar a regex quando o índice for `entrega_pkey`.

## infra-guardian · 1ª rodada · APROVADO · 2026-12-15 00:34:44 · `tasks/correcoes/2026-12-15-explain-itens-da-semana.md`

VEREDITO: APROVADO
Caminho quente tocado: nenhum (a correção mexe só no teste do `EXPLAIN` da consulta `lotes` da Semana; nenhum código de produção, migration ou índice mudou)
Rate limit: ok (fora do escopo, nada mudou)
Fila e prioridade: ok (fora do escopo, nada mudou)
Concorrência: protegida (nenhuma escrita nova)
Índice e paginação: ok. Os quatro índices aceitos na busca do lote pelo id existem em `packages/core/src/db/schema/entrega.ts:73,74,108` e na `0022_mvp_apresentacao.sql:138,139,431`, e todos levam o `id`. O teste agora exige `id = (SubPlan n)` em todos e a escola na condição nos três compostos, o que é mais rígido que antes. A subconsulta continua obrigada a descer pelo `entrega_turma_idx`, com escola e turma, e nenhum `Seq Scan` passa. Recusar o `entrega_ano_idx` sem o id impede aceitar a leitura do ano inteiro.
Degradação de IA: não se aplica
Migration: não se aplica
Métrica e alerta: ok (sem caminho quente novo)
Bloqueantes: nenhum
Recomendações:
- `apps/api/test/semana-itens.int.test.ts:42`: a regra da `entrega_pkey` deixou de ser presa ao texto inteiro. Antes era `^\(id = \(SubPlan \d+\)\)$` e agora só procura o trecho em qualquer parte da condição. O risco prático é nulo, mas vale manter as âncoras no caso da chave primária, para que ela continue aceitando só a busca pelo id da subconsulta.
- `apps/api/test/semana-itens.int.test.ts:499`: `conferirSeForBuscaPeloId` também é chamada nos nós da `atividade_aplicada`. Ali ela não aceita nada, porque a lista só tem índices da `entrega`, mas chamar a função só quando `tabela === 'entrega'` deixa a intenção mais clara.
- Ponto anterior a esta correção, que ela não muda: o caso do `EXPLAIN` mede com `analyze` depois de semear e de tirar as outras escolas. A consulta `lotes` junta tabelas e roda logo depois de o lote nascer. Fica para a retro avaliar se precisa de uma medida com a escola fora da estatística (item 7 da auditoria).

## test-engineer · 1ª rodada · APROVADO · 2026-12-15 00:35:25 · `tasks/correcoes/2026-12-15-explain-itens-da-semana.md`

VEREDITO: APROVADO

**Cenários exigidos** (é uma correção que mexe só no teste):
- **Reprodução:** o nó que derrubou a esteira, a busca do lote pelo id pelo `entrega_escola_id_unico` com a escola e `id = (SubPlan 1)`, agora é aceito.
- **Caminho feliz:** a busca pela `entrega_pkey` com `id = (SubPlan n)` continua aceita, como antes.
- **Bordas reais do empate no planejador:**
  - o `entrega_escola_id_aplicacao_unico` e o `entrega_ano_idx` aceitos com o id e com a escola;
  - o `entrega_ano_idx` sem o id na condição, que lê o ano inteiro, recusado;
  - o `entrega_turma_idx` devolvido (`false`) para a asserção da turma.
- **Isolamento:** nos índices compostos, a escola tem de estar na condição. Sem ela, o caso é recusado.
- **Escopo:** a subconsulta continua obrigada a descer pelo `entrega_turma_idx` com escola e turma, e nenhum `Seq Scan` é aceito.

**Cobertos:**
- **Pelo caso novo** "a busca do lote pelo id aceita os índices que acham a linha pelo id…" (`apps/api/test/semana-itens.int.test.ts:432-446`):
  - os quatro índices aceitos com o id e a escola;
  - o índice da turma devolvido para a outra asserção;
  - três recusas: composto sem a escola, composto sem o id, e `pkey` com um id que não vem da subconsulta;
  - o ano inteiro sem o id, recusado.
- **Pelo caso do `EXPLAIN`** (linhas 448-513): o plano real usa a função nova e mantém as asserções do `entrega_turma_idx` e do `Seq Scan`.
- **As cinco mutações**, conferidas contra o `git diff`. Cada cláusula nova tem um bloco, e cada bloco fica vermelho pelo motivo certo:
  - sem a exigência do id, o caso de composto sem id deixa de lançar;
  - sem a exigência da escola, o caso de composto sem escola deixa de lançar;
  - com a escola exigida também na `pkey`, o primeiro caso lança;
  - sem o `entrega_escola_id_unico` na lista, a função devolve `false` e o `toBe(true)` falha;
  - sem a chamada no `EXPLAIN`, o nó da `pkey` cai no `toContain(['entrega_turma_idx'])`.

  `--faltando` dá 0, e nenhum código de produção mudou.
- **Índices da `entrega`, conferidos nas migrations:** `pkey`, `(escola_id,id)`, `(escola_id,id,atividade_aplicada_id)` e `(escola_id,ano_letivo_id,id)` são todos os que acham a linha pelo id. O `entrega_justificativa_idx` também é `(escola_id,id)`, mas é parcial (`justificativa is not null`), e a consulta não satisfaz esse predicado.
- **Rodei o arquivo:** `npx vitest run apps/api/test/semana-itens.int.test.ts` passou 20 de 20.
- Não há `.skip`, teste comentado, mock nem chamada a provedor de IA. Não há operação concorrente envolvida.

**Bloqueantes:** nenhum.

**Recomendações:**
1. **Escola de outro tenant:** a exigência compara com o uuid exato da escola A (`semana-itens.int.test.ts:44`), o que está certo. Mas nenhum caso passa um composto com o uuid de outra escola. Se alguém afrouxar a checagem para `/escola_id = /`, nenhum teste fica vermelho. Vale um `expect(conferir('entrega_escola_id_unico', "((escola_id = '<uuid de b>'::uuid) AND (id = (SubPlan 1)))")).toThrow()`.
2. **Ramo composto só no caso sintético:** no plano real, o ramo composto só foi provado à mão, com o `drop constraint entrega_pkey cascade` dentro da transação desfeita. Não deixe esse `drop` no teste: ele trava a tabela `entrega` para as outras suítes. O caso sintético basta. Registro só para a retro: o caso do `EXPLAIN` local provavelmente passa pelo ramo da `pkey`.
3. **Fragilidade parecida que continua:** o `lote` da subconsulta segue preso ao `entrega_turma_idx` (linha 483 e 506). Os índices únicos parciais `entrega_um_pendente_por_aplicacao`, `entrega_um_aprovado_por_aplicacao` e `entrega_um_lote_por_aplicacao` são `(escola_id, atividade_aplicada_id)`. Se o planejador um dia empatar a subconsulta com um deles, a esteira cai do mesmo jeito. A correção diz, com razão, que isso está fora do escopo. Vale anotar no `TODO.md` junto da fragilidade já registrada.
4. **Nome do caso:** o nome do caso novo é longo e repete o que os comentários já dizem. "aceita a busca do lote pelo id por qualquer índice que tenha o id, com a escola no composto" basta.

## test-engineer · 2ª rodada · APROVADO · 2026-12-15 00:58:03 · `tasks/correcoes/2026-12-15-explain-itens-da-semana.md`

VEREDITO: APROVADO

Cenários exigidos (esta é uma correção que só muda teste; não há regra de negócio nova):
- **Caminho feliz:** a busca do lote pelo id da subconsulta é aceita por qualquer um dos quatro índices que acham a linha pelo id: a chave primária, os dois índices únicos com escola e id, e o índice do ano letivo.
- **Borda: o nó da esteira 49444770596.** É o índice único de escola e id, com a escola na condição. Tem de passar.
- **Borda: a chave primária com algo além do id.** Uma condição a mais junto do id da subconsulta tem de ser recusada. Essa brecha existia antes desta rodada.
- **Borda: o índice do ano letivo lendo o ano inteiro**, sem o id na condição. Tem de ser recusado.
- **Isolamento:** um índice composto com a escola B na condição, ou sem escola nenhuma, tem de ser recusado. Não basta aparecer "escola_id": tem de ser a escola do caso, pelo uuid.
- **Delimitação:** a exceção vale só para os nós da tabela de entregas, e a subconsulta continua tendo de descer pelo índice da turma.
- **Permissão:** não se aplica. Não há rota nem papel nesta correção.

Cobertos:
- Os itens acima estão no caso "a busca do lote pelo id aceita os índices que acham a linha pelo id…", em `apps/api/test/semana-itens.int.test.ts`. Os aceitos estão nas linhas 440-445. Os recusados estão nas linhas 446-452, incluindo os dois novos: a escola B no composto (447) e a chave primária com uma condição a mais (450).
- O caso do `EXPLAIN` (linhas 505-514) chama a exceção só para a tabela de entregas. Ele continua exigindo a subconsulta no índice da turma e nenhum `Seq Scan`.
- Conferi cada cláusula nova do diff contra a seção "Mutações". Cada uma tem bloco que chega a ela e falha pelo motivo certo:
  - Âncora `^…$` na chave primária (linha 44): blocos 4 e 5. O bloco 5 cai na linha 450.
  - O desvio que separa a chave primária dos compostos (linha 43): bloco 6. Trocado por `'nenhum'`, a chave primária cai no caminho dos compostos e a linha 440 lança erro por falta da escola.
  - A escola agora exigida em todo composto (linha 48): blocos 2 e 3. O bloco 3, com o padrão afrouxado para `/escola_id = /`, cai na linha 447, a da escola B.
  - O id da subconsulta exigido nos compostos (linha 47): bloco 1, que cai na linha 448.
  - O índice único de escola e id na lista (linha 34): bloco 7, que cai na linha 442.
  - O filtro `tabela === 'entrega' &&` (linha 507): blocos 8 e 9. Apontado para a outra tabela, a busca da entrega pela chave primária cai na asserção do índice da turma. O documento diz com franqueza que tirar só esse termo não muda o resultado, e o bloco 9 prova o que importa.
- Não há `.skip`, nem mock, nem IA, nem concorrência envolvida.
- O TODO.md registra as duas recomendações da 1ª rodada, cada uma com dono.

Bloqueantes: nenhum.

Recomendações:
- O ramo dos índices compostos dentro do `EXPLAIN` real só é provado pelo caso sintético das linhas 437-453. No banco local o plano passa pela chave primária. Isso já está registrado na tabela de recomendações do documento (test-engineer, 1ª rodada) e não pede mudança agora.
- No documento da correção, `tasks/correcoes/2026-12-15-explain-itens-da-semana.md`, a linha `falha:` do bloco 3 começa no meio de uma interpolação (`b.escolaId}'::uuid) …`). Funciona, porque a ferramenta casa por trecho, mas fica difícil de ler. Um trecho que comece em `'entrega_escola_id_unico', \`((escola_id = '${b` seria mais claro.

Não rodei o teste de integração nesta rodada. O verde e as nove mutações vêm do portão da tarefa e da estabilidade registrada no documento, 20 de 20 no arquivo inteiro.
