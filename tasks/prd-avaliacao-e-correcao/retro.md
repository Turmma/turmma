# Retrospectiva — avaliacao-e-correcao (F6, prova online)

29/11/2026, pelo Arquiteto 2, no térreo, depois do pouso (`d23ecaaf`, 28/11 23:43; esteira 46217157089 verde). **Completa**
(D86): a taxa subiu (15,5% contra 11,8% da F5b) e seis causas se repetiram. Comparação com a retro da F5b
(`tasks/prd-reserva-e-avaliacao/retro.md`).

O que pesa nos números: 12 tarefas em três linhas (L1: 2.0, 6.0, 7.0, 9.0, 11.0, 12.0; L2: 1.0, 5.0, 8.0, 10.0; L3: 3.0, 4.0),
todas com Sonnet. Cinco têm tela (8.0, 10.0, 11.0, 12.0 e parte da 1.0), e a F5b não tinha nenhuma; a 6.0 tem a carga da prova
(2.100 alunos, queda de 90 s), que custou cinco divergências e duas paradas do Joaquim. A 4.0 ficou parada pelo limite semanal de
24/11 02:46 a 26/11 ~15:50.

## Medidas

```
Tarefas: 12 · Rodadas de revisor: 148 · Reprovações: 23 (15,5%) — todas REPROVADO
Por revisor: test-engineer 26/12 · revisor-geral 26/6 · infra-guardian 22/3 · privacy-guardian 22/2
             conformidade-reviewer 22/0 · tenancy-guardian 22/0 · frontend-reviewer 8/0
Por modelo do implementador: Sonnet nas 12; 12,3 rodadas e 1,9 reprovação por tarefa; 1 diagnóstico do Arquiteto na spec
  (11.0, a rede falsa que usava o primeiro `responderPor`), resolvido na rodada seguinte, mais o da correção d55 herdada da F5b;
  divergências: 1.0 (desenho, BLOQUEIO, parada do Joaquim), 6.0 (cinco: três de desenho, duas paradas do Joaquim), 3.0, 5.0 e 8.0
  (detalhe), 12.0 (portão); mediana do pedido ao commit 171 min
Rodadas por tarefa: média 12,3; pior 11.0 com 16 (escalada do test-engineer na 2ª)
Rodadas que caducaram sem reprovação: 49 de 148 (33%)
Correções fora de tarefa: 14 — d55 (herdada da F5b), 2 de encontro entre linhas, 4 de e2e, 3 de EXPLAIN, pool-503 e 3 da validação
Duração: andar 23/11 12:28; PRD aprovado 12:49; revisão da spec 12:58 → 13:20 (21 min); tarefas 13:36; construção do pedido da
  1.0 (23/11 14:35) ao commit da 12.0 (28/11 08:58), com ~61 h paradas pelo limite semanal; validação r1, r2 e r3 em 28/11;
  pedido de pouso ~15:00; pouso 23:43
Revisão da spec: 4 rodadas, 19 vereditos, 13 não aprovados (12 REPROVADO, 1 AJUSTES), em 21 min
Validação: r1 REPROVADA (1 crítico, 2 maiores) · r2 APROVADA COM RESSALVAS (2 maiores) · r3 APROVADA
```

Como contei: a seção "Revisões" dos doze `N_task.md` (148 linhas), conferida contra o `achados/indice.md`. O pedido de cada
tarefa pela primeira mensagem `PEDIDO de Orquestrador Tarefa:` nas sessões das linhas (`…specavaliacao-e-correcao--l1`, `--l2`,
`--l3`), em UTC, convertida para -03; o commit, pelo `git log` do commit da tarefa na linha. A esteira por `gh run list --branch
spec/avaliacao-e-correcao`.

| | F3 | X8 | F2 | F2b | F2c | F4 | X6 | F4b | F5a | F5b | F6 |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Tarefas | 20 | 13 | 16 | 8 | 19 | 12 | 14 | 13 | 8 | 13 | 12 |
| Reprovações nas tarefas | 22,9% | 15,2% | 15,4% | 2,2% | 12,6% | 11,3% | 10,1% | 14,4% | 8,4% | 11,8% | **15,5%** |
| Rodadas por tarefa | 11,8 | 11,6 | 12,2 | 11,3 | 13,4 | 14,8 | 14,1 | 13,4 | 10,4 | 13,1 | **12,3** |
| Caducadas sem reprovação | 34% | 30% | 33% | 41% | 39% | 44% | 41% | 35% | 28% | 35% | **33%** |
| Correções fora de tarefa | 9 | 26 | 13 | 4 | 25 | 10 | 16 | 9 | 14 | 0 | **14** |
| Crítico ou maior no 1º /validar | 1 c, 2 M | 1 c (+1 c) | 2 c | 1 M | 1 c, 2 M | 1 M | nenhum | 2 M | nenhum | nenhum | **1 c, 2 M** |
| Tarefas sem nenhuma reprovação | 1 de 20 | 1 de 13 | 1 de 16 | 6 de 8 | 3 de 19 | 2 de 12 | 4 de 14 | 0 de 13 | 1 de 8 | 5 de 13 | **0 de 12** |
| Rodadas da revisão da spec (não aprovadas) | — | 29 (21) | 35 (27) | 19 (13) | 17 (11) | 28 (21) | 31 (18) | 29 (20) | 27 (19) | 29 (19) | **19 (13)** |

## As cinco medidas da D79

**1. Do pedido ao commit.** Mediana de **171 min** (11 tarefas, sem a 4.0), contra 83 na F5b, 112 na F5a e 99 no F3. Por
tarefa: 8.0 (87), 2.0 (112), 10.0 (144), 7.0 (146), 11.0 (159), 5.0 (171), 9.0 (171, com 106 min parada no laço do `pgrep`),
3.0 (179), 12.0 (268), 1.0 (338, com o BLOQUEIO e a parada do Joaquim dentro), 6.0 (~30 h, a carga). A 4.0 levou 47 min do
pedido à 1ª rodada antes do limite semanal. O número dobrou com as telas e a carga; nas tarefas só de API (2.0, 3.0, 5.0, 7.0,
9.0) ficou em ~160 min.

**2. Tarefas sem reprovação.** **0 de 12**, contra 5 de 13 na F5b. Todas reprovaram na 1ª rodada, em geral por um revisor só.

**3. O grupo A (cláusula sem prova).** **7** (grupo 1 abaixo), contra 5 na F5b. Das sete, duas a ferramenta podia ver e não vê
(o `.for('update')` e o ternário dentro de `${…}`); as outras cinco estão escritas no item 1 da autoconferência como "confira à
mão", e passaram mesmo assim.

**4. Vermelhos da esteira por push.** 41 execuções: **16 verdes, 4 vermelhas, 21 canceladas.** As quatro: `8778bddb` e
`5e4d7867` (o EXPLAIN dos itens da Semana que o índice novo da 1.0 quebrou; correção `explain-semana-itens`, 3 rodadas, ~2 h);
`56ffc73f` (o ajudante do e2e que respondia sem começar, da 3.0; correção `e2e-resposta-da-questao`, 2 rodadas, segurou a 6.0 e
a 8.0); `e4b64942` (um caso da BNCC a 29 s do prazo; correção `e2e-componente-bncc-no-prazo`). Contra 0 na F5b, que não tinha
tela nem e2e.

**5. Do último commit ao pedido de pouso.** Último código às 13:42 de 28/11 (`263f8718`), encontro às 13:48 (`4537b707`), pedido
de pouso ~15:00: **~1 h 15**, contra ~7 h 10 na F5b. O pouso foi às 23:43, pela palavra do Joaquim.

## O que as propostas da F5b fizeram

| Proposta | Resultado na F6 |
|---|---|
| A1, o argumento que a fiação passa adiante | sem ocorrência da fiação; a linha sem condição voltou de outra forma (a chamada da 9.0, o gancho da 12.0): grupo 1 |
| A2, a guarda estática com o caso real | sem ocorrência (nenhuma guarda nova) |
| A3, a saída do modelo fora do esquema | sem ocorrência (nenhuma tarefa lê saída de modelo) |
| A4, o lote retido só pela forma | sem ocorrência |
| M1 (o `--faltando` lê `infra/scripts/`) e M2 (retomada sem veredito) | ainda abertas no `TODO.md`, "Da retrospectiva da F5b"; nenhuma linha "SEM VEREDITO" na F6 |

## As causas

### 1. A linha que nenhum bloco nem teste prova — 7 ocorrências (1.0, 7.0, 8.0, 9.0, 11.0, 12.0 duas)

- 1.0 (`test-engineer`, 1ª): o `.for('update', { of: atividadeAplicada })` de `lockParaMudarAJanela` e a ordem "trava, depois
  `existeTentativa`" sem bloco; as corridas (b) e (k) não ficavam provadas.
- 7.0 (`test-engineer`, 1ª): o laço sobre todas as avaliativas candidatas (o `.limit(1)` tirado) sem caso com duas abertas.
- 8.0 (`test-engineer`, 1ª): o ternário `${comSaidas ? … : ''}` dentro de template string sem bloco.
- 9.0 (`test-engineer`, 1ª): a chamada nova `conferirArtefatoParaAplicar(alvo)` no `aplicar`, sem bloco nem motivo.
- 11.0 (`test-engineer`, 1ª): os termos `isPending` e `isError` da leitura, com um motivo de "Sem bloco" que não os cobria.
- 12.0 (`privacy-guardian` e `test-engineer`, 1ª): o gancho `aoTrocarDeSessao` da fila de saídas sem teste; sem ele, a saída da
  aba de um aluno sairia com o token do seguinte no mesmo Chromebook.

**Onde evitar:** na ferramenta, para o que ela pode ver: `semTextoLiteral` (`tools/processo/mutacoes.ts`) apaga o template
inteiro, `${…}` incluído, e nenhum operador da lista casa o `.for(`. O resto (a chamada, o gancho, o laço) já está no item 1 da
autoconferência; mais texto ali não mudou o resultado da F5b para cá. Listar toda chamada sem condição no `--faltando` foi
considerado e recusado: daria dezenas de itens por tarefa (log, `setHeader`), cada um com bloco ou motivo.

### 2. A corrida que não força a ordem ou fica vermelha pelo motivo errado — 3 ocorrências (2.0, 3.0, 6.0)

- 2.0 (`test-engineer`, 1ª): o `esperarNaTrava` esperava pelo padrão `'%from pulso_da_api for update%'`, o texto que a mutação
  apaga; com ela, a espera estourava os 15 s e a asserção nunca rodava.
- 3.0 (`test-engineer`, 1ª): `esperarNaTrava(…, '%tentativa_atividade%')` com `quantos = 1` contava a primeira chamada, parada
  no gatilho; a segunda nunca chegava ao `on conflict`.
- 6.0 (`test-engineer`, 1ª): a corrida (e) era um `Promise.all` solto, sem `WriteBlockTrigger`, que passava nas duas ordens.

**Onde evitar:** na autoconferência, item 10. O (b) já diz que `esperarNaTrava` conta quem segura a trava (a 3.0 é esse caso), e o
`Promise.all` solto já está lá (a 6.0). Falta só o padrão que a mutação apaga (2.0).

### 3. A citação que não prova o que diz — 3 ocorrências (5.0, 10.0, 11.0)

- 5.0 (`test-engineer`, 1ª): o bloco que tira `|| linha.nome === null` citava um caso que não olha quem está na lista.
- 10.0 (`test-engineer`, 1ª): a tabela dizia que um caso roda o `seriousViolations` e mede os 44 px do "Mudar janela"; o caso não
  fazia nenhum dos dois.
- 11.0 (`test-engineer`, 2ª, escalada): o motivo novo dizia que `!lida` tinha bloco, e o bloco citado tirava o `isError`.

**Onde evitar:** na autoconferência, item 11: a citação se confere abrindo o caso.

### 4. O texto que a regra nova desmente — 4 ocorrências (11.0, 12.0, validação r1 e r2)

- 11.0 (`revisor-geral`, 1ª): a tela da segunda chamada dizia que quem começou e não enviou "não se convoca de novo"; a §5.5 diz o
  contrário.
- 12.0 (`revisor-geral`, 1ª): o passo 4 do `docs/roteiro-da-demonstracao.md` ficou falso (abrir a prova não cria mais a tentativa).
- Validação r1, maior: os textos do Tutor pausado "até você encerrar" em `aprovar.ts`, `atividades.ts`, `tutor.ts` e
  `messages.ts`, contra a §5.10 (o Tutor trava só na janela); nenhuma tarefa tinha esses textos (correção
  `textos-do-tutor-na-prova`).
- Validação r2, maior: o roteiro mandava ler o texto antigo do Tutor (correção `roteiro-texto-do-tutor`).

**Onde evitar:** na Tech Spec. A F6 mudou quando o Tutor trava, quando a prova encerra e quando nasce a tentativa, e nenhuma seção
listava os textos e o roteiro que descreviam a regra antiga; sem dono, nenhuma tarefa os trocou.

### 5. A decisão que não chega a quem a lê — 3 ocorrências (4.0, 5.0, validação r2)

- 4.0 (`infra-guardian`, 1ª): a prova passou a sair embaralhada, e o aviso de que a tela da 12.0 lia as alternativas pela posição
  ficou só no "Fora do escopo" da 4.0; a 12.0 não sabia.
- 5.0 (`revisor-geral`, 1ª): a divergência da 5.0 (a situação de cada aluno no acompanhamento) entrou na Tech Spec e não no
  `cenarios.md`.
- Validação r2, maior: a §5.5 (a vencida conta como enviada), escrita pelo Arquiteto em 24/11, nunca chegou ao "enviaram" da
  professora, que já existia (correção `enviaram-conta-a-vencida`).

**Onde evitar:** na triagem do Arquiteto (a decisão escrita no meio da construção ganha a linha nas tarefas que leem o que muda)
e no "Fora do escopo" de quem implementa (o que outra tarefa tem de fazer vai também para o documento dela, como a 5.0 fez para
a 6.0 e a 11.0).

### 6. A carga da prova sem registro válido — 2 ocorrências (6.0, `infra-guardian` e `revisor-geral`), mais cinco divergências e duas paradas

A 6.0 pediu a 1ª rodada com a carga reprovada e a máquina carregada. Depois, cinco divergências: o p95 de 500 ms do PUT valia
também para a volta da queda, quando 2.100 alunos reenviam juntos, e o pool de 10 conexões satura nesse minuto. Fechou com o
jitter no reenvio, o critério dividido (fluxo normal fora da janela de 60 s da volta; na volta, nenhuma perda e a fila vazia em
60 s) e o 503 no pool esgotado.

**Onde evitar:** na Tech Spec, §7c. O cenário de carga com dependência que cai precisa nascer com os dois critérios e o reenvio
espalhado; a F6 os descobriu em ~30 h de tarefa.

### 7. O arquivo do titular na versão da coordenação — 2 ocorrências (1.0, `privacy-guardian` 1ª e `revisor-geral` 2ª)

O tempo adicional e a saída da aba entravam na versão `coordenacao` do arquivo do titular, e o PRD dizia que a coordenação não vê
nenhum dos dois. Virou BLOQUEIO e parada do Joaquim (A: exceção declarada do art. 18, como a conversa do Tutor na F3).

**Onde evitar:** na Tech Spec, §7, linha "Arquivo do titular", que já pergunta "quem mais a lê por ele", mas não manda confrontar
com o que o PRD proíbe à coordenação.

### 8. O EXPLAIN que depende do banco — 0 reprovações, 3 correções, 2 vermelhos da esteira e o crítico da validação r1

- `explain-semana-itens`: o índice único novo da 1.0 mudou o plano de `semana-itens.int.test.ts`, que o portão da 1.0 não rodou;
  visto só na esteira.
- `extensao-explain-banco-acumulado`: empate de custo do planejador com uma escola de duas tentativas.
- `encerrar-provas-explain-banco-acumulado` (o crítico da r1): a conta de linhas descartadas somava todos os nós do plano, e o
  banco acumulado tinha anos fora de curso.

**Onde evitar:** na autoconferência, item 5, que diz como escrever o `EXPLAIN` mas não como fazê-lo independente do banco; e no
portão, que não puxa os testes de `EXPLAIN` quando a migration mexe em índice.

### Uma vez, ou sem proposta

- 7.0 (`infra-guardian`): a 7.2 marcada `[x]` "com a latência medida" sem métrica nenhuma; a regra (subtarefa só `[x]` com a
  prova) já está no item 8 da autoconferência.
- 9.0 (`revisor-geral`): a segunda chamada encadeada deixava o aluno refazer a prova (o `quemEnviou` só olhava a original). Erro
  de lógica, borda do RF10.
- Encontro entre linhas: dois conflitos (`contracts.test.ts` na 5.0, `correcao.service.ts` na 6.0), cada um uma correção curta.
  Serializar as tarefas que tocam o mesmo arquivo custaria mais tempo de parede; sem proposta.
- e2e perto do prazo: três correções (BNCC, `professor-prova`, a 12ª fatia). O `tools/ci/duracao-do-e2e.ts` e o
  `esteira.test.ts` pegaram as três, como devem. O auxiliar de `/assets/**` vai ao `TODO.md` (abaixo).
- A revisão da spec levou 21 min e 4 rodadas (55 min e 8 na F5b).

## Os três itens que o `estado.md` deixou para a retro

- **O auxiliar de `/assets/**`** (linha 3, correção `e2e-professor-prova-no-prazo`): a interceptação está repetida em
  `e2e/aluno-prova.spec.ts` e `e2e/professor-prova.spec.ts`. Vai ao `TODO.md`, com o gatilho que a correção deu: vira auxiliar
  em `e2e/support/` no terceiro spec que precisar dela. Não é processo.
- **As duas de `explain-semana-itens`:** o portão puxar os testes de `EXPLAIN` com migration de índice é a M2; o portão não chamar
  o `conformidade-reviewer` em mudança só de teste de desempenho é a M3.
- **O "ou até o fim do tempo de quem recebeu mais"** (`privacy-guardian`, 2ª de `textos-do-tutor-na-prova`): a frase deixa
  saber que algum aluno tem tempo adicional. Hoje só existe na área da professora (`aprovar.ts` e `AtividadesDaTurma.tsx`;
  `grep` em `apps/web/src` e `packages/shared/src`), que concedeu o tempo. Vai ao `TODO.md` um caso de unidade barato: nenhum
  texto de `apps/web/src/areas/aluno/` nem de `packages/shared/src/errors/messages.ts` fala do tempo de outro aluno.

## O que tirar

Nada. `conformidade-reviewer` (22/0), `tenancy-guardian` (22/0) e `frontend-reviewer` (8/0) não reprovaram, mas os dois
primeiros são o veto das regras 70 e 10, e o terceiro foi quem pegou os textos do Tutor na correção. Os itens da autoconferência
que a F6 tornou a pedir (o 1, o 10) não saem: pegaram nas revisões, só que tarde.

## Propostas

### Avisos (aplicar depois de 01:25 de 29/11, se o Joaquim não objetar; aplicados em 29/11)

**A1.** Causa 2 (corrida). `.claude/skills/criar-tasks/task-template.md`, autoconferência 10, depois do item (c): "(d) o padrão
de `esperarNaTrava` não contém o texto que o bloco de mutação tira (`for update`, `on conflict`): com a mutação nada casa, a
espera estoura e o vermelho é do `aguardar`, não da asserção (2.0 da F6)."
Efeito esperado: a reprovação da 2.0.

**A2.** Causa 3 (citação). Mesmo arquivo, autoconferência 11, no fim: "E cada citação se confere abrindo o caso: o caso da coluna
'Caso' faz o que a linha diz (o `seriousViolations`, a medida do botão que a linha nomeia), o teste do bloco olha o que a mutação
muda, e o motivo de 'Sem bloco' nomeia o bloco que fica vermelho sem aquele termo. Na F6, a 5.0, a 10.0 e a 11.0 reprovaram por
citação que não provava."
Efeito esperado: as três reprovações, e a escalada da 11.0.

**A3.** Causa 4 (texto desmentido). `.claude/skills/criar-techspec/template.md`, §9, depois do parágrafo "De onde vem cada coisa
da tela": "**O texto que a mudança desmente.** Se a Tech Spec muda quando uma coisa acontece (quando o Tutor trava, quando a
prova encerra, quando nasce a tentativa), procure com `grep` as palavras da regra antiga em `apps/web/src`,
`packages/shared/src/errors/messages.ts`, `docs/roteiro-da-demonstracao.md` e `docs/fluxos.md`, e liste aqui cada texto, com a
tarefa que o troca. Na F6, os textos do Tutor pausado 'até você encerrar' não tinham tarefa e viraram o maior da validação, e o
roteiro ficou falso duas vezes." E na autoconferência 7 do `task-template.md`, no fim: "Se a tarefa muda uma regra que a tela ou
o roteiro descrevem, procure com `grep` o texto da regra antiga em `apps/web/src`, `packages/shared/src/errors/` e
`docs/roteiro-da-demonstracao.md` (11.0 e 12.0 da F6)."
Efeito esperado: as duas reprovações e os dois maiores da validação.

**A4.** Causa 5 (decisão sem leitor). `.claude/agents/arquiteto.md`, "Divergência", no fim do segundo item: "Com o registro,
procure com `grep` quem já lê o que a decisão muda: a tarefa pendente ganha a linha no 'Contexto necessário' do `N_task.md`
dela, e o código de tarefa já feita vira correção, dita no relatório. Na F6, a §5.5 entrou em 24/11 e o 'enviaram' da 1.0 nunca a
leu (maior da validação)." E no `task-template.md`, "Fora do escopo desta tarefa", depois da primeira frase: "Se a sua mudança
obriga outra tarefa a fazer algo, a linha vai também no 'Contexto necessário' do `N_task.md` dela, como a 5.0 da F6 fez para a
6.0 e a 11.0; só aqui, quem implementa a outra não fica sabendo (a 4.0 da F6 e o embaralhamento que a 12.0 não leu)."
Efeito esperado: as reprovações da 4.0 e da 5.0, e o maior 1 da validação r2.

**A5.** Causa 6 (carga). `.claude/skills/criar-techspec/template.md`, §7c, linha "Cenário de teste de carga", trocando "novo ou
alterado" por: "novo ou alterado; com dependência que cai no meio, dois critérios desde o começo: o fluxo normal, medido fora da
janela da volta, e a volta, com nenhuma perda e a fila vazia em N s; e o cliente reenvia com espera sorteada (jitter). Na F6, a
6.0 descobriu os dois em cinco divergências."
Efeito esperado: as duas reprovações e as divergências de desenho da 6.0, na F6b e na F6d.

**A6.** Causa 7 (arquivo do titular). Mesmo arquivo, §7, linha "Arquivo do titular", no fim: "Se o PRD diz que a coordenação não
vê o dado, diga se a versão `coordenacao` o leva, por exceção declarada do art. 18 (a conversa do Tutor na F3; o tempo adicional
e a saída da aba na F6), ou não. Na F6, a 1.0 parou por isso."
Efeito esperado: as duas reprovações e a parada da 1.0.

**A7.** Causa 8 (EXPLAIN). `task-template.md`, autoconferência 5, depois de "nunca um SQL escrito no teste (5.0, 10.0).": "E o
`EXPLAIN` passa no banco novo, no acumulado e na esteira: o volume da escola entra na transação desfeita, com `analyze` (como
`apps/api/test/arquivo-do-titular.int.test.ts`), a conta de linhas descartadas soma só os nós da tabela medida (`'Relation
Name'`), e a sobra que outra suíte deixaria (o ano `planejado`, o `encerrado`) é plantada no próprio arquivo. Na F6, duas
correções e o crítico da 1ª validação."
Efeito esperado: as duas correções de banco acumulado e o crítico da validação.

### Confirmações

**M1.** Causa 1. `tools/processo/mutacoes.ts`: (a) `semTextoLiteral` mantém o código de `${…}` dos templates, e só apaga o texto
fixo; (b) `OPERADORES_DE_CONDICAO` ganha o `.for(` (a trava de linha), que o `--faltando` passa a listar. Casos em
`mutacoes.test.ts`: o ternário da 8.0 e o `.for('update', { of })` da 1.0 aparecem no `--faltando`. Recomendo aplicar, por
correção, junto da M1 da F5b (o mesmo arquivo): são as duas das sete que a ferramenta podia ver, e o item 1 da autoconferência
já as lista como "confira à mão", sem efeito.

**M2.** Causa 8. `tools/processo/portao-local.ts`: quando a árvore traz migration que cria ou apaga índice, o portão soma aos
alvos os testes de integração que fazem `EXPLAIN` sobre a tabela do índice. Caso em `portao-local.test.ts`. Recomendo aplicar,
por correção: a 1.0 quebrou o `EXPLAIN` de outro arquivo e só a esteira viu, uma tarefa depois, e foram dois vermelhos.

**M3.** Item do `estado.md`. `tools/processo/guardioes-por-caminho.ts`: não pedir o `conformidade-reviewer` em mudança só de teste
de desempenho. Recomendo **não** aplicar: a rodada dele custa um minuto, a tabela é conservadora de propósito ("pasta nova nasce
protegida"), e distinguir "teste de desempenho" de teste de nota ou de Tutor por caminho abre a porta que a regra 70 fecha.

## O que foi aceito ou recusado

Joaquim, 29/11/2026, 03:12: "aprovo", pela recomendação de cada uma.

- **Aceitas (9):** A1 a A7, aplicadas no mesmo commit desta retro (`task-template.md`, `criar-techspec/template.md`,
  `arquiteto.md`); M1 e M2, ao `TODO.md` ("Da retrospectiva da F6"), por correção, a M1 junto da M1 da F5b.
- **Recusada (1):** M3, pela recomendação: o `conformidade-reviewer` continua chamado em teste de desempenho.
- **Ao `TODO.md`, fora do bloco:** o auxiliar de `/assets/**` (gatilho: o terceiro spec) e o caso de unidade do "quem recebeu
  mais".
