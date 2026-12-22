# Tarefa 1.0 — O banco aceita várias conversas, e o código continua com uma

**Funcionalidade:** chat-e-ferramentas-professor · **Depende de:** nenhuma
**Subagentes obrigatórios:** `tenancy-guardian`, `privacy-guardian`, `infra-guardian`
**Porte:** grande

## Objetivo

A conversa ganha título, data da última mensagem e exclusão lógica, sem mudar nada para a professora. O código desta tarefa
funciona também com o banco da 2.0 (sem o índice único).

## Contexto necessário

- `techspec.md` §3 (M1), §7, §7c ("Migration"), §11
- `prd.md` RF6, §8
- `cenarios.md` §1: as linhas (1.0)
- `.claude/rules/` 60 e 80 (itens 8 e 9)
- Código: `conversa.repository.ts` (`garantirThread`, `#thread`, `anteriores`); `titular/troca-de-nome.ts` (`ColunaDaTroca.tabela`
  e a prova do índice de cada coluna); `titular/leitura-do-titular.ts:254`; `shared/privacidade/classificacao.ts:48`

## Subtarefas

- [ ] 1.1 — `0080`, só expansão: as três colunas, `atualizada_em` da última mensagem (ou `criada_em`), o check de 1 a 80, `thread_agente_lista_idx` e o índice que a troca de nome pede
- [ ] 1.2 — Conversa em uso = a mais recente não apagada (`atualizada_em desc, id desc`); só insere se não há nenhuma; `anteriores` e `#thread` presos a ela; a mensagem nova grava `atualizada_em`
- [ ] 1.3 — `conteudoDaMensagemDoAgenteSchema` lê `artefato_gerado`; a rota de hoje o devolve como texto "Criado em Criados: <título>"
- [ ] 1.4 — `thread_agente.titulo` na troca de nome (limite 80)
- [ ] 1.5 — As três colunas no arquivo do titular, só na `completa`, e em `classificacao.ts`
- [ ] 1.6 — `docs/lgpd.md`, a linha da conversa: título, nome parcial que o corte deixa, várias conversas, apagar sem auditoria (desvio da §11) e "a mensagem longa não é gravada"; `docs/modelo-de-dados.md`
- [ ] 1.7 — Testes

## Arquivos previstos

|Arquivo|Novo ou alterado|
|---|---|
|`packages/core/drizzle/0080_conversas_do_professor.sql`|novo|
|`packages/core/drizzle/meta/`|alterado|
|`packages/core/src/db/schema/thread-agente.ts`|alterado|
|`packages/core/src/db/migracao-conversas.int.test.ts`|novo|
|`apps/api/src/assistente/conversa.repository.ts`|alterado|
|`apps/api/src/assistente/assistente.service.ts`|alterado|
|`apps/api/src/assistente/assistente.int.test.ts`|alterado|
|`packages/shared/src/assistente/conversa.ts`|alterado|
|`packages/shared/src/assistente/assistente.test.ts`|alterado|
|`packages/shared/src/privacidade/classificacao.ts`|alterado|
|`packages/core/src/titular/troca-de-nome.ts`|alterado|
|`packages/core/src/titular/leitura-do-titular.ts`|alterado|
|`packages/core/src/titular/leitura-do-titular.test.ts`|alterado|
|`apps/worker/test/eliminar-titular.int.test.ts`|alterado|
|`apps/api/test/arquivo-do-titular.int.test.ts`|alterado|
|`docs/lgpd.md`|alterado|
|`docs/modelo-de-dados.md`|alterado|

## Testes que provam a regra

|Cenário|Tipo|O que prova|O que distingue|Caso|
|---|---|---|---|---|
|RF6: M1 na thread antiga|migration|ganha o título padrão|banco parado na migration anterior||
|RF6: `atualizada_em`|migration|é a da última mensagem|mensagem dias depois de `criada_em`||
|Thread vazia|migration|`atualizada_em` = `criada_em`, sem nulo|thread sem mensagem||
|RF6: insert do código anterior|migration|passa sem `titulo`|insert literal, sem a coluna||
|M1 só expande|migration|nenhuma coluna nem mensagem some|retrato antes e depois||
|Check do título|migration|1 e 80 entram; 0 e 81 não|os quatro valores||
|RF6: dois envios sem o índice único|integração|caem na B, nenhuma thread nasce|A antiga, B recente, C apagada e mais nova||
|RF6: leitura|integração|só mensagens da B|mensagem em A e em C||
|RF6: turnos|integração|o falso recebe só os da B|turno em A||
|RF6: envio|integração|`atualizada_em` da B sobe|data anterior gravada pelo banco||
|Só apagadas|integração|o envio cria uma thread|só C existe||
|Dono|integração|a thread da colega não é escolhida|a da colega é a mais nova||
|Ano|integração|a thread de 2025 não é escolhida|a de 2025 é a mais nova||
|Dois primeiros envios em paralelo|concorrência|uma thread, duas mensagens|`Promise.all`, sem thread antes, índice presente||
|RF6: `artefato_gerado`|unidade|lido como "Criado em Criados: <título>"|tipo que esta versão não grava||
|Regra 20: troca de nome|worker|nome sai do `titulo`|nome só no `titulo`||
|Regra 20: outra escola|worker|título igual em B fica|mesmo nome em B||
|Regra 20: título de 78 a 80|worker|corta em 80, sem violar o check|troca que alonga||
|Regra 20: arquivo `completa`|integração|traz as três colunas|título e `apagada_em` preenchidos||
|Regra 20: `coordenacao`|unidade|segue sem a conversa|mesma professora, com thread||

## Como testar

- **Migration:** `packages/core/src/db/migracao-f4b.int.test.ts › só expande: nenhuma coluna nem linha some…`; muda a tag de `pastaAte` e o dado semeado.
- **Convivência:** `apps/api/src/assistente/assistente.int.test.ts › a conversa anterior acompanha a nova como turnos…` e `a mesma chave de envio duas vezes ao mesmo tempo…`; tire o índice no `beforeAll` e recrie no `afterAll`, mesmo com falha.
- **Titular:** `apps/worker/test/eliminar-titular.int.test.ts › o nome curto que alonga o texto…`; `packages/core/src/titular/leitura-do-titular.test.ts › a versão da coordenação não lê a conversa do professor…`.
- **Apoio:** `montarEscolaComAssistente`, `FilaDeIa`.
- **Comando:** `npx vitest run --project integracao <arquivo>` (unidade: `--project unidade`).
- **Armadilha:** a mutação da troca de nome só fica vermelha com o nome apenas no `titulo`.

## Autoconferência

As 13 perguntas do `task-template.md`, respondidas no plano.

## Fora do escopo desta tarefa

O índice único e o check do conteúdo (2.0). Gravar `artefato_gerado` (4.0). Nenhuma rota nova.

## Divergências resolvidas nesta tarefa

Por quem implementa.

## Mutações

Por quem implementa.

## Recomendações sem aplicar

Por quem implementa.
