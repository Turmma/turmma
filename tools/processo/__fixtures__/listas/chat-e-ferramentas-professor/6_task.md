# Tarefa 6.0 — A lateral lista as conversas do professor

**Funcionalidade:** chat-e-ferramentas-professor · **Depende de:** 10.0
**Subagentes obrigatórios:** `privacy-guardian`, `conformidade-reviewer`, `frontend-reviewer`, `tenancy-guardian`, `infra-guardian`
**Porte:** grande

## Arquivos previstos

|Arquivo|Novo ou alterado|
|---|---|
|`apps/web/src/areas/professor/conversas/`|novo|
|`apps/web/src/areas/professor/routes.tsx`|alterado|
|`apps/web/src/areas/navigation.ts`|alterado|
|`apps/web/src/areas/navigation.test.ts`|alterado|
|`apps/web/src/api/chaves-do-professor.ts`|alterado|
|`apps/web/src/paths.ts`|alterado|
|`apps/web/src/components/conversas/conversas-anchor-context.ts`|novo (em subpasta: `components/` chegou ao teto de 25 arquivos, D81)|
|`apps/web/src/components/CascaDaEscola.tsx`|alterado|
|`apps/web/src/components/CascaDaEscola.test.tsx`|alterado|
|`apps/web/src/components/casca-sem-import.test.ts`|alterado|
|`e2e/professor-conversas.spec.ts`|novo|
|`e2e/support/assistente.ts`|alterado|
|`e2e/casca.spec.ts`|alterado|
|`apps/web/src/areas/professor/assistente/Conversa.test.tsx` (o selo "IA" na de ano encerrado)|alterado|
|`e2e/aparencia.spec.ts`|alterado|
|`e2e/meus-dados.spec.ts`|alterado|
|`docs/interface.md`|alterado|
|`apps/web/src/areas/professor/assistente/Conversa.tsx`, `memoria-do-professor.ts` e `inicio/Home.tsx` (o envio relê a lista, 6.5)|alterado|
|`apps/web/src/components/MenuDaPessoa.tsx` e `.test.tsx` (o pé em duas peças)|alterado|
|`e2e/support/casca.ts`, `e2e/support/professor/conversa.ts` e `e2e/professor-conversa-gerir.spec.ts` (apoio dos casos)|alterado|
