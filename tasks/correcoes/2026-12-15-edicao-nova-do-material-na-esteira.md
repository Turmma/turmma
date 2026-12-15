# Correção — o caso "editar as séries e enviar a edição nova" estoura os 30 s do relógio do Playwright quando o runner atrasa o preparo

**Origem:** esteira run 49584056418 (job `e2e 4/13`), `e2e/material-painel.spec.ts:170`, projeto `chromebook`. A falha é da tarefa 12.0 da `ingestao-do-material` (commit `d69bd821`), que traz o caso.
**Subagentes obrigatórios:** `test-engineer`, `infra-guardian`, `tenancy-guardian`, `privacy-guardian`, `conformidade-reviewer`
<!-- Os dois primeiros vieram no PEDIDO do Orquestrador; os três últimos são os que o `portao-local.ts revisores` pede para o caminho (`e2e/`), acrescentados como ele manda. -->



## Sintoma

`e2e/material-painel.spec.ts:170`, projeto `chromebook`, cai em 30,4 s na linha 197:

```
Error: expect(locator).toHaveCount(expected) failed
Locator:  getByRole('main').getByRole('region', { name: 'Materiais da escola' }).locator('tbody tr, [data-tabela="lista"] > li')
Expected: 1   Received: 2
Test timeout of 30000ms exceeded.
```

A lista ainda mostra a edição anterior e a nova, que é o estado de "a nova ainda está sendo lida". O mesmo caso passou no `celular` da mesma
execução (13,6 s) e nas três esteiras verdes anteriores (9,7 s a 13,5 s). Os 192 outros casos do job passaram.

## Fora desta correção

Nada: não há tarefa em curso na árvore (`Arquivos da tarefa em curso: nenhum`).

## Causa

Não é a regra de negócio nem a tela: é o **relógio do caso**. O Playwright dá 30 s ao caso inteiro (`playwright.config.ts` não fixa `timeout`), e este
caso faz o preparo (equipe, estrutura, entrada pela API), a correção das séries, o envio da edição nova e a espera da leitura do PDF pelo worker.

O log da esteira mostra o atraso do runner antes da espera final:

- o caso começou por volta de 16:13:38, e o `PATCH` da correção (`material.atualizado` do material do caso, `01a27a7b-19e6…`) só saiu às **16:14:01**: o
  preparo e a correção levaram ~23 s, quando levam 5 a 6 s com a máquina livre;
- o Postgres estava num checkpoint longo exatamente nessa janela (`checkpoint complete: wrote 1003 buffers … write=100.737 s`, às 16:14:07), com o disco do
  runner ocupado;
- a edição foi enviada (a linha 196, o anúncio "Edição enviada…", passou), e o caso morreu aos 30,4 s na linha 197, esperando a leitura. Restavam ~7 s do
  relógio para o worker ler o PDF, que na esteira normal leva alguns segundos depois do envio.

`PRAZO_DA_LEITURA_MS = 30_000` (o prazo da `expect`) cabe em 30 s só se o preparo levar quase nada: o relógio do caso e o prazo da espera são o mesmo número,
e o caso soma os dois. É o padrão que a `material.spec.ts` já corrigiu três vezes com `test.slow()` e o comentário do tempo medido (linhas 222, 378, 403,
625): "o relógio é triplicado, e nenhuma asserção muda" (esteira 39054499168). A 12.0 escreveu o caso sem ele.

Padrão no repositório: os casos que esperam a leitura do PDF com `PRAZO_DA_LEITURA_MS` e não têm `test.slow()` são `material.spec.ts:155`, `:338` e `:701`.
Conferi a duração deles na mesma esteira vermelha (que é a medida que importa, com o runner atrasado): chromebook 9,0 s, 7,7 s e 6,8 s; celular 12,1 s, 9,6 s
e 7,9 s. Têm mais que o dobro de folga e ficam como estão. O `material-resumo.spec.ts:61` sobe um arquivo mas não espera a leitura.

## Teste que reproduz

O defeito é de tempo do ambiente (disco do runner), e não há como reproduzi-lo de forma determinística na máquina: o caso, rodado isolado, passa em
9,4 s (`chromebook`) e 6,9 s (`celular`). A evidência que substitui o vermelho é a do log da esteira acima (o `PATCH` 23 s depois do início, o
checkpoint de 100 s) e a prova de estabilidade do passo 4: o caso rodado sozinho, dez vezes seguidas, em cada projeto.

Não há teste novo: o caso que falhou é o próprio teste, e a correção é o relógio dele.

## Correção

`e2e/material-painel.spec.ts`, no caso `editar as séries e enviar a edição nova…`: `test.slow()` na primeira linha, com o comentário dos tempos medidos,
como nos casos vizinhos de `material.spec.ts`. O relógio vai de 30 s para 90 s. Nenhuma asserção muda: o caso continua exigindo uma só linha na lista
(a anterior sai), `Pronto · 6 páginas`, a edição no banco com o título, o estado e o nome da edição, e as séries herdadas
(`['ef_anos_finais:6', 'ef_anos_finais:7']`). O prazo da espera da leitura (`PRAZO_DA_LEITURA_MS`) também não muda.

**Sem mutação:** só o relógio de um caso de e2e muda; nenhum arquivo de `apps/*/src` nem de `packages/*/src` é alterado.

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| test-engineer (1ª) | Registrar no documento que o limite de duração do portão nesta rodada é 15 s (metade do prazo do HEAD) e que o `celular` mediu até 13,2 s | Recusada: o portão local já passou com carimbo válido nesta árvore, então o limite não foi violado; o registro não protege nada. Se o portão da tarefa ficar vermelho por duração depois do item 1, o motivo é esse e vale citá-lo no documento |
| test-engineer (1ª) | Comentar nos casos de `material.spec.ts` (linhas 155, 338 e 701) as durações que justificam não ter `test.slow()` | Recusada: `e2e/material.spec.ts` não está em "Arquivos alterados", e a análise já está escrita na seção "Causa" deste documento. Não vira linha no `TODO.md` |
| infra-guardian (1ª) | Se `test.slow()` continuar aparecendo em casos novos de `material*.spec.ts`, tratar a causa na esteira (D52): disco do runner ou checkpoint do Postgres no compose de e2e | Retro: fica para a retrospectiva da funcionalidade, com a contagem de `test.slow()` acrescentados por esteira vermelha |

### Prova da estabilidade

`npx playwright test e2e/material-painel.spec.ts:170 --repeat-each=10 --workers=1`, com o relógio triplicado: **20 de 20 verdes**, dez no `chromebook`
(6,1 s a 7,1 s) e dez no `celular` (6,1 s a 13,2 s). O relógio é o que muda, e a duração do caso não: a folga de 30 s para 90 s é o que absorve o
atraso do runner.

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-12-15 14:37:50 | 2026-12-15 14:37:56 | `tenancy-guardian` | 1 | APROVADO | a7057c149251e1abd |
| 2026-12-15 14:37:50 | 2026-12-15 14:38:02 | `infra-guardian` | 1 | APROVADO | a930f16b3fd50afb0 |
| 2026-12-15 14:37:51 | 2026-12-15 14:38:06 | `privacy-guardian` | 1 | APROVADO | a7d3b040516cab901 |
| 2026-12-15 14:37:52 | 2026-12-15 14:38:06 | `conformidade-reviewer` | 1 | APROVADO | a54ffad46d61192a4 |
| 2026-12-15 14:37:49 | 2026-12-15 14:38:18 | `test-engineer` | 1 | APROVADO | a267c8769681c2bab |
