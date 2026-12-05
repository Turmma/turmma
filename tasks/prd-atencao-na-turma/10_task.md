# Tarefa 10.0 — A ficha do aluno, em `Sheet`, pelos dois caminhos

**Funcionalidade:** atencao-na-turma · **Depende de:** 6.0, 9.0
**Subagentes obrigatórios:** `frontend-reviewer`, `privacy-guardian`, `conformidade-reviewer`
**Porte:** grande

## Objetivo

O nome do aluno, nas duas seções de Alunos, abre a ficha dele num `Sheet`, com as quatro seções e de onde vem cada número.

## Contexto necessário

- `techspec.md` §9 ("Ficha do aluno", "Altura"), §4, §5 passo 5
- `prd.md` RF2, §7 (borda 2)
- `cenarios.md` §4 (as linhas da ficha e a troca de escola), §4b
- `.claude/rules/50` (item 7), `20` (itens 5, 9), `70` (item 7)
- `apps/web/src/components/ui/overlays/Sheet.tsx` (`aoFechar`, `focoDeReserva`); uso em `areas/aluno/contestacao/Contestar.tsx:48`
- `apps/web/src/components/SeletorDeEscola.tsx:70` e D87: a troca da escola ativa
- Da 6.0 (`conformidade-reviewer`), em `FichaDoAluno`: a contestação aparece como fato, sem texto que sugira consequência e
  sem parecer motivo de atenção

## Subtarefas

- [ ] 10.1 — `apps/web/src/areas/professor/turmas/api/ficha.ts`: `useFichaDoAluno(turmaId, alunoId)`, chave sob
  `DESEMPENHO_QUERY_KEY`, schema da 1.0
- [ ] 10.2 — `FichaDoAluno.tsx`: as quatro seções da §9 e os textos de `cenarios.md` §4 (Ficha); `truncada`, a linha do corte
- [ ] 10.3 — O nome vira botão "Abrir a ficha de <nome>" nas duas seções; o aluno aberto fica no estado da página, nunca
  no endereço
- [ ] 10.4 — Ao fechar, o foco volta ao nome; com ele fora da tela, ao título da seção. A escola trocada no seletor fecha a
  ficha
- [ ] 10.5 — `docs/interface.md` 1.7, a ficha
- [ ] 10.6 — Testes

## Arquivos previstos

| Arquivo | Novo ou alterado |
|---|---|
| `apps/web/src/areas/professor/turmas/api/ficha.ts` | novo |
| `apps/web/src/areas/professor/turmas/FichaDoAluno.tsx` | novo |
| `apps/web/src/areas/professor/turmas/FichaDoAluno.test.tsx` | novo |
| `apps/web/src/areas/professor/turmas/AlunosDaTurma.tsx` | alterado |
| `apps/web/src/areas/professor/turmas/AlunosDaTurma.test.tsx` | alterado |
| `apps/web/src/areas/professor/turmas/textos-da-atencao.ts` | alterado |
| `e2e/professor-turma-alunos.spec.ts` | alterado |
| `docs/interface.md` | alterado |

## Testes que provam a regra

| Cenário | Tipo | O que prova | O que distingue | Caso |
|---|---|---|---|---|
| aberta por "Precisam de atenção" e por "Por aluno" | componente | o mesmo `Sheet`; o endereço não muda | mata abrir por parâmetro de busca | |
| carregando | componente | "Carregando a ficha…" dentro do `Sheet` | | |
| com dado | componente | as quatro seções, a linha da origem, "Prova de frações, 12/11: 2 de 4" | | |
| entrega `enviou` com `enviadaEm: null` (papel) | componente | sem hora inventada | | |
| saiu da turma | componente | "Saiu da turma", sem número | | |
| sem correção aprovada | componente | o texto, e as entregas aparecem | mata "0 de 0" | |
| sem contestação | componente | "Nenhuma contestação" | | |
| erro | componente | dentro do `Sheet`, com "Tentar de novo"; a lista continua | | |
| fechar | componente | o foco volta ao nome; fora da tela, ao título | mata foco no `body` | |
| escola trocada com a ficha aberta (D87) | componente | a ficha fecha | | |
| recomeço: abrir outro aluno com a ficha do primeiro a caminho | componente | não mostra o primeiro | resposta segurada | |
| recomeço: a segunda professora na mesma aba | e2e | nada da ficha da primeira no cache | `professor-sino.spec.ts:251` | |
| recomeço: com a ficha aberta, a aprovação invalida a chave e a releitura falha | componente | o erro dentro do `Sheet`, sem os números velhos | | |
| recomeço: a mesma entrada de novo | — | não se aplica: a ficha não tem endereço nem token | | |
| vocabulário proibido com a ficha aberta | e2e | `VOCABULARIO_DE_NOTA`, sem ranking | | |
| sem média, colegas, Tutor | componente | nada disso | | |
| e2e pelos dois caminhos e com o transferido | e2e | API real, semente sintética | `chromebook` e `celular` | |
| 360 × 800 e 1366 × 768 | e2e | sem rolagem de lado; 44 px no nome e no fechar; só o painel rola | `boundingBox`, `scrollWidth` | |
| nada da ficha em `localStorage`, `sessionStorage` nem no endereço | e2e | regra 20 | | |
| acessibilidade | e2e | `seriousViolations` vazio com a ficha aberta | | |

## Como testar

- `Sheet`: `apps/web/src/components/ui/overlays/Sheet.test.tsx`.
- Componente: `AlunosDaTurma.test.tsx` (a rede falsa) e o caso de foco de `TurmaHoje.test.tsx` ("Ver quem").
- E2E: `e2e/professor-turma-alunos.spec.ts` › "a lista não fica na memória da aba…" (~156) e "360 px…" (~225).
- Comandos: `npx vitest run --project unidade apps/web/src/areas/professor/turmas/`;
  `node tools/ci/e2e.ts --manter-ambiente e2e/professor-turma-alunos.spec.ts`.
- Telas: `professora`, `/professor/turmas/:id?aba=alunos`, clique em "Abrir a ficha de <nome>" (o com motivo, e o
  transferido em "Por aluno").

## Autoconferência

As 13 perguntas do modelo (`.claude/skills/criar-tasks/task-template.md`), respondidas no plano antes de codar.

## Fora do escopo desta tarefa

Hoje (11.0).

## Divergências resolvidas nesta tarefa

## Mutações

## Recomendações sem aplicar
