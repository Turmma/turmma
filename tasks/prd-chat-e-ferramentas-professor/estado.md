# Estado da execução — chat-e-ferramentas-professor

## Agora
- **Espero:** linha 2, o `RELATÓRIO` do `Implementador 2` com a 1.0 (1ª tentativa, desde 22/12 11:18). Linha 3, o do `Implementador 3` com a correção `2026-12-22-mutacoes-alternativas` (desde 11:18; antes da 8.0). Fora da spec, no andar "Correção sem resposta do Tutor", o do `Implementador` com a correção `2026-12-22-rf8-do-portao-sob-carga` (o RF8 de `tools/ci/scripts.test.ts:185` estoura os 5 s sob carga; pedida em 22/12 ~15:40, guardiões test-engineer, revisor-geral, infra-guardian). P1 (`0b27ae05`) e P3 (`7c9e9db2`) conferidas, esteira 51089333478 verde; a 51073951919 foi o e2e 1/13 no teto de 45 min por apt lento no runner, não código. Linha 1 fechada: o par dela está na P3.
- **Devo ainda:** a 2.0 espera a P3 pousada na `develop` e trazida à spec (pouso é parada); a 8.0, a correção da linha 3 encontrada; a 9.0, o lote retido 2 do `Arquiteto` (pedir quando a 7.0 começar). No andar da P1, com a correção do RF8 conferida e a esteira verde: parada de pouso (P1 + P3 + RF8) ao Joaquim. A lista de 14 tarefas foi mostrada ao Joaquim às 11:16 com o corte em duas specs e a recomendação de não cortar: segue sem corte.
- **Base:** `spec/chat-e-ferramentas-professor` em `a6f3603f` (tarefas geradas; retro da F11 trazida em `b8dcbb45`)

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
