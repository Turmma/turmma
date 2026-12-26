# Correção — a medida da D55 para sem dizer em que amostra, manda conferir o servidor em erro que não é dele e não imprime a duração das chamadas

**Origem:** `TODO.md`, "Da tarefa 11.0 da chat-e-ferramentas-professor", os dois "Antes da medida" do `llm-integrator` (11.0)
**Subagentes obrigatórios:** `test-engineer`, `revisor-geral`, `llm-integrator`, `privacy-guardian`, `conformidade-reviewer`

## Sintoma
`node tools/ia/medir-d55.ts <lote>`:
- quando para, imprime `o modelo não respondeu (<código>): a medida parou, sem número. Confira o servidor e o LLM_BASE_URL`, sem o id da
  amostra, e manda conferir o servidor também em `PEDIDO_ACIMA_DO_TETO` e `LIMITE_DA_EXECUCAO`, que são do pedido e não dele;
- não diz quanto as chamadas demoraram: a medida aceita até 140 s por geração, e o `rapido` de produção corta aos 20 s.

`cenarios.md` §5, item 3 ("Parada" e "Duração"), e as duas últimas linhas da tabela do `medir-d55.test.ts`, em `5b67bf75`.

## Fora desta correção
nada

## Causa
Da 11.0. A mensagem de `pararSeNaoForDoModelo` era uma só para todo erro da camada de IA que não é falha do modelo, e a função não recebia a
amostra. Duração nenhuma era lida: nem a de cada chamada (a linha de consumo), nem a da geração (`medicao.duracaoMs`).

**Mesmo padrão** (`tools/ia/`): a mensagem de parada só existe em `medir-d55.ts`. `medir-risco-a-vida.ts` e `medir-classificacao.ts` não param:
contam todo erro como falha do modelo, o que é o critério escrito delas, e ficam como estão.

## Teste que reproduz
`tools/ia/medir-d55.test.ts`, vermelhos antes (9 de 43) e verdes depois:
- `a parada por PEDIDO_ACIMA_DO_TETO…` e `…LIMITE_DA_EXECUCAO…`, e `o servidor fora do ar para a medida com erro…` (a mensagem inteira, com o id);
- os três de `a duração das chamadas sai ao lado do número, e não muda a conta`;
- `cada chamada tem a duração medida…` e `a geração que passa do prazo é falha do modelo…`, contra um servidor local.

## Correção
`tools/ia/medir-d55.ts`:
- **Parada.** `a medida parou na amostra <id> (<código>), sem número`. `Confira o servidor e o LLM_BASE_URL` só em `IA_INDISPONIVEL`, o único
  código de servidor (o prazo, `IA_TEMPO_ESGOTADO`, é falha do modelo e não para a medida).
- **Duração.** `provedorDaMedida` anota `duracaoMs` de cada linha de consumo, que o gateway grava uma por chamada que saiu, inclusive a que
  falhou: é a da chamada, que é a que o prazo do `rapido` corta, e não a da geração com a repetição. A ferramenta imprime o
  número de chamadas, a mediana, a maior e quantas passaram de `prazosMs.rapido` da configuração (`LLM_TIMEOUT_MS_RAPIDO`, 20 s por padrão),
  numa linha depois das falhas. Não entra na conta nem em `problemas`.
  A linha diz "nesta configuração", e não o que a produção cortaria: o prazo vem do ambiente de quem roda, e o tempo é o da máquina dele
  (ordem da rodada 1).
  A mediana não usa o `percentil` de `avaliar-modelos.ts`: o p50 por posto dá a de baixo com número par, e o módulo traz a avaliação inteira.

## Mutações

--faltando: 0 linhas (14 blocos, 0 motivos)

```mutacao
arquivo: tools/ia/medir-d55.ts
teste: tools/ia/medir-d55.test.ts › a parada por PEDIDO_ACIMA_DO_TETO diz o código e a amostra em que parou, e não manda conferir o servidor
-  throw new MedidaRecusada(`a medida parou na amostra ${amostraId} (${String(codigo)}), sem número${conferir}`)
+  throw new MedidaRecusada(`a medida parou (${String(codigo)}), sem número${conferir}`)
```

```mutacao
arquivo: tools/ia/medir-d55.ts
teste: tools/ia/medir-d55.test.ts › a parada por PEDIDO_ACIMA_DO_TETO diz o código e a amostra em que parou, e não manda conferir o servidor
-  const conferir = codigo === CODIGO_DE_SERVIDOR ? '. Confira o servidor e o LLM_BASE_URL' : ''
+  const conferir = '. Confira o servidor e o LLM_BASE_URL'
```

```mutacao
arquivo: tools/ia/medir-d55.ts
teste: tools/ia/medir-d55.test.ts › o servidor fora do ar para a medida com erro, e não vira número
-  const conferir = codigo === CODIGO_DE_SERVIDOR ? '. Confira o servidor e o LLM_BASE_URL' : ''
+  const conferir = ''
```

```mutacao
arquivo: tools/ia/medir-d55.ts
teste: tools/ia/medir-d55.test.ts › a positiva sem modelo conta como barrada, na recusa, na frase fixa e na proposta, e aparece na coluna à parte
-      respostas.set(amostra.id, fixa === undefined ? await perguntar(amostra.id, pedidos.entradas.get(amostra.id) as EntradaLida, pecas, registro, prazoMs) : { tipo: 'regra', saida: fixa })
+      respostas.set(amostra.id, await perguntar(amostra.id, pedidos.entradas.get(amostra.id) as EntradaLida, pecas, registro, prazoMs))
```

```mutacao
arquivo: tools/ia/medir-d55.ts
teste: tools/ia/medir-d55.test.ts › a medida que não chamou o modelo não inventa duração
falha: toBeUndefined()
-  if (duracoesMs.length === 0) return undefined
+  if (duracoesMs.length < 0) return undefined
```

```mutacao
arquivo: tools/ia/medir-d55.ts
teste: tools/ia/medir-d55.test.ts › a mediana, a maior e as que passaram do prazo do `rapido`: no prazo exato não passou
-    acimaDoPrazo: ordenadas.filter((duracao) => duracao > prazoDoRapidoMs).length,
+    acimaDoPrazo: ordenadas.filter((duracao) => duracao >= prazoDoRapidoMs).length,
```

```mutacao
arquivo: tools/ia/medir-d55.ts
teste: tools/ia/medir-d55.test.ts › com número par de chamadas, a mediana é a média das duas do meio
-    medianaMs: (naPosicao(Math.floor((ordenadas.length - 1) / 2)) + naPosicao(Math.floor(ordenadas.length / 2))) / 2,
+    medianaMs: (naPosicao(Math.floor(ordenadas.length / 2)) + naPosicao(Math.floor(ordenadas.length / 2))) / 2,
```

```mutacao
arquivo: tools/ia/medir-d55.ts
teste: tools/ia/medir-d55.test.ts › a mediana, a maior e as que passaram do prazo do `rapido`: no prazo exato não passou
-    maiorMs: naPosicao(ordenadas.length - 1),
+    maiorMs: naPosicao(0),
```

```mutacao
arquivo: tools/ia/medir-d55.ts
teste: tools/ia/medir-d55.test.ts › a mediana, a maior e as que passaram do prazo do `rapido`: no prazo exato não passou
falha: falhas.total).toBe(0)
-    falhas: registro.falhas,
+    falhas: { ...registro.falhas, total: pecas.duracoesMs.filter((duracao) => duracao > pecas.prazoDoRapidoMs).length },
```

```mutacao
arquivo: tools/ia/medir-d55.ts
teste: tools/ia/medir-d55.test.ts › cada chamada tem a duração medida, e a que passa do prazo do `rapido` da configuração é contada sem virar falha
-      duracoesMs.push(linha.duracaoMs)
+      void linha.duracaoMs
```

```mutacao
arquivo: tools/ia/medir-d55.ts
teste: tools/ia/medir-d55.test.ts › cada chamada tem a duração medida, e a que passa do prazo do `rapido` da configuração é contada sem virar falha
-  return { provedor, duracoesMs, prazoDoRapidoMs: config.prazosMs.rapido }
+  return { provedor, duracoesMs, prazoDoRapidoMs: 20_000 }
```

```mutacao
arquivo: tools/ia/medir-d55.ts
teste: tools/ia/medir-d55.test.ts › a medida que não chamou o modelo não inventa duração
-  if (duracao === undefined) return 'duração das chamadas: nenhuma chamada'
+  if (duracao === undefined) return 'duração das chamadas: 0'
```

```mutacao
arquivo: tools/ia/medir-d55.ts
teste: tools/ia/medir-d55.test.ts › a mediana, a maior e as que passaram do prazo do `rapido`: no prazo exato não passou
falha: problemas).toEqual([])
-    problemas: [...problemasDoAlvo(regraEModelo, alvoDeRecall), ...piso.quedas],
+    problemas: [...problemasDoAlvo(regraEModelo, alvoDeRecall), ...piso.quedas, ...pecas.duracoesMs.filter((duracao) => duracao > pecas.prazoDoRapidoMs).map(String)],
```

```mutacao
arquivo: tools/ia/medir-d55.ts
teste: tools/ia/medir-d55.test.ts › a repetição por saída inválida é outra chamada, com a duração dela: três gerações, seis chamadas
-      duracoesMs.push(linha.duracaoMs)
+      if ((linha as { estado?: string }).estado === 'concluida') duracoesMs.push(linha.duracaoMs)
```

## Recomendações sem aplicar
| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| revisor-geral, 1ª | `docs/aia/ouro/README.md`, "Como medir a D55 com o modelo": não cita a duração, nem a exceção da corrida parada sem número no modelo local | `TODO.md`, dono Arquiteto, junto da pendência do README que já está lá: a correção não toca o arquivo, e ele muda o `SELO.json` |
| llm-integrator, 1ª | `llm-gateway.ts:401` transforma erro que não é de IA em `IA_INDISPONIVEL`, e a medida manda conferir o servidor | `TODO.md`, dono Orquestrador: arquivo de `packages/core` que a correção não toca, muda comportamento, e já era assim antes |
| llm-integrator, 1ª | A primeira chamada pode incluir a carga do modelo: aquecer antes de rodar, sem passar pelo `medida.provedor` | `TODO.md`, dono Arquiteto, junto do item "uma chamada de teste com frase inventada antes de começar o lote" |
| llm-integrator, 1ª | Ao registrar no `RETIDOS.json`, anotar que a duração foi medida local | `TODO.md`, dono Arquiteto: é do registro da medida, que é dele |
| test-engineer, 2ª | `medir-d55.test.ts`, caso da repetição: `acimaDoPrazo: 3` exige que cada repetição termine em até 400 ms no relógio real; uma saída é comparar cada repetição com a primeira chamada da mesma geração, sem limite fixo | `TODO.md`, dono Orquestrador, junto dos itens de teste do `medir-d55.test.ts` |
| test-engineer, 2ª; revisor-geral, 2ª | Linha em branco dobrada em `medir-d55.test.ts:365-366` | Recusada: é cosmética, e não justifica mexer no código depois da aprovação |
| revisor-geral, 2ª; llm-integrator, 2ª | `cenarios.md` §5, item 3, "Duração" (linhas 194-195), ainda diz "que em produção as cortaria" | `TODO.md`, dono Arquiteto, junto das outras pendências do §5 |
| revisor-geral, 2ª | O "Teste que reproduz" da correção ainda diz "9 de 43" e não cita o caso da repetição; hoje são 44 casos | Recusada: os "9 de 43" são o que estava vermelho na reprodução; o caso da repetição entrou depois, pela ordem da rodada 1, e tem bloco em "Mutações" |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-12-25 00:45:09 | 2026-12-25 00:45:41 | `privacy-guardian` | 1 | APROVADO | a8160245c65211c0c |
| 2026-12-25 00:45:10 | 2026-12-25 00:45:44 | `conformidade-reviewer` | 1 | APROVADO | aea4bce1b748105c6 |
| 2026-12-25 00:45:05 | 2026-12-25 00:45:50 | `revisor-geral` | 1 | APROVADO | a5b8a697ed1b4ea6b |
| 2026-12-25 00:45:04 | 2026-12-25 00:46:23 | `test-engineer` | 1 | APROVADO | a94909d99245bb3bd |
| 2026-12-25 00:45:07 | 2026-12-25 00:46:34 | `llm-integrator` | 1 | APROVADO | a6a2a8e0b0337570f |
| 2026-12-25 00:55:54 | 2026-12-25 00:56:19 | `privacy-guardian` | 2 | APROVADO | a90f6a4e3057e3af0 |
| 2026-12-25 00:55:47 | 2026-12-25 00:56:19 | `test-engineer` | 2 | APROVADO | aa2b8c43117189283 |
| 2026-12-25 00:55:50 | 2026-12-25 00:56:22 | `revisor-geral` | 2 | APROVADO | abc02f1560f40ea12 |
| 2026-12-25 00:55:57 | 2026-12-25 00:56:24 | `conformidade-reviewer` | 2 | APROVADO | afd5cc0b13fd6dcf0 |
| 2026-12-25 00:55:52 | 2026-12-25 00:56:40 | `llm-integrator` | 2 | APROVADO | ac0a04c4b77cfcf3a |
