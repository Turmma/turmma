# Estado da execução — specs-em-paralelo

## Agora
- **26/12 10:10:** andar aberto (`spec/specs-em-paralelo`, da `develop` em `acf710b5`, com a F7 pousada). `Arquiteto` reiniciado no andar com o `PEDIDO` da fase `sem-prd` e a linha `Retro pendente: chat-e-ferramentas-professor`. A retro da F7 corre ao lado, com o `Arquiteto 2` no térreo (D86).
- **26/12 10:21:** aguardando o Joaquim em dois terminais: o `Arquiteto` com as perguntas do PRD da X9 (Retro, Par de specs, Base fixa, Prova), e o `Arquiteto 2` com as propostas da retro da F7 (12 itens, rascunho em `.processo/retro-f7-rascunho.md` do térreo; M1, M2 e M4 de código de processo, recomendadas antes da construção da X9; M3 encurta o `CLAUDE.md`, a 78 B do limite; P1, desenho novo da troca do nome na eliminação antes do piloto). Nada segue: vigia desligada.
- **27/12 02:28:** a máquina reiniciou (~05:10). Contêineres religados (o redis da fila do ambiente 2 teve o AOF cortado, consertado com `redis-check-aof --fix`, cópia em `.bak`); os 8 de apoio do e2e presos a andares apagados ficam até o próximo `up`. Terminais recriados (os de linha e o `Validador` no térreo, parados); `Arquiteto` e `Arquiteto 2` com `PEDIDO de retomada`: refazem as perguntas ao Joaquim.
- **27/12:** o Joaquim respondeu às 4 perguntas do PRD: Retro (o `criar-tasks` da 2ª spec não espera a retro quando as duas constroem juntas), Par (a que menos se toca, proposta pelo Orquestrador e confirmada por ele), Base fixa (só decisão de produto uma a uma no índice; vale como sim à M3 da retro da F7, avisado ao `Arquiteto 2`), Prova (a F7f é escrita pelo `Arquiteto 2` durante a construção da X9, exceção à D90 registrada na branch da spec). O `Arquiteto` escreve o PRD e para na aprovação.
- **27/12:** retro da F7 feita (`0c0e9e6c` na `develop`, sem push; 20 de 242 reprovações, 8,3%). O Joaquim aceitou M1, M2, M3, M4 e P1; a M3 já entrou no `CLAUDE.md`. Andar `correcao faltando-e-uso-do-portao` (branch `correcao/2026-12-27-faltando-e-uso-do-portao`, da `develop` em `0c0e9e6c`) aberto para a M1 com a M4; `Implementador` e `Mesa` reiniciados nele, com o `PEDIDO`. A M2 (trava por ambiente na integração) vem depois dela, uma correção avulsa por vez.
- **27/12 14:27:** correção da M1 com a M4 feita (`2b205b64`, conferida: marca, revisões na 2ª rodada, árvore limpa, push). Esteira `52122715428` verde. Pouso pedido ao Joaquim.
- **27/12 16:34:** com o "pode pousar" do Joaquim, a correção pousou na `develop` (`2b205b64`, push; esteira `52138476815` correndo). Andar `correcao trava-por-ambiente` (branch `correcao/2026-12-27-trava-por-ambiente`, da `develop` em `2b205b64`) aberto para a M2; `Implementador` e `Mesa` reiniciados nele, com o `PEDIDO` (guardiões: `revisor-geral`, `test-engineer`, `infra-guardian` e os do `portao-local.ts revisores`).
- **Espero:** a esteira da `develop`; o `RELATÓRIO` do `Implementador` com a M2; o `RELATÓRIO` do `Arquiteto` depois da aprovação do PRD.
- **Devo ainda:** o merge da `develop` (com a retro; só `.md`, sem `reaplicar`) na spec, com o andar limpo, no próximo `RELATÓRIO` do `Arquiteto` e antes do `criar-tasks`; a M2 pousada antes da primeira tarefa da X9. P1: desenho da troca de nome antes da primeira escola do piloto, sem correção em `troca-de-nome.ts` até lá. Medir o consumo por hora do plano com três linhas (D90, `TODO.md`). Depois do pouso da X9: o `/corrigir` do `TEXTO_DO_NOME_TROCADO` (antes do piloto) e a avulsa `tutor-sem-resposta-sempre-conta` (D91), quando houver ambiente livre.
- **Base:** `spec/specs-em-paralelo` em `acf710b5`

## Concluídas
| Tarefa | Commit | Modelo | Rodadas | Observação |
|---|---|---|---|---|

## Esperando o Joaquim

- **27/12 — X9, a aprovação do PRD** — aguardando o Joaquim no terminal do `Arquiteto`

## O que falhou

## O que decidi sem perguntar
