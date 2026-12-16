# Retrospectiva — assistente-e-papel-na-discursiva (F6f)

16/12/2026, pelo Arquiteto 2, no térreo, depois do pouso (`f10d7ab0`, validação aprovada na rodada 1). É a **retro
completa** (D86). A taxa de reprovação caiu para 8,0%, contra 11,1% na F6c. Mas uma causa só se repetiu em duas tarefas e
em cinco correções: **a guarda da D55 escrita como lista de palavras**. Ela levou 11 das 20 reprovações, 11 dos 12
AJUSTES, cinco dos seis BLOQUEIOs da Mesa e 13 das 21 paradas do Joaquim. A comparação é com a retro da F6c
(`tasks/prd-discursiva-e-redacao/retro.md`).

O contexto dos números: 14 tarefas em três linhas, todas com o Sonnet 5.5. Treze são de porte grande, e cinco têm tela
(9.0 a 13.0). A spec tem duas migrations (`0077` e `0078`) e uma tarefa de IA nova (`gerar_rubrica`). A
máquina não tinha servidor de modelo, e a rodada das amostras com o modelo (14.3) ficou adiada pela resposta (i) do
Joaquim. Houve três interrupções: o reinício da máquina (14/12 ~07:13), o modo jogo (14/12 11:48 a 22:31) e um reinício do
portão (15/12 15:56).

## Medidas

```
Tarefas: 14 · Rodadas de revisor: 250 · Reprovações: 20 (8,0%); com os 12 AJUSTES (llm-integrator, pedagogia-reviewer,
  frontend-reviewer, sem veto), 32 (12,8%)
Por revisor (rodadas/reprovações):
  test-engineer 36/12 · revisor-geral 36/4 · conformidade-reviewer 35/4 · infra-guardian 35/0 · privacy-guardian 35/0
  tenancy-guardian 35/0 · llm-integrator 15/6 ajustes · frontend-reviewer 12/1 ajuste · pedagogia-reviewer 11/5 ajustes
Por modelo do implementador: Sonnet 5.5 nas 14 tarefas
  17,9 rodadas e 1,4 reprovação por tarefa
  1 escalada e 4 BLOQUEIOs da Mesa nas tarefas, todos na 3.0; 1 diagnóstico do Arquiteto (diagnostico-3)
  nas correções: 2 escaladas (meus-dados, nome-proprio), 2 diagnósticos e 2 BLOQUEIOs
  divergências: 2.0 (mal-entendido), 3.0 e 6.0 (detalhe), 8.0 (ordem), 10.0 (seis: três de desenho, três da Mesa), 14.0
  (BLOQUEIO do Arquiteto, as amostras)
  mediana do pedido ao commit: ~129 min
Rodadas por tarefa: média 17,9; sem a 3.0 e a 10.0, 13,3. A pior foi a 3.0, com 56 (sete rodadas)
Rodadas que caducaram sem reprovação: 122 de 250 (49%); sem a 3.0 e a 10.0, 71 de 160 (44%)
Correções fora de tarefa: 19
  5 da guarda da D55 (formas-do-colado, nome-proprio, autoria-com-sobrenome-composto, artigo-maiusculo,
    artigo-minusculo-e-quebra-de-linha)
  7 de esteira vermelha (meus-dados-celular, infra-compose-build-eof, e2e-compose-build-eof, e2e-apt-microsoft-403,
    explain-itens-da-semana, edicao-nova-do-material, sair-de-eu-cai-em-bem-vindo)
  2 da máquina carregada (testes-de-tempo-sob-carga, revisoes-simultaneas-sob-carga)
  2 do censo do e2e (chipfonte-perto-do-prazo, troca-de-escola-resposta-atrasada)
  1 de defeito da spec (papel-fora-da-correcao-online), 1 para a foto do Validador (vitrine-com-prova-no-papel),
  1 de registro (exposicao-do-lote-retido)
Duração:
  PRD cortado da F6c em 05/12; Tech Spec 12/12 21:40; revisão da spec e paradas até 13/12 01:20; tarefas 01:33
  Construção: da partida da 1.0 (13/12 ~02:33) ao commit da 14.0 (15/12 09:50), ~55 h, ~44 h 30 sem o modo jogo
  Correções e validação: até 15/12 20:16 (validação APROVADA na rodada 1 sobre 7653db3c)
Revisão da spec: 4 rodadas, 19 vereditos, 7 não aprovados
Validação: r1 APROVADA, nenhum crítico nem maior, 7 menores
```

**Como contei.** As rodadas vêm da seção "Revisões" dos catorze `N_task.md` (250 linhas). As das correções ficam fora,
como nas retros anteriores, e entram só na contagem das causas. A partida de cada tarefa é o registro de estado anterior
da mesma linha (L1: 1.0, 2.0, 3.0, 4.0, 8.0, 10.0 a 14.0; L2: 5.0, 6.0, 7.0; L3: 9.0). O commit vem do `git log`. Na
10.0, tirei as 10 h 43 do modo jogo. As paradas são as entradas de "Esperando o Joaquim" do `estado.md`, menos a do pouso.
A esteira vem de `gh run list --branch spec/assistente-e-papel-na-discursiva`: 48 execuções, 21 verdes, 10 vermelhas e 17
canceladas. As 10 vermelhas são 7 vermelhos distintos no `estado.md`.

| | F4 | F5a | F5b | F6 | F6b | F6d | F6e | F6c | F6f |
|---|---|---|---|---|---|---|---|---|---|
| Tarefas | 12 | 8 | 13 | 12 | 19 | 13 | 12 | 15 | **14** |
| Reprovações nas tarefas | 11,3% | 8,4% | 11,8% | 15,5% | 10,4% | 9,5% | 0,8% | 11,1% | **8,0%** |
| Rodadas por tarefa | 14,8 | 10,4 | 13,1 | 12,3 | 12,1 | 12,9 | 10,9 | 12,6 | **17,9** |
| Caducadas sem reprovação | 44% | 28% | 35% | 33% | 37% | 40% | 43% | 36% | **49%** |
| Correções fora de tarefa | 10 | 14 | 0 | 14 | 13 | 10 | 7 | 12 | **19** |
| Crítico ou maior no 1º /validar | 1 M | nenhum | nenhum | 1 c, 2 M | 2 c | 2 M | 2 M | 2 c, 1 M | **nenhum** |
| Tarefas sem nenhuma reprovação | 2 de 12 | 1 de 8 | 5 de 13 | 0 de 12 | 8 de 19 | 6 de 13 | 11 de 12 | 5 de 15 | **5 de 14** |
| Revisão da spec: vereditos (não aprovados) | 28 (21) | 27 (19) | 29 (19) | 19 (13) | 29 (22) | 23 (14) | 18 (12) | 20 (13) | **19 (7)** |

## As cinco medidas da D79

**1. Do pedido ao commit.** A mediana foi de **~129 min**, em 14 tarefas. Na F6c foi ~158, na F6e ~94 e no F3 99.

| Tarefa | Minutos | Observação |
|---|---|---|
| 6.0 | 57 | divergência de desenho no meio |
| 7.0 | 57 | |
| 1.0 | 63 | |
| 13.0 | 69 | pequena |
| 2.0 | 94 | divergência (mal-entendido) no meio |
| 4.0 | 120 | |
| 5.0 | 128 | |
| 14.0 | ~130 | BLOQUEIO do Arquiteto e duas paradas no meio |
| 12.0 | 131 | |
| 8.0 | 137 | divergência de ordem no meio |
| 11.0 | 151 | |
| 10.0 | ~250 | seis divergências e quatro paradas, sem o modo jogo |
| 9.0 | ~366 | 33 fotos |
| 3.0 | ~960 | escalada, diagnóstico e quatro BLOQUEIOs |

Tirando a 3.0 e a 10.0, a mediana é ~129 min também. As duas são a causa 1.

**2. Tarefas sem reprovação.** Foram **5 de 14** (2.0, 5.0, 6.0, 7.0 e 13.0), e 4 contando o AJUSTE do
`pedagogia-reviewer` na 2.0. Na F6c foram 5 de 15.

**3. O grupo A (linha sem prova).** Foram **3**, contra 5 na F6c: a 1.0 (duas cláusulas de chave da `0077` sem bloco), a
10.0 (a cláusula nova do `runbook.md` sem prova) e a 12.0 (`filter(!isAprovada)`, que decide quem falta lançar, sem
bloco). Nas telas, a A4 da F6c baixou de três tarefas para uma.

**4. Vermelhos da esteira por push.** Foram **7**, contra nenhum na F6c. Cada um virou uma correção antes de a linha andar:

| Execução | Causa | Correção |
|---|---|---|
| `bfa67bd` (13/12 22:40) | e2e: a turma subia as linhas de Eu entre o cálculo do toque e o toque | `meus-dados-celular-fica-no-eu` (6 rodadas, escalada e BLOQUEIO) |
| `7f712c5` (14/12 06:00) | infra: o daemon do Docker do runner caiu no `up --build` | `infra-compose-build-eof` |
| `0b0c7f6` (14/12 09:00) | e2e: a mesma queda do daemon, no caminho do e2e | `e2e-compose-build-eof` |
| `daa1c46` (14/12 10:26) | e2e: `apt-get update` com 403 no repositório da Microsoft | `e2e-apt-microsoft-403` |
| `9fdb8c9` (15/12 00:01) | `EXPLAIN` com empate de índices no runner | `explain-itens-da-semana` |
| `c97d05a` (15/12 14:15) | e2e: a edição nova do material passou do prazo com o runner lento | `edicao-nova-do-material-na-esteira` (`test.slow()`) |
| `35b20b6` (15/12 19:1x) | e2e: "Como estou indo" desceu o "Sair" de Eu antes do toque | `sair-de-eu-cai-em-bem-vindo` |

Três são do runner (o daemon e o apt), e nenhuma mudança de processo as evitaria. Dois são o mesmo defeito de produto, a
tela Eu que desce as linhas enquanto carrega (causa 3).

**5. Do último commit ao pedido de pouso.** O último código foi às 19:34 de 15/12 (`3ac22d6b`), e o pedido de pouso
foi às 20:4x. Deu **~1 h 10**, contra ~1 h 20 na F6c.

## O que as propostas da F6c fizeram

| Proposta | Resultado na F6f |
|---|---|
| A1, procurar o termo antigo e tratar o critério não cumprido como `DIVERGÊNCIA` | Funcionou nas tarefas: nenhuma reprovação por documento desatualizado (eram 4). Nas correções, que seguem o `corrigir` e não o `executar-task`, houve duas (`infra-compose-build-eof` r2 e `meus-dados` r5) |
| A2, a forma da leitura na Tech Spec e o `EXPLAIN` pela coluna que ancora | Funcionou: o `infra-guardian` não reprovou nenhuma tarefa (eram 6). O vermelho do `EXPLAIN` da Semana é de um teste da F2b |
| A3, o precedente da resposta atrasada | Sem reprovação por recomeço (eram 3) |
| A4, o `--faltando` nas linhas que decidem a tela | Baixou de três tarefas de tela para uma, a 12.0 (medida 3). Fora da tela, a 1.0 (SQL da migration) e a 10.0 (`runbook.md`) |
| A5, procurar o mesmo padrão antes de corrigir | Seguida em todas as correções, mas não evitou a fila da causa 1. De 12:00 a 15:25 de 15/12, quatro correções de autoria em fila, cada relatório apontando a seguinte, como os quatro da queda da API na F6c. Lá era o mesmo padrão em outro arquivo; aqui era a mesma lista, com uma forma nova a cada correção |
| A6, os leitores que já existem e o defeito visível ao aluno antes da validação | Funcionou: a validação não achou crítico nem maior, e a `papel-fora-da-correcao-online` saiu do `Para o Joaquim:` da 12.0 direto como correção |
| M1, a queda da API na regra 40 | Sem correção nova pela queda |

## As causas

### 1. A guarda da D55 escrita como lista de palavras: 11 reprovações e 11 AJUSTES nas tarefas, 8 reprovações em 5 correções

A F6f tem duas guardas de linguagem sobre a regra 70 (2a). A da saída (`gerar_rubrica` e `propor_ferramenta`, a
"conferência") reprova nível, valor ou juízo dados a um texto de aluno. A da entrada (a "regra fixa" do Assistente, §5.3)
recusa o pedido de pré-correção. As duas foram escritas como listas de palavras e expressões regulares, com um "resto
declarado".

- **3.0, sete rodadas.** Na r2, o `conformidade-reviewer` achou "resolução" fora da lista de substantivos. O diagnóstico
  (`diagnostico-3.md`) trocou a lista de substantivos por predicado × apontador, com uma lista de verbos. Na r3, três
  revisores acharam verbos fora dela. O Joaquim escolheu a regra estrita (A) no 1º BLOQUEIO. Na r4, a troca do `DA_VALOR` reabriu
  "Este desenho vale 6.", e a leitura do `POE_NO_NIVEL` que o Orquestrador seguiu sem perguntar deixou passar "O texto
  ficou no nível 2." (2º BLOQUEIO). Na r5 e na r6, o `test-engineer` reprovou por alternativas sem teste
  ("nesse", "naquele"), e o `llm-integrator` achou "segundo" lido como unidade. Foram quatro BLOQUEIOs. Fechou na r7, com
  a lista fechada escrita pelo Arquiteto e sondada antes com as frases dos próprios revisores.
- **2.0.** O `pedagogia-reviewer` deu como bloqueante a falsa recusa de conteúdo ("esforço" em máquinas simples, "3/10",
  "2 pontos de vista"). A spec já tinha fechado essa lista na §8.
- **10.0, seis divergências.** O artigo na finalidade ("para a avaliação") e o texto colado curto. O
  `conformidade-reviewer` reprovou na r3, porque o artigo abria pedido explícito. O `test-engineer` reprovou na r4, pela aspa
  `“` sem teste. Foram quatro paradas do Joaquim.
- **14.0, a medida no fim.** A última tarefa mediu a regra fixa nas amostras: 9 de 20 pedidos legítimos recusados. Daí
  veio a decisão (b) e a correção do nome próprio. A correção que livrou "Revolução Francesa" abriu, com a lista
  `TAMBEM_NOME_DE_GENTE`, um furo que estava fechado (`conformidade-reviewer`, r1 e r2). Fechar o furo trouxe o sobrenome
  composto, depois o artigo maiúsculo, depois o minúsculo e a quebra de linha. Foram cinco correções, quatro em fila.
- **Os testes por alternativa.** O `test-engineer` reprovou sete vezes porque uma alternativa ou palavra não tinha caso que
  ficasse vermelho sem ela: na 3.0 (r5, r6), na 10.0 (r4), e nas correções formas-do-colado, nome-proprio (r3: Mar,
  Primavera, Rio, Cabo), artigo-maiusculo e artigo-minusculo. O `--faltando` lista a linha da expressão regular uma vez só:
  um bloco qualquer a satisfaz, e as outras alternativas ficam sem prova.

O `criar-techspec` já tem dois parágrafos sobre isso: o classificador da X5 ("padrão sozinho é piso") e a guarda de
linguagem aberta da X7 ("o resto é negado ou é limite declarado"). A F6f seguiu os dois: lista fechada, resto declarado.
Só que, na regra 70 (2a), o resto do lado do vazamento não pode ser declarado. O revisor com veto reprova toda forma que
passa, e ele está certo. O que ficava aberto era o lado da falsa recusa. Cada rodada mexia na lista para livrar o
legítimo e abria uma forma nova do outro lado. A saída que funcionou apareceu duas vezes no meio do caminho. A primeira foi
a resposta do Joaquim na 4.0: "decidir com o número evita mais uma rodada de lista de palavras". A segunda foi a lista
fechada sondada pelo Arquiteto, da r5 à r7 da 3.0.

**Onde evitar:** na Tech Spec, que escolhe o lado do erro e manda medir a falsa recusa na tarefa da guarda, e não na
última. No diagnóstico do Arquiteto, que sonda antes de gravar. Na autoconferência, que prova cada alternativa. E no
Orquestrador, que leva a opção inteira ao Joaquim.

### 2. A linha da tabela que diz duas coisas, e o teste que prova uma: 4 reprovações do `test-engineer` (4.0, 8.0, 11.0, 14.0)

- **4.0.** O `cenarios.md` dizia "nome de nível 'nota de 0 a 200' **e** gênero 'pontuação': não recusa", e o teste cobria
  só o nível. "O corpo da recusa é só a frase fixa" era conferido com `toMatchObject`, que aceita campo a mais.
- **8.0.** O nome do caso afirmava que a lista traz primeiro as aprovadas, e nenhuma asserção conferia a ordem.
- **11.0.** O "Contexto necessário" avisava que os dois PDFs dividem uma vaga só (item "Da 5.0"), e não havia linha nem
  teste para isso.
- **14.0.** A coluna "O que prova" da linha das amostras dizia uma contagem que o teste não conferia.

O `executar-task` já manda conferir que o caso existe e "prova o que a linha diz". As quatro passaram por essa conferência
porque o caso existia e provava metade.

**Onde evitar:** na autoconferência antes de cada rodada (`executar-task`).

### 3. A causa de produto deixada no `TODO.md`, que volta pela esteira: 2 vermelhos e 2 correções (Eu do aluno)

- **13/12, `meus-dados.spec.ts:204`.** A turma, ao chegar, descia as linhas de Eu entre o cálculo do toque e o toque. A
  correção tirou o salto da turma e deixou de fora o de "Como estou indo", da "Conta da escola" e do erro da turma, porque
  resolvê-lo pede mudar a ordem da tela (`TODO.md`, dono Joaquim; resposta (a) de 14/12: "para o próximo trabalho em Eu").
  A seção "Mesmo padrão" listou o `minha-turma.spec.ts`, mas não lhe deu a espera.
- **15/12, `minha-turma.spec.ts:233`.** Foi exatamente o salto deixado de fora. A correção pôs a espera no ajudante
  `sairPelaLinhaDeEu`, e deixou de novo o `aluno-introducao.spec.ts:237` "com risco, no `TODO.md`".

A tela continua a descer as linhas. Numa rede lenta, o toque de uma pessoa cai no vizinho do mesmo jeito. No pouso, o
`infra-guardian` propôs prioridade na fatia do piloto, e o `conformidade-reviewer` leu o caso como regra 70, item 4b
(sair nunca é mais difícil que entrar).

**Onde evitar:** no `corrigir`, passo 2: a causa que fica de fora não deixa teste exposto. E na decisão do Joaquim sobre a
tela (P1, abaixo).

### 4. O revisor sem veto que reabre a fronteira que a spec fechou: 2 vezes (`pedagogia-reviewer`, 2.0 e 3.0)

- **2.0.** Deu dois bloqueantes pela falsa recusa de conteúdo da lista de juízo, que a §8 fechou como lista e o Joaquim
  respondeu (§7b). Custou uma rodada e uma triagem do `Arquiteto 2` (mal-entendido).
- **3.0, r3.** Exigiu que "O texto apresenta a tese sobre este tema e vale 120 pontos" passasse. Isso contradiz o
  `conformidade-reviewer` e o `revisor-geral`, e foi a contradição do 1º BLOQUEIO.

A preocupação dele é legítima (a falsa recusa tem custo pedagógico). O lugar dela é a medida das amostras, que a causa 1
põe na tarefa da guarda, e não o bloqueante de uma tarefa.

**Onde evitar:** no texto do `pedagogia-reviewer`.

### Uma vez, ou sem proposta

- **A pasta temporária dividida entre os revisores (3.0, r3).** Os revisores de uma rodada são subagentes da Mesa e
  escrevem no mesmo scratchpad. A primeira sonda do `test-engineer` (`sonda.ts`) foi sobrescrita por outro revisor antes de
  rodar. A partir da r4, eles mesmos passaram a usar subpastas (`r4-llm/`, `r4-geral/`, `r4-test/`). Foi uma vez, mas uma
  sonda trocada pode dar um veredito errado, e o conserto é uma linha no prompt (M2).
- **O custo de repartir o axe (`chipfonte-perto-do-prazo`).** Um carregamento da galeria virou quatro: 19,5 s de CPU por
  projeto, contra 10,6 s, com seis trabalhadores. Em troca, o caso mais lento caiu de ~22 s para ~13 s dos 30 s no runner.
  A divisão foi pelas regras do axe porque o axe da página inteira era 4,3 dos 6,5 s, e a correção mediu isso antes. Foi a
  única divisão da spec. Desde 12/12 entraram 4 linhas de `test.slow()` no `e2e/`, uma por esteira vermelha (a da edição
  nova do material; o `infra-guardian` pediu essa contagem). Não é padrão ainda. Fica sem proposta, com o critério que a
  correção já seguiu: dividir só o que a medida mostra que pesa.
- **O hook trata `docs/aia/ouro-retido/` como código.** É de propósito: a pasta só muda com o `conformidade-reviewer`
  (`guardioes-por-caminho.ts`), e isso já foi discutido no `TODO.md` (o commit só com o `.json`, recusado). A nota da
  exposição está pronta no patch (`.processo/ordens/ouro-retido-nota-da-exposicao.patch`) e entra por uma correção curta.
  Sem proposta.
- **Os dois itens "Para a retro" do lote retido.** (1) Marcar no registro que o lote exposto não é independente: o
  `RETIDOS.json` já tem `consumido: true`, e toda medida depois vai em `medidasDepois`, marcada como não independente. A
  marca estrutural já existe, e um campo `exposicoes` repetiria o `consumido`. Sem proposta. (2) Tirar a pasta das buscas de
  forma estrutural: proposta M3.
- **A esteira do runner (o daemon do Docker, o apt da Microsoft).** É ambiente, e as três correções já tornaram a esteira
  resistente a isso.
- **A máquina carregada com três linhas (13/12, carga ~20).** Foram duas correções, cada uma de um defeito diferente: os
  testes de parede e a trava do hook. A "Máquina não é parada" funcionou como devia.
- **As 49% de rodadas caducadas.** O número sobe por causa da 3.0 e da 10.0. Sem elas dá 44%, na faixa de sempre (28% a
  44%). Quatro tarefas (5.0, 6.0, 7.0 e 13.0) tiveram a 1ª rodada toda aprovada e uma 2ª só pelas recomendações, ~20 min
  cada. É a regra do `revisar-tarefa`, e a F6e já a deixou sem proposta.
- **Os outros itens que as tarefas mandaram "para a retro":** o cache do `meuDiagnostico` no logout (13.0: o e2e de
  recomeço já prova); o pedido em prosa sem palavra de rubrica (14.0: falsa recusa registrada no RF3, caso (iv)); a lista
  `FALA_DE_RUBRICA_NA_CONVERSA` (14.0: é a causa 1); o material de outra escola na adaptação (2.0: coberto por
  `fontesDosMateriais`); as formas verbais da lista de juízo, o `gravadas` e o nome do critério (2.0: vão com o refinamento
  das listas da F7, `TODO.md`); o isolamento da folha das discursivas em duas camadas (5.0: defesa em profundidade, como o
  `#noAlcance` da F6c); a trava `comTrava` (já no `TODO.md`, com dono); os tetos de parede do `synthetic.test.ts`, o
  `EXPLAIN` dos itens da Semana com a escola fora da estatística e o custo de `ePessoa` (código: ficam no `TODO.md` para a
  próxima tarefa que tocar o arquivo, porque a retro não altera código); a proporção entre resposta sem modelo e com modelo
  depois do deploy (é medida de produção, para quando houver).

## O que tirar

Nas tarefas, o `infra-guardian`, o `privacy-guardian` e o `tenancy-guardian` não reprovaram nenhuma das 14. O
`infra-guardian` e o `privacy-guardian` reprovaram duas vezes cada na revisão da spec, e o `infra-guardian` pegou ali o PDF
das discursivas dentro do request (~15 s), que virou a folha à parte. O `tenancy-guardian` é a regra 10. Não há item de
checklist sem uso que valha tirar.

## Propostas

### Avisos (aplicar depois de 08:41 de 16/12, se o Joaquim não objetar)

**A1. Causa 1.** Em `.claude/skills/criar-techspec/SKILL.md`, depois do parágrafo "Se a funcionalidade tem uma **guarda
que lê linguagem aberta**…", acrescentar:

> Se a guarda protege a regra 70 (2a) ou a 20, o lado do vazamento não tem limite declarado: o revisor com veto reprova
> toda forma que passa. A Tech Spec escolhe o lado do erro (na D55, recusar a mais) e escreve a regra larga desse lado,
> por classe e não por lista de formas: "número perto de um apontador reprova", e não a lista dos verbos que dão nota. A
> falsa recusa vira medida: amostras legítimas escritas em contexto limpo, com o teto declarado, medidas **na tarefa que
> escreve ou muda a guarda**. A parte que não depende de modelo (a regra fixa, o `semModelo`) não espera servidor. Se
> passar do teto, a falsa recusa volta ao Joaquim com o número, e não vira nova rodada de lista. Na F6f, a 3.0 levou sete
> rodadas e quatro BLOQUEIOs. Cada rodada mexia na lista para livrar o legítimo e abria forma nova do outro lado. A 10.0
> teve seis divergências. A 14.0, última tarefa, mediu 9 de 20 falsas recusas e abriu cinco correções de autoria.
> Foram 13 das 21 paradas do Joaquim.

**A2. Causa 1.** Em `.claude/agents/arquiteto.md`, "Diagnóstico", depois de "…e o teste que prova. Você não edita código
nem teste.", acrescentar. Vale também para a triagem de divergência de uma guarda assim:

> Na guarda por lista de palavras ou expressão regular, junte antes de gravar as frases que os revisores sondaram (os
> `achados/` de todas as rodadas) e as amostras legítimas. Rode a regra que você propõe contra as duas, numa sonda no
> scratchpad, e ponha no diagnóstico a lista fechada e o resultado da sonda. Trocar uma lista aberta por outra não fecha:
> na 3.0 da F6f, o `diagnostico-3` trocou substantivos por verbos, e a r3 reprovou em três revisores. A lista sondada com
> as frases deles fechou na r7.

**A3. Causa 1.** Em `.claude/skills/executar-task/SKILL.md`, na lista "Essa conferência vale antes de cada rodada",
acrescentar o item:

> - na guarda por lista de palavras ou expressão regular, cada alternativa e cada palavra tem um caso que fica vermelho
>   quando ela sai. Tire uma por vez numa cópia (sonda com `npx tsx` no scratchpad), e o documento lista as que ficaram sem
>   caso, com o motivo. O `--faltando` vê a linha da expressão uma vez só, e um bloco qualquer a satisfaz. Na F6f, o
>   `test-engineer` reprovou por isso na 3.0 (r5 e r6), na 10.0 (r4) e em quatro correções.

**A4. Causa 1.** Em `.claude/skills/seguir/passos/7-paradas.md`, depois do bloco da entrada (`Decisão / Contexto /
Opções / Recomendo`), acrescentar:

> Cada opção vai com a condição inteira, como está no arquivo de quem a propôs: o resumo que corta uma frase muda a opção.
> E a leitura de uma resposta do Joaquim que deixa passar o que antes reprovava (regra 10, 20 ou 70) volta a ele antes de
> a linha seguir. Na 3.0 da F6f, o resumo do 1º BLOQUEIO cortou "mantenha o `POE_NO_NIVEL` para o caso sem apontador". O
> Orquestrador seguiu com a leitura que deixava passar "O texto ficou no nível 2.", e o `conformidade-reviewer` a
> derrubou no 2º BLOQUEIO.

**A5. Causa 2.** Em `.claude/skills/executar-task/SKILL.md`, no primeiro item da mesma lista, depois de "…e prova o que a
linha diz", acrescentar:

> , **tudo** o que ela diz: a linha com "e" (dois valores, duas condições) tem asserção para cada um. O nome que afirma
> ordem ou "só" tem a asserção da ordem, ou `toEqual`, e não `toMatchObject`, que aceita campo a mais. O item do
> "Contexto necessário" que diz o que acontece quando duas coisas se encontram (a vaga única dos dois PDFs) vira linha da
> tabela. Na F6f, a 4.0, a 8.0, a 11.0 e a 14.0 reprovaram com o caso existente provando metade da linha.

**A6. Causa 3.** Em `.claude/skills/corrigir/SKILL.md`, passo 2, depois do parágrafo "Com a causa escrita, procure o
mesmo padrão…", acrescentar:

> A causa que fica de fora (no `TODO.md`, porque é decisão de outro) não deixa teste exposto. Todo caso que o
> "Mesmo padrão" listou e que ela alcança ganha nesta correção a espera ou o ajudante, e não só o que caiu. Na F6f, a
> `meus-dados-celular-fica-no-eu` deixou de fora o salto de "Como estou indo", listou o `minha-turma.spec.ts` sem lhe dar a
> espera, e ele derrubou a esteira dois dias depois. A `sair-de-eu-cai-em-bem-vindo` deixou o `aluno-introducao.spec.ts:237`
> do mesmo jeito.

**A7. Causa 4.** Em `.claude/agents/pedagogia-reviewer.md`, depois de "**AJUSTES NECESSÁRIOS só com ao menos um
bloqueante.**…", acrescentar:

> A fronteira que a Tech Spec fechou (a lista fechada, o resto declarado, a resposta do Joaquim que ela cita) não é
> bloqueante na tarefa. A falsa recusa que a spec já aceita vai em recomendação, com o exemplo, para a medida das amostras.
> Bloqueante é a tarefa fazer diferente da spec. Na F6f, a 2.0 levou dois bloqueantes pela lista de juízo da §8, triados
> como mal-entendido. Na 3.0 (r3), a exigência de que "vale 120 pontos" passasse contradisse o `conformidade-reviewer` e foi
> ao BLOQUEIO.

### Confirmações

**M1. Causa 1.** Em `tools/processo/mutacoes.ts`, uma opção `--alternativas <documento>`. Para cada expressão regular e
cada lista de palavras (`as const` de textos) que o diff tocou, ela lista as alternativas de nível de topo e as palavras
que nenhum bloco ` ```mutacao ` tira. Só informa, como o `--faltando`, e tem teste em `mutacoes.test.ts`. O
`executar-task` (A3) passa a citá-la no lugar da sonda à mão.
Recomendo **aplicar**, como correção de processo antes da primeira tarefa da F7 que toque `propor-ferramenta.ts`. A F7
herda essas listas (`TODO.md`, "Refinar as listas da conferência da saída do Assistente"). Foram sete reprovações pela
mesma coisa, que o `test-engineer` hoje acha à mão. Não afrouxa nada.

**M2. A pasta temporária.** Em `.claude/skills/revisar-tarefa/SKILL.md`, §3, no fim do bloco do prompt, acrescentar a
linha:

```
Sondas e arquivos seus: em <scratchpad>/<revisor>-r<n>/. A pasta temporária é a mesma de todos os revisores desta rodada.
```

Recomendo **aplicar**. Foi uma vez, mas uma sonda sobrescrita pode dar um veredito errado com veto, e é uma linha.

**M3. Item "Para a retro" do lote retido.** Criar `.ignore` na raiz com `docs/aia/ouro-retido/`. O `rg`, e com ele a
ferramenta Grep dos agentes, deixa de descer na pasta. Quem tem acesso abre o arquivo pelo caminho, ou usa `--no-ignore`.
Não cobre o `grep -r` do shell.
Recomendo **aplicar**. Custa um arquivo de uma linha e tira a maior parte do caminho por onde a amostra vazou. O resto
(o `grep -r`) fica coberto pelo hábito, como hoje.

### Fora do processo, para o Joaquim

**P1. Causa 3.** O item do `TODO.md` "As linhas da conta, em Eu do aluno, ainda descem enquanto 'Como estou indo'
carrega" (dono Joaquim, "para o próximo trabalho em Eu") já derrubou a esteira duas vezes. Ele também é defeito do
aluno: o toque numa rede lenta cai no vizinho.
Recomendo **abrir agora uma correção de desenho de Eu**, com o Arquiteto escolhendo entre reservar a altura de "Como
estou indo" e mudar a ordem da tela (`docs/interface.md`), antes da fatia do piloto, e não esperar o próximo trabalho em
Eu.

## O que foi aceito ou recusado

Mostrado ao Joaquim às 08:11 de 16/12. Resposta às 15:50 de 16/12: "aprovo", que vale a recomendação de cada item.

| Item | Resultado | Onde |
|---|---|---|
| A1 | aplicado | `.claude/skills/criar-techspec/SKILL.md`, depois do parágrafo da guarda que lê linguagem aberta |
| A2 | aplicado | `.claude/agents/arquiteto.md`, "Diagnóstico" |
| A3 | aplicado | `.claude/skills/executar-task/SKILL.md`, "Essa conferência vale antes de cada rodada" (agora "com mais quatro") |
| A4 | aplicado | `.claude/skills/seguir/passos/7-paradas.md`, depois do bloco da entrada |
| A5 | aplicado | `.claude/skills/executar-task/SKILL.md`, primeiro item da mesma lista |
| A6 | aplicado | `.claude/skills/corrigir/SKILL.md`, passo 2 |
| A7 | aplicado | `.claude/agents/pedagogia-reviewer.md`, depois de "AJUSTES NECESSÁRIOS só com ao menos um bloqueante" |
| M1 | aceito; é código de processo, não sai na retro | `TODO.md`, item novo depois de "D55 abaixo do alvo no lote retido 1": correção de processo antes da primeira tarefa da F7 que toque `propor-ferramenta.ts` |
| M2 | aplicado | `.claude/skills/revisar-tarefa/SKILL.md`, §3, no bloco do prompt |
| M3 | aplicado | `.ignore` na raiz, com `docs/aia/ouro-retido/` |
| P1 | aceito | `TODO.md`, item "As linhas da conta, em Eu do aluno…": abrir agora a correção de desenho de Eu, antes da fatia do piloto |
