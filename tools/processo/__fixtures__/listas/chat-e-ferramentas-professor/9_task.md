# Tarefa 9.0 — Texto colado na conversa é respondido sem modelo

**Funcionalidade:** chat-e-ferramentas-professor · **Depende de:** 4.0, 7.0
**Subagentes obrigatórios:** `conformidade-reviewer`, `privacy-guardian`, `llm-integrator`, `pedagogia-reviewer`, `frontend-reviewer`, `tenancy-guardian`, `infra-guardian`
**Porte:** grande

## Arquivos previstos

|Arquivo|Novo ou alterado|
|---|---|
|`packages/core/src/conformidade/`|alterado|
|`packages/core/src/ia/tasks/propor-ferramenta.ts`|alterado|
|`packages/core/src/ia/tasks/numeros.test.ts`|alterado|
|`packages/core/src/ia/__fixtures__/`|alterado|
|`packages/core/src/index.ts`|alterado|
|`tools/ia/amostras/avaliacao-1.json`|alterado (Arquiteto)|
|`tools/ia/amostras/README.md`|alterado (Arquiteto)|
|`tools/ia/amostras.ts`|alterado|
|`tools/ia/amostras.test.ts`|alterado|
|`packages/shared/src/assistente/conversa.ts`|alterado|
|`packages/shared/src/assistente/assistente.test.ts`|alterado|
|`apps/api/src/assistente/`|alterado|
|`apps/api/test/volta-da-f7.int.test.ts`|alterado|
|`apps/web/src/areas/professor/assistente/Conversa.tsx`|alterado|
|`apps/web/src/areas/professor/assistente/Conversa.test.tsx`|alterado|
|`apps/web/src/areas/professor/ferramentas/CartaoDeFerramenta.tsx`|alterado|
|`apps/web/src/areas/professor/ferramentas/ferramentas.ts`|alterado|
|`e2e/professor-conversa.spec.ts`|alterado|
|`docs/interface.md`|alterado|
|`docs/runbook.md`|alterado|
|`docs/roteiro-da-demonstracao.md`|alterado|
