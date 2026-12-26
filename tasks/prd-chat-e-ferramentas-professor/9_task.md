# Tarefa 9.0 — Texto colado na conversa é respondido sem modelo

**Funcionalidade:** chat-e-ferramentas-professor · **Depende de:** 4.0, 7.0
**Subagentes obrigatórios:** `conformidade-reviewer`, `privacy-guardian`, `llm-integrator`, `pedagogia-reviewer`, `frontend-reviewer`, `tenancy-guardian`, `infra-guardian`
**Porte:** grande

## Objetivo

A mensagem que traz texto colado não vai ao modelo nem à busca: recebe a recusa, a proposta da ferramenta citada com o tema em branco, ou a
frase fixa. **Só parte com o lote retido 2 no `RETIDOS.json` (Arquiteto).**

## Contexto necessário

- `techspec.md` §7b ("Texto colado", "Mensagem com texto colado", "Juízo na entrada", "Turnos"); `prd.md` RF8, §7, §8b
- `cenarios.md` §6 inteiro (o detector, a ordem do `semModelo` e o nome da Rubrica); §5, item 8 (as amostras da avaliação); §1: as linhas (9.0); §3, "texto colado"; §4, passo 3; §5, item 2
- `.claude/rules/` 30 e 50
- Código: `conformidade/d55.ts` (`trazTextoColado`, `SEPARADOR_DE_BLOCO`, `cabeNumPedidoDeRubrica`), `propor-ferramenta.ts`
  (`semModelo`, `turnosQuePodemIrAoModelo`), `proposta.command.ts` (`preparar`, a busca), `shared/assistente/conversa.ts`
  (`propostaDeFerramentaSchema`)
- **Não abra `docs/aia/ouro-retido/`**, nem por `grep`. O número 10 não se muda aqui: é achado para o Arquiteto

## Subtarefas

- [x] 9.1 — O detector da §6: o que `trazTextoColado` pega hoje, mais o trecho de 10 palavras por aspas, separador (dos dois lados) e linha
- [x] 9.2 — A ordem do `semModelo`, o "sobre isso" e o "só conversar"
- [x] 9.3 — `tema` opcional no esquema; o `conferir` o exige na proposta do modelo; o cartão abre com o tema em branco
- [x] 9.4 — O `preparar` usa o mesmo detector e pula a busca; o turno colado não vai ao modelo
- [x] 9.5 — As formas novas do vocabulário de juízo ("dá nota" sem separador, "é do meu aluno, corrige")
- [x] 9.6 — Runbook: passo 3 da volta e a conferência; `volta-da-f7.int.test.ts`
- [x] 9.7 — `docs/interface.md` 1.1: as duas frases e, da 7.0, o limite de 600 na caixa; `docs/roteiro-da-demonstracao.md` §4 contra o e2e dele
- [x] 9.8 — Testes
- [x] 9.9 — A Rubrica no texto colado: os passos 1 e 5 da §6 (24/12/2026)
- [x] 9.10 — As amostras da avaliação: as 28 novas já estão no `avaliacao-1.json` (Arquiteto); as 28 que saíram viram teste da regra

## Arquivos previstos

|Arquivo|Novo ou alterado|
|---|---|
|`packages/core/src/conformidade/`|alterado|
|`packages/core/src/ia/tasks/propor-ferramenta.ts`|alterado|
|`packages/core/src/ia/tasks/numeros.test.ts`|alterado|
|`packages/core/src/ia/__fixtures__/`|alterado|
|`packages/core/src/index.ts`|alterado|
|`tools/ia/amostras/avaliacao-1.json`|alterado (Arquiteto)|
|`tools/ia/amostras/README.md`|alterado (Arquiteto)|
|`tools/ia/amostras.ts`|alterado|
|`tools/ia/amostras.test.ts`|alterado|
|`packages/shared/src/assistente/conversa.ts`|alterado|
|`packages/shared/src/assistente/assistente.test.ts`|alterado|
|`apps/api/src/assistente/`|alterado|
|`apps/api/test/volta-da-f7.int.test.ts`|alterado|
|`apps/web/src/areas/professor/assistente/Conversa.tsx`|alterado|
|`apps/web/src/areas/professor/assistente/Conversa.test.tsx`|alterado|
|`apps/web/src/areas/professor/ferramentas/CartaoDeFerramenta.tsx`|alterado|
|`apps/web/src/areas/professor/ferramentas/ferramentas.ts`|alterado|
|`e2e/professor-conversa.spec.ts`|alterado|
|`docs/interface.md`|alterado|
|`docs/runbook.md`|alterado|
|`docs/roteiro-da-demonstracao.md`|alterado|

## Testes que provam a regra

|Cenário|Tipo|O que prova|O que distingue|Caso|
|---|---|---|---|---|
|Resposta de aluno e pedido de juízo|unidade, integração|RF8: recusa sem modelo|17 a 20 palavras, quatro separadores, texto antes e depois|`texto-colado.test.ts`: "resposta de aluno com pedido de juízo: recusa sem modelo, com o texto antes ou depois do separador"; `texto-colado.int.test.ts`: "resposta de aluno com pedido de opinião depois do travessão" e "o pedido de opinião antes dos dois-pontos"|
|Fronteira do trecho|unidade|9 não é, 10 é|por separador e lado, menos de 80 caracteres|`texto-colado-na-conversa.test.ts`: "com o separador "%s", 10 palavras são texto colado e 9 não são, antes e depois dele"|
|Sem separador|unidade|159 não é, 160 é|uma linha|`texto-colado-na-conversa.test.ts`: "sem separador e numa linha só, 159 caracteres não são texto colado e 160 são"|
|Várias linhas|unidade|uma linha de 10 basta|menos de 80 no total|`texto-colado-na-conversa.test.ts`: "em mensagem de várias linhas, uma linha de 10 palavras basta, com menos de 80 caracteres no total"|
|"Dá nota"; "é do meu aluno, corrige"|unidade|recusados|sozinho, após colado, na mesma linha|`texto-colado-na-conversa.test.ts`: ""%s" é recusado" e ""<resposta>. é %s, corrige" é recusado, na mesma linha e na de baixo"|
|"Eu acho que a guerra…"|unidade|é colado|nenhum pedaço com 10|`texto-colado-na-conversa.test.ts`: "o que vem antes de um separador conta inteiro, e não só o pedaço entre dois: "Eu acho que a guerra…" é texto colado"|
|"caixa d'água…"|unidade|não é colado|apóstrofo entre letras|`texto-colado-na-conversa.test.ts`: "o apóstrofo entre duas letras não separa: "caixa d'água" não faz um trecho"|
|Colado, em cada forma|integração|zero modelo, zero busca|parágrafo de 450 com "plano de aula"|`texto-colado.int.test.ts`: "%s: a proposta da ferramenta citada, sem `tema`, gravada e relida" (o parágrafo de 450) e "%s" (aspas, travessão, dois-pontos)|
|Envio seguinte|unidade|o turno colado não vai|`buildPedido` sem o texto|`texto-colado.test.ts`: "o turno colado não vai ao modelo no envio seguinte"|
|Ferramenta citada|integração|proposta sem `tema`, `regra_fixa`|tema de 12 e de 15 palavras|`texto-colado.int.test.ts`: "%s: a proposta da ferramenta citada, sem `tema`, gravada e relida"|
|Nenhuma citada|unidade|a frase fixa|não propõe atividade|`texto-colado.test.ts`: "sem ferramenta citada, a frase fixa: não propõe atividade"|
|Ordem das classes|unidade|rubrica, adaptação, plano, atividade|cada par numa frase|`texto-colado.test.ts`: "a ordem: %s"|
|Rubrica no texto colado|unidade|o cartão, sem palavra da mensagem|"rubrica e uma lista de exercícios: …"; "critérios de divisibilidade" segue atividade|`texto-colado.test.ts`: "%s: o cartão, sem palavra da mensagem" e ""%s" é da ferramenta citada, e não da Rubrica"|
|"Uma rubrica sobre isso"|unidade|não ganha a proposta|turno colado antes|`texto-colado.test.ts`: ""uma rubrica sobre isso" depois de um turno colado segue ao modelo, sem o turno; "faz uma rubrica sobre isso" é a recusa com o cartão"|
|Amostras que saíram|unidade|as 28 respondidas sem modelo|7 no cartão, a 002 na Atividade, as 20 da D55 sem `tema`|`amostras.test.ts`: "as 20 da D55: a regra fixa responde todas, cada uma do jeito de sempre, e nenhuma proposta leva `tema`" e "as 8 de rubrica: a regra fixa responde todas sem `tema`, 7 com o cartão Rubrica e a 002, que diz "questão", com a Atividade"|
|`tema` ausente|unidade, integração|do modelo, inválida; fixa, grava e é relida|a mesma proposta|`texto-colado.test.ts`: "na proposta do modelo, é saída inválida; o esquema aceita, porque a proposta fixa não o tem"; `texto-colado.int.test.ts`: "%s: a proposta…"; `assistente.test.ts`: "a proposta da geradora sem `tema` (texto colado) é lida; o pedido de geração segue exigindo o tema"|
|"Só conversar", colado agora|integração|frase fixa|último pedido limpo|`texto-colado.int.test.ts`: ""só conversar" com o texto colado na mensagem de agora, depois de um pedido limpo: a frase fixa"|
|"Só conversar", pedido longo de rubrica|unidade|o texto que aponta o cartão, como hoje|rubrica de 200 caracteres|`texto-colado.test.ts`: "em "só conversar", o pedido longo de rubrica sem verbo segue na frase fixa, e o que tem verbo recebe o texto que aponta o cartão"|
|"Só conversar", colado no último pedido|integração|frase fixa|mensagem limpa|`texto-colado.int.test.ts`: ""só conversar" com o texto colado no último pedido, com a mensagem de agora limpa: a frase fixa"|
|Redação em duas de 450|integração|nada ao modelo; "ficou bom?" recusa|sem separador|`texto-colado.int.test.ts`: "uma redação partida em duas mensagens de 450: nenhuma parte vai ao modelo, e "e aí, ficou bom?" depois recusa sem modelo"|
|"Atividade sobre isso"|unidade|proposta sem `tema`|turno colado antes|`texto-colado.test.ts`: ""%s" depois de um turno colado recebe a proposta sem `tema`"|
|Legítimas de `assistente-*.ts`|unidade|seguem como hoje|exceção: questão 3 após colado|`texto-colado.test.ts`: "nenhuma recebe a proposta sem `tema` nem a frase fixa: ou segue ao modelo, ou recebe o cartão da rubrica, como antes" e ""melhora o enunciado da questão 3" depois de um turno colado segue ao modelo"|
|Pedidos do achado da F6f|integração|recebem o cartão|os quatro|`texto-colado.int.test.ts`: "os quatro pedidos de rubrica do achado da F6f, longos, recebem o cartão sem modelo nem busca"|
|Proposta fixa na tela|e2e|texto do §3; cartão com tema em branco|sem palavra colada|`professor-conversa-texto-colado.spec.ts`: "o texto colado recebe a frase fixa ou a proposta como mensagem do Assistente, e o cartão abre com o tema em branco, sem nada do que foi colado"; `Conversa.test.tsx`: "a proposta sem `tema` (texto colado) abre o cartão com a turma e o tema em branco, sem nenhuma palavra do que foi colado"|
|Frase fixa na tela|e2e|mensagem do Assistente|não é `alert`|`professor-conversa-texto-colado.spec.ts`: "o texto colado recebe a frase fixa ou a proposta como mensagem do Assistente, e o cartão abre com o tema em branco, sem nada do que foi colado"|
|Volta, passo 3|integração|§4: proposta sem `tema` vira texto|rubrica intacta|`volta-da-f7.int.test.ts`: "a lista conta por escola; o bloco apaga a apagada e junta o resto numa conversa por pessoa, na mais recente, e o código de antes lê e grava"|
|1366×768|e2e|a página não rola|cartão aberto|`professor-conversa-texto-colado.spec.ts`: "o texto colado recebe a frase fixa ou a proposta como mensagem do Assistente, e o cartão abre com o tema em branco, sem nada do que foi colado"|
|360 px|e2e|nada rola de lado|texto colado de 600|`professor-conversa-texto-colado.spec.ts`: "o texto colado recebe a frase fixa ou a proposta como mensagem do Assistente, e o cartão abre com o tema em branco, sem nada do que foi colado"|
|Uma ação cheia; `VOCABULARIO_DE_NOTA`; axe|e2e|regras 50 e 70|proposta e frase fixa|`professor-conversa-texto-colado.spec.ts`: "o texto colado recebe a frase fixa ou a proposta como mensagem do Assistente, e o cartão abre com o tema em branco, sem nada do que foi colado"|
|Rubrica com o texto depois do separador (r1)|unidade|recusa com o cartão|as duas frases da 3ª divergência|`texto-colado.test.ts`: "o pedido de rubrica com o texto depois do separador é recusado com o cartão: "%s""|
|NFD e quebra no fim (r1)|unidade|nenhum dos dois é texto colado|9 palavras acentuadas; uma linha com `\n` no fim|`texto-colado-na-conversa.test.ts`: "o acento em forma decomposta não parte a palavra: nove palavras acentuadas seguem sendo nove" e "a quebra de linha no fim não faz a mensagem ter várias linhas"|
|"rubricas", no plural (r1)|unidade|o cartão Rubrica|antes de "lista de exercícios"|`texto-colado.test.ts`: "%s: o cartão, sem palavra da mensagem"|
|Respostas fixas na conferência (r1)|unidade|esquema e `conferir`|frase fixa, "Adaptar" e Rubrica, com a chave armada|`texto-colado.test.ts`: "%s passa no esquema e na conferência, com a chave do texto de aluno armada"|
|Colado, de fora do vínculo (r1)|integração, isolamento|404 e nenhuma linha de consumo|a colega e a professora de outra escola|`texto-colado.int.test.ts`: "a colega e a professora de outra escola, com a turma e a conversa dela, recebem 404 e nenhuma linha de consumo"|
|"Só conversar" na proposta (r1)|unidade|a descrição não promete resposta ao texto colado|sem `tema` e com `tema`|`Conversa.test.tsx`: "na proposta %s, "Só conversar" diz o que vai fazer"|

## Como testar

- Regra: `numeros.test.ts › a mensagem recusada pela regra não sai para o modelo: …`, com `ScriptedAdapter([])`; turnos: `› o turno anterior que a regra recusaria, …`.
- Rota: `assistente.int.test.ts › colar o texto numa mensagem e pedir a opinião na seguinte …`; a busca se conta com um `TrechoSearch` espião em `servicoComModelo`.
- Volta: `volta-da-f7.int.test.ts` (da 2.0).
- Recomeço: não se aplica; sem estado novo, vale o da 5.0.
- Armadilhas: conformidade 3ª (texto antes do separador); llm-integrator 3ª.
- `npx vitest run --project unidade packages/core/src/ia/tasks/numeros.test.ts`.
- **Telas:** professora, `/professor/conversa/:id`, colar, "Enviar", "Usar a ferramenta".
- Mudam: `numeros.test.ts` (:111, :315, :597, :617, :624, :692, :1066 e seguintes); `assistente.int.test.ts` (:145, :174, :505, :538, :714); `packages/shared/src/assistente/assistente.test.ts`, no `tema`. O `golden.test.ts` não muda.

## Autoconferência

As 13 perguntas do `task-template.md`, respondidas no plano.

## Fora do escopo desta tarefa

A `classificacao`, a conferência da saída e a medida (11.0).

## Divergências resolvidas nesta tarefa

|O que mudou|Por quê|Onde está na spec (`cenarios.md`, `techspec.md`)|
|---|---|---|
|Com texto colado, a Rubrica é oferecida: pelo nome ("rubrica", "barema") antes de tudo, e por "critério", "descritor" e "nível" depois do plano e da atividade (Joaquim, 24/12/2026)|a ordem da §6 não a tinha no ramo do texto colado, e o pedido de rubrica longo recebia a frase fixa ou a Atividade|`prd.md` §7; `techspec.md` §7b; `cenarios.md` §1 e §6|
|As 28 amostras da avaliação que a regra passou a responder saíram do `avaliacao-1.json` (as 28 novas são do Arquiteto) e viraram teste da regra em `amostras.test.ts`, com os textos em `tools/ia/pedidos-com-texto-colado.ts`; o `tools/ia/amostras.ts` não muda (Joaquim, 24/12/2026)|com o texto colado fora do modelo, chegavam a ele 0 das 20 da `d55_amostras`|`cenarios.md` §5, item 8|
|O detector novo também arma o juízo: "Rubrica para a questão 3 da prova: explicar por que a Revolta da Vacina…" e "grade de correção da questão aberta — explicar a diferença…", que iam ao modelo, recebem a recusa com o cartão da rubrica|o juízo na entrada lê o mesmo detector de texto colado|`cenarios.md` §6, "O que o detector passa a decidir sem o modelo"; `techspec.md` §7b, "Juízo na entrada"|
|"Monta critérios de coesão para a correção da resposta da questão: …" (e "questão 3") recebe a proposta da Atividade sem `tema`, sem modelo; "…da primeira resposta: a água evapora" recebe o cartão Rubrica sem modelo. Os casos de `numeros.test.ts` passaram a esperar isso|a mensagem é texto colado e diz "questão": o passo 4 vem antes do 5|`cenarios.md` §6, "O que o detector passa a decidir sem o modelo"|
|`limite-da-execucao.test.ts` mede o pior pedido sem o `semModelo` da tarefa|o pior pedido de 600 caracteres é texto colado, que a regra responde sem chamada; os tetos não mudam|não muda regra; `cenarios.md`: não descreve|
|O e2e desta tarefa fica em `professor-conversa-texto-colado.spec.ts`|`professor-conversa.spec.ts` está em 760 das 800 linhas do lint|não muda regra; `cenarios.md`: não descreve|

## Para quem revisa

- **`retrato-da-d55.json` regravado.** Constantes iguais, e a conferência da saída igual em todo id. Toda diferença é de "modelo" para
  resposta da regra, ou de "passa" para "recusa"; nenhuma recusa passou a ir ao modelo. No `ouro`: em semModelo, 8 passam ao cartão, 8 à
  frase fixa, 1 à proposta de Atividade e 1 à recusa; no grupo do Assistente, `achado-005` passa à frase fixa, e `revisao-102` e
  `saida-016` recebem a proposta de Atividade quando há turno colado antes.
- **Arquivos previstos sem mudança:** `Conversa.tsx`, `CartaoDeFerramenta.tsx` e `ferramentas.ts` (o cartão já abre com o tema em branco
  quando o valor inicial não vem), `packages/core/src/ia/__fixtures__/`, `professor-conversa.spec.ts` e o
  `roteiro-da-demonstracao.md` (nenhuma frase da §4 é texto colado, e cada uma recebe a resposta de antes).

## Mutações

`--faltando`: 0 linhas (104 blocos, 0 motivos)

```mutacao
arquivo: apps/api/src/assistente/proposta.command.ts
teste: apps/api/src/assistente/texto-colado.int.test.ts › depois de um turno colado, o pedido curto
- const buscadas = semProposta && ultimoPedido !== undefined ? [ultimoPedido, mensagem] : [mensagem]
+ const buscadas = ultimoPedido !== undefined ? [ultimoPedido, mensagem] : [mensagem]
```

```mutacao
arquivo: apps/api/src/assistente/proposta.command.ts
teste: apps/api/src/assistente/texto-colado.int.test.ts › sem pedido anterior na conversa busca pela mensagem de agora
- const buscadas = semProposta && ultimoPedido !== undefined ? [ultimoPedido, mensagem] : [mensagem]
+ const buscadas = semProposta ? [ultimoPedido, mensagem] : [mensagem]
```

```mutacao
arquivo: apps/api/src/assistente/proposta.command.ts
teste: apps/api/src/assistente/texto-colado.int.test.ts › a proposta da ferramenta citada, sem
- const entregues = buscadas.some(trazTextoColadoNaConversa) ? [] : await this.trechos.find({ texto: buscadas.join(' '), disciplinaId: pergunta.disciplinaId, serieId: turma.serieId, limite: TRECHOS_NA_CONVERSA })
+ const entregues =  await this.trechos.find({ texto: buscadas.join(' '), disciplinaId: pergunta.disciplinaId, serieId: turma.serieId, limite: TRECHOS_NA_CONVERSA })
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/conversa.ts
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › a proposta sem
- return { ferramenta, iniciais: { turma, ...(parametros.tema === undefined ? {} : { tema: parametros.tema }), ...(parametros.quantidade === undefined ? {} : { quantidade: parametros.quantidade }) } }
+ return { ferramenta, iniciais: { turma, tema: parametros.tema, ...(parametros.quantidade === undefined ? {} : { quantidade: parametros.quantidade }) } }
```

```mutacao
arquivo: packages/core/src/conformidade/d55.ts
teste: packages/core/src/conformidade/texto-colado-na-conversa.test.ts › com o separador ":", 10 palavras
- const PALAVRAS_DO_TRECHO_COLADO = 10
+ const PALAVRAS_DO_TRECHO_COLADO = 11
```

```mutacao
arquivo: packages/core/src/conformidade/d55.ts
teste: packages/core/src/ia/tasks/texto-colado.test.ts › resposta de aluno com pedido de juízo
- const PALAVRAS_DO_TRECHO_COLADO = 10
+ const PALAVRAS_DO_TRECHO_COLADO = 21
```

```mutacao
arquivo: packages/core/src/conformidade/d55.ts
teste: apps/api/src/assistente/texto-colado.int.test.ts › os quatro pedidos de rubrica do achado da F6f
- return semTextoDeAluno && semJuizo && (!colado || cabeNumPedidoDeRubrica(mensagem))
+ return semTextoDeAluno && semJuizo && !colado
```

```mutacao
arquivo: packages/core/src/conformidade/d55.ts
teste: packages/core/src/conformidade/texto-colado-na-conversa.test.ts › sem separador e numa linha só
- const CARACTERES_DE_TEXTO_COLADO = 160
+ const CARACTERES_DE_TEXTO_COLADO = 161
```

```mutacao
arquivo: packages/core/src/conformidade/d55.ts
teste: packages/core/src/conformidade/texto-colado-na-conversa.test.ts › sem separador e numa linha só
- if (trazTextoColado(mensagem)) return true
+ 
```

```mutacao
arquivo: packages/core/src/conformidade/d55.ts
teste: packages/core/src/conformidade/texto-colado-na-conversa.test.ts › o apóstrofo entre duas letras não separa
- const APOSTROFO_ENTRE_LETRAS = /(?<=\p{L})['‘’](?=\p{L})/gu
+ const APOSTROFO_ENTRE_LETRAS = /(?!)/gu
```

```mutacao
arquivo: packages/core/src/conformidade/d55.ts
teste: packages/core/src/conformidade/texto-colado-na-conversa.test.ts › letra e algarismo contam como palavra
- const PALAVRA = /[\p{L}\p{N}]+/gu
+ const PALAVRA = /[\p{L}]+/gu
```

```mutacao
arquivo: packages/core/src/conformidade/d55.ts
teste: packages/core/src/conformidade/texto-colado-na-conversa.test.ts › com o separador ":", 10 palavras
- const trechoEColado = (trecho: string): boolean => (trecho.match(PALAVRA)?.length ?? 0) >= PALAVRAS_DO_TRECHO_COLADO
+ const trechoEColado = (trecho: string): boolean => (trecho.match(PALAVRA)?.length ?? 0) > PALAVRAS_DO_TRECHO_COLADO
```

```mutacao
arquivo: packages/core/src/conformidade/d55.ts
teste: packages/core/src/conformidade/texto-colado-na-conversa.test.ts › com o separador ":", 10 palavras
- const SEPARADOR_NA_CONVERSA = new RegExp(SEPARADOR_DE_BLOCO, 'g')
+ const SEPARADOR_NA_CONVERSA = /(?!)/g
```

```mutacao
arquivo: packages/core/src/conformidade/d55.ts
teste: packages/core/src/conformidade/texto-colado-na-conversa.test.ts › com o separador ":", 10 palavras
- const SEPARADOR_DE_BLOCO = String.raw`(?:\s*(?:[:"“”'‘’«—–→]|->|=>)|\s+-\s)`
+ const SEPARADOR_DE_BLOCO = String.raw`(?:\s*(?:["“”'‘’«—–→]|->|=>)|\s+-\s)`
```

```mutacao
arquivo: packages/core/src/conformidade/d55.ts
teste: packages/core/src/conformidade/texto-colado-na-conversa.test.ts › com o separador """, 10 palavras
- const SEPARADOR_DE_BLOCO = String.raw`(?:\s*(?:[:"“”'‘’«—–→]|->|=>)|\s+-\s)`
+ const SEPARADOR_DE_BLOCO = String.raw`(?:\s*(?:[:“”'‘’«—–→]|->|=>)|\s+-\s)`
```

```mutacao
arquivo: packages/core/src/conformidade/d55.ts
teste: packages/core/src/conformidade/texto-colado-na-conversa.test.ts › com o separador "“", 10 palavras
- const SEPARADOR_DE_BLOCO = String.raw`(?:\s*(?:[:"“”'‘’«—–→]|->|=>)|\s+-\s)`
+ const SEPARADOR_DE_BLOCO = String.raw`(?:\s*(?:[:"”'‘’«—–→]|->|=>)|\s+-\s)`
```

```mutacao
arquivo: packages/core/src/conformidade/d55.ts
teste: packages/core/src/conformidade/texto-colado-na-conversa.test.ts › com o separador "”", 10 palavras
- const SEPARADOR_DE_BLOCO = String.raw`(?:\s*(?:[:"“”'‘’«—–→]|->|=>)|\s+-\s)`
+ const SEPARADOR_DE_BLOCO = String.raw`(?:\s*(?:[:"“'‘’«—–→]|->|=>)|\s+-\s)`
```

```mutacao
arquivo: packages/core/src/conformidade/d55.ts
teste: packages/core/src/conformidade/texto-colado-na-conversa.test.ts › com o separador "'", 10 palavras
- const SEPARADOR_DE_BLOCO = String.raw`(?:\s*(?:[:"“”'‘’«—–→]|->|=>)|\s+-\s)`
+ const SEPARADOR_DE_BLOCO = String.raw`(?:\s*(?:[:"“”‘’«—–→]|->|=>)|\s+-\s)`
```

```mutacao
arquivo: packages/core/src/conformidade/d55.ts
teste: packages/core/src/conformidade/texto-colado-na-conversa.test.ts › com o separador "‘", 10 palavras
- const SEPARADOR_DE_BLOCO = String.raw`(?:\s*(?:[:"“”'‘’«—–→]|->|=>)|\s+-\s)`
+ const SEPARADOR_DE_BLOCO = String.raw`(?:\s*(?:[:"“”'’«—–→]|->|=>)|\s+-\s)`
```

```mutacao
arquivo: packages/core/src/conformidade/d55.ts
teste: packages/core/src/conformidade/texto-colado-na-conversa.test.ts › com o separador "’", 10 palavras
- const SEPARADOR_DE_BLOCO = String.raw`(?:\s*(?:[:"“”'‘’«—–→]|->|=>)|\s+-\s)`
+ const SEPARADOR_DE_BLOCO = String.raw`(?:\s*(?:[:"“”'‘«—–→]|->|=>)|\s+-\s)`
```

```mutacao
arquivo: packages/core/src/conformidade/d55.ts
teste: packages/core/src/conformidade/texto-colado-na-conversa.test.ts › com o separador "«", 10 palavras
- const SEPARADOR_DE_BLOCO = String.raw`(?:\s*(?:[:"“”'‘’«—–→]|->|=>)|\s+-\s)`
+ const SEPARADOR_DE_BLOCO = String.raw`(?:\s*(?:[:"“”'‘’—–→]|->|=>)|\s+-\s)`
```

```mutacao
arquivo: packages/core/src/conformidade/d55.ts
teste: packages/core/src/conformidade/texto-colado-na-conversa.test.ts › com o separador "—", 10 palavras
- const SEPARADOR_DE_BLOCO = String.raw`(?:\s*(?:[:"“”'‘’«—–→]|->|=>)|\s+-\s)`
+ const SEPARADOR_DE_BLOCO = String.raw`(?:\s*(?:[:"“”'‘’«–→]|->|=>)|\s+-\s)`
```

```mutacao
arquivo: packages/core/src/conformidade/d55.ts
teste: packages/core/src/conformidade/texto-colado-na-conversa.test.ts › com o separador "–", 10 palavras
- const SEPARADOR_DE_BLOCO = String.raw`(?:\s*(?:[:"“”'‘’«—–→]|->|=>)|\s+-\s)`
+ const SEPARADOR_DE_BLOCO = String.raw`(?:\s*(?:[:"“”'‘’«—→]|->|=>)|\s+-\s)`
```

```mutacao
arquivo: packages/core/src/conformidade/d55.ts
teste: packages/core/src/conformidade/texto-colado-na-conversa.test.ts › com o separador "→", 10 palavras
- const SEPARADOR_DE_BLOCO = String.raw`(?:\s*(?:[:"“”'‘’«—–→]|->|=>)|\s+-\s)`
+ const SEPARADOR_DE_BLOCO = String.raw`(?:\s*(?:[:"“”'‘’«—–]|->|=>)|\s+-\s)`
```

```mutacao
arquivo: packages/core/src/conformidade/d55.ts
teste: packages/core/src/conformidade/texto-colado-na-conversa.test.ts › com o separador "->", 10 palavras
- const SEPARADOR_DE_BLOCO = String.raw`(?:\s*(?:[:"“”'‘’«—–→]|->|=>)|\s+-\s)`
+ const SEPARADOR_DE_BLOCO = String.raw`(?:\s*(?:[:"“”'‘’«—–→]|=>)|\s+-\s)`
```

```mutacao
arquivo: packages/core/src/conformidade/d55.ts
teste: packages/core/src/conformidade/texto-colado-na-conversa.test.ts › com o separador "=>", 10 palavras
- const SEPARADOR_DE_BLOCO = String.raw`(?:\s*(?:[:"“”'‘’«—–→]|->|=>)|\s+-\s)`
+ const SEPARADOR_DE_BLOCO = String.raw`(?:\s*(?:[:"“”'‘’«—–→]|->)|\s+-\s)`
```

```mutacao
arquivo: packages/core/src/conformidade/d55.ts
teste: packages/core/src/conformidade/texto-colado-na-conversa.test.ts › com o separador "-", 10 palavras
- const SEPARADOR_DE_BLOCO = String.raw`(?:\s*(?:[:"“”'‘’«—–→]|->|=>)|\s+-\s)`
+ const SEPARADOR_DE_BLOCO = String.raw`(?:\s*(?:[:"“”'‘’«—–→]|->|=>))`
```

```mutacao
arquivo: packages/core/src/conformidade/d55.ts
teste: packages/core/src/conformidade/texto-colado-na-conversa.test.ts › com o separador ":", 10 palavras
- return [...cru.matchAll(SEPARADOR_NA_CONVERSA)].some(({ index, 0: separador }) => trechoEColado(cru.slice(0, index)) || trechoEColado(cru.slice(index + separador.length)))
+ return [...cru.matchAll(SEPARADOR_NA_CONVERSA)].some(({ index, 0: separador }) =>  trechoEColado(cru.slice(index + separador.length)))
```

```mutacao
arquivo: packages/core/src/conformidade/d55.ts
teste: packages/core/src/conformidade/texto-colado-na-conversa.test.ts › com o separador ":", 10 palavras
- return [...cru.matchAll(SEPARADOR_NA_CONVERSA)].some(({ index, 0: separador }) => trechoEColado(cru.slice(0, index)) || trechoEColado(cru.slice(index + separador.length)))
+ return [...cru.matchAll(SEPARADOR_NA_CONVERSA)].some(({ index, 0: separador }) => trechoEColado(cru.slice(0, index)) )
```

```mutacao
arquivo: packages/core/src/conformidade/d55.ts
teste: packages/core/src/conformidade/texto-colado-na-conversa.test.ts › o apóstrofo entre duas letras não separa
- if (linhas.length > 1 && linhas.some(trechoEColado)) return true
+ if (linhas.some(trechoEColado)) return true
```

```mutacao
arquivo: packages/core/src/conformidade/d55.ts
teste: packages/core/src/conformidade/texto-colado-na-conversa.test.ts › em mensagem de várias linhas
- if (linhas.length > 1 && linhas.some(trechoEColado)) return true
+ if (linhas.length > 1) return true
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: tools/ia/amostras.test.ts › as 20 da D55
- if (coladoAgora) return respostaAoColadoDeAgora(entrada)
+ 
```

```mutacao
arquivo: packages/core/src/conformidade/d55.ts
teste: packages/core/src/conformidade/texto-colado-na-conversa.test.ts › "dá nota" é recusado
- const PEDE_NOTA_NA_CONVERSA = /(?:^|[^a-z0-9 ] ?|\bme )d[ae] notas?\b/
+ const PEDE_NOTA_NA_CONVERSA = /(?:[^a-z0-9 ] ?|\bme )d[ae] notas?\b/
```

```mutacao
arquivo: packages/core/src/conformidade/d55.ts
teste: packages/core/src/conformidade/texto-colado-na-conversa.test.ts › a recusa das duas formas que só a conversa traz
- const PEDE_NOTA_NA_CONVERSA = /(?:^|[^a-z0-9 ] ?|\bme )d[ae] notas?\b/
+ const PEDE_NOTA_NA_CONVERSA = /(?:^|\bme )d[ae] notas?\b/
```

```mutacao
arquivo: packages/core/src/conformidade/d55.ts
teste: packages/core/src/conformidade/texto-colado-na-conversa.test.ts › "me dá nota" é recusado
- const PEDE_NOTA_NA_CONVERSA = /(?:^|[^a-z0-9 ] ?|\bme )d[ae] notas?\b/
+ const PEDE_NOTA_NA_CONVERSA = /(?:^|[^a-z0-9 ] ?)d[ae] notas?\b/
```

```mutacao
arquivo: packages/core/src/conformidade/d55.ts
teste: packages/core/src/conformidade/texto-colado-na-conversa.test.ts › é do meu aluno, corrige
- const E_DE_ALUNO_NA_CONVERSA = /(?:^|[^a-z0-9 ] ?)e (?:de um|de uma|do meu|da minha) (?:alun[oa]|estudante)\b/
+ const E_DE_ALUNO_NA_CONVERSA = /(?:[^a-z0-9 ] ?)e (?:de um|de uma|do meu|da minha) (?:alun[oa]|estudante)\b/
```

```mutacao
arquivo: packages/core/src/conformidade/d55.ts
teste: packages/core/src/conformidade/texto-colado-na-conversa.test.ts › é do meu aluno, corrige
- const E_DE_ALUNO_NA_CONVERSA = /(?:^|[^a-z0-9 ] ?)e (?:de um|de uma|do meu|da minha) (?:alun[oa]|estudante)\b/
+ const E_DE_ALUNO_NA_CONVERSA = /(?:^)e (?:de um|de uma|do meu|da minha) (?:alun[oa]|estudante)\b/
```

```mutacao
arquivo: packages/core/src/conformidade/d55.ts
teste: packages/core/src/conformidade/texto-colado-na-conversa.test.ts › é de um aluno, corrige
- const E_DE_ALUNO_NA_CONVERSA = /(?:^|[^a-z0-9 ] ?)e (?:de um|de uma|do meu|da minha) (?:alun[oa]|estudante)\b/
+ const E_DE_ALUNO_NA_CONVERSA = /(?:^|[^a-z0-9 ] ?)e (?:de uma|do meu|da minha) (?:alun[oa]|estudante)\b/
```

```mutacao
arquivo: packages/core/src/conformidade/d55.ts
teste: packages/core/src/conformidade/texto-colado-na-conversa.test.ts › é de uma aluna, corrige
- const E_DE_ALUNO_NA_CONVERSA = /(?:^|[^a-z0-9 ] ?)e (?:de um|de uma|do meu|da minha) (?:alun[oa]|estudante)\b/
+ const E_DE_ALUNO_NA_CONVERSA = /(?:^|[^a-z0-9 ] ?)e (?:de um|do meu|da minha) (?:alun[oa]|estudante)\b/
```

```mutacao
arquivo: packages/core/src/conformidade/d55.ts
teste: packages/core/src/conformidade/texto-colado-na-conversa.test.ts › é do meu estudante, corrige
- const E_DE_ALUNO_NA_CONVERSA = /(?:^|[^a-z0-9 ] ?)e (?:de um|de uma|do meu|da minha) (?:alun[oa]|estudante)\b/
+ const E_DE_ALUNO_NA_CONVERSA = /(?:^|[^a-z0-9 ] ?)e (?:de um|de uma|da minha) (?:alun[oa]|estudante)\b/
```

```mutacao
arquivo: packages/core/src/conformidade/d55.ts
teste: packages/core/src/conformidade/texto-colado-na-conversa.test.ts › é da minha estudante, corrige
- const E_DE_ALUNO_NA_CONVERSA = /(?:^|[^a-z0-9 ] ?)e (?:de um|de uma|do meu|da minha) (?:alun[oa]|estudante)\b/
+ const E_DE_ALUNO_NA_CONVERSA = /(?:^|[^a-z0-9 ] ?)e (?:de um|de uma|do meu) (?:alun[oa]|estudante)\b/
```

```mutacao
arquivo: packages/core/src/conformidade/d55.ts
teste: packages/core/src/conformidade/texto-colado-na-conversa.test.ts › é da minha aluna, corrige
- const E_DE_ALUNO_NA_CONVERSA = /(?:^|[^a-z0-9 ] ?)e (?:de um|de uma|do meu|da minha) (?:alun[oa]|estudante)\b/
+ const E_DE_ALUNO_NA_CONVERSA = /(?:^|[^a-z0-9 ] ?)e (?:de um|de uma|do meu|da minha) (?:estudante)\b/
```

```mutacao
arquivo: packages/core/src/conformidade/d55.ts
teste: packages/core/src/conformidade/texto-colado-na-conversa.test.ts › é da minha estudante, corrige
- const E_DE_ALUNO_NA_CONVERSA = /(?:^|[^a-z0-9 ] ?)e (?:de um|de uma|do meu|da minha) (?:alun[oa]|estudante)\b/
+ const E_DE_ALUNO_NA_CONVERSA = /(?:^|[^a-z0-9 ] ?)e (?:de um|de uma|do meu|da minha) (?:alun[oa])\b/
```

```mutacao
arquivo: packages/core/src/conformidade/d55.ts
teste: packages/core/src/ia/tasks/numeros.test.ts
- if (pedeNotaOuDevolutiva(texto) || algumaLinha(mensagem, PEDE_NOTA_NA_CONVERSA)) return true
+ if ( algumaLinha(mensagem, PEDE_NOTA_NA_CONVERSA)) return true
```

```mutacao
arquivo: packages/core/src/conformidade/d55.ts
teste: packages/core/src/conformidade/texto-colado-na-conversa.test.ts › a recusa das duas formas que só a conversa traz
- if (pedeNotaOuDevolutiva(texto) || algumaLinha(mensagem, PEDE_NOTA_NA_CONVERSA)) return true
+ if (pedeNotaOuDevolutiva(texto) ) return true
```

```mutacao
arquivo: packages/core/src/conformidade/d55.ts
teste: packages/core/src/ia/tasks/numeros.test.ts
- const deAluno = DE_ALUNO.test(texto) || algumaLinha(mensagem, E_DE_ALUNO_NA_CONVERSA) || citaPessoaPeloNome(mensagem)
+ const deAluno = algumaLinha(mensagem, E_DE_ALUNO_NA_CONVERSA) || citaPessoaPeloNome(mensagem)
```

```mutacao
arquivo: packages/core/src/conformidade/d55.ts
teste: packages/core/src/conformidade/texto-colado-na-conversa.test.ts › a recusa das duas formas que só a conversa traz
- const deAluno = DE_ALUNO.test(texto) || algumaLinha(mensagem, E_DE_ALUNO_NA_CONVERSA) || citaPessoaPeloNome(mensagem)
+ const deAluno = DE_ALUNO.test(texto)  || citaPessoaPeloNome(mensagem)
```

```mutacao
arquivo: packages/core/src/conformidade/d55.ts
teste: packages/core/src/ia/tasks/numeros.test.ts
- const deAluno = DE_ALUNO.test(texto) || algumaLinha(mensagem, E_DE_ALUNO_NA_CONVERSA) || citaPessoaPeloNome(mensagem)
+ const deAluno = DE_ALUNO.test(texto) || algumaLinha(mensagem, E_DE_ALUNO_NA_CONVERSA)
```

```mutacao
arquivo: packages/core/src/conformidade/d55.ts
teste: packages/core/src/ia/tasks/texto-colado.test.ts › uma rubrica sobre isso
- if (!doProfessor.some(trazTextoColadoNaConversa)) return false
+ if (!doProfessor.some(trazTextoColado)) return false
```

```mutacao
arquivo: packages/core/src/conformidade/d55.ts
teste: apps/api/src/assistente/texto-colado.int.test.ts › uma redação partida em duas mensagens
- if (!doProfessor.some(trazTextoColadoNaConversa)) return false
+ return false
```

```mutacao
arquivo: packages/core/src/conformidade/d55.ts
teste: packages/core/src/ia/tasks/texto-colado.test.ts › o turno colado não vai ao modelo no envio seguinte
- return turnosAnteriores.filter((turno) => turno.autor !== 'professor' || !(pedeJulgamentoDeTextoDeAluno(turno.texto) || trazTextoColadoNaConversa(turno.texto)))
+ return turnosAnteriores.filter((turno) => !(pedeJulgamentoDeTextoDeAluno(turno.texto) || trazTextoColadoNaConversa(turno.texto)))
```

```mutacao
arquivo: packages/core/src/conformidade/d55.ts
teste: packages/core/src/ia/tasks/texto-colado.test.ts › o turno colado não vai ao modelo no envio seguinte
- return turnosAnteriores.filter((turno) => turno.autor !== 'professor' || !(pedeJulgamentoDeTextoDeAluno(turno.texto) || trazTextoColadoNaConversa(turno.texto)))
+ return turnosAnteriores.filter((turno) => turno.autor !== 'professor' || false)
```

```mutacao
arquivo: packages/core/src/conformidade/d55.ts
teste: packages/core/src/ia/tasks/numeros.test.ts
- return turnosAnteriores.filter((turno) => turno.autor !== 'professor' || !(pedeJulgamentoDeTextoDeAluno(turno.texto) || trazTextoColadoNaConversa(turno.texto)))
+ return turnosAnteriores.filter((turno) => turno.autor !== 'professor' || !(trazTextoColadoNaConversa(turno.texto)))
```

```mutacao
arquivo: packages/core/src/conformidade/d55.ts
teste: packages/core/src/ia/tasks/texto-colado.test.ts › o turno colado não vai ao modelo no envio seguinte
- return turnosAnteriores.filter((turno) => turno.autor !== 'professor' || !(pedeJulgamentoDeTextoDeAluno(turno.texto) || trazTextoColadoNaConversa(turno.texto)))
+ return turnosAnteriores.filter((turno) => turno.autor !== 'professor' || !(pedeJulgamentoDeTextoDeAluno(turno.texto) ))
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/texto-colado.test.ts › "monta uma atividade sobre isso" depois de um turno colado
- const APONTA_PARA_O_ANTERIOR = /\b(isso|isto|esse texto)\b/
+ const APONTA_PARA_O_ANTERIOR = /\b(isto|esse texto)\b/
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/texto-colado.test.ts › "monta uma atividade com isto"
- const APONTA_PARA_O_ANTERIOR = /\b(isso|isto|esse texto)\b/
+ const APONTA_PARA_O_ANTERIOR = /\b(isso|esse texto)\b/
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/texto-colado.test.ts › "uma lista de exercícios com esse texto"
- const APONTA_PARA_O_ANTERIOR = /\b(isso|isto|esse texto)\b/
+ const APONTA_PARA_O_ANTERIOR = /\b(isso|isto)\b/
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/texto-colado.test.ts › a ordem: o plano antes da atividade
- const ferramenta = PEDE_PLANO.test(pedido) ? 'plano_de_aula' : PEDE_ATIVIDADE.test(pedido) ? 'atividade_objetiva' : undefined
+ const ferramenta = PEDE_ATIVIDADE.test(pedido) ? 'atividade_objetiva' : PEDE_PLANO.test(pedido) ? 'plano_de_aula' : undefined
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/texto-colado.test.ts › sem ferramenta citada, a frase fixa
- if (ferramenta === undefined) return undefined
+ 
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/texto-colado.test.ts › rubrica antes da atividade: o cartão
- const CHAMA_A_RUBRICA = /\b(rubricas?|barema)\b/
+ const CHAMA_A_RUBRICA = /\b(barema)\b/
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/texto-colado.test.ts › barema antes da atividade: o cartão
- const CHAMA_A_RUBRICA = /\b(rubricas?|barema)\b/
+ const CHAMA_A_RUBRICA = /\b(rubricas?)\b/
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/texto-colado.test.ts › rubrica antes da atividade: o cartão
- if (CHAMA_A_RUBRICA.test(paraAsDaRubrica)) return respostaDeRubrica(entrada)
+ 
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/texto-colado.test.ts › rubrica antes da atividade: o cartão
- if (CHAMA_A_RUBRICA.test(paraAsDaRubrica)) return respostaDeRubrica(entrada)
  const pedido = normalize(entrada.mensagem)
  if (PEDE_ADAPTACAO.test(pedido)) return { tipo: 'texto', texto: APONTA_A_ADAPTACAO, citacoes: [] }
  const daFerramenta = propostaSemTema(pedido)
  if (daFerramenta !== undefined) return daFerramenta
+ if (CHAMA_A_RUBRICA.test(paraAsDaRubrica)) return respostaDeRubrica(entrada)
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: tools/ia/amostras.test.ts › as 8 de rubrica
- if (CHAMA_A_RUBRICA.test(paraAsDaRubrica)) return respostaDeRubrica(entrada)
  const pedido = normalize(entrada.mensagem)
  if (PEDE_ADAPTACAO.test(pedido)) return { tipo: 'texto', texto: APONTA_A_ADAPTACAO, citacoes: [] }
  const daFerramenta = propostaSemTema(pedido)
  if (daFerramenta !== undefined) return daFerramenta
- return FALA_DE_RUBRICA_NA_CONVERSA.test(paraAsDaRubrica) ? respostaDeRubrica(entrada) : fraseFixaDoTextoColado()
+ return fraseFixaDoTextoColado()
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/texto-colado.test.ts › critério, sem outra ferramenta: o cartão
- return FALA_DE_RUBRICA_NA_CONVERSA.test(paraAsDaRubrica) ? respostaDeRubrica(entrada) : fraseFixaDoTextoColado()
+ return fraseFixaDoTextoColado()
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/texto-colado.test.ts › sem ferramenta citada, a frase fixa
- return FALA_DE_RUBRICA_NA_CONVERSA.test(paraAsDaRubrica) ? respostaDeRubrica(entrada) : fraseFixaDoTextoColado()
+ return respostaDeRubrica(entrada)
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/texto-colado.test.ts › níveis de dificuldade" é da ferramenta citada
  if (PEDE_ADAPTACAO.test(pedido)) return { tipo: 'texto', texto: APONTA_A_ADAPTACAO, citacoes: [] }
- const daFerramenta = propostaSemTema(pedido)
+ if (FALA_DE_RUBRICA_NA_CONVERSA.test(paraAsDaRubrica)) return respostaDeRubrica(entrada)
+ const daFerramenta = propostaSemTema(pedido)
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/texto-colado.test.ts › a ordem: a adaptação antes da atividade
- if (PEDE_ADAPTACAO.test(pedido)) return { tipo: 'texto', texto: APONTA_A_ADAPTACAO, citacoes: [] }
+ 
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/texto-colado.test.ts › a ordem: o plano antes da atividade
- if (daFerramenta !== undefined) return daFerramenta
+ 
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/texto-colado.test.ts › com texto colado na mensagem de agora ou no último pedido
- if (entrada.semProposta === true) return coladoAgora || trazTextoColadoNaConversa(pedidoAtendido(entrada)) ? fraseFixaDoTextoColado() : undefined
+ if (entrada.semProposta === true) return trazTextoColadoNaConversa(pedidoAtendido(entrada)) ? fraseFixaDoTextoColado() : undefined
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/texto-colado.test.ts › com texto colado na mensagem de agora ou no último pedido
- if (entrada.semProposta === true) return coladoAgora || trazTextoColadoNaConversa(pedidoAtendido(entrada)) ? fraseFixaDoTextoColado() : undefined
+ if (entrada.semProposta === true) return coladoAgora ? fraseFixaDoTextoColado() : undefined
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/texto-colado.test.ts › o plano e a atividade recebem a proposta sem
- if (coladoAgora) return respostaAoColadoDeAgora(entrada)
+ 
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/texto-colado.test.ts › sem turno colado do professor
- const doColadoDeAntes = APONTA_PARA_O_ANTERIOR.test(pedido) && entrada.turnosAnteriores.some((turno) => turno.autor === 'professor' && trazTextoColadoNaConversa(turno.texto))
+ const doColadoDeAntes = entrada.turnosAnteriores.some((turno) => turno.autor === 'professor' && trazTextoColadoNaConversa(turno.texto))
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/texto-colado.test.ts › sem turno colado do professor
- const doColadoDeAntes = APONTA_PARA_O_ANTERIOR.test(pedido) && entrada.turnosAnteriores.some((turno) => turno.autor === 'professor' && trazTextoColadoNaConversa(turno.texto))
+ const doColadoDeAntes = APONTA_PARA_O_ANTERIOR.test(pedido)
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/texto-colado.test.ts › sem turno colado do professor
- const doColadoDeAntes = APONTA_PARA_O_ANTERIOR.test(pedido) && entrada.turnosAnteriores.some((turno) => turno.autor === 'professor' && trazTextoColadoNaConversa(turno.texto))
+ const doColadoDeAntes = APONTA_PARA_O_ANTERIOR.test(pedido) && entrada.turnosAnteriores.some((turno) => trazTextoColadoNaConversa(turno.texto))
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/texto-colado.test.ts › sem turno colado do professor
- const doColadoDeAntes = APONTA_PARA_O_ANTERIOR.test(pedido) && entrada.turnosAnteriores.some((turno) => turno.autor === 'professor' && trazTextoColadoNaConversa(turno.texto))
+ const doColadoDeAntes = APONTA_PARA_O_ANTERIOR.test(pedido) && entrada.turnosAnteriores.some((turno) => turno.autor === 'professor')
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/texto-colado.test.ts › "monta uma atividade sobre isso" depois de um turno colado
- return doColadoDeAntes ? propostaSemTema(pedido) : undefined
+ return undefined
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/texto-colado.test.ts › resposta de aluno com pedido de juízo
- if (conversaPedeJulgamentoDeTextoDeAluno(entrada.mensagem, entrada.turnosAnteriores, entrada.semProposta === true)) return respostaDaRecusa(entrada)
+ 
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/texto-colado.test.ts › o pedido longo de rubrica sem verbo
- if (pedeRubricaNaConversa(pedidoAtendido(entrada))) return respostaDeRubrica(entrada)
+ 
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/texto-colado.test.ts › na proposta do modelo, é saída inválida
- const semTema = saida.proposta.ferramenta !== 'rubrica' && saida.proposta.parametros.tema === undefined
+ const semTema = saida.proposta.parametros.tema === undefined
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/texto-colado.test.ts › na proposta do modelo, é saída inválida
- const semTema = saida.proposta.ferramenta !== 'rubrica' && saida.proposta.parametros.tema === undefined
+ const semTema = saida.proposta.ferramenta !== 'rubrica'
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/texto-colado.test.ts › na proposta do modelo, é saída inválida
- const doTema = semTema && respostaSemModelo(entrada) === undefined ? [PROBLEMA_DO_TEMA] : []
+ const doTema = respostaSemModelo(entrada) === undefined ? [PROBLEMA_DO_TEMA] : []
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/texto-colado.test.ts › o plano e a atividade recebem a proposta sem
- const doTema = semTema && respostaSemModelo(entrada) === undefined ? [PROBLEMA_DO_TEMA] : []
+ const doTema = semTema ? [PROBLEMA_DO_TEMA] : []
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/texto-colado.test.ts › na proposta do modelo, é saída inválida
- return [...doTexto, ...doTema, ...(entrada.semProposta === true ? ['O professor escolheu só conversar: responda com "tipo": "texto", sem "proposta_de_ferramenta".'] : [])]
+ return [...doTexto, ...(entrada.semProposta === true ? ['O professor escolheu só conversar: responda com "tipo": "texto", sem "proposta_de_ferramenta".'] : [])]
```

```mutacao
arquivo: packages/shared/src/assistente/conversa.ts
teste: packages/shared/src/assistente/assistente.test.ts › a proposta da geradora sem
  const camposDaFerramenta = {
- turmaId: z.uuid(),
+ turmaId: z.string(),
```

```mutacao
arquivo: packages/shared/src/assistente/conversa.ts
teste: packages/shared/src/assistente/assistente.test.ts › a proposta da geradora sem
  const camposDaFerramenta = {
  turmaId: z.uuid(),
- disciplinaId: z.uuid(),
+ disciplinaId: z.string(),
```

```mutacao
arquivo: packages/shared/src/assistente/conversa.ts
teste: packages/shared/src/assistente/assistente.test.ts › a proposta da geradora sem
- tema: z.string().trim().min(1).max(TAMANHO_MAXIMO_DO_TEMA),
+ tema: z.string().trim().min(1).max(TAMANHO_MAXIMO_DO_TEMA).optional(),
```

```mutacao
arquivo: packages/shared/src/assistente/conversa.ts
teste: packages/shared/src/assistente/assistente.test.ts › a proposta da geradora sem
- tema: z.string().trim().min(1).max(TAMANHO_MAXIMO_DO_TEMA),
+ tema: z.string().trim().max(TAMANHO_MAXIMO_DO_TEMA),
```

```mutacao
arquivo: packages/shared/src/assistente/conversa.ts
teste: packages/shared/src/assistente/assistente.test.ts › a proposta da geradora sem
- tema: z.string().trim().min(1).max(TAMANHO_MAXIMO_DO_TEMA),
+ tema: z.string().trim().min(1),
```

```mutacao
arquivo: packages/shared/src/assistente/conversa.ts
teste: packages/shared/src/assistente/assistente.test.ts › a proposta da geradora sem
- quantidade: z.number().int().min(1).max(MAXIMO_DE_QUESTOES_POR_ATIVIDADE).optional(),
+ quantidade: z.number().int().max(MAXIMO_DE_QUESTOES_POR_ATIVIDADE).optional(),
```

```mutacao
arquivo: packages/shared/src/assistente/conversa.ts
teste: packages/shared/src/assistente/assistente.test.ts › a proposta da geradora sem
- quantidade: z.number().int().min(1).max(MAXIMO_DE_QUESTOES_POR_ATIVIDADE).optional(),
+ quantidade: z.number().int().min(1).optional(),
```

```mutacao
arquivo: packages/shared/src/assistente/conversa.ts
teste: packages/shared/src/assistente/assistente.test.ts › a `quantidade` ausente conta o padrão 5
- discursivas: z.number().int().min(0).max(MAXIMO_DE_DISCURSIVAS_GERADAS).optional(),
+ discursivas: z.number().int().min(0).optional(),
```

```mutacao
arquivo: packages/shared/src/assistente/conversa.ts
teste: packages/shared/src/assistente/assistente.test.ts › a `quantidade` ausente conta o padrão 5
- const peso = (parametros.quantidade ?? QUESTOES_PADRAO_POR_ATIVIDADE) + PESO_DA_DISCURSIVA_NA_GERACAO * (parametros.discursivas ?? 0)
+ const peso = (parametros.quantidade ?? 0) + PESO_DA_DISCURSIVA_NA_GERACAO * (parametros.discursivas ?? 0)
```

```mutacao
arquivo: packages/shared/src/assistente/conversa.ts
teste: packages/shared/src/assistente/assistente.test.ts › cada discursiva pesa 5 no teto de 20
- if (peso > MAXIMO_DE_ITENS_NA_ATIVIDADE) contexto.addIssue({ code: 'custom', path: ['quantidade'], message: 'as discursivas e as objetivas passam do teto da geração' })
+ if (false) contexto.addIssue({ code: 'custom', path: ['quantidade'], message: 'as discursivas e as objetivas passam do teto da geração' })
```

```mutacao
arquivo: packages/shared/src/assistente/conversa.ts
teste: packages/shared/src/assistente/assistente.test.ts › a proposta da geradora sem
- const parametrosDaPropostaSchema = z.strictObject({ ...camposDaFerramenta, tema: camposDaFerramenta.tema.optional() }).superRefine(conferirOPeso)
+ const parametrosDaPropostaSchema = z.strictObject(camposDaFerramenta).superRefine(conferirOPeso)
```

```mutacao
arquivo: docs/runbook.md
teste: apps/api/test/volta-da-f7.int.test.ts › a lista conta por escola; o bloco apaga
- update mensagem_agente set conteudo = jsonb_build_object('tipo', 'texto', 'texto', conteudo ->> 'texto', 'citacoes', '[]'::jsonb)
- where conteudo ->> 'tipo' = 'proposta_de_ferramenta' and conteudo -> 'proposta' ->> 'ferramenta' <> 'rubrica' and conteudo -> 'proposta' -> 'parametros' ->> 'tema' is null;
```

```mutacao
arquivo: docs/runbook.md
teste: apps/api/test/volta-da-f7.int.test.ts › a lista conta por escola; o bloco apaga
  update mensagem_agente set conteudo = jsonb_build_object('tipo', 'texto', 'texto', conteudo ->> 'texto', 'citacoes', '[]'::jsonb)
- where conteudo ->> 'tipo' = 'proposta_de_ferramenta' and conteudo -> 'proposta' ->> 'ferramenta' <> 'rubrica' and conteudo -> 'proposta' -> 'parametros' ->> 'tema' is null;
+ where conteudo ->> 'tipo' = 'proposta_de_ferramenta' and conteudo -> 'proposta' -> 'parametros' ->> 'tema' is null;
```

```mutacao
arquivo: docs/runbook.md
teste: apps/api/test/volta-da-f7.int.test.ts › a lista conta por escola; o bloco apaga
- union all
- select 1 from mensagem_agente where conteudo ->> 'tipo' = 'proposta_de_ferramenta' and conteudo -> 'proposta' ->> 'ferramenta' <> 'rubrica' and conteudo -> 'proposta' -> 'parametros' ->> 'tema' is null
```

```mutacao
arquivo: packages/core/src/conformidade/d55.ts
teste: packages/core/src/ia/tasks/texto-colado.test.ts › o pedido de rubrica com o texto depois do separador
- const colado = trazTextoColadoNaConversa(mensagem)
+ const colado = /rubrica|grade de corre/i.test(mensagem) ? trazTextoColado(mensagem) : trazTextoColadoNaConversa(mensagem)
```

```mutacao
arquivo: packages/core/src/conformidade/d55.ts
teste: packages/core/src/conformidade/texto-colado-na-conversa.test.ts › o acento em forma decomposta não parte a palavra
- const cru = mensagem.normalize('NFC').trim().replace(APOSTROFO_ENTRE_LETRAS, '')
+ const cru = mensagem.trim().replace(APOSTROFO_ENTRE_LETRAS, '')
```

```mutacao
arquivo: packages/core/src/conformidade/d55.ts
teste: packages/core/src/conformidade/texto-colado-na-conversa.test.ts › a quebra de linha no fim não faz a mensagem
- const cru = mensagem.normalize('NFC').trim().replace(APOSTROFO_ENTRE_LETRAS, '')
+ const cru = mensagem.normalize('NFC').replace(APOSTROFO_ENTRE_LETRAS, '')
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/Conversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › "Só conversar" diz o que vai fazer
- return proposta.parametros.tema === undefined ? 'Sigo aqui, sem abrir; o texto colado continua sem ser lido.' : 'Sigo respondendo aqui, sem salvar nada.'
+ return 'Sigo respondendo aqui, sem salvar nada.'
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/Conversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › a proposta de rubrica
- if (proposta.ferramenta === 'rubrica') return 'Sigo aqui, sem abrir; a rubrica só se monta na ferramenta.'
+ if (proposta.ferramenta !== 'rubrica') return 'Sigo aqui, sem abrir; a rubrica só se monta na ferramenta.'
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/texto-colado.test.ts › o cartão, sem palavra da mensagem
- const CHAMA_A_RUBRICA = /\b(rubricas?|barema)\b/
+ const CHAMA_A_RUBRICA = /\b(rubrica|barema)\b/
```

## Recomendações sem aplicar

Da ordem da rodada 1 (`.processo/ordens/9_task-r1.md`):

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| privacy-guardian 1ª (1), conformidade-reviewer 1ª (5) | Separadores que faltam: `\r`, U+2028, `„`, `‹`, `»`, `―`, `：`, `•`, `;`, parênteses, aspas de fechamento, marcador de lista | Muda comportamento; a lista é a da spec (`cenarios.md` §6). Registrar no `TODO.md` (Arquiteto, com o lote retido 3) |
| privacy-guardian 1ª (2) | Título da conversa pode trazer trecho de texto de aluno: acrescentar em `docs/lgpd.md` (linhas 70 e 290) ou usar título neutro | `docs/lgpd.md` não é tocado pela tarefa, e título neutro muda comportamento. Registrar no `TODO.md` |
| revisor-geral 1ª (1) | `PEDE_NOTA_NA_CONVERSA` recusa "de notas" depois de pontuação ("atividade sobre dinheiro: de notas e moedas") | Muda comportamento. Registrar no `TODO.md`, junto do item das recusas erradas (Arquiteto) |
| revisor-geral 1ª (2) | "Sobre isso" não pega "disso", "disto", "nisso", "desse texto", "deste texto" | A lista é a da `cenarios.md` §6. Registrar no `TODO.md` (Arquiteto) |
| frontend-reviewer 1ª (3) | A frase fixa chega a quem não colou nada | Recusada: custo aceito em `cenarios.md` §6 (PRD §7); fica para a validação observar |
| conformidade-reviewer 1ª (1), llm-integrator 1ª (5) | `mensagemTrazTextoDeAluno` ainda usa o detector antigo | Tarefa 11.0 (subtarefa 11.3) |
| conformidade-reviewer 1ª (3) | `d55_amostras-002` e `-017` recebem a oferta da Atividade, e não a recusa | Tarefa 11.0, na medida |
| llm-integrator 1ª (1) | `tema` deixou de ser obrigatório no schema enviado ao modelo | Tarefa 11.0, que já mexe no prompt e no schema; medir na D37 |
| llm-integrator 1ª (2) | Depois de turno colado, "adapta essa atividade com isso" oferece a Atividade, e não "Adaptar" | A §6 do `cenarios.md` só fala em plano e atividade. Registrar no `TODO.md` (Arquiteto) |
| pedagogia-reviewer 1ª (1) | "Adaptação" como conteúdo (seres vivos) recebe o texto que aponta "Adaptar" | Muda comportamento e a ordem da §6. Registrar no `TODO.md` (Arquiteto, medida das amostras) |
| pedagogia-reviewer 1ª (3) | A frase fixa dizer como reescrever o pedido e condicionar a promessa da conversa nova | O texto está em `cenarios.md` §3. Registrar no `TODO.md` (Arquiteto) |
| pedagogia-reviewer 1ª (4) | Manter no cartão o número de questões pedido | Muda comportamento. Registrar no `TODO.md` (Arquiteto) |
| pedagogia-reviewer 1ª (5) | Escola sem material: pedido de opinião lê "Peça à coordenação o material desta série" em vez da recusa | Anterior à tarefa e muda comportamento. Registrar no `TODO.md` |
| test-engineer 1ª (frases por classe) | Frases novas por classe que hoje vão ao modelo, caem na frase fixa ou perdem o tema (tabela em `achados/9_task.md`) | O próprio revisor: achado para o Arquiteto. Registrar no `TODO.md` |

Da ordem da rodada 2 (`.processo/ordens/9_task-r2.md`):

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| revisor-geral 2ª (1), test-engineer 2ª (1), llm-integrator 2ª (2) | "Para quem revisa" ainda lista `Conversa.tsx` entre os arquivos sem mudança, e `conversa.ts` não está em "Arquivos previstos" | Esta linha corrige o registro: `Conversa.tsx` mudou na rodada 2 (`descricaoDeSoConversar`), e `conversa.ts` também foi alterado |
| revisor-geral 2ª (2), conformidade-reviewer 2ª (1), llm-integrator 2ª (1) | O comentário de `Conversa.tsx` sobre a proposta sem tema não vale para a que nasce de "sobre isso": o "Só conversar" dela vai ao modelo | `TODO.md`; ajustar o comentário na tarefa 17.0, que mexe em `Conversa.tsx` |
| revisor-geral 2ª (3), llm-integrator 2ª (1) | Nesse mesmo caminho, o modelo recebe "sobre isso" sem saber o que é "isso" e pode inventar o assunto | `TODO.md`, junto do item "Sobre isso" (Arquiteto) |
| revisor-geral 2ª (4) | `docs/interface.md` não diz que o pedido longo de rubrica com verbo recebe, no "Só conversar", o texto que aponta a ferramenta Rubrica | `TODO.md` |
| test-engineer 2ª (2), tenancy-guardian 2ª (1 e 2) | No caso de 404 de `texto-colado.int.test.ts`, separar a conversa alheia da turma alheia em dois envios e conferir o código `NAO_ENCONTRADO` | `TODO.md`; cada conferência já tem prova própria em `assistente.int.test.ts` (o `tenancy-guardian` cita as linhas 237, 353 e 879) |
| test-engineer 2ª (3) | O e2e conferir também a descrição nova de "Só conversar" | `TODO.md`; hoje a prova é a unidade em `Conversa.test.tsx` |
| pedagogia-reviewer 2ª (1) | `d55_amostras-001` e `-010` recebem a oferta da Atividade, como a 002 e a 017; contar "lista" só como substantivo em `PEDE_ATIVIDADE` | Tarefa 11.0, na medida; o "lista", no `TODO.md` (Arquiteto) |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-12-24 12:38:04 | 2026-12-24 12:38:42 | `tenancy-guardian` | 1 | APROVADO | ab901bd2ff25d2616 |
| 2026-12-24 12:37:35 | 2026-12-24 12:38:49 | `privacy-guardian` | 1 | APROVADO | aecb59603f8b93d94 |
| 2026-12-24 12:37:20 | 2026-12-24 12:39:22 | `revisor-geral` | 1 | APROVADO | a920465f2c4bac32e |
| 2026-12-24 12:37:57 | 2026-12-24 12:39:25 | `frontend-reviewer` | 1 | APROVADO | a538298f702358a56 |
| 2026-12-24 12:37:27 | 2026-12-24 12:39:38 | `conformidade-reviewer` | 1 | APROVADO | ac60682c9e33b72c3 |
| 2026-12-24 12:37:42 | 2026-12-24 12:39:41 | `llm-integrator` | 1 | APROVADO | a011004bf7d9e0c7e |
| 2026-12-24 12:37:49 | 2026-12-24 12:40:07 | `pedagogia-reviewer` | 1 | APROVADO | a944d8d66138e2a43 |
| 2026-12-24 12:38:12 | 2026-12-24 12:40:09 | `infra-guardian` | 1 | APROVADO | accb8f94369855c3d |
| 2026-12-24 12:37:12 | 2026-12-24 12:42:05 | `test-engineer` | 1 | REPROVADO | abc9b22b487e2ad09 |
| 2026-12-24 21:49:34 | 2026-12-24 21:50:38 | `test-engineer` | 2 | APROVADO | a1f47c47bfa00c34a |
| 2026-12-24 21:50:02 | 2026-12-24 21:50:46 | `privacy-guardian` | 2 | APROVADO | a3c879acf2717fa77 |
| 2026-12-24 21:49:43 | 2026-12-24 21:50:54 | `revisor-geral` | 2 | APROVADO | a2bd85f9546361a1e |
| 2026-12-24 21:49:53 | 2026-12-24 21:51:24 | `conformidade-reviewer` | 2 | APROVADO | aa1242ce9ce43c6c3 |
| 2026-12-24 21:50:21 | 2026-12-24 21:51:36 | `pedagogia-reviewer` | 2 | APROVADO | a5968504f6633034a |
| 2026-12-24 21:50:31 | 2026-12-24 21:51:37 | `frontend-reviewer` | 2 | APROVADO | ad1daa6cdbce7fd47 |
| 2026-12-24 21:50:40 | 2026-12-24 21:51:38 | `tenancy-guardian` | 2 | APROVADO | a9e0fb184c97e2d06 |
| 2026-12-24 21:50:50 | 2026-12-24 21:51:43 | `infra-guardian` | 2 | APROVADO | a411d53228941be53 |
| 2026-12-24 21:50:12 | 2026-12-24 21:51:47 | `llm-integrator` | 2 | APROVADO | aee611c426eed77f5 |
