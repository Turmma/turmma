# Tarefa 5.0 — Criados: o que a professora já gerou, por turma, com filtros

**Funcionalidade:** telas-do-professor · **Depende de:** 3.0
**Subagentes obrigatórios:** `frontend-reviewer`, `tenancy-guardian`
**Porte:** grande
<!-- test-engineer e revisor-geral são obrigatórios em toda tarefa, marcados ou não.
     O porte diz quanto a tarefa deve levar (criar-tasks, "Porte da tarefa"). -->

## Arquivos previstos

| Arquivo | Novo ou alterado |
|---|---|
| `apps/web/src/areas/professor/Criados.tsx`, `criados.ts`, `criados.test.ts`, `Criados.test.tsx` | novo |
| `apps/web/src/areas/professor/rotas.tsx`, `Ferramentas.tsx`, `apps/web/src/caminhos.ts` | alterado |
| `apps/web/src/api/artefatos.ts`, `apps/web/src/areas/navegacao.ts`, `apps/web/src/areas/navegacao.test.ts` | alterado |
| `apps/web/src/componentes/itens-da-lateral.tsx` | alterado (o ícone de Criados) |
| `e2e/professor-criados.spec.ts` | novo |
| `e2e/__fixtures__/professor/criados.ts`, `e2e/professor-ferramentas.spec.ts`, `e2e/areas.spec.ts` | alterado (`ITENS_DO_PROFESSOR`; `/professor/criados` entra nos laços de papel errado) |
