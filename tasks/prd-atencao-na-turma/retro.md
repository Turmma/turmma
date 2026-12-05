# Retrospectiva — atencao-na-turma (F6e)

05/12/2026, pelo Arquiteto 2, no térreo, depois do pouso (`62e279a0`, esteira da `develop` verde às 14:11). É a **retro
completa** (D86). A taxa das tarefas caiu para 0,8%, contra 9,5% na F6d, mas três causas se repetiram fora das tarefas: na
revisão da spec, na validação e na esteira. A comparação é com a retro da F6d (`tasks/prd-correcao-e-atencao/retro.md`).

O contexto dos números: 12 tarefas em três linhas, todas com o Sonnet 5.5, e cinco delas com tela (8.0, 9.0, 10.0, 11.0 e
parte da 3.0). A spec não tem migration e tem uma AIA, na 12.0. O PRD foi cortado da F6d em 01/12. A construção parou ~4 h
na noite de 04/12 a pedido do Joaquim, entre a 1ª rodada da 9.0 (20:57) e a retomada (~00:50).

## Medidas

```
Tarefas: 12 · Rodadas de revisor: 131 · Reprovações: 1 (0,8%)
Por revisor (rodadas/reprovações):
  test-engineer 23/1 · revisor-geral 23/0 · conformidade-reviewer 20/0 · privacy-guardian 20/0
  tenancy-guardian 19/0 · infra-guardian 19/0 · frontend-reviewer 7/0
Por modelo do implementador: Sonnet nas 12 tarefas
  10,9 rodadas e 0,1 reprovação por tarefa
  nenhum diagnóstico do Arquiteto, nenhuma escalada, nenhum BLOQUEIO
  1 divergência: 10.0, texto da origem da ficha (RF2), triada como detalhe
  mediana do pedido ao commit: ~94 min
Rodadas por tarefa: média 10,9; as piores foram 8.0, 10.0 e 11.0, com 14 cada (duas rodadas de sete revisores)
Rodadas que caducaram sem reprovação: 56 de 131 (43%)
Correções fora de tarefa: 7
  2 da retro da F6d, antes da 1.0 (faltando-arrow-e-references, explain-com-volume-na-juncao)
  3 de teste antigo intermitente (pulso-parado-40-min-intermitente, turmas-nao-lida-intermitente,
    limpeza-do-painel-fk-orcamento)
  2 de leitura quadrática com a escola fora da estatística (transferencia-501-estoura-prazo-na-esteira,
    lista-da-virada-em-laco-aninhado)
Duração:
  PRD de 01/12 (cortado da F6d). Andar aberto em 04/12 13:00; Tech Spec às 13:12; revisão da spec às 13:39;
  tarefas às 13:59
  Construção: do pedido da 1.0 (04/12 14:05) ao commit da 11.0 (05/12 08:44), ~18 h 40, com ~4 h de pausa
  Validação: r1 em 05/12 08:56 (APROVADA COM RESSALVAS, 2 maiores, aceitas sem código); revisão da D69 e da D88 às 10:46
  Pouso: esteira da develop verde às 14:11
Revisão da spec: 9 rodadas, 18 vereditos, 12 não aprovados, em 27 min
Conferência das tarefas: 3 rodadas do test-engineer (13:49 a 13:59), 2 não aprovadas
Validação: r1 APROVADA COM RESSALVAS (0 crítico; M1 a contestação de "Não enviou"; M2 a D69 sem a nota da D88), sem r2
```

**Como contei.** As rodadas vêm da seção "Revisões" dos doze `N_task.md` (133 linhas). Tirei as duas do `test-engineer`
no documento da 5.0 às 13:58 e às 13:59: são da conferência das tarefas, anteriores ao commit do `tasks.md` (13:59). Tirei
também a 10ª do `revisao-spec.md`, às 13:53, que é a mesma conferência. O pedido de cada tarefa vem das linhas "Espero:"
do histórico do `estado.md`, e o commit vem do `git log`. A 5.0 e a 9.0 ficaram fora da mediana porque atravessaram a pausa.
A esteira vem de `gh run list --branch spec/atencao-na-turma`.

| | F3 | F2b | F4 | F5a | F5b | F6 | F6b | F6d | F6e |
|---|---|---|---|---|---|---|---|---|---|
| Tarefas | 20 | 8 | 12 | 8 | 13 | 12 | 19 | 13 | **12** |
| Reprovações nas tarefas | 22,9% | 2,2% | 11,3% | 8,4% | 11,8% | 15,5% | 10,4% | 9,5% | **0,8%** |
| Rodadas por tarefa | 11,8 | 11,3 | 14,8 | 10,4 | 13,1 | 12,3 | 12,1 | 12,9 | **10,9** |
| Caducadas sem reprovação | 34% | 41% | 44% | 28% | 35% | 33% | 37% | 40% | **43%** |
| Correções fora de tarefa | 9 | 4 | 10 | 14 | 0 | 14 | 13 | 10 | **7** |
| Crítico ou maior no 1º /validar | 1 c, 2 M | 1 M | 1 M | nenhum | nenhum | 1 c, 2 M | 2 c | 2 M | **2 M** |
| Tarefas sem nenhuma reprovação | 1 de 20 | 6 de 8 | 2 de 12 | 1 de 8 | 5 de 13 | 0 de 12 | 8 de 19 | 6 de 13 | **11 de 12** |
| Revisão da spec: vereditos (não aprovados) | — | 19 (13) | 28 (21) | 27 (19) | 29 (19) | 19 (13) | 29 (22) | 23 (14) | **18 (12)** |

## As cinco medidas da D79

**1. Do pedido ao commit.** A mediana foi de **~94 min**, em 10 tarefas. Na F6d foi ~95, na F6b 143 e no F3 99.

| Tarefa | Minutos | Observação |
|---|---|---|
| 2.0 | 66 | |
| 6.0 | ~78 | |
| 7.0 | 78 | |
| 12.0 | 81 | |
| 4.0 | 84 | |
| 1.0 | 104 | |
| 3.0 | 108 | |
| 11.0 | 145 | |
| 8.0 | 159 | ficou parada na fila da trava de carga |
| 10.0 | 173 | divergência de desenho no meio |
| 5.0, 9.0 | — | atravessaram a pausa |

**2. Tarefas sem reprovação.** Foram **11 de 12**. A única reprovação foi a 1.0, na 1ª rodada do `test-engineer`. Na F6d
foram 6 de 13.

**3. O grupo A (linha sem prova).** Foi **1**, contra 2 na F6d. Na 1.0, seis campos de data do contrato (`z.iso.datetime()`)
não tinham bloco, e o `--faltando` não acusou nenhum deles, porque campo de schema não é linha com condição. Aconteceu uma
vez e fica sem proposta. Se voltar, o `--faltando` passa a listar o campo de schema com formato.

**4. Vermelhos da esteira por push.** A spec teve 30 execuções: 12 verdes, **2 vermelhas** e 16 canceladas. Na F6d foram
4 vermelhas. A `develop` ficou **verde no pouso**, pela primeira vez em três specs.

| Commit | Causa |
|---|---|
| `cea41120` | 501 transferidos estouram o `statement_timeout`. Leitura quadrática da F2 com a escola fora da estatística (causa 3) |
| `4006f70f` | a `OrcamentoGauge` regravava `orcamento_ia_do_mes` no meio da limpeza do e2e. Corrida de uma correção de 21/11 |

As duas vieram de código anterior à spec, e as duas foram corrigidas numa linha ociosa, sem parar outra linha.

**5. Do último commit ao pedido de pouso.** O último código foi às 08:44 (`57b347a1`), e o pedido de pouso entrou no
`estado.md` com o `62e279a0`, às 10:48. Deu **~2 h 04**, contra ~35 min na F6d. A validação levou 10 min. O resto foi
a resposta do Joaquim às duas maiores (09:05) e a revisão da D69 e da D88, às 10:46, que passou por outra confirmação dele
no terminal do Arquiteto. É o custo da causa 2.

## O que as propostas da F6d fizeram

| Proposta | Resultado na F6e |
|---|---|
| A1, valor novo numa união | Sem ocorrência. O `estaAberta` da 1.0 saiu com `switch` sem `default`, como a armadilha da tarefa pedia |
| A2, `EXPLAIN` com toda a junção, sorteio e `now()` | Sem `EXPLAIN` vermelho na esteira. O vício do planejador apareceu por outro lado: a escola fora da estatística (causa 3) |
| A3, a linha `Para o Joaquim:` | Funcionou. A 12.0 levou as três perguntas às 07:45, mais de 1 h antes da validação, e não houve rodada 2. As duas viraram maiores porque a resposta veio depois do veredito (causa 2) |
| M1, `--faltando` com arrow e `REFERENCES` | Aplicada em `6348977b`, antes da 1.0. O grupo A caiu para 1, e esse 1 tem outra forma (medida 3) |
| M2, varredura dos `EXPLAIN` | Aplicada em `93eb51e4`. Nenhum `EXPLAIN` virou na esteira |

## As causas

### 1. A regra de "entregou" foi reescrita na Tech Spec, em vez de partir da função da tela do aluno: 10 dos 12 vereditos não aprovados da revisão da spec

A Tech Spec definiu "Não enviou" do zero, e a definição mudou cinco vezes:

- **Rodada 1, `conformidade-reviewer`.** O aluno no tempo quando a professora encerra é corrigido sem `enviada_em` e virava
  "Não enviou" ao lado do próprio acerto.
- **Rodada 2, `conformidade-reviewer` e `test-engineer`.** Com a correção suspensa não há lote, e o "entregou pelo lote"
  falhava. A `enviadaEm` precisava ser nula no encerramento e no papel.
- **Rodada 3, `test-engineer`.** Faltava a `enviadaEm` nula do papel na ficha.
- **Rodada 4, `test-engineer`.** O "limite vencido como `envioDaTentativa`" olhava só o limite base. A decisão foi tirar a
  cláusula, com uma janela de "cerca de 1 min".
- **Rodada 5, `conformidade-reviewer` e `test-engineer`.** A janela era falsa: por dias, a tela do aluno diria "enviada" e
  a lista diria "Não enviou". Voltou o limite efetivo, e o `envioDaTentativa` foi movido para o `packages/core`, uma função
  só para o aluno e para a ficha.
- **Rodadas 6 a 8, `test-engineer`.** Os números dos cenários do limite efetivo: extensão já vencida, indisponibilidade e
  pulso parado.

O ponto de chegada era a função que a tela do aluno já usava (`minha-atividade.service.ts`), e a regra 70, item 7, mais a
D88, exigem que as duas telas digam o mesmo. A revisão custou pouco tempo (27 min), mas oito rodadas do `test-engineer` são
oito leituras inteiras da spec. E a definição errada da rodada 4 teria chegado ao código se o `conformidade-reviewer` não
voltasse na 5.

**Onde evitar:** na Tech Spec, no passo 2 do `criar-techspec` ("Explorar o projeto"). Ele já diz "reaproveitar o que
existe", mas não diz que um estado que outra tela mostra se calcula pela mesma função.

### 2. O documento prometia mais que a decisão, e só a validação viu: 2 maiores

- **D69 sem a nota da D88.** A D88 (23/11) mudou de onde sai "precisa de atenção": acerto por habilidade e entrega, sem o
  Tutor. A D69 continuou dizendo "onde travou" até a validação. O `registrar-decisao` só manda revisar a D que a decisão nova
  "contradiz", e a D88 foi registrada como decisão nova sobre um assunto que a D69 também descrevia.
- **O PRD e o roadmap prometiam "caminho de contestação"** para todo motivo de atenção (PRD §2 e §8b, `ROADMAP.md`, "Pronto
  quando"). A D88, item 7, só prevê a contestação de questão, e nenhum RF cobria o "Não enviou". O PRD foi cortado da F6d em
  01/12, depois da D88, e a promessa veio junto, sem RF.

As duas chegaram ao Joaquim pela 12.0 (A3 da F6d), mas depois de a validação começar. As duas foram aceitas sem código, e o
pouso esperou a revisão das decisões (medida 5).

**Onde evitar:** no `registrar-decisao`, procurando as D que descrevem o mesmo assunto, e no `criar-prd`, onde cada promessa
do objetivo e do "Pronto quando" precisa de um RF ou de uma linha que a tire.

### 3. A consulta que só é rápida com a escola na estatística do banco: 3 ocorrências

- **`ListaRepository.paraReimportar` (F2).** A 9.0 deixou a esteira vermelha com 501 transferidos: 1,3 s com 3.000 alunos e
  a escola fora da estatística, contra 2 ms com ela. Correção `transferencia-501-estoura-prazo-na-esteira`.
- **`ListaRepository.daVirada` (F2).** O mesmo vício, achado pelo `infra-guardian` e corrigido antes de virar: 2.098 ms com
  6.000 alunos, contra 33 ms depois. A virada de ano é em janeiro. Correção `lista-da-virada-em-laco-aninhado`.
- **`AtencaoRepository.acertos` (F6e, 3.0).** ~900 ms com 200 lotes quando a estatística diz que as tabelas estão vazias,
  contra o `statement_timeout` de 2 s da API. O caso do teto caiu uma vez no portão da 6.0, e o teste passou a rodar `analyze`
  no que semeia. A consulta continua igual, e o item está no `TODO.md` com o destino "a próxima tarefa que mudar a consulta".

A estatística fica velha justamente quando a escola acaba de entrar ou o lote acaba de ser gravado: na importação, no
convite, na virada e no primeiro dia de uso. No piloto, esse é o primeiro dia de cada escola. O `EXPLAIN` com `analyze`, que
a receita do item 5 da autoconferência manda fazer, mede o caso normal e esconde esse.

**Onde evitar:** na autoconferência (item 5) e no `infra-guardian` (item 7, "Índice e paginação"), que só pede índice que
comece pelo escopo.

### 4. O `merge=union` do `TODO.md` duplica o item que uma linha editou: 3 ocorrências

- O item "Medir a ficha abaixo de 500 ms" ficou `[ ]` sob a 5.0 e `[x]` sob outra correção. O `privacy-guardian` e a
  validação apontaram, e ele já foi unificado.
- Os três itens da 6.0 ainda aparecem duas vezes no `TODO.md`: sob "Da atencao-na-turma, tarefa 6.0" e de novo no fim de
  "tarefa 10.0, fora dela".
- O M2 da retro da F6d aparece `[x]` (feito) e de novo `[ ]` logo abaixo, na seção "Da retrospectiva da F6d". Achei ao
  aplicar esta retro, depois da resposta do Joaquim.

O `.gitattributes` junta `TODO.md`, `techspec.md` e `achados/indice.md` por união. Quando uma linha edita um item e a outra
acrescenta perto dele, o encontro fica com as duas versões. No `techspec.md` isso não aconteceu: nenhuma linha longa aparece
repetida.

**Onde evitar:** no encontro (`tools/processo/linhas.ts`).

### 5. O teste antigo que cai sob a carga de três linhas: 3 correções, sem proposta

O `pulso.int.test.ts` deixava uma queda no banco. O `Turmas.test.tsx:488` lia um cursor fora do contrato. A limpeza do
painel no e2e corria com a `OrcamentoGauge`. Os três testes são anteriores à spec e apareceram com três portões e a esteira
rodando juntos. Cada um foi corrigido numa linha ociosa, e só o segundo segurou uma tarefa (a 5.0, na mesma linha). O item
10 da autoconferência (A2 da F6d) cobre o teste novo, e para o antigo o processo já absorve sem custo no caminho crítico.
**Fica sem proposta.**

### Uma vez, ou sem proposta

- **O relatório que afirmou antes de acontecer (9.0).** O 1º relatório disse "Telas vistas: sim" antes de o Implementador 3
  abrir as fotos na sessão retomada. Ele se corrigiu no 2º relatório, e as fotos não tinham defeito. Foi uma vez.
- **Os seis campos de data sem bloco (1.0).** Medida 3.
- **A divergência da 10.0.** O texto da origem da ficha (RF2) foi triado como detalhe e levado no commit da tarefa. O
  procedimento funcionou.
- **As 56 rodadas que caducaram (43%).** Sete tarefas (2.0, 3.0, 6.0, 7.0, 8.0, 10.0 e 11.0) tiveram a 1ª rodada toda
  aprovada e uma 2ª inteira só para as recomendações, ~30 min cada. É a regra do `revisar-tarefa` ("Anularia as aprovações não
  é motivo para não aplicar"), escrita depois da A0b, e a taxa está na faixa de sempre (28% a 44%). Fica sem proposta. Se o
  Joaquim quiser trocar qualidade por tempo, a mudança é aplicar só a recomendação de revisor que reprovou quando a 1ª rodada
  aprova inteira.
- **A sessão que caiu com o disco USB (1.0, 14:30).** É ambiente.

## O que tirar

Nas tarefas, só o `test-engineer` reprovou. Todos os guardiões com veto passaram as 12 tarefas sem reprovar. O
`privacy-guardian` e o `conformidade-reviewer` reprovaram na revisão da spec, e o `conformidade-reviewer` pegou ali o erro
mais caro da spec (causa 1, rodada 5). Não há item de checklist sem uso que valha tirar.

## Propostas

### Avisos (aplicar depois de 15:22 de 05/12, se o Joaquim não objetar)

**A1. Causa 1.** Em `.claude/skills/criar-techspec/SKILL.md`, passo 2, no fim do parágrafo "Reaproveitar o que existe…",
acrescentar:

> Estado que outra tela já mostra (entregue, aberta, aprovada, no prazo) sai da função que o calcula hoje. Cite
> `arquivo:linha` dela na Tech Spec e use a mesma, movida para o `packages/core` se duas pontas precisarem. Escrever a regra
> de novo põe duas telas para discordar (regra 70, item 7). Na F6e, o "Não enviou" foi reescrito cinco vezes na revisão da
> spec, com dez vereditos não aprovados, até virar o `envioDaTentativa` da tela do aluno.

Efeito esperado: a revisão da spec da próxima funcionalidade que reler um estado sem redefinir a regra.

**A2. Causa 2, a decisão.** Em `.claude/skills/registrar-decisao/SKILL.md`, seção 2, depois do item "Contradiz uma decisão
D<n> existente?", acrescentar:

> - Descreve um assunto que outra D<n> também descreve (de onde sai um sinal, quem vê, o que conta)? Procure os termos com
>   `grep` em `docs/decisoes.md`, e cada D que diz outra coisa ganha o `Revista em <data>: ver D<nova>`, mesmo quando a
>   decisão nova não a cita. A D88 (23/11) mudou de onde sai "precisa de atenção", e a D69 continuou dizendo "onde travou"
>   até a validação da F6e, que a deu como maior.

**A3. Causa 2, o PRD.** Em `.claude/skills/criar-prd/SKILL.md`, passo 3, depois do bloco "ruim/bom", acrescentar:

> Cada promessa do objetivo (§2), das salvaguardas e do "Pronto quando" do roadmap tem um RF que a cumpre ou sai do texto.
> Se a decisão cobre só parte dela, o PRD diz qual parte fica de fora. Na F6e, o PRD prometia "caminho de contestação" para
> todo motivo, a D88 só cobria a questão corrigida errado, e a diferença só apareceu como maior da validação.

Efeito esperado (A2 e A3): as duas maiores da validação, e as ~2 h entre o último commit e o pedido de pouso.

**A4. Causa 3.** Em `.claude/skills/criar-tasks/task-template.md`, item 5 da autoconferência, depois de "…é plantada no
próprio arquivo.", acrescentar:

> A consulta que roda logo depois de a escola ou o lote nascer (importação, convite, virada, lote aprovado) também se mede
> com a escola fora da estatística, sem `analyze` depois de semear, e fica abaixo do `statement_timeout` com folga. Com
> `analyze`, o `EXPLAIN` mostra o caso normal e esconde esse. Na F6e: `paraReimportar` 1,3 s, `daVirada` 2,1 s e
> `AtencaoRepository.acertos` ~900 ms, contra 2 s.

### Confirmações

**M1. Causa 3.** Em `.claude/agents/infra-guardian.md`, "O que verificar", item 7, acrescentar ao fim:

> A consulta com junção que roda logo depois de a escola ou o lote nascer (importação, convite, virada, aprovação) tem medida
> com a escola fora da estatística, ou é escrita em leituras de uma tabela só, que não dependem da estimativa do
> planejador. Medida só com `analyze` não prova esse caso.

Recomendo **aplicar**. Foram três consultas em dois dias, uma delas nova. Na 6.0, o `infra-guardian` viu o caso da
`acertos` e o deixou como recomendação, porque o item 7 não o pede. A mudança não afrouxa nada: é uma exigência nova.

**M2. Causa 3.** Uma correção que mede o `AtencaoRepository.acertos` com a estatística velha e a escola fora dela, com o
volume do teto (200 lotes, 45 alunos), e reescreve a consulta se ela passar de 500 ms (a meta da ficha). Seria a receita
das duas correções da F6e: leituras de uma tabela, juntadas no service. Recomendo **aplicar**, por correção numa linha ociosa
da próxima spec, antes da primeira tarefa dela (A9 da F6b). Hoje o item está no `TODO.md` esperando uma tarefa que mude a
consulta, e nenhuma está prevista antes do piloto, que é quando a primeira escola entra com a estatística vazia.

**M3. Causa 4.** No encontro (`tools/processo/linhas.ts encontro`), depois do merge, conferir se o `TODO.md` e o
`techspec.md` ficaram com uma linha longa repetida que nenhum dos dois lados tinha, e recusar o encontro com a linha. Recomendo
**não aplicar**. O defeito até aqui custou dois itens repetidos no `TODO.md`, e a guarda custa código e teste de processo. Se a
repetição aparecer no `techspec.md`, onde o Implementador leria duas versões da regra, aplicar. O bloco repetido da 6.0 fica
para o Orquestrador apagar na próxima edição do `TODO.md`.

## O que foi aceito ou recusado

O Joaquim respondeu "aprovo" em 05/12/2026, ~14:57, pela recomendação de cada uma.

- **Aceitas: 6. Recusada: 1** (M3, pela recomendação: até aqui a repetição só apareceu no `TODO.md`).
- **Avisos A1 a A4**, aplicados neste commit sem esperar as 15:22, porque o "aprovo" cobriu o bloco:
  - A1 em `criar-techspec/SKILL.md`, passo 2;
  - A2 em `registrar-decisao/SKILL.md`, seção 2;
  - A3 em `criar-prd/SKILL.md`, passo 3;
  - A4 em `criar-tasks/task-template.md`, item 5 da autoconferência (o número de perguntas continua 13).
- **M1 não entrou neste commit.** A lista "O que verificar" de um guardião com veto é comparada com a gravação de
  `tools/processo/harness/__fixtures__/revisores-antes/` (RF21, `revisores.test.ts`), que só muda por tarefa própria. A edição
  deixava o teste vermelho, e eu a desfiz. A M1 vai ao `TODO.md`, como correção que regrava a gravação, com revisores.
- **M1 e M2** estão no `TODO.md`, na seção "Da retrospectiva da F6e". Entram por correção numa linha ociosa da próxima spec,
  antes da primeira tarefa dela (A9 da F6b).
- **A terceira ocorrência da causa 4** (o M2 da F6d repetido) apareceu depois do "aprovo". Não muda a recomendação da M3,
  porque continua só no `TODO.md`. As duas repetições que sobram (a da 6.0 e o M2 da F6d) ficam para o Orquestrador apagar.
