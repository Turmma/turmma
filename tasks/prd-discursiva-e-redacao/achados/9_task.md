# Achados das revisões — `tasks/prd-discursiva-e-redacao/9_task.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## tenancy-guardian · 1ª rodada · APROVADO · 2026-12-06 10:25:07 · `tasks/prd-discursiva-e-redacao/9_task.md`

VEREDITO: APROVADO

Tabelas verificadas: nenhuma tabela nova e nenhuma migration nesta tarefa. A tarefa só grava e apaga em `correcao_discursiva` (que já tem `escola_id`, `ano_letivo_id` e UUID), em `entrega` e em `auditoria`. As duas ações de auditoria novas guardam só o aluno, o número, a versão e o lote, todos como UUID ou inteiro, sem texto.

Queries verificadas:
- `packages/core/src/atividade/correcao-de-objetiva.repository.ts:511` (`deleteDiscursivasPendentes`): a escola e o ano vêm do contexto (`requireEscolaId()`, `requireAnoEmCurso()`), mais a aplicação e `aprovada_em is null`. O cliente não passa escopo nenhum.
- `apps/api/src/atividade/discursiva/correcao-discursiva.repository.ts:76` (`#aplicacao`, que agora lê também a turma, a disciplina e o modo): continua filtrada por `#noAlcance` (escola, ano e vínculo confirmado do professor).
- `CorrecaoDeObjetivaRepository.lotesVigentes`, que `#loteDaReabertura` chama: filtra por `#escopoDoLote` (escola, ano e tipo).
- `CorrecaoRepository.lockLote`, que `EntregaService.#lockERejeitarOLote` chama: a leitura prévia passa por `#lotes` (escopo e vínculo do professor), e a trava da aplicação filtra por escola e ano.
- `EntregaRepository.porId` e `decidir`: o escopo já existia e não mudou.
- `substituirOAprovado` e `corrigirOuSubstituir` (`packages/core/src/atividade/encerramento.ts`): só usam repositories que já aplicam o escopo, e recebem a aplicação depois que ela foi achada no alcance.
- Os dois `AuditoriaRecorder.save` novos: a escola vem do contexto.
- Nenhum endpoint aceita `escolaId` no corpo ou na query. O único campo novo na entrada é o booleano `reabrir`.
- Nenhum `@Unscoped()` novo, e a tarefa não toca a camada de rede.

Teste de isolamento: presente e efetivo.
- Em `apps/api/src/atividade/discursiva/rever-correcao.int.test.ts:584`, o descarte roda no contexto da escola B (com o ano da A) e no ano da B (com a escola A). Se a cláusula de `escolaId` ou a de `anoLetivoId` sair do `delete`, a outra continua casando, a versão 2 é apagada e o `toEqual([])` falha. As duas mutações estão declaradas no `9_task.md`.
- Em `:605`, a mutação que tira o filtro da aplicação quebra o teste.
- Em `:569`, a colega de outra turma da mesma escola recebe para o substituto existente o mesmo `NAO_ENCONTRADO` que recebe para um id aleatório, tanto em reabrir quanto em rejeitar, e o estado não muda.
- A mensagem de erro não revela se o dado existe. A aplicação ou o lote fora do alcance dão `NAO_ENCONTRADO`, o mesmo do inexistente. O `lockLote` que devolve `undefined` responde o mesmo código. O `CONFLITO` só responde depois que a aplicação e a `ref` foram achadas no alcance.

Bloqueantes: nenhum.

Recomendações:
- `apps/api/src/atividade/discursiva/rever-correcao.int.test.ts:568`: a escola `b` só entra no teste do repository. Vale um caso pela rota em que a professora da escola B tenta `PUT … reabrir: true` e `rejeitar` com o id da aplicação e do lote da escola A, e recebe 404 sem nada mudar. Hoje o 404 entre escolas pela rota depende de testes anteriores, da 7.0 e da entrega, e não do arquivo desta tarefa.
- `packages/core/src/atividade/correcao-de-objetiva.repository.ts:511`: o método apaga em `correcao_discursiva`, mas mora em `CorrecaoDeObjetivaRepository`. O nome do repository engana quem procura onde se apaga a correção da discursiva. A recomendação é mover para um repository da discursiva no `core`, ou deixar um comentário de por que ficou ali.

Arquivos auditados:
- packages/core/src/atividade/correcao-de-objetiva.repository.ts
- packages/core/src/atividade/descarte-de-discursiva.ts
- packages/core/src/atividade/encerramento.ts
- apps/api/src/atividade/discursiva/correcao-discursiva.service.ts
- apps/api/src/atividade/discursiva/correcao-discursiva.repository.ts
- apps/api/src/entrega/entrega.service.ts
- apps/api/src/atividade/discursiva/rever-correcao.int.test.ts

## conformidade-reviewer · 1ª rodada · APROVADO · 2026-12-06 10:25:31 · `tasks/prd-discursiva-e-redacao/9_task.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum novo. Esta tarefa só grava versões de `correcao_discursiva` e um lote substituto pendente, e nenhum dos dois vale para o aluno sem validação. Três caminhos foram verificados:
- **A reabertura.** Entra pelo `PUT`, com `reabrir` e o professor da sessão como autor. A versão nasce pendente, e o lote substituto também.
- **A reaprovação.** Passa por `aprovar-lote`, que já existe da 8.0 e grava uma validação nova. O caso "reaprovado" prova as duas validações e mostra que a versão 1 mantém a `validacao_id` e o `aprovada_em` da primeira.
- **O descarte.** Só apaga, só versão pendente, e só dentro de `EntregaService.decidir`, que é chamado por uma pessoa.

Nenhum job, worker, seed ou caminho de IA chama `substituirOAprovado`, `descartarDiscursivasPendentes` ou `CorrecaoDiscursivaService`. Procurei os usos fora dos testes e só aparecem a API, o core e o schema. Todos com autor humano? sim.

Decisão autônoma sobre aluno: ausente.

Aprovação registrada: ok.
- **A versão reaberta não chega ao aluno antes da aprovação.** O aluno segue lendo a aprovada até a validação nova (`rever-correcao.int.test.ts:151`, `:177`, `:189`).
- **Rejeitar exige justificativa.** O schema pede `justificativa` com tamanho mínimo (`packages/shared/src/assistente/entrega.ts:84`).
- **Nada rejeitado chega ao aluno.** Rejeitar o substituto apaga a versão pendente e deixa a 1 aprovada (`:257`, `:274`).
- **As duas ordens da corrida entre aprovar e rejeitar estão cobertas.** Quando a rejeição chega primeiro, a aprovação é recusada e nenhuma validação nova nasce.
- **A auditoria responde "quem fez e quando".** `correcao_discursiva.reaberta` e `correcao_discursiva.descartada` são gravadas uma por alvo, com `autor_usuario_id` do professor, e levam só ids, número e versão. O catálogo fechado em `packages/core/src/auditoria/acoes.ts:933` e `:944` usa `strictObject`, e o teste de `acoes.test.ts:284` recusa nível, devolutiva e texto.

D55 / regra 70 item 2a: nenhuma IA entra no fluxo. A versão nova é escrita pelo professor. O lote substituto recorrige as objetivas pelo gabarito, sem modelo, e não guarda nota nem conceito nas discursivas.

Supervisão do tutor: não se aplica, a tarefa não mexe no tutor.

Autonomia declarada e visível: sim, sem mudança. Nenhum agente novo, e o nível de nenhum agente foi alterado.

Supervisão não é vigilância e indicador de professor (itens 7, 8 e 9): a tarefa não mexe nisso.

Rodei `npx vitest run --project integracao apps/api/src/atividade/discursiva/rever-correcao.int.test.ts` uma vez: os 24 testes passaram.

Bloqueantes: nenhum.

Recomendações:
1. Quando não há o que reabrir, o `reabrir: true` é ignorado em silêncio (`apps/api/src/atividade/discursiva/correcao-discursiva.service.ts:76-81`). A resposta é a mesma de um salvar comum, então o cliente não sabe se houve reabertura. Na 14.0, a tela "Rever correção" não deve dizer "o lote volta a esperar aprovação" sem confirmar isso pelo estado do lote. Outra saída é devolver se houve reabertura no DTO.
2. Rejeitar o substituto apaga a versão de fato, e o rastro que sobra é só a auditoria por id, sem conteúdo. Isso está certo pela regra 20. Mas vale uma frase no dossiê de conformidade (D61) dizendo que a versão rejeitada não fica guardada, para a escola não procurar por ela.
3. A docblock de `EntregaService` (`apps/api/src/entrega/entrega.service.ts:40`) poderia citar a regra 70, item 3, junto com o RF16, para ligar o descarte a "nada rejeitado chega ao aluno".

Arquivos auditados:
- `apps/api/src/atividade/discursiva/correcao-discursiva.service.ts`
- `apps/api/src/entrega/entrega.service.ts`
- `packages/core/src/atividade/descarte-de-discursiva.ts`
- `packages/core/src/atividade/correcao-de-objetiva.repository.ts`
- `packages/core/src/atividade/encerramento.ts`
- `packages/core/src/auditoria/acoes.ts`
- `apps/api/src/atividade/discursiva/rever-correcao.int.test.ts`

## revisor-geral · 1ª rodada · APROVADO · 2026-12-06 10:25:51 · `tasks/prd-discursiva-e-redacao/9_task.md`

**VEREDITO: APROVADO**

**Escopo:** respeitado. As subtarefas 9.1, 9.2 e 9.3 estão feitas. A tela "Rever correção" (14.0) e o arquivo do titular com as versões (10.0) ficaram de fora, como pede a tarefa. Os arquivos além dos previstos (`encerramento.ts`, `acoes.ts`, `acoes.test.ts`, `correcao-discursiva.int.test.ts`) estão declarados na tabela de divergências e servem a esta tarefa.

**Aderência à Tech Spec:** ok. A tarefa diverge da spec em três pontos, e os três estão registrados na `techspec.md` §5.7, no parágrafo "Como a 9.0 fechou a reabertura e a rejeição":
- `reabrir` sem efeito quando não há o que reabrir;
- `FUNCAO_SUSPENSA` sem gravar nada;
- o lote substituto criado por `substituirOAprovado`, em vez de uma cópia do lote aprovado.

As duas primeiras também estão no `cenarios.md` §1, em duas linhas novas de RF16. A terceira diz como o lote nasce e não muda o que se observa. A quarta divergência da tabela só troca um teste. Nenhuma divergência existe apenas no `9_task.md`.

A ordem das travas bate com a §5.6. A rejeição passa por `lockLote`: a aplicação em `for key share`, depois o lote em `for update`, e só então o descarte e a decisão. A reabertura trava a aplicação em `for update` antes de ler o lote vigente. O primeiro lote rejeitado, sem `substitui_id`, não apaga nada.

**Portão local:** carimbo válido (typecheck, lint, segredo, dependências, unidade, alvo).

**Bloqueantes:** nenhum.

**Recomendações:**
1. `packages/core/src/atividade/descarte-de-discursiva.ts`: `descartarDiscursivasPendentes` devolve quantas versões apagou, mas o único chamador (`entrega.service.ts`, em `#lockERejeitarOLote`) descarta esse número. O retorno pode virar `void`, ou ser usado.
2. `packages/core/src/atividade/correcao-de-objetiva.repository.ts`: `deleteDiscursivasPendentes` apaga `correcao_discursiva` de dentro do repository da correção de objetiva. O arquivo estava previsto, mas o nome da classe passa a enganar quem procura onde se escreve a discursiva. Vale levar para um repository da discursiva no `core` quando a 10.0 mexer nisso.
3. `apps/api/src/atividade/discursiva/rever-correcao.int.test.ts`, linhas 447, 499, 526 e 553: `esperarNaTrava(apoio, 'select %')` aceita qualquer `select` que estiver esperando trava. Por enquanto funciona porque só a transação do teste espera, mas pode dar falso verde se outra consulta esperar no mesmo instante. Um padrão mais estreito, como o usado nas linhas 371, 394, 423 e 472, deixa a corrida mais firme.
4. `tasks/prd-discursiva-e-redacao/9_task.md`, terceira linha da tabela de divergências: cita `correcao-discursiva.repository.ts` como "arquivo além dos previstos", mas ele já está em "Arquivos previstos". Só ajustar o texto.
5. `apps/api/src/entrega/entrega.service.ts`: a rejeição do lote agora passa pelo alcance do `CorrecaoRepository` (turma e disciplina, só `lote_de_correcao`), além do alcance do `EntregaRepository`. As duas regras hoje são iguais. Se divergirem, a mesma entrega responde `NAO_ENCONTRADO` por um caminho e decide pelo outro. Vale uma linha no docblock de `#lockERejeitarOLote` dizendo que os dois alcances precisam continuar iguais.

## privacy-guardian · 1ª rodada · APROVADO · 2026-12-06 10:26:11 · `tasks/prd-discursiva-e-redacao/9_task.md`

VEREDITO: APROVADO

A tarefa 9.0 não cria campo pessoal nem envia dado para fora, e não deixa dado de aluno em log, erro ou resposta. Achei duas lacunas de documentação e de alcance do arquivo do titular; ficaram como recomendações porque nenhuma viola a regra 20 hoje. Rodei só o teste de unidade da auditoria (50 de 50 passaram). Os de integração não rodei; li os casos.

**Campos pessoais tocados:** `correcao_discursiva`, que é o nível e a devolutiva do professor. Ganha uma versão pendente nova na reabertura e perde as pendentes quando o lote substituto é rejeitado. Há também duas ações novas de auditoria, `correcao_discursiva.reaberta` e `correcao_discursiva.descartada`. Cada uma grava `{ alunoId, numero, versao, entregaId }` em `depois`, o que o esquema estrito em `packages/core/src/auditoria/acoes.ts` garante e o caso novo em `acoes.test.ts` confere. Não há coluna nem migration nova. A aplicação lida em `correcao-discursiva.repository.ts` passa a trazer turma, disciplina e modo, que ficam dentro do serviço e não chegam ao DTO `respostaCorrigida`.

**Fora da tabela de dados do docs/lgpd.md:** nenhum campo. A tabela já cobre `correcao_discursiva` (linha 50) e a auditoria "só ids, estados e datas" (linha 127). O caminho novo de apagar uma versão não está descrito (ver recomendação 1).

**Autorização por objeto:** ok.
- O `PUT` com `reabrir` trava a aplicação dentro do alcance da professora, por escola, ano, turma e disciplina com vínculo confirmado.
- O `decidir` acha o lote por `EntregaRepository.porId`, com vínculo confirmado, e o `lockLote` repete o escopo. O descarte só usa a aplicação que vem do lote travado.
- No `deleteDiscursivasPendentes`, a escola e o ano vêm do contexto.
- Fiz o teste de trocar o id: a colega de outra turma e um id inexistente recebem o mesmo 404, e nada muda (`rever-correcao.int.test.ts:569`). Escola B, ano da B e outra aplicação não apagam nada (`:584`, `:605`).

**Logs:** limpos. Nenhuma chamada de logger nos arquivos alterados. Os erros levam só o código: `CONFLITO`, `NAO_ENCONTRADO`, `FUNCAO_SUSPENSA`.

**Auditoria:** presente. Há uma `correcao_discursiva.reaberta` por versão criada e uma `correcao_discursiva.descartada` por versão apagada, na mesma transação. Nenhuma leva texto, nível ou devolutiva, e os testes conferem com uma frase sentinela (`:153`, `:269`, `:308`). A rejeição do primeiro lote não grava descarte (`:244`). A aprovação continua auditada como antes.

**Envio externo:** nenhum. `substituirOAprovado` recorrige as objetivas pelo gabarito, sem modelo e sem `ExecucaoAgente` (D55 respeitada).

**Seed/fixture:** sintético. Ana, Bia e Caio, "Texto sintético…", rubrica sintética.

**Pergunta de fechamento:** o código responde. As versões aprovadas e a pendente entram no arquivo do titular (Tech Spec §7, leitura feita na 1.0 e conferida na 10.4). Não há envio externo. As versões descartadas somem de fato, e o ato fica na auditoria com os ids.

**Bloqueantes:** nenhum.

**Recomendações:**
1. Em `docs/lgpd.md:50`, na coluna de retenção, falta dizer que a versão pendente também é apagada quando o lote substituto é rejeitado, com o ato registrado em `correcao_discursiva.descartada` (vigência + 5 anos). Hoje o texto cita só o expurgo e a eliminação, e "a aprovada não se apaga de outro jeito".
2. Para a 10.0 ou a retro: pela D85, entram no arquivo do aluno "os atos de outra pessoa que mudaram dado dele", por uma lista fechada. As duas ações novas mudam dado do aluno, mas guardam o aluno no `depois`, com a aplicação em `entidade_id`, e por isso não entram na leitura por alvo de `packages/core/src/auditoria/acoes-por-alvo.ts`. Depois de um descarte, o aluno não vê que existiu uma versão "em validação". O projeto já faz o mesmo com `contestacao.recusada`, e a Tech Spec §7 fechou o arquivo sem essas ações. Ainda assim, vale decidir de forma explícita se elas entram na lista.
3. O isolamento entre escolas do descarte só é provado direto no repository (`:584`). Um caso pela rota, com o professor da escola B rejeitando o lote da A, deixaria o 404 provado de ponta a ponta. Isso é mais do `tenancy-guardian`.

Arquivos que li:
- apps/api/src/atividade/discursiva/correcao-discursiva.service.ts
- apps/api/src/entrega/entrega.service.ts
- packages/core/src/atividade/descarte-de-discursiva.ts
- packages/core/src/atividade/correcao-de-objetiva.repository.ts
- packages/core/src/auditoria/acoes.ts
- apps/api/src/atividade/discursiva/rever-correcao.int.test.ts
- docs/lgpd.md

## infra-guardian · 1ª rodada · APROVADO · 2026-12-06 10:26:19 · `tasks/prd-discursiva-e-redacao/9_task.md`

VEREDITO: APROVADO
Caminho quente tocado: nenhum. É a correção feita pelo professor depois de a prova encerrar: não é login, tutor, sala, prova em andamento, fila nem IA.
Rate limit: ok. Nenhum limite novo, e nada nesta tarefa olha IP.
Fila e prioridade: ok. Nenhum job novo. A reabertura recalcula as objetivas da turma dentro do request, com `substituirOAprovado` e no máximo umas 35 linhas. É o mesmo miolo, e o mesmo teto, que o gabarito corrigido já roda no request (`gabarito.service.ts:95`).
Concorrência: protegida. Todos os caminhos travam na mesma ordem, primeiro a aplicação e depois o lote:
- A reabertura trava a aplicação em `for update` e depois o lote, por `lotesVigentes`.
- A rejeição trava pelo `lockLote`: a aplicação em `for key share` e o lote em `for update`.
- O `porId` do `decidir` não trava nada, e o descarte só roda depois das duas travas.
- A decisão é condicional a `estado = 'pendente'`.
- As oito corridas do plano estão no teste, com a ordem forçada pela trava.
- Os testes da tarefa e os afetados passaram: `rever-correcao` e `correcao-discursiva` (49 casos), gabarito, substituição e entrega (60 casos).
Índice e paginação: ok. O `delete … where escola, ano, aplicação, aprovada_em is null` entra pelo índice parcial `correcao_discursiva_uma_pendente`, que começa por `(escola_id, atividade_aplicada_id)`. O `loteJaAprovado` lê uma tabela só, com `limit 1`. O `#aplicacao` só ganhou colunas, na mesma junção de antes. Não há listagem nova.
Degradação de IA: não se aplica.
Migration: não se aplica.
Métrica e alerta: ok. O `http.server.request.duration` por rota já mede latência e erro, e não há alerta novo.
Bloqueantes: nenhum.
Recomendações:
- `apps/api/src/atividade/discursiva/correcao-discursiva.service.ts:91`: a reabertura que cria o lote faz o mesmo trabalho que o gabarito corrigido (o histórico aprovado da turma mais o `createLote`), mas não tem o histograma de duração por escola que o `gabarito.service.ts` registra. Vale medir do mesmo jeito, para separar a reabertura do `PUT` comum no painel.
- `packages/core/src/atividade/descarte-de-discursiva.ts:16`: a auditoria `correcao_discursiva.descartada` grava uma linha por vez dentro do laço, com as travas na mão. O número de linhas tem teto (as versões reabertas de uma aplicação), mas um `insert` em lote encurta o tempo em que a rejeição segura a aplicação e o lote.

## test-engineer · 1ª rodada · APROVADO · 2026-12-06 10:29:00 · `tasks/prd-discursiva-e-redacao/9_task.md`

VEREDITO: APROVADO

**Cenários exigidos:** as 14 linhas da tabela "Testes que provam a regra" da 9.0. Além delas:
- as duas linhas novas do `cenarios.md` §1: `reabrir` onde não há o que reabrir, e a função suspensa;
- as cinco corridas do §3, cada uma nas duas ordens;
- um caso de permissão: o professor de outra turma não reabre nem rejeita;
- o isolamento do `deleteDiscursivasPendentes` por escola, por ano e por aplicação;
- a auditoria das duas ações novas, sem texto.

**Cobertos:** todas as linhas têm o seu caso em `apps/api/src/atividade/discursiva/rever-correcao.int.test.ts`, citado pelo nome:
- **Reabrir:** os casos das linhas 124, 134, 158, 170, 197, 216 e 226.
- **Rejeitar o lote:** linhas 244, 257, 274, 292 e 308.
- **Função suspensa:** linha 333.
- **As oito corridas:** linhas 361 a 540, todas com as duas requisições em paralelo, `WriteBlockTrigger` e `esperarNaTrava`.
- **Isolamento:** linhas 569, 584 e 605.
- **Catálogo das ações:** o caso novo de `acoes.test.ts:284`.

O que conferi:
- **Mutações:** `node tools/processo/mutacoes.ts --faltando` não acha nenhuma linha nova de produção sem bloco. Os nomes de teste citados nos blocos existem, inclusive os de `gabarito-corridas.int.test.ts:172` e `gabarito.int.test.ts:237`.
- **Asserções:** olham o resultado, e não só se o código rodou: as linhas de `correcao_discursiva`, de `entrega`, de `validacao_do_lote` e de `auditoria`, e o que o aluno lê no `meu-diagnostico`, com uma frase sentinela que não pode aparecer.
- **Rodei, todos verdes:**
  - `rever-correcao.int.test.ts`: 24 de 24
  - `correcao-discursiva.int.test.ts`: 25 de 25
  - `acoes.test.ts`: 50 de 50
  - `gabarito/`, `substituicao.int.test.ts` e `entrega.int.test.ts`: 60 de 60. Rodei estes porque o `encerramento.ts` mudou e o portão só roda os testes alterados.
- **Sem desligar nada:** nenhum `.skip`, nenhum teste comentado, nenhum mock de coisa nossa, nenhuma chamada de IA.

**Bloqueantes:** nenhum.

**Recomendações:**
1. **`rever-correcao.int.test.ts:517-526`, a corrida "aprovar × rejeitar, a aprovação primeiro":**
   - **O que está errado:** o comentário diz que, com a parada em `before update`, "a linha ainda não foi tocada". Pela minha leitura do Postgres, isso não vale: antes de rodar um gatilho `before update` por linha, ele já trava a linha (`GetTupleForTrigger`).
   - **Consequência (análise, não rodei o mutante, porque não altero arquivo):** com o descarte movido para antes do `lockLote`, este caso não chega ao `40P01` que o `cenarios.md` e a Autoconferência 7 prometem. O `delete` esperaria a aprovação terminar, pularia a versão já aprovada, e a rejeição responderia `ENTREGA_JA_DECIDIDA` do mesmo jeito. O caso só ficaria vermelho porque o `esperarNaTrava('select %')` estoura os 15 s: a rejeição estaria parada num `delete`, e o padrão procura um `select`. Isso é vermelho pelo motivo errado.
   - **Por que não bloqueia:** a ordem fica provada pelo estado final em outro caso, o da linha 487 ("rejeição × reabertura, a reabertura primeiro"). Com o mutante, o `delete` roda antes da trava, não vê a versão 2 da Bia, que ainda não foi gravada, e ela fica pendente presa a um lote rejeitado. O `toEqual([])` da linha 508 fica vermelho.
   - **Correção sugerida:**
     - pôr a parada no `insert` de `validacao_do_lote` (momento `after`, com o `entrega_id` do substituto), que acontece depois do `lockLote` e antes do `aprovarDiscursivas`;
     - corrigir o comentário;
     - de preferência, declarar o bloco de mutação da ordem.
2. **Bloco de `encerramento.ts` que tira o `vigente !== undefined`, citando "com `reabrir`":** ele fica vermelho já na montagem, ao encerrar sem nenhum lote (`gabaritoDoLote` lendo `undefined`), e não no caminho da reabertura, que nem chega a avaliar o `jaNoEfetivo` com `substituir = true`. É melhor citar um caso cujo assunto seja o primeiro lote do encerramento.
3. **`esperarNaTrava(apoio, 'select %')` nas linhas 447, 499, 526 e 553:** o padrão é largo. Hoje passa porque a integração não roda arquivos em paralelo (`fileParallelism: false`). Um padrão que case a trava do `lockLote` ou a da aplicação confirmaria a fila certa.
4. **Duas rejeições do substituto ao mesmo tempo:** não há caso com as duas em paralelo. A linha 292 prova em sequência que a transação se desfaz e nada se apaga; um caso com as duas ao mesmo tempo, uma na trava, fecharia o item 6 da auditoria.
5. **Linha 211, a resposta em branco reaberta:** faltam duas asserções, o `substitui_id` do lote pendente e a auditoria `reaberta` com `versao: 1`.
6. **Isolamento pela rota:** o caso da linha 569 usa a colega da mesma escola. Um `PUT reabrir` e um `rejeitar` pela professora da escola B, respondendo 404, completariam o isolamento pela rota; hoje ele é provado no repository, pela linha 584.

## revisor-geral · 2ª rodada · APROVADO · 2026-12-06 10:49:37 · `tasks/prd-discursiva-e-redacao/9_task.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok
Portão local: carimbo válido ("portão local válido para o código atual (typecheck, lint, segredo, dependencias, unidade, alvo)")
Bloqueantes: nenhum

Esta rodada cobriu só o diff `c1546f68..0361ccbd`, que muda testes, comentários, docs e o `9_task.md`, sem mudar comportamento.

Os dez itens da ordem `.processo/ordens/9_task-r1.md` foram feitos.

- **Item 1 (minha R2), parada da corrida "aprovar × rejeitar, a aprovação primeiro".** A parada saiu do `before update` em `correcao_discursiva` e foi para o `insert` de `validacao_do_lote`, depois de `lockLote` e antes de `aprovarDiscursivas` (`correcao.service.ts:306-327`). O mutante novo, que descarta antes do `lockLote`, agora fica vermelho pelo motivo certo. A rejeição apaga as linhas pendentes, que ninguém travou, porque `consultaDasPendentes` só conta, e fica presa no `#lotes … for update`, que é o padrão que o teste espera. Ao retomar, a aprovação esbarra na linha apagada e dá o `40P01` que o `cenarios.md` §3 promete.
- **Item 2, os padrões de `esperarNaTrava`.** Cada um ficou mais estreito e casa a trava certa: `of "atividade_aplicada"`, `for key share` e as colunas de `colunasDoLote` (`correcao.repository.ts:103`).
- **Item 3, a resposta em branco.** O caso agora confere o `substitui_id` e a auditoria `reaberta` com `versao: 1`.
- **Item 4, isolamento entre escolas pela rota.** Há um caso novo em que a professora da escola B tenta reabrir, rejeitar e aprovar o que é da escola A, e também reabrir uma aplicação que não existe. Todos respondem `NAO_ENCONTRADO` e nada muda: as versões, os lotes e a auditoria de descarte ficam iguais.
- **Itens 5 e 6, no `9_task.md`.** O bloco de mutação do `vigente !== undefined` passou a citar `encerrar-com-discursiva.int.test.ts:83`, que é o caso do primeiro lote. O texto da divergência 3 também foi corrigido.
- **Itens 7 a 10, comentários e docs.** Os comentários ligam a regra ao código: o docblock de `EntregaService` cita a regra 70 item 3, o de `#lockERejeitarOLote` diz que os dois alcances têm de continuar iguais, e o de `deleteDiscursivasPendentes` explica por que ele mora ali. A linha de retenção em `docs/lgpd.md` diz que a versão pendente sai quando o professor rejeita o lote substituto. Nada disso invade tarefa futura.
- **Fora da ordem.** A R1 (a contagem que o chamador descarta) e a mudança de lugar do `deleteDiscursivasPendentes` foram para o `TODO.md` com dono (a 10.0) e estão registradas em "Recomendações sem aplicar". O destino é aceitável.

Recomendações:
- `apps/api/src/atividade/discursiva/rever-correcao.int.test.ts:77` e `:87`: o padrão `'select "entrega"."id", "entrega"."estado", "entrega"."criada_em"%'` copia a ordem de `colunasDoLote`. Também depende de o Postgres cortar o texto longo da consulta (`track_activity_query_size`). Se alguém reordenar as colunas, a corrida estoura o tempo em vez de apontar a causa. Uma alternativa mais firme é procurar no `pg_locks` a espera de trava de linha (`tuple`/`transactionid`) da relação `entrega`, como faz o `escola-lock.ts`. Uma constante ao lado de `colunasDoLote` também serviria.
- `apps/api/src/atividade/discursiva/rever-correcao.int.test.ts:65-66`: o comentário da parada ocupa duas linhas longas. Cabe numa frase: "parada entre as duas travas da aprovação e o `aprovada_em`; o descarte antes do `lockLote` cairia nesse intervalo e daria `40P01`".

## test-engineer · 2ª rodada · APROVADO · 2026-12-06 10:50:15 · `tasks/prd-discursiva-e-redacao/9_task.md`

VEREDITO: APROVADO

**Cenários exigidos:** os mesmos da 1ª rodada (RF16: reabrir depois de aprovar, rejeitar o lote substituto e descartar as pendentes, as corridas do `cenarios.md` §3, o isolamento e a auditoria do ato). Nesta rodada conferi só as cinco recomendações do test-engineer (R1 a R3, R5 e R6, itens 1 a 5 da ordem `.processo/ordens/9_task-r1.md`) e o que elas afetam.

**Cobertos:**
- **Item 1, a corrida "aprovar × rejeitar, a aprovação primeiro" (`rever-correcao.int.test.ts:517`).** Está feito.
  - A parada passou para o `insert` de `validacao_do_lote` (momento `after`). Ela vem depois do `lockLote` da aprovação, em `correcao.service.ts:306`, e antes de `aprovarDiscursivas`, em `:327`. Entre `lockLote` e `saveValidacao` nada trava linha de `correcao_discursiva`: só há leituras simples (`#discursivasPendentes` e `#build`).
  - Li o mutante novo declarado em "Mutações", que descarta as pendentes antes do `lockLote`. A rejeição apaga a versão 2 sem esperar, para no `#lotes … for update` e casa com o padrão das colunas. Quando a parada solta, o `update` de `aprovarDiscursivas` espera a linha que a rejeição apagou, e a rejeição espera o lote: dá `40P01`. Qualquer que seja a transação derrubada, `aprovando` não fica `OK` ou `rejeitando` não fica `JA_DECIDIDA`. O teste fica vermelho pelo motivo certo, e não mais pelo prazo de 15 s.
- **Item 2, padrões mais estreitos nas outras corridas.**
  - `%of "atividade_aplicada"%` em `:451`.
  - `%for key share%` em `:504`.
  - `select "entrega"."id", "entrega"."estado", "entrega"."criada_em"%` em `:533` e `:561`, com o motivo do corte da consulta comentado.
  - `esperarNaTrava` só conta quem está parado em `wait_event_type = 'Lock'`, então a leitura do lote que não trava não casa.
- **Item 3, a resposta em branco reaberta (`:211-214`).** Agora confere o `substitui_id` do lote substituto e a auditoria `correcao_discursiva.reaberta` com `versao: 1` e `entregaId`.
- **Item 4, o isolamento pela rota entre escolas (`:592`).** A professora da escola B tenta quatro coisas: `PUT reabrir` na aplicação da A, `PUT reabrir` numa aplicação inexistente, `rejeitar` e `aprovar-lote` no substituto. Todas recebem o mesmo `NAO_ENCONTRADO`. O teste confere também que as versões, os lotes e a auditoria de descarte não mudaram.
- **Item 5.** O bloco de `encerramento.ts` (`vigente !== undefined`) agora cita `encerrar-com-discursiva.int.test.ts › encerrada, a correção de quem escreveu tem…` (`:83`), que trata do primeiro lote do encerramento. O nome existe.
- **Fora da minha lista.** Os itens 6 a 10 da ordem (texto da divergência 3, docblocks de `entrega.service.ts` e `correcao-de-objetiva.repository.ts`, a linha de `docs/lgpd.md`) só mexem em texto. Nenhum muda condição, então não pedem bloco de mutação novo. A tabela "Recomendações sem aplicar" e as entradas no `TODO.md` foram copiadas.
- **Teste rodado:** `npx vitest run apps/api/src/atividade/discursiva/rever-correcao.int.test.ts` deu 25 de 25 verdes, em 11 s.

**Bloqueantes:** nenhum.

**Recomendações:**
- **R4, recusada pela Mesa (duas rejeições do substituto ao mesmo tempo).** Aceito a recusa, com uma observação para a validação e a retro. Pelo código, a segunda rejeição espera o `lockLote`. Depois o `decidir` condicional desfaz a transação dela, junto com o descarte que ela tivesse feito. Fica sem teste em paralelo, só com a sequência provada ("rejeitar de novo o lote já rejeitado").
- **A trava do `rotas.aprovarLote`.** No caso da escola B, o `aprovarLote` passa por `marcaLida` no Redis antes da transação. O 404 depende do alcance do `lockLote`. Se esse caminho mudar, vale manter o caso como está, que já prova a resposta igual à do inexistente.

Arquivos auditados:
- apps/api/src/atividade/discursiva/rever-correcao.int.test.ts
- apps/api/src/entrega/entrega.service.ts
- apps/api/src/atividade/correcao/correcao.service.ts
- packages/core/src/atividade/descarte-de-discursiva.ts
- tasks/prd-discursiva-e-redacao/9_task.md
