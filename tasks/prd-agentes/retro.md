# Retrospectiva — agentes (F11 mínima)

18/12/2026, pelo Arquiteto 2, no térreo, depois do pouso (`a1a44670`, validação aprovada na rodada 1). É a **retro
completa** (D86): a taxa de reprovação subiu para 8,6%, contra 8,0% na F6f, e três causas se repetiram. A comparação é
com a retro da F6f (`tasks/prd-assistente-e-papel-na-discursiva/retro.md`).

O contexto dos números: 14 tarefas em três linhas, todas com o Sonnet 5.5. Uma migration (`0079`), nenhuma tarefa de IA
nova, quatro telas (5.0, 7.0, 10.0, 12.0) e duas tarefas só de documento (13.0, 14.0). Houve dois modos jogo (16/12 à
tarde, sem a duração registrada, e 17/12 08:20 a 17:24).

## Medidas

```
Tarefas: 14 · Rodadas de revisor: 185 · Reprovações: 16 (8,6%); com os 4 AJUSTES do frontend-reviewer (sem veto), 20 (10,8%)
Por revisor (rodadas/reprovações):
  test-engineer 31/7 · revisor-geral 32/6 · conformidade-reviewer 27/3 · infra-guardian 26/0 · privacy-guardian 26/0
  tenancy-guardian 26/0 · frontend-reviewer 12/4 ajustes · llm-integrator 5/0
Por modelo do implementador: Sonnet 5.5 nas 14 tarefas
  13,2 rodadas e 1,1 reprovação por tarefa
  2 escaladas (9.0, 12.0), 2 diagnósticos do Arquiteto (diagnostico-9, diagnostico-12), 1 BLOQUEIO por limite (12.0, frontend)
  divergências: 1.0 (cinco, de implementação), 5.0 (detalhe, com correção), 10.0 (o alerta), 12.0 (cinco)
  mediana do pedido ao commit: ~100 min
Rodadas por tarefa: média 13,2; a pior foi a 12.0, com 28 (quatro rodadas)
Rodadas que caducaram sem reprovação: 76 de 185 (41%)
Correções fora de tarefa: 8
  2 herdadas da retro da F6f (linhas-da-conta-em-eu-descem, a P1; nota-da-exposicao-do-lote-retido)
  1 que a retro da F6f causou (severidade-do-pedagogia-reviewer: a A7 deixou o portão vermelho)
  1 achada por revisor (pedagogia-reviewer-e-a-discursiva, contra a D55)
  1 de divergência de tarefa (retomada-da-turmma-sem-aviso, da 5.0)
  2 de esteira vermelha (material-pronto-some-na-esteira; pdf-pior-caso-no-prazo, na develop depois do pouso)
  1 da validação (fala-das-discursivas-corrigidas, D55)
Duração:
  PRD 16/12 12:14; Tech Spec 12:21; revisão da spec 12:41; tarefas 16:15 (esperaram a retro da F6f, D86)
  Construção: da partida da 1.0 (16/12 16:50) ao commit da 10.0 (18/12 09:38), ~40 h 50; ~31 h 45 sem o modo jogo de 17/12
  Validação APROVADA na rodada 1 às 10:13 de 18/12; pouso 10:19
Revisão da spec: 4 rodadas, 19 vereditos, 12 não aprovados
Validação: r1 APROVADA, nenhum crítico nem maior, 3 menores (todos de texto desatualizado)
Paradas do Joaquim: 8, sem a do pouso (eram 21 na F6f)
```

**Como contei.** As rodadas vêm da seção "Revisões" dos catorze `N_task.md` (185 linhas). As das correções ficam fora,
como nas retros anteriores, e entram só na contagem das causas. A partida de cada tarefa é a do "Agora" do `estado.md` em
cada versão (`git log` do arquivo na `spec/agentes`). O commit vem do `git log`. Na 7.0, tirei as 9 h 04 do modo jogo. A
esteira vem de `gh run list --branch spec/agentes`: 29 execuções, 16 verdes, 2 vermelhas e 11 canceladas.

| | F5b | F6 | F6b | F6d | F6e | F6c | F6f | F11 |
|---|---|---|---|---|---|---|---|---|
| Tarefas | 13 | 12 | 19 | 13 | 12 | 15 | 14 | **14** |
| Reprovações nas tarefas | 11,8% | 15,5% | 10,4% | 9,5% | 0,8% | 11,1% | 8,0% | **8,6%** |
| Rodadas por tarefa | 13,1 | 12,3 | 12,1 | 12,9 | 10,9 | 12,6 | 17,9 | **13,2** |
| Caducadas sem reprovação | 35% | 33% | 37% | 40% | 43% | 36% | 49% | **41%** |
| Correções fora de tarefa | 0 | 14 | 13 | 10 | 7 | 12 | 19 | **8** |
| Crítico ou maior no 1º /validar | nenhum | 1 c, 2 M | 2 c | 2 M | 2 M | 2 c, 1 M | nenhum | **nenhum** |
| Tarefas sem nenhuma reprovação | 5 de 13 | 0 de 12 | 8 de 19 | 6 de 13 | 11 de 12 | 5 de 15 | 5 de 14 | **5 de 14** |
| Revisão da spec: vereditos (não aprovados) | 29 (19) | 19 (13) | 29 (22) | 23 (14) | 18 (12) | 20 (13) | 19 (7) | **19 (12)** |

## As cinco medidas da D79

**1. Do pedido ao commit.** A mediana foi de **~100 min**, em 14 tarefas. Na F6f foi ~129, na F6c ~158 e no F3 99.

| Tarefa | Minutos | Observação |
|---|---|---|
| 11.0 | 43 | pequena |
| 14.0 | 48 | só documento e guarda |
| 3.0 | ~84 | |
| 13.0 | ~91 | só documento |
| 5.0 | ~91 | divergência em triagem no meio |
| 8.0 | 96 | |
| 10.0 | ~98 | |
| 2.0 | 106 | |
| 7.0 | ~110 | sem o modo jogo |
| 4.0 | ~125 | |
| 6.0 | ~155 | |
| 9.0 | ~297 | escalada e `diagnostico-9` (causa 2) |
| 1.0 | ~409 | bruto: o modo jogo de 16/12 caiu no meio, sem a duração registrada |
| 12.0 | ~770 | 4 h 35 até a 1ª rodada, escalada, `diagnostico-12`, BLOQUEIO e a noite à espera do Joaquim (causas 3 e 4) |

**2. Tarefas sem reprovação.** Foram **5 de 14** (2.0, 5.0, 6.0, 10.0 e 11.0), e 4 contando o AJUSTE do
`frontend-reviewer` na 10.0. Na F6f foram 5 de 14.

**3. O grupo A (linha sem prova).** Foram **2**, contra 3 na F6f: a 3.0 (os `IdPipe` dos dois POST e o pipe do corpo do
`retomar`, a fiação que o `--faltando` não vê, item (e)) e a correção `pedagogia-reviewer-e-a-discursiva` (a cláusula nova
na descrição do revisor, sem asserção).

**4. Vermelhos da esteira por push.** Foram **2** na `spec/agentes`, contra 7 na F6f, e 1 na `develop` depois do pouso:

| Execução | Causa | Correção |
|---|---|---|
| `de2f252` (16/12 19:15) | `revisores.test.ts:336` (RF21): a A7 da retro da F6f deixou a seção de severidade do `pedagogia-reviewer` diferente da dos outros revisores sem veto | `severidade-do-pedagogia-reviewer` (8 rodadas) e uma `DIVERGÊNCIA` de portão na linha 1 (causa 6) |
| `0b521e3` (17/12 22:16) | e2e: a tela Material abria com uma leitura presa na rede lenta | `material-pronto-some-na-esteira` (9 rodadas, ~50 min) |
| `1728802c` (18/12, `develop`) | o teto de tempo do PDF no pior caso dependia da máquina | `pdf-pior-caso-no-prazo` (8 rodadas) |

Nenhum veio do runner. O primeiro é do próprio processo: a retro anterior aplicou um aviso sem rodar o teste que prende os
revisores.

**5. Do último commit ao pedido de pouso.** O último código foi às 09:38 de 18/12 (`a736200e`), a validação às 10:13 e
o pouso às 10:19. Deu **~40 min**, contra ~1 h 10 na F6f.

## O que as propostas da F6f fizeram

| Proposta | Resultado na F11 |
|---|---|
| A1, a guarda da regra 70 (2a) escolhe o lado do erro e mede a falsa recusa na tarefa dela | Sem guarda da D55 na F11. A guarda de atribuição da 7.0 (`suspensao-sem-autor.ts`) leu a árvore do TypeScript, como a Tech Spec mandou, e passou em duas rodadas sem reprovação de forma nova |
| A2, o diagnóstico sonda a lista antes de gravar | Não exercitada: os dois diagnósticos (9.0 e 12.0) não eram de lista |
| A3, cada alternativa com caso | Nenhuma reprovação por alternativa sem caso (eram 7) |
| A4, a opção inteira ao Joaquim | Nenhuma leitura de resposta voltou atrás (era o 2º BLOQUEIO da 3.0) |
| A5, a linha com "e" provada inteira | Nenhuma reprovação por linha provada pela metade (eram 4). A 13.0 reprovou por um caso citado como prova que não passa pelo caminho afirmado (causa 1) |
| A6, a causa deixada de fora não deixa teste exposto | Funcionou: a P1 (Eu) virou a correção `linhas-da-conta-em-eu-descem`, sem reprovação, e Eu não derrubou a esteira (eram 2) |
| A7, o `pedagogia-reviewer` não reabre a fronteira da spec | Ele não rodou em tarefa da F11. A mudança em si deixou o portão vermelho (medida 4 e causa 6) |
| M1, `mutacoes.ts --alternativas` | Aceita, espera a primeira tarefa da F7 que toque `propor-ferramenta.ts` (`TODO.md`) |
| M2, a pasta de cada revisor no scratchpad | Funcionou: as sondas da F11 estão em `test-engineer-r1/`, `revisor-geral-r2/`, `frontend-reviewer-r3/` |
| M3, o `.ignore` do lote retido | Aplicada. A 14.0 achou o caminho do lote escrito de outro jeito na guarda das AIAs, que é outro caminho (o `join` normaliza), e a corrigiu na r2 |
| P1, a correção de desenho de Eu | Feita (16/12 a 17/12, `4a884973`) |

## As causas

### 1. A frase que afirma um fato do repositório sem a busca que o prova: 5 reprovações (1.0, 7.0, 13.0 duas, correção `fala-das-discursivas-corrigidas`) e os 3 menores da validação

O texto que a tarefa escreve (docblock, comentário, AIA, runbook, Tech Spec) afirma algo que o código desmente, e ninguém
conferiu antes da rodada.

- **1.0, r2 (`revisor-geral`).** O docblock novo de `suspensao.repository.ts` dizia "hoje nenhum código recusa a
  aprovação; a partir da 6.0…". O `aprovarLote` já recusava (`correcao.service.ts:313`). Era a regra da suspensão numa
  salvaguarda do CNE.
- **13.0, r1 (`revisor-geral` e `test-engineer`).** A AIA da adaptação dizia que faltavam dois casos que existem
  (`entrega.int.test.ts:513`, `ficha.int.test.ts:516`), e citava como prova da corrida um caso de unidade que não passa pelo
  `concluir`. A autoconferência conferiu que cada caso citado existe, e não procurou o caso que a AIA dizia faltar.
- **7.0, r1 (`revisor-geral`).** A subtarefa trocou "suspensa pela escola" em seis lugares e deixou sete docblocks com a
  mesma forma. A busca do termo antigo foi mais estreita que o próprio objetivo.
- **Correção `fala-das-discursivas-corrigidas`, r1 (`revisor-geral`).** A Tech Spec da F6c ainda mandava a frase antiga,
  palavra por palavra. A conferência do termo antigo está no `executar-task`, e o `corrigir` não a repete. Foi a terceira
  vez em correção (a F6f já contou duas).
- **Os menores da validação.** O `runbook.md` e o `agentes.md` diziam que "a aba Funções chega na 12.0" depois de ela ter
  chegado. A `techspec.md` ficou com o parágrafo da 5.0 duplicado em duas versões. A AIA apontava o arquivo antigo do
  `EFEITO_DA_SUSPENSAO`.

A frase falsa também estava no centro da 9.0 (a "Saída 2" dizia que a suspensão da Turmma é anterior à 8.0, e não é:
causa 2) e da 12.0 (o comentário "as duas funções que nenhum outro spec usa": causa 3).

**Onde evitar:** na autoconferência antes de cada rodada (`executar-task`), que já confere o termo antigo e o caso citado,
e não confere a afirmação nova. No `corrigir`, que não diz que essa conferência vale para ele.

### 2. O caminho de falha e a volta do código escondem do professor a pergunta do Tutor: 4 reprovações (8.0, 9.0 três), uma escalada e uma parada

- **8.0, r1 (`conformidade-reviewer`).** O código novo `LIMITE_DA_EXECUCAO` corta o turno do Tutor, e a supervisão só
  contava como "sem resposta" os erros de `PASSAGEIROS`. A pergunta sumia de `semRespostaHoje` e de `ultimasTrocas`. O
  teste "nenhum outro código de erro conta" passou a travar o comportamento errado. "Nenhuma tarefa da spec cobre isto."
- **9.0, r1 e r2 (`conformidade-reviewer` duas vezes, `revisor-geral`).** A seção "Voltar o código depois da 9.0" voltava
  para antes da 8.0, onde a supervisão volta a esconder a pergunta cortada. A r2 trouxe uma "Saída 2" (suspender o Tutor
  pela Turmma e voltar mesmo assim), que dependia de código posterior à 8.0. Escalou, o `diagnostico-9` tirou a Saída 2, e
  ficou a parada do Joaquim sobre de onde sai a imagem da volta.

O `criar-techspec` já manda listar os leitores de um estado novo, e a linha "Migration e volta" do `template.md` já
pergunta se a versão anterior lê o que a nova grava. Nenhuma das duas diz que um código de erro é estado novo, nem que a
volta tem de manter o que a regra 70, item 4, e a D36 exigem mostrar.

**Onde evitar:** na Tech Spec.

### 3. A escrita que vale para todas as escolas, gravada no banco do e2e: 3 reprovações (12.0), uma escalada e 4 h 35 antes da 1ª rodada

O e2e roda com `fullyParallel` sobre um banco só. A 12.0 suspendia funções "em todas" no banco, e isso derrubava telas de
outros specs (`analista.spec.ts`, `material-classificacao.spec.ts`, `a3-a4-professor.spec.ts`,
`roteiro-da-demonstracao.spec.ts`). O Implementador 2 tratou a primeira queda como corrida do ambiente e pôs uma trava no
suporte (`painel.ts`), sem diagnóstico. O `test-engineer` (r1 e r2) e o `revisor-geral` (r2) reprovaram, cada um achando
um spec que a trava deixava de fora. O `diagnostico-12` mostrou que a trava não fecha. O que fechou foi não gravar a
suspensão em todas no e2e: a tela a recebe trocada na rota (`emTodasSoNaTela`), e a escrita se prova na integração.

O "Como testar" da 12.0, que eu escrevi, dizia "a suspensão em todas fica no banco do e2e e alcança outros specs; retome-a
no fim do caso". Retomar no fim não protege o spec que roda ao mesmo tempo.

**Onde evitar:** na Tech Spec e no "Como testar" do Arquiteto.

### 4. A peça de tela que abre por cima, inventada na tarefa: 3 AJUSTES seguidos do `frontend-reviewer` (12.0), o limite de rodadas e uma parada

A busca da aba Funções ganhou uma caixa de escolas achadas, que o catálogo de `docs/interface.md` não tinha. Na r1, a
página rolava a 1366 × 768. A correção pôs a caixa por cima da lista, e na r2 o foco do teclado ficou escondido atrás dela
(WCAG 2.4.11). A correção a tirou do DOM no blur, e na r3 o primeiro toque no celular caía no vazio, porque a página subia.
Cada correção abriu o defeito seguinte. Bateu no limite, e o Joaquim destravou a rodada 4.

Não há combobox em `apps/web/src`. O padrão de mercado (D81; o APG do WAI-ARIA para combobox) já resolve as três coisas.

**Onde evitar:** na Tech Spec.

### Uma vez, ou sem proposta

- **A seção escrita depois de "Revisões" (correção `retomada-da-turmma-sem-aviso`, r2 do `revisor-geral`).** O documento
  de correção não tem "Mutações" nem "Recomendações sem aplicar" no esqueleto, e o Implementador as escreveu depois da
  seção que o hook cria na 1ª rodada. A rodada seguinte caiu dentro da tabela das recomendações, e uma edição futura
  apagaria blocos de mutação (`devolverRevisoesPerdidas`). O `estado.md` registrou ainda a 3.0 e a 5.0 editando o
  `N_task.md` com Python e `sed -i`, sem estrago. O conserto é uma linha no esqueleto do `corrigir` (A3).
- **A retro anterior deixou o portão vermelho.** A A7 da F6f mudou a seção de severidade do `pedagogia-reviewer`, e o
  `revisores.test.ts` (RF21) prende essas seções. Custou uma correção, uma `DIVERGÊNCIA` de portão e a esteira `de2f252`. É
  a única causa da medida 4 que o processo pega sozinho, com uma linha na própria retro (A7).
- **Os testes que não provam o que dizem.** Cada um de um jeito, uma vez: a corrida da 4.0 que roda em sequência porque
  `esperarNaTrava` conta a espera consultiva (o mesmo uso em seis lugares, `TODO.md:492`, proposta P3); a asserção da 9.0
  verdadeira por construção (regra 40, item 5); a guarda da 14.0 provada só no caminho canônico; e o grupo A (medida 3).
- **O AJUSTE da 10.0** (o `sr-only` das células escapava do recorte da tabela e a região rolava de lado). Uma vez.
- **Os itens "para a retro" do `TODO.md`.** O terceiro nome de `textoDaFalha` (12.0) e a unidade que confere a classe em
  vez do efeito (12.0, o `jsdom` não aplica CSS; o e2e `celular` cobre): ficam no `TODO.md`. A escola criada durante uma
  suspensão em todas, sem linha de auditoria (12.0, `infra-guardian`): a Governança mostra a suspensão (RF9), e a
  auditoria registra o ato, não a herança; fica no `TODO.md` para a próxima spec que tocar a Operação. Os `@Unscoped` do
  módulo do painel da Operação (10.0, `tenancy-guardian`; regra 10, item 9): proposta P2.
- **As 41% de rodadas caducadas.** Na faixa de sempre (28% a 49%). Sem proposta, como na F6e e na F6f.

## O que tirar

Nas tarefas, o `infra-guardian`, o `privacy-guardian` e o `tenancy-guardian` não reprovaram nenhuma das 14, pela segunda
spec seguida. Na revisão da spec, os três reprovaram na 1ª rodada (a promessa "a escola vê Turmma, nunca o apelido" sem
leitor, o teste de isolamento do gasto anterior que não se montava, a carga da suspensão em todas). São as regras 10 e 20
e a 80. Não há item de checklist sem uso que valha tirar.

## Propostas

### Avisos (aplicar depois de 15:04 de 18/12, se o Joaquim não objetar)

**A1. Causa 1.** Em `.claude/skills/executar-task/SKILL.md`, na lista "Essa conferência vale antes de cada rodada",
acrescentar o item (e a lista passa a ter "mais cinco"):

> - a frase nova de documento ou de comentário que afirma um fato do repositório ("hoje nenhum código recusa", "falta o
>   caso que prove", "nenhum outro spec usa esta função", "a 4.0 é anterior à 8.0") leva na Autoconferência o comando que
>   a conferiu e o que ele devolveu: o `grep -rn` do comportamento nos testes, e não só do nome; o `grep` da função nos
>   outros specs; o `git merge-base --is-ancestor`. A frase que outra tarefa deixou apontando para esta como futura
>   ("chega na 12.0", "a partir da 6.0") passa a dizer o que vale agora. Na F11, a 1.0 e a 13.0 (duas vezes) reprovaram por
>   frase assim, ela estava no centro da 9.0 e da 12.0, e três menores da validação foram frase que ficou para trás;

**A2. Causa 1.** Em `.claude/skills/corrigir/SKILL.md`, passo 5, depois de "Mesma mecânica do passo 5 de
`executar-task`…", acrescentar:

> As conferências de lá que valem "antes de cada rodada" valem aqui também. A do termo antigo procura também na
> `techspec.md` e no `cenarios.md` das specs anteriores (`grep -rn <termo> tasks/prd-*/`). Na F11, a
> `fala-das-discursivas-corrigidas` reprovou na r1 porque a Tech Spec da F6c ainda mandava a frase antiga. Na F6f, a
> `infra-compose-build-eof` e a `meus-dados` reprovaram do mesmo jeito.

**A3. A seção depois de "Revisões".** Em `.claude/skills/corrigir/SKILL.md`, passo 1, no esqueleto do documento, depois
de `## Correção`, acrescentar as seções `## Mutações` e `## Recomendações sem aplicar` (cada uma com o comentário "preenchida
no passo 4" e "preenchida antes de cada rodada"), e logo abaixo do esqueleto:

> A seção "Revisões", que o hook cria na primeira rodada, é a última do documento: nada se escreve depois dela. O hook
> acrescenta cada rodada no fim do arquivo, e a seção escrita depois vira parte da tabela. Na F11, a
> `retomada-da-turmma-sem-aviso` reprovou na r2 por isso, e uma edição a mais teria apagado dois blocos de mutação.

**A4. Causa 2.** Em `.claude/skills/criar-techspec/SKILL.md`, no fim do parágrafo "A estrutura que a spec estende tem
leitores que já existem…", acrescentar:

> Um código de erro novo é um estado novo. Quem o lê: a supervisão do Tutor (`SEM_RESPOSTA_DO_TUTOR`), o freio, o pacote,
> o "Tentar de novo" da tela. A Tech Spec diz como cada um o conta. Na F11, o `LIMITE_DA_EXECUCAO` entrou sem a supervisão,
> e a pergunta cortada sumia do que o professor vê (8.0, `conformidade-reviewer`).

E em `.claude/skills/criar-techspec/template.md`, na linha "Migration e volta do código", depois de "…a seção 'Voltar o
código depois da N.0' do runbook.", acrescentar:

> A anterior, de volta, lendo o dado novo, ainda mostra ao professor o que a regra 70 (item 4) e a D36 exigem (a pergunta
> sem resposta, o assunto delicado)? Se não, a volta para naquele ponto, o runbook diz quem decide, e não há saída
> alternativa escrita na tarefa. Na F11, a "Saída 2" da 9.0 levou três reprovações, uma escalada e uma parada.

**A5. Causa 3.** Em `.claude/skills/criar-techspec/SKILL.md`, depois do parágrafo da **tabela de estados**, acrescentar:

> Se a funcionalidade grava estado que vale para **todas as escolas** (linha de `escola_id` nulo, configuração da
> plataforma), o e2e não o grava no banco: os specs rodam em paralelo (`fullyParallel`) sobre o mesmo banco, e a escrita
> global muda a tela de outro spec no meio do caso. A Tech Spec manda trocar a escrita e a leitura na rota, com o contrato
> de `packages/shared` (`emTodasSoNaTela`, em `e2e/operacao-funcoes.spec.ts`), e provar a escrita na integração. Trava no
> suporte do e2e e "retomar no fim do caso" não fecham. Na F11, a 12.0 passou 4 h 35 numa trava antes da 1ª rodada, e
> levou três reprovações e uma escalada até o `diagnostico-12`.

E em `.claude/agents/arquiteto.md`, "Contexto das tarefas", no item das armadilhas, acrescentar: "Escrita que vale para
todas as escolas, no e2e, é armadilha da Tech Spec (`criar-techspec`, o parágrafo de todas as escolas): cite a troca na
rota, nunca 'retome no fim do caso' (12.0 da F11)."

**A6. Causa 4.** Em `.claude/skills/criar-techspec/SKILL.md`, depois do parágrafo novo da A5, acrescentar:

> Peça de tela que não está no catálogo de `docs/interface.md` e **abre por cima de outra ou some** (a caixa de sugestões
> de uma busca, um menu, um painel): a Tech Spec a desenha pelo padrão de mercado (D81; o APG do WAI-ARIA para combobox e
> menu) e diz, a 360 px, a 768 px e a 1366 × 768, onde ela fica, o que acontece quando o foco sai dela e quando se toca
> abaixo dela. Na F11, a busca da aba Funções (12.0) levou três AJUSTES seguidos do `frontend-reviewer`, cada correção
> abrindo o defeito seguinte (a página rolava, o foco ficou atrás da caixa, o toque no celular caía no vazio), até o
> limite de rodadas.

**A7. A retro que deixa o portão vermelho.** Em `.claude/skills/retro/SKILL.md`, §6, antes de "Commit na `develop`…",
acrescentar:

> Com arquivo de `.claude/agents/`, `.claude/skills/` ou `.claude/rules/` alterado, rode antes do commit
> `npx vitest run --project unidade tools/processo` e `npm run test:processo`: o `revisores.test.ts` e os outros testes do
> harness prendem esses arquivos, e o `test:processo` sozinho só roda a integração. Na F11, a A7 da retro da F6f deixou
> o portão vermelho (RF21) e custou uma correção, uma `DIVERGÊNCIA` e a esteira `de2f252`.

### Confirmações

Nenhuma. Nenhuma causa pede mudança em regra, decisão, guardião com veto, código de processo ou nas skills que decidem a
marcação de guardião.

### Fora do processo, para o Joaquim

**P1. Causa 2.** A supervisão do Tutor decide o que conta como "sem resposta" por uma lista de inclusão
(`SEM_RESPOSTA_DO_TUTOR`, `packages/shared/src/tutor/passageiros.ts`): todo código de erro novo nasce **fora** dela, e o
teste "nenhum outro código de erro conta" (`sem-resposta.int.test.ts:228`) aprova isso. Foi exatamente o furo da 8.0.
Trocar por um registro exaustivo (`Record<ErrorCode, 'sem_resposta' | 'nao_conta'>`) faz o código novo não compilar até
alguém decidir.
Recomendo **uma correção curta antes de liberar o Tutor a uma escola do piloto** (`TODO.md`, dono Implementador): é a
regra 70, item 4, e o padrão hoje é esconder.

**P2. Os `@Unscoped` do painel da Operação** (`TODO.md`, 10.0, `tenancy-guardian`). O módulo tem quatro
(`painel.repository.ts`: `redes`, `escolas`, `uso`; `orcamento-da-rede.repository.ts`: `definir`). A regra 10, item 9, diz
que a terceira no mesmo módulo é sinal de desenho errado. O painel é da equipe Turmma e lê acima do tenant por definição
(D76), sem dado de pessoa.
Recomendo **a Tech Spec da próxima spec que tocar a Operação decidir** se a leitura entre escolas vai para um ponto único,
e não abrir correção agora: não há dado de pessoa, e a regra não se afrouxa, só se responde.

**P3. `esperarNaTrava`** (`TODO.md:492`). O helper conta a espera na trava do gatilho como se fosse a da segunda chamada,
e os testes de corrida que o usam com um só backend rodam em sequência sem saber: `operacao-funcoes.int.test.ts:545` e
cinco casos de `painel-escrita.int.test.ts`. A 4.0 resolveu só o seu.
Recomendo **a correção do helper numa linha livre durante a F7**, com os seis usos conferidos: é prova de corrida
(regra 80, item 7) que hoje pode estar verde por acaso, e não segura nenhuma tarefa.

## O que foi aceito ou recusado

Mostrado ao Joaquim às 14:34 de 18/12. Resposta às 16:43: "aprovo", que vale a recomendação de cada item.

| Proposta | Grupo | Resultado |
|---|---|---|
| A1 a A7 | aviso | Aplicados às 16:43, depois do prazo das 15:04, sem objeção: `executar-task` (A1), `corrigir` (A2, A3), `criar-techspec` e `template.md` (A4, A5, A6), `arquiteto.md` (A5), `retro` (A7) |
| Confirmações | — | Nenhuma |
| P1 | fora do processo | Aceita: correção curta antes de liberar o Tutor a uma escola do piloto (`TODO.md`, "Da retrospectiva da F11") |
| P2 | fora do processo | Aceita: decide a Tech Spec da próxima spec que tocar a Operação, sem correção agora (`TODO.md`) |
| P3 | fora do processo | Aceita: correção do helper numa linha livre durante a F7 (`TODO.md`; o item da 4.0 foi marcado) |

Pela A7, rodei antes do commit `npm run test:processo` (52 casos, verde) e `npx vitest run --project unidade tools/processo`
(27 arquivos, 1903 casos, verde). Ao rodar, vi que o `test:processo` sozinho não alcança o `revisores.test.ts`, e a A7 foi
aplicada com os dois comandos, e não só com o primeiro, como estava na proposta mostrada.
