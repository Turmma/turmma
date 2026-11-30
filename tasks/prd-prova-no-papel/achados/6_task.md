# Achados das revisões — `tasks/prd-prova-no-papel/6_task.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## tenancy-guardian · 1ª rodada · APROVADO · 2026-11-29 21:08:51 · `tasks/prd-prova-no-papel/6_task.md`

VEREDITO: APROVADO

Tabelas verificadas: nenhuma tabela nova e nenhuma migration nesta tarefa. As tabelas que a tarefa escreve e apaga são `tentativa_atividade`, `resposta_atividade` e `auditoria`. As três têm `escola_id` e `ano_letivo_id`. A FK `resposta_atividade_tentativa_fk` é composta por escola, ano, aplicação e aluno, com `on delete cascade`, em `packages/core/src/db/schema/resposta-atividade.ts:50`. A FK vale para `tentativa_atividade` e `resposta_atividade`; não conferi a definição da `auditoria`.

Queries verificadas:
- **`RespostasDoPapelRepository.desfazer`** (`apps/api/src/atividade/prova-no-papel/respostas-do-papel.repository.ts:82`): o `delete` de `tentativa_atividade` prende escola, ano, aplicação e aluno. Escola e ano vêm do contexto, pelo `requireEscolaId()` e pelo `requireAnoEmCurso()`.
- **`#deleteRespostas`** (`respostas-do-papel.repository.ts:90`): o mesmo escopo, saído do `substituir` da 5.0.
- **`#folhaDoAlunoTravada`** (`apps/api/src/atividade/prova-no-papel/prova-no-papel.service.ts:749`): reaproveita `aplicacaoTravada` (`#aplicacaoNoAlcance`), que cobre escola e ano do contexto, `papel_foto` e o vínculo confirmado do professor na turma e na disciplina. A trava é `for share` e vem antes da `folhaAtivaTravada` (escola, ano, aplicação, aluno, folha não substituída, `for update`). Nada é escrito antes das duas travas.
- **`#save`**: as mesmas `hasTentativa`, `createTentativa`, `saveRespostas` e `respostas` da 5.0, sem mudança de escopo.
- **Controller**: nenhum `escolaId` entra pelo corpo nem pela query. O corpo (`lancarRespostasRequestSchema`) é estrito e o `contracts.test.ts` prova que ele recusa autor, origem, versão e `conferida`. Os dois ids da rota passam pelo `IdPipe`, e o id fora do formato de UUID recebe o mesmo `404` do inexistente.
- **Matriz**: `lancar` e `desfazer` são `turma_vinculada` só para o professor e `nunca` para coordenação, rede e aluno.
- **Respostas de erro**: a aplicação de outra escola, a inexistente e a encerrada recebem o mesmo `NAO_ENCONTRADO`. O aluno de outra turma, o da escola B, o não aluno e o inexistente recebem o mesmo `FOLHA_NAO_E_DESTA_PROVA`. Nenhuma resposta distingue o que existe do que não existe.
- **Auditoria**: as duas ações levam o aluno como alvo, sem letras.
- **Camada de rede**: não é tocada.
- **`@Unscoped()`**: nenhum novo.

Teste de isolamento: presente e efetivo. O caso "o repository, sozinho, com o contexto de outra escola e de outro ano" chama o `desfazer` com três contextos de outra escola ou de outro ano. Tirar a cláusula de `escolaId` faz o contexto "escola B com o ano da A" apagar a tentativa da A, e o caso quebra. Tirar a de `anoLetivoId` faz o mesmo no contexto "ano da B com a escola A". Tirar a cláusula de aplicação ou a de aluno quebra o caso pela colega e pela outra prova da mesma aluna, que ficam como controle. Os casos HTTP só provam algo porque a aluna da B e a da A já têm tentativa antes da tentativa de desfazer, e eles cobrem a aplicação da B, os três tipos de vínculo, a escola sem ano em curso, a coordenação, a aluna e a professora da B. Rodei `prova-no-papel-isolamento.int.test.ts` e `lancamento.int.test.ts`: 66 de 66 passaram.

Bloqueantes: nenhum.

Recomendações:
- `apps/api/src/atividade/prova-no-papel/prova-no-papel-isolamento.int.test.ts:481`: `nasDuasRotasDoLancamento` dispara o `PUT` e o `DELETE` ao mesmo tempo, porque as duas promessas nascem antes do primeiro `await`. Hoje isso não muda o resultado, já que as duas devem dar `404`. Mas, se algum dia uma delas passar a gravar, a falha pode depender de qual chegou primeiro. Disparar uma rota de cada vez deixa o caso determinístico.

## privacy-guardian · 1ª rodada · APROVADO · 2026-11-29 21:08:51 · `tasks/prd-prova-no-papel/6_task.md`

VEREDITO: APROVADO

Campos pessoais tocados: nenhum campo novo e nenhuma migration. As duas rotas novas gravam e apagam dados que já existiam e já estão no mapa: `resposta_atividade` (questão, alternativa, `anulada`, `origem = 'manual'`, `registrada_por`) e `tentativa_atividade` (`envio = 'papel'`). A auditoria grava as duas ações que a 5.0 já tinha criado, `prova_papel.leitura_substituida` e `prova_papel.respostas_desfeitas`.

Fora da tabela de dados do docs/lgpd.md: nada. A linha 48 cobre a resposta e a tentativa. A linha 63 cobre a origem e o autor, e diz que desfazer e substituir vão à auditoria por alvo, sem as letras. A linha 133 põe as duas ações na lista por alvo do arquivo do titular, com o papel "professor" e sem o autor (D85). A finalidade das duas é `null`, como o Arquiteto decidiu em 29/11 (`techspec.md` §7, item marcado `[x]` no `TODO.md`).

Autorização por objeto: ok.
- Na matriz, `lancar` e `desfazer` são `turma_vinculada` para o professor e `nunca` para coordenação, rede e aluno.
- Fiz o teste de trocar o id na URL nas duas rotas, e os casos de `prova-no-papel-isolamento.int.test.ts` cobrem cada troca:
  - aplicação da escola B, ou inventada: o mesmo `404 NAO_ENCONTRADO`, comparado sem o `requisicaoId`;
  - professor sem vínculo, com vínculo encerrado, de outra disciplina ou de outra turma: `404`;
  - `alunoId` de outra turma, da escola B, de um professor, da coordenação ou inexistente: o mesmo `404 FOLHA_NAO_E_DESTA_PROVA`, e não o erro `23503` da chave estrangeira;
  - coordenação, aluno e professora da B: `404`, nunca `403`;
  - escola sem ano letivo em curso: `404`, e nada é gravado nem apagado.
- No `desfazer` do repository (`respostas-do-papel.repository.ts:818-824`), o `delete` prende escola, ano, aplicação e aluno pelo contexto da sessão. O caso que roda o repository sozinho em três contextos trocados prova que nada é apagado fora do escopo.
- "Não encontrado" e "sem permissão" respondem igual. O id fora do formato de UUID responde `NAO_ENCONTRADO`, e o formato não diz nada sobre a existência do registro.

Logs: limpos. `lancar` e `desfazer` não logam nada. O comentário do `catch` mudou (`prova-no-papel.service.ts:727`), mas o log da leitura continua só com ids. A `InvariantException` leva só o texto fixo `'versão da prova sem ordem'`.

Auditoria: presente.
- A troca com `substituir` grava `leitura_substituida`. O desfazer grava `respostas_desfeitas` só quando havia tentativa a desfazer. As duas têm o aluno como alvo, o professor da sessão como autor, `antes: null` e só o id da aplicação em `depois`.
- `lancamento.int.test.ts:314-316` e `:367-368` conferem a linha inteira da auditoria e que nenhuma letra aparece nela.
- A rota não toca nenhuma das ações em que a regra 20, item 10, exige auditoria: não há leitura pela coordenação, exportação, nota nem permissão.

Envio externo: nenhum. Não há IA nem provedor nesta tarefa.

Seed/fixture: sintético ("Aluna Sintética Ana", "Aluno Sintético Transferido Do Desfazer" e assim por diante).

Erro e DTO: não há DTO de saída novo, porque o `204` não tem corpo. O `409` reaproveita o `leituraDiferenteResponseSchema`, que já é explícito e já está no `contracts.test.ts`, e só o professor da turma o recebe. O corpo do `PUT` é estrito, e o `contracts.test.ts:841-850` prova que ele recusa autor, origem, versão e `conferida`.

Pergunta de fechamento: o código responde. A tentativa e as respostas, com a origem, já entram no arquivo do titular. A troca e o desfazer aparecem na lista de atos sobre o aluno, sem o autor. Nada sai para fora do sistema.

Bloqueantes: nenhum.

Recomendações:
1. O desfazer apaga a tentativa e as respostas de verdade, e não por exclusão lógica (`respostas-do-papel.repository.ts:818-824`, com as respostas saindo junto pela chave estrangeira em cascata). Isso é coerente com corrigir respostas atribuídas ao aluno errado (folhas trocadas), está auditado e segue o mesmo padrão do `substituir` da 5.0. Mas a regra 20, item 15, diz "exclusão é lógica". Vale escrever na linha 63 do `docs/lgpd.md` que o desfazer é correção e apaga de fato, para quem auditar depois não ler isso como desvio.
2. Para a operação, `lancar` e `desfazer` poderiam logar um evento só com ids, no formato da leitura (`evento`, `escolaId`, `aplicacaoId`, `alunoId`). Não muda nada em privacidade.

Arquivos auditados:
- apps/api/src/atividade/prova-no-papel/prova-no-papel.service.ts
- apps/api/src/atividade/prova-no-papel/prova-no-papel.controller.ts
- apps/api/src/atividade/prova-no-papel/respostas-do-papel.repository.ts
- apps/api/src/atividade/prova-no-papel/lancamento.int.test.ts
- apps/api/src/atividade/prova-no-papel/prova-no-papel-isolamento.int.test.ts
- apps/api/test/contracts.test.ts
- packages/core/src/auditoria/acoes.ts
- docs/lgpd.md (linhas 48, 63 e 133)

## conformidade-reviewer · 1ª rodada · APROVADO · 2026-11-29 21:08:52 · `tasks/prd-prova-no-papel/6_task.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum nesta tarefa. A 6.0 grava `resposta_atividade` e `tentativa_atividade`, não `Nota`. Nenhum dos dois caminhos novos (o lançamento à mão e o desfazer) chega a nota, correção ou job. Todos com autor humano? Sim. Detalhes:
- **Autor da resposta lançada à mão.** O `registrada_por` vem de `requestSessao().usuarioId` em `respostas-do-papel.repository.ts:54`, nunca do corpo da requisição. O contrato do corpo é estrito e recusa autor, origem, versão e `conferida` (`apps/api/test/contracts.test.ts:826`).
- **O banco também amarra o autor.** O check `resposta_atividade_origem_e_autor_juntos` (`0070_prova_no_papel.sql:61`) e o gatilho `resposta_atividade_registrada_por_da_equipe` (`0070_prova_no_papel.sql:112`) exigem autor da equipe da escola quando há origem.
- **Os testes provam o autor.** Em `lancamento.int.test.ts`, as linhas 174 e 228 conferem a professora da sessão e a segunda professora.
- **O desfazer não apaga correção nem validação.** Ele apaga a tentativa, e `correcao_tentativa_fk` é `on delete cascade`. Mas o desfazer só passa com a aplicação aberta (`prova-no-papel.service.ts:753`), e a correção só nasce no lote, ao encerrar. Os casos "o desfazer depois de encerrar" (`lancamento.int.test.ts:451`) e "o desfazer segura a aplicação em `for share`" (`lancamento.int.test.ts:544`) provam isso.

Decisão autônoma sobre aluno: ausente. Não há IA no fluxo: a leitura da folha é sem IA (D83), e o lançamento é a letra digitada pelo professor.

Aprovação registrada: ok, e sem saída de IA nesta tarefa. A troca com `substituir` audita `prova_papel.leitura_substituida`, e o desfazer audita `prova_papel.respostas_desfeitas`. As duas levam o aluno como alvo, o professor como autor e nenhuma letra, e os testes conferem a linha inteira (`lancamento.int.test.ts:314` e `:367`). A exceção do tutor (D47) não aparece.

Supervisão do tutor: o tutor não está nesta tarefa.

Autonomia declarada e visível: o agente não muda e nenhum agente entra no fluxo. A D83 já declara a leitura da folha sem IA.

Os demais itens da verificação:
- **Auditoria (item 6):** os registros novos respondem "quem trocou ou desfez, quando e sobre qual aluno". A finalidade fica `null`, por decisão do Arquiteto (`techspec.md` §7).
- **Supervisão não é vigilância (item 7):** nada é inferido sobre o aluno e nada de comportamento é medido.
- **Discursiva e redação (D55, item 8):** não se aplica. É objetiva no papel, e nenhum campo, prompt ou tela sugere nota.
- **Medir o professor (D45, item 9):** nenhuma métrica de professor e nenhum ranking. O `registrada_por` é autoria do ato, não indicador.

Bloqueantes: nenhum.

Recomendações:
- O primeiro lançamento à mão (`gravada`, sem tentativa anterior) não gera linha de auditoria. O autor fica só em `registrada_por`. Isso não fere a regra 70, porque não é saída de IA nem nota. Mas a validação do lote na 7.0 precisa mostrar ao professor quais respostas entraram à mão (`{ lidas, conferidas, manuais }`, `techspec.md` §5, passo 6). Vale o `conformidade-reviewer` da 7.0 conferir que esse número vai para o registro da validação (D56).

Arquivos relevantes:
- apps/api/src/atividade/prova-no-papel/prova-no-papel.service.ts
- apps/api/src/atividade/prova-no-papel/respostas-do-papel.repository.ts
- apps/api/src/atividade/prova-no-papel/prova-no-papel.controller.ts
- apps/api/src/atividade/prova-no-papel/lancamento.int.test.ts
- packages/core/drizzle/0070_prova_no_papel.sql

## infra-guardian · 1ª rodada · APROVADO · 2026-11-29 21:08:53 · `tasks/prd-prova-no-papel/6_task.md`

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
- `apps/api/src/atividade/prova-no-papel/prova-no-papel.service.ts`, em `lancar` e `desfazer`: a leitura conta o resultado em `prova_papel.leitura` (gravada, repetida, substituída, diferente, recusada), mas o lançamento à mão e o desfazer não contam nada. Só o histograma HTTP genérico os cobre. A §7c da Tech Spec diz que esse trecho não é caminho quente e não pede métrica, por isso não bloqueia. Mesmo assim, um contador com os mesmos resultados e só o rótulo `escola_id` mostraria no painel quantas folhas a câmera não leu e foram lançadas à mão. É o sinal de que a leitura está falhando numa escola.
- Na corrida entre a reimpressão e o lançamento (ou o desfazer), quem esperava a trava da folha recebe `404 FOLHA_NAO_E_DESTA_PROVA`. Isso acontece porque, com READ COMMITTED, a folha substituída deixa de casar e a nova folha não aparece para a consulta que já estava rodando. Não há perda nem mistura de dado. Vale deixar escrito para a tela da 13.0 que esse `404` leva a recarregar a lista, e não a um erro final.

O que sustenta o veredito:
- A trava segue a §7c: `for share` na aplicação, depois `for update` na folha ativa, pelo índice único parcial `folha_resposta_uma_ativa_por_aluno`. A leitura usa a mesma ordem, então não há deadlock com ela.
- O padrão "busca, verifica e grava" (`hasTentativa`, `createTentativa`) fica protegido pela trava da folha e pela restrição única `tentativa_atividade_uma_por_aluno`.
- No desfazer, as respostas são apagadas em cascata pela `resposta_atividade_tentativa_fk`, numa instrução só, apoiada no índice `resposta_atividade_uma_por_questao`, que começa pelo escopo.
- O `PUT` e o `DELETE` são idempotentes, sem auditoria quando repetidos.
- Cada direção de corrida tem o seu caso em `apps/api/src/atividade/prova-no-papel/lancamento.int.test.ts`, com `WriteBlockTrigger`, `esperarNaTrava` e o `for update nowait`, que prova que a aplicação fica travada até o fim.
- Nenhum teste chama provedor pago.

## revisor-geral · 1ª rodada · APROVADO · 2026-11-29 21:09:02 · `tasks/prd-prova-no-papel/6_task.md`

**VEREDITO: APROVADO**

**Escopo:** respeitado. A tarefa entrega o `PUT` e o `DELETE`, a folha ativa e a prova aberta conferidas sob a trava, as duas pendências do `TODO.md` (6.5) e os testes da tabela. Não corrige respostas (7.0) nem mexe em tela (13.0), e não traz migration.

**Aderência à Tech Spec:** ok. A ordem das travas da §7c é seguida: `for share` na aplicação aberta, no alcance e no modo papel; depois `for update` na folha ativa; só então a escrita. As cinco divergências da tarefa estão no `techspec.md` (§4, frase do `404` único, linha 94, e §5 passo 5) e não contradizem o `cenarios.md`. A da coordenação também entrou no `cenarios.md` §2.

**Portão local:** carimbo válido ("portão local válido para o código atual (typecheck, lint, segredo, dependencias, unidade, alvo)").

**Bloqueantes:** nenhum.

**Recomendações:**
1. **Tabela de testes contradiz a tarefa.** Em `tasks/prd-prova-no-papel/6_task.md:77`, a coluna "O que prova" da linha "coordenação (PUT e DELETE)" ainda diz `403`. O caso, a divergência registrada e o `cenarios.md` dizem `404`. Trocar para `404` para o documento não se contradizer.
2. **Três divergências não têm linha no `cenarios.md` §1.** O `cenarios.md:39` diz só "sem respostas: `204`". Faltam:
   - o desfazer sem tentativa não gera auditoria;
   - o `409` do lançamento à mão é o `LEITURA_DIFERENTE`;
   - o `alunoId` fora do formato de UUID é `NAO_ENCONTRADO`.

   Elas estão na Tech Spec e não contradizem os cenários, por isso não bloqueiam. Mas o `cenarios.md` é a fonte de quem audita testes.
3. **O desfazer lê a ordem sem usar.** `#folhaDoAlunoTravada` (`apps/api/src/atividade/prova-no-papel/prova-no-papel.service.ts`, perto da linha 188) calcula a ordem da versão também no desfazer, que a ignora. Isso custa uma consulta a mais. Além disso, uma versão com ordem corrompida faz o desfazer cair em `500`, exatamente quando o professor quer limpar o que foi gravado errado. Separar a trava da leitura da ordem, ou só ler a ordem no `lancar`.
4. **Chamada difícil de ler, já registrada.** `#save` repete `new DomainException(ErrorCode.LEITURA_DIFERENTE, undefined, undefined, undefined, anteriores)`. O item já está no `TODO.md` com o Arquiteto e fica como está.

## test-engineer · 1ª rodada · REPROVADO · 2026-11-29 21:11:21 · `tasks/prd-prova-no-papel/6_task.md`

VEREDITO: REPROVADO

**Cenários exigidos:**
- **Caminho feliz:** o lançamento sem tentativa grava a tentativa `papel` com origem `manual` e a professora da sessão como autora; o desfazer apaga a tentativa e a folha lê de novo.
- **Borda:**
  - lido e manual da mesma versão com as mesmas letras dão respostas iguais
  - mesmas marcas com e sem `substituir`; a mesma origem de uma leitura fica `leitura`
  - outras marcas: `409` sem `substituir`; com ele, troca e auditoria
  - branco e anulada; posição que a prova não tem
  - colegas que trocaram de folha, em duas versões
  - aluno que entrou depois (`sem_folha`)
  - transferido depois da prova; aluno que saiu antes do dia
  - prova encerrada; virada do ano com a prova aberta
  - nota alterada depois de lançada (o `substituir` auditado)
  - ordem da versão com defeito
- **Permissão:**
  - a segunda professora da turma e da disciplina pode lançar
  - recebem `404`: noutra disciplina, sem vínculo, com vínculo encerrado, a professora de outra turma, a coordenação, o aluno e a professora da escola B
  - o corpo não define o autor
- **Isolamento:** a aplicação da B; o `alunoId` de outra turma, da B, de quem não é aluno e o inexistente; o repository sozinho no contexto de outra escola e de outro ano.
- **Concorrência (em paralelo, com a escrita parada):** manual × leitura e leitura × manual; manual × manual com marcas diferentes e com as mesmas; desfazer × leitura e leitura × desfazer; o `for share` da aplicação no lançamento e no desfazer.

**Cobertos:** todas as linhas da tabela "Testes que provam a regra" têm um caso com o nome citado, contando separados os itens juntados por ponto e vírgula:
- `lancamento.int.test.ts`: 35 casos
- `prova-no-papel-isolamento.int.test.ts`: 7 casos novos
- `contracts.test.ts`: 1 caso novo
- as duas da 6.5 (o `codigo` fora do `404` em `leituras.int.test.ts:425` e o comentário do `catch`)

Os 41 blocos de mutação batem com o `git diff` e o `--faltando` dá 0. Conferi cada bloco no papel: cada um chega à cláusula pelo cenário do caso citado. As corridas são duas chamadas em paralelo, com `WriteBlockTrigger` e `esperarNaTrava`. Não há `.skip`, teste comentado nem mock de coisa nossa, e nenhum teste chama IA. As duas suítes rodaram verdes: 35/35 e 31/31.

**Bloqueantes:**
1. **O nome do caso promete o que o teste não confere** (`apps/api/src/atividade/prova-no-papel/prova-no-papel-isolamento.int.test.ts:104-108`). O nome diz "e a tentativa dele noutra prova fica", e a tabela da tarefa cita esse nome. Mas o `doC` nunca ganha tentativa em prova nenhuma: o `beforeAll` (linhas 72-82) só o cria na `outraTurma`, e nenhum caso lança para ele. O `expect(await gravado(a.escolaId)).toEqual(antes)` compara contagens em que ele não entra, então essa parte do nome é verdade sempre. Um desfazer que apagasse a tentativa dele em outra aplicação passaria verde.
   - **Correção (uma das duas):**
     - antes das duas rotas, aplicar no papel na `outraTurma` pela `a.colega`, lançar o `doC` lá, e conferir por SQL que a tentativa e as respostas dele seguem iguais depois do `PUT` e do `DELETE` com `idA`;
     - ou tirar a frase do nome do caso e da célula "Caso" da linha "`alunoId` de outra turma da A" no `6_task.md`.

**Recomendações:**
- **Clique duplo em "Desfazer":** falta um caso com dois `DELETE` em paralelo para o mesmo aluno, que confira `204` nos dois e um só registro `prova_papel.respostas_desfeitas`. Ele não distingue a trava da folha, porque o próprio `delete` do Postgres já serializa, mas registra a regra 80 para essa rota. Hoje só existe a versão em sequência (`lancamento.int.test.ts:369-370`).
- **Comentário errado sobre o prazo** (`lancamento.int.test.ts:518`): ele diz que a API tem "poucas centenas de milissegundos de `statement_timeout`", mas no compose de teste são 2 s (`apps/api/test/leitura-por-serie.int.test.ts:354`).
- **Filtro de auditoria preso ao formato do registro:** `auditoriasDe` (`lancamento.int.test.ts:122-126`) só acha a linha que tem `depois->>'atividadeAplicadaId'`. As asserções de "nenhuma auditoria" dependem desse formato: um registro indevido com outro `depois` passaria. Os casos positivos fixam o formato, então isso não bloqueia; contar por `acao` e `entidade_id`, como faz o `gravado` do isolamento, seria mais firme.
- **PUT e DELETE disparados juntos:** `nasDuasRotasDoLancamento` (`prova-no-papel-isolamento.int.test.ts:42`) cria as duas requisições ao mesmo tempo, e o comentário diz "um caso cada uma". Se uma mutação abrisse o acesso, o estado final dependeria de qual chega primeiro. Os casos ficariam vermelhos do mesmo jeito, mas em sequência o motivo da falha ficaria determinístico.

Arquivos auditados:
- `tasks/prd-prova-no-papel/6_task.md`
- `apps/api/src/atividade/prova-no-papel/lancamento.int.test.ts`
- `apps/api/src/atividade/prova-no-papel/prova-no-papel-isolamento.int.test.ts`
- `apps/api/src/atividade/prova-no-papel/leituras.int.test.ts`
- `apps/api/src/atividade/prova-no-papel/prova-no-papel.service.ts`
- `apps/api/src/atividade/prova-no-papel/respostas-do-papel.repository.ts`
- `apps/api/src/atividade/prova-no-papel/prova-no-papel.controller.ts`
- `apps/api/test/contracts.test.ts`

## revisor-geral · 2ª rodada · APROVADO · 2026-11-29 21:34:59 · `tasks/prd-prova-no-papel/6_task.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok
Portão local: carimbo válido (typecheck, lint, segredo, dependências, unidade, alvo)
Bloqueantes: nenhum

O que confiri nesta rodada, só no diff desde a rodada 1 (não há código de produção novo):

- **Correções exigidas na rodada 1:** todas feitas.
  - A linha 77 do `6_task.md` passou de `403` para `404`.
  - O `cenarios.md` §1 (RF12) ganhou as três divergências: o desfazer sem tentativa não gera auditoria, o `409` do lançamento à mão é o `LEITURA_DIFERENTE` e o `alunoId` fora do formato de UUID é `NAO_ENCONTRADO`. As três batem com a `techspec.md`, linhas 75 e 129.
  - No `lancamento.int.test.ts` entraram o caso do clique duplo, o comentário do prazo de consulta e a nova filtragem do `auditoriasDe`.
  - As seis recomendações têm destino no `6_task.md`, e as três que dependem de outra tarefa estão no `TODO.md`.
- **`auditoriasDe`:** agora pega toda ação `prova_papel.*` da escola desde o `aplicada_em` da prova, em vez de filtrar pelo `depois->>'atividadeAplicadaId'`. Por isso o caso do clique duplo pega um segundo registro, qualquer que seja o formato dele. A coluna existe (`packages/core/src/db/schema/atividade-aplicada.ts:59`).
- **Clique duplo:** os dois `DELETE` vêm de autores diferentes (`segundoProfessor`, `lancamento.int.test.ts:153`) e o caso confere a tentativa, as respostas e uma só auditoria. Entrou na tabela de testes do `6_task.md`.
- **`prova-no-papel-isolamento.int.test.ts`:**
  - `nasDuasRotasDoLancamento` passou a disparar cada pedido só quando o caso o chama. Antes, o `PUT` e o `DELETE` saíam juntos.
  - O caso do aluno de outra turma passou a provar que a tentativa dele na prova do 2ºC fica intacta, comparando linha a linha.

Recomendações:
- `apps/api/src/atividade/prova-no-papel/lancamento.int.test.ts:122-126`: o `auditoriasDe` não filtra mais pela aplicação. Num caso que aplique duas provas, ele chamado com o id da primeira também conta as auditorias da segunda. O comentário avisa, e hoje nenhum caso de auditoria depende disso. Se algum caso futuro aplicar duas provas e contar auditorias, filtrar também pelo `atividadeAplicadaId` ou pelo `entidade_id`.
- As seis recomendações registradas no `6_task.md` seguem com o destino que já têm, sem nada a acrescentar.

Arquivos relevantes:
- tasks/prd-prova-no-papel/6_task.md
- tasks/prd-prova-no-papel/cenarios.md
- apps/api/src/atividade/prova-no-papel/lancamento.int.test.ts
- apps/api/src/atividade/prova-no-papel/prova-no-papel-isolamento.int.test.ts

## test-engineer · 2ª rodada · APROVADO · 2026-11-29 21:36:11 · `tasks/prd-prova-no-papel/6_task.md`

VEREDITO: APROVADO

**Cenários exigidos:** esta é a 2ª rodada. A única correção exigida era o caso `prova-no-papel-isolamento.int.test.ts:476`, cujo nome dizia "e a tentativa dele noutra prova fica" sem que o teste conferisse isso. Também conferi as quatro recomendações da 1ª rodada que o Implementador aplicou: clique duplo em Desfazer, comentário do prazo, filtro de `auditoriasDe`, PUT e DELETE em sequência.

**Cobertos:**
- **Correção 1 (feita):** o caso agora aplica a prova no papel na `outraTurma` pela `a.colega` e lança o `doC` lá. Antes do PUT e do DELETE com `idA`, guarda por SQL (`dele()`) as respostas dele com questão, alternativa, anulada, origem, `registrada_por` e o id da tentativa, e confere que precisa haver ao menos uma (`length > 0`). Depois das duas rotas, `expect(await dele()).toEqual(dDoC)` confere a mesma coisa. O nome do caso agora diz o que o teste confere. A conferência das contagens (`gravado`) continua e pega um PUT que gravasse com `idA`. A comparação nova pega um desfazer que apagasse fora da aplicação pedida.
- **Clique duplo em Desfazer** (`lancamento.int.test.ts:374`): os dois `DELETE` rodam em paralelo de verdade (`Promise.all`), com dois autores. O teste confere `204` nos dois, tentativa e respostas vazias, e uma só auditoria `prova_papel.respostas_desfeitas`. A linha nova da tabela do 6_task.md cita o teste pelo nome.
- **`auditoriasDe`** (`lancamento.int.test.ts:123`): o filtro mudou de `depois->>'atividadeAplicadaId'` para `em >= aplicada_em`, e o comentário diz por quê. Agora qualquer registro `prova_papel.*` da escola entra na conta, venha ele no formato que vier, então o filtro ficou mais rígido. Isso só funciona porque os casos rodam em sequência, e o comentário registra essa condição.
- **PUT e DELETE em sequência:** `nasDuasRotasDoLancamento` passou a devolver funções, que o caso chama com `await resposta()`. As duas requisições não disparam mais juntas, e todas as chamadas foram trocadas.
- **Comentário do prazo:** agora cita `BANCO_TIMEOUT_CONSULTA_MS` de 2 s. Mudou só o texto.
- **Tabela do 6_task.md:** a célula da coordenação foi corrigida de `403` para `404`, como o teste já conferia.
- **Testes rodados a partir da raiz do repositório:** `prova-no-papel-isolamento.int.test.ts` passou 31 de 31, e `lancamento.int.test.ts` passou 36 de 36. Rodados de dentro de `apps/api`, o processo do Vitest abortou ao iniciar o Nest. É uma questão de onde o comando roda, não dos testes.

**Bloqueantes:** nenhum.

**Recomendações:**
- O teste do clique duplo prova o resultado (uma só auditoria), mas o `Promise.all` não garante que as duas transações se cruzem. Um desfazer sem a trava ainda pode passar por sorte do horário. Registro para a validação, sem bloquear: a 1ª rodada já aceitou este padrão de concorrência neste arquivo.
- O caso `:476` aplica uma prova a mais na escola A, que fica para os casos seguintes do arquivo. Hoje isso não muda nada, porque cada caso mede a diferença entre antes e depois. Se algum caso futuro contar registros absolutos da escola, vai precisar levar isso em conta.
