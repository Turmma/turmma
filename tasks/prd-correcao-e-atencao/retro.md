# Retrospectiva — correcao-e-atencao (F6d, a correção)

04/12/2026, pelo Arquiteto 2, no térreo, depois do pouso (`4b85f797`, 04/12 10:47) e da correção da `develop`
(`1acc9aa7`). É a **retro completa** (D86). A taxa caiu (9,5% contra 10,4% da F6b), mas quatro causas se repetiram.
A comparação é com a retro da F6b (`tasks/prd-prova-no-papel/retro.md`).

O contexto dos números: 13 tarefas em duas linhas, todas com o Sonnet 5.5. Três têm tela (10.0, 11.0, 12.0), e a 1.0
também mexeu em rótulos de tela. A spec tem duas migrations (0073 e a da 7.0) e uma AIA (13.0). A construção ficou
~41 h parada entre 02/12 ~07:20 e 04/12 ~00:30. Nesse intervalo o `BLOQUEIO` da 7.0 esperava o Joaquim e a 10.0 estava
parada entre a 1ª e a 2ª rodada. O `estado.md` não diz por que a linha 2 parou.

## Medidas

```
Tarefas: 13 · Rodadas de revisor: 168 · Reprovações: 16 (9,5%), sendo 13 REPROVADO e 3 AJUSTES NECESSÁRIOS
Por revisor (rodadas/reprovações):
  test-engineer 27/6 · revisor-geral 27/3 · frontend-reviewer 13/3 · conformidade-reviewer 24/2
  infra-guardian 23/1 · privacy-guardian 23/1 · tenancy-guardian 23/0 · pedagogia-reviewer 6/0 · llm-integrator 2/0
Por modelo do implementador: Sonnet nas 13 tarefas
  12,9 rodadas e 1,2 reprovação por tarefa
  2 diagnósticos do Arquiteto: 1.0 (ESCALADA do revisor-geral) e 4.0 (ESCALADA do test-engineer)
  1 BLOQUEIO: 7.0, quem assina a contestação aceita com o autor eliminado
  divergências: 3.0 (frase e pista da anulada), 5.0 (duas, detalhe), 10.0 (desenho, triada no mesmo dia que a 7.0)
  mediana do pedido ao commit: ~95 min
Rodadas por tarefa: média 12,9; a pior foi a 1.0, com 21 (3 rodadas e uma escalada)
Rodadas que caducaram sem reprovação: 67 de 168 (40%)
Correções fora de tarefa: 10
  2 da esteira por npm audit ou EXPLAIN antes da 1.0 (ws-audit, explain-extensao)
  1 da semente da vitrine (vitrine-apresentado-semeado)
  2 de esteira vermelha (plano-da-trava-da-prova, entrega-escrita-na-recorrecao)
  1 de encontro (encontro-9)
  2 da validação (M1 explicacao-na-adaptada, M2 aprovar-com-correcao-suspensa)
  1 do censo do e2e (e2e-gabarito-perto-do-prazo)
  1 na develop depois do pouso (varredura-sobra-na-develop)
  A processo-da-retro-f6b, das retros anteriores, não entra na conta
Duração:
  PRD de 23/11, revisto em 01/12. Andar aberto em 01/12 11:14; Tech Spec às 12:16; revisão da spec às 12:46;
  tarefas às 15:05
  Construção: do pedido da 1.0 (01/12 16:26) ao commit da 13.0 (04/12 06:48), ~62 h, das quais ~21 h de trabalho e ~41 h paradas
  Validação: r1 em 04/12 07:05 (APROVADA COM RESSALVAS, 2 maiores); r2 às 09:34 (APROVADA)
  Pouso: palavra às 10:47
Revisão da spec: 5 rodadas, 23 vereditos, 14 não aprovados, em ~30 min
Validação: r1 APROVADA COM RESSALVAS (0 crítico; M1 a explicação na versão adaptada, M2 aprovar com a correção suspensa)
  · r2 APROVADA
```

**Como contei.** As rodadas vêm da seção "Revisões" dos treze `N_task.md` (169 linhas). Tirei a 1ª linha do
`test-engineer` na 1.0 (SEM VEREDITO, 15:02). Ela é a auditoria do `criar-tasks`, que caiu no documento da 1.0. O
`achados/indice.md` tem menos linhas em três documentos (3.0, 9.0 e 12.0), e por isso vale a seção "Revisões".

O pedido de cada tarefa saiu das linhas "Espero:" do histórico do `estado.md` e o commit, do `git log`. Por isso a
mediana é aproximada. A 10.0 ficou fora dela, porque atravessou a parada de 41 h. A 7.0 conta da retomada (04/12
~00:45). A esteira vem de `gh run list --branch spec/correcao-e-atencao`.

| | F3 | F2b | F4 | F5a | F5b | F6 | F6b | F6d |
|---|---|---|---|---|---|---|---|---|
| Tarefas | 20 | 8 | 12 | 8 | 13 | 12 | 19 | **13** |
| Reprovações nas tarefas | 22,9% | 2,2% | 11,3% | 8,4% | 11,8% | 15,5% | 10,4% | **9,5%** |
| Rodadas por tarefa | 11,8 | 11,3 | 14,8 | 10,4 | 13,1 | 12,3 | 12,1 | **12,9** |
| Caducadas sem reprovação | 34% | 41% | 44% | 28% | 35% | 33% | 37% | **40%** |
| Correções fora de tarefa | 9 | 4 | 10 | 14 | 0 | 14 | 13 | **10** |
| Crítico ou maior no 1º /validar | 1 c, 2 M | 1 M | 1 M | nenhum | nenhum | 1 c, 2 M | 2 c | **2 M** |
| Tarefas sem nenhuma reprovação | 1 de 20 | 6 de 8 | 2 de 12 | 1 de 8 | 5 de 13 | 0 de 12 | 8 de 19 | **6 de 13** |
| Revisão da spec: rodadas (não aprovadas) | — | 19 (13) | 28 (21) | 27 (19) | 29 (19) | 19 (13) | 29 (22) | **23 (14)** |

## As cinco medidas da D79

**1. Do pedido ao commit.** A mediana foi de **~95 min** em 12 tarefas. Na F6b foi 143, na F6 171 e no F3 99. Por
tarefa:

| Tarefa | Minutos | Observação |
|---|---|---|
| 13.0 | 27 | |
| 7.0 | 53 | da retomada |
| 8.0 | 79 | |
| 3.0 | 84 | |
| 11.0 | 85 | |
| 5.0 | 92 | |
| 2.0 | 97 | |
| 12.0 | ~100 | |
| 6.0 | 112 | |
| 9.0 | 125 | |
| 4.0 | 152 | com escalada |
| 1.0 | 274 | duas correções de portão no meio, e escalada |

**2. Tarefas sem reprovação.** Foram **6 de 13**: 2.0, 6.0, 7.0, 8.0, 10.0 e 13.0. Na F6b foram 8 de 19.

**3. O grupo A (linha sem prova).** Foram **2**, contra 7 na F6b. A M2 da F6b funcionou: na 8.0, 42 de 43 mutações
ficaram vermelhas na 1ª rodada. As duas que sobraram estão fora do que a ferramenta lista (causa 3).

**4. Vermelhos da esteira por push.** A spec teve 34 execuções: 11 verdes, **4 vermelhas** e 19 canceladas. A `develop`
teve 1 vermelha.

| Commit | Causa |
|---|---|
| `785252c2` | o `ws` do `npm audit`, alerta novo (correção `ws-audit`) |
| `9fe88d7b` | o `EXPLAIN` da trava da prova pelo volume (`plano-da-trava-da-prova`) |
| `9c7fa626` e `ae16971f` | a guarda de quem escreve na `entrega`, que a 4.0 não atualizou (`entrega-escrita-na-recorrecao`) |
| `4b85f797`, na `develop` | um teste intermitente de uma correção de 16/11, sem relação com a F6d (`varredura-sobra-na-develop`) |

Na F6b foram 7 vermelhas na spec e 1 na `develop`. A `develop` ficou vermelha no pouso pela segunda spec seguida, nas
duas vezes por algo de fora da spec. Desta vez a causa foi o relógio do banco, e o `npm audit` da A8 não pegaria.

**5. Do último commit ao pedido de pouso.** O último código foi às 09:56 (`f9cf411d`). Depois vieram a validação
(10:31) e a pergunta do pouso. Deu **~35 min**, contra ~10 h 30 na F6b.

## O que as propostas da F6b fizeram

| Proposta | Resultado na F6d |
|---|---|
| A1, reler a Tech Spec e pôr o `TODO.md` no diff | A divergência silenciosa caiu de 7 para **1**: a saída mínima do `substituida` na 1.0, rodada 2, sem registro |
| A2, o caso que passa sem a regra | Caiu de 6 para **3** (causa 5, sem proposta) |
| A3, a medida no pior caso | Sem ocorrência |
| A4, a correção da 1ª rodada gera a 2ª | Voltou **2 vezes** (1.0 e 4.0), e de novo foram as duas escaladas. As formas mudaram (abaixo, "Uma vez") |
| A5, o número sobre o mundo real | Sem ocorrência: a spec não tem foto nem aparelho |
| A6, esperar a notificação e não o log | Sem ocorrência |
| A7, o commit do `validacao.md` | Funcionou: `e1249fd9` levou os dois arquivos |
| A8, o `npm audit` antes do pouso | Rodou. A `develop` caiu por outra causa (medida 4) |
| A9, o código de processo por correção antes da 1ª tarefa | Funcionou: `d9bb90cf` às 14:13 de 01/12, antes da 1.0 |
| M1, sem a tabela "Subagentes por tarefa" | Sem ocorrência |
| M2, o `--faltando` mais largo | O grupo A caiu de 7 para 2 |
| M3, a divergência sem o `cenarios.md` | Nenhuma reprovação por `cenarios.md` |
| M4, a migration puxa os testes | Funcionou: puxou `extensao.int.test.ts` para o portão da 1.0, e o empate de `EXPLAIN` apareceu antes do commit, não na esteira (causa 2) |
| M5, o laço com `pgrep -f` | Sem ocorrência |

## As causas

### 1. O valor novo numa união e os ramos que decidem por exclusão: 4 reprovações e 1 escalada (1.0)

A 1.0 pôs `substituida` em `EstadoDeEntrega`. Ela cobriu os `Record<EstadoDeEntrega, …>`, que o compilador acusa. Não
reviu as funções que tratavam os estados antigos por exclusão:

- `aprovacaoDoItem` (`textos-da-governanca.ts`) e `aprovacaoDaEntrega` (`entregas.ts`) mandavam todo estado que não
  fosse `pendente` nem `aprovada` para "rejeitou". Com isso, a governança diria que uma pessoa rejeitou um lote que ela
  aprovou. Reprovaram o `frontend-reviewer` (1ª), o `revisor-geral` (1ª) e o `conformidade-reviewer` (1ª, item 2).
- O gatilho `exigir_validacao_do_lote_aprovado` (0023) só conferia `estado = 'aprovada'`. O `substituida` entrava sem o
  registro da validação (D56). Reprovou o `conformidade-reviewer` (1ª, item 1, regra 70).
- Na 2ª rodada, a correção mapeou `substituida` para o mesmo texto de `aprovada`, sem o rótulo "Substituída" que a §5.8
  pede, e não registrou a escolha. Reprovou o `revisor-geral` (2ª), e houve escalada e diagnóstico.

**Onde evitar:** na autoconferência. O diff não mostra as cláusulas que mudam de sentido, e o `--faltando` só lista
linhas novas. A correção final trocou o `if` por um `switch` sem `default` sobre a união, e aí o compilador acusa o valor
que faltar. É o padrão de mercado (D81).

### 2. O teste que depende do que ele não controla: 6 ocorrências, em 2 rodadas e 4 correções

- **4.0, `test-engineer`, 2ª rodada.** A asserção nova dependia do sorteio de produção das versões da prova no papel
  (`sorteadorDeProducao`). Caía 1 vez em 3, e virou escalada.
- **9.0, `test-engineer`, 1ª rodada, item 2.** Dois `insert` seguidos com `now()` podem gravar o mesmo milissegundo.
- **`explain-extensao`, no portão da 1.0.** O plano escolhia o índice do vínculo conforme o banco acumulado. Faltava
  volume na `turma` e no `vinculo`, e não só na tabela medida.
- **`plano-da-trava-da-prova`, na esteira.** O volume estava nas aplicações e não nos artefatos, e o planejador entrou
  pelo `artefato`.
- **`varredura-sobra-na-develop`, na `develop`.** Uma `rodando` de 299 s venceu o limiar entre duas leituras. O teste é
  de 16/11.
- **`e2e-gabarito-perto-do-prazo`, no censo.** O `goto` frio sob a rede do perfil não usava o `loadUnthrottled`. É a
  terceira correção com a mesma receita (06/11, 22/11, 04/12).

**Onde evitar:** na autoconferência. Os itens 5 (`EXPLAIN`) e 10 (relógio) já dizem quase tudo, mas não falam do sorteio
de produção nem de "toda tabela da junção". E os `EXPLAIN` antigos foram escritos antes da receita. São cinco correções
de `EXPLAIN` por volume em nove dias (23/11 `semana-itens`, 28/11 `encerrar-provas` e `extensao`, 01/12 `extensao` de
novo e `trava-da-prova`), mais o C2 da F6b. Cada uma consertou um arquivo, quando ele virou.

### 3. A linha nova que a ferramenta não vê: 2 ocorrências (1.0, 9.0)

- **1.0, `test-engineer`, 2ª rodada.** A FK `gabarito_corrigido_artefato_do_ano_da_escola_fk` (0073) não tinha caso de
  outro ano da mesma escola, e o mutante sem o `ano_letivo_id` sobrevivia. O `--faltando` lê `CHECK (`, `TRIGGER` e
  `WHEN (` na `.sql`, mas não `REFERENCES`.
- **9.0, `test-engineer`, 1ª rodada.** O `correcao.questao === indice + 1` dentro do `findLast((correcao) => …)` de
  `ConteudoDoArtefato.tsx` não tinha bloco. O `return-cmp` olha o `return`, e não o corpo de uma arrow sem chaves.

**Onde evitar:** na ferramenta (`tools/processo/mutacoes.ts`), na mesma linha da M2 da F6b.

### 4. A contradição com uma decisão do Joaquim que vai ao `TODO.md`: 2 ocorrências (13.0, correção M2)

- **13.0.** A AIA (1.7 e 1.9) dizia que o lote pendente não se aprova com a correção suspensa, e o código deixava
  aprovar. A tarefa descreveu o código na 6.5 e pôs a linha no `TODO.md` com "dono: Joaquim". O `conformidade-reviewer` e
  o `revisor-geral` aprovaram, porque o registro estava honesto. Ninguém levou a contradição ao Joaquim, e ela voltou
  como o **M2 da validação**: parada, correção e rodada 2.
- **Correção M2.** Ela achou o mesmo desencontro na AIA da adaptação (1.7 e 1.9) e também o mandou ao `TODO.md`. Chegou
  ao Joaquim só como lembrete na pergunta do pouso.

**Onde evitar:** no relatório do Implementador e na leitura do Orquestrador. O `TODO.md` é lista de trabalho, não fila de
decisão. A linha com "dono: Joaquim" que nasce numa tarefa precisa chegar a ele quando nasce. Com a delegação da noite de
04/12, quem decidiria era o Orquestrador, pela recomendação do Arquiteto, horas antes da validação.

### 5. O caso que passa sem a regra: 3 ocorrências (1.0, 3.0, 4.0), sem proposta

- **3.0, `test-engineer`, 1ª rodada.** O nome do caso prometia "9 de 10 colegas acertaram", e o corpo não montava colega
  nenhum.
- **4.0, `test-engineer`, 1ª rodada.** `expect(bia.usuarioId).not.toBe('')` sempre passa.
- **1.0.** O caso "o artefato é da escola **e do ano**" só tentava outra escola. Contei na causa 3, porque a ferramenta
  pode ver.

Os itens 5 e 11 da autoconferência já dizem isso desde a F6 e a F6b, e a taxa caiu de 6 para 3. O `test-engineer` pegou
as três na rodada em que apareceram, ao custo de uma rodada cada. Mais texto não segurou nas duas specs anteriores, e não
vejo forma mecânica barata. **Fica sem proposta**, e a medida fica para a F6e.

### Uma vez, ou sem proposta

- **O runbook corrompido (5.0).** A edição de `docs/runbook.md` duplicou ~340 linhas e colou o fim de outra seção. Uma
  rodada só teve cinco reprovações (`revisor-geral`, `conformidade-reviewer`, `infra-guardian`, `privacy-guardian`,
  `test-engineer`). O teste passou a recusar o marcador repetido. Foi uma vez.
- **A ordem com duas saídas (1.0, rodada 1).** O `frontend-reviewer` aceitava a "saída mínima" e o `revisor-geral` pedia
  o rótulo da §5.8, e a ordem levou as duas. A regra da Mesa já manda achado contraditório para `DIVERGÊNCIA`
  (`revisar-tarefa`, "Regras da ordem"). Foi uma vez.
- **"Marcou D" na contestação (11.0, `frontend-reviewer`).** A alternativa contestada aparecia como se fosse a resposta da
  prova.
- **O erro abaixo da dobra da folha a 360 × 640 (12.0, `frontend-reviewer`).**
- **O encontro em conflito (`encontro-9`).** A 5.0 e a 9.0, em linhas diferentes, mudaram o mesmo
  `registrosDaAplicacao`. Na F6b houve um encontro em conflito também. Se voltar na F6e, a proposta é o `criar-tasks`
  não pôr em linhas paralelas tarefas que citam a mesma função na Tech Spec.
- **A guarda de quem escreve na `entrega` (`entrega-escrita-na-recorrecao`).** Ela é uma lista fechada por pasta, e o
  teste dela não estava nos alvos do portão da 4.0.
- **A semente da vitrine com o `apresentado` antigo (`vitrine-apresentado-semeado`).** A cópia da semente em
  `escola-tutor.fixture.ts` foi para o `TODO.md`.
- **O BLOQUEIO da 7.0.** O PRD e a Tech Spec não diziam quem assina a contestação aceita com o autor eliminado. A
  resposta foi A, em 04/12.
- **O M1 da validação.** A versão adaptada pedida depois da correção herdava a explicação antiga. A spec tinha o
  critério, e a 9.0 cobriu o aluno, o PDF e o gabarito que vai ao modelo, mas não a explicação.
- **Ambiente.** O token do `gh` expirou (5 pushes de encontro falharam até a renovação). O `maestri floor create` falhou
  três vezes (WSL). Houve 46 min de atraso na partida da 1.0.
- **A parada de 41 h.** O `estado.md` registra o `BLOQUEIO` da 7.0, mas não por que a linha 2 parou com a 10.0 no meio.

## O que tirar

O `tenancy-guardian` (23/0) e o `pedagogia-reviewer` (6/0) não reprovaram nenhuma tarefa. O `tenancy-guardian` é o veto da
regra 10 e reprovou na revisão da spec, então fica. O `pedagogia-reviewer` também reprovou na revisão da spec. Não há
item de checklist sem uso que valha tirar.

## Propostas

### Avisos (aplicar depois de 13:45 de 04/12, se o Joaquim não objetar)

**A1. Causa 1.** Em `.claude/skills/criar-tasks/task-template.md`, autoconferência 1, no fim do item, acrescentar:

> Valor novo numa união (um estado, um papel, um tipo de entrega) muda o sentido das cláusulas antigas que decidem por
> exclusão (`else`, `!== 'pendente'`, o ternário, `= 'aprovada'` no gatilho), e elas não aparecem no diff. Procure cada
> valor antigo com `grep`. Troque o `if` de exclusão por `switch` sem `default` sobre a união, que o compilador acusa. No
> SQL, cada função e gatilho que compara o estado entra na migration. Na 1.0 da F6d, o `substituida` virou "rejeitou" em
> duas telas e entrou sem validação pelo gatilho: quatro reprovações e uma escalada.

Efeito esperado: as quatro reprovações da 1.0.

**A2. Causa 2.** No mesmo arquivo:

- No item 5, depois de "com `analyze` (como `apps/api/test/arquivo-do-titular.int.test.ts`)", acrescentar:

  > em toda tabela da junção, e não só na medida (a `turma` e o `vinculo` de `extensao.int.test.ts`, o `artefato` de
  > `tutor-trava-da-prova.int.test.ts`: duas correções na F6d), e o caso confere que o volume existe antes de ler o plano

- No fim do item 10, acrescentar:

  > O sorteio de produção (`sorteadorDeProducao`, o rodízio das versões) não decide o caso. Injete o sorteio, ou ache o
  > aluno pelo dado (a folha, a versão) e não pelo nome, e rode o caso novo cinco vezes antes da rodada: a 4.0 da F6d
  > caía 1 vez em 3. Duas linhas gravadas com `now()` em `insert` seguidos podem ter o mesmo milissegundo, então separe
  > as datas por construção (9.0).

Efeito esperado: as duas reprovações da causa 2 e os `EXPLAIN` novos.

**A3. Causa 4.** Três mudanças:

- Em `.claude/skills/executar-task/SKILL.md`, no bloco do `RELATÓRIO`, e em `.claude/skills/corrigir/SKILL.md`, seção 7,
  acrescentar a linha:

  ```
  Para o Joaquim: <cada linha nova do TODO.md com dono Joaquim, ou documento que contradiz decisão dele | nenhuma>
  ```

- Em `executar-task`, logo abaixo do bloco, acrescentar:

  > Contradição entre o código e um documento que registra decisão do Joaquim (a AIA, `docs/mvp-rapido.md`, `docs/lgpd.md`)
  > vai nessa linha, além do `TODO.md`. Na F6d, a 13.0 deixou no `TODO.md` a AIA que dizia o contrário do código, e ela só
  > chegou a ele como o M2 da validação.

- Em `.claude/skills/seguir/passos/6-tarefa.md`, no item "`RELATÓRIO` com `STATUS: SUCESSO`", acrescentar:

  > Com `Para o Joaquim:` preenchido, abra "Esperando o Joaquim" no `estado.md` antes da próxima partida (passo 7). Com a
  > decisão delegada, registre em "O que decidi sem perguntar", pela recomendação do Arquiteto. Não espere a validação.

Efeito esperado: o M2 da validação resolvido horas antes, sem rodada 2.

### Confirmações

**M1. Causa 3.** Em `tools/processo/mutacoes.ts`, o `--faltando` passa a listar mais duas formas:

- (a) a arrow sem chaves cujo corpo é uma comparação (`=> a === b`, com `<`, `<=`, `>`, `>=`, `===` e `!==` entre
  espaços), ao lado do `return-cmp`;
- (b) na migration `.sql`, a linha com `REFERENCES` (a FK composta com o ano), ao lado do `CHECK`, do `TRIGGER` e do
  `WHEN`.

Os casos ficam em `mutacoes.test.ts`, com a linha da 9.0 e a FK da 0073. Recomendo **aplicar**, por correção numa linha
ociosa da F6e antes da primeira tarefa dela (A9 da F6b). As duas ocorrências do grupo A teriam saído na lista.

**M2. Causa 2.** Uma correção que varre os `EXPLAIN`. Os ~27 `*.int.test.ts` com `EXPLAIN` são auditados, e os que
semeiam volume só na tabela medida (ou não semeiam) ganham, na transação desfeita, volume em toda tabela da junção, com
`analyze` delas e o `expect` de que o volume existe. É a receita das correções `explain-extensao` e
`plano-da-trava-da-prova`. A prova continua igual ou mais estrita, e nada fica no banco. Recomendo **aplicar**, por
correção numa linha ociosa da F6e, enquanto o PRD e a Tech Spec dela andam. Foram cinco correções do mesmo tipo em nove
dias, cada uma consertando o arquivo que virou: a varredura custa uma vez o que hoje custa a cada esteira vermelha.

## O que foi aceito ou recusado

O Joaquim respondeu "aprovo" em 04/12/2026, ~13:09, pela recomendação de cada uma.

- **Aceitas: 5. Recusadas: nenhuma.**
- **Avisos A1 a A3**, aplicados neste commit, sem esperar as 13:45, porque o "aprovo" cobriu o bloco:
  - A1 e A2 em `criar-tasks/task-template.md`, nos itens 1, 5 e 10 da autoconferência (o número de perguntas continua 13);
  - A3 em `executar-task/SKILL.md` e `corrigir/SKILL.md` (a linha `Para o Joaquim:`), e em `seguir/passos/7-paradas.md`,
    item 5, com a regra.
- **O A3 no passo 6.** O `seguir/passos/6-tarefa.md` tem só a remissão "Com `Para o Joaquim:`, parada (passo 7)", porque
  o `seguir.test.ts` limita a soma de `SKILL.md`, `protocolo.md` e `6-tarefa.md` a 24 000 B. A soma tinha 15 B livres. O
  espaço veio do alinhamento do comentário do `maestri floor list`, e a soma ficou em 23 993 B.
- **M1 e M2** foram ao `TODO.md`, na seção "Da retrospectiva da F6d". Entram por correção numa linha ociosa da F6e,
  antes da primeira tarefa dela (A9 da F6b).
