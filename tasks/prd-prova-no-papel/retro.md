# Retrospectiva — prova-no-papel (F6b, prova no papel)

01/12/2026, pelo Arquiteto 2, no térreo, depois do pouso (`48d38d27`, 01/12 ~07:14; esteira da `develop` vermelha pelo
`engine.io`, verde em `6ba3d593`). **Completa** (D86): a taxa caiu (10,4% contra 15,5% da F6), mas sete causas se repetiram.
Comparação com a retro da F6 (`tasks/prd-avaliacao-e-correcao/retro.md`).

O que pesa nos números: 19 tarefas em três linhas, todas com Sonnet 5.5, em ~39 h de construção sem pausa (a F6 teve 61 h
paradas pelo limite semanal). Oito com tela (11.0, 12.0, 13.0, 15.0, 16.0, 17.0, 18.0 e a câmera da 15.0), e um algoritmo
novo (o leitor da folha, 14.0 e 19.0) calibrado em foto real só na última tarefa.

## Medidas

```
Tarefas: 19 · Rodadas de revisor: 230 · Reprovações: 24 (10,4%) — 22 REPROVADO, 2 AJUSTES NECESSÁRIOS
Por revisor: test-engineer 40/11 · revisor-geral 40/8 · infra-guardian 34/3 · frontend-reviewer 14/2
             privacy-guardian 34/0 · tenancy-guardian 34/0 · conformidade-reviewer 34/0
Por modelo do implementador: Sonnet nas 19; 12,1 rodadas e 1,3 reprovação por tarefa; 2 diagnósticos do Arquiteto
  (4.0, a correção da r1 gerou a r2; 15.0, ESCALADA da Mesa 2); divergências: 3.0 (código do 404), 5.0 (desenho, as
  duas ações na lista), 14.0 (a entrada do size-limit), 17.0 (a fase de carga, detalhe), 19.0 (cinco: uma triada como
  detalhe, duas paradas delegadas pelo Joaquim, duas decididas pelo Orquestrador na mesma delegação); mediana do pedido
  ao commit 143 min
Rodadas por tarefa: média 12,1; pior 15.0 com 21 (3 rodadas, escalada)
Rodadas que caducaram sem reprovação: 84 de 230 (37%)
Correções fora de tarefa: 13 — 2 de migration que quebrou teste de outro arquivo, 1 de encontro, 1 de tela da 11.0,
  2 de e2e, 2 de esteira sem relação com a F6b (escola-montada, NUL no despejo), 1 de lint (`.processo/`), 2 de tela
  depois da 18.0, 1 da validação (C2) e 1 na `develop` depois do pouso (`engine.io`)
Duração: PRD aprovado 29/11 01:58; Tech Spec 02:10; revisão da spec 02:12 → 02:44; tarefas 03:36; construção do pedido
  da 1.0 (29/11 04:16) ao commit da 19.0 (30/11 19:03), ~39 h; validação r1 30/11 ~20:10 (REPROVADA, 2 críticos),
  r2 01/12 07:03 (APROVADA); pouso 01/12 ~07:14
Revisão da spec: 7 rodadas, 29 vereditos, 22 não aprovados, em ~32 min
Validação: r1 REPROVADA (C1 RF10 sem aparelho, C2 EXPLAIN no banco acumulado) · r2 APROVADA
```

Como contei: a seção "Revisões" dos dezenove `N_task.md` (230 linhas), conferida contra o `achados/indice.md` (24 não
aprovadas nas tarefas, 22 na revisão da spec). O pedido de cada tarefa pela primeira mensagem `PEDIDO de Orquestrador
Tarefa:` nas sessões das linhas (`…specprova-no-papel--l1`, `--l2`, `--l3`), em UTC convertido para -03; o commit, pelo
`git log`. A 19.0 conta da retomada de 30/11 14:13 (as fotos chegaram às 15:15), não do primeiro pedido de 29/11. A esteira
por `gh run list --branch spec/prova-no-papel`.

| | F3 | X8 | F2 | F2b | F2c | F4 | X6 | F4b | F5a | F5b | F6 | F6b |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Tarefas | 20 | 13 | 16 | 8 | 19 | 12 | 14 | 13 | 8 | 13 | 12 | 19 |
| Reprovações nas tarefas | 22,9% | 15,2% | 15,4% | 2,2% | 12,6% | 11,3% | 10,1% | 14,4% | 8,4% | 11,8% | 15,5% | **10,4%** |
| Rodadas por tarefa | 11,8 | 11,6 | 12,2 | 11,3 | 13,4 | 14,8 | 14,1 | 13,4 | 10,4 | 13,1 | 12,3 | **12,1** |
| Caducadas sem reprovação | 34% | 30% | 33% | 41% | 39% | 44% | 41% | 35% | 28% | 35% | 33% | **37%** |
| Correções fora de tarefa | 9 | 26 | 13 | 4 | 25 | 10 | 16 | 9 | 14 | 0 | 14 | **13** |
| Crítico ou maior no 1º /validar | 1 c, 2 M | 1 c (+1 c) | 2 c | 1 M | 1 c, 2 M | 1 M | nenhum | 2 M | nenhum | nenhum | 1 c, 2 M | **2 c** |
| Tarefas sem nenhuma reprovação | 1 de 20 | 1 de 13 | 1 de 16 | 6 de 8 | 3 de 19 | 2 de 12 | 4 de 14 | 0 de 13 | 1 de 8 | 5 de 13 | 0 de 12 | **8 de 19** |
| Rodadas da revisão da spec (não aprovadas) | — | 29 (21) | 35 (27) | 19 (13) | 17 (11) | 28 (21) | 31 (18) | 29 (20) | 27 (19) | 29 (19) | 19 (13) | **29 (22)** |

## As cinco medidas da D79

**1. Do pedido ao commit.** Mediana de **143 min** (19 tarefas), contra 171 na F6, 83 na F5b e 99 no F3. Por tarefa: 8.0
(34), 9.0 (68), 11.0 (79), 18.0 (92), 6.0 (97), 16.0 (110), 17.0 (111), 2.0 (114), 12.0 (130), 7.0 (143), 1.0 (144), 14.0
(159), 10.0 (160), 5.0 (161), 4.0 (197), 3.0 (267, com a decisão do Arquiteto no meio), 15.0 (290, escalada), 19.0 (290,
quatro divergências), 13.0 (399, com ~3 h 30 esperando um portão que tinha morrido).

**2. Tarefas sem reprovação.** **8 de 19** (5.0, 8.0, 9.0, 10.0, 11.0, 12.0, 13.0, 18.0), contra 0 de 12 na F6. Mas as
oito rodaram a segunda rodada inteira, com todos os revisores, só para aplicar recomendações (abaixo, "Uma vez, ou sem
proposta").

**3. O grupo A (linha sem prova).** **7** (causa 2), igual à F6. Três das sete são o ternário dentro de `${…}` que a M1 da
F6 ensinaria a ferramenta a ver, e a M1 ainda está no `TODO.md`.

**4. Vermelhos da esteira por push.** 64 execuções na spec: **19 verdes, 7 vermelhas, 38 canceladas**, e 1 vermelha na
`develop`. As sete: `841cfdeb` (a 0070 da 1.0 contra o teste da 0068; correção `check-envio-na-0068`); `4c678644` (o gatilho
da 3.0 contra o UPDATE do teste da F6; `encerrar-provas-com-modo-imutavel`); `185b47d0` e `4adf4125` (o mesmo e2e da segunda
pessoa na aba, da 15.0, antes da correção chegar; `e2e-painel-no-papel-segunda-pessoa`); `04fb0c76` (o 500 do
`escola-montada`, que não reproduziu); `dea927b0` (NUL no despejo do compose); `48d38d27` (o `npm audit` do `engine.io`, que
também derrubou a `develop` no pouso). Contra 4 na F6.

**5. Do último commit ao pedido de pouso.** Último código às 20:38 de 30/11 (`74d236d8`, a correção do C2), pedido de pouso
~07:12 de 01/12: **~10 h 30**, quase tudo esperando a resposta do Joaquim ao C1 durante a noite. Na F6 foi ~1 h 15.

## O que as propostas da F6 fizeram

| Proposta | Resultado na F6b |
|---|---|
| A1, o padrão de `esperarNaTrava` | sem ocorrência: nenhuma corrida reprovou |
| A2, a citação se confere abrindo o caso | voltou duas vezes (6.0, 19.0), na forma "o caso não faz o que o nome diz": causa 3 |
| A3, o texto que a mudança desmente | sem ocorrência na validação; as correções `textos-do-papel` e `leitura-com-folha-enviando` foram de tela nova, não de texto antigo |
| A4, a decisão chega a quem a lê | funcionou: a fase de carga do encerrar (7.0) chegou à 17.0 pelo "Contexto necessário"; a 17.0 é que a trocou sem dono (causa 4) |
| A5, a carga com dependência que cai | funcionou: o recuo com espera sorteada da fila de envio (15.0) nasceu na Tech Spec |
| A6, o arquivo do titular da coordenação | sem ocorrência |
| A7, o `EXPLAIN` no banco acumulado | voltou como o C2 da validação, num teste da F6 que a F6b mexeu duas vezes |
| M1 da F6 (o `--faltando` vê `${…}` e `.for(`) | ainda no `TODO.md`; a 17.0 reprovou por três ternários dentro de `${…}` |
| M2 da F6 (migration de índice puxa os `EXPLAIN`) | ainda no `TODO.md`; duas esteiras vermelhas da mesma família (causa 7) |

## As causas

### 1. A divergência que não chega a todo documento — 7 ocorrências (1.0, 3.0, 7.0, 14.0, 16.0, 17.0, 19.0)

Três formas:

- **Decidida em silêncio:** 3.0 (`revisor-geral`, 1ª: o `alunoId` recusado com `NAO_ENCONTRADO`, a §4 dizia
  `FOLHA_NAO_E_DESTA_PROVA`); 14.0 (`revisor-geral`, 1ª: a foto aberta inteira, a §5 passo 4 dizia 1280 px).
- **Registrada na Tech Spec e não no `cenarios.md`:** 7.0 (`revisor-geral`, 1ª: a linha 25 ainda negava o gabarito da
  questão); 16.0 (`revisor-geral`, 1ª: o estado `mantida` e os botões fora do §5); 19.0 (`revisor-geral`, 1ª: "O fundo" do
  §3 prometia as 18 inteiras e o fundo escuro, e nenhum dos dois foi feito nem registrado).
- **"Fica no `TODO.md`" sem a linha:** 1.0 (`infra-guardian`, 1ª: o comentário da 0070 citava um registro que não existia);
  17.0 (`revisor-geral`, 1ª, item 2: a fase de carga trocada por uma medida à parte, com o pendente "no `TODO.md`" que não
  mudou).

**Onde evitar:** na autoconferência 8, que já manda "procurar o termo antigo em todos de uma vez" e não pegou as três do
`cenarios.md`. Na F6, a 5.0 reprovou pelo mesmo `cenarios.md`. Texto não bastou duas specs seguidas; a ferramenta pode ver.

### 2. A linha sem bloco que a ferramenta não vê — 7 ocorrências (1.0, 2.0, 4.0, 14.0, 15.0 duas, 17.0)

- 1.0 (`test-engineer`, 1ª): o `UPDATE OF "registrada_por"` do gatilho da 0070 sem bloco.
- 2.0 (`test-engineer`, 1ª): os `.min(1)`, `.max(…)`, `.nonnegative()` e `z.uuid()` dos esquemas de `prova-no-papel.ts`.
- 4.0 (`test-engineer`, 2ª, item 2): a validade da vaga virou constante do módulo, sem bloco.
- 14.0 (`test-engineer`, 1ª): o `return meio + desvio <= ANISOTROPIA_MAXIMA * (…)` (comparação num `return`).
- 15.0 (`test-engineer`, 1ª, item 2): o `sortear = Math.random` padrão; todo teste injetava `() => 0.5`.
- 15.0 (`test-engineer`, 2ª): o `else navegar('/turmas')` do "Voltar" sem histórico.
- 17.0 (`test-engineer`, 1ª): três ternários dentro de `${…}` e um ternário interno sem bloco próprio.

**Onde evitar:** na ferramenta. Quatro das sete (17.0, 14.0, 2.0, 1.0) têm forma que o `--faltando` pode listar.

### 3. O caso que passa sem a regra — 6 ocorrências (2.0, 4.0, 6.0, 7.0, 15.0, 19.0)

- 2.0 (`test-engineer`, 1ª, item 2): a consulta de versão órfã dava 0 sempre, a FK não deixa existir.
- 4.0 (`test-engineer`, 2ª): a matrícula entrava no banco depois de o log ser escrito; o `not.toContain` passava sempre.
- 6.0 (`test-engineer`, 1ª): o nome prometia "a tentativa dele noutra prova fica", e o aluno nunca teve outra tentativa.
- 7.0 (`test-engineer`, 1ª): a conferência do destaque dentro de `if (destaque !== undefined)`, e o ramo nunca rodava.
- 15.0 (`test-engineer`, 1ª): depois do "Sair" a sessão é anônima e nenhum PUT sai, com ou sem a regra.
- 19.0 (`test-engineer`, 1ª, item 2): "por questão, não por folha" provado numa folha que só tinha uma dúvida.

**Onde evitar:** na autoconferência 5 ("o estado esperado no fim é diferente do que já valia antes") e 11 ("cada citação
se confere abrindo o caso"). As seis cabem nas duas, e passaram. Considerei a regra `no-conditional-expect` do
`@vitest/eslint-plugin` (padrão de mercado, D81), que pegaria a 7.0: são ~180 `expect` dentro de `if` nos testes de hoje,
muitos em ajudante legítimo, para uma ocorrência. Recusada.

### 4. A medida que sustenta o número — 4 ocorrências (4.0, 17.0, 19.0, validação M7)

- 4.0 (`revisor-geral`, 1ª): a medida [C], que sustenta o PDF na requisição (desvio da regra 00, item 4), usava 5
  questões de uma linha; o produto aceita 20.
- 17.0 (`infra-guardian`, 1ª): a fase de carga do encerrar no papel, pedida no "Contexto necessário", trocada por dez
  encerrar em sequência, sem concorrência e sem `duracaoHttp`.
- 19.0 (`revisor-geral`, 1ª, (a)): a medida das 18 fotos inteiras só existia em `.processo/divergencias/`, ignorado pelo
  git, e com as constantes antigas.
- Validação, M7: o script da medida do RF10 não foi guardado, e a reprodução deu outro número (2,68 s contra 2,2 s).

**Onde evitar:** na autoconferência. Nenhum item diz que a medida que sustenta um número escrito na spec roda no pior
caso, fica no repositório e não se troca sem dono.

### 5. A correção da rodada gera a reprovação seguinte — 3 ocorrências (4.0, 15.0 duas), as duas escaladas da spec

- 4.0: a correção da r1 trocou a espera de 300 ms por constante do módulo e moveu o log; a r2 reprovou a constante sem
  bloco e a asserção que passava sempre. Diagnóstico do Arquiteto.
- 15.0 (`infra-guardian`, 2ª): a correção do `ERRO_INTERNO` reenviava a folha recusada a cada leitura igual, e a câmera
  chama o mesmo `receber` a cada 250 ms: rajada de ~2 PUT por segundo, sem recuo.
- 15.0 (`test-engineer`, 2ª): a correção do "Voltar" passou a chamar `preventDefault()` sempre, e o `navegar('/turmas')`
  ficou sem teste.

**Onde evitar:** no `executar-task`, "O que volta": a ordem é atendida item a item, e nada pede olhar quem mais passa
pelo caminho que a correção mudou.

### 6. O número do PRD sobre o mundo real — 2 ocorrências (RF8 na 19.0, RF10 no C1), cinco paradas ou decisões delegadas

- RF8: "13 de 14 fotos reais boas sem conferência" foi escrito antes de existir foto real. A 19.0 leu 0/14 na primeira
  medida; seguiram a triagem como detalhe e quatro divergências (`19-registro-nao-chega`, `19-resolucao`,
  `19-resolucao-2`, `19-memoria`), duas respondidas pelo Joaquim ("faça o melhor", "escolha a melhor opção") e duas
  decididas pelo Orquestrador na mesma delegação. Fechou com o RF8 emendado: 0 errada inegociável, taxa = a medida (7/14
  a 3072 px).
- RF10: "2 s no celular, 4 s no Chromebook" sem aparelho no projeto; crítico C1 da validação, parada do Joaquim, RF10
  emendado para "em emulação até o piloto", a mesma forma do RF8.

**Onde evitar:** no PRD. Os dois terminaram na forma que o PRD podia ter desde o começo: o piso que protege a regra,
inegociável, e a taxa ou o tempo como "a medida", com o instrumento e o aparelho ditos.

### 7. A migration que quebra o teste de outro arquivo — 3 correções, 2 esteiras vermelhas e o C2 da validação

- `check-envio-na-0068`: a 0070 (1.0) recriou um check que `prova-online.int.test.ts` esperava na 0068.
- `encerrar-provas-com-modo-imutavel`: o gatilho da 0071 (3.0) recusou o `UPDATE` de `modo` que
  `apps/worker/test/encerrar-provas.int.test.ts` (F6) fazia por SQL direto.
- `encerrar-provas-banco-acumulado` (o C2): o `EXPLAIN` do mesmo arquivo dependia do banco acumulado.

**Onde evitar:** no portão, que só roda os testes que a árvore alterou. É a família da M2 da F6 (índice que quebra
`EXPLAIN` de outro arquivo), ainda no `TODO.md`.

### Os quatro pontos que o Orquestrador pediu

- **M1 da validação (a tabela "Subagentes por tarefa" do `tasks.md`).** O erro é meu, do `criar-tasks` (`a29e5ea3`): as
  linhas 2.0, 3.0, 4.0 e 14.0 saíram com a linha da tabela de dependências. Ninguém viu em 19 tarefas porque ninguém lê
  aquela tabela: o hook e a Mesa leem o `**Subagentes obrigatórios:**` de cada `N_task.md`, e o portão ainda acrescenta
  guardião por caminho (a 2.0 ganhou o `conformidade-reviewer` assim), que a tabela não acompanha. Cópia que ninguém lê
  só serve para ficar errada: proposta M1, tirá-la.
- **O `validacao.md` reprovado sem commit (rodada 1).** O passo 4 do `/seguir` já pede o commit "validação reprovada, antes
  de corrigir" com `validacao.md` e `estado.md`; o `f808e32c` levou só o `estado.md`, e o `validacao.md` ficou ~11 h fora
  do git, com a correção do C2 partindo e voltando por cima dele. Proposta A7: o passo 8 diz o `git add` dos dois e confere
  o andar limpo antes do `PEDIDO` da correção.
- **A `develop` vermelha no pouso pelo `engine.io`.** O alerta GHSA-v775-f652-7rv6 saiu depois da última esteira verde
  (`a58d663`), e "de lá à ponta só documento" é verdade para o código, não para o `npm audit`, que muda com a base de
  alertas. A esteira da spec no commit de fechamento (`48d38d27`, 10:12 UTC) caiu dois minutos antes do push da `develop`.
  Custou a `develop` vermelha de ~07:14 a ~10:39 e uma correção. Proposta A8: o `npm audit` do `ci:verificar` roda no andar
  antes do `floor land` (segundos).
- **As quatro divergências da 19.0.** Causa 6. O Orquestrador estendeu a delegação do Joaquim à 3ª e à 4ª, com o princípio
  dele mantido e a objeção aberta até o encontro; funcionou, e as duas estão no `estado.md`. A taxa a que se chegou (7/14)
  manda metade das folhas reais à conferência; o que pode subir isso (o sinal de forma do X, a memória do leitor, a medida
  no aparelho) está no `TODO.md`, com dono.

### Uma vez, ou sem proposta

- **A segunda rodada inteira só para recomendações.** As oito tarefas sem reprovação rodaram todos os revisores duas vezes:
  a Mesa aplica as recomendações baratas na primeira ordem (`revisar-tarefa`, "'Anularia as aprovações' não é motivo para
  não aplicar", lição da A0b), e o código novo caduca todos. São ~45 das 84 rodadas caducadas e ~35 min de linha por
  tarefa. Sem proposta: chamar menos guardiões depois de mudança de código afrouxa a garantia do veto, e não medi quanto
  das recomendações aplicadas era defeito. Fica a medida para a F6d comparar.
- **O portão que morre sem avisar** (13.0 às 23:39, ~3 h 30 perdidas; `leitura-com-folha-enviando` às 13:37): o
  Implementador rodou `… > portao.log; echo "fim $?" >> portao.log` em segundo plano e esperou o `fim` no log; o processo
  morreu sem escrever. Duas vezes: proposta A6.
- **O laço com `pgrep -f` de novo** (4.0, ~30 min): a proibição está no `executar-task` desde 18/10 e voltou na F6 (9.0,
  106 min) e agora. Texto não segurou: proposta M5.
- **O script da Mesa em `.processo/` derrubou o lint duas vezes** (13.0 e `encontro-13`): resolvido pela correção
  `eslint-ignora-processo`; o mesmo buraco no Vitest está no `TODO.md`.
- **O `dist` velho do `shared`** (16.0, `test-engineer` 2ª): o Vitest rodado de dentro de `apps/web` resolve o
  `@educa/shared` pelo `dist` e deu 27 vermelhos falsos; da raiz passa. Já no `TODO.md` (retro da A1 e ingestão, 11.0).
- **O registro da validação contra a tela** (17.0, `revisor-geral`): a tela escondia "Saiu da aba" no papel e o registro
  (D56) dizia que a coluna foi mostrada. Pegou o `revisor-geral`, não o `conformidade-reviewer`; uma vez, sem proposta, mas
  é o caso a citar se voltar.
- Bugs de uma vez: o segundo APP1 que apaga a orientação do EXIF (19.0), o `import()` do leitor sem `.catch` (15.0), o
  `ERRO_INTERNO` que perdia a folha (15.0), "Respostas lida." (17.0), o teste de 300 ms que só passa com a máquina folgada
  (4.0).
- O auxiliar de `/assets/**` do `TODO.md` da F6 já existe (`e2e/support/assets-diretos.ts`): a linha pode fechar.

## O que tirar

O `tenancy-guardian`, o `privacy-guardian` e o `conformidade-reviewer` não reprovaram nenhuma tarefa (34/0 cada), como na
F6. Ficam: são o veto das regras 10, 20 e 70, e os três reprovaram na revisão da spec. Sai a tabela "Subagentes por tarefa"
do `tasks.md` (M1).

## Propostas

### Avisos (aplicar depois de 11:55 de 01/12, se o Joaquim não objetar)

**A1.** Causa 1. `.claude/skills/criar-tasks/task-template.md`, autoconferência 8, no fim: "Antes da primeira rodada,
releia a seção da Tech Spec que cada subtarefa cita e compare número, código de erro e nome com o código (o 1280 px da
14.0 e o `FOLHA_NAO_E_DESTA_PROVA` da 3.0 da F6b mudaram em silêncio). E 'fica no `TODO.md`', no comentário ou na
divergência, só entra com a linha no diff (`git diff --stat` mostra o `TODO.md`): a 1.0 e a 17.0 da F6b citavam um
registro que não existia."
Efeito esperado: as reprovações da 3.0, da 14.0, da 1.0 (`infra-guardian`) e o item 2 da 17.0.

**A2.** Causa 3. Mesmo arquivo, autoconferência 5, depois de "um job que não faz nada não pode passar; 6.0 da F4b);": "o
dado que a asserção de ausência nega existe antes da ação (a matrícula inserida antes do pedido, 4.0 da F6b), e a
restrição do banco não o torna impossível de antemão (a versão órfã que a FK já recusa, 2.0); `expect` dentro de `if` não
prova: o `if` vira `expect(x).toBeDefined()` e o cenário garante o ramo (7.0); e a sessão, o estado ou o dado que a
regra protege existe no caso, senão nada sai com ou sem ela (a segunda pessoa que nunca entrou, 15.0)."
Efeito esperado: quatro das seis da causa 3.

**A3.** Causa 4. Mesmo arquivo, item novo depois do 12: "13. **A medida que sustenta um número da spec roda no pior caso,
fica no repositório e não se troca sem dono?** O número que justifica um desvio (o PDF na requisição), uma taxa ou um
tempo de RF se mede com o pior caso que o produto aceita (20 questões, a turma de 45, a foto inteira de 12 Mpx), com as
constantes finais, por um caso, um script em `tools/` ou um teste que outra pessoa repete; o que fica em `.processo/` ou
no scratchpad não é medida. A medida que o 'Contexto necessário' pede não vira outra medida por divergência do
Implementador: é `DIVERGÊNCIA`, e o Arquiteto move a obrigação com dono. Na F6b, a 4.0, a 17.0, a 19.0 e o M7 da validação."
Efeito esperado: as reprovações da 4.0 (`revisor-geral`), da 17.0 (`infra-guardian`), o item (a) da 19.0 e o M7.

**A4.** Causa 5. `.claude/skills/executar-task/SKILL.md`, "O que volta", no fim do item "`ORDEM DE CORREÇÃO` com
bloqueantes": "Antes de pedir a rodada, rode o `--faltando` de novo e, para cada mudança de comportamento da correção,
procure com `grep` quem mais chama a função que mudou: na F6b, a 15.0 corrigiu o reenvio para a foto escolhida e a câmera,
que chama o mesmo `receber` a cada 250 ms, virou rajada; a 4.0 trocou a espera por uma constante sem bloco. As duas
escaladas da spec nasceram da correção da 1ª rodada."
Efeito esperado: as três reprovações da 2ª rodada e as duas escaladas.

**A5.** Causa 6. `.claude/skills/criar-prd/template.md`, §5, depois da tabela: "**Número sobre o mundo real.** RF com
número que depende de amostra real (foto, áudio, texto de aluno) ou de aparelho (celular, Chromebook) diz em 'Como se
prova' a amostra ou o aparelho, e se o projeto já os tem. Sem medida real anterior, o número nasce em duas partes: o piso
que protege a regra (nenhuma letra errada sem conferência), inegociável, e a taxa ou o tempo como 'a medida', escrita
pela tarefa que mede. Sem o aparelho: 'medido em emulação, fator ×N, até o piloto'. Na F6b, o RF8 (13 de 14 fotos reais)
custou quatro divergências da 19.0 e o RF10 foi o crítico da validação; os dois foram emendados para esta forma."
Efeito esperado: as divergências da 19.0 e o C1, nas specs com leitura de foto ou meta de tempo em aparelho.

**A6.** Item do `estado.md`. `.claude/skills/executar-task/SKILL.md`, passo 4, depois de "e você espera a notificação do
fim; não use `sleep`.": "Espere a notificação do próprio comando em segundo plano, não um `fim` escrito no log: se o
processo morre, o `echo` depois dele não roda e ninguém avisa (na F6b, o portão da 13.0 morreu às 23:39 e a espera durou
até 03:15). Se precisar esperar por arquivo, a condição de saída inclui o processo: `until grep -q fim log || ! kill -0
<pid>`."
Efeito esperado: as duas esperas perdidas.

**A7.** Ponto do Orquestrador. `.claude/skills/seguir/passos/8-validacao-e-pouso.md`, "Validar", depois de "mostra só ele.":
"Reprovada ou com ressalvas: o commit do passo 4 leva os dois, `git -C <andar> add tasks/prd-<func>/validacao.md
tasks/prd-<func>/estado.md`, e `git -C <andar> status --short` vazio antes do `PEDIDO` da correção. Na F6b, a rodada 1
ficou 11 h fora do git (`f808e32c` levou só o `estado.md`)."
Efeito esperado: o esquecimento da F6b.

**A8.** Ponto do Orquestrador. Mesmo arquivo, "Pousar", no bloco de comandos, antes do `maestri floor land`:
`(cd <andar> && npm audit --audit-level=high --omit=dev)   # o alerta novo não espera código novo`; e depois do bloco:
"O `npm audit` muda com a base de alertas, não com o código: verde na última esteira não garante verde no pouso. Vermelho:
correção antes do pouso. Na F6b, o `engine.io` derrubou a `develop` de 07:14 a 10:39."
Efeito esperado: a `develop` vermelha no pouso.

**A9.** M1 e M2 da F6 ainda abertas. Mesmo arquivo, "A retro, ao lado da próxima spec", item novo 5: "As propostas de
código de processo que a retro aceitou e mandou ao `TODO.md` partem como correção (`corrigir`, passo 10) enquanto o
`Arquiteto` escreve o PRD e a Tech Spec, com as linhas paradas, antes da primeira tarefa da spec. Na F6b, a M1 da F6 ainda
estava no `TODO.md` e a 17.0 reprovou pelos três ternários que ela ensinaria o `--faltando` a ver."
Efeito esperado: a proposta aceita valer na spec seguinte, e não três specs depois.

### Confirmações

**M1.** Ponto do Orquestrador (M1 da validação). Tirar a seção "Subagentes por tarefa" de
`.claude/skills/criar-tasks/tasks-template.md` e a menção a ela em `.claude/agents/validador.md:33` ("a lista, os subagentes
por tarefa e o critério" → "a lista e o critério"); `criar-tasks/SKILL.md`, passo 3, diz que os subagentes ficam só no
cabeçalho de cada `N_task.md`. O caso de `tools/processo/estado.test.ts:68` usa a seção como texto de exemplo e não depende
dela. Recomendo **aplicar**: a fonte que o hook lê é o `N_task.md`; a tabela é cópia, não acompanha o que o portão
acrescenta, e saiu errada em quatro linhas sem ninguém ver em 19 tarefas.

**M2.** Causa 2. `tools/processo/mutacoes.ts`, junto da M1 da F6 e da M1 da F5b (o mesmo arquivo, uma correção só): o
`--faltando` passa a listar também (c) o `return` com comparação (`<`, `<=`, `>`, `>=`, `===`, `!==` entre espaços); (d) em
`packages/shared/src`, a linha nova com `.min(`, `.max(`, `.length(`, `.nonnegative(`, `.positive(`, `.int(`, `.regex(` ou
`z.uuid(`; (e) na migration `.sql`, a linha nova com `CHECK (`, `TRIGGER` ou `WHEN (`. Casos em `mutacoes.test.ts` com a
linha da 14.0, um esquema da 2.0 e o gatilho da 1.0. Recomendo **aplicar**, por correção: com a M1 da F6, quatro das sete
da causa 2 a ferramenta teria listado.

**M3.** Causa 1. `tools/processo/portao-local.ts`: quando a pasta da spec tem `cenarios.md`, cada linha de "Divergências
resolvidas nesta tarefa" cita na coluna "Onde está na spec" o `cenarios.md` ou diz `cenarios.md: não descreve`; sem isso o
portão fica vermelho, com a linha. Caso em `portao-local.test.ts`. Recomendo **aplicar**, por correção: são quatro
reprovações em duas specs (5.0 da F6; 7.0, 16.0 e 19.0 da F6b) com a autoconferência já dizendo o mesmo.

**M4.** Causa 7. `tools/processo/portao-local.ts`, ampliando a M2 da F6 (na mesma correção): quando a árvore traz migration
que cria ou muda gatilho, check ou índice, o portão soma aos alvos os `.int.test.ts` que escrevem na tabela por SQL direto
(`update <tabela>`, `insert into <tabela>`) ou fazem `EXPLAIN` sobre ela, e os que citam o número de migration que a nova
substitui. Hoje seriam ~19 arquivos para `tentativa_atividade`: minutos a mais, só nas tarefas de migration (três na F6b).
Recomendo **aplicar**: as duas esteiras vermelhas e as duas correções da causa 7 caíram em arquivo que esse filtro puxa.

**M5.** Laço com `pgrep`. `tools/processo/hook-revisoes.ts`, modo `portao` (o `PreToolUse` de Bash): recusar o comando com
`until` ou `while` e `pgrep -f`, com a mensagem "o padrão casa com o próprio laço; espere a notificação do segundo plano ou
use `kill -0 <pid>`". Caso em `hook-portao.test.ts`. Recomendo **aplicar**: a
proibição escrita desde 18/10 não segurou a 9.0 da F6 (106 min) nem a 4.0 da F6b (30 min).

## O que foi aceito ou recusado

Joaquim, 01/12/2026, ~12:05: "aprovo", pela recomendação de cada uma.

- **Aceitas (14), nenhuma recusada.**
- **Avisos A1 a A9**, aplicados neste commit: `criar-tasks/task-template.md` (A1, A2, A3), `executar-task/SKILL.md` (A4, A6),
  `criar-prd/template.md` (A5), `seguir/passos/8-validacao-e-pouso.md` (A7, A8, A9).
- **M1**, aplicada neste commit: a seção "Subagentes por tarefa" sai de `criar-tasks/tasks-template.md` (fica um comentário
  dizendo onde eles moram), o passo 3 de `criar-tasks/SKILL.md` diz que ficam só no `N_task.md`, e `validador.md` lê os
  subagentes no cabeçalho de cada tarefa.
- **M2 a M5**, ao `TODO.md` ("Da retrospectiva da F6b"), por correção antes da primeira tarefa da F6d (A9), a M2 junto da M1
  da F6 e da M1 da F5b, a M4 junto da M2 da F6.
- **Fora do bloco:** a linha do auxiliar de `/assets/**` (F6) marcada feita no `TODO.md`.
