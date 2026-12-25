# Correção — o juízo da D55 lê só os 8 turnos, e não a conversa inteira depois de um texto colado

**Origem:** `TODO.md`, "Da correção 2026-12-25-modo-conservador-da-d55, fora dela", linha "Antes da validação"; decisão do Arquiteto 2 em `dd590cb0` (`cenarios.md` §1 e §6, `techspec.md` §7b)
**Subagentes obrigatórios:** `test-engineer`, `revisor-geral`, `conformidade-reviewer`, `llm-integrator`, `privacy-guardian`, `tenancy-guardian`, `infra-guardian`

## Sintoma
Com o texto colado antes dos 8 turnos que acompanham a mensagem, "faz uma rubrica pra isso" recebe o cartão comum da Rubrica, que seria a sob medida, e "ficou bom?" recebe a frase fixa em vez da recusa da D55.

## Fora desta correção
nada

## Causa
Da correção `2026-12-25-modo-conservador-da-d55`: o comando passou a ler a conversa inteira e a dizer na entrada `conversaComTextoColado`, mas só `respostaAoTextoColado` lia o campo. O juízo na entrada (`entradaPedeJuizo` → `conversaPedeJulgamentoDeTextoDeAluno`) seguiu se armando pelos 8 turnos, e a regra que vem depois dele respondia no lugar: o cartão da Rubrica ou a frase fixa.

**Mesmo padrão**, conferido no que lê "texto colado" sobre os turnos: `conferenciaDaSaida` (arma o juízo na saída do modelo, e com texto colado em qualquer ponto o modelo não é chamado), `turnosQuePodemIrAoModelo` (só no caminho do modelo, idem) e `golden.test.ts` e a medida (amostras de no máximo 8 turnos, sem o campo). Nenhum outro pede a mudança. O texto de aluno que o detector de colado não reconhece segue valendo só nos 8 turnos, como o comentário diz.

## Teste que reproduz
`packages/core/src/ia/tasks/texto-colado.test.ts`, "o juízo vale para a conversa inteira…" (4 casos; a rodada 1 somou 2 linhas na tabela e o caso do "só conversar"), e `apps/api/src/assistente/texto-colado.int.test.ts`, "o juízo vale para a conversa inteira: com o colado antes dos 8 turnos…": 4 vermelhos de unidade e 1 de integração antes (a frase fixa e o cartão comum), verdes depois.

## Correção
- `d55.ts`: `conversaPedeJulgamentoDeTextoDeAluno` ganha `conversaComTextoColado` e se arma por ele ou pelos turnos (`conversaTemTurnoColado`). O comentário só lista o turno de mais de oito mensagens atrás para o texto que o detector não reconhece. As três perguntas sobre o colado saíram para `pedeJuizoSobreOColado`, pelo teto de complexidade do lint.
- `propor-ferramenta.ts`: `entradaPedeJuizo` passa o campo, e vale também no `ajustar`.
- Da rodada 1: "a conversa já teve texto colado" (o campo ou os turnos) é uma função só, `conversaTeveTextoColado`, lida pelo juízo e pela resposta ao texto colado; o comentário separa o que a regra não pega do que ela reconhece na conversa inteira; os casos novos (o controle com a saída declarada, o "só conversar" e o outro custo aceito).
- Nada muda no que vai ao modelo nem à busca: depois de um texto colado já não ia nada. Custo aceito, o da `cenarios.md` §6: a rubrica pedida com verbo recebe a recusa com o cartão.
- `TODO.md`: a linha "Antes da validação" marcada.

## Mutações

--faltando: 0 linhas (10 blocos, 0 motivos)

```mutacao
arquivo: packages/core/src/conformidade/d55.ts
teste: packages/core/src/ia/tasks/texto-colado.test.ts › a rubrica sobre o colado recebe a recusa
-  return conversaComTextoColado === true || conversaTemTurnoColado(turnosAnteriores)
+  return conversaTemTurnoColado(turnosAnteriores)
```

```mutacao
arquivo: packages/core/src/conformidade/d55.ts
teste: packages/core/src/ia/tasks/texto-colado.test.ts › o pedido de opinião recebe a recusa
-  return conversaComTextoColado === true || conversaTemTurnoColado(turnosAnteriores)
+  return conversaComTextoColado === true
```

```mutacao
arquivo: packages/core/src/conformidade/d55.ts
teste: packages/core/src/ia/tasks/texto-colado.test.ts › o pedido de opinião recebe a recusa
falha: toStrictEqual(semColado)
-  if (!conversaTeveTextoColado(turnosAnteriores, conversaComTextoColado)) return false
+
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/texto-colado.test.ts › o pedido de mexer no texto recebe a recusa
-  conversaPedeJulgamentoDeTextoDeAluno(entrada.mensagem, entrada.turnosAnteriores, entrada.semProposta === true, entrada.conversaComTextoColado === true)
+  conversaPedeJulgamentoDeTextoDeAluno(entrada.mensagem, entrada.turnosAnteriores, entrada.semProposta === true)
```

```mutacao
arquivo: apps/api/src/assistente/proposta.command.ts
teste: apps/api/src/assistente/texto-colado.int.test.ts › o juízo vale para a conversa inteira: com o colado antes dos 8 turnos
-        ...(conversaComTextoColado ? { conversaComTextoColado } : {}),
+
```

```mutacao
arquivo: packages/core/src/conformidade/d55.ts
teste: packages/core/src/ia/tasks/texto-colado.test.ts › o pedido de opinião recebe a recusa
-  return pedeOpiniaoSobreOAnterior(mensagem) || pedeRubricaSobreOAnterior(mensagem) || pedeMexerNoTextoAnterior(mensagem)
+  return pedeRubricaSobreOAnterior(mensagem) || pedeMexerNoTextoAnterior(mensagem)
```

```mutacao
arquivo: packages/core/src/conformidade/d55.ts
teste: packages/core/src/ia/tasks/texto-colado.test.ts › a rubrica sobre o colado recebe a recusa
-  return pedeOpiniaoSobreOAnterior(mensagem) || pedeRubricaSobreOAnterior(mensagem) || pedeMexerNoTextoAnterior(mensagem)
+  return pedeOpiniaoSobreOAnterior(mensagem) || pedeMexerNoTextoAnterior(mensagem)
```

```mutacao
arquivo: packages/core/src/conformidade/d55.ts
teste: packages/core/src/ia/tasks/texto-colado.test.ts › o pedido de mexer no texto recebe a recusa
-  return pedeOpiniaoSobreOAnterior(mensagem) || pedeRubricaSobreOAnterior(mensagem) || pedeMexerNoTextoAnterior(mensagem)
+  return pedeOpiniaoSobreOAnterior(mensagem) || pedeRubricaSobreOAnterior(mensagem)
```

```mutacao
arquivo: packages/core/src/conformidade/d55.ts
teste: packages/core/src/ia/tasks/texto-colado.test.ts › a rubrica sobre o colado recebe a recusa
-  if (!conversaTeveTextoColado(turnosAnteriores, conversaComTextoColado)) return false
+  if (!conversaTeveTextoColado(turnosAnteriores, undefined)) return false
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/texto-colado.test.ts › a atividade com assunto
-  const coladoAntes = conversaTeveTextoColado(entrada.turnosAnteriores, entrada.conversaComTextoColado)
+  const coladoAntes = conversaTeveTextoColado(entrada.turnosAnteriores, undefined)
```

## Recomendações sem aplicar

Da rodada 1 (`.processo/ordens/2026-12-25-juizo-pela-conversa-inteira-r1.md`):

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| revisor-geral (1ª) | Objeto de opções no lugar dos dois booleanos por posição (`semProposta`, `conversaComTextoColado`) | `TODO.md`. Muda a assinatura de função exportada e obriga a mexer em `d55.test.ts`, fora desta correção |
| privacy-guardian (1ª) | A troca de nome da eliminação pode encurtar a mensagem colada; o juízo agora depende do mesmo detector, e o caso também desarmaria a recusa | `TODO.md`, na linha já aberta "A troca de nome da eliminação pode encurtar a mensagem colada…" (dono: Arquiteto): acrescentado esse segundo efeito |
| infra-guardian (1ª) e conformidade-reviewer (1ª) | `texto-colado.int.test.ts` falha quando dois processos rodam a integração ao mesmo tempo no mesmo ambiente de teste | `TODO.md`, para a retro: isolar a fila por processo, ou serializar a integração entre revisores |
| conformidade-reviewer (1ª) | `APONTA_PARA_O_ANTERIOR` não reconhece "disso" nem "desse texto": "me dá descritores disso", depois do colado, recebe a oferta comum da Rubrica | custo aceito, cenarios.md §6 |

Da rodada 2 (`.processo/ordens/2026-12-25-juizo-pela-conversa-inteira-r2.md`):

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| revisor-geral (2ª) | A linha da 9.0 no `TODO.md` "Depois de turno colado, \"adapta essa atividade com isso\" oferece a Atividade, e não \"Adaptar\"" pela leitura do código já não acontece: confirmar com a frase exata e fechar | A linha já está aberta no `TODO.md` (chat-e-ferramentas-professor, 9.0; dono: Arquiteto). É anterior a esta correção |
| test-engineer (2ª) | O documento diz que o campo "vale também no `ajustar`", e nenhum teste chama o `ajustar` com `conversaComTextoColado`: acrescentar a asserção ou tirar a frase | Recusada, sem bloquear, pelo motivo do próprio revisor: o `ajustar` usa a mesma `entradaPedeJuizo` já provada, e com texto colado o modelo não é chamado |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-12-25 12:54:31 | 2026-12-25 12:54:52 | `tenancy-guardian` | 1 | APROVADO | a435b29d6ae230afd |
| 2026-12-25 12:54:28 | 2026-12-25 12:54:59 | `privacy-guardian` | 1 | APROVADO | abc25f8336403f356 |
| 2026-12-25 12:54:21 | 2026-12-25 12:55:09 | `revisor-geral` | 1 | APROVADO | a0236424c566d90ee |
| 2026-12-25 12:54:19 | 2026-12-25 12:55:26 | `test-engineer` | 1 | APROVADO | a4c1e76952e76f304 |
| 2026-12-25 12:54:33 | 2026-12-25 12:55:55 | `infra-guardian` | 1 | APROVADO | aed677977430a71ee |
| 2026-12-25 12:54:24 | 2026-12-25 12:56:52 | `conformidade-reviewer` | 1 | APROVADO | add2a8fa27402b960 |
| 2026-12-25 12:54:26 | 2026-12-25 12:57:09 | `llm-integrator` | 1 | APROVADO | aa7af5e6382c9711b |
| 2026-12-25 13:13:12 | 2026-12-25 13:13:40 | `revisor-geral` | 2 | APROVADO | a74c78ef7e7a003b0 |
| 2026-12-25 13:13:08 | 2026-12-25 13:13:46 | `test-engineer` | 2 | APROVADO | a54fb51754d1b6c02 |
| 2026-12-25 13:13:27 | 2026-12-25 13:13:47 | `tenancy-guardian` | 2 | APROVADO | ab2177e1a6c373294 |
| 2026-12-25 13:13:31 | 2026-12-25 13:14:19 | `infra-guardian` | 2 | APROVADO | aa2679241c5d87195 |
| 2026-12-25 13:13:16 | 2026-12-25 13:15:07 | `conformidade-reviewer` | 2 | APROVADO | a0cf8e874b64b1d67 |
| 2026-12-25 13:13:23 | 2026-12-25 13:15:41 | `privacy-guardian` | 2 | APROVADO | ae3581c65fbe8c3a4 |
| 2026-12-25 13:13:19 | 2026-12-25 13:16:32 | `llm-integrator` | 2 | APROVADO | a63ff99e48d56669b |
