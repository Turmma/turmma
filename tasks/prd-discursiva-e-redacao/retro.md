# Retrospectiva — discursiva-e-redacao (F6c)

12/12/2026, pelo Arquiteto 2, no térreo, depois do pouso (`40410874`, esteira verde). É a **retro completa** (D86). A
taxa de reprovação voltou a 11,1%, contra 0,8% na F6e, e quatro causas se repetiram nas tarefas. Duas causas se
repetiram também fora delas, nas correções e na validação. A comparação é com a retro da F6e
(`tasks/prd-atencao-na-turma/retro.md`).

O contexto dos números: 15 tarefas em três linhas, todas com o Sonnet. Treze delas são de porte grande, e seis têm tela
(11.0 a 15.0, e parte da 3.0). A spec tem uma migration (`0075`) e roda sem modelo no caminho da discursiva (D55). A
construção atravessou a noite de 05/12 para 06/12. O ambiente ficou parado de 06/12 19:03 a 12/12, com a validação da
rodada 1 no meio.

## Medidas

```
Tarefas: 15 · Rodadas de revisor: 189 · Reprovações: 21 (11,1%); com os 3 AJUSTES do frontend-reviewer, 24 (12,7%)
Por revisor (rodadas/reprovações):
  revisor-geral 32/6 · test-engineer 31/8 · infra-guardian 28/6 · privacy-guardian 28/1
  tenancy-guardian 28/0 · conformidade-reviewer 28/0 · frontend-reviewer 10/3 (ajustes, sem veto) · llm-integrator 4/0
Por modelo do implementador: Sonnet nas 15 tarefas
  12,6 rodadas e 1,4 reprovação por tarefa
  2 escaladas (7.0 e 8.0), 2 diagnósticos do Arquiteto, nenhum BLOQUEIO
  3 divergências de desenho triadas como detalhe (1.0, 13.0, 14.0) e 1 de ordem (7.0)
  mediana do pedido ao commit: ~158 min
Rodadas por tarefa: média 12,6; a pior foi a 7.0, com 18 (três rodadas)
Rodadas que caducaram sem reprovação: 68 de 189 (36%)
Correções fora de tarefa: 12
  3 da retro da F6e, antes e durante a 1.0 (infra-guardian-escola-fora-da-estatistica, acertos-com-estatistica-velha,
    desempenho-com-estatistica-velha)
  2 de portão (teste-camera-aba-escondida, e2e-decima-terceira-fatia) e 1 de encontro (encontro-10)
  1 de tela antes da validação (situacao-da-redacao-no-aluno)
  5 da validação: C2 (lista-do-aluno-conta-discursivas) e C1 com mais três do mesmo defeito
    (tempo-esgotado-, prova-online-, extensao-e-segunda-chamada- e saida-da-aba-com-queda-registrada)
Duração:
  PRD 05/12 16:01; Tech Spec 16:15; revisão da spec 17:57; tarefas 18:22
  Construção: do pedido da 1.0 (05/12 18:35) ao commit da 15.0 (06/12 18:25), ~23 h 50, sem pausa
  Validação: r1 pedida em 06/12 18:5x e registrada em 12/12 11:42 (REPROVADA: 2 críticos, 1 maior), com o ambiente parado
    no meio; r2 APROVADA em 12/12 ~15:1x; fechamento 15:25
Revisão da spec: 5 rodadas, 20 vereditos, 13 não aprovados, em 1 h 40 (16:17 a 17:57)
Validação: r1 com C1 (teste vermelho com a queda real no banco), C2 (lista de Tarefas que conta só objetivas) e M1 (carga
  de registro); r2 aprovada
```

**Como contei.** As rodadas vêm da seção "Revisões" dos quinze `N_task.md` (189 linhas). As das correções ficam fora,
como nas retros anteriores. O pedido de cada tarefa vem das linhas "Espero:" do histórico do `estado.md` ("partida às…"),
e o commit vem do `git log`. Para a 8.0 e a 14.0, que não têm a hora da partida escrita, usei o encontro anterior da linha
(06:39 e 13:13). A esteira vem de `gh run list --branch spec/discursiva-e-redacao`.

| | F3 | F2b | F4 | F5a | F5b | F6 | F6b | F6d | F6e | F6c |
|---|---|---|---|---|---|---|---|---|---|---|
| Tarefas | 20 | 8 | 12 | 8 | 13 | 12 | 19 | 13 | 12 | **15** |
| Reprovações nas tarefas | 22,9% | 2,2% | 11,3% | 8,4% | 11,8% | 15,5% | 10,4% | 9,5% | 0,8% | **11,1%** |
| Rodadas por tarefa | 11,8 | 11,3 | 14,8 | 10,4 | 13,1 | 12,3 | 12,1 | 12,9 | 10,9 | **12,6** |
| Caducadas sem reprovação | 34% | 41% | 44% | 28% | 35% | 33% | 37% | 40% | 43% | **36%** |
| Correções fora de tarefa | 9 | 4 | 10 | 14 | 0 | 14 | 13 | 10 | 7 | **12** |
| Crítico ou maior no 1º /validar | 1 c, 2 M | 1 M | 1 M | nenhum | nenhum | 1 c, 2 M | 2 c | 2 M | 2 M | **2 c, 1 M** |
| Tarefas sem nenhuma reprovação | 1 de 20 | 6 de 8 | 2 de 12 | 1 de 8 | 5 de 13 | 0 de 12 | 8 de 19 | 6 de 13 | 11 de 12 | **5 de 15** |
| Revisão da spec: vereditos (não aprovados) | — | 19 (13) | 28 (21) | 27 (19) | 29 (19) | 19 (13) | 29 (22) | 23 (14) | 18 (12) | **20 (13)** |

## As cinco medidas da D79

**1. Do pedido ao commit.** A mediana foi de **~158 min**, em 15 tarefas. Na F6e foi ~94, na F6d ~95 e no F3 99.

| Tarefa | Minutos | Observação |
|---|---|---|
| 6.0 | 81 | pequena |
| 1.0 | 95 | divergência de desenho no meio |
| 15.0 | ~100 | |
| 2.0 | 115 | |
| 4.0 | 115 | pequena |
| 9.0 | ~115 | |
| 8.0 | ~122 | escalada do revisor-geral, diagnóstico |
| 10.0 | ~158 | |
| 7.0 | 180 | escalada do test-engineer, diagnóstico, divergência de ordem |
| 5.0 | 181 | |
| 14.0 | ~186 | divergência de desenho no meio |
| 3.0 | 201 | correção `teste-camera-aba-escondida` no meio |
| 11.0 | 247 | |
| 13.0 | ~254 | divergência de desenho no meio |
| 12.0 | 318 | 1 h 25 parada esperando um e2e que não rodava, e a correção da 13ª fatia |

O salto vem de três coisas somadas. Treze das quinze tarefas são grandes (na F6e eram cinco de doze). Três linhas
dividiram a máquina e a fila do compose de teste a noite inteira. E sete tarefas pararam no meio por escalada, divergência
ou correção de portão. Tirando as sete, a mediana das outras oito é ~115 min. Nenhuma proposta mexe nisso diretamente. As
causas 1 e 4 abaixo explicam as duas escaladas.

**2. Tarefas sem reprovação.** Foram **5 de 15** (1.0, 4.0, 5.0, 9.0 e 10.0). Na F6e foram 11 de 12.

**3. O grupo A (linha sem prova).** Foram **5**, contra 1 na F6e: a 6.0, a 7.0 (rodada 2), a 11.0, a 12.0 e a 14.0. É a
causa 4.

**4. Vermelhos da esteira por push.** A spec teve 35 execuções: 18 verdes, 17 canceladas e **nenhuma vermelha**. Na F6e
foram 2, e na F6d 4. A `develop` ficou verde no pouso. Por quatro encontros (12.0, 9.0, 10.0 e 13.0), o push não
saiu: o token do `gh` não tinha o escopo `workflow`. A esteira desses quatro rodou junta em 06/12 18:55, depois de o
Joaquim dar o escopo.

**5. Do último commit ao pedido de pouso.** O último código foi às 14:33 de 12/12 (`f405d8fb`), e o pedido de pouso foi
às 15:5x. Deu **~1 h 20**, contra ~2 h 04 na F6e. Nesse tempo couberam a corrida de registro da carga (10 min), a rodada 2
da validação e o fechamento.

## O que as propostas da F6e fizeram

| Proposta | Resultado na F6c |
|---|---|
| A1, o estado que outra tela já mostra sai da mesma função | Sem ocorrência na revisão da spec. A causa 6 é parente dela: não é um estado que a tela calcula, é uma contagem que a tela já fazia e que a spec estendeu |
| A2, a decisão que descreve o mesmo assunto revê as outras D | Sem decisão nova na F6c |
| A3, cada promessa do PRD tem RF | Sem maior de promessa na validação |
| A4, a consulta medida com a escola fora da estatística (autoconferência) | Não evitou. A 7.0, a 8.0 e a 14.0 escreveram junções sem essa medida (causa 2) |
| M1, o item 7 do `infra-guardian` | Aplicada pela correção `infra-guardian-escola-fora-da-estatistica` antes da 1.0. O guardião pegou as quatro consultas da causa 2 antes do commit. Sem ela, teriam chegado à esteira ou ao piloto |
| M2, medir e reescrever o `AtencaoRepository.acertos` | Aplicada (`acertos-com-estatistica-velha`). Abriu a M3 da linha 2 (`DesempenhoRepository`, 27,8 s → 210 ms). O `AnalistaRepository.acertosPorRecorte` (34,6 s) segue no `TODO.md` |

## As causas

### 1. O documento disse uma coisa e o código fez outra: 4 reprovações e 1 ajuste em 3 tarefas, e as duas escaladas

- **7.0, rodada 2, `test-engineer`.** A linha 74 da tabela citava um caso com nome que não existia. A Autoconferência citava
  um método (`consultaDasRespostas`) que também não existia. A correção da rodada 1 renomeou os dois, e o documento ficou
  para trás. Foi a escalada da 7.0.
- **8.0, rodada 1, `revisor-geral`.** A redação devolve `acertos: 0, total: 0`. O `cenarios.md` dizia "não traz acerto nem
  total", e o `8_task.md` afirmava que o contrato não tinha total. A escolha foi feita em silêncio.
- **8.0, rodada 2, `revisor-geral`.** A Tech Spec passou de "saiu da escola" para "eliminado". O `cenarios.md` e três
  linhas do `8_task.md` ficaram com o texto antigo, e a linha da divergência dizia `cenarios.md: não descreve`, o que era
  falso. Foi a escalada da 8.0. O diagnóstico (08:1x) foi direto: o Implementador troca o texto onde a ordem aponta e não
  procura o termo antigo.
- **14.0, `revisor-geral` e `frontend-reviewer`.** A tarefa escreveu no `docs/interface.md` que Aprovar "não rola" a
  1366 × 768. O próprio Implementador tinha medido o contrário. Ele trocou o `paginaNaoRola` da tabela pela medida da barra
  presa, e registrou a troca só como recomendação, sem `DIVERGÊNCIA`.

O `executar-task` já manda procurar a palavra do código no `techspec.md` e no `cenarios.md`. Também manda conferir o nome de
cada caso da tabela antes de cada rodada. A busca do termo antigo, porém, só lista `lgpd.md`, `runbook.md` e `infra.md`. Ela
não cobre o próprio `N_task.md`, o `cenarios.md` nem o `docs/interface.md`, que foram os três lugares das quatro
reprovações. E nada diz que o critério da tabela que a medida não cumpre é `DIVERGÊNCIA`.

**Onde evitar:** na autoconferência antes de cada rodada (`executar-task`), sobretudo na rodada que aplica uma ordem.

### 2. A junção que só é rápida com a escola na estatística: 3 reprovações do `infra-guardian` (7.0, 8.0, 14.0), 4 consultas

- **7.0.** `CorrecaoDiscursivaRepository.respostas` juntava quatro tabelas e rodava logo depois do encerramento.
- **8.0.** Duas consultas sem medida: `escritasDoLote` (um `exists` entre `resposta_discursiva` e `correcao`) e
  `correcoesAprovadasDasDiscursivas` (com junção a `usuario`, no `meu-diagnostico` que a turma abre depois da aprovação).
- **14.0.** `pendentesPorAplicacao` levou **523 ms e 3,25 milhões de buffers** numa escola nova de 100 aplicações, por um
  `Nested Loop Anti Join`. A irmã `consultaDasPendentes` roda em 0,1 ms. O `EXPLAIN` de `consultaDasPendentes`, da 6.0,
  exigia só `escola_id` na `Index Cond` e aprovaria esse plano.

É a causa 3 da F6e, que agora o `infra-guardian` pega (M1 da F6e). A autoconferência (A4) não evitou: as três tarefas foram
escritas depois dela. As consertadas viraram o que as correções da F6e já tinham ensinado, leituras de uma tabela cruzadas
no service. O desenho dessas consultas é da Tech Spec, que as listava sem dizer a forma.

**Onde evitar:** na Tech Spec (`criar-techspec`, passo 2), que diz a forma da leitura. E o `EXPLAIN` da autoconferência
(item 5) passa a conferir a coluna que ancora a leitura, e não só a escola.

### 3. A ausência afirmada antes de a resposta chegar, na tela: 3 reprovações do `test-engineer` (11.0, 14.0, 15.0)

- **11.0.** No recomeço (3), a trava entrava depois de a leitura do primeiro artefato já ter terminado: não havia nada preso
  para soltar. No recomeço (4), `dispatchEvent(new Event('focus'))` não faz o TanStack reler, porque o `focusManager` escuta
  só `visibilitychange`.
- **14.0.** O "sem marcar aprovado antes da resposta" olhava a tela só depois do erro chegar. O padrão otimista do TanStack
  passaria verde.
- **15.0.** No recomeço (3), o teste afirmava a ausência duas voltas de quadro depois de abrir a trava, sem esperar a resposta
  atrasada chegar.

O item 5 da autoconferência já diz que a ausência só prova depois da resposta. O precedente certo existe
(`e2e/aluno-atividade.spec.ts › o aluno seguinte vê as tarefas dele, e a resposta atrasada do anterior não aparece`, que
espera a `entregaDoPrimeiro`). Mas nenhum `Como testar` das seis tarefas de tela o citou. O 15.0 cita outros casos de
recomeço que não seguram a resposta. O texto geral não chegou ao caso. O precedente, na linha da tabela, chegaria.

**Onde evitar:** na linha de recomeço do `task-template.md` e no `Como testar` que o Arquiteto escreve.

### 4. A cláusula de regra sem bloco de mutação: 5 reprovações (6.0, 7.0, 11.0, 12.0, 14.0)

- **11.0, 12.0 e 14.0, telas.** O `--faltando` listou 175, 113 e 75 linhas, e a tarefa declarou 41, 126 e 60 blocos, sem
  motivo para o resto. Ficaram de fora justamente as linhas que decidem o que a tela diz ou deixa fazer:
  - na 11.0, `editando || vista.motivo !== undefined` (tira "Editar" depois de aplicar), os limites do formulário e a frase
    da D55 na confirmação;
  - na 12.0, o teto do espelho e a contagem "não chegaram" (`+ textosNaoSalvos(...)`);
  - na 14.0, o `corrigidas > 0 && <p>Corrigidas por…`.
- **7.0, rodada 2.** O filtro de ano do `max(versao) + 1` entrou na correção da rodada 1, depois de o `--faltando` ter
  rodado.
- **6.0.** `discursivasEmBranco: !escreveramDiscursiva.has(alunoId)`: o `!` como valor de propriedade não é condição para o
  `--faltando`.

O `executar-task` já diz que toda linha listada ganha bloco ou motivo. Na tela, com mais de cem linhas, ninguém cumpre, e o
portão não exige. Exigir no portão daria uns cem motivos por tarefa de tela. O que falta é dizer quais linhas não podem
ficar sem bloco. O `!` como valor (6.0) e a soma (12.0) foram uma vez cada: ficam na lista do que conferir à mão, sem
mudar a ferramenta.

**Onde evitar:** na autoconferência do `executar-task`, no parágrafo do `--faltando`.

### 5. O mesmo defeito de teste, corrigido um arquivo por vez: 4 correções em fila (fora de tarefa)

A C1 da validação foi um teste da 5.0 que caía com uma queda da API registrada no banco de teste. As quedas eram de 06/12 a
12/12, com o ambiente parado. O relatório da C1 achou o mesmo defeito em `prova-online-aluno.int.test.ts`. O daquela achou
em `extensao` e `segunda-chamada`, e o daquela em `saida-da-aba`. Foram quatro correções em fila, de 11:4x a 14:33, cada
uma com seis revisores e duas rodadas. A última pôs `tirarAsQuedas` e `fecharEDevolverOPulso` em
`apps/api/test/pulso-global.fixture.ts`. Somada à F6e (o `pulso.int.test.ts` que deixava a queda), são cinco correções
pela mesma tabela global.

**Onde evitar:** no `corrigir`, passo 2. Com a causa escrita, ele procura o mesmo padrão nos outros arquivos antes de
corrigir. E na regra 40, que lista o ambiente de teste e não cita a queda.

### 6. A tela que já existia e lia o que a spec estendeu: 1 correção e 1 crítico (fora de tarefa)

- **Correção `situacao-da-redacao-no-aluno` (06/12).** A lista de Tarefas dizia "Abra para ver os seus acertos por
  habilidade" na redação aprovada, que não tem acerto.
- **C2 da validação.** A mesma lista contava só as objetivas: "0 questões · Você respondeu 0 de 0" na redação respondida, e
  "3 de 3" na mista com as discursivas em branco. A correção de 06/12 consertou uma linha e mandou o resto ao `TODO.md`
  (dono Implementador). O resto ficou lá até a validação, que o deu como crítico.

A F6c criou a atividade sem objetiva. A Tech Spec listou as telas novas e as de correção, mas não as que já liam
`conteudo.questoes`, `acertos` e `total`. Um aluno leu o contrário do que fez, numa tela que ele usa para responder.

**Onde evitar:** na Tech Spec (`criar-techspec`, passo 2). E no Orquestrador, antes da validação, para o item do
`TODO.md` que é defeito visível ao aluno.

### Uma vez, ou sem proposta

- **O erro de tela no lugar errado (11.0, 13.0).** Na 11.0, a leitura que falha virava o texto de vazio, e a linha da
  tabela citava um teste que não abria o diálogo. Na 13.0, o erro de salvar uma resposta aparecia na seguinte (a mutação
  compartilhada sem `reset`). São duas formas diferentes, e o item de estados do modelo já cobre a primeira. A segunda vai
  junto da proposta A3, como uma linha.
- **A falta de idempotência em `POST a-mao` (2.0), o PDF que prende o event loop (3.0) e a cadência do cliente acima do k6
  (12.0).** São três reprovações do `infra-guardian`, cada uma por uma omissão diferente da §7c. A revisão da spec já
  tinha pedido o PDF "medido no máximo" como recomendação.
- **O `docs/lgpd.md` sem os ids de quem corrigiu (8.0).** O `TODO.md` deu o ajuste à 8.0, e ela não o fez. Foi uma vez.
- **O Implementador parado 1 h 25 (12.0).** Ele esperava o aviso de um e2e posto para rodar sem a ferramenta acompanhar.
  A observação já foi dada na retomada. Foi uma vez.
- **O push sem o escopo `workflow`.** É ambiente e foi resolvido em 06/12.
- **A cláusula de escola do `#noAlcance` sem mutação própria** (menor da validação, dono a retro). O vínculo confirmado já
  prende a escola, e nenhum caso consegue separar as duas: é defesa em profundidade, e a regra 10 a quer escrita. Fica sem
  bloco, com o motivo que o `tenancy-guardian` deu na 2.0 e na 7.0. Não muda processo.
- **A revisão da spec.** Teve 13 vereditos não aprovados, na faixa de sempre. A migration da `semente_da_cega` voltou em
  duas rodadas (3 e 4), pela compatibilidade com o código anterior. É uma spec só, e o assunto é da regra 80, item 9, que o
  `infra-guardian` já cobra.

## O que tirar

O `tenancy-guardian` e o `conformidade-reviewer` não reprovaram nenhuma das 15 tarefas, como na F6e. Os dois reprovaram na
revisão da spec, e os dois são de regra que não se afrouxa (10 e 70). O `llm-integrator` rodou 4 vezes e aprovou todas.
Não há item de checklist sem uso que valha tirar.

## Propostas

### Avisos (aplicar depois de 17:20 de 12/12, se o Joaquim não objetar)

**A1. Causa 1.** Em `.claude/skills/executar-task/SKILL.md`, na lista "Essa conferência vale antes de cada rodada", trocar o
terceiro item ("a rodada que mudou o desenho procura o termo antigo em `docs/`…") por:

> - a rodada que mudou um texto, um nome ou uma regra (a da ordem de correção também) procura o termo antigo com
>   `grep -rn` no `techspec.md`, no `cenarios.md`, no próprio `N_task.md` (tabela, Autoconferência, Divergências), em
>   `docs/` (`interface.md`, `lgpd.md`, `runbook.md`, `infra.md`) e nos comentários do código. A linha
>   `cenarios.md: não descreve` só vale com esse `grep` vazio. O critério da tabela que a medida não cumpre (o
>   `paginaNaoRola` da 14.0 da F6c) é `DIVERGÊNCIA`, nunca recomendação nem frase nova em `docs/`. Na F4, a 1.0 e a 2.0
>   reprovaram por isso. Na F6c, a 7.0, a 8.0 (duas rodadas) e a 14.0, e as duas escaladas da spec foram isso.

**A2. Causa 2.** Duas edições:

- Em `.claude/skills/criar-techspec/SKILL.md`, passo 2, depois do parágrafo "Estado que outra tela já mostra…":

  > Leitura nova que roda logo depois de a escola ou o lote nascer (encerrar, aprovar, o resultado que a turma abre depois
  > da aprovação, a contagem das pendentes) sai na Tech Spec como leituras de uma tabela só, pelo prefixo do índice,
  > cruzadas no service. Junção, só com o motivo escrito e o `EXPLAIN` com a escola fora da estatística e com volume
  > próprio, inserido depois do `analyze`. Na F6c, o `infra-guardian` reprovou a 7.0, a 8.0 e a 14.0 por junção sem essa
  > medida. A da 14.0 levava 523 ms numa escola de 100 aplicações, e a irmã de uma tabela, 0,1 ms.

- Em `.claude/skills/criar-tasks/task-template.md`, item 5 da autoconferência, depois de "…contra 2 s).":

  > E o `EXPLAIN` confere, no nó da tabela que cresce, a coluna que ancora a leitura (a aplicação, a entrega) na
  > `Index Cond`, e não só `escola_id`. A escola do teste tem volume próprio inserido depois do `analyze`. O `EXPLAIN` de
  > `consultaDasPendentes` (6.0 da F6c) pedia só a escola e aprovaria o plano quadrático da 14.0.

**A3. Causa 3, e o erro preso à resposta errada.** Duas edições:

- Em `.claude/skills/criar-tasks/task-template.md`, na linha "recomeço da tela" da tabela de testes, trocar "a resposta
  atrasada da entrada anterior, com a resposta segurada no teste (`page.route` ou `page.clock.pauseAt`)" por:

  > a resposta atrasada da entrada anterior, segurada no teste (`page.route` ou `page.clock.pauseAt`) desde antes de a
  > leitura começar, e a ausência afirmada só depois de ela chegar (`e2e/aluno-atividade.spec.ts › o aluno seguinte vê as
  > tarefas dele, e a resposta atrasada do anterior não aparece`, que espera a `entregaDoPrimeiro`); o que não muda com o
  > pedido no ar, afirmado com ele preso (`rede.segurar()`, `Aprovar.test.tsx`); o erro de uma ação que serve a vários
  > itens fica no item que falhou

- Em `.claude/agents/arquiteto.md`, "Contexto das tarefas", no item da peça de apoio, acrescentar:

  > Em tarefa com a linha de recomeço, cite para a resposta atrasada o caso de `e2e/aluno-atividade.spec.ts` acima, e não
  > outro recomeço que não segura a resposta (11.0 e 15.0 da F6c).

**A4. Causa 4.** Em `.claude/skills/executar-task/SKILL.md`, no fim do parágrafo "Antes de pedir a rodada, rode
`node tools/processo/mutacoes.ts --faltando`…", acrescentar:

> Na tela a lista é longa (175, 113 e 75 linhas na 11.0, na 12.0 e na 14.0 da F6c), e o que ficou sem bloco foi justamente
> o que importava. Toda linha que decide o que a tela diz ou deixa fazer ganha bloco: o botão que some ou se desliga, a
> frase da D55 na confirmação, a contagem, a seção que aparece, o limite do formulário. Depois de aplicar uma ordem, rode o
> `--faltando` de novo: o filtro de ano da 7.0 entrou na rodada 2 sem bloco. Confira à mão o que ele não vê: o `!` como
> valor (`discursivasEmBranco: !escreveram.has(id)`, 6.0) e a soma (`+ textosNaoSalvos(...)`, 12.0).

**A5. Causa 5.** Em `.claude/skills/corrigir/SKILL.md`, passo 2, depois de "Escreva a causa no documento.", acrescentar:

> Com a causa escrita, procure o mesmo padrão no repositório: o ajudante, a tabela global e o jeito de fabricar o dado.
> Rode isolados, na condição que derrubou o primeiro, os arquivos que o têm. Os que caem entram nesta correção, e o
> documento lista os que você conferiu. Em 12/12, na F6c, a queda da API registrada no banco de teste virou quatro correções
> em fila, das 11:4x às 14:33, cada uma com seis revisores, e cada relatório apontava a seguinte.

**A6. Causa 6.** Duas edições:

- Em `.claude/skills/criar-techspec/SKILL.md`, passo 2, depois do parágrafo da A2:

  > A estrutura que a spec estende tem leitores que já existem: um tipo novo de questão no `conteudo`, a atividade sem
  > objetiva, um estado novo. Liste-os com `grep` (`conteudo.questoes`, `acertos`, `total`, o estado) e diga na Tech Spec o
  > que cada tela passa a mostrar. Na F6c, a lista de Tarefas do aluno dizia "acertos por habilidade" na redação e contava
  > só as objetivas ("0 questões · 0 de 0"). Isso custou uma correção e o crítico C2 da validação.

- Em `.claude/skills/seguir/passos/8-validacao-e-pouso.md`, em "**Validar**", antes de "faça o commit de documento
  'antes da validação'", acrescentar:

  > Antes, leia no `TODO.md` os itens que a spec abriu com dono Implementador: o que diz a um aluno, ou a uma família, o
  > contrário do que aconteceu vira correção agora, e não espera a validação (a C2 da F6c estava no `TODO.md` havia seis
  > dias).

### Confirmações

**M1. Causa 5.** Em `.claude/rules/40-testes.md`, "Casos de borda", no parágrafo "E o do próprio ambiente de teste", depois
de "…segue o instante da criação: não é a ordem de negócio nem desempata duas linhas do mesmo milissegundo).", acrescentar:

> A queda da API (`indisponibilidade`, `pulso_da_api`) também é global e fica no banco de teste: depois de uma pausa do
> ambiente, há uma queda que cobre os últimos dias. O teste que fabrica o tempo de uma tentativa tira as quedas do caminho
> e as devolve no fim (`tirarAsQuedas` e `guardarOPulso`, `apps/api/test/pulso-global.fixture.ts`).

Recomendo **aplicar**. São cinco correções pela mesma tabela, uma na F6e e quatro na F6c, e o ajudante já existe. A mudança
não afrouxa nada: é um caso de borda a mais na lista que a regra já tem.

## O que foi aceito ou recusado

Mostrado ao Joaquim às 16:48 de 12/12. Resposta: "aprovo", sem objeção a nenhum aviso.

- **Aceitas:** A1, A2, A3, A4, A5, A6 (avisos) e M1 (regra 40). Todas aplicadas com o texto acima.
- **Recusadas:** nenhuma.
- **Arquivos alterados:** `.claude/skills/executar-task/SKILL.md` (A1, A4), `.claude/skills/criar-techspec/SKILL.md`
  (A2, A6), `.claude/skills/criar-tasks/task-template.md` (A2, A3), `.claude/agents/arquiteto.md` (A3),
  `.claude/skills/corrigir/SKILL.md` (A5), `.claude/skills/seguir/passos/8-validacao-e-pouso.md` (A6),
  `.claude/rules/40-testes.md` (M1).
