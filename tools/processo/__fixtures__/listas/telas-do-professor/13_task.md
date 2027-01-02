# Tarefa 13.0 — "Convidar alunos" num diálogo

**Funcionalidade:** telas-do-professor · **Depende de:** 9.0, 12.0
**Subagentes obrigatórios:** `frontend-reviewer`, `privacy-guardian`
**Porte:** grande
<!-- test-engineer e revisor-geral são obrigatórios em toda tarefa, marcados ou não.
     O porte diz quanto a tarefa deve levar (criar-tasks, "Porte da tarefa"). -->

## Arquivos previstos

| Arquivo | Novo ou alterado |
|---|---|
| `apps/web/src/areas/professor/ConvidarAlunos.tsx`, `ConvidarAlunos.test.tsx` | novo |
| `apps/web/src/areas/professor/AcessoDaTurma.tsx`, `AlunosDaTurma.tsx`, `Turmas.tsx` | alterado (em `apps/web/src/areas/professor/`; a 9.0 e a 12.0 já passaram) |
| `apps/web/src/areas/professor/acesso-da-turma.test.ts` | alterado |
| `apps/web/src/componentes/Dialogo.tsx` | alterado (a variante `inteira`; "Gerar" e "Acesso vigente" continuam em 560 px, e a troca de largura não anima) |
| `e2e/acesso-da-turma.spec.ts` | alterado (os nove casos) |
