# Achados das revisões — `tasks/prd-prova-no-papel/5_task.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## tenancy-guardian · 1ª rodada · APROVADO · 2026-11-29 19:08:02 · `tasks/prd-prova-no-papel/5_task.md`

VEREDITO: APROVADO

Tabelas verificadas: nenhuma tabela nova. A migration `0072_auditoria_por_alvo_prova_papel.sql` só recria o índice parcial `auditoria_por_alvo_idx` com as nove ações, sem coluna nova. As escritas vão para tabelas que já existiam: `tentativa_atividade` e `resposta_atividade`, gravadas com `escolaId` e `anoLetivoId` do contexto, e `auditoria`, cuja escola vem de `contexto.escolaId` no `auditoria-insert.repository.ts`.

Queries verificadas:
- `FolhasRepository.folhaDoCodigoTravada` filtra por escola, ano, aplicação, código e folha ativa, com `for update`.
- `FolhasRepository.ordemDaVersao` filtra por escola, ano, aplicação e versão.
- `RespostasDoPapelRepository`:
  - `hasTentativa`, `respostas` e o `delete` de `substituir` filtram por escola, ano, aplicação e aluno.
  - `createTentativa` e `saveRespostas` gravam escola e ano do contexto, e o autor (`registrada_por`) vem de `requestSessao()`, nunca do corpo.
- O service chama `aplicacaoTravada` (o alcance da 3.0, `for share`) antes da folha.
- A leitura do titular deixa as duas ações `prova_papel.*` de fora do arquivo do autor (`not in`). No arquivo do aluno elas entram pela leitura por alvo, presa à escola e ao `entidade_id`, com o papel fixo "professor" e sem o autor.
- Nenhum endpoint recebe `escolaId` do corpo ou da query. O corpo é estrito (`lerFolhaRequestSchema`).
- Ids são UUID (`IdPipe` na aplicação). O código fora do formato responde o mesmo `404` (`FOLHA_NAO_E_DESTA_PROVA`).
- Nenhum `@Unscoped()` novo. Nenhuma consulta da camada de rede foi tocada.

Teste de isolamento: presente e efetivo (`apps/api/src/atividade/prova-no-papel/prova-no-papel-isolamento.int.test.ts`).
- Pela rota, cada recusa compara o corpo inteiro com o do inexistente. Os casos: professora da B, sem vínculo, vínculo encerrado, outra disciplina, outra turma, código cruzado entre escolas, coordenação, aluno e ano letivo encerrado. Em todos, a contagem de tentativas e respostas das duas escolas fica igual.
- Pelos repositories sozinhos, nos três contextos cruzados (escola B com o ano dela, ano da B com a escola A, escola B com o ano da A), depois de uma leitura real já gravada. Tirar o `escolaId` ou o `anoLetivoId` de qualquer `where` novo faz a consulta voltar a linha da A, e o caso quebra.
- O `delete` de `substituir` é provado do mesmo jeito: com um termo a menos, apagaria a aluna antes de a chave estrangeira falhar.
- Os termos de aplicação, código e aluno são cobertos pelo caso "sem os outros termos".

Bloqueantes: nenhum.

Recomendações:
- `apps/api/test/architecture.test.ts:1447`: o docblock ainda cita `t.acao not in ('senha_provisoria.gerada', 'senha_provisoria.alvo_lido')`. O código agora inclui as duas `prova_papel.*` nesse `not in`; atualizar o texto para não afirmar o que o código não faz.
- O `404` da prova encerrada (`FOLHA_NAO_E_DESTA_PROVA`) é diferente do `404` da aplicação fora do alcance (`NAO_ENCONTRADO`). Não é vazamento, porque só quem já alcança a aplicação vê essa diferença. Vale uma linha no techspec §6 dizendo que a distinção é intencional, para a próxima auditoria não reabrir o assunto.

## conformidade-reviewer · 1ª rodada · APROVADO · 2026-11-29 19:08:39 · `tasks/prd-prova-no-papel/5_task.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum. Não existe tabela `nota`, e `mvp-tables.int.test.ts:1209` garante isso. Esta tarefa grava as respostas do aluno (`resposta_atividade`) e cria a tentativa por um caminho só: `PUT …/papel/leituras/:codigo` → `RespostasDoPapelRepository.saveRespostas` e `.substituir` em `apps/api/src/atividade/prova-no-papel/respostas-do-papel.repository.ts`. Todos com autor humano? Sim. `registrada_por` vem sempre da sessão (`requestSessao().usuarioId`) e nunca do corpo, porque o schema é estrito e o autor enviado no corpo dá `400` (`leituras.int.test.ts:200`). No banco, o check `resposta_atividade_origem_e_autor_juntos` e o gatilho `resposta_atividade_registrada_por_da_equipe` reforçam isso. Os testes provam que o autor é o professor da sessão, inclusive quando quem lê é a segunda professora (`leituras.int.test.ts:155`, `:228`, `:299`).

Decisão autônoma sobre aluno: ausente. A leitura só grava as marcas que o professor enviou. Não corrige, não aprova, não reprova e não encaminha ninguém. Pela D83, a correção vai para o lote com a validação humana da D56, e isso fica fora desta tarefa.

Aprovação registrada: ok. Não há saída de IA neste fluxo: pela D83 e pela D89, a leitura é feita por um algoritmo determinístico no navegador, sem modelo, e nenhuma IA é chamada. A troca de uma leitura já gravada nunca acontece sozinha. Sem `substituir`, a API devolve `409 LEITURA_DIFERENTE` com as marcas já gravadas, para o professor decidir. Com `substituir`, a troca é auditada em `prova_papel.leitura_substituida`, com o aluno como alvo, o professor como autor, só o id da aplicação no registro e nenhuma letra (`prova-no-papel.service.ts`, `acoes.ts`). A anulada exige que o professor tenha conferido (`marcaLidaSchema` e o check `resposta_atividade_anulada_valida`). Assim, a leitura automática nunca anula uma questão sozinha.

Supervisão do tutor: ok. A tarefa não toca o tutor.

Autonomia declarada e visível: sim, sem mudança. Nenhum agente foi criado nem alterado.

Os outros itens que verifiquei:
- **Auditoria:** a consulta por alvo passou de sete para nove ações (migration `0072`). O aluno vê no arquivo dele a troca ou o desfazer com o papel "professor", sem o autor. O id do aluno não chega ao arquivo do professor. Isso está coerente com a D85 e com `docs/lgpd.md`.
- **Supervisão não é vigilância:** a métrica `prova_papel.leitura` leva só `escola_id` e o resultado, que é um de cinco valores fixos. Não tem rótulo de professor nem de aluno, e o log leva só ids. Não há inferência sobre comportamento.
- **Medir o professor (D45 e D64):** nenhuma métrica, ranking ou indicador por professor.
- **Discursiva e redação (D55):** nada toca nessas modalidades. A folha só aceita letra, branco ou anulada.

Bloqueantes: nenhum.

Recomendações:
1. A primeira leitura não gera registro de auditoria; o autor fica só em `resposta_atividade.registrada_por`, junto com a origem. Isso basta para a regra 70, porque não é nota nem saída de IA. Mas vale confirmar na 7.0, ou na tela da 16.0, que a validação do lote (D56) mostra a origem (`leitura`, `conferida` ou `manual`) ao professor antes de ele aprovar.
2. Na 7.0, ou quando o encerramento corrigir a tentativa do papel, conferir que nenhum acerto ou desempenho calculado dessas respostas chega ao aluno, à família ou ao diagnóstico sem passar pelo lote aprovado. É a mesma garantia que hoje vale para a prova online.
3. O comentário da migration `0072` diz que o código anterior "não o lê". Cabe deixar mais claro que isso se refere à lista anterior de ações, para quem fizer a validação depois.

## privacy-guardian · 1ª rodada · APROVADO · 2026-11-29 19:08:48 · `tasks/prd-prova-no-papel/5_task.md`

VEREDITO: APROVADO

Campos pessoais tocados: nenhum campo novo. A tarefa grava em colunas que a 3.0 já criou: `resposta_atividade` (questão, alternativa, anulada, `origem`, `registrada_por`) e `tentativa_atividade` (com `envio = 'papel'`). Também lê de `folha_resposta` o aluno e a versão. Entram duas ações novas de auditoria, `prova_papel.leitura_substituida` e `prova_papel.respostas_desfeitas`. As duas guardam só o aluno como alvo e o id da aplicação, nunca as letras.

Fora da tabela de dados do docs/lgpd.md: nada. A origem, o `registrada_por` e a auditoria de substituir e desfazer já estavam nas linhas 62 e 63, com finalidade e retenção. A lista por alvo do arquivo do titular foi atualizada na linha 133, de sete para nove ações.

Autorização por objeto: ok.
- A aplicação só é achada se for da escola e do ano do contexto, estiver no modo `papel_foto` e o professor tiver vínculo confirmado na turma e na disciplina (`#aplicacaoNoAlcance`, `apps/api/src/atividade/prova-no-papel/folhas.repository.ts:72-80`).
- A folha é procurada por escola, ano, aplicação da rota, código e folha ativa (`folhas.repository.ts:216-222`).
- Troquei mentalmente o id e o código: aplicação de outra turma ou de outra escola dá `NAO_ENCONTRADO`. Código de outra prova, de outra turma, da escola B, código substituído e prova encerrada dão todos o mesmo `404 FOLHA_NAO_E_DESTA_PROVA`. O código fora do formato também, pelo `errorCode` do pipe.
- O autor gravado vem da sessão (`requestSessao().usuarioId`), nunca do corpo. O corpo é estrito.
- O `409` com as marcas só sai depois que o alcance e a folha foram confirmados, então só o professor da turma o recebe.
- O `400` de posição inválida também só sai depois de a folha ser achada. Ele não revela nada sobre código de outra prova.

Logs: limpos.
- O log da leitura leva só `evento`, `escolaId`, `aplicacaoId`, `alunoId` e `tipo` (`apps/api/src/atividade/prova-no-papel/prova-no-papel.service.ts:181`).
- O `http.erro` do `409` passa por `summarizeError`, que deixa só tipo e pilha. As `marcasGravadas` da exceção não chegam ao log.
- A métrica usa a rota declarada (`http.route`), não o caminho, então o código da folha não aparece.
- O teste `leituras.int.test.ts` › "o log leva só os ids…" cobre o `200` e o `409` e procura o código, os nomes e "marcas" no log.

Auditoria: presente.
- A troca com `substituir` grava `prova_papel.leitura_substituida` na mesma transação, com o aluno como `entidadeId` e `depois` só com a aplicação (`prova-no-papel.service.ts:177`). O schema do `depois` é estrito, o que impede letras.
- A primeira leitura e a leitura repetida não alteram dado existente, então não pedem auditoria.
- No arquivo do aluno, as duas ações aparecem com o papel "professor", sem o autor. No arquivo do professor elas ficam de fora (`not in`), e o id do aluno não chega a ele (`packages/core/src/titular/leitura-do-titular.ts:480-481,497,510`).
- A migration `0072` recria o índice parcial com as nove ações, e os testes fixam a lista.

Envio externo: nenhum. A tarefa não usa IA, então não há `ExecucaoAgente` nem provedor.

Seed/fixture: sintético ("Aluna Sintética Ana", "Aluna Sintética Bia", ids aleatórios).

Erro sem stack e sem dado: ok. A `InvariantException` vira `ERRO_INTERNO` com a mensagem do catálogo, o `409` sai com `no-store` pelo filtro, e o `200` com `no-store` pelo `@Header`.

Pergunta de fechamento: o código responde. Sobre este aluno, o arquivo do titular traz a tentativa e as respostas com a origem, e as trocas e o desfazer como atos sobre ele, com o papel de quem fez. Nada desta tarefa sai do sistema.

Bloqueantes: nenhum

Recomendações:
1. `packages/core/src/auditoria/acoes.ts:258-273`: as duas ações novas têm `finalidade: null`. Há precedente, mas a regra 20, item 10, descreve a auditoria "com autor, data e finalidade". Uma finalidade fixa ("corrigir a leitura da folha do aluno") deixaria o arquivo do aluno mais claro. Não bloqueia.
2. `packages/shared/src/errors/error-code.ts:559`: o tipo de `marcas` em `ErrorResponse` repete à mão as letras, `branco` e `anulada`, em vez de usar `MarcaGravada`. Se o conjunto de marcas mudar, os dois podem ficar diferentes.

## infra-guardian · 1ª rodada · APROVADO · 2026-11-29 19:08:53 · `tasks/prd-prova-no-papel/5_task.md`

```
VEREDITO: APROVADO
Caminho quente tocado: migration (a leitura da folha não é caminho quente, conforme a Tech Spec §7c)
Rate limit: ok
Fila e prioridade: ok
Concorrência: protegida
Índice e paginação: ok
Degradação de IA: não se aplica
Migration: compatível
Métrica e alerta: ok
Bloqueantes: nenhum
Recomendações:
- packages/core/drizzle/0072_auditoria_por_alvo_prova_papel.sql: o índice parcial em `auditoria` é recriado sem `concurrently`, dentro da transação do `migrar`, e segura a escrita da tabela enquanto lê as linhas. Hoje não há dado real, o deploy roda fora do horário letivo e a 0046 e a 0048 fizeram o mesmo, então não bloqueia. Falta registrar: a pendência "antes do staging" em TODO.md:2999 cita só a 0046 e a 0048 e precisa incluir a 0072. Ao refazer com volume real, o `statement_timeout` de 2 s do migrador entra na conta.
- apps/api/src/atividade/prova-no-papel/respostas-do-papel.repository.ts (`createTentativa`, `saveRespostas`): a gravação não tem `on conflict` e depende só da trava `for update` da folha. As restrições únicas `tentativa_atividade_uma_por_aluno` e `resposta_atividade_uma_por_questao` seguram a corrida, mas a escrita que passar sem a trava vira `500`, não `409`. A 6.0 (lançar à mão e desfazer) precisa pegar a mesma trava e ter o teste de corrida "leitura × lançamento".
- Quando a 16.0 der tela à leitura (o professor lendo cerca de 30 folhas em sequência pelo celular), vale um cenário k6 da rajada de `PUT …/papel/leituras/:codigo` por escola. A §7c diz que o limite global cobre 45 leituras, mas isso ainda não foi medido.
```

Conferido e sem problema:
- **Rate limit:** a rota passa pela guarda global de limite por usuário e por escola (`apps/api/src/rate-limit.module.ts`), sem limite por IP.
- **Tamanho do pedido:** o corpo é estrito e tem no máximo 20 marcas (posição de 1 a 20, sem repetir).
- **Transação curta:** `for share` na aplicação, depois `for update` na folha ativa. Na corrida com a reimpressão, o Postgres confere de novo o `substituida_em is null` depois da espera, então a leitura com o código antigo não grava.
- **Testes de corrida:** os quatro casos estão em `leituras.int.test.ts`: leitura × leitura com letras diferentes e com as mesmas letras, reimpressão antes da leitura e leitura antes da reimpressão.
- **Índices:** as consultas novas usam índices que começam pela escola: `folha_resposta_codigo_unico`, `versao_da_prova_numero_unico`, `tentativa_atividade_uma_por_aluno` e `resposta_atividade_uma_por_questao`. Nenhuma consulta é de lista, então não há o que paginar.
- **Migration 0072:** não muda coluna nem dado. O código anterior, que filtra pelas sete ações, continua usando o índice das nove.
- **Métrica e log:** `prova_papel.leitura` conta por `escola_id` e `resultado` e tem painel. A latência entra em `http.server.request.duration`. O log leva só ids. Nenhum alerta foi criado, então não há runbook a exigir.
- **IA:** nenhum teste chama provedor pago. A tarefa não usa IA.

## revisor-geral · 1ª rodada · APROVADO · 2026-11-29 19:09:08 · `tasks/prd-prova-no-papel/5_task.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok
Portão local: carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo)
Bloqueantes: nenhum

**Escopo.** A tarefa entrega a rota de leitura e tudo o que ela precisa. As duas ações da prova no papel (`prova_papel.leitura_substituida` e `prova_papel.respostas_desfeitas`) entram já na 5.0 na lista de auditoria por alvo, com a migration `0072`. Isso não invade a 6.0: a triagem do Arquiteto registrou a decisão em `techspec.md` §7 ("Como entra"), e a `6_task.md` já diz que lá só se grava.

**Tech Spec.** A ordem das travas é a da §7c: `for share` na aplicação, que já filtra `modo = 'papel_foto'` e o vínculo, depois `for update` na folha ativa. As cinco recusas respondem o mesmo `404` (`FOLHA_NAO_E_DESTA_PROVA`), inclusive o código fora do formato. O autor é sempre o professor da sessão. O `409` com as marcas na posição do caderno já estava na §4.

**Recomendações (não bloqueiam):**
1. `apps/api/test/architecture.test.ts:1448`: o comentário cita a cláusula `t.acao not in ('senha_provisoria.gerada', 'senha_provisoria.alvo_lido')`, que agora também exclui as duas `prova_papel.*` (`leitura-do-titular.ts:525`). O comentário afirma uma cláusula que já não é a do código e precisa ser atualizado.
2. `packages/shared/src/errors/error-code.ts:190`: o tipo de `ErrorResponse.marcas` repete à mão as letras `'A' | 'B' | 'C' | 'D' | 'branco' | 'anulada'` em vez de usar `MarcaGravada`. É um segundo lugar com a mesma definição, e pode divergir se o contrato mudar.
3. `apps/api/src/atividade/prova-no-papel/prova-no-papel.service.ts:363`: `new DomainException(ErrorCode.LEITURA_DIFERENTE, undefined, undefined, undefined, anteriores)` é difícil de ler. Com o segundo campo opcional por código (depois do `motivoDoPdf`), vale trocar os argumentos opcionais por um objeto de opções nomeadas.
4. O resultado `recusada` da métrica também conta o `NAO_ENCONTRADO` da aplicação fora do alcance (`prova-no-papel.service.ts:373`). Nenhum dos dois textos que explicam a métrica cita esse caso: o `docs/runbook.md` (linha 1825) fala só em "código que não é da prova", e o `metrics.ts` em "folha que não é desta prova, ou posição que a prova não tem". Vale alinhar o texto, ou separar a aplicação fora do alcance.
5. A terceira divergência que a tarefa declara (o log da leitura) aponta para a §7c, mas a §7c só descreve o log da recusa e o da falha do PDF. Que a leitura também leva `alunoId` e `tipo` não está escrito em lugar nenhum da spec. Vale o Arquiteto escrever isso na §7c, e a lista por alvo das duas ações no `cenarios.md` (§1, perto da linha 92).

## test-engineer · 1ª rodada · APROVADO · 2026-11-29 19:10:39 · `tasks/prd-prova-no-papel/5_task.md`

VEREDITO: APROVADO

**Cenários exigidos (tarefa 5.0, `PUT …/papel/leituras/:codigo`):**
- **Caminho feliz:** a tentativa nasce com `envio = 'papel'`, já iniciada e enviada. As respostas ficam na numeração original, com origem e com o autor da sessão.
- **Conversão da posição:** a posição do caderno é levada à numeração original, tanto na questão quanto na alternativa, cada uma pela sua conta.
- **Origem e marcas especiais:** `conferida` e `leitura` aparecem na mesma folha; o branco grava alternativa nula; a anulada sem `conferida` dá `400`.
- **Bordas do domínio:** duas "Ana Souza" na turma; aluno transferido depois da prova; aluno que saiu antes do dia, com folha; virada do ano com a prova aberta; posição que a prova não tem (folha de 20 linhas numa prova de 5 questões).
- **Leitura repetida e diferente:** a mesma leitura duas vezes; as mesmas marcas com `conferida` diferente; as mesmas marcas com `substituir`; outra letra sem `substituir` (`409` com as marcas na posição do caderno); outra letra com `substituir` (troca e auditoria sem letras); a troca que tira uma questão; a troca que só mexe na aluna desta aplicação.
- **Autor e permissão:** a segunda professora da turma é registrada como autora; o autor vindo no corpo é recusado; coordenação e aluno recebem `404`, e não `403`.
- **Isolamento:**
  - as cinco recusas com corpo idêntico ao do código inexistente;
  - a aplicação da B, os três vínculos que não alcançam a prova e a escola sem ano letivo em curso;
  - os dois repositories rodados sozinhos, sem cada termo do `where` e com o contexto de outra escola ou de outro ano.
- **Concorrência:** leitura × leitura com letras diferentes; leitura × leitura com as mesmas letras; reimpressão antes da leitura; leitura antes da reimpressão.
- **Métrica e log:** a métrica por resultado e o log só com ids.
- **Lista por alvo:** as duas ações novas no índice e no arquivo do titular.

**Cobertos:** todos.
- **Tabela de testes:** cada linha tem o teste citado pelo nome, e conferi que cada nome existe. Os itens juntados por ponto e vírgula também têm cada um o seu: `marcas.test.ts` › a posição vira a questão original; `contracts.test.ts` › prova-no-papel 5.0; a troca só mexe nas respostas da aluna; o corpo fora do contrato; os dois casos do isolamento.
- **Asserções sobre o resultado:**
  - as respostas são lidas por SQL e comparadas a valores escritos por extenso, não calculados pela mesma conta do código;
  - o `409` é conferido pelo corpo validado pelo contrato;
  - a auditoria é conferida pela linha inteira, com a ausência das letras provada por regex;
  - a métrica é conferida pelos pontos do medidor com os rótulos;
  - o log é procurado pelo código de 12 caracteres e pelos nomes.
- **Corridas:** são duas requisições em paralelo de verdade. `WriteBlockTrigger` para uma escrita no meio, e `esperarNaTrava('%folha_resposta%')` consulta `pg_stat_activity`. Sem `.for('update')`, a segunda leitura não esperaria na folha e o caso ficaria vermelho pelo motivo certo. Nada depende de tempo.
- **Mutações:** os 60 blocos batem com o `git diff`, e não encontrei cláusula nova sem bloco. Os que conferi chegam à cláusula que mutam:
  - a prova encerrada tem a folha ativa e o código certo;
  - a "outra turma da professora" tem o vínculo nas duas turmas;
  - `questao === undefined` cai em `InvariantException`, e o teste exige `DomainException`;
  - `?? 0` devolveria a letra A sem erro.
- **Sem desligar nada:** não há `.skip`, `.only` nem teste comentado. Não há mock de código nosso nem chamada de IA.
- **Rodei estes testes, todos verdes:**
  - `marcas.test.ts`: 14
  - `leituras.int.test.ts`: 29
  - `prova-no-papel-isolamento.int.test.ts`: 23
  - `arquivo-do-titular.int.test.ts`: 75

**Bloqueantes:** nenhum.

**Recomendações (nenhuma bloqueia):**
1. `apps/api/test/architecture.test.ts:1448`: o comentário ainda cita o `not in ('senha_provisoria.gerada', 'senha_provisoria.alvo_lido')` antigo, que agora inclui as duas ações `prova_papel.*`. É texto que afirma o que o código já não faz.
2. `apps/api/src/atividade/prova-no-papel/leituras.int.test.ts:453-465`: a virada do ano confere só o status `404`. Comparar o corpo inteiro com o do inexistente, como nas cinco recusas, provaria que nada denuncia o ano encerrado.
3. `leituras.int.test.ts:406-420`: o "a turma nova não vê a tentativa" do transferido só é provado pelo `PUT` da colega, que dá `404`. A lista `GET …/papel/folhas` na mão da professora da turma nova não é conferida.
4. Não há caso de duas trocas em paralelo, as duas com `substituir: true` e letras diferentes, conferindo que fica uma auditoria por troca efetiva. A trava da folha já está provada pelo leitura × leitura, então fica como cobertura extra.
5. O caso de permissão cobre coordenação e aluno. A camada de rede depende só da guarda da matriz, sem caso próprio na rota nova.

## tenancy-guardian · 2ª rodada · APROVADO · 2026-11-29 19:52:33 · `tasks/prd-prova-no-papel/5_task.md`

VEREDITO: APROVADO

Tabelas verificadas: nenhuma tabela nova nesta rodada. A migration 0072 só mudou o comentário do alto. O SQL do índice parcial `auditoria_por_alvo_idx` é o mesmo, com as nove ações e `escola_id` à frente da chave.

Queries verificadas: o diff não muda nenhuma query. Conferi o caminho que o caso novo exercita, `GET …/papel/folhas`. Em `prova-no-papel.service.ts:78-82`, `folhas.aplicacao(aplicacaoId)` vem antes de `folhas.lista(...)`, e a aplicação fora do alcance recebe `NAO_ENCONTRADO` antes de qualquer lista. O resto do diff são comentários (`metrics.ts`, `runbook.md`, `architecture.test.ts`, `TODO.md`) e uma troca de tipo sem efeito em runtime: `MarcaGravada` em `packages/shared/src/errors/error-code.ts:1,192`.

Teste de isolamento: presente e efetivo. Os dois casos novos de `apps/api/src/atividade/prova-no-papel/leituras.int.test.ts` quebram se o escopo sair:
- **Linhas 420-423, lista das folhas na mão da colega da turma nova.** Sem o filtro por turma vinculada no alcance da aplicação, a rota responde 200 com o aluno transferido. As duas asserções quebram: o `404 NAO_ENCONTRADO` e o `not.toContain(transferido.usuarioId)`.
- **Linhas 460-467, virada do ano com a prova aberta.** O corpo da recusa, sem o `requisicaoId`, é comparado ao do id inexistente tirado antes da virada. Sem a cláusula do ano letivo ativo, a leitura grava e o teste quebra. Se o ano encerrado devolvesse outro código ou mais detalhe que o inexistente, a igualdade também falharia. Assim a regra 10, item 6, fica provada também na virada do ano.

Bloqueantes: nenhum.

Correções exigidas na rodada anterior: nenhuma, nada a conferir.

Recomendações: nenhuma nova. As da 1ª rodada que não foram aplicadas, entre elas a linha na Tech Spec §6 sobre os dois `404` serem intencionais, estão no `TODO.md` com dono, o Arquiteto.

## privacy-guardian · 2ª rodada · APROVADO · 2026-11-29 19:52:51 · `tasks/prd-prova-no-papel/5_task.md`

VEREDITO: APROVADO

A 1ª rodada não deixou correção exigida, então esta audita só o diff desde ela. Nada no diff muda comportamento: são dois testes mais firmes, alguns comentários e uma troca de tipo que não altera o que o envelope de erro leva.

Campos pessoais tocados: nenhum novo. O `marcas` do `409 LEITURA_DIFERENTE`, em `packages/shared/src/errors/error-code.ts`, passou a usar o tipo `MarcaGravada`, que vem de `marcaGravadaSchema` (linha 41 de `packages/shared/src/atividade/prova-no-papel.ts`). O esquema é um `strictObject` só com `posicao` e `marca`, o mesmo que o tipo escrito à mão de antes. Não entra origem, versão nem gabarito.

Fora da tabela de dados do docs/lgpd.md: nada.

Autorização por objeto: ok. Os dois testes novos em `apps/api/src/atividade/prova-no-papel/leituras.int.test.ts` provam o que a regra pede:
- **Linhas 420 a 423:** a professora que só tem a turma nova pede `GET …/papel/folhas`. Recebe o mesmo `NAO_ENCONTRADO` do id inexistente, e o corpo não traz o `usuarioId` do aluno transferido. É o teste de trocar o id na URL, aplicado à lista.
- **Linhas 460 a 467:** com o ano letivo encerrado, a recusa tem status e corpo iguais aos do id inexistente (o `requisicaoId` fica de fora da comparação, com o ajudante `semRequisicao` da linha 67). Antes o teste olhava só o status `404`; agora prova que "não encontrado" e "sem permissão" respondem igual.

Logs: limpos. O diff não toca nenhum log. Em `metrics.ts` e no `runbook.md` mudou só a explicação de `recusada`. O rótulo continua sendo um conjunto fechado de cinco palavras, sem id de pessoa.

Auditoria: presente, sem mudança nesta rodada. O comentário de `architecture.test.ts` (linha 1447) foi corrigido e agora lista as duas ações `prova_papel.*` entre as que ficam fora do arquivo do autor. O comentário corresponde ao comportamento aprovado na 1ª rodada.

Envio externo: nenhum (a leitura da folha não usa IA).

Seed/fixture: sintético. O id inexistente é o UUID fixo `00000000-0000-4000-8000-000000000000`.

Bloqueantes: nenhum.

Recomendações:
- A recomendação da `finalidade: null` nas duas ações novas, que é minha da 1ª rodada, segue no `TODO.md` (linha 4822) para ser decidida na 6.0, com o Arquiteto. Isso está certo, porque mexer nela muda o que o arquivo do aluno mostra (D85). Na 6.0 confiro se ela foi decidida.
- O comentário novo da migration `0072` diz que o código anterior continua funcionando com o índice de nove ações, porque as sete antigas estão entre as nove. O SQL não mudou, e a mudança não toca nenhuma regra minha.

## infra-guardian · 2ª rodada · APROVADO · 2026-11-29 19:52:58 · `tasks/prd-prova-no-papel/5_task.md`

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
Recomendações:
- A pendência de `TODO.md` sobre a `auditoria_por_alvo_idx` (migrations 0046, 0048 e 0072) continua aberta "antes do staging". O índice da 0072 segura a escrita em `auditoria` enquanto é criado, com `lock_timeout` de 5 s. Ele precisa ir para `CONCURRENTLY` fora de transação antes que a `auditoria` cresça. A pendência já está registrada e não bloqueia agora, porque a tabela é pequena e o deploy roda fora do horário letivo.

A rodada anterior não exigiu correções. Nesta rodada auditei só o diff em `.processo/ordens/diff-5_task-r2.txt`:
- **Testes:** o diff põe dois casos em `apps/api/src/atividade/prova-no-papel/leituras.int.test.ts`. O primeiro confere que a lista das folhas também responde `404` para a professora da turma nova e não traz o aluno transferido. O segundo confere que o `404` do ano encerrado é igual ao de uma aplicação que não existe, sem contar o `requisicaoId`.
- **Texto:** só mudaram comentários e documentação, no `runbook.md`, no `metrics.ts`, no `architecture.test.ts` e no comentário da 0072. O SQL da migration é o mesmo da rodada anterior.
- **Tipo:** em `packages/shared/src/errors/error-code.ts`, a lista de marcas passou a usar `MarcaGravada`. É só uma troca de tipo, e o import é `import type`, então não cria ciclo entre os arquivos.

Nenhuma dessas mudanças toca rate limit, fila, concorrência, índice ou métrica.

## conformidade-reviewer · 2ª rodada · APROVADO · 2026-11-29 19:53:14 · `tasks/prd-prova-no-papel/5_task.md`

VEREDITO: APROVADO

Rodada 2. Li o diff inteiro desde a minha 1ª rodada aprovada (`.processo/ordens/diff-5_task-r2.txt`). Não houve correção exigida, então só conferi se o que mudou afeta a regra 70. Não afeta. As mudanças são de quatro tipos:
- **Dois testes novos em `leituras.int.test.ts`.** No primeiro, a lista das folhas pedida por quem não alcança a aplicação responde `404` e não leva o id do aluno. No segundo, o `404` do ano encerrado tem o mesmo corpo que o de uma aplicação que não existe. São testes de isolamento e não tocam em nota, correção nem resposta.
- **Comentários reescritos** em `metrics.ts`, `0072_auditoria_por_alvo_prova_papel.sql`, `architecture.test.ts` e `docs/runbook.md`. O SQL da migration é o mesmo.
- **Um tipo trocado em `error-code.ts`.** O campo `marcas` passou a usar o tipo `MarcaGravada`, com a mesma forma de antes. Ele continua sem versão, ordem e gabarito, e não tem nota nem acerto.
- **Linhas novas no `TODO.md`** com as recomendações que ficaram para o Arquiteto.

Caminhos de escrita em Nota: nenhum novo nesta rodada. A 5.0 grava resposta lida da folha, não `Nota`. O que vira nota continua passando pelo lote aprovado da 7.0 (D33, D56). Todos com autor humano? sim.
Decisão autônoma sobre aluno: ausente.
Aprovação registrada: ok. A leitura é feita pelo professor e não há saída de IA (D83).
Supervisão do tutor: ok. A tarefa não toca no tutor.
Autonomia declarada e visível: sim. A tarefa não altera agente nem governança.

Bloqueantes: nenhum.

Recomendações:
- As duas que fiz na 1ª rodada têm destino, e conferi isso nos arquivos das tarefas:
  - **A origem mostrada ao professor antes de aprovar o lote.** A `7_task.md` já pede, no item 7.3 e nos casos de teste, a `origem: { leitura, conferidas, manual }` no `GET /correcao`. Falta conferir na 16.0 que a tela mostra essa origem antes da aprovação. Isso fica para a minha rodada na 16.0.
  - **Nenhum acerto calculado chega ao aluno, à família ou ao diagnóstico sem o lote aprovado.** Está encaminhada à 7.0, com o Arquiteto.
- As duas ações novas, `prova_papel.leitura_substituida` e `prova_papel.respostas_desfeitas`, estão com `finalidade: null`. Isso é da regra 20, item 10, e não da 70, e já está no `TODO.md` para decidir na 6.0. Na minha área, a auditoria continua respondendo quem trocou ou desfez e quando.

## test-engineer · 2ª rodada · APROVADO · 2026-11-29 19:53:42 · `tasks/prd-prova-no-papel/5_task.md`

VEREDITO: APROVADO

Cenários exigidos: Nesta rodada, as duas recomendações minhas da 1ª rodada que foram aplicadas, mais o código que mudou desde então.
1. O aluno transferido: a professora da turma nova não alcança a lista das folhas da aplicação da turma antiga.
2. A virada do ano com a prova aberta: o `404` não pode dizer mais que o da aplicação que não existe, com o corpo inteiro comparado.
3. A troca do tipo das `marcas` do `409 LEITURA_DIFERENTE` em `error-code.ts`.
4. Os textos que mudaram no runbook, na métrica, na migration 0072 e no `architecture.test.ts`.

Cobertos:
- **O transferido** (`apps/api/src/atividade/prova-no-papel/leituras.int.test.ts:420-423`): a `colega`, que só tem o 2ºC, pede `GET /v1/atividades-aplicadas/:id/papel/folhas`. O teste confere que a resposta é `{404, NAO_ENCONTRADO}` e que o corpo não traz o `usuarioId` do transferido. Ele cobre a autorização por objeto na lista, e não só na leitura da folha.
- **A virada do ano** (`leituras.int.test.ts:460-467`): o `404` de referência é tirado antes de encerrar o ano. Depois da virada, o teste compara o corpo inteiro do erro, sem o `requisicaoId` (`semRequisicao`, linha 67), com o da aplicação que não existe. Se o ano encerrado devolvesse outro código, outra mensagem ou um detalhe a mais, o teste ficaria vermelho. Antes só o status era comparado. O teste também confere que nada foi gravado (tentativas e respostas vazias), e o `finally` devolve o ano ao estado de antes.
- **O tipo das `marcas`**: `MarcaGravada` (`packages/shared/src/atividade/prova-no-papel.ts:41-42`) tem o mesmo formato do tipo escrito à mão que substituiu, `{ posicao, marca }`. O import é `import type`, que some na compilação, então não cria ciclo entre os módulos. O comportamento não muda.
- **Os textos**: só comentários e documentação. O SQL da 0072 não mudou.
- Rodei `npx vitest run apps/api/src/atividade/prova-no-papel/leituras.int.test.ts`: 29 de 29 passaram, sem `.skip` e sem mock da regra. Nada desta rodada toca IA nem concorrência. O restante já tinha sido aprovado na 1ª rodada e não mudou.

Bloqueantes: nenhum.

Recomendações:
- `leituras.int.test.ts:423`: o `not.toContain(transferido.usuarioId)` é quase redundante, porque o `404` já não leva lista. Para provar que a turma nova não vê a folha, valeria conferir também, no mesmo corpo, a ausência do código da folha (`codigo`). Não bloqueia.

## revisor-geral · 2ª rodada · APROVADO · 2026-11-29 19:53:45 · `tasks/prd-prova-no-papel/5_task.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok
Portão local: carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo)
Bloqueantes: nenhum

A rodada anterior não exigiu correção. Conferi só o diff desta rodada e o que ele toca:

- **Testes novos em `leituras.int.test.ts`.** A virada do ano agora compara o corpo inteiro com o de uma aplicação inexistente, tirado antes da virada, usando o mesmo `semRequisicao` das cinco recusas. O caso do transferido confere também a lista `GET …/papel/folhas` na mão da colega: dá `404` e o id do aluno não aparece. Isso não toca código de produção.
- **`MarcaGravada` em `ErrorResponse`.** A importação é só de tipo e não fecha ciclo, porque `packages/shared/src/atividade/prova-no-papel.ts` não importa nada de `errors/`. O carimbo de typecheck vale para esta árvore.
- **Textos.** O comentário de `architecture.test.ts`, o da migration `0072` (o SQL não mudou), o de `metrics.ts` e o do `runbook.md` agora batem com o que o código faz. A métrica conta como `recusada` todo `DomainException` que não seja `LEITURA_DIFERENTE` (`prova-no-papel.service.ts:162`), o que inclui o `NAO_ENCONTRADO` da aplicação fora do alcance.
- **`TODO.md`.** As recomendações que dependem do Arquiteto entraram com dono. A pendência "antes do staging" agora cita a `0072`.

Recomendações:
- `apps/api/src/atividade/prova-no-papel/prova-no-papel.service.ts:161`: o comentário ainda diz que `recusada` é "a folha que não é desta prova, a posição que a prova não tem". Falta a aplicação fora do alcance, que o `metrics.ts` e o `runbook.md` já citam. É o mesmo alinhamento de texto desta rodada, só que neste terceiro lugar.
