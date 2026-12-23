# Tarefa 3.0 — O professor renomeia e apaga a conversa

**Funcionalidade:** chat-e-ferramentas-professor · **Depende de:** 12.0
**Subagentes obrigatórios:** `tenancy-guardian`, `privacy-guardian`, `infra-guardian`
**Porte:** grande

## Objetivo

Pela API, o professor renomeia e apaga as próprias conversas, em qualquer ano. A apagada responde como inexistente em todo caminho e não
recebe resposta atrasada.

## Contexto necessário

- `techspec.md` §4, §5 (itens 3, 5, 6 e 7), §6, §7c ("Erro que não diz se gravou"), §11 (apagar não gera auditoria: D64)
- `prd.md` RF3, RF4, RF5; `cenarios.md` §1 e §2: as linhas (3.0), menos as do expurgo
- `.claude/rules/80` (item 7)
- Código: `proposta.command.ts` (`preparar`, `concluir`); `execucao.repository.ts:349` (a mensagem da execução);
  `conversa.repository.ts`
- Da revisão da 12.0: comentar em `#exigirDono` (`conversa.repository.ts`) que é de propósito não conferir `apagadaEm`, para o DELETE não a
  trocar por `#daDona()` sem perceber a mudança (`tenancy-guardian` e `revisor-geral`); e quebrar a linha comprida do comentário de classe
  em `assistente.controller.ts`, que ganha o PATCH e o DELETE (`revisor-geral`)

## Subtarefas

- [ ] 3.1 — PATCH `/assistente/conversas/:id`: título aparado, 1 a 80, sem caractere de controle
- [ ] 3.2 — DELETE: `apagada_em = now()` onde é nula, 204
- [ ] 3.3 — `preparar` e `concluir` releem a conversa (o segundo `for share`): apagada ou ausente, `falhou NAO_ENCONTRADO`, sem nova tentativa; no `preparar`, sem modelo
- [ ] 3.4 — O `GET` da execução e o reenvio da chave não devolvem nada de conversa apagada
- [ ] 3.5 — Testes

## Arquivos previstos

|Arquivo|Novo ou alterado|
|---|---|
|`packages/shared/src/assistente/conversa.ts`|alterado|
|`packages/shared/src/index.ts`|alterado|
|`apps/api/src/assistente/`|alterado|
|`apps/api/src/ia/execucao.repository.ts`|alterado|
|`apps/api/src/ia/ia.int.test.ts`|alterado|
|`apps/api/test/contracts.test.ts`|alterado|
|`docs/mvp-contratos.md`|alterado|

## Testes que provam a regra

|Cenário|Tipo|O que prova|O que distingue|Caso|
|---|---|---|---|---|
|RF3: PATCH válido|integração|1 e 80 gravam, aparados|espaços nas pontas de 80||
|RF3: PATCH inválido|integração|0, espaços, 81 e controle recusados, título intacto|um caso por valor||
|RF3: DELETE|integração|204, some da lista|outra conversa segue||
|RF3: apagada, leitura|integração|`NAO_ENCONTRADO`|linha ainda no banco||
|RF3: apagada, PATCH|integração|idem|idem||
|RF3: apagada, DELETE de novo|integração|idem, `apagada_em` do primeiro|data lida do banco||
|RF3: apagada, envio|integração|idem, sem execução|idem||
|RF3: `GET` da execução dela|integração|não devolve a mensagem|execução concluída antes||
|RF3: artefato|integração|segue em `/v1/artefatos`|criado antes de apagar||
|RF4: ano encerrado|integração|PATCH 200, DELETE 204|thread de 2025||
|RF4: sem ano em curso|integração|PATCH e DELETE valem|nenhum ano aberto||
|RF5: PATCH alheio|isolamento|`NAO_ENCONTRADO`, título intacto|colega, coordenação, B||
|RF5: DELETE alheio|isolamento|`NAO_ENCONTRADO`, não apaga|as três pessoas||
|D9: suspensa|permissão|PATCH e DELETE seguem|função suspensa||
|RF1: reenvio de chave da apagada|integração|`NAO_ENCONTRADO`|mesma chave||
|RF1: apagada antes do `preparar`|integração|`falhou`, zero modelo, uma tentativa|sem expurgo||
|§2: thread já expurgada antes do `preparar`|integração|`falhou`, sem modelo, uma tentativa|thread tirada por SQL||
|§2: thread já expurgada antes do `concluir`|integração|`falhou`, uma tentativa, sem mensagem|idem, com o falso segurado||
|§2: apagar × enviar|concorrência|envio `NAO_ENCONTRADO`, sem execução|DELETE preso depois do update||
|§2: apagar × concluir|concorrência|sem mensagem do agente, uma tentativa|idem||
|§2: renomear × apagar|concorrência|PATCH `NAO_ENCONTRADO`|idem||
|§2: dois DELETE|concorrência|um 204, um `NAO_ENCONTRADO`|`Promise.all`||
|D64: apagar|integração|nenhuma linha de auditoria|contagem antes e depois||
|Log|integração|só ids no PATCH e no DELETE|sentinela no título, também no 400||
|Saída do PATCH|contrato|chaves exatas da §4|chave a mais recusada||

## Como testar

- **Rotas:** `apps/api/src/assistente/assistente.int.test.ts › a colega da mesma escola, a professora de outra escola e a coordenação…` e `depois do 202, a pergunta que saiu da conversa…`.
- **Corridas:** `apps/api/src/artefato/discursiva-a-mao.int.test.ts › a edição que chegou primeiro segura o artefato…` (`WriteBlockTrigger`, `esperarNaTrava`), com `Promise.race`; o vermelho é o do que ficou gravado, nunca o prazo.
- **Log:** `ferramentas-rubrica.int.test.ts › o log leva os ids e nunca o enunciado…`.
- **Execução em curso:** `FilaDeIa.segurar`, no mesmo arquivo.
- **Comando:** `npx vitest run --project integracao <arquivo>`.
- **Armadilhas:** prove `apagada_em` com a linha ainda no banco, sem expurgo; o padrão do `esperarNaTrava` não pode conter o texto que a mutação tira.

## Autoconferência

As 13 perguntas do `task-template.md`, respondidas no plano.

## Fora do escopo desta tarefa

O expurgo (13.0). Gerar na conversa apagada (4.0). As telas (10.0).

## Divergências resolvidas nesta tarefa

Por quem implementa.

## Mutações

Por quem implementa.

## Recomendações sem aplicar

Por quem implementa.
