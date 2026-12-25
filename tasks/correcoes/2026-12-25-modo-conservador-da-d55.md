# Correção — com a medida da D55 fora do alvo, a conversa segue indo ao modelo depois de um texto colado

**Origem:** `tasks/prd-chat-e-ferramentas-professor/cenarios.md` §5, item 4; `TODO.md`, "Da tarefa 11.0 da chat-e-ferramentas-professor", 1º item (medida registrada em `317fa55b`)
**Subagentes obrigatórios:** `test-engineer`, `revisor-geral`, `conformidade-reviewer`, `llm-integrator`, `privacy-guardian`, `frontend-reviewer`, `tenancy-guardian`, `infra-guardian`

## Sintoma
A medida do RF8 ficou fora do alvo, e o `cenarios.md` §5, item 4, manda então ligar o modo conservador: depois de um texto colado, a conversa inteira segue sem modelo. Hoje só a mensagem que traz o texto (e a que aponta "isso") é respondida pela regra; a seguinte vai ao modelo e à busca.

## Fora desta correção
nada

## Causa
Da 9.0 e da 11.0, e não é defeito delas: o modo conservador é o que a `cenarios.md` §5 manda ligar só com a medida fora do alvo. O texto colado era decidido mensagem a mensagem, sobre os 8 turnos, e o que não o trazia seguia ao modelo (`respostaAoTextoColado`), com o `ajustar` conferindo a saída.

## Teste que reproduz
`packages/core/src/ia/tasks/texto-colado.test.ts`, "o modo conservador…", e `modelo-soma-d55.test.ts`, "depois de um turno do professor com texto colado, o modelo não é chamado": 11 vermelhos antes (resposta `undefined`, ou seja, ia ao modelo), verdes depois. Depois da resposta à divergência, mais 5 vermelhos antes: os casos da Rubrica pelos passos 1 e 5. Os casos de `apps/api/src/assistente/texto-colado.int.test.ts` foram escritos antes da correção e só rodados depois.

## Correção
- `propor-ferramenta.ts`: depois de um texto colado, a regra responde toda mensagem, sem modelo, na ordem da `cenarios.md` §6: a Rubrica pelo nome, o texto que aponta "Adaptar", o plano, a atividade, a Rubrica por "critério", "descritor" ou "nível", ou a frase fixa. A que aponta "isso" não recebe a Rubrica. "Só conversar", a frase fixa. O ramo do `ajustar` para turno colado saiu, porque ficou inalcançável.
- `proposta.command.ts`: "a conversa inteira" é lida inteira, e não só nos 8 turnos (campo `conversaComTextoColado` da entrada), e a busca é pulada. "Inteira" é o que está guardado: a mensagem colada que o expurgo já apagou deixa de contar, e o texto dela não existe mais para ir a lugar nenhum.
- `retrato-da-d55.json` regravado: 521 campos, todos de "ia ao modelo" para resposta da regra, só nas três chamadas de `semModelo` com turno colado.
- `medir-d55.test.ts`: dois cenários usavam turno colado para chegar ao modelo; a conta testada é a mesma.
- Amostras D37: a 004, a 013 e a 015 da rubrica saíram da avaliação e viraram teste da regra (`pedidos-com-texto-colado.ts`); entraram a 029, a 030 e a 031, escritas pelo Arquiteto, com o `pedagogia-reviewer`.
- `docs/interface.md`, a nota do `docs/runbook.md` e a linha do `TODO.md`.

## Divergência resolvida (25/12/2026, Arquiteto 2; `.processo/ordens/modo-conservador-resposta.md`)
O critério de `avaliacao.md:55` fica: trocaram-se as três amostras que a regra passou a responder. E a Rubrica entra depois do texto colado (passos 1 e 5), salvo na mensagem que aponta "isso": o primeiro desenho desta correção a deixava de fora. Custo aceito e declarado: nas três conversas antigas a professora não recebe o cartão da Rubrica.

## Mutações

--faltando: 0 linhas (24 blocos, 0 motivos)

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/texto-colado.test.ts › o que aponta "isso" e pede adaptação recebe o texto que aponta "Adaptar"
-  return PEDE_ADAPTACAO.test(pedido) ? respostaEmTexto(APONTA_A_ADAPTACAO) : propostaSemTema(pedido)
+  return propostaSemTema(pedido)
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/texto-colado.test.ts › o nome da Rubrica vence "questão"
-  if (CHAMA_A_RUBRICA.test(paraAsDaRubrica)) return respostaDeRubrica(entrada)
+  if (entrada.mensagem === '') return respostaDeRubrica(entrada)
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/texto-colado.test.ts › critério e nível, sem outra ferramenta
-  return FALA_DE_RUBRICA_NA_CONVERSA.test(paraAsDaRubrica) ? respostaDeRubrica(entrada) : fraseFixaDoTextoColado()
+  return fraseFixaDoTextoColado()
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/texto-colado.test.ts › o que aponta "isso" não dá a Rubrica pelo nome
-  if (!APONTA_PARA_O_ANTERIOR.test(pedido)) return respostaNaOrdemDoColado(entrada)
+  if (pedido !== '') return respostaNaOrdemDoColado(entrada)
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/texto-colado.test.ts › depois de um turno colado recebe a proposta sem `tema`
-  return respostaDaFerramentaCitada(pedido) ?? fraseFixaDoTextoColado()
+  return fraseFixaDoTextoColado()
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/texto-colado.test.ts › a atividade com assunto
-  const coladoAntes = entrada.conversaComTextoColado === true || conversaTemTurnoColado(entrada.turnosAnteriores)
+  const coladoAntes = conversaTemTurnoColado(entrada.turnosAnteriores)
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/texto-colado.test.ts › a atividade com assunto
-  const coladoAntes = entrada.conversaComTextoColado === true || conversaTemTurnoColado(entrada.turnosAnteriores)
+  const coladoAntes = entrada.conversaComTextoColado === true
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/texto-colado.test.ts › mesmo com o último pedido limpo: a frase fixa
-  if (entrada.semProposta === true) return coladoAgora || coladoAntes ? fraseFixaDoTextoColado() : undefined
+  if (entrada.semProposta === true) return coladoAgora ? fraseFixaDoTextoColado() : undefined
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/texto-colado.test.ts › em "só conversar" com texto colado na mensagem de agora ou no último pedido
-  if (entrada.semProposta === true) return coladoAgora || coladoAntes ? fraseFixaDoTextoColado() : undefined
+  if (entrada.semProposta === true) return coladoAntes ? fraseFixaDoTextoColado() : undefined
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/texto-colado.test.ts › o plano e a atividade recebem a proposta sem `tema`
-  if (coladoAgora) return respostaNaOrdemDoColado(entrada)
+  if (coladoAgora && coladoAntes) return respostaNaOrdemDoColado(entrada)
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/texto-colado.test.ts › sem turno colado do professor, o pedido segue ao modelo
falha: toBeUndefined()
-  return coladoAntes ? respostaDepoisDoColado(entrada) : undefined
+  return respostaDepoisDoColado(entrada)
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/modelo-soma-d55.test.ts › o modelo diz juízo num pedido que a regra deixou
-    return saida.classificacao === 'juizo_sobre_texto_de_aluno' || entradaPedeJuizo(entrada) ? respostaDaRecusa(entrada) : saida
+    return entradaPedeJuizo(entrada) ? respostaDaRecusa(entrada) : saida
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/modelo-soma-d55.test.ts › a regra barra e o modelo diz `pedido`: segue recusada
-    return saida.classificacao === 'juizo_sobre_texto_de_aluno' || entradaPedeJuizo(entrada) ? respostaDaRecusa(entrada) : saida
+    return saida.classificacao === 'juizo_sobre_texto_de_aluno' ? respostaDaRecusa(entrada) : saida
```

```mutacao
arquivo: apps/api/src/assistente/proposta.command.ts
teste: apps/api/src/assistente/texto-colado.int.test.ts › vão à tarefa as 8 últimas, da mais antiga para a mais nova
-    turnosAnteriores: falas.slice(0, TURNOS_ANTERIORES_NA_CONVERSA).reverse().map(turnoAnterior),
+    turnosAnteriores: falas.slice(-TURNOS_ANTERIORES_NA_CONVERSA).reverse().map(turnoAnterior),
```

```mutacao
arquivo: apps/api/src/assistente/proposta.command.ts
teste: apps/api/src/assistente/texto-colado.int.test.ts › vão à tarefa as 8 últimas, da mais antiga para a mais nova
-    turnosAnteriores: falas.slice(0, TURNOS_ANTERIORES_NA_CONVERSA).reverse().map(turnoAnterior),
+    turnosAnteriores: falas.slice().reverse().map(turnoAnterior),
```

```mutacao
arquivo: apps/api/src/assistente/proposta.command.ts
teste: apps/api/src/assistente/texto-colado.int.test.ts › o colado vale para a conversa inteira
-  const falas = await conversa.anteriores(pergunta.threadId, pergunta.id, A_CONVERSA_INTEIRA, { soFalas: true })
+  const falas = await conversa.anteriores(pergunta.threadId, pergunta.id, TURNOS_ANTERIORES_NA_CONVERSA, { soFalas: true })
```

```mutacao
arquivo: apps/api/src/assistente/proposta.command.ts
teste: apps/api/src/assistente/texto-colado.int.test.ts › a resposta longa do Assistente, com a página citada, não liga o modo conservador
-    conversaComTextoColado: falas.some((fala) => fala.autor === 'usuario' && trazTextoColadoNaConversa(turnoAnterior(fala).texto)),
+    conversaComTextoColado: falas.some((fala) => trazTextoColadoNaConversa(turnoAnterior(fala).texto)),
```

```mutacao
arquivo: apps/api/src/assistente/proposta.command.ts
teste: apps/api/src/assistente/texto-colado.int.test.ts › a resposta longa do Assistente, com a página citada, não liga o modo conservador
-    conversaComTextoColado: falas.some((fala) => fala.autor === 'usuario' && trazTextoColadoNaConversa(turnoAnterior(fala).texto)),
+    conversaComTextoColado: falas.some((fala) => fala.autor === 'usuario'),
```

```mutacao
arquivo: apps/api/src/assistente/proposta.command.ts
teste: apps/api/src/assistente/texto-colado.int.test.ts › o pedido curto e limpo não vai à busca nem ao modelo
-    if (conversaComTextoColado || buscadas.some(trazTextoColadoNaConversa)) return []
+    if (buscadas.some(trazTextoColadoNaConversa)) return []
```

```mutacao
arquivo: apps/api/src/assistente/proposta.command.ts
teste: apps/api/src/assistente/texto-colado.int.test.ts › dois-pontos, tema de 12 palavras
-    if (conversaComTextoColado || buscadas.some(trazTextoColadoNaConversa)) return []
+    if (conversaComTextoColado) return []
```

```mutacao
arquivo: apps/api/src/assistente/proposta.command.ts
teste: apps/api/src/assistente/texto-colado.int.test.ts › o colado vale para a conversa inteira
-        ...(conversaComTextoColado ? { conversaComTextoColado } : {}),
+
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/texto-colado.test.ts › o que aponta com "isto" também não
-const APONTA_PARA_O_ANTERIOR = /\b(isso|isto|esse texto)\b/
+const APONTA_PARA_O_ANTERIOR = /\b(isso|esse texto)\b/
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/texto-colado.test.ts › o que aponta com "esse texto" também não
-const APONTA_PARA_O_ANTERIOR = /\b(isso|isto|esse texto)\b/
+const APONTA_PARA_O_ANTERIOR = /\b(isso|isto)\b/
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/texto-colado.test.ts › o que aponta "isso" não dá a Rubrica pelo nome
-const APONTA_PARA_O_ANTERIOR = /\b(isso|isto|esse texto)\b/
+const APONTA_PARA_O_ANTERIOR = /\b(isto|esse texto)\b/
```

## Recomendações sem aplicar

Da rodada 1 (`.processo/ordens/2026-12-25-modo-conservador-da-d55-r1.md`):

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| conformidade-reviewer 1ª (rec. 1 e 2), test-engineer 1ª (rec. 1) | Com o colado fora dos 8 turnos, o juízo não lê `conversaComTextoColado`: "faz uma rubrica pra isso" recebe o cartão da Rubrica, e "ficou bom?" a frase fixa em vez da recusa (conferido por sonda na árvore desta rodada) | `TODO.md`, dono Arquiteto, antes da validação: a `cenarios.md` §5, item 4, e §6 tratam do assunto; mudar muda comportamento (armar o juízo ou declarar o custo) |
| privacy-guardian 1ª (rec. 1) | A troca de nome da eliminação pode encurtar a mensagem colada e devolver a conversa ao modelo | `TODO.md`, dono Arquiteto: muda comportamento ou a `cenarios.md` §5, item 4 |
| revisor-geral 1ª (rec. 1 e 2) | Declarar o expurgo no §5, item 4; alinhar o "Só conversar" da §6 | `TODO.md`, dono Arquiteto: texto da spec |
| revisor-geral 1ª (rec. 3) | `docs/avaliacao-de-modelos.md:66` diz que só a mensagem com texto colado não chega ao modelo | `TODO.md`, dono Arquiteto: arquivo que esta correção não toca |
| privacy-guardian 1ª (rec. 2) | `docs/lgpd.md:70` não diz que a conversa pode trazer texto de aluno colado | `TODO.md`, dono Arquiteto: anterior a esta correção, arquivo que ela não toca |
| llm-integrator 1ª, infra-guardian 1ª (rec. 1) | Separar em duas leituras: os 8 turnos e só o `conteudo` das falas do professor | `TODO.md`, dono Implementador, trabalho próprio: pede consulta nova no repository, que esta correção não toca |
| test-engineer 1ª (rec. 2) | "disso", "para essa redação", "com esse trecho", "do texto acima" recebem o cartão da Rubrica | `TODO.md`, dono Arquiteto: a lista da spec é fechada |
| frontend-reviewer 1ª (rec. 1 e 2) | Dizer na frase que o motivo é o texto anterior; botão "Começar uma nova" sob a resposta | `TODO.md`, dono Arquiteto: a frase está fixada na `cenarios.md` §6, e o botão é tela nova |
| conformidade-reviewer 1ª (rec. 3), privacy-guardian 1ª (rec. 3) | Fotografar a conversa depois de um texto colado | `TODO.md`, dono Arquiteto: o `foto` da vitrine não digita nem envia |
| frontend-reviewer 1ª (rec. 4) | "FERRAMEN…" e nome da escola cortados a 360 px | Recusada: anterior a esta correção e já registrada no `TODO.md` |

Da rodada 2 (`.processo/ordens/2026-12-25-modo-conservador-da-d55-r2.md`):

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| revisor-geral 2ª (rec. 1), test-engineer 2ª (rec. 1) | O juízo não vale para a conversa inteira (já no `TODO.md`, "antes da validação"). Quando o Arquiteto decidir, o comportamento escolhido precisa de um caso de integração com o texto colado antes dos 8 turnos | `TODO.md`, no item que já existe, dono Arquiteto, antes da validação |
| revisor-geral 2ª (rec. 2) | Depois do cartão da Rubrica, o "Só conversar" tem duas respostas ("faz uma rubrica do seminário": o texto que aponta o cartão; "rubrica da questão 2": a frase fixa), e o botão promete o mesmo nos dois (`Conversa.tsx:36`) | `TODO.md`, no item que alinha o "Só conversar" da §6, dono Arquiteto |
| revisor-geral 2ª (rec. 3) | A ressalva nova do `docs/interface.md:221-223` é ambígua ("antes do texto colado"); trocar pelo exemplo do pedido com verbo | `TODO.md`, dono Arquiteto: recomendação de rodada aprovada, não abre outro ciclo |
| revisor-geral 2ª (rec. 4) | O item da 17.0 sobre "sobre isso" mostrar "o texto colado continua sem ser lido" pode ter perdido a causa | `TODO.md`, no próprio item, dono Arquiteto: reavaliar e fechar, ou dizer o que resta |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-12-25 12:00:38 | 2026-12-25 12:01:05 | `tenancy-guardian` | 1 | APROVADO | a5a809efbaa51bedd |
| 2026-12-25 12:00:11 | 2026-12-25 12:01:22 | `conformidade-reviewer` | 1 | APROVADO | a2c93081cb72a13cf |
| 2026-12-25 12:00:05 | 2026-12-25 12:01:23 | `revisor-geral` | 1 | APROVADO | aa30fe7de4f996865 |
| 2026-12-25 12:00:25 | 2026-12-25 12:01:33 | `privacy-guardian` | 1 | APROVADO | a0159eec13df74695 |
| 2026-12-25 12:00:18 | 2026-12-25 12:01:41 | `llm-integrator` | 1 | APROVADO | a222fc73861ada7b6 |
| 2026-12-25 12:00:32 | 2026-12-25 12:02:01 | `frontend-reviewer` | 1 | APROVADO | a4f025aa4e7291652 |
| 2026-12-25 11:59:58 | 2026-12-25 12:02:02 | `test-engineer` | 1 | REPROVADO | ad5ec179652a7fd7a |
| 2026-12-25 12:00:45 | 2026-12-25 12:02:23 | `infra-guardian` | 1 | APROVADO | a4ed6347773a00633 |
| 2026-12-25 12:16:04 | 2026-12-25 12:16:31 | `test-engineer` | 2 | APROVADO | a12b3d44960a9f8f9 |
| 2026-12-25 12:16:11 | 2026-12-25 12:17:03 | `revisor-geral` | 2 | APROVADO | a05606fcfdf4445ae |
