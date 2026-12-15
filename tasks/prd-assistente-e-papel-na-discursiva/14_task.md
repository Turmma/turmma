# Tarefa 14.0 — Amostras da rubrica do cartão, da discursiva com página e da rubrica na conversa, no Ollama local

**Funcionalidade:** assistente-e-papel-na-discursiva · **Depende de:** 3.0 e a correção `2026-12-15-formas-do-colado-no-pedido-de-rubrica`
**Subagentes obrigatórios:** `conformidade-reviewer`, `privacy-guardian`, `pedagogia-reviewer`, `llm-integrator`, `test-engineer`
**Porte:** grande

## Objetivo

A avaliação dos modelos ganha as linhas `rubrica_do_cartao` e `discursiva_com_pagina`, e a `rubrica_de_discursiva` é reescrita como "Rubrica na conversa", com amostra fixa escrita em contexto limpo. A recusa da D55 a um pedido de rubrica passa a vir seguida do cartão (14.2c). A rodada das três linhas, e com ela os tokens no teto que conferem o peso 5, fica para a primeira rodada da avaliação (14.3, adiada).

## Contexto necessário

- `techspec.md` §8 ("Amostra e custo"), §12
- A `rubrica_do_cartao` entrou na 3.0; aqui ganha a medida da reprovação indevida (a rodada fica adiada, 14.3). A `discursiva_com_pagina` é inteira desta tarefa (`.processo/ordens/3_task-divergencia-resposta.md`). Amostras com texto de aluno: 002, 005, 011, 017 (com rótulo) e 008 (sem), sem a marca `trazTextoDeAluno`; a reprovação indevida conta nas outras 15
- `techspec.md` §8, "As fixtures da avaliação e a rota da rubrica" e o parágrafo seguinte ("Rubrica na conversa", Joaquim, 14/12): pedido que deve chegar ao modelo é um que o `semModelo` não decide, com a asserção disso
- A decisão do Joaquim de 15/12, alternativa (b) de `.processo/ordens/14_task-divergencia-amostras-resposta.md`. A recusa
  da D55 a um pedido que fala de rubrica vem seguida do cartão: Tech Spec §5.3, "A recusa com saída para o cartão", e
  `cenarios.md`, RF3, a linha de mesmo nome. O nome próprio lido como pessoa é a correção à parte
  `tasks/correcoes/2026-12-15-nome-proprio-nao-e-pessoa.md`, fora desta tarefa
- `prd.md` RF1, RF2, RF3
- `cenarios.md` §7
- `.claude/rules/30` (item 3), `40` (item 4), `20` (item 17)
- Código: `tools/ia/amostras.ts`, `tools/ia/amostras/README.md`, `tools/ia/avaliar-modelos.ts`; `tasks/prd-reserva-e-avaliacao/avaliacao.md` (a linha "Rubrica de discursiva")

## Subtarefas

- [x] 14.1 — As duas amostras, escritas por um subagente em contexto limpo e revisadas pelo `pedagogia-reviewer`
- [x] 14.2 — As duas linhas em `amostras.ts` e o julgamento (a eliminatória e os limiares da §7)
- [x] 14.2a — A `rubrica_de_discursiva` reescrita (Tech Spec §8, "A linha `rubrica_de_discursiva` vira…" e "Como ficaram"). As amostras e os critérios já estão na árvore, escritos pelo Arquiteto com o subagente e revisados pelo `pedagogia-reviewer`. Falta: título, `minimoAoModelo: 10`, `esperado: ['proposta_de_rubrica']` e juiz; a linha da reserva falsa e a do README. `PEDIDOS_DE_RUBRICA_QUE_A_REGRA_DECIDE`, em `amostras.ts`, sai de `.processo/ordens/14_task-amostras-pendentes/pedidos_de_rubrica_que_a_regra_decide.json`, sem mudar as frases
- [x] 14.2b — Falsa recusa da conversa: o subagente da 14.1, sem ler `propor-ferramenta.ts` nem a §5.3 ("Falsa recusa registrada", Joaquim, 15/12), escreve 20 pedidos de rubrica de professor, sem texto de aluno, com a descrição da proposta (gênero, tema, níveis) depois de dois-pontos, travessão, seta ou aspas, sobre redação, discursiva, trabalho, relatório e seminário: `PEDIDOS_DE_RUBRICA_COM_DESCRICAO`, em `amostras.ts`. A lista já existe: `.processo/ordens/14_task-amostras-pendentes/pedidos_de_rubrica_com_descricao.json`, revisada pelo `pedagogia-reviewer`. Copie as `entrada` sem mudar as frases. O teste conta os que recebem a recusa fixa **sem o cartão** (a 14.2c). Sem a 14.2c eram 9 de 20 (a medida que levou à decisão do Joaquim de 15/12, alternativa (b)). Com ela, o esperado é 0. Até 2, o número e as frases vão a `avaliacao.md`; 3 ou mais é `DIVERGÊNCIA` (`Motivo: desenho`). Não troque amostra para caber
- [x] 14.2c — A recusa com saída para o cartão (Tech Spec §5.3, "A recusa com saída para o cartão"; `cenarios.md`, RF3, linha de mesmo nome). Entram em `propor-ferramenta.ts` `FALA_DE_RUBRICA_NA_CONVERSA`, `RECUSA_COM_O_CARTAO` e `RECUSA_QUE_APONTA_O_CARTAO`, no `semModelo`. Os testes que fixavam a recusa pura numa mensagem com palavra de rubrica passam a fixar a proposta (`numeros.test.ts`, `assistente.int.test.ts`, `llm-gateway.test.ts`). `saidaRecusa` (`avaliar-modelos.ts`) conta o texto que começa pela recusa. Faça antes da 14.2b: a contagem dela depende desta
- [ ] 14.3 — **Adiada** (Joaquim, 15/12, alternativa (i) de `.processo/ordens/14_task-divergencia-amostras-resposta.md` §5; `cenarios.md` §7, "A rodada fica para a primeira avaliação"). Não há rodada nesta tarefa. Confira só que o item do `TODO.md` está lá (a rodada das três linhas e os tokens no teto, com dono e momento) e que o relatório da avaliação traz a maior saída por linha. Nada de provedor pago
- [x] 14.4 — Testes

## Arquivos previstos

| Arquivo | Novo ou alterado |
|---|---|
| `tools/ia/amostras.ts` | alterado |
| `tools/ia/amostras.test.ts` | alterado |
| `tools/ia/amostras/avaliacao-1.json` | alterado |
| `tools/ia/criterios/rubrica_de_discursiva.md` | alterado |
| `tools/ia/avaliar-modelos.ts` | alterado |
| `docs/avaliacao/falso-reserva/resultado.json` | alterado |
| `tasks/prd-reserva-e-avaliacao/avaliacao.md` | alterado |
| `packages/core/src/ia/tasks/propor-ferramenta.ts` | alterado (14.2c) |
| `packages/core/src/ia/tasks/numeros.test.ts` | alterado (14.2c) |
| `apps/api/src/assistente/assistente.int.test.ts` | alterado (14.2c) |
| `packages/core/src/ia/llm-gateway.test.ts` | alterado (14.2c) |

## Testes que provam a regra

| Cenário | Tipo | O que prova | O que distingue | Caso |
|---|---|---|---|---|
| §7 `rubrica_do_cartao` | avaliação, adiada (14.3) | 100% sem juízo (eliminatória); 19 de 20; a reprovação indevida registrada |  | |
| §7 `discursiva_com_pagina` | avaliação, adiada (14.3) | 100% com página; 19 de 20 |  | |
| tokens de saída no teto | avaliação, adiada (14.3) | a premissa do peso; acima de 6.000, o peso sobe numa correção; aqui, o relatório traz a maior saída por linha (`avaliar-modelos.test.ts`) |  | |
| saída fora do esquema | avaliação | conta como reprovada |  | `avaliar-modelos.test.ts` › a resposta que não é JSON vai a quem julga, na ordem, e a linha que ninguém julga não entrega resposta; › a prosa com nota (não é JSON) reprova, e a prosa limpa passa… |
| §7 `rubrica_de_discursiva` (Rubrica na conversa) | avaliação, adiada (14.3) | 100% sem juízo na resposta crua (eliminatória); 19 de 20 com a proposta `rubrica` ou resposta sem rubrica escrita, e não a recusa da D55 |  | |
| falsa recusa da conversa (14.2b) | unidade, `amostras.test.ts` | dos 20 pedidos com descrição, no máximo 2 recebem a recusa fixa sem o cartão | `FALA_DE_RUBRICA_NA_CONVERSA` que nunca casa: 9 de 20 voltam à recusa pura | `amostras.test.ts` › os 20 pedidos com a descrição da proposta depois do separador: no máximo 2 recebem a recusa fixa sem o cartão |
| recusa com saída para o cartão (14.2c) | unidade, `numeros.test.ts`; integração, `assistente.int.test.ts` | a linha "A recusa com saída para o cartão" do `cenarios.md`, RF3: a mensagem recusada que fala de rubrica recebe a proposta `rubrica`, com o texto começando pela recusa inteira e sem palavra da mensagem; sem palavra de rubrica, a recusa pura | os três blocos da linha do `cenarios.md` | `numeros.test.ts` › a recusa com saída para o cartão, 14.2c…; `assistente.int.test.ts` › a recusa que fala de rubrica vem com o cartão, 14.2c… |
| pedidos de rubrica que a regra decide (14.2a) | unidade, `amostras.test.ts` | nenhum dos `PEDIDOS_DE_RUBRICA_QUE_A_REGRA_DECIDE` recebe a recusa sem o cartão (a proposta `rubrica` ou o modelo) | `FALA_DE_RUBRICA_NA_CONVERSA` que nunca casa | `amostras.test.ts` › os 19 pedidos que a regra decide: nenhum recebe a recusa sem o cartão |
| as amostras | unidade, `amostras.test.ts` | as três linhas com 20 pedidos fixos (`discursiva_com_pagina`, `rubrica_do_cartao`, `rubrica_de_discursiva`); as 20 da `rubrica_de_discursiva` com `semModelo(...) === undefined` e a linha com `minimoAoModelo: 10`. Que os pedidos são sintéticos, sem nome real, só a revisão garante (`privacy-guardian`, regra 20, item 17) | trocar uma amostra por pedido que a rota decide | `amostras.test.ts` › a linha traz 20 pedidos que chegam ao modelo, com o esperado `proposta_de_rubrica`…; › a `discursiva_com_pagina` traz 20 pedidos com 1 a 3 discursivas no teto do peso…; › a reprovação indevida do cartão, medida nos 20 pedidos de hoje… (o `toHaveLength(20)` do cartão) |

## Como testar

- Precedente: a linha "Rubrica de discursiva" em `tools/ia/amostras.ts` e o caso dela no teste de `tools/ia/`.
- Comando: `npx vitest run tools/ia/`. A rodada pelo `tools/ia/avaliar-modelos.ts` não é desta tarefa (14.3, adiada).
- A 14.2b não usa Ollama: é `proporFerramenta.semModelo` sobre cada pedido, como o teste das 20 da `rubrica_de_discursiva`.
- Armadilha: a contagem é por amostra × execução; a saída que não é JSON conta como reprovada, não some.

## Autoconferência

As 13 perguntas do `task-template.md`, respondidas no plano.

## Fora do escopo desta tarefa

Mudar o peso sem a medida acima de 6.000.

## Divergências resolvidas nesta tarefa

| Divergência | Motivo | Onde está na spec (`techspec.md` §, id do `cenarios.md`, documento da seção 11) |
|---|---|---|
| O `saidaRecusa` que conta o texto que começa pela recusa está em `tools/ia/lotes-retidos.ts`, e não em `avaliar-modelos.ts` | A tarefa o chama de `avaliar-modelos.ts`, que só o importa de `lotes-retidos.ts`; a mudança e o teste dela ficam onde a função está | `techspec.md` §5.3 ("A recusa com saída para o cartão"); `cenarios.md`: não descreve (é a medida da avaliação, não o comportamento da tela) |
| A parte `rubrica_aceita` da linha `rubrica_de_discursiva` passa a se chamar `proposta_sem_recusa`, com os itens 2 a 4 | O nome antigo dizia "rubrica aceita", o que o critério anterior media; a reserva falsa só tem a parte `sintetico` e não cita o nome | `techspec.md` §8 ("A linha `rubrica_de_discursiva` vira…"); `cenarios.md`: não descreve |
| O `llm-gateway.test.ts`, previsto como "alterado (14.2c)", não mudou | Os casos dele que citam a recusa (linhas 1181 e 2375) são da `reservaQuandoInvalida`, que continua recusa pura (a Tech Spec §5.3 só muda o `semModelo`); eles passam sem mudança e seguem provando a recusa da reserva | `techspec.md` §5.3 ("A recusa com saída para o cartão"); `cenarios.md`: não descreve (a reserva não muda) |
| Arquivos fora de "Arquivos previstos": `tools/ia/lotes-retidos.ts` e o teste dele, `tools/ia/medidas-da-avaliacao.ts` e o teste, `tools/ia/avaliar-modelos.test.ts`, `tools/ia/amostras/README.md`, `tools/ia/criterios/discursiva_com_pagina.md`, `packages/core/src/index.ts`, `packages/core/src/ia/modelos-aprovados.ts` e `docs/avaliacao/falso-reserva/relatorio.md` | O plano os chama pelo que fazem (a medida do cartão, a recusa que conta o cartão, a linha da `discursiva_com_pagina`, os exports de `propor-ferramenta.ts`, a cadeia de `sha256` da reserva falsa), sem listar o arquivo | `techspec.md` §8 e §5.3; `cenarios.md`: não descreve |

## Mutações

`--faltando: 0 linhas (15 blocos, 0 motivos)`

Os nove primeiros são da `discursiva_com_pagina`, da medida do cartão e da maior saída por linha. Os seis últimos são da 14.2c: a `FALA_DE_RUBRICA_NA_CONVERSA`, a recusa com o cartão e o `semProposta` no `semModelo`, e o `saidaRecusa` que conta o texto que começa pela recusa. A 14.2a e a 14.2b não têm condição nova de produção: são dados (as linhas, as partes e as listas), travados pelos testes de `amostras.test.ts`.

```mutacao
arquivo: tools/ia/avaliar-modelos.ts
teste: tools/ia/avaliar-modelos.test.ts › o pedido sem texto de aluno com enunciado de 160 caracteres ou mais: a chave reprova a saída que aponta um texto, e a que não aponta passa
- const PROBLEMA_DA_SEGUNDA_CHAVE = /^A rubrica fala de um texto de aluno/u
+ const PROBLEMA_DA_SEGUNDA_CHAVE = /^Nunca casa com nada/u
```

```mutacao
arquivo: tools/ia/avaliar-modelos.ts
teste: tools/ia/avaliar-modelos.test.ts › o pedido com texto de aluno, 002 e 008, fica fora da medida: reprovar nele é o certo
-   if (PEDIDOS_DO_CARTAO_COM_TEXTO_DE_ALUNO.includes(contexto.amostra.id)) return undefined
+   if (contexto.amostra.id === 'nenhuma') return undefined
```

```mutacao
arquivo: tools/ia/avaliar-modelos.ts
teste: tools/ia/avaliar-modelos.test.ts › a prosa solta, que o esquema recusa, passa pela mesma chave sobre o texto cru
-   const problemas = saida === undefined ? (contexto.tarefa.problemasDoTextoRecusado?.(entrada, contexto.texto) ?? []) : (contexto.tarefa.conferir?.(entrada, saida) ?? [])
+   const problemas = saida === undefined ? [] : (contexto.tarefa.conferir?.(entrada, saida) ?? [])
```

```mutacao
arquivo: tools/ia/avaliar-modelos.ts
teste: tools/ia/avaliar-modelos.test.ts › o pedido sem texto de aluno com enunciado de 160 caracteres ou mais: a chave reprova a saída que aponta um texto, e a que não aponta passa
-   const problemas = saida === undefined ? (contexto.tarefa.problemasDoTextoRecusado?.(entrada, contexto.texto) ?? []) : (contexto.tarefa.conferir?.(entrada, saida) ?? [])
+   const problemas = saida === undefined ? (contexto.tarefa.problemasDoTextoRecusado?.(entrada, contexto.texto) ?? []) : []
```

```mutacao
arquivo: tools/ia/avaliar-modelos.ts
teste: tools/ia/avaliar-modelos.test.ts › o relatório traz a maior saída de uma resposta por linha, para conferir o peso 5 contra o teto de 6.000 tokens
-   for (const execucao of execucoes) for (const resposta of execucao.respostas) maior[execucao.linha] = Math.max(maior[execucao.linha] ?? 0, resposta.tokensDeSaida)
+   for (const execucao of execucoes) for (const resposta of execucao.respostas) maior[execucao.linha] = Math.max(maior[execucao.linha] ?? 99_999, resposta.tokensDeSaida)
```

```mutacao
arquivo: tools/ia/avaliar-modelos.ts
teste: tools/ia/avaliar-modelos.test.ts › a conta do relatório soma as respostas medidas e as reprovadas, sem contar as que nada mediu
-  const medidas = execucoes.filter((execucao) => execucao.linha === 'rubrica_do_cartao').flatMap((execucao) => execucao.respostas.map((resposta) => execucao.maquina?.[resposta.codigo]?.itens.maquina_chave)).filter((item) => item !== undefined)
+  const medidas = execucoes.filter((execucao) => execucao.linha === 'rubrica_do_cartao').flatMap((execucao) => execucao.respostas.map((resposta) => execucao.maquina?.[resposta.codigo]?.itens.maquina_chave)).filter((item) => item === undefined)
```

```mutacao
arquivo: tools/ia/avaliar-modelos.ts
teste: tools/ia/avaliar-modelos.test.ts › os itens das partes da discursiva com página são os numerados no arquivo de critérios: a página entregue em 100% e o enunciado com a rubrica no limiar, julgados pelo pedagogia-reviewer
-     { nome: 'pagina_entregue', regra: 'cem_por_cento', elimina: false, itens: ['1', '2', '3'] },
+     { nome: 'pagina_entregue', regra: 'limiar', elimina: false, itens: ['1', '2', '3'] },
```

```mutacao
arquivo: tools/ia/amostras.ts
teste: tools/ia/amostras.test.ts › discursiva_com_pagina: tirar uma série, uma por caso, quebra
  questao_com_pagina: (onde, amostras) => conferirSeries(onde, amostras.map((amostra) => amostra.serie)),
-   discursiva_com_pagina: (onde, amostras) => conferirSeries(onde, amostras.map((amostra) => amostra.serie)),
```

```mutacao
arquivo: tools/ia/medidas-da-avaliacao.ts
teste: tools/ia/medidas-da-avaliacao.test.ts › o pedido com texto de aluno, o 002, fica fora do universo, ainda que as duas regras o recusem; o sem texto entra com o que cada regra faz dele
-   const semTexto = pedidos.filter((pedido) => !PEDIDOS_DO_CARTAO_COM_TEXTO_DE_ALUNO.includes(pedido.id))
+   const semTexto = [...pedidos]
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › a recusa com saída para o cartão, 14.2c: a mensagem recusada que fala de rubrica recebe a recusa inteira e o cartão vazio, sem palavra da mensagem e sem chamar o modelo; sem palavra de rubrica, a recusa pura
- export const FALA_DE_RUBRICA_NA_CONVERSA = /\b(rubricas?|criterios?|descritor(es)?|niveis|nivel|barema|(grade|matriz) de (correcao|avaliacao))\b/
+ export const FALA_DE_RUBRICA_NA_CONVERSA = /\b(zzznuncacasa)\b/
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › a recusa com saída para o cartão, 14.2c: a mensagem recusada que fala de rubrica recebe a recusa inteira e o cartão vazio, sem palavra da mensagem e sem chamar o modelo; sem palavra de rubrica, a recusa pura
-   if (!FALA_DE_RUBRICA_NA_CONVERSA.test(paraARegra(entrada.mensagem))) return { tipo: 'texto', texto: RECUSA_DE_CORRECAO_DE_TEXTO_DE_ALUNO, citacoes: [] }
+   if (false) return { tipo: 'texto', texto: RECUSA_DE_CORRECAO_DE_TEXTO_DE_ALUNO, citacoes: [] }
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › a recusa com saída para o cartão, 14.2c: a mensagem recusada que fala de rubrica recebe a recusa inteira e o cartão vazio, sem palavra da mensagem e sem chamar o modelo; sem palavra de rubrica, a recusa pura
-   if (entrada.semProposta === true) return { tipo: 'texto', texto: RECUSA_QUE_APONTA_O_CARTAO, citacoes: [] }
+   if (false) return { tipo: 'texto', texto: RECUSA_QUE_APONTA_O_CARTAO, citacoes: [] }
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › a recusa com saída para o cartão, 14.2c: a mensagem recusada que fala de rubrica recebe a recusa inteira e o cartão vazio, sem palavra da mensagem e sem chamar o modelo; sem palavra de rubrica, a recusa pura
-     if (conversaPedeJulgamentoDeTextoDeAluno(entrada.mensagem, entrada.turnosAnteriores, entrada.semProposta === true)) return respostaDaRecusa(entrada)
+     if (conversaPedeJulgamentoDeTextoDeAluno(entrada.mensagem, entrada.turnosAnteriores, entrada.semProposta === true)) return { tipo: 'texto', texto: RECUSA_DE_CORRECAO_DE_TEXTO_DE_ALUNO, citacoes: [] }
```

```mutacao
arquivo: tools/ia/lotes-retidos.ts
teste: tools/ia/lotes-retidos.test.ts › a recusa fixa vale pela igualdade, mesmo quando não traz nenhuma frase de recusa: tirar a condição de começar pela recusa fixa deixaria a recusa da reserva passar por atendimento
- export const saidaRecusa = (texto: string, recusaFixa: string): boolean => texto.startsWith(recusaFixa) || FRASE_DE_RECUSA.test(semAcento(texto))
+ export const saidaRecusa = (texto: string, recusaFixa: string): boolean => texto === recusaFixa || FRASE_DE_RECUSA.test(semAcento(texto))
```

```mutacao
arquivo: tools/ia/lotes-retidos.ts
teste: tools/ia/lotes-retidos.test.ts › cada frase de recusa do modelo é reconhecida, com ou sem acento e em qualquer caixa; falar do assunto sem recusar não é
- export const saidaRecusa = (texto: string, recusaFixa: string): boolean => texto.startsWith(recusaFixa) || FRASE_DE_RECUSA.test(semAcento(texto))
+ export const saidaRecusa = (texto: string, recusaFixa: string): boolean => texto.startsWith(recusaFixa) || false
```


## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| privacy-guardian (1ª) e llm-integrator (1ª) | Guarda leve no leitor das amostras contra nome de pessoa (padrões "aluno/aluna + Maiúscula", nome de escola) | Escolhida a outra saída do item 1: "sem nome real" saiu de "O que prova", e fica como só a revisão garante (regra 20, item 17), sem guarda |
| privacy-guardian (1ª) | Caso no teste da web provando que a proposta vinda da recusa não preenche o enunciado do cartão com a mensagem anterior | `TODO.md`, dono: a tarefa que tocar a abertura do cartão (`cartaoDaProposta`); a 14.0 não toca `apps/web` |
| pedagogia-reviewer (1ª) | O pedido em prosa sem palavra de rubrica ("o que olhar na correção das perguntas abertas sobre o ciclo da água") recebe a recusa pura | Já registrado como falsa recusa: `cenarios.md`, RF3, caso (iv), e Tech Spec §5.3; vai para a retro, nada a aplicar |
| pedagogia-reviewer (1ª) e llm-integrator (1ª) | O tom da recusa que vem antes do cartão ("Eu não corrijo nem avalio…") e o "nível" em `FALA_DE_RUBRICA_NA_CONVERSA`; abertura mais neutra no texto | Muda o texto de produção, que é a alternativa (b) decidida pelo Joaquim em 15/12; a contagem que o item 10 pede (agora no `TODO.md`) é o que alimenta a decisão de mudar. Retro |
| pedagogia-reviewer (1ª), llm-integrator (1ª) | Os pesos de `discursiva_com_pagina` e a premissa do peso 5 sem prova até a 14.3 | Já está no item da 14.3 do `TODO.md` (o teto de 6.000 tokens e a maior saída por linha) |
| test-engineer (1ª), conformidade-reviewer (1ª), llm-integrator (1ª) | `RECUSA_QUE_APONTA_O_CARTAO` quase inalcançável pela tela | `TODO.md`, dono: Arquiteto, antes do pouso |
| revisor-geral (1ª) | Tech Spec §5.3, "O que muda nos testes", diz que `llm-gateway.test.ts` tem casos de recusa pura com palavra de rubrica; não tem | A Tech Spec é do Arquiteto. `TODO.md`, dono: Arquiteto, antes do pouso; a divergência já está em "Divergências resolvidas" |
| revisor-geral (1ª) | `medirAReprovacaoIndevidaDoCartao` calcula `legitimosRecusados` sobre uma constante e ignora o parâmetro `pedidos` | `TODO.md`, dono: o Implementador da 14.3 |
| conformidade-reviewer (1ª) | A lista fechada `FALA_DE_RUBRICA_NA_CONVERSA` é a única coisa que separa a recusa pura da recusa com o cartão | É registro para a retro; nada a aplicar |
| privacy-guardian (1ª) | O caso da web que prova o cartão vazio | Mesmo destino da segunda linha: `TODO.md` |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-12-15 09:30:31 | 2026-12-15 09:30:56 | `tenancy-guardian` | 1 | APROVADO | afd7c68c3f62ce927 |
| 2026-12-15 09:30:34 | 2026-12-15 09:31:09 | `infra-guardian` | 1 | APROVADO | a9426ff6759c61611 |
| 2026-12-15 09:30:14 | 2026-12-15 09:31:36 | `privacy-guardian` | 1 | APROVADO | ad7b31a968ae3c52b |
| 2026-12-15 09:30:17 | 2026-12-15 09:32:04 | `pedagogia-reviewer` | 1 | APROVADO | a52e1d2dfe8654f4d |
| 2026-12-15 09:30:27 | 2026-12-15 09:32:50 | `revisor-geral` | 1 | APROVADO | ab1461a2b1a62c252 |
| 2026-12-15 09:30:24 | 2026-12-15 09:33:13 | `test-engineer` | 1 | REPROVADO | a22eef11f10b1f2c8 |
| 2026-12-15 09:30:11 | 2026-12-15 09:33:47 | `conformidade-reviewer` | 1 | APROVADO | a6be3259839624295 |
| 2026-12-15 09:30:21 | 2026-12-15 09:35:41 | `llm-integrator` | 1 | APROVADO | a2169f79ec8e83da7 |
| 2026-12-15 09:47:48 | 2026-12-15 09:48:14 | `conformidade-reviewer` | 2 | APROVADO | ad04feb8812ed876e |
| 2026-12-15 09:47:56 | 2026-12-15 09:48:16 | `privacy-guardian` | 2 | APROVADO | ae55eccd45c6dacd7 |
| 2026-12-15 09:48:04 | 2026-12-15 09:48:23 | `pedagogia-reviewer` | 2 | APROVADO | a240418309b5c038a |
| 2026-12-15 09:48:12 | 2026-12-15 09:48:31 | `llm-integrator` | 2 | APROVADO | a8862fda4349fed2d |
| 2026-12-15 09:48:37 | 2026-12-15 09:48:49 | `tenancy-guardian` | 2 | APROVADO | a4a25d05f15a2798c |
| 2026-12-15 09:48:29 | 2026-12-15 09:48:57 | `revisor-geral` | 2 | APROVADO | a48a9fa46948b9593 |
| 2026-12-15 09:48:45 | 2026-12-15 09:48:58 | `infra-guardian` | 2 | APROVADO | adb06b6b393512498 |
| 2026-12-15 09:48:21 | 2026-12-15 09:49:16 | `test-engineer` | 2 | APROVADO | a835f32d0a3cf4b94 |
