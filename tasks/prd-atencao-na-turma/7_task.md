# Tarefa 7.0 — `GET /v1/turmas/:id/evolucao`: a evolução da turma, sem nome e com o piso de 3

**Funcionalidade:** atencao-na-turma · **Depende de:** 6.0
**Subagentes obrigatórios:** `privacy-guardian`, `tenancy-guardian`, `conformidade-reviewer`
**Porte:** grande

## Objetivo

Hoje ganha rota própria, sem id nem nome de aluno: o acerto por habilidade e a evolução atividade a atividade, sem contagem
de 1 ou 2 alunos nem acerto de menos de 3 corrigidos.

## Contexto necessário

- `techspec.md` §4, §5 (alcance, passos 1, 2, 6), §7
- `prd.md` RF3, RF4, RF5
- `cenarios.md` §1 (RF3, RF4), §2
- `revisao-spec.md`, rodadas 1 a 4: a soma só dos pontos com 3 ou mais; `alunosAbaixoDaMetade` sobre todos
- `.claude/rules/20` (itens 4 e 5), `10` (item 8)
- `apps/api/src/atividade/desempenho/desempenho.service.ts`: a soma dos alunos na turma agora e a linha `habilidade: null`
- `apps/api/src/atividade/atencao/` (3.0 a 6.0): os fatos, reaproveitados

## Subtarefas

- [ ] 7.1 — `evolucao.service.ts`: `alcanceDe(papel, 'atencao_na_turma', 'ler_evolucao')`; por habilidade e por atividade
  (§1), só dos alunos na turma agora
- [ ] 7.2 — O piso da §5 passo 6, palavra por palavra
- [ ] 7.3 — A linha `habilidade: null`: acertos com o piso, sem `alunosAbaixoDaMetade`, nunca somada a uma habilidade
- [ ] 7.4 — Tetos da §4, depois de somar; rota com `IdPipe` e `no-store`
- [ ] 7.5 — Testes

## Arquivos previstos

| Arquivo | Novo ou alterado |
|---|---|
| `apps/api/src/atividade/atencao/evolucao.service.ts` | novo |
| `apps/api/src/atividade/atencao/atencao.controller.ts` | alterado |
| `apps/api/src/atividade/atencao/evolucao.int.test.ts` | novo |
| `apps/api/src/atividade/atencao/atencao-isolamento.int.test.ts` | alterado |
| `apps/api/src/atividade/atividade.module.ts` | alterado |

## Testes que provam a regra

| Cenário | Tipo | O que prova | O que distingue | Caso |
|---|---|---|---|---|
| segunda chamada somada à original | integração | um ponto por atividade | mata ponto por aplicação | |
| pontos em ordem de data | integração | a ordem | atividades criadas fora da ordem de data (a mais nova primeiro) | |
| transferido; desativado | integração | fora da soma | com acerto aprovado na turma antiga | |
| o corpo não contém id nem nome de aluno da semente | integração | RF3 | busca no texto da resposta | |
| ponto com 2 corrigidos; com 3 | integração | `menos_de_3` sem acertos; os números | mata o piso só na tela | |
| habilidade com um ponto de 2 | integração | sem acertos, `alunosCorrigidos: 0` | | |
| dois pontos de 2 alunos diferentes | integração | idem | mata contar alunos de todos os pontos | |
| um ponto de 25 e um de 2 | integração | acertos, total e `alunosCorrigidos` do ponto de 25 | mata somar todos | |
| 2 abaixo da metade | integração | `'menos_de_3'` | mata número cru | |
| ponto de 25 e de 2, A e B abaixo somando os dois | integração | `'menos_de_3'` | mata contar só os pontos que somam | |
| 3 que cumprem, 1 na metade, 1 com 1 atividade | integração | `3` | mata outra regra | |
| triângulo (X: A e B; Y: B e C; Z: A e C) | integração | `alunosCorrigidos: 0`, sem acertos, `alunosAbaixoDaMetade: 3` | | |
| questões sem habilidade | integração | a linha `null`, sem `alunosAbaixoDaMetade` | mata somar a `null` a uma habilidade | |
| 201 atividades; a mais antiga com 3 ou mais, segunda de um aluno abaixo | integração | 200 mais recentes, `truncada`, números de antes do corte | mata cortar antes de somar; ficar com as antigas | |
| 61 habilidades fora da ordem do código | integração | as 60 primeiras por código, `truncada` | | |
| RF5: Física não vê Matemática | integração | nada | a das duas vê | |
| §2 turma da escola B | integração | `NAO_ENCONTRADO` igual | | |
| §2 vínculo da professora encerrado, `pendente`, `contestado` | integração | idem | | |
| §2 escola sem ano em curso | integração | idem | | |
| §2 `:id` malformado | integração | idem | | |
| §2 coordenação, aluno, rede | integração | idem | | |
| `no-store` | integração | o cabeçalho | | |

## Como testar

- Montagem: `semearLote` (`apps/api/test/atividade.fixture.ts`) dá os corrigidos sem passar pela prova.
- Ausência de nome: o `JSON.stringify` da resposta contra os nomes e ids semeados.
- Comando: `npx vitest run --project integracao apps/api/src/atividade/atencao/evolucao.int.test.ts`.
- Sem tela.

## Autoconferência

As 13 perguntas do modelo (`.claude/skills/criar-tasks/task-template.md`), respondidas no plano antes de codar.

## Fora do escopo desta tarefa

A tela de Hoje continua lendo `/desempenho` até a 11.0.

## Divergências resolvidas nesta tarefa

## Mutações

## Recomendações sem aplicar
