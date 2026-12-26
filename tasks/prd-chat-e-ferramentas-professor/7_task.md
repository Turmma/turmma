# Tarefa 7.0 — A mensagem com mais de 600 caracteres é recusada antes do modelo

**Funcionalidade:** chat-e-ferramentas-professor · **Depende de:** 8.0, 10.0
**Subagentes obrigatórios:** `privacy-guardian`, `conformidade-reviewer`, `infra-guardian`, `llm-integrator`, `frontend-reviewer`
**Porte:** grande

## Objetivo

Uma mensagem de 601 caracteres não cria execução, não é gravada e não chega ao modelo. A tela avisa antes, explica o que fazer e mantém o
texto na caixa.

## Contexto necessário

- `techspec.md` §5 (item 1), §7b ("Trava estrutural"), §7c, §8, §9 ("A mensagem longa")
- `prd.md` RF7, §7; `cenarios.md` §1: as linhas (7.0); §3: "Caixa de pedido"; §7 (600 numa unidade só; acima de 2.000)
- `.claude/rules/` 30, 50 e 80
- Código: `shared/assistente/conversa.ts:12,82,104` (o contrato do pedido deixa de recusar por tamanho, e a mensagem antiga de até 2.000
  continua legível), `proposta.command.ts:14`
  (`TAMANHO_MAXIMO_DO_TURNO`), `propor-ferramenta.ts:21-25,1081-1083`, `consumo.test.ts:159-173`, `PromptInput.tsx:152`
  (`maxLength` cortaria a colagem sem avisar)
- 18.300 e 280.000 são os tetos de hoje: recalcule-os, a folga máxima é a de `limite-da-execucao.test.ts`

## Subtarefas

- [x] 7.1 — `countCaracteresDoPedido` (NFC, pontos de código) em `shared`, usada na tela e no servidor
- [x] 7.2 — `MENSAGEM_LONGA_DEMAIS` (422, só o código) antes do agendador, com a frase do RF7 em `messages.ts`
- [x] 7.3 — `assistente_mensagem_longa_recusada_total`, rótulo só da escola
- [x] 7.4 — 600 por `countCaracteresDoPedido` na mensagem e no turno do `assistenteInputSchema`, com o pior valor declarado ao gerador do teto; o turno antigo maior entra cortado, e o do professor continua valendo como colado
- [x] 7.5 — Os tetos de tokens e de custo, recalculados
- [x] 7.6 — A caixa: contador a partir de 500, a frase em `role="alert"`, sem enviar nem limpar
- [x] 7.7 — Testes

## Arquivos previstos

|Arquivo|Novo ou alterado|
|---|---|
|`packages/shared/src/`|alterado|
|`packages/core/src/ia/tasks/propor-ferramenta.ts`|alterado|
|`packages/core/src/ia/tasks/numeros.test.ts`|alterado|
|`packages/core/src/ia/limite-da-execucao.test.ts`|alterado|
|`packages/core/src/ia/teto-de-entrada.ts`|alterado|
|`packages/core/src/ia/teto-de-entrada.test.ts`|alterado|
|`packages/core/src/ia/consumo.test.ts`|alterado|
|`packages/core/src/telemetry/metrics.ts`|alterado|
|`apps/api/src/assistente/`|alterado|
|`apps/web/src/components/ui/ai/PromptInput.tsx`|alterado|
|`apps/web/src/components/ui/ai/PromptInput.test.tsx`|alterado|
|`apps/web/src/areas/professor/assistente/CaixaDoAssistente.tsx`|alterado|
|`apps/web/src/areas/professor/assistente/Conversa.tsx`|alterado|
|`apps/web/src/areas/professor/assistente/Conversa.test.tsx`|alterado|
|`e2e/professor-conversa.spec.ts`|alterado|
|`docs/infra.md`|alterado|

## Testes que provam a regra

|Cenário|Tipo|O que prova|O que distingue|Caso|
|---|---|---|---|---|
|RF7: 601 no servidor|integração|422 só com o código; sem execução, mensagem nem chamada|600 segue, no mesmo caso|`assistente.int.test.ts`: "601 caracteres: 422 só com o código…"|
|Antes de tudo|integração|601 não gasta o limite por usuário|12 longos e um curto passa|`assistente.int.test.ts`: "a recusa vem antes de tudo…" e "antes também da turma e da conversa: com as de outra escola, ou que não existem…"|
|Pedido de 2.001|integração|o mesmo 422, não `ENTRADA_INVALIDA`|acima do teto do contrato de hoje|`assistente.int.test.ts`: "acima de 2.000 é o mesmo 422…"|
|D64: contador|integração|sobe um, rótulo só da escola|chaves exatas do ponto|`assistente.int.test.ts`: "601 caracteres: 422 só com o código…" (atributos e valor do ponto)|
|RF7: sigilo|integração|texto fora do log e da métrica|sentinela no texto|`assistente.int.test.ts`: "o texto recusado não vai para o log nem para a métrica"|
|RF7: `countCaracteresDoPedido`|unidade|600 com acento decomposto e com emoji passam|`length` maior que 600|`assistente.test.ts`: "RF7: o pedido é contado por pontos de código depois da forma NFC…"|
|600 emojis até o fim|integração|`202` e execução concluída|a tarefa conta como o servidor|`assistente.int.test.ts`: "600 emojis vão até o fim, na mensagem e como turno anterior…"|
|RF7: esquema da tarefa|unidade|recusa 601 na mensagem e no turno|um caso por campo|`numeros.test.ts`: "RF7: a tarefa recusa 601 caracteres na mensagem e em cada turno…"|
|RF7: turno longo do Assistente|integração|vai cortado em 600, sem partir emoji|emoji na posição 600|`assistente.int.test.ts`: "o turno longo do Assistente vai cortado em 600…" e "o turno anterior longo vai cortado no teto da tarefa"|
|RF7: turno longo do professor|integração|não vai, e fecha a saída|gravado antes da 7.0|`assistente.int.test.ts`: "a mensagem de 1.500 gravada antes do limite ainda abre; como turno, vai cortada…"|
|Conversa antiga|integração|mensagem de 1.500 ainda abre|esquema de leitura|`assistente.int.test.ts`: o mesmo caso (a leitura, 200 com os 1.500); `assistente.test.ts`: "RF7: o contrato do pedido não recusa por tamanho…"|
|RF7: teto de tokens|unidade|pior caso de 600 cabe, sem folga|os números de hoje reprovam|`teto-de-entrada.test.ts`: "propor_ferramenta: o pior pedido cabe no teto…" e "RF7: o pior pedido do Assistente…"|
|RF7: teto de custo|unidade|idem|idem|`limite-da-execucao.test.ts`: "propor_ferramenta: o pior caminho ao preço-teto do perfil cabe no custo…"|
|§3: contador|peça|ausente em 499, visível em 500|os dois valores|`PromptInput.test.tsx`: "o contador aparece a partir de 500 caracteres…" e "o contador conta como o servidor…"|
|§3: região viva|peça|anuncia só em 500, 550 e 600|501 e 551 calados|`PromptInput.test.tsx`: "a região viva, educada, anuncia só em 500, 550 e 600…"|
|Colar 700|peça|o texto não é truncado|`maxLength` corta calado|`PromptInput.test.tsx`: "colar 700 caracteres não corta o texto…"|
|RF7: 601 na tela|e2e|frase em `role="alert"`, não envia, mantém o texto|nenhum pedido na rede|`professor-conversa-pedido-longo.spec.ts`: "601 caracteres em /professor/…"|
|RF7: 422 forçado|peça|mesma frase, texto mantido|servidor recusa com 600|`Conversa.test.tsx`: "o pedido longo que a API recusa" (cinco casos)|
|Início e conversa|e2e|as duas caixas iguais|um caso por tela|`professor-conversa-pedido-longo.spec.ts`: "601 caracteres em /professor/nova-conversa" e "…/conversa"|
|Caixa do Tutor|peça|sem contador nem frase|mesma peça, outro uso|`PromptInput.test.tsx`: "a caixa do Tutor não tem contador, frase nem anúncio…"|
|§3: recomeço|e2e|segunda pessoa e outra escola sem texto nem alerta|alerta à vista ao trocar|`professor-conversa-pedido-longo.spec.ts`: "recomeço: o pedido longo e o recusado…" e "recomeço: a segunda professora…"|
|1366 × 768|e2e|página não rola, "Enviar" visível|601 caracteres e alerta|`professor-conversa-pedido-longo.spec.ts`: "601 caracteres em…", projeto `chromebook`|
|360 px|e2e|sem rolar de lado, "Enviar" com 44 px|idem|`professor-conversa-pedido-longo.spec.ts`: "601 caracteres em…", projeto `celular`|
|Teclado|e2e|recusado, o foco fica na caixa; apagar um caractere tira a frase|Enter com 601|`professor-conversa-pedido-longo.spec.ts`: "601 caracteres em…" (o Enter no `chromebook`; apagar um caractere nos dois)|
|Regra 80: texto adversarial perto de 100 KB|integração e unidade|o mesmo 422, contado, sem passar pela normalização|o `normalize` não recebe texto longo|`assistente.int.test.ts`: "o texto adversarial perto de 100 KB…"; `assistente.test.ts`: "o texto adversarial perto de 100 KB não é normalizado…" e "o teto bruto é de 4.800 unidades…"|
|Gravação em NFC, de ponta a ponta|integração|600 letras com o acento à parte são aceitas e a conversa abre|2.400 unidades decompostas|`assistente.int.test.ts`: "600 letras escritas com o acento à parte…"|
|Pedido decomposto na tela|peça|o pedido aparece uma vez só, com a execução no ar e com a que falhou|a conversa lida em NFC|`Conversa.test.tsx`: "o pedido com o acento escrito à parte" (dois casos)|

## Como testar

- **Servidor:** `apps/api/src/assistente/assistente.int.test.ts › o corpo e a consulta inválidos…` (`PersonalDataCapture`) e `o turno anterior longo vai cortado no teto da tarefa` (2.000 vira 600); `MedidorDeTeste`.
- **Tetos:** `packages/core/src/ia/teto-de-entrada.test.ts` e `limite-da-execucao.test.ts`: já percorrem o catálogo; mudam só os números.
- **Peça:** `apps/web/src/components/ui/ai/PromptInput.test.tsx › o campo para de crescer em 192 px…`; `Conversa.test.tsx`.
- **e2e:** `e2e/professor-conversa.spec.ts › recomeço do pedido de rubrica…`; `paginaNaoRola`.
- **Comandos:** `npx vitest run --project unidade <arquivo>`; `node tools/ci/e2e.ts --manter-ambiente e2e/professor-conversa.spec.ts`.
- **Armadilha:** `refine` no lugar de `.max` quebra o gerador de `teto-de-entrada.ts`.

## Autoconferência

1. **Mutação por cláusula:** seção "Mutações".
2. **Texto já na tela:** a frase do RF7 e "de 600 caracteres" são novos: `grep -rn 'passou de 600\|de 600 caracteres' e2e apps/web/src` só acha o que esta
   tarefa escreveu.
3. **Segundo dado:** 600 e 601; 499 e 500; 501 e 551 entre os marcos; emoji e acento à parte (o `length` passa de 600); 2.001; outra falha (503) ao
   lado da recusa por tamanho; a caixa do Tutor ao lado da do professor.
4. **Checagem anterior:** a recusa do tamanho é a primeira do serviço, e o caso "antes também da turma e da conversa" manda turma e conversa que
   dariam outra resposta. Na tela, o 422 forçado usa texto de 600, que a caixa deixa sair.
5. **Resultado, não forma:** ausências de gravação contadas por escola depois de `fila.ociosa()`; o "nada sai na rede" é seguido, no mesmo caso, do
   envio que sai.
6. **Guarda nova:** não há regra de lint nem teste estrutural novo.
7. **Comentário e texto:** `docs/mvp-contratos.md` (o código novo na rota) e `docs/infra.md` (o contador). O `docs/interface.md` da caixa é da 9.0.
8. **Divergências:** abaixo.
9. **Peça que já existe:** `countCaracteres` (`conteudo.ts`), `DomainException`, o contador por escola, `FalhaDoPedido`, `textoDoPedido`.
10. **Duas vezes e fora de ordem:** a recusa não grava nada, então não há corrida no banco; na tela, o 422 preso que volta depois de ela escrever
    outra coisa, e a recusa que volta uma vez só enquanto a caixa está montada.
11. **Isolamento:** não há repository novo; o contador leva a escola do contexto, e o caso confere o rótulo. Cada linha da tabela tem caso.
12. **Guardiões:** privacidade — o texto recusado não vai a log, métrica nem banco (sentinela); conformidade — nada de nota nem de indicador por
    professor: o rótulo é só a escola (D64); infra — recusa antes do limite e da fila, contador sem alerta; IA — tetos recalculados com o pior caso de
    600 caracteres de duas unidades; tela — 360 px, 1366 × 768, 44 px, teclado, `role="alert"` e região viva.
13. **Número da spec:** 600, 500, 550 e o 422 são os da spec. Os tetos (16.500 tokens; 250.000 micros) saem do pior caso que os dois testes de teto
    medem (16.481 e 244.848), e é neles que se repete a medida.

## Fora do escopo desta tarefa

O `docs/interface.md` da caixa (9.0, para esta correr ao lado da 6.0). O texto colado de menos de 600 (9.0). O limite da pergunta ao Tutor.

## Divergências resolvidas nesta tarefa

|O que mudou|Por quê|Onde está na spec (`cenarios.md`, `techspec.md`)|
|---|---|---|
|O texto do pedido é gravado na forma NFC, e não como chegou|a leitura da mensagem aceita até 2.000 unidades: um texto de 600 caracteres contados em NFC, gravado decomposto, podia passar disso e a conversa não abria mais. Acima de 4.800 unidades o texto não é normalizado (o custo é quadrático), e a tela compara o pedido no ar na mesma forma|`techspec.md` §5, item 1; `cenarios.md` §7, "O pedido é gravado em NFC"|
|A contagem chama `countCaracteresDoPedido`, e não `contarCaracteres`|a guarda `verbo-de-mercado` (D81) recusa o verbo técnico em português|`techspec.md` §2 e §5, item 1; `cenarios.md` §1 (RF7) e §7|
|Acima de 600, o campo para de crescer em 112 px, e não em 192|com o contador e a frase, o Início passava a rolar 64 px a 1366 × 768 (`professor-conversa-pedido-longo.spec.ts`)|`techspec.md` §9, "A mensagem longa (7.0)"; `cenarios.md` §3, "Caixa de pedido", acima de 600|
|Os e2e desta tarefa ficam em `professor-conversa-pedido-longo.spec.ts`|`professor-conversa.spec.ts` está em 750 das 800 linhas do lint|não muda regra; `cenarios.md`: não descreve|

## Mutações

Termos que o `--faltando` lista e não têm bloco:

- **Estreitamento de tipo, que sem ele não compila:** `ciclo?.etapa === 'falhou'` (`CaixaDoAssistente.tsx`), `ciclo.etapa === 'falhou'` (`conversa.ts`),
  `recusa !== undefined` e `contagem !== undefined`
- **Condição que já existia e só dividiu a linha com a nova:** `estado !== 'pronta'`, `texto === undefined`, `!canEnviar(valor, estado)`,
  `pedidoJaGravado` e `ultima?.autor === 'usuario'`; os casos que já existiam os provam
- **O que a ferramenta lê como termo e não é condição:** o `(` que abre o JSX (duas linhas do `PromptInput.tsx`) e o `undefined` de `acima || undefined`

```mutacao
arquivo: apps/api/src/assistente/assistente.service.ts
teste: apps/api/src/assistente/assistente.int.test.ts › 601 caracteres: 422 só com o código
- if (countCaracteresDoPedido(texto) <= TAMANHO_MAXIMO_DO_PEDIDO) return
+ return
```

```mutacao
arquivo: apps/api/src/assistente/assistente.service.ts
teste: apps/api/src/assistente/assistente.int.test.ts › 601 caracteres: 422 só com o código
- if (countCaracteresDoPedido(texto) <= TAMANHO_MAXIMO_DO_PEDIDO) return
+ if (countCaracteresDoPedido(texto) <= TAMANHO_MAXIMO_DO_PEDIDO - 1) return
```

```mutacao
arquivo: apps/api/src/assistente/assistente.service.ts
teste: apps/api/src/assistente/assistente.int.test.ts › 600 emojis vão até o fim
- if (countCaracteresDoPedido(texto) <= TAMANHO_MAXIMO_DO_PEDIDO) return
+ if (texto.length <= TAMANHO_MAXIMO_DO_PEDIDO) return
```

```mutacao
arquivo: apps/api/src/assistente/assistente.service.ts
teste: apps/api/src/assistente/assistente.int.test.ts › 601 caracteres: 422 só com o código
- this.#longas.add(1, { [ROTULO_ESCOLA]: requireEscolaId() })
+
```

```mutacao
arquivo: apps/api/src/assistente/assistente.service.ts
teste: apps/api/src/assistente/assistente.int.test.ts › 601 caracteres: 422 só com o código
- this.#longas.add(1, { [ROTULO_ESCOLA]: requireEscolaId() })
+ this.#longas.add(1)
```

```mutacao
arquivo: apps/api/src/assistente/assistente.service.ts
teste: apps/api/src/assistente/assistente.int.test.ts › 601 caracteres: 422 só com o código
- this.#exigirNoTamanho(pedido.texto)
+
```

```mutacao
arquivo: apps/api/src/assistente/assistente.service.ts
teste: apps/api/src/assistente/assistente.int.test.ts › a recusa vem antes de tudo
- this.#exigirNoTamanho(pedido.texto)
- await this.limite.count()
+ await this.limite.count()
+ this.#exigirNoTamanho(pedido.texto)
```

```mutacao
arquivo: packages/core/src/error/domain.exception.ts
teste: apps/api/src/assistente/assistente.int.test.ts › acima de 2.000 é o mesmo 422
- MENSAGEM_LONGA_DEMAIS: 422,
+ MENSAGEM_LONGA_DEMAIS: 400,
```

```mutacao
arquivo: apps/api/src/assistente/proposta.command.ts
teste: apps/api/src/assistente/assistente.int.test.ts › o turno longo do Assistente vai cortado em 600
- return { autor: mensagem.autor === 'usuario' ? 'professor' : 'assistente', texto: cortarEmCaracteres(texto, TAMANHO_MAXIMO_DO_PEDIDO) }
+ return { autor: mensagem.autor === 'usuario' ? 'professor' : 'assistente', texto: texto }
```

```mutacao
arquivo: apps/api/src/assistente/proposta.command.ts
teste: apps/api/src/assistente/assistente.int.test.ts › o turno longo do Assistente vai cortado em 600
- return { autor: mensagem.autor === 'usuario' ? 'professor' : 'assistente', texto: cortarEmCaracteres(texto, TAMANHO_MAXIMO_DO_PEDIDO) }
+ return { autor: mensagem.autor === 'usuario' ? 'professor' : 'assistente', texto: texto.slice(0, TAMANHO_MAXIMO_DO_PEDIDO) }
```

```mutacao
arquivo: packages/shared/src/assistente/conversa.ts
teste: packages/shared/src/assistente/assistente.test.ts › RF7: o pedido é contado por pontos de código
- return countCaracteres(normalizeTextoDoPedido(texto))
+ return countCaracteres(texto)
```

```mutacao
arquivo: packages/shared/src/assistente/conversa.ts
teste: packages/shared/src/assistente/assistente.test.ts › RF7: o pedido é contado por pontos de código
- return countCaracteres(normalizeTextoDoPedido(texto))
+ return normalizeTextoDoPedido(texto).length
```

```mutacao
arquivo: packages/shared/src/assistente/conversa.ts
teste: packages/shared/src/assistente/assistente.test.ts › RF7: o corte fica no começo do texto
- return Array.from(texto.normalize('NFC')).slice(0, maximo).join('')
+ return Array.from(texto).slice(0, maximo).join('')
```

```mutacao
arquivo: packages/shared/src/assistente/conversa.ts
teste: packages/shared/src/assistente/assistente.test.ts › RF7: o corte fica no começo do texto
- return Array.from(texto.normalize('NFC')).slice(0, maximo).join('')
+ return texto.normalize('NFC').slice(0, maximo)
```

```mutacao
arquivo: packages/shared/src/assistente/conversa.ts
teste: packages/shared/src/assistente/assistente.test.ts › RF7: o contrato do pedido não recusa por tamanho
- texto: z.string().trim().overwrite(normalizeTextoDoPedido).min(1),
+ texto: z.string().trim().min(1),
```

```mutacao
arquivo: packages/shared/src/assistente/conversa.ts
teste: packages/shared/src/assistente/assistente.test.ts › RF7: o contrato do pedido não recusa por tamanho
- texto: z.string().trim().overwrite(normalizeTextoDoPedido).min(1),
+ texto: z.string().trim().overwrite(normalizeTextoDoPedido).min(1).max(2000),
```

```mutacao
arquivo: packages/shared/src/assistente/conversa.ts
teste: packages/shared/src/assistente/assistente.test.ts › RF7: o contrato do pedido não recusa por tamanho
- export const conteudoDaMensagemDoUsuarioSchema = z.strictObject({ tipo: z.literal('texto'), texto: z.string().min(1).max(TAMANHO_MAXIMO_DA_MENSAGEM_GUARDADA) })
+ export const conteudoDaMensagemDoUsuarioSchema = z.strictObject({ tipo: z.literal('texto'), texto: z.string().min(1).max(TAMANHO_MAXIMO_DO_PEDIDO) })
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › RF7: a tarefa recusa 601 caracteres
- .refine((texto) => countCaracteresDoPedido(texto) <= TAMANHO_MAXIMO_DO_PEDIDO, `texto acima de ${String(TAMANHO_MAXIMO_DO_PEDIDO)} caracteres`)
+
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › RF7: a tarefa recusa 601 caracteres
- .refine((texto) => countCaracteresDoPedido(texto) <= TAMANHO_MAXIMO_DO_PEDIDO, `texto acima de ${String(TAMANHO_MAXIMO_DO_PEDIDO)} caracteres`)
+ .refine((texto) => texto.length <= TAMANHO_MAXIMO_DO_PEDIDO)
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › RF7: a tarefa recusa 601 caracteres
- mensagem: textoDoPedidoSchema,
+ mensagem: z.string().min(1),
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/tasks/numeros.test.ts › RF7: a tarefa recusa 601 caracteres
- turnosAnteriores: z.array(z.strictObject({ autor: z.enum(['professor', 'assistente']), texto: textoDoPedidoSchema })).max(8),
+ turnosAnteriores: z.array(z.strictObject({ autor: z.enum(['professor', 'assistente']), texto: z.string().min(1) })).max(8),
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/teto-de-entrada.test.ts › RF7: o pior pedido do Assistente
- .meta({ [PIOR_VALOR_DO_TETO]: '😀'.repeat(TAMANHO_MAXIMO_DO_PEDIDO) })
+ .meta({ [PIOR_VALOR_DO_TETO]: 'a'.repeat(TAMANHO_MAXIMO_DO_PEDIDO) })
```

```mutacao
arquivo: packages/core/src/ia/teto-de-entrada.ts
teste: packages/core/src/ia/teto-de-entrada.test.ts › o campo cuja regra é um
- if (declarado !== undefined) return declarado
+ if (declarado !== undefined) return ''
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/teto-de-entrada.test.ts › propor_ferramenta: o pior pedido cabe no teto
- maximoDeTokensDeEntrada: 16500,
+ maximoDeTokensDeEntrada: 18300,
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/teto-de-entrada.test.ts › propor_ferramenta: o pior pedido cabe no teto
- maximoDeTokensDeEntrada: 16500,
+ maximoDeTokensDeEntrada: 16000,
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/limite-da-execucao.test.ts › propor_ferramenta: o pior caminho ao preço-teto
- limiteDaExecucao: { passos: 6, custoMicros: 250_000 },
+ limiteDaExecucao: { passos: 6, custoMicros: 280_000 },
```

```mutacao
arquivo: packages/core/src/ia/tasks/propor-ferramenta.ts
teste: packages/core/src/ia/limite-da-execucao.test.ts › propor_ferramenta: o pior caminho ao preço-teto
- limiteDaExecucao: { passos: 6, custoMicros: 250_000 },
+ limiteDaExecucao: { passos: 6, custoMicros: 240_000 },
```

```mutacao
arquivo: apps/web/src/components/ui/ai/prompt-input.ts
teste: apps/web/src/components/ui/ai/PromptInput.test.tsx › o contador aparece a partir de 500
- const caracteres = countCaracteresDoPedido(textoDoPedido(valor) ?? '')
+ const caracteres = countCaracteresDoPedido(valor)
```

```mutacao
arquivo: apps/web/src/components/ui/ai/prompt-input.ts
teste: apps/web/src/components/ui/ai/PromptInput.test.tsx › acima de 600 a frase aparece
- return { caracteres, acima: caracteres > limite, marco: FOLGAS_ANUNCIADAS.map((folga) => limite - folga).find((marco) => caracteres >= marco) }
+ return { caracteres, acima: caracteres >= limite, marco: FOLGAS_ANUNCIADAS.map((folga) => limite - folga).find((marco) => caracteres >= marco) }
```

```mutacao
arquivo: apps/web/src/components/ui/ai/prompt-input.ts
teste: apps/web/src/components/ui/ai/PromptInput.test.tsx › o contador aparece a partir de 500
- return { caracteres, acima: caracteres > limite, marco: FOLGAS_ANUNCIADAS.map((folga) => limite - folga).find((marco) => caracteres >= marco) }
+ return { caracteres, acima: caracteres > limite, marco: FOLGAS_ANUNCIADAS.map((folga) => limite - folga).find((marco) => caracteres > marco) }
```

```mutacao
arquivo: apps/web/src/components/ui/ai/prompt-input.ts
teste: apps/web/src/components/ui/ai/PromptInput.test.tsx › a região viva, educada, anuncia só em 500
- const FOLGAS_ANUNCIADAS = [0, 50, 100]
+ const FOLGAS_ANUNCIADAS = [0, 100]
```

```mutacao
arquivo: apps/web/src/components/ui/ai/PromptInput.tsx
teste: apps/web/src/components/ui/ai/PromptInput.test.tsx › a caixa do Tutor não tem contador
- const contagem = soTexto ? undefined : contagemDoPedido(valor, TAMANHO_MAXIMO_DO_PEDIDO)
+ const contagem = contagemDoPedido(valor, TAMANHO_MAXIMO_DO_PEDIDO)
```

```mutacao
arquivo: apps/web/src/components/ui/ai/PromptInput.tsx
teste: apps/web/src/components/ui/ai/PromptInput.test.tsx › acima de 600 a frase aparece
- if (estado !== 'pronta' || texto === undefined || acima) return
+ if (estado !== 'pronta' || texto === undefined) return
```

```mutacao
arquivo: apps/web/src/components/ui/ai/PromptInput.tsx
teste: apps/web/src/components/ui/ai/PromptInput.test.tsx › acima de 600 a frase aparece
- disabled={!canEnviar(valor, estado) || acima}
+ disabled={!canEnviar(valor, estado)}
```

```mutacao
arquivo: apps/web/src/components/ui/ai/PromptInput.tsx
teste: apps/web/src/components/ui/ai/PromptInput.test.tsx › o contador aparece a partir de 500
- aria-describedby={[idDaDica, marco === undefined ? '' : idDoContador, acima ? idDoAviso : ''].filter(Boolean).join(' ')}
+ aria-describedby={[idDaDica, idDoContador, acima ? idDoAviso : ''].filter(Boolean).join(' ')}
```

```mutacao
arquivo: apps/web/src/components/ui/ai/PromptInput.tsx
teste: apps/web/src/components/ui/ai/PromptInput.test.tsx › o contador aparece a partir de 500
- aria-describedby={[idDaDica, marco === undefined ? '' : idDoContador, acima ? idDoAviso : ''].filter(Boolean).join(' ')}
+ aria-describedby={[idDaDica, '', acima ? idDoAviso : ''].filter(Boolean).join(' ')}
```

```mutacao
arquivo: apps/web/src/components/ui/ai/PromptInput.tsx
teste: apps/web/src/components/ui/ai/PromptInput.test.tsx › acima de 600 a frase aparece
- aria-describedby={[idDaDica, marco === undefined ? '' : idDoContador, acima ? idDoAviso : ''].filter(Boolean).join(' ')}
+ aria-describedby={[idDaDica, marco === undefined ? '' : idDoContador, ''].filter(Boolean).join(' ')}
```

```mutacao
arquivo: apps/web/src/components/ui/ai/PromptInput.tsx
teste: apps/web/src/components/ui/ai/PromptInput.test.tsx › acima de 600 a frase aparece
- aria-invalid={acima || undefined}
+ aria-invalid={undefined}
```

```mutacao
arquivo: apps/web/src/components/ui/ai/PromptInput.tsx
teste: apps/web/src/components/ui/ai/PromptInput.test.tsx › acima de 600 a frase aparece
- aria-invalid={acima || undefined}
+ aria-invalid={acima}
```

```mutacao
arquivo: apps/web/src/components/ui/ai/PromptInput.tsx
teste: apps/web/src/components/ui/ai/PromptInput.test.tsx › colar 700 caracteres não corta o texto
- {...(soTexto ? { maxLength: maximo ?? TAMANHO_MAXIMO_DA_PERGUNTA_AO_TUTOR } : {})}
+ maxLength={maximo ?? TAMANHO_MAXIMO_DO_PEDIDO}
```

```mutacao
arquivo: apps/web/src/components/ui/ai/PromptInput.tsx
teste: apps/web/src/components/ui/ai/PromptInput.test.tsx › a caixa do Tutor não tem contador
- {...(soTexto ? { maxLength: maximo ?? TAMANHO_MAXIMO_DA_PERGUNTA_AO_TUTOR } : {})}
+
```

```mutacao
arquivo: apps/web/src/components/ui/ai/PromptInput.tsx
teste: apps/web/src/components/ui/ai/PromptInput.test.tsx › o contador aparece a partir de 500
- {contagem !== undefined && marco !== undefined && (
+ {contagem !== undefined && (
```

```mutacao
arquivo: apps/web/src/components/ui/ai/PromptInput.tsx
teste: apps/web/src/components/ui/ai/PromptInput.test.tsx › acima de 600 a frase aparece
- <p id={idDoContador} data-contador-do-pedido="" className={`t-apoio px-3 text-right ${acima ? 'text-erro' : 'text-apoio'}`}>
+ <p id={idDoContador} data-contador-do-pedido="" className={`t-apoio px-3 text-right text-apoio`}>
```

```mutacao
arquivo: apps/web/src/components/ui/ai/PromptInput.tsx
teste: apps/web/src/components/ui/ai/PromptInput.test.tsx › o contador conta como o servidor
- {acima && (
+ {marco !== undefined && (
```

```mutacao
arquivo: apps/web/src/components/ui/ai/PromptInput.tsx
teste: apps/web/src/components/ui/ai/PromptInput.test.tsx › a região viva, educada, anuncia só em 500
- {marco === undefined ? '' : `${String(marco)} de ${String(TAMANHO_MAXIMO_DO_PEDIDO)} caracteres`}
+ {marco === undefined ? '' : `${String(contagem?.caracteres)} de ${String(TAMANHO_MAXIMO_DO_PEDIDO)} caracteres`}
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/CaixaDoAssistente.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › outra falha não devolve o texto à caixa
- const recusa = ciclo?.etapa === 'falhou' && ciclo.erro === ErrorCode.MENSAGEM_LONGA_DEMAIS ? ciclo : undefined
+ const recusa = ciclo?.etapa === 'falhou' ? ciclo : undefined
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/CaixaDoAssistente.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › o texto volta uma vez só
- if (recusa !== undefined && recusa.chaveEnvio !== devolvida) {
+ if (recusa !== undefined && texto === '') {
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/CaixaDoAssistente.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › o que ela escreveu enquanto o pedido estava no ar
- if (texto === '') definirTexto(recusa.pedido.texto)
+ definirTexto(recusa.pedido.texto)
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/conversa.ts
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › outra falha não devolve o texto à caixa
- const naoEntrou = ciclo.etapa === 'falhou' && ciclo.erro === ErrorCode.MENSAGEM_LONGA_DEMAIS
+ const naoEntrou = ciclo.etapa === 'falhou'
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/conversa.ts
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › na conversa: a mesma frase
- ...(pedidoJaGravado || naoEntrou ? {} : { pedido: ciclo.pedido.texto }),
+ ...(pedidoJaGravado ? {} : { pedido: ciclo.pedido.texto }),
```

```mutacao
arquivo: apps/web/src/components/ui/ai/PromptInput.tsx
teste: apps/web/src/components/ui/ai/PromptInput.test.tsx › acima de 600 a frase aparece
- className={`t-corpo block ${acima ? 'max-h-28' : 'max-h-48'} min-h-11 w-full min-w-0 resize-none rounded-controle bg-campo px-3 py-2.5 text-tinta outline-none disabled:bg-fundo-suave disabled:text-apoio`}
+ className={`t-corpo block max-h-48 min-h-11 w-full min-w-0 resize-none rounded-controle bg-campo px-3 py-2.5 text-tinta outline-none disabled:bg-fundo-suave disabled:text-apoio`}
```

```mutacao
arquivo: packages/shared/src/assistente/conversa.ts
teste: packages/shared/src/assistente/assistente.test.ts › o texto adversarial perto de 100 KB não é normalizado
- return texto.length > UNIDADES_MAXIMAS_A_NORMALIZAR ? texto : texto.normalize('NFC')
+ return texto.normalize('NFC')
```

```mutacao
arquivo: packages/shared/src/assistente/conversa.ts
teste: apps/api/src/assistente/assistente.int.test.ts › o texto adversarial perto de 100 KB é o mesmo 422
- return texto.length > UNIDADES_MAXIMAS_A_NORMALIZAR ? texto : texto.normalize('NFC')
+ return texto.normalize('NFC')
```

```mutacao
arquivo: packages/shared/src/assistente/conversa.ts
teste: packages/shared/src/assistente/assistente.test.ts › o teto bruto é de 4.800 unidades
- return texto.length > UNIDADES_MAXIMAS_A_NORMALIZAR ? texto : texto.normalize('NFC')
+ return texto.length >= UNIDADES_MAXIMAS_A_NORMALIZAR ? texto : texto.normalize('NFC')
```

```mutacao
arquivo: packages/shared/src/assistente/conversa.ts
teste: packages/shared/src/assistente/assistente.test.ts › o teto bruto é de 4.800 unidades
- const UNIDADES_MAXIMAS_A_NORMALIZAR = 4_800
+ const UNIDADES_MAXIMAS_A_NORMALIZAR = 6_000
```

```mutacao
arquivo: packages/shared/src/assistente/conversa.ts
teste: packages/shared/src/assistente/assistente.test.ts › o teto bruto é de 4.800 unidades
- const UNIDADES_MAXIMAS_A_NORMALIZAR = 4_800
+ const UNIDADES_MAXIMAS_A_NORMALIZAR = 3_000
```

```mutacao
arquivo: packages/shared/src/assistente/conversa.ts
teste: apps/api/src/assistente/assistente.int.test.ts › 600 letras escritas com o acento à parte
- texto: z.string().trim().overwrite(normalizeTextoDoPedido).min(1),
+ texto: z.string().trim().min(1),
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/conversa.ts
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › a conversa lida em NFC mostra o pedido uma vez só
- const pedidoJaGravado = ultima?.autor === 'usuario' && ultima.texto === normalizeTextoDoPedido(ciclo.pedido.texto)
+ const pedidoJaGravado = ultima?.autor === 'usuario' && ultima.texto === ciclo.pedido.texto
```

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| conformidade-reviewer 1ª e 2ª | Acima de 600, os atalhos "Atividade" e "Plano de aula" do Início seguem ligados e levam os primeiros 300 caracteres como tema; sugestão: abrir o cartão com o tema em branco | `TODO.md`, para a 9.0, que toca `ferramentas.ts` e o tema em branco (9.3); o `9_task.md` não fala do atalho. Anterior a esta tarefa e muda comportamento |
| conformidade-reviewer 1ª e 2ª | Caso em `d55.test.ts`: turno antigo "monta uma rubrica…" cortado em 600 continua fora do modelo | 9.0 (toca `packages/core/src/conformidade/`) |
| llm-integrator 1ª e 2ª | O corte em 600 pega também a resposta nova do Assistente; marcar o corte ou dar teto maior ao turno dele | `TODO.md`, para a validação e a avaliação da D37. A spec pede 600 por turno (`techspec.md`, "Trava estrutural"; `cenarios.md` §1, RF7) |
| llm-integrator 1ª e 2ª | A D55 lê o turno já cortado; um pedido de julgamento no fim de turno antigo deixa de ser visto | 9.0 (mexe nessa regra) |
| llm-integrator 1ª e 2ª, infra-guardian 1ª e 2ª | Execução de 601 a 2.000 caracteres pendente no deploy falha; o procedimento de deploy deve pedir a fila `propor_ferramenta` em 0 | 9.0 (toca `docs/runbook.md`) |
| infra-guardian 1ª e 2ª | O corpo sem `Content-Length` escapa do limite de 100 KB em toda rota | `TODO.md`, trabalho próprio (anterior a esta tarefa) |
| revisor-geral 1ª, frontend-reviewer 1ª, test-engineer 1ª e 2ª | Guardar junto do ciclo a marca de "já devolvi", com caso de remontagem da caixa | `TODO.md` (muda comportamento; o comentário já foi corrigido) |
| revisor-geral 1ª, test-engineer 1ª | Depois de um 422, passar de 600 mostra a mesma frase em dois `role="alert"` | `TODO.md` (muda comportamento) |
| test-engineer 1ª | Se ela escreveu outra coisa com o pedido no ar, o recusado não volta nem fica na conversa | `TODO.md`, decidir e registrar (RF7: "o texto fica na caixa"; hoje vale o texto mais novo, e há caso que o prova) |
| frontend-reviewer 1ª e 2ª | No celular, acima de 600, a barra presa toma quase a tela e cobre as mensagens | `TODO.md` (muda o desenho no celular; a 9.0 toca `Conversa.tsx`) |
| frontend-reviewer 1ª | Com ferramenta escolhida no menu e texto longo, o "Enviar" fica desligado | Recusada: é o que a spec pede (`cenarios.md` §3, "Caixa de pedido", acima de 600: "Nada sai nem se limpa") |
| frontend-reviewer 2ª | Colagem grande aparece como "48001 de 600 caracteres", sem separador de milhar (`PromptInput.tsx`) | `TODO.md` (regra 50, item 12) |
| test-engineer 1ª | A suíte de IA em paralelo cruza jobs no banco de teste; isolar por bancada na `fila-de-ia.fixture.ts` | `TODO.md`, para a retro |
| test-engineer 2ª | O caso com turma e conversa de outra escola confere só o corpo; falta o status 422 | 9.0 (toca `apps/api/src/assistente/`) |
| privacy-guardian 2ª | A troca de nome da eliminação (`troca-de-nome.ts`, `padraoDoNome`) não casa NFC com NFD: nome cadastrado com o acento à parte não é achado na conversa | `TODO.md`, tarefa própria, com um caso para cada forma. Anterior a esta tarefa; é direito do titular |
| revisor-geral 2ª | Subtarefas 7.1 a 7.7 desmarcadas no `7_task.md` e no `tasks.md` | No fechamento da tarefa |
| revisor-geral 2ª | A tabela "Arquivos previstos" não bate com o que mudou | Recusada: é a previsão escrita antes da tarefa; o que mudou está no commit |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-12-23 12:39:56 | 2026-12-23 12:40:30 | `tenancy-guardian` | 1 | APROVADO | af6a4f88a2f32a96f |
| 2026-12-23 12:39:15 | 2026-12-23 12:40:54 | `conformidade-reviewer` | 1 | APROVADO | a0f8f53cd4db3f8c2 |
| 2026-12-23 12:39:49 | 2026-12-23 12:41:06 | `revisor-geral` | 1 | REPROVADO | aaed2070fd552a361 |
| 2026-12-23 12:39:35 | 2026-12-23 12:41:58 | `frontend-reviewer` | 1 | APROVADO | a238e5b449d7e3d97 |
| 2026-12-23 12:39:28 | 2026-12-23 12:42:11 | `llm-integrator` | 1 | APROVADO | a911eee40d0aa8369 |
| 2026-12-23 12:39:22 | 2026-12-23 12:43:06 | `infra-guardian` | 1 | REPROVADO | aa181090f55bb13f9 |
| 2026-12-23 12:39:42 | 2026-12-23 12:43:50 | `test-engineer` | 1 | REPROVADO | a2da5072b94deb6fd |
| 2026-12-23 12:39:08 | 2026-12-23 12:44:53 | `privacy-guardian` | 1 | APROVADO | aeb30f5abf7ed6472 |
| 2026-12-23 13:28:55 | 2026-12-23 13:29:55 | `infra-guardian` | 2 | APROVADO | a6901217a6e58a8b0 |
| 2026-12-23 13:29:13 | 2026-12-23 13:30:02 | `revisor-geral` | 2 | APROVADO | aa1d36d0c39c4995e |
| 2026-12-23 13:29:04 | 2026-12-23 13:30:04 | `test-engineer` | 2 | APROVADO | a0e3e4b77c6fcddb7 |
| 2026-12-23 13:29:53 | 2026-12-23 13:30:10 | `tenancy-guardian` | 2 | APROVADO | addbc17714b545786 |
| 2026-12-23 13:29:21 | 2026-12-23 13:30:29 | `privacy-guardian` | 2 | APROVADO | ab757b4440ce43c7c |
| 2026-12-23 13:29:37 | 2026-12-23 13:30:35 | `llm-integrator` | 2 | APROVADO | ad9ed41a77b5347d8 |
| 2026-12-23 13:29:29 | 2026-12-23 13:30:35 | `conformidade-reviewer` | 2 | APROVADO | ad3a6d54bb463215f |
| 2026-12-23 13:29:45 | 2026-12-23 13:31:07 | `frontend-reviewer` | 2 | APROVADO | af1a5330180f0f86f |
