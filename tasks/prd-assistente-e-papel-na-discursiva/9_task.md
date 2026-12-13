# Tarefa 9.0 — Tela Ferramentas: o cartão Rubrica, "Discursivas" na Atividade e a página citada no Artefato

**Funcionalidade:** assistente-e-papel-na-discursiva · **Depende de:** 4.0
**Subagentes obrigatórios:** `frontend-reviewer`, `conformidade-reviewer`, `privacy-guardian`
**Porte:** grande

## Objetivo

O professor pede a rubrica pelo cartão novo em Ferramentas › Corrigir e escolhe 0 a 3 discursivas na Atividade; o artefato mostra o selo de IA, a página citada ou "Rubrica sem página do material", e o editor mantém a `citacao`.

## Contexto necessário

- `techspec.md` §3 (os campos do cartão), §9 (Ferramentas, Artefato), §11 (30.12)
- `prd.md` RF1, RF2, §7
- `cenarios.md` §6 (Ferramentas › Rubrica, Ferramentas › Atividade, Artefato; os textos desmentidos: o rótulo "Atividade"; os leitores de `citacao`)
- `.claude/rules/50` (tela), `docs/interface.md` (a seção "Discursiva e redação"); a 1366 × 768 sem a página rolar (`paginaNaoRola`, `e2e/support/coordenacao.ts`), 360 px sem rolagem lateral, alvos de 44 px, `VOCABULARIO_DE_NOTA` (`e2e/support/professor/scenario.ts`)
- Código: `apps/web/src/areas/professor/ferramentas/Ferramentas.tsx`, `Ferramenta.tsx`, `CartaoDeFerramenta.tsx`, `ferramentas.ts`; `apps/web/src/areas/professor/artefatos/Artefato.tsx`, `EditorDeDiscursivas.tsx`; `packages/shared/src/assistente/conversa.ts` (`NOME_DA_FERRAMENTA`)

## Subtarefas

- [ ] 9.1 — O cartão Rubrica: campos, avisos fixos, a recusa fixa em `role="alert"`, gerando e a falha, a suspensão, só a escola ativa (D87)
- [ ] 9.2 — "Discursivas" na Atividade, com o aviso do peso; o rótulo "Atividade" (`grep -rn "Atividade objetiva" apps/web/src e2e docs`, cada ocorrência trocada ou justificada)
- [ ] 9.3 — Artefato: o selo, a página citada, "Rubrica sem página do material"; o editor mantém a `citacao`
- [ ] 9.4 — `docs/interface.md` (Parte A de Ferramentas e Artefato); o roteiro da demonstração conferido contra `e2e/roteiro-da-demonstracao.spec.ts`
- [ ] 9.5 — Testes

## Arquivos previstos

| Arquivo | Novo ou alterado |
|---|---|
| `apps/web/src/areas/professor/ferramentas/` | alterado |
| `apps/web/src/areas/professor/artefatos/Artefato.tsx` | alterado |
| `apps/web/src/areas/professor/atividades/AtividadesDaTurma.tsx` | alterado |
| `apps/web/src/areas/professor/artefatos/Artefato.test.tsx` | alterado |
| `apps/web/src/areas/professor/artefatos/EditorDeDiscursivas.tsx` | alterado |
| `apps/web/src/areas/professor/artefatos/EditorDeDiscursivas.test.tsx` | alterado |
| `packages/shared/src/assistente/conversa.ts` | alterado |
| `e2e/professor-ferramentas.spec.ts` | alterado |
| `e2e/professor-artefato.spec.ts` | alterado |
| `e2e/roteiro-da-demonstracao.spec.ts` | alterado |
| `e2e/support/assistente.ts` | alterado |
| `docs/interface.md` | alterado |
| `docs/roteiro-da-demonstracao.md` | alterado |

## Testes que provam a regra

| Cenário | Tipo | O que prova | O que distingue | Caso |
|---|---|---|---|---|
| §6 Ferramentas › Rubrica | unidade de tela e e2e | campos, avisos com o texto exato, recusa em `role="alert"`, gênero exigido, gerando e falha, suspensa, D87 |  | |
| §6 Ferramentas › Atividade | unidade de tela | "Discursivas" de 0 a 3 e o aviso do peso |  | |
| §6 Artefato | unidade de tela | selo, página citada, "Rubrica sem página do material" |  | |
| o editor reenvia a `citacao` | unidade de tela | o `PUT` leva a `citacao` |  | |
| erros sem código cru | unidade de tela | `IA_SAIDA_INVALIDA`, `FUNCAO_SUSPENSA`, `LIMITE_EXCEDIDO` com `Retry-After` |  | |
| estados | unidade de tela | carregando, vazio (sem turma com disciplina), erro; o foco no alerta depois do `422` |  | |
| recomeço | e2e | segunda pessoa; a mesma entrada vinda da Conversa; o estado atrasado da execução anterior preso; recusa e correção: o alerta sai |  | |
| clique duplo em "Gerar" | unidade de tela | um `POST` com a mesma `chaveEnvio` |  | |
| 1366 × 768 e 360 px | e2e | `paginaNaoRola` com a rubrica 6 × 6; sem rolagem lateral; 44 px |  | |
| `VOCABULARIO_DE_NOTA` | unidade de tela | o rótulo "Atividade" e o selo | o aviso do cartão diz "não dá nota" por desenho: ali, o texto exato | |
| §6 o rótulo "Atividade" | unidade | `grep` vazio da frase antiga |  | |

## Como testar

- E2E: `e2e/professor-ferramentas.spec.ts › cada cartão abre o formulário da ferramenta dele…` (92), `› a função suspensa tem o selo no cartão…` (110), `› recomeço: a professora seguinte entra na mesma aba…` (153).
- Unidade: `apps/web/src/areas/professor/ferramentas/Ferramenta.test.tsx` e `Ferramentas.test.tsx`.
- Comando: `npx vitest run apps/web/src/areas/professor/ferramentas/ apps/web/src/areas/professor/artefatos/` e `node tools/ci/e2e.ts --manter-ambiente e2e/professor-ferramentas.spec.ts`.
- Armadilha (retro da F6c, causa 3): a ausência só depois da resposta que poderia trazê-la; e o texto "Atividade objetiva" em `toHaveCount` de outros specs.
- **Telas** (`professora`): `/professor/ferramentas`, `text=Rubrica` (o formulário, a recusa, gerando); `text=Atividade` (o campo Discursivas); o artefato gerado, com e sem página. Mockup: nenhum.

## Autoconferência

As 13 perguntas do `task-template.md`, respondidas no plano.

## Fora do escopo desta tarefa

A proposta na Conversa (10.0).

## Divergências resolvidas nesta tarefa

Por quem implementa.

## Mutações

Por quem implementa.

## Recomendações sem aplicar

Por quem implementa.
