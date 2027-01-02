# Tarefa 8.0 — A política da D55 passa a morar em `conformidade/`, sem mudar resposta

**Funcionalidade:** chat-e-ferramentas-professor · **Depende de:** nenhuma
**Subagentes obrigatórios:** `conformidade-reviewer`, `llm-integrator`, `test-engineer`, `revisor-geral`, `tenancy-guardian`, `privacy-guardian`, `infra-guardian`
**Porte:** pequeno

## Arquivos previstos

|Arquivo|Novo ou alterado|
|---|---|
|`packages/core/src/conformidade/`|novo|
|`packages/core/src/ia/tasks/propor-ferramenta.ts`|alterado|
|`packages/core/src/ia/tasks/gerar-rubrica.ts`|alterado|
|`packages/core/src/ia/tasks/gerar-rubrica.test.ts`|alterado|
|`packages/core/src/ia/tasks/gerar-atividade-objetiva.ts`|alterado|
|`packages/core/src/ia/tasks/numeros.test.ts`|alterado|
|`packages/core/src/ia/golden.test.ts`|alterado|
|`packages/core/src/ia/llm-gateway.test.ts`|alterado|
|`packages/core/src/index.ts`|alterado|
|`tools/ia/`|alterado|
|`tools/guardas/discursiva-fora-da-ia.ts`|alterado|
|`tools/guardas/discursiva-fora-da-ia.test.ts`|alterado|
|`tools/guardas/amostras-da-d55.ts`|alterado|
|`tools/guardas/amostras-da-d55.test.ts`|alterado|
|`docs/arquitetura.md`|alterado|
|`tools/guardas/camadas.cjs`|alterado|
|`tools/guardas/camadas.test.ts`|alterado|
|`tools/guardas/__fixtures__/`|novo e alterado|
|`tools/guardas/catraca.test.ts`|alterado|
|`eslint-suppressions.json`|alterado|
