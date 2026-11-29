# Achados das revisões — `tasks/prd-prova-no-papel/8_task.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## tenancy-guardian · 1ª rodada · APROVADO · 2026-11-29 08:58:40 · `tasks/prd-prova-no-papel/8_task.md`

VEREDITO: APROVADO

Tabelas verificadas: nenhuma tabela nova nem migration. Os testes tocam `atividade_aplicada` (inclusive a coluna `modo`, que veio da 1.0), `tentativa_atividade` e `extensao_de_tempo`, e todas já têm `escola_id` e `ano_letivo_id`.

Queries verificadas:
- `apps/api/src/tutor/tutor.repository.ts:242` (`consultaDasAvaliativasAbertas`): o único acréscimo é `modo` no `select`. O escopo continua vindo do contexto (`this.#aluno()` fornece `escolaId`, `anoLetivoId` e `alunoId`), e os joins seguem amarrados por `escola_id` e `ano_letivo_id`.
- `apps/api/src/tutor/tutor.repository.ts:296-301` (`#quemTrava`): o ramo do papel não abre consulta nova. Ele decide pelo `fechaEm` e pelo `agora` que já vêm da consulta com escopo, e sai antes da leitura de extensão e de queda.
- Os quatro chamadores (`turno.command.ts:214`, `turno.command.ts:260`, `tutor.service.ts:115`, `tutor.service.ts:209`) não mudaram. O `turmaId` deles vem da turma resolvida do aluno, não do corpo da requisição.
- Nenhum endpoint novo, nenhum `escolaId` vindo do cliente e nenhum `@Unscoped()`.
- Sem mudança em mensagem de erro: continua `409 TUTOR_PAUSADO_EM_AVALIACAO`.
- Os helpers SQL do teste (`moverJanela`, `encerrarNoPapel`, `lida`) filtram por `escola_id`.

Teste de isolamento: presente e efetivo. Os casos de `o escopo (regra 10)` em `apps/api/src/tutor/tutor-trava-da-prova.int.test.ts:411-433` exercitam a mesma consulta que o ramo do papel usa. Se `eq(atividadeAplicada.escolaId, escolaId)` ou `eq(atividadeAplicada.anoLetivoId, anoLetivoId)` sair da consulta, as linhas 418 e 419 quebram. A tarefa não criou nem mexeu em nenhuma cláusula de escopo.

Bloqueantes: nenhum.

Recomendações:
- Incluir no bloco `o escopo (regra 10)` um caso com a prova no papel: uma prova `papel_foto` da escola B, dentro da janela, lida no contexto da A com a turma da B, deve voltar `undefined`. Hoje o escopo do ramo do papel só é provado indiretamente, pela consulta que ele compartilha com a prova online. Se no futuro o ramo ganhar uma leitura própria, ficaria sem teste.

## conformidade-reviewer · 1ª rodada · APROVADO · 2026-11-29 08:58:40 · `tasks/prd-prova-no-papel/8_task.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum novo nesta tarefa. O diff só lê `atividade_aplicada`. A tentativa `envio = 'papel'` aparece apenas como fixture SQL do teste, em `tentativa_atividade`, e não toca `Nota`. Todos com autor humano? sim, porque nada mudou nos caminhos que gravam nota.

Decisão autônoma sobre aluno: ausente. A tarefa só decide se o Tutor da turma pausa ou responde. Isso é o item 10 da regra 30 e não muda a trajetória do aluno.

Aprovação registrada: ok. Não há saída de IA nova, e a exceção da D47 continua restrita ao Tutor.

Supervisão do tutor: ok. A tarefa só aumenta o tempo em que o Tutor fica parado. No papel, a pausa vai de `abre_em` a `fecha_em` para a turma inteira (`apps/api/src/tutor/tutor.repository.ts:298-301`), e o filtro de `abre_em` e de segunda chamada continua na consulta (`:268-269`). Fora da janela o Tutor volta a responder pelo caminho de sempre, com o mesmo registro e o mesmo resumo para o professor. Não surge uso que o professor não veja.

Autonomia declarada e visível: sim, sem alteração. Nenhum agente novo e nenhum nível mudou.

Bloqueantes: nenhum.

Os outros itens que eu precisava conferir:
- **Item 4d e D66:** a parte do papel não lê limite, extensão nem queda. Nenhum campo novo guarda tempo ou comportamento do aluno, e o comentário em `tutor.repository.ts:282-283` que impede esses dados de chegar ao modelo continua valendo.
- **Item 7 e D70:** nada novo é medido sobre navegação ou tempo ocioso. A pausa vale para a turma e não guarda nada por aluno.
- **D55:** nada novo sobre discursiva ou redação.
- **Item 8, medir o professor:** a tarefa não toca indicador de professor.
- **Testes:** os seis cenários da tabela têm caso nomeado em `apps/api/src/tutor/tutor-trava-da-prova.int.test.ts:357-409`. Eles confirmam que a pausa vale dentro da janela e só para a turma da prova (409 numa turma, 202 na outra). Também confirmam que o Tutor volta depois do `fecha_em` mesmo com a aplicação ainda `aberta` e a tentativa lida, e que a extensão que sobrou não estica a janela, com a prova online como controle. Por fim, que uma prova vencida não esconde a seguinte. As quatro mutações declaradas atingem as quatro cláusulas novas.

Recomendações:
- Se uma prova no papel tiver `fecha_em` nulo, o retorno antecipado em `tutor.repository.ts:295` pausa o Tutor enquanto ela estiver aberta. É o lado seguro e não é bloqueante. Se os checks da 1.0 já exigem janela no papel, vale citar essa garantia no comentário da linha 296.
- A pausa vale também para o aluno da turma que ficou sem folha e espera a segunda chamada. Pela D47 e pelo item 10 da regra 30 isso está correto, porque durante a prova o Tutor fica parado. Ainda assim, vale deixar o comportamento registrado na 9.0, que trata da segunda chamada no papel, para ninguém achar que é falha depois.

Arquivos auditados:
- `apps/api/src/tutor/tutor.repository.ts`
- `apps/api/src/tutor/tutor-trava-da-prova.int.test.ts`
- `tasks/prd-prova-no-papel/8_task.md`

## privacy-guardian · 1ª rodada · APROVADO · 2026-11-29 08:58:41 · `tasks/prd-prova-no-papel/8_task.md`

VEREDITO: APROVADO

Campos pessoais tocados: nenhum novo. A tarefa só passa a ler `atividade_aplicada.modo` na consulta do caminho quente (`apps/api/src/tutor/tutor.repository.ts:248`). Esse campo diz como a prova é aplicada e não é dado de pessoa. A ramificação do papel (`tutor.repository.ts:298-301`) devolve só `{ titulo }`, o mesmo formato de antes. Ela também lê menos dado do aluno do que a prova online: não consulta a tentativa, a extensão de tempo nem as quedas. A adaptação (tempo adicional) fica fora desse caminho.

Fora da tabela de dados do docs/lgpd.md: nada. A tarefa não tem migration, coluna nem campo gravado.

Autorização por objeto: ok. O `turmaId`, o `alunoId`, a `escolaId` e o `anoLetivoId` continuam vindo de `this.#aluno()`, o contexto autenticado. As cláusulas de escopo de `consultaDasAvaliativasAbertas` (`tutor.repository.ts:262-269`) não mudaram. Troquei mentalmente o id: um aluno de outra turma ou de outra escola não é travado, e a resposta não revela a prova de outra turma. O caso `dentro da janela trava a turma da prova, e só ela` prova a parte da turma (`tutor-trava-da-prova.int.test.ts`, bloco `a prova no papel (prova-no-papel, 8.0)`). O bloco `o escopo (regra 10)` do mesmo arquivo continua cobrindo a escola.

Logs: limpos. Nenhum log novo. A medida `tutor.trava.duracao{escola_id}` continua só com o id.

Auditoria: presente onde a regra exige. A tarefa só lê, para decidir se o Tutor trava ou não para o próprio aluno. Não há leitura por coordenação ou rede, exportação, alteração de nota, alteração de permissão nem aprovação de saída de IA.

Envio externo: nenhum. A trava acontece antes de qualquer chamada ao modelo. O comentário de `tutor.repository.ts:282-283` (limite, extensão e tempo adicional nunca vão para o contexto do modelo) continua valendo, e a ramificação nova nem lê esses campos.

Seed/fixture: sintético. Os títulos são inventados ("Prova no papel do 2ºB", "Prova no papel de Matemática"), os alunos vêm de `novoAluno`, as aplicações vêm de `criarAtividade` e da rota da 2.0, e a tentativa lida é inserida por SQL só com ids. Não há nome, matrícula nem resposta real.

Pergunta de fechamento: a tarefa não grava nem envia nada sobre o aluno. Por isso o que o sistema já responde à secretaria sobre um aluno continua igual.

Bloqueantes: nenhum.

Recomendações:
- Para o papel, a consulta ainda traz `iniciadaEm` e `limiteBaseEm` (`tutor.repository.ts:250-251`), que a ramificação do papel descarta. Não vaza nada, porque fica dentro do método, mas vale registrar no comentário de `consultaDasAvaliativasAbertas` que esses campos não servem ao papel. Assim ninguém os reaproveita fora da trava.
- O `afterEach` encerra a prova no papel com a marca `educa.encerra_papel` direto no SQL do teste. Quando a rotina de encerrar da 6.0 existir, troque por ela, para que o teste não fixe um atalho do banco que a produção não usa.

## revisor-geral · 1ª rodada · APROVADO · 2026-11-29 08:58:43 · `tasks/prd-prova-no-papel/8_task.md`

VEREDITO: APROVADO

Escopo: respeitado. A 8.1 e a 8.2 estão feitas. O código não toca a prova online, e a segunda chamada no papel continua para a 9.0.

Aderência à Tech Spec: ok. Bate com a linha "Tutor" da §7c (`#quemTrava`, sem `limite_base_em`, solta no `fecha_em`) e com a linha "Tutor" do `cenarios.md` §1. O caso depois do `fecha_em` confere `estado = 'aberta'` antes de afirmar que o Tutor responde, e isso derruba a mutação "travar até o `encerrada_em`". A tarefa declara "nenhuma" divergência, e não achei divergência sem registro.

Portão local: carimbo válido ("portão local válido para o código atual (typecheck, lint, segredo, dependencias, unidade, alvo)").

Bloqueantes: nenhum.

Recomendações:
- `apps/api/src/tutor/tutor.repository.ts:296-297`: o comentário de duas linhas repete o que a linha 280 da docstring de `avaliativaAberta` já diz. Basta deixar no comentário o motivo de não ler o `estado`: a rotina que encerra pode demorar.
- `apps/api/src/tutor/tutor.repository.ts:248`: o `modo` passou a sair em `consultaDasAvaliativasAbertas`, e um teste lê o `.toSQL()` dessa mesma consulta para o `EXPLAIN`. Vale conferir que o plano continua no índice `(escola_id, turma_id, id)`. Não deve mudar, porque a coluna nova só entra no `select`.
- `apps/api/src/tutor/tutor-trava-da-prova.int.test.ts`: o `encerrarNoPapel` simula, dentro do teste, a marca `educa.encerra_papel` da rotina da 6.0. Quando a 6.0 entregar a rotina de encerrar, o teste deve passar a usar a fixture dela, para não ficarem dois jeitos de encerrar a prova no papel.
- `tasks/prd-prova-no-papel/8_task.md:4`: a lista de subagentes obrigatórios ganhou o `tenancy-guardian` e o `privacy-guardian`. Não é erro, mas a mudança não aparece em "Recomendações sem aplicar" nem em nenhuma divergência registrada. Vale uma linha dizendo por quê.

## infra-guardian · 1ª rodada · APROVADO · 2026-11-29 08:58:52 · `tasks/prd-prova-no-papel/8_task.md`

VEREDITO: APROVADO
Caminho quente tocado: tutor
Rate limit: ok. A tarefa não mexe em limite: o freio por aluno e por escola do `/v1/tutor/mensagens` segue como estava.
Fila e prioridade: ok. Nada vai para a fila e nada roda demorado no request. A conferência só lê.
Concorrência: protegida. A operação só lê e não há "busca, verifica, grava" novo.
Índice e paginação: ok. Não entra query nova: a mudança só acrescenta `modo` ao `select` de `consultaDasAvaliativasAbertas`, que continua descendo por `atividade_aplicada_turma_idx (escola_id, turma_id, id)`. Na prova no papel, o turno deixa de ler `extensao_de_tempo` e as quedas da API, duas leituras a menos por turno às 10h.
Degradação de IA: não se aplica. Nenhuma chamada de modelo nova.
Migration: não se aplica.
Métrica e alerta: ok. O desvio fica dentro de `#quemTrava`, que continua medido por `medirATrava` (`tutor.trava.duracao{escola_id}`) em todo desfecho. Não há alerta novo.
Bloqueantes: nenhum.
Recomendações:
- O título do caso em `apps/api/src/tutor/tutor-trava-da-prova.int.test.ts` é "a primeira por id" e depende de a ordenação de texto do JS bater com a ordem de UUID do Postgres. Bate com hex minúsculo, mas vale um comentário de uma linha dizendo isso.
- A prova no papel vencida e ainda aberta continua voltando na consulta a cada turno até a rotina da 6.0 encerrá-la. O custo é desprezível, mas convém registrar na 6.0 que a demora para encerrar não pesa no Tutor.
- O cenário de carga do Tutor não foi atualizado. A mudança só tira leituras, então isso não bloqueia. Se a 6.0 ou a 9.0 mexerem nessa consulta, aí vale incluir no cenário uma turma com prova no papel aberta.

Não rodei o teste de integração. A aprovação se apoia na leitura do diff, de `tutor.repository.ts` e das restrições do schema. Pelo `atividade_aplicada_janela_inteira`, toda prova no papel tem `fecha_em`, então a saída antecipada para `fechaEm === null` não alcança o papel.

Arquivos auditados:
- `apps/api/src/tutor/tutor.repository.ts` (linhas 242-316)
- `apps/api/src/tutor/tutor-trava-da-prova.int.test.ts`
- `packages/core/src/db/schema/atividade-aplicada.ts` (restrições, linhas 90-106)

## test-engineer · 1ª rodada · APROVADO · 2026-11-29 08:59:28 · `tasks/prd-prova-no-papel/8_task.md`

VEREDITO: APROVADO

**Cenários exigidos:**
- **Caminho feliz:** prova no papel aberta e dentro da janela, com `409 TUTOR_PAUSADO_EM_AVALIACAO` pela rota.
- **Borda 1:** depois do `fecha_em`, com a aplicação ainda `aberta` e a tentativa lida (`envio = 'papel'`, sem `limite_base_em`), o Tutor responde. É a mutação que `cenarios.md` §1 pede: travar até o `encerrada_em` em vez do `fecha_em`.
- **Borda 2:** a prova no papel de amanhã não trava.
- **Borda 3:** uma extensão que sobrou na aplicação do papel não estica a janela.
- **Borda 4:** duas provas no papel abertas na turma, a primeira por id já vencida. O laço não pode parar nela.
- **Borda 5:** aluno sem tentativa, que faltou ou ainda não foi lido. A turma inteira trava.
- **Permissão:** só a turma da prova trava. O aluno da outra turma da mesma escola segue livre.
- **Isolamento:** a consulta segue com o escopo do contexto, e o caso `o escopo (regra 10)` já existente cobre a mesma consulta. A tarefa não mexe em cláusula de escopo.
- **Concorrência:** não se aplica, porque a conferência só lê.

**Cobertos** (`apps/api/src/tutor/tutor-trava-da-prova.int.test.ts`, 28 de 28 verdes rodados por mim):
- **Linhas 1 e 4 da tabela:** `dentro da janela trava a turma da prova, e só ela…`. Usa duas turmas, confere `titulosDaTrava` e a rota (`409` e `202`). O aluno está sem tentativa, o que também cobre a borda 5.
- **Linha 2:** `depois do \`fecha_em\` o Tutor responde…`. A tentativa é lida por SQL, e o caso confere `estado = 'aberta'` antes de afirmar que o Tutor destrava, então não passa por causa do `encerrada_em`. Confere também o `202` pela rota.
- **Linha 3:** `a prova no papel de amanhã não trava; aberta há um minuto, trava`.
- **Linha 5:** `a extensão de tempo não existe no papel…`. Tem controle real: a mesma extensão numa prova online da outra turma segura o aluno dela. Esse é o único caso que distingue o novo ramo do papel do caminho online.
- **Linha 6:** `duas provas no papel abertas na turma…`. A ordem por id segue a `orderBy(asc(id))` da consulta.
- **Mutações:** conferi os quatro blocos contra o `git diff` e cada um cai no caso certo:
  - tirar o `modo` do `select` e trocar o `if` do modo derrubam o caso da extensão, porque o caminho online passa a ler a extensão de 30 minutos;
  - o `+24h` derruba o `toBeUndefined` depois do `fecha_em`;
  - o `continue` trocado por `return undefined` derruba o caso das duas provas.

  O `return { titulo }` dentro do ramo, que não tem bloco próprio, também é pego pelo primeiro `expect` do caso depois do `fecha_em`. Nenhuma cláusula nova fica sem bloco.
- **Sem prazo frágil:** o relógio é o `now()` do banco dos dois lados, pelo `moverJanela` e pelo `agora` da consulta, então não depende de a máquina estar folgada.
- **Sem desligar nada:** não há `.skip` nem teste comentado. O provedor de IA é o adaptador falso (`startFakeModel`).

**Bloqueantes:** nenhum.

**Recomendações:**
1. No arquivo `tasks/prd-prova-no-papel/8_task.md`, o quarto bloco de mutação (linhas 105 a 111) não tem a linha `falha:`. Ela é opcional, mas com `falha: toBe(tituloDe.get(segunda))` o portão confere que o vermelho cai na asserção certa, como já acontece nos outros três blocos.
2. Falta um caso misto: uma prova no papel vencida e ainda aberta, com menor id, ao lado de uma prova online da mesma turma dentro da janela. Esse caso também passa pelo `continue`, e hoje só a combinação de duas provas no papel está provada.
3. O caso `dentro da janela…` não distingue o ramo novo, porque o caminho online também travaria a turma. Ele vale como caminho feliz e prova da rota. Pode ser bom dizer isso na Autoconferência, para a validação não ler esse caso como prova do ramo.

## revisor-geral · 2ª rodada · APROVADO · 2026-11-29 09:16:42 · `tasks/prd-prova-no-papel/8_task.md`

VEREDITO: APROVADO

Escopo: respeitado

Aderência à Tech Spec: ok

Portão local: carimbo válido. O `conferir` responde "portão local válido para o código atual (typecheck, lint, segredo, dependencias, unidade, alvo)".

Bloqueantes: nenhum

Recomendações:
- `apps/api/src/tutor/tutor-trava-da-prova.int.test.ts:413-417`: o caso novo, com uma prova no papel e uma online, depende de o papel ter id menor que a online. O teste confere isso com `expect(papel < online).toBe(true)`. O id da `atividade_aplicada` é `uuidv7()`, que segue o instante em que a linha foi criada. As duas provas nascem em requisições separadas, então a ordem quase sempre se mantém. Se um dia ela inverter, o teste falha com mensagem clara, sem passar em falso. A regra 40 já registra esse limite do v7, e não há o que mudar agora.
- O comentário novo em `apps/api/src/tutor/tutor.repository.ts:296` cita os checks `atividade_aplicada_papel_avaliativa_com_janela` e `atividade_aplicada_janela_inteira`. Os dois existem no schema e nas migrations 0068 e 0070. Se algum deles for renomeado, o comentário precisa ser atualizado junto.

Desta rodada conferi o seguinte:
- As recomendações da 1ª rodada foram aplicadas: o comentário do ramo do papel e da linha `fechaEm === null`, o comentário de `consultaDasAvaliativasAbertas`, a linha dos quatro guardiões no documento, a ressalva na resposta 3 da Autoconferência, a linha `falha:` no quarto bloco de mutação e o destino de cada recomendação que ficou sem aplicar.
- Os dois casos novos são integração de verdade e distinguem o ramo novo. No caso misto, trocar o `continue` por `return undefined` deixa o teste vermelho. O caso de isolamento cobre a escola e o ano trocados, nos dois sentidos, e tem um controle positivo: a escola B, no contexto dela, alcança a própria prova.
- O diff não mexe em comportamento de produção, só em comentários e testes.

## test-engineer · 2ª rodada · APROVADO · 2026-11-29 09:16:59 · `tasks/prd-prova-no-papel/8_task.md`

VEREDITO: APROVADO

Cenários exigidos: os mesmos da 1ª rodada (aprovada), mais os dois casos que a recomendação dela pediu. O primeiro é o caso misto: uma prova no papel vencida e ainda aberta, de menor id, ao lado de uma prova online na janela. O segundo é o isolamento da prova no papel entre escolas e entre anos letivos.

Cobertos:
- **Caso misto**, `a prova no papel já fechada, ainda aberta e de menor id não esconde a prova online da mesma turma que está na janela` (`apps/api/src/tutor/tutor-trava-da-prova.int.test.ts:411`). O id é `uuidv7()` (`packages/core/src/db/schema/atividade-aplicada.ts:49`). O papel passa pela rota e pelo `moverJanela` antes de a online nascer, então os dois ids caem em milissegundos diferentes. Mesmo assim o teste confere `papel < online` antes de afirmar, e por isso não passa sem exercer a cláusula se a ordem virar. Com o `continue` trocado por `return undefined`, o papel vencido devolveria `undefined` e o `toBe('Prova online na janela')` ficaria vermelho. O caso prova o `continue` por um segundo caminho, além do caso das duas provas no papel.
- **Isolamento do papel** (`tutor-trava-da-prova.int.test.ts:433`). Escola A com o ano da B: sem a cláusula `escola_id`, a consulta acharia a prova, porque o ano e a turma são da B. Escola B com o ano da A: sem a cláusula `ano_letivo_id`, também acharia. A leitura no contexto da própria B é o controle positivo. Assim cada uma das duas cláusulas de escopo tem um teste que quebraria sem ela.
- **Código de produção**: só comentários em `apps/api/src/tutor/tutor.repository.ts:241`, `:296` e `:298`. Não há cláusula nova, então não falta bloco de mutação. O quarto bloco ganhou a linha `falha: toBe(tituloDe.get(segunda))`, e ela bate com a asserção da linha 408.
- **Tabela de testes** de `tasks/prd-prova-no-papel/8_task.md`: as duas linhas novas citam os nomes exatos dos casos.
- **Autoconferência**: a resposta 3 agora diz que o caso `dentro da janela trava a turma da prova…` não distingue o ramo novo, como foi recomendado.
- Não há `.skip`, mock da regra nem provedor de IA. As provas concorrentes do mesmo aluno não mudaram nesta rodada.
- **Rodei** `npx vitest run apps/api/src/tutor/tutor-trava-da-prova.int.test.ts` na raiz: 30 de 30 verdes (28 da rodada anterior mais os 2 novos).

Bloqueantes: nenhum.

Recomendações:
- O caso misto prova o `continue`, mas só o caso das duas provas no papel está num bloco de mutação. Um bloco a mais em "Mutações", com a mesma troca e `teste:` apontando para o caso misto, faria o portão provar isso, e não só esta leitura.
- A asserção `expect(papel < online)` compara texto e depende de o uuid sair em hexadecimal minúsculo, como diz o comentário da linha 403. Se a ordem um dia virar, o caso fica vermelho e não verde por engano, então não é risco. Mas um caso que estrutura um teste e não prova regra fica mais claro com uma mensagem própria (`expect(papel < online, 'o papel precisa vir antes por id').toBe(true)`).
