# Tarefa 3.0 — O professor renomeia e apaga a conversa

**Funcionalidade:** chat-e-ferramentas-professor · **Depende de:** 12.0
**Subagentes obrigatórios:** `tenancy-guardian`, `privacy-guardian`, `infra-guardian`, `conformidade-reviewer`
**Porte:** grande

## Arquivos previstos

|Arquivo|Novo ou alterado|
|---|---|
|`packages/shared/src/assistente/conversa.ts`|alterado|
|`packages/shared/src/index.ts`|alterado|
|`apps/api/src/assistente/`|alterado|
|`apps/api/src/ia/execucao.repository.ts`|alterado|
|`apps/api/src/ia/ia.int.test.ts`|sem alteração: as mutações usam casos que já existiam nele|
|`apps/api/test/contracts.test.ts`|alterado|
|`docs/mvp-contratos.md`|alterado|
