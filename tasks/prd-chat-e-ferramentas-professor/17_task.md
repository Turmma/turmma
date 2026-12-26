# Tarefa 17.0 — O pedido recusado por tamanho volta com a frase, ou não volta nenhum dos dois

**Funcionalidade:** chat-e-ferramentas-professor · **Depende de:** 15.0
**Subagentes obrigatórios:** `privacy-guardian`, `frontend-reviewer`, `tenancy-guardian`, `conformidade-reviewer`, `infra-guardian`
**Porte:** pequeno

## Objetivo

O texto recusado por tamanho não se perde quando a professora sai e volta sem mexer nele, e a frase da recusa não volta sozinha. Entram também as três respostas do Joaquim à 15.0.

## Contexto necessário

- `cenarios.md` §3, "recusado por tamanho, sair e voltar" (17.0), a linha de cima, com **o texto novo da frase**, e "cartão que já mandou gerar quando chega
  o `202`"; §1, as duas linhas (17.0)
- `techspec.md` §9 ("A recusa por tamanho ao sair e voltar" e "O `202` com o cartão aberto"); `prd.md` RF7
- `docs/interface.md` 1.1, **já escrito**: não o edite; o que sair diferente é divergência
- `.claude/rules/50`
- Decisões do Joaquim: `TODO.md`, tarefa 7.0 (23/12/2026) e 15.0, três primeiros itens (25/12/2026)
- Código, em `apps/web/src/areas/professor/`:
  - `assistente/CaixaDoAssistente.tsx`: `recusaTratada`, e a marca `recusadoJaDevolvido`, gravada hoje quando o texto volta
  - `assistente/Conversa.tsx`: `semMotivo` e a falha do pedido; `inicio/Home.tsx`: "Voltar ao pedido"
  - `assistente/memoria-do-professor.ts`: a marca e `esquecerConversa`; e as duas limpezas de `CONVERSA_NASCIDA`, que hoje valem para
    qualquer conversa
  - `comum/avisos.tsx`: `TEXTO_DO_PEDIDO_ANTERIOR_RECUSADO`

## Subtarefas

- [x] 17.1 — A marca passa a dizer "ela já mexeu", com nome novo; o texto e a frase voltam juntos, ou não voltam
- [x] 17.2 — `/conversa` e "Voltar ao pedido" com a recusa já mexida
- [x] 17.3 — A linha "Abrir a conversa do pedido" só sai por pedido novo ou outro cartão em `/conversa`, ou pelo apagar da conversa do pedido
- [x] 17.4 — A frase nova do pedido anterior recusado; saem os textos que a chamam de "mais comprida" (o comentário da rolagem e o nome do caso)
- [x] 17.5 — O comentário de `descricaoDeSoConversar` (`Conversa.tsx`): a proposta sem `tema` que nasce de "sobre isso" vai ao modelo
  (`TODO.md`, tarefa 9.0)
- [x] 17.6 — Testes

## Arquivos previstos

|Arquivo|Novo ou alterado|
|---|---|
|`apps/web/src/areas/professor/assistente/CaixaDoAssistente.tsx`|alterado|
|`apps/web/src/areas/professor/assistente/memoria-do-professor.ts`|alterado|
|`apps/web/src/areas/professor/assistente/Conversa.tsx`|alterado|
|`apps/web/src/areas/professor/assistente/Conversa.test.tsx`|alterado|
|`apps/web/src/areas/professor/inicio/Home.tsx`|alterado|
|`apps/web/src/areas/professor/inicio/Home.test.tsx`|alterado|
|`apps/web/src/areas/professor/comum/avisos.tsx`|alterado|

## Testes que provam a regra

|Cenário|Tipo|O que prova|O que distingue|Caso|
|---|---|---|---|---|
|Não mexido, duas voltas|unidade|texto e frase nas duas|segunda volta|`a recusa que chegou com ela fora da conversa devolve o texto quando a caixa monta, e de novo enquanto ela não mexe`|
|Uma letra a mais, sair e voltar|unidade|nem texto nem frase|numa conversa com id|`uma letra a mais e sair: na volta, nem o texto nem a frase`|
|Passou de 600, encurtou, voltou|unidade|a frase antiga não volta|600 cruzado nos dois sentidos|`passar de 600, encurtar e sair: a frase antiga não volta`|
|Usado num cartão|unidade|não volta|sem mudar letra|`usado num cartão de %s pelo menu e pelo enviar…` e `usado num cartão de %s pelo atalho do Início…` (Atividade e Plano de aula); `o atalho da Adaptação não leva o texto…`; `a Rubrica pelo menu não leva o texto…`|
|Mexeu só no texto mais novo|unidade|o recusado volta|422 com outro texto|`mexer só no texto mais novo não é mexer no recusado: ele volta`|
|Primeira tecla em `/conversa`|unidade|a tela e a frase ficam|endereço igual|`a primeira tecla no recusado em /conversa não tira a frase nem a tela`|
|422 com ela no Início|unidade|o texto no Início e em `/conversa`|sem mexer|`o 422 que chega com ela no Início põe o texto no Início e em /conversa, sem ela mexer`|
|Mexido, `/conversa` de novo|unidade|vai a Início, sem "Voltar ao pedido"|cartão aberto: fica|`mexido no Início, o "Voltar ao pedido" sai na hora…`; `com um cartão aberto em /conversa…`; `Home.test.tsx › "Voltar ao pedido" só com…`|
|Apagar; trocar de escola|unidade|a marca sai|marca gravada antes|`o último pedido, o cartão e as gerações da apagada…`; `a mesma conta que troca de escola depois da recusa…`|
|Pedido enviado em outra conversa|unidade|a linha continua em `/conversa`|na do pedido e numa terceira|`com a linha em /conversa, um pedido na conversa do pedido…` e `… numa terceira conversa…`|
|Cartão aberto em outra conversa|unidade|a linha continua em `/conversa`|outra ferramenta|`com a linha em /conversa, outro cartão na conversa do pedido…` e `numa terceira conversa…`|
|Pedido com o cartão preso e pronto|unidade|corpo sem `conversaId`; abre outra conversa; o cartão fecha|o segundo `202` traz id diferente do primeiro|`o pedido enviado com o cartão preso e já pronto vai sem conversaId, abre outra conversa e fecha o cartão`|
|Frase do pedido anterior|unidade|o texto exato, por extenso|literal, não a constante|`o que ela escreveu enquanto o pedido estava no ar não é trocado pelo recusado`|
|Conversa que nasce sem remontar a tela|unidade|a recusa mexida dela não traz texto nem frase; a não mexida traz os dois|a marca é da conversa nova, e não de `/conversa`|`a conversa que nasce ao fechar o cartão, sem remontar a tela: a recusa dela %s`|
|Linha do "Voltar ao pedido" no Início|unidade|a altura fica reservada com pedido, e sem pedido não|antes e depois da primeira tecla|`mexido no Início, o "Voltar ao pedido" sai na hora…`; `no Início sem pedido nenhum, a linha do link não reserva altura`|

## Como testar

- `Conversa.test.tsx › a recusa que chegou com ela fora da conversa devolve o texto quando a caixa monta, uma vez` inverte no fim: sem mexer, volta de novo.
- `… › montada de novo, a caixa não recebe outra vez o texto que já voltou e ela apagou`: a frase, que hoje fica, some.
- `… › depois da recusa, passar de 600 deixa a frase num role="alert" só…` ganha a saída e a volta.
- Apagar: `guardarDaApagada` e `semNadaDaApagada`. Escola: `… › a mesma conta que troca de escola depois da recusa…`.
- Início: `Home.test.tsx › "Voltar ao pedido" só com um pedido ou um cartão esperando…`, com um caso a mais na tabela.
- A linha: monte com `comOCartaoGerando` e `nascer`, copie `… › com a linha à vista, %s a tira`, vá à outra conversa e
  volte como em `… › apagar a conversa do pedido tira a linha…`.
- A frase: o literal está em `… › o que ela escreveu enquanto o pedido estava no ar não é trocado pelo recusado`.
- Armadilha: a marca lida ao vivo tira a frase e a tela na primeira tecla; na conversa, leia-a ao montar.
- `npx vitest run --project unidade apps/web/src/areas/professor/assistente/Conversa.test.tsx`; rode também `e2e/professor-conversa-pedido-longo.spec.ts`, por
  `node tools/ci/e2e.ts --manter-ambiente`.
- **Telas:** professora, `/professor/conversa` com o recusado de volta e a frase, a 1366 e a 360 px.

## Autoconferência

As 13 perguntas do `task-template.md`, no plano.

## Fora do escopo desta tarefa

Guardar o rascunho da caixa. A lateral e a escola ativa em Turmas (16.0 e 18.0).

## Divergências resolvidas nesta tarefa

| Divergência | Motivo | Onde está na spec |
|---|---|---|
| No Início, o "Voltar ao pedido" lê a marca ao vivo e sai na primeira tecla no recusado; só a conversa a lê quando entra na tela (ao montar, e de novo quando a conversa nasce sem remontar), e não ao vivo | com a marca gravada, `/conversa` devolveria a professora ao Início na hora, e o que ela escreveu se perderia por um link que não leva a lugar nenhum. "Com a tela aberta nada disso some" segue valendo para a frase e para `/conversa` | `techspec.md` §9, "A recusa por tamanho ao sair e voltar"; `cenarios.md` §3, "recusado por tamanho, sair e voltar" |
| "Usar num cartão" é o texto ir como tema (Atividade e Plano de aula, pelo menu com o enviar ou pelo atalho). Abrir a Adaptação ou a Rubrica não marca | as duas nunca recebem o texto da caixa (D35, RF3): o recusado não foi usado, e perdê-lo seria perder o que ela escreveu | `techspec.md` §9, o mesmo item; `cenarios.md` §3, a mesma linha |

## Mutações

--faltando: 19 linhas (31 blocos, 2 motivos)

Sem bloco (a crase é o termo que o `--faltando` lista):

- `ciclo?.etapa === 'falhou'`: só a etapa `falhou` tem `erro`, e o termo existe para o compilador estreitar o tipo. Tirá-lo não muda o resultado.
- `recusa !== undefined`: estreitamento de tipo; sem ele a caixa lê propriedade de `undefined`, e o vermelho seria de exceção, não da regra.

```mutacao
arquivo: apps/web/src/areas/professor/assistente/CaixaDoAssistente.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › outra falha não devolve o texto à caixa, e o pedido continua na conversa
-   return ciclo?.etapa === 'falhou' && ciclo.erro === ErrorCode.MENSAGEM_LONGA_DEMAIS ? ciclo : undefined
+   return ciclo?.etapa === 'falhou' ? ciclo : undefined
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/CaixaDoAssistente.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › o que ela escreveu enquanto o pedido estava no ar não é trocado pelo recusado
-   return { chaveEnvio, ficouOutro, voltou: !ficouOutro && mexida !== chaveEnvio }
+   return { chaveEnvio, ficouOutro, voltou: mexida !== chaveEnvio }
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/CaixaDoAssistente.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › montada de novo depois de ela apagar o recusado, a caixa não o recebe, e a frase some
-   return { chaveEnvio, ficouOutro, voltou: !ficouOutro && mexida !== chaveEnvio }
+   return { chaveEnvio, ficouOutro, voltou: !ficouOutro }
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/CaixaDoAssistente.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › na conversa: a mesma frase em `role="alert"`, o texto volta à caixa e o pedido não fica na conversa como enviado
-   useAvisoDaRecusa(contagemDoPedido(texto, TAMANHO_MAXIMO_DO_PEDIDO).acima ? chaveEnvio : undefined, avisar)
+   useAvisoDaRecusa(chaveEnvio, avisar)
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/CaixaDoAssistente.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › a recusa seguinte, de um pedido novo, devolve o texto dele e volta a ser dita na conversa
-   if (recusa !== undefined && recusa.chaveEnvio !== recusaTratada?.chaveEnvio) {
+   if (recusa !== undefined && recusaTratada === undefined) {
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/CaixaDoAssistente.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › o que ela escreveu enquanto o pedido estava no ar não é trocado pelo recusado
-     if (tratamento.voltou) definirTexto(recusa.pedido.texto)
+     definirTexto(recusa.pedido.texto)
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/CaixaDoAssistente.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › mexer só no texto mais novo não é mexer no recusado: ele volta
-   const devolvido = recusaTratada?.voltou === true ? recusaTratada.chaveEnvio : undefined
+   const devolvido = recusaTratada?.chaveEnvio
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/CaixaDoAssistente.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › na conversa: a mesma frase em `role="alert"`, o texto volta à caixa e o pedido não fica na conversa como enviado
-   const doAnterior = recusaTratada?.ficouOutro === true ? recusaTratada.chaveEnvio : undefined
+   const doAnterior = recusaTratada?.chaveEnvio
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/CaixaDoAssistente.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › uma letra a mais e sair: na volta, nem o texto nem a frase
-     if (devolvido !== undefined) recusadoJaMexido(conversa).guardar(devolvido)
+     recusadoJaMexido(conversa).guardar(devolvido)
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/CaixaDoAssistente.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › o atalho da Adaptação não leva o texto: o recusado volta
-     if (iniciais.tema !== undefined) marcarRecusadoMexido()
+     marcarRecusadoMexido()
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/CaixaDoAssistente.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › usado num cartão de Atividade pelo menu e pelo enviar, sem mudar letra, não volta
-     if (iniciais.tema !== undefined) marcarRecusadoMexido()
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/CaixaDoAssistente.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › uma letra a mais e sair: na volta, nem o texto nem a frase
    function aoMudarOTexto(novo: string): void {
-     marcarRecusadoMexido()
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/memoria-do-professor.ts
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › uma letra a mais e sair: na volta, nem o texto nem a frase
-   return ciclo?.chaveEnvio === mexida ? undefined : ciclo
+   return ciclo
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/memoria-do-professor.ts
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › a marca de um envio não esconde a recusa do seguinte: depois de sair e voltar, o pedido novo devolve o texto e a frase dele
-   return ciclo?.chaveEnvio === mexida ? undefined : ciclo
+   return mexida !== undefined ? undefined : ciclo
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/memoria-do-professor.ts
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › com a linha em `/conversa`, um pedido na conversa do pedido não a tira
-   if (pedido.conversaId === undefined) CONVERSA_NASCIDA.guardar(undefined)
+   CONVERSA_NASCIDA.guardar(undefined)
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/memoria-do-professor.ts
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › com a linha à vista, um pedido novo a tira
-   if (pedido.conversaId === undefined) CONVERSA_NASCIDA.guardar(undefined)
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/memoria-do-professor.ts
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › com a linha em `/conversa`, outro cartão numa terceira conversa não a tira
-   if (conversa === CONVERSA_NOVA) CONVERSA_NASCIDA.guardar(undefined)
+   CONVERSA_NASCIDA.guardar(undefined)
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/memoria-do-professor.ts
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › com a linha à vista, outro cartão a tira
-   if (conversa === CONVERSA_NOVA) CONVERSA_NASCIDA.guardar(undefined)
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/memoria-do-professor.ts
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › o último pedido, o cartão e as gerações da apagada saem da memória da aba, sem a conversa ser lida de novo
-   recusadoJaMexido(conversa).guardar(undefined)
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/Conversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › a primeira tecla no recusado em `/conversa` não tira a frase nem a tela
-   return lida.mexida
+   return useTabStore(recusadoJaMexido(chave))
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/Conversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › mexido no Início, o "Voltar ao pedido" sai na hora, e `/conversa` vai ao Início com o foco na caixa
-   const ciclo = pedidoQueConta(cicloNaAba, mexidaAoEntrar)
+   const ciclo = cicloNaAba
```

```mutacao
arquivo: apps/web/src/areas/professor/inicio/Home.tsx
teste: apps/web/src/areas/professor/inicio/Home.test.tsx › "Voltar ao pedido" só com um pedido ou um cartão esperando em `/conversa`, e não com o de uma conversa que já nasceu
-   const haAQueVoltar = pedidoQueConta(ciclo, mexida) !== undefined || cartao !== undefined
+   const haAQueVoltar = cartao !== undefined
```

```mutacao
arquivo: apps/web/src/areas/professor/inicio/Home.tsx
teste: apps/web/src/areas/professor/inicio/Home.test.tsx › "Voltar ao pedido" só com um pedido ou um cartão esperando em `/conversa`, e não com o de uma conversa que já nasceu
-   const haAQueVoltar = pedidoQueConta(ciclo, mexida) !== undefined || cartao !== undefined
+   const haAQueVoltar = pedidoQueConta(ciclo, mexida) !== undefined
```

```mutacao
arquivo: apps/web/src/areas/professor/inicio/Home.tsx
teste: apps/web/src/areas/professor/inicio/Home.test.tsx › "Voltar ao pedido" só com um pedido ou um cartão esperando em `/conversa`, e não com o de uma conversa que já nasceu
-   const haAQueVoltar = pedidoQueConta(ciclo, mexida) !== undefined || cartao !== undefined
+   const haAQueVoltar = ciclo !== undefined || cartao !== undefined
```

```mutacao
arquivo: apps/web/src/areas/professor/inicio/Home.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › mexido no Início, o "Voltar ao pedido" sai na hora, e `/conversa` vai ao Início com o foco na caixa
-   const mexida = useTabStore(recusadoJaMexido(CONVERSA_NOVA))
+   const [mexida] = useState(() => recusadoJaMexido(CONVERSA_NOVA).read())
```

```mutacao
arquivo: apps/web/src/areas/professor/comum/avisos.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › o que ela escreveu enquanto o pedido estava no ar não é trocado pelo recusado
- export const TEXTO_DO_PEDIDO_ANTERIOR_RECUSADO = `O pedido anterior não foi enviado: passou de ${String(TAMANHO_MAXIMO_DO_PEDIDO)} caracteres. O que você escreveu depois continua na caixa.`
+ export const TEXTO_DO_PEDIDO_ANTERIOR_RECUSADO = `O pedido anterior não foi enviado: passou de ${String(TAMANHO_MAXIMO_DO_PEDIDO)} caracteres. O que você escreveu depois continua na caixa. Resuma o texto.`
```

```mutacao
arquivo: apps/web/src/areas/professor/inicio/Home.tsx
teste: apps/web/src/areas/professor/inicio/Home.test.tsx › "Voltar ao pedido" só com um pedido ou um cartão esperando em `/conversa`, e não com o de uma conversa que já nasceu
-                 {haAQueVoltar && (
+                 {(
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/Conversa.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › a conversa que nasce ao fechar o cartão, sem remontar a tela: a recusa dela em que ela mexeu não traz nem o texto nem a frase
-   if (lida.chave !== chave) definirLida({ chave, mexida: recusadoJaMexido(chave).read() })
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/CaixaDoAssistente.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › a recusa que chegou com ela fora da conversa devolve o texto quando a caixa monta, e de novo enquanto ela não mexe
-     if (tratamento.voltou) definirTexto(recusa.pedido.texto)
+     if (tratamento.voltou) { definirTexto(recusa.pedido.texto); recusadoJaMexido(conversa).guardar(recusa.chaveEnvio) }
```

```mutacao
arquivo: apps/web/src/areas/professor/inicio/Home.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › mexido no Início, o "Voltar ao pedido" sai na hora, e `/conversa` vai ao Início com o foco na caixa
-               <p data-linha-do-pedido="" className={`flex min-w-0 flex-wrap items-center justify-between gap-x-4 gap-y-1 px-2 text-sm text-sutil ${ciclo === undefined ? '' : 'min-h-11 md:min-h-9'}`}>
+               <p data-linha-do-pedido="" className={`flex min-w-0 flex-wrap items-center justify-between gap-x-4 gap-y-1 px-2 text-sm text-sutil `}>
```

```mutacao
arquivo: apps/web/src/areas/professor/inicio/Home.tsx
teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › no Início sem pedido nenhum, a linha do link não reserva altura
-               <p data-linha-do-pedido="" className={`flex min-w-0 flex-wrap items-center justify-between gap-x-4 gap-y-1 px-2 text-sm text-sutil ${ciclo === undefined ? '' : 'min-h-11 md:min-h-9'}`}>
+               <p data-linha-do-pedido="" className={`flex min-w-0 flex-wrap items-center justify-between gap-x-4 gap-y-1 px-2 text-sm text-sutil min-h-11 md:min-h-9`}>
```

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| `revisor-geral` (1ª), `frontend-reviewer` (1ª) | `docs/interface.md` (1.1 e a seção do Início) não diz que o "Voltar ao pedido" sai na primeira tecla no recusado, e o texto atual diz que "com a tela aberta, nada disso some na primeira tecla" | `TODO.md`, dono Arquiteto: a tarefa proíbe editar o arquivo, e a divergência já está em "Divergências resolvidas nesta tarefa" |
| `revisor-geral` (1ª) | A proposta de "sobre isso" mostra à professora "o texto colado continua sem ser lido"; o rótulo não tem item próprio | `TODO.md`, dono Arquiteto: muda texto de tela, e a tarefa pedia só o comentário (subtarefa 17.5) |
| `frontend-reviewer` (1ª) | A frase da recusa continua acima do cartão quando ela envia o recusado com Atividade ou Plano de aula escolhidos (visto pelo código; já era assim antes) | `TODO.md`, dono Arquiteto: muda comportamento, e o `cenarios.md` §3 diz "a frase fica até ela sair, enviar ou a caixa passar a dizê-la" sem dizer se abrir um cartão é "enviar" |
| `conformidade-reviewer` (1ª), `revisor-geral` (1ª) | Conferir na janela real se a frase some a 360 px na conversa com id e, se for verdade, ampliar o item do `TODO.md` | Recusada: o `frontend-reviewer` (1ª) mediu na janela de 360 × 800, e a frase fica inteira (178 a 370 px), com a barra da caixa a partir de 402 px; é efeito da captura de página inteira |
| `frontend-reviewer` (1ª) | Na hora da recusa, a 360 px, a barra cobre 8 px do pé do bloco da frase | Recusada: é só o preenchimento, e nenhum texto é cortado (o próprio revisor) |
| `conformidade-reviewer` (2ª) | Priorizar o item da proposta que nasce de "sobre isso": `descricaoDeSoConversar` diz "o texto colado continua sem ser lido", mas nesse caso o "Só conversar" vai ao modelo (anterior à tarefa) | Já no `TODO.md` (item da 17.0, dono Arquiteto); a prioridade fica com quem triar |
| `test-engineer` (2ª) | O teste da altura olha só `min-h-11`, e não `md:min-h-9`; quando o e2e do pedido longo for mexido, comparar ali a posição da caixa antes e depois da primeira tecla, a 360 e a 1366 px | `TODO.md`, dono Implementador |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-12-25 02:03:35 | 2026-12-25 02:04:34 | `tenancy-guardian` | 1 | APROVADO | a652c238b343ceead |
| 2026-12-25 02:03:46 | 2026-12-25 02:04:42 | `infra-guardian` | 1 | APROVADO | a9bfa27c929f66b10 |
| 2026-12-25 02:03:24 | 2026-12-25 02:04:49 | `privacy-guardian` | 1 | APROVADO | a4ebf6dafd0a14a5f |
| 2026-12-25 02:03:40 | 2026-12-25 02:05:11 | `conformidade-reviewer` | 1 | APROVADO | a2cf8ffa5d6f9b468 |
| 2026-12-25 02:03:51 | 2026-12-25 02:05:28 | `test-engineer` | 1 | APROVADO | add2dba5a44e3c409 |
| 2026-12-25 02:03:57 | 2026-12-25 02:06:02 | `revisor-geral` | 1 | REPROVADO | af65e662d507be8ac |
| 2026-12-25 02:03:29 | 2026-12-25 02:06:18 | `frontend-reviewer` | 1 | APROVADO | aee58570f2e8e4511 |
| 2026-12-25 02:42:55 | 2026-12-25 02:43:09 | `tenancy-guardian` | 2 | APROVADO | ade9852d9d59c608b |
| 2026-12-25 02:42:41 | 2026-12-25 02:43:27 | `privacy-guardian` | 2 | APROVADO | afc172e382b642a20 |
| 2026-12-25 02:43:08 | 2026-12-25 02:43:46 | `infra-guardian` | 2 | APROVADO | a112f35f9f2e61ac1 |
| 2026-12-25 02:43:01 | 2026-12-25 02:43:48 | `conformidade-reviewer` | 2 | APROVADO | a2b53046ab716f559 |
| 2026-12-25 02:42:48 | 2026-12-25 02:44:07 | `frontend-reviewer` | 2 | APROVADO | a24d1f183583f8b62 |
| 2026-12-25 02:43:15 | 2026-12-25 02:44:07 | `test-engineer` | 2 | APROVADO | aa2f8973bcc9a7e25 |
| 2026-12-25 02:43:25 | 2026-12-25 02:44:55 | `revisor-geral` | 2 | APROVADO | a3df8fb096f0c6efd |
