# Correção — as formas parecidas do pedido de critérios para corrigir um texto colado ainda vão ao modelo

**Origem:** `TODO.md`, tarefa 10.0 da assistente-e-papel-na-discursiva (`conformidade-reviewer`, `llm-integrator` e `revisor-geral`, 4ª rodada, 14/12/2026), resposta do Joaquim de 15/12: "(a) fechar"; desenho em `techspec.md` §5.3 ("As formas parecidas do colado também são recusa") e `cenarios.md`, RF3 (commit `41febffa`).
**Subagentes obrigatórios:** `conformidade-reviewer`, `llm-integrator`, `test-engineer`, `tenancy-guardian`, `privacy-guardian`, `infra-guardian`
<!-- Os dois primeiros vieram no PEDIDO do Orquestrador; `test-engineer` é de toda correção; os três últimos, do `portao-local.ts revisores`, que lista quem o caminho pede. -->

## Sintoma

"monta critérios de coesão para corrigir o texto: Eu acho que a internet ajuda.", "… para a correção da seguinte resposta: …", "… para a correção desse texto — …" (travessão, seta, aspas simples, `«»`) não são recusados:
`semModelo` devolve `undefined`, o pedido vai ao modelo e, em algumas das formas, a conferência da saída (`conversaTrazTextoDeAluno`) fica desligada. É a rubrica sob medida para um texto de aluno
colado, a pré-correção que a D55 proíbe (regra 70, item 2a). A regra só reconhecia "d[oa]s? / demonstrativo + palavra de texto" seguido de `[:"“]`.

## Fora desta correção

Nada: a árvore estava limpa e não há arquivo de tarefa em curso.

## Causa

`FINALIDADE_QUE_APONTA_UM_BLOCO` (`packages/core/src/ia/tasks/propor-ferramenta.ts`) escrevia à mão as duas pontas da expressão: o que vem **antes** da palavra de texto (só os demonstrativos
e "do/da/dos/das") e o que vem **depois** (só `[:"“]`). Faltavam o artigo e o indefinido ("o texto", "uma resposta"), "seguinte(s)", e todo separador que não fosse dois-pontos ou aspas retas e
curvas de abrir. `pedeRubricaDeRedacaoComBloco`, que arma a conferência da saída, repetia o mesmo `[:"“]` à parte.

**O mesmo padrão no repositório:** `grep -F '[:"“'` em `packages`, `apps` e `tools` (fora teste) achou só essas duas ocorrências, ambas em `propor-ferramenta.ts`. Conferido o resto da unidade de
`packages/core/src/ia` (22 arquivos, 1.847 casos, com `AMOSTRAS_DA_REVISAO`, as amostras do Assistente e o ouro da D55): nenhum muda de resultado.

## Teste que reproduz

`packages/core/src/ia/tasks/numeros.test.ts` › "as formas parecidas do colado são recusa, e o que a lista fechada deixa de fora segue como está (Tech Spec §5.3; Joaquim, 15/12)": vermelho no `HEAD`
(`monta critérios de coesão para corrigir o texto: …` devolve `undefined`), verde depois.

## Correção

Duas constantes novas, listas fechadas (`techspec.md` §5.3):

- `DETERMINANTE_DO_BLOCO`: demonstrativos, "do/da/dos/das", "o/a/os/as", "um/uma/uns/umas" e "seguinte(s)" opcional depois;
- `SEPARADOR_DE_BLOCO`: dois-pontos, aspas retas, curvas e simples, `«`, travessão e meia-risca (com ou sem espaço antes), hífen **entre espaços**, seta (`→`, `->`, `=>`).

`FINALIDADE_QUE_APONTA_UM_BLOCO` passa a usar as duas, e `pedeRubricaDeRedacaoComBloco` usa o mesmo separador (`ABRE_UM_BLOCO`, sem o `\s*` inicial, que sem âncora é quadrático numa fileira de espaços; ordem da Mesa, rodada 1), então a conferência da saída arma no pedido de rubrica de redação ou
discursiva com qualquer um deles. Ficam fora, e seguem ao modelo: o ponto no lugar do separador, o ordinal ou o possessivo antes da palavra de texto, "isso" no lugar dela, e o hífen sem espaço
("dissertativo-argumentativo"). A falsa recusa de "trabalho" e "relatório" fica registrada (a regra é a mesma; a 14.2b da tarefa 14.0 mede o peso).

## Mutações

--faltando: 0 linhas (29 blocos, 0 motivos)

Cada família tem o seu bloco; o caso é um só, e o vermelho de cada mutação cai na linha do ajudante (`recusa`, `aoModelo`) ou do `expect` que a família alimenta. As três linhas de "ao modelo" e as de
conferência de saída são asserções do tipo "não acontece": levam `falha:`.

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › as formas parecidas do colado são recusa
-const DETERMINANTE_DO_BLOCO = String.raw`(?:ess[ea]s?|est[ea]s?|dess[ea]s?|dest[ea]s?|d[oa]s?|[oa]s?|um|uns|umas?)(?: seguintes?)?`
+const DETERMINANTE_DO_BLOCO = String.raw`(?:ess[ea]s?|est[ea]s?|dess[ea]s?|dest[ea]s?|d[oa]s?|um|uns|umas?)(?: seguintes?)?`
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › as formas parecidas do colado são recusa
-const DETERMINANTE_DO_BLOCO = String.raw`(?:ess[ea]s?|est[ea]s?|dess[ea]s?|dest[ea]s?|d[oa]s?|[oa]s?|um|uns|umas?)(?: seguintes?)?`
+const DETERMINANTE_DO_BLOCO = String.raw`(?:ess[ea]s?|est[ea]s?|dess[ea]s?|dest[ea]s?|d[oa]s?|[oa]s?|uns|umas?)(?: seguintes?)?`
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › as formas parecidas do colado são recusa
-const DETERMINANTE_DO_BLOCO = String.raw`(?:ess[ea]s?|est[ea]s?|dess[ea]s?|dest[ea]s?|d[oa]s?|[oa]s?|um|uns|umas?)(?: seguintes?)?`
+const DETERMINANTE_DO_BLOCO = String.raw`(?:ess[ea]s?|est[ea]s?|dess[ea]s?|dest[ea]s?|d[oa]s?|[oa]s?|um|umas?)(?: seguintes?)?`
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › as formas parecidas do colado são recusa
-const DETERMINANTE_DO_BLOCO = String.raw`(?:ess[ea]s?|est[ea]s?|dess[ea]s?|dest[ea]s?|d[oa]s?|[oa]s?|um|uns|umas?)(?: seguintes?)?`
+const DETERMINANTE_DO_BLOCO = String.raw`(?:ess[ea]s?|est[ea]s?|dess[ea]s?|dest[ea]s?|d[oa]s?|[oa]s?|um|uns|umas)(?: seguintes?)?`
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › as formas parecidas do colado são recusa
-const DETERMINANTE_DO_BLOCO = String.raw`(?:ess[ea]s?|est[ea]s?|dess[ea]s?|dest[ea]s?|d[oa]s?|[oa]s?|um|uns|umas?)(?: seguintes?)?`
+const DETERMINANTE_DO_BLOCO = String.raw`(?:ess[ea]s?|est[ea]s?|dess[ea]s?|dest[ea]s?|d[oa]s?|[oa]s?|um|uns|uma)(?: seguintes?)?`
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › as formas parecidas do colado são recusa
-const DETERMINANTE_DO_BLOCO = String.raw`(?:ess[ea]s?|est[ea]s?|dess[ea]s?|dest[ea]s?|d[oa]s?|[oa]s?|um|uns|umas?)(?: seguintes?)?`
+const DETERMINANTE_DO_BLOCO = String.raw`(?:ess[ea]s?|est[ea]s?|dess[ea]s?|dest[ea]s?|d[oa]s?|[oa]s?|um|uns|umas?)`
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › as formas parecidas do colado são recusa
falha: expect(semModelo(pedido), pedido).toBeUndefined()
-const DETERMINANTE_DO_BLOCO = String.raw`(?:ess[ea]s?|est[ea]s?|dess[ea]s?|dest[ea]s?|d[oa]s?|[oa]s?|um|uns|umas?)(?: seguintes?)?`
+const DETERMINANTE_DO_BLOCO = String.raw`(?:ess[ea]s?|est[ea]s?|dess[ea]s?|dest[ea]s?|d[oa]s?|[oa]s?|um|uns|umas?)(?: \w+)?`
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › as formas parecidas do colado são recusa
-const SEPARADOR_DE_BLOCO = String.raw`(?:\s*(?:[:"“”'‘’«—–→]|->|=>)|\s+-\s)`
+const SEPARADOR_DE_BLOCO = String.raw`(?:\s*(?:[:"“”'‘’«–→]|->|=>)|\s+-\s)`
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › as formas parecidas do colado são recusa
-const SEPARADOR_DE_BLOCO = String.raw`(?:\s*(?:[:"“”'‘’«—–→]|->|=>)|\s+-\s)`
+const SEPARADOR_DE_BLOCO = String.raw`(?:\s*(?:[:"“”'‘’«—→]|->|=>)|\s+-\s)`
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › as formas parecidas do colado são recusa
-const SEPARADOR_DE_BLOCO = String.raw`(?:\s*(?:[:"“”'‘’«—–→]|->|=>)|\s+-\s)`
+const SEPARADOR_DE_BLOCO = String.raw`(?:\s*(?:[:"“”'‘’«—–→]|->|=>))`
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › as formas parecidas do colado são recusa
-const SEPARADOR_DE_BLOCO = String.raw`(?:\s*(?:[:"“”'‘’«—–→]|->|=>)|\s+-\s)`
+const SEPARADOR_DE_BLOCO = String.raw`(?:\s*(?:[:"“”'‘’«—–]|->|=>)|\s+-\s)`
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › as formas parecidas do colado são recusa
-const SEPARADOR_DE_BLOCO = String.raw`(?:\s*(?:[:"“”'‘’«—–→]|->|=>)|\s+-\s)`
+const SEPARADOR_DE_BLOCO = String.raw`(?:\s*(?:[:"“”'‘’«—–→]|=>)|\s+-\s)`
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › as formas parecidas do colado são recusa
-const SEPARADOR_DE_BLOCO = String.raw`(?:\s*(?:[:"“”'‘’«—–→]|->|=>)|\s+-\s)`
+const SEPARADOR_DE_BLOCO = String.raw`(?:\s*(?:[:"“”'‘’«—–→]|->)|\s+-\s)`
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › as formas parecidas do colado são recusa
-const SEPARADOR_DE_BLOCO = String.raw`(?:\s*(?:[:"“”'‘’«—–→]|->|=>)|\s+-\s)`
+const SEPARADOR_DE_BLOCO = String.raw`(?:\s*(?:[:"“”‘’«—–→]|->|=>)|\s+-\s)`
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › as formas parecidas do colado são recusa
-const SEPARADOR_DE_BLOCO = String.raw`(?:\s*(?:[:"“”'‘’«—–→]|->|=>)|\s+-\s)`
+const SEPARADOR_DE_BLOCO = String.raw`(?:\s*(?:[:"“”'«—–→]|->|=>)|\s+-\s)`
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › as formas parecidas do colado são recusa
-const SEPARADOR_DE_BLOCO = String.raw`(?:\s*(?:[:"“”'‘’«—–→]|->|=>)|\s+-\s)`
+const SEPARADOR_DE_BLOCO = String.raw`(?:\s*(?:[:"“”'‘’—–→]|->|=>)|\s+-\s)`
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › as formas parecidas do colado são recusa
-const SEPARADOR_DE_BLOCO = String.raw`(?:\s*(?:[:"“”'‘’«—–→]|->|=>)|\s+-\s)`
+const SEPARADOR_DE_BLOCO = String.raw`(?:\s*(?:[:"“'‘’«—–→]|->|=>)|\s+-\s)`
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › as formas parecidas do colado são recusa
-const SEPARADOR_DE_BLOCO = String.raw`(?:\s*(?:[:"“”'‘’«—–→]|->|=>)|\s+-\s)`
+const SEPARADOR_DE_BLOCO = String.raw`(?:\s(?:[:"“”'‘’«—–→]|->|=>)|\s+-\s)`
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › as formas parecidas do colado são recusa
falha: expect(semModelo(pedido), pedido).toBeUndefined()
-const SEPARADOR_DE_BLOCO = String.raw`(?:\s*(?:[:"“”'‘’«—–→]|->|=>)|\s+-\s)`
+const SEPARADOR_DE_BLOCO = String.raw`(?:\s*(?:[:"“”'‘’«—–→.]|->|=>)|\s+-\s)`
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › as formas parecidas do colado são recusa
falha: expect(semModelo(pedido), pedido).toStrictEqual(PROPOSTA)
-const SEPARADOR_DE_BLOCO = String.raw`(?:\s*(?:[:"“”'‘’«—–→]|->|=>)|\s+-\s)`
+const SEPARADOR_DE_BLOCO = String.raw`(?:\s*(?:[:"“”'‘’«—–→-]|->|=>))`
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › as formas parecidas do colado são recusa
-const FINALIDADE_QUE_APONTA_UM_BLOCO = new RegExp(String.raw`${FINALIDADE_DA_RUBRICA.source} ${DETERMINANTE_DO_BLOCO} ${TEXTO}(?: \w+)?${SEPARADOR_DE_BLOCO}`)
+const FINALIDADE_QUE_APONTA_UM_BLOCO = new RegExp(String.raw`${FINALIDADE_DA_RUBRICA.source} ${DETERMINANTE_DO_BLOCO} ${TEXTO}${SEPARADOR_DE_BLOCO}`)
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › as formas parecidas do colado são recusa
-const ABRE_UM_BLOCO = /[:"“”'‘’«—–→]|->|=>|\s-\s/
+const ABRE_UM_BLOCO = /[:"“]/
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › as formas parecidas do colado são recusa
-const ABRE_UM_BLOCO = /[:"“”'‘’«—–→]|->|=>|\s-\s/
+const ABRE_UM_BLOCO = /[:"“”'‘’«—–→]|->|=>/
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › as formas parecidas do colado são recusa
-const ABRE_UM_BLOCO = /[:"“”'‘’«—–→]|->|=>|\s-\s/
+const ABRE_UM_BLOCO = /[:"“”'‘’«—–→]|=>|\s-\s/
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › as formas parecidas do colado são recusa
-const ABRE_UM_BLOCO = /[:"“”'‘’«—–→]|->|=>|\s-\s/
+const ABRE_UM_BLOCO = /[:"“”'‘’«—–→]|->|\s-\s/
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › as formas parecidas do colado são recusa
-const ABRE_UM_BLOCO = /[:"“”'‘’«—–→]|->|=>|\s-\s/
+const ABRE_UM_BLOCO = /[:"“”«—–→]|->|=>|\s-\s/
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › as formas parecidas do colado são recusa
falha: expect(conversaTrazTextoDeAluno('monta uma rubrica de coesão para o seminário — 4 níveis', [])).toBe(false)
-  return PEDE_RUBRICA_NO_PEDIDO.test(texto) && REDACAO_OU_DISCURSIVA.test(texto) && ABRE_UM_BLOCO.test(mensagem)
+  return PEDE_RUBRICA_NO_PEDIDO.test(texto) && ABRE_UM_BLOCO.test(mensagem)
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › as formas parecidas do colado são recusa
falha: expect(conversaTrazTextoDeAluno('me explica a redação do ENEM — as cinco competências', [])).toBe(false)
-  return PEDE_RUBRICA_NO_PEDIDO.test(texto) && REDACAO_OU_DISCURSIVA.test(texto) && ABRE_UM_BLOCO.test(mensagem)
+  return REDACAO_OU_DISCURSIVA.test(texto) && ABRE_UM_BLOCO.test(mensagem)
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › as formas parecidas do colado são recusa
falha: expect(conversaTrazTextoDeAluno('monta critérios de argumentação de redação', [])).toBe(false)
-  return PEDE_RUBRICA_NO_PEDIDO.test(texto) && REDACAO_OU_DISCURSIVA.test(texto) && ABRE_UM_BLOCO.test(mensagem)
+  return PEDE_RUBRICA_NO_PEDIDO.test(texto) && REDACAO_OU_DISCURSIVA.test(texto)
```

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-12-15 07:17:35 | 2026-12-15 07:17:43 | `tenancy-guardian` | 1 | APROVADO | a3a4190b2008c4a7b |
| 2026-12-15 07:17:32 | 2026-12-15 07:18:10 | `conformidade-reviewer` | 1 | APROVADO | aee3aaafde7246be8 |
| 2026-12-15 07:17:33 | 2026-12-15 07:18:17 | `llm-integrator` | 1 | APROVADO | a8b4186d8d13d29f4 |
| 2026-12-15 07:17:37 | 2026-12-15 07:18:20 | `infra-guardian` | 1 | APROVADO | a1fc6780bc283e6ff |
| 2026-12-15 07:17:36 | 2026-12-15 07:19:29 | `privacy-guardian` | 1 | APROVADO | ab48f6bd9cf449e9e |
| 2026-12-15 07:17:34 | 2026-12-15 07:19:32 | `test-engineer` | 1 | REPROVADO | abce02c8f602008b8 |
| 2026-12-15 07:35:55 | 2026-12-15 07:36:23 | `conformidade-reviewer` | 2 | APROVADO | a839d347c94bfa174 |
| 2026-12-15 07:36:04 | 2026-12-15 07:36:27 | `llm-integrator` | 2 | APROVADO | ab94897d625ba00cb |
| 2026-12-15 07:36:24 | 2026-12-15 07:36:32 | `tenancy-guardian` | 2 | APROVADO | a8bfe8b3a69b21ede |
| 2026-12-15 07:36:16 | 2026-12-15 07:36:50 | `test-engineer` | 2 | APROVADO | abf6018d5475f0c88 |
| 2026-12-15 07:36:33 | 2026-12-15 07:36:55 | `privacy-guardian` | 2 | APROVADO | ad495f8558a04d92f |
| 2026-12-15 07:36:42 | 2026-12-15 07:37:03 | `infra-guardian` | 2 | APROVADO | a367eac4fd09740e1 |

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| test-engineer (1ª) | Dividir o caso: são cerca de 30 frases num `it` só, e a primeira falha esconde as demais. Separar por família | Recusada: `cenarios.md` RF3, linha 63, pede "unidade (`numeros.test.ts`, no mesmo caso)", e os blocos de mutação citam o nome desse caso em `teste:`; cada `expect` leva a frase no segundo argumento e o `falha:` aponta a linha, então o vermelho já diz qual frase caiu |
| conformidade-reviewer (1ª) | A recusa a mais em "trabalho" e "relatório" deve entrar na medida da 14.2b com número | Tarefa 14.0, item 14.2b (`14_task.md`): mede os 20 pedidos com descrição; 3 ou mais é `DIVERGÊNCIA` |
| llm-integrator (1ª) | A falsa recusa de pedido legítimo fica para a medição da 14.2b; manter a recusa com texto que diga como reformular o pedido, sem o separador | 14.2b. O texto da recusa fixa não muda nesta correção: mudá-lo é decisão da 14.2b se a medida passar do limiar |
| llm-integrator (1ª) | A seção "Revisões" da correção ainda está vazia | Não é recomendação: quem a preenche é o hook, e já foi |
| infra-guardian (1ª) | O teste novo usa o modelo falso (`respondeu`) e conta chamadas | Observação, nada a aplicar |
| conformidade-reviewer (2ª), llm-integrator (2ª), privacy-guardian (2ª) | `ABRE_UM_BLOCO` é cópia escrita à mão de `SEPARADOR_DE_BLOCO`: um teste de equivalência, ou um comentário nas duas | `TODO.md`, seção "Da correção 2026-12-15-formas-do-colado-no-pedido-de-rubrica, fora dela": as mutações do documento (uma por separador) impedem hoje que as duas divirjam sem o portão ficar vermelho, e a 14.0 não toca `propor-ferramenta.ts` |
| test-engineer (2ª) | Um bloco por caractere na mutação de `ABRE_UM_BLOCO`, com um caso de conferência para `«` e para `–` | `TODO.md`, no mesmo item: a cláusula como um todo tem bloco e o teste já derruba a retirada isolada de `→`; o revisor disse que não bloqueia |
| test-engineer (2ª) | Manter tudo em um único `it` | Nada a aplicar: é a decisão da Mesa da 1ª rodada (`cenarios.md` RF3, linha 63, "no mesmo caso") |
| llm-integrator (2ª) | Manter atualizado o registro do resto aceito (texto curto colado sem pontuação) | Nada a aplicar: o documento já o registra e esta correção não o muda |
