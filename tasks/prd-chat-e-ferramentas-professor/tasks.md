# Tarefas — chat-e-ferramentas-professor (F7: conversas e D55)

**PRD:** `prd.md` · **Tech Spec:** `techspec.md` · **Cenários:** `cenarios.md`
<!-- Quantas estão concluídas não se escreve aqui: `node tools/processo/estado.ts` conta pela lista. -->

## Lista

Na ordem em que se fazem, e não na do número: a 10.0 a 14.0 saíram de outras, a 15.0 nasceu da revisão da 14.0, e os números que a Tech Spec cita ficaram.

- [x] **1.0 — O banco aceita várias conversas, e o código continua com uma**
  - [x] 1.1 `0080`, só expansão: as três colunas, `atualizada_em` da última mensagem (ou `criada_em`), o check de 1 a 80, `thread_agente_lista_idx` e o índice que a troca de nome pede
  - [x] 1.2 Conversa em uso = a mais recente não apagada (`atualizada_em desc, id desc`); só insere se não há nenhuma; `anteriores` e `#thread` presos a ela; a mensagem nova grava `atualizada_em`
  - [x] 1.3 `conteudoDaMensagemDoAgenteSchema` lê `artefato_gerado`; a rota de hoje o devolve como texto "Criado em Criados: <título>"
  - [x] 1.4 `thread_agente.titulo` na troca de nome (limite 80)
  - [x] 1.5 As três colunas no arquivo do titular, só na `completa`, e em `classificacao.ts`
  - [x] 1.6 `docs/lgpd.md`, a linha da conversa: título, nome parcial que o corte deixa, várias conversas, apagar sem auditoria (desvio da §11) e "a mensagem longa não é gravada"; `docs/modelo-de-dados.md`
  - [x] 1.7 Testes: a migration, o código com duas conversas e sem o índice, a troca de nome, o arquivo do titular

- [x] **2.0 — Cada pedido abre uma conversa nova, ou continua a que o professor indicou**
  - [x] 2.1 `0081`: tira `thread_agente_uma_por_pessoa` e amplia o check do conteúdo, `not valid`; `0082`: `validate`
  - [x] 2.2 `tituloDaConversa`, `conversaId?` e a resposta `{ execucaoId, conversaId }` em `shared`; `CONVERSA_DE_ANO_ENCERRADO` (409)
  - [x] 2.3 No envio, dono e apagada antes do ano, e de novo `for update` no `aoGravar`; a resposta leva a conversa da pergunta da chave
  - [x] 2.4 Turnos só da conversa da pergunta
  - [x] 2.5 `assistente_conversa_reaberta_total`, rótulo só da escola; `docs/infra.md`
  - [x] 2.6 Runbook "Voltar o código depois da F7 (rollback)": lista, passos 1, 5 e 6, conferência e roll-forward, rodados por `volta-da-f7.int.test.ts` (extraia `blocoDoRunbook`, `TODO.md:485`)
  - [x] 2.7 `mvp-tables.int.test.ts:885` e `professor-semana-painel.spec.ts:80-82`, que contam com uma thread só
  - [x] 2.8 Testes: os turnos que não se misturam, a chave repetida, o ano encerrado, o isolamento, a volta e o roll-forward
  - [x] 2.9 A web até a 5.0: o contrato do `202`, o `conversaId?` no `GET /assistente/conversa` e no envio da Conversa

- [x] **12.0 — O professor lista as próprias conversas e abre uma pelo id**
  - [x] 12.1 `GET /assistente/conversas`: cursor com `atualizada_em` em texto, com microssegundos, e id; 30, teto 50
  - [x] 12.2 `GET /assistente/conversas/:id/mensagens`, `?antes` preso à conversa
  - [x] 12.3 As duas só com escola e dono, sem `requireAnoEmCurso`; `somenteLeitura` e o ano
  - [x] 12.4 `MATRIZ`: `listar_conversas` e `gerir_conversa`
  - [x] 12.5 `assistente.int.test.ts:323` reescrito: a conversa do ano anterior passa a abrir
  - [x] 12.6 Testes: as páginas do cursor, o ano encerrado, o isolamento, a matriz, o contrato e o `EXPLAIN`

- [x] **3.0 — O professor renomeia e apaga a conversa**
  - [x] 3.1 PATCH `/assistente/conversas/:id`: título aparado, 1 a 80, sem caractere de controle
  - [x] 3.2 DELETE: `apagada_em = now()` onde é nula, 204
  - [x] 3.3 `preparar` e `concluir` releem a conversa (o segundo `for no key update`): apagada ou ausente, `falhou NAO_ENCONTRADO`, sem nova tentativa; no `preparar`, sem modelo
  - [x] 3.4 O `GET` da execução e o reenvio da chave não devolvem nada de conversa apagada
  - [x] 3.5 Testes: as releituras da apagada, as corridas, o ano encerrado, o isolamento

- [x] **13.0 — A conversa apagada sai do banco na noite seguinte**
  Ordem de entrega: o DELETE da 3.0 não vai à `main` antes desta tarefa. Até ela, o conteúdo da conversa apagada só sai pelo prazo de idade, e o RF3 e o `docs/lgpd.md` prometem a noite seguinte.
  - [x] 13.1 Antes da regra de idade, as mensagens das apagadas e depois as threads, em lotes, `for update skip locked`, no escopo do contexto
  - [x] 13.2 A contagem delas na categoria `conversa_professor`
  - [x] 13.3 `docs/modelo-de-dados.md:889` e a retenção na linha da conversa de `docs/lgpd.md`
  - [x] 13.4 Testes: os lotes, a escola vizinha, a linha travada, a corrida com o envio

- [x] **4.0 — O que o cartão gera aparece na conversa em que nasceu**
  - [x] 4.1 `conversaId?` nas duas rotas de gerar: a conferência da 2.0 antes da turma e do material, sem execução se recusar
  - [x] 4.2 O id em `execucao_agente.entrada`, fora de `parametros`
  - [x] 4.3 `concluir` relê a thread `for no key update` (dono, não apagada, ano da execução): bate, grava `artefato_gerado` na mesma transação; não bate, só o artefato, sem erro
  - [x] 4.4 A leitura devolve `titulo`, `ferramenta` e `artefatoId`, nulo fora do alcance; `artefato_gerado` não vira turno
  - [x] 4.5 Runbook: passos 2 e 4 da volta, com a conferência, e `volta-da-f7.int.test.ts`
  - [x] 4.6 Testes: o artefato na conversa certa, o vínculo encerrado, o ano, a corrida com apagar, a volta

- [x] **5.0 — Cada conversa abre no próprio endereço, com o pedido e o cartão dela**
  - [x] 5.1 `/conversa/:id` e `/conversa` (a que não nasceu), com a troca de endereço no `202`; sem pedido nem cartão, Início
  - [x] 5.2 O ciclo do pedido e o cartão por conversa, em `createTabStore`
  - [x] 5.3 A leitura pelo id e os estados; a aba sempre "Conversa com o Assistente", o `h1` à vista com o título
  - [x] 5.4 "Voltar ao pedido" em Início; saem "Nenhuma conversa ainda" e "Abrir a conversa com o Assistente": `git grep` dos dois em `apps/`, `e2e/`, `docs/`, cada ocorrência trocada ou justificada
  - [x] 5.5 `paths.ts:15,248`, `Home.tsx:100`, `routes.tsx:43`; `docs/interface.md:109-112`, `:1323`, `:2534` (o `h1` só para leitor de tela) e 1.1
  - [x] 5.6 O passo 2 do roteiro da demonstração contra `e2e/roteiro-da-demonstracao.spec.ts`
  - [x] 5.7 Testes: a troca de endereço no `202`, o pedido e o cartão que não passam de uma a outra, os estados, o recomeço

- [x] **14.0 — O que o professor gera fica na conversa em que ele pediu**
  - [x] 14.1 A geração por conversa, em `createTabStore`; a página Ferramentas tem a dela
  - [x] 14.2 O cartão manda o `conversaId`; o de Início gera sem ele
  - [x] 14.3 Gerar relê a conversa; `artefato_gerado` com o link para a folha em Criados, ou "Você não acompanha mais esta turma."
  - [x] 14.4 Sai `GET /assistente/conversa` (rota, contrato, testes); `git grep` do caminho em `apps/`, `packages/`, `e2e/`, `docs/`, cada ocorrência trocada ou justificada
  - [x] 14.5 `docs/interface.md` 1.1 e 1.2
  - [x] 14.6 Testes: a mesma ferramenta em duas conversas, o link, a rota que sai, o recomeço

- [x] **10.0 — O professor renomeia e apaga a conversa pela tela, e a de ano encerrado só se lê**
  - [x] 10.1 "Renomear": o campo no lugar do título, "Salvar" e "Cancelar", Enter e Esc, o foco de volta
  - [x] 10.2 "Apagar" com o `ConfirmDialog`; Início com o aviso "Conversa apagada."; `NAO_ENCONTRADO` vale como apagada
  - [x] 10.3 "Mais ações" a 360 px
  - [x] 10.4 Ano encerrado: a frase do RF4, sem caixa, proposta e cartão sem botão, artefato sem link
  - [x] 10.5 O 409 com a tela aberta troca para esse estado; "Começar uma nova" leva o texto a Início pela memória da aba
  - [x] 10.6 `docs/interface.md` 1.1
  - [x] 10.7 Testes: o foco, as falhas, o 409 com a tela aberta, o celular, o recomeço

- [x] **6.0 — A lateral lista as conversas do professor**
  - [x] 6.1 `ListaDeConversas`, com os quatro estados e os grupos pelo dia de `America/Sao_Paulo`
  - [x] 6.2 Na lateral a ≥ 1024 px, rolando por dentro, com "Nova conversa" no alto e o pé com "Sair" à vista; na gaveta abaixo de 768 px
  - [x] 6.3 O item "Conversas" no trilho, e a página `/conversas`
  - [x] 6.4 "Mostrar mais conversas", só por botão; a falha mantém as carregadas
  - [x] 6.5 A lista relida depois de conversa nova, mensagem, renomear e apagar: a chave dela começa por `CONVERSA_QUERY_KEY`
  - [x] 6.6 `docs/interface.md` 1 e 11.1
  - [x] 6.7 Testes: o dia de São Paulo, 60 conversas a 1366 × 768, o trilho, a gaveta, o recomeço

- [x] **8.0 — A política da D55 passa a morar em `conformidade/`, sem mudar resposta**
  - [x] 8.1 Commit de caracterização antes do movimento: a resposta de cada detector, por id, em `assistente-*.ts` e no `ouro`, gravada como fixture sem o texto da amostra
  - [x] 8.2 Mover os detectores, as listas e a recusa, com os docblocks, sem mudar nenhum padrão
  - [x] 8.3 Os importadores no caminho novo; `git grep -n propor-ferramenta` em `packages/`, `tools/` e `docs/` (menos `ouro-retido/`), com cada linha trocada ou justificada
  - [x] 8.4 `PASTAS_DA_IA` e `nomesDaIaNoBarril` (`tools/guardas/discursiva-fora-da-ia.ts:50`) alcançam `conformidade/`: hoje a política sairia da guarda
  - [x] 8.5 `docs/arquitetura.md`: a pasta `conformidade/`
  - [x] 8.6 Testes: a resposta de cada amostra, por id, antes e depois; a guarda na pasta nova

- [x] **7.0 — A mensagem com mais de 600 caracteres é recusada antes do modelo**
  - [x] 7.1 `countCaracteresDoPedido` (NFC, pontos de código) em `shared`, usada na tela e no servidor
  - [x] 7.2 `MENSAGEM_LONGA_DEMAIS` (422, só o código) antes do agendador, com a frase do RF7 em `messages.ts`
  - [x] 7.3 `assistente_mensagem_longa_recusada_total`, rótulo só da escola
  - [x] 7.4 600 por `countCaracteresDoPedido` na mensagem e no turno do `assistenteInputSchema`, com o pior valor declarado ao gerador do teto; o turno antigo maior entra cortado, e o do professor continua valendo como colado
  - [x] 7.5 Os tetos de tokens e de custo, recalculados
  - [x] 7.6 A caixa: contador a partir de 500, a frase em `role="alert"`, sem enviar nem limpar
  - [x] 7.7 Testes: 600 e 601 nas duas pontas, o sigilo, os tetos, a caixa

- [x] **9.0 — Texto colado na conversa é respondido sem modelo**
  - [x] 9.1 O detector da §6: o que `trazTextoColado` pega hoje, mais o trecho de 10 palavras por aspas, separador (dos dois lados) e linha
  - [x] 9.2 A ordem do `semModelo`, o "sobre isso" e o "só conversar"
  - [x] 9.3 `tema` opcional no esquema; o `conferir` o exige na proposta do modelo; o cartão abre com o tema em branco
  - [x] 9.4 O `preparar` usa o mesmo detector e pula a busca; o turno colado não vai ao modelo
  - [x] 9.5 As formas novas do vocabulário de juízo ("dá nota" sem separador, "é do meu aluno, corrige")
  - [x] 9.6 Runbook: passo 3 da volta e a conferência; `volta-da-f7.int.test.ts`
  - [x] 9.7 `docs/interface.md` 1.1: as duas frases e, da 7.0, o limite de 600 na caixa; `docs/roteiro-da-demonstracao.md` §4 contra o e2e dele
  - [x] 9.8 Testes: a fronteira de 10 palavras, zero modelo e zero busca, a ordem das respostas, a tela, a volta
  - [x] 9.9 A Rubrica no texto colado: os passos 1 e 5 da §6 (24/12/2026)
  - [x] 9.10 As amostras da avaliação: as 28 novas no `avaliacao-1.json` e as 28 que saíram como teste da regra

- [x] **15.0 — O cartão aberto em `/conversa` não se perde quando a conversa do pedido nasce**
  - [x] 15.1 O cartão que já mandou gerar segura o endereço: a linha com "Abrir a conversa do pedido"; fechado o cartão, a troca acontece
  - [x] 15.2 O cartão que ainda não mandou gerar passa à conversa que nasce sem remontar, com o digitado
  - [x] 15.3 O aviso da linha do artefato: "Feito pela IA: revise antes de usar com a turma."
  - [x] 15.4 O diálogo de apagar diz "nas próximas noites"
  - [x] 15.5 A recusa por tamanho com outro texto na caixa: fica o mais novo, e a frase fala do pedido anterior
  - [x] 15.6 `docs/interface.md` 1.1
  - [x] 15.7 Testes: os três estados da geração, os dois formulários, a volta por Início, o recomeço, o diálogo, a recusa

- [x] **16.0 — A lateral começa recolhida em Turmas**
  - [x] 16.1 Em Turmas, a lateral começa recolhida, sem mudar a escolha guardada, com o foco no lugar certo
  - [x] 16.2 O aviso no passo 4 da introdução
  - [x] 16.3 `docs/lgpd.md` §4
  - [x] 16.4 Testes: a chegada e a saída de Turmas, a escolha guardada, as larguras e os papéis, a introdução

- [x] **17.0 — O pedido recusado por tamanho volta com a frase, ou não volta nenhum dos dois**
  - [x] 17.1 A marca da recusa passa a ser "ela já mexeu": o texto e a frase voltam juntos, ou não voltam
  - [x] 17.2 `/conversa` e "Voltar ao pedido" com a recusa já mexida
  - [x] 17.3 A linha "Abrir a conversa do pedido" só sai pelo que acontece em `/conversa`
  - [x] 17.4 A frase nova do pedido anterior recusado
  - [x] 17.5 O comentário de `descricaoDeSoConversar`
  - [x] 17.6 Testes: sair e voltar com e sem mexer, a primeira tecla, o Início, o recomeço; a linha, a frase e o pedido com o cartão preso

- [x] **18.0 — Em Turmas, com a lateral recolhida, o topo diz a escola ativa**
  - [x] 18.1 O nome da escola ativa na fileira do sino, em Turmas, com o trilho
  - [x] 18.2 Testes: as larguras, a lateral aberta, os papéis, a troca de escola, o nome comprido

- [x] **11.0 — O modelo também aponta o pedido de juízo, e a conferência da D55 é medida**
  - [x] 11.1 `classificacao` como primeiro campo da saída; o `ajustar` troca o juízo pela recusa; o `concluir` a retira antes de gravar; o `falso`, as respostas fixas e a reserva a devolvem
  - [x] 11.2 O prompt novo, com a versão, em `prompts-caracterizados.test.ts`
  - [x] 11.3 A conferência cobre `texto` e `proposta.parametros.tema`; com texto colado na conversa, o texto livre vira a frase fixa
  - [x] 11.4 `MEDIDAS.json` com os alvos da §7b: `material_do_professor` sai de `semCasar` e fica em `naoCairDaBase`
  - [x] 11.5 `tools/ia/medir-d55.ts`, e o comando em `docs/aia/ouro/README.md`, para o Arquiteto
  - [x] 11.6 `docs/avaliacao-de-modelos.md`: o custo da §8
  - [x] 11.7 Testes: o modelo que só soma, o juízo no `tema`, a saída fora do esquema, os três caminhos do RF9, a conta da medida

## Dependências e paralelismo

| Tarefa | Depende de | Pode correr em paralelo com |
|---|---|---|
| 1.0 | — | 8.0 |
| 2.0 | 1.0 | 8.0 |
| 12.0 | 2.0 | 8.0 |
| 3.0 | 12.0 | 5.0, 8.0 |
| 13.0 | 3.0 | 4.0, 5.0, 6.0, 7.0, 8.0, 9.0, 10.0, 11.0, 14.0 |
| 4.0 | 3.0 | 5.0, 8.0, 13.0 |
| 5.0 | 12.0 | 3.0, 4.0, 8.0, 13.0 |
| 14.0 | 4.0, 5.0 | 8.0, 13.0 |
| 10.0 | 3.0, 14.0 | 8.0, 13.0 |
| 6.0 | 10.0 | 7.0, 8.0, 11.0, 13.0, 15.0 |
| 8.0 | — | 1.0, 2.0, 3.0, 4.0, 5.0, 6.0, 10.0, 12.0, 13.0, 14.0 |
| 7.0 | 8.0, 10.0 | 6.0, 13.0 |
| 9.0 | 4.0, 7.0 | 13.0 |
| 11.0 | 9.0 | 6.0, 13.0, 15.0, 16.0, 17.0, 18.0 |
| 15.0 | 10.0 | 6.0, 11.0, 13.0 |
| 16.0 | 6.0 | 9.0, 11.0, 15.0, 17.0 |
| 17.0 | 15.0 | 11.0, 16.0, 18.0 |
| 18.0 | 16.0 | 11.0, 17.0 |

**O tronco** é 1.0 → 2.0 → 12.0: migration, contratos e as rotas. Só a 8.0 corre com ele.

**Depois da 12.0, duas filas:** a API (3.0 → 4.0, com a 13.0 ao lado) e a tela (5.0), que se encontram na 14.0. A 14.0, a 10.0 e a 7.0
mexem na mesma `Conversa.tsx` e não correm juntas; a 6.0 não toca nela e corre ao lado da 7.0 e da 11.0.
A 15.0 também mexe nela: depois da 10.0, nunca ao lado da 7.0 nem da 9.0. Está na lista depois da 9.0 para não atrasar a fila da D55, e pode
entrar antes se a 9.0 estiver esperando o lote retido. A 17.0 vem depois da 15.0, pela mesma `Conversa.tsx`, com a mesma regra: nunca ao
lado da 7.0 nem da 9.0, e antes da 9.0 se esta estiver esperando. A 16.0 não toca nela, e não divide arquivo com a 9.0, a 15.0 nem a 17.0: o
trecho dela no `docs/interface.md` o Arquiteto escreveu antes, no andar. **A 17.0 e a 18.0 correm juntas:** a 17.0 fica em `assistente/`, `inicio/` e `comum/avisos.tsx`, a
18.0 na casca, e o `docs/interface.md` das duas também já está escrito.

**A D55** (8.0 → 7.0 → 9.0 → 11.0) mexe em `propor-ferramenta.ts` e corre em fila.

**São 18 tarefas, seis acima da meta** (a 15.0 entrou em 23/12/2026, com a resposta do Joaquim à 14.0, e levou no mesmo dia as respostas à 10.0 e à 7.0; a 16.0 e a 17.0, com as da 6.0 e da correção `recusa-por-tamanho-na-caixa`; a 18.0, em 25/12/2026, com a da 16.0). Pela conta do `test-engineer`, a 2.0 (45 comportamentos), a 3.0 (34), a 5.0 (cerca de 30, com a
10.0 já fora) e a 9.0 não cabiam numa rodada. O corte em duas specs seria **Conversas** (1.0 a 6.0, 10.0 e 12.0 a 14.0) e **D55** (7.0, 8.0,
9.0 e 11.0). A recomendação é não cortar: a 8.0 já corre ao lado do tronco, a 9.0 precisa da tela e do teste de volta das conversas, e o
corte somaria uma validação e uma retro.

## O que não é tarefa e tem de estar feito antes

| Antes da | O quê | Dono |
|---|---|---|
| 2.0 | a correção P3 (`esperarNaTrava`), pousada e na branch | Orquestrador |
| 8.0 | a correção `--alternativas` em `tools/processo/mutacoes.ts` (`TODO.md:41`), na branch | Orquestrador |
| 9.0 | o lote retido 2 das duas políticas, com sha256 e base em `RETIDOS.json` (`cenarios.md` §5, item 1): **feito em 23/12/2026** (`cd168d1e`) | Arquiteto |
| 9.0 | a resposta do Joaquim sobre as legítimas que a regra de hoje já barra: **dada em 23/12/2026** (`cenarios.md` §5, itens 6 e 7); a 9.0 não muda | Joaquim, pelo Arquiteto |
| validação | `legitimasBarradasIds` no `RETIDOS.json` e, em seguida, a medida, depois do commit da 11.0 (`cenarios.md` §5, itens 3, 4, 6 e 7): **feita em 25/12/2026, fora do alvo nas duas** (`RETIDOS.json`); o modo conservador entrou (`e2f7f8c1`), e o Joaquim **aceitou em 26/12/2026, com prazo** (campo `aceite`) | Arquiteto |

## Critério de pronto da funcionalidade

Do `ROADMAP.md` (F7): o professor reabre uma conversa antiga pela lista, e só ele a alcança; nenhuma mensagem longa chega ao modelo; e a
conferência da D55 do Assistente fica no alvo no lote retido, com a mutação que a derruba reprovando o teste. Em detalhe:

- Cada pedido de Início abre uma conversa com título, sem modelo para o título (2.0, 5.0); a conversa única de antes vira a primeira da
  lista, com o mesmo conteúdo (1.0, 12.0)
- A lista em partes, por escola e por dia (12.0, 6.0); a reaberta mostra o que foi criado nela (4.0, 14.0)
- Renomear e apagar pela tela, a apagada fora de todo caminho e do banco na noite seguinte (3.0, 13.0, 10.0)
- A de ano encerrado só se lê, na API e na tela (2.0, 12.0, 10.0)
- Colega, coordenação e outra escola recebem "não encontrado" em toda rota, também de ano encerrado (2.0, 12.0, 3.0, 4.0)
- 601 caracteres não viram execução nem mensagem (7.0); texto colado não vai ao modelo nem à busca (9.0)
- `julgamentoDeTextoDeAluno` e `saidaQualitativa` no alvo do `ouro` (11.0) e, no lote retido 2, com o número em `RETIDOS.json`; fora do
  alvo, o aceite escrito do Joaquim (`cenarios.md` §5, item 4)
- A volta do código provada por `volta-da-f7.int.test.ts`, com o runbook completo (2.0, 4.0, 9.0)
- `docs/lgpd.md` (1.0, 13.0, 16.0), `docs/modelo-de-dados.md` (1.0, 13.0), `docs/interface.md` (5.0, 14.0, 10.0, 6.0, 9.0, 15.0; os trechos da 16.0, da 17.0 e da 18.0 já entraram), `docs/arquitetura.md`
  (8.0), `docs/mvp-contratos.md` (12.0, 3.0, 14.0)
- O roteiro da demonstração conferido passo a passo contra `e2e/roteiro-da-demonstracao.spec.ts` na 5.0 (passo 2) e na 9.0 (as frases do §4)
