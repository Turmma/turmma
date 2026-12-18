# Estado da execução — agentes

## Agora
- **Espero:** o Joaquim: a palavra do pouso da F11 e as perguntas abertas em "Esperando o Joaquim". A validação foi APROVADA na rodada 1, a esteira está verde em `516e93c`, e as linhas estão fechadas (`linhas.ts fechar`). Os andares L1 a L3 saem depois do pouso. A vigia está desligada
- **Devo ainda:** a M1 da retro espera a F7. As cinco respostas do Joaquim (abaixo). Não liberar o Tutor a escola entre a 8.0 e a 11.0 (do relatório da 9.0). (A observação do histograma e do contador de falha de `daExecucao` foi no `PEDIDO` da 10.0, 18/12.)
- **Base:** `spec/agentes` com o commit de fechamento; esteira verde em `516e93c` (execução 50297532492)

## Concluídas
| Tarefa | Commit | Modelo | Rodadas | Observação |
|---|---|---|---|---|
| 1.0 | `77a5581d` | Sonnet 5.5 | 3 (revisor-geral); os outros 2 | linha 2; `Para o Joaquim:` sem parada (ver "O que decidi sem perguntar") |
| correção `2026-12-16-linhas-da-conta-em-eu-descem` | `4a884973` | Sonnet 5.5 | frontend, tenancy, privacy, conformidade, infra 1; test-engineer e revisor-geral 2 | linha 1; encontro 17/12, spec em `ad085d10`; esteira verde em `bf52454`; `Para o Joaquim:` abriu parada (abaixo) |
| 8.0 | `9159dea0` | Sonnet 5.5 | 2 (todos os sete) | linha 3; encontro 17/12, spec em `6f041fe4` |
| 2.0 | `fa134549` | Sonnet 5.5 | 2 (todos os seis) | linha 2; encontro 17/12, spec em `de382832`; `Para o Joaquim:` sem parada (ver "O que decidi sem perguntar") |
| correção `2026-12-17-pedagogia-reviewer-e-a-discursiva` | `a0ca28d7` | Sonnet 5.5 | test-engineer e revisor-geral 3; os outros 1 | linha 1; encontro 17/12, spec em `b1d23403`; achou o item 8 do `conformidade-reviewer` (parada abaixo) |
| 3.0 | `4a28d630` | Sonnet 5.5 | test-engineer e revisor-geral 2; os outros 1 | linha 1; encontro 17/12, spec em `c0ca5da8` |
| 6.0 | `f4a8b62c` | Sonnet 5.5 | 2 (todos os sete) | linha 2; encontro 17/12, spec em `3be38999`; `Para o Joaquim:` sem parada nova (ver "O que decidi sem perguntar") |
| 4.0 | `7eff9e16` | Sonnet 5.5 | 2 (todos os seis) | linha 1; encontro 17/12, spec em `c0887c3f`; arquivos além dos previstos nas Divergências; 7 linhas no `TODO.md`, nenhuma com dono Joaquim |
| 13.0 | `4a2acdb6` | Sonnet 5.5 | conformidade 1; test-engineer e revisor-geral 2 | linha 2; encontro 17/12, spec em `1ef5e028`; `Para o Joaquim:` abriu parada (abaixo) |
| 14.0 | `c8536e1e` | Sonnet 5.5 | 2 (todos os seis) | linha 2; encontro 17/12, spec em `eb9ca527`; `Para o Joaquim:` com o ensaio (abaixo) |
| 5.0 | `4f2ead05` | Sonnet 5.5 | test-engineer e revisor-geral 2; os outros 1 | linha 1; encontro 17/12, spec em `dc1f2c2f`; divergência do "avisa a escola" em triagem; editou o `5_task.md` com Python e `sed -i` antes da seção "Revisões" existir (para a retro) |
| correção `2026-12-17-retomada-da-turmma-sem-aviso` | `6bbc96d6` | Sonnet 5.5 | test-engineer e revisor-geral 3; os outros 2 | linha 2; encontro 17/12, spec em `bd2ebd33`; e2e 3x passou antes da última troca de palavra, o portão depois |
| 7.0 | `2c619177` | Sonnet 5.5 | 2 (todos os sete) | linha 1; cortada pelo modo jogo (08:20) e retomada às 17:24 na mesma sessão; encontro 17/12, spec em `f532b791` |
| 11.0 | `5140c71c` | Sonnet 5.5 | test-engineer e revisor-geral 2; os outros 1 | linha 2; encontro 17/12, spec em `e8ca9609`; 3 linhas no `TODO.md`, nenhuma com dono Joaquim |
| 9.0 | `dcf48b60` | Sonnet 5.5 | conformidade 3 (REPROVADO 1ª e 2ª, ESCALADA, `diagnostico-9`: a Saída 2 do runbook sai); test-engineer 3; revisor-geral 3; os outros 3 | linha 1; encontro 17/12, spec em `47ce560d`; `Para o Joaquim:` abriu parada (abaixo) |
| correção `2026-12-17-material-pronto-some-na-esteira` | `086a2cec` | Sonnet 5.5 | test-engineer e revisor-geral 2; os outros 1 | linha 1; encontro 18/12, spec em `0d9baac5`; causa fora da 11.0 (a leitura da tela saía na rede lenta), só e2e mudou |
| 12.0 | `6124c743` | Sonnet 5.5 | frontend-reviewer 4 (AJUSTES 1ª a 3ª, `BLOQUEIO`, destravado pelo Joaquim); test-engineer e revisor-geral 4 (`ESCALADA` na 2ª, `diagnostico-12`); os outros 4 | linha 2; encontro 18/12, spec em `5c735c1d`; `Para o Joaquim:` abriu parada (acima), que não segura a 10.0 |
| 10.0 | `a736200e` | Sonnet 5.5 | 2 (todos os sete; frontend-reviewer AJUSTES na 1ª) | linha 1; encontro 18/12, spec em `796768bb`; levou o histograma e o contador de `daExecucao` do `TODO.md`; o alerta de `ia.gasto.leitura_falhas` ficou como divergência registrada (`TODO.md`) |

## Esperando o Joaquim
## 18/12 ~09:40 — F11, pouso
Decisão: pouso a `spec/agentes` na `develop`, com o push?
Contexto: validação APROVADA na rodada 1 (`tasks/prd-agentes/validacao.md`, 19 de 19 RF, sobre `516e93c2`), sem críticos nem maiores. A esteira está verde em `516e93c` (execução 50297532492), e dali à ponta só mudou documento. O censo deu 9 casos acima de dois terços do prazo, nenhum em arquivo que a spec alterou e nenhum acima de 90%: virou dívida da develop no `TODO.md`. Não há commit `Fora do processo:`. A `develop` do GitHub não andou.
Opções: pousar agora | esperar
Recomendo: pousar; tudo verde, e as perguntas abertas abaixo não dependem do pouso.
Segue sem esperar: nada (o pouso é da própria spec).

## 18/12 ~09:40 — F11, validação (pendência herdada, D55)
Decisão: a fala "As discursivas de … estão corrigidas", dita pelo Assistente no balão com o selo IA (`apps/web/src/areas/professor/artefatos/entregas.ts:62`, `falaDaEntrega`), vira correção agora, ou fica no `TODO.md`?
Contexto: o Validador a viu na foto `professora--professor-time-assistente--celular-2.png` e a levou ao Joaquim (`validacao.md`, seção 6). É de antes desta spec, e o `conformidade-reviewer` a registrou na 6.0 e na 7.0 (`TODO.md:6040` e `:6069`, dono Arquiteto): pode ser lida como se a IA tivesse corrigido (D55). A sugestão dele é "Você corrigiu as discursivas de …", com um teste que prenda a frase.
Opções: correção em andar próprio (`correcao/*`) depois do pouso, antes da F7 | deixar no `TODO.md` para a próxima tarefa que mexer em `entregas.ts`
Recomendo: correção logo depois do pouso; toca a regra 70, a troca é de uma frase com teste, e a demonstração mostra essa tela.
Segue sem esperar: o pouso, porque a fala já está na `develop`.

## 18/12 ~08:00 — F11, tarefa 12.0 (`Para o Joaquim:` do relatório)
Decisão: a linha da suspensão pela coordenação mostra "Sem motivo registrado." na Operação. Isso vira lacuna da AIA (D60)?
Contexto: `TODO.md:6095`, "Da agentes, tarefa 12.0". O motivo da escola é opcional, e a tela está certa como está. O `conformidade-reviewer` diz que não bloqueia; é pergunta de produto sobre o procedimento de suspensão.
Opções: deixar como está, com o motivo da coordenação opcional e a linha no `TODO.md` | registrar como lacuna nas AIAs, para fechar antes do primeiro aluno real
Recomendo: deixar como está; não toca as regras 10, 20 ou 70 por si, e a revisão das AIAs antes do primeiro aluno real é o momento de decidir se o motivo passa a ser obrigatório.
Segue sem esperar: a 10.0 (a aba Uso com as execuções no limite, e o alerta), que não lê nem mostra motivo de suspensão.

## 18/12 01:35 — F11, tarefa 12.0 (limite: frontend-reviewer reprovou 3 vezes seguidas)
Decisão: você destrava o limite para a 12.0 ir à rodada 4 com a correção do frontend-reviewer, ou a 12.0 faz o commit como está e o defeito vira correção logo depois?
Contexto: na r3, os outros seis revisores aprovaram, e o frontend-reviewer deu AJUSTES NECESSÁRIOS (sem veto) com um bloqueante. No celular, com termo na busca, o 1º toque num botão de função se perde: a caixa das achadas sai do DOM no blur (`Funcoes.tsx:140`, `if (!aberta) return null`), a página sobe e o toque erra o botão. É regressão da parte B do `diagnostico-12`. Achados em `tasks/prd-agentes/achados/12_task.md:605` (checkout da linha 2). A Mesa 2 não fez o commit.
Opções: destravar; o Implementador 2 aplica a correção exigida (abaixo de 768 px a caixa fica com `md:hidden` em vez de sair do DOM; o teste de unidade confere a classe; um caso e2e `celular` onde um único toque em "Suspender nesta escola" abre o diálogo; a frase em `docs/interface.md`, na `techspec.md` §9 (e) e no comentário de `Funcoes.tsx`), e a Mesa 2 faz a rodada 4 | fazer o commit da 12.0 como está (AJUSTES não tem veto) e abrir uma correção na linha com o bloqueante
Recomendo: destravar; a correção é pequena e está escrita, e fazer o commit de uma regressão conhecida no celular para consertar depois custa mais rodadas.
Segue sem esperar: nada; a 10.0 não corre junto com a 12.0, e o limite é da própria tarefa.
Respondida 18/12: "destrava a 12.0 para a rodada 4". Linha `destravado` em `.processo/ordens/rodadas.md` da linha 2; o Implementador 2 aplica a correção exigida pelo frontend-reviewer na r3.

## 17/12 23:05 — F11, tarefa 9.0 (de onde sai a imagem da volta "só até a 8.0")
Decisão: antes do deploy da agentes, como o plantão consegue a imagem que volta o código só até a 8.0?
Contexto: a 9.0 tirou a Saída 2 do runbook; com escola na lista de perguntas do Tutor cortadas, a volta vai só até o código da 8.0, e além disso sobe ao Joaquim (`docs/runbook.md`, "Voltar o código depois da agentes 9.0"). Se a agentes subir num deploy só, a imagem anterior já é de antes da 8.0. Linha no `TODO.md` ("tarefa 9.0, rodada 3"), dono Joaquim, "antes do deploy da agentes".
Opções: o deploy ganha um ponto de volta intermediário (a 8.0 sobe antes da 9.0) | o runbook diz como obter a imagem (qual tag ou commit construir) e como achar quem decide fora do horário
Recomendo: o runbook; um deploy intermediário só para isso é caro, e construir a imagem de um commit nomeado resolve; o prazo é antes do deploy da agentes.
Segue sem esperar: a correção da esteira na linha 1, a 12.0 na linha 2 e a 10.0 (alertas e painel), que não muda em nenhuma das opções.

## 17/12 — F11, correção `2026-12-16-linhas-da-conta-em-eu-descem` (`4a884973`)
Decisão: as duas linhas do `TODO.md` com dono Joaquim ficam para a próxima tarefa que mexer em Eu, ou viram correção agora?
Contexto: `TODO.md:5980` (nome da escola cortado com reticências na linha de apoio de Eu, a 360 px e a partir de 1024 px, e mais cedo com letra ampliada); `TODO.md:5983` (sem e2e entre 768 e 1023 px). Custo já dito no desenho do `Arquiteto 2`: a 360 px "Como estou indo" começa abaixo das quatro linhas.
Opções: deixar no `TODO.md`, com o momento "próxima tarefa que mexer em Eu" | correção na linha 1 depois da do `pedagogia-reviewer`
Recomendo: deixar no `TODO.md`; nenhuma toca as regras 10, 20 ou 70, e as duas pertencem à próxima tarefa que abrir a tela.
Segue sem esperar: a correção do `pedagogia-reviewer` na linha 1 (não mexe em Eu) e as tarefas 2.0 e 8.0 nas linhas 2 e 3 (não tocam a tela do aluno); depois, 3.0 e 6.0 (Operação e adaptação, não tocam Eu).

## 17/12 — F11, `.claude/agents/conformidade-reviewer.md` item 8
Decisão: corrigir agora o item 8 do `conformidade-reviewer`, que contradiz a D55?
Contexto: o item diz "Sem nota proposta em discursiva e redação (D46). A IA entrega devolutiva formativa; …"; a D55 veda devolutiva, nota, conceito e pré-correção da IA em discursiva e redação (sobram rubrica, organização do lote e correção cega). Lista de guardião com veto, presa por medida exata em `__fixtures__/revisores-antes/`. Achado pela correção `2026-12-17-pedagogia-reviewer-e-a-discursiva` (`a0ca28d7`).
Opções: correção numa linha livre, com o texto da D55 e da regra 70 item 2a, atualizando a fixture | tarefa própria depois da F11
Recomendo: corrigir agora; o guardião segura a regra 70, e texto que libera o que a D55 proíbe é pior que lacuna.
Segue sem esperar: 3.0 e 6.0 (não mudam revisor nem discursiva).

## 17/12 — F11, tarefa 13.0 (AIAs da adaptação e do resumo e alerta)
Decisão: o que fazer com as cinco lacunas que as AIAs acharam (todas de antes da F11), no `TODO.md`, seção "Da agentes, tarefa 13.0"?
Contexto: (1) a conferência da versão adaptada compara só o número de alternativas (`conferencia.ts`, `adaptar-atividade.ts`); (2) o tempo adicional da versão adaptada não muda o relógio da prova online (nada em `apps/api/src/atividade/` lê `tempoExtraPercentual`); (3) `AVISO_DA_JUSTIFICATIVA` diz "para o Assistente refazer" e nada reenvia a justificativa; falta a lista de motivos antes do primeiro aluno real; (4) o Analista (`resumo_e_alerta`) não faz nada que o código não faça e não tem mínimo de questões nem de alunos: continua IA ou vira regra fixa (como a D88)?; (5) a atividade gerada por IA chega ao aluno sem selo IA (`Atividade.tsx`; regra 70 item 4a, D58).
Opções: por item, corrigir agora numa linha livre | deixar no `TODO.md` com momento
Recomendo: (5) e a frase de (3) agora, numa correção na linha livre (o 5 toca a regra 70); a lista de motivos de (3) antes do primeiro aluno real; (2) por ora dizer na entrega que o tempo se concede por aluno, e o relógio na próxima spec que mexer na adaptação; (1) a mesma spec decide comparar o texto, e até lá a aprovação do professor cobre; (4) regra fixa, como a D88, até haver dado que justifique IA.
Segue sem esperar: 5.0 (Governança da suspensão) e 14.0 (seção "Suspensão numa escola" nas AIAs, guarda, runbook): nenhuma muda em alguma das opções.

## 17/12 — F11, tarefa 14.0 (o ensaio da suspensão em todas)
Decisão: o ensaio da suspensão em todas as escolas, com a meta de até 1 minuto da decisão à primeira recusa (PRD §9), fica para antes do primeiro aluno real, como está no `TODO.md` (dono: Joaquim) e nas AIAs?
Contexto: a 14.0 (`c8536e1e`) escreveu o procedimento de incidente no runbook; o ensaio é passo humano, na produção ou no staging.
Opções: manter o momento "antes do primeiro aluno real" | ensaiar antes do pouso da F11
Recomendo: manter; a F11 não leva aluno real, e o ensaio pede o ambiente do piloto.
Segue sem esperar: todas as tarefas.

- 16/12 12:45, a retro da F6f: o `Arquiteto 2` espera "aprovo" ou os números recusados de M1, M2, M3 e P1, no terminal dele. Segura o `criar-tasks` da F11. Respondida: "aprovo" (A1–A7, M1, M2, M3, P1), retro em `508a6725` na `develop`.

## O que falhou
- 18/12 ~00:00: a 12.0 escalou na r2 (frontend-reviewer, test-engineer e revisor-geral reprovaram duas vezes seguidas). Antes disso, a tarefa passou de 4 horas sem a 1ª rodada, por causa de uma queda do e2e no celular que o Implementador 2 tratou como corrida do ambiente com uma trava no suporte. O `diagnostico-12` mostrou que a trava não fecha, porque o banco do e2e é dividido em paralelo: a escrita "em todas" passa pela rota, e as travas voltam ao HEAD. Para a retro: a correção por trava no suporte do e2e entrou sem diagnóstico e custou duas rodadas.

## O que decidi sem perguntar
- 17/12 ~07:40: a triagem do `Arquiteto` da divergência da 5.0 ("A Turmma retoma e avisa a escola." contra o runbook) deu detalhe que a spec não previu, sem parada: a frase vira "Só a Turmma retoma esta suspensão, e este aviso sai desta página quando ela retomar." e o runbook ganha o aviso humano. Correção na linha 2; o `falhaDoResumo` sai da 7.1 e vai com ela, e a 7.0 (linha 1) foi avisada e mudou o "Fora do escopo" do `7_task.md`.
- 17/12 ~04:00: o `Para o Joaquim:` da 6.0 não abriu parada: selo e aviso da coordenação são da 7.0; `EFEITO_DA_SUSPENSAO` e roteiro são da 5.3/5.4 (em "Devo ainda"); `docs/mvp-rapido.md` item 14 só ganhou uma frase "Depois (F11, 6.0)" sem mudar a decisão (conferi o diff); as duas linhas novas do `TODO.md` não têm dono Joaquim (a fala "As discursivas de … estão corrigidas" encosta na D55: ofereci ao Joaquim juntá-la à correção do item 8 do `conformidade-reviewer`).
- 17/12 ~03:20: o relatório da 3.0 contou dois desvios de processo: editou a tabela de testes do `3_task.md` com script Python (só células; conferi a seção "Revisões" intacta) e parou os workers do compose de teste para a integração rodar (é o `educa-teste-1`, da própria linha; a linha 2 usa o `educa-teste-2`). Sem ação; fica para a retro.
- 17/12: os relatórios da 8.0 ("não liberar o Tutor a escola nenhuma entre a 8.0 e a 11.0"; "a branch não vai à produção entre a 8.0 e a 9.0") e da 2.0 ("não chega a escola real antes da 5.0 e da 7.0"): sem parada nem ação; a `spec/agentes` só pousa na `develop` depois das 14 tarefas e da validação, e nada dela vai à demo ou à produção antes. As duas linhas do `TODO.md` da 2.0 têm dono Arquiteto (a do `Painel.tsx` vai como observação no `PEDIDO` da 5.0).
- 16/12 23:40: o `Para o Joaquim:` do relatório da 1.0 (linha 2, `77a5581d`) não abriu parada: as cinco divergências (cerca da `suspensao_de_funcao` na 2.4; `mvp/tables.ts` intocado; arquivos além dos previstos; lgpd do operador; `porFuncaoEData`) são de implementação e não contradizem decisão do Joaquim, e as duas linhas novas do `TODO.md` têm dono Arquiteto (rotina da linha global antes da F12) e quem abrir o staging (a 0079 na lista de migrations).
- 16/12 ~19:05: `DIVERGÊNCIA` (portão, RF21) da linha 2 na 1.0: a correção já estava na spec; o `Implementador 2` traz a spec por `merge --ff-only` (linha sem commit próprio, sem arquivo em comum) e repete o portão. Sem correção nova.
- 16/12 ~19:00: esteira VERMELHA em `de2f252` (execução 49882033741) só no RF21 de `revisores.test.ts`, que a `0fcc1508` corrigiu e já está na spec (`1e876796`): sem correção nova; confiro no próximo veredito.
- 16/12: o modo jogo (16:49) fechou as duas linhas no meio; na volta, `PEDIDO de retomada` às duas, nas sessões retomadas (linha 1: portão depois da ordem r1; linha 2: 1.0 do início).
- 16/12: `DIVERGÊNCIA` (portão) na correção do lote retido: `revisores.test.ts:336` vermelho desde a retro (`508a6725`). Correção do portão na linha 1, antes de retomar; par reiniciado no checkout da linha.
- 16/12 09:17: a F7 abriu primeiro (16/12 08:03, pela ordem do roadmap) e o `Arquiteto` parou antes do PRD: a D84 põe a F11 mínima antes. O Joaquim trocou para a F11; apaguei o andar da F7 e a branch `spec/chat-e-ferramentas-professor` (só tinha o meu commit de abertura).
- 16/12 09:17: o `maestri floor create` copiou para este andar o `retro.md` da F6f, ainda sem commit no térreo (o `Arquiteto 2` a escreve); apaguei a cópia daqui, e o original segue no térreo.
- 16/12 15:51: o merge da `develop` (retro da F6f) leva `.ignore`, que não é `.md`; dispensei a correção do `reaplicar` (passo 8) porque o arquivo só lista a pasta `docs/aia/ouro-retido/`, sem nome do produto.
