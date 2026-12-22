# Tarefa 9.0 — Texto colado na conversa é respondido sem modelo

**Funcionalidade:** chat-e-ferramentas-professor · **Depende de:** 4.0, 7.0
**Subagentes obrigatórios:** `conformidade-reviewer`, `privacy-guardian`, `llm-integrator`, `pedagogia-reviewer`, `frontend-reviewer`
**Porte:** grande

## Objetivo

A mensagem que traz texto colado não vai ao modelo nem à busca: recebe a recusa, a proposta da ferramenta citada com o tema em branco, ou a
frase fixa. **Só parte com o lote retido 2 no `RETIDOS.json` (Arquiteto).**

## Contexto necessário

- `techspec.md` §7b ("Texto colado", "Mensagem com texto colado", "Juízo na entrada", "Turnos"); `prd.md` RF8, §7, §8b
- `cenarios.md` §6 inteiro (o detector e a ordem do `semModelo`); §1: as linhas (9.0); §3, "texto colado"; §4, passo 3; §5, item 2
- `.claude/rules/` 30 e 50
- Código: `conformidade/d55.ts` (`trazTextoColado`, `SEPARADOR_DE_BLOCO`, `cabeNumPedidoDeRubrica`), `propor-ferramenta.ts`
  (`semModelo`, `turnosQuePodemIrAoModelo`), `proposta.command.ts` (`preparar`, a busca), `shared/assistente/conversa.ts`
  (`propostaDeFerramentaSchema`)
- **Não abra `docs/aia/ouro-retido/`**, nem por `grep`. O número 10 não se muda aqui: é achado para o Arquiteto

## Subtarefas

- [ ] 9.1 — O detector da §6: o que `trazTextoColado` pega hoje, mais o trecho de 10 palavras por aspas, separador (dos dois lados) e linha
- [ ] 9.2 — A ordem do `semModelo`, o "sobre isso" e o "só conversar"
- [ ] 9.3 — `tema` opcional no esquema; o `conferir` o exige na proposta do modelo; o cartão abre com o tema em branco
- [ ] 9.4 — O `preparar` usa o mesmo detector e pula a busca; o turno colado não vai ao modelo
- [ ] 9.5 — As formas novas do vocabulário de juízo ("dá nota" sem separador, "é do meu aluno, corrige")
- [ ] 9.6 — Runbook: passo 3 da volta e a conferência; `volta-da-f7.int.test.ts`
- [ ] 9.7 — `docs/interface.md` 1.1: as duas frases e, da 7.0, o limite de 600 na caixa; `docs/roteiro-da-demonstracao.md` §4 contra o e2e dele
- [ ] 9.8 — Testes

## Arquivos previstos

|Arquivo|Novo ou alterado|
|---|---|
|`packages/core/src/conformidade/`|alterado|
|`packages/core/src/ia/tasks/propor-ferramenta.ts`|alterado|
|`packages/core/src/ia/tasks/numeros.test.ts`|alterado|
|`packages/core/src/ia/__fixtures__/`|alterado|
|`packages/core/src/index.ts`|alterado|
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
|Resposta de aluno e pedido de juízo|unidade, integração|RF8: recusa sem modelo|17 a 20 palavras, quatro separadores, texto antes e depois||
|Fronteira do trecho|unidade|9 não é, 10 é|por separador e lado, menos de 80 caracteres||
|Sem separador|unidade|159 não é, 160 é|uma linha||
|Várias linhas|unidade|uma linha de 10 basta|menos de 80 no total||
|"Dá nota"; "é do meu aluno, corrige"|unidade|recusados|sozinho, após colado, na mesma linha||
|"Eu acho que a guerra…"|unidade|é colado|nenhum pedaço com 10||
|"caixa d'água…"|unidade|não é colado|apóstrofo entre letras||
|Colado, em cada forma|integração|zero modelo, zero busca|parágrafo de 450 com "plano de aula"||
|Envio seguinte|unidade|o turno colado não vai|`buildPedido` sem o texto||
|Ferramenta citada|integração|proposta sem `tema`, `regra_fixa`|tema de 12 e de 15 palavras||
|Nenhuma citada|unidade|a frase fixa|não propõe atividade||
|Ordem das classes|unidade|rubrica, adaptação, plano, atividade|cada par numa frase||
|`tema` ausente|unidade, integração|do modelo, inválida; fixa, grava e é relida|a mesma proposta||
|"Só conversar", colado agora|integração|frase fixa|último pedido limpo||
|"Só conversar", pedido longo de rubrica|unidade|o texto que aponta o cartão, como hoje|rubrica de 200 caracteres||
|"Só conversar", colado no último pedido|integração|frase fixa|mensagem limpa||
|Redação em duas de 450|integração|nada ao modelo; "ficou bom?" recusa|sem separador||
|"Atividade sobre isso"|unidade|proposta sem `tema`|turno colado antes||
|Legítimas de `assistente-*.ts`|unidade|seguem como hoje|exceção: questão 3 após colado||
|Pedidos do achado da F6f|integração|recebem o cartão|os quatro||
|Proposta fixa na tela|e2e|texto do §3; cartão com tema em branco|sem palavra colada||
|Frase fixa na tela|e2e|mensagem do Assistente|não é `alert`||
|Volta, passo 3|integração|§4: proposta sem `tema` vira texto|rubrica intacta||
|1366×768|e2e|a página não rola|cartão aberto||
|360 px|e2e|nada rola de lado|texto colado de 600||
|Uma ação cheia; `VOCABULARIO_DE_NOTA`; axe|e2e|regras 50 e 70|proposta e frase fixa||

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

Por quem implementa.

## Mutações

Por quem implementa.

## Recomendações sem aplicar

Por quem implementa.
