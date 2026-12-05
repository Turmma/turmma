# Tarefa 15.0 — O resultado da discursiva para o aluno, e o caminho de ponta a ponta

**Funcionalidade:** discursiva-e-redacao · **Depende de:** 8.0, 14.0
**Subagentes obrigatórios:** `privacy-guardian`, `conformidade-reviewer`, `frontend-reviewer`
**Porte:** grande

## Objetivo

Com o lote aprovado, o aluno lê o próprio texto, a rubrica com o nível marcado em cada critério e a devolutiva assinada pelo
professor, sem total; a redação não mostra resumo de acerto nem assinatura da IA; e o caminho inteiro, da redação escrita à mão
à devolutiva lida, passa em e2e.

## Contexto necessário

- `techspec.md` §4 (`meu-diagnostico`), §7b(d), §9 (a linha "Resultado do aluno")
- `prd.md` RF17, §2
- `cenarios.md` §1 (RF17 as linhas de tela, "Como estou indo" e o e2e de ponta a ponta), §6 (Resultado)
- `.claude/rules/50`, `70` (itens 1, 4a: a parte do professor não leva selo de IA), `20` (item 4)
- `docs/interface.md`, "Discursiva e redação" e §2 (área do aluno)
- Código: `apps/web/src/areas/aluno/Atividade.tsx` (o diagnóstico com o `AgentSignature`) e `atividade.ts`;
  `ComoEstouIndo.tsx` e `como-estou-indo.ts`; o contrato de `meu-diagnostico` da 2.0, preenchido pela 8.0

## Subtarefas

- [ ] 15.1 — O resultado: cada discursiva com o texto, a rubrica com o nível marcado (os outros visíveis, na ordem escrita), a
  devolutiva e "Corrigida por <nome>"; em branco, "Você não respondeu esta questão.", sem rubrica vazia, com a devolutiva se
  houver; sem soma, total ou percentual
- [ ] 15.2 — Na mista, a parte discursiva fora do bloco assinado pela IA; na redação (`total = 0`), sem resumo, sem "0 de 0" e
  sem a assinatura da correção por IA; "Como estou indo" sem o lote de `total = 0`
- [ ] 15.3 — `docs/interface.md`, "Discursiva e redação": a Parte A do resultado, com a regra da medida (a 1366 × 768 a
  página não rola, o resultado rola por dentro; `techspec.md` §9 e regra 50)
- [ ] 15.4 — `e2e/professor-discursiva.spec.ts`: a professora escreve a redação à mão, aplica, o aluno escreve, a professora
  encerra, corrige às cegas e aprova; o aluno lê a devolutiva
- [ ] 15.5 — Testes

## Arquivos previstos

| Arquivo | Novo ou alterado |
|---|---|
| `apps/web/src/areas/aluno/Atividade.tsx` | alterado |
| `apps/web/src/areas/aluno/atividade.ts` | alterado |
| `apps/web/src/areas/aluno/ResultadoDaDiscursiva.tsx` | novo |
| `apps/web/src/areas/aluno/ResultadoDaDiscursiva.test.tsx` | novo |
| `apps/web/src/areas/aluno/Atividade.test.tsx` | alterado |
| `apps/web/src/areas/aluno/ComoEstouIndo.tsx` | alterado |
| `apps/web/src/areas/aluno/como-estou-indo.ts` | alterado |
| `apps/web/src/areas/aluno/como-estou-indo.test.ts` | alterado |
| `e2e/professor-discursiva.spec.ts` | novo |
| `docs/interface.md` | alterado |

## Testes que provam a regra

| Cenário | Tipo | O que prova | O que distingue | Caso |
|---|---|---|---|---|
| resultado aprovado | unidade de tela | texto, nível marcado, devolutiva, quem corrigiu | o nível de outro critério não marcado | |
| nenhum total | unidade de tela | sem soma, "de 1000", percentual, nota (`VOCABULARIO_DE_NOTA`) | rubrica de "0" a "200" com cinco critérios | |
| em branco | unidade de tela | a frase, sem rubrica; a devolutiva se houver | | |
| mista | unidade de tela | a discursiva fora do bloco do `AgentSignature`, com a assinatura do professor | renderizar dentro deixa vermelho | |
| redação (`total = 0`) | unidade de tela | sem "0 de 0", resumo nem assinatura da IA | | |
| "Como estou indo" | unidade | sem o lote de `total = 0` | o lote da mista entra | |
| professor que saiu | unidade de tela | sem nome, a frase do contrato | | |
| ponta a ponta | e2e | da redação à mão à devolutiva lida, com a cega | o nome não aparece antes da última corrigida | |
| estados: carregando, erro, sem resultado ainda (o vazio) | e2e | | | |
| 1366 × 768: a página não rola (`paginaNaoRola`), o resultado rola por dentro | e2e | redação de 5.000 e rubrica 5 × 6 | | |
| 360 px sem rolar de lado | e2e | | | |
| recomeço, um caso cada: (1) outro aluno na mesma aba, o diagnóstico do anterior no cache; (2) o mesmo endereço da atividade de novo; (3) a leitura atrasada da atividade anterior (`page.route`); (4) a falha da leitura e o "Tentar de novo" | e2e | nada do anterior | | |

## Como testar

- Resultado: `apps/web/src/areas/aluno/atividade.test.ts › com o lote pendente, rejeitado ou ainda não corrigido…` (86) e
  `› o diagnóstico que ficou no cache não aparece…` (92); `e2e/aluno-prova.spec.ts › o diagnóstico da prova embaralhada…` (244).
- Ponta a ponta: `e2e/professor-aplicacao.spec.ts › aplicar pede a escolha…` (16) e `e2e/roteiro-da-demonstracao.spec.ts` (110),
  com a aluna e a professora em duas páginas.
- Peças: `e2e/support/aluno.ts` (`diagnosticoDa`, `QUEM_APROVA`), `e2e/support/aluno-api.ts` (`entrarComoAlunoPelaApi`),
  `e2e/support/atividade-db.ts` (`ProfessoraApiClient`).
- Comando: `npx vitest run apps/web/src/areas/aluno/`; `node tools/ci/e2e.ts --manter-ambiente e2e/professor-discursiva.spec.ts`.
- **Telas** (`aluno`): `/atividades/:atividadeAplicadaId` com a redação aprovada, a mista aprovada e a em branco; "Como estou
  indo". Mockup: nenhum.

## Autoconferência

As 13 perguntas do modelo (`.claude/skills/criar-tasks/task-template.md`), respondidas no plano antes de codar.

## Fora do escopo desta tarefa

O contrato e a leitura de `meu-diagnostico` (8.0); o Tutor e a governança (10.0).

## Divergências resolvidas nesta tarefa

## Mutações

## Recomendações sem aplicar
