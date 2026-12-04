# Estado da execução — correcao-e-atencao

## Agora
- **Espero:** a palavra do Joaquim para pousar a F6d na `develop` (parada do passo 7, item 6), aberta em 04/12. Esteira verde em `f9cf411` (execução 47339385121); validação rodada 2 APROVADA; censo: 7 casos, todos fora da spec, no `TODO.md`.
- **Devo ainda:** com a palavra, o pouso do passo 8 (fetch e conferência da `develop`, árvores limpas, `npm audit --audit-level=high --omit=dev`, `maestri floor land`, push, `gh run watch` da esteira da `develop`). Depois: a linha 1 sai com `git worktree remove` e `git branch -d` (não é andar do Maestri); a linha 2, com `maestri floor delete "F6d correcao-e-atencao L2"`. Depois, a retro (`Arquiteto 2`) ao lado da próxima spec (D86).
- **Base:** `spec/correcao-e-atencao` no commit de fechamento, depois de `f9cf411d`

## Concluídas
- correção `2026-12-04-e2e-gabarito-perto-do-prazo` (linha 2, `f9cf411d`): só `e2e/professor-gabarito.spec.ts`, os casos :157 e :222 de ~14 s para 3 a 6 s; esteira verde; o censo de novo deu 7 casos, todos fora da spec.
- correção `2026-12-02-entrega-escrita-na-recorrecao` (linha 1, `10139f62`): só o teste da guarda de entrega mudou; encontro em `c7df3e82`.
| Tarefa | Commit | Modelo | Rodadas | Observação |
|---|---|---|---|---|
| 1.0 | `6bf1dc2c` | Sonnet 5.5 | test-engineer 4, demais 3 | duas correções de portão na linha antes (`f16359d8` ws, `c6975b06` EXPLAIN); `ESCALADA` do `revisor-geral` (rótulo "Substituída") resolvida com o diagnóstico do `Arquiteto` |
| 3.0 | `6b138294` | Sonnet 5.5 | test-engineer 2, demais 2 | linha 2; vitrine não abriu o lote (defeito anterior, vira a correção `2026-12-01-vitrine-apresentado-semeado`); divergência: frase e pista da anulada saem em vez de trocadas (techspec §4, cenarios §4), no TODO.md |
| 2.0 | `f44418da` | Sonnet 5.5 | todos 2 | linha 1; sem tela |
| correção `vitrine-apresentado-semeado` | `c6bc9b74` | Sonnet 5.5 | privacy, conformidade, frontend, tenancy, infra 1; test-engineer e revisor-geral 3 | linha 2; a semente da vitrine (`e2e/support/governanca.ts`) gravava `apresentado` antigo; não era dado real |
| correção `plano-da-trava-da-prova` | `7ac3f1a6` | Sonnet 5.5 | test-engineer e revisor-geral 2; infra, tenancy, privacy, conformidade 1 | linha 2; esteira vermelha em `9fe88d7` (execução 46789490901): o EXPLAIN semeava aplicações sem artefato e o planejador entrava por `atividade_aplicada_artefato_idx`; só teste |
| 4.0 | `4c9111a2` | Sonnet 5.5 | test-engineer e revisor-geral 3, demais 2 | linha 1; `ESCALADA` do test-engineer (sorteio das versões na prova no papel), resolvida pelo `diagnostico-4.md`; fora do plano: o `lockLote` da aprovação trava a aplicação antes do lote (techspec 5.2), senão 40P01; corrida de dois "Corrigir de novo" e `lote.recorrigido` ficam para a 6.0 (TODO.md) |
| 5.0 | `9ce53a70` | Sonnet 5.5 | todos 2 | linha 1; sem tela; divergências (techspec §4 e §7c, cenarios.md): a recorreção sem aprovado a substituir compara com o artefato; o bloco do runbook não rejeita o recorrigido pendente; TODO.md (seção da 5.0) e dois itens para a 10.0 |
| correção `encontro-9` | `523b61a7` | Sonnet 5.5 | tenancy, privacy, conformidade, test-engineer, infra 1; revisor-geral 2 | linha 2; conflito do encontro da 9.0 (`docs/lgpd.md`, `gabarito.repository.ts`): a 5.0 e a 9.0 mudaram `registrosDaAplicacao`; o merge automático deixou um teste contraditório em `recorrecao.int.test.ts` |
| 9.0 | `07bb4882` | Sonnet 5.5 | — | linha 2; encontro em `ff0c349d` depois da correção `encontro-9` |
| 10.0 | `2c89f69f` | Sonnet 5.5 | todos 2 | linha 2; 1ª rodada só com recomendações; o Maestri reiniciou na 2ª e ela foi refeita; encontro em `3dd49407`, push falhou (token do gh) |
| 6.0 | `2084628e` | Sonnet 5.5 | test-engineer e revisor-geral 2; tenancy, conformidade, infra, privacy 1 | linha 1; sem tela; encontro em `5e3ea4d2` |
| 7.0 | `a45aea5e` | Sonnet 5.5 | todos 2 (tenancy, conformidade, infra, privacy, test-engineer, revisor-geral) | linha 1; `BLOQUEIO` do Arquiteto (quem assina a contestação aceita com autor eliminado), respondido A em 04/12; retomada do zero; sem tela; encontro em `40b22b0b`, push falhou (token do gh) |
| 8.0 | `5823115a` | Sonnet 5.5 | test-engineer e revisor-geral 2; tenancy, privacy, conformidade, infra 1 | linha 1; sem tela; 42 de 43 mutações vermelhas na 1ª, o bloco da que ficou verde reapontado; encontro em `0b84e6c8`, push falhou (token do gh) |
| 12.0 | `7f5dd80f` | Sonnet 5.5 | todos 2 | linha 1; com tela (17 fotos); frontend-reviewer reprovou na 1ª (erro do envio da contestação abaixo da dobra a 360 px); encontro em `273dc371`, push falhou (token do gh) |
| 11.0 | `49d95fa9` | Sonnet 5.5 | todos 2 (frontend, privacy, conformidade, tenancy, infra, test-engineer, revisor-geral) | linha 1; com tela (19 fotos); encontro em `125b3798`, push falhou (token do gh) |
| 13.0 | `26375d11` | Sonnet 5.5 | conformidade, test-engineer, revisor-geral 1 | linha 1; sem tela; AIA da correção (etapas 2 a 6); 1ª rodada aprovada com oito recomendações; encontro em `e24b8e0c`, push falhou (token do gh); dois desencontros AIA × código para o Joaquim no TODO.md (lote pendente com a correção suspensa; marca leve abaixo do limiar sai em branco) |
| correção M1 `2026-12-04-explicacao-na-adaptada` | `0181684b` | Sonnet 5.5 | test-engineer, revisor-geral 2; conformidade, tenancy, pedagogia, privacy, infra, llm-integrator 1 | linha 1; validação rodada 1; encontro em `0181684b`, com push |
| correção M2 `2026-12-04-aprovar-com-correcao-suspensa` | `c795eed8` | Sonnet 5.5 | todos 2 (test-engineer, conformidade, tenancy, frontend, privacy, infra, revisor-geral) | linha 2; validação rodada 1; com tela (21 fotos); encontro em `396ae6a0`, com push; a AIA da adaptação (1.7, 1.9) contradiz o sistema, para o Joaquim no TODO.md |

## Esperando o Joaquim

### 04/12 — F6d: pouso na `develop`
Decisão: pousar a `spec/correcao-e-atencao` na `develop`, com o push.
Contexto: 13 de 13 tarefas; validação rodada 2 APROVADA (`validacao.md`); esteira verde em `f9cf411` (47339385121); censo do e2e sem caso da spec. Nenhum commit `Fora do processo:`. Lembrete: a AIA da adaptação (1.7, 1.9) diz o contrário do sistema sobre a entrega pendente com a função suspensa (`TODO.md`, dono: Joaquim, antes do primeiro aluno real).
Opções: A) pousar agora | B) esperar.
Recomendo: A.

### 04/12 07:40 — F6d validação, rodada 1 (APROVADA COM RESSALVAS, dois maiores)
Decisão: corrigir agora ou aceitar, uma a uma, as ressalvas M1 e M2 de `validacao.md` (seção 4).
Contexto: M1, a versão adaptada pedida depois da correção do gabarito herda a explicação da IA escrita para o gabarito anterior, sem marca (`adaptacao.command.ts`, `minha-atividade.service.ts:403`); nasce pendente e passa pela aprovação do professor. M2, a AIA da correção (1.7) diz que o lote pendente não se aprova com a função suspensa, só se rejeita; o código, `correcao.int.test.ts`, `EFEITO_DA_SUSPENSAO` e a decisão 14 do `docs/mvp-rapido.md` deixam aprovar. Toca a regra 70.
Opções: M1 — A) corrigir agora (`corrigir`: a adaptação descarta ou marca a explicação das questões com `gabarito_corrigido`, com caso em `explicacao.int.test.ts`) | B) aceitar até o piloto. M2 — A) vale a AIA: lote pendente de `correcao_de_objetiva` suspensa não se aprova, só se rejeita (código, teste e texto da governança) | B) vale o código: a AIA 1.7, 1.9 e 6.5 passa a dizer que o professor aprova ou rejeita | C) aceitar e decidir antes do primeiro aluno real (TODO.md).
Recomendo: M1 A, correção pequena, com o conserto e o teste já descritos, e é o único critério de pronto com exceção. M2 A, porque a suspensão existe porque a correção está sob suspeita, e aprovar a nota que ela produziu esvazia a suspensão; rejeitar continua aberto.
**Respondida em 04/12:** M1 A e M2 A ("vai no recomendando"). Correções `2026-12-04-explicacao-na-adaptada` (linha 1) e `2026-12-04-aprovar-com-correcao-suspensa` (linha 2), em paralelo; depois, a validação de novo.

### 02/12 05:45 — F6d tarefa 7.0 (BLOQUEIO do Arquiteto, linha 1)
Decisão: a contestação que nasce `aceita` quando o autor do último `gabarito_corrigido` foi eliminado — quem assina?
Contexto: o gatilho `contestacao_de_questao_decidida_por_da_equipe` (0073/0023) exige `decidida_por` da equipe existente; com o autor eliminado o insert cai (500). PRD e Tech Spec calam. Detalhe: `.processo/ordens/bloqueio-7.md` no checkout da linha 1.
Opções: A) assina com o `corrigido_por` e o gatilho novo confere igualdade com ele | B) `decidida_por` opcional na aceita | C) nasce `aberta` (viola RF3) | D) professor da turma (fabrica autoria)
Recomendo: A — autoria continua estrutural e fica mais forte; uma migration na 7.0.
**Respondida em 04/12:** A. Pedido de triagem ao `Arquiteto` (linha 1) para aplicar na techspec §3 e §5.5 e no cenarios.md, sem commit; depois, `PEDIDO de retomada` da 7.0.
Seguiu: a 10.0 na linha 2, que não toca §3 nem §5.5 (a triagem dela mexeu só na §4 e no cenarios §4). A linha 1 fica parada; 8.0, 12.0, 11.0 e 13.0 esperam a 7.0.
## O que falhou
- 04/12 ~01:00: o push do encontro da 10.0 falhou: token do `gh` inválido (HTTP 401), sem chave SSH. Não é parada: a spec anda local e as linhas a trazem por merge; o push e a esteira ficam para quando o Joaquim renovar o login (antes do pouso).
- 02/12: encontro da 9.0 (linha 2) em CONFLITO com a spec em `docs/lgpd.md` e `packages/core/src/atividade/gabarito.repository.ts` (a 5.0 e a 9.0 mudaram a mesma consulta); correção `encontro-9` na linha.
- 02/12 ~02:30: esteira VERMELHA em `9c7fa62` (execução 46809863442, integração 1/3): `entrega.int.test.ts:370` acha `.update(entrega)` em `packages/core/src/atividade/correcao-de-objetiva.repository.ts`, posto pela 4.0 (`4c9111a2`). Virou a correção `2026-12-02-entrega-escrita-na-recorrecao` na linha 1, ociosa depois do encontro da 5.0, antes da partida da 6.0.
- 01/12 ~23:00: esteira VERMELHA em `9fe88d7` (execução 46789490901, integração 1/3): o caso do EXPLAIN de `tutor-trava-da-prova.int.test.ts` (regra 80, item 10) saiu por `artefato_escola_ano_id_unico` em vez do índice da atividade aplicada pela turma; mesma família da `explain-extensao`. Virou a correção `2026-12-01-plano-da-trava-da-prova` na linha 2, ociosa, antes de qualquer partida de tarefa.
- 01/12 ~20:50: `ESCALADA` da Mesa na 1.0, com 2 reprovações seguidas do `revisor-geral` pelo rótulo "Substituída" (techspec §5.8, cenarios §4). Pedi o diagnóstico ao `Arquiteto`: vale a 1ª saída da ordem (a spec já pede o rótulo; a tarefa fez pela metade), e ele registrou texto e cor em `docs/interface.md`, que vai no commit da tarefa.
- 01/12 16:26: a partida da 1.0 atrasou 46 min. A vigia das 15:21 leu a hora certa, mas a seguinte só veio depois de o Joaquim cobrar; e o `maestri floor create` da linha 1 falhou três vezes (WSL `UtilAcceptVsock: accept4 failed 110`, "This workspace is not a git repository"), com o resto do CLI funcionando. Contornei com `git worktree add` no caminho que o Maestri usaria e `linhas.ts abrir 1`.
- 02/12 ~00:55: `ESCALADA` da `Mesa` na 4.0 (test-engineer, 2ª reprovação seguida: asserção dependente do sorteio das versões na prova no papel); diagnóstico do `Arquiteto` (`diagnostico-4.md`): a causa é o teste dar nome à Bia, não o desenho; retomada com ele e a ordem.


## O que decidi sem perguntar
- 04/12 ~00:30: o Joaquim foi dormir e delegou ("decide a melhor escolha por mim … só para quando for para pousar a spec"). Até o pouso, decisão de produto ou desenho fica comigo, pela recomendação do Arquiteto, registrada aqui; a única parada é o pouso.
- 02/12 05:43: as duas divergências de desenho (7.0 e 10.0) chegaram juntas; triei em paralelo, o `Arquiteto` no checkout da linha 1 e o `Arquiteto 2` (sem retro em curso) no da linha 2, cada um avisado de mexer só na sua seção da techspec.
- 01/12: `DIVERGÊNCIA` de portão na 1.0: o `npm audit` acusa 2 altas no `ws` 8.21.3 da raiz (GHSA-37g9-w4hg-h9qr, via `socket.io-adapter` do `apps/realtime`), fora dos arquivos da tarefa, e a `develop` não tem a subida. Virou a correção `2026-12-01-ws-audit` na linha 1 (passo 6), com `test-engineer` e `infra-guardian`, antes de retomar a tarefa.
- 01/12: a correção pronta não passou no portão porque a 1.0 inacabada estava na árvore (4 falhas de unidade da 1.0), e a 1.0 não passa sem a correção. A saída: a 1.0 sai da árvore numa cópia (`tar`, sem `stash`), a correção passa no portão e é commitada, e a 1.0 volta. O roteiro está em `.processo/ordens/ws-audit-com-a-1.0-fora.md`.
- 01/12 18:30: segunda `DIVERGÊNCIA` de portão na 1.0: o caso do EXPLAIN de `extensao.int.test.ts` vira com o volume que outros arquivos deixam no banco. O Implementador perguntou se limitava os casos da 1.0; não: é correção `2026-12-01-explain-extensao` na linha (o teste não pode depender do volume), com `test-engineer` e `infra-guardian`, pelo mesmo roteiro do `tar` (`.processo/ordens/explain-extensao-com-a-1.0-fora.md`).
- 01/12: o merge da `develop` (`689c036a`) trouxe código de `tools/processo/` da correção `processo-da-retro-f6b`; com `tools/renomear/mapas/` ainda no repositório, rodei o `reaplicar` no andar: não mudou nenhum arquivo, e a correção do merge ficou dispensada.
- 01/12: o Joaquim delegou ("decida pra mim") o corte das 13 tarefas; ficou uma spec só, como o `Arquiteto` recomendou: a contestação depende da correção do gabarito (RF4 leva ao RF2), e as duas já sobraram de dois cortes.
