# Achados das revisões — `tasks/correcoes/2026-12-04-varredura-sobra-na-develop.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## infra-guardian · 1ª rodada · APROVADO · 2026-12-04 11:37:05 · `tasks/correcoes/2026-12-04-varredura-sobra-na-develop.md`

VEREDITO: APROVADO

Caminho quente tocado: nenhum. A mudança fica toda em `apps/api/src/ia/execucao-interrompida.int.test.ts`, sem código de produção, sem migration e sem rota nova.

Rate limit: não se aplica, nenhum limite foi tocado.

Fila e prioridade: ok. A varredura, a fila e as prioridades continuam como estavam. O teste só muda como confere que a varredura terminou.

Concorrência: protegida. A corrida estava no próprio teste: o `esvaziarAsSobras` contava as sobras duas vezes, e o relógio do banco andava entre as duas contagens. Agora o `expect` julga a mesma contagem que encerra o laço. A varredura em si não mudou.

Índice e paginação: ok, nenhuma query nova em tabela de produção. `sobrasParaVarrer` é uma cópia, só de teste, das condições do repository.

Degradação de IA: não se aplica. O arquivo roda com o adaptador falso e nenhum caso chama provedor pago.

Migration: não se aplica.

Métrica e alerta: ok, nenhum código novo no caminho quente.

Bloqueantes: nenhum.

Recomendações:
- `apps/api/src/ia/execucao-interrompida.int.test.ts:471` e `:486`: o `apagar(quase)` só roda se as asserções anteriores passarem. Se uma delas falhar, a `rodando` de 299 s fica no banco, vence o limiar e reprova também os casos seguintes, como falsa falha em cascata. Pôr a limpeza num `try/finally` ou num `onTestFinished` garante que ela rode sempre.
- `apps/api/src/ia/execucao-interrompida.int.test.ts:529-547`: o caso novo depende de o contador devolver 0 alguma vez dentro das 20 voltas. Se as sobras de outros arquivos passarem desse teto, o caso falha pelo `expect(sobras).toBe(0)` do auxiliar, antes de `expect(venceu).toBe(true)`. A mensagem continua apontando a causa certa, então só fica registrado.

## conformidade-reviewer · 1ª rodada · APROVADO · 2026-12-04 11:37:07 · `tasks/correcoes/2026-12-04-varredura-sobra-na-develop.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum. A tarefa não muda código de produção. O diff altera só `apps/api/src/ia/execucao-interrompida.int.test.ts` e cria a ficha `tasks/correcoes/2026-12-04-varredura-sobra-na-develop.md`. Nenhum caminho que grava `Nota` foi tocado. Todos com autor humano? sim, nada mudou nesse ponto.
Decisão autônoma sobre aluno: ausente
Aprovação registrada: ok. Nenhum fluxo que leva saída de IA ao aluno foi alterado.
Supervisão do tutor: ok. A varredura de `execucao_agente` encerra execuções interrompidas, e o teste só exercita essa varredura. Nada muda no que o professor vê do tutor.
Autonomia declarada e visível: sim. Governança e níveis dos agentes não foram tocados.
Bloqueantes: nenhum

Recomendações:
- O `apagar` novo (linha 109 do teste) faz `delete` físico em `execucao_agente`. No banco de teste isso é aceitável. Mas a execução é o rastro de "o que a IA gerou" (item 6), então vale um comentário dizendo que o atalho existe só no teste e que, em produção, a execução nunca é apagada fora do expurgo por retenção. Assim ninguém copia o padrão para código de produção.
- O caso novo ("a conta das sobras...") termina com a execução `vence` em `falhou`. Ela não vira sobra, então não afeta os casos seguintes. Se quiser deixar a arrumação igual à dos dois casos de 299 s, dá para apagar `vence` no fim também. É só consistência, não bloqueia.

Itens 7, 8 (D46/D55) e 9 (D45/D64) não se aplicam: o diff não tem campo, tela, prompt, métrica de professor nem inferência sobre o aluno. O `docs/regulacao.md` não foi alterado.

## privacy-guardian · 1ª rodada · APROVADO · 2026-12-04 11:37:08 · `tasks/correcoes/2026-12-04-varredura-sobra-na-develop.md`

VEREDITO: APROVADO

Campos pessoais tocados: nenhum. A tarefa só mexe no teste `apps/api/src/ia/execucao-interrompida.int.test.ts`. O código de produção, as migrations e o schema ficam como estavam. O caso novo grava `execucao_agente` com o mesmo `semear` de antes. A `entrada` guarda só `{ tarefa }`, e escola e pessoas saem da bancada sintética (`montarEscolaComTurma`, `bancada.sessao`).

Fora da tabela de dados do docs/lgpd.md: nada, porque não há campo novo.

Autorização por objeto: não se aplica, porque a tarefa não cria nem altera rota, DTO ou repository.

Logs: limpos. O diff não acrescenta log, e o arquivo não tem `console` nem `logger`. A mensagem do `expect` traz só a contagem de voltas.

Auditoria: não se aplica. A tarefa não tem ação de produto que a regra 20 mande auditar. O `apagar` é limpeza de teste com `delete` direto, na mesma linha dos `insert` e `update` à mão do arquivo. Ele apaga só a `rodando` de 299 s do próprio caso. Logo antes, o caso confere que ela não tem linha (`expect(await linhasDe(quase)).toEqual([])`), então o `delete` não deixa nada órfão.

Envio externo: nenhum. O arquivo usa o adaptador falso, e a `ExecucaoAgente` só é gravada para testar a varredura.

Seed/fixture: sintético.

Bloqueantes: nenhum.

Recomendações:
- O `apagar` fica sem teste que prove a limpeza, e o registro da tarefa já diz isso. Se outro caso voltar a deixar uma `rodando` perto do limiar, o mesmo problema reaparece. Vale um comentário no `semear` avisando que toda `rodando` com `haSegundos` entre 1 e 300 que fica de pé até o fim do caso precisa ser apagada.

Pergunta de fechamento: a tarefa não muda o que o sistema guarda sobre o aluno nem para onde o envia. O arquivo do titular e o registro em `ExecucaoAgente` continuam respondendo como antes.

## revisor-geral · 1ª rodada · APROVADO · 2026-12-04 11:37:16 · `tasks/correcoes/2026-12-04-varredura-sobra-na-develop.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok. A correção mexe só em teste, então não toca a arquitetura; o documento declara "nenhum código de produção", e o diff confirma.
Portão local: carimbo válido (typecheck, lint, segredo, dependências, unidade e alvo)
Bloqueantes: nenhum

Recomendações:
- Em `apps/api/src/ia/execucao-interrompida.int.test.ts:109`, o `apagar` usa `void (await sql(...))` para devolver `Promise<void>`. Uma `async function` com o `await` solto lê de um jeito mais simples e combina com o `semear` e o `envelhecer`, logo acima.
- Nos casos de limiar, linhas 471 e 486, o `apagar(quase)` só roda se os `expect` anteriores passarem. Se um deles falhar, a `rodando` de 299 s fica no banco e reaparece como segunda falha nos casos seguintes. Um `try/finally` ou um `onTestFinished` faria a limpeza sem depender de o caso passar. Isso não muda o veredito, porque o caso já estaria vermelho.
- `sobrasParaVarrer` (linha 122) continua sendo uma cópia em SQL das condições de `ExecucaoRepository`, e o próprio comentário avisa que precisa mudar junto com elas. Isso já era assim antes; registro só para a retro, porque este é o segundo conserto nesse auxiliar.

Conferi também os dois blocos de mutação do documento:
- **Primeiro bloco:** voltar o `expect` para `await contar()` faz o caso novo ler 1 na segunda chamada do `contarEVencer` e reprovar.
- **Segundo bloco:** tirar o `sobras = await contar()` de dentro do laço faz "a conta do laço, `pendente`" (linha 508) reprovar, porque o caso garante sobra maior que zero antes de chamar o auxiliar. Sem a atualização, o laço gasta as 20 voltas e o `expect` falha.

As duas `rodando` de 299 s (linhas 463 e 479) eram as únicas do arquivo à beira do limiar, e as duas agora são apagadas.

## test-engineer · 1ª rodada · APROVADO · 2026-12-04 11:38:10 · `tasks/correcoes/2026-12-04-varredura-sobra-na-develop.md`

VEREDITO: APROVADO

Cenários exigidos:
- Caminho feliz: com sobras no banco, `esvaziarAsSobras` passa a varredura até a leitura dar zero.
- Borda 1, a que a esteira viu: uma `rodando` vence o limiar de 300 s logo depois da leitura que deu zero. Quem esvaziou não pode ser reprovado.
- Borda 2: cada volta precisa atualizar a leitura que o laço e o `expect` julgam. Sem isso, o laço roda as 20 voltas com a sobra de pé, ou para com um número antigo.
- Borda 3: as `rodando` de 299 s não podem continuar no banco depois do caso que as semeia.
- Permissão, isolamento e concorrência: não se aplicam. A mudança é só no teste, nenhum código de produção muda e nenhum dado de escola passa a ser exposto. A conta do auxiliar ser global é uma premissa já documentada (`fileParallelism: false`).

Cobertos:
- **Borda 1:** coberta pelo caso novo "a conta das sobras, a `rodando` que vence o limiar depois da leitura que deu zero não reprova quem esvaziou" (`apps/api/src/ia/execucao-interrompida.int.test.ts:529`). O leitor injetado envelhece a execução para 301 s logo depois da primeira leitura que dá zero.
  - Com o primeiro bloco de mutação, o `expect` volta a ler de novo, recebe 1 e fica vermelho pela própria cláusula (`expected 1 to be +0`). Conferi linha a linha que o texto do bloco bate com a linha 156 e que o nome do teste é o mesmo.
  - O caso também prova que o leitor foi de fato usado (`expect(venceu).toBe(true)`).
  - E prova que a execução é uma sobra de verdade: a passada seguinte a deixa em `falhou`. Se o auxiliar ignorasse o parâmetro, o caso também ficaria vermelho.
- **Borda 2:** coberta pelo segundo bloco, que tira `sobras = await contar()`. O caso "a conta do laço, `pendente`" (linha 508) confirma antes, pelo banco, que as sobras são mais que zero (linha 519). Sem a atualização, as 20 voltas terminam com a leitura antiga acima de zero e o `expect` fica vermelho pela cláusula certa. O nome do teste no bloco bate com o da linha 508.
- **Borda 3:** coberta pelo `apagar(quase)` nas linhas 471 e 486. O documento explica por que não há bloco de mutação: o efeito depende do instante e não existe ordem determinística que o prove. Como é limpeza, sem condição nem código de produção, a justificativa é aceitável.
- Rodei o arquivo uma vez sozinho: 40 de 40 verdes, em 13,5 s no total.
- Não há `.skip`, teste comentado, mock de coisa nossa nem chamada a provedor pago. O arquivo usa o adaptador falso e o destino `provedor-de-teste`.

Bloqueantes: nenhum.

Recomendações:
1. O "Teste que reproduz" no documento diz "Vermelho antes da correção, com a mensagem da esteira". Isso não vale para o código antigo tal como estava. A função antiga ignora o segundo argumento, então o caso novo cairia em `expect(venceu).toBe(true)` com `expected false to be true`, e não com `expected 1 to be +0`. A mensagem da esteira só aparece com o primeiro bloco de mutação, que é o formato antigo já com o leitor injetado. Vale reescrever a frase para dizer isso.
2. O `apagar(quase)` fica depois das asserções (linhas 471 e 486). Se uma delas falhar, a `rodando` de 299 s fica no banco e pode reprovar casos seguintes por outro motivo. Num `try/finally`, ou num `onTestFinished`, a limpeza roda sempre e o vermelho seguinte não confunde a investigação.
3. Ainda há uma exposição da mesma família, que vem de antes desta correção: "o log" exige `varrer()` devolvendo 0 (linha 815). Uma `rodando` deixada por outro arquivo de integração, rodado menos de 300 s antes, pode vencer exatamente entre as linhas 801 e 815. As de 20 s deste próprio arquivo não chegam a vencer, porque o arquivo leva cerca de 8 s de teste. O risco é baixo. Fica para a retro ver se "o log" deveria julgar a execução do próprio caso, como a linha 524 já faz, em vez do total global.

## revisor-geral · 2ª rodada · APROVADO · 2026-12-04 11:52:13 · `tasks/correcoes/2026-12-04-varredura-sobra-na-develop.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok. É uma correção só de teste, sem seção de techspec. Os itens 3 e 4 da ordem r1 divergiam do código e foram resolvidos pela triagem do Arquiteto em `.processo/ordens/triagem-2026-12-04-varredura-sobra-na-develop.md`. A resolução está registrada na seção "Divergências" do documento da tarefa. O texto aplicado no comentário do `apagar` é o da triagem. Ele confere com o código: o delete de `agendamento-da-classificacao.repository.ts:285` existe, e o expurgo anonimiza `execucao_agente` em vez de apagar (`expurgo-da-escola.repository.ts:21,49`).
Portão local: carimbo válido (typecheck, lint, segredo, dependências, unidade, alvo)
Bloqueantes: nenhum

Os cinco itens da ordem r1 foram aplicados:
1. A limpeza da `rodando` de 299 s agora roda pelo `onTestFinished`, que o projeto já usa em outros nove arquivos de teste (linhas 473 e 489).
2. O `apagar` virou `async function`, com o `await` solto (linha 116).
3. O comentário do `apagar` diz que o atalho é só de teste (linhas 111-115).
4. O comentário do `semear` avisa sobre a `rodando` deixada perto do limiar (linhas 89-92).
5. A frase do "Teste que reproduz" foi corrigida no documento da tarefa.

Os dois blocos de "Mutações" ainda casam com o código, nas linhas 163 e 165.

Recomendações:
- Em `apps/api/src/ia/execucao-interrompida.int.test.ts:113-114`, o comentário do `apagar` quebra a linha no meio da frase ("perdeu a corrida no" / "agendamento"). Vale quebrar a linha entre frases, como o resto do bloco.

## test-engineer · 2ª rodada · APROVADO · 2026-12-04 11:52:30 · `tasks/correcoes/2026-12-04-varredura-sobra-na-develop.md`

VEREDITO: APROVADO

Cenários exigidos: os mesmos da rodada 1. O primeiro é o caso que reproduz a falha da esteira: a `rodando` vence o limiar depois da leitura que deu zero, e quem esvaziou as sobras não é reprovado. O segundo é o laço `pendente`, em que o que passa do teto de uma volta fica para a seguinte. O terceiro é a limpeza da `rodando` de 299 s, para ela não virar sobra no meio de um caso seguinte. Não há permissão nem isolamento novos, porque a correção só mexe em teste, sem código de produção.

Cobertos: auditei só o que mudou desde a rodada 1 (`.processo/ordens/diff-2026-12-04-varredura-r2.diff`). A árvore de `apps/api` não mudou desde o `13ff02ff`.
- Em `apps/api/src/ia/execucao-interrompida.int.test.ts:473` e `:489`, o `apagar(quase)` saiu do fim do caso e foi para `onTestFinished(() => apagar(quase))`. Agora ele roda também quando uma asserção cai. Antes, um caso que caísse deixava a `rodando` de 299 s de pé, e ela podia reprovar "o log" ou o `beforeEach` dos casos seguintes. O `onTestFinished` existe no vitest 5.0.0 do repositório e espera a promessa. Ele roda depois do `afterEach`, mas apagar uma linha que o `limpar` já levou é inofensivo.
- Procurei todo `semear` com `haSegundos` entre 1 e 300 que fica de pé no arquivo. Só os dois casos de 299 s ficam perto do limiar. Os de 20 s e 5 s vencem muito além do tempo do arquivo, e o `limpar` os leva. Isso confere com o item 4 da seção "Divergências".
- Os comentários novos de `semear` e `apagar` (linhas 90-92 e 112-118) estão certos. A produção não apaga a execução, e o expurgo a anonimiza. O único delete fica no agendamento da classificação.
- A troca de `apagar` de arrow para `function` não muda o comportamento.
- No documento da tarefa, a seção "Teste que reproduz" agora explica qual vermelho a mensagem da esteira representa. É o primeiro bloco de mutação, com o leitor injetado e ainda com as duas leituras. Com o código antigo como estava, a falha seria `expected false to be true`. As duas afirmações batem com o desenho do teste.
- Os dois blocos de mutação são os mesmos da rodada 1. O diff não traz cláusula nova sem bloco, e a limpeza continua sem bloco, com o motivo escrito.
- Rodei `npx vitest run apps/api/src/ia/execucao-interrompida.int.test.ts` uma vez: 40 de 40 verdes.
- Não achei `.skip`, teste comentado nem mock que esconda a regra. O adaptador é falso.

Bloqueantes: nenhum.

Recomendações: nenhuma nova.

Arquivos relevantes:
- `apps/api/src/ia/execucao-interrompida.int.test.ts`
- `tasks/correcoes/2026-12-04-varredura-sobra-na-develop.md`
