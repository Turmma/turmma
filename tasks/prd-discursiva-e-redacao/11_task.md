# Tarefa 11.0 — Tela: escrever à mão, editar a rubrica e aplicar com as duas opções

**Funcionalidade:** discursiva-e-redacao · **Depende de:** 4.0
**Subagentes obrigatórios:** `conformidade-reviewer`, `privacy-guardian`, `frontend-reviewer`
**Porte:** grande

## Objetivo

A professora escreve à mão uma redação ou discursivas a partir de Criados, acrescenta discursivas a uma atividade gerada e edita
enunciado, habilidade, limite e rubrica no artefato até aplicar; ao aplicar, escolhe se o aluno lê a rubrica e se a correção é
cega. O que foi escrito à mão não leva o selo da IA.

## Contexto necessário

- `techspec.md` §3 (limites), §4 (as duas rotas da 2.0 e o `POST /v1/atividades-aplicadas`), §5.1, §5.2, §7b(d), §9 (o primeiro
  parágrafo e as linhas "Escrever à mão" e "Aplicar")
- `prd.md` RF1, RF2, RF3a, RF4, RF7
- `cenarios.md` §1 (RF4 "rubrica 5 × 6", §7b(d) "o artefato à mão sem `AgentSignature`"), §6 (Editor e Aplicar)
- `.claude/rules/50` (estados, 44 px, rótulo em todo campo, uma ação cheia por tela), `70` (4a)
- `docs/interface.md` §1.2 e §1.9 (o padrão das seções de tela), §6 ("Em toda tela")
- Código: `apps/web/src/areas/professor/artefatos/Artefato.tsx` (onde entra o `AgentSignature`), `TrocaDeHabilidade.tsx` (a
  edição dentro do artefato, com o porquê do desligado), `Criados.tsx`; `apps/web/src/areas/professor/atividades/AplicacaoDoArtefato.tsx`
  e os textos de aplicar em `aprovar.ts` (por volta da 224–234)

## Subtarefas

- [ ] 11.1 — "Escrever à mão" em Criados: redação, ou discursivas, com turma, disciplina e título; abre o artefato criado
- [ ] 11.2 — O editor no artefato: enunciado, habilidade (a lista da troca), limite, rubrica de 1 a 6 critérios com 2 a 6
  níveis (nome e descrição), erro por campo; aplicado ou adaptado, só leitura com a frase do porquê; o à mão sem `AgentSignature`
- [ ] 11.3 — Aplicar: "O aluno lê a rubrica antes de responder" e "Correção cega", ligados, só com discursiva; "No papel"
  desligado com o porquê quando há discursiva
- [ ] 11.4 — `docs/interface.md`: a seção nova "Discursiva e redação" (Parte A desta tela e do Aplicar; medidas, textos,
  44 px, `role="status"`, `fieldset` por critério); o roteiro da demonstração conferido contra
  `e2e/roteiro-da-demonstracao.spec.ts` no passo de aplicar
- [ ] 11.5 — Testes

## Arquivos previstos

| Arquivo | Novo ou alterado |
|---|---|
| `apps/web/src/areas/professor/artefatos/Criados.tsx` | alterado |
| `apps/web/src/areas/professor/artefatos/Artefato.tsx` | alterado |
| `apps/web/src/areas/professor/artefatos/EditorDeDiscursivas.tsx` | novo |
| `apps/web/src/areas/professor/artefatos/editor-de-discursivas.ts` | novo |
| `apps/web/src/areas/professor/artefatos/EditorDeDiscursivas.test.tsx` | novo |
| `apps/web/src/areas/professor/artefatos/api/artefatos.ts` | alterado |
| `apps/web/src/areas/professor/atividades/AplicacaoDoArtefato.tsx` | alterado |
| `apps/web/src/areas/professor/atividades/AplicacaoDoArtefato.test.tsx` | alterado |
| `apps/web/src/areas/professor/atividades/aprovar.ts` | alterado |
| `e2e/professor-discursiva-editor.spec.ts` | novo |
| `docs/interface.md` | alterado |
| `docs/roteiro-da-demonstracao.md` | alterado |

## Testes que provam a regra

| Cenário | Tipo | O que prova | O que distingue | Caso |
|---|---|---|---|---|
| rubrica 5 × 6 de "0" a "200" | unidade de tela | salva e mostra | | |
| nível sem nome; o 7º nível; o 7º critério | unidade de tela | erro no campo, sem chamar a API | o 6º entra | |
| contador do limite e do enunciado | unidade de tela | os tetos da §3 | | |
| artefato aplicado | unidade de tela | só leitura, a frase do porquê | o não aplicado edita | |
| `CONFLITO` no salvar (aplicado por outra aba) | unidade de tela | a frase, o editor relido | | |
| artefato à mão | unidade de tela | sem `AgentSignature` | o gerado com discursiva tem | |
| aplicar com discursiva | unidade de tela | os dois interruptores ligados, e o pedido os leva | sem discursiva, não aparecem | |
| "No papel" com discursiva | unidade de tela | desligado com o porquê | sem discursiva, "No papel" ligado | |
| estados de Criados e do artefato: carregando, erro, vazio, com dado | e2e | | o vazio só com a leitura terminada | |
| recomeço, um caso cada: (1) a segunda professora na mesma aba, sem reload; (2) a mesma entrada de novo (o mesmo endereço colado na aba); (3) a resposta atrasada da anterior, segurada com `page.route`; (4) a lista relida ou a falha com o diálogo aberto | e2e | nada da anterior; o foco e o aviso da tentativa anterior saem | | |
| 1366 × 768 sem a página rolar (`paginaNaoRola`) e 360 px sem rolar de lado | e2e | | | |
| vocabulário de nota (`VOCABULARIO_DE_NOTA`) | e2e | ausente da tela | | |

## Como testar

- Edição no artefato: `apps/web/src/areas/professor/artefatos/TrocaDeHabilidade.test.tsx` (o desligado com o porquê);
  `e2e/professor-artefato.spec.ts › os quatro estados…` (18) e `› recomeço: a professora seguinte entra pela tela…` (312).
- Aplicar: `e2e/professor-aplicacao.spec.ts › aplicar pede a escolha "é avaliativa?"…` (16).
- Peças: `paginaNaoRola` (`e2e/support/coordenacao.ts`), `VOCABULARIO_DE_NOTA` (`e2e/support/professor/scenario.ts`),
  `e2e/support/professor/criados.ts`.
- Comando: `npx vitest run apps/web/src/areas/professor/artefatos/EditorDeDiscursivas.test.tsx`;
  `node tools/ci/e2e.ts --manter-ambiente e2e/professor-discursiva-editor.spec.ts`.
- **Telas** (`professora`): Criados, `/criados` → "Escrever à mão"; o artefato, `/artefatos/:artefatoId` → o editor aberto, e
  aplicado (só leitura); Aplicar, no artefato → "Aplicar à turma", com discursiva. Mockup: nenhum.

## Autoconferência

As 13 perguntas do modelo (`.claude/skills/criar-tasks/task-template.md`), respondidas no plano antes de codar.

## Fora do escopo desta tarefa

A prova do aluno (12.0); Corrigir (13.0); Aprovar (14.0).

## Divergências resolvidas nesta tarefa

## Mutações

## Recomendações sem aplicar
