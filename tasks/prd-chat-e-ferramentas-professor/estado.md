# Estado da execução — chat-e-ferramentas-professor

## Agora
- **Espero:** linha 1, o `RELATÓRIO` do `Implementador` com a 6.0 (1ª tentativa, porte grande, desde 23/12 10:12); linha 2, o do `Implementador 2` com a 7.0 (1ª, grande, 10:12); linha 3, o do `Implementador 3` com a correção `2026-12-23-apagar-rele-a-conversa` (do `TODO.md` da 10.0: apagar relê a conversa e a geração dela fica na memória da aba); o `Arquiteto` com o Joaquim, no terminal dele, sobre a medida da 9.0 (não reiniciar). A 15.0 espera a 7.0 (mesma `Conversa.tsx`) e a 6.0 (`docs/interface.md`), e entra antes da 9.0; a 11.0 espera a 9.0.
- **Devo ainda (fechamento):** o `TODO.md`, item (e), ainda diz "treze fatias": passa a catorze (correção `2026-12-22-e2e-decima-quarta-fatia`). Sem proteção de branch no GitHub, nada a trocar nos checks `e2e N/13`.
- **Devo ainda (23/12, Joaquim):** a D90 (`c528e590`) e a D91 (`e857b662`) estão na `develop`, sem push; vêm à spec no pouso. Depois do pouso da F7, abrir a X9 `specs-em-paralelo` antes da F7f (`TODO.md`).
- **Devo ainda (validação):** o terminal `Validador` saiu (`chdir(2) failed`, o checkout antigo sumiu); recriar pelo passo 3, apontado para o andar, antes do `/validar`.
- **Devo ainda (15.0):** tarefa nova do `Arquiteto` (`6c1ffbc3`), porte pequeno, com (a), (b) e o digitado no cartão da resposta do Joaquim à 14.0; espera a 10.0, corre com a 6.0 e a 11.0, nunca com a 7.0 nem a 9.0 (mesma `Conversa.tsx`); pode vir antes da 9.0 se esta esperar o lote retido. Detalhes fixados no `cenarios.md` §3: aviso "Feito pela IA: revise antes de usar com a turma."; em `/conversa`, a linha "Abrir a conversa do pedido"; fechado o cartão, o endereço muda.
- **Devo ainda:** a 9.0: o lote retido 2 está pronto (`cd168d1e`, correção `2026-12-23-lote-retido-2-da-d55`); ela parte só com a resposta do Joaquim ao `Arquiteto` e o commit dele no `tasks.md` ("antes da 9.0"). Segue sem corte em duas specs (Joaquim, 11:16). Ler a esteira 51250731392 (`f9c64fe`) no próximo encontro.
- **Base:** `spec/chat-e-ferramentas-professor` em `72551adb` (10.0 encontrada); esteira 51335067672 rodando em `6c1ffbc`; ler no próximo encontro

## Concluídas
| Tarefa | Commit | Modelo | Rodadas | Observação |
|---|---|---|---|---|
| correção `2026-12-22-mutacoes-alternativas` | `eb617b53` | Sonnet 5.6 | 3 (test-engineer reprovou r1 e r2; ESCALADA e diagnóstico do Arquiteto) | linha 3; TODO.md com dono Orquestrador: JSDoc no --alternativas e nome de caso com ${…} lido como regex pelo -t |
| 1.0 | `afe75945` | Sonnet 5.6 | 1 (test-engineer e revisor-geral, 2) | linha 2; encontro passou depois do modo jogo; o Implementador 2 parou despachante e workers do compose de teste 2 deixados pelo andar antigo `educaia--specagentes--l2` |
| 8.0 | `d5eb6a77` | Sonnet 5.6 | 2 (test-engineer reprovou r1) | linha 3; `Para o Joaquim:` 2 linhas do TODO.md pedem aval para mudar as regras 30 e 70 (parada abaixo) |
| 2.0 | `66cf7ea5` | Sonnet 5.6 | 2 (todos aprovados na 2ª) | linha 2; DIVERGÊNCIA de desenho triada pelo Arquiteto (saída A) antes; telas vistas, sem conversa com mensagens |
| correção `2026-12-22-base-fixa-acima-do-teto` | `d7747b48` | Sonnet 5.6 | 1 (todos aprovados) | linha 3; esteira 51167106821 vermelha em `b84b419` (40006 B > 40000 B, depois de `8fe3c892`); folga agora de 55 B, no TODO.md para a retro |
| 12.0 | `d6f436b8` | Sonnet 5.6 | 2 (todos aprovados nas duas) | linha 2; DIVERGÊNCIA de portão no meio (faltava a `d7747b48` na linha), resolvida com a spec trazida, sem correção nova; sem tela |
| 3.0 | `1a912195` | Sonnet 5.6 | 2 (test-engineer reprovou r1) | linha 2; DIVERGÊNCIA de desenho triada como detalhe (`for no key update`); sem tela; `Para o Joaquim:` o DELETE não vai à `main` antes da 13.0 (aviso, abaixo) |
| 13.0 | `128f90cc` | Sonnet 5.6 | 2 (test-engineer reprovou r1) | linha 2; sem tela; aviso: o caso das FKs set null em `apps/worker/test/expurgo-da-escola.int.test.ts:1764` caiu por prazo em 2 de 5 rodadas (no `TODO.md`) |
| correção `2026-12-23-gitleaks-historico-acima-do-prazo` | `ae24edba` | Sonnet 5.6 | 2 (revisor-geral e test-engineer, 2) | linha 2; esteira 51228544336 e 51250731392 vermelhas pelo caso do histórico; o caso saiu, entraram dois em `gitleaks.int.test.ts` e `scripts.test.ts`; encontro em `63aa3a2a` |
| 4.0 | `31a63a14` (`b61de964` + correção `2026-12-23-encontro-4`) | Sonnet 5.6 | 3 (infra-guardian; privacy-guardian e revisor-geral reprovaram r1) | linha 1; 2 fotos pelo Implementador, sem frontend-reviewer; encontro deu CONFLITO em `docs/lgpd.md` com a 13.0, resolvido mantendo as duas; encontro em `132b6fd5`; pendência levada à 14.0 (Devo ainda) |
| 5.0 | `245fff80` (`f9a90314` + correção `2026-12-23-encontro-5`) | Sonnet 5.6 | 2 (test-engineer reprovou r1); correção em 1 | linha 3; 14 fotos (Implementador e Mesa); 4 vermelhos e2e do celular eram o Docker trocando a rede da máquina (correção de processo no `TODO.md`, dono Orquestrador); encontro deu CONFLITO com a 4.0 em `Conversa.tsx` e no teste da API, resolvido; encontro em `fdd68718` |
| 14.0 | `0bef2788` | Sonnet 5.6 | 2 (revisor-geral reprovou r1; frontend-reviewer AJUSTES r1) | linha 1; 16 fotos (Implementador e Mesa); `Para o Joaquim:` 3 linhas do `TODO.md` (parada abaixo); encontro em `87330be1` sem conflito |
| 10.0 | `09bfd240` | Sonnet 5.6 | 2 (test-engineer reprovou r1) | linha 1; 17 fotos (Implementador e Mesa); `Para o Joaquim:` 8 linhas do `TODO.md` (parada abaixo) e o pedido de `/corrigir`, que partiu na linha 3; encontro em `72551adb` sem conflito |

## Esperando o Joaquim

- **23/12 ~11:00 — F7 9.0, a medida da D55, no terminal do `Arquiteto`** (aguardando o Joaquim lá; não reiniciar o `Arquiteto`)
  - Decisão: como a 9.0 conta, na medida da saída, o pedido recusado antes do modelo, e se as recusas de hoje que barram pedido legítimo continuam todas.
  - Contexto: a §7b da `techspec.md` manda manter toda recusa de hoje e admite até 3 legítimas barradas; a regra de hoje já barra 8 no lote retido 2 da entrada (`cd168d1e`).
  - Segue sem esperar: a 6.0, a 7.0, a correção da linha 3 e, depois da 7.0 e da 6.0, a 15.0. Só a 9.0 e a 11.0 (que espera a 9.0) esperam.

- **23/12 10:13 — F7 10.0, as oito linhas `Para o Joaquim:`** (`TODO.md`, "Da chat-e-ferramentas-professor, tarefa 10.0, fora dela")
  - Decisão: (1) o diálogo de apagar diz "nas próximas noites" em vez de "na próxima noite"? (2) "Criado nesta conversa" na linha do artefato de ano encerrado? (3) cancelar o renomear aborta o `PATCH` no ar? (4) a frase do ano encerrado avisa que o texto vai junto? (5) o texto levado ao Início se mantém sem turma confirmada no ano novo? (6) levar o rascunho não enviado e focar "Começar uma nova" quando o ano encerra por releitura? (7) "Só conversar" recusado pelo ano deixa de ficar marcado? (8) voltar à conversa que recebeu o 409 puxa o foco e leva o texto?
  - Contexto: textos e comportamentos fixados no `prd.md` (RF4, "Virada do ano") e no `cenarios.md` §3; mudar qualquer um é mudar a spec. (1) é do `privacy-guardian`: o expurgo vai em lotes com `skip locked`, e a linha travada fica para a noite seguinte.
  - Opções: em cada uma, manter a spec | mudar, pelo `Arquiteto`, numa tarefa nova ou dobrada na 15.0.
  - Recomendo: (1) mudar, porque o texto passa a dizer o que o expurgo faz; (2) a (8) manter: a spec já cobre o RF4, e a virada do ano acontece uma vez por ano. Recomendação do Orquestrador, sem triagem do `Arquiteto`.
  - Segue sem esperar: a 6.0 (lateral), a 7.0 (mensagem longa) e a correção da linha 3 (apagar relê a conversa), que não mudam nenhum desses textos nem comportamentos.

- **23/12 ~08:20 — F7 14.0, as três linhas `Para o Joaquim:`** (`TODO.md`, "Da chat-e-ferramentas-professor, tarefa 14.0, fora dela") — *respondida 23/12 ~08:55: Joaquim aprovou as três recomendações. (a) e (b) vão ao `Arquiteto` (spec e tarefa nova ou dobrada numa pendente, com a ordem no `tasks.md`); (c) só acompanhar no piloto, sem mudança*
  - Decisão: (a) o aviso fixo "É um rascunho" na linha do artefato da conversa continua, ou passa a um texto que vale em todo estado? (b) quando o cartão aberto em `/conversa` já mandou gerar e chega o `202` do pedido, a tela troca de endereço (como hoje) ou fica onde está? (c) a professora que ocupa sozinha as 4 vagas `ferramenta` da escola: só acompanhar no piloto?
  - Contexto: (a) `conformidade-reviewer`: o texto segue "rascunho" depois de a atividade ser revisada e aplicada, e "rascunho" já marca o PDF adaptado pendente; trocar é mudar a spec (14.3, `cenarios.md` §3). (b) `frontend-reviewer`: hoje a tela vai à conversa nascida e o cartão fica em `/conversa`, só por "Voltar ao pedido"; muda `docs/interface.md` 1.1 e o `14_task.md`. (c) `infra-guardian`: agora a geração é por conversa.
  - Opções: (a) manter | trocar por texto neutro, pelo `Arquiteto`. (b) manter a troca | não trocar enquanto o cartão de `/conversa` gera, pelo `Arquiteto`. (c) só acompanhar no piloto | limitar por professor agora.
  - Recomendo: (a) trocar por texto que vale em todo estado; (b) não trocar, junto com o cartão que perde o digitado no `202` (mesma raiz, `TODO.md`); (c) só acompanhar. Recomendação do Orquestrador, sem triagem do `Arquiteto`.
  - Segue sem esperar: a 10.0 (renomear e apagar pela tela, e a conversa de ano encerrado só leitura), que não toca o texto da linha do artefato, a troca de endereço no `202` nem a fila de ferramentas.
- **Herdadas da F11, ainda abertas** (texto completo em `tasks/prd-agentes/estado.md`, "Esperando o Joaquim"): o motivo "Sem motivo registrado." da coordenação como lacuna da AIA (`TODO.md`); o TODO de Eu; o item 8 do `conformidade-reviewer` contra a D55; as 5 lacunas da AIA (tarefa 13.0); o ensaio da suspensão em todas as escolas; a imagem da volta à 8.0 no runbook. Nenhuma segura a F7.

- **22/12 10:50, as duas decisões da correção P1, antes de liberar o Tutor ao piloto** — *respondida 23/12: o Joaquim delegou, e as duas passam a contar como "sem resposta", sem o motivo (D91, `e857b662` na `develop`), com o parecer do `conformidade-reviewer`; a correção avulsa `tutor-sem-resposta-sempre-conta` está no `TODO.md`, dono Orquestrador, e parte com par livre sem tirar a F7 do caminho* (`TODO.md`, "Da correção sem-resposta-por-registro, fora dela").
  - Decisão: (a) a pergunta cortada pela prova que abre depois de o modelo responder (`TUTOR_PAUSADO_EM_AVALIACAO`) fica fora do que o professor vê? (b) `LIMITE_DIARIO_DO_TUTOR` e `PACOTE_DO_TUTOR_ESGOTADO` continuam fora da contagem de "sem resposta"?
  - Contexto: em (a), se era a única pergunta do aluno, ele some da supervisão, embora a conversa tenha ido ao modelo (D8, D47; regra 70, item 4). Em (b), o freio é conferido de novo no worker, e a pergunta aceita e recusada ali some da supervisão. Os dois comportamentos são anteriores à correção; a correção só os tornou visíveis no registro.
  - Opções: manter como está | passar a contar como "sem resposta" (mostrar ao professor).
  - Recomendo: (a) e (b) passarem a contar, porque o tutor nunca é invisível ao professor; decidir com o `conformidade-reviewer`.
  - Segue sem esperar: tudo. Só a liberação do Tutor a uma escola do piloto espera.

- **22/12 ~17:40, pouso da correção sem-resposta-por-registro (P1 + P3 + RF8)** — *respondida: Joaquim mandou pousar; pousada em `436fc721`, push feito, `develop` trazida à spec em `127e058b`*
  - Decisão: pouso na `develop` o andar "Correção sem resposta do Tutor" (`0b27ae05`, `7c9e9db2`, `ebf66d35`)?
  - Contexto: as três correções foram conferidas, a árvore está limpa e a esteira deu verde em `ebf66d35` (51123212249). A 2.0 da F7 espera a P3 na `develop`, e o resto da F7 espera a 2.0. As duas decisões de 10:50 (Tutor ao piloto) continuam abertas e não seguram o pouso.
  - Opções: pousar agora | esperar
  - Recomendo: pousar agora, porque destrava a 2.0 e, por ela, a F7 inteira.
  - Segue sem esperar: nada; nenhuma tarefa parte antes do pouso.

- **22/12 ~17:40, F7 8.0: aval para mudar as regras 30 e 70** — *respondida: aval aos dois; aplicado pelo `Arquiteto` em `8fe3c892`* (`TODO.md`, "Da chat-e-ferramentas-professor, tarefa 8.0", as duas primeiras linhas)
  - Decisão: (a) `packages/core/src/conformidade/**` entra nos `paths:` de `.claude/rules/30-camada-ia.md`? (b) a linha "Checagem" do item 2a de `.claude/rules/70-conformidade-cne.md` passa a citar `packages/core/src/conformidade/d55.test.ts`?
  - Contexto: a 8.0 moveu a política da D55 de `propor-ferramenta.ts` para `packages/core/src/conformidade/d55.ts`. Quem abre só esse arquivo não recebe a regra 30 (`revisor-geral` e `llm-integrator`), e o teste novo não aparece na checagem do item 2a (`conformidade-reviewer`). A tarefa não podia tocar arquivo de regra.
  - Opções: aval aos dois (o `Arquiteto` aplica no andar da spec) | só a um | a nenhum
  - Recomendo: aval aos dois, porque só põem os ponteiros no lugar novo do código, sem mudar o que a regra exige.
  - Segue sem esperar: tudo; nenhuma tarefa da F7 depende disso.

## O que falhou
- 23/12 ~05:05, encontro da linha 3 (5.0, `f9a90314`): CONFLITO com a 4.0 em `apps/web/src/areas/professor/assistente/Conversa.tsx` e `.../api/assistente-e-entregas.test.ts`. Correção `encontro-5` na linha (frontend-reviewer, privacy-guardian, conformidade-reviewer). Também: a 5.0 deixou no `TODO.md`, dono Orquestrador, a correção de processo dos e2e que caem quando o Docker troca a rede da máquina.
- 23/12 ~02:45, encontro da linha 1 (4.0, `b61de964`): CONFLITO em `docs/lgpd.md` com a spec. Correção `encontro-4` na própria linha (guardião: `privacy-guardian`).
- 23/12 ~01:50, esteira VERMELHA em `927eea1` (51228544336), integração 1/3: `tools/guardas/gitleaks.int.test.ts` › o histórico do próprio repositório passa, estourou 60 s (o histórico cresce). Correção `2026-12-23-gitleaks-historico-acima-do-prazo` na linha 2, antes de qualquer partida.
- 22/12 ~20:30, esteira 51167106821 vermelha em `b84b419`: `base-fixa.test.ts`, a base fixa de contexto passou a 40006 B (teto 40000 B) com a Checagem mais longa do item 2a da regra 70 (`8fe3c892`, aval do Joaquim). O `Arquiteto` não rodou a suíte (a linha 2 corria). Correção `2026-12-22-base-fixa-acima-do-teto` na linha 3.

## O que decidi sem perguntar
- 22/12 ~18:10, 2.0: a `DIVERGÊNCIA` (desenho) do `Implementador 2` foi triada pelo `Arquiteto` como saída A, detalhe que a spec não previu, sem mudar o desenho, o PRD nem os critérios. A 2.0 leva o mínimo da web, provisório até a 5.0 (`.processo/divergencias/2_task-resposta.md`, linha 2). As edições em techspec §4, §7c e §9, cenarios §1, tasks.md, 2_task.md (2.9, com `frontend-reviewer` a mais), 5_task.md e 14_task.md vão no commit da tarefa. A §7c foi corrigida: a aba aberta antes do deploy recusa o 202 novo e mostra falha até recarregar; não cria uma conversa por envio.
- 22/12 ~21:15, 12.0: a `DIVERGÊNCIA` (portão) do `Implementador 2` era só a falta da `d7747b48` na linha 2 (`base-fixa.test.ts`). Sem correção nova: `PEDIDO de retomada` para ele mesmo trazer a spec com `git merge --ff-only` (91fb62fb → 94e02af2, nenhum arquivo da 12.0 tocado) e seguir com portão, Mesa e commit.
- 22/12 ~22:15, 3.0: a `DIVERGÊNCIA` (desenho) do `Implementador 2` foi triada pelo `Arquiteto` como detalhe, sem mudar desenho nem critério: `for share` vira `for no key update` nas conclusões da resposta (3.0) e do cartão (4.0), por deadlock entre duas conclusões, sondado em Postgres descartável. Registrado sem commit na linha 2 (techspec §5 itens 3 e 4, cenarios §2, 3_task 3.3, 4_task 4.3, tasks.md), que vai no commit da 3.0. Código já feito: nada a corrigir.
- 22/12 ~23:30, 3.0: a linha `Para o Joaquim:` do `Implementador 2` (o `docs/lgpd.md` promete apagar na noite seguinte, e isso só vale com a 13.0) foi tratada como aviso, sem parada: não há opção a escolher, a ordem já está no `tasks.md` (13.0, "Ordem de entrega") e a F7 pousa inteira, com a 13.0, que partiu agora na linha 2. Avisado ao Joaquim no terminal.
- 22/12 ~23:50, 5.0: a `DIVERGÊNCIA` (portão) do `Implementador 3`: os 20 casos de e2e da 5.0 levam a suíte a 2576, acima do teto de 2561 das 13 fatias (`tools/ci/esteira.test.ts`). Correção `2026-12-22-e2e-decima-quarta-fatia` na linha 3, pelo `Implementador 3` reiniciado, com o remédio do `docs/runbook.md` ("Esteira vermelha no e2e") e o precedente `tasks/correcoes/2026-12-06-e2e-decima-terceira-fatia.md`; os arquivos da 5.0 ficam na árvore, fora da revisão e do commit. Depois, retomada da 5.0.
- 23/12 ~00:40, 5.0: correção da 14ª fatia conferida na linha 3 (`4cdcfd18`, seis aprovados na 1ª rodada, árvore só com a 5.0); sem encontro próprio. Os 4 vermelhos sem causa provada em `e2e/professor-ferramentas.spec.ts` (celular), do 1º portão da correção, vão à 5.0, que é dona do spec.
