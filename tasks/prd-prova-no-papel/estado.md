# Estado da execução — prova-no-papel

## Agora
- **Espero:** linha 1 (`Implementador`): 4.0 (grande), 1ª tentativa, partida às 13:53 de 29/11; 1ª rodada reprovada (revisor-geral, test-engineer; ordem em `<l1>/.processo/ordens/4_task-r1.md`); o envio da Mesa falhou no socket do Maestri às 15:43 e a vigia repassou a ordem às 16:17; 2ª rodada: ESCALADA (test-engineer reprovou 2 seguidas; ordem `4_task-r2.md`, só teste e bloco de mutação); diagnóstico do `Arquiteto` às 16:47 (`<l1>/.processo/ordens/diagnostico-4.md`: a correção da r1 gerou os dois itens da r2; não é desenho; só teste e 4_task.md); `PEDIDO de retomada` às 16:5x para a 3ª rodada (reabre test-engineer e revisor-geral); linha 2 (`Implementador 2`): ociosa, nada parte até a 4.0; linha 3 (`Implementador 3`): ociosa desde o encontro da correção `encerrar-provas-com-modo-imutavel`; nada parte até a 4.0. A 19.0 para no Joaquim (imprimir e fotografar 24 folhas). Vigia ligada.
- **Devo ainda:** M1 e M2 da retro da F6 ficam no `TODO.md`, por correção (fora desta spec). A referência da folha de resposta está em `docs/referencias/f6b/` (`3d951159`). Esteira: VERMELHA em `4c678644` (3.0), corrigida por `encerrar-provas-com-modo-imutavel` (`941e79b6`); ler a de `0be0b19b` no próximo encontro. **Antes da partida da 9.0:** pedir ao `Arquiteto` uma linha no contexto do `9_task.md` (a Mesa da 8.0 pediu: o Tutor da turma já pausa na janela da prova, para ninguém ler isso como falha do convocado).
- **Base:** `spec/prova-no-papel` em `0be0b19b`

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

## Esperando o Joaquim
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
