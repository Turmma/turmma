# Tarefas — [nome da funcionalidade]

**PRD:** `prd.md` · **Tech Spec:** `techspec.md`
**Migrations reservadas:** nenhuma
<!-- A faixa que a spec pode usar (`0083 a 0085`), ou `nenhuma`. Se o `lista.ts` acusa o fim estreito e a lista não se
     redesenha, acrescente a linha própria `**Fim estreito:** <arquivo e por que não se divide>`. -->
<!-- Quantas estão concluídas não se escreve aqui: `node tools/processo/estado.ts` conta pela lista. -->

## Lista

- [ ] **1.0 — [título da tarefa]**
  - [ ] 1.1 [subtarefa]
  - [ ] 1.2 [subtarefa]
  - [ ] 1.3 Testes: [o que os testes provam]

- [ ] **2.0 — [título da tarefa]**
  - [ ] 2.1 ...
  - [ ] 2.2 Testes: ...

## Dependências e paralelismo

| Tarefa | Depende de | Pode correr em paralelo com |
|---|---|---|
| 1.0 | — | — |
| 2.0 | 1.0 | 3.0 |

<!-- Os subagentes obrigatórios ficam só no cabeçalho de cada `N_task.md` (`**Subagentes obrigatórios:**`), que é o que o
     hook e a Mesa leem. Na F6b, a cópia aqui saiu errada em quatro linhas e ninguém viu em 19 tarefas (M1 da validação). -->

## Critério de pronto da funcionalidade

O que precisa ser verdade para considerar a funcionalidade inteira concluída. Copie do
`ROADMAP.md` e detalhe.

Spec que muda tela que o `docs/roteiro-da-demonstracao.md` percorre: o roteiro conferido passo a passo contra
`e2e/roteiro-da-demonstracao.spec.ts`, na tarefa que muda a tela (na X4 e na X2, ficou para a validação).
