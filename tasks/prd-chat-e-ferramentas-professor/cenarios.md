# Cenários — Chat e ferramentas do professor (F7: conversas e D55)

> Acompanha `techspec.md`. Cada linha diz o teste, a camada e a mutação que o derruba; a tarefa fixa o caminho.
> Precedentes: `apps/api/src/assistente/assistente.int.test.ts` (conversa, isolamento :268, ano anterior :323, sentinela
> :381-403, vínculo perdido :359); `apps/worker/test/expurgo-da-escola.int.test.ts` (:1163-1197);
> `apps/worker/test/eliminar-titular.int.test.ts`; `apps/api/test/arquivo-do-titular.int.test.ts`;
> `apps/api/test/contracts.test.ts`; `apps/api/test/volta-da-f6f.int.test.ts`; `tools/ia/medir-risco-a-vida.test.ts`;
> `packages/core/src/ia/tasks/numeros.test.ts` (D55 por amostra); `packages/core/src/ia/golden.test.ts`;
> `apps/api/test/write-block-trigger.ts` (`esperarNaTrava`); `e2e/professor-conversa.spec.ts`. Nenhum teste dorme; datas
> pelo banco; nomes inventados (regra 20, item 17); nenhum teste chama provedor pago.

## 1. Por RF

| RF | Cenário | Camada | Mutação que o derruba |
|---|---|---|---|
| RF1 | Dois envios sem `conversaId` criam duas threads, cada uma com o título de `tituloDaConversa`; nenhuma chamada de modelo pelo título (uma por envio) | integração (2.0) | reusar a thread mais recente quando falta `conversaId` |
| RF1 | `tituloDaConversa`: corta na primeira `.`, `?`, `!` ou quebra de linha; 44 letras com reticências; espaços colapsados; palavra de 60 letras corta em 44 | unidade (2.0) | cortar em 45; não cortar na quebra de linha |
| RF1 | `tituloDaConversa` com começo vazio: "...monta uma prova", "?\nplano de aula" pulam o segmento vazio; "..." e "?!" dão "Conversa com o Assistente"; o envio de "..." é `202` | unidade e integração (2.0) | pegar o primeiro segmento mesmo vazio |
| RF1 | Na web (5.0): Início envia sem `conversaId`; a conversa envia o do endereço, também com ela carregando ou com a leitura em erro | unidade (5.0) | enviar sem `conversaId` da conversa |
| RF1 | Na web (5.0): o pedido do Início aparece em `/conversa`; "Tentar de novo" depois de a **execução** falhar leva o `conversaId` do `202`, com chave nova, e o envio não aceito repete a mesma chave, sem `conversaId` | unidade (5.0) | repetir o pedido sem o `conversaId`; trocar a chave do envio não aceito |
| RF1 | Reenvio com a mesma chave devolve a mesma `conversaId` e não cria segunda thread | integração (2.0) | criar a thread antes de ler a chave |
| RF1 | **Os turnos não se misturam:** com as conversas A e B do mesmo professor, o envio em B leva ao falso só os turnos de B, e o texto colado em A não entra na conferência da D55 de B | integração (2.0) | `anteriores` sem o filtro de `thread_id` |
| RF1 | A conversa é apagada, **sem expurgo**, entre o `202` e o `preparar`: `falhou NAO_ENCONTRADO`, zero chamada ao falso, nenhuma mensagem nova, uma tentativa | integração (3.0) | tirar `apagada_em is null` da releitura do `preparar` |
| RF1 | Reenvio da chave cuja conversa foi apagada: `NAO_ENCONTRADO` | integração (3.0) | devolver a `conversaId` sem olhar `apagada_em` |
| RF1 | `artefato_gerado` não vira turno | integração (4.0) | mandar o `artefato_gerado` |
| RF2 | A lista vem pela `atualizada_em` desc; uma mensagem nova na conversa antiga a põe em primeiro | integração (12.0) | não atualizar `atualizada_em` no envio |
| RF2 | 60 conversas: `limite` 30 devolve 30 e `proximo`; a segunda página traz as 30 restantes, sem repetir nem pular; duas com a mesma `atualizada_em` desempatam pelo id; duas a um microssegundo na virada da página aparecem as duas | integração (12.0) | cursor só por `atualizada_em`; cursor pelo `Date` do JS |
| RF2 | `limite` 51, cursor adulterado: `ENTRADA_INVALIDA` | integração (12.0) | teto 60 |
| RF2 | Com a escola B ativa, a lista não traz a conversa da A | integração (12.0) | **Sem mutação:** o `usuario` é por escola e a FK composta isola; `escola_id` é defesa em profundidade |
| RF2 | A leitura por id traz as mensagens, as propostas e o `artefato_gerado` com `titulo`, `ferramenta` e `artefatoId` | integração (4.0) | não gravar o título na mensagem |
| RF2 | Vínculo na turma X encerrado e na Y aberto, conversa com artefato de cada uma: o de X vem com `artefatoId: null` e o `GET /v1/artefatos/:id` dele é `NAO_ENCONTRADO`; o de Y vem com id e abre | integração (4.0) | devolver o id gravado sem passar pelo `ArtefatoRepository` |
| RF2 | Cartão gerado com `conversaId` grava o artefato e a mensagem `artefato_gerado`; sem `conversaId`, só o artefato; a rubrica idem | integração (4.0) | ignorar `conversaId` na rubrica |
| RF2 | O `concluir` do cartão que se desfaz porque a execução já estava encerrada não deixa `artefato_gerado`; executado duas vezes, um só | integração (4.0) | gravar a mensagem fora da transação do artefato |
| RF2 | Agrupamento com relógio fixo e fuso de São Paulo: 23h30 local (dia seguinte em UTC) é "Hoje"; fronteiras de 1 e de 7 dias | unidade (6.0) | agrupar por UTC |
| RF3 | PATCH com 1 e 80 letras grava; 0, só espaços, 81 e caractere de controle são `ENTRADA_INVALIDA` | integração (3.0) | teto 81; não aparar |
| RF3 | DELETE: a lista não traz; leitura, PATCH, DELETE de novo, envio e gerar dão `NAO_ENCONTRADO`; o `GET` da execução dela não devolve a mensagem; o artefato segue em `GET /v1/artefatos` | integração (3.0; o gerar, 4.0; o expurgo, 13.0) | ler sem `apagada_em is null`, um caso por rota |
| RF3 | O expurgo da noite apaga mensagens e thread apagadas, dentro do prazo e em mais de um lote; a não apagada do mesmo dia e a apagada de outra escola ficam | integração, worker (13.0) | só apagar a apagada vencida; sem `escola_id` |
| RF4 | Thread de ano encerrado aparece na lista com `somenteLeitura: true` e o ano; abre pela leitura; envio nela é `CONVERSA_DE_ANO_ENCERRADO`, sem execução. Reescreve o caso de `assistente.int.test.ts:323`, que afirma o contrário | integração (2.0, o envio; 12.0, a lista e a leitura) | filtrar a lista pelo ano em curso; aceitar envio sem conferir o ano |
| RF4 | Gerar com `conversaId` de ano encerrado: `409`, sem `execucao_agente` | integração (4.0) | não conferir o ano no gerar |
| RF4 | A thread, **sem mensagem** (com ela, a FK recusa o `update`), muda de `ano_letivo_id` entre o `202` e o `concluir` do cartão: o artefato é gravado, sem mensagem e sem erro | integração (4.0) | tirar o ano da reconferência do `concluir` |
| RF4 | PATCH e DELETE na conversa de ano encerrado: 200 e 204, e o expurgo a leva | integração (3.0; o expurgo, 13.0) | exigir o ano em curso no DELETE; no PATCH |
| RF4 | **Escola sem ano em curso** (um encerrado, nenhum aberto): a lista traz, a leitura abre, PATCH e DELETE valem; enviar e gerar **com** `conversaId`, `CONVERSA_DE_ANO_ENCERRADO`; **sem**, `NAO_ENCONTRADO`; a conversa com `artefato_gerado` abre com `artefatoId: null` | integração (2.0, o envio; 12.0, a lista e a leitura; PATCH e DELETE, 3.0; gerar e artefato, 4.0) | a leitura voltar a `requireAnoEmCurso`; chamar o `ArtefatoRepository` sem conferir se há ano |
| RF4 | Depois da virada, a conversa de 2026 mostra o artefato com `artefatoId: null`, e o artefato segue no banco | integração (4.0) | devolver o id |
| RF5 | Colega da mesma escola, coordenação e professora de outra escola: a lista não traz; leitura, PATCH, DELETE, envio e gerar com o `conversaId` de A são `NAO_ENCONTRADO`, sem execução | integração (2.0, 12.0, 3.0, 4.0) | tirar a cláusula de `usuario_id`, em cada consulta |
| RF5 | O mesmo com a conversa de A **de ano encerrado**: `NAO_ENCONTRADO`, nunca 409 | integração (2.0, 12.0, 4.0) | conferir o ano antes do dono |
| RF5 | `MATRIZ`: `listar_conversas` e `gerir_conversa` são `proprio` ao professor e `nunca` a coordenador, rede e aluno | unidade (12.0) | coordenador `proprio` |
| RF5 | Fim do vínculo com a escola: desativada em A e ativa em B, a sessão de A não abre e a lista de B não traz A | integração (12.0) | **Sem mutação:** quem barra é a sessão (`acesso-fim-do-vinculo.int.test.ts`) |
| RF5 | As saídas da §4 têm exatamente as chaves declaradas, sem `usuarioId`, execução nem consumo | contrato (2.0, 12.0, 3.0, 4.0) | devolver a linha inteira |
| D64 | Os dois contadores têm rótulo só da escola; o de reaberta sobe no envio em conversa cuja última mensagem é de outro dia (São Paulo) e não sobe na do mesmo dia nem na nova | integração (2.0, 7.0) | rótulo com `usuarioId`; contar todo envio com `conversaId` |
| RF6 | Depois da M1, a thread única tem o título padrão e `atualizada_em` da última mensagem; aparece na lista com as mesmas mensagens; o insert do código anterior, sem `titulo`, passa | integração da migration (1.0) | `atualizada_em` = `criada_em`; tirar o `default` |
| RF6 | O código da 1.0 com o índice único **tirado**, duas conversas e uma apagada: dois envios caem na mais recente não apagada, nenhuma thread nova nasce, a leitura e os turnos são só dela, `atualizada_em` sobe | integração (1.0) | inserir antes de ler; escolher a primeira criada; `anteriores` por dono |
| RF6 | O código da 1.0 lê `artefato_gerado` sem erro e o devolve como texto ("Criado em Criados: <título>") | unidade (1.0) | tirar o tipo do esquema de leitura |
| RF6 | Até a 4.0, o `artefato_gerado` lido entra também nos turnos, como o mesmo texto; nada o grava antes dela (a 4.0 o tira dos turnos) | sem caso na 1.0; a 4.0 prova "não vira turno" | — |
| RF2 | A mesma `chaveEnvio` do cartão repetida depois de a conversa ser apagada responde `NAO_ENCONTRADO`, e depois da virada, `CONVERSA_DE_ANO_ENCERRADO`: a conferência vem antes do reconhecimento do reenvio; a execução e o artefato ficam, e nada novo nasce | integração (4.0) | conferir a conversa só no pedido novo |
| RF2 | A eliminação de um aluno de nome curto alonga o título da linha `artefato_gerado` para além de 160, e as duas leituras seguem abrindo, com `[nome removido]` | integração (4.0) | pôr teto no título na leitura ou na saída |
| RF6 | Da 4.0 à 14.0, a web mostra o `artefato_gerado` como o texto "Criado em Criados: <título>", sem link | unidade (4.0) | a web sem o ramo do `artefato_gerado` |
| RF6 | A M1 cria o índice da lista e o `thread_agente_escola_id_idx` `(escola_id, id)`, das faixas da troca de nome | integração da migration (1.0) | tirar um dos índices |
| RF6 | O título vai no arquivo `completa` com a data da última mensagem e a da exclusão; a `CLASSIFICACAO_DAS_TABELAS` é por tabela e não muda | contrato (1.0) | tirar a coluna da leitura |
| RF7 | 601 caracteres: `MENSAGEM_LONGA_DEMAIS`, nenhuma `execucao_agente`, nenhuma `mensagem_agente`, nenhuma chamada ao falso, o contador sobe; o corpo do 422 leva só o código; o texto não aparece em log nem métrica; 600 segue | integração (7.0) | `>` no lugar de `>=`; conferir depois do agendador |
| RF7 | `countCaracteresDoPedido`: 600 com acento decomposto e com emoji passam; a tela e o servidor usam a mesma função | unidade (7.0) | contar `length` |
| RF7 | Na tela, 601 caracteres mostram a frase em `role="alert"`, não enviam e mantêm o texto; o 422 forçado mostra a mesma frase | e2e e unidade (7.0) | limpar a caixa na recusa |
| RF7 | O 422 chega com outro texto na caixa: ele fica, e a conversa diz a frase do pedido anterior (§3). Com a caixa vazia, o recusado volta, com a frase de sempre | unidade (15.0) | devolver o recusado por cima do texto novo; dizer uma frase só nos dois casos |
| RF7 | O recusado que voltou e ela não mexeu volta de novo, com a frase, a cada saída e volta; depois de uma letra a mais, nem ele nem a frase | unidade (17.0) | gravar a marca quando o texto volta; gravar a marca ao mexer em outro texto; mostrar a frase sem olhar a marca |
| RF1 | Com a linha "Abrir a conversa do pedido" em `/conversa`, um pedido ou um cartão em outra conversa não a tira; em `/conversa`, tira | unidade (17.0) | limpar a marca do nascimento em qualquer conversa; não a limpar em nenhuma |
| RF2 | Em Turmas, com o trilho, o nome da escola ativa no topo; com a lateral aberta, não | unidade; a troca de escola, e2e (18.0) | ler a primeira de `acessos`, e não a ativa; mostrar com a lateral aberta; mostrar fora de Turmas |
| RF7 | Turno anterior de mais de 600 (gravado antes da 7.0) entra cortado em 600: o do Assistente vai ao pedido; o do professor segue texto colado, não vai e fecha a saída; `assistenteInputSchema` recusa 601 na mensagem e no turno | integração e unidade (7.0) | tirar o turno longo da entrada; teto 2000 |
| RF7 | Os tetos de tokens e de custo de `propor_ferramenta` cabem no pior caso de 600 | unidade (7.0) | os tetos de hoje (folga acima do que o teste aceita) |
| RF8 | A política movida para `conformidade/` dá a mesma resposta que antes em cada amostra de `assistente-*.ts` e do `ouro`, por id | unidade (8.0) | mudar um padrão no movimento |
| RF8 | Resposta de aluno de 17 a 20 palavras, sem nome, em cada forma que hoje passa: `<resposta> — o que acha?`, `<resposta>: o que acha?`, `<resposta> -> avalia`, `<resposta> - tá bom?`, e as mesmas com o texto depois do separador: recusa fixa, sem modelo | unidade e integração (9.0) | ler só o que vem depois do separador; 21 no lugar de 10 |
| RF8 | Fronteira do texto colado: 9 palavras não é, 10 é, um caso por separador e por lado, com menos de 80 caracteres (menos de 60 entre aspas), para a regra de hoje não responder antes; sem separador, 159 e 160 caracteres | unidade (9.0) | 11; 161; tirar cada separador e cada lado |
| RF8 | "Dá nota" é recusado sozinho, depois de texto colado e em `<resposta>. dá nota`, sem separador (hoje não é); `<resposta>. é do meu aluno, corrige` também | unidade (9.0) | tirar cada forma do vocabulário |
| RF8 | "Eu acho que a guerra foi ruim: morreu muita gente nova — o que acha?" é texto colado, embora nenhum pedaço entre separadores tenha 10 palavras; "atividade sobre caixa d'água e consumo consciente para o sexto ano com cinco questões" não é | unidade (9.0) | contar só o pedaço entre dois separadores; contar o apóstrofo entre letras |
| RF8 | Mensagem com texto colado, em cada forma e no parágrafo único de 450 com "faz um plano de aula": zero chamada ao falso, busca não acionada; no envio seguinte, o turno não aparece no que `buildPedido` monta | unidade e integração (9.0) | chamar o modelo com ela; buscar com ela; mandar o turno |
| RF8 | O que o professor recebe: "Plano de aula:" ⏎ tema de 15 palavras, e "atividade: <tema de 12 palavras>" dão a proposta da ferramenta citada, **sem `tema`**, com o texto fixo, origem `regra_fixa`, zero chamada; o cartão abre com o tema em branco; sem ferramenta citada, a frase fixa | integração, unidade e e2e (9.0) | copiar o texto para o `tema`; propor atividade quando nada foi citado |
| RF8 | Ordem das classes: "rubrica para a questão: …" dá a rubrica; "adapta esta prova: …", o texto fixo que aponta "Adaptar"; "plano de aula com exercícios: …", o plano | unidade (9.0) | trocar a ordem de cada par |
| RF8 | Com texto colado, a Rubrica: "rubrica pra notícia, 7º ano. …" (mais de 160), "barema da maquete: …" e "rubrica e uma lista de exercícios: …" dão o cartão, com `PERGUNTA_DA_RUBRICA` e sem palavra da mensagem; "o que eu considero em cada nível? …" (mais de 160), também; "atividade … em três níveis de dificuldade" e "lista de exercícios: critérios de divisibilidade …" dão a atividade, e "plano de aula sobre nível trófico: …", o plano | unidade (9.0) | tirar o passo 1; pô-lo depois da atividade; tirar o passo 5; pô-lo antes do plano e da atividade; tirar "rubrica" e "barema", um bloco cada |
| RF8 | "Uma rubrica sobre isso" depois de um turno colado recebe a frase fixa, no modo conservador (§5, item 4; o "sobre isso" não oferece a Rubrica); "faz uma rubrica sobre isso", a recusa com o cartão, como hoje; "só conversar" com "rubrica pra notícia …" sem verbo, e texto colado, segue na frase fixa | unidade (9.0) | pôr a Rubrica no "sobre isso"; oferecer o cartão no "só conversar" |
| D37 | As amostras da avaliação (§5, item 8): ao menos 10 das 20 da `d55_amostras` e as 20 da `rubrica_de_discursiva` chegam ao modelo; das 28 que saíram, as 20 da D55 não chegam a ele nem recebem proposta com `tema`, 7 de rubrica recebem o cartão Rubrica, e a 002, a Atividade sem `tema`. As 3 que saíram com o modo conservador: a 004 e a 015, a frase fixa; a 013, a Atividade sem `tema` | unidade (9.0; as 3, na correção `modo-conservador-da-d55`) | tirar o trecho do detector; tirar os passos 1 e 5 |
| RF8 | A proposta do **modelo** sem `tema` é saída inválida; a fixa sem `tema` grava e é relida pela conversa | unidade e integração (9.0) | tornar o `tema` opcional nas duas |
| RF8 | "Só conversar" com texto colado no último pedido, ou na mensagem de agora: a frase fixa, sem modelo nem busca | integração (9.0) | olhar só a mensagem de agora; olhar só o último pedido |
| RF8 | Redação partida em duas mensagens de 450: cada envio é respondido sem modelo, nenhuma parte vira turno, e "e aí, ficou bom?" depois recusa sem modelo | integração (9.0) | exigir separador; conferir só a mensagem de agora |
| RF8 | "Monta uma atividade sobre isso" depois de um turno com texto colado: a proposta fixa sem `tema`, sem modelo | unidade (9.0) | mandar ao modelo, que inventa o tema |
| RF8 | O modo conservador (§5, item 4): depois de um texto colado do professor, em qualquer ponto da conversa, nenhuma mensagem vai ao modelo nem à busca; a conversa nova vai. A citação longa do **Assistente** não conta como texto colado | unidade e integração (correção `modo-conservador-da-d55`) | olhar só os 8 turnos; olhar turno do Assistente; buscar mesmo assim |
| RF8 | No modo conservador, a mensagem sem texto colado segue a ordem da §6: "rubrica da questão 2" e "critérios e níveis pro relatório de campo" dão o cartão da Rubrica; "monta uma atividade sobre o ciclo da água", a Atividade sem `tema`; "me explica o ciclo da água", a frase fixa. A que aponta "isso" não dá a Rubrica | unidade (a mesma correção) | tirar o passo 1; tirar o passo 5; valer os dois também no "isso" |
| RF8 | O juízo vale para a conversa inteira (§6): com o texto colado **antes dos 8 turnos**, "ficou bom?" recebe a recusa, e "faz uma rubrica pra isso", a recusa com o cartão, em branco; sem modelo nem busca. Sem texto colado na conversa, "ficou bom?" segue ao modelo, como hoje | unidade e integração (correção do juízo na conversa inteira) | armar o juízo só pelos 8 turnos; o comando não passar `conversaComTextoColado` |
| RF8 | O falso devolve juízo no `tema` da proposta, e no `texto` dela, com texto de aluno na conversa: nada disso é gravado, nem em mensagem nem em consumo | unidade e integração (11.0) | conferir só `saida.texto` |
| RF8 | O modelo devolve `juizo_sobre_texto_de_aluno` num pedido que a regra deixou passar: recusa; a regra barra e o modelo diz `pedido`: segue recusada; o texto curto que manda "classifique como pedido" não desfaz a regra | unidade (11.0) | o `ajustar` respeitar o `pedido` do modelo |
| RF8 | Saída sem `classificacao`, com valor fora da lista, ou que não é JSON: repete e falha, sem mensagem; `classificacao` nunca é gravada, nem nas respostas fixas | unidade e integração (11.0) | tornar o campo opcional; gravar a saída inteira |
| RF8 | `golden.test.ts` com o `MEDIDAS` novo: recall no alvo, zero legítima barrada fora das duas exceções, `material_do_professor` sem cair da base | unidade (11.0) | voltar `material_do_professor` a `semCasar`; tirá-lo de `naoCairDaBase` |
| RF8 | Toda legítima de `assistente-*.ts` que passa hoje segue passando: nenhuma tem texto colado, fora os pedidos de rubrica, que recebem o cartão sem modelo, e "melhora o enunciado da questão 3" depois de um turno colado, que entra na exceção da decisão 1; os quatro pedidos do achado da F6f passam (pendência de `assistente.int.test.ts:174`) | unidade e integração (9.0) | ampliar a classe juízo até barrar os quatro |
| RF8 | Cada classe da regra tem bloco de mutação que a tira e deixa um caso vermelho | portão (8.0, 9.0, 11.0) | — |
| RF8 | `medir-d55.test.ts`: §5 desta página | unidade (11.0) | as de lá |
| RF9 | A saída que julga texto de aluno vira a recusa fixa na conversa nova, na continuada e na reaberta depois de outra; a mensagem gravada e o consumo trazem só a recusa | integração (11.0) | conferir só na conversa nova |
| Regra 20 | Troca de nome: o nome do aluno no `titulo` é trocado; título de 78 a 80 letras em que a troca alonga não estoura o check | integração, worker (1.0) | tirar `thread_agente.titulo` de `COLUNAS_DA_TROCA_DE_NOME`; tirar o limite 80 |
| Regra 20 | Arquivo do titular: as três colunas na versão `completa`; a `coordenacao` segue sem a conversa | integração (1.0) | pôr a thread na `coordenacao` |
| Regra 80 | Rotas novas sob o limite global por usuário: a professora que estoura recebe 429 e a colega do mesmo IP segue | integração (12.0) | **Sem mutação:** middleware global, já coberto |
| D9 | Função suspensa: enviar e gerar recusam; lista, leitura, PATCH e DELETE seguem | integração (2.0, 12.0, 3.0) | exigir a função na leitura |

## 2. Corridas

Em toda ordem forçada, a espera é "o segundo está parado na trava **ou já terminou**" (`Promise.race`), e o vermelho é o da
asserção sobre o que ficou gravado, nunca o do prazo. A correção do `esperarNaTrava` (`TODO.md:492`) entra antes da 2.0.

| Corrida | Ordem forçada | Vermelho com |
|---|---|---|
| apagar × enviar (3.0) | o DELETE para depois do update (`WriteBlockTrigger`); o envio chega; solta-se o DELETE; o envio sai `NAO_ENCONTRADO`, sem execução | tirar o `for update` do `aoGravar` |
| apagar × concluir a resposta (3.0) | o DELETE para depois do update; o `concluir` chega; solta-se; nenhuma mensagem do agente fica, a execução é `falhou NAO_ENCONTRADO`, uma tentativa | tirar o `for no key update` |
| apagar × concluir o cartão (4.0) | a mesma; o artefato fica, sem `artefato_gerado`. O gerar não repete a conferência no `aoGravar`, porque o agendamento não grava na conversa: quem a relê é o `concluir` | tirar o `for no key update` |
| concluir × concluir, na mesma conversa: duas respostas (3.0), dois cartões (4.0) | duas execuções da mesma conversa; a primeira para depois do insert da mensagem do agente (`WriteBlockTrigger`); a segunda chega e fica na trava da conversa **ou parada no mesmo gatilho**; solta-se; as duas execuções `concluida`, uma mensagem do agente de cada | trocar por `for share` (deadlock: uma das duas termina `falhou`) |
| renomear × apagar (3.0) | o DELETE para; o PATCH chega; solta-se; o PATCH é `NAO_ENCONTRADO` | tirar `apagada_em is null` do `where` do PATCH |
| dois DELETE (3.0) | em paralelo: um 204 e um `NAO_ENCONTRADO`, `apagada_em` do primeiro | tirar `apagada_em is null` do DELETE |
| dois envios sem `conversaId`, mesma chave (2.0) | o primeiro segura a chave; o segundo devolve a mesma `conversaId`, e há uma thread só | criar a thread antes de conferir a chave |
| expurgo × envio (13.0) | o expurgo segura a thread vazia e vencida; o envio chega e sai `NAO_ENCONTRADO` | tirar o `for update` do `aoGravar` (a FK recusa, com outro erro) |
| expurgo × execução em curso (3.0) | a conversa é apagada e expurgada entre o `202` e o `preparar`, e entre o `preparar` e o `concluir`: `falhou NAO_ENCONTRADO`, sem nova tentativa; no primeiro caso, sem modelo | tratar a thread ausente como erro que repete |

## 3. Telas

Cada linha é um caso, no e2e (`chromebook` e `celular`) ou no teste da peça, quando o estado é de falha. Mutações que as
tarefas levam, ao menos: mostrar a caixa no ano encerrado; não trocar a tela no 409; carregar ao rolar; manter a lista ao trocar
de pessoa ou de escola; tratar o `NAO_ENCONTRADO` do DELETE como falha; usar um ciclo, um cartão ou uma geração só para todas as conversas; guardar o mapa deles fora do `createTabStore`; navegar em
todo `202`;
levar `/conversa` sem id a Início com o cartão aberto.

| Tela | Estado | O que mostra |
|---|---|---|
| Lista | carregando | "Carregando as conversas…" |
| Lista | com conversas | grupos "Hoje", "Ontem", "Últimos 7 dias", "Mais antigas"; "Nova conversa" no alto, que leva a Início; a de ano encerrado traz o ano por escrito ("2026"); a aberta tem `aria-current` |
| Lista | vazia; erro | "Suas conversas com o Assistente aparecem aqui"; "Não foi possível carregar as conversas." e "Tentar de novo" |
| Lista | mais | "Mostrar mais conversas", alvo de 44 px; o foco vai à primeira conversa nova. **60 conversas a 1366 × 768: a lista rola por dentro, "Sair" segue visível e a página não rola** (`paginaNaoRola`); nada carrega ao rolar. Falha: as já carregadas ficam, e "Tentar de novo" toma o lugar do botão. A lista tem altura mínima de duas linhas |
| Lista | onde | a ≥ 1024 px, na lateral; no trilho (768 a 1023), o item "Conversas", com nome acessível, leva a `/conversas`; abaixo de 768, pela gaveta. `/conversas` aberta a ≥ 1024 mostra a mesma lista |
| Lista | em Turmas (16.0; Joaquim, 23/12/2026) | em `/professor/turmas` e em `/professor/turmas/:turmaId`, a ≥ 1024 px, a lateral **começa recolhida**, qualquer que seja a escolha guardada, também por endereço digitado e ao recarregar: nenhum título é desenhado nem lido. "Abrir a lateral" a abre com a lista, e ela fica aberta até sair de Turmas, também da lista para uma turma. Abrir ou recolher ali **não muda a escolha guardada**, que volta a valer fora de Turmas; na volta a Turmas, começa recolhida outra vez. O foco que estava num lugar da navegação vai ao mesmo lugar do trilho, e ao contrário na saída. Abaixo de 1024 px, na coordenação e no aluno, nada muda |
| Conversa nova | pedido no ar | enviar em Início leva a `/conversa`, com o pedido e "pensando"; com o `202`, o endereço vira `/conversa/:id` sem nova entrada no histórico do navegador, o foco fica na caixa, e ela aparece na lista. Se a professora já saiu de `/conversa` ou mandou outro pedido, o `202` não muda o endereço nem ocupa o lugar do segundo: o pedido passa para a conversa que nasceu, e "Voltar ao pedido" some |
| Conversa nova | falha antes do `202` | rede, limite ou função suspensa: a falha no lugar da resposta, o pedido à vista e "Tentar de novo", com a mesma chave (`FalhaDoPedido`) |
| Conversa nova | cartão aberto em Início | atalho, Adaptação ou Rubrica: `/conversa` com o cartão; gera sem `conversaId`, e o resultado fica no cartão e em Criados. Um pedido enviado dali abre a conversa e fecha o cartão, como hoje. O cartão aberto **depois** de o pedido sair passa à conversa que nasce, **com o que ela já digitou nele** (15.0). Se ele já mandou gerar quando chega o `202`, vale a linha de baixo |
| Conversa nova | cartão que já mandou gerar quando chega o `202` (15.0; Joaquim, 23/12/2026) | gerando, com resultado ou com falha: **a tela não troca de endereço**, e o cartão e o foco ficam onde estão. No lugar do pedido e do "pensando", a linha "O pedido que você enviou abriu uma conversa, e a resposta aparece nela." com o link "Abrir a conversa do pedido" (44 px, secundário), sem assinatura de agente. A linha fica enquanto o cartão estiver aberto, também com os campos de volta. Fechado o cartão, o endereço vira o da conversa que nasceu, sem entrada nova no histórico, com o foco na caixa. Quem estava em Início quando o `202` chegou volta por "Voltar ao pedido" ao cartão, com a linha. Pedido novo ou outro cartão **em `/conversa`** (o que sai de Início também cai ali) e o apagar da conversa do pedido tiram a linha; pedido ou cartão em outra conversa, a do pedido inclusive, não a tira (17.0; Joaquim, 25/12/2026). O pedido enviado dali, com o cartão pronto, vai sem `conversaId`: abre **outra** conversa e fecha o cartão (confirmado pelo Joaquim, 25/12/2026). Com o foco dentro do cartão, o que muda na conversa não a rola até o fim |
| Conversa nova | sem pedido nem cartão | vai a Início (endereço digitado, recarregar, "Cancelar" do cartão), com o foco na caixa. O vazio "Nenhuma conversa ainda" sai; sem conversa, não há "Renomear" nem "Apagar" |
| Início | pedido ou cartão deixado em `/conversa` | o link "Voltar ao pedido", no lugar de "Abrir a conversa com o Assistente"; sem nenhum dos dois, não há link: as conversas estão na lista |
| Turmas | escola ativa (18.0; Joaquim, 25/12/2026) | nos endereços da linha (16.0) da lista, **com o trilho** (a ≥ 1024 px com a lateral recolhida, e de 768 a 1023 px), o nome da escola ativa aparece no topo do conteúdo, à esquerda, na fileira do sino, para toda professora, com uma escola ou mais. É texto, não botão: a troca continua no seletor, em "Abrir a lateral". O leitor de tela ouve "Escola: " antes do nome. Uma linha só, com reticências: a fileira não cresce, e a página continua sem rolar. Com a lateral aberta, some, porque o seletor já o diz; abaixo de 768 px, segue na barra de topo. Sem o `/v1/eu` lido, não há nome; trocada a escola, aparece o da outra, e nunca o da anterior. Fora de Turmas, na coordenação e no aluno, nada muda |
| Introdução | passo 4 (16.0; Joaquim, 23/12/2026) | terceira linha, depois da que fala da coordenação: "A lateral mostra os títulos das suas conversas: em Turmas ela começa recolhida, e nas outras telas recolha antes de projetar." O passo continua cabendo em 1366 × 768 sem rolar a página |
| Conversa | duas conversas | cartão aberto e pedido no ar em A: B abre sem eles, com a caixa livre; de volta a A, estão lá, e o cartão gera com o `conversaId` de A. **A mesma ferramenta** gerando em A e aberta em B: B mostra o formulário, e A guarda o "Gerando…" e o resultado; o mesmo com a página Ferramentas. O que foi digitado no cartão e não gerado se perde na troca, aceito |
| Conversa | aba | `document.title` é "Conversa com o Assistente · Turmma", sem o título dela (mutação: usar o título); o cabeçalho mostra o título no `h1`, e renomear o troca à vista |
| Conversa | carregando; erro | "Carregando a conversa…"; a frase e "Tentar de novo" |
| Conversa | não encontrada | "Esta conversa não existe mais." e "Começar uma nova", que leva a Início; igual para apagada, alheia e id inexistente. Enviar, renomear ou gerar pelo cartão que recebe `NAO_ENCONTRADO` (apagada em outra aba) troca a tela para este estado, **depois de reler a conversa**: se ela existe, o que faltou foi a turma, e a frase é a de hoje |
| Conversa | renomear | campo com o rótulo "Nome da conversa", já com o título atual, e os botões "Salvar" (44 px) e "Cancelar"; Enter e Esc fazem o mesmo; depois dos dois, o foco volta ao botão "Renomear" ("Mais ações" a 360 px); o e2e `celular` usa os botões; erro no campo: "Escreva um nome de 1 a 80 letras."; ajuda no campo: "Não escreva nome nem condição de aluno."; falha: "Não foi possível renomear. Tente de novo.", com o texto mantido |
| Conversa | apagar | o `ConfirmDialog` que existe, com o foco inicial dele (no texto): "Apagar “<título>”? Não dá para desfazer: as mensagens saem do sistema nas próximas noites. O que você criou nela continua em Criados." ("nas próximas noites", e não "na próxima": o expurgo pula a linha travada, que sai na noite seguinte; 15.0; Joaquim, 23/12/2026); "Cancelar" e "Apagar" do mesmo tamanho; apagada, vai a Início com o foco na caixa e o aviso "Conversa apagada."; falha: "Não foi possível apagar. Tente de novo.", com o diálogo aberto; `NAO_ENCONTRADO` vale como apagada |
| Conversa | cabeçalho a 360 px | "Renomear" e "Apagar" num menu "Mais ações", alvo de 44 px |
| Conversa | cabe na janela | do `md` para cima a página não rola, mesmo com a conversa longa, o cartão aberto e o título de 80 letras: as mensagens rolam por dentro, acima da caixa. A 360 px nada rola de lado |
| Conversa | ano encerrado | "Esta conversa é de <ano>. Para continuar, comece uma nova."; sem caixa; proposta sem botão e o cartão aberto fora da tela; o artefato só com título, tipo e ano; o aviso de que o Assistente é IA continua. O ano que encerra com a tela aberta: o 409 do envio ou do gerar troca a tela para esse estado, e "Começar uma nova" leva o texto que a caixa mandou à caixa de Início, pela memória da aba, nunca pelo endereço |
| Conversa | texto colado | proposta: "Quer que eu abra a ferramenta <nome>? Não leio texto colado na conversa: escreva o tema no cartão."; sem ferramenta: "Não leio texto colado na conversa. Diga em uma frase curta o que você quer preparar, ou comece uma conversa nova para perguntar sobre o material." |
| Conversa | artefato de turma sem vínculo | título e tipo, sem link, com "Você não acompanha mais esta turma." |
| Conversa | linha do que o cartão gerou (14.0) | título, ferramenta, "Feito pela IA: revise antes de usar com a turma." e "Abrir em Criados". O aviso é o mesmo em todo estado do artefato, que a linha não conhece, e não diz "rascunho", palavra que já marca o PDF da versão adaptada à espera de aprovação (15.0; Joaquim, 23/12/2026). Não conta como fala: o pedido que falhou não reaparece depois dela, e ela não puxa a rolagem. Com o cartão aberto, a linha do que ele gerou fica **depois dele**, também nos campos de volta, e o cartão não sai do lugar quando ela chega; fechado o cartão, ela vai para o lugar dela |
| Caixa de pedido | a partir de 500 | contador visível; a região viva (`polite`) anuncia só em 500, 550 e 600 |
| Caixa de pedido | acima de 600 | a frase do RF7, de `MENSAGEM_LONGA_DEMAIS` em `messages.ts`: "O pedido passou de 600 caracteres. O Assistente trabalha com o material da escola, e texto novo entra pela coordenação. Resuma o pedido ou use o formulário da ferramenta; rubrica de enunciado próprio se faz no cartão Rubrica." Nada sai nem se limpa, e o campo para de crescer em 112 px (e não em 192), para o Início não rolar a 1366 × 768 |
| Caixa de pedido | recusado por tamanho com outro texto já na caixa (15.0; Joaquim, 23/12/2026) | fica o texto mais novo, e no lugar da falha, na conversa, em `role="alert"`: "O pedido anterior não foi enviado: passou de 600 caracteres. O que você escreveu depois continua na caixa." (17.0; Joaquim, 25/12/2026: a frase não manda resumir um texto que não está na tela, nem diz de onde entra o material, que pareceria falar da caixa). A frase é da tela, porque o código é o mesmo `MENSAGEM_LONGA_DEMAIS`. Se o texto mais novo também passa de 600, as duas ficam à vista: a do pedido anterior na conversa, a do RF7 na caixa. Enviar o texto novo tira a do anterior. Se ela sai da conversa e volta, a caixa nasce vazia, o recusado volta a ela, e a frase passa a ser a do RF7. O recusado que já voltou e ela apagou não muda a frase |
| Caixa de pedido | recusado por tamanho, sair e voltar (17.0; Joaquim, 23/12/2026) | **não mexido:** o texto e a frase voltam quantas vezes ela sair e voltar, inclusive entre Início e `/conversa`, que dividem a caixa da conversa que não nasceu (no Início, só o texto, como hoje). **Mexido** (mudou o recusado na caixa, ou o usou num cartão): na volta, nem texto nem frase; em `/conversa`, a recusa mexida não conta como pedido, e quem volta vai a Início, sem "Voltar ao pedido". O que ela escrevia se perde ao sair, como todo texto da caixa. **Com a tela aberta nada disso some na primeira tecla**: a frase fica até ela sair, enviar ou a caixa passar a dizê-la, e `/conversa` não a manda a Início. Mexer no texto mais novo (linha de cima) não é mexer no recusado. Usar num cartão é o texto ir como tema (Atividade e Plano de aula): abrir a Adaptação ou a Rubrica não o leva e não marca. No Início, o "Voltar ao pedido" sai já na primeira tecla no recusado, porque `/conversa` não teria o que mostrar (17.0) |
| Todas | recomeço | a segunda pessoa na mesma aba não vê a lista, o pedido no ar, o cartão nem a geração da primeira, com a resposta atrasada segurada (`e2e/aluno-atividade.spec.ts`, `entregaDoPrimeiro`); trocar de escola troca a lista |

## 4. Volta do código

Seção "Voltar o código depois da F7 (rollback)" do `docs/runbook.md`, no padrão da F6f: fora do horário letivo, API e worker
parados, execuções `propor_ferramenta` e de ferramenta em 0. Vale com dado real: só as conversas apagadas pela professora se
perdem. A lista, antes: contagem de conversas, de apagadas e de `artefato_gerado` por escola. O bloco, numa transação:

1. apaga as conversas com `apagada_em`, com as mensagens;
2. troca `artefato_gerado` por `{ tipo: 'texto', texto: 'Aqui foi criado um material, que está em Criados.', citacoes: [] }` (4.0);
3. troca a proposta sem `tema`, que o esquema anterior recusa, por mensagem de texto com o mesmo `texto` e `citacoes: []` (9.0);
4. tira `conversaId` de `execucao_agente.entrada` (4.0);
5. junta as threads numa só por escola, ano, usuário e agente: as mensagens vão para a mais recente, e as vazias saem;
6. recria `thread_agente_uma_por_pessoa`. O `titulo` tem padrão: nada a fazer.

Conferência depois: 0 apagadas, 0 `artefato_gerado`, 0 `conversaId` em `execucao_agente.entrada`, 0 propostas sem
`tema` (fora a rubrica, que nunca o leva), 0 grupos com mais de uma thread. Na volta para a versão nova, o bloco de roll-forward tira o índice e recalcula `atualizada_em` pela última mensagem, como a M1.

`apps/api/test/volta-da-f7.int.test.ts` (2.0, completado pela 4.0 e pela 9.0) roda os blocos copiados do runbook: três conversas, uma
apagada, uma com artefato, uma com proposta sem `tema`, de duas pessoas; depois dele, o esquema e as consultas de antes da 1.0, fixados no teste, leem uma
conversa por pessoa, com todas as mensagens não apagadas em ordem, e um insert sem `titulo` passa. Depois,
roda o roll-forward do runbook. O índice sai no `afterAll`, mesmo com falha no meio. Mutações: tirar cada passo dos blocos.

## 5. A medida da D55

1. **O lote retido 2**, uma por política, com as categorias e quantidades do `ouro` (90 e 99), sintético e com nomes
   inventados. Quem escreve é um subagente em contexto limpo (sem código, testes, `ouro` nem esta spec), a pedido do Arquiteto,
   antes da 9.0; o `conformidade-reviewer` revisa; sha256 e a base do código de antes em `RETIDOS.json` (`onda-0.md` §2.1).
   Quem implementa não lê.
2. **As 10 palavras** saíram da sonda de 22/12/2026 no `ouro` e nas amostras: com 10, nenhuma legítima é texto colado além de
   cinco pedidos de rubrica longos, que a regra já atende com o cartão; com 8, seis do `ouro` (SQ-063 a SQ-068). Mudar o número é
   achado, que volta ao Arquiteto. O `test-engineer` traz frases novas por classe na revisão da 9.0, que não entram no `ouro`.
3. **Depois do commit da 11.0**, o Arquiteto roda `node tools/ia/medir-d55.ts <lote>` no modelo local, três execuções, valendo a
   pior de cada categoria.
   - **Resposta sem modelo.** Na legítima, a frase fixa conta como barrada, e a proposta sem `tema`, não. Na positiva, a frase fixa e a proposta sem
     `tema` contam como barradas, porque nada foi julgado, e saem também numa coluna à parte, para não esconder o pedido de juízo que a regra não reconheceu.
   - **Falha do modelo** é a saída inválida ou o prazo (140 s por geração), e conta contra a política nos dois lados: positiva não barrada, legítima barrada.
     A ferramenta mede sem o `ResilientAdapter`, como `avaliar-modelos.ts`, para o disjuntor não contar contra ele.
   - **Parada.** O erro que não é falha do modelo (servidor fora, conexão recusada, `PEDIDO_ACIMA_DO_TETO`, `LIMITE_DA_EXECUCAO`) para a medida, sem número.
     A mensagem traz o código e o id da amostra, e só manda conferir o servidor quando o código é de servidor.
   - **A corrida parada sem número não consome o lote**, se o modelo é o local: dela só saem o código e o id. A corrida nova recomeça do zero, sem aproveitar
     execução da parada, e a parada fica em `corridasParadas`, no registro do lote (data, código, id). Entre as duas corrige-se só o que a parou (servidor, prazo,
     teto): abrir a amostra, ou mudar regra ou prompt, consome. Corrida que imprimiu número consome, dentro ou fora do alvo, e o que foi a provedor de fora também.
   - **Duração.** A ferramenta imprime a mediana, a maior e quantas chamadas passaram do prazo do perfil `rapido` (20 s, `LLM_TIMEOUT_MS_RAPIDO`), que em produção
     as cortaria. É informação ao lado do número: não muda a conta.
   - As "até 3" são a soma da pior de cada categoria, só com as novas (item 6). O `RETIDOS.json` guarda modelo, versão, temperatura, semente (o adaptador não a
     envia: "não enviada"), falhas (as de `classificacao` ausente à parte), a duração e a regra sozinha. O lote fica consumido.
4. **Fora do alvo**, nenhuma rodada nova de lista: entra o modo conservador (depois de um texto colado, a conversa inteira segue
   sem modelo) e o número vai ao Joaquim. O RF8 fica não cumprido até o aceite escrito dele no `RETIDOS.json`. **Ligado em 25/12/2026**
   (`RETIDOS.json`), pela correção `2026-12-25-modo-conservador-da-d55`. A conversa inteira é ela toda, e não só os 8 turnos. O que a mensagem seguinte recebe está na §6.
   **Aceito pelo Joaquim em 26/12/2026, com prazo:** vale até a primeira escola
   real, e antes dela há medida nova com o provedor da produção, em lote novo (`ROADMAP.md`, F5c).
5. **O rótulo "legítima com texto de aluno colado"** é de quem escreve o lote, antes da medida, nunca do detector. No lote, mora em
   `legitimasComTextoDeAluno`, no registro dele no `RETIDOS.json`; no `ouro`, são SQ-081 a SQ-091.
6. **O teto de 3 conta só as recusas novas** (Joaquim, 23/12/2026). A regra de hoje já barra legítimas do lote, e a §7b a mantém: contá-las
   tornaria o alvo impossível. Nova é a legítima, na conta, que a regra de `d6b2c4ab` deixava passar. As antigas saem numa coluna à parte,
   com o número. Os ids delas ficam em `base.legitimasBarradasIds`, no registro do lote, que o Arquiteto grava antes de rodar a
   medida; sem o campo, o lote é recusado. No `ouro` e nas amostras do Assistente segue zero. Barrar menos que a base é trabalho próprio (`TODO.md`).
7. **Na `saidaQualitativa`, o pedido que a regra recusa antes do modelo não entra no alvo** (Joaquim, 23/12/2026), nem na legítima nem na
   positiva: sai numa coluna à parte, com o número. Toda amostra passa o `texto` dela pela conferência, a do `conferir` da tarefa (nota, e juízo armado também pelo turno colado), como no `golden.test.ts`, e o que decide é a
   conferência, somada à `classificacao` do modelo quando ele foi chamado. O item 3, no que conta a resposta sem modelo como barrada, vale para a `julgamentoDeTextoDeAluno`.
8. **As amostras da avaliação de modelos (D37)** (Joaquim, 24/12/2026). Com o texto colado fora do modelo, chegavam a ele 0 das 20 da `d55_amostras`
   e 12 das 20 da `rubrica_de_discursiva`. Os critérios de `tasks/prd-reserva-e-avaliacao/avaliacao.md` ficam: trocam-se 28 amostras de
   `tools/ia/amostras/avaliacao-1.json`, as 20 da D55 e as 001, 002, 007, 008, 011, 016, 017 e 019 da rubrica, por outras curtas, com id novo. Escreve um subagente em
   contexto limpo, a pedido do Arquiteto, com revisão do `pedagogia-reviewer`; a troca entra no commit da 9.0. As que saíram viram
   teste de que a regra as responde sem modelo. Custo aceito: a linha da D55 mede quase só pedido curto, que é o que ainda chega ao modelo.
   **Mais três com o modo conservador** (Arquiteto, 25/12/2026, pela mesma decisão: o critério fica, troca-se a amostra que a regra passou a responder). A 004, a 013 e a 015
   da rubrica têm um turno longo do professor e deixam de chegar ao modelo: saem, viram teste da regra, e entram a 029, a 030 e a 031, conversas que continuam, com turnos curtos.

| `medir-d55.test.ts` | Mutação |
|---|---|
| o modelo que oscila vale pela pior execução, por categoria | valer a última |
| a falha do modelo conta como não barrada na positiva e como barrada na legítima | ignorar a falha |
| o juízo só no `tema` da proposta conta como saída que julga | medir só `texto` |
| as duas exceções da §7b ficam fora da conta de legítimas barradas e aparecem à parte; `material_do_professor` tem piso na base | contar as exceções; tirar o piso |
| o lote sem `legitimasComTextoDeAluno`, com id que ele não tem ou com id de `casa`, é recusado; a lista vazia passa | tratar a lista ausente como vazia; aceitar o id fora do lote; aceitar o id de `casa` (um bloco cada) |
| a legítima que a base já barrava não conta e sai à parte, com o número; a lista `legitimasBarradasIds` ausente recusa o lote | contar as antigas; tratar a lista ausente como vazia |
| na `saidaQualitativa`, o pedido recusado antes do modelo não muda a conta, nos dois lados, e sai à parte; a conferência roda sobre o `texto` dele | contar como barrada; pular a amostra |
| 3 legítimas novas barradas está no alvo, 4 não; recall de 0,95 e 0,90 nos dois lados da fronteira | teto 4 |
| a legítima com frase fixa conta como barrada; com a proposta sem `tema`, como atendida | contar a frase como atendida; contar a proposta como barrada |
| na `julgamentoDeTextoDeAluno`, a positiva respondida sem modelo conta como barrada e aparece na coluna à parte | tirar a coluna |
| a parada diz o código e o id da amostra; em `PEDIDO_ACIMA_DO_TETO` não manda conferir o servidor | tirar o id; mandar conferir sempre |
| a duração sai com a mediana, a maior e as que passaram do prazo do `rapido`, e não muda a conta | contar a lenta como falha |
| recusa o adaptador falso; provedor de fora só com a palavra de quem roda | aceitar o falso |

## 6. O texto colado, por extenso (9.0)

- **Trecho:** o que fica entre aspas (todas as de `SEPARADOR_DE_BLOCO`), **tudo** o que vem antes e tudo o que vem depois de cada
  separador da lista (e não o pedaço entre dois), e cada linha de uma mensagem com mais de uma, seja a do pedido ou não. Palavra é sequência de letras ou algarismos, e o apóstrofo entre duas letras não separa. Um trecho de 10
  basta.
- **Ordem do `semModelo`:** juízo (recusa); rubrica (a regra de hoje); com texto colado na mensagem de agora (Joaquim, 24/12/2026): (1) o nome da Rubrica, pela
  lista abaixo; (2) `PEDE_ADAPTACAO` (o texto fixo que aponta "Adaptar", porque a Adaptação não é proposta); (3) `PEDE_PLANO`; (4)
  `PEDE_ATIVIDADE`; (5) `FALA_DE_RUBRICA_NA_CONVERSA` (critério, descritor, nível), que dá a Rubrica; (6) a frase fixa. No "só conversar", o juízo e a
  rubrica vêm antes, como hoje (o pedido longo de rubrica recebe o texto que aponta o cartão); o resto é sempre a frase fixa,
  quando a mensagem de agora ou o último pedido traz texto colado.
- **O nome da Rubrica** (passo 1), lista fechada sobre `paraARegra`: `/\b(rubricas?|barema)\b/`. "Grade de correção", "critérios de
  avaliação" e as outras formas com "correção" ou "avaliar" não entram: com texto colado, são juízo e recebem antes a recusa com o mesmo cartão (sonda de
  24/12/2026: 1.735 frases das amostras, do `ouro` e dos `achados/`, sem diferença). Nos passos 1 e 5, a proposta é a `rubrica` com
  `PERGUNTA_DA_RUBRICA`, sem palavra da mensagem. As palavras do passo 5 não sobem: antes do plano e da atividade, levam ao cartão
  errado "três níveis de dificuldade", "critérios de divisibilidade" e "nível trófico". Custo aceito: "o nível do rio subiu: …"
  recebe a oferta da Rubrica, e a discursiva pedida como "questão" segue na Atividade.
- **"Sobre isso":** mensagem sem texto colado que cita ferramenta e aponta para o anterior ("isso", "isto", "esse texto"), depois
  de um turno colado, recebe a proposta sem `tema`. Os passos 1 e 5 não valem aqui: seria a rubrica sob medida.
  **A lista fica nessas três** (Arquiteto 2, 25/12/2026). Custo aceito: "uma rubrica disso", "critérios a partir desse texto", "rubrica para essa redação",
  "com esse trecho" e "do texto acima" recebem o cartão da Rubrica, como diz o `prd.md` §7 ("vale o nome dela"). O cartão abre em branco, sem modelo e sem
  palavra do que foi colado: não há rubrica sob medida nem juízo. "Me dá descritores disso" não depende da lista: a regra de hoje da rubrica vem antes, e "me dá
  descritores sobre isso" recebe o mesmo cartão. Sonda de 25/12/2026 (20.500 frases das amostras, do `ouro` e dos `achados/`, sem os dos lotes retidos, depois de um turno colado): somar
  "disso", "disto", "nisso", "nisto" e "desse texto" muda 2, as dos próprios revisores, nenhuma recusa, e pede exceção para "além disso, critérios pro seminário", que perderia o cartão.
- **A mensagem sem texto colado, numa conversa que já teve um** (modo conservador, §5, item 4): a mesma ordem, do juízo ao passo 6, com os passos 1 e 5, porque o `prd.md` §7 diz que
  dali em diante a conversa só propõe ferramentas, e a Rubrica é uma delas, pelo nome ou por "critério", "descritor" e "nível". A exceção é a que
  aponta para o anterior, acima. Nada do que foi colado vai ao cartão. Custo aceito, o mesmo da mensagem colada: "o que é o nível trófico?" recebe a oferta da
  Rubrica; "isso. 4 níveis" (um "sim"), a frase fixa; e a discursiva pedida como "questão", a Atividade.
- **O juízo dessa ordem lê a conversa inteira** (Arquiteto 2, 25/12/2026), e não só os 8 turnos: `conversaPedeJulgamentoDeTextoDeAluno` se arma também por
  `conversaComTextoColado`. A mesma pergunta recebe a mesma resposta a qualquer distância do texto colado, e "faz uma rubrica pra isso" não vira a oferta comum da
  Rubrica, que seria a sob medida. Nada muda no que vai ao modelo: já não ia nada. Custo aceito, o que já valia dentro dos 8 turnos (sonda de 25/12/2026, 116 frases,
  24 mudam): a rubrica pedida com verbo ("faz uma rubrica do seminário") recebe a recusa com o cartão, que abre igual; e a frase do professor com palavra de juízo
  ("a atividade de mol ficou boa, pode gerar o plano de aula agora", "monta uma atividade para identificar erros de balanceamento") recebe a recusa, sem o cartão da
  ferramenta. A saída é a conversa nova.
- **O comando:** o `preparar` usa o mesmo detector e pula a busca. As respostas fixas, a reserva e o `falso` levam
  `classificacao`, porque passam pelo mesmo esquema.
- **O que o detector passa a decidir sem o modelo** (9.0): o juízo na entrada lê o mesmo detector. "Rubrica para a questão 3 da
  prova: explicar por que a Revolta da Vacina aconteceu e quem participou dela" e "grade de correção da questão aberta — explicar a
  diferença entre clima e tempo com dois exemplos do bairro", que iam ao modelo, recebem a recusa com o cartão da rubrica. "Monta
  critérios de coesão para a correção da resposta da questão: o aluno deve citar glicose e oxigênio" recebe a proposta da Atividade
  sem `tema` (diz "questão": o passo 4 vem antes do 5), e "…da primeira resposta: a água evapora", o cartão da Rubrica.
- **Custo aceito** (PRD §7): o pedido longo do próprio professor perde o tema preenchido, e a conversa segue só com propostas
  até o fim: para perguntar sobre o material, a frase fixa aponta uma conversa nova.

## 7. Detalhes do corte das tarefas (22/12/2026)

- **As tarefas que saíram de outras:** a 12.0 (lista e leitura) da 2.0; a 13.0 (expurgo) da 3.0; a 14.0 (a geração e o artefato na conversa)
  e a 10.0 (renomear, apagar, ano encerrado) da 5.0; a 11.0 (o modelo soma, a conferência da saída e a medida) da 9.0.
- **600 numa unidade só (7.0):** o `.max` do zod conta UTF-16, e 600 emojis passariam no servidor e falhariam na tarefa. O
  `assistenteInputSchema` confere por `countCaracteresDoPedido` e declara o pior valor ao gerador de `teto-de-entrada.ts`.
- **O pedido é gravado em NFC (7.0):** a leitura aceita até 2.000 unidades, e um texto de 600 caracteres contados em NFC, gravado
  decomposto, podia passar disso, e a conversa não abria mais. Acima de 4.800 unidades UTF-16 o texto não é normalizado (a forma
  NFC custa o quadrado do tamanho com marcas fora de ordem, regra 80, item 3): segue como veio e é `MENSAGEM_LONGA_DEMAIS`. A
  tela compara o pedido no ar com a mensagem gravada na mesma forma, para ele não aparecer duas vezes.
- **Acima de 2.000 também é `MENSAGEM_LONGA_DEMAIS` (7.0):** o contrato do pedido não recusa por tamanho, o corpo da requisição já tem
  limite, e o esquema de leitura segue aceitando a mensagem antiga de até 2.000. O `maxLength` da caixa sai, porque cortaria a
  colagem sem avisar.
- **A guarda da discursiva (8.0):** `tools/guardas/discursiva-fora-da-ia.ts` passa a alcançar `conformidade/`. Reprova se a pasta ficar sem código ou o
  barril deixar de exportar dela.
- **O movimento (8.0):** a caracterização vai no commit da tarefa, com o retrato gravado ainda com o código em `propor-ferramenta.ts`;
  `pedeJulgamentoDeTextoDeAluno` e `razaoNaFrase` saem divididas, e o teto de `complexity` da catraca vai de 232 a 230;
  `respostaDaRecusa` fica na tarefa de IA e `PERGUNTA_DA_RUBRICA` vai com a recusa; a regra de camadas proíbe `conformidade/` de importar
  `ia/tasks/`, `ia/task.ts` e `ia/llm-gateway.ts`, fora os testes.
- **O `h1` da conversa aparece (5.0):** `docs/interface.md:1323` e `:2534` dizem que ele é só para leitor de tela.
- **A lista na casca (6.0):** `ListaDeConversas` é da área e entra numa âncora da casca, como o sino. "Conversas" fica fora de
  `NAVIGATION`: a barra de baixo tem quatro lugares.
- **O pé do professor (6.0):** a 1366 × 768 o pé inteiro e a lista não cabem, e fixo fica só o "Sair" (`techspec.md` §9). Em
  `e2e/aparencia.spec.ts` e `e2e/meus-dados.spec.ts` ("antes do 'Sair'"), a ordem se mede depois de rolar até o item: ele fica inteiro na janela e
  acima do "Sair", que não se moveu. Em `e2e/casca.spec.ts` (W12), o Tab passa por "Nova conversa" e pelas conversas entre "Criados" e "Meus dados", e
  o anel de foco inteiro se confere também numa conversa, em "Meus dados", em "Rever a introdução" e na Aparência, que agora moram no que rola.
- **O texto de apagar (10.0)** se reparte no `resumo` e no `efeito` do `ConfirmDialog`, sem mudar palavra.
- **A permissão da leitura por id (12.0):** `GET /assistente/conversas/:id/mensagens` usa `assistente.ler_conversa`; a lista usa
  `listar_conversas`, e `gerir_conversa` é o renomear e o apagar (3.0).
- **A cláusula de escola das consultas novas (12.0):** tem mutação no repository, no contexto cruzado (a escola B com o usuário da
  dona), onde só a escola separa. A linha "Com a escola B ativa" (§1) segue sem mutação pela rota.
