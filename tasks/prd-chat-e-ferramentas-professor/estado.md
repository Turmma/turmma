# Estado da execução — chat-e-ferramentas-professor

## Agora
- **Espero:** 22/12 11:02, o `RELATÓRIO` do `Implementador` com a correção P3 (`esperarNaTrava`, slug 2026-12-22-esperar-na-trava), no andar da P1; a P1 conferida em `0b27ae05`, esteira 51073951919 rodando. O `Arquiteto` parou com a revisão da spec aprovada (rodada 4, `2e93ee49`), esperando a retro: depois do merge da `develop`, a fase `sem-tarefas`.
- **Devo ainda:** antes da 2.0 da F7, a P3 pousada; antes da 8.0, a correção de processo `--alternativas` em `tools/processo/mutacoes.ts` (`TODO.md`, retro da F6f, M1), que parte depois da P3. No andar da P1, também a correção do timeout de carga em `tools/ci/scripts.test.ts` (máquina não é parada). O pouso do andar de correção é parada.
- **Base:** `spec/chat-e-ferramentas-professor` em `7209bc1a` (develop depois do pouso da F11 e das correções D55 e pdf-pior-caso, esteira 50342849970 verde)

## Concluídas
| Tarefa | Commit | Modelo | Rodadas | Observação |
|---|---|---|---|---|

## Esperando o Joaquim
- **Herdadas da F11, ainda abertas** (texto completo em `tasks/prd-agentes/estado.md`, "Esperando o Joaquim"): o motivo "Sem motivo registrado." da coordenação como lacuna da AIA (`TODO.md`); o TODO de Eu; o item 8 do `conformidade-reviewer` contra a D55; as 5 lacunas da AIA (tarefa 13.0); o ensaio da suspensão em todas as escolas; a imagem da volta à 8.0 no runbook. Nenhuma segura a F7.

- **22/12 10:50, as duas decisões da correção P1, antes de liberar o Tutor ao piloto** (`TODO.md`, "Da correção sem-resposta-por-registro, fora dela").
  - Decisão: (a) a pergunta cortada pela prova que abre depois de o modelo responder (`TUTOR_PAUSADO_EM_AVALIACAO`) fica fora do que o professor vê? (b) `LIMITE_DIARIO_DO_TUTOR` e `PACOTE_DO_TUTOR_ESGOTADO` continuam fora da contagem de "sem resposta"?
  - Contexto: em (a), se era a única pergunta do aluno, ele some da supervisão, embora a conversa tenha ido ao modelo (D8, D47; regra 70, item 4). Em (b), o freio é conferido de novo no worker, e a pergunta aceita e recusada ali some da supervisão. Os dois comportamentos são anteriores à correção; a correção só os tornou visíveis no registro.
  - Opções: manter como está | passar a contar como "sem resposta" (mostrar ao professor).
  - Recomendo: (a) e (b) passarem a contar, porque o tutor nunca é invisível ao professor; decidir com o `conformidade-reviewer`.
  - Segue sem esperar: tudo. Só a liberação do Tutor a uma escola do piloto espera.

## O que falhou

## O que decidi sem perguntar
