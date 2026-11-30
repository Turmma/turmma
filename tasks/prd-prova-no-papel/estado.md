# Estado da execução — prova-no-papel

## Agora
- **Espero:** linha 1 (`Implementador`): 7.0, 1ª tentativa, partida às ~21:55 de 29/11, porte grande; linha 2 (`Implementador 2`): 15.0, 1ª tentativa, partida às ~20:00 de 29/11, porte grande, retomada com a opção (a) da `DIVERGÊNCIA` (techspec §4 e §9 e `9_task.md` sem commit no L2, vão no commit da 15.0); **ESCALADA da Mesa 2** em 30/11 (test-engineer reprovou na r1 e na r2, infra-guardian na r2; ordem `.processo/ordens/15_task-r2.md` do L2): diagnóstico do `Arquiteto` em `.processo/ordens/diagnostico-15.md` do L2 (~00:14 de 30/11; desenho certo, não é bloqueio; substitui o item 1 da r2; regra na techspec §9 do L2, sem commit, vai no commit da 15.0); `PEDIDO de retomada` enviado ao `Implementador 2` (~00:20), mesma sessão, rodada 3 com revisor-geral, infra-guardian e test-engineer; linha 3 (`Implementador 3`): 13.0, 1ª tentativa, partida às ~22:20 de 29/11, porte pequeno. A 19.0 foi solta da linha 3 às ~22:18 (`linhas.ts abandonar 3`, árvore limpa, sem trabalho feito): parada na 19.1, volta à fila e parte quando as fotos chegarem; a 13.0 não depende dela (depende de 6.0 e 12.0). O Joaquim pediu às ~22:00 o PDF só com as 24 folhas: `~/Documents/turmma-19-folhas/turma-19-so-as-folhas.pdf`. Vigia ligada.
- **Devo ainda:** M1 e M2 da retro da F6 ficam no `TODO.md`, por correção (fora desta spec). A referência da folha de resposta está em `docs/referencias/f6b/` (`3d951159`). Esteira: rodando em `078a82ec` (6.0, execução 46332020957); ler no próximo encontro. **Na partida da 17.0:** lembrar que o texto 'Os alunos estão respondendo…' e o botão 'Encerrar a atividade' do painel da atividade no papel ainda são os da online (aviso 2 da 12.0).
- **Base:** `spec/prova-no-papel` em `078a82ec`

## Concluídas
| Tarefa | Commit | Modelo | Rodadas | Observação |
|---|---|---|---|---|
| 1.0 | `32169e49` | Sonnet 5.5 | 2 | 1ª: infra-guardian e test-engineer reprovaram; 2ª: todos aprovaram. Portão 91/91. Teste de `revisoes-nao-se-perdem` falhou uma vez por carga, passa na repetição. Recomendações sem aplicar no TODO.md (seção da 1.0); 7.0 e 2.0 com item no TODO.md |
| 2.0 | `0c6240e6` | Sonnet 5.5 | 2 | 2ª: todos aprovaram. Portão verde, 115 mutações. Divergências: 404 no lugar de 403; `modo` e `versoes` na saída; dependências da 2.2 adiadas para a 4.0 e a 14.0 (knip). Itens para o Arquiteto no TODO.md (seção da 2.0) |
| correção `check-envio-na-0068` | `ecb31c3e` | Sonnet 5.5 | 2 | da 1.0: o teste da 0068 comparava o check do envio com a 0068, e a 0070 o recriou. Só teste. Todos aprovaram |
| 8.0 | `734cde21` | Sonnet 5.5 | 2 | 2ª: todos aprovaram. Sem tela. A Mesa pediu uma linha no `9_task.md` (Devo ainda) |
| 11.0 | `6b959eaa` | Sonnet 5.5 | 2 | 2ª: todos aprovaram (test-engineer e revisor-geral na 2ª). Telas a 1366 e 360 px. 3 linhas no TODO.md. O 400 da API cai na falha geral do diálogo: correção `versoes-acima-das-ordens-na-tela` |
| 14.0 | `6740d425` | Sonnet 5.5 | 2 | 2ª: todos aprovaram. Sem tela. Divergência da 14.5 triada (opção a): a entrada de 40 kB do `.size-limit.json` passa para a 15.2. Recomendações no TODO.md, 15_task, 16_task e 19_task. Limite: OffscreenCanvas 2D no worker pede Safari 16.4, o alvo do build é safari15.4 (Recomendações sem aplicar) |
| 3.0 | `073f7fc3` | Sonnet 5.5 | 2 | 1ª: revisor-geral reprovou (ordem de 14 itens; o 1 pela opção a: `FOLHA_NAO_E_DESTA_PROVA`, 404, em shared e core); 2ª: todos aprovaram. Sem tela. Corredor de mutações preso por laço infinito às 11:15, refeito com teto por corrida. Itens no TODO.md: §4 do id malformado (Arquiteto), código de folha na 5.0, lista sem paginação, CREATE OR REPLACE TRIGGER, aceito do cenarios.md, predicado de vínculo |
| correção `versoes-acima-das-ordens-na-tela` | `5970b672` | Sonnet 5.5 | 3 | da 11.0. Divergência da Mesa 3 (duas `ordensPossiveis`) triada: casa única no shared, depois da 3.0. Todos aprovaram (test-engineer e revisor-geral na 3ª). Telas não vistas: fica para o Validador, a 360 px. TODO.md: caso de integração com questoes no corpo do aplicar; nota na 3_task.md (mutações citam o código antigo) |
| correção `encerrar-provas-com-modo-imutavel` | `941e79b6` | Sonnet 5.5 | 1 | da 3.0 (esteira 46286494509). O teste da 1.0 convertia a online em papel por UPDATE, que o gatilho da 0071 recusa; o EXPLAIN caía por provas deixadas abertas. Só teste, trigger intacto. Todos aprovaram na 1ª. TODO.md: afterEach no lugar de apagar no fim do it |
| 4.0 | `0e042e89` | Sonnet 5.5 | 3 | 1ª: revisor-geral e test-engineer reprovaram (12 itens: medida [C] com 20 questões, vaga vencida sem 300 ms, `maiorTrechoMs`); 2ª: ESCALADA do test-engineer, diagnóstico do Arquiteto (a correção da r1 gerou os itens da r2); 3ª: todos aprovaram. Sem tela. Perdeu ~1 h: laço de pgrep preso e envio da Mesa falho no socket |
| 12.0 | `7235d758` | Sonnet 5.5 | 2 | 2ª: todos aprovaram (test-engineer e revisor-geral na 2ª). Telas a 1366 e 360 px por spec temporário (a vitrine não tem prova no papel aplicada). A seção nova do `docs/interface.md` é a 1.9, não a 1.8: pedido ao `Arquiteto` corrigir 13, 15, 16, 17 e `tasks.md`. Texto da online no painel da atividade fica para a 17.0. TODO.md: 7 linhas (seção da 12.0) |
| 5.0 | `19a68b1d` | Sonnet 5.5 | 2 | `DIVERGÊNCIA` de desenho triada pelo `Arquiteto` (opção A ampliada: as duas ações na lista por alvo, 7→9, migration 0072). 1ª: todos aprovaram, com recomendações; 2ª: todos aprovaram. Sem tela. TODO.md: 6 linhas, entre elas a `finalidade: null` das duas ações (decidir antes da 6.0) |

## Esperando o Joaquim
- 19.1 (desde 29/11 ~17:30): imprimir, preencher e fotografar as 24 folhas; fotos em `~/Documents/turmma-19-folhas/fotos/`. Só a 19.0 depende.

## 29/11 ~17:30 — 19.1 fotos das folhas (linha 3)
Decisão: imprimir, preencher e fotografar as 24 folhas da turma sintética, e avisar quando as fotos caírem.
Contexto: PDF em `~/Documents/turmma-19-folhas/turma-19.pdf` (só as páginas 3, 6 … 72, A4, 100%); o que marcar e como fotografar em `roteiro.md` na mesma pasta; fotos `folha-01.jpg` … `folha-24.jpg` em `~/Documents/turmma-19-folhas/fotos/` (pasta ainda não existe).
Opções: fotografar agora | adiar (a linha 3 fica parada; 5.0 e 12.0 não dependem e seguem)
Recomendo: fotografar quando der; só a 19.0 depende disso, as linhas 1 e 2 correm.
## O que falhou
- 29/11: esteira vermelha em `841cfde` (1.0): `prova-online.int.test.ts` exige que todo check do schema esteja na 0068, e o `tentativa_atividade_envio_valido` da 1.0 não está. Correção `check-envio-na-0068` na linha 1.
- 29/11: esteira vermelha em `4c678644` (3.0): 5 casos de `apps/worker/test/encerrar-provas.int.test.ts` (da 1.0) recusados pelo trigger `exigir_modo_e_versoes_imutaveis` da 3.0, e o EXPLAIN dos índices. Correção `encerrar-provas-com-modo-imutavel` na linha 3.
- 29/11: o corredor de mutações da 3.0 prendeu 83 min num laço infinito (mutação tirou a saída de um laço); refeito com teto de 60 s por corrida.
- 29/11 15:15: a 4.0 ficou ~30 min parada num laço `until ! pgrep -f "scratchpad/rodar.ts"`, que casa com a própria linha e não sai (o corredor já tinha acabado). Matei o laço e avisei o Implementador.
- 29/11 15:43: o `maestri ask` da `Mesa` (linha 1) falhou no socket, e a ordem de correção da 4.0 ficou 30 min sem chegar; repassada pela vigia às 16:17.
## O que decidi sem perguntar
- 29/11: o caso de versões acima de n! sem alternativas (`ENTRADA_INVALIDA` sem campo), que o Arquiteto deixou comigo: se a tela da 11.0 só mostrar o erro genérico, vira correção pequena depois do encontro da 11.0, sem interromper a tarefa em curso. No encontro, a 11.0 confirmou (Autoconferência 4: o 400 da API cai na falha geral): correção na linha 3, com frontend-reviewer, test-engineer, revisor-geral e conformidade-reviewer.
- 29/11: linhas 2 e 3 abertas; o `recruit --replace` dos pares recusava pelo checkout antigo (F6, apagado), e uma pasta vazia temporária no caminho velho resolveu. A 8.0 e a 11.0 partiram antes da 3.0, que espera a decisão do Arquiteto.
- 29/11 04:20: o `recruit --replace` do par recusava porque o checkout antigo (`educaia--specavaliacao-e-correcao--l1`, já apagado) não existia; criei a pasta vazia só para o reinício e a removi em seguida.
