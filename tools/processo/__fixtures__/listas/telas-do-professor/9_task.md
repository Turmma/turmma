# Tarefa 9.0 — Turmas: os cartões e "Confirme sua turma"

**Funcionalidade:** telas-do-professor · **Depende de:** 2.0
**Subagentes obrigatórios:** `frontend-reviewer`, `privacy-guardian`
**Porte:** pequeno
<!-- test-engineer e revisor-geral são obrigatórios em toda tarefa, marcados ou não.
     O porte diz quanto a tarefa deve levar (criar-tasks, "Porte da tarefa"). -->

## Arquivos previstos

| Arquivo | Novo ou alterado |
|---|---|
| `apps/web/src/areas/professor/Turmas.tsx` | alterado |
| `apps/web/src/areas/professor/Turmas.test.tsx` | novo |
| `e2e/professor-turmas.spec.ts` | novo |
| `e2e/escola-e-vinculos.spec.ts` (`vínculos do professor`), `e2e/areas.spec.ts` (`W4: os estados de "Turmas"`) | alterado |

A 9.0 e a 5.0 não correm juntas: as duas editam `e2e/areas.spec.ts`.
