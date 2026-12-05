# Tarefa 14.0 — Tela Aprovar: "Faltam N", o diálogo com as contagens e "Rever correção"

**Funcionalidade:** discursiva-e-redacao · **Depende de:** 9.0, 13.0
**Subagentes obrigatórios:** `conformidade-reviewer`, `privacy-guardian`, `frontend-reviewer`
**Porte:** grande

## Objetivo

Em Aprovar, a professora vê quantas discursivas faltam junto do botão travado, confirma a aprovação num diálogo que mostra o que
vai para o registro da validação, e, depois de aprovado, revê a correção de um aluno com uma confirmação que diz o que acontece;
a entrega no feed e a fila do início dizem quantas discursivas esperam.

## Contexto necessário

- `techspec.md` §4 (`aprovar-lote`, `discursivasPendentes`), §5.6, §5.7, §7b(d), §9 (a linha "Aprovar" e o parágrafo "Textos que
  a mudança desmente")
- `prd.md` RF11, RF15, RF16, §6 (sem `Nota`)
- `cenarios.md` §1 (RF11 a fala e a fila; RF15 o diálogo, os seis itens e o erro; RF16 "Rever correção"; RF17 "a de Aprovar não
  mostra '0 de 0'"), §6 (Aprovar)
- `.claude/rules/50` (item 8: o botão desligado diz por quê), `70` (itens 1, 3; D56)
- `TODO.md`, o item do Tutor pausado em `aprovar.ts` ("Dono: a próxima tarefa que tocar `aprovar.ts`")
- Código: `apps/web/src/areas/professor/atividades/aprovar.ts` (`ContadorDosDestaques`, por volta da 143; `EFEITO_DE_ENCERRAR`;
  `AVISO_DA_PROVA_ABERTA`), `Aprovar.tsx`, `corrigir-de-novo.ts` (o "Corrigir de novo" da objetiva, que não muda de nome);
  `apps/web/src/areas/professor/artefatos/entregas.ts` (`falaDaEntrega`); `apps/web/src/areas/professor/inicio/fila-do-professor.ts`;
  `AtividadesDaTurma.tsx:146` ("Atividade é só objetiva")

## Subtarefas

- [ ] 14.1 — "Faltam N discursivas" junto do botão travado (o número vem da API); o diálogo de aprovar com turma, avaliação,
  corrigidas, em branco, se foi às cegas e quem corrigiu, lidos da rota; o erro "Não foi possível aprovar. Nada foi publicado.
  Tente de novo em instantes.", sem marcar aprovado antes da resposta
- [ ] 14.2 — "Rever correção" por aluno e questão, depois da aprovação: a confirmação diz o aluno (ou "Resposta 7"), a questão,
  que ele segue lendo a versão anterior e que o lote volta a esperar; só então chama `reabrir`; teclado e foco de volta ao botão
- [ ] 14.3 — O lote de `total = 0`: sem resumo de acerto, sem "0 de 0" e sem a assinatura da correção por IA; a parte discursiva
  com a assinatura do professor
- [ ] 14.4 — `falaDaEntrega` e `fila-do-professor.ts` dizem quantas discursivas esperam; os textos desmentidos (`EFEITO_DE_ENCERRAR`,
  o comentário de `AtividadesDaTurma.tsx`, o Tutor pausado do `TODO.md`), com a busca do texto antigo em `apps/web/src`, `e2e/` e
  `docs/`
- [ ] 14.5 — `docs/interface.md`, "Discursiva e redação" e §1.4: a Parte A de Aprovar; o roteiro da demonstração conferido contra
  `e2e/roteiro-da-demonstracao.spec.ts` no passo de aprovar
- [ ] 14.6 — Testes

## Arquivos previstos

| Arquivo | Novo ou alterado |
|---|---|
| `apps/web/src/areas/professor/atividades/Aprovar.tsx` | alterado |
| `apps/web/src/areas/professor/atividades/aprovar.ts` | alterado |
| `apps/web/src/areas/professor/atividades/Aprovar.test.tsx` | alterado |
| `apps/web/src/areas/professor/atividades/aprovar.test.ts` | alterado |
| `apps/web/src/areas/professor/atividades/ReverCorrecao.tsx` | novo |
| `apps/web/src/areas/professor/atividades/AtividadesDaTurma.tsx` | alterado |
| `apps/web/src/areas/professor/artefatos/entregas.ts` | alterado |
| `apps/web/src/areas/professor/artefatos/entregas.test.ts` | alterado |
| `apps/web/src/areas/professor/inicio/fila-do-professor.ts` | alterado |
| `apps/web/src/areas/professor/inicio/fila-do-professor.test.ts` | alterado |
| `e2e/professor-aprovar.spec.ts` | alterado |
| `docs/interface.md` | alterado |
| `docs/roteiro-da-demonstracao.md` | alterado |
| `TODO.md` | alterado |

## Testes que provam a regra

| Cenário | Tipo | O que prova | O que distingue | Caso |
|---|---|---|---|---|
| uma pendente; três | unidade de tela | "Falta 1 discursiva"; "Faltam 3 discursivas", junto do botão desligado (o texto fixado no `docs/interface.md`) | a conta vem da API, não do cliente | |
| o diálogo | unidade de tela e integração | os seis itens, iguais ao `apresentado` que o service grava | tirar um item deixa vermelho | |
| erro ao aprovar | unidade de tela | a frase; o lote segue pendente na tela | otimista deixa vermelho | |
| "Rever correção" | unidade de tela | a confirmação com os quatro itens antes de chamar `reabrir` | chamar direto deixa vermelho | |
| a confirmação | e2e | teclado; o foco volta ao botão | | |
| redação (`total = 0`) | unidade de tela | sem "0 de 0", sem resumo nem assinatura da IA | a mista mostra o resumo da objetiva | |
| `falaDaEntrega` e a fila do início | unidade | "N discursivas esperam" | a em branco não conta | |
| texto antigo | busca | `grep` em `apps/web/src`, `e2e/` e `docs/` | | |
| estados; 1366 × 768 (`paginaNaoRola`); 360 px; vocabulário de nota | e2e | | | |
| recomeço, um caso cada: (1) outra professora na mesma aba; (2) o mesmo `/aprovar/:id` colado de novo; (3) a aprovação atrasada (`page.route`) com o diálogo aberto; (4) a lista relida depois de "Rever correção" | e2e | nada da anterior; o diálogo fecha | | |

## Como testar

- `e2e/professor-aprovar.spec.ts › o botão de aprovar fica desligado até o último destaque…` (152) e `› rejeitar a correção exige
  justificativa…` (293); `apps/web/src/areas/professor/atividades/Aprovar.test.tsx › com dado…` (202).
- Peças: `e2e/support/professor/aprovar.ts`, `e2e/support/atividade-db.ts`, `VOCABULARIO_DE_NOTA`.
- Comando: `npx vitest run apps/web/src/areas/professor/`; `node tools/ci/e2e.ts --manter-ambiente e2e/professor-aprovar.spec.ts
  e2e/roteiro-da-demonstracao.spec.ts`.
- Armadilha (pergunta 2): o texto novo pode já existir em `e2e/`; rode os specs que o contam.
- **Telas** (`professora`): `/aprovar/:atividadeAplicadaId` com uma pendente, o diálogo aberto, aprovado com "Rever correção" e a
  confirmação, e a redação de `total = 0`. Mockup: nenhum.

## Autoconferência

As 13 perguntas do modelo (`.claude/skills/criar-tasks/task-template.md`), respondidas no plano antes de codar.

## Fora do escopo desta tarefa

Corrigir (13.0); o resultado do aluno (15.0).

## Divergências resolvidas nesta tarefa

## Mutações

## Recomendações sem aplicar
