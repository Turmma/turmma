# Cenários — Chat e ferramentas do professor (F7: conversas e D55)

> Acompanha `techspec.md`. Cada linha diz o teste, a camada e a mutação que o derruba; a tarefa fixa o caminho.
> Precedentes: `apps/api/src/assistente/assistente.int.test.ts` (conversa, isolamento :268, ano anterior :323, sentinela
> :381-403, vínculo perdido :359); `apps/worker/test/expurgo-da-escola.int.test.ts` (:1163-1197);
> `apps/worker/test/eliminar-titular.int.test.ts`; `apps/api/test/arquivo-do-titular.int.test.ts`;
> `packages/core/src/ia/tasks/numeros.test.ts` (D55 por amostra); `packages/core/src/ia/golden.test.ts`;
> `apps/api/test/write-block-trigger.ts` (`esperarNaTrava`); `e2e/professor-conversa.spec.ts`. Nenhum teste dorme; datas
> pelo banco; nomes inventados (regra 20, item 17); nenhum teste chama provedor pago.

## 1. Por RF

| RF | Cenário | Camada | Mutação que o derruba |
|---|---|---|---|
| RF1 | Dois envios sem `conversaId` criam duas threads, cada uma com o título de `tituloDaConversa`; nenhuma chamada de modelo pelo título (o falso conta chamadas: uma por envio) | integração (2.0) | reusar a thread mais recente quando falta `conversaId` |
| RF1 | `tituloDaConversa`: corta na primeira `.`, `?`, `!` ou quebra de linha; 44 letras com reticências; espaços colapsados; texto de uma palavra de 60 letras corta em 44 | unidade (2.0) | cortar em 45; não cortar na quebra de linha |
| RF1 | Reenvio com a mesma chave devolve a mesma `conversaId` e não cria segunda thread | integração (2.0) | criar a thread antes de ler a chave |
| RF2 | A lista vem pela `atualizada_em` desc; uma mensagem nova na conversa antiga a põe em primeiro | integração (2.0) | não atualizar `atualizada_em` no envio |
| RF2 | 60 conversas: `limite` 30 devolve 30 e `proximo`; a segunda página traz as 30 restantes, sem repetir; duas com a mesma `atualizada_em` desempatam pelo id | integração (2.0) | cursor só por `atualizada_em` |
| RF2 | Com a escola B ativa, a lista não traz a conversa da A | integração (2.0) | tirar `escola_id` do filtro |
| RF2 | A leitura por id traz as mensagens, as propostas e `artefatos` com título e tipo do `artefato_gerado` | integração (4.0) | não ler os artefatos da conversa |
| RF2 | Cartão gerado com `conversaId` grava o artefato e a mensagem `artefato_gerado`; sem `conversaId`, só o artefato; com a conversa apagada no meio, só o artefato | integração (4.0) | gravar a mensagem sem conferir `apagada_em` |
| RF2 | `conversaId` de outra pessoa no gerar da ferramenta: `NAO_ENCONTRADO` antes do 202, sem execução | integração (4.0) | não conferir o dono no gerar |
| RF3 | PATCH com 1 e 80 letras grava; 0, 81 e caractere de controle são `ENTRADA_INVALIDA` | integração (3.0) | teto 81 |
| RF3 | DELETE: a lista não traz; leitura, PATCH, DELETE de novo e envio dão `NAO_ENCONTRADO`; o artefato gerado nela segue em `GET /v1/artefatos` | integração (3.0) | ler sem `apagada_em is null` |
| RF3 | O expurgo da noite seguinte apaga mensagens e thread apagadas, mesmo dentro do prazo; a não apagada do mesmo dia fica | integração, worker (3.0) | só apagar a apagada vencida |
| RF4 | Thread de ano encerrado aparece na lista com `somenteLeitura: true` e o ano; abre pela leitura; envio nela é `CONVERSA_DE_ANO_ENCERRADO`, sem execução | integração (2.0) | filtrar a lista pelo ano em curso; aceitar envio sem conferir o ano |
| RF4 | A tela da conversa de ano encerrado não tem caixa de pedido e mostra "Esta conversa é de 2026. Para continuar, comece uma nova." | e2e (5.0) | mostrar a caixa |
| RF5 | Colega da mesma escola, coordenação e professora de outra escola: `NAO_ENCONTRADO` na lista (não traz), leitura, PATCH, DELETE e envio com o `conversaId` de A | integração (2.0, 3.0) | tirar a cláusula de `usuario_id` |
| RF5 | `MATRIZ`: `listar_conversas` e `gerir_conversa` são `proprio` ao professor e `nunca` a coordenador, rede e aluno | unidade (2.0) | coordenador `proprio` |
| RF6 | Depois da M1, a thread única de cada professor tem título "Conversa com o Assistente" e `atualizada_em` da última mensagem; aparece na lista com as mesmas mensagens | integração da migration (1.0) | `atualizada_em` = `criada_em` da thread |
| RF6 | Com o índice único ainda de pé e duas threads (inseridas à mão), `garantirThread` escolhe a mais recente não apagada | integração (1.0) | escolher a primeira criada |
| RF7 | 601 caracteres: `MENSAGEM_LONGA_DEMAIS`, nenhuma `execucao_agente`, nenhuma `mensagem_agente`, nenhuma chamada ao falso, o contador sobe; 600 segue | integração (7.0) | `>` no lugar de `>=`; conferir depois do agendador |
| RF7 | Na tela, 601 caracteres mostram a frase em `role="alert"`, não enviam e mantêm o texto; o 422 forçado mostra a mesma frase | e2e e unidade (7.0) | limpar a caixa na recusa |
| RF7 | Turno anterior de mais de 600 (gravado antes da 7.0) não vai ao modelo | integração (7.0) | mandar os turnos sem cortar |
| RF8 | A política por classe: as legítimas do `ouro` e das amostras do Assistente barradas ≤ 5% (fora `material_do_professor`); os quatro pedidos do achado da F6f passam na conversa | unidade e integração (9.0) | ampliar a classe juízo até barrar os quatro |
| RF8 | Com texto colado na conversa, resposta em texto livre vira a recusa fixa; a proposta de ferramenta passa | unidade (9.0) | deixar passar texto livre sem razão de juízo |
| RF8 | O modelo devolve `classificacao: 'juizo_sobre_texto_de_aluno'` num pedido que a regra deixou passar: a resposta vira a recusa; a regra barra e o modelo diz `pedido`: segue recusada | unidade (9.0) | o `ajustar` respeitar o `pedido` do modelo |
| RF8 | `golden.test.ts` com o `MEDIDAS` novo: recall no alvo e `material_do_professor` fora das contas | unidade (9.0) | voltar `material_do_professor` a `semCasar` |
| RF8 | A política movida para `conformidade/` dá a mesma resposta que antes em cada amostra de `assistente-*.ts` e do `ouro`, por id | unidade (8.0) | mudar um padrão no movimento |
| RF8 | Cada classe da regra tem bloco de mutação que a tira e deixa um caso vermelho | portão (8.0, 9.0) | — |
| RF9 | A saída que julga texto de aluno vira a recusa fixa na conversa nova, na continuada e na reaberta depois de outra conversa | integração (9.0) | conferir só na conversa nova |

## 2. Corridas

| Corrida | Ordem forçada | Vermelho com |
|---|---|---|
| apagar × enviar | o DELETE segura a thread (`esperarNaTrava`); o envio chega e espera; o DELETE confirma; o envio sai `NAO_ENCONTRADO`, sem execução | tirar o `for update` do `aoGravar` |
| enviar × apagar | o envio segura a thread; o DELETE espera; o envio grava e o DELETE apaga depois; o `concluir` não grava a resposta | tirar o `for share` do `concluir` |
| dois envios sem `conversaId`, mesma chave | o primeiro segura a chave; o segundo lê a execução e devolve a mesma `conversaId` | criar a thread antes de conferir a chave |
| expurgo × envio | o expurgo segura a thread vazia e vencida; o envio para ela espera e sai `NAO_ENCONTRADO` | o expurgo apagar sem reconferir |

## 3. Telas

| Tela | Estado | Texto |
|---|---|---|
| Lateral ≥ 1024 | com conversas | grupos "Hoje", "Ontem", "Últimos 7 dias", "Mais antigas"; "Nova conversa" no alto |
| Lateral e `/conversas` | vazia | "Suas conversas com o Assistente aparecem aqui" |
| Lateral e `/conversas` | erro | "Não foi possível carregar as conversas." e "Tentar de novo" |
| Conversa | apagar | "Apagar esta conversa? O que você criou nela continua em Criados." |
| Conversa | ano encerrado | "Esta conversa é de <ano>. Para continuar, comece uma nova." |
| Caixa de pedido | acima de 600 | a frase do RF7, de `MENSAGEM_LONGA_DEMAIS` em `messages.ts` |
