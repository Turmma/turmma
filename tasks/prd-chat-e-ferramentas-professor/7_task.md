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

- [ ] 7.1 — `contarCaracteres` (NFC, pontos de código) em `shared`, usada na tela e no servidor
- [ ] 7.2 — `MENSAGEM_LONGA_DEMAIS` (422, só o código) antes do agendador, com a frase do RF7 em `messages.ts`
- [ ] 7.3 — `assistente_mensagem_longa_recusada_total`, rótulo só da escola
- [ ] 7.4 — 600 por `contarCaracteres` na mensagem e no turno do `assistenteInputSchema`, com o pior valor declarado ao gerador do teto; o turno antigo maior entra cortado, e o do professor continua valendo como colado
- [ ] 7.5 — Os tetos de tokens e de custo, recalculados
- [ ] 7.6 — A caixa: contador a partir de 500, a frase em `role="alert"`, sem enviar nem limpar
- [ ] 7.7 — Testes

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
|RF7: 601 no servidor|integração|422 só com o código; sem execução, mensagem nem chamada|600 segue, no mesmo caso||
|Antes de tudo|integração|601 não gasta o limite por usuário|12 longos e um curto passa||
|Pedido de 2.001|integração|o mesmo 422, não `ENTRADA_INVALIDA`|acima do teto do contrato de hoje||
|D64: contador|integração|sobe um, rótulo só da escola|chaves exatas do ponto||
|RF7: sigilo|integração|texto fora do log e da métrica|sentinela no texto||
|RF7: `contarCaracteres`|unidade|600 com acento decomposto e com emoji passam|`length` maior que 600||
|600 emojis até o fim|integração|`202` e execução concluída|a tarefa conta como o servidor||
|RF7: esquema da tarefa|unidade|recusa 601 na mensagem e no turno|um caso por campo||
|RF7: turno longo do Assistente|integração|vai cortado em 600, sem partir emoji|emoji na posição 600||
|RF7: turno longo do professor|integração|não vai, e fecha a saída|gravado antes da 7.0||
|Conversa antiga|integração|mensagem de 1.500 ainda abre|esquema de leitura||
|RF7: teto de tokens|unidade|pior caso de 600 cabe, sem folga|os números de hoje reprovam||
|RF7: teto de custo|unidade|idem|idem||
|§3: contador|peça|ausente em 499, visível em 500|os dois valores||
|§3: região viva|peça|anuncia só em 500, 550 e 600|501 e 551 calados||
|Colar 700|peça|o texto não é truncado|`maxLength` corta calado||
|RF7: 601 na tela|e2e|frase em `role="alert"`, não envia, mantém o texto|nenhum pedido na rede||
|RF7: 422 forçado|peça|mesma frase, texto mantido|servidor recusa com 600||
|Início e conversa|e2e|as duas caixas iguais|um caso por tela||
|Caixa do Tutor|peça|sem contador nem frase|mesma peça, outro uso||
|§3: recomeço|e2e|segunda pessoa e outra escola sem texto nem alerta|alerta à vista ao trocar||
|1366 × 768|e2e|página não rola, "Enviar" visível|601 caracteres e alerta||
|360 px|e2e|sem rolar de lado, "Enviar" com 44 px|idem||
|Teclado|e2e|recusado, o foco fica na caixa; apagar um caractere tira a frase|Enter com 601||

## Como testar

- **Servidor:** `apps/api/src/assistente/assistente.int.test.ts › o corpo e a consulta inválidos…` (`PersonalDataCapture`) e `o turno anterior longo vai cortado no teto da tarefa` (2.000 vira 600); `MedidorDeTeste`.
- **Tetos:** `packages/core/src/ia/teto-de-entrada.test.ts` e `limite-da-execucao.test.ts`: já percorrem o catálogo; mudam só os números.
- **Peça:** `apps/web/src/components/ui/ai/PromptInput.test.tsx › o campo para de crescer em 192 px…`; `Conversa.test.tsx`.
- **e2e:** `e2e/professor-conversa.spec.ts › recomeço do pedido de rubrica…`; `paginaNaoRola`.
- **Comandos:** `npx vitest run --project unidade <arquivo>`; `node tools/ci/e2e.ts --manter-ambiente e2e/professor-conversa.spec.ts`.
- **Armadilha:** `refine` no lugar de `.max` quebra o gerador de `teto-de-entrada.ts`.

## Autoconferência

As 13 perguntas do `task-template.md`, respondidas no plano.

## Fora do escopo desta tarefa

O `docs/interface.md` da caixa (9.0, para esta correr ao lado da 6.0). O texto colado de menos de 600 (9.0). O limite da pergunta ao Tutor.

## Divergências resolvidas nesta tarefa

Por quem implementa.

## Mutações

Por quem implementa.

## Recomendações sem aplicar

Por quem implementa.
