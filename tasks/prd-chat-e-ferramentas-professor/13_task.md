# Tarefa 13.0 — A conversa apagada sai do banco na noite seguinte

**Funcionalidade:** chat-e-ferramentas-professor · **Depende de:** 3.0
**Subagentes obrigatórios:** `tenancy-guardian`, `privacy-guardian`, `infra-guardian`
**Porte:** grande

## Objetivo

O expurgo noturno da escola tira as mensagens e as conversas apagadas, dentro do prazo ou não, sem tocar as outras nem as de outra escola.

## Contexto necessário

- `techspec.md` §5 (item 5, o expurgo), §7 ("Retenção"); `prd.md` RF3, §8
- `cenarios.md` §1: a linha RF3 do expurgo; §2: "expurgo × envio"
- `.claude/rules/80` (itens 2, 3, 7 e 8)
- Código: `expurgo-da-escola.repository.ts:48,376-442` (os lotes, a thread vazia e a trava em duas instruções) e o job do worker (ordem dos
  alvos, categoria `conversa_professor`)
- `docs/lgpd.md`, a linha da conversa (13.3): registrar que o professor relê as conversas de anos encerrados, só para leitura, até o prazo de
  retenção (recomendação do `privacy-guardian` na 12.0)

## Subtarefas

- [ ] 13.1 — Antes da regra de idade, as mensagens das apagadas e depois as threads, em lotes, `for update skip locked`, no escopo do contexto
- [ ] 13.2 — A contagem delas na categoria `conversa_professor`
- [ ] 13.3 — `docs/modelo-de-dados.md:889` e a retenção na linha da conversa de `docs/lgpd.md`
- [ ] 13.4 — Testes

## Arquivos previstos

|Arquivo|Novo ou alterado|
|---|---|
|`packages/core/src/retencao/`|alterado|
|`apps/worker/test/expurgo-da-escola.int.test.ts`|alterado|
|`apps/api/test/expurgo-da-conversa.int.test.ts`|novo|
|`docs/modelo-de-dados.md`|alterado|
|`docs/lgpd.md`|alterado|

## Testes que provam a regra

|Cenário|Tipo|O que prova|O que distingue|Caso|
|---|---|---|---|---|
|RF3: apagada no prazo|worker|mensagens e thread saem na noite|mensagem de hoje||
|RF3: mais de um lote|worker|tudo sai, em lotes do limite|mais linhas que o limite||
|RF3: não apagada do mesmo dia|worker|fica|mesma data, `apagada_em` nulo||
|RF3: apagada da escola B|isolamento|fica|mais antiga que a de A||
|RF4: apagada de ano encerrado|worker|sai|thread de 2025||
|Contagem|worker|soma em `conversa_professor`|vencida e apagada juntas||
|Linha travada|concorrência|o lote pula, sem esperar|outra transação com `for update`||
|§2: expurgo × envio|concorrência|envio `NAO_ENCONTRADO`, nunca erro de FK|thread vazia e vencida||
|Regra 80: plano do lote|worker|índice que começa pela escola|volume com `analyze`||

## Como testar

- **Expurgo:** `apps/worker/test/expurgo-da-escola.int.test.ts › a thread com mensagem no prazo fica…` (auxiliares `thread`, `mensagemAgente`, `existe`, `rodar`); muda só `apagada_em`.
- **Lotes, trava e plano:** no mesmo arquivo, `%s: o lote apaga no máximo o limite…`, `%s: o lote leva primeiro a mais antiga…`, `o lote de cada alvo desce pelo índice dele…`.
- **Expurgo × envio:** `a thread que ganhou mensagem entre a visão da escolha e a trava não sai…`, com a ordem invertida.
- **Comando:** `npx vitest run --project integracao apps/worker/test/expurgo-da-escola.int.test.ts`.

## Autoconferência

As 13 perguntas do `task-template.md`, respondidas no plano.

## Fora do escopo desta tarefa

A releitura da conversa no `preparar` e no `concluir` (3.0).

## Divergências resolvidas nesta tarefa

Por quem implementa.

## Mutações

Por quem implementa.

## Recomendações sem aplicar

Por quem implementa.
