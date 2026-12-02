# Estado da execução — correcao-e-atencao

## Agora
- **Espero:** o `RELATÓRIO` da linha 1 (`Implementador`/`Mesa`, checkout `…--l1`, ambiente 1): tarefa 5.0 (grande), 1ª tentativa, desde 02/12 ~01:50; e o da linha 2 (`Implementador 2`/`Mesa 2`, checkout `…--l2`, ambiente 2): tarefa 9.0 (grande), 1ª tentativa, desde 02/12 ~01:50.
- **Devo ainda:** a linha 1 não é andar do Maestri (o `floor create` falhou, abaixo): no fim, sai com `git worktree remove` e `git branch -d`, não com `maestri floor delete`. Abrir outra linha do mesmo jeito se o Maestri continuar falhando. Ao `TODO.md`, no fechamento (do relatório da correção da vitrine): fixtures da API com o mesmo `apresentado` inválido; resumo da vitrine que não bate com o ao vivo (a foto da validação mostra); `afterEach` do relógio falso.
- **Base:** `spec/correcao-e-atencao` em `6503a4a7` (depois da 4.0); esteira verde em `96014ba` (execução 46798177023); a da 4.0 roda, veredito no próximo encontro

## Concluídas
| Tarefa | Commit | Modelo | Rodadas | Observação |
|---|---|---|---|---|
| 1.0 | `6bf1dc2c` | Sonnet 5.5 | test-engineer 4, demais 3 | duas correções de portão na linha antes (`f16359d8` ws, `c6975b06` EXPLAIN); `ESCALADA` do `revisor-geral` (rótulo "Substituída") resolvida com o diagnóstico do `Arquiteto` |
| 3.0 | `6b138294` | Sonnet 5.5 | test-engineer 2, demais 2 | linha 2; vitrine não abriu o lote (defeito anterior, vira a correção `2026-12-01-vitrine-apresentado-semeado`); divergência: frase e pista da anulada saem em vez de trocadas (techspec §4, cenarios §4), no TODO.md |
| 2.0 | `f44418da` | Sonnet 5.5 | todos 2 | linha 1; sem tela |
| correção `vitrine-apresentado-semeado` | `c6bc9b74` | Sonnet 5.5 | privacy, conformidade, frontend, tenancy, infra 1; test-engineer e revisor-geral 3 | linha 2; a semente da vitrine (`e2e/support/governanca.ts`) gravava `apresentado` antigo; não era dado real |
| correção `plano-da-trava-da-prova` | `7ac3f1a6` | Sonnet 5.5 | test-engineer e revisor-geral 2; infra, tenancy, privacy, conformidade 1 | linha 2; esteira vermelha em `9fe88d7` (execução 46789490901): o EXPLAIN semeava aplicações sem artefato e o planejador entrava por `atividade_aplicada_artefato_idx`; só teste |
| 4.0 | `4c9111a2` | Sonnet 5.5 | test-engineer e revisor-geral 3, demais 2 | linha 1; `ESCALADA` do test-engineer (sorteio das versões na prova no papel), resolvida pelo `diagnostico-4.md`; fora do plano: o `lockLote` da aprovação trava a aplicação antes do lote (techspec 5.2), senão 40P01; corrida de dois "Corrigir de novo" e `lote.recorrigido` ficam para a 6.0 (TODO.md) |

## Esperando o Joaquim
## O que falhou
- 01/12 ~23:00: esteira VERMELHA em `9fe88d7` (execução 46789490901, integração 1/3): o caso do EXPLAIN de `tutor-trava-da-prova.int.test.ts` (regra 80, item 10) saiu por `artefato_escola_ano_id_unico` em vez do índice da atividade aplicada pela turma; mesma família da `explain-extensao`. Virou a correção `2026-12-01-plano-da-trava-da-prova` na linha 2, ociosa, antes de qualquer partida de tarefa.
- 01/12 ~20:50: `ESCALADA` da Mesa na 1.0, com 2 reprovações seguidas do `revisor-geral` pelo rótulo "Substituída" (techspec §5.8, cenarios §4). Pedi o diagnóstico ao `Arquiteto`: vale a 1ª saída da ordem (a spec já pede o rótulo; a tarefa fez pela metade), e ele registrou texto e cor em `docs/interface.md`, que vai no commit da tarefa.
- 01/12 16:26: a partida da 1.0 atrasou 46 min. A vigia das 15:21 leu a hora certa, mas a seguinte só veio depois de o Joaquim cobrar; e o `maestri floor create` da linha 1 falhou três vezes (WSL `UtilAcceptVsock: accept4 failed 110`, "This workspace is not a git repository"), com o resto do CLI funcionando. Contornei com `git worktree add` no caminho que o Maestri usaria e `linhas.ts abrir 1`.
- 02/12 ~00:55: `ESCALADA` da `Mesa` na 4.0 (test-engineer, 2ª reprovação seguida: asserção dependente do sorteio das versões na prova no papel); diagnóstico do `Arquiteto` (`diagnostico-4.md`): a causa é o teste dar nome à Bia, não o desenho; retomada com ele e a ordem.


## O que decidi sem perguntar
- 01/12: `DIVERGÊNCIA` de portão na 1.0: o `npm audit` acusa 2 altas no `ws` 8.21.3 da raiz (GHSA-37g9-w4hg-h9qr, via `socket.io-adapter` do `apps/realtime`), fora dos arquivos da tarefa, e a `develop` não tem a subida. Virou a correção `2026-12-01-ws-audit` na linha 1 (passo 6), com `test-engineer` e `infra-guardian`, antes de retomar a tarefa.
- 01/12: a correção pronta não passou no portão porque a 1.0 inacabada estava na árvore (4 falhas de unidade da 1.0), e a 1.0 não passa sem a correção. A saída: a 1.0 sai da árvore numa cópia (`tar`, sem `stash`), a correção passa no portão e é commitada, e a 1.0 volta. O roteiro está em `.processo/ordens/ws-audit-com-a-1.0-fora.md`.
- 01/12 18:30: segunda `DIVERGÊNCIA` de portão na 1.0: o caso do EXPLAIN de `extensao.int.test.ts` vira com o volume que outros arquivos deixam no banco. O Implementador perguntou se limitava os casos da 1.0; não: é correção `2026-12-01-explain-extensao` na linha (o teste não pode depender do volume), com `test-engineer` e `infra-guardian`, pelo mesmo roteiro do `tar` (`.processo/ordens/explain-extensao-com-a-1.0-fora.md`).
- 01/12: o merge da `develop` (`689c036a`) trouxe código de `tools/processo/` da correção `processo-da-retro-f6b`; com `tools/renomear/mapas/` ainda no repositório, rodei o `reaplicar` no andar: não mudou nenhum arquivo, e a correção do merge ficou dispensada.
- 01/12: o Joaquim delegou ("decida pra mim") o corte das 13 tarefas; ficou uma spec só, como o `Arquiteto` recomendou: a contestação depende da correção do gabarito (RF4 leva ao RF2), e as duas já sobraram de dois cortes.
