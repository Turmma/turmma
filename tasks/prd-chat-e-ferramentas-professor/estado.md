# Estado da execução — chat-e-ferramentas-professor

## Agora
- **Espero:** linha 2, o `RELATÓRIO` do `Implementador 2` com a 2.0 (retomada depois da triagem; 1ª tentativa, porte grande, desde 22/12 ~18:10). Linha 3 ociosa: o resto espera a 2.0. Esteira da `develop` 51165891306 rodando sobre o pouso.
- **Devo ainda:** a 9.0, o lote retido 2 do `Arquiteto` (pedir quando a 7.0 começar). Segue sem corte em duas specs (Joaquim, 11:16).
- **Base:** `spec/chat-e-ferramentas-professor` em `45fd58ef` (regras 30 e 70 em `8fe3c892`; antes, `127e058b`, merge da `develop` com P1 + P3 + RF8 pousadas, `436fc721`)

## Concluídas
| Tarefa | Commit | Modelo | Rodadas | Observação |
|---|---|---|---|---|
| correção `2026-12-22-mutacoes-alternativas` | `eb617b53` | Sonnet 5.6 | 3 (test-engineer reprovou r1 e r2; ESCALADA e diagnóstico do Arquiteto) | linha 3; TODO.md com dono Orquestrador: JSDoc no --alternativas e nome de caso com ${…} lido como regex pelo -t |
| 1.0 | `afe75945` | Sonnet 5.6 | 1 (test-engineer e revisor-geral, 2) | linha 2; encontro passou depois do modo jogo; o Implementador 2 parou despachante e workers do compose de teste 2 deixados pelo andar antigo `educaia--specagentes--l2` |
| 8.0 | `d5eb6a77` | Sonnet 5.6 | 2 (test-engineer reprovou r1) | linha 3; `Para o Joaquim:` 2 linhas do TODO.md pedem aval para mudar as regras 30 e 70 (parada abaixo) |

## Esperando o Joaquim
- **Herdadas da F11, ainda abertas** (texto completo em `tasks/prd-agentes/estado.md`, "Esperando o Joaquim"): o motivo "Sem motivo registrado." da coordenação como lacuna da AIA (`TODO.md`); o TODO de Eu; o item 8 do `conformidade-reviewer` contra a D55; as 5 lacunas da AIA (tarefa 13.0); o ensaio da suspensão em todas as escolas; a imagem da volta à 8.0 no runbook. Nenhuma segura a F7.

- **22/12 10:50, as duas decisões da correção P1, antes de liberar o Tutor ao piloto** (`TODO.md`, "Da correção sem-resposta-por-registro, fora dela").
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

## O que decidi sem perguntar
- 22/12 ~18:10, 2.0: a `DIVERGÊNCIA` (desenho) do `Implementador 2` foi triada pelo `Arquiteto` como saída A, detalhe que a spec não previu, sem mudar o desenho, o PRD nem os critérios. A 2.0 leva o mínimo da web, provisório até a 5.0 (`.processo/divergencias/2_task-resposta.md`, linha 2). As edições em techspec §4, §7c e §9, cenarios §1, tasks.md, 2_task.md (2.9, com `frontend-reviewer` a mais), 5_task.md e 14_task.md vão no commit da tarefa. A §7c foi corrigida: a aba aberta antes do deploy recusa o 202 novo e mostra falha até recarregar; não cria uma conversa por envio.
