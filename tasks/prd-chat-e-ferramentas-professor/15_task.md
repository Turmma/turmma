# Tarefa 15.0 — O cartão aberto em `/conversa` não se perde quando a conversa do pedido nasce

**Funcionalidade:** chat-e-ferramentas-professor · **Depende de:** 10.0
**Subagentes obrigatórios:** `privacy-guardian`, `conformidade-reviewer`, `frontend-reviewer`, `tenancy-guardian`, `infra-guardian`
**Porte:** pequeno

## Objetivo

No `202` do pedido, a professora não perde o cartão que está gerando nem o que digitou, e o aviso do artefato vale em todo
estado. Entram o prazo dito ao apagar e a recusa por tamanho com outro texto na caixa.

## Contexto necessário

- `techspec.md` §9; `prd.md` RF2, RF7; `.claude/rules/50`; `docs/interface.md` 1.1
- `cenarios.md` §3, as linhas (15.0): trazem os textos exatos
- Decisões do Joaquim de 23/12/2026 (`TODO.md`, 14.0, 10.0, 7.0). A da 14.0 troca a 1ª linha de "Divergências" do `14_task.md`
- Código, em `apps/web/src/areas/professor/assistente/`:
  - `memoria-do-professor.ts`, `guardarNaConversa`: decide se o cartão passa
  - `Conversa.tsx`, o `useLayoutEffect` que chama `aoNascer`: hoje troca o endereço sempre
  - O digitado se perde porque o cartão sai de `CONVERSA_NOVA` num desenho e a tela lê o da conversa no seguinte: ele desmonta

## Subtarefas

- [x] 15.1 — O cartão que já mandou gerar segura o endereço, com a linha e o link, até ela o fechar
- [x] 15.2 — O cartão sem gerar passa à conversa que nasce sem remontar, com o digitado
- [x] 15.3 — O aviso da linha do artefato; `git grep "É um rascunho"` em `apps/`, `e2e/` e `docs/`, e o docblock de `ArtefatoNaConversa.tsx`
- [x] 15.4 — O diálogo de apagar: "nas próximas noites"; `git grep "na próxima noite"` nas mesmas pastas
- [x] 15.5 — Recusa por tamanho com outro texto na caixa: ele fica, e a frase, constante junto de `FalhaDoPedido`, fala do pedido anterior
- [x] 15.6 — `docs/interface.md` 1.1: geração do cartão, endereço no `202`, aviso, apagar e a recusa da 15.5 (o limite de 600 é da 9.0)
- [x] 15.7 — Testes

## Arquivos previstos

|Arquivo|Novo ou alterado|
|---|---|
|`apps/web/src/areas/professor/assistente/memoria-do-professor.ts`|alterado|
|`apps/web/src/areas/professor/assistente/Conversa.tsx`|alterado|
|`apps/web/src/areas/professor/assistente/Conversa.test.tsx`|alterado|
|`apps/web/src/areas/professor/assistente/ArtefatoNaConversa.tsx`|alterado|
|`apps/web/src/areas/professor/assistente/CaixaDoAssistente.tsx`|alterado|
|`apps/web/src/areas/professor/assistente/GerirConversa.tsx`|alterado|
|`apps/web/src/areas/professor/comum/avisos.tsx`|alterado|
|`e2e/professor-conversa.spec.ts`|alterado|
|`e2e/professor-conversa-geracao.spec.ts`|alterado|
|`e2e/professor-conversa-gerir.spec.ts`|alterado|
|`e2e/support/professor-flow.ts`|alterado|
|`docs/interface.md`|alterado|

## Testes que provam a regra

|Cenário|Tipo|O que prova|O que distingue|Caso|
|---|---|---|---|---|
|`202` com o cartão gerando|e2e|segue em `/conversa`, com "Gerando…"|a linha e o link|`professor-conversa-geracao.spec.ts › o `202` com o cartão gerando…`; `Conversa.test.tsx › o cartão que já mandou gerar em `/conversa` segura o endereço…`|
|`202` com o resultado no cartão|unidade|não troca|etapa `concluida`|`Conversa.test.tsx › o `202` que chega com o resultado no cartão não troca o endereço`|
|`202` com a geração em falha|unidade|não troca; "Tentar de novo" no cartão|etapa `falhou`|`Conversa.test.tsx › o `202` que chega com a geração em falha não troca o endereço`|
|Foco no `202`|e2e|continua no cartão|elemento ativo|`professor-conversa-geracao.spec.ts › o `202` com o cartão gerando…`|
|Link da linha|e2e|abre a conversa do pedido|id do `202`|`professor-conversa-geracao.spec.ts › o `202` com o cartão gerando…`|
|Link da linha|e2e|44 px|altura|`professor-conversa-geracao.spec.ts › o `202` com o cartão gerando…`|
|"Editar os campos"|unidade|a tela fica, com a linha|geração esquecida|`Conversa.test.tsx › "Editar os campos" deixa a linha, e fechar o cartão leva à conversa…`|
|Fechar o cartão|unidade|endereço da conversa, por `replace`|histórico|`Conversa.test.tsx › "Editar os campos" deixa a linha, e fechar o cartão…` (histórico)|
|Fechar o cartão|unidade|foco na caixa|elemento ativo|`Conversa.test.tsx › "Editar os campos" deixa a linha, e fechar o cartão…` (foco)|
|`202` com ela em Início|unidade|"Voltar ao pedido": cartão e linha|fora de `/conversa`|`Conversa.test.tsx › quem estava em Início quando o `202` chegou volta…`|
|Pedido novo; outro cartão|unidade|a linha some|um caso cada|`Conversa.test.tsx › com a linha à vista, um pedido novo a tira`; `… outro cartão a tira`|
|Digitado na Rubrica|unidade|o enunciado continua|sem gerar|`Conversa.test.tsx › … passa com ele à conversa que nasce, sem remontar, com o enunciado digitado`|
|Digitado na Atividade|unidade|o tema continua|diferente do inicial|`Conversa.test.tsx › o tema digitado na Atividade continua…`|
|Gerar depois de passar|unidade|`conversaId` novo|sem remontar|`Conversa.test.tsx › o tema digitado na Atividade continua…`; `… com o enunciado digitado`|
|Aviso do artefato|unidade|frase nova, só com link|com id e sem id|`Conversa.test.tsx › com o id, o título, a ferramenta, o aviso de que foi feito pela IA…`|
|1366×768|e2e|a página não rola|linha e cartão gerando|`professor-conversa-geracao.spec.ts › o `202` com o cartão gerando…`|
|360 px|e2e|nada rola de lado|linha e cartão|`professor-conversa-geracao.spec.ts › o `202` com o cartão gerando…`|
|Uma ação cheia; `VOCABULARIO_DE_NOTA`; axe|e2e|regras 50 e 70|linha à vista|`professor-conversa-geracao.spec.ts › o `202` com o cartão gerando…`|
|Segunda pessoa|e2e|sem linha nem cartão|`202` atrasado, já lido|`professor-conversa.spec.ts › a segunda professora, na mesma aba…`|
|Diálogo de apagar|unidade, e2e|"nas próximas noites"|texto inteiro|`Conversa.test.tsx › o diálogo diz o que sai e o que fica…`; `professor-conversa-gerir.spec.ts › o diálogo de apagar mostra o que sai e o que fica…`|
|422 com outro texto na caixa|unidade|ele fica; frase do anterior|caixa vazia: o recusado volta, frase do RF7|`Conversa.test.tsx › o que ela escreveu enquanto o pedido estava no ar não é trocado pelo recusado`; `… na conversa: a mesma frase…` (caixa vazia)|
|O texto novo passa de 600|unidade|duas frases: conversa e caixa|antes e depois do 422|`Conversa.test.tsx › o texto novo que passa de 600 antes do 422…` e `… depois do 422…`|
|Enviar o texto novo|unidade|a frase do anterior sai|segundo envio aceito|`Conversa.test.tsx › enviar o texto novo tira a frase do pedido anterior`|
|Frase do pedido anterior na tela|unidade|a tela vai até o fim já com ela|a frase que estava em cada rolagem|`Conversa.test.tsx › a tela vai até o fim já com a frase do pedido anterior…`|
|Sair e voltar depois do 422|unidade|o recusado volta, com a frase do RF7|caixa vazia|`Conversa.test.tsx › o recusado que não voltou, porque ela já escrevia outro…`|

## Como testar

- Não trocar: `Conversa.test.tsx › o cartão que já mandou gerar em /conversa fica lá…`; o caso inverte.
- Digitado: `… › o cartão aberto em /conversa enquanto o pedido espera o 202 passa…`; digite **antes** de `presas.liberar`. Mutação
  nova: `[conversa]` no `useCallback` de `useGeracaoDaFerramenta`.
- Fora de `/conversa`: `… › o 202 que chega depois de ela sair…`.
- Recomeço: `e2e/professor-conversa.spec.ts › a segunda professora, na mesma aba, …`, com `soltarEEsperarO202Lido`; o cartão gera antes de sair. Medidas: `conferirATela`.
- Recusa: `Conversa.test.tsx › o que ela escreveu enquanto o pedido estava no ar…`; a frase esperada muda. Parta da correção
  `2026-12-23-recusa-por-tamanho-na-caixa`: o caso dela `a recusa que chega com a caixa já acima de 600…` passa a dois alertas. O recusado que
  já voltou e ela apagou não muda a frase.
- 15.2, caminho não executado: com `CONVERSA_NOVA` sem cartão, a tela lê o da `nascida`.
- `npx vitest run --project unidade apps/web/src/areas/professor/assistente/Conversa.test.tsx`; `node tools/ci/e2e.ts --manter-ambiente e2e/professor-conversa.spec.ts`.
- **Telas:** professora, `/professor/conversa` com a linha e "Gerando…", e com a frase do pedido anterior; `/professor/conversa/:id`: linha do artefato e diálogo de apagar.

## Autoconferência

1. Blocos em "Mutações"; o que ficou sem bloco tem o motivo lá.
2. `grep` em `e2e/` dos textos novos: só os três specs desta tarefa os citam.
3. Aviso: artefato com id e sem id. Recusa: caixa vazia, com outro texto e acima de 600. Linha: cartão gerando, com resultado, em falha e sem gerar; apagar a conversa do pedido e outra.
4. O cartão só gera depois de o pedido sair, e o `202` é solto depois de a geração deixar `enviando`.
5. A ausência da linha na passagem é medida pelos nós que entraram na tela (`MutationObserver`), e a segunda professora só afirma ausência depois de o `202` ser lido.
6. Sem guarda nova.
7. Docblocks de `ArtefatoNaConversa`, `Conversa`, `CaixaDoAssistente` e `memoria-do-professor` revistos com o código.
8. Duas linhas na tabela de divergências, escritas na `techspec.md` e no `cenarios.md`; o `prd.md` RF7 diz o mesmo que a frase nova. Buscas das subtarefas 15.3 e 15.4: `git grep -n "É um rascunho" -- apps e2e docs` e `git grep -n "na próxima noite" -- apps e2e docs` voltam vazias.
9. Reuso: `buttonVariants`, `caminhoDaConversaDoProfessor`, `FalhaDoPedido`, `CONVERSA_NASCIDA`.
10. `202` fora de ordem, depois de ela sair e de a sessão mudar: casos que já existem, mais o de Início com a linha.
11. Tela sem repository: o isolamento é o recomeço pela segunda pessoa (e2e).
12. Privacidade: nada novo na memória além da marca que já existia, esvaziada com a sessão. Conformidade: o aviso diz que a IA fez e pede revisão. Frontend: alvo de 44 px, 360 px, 1366 × 768, foco.
13. Sem número medido novo.

## Fora do escopo desta tarefa

Ligar à conversa o que o cartão de `/conversa` gerou; limite de geração por professora.

## Divergências resolvidas nesta tarefa

|Divergência|Motivo|Onde está na spec|
|---|---|---|
|Apagar a conversa do pedido (`esquecerConversa`) esquece `CONVERSA_NASCIDA`, e a linha sai|A marca agora fica na memória enquanto o cartão está aberto; sem isto o link levaria a uma conversa apagada|`techspec.md` §9 (15.0); `cenarios.md` §3, linha do cartão que já mandou gerar|
|Com o foco dentro do cartão, a mudança na conversa não a rola até o fim|O `202` muda a marca do fim e levaria a professora para longe do campo que ela escreve; o `cenarios.md` diz que o cartão e o foco ficam onde estão|`techspec.md` §9 (15.0); `cenarios.md` §3, a mesma linha|

## Mutações

--faltando: 1 linha (29 blocos, 3 motivos)

Sem bloco:

- `recusaDoAnterior !== undefined`: sem o termo, `undefined === undefined` vale sem pedido nenhum, e nada na tela depende disso, porque a frase pede `pendente.erro`; o termo existe para o nome dizer a verdade.
- `[conversaId, nascida, seguraOEndereco, semMotivo, aoNascer, navegar]`: `seguraOEndereco` está na lista pela regra de dependências do hook; tirá-la não muda a tela, porque ao fechar o cartão `semMotivo` muda junto e o efeito roda do mesmo jeito.
- `const escolhas = useTabStore(ESCOLHAS_DAS_PROPOSTAS) ?? {}`: a linha só mudou de lugar.

```mutacao
arquivo: apps/web/src/areas/professor/assistente/Conversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › sem remontar, com o enunciado digitado
falha: toBe(regiao)
- const lugarDoCartao = conversaId ?? (cartaoDaNova === undefined ? (nascida ?? CONVERSA_NOVA) : CONVERSA_NOVA)
+ const lugarDoCartao = conversaId ?? CONVERSA_NOVA
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/Conversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › segura o endereço quando a conversa nasce
- const lugarDoCartao = conversaId ?? (cartaoDaNova === undefined ? (nascida ?? CONVERSA_NOVA) : CONVERSA_NOVA)
+ const lugarDoCartao = conversaId ?? nascida ?? CONVERSA_NOVA
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/memoria-do-professor.ts
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › o tema digitado na Atividade continua
- const enviar = useCallback((pedido: PedidoDeFerramenta, chaveEnvio: string) => sendPedidoDeFerramenta(pedido, chaveEnvio, conversa), [conversa])
+ const enviar = useCallback((pedido: PedidoDeFerramenta, chaveEnvio: string) => sendPedidoDeFerramenta(pedido, chaveEnvio, conversa), [])
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/Conversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › segura o endereço quando a conversa nasce
- if (seguraOEndereco) return
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/Conversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › sem remontar, com o enunciado digitado
falha: toEqual([])
- if (secaoDoCartao.current?.contains(document.activeElement) === true) return
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/Conversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › segura o endereço quando a conversa nasce
falha: queryByText(LINHA)).toBeNull()
- {conversaId === undefined && seguraOEndereco && nascida !== undefined && <LinhaDaConversaDoPedido conversaId={nascida} />}
+ { seguraOEndereco && nascida !== undefined && <LinhaDaConversaDoPedido conversaId={nascida} />}
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/Conversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › sem remontar, com o enunciado digitado
falha: toBe(false)
- {conversaId === undefined && seguraOEndereco && nascida !== undefined && <LinhaDaConversaDoPedido conversaId={nascida} />}
+ {conversaId === undefined &&  nascida !== undefined && <LinhaDaConversaDoPedido conversaId={nascida} />}
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/Conversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › segura o endereço quando a conversa nasce
falha: queryByText(LINHA)).toBeNull()
- {conversaId === undefined && seguraOEndereco && nascida !== undefined && <LinhaDaConversaDoPedido conversaId={nascida} />}
+ {conversaId === undefined && seguraOEndereco &&  <LinhaDaConversaDoPedido conversaId={nascida} />}
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/Conversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › segura o endereço quando a conversa nasce
- {conversaId === undefined && seguraOEndereco && nascida !== undefined && <LinhaDaConversaDoPedido conversaId={nascida} />}
+ {conversaId === undefined && seguraOEndereco && nascida !== undefined && null}
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/Conversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › segura o endereço quando a conversa nasce
- {conversaId === undefined && seguraOEndereco && nascida !== undefined && <LinhaDaConversaDoPedido conversaId={nascida} />}
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/Conversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › não é trocado pelo recusado
- {pendente?.erro !== undefined && falhaNaConversa && <FalhaDoPedido erro={pendente.erro} funcao="conversa_e_ferramentas" pedidoAnterior={doPedidoAnterior} aoTentarDeNovo={retryDoPedido} />}
+ {pendente?.erro !== undefined && falhaNaConversa && null}
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/Conversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › com o pedido no ar não há
falha: toBeNull()
- {pendente?.erro !== undefined && falhaNaConversa && <FalhaDoPedido erro={pendente.erro} funcao="conversa_e_ferramentas" pedidoAnterior={doPedidoAnterior} aoTentarDeNovo={retryDoPedido} />}
+ {pendente !== undefined &&  falhaNaConversa && <FalhaDoPedido erro={pendente.erro} funcao="conversa_e_ferramentas" pedidoAnterior={doPedidoAnterior} aoTentarDeNovo={retryDoPedido} />}
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/Conversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › passar de 600 deixa a frase num
- {pendente?.erro !== undefined && falhaNaConversa && <FalhaDoPedido erro={pendente.erro} funcao="conversa_e_ferramentas" pedidoAnterior={doPedidoAnterior} aoTentarDeNovo={retryDoPedido} />}
+ {pendente?.erro !== undefined  && <FalhaDoPedido erro={pendente.erro} funcao="conversa_e_ferramentas" pedidoAnterior={doPedidoAnterior} aoTentarDeNovo={retryDoPedido} />}
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/Conversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › deixa duas frases
- const falhaNaConversa = doPedidoAnterior || ciclo?.chaveEnvio !== recusaDitaNaCaixa
+ const falhaNaConversa = ciclo?.chaveEnvio !== recusaDitaNaCaixa
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/Conversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › outra falha não devolve o texto
- const falhaNaConversa = doPedidoAnterior || ciclo?.chaveEnvio !== recusaDitaNaCaixa
+ const falhaNaConversa = doPedidoAnterior
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/Conversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › não é trocado pelo recusado
- const doPedidoAnterior = recusaDoAnterior !== undefined && ciclo?.chaveEnvio === recusaDoAnterior
+ const doPedidoAnterior = false
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/Conversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › a falha do envio seguinte é a dela
falha: toBe(MENSAGENS_DE_ERRO.IA_ORCAMENTO_ESGOTADO)
- const doPedidoAnterior = recusaDoAnterior !== undefined && ciclo?.chaveEnvio === recusaDoAnterior
+ const doPedidoAnterior = recusaDoAnterior !== undefined
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/Conversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › não é trocado pelo recusado
- <CaixaDoAssistente turmas={turmas} turma={turma} conversa={chave} start={startNestaConversa} respondendo={emCurso(ciclo)} desligada={suspensa || cartaoOcupaATela} aoDizerARecusa={definirRecusaDitaNaCaixa} aoManterOutroTexto={definirRecusaDoAnterior} />
+ <CaixaDoAssistente turmas={turmas} turma={turma} conversa={chave} start={startNestaConversa} respondendo={emCurso(ciclo)} desligada={suspensa || cartaoOcupaATela} aoDizerARecusa={definirRecusaDitaNaCaixa} aoManterOutroTexto={undefined} />
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/Conversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › a caixa desligada e o menu
- <CaixaDoAssistente turmas={turmas} turma={turma} conversa={chave} start={startNestaConversa} respondendo={emCurso(ciclo)} desligada={suspensa || cartaoOcupaATela} aoDizerARecusa={definirRecusaDitaNaCaixa} aoManterOutroTexto={definirRecusaDoAnterior} />
+ <CaixaDoAssistente turmas={turmas} turma={turma} conversa={chave} start={startNestaConversa} respondendo={emCurso(ciclo)} desligada={cartaoOcupaATela} aoDizerARecusa={definirRecusaDitaNaCaixa} aoManterOutroTexto={definirRecusaDoAnterior} />
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/Conversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › o cartão que abre recebe o foco
- <CaixaDoAssistente turmas={turmas} turma={turma} conversa={chave} start={startNestaConversa} respondendo={emCurso(ciclo)} desligada={suspensa || cartaoOcupaATela} aoDizerARecusa={definirRecusaDitaNaCaixa} aoManterOutroTexto={definirRecusaDoAnterior} />
+ <CaixaDoAssistente turmas={turmas} turma={turma} conversa={chave} start={startNestaConversa} respondendo={emCurso(ciclo)} desligada={suspensa} aoDizerARecusa={definirRecusaDitaNaCaixa} aoManterOutroTexto={definirRecusaDoAnterior} />
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/memoria-do-professor.ts
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › apagar a conversa do pedido tira a linha
falha: queryByText(LINHA)).toBeNull()
- if (CONVERSA_NASCIDA.read() === conversa) CONVERSA_NASCIDA.guardar(undefined)
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/memoria-do-professor.ts
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › apagar a conversa do pedido tira a linha
falha: getByText(LINHA)
- if (CONVERSA_NASCIDA.read() === conversa) CONVERSA_NASCIDA.guardar(undefined)
+ CONVERSA_NASCIDA.guardar(undefined)
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/CaixaDoAssistente.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › não é trocado pelo recusado
- const ficouOutro = texto !== ''
+ const ficouOutro = false
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/CaixaDoAssistente.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › não é trocado pelo recusado
- const voltou = !ficouOutro && recusadoJaDevolvido(conversa).read() !== recusa.chaveEnvio
+ const voltou = recusadoJaDevolvido(conversa).read() !== recusa.chaveEnvio
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/CaixaDoAssistente.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › a caixa não recebe outra vez o texto
- const voltou = !ficouOutro && recusadoJaDevolvido(conversa).read() !== recusa.chaveEnvio
+ const voltou = !ficouOutro
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/CaixaDoAssistente.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › na conversa: a mesma frase
- const doAnterior = recusaTratada?.ficouOutro === true ? recusaTratada.chaveEnvio : undefined
+ const doAnterior = recusaTratada?.chaveEnvio
```

```mutacao
arquivo: apps/web/src/areas/professor/comum/avisos.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › não é trocado pelo recusado
- {pedidoAnterior ? TEXTO_DO_PEDIDO_ANTERIOR_RECUSADO : MATERIAL_FORA_DE_USO.includes(erro) ? TEXTO_DO_MATERIAL_FORA_DE_USO : MENSAGENS_DE_ERRO[erro]}
+ { MATERIAL_FORA_DE_USO.includes(erro) ? TEXTO_DO_MATERIAL_FORA_DE_USO : MENSAGENS_DE_ERRO[erro]}
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/Conversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › a tela vai até o fim já com a frase do pedido anterior
- }, [marca, doPedidoAnterior])
+ }, [marca])
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/CaixaDoAssistente.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › passar de 600 deixa a frase num
falha: toBeNull()
- if (chaveEnvio !== undefined) avisar?.(chaveEnvio)
+ avisar?.(chaveEnvio)
```

## Recomendações sem aplicar

|Revisor e rodada|Recomendação|Destino ou motivo|
|---|---|---|
| `revisor-geral` (1ª e 2ª) | A linha some por pedido novo ou cartão aberto em **outra** conversa (`memoria-do-professor.ts`, as duas limpezas de `CONVERSA_NASCIDA`); decidir na spec se vale só para `/conversa` | `TODO.md`, com a pergunta: muda comportamento, e o `cenarios.md` §3 diz "Pedido novo, outro cartão aberto … tira a linha" sem dizer em qual conversa |
| `frontend-reviewer` (1ª) | Com o cartão preso em `/conversa`, o pedido seguinte vai sem `conversaId` e abre outra conversa; vale o Joaquim confirmar | `TODO.md`, para o Joaquim: muda comportamento; o `cenarios.md` §3 diz "Um pedido enviado dali abre a conversa e fecha o cartão, como hoje" |
| `frontend-reviewer` (1ª) | Frase do pedido anterior: "resuma o texto" fala de texto que não está na tela, e "texto novo entra pela coordenação" pode parecer falar do que está na caixa | `TODO.md`: o texto é exato no `cenarios.md` §3, linha da recusa (15.0; Joaquim, 23/12/2026) |
| `frontend-reviewer` (1ª e 2ª) | "FERRAMEN…" na barra de baixo e nome da escola cortado no celular | Já no `TODO.md`; defeito da casca, anterior à tarefa |
| `frontend-reviewer` (2ª) | A 360 px, com o texto novo também acima de 600, a caixa cresce e cobre o fim da frase do pedido anterior (`Conversa.tsx`, efeito de rolagem); rolar também nesse caso ou ajustar o `docs/interface.md`. Não conferido no navegador | `TODO.md`, para a validação da F7 |
| `infra-guardian` (2ª) | Conferir a 360 px que a frase do pedido anterior aparece na conversa (`mesa15--7`, a caixa fixa a cobre na foto) | `TODO.md`, para a validação da F7, junto da linha de cima |
| `conformidade-reviewer` (1ª e 2ª) | Foto da linha do pedido junto de um cartão com o resultado pronto | `TODO.md`, para a validação da F7; o estado tem teste de unidade |
| `conformidade-reviewer` (1ª e 2ª) | Conferir a 360 px, rolando, que "Feito pela IA…" e "Abrir em Criados" aparecem juntos | `TODO.md`, para a validação da F7 |
| `test-engineer` (2ª) | Pôr na tabela "Testes que provam a regra" o caso "a falha do envio seguinte é a dela" | Recusada: o caso está registrado em "Mutações" do documento, com o bloco dele |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-12-24 03:19:56 | 2026-12-24 03:20:27 | `tenancy-guardian` | 1 | APROVADO | a4a0d13ea61c15ab1 |
| 2026-12-24 03:19:42 | 2026-12-24 03:20:59 | `conformidade-reviewer` | 1 | APROVADO | ad28f544301a20b52 |
| 2026-12-24 03:19:35 | 2026-12-24 03:21:02 | `privacy-guardian` | 1 | APROVADO | ad5675b1284d6c319 |
| 2026-12-24 03:20:02 | 2026-12-24 03:21:08 | `infra-guardian` | 1 | APROVADO | aa206938d448b511b |
| 2026-12-24 03:20:16 | 2026-12-24 03:21:27 | `revisor-geral` | 1 | APROVADO | ab8cad0d653e13123 |
| 2026-12-24 03:19:49 | 2026-12-24 03:22:15 | `frontend-reviewer` | 1 | APROVADO | a96f5453dff4edc6a |
| 2026-12-24 03:20:09 | 2026-12-24 03:23:00 | `test-engineer` | 1 | REPROVADO | a5c30a2a1fdb28931 |
| 2026-12-24 04:07:50 | 2026-12-24 04:08:33 | `privacy-guardian` | 2 | APROVADO | ad01c94fb632c6edf |
| 2026-12-24 04:08:14 | 2026-12-24 04:08:34 | `tenancy-guardian` | 2 | APROVADO | a2b449d4cbb68fc16 |
| 2026-12-24 04:07:58 | 2026-12-24 04:08:58 | `conformidade-reviewer` | 2 | APROVADO | a15776ac9b9538574 |
| 2026-12-24 04:08:22 | 2026-12-24 04:09:03 | `infra-guardian` | 2 | APROVADO | a11ee8fd90e262b5c |
| 2026-12-24 04:08:06 | 2026-12-24 04:09:27 | `frontend-reviewer` | 2 | APROVADO | a303b1335051030b3 |
| 2026-12-24 04:08:40 | 2026-12-24 04:09:34 | `revisor-geral` | 2 | APROVADO | aea2a71c7600df2e0 |
| 2026-12-24 04:08:33 | 2026-12-24 04:09:41 | `test-engineer` | 2 | APROVADO | a312a7dc39dd9f3cc |
