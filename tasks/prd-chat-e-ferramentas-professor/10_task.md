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

- [x] 10.1 — "Renomear": o campo no lugar do título, "Salvar" e "Cancelar", Enter e Esc, o foco de volta
- [x] 10.2 — "Apagar" com o `ConfirmDialog`; Início com o aviso "Conversa apagada."; `NAO_ENCONTRADO` vale como apagada
- [x] 10.3 — "Mais ações" a 360 px
- [x] 10.4 — Ano encerrado: a frase do RF4, sem caixa, proposta e cartão sem botão, artefato sem link
- [x] 10.5 — O 409 com a tela aberta troca para esse estado; "Começar uma nova" leva o texto a Início pela memória da aba
- [x] 10.6 — `docs/interface.md` 1.1
- [x] 10.7 — Testes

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

Os e2e estão em `e2e/professor-conversa-gerir.spec.ts` ("e2e"), nos projetos `chromebook` e `celular`; os de unidade, em
`apps/web/src/areas/professor/assistente/Conversa.test.tsx` ("un.").

|Cenário|Tipo|O que prova|O que distingue|Caso|
|---|---|---|---|---|
|Abrir "Renomear"|e2e|campo "Nome da conversa" com o título atual|título diferente do padrão|e2e "o campo do nome entra no lugar do título, grava pelos botões…"|
|Enter e Esc|unidade|Enter salva, Esc cancela|um PATCH, depois nenhum|un. "o campo no lugar do título traz o nome atual; Enter grava uma vez e Esc desiste sem pedido…"|
|"Salvar" e "Cancelar" pelo toque|e2e|renomeia sem teclado|projeto `celular`|e2e "o campo do nome entra no lugar do título…" (`activate` com toque)|
|"Salvar"|e2e|44 px|altura medida|e2e "o campo do nome entra no lugar do título…"|
|Foco ao fechar|e2e|volta a "Renomear"; a 360 px, a "Mais ações"|salvar e cancelar|e2e "o campo do nome entra no lugar do título…" (`voltaDoFoco`, depois de cada um)|
|Nome inválido|unidade|"Escreva um nome de 1 a 80 letras.", sem PATCH|espaços, 81; 80 passa|un. "só espaços e 81 letras mostram a frase, sem pedido; 80 letras passam"; "o campo aberto não acusa nada antes…"|
|Falha ao salvar|unidade|a frase, com o texto mantido|valor do campo|un. "a falha ao salvar fica na tela com o texto mantido…"|
|Renomeada|e2e|troca o `h1`, não a aba|os dois, depois do PATCH|e2e "o campo do nome entra no lugar do título…" (`toHaveTitle`)|
|PATCH `NAO_ENCONTRADO`|unidade|relê e mostra "não existe mais"|leitura também 404|un. "o `PATCH` que responde `NAO_ENCONTRADO` relê a conversa: apagada…"; "a falha que não é `NAO_ENCONTRADO`…"|
|Diálogo de apagar|e2e|textos do §3; foco no texto|título nele|e2e "o diálogo de apagar mostra o que sai e o que fica…"|
|"Cancelar" e "Apagar"|e2e|mesmo tamanho|caixas medidas|e2e "o diálogo de apagar mostra o que sai e o que fica…"|
|Clique duplo em "Apagar"|unidade|um DELETE só|resposta presa|un. "o clique duplo manda um pedido só, também fechando e abrindo o diálogo…"|
|Apagada|e2e|Início, "Conversa apagada."|foco na caixa|e2e "o diálogo de apagar mostra o que sai e o que fica…"|
|Falha ao apagar|unidade|diálogo aberto com a frase|reaberto, sem a frase|un. "a falha deixa o diálogo aberto com a frase, que não volta quando ele abre de novo"|
|DELETE `NAO_ENCONTRADO`|unidade|vale como apagada|vai a Início, sem alerta|un. "o `DELETE` que responde `NAO_ENCONTRADO` vale como apagada…"|
|"Mais ações" a 360 px|e2e|44 px, com as duas ações|a 1366 px, botões à vista|e2e "o campo do nome…" (medida; a 1366, sem o menu) e "o diálogo de apagar…" (o item "Apagar"); un. "no celular, as duas ações ficam em "Mais ações"…"|
|`/conversa` sem id|unidade|sem "Renomear" nem "Apagar"|cartão aberto|un. "`/conversa`, que ainda não nasceu, não tem "Renomear" nem "Apagar"…"|
|Ano encerrado|e2e|a frase com o ano; sem caixa|`somenteLeitura`|e2e "a de ano encerrado só se lê…"|
|Ano encerrado, histórico|unidade|proposta e cartão sem botão; artefato sem link|os dois|un. "só se lê: a frase com o ano, sem caixa, proposta e cartão sem botão…"|
|Ano encerrado; função suspensa|unidade|renomear e apagar valem|PATCH e DELETE saem|un. "com a função suspensa, renomear e apagar continuam valendo"|
|Ano vira com a tela aberta|e2e|o 409 troca o estado; "Começar uma nova" leva o texto|texto na caixa, fora do endereço|e2e "o ano que acaba com a tela aberta…"; un. "o 409 do envio troca a tela…"|
|1366×768|e2e|a página não rola|ano encerrado e diálogo|e2e "a de ano encerrado só se lê…" e "o diálogo de apagar…" (`conferirATela`)|
|360 px|e2e|nada rola de lado|renomeando, título de 80|e2e "o campo do nome entra no lugar do título…" (`conferirATela` com o campo de 80 aberto, no `celular`)|
|Uma ação cheia; `VOCABULARIO_DE_NOTA`; axe|e2e|regras 50 e 70|renomeando, diálogo, ano encerrado|`conferirATela` nos três: e2e "o campo do nome…", "o diálogo de apagar…" (1 cheia), "a de ano encerrado só se lê…"|
|Recomeço|e2e|nome digitado e diálogo não passam adiante|segunda pessoa; PATCH atrasado; diálogo e releitura|e2e "recomeço: o nome digitado, o `PATCH` e o `DELETE` atrasados…"; un. "a mesma conta que troca de escola…"|
|Da 1ª rodada|unidade|o fim do pedido abandonado não destrava; "Salvando…" anunciado; a memória da apagada sai; região antes do texto; turmas que falham|envio preso; ciclo e cartão preenchidos|un. "o segundo Enter com o pedido preso…", "o último pedido e o cartão da apagada…", "no Início, a região do aviso…", "a leitura das turmas que falha…"|
|Gerar pelo cartão recusado (do pedido, `TODO.md`)|unidade|apagada em outra aba: "não existe mais"; ano: só leitura|conversa de pé; rubrica; `/conversa`|un. "o gerar do cartão recusado pelo ano…", "…numa conversa apagada em outra aba…", "a recusa que vale é a da ferramenta do cartão aberto…", "em `/conversa`, o gerar recusado…"|
|Falha de outro motivo|unidade|não relê a conversa|envio e gerar|un. "o envio e o gerar que falham por outro motivo não releem a conversa"|
|Voltar a uma conversa já lida|unidade|o foco não pula; não relê sozinha|encerrada e aberta|un. "voltar a uma conversa já lida…", "voltar a uma de ano encerrado já lida…"|

## Como testar

- Renomear: `Artefato.test.tsx › o foco volta ao botão "Renomear" ao salvar e ao cancelar, …`; muda o rótulo e entra Enter/Esc.
- 44 px do menu: `Menu.test.tsx:47`. Pedido preso: `rede.segurar()`.
- Estados: `e2e/professor-conversa.spec.ts › os quatro estados da conversa; …`, com `api.trocar`.
- Recomeço: `e2e/professor-artefato.spec.ts › recomeço: a professora seguinte entra pela tela, …`.
- O `ConfirmDialog` exige `resumo` e `efeito`: reparta o texto do §3.
- `npx vitest run --project unidade apps/web/src/areas/professor/assistente/Conversa.test.tsx`.
- **Telas:** professora, `/professor/conversa/:id`: "Renomear"; "Apagar"; a 360 px, "Mais ações".

## Autoconferência

1. **Mutação por cláusula:** seção "Mutações".
2. **Texto já na tela:** "Renomear" e o rótulo do campo existem no artefato, em outra tela; "Começar uma nova", na conversa que não existe mais. Os specs que abrem a conversa (`professor-conversa*`) rodaram isolados.
3. **Segundo dado:** título diferente do padrão; 80 e 81 letras; `NAO_ENCONTRADO` com a conversa apagada e de pé; recusa em cartão de atividade e de rubrica; conversa e `/conversa`.
4. **Checagem anterior:** o 409 é respondido com a releitura ainda dizendo que a conversa é de escrita; o teste negativo de releitura usa erro que aparece na tela (e não a fila, que é outro caminho).
5. **Resultado, não forma:** a memória da aba não serve de asserção do texto levado (o Início a consome na chegada): o que se lê é a caixa. Ausências são medidas depois de `esperar()` ou de um positivo na mesma cena.
6. **Guarda nova:** não há.
7. **Comentário e texto:** `docs/interface.md` 1.1, `cenarios.md` §3 e uma linha na `techspec.md` §9 dizem o que o código faz.
8. **Divergências:** abaixo, cada uma no `cenarios.md` §3 (e a do gerar na `techspec.md` §9). `prd.md` RF3 e RF4 não dizem o contrário.
9. **Peça que já existe:** `ConfirmDialog`, `Menu`, `Page.acoes`, o esquema `renomearConversaRequestSchema`, `AVISO_DE_TEXTO_SEM_ALUNO`, `createTabStore`, `useMediaQuery`.
10. **Duas vezes e fora de ordem:** Enter repetido e clique duplo com a resposta presa; o fim do pedido abandonado, que não destrava o seguinte; a resposta atrasada depois de desistir, de trocar de conversa e de trocar de pessoa (e2e de recomeço). Os e2e novos rodaram com `--repeat-each 3 --workers 2`.
11. **Isolamento:** só web; o escopo é da API (3.0). Cada linha da tabela tem caso.
12. **Guardiões:** privacidade — nada vai a log, o título não vai à aba nem ao endereço, o texto levado fica na memória da aba, que cai na troca de sessão; conformidade — sem nota, sem decisão, recusar tem o mesmo tamanho (D59); tela — 44 px, foco, 360 px e 1366×768 medidos.
13. **Número da spec:** nenhum novo. Os limites (80, 44 px) são os do contrato e da regra 50.

Do caminho até aqui, sem mudança de regra: o texto do §3 para o apagar foi repartido entre o `resumo` ("Não dá para desfazer") e o `efeito` do
`ConfirmDialog`, como o "Como testar" pede; a Home é testada pela `Conversa.test.tsx`, que monta as duas telas, e o `Home.test.tsx` não mudou; os
e2e foram para `professor-conversa-gerir.spec.ts`, pelo teto de linhas, com o que os dois dividem em `e2e/support/professor/conversa.ts`; o caso
antigo do 409 na `Conversa.test.tsx` (a frase com o botão dentro do registro) saiu, substituído por "o 409 do envio troca a tela…"; o `h2` do
`Dialog` ganhou `break-words`, para o título de 80 letras sem espaço.

Depois da 1ª rodada: a segunda linha do quadro de apagar passou a começar em maiúscula. `grep -rn 'as mensagens saem' apps e2e docs
tasks/prd-chat-e-ferramentas-professor` acha só a frase corrida do `docs/interface.md` e a do `cenarios.md` §3, "apagar", que continuam valendo, e os
registros de `achados/`. O recomeço foi conferido contra o defeito que o revisor descreveu: com o que o apagar faz no sucesso movido para as opções da
mutação, o caso cai no endereço, no `chromebook` e no `celular`.

## Fora do escopo desta tarefa

A lista (6.0).

## Divergências resolvidas nesta tarefa

|O que mudou|Por quê|Onde está na spec (`cenarios.md`, `techspec.md`)|
|---|---|---|
|O gerar pelo cartão recusado trata como o envio: `NAO_ENCONTRADO` relê a conversa e `CONVERSA_DE_ANO_ENCERRADO` troca o estado|o `cenarios.md` §3 não previa o gerar, e a tela mostrava o erro genérico (`TODO.md`, 14.0)|`cenarios.md` §3, "não encontrada" e "ano encerrado"; `techspec.md` §9|
|O campo do nome tem a ajuda "Não escreva nome nem condição de aluno."|o título aparece grande e no projetor; é a mesma frase do renomear do artefato|`cenarios.md` §3, "renomear"|
|No ano encerrado o cartão aberto sai da tela, e o `CartaoDeFerramenta.tsx` não mudou|o cartão no formulário é só campos e botão: sem o botão, não sobra o que ler|`cenarios.md` §3, "ano encerrado"; `techspec.md` §9|
|"O texto digitado" que vai ao Início é o que a caixa mandou e a API recusou; a fala de "Só conversar" e os campos do cartão não vão|é o texto que ela deu por enviado e a API recusou; o rascunho ainda na caixa não vai, inclusive quando o ano encerra por releitura (`TODO.md`, 10.0)|`cenarios.md` §3, "ano encerrado"; `techspec.md` §9|
|O aviso de IA continua na conversa de ano encerrado, sem a caixa|as respostas seguem na tela (1ª rodada, `conformidade-reviewer`)|`cenarios.md` §3, "ano encerrado"|

## Mutações

`--faltando`: 10 linhas (79 blocos, 3 motivos). O relatório lista as do 2º e do 3º motivo; os termos do 1º saem da lista pela crase:

- **Termo de estreitamento de tipo, que sem ele não compila:** `erroDoPedido !== undefined`, `erroDoCartao !== undefined`, `ciclo?.etapa === 'falhou'` (no
  `continuarEmNova` e no atalho da rubrica), `(lido) => lido` e `conversaId === undefined` no `useGerirConversa`. O outro termo de cada linha e a linha têm
  bloco ou o 3º motivo
- **O que a ferramenta lê como termo e é o elemento desenhado, não condição:** `<AtalhoDaRubrica />`, o objeto do `setQueryData` e o `<Alert>` da Home (e,
  no 3º motivo, `<ErrorState />` e `<AvisoDeSuspensao />`)
- **Linha que só mudou de lugar**, para dentro do ramo "não encerrada" do `?:` ou depois de `!encerrada &&`: `vinculos.data`, `turma`, `suspensa`,
  `cartaoOcupaATela` e `ciclo.erro === ErrorCode.SEM_MATERIAL_DA_SERIE`. O corpo é o de antes, e os casos que já existiam o provam. A de
  `vinculos.isError` não tinha caso: ganhou "a leitura das turmas que falha…" e bloco (1ª rodada)

```mutacao
arquivo: apps/web/src/areas/professor/assistente/ArtefatoNaConversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › só se lê: a frase com o ano
- if (encerrada)
+ if (false)
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/ArtefatoNaConversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › só se lê: a frase com o ano
- {ano === undefined ? '' : ` · ${String(ano)}`}
+
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/Conversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › só se lê: a frase com o ano
- <ArtefatoNaConversa mensagem={mensagem} encerrada={encerrada} ano={resumo?.anoLetivo.ano} />
+ <ArtefatoNaConversa mensagem={mensagem} encerrada={false} ano={resumo?.anoLetivo.ano} />
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/Conversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › só se lê: a frase com o ano
- <ArtefatoNaConversa mensagem={mensagem} encerrada={encerrada} ano={resumo?.anoLetivo.ano} />
+ <ArtefatoNaConversa mensagem={mensagem} encerrada={encerrada} ano={undefined} />
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/Conversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › a da rubrica também troca a tela
- const geracaoDoCartao = useTabStore(geracaoDaFerramenta(cartaoNaMemoria?.ferramenta ?? 'atividade_objetiva', chave))
+ const geracaoDoCartao = useTabStore(geracaoDaFerramenta('atividade_objetiva', chave))
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/Conversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › o 409 do envio troca a tela
- const erroDoPedido = ciclo?.etapa === 'falhou' ? ciclo.erro : undefined
+ const erroDoPedido = ciclo?.etapa === 'falhou' ? undefined : undefined
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/Conversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › o gerar do cartão recusado pelo ano
- const erroDoCartao = geracaoDoCartao?.etapa === 'falhou' ? geracaoDoCartao.erro : undefined
+ const erroDoCartao = geracaoDoCartao?.etapa === 'falhou' ? undefined : undefined
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/Conversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › o 409 do envio troca a tela
- const recusadoPeloAno = erroDoPedido === ErrorCode.CONVERSA_DE_ANO_ENCERRADO || erroDoCartao === ErrorCode.CONVERSA_DE_ANO_ENCERRADO
+ const recusadoPeloAno = erroDoCartao === ErrorCode.CONVERSA_DE_ANO_ENCERRADO
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/Conversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › o gerar do cartão recusado pelo ano
- const recusadoPeloAno = erroDoPedido === ErrorCode.CONVERSA_DE_ANO_ENCERRADO || erroDoCartao === ErrorCode.CONVERSA_DE_ANO_ENCERRADO
+ const recusadoPeloAno = erroDoPedido === ErrorCode.CONVERSA_DE_ANO_ENCERRADO
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/Conversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › só se lê: a frase com o ano
- const encerrada = resumo?.somenteLeitura === true || recusadoPeloAno
+ const encerrada = recusadoPeloAno
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/Conversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › o 409 do envio troca a tela
- const encerrada = resumo?.somenteLeitura === true || recusadoPeloAno
+ const encerrada = resumo?.somenteLeitura === true
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/Conversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › só se lê: a frase com o ano
- const cartao = encerrada ? undefined : cartaoNaMemoria
+ const cartao = cartaoNaMemoria
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/Conversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx
- const pendente = encerrada && ciclo?.etapa === 'falhou' ? undefined : pendenteNaConversa(lidas, ciclo)
+ const pendente = ciclo?.etapa === 'falhou' ? undefined : pendenteNaConversa(lidas, ciclo)
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/Conversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › a resposta que ainda está no ar aparece pensando
- const pendente = encerrada && ciclo?.etapa === 'falhou' ? undefined : pendenteNaConversa(lidas, ciclo)
+ const pendente = encerrada ? undefined : pendenteNaConversa(lidas, ciclo)
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/Conversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › por outro motivo não releem
- const pedidoRecusado = erroDoPedido !== undefined && PEDEM_RELEITURA.includes(erroDoPedido)
+ const pedidoRecusado = erroDoPedido !== undefined
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/Conversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › por outro motivo não releem
- const cartaoRecusado = erroDoCartao !== undefined && PEDEM_RELEITURA.includes(erroDoCartao)
+ const cartaoRecusado = erroDoCartao !== undefined
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/Conversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › não lê conversa nenhuma
- if (conversaId !== undefined && (pedidoRecusado || cartaoRecusado)) void reler()
+ if ((pedidoRecusado || cartaoRecusado)) void reler()
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/Conversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › voltar a uma conversa já lida
- if (conversaId !== undefined && (pedidoRecusado || cartaoRecusado)) void reler()
+ if (conversaId !== undefined) void reler()
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/Conversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › o gerar do cartão recusado pelo ano
- if (conversaId !== undefined && (pedidoRecusado || cartaoRecusado)) void reler()
+ if (conversaId !== undefined && (pedidoRecusado)) void reler()
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/Conversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › o 409 do envio troca a tela
- if (conversaId !== undefined && (pedidoRecusado || cartaoRecusado)) void reler()
+ if (conversaId !== undefined && (cartaoRecusado)) void reler()
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/Conversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › o 409 do envio troca a tela
- if (ciclo?.etapa === 'falhou' && ciclo.erro === ErrorCode.CONVERSA_DE_ANO_ENCERRADO && ciclo.pedido.resposta === undefined) TEXTO_PARA_O_INICIO.guardar(ciclo.pedido.texto)
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/Conversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › a resposta que ainda está no ar aparece pensando
- if (ciclo?.etapa === 'falhou' && ciclo.erro === ErrorCode.CONVERSA_DE_ANO_ENCERRADO && ciclo.pedido.resposta === undefined) TEXTO_PARA_O_INICIO.guardar(ciclo.pedido.texto)
+ if (ciclo?.etapa === 'falhou' && ciclo.pedido.resposta === undefined) TEXTO_PARA_O_INICIO.guardar(ciclo.pedido.texto)
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/Conversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › não vai à caixa do Início
- if (ciclo?.etapa === 'falhou' && ciclo.erro === ErrorCode.CONVERSA_DE_ANO_ENCERRADO && ciclo.pedido.resposta === undefined) TEXTO_PARA_O_INICIO.guardar(ciclo.pedido.texto)
+ if (ciclo?.etapa === 'falhou' && ciclo.erro === ErrorCode.CONVERSA_DE_ANO_ENCERRADO) TEXTO_PARA_O_INICIO.guardar(ciclo.pedido.texto)
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/Conversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › voltar a uma de ano encerrado já lida
- if (recusadoPeloAno) fimDoAno.current?.querySelector('button')?.focus()
+ if (true) fimDoAno.current?.querySelector('button')?.focus()
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/Conversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › o 409 do envio troca a tela
- if (recusadoPeloAno) fimDoAno.current?.querySelector('button')?.focus()
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/Conversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › só se lê: a frase com o ano
- const aberta = !encerrada && perguntando === mensagem.id
+ const aberta = perguntando === mensagem.id
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/Conversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx
- const aberta = !encerrada && perguntando === mensagem.id
+ const aberta = !encerrada
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/Conversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › não lê conversa nenhuma
- <Page titulo={titulo ?? 'Conversa com o Assistente de ensino'} largura="conversa" tituloSoParaLeitor={titulo === undefined || gerir.renomeando} acoes={gerir.acoes}>
+ <Page titulo={titulo ?? 'Conversa com o Assistente de ensino'} largura="conversa" tituloSoParaLeitor={gerir.renomeando} acoes={gerir.acoes}>
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/Conversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › o campo no lugar do título traz o nome atual
- <Page titulo={titulo ?? 'Conversa com o Assistente de ensino'} largura="conversa" tituloSoParaLeitor={titulo === undefined || gerir.renomeando} acoes={gerir.acoes}>
+ <Page titulo={titulo ?? 'Conversa com o Assistente de ensino'} largura="conversa" tituloSoParaLeitor={titulo === undefined} acoes={gerir.acoes}>
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/Conversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › o campo no lugar do título traz o nome atual
- <Page titulo={titulo ?? 'Conversa com o Assistente de ensino'} largura="conversa" tituloSoParaLeitor={titulo === undefined || gerir.renomeando} acoes={gerir.acoes}>
+ <Page titulo={titulo ?? 'Conversa com o Assistente de ensino'} largura="conversa" tituloSoParaLeitor={titulo === undefined || gerir.renomeando}>
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/Conversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › a resposta que ainda está no ar aparece pensando
- {!encerrada && ciclo?.etapa === 'falhou' && ciclo.erro === ErrorCode.SEM_MATERIAL_DA_SERIE && <AtalhoDaRubrica conversa={chave} pedido={ciclo.pedido} />}
+ {ciclo?.etapa === 'falhou' && ciclo.erro === ErrorCode.SEM_MATERIAL_DA_SERIE && <AtalhoDaRubrica conversa={chave} pedido={ciclo.pedido} />}
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/Conversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › só se lê: a frase com o ano
- {encerrada ? (
+ {false ? (
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/Conversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › só se lê: a frase com o ano
- {resumo === undefined ? MENSAGENS_DE_ERRO.CONVERSA_DE_ANO_ENCERRADO : `Esta conversa é de ${String(resumo.anoLetivo.ano)}. Para continuar, comece uma nova.`}
+ {true ? MENSAGENS_DE_ERRO.CONVERSA_DE_ANO_ENCERRADO : `Esta conversa é de ${String(resumo.anoLetivo.ano)}. Para continuar, comece uma nova.`}
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/Conversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › o diálogo diz o que sai e o que fica
- {gerir.dialogo}
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/GerirConversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › só espaços e 81 letras mostram a frase
- if (conferido.success) aoSalvar(conferido.data.titulo)
+ aoSalvar(conferido.data?.titulo ?? nome)
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/GerirConversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › o campo no lugar do título traz o nome atual
- if (evento.key !== 'Escape') return
+ if (false) return
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/GerirConversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › o campo aberto não acusa nada antes
- erro={tentou && !conferido.success ? 'Escreva um nome de 1 a 80 letras.' : undefined}
+ erro={!conferido.success ? 'Escreva um nome de 1 a 80 letras.' : undefined}
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/GerirConversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › só espaços e 81 letras mostram a frase
- erro={tentou && !conferido.success ? 'Escreva um nome de 1 a 80 letras.' : undefined}
+ erro={tentou ? 'Escreva um nome de 1 a 80 letras.' : undefined}
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/GerirConversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › a falha ao salvar fica na tela
- {falhou ? 'Não foi possível renomear. Tente de novo.' : ''}
+ {false ? 'Não foi possível renomear. Tente de novo.' : ''}
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/GerirConversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › o segundo Enter com o pedido preso
- {salvando ? 'Salvando…' : 'Salvar'}
+ {false ? 'Salvando…' : 'Salvar'}
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/GerirConversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › voltar a uma conversa já lida
- if (!focoPendente.current) return
+
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/GerirConversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › e o título novo vale antes de a releitura voltar
- cliente.setQueryData(conversaDoAssistenteQueryOptions(id).queryKey, (lido) => lido && { ...lido, pages: lido.pages.map((pagina) => ({ ...pagina, conversa: renomeada })) })
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/GerirConversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › o segundo Enter com o pedido preso
  function save(id: string, nome: string): void {
- if (noAr.current !== undefined) return
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/GerirConversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › relê a conversa: apagada
- if (codigoDoErro(erro) === ErrorCode.NAO_ENCONTRADO) reler()
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/GerirConversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › não relê a conversa
- if (codigoDoErro(erro) === ErrorCode.NAO_ENCONTRADO) reler()
+ reler()
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/GerirConversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › o segundo Enter com o pedido preso
  mutacao.reset()
- noAr.current = undefined
  definirAberto(false)
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/GerirConversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › a falha que não é
  cliente.setQueryData(conversaDoAssistenteQueryOptions(id).queryKey, (lido) => lido && { ...lido, pages: lido.pages.map((pagina) => ({ ...pagina, conversa: renomeada })) })
  void cliente.invalidateQueries({ queryKey: CONVERSA_QUERY_KEY })
  },
  onSettled: (_resposta, _erro, pedido) => {
- if (noAr.current === pedido) noAr.current = undefined
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/GerirConversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › o segundo Enter com o pedido preso
- if (noAr.current === pedido) noAr.current = undefined
+ noAr.current = undefined
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/GerirConversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › o segundo Enter com o pedido preso
- {salvando ? 'Salvando…' : ''}
+ {''}
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/GerirConversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › o último pedido e o cartão da apagada
- cicloDaConversa(id).guardar(undefined)
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/GerirConversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › o último pedido e o cartão da apagada
- cartaoDaConversa(id).guardar(undefined)
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/Conversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › só se lê: a frase com o ano
  {/* As respostas da IA seguem na tela para ler: o aviso continua, sem a caixa (regra 70, item 4a). */}
- <AvisoDeIA />
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/Conversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › a leitura das turmas que falha
- {vinculos.isError && <ErrorState erro={vinculos.error} tentando={vinculos.isFetching} aoTentarDeNovo={() => void vinculos.refetch({ cancelRefetch: false })} />}
```

```mutacao
arquivo: apps/web/src/areas/professor/inicio/Home.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › a região do aviso existe vazia
- return { avisar, texto: chegada.texto }
+ return { avisar: chegada.apagada, texto: chegada.texto }
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/GerirConversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › a falha ao salvar fica na tela
  focoPendente.current = true
- mutacao.reset()
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/GerirConversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › e o título novo vale antes de a releitura voltar
  cliente.setQueryData(conversaDoAssistenteQueryOptions(id).queryKey, (lido) => lido && { ...lido, pages: lido.pages.map((pagina) => ({ ...pagina, conversa: renomeada })) })
- void cliente.invalidateQueries({ queryKey: CONVERSA_QUERY_KEY })
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/GerirConversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › a apagada sai do cache
- cliente.removeQueries({ queryKey: conversaDoAssistenteQueryOptions(id).queryKey })
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/GerirConversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › a apagada sai do cache
  cartaoDaConversa(id).guardar(undefined)
- void cliente.invalidateQueries({ queryKey: CONVERSA_QUERY_KEY })
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/GerirConversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › o clique duplo manda um pedido só
- if (!noAr.current) mutacao.reset()
+ mutacao.reset()
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/GerirConversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › a falha deixa o diálogo aberto
- if (!noAr.current) mutacao.reset()
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/GerirConversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › o clique duplo manda um pedido só
  function confirmar(id: string): void {
- if (noAr.current) return
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/GerirConversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › a falha deixa o diálogo aberto
  cartaoDaConversa(id).guardar(undefined)
  void cliente.invalidateQueries({ queryKey: CONVERSA_QUERY_KEY })
  },
  onSettled: () => {
- noAr.current = false
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/GerirConversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › o diálogo diz o que sai e o que fica
- CONVERSA_APAGADA.guardar(true)
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/GerirConversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › o diálogo diz o que sai e o que fica
  CONVERSA_APAGADA.guardar(true)
- FOCAR_A_CAIXA.guardar(true)
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/GerirConversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › o diálogo diz o que sai e o que fica
- navegar(PROFESSOR_ROUTES.novaConversa, { replace: true })
+ navegar(PROFESSOR_ROUTES.novaConversa)
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/GerirConversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › que ainda não nasceu, não tem
- if (conversaId === undefined || titulo === undefined) return { renomeando: false, acoes: undefined, dialogo: null }
+ if (conversaId === undefined) return { renomeando: false, acoes: undefined, dialogo: null }
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/GerirConversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › o campo no lugar do título traz o nome atual
- const acoes = nome.aberto ? (
+ const acoes = false ? (
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/GerirConversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › no celular, as duas ações ficam em
- {aLargura ? (
+ {true ? (
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/GerirConversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › no celular, as duas ações ficam em
- <Menu rotulo="Mais ações" icone={Ellipsis} soIcone alinhamento="fim" itens={ACOES_NO_CELULAR} aoEscolher={(acao) => (acao === 'renomear' ? nome.open() : exclusao.open())} />
+ <Menu rotulo="Mais ações" icone={Ellipsis} soIcone alinhamento="fim" itens={ACOES_NO_CELULAR} aoEscolher={(acao) => (acao !== 'renomear' ? nome.open() : exclusao.open())} />
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/GerirConversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › o diálogo diz o que sai e o que fica
- const dialogo = exclusao.confirmando ? (
+ const dialogo = false ? (
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/GerirConversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › a falha deixa o diálogo aberto
- {...(exclusao.falhou ? { falha: 'Não foi possível apagar. Tente de novo.' } : {})}
+ {...(false ? { falha: 'Não foi possível apagar. Tente de novo.' } : {})}
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/api/assistente.ts
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › a falha deixa o diálogo aberto
- if (codigoDoErro(erro) !== ErrorCode.NAO_ENCONTRADO) throw erro
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/api/assistente.ts
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › vale como apagada
- if (codigoDoErro(erro) !== ErrorCode.NAO_ENCONTRADO) throw erro
+ throw erro
```

```mutacao
arquivo: apps/web/src/areas/professor/inicio/Home.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › o diálogo diz o que sai e o que fica
- if (!chegada.apagada) return
```

```mutacao
arquivo: apps/web/src/areas/professor/inicio/Home.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › o diálogo diz o que sai e o que fica
- CONVERSA_APAGADA.guardar(undefined)
```

```mutacao
arquivo: apps/web/src/areas/professor/inicio/Home.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › o 409 do envio troca a tela
- TEXTO_PARA_O_INICIO.guardar(undefined)
```

```mutacao
arquivo: apps/web/src/areas/professor/inicio/Home.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › o diálogo diz o que sai e o que fica
- {chegada.avisar && <Alert tom="certo">Conversa apagada.</Alert>}
+ {<Alert tom="certo">Conversa apagada.</Alert>}
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/CaixaDoAssistente.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › o 409 do envio troca a tela
- const [texto, definirTexto] = useState(textoInicial)
+ const [texto, definirTexto] = useState('')
```

```mutacao
arquivo: apps/web/src/components/ui/overlays/Dialog.tsx
teste: e2e/professor-conversa-gerir.spec.ts › com os dois botões do mesmo tamanho
falha: caixaDoDialogo.scrollWidth - caixaDoDialogo.clientWidth
- <h2 id={idDoTitulo} className="t-secao break-words">
+ <h2 id={idDoTitulo} className="t-secao">
```

## Recomendações sem aplicar

- O aviso "não escreva nome de aluno" na **caixa de pedido** (`privacy-guardian`, `TODO.md`, "avaliar junto da 10.0"): não entrou, porque é texto de
  tela que nenhuma subtarefa nem o `cenarios.md` §3 pede. Fica no `TODO.md`, com o dono.

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| privacy-guardian 1ª | Aviso "não escreva nome de aluno" na caixa de pedido | `TODO.md`, já registrado, dono Joaquim |
| privacy-guardian 1ª | "nas próximas noites" no lugar de "na próxima noite" | `TODO.md` (Joaquim): o texto é o fixado no `cenarios.md` §3, "apagar" |
| conformidade-reviewer 1ª | "Criado nesta conversa" na linha do artefato de ano encerrado | Recusada: o `prd.md` ("Virada do ano no meio de uma conversa") e o `cenarios.md` §3, "ano encerrado", pedem título, tipo e ano; mudar passa pela spec. `TODO.md` |
| infra-guardian 1ª | Não reler as páginas da conversa ao renomear (`refetchType: 'none'`) | Tarefa 6.0, que cria a lista e a relê depois de renomear (subtarefa 6.5) |
| infra-guardian 1ª, frontend-reviewer 1ª | Abortar o `PATCH` ao cancelar; desligar "Cancelar" com o pedido no ar, ou dizer que já foi enviado | `TODO.md` (Joaquim): muda o comportamento; o `ConfirmDialog` já age assim no produto |
| infra-guardian 1ª | k6 não lê a conversa por id | `TODO.md`, já registrado |
| frontend-reviewer 1ª | Avisar na frase do ano que o texto escrito vai junto; o texto se perde se ela sair pelo "Início" da lateral | `TODO.md` (Joaquim): a frase é a do RF4, e o `cenarios.md` §3 leva o texto por "Começar uma nova" |
| frontend-reviewer 1ª, revisor-geral 1ª | O texto levado se perde sem turma confirmada no ano novo | `TODO.md` (Joaquim): muda o que a chegada ao Início consome |
| frontend-reviewer 1ª | "Mais ações" ao lado do título no celular | `TODO.md`: muda o cabeçalho da `Page`, peça dividida |
| revisor-geral 1ª | Levar o rascunho e focar "Começar uma nova" quando o ano encerra por releitura | `TODO.md` (Joaquim): o `cenarios.md` §3 leva "o texto que a caixa mandou" |
| revisor-geral 1ª | "Só conversar" recusado pelo ano continua marcado como escolhido | `TODO.md`: o RF4 está cumprido (sem botão) |
| test-engineer 1ª | Voltar à conversa que recebeu o 409 puxa o foco e leva o texto de novo: decidir e escrever o caso | `TODO.md` (Joaquim): falta decidir o comportamento |
| revisor-geral 2ª, infra-guardian 2ª | Apagar relê a conversa recém-apagada: limpar o ciclo e o cartão depois do `removeQueries`, com a tela montada, recria a consulta (leituras de 1 para 2, e "Carregando a conversa…" antes do Início). Sugerido: limpar a memória e o cache depois da navegação, ou antes do `removeQueries`, e conferir as leituras no caso "o último pedido e o cartão da apagada…" | `TODO.md` (Implementador, em `/corrigir`): defeito pequeno que entrou com o item 5 da ordem da 1ª rodada |
| privacy-guardian 2ª, revisor-geral 2ª | `geracaoDaFerramenta(ferramenta, id)` continua na memória da aba depois de apagar | `TODO.md`, junto da linha acima |
| privacy-guardian 2ª | "na próxima noite" no diálogo de apagar | `TODO.md`, já registrado, com dono |
| frontend-reviewer 2ª | O `AvisoDeIA` do ano encerrado começa 8 px à direita da frase e do botão (`Conversa.tsx`) | `TODO.md` |
| revisor-geral 2ª | Quebrar a linha longa em `docs/interface.md:194` | Tarefa 6.0, que altera o `docs/interface.md` (subtarefa 6.6) |
| test-engineer 2ª | No e2e de recomeço, um sinal explícito de que o Início montou (`toHaveURL` ou a saudação) antes da ausência do aviso | `TODO.md` |
| test-engineer 2ª | Conferir uma vez o e2e com só `CONVERSA_APAGADA.guardar(true)` movido para as opções da mutação, e anotar o resultado | `TODO.md` |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-12-23 09:31:28 | 2026-12-23 09:32:25 | `privacy-guardian` | 1 | APROVADO | a2c289cc21aef1f35 |
| 2026-12-23 09:32:01 | 2026-12-23 09:32:46 | `tenancy-guardian` | 1 | APROVADO | af88e64a1dfdd5cb5 |
| 2026-12-23 09:31:35 | 2026-12-23 09:32:49 | `conformidade-reviewer` | 1 | APROVADO | aeee1133a04b892f2 |
| 2026-12-23 09:32:08 | 2026-12-23 09:33:03 | `infra-guardian` | 1 | APROVADO | a36eef49bba8191ff |
| 2026-12-23 09:31:42 | 2026-12-23 09:33:26 | `frontend-reviewer` | 1 | APROVADO | a95180dcfd601967f |
| 2026-12-23 09:31:55 | 2026-12-23 09:33:27 | `revisor-geral` | 1 | APROVADO | a303253ebff378e19 |
| 2026-12-23 09:31:48 | 2026-12-23 09:34:06 | `test-engineer` | 1 | REPROVADO | a4cb616cfc44fb4f0 |
| 2026-12-23 10:06:06 | 2026-12-23 10:06:48 | `privacy-guardian` | 2 | APROVADO | a3483f6875dfb50c8 |
| 2026-12-23 10:06:13 | 2026-12-23 10:06:59 | `conformidade-reviewer` | 2 | APROVADO | ad4b3aa6b196042ff |
| 2026-12-23 10:06:47 | 2026-12-23 10:07:09 | `tenancy-guardian` | 2 | APROVADO | a39d4fb9fe3f8c6df |
| 2026-12-23 10:06:32 | 2026-12-23 10:07:25 | `test-engineer` | 2 | APROVADO | ae25c4dc5210a9191 |
| 2026-12-23 10:06:21 | 2026-12-23 10:07:41 | `frontend-reviewer` | 2 | APROVADO | a5adb733dea276728 |
| 2026-12-23 10:06:40 | 2026-12-23 10:07:58 | `revisor-geral` | 2 | APROVADO | a8386b80eb167356b |
| 2026-12-23 10:06:55 | 2026-12-23 10:07:59 | `infra-guardian` | 2 | APROVADO | a1e3b8aecc68615e7 |
