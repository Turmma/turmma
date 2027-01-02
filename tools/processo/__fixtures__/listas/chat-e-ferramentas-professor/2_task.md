# Tarefa 2.0 — Cada pedido abre uma conversa nova, ou continua a que o professor indicou

**Funcionalidade:** chat-e-ferramentas-professor · **Depende de:** 1.0
**Subagentes obrigatórios:** `tenancy-guardian`, `conformidade-reviewer`, `infra-guardian`, `frontend-reviewer`
**Porte:** grande

## Arquivos previstos

|Arquivo|Novo ou alterado|
|---|---|
|`packages/core/drizzle/0081_varias_conversas.sql`|novo|
|`packages/core/drizzle/0082_valida_conteudo_da_mensagem.sql`|novo|
|`packages/core/drizzle/meta/`|alterado|
|`packages/core/src/db/schema/`|alterado|
|`packages/core/src/db/migracao-conversas.int.test.ts`|alterado|
|`packages/core/src/telemetry/metrics.ts`|alterado|
|`packages/shared/src/`|alterado|
|`apps/api/src/assistente/`|alterado|
|`apps/api/test/contracts.test.ts`|alterado|
|`apps/api/test/volta-da-f7.int.test.ts`|novo|
|`apps/api/test/bloco-do-runbook.ts`|novo|
|`apps/api/test/volta-da-f6f.int.test.ts`|alterado|
|`apps/api/test/volta-da-f11.int.test.ts`|alterado|
|`apps/web/src/areas/professor/assistente/`|alterado|
|`apps/web/src/areas/professor/inicio/Home.test.tsx`|alterado|
|`e2e/support/assistente.ts`|alterado|
|`docs/mvp-contratos.md`|alterado|
|`e2e/professor-semana-painel.spec.ts`|alterado|
|`docs/runbook.md`|alterado|
|`docs/infra.md`|alterado|
|`TODO.md`|alterado|
|`apps/api/src/app.module.ts`|alterado|
|`apps/api/test/volta-da-9-0.int.test.ts`|alterado|
|`apps/web/src/paths.ts`|alterado|
|`infra/grafana/paineis/fundacao.json`|alterado|
|`infra/test/metricas.int.test.ts`|alterado|
|`packages/core/src/error/domain.exception.ts`|alterado|
|`packages/core/src/telemetry/metrics.test.ts`|alterado|
|`tools/testes/metricas.ts`|alterado|
