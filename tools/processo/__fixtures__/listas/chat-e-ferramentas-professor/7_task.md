# Tarefa 7.0 — A mensagem com mais de 600 caracteres é recusada antes do modelo

**Funcionalidade:** chat-e-ferramentas-professor · **Depende de:** 8.0, 10.0
**Subagentes obrigatórios:** `privacy-guardian`, `conformidade-reviewer`, `infra-guardian`, `llm-integrator`, `frontend-reviewer`
**Porte:** grande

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
