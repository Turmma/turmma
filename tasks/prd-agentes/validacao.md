# Validação — agentes (F11 mínima)

## Rodada 1 — 18/12/2026

**Escopo:** funcionalidade completa
**Commit validado:** `516e93c2`
**Veredito: APROVADA**

Lido: `docs/visao-produto.md`, `prd.md`, `techspec.md`, `cenarios.md`, `tasks.md`, `revisao-spec.md`, `estado.md`, o bloco F11 do
`ROADMAP.md`, as regras 00, 10, 20, 30, 40, 50, 60, 70 e 80, os 14 `N_task.md` (cabeçalho e "Revisões") e `achados/indice.md`.
Os testes rodaram no ambiente de teste 0 (`educa-teste`), reservado à validação pelo `estado.md`. Os workers dele foram parados para a
integração e voltaram de pé com o e2e (`--manter-ambiente`), como estavam no começo. A árvore terminou limpa em `516e93c2`.
O `node_modules` estava em dia com o `package-lock.json`, e não precisei de `npm ci`.

### 1. RF a RF

| RF | Situação | Código | Teste | Observação |
|---|---|---|---|---|
| RF1 | ATENDIDO | `packages/core/src/ia/task.ts:66` (`limiteDaExecucao` obrigatório); `gasto-da-execucao.ts` (`LimiteDaExecucao`); as 9 tarefas em `packages/core/src/ia/tasks/*.ts` (por exemplo `turno-do-tutor.ts:638`, `resumo-do-analista.ts:92`) | `tarefas.test.ts` ("%s declara o limite da execução…", "a tarefa sem `limiteDaExecucao` não compila", com `@ts-expect-error`) | passos e custo inteiros ≥ 1; sem o campo a tarefa não compila |
| RF2 | ATENDIDO | `llm-gateway.ts:708-716` (`conferirPasso`), chamado em `:656` (a vaga) e em `:673` (o menor no degrau do 429), fora do `try`; `limite-da-execucao.ts` (`passoCabe`, `custoDoPasso`, `PRECO_TETO_POR_PERFIL`) | `llm-gateway.test.ts`, describe "o limite da execução, conferido antes de cada passo" (um caso por limite e por saída: repetição, reserva, 429, menor do balde, preço que muda, modelo sem preço, primeira chamada já acima); `limite-da-execucao.test.ts` ("passoCabe…" na fronteira) | **mutação 1** (abaixo): 8 casos vermelhos |
| RF3 | ATENDIDO | `llm-gateway.ts:382` e `:478-495` (`readGastoAnterior` antes da primeira chamada); `ConsumoRepository.daExecucao` | `limite-da-execucao.int.test.ts` ("a reentrega do lote que voltou a `pendente` conta o que a primeira passada gastou…"); `consumo.repository.int.test.ts`; `limite-da-execucao.test.ts` ("InMemoryConsumo.daExecucao…", com o isolamento A e B) | |
| RF4 | ATENDIDO | `limite-da-execucao.ts` (`passosDoPiorCaminho`, `custoDoPiorCaminho`); os `custoMicros` das tarefas | `limite-da-execucao.test.ts` ("%s: o pior caminho ao preço-teto do perfil cabe no custo…", "os passos são 6… e 4…", "o pior caminho montado no gateway conclui sem corte"); `limite-da-execucao.int.test.ts` ("%s: todas as chamadas do pior caminho saem…" pelo processador, "com um passo a menos no limite, o mesmo caminho é cortado", e o Tutor com `assunto_delicado` gravando `atencao_humana`) | o preço-teto é premissa (`techspec.md` §12, `⚠️ NÃO VERIFICADO`), e a prova vale de fato só com a F5c, como o PRD aceita |
| RF5 | ATENDIDO | `llm-gateway.ts` (a linha de cada chamada que saiu fica em `gasto.chamadas`; o corte não deixa linha de chamada) | `limite-da-execucao.int.test.ts` ("cortada na terceira chamada: as duas que saíram ficam no consumo, com custo, e entram na soma do mês"); `llm-gateway.test.ts` (a soma das linhas ≤ limite) | |
| RF6 | ATENDIDO | `packages/shared/src/errors/messages.ts:44`; `apps/web/src/areas/aluno/tutor.ts:118`; `textos-da-governanca.ts:205`; `packages/shared/src/tutor/passageiros.ts:33`; o freio e o pacote excluem `falhou` | `limite-da-execucao.int.test.ts`, describe "o corte nas quatro superfícies" (a ferramenta, a proposta, o Analista e o Tutor: freio, pacote, chave nova, a mesma chave devolve a cortada); `Ferramenta.test.tsx`, `Conversa.test.tsx`, `tutor.test.ts`, `Analista.test.tsx` | Fotos lidas, com a execução servida como `falhou LIMITE_DA_EXECUCAO` pela rota, como no e2e: `.processo/vitrine/validacao-agentes/corte--professora-ferramenta--celular.png`, `corte--professora-conversa--computador.png`, `corte--aluno-tutor--computador.png` (a de `IA_INDISPONIVEL` com "Tentar de novo"), `corte--coordenacao-analista--celular.png`. Nenhuma mostra código cru. O "Hoje: 1 de 60" da foto do Tutor é efeito da rota forjada (no servidor a pergunta concluiu); o freio sem a cortada está provado na integração |
| RF7 | ATENDIDO | `apps/api/src/operacao/painel/painel.repository.ts:242` (contagem por `execucao_agente_no_limite_idx`); `execucao.processor.ts:304` (contador depois do `update`); `infra/grafana/alertas/ia-execucao-no-limite.yaml`; `docs/runbook.md:811` | `painel-leitura.int.test.ts` ("no dia 15, A tem 2 hoje e 3 no mês e B, 1…", com isolamento e o fuso); `painel-uso-ia.plano.int.test.ts` (o `EXPLAIN`); `tools/guardas/alerta-tem-runbook.test.ts`; `limite-da-execucao.int.test.ts` (a corrida: o contador a zero) | Fotos lidas: `operacao--uso-por-tarefa--computador.png` e `--celular.png` ("3 hoje · 3 no mês", "Ver por tarefa" com "Atividade objetiva" e "Classificação do material" em português). O disparo do alerta (`infra/test/alerta-da-execucao-no-limite.int.test.ts`) é do projeto `infra`, e quem o roda é a esteira |
| RF8 | ATENDIDO | `packages/core/src/ia/suspensao.repository.ts:56` (a porta lê a da escola e a de `escola_id` nulo); `llm-gateway.ts:364-366` (confere uma vez por pedido, antes da chamada); `apps/api/src/operacao/funcoes/*` (rotas, `@OperacaoRoute`, motivo pelo esquema estrito) | `operacao-funcoes.int.test.ts`; `operacao-funcoes-em-todas.int.test.ts` ("suspende a ferramenta em todas: o POST de A e o de B recusam `FUNCAO_SUSPENSA`…"); `tutor.int.test.ts` (`modeloEmVoo`: a que já roda termina, e a seguinte recebe `FUNCAO_SUSPENSA`); `agendamento.int.test.ts`, `classificacao.int.test.ts`; `e2e/operacao-funcoes.spec.ts` (sem confirmação não suspende) | **mutação 2**. Fotos lidas: `operacao--funcoes--computador.png`, `--celular.png`, `operacao--funcoes-dialogo--computador.png` (função, abrangência "646 escolas", efeito, motivo obrigatório de lista, botão desligado até escolher) |
| RF9 | ATENDIDO | `suspensao.repository.ts:56` (`isNull(escolaId)`) | `operacao-funcoes-em-todas.int.test.ts` ("a escola criada pelo painel depois da global a herda…") | **mutação 2**: esse caso ficou vermelho |
| RF10 | ATENDIDO | `suspensao-pela-turmma.repository.ts` (`retomar` só `escola_id = :id`; `retomarEmTodas` só `escola_id is null`); `GovernancaRepository` só toca a `suspensao_de_funcao` | `operacao-funcoes.int.test.ts` ("as duas; a coordenação retoma a dela: a da Turmma segue vigente…", "só a da Turmma; a coordenação tenta retomar: NAO_ENCONTRADO…"); `governanca.int.test.ts`; `entrega.int.test.ts` ("com as duas origens vigentes, retomar uma não libera a aprovação") | |
| RF11 | ATENDIDO | `apps/api/src/governanca/governanca.service.ts:92` (`suspensaoPelaTurmma` sem o apelido); `apps/web/src/areas/coordenacao/governanca/Agentes.tsx:225-226`; `textos-da-governanca.ts:178` | `governanca.int.test.ts`; `apps/api/test/contracts.test.ts:184-199` (nenhum esquema da Governança leva `suspensaPor`); `Agentes.test.tsx`; `e2e/agentes.spec.ts` | Foto lida com a adaptação suspensa pela Turmma na escola da vitrine: `.processo/vitrine/coordenacao--coordenacao-agentes--celular-2.png` ("Suspensa pela Turmma nesta escola desde 18/12/2026, 09:55", "Motivo: A função errou mais de uma vez. Só a Turmma retoma esta suspensão…", sem botão de retomar, e "Suspender esta função" da escola segue) |
| RF12 | ATENDIDO | a mesma porta (`estaSuspensa`) para as três origens; `aprovarLote` e `EntregaService.decidir` | `correcao.int.test.ts` (`describe.each` de `coordenacao`, `turmma_na_escola` e `turmma_em_todas`); `tutor.int.test.ts` ("a suspensão da Turmma (agentes, 2.0)", com o encaminhamento e o `atencao_humana` seguindo); `entrega.int.test.ts` | |
| RF13 | ATENDIDO | `funcoes.service.ts` (auditoria na mesma transação, só com a linha que nasceu ou foi devolvida; em todas, `saveEmTodasAsEscolas`); `packages/core/src/auditoria/acoes.ts:982`; `auditoria.repository.ts:60-69` (`listDaEscola` por `autorParaAEscola`) | `operacao-funcoes.int.test.ts` ("a coordenação lê a auditoria da escola: o autor é "Turmma"…"); `operacao-funcoes-em-todas.int.test.ts` (o gatilho que derruba a transação inteira); `autor-para-a-escola.test.ts`; `auditoria.int.test.ts` | |
| RF14 | ATENDIDO | `apps/api/src/entrega/entrega.service.ts:100-105` (`lock` da entrega e `exigirFuncaoAtiva` na mesma conexão, só ao aprovar); a tela, `entregas.ts` e `Time.tsx` | `entrega.int.test.ts` ("suspensa por %s, aprovar é FUNCAO_SUSPENSA…", "retomada a função (%s)…", "a versão aprovada antes da suspensão…", a corrida com `esperarNaTrava`); `Time.test.tsx`, `entregas.test.ts` | **mutação 3**: 12 casos vermelhos. Foto lida: `.processo/vitrine/professora--professor-time-assistente--celular-1.png` (sem Aprovar, com "Rejeitar…" e "Esta função está suspensa nesta escola: a versão adaptada só pode ser rejeitada.", sem dizer quem suspendeu) |
| RF15 | ATENDIDO | `apps/web/src/efeito-da-suspensao.ts:21` e `:30`, reexportado por `textos-da-governanca.ts` | `textos-da-governanca.test.ts` | Foto lida: `.processo/vitrine/coordenacao--coordenacao-agentes--nth-match-text-Suspender-esta-função-3--computador.png` (o diálogo da Adaptação diz que a pendente só se rejeita e que "A obrigação de adaptar continua sendo da escola") |
| RF16 | ATENDIDO | `docs/aia/adaptacao.md`, etapas 2 a 6 (12 riscos, cada um com mitigação e prova; 6.8 por dono: [advogado], [Joaquim], [pendente], [Gabriel]) | leitura do `conformidade-reviewer` na 13.0 (APROVADO) e a minha, da estrutura | |
| RF17 | ATENDIDO | `docs/aia/sinais-e-alertas.md`, etapas 2 a 6 do `resumo_e_alerta` (10 riscos; os sinais do Tutor marcados [pendente] F9) | idem | |
| RF18 | ATENDIDO | a seção "Suspensão numa escola" em tabela nas cinco AIAs (seis funções: `sinais-e-alertas.md` cobre duas); `docs/aia/README.md` (mapa chave → arquivo) | `tools/guardas/suspensao-nas-aias.test.ts` (verde) | as linhas "leitura do código" dizem o motivo, e os casos que faltam estão no `TODO.md` ("Casos que as duas AIAs apontam sem prova") |
| RF19 | ATENDIDO | `docs/aia/README.md:17-21`; `docs/agentes.md:198-212`; `docs/runbook.md:1731` ("Incidente: suspender uma função em todas as escolas", com suspender, confirmar, como a escola sabe e retomar) | leitura | dois textos ficaram presos ao estado de antes da 12.0 (menor, seção 4) |

Provas de mutação (cada uma restaurada com `git checkout -- <arquivo>`, e `git status` limpo depois):

| RF | Cláusula removida | Teste que ficou vermelho |
|---|---|---|
| RF2 | `llm-gateway.ts:713`, `if (passoCabe(…))` virou `if (true \|\| passoCabe(…))`: o passo sempre cabe | `llm-gateway.test.ts -t "limite da execução"`: 8 casos vermelhos (a repetição que estoura o custo, a fronteira, passos 2 com reserva, passos 2 com 429, passos 3, o menor mais caro, o menor do balde, a reserva mais cara) |
| RF8, RF9 | `suspensao.repository.ts:56`, `or(eq(escolaId), isNull(escolaId))` virou só `eq(escolaId)`: a porta ignora a suspensão em todas | `operacao-funcoes-em-todas.int.test.ts`: 2 vermelhos ("suspende a ferramenta em todas…", "a escola criada pelo painel depois da global a herda…") |
| RF14 | `entrega.service.ts:104`, `await exigirFuncaoAtiva(new SuspensaoRepository(tx), 'adaptacao')` removida | `entrega.int.test.ts`: 12 vermelhos (as três origens, as três retomadas, as duas origens juntas, o isolamento A e B nas três origens, a corrida com a trava) |

### 2. Regras de negócio, casos de borda e critério de pronto

| Item | Situação | Evidência |
|---|---|---|
| Regra: o limite é por tarefa, no código, e não por escola | cumprida | `task.ts:66`; o desvio da regra 30, item 8, está declarado (`techspec.md` §11) |
| Regra: o corte vem antes do gasto | cumprida | `conferirPasso` antes de `gasto.tentativas += 1` e de `chamarContando` (`llm-gateway.ts:656-657`); mutação 1 |
| Regra: suspender não apaga o que pessoa aprovou, e retomar não reprocessa nada | cumprida | `entrega.int.test.ts` ("a versão aprovada antes da suspensão… continua valendo"); `correcao.int.test.ts`; não há gatilho de reprocesso na retomada (`funcoes.service.ts`) |
| Regra: o encaminhamento de assunto delicado e o aviso de atenção humana não param (D36) | cumprida | `tutor.int.test.ts` (Turmma na escola e em todas); `limite-da-execucao.int.test.ts` (o pior caminho do Tutor com `assunto_delicado` grava `atencao_humana`) |
| Regra: o motivo da Turmma é de lista fechada | cumprida | `suspenderPelaTurmmaRequestSchema` estrito; o check `MOTIVOS_DA_TURMMA` na `0079`; `operacao-funcoes.int.test.ts` (motivo fora da lista é `ENTRADA_INVALIDA`); a tela mostra `NOME_DO_MOTIVO_DA_TURMMA` (foto do RF11) |
| Regra: a adaptação pendente com a função suspensa não chega ao aluno | cumprida | RF14 e mutação 3 |
| Borda: a classificação para no limite | coberta | `classificacao.int.test.ts` ("o corte da execução (`LIMITE_DA_EXECUCAO`) é definitivo… soma uma falha em cada uma das seções"); `painel-leitura.int.test.ts` (a classificação na contagem); `classificar-secoes.command.ts:130` |
| Borda: o turno do Tutor para no limite no meio da aula | coberta | `limite-da-execucao.int.test.ts` ("o turno do Tutor cortado…": a mensagem de indisponível e fora do freio); foto `corte--aluno-tutor--computador.png` |
| Borda: a Turmma suspende o Tutor em todas às 10h | coberta | `tutor.int.test.ts` (`modeloEmVoo`) |
| Borda: `correcao_de_objetiva` suspensa com lote pendente | coberta | `correcao.int.test.ts` (`describe.each` nas três origens); a Governança mostra quem suspendeu e o motivo (RF11) |
| Borda: virada do ano com função suspensa | coberta | `virada-do-ano.int.test.ts` ("a suspensão pela Turmma atravessa a virada do ano") |
| Borda: o preço muda no meio do mês | coberta | `llm-gateway.test.ts:3192` ("o preço muda entre duas chamadas: cada passo é conferido pelo preço vigente nele…") |
| Pronto: toda tarefa declara passos e custo, e o pior caminho cabe | cumprido | RF1 e RF4 |
| Pronto: a execução que passaria do limite para antes, avisa e não conta no freio | cumprido | RF2, RF5 e RF6 |
| Pronto: a Operação vê as paradas, e o alerta tem runbook | cumprido | RF7 |
| Pronto: a Turmma suspende e retoma pela aba Funções, com auditoria "Turmma"; vale no pedido, na fila e na escola criada depois | cumprido | RF8, RF9 e RF13; `e2e/operacao-funcoes.spec.ts` verde |
| Pronto: a coordenação vê e não retoma a da Turmma; a dela continua independente | cumprido | RF10 e RF11 |
| Pronto: a adaptação pendente só se rejeita, e nenhuma tela diz quem suspendeu | cumprido | RF14; `tools/guardas/suspensao-sem-autor.test.ts` verde; foto do professor |
| Pronto: as AIAs da adaptação e do Analista nas etapas 2 a 6, e as seis com "Suspensão numa escola" guardadas | cumprido | RF16 a RF18 |
| Pronto: `docs/lgpd.md`, `docs/modelo-de-dados.md`, runbook (volta da 4.0 e da 9.0, alerta, incidente), `docs/agentes.md`, `docs/aia/README.md`, `TODO.md` | cumprido | `docs/lgpd.md:113` e `:115`; `docs/runbook.md:811`, `:1731`, `:1760`, `:1792`; os testes `volta-da-f11.int.test.ts` e `volta-da-9-0.int.test.ts` verdes |
| Pronto: a carga `FASE=sala` e `FASE=reserva` sem `LIMITE_DA_EXECUCAO` | cumprido | registrada na 9.0 (`9_task.md:81`, 17/12/2026): 0 cortes no banco e no k6 nas duas fases, e p95 do turno sem diferença da base. Não repeti a carga |
| Pronto: o roteiro da demonstração conferido na 5.0 (passo 6) | cumprido | `5_task.md`; `e2e/roteiro-da-demonstracao.spec.ts` no diff da spec |
| Pronto do roadmap (F11, parte do piloto): "uma execução que passa do limite de passos ou de custo para e avisa, sem gastar mais" | cumprido | RF2, RF5 e RF6. Os outros dois "Pronto quando" do bloco F11 (o dia e a semana do Assistente, o Analista por evento) estão fora desta parte (PRD §3) e seguem abertos no roadmap |

### 3. Portão

Escopo da funcionalidade completa: não rodei suíte inteira, e a esteira é conferida no fechamento. Rodei isolado o que serve de evidência:

| Portão | Resultado |
|---|---|
| Unidade do limite: `tarefas.test.ts`, `limite-da-execucao.test.ts`, `llm-gateway.test.ts` | ✅ 357 passaram |
| Guardas e telas: `suspensao-nas-aias`, `suspensao-sem-autor`, `alerta-tem-runbook`, `passageiros`, `autor-para-a-escola`, `textos-da-governanca`, `tutor`, `Analista`, `Conversa`, `Ferramenta`, `Time`, `entregas` | ✅ 285 passaram |
| Telas da Operação e da Governança: `Agentes`, `Funcoes`, `Uso`, `textos-das-funcoes`, `Painel`, `packages/shared/src/operacao` | ✅ 188 passaram |
| Integração, lote 1: `limite-da-execucao.int` (31) e depois `classificacao`, `consumo.repository`, `painel-leitura`, `sem-resposta`, `operacao-funcoes`, `operacao-funcoes-em-todas`, `governanca`, `entrega`, `virada-do-ano`, `migracao-agentes`, `volta-da-f11`, `volta-da-9-0`, `painel-uso-ia.plano` | ✅ 31 + 321 passaram |
| Integração, lote 2: `tutor`, `correcao`, `artefato`, `contracts`, `architecture`, `operacao-isolamento`, `auditoria`, `agendamento` | ✅ 347 passaram |
| E2E: `operacao-funcoes.spec.ts`, `operacao-uso.spec.ts`, `agentes.spec.ts` (`chromebook` e `celular`) | ✅ 62 passaram |
| `npm run typecheck`, `npm run lint`, `npm run test`, `npm run test:e2e`, `npm run test:infra` | não rodados: esteira, conferida no fechamento |
| Esteira do GitHub | conferida no fechamento pelo Orquestrador (D79): não entra no veredito |
| Revisões com veto registradas e aprovadas | ✅ nos 14 `N_task.md`, todo revisor obrigatório tem rodada, e a última rodada de cada revisor com veto é APROVADO (a 12.0 foi à 4ª rodada, destravada pelo Joaquim) |

Nenhum teste rodado ficou vermelho fora das mutações.

### 4. Achados

**Críticos**
- nenhum

**Maiores**
- nenhum

**Menores**
- `tasks/prd-agentes/techspec.md:117-118`: o parágrafo "Ao implementar a 5.0" está duplicado, em duas versões que se contradizem. A 117 ainda diz "A Turmma retoma e avisa a escola", e a 118, que é a que o código segue (`textos-da-governanca.ts:178`), diz que a frase saiu. Correção: apagar a 117. Dono: Arquiteto (já está no `TODO.md`, pela recomendação do `revisor-geral` na 11.0).
- `docs/runbook.md:1748`, `:1754`, `:1781` e `docs/agentes.md:204`: dizem que "a aba Funções chega na tarefa 12.0" e mandam o operador ao `POST` cru. A aba existe e foi validada (RF8). Correção: apontar a aba Operação › Funções como o caminho, com a rota como alternativa. Dono: quem fechar a spec.
- `docs/aia/adaptacao.md` (6.5, linha "O texto da Governança"): cita `EFEITO_DA_SUSPENSAO.adaptacao` em `textos-da-governanca.ts`, e desde a 12.0 o texto mora em `apps/web/src/efeito-da-suspensao.ts`, reexportado. O ponteiro ainda funciona, mas leva ao arquivo errado. Correção: citar `efeito-da-suspensao.ts`. Dono: a próxima revisão da AIA.
- Recomendação de revisor que espera esta validação: o foco do "Tentar de novo" do Analista (`frontend-reviewer` 11.0, no `TODO.md`). Na foto `corte--coordenacao-analista--celular.png` o botão aparece e a mensagem tem texto. Não exercitei o foco. Segue no `TODO.md`, para a próxima tarefa que tocar `Analista.tsx`.

**Positivos**
- A spec escreveu por cenário a mutação que derruba cada teste, e as três que apliquei ficaram vermelhas onde a tabela dizia: vale repetir em toda funcionalidade com isolamento ou trava.
- "Ao implementar N.0" na Tech Spec manteve o desenho e o código juntos em 14 tarefas, e a divergência ficou registrada em vez de decidida em silêncio.

### 5. Conclusão

Os 19 RF estão ATENDIDOS, cada um com código e teste lidos, e os que têm tela com foto lida: Operação (Uso e Funções), Governança
(selo da Turmma e o diálogo da Adaptação), a entrega suspensa do professor, e o corte nas quatro superfícies. Nos três RF de maior
risco (o corte antes do passo, a suspensão em todas e a escola criada depois, a adaptação suspensa), a mutação deixou vermelho o
teste que devia pegá-la. As regras de negócio, os seis casos de borda e o critério de pronto estão cobertos. O processo está
íntegro: revisão da spec APROVADA na rodada 4, todo revisor com veto aprovado na última rodada, todo commit de código com
`(tarefa N.0)` ou `(correção …)`, e nenhum `Fora do processo:`. Só ficaram menores, de texto, que não mudam o veredito.

### 6. Pendências herdadas

| Pendência | Dono | Destino |
|---|---|---|
| `techspec.md:117`, o parágrafo duplicado da 5.0 | Arquiteto | `TODO.md` (já está) |
| `docs/runbook.md:1748`, `:1754`, `:1781` e `docs/agentes.md:204`: "a aba Funções chega na 12.0" | quem fechar a spec | `TODO.md` |
| `docs/aia/adaptacao.md` 6.5: o arquivo do `EFEITO_DA_SUSPENSAO` | quem revisar a AIA | `TODO.md` |
| O foco do "Tentar de novo" do Analista | próxima tarefa em `Analista.tsx` | `TODO.md` (já está) |
| O ensaio da suspensão em todas, com a meta de até 1 minuto (PRD §9) | Joaquim | `TODO.md`, antes do primeiro aluno real (já está) |
| Os itens [advogado], [Joaquim] e [pendente] e a revisão do Gabriel nas AIAs da adaptação e do Analista | Joaquim, Gabriel | portão da primeira escola real (`docs/aia/*.md`, 6.8) |
| O preço-teto do limite, não verificado (`techspec.md` §12) | F5c | `TODO.md` (já está) |
| A linha "em todas" da `suspensao_pela_turmma` sem rotina que a apague | F12 | `TODO.md` e `docs/lgpd.md:113` (já está) |
| Os casos por ponto de entrada que as AIAs ainda dizem "leitura do código" | próxima spec que tocar cada função | `TODO.md` (já está) |
| A fala "As discursivas de … estão corrigidas", com selo IA, ainda aparece no Time do professor (`professora--professor-time-assistente--celular-2.png`; D55). É de antes desta spec e já foi levada ao Joaquim | Joaquim | `estado.md`, "Esperando o Joaquim" |
