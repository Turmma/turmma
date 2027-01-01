# Estado da execução — specs-em-paralelo

## Agora
- **26/12 10:10:** andar aberto (`spec/specs-em-paralelo`, da `develop` em `acf710b5`, com a F7 pousada). `Arquiteto` reiniciado no andar com o `PEDIDO` da fase `sem-prd` e a linha `Retro pendente: chat-e-ferramentas-professor`. A retro da F7 corre ao lado, com o `Arquiteto 2` no térreo (D86).
- **26/12 10:21:** aguardando o Joaquim em dois terminais: o `Arquiteto` com as perguntas do PRD da X9 (Retro, Par de specs, Base fixa, Prova), e o `Arquiteto 2` com as propostas da retro da F7 (12 itens, rascunho em `.processo/retro-f7-rascunho.md` do térreo; M1, M2 e M4 de código de processo, recomendadas antes da construção da X9; M3 encurta o `CLAUDE.md`, a 78 B do limite; P1, desenho novo da troca do nome na eliminação antes do piloto). Nada segue: vigia desligada.
- **27/12 02:28:** a máquina reiniciou (~05:10). Contêineres religados (o redis da fila do ambiente 2 teve o AOF cortado, consertado com `redis-check-aof --fix`, cópia em `.bak`); os 8 de apoio do e2e presos a andares apagados ficam até o próximo `up`. Terminais recriados (os de linha e o `Validador` no térreo, parados); `Arquiteto` e `Arquiteto 2` com `PEDIDO de retomada`: refazem as perguntas ao Joaquim.
- **27/12:** o Joaquim respondeu às 4 perguntas do PRD: Retro (o `criar-tasks` da 2ª spec não espera a retro quando as duas constroem juntas), Par (a que menos se toca, proposta pelo Orquestrador e confirmada por ele), Base fixa (só decisão de produto uma a uma no índice; vale como sim à M3 da retro da F7, avisado ao `Arquiteto 2`), Prova (a F7f é escrita pelo `Arquiteto 2` durante a construção da X9, exceção à D90 registrada na branch da spec). O `Arquiteto` escreve o PRD e para na aprovação.
- **27/12:** retro da F7 feita (`0c0e9e6c` na `develop`, sem push; 20 de 242 reprovações, 8,3%). O Joaquim aceitou M1, M2, M3, M4 e P1; a M3 já entrou no `CLAUDE.md`. Andar `correcao faltando-e-uso-do-portao` (branch `correcao/2026-12-27-faltando-e-uso-do-portao`, da `develop` em `0c0e9e6c`) aberto para a M1 com a M4; `Implementador` e `Mesa` reiniciados nele, com o `PEDIDO`. A M2 (trava por ambiente na integração) vem depois dela, uma correção avulsa por vez.
- **27/12 14:27:** correção da M1 com a M4 feita (`2b205b64`, conferida: marca, revisões na 2ª rodada, árvore limpa, push). Esteira `52122715428` verde. Pouso pedido ao Joaquim.
- **27/12 16:34:** com o "pode pousar" do Joaquim, a correção pousou na `develop` (`2b205b64`, push; esteira `52138476815` correndo). Andar `correcao trava-por-ambiente` (branch `correcao/2026-12-27-trava-por-ambiente`, da `develop` em `2b205b64`) aberto para a M2; `Implementador` e `Mesa` reiniciados nele, com o `PEDIDO` (guardiões: `revisor-geral`, `test-engineer`, `infra-guardian` e os do `portao-local.ts revisores`).
- **27/12 13:40 a 01/01:** o Joaquim parou o Turmma (modo jogo) para trabalhar em outro projeto; voltou em 01/01, com os 10 terminais e os 47 contêineres de pé. Esteira da `develop` `52138476815` verde. PRD da X9 escrito e aprovado (`86e9c5d7`). Com o andar limpo, merge da `develop` na spec (`72e26354`, push): a retro e a correção da M1 e M4; o código trazido é só `tools/processo`, já revisado na `develop`, e a X9 não renomeia, por isso sem `reaplicar`. `PEDIDO de retomada` ao `Arquiteto` (Tech Spec, fase `sem-techspec`) e ao `Implementador` (M2, a medição do antes foi cortada).
- **01/01:** `DIVERGÊNCIA` do `Implementador` na M2 (`Motivo: portão`): o `npm audit` acusa alta no `ws` 8.x (sob `engine.io` e `socket.io-adapter`), alerta novo da base, com o lock igual. Correção `ws-alta-no-audit` na mesma branch, antes de retomar a trava; `Implementador` e `Mesa` reiniciados, com os arquivos da trava na linha "Arquivos da tarefa em curso".
- **01/01:** Tech Spec e tarefas prontas (`bebeadbe`, 12 tarefas, lista mostrada ao Joaquim às 03:15). Partem primeiro, em três linhas: 1.0, 6.0 e 10.0, depois da M2 pousada e trazida para a spec.
- **01/01 — a prova dos dois terminais Maestro (techspec §12): passa, com uma ressalva.** Um terminal de teste com preset `--maestro on`, no térreo, rodou `maestri list` (ele como `maestro: true`), `floor list`, `routine list`, `recruit` e `dismiss` de um terminal próprio, e `check` de um terminal que o primeiro Orquestrador ligou a ele. **A ressalva:** ele não alcança terminal fora da sua árvore, nem para `connect` (`No connection to 'Mesa 3'`): quem liga os pares dele ao `Orquestrador 2` é o primeiro, com `maestri connect`, uma vez. Terminal e preset de teste apagados.
- **01/01:** `ws-alta-no-audit` feita (`79533bae`: o `ws` de produção de 8.23.1 para 8.23.4, só no lock; seis revisores, 1ª rodada). O `Implementador` avisa: o audit **com** dev acusa crítico no `vite`, que a imagem web instala, sem item no `TODO.md`. Par reiniciado com o `PEDIDO de retomada` da M2.
- **01/01 07:05:** M2 feita (`5096e6fb`, conferida; seis revisores, 2ª rodada). Medida: uma corrida sozinha 45,7 → 48,6 s; duas no mesmo ambiente 143 s com falhas → 89,1 s, todas passam (a segunda espera a primeira). Esteira `53104576553` correndo.
- **01/01 07:31:** esteira da M2 vermelha, fora da M2: a virada para 2027. `material-edicao.int.test.ts` (5, licença `vigenteAte '2026-12-31'` já vencida) e `e2e/professor-tutor.spec.ts:93` e `:138` (atenção humana em Hoje). A `develop` tem o mesmo defeito. Correção `datas-fixas-na-virada-do-ano` na branch da M2, par reiniciado.
- **01/01 08:25:** `datas-fixas-na-virada-do-ano` feita (`d48e8b36`, conferida; levou também o `Licencas.test.tsx`, que quebraria em 2028). Esteira `53112867433` verde. Pouso das três (`ws`, M2, datas) pedido ao Joaquim.
- **01/01 13:24:** com o "pode pousar e corrige o vite agora" do Joaquim: pouso da `trava-por-ambiente` (com `ws` e datas) na `develop` (`d48e8b36`, push; esteira `53144683076` correndo), merge da `develop` na spec. Andar `correcao vite-critico` (branch `correcao/2027-01-01-vite-critico`, de `d48e8b36`), par reiniciado com o `PEDIDO` (o crítico do `vite` e as altas de dev do `ws`). As tarefas 1.0, 6.0 e 10.0 partem depois dela pousada.
- **01/01 13:55:** `vite-critico` feita (`e331ef6e`, conferida: `vite` 8.3.8 e as cópias de dev críticas e altas; audit com dev sem alto nem crítico, 19 moderados; a imagem web usa `vite preview`, não o servidor de desenvolvimento). Novo no `TODO.md`, dono Joaquim: `mockups/` tem lock próprio com `vite` 8.3.0 (só expõe com `--host`). Esteira `53148090758` verde, e a da `develop` (`53144683076`) também. Pouso pedido ao Joaquim.
- **Espero:** a esteira da `develop` e a da `vite-critico` e a palavra do Joaquim para o pouso.
- **Devo ainda:** a `vite-critico` pousada e trazida para a spec antes da primeira tarefa da X9. P1: desenho da troca de nome antes da primeira escola do piloto, sem correção em `troca-de-nome.ts` até lá. Medir o consumo por hora do plano com três linhas (D90, `TODO.md`). Depois do pouso da X9: o `/corrigir` do `TEXTO_DO_NOME_TROCADO` (antes do piloto) e a avulsa `tutor-sem-resposta-sempre-conta` (D91), quando houver ambiente livre.
- **Base:** `spec/specs-em-paralelo` em `acf710b5`

## Concluídas
| Tarefa | Commit | Modelo | Rodadas | Observação |
|---|---|---|---|---|

## Esperando o Joaquim

- **01/01 — correção vite-critico, o pouso** — esteira verde; pergunta no terminal do Orquestrador

## O que falhou

## O que decidi sem perguntar

- **01/01:** a esteira da M2 caiu pela data (máquina não é parada, passo 7): correção na mesma branch, para pousar junto, em vez de andar próprio, porque a esteira da M2 não fica verde sem ela.

- **01/01:** o alerta alto do `ws` no portão da M2 virou correção na branch dela (`ws-alta-no-audit`), e não parada: é portão fora dos arquivos da correção (passo 6). A `develop` tem o mesmo alerta e fica vermelha no `npm audit` até a M2 pousar.
