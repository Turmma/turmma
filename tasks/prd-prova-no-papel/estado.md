# Estado da execução — prova-no-papel

## Agora
- **Espero:** linha 1 (`Implementador`): 3.0 (grande), 1ª tentativa, partida às 09:22 de 29/11, com as decisões do Arquiteto (`691ba720`, item 3.5); às 11:15 o corredor de mutações estava preso (vitest a 97% de CPU por 83 min, laço infinito provável): `PEDIDO de retomada` para matar, conferir o arquivo e rodar o resto com teto por mutação; linha 2 (`Implementador 2`): ociosa desde o encontro da 14.0 (11:3x); nada parte até a 3.0 se encontrar; linha 3 (`Implementador 3`): correção `versoes-acima-das-ordens-na-tela` (da 11.0), 1ª tentativa, partida às 10:07 de 29/11; 1ª rodada com 6 de 7 aprovando e DIVERGÊNCIA de desenho da Mesa 3 (`ordensPossiveis` em `packages/shared` duplica a da 3.5 em `distribuicao.ts`, na linha 1), triada pelo `Arquiteto` como detalhe: casa única no `packages/shared`, e a correção **espera a 3.0 se encontrar** (decisão em `<l3>/.processo/ordens/triagem-versoes-acima-das-ordens.md`; techspec §4/§5 e 9_task.md editados sem commit na l3). Implementador 3 parado, árvore intacta. A 19.0 para no Joaquim (imprimir e fotografar 24 folhas). Vigia ligada.
- **Devo ainda:** **depois do encontro da 3.0:** `PEDIDO de retomada` ao `Implementador 3` (linha 3): trazer a spec (`git merge spec/prova-no-papel`), mover a `ordensPossiveis` da 3.0 para o shared e seguir a triagem (`.processo/ordens/triagem-versoes-acima-das-ordens.md` da l3) e as recomendações da Mesa r1; o portão e a Mesa de novo. M1 e M2 da retro da F6 ficam no `TODO.md`, por correção (fora desta spec). A referência da folha de resposta está em `docs/referencias/f6b/` (`3d951159`). Esteira: verde em `97266284` (as anteriores, canceladas, ficam cobertas por ela); ler a execução 46278305743 (`f8fbff92`) no próximo encontro. **Antes da partida da 9.0:** pedir ao `Arquiteto` uma linha no contexto do `9_task.md` (a Mesa da 8.0 pediu: o Tutor da turma já pausa na janela da prova, para ninguém ler isso como falha do convocado).
- **Base:** `spec/prova-no-papel` em `f8fbff92`

## Concluídas
| Tarefa | Commit | Modelo | Rodadas | Observação |
|---|---|---|---|---|
| 1.0 | `32169e49` | Sonnet 5.5 | 2 | 1ª: infra-guardian e test-engineer reprovaram; 2ª: todos aprovaram. Portão 91/91. Teste de `revisoes-nao-se-perdem` falhou uma vez por carga, passa na repetição. Recomendações sem aplicar no TODO.md (seção da 1.0); 7.0 e 2.0 com item no TODO.md |
| 2.0 | `0c6240e6` | Sonnet 5.5 | 2 | 2ª: todos aprovaram. Portão verde, 115 mutações. Divergências: 404 no lugar de 403; `modo` e `versoes` na saída; dependências da 2.2 adiadas para a 4.0 e a 14.0 (knip). Itens para o Arquiteto no TODO.md (seção da 2.0) |
| correção `check-envio-na-0068` | `ecb31c3e` | Sonnet 5.5 | 2 | da 1.0: o teste da 0068 comparava o check do envio com a 0068, e a 0070 o recriou. Só teste. Todos aprovaram |
| 8.0 | `734cde21` | Sonnet 5.5 | 2 | 2ª: todos aprovaram. Sem tela. A Mesa pediu uma linha no `9_task.md` (Devo ainda) |
| 11.0 | `6b959eaa` | Sonnet 5.5 | 2 | 2ª: todos aprovaram (test-engineer e revisor-geral na 2ª). Telas a 1366 e 360 px. 3 linhas no TODO.md. O 400 da API cai na falha geral do diálogo: correção `versoes-acima-das-ordens-na-tela` |
| 14.0 | `6740d425` | Sonnet 5.5 | 2 | 2ª: todos aprovaram. Sem tela. Divergência da 14.5 triada (opção a): a entrada de 40 kB do `.size-limit.json` passa para a 15.2. Recomendações no TODO.md, 15_task, 16_task e 19_task. Limite: OffscreenCanvas 2D no worker pede Safari 16.4, o alvo do build é safari15.4 (Recomendações sem aplicar) |

## Esperando o Joaquim
## O que falhou
- 29/11: esteira vermelha em `841cfde` (1.0): `prova-online.int.test.ts` exige que todo check do schema esteja na 0068, e o `tentativa_atividade_envio_valido` da 1.0 não está. Correção `check-envio-na-0068` na linha 1.
## O que decidi sem perguntar
- 29/11: o caso de versões acima de n! sem alternativas (`ENTRADA_INVALIDA` sem campo), que o Arquiteto deixou comigo: se a tela da 11.0 só mostrar o erro genérico, vira correção pequena depois do encontro da 11.0, sem interromper a tarefa em curso. No encontro, a 11.0 confirmou (Autoconferência 4: o 400 da API cai na falha geral): correção na linha 3, com frontend-reviewer, test-engineer, revisor-geral e conformidade-reviewer.
- 29/11: linhas 2 e 3 abertas; o `recruit --replace` dos pares recusava pelo checkout antigo (F6, apagado), e uma pasta vazia temporária no caminho velho resolveu. A 8.0 e a 11.0 partiram antes da 3.0, que espera a decisão do Arquiteto.
- 29/11 04:20: o `recruit --replace` do par recusava porque o checkout antigo (`educaia--specavaliacao-e-correcao--l1`, já apagado) não existia; criei a pasta vazia só para o reinício e a removi em seguida.
