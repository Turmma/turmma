# Tarefa 2.0 — A lateral do professor fica com Início, Turmas e Ferramentas, e "Seu time" sai dela

**Funcionalidade:** telas-do-professor · **Depende de:** 1.0
**Subagentes obrigatórios:** `frontend-reviewer`, `conformidade-reviewer`
**Porte:** grande
<!-- test-engineer e revisor-geral são obrigatórios em toda tarefa, marcados ou não.
     O porte diz quanto a tarefa deve levar (criar-tasks, "Porte da tarefa"). -->

## Arquivos previstos

<!-- Caminho de verdade, um por linha (`apps/web/src/…`): é o que diz com quem a tarefa corre em paralelo. -->
| Arquivo | Novo ou alterado |
|---|---|
| `apps/web/src/areas/navegacao.ts`, `apps/web/src/areas/navegacao.test.ts` | alterado |
| `apps/web/src/componentes/itens-da-lateral.tsx`, `apps/web/src/componentes/CascaDaEscola.tsx` | alterado |
| `apps/web/src/componentes/sino/SinoDoProfessor.tsx`, `apps/web/src/componentes/sino/SinoDoProfessor.test.tsx` | alterado |
| `apps/web/src/areas/professor/Time.tsx`, `apps/web/src/areas/professor/Tutor.tsx`, `apps/web/src/areas/professor/ResultadoDaFerramenta.tsx`, `apps/web/src/areas/professor/Home.tsx`, `apps/web/src/areas/professor/Aprovar.tsx` | alterado (texto) |
| `e2e/professor-assistente.spec.ts`, `e2e/professor-turma.spec.ts` | removido |
| `e2e/professor-lugares.spec.ts` e os outros nove specs da 2.5 | novo |
| `e2e/__fixtures__/professor/` | novo |
| `e2e/areas.spec.ts`, `e2e/casca.spec.ts`, `e2e/a2-assistente.spec.ts`, `e2e/a3-a4-professor.spec.ts`, `e2e/troca-de-escola.spec.ts`, `e2e/roteiro-da-demonstracao.spec.ts`, `docs/interface.md` | alterado |
