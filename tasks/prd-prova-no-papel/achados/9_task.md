# Achados das revisões — `tasks/prd-prova-no-papel/9_task.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## tenancy-guardian · 1ª rodada · APROVADO · 2026-11-30 01:09:05 · `tasks/prd-prova-no-papel/9_task.md`

VEREDITO: APROVADO

Tabelas verificadas: nenhuma tabela ou migration nova nesta tarefa. As tabelas que ela grava, `atividade_aplicada`, `versao_da_prova`, `folha_resposta` e `convocado_da_segunda_chamada`, já têm `escola_id` e `ano_letivo_id`. Os inserts de `create`, `saveVersoes`, `saveFolhas` e `saveConvocados` em `apps/api/src/atividade/atividade-aplicada/atividade-aplicada.repository.ts` tiram escola e ano de `requireEscolaId()` e `requireAnoEmCurso()`, nunca do corpo. Os ids continuam UUID.

Queries verificadas:
- `convocadoSeForSegundaChamada` (`apps/api/src/atividade/prova-no-papel/folhas.repository.ts:64-69`): as duas metades do `or exists` prendem escola e ano do contexto. A primeira olha `atividade_aplicada` e a segunda olha `convocado_da_segunda_chamada`.
- `FolhasRepository.lista`, ramo sem folha: o vínculo continua preso a escola, ano e turma, e agora também à convocação.
- `canGanharAPrimeiraFolha`: é chamado só depois de `aplicacaoTravada`, que já confere a aplicação no alcance.
- `ProvaNoPapelService.reimprimir:110`: soma a convocação à conferência da turma, e as duas falhas respondem o mesmo `404 FOLHA_NAO_E_DESTA_PROVA`.
- `PUT` e `DELETE` das respostas, leitura por código e `cadernos.pdf?alunoId=`: continuam exigindo folha ativa na aplicação. Como só o convocado tem folha, o não convocado cai no mesmo `404` do inexistente, sem revelar que o id existe.
- `SegundaChamadaService.aplicar` (`apps/api/src/atividade/atividade-aplicada/segunda-chamada.service.ts`): `original.modo` e `original.versoes` vêm de `#noAlcance`, e as questões vêm do artefato lido com escopo. O corpo traz só `alunoIds`, e eles passam por `alunosDaTurmaEntre` e `quemEnviou`, os dois com escopo. Nenhum `escolaId` entra pelo corpo ou pela query string.
- `prepararOPapel` recebe só os convocados que já passaram pela conferência.
- Não aparece nenhum `@Unscoped()`. Nenhuma consulta da camada rede foi tocada.

Teste de isolamento: presente e efetivo. O caso que fica em `apps/api/src/atividade/prova-no-papel/segunda-chamada-no-papel.int.test.ts:826-841` testa três contextos trocados: escola B sozinha, escola B com o ano de A, e escola A com o ano de B. Cada um é checado na primeira chamada e na segunda. Removendo mentalmente qualquer termo de escola ou de ano de uma das metades, alguma dessas asserções vira `true`, e o teste quebra. Também quebra sem `atividade_aplicada.id` ou sem `aluno_id` na metade do convocado: o não convocado escolhido (Caio) é convocado de outra segunda chamada, então a conta precisa olhar esta aplicação e não só o aluno. O `404` igual ao do inexistente está provado em reimpressão, `PUT`, `DELETE` e PDF, sempre com a conferência de que nada foi gravado.

Bloqueantes: nenhum.

Recomendações:
- Nenhum caso novo prova pela HTTP que o professor da escola B, com o id da original no papel da escola A, recebe `NAO_ENCONTRADO` em `POST /segunda-chamada`. O caminho de leitura da original é o mesmo da online e já está coberto em `apps/api/src/atividade/segunda-chamada.int.test.ts`. Um caso no papel, com `segundasDe(original) === 0` depois, deixaria a garantia explícita para este modo.
- O docblock de `canGanharAPrimeiraFolha` diz que a primeira chamada é "sempre". Vale escrever "sempre, se a aplicação está no contexto": fora do contexto da dona, a primeira metade também responde `false`, como o teste prova.

## privacy-guardian · 1ª rodada · APROVADO · 2026-11-30 01:09:11 · `tasks/prd-prova-no-papel/9_task.md`

VEREDITO: APROVADO

Campos pessoais tocados: nenhum campo novo. A tarefa usa o que já existia: `convocado_da_segunda_chamada` (o aluno convocado) e `folha_resposta` (o aluno, a versão e o código opaco), agora gravados também para a segunda chamada no papel. `versao_da_prova` não tem pessoa.

Fora da tabela de dados do docs/lgpd.md: nada. `folha_resposta` e `versao_da_prova` estão em `docs/lgpd.md:62`, com finalidade e retenção. A folha da segunda chamada segue a mesma linha: sai com a tentativa no expurgo e na eliminação.

Autorização por objeto: ok.
- A original é lida por `#noAlcance()`, com escola, ano e o vínculo do professor na turma e na disciplina (`atividade-aplicada.repository.ts:146-152`). Um id de outra escola ou de outra turma responde `NAO_ENCONTRADO`.
- A conta `convocadoSeForSegundaChamada` (`folhas.repository.ts:497-502`) traz escola e ano do contexto nas duas metades. Assim, a lista e a primeira folha da reimpressão só valem para o convocado.
- Trocando o `alunoId` para um aluno da turma que não foi convocado:
  - na reimpressão, o resultado é `FOLHA_NAO_E_DESTA_PROVA` (`prova-no-papel.service.ts:110`);
  - no `PUT` e no `DELETE` de respostas e no `cadernos.pdf?alunoId=`, ele não tem folha ativa nesta aplicação e recebe o mesmo `404`.
- A resposta é a mesma para o inexistente, para o de outra turma e para o de outra escola.
- Isolamento no repository: o teste troca a escola e o ano, um de cada vez, na primeira chamada e na segunda.

Exposição:
- O PDF sem `alunoId` vem de `alunosParaImprimir` (`folhas.repository.ts:133-157`), que pega só quem tem folha ativa. Na segunda chamada, a folha só nasce para convocado, então quem não foi convocado não aparece com nome no PDF.
- O `GET /papel/folhas` deixou de mostrar o aluno não convocado como "sem folha". A tarefa reduz exposição.
- A saída passa por schema explícito: `atividadeAplicadaResponseSchema.parse` e `folhasResponseSchema.parse`.

Logs: limpos. O diff não traz log novo, e os que já existiam em `prova-no-papel.service.ts:149,240,261` levam só ids.

Auditoria: presente. `atividade.segunda_chamada_aplicada` continua levando só as contagens, sem a lista de convocados nem o tempo adicional por aluno (`segunda-chamada.service.ts:460`). A tarefa não cria nenhuma ação que a regra 20, item 10, mande auditar além dessa.

Envio externo: nenhum. A IA não participa, e o PDF sai do gerador local.

Seed/fixture: sintético. Em `segunda-chamada-no-papel.int.test.ts:213` os nomes são "Aluna Sintética Dani" e "Aluno Sintético Edu".

Pergunta de fechamento: o código responde. `packages/core/src/titular/leitura-do-titular.ts` lê `folha_resposta` do aluno, sem filtrar pela aplicação, então a folha da segunda chamada entra no arquivo do titular como a da original. Não houve envio externo nesta trilha.

Bloqueantes: nenhum.

Recomendações:
- Na reimpressão (`prova-no-papel.service.ts:110`), a conferência agora faz duas idas ao banco. Daria para juntar `alunosDaTurmaEntre` e `canGanharAPrimeiraFolha` numa consulta só. É organização e desempenho, não privacidade, e fica com o `infra-guardian`.
- O docblock de `prepararOPapel` (`atividade-aplicada.service.ts:362-365`) já diz que "que cada aluno é da turma é conferência de quem chama". Vale guardar isso também num teste que chame o preparo com um aluno de fora da turma, para que um novo chamador não pule a conferência sem ninguém perceber.

## conformidade-reviewer · 1ª rodada · APROVADO · 2026-11-30 01:09:16 · `tasks/prd-prova-no-papel/9_task.md`

VEREDITO: APROVADO

A tarefa 9.0 não tem IA no caminho e não abre nenhum jeito novo de gravar nota. Ela convoca, sorteia versões e cria folhas sem gravar resultado. A correção do convocado só sai como lote pendente, que um humano aprova pelo fluxo que já existia.

Caminhos de escrita em Nota: nenhum caminho novo — todos com autor humano? sim. A segunda chamada no papel cria a aplicação, as versões e as folhas dos convocados (`prepararOPapel`, em `apps/api/src/atividade/atividade-aplicada/segunda-chamada.service.ts:61`). Não grava correção nem nota. Ao encerrar, a segunda chamada gera o lote dela, que nasce `pendente`. O teste prova isso, e prova que o lote aprovado da original continua igual linha a linha, pelo `to_jsonb` de entrega, `validacao_do_lote`, correção e tentativa (`apps/api/src/atividade/prova-no-papel/segunda-chamada-no-papel.int.test.ts:310-323`).

Decisão autônoma sobre aluno: ausente. Quem escolhe os convocados é a professora, pela lista `alunoIds` do pedido. O sistema só recusa quem já tem tentativa: a folha lida e o lançamento à mão contam como enviados. Não há encaminhamento nem convocação automática.

Aprovação registrada: ok. O lote da segunda chamada é outra entrega, pendente. Como ela herda `modo = 'papel_foto'`, o registro da validação inclui a origem de cada resposta (`apps/api/src/atividade/correcao/correcao.service.ts:123`), como pede a D56. A exceção do tutor (D47) não aparece aqui.

Supervisão do tutor: ok. Esta tarefa não mexe no Tutor. A trava da 8.0 continua valendo: na segunda chamada ela pega só o convocado.

Autonomia declarada e visível: sim. Nenhum agente novo e nenhum nível de autonomia alterado.

Os itens 7 a 9 da regra 70 não são afetados:
- Não há inferência sobre o aluno e nada novo de navegação ou tempo é medido.
- Não há discursiva nem redação: é prova objetiva, sem nenhum campo de nota proposta (D55).
- Não há indicador de professor.
- A tarefa não altera o `docs/regulacao.md`.

Bloqueantes: nenhum.

Recomendações:
1. O teste não aprova o lote da segunda chamada no papel até o fim. Valeria um caso que chame `aprovarOLote` na segunda e confira que `validacao.apresentado.origemDasRespostas` traz só o convocado, por exemplo `{ lidas: 1, conferidas: 0, manuais: 0 }`. Isso prova por teste que a herança do `modo` chega ao registro da validação, e não só pela leitura do `correcao.service.ts:123`.
2. O comentário na linha 55 de `segunda-chamada.service.ts` diz que a conferência "na online repete a do contrato". Vale deixar escrito que ela é redundante ali de propósito, para ninguém tirar a conferência achando que é código morto e perder a recusa no papel.

## revisor-geral · 1ª rodada · APROVADO · 2026-11-30 01:09:28 · `tasks/prd-prova-no-papel/9_task.md`

VEREDITO: APROVADO

Escopo: respeitado

Aderência à Tech Spec: ok. As três divergências já estão escritas fora do `9_task.md`: na `techspec.md` §2 e §5, passo 7, e no `cenarios.md` §1, RF18. São elas: o `quemEnviou` sem cláusula nova, o `ENTRADA_INVALIDA` para duração e tempo adicional no papel, e o `prepararOPapel` exportado com o sorteador injetado. A tarefa também mexeu em três arquivos que a lista original não previa (`atividade-aplicada.service.ts`, `atividade-aplicada.repository.ts`, `atividade.module.ts`), e isso está declarado na tabela de arquivos e na de divergências. A trava do Tutor (`#quemTrava`) e a tela ficaram de fora, como a tarefa manda.

Portão local: carimbo válido. O `conferir` diz "portão local válido para o código atual (typecheck, lint, segredo, dependencias, unidade, alvo)".

Bloqueantes: nenhum.

Recomendações:
1. Dois comentários ficaram velhos em `apps/api/src/atividade/prova-no-papel/folhas.repository.ts`. Nenhum esconde bug, mas ambos descrevem a regra de antes:
   - linhas 75–76, no docblock da classe: diz que a primeira folha vale para quem "está na turma de agora". Falta dizer que, na segunda chamada, ela vale só para o convocado (§6).
   - linha 160, no docblock de `lista`: diz "sem folha, os alunos da turma de agora". Na segunda chamada, a lista sem folha agora traz só os convocados.
2. `folhas.repository.ts:64`: o nome `convocadoSeForSegundaChamada` engana. Na primeira chamada a função devolve `true` para qualquer aluno, e o nome sugere o contrário. Um nome como `podeTerAPrimeiraFolha` diria o que a SQL faz, e o método público `canGanharAPrimeiraFolha` já vai por esse caminho.
3. `apps/api/src/atividade/prova-no-papel/prova-no-papel.service.ts:110`: um `if` só junta as duas conferências (`alunosDaTurmaEntre` e `canGanharAPrimeiraFolha`) com um `||` e duas chamadas `await`. Com duas variáveis nomeadas antes, a regra fica mais fácil de ler. O comportamento continua o mesmo, inclusive o `404` igual nos dois casos.
4. `apps/api/src/atividade/atividade-aplicada/segunda-chamada.service.ts:44`: a linha da conferência tem cerca de 300 caracteres. Montar o objeto `ProvaParaConferir` numa constante antes do `if` deixaria claro o que vem da original (`modo`, `versoes`, `embaralhar`) e o que vem do pedido.

## infra-guardian · 1ª rodada · APROVADO · 2026-11-30 01:09:53 · `tasks/prd-prova-no-papel/9_task.md`

VEREDITO: APROVADO
Caminho quente tocado: prova
Rate limit: ok
Fila e prioridade: ok
Concorrência: protegida
Índice e paginação: ok
Degradação de IA: não se aplica
Migration: não se aplica
Métrica e alerta: ok
Bloqueantes: nenhum
Recomendações:
- `apps/api/src/atividade/atividade-aplicada/segunda-chamada.service.ts`: falta um caso de concorrência próprio do papel. Seriam dois `POST /segunda-chamada` simultâneos sobre a original no papel, verificando que um termina em `CONFLITO` e que existe um só conjunto de versões e folhas. Hoje esse comportamento depende do índice único parcial, que é provado só na online (`segunda-chamada.int.test.ts`). A proteção vale porque `prepararOPapel` grava depois do `create`, na mesma transação, e por isso não bloqueia.
- `apps/api/src/atividade/prova-no-papel/folhas.repository.ts:507-512`: falta um teste com `EXPLAIN` do `GET /papel/folhas`. Na lista, a subconsulta correlacionada de `convocadoSeForSegundaChamada` deve usar o índice único `convocado_da_segunda_chamada_um_por_aluno` (escola, aplicação, aluno), e o primeiro `exists` deve virar InitPlan. Por leitura está certo. O tamanho da turma limita a lista, mas o plano não está fixado em teste.
- `apps/api/src/atividade/atividade-aplicada/segunda-chamada.service.ts:44`: a chamada a `camposInvalidosDaProva` ficou numa linha só, com oito campos. Fica mais legível se o objeto for montado antes, numa constante.

Fundamento: rodei `segunda-chamada-no-papel.int.test.ts`, `segunda-chamada.int.test.ts` (online, sem regressão) e `folhas.int.test.ts`, com 53 de 53 verdes. A tarefa não cria rota, job nem migration. Versões e folhas dos convocados nascem num `INSERT` cada, dentro da transação da segunda chamada. Não há estado em memória: o sorteador é injetado, sem estado guardado. As travas das rotas do papel (`for share` na aplicação e `for update` na folha) não mudam. A original encerrada recusa leitura e lançamento, o que fecha a janela entre `quemEnviou` e a gravação dos convocados.

## test-engineer · 1ª rodada · APROVADO · 2026-11-30 01:10:52 · `tasks/prd-prova-no-papel/9_task.md`

VEREDITO: APROVADO

**Cenários exigidos:**
- **Caminho feliz:** quem faltou é convocado para uma segunda chamada no papel, que herda o `modo`, as `versoes` e o embaralhamento da original, com versões sorteadas de novo e folha só para os convocados.
- **Bordas:**
  - aluno que perdeu a avaliação. Quem teve a folha lida e quem teve as respostas lançadas à mão não é convocado, e o pedido misto cai inteiro.
  - quem leu a folha da segunda chamada não entra numa terceira.
  - a segunda chamada no papel com duração ou tempo adicional é recusada.
  - o convocado que ficou sem folha ganha a primeira na reimpressão.
  - "folha esquecida depois do lote aprovado": o lote da original não muda, e a segunda chamada tem lote próprio pendente.
  - turma com mais de cinco alunos e só dois convocados.
- **Permissão:** o aluno da turma que não foi convocado recebe `404` na reimpressão, no `PUT` e no `DELETE` das respostas e no `cadernos.pdf?alunoId=`. Ele é convocado de outra segunda chamada, então a conta olha a aplicação e não só o aluno.
- **Isolamento:** `canGanharAPrimeiraFolha` com a escola trocada, com o ano trocado e com os dois trocados, na primeira e na segunda chamada.
- **Concorrência:** abrir a segunda chamada duas vezes ao mesmo tempo.

**Cobertos:** as 14 linhas da tabela têm cada uma o seu caso em `apps/api/src/atividade/prova-no-papel/segunda-chamada-no-papel.int.test.ts`, com o nome citado (14 casos, 14 linhas, nenhum item juntado a outro).
- Rodei o arquivo: 14 de 14 verdes.
- O `segunda-chamada.int.test.ts` da online não foi alterado, então o portão não o roda, mas a tarefa mexe no caminho online. Rodei: 18 de 18 verdes. A conferência nova é equivalente à do contrato na online, porque o `embaralhar` não entra em `camposInvalidosDaAvaliativa`.
- **Mutações:** cada cláusula nova do diff tem o seu bloco, e conferi os 28 contra o diff:
  - os termos das duas metades do SQL de `convocadoSeForSegundaChamada`;
  - o `=== true`;
  - as duas metades do `||` da reimpressão;
  - `modo` e `versoes` no `select` e no `create`;
  - o `modo` na conferência;
  - o `if` e cada argumento de `prepararOPapel`, no aplicar e na segunda chamada;
  - a fiação do módulo.
- As duas ausências declaradas se sustentam. O `tempoAdicional` é recusado antes pelo schema ou pela duração. O `questoes` nunca recusa numa original já aplicada.
- O vermelho de cada bloco vem do resultado da cláusula, não de erro de carga:
  - o `passo` do sorteador injetado não anda com o sorteador de produção;
  - `questoes` tem tamanho 5;
  - a lista mostra `semFolha: 0`;
  - o PDF sai pelo que o gerador recebeu.
- **Asserções:** olham o resultado (SQL das folhas, das versões, das tentativas e das respostas; `to_jsonb` do lote antes e depois), não só o status.
- Nenhum `.skip`, nenhum mock de coisa nossa: o gerador de PDF é o de verdade, embrulhado só para registrar o que recebeu. A IA não participa.

**Bloqueantes:** nenhum.

**Recomendações:**
1. **Clique duplo no papel.** A corrida da segunda chamada se apoia no teste da online. O ponto de conflito é o mesmo, o `INSERT` em `atividade_aplicada` antes de `prepararOPapel`. Mesmo assim, um caso com dois `POST /segunda-chamada` em paralelo sobre uma original no papel confirmaria que sai um `201` e um `CONFLITO`, sem `500`, e folhas de uma segunda chamada só.
2. **Convocado transferido depois da convocação.** Não há caso de segunda chamada para o convocado que saiu da turma: ele deve sumir da lista, e a reimpressão deve dar `404`. As cláusulas são as da primeira chamada, já testadas lá, mas o caso fecha a borda "aluno transferido" do lado do convocado.
3. **Leitura com código da original.** O item 9.2 diz "todas as rotas do papel", e a tabela não traz a leitura. Faltam dois casos: `PUT /papel/leituras/:codigo` na segunda chamada com o código da folha da original de Caio deve dar `404`, e o código da segunda chamada lido na original encerrada também.
4. **Sorteador compartilhado.** O `passo` é um contador único para o arquivo inteiro (linha 37). A asserção "ordens diferentes das da original" (linha 185) é determinística, mas depende da ordem e do filtro dos casos que rodaram antes. Zerar o `passo` no começo do caso, ou registrar no comentário por que a coincidência é impossível com essa sequência, deixaria o caso independente do `-t`.

## tenancy-guardian · 2ª rodada · APROVADO · 2026-11-30 01:30:31 · `tasks/prd-prova-no-papel/9_task.md`

VEREDITO: APROVADO

Tabelas verificadas: nenhuma tabela ou migration nova desde a 1ª rodada. `convocado_da_segunda_chamada`, `folha_resposta`, `versao_da_prova` e `atividade_aplicada` foram auditadas na 1ª rodada e não mudaram.

Queries verificadas:
- **A função de convocação renomeada.** Em `apps/api/src/atividade/prova-no-papel/folhas.repository.ts`, `convocadoSeForSegundaChamada` passou a se chamar `canTerAPrimeiraFolha`. Só mudou o nome. A escola e o ano continuam vindo de `requireEscolaId()` e `requireAnoEmCurso()` nas duas metades. A lista de folhas (`:181`) e `canGanharAPrimeiraFolha` (`:215`) chamam a função pelo nome novo. Os docblocks novos dizem o que a SQL faz: o `false` nas duas chamadas fora do contexto da dona.
- **A reimpressão.** Em `apps/api/src/atividade/prova-no-papel/prova-no-papel.service.ts:110-112`, o `||` com curto-circuito virou dois `const` (`daTurma` e `convocado`). As duas consultas agora rodam sempre, e as duas têm escopo. A recusa continua sendo o mesmo `FOLHA_NAO_E_DESTA_PROVA` (404) para os dois motivos, então não há resposta diferente pela ordem.
- **A conferência da segunda chamada.** Em `apps/api/src/atividade/atividade-aplicada/segunda-chamada.service.ts:43-55`, os argumentos de `camposInvalidosDaProva` foram para um objeto `prova` com os mesmos campos. As questões continuam vindo do artefato lido com escopo, e o `modo` e as `versoes` da original, não do corpo.

Teste de isolamento: presente e efetivo. Os quatro casos novos em `apps/api/src/atividade/prova-no-papel/segunda-chamada-no-papel.int.test.ts` quebrariam sem a cláusula que cada um cobre:
- O código da folha da original de quem não foi convocado, lido na segunda chamada, dá 404 sem tentativa nem resposta. Sem o filtro de aplicação na busca pelo código, o teste quebra.
- O código da folha da segunda chamada, lido na original, dá 404 sem tentativa. Mesma cláusula, no sentido inverso.
- Dois pedidos de segunda chamada ao mesmo tempo dão um 201 e um `CONFLITO`. Depois deles há uma segunda chamada só, com 2 versões, 1 folha e 1 convocado.
- No lote aprovado, a origem das respostas conta só o convocado (`lidas: 1`), e os alunos da original ficam fora dela.

Os testes de isolamento entre escolas e entre anos da 1ª rodada não mudaram.

Conferência da rodada anterior: ela não exigiu nenhuma correção. A recomendação do tenancy-guardian (o caso de escola B no `POST /segunda-chamada` no papel) foi recusada com motivo correto: a original é recusada pela leitura com escopo antes de o `modo` ser lido, e esse caminho já está coberto em `apps/api/src/atividade/segunda-chamada.int.test.ts`.

Bloqueantes: nenhum.

Recomendações:
- Em `apps/api/src/atividade/prova-no-papel/segunda-chamada-no-papel.int.test.ts:185`, o `quando` do `WriteBlockTrigger` monta o id da original direto dentro da SQL. Só aparece no teste e o valor é um UUID gerado pelo próprio teste, mas passá-lo como parâmetro, se o helper aceitar, evita que o padrão seja copiado para outro lugar.

## conformidade-reviewer · 2ª rodada · APROVADO · 2026-11-30 01:30:40 · `tasks/prd-prova-no-papel/9_task.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum novo. O diff da rodada não grava em `Nota`, não cria job, seed, importação nem webhook, e a aprovação do lote continua passando por `aprovarOLote`, que é humano. Todos têm autor humano: sim.
Decisão autônoma sobre aluno: ausente. A convocação da segunda chamada continua sendo escolha da professora (`pedido.alunoIds`). O sistema só recusa quem não pode ganhar a primeira folha.
Aprovação registrada: ok. O caso novo em `apps/api/src/atividade/prova-no-papel/segunda-chamada-no-papel.int.test.ts` (o "lote da segunda chamada aprovado registra a origem só do convocado") confere o registro da validação pela D56. Ele cobra `origemDasRespostas` igual a `{ lidas: 1, conferidas: 0, manuais: 0 }`, sem contar os alunos da original, e uma linha só em `validacao_do_lote`. A segunda chamada no papel continua nascendo com entrega `pendente`, coberto pelo caso que já existia.
Supervisão do tutor: ok. A tarefa não toca o tutor.
Autonomia declarada e visível: sim, sem mudança. A tarefa não toca agente nem governança.
Bloqueantes: nenhum.
Recomendações: nenhuma nova. A 1ª rodada não exigiu correções. Esta rodada traz:
- a função do repository renomeada para `canTerAPrimeiraFolha`;
- o objeto `prova` e o `if` da reimpressão desdobrados, só para ler melhor e sem mudar o que fazem;
- dois docblocks e um comentário corrigidos para dizer o que a SQL faz;
- quatro casos de teste novos: os dois `404` de leitura pelo código cruzado, a corrida dos dois `POST /segunda-chamada` com um `201` e um `CONFLITO`, e o registro da validação descrito acima.

Os blocos `mutacao` e a tabela de cenários em `tasks/prd-prova-no-papel/9_task.md` foram atualizados junto. As cinco recomendações recusadas estão registradas com motivo, e nenhuma é da regra 70. Os arquivos versionados de `apps/` no disco são iguais à árvore da rodada (`95e90a90`). O arquivo de teste novo ainda não está versionado, então essa comparação não o alcança: conferi o caso da validação no próprio arquivo.

A tarefa não tem tela, então não houve foto a conferir.

## infra-guardian · 2ª rodada · APROVADO · 2026-11-30 01:30:46 · `tasks/prd-prova-no-papel/9_task.md`

VEREDITO: APROVADO
Caminho quente tocado: prova
Rate limit: ok
Fila e prioridade: ok
Concorrência: protegida
Índice e paginação: ok
Degradação de IA: não se aplica
Migration: não se aplica
Métrica e alerta: ok
Bloqueantes: nenhum

Esta rodada conferiu só o diff desde a 1ª rodada. A rodada anterior não exigiu correção, então não havia nada a cobrar.

- **Código de produção:** só mudou a forma, não o comportamento.
  - Em `apps/api/src/atividade/prova-no-papel/folhas.repository.ts`, a função mudou de nome para `canTerAPrimeiraFolha`. A SQL é a mesma, com o mesmo escopo de escola e ano tirado do contexto.
  - Em `apps/api/src/atividade/atividade-aplicada/segunda-chamada.service.ts`, a conferência foi posta num objeto `prova`. Os campos são os mesmos.
  - Em `apps/api/src/atividade/prova-no-papel/prova-no-papel.service.ts`, o `if` foi dividido em `daTurma` e `convocado`. Agora as duas consultas sempre rodam, onde antes o `||` parava na primeira. Isso custa uma ida a mais ao banco só quando a reimpressão é recusada, que é pedido manual de um aluno. Não pesa às 10h.
- **Teste de concorrência novo** (`apps/api/src/atividade/prova-no-papel/segunda-chamada-no-papel.int.test.ts`, "dois pedidos ao mesmo tempo"): ele faz o que diz.
  - O primeiro pedido para no insert da `atividade_aplicada`. O segundo fica comprovadamente na fila do `for update` do artefato (`atividade-aplicada.repository.ts:247`).
  - Ao ser solto, o segundo cai no índice único parcial e recebe `CONFLITO`.
  - A asserção confere o que ficou no banco: uma segunda chamada, 2 versões, 1 folha e 1 convocado. Não confere só o status.
  - Com isso o item 6 deixa de depender só do teste da online.
- **Outros testes:** os dois casos novos de `PUT /papel/leituras/:codigo` e o do lote aprovado conferem por SQL que nada foi gravado. Nenhum teste chama provedor pago.
- **TODO.md:** as duas recomendações levadas para lá (o `EXPLAIN` da lista e o convocado transferido) têm motivo e dono. Nenhuma das duas bloqueia.

Recomendações:
- `segunda-chamada-no-papel.int.test.ts`, na asserção dos convocados do teste de concorrência: usar a variável `dela`, já definida duas linhas acima, em vez de repetir a subconsulta.
- `segunda-chamada-no-papel.int.test.ts`, no `WriteBlockTrigger` do mesmo teste: o id da original entra por interpolação direta no `quando` do trigger. É só teste e o id é um UUID gerado, mas vale manter o padrão do helper, se ele aceitar parâmetro.

## revisor-geral · 2ª rodada · APROVADO · 2026-11-30 01:30:59 · `tasks/prd-prova-no-papel/9_task.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok
Portão local: carimbo válido ("portão local válido para o código atual (typecheck, lint, segredo, dependencias, unidade, alvo)")
Bloqueantes: nenhum

Esta é a 2ª rodada. Auditei só o diff desde a 1ª, sem reauditar o resto.

- Não havia correção exigida da 1ª rodada.
- O nome novo, `canTerAPrimeiraFolha`, não deixou resto do antigo no código nem no documento. O arquivo de achados ficou fora da busca.
- Separar o `if` em `daTurma` e `convocado` (`prova-no-papel.service.ts:110-112`) e abrir o objeto `prova` (`segunda-chamada.service.ts:33-43`) não muda o que o código faz.
- Os blocos de mutação de `9_task.md` foram atualizados para as linhas novas.
- Os quatro testes novos estão listados na tabela de cenários da tarefa.
- As cinco recomendações deixadas sem aplicar têm motivo escrito. As duas que ficaram para depois estão no `TODO.md`, com dono.

Recomendações:
- `tasks/prd-prova-no-papel/9_task.md:87`: o item 10 da autoconferência ainda diz "Não há corrida nova a forçar". Isso contradiz o teste novo "dois `POST /segunda-chamada` sobre a original no papel", que força exatamente essa corrida (`segunda-chamada-no-papel.int.test.ts:182-208`). O item precisa citar o teste.
- `apps/api/src/atividade/prova-no-papel/folhas.repository.ts:64` e `:212`: a função de SQL `canTerAPrimeiraFolha` e o método `canGanharAPrimeiraFolha` têm nomes quase iguais. Quem lê pode confundir os dois. Um nome que mostre que a função é o trecho de SQL, e não a pergunta ao banco, ajuda a ler.
- `segunda-chamada-no-papel.int.test.ts:204-207`: o filtro de `dela` aparece de novo, escrito por extenso, na contagem de `convocado_da_segunda_chamada` (linha 207). Usar a constante nas duas linhas.
- `apps/api/src/atividade/atividade-aplicada/segunda-chamada.service.ts:32`: o comentário diz que, sem a conferência, o banco recusa com um `500`. Vale citar ali o teste que prova isso. Se não houver teste, a frase é só uma afirmação.

Arquivos auditados:
- apps/api/src/atividade/atividade-aplicada/segunda-chamada.service.ts
- apps/api/src/atividade/prova-no-papel/folhas.repository.ts
- apps/api/src/atividade/prova-no-papel/prova-no-papel.service.ts
- apps/api/src/atividade/prova-no-papel/segunda-chamada-no-papel.int.test.ts
- tasks/prd-prova-no-papel/9_task.md
- TODO.md

## test-engineer · 2ª rodada · APROVADO · 2026-11-30 01:31:39 · `tasks/prd-prova-no-papel/9_task.md`

VEREDITO: APROVADO

Cenários exigidos: os da rodada 1 continuam valendo, e esta rodada só confere o diff. Além deles, quatro linhas novas na tabela de testes de `tasks/prd-prova-no-papel/9_task.md`:
- o lote aprovado da segunda chamada conta só a origem do convocado;
- dois pedidos de segunda chamada ao mesmo tempo;
- o não convocado em `PUT /papel/leituras/:codigo`;
- o código da segunda chamada lido na original encerrada.

Cobertos: as quatro linhas novas têm cada uma o seu teste, com o nome igual ao da tabela, em `apps/api/src/atividade/prova-no-papel/segunda-chamada-no-papel.int.test.ts`. Rodei o arquivo: 18 de 18 passaram.
- **Concorrência:** é uma corrida de verdade, não duas chamadas em sequência. O primeiro pedido fica parado no gatilho, depois do insert e com o artefato travado. O teste só segue quando confirma em `pg_stat_activity` que o segundo está esperando na trava do artefato, e então solta. O `CONFLITO` vem do índice único parcial: sem ele, o segundo pedido dá `201` e `segundasDe === 2`. Também ficam conferidos 2 versões, 1 folha e 1 convocado, sem conjunto duplicado.
- **Código da original lido na segunda chamada:** a segunda está aberta, então o pedido chega à busca da folha pelo código, presa à aplicação (`folhaDoCodigoTravada`). Se esse escopo saísse, nasceria uma tentativa, e o teste conta tentativas e respostas.
- **Lote da segunda chamada:** se a contagem da origem não fosse presa à aplicação, a Ana (lida na original) entraria na conta e `{ lidas: 1, conferidas: 0, manuais: 0 }` falharia.
- **`passo = 0`:** os outros casos medem o sorteio relativo (`sorteiosAntes = passo`), então zerar o contador não quebra nenhum.
- **Refatorações** (`canTerAPrimeiraFolha`, o objeto `prova`, o `if` dividido em `daTurma` e `convocado`): não mudam o que o código faz. Os blocos de mutação foram reescritos sobre as linhas novas, e cada metade do `||` antigo continua com o seu bloco.
- Não há `.skip`, teste comentado, mock que esconda a regra nem chamada de IA.
- As duas pendências que foram para o `TODO.md` têm motivo e dono, e as três recusadas têm motivo escrito.

Bloqueantes: nenhum.

Recomendações:
1. `9_task.md`, Autoconferência, item 10: o texto ainda diz "Não há corrida nova a forçar" e aponta só `segunda-chamada.int.test.ts`. Agora existe a corrida no papel em `segunda-chamada-no-papel.int.test.ts`, e o item deveria citá-la.
2. `segunda-chamada-no-papel.int.test.ts`, caso "o código da folha da segunda chamada lido na original encerrada": o `404` vem da recusa da prova encerrada (`prova-no-papel.service.ts:141`, `aplicacao.estado !== 'aberta'`), antes da busca da folha pelo código. O nome do caso é honesto, e no domínio a original de uma segunda chamada está sempre encerrada. Ainda assim, um comentário no caso deveria dizer que ele não passa pela busca por código, para ninguém o tomar como prova do escopo do código por aplicação. Quem prova esse escopo é o caso anterior.
3. No mesmo arquivo, no teste de concorrência: a última asserção repete à mão o filtro que já está na constante `dela`, e poderia usá-la.
