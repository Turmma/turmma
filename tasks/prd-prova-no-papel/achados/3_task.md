# Achados das revisões — `tasks/prd-prova-no-papel/3_task.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## tenancy-guardian · 1ª rodada · APROVADO · 2026-11-29 12:50:24 · `tasks/prd-prova-no-papel/3_task.md`

VEREDITO: APROVADO

**Tabelas verificadas:** nenhuma tabela é nova nesta tarefa. A `folha_resposta` e a `versao_da_prova` vêm da 1.0. A 0071 só troca o gatilho `tentativa_atividade_envio_do_modo` e cria o `atividade_aplicada_modo_imutavel`, sem coluna nova. A função do gatilho lê `atividade_aplicada` filtrando por `escola_id = NEW.escola_id`, e quando não acha a linha devolve só o erro da FK.

**Queries verificadas** (`apps/api/src/atividade/prova-no-papel/folhas.repository.ts`):
- **Alcance da aplicação:** `#aplicacaoNoAlcance` filtra escola e ano pelo contexto, `modo = 'papel_foto'` e o vínculo confirmado do professor da sessão na turma e na disciplina. Vale para `aplicacao` e para `aplicacaoTravada`.
- **Lista:** `lista` filtra o vínculo e a folha por escola e ano do contexto, e os joins de `usuario`, `tentativa_atividade` e `resposta_atividade` casam pela escola e pelo ano da folha.
- **Leituras e escritas da folha:** `folhaAtivaTravada`, `folhaAtiva`, `substituir` e `versaoComMenosFolhas` filtram escola e ano. O `saveSeNaoTemAtiva` grava escola e ano a partir do contexto.
- **Primeira folha:** o `alunosDaTurmaEntre`, reaproveitado, filtra escola, ano, turma, aluno confirmado e conta ativa.
- **Controller:** nenhuma rota aceita `escolaId` do cliente. O corpo é vazio por esquema, os dois ids passam pelo `IdPipe` e são UUID, e o `turmaId` sai da aplicação lida no servidor.
- **Respostas de erro:** coordenação, rede e aluno caem em `nunca` na matriz. Fora do alcance, a resposta é o `NAO_ENCONTRADO` do inexistente, com o mesmo corpo, testado.
- **Rede:** esta tarefa não cria nada agregado para a rede.
- **`@Unscoped()`:** não aparece.

**Teste de isolamento:** presente e efetivo (`apps/api/src/atividade/prova-no-papel/prova-no-papel-isolamento.int.test.ts`).
- O bloco do repository roda em três contextos: escola B com o ano dela, escola A com o ano da B e escola B com o ano da A.
- Tirando o `escolaId` de qualquer leitura, de `versaoComMenosFolhas` ou de `substituir`, o terceiro contexto fica vermelho. Tirando o `anoLetivoId`, o segundo fica.
- Tirando o vínculo do professor, o caso "sem vínculo / noutra disciplina" fica vermelho.
- Tirando a conferência `alunosDaTurmaEntre` do service, o caso com `doC`, `daB` e o inexistente fica vermelho, pela contagem de folhas.

**Bloqueantes:** nenhum.

**Recomendações:**
1. Em `folhas.repository.ts:80`, a `lista(aplicacaoId, turmaId)` recebe a turma como argumento, separada da aplicação. Hoje o service passa a turma da aplicação lida no alcance, então não há furo. Mas a 4.0, a 5.0 e a 6.0 vão reaproveitar o método, e um chamador que passe a turma errada mistura alunos de turmas da mesma escola. Derivar a turma no próprio repository, pela aplicação, fecha isso por construção.
2. Em `folhas.repository.ts:123` e `:133`, `folhaAtivaTravada` e `folhaAtiva` confiam que o chamador já conferiu `#aplicacaoNoAlcance`. O escopo de escola e ano está garantido. A autorização por objeto dentro da escola (professor de outra turma) depende do service, e convém deixar isso escrito no docblock para as tarefas que vão reaproveitar os métodos.
3. A lista não é paginada e ordena em memória. O tamanho é limitado pela turma, então não bloqueia, mas fica registrado para o `infra-guardian` (regra 80, item 8).
4. A linha 192 do teste de isolamento tem a indentação desalinhada (`ativa:`).

## conformidade-reviewer · 1ª rodada · APROVADO · 2026-11-29 12:50:29 · `tasks/prd-prova-no-papel/3_task.md`

VEREDITO: APROVADO

A tarefa 3.0 não toca em `Nota`, em correção nem em agente de IA. Ela cria a lista das folhas, a reimpressão, a migration 0071, as versões distintas e a validação de `versoes` em `acoes.ts`. Pela D83, a folha do papel é lida sem IA. Não editei nenhum arquivo.

Caminhos de escrita em Nota: nenhum nesta tarefa — todos com autor humano? sim. Procurei por `nota`, `lancad`, `llm` e `correc` nos quatro arquivos novos do módulo e no diff, e não achei escrita em `nota` nem em `correcao`. A tarefa grava só em três lugares:
- `folha_resposta`: o INSERT de `saveSeNaoTemAtiva` e o UPDATE de `substituida_em` em `substituir`, em `apps/api/src/atividade/prova-no-papel/folhas.repository.ts:142` e `:177`.
- `atividade_aplicada`: o aplicar ganhou só uma recusa nova, sem gravação nova.
- Dois gatilhos na `0071`: a tentativa tem `envio = 'papel'` se e só se a aplicação é `papel_foto`, e `modo` e `versoes` não mudam depois do INSERT. Os dois só recusam, e nenhum cria tentativa nem resposta.

Decisão autônoma sobre aluno: ausente. A versão da primeira folha (`versaoComMenosFolhas`) e o sorteio de ordens distintas (`distribuicao.ts`) decidem só a logística do caderno. Não decidem aprovação, reprovação nem encaminhamento.

Aprovação registrada: ok, e não se aplica aqui. Nenhuma saída de IA nasce nesta tarefa, e a exceção da D47 não aparece fora do tutor.

Supervisão do tutor: ok, e não se aplica aqui. O tutor não é tocado; a trava do tutor no dia da prova é a 8.0, em outra linha. A lista das folhas mostra ao professor só fatos da prova: `lida`, `manual`, `falta` e `sem_folha`, tirados da tentativa e da `origem` da resposta. Não mede comportamento, tempo nem navegação, e não infere estado emocional, de acordo com o item 7.

Autonomia declarada e visível: sim, e não se aplica aqui. Nenhum agente novo, e nenhum nível foi alterado.

Bloqueantes: nenhum.

Os itens 8 e 9 também estão cumpridos:
- **Item 8 (D46 e D55):** não há discursiva nem redação, nem campo de nota ou conceito. A saída tem só `alunoId`, `nome`, `codigo` e `situacao`, e o caso de contrato exige que não saiam `versao`, `ordem`, `gabarito` nem `explicacao`.
- **Item 9 (medir o professor, D45):** não há métrica de professor. As duas rotas dão `nunca` para a coordenação e a rede na matriz (`packages/shared/src/permissao/matriz.ts:277`, `:326`, `:424`) e são `turma_vinculada` só para o professor (`:375`).

Recomendações:
- Os docblocks de `apps/api/src/atividade/prova-no-papel/prova-no-papel.service.ts` poderiam dizer em uma linha que a situação `manual` vem da `resposta_atividade` com `registrada_por` humano. Assim, quem ler a 5.0 e a 6.0 vê de imediato que a lista não depende de nada produzido por IA. É só texto.
- Na 5.0 e na 6.0, que gravam a resposta lida e a lançada à mão, este revisor precisa voltar a olhar a trilha até a aprovação do lote: o registro da validação (D56), `registrada_por` humano em toda `origem`, e a anulação nunca automática.

## privacy-guardian · 1ª rodada · APROVADO · 2026-11-29 12:50:40 · `tasks/prd-prova-no-papel/3_task.md`

VEREDITO: APROVADO

Campos pessoais tocados: nenhum campo novo. A lista `GET /v1/atividades-aplicadas/:id/papel/folhas` devolve `alunoId`, `nome`, `codigo` e `situacao` de aluno ao professor da turma e da disciplina. A reimpressão devolve só `codigo`. A 0071 troca um gatilho e cria outro, sem coluna nova.

Fora da tabela de dados do docs/lgpd.md: nada. `folha_resposta` e `versao_da_prova` já estão na linha 62 de `docs/lgpd.md`, com finalidade e retenção (`trabalho_do_aluno`). O caderno impresso está na linha 61 e a imagem da folha na linha 60.

Autorização por objeto: ok.
- **A aplicação** tem o alcance em `folhas.repository.ts:44-52`: escola e ano vêm do contexto, a aplicação precisa ser `papel_foto` e o professor precisa de vínculo confirmado na turma e na disciplina do artefato.
- **O aluno** só passa de dois jeitos. Ou tem folha ativa nesta aplicação, com escola e ano do contexto (`:127`, `:137`). Ou está na turma de agora, pela conferência que já existe (`prova-no-papel.service.ts:76`).
- **Troca de id na URL:** a aplicação de outra escola, de outra turma ou de outra disciplina, a aplicação online, o aluno de outra turma da escola, o aluno da escola B, o id de professor e o id inexistente respondem todos o mesmo `NAO_ENCONTRADO`, e nada é gravado. Os casos estão em `prova-no-papel-isolamento.int.test.ts:115` e `:148`.
- **Matriz de permissão:** coordenação, rede e aluno estão como `nunca` em `ver_folhas` e `imprimir` (`matriz.expectativa.ts:102-106`, `:241-245`, `:522-526`).
- **"Não encontrado" e "sem permissão" respondem igual:** sim. Nos gatilhos da 0071, a aplicação de outra escola cai no erro da FK, o mesmo de um id que não existe, e há teste disso em `prova-no-papel.int.test.ts`.

DTO e contrato: `folhaNaListaSchema` e `reimpressaoResponseSchema` são `strictObject`, e o service passa a saída por `.parse` (`prova-no-papel.service.ts:52`, `:84`). Nenhuma entidade sai inteira, nunca saem versão, ordem, gabarito ou explicação, e as duas rotas mandam `Cache-Control: no-store`. O teste de contrato novo em `apps/api/test/contracts.test.ts` fixa a lista exata de campos e prova que uma versão enxertada é recusada.

Logs: limpos. Os arquivos novos de `prova-no-papel/` não têm logger, e as mensagens de `RAISE` da 0071 não levam nenhum dado.

Auditoria: presente onde a regra exige. Leitura do professor da própria turma e reimpressão não entram na lista do item 10. O payload `atividade.aplicada` ficou mais apertado em `packages/core/src/auditoria/acoes.ts:794-795`: `versoes` agora é inteiro de 1 a 4 e amarrado ao `modo`, com teste em `acoes.test.ts`.

Envio externo: nenhum. A tarefa não chama IA nem provedor.

Seed/fixture: sintético. Os nomes nos testes são do tipo "Aluna Sintética Ana" e "Aluno Sintético Caio", e não aparece e-mail, CPF nem telefone.

Pergunta de fechamento: o código responde. `folha_resposta` entra no arquivo do titular (`packages/core/src/titular/leitura-do-titular.ts`), sem o código, sai com o aluno na eliminação e com a tentativa no expurgo do ano. A tarefa não manda nada para fora.

Bloqueantes: nenhum.

Recomendações:
1. `prova-no-papel-isolamento.int.test.ts:117` testa coordenação, aluno e professora de outra escola, mas não o papel `rede`. A matriz e o `matriz.test.ts` já cobrem esse caso. Ainda assim, uma sessão de rede no mesmo laço deixaria a prova de ponta a ponta nas duas rotas, que é a primeira coisa que o jurídico de prefeitura pergunta.
2. A parte da lista com folha (`folhas.repository.ts:96-109`) não filtra conta desativada, e isso é de propósito: o transferido continua lido e lançado. Vale escrever no docblock de `lista` que a conta desativada com folha ativa também aparece, para nenhum revisor futuro achar que é falha de fim de vínculo (item 18).
3. Se a lista passar de `MAXIMO_DE_ALUNOS_NA_LISTA_DA_PROVA`, o `.parse` da saída em `prova-no-papel.service.ts:52` lança erro. Não vaza dado, mas vale um teste que prove que o filtro global devolve o erro curto e tipado, sem o `ZodError` no corpo.

## infra-guardian · 1ª rodada · APROVADO · 2026-11-29 12:51:09 · `tasks/prd-prova-no-papel/3_task.md`

VEREDITO: APROVADO
Caminho quente tocado: prova | migration
Rate limit: ok
Fila e prioridade: ok
Concorrência: protegida
Índice e paginação: ok
Degradação de IA: não se aplica
Migration: compatível
Métrica e alerta: ok
Bloqueantes: nenhum

**O que aguenta a manhã de segunda:**

- **Rate limit.** As duas rotas novas passam pelo `RateLimitGuard` global. O balde é do usuário e da escola do token, sem chave por IP.
- **Nada demorado no request.** A lista e a reimpressão não geram PDF, não chamam modelo e não fazem lote. O PDF é da tarefa 4.0.
- **Concorrência.** Duas reimpressões do mesmo aluno, duas primeiras folhas e o encerrar disputando com a reimpressão se resolvem no banco. A reimpressão trava a aplicação (`FOR SHARE`) e depois a folha (`FOR UPDATE`). A primeira folha usa `ON CONFLICT DO NOTHING` sobre o índice parcial `folha_resposta_uma_ativa_por_aluno` e relê a folha ativa. Os quatro casos têm teste com `WriteBlockTrigger` (`apps/api/src/atividade/prova-no-papel/folhas.int.test.ts:334-409`).
- **Índices.** Todas as consultas novas usam índice que começa pela escola: o índice parcial da folha ativa, `vinculo_turma_idx`, a chave única da tentativa e `resposta_atividade_uma_por_questao` no `exists` da situação `manual`.
- **Prova online.** O gatilho sem `WHEN` da 0071 não acrescenta leitura ao `comecar` nem ao envio. O `WHEN` da 0070 (`NEW.envio IS DISTINCT FROM 'papel'`) já disparava em toda tentativa online, que nasce com `envio` nulo. O custo de antes se mantém, e o k6 `infra/k6/prova-online.js` já cobre o `comecar` e o `enviar`.
- **Migration.** Não cria coluna, índice nem check. Tem `lock_timeout` de 5 s, e o código anterior nunca grava `envio = 'papel'` em aplicação online nem muda `modo` ou `versoes`. O `WHEN` do gatilho novo deixa passar o UPDATE que repete o valor. O runbook diz o que não fazer na volta ao código anterior.

Recomendações:
- `packages/core/drizzle/0071_modo_da_prova_no_papel_imutavel.sql`: `DROP TRIGGER` pede `ACCESS EXCLUSIVE` em `tentativa_atividade`, que cresce com o número de alunos. A trava é curta, o `lock_timeout` protege e o deploy é fora do horário letivo, então não bloqueia. Mesmo assim, vale trocar o par `DROP` + `CREATE` por `CREATE OR REPLACE TRIGGER` (Postgres 14+), que evita derrubar o gatilho e, pelo que sei, também evita essa trava; vale conferir no Postgres de produção antes de trocar.
- `docs/runbook.md:1456`: o trecho dá a entender que a 0071 passou a ler a aplicação em todo `comecar`, mas isso já acontecia desde a 0070. Vale deixar dito que o custo não mudou, para ninguém procurar regressão de latência por causa dessa migration.
- `apps/api/src/atividade/prova-no-papel/folhas.repository.ts` (`lista`): a lista não é paginada. Está dentro da Tech Spec, porque o tamanho é o da turma mais os transferidos e o lote tem teto de 200. Se aparecer turma muito grande, registre o teto no Tech Spec ou no TODO.
- `apps/api/src/atividade/prova-no-papel/prova-no-papel.service.ts:50`: dois alunos que entraram depois, reimpressos ao mesmo tempo, podem cair na mesma versão de menos folhas. Não é perda de dado e só desequilibra uma folha. Basta registrar como comportamento aceito no `cenarios.md`.

## revisor-geral · 1ª rodada · REPROVADO · 2026-11-29 12:52:27 · `tasks/prd-prova-no-papel/3_task.md`

VEREDITO: REPROVADO
Escopo: respeitado
Aderência à Tech Spec: divergência no código de erro do `404` do `alunoId` (techspec §4)
Portão local: carimbo válido ("portão local válido para o código atual (typecheck, lint, segredo, dependencias, unidade, alvo)")

Bloqueantes:
- `apps/api/src/atividade/prova-no-papel/prova-no-papel.service.ts:45`. A techspec §4, linha 75, diz: "Um só `404 FOLHA_NAO_E_DESTA_PROVA`, para código e `alunoId`." A reimpressão é a primeira rota com `:alunoId`. Ela recusa o aluno fora do alcance com `ErrorCode.NAO_ENCONTRADO`, e o docblock da linha 9 promete esse mesmo código para "o aluno de fora e o código antigo". `FOLHA_NAO_E_DESTA_PROVA` não existe em `packages/shared/src/errors/error-code.ts`. Nenhuma tarefa da spec o cria, e o `3_task.md` diz "Divergências resolvidas nesta tarefa: Nenhuma" (Autoconferência, item 8). É uma escolha de contrato de API feita sem registro. O teste `prova-no-papel-isolamento.int.test.ts:33` fixa `NAO_ENCONTRADO` e com isso trava a divergência no lugar.
  Correção exigida, uma das duas:
  - (a) criar `FOLHA_NAO_E_DESTA_PROVA` (404) em `packages/shared` e usá-lo na recusa do `alunoId` da reimpressão, com os casos de isolamento ajustados e corpo idêntico para o de outra turma, o da escola B e o inexistente;
  - (b) parar e levar ao Arquiteto, para que a techspec §4 e o `cenarios.md` §2 passem a dizer `NAO_ENCONTRADO` para o `alunoId`, com a divergência escrita no `3_task.md`.

  Sem uma das duas, a 5.0 e a 6.0 herdam duas respostas diferentes para o mesmo "não é desta prova".

Recomendações:
- `folhas.repository.ts:12`, `:57` e `:69`: `segundaChamadaDe` é lido e entra em `AplicacaoDoPapel`, mas nada desta tarefa o usa. Ele pertence ao alcance dos convocados, que é da 9.0. Melhor tirar agora e pôr na 9.0.
- `folhas.repository.ts:55-72`: `aplicacao` e `aplicacaoTravada` repetem a mesma lista de colunas. Um `const` com as colunas, ou um parâmetro de trava, deixa uma fonte só.
- `prova-no-papel.service.ts:20`: `quantos(situacao: string)` pode receber `SituacaoDaFolha`, e aí o typecheck pega uma situação escrita errado.
- `folhas.repository.ts:79-91`: a consulta dos alunos sem folha repete os filtros de `AtividadeAplicadaRepository.alunosDaTurmaEntre` (`atividade-aplicada.repository.ts:312`). A justificativa é que esta precisa do nome. Hoje os critérios batem, mas são dois lugares para manter iguais. O certo é extrair o predicado do vínculo de aluno ativo e usar nos dois lugares, para a lista e a reimpressão não divergirem sobre quem está na turma.

## test-engineer · 1ª rodada · APROVADO · 2026-11-29 12:53:53 · `tasks/prd-prova-no-papel/3_task.md`

VEREDITO: APROVADO

**Cenários exigidos:**
- **Caminho feliz:** a lista traz um item por aluno, com código e situação (falta, lida, manual, sem folha), e as contagens batem com o SQL. A reimpressão troca o código na mesma versão e marca a antiga com `substituida_em`. O aluno sem folha ganha a primeira na versão com menos folhas; no empate, na de menor número.
- **Casos de borda:**
  - aluno transferido depois da prova;
  - aluno que saiu antes do dia, com folha;
  - aluno que entrou depois;
  - duas "Ana Souza" na mesma turma;
  - aluno que faltou (situação `falta`);
  - reimpressão com tentativa já gravada;
  - duas aplicações da mesma turma;
  - prova encerrada;
  - vínculo pendente, vínculo encerrado e conta desativada.
- **Permissão:** coordenação, aluno e professora de outra escola recebem o `404` da matriz. Também dão `404` o professor sem vínculo, o de vínculo encerrado na turma e aberto noutra, o de outra disciplina e a colega de outra turma.
- **Isolamento:** aplicação da B, `alunoId` de outra turma da A, `alunoId` da B (sem `23503`), escola sem ano em curso. O repository também é testado sozinho, em três contextos cruzados de escola e ano.
- **Concorrência:** reimpressão × reimpressão, a mesma corrida com o aluno transferido, primeira folha × primeira folha, e encerrar × reimpressão.
- **Item 3.5:** a 0071 nos dois sentidos, `modo` e `versoes` imutáveis, versões distintas, o teto de ordens possíveis, o papel encerrado na extensão e o `versoes` de `acoes.ts`.

**Cobertos:**
- Todas as linhas da tabela "Testes que provam a regra" têm o caso citado pelo nome, conferido um a um em `folhas.int.test.ts`, `prova-no-papel-isolamento.int.test.ts`, `contracts.test.ts`, `prova-no-papel.int.test.ts`, `distribuicao.test.ts`, `aplicar-no-papel.int.test.ts`, `extensao.int.test.ts` e `acoes.test.ts`.
- As quatro corridas disparam duas chamadas em paralelo de verdade, com a ordem forçada por `WriteBlockTrigger` ou pela transação do encerrar aberta.
- As asserções olham o resultado: o SQL das folhas e das tentativas, o código devolvido nas duas respostas, as chaves proibidas procuradas no JSON inteiro e o corpo do `404` comparado ao do inexistente.
- `mutacoes.ts --faltando` responde: "Nenhuma linha nova de produção com condição fica sem bloco".
- Sem `.skip`, sem teste comentado e sem mock de código nosso; não há IA nesta tarefa.
- Rodei de novo: `distribuicao.test.ts` (18 testes), e `folhas.int.test.ts` com `prova-no-papel-isolamento.int.test.ts` (30 testes), todos verdes.
- Itens que esta tarefa não testa, com motivo:
  - o `404` do código antigo na leitura, c:18 e c:21: fica com a 5.0;
  - os convocados da segunda chamada (§2): ficam com a 9.0;
  - a rede: já coberta por `packages/shared/src/permissao/matriz.test.ts:167-169`.

**Bloqueantes:** nenhum.

**Recomendações:**
1. `tasks/prd-prova-no-papel/3_task.md:118`: a linha "--faltando: 13 linhas (92 blocos, 6 motivos)" está velha, porque a ferramenta hoje não acusa nenhuma linha. Atualize ou apague.
2. Há blocos de mutação repetidos em `3_task.md`, idênticos linha a linha, e cada um custa uma rodada no portão:
   - 274-280 e 611-617;
   - 282-288 e 619-625;
   - 306-311 e 719-722;
   - 313-318 e 724-729.
3. `3_task.md:806` e `:811`: os motivos de "mutante equivalente" valem só para o plano de consulta de hoje.
   - O desempate `a.alunoId.localeCompare(b.alunoId)` de `porNome` só é equivalente se o `selectDistinct` devolver as linhas por `alunoId`. A regra 40 diz que o id v7 não é ordem de negócio.
   - O mesmo vale para `asc(versaoDaProva.numero)`.
   - Os casos que já existem pegariam a mutação que inverte o critério, de forma determinística: `b.alunoId.localeCompare(a.alunoId)` no caso das duas "Ana Souza", e `desc(versaoDaProva.numero)` no caso dos seis pares. Declare esses dois blocos no lugar dos motivos.
4. `folhas.int.test.ts:110`: a prova da ordem alfabética funciona por acaso. O aluno da fixture, "Aluno Sintético Caio Moreira", é criado antes de Ana, e a ordem de criação deixa de coincidir com a alfabética. Crie no próprio caso um aluno de nome alto (um "Zeca") antes de "Ana", para a prova não depender da fixture.
5. `folhas.int.test.ts:343` e `:388`: sem o `.for('update')`, o vermelho é o `esperarNaTrava` estourando os 15 s.
   - Com um padrão mais largo, `'%folha_resposta%'`, a segunda chamada esperaria no `UPDATE` do `substituir`.
   - O vermelho passaria a ser o da regra: o `ON CONFLICT` cai no `InvariantException` e a resposta é `500`.
6. `folhas.int.test.ts:324-330` (c:41): o caso de reimprimir depois de encerrar confere as folhas, mas não as respostas. Uma linha conferindo `resposta_atividade` fecha o "respostas intactas" do cenário.

Arquivos auditados:
- `apps/api/src/atividade/prova-no-papel/folhas.int.test.ts`
- `apps/api/src/atividade/prova-no-papel/prova-no-papel-isolamento.int.test.ts`
- `apps/api/src/atividade/prova-no-papel/folhas.repository.ts`
- `apps/api/src/atividade/prova-no-papel/prova-no-papel.service.ts`
- `packages/core/drizzle/0071_modo_da_prova_no_papel_imutavel.sql`
- `tasks/prd-prova-no-papel/3_task.md`

## revisor-geral · 2ª rodada · APROVADO · 2026-11-29 13:46:49 · `tasks/prd-prova-no-papel/3_task.md`

VEREDITO: APROVADO

Escopo: respeitado

Aderência à Tech Spec: ok

Portão local: carimbo válido. O `conferir` saiu com código 0 e passou typecheck, lint, segredo, dependências, unidade e alvo.

Bloqueantes: nenhum.

A correção da rodada 1 foi feita pela opção (a):
- `FOLHA_NAO_E_DESTA_PROVA` agora existe em três lugares: em `packages/shared/src/errors/error-code.ts:159`, em `packages/shared/src/errors/messages.ts:51`, e com o status 404 em `packages/core/src/error/domain.exception.ts:63`.
- `apps/api/src/atividade/prova-no-papel/prova-no-papel.service.ts:47` usa esse código na recusa do `alunoId`. A aplicação que o professor não alcança continua respondendo `NAO_ENCONTRADO`, e o docblock da classe passou a descrever as duas recusas.
- Os dois testes foram ajustados para o novo código:
  - `prova-no-papel-isolamento.int.test.ts:152` cobre o aluno de outra turma, o da escola B, a professora, a coordenação e o id inexistente.
  - `folhas.int.test.ts:215` cobre o aluno com vínculo pendente, o com vínculo encerrado e o com conta desativada.
- O bloco de mutação que volta o código para `NAO_ENCONTRADO` está declarado no `3_task.md`, por volta da linha 757. Com ele, essa divergência não volta sem ficar vermelha.
- O item 8 da Autoconferência agora segue a Tech Spec §4. Como a escolha seguiu o que a spec já dizia, não há divergência a registrar.

As recomendações de 2 a 14 da ordem também foram aplicadas ou levadas para "Recomendações sem aplicar" e para o `TODO.md`, cada uma com o seu destino.

Recomendações:
- `tasks/prd-prova-no-papel/3_task.md:101`: o item 8 diz que o `grep` "acha os dois em `techspec.md` §4 e `cenarios.md` §2". O `cenarios.md` não tem `FOLHA_NAO_E_DESTA_PROVA`: as linhas 109 e 110 dizem só `404`. Isso não contradiz a decisão, mas a frase afirma algo que o arquivo não tem. Ela deveria dizer que o código aparece só na techspec e que o cenário diz `404`.
- `apps/api/src/atividade/prova-no-papel/prova-no-papel.controller.ts:25`: o `alunoId` fora do formato de UUID responde `NAO_ENCONTRADO`, pelo `IdPipe`, e não `FOLHA_NAO_E_DESTA_PROVA`. Não vaza nada, porque o formato não é segredo, e o docblock do service avisa. Mesmo assim, a Tech Spec §4 fala em "um só 404" para o `alunoId`. Vale o Arquiteto deixar escrito na §4 que o id malformado é da validação da rota, antes de a 5.0 aplicar a mesma regra ao código da folha.
- `apps/api/src/atividade/prova-no-papel/folhas.int.test.ts:233-246`: o caso "a lista acima do teto" deixa fixado como esperado um `500 ERRO_INTERNO`. Ele prova que o erro sai curto e tipado, que era o pedido, mas trava um 500 como contrato. Quando a 4.0 tratar o teto (o item já está no `TODO.md`), esse caso deve passar a esperar um erro de domínio. Os 201 alunos com sessão também pesam no tempo da suíte. Isso é área do `test-engineer`.

Arquivos citados:
- apps/api/src/atividade/prova-no-papel/prova-no-papel.service.ts
- apps/api/src/atividade/prova-no-papel/prova-no-papel.controller.ts
- apps/api/src/atividade/prova-no-papel/prova-no-papel-isolamento.int.test.ts
- apps/api/src/atividade/prova-no-papel/folhas.int.test.ts
- packages/shared/src/errors/error-code.ts
- tasks/prd-prova-no-papel/3_task.md

## infra-guardian · 2ª rodada · APROVADO · 2026-11-29 13:46:54 · `tasks/prd-prova-no-papel/3_task.md`

VEREDITO: APROVADO

Caminho quente tocado: prova, migration

Rate limit: ok. Esta rodada não muda nenhum limite.

Fila e prioridade: ok. Esta rodada não toca a fila.

Concorrência: protegida. Nos dois casos de corrida de `apps/api/src/atividade/prova-no-papel/folhas.int.test.ts`, a espera é `esperarNaTrava(bancada.pool, '%folha_resposta%', 2)`. O helper aceita o terceiro argumento (`write-block-trigger.ts:23`). A primeira transação aparece em `pg_stat_activity` com o `UPDATE` parado na trava consultiva, e a segunda aparece na trava de linha. Se o `.for('update')` for retirado, a segunda chega à mesma contagem esperando no `UPDATE`, e o teste fica vermelho com o `500`, que é o vermelho da regra, e não com o estouro de espera.

Índice e paginação: ok. Esta rodada não traz query nova. A lista sem paginação continua registrada no `TODO.md`, com dono e com o teto `MAXIMO_DE_ALUNOS_NA_LISTA_DA_PROVA`.

Degradação de IA: não se aplica.

Migration: compatível. Na `0071_modo_da_prova_no_papel_imutavel.sql`, só o comentário mudou, e a migration ainda não foi aplicada fora do ramo. O texto novo bate com a `0070`: o gatilho dela tem `WHEN (NEW."envio" IS DISTINCT FROM 'papel')` (`0070_*.sql:98`). Então a `0070` já lia a aplicação em todo `comecar` e em todo envio online, e a frase nova do `docs/runbook.md` está correta.

Métrica e alerta: ok. Esta rodada não acrescenta caminho quente nem alerta.

Bloqueantes: nenhum.

Recomendações:
- `apps/api/src/atividade/prova-no-papel/folhas.int.test.ts`, caso `a lista acima do teto`: quando a lista passa do teto, a resposta é `500 ERRO_INTERNO`. Em uma turma maior que 200, isso entra na taxa de 5xx e pode acionar o plantão durante a aula por um limite conhecido. A recomendação é anotar no item do `TODO.md` que a saída futura é paginar ou devolver um erro tipado 4xx, para não deixar um `500` esperado.
- O novo `FOLHA_NAO_E_DESTA_PROVA` (404) devolve o mesmo corpo para o aluno de outra turma, o da escola B, quem não é aluno e o inexistente. Isso foi conferido em `prova-no-papel-isolamento.int.test.ts` e em `folhas.int.test.ts`. Fica registrado para a 5.0, que deve reaproveitar o mesmo código para o código de folha antigo, sem criar uma terceira resposta.

## conformidade-reviewer · 2ª rodada · APROVADO · 2026-11-29 13:46:54 · `tasks/prd-prova-no-papel/3_task.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum nesta tarefa nem neste diff. A 3.0 grava só em `folha_resposta`, na reimpressão e na primeira folha. A situação `manual` da lista lê `resposta_atividade.origem`, e essa resposta tem `registrada_por` obrigatório e da equipe da escola: o check `resposta_atividade_origem_e_autor_juntos` e o gatilho `resposta_atividade_registrada_por_da_equipe` da 0070, em `packages/core/drizzle/0070_*.sql:61` e `:112-114`. Todos com autor humano? sim, não há escrita em Nota.

Decisão autônoma sobre aluno: ausente. A rodada 2 mexe no código de erro do `alunoId` (`FOLHA_NAO_E_DESTA_PROVA`), nas colunas lidas, no tipo de `quantos`, em docblocks, testes, runbook e no comentário da 0071. Nada disso aprova, reprova ou encaminha aluno.

Aprovação registrada: ok. Esta tarefa não tem saída de IA, e nada na lista nem na reimpressão vem de modelo. A exceção do tutor (D47) não aparece aqui.

Supervisão do tutor: ok, fora do escopo do diff. O Tutor não é tocado.

Autonomia declarada e visível: sim. Nenhum agente novo, nenhum nível mudou.

Bloqueantes: nenhum.

Conferência da rodada:
- **Correções exigidas por mim na 1ª rodada:** nenhuma.
- **Minha recomendação da 1ª rodada (item 12 da ordem) foi feita, e as frases batem com o código.** Ela pedia que o docblock dissesse que a situação `manual` vem de resposta com `registrada_por` humano. O docblock de `apps/api/src/atividade/prova-no-papel/prova-no-papel.service.ts:8-11` e o de `lista` em `apps/api/src/atividade/prova-no-papel/folhas.repository.ts:167` agora dizem isso. Conferi contra a 0070: o autor é professor ou coordenação, pela função `exigir_equipe_da_escola`, e a origem nunca existe sem autor.
- **O `conformidade-reviewer` está nos subagentes obrigatórios.** Entrou na linha da `3_task.md` com o motivo, e já está nas linhas de `5_task.md:4` e `6_task.md:4`. Lá ele volta para a trilha da aprovação do lote (D56), o `registrada_por` em toda `origem` e a anulação nunca automática.
- **Itens 7 e 8 (supervisão e medida do professor):** o diff não toca em navegação, emoção, indicador nem ranking de professor.

Recomendações: nenhuma nova. Na 5.0 e na 6.0, confirmar que a leitura da folha por foto (D83 e D89, sem IA) chega a `Nota` só pela aprovação do lote com o registro da validação (D56). Essa é a próxima trilha deste revisor.

## tenancy-guardian · 2ª rodada · APROVADO · 2026-11-29 13:46:56 · `tasks/prd-prova-no-papel/3_task.md`

VEREDITO: APROVADO

Tabelas verificadas: nenhuma tabela nova nesta rodada. O diff não mexe em schema. A `0071` só mudou o texto do comentário. `folha_resposta`, `versao_da_prova`, `atividade_aplicada`, `tentativa_atividade` e `resposta_atividade` ficam como foram aprovadas na 1ª rodada: com `escolaId` e `anoLetivoId`, e id UUID.

Queries verificadas:
- `FolhasRepository.aplicacao` e `aplicacaoTravada`: agora usam a mesma lista de colunas (`COLUNAS_DA_APLICACAO`). O filtro de alcance (`#aplicacaoNoAlcance`) é o mesmo de antes: escola e ano do token, `modo = 'papel_foto'`, vínculo confirmado do professor na turma e na disciplina. `segundaChamadaDe` saiu da leitura, e com isso nada novo é exposto.
- `lista`, `folhaAtiva`, `folhaAtivaTravada`, `substituir`, `versaoComMenosFolhas` e `saveSeNaoTemAtiva`: só os comentários mudaram. As condições continuam com escola e ano do token.
- `ProvaNoPapelService.reimprimir` (`apps/api/src/atividade/prova-no-papel/prova-no-papel.service.ts:47`): o `alunoId` fora do alcance passou a responder `FOLHA_NAO_E_DESTA_PROVA` (404).
  - A checagem da aplicação vem antes: a de outra escola continua recebendo `NAO_ENCONTRADO`, qualquer que seja o `alunoId`. A resposta, portanto, não revela se o aluno existe na escola B.
  - O de outra turma, o da escola B, o professor, a coordenação e o UUID inexistente recebem o mesmo corpo. O id fora do formato responde `NAO_ENCONTRADO` já na validação da rota, então isso também não revela nada.
  - Nenhum endpoint aceita `escolaId` do cliente. Nenhum `@Unscoped()` novo.
- Erro acima do teto (`MAXIMO_DE_ALUNOS_NA_LISTA_DA_PROVA`): devolve `500 ERRO_INTERNO` com as chaves `codigo`, `mensagem` e `requisicaoId`, sem `ZodError`, sem nomes e sem o esquema. Não vaza nada.

Teste de isolamento: presente e efetivo.
- `apps/api/src/atividade/prova-no-papel/prova-no-papel-isolamento.int.test.ts:150-152` prova o mesmo corpo `FOLHA_NAO_E_DESTA_PROVA` para os cinco casos e confere por SQL que nada foi gravado. Há um bloco de mutação que troca o código de volta para `NAO_ENCONTRADO`.
- Os blocos que removem `escolaId` e `anoLetivoId` da folha ativa travada e do `substituir` continuam em `3_task.md`, um de cada.
- Os blocos que saíram eram cópias exatas de outros que continuam: nenhuma condição de escopo ficou sem mutação.
- O caso do papel `rede` não foi aplicado, com motivo registrado: as fixtures não criam sessão de `rede`. A matriz e o `matriz.test.ts` cobrem esse caso. O motivo procede.

Correções exigidas na rodada anterior: nenhuma. O item 1 da ordem, exigido pelo revisor-geral, foi atendido pela opção (a).

Bloqueantes: nenhum.

Recomendações:
- `apps/api/src/atividade/prova-no-papel/folhas.repository.ts:39`: o comentário da classe ainda diz "o mesmo `404` do inexistente" para o aluno fora das duas portas. Isso pode ser lido como `NAO_ENCONTRADO`. Escrever `FOLHA_NAO_E_DESTA_PROVA`, como já diz o comentário do service.
- Na 5.0: o código de folha antigo, o de outra aplicação e o de outra escola precisam responder o mesmo `FOLHA_NAO_E_DESTA_PROVA`, e o teste de isolamento dela precisa incluir o código da escola B ao lado do inexistente. Se não for assim, os dois códigos de erro desta tarefa deixam de cumprir a Tech Spec §4.

## privacy-guardian · 2ª rodada · APROVADO · 2026-11-29 13:47:05 · `tasks/prd-prova-no-papel/3_task.md`

**VEREDITO: APROVADO**

Nesta rodada li só o que mudou desde a 1ª: o diff de código em `.processo/ordens/diff-3_task-r2-codigo.txt`, o diff de `3_task.md` e a ordem `3_task-r1.md`. Não houve correção exigida pela privacidade na 1ª. A recomendação 10 (sessão de `rede` no teste de isolamento) foi recusada com justificativa, e a 11 (lista acima do teto) foi atendida. A 12 também, no trecho que me cabe.

```
VEREDITO: APROVADO
Campos pessoais tocados: nenhum campo novo. A lista das folhas continua devolvendo só alunoId, nome e situação.
Fora da tabela de dados do docs/lgpd.md: nada.
Autorização por objeto: ok
Logs: limpos
Auditoria: presente onde a regra exige. A tarefa não tem exportação nem leitura por coordenação ou rede.
Envio externo: nenhum, a tarefa não chama IA.
Seed/fixture: sintético
Bloqueantes: nenhum
Recomendações: duas, no fim
```

**Autorização por objeto, com o id trocado na URL.**
- **Aplicação que o professor não alcança:** a de outra escola, de outra turma, de outra disciplina, a online, a encerrada e a inexistente recebem o mesmo `NAO_ENCONTRADO` (`prova-no-papel.service.ts:20` e `:36`).
- **`alunoId` que não é desta prova:** o aluno de outra turma, o da escola B, o professor, a coordenação e o id inexistente recebem um só `FOLHA_NAO_E_DESTA_PROVA` (404), em `prova-no-papel.service.ts:47`. O status e a mensagem do catálogo são os mesmos para todos, então a resposta não confirma que algum desses ids existe (`messages.ts:51`). O teste que prova isso é `prova-no-papel-isolamento.int.test.ts:150-153`.
- **Os dois códigos são distintos sem vazar:** o `FOLHA_NAO_E_DESTA_PROVA` só sai depois que a aplicação passou pelo alcance (linha 36 antes da 47). Quem recebe esse código já alcança a aplicação, e o código não diz nada sobre o aluno.
- **Dúvida sobre o fim de vínculo:** está fechada pelo docblock de `lista` (`folhas.repository.ts:163-169`). Ele diz que a conta desativada ou transferida com folha ativa aparece pela folha, e não pelo vínculo (regra 20, item 18). Conferi contra o código e o texto bate.

**Erro sem dado no corpo.** O caso novo `a lista acima do teto` (`folhas.int.test.ts:233-247`) cria 201 alunos sintéticos e confere três coisas: a resposta é 500 `ERRO_INTERNO`, o corpo tem só `codigo`, `mensagem` e `requisicaoId`, e não aparece nada de `zod`, `issues`, `too_big` nem `alunos`. O `AllExceptionsFilter` (`packages/core/src/error/all-exceptions.filter.ts:63-85`) responde com a mensagem do catálogo e grava no log só o resumo do erro, sem a mensagem nem o conteúdo do `ZodError`.

**Recusa da recomendação 10.** O `SessaoFixtures.sessoes` aceita só coordenador, professor e aluno, então não há sessão de `rede` nas fixtures. O `404` da rede segue coberto pela matriz e por `matriz.test.ts`. A recusa está registrada em `3_task.md` e eu aceito.

**Recomendações (não bloqueiam):**
1. Hoje a lista acima de 200 alunos responde `ERRO_INTERNO`. É seguro para a privacidade, mas a professora fica sem a lista. O item já está no `TODO.md` para a 4.0, e quando a lista for paginada ela deve devolver só o mesmo DTO de três campos.
2. Na 5.0, quando o código de folha antigo, de outra aplicação ou inexistente passar a usar `FOLHA_NAO_E_DESTA_PROVA`, o teste de isolamento deve conferir que o corpo inteiro é igual entre esses casos e o do `alunoId` de fora, e não só o código.

**Pergunta de fechamento.** Sim, o código responde. Sobre um aluno, a tarefa só guarda folha (versão e código) e resposta com origem e `registrada_por`, as duas presas à aplicação, à escola e ao ano. Nada sai para fora: não há envio externo nem log com dado pessoal.

## test-engineer · 2ª rodada · APROVADO · 2026-11-29 13:48:51 · `tasks/prd-prova-no-papel/3_task.md`

VEREDITO: APROVADO

Cenários exigidos (esta é a 2ª rodada, e audito só o diff desde a 1ª e o que ele afeta):
- O `alunoId` que não é desta prova responde `404 FOLHA_NAO_E_DESTA_PROVA`, com o mesmo corpo para o aluno de outra turma, o da escola B, o professor, a coordenação e o inexistente. É o item 1 da ordem, a correção do revisor-geral.
- A lista sai em ordem alfabética sem depender da ordem de criação nem do id (item 5).
- O desempate de `porNome` e o `asc(versaoDaProva.numero)` deixam de ser "mutante equivalente" e ganham bloco (item 6).
- Os blocos repetidos saem e a contagem do `--faltando` é atualizada (item 7).
- Na corrida das reimpressões, o vermelho do `.for('update')` passa a ser o da regra (item 8).
- A reimpressão depois de encerrar deixa as respostas intactas (item 9).
- A lista acima de `MAXIMO_DE_ALUNOS_NA_LISTA_DA_PROVA` devolve erro curto e tipado (item 11).

Cobertos:
- **Item 1:** os dois testes conferem `NAO_E_DESTA_PROVA`: `prova-no-papel-isolamento.int.test.ts:152`, com os cinco ids, e `folhas.int.test.ts:215`, com o aluno pendente, o encerrado e o desativado. A seção "Mutações" tem o bloco da troca `FOLHA_NAO_E_DESTA_PROVA` → `NAO_ENCONTRADO`, e o bloco antigo da linha foi atualizado para o código novo. O código bate com `techspec.md:75`.
- **Item 5:** "Aluna Sintética Aba" é criada depois de Ana e precisa aparecer antes dela (`folhas.int.test.ts:112-114`). Isso derruba a ordem por criação e a ordem por id v7.
- **Item 6:** há três blocos novos: o nome invertido, o `alunoId` invertido (o caso das duas "Ana Souza") e `numero desc` (o caso dos seis pares). Os dois motivos foram retirados.
- **Item 7:** saíram seis blocos duplicados (as duas leituras da folha ativa e o `substituir`). A conta fecha: 92 − 6 + 4 = 90 blocos, 6 − 2 = 4 motivos, `--faltando: 0`.
- **Item 8:** conferi `esperarNaTrava` (`apps/api/test/write-block-trigger.ts:23`): ela conta sessões em `wait_event_type = 'Lock'` cujo texto casa com `%folha_resposta%`. Com a contagem 2, a primeira (parada no `UPDATE`) e a segunda são contadas com a trava ou sem ela. Sem o `for update`, a segunda espera no `UPDATE` e o vermelho é o `500`, e não um prazo estourando.
- **Item 9:** agora há leitura por SQL antes, `toHaveLength(2)` como controle positivo e comparação de `resposta_atividade` depois de encerrar.
- **Item 11:** o teto roda numa escola à parte, com 201 alunos. O teste confere o corpo `{erro:{codigo,mensagem,requisicaoId}}` e a ausência de `zod|issues|too_big|alunos`.
- **Item 10 (`rede`):** a justificativa de não se aplicar procede. `PAPEIS_DE_USUARIO` é `['coordenador','professor','aluno']` (`packages/shared/src/permissao/matriz.ts:22`), então as fixtures não têm sessão de rede.
- **Itens 2 a 4, 12 a 14:** são refatoração, docblock, tipo, texto e indentação, sem cláusula nova que exija bloco. Os docblocks batem com o código.
- **Rodei os dois arquivos da raiz** (`npx vitest run apps/api/src/atividade/prova-no-papel/folhas.int.test.ts apps/api/src/atividade/prova-no-papel/prova-no-papel-isolamento.int.test.ts`): 31 de 31 passam.
- **Na primeira tentativa, os mesmos arquivos falharam com `500 ERRO_INTERNO`.** Rodei de dentro de `apps/api`, e ali falta a condição `source` do `vitest.config.ts` da raiz, de modo que o teste carrega o `dist` desatualizado (gerado às 08:14, antes do código novo). Era o ambiente da minha tentativa, não defeito do código.
- Não há `.skip`, nem mock que esconda a regra, nem chamada de IA.

Bloqueantes: nenhum.

Recomendações:
1. A linha "quem não é aluno confirmado da turma de agora" da tabela de testes do `3_task.md` ainda diz só `404` na reimpressão, mas o teste fixa `FOLHA_NAO_E_DESTA_PROVA`. Escrever o código ali, como as linhas do `alunoId` de outra turma e do da B já fazem.
2. O `alunoId` fora do formato responde `NAO_ENCONTRADO` (`prova-no-papel-isolamento.int.test.ts:141`), e o `alunoId` válido que não é desta prova responde `FOLHA_NAO_E_DESTA_PROVA`. Não vaza existência, porque o formato o cliente já conhece. Mas a Tech Spec §4 diz "um só `404` … para `alunoId`", e a 5.0 vai herdar duas respostas para o aluno da rota. Vale o revisor-geral ou o Arquiteto confirmar que a validação do `IdPipe` fica de fora desse "um só".
3. O caso `a lista acima do teto` fixa o `500` como comportamento esperado. Ele está registrado no `TODO.md` e prova o que a recomendação pediu, mas quem fizer a paginação na 4.0 precisa trocar essa asserção, e não só acrescentar outra.
