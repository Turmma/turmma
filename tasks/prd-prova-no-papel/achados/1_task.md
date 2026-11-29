# Achados das revisões — `tasks/prd-prova-no-papel/1_task.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## conformidade-reviewer · 1ª rodada · APROVADO · 2026-11-29 06:07:49 · `tasks/prd-prova-no-papel/1_task.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum é novo nem foi alterado. A tarefa não toca `nota` nem `correcao`. Todos com autor humano? Sim. Os caminhos que já existiam continuam iguais, e a prova no papel nem chega à correção pelo código anterior. O gatilho `atividade_aplicada_encerrar_papel` em `packages/core/drizzle/0070_prova_no_papel.sql` impede que ela seja encerrada sem a marca `educa.encerra_papel`. A lista de vencidas e `encerrarPeloLimite` também a deixam de fora (`packages/core/src/atividade/provas-vencidas.repository.ts`, `packages/core/src/atividade/encerramento.ts:92`). A resposta lida exige autor humano da escola: o check `resposta_atividade_origem_e_autor_juntos` e o gatilho `resposta_atividade_registrada_por_da_equipe` (`exigir_equipe_da_escola`) cuidam disso. O caso `quem registra é professor ou coordenação da escola…` prova que o aluno e a pessoa de outra escola são recusados.

Decisão autônoma sobre aluno: ausente. A rotina que encerra as provas vencidas deixa de agir sobre o papel. A anulação, que conta como erro, só existe com `origem` `conferida` ou `manual`: a leitura sozinha não a produz (check `resposta_atividade_anulada_valida`, provado pelo caso `a anulada conta como erro…`). E a correção continua indo para o lote com validação humana (D33, D56), sem mudança nesta tarefa.

Aprovação registrada: ok. Nenhuma saída de IA é nova. A leitura da folha é algoritmo determinístico, sem modelo (D83, D89), e a AIA da correção de objetiva foi reaberta para o papel (`docs/aia/correcao-de-objetiva.md` §1.10). A exceção da D47 não aparece fora do tutor.

Supervisão do tutor: ok. A tarefa não toca o tutor.

Autonomia declarada e visível: sim, e nada mudou. A tarefa não cria nem altera agente.

Os outros pontos da regra 70, um a um:
- **Item 7, supervisão não é vigilância:** nenhuma coluna de comportamento, tempo ou navegação. O papel não tem saída da aba.
- **Item 2a e D55, sem nota em discursiva e redação:** `resposta_atividade` continua só objetiva. A única coluna de texto nova é `origem`, presa a três valores fixos. O caso de D55 em `mvp-tables.int.test.ts` passa a ignorar essa coluna, mas confere a definição do check em seguida.
- **Item 8 e D45, medir o professor:** `registrada_por` fica fora do arquivo do titular (D85). O `docs/lgpd.md:63` diz que esse dado nunca é somado por professor. Nenhuma tela e nenhum indicador nesta tarefa.
- **Tela:** a tarefa não tem tela nem fotos.

Bloqueantes: nenhum.

Recomendações:
1. `packages/core/src/db/schema/mvp/mvp-tables.int.test.ts:1222`: hoje o teste confere a definição do check de `origem` com `toContain`. Hoje isso já trava um quarto valor, mas compararia a definição inteira com `toEqual`. Assim o caso de D55 não depende de onde fica o trecho procurado.
2. `resposta_atividade.registrada_por` passa a dizer qual professor lançou cada resposta. Quando a F12 trouxer os indicadores de professor, vale um caso que prove que nenhuma consulta de indicador agrega por `registrada_por` (D45, D64). Hoje isso só está escrito em `docs/lgpd.md:63`.
3. A origem `conferida` registra quem conferiu e quando, mas não o recorte que o professor viu na tela. A AIA §1.10 já admite isso. Nas tarefas do registro da validação (7.0 em diante), confira que o registro da D56 deixa essa limitação visível à coordenação, para que "conferida" não seja lida como prova do que ele viu.

## tenancy-guardian · 1ª rodada · APROVADO · 2026-11-29 06:07:53 · `tasks/prd-prova-no-papel/1_task.md`

VEREDITO: APROVADO

Tabelas verificadas:
- `versao_da_prova`: tem `escola_id` e `ano_letivo_id`, id UUID v7, e uma FK composta `(escola_id, ano_letivo_id, atividade_aplicada_id)` para a aplicação.
- `folha_resposta`: tem `escola_id` e `ano_letivo_id`, id UUID v7, a FK composta para a aplicação e a FK `(escola_id, aluno_id)` para o usuário com `on delete cascade`. A FK da versão é `(escola_id, atividade_aplicada_id, versao)`. O código é único por escola e só há uma folha ativa por aluno e aplicação. O índice `(escola_id, aluno_id)` começa pelo escopo.
- `atividade_aplicada.modo/versoes` e `resposta_atividade.origem/registrada_por/anulada`: são colunas novas em tabelas que já têm escopo. `registrada_por` passa pelo gatilho `exigir_equipe_da_escola`, que exige o mesmo `escola_id` e o papel de professor ou coordenador.

Queries verificadas:
- `ProvasVencidasRepository`: `escolasComProvaVencida` é um `@Unscoped` que já existia, com justificativa, e só ganhou o filtro `modo`. `vencidasDaEscola` e `abertasComJanelaVencidaHa` tiram escola e ano do contexto.
- `EncerramentoDaProvaRepository.lockParaRotina` passou a ler `modo`. `encerrarPeloLimite` é lógica pura, sem consulta.
- `CorrecaoDeObjetivaRepository.respostasPorAluno` mantém escola e ano do contexto.
- `MinhaAtividadeRepository.respostas` e `responder` continuam com `#minha` (escola, ano e aluno da sessão).
- Expurgo: `doAnoEncerradoAlemDoPrazo('folha_resposta')` tem `escola_id` na subconsulta e no `delete`. O `escolaId` vem do job, não do cliente.
- Titular: `folha_resposta`, `resposta_atividade` e `atividade_aplicada` filtram por `t.escola_id` e pelo titular. `codigo` e `registrada_por` ficam de fora.
- Nenhum endpoint novo. Nada aceita `escolaId` do corpo ou da query string.
- Nada da camada rede foi tocado.

Teste de isolamento: presente e efetivo.
- A folha com aluno da escola B é recusada pela FK `folha_resposta_aluno_da_escola_fk`, que tem mutação.
- Folha e versão de outro ano letivo são recusadas, com mutação nas duas FKs.
- O professor da B em `registrada_por` é recusado; a mutação do `WHEN` e a do nome da restrição quebram o caso.
- O mesmo código passa em outra escola.
- O expurgo de A não toca a folha de B.
- A rotina das vencidas não lista o papel.

Bloqueantes: nenhum.

Recomendações:
1. `packages/core/drizzle/0070_prova_no_papel.sql:90`: a consulta do gatilho `exigir_envio_papel_na_prova_no_papel` lê a aplicação só pelo `id`:
   ```sql
   PERFORM 1 FROM "atividade_aplicada" WHERE "id" = NEW."atividade_aplicada_id" AND "modo" = 'papel_foto';
   ```
   Como o gatilho é `BEFORE`, ele responde antes da FK composta da tentativa. Uma tentativa com o `atividade_aplicada_id` de uma prova no papel de outra escola recebe `23514 tentativa_atividade_envio_do_modo` em vez do `23503` da FK. Essa diferença confirma que o id existe. Hoje ninguém alcança isso: o único `insert` de tentativa (`comecar`) só roda depois de `prova` achar a aplicação na turma do aluno. Para não depender disso nas tarefas que criam tentativa do papel (3.0 em diante), acrescentar `"escola_id" = NEW."escola_id" AND` à consulta. A busca continua pela chave primária e o custo é o mesmo.
2. `apps/api/test/arquivo-do-titular.int.test.ts:1407`: o caso "a folha de outra escola não entra" não quebra se a cláusula `t.escola_id` for removida. O `usuario.id` é chave primária global, então o filtro pelo titular já separa as escolas, e a tarefa declara isso como termo sem bloco. O isolamento real vem da FK `(escola_id, aluno_id)`, provada em `prova-no-papel.int.test.ts`. Sugestão: o nome do caso deixar claro que é regressão e não prova da cláusula, ou citar ali que quem prova é a FK.

## privacy-guardian · 1ª rodada · APROVADO · 2026-11-29 06:08:26 · `tasks/prd-prova-no-papel/1_task.md`

VEREDITO: APROVADO

A tarefa 1.0 passa pela regra 20 sem nenhum bloqueante. Ela só mexe em banco, retenção e arquivo do titular, e não abre rota nova, envio externo, arquivo ou log.

**Campos pessoais tocados:**
- `folha_resposta` inteira: aluno, versão, `codigo` do QR, `criada_em`, `substituida_em`.
- `resposta_atividade`: `origem`, `registrada_por` (professor como autor) e `anulada`; `alternativa` passa a aceitar nulo, que é o branco.
- `atividade_aplicada`: `modo` e `versoes`, que não são de pessoa.
- `versao_da_prova` não tem pessoa e está classificada como tal.

**Fora da tabela de dados do docs/lgpd.md:** nada. As linhas 62 e 63 de `docs/lgpd.md` já trazem a folha, as versões, a origem e `registrada_por`, com finalidade e retenção. Nenhum campo proibido para aluno entra.

**Autorização por objeto:** ok. Não há rota nova. No banco:
- As FKs compostas recusam folha de aluno de outra escola, de outro ano ou de versão que a prova não tem.
- O gatilho `resposta_atividade_registrada_por_da_equipe` recusa aluno e pessoa de outra escola como autor.
- No lado do aluno, a leitura das respostas (`minha-atividade.repository.ts:120`) não lê `origem`, `registrada_por` nem `anulada`. A linha em branco sai da lista (`:357`), como a §7b manda.

**Logs:** limpos. Nenhuma chamada de log nova no diff. As mensagens dos gatilhos não carregam dado de ninguém.

**Auditoria:** não se aplica nesta tarefa. Ela não tem leitura pela coordenação, exportação, nota nem aprovação. As ações `prova_papel.*` da §7 ficam para as tarefas que criam as rotas.

**Envio externo:** nenhum. A tarefa não usa IA nem provedor.

**Seed/fixture:** sintético ("Pessoa sintética", "Escola sintética do papel", `Aluno`/`Colega`, códigos aleatórios).

**Ciclo de vida e arquivo do titular:**
- **Expurgo:** a folha é `trabalho_do_aluno` (`classificacao.ts`) e tem passo próprio antes da tentativa (`expurgo-da-escola.repository.ts:53` e `:292`). Faz sentido, porque o aluno que faltou tem folha e não tem tentativa. O teste prova as duas folhas saindo, a versão da prova ficando, e o ano dentro do prazo e a escola B sem perder nada.
- **Eliminação:** a folha sai em cascata com o aluno (`on delete cascade`), com teste de banco.
- **Arquivo do titular:** a folha entra sem o `codigo` (`leitura-do-titular.ts:357-364`). O teste procura o valor do código no JSON inteiro, nas duas versões. `origem` e `anulada` entram nas duas versões e `registrada_por` fica fora (D85): o teste confirma que o id do professor não aparece no JSON. A folha de outra escola, com o mesmo código e o mesmo nome, não entra.

**Pergunta de fechamento:** responde. Se a secretaria pedir tudo sobre um aluno, o arquivo traz as folhas impressas para ele (versão e datas, a substituída também) e as respostas com a origem e a anulada. Nada disso vai a terceiro.

**Testes:** rodei os de unidade de `leitura-do-titular.test.ts`, `architecture.test.ts`, `tabelas-do-nucleo.test.ts` e da classificação: 7 arquivos, 123 testes, todos passaram. Não rodei os de integração (titular, expurgo, banco), que precisam do Postgres.

**Bloqueantes:** nenhum.

**Recomendações:**
1. **O professor não acha no próprio arquivo as respostas que ele lançou.** `resposta_atividade.registrada_por` não entra no arquivo de quem registrou. O item 2 do critério (`leitura-do-titular.ts:20-23`) diz que, quando o titular é o autor, a linha entra só com o ato. A §7 da techspec só tira essa coluna do arquivo do aluno. Há precedente para ficar fora (`tempo_adicional.concedido_por`). Ainda assim, vale decidir de forma explícita se o arquivo do professor ganha uma leitura `where registrada_por = titular`, só com id, aplicação, questão e data, sem a letra. Registrar a decisão na linha 63 do `lgpd.md`.
2. **O id do professor eliminado continua nas respostas.** `registrada_por` não tem FK nem é anulado na eliminação, como `aplicada_por` e `concedido_por`. Sobra um uuid órfão, sem pessoa por trás. Vale uma frase na linha 63 do `lgpd.md` dizendo isso, como a linha 108 já faz para a licença, para quem atender um pedido do professor no futuro.
3. **Os testes do arquivo e do expurgo gravam o código sem passar pela regra dele.** Eles montam o código com `randomUUID` cortado em 12 caracteres, que não é o base32 de Crockford de `crypto.randomBytes` descrito no schema. Não afeta a privacidade agora. Quando a 2.0 trouxer o gerador real, os testes devem usá-lo.

## infra-guardian · 1ª rodada · REPROVADO · 2026-11-29 06:08:31 · `tasks/prd-prova-no-papel/1_task.md`

VEREDITO: REPROVADO
Caminho quente tocado: prova | migration | fila
Rate limit: ok (esta tarefa não cria rota nem limite)
Fila e prioridade: ok (a rotina das vencidas continua no `worker-lote`, com uma transação por aplicação; o papel sai antes do `limit` do lote, então o papel vencido não toma a vaga da online)
Concorrência: protegida (código único por escola; uma folha ativa por aluno e aplicação pelo índice parcial; o segundo insert é recusado no banco, e o teste prova isso)
Índice e paginação: ok (`folha_resposta` tem `(escola_id, codigo)`, `(escola_id, atividade_aplicada_id, aluno_id)` parcial e `(escola_id, aluno_id)`. O gatilho da origem lê a tentativa por `tentativa_atividade_uma_por_aluno`, chave exata. O gatilho do envio lê a aplicação pela PK. O filtro `modo` fica como resíduo sobre `atividade_aplicada_prova_aberta_idx`.)
Degradação de IA: não se aplica
Migration: bloqueante
Métrica e alerta: ok (nenhum alerta novo; o medidor `prova.aberta_alem_do_fim` deixa de contar o papel; a volta do código tem seção no runbook)

Bloqueantes:
- `packages/core/drizzle/0070_prova_no_papel.sql:4`
  - **O que está errado.** O cabeçalho diz que, a partir do staging, o `VALIDATE` "vai para arquivo próprio (`TODO.md`)". Esse registro não existe: o `TODO.md` não tem nenhuma linha sobre a 0070 nem sobre a prova no papel, e não foi alterado nesta tarefa.
  - **Por que pesa.** A migration valida quatro checks em `resposta_atividade` (`origem_valida`, `origem_e_autor_juntos`, `alternativa_nula_so_com_origem`, `anulada_valida`) na mesma transação do `ADD CONSTRAINT … NOT VALID`. Durante cada `VALIDATE`, a tabela fica sob `ACCESS EXCLUSIVE` e o `PUT` da prova online para. A regra 80, item 8, aponta `Resposta` como uma das primeiras tabelas que crescem. A 0070 também valida checks em `tentativa_atividade` (`papel_sem_limite`, `envio_valido`).
  - **Por que o precedente não basta.** A 0068, a 0062 e a 0036 só passaram porque a dívida ficou registrada no `TODO.md`, com dono. Aqui a trava na tabela que cresce com aluno fica sem registro, e o comentário da migration afirma um registro que não existe.
  - **Correção exigida.** Incluir a 0070 na lista do `TODO.md` (o item da linha 318, que hoje cita 0057, 0064, 0067 e 0068). O texto deve nomear os quatro `VALIDATE` de `resposta_atividade` e os dois de `tentativa_atividade`, validados com a escrita parada. Deve dizer que, a partir do staging, o `VALIDATE` vai em migration própria, fora do `migrar` e fora do horário letivo, e quem é o dono.

Recomendações:
- **`modo` mutável.** Hoje nada impede mudar `atividade_aplicada.modo` depois que já existem tentativas. Um `UPDATE` de `online_objetiva` para `papel_foto` (ou o contrário) deixaria tentativas e respostas fora das invariantes que os gatilhos guardam. Vale um gatilho ou check que torne `modo` (e `versoes`) imutáveis depois da criação, na tarefa que gravar a aplicação do papel.
- **Envio `papel` na tentativa online.** O gatilho `tentativa_atividade_envio_do_modo` só dispara com `envio IS DISTINCT FROM 'papel'`. Uma tentativa de aplicação online, sem `limite_base_em`, ainda pode receber `envio = 'papel'`. A recusa no sentido inverso, só `papel` em aplicação `papel_foto`, fecha o par.
- **Papel vencido esquecido.** `escolasComProvaVencida` roda a cada minuto e percorre o índice parcial das abertas. O papel vencido e nunca encerrado continua no índice e é descartado só pelo filtro. Com o volume de hoje não pesa; se o papel esquecido virar comum, acrescentar `modo` ao predicado do índice parcial.
- **Medição da carga.** A rodada da 1.5 vale só como comparação entre as duas versões, sem o `cpu.stat` das APIs e com o compose de teste de pé, como a própria tarefa admite. Repetir com as três condições do runbook antes de citá-la como capacidade.

Rodei `packages/core/src/db/schema/prova-no-papel.int.test.ts` e `apps/worker/test/encerrar-provas.int.test.ts` no projeto `integracao`: 67 de 67 passaram. Nenhum teste chama provedor pago.

## revisor-geral · 1ª rodada · APROVADO · 2026-11-29 06:08:38 · `tasks/prd-prova-no-papel/1_task.md`

VEREDITO: APROVADO

Escopo: respeitado

Aderência à Tech Spec: ok. As três divergências já estão escritas na `techspec.md` (§3, os dois parágrafos depois do bloco; §7c, o parágrafo depois da tabela) e no `cenarios.md` (o parágrafo depois da tabela do §1). O `encerrarProva` com `set_config` (tarefa 7.0) e os contratos e o `folha.ts` (tarefa 2.0) ficaram de fora. O tipo `ModoDaAplicacao` no core avisa que o contrato compartilhado entra com a 2.0.

Portão local: carimbo válido. O `conferir` respondeu "portão local válido para o código atual (typecheck, lint, segredo, dependencias, unidade, alvo)".

Bloqueantes: nenhum

Recomendações:
1. **"Arquivos previstos" diz uma coisa e o diff faz outra.**
   - `packages/core/src/atividade/encerramento.repository.ts` ganhou `modo` no `lockDaRotina`. É código de produção, cabe na subtarefa 1.3, mas não está na lista nem na tabela de divergências.
   - O `apps/api/test/architecture.test.ts` está previsto como alterado e não mudou. A subtarefa 1.2 fala em "as exceções do architecture.test.ts". Não precisou de exceção, porque as duas tabelas têm `escola_id` e estão classificadas, mas falta uma linha no documento dizendo isso.
2. **O gatilho `tentativa_atividade_envio_do_modo` só cobre um sentido.** A aplicação `papel_foto` só aceita tentativa com `envio = 'papel'`, mas nada impede uma tentativa com `envio = 'papel'` numa aplicação online. O `WHEN NEW.envio IS DISTINCT FROM 'papel'` nem dispara nesse caso (`packages/core/drizzle/0070_prova_no_papel.sql:97-99`). A §3 não pede a outra direção, então não bloqueia. Vale levar ao Arquiteto antes da 3.0: essa tentativa faria o gatilho da origem exigir `origem` nas respostas online dela.
3. **O comentário do schema descreve o gatilho errado.** Em `packages/core/src/db/schema/resposta-atividade.ts:268` está escrito que o gatilho "exige `origem` em toda resposta de aplicação `papel_foto`". O gatilho lê a tentativa com `envio = 'papel'`, não o modo da aplicação. Hoje os dois dão o mesmo resultado só por causa do gatilho da tentativa. A frase deve dizer o que o código faz, como a própria migration diz (linha 10).
4. **A carga vale como comparação, não como registro.** Na rodada da 1.5 o `cpu.stat` das duas APIs não foi lido (condição 3 do runbook), e o hash ficou no limite de ~35 ms. O próprio documento já diz isso. Fica para o `infra-guardian` decidir se aceita.
5. **A troca na guarda da D55 precisa do aval do `conformidade-reviewer`.** Em `packages/core/src/db/schema/mvp/mvp-tables.int.test.ts:1218`, o caso "não há coluna de texto" passou a excluir `origem`. Em troca, ele confere a definição do check de três valores. A troca parece justa, mas a guarda é dele.

## test-engineer · 1ª rodada · REPROVADO · 2026-11-29 06:11:06 · `tasks/prd-prova-no-papel/1_task.md`

VEREDITO: REPROVADO

**Cenários exigidos:**
- Caminho feliz: o papel válido (versões 1 e 4, só embaralhando alternativas), o branco lido, a anulada conferida, a folha numa versão que existe, a reimpressão depois da substituição.
- Cada check novo da §3 recusa o inválido e deixa passar o válido ao lado (c:13, c:80).
- Os gatilhos do envio (INSERT e UPDATE do envio), da origem (incluindo o `upsert` do código anterior), do encerramento com a marca, e o de `registrada_por` (c:81, c:82).
- Permissão: `registrada_por` com o id de um aluno ou de uma pessoa da escola B é recusado; o professor passa.
- Isolamento:
  - aluno da escola B na folha da A;
  - versão e folha de outro ano letivo da mesma escola;
  - mesmo código de folha em outra escola;
  - folha da B no arquivo do titular da A;
  - expurgo da A não alcança a B.
- Rotina das vencidas (c:78): `escolasComProvaVencida`, `vencidasDaEscola` com mais papéis que o lote, o medidor, e `encerrarPeloLimite` dando `nao_aplicavel`.
- Arquivo do titular (c:86): a folha com versão e datas, sem `codigo`; `origem` e `anulada` nas duas versões; sem `registrada_por`.
- Expurgo da folha junto com a tentativa.
- Quem lê a resposta sem letra: a correção e a rota `prova` do aluno.
- Carga com a 0070, comparada com a base (c:91).
- Casos de borda do domínio: dois alunos com o mesmo nome, matrícula repetida em escolas diferentes, virada de ano, aluno que faltou e tem folha sem tentativa.

**Cobertos:** todas as linhas da tabela "Testes que provam a regra" têm o seu caso, citado pelo nome, e os casos existem. Rodei 415 casos, todos verdes:
- `prova-no-papel.int.test.ts`: 25
- `encerrar-provas.int.test.ts` e `expurgo-da-escola.int.test.ts`: 195
- `arquivo-do-titular.int.test.ts` e `prova-online-aluno.int.test.ts`: 99
- `leitura-do-titular.test.ts` e `architecture.test.ts`: 96

O `--faltando` não aponta nenhuma linha sem bloco. Não há `.skip`, `.only`, teste comentado nem `as any`. Nenhum mock esconde regra: é banco real, num banco descartável montado pelas migrations da pasta, então a mutação da 0070 chega ao caso. A tarefa não usa IA.

Cada asserção olha o que o banco devolve: o código SQL junto com o nome da restrição, o estado lido de volta, contagens, o JSON do arquivo. Conferi as mutações dos gatilhos uma a uma contra os casos (`WHEN`, listas de colunas, função) e cada uma leva a um caso que fica vermelho pela própria regra.

Concorrência: a tarefa não cria operação concorrente. As unicidades (código, uma folha ativa) são do banco e estão provadas pelo segundo insert. As travas `FOR SHARE` e `FOR UPDATE` são da 3.0 em diante, como o documento diz.

**Bloqueantes:**
1. `packages/core/drizzle/0070_prova_no_papel.sql:112`: o gatilho `resposta_atividade_registrada_por_da_equipe` dispara em `AFTER INSERT OR UPDATE OF "escola_id", "registrada_por"`, e o caminho do UPDATE não tem bloco de mutação nem motivo na lista "Termos e linhas sem bloco". O motivo dado para o `UPDATE OF "estado"` vale para outro gatilho.
   - Nenhum caso faz um UPDATE que ponha em `registrada_por` uma pessoa que não pode. O caso `quem registra é professor ou coordenação da escola…` (`prova-no-papel.int.test.ts:346-354`) só faz INSERT. O UPDATE da linha 341 zera `registrada_por`, então o `WHEN` deixa o gatilho de fora.
   - Por isso, trocar para `AFTER INSERT ON` fica verde, e um `update resposta_atividade set registrada_por = <aluno ou pessoa da B>` passa sem ninguém ver. Esse caminho importa: o lançamento por cima com `substituir` (7.0 em diante) reescreve `registrada_por` numa linha que já existe.
   - **Correção exigida:**
     - no caso da linha 346, depois do `por(c.professorId, 1)`, fazer um `update resposta_atividade set registrada_por = <c.alunoId>` e outro com `<outra.professorId>` na mesma linha, cada um esperando `{ codigo: '23503', restricao: 'resposta_atividade_registrada_por_da_escola_fk' }`;
     - acrescentar o bloco `- CREATE CONSTRAINT TRIGGER "resposta_atividade_registrada_por_da_equipe" AFTER INSERT OR UPDATE OF "escola_id", "registrada_por" ON "resposta_atividade"` / `+ … AFTER INSERT ON "resposta_atividade"`, apontando para esse caso;
     - se o `"escola_id"` da lista não puder ser observado (as FKs compostas já impedem a troca de escola), escrever o motivo na lista.

**Recomendações:**
- `prova-no-papel.int.test.ts:351`: o caso do aluno só confere `codigo` `23503`. Confira também `restricao: 'resposta_atividade_registrada_por_da_escola_fk'`, como no caso da escola B. E acrescente o coordenador da escola passando: a função aceita `professor` e `coordenador`, e só o professor é exercitado.
- `1_task.md:62` contra `arquivo-do-titular.int.test.ts:141`: a tabela diz que o que distingue é "matrícula repetida", mas o caso cria o mesmo código e o mesmo nome, sem `credencial_matricula`. Crie a mesma matrícula nas duas escolas ou corrija o texto da linha.
- `expurgo-da-escola.int.test.ts:315`: o comentário do repository diz que o aluno que faltou tem folha e não tem tentativa, e que por isso a folha tem passo próprio. O `folhaDe` sempre cria a tentativa. Um caso com a folha sem tentativa, apagada pelo ano vencido, prova a frase.
- `docs/runbook.md`, "O encerramento automático": a parte "o job falha, repete" não tem caso. O caso citado prova só que o gatilho recusa. Cite o caso que prova o resto ou suavize a frase.
- `encerrar-provas.int.test.ts:253`: o caso do medidor usa a escola compartilhada `a` e espera exatamente 1. Isso depende de os outros casos limparem o que deixaram. Uma escola própria (`montarEscolaComAssistente`), como nos dois casos acima, tira essa dependência.
- A carga da 1.5 (`1_task.md:96-109`) é para o `infra-guardian`. O `cpu.stat` não foi lido, que é a condição 3 do runbook, e a base rodou com a máquina mais carregada (load 3,85 contra 1,48). A rodada vale como comparação com margem larga até o teto de 500 ms (33,0 ms na base, 18,9 ms com a 0070), mas não mostra se o gatilho da origem custa alguma coisa no `PUT`.

Arquivos:
- `packages/core/drizzle/0070_prova_no_papel.sql`
- `packages/core/src/db/schema/prova-no-papel.int.test.ts`
- `apps/api/test/arquivo-do-titular.int.test.ts`
- `apps/worker/test/expurgo-da-escola.int.test.ts`
- `apps/worker/test/encerrar-provas.int.test.ts`
- `tasks/prd-prova-no-papel/1_task.md`

## privacy-guardian · 2ª rodada · APROVADO · 2026-11-29 06:39:11 · `tasks/prd-prova-no-papel/1_task.md`

VEREDITO: APROVADO

Esta rodada cobre só o diff desde a rodada 1 (`.processo/ordens/diff-r2.txt`). A rodada 1 não pediu nenhuma correção, então não havia nada a conferir desse lado.

Campos pessoais tocados: nenhum campo novo. O diff aperta um gatilho já existente e acrescenta testes e documentos sobre colunas que a rodada 1 já tinha aprovado (`resposta_atividade.registrada_por`, `folha_resposta`).

Fora da tabela de dados do docs/lgpd.md: nada novo. Duas recomendações da rodada 1 sobre a linha 63 do `docs/lgpd.md` (a leitura do arquivo do professor por `registrada_por` e o id que fica órfão) estão no `TODO.md`, com o Arquiteto como dono.

Autorização por objeto: ok, e mais forte que na rodada 1.
- O gatilho `exigir_envio_papel_na_prova_no_papel`, em `packages/core/drizzle/0070_prova_no_papel.sql:90`, agora filtra também por `escola_id`. Antes, como o gatilho roda antes da FK composta, ele recusava com o erro próprio dele uma aplicação de outra escola e assim confirmava que ela existia.
- O caso novo em `packages/core/src/db/schema/prova-no-papel.int.test.ts:275-281` prova que a recusa da aplicação de outra escola é igual à de um id inexistente: código e restrição iguais, `23503`. Isso cumpre o item 6 da regra 20.
- Há uma mutação que tira o termo `escola_id` do `PERFORM`, com teste ligado a ela.
- O gatilho `registrada_por_da_equipe` agora também é provado no UPDATE (linhas 353-375 do mesmo arquivo). A troca para um aluno ou para alguém de outra escola é recusada, e para professor ou coordenação da escola passa. Uma mutação tira o UPDATE do gatilho.

Logs: limpos. O diff não acrescenta nenhum log.

Auditoria: nenhuma ação que exija auditoria entra neste diff.

Envio externo: nenhum.

Seed/fixture: sintético.
- `arquivo-do-titular.int.test.ts:1418-1422` cria matrícula `mat-${MARCA}-…`, e a senha é uma sentinela.
- `prova-no-papel.int.test.ts` cria o coordenador com e-mail `@educa.invalid` e o nome "Pessoa sintética". O e-mail fica na `conta` do coordenador, não do aluno.
- O expurgo usa `alunoNovo` sintético.

Ciclo de vida: o caso do expurgo em `apps/worker/test/expurgo-da-escola.int.test.ts:678-680` agora inclui a folha do aluno que faltou, que não tem tentativa. Ele prova que essa folha sai pelo passo próprio `folha_resposta` de `doAnoEncerradoAlemDoPrazo`, e não em cascata com a tentativa. Fecha uma lacuna real de retenção: sem esse passo, a folha de quem faltou ficaria guardada para sempre.

Pergunta de fechamento: responde. As folhas e a `origem`/`anulada` da resposta entram no arquivo do titular, sem `codigo` e sem `registrada_por` (D85). O expurgo alcança todas as folhas. Nesta tarefa não há envio externo.

Bloqueantes: nenhum.

Recomendações:
- Seguem valendo as da rodada 1 que estão no `TODO.md`. A do gerador base32 de Crockford nos testes também vale para a fábrica `codigo()` nova em `expurgo-da-escola.int.test.ts:677`, que ainda corta um `randomUUID`. Dono: tarefa 2.0.

## infra-guardian · 2ª rodada · APROVADO · 2026-11-29 06:39:12 · `tasks/prd-prova-no-papel/1_task.md`

VEREDITO: APROVADO
Caminho quente tocado: prova | migration
Rate limit: ok
Fila e prioridade: ok
Concorrência: protegida
Índice e paginação: ok
Degradação de IA: não se aplica
Migration: compatível
Métrica e alerta: ok
Bloqueantes: nenhum. A correção exigida na 1ª rodada foi feita. `TODO.md:319` põe a 0070 no item da lista de migrations, logo depois da 0068. A linha cita os quatro `VALIDATE` de `resposta_atividade`, os dois de `tentativa_atividade` e os cinco de `atividade_aplicada`. Esses onze conferem com as linhas 66 a 76 de `packages/core/drizzle/0070_prova_no_papel.sql`. A linha também diz que eles são validados com a escrita parada. Diz ainda que, a partir do staging, cada um vai em migration própria, fora do `migrar`, fora do horário letivo e com `lock_timeout`, e diz quem é o dono. Com isso, a referência ao `TODO.md` no cabeçalho da migration (linha 4) passa a ser verdadeira. O restante do diff não afeta a carga. O `PERFORM` do gatilho `exigir_envio_papel_na_prova_no_papel` agora filtra também por `escola_id`, e a busca continua sendo pela chave primária. As outras mudanças são testes e texto, e o caso do runbook que o texto cita existe em `apps/worker/test/encerrar-provas.int.test.ts:272`.
Recomendações: nenhuma nova. As da 1ª rodada estão registradas no `TODO.md`, na seção "Da prova no papel (F6b), tarefa 1.0, fora dela", com dono.

## conformidade-reviewer · 2ª rodada · APROVADO · 2026-11-29 06:39:43 · `tasks/prd-prova-no-papel/1_task.md`

```
VEREDITO: APROVADO
Caminhos de escrita em Nota: nenhum novo no diff (a 0070 e os testes não tocam `nota` nem `lancada_por`) — todos com autor humano? sim
Decisão autônoma sobre aluno: ausente
Aprovação registrada: ok (nada no diff gera saída de IA para o aluno; a tarefa é de schema)
Supervisão do tutor: ok (fora do diff)
Autonomia declarada e visível: sim (fora do diff, nada mudou)
Bloqueantes: nenhum
Recomendações: as da 1ª rodada estão no TODO.md com dono; nenhuma nova
```

**Correções exigidas na 1ª rodada:** não houve nenhuma. A recomendação sobre a guarda da D55 foi aplicada, e as outras foram para o `TODO.md` com dono.

**O que mudou desde a 1ª rodada, na regra 70.** Auditei só o diff (351 linhas). Os quatro arquivos que pesam para a regra estão iguais na árvore de trabalho e na árvore `cd5c8d21`.

- **Guarda da D55** (`packages/core/src/db/schema/mvp/mvp-tables.int.test.ts:1222`). Antes, o teste só exigia que o check contivesse `ARRAY['leitura','conferida','manual']`. Agora ele exige o texto inteiro do check `resposta_atividade_origem_valida`. Se aparecer um valor novo em `origem`, por exemplo um que represente proposta de IA, o teste quebra. A guarda ficou mais forte.
- **Autor humano da resposta lançada** (`packages/core/src/db/schema/prova-no-papel.int.test.ts:353-375`). O caso agora cobre também a alteração de uma resposta já gravada (`UPDATE`), além da gravação nova (`INSERT`). Um aluno ou uma pessoa de outra escola em `registrada_por` é recusado nos dois caminhos, com o erro exato; professor e coordenação passam. Há uma mutação nova que derruba o caso se o gatilho da linha 112 da 0070 perder o `UPDATE OF "registrada_por"`. Com isso fica fechado o caminho de lançar por cima, que só chega na 7.0, e a resposta que vira nota tem sempre um autor da equipe da escola, em todo caminho que passa pelo banco.
- **Gatilho `exigir_envio_papel_na_prova_no_papel`** (`packages/core/drizzle/0070_prova_no_papel.sql:90`). O gatilho agora só procura a aplicação dentro da escola da tentativa. Isso é escopo da regra 10, e o teste mostra que a aplicação de outra escola dá o mesmo erro de um id que não existe. Para a regra 70 é neutro.
- **Testes do arquivo do titular, do expurgo e do encerramento, e o `runbook.md`.** Mudaram só o isolamento dos casos, a folha do aluno que faltou e o texto da reversão. A tarefa continua sem tocar a trajetória do aluno, o Tutor ou indicador de professor. O comentário em `resposta-atividade.ts:26` mantém que "a IA não decide anulação".

O item do `TODO.md` que a F12 recebe, de provar que nenhum indicador agrega por `registrada_por` (D45 e D64), continua sendo a guarda certa para o item 9 da regra 70 quando houver indicador de professor. Hoje não há.

## revisor-geral · 2ª rodada · APROVADO · 2026-11-29 06:39:43 · `tasks/prd-prova-no-papel/1_task.md`

VEREDITO: APROVADO

Escopo: respeitado

Aderência à Tech Spec: ok. Na 0070, o gatilho `exigir_envio_papel_na_prova_no_papel` agora também filtra por `escola_id`. Isso aperta a regra 10, item 6, sem mudar o que a §3 diz (linha 42: "em papel_foto, só envio = 'papel'"). A consulta continua usando a chave primária, então o que a §5 diz na linha 137 continua valendo.

Portão local: carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo)

Bloqueantes: nenhum

O que conferi no diff da 2ª rodada:
- **Caso citado no runbook.** O novo texto de `docs/runbook.md:1453` aponta para o caso `a prova que falha ao encerrar não segura as outras…`. Ele existe em `apps/worker/test/encerrar-provas.int.test.ts:272` e usa um gatilho de teste que lança erro, como o runbook descreve.
- **Folha do aluno que faltou.** O caso novo em `apps/worker/test/expurgo-da-escola.int.test.ts:680` cria um aluno com folha e sem tentativa. Esse aluno só sai do banco pelo passo próprio da folha (`expurgo-da-escola.repository.ts:189` e `:292`), e a contagem esperada passou para 3.
- **Gatilho por escola.** Dois casos novos em `prova-no-papel.int.test.ts` provam o escopo. Uma tentativa numa aplicação do papel de outra escola recebe o mesmo erro de um id que não existe (23503). E o `registrada_por` é conferido também no UPDATE, com a coordenação aceita. Cada um tem o seu bloco de mutação: o que tira o `escola_id` do `PERFORM` e o do `AFTER INSERT ON`. O motivo de não haver bloco para o `escola_id` do `UPDATE OF` está escrito. A contagem do `--faltando` passou de 89 para 91 blocos e de 11 para 12 motivos, e bate.
- **Medidor.** O teste do medidor agora roda numa escola só dele, então a contagem exata não depende do que outros casos deixaram para trás.
- **Recomendações da 1ª rodada.** Todas estão no `TODO.md`, na seção "Da prova no papel (F6b), tarefa 1.0, fora dela", com dono, e na tabela "Recomendações sem aplicar" de `tasks/prd-prova-no-papel/1_task.md`.
- **Lista de arquivos e architecture.test.ts.** A lista "Arquivos previstos" agora bate com o `git status`. A nota que explica por que `architecture.test.ts` não mudou procede.

Recomendações:
- O `encerrar-provas.int.test.ts` não foi mexido nesta rodada. Na rodada anterior, `infra-guardian` e `test-engineer` reprovaram, e o diff mostra o que mudou depois disso. A rodada nova de cada um é que diz se as exigências deles foram cumpridas; não é coisa minha julgar.
- Para usar o `CODIGO_BASE32` nos testes do expurgo, falta o gerador de código que vem na 2.0. A pendência já está no `TODO.md`.

## test-engineer · 2ª rodada · APROVADO · 2026-11-29 06:39:48 · `tasks/prd-prova-no-papel/1_task.md`

VEREDITO: APROVADO

Cenários exigidos (ficam os da 1ª rodada; aqui só o que o diff mexeu):
- **Correção exigida:** quem registra a resposta é professor ou coordenação da escola, também no UPDATE de `registrada_por`.
- **Isolamento:** a aplicação no papel de outra escola não se confirma pelo gatilho `tentativa_atividade_envio_do_modo`. O erro tem de ser igual ao de um id que não existe (regra 10, item 6).
- **Recomendações tratadas:** restrição conferida no caso do aluno, coordenador passando, matrícula repetida em escolas diferentes, aluno que faltou (folha sem tentativa) no expurgo, a frase do runbook sobre o job que falha e repete, e o medidor com escola própria.

Cobertos:
- **Correção exigida, feita.** O caso `quem registra é professor ou coordenação da escola, no INSERT e no UPDATE…` (`packages/core/src/db/schema/prova-no-papel.int.test.ts:353-376`) agora tem `trocar(c.alunoId, 1)` e `trocar(outra.professorId, 1)`. Cada um espera `{ codigo: '23503', restricao: 'resposta_atividade_registrada_por_da_escola_fk' }` numa linha que já tem `registrada_por` preenchido, então o `WHEN (NEW.registrada_por IS NOT NULL)` deixa o gatilho rodar. O caso também confere o caminho bom: troca para coordenador e professor e lê as linhas.
  - O bloco `- … AFTER INSERT OR UPDATE OF "escola_id", "registrada_por"` / `+ … AFTER INSERT ON` está em `tasks/prd-prova-no-papel/1_task.md`, na seção Mutações. Com essa mutação o UPDATE passa e o `recusa` falha com "o banco deveria ter recusado".
  - O `"escola_id"` da lista tem motivo escrito: a troca de escola já é barrada pelas FKs compostas da tentativa, que por sua vez está presa à aplicação por `(escola_id, id)`. O argumento confere, é mutante equivalente.
- **Cláusula nova `"escola_id" = NEW."escola_id"`** no `PERFORM` de `exigir_envio_papel_na_prova_no_papel` (`0070_prova_no_papel.sql:150`).
  - Tem bloco próprio, que tira o termo. O caso das linhas 275-281 o derruba: sem o termo, a aplicação da outra escola é achada e o erro vira `23514`, que difere do `23503` do id inexistente comparado por `toEqual(inexistente)`.
  - O bloco antigo (`papel_foto` → `online_objetiva`) foi atualizado para o texto novo da linha.
- **Recomendações da 1ª rodada, todas boas:**
  - O caso do aluno agora usa `toEqual(RECUSADA)`, com a restrição, e não só o código.
  - O coordenador passa no INSERT e no UPDATE.
  - O arquivo do titular grava a mesma matrícula nas duas escolas. O nome do caso diz que ele é regressão e que o isolamento em si é a FK, provada em outro arquivo.
  - O expurgo tem a folha do aluno que faltou: a contagem vai de 3 a 0 no ano vencido e fica cheia no ano dentro do prazo e na escola B (`apps/worker/test/expurgo-da-escola.int.test.ts:698-704`).
  - O runbook cita um caso que existe (`apps/worker/test/encerrar-provas.int.test.ts:272`).
  - O medidor roda numa escola só dele (`montarEscolaComAssistente`), então a contagem exata 1 não depende do que os outros casos deixaram.
- **Teste rodado:** `npx vitest run packages/core/src/db/schema/prova-no-papel.int.test.ts` deu 25 de 25 verdes.

Bloqueantes: nenhum.

Recomendações:
- `apps/api/test/arquivo-do-titular.int.test.ts:1418-1422`: a matrícula repetida é só montagem, porque o arquivo não lê `credencial_matricula` para escolher as folhas. Ela deixa o cenário mais fiel, mas não prova nada além do que o caso já provava. Não bloqueia, porque o nome do caso já diz que é regressão.
