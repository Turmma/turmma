# Tarefa 3.0 — `GET /v1/turmas/:id/atencao`: quem precisa de atenção, com o motivo

**Funcionalidade:** atencao-na-turma · **Depende de:** 1.0, 2.0
**Subagentes obrigatórios:** `tenancy-guardian`, `privacy-guardian`, `conformidade-reviewer`
**Porte:** grande

## Objetivo

A professora lê, pela API, quem cumpre a D88 nas disciplinas dela, em ordem de nome, com os motivos.

## Contexto necessário

- `techspec.md` §1, §4, §5 (alcance, passos 1 a 4), §6, §7, §7b
- `prd.md` RF1, RF5, §6 e §7 (bordas 1, 2, 4 e 5)
- `cenarios.md` §1 (RF1, RF5) e §2
- `.claude/rules/10`, `20`, `70` (itens 2 e 7), `80` (item 8)
- `apps/api/src/atividade/desempenho/desempenho.repository.ts`: `disciplinasDaProfessora` (o alcance, reaproveitado) e
  `acertosPorAlunoEHabilidade` (o fato (a))
- `envioDaTentativa` (2.0), **não** `quemEnviou`

## Subtarefas

- [ ] 3.1 — `atencao.repository.ts`: os fatos (d), (b), (a), (c) da §5.1, nessa ordem; toda consulta e todo `join` com
  `requireEscolaId()` e `requireAnoEmCurso()`
- [ ] 3.2 — `atencao.service.ts`: `alcanceDe(papel, 'atencao_na_turma', 'ler')`; alcance primeiro (lista vazia →
  `NAO_ENCONTRADO`); transação `repeatable read, read only`; `abaixoDaMetade`, `atividadesDevidas` e a entrega por
  `envioDaTentativa` **com limite `null`** (o limite efetivo é a 4.0); só vínculo `confirmado` e usuário ativo
- [ ] 3.3 — `atencao.controller.ts` com `IdPipe` e `no-store`; teto de 200 cortado depois dos motivos, com `truncada`;
  registro em `atividade.module.ts`
- [ ] 3.4 — Testes

## Arquivos previstos

| Arquivo | Novo ou alterado |
|---|---|
| `apps/api/src/atividade/atencao/atencao.repository.ts` | novo |
| `apps/api/src/atividade/atencao/atencao.service.ts` | novo |
| `apps/api/src/atividade/atencao/atencao.controller.ts` | novo |
| `apps/api/src/atividade/atencao/atencao.int.test.ts` | novo |
| `apps/api/src/atividade/atencao/atencao-isolamento.int.test.ts` | novo |
| `apps/api/src/atividade/atividade.module.ts` | alterado |

## Testes que provam a regra

Linhas de `cenarios.md` §1 e §2, com a mutação de lá.

| Cenário | Tipo | O que prova | O que distingue | Caso |
|---|---|---|---|---|
| dois lotes aprovados em EF07MA01 | integração | motivo (1, 4, 2 atividades) | colega com 3 de 4 fora | |
| um lote aprovado e um pendente | integração | só `aprovada` conta | 0 de 4 no pendente | |
| encerrada sem tentativa | integração | `nao_enviou`, título, `encerradaEm` | | |
| encerrada com o aluno no tempo | integração | sem `nao_enviou` | correção ativa e suspensa | |
| segunda chamada aberta, no tempo | integração | segue `nao_enviou` | limite base adiante (com `null` nada muda) | |
| idem, enviada pelo aluno | integração | sai | | |
| papel: folha lançada; não lançada | integração | entrega; `nao_enviou` | | |
| borda 1: convocado e não convocado | integração | os dois seguem | | |
| só a adaptada enviada | integração | sem motivo | | |
| adaptada aberta | integração | ninguém tem motivo | | |
| chegou depois; mesmo instante | integração | borda 4 | `>=` | |
| saiu e voltou à turma | integração | vale o `decidido_em` atual | atividade aplicada entre o primeiro vínculo e a volta, não devida | |
| homônimos | integração | ordem pelos ids ordenados | | |
| transferido; desativado | integração | fora | o transferido tem motivo na turma antiga | |
| sinal `travou` e saídas da aba | integração | fora | aluno acima da metade | |
| 201 alunos | integração | 200 e `truncada` | | |
| recorrigido pendente | integração | vale o aprovado anterior | depois, o novo | |
| RF5, professora só de Física | integração | nada de Matemática | um caso por fato; a das duas vê os quatro | |
| `no-store` | integração | o cabeçalho | | |
| §2 turma da escola B pelo token da A | integração | `NAO_ENCONTRADO` igual ao inexistente | | |
| §2 vínculo da professora encerrado nesta, aberto em outra | integração | idem | | |
| §2 vínculo `pendente`; `contestado` | integração | idem | | |
| §2 escola sem ano em curso | integração | idem | | |
| §2 `:id` malformado | integração | idem | | |
| §2 repository com escola ou ano trocados | integração | nada, método a método | | |
| §2 coordenação, aluno, rede | integração | `NAO_ENCONTRADO` | | |
| o repository não lê `sinal_tutor`, `mensagem_tutor`, `saida_da_aba` | leitura | §5.1 | | |

## Como testar

- Montagem: `apps/api/test/atividade.fixture.ts` (as funções do cabeçalho de `cenarios.md`).
- Correção suspensa: `atividade.int.test.ts:531`. Papel: `prova-no-papel/aplicar-no-papel.int.test.ts`.
- Isolamento: `atividade-isolamento.int.test.ts:161`; `segunda-chamada.int.test.ts:415` e `:425`.
- Comando: `npx vitest run --project integracao apps/api/src/atividade/atencao/`.
- Sem tela.

## Autoconferência

As 13 perguntas do modelo (`.claude/skills/criar-tasks/task-template.md`), respondidas no plano antes de codar.

## Fora do escopo desta tarefa

O limite efetivo e a medida de tempo (4.0); a ficha (5.0, 6.0); `/evolucao` (7.0); a tela (9.0).

## Divergências resolvidas nesta tarefa

## Mutações

## Recomendações sem aplicar
