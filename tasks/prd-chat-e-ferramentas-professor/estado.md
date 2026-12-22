# Estado da execução — chat-e-ferramentas-professor

## Agora
- **Espero:** linha 3, o `RELATÓRIO` do `Implementador 3` com a correção `2026-12-22-mutacoes-alternativas` (ESCALADA da Mesa 3: test-engineer reprovou r1 e r2, os outros três aprovaram; a ordem r2 não foi ao Implementador 3, que espera. Diagnóstico do `Arquiteto` (`.processo/ordens/diagnostico-2026-12-22-mutacoes-alternativas.md`, com patch e 24 blocos; causa: a tira compara lista achatada de textos, sem o lugar de cada item; não é desenho) substitui a r2. `Implementador 3` reiniciado e retomado às ~14:2x para aplicar, rodar o portão e pedir a rodada 3). Fora da spec, no andar "Correção sem resposta do Tutor": a correção RF8 conferida em `ebf66d35` (árvore limpa, push, `develop` parada em `822d6460`); espero a esteira 51123212249 para abrir a parada de pouso (P1 + P3 + RF8). Linha 2 ociosa. P1 (`0b27ae05`) e P3 (`7c9e9db2`) conferidas, ainda fora da `develop`.
- **Devo ainda:** a 2.0 (linha 2) espera a P3 pousada na `develop` e trazida à spec (pouso é parada); a 8.0, a correção da linha 3 encontrada; a 9.0, o lote retido 2 do `Arquiteto` (pedir quando a 7.0 começar). No andar da P1, com a correção do RF8 conferida e a esteira verde: parada de pouso (P1 + P3 + RF8) ao Joaquim. Segue sem corte em duas specs (Joaquim, 11:16).
- **Base:** `spec/chat-e-ferramentas-professor` em `3f446893` (1.0 encontrada; esteira 51102746722 verde)

## Concluídas
| Tarefa | Commit | Modelo | Rodadas | Observação |
|---|---|---|---|---|
| 1.0 | `afe75945` | Sonnet 5.6 | 1 (test-engineer e revisor-geral, 2) | linha 2; encontro passou depois do modo jogo; o Implementador 2 parou despachante e workers do compose de teste 2 deixados pelo andar antigo `educaia--specagentes--l2` |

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
