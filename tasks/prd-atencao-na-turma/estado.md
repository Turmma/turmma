# Estado da execução — atencao-na-turma

## Agora
- **Espero:** o `RELATÓRIO` da linha 1: a 5.0 (a correção `turmas-nao-lida-intermitente` fechou em `bdecb2d2`, na linha, e segue com o encontro da tarefa) (grande), 1ª tentativa, ordem r1 aplicada, falta portão e rodada nova. Linhas 2 e 3 ociosas: nada liberado (6.0 espera 5.0; 10.0 espera 6.0).
- **Devo ainda:** o encontro da 5.0; o veredito da esteira em `cea4112` (execução 47477049171) no próximo encontro; depois, a próxima partida pelo quadro.
- **Base:** `spec/atencao-na-turma` em `cea41120`

## Concluídas
- 9.0 (L3), encontro em 05/12, 1ª tentativa, commit `0446603b`; spec em `cea41120`.
| Tarefa | Commit | Modelo | Rodadas | Observação |
|---|---|---|---|---|
| correção `2026-12-04-faltando-arrow-e-references` (M1 da retro da F6d), linha 1 | `6348977b` | Sonnet 5.5 | 2 | encontro em `585054f6` |
| tarefa 1.0, linha 1 | `11d80da9` | Sonnet 5.5 | 2 | encontro em `8bef9f2b`; esteira verde em `f4d4b94`. Sessão caiu às 14:30 com o disco USB (`/mnt/turmma`, sda→sdb às 15:12), retomada às 15:19 |
| tarefa 2.0, linha 1 | `564cb9b6` | Sonnet 5.5 | 2 | encontro em `1661db09`; esteira verde em `8bef9f2` |
| correção `2026-12-04-explain-com-volume-na-juncao` (M2), linha 2 | `93eb51e4` | Sonnet 5.5 | 2 | encontro em `40d713ba`; esteira verde em `1661db0` |
| tarefa 8.0, linha 3 | `4ac99a5b` | Sonnet 5.5 | 2 | encontro em `97a13d20` às 18:50, depois de 38 min na fila da trava de carga (a suíte de diagnóstico da L2); esteira rodando em `97a13d2` |
| tarefa 3.0, linha 1 | `fe2aa5ac` | Sonnet 5.5 | 2 | encontro em `8e4fe8a5` às 18:59; esteira coberta pela verde em `83d6df9` |
| correção `2026-12-04-pulso-parado-40-min-intermitente`, linha 2 | `b3ef819a` | Sonnet 5.5 | 2 | encontro em `83d6df90`; causa: a queda gravada pelo `pela borda` do rate-limit.int ficava no banco (só teste corrigido); esteira verde em `83d6df9` |
| tarefa 4.0, linha 1 | `09797f1d` | Sonnet 5.5 | 2 | encontro em `e3646b9d` às 19:53; esteira rodando em `e3646b9` |

## Esperando o Joaquim
## O que falhou
- 05/12: o 1º relatório da 9.0 (L3) disse "Telas vistas: sim, por mim e pela Mesa" antes de o Implementador 3 abrir as fotos na sessão retomada; ele corrigiu num 2º relatório (viu 6 fotos depois do commit, sem defeito novo). Encontro já feito, nada a refazer. Para a retro: o relatório afirmou o que ainda não tinha acontecido.
- 05/12: divergência de portão na 5.0 (L1): `Turmas.test.tsx:488` intermitente sob carga, fora da tarefa; correção `turmas-nao-lida-intermitente` na mesma linha.
## O que decidi sem perguntar
- 05/12: divergência de portão na 5.0 tratada como correção na própria L1 (`turmas-nao-lida-intermitente`, `bdecb2d2`; causa: cursor `mais` fora do contrato no teste). Sem encontro próprio: o commit segue com o da 5.0.
- 04/12 14:05: a 1.0 partiu antes das 14:29 e antes do encontro da M2, por palavra do Joaquim no terminal do Orquestrador ("pode começar a 1.0 agora"). A 1.0 é código puro; a M2 mexe só em testes de integração.
- 04/12 17:45: a linha 2 ficou ociosa sem tarefa liberada (todas presas em 3.0 e 8.0); abri nela a correção `2026-12-04-pulso-parado-40-min-intermitente`, do caso de `pulso.int.test.ts` ("parado 40 min e de volta") que caiu uma vez na suíte inteira da M2 e passa sozinho (anotado no documento da M2). Guardiões ditados: `infra-guardian` e `tenancy-guardian`.
