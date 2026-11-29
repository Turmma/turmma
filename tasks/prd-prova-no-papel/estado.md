# Estado da execução — prova-no-papel

## Agora
- **Espero:** linha 1 (`Implementador`): correção `check-envio-na-0068` (esteira vermelha da 1.0, execução 46248775068), partida às 06:41 de 29/11; linha 2 (`Implementador 2`): 8.0 (pequeno), 1ª tentativa, partida às 06:41; linha 3 (`Implementador 3`): 11.0 (pequeno), 1ª tentativa, partida às 06:41. O `Arquiteto` decidiu o que vinha antes da 3.0 (`691ba720`: envio nos dois sentidos, `modo`/`versoes` imutáveis, 3.0 ganhou a 3.5, 9.0 ganhou a linha do sorteio). **A 3.0 parte na primeira linha que ficar livre**, antes da 14.0. A 14.0 também está liberada, e espera linha. A 19.0 para no Joaquim (imprimir e fotografar 24 folhas). Vigia ligada.
- **Devo ainda:** M1 e M2 da retro da F6 ficam no `TODO.md`, por correção (fora desta spec). A referência da folha de resposta está em `docs/referencias/f6b/` (`3d951159`). Esteira da 2.0 rodando em `c6625e9`: veredito no próximo encontro. **No encontro da 11.0:** o Arquiteto avisou que embaralhar questões com 1 questão de 2+ versões, ou 2 de 3+, recebe `ENTRADA_INVALIDA` sem campo; se a tela da 11.0 mostrar só o erro genérico, abrir uma correção pequena (decidido por mim, abaixo).
- **Base:** `spec/prova-no-papel` em `691ba720`

## Concluídas
| Tarefa | Commit | Modelo | Rodadas | Observação |
|---|---|---|---|---|
| 1.0 | `32169e49` | Sonnet 5.5 | 2 | 1ª: infra-guardian e test-engineer reprovaram; 2ª: todos aprovaram. Portão 91/91. Teste de `revisoes-nao-se-perdem` falhou uma vez por carga, passa na repetição. Recomendações sem aplicar no TODO.md (seção da 1.0); 7.0 e 2.0 com item no TODO.md |
| 2.0 | `0c6240e6` | Sonnet 5.5 | 2 | 2ª: todos aprovaram. Portão verde, 115 mutações. Divergências: 404 no lugar de 403; `modo` e `versoes` na saída; dependências da 2.2 adiadas para a 4.0 e a 14.0 (knip). Itens para o Arquiteto no TODO.md (seção da 2.0) |

## Esperando o Joaquim
## O que falhou
- 29/11: esteira vermelha em `841cfde` (1.0): `prova-online.int.test.ts` exige que todo check do schema esteja na 0068, e o `tentativa_atividade_envio_valido` da 1.0 não está. Correção `check-envio-na-0068` na linha 1.
## O que decidi sem perguntar
- 29/11: o caso de versões acima de n! sem alternativas (`ENTRADA_INVALIDA` sem campo), que o Arquiteto deixou comigo: se a tela da 11.0 só mostrar o erro genérico, vira correção pequena depois do encontro da 11.0, sem interromper a tarefa em curso.
- 29/11: linhas 2 e 3 abertas; o `recruit --replace` dos pares recusava pelo checkout antigo (F6, apagado), e uma pasta vazia temporária no caminho velho resolveu. A 8.0 e a 11.0 partiram antes da 3.0, que espera a decisão do Arquiteto.
- 29/11 04:20: o `recruit --replace` do par recusava porque o checkout antigo (`educaia--specavaliacao-e-correcao--l1`, já apagado) não existia; criei a pasta vazia só para o reinício e a removi em seguida.
