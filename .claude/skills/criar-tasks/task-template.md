# Tarefa [N.0] — [título]

**Funcionalidade:** [nome] · **Depende de:** [N.0 ou nenhuma]
**Subagentes obrigatórios:** `...`
**Porte:** pequeno | grande
<!-- test-engineer e revisor-geral são obrigatórios em toda tarefa, marcados ou não.
     O porte diz quanto a tarefa deve levar (criar-tasks, "Porte da tarefa"). -->

## Objetivo

O que esta tarefa entrega, em uma frase. Ao terminar, o que passa a funcionar que antes
não funcionava.

## Contexto necessário

Quem implementa esta tarefa começa com contexto limpo e não participou de nenhuma conversa. Da Tech
Spec e do PRD ele lê só o que estiver apontado aqui, pelo número:

- `techspec.md` seção [n]
- `prd.md` RF[n]
- `.claude/rules/[quais e por quê]`
- Fluxo relacionado em `docs/fluxos.md`, se houver
- Código existente relevante: `caminho/arquivo.ts` — e o que olhar nele

## Subtarefas

- [ ] N.1 —
- [ ] N.2 —
- [ ] N.3 — Testes

## Arquivos previstos

<!-- Caminho de verdade, um por linha (`apps/web/src/…`): é o que diz com quem a tarefa corre em paralelo. -->
| Arquivo | Novo ou alterado |
|---|---|

## Testes que provam a regra

Definidos com o `test-engineer`. Não improvise aqui.

| Cenário | Tipo | O que prova | O que distingue | Caso |
|---|---|---|---|---|
| caminho feliz | integração | | | |
| borda: [caso do domínio] | integração | | | |
| permissão: quem não pode | integração | | | |
| isolamento entre escolas | integração | | | |
| concorrência: [as duas chamadas ao mesmo tempo, com `Promise.all`] | integração | | | |
| estados da tela: [carregando, erro, vazio, com dado; o vazio e o "falta" só com a leitura terminada e sem erro; o foco depois de cada ação que troca o que aparece] | e2e | | | |
| recomeço da tela: [a segunda pessoa na mesma aba, sem reload; a mesma entrada de novo — mesmo link, mesmo token; a resposta atrasada da entrada anterior, segurada no teste (`page.route` ou `page.clock.pauseAt`) desde antes de a leitura começar, e a ausência afirmada só depois de ela chegar (`e2e/aluno-atividade.spec.ts › o aluno seguinte vê as tarefas dele, e a resposta atrasada do anterior não aparece`, que espera a `entregaDoPrimeiro`); o que não muda com o pedido no ar, afirmado com ele preso (`rede.segurar()`, `Aprovar.test.tsx`); o erro de uma ação que serve a vários itens fica no item que falhou; a lista recarregada ou a falha com o diálogo aberto] | e2e | | | |
| log novo: [a linha capturada] | integração | não leva nome, e-mail, matrícula, token, senha nem código (regra 20, item 9) | | |
| saída do modelo fora do esquema: [a resposta crua que não é JSON, ou JSON truncado] | unidade | é julgada, contada e conferida como as outras, a D55 inclusive; não some da conta | | |

O que distingue: o dado sem o qual a regra apagada passa igual — duas redes e a da escola não é a primeira (7.0 da
F5a); custos diferentes, semeados fora da ordem esperada (8.0); duas na trava, não uma (4.0); a asserção que o nome do
caso promete (6.0). Linha sem esse dado é a que o `test-engineer` devolve na conferência das tarefas.

A coluna "Caso" é de quem implementa, preenchida antes da Mesa: `arquivo › nome do caso`, um por comportamento
da linha. Na X4, 7 das 14 reprovações foram linha sem caso, ou com caso para metade dela.

A linha de concorrência diz **em paralelo**, com as transações abertas juntas, e não "clique duplo".
Foram três reprovações no F1 por prova sequencial: a segunda chamada era recusada por uma leitura
que o service faz antes, e não pela restrição do banco que o teste dizia provar. Se a operação não
pode acontecer duas vezes ao mesmo tempo, apague a linha; se pode, ela é obrigatória.

A linha de recomeço vale para tarefa que cria ou altera tela com sessão, link ou formulário, e leva os
quatro casos — segunda pessoa, mesma entrada, resposta atrasada, e a lista recarregada ou a falha com o
diálogo aberto (o foco, o aviso e o desafio da tentativa anterior saem) — ou diz por que um não se aplica.
Foram nove achados no F1 e três reprovações na A0 (10.0 e 11.0): o cache da pessoa anterior que
nenhum teste provava esvaziar, e o mesmo link colado de novo na aba, que não mudava o estado e
deixava a tela presa com o token na barra. Na A0b foram mais quatro, todas no quarto caso: o foco,
o aviso ou o desafio da tentativa anterior sobrando depois de uma falha ou de a lista recarregar.
A linha de carga ([C], regra 80) leva na coluna "Caso" o resultado da corrida de verdade, e não o teste do script: o comando
(`npm run carga:…`), a data, os números do critério e a condição da máquina (`docs/runbook.md`, "Quando a carga vale como
registro"). Teste do script prova o script; a carga só se prova rodando. A tarefa que muda o que a tela ou a rota manda
atualiza o cenário de carga que a mede. Na F2c, a fase `professores` passou pela 10.0 com os testes do script e caiu na primeira
corrida, na validação (crítico 1), e a 16.0 mudou o que a sala manda sem atualizar o k6 dela.
A linha de log vale para toda linha de log nova, e sai quando a tarefa não escreve nenhuma: três
recomendações na A0 (7.0, 8.0, 9.0) foram log sem teste do conteúdo.
A linha da saída fora do esquema vale para tarefa que lê, julga, mede ou confere a saída de um modelo, e sai quando a tarefa
não faz isso. Na F5b, a 11.0 e a 13.0 reprovaram três vezes pela resposta que não era JSON e sumia do julgamento e da D55.

## Como testar

Até 150 palavras. Quem implementa começa sem contexto e num modelo menor: diga o **como**, não só o
quê.

- Teste a copiar, por cenário que tem precedente: `arquivo › nome do caso`, e o que muda nele
- Peça de apoio: a fixture, o helper ou a fábrica de dados, com o nome da função
- Comando para rodar isolado: `npx vitest run --project integracao <arquivo>` ou
  `node tools/ci/e2e.ts --manter-ambiente e2e/<arquivo>.spec.ts`
- Armadilhas já vistas nesta funcionalidade que valem aqui (do `achados/indice.md` e do `estado.md`)
- Telas (só em tarefa com tela): uma linha por tela que a tarefa cria ou altera, com o papel
  (`coordenacao`, `professora` ou `aluno`), o endereço, o clique que leva ao estado (`text=<aba>`) e o
  mockup de referência, se houver. É a lista que o Implementador e a Mesa fotografam (`tools/vitrine/`)

## Autoconferência

Quem implementa responde cada pergunta **por escrito, no plano**, antes de codar (`executar-task`, passo 2). Pergunta que
não se aplica à tarefa: diga por quê, em meia linha. O `test-engineer` é quem mais reprova, e cada reprovação custa uma
rodada nova; o caso que originou cada pergunta está em `docs/processo-licoes.md`.

1. **Qual é a mutação de cada cláusula?** Liste cada cláusula que o diff acrescenta — condição de `where`, `if` de guarda,
   `catch` que traduz erro, restrição ou índice de migration, trava de clique, cada termo de uma condição composta
   (`a && b && c` são três) — e, na tela, a condição que mostra ou esconde um pedaço do JSX, cada efeito (o foco devolvido,
   a medida gravada com `style.setProperty`, a guarda dele) e o id dentro de uma `queryKey`. Inclua as cópias da mesma regra
   em outro arquivo e as que entram depois, para atender um revisor. Cada uma ganha um bloco na seção "Mutações"; bloco cujo
   teste continua verde reprova o portão: falta o teste, e não o bloco. Trava se prova pelo efeito (dois registros), não
   pela espera. Entram também as linhas sem condição que protegem — a chamada que confere antes (`#conferir`,
   `semaforo.executar`: a mutação é tirar a linha), a fiação de uma guarda, o campo de um esquema zod. E o argumento que a fiação passa adiante (a `useFactory` de um
   módulo Nest, a montagem de um adaptador): o bloco troca o argumento pelo vazio (`[]`, `undefined`, o padrão), e o teste precisa
   de um dado em que o vazio dá outro resultado (2.0 e 4.0 da F5b: `tarefas: []` e a reserva montada sem resiliência passavam em
   todos os testes). O `--faltando` lista um
   item por termo de uma condição composta, um por argumento do `and(`/`or(` de várias linhas (a `eq(t.escolaId, escolaId),` sozinha) e a linha de SQL ou Lua em template string (`sql`, `execute(`, `eval(`); não vê o SQL
   sem etiqueta, o `&&` e o `||` com os operandos em linhas diferentes, o `&&` dentro de um `and(`, o ternário nem essas
   linhas sem condição: confira esses à mão (8 reprovações na F2c, a maioria já coberta pela ferramenta).
   O bloco fica vermelho pela asserção, não por exceção: o mutante que lê propriedade de `undefined` e derruba a renderização
   não prova a cláusula (use `?.`; a 8.0 da F4b). Número (piso, teto, taxa) se prova nos dois lados da fronteira, e o bloco
   troca o número, não tira o critério (3.0). Também ficam de fora do `--faltando`: o atributo de JSX com comparação
   (`disabled={motivo !== undefined}`, 8.0 e 11.0), o `.for('update')` e o `update` sem condição (7.0).
   E as formas sem condição que ele não vê: o decorador e a transformação fora da produção (na produção ele lista o `@Header` e
   o `.normalize(`, não o `.map` nem o `.join`), a flag e o lookahead de uma expressão, a comparação que outra mais frouxa também satisfaz, cada ramo de uma união, cada item de um
   conjunto e o SQL do runbook. Lista de produção se importa no teste, nunca se copia. O motivo no lugar do bloco só vale
   depois de você aplicar a mutação à mão e rodar o teste. Na F7 foram oito das onze reprovações do `test-engineer`.
   Valor novo numa união (um estado, um papel, um tipo de entrega) muda o sentido das cláusulas antigas que decidem por
   exclusão (`else`, `!== 'pendente'`, o ternário, `= 'aprovada'` no gatilho), e elas não aparecem no diff: procure cada
   valor antigo com `grep`, troque o `if` de exclusão por `switch` sem `default` sobre a união, que o compilador acusa, e,
   no SQL, cada função e gatilho que compara o estado entra na migration. Na 1.0 da F6d, o `substituida` virou "rejeitou"
   em duas telas e entrou sem validação pelo gatilho: quatro reprovações e uma escalada.
2. **O texto que você põe na tela já aparece nela?** Procure o texto novo em `e2e/` (`grep -rln '<texto>' e2e/`) e rode
   isolados os specs que o contam (`toHaveCount`, `nth`): o portão só puxa os specs que citam texto **removido**.
3. **A coluna "O que distingue" está no teste? O cenário tem o segundo dado que torna a cláusula observável?** Se o repository filtra por turma, aluno em **duas**
   turmas; se filtra por estado, vínculo em cada estado; se lê `inatividadeMin`, escola com valor **diferente** do padrão.
   Apagar a cláusula tem de deixar algo vermelho. Na guarda estática (`tools/guardas/`, varredura de código ou de arquivo), a
   fixture da violação está na forma mais provável no repositório real (o jeito de abrir o banco que o código usa de fato; a cópia
   do lote na pasta em que ela cairia), há o vizinho legítimo que a guarda não pode calar (o `import type` seguido de um import
   real), e a exclusão é por caminho a partir da raiz, nunca por nome de pasta (10.0 e 11.0 da F5b, quatro reprovações).
4. **Alguma checagem anterior responde antes da regra sob teste?** A rota cai em `requireAnoEmCurso()`, o e-mail não acha
   ninguém: o teste fica verde pelo motivo errado. Percorra o caminho até a linha que interessa e confirme que o cenário
   chega nela. E o teste cria a condição de que depende (o serviço parado, o job que roda, o objeto que existe), em vez
   de herdá-la de outro arquivo ou de um fixture que pula o caso; e o dublê lança o erro que a produção lança (o tipo que o
   adaptador traduz, como `FileStorageUnavailableError`), não `new Error`. Na F4, a 1.0, a 2.0 e a 3.0. Job que varre o
   banco inteiro (varredura, expurgo) é testado com a sobra que outro arquivo deixa: semeie antes mais linhas que o lote da
   volta, e uma com valor extremo (a de 2025), como a correção `varredura-da-pendente-na-esteira`. E a busca por um valor no
   texto do log usa um que não caiba num UUID (só hexadecimal não serve).
5. **A asserção olha o resultado, ou a forma do código?** Asserção sobre texto de arquivo, nome de função ou lista vazia
   passa igual se a regra ler o campo errado. Compare o que o usuário obtém. Asserção de ausência ou de contagem na tela
   (`not.toContain`, `toHaveCount(0)`, `vezes > antes`) só prova depois da resposta que poderia trazer o que ela nega: espere
   essa resposta (`page.waitForResponse`, o pedido contado na rede falsa, ou um controle na mesma cena que mostra o positivo) e
   leia o "antes" com a tela parada, logo antes do clique; `waitFor(() => expect(…).not…)` passa na primeira volta. Na F2c,
   a 6.0, a 12.0, a 16.0 e a 19.0 reprovaram por asserção que passava antes de a resposta chegar. E a entrada do teste
   distingue o caso: o estado esperado no fim é diferente do que já valia antes (um job que não faz nada não pode passar; 6.0
   da F4b); o dado que a asserção de ausência nega existe antes da ação (a matrícula inserida antes do pedido, 4.0 da
   F6b), e a restrição do banco não o torna impossível de antemão (a versão órfã que a FK já recusa, 2.0); `expect` dentro
   de `if` não prova: o `if` vira `expect(x).toBeDefined()` e o cenário garante o ramo (7.0); e a sessão, o estado ou o
   dado que a regra protege existe no caso, senão nada sai com ou sem ela (a segunda pessoa que nunca entrou, 15.0); o
   pior caso usa valores distintos, que a deduplicação não junta (10.0); a leitura com `LIMIT` no banco
   compartilhado filtra pelo id do outro lado, e não conta com o banco vazio (5.0); o repository que soma ou junta não é
   espiado (regra 40; 12.0); e o `EXPLAIN` roda o `.toSQL()` da consulta do repository, uma por consulta nova no caminho
   quente, como `apps/api/test/semana-itens.int.test.ts` (`consultasDosItens`), nunca um SQL escrito no teste (5.0, 10.0).
   E o `EXPLAIN` passa no banco novo, no acumulado e na esteira: o volume da escola entra na transação desfeita, com
   `analyze` (como `apps/api/test/arquivo-do-titular.int.test.ts`), em toda tabela da junção e não só na medida (a `turma`
   e o `vinculo` de `extensao.int.test.ts`, o `artefato` de `tutor-trava-da-prova.int.test.ts`: duas correções na F6d), e
   o caso confere que o volume existe antes de ler o plano, a conta de linhas descartadas soma só os nós da tabela
   medida (`'Relation Name'`), e a sobra que outra suíte deixaria (o ano `planejado`, o `encerrado`) é plantada no próprio
   arquivo. Na F6, duas correções e o crítico da 1ª validação. A consulta que roda logo depois de a escola ou o lote
   nascer (importação, convite, virada, lote aprovado) também se mede com a escola fora da estatística, sem `analyze`
   depois de semear, e fica abaixo do `statement_timeout` com folga: com `analyze`, o `EXPLAIN` mostra o caso normal e
   esconde esse (F6e: `paraReimportar` 1,3 s, `daVirada` 2,1 s, `AtencaoRepository.acertos` ~900 ms, contra 2 s).
   E o `EXPLAIN` confere, no nó da tabela que cresce, a coluna que ancora a leitura (a aplicação, a entrega) na
   `Index Cond`, e não só `escola_id`. A escola do teste tem volume próprio inserido depois do `analyze`. O `EXPLAIN` de
   `consultaDasPendentes` (6.0 da F6c) pedia só a escola e aprovaria o plano quadrático da 14.0.
   E o toque e o salto do relógio (`page.clock.fastForward`) esperam a tela parar: toda leitura que a tela disparou
   respondeu e o texto que ela traz está na tela. No celular a folha de baixo cresce com o conteúdo e o botão sobe (o W4),
   e o salto com uma leitura no ar estoura o prazo dela, que repete e conta como uso (o E3): duas correções na F5a.
6. **A guarda nova (regra de lint, teste estrutural, trava de pasta) tem fixture de quem a contorna, e falha quando o alvo
   some?** Uma fixture e o teste vermelho para cada forma de escrever o mesmo que a regra conhece (reexportação,
   `import *`, `import()` e `require`, o caminho como texto em outra posição, alias). A cerca sobre arquivo que mudou de
   lugar reprova, e não se cala; o `ignore` da configuração tem caso que prova que não esconde o real.
7. **Algum comentário, docblock ou nota da tarefa afirma o que o código não faz?** Neste repositório a regra do módulo mora
   no comentário: quem lê "e só elas" conclui que o caso está barrado, e o próximo a mexer "corrige" o código pelo comentário.
   Vale também para o texto novo em `docs/` (a AIA, o runbook, `lgpd.md`, `infra.md`): cada frase que diz o que o sistema faz
   tem o arquivo ou o caso que a prova, e o nome de variável, comando ou métrica vem da árvore (`grep`), nunca de memória. Na
   X6, a AIA prometia uma supervisão que não existia (7.0) e o runbook mandava corrigir `LLM_API_KEY` (10.0).
   Se a tarefa muda uma regra que a tela ou o roteiro descrevem, procure com `grep` o texto da regra antiga em
   `apps/web/src`, `packages/shared/src/errors/` e `docs/roteiro-da-demonstracao.md` (11.0 e 12.0 da F6).
8. **A divergência que você vai registrar cria ou muda uma regra, e a coluna "Onde está na spec" diz a verdade?** Uma trava
   nova, um subcomando a mais sob a mesma conferência, uma gravação nova numa rota sem sessão: antes do código, a
   divergência ganha a sua linha na tabela de testes e a resposta do guardião que ela toca (quem chama sem autenticação,
   quantas vezes por segundo, o que grava a cada vez). Antes da primeira rodada, abra cada lugar que a coluna cita e ache lá
   a decisão, com a palavra do código; se a decisão muda algo que mais de um documento descreve, procure o termo antigo em
   todos de uma vez, com `grep`. Subtarefa de busca ou de commit à parte só fica `[x]` com a prova no documento: a saída do
   `grep` (vazia, ou cada linha justificada) e o hash do commit de caracterização. E o `prd.md` não diz o contrário
   (procure o termo nos RF e nos casos de borda): se diz, é DIVERGÊNCIA de desenho, não linha da tabela (a 9.0 da F4).
   Antes da primeira rodada, releia a seção da Tech Spec que cada subtarefa cita e compare número, código de erro e nome
   com o código (o 1280 px da 14.0 e o `FOLHA_NAO_E_DESTA_PROVA` da 3.0 da F6b mudaram em silêncio). E "fica no
   `TODO.md`", no comentário ou na divergência, só entra com a linha no diff (`git diff --stat` mostra o `TODO.md`): a 1.0
   e a 17.0 da F6b citavam um registro que não existia.
9. **Qual peça que já existe faz isto?** Procure em `apps/api/src/sessao/` e em `packages/core/` antes de escrever.
   Reaproveite importando; se a peça está no lugar errado para dois módulos, mova-a para arquivo próprio ou para o
   `core`, nesta tarefa, e não copie.
10. **A operação que pode acontecer duas vezes ao mesmo tempo tem teste com as duas chamadas em paralelo (`Promise.all`), e
    a corrida entre duas operações diferentes, ou a resposta que chega fora de ordem, tem a ordem forçada?** No banco,
    `WriteBlockTrigger` e `esperarNaTrava` (`apps/api/test/write-block-trigger.ts`); na tela, a resposta segurada com
    `page.route` ou o relógio parado com `page.clock.pauseAt`, como a correção `2026-10-03-decididos-continuam-marcados`.
    `Promise.all` solto prova a ordem que sair, e vira intermitente no banco carregado da esteira. Contra o job que grava
    em passos: (a) a direção é a que o cenário nomeia (quem vai primeiro), e cada direção é um caso; (b) `esperarNaTrava`
    não conta a parada no gatilho (para ela há o `esperarParadas`): peça só o número de chamadas na fila, ou um padrão que só o
    lado esperado casa; os contadores escritos à mão em alguns testes ainda contam a parada; (c) com
    o job parado dentro de um passo de `lock_timeout` curto, o outro lado vai por SQL, ou para antes de o job entrar no passo; (d) o padrão de `esperarNaTrava` não contém o texto que o
    bloco de mutação tira (`for update`, `on conflict`): com a mutação nada casa, a espera estoura e o vermelho é do
    `aguardar`, não da asserção (2.0 da F6).
    Caso de e2e que olha "hoje", a semana ou o mês correntes: a cena tem dado no dia da semana de hoje (como o T9 da F2b,
    `grade: () => [{ dia: diaDeHoje, … }]`), ou o relógio parado com `page.clock`; o caso passa num sábado, num domingo e às
    23h59 de domingo. Na F2b, a 6.0 reprovou com três casos que caíam todo fim de semana, e a 8.0 criava o item antes da
    virada da semana. E o teste não depende de a máquina estar calma nem de o relógio de parede não recuar: compare instantes
    do mesmo relógio (o do banco, ou `performance.now()` no mesmo processo), dê folga entre processos, espere pelo sinal (a
    resposta, a linha no banco) e não por tempo, e escolha "o último" pela ordem de criação, não por `expiraEm` nem
    `Date.now()`. Na F2c foram 11 correções de teste que caía com a máquina carregada ou o relógio recuando. Na X6: o cliente
   com corte curto (os 100 ms do limite, que manda a primeira chamada ao seguro em memória) e o `statement_timeout` de 2 s,
   que a esteira carregada passa: o teste não conta com a chamada caber no corte; duas marcas de `clock_timestamp()` no mesmo
   milissegundo; o dia calculado em três relógios (o banco na semeadura, a tela, o teste) na virada da meia-noite de SP:
   calcule o esperado a partir do que o banco gravou. O sorteio de produção (`sorteadorDeProducao`, o rodízio das versões)
   não decide o caso: injete o sorteio, ou ache o aluno pelo dado (a folha, a versão) e não pelo nome, e rode o caso novo
   cinco vezes antes da rodada (a 4.0 da F6d caía 1 vez em 3). Duas linhas com `now()` em `insert` seguidos podem ter o
   mesmo milissegundo: separe as datas por construção (9.0).
11. **O teste de isolamento quebraria sem a cláusula de escopo do repository, e cada linha da tabela de testes tem o caso na
    coluna "Caso", um para cada coisa que a linha diz?** Remova mentalmente a cláusula e pergunte se algo ficaria vermelho.
    Repository que filtra por escola e por ano: o ano de cada escola já separa, e a escola tirada fica verde se o caso usa
    o ano da A. No caso de isolamento, todo id que o repository recebe é da B (o ano, a turma), lido no contexto da A, como
    `apps/api/test/calendario.int.test.ts:152`.
    "Fecha e volta", "em endereço, cabeçalho ou corpo" são dois ou três casos, ou asserções que o nome do caso diz: na X4, a
    1.0, a 2.0, a 5.0, a 8.0, a 9.0 e a 10.0 reprovaram por linha sem caso ou com metade.
    E cada citação se confere abrindo o caso: o caso da coluna "Caso" faz o que a linha diz (o `seriousViolations`, a
    medida do botão que a linha nomeia), o teste do bloco olha o que a mutação muda, e o motivo de "Sem bloco" nomeia o
    bloco que fica vermelho sem aquele termo. Na F6, a 5.0, a 10.0 e a 11.0 reprovaram por citação que não provava.
12. **Onde o plano atende cada item de "O que verificar" dos guardiões marcados (`.claude/agents/<nome>.md`), e o que o
    `achados/indice.md` já diz?** Se `tasks/prd-<funcionalidade>/achados/indice.md` existe, leia: é uma linha por rodada com
    o que os revisores já exigiram. Abra o bloco inteiro (`achados/<N>_task.md`) só das linhas que tocam o que você vai
    mexer; o corpo todo passa de 600 KB por funcionalidade e não cabe na janela.
13. **A medida que sustenta um número da spec roda no pior caso, fica no repositório e não se troca sem dono?** O número
    que justifica um desvio (o PDF na requisição), uma taxa ou um tempo de RF se mede com o pior caso que o produto aceita
    (20 questões, a turma de 45, a foto inteira de 12 Mpx), com as constantes finais, por um caso, um script em `tools/` ou
    um teste que outra pessoa repete; o que fica em `.processo/` ou no scratchpad não é medida. A medida que o "Contexto
    necessário" pede não vira outra medida por divergência de quem implementa: é `DIVERGÊNCIA`, e o Arquiteto move a
    obrigação com dono. Na F6b, a 4.0, a 17.0, a 19.0 e o M7 da validação.

## Fora do escopo desta tarefa

O que pertence a outra tarefa e não deve ser implementado aqui. Se a sua mudança obriga outra tarefa a fazer algo, a linha
vai também no "Contexto necessário" do `N_task.md` dela, como a 5.0 da F6 fez para a 6.0 e a 11.0; só aqui, quem implementa
a outra não fica sabendo (a 4.0 da F6, e o embaralhamento que a 12.0 não leu).

## Divergências resolvidas nesta tarefa

Preenchida por quem implementa (`executar-task`, passo 2). Uma linha por decisão que se afasta da
Tech Spec, do `cenarios.md` ou da subtarefa. A coluna "Onde está na spec" é preenchida **antes dos
revisores**: divergência sem ela está só na tarefa, e o `revisor-geral` reprova (foram quatro
reprovações na A1). Sem nenhuma, escreva "nenhuma".

| Divergência | Motivo | Onde está na spec (`techspec.md` §, id do `cenarios.md`, documento da seção 11) |
|---|---|---|

## Mutações

Preenchida por quem implementa (`executar-task`, passo 2): um bloco por cláusula que o diff
acrescenta, inclusive as que a tabela de testes não cita e as cópias da mesma regra em outro arquivo.
O portão da tarefa aplica cada bloco, roda o teste citado e exige vermelho. Linha com `-` sai, com
`+` entra, com espaço é contexto. Cláusula que só vale no celular leva a linha `projeto: celular` depois de
`teste:` (só em teste de e2e; sem ela o caso roda no `chromebook`). Sem cláusula nova, escreva "nenhuma".

```mutacao
arquivo: [caminho do arquivo que tem a cláusula]
teste: [caminho do teste] › [nome do caso]
  [linha de contexto, que fica]
- [a cláusula que sai]
```

## Recomendações sem aplicar

Recomendação de revisor que não foi aplicada, com destino: `TODO.md`, a tarefa que toca o arquivo,
ou recusada com o motivo. Destino `TODO.md` é a linha já escrita no `TODO.md`, no commit da tarefa, e
não promessa. "Anularia as aprovações" não é motivo (`executar-task`, passo 5). Sem nenhuma, escreva
"nenhuma".

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|

<!-- A seção "Revisões" é criada no fim deste arquivo pelo hook tools/processo/revisoes.ts,
     quando o primeiro revisor termina, e o que os revisores exigem vai para
     achados/<este arquivo>, resumido em achados/indice.md. Não escreva nenhum dos três à mão
     e não acrescente seção depois de "Revisões". -->

