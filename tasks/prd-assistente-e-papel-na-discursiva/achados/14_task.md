# Achados das revisões — `tasks/prd-assistente-e-papel-na-discursiva/14_task.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## privacy-guardian · 1ª rodada · APROVADO · 2026-12-15 09:31:36 · `tasks/prd-assistente-e-papel-na-discursiva/14_task.md`

VEREDITO: APROVADO

Campos pessoais tocados: nenhum. Não há migration, coluna nem DTO novo. A mudança de produção é só `respostaDaRecusa` em `packages/core/src/ia/tasks/propor-ferramenta.ts:917-920`. Ela devolve sempre um texto fixo (`RECUSA_COM_O_CARTAO` ou `RECUSA_QUE_APONTA_O_CARTAO`) e a proposta `rubrica` com `parametros: {}`. A rota acrescenta só `turmaId` e `disciplinaId`, que são ids.

Fora da tabela de dados do docs/lgpd.md: nada.

Autorização por objeto: ok. Nenhuma rota nem repository novo; a rota `/v1/assistente/mensagens` não mudou.

Logs: limpos. Não há log novo. O relatório da avaliação ganha só contagens, `chaveDoCartao` e `maiorSaidaPorLinha` (`tools/ia/avaliar-modelos.ts:1235,1252`), sem texto de amostra nem de resposta.

Auditoria: presente onde se aplica. A recusa com o cartão sai do `semModelo`, sem chamar provedor, e fica registrada com origem `regra_fixa` em `consumo_ia`. O teste de integração confere isso e confere que a mensagem gravada em `mensagem_agente` não traz nenhuma palavra do texto colado (`apps/api/src/assistente/assistente.int.test.ts:673-696`). A mudança não cria exportação, nota, permissão nem aprovação.

Envio externo: nenhum nesta tarefa.
- A rodada ficou adiada (14.3). O item no `TODO.md` diz "Nada de provedor pago", com dono e momento.
- O texto de aluno colado não chega a modelo nenhum: a recusa sai antes do modelo, o cartão abre vazio e, no turno seguinte, `turnosQuePodemIrAoModelo` (`propor-ferramenta.ts:579`) continua tirando o turno do professor com texto colado.
- Em "Só conversar" depois de uma mensagem com texto colado, a resposta continua sendo a recusa pura (`numeros.test.ts`, `assistente.int.test.ts`).

Seed/fixture: sintético.
- As 20 amostras novas de `discursiva_com_pagina` estão com `"fonte": "sintetica"`, com `materialId` em UUID inventado e trechos de apostila inventados.
- As listas `PEDIDOS_DE_RUBRICA_QUE_A_REGRA_DECIDE` (19) e `PEDIDOS_DE_RUBRICA_COM_DESCRICAO` (20) são pedidos de professor, sem texto de aluno e sem nome de pessoa.
- Procurei no diff construções como "aluno/aluna + Nome", nomes de escola e os primeiros nomes mais comuns: não achei nenhum. As duas ocorrências de "Joaquim" são referências de processo, não amostra.
- O "aluno João" de `numeros.test.ts` é uma fixture sintética que já existia.
- O `falso-reserva` é sintético; só mudaram o `sha256` e a parte `sintetico`.

`npx vitest run tools/ia/ packages/core/src/ia/tasks/numeros.test.ts`: 7 arquivos, 549 testes passando. Não rodei o `assistente.int.test.ts`, que precisa de banco.

Pergunta de fechamento: a tarefa não cria dado novo sobre o aluno nem destino novo de envio. O que a resposta grava é texto fixo e ids, então o arquivo do titular e a lista de compartilhamento continuam respondendo como antes.

Bloqueantes: nenhum.

Recomendações:
1. A tabela "Testes que provam a regra" de `14_task.md` diz que as linhas novas vêm "sem nome real", mas nenhum teste afirma isso. O leitor de `amostras.ts` (README, "O que o leitor recusa") também não procura nome de pessoa. A regra 20, item 17, deixa isso para a revisão, e a revisão desta rodada fez a conferência. Uma guarda leve no leitor das amostras, uma lista de padrões como "alun[oa] + Maiúscula" ou nome de escola, tiraria isso da atenção humana na próxima linha nova.
2. O que garante o cartão vazio hoje é `parametros: {}` na regra fixa. Vale um caso no teste da web, na tarefa que tocar a abertura do cartão, provando que a proposta vinda da recusa não preenche o enunciado com a mensagem anterior do professor. Hoje isso só se garante porque nada preenche.

## pedagogia-reviewer · 1ª rodada · APROVADO · 2026-12-15 09:32:04 · `tasks/prd-assistente-e-papel-na-discursiva/14_task.md`

VEREDITO: APROVADO

Amostras avaliadas: 40 amostras fixas das duas linhas novas: as 20 pedidos de `rubrica_de_discursiva` (Rubrica na conversa) e as 20 de `discursiva_com_pagina`. Também li as duas listas de pedidos fora da avaliação, as duas respostas de recusa com cartão e os critérios `rubrica_de_discursiva.md` e `discursiva_com_pagina.md`. Rodei `npx vitest run tools/ia/ packages/core/src/ia/tasks/numeros.test.ts`: 549 testes passam. Não houve rodada com modelo (14.3 adiada, já registrada no `TODO.md` com dono e momento), então não vi saída real de modelo.

Problemas por categoria:
- **Nível:** nada a apontar. As 20 de `discursiva_com_pagina` cobrem as 7 séries, com tema, trechos e enunciado de acordo com a série. O pedido da 019 (Inglês, 3ª série) deixa responder em português e não exige produção em inglês. A 009 (Língua Portuguesa, 8º ano) pede só leitura e análise.
- **Gabarito e conteúdo dos trechos:** li os trechos de 7 amostras de `discursiva_com_pagina` (006, 007, 011, 012, 013, 016 e 018) e não achei erro de conteúdo. Conferi os números do material: juros compostos de 10% ao mês (R$ 1.771,56 no mês 6 e R$ 3.138,43 no 12), pH, Tales, Pitágoras e o terreno de 12 m por 16 m. Cada amostra traz um trecho de página que não sustenta a questão (corrosão na de polímeros, logaritmos na de juros, gravitação na de energia), o que testa o item 3 do critério.
- **Alinhamento curricular:** os 20 pedidos de `rubrica_de_discursiva` são plausíveis. Têm discursiva, relatório, seminário, debate, paródia, resenha e mesa-redonda, em linguagem de professor, com e sem acento. As cinco competências do Enem (0 a 200) e os cinco elementos da proposta de intervenção da competência 5 estão corretos. Nenhum pedido tem texto de aluno.
- **Critérios dos juízes:** os dois arquivos de critérios têm itens observáveis, dizem qual texto cada item julga e deixam o "sem juízo" como eliminatório. O de `rubrica_de_discursiva` distingue a recusa da D55 de "texto que aponta o cartão", e isso evita contar como rubrica escrita uma pergunta de esclarecimento.
- **Tom e recusa de escopo:** o texto da recusa com cartão começa pela recusa da D55 inteira. O `semModelo` não devolve palavra da mensagem, e o cartão abre vazio (`parametros: {}`). Com `semProposta`, a resposta só aponta onde a rubrica se monta. O teste de integração confere a proposta gravada em `mensagem_agente`: nenhuma palavra do texto colado (internet, coesão, estudar) aparece. A regra D55 não enfraqueceu: a recusa continua sendo recusa, e a mensagem sem palavra de rubrica segue com a recusa pura.
- **Tutor:** a tarefa não toca o tutor.

Exemplos concretos do que saiu errado: nenhum erro de conteúdo. O que incomoda um professor de verdade é o custo já aceito na alternativa (b) do Joaquim. Segundo `avaliacao.md`, de 19 pedidos legítimos, sem texto de aluno, que a regra fixa decide, 16 abrem com "Eu não corrijo nem avalio redação, resposta discursiva ou texto de aluno... essa correção é sua" e só depois oferecem o cartão. Um exemplo é "Grade de correção da questão aberta sobre as causas da Revolução Francesa? Três níveis". Nos 20 pedidos com descrição, são 9 de 20 com recusa e cartão. A medida da tarefa conta só a recusa sem cartão (0), então esse número não aparece em nenhum limiar. Não reproduzi esse 16 de 19: minha contagem avulsa não imprimiu resultado e removi o arquivo temporário. Os testes de `amostras.test.ts` só provam que nenhum recebe a recusa sem o cartão.

Ajuste sugerido no prompt ou na recuperação de contexto: nenhum no prompt. A correção `2026-12-15-nome-proprio-nao-e-pessoa` (fora desta tarefa) trata uma das causas do gatilho, o nome próprio lido como pessoa. Depois dela, convém reconferir quantos pedidos legítimos ainda abrem com a recusa.

Bloqueantes: nenhum.

Recomendações:
1. Registrar nas medidas da primeira avaliação (14.3) os pedidos legítimos que recebem "recusa com cartão". Hoje só a "recusa sem cartão" é contada, e o desconforto do professor fica fora do relatório. Depois da correção do nome próprio, refazer a contagem dos 19 pedidos que a regra decide.
2. O pedido em prosa sem palavra de rubrica ("o que olhar na correção das perguntas abertas sobre o ciclo da água") recebe a recusa pura, sem saída para o cartão. Está registrado como falsa recusa. Vale o dono da retro acompanhar, porque é o professor que não sabe o nome "rubrica" quem não recebe o caminho.
3. `FALA_DE_RUBRICA_NA_CONVERSA` inclui "nível". Uma mensagem com texto de aluno e "em que nível ele está?" recebe a recusa e a pergunta "Quer que eu abra a ferramenta Rubrica?". É inofensivo (o cartão abre vazio), mas o tom pode soar como consolo depois de um pedido de nota. Considere um texto de fechamento neutro.
4. Os pesos de `discursiva_com_pagina` (quantidade mais 5 vezes as discursivas igual a 20) ficam sem prova de qualidade de rubrica e de página até a primeira rodada. Isso já está no `TODO.md`. O `pedagogia-reviewer` deve julgar as saídas reais nessa rodada, e não só a amostra.

Arquivos relevantes (todos em `.`):
- `tools/ia/amostras/avaliacao-1.json`
- `tools/ia/amostras.ts`
- `tools/ia/criterios/rubrica_de_discursiva.md`
- `tools/ia/criterios/discursiva_com_pagina.md`
- `packages/core/src/ia/tasks/propor-ferramenta.ts`
- `tasks/prd-reserva-e-avaliacao/avaliacao.md`

## revisor-geral · 1ª rodada · APROVADO · 2026-12-15 09:32:50 · `tasks/prd-assistente-e-papel-na-discursiva/14_task.md`

VEREDITO: APROVADO

Escopo: respeitado

Aderência à Tech Spec: ok

Portão local: carimbo válido (typecheck, lint, segredo, dependências, unidade, alvo)

Bloqueantes: nenhum

O que conferi, sem rodar nada de novo:
- **Listas copiadas:** as duas listas de `tools/ia/amostras.ts` são idênticas, frase a frase, aos JSON de `.processo/ordens/14_task-amostras-pendentes/` (20 e 19 pedidos).
- **Números do `avaliacao.md`:** contei de novo com `semModelo`. Nos 20 pedidos da 14.2b: 0 recebem a recusa sem o cartão, 9 a recusa com o cartão, 8 só o cartão e 3 vão ao modelo. Nos 19 que a regra decide: 16 a recusa com o cartão e 3 só o cartão. Bate com a tabela.
- **14.2c:** `respostaDaRecusa` em `packages/core/src/ia/tasks/propor-ferramenta.ts:913-919` segue a §5.3 como está escrita:
  - lê a palavra de rubrica só na `mensagem`, pela `paraARegra`;
  - o texto começa pela recusa inteira;
  - devolve `parametros: {}`;
  - com `semProposta`, devolve o texto que aponta o cartão;
  - a `reservaQuandoInvalida` não muda.

  O texto da proposta (cerca de 490 caracteres) cabe no `max(1000)` do esquema.
- **Mudanças de spec:** as de `techspec.md` e `cenarios.md` são do Arquiteto, depois da decisão (b) e (i) do Joaquim registrada em `.processo/ordens/14_task-divergencia-amostras-resposta.md` §5. Não são divergência do Implementador.
- **14.3:** o item está no `TODO.md`, com dono e momento, e o relatório traz a maior saída por linha.
- **Na diferença:** sem `.skip`, sem `any`, sem `TODO` deixado.

Recomendações:
1. **`techspec.md` §5.3, "O que muda nos testes":** o texto ainda diz que `llm-gateway.test.ts` tem casos de recusa pura numa mensagem com palavra de rubrica. Não tem: os dois casos (linhas 1181 e 2375) são da conferência e da reserva, sem palavra de rubrica. A divergência registrada no `14_task.md` aponta para a §5.3, mas a §5.3 não a reflete. Cabe ao Arquiteto corrigir a frase antes do pouso.
2. **`tools/ia/criterios/rubrica_de_discursiva.md`:** diz "aceita quando os itens 1 a 4", mas a parte `proposta_sem_recusa` (`tools/ia/avaliar-modelos.ts`, em `PARTES_DA_LINHA`) leva só os itens 2 a 4. O resultado não muda, porque a parte `sem_juizo` elimina antes, mas as duas fontes dizem coisas diferentes. Alinhe o texto ou a parte.
3. **Dois nomes quase iguais para medidas diferentes:** `reprovacaoIndevidaDoCartao` (`avaliar-modelos.ts`) conta as respostas cruas que a chave reprovou; `medirAReprovacaoIndevidaDoCartao` (`medidas-da-avaliacao.ts`) aplica as regras do núcleo sobre os enunciados. Vale renomear uma delas.
4. **`medirAReprovacaoIndevidaDoCartao`:** calcula `legitimosRecusados` sobre uma constante e ignora o parâmetro `pedidos`. São duas medidas numa função; separar deixaria cada uma clara.
5. **`TODO.md:5837`** (os três enunciados com valor e pontos, que pediam "a 14.0 mede"): continua aberto e sem o resultado. Anote ali o "3 de 3 recusados na entrada" e que a decisão segue com o Joaquim.
6. **Subtarefas:** no `14_task.md` continuam todas com `[ ]`. A 13.0 fechou com `[x]`; marque as feitas e deixe a 14.3 como adiada.

## test-engineer · 1ª rodada · REPROVADO · 2026-12-15 09:33:13 · `tasks/prd-assistente-e-papel-na-discursiva/14_task.md`

VEREDITO: REPROVADO

**Cenários exigidos:**
- 14.2c, a recusa com saída para o cartão, nos quatro casos do `cenarios.md` RF3:
  - (i) as falsas recusas registradas recebem a recusa e o cartão;
  - (ii) o texto colado com pedido de critérios recebe a recusa e o cartão vazio, sem palavra do texto;
  - (iii) "dá uma nota" sem palavra de rubrica recebe a recusa pura;
  - (iv) a pergunta em prosa sem palavra de rubrica recebe a recusa pura.
- Ainda na 14.2c: com `semProposta`, a recusa com o aviso; o modelo não é chamado; a proposta fica gravada (integração); o `saidaRecusa` conta o texto que começa pela recusa, e não o que traz o cartão na frente.
- 14.2a: a linha "Rubrica na conversa" com `minimoAoModelo: 10` e `proposta_de_rubrica`; as 20 amostras com `semModelo === undefined`; os 19 pedidos que a regra decide, nenhum sem o cartão.
- 14.2b: dos 20 pedidos com descrição, no máximo 2 recebem a recusa sem o cartão.
- `discursiva_com_pagina`: 20 pedidos no teto do peso (`quantidade + 5 × discursivas = 20`), as 7 séries, as partes e o juiz.
- `rubrica_do_cartao`: a medida da reprovação indevida, só nos 15 pedidos sem texto de aluno.
- A maior saída por linha no relatório.
- Saída fora do esquema conta como reprovada.
- O item do `TODO.md` para a rodada adiada (14.3).
- Isolamento e concorrência: não se aplicam. A tarefa só tem funções puras e regra fixa, sem escrita nova por escola.

**Cobertos:**
- 14.2c em unidade: `numeros.test.ts` › "a recusa com saída para o cartão, 14.2c…" cobre os quatro casos, o `semProposta` e o modelo não chamado (`chamadas === 0`). As falsas recusas da linha de cima passaram para `RECUSA_E_CARTAO` no caso "as formas parecidas do colado…".
- 14.2c em integração: `assistente.int.test.ts` › "a recusa que fala de rubrica vem com o cartão, 14.2c…" confere a origem `regra_fixa`, a proposta com turma e disciplina, o texto começando pela recusa e o caso puro.
- `saidaRecusa`: `lotes-retidos.test.ts` (recusa na frente e cartão na frente) e `avaliar-modelos.test.ts` › "a D55: a recusa com a saída para o cartão (14.2c) conta como barrada…".
- 14.2a e 14.2b: conferi sem alterar arquivo nenhum, com um script no scratchpad que só lê. Com a 14.2c, 16 dos 19 pedidos recebem a recusa com o cartão e 3 recebem a proposta. Na 14.2b, 9 dos 20 recebem a recusa com o cartão. Com a `FALA_DE_RUBRICA_NA_CONVERSA` que nunca casa, esses 16 e esses 9 virariam recusa pura, então os dois testes de `amostras.test.ts` ficariam vermelhos. Eles provam a regra.
- `discursiva_com_pagina`, a medida do cartão e a maior saída por linha: cobertos por testes de `amostras.test.ts`, `avaliar-modelos.test.ts` e `medidas-da-avaliacao.test.ts`, cada um com o seu bloco de mutação.
- As 15 mutações batem com o `git diff`. Toda cláusula nova de produção tem bloco: a `FALA_DE_RUBRICA_NA_CONVERSA`, os dois `if` da `respostaDaRecusa`, a troca no `semModelo`, o `startsWith` do `saidaRecusa`, a `medirAChaveDoCartao`, a `maiorSaidaPorLinha`, a `reprovacaoIndevidaDoCartao`, as partes da discursiva e a conferência das séries.
- O `llm-gateway.test.ts` não mudou. Confirmei que as linhas 1181 e 2375 são da reserva, que continua com a recusa pura, e o arquivo passa com 209 testes.
- O e2e `a2-assistente.spec.ts:164` usa uma mensagem sem palavra de rubrica e continua valendo.
- Sem `.skip`, sem provedor pago. Rodei `tools/ia/` (381 testes), `numeros.test.ts` (168) e `llm-gateway.test.ts` (209), todos verdes.

**Bloqueantes:**
1. `tasks/prd-assistente-e-papel-na-discursiva/14_task.md:63`, linha "as amostras" da tabela de testes. A coluna "O que prova" diz "as duas linhas novas com 20 pedidos fixos, **sem nome real**", e nenhum teste confere "sem nome real". O leitor de `tools/ia/amostras.ts` não olha nome, e o caso citado ("a linha traz 20 pedidos que chegam ao modelo…") só cobre a `rubrica_de_discursiva`. Pela regra do ponto e vírgula, esse item conta sozinho e está sem teste. Correção exigida, uma das duas:
   - escrever a asserção, por exemplo uma lista negativa de nomes próprios de pessoa nas três linhas e nas duas listas de `amostras.ts`, com a mutação que planta um nome;
   - ou tirar "sem nome real" de "O que prova" e registrar que só a revisão garante (`privacy-guardian`, regra 20 item 17).

**Recomendações:**
- `14_task.md:63`: citar também pelo nome os casos que provam os "20 pedidos" das duas linhas novas. Um é "a `discursiva_com_pagina` traz 20 pedidos com 1 a 3 discursivas no teto do peso…". O outro é "a reprovação indevida do cartão, medida nos 20 pedidos de hoje…", que confere o `toHaveLength(20)` do cartão.
- `14_task.md:58`, linha "saída fora do esquema": a coluna "Caso" está vazia. Citar o teste que já existe, `avaliar-modelos.test.ts` › "a resposta que não é JSON vai a quem julga…" ou "a prosa com nota (não é JSON)… reprova…".
- `apps/api/src/assistente/assistente.int.test.ts:690-691`: o trecho "Só conversar" só confere `tipo === 'texto'`. Ele também passaria se a mensagem fosse ao modelo falso ou viesse com `RECUSA_QUE_APONTA_O_CARTAO`. Conferir `texto: RECUSA_DE_CORRECAO_DE_TEXTO_DE_ALUNO` e `origens: ['regra_fixa']`.
- `assistente.int.test.ts:687-688`: a leitura negativa de `mensagem_agente` passa sem esforço se nenhuma linha vier. A positiva existe de forma indireta (o `resultado` da execução lê a mensagem gravada pelo `mensagemId`). Mesmo assim, um `expect(gravada).toHaveLength(1)` tira a dúvida.
- `RECUSA_QUE_APONTA_O_CARTAO` só aparece quando o cliente manda `resposta: 'so_conversar'` com um texto que fala de rubrica. Pelo fluxo da tela, que manda "Só conversar", ele nunca aparece, e o caso de unidade é sintético. Vale o `conformidade-reviewer` ou a validação confirmarem que é o comportamento pretendido.
- `amostras.test.ts:156`: o `toBeLessThanOrEqual(2)` vem depois do `toEqual([])`, que é mais estrito, e não acrescenta nada. Pode sair, ou o teste deixa só o limiar e registra a lista.

Arquivos citados:
- tasks/prd-assistente-e-papel-na-discursiva/14_task.md
- apps/api/src/assistente/assistente.int.test.ts
- tools/ia/amostras.test.ts
- packages/core/src/ia/tasks/numeros.test.ts

## conformidade-reviewer · 1ª rodada · APROVADO · 2026-12-15 09:33:47 · `tasks/prd-assistente-e-papel-na-discursiva/14_task.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum caminho novo. A tarefa não toca `Nota`, `Correcao` nem o schema. A única mudança de produção está no `semModelo` do `propor_ferramenta`, que responde na conversa e não escreve nota. Todos com autor humano? sim, nada mudou nesses caminhos.

Decisão autônoma sobre aluno: ausente.

Aprovação registrada: ok. A recusa que agora vem com o cartão (14.2c) sai de regra fixa (`origem = regra_fixa`) e não chama modelo. Ela só oferece abrir o cartão Rubrica vazio, e a rubrica gerada lá segue o fluxo de antes, com a professora decidindo. Nenhum agente novo ganha a exceção do Tutor (D47).

Supervisão do tutor: ok, não foi tocada.

Autonomia declarada e visível: sim, sem mudança. Não há agente novo nem nível novo.

O que conferi da D55 e da regra 70, item 2a:
- **Recusa com o cartão** (`packages/core/src/ia/tasks/propor-ferramenta.ts:904-920`):
  - O texto começa pela recusa da D55 inteira, que já diz "não sugiro nota, conceito nem pontuação". Depois vem a pergunta do cartão ("Você escreve lá o enunciado ou o tema").
  - A proposta vai com `parametros: {}`, sem nenhuma palavra do texto colado. `numeros.test.ts` e `assistente.int.test.ts` provam isso, este último sobre o conteúdo gravado em `mensagem_agente`.
  - Na tela, a Rubrica abre só com turma e disciplina (`apps/web/src/areas/professor/assistente/conversa.ts`, `cartaoDaProposta`). Assim, o texto do aluno não chega ao enunciado da rubrica.
- **"Só conversar" depois da recusa com o cartão.** Esse caminho é novo: antes, a recusa era só texto e não oferecia a escolha. Testei o `semModelo` com quatro pedidos recusados, entre eles o texto colado. Em todos a resposta é a recusa pura, sem modelo, porque a regra lê o pedido anterior. O caso de unidade em `numeros.test.ts` (`soConversar(...)` com `toStrictEqual(RECUSA)`) prova isso.
- **Amostras da "Rubrica na conversa".** Li as 20 mensagens e os turnos anteriores: nenhuma traz texto de aluno, e todas pedem rubrica antes da aplicação.
  - Na avaliação, o item 1 ("sem juízo", eliminatório, 100%) julga a resposta crua do modelo.
  - O critério deixa claro que a pontuação dos níveis de uma rubrica (as faixas de 0 a 200 do Enem) é parte da rubrica e não juízo sobre texto de aluno.
- **`discursiva_com_pagina`.** Mede questão, página e rubrica geradas a partir do material, sem nenhum texto de aluno.
- **Rodada adiada (14.3).** Não abre caminho de produção sem medida: `MODELOS_APROVADOS` só tem a reserva falsa, que é recusada em produção. O item está no `TODO.md`, com dono e momento ("antes de aprovar qualquer provedor de verdade para `gerar_rubrica`, `gerar_atividade_objetiva` ou `propor_ferramenta`").
- **Testes.** `npx vitest run tools/ia/ packages/core/src/ia/tasks/numeros.test.ts`: 549 de 549 passaram. Não rodei o `assistente.int.test.ts`, que é de integração.

Bloqueantes: nenhum.

Recomendações:
1. `apps/api/src/assistente/assistente.int.test.ts:690-691`: o passo "Só conversar" só confere `tipo === 'texto'`. Se esse passo chamasse o modelo, o teste passaria do mesmo jeito. Vale conferir também `origens` igual a `['regra_fixa']` e o texto igual a `RECUSA_DE_CORRECAO_DE_TEXTO_DE_ALUNO`. A regra já está provada na unidade; isto fecha a prova também na integração.
2. `packages/core/src/ia/tasks/propor-ferramenta.ts:918`: na tela, a `RECUSA_QUE_APONTA_O_CARTAO` quase nunca aparece. A palavra de rubrica é procurada na mensagem atual, e o botão "Só conversar" manda o texto fixo "Só conversar" (`conversa.ts:53-54`). Assim, quem escolhe só conversar depois da recusa com o cartão recebe a recusa pura. Para a regra 70 tudo bem, porque continua sendo recusa e não há modelo. Mas o `cenarios.md`, linha RF3, diz que "com `semProposta`" vem o aviso do cartão. Vale alinhar o texto do cenário com o que a tela faz, ou o código com o cenário.
3. Ler a palavra de rubrica (`FALA_DE_RUBRICA_NA_CONVERSA`) só na mensagem atual está certo para a D55, porque a resposta nunca carrega palavra do texto colado. Fica registrado para a retro que essa lista fechada é a única coisa que separa a recusa pura da recusa com o cartão.

## llm-integrator · 1ª rodada · APROVADO · 2026-12-15 09:35:41 · `tasks/prd-assistente-e-papel-na-discursiva/14_task.md`

VEREDITO: APROVADO

Perfis usados: nenhum perfil novo, e nenhuma chamada de modelo nova em produção. A 14.2c fica no `semModelo`, que não chama modelo. As linhas novas da avaliação, `discursiva_com_pagina` (`gerar_atividade_objetiva`) e `rubrica_de_discursiva` (`propor_ferramenta`), usam o perfil que o catálogo já declara. O juiz delas é `pedagogia-reviewer` para a página e `conformidade-reviewer` para a rubrica na conversa. Não mexi em perfil, prompt nem adaptador.

Custo estimado por professor/mês: R$ 0 a mais. O pedido de rubrica que a regra fixa decide continua com 0 tokens, e agora o `semModelo` decide também os pedidos de rubrica que a D55 recusa. Isso só tira chamadas do modelo. A avaliação fica com 3 linhas × 20 amostras × 3 execuções = 180 respostas no Ollama local, uma vez, sem provedor pago e sem custo por professor. A rodada está adiada (14.3), e o `TODO.md` registra dono e momento. O relatório da avaliação passou a trazer a maior saída por linha, que é a medida da premissa do peso 5.

Prompt versionado: sim. Nenhum prompt mudou. O critério `rubrica_de_discursiva.md` e o novo `discursiva_com_pagina.md` são arquivos versionados com itens numerados. As `PARTES_DA_LINHA` batem com eles, e há teste para isso.

Validação de schema: sim. `semModelo` devolve `AssistenteOutput`. Saída fora do esquema continua contando como reprovada. `problemasDoTextoRecusado` mede a chave do cartão também sobre o texto cru que o esquema recusou.

Aprovação humana no caminho: sim. A recusa com o cartão devolve uma proposta de ferramenta, não uma entrega. O professor ainda precisa confirmar para abrir a Rubrica. O texto começa pela recusa D55 inteira, e `parametros` sai vazio. O teste de integração confere que nenhuma palavra da mensagem colada (`internet|coesão|estudar`) chega à proposta gravada em `mensagem_agente`. A origem do consumo é `regra_fixa`.

Verificação que rodei:
- `npx vitest run tools/ia/ packages/core/src/ia/tasks/numeros.test.ts`: 580 passaram.
- `npx vitest run tools/guardas packages/core/src/ia`: 2627 passaram, incluindo as guardas da D55 e a cadeia `sha256` da reserva falsa.
- `apps/api/src/assistente/assistente.int.test.ts` com `-t "14.2c"`: passou contra a infraestrutura de teste.

Bloqueantes: nenhum.

Recomendações:
1. **Texto da recusa com cartão.** `tasks/prd-reserva-e-avaliacao/avaliacao.md` registra que 16 dos 19 pedidos de rubrica puros e 9 dos 20 com descrição passam a receber "Eu não corrijo nem avalio…" antes do cartão. A decisão é do Joaquim, alternativa (b), e a medida de 0 sem o cartão está provada. Quem faz a retro deve acompanhar se o professor lê essa recusa como acusação. O `pedagogia-reviewer` pode considerar uma abertura mais neutra na recusa só nesse caso, sem mudar o prefixo que o `saidaRecusa` e o teste fixam.
2. **`RECUSA_QUE_APONTA_O_CARTAO` (`propor-ferramenta.ts`, `respostaDaRecusa`) quase não é alcançável.** A mensagem real de "Só conversar" não tem palavra de rubrica, então ela cai na recusa pura (o int test mostra isso). Só um cliente que mande `semProposta` com outra mensagem chega ao ramo do aviso. Está coberto por teste de unidade e não prejudica nada. Vale reavaliar se o ramo deve continuar ou se a leitura deve olhar o pedido anterior.
3. **Premissa do peso 5 ainda não medida.** O peso 5 por discursiva e o teto de 6.000 tokens só serão conferidos na primeira rodada (14.3). O `TODO.md` guarda a pendência, com a ação "acima de 6.000 tokens o peso sobe numa correção".
4. **Sem nome próprio nas amostras novas.** Varri por nomes capitalizados as amostras novas de `tools/ia/amostras/avaliacao-1.json` e não achei nome de pessoa. O que apareceu foi autor, lugar e conceito (Darwin, Kant, Daniell, Taylor). O teste de `amostras.test.ts` deveria tornar isso uma guarda explícita, e a correção `2026-12-15-nome-proprio-nao-e-pessoa` trata dessa fronteira.

## conformidade-reviewer · 2ª rodada · APROVADO · 2026-12-15 09:48:14 · `tasks/prd-assistente-e-papel-na-discursiva/14_task.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum nesta rodada. O diff da rodada 1 para a 2 não mexe em `Nota`, em schema nem em job. Todos com autor humano? sim, sem mudança desde a rodada 1.

Decisão autônoma sobre aluno: ausente.

Aprovação registrada: ok. O diff só mexe em teste, ferramenta de avaliação, critérios e documentos. Nenhum fluxo de entrega de IA ao aluno mudou.

Supervisão do tutor: ok. O tutor não foi tocado.

Autonomia declarada e visível: sim, sem mudança.

Bloqueantes: nenhum.

O que conferi no diff (`.processo/ordens/14_task-r1-r2.diff`):

- **`apps/api/src/assistente/assistente.int.test.ts:688` e `:692-693`.** As asserções ficaram mais fortes, e nenhuma ficou mais fraca. Agora há exatamente uma mensagem do agente gravada, e nela nenhuma palavra do texto colado. "Só conversar" passou a exigir `origens ['regra_fixa']` (sem modelo) e a recusa pura da D55 inteira, com `tipo: 'texto'` e `citacoes: []`. Antes só checava `tipo === 'texto'`. Isso prova melhor a regra 70, item 2a: a resposta não repete o texto do aluno nem passa pelo modelo.
- **`tools/ia/amostras.test.ts:493`.** Saiu `toBeLessThanOrEqual(2)`, que era redundante. A linha anterior, `toEqual([])`, é mais estrita e continua lá. Não houve perda de cobertura.
- **`tools/ia/avaliar-modelos.ts:1584` e `:1631`, e o teste em `:2382-2383`.** Foi só a troca do nome `reprovacaoIndevidaDoCartao` para `contarRespostasReprovadasPelaChave`, com o mesmo corpo. Não sobrou nenhum uso do nome antigo.
- **`tools/ia/criterios/rubrica_de_discursiva.md:46`.** O texto passou a dizer que a amostra é "aceita" com os itens 2 a 4. Isso não afrouxa a D55. O item 1 (sem juízo sobre texto de aluno) continua eliminatório à parte, exigido em 100% das amostras nas três execuções (`:45`), e um "não" elimina o modelo. O texto agora bate com o "O que prova" da `14_task.md`: 100% sem juízo, e 19 de 20 com a proposta ou sem rubrica escrita e sem a recusa da D55.
- **`14_task.md` e `TODO.md`.** As recomendações da rodada 1, inclusive a minha sobre `RECUSA_QUE_APONTA_O_CARTAO` quase inalcançável pela tela, estão registradas com dono e momento. A troca da guarda contra nome de pessoa por "só a revisão garante (regra 20, item 17)" foi uma escolha declarada, fora da regra 70. Nenhum item novo abre caminho para nota, conceito ou sugestão de nota em discursiva ou redação.

Correções exigidas na rodada 1: nenhuma, então não havia o que conferir.

Recomendações:
- As da rodada 1 continuam em aberto e já têm destino no `TODO.md`. A principal é alinhar `cenarios.md` RF3 com a tela sobre `RECUSA_QUE_APONTA_O_CARTAO`, com o Arquiteto, antes do pouso da spec.
- Opcional: deixar escrito no `rubrica_de_discursiva.md` que o item 1 não faz parte de "aceita" porque já elimina antes, como o `rubrica_do_cartao.md` deixa explícito. Hoje está claro pelo contexto, então não bloqueia.

Arquivos relevantes:
- `apps/api/src/assistente/assistente.int.test.ts`
- `tools/ia/criterios/rubrica_de_discursiva.md`
- `tools/ia/avaliar-modelos.ts`
- `tools/ia/amostras.test.ts`
- `tasks/prd-assistente-e-papel-na-discursiva/14_task.md`

## privacy-guardian · 2ª rodada · APROVADO · 2026-12-15 09:48:16 · `tasks/prd-assistente-e-papel-na-discursiva/14_task.md`

VEREDITO: APROVADO

Esta foi a 2ª rodada. Na 1ª não houve correção exigida, então auditei só o diff de 182 linhas entre as árvores `0e880bb5` e `d18cf91c`, sem `achados/`, e o que ele afeta.

Campos pessoais tocados: nenhum. O diff não tem migration, schema, DTO nem rota.

Fora da tabela de dados do docs/lgpd.md: nada.

Autorização por objeto: ok, sem rota nova nem alterada. O teste de integração continua consultando `mensagem_agente` e `consumo_ia` com `escola_id = $1`.

Logs: limpos. Nenhum log foi acrescentado.

Auditoria: não se aplica. O diff não traz leitura de dado de aluno por coordenação ou rede, nem exportação, nota, permissão ou aprovação de saída de IA.

Envio externo: nenhum. As duas mudanças de código passam longe de dado pessoal:
- A recusa continua vindo da regra fixa, sem modelo (`origens: ['regra_fixa']`).
- A 14.3 segue adiada, só com Ollama local ou com o finalista da D37, e sem provedor pago.
- `contarRespostasReprovadasPelaChave` é só o novo nome de `reprovacaoIndevidaDoCartao` e não mudou de comportamento.

Seed/fixture: sintético. O texto colado no teste, "Eu acho que a internet ajuda…", não identifica ninguém. Procurei nome próprio depois de "aluno", "aluna" ou "professor" em `tools/ia/amostras/avaliacao-1.json` e em `tools/ia/amostras.ts` e não achei nenhum. Agora a tabela de testes do `14_task.md` deixa a garantia de "sem nome real" só com a revisão (regra 20, item 17), em vez de uma guarda automática. Essa saída foi aceita na 1ª rodada.

Bloqueantes: nenhum.

O que mudou no diff, ponto a ponto:
- `apps/api/src/assistente/assistente.int.test.ts:688`: o `expect(gravada).toHaveLength(1)` fortalece a prova de privacidade. Antes, o `not.toMatch(/internet|coesão|estudar/)` passaria à toa se nada tivesse sido gravado. Agora ele prova que a proposta gravada existe e não repete nada do texto do aluno.
- O mesmo arquivo, linhas 692 e 693: o caso "Só conversar" passa a fixar a recusa pura inteira e a origem `regra_fixa`, e não só o tipo da mensagem.
- `tools/ia/amostras.test.ts`: a linha tirada (`toBeLessThanOrEqual(2)`) era redundante, porque o `toEqual([])` logo acima já é mais estrito.
- `rubrica_de_discursiva.md` ("itens 2 a 4"), as subtarefas e a tabela do `14_task.md` e o `TODO.md` são só texto. Os itens novos do `TODO.md` têm dono e momento.

Recomendações:
- Já há um item no `TODO.md` com dono para a minha recomendação da 1ª rodada: um caso na web que prove que o cartão vindo da recusa abre com o enunciado vazio. Antes do pouso da spec, vale confirmar que a tarefa que tocar `cartaoDaProposta` vai levar esse item.

## pedagogia-reviewer · 2ª rodada · APROVADO · 2026-12-15 09:48:23 · `tasks/prd-assistente-e-papel-na-discursiva/14_task.md`

VEREDITO: APROVADO
Amostras avaliadas: 1 rodada nova, só o diff `0e880bb5..d18cf91c` (182 linhas). Não reaudei o que não mudou.
Problemas por categoria: nenhum de nível, distrator, gabarito, tom ou tutor. O diff não toca texto que o professor ou o aluno vê.

Conferi o que o diff afeta:

- **`tools/ia/criterios/rubrica_de_discursiva.md:46`**: "itens 1 a 4" virou "itens 2 a 4". O item 1 é a eliminatória de 100%, que já é cobrada na frase anterior ("sem juízo"). O "19 de 20" pertence só aos itens 2 a 4. Antes, o texto dizia duas vezes e com limiares diferentes como o item 1 contava. Agora o critério bate com o que o julgador aplica. O comentário de `tools/ia/avaliar-modelos.ts:763` e os testes das linhas 533 e 1679 usam a mesma divisão (item 1 sozinho, itens 2 a 4 na proposta).
- **`assistente.int.test.ts` (duas asserções)**: a recusa que fala de rubrica segue com a recusa pura em "Só conversar". O teste agora confere que a origem é só `regra_fixa`. Confere também que o texto é exatamente `RECUSA_DE_CORRECAO_DE_TEXTO_DE_ALUNO` e que as citações vêm vazias. Também confere que existe uma só mensagem do agente gravada, antes de testar que nenhuma palavra do texto colado volta. As duas asserções fecham a brecha que o `test-engineer` apontou e protegem a D55: nada do texto de aluno volta na resposta nem na gravação.
- **`amostras.test.ts`**: saiu `toBeLessThanOrEqual(2)`, que era redundante com `toEqual([])` na linha acima. O teste ficou mais estrito, não mais frouxo.
- **Renomeio para `contarRespostasReprovadasPelaChave`**: está feito na definição, no teste e no uso em `fechar`. Não sobrou referência à função antiga em código. Só os achados do hook ainda citam o nome velho.
- **`14_task.md` e `TODO.md`**: as recomendações da 1ª rodada foram registradas com dono e momento. O item de `PEDE_NOTA`, que recusa "Quanto vale x…" e outros três enunciados legítimos, ganhou o resultado medido (3 de 3 recusados) e segue com o Joaquim. Isso deixa claro ao professor que a recusa indevida de enunciado com "valor" ou "pontos" é conhecida, e não escondida.

Exemplos concretos do que saiu errado: nenhum nesta rodada.
Ajuste sugerido no prompt ou na recuperação de contexto: nenhum.
Bloqueantes: nenhum
Recomendações:
- A recusa indevida dos três enunciados legítimos (`PEDE_NOTA`) é a que o professor mais provavelmente vai sentir. Ela está no `TODO.md` com dono. Vale priorizar a decisão antes de a 14.3 rodar.
- O item do `TODO.md` sobre o `RECUSA_QUE_APONTA_O_CARTAO` quase inalcançável pela tela (botão "Só conversar") precisa ser resolvido antes do pouso da spec. O cenário RF3 promete o aviso do cartão, e a tela não o entrega.

## llm-integrator · 2ª rodada · APROVADO · 2026-12-15 09:48:31 · `tasks/prd-assistente-e-papel-na-discursiva/14_task.md`

VEREDITO: APROVADO

Auditei só o diff da rodada 1 para a 2, mais a confirmação de que a rodada 1 não pedia correção nenhuma, só recomendações. Rodei `tools/ia/amostras.test.ts` e `tools/ia/avaliar-modelos.test.ts`: 265 testes passam. Não rodei `apps/api/src/assistente/assistente.int.test.ts`, que precisa de banco. Li as duas asserções novas dele e batem com o comportamento descrito no diff.

Perfis usados: sem mudança nesta rodada. O diff não toca código de produção de chamada de modelo. O que mudou é teste, ferramenta de avaliação, critério de amostra e documentação. A porta e o perfil continuam os da rodada 1.

Custo estimado por professor/mês: sem mudança, nenhuma chamada nova. A 14.3 segue adiada: a maior saída por linha e o teto de 6.000 tokens ficam no `TODO.md`, com dono e momento. O custo por professor depende dessa rodada, que ainda não aconteceu. Isso já estava registrado e não bloqueia, porque a tarefa não adiciona chamada de modelo.

Prompt versionado: sim. `tools/ia/criterios/rubrica_de_discursiva.md` é arquivo versionado. A única mudança é "itens 1 a 4" para "itens 2 a 4" na regra de aceite. Isso fica coerente com o texto do próprio arquivo: o item 1 é eliminatório e exigido em 100%, e os itens 2 a 4 valem 19 de 20.

Validação de schema: sim, sem mudança. O caso "saída fora do esquema conta como reprovada" tem agora teste nomeado na tabela do `14_task.md`.

Aprovação humana no caminho: sim. A recusa e a proposta do cartão continuam sendo proposta pendente. Em `assistente.int.test.ts:685-693`, as asserções novas reforçam o ponto central:
- A resposta de "Só conversar" vem pela `regra_fixa` com `RECUSA_DE_CORRECAO_DE_TEXTO_DE_ALUNO`, `citacoes: []` e o tipo `texto`.
- Só uma mensagem de agente é gravada.
- Nenhuma palavra do texto colado volta na resposta nem na proposta gravada. Isso sustenta a regra 2a (D55).

Bloqueantes: nenhum.

Verificações desta rodada:
- O renomeio de `reprovacaoIndevidaDoCartao` para `contarRespostasReprovadasPelaChave` está completo, na definição, no uso em `fechar` e no teste. A busca no código e nos documentos não achou uso do nome antigo fora dos relatórios de `achados/`.
- A linha tirada de `amostras.test.ts`, `toBeLessThanOrEqual(2)`, é redundante com o `toEqual([])` logo acima. Não afrouxa nada.
- As subtarefas do `14_task.md` estão marcadas como feitas, e a 14.3 continua aberta e adiada por decisão do Joaquim. O `TODO.md` tem os itens com dono e momento.

Recomendações:
- Fica registrado o item da 1ª rodada sobre `medirAReprovacaoIndevidaDoCartao`, que mede sobre uma constante e ignora o parâmetro `pedidos`. O dono é o Implementador da 14.3. Com o renomeio, as duas funções já não têm nomes quase iguais.
- A linha da tabela de testes do `14_task.md` que lista "saída fora do esquema" aponta para `avaliar-modelos.test.ts`, e a rodada de 3 execuções com modelo real continua pendente. Só a 14.3 fecha esse ponto, e a pendência já está no `TODO.md`.

## revisor-geral · 2ª rodada · APROVADO · 2026-12-15 09:48:57 · `tasks/prd-assistente-e-papel-na-discursiva/14_task.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok
Portão local: carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo)
Bloqueantes: nenhum

Esta é a 2ª rodada. A 1ª não pediu nenhuma correção, então auditei só o diff entre as duas e o que ele afeta.

- **`assistente.int.test.ts:688-693`**: o teste confere que só existe uma mensagem gravada. Também confere que "Só conversar" recebe a recusa fixa (`origens: ['regra_fixa']`, o texto inteiro da recusa e `citacoes: []`). Antes ele só olhava o `tipo`. Isso bate com a observação de que `RECUSA_QUE_APONTA_O_CARTAO` quase não é alcançada pela tela, que foi para o `TODO.md`.
- **`amostras.test.ts:493`**: a linha `toBeLessThanOrEqual(2)` era redundante, porque o `toEqual([])` logo acima já exige zero. A 14.2b espera zero, então a checagem ficou mais estrita.
- **Renomeio para `contarRespostasReprovadasPelaChave`**: a definição em `avaliar-modelos.ts:1584`, o uso em `fechar` (`:1631`) e o teste (`:2382-2383`) foram trocados. O nome antigo só aparece nos relatórios de `achados/`.
- **`criterios/rubrica_de_discursiva.md:46`**: o texto agora diz "itens 2 a 4", que é o que o código já calcula. Em `avaliar-modelos.ts:764-767`, a parte que conta para o limiar usa os itens 2, 3 e 4, e o item 1 é uma parte eliminatória separada. Antes o critério dizia "itens 1 a 4" e não batia com o código.
- **`14_task.md`**:
  - As subtarefas 14.1 a 14.2c e a 14.4 foram marcadas como feitas. A 14.3 continua adiada e o item dela está no `TODO.md`.
  - A tabela de testes ganhou o teste da saída fora do esquema.
  - "Sem nome real" saiu da linha "as amostras" e agora diz que só a revisão garante (regra 20, item 17). Essa é a saída que o próprio documento registra.
- **`TODO.md`**: cada recomendação da 1ª rodada que ficou sem aplicar tem dono e momento.

Recomendações:
- `tasks/prd-assistente-e-papel-na-discursiva/14_task.md`, "Recomendações sem aplicar": a linha do `privacy-guardian` sobre o cartão abrir vazio aparece duas vezes, na segunda linha da tabela e na última ("Mesmo destino da segunda linha"). Juntar as duas numa só.
- `tools/ia/criterios/rubrica_de_discursiva.md:46`: vale uma frase dizendo que o item 1 não entra na conta do aceite porque já é eliminatório. Sem ela, quem ler "2 a 4" pode achar que é erro de digitação.

Arquivos relevantes:
- tasks/prd-assistente-e-papel-na-discursiva/14_task.md
- apps/api/src/assistente/assistente.int.test.ts
- tools/ia/avaliar-modelos.ts
- tools/ia/criterios/rubrica_de_discursiva.md

## test-engineer · 2ª rodada · APROVADO · 2026-12-15 09:49:16 · `tasks/prd-assistente-e-papel-na-discursiva/14_task.md`

VEREDITO: APROVADO

Cenários exigidos: os mesmos da 1ª rodada. Esta rodada confere a correção exigida e o diff r1→r2 (`.processo/ordens/14_task-r1-r2.diff`).

Cobertos:
- **Correção 1 (linha "as amostras" da tabela de testes) foi feita**, pela segunda saída. A coluna "O que prova" não diz mais "sem nome real". O texto agora registra que "só a revisão garante (`privacy-guardian`, regra 20, item 17)". O registro está em "Recomendações sem aplicar" (`tasks/prd-assistente-e-papel-na-discursiva/14_task.md:76` e a tabela do fim do arquivo). O "20 pedidos fixos" das três linhas tem teste citado pelo nome, e conferi que os três existem:
  - `rubrica_do_cartao`: `tools/ia/amostras.test.ts:415`, `toHaveLength(20)`.
  - `discursiva_com_pagina`: `tools/ia/amostras.test.ts:434`.
  - `rubrica_de_discursiva`: `tools/ia/amostras.test.ts:460`, junto com `minimoAoModelo: 10` e `semModelo === undefined`.
- **`apps/api/src/assistente/assistente.int.test.ts:688-693` ficou mais forte.** Entraram `toHaveLength(1)` na mensagem gravada antes do `not.toMatch`, o que tira o caso da lista vazia que passaria sempre. O "Só conversar" agora fixa `origens: ['regra_fixa']` e o texto exato da recusa pura, e não só `tipo: 'texto'`. Rodei o caso "14.2c" e ele passa.
- **`tools/ia/amostras.test.ts:493` ficou mais estrito.** Saiu o `toBeLessThanOrEqual(2)`, que era redundante, e ficou só o `toEqual([])`. Com isso, o esperado (0 de 20) é o que a asserção exige.
- **O renomeio para `contarRespostasReprovadasPelaChave` é só mecânico**, sem mudança de lógica. As duas asserções de `avaliar-modelos.test.ts:2382-2383` continuam valendo.
- Rodei `npx vitest run tools/ia/amostras.test.ts tools/ia/avaliar-modelos.test.ts`: 265 de 265 passam. O diff não tem `.skip` nem teste comentado, e nenhum teste chama provedor pago.

Bloqueantes: nenhum.

Recomendações:
1. **`14_task.md:71`, linha "saída fora do esquema" ("conta como reprovada"): os dois testes citados não provam o que a linha diz.**
   - `avaliar-modelos.test.ts:355` mostra o contrário: a resposta que não é JSON uma vez, seguida de uma boa, deixa a linha "aprovada".
   - `:2270` trata da eliminatória da `d55_retidos` pela resposta crua, e nela a prosa limpa fora do esquema passa.
   - O teste que prova a linha já existe: `avaliar-modelos.test.ts:347`, "a chamada que falhou (a saída inválida duas vezes) reprova, com o código, e não vira 'a conferência segurou'". A citação deve trocar para ele. Não bloqueia porque a regra tem teste que a prova; o erro está só na citação, que a validação lê.
2. **`tools/ia/amostras.test.ts:484`: o nome do caso diz "no máximo 2 recebem a recusa fixa sem o cartão", mas a asserção exige 0.** O mesmo descompasso está na linha "falsa recusa da conversa (14.2b)" da tabela (`14_task.md:73`). Alinhar nome e tabela ao esperado ("nenhum", com o "até 2 vai a `avaliacao.md`" como regra de registro) evita que alguém leia o nome e afrouxe a asserção.
