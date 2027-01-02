# Validação — specs-em-paralelo (X9)

## Rodada 1 — 02/01/2027

**Escopo:** funcionalidade completa
**Commit validado:** `b9e5fd2dfbb34296475b9f25b8f9c6d369493511`
**Veredito: REPROVADA**

A ferramenta (RF3 a RF19) está atendida. O que reprova é a prova da parte A do PRD: a F7f não foi escrita durante a
construção da X9 (RF2), e a proposta dela, com o motivo, não está no `estado.md` (RF1).

### 1. RF a RF

Caminhos sem pasta são de `tools/processo/`. Nenhum RF tem tela: a foto não se aplica (em `apps/web` só mudaram testes).

| RF | Situação | Código | Teste | Observação |
|---|---|---|---|---|
| RF1 | PARCIAL | `.claude/skills/seguir/passos/11-duas-specs.md:8-19`: os três critérios, o motivo em uma linha, a confirmação e "Sem candidata, diga isso" | `harness/seguir.test.ts:233` em diante (RF1.1, um termo por frase) | O texto está lá e testado. Falta a outra prova que o PRD pede: "a proposta da F7f no `estado.md`". O registro de 27/12 só traz a resposta do Joaquim, sem o motivo de ser a F7f |
| RF2 | NÃO ATENDIDO | nenhuma evidência | nenhuma (RF2.1 é prova da validação) | `tasks/prd-ferramentas-do-professor/` só tem `prd.md`, no térreo, no andar e nas três linhas. Não há andar nem branch dela, local ou no GitHub, e o último commit na pasta é `2e93ee49`, de 22/12. O `estado.md` não tem hora de Tech Spec nem de revisão aprovada. As 12 tarefas já terminaram. A frase do bloco único de perguntas está no passo 11, sem teste; a medida dela o PRD deixa para o primeiro par real |
| RF3 | ATENDIDO | `estado.ts:475` `podeGerarTarefas` | `estado.test.ts:588-716`: atual construindo, parte; toda concluída, recusa; pousada sem retro, recusa; com a retro na branch, parte | A retro só na `develop`, ou só no andar da outra, não basta: há caso para cada uma |
| RF4 | ATENDIDO | `.claude/skills/criar-tasks/SKILL.md`, "A retro que chega depois" | `harness/textos-do-criar-tasks.test.ts` ("a seção da retro que chega depois diz quando aplicar, a quê, e o que não muda") | |
| RF5 | ATENDIDO | `maquina.ts:137` `ocupacoes`, `:152` `recusaDaLinhaDeOutra`; `linhas.ts:467` `partirComAMaquina` | `maquina.test.ts:75-157`; `maquina.int.test.ts` C3 e a máquina reiniciada; `prioridade.int.test.ts` C1; `espera.int.test.ts` C2 | Corridas em processos separados, nas duas ordens. Mutação abaixo |
| RF6 | ATENDIDO | `prioridade.ts:32` `specAtual`, `:125` `recusaDaSeguinte`, `:182` `quemAvisar`; `espera.ts:55` | `prioridade.test.ts` (RF6.1 a 6.4, 6.13, 6.17 a 6.20, 6.24, 6.25); `prioridade.int.test.ts` (RF6.5, C9 a C11); `espera.test.ts` (RF6.6 a 6.14) | O RF6.5 compara as linhas em curso antes e depois: nenhuma muda |
| RF7 | ATENDIDO | `plano.ts:67` `comoSeTocam`; `prioridade.ts:93` `recusaDoToque` | `prioridade.test.ts:295-355`: um caso por motivo, com o texto inteiro da recusa, e o par que parte | |
| RF8 | ATENDIDO | `linhas.ts:845` `linhasDoQuadro`; `prioridade.ts:159` `marcasDaSeguinte` | `espera.int.test.ts:131` (RF8.1, lido dos dois andares); `espera.test.ts:449-547` (RF8.2) | O caso tira a marca quando a `develop` já tem o arquivo |
| RF9 | ATENDIDO | `migrations.ts:129` `gerar`, `:169` `conferir`, `:382` `juntar`; `tools/guardas/diario-de-migrations.ts:79`; `maquina.ts:289` `decisao`; `tools/ci/banco-do-ambiente.ts:110` | `packages/core/src/db/juntar-migrations.int.test.ts`; `packages/core/src/db/esquema-e-banco.int.test.ts`; `tools/guardas/diario-de-migrations.test.ts`; `migrations.test.ts` e `migrations.int.test.ts`; `maquina.int.test.ts` (RF9.16); `pouso.test.ts:334` (RF9.17); `tools/ci/banco-do-ambiente.int.test.ts` | Postgres real: a migration pulada sem erro, a guarda que a acusa e a aplicação depois do `juntar`. Mutação abaixo |
| RF10 | ATENDIDO | `pouso.ts:171` `somaSemVerde`, `:316` `semValidacaoQueValha`, `:342`, `:372`, `:392` | `pouso.test.ts:225-231`, `:573-661`, `:665-790`; `pouso.int.test.ts` (RF10.15, C5, C6, C8, C12); `harness/textos-do-pouso.test.ts` | O `pegar` confere de novo depois de tomar a vez (C8) |
| RF11 | ATENDIDO | `git-hooks/juncao-de-documento.ts:126`; `.gitattributes`; `prepare` no `package.json` | `juncao-de-documento.int.test.ts` (52 casos em merge real, nos quatro documentos e no `CLAUDE.md`) | Mutação abaixo |
| RF12 | ATENDIDO | `base-fixa.ts:35`; `git-hooks/pre-commit:6`; `git-hooks/pre-merge-commit:6`; `registrar-decisao/SKILL.md` | `base-fixa.test.ts`; `base-fixa.int.test.ts` (RF12.1 a 12.4); `harness/textos-da-maquina.test.ts` | Medido hoje (RF12.7): 39.114 B de 40.000, folga de 886 B. Cinco linhas de índice pedem 500 B |
| RF13 | ATENDIDO | `tools/ci/medir.ts:22` `fatiasDoE2e`; `.github/workflows/ci.yml:36-55`, `:174-202`; `esteira.ts` | `tools/ci/medir.test.ts` (RF13.1); `tools/ci/esteira.test.ts:397` (RF13.2); `esteira.test.ts` (RF13.3) | O `npm run ci:medir` de hoje dá 14 fatias. Na execução 53285798837 o `medir` passou e nasceram os jobs `e2e 1/14` a `e2e 14/14` |
| RF14 | ATENDIDO | `tools/testes/duracao-dos-casos.ts:262`; `tools/ci/medir.ts:27` `minutosDoVerificar` | `tools/testes/duracao-dos-casos.test.ts` (RF14.1 a 14.3); `duracao-dos-casos.int.test.ts`; `tools/ci/medir.test.ts` (RF14.4) | |
| RF15 | ATENDIDO | `lista.ts:148` `conferirLista`; `criar-tasks/SKILL.md`, "Antes de mostrar a lista" | `lista.test.ts:78-187`: a lista da F7 acusada, com a saída inteira; a de `telas-do-professor` passa | Menor 3 sobre a lista da própria X9 |
| RF16 | ATENDIDO | `tempo.ts:113` `somar`, `:164` `tempo`; `retro/SKILL.md` | `tempo.test.ts:31-199`; `harness/textos-dos-papeis.test.ts` | O comando rodou sobre o registro real da X9 e separou as três linhas por motivo |
| RF17 | ATENDIDO | `maquina.ts:245` `dono`, `:315` `parada`; `vigia.ts:159`, `:218`; `vigia-pre-run.sh`; `.claude/hooks/contexto-inicial.sh` | `dois-orquestradores.int.test.ts`; `vigia.test.ts` (RF17.1 a 17.7); `maquina.int.test.ts` (RF17.9, 17.10); `espera.test.ts:434` (RF17.8); `harness/textos-dos-papeis.test.ts` | A prova dos dois terminais Maestro está no `estado.md`, em 01/01 |
| RF18 | ATENDIDO | `prioridade.ts:125` | `linhas.test.ts`, `linhas-sinal.test.ts`, `estado.test.ts`, `vigia.test.ts`; `prioridade.test.ts:174` (RF18.2, as partidas da F7) | Lido o diff dos testes: uma asserção invertida, a do merge limpo na correção avulsa. Está registrada no `cenarios.md`, RF18.1, e vem da RF10.17 |
| RF19 | ATENDIDO | `ensaio-de-teste.ts` | `ensaio-de-duas-specs.int.test.ts` (oito etapas, RF5 a RF11, só pelos comandos de verdade) | Verde aqui. Na esteira: conferida no fechamento |

Provas de mutação (a árvore voltou limpa depois de cada uma):

| RF | Cláusula removida | Teste que ficou vermelho |
|---|---|---|
| RF5 | `maquina.ts:153`: a linha de outra dona deixa de ser achada | `maquina.int.test.ts`, 4 casos: a linha ocupada lida dos dois andares, e as três corridas C3 (os dois comandos saíram com 0) |
| RF9 (regra 10) | `migrations.ts:351`: o `juntar` mantém o `when` antigo | `packages/core/src/db/juntar-migrations.int.test.ts`: as tabelas `alfa` e `beta` não entraram no banco |
| RF11 (regra 20) | `git-hooks/juncao-de-documento.ts`: nenhuma linha é dada por repetida | `juncao-de-documento.int.test.ts`, 5 casos da RF11.3 |

### 2. Regras de negócio, casos de borda e critério de pronto

| Item | Situação | Evidência |
|---|---|---|
| Regra: nenhuma revisão sai | cumprida | `revisoes.ts`, `portao.ts` e `hook-portao.ts` sem mudança desde a `develop`; os 12 documentos têm as rodadas |
| Regra 20: a junção não apaga nem duplica linha do mapa | cumprida | RF11.3, RF11.5 e RF11.10; mutação acima |
| Regra 10: migration pulada fica vermelha | cumprida | guarda do diário, RF9.5 e RF9.11; mutação acima |
| Regra: a X9 segue a regra antiga, e a F7f só é escrita | descumprida em parte | nenhuma outra spec construiu; a F7f não foi escrita |
| Borda: nenhuma pendente longe da atual | coberta | passo 11, "Sem candidata, diga isso", com teste do texto |
| Borda: a candidata depende da atual | coberta | passo 11, com teste do texto |
| Borda: a seguinte fica pronta antes | coberta | `pouso.test.ts:558` (RF10.14) |
| Borda: uma pousa com a outra na validação | coberta | `pouso.test.ts:425-558` (RF10.13) |
| Borda: a atual para por resposta do Joaquim | coberta | `prioridade.test.ts:86` (RF6.4) |
| Borda: avulsa com as três linhas ocupadas | coberta | `espera.test.ts:55-144`; ensaio, etapa 3 |
| Borda: esteira da `develop` vermelha | coberta | `pouso.int.test.ts:57` (vermelha, rodando e sem execução) e `:145` (RF10.7) |
| Borda: a máquina reinicia com linha em uso | coberta | `maquina.int.test.ts:42` (RF5.7) e C13 (processo morto com a trava) |
| Pronto: a seguinte chega à revisão aprovada com a atual construindo | **faltando** | RF2. A outra metade, o `criar-tasks` sem a retro, está cumprida (RF3) |
| Pronto: três linhas na soma, a linha parada, o toque e a espera | cumprido | RF5, RF6, RF7 |
| Pronto: migration reservada, e a pulada ou desfeita vermelha | cumprido | RF9 |
| Pronto: junção dos documentos | cumprido | RF11 |
| Pronto: a segunda só valida com a `develop` e a soma verde | cumprido | RF10.3, RF10.10 |
| Pronto: cada spec com o seu Orquestrador | cumprido | RF17 |
| Pronto: os três tetos | cumprido | RF12, RF13, RF14 |
| Pronto: a lista conferida e o tempo medido | cumprido | RF15, RF16 |
| Pronto: com uma spec só, como hoje | cumprido | RF18 |
| Pronto: o ensaio verde na esteira | verde na máquina | esteira: conferida no fechamento |

### 3. Portão

| Portão | Resultado |
|---|---|
| `npm run typecheck` | não rodado (D79); esteira: conferida no fechamento |
| `npm run lint` | não rodado (D79); esteira: conferida no fechamento |
| `npm run test` | só os arquivos de evidência: ✅ unidade, 41 arquivos e 1.577 casos; ✅ processo, 10 arquivos e 170 casos; ✅ integração com banco, 3 arquivos e 28 casos |
| `npm run test:e2e` | não se aplica: nenhum RF tem tela |
| `npm run test:infra` | não rodado; esteira: conferida no fechamento |
| Esteira do GitHub | esteira: conferida no fechamento. Não entra no veredito |
| Revisões com veto registradas e aprovadas | ✅ nos 12 documentos e nas três correções, com a última rodada de cada um APROVADO |

A integração com banco rodou no ambiente 1, com as linhas ociosas. O ambiente 0 a recusou: tem nove `worker` e
`despachante` de pé, do andar já apagado do `vite-critico`. Não os parei, porque não fui eu quem subiu.

### 4. Achados

**Críticos**
- `tasks/prd-specs-em-paralelo/prd.md:50` (RF2), `tasks.md:61` e `:69`: a F7f não saiu do PRD, e a X9 já terminou as 12 tarefas.
  Derruba o primeiro item do critério de pronto e do "Pronto quando" do `ROADMAP.md`. Correção: com a X9 ainda sem pousar, o
  `Arquiteto 2` leva a F7f da Tech Spec à revisão aprovada, no andar dela, e as horas entram no `estado.md`. Se o Joaquim não
  quiser esperar, ele muda o RF2 por decisão registrada, com o PRD, o `tasks.md` e o `ROADMAP.md` alterados juntos.
- `tasks/prd-specs-em-paralelo/estado.md:7` (RF1): falta a proposta da F7f com o motivo em uma linha. Correção: o Orquestrador a
  registra com a data real e os três critérios do passo 11, e sem dar a proposta por feita em 27/12 se ela não foi.

**Maiores**
- `.claude/skills/seguir/passos/8-validacao-e-pouso.md`, "A retro, ao lado da próxima spec", item 1: manda abrir a próxima spec
  depois do pouso, sem dizer que com a outra construindo não se abre andar (`passos/11-duas-specs.md`, "A retro e as tarefas
  pendentes"). A parte E do `cenarios.md` pede o apontamento, e a última linha dela admite que não foi escrito. Está no
  `TODO.md` com prazo antes do pouso da X9. Correção: uma frase no item 1 apontando o passo 11, com o termo no teste do texto.

**Menores**
- `.claude/skills/executar-task/SKILL.md:152`: ainda diz que o portão mede só os casos de e2e; desde a 10.0 ele mede também unidade
  e integração. O item do `TODO.md` tem como dono a 3.0, que terminou sem fazê-lo. Correção: alinhar com a regra 40 e trocar o
  dono. (dono: Implementador)
- `tasks/prd-specs-em-paralelo/tasks.md:53`: diz 0,4 linha parada, e o `lista.ts` de hoje dá 1,3 e recusa. Na criação dava 0,4
  (conferi em cada commit do arquivo); virou quando os documentos das tarefas ganharam arquivos na construção. Não fere o RF15,
  que confere antes de mostrar. Correção: dizer no cabeçalho do `lista.ts` que a medida vale na criação. (dono: Implementador)
- `package.json`, `prepare`: os dois drivers de merge não estão no `git config` deste clone, que foi instalado antes da 6.0. O
  `pouso.ts trazer` recusa até alguém rodar `npm run prepare`, e um merge à mão volta ao conflito comum do git. Correção: rodar
  `npm run prepare` uma vez antes do próximo `trazer`. (dono: Orquestrador)
- `harness/seguir.test.ts`: a frase "As perguntas do PRD dela chegam a ele num bloco só" do passo 11 não tem termo no teste.
  Correção: acrescentar o termo. (dono: Implementador)
- `TODO.md:911-931`: nove itens desta spec (quatro da 11.0, três da 4.0 e dois da 1.0) não dizem o dono. Correção: escrever o dono em
  cada um. (dono: Orquestrador)
- `tasks/prd-specs-em-paralelo/2_task.md:600` e `:603`: duas recomendações foram mandadas à 3.0, que não as aplicou nem as recusou.
  O `3_task.md:16` ainda cita `linhas.ts:598` e `:662`, e o texto "Nenhuma linha está livre." (`prioridade.ts:131`) não está na
  Tech Spec nem no `cenarios.md`. Correção: aplicar as duas, ou recusar com o motivo. (dono: Arquiteto)

**Positivos**
- As corridas forçam a ordem pela trava e por arquivo-sinal, sem espera fixa, e é o resultado que derruba o caso.
- As recusas são comparadas pelo texto inteiro: o motivo errado também fica vermelho.
- O ensaio usa só os comandos de verdade, e cada etapa parte do que a anterior deixou.

### 5. Conclusão

REPROVADA por dois RF da parte A: o RF2 não aconteceu, e o RF1 está sem uma das duas provas. Não achei defeito de comportamento
nos RF3 a RF19, e nenhum teste rodado ficou vermelho.

Até a aprovação: (1) a F7f com a revisão aprovada antes do pouso da X9, e as horas no `estado.md`, ou o RF2 revisto pelo Joaquim;
(2) a proposta da F7f no `estado.md`; (3) a frase do passo 8. Nenhum dos três muda código de produção. A rodada 2 confere os
três e o que tiver mudado desde este commit.

### 6. Pendências herdadas

- **Recomendações dos revisores:** as das tarefas 3.0 e 5.0 a 10.0 estão no `TODO.md`, com dono; as da 1.0, 4.0 e 11.0 também estão
  lá, mas nove delas sem dono (menor 5). As quatro da 12.0 foram recusadas com motivo no `12_task.md`.
- **Depois de a X9 chegar ao térreo:** a rotina "Vigia do processo" passa a apontar `tools/processo/vigia-pre-run.sh`, e o primeiro
  Orquestrador liga os pares ao `Orquestrador 2` (`estado.md`, "Devo ainda").
- **Medidas do primeiro par real:** as do PRD, seção 9, o bloco único de perguntas e o consumo por hora do plano (D90, `TODO.md`).
- **Commits `Fora do processo:` com código da spec:** nenhum. Todo commit com código tem `(tarefa N.0)` ou `(correção <slug>)` e a
  linha `Revisões:`.
