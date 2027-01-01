# Retrospectiva — chat-e-ferramentas-professor (F7)

26 e 27/12/2026, pelo Arquiteto 2, no térreo, depois do pouso (`63466a94`, validação aprovada na rodada 2). É a **retro
completa** (D86): a taxa de reprovação caiu pouco, de 8,6% na F11 para 8,3%, e quatro causas se repetiram. A comparação é
com a retro da F11 (`tasks/prd-agentes/retro.md`).

O contexto dos números: 18 tarefas em três linhas (14 da lista inicial; a 15.0 a 18.0 nasceram de respostas do Joaquim no
caminho), todas com o Sonnet 5.6. A F11 rodou com o Sonnet 5.5, e a troca de modelo entra em toda comparação abaixo. Houve
quatro modos jogo durante a construção: 23/12, 15:49 a 19:46 e 22:11 a 23:53; 24/12, 08:09 a 11:31 e 12:50 a 21:30.

## Medidas

```
Tarefas: 18 · Rodadas de revisor: 242 · Reprovações: 20 (8,3%); com os 4 AJUSTES sem veto, 24 (9,9%)
Por revisor (rodadas/reprovações):
  test-engineer 36/11 · revisor-geral 36/6 · infra-guardian 35/2 · privacy-guardian 35/1 · conformidade-reviewer 34/0
  tenancy-guardian 34/0 · frontend-reviewer 22/3 ajustes · llm-integrator 8/1 ajuste · pedagogia-reviewer 2/0
Por modelo do implementador: Sonnet 5.6 nas 18 tarefas
  13,4 rodadas e 1,1 reprovação por tarefa
  nenhuma escalada nem diagnóstico em tarefa; 2 em correção (mutacoes-alternativas, eliminacao-quebras-e-controles)
  divergências: cerca de 10, uma delas BLOQUEIO (9.0, decidida pelo Joaquim)
  mediana do pedido ao commit: ~135 min
Rodadas por tarefa: média 13,4; a pior foi a 9.0, com 18
Rodadas que caducaram sem reprovação: 94 de 242 (39%)
Correções fora de tarefa: 28, com ~239 rodadas e 11 reprovações (test-engineer 7, revisor-geral 2, tenancy 1, conformidade 1)
Revisão da spec: 4 rodadas, 20 vereditos, 12 não aprovados
Construção: 22/12 11:19 a 25/12 02:56, 63 h 37 corridas, 45 h 56 sem o modo jogo
Paradas do Joaquim: cerca de 17, fora os 2 pousos (8 na F11, 21 na F6f)
Ressalvas da validação: 0 críticos, 2 maiores, os dois de documento (docs/lgpd.md e docs/aia/ouro/README.md)
```

**Como contei.** As rodadas saem da seção "Revisões" de cada documento, e as causas, do bloqueante escrito em `achados/`.
As correções são as 28 com data de 18 a 26/12 que são da F7 ou correram nas linhas dela; `fala-das-discursivas` e
`pdf-pior-caso` são da F11. O número de paradas, o de divergências e o de rodadas das correções são contagem à mão.

| | F6 | F6b | F6d | F6e | F6c | F6f | F11 | F7 |
|---|---|---|---|---|---|---|---|---|
| Tarefas | 12 | 19 | 13 | 12 | 15 | 14 | 14 | **18** |
| Reprovações nas tarefas | 15,5% | 10,4% | 9,5% | 0,8% | 11,1% | 8,0% | 8,6% | **8,3%** |
| Rodadas por tarefa | 12,3 | 12,1 | 12,9 | 10,9 | 12,6 | 17,9 | 13,2 | **13,4** |
| Caducadas sem reprovação | 33% | 37% | 40% | 43% | 36% | 49% | 41% | **39%** |
| Correções fora de tarefa | 14 | 13 | 10 | 7 | 12 | 19 | 8 | **28** |
| Crítico ou maior no 1º /validar | 1 c, 2 M | 2 c | 2 M | 2 M | 2 c, 1 M | nenhum | nenhum | **2 M** |
| Tarefas sem nenhuma reprovação | 0 de 12 | 8 de 19 | 6 de 13 | 11 de 12 | 5 de 15 | 5 de 14 | 5 de 14 | **4 de 18** |
| Revisão da spec: vereditos (não aprovados) | 19 (13) | 29 (22) | 23 (14) | 18 (12) | 20 (13) | 19 (7) | 19 (12) | **20 (12)** |

O que piorou foi a correção fora de tarefa: 28, a maior da série, um terço do trabalho das linhas. De onde vieram: 8 da
D55, da medida dela e dos documentos; 7 de teto ou de esteira; 4 de conflito no encontro; 3 da troca de nome da
eliminação (causa 2); 3 de propostas de retros anteriores; 2 de tela; 1 do portão sob carga.

## As cinco medidas da D79

**1. Do pedido ao commit.** A mediana foi de **~135 min**, contra ~100 na F11, ~129 na F6f e 99 no F3. Tempo corrido:

| Tarefa | Minutos | Tarefa | Minutos |
|---|---|---|---|
| 8.0 | 63 | 14.0 | 144 |
| 3.0 | 79 | 16.0 | 157 |
| 1.0 | 85 | 2.0 | 162 |
| 12.0 | 87 | 4.0 | 179 |
| 17.0 | 92 | 7.0 | 199 |
| 18.0 | 103 | 15.0 | 390 (288 sem o modo jogo) |
| 11.0 | 106 | 5.0 | 427 (~359 sem a correção da 14ª fatia, no meio dela) |
| 10.0 | 107 | 6.0 | 602 (365 sem o modo jogo) |
| 13.0 | 126 | 9.0 | 1023 (~301 sem o modo jogo, com o BLOQUEIO no meio) |

**2. Tarefas sem reprovação.** Foram **4 de 18** (1.0, 12.0, 16.0 e 18.0), contra 5 de 14 na F11.

**3. O grupo A (linha sem prova).** Foram **8**, contra 2 na F11 e 3 na F6f. É a causa 1.

**4. Vermelhos da esteira por push.** Foram **16 execuções**, contra 2 na F11, de sete origens:

| Execuções | Causa |
|---|---|
| `f0ad653a` | o runner: o checkout falhou |
| `b84b4198` | a base fixa de contexto passou de 40.000 B |
| `927eea1b`, `f9c64feb` | o gitleaks no histórico passou dos 60 s |
| `29dd30f1`, `74c44391`, `67f9c2b4`, `cd03e136`, `d712ae01` | `operacao-funcoes.spec.ts:324` dependia das escolas de outros casos |
| `9f9e7268`, `7ec08f2b`, `161c32f1` | `professor-lugares.spec.ts:19`, da 16.0 |
| `161c32f1`, `e5e7989d` | `ia.int` e `limite-da-execucao.int`, da 9.0 |
| `5dd2a259`, `2b884e01`, `b4abc097` | `acesso-da-turma.spec.ts:535`, da 18.0 |

**5. Do último commit ao pouso.** Do último código (`e67d0a3d`, 25/12 13:17) ao pouso (26/12 09:24) foram **~20 h**,
contra ~40 min na F11. Cerca de 10 h 50 foram a espera do aceite do RF8 pelo Joaquim.

## A medida da D90: três linhas

**Consumo por hora de relógio**, somando todos os terminais e subagentes do processo, do registro das sessões. "Linha
ativa" é a que gerou mais de 10 mil tokens de saída naquela hora.

| Linhas ativas | Horas | Entrada nova e escrita de cache | Leitura de cache | Saída |
|---|---|---|---|---|
| 1 | 20 | 1,21 M/h | 21,3 M/h | 149 mil/h |
| 2 | 20 | 2,15 M/h | 31,6 M/h | 240 mil/h |
| 3 | 10 | 1,90 M/h | 31,7 M/h | 234 mil/h |

A hora com três linhas não gastou mais que a com duas. São só 10 horas, e não medi o motivo. O pico em cinco horas foi em
23/12, das 10h às 14h: 1,40 M de saída e 185 M de leitura de cache.

**O limite do plano não parou nenhum agente da F7:** nenhuma sessão dela registrou a mensagem. O único registro do período
é de outro projeto: em 21/12, às 14:26, uma sessão do `compasso` parou com "You've hit your weekly limit", com volta marcada para
24/12, 15h. A F7 estava parada desde 18/12 e voltou a rodar em 22/12, às 09:43, antes dessa data. O registro não diz o que
liberou o uso (outra conta, outro plano ou limite por modelo). Também não diz se a pausa da F7 teve a ver com isso: só o
Joaquim sabe.

**Quanto tempo as linhas tiraram.** Nas 45 h 56 de construção, as três linhas somaram 75 h 02 de trabalho: 50 h 02 de
tarefa e 25 h 00 de correção. Uma linha só, com o mesmo trabalho em fila, levaria essas 75 h: as linhas tiraram **até ~29 h**
(39%). É teto, porque os 4 conflitos no encontro (~170 min de linha) não existiriam numa linha só.

| | Tarefa | Correção | Sem trabalho |
|---|---|---|---|
| Linha 1 | 24 h 36 | 1 h 52 | 19 h 28 |
| Linha 2 | 15 h 47 | 9 h 36 | 20 h 33 |
| Linha 3 | 9 h 39 | 13 h 32 | 22 h 45 |

As três trabalharam juntas em 9 h 52, duas em 12 h 27, uma em 20 h 32 e nenhuma em 3 h 05. **46% do tempo de linha ficou
sem trabalho.** O que segurou: a fila 5.0 → 14.0 → 10.0 → 7.0 → 15.0 → 9.0 → 11.0, quase toda sobre a mesma
`Conversa.tsx`; a espera de um pouso em 22/12, das 15:55 às 17:48; e as respostas do Joaquim que seguravam a 17.0 e a 11.0.

**O que isso diz ao item 4 da D90:** nesta spec, o gargalo foi a lista de tarefas, e não a máquina nem o plano. Mais RAM ou
uma segunda conta não mexeriam nas 62 h 46 sem trabalho. A F7 não sustenta a compra; a X9 mede de novo, com duas specs.

## O que as propostas da F11 fizeram

| Proposta | Resultado na F7 |
|---|---|
| A1, a frase que afirma um fato leva a busca que a prova | Nenhuma reprovação de tarefa por isso (eram 5 no total). Os dois maiores da validação são documento que ficou para trás (`lgpd.md`, `ouro/README.md`) |
| A2, a correção procura o termo antigo nas specs anteriores | Falhou uma vez: a `eliminacao-quebras-e-controles` reprovou no `revisor-geral` pela Tech Spec do F3 desatualizada |
| A3, nada depois da seção "Revisões" | Nenhuma ocorrência |
| A4, código de erro novo é estado novo; a volta do código | Nenhuma reprovação por isso |
| A5, estado de todas as escolas fora do banco do e2e | Nenhum caso novo. O `operacao-funcoes.spec.ts`, da F11, ainda dependia das escolas de outros casos: cinco vermelhos |
| A6, a peça que abre por cima desenhada na spec | Nenhum AJUSTE por isso (eram 3) |
| A7, a retro roda os testes do harness | Aplicada nesta |
| P1, o registro exaustivo do "sem resposta" | Feita em 22/12 (`sem-resposta-por-registro`) |
| P2, os `@Unscoped` da Operação | Espera a próxima spec que tocar a Operação |
| P3, `esperarNaTrava` | Feita em 22/12 (`esperar-na-trava`) |
| M1 da F6f, `mutacoes.ts --alternativas` | Feita antes da 8.0 (3 rodadas e uma escalada). Uma alternativa ainda escapou, na 11.0 (o item de um conjunto) |

## As causas

As 20 reprovações com veto se dividem assim: 8 na causa 1, 5 na causa 2, 5 na causa 3 e 2 na causa 4.

### 1. A cláusula nova sem prova, na maioria de uma forma que o `--faltando` não lista: 8 reprovações do `test-engineer` (2.0, 3.0, 5.0, 6.0, 8.0, 9.0, 11.0, 15.0) e 5 correções

O portão prova os blocos que o documento declara, e o `--faltando` aponta a linha com condição que ficou sem bloco. Ele
procura `if`, `&&`, `.where(` e parecidos. O que escapou quase nunca tinha um deles:

- **3.0:** o `@Header('Cache-Control', 'no-store')` do PATCH;
- **9.0:** o `.normalize('NFC')`, o `.trim()` e as frases de rubrica recusadas;
- **11.0:** o campo obrigatório no segundo ramo da união, o `=== JUIZO` que o `!== undefined` também satisfaz e um item de conjunto;
- **2.0:** o `having count(*)` e o termo `agente` do SQL do runbook;
- **5.0:** o `desde` do ciclo; **6.0:** a troca para `useEnvioDaConversa()`;
- **8.0:** a lista `MODULOS_DO_NUCLEO` copiada no teste, que deixa de provar a de produção;
- **15.0:** aqui havia um `if`, e no lugar do bloco um motivo que não era verdade.

Nas correções foi igual: a flag `'g'` (`escape-homonimo-e-busca`), o `.filter` e o lookahead (`quebras-e-controles`, duas
rodadas), a comparação por chave (`recusa-por-tamanho`), o `slice(0, N)` (modo conservador) e a própria
`mutacoes-alternativas`.

**Onde evitar:** na ferramenta, para as formas que se acham pelo texto (M1), e na autoconferência, para o resto (A1).

### 2. O texto transformado sem olhar quem o compara, quem o lê com teto e quanto custa: 5 reprovações (4.0 duas, 7.0 três) e três correções seguidas

- **4.0 (`privacy-guardian` e `revisor-geral`).** A eliminação troca o nome por `[nome removido]`, que é mais comprido que
  um nome curto. O título passava do teto de 160 e derrubava a leitura da conversa.
- **7.0 (`revisor-geral`, `infra-guardian` e `test-engineer`).** O servidor normaliza o pedido (NFC), e a tela, que procura
  o pedido que enviou, não o achava e o mostrava duas vezes. O `normalize` vinha antes do limite de tamanho, e 99 KB
  travavam o processo por 1,28 s.
- **A troca de nome na eliminação.** Três correções em seguida, em 23/12 (`nome-nfc-nfd`, `escape-homonimo-e-busca`,
  `quebras-e-controles`). Cada uma deixou um item PRIORIDADE novo, e a segunda trouxe uma regressão. A troca é uma expressão
  regular sobre o JSON já serializado, e cada escape do JSON é um caso a mais. Fechou no caso comum, com cinco formas
  declaradas de fora e o custo do nome muito comprido acima do prazo de 2 s (P1).

**Onde evitar:** na Tech Spec (A2) e no `corrigir`, que não diz quando parar de remendar (A4).

### 3. O estado assíncrono da tela, na transição que ninguém escreveu: 5 reprovações e 3 AJUSTES (2.0, 6.0, 14.0, 17.0)

- **2.0:** "Tentar de novo" depois do `202` abria outra conversa (`revisor-geral`), e a conversa antiga aparecia com o
  pedido novo (AJUSTE do `frontend-reviewer`);
- **6.0:** tocar em "Mostrar mais" durante a releitura (`revisor-geral`, `infra-guardian` e AJUSTE);
- **14.0:** a linha nova empurrava o cartão que o professor ia tocar (`revisor-geral` e AJUSTE);
- **17.0:** a `chave` mudava sem a tela remontar, e o estado do item anterior ficava (`revisor-geral`).

A Tech Spec dizia os estados de cada tela (carregando, vazio, erro), e não o que acontece quando dois se encontram.

**Onde evitar:** na Tech Spec (A3).

### 4. O teste que passa, ou fica vermelho, sem provar: 2 reprovações (10.0, 13.0), e parte da 2.0, da 5.0 e da 6.0

Na 10.0, o `DELETE` atrasado tinha corpo vazio e nada distinguia a resposta. Na 13.0, a semeadura de 40 mil linhas tinha o
prazo de 2 s do próprio banco. Nas outras: vermelho pelo prazo do teste, três estados sem as três conferências, contagem
que só via `button` dentro do `main`. Cada um de um jeito, e a regra 40 e a autoconferência já dizem todos. Sem proposta.

### 5. O teste de outra tela que só cai na esteira, e o vermelho lido tarde: 7 das 16 execuções vermelhas (9.0, 16.0, 18.0)

A 16.0 mudou a casca e derrubou o `professor-lugares.spec.ts`; a 18.0, o `acesso-da-turma.spec.ts`; a 9.0 mudou a tarefa de
IA e derrubou `ia.int` e `limite-da-execucao.int`. O `executar-task` já tem a lista dos specs a rodar quando a estrutura da
tela muda, e nenhum dos quatro está nela.

E o vermelho esperou. O do `professor-lugares` é de 05:27 de 24/12, e a correção abriu às 21:57 (~4 h 30 fora do modo jogo,
com linha sem trabalho). O do `acesso-da-turma` é de 03:36 de 25/12, e a correção abriu às 12:21: a última tarefa já tinha
acabado, e nenhum encontro novo faria o Orquestrador ler a esteira.

**Onde evitar:** no `executar-task` (A5) e no passo 9 do `/seguir` (A6).

### 6. Dois revisores rodando a integração na mesma pilha dão vermelho falso: relatado em pelo menos 9 documentos

Na 1.0, 3.0, 4.0, 7.0, 11.0, 12.0 e 14.0 e nas correções do encontro da 5.0 e da 11.0, os revisores contam corridas com 2 a 21 falhas que somem
quando rodam sozinhos. A tabela `job_registro` é uma por banco: o despachante de uma corrida pega o job da outra. Nenhuma
reprovação saiu disso, porque cada revisor rodou de novo até entender. Custa tempo em toda rodada, e, como o `test-engineer`
lembrou na 12.0, um verde nessas condições também vale menos. O `TODO.md` deixou a decisão para esta retro, em quatro itens.

**Onde evitar:** no preparo da integração (M2).

### 7. Os tetos e os conflitos no encontro: escopo da X9

Base fixa, 14ª fatia do e2e e gitleaks no histórico estouraram depois do commit, e quatro encontros deram conflito
(`docs/lgpd.md`; `Conversa.tsx`; `memoria-do-professor.ts`; `ia.int.test.ts` com `limite-da-execucao.int.test.ts`), cada um com
uma correção. É o item 3 da D90, que a X9 constrói; aqui ficam os números. A exceção é a base fixa, que está a 78 B do teto
e não espera a X9 (M3).

### Uma vez, ou sem proposta

- **A medida com o disjuntor aberto** (11.0, AJUSTE do `llm-integrator`).
- **A medida da D55** (`conformidade-reviewer` e `revisor-geral`): a repartição das perdidas revelava o lote retido.
- **A tabela do `tasks.md` lida como dependência** prendeu a 9.0 (`lerColunaDeTarefas`, `estado.ts`): vai com a X9, que
  mexe no quadro das linhas.
- **As 39% de rodadas caducadas.** Na faixa de sempre (33% a 49%).

## O que tirar

O `conformidade-reviewer` e o `tenancy-guardian` não reprovaram nenhuma das 18 tarefas, mas cada um reprovou uma correção.
São as regras 10 e 70. Nada a tirar deles. O `executar-task` chegou a 38 KB, lidos em toda tarefa: por isso a lista da causa
1 vai para a autoconferência, no lugar da frase que já falava disso, e a A5 só completa um parágrafo.

## Propostas

### Avisos (aplicar depois de 10:53 de 26/12, se o Joaquim não objetar)

**A1. Causa 1.** Em `.claude/skills/criar-tasks/task-template.md`, "Autoconferência", item 1, depois de "Também ficam de fora
do `--faltando`: … o `update` sem condição (7.0).", acrescentar:

> E as formas sem condição: o decorador (`@Header`), a transformação (`.normalize(`, `.trim(`, `.filter(`, `.slice(`), a flag
> e o lookahead de uma expressão, a comparação que outra mais frouxa também satisfaz, cada ramo de uma união, cada item de um
> conjunto e o SQL do runbook. Lista de produção se importa no teste, nunca se copia. O motivo no lugar do bloco só vale
> depois de você aplicar a mutação à mão e rodar o teste. Na F7 foram oito das onze reprovações do `test-engineer`.

**A2. Causa 2.** Em `.claude/skills/criar-techspec/SKILL.md`, passo 5, depois do parágrafo da peça que abre por cima:

> Se a funcionalidade **transforma um texto** (normaliza, apara, corta, troca um trecho por outro), a Tech Spec diz: em que
> ponto, um só, isso acontece, e quem compara o resultado com o original (a tela que procura o pedido que enviou); quem lê o
> campo com teto, e se o texto trocado ainda cabe; e que o limite de tamanho vem **antes** da transformação, com o custo medido
> no maior corpo que a rota aceita. Na F7, a 4.0 e a 7.0 levaram cinco reprovações por isso.

**A3. Causa 3.** No mesmo arquivo, logo abaixo:

> Tela que **relê, continua ou troca de item sem remontar** (lista em partes, conversa, resposta que chega depois): a Tech
> Spec traz a tabela dos encontros, e não só a dos estados: o toque durante a releitura; o "Tentar de novo" depois de o
> servidor já ter aceitado; o item trocado com a resposta do anterior a caminho; a linha que chega e empurra o que a pessoa
> ia tocar. Cada linha diz o que se vê e o caso que a prova. Na F7, a 2.0, a 6.0, a 14.0 e a 17.0 levaram cinco reprovações
> e três AJUSTES por isso.

**A4. Causa 2.** Em `.claude/skills/corrigir/SKILL.md`, no fim do passo 2:

> A função que já teve uma correção nesta spec pelo mesmo tipo de defeito (`git log --oneline -- <arquivo>`) não ganha a
> segunda sem o Arquiteto: envie `/seguir DIVERGÊNCIA de Implementador`, com `Motivo: desenho`, dizendo a correção anterior e
> a forma nova. Na F7, a troca de nome da eliminação teve três seguidas; cada uma deixou outra forma aberta, e a segunda
> trouxe uma regressão.

**A5. Causa 5.** Em `.claude/skills/executar-task/SKILL.md`, no parágrafo "Mudou a estrutura de uma tela", acrescentar à
lista `e2e/professor-lugares.spec.ts` e `e2e/acesso-da-turma.spec.ts` (professor), e no fim do parágrafo:

> Mudou uma tarefa de IA (`packages/core/src/ia/tasks/`) ou o que ela devolve? Rode `apps/api/src/ia/ia.int.test.ts` e
> `apps/api/src/ia/limite-da-execucao.int.test.ts`. Na F7, a 9.0, a 16.0 e a 18.0 deixaram sete esteiras vermelhas assim.

**A6. Causa 5.** Em `.claude/skills/seguir/passos/9-vigia-e-contexto.md`, onde ele manda desligar a rotina na parada,
acrescentar (a proposta mostrada punha a frase no passo 6, que está no teto de 24.000 B do `seguir.test.ts`):

> **com a esteira do último encontro já lida**: sem tarefa a partir (acabou a lista, ou ela espera o Joaquim), ninguém mais a
> leria. Espere o veredito com `gh run watch <id> --exit-status` em segundo plano, que o acorda, e `VERMELHA` vira correção
> (passo 6). Na F7, um vermelho das 03:36 só virou correção às 12:21.

**A7. Dois acertos de texto que o `TODO.md` pediu.** Em `criar-techspec/SKILL.md`, "a supervisão do Tutor
(`SEM_RESPOSTA_DO_TUTOR`)" passa a "a supervisão do Tutor (`SEM_RESPOSTA_POR_CODIGO`, onde se decide)". Em `task-template.md`,
item 10 (b), a frase sobre o `esperarNaTrava` passa a dizer que a parada no gatilho não conta (para ela há o `esperarParadas`),
que se pede só o número de chamadas na fila, e que os contadores escritos à mão ainda contam a parada.

### Confirmações

**M1. Causa 1.** `tools/processo/mutacoes.ts`: o `--faltando` passa a listar também, na produção, a linha nova com transformação de
texto ou de lista (`.normalize(`, `.trim(`, `.slice(`, `.filter(`, `.replace(` e parecidas) e com decorador do Nest que
muda a resposta ou a guarda (`@Header`, `@UseGuards`, `@HttpCode`). Só informa, como hoje. Contei no código das 18 tarefas:
seriam cerca de 70 linhas a mais, 4 por tarefa em média e 20 na pior. Pegaria a 3.0, a 9.0 e duas das cinco correções; as outras
seis tarefas dependem da A1. **Recomendo aplicar**, por uma correção com teste, antes da construção da X9.

**M2. Causa 6.** `tools/testes/integracao.setup.ts`: a integração toma uma trava por ambiente de teste e a solta no fim; a
segunda corrida no mesmo ambiente espera a primeira e diz que está esperando. Custo: a rodada em que vários revisores rodam
integração fica mais longa, e não medi quanto. A alternativa, um banco por revisor, pesa na memória da máquina. **Recomendo
aplicar**, por uma correção com teste, antes da construção da X9, em que mais gente divide a máquina.

**M3. Causa 7.** `CLAUDE.md`: a base fixa está em 39.922 B de 40.000, e a próxima decisão registrada já deixa a esteira vermelha. As
19 decisões que só tratam de processo, infra e MVP (D15, D16, D23, D25 a D28, D30, D31, D42, D52, D53, D71, D77 a D79, D82,
D86, D90) saem da tabela e viram uma linha com os números, apontando para `docs/decisoes.md`, onde o texto de todas já está.
As de produto, aluno, professor e IA ficam uma a uma. Libera cerca de 0,9 KB. Nenhuma decisão muda, e as regras 10, 20 e 70
ficam como estão. **Recomendo aplicar agora**, no commit desta retro. As amostras do `base-fixa.test.ts` ficam com a X9.

**M4.** `tools/processo/portao-local.ts`: argumento desconhecido (`--help`) hoje roda o portão inteiro; passa a imprimir o
uso e sair. **Recomendo aplicar**, na mesma correção da M1.

### Fora do processo, para o Joaquim

**P1. Causa 2: a troca de nome na eliminação.** É direito do titular, e hoje fecha no caso comum, com cinco formas de fora (caractere
invisível no meio do nome, travessão no lugar do hífen e outras, no `TODO.md`), e o nome muito comprido repetido pode passar do
prazo de 2 s e falhar toda noite. **Recomendo** que o Arquiteto escreva um desenho curto, que troca no texto já decodificado,
campo a campo, em vez de na expressão sobre o JSON, e que ele vire uma correção **antes da primeira escola do piloto**. Até
lá, nenhuma correção nova nessa função.

## O que foi aceito ou recusado

Mostrado ao Joaquim às 10:21 de 26/12. A máquina reiniciou antes da resposta, e as confirmações foram mostradas de novo em
27/12, às 02:27. Resposta em 27/12: "aprovo", que vale a recomendação de cada item.

| Proposta | Grupo | Resultado |
|---|---|---|
| A1 a A7 | aviso | Aplicados às 10:55 de 26/12 (`0101cf3d`), depois do prazo das 10:53, sem objeção |
| M1 | confirmação | Aceita: correção com teste, antes da construção da X9 (`TODO.md`, "Da retrospectiva da F7") |
| M2 | confirmação | Aceita: correção com teste, antes da construção da X9 (`TODO.md`) |
| M3 | confirmação | Aceita e aplicada no commit desta retro: a base fixa foi de 39.922 B para 39.011 B. O Joaquim disse o mesmo no PRD da X9, em 27/12: só decisão de produto uma a uma no índice |
| M4 | confirmação | Aceita: na mesma correção da M1 (`TODO.md`) |
| P1 | fora do processo | Aceita: o Arquiteto escreve o desenho, e a correção sai antes da primeira escola do piloto; até lá, nenhuma correção nova na função (`TODO.md`) |

Na M3, a linha dos números diz também que a decisão nova só de processo, infra ou MVP entra ali, para a tabela não crescer de novo.

Antes do commit, em 27/12: `npx vitest run --project unidade tools/processo` (27 arquivos, 1957 casos, verde) e
`npm run test:processo` (52 casos, verde).
