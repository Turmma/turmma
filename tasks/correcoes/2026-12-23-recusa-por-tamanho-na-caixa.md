# Correção — três defeitos da caixa de mensagem na recusa acima de 600 caracteres

**Origem:** `TODO.md`, "Da chat-e-ferramentas-professor, tarefa 7.0, fora dela" (`revisor-geral`, `frontend-reviewer` e `test-engineer`, 1ª e 2ª rodadas da 7.0).
**Subagentes obrigatórios:** `frontend-reviewer`, `test-engineer`, `revisor-geral`, `tenancy-guardian`, `privacy-guardian`, `conformidade-reviewer`, `infra-guardian`
<!-- `frontend-reviewer`, `test-engineer` e `revisor-geral` vieram no PEDIDO do Orquestrador; os outros quatro, do `portao-local.ts revisores`, pelos arquivos alterados. -->

## Sintoma

1. Depois de um 422 `MENSAGEM_LONGA_DEMAIS`, o texto recusado volta à caixa; ela o apaga, sai da conversa, volta, e o texto volta outra vez.
2. Depois do 422, passar de 600 na caixa mostra a mesma frase em dois `role="alert"` (a falha na conversa e o aviso da caixa).
3. Colagem grande aparece como "48001 de 600 caracteres", sem separador de milhar (regra 50, item 12).

## Fora desta correção

Nada. Fica como está, por decisão pendente do Joaquim, o caso "ela escreveu outra coisa com o pedido no ar" (vale o texto mais novo).

## Causa

Todas da tarefa 7.0.

1. `CaixaDoAssistente` guardava o "já devolvi" num `useState`, que morre com a caixa; a falha continua no ciclo, na memória da aba.
2. A falha do pedido (`FalhaDoPedido`, na conversa) e a validação do que está escrito (`PromptInput`) usam a mesma frase do catálogo, e
   nada ligava uma à outra.
3. `PromptInput` escrevia o número cru no contador.

**Mesmo padrão:** o contador é o único número montado à mão na caixa (o anúncio do leitor de tela só diz 500, 550 e 600). A frase de
`MENSAGEM_LONGA_DEMAIS` só aparece nesses dois lugares. O Início não mostra a falha do pedido, e por isso não repete a frase.

## Teste que reproduz

`apps/web/src/areas/professor/assistente/Conversa.test.tsx`, em "o pedido longo que a API recusa (F7; RF7)", quatro vermelhos antes da correção:

- "montada de novo, a caixa não recebe outra vez o texto que já voltou e ela apagou"
- "a recusa que chegou com ela fora da conversa devolve o texto quando a caixa monta, uma vez"
- "depois da recusa, passar de 600 deixa a frase num `role="alert"` só, o da caixa, e apagar o excesso não a traz de volta"
- "a recusa que chega com a caixa já acima de 600 não repete a frase"

E `apps/web/src/components/ui/ai/PromptInput.test.tsx`, "a colagem grande aparece no contador com o separador de milhar".

Guardas do que não muda, verdes antes e depois: "o recusado que não voltou, porque ela já escrevia outro, chega quando a caixa monta vazia",
"a recusa seguinte, de um pedido novo, devolve o texto dele e volta a ser dita na conversa" e "com o pedido no ar não há `role="alert"` nenhum: a falha só é
dita quando existe".

## Correção

- `memoria-do-professor.ts`: `recusadoJaDevolvido`, um lugar por conversa na memória da aba, ao lado do ciclo, com a `chaveEnvio` do
  recusado cujo texto já voltou. `esquecerConversa` o limpa.
- `CaixaDoAssistente.tsx`: a caixa lê a marca antes de devolver o texto e a grava quando devolve. A marca é de "voltou", e não de "viu": o
  recusado que não voltou porque ela já escrevia outro segue chegando à caixa montada vazia, como antes (a decisão sobre esse caso é do
  Joaquim, no `TODO.md`).
- `CaixaDoAssistente.tsx` e `Conversa.tsx`: com o texto da caixa acima de 600 depois da recusa, a caixa avisa a conversa
  (`aoDizerARecusa`), e a conversa tira a falha daquele pedido. A frase fica junto do campo, que é onde ela se corrige, e, com a
  tela montada, não volta quando o excesso é apagado; quem sai da conversa e volta vê de novo a falha nela. A falha de um pedido
  seguinte é dita de novo.
- `PromptInput.tsx`: o contador passa por `formatNumber`.

Consequência da marca: o texto que voltou e ela não mexeu, se ela sai da conversa e volta, não volta outra vez, como qualquer rascunho da
caixa.

## Mutações

--faltando: 0 linhas (17 blocos, 2 motivos)

Sem bloco, por serem de antes e a linha ter mudado só pela prop nova: `suspensa` e `cartaoOcupaATela`, no `desligada` da caixa em
`Conversa.tsx`.

```mutacao
arquivo: apps/web/src/areas/professor/assistente/CaixaDoAssistente.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › o que ela escreveu enquanto o pedido estava no ar não é trocado pelo recusado
-   if (recusa !== undefined && recusa.chaveEnvio !== recusaTratada?.chaveEnvio) {
+   if (recusa.chaveEnvio !== recusaTratada?.chaveEnvio) {
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/CaixaDoAssistente.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › o texto volta uma vez só: apagado por ela, a caixa continua vazia
-   if (recusa !== undefined && recusa.chaveEnvio !== recusaTratada?.chaveEnvio) {
+   if (recusa !== undefined) {
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/CaixaDoAssistente.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › o que ela escreveu enquanto o pedido estava no ar não é trocado pelo recusado
-     const voltou = texto === '' && recusadoJaDevolvido(conversa).read() !== recusa.chaveEnvio
+     const voltou = recusadoJaDevolvido(conversa).read() !== recusa.chaveEnvio
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/CaixaDoAssistente.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › montada de novo, a caixa não recebe outra vez o texto que já voltou
-     const voltou = texto === '' && recusadoJaDevolvido(conversa).read() !== recusa.chaveEnvio
+     const voltou = texto === ''
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/CaixaDoAssistente.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › o que ela escreveu enquanto o pedido estava no ar não é trocado pelo recusado
-     if (voltou) definirTexto(recusa.pedido.texto)
+     definirTexto(recusa.pedido.texto)
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/CaixaDoAssistente.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › o recusado que não voltou, porque ela já escrevia outro
-   const devolvido = recusaTratada?.voltou === true ? recusaTratada.chaveEnvio : undefined
+   const devolvido = recusaTratada?.chaveEnvio
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/CaixaDoAssistente.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › montada de novo, a caixa não recebe outra vez o texto que já voltou
-     if (devolvido !== undefined) recusadoJaDevolvido(conversa).guardar(devolvido)
+     recusadoJaDevolvido(conversa).guardar(devolvido)
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/CaixaDoAssistente.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › na conversa: a mesma frase
-   const recusaDitaAqui = contagemDoPedido(texto, TAMANHO_MAXIMO_DO_PEDIDO).acima ? recusa?.chaveEnvio : undefined
+   const recusaDitaAqui = recusa?.chaveEnvio
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/CaixaDoAssistente.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › depois da recusa, passar de 600 deixa a frase
falha: expect(screen.queryByRole('alert')).toBeNull()
-     if (recusaDitaAqui !== undefined) aoDizerARecusa?.(recusaDitaAqui)
+     aoDizerARecusa?.(recusaDitaAqui as string)
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/Conversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › com o pedido no ar não há
falha: expect(screen.queryByRole('alert')).toBeNull()
-               {pendente?.erro !== undefined && ciclo?.chaveEnvio !== recusaDitaNaCaixa && <FalhaDoPedido erro={pendente.erro} funcao="conversa_e_ferramentas" aoTentarDeNovo={retryDoPedido} />}
+               {ciclo?.chaveEnvio !== recusaDitaNaCaixa && <FalhaDoPedido erro={pendente.erro} funcao="conversa_e_ferramentas" aoTentarDeNovo={retryDoPedido} />}
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/Conversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › a recusa seguinte, de um pedido novo, devolve o texto dele
-               {pendente?.erro !== undefined && ciclo?.chaveEnvio !== recusaDitaNaCaixa && <FalhaDoPedido erro={pendente.erro} funcao="conversa_e_ferramentas" aoTentarDeNovo={retryDoPedido} />}
+               {pendente?.erro !== undefined && recusaDitaNaCaixa === undefined && <FalhaDoPedido erro={pendente.erro} funcao="conversa_e_ferramentas" aoTentarDeNovo={retryDoPedido} />}
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/Conversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › depois da recusa, passar de 600 deixa a frase
falha: toHaveLength(1)
-               {pendente?.erro !== undefined && ciclo?.chaveEnvio !== recusaDitaNaCaixa && <FalhaDoPedido erro={pendente.erro} funcao="conversa_e_ferramentas" aoTentarDeNovo={retryDoPedido} />}
+               {pendente?.erro !== undefined && <FalhaDoPedido erro={pendente.erro} funcao="conversa_e_ferramentas" aoTentarDeNovo={retryDoPedido} />}
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/memoria-do-professor.ts
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › o último pedido, o cartão e as gerações da apagada saem da memória da aba
falha: recusadoJaDevolvido(C).read()).toBeUndefined()
    cicloDaConversa(conversa).guardar(undefined)
-   recusadoJaDevolvido(conversa).guardar(undefined)
```

```mutacao
arquivo: apps/web/src/components/ui/ai/PromptInput.tsx
teste: apps/web/src/components/ui/ai/PromptInput.test.tsx › a colagem grande aparece no contador com o separador de milhar
-               {formatNumber(contagem.caracteres)} de {TAMANHO_MAXIMO_DO_PEDIDO} caracteres
+               {contagem.caracteres} de {TAMANHO_MAXIMO_DO_PEDIDO} caracteres
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/Conversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › a recusa seguinte, de um pedido novo, devolve o texto dele
-               {pendente?.erro !== undefined && ciclo?.chaveEnvio !== recusaDitaNaCaixa && <FalhaDoPedido erro={pendente.erro} funcao="conversa_e_ferramentas" aoTentarDeNovo={retryDoPedido} />}
+               {pendente?.erro !== undefined && ciclo?.chaveEnvio !== recusaDitaNaCaixa}
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/CaixaDoAssistente.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › a recusa seguinte, de um pedido novo, devolve o texto dele
falha: toBe(SEGUNDO)
-   if (recusa !== undefined && recusa.chaveEnvio !== recusaTratada?.chaveEnvio) {
+   if (recusa !== undefined && recusaTratada === undefined) {
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/CaixaDoAssistente.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › depois de sair e voltar, a recusa de um pedido novo devolve o texto dele
-     const voltou = texto === '' && recusadoJaDevolvido(conversa).read() !== recusa.chaveEnvio
+     const voltou = texto === '' && recusadoJaDevolvido(conversa).read() === undefined
```

## Recomendações sem aplicar

Da 1ª rodada (`.processo/ordens/2026-12-23-recusa-por-tamanho-na-caixa-r1.md`):

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| revisor-geral 1ª, frontend-reviewer 1ª, test-engineer 1ª | `recusaDitaNaCaixa` morre com a tela: quem passou de 600, encurtou, saiu e voltou vê a frase antiga de novo na conversa; guardar a marca na memória da aba | `TODO.md` (dono: Joaquim): muda o comportamento. O documento passa a limitar a frase (item 5) |
| frontend-reviewer 1ª | O texto devolvido e não mexido se perde ao sair e voltar; gravar a marca na primeira vez que ela mexe no texto (`aoMudar`) | `TODO.md` (dono: Joaquim): muda o comportamento e o caso "a recusa que chegou com ela fora da conversa devolve o texto… uma vez". O documento declara a consequência. Lido o RF7 (`prd.md`, linha 53), "o texto fica na caixa": levar esse RF junto no item do `TODO.md` |
| revisor-geral 1ª | Saindo sem mexer e voltando, a frase "Resuma o pedido" aparece com a caixa vazia; não repetir a falha quando o texto já voltou | `TODO.md` (dono: Joaquim), no mesmo item da linha de cima: decisão de produto |
| test-engineer 1ª | O Início e `/conversa` dividem `CONVERSA_NOVA` e a marca: com o 422 chegando no Início, a caixa de `/conversa` depois fica vazia com a frase; sem caso em `Home.test.tsx` | `TODO.md` (dono: Joaquim), no mesmo item: o comportamento depende da mesma decisão, e `Home.test.tsx` está fora do que a correção toca |
| frontend-reviewer 1ª | A 360 px: a caixa acima de 600 cobre as mensagens; nome da escola e "FERRAMEN…" cortados | Anteriores a esta correção e já no `TODO.md` (item da caixa no celular, dono: tarefa 9.0; cortes da casca já registrados) |

Da 2ª rodada (`.processo/ordens/2026-12-23-recusa-por-tamanho-na-caixa-r2.md`):

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| test-engineer 2ª | No caso da troca de escola, o `queryByRole('alert')` nulo no Início não prova nada, porque o Início não mostra a falha do pedido; abrir também `/professor/conversa` depois da troca | `TODO.md` (dono: Implementador, na próxima tarefa ou correção que tocar `Conversa.test.tsx`). Quem prova o caso hoje são as duas leituras da memória da aba |
| test-engineer 2ª, revisor-geral 2ª | "Teste que reproduz" não cita os dois casos que entraram na 2ª rodada | Sem edição à parte, os dois ficam nomeados nesta linha: "depois de sair e voltar, a recusa de um pedido novo devolve o texto dele" e "a mesma conta que troca de escola depois da recusa abre o Início da outra com a caixa vazia, sem o pedido nem a marca" (`Conversa.test.tsx`) |
| test-engineer 2ª | Na tabela da 1ª rodada, "(item 5)" não aponta para nada no documento | Sem edição à parte: é o item 5 da ordem da 1ª rodada, que limitou a frase na seção "Correção" ("com a tela montada") |
| privacy-guardian 2ª | Se `recusaDitaNaCaixa` for para a memória da aba, usar o mesmo `createTabStore` e incluí-la em `esquecerConversa` | `TODO.md`: acrescentar ao item da frase antiga que volta na conversa (dono: Joaquim) |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-12-23 15:22:19 | 2026-12-23 15:22:49 | `tenancy-guardian` | 1 | APROVADO | af55eb7c822ec6894 |
| 2026-12-23 15:22:26 | 2026-12-23 15:23:06 | `privacy-guardian` | 1 | APROVADO | ad351499af413e887 |
| 2026-12-23 15:22:12 | 2026-12-23 15:23:20 | `revisor-geral` | 1 | APROVADO | aa91bacc1ece6a453 |
| 2026-12-23 15:21:58 | 2026-12-23 15:23:26 | `frontend-reviewer` | 1 | APROVADO | a21cb2f5e9ef94b3b |
| 2026-12-23 15:22:41 | 2026-12-23 15:23:30 | `infra-guardian` | 1 | APROVADO | a97e7cfff270141fa |
| 2026-12-23 15:22:33 | 2026-12-23 15:23:39 | `conformidade-reviewer` | 1 | APROVADO | a50369aa22c5521fb |
| 2026-12-23 15:22:05 | 2026-12-23 15:24:35 | `test-engineer` | 1 | REPROVADO | a525a0b37ac573e03 |
| 2026-12-23 20:20:49 | 2026-12-23 20:21:20 | `tenancy-guardian` | 2 | APROVADO | a6039de2e1252a128 |
| 2026-12-23 20:20:24 | 2026-12-23 20:21:30 | `test-engineer` | 2 | APROVADO | a42ba15e24780f23e |
| 2026-12-23 20:20:41 | 2026-12-23 20:21:34 | `frontend-reviewer` | 2 | APROVADO | a871f54b37e58d7cb |
| 2026-12-23 20:20:57 | 2026-12-23 20:21:35 | `privacy-guardian` | 2 | APROVADO | a1c4432c9a40d9d97 |
| 2026-12-23 20:21:05 | 2026-12-23 20:21:49 | `conformidade-reviewer` | 2 | APROVADO | a81744a4e6c9ffa67 |
| 2026-12-23 20:21:13 | 2026-12-23 20:21:56 | `infra-guardian` | 2 | APROVADO | a2100f133a5e51d3a |
| 2026-12-23 20:20:32 | 2026-12-23 20:23:11 | `revisor-geral` | 2 | APROVADO | a8ad7250ffb42e5ab |
