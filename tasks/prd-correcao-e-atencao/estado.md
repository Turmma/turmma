# Estado da execução — correcao-e-atencao

## Agora
- **Espero:** o `RELATÓRIO` da linha 1 (`Implementador`/`Mesa`, checkout `educaia--speccorrecao-e-atencao--l1`, ambiente 1): tarefa 1.0 (grande), 1ª tentativa, desde 01/12 16:26. As outras 12 esperam a 1.0.
- **Devo ainda:** a linha 1 não é andar do Maestri (o `floor create` falhou, abaixo): no fim, sai com `git worktree remove` e `git branch -d`, não com `maestri floor delete`. Abrir outra linha do mesmo jeito se o Maestri continuar falhando.
- **Base:** `spec/correcao-e-atencao` em `689c036a` (merge da `develop` com a correção de processo)

## Concluídas
| Tarefa | Commit | Modelo | Rodadas | Observação |
|---|---|---|---|---|

## Esperando o Joaquim
## O que falhou
- 01/12 16:26: a partida da 1.0 atrasou 46 min. A vigia das 15:21 leu a hora certa, mas a seguinte só veio depois de o Joaquim cobrar; e o `maestri floor create` da linha 1 falhou três vezes (WSL `UtilAcceptVsock: accept4 failed 110`, "This workspace is not a git repository"), com o resto do CLI funcionando. Contornei com `git worktree add` no caminho que o Maestri usaria e `linhas.ts abrir 1`.
## O que decidi sem perguntar
- 01/12: o merge da `develop` (`689c036a`) trouxe código de `tools/processo/` da correção `processo-da-retro-f6b`; com `tools/renomear/mapas/` ainda no repositório, rodei o `reaplicar` no andar: não mudou nenhum arquivo, e a correção do merge ficou dispensada.
- 01/12: o Joaquim delegou ("decida pra mim") o corte das 13 tarefas; ficou uma spec só, como o `Arquiteto` recomendou: a contestação depende da correção do gabarito (RF4 leva ao RF2), e as duas já sobraram de dois cortes.
