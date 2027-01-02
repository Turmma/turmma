# Tarefa 1.0 — O sino mostra à professora o que espera por ela

**Funcionalidade:** telas-do-professor · **Depende de:** nenhuma (a X1 pousada)
**Subagentes obrigatórios:** `frontend-reviewer`, `privacy-guardian`, `infra-guardian`, `tenancy-guardian`
**Porte:** grande
<!-- test-engineer e revisor-geral são obrigatórios em toda tarefa, marcados ou não.
     O porte diz quanto a tarefa deve levar (criar-tasks, "Porte da tarefa"). -->

## Arquivos previstos

<!-- Caminho de verdade, um por linha (`apps/web/src/…`): é o que diz com quem a tarefa corre em paralelo. -->
| Arquivo | Novo ou alterado |
|---|---|
| `apps/web/src/componentes/sino/` | novo: a peça (ou a da X2), a fila, o mapa, o sino do professor e os testes |
| `apps/web/src/componentes/CascaDaEscola.tsx`, `apps/web/src/areas/professor/Home.tsx` | alterado |
| `apps/web/src/api/pedidos.ts`, `apps/web/src/api/pedidos.test.ts` | alterado |
| `apps/web/src/areas/professor/entregas.ts`, `apps/web/src/areas/professor/entregas.test.ts` | alterado |
| `apps/web/src/galeria/secoes/sino.tsx`, `e2e/professor-sino.spec.ts`, `e2e/__fixtures__/professor/sino.ts` | novo |
