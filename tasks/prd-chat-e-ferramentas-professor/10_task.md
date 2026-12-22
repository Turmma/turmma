# Tarefa 10.0 — O professor renomeia e apaga a conversa pela tela, e a de ano encerrado só se lê

**Funcionalidade:** chat-e-ferramentas-professor · **Depende de:** 3.0, 14.0
**Subagentes obrigatórios:** `privacy-guardian`, `conformidade-reviewer`, `frontend-reviewer`
**Porte:** grande

## Objetivo

No cabeçalho da conversa, o professor a renomeia ou apaga, com confirmação. A conversa de ano encerrado abre sem a caixa de pedido, também
quando o ano encerra com a tela aberta.

## Contexto necessário

- `techspec.md` §9 ("A conversa"), §7c ("Erro que não diz se gravou"); `prd.md` RF3, RF4
- `cenarios.md` §3: as linhas "renomear", "apagar", "cabeçalho a 360 px", "ano encerrado" e a releitura de "não encontrada"
- `.claude/rules/50` (itens 5 e 8); D59 em `docs/decisoes.md`
- Código: `components/ui/overlays/ConfirmDialog.tsx` e `Menu.tsx`, `Conversa.tsx`, `assistente/api/assistente.ts`,
  `memoria-do-professor.ts`

## Subtarefas

- [ ] 10.1 — "Renomear": o campo no lugar do título, "Salvar" e "Cancelar", Enter e Esc, o foco de volta
- [ ] 10.2 — "Apagar" com o `ConfirmDialog`; Início com o aviso "Conversa apagada."; `NAO_ENCONTRADO` vale como apagada
- [ ] 10.3 — "Mais ações" a 360 px
- [ ] 10.4 — Ano encerrado: a frase do RF4, sem caixa, proposta e cartão sem botão, artefato sem link
- [ ] 10.5 — O 409 com a tela aberta troca para esse estado; "Começar uma nova" leva o texto a Início pela memória da aba
- [ ] 10.6 — `docs/interface.md` 1.1
- [ ] 10.7 — Testes

## Arquivos previstos

|Arquivo|Novo ou alterado|
|---|---|
|`apps/web/src/areas/professor/assistente/`|alterado|
|`apps/web/src/areas/professor/inicio/Home.tsx`|alterado|
|`apps/web/src/areas/professor/inicio/Home.test.tsx`|alterado|
|`apps/web/src/areas/professor/ferramentas/CartaoDeFerramenta.tsx`|alterado|
|`e2e/support/assistente.ts`|alterado|
|`e2e/professor-conversa.spec.ts`|alterado|
|`docs/interface.md`|alterado|

## Testes que provam a regra

|Cenário|Tipo|O que prova|O que distingue|Caso|
|---|---|---|---|---|
|Abrir "Renomear"|e2e|campo "Nome da conversa" com o título atual|título diferente do padrão||
|Enter e Esc|unidade|Enter salva, Esc cancela|um PATCH, depois nenhum||
|"Salvar" e "Cancelar" pelo toque|e2e|renomeia sem teclado|projeto `celular`||
|"Salvar"|e2e|44 px|altura medida||
|Foco ao fechar|e2e|volta a "Renomear"; a 360 px, a "Mais ações"|salvar e cancelar||
|Nome inválido|unidade|"Escreva um nome de 1 a 80 letras.", sem PATCH|espaços, 81; 80 passa||
|Falha ao salvar|unidade|a frase, com o texto mantido|valor do campo||
|Renomeada|e2e|troca o `h1`, não a aba|os dois, depois do PATCH||
|PATCH `NAO_ENCONTRADO`|unidade|relê e mostra "não existe mais"|leitura também 404||
|Diálogo de apagar|e2e|textos do §3; foco no texto|título nele||
|"Cancelar" e "Apagar"|e2e|mesmo tamanho|caixas medidas||
|Clique duplo em "Apagar"|unidade|um DELETE só|resposta presa||
|Apagada|e2e|Início, "Conversa apagada."|foco na caixa||
|Falha ao apagar|unidade|diálogo aberto com a frase|reaberto, sem a frase||
|DELETE `NAO_ENCONTRADO`|unidade|vale como apagada|vai a Início, sem alerta||
|"Mais ações" a 360 px|e2e|44 px, com as duas ações|a 1366 px, botões à vista||
|`/conversa` sem id|unidade|sem "Renomear" nem "Apagar"|cartão aberto||
|Ano encerrado|e2e|a frase com o ano; sem caixa|`somenteLeitura`||
|Ano encerrado, histórico|unidade|proposta e cartão sem botão; artefato sem link|os dois||
|Ano encerrado; função suspensa|unidade|renomear e apagar valem|PATCH e DELETE saem||
|Ano vira com a tela aberta|e2e|o 409 troca o estado; "Começar uma nova" leva o texto|texto na caixa, fora do endereço||
|1366×768|e2e|a página não rola|ano encerrado e diálogo||
|360 px|e2e|nada rola de lado|renomeando, título de 80||
|Uma ação cheia; `VOCABULARIO_DE_NOTA`; axe|e2e|regras 50 e 70|renomeando, diálogo, ano encerrado||
|Recomeço|e2e|nome digitado e diálogo não passam adiante|segunda pessoa; PATCH atrasado; diálogo e releitura||

## Como testar

- Renomear: `Artefato.test.tsx › o foco volta ao botão "Renomear" ao salvar e ao cancelar, …`; muda o rótulo e entra Enter/Esc.
- 44 px do menu: `Menu.test.tsx:47`. Pedido preso: `rede.segurar()`.
- Estados: `e2e/professor-conversa.spec.ts › os quatro estados da conversa; …`, com `api.trocar`.
- Recomeço: `e2e/professor-artefato.spec.ts › recomeço: a professora seguinte entra pela tela, …`.
- O `ConfirmDialog` exige `resumo` e `efeito`: reparta o texto do §3.
- `npx vitest run --project unidade apps/web/src/areas/professor/assistente/Conversa.test.tsx`.
- **Telas:** professora, `/professor/conversa/:id`: "Renomear"; "Apagar"; a 360 px, "Mais ações".

## Autoconferência

As 13 perguntas do `task-template.md`, respondidas no plano.

## Fora do escopo desta tarefa

A lista (6.0).

## Divergências resolvidas nesta tarefa

Por quem implementa.

## Mutações

Por quem implementa.

## Recomendações sem aplicar

Por quem implementa.
