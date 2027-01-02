# Tarefa 1.0 — O banco aceita várias conversas, e o código continua com uma

**Funcionalidade:** chat-e-ferramentas-professor · **Depende de:** nenhuma
**Subagentes obrigatórios:** `tenancy-guardian`, `privacy-guardian`, `infra-guardian`, `conformidade-reviewer`
**Porte:** grande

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
|`packages/core/src/db/schema/mvp/mvp-tables.int.test.ts`|alterado (`thread_agente.titulo` no catálogo de texto livre, D66)|
|`docs/lgpd.md`|alterado|
|`docs/modelo-de-dados.md`|alterado|
