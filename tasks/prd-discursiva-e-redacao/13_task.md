# Tarefa 13.0 — Tela Corrigir: questão por questão, às cegas

**Funcionalidade:** discursiva-e-redacao · **Depende de:** 7.0, 12.0
**Subagentes obrigatórios:** `privacy-guardian`, `conformidade-reviewer`, `frontend-reviewer`
**Porte:** grande

## Objetivo

A partir de Aprovar, a professora corrige uma questão discursiva por vez: abre na primeira resposta pendente, lê "Resposta 7"
(sem nome, na cega) e o texto, marca um nível por critério, escreve a devolutiva e vai à próxima, numa tela de trabalho que cabe
a 1366 × 768 sem a página rolar.

## Contexto necessário

- `techspec.md` §4 (as duas rotas do professor: `ordem`, `revelada`, `aluno`), §5.5, §9 (a linha "Corrigir" e o primeiro
  parágrafo)
- `prd.md` RF12, RF13, RF14
- `cenarios.md` §1 (RF12 "Com 3 corrigidas, a tela abre na 4ª"), §6 (Corrigir e a medida da tela de trabalho)
- `revisao-spec.md`, rodada 1 (frontend: estados e textos de erro; alvos de toque e anúncios) e rodada 2 (44 px; D87)
- `.claude/rules/50`, `20` (item 4: a tela não guarda o nome na cega), `70` (2a)
- `docs/interface.md`, a seção "Discursiva e redação" (da 11.0) e §1.4 (Aprovar nota)
- Código: `apps/web/src/areas/professor/atividades/Aprovar.tsx` (de onde se chega; a casca da tela de trabalho e o "Tentar de
  novo"); `apps/web/src/paths.ts` (`PROFESSOR_ROUTES.aprovar`, o modelo da rota nova)

## Subtarefas

- [ ] 13.1 — Rota nova (`PROFESSOR_ROUTES`, por exemplo `/corrigir/:atividadeAplicadaId/:numero`) e o acesso a partir de Aprovar,
  por questão
- [ ] 13.2 — A tela: "Resposta 7", "7 de 32", em branco ("sem resposta", sem rubrica para marcar), a rubrica com rádios num
  `fieldset` por critério, a devolutiva com contador, "Salvar e ir para a próxima" preso embaixo (44 px); abre na primeira
  pendente; devolutiva vazia com nível avisa, sem travar; revelado, com o nome
- [ ] 13.3 — A 1366 × 768 a página não rola, o texto e a rubrica rolam por dentro; a 360 px, só rolagem vertical
- [ ] 13.4 — Estados: carregando, vazio ("Nenhuma resposta nesta questão"), erro ("pode ter gravado", com o texto mantido), com
  dado; a troca de escola (D87) sai da tela
- [ ] 13.5 — `docs/interface.md`, "Discursiva e redação": a Parte A de Corrigir
- [ ] 13.6 — Testes

## Arquivos previstos

| Arquivo | Novo ou alterado |
|---|---|
| `apps/web/src/paths.ts` | alterado |
| `apps/web/src/areas/professor/routes.tsx` | alterado |
| `apps/web/src/areas/professor/atividades/Corrigir.tsx` | novo |
| `apps/web/src/areas/professor/atividades/corrigir.ts` | novo |
| `apps/web/src/areas/professor/atividades/Corrigir.test.tsx` | novo |
| `apps/web/src/areas/professor/atividades/corrigir.test.ts` | novo |
| `apps/web/src/areas/professor/atividades/api/discursivas.ts` | novo |
| `apps/web/src/areas/professor/atividades/Aprovar.tsx` | alterado |
| `e2e/professor-corrigir.spec.ts` | novo |
| `docs/interface.md` | alterado |

## Testes que provam a regra

| Cenário | Tipo | O que prova | O que distingue | Caso |
|---|---|---|---|---|
| 3 corrigidas | unidade de tela | abre na 4ª | abrir sempre na 1ª deixa vermelho | |
| devolutiva vazia com nível | unidade de tela | o aviso, e salva | | |
| em branco | unidade de tela | sem rádios, devolutiva aceita | | |
| cega | unidade de tela | "Resposta 7", nenhum nome na árvore | revelada traz o nome | |
| "Salvar e ir para a próxima" | unidade de tela | salva e mostra a seguinte; o foco vai ao começo dela | | |
| erro ao salvar | unidade de tela | "pode ter gravado", o texto da devolutiva fica | | |
| estados: carregando, vazio ("Nenhuma resposta nesta questão"), erro, com dado | e2e | o vazio só com a leitura terminada e sem erro | | |
| redação de 5.000 e rubrica 5 × 6, 1366 × 768 | e2e | `scrollHeight <= innerHeight`, o botão visível | tirar o `overflow` do miolo deixa vermelho | |
| a mesma, 360 px (`celular`) | e2e | `scrollWidth <= 360` | | |
| 44 px no botão e nos rádios | e2e | | | |
| recomeço, um caso cada: (1) outra professora na mesma aba; (2) o mesmo endereço da questão colado de novo; (3) o salvar atrasado (`page.route`) depois de ir à próxima; (4) a lista relida com a resposta aberta | e2e | a resposta anterior não volta; o foco não fica no que sumiu | | |
| a troca de escola (D87) | e2e | sai da tela | | |
| vocabulário de nota | e2e | ausente | | |

## Como testar

- Tela de trabalho: `e2e/professor-aprovar.spec.ts › carregando, erro e a correção que não existe…` (27) e a medida de
  `soOPainelDaAbaRola` (`e2e/support/professor/scenario.ts:112`); `paginaNaoRola` (`e2e/support/coordenacao.ts`).
- Estados e erro: `apps/web/src/areas/professor/atividades/Aprovar.test.tsx › erro 500: depois da nova tentativa automática…`
  (161).
- Peças: `e2e/support/professor/aprovar.ts` (`abrirODestaque`), `e2e/support/atividade-db.ts` (`criarAtividadeNoBanco`,
  `encerrarNoBanco`), `ProfessoraApiClient`.
- Comando: `npx vitest run apps/web/src/areas/professor/atividades/Corrigir.test.tsx`;
  `node tools/ci/e2e.ts --manter-ambiente e2e/professor-corrigir.spec.ts`.
- **Telas** (`professora`): Corrigir, a partir de `/aprovar/:atividadeAplicadaId` → "Corrigir" na questão 4; estados cega, em
  branco, revelada, vazio e erro. Mockup: nenhum.

## Autoconferência

As 13 perguntas do modelo (`.claude/skills/criar-tasks/task-template.md`), respondidas no plano antes de codar.

## Fora do escopo desta tarefa

"Faltam N", o diálogo e "Rever correção" (14.0).

## Divergências resolvidas nesta tarefa

## Mutações

## Recomendações sem aplicar
