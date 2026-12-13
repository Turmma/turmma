# Tarefa 12.0 — Tela nova "Lançar as discursivas", aberta da Prova no papel e do "Faltam N" do Aprovar

**Funcionalidade:** assistente-e-papel-na-discursiva · **Depende de:** 8.0, 11.0
**Subagentes obrigatórios:** `frontend-reviewer`, `conformidade-reviewer`, `privacy-guardian`
**Porte:** grande

## Objetivo

O professor lança, aluno por aluno, o nível de cada critério e a devolutiva das discursivas do papel, e o Aprovar leva a ela pelo "Faltam N discursivas" e mostra `corrigidas`, `emBranco` e "sem correção cega" antes de confirmar.

## Contexto necessário

- `techspec.md` §4 (o `GET` e o `PUT` do lançamento), §9 (Prova no papel, Aprovar)
- `prd.md` RF5, §7
- `cenarios.md` §6 (Lançar as discursivas, Aprovar; os erros: `CONFLITO`, `NIVEL_INVALIDO`, `FUNCAO_SUSPENSA`; "De onde vem cada tela")
- `.claude/rules/50` (tela), `docs/interface.md` (a seção "Discursiva e redação"); a 1366 × 768 sem a página rolar (`paginaNaoRola`, `e2e/support/coordenacao.ts`), 360 px sem rolagem lateral, alvos de 44 px, `VOCABULARIO_DE_NOTA` (`e2e/support/professor/scenario.ts`)
- Código: `apps/web/src/areas/professor/atividades/Corrigir.tsx` (a tela de trabalho da F6c, o modelo), `Aprovar.tsx`, `aprovar.ts`; `apps/web/src/paths.ts`, `apps/web/src/areas/professor/routes.tsx`
- Da 6.0: na prova sem objetiva o lote não traz `origem` de nenhum aluno (não há resposta gravada). `aprovar.ts` reconhece o lote do papel pela `origem`, então o resumo do papel da 12.3 não pode depender dela

## Subtarefas

- [ ] 12.1 — A rota nova e a tela: `fieldset` por critério, "Em branco", a devolutiva com o teto, "Salvar e ir para o próximo aluno", o último aluno e o lote vazio
- [ ] 12.2 — O erro do salvar no item; carregando e falha do `GET`
- [ ] 12.3 — Aprovar: "Faltam N discursivas" leva à tela; o resumo do papel
- [ ] 12.4 — `docs/interface.md`; o roteiro da demonstração conferido contra `e2e/roteiro-da-demonstracao.spec.ts`
- [ ] 12.5 — Testes

## Arquivos previstos

| Arquivo | Novo ou alterado |
|---|---|
| `apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.tsx` | novo |
| `apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.test.tsx` | novo |
| `apps/web/src/areas/professor/prova-no-papel/lancar-discursivas.ts` | novo |
| `apps/web/src/areas/professor/atividades/Aprovar.tsx` | alterado |
| `apps/web/src/areas/professor/atividades/aprovar.ts` | alterado |
| `apps/web/src/areas/professor/atividades/Aprovar.test.tsx` | alterado |
| `apps/web/src/paths.ts` | alterado |
| `apps/web/src/areas/professor/routes.tsx` | alterado |
| `e2e/professor-lancar-discursivas.spec.ts` | novo |
| `e2e/professor-aprovar.spec.ts` | alterado |
| `e2e/roteiro-da-demonstracao.spec.ts` | alterado |
| `docs/interface.md` | alterado |

## Testes que provam a regra

| Cenário | Tipo | O que prova | O que distingue | Caso |
|---|---|---|---|---|
| §6 Lançar as discursivas | unidade de tela e e2e | os itens da linha do §6 |  | |
| erros | unidade de tela | o texto do `CONFLITO`, do `NIVEL_INVALIDO` e do `FUNCAO_SUSPENSA` |  | |
| reabrir na tela | unidade de tela | o lançamento depois da aprovação |  | |
| homônimos | unidade de tela | os dois distinguidos; "Salvar" vai ao id certo |  | |
| recomeço | e2e | o `GET` do aluno anterior, preso e solto, não preenche o seguinte; os níveis não sobram; mesmo link; falha e próximo aluno |  | |
| clique duplo em "Salvar" | unidade de tela | um `PUT` |  | |
| foco | unidade de tela | no próximo aluno depois de salvar |  | |
| §6 Aprovar | unidade de tela | o resumo e o "Faltam N" que leva à tela |  | |
| 1366 × 768, 360 px, 44 px, `VOCABULARIO_DE_NOTA` | e2e | `paginaNaoRola` com 6 × 6; 44 px nas opções de nível |  | |

## Como testar

- E2E: `e2e/professor-corrigir.spec.ts › carregando, erro, o vazio só com a leitura terminada…` (113), `› a redação de 5.000 caracteres com a rubrica 5 × 6 cabe…` (179), `› os alvos de toque têm 44 px…` (192).
- Unidade: `apps/web/src/areas/professor/atividades/Corrigir.test.tsx`; o pedido preso com `rede.segurar()` (`Aprovar.test.tsx`).
- Comando: `npx vitest run apps/web/src/areas/professor/prova-no-papel/LancarDiscursivas.test.tsx` e `node tools/ci/e2e.ts --manter-ambiente e2e/professor-lancar-discursivas.spec.ts`.
- **Telas** (`professora`): a nova, pela "Prova no papel" encerrada (`text=Lançar as discursivas`) e pelo Aprovar (`text=Faltam`); o diálogo de aprovar com o resumo. Mockup: nenhum.

## Autoconferência

As 13 perguntas do `task-template.md`, respondidas no plano.

## Fora do escopo desta tarefa

O resultado do aluno (13.0).

## Divergências resolvidas nesta tarefa

Por quem implementa.

## Mutações

Por quem implementa.

## Recomendações sem aplicar

Por quem implementa.
