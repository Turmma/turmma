# Estado da execução — prova-no-papel

## Agora
- **Espero:** o relatório da linha 1 (`Implementador`), 2.0 (porte grande), 1ª tentativa, partida às 06:43 de 29/11. As demais esperam a 2.0 (3.0, 8.0, 11.0 e 14.0 liberam com ela). A 19.0 para no Joaquim (imprimir e fotografar 24 folhas). Vigia ligada. Esteira da 1.0 rodando em `841cfde` (execução 46248775068): veredito no próximo encontro.
- **Devo ainda:** M1 e M2 da retro da F6 ficam no `TODO.md`, por correção (fora desta spec). A referência da folha de resposta está em `docs/referencias/f6b/` (`3d951159`). **Antes da partida da 3.0:** pedir ao `Arquiteto` a decisão do item do TODO.md "Recusar também o sentido inverso: `envio = 'papel'` em tentativa online" (muda a §3), e com ela a de `modo`/`versoes` imutáveis.
- **Base:** `spec/prova-no-papel` em `841cfdeb`

## Concluídas
| Tarefa | Commit | Modelo | Rodadas | Observação |
|---|---|---|---|---|
| 1.0 | `32169e49` | Sonnet 5.5 | 2 | 1ª: infra-guardian e test-engineer reprovaram; 2ª: todos aprovaram. Portão 91/91. Teste de `revisoes-nao-se-perdem` falhou uma vez por carga, passa na repetição. Recomendações sem aplicar no TODO.md (seção da 1.0); 7.0 e 2.0 com item no TODO.md |

## Esperando o Joaquim
## O que falhou
## O que decidi sem perguntar
- 29/11 04:20: o `recruit --replace` do par recusava porque o checkout antigo (`educaia--specavaliacao-e-correcao--l1`, já apagado) não existia; criei a pasta vazia só para o reinício e a removi em seguida.
