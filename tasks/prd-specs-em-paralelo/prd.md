# PRD — Specs em paralelo

**Status:** aprovado (Joaquim, 27/12/2026, no terminal do Arquiteto)
**Funcionalidade do roadmap:** X9
**Depende de:** F7 (concluída, `63466a94`)

Fontes: a D90 (itens 1 a 3), a D78, a D79 e a D86; a apuração da retro da F7; e as respostas do Joaquim de 27/12/2026 às
quatro perguntas deste PRD. "A atual" é a spec que entrou em construção primeiro; "a seguinte", a outra.

## 1. Problema

O Joaquim constrói o Turmma com um time de agentes que leva uma spec por vez. Faltam quinze, em fila. Na F7, 46% do tempo
das três linhas ficou sem trabalho, preso pela ordem das tarefas, e 28 correções fora de tarefa ocuparam um terço do que elas
fizeram. Enquanto uma spec constrói, a próxima nem começa a ser escrita.

## 2. Objetivo

Duas specs andam ao mesmo tempo, dividindo as três linhas da máquina, sem perder nenhuma revisão, e o teto que estoura
aparece antes do commit.

## 3. Fora de escopo

- O item 4 da D90: mais RAM, segunda máquina, segunda conta do plano, mais de três linhas, mais de duas specs
- Qualquer mudança nas seis regras, nos revisores e no veto deles, no que o hook do commit exige e no portão da tarefa, salvo
  a conferência dos tetos (RF12 a RF14)
- Mudar uma parada do Joaquim. O conflito ao trazer a `develop` continua parada
- As fatias de unidade, integração e infra da esteira: só as do e2e passam a ser calculadas
- O primeiro par real construindo junto: vem depois do pouso, e a retro dele o mede
- Código de produto. A F7f, escrita durante a X9, é entregue por ela mesma

## 4. Papéis envolvidos

São os do time (`.claude/skills/seguir/time.md`), e não os da escola.

| Papel | O que pode fazer | O que não pode |
|---|---|---|
| Joaquim | confirmar a spec que corre ao lado; aprovar cada PRD; mandar pousar | — |
| Orquestrador, um por spec | conduzir a sua spec; o da atual propõe a seguinte | mexer em linha, andar ou `estado.md` da outra; pousar com o pouso da outra em curso |
| Arquiteto, um por spec | escrever e responder pela sua spec, do PRD ao pouso; o que ficou livre faz a retro da que pousou | registrar decisão com número já tomado pela outra |
| Implementador e Mesa, um par por linha | trabalhar para a spec que tem a linha naquela tarefa | atender as duas specs na mesma tarefa |
| Validador, um só | validar uma spec por vez, a que ficou pronta primeiro | validar a segunda sem a `develop` nela (RF10) |

## 5. Requisitos funcionais

**A. A seguinte é escrita durante a construção da atual**

| # | Requisito | Como se prova |
|---|---|---|
| RF1 | Quando a atual entra em construção, o Orquestrador propõe a seguinte: pendente, com as dependências concluídas, e a que menos toca as áreas da atual, com o motivo em uma linha. O andar dela só abre com a confirmação do Joaquim | O passo do `/seguir`, conferido por teste do texto; a proposta da F7f no `estado.md` |
| RF2 | A seguinte chega à revisão da spec aprovada sem parar a atual, e as perguntas do PRD dela chegam ao Joaquim num bloco só | A F7f, cujo PRD já está aprovado, vai da Tech Spec à revisão aprovada com a X9 em construção: horas no `estado.md`. O bloco de perguntas se mede no primeiro par real |
| RF3 | Com a spec aprovada e tarefa ainda pendente na atual, o `criar-tasks` da seguinte não espera a retro: lê os achados e "O que falhou" da atual até ali. Sem tarefa pendente na atual, espera a retro, como na D86 | Teste com os três casos: atual construindo, parte; atual pousada sem retro, recusa; com retro, parte |
| RF4 | Quando a retro da atual sai, o Arquiteto da seguinte aplica o que ela mudou às tarefas ainda pendentes, sem mudar objetivo nem critério de conclusão | A skill diz quando e como, conferida por teste do texto |

**B. As duas constroem juntas**

| # | Requisito | Como se prova |
|---|---|---|
| RF5 | A soma das linhas em uso, contando as duas specs e a correção avulsa, nunca passa de três, mesmo com dois pedidos no mesmo instante | Dois pedidos simultâneos pela última linha: um recebe, o outro é recusado com o motivo |
| RF6 | A atual tem prioridade. A linha que ela não consegue usar vai para a tarefa livre da seguinte; quando a atual volta a precisar, recebe a primeira que terminar, e nenhuma tarefa em curso é interrompida | Duas specs de ensaio: linha sobrando, a seguinte parte; tarefa da atual liberada, ela leva a próxima linha |
| RF7 | Tarefas das duas specs não correm lado a lado quando preveem o mesmo arquivo, quando as duas mexem em migration, schema ou contrato compartilhado, ou quando uma não declara arquivo. A recusa diz a outra spec, a tarefa e o arquivo | Um caso por motivo, e o par que não se toca, que parte |
| RF8 | O quadro de qualquer das duas mostra as três linhas, de quem é cada uma, e quais tarefas da seguinte mexem em arquivo que a atual já mudou | Saída do quadro com as specs de ensaio, lida dos dois andares |
| RF9 | Cada spec reserva os números de migration no `tasks.md`, e cada decisão nova recebe um número que nenhuma das duas usou. Migration que o banco já migrado pularia calada fica vermelha antes do pouso | Número repetido: recusado. Migration mais antiga que a última da `develop`: vermelha, e aplicada depois de corrigida num banco que já tinha a outra |
| RF10 | O pouso é um de cada vez. A que pousa depois traz a `develop` e só é validada com a esteira verde sobre a soma | Validação pedida sem a `develop` nova, ou com a esteira vermelha: recusada com o que falta |
| RF11 | Em `docs/lgpd.md`, `docs/interface.md`, `docs/modelo-de-dados.md` e `docs/decisoes.md`, acréscimos das duas specs entram os dois, sem conflito. A mesma linha alterada pelos dois lados é conflito à vista, nunca duas versões caladas | Merge real com os dois casos em cada documento |

**C. Os tetos que se repetiam**

| # | Requisito | Como se prova |
|---|---|---|
| RF12 | O commit que deixa a base fixa de contexto acima do teto é recusado antes de nascer, inclusive o de documento, que não passa pelo portão. Decisão só de processo, infraestrutura ou MVP não ganha linha própria no índice do `CLAUDE.md`: entra na linha que as agrupa | Commit de documento acima do teto: recusado, com quantos bytes sobram; o repositório de hoje passa com folga para cinco decisões |
| RF13 | O número de fatias do e2e é calculado do número de casos: acrescentar casos não pede mudar a esteira à mão | Suíte com casos bastantes para mais uma fatia: a conta dá uma a mais, e nenhuma passa do limite de hoje |
| RF14 | O caso de unidade ou de integração que a tarefa alterou e que gasta mais de metade do prazo dele reprova no portão, como já vale no e2e. O prazo do que cresce com o repositório é calculado do tamanho dele | Caso lento: portão vermelho, com o nome e o tempo; o exame de segredo no histórico com histórico maior ganha prazo maior |

**D. A lista de tarefas e a medida**

| # | Requisito | Como se prova |
|---|---|---|
| RF15 | O `criar-tasks` confere a lista antes de mostrá-la: a cadeia mais longa e quantas linhas ficam sem tarefa no último terço, contando dependência e arquivo em comum. Lista com o fim estreito volta para redesenho, ou leva o motivo escrito | A lista da F7 é acusada; uma lista larga passa |
| RF16 | O tempo de cada linha com tarefa, com correção e sem trabalho sai de registro, com o que a segurou, e a retro o usa no lugar da conta à mão | Partidas e encontros de ensaio: os minutos batem; a retro cita o comando |

**E. Dois Orquestradores**

| # | Requisito | Como se prova |
|---|---|---|
| RF17 | Cada spec tem o seu Orquestrador, e todo relatório chega ao da spec certa. A limpeza de contexto, a vigia e as paradas de um não alcançam o outro | Relatório de cada linha entregue ao Orquestrador dela; limpeza de um com o outro trabalhando: o outro segue |
| RF18 | Com uma spec só, tudo funciona como hoje, com as três linhas para ela e sem passo a mais | Os testes de hoje das linhas passam sem mudar o que afirmam |
| RF19 | Antes do pouso, um ensaio de ponta a ponta com duas specs de mentira, em repositório temporário, cobre RF5 a RF11 na ordem em que acontecem | O ensaio na esteira |

## 6. Regras de negócio

- **Nenhuma revisão sai**, em nenhuma das duas specs
- **Regra 20.** Em `docs/lgpd.md`, a junção nunca apaga nem duplica linha do mapa de dados sem ninguém ver (RF11)
- **Regra 10.** Migration pulada em silêncio pode deixar banco sem restrição de escola: por isso o RF9 fica vermelho, e não avisa
- A X9 segue a regra antiga até pousar: nenhuma outra spec constrói. A F7f só é escrita, e as tarefas dela esperam o pouso e a
  retro da X9 (exceção à D90, do Joaquim, em 27/12/2026)

## 7. Casos de borda

| Caso | Comportamento esperado |
|---|---|
| Nenhuma pendente com dependência concluída longe da atual | O Orquestrador diz isso; a atual corre só, com as três linhas |
| A única candidata depende da própria atual | Não é candidata: espera o pouso |
| A seguinte fica pronta antes da atual | Pousa primeiro, e a atual é que traz a `develop` |
| Uma pousa com a outra no meio da validação | A outra traz a `develop` e roda a esteira; valida de novo só se o merge mudou código dela |
| A atual para por uma resposta do Joaquim | As linhas dela vão para a seguinte; a parada continua dele |
| Correção avulsa com as três linhas ocupadas | Espera a primeira que terminar, na frente de tarefa nova das duas |
| Esteira da `develop` vermelha depois do primeiro pouso | A segunda não traz a `develop` até ela ficar verde |
| A máquina reinicia, ou um Orquestrador morre, com linha em uso | O quadro diz de quem é cada linha; ela só se solta por comando |

## 8. Dado pessoal envolvido

Nenhum. Os ensaios usam specs de mentira, sem dado de escola, e nenhuma tabela de produto muda.

## 8b. Risco regulatório

Não se aplica: sem IA no caminho do aluno. Os guardiões das regras 10, 20 e 70 seguem com o mesmo veto nas duas specs.

## 9. Métricas

Medidas no primeiro par real, contra a F7:

- tempo de linha sem trabalho (46%);
- dias entre a revisão da spec aprovada e a primeira tarefa da seguinte;
- correções por teto, esteira e conflito (11 de 28);
- reprovações por tarefa (8,3%), que não podem subir;
- consumo do plano por hora com três linhas (D90, `TODO.md`).

## 10. Perguntas em aberto

Para a Tech Spec: se o Maestri aceita dois terminais com o comando de criar andar ao mesmo tempo, ou se um Orquestrador pede
ao outro (RF17); como a conferência do RF15 estima a duração de cada tarefa; e o limite de execuções simultâneas do GitHub com
duas specs empurrando.
