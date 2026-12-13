# Tarefa 8.0 — Aprovar o papel com as discursivas lançadas, e o aluno lê o resultado

**Funcionalidade:** assistente-e-papel-na-discursiva · **Depende de:** 4.0, 7.0
**Subagentes obrigatórios:** `conformidade-reviewer`, `tenancy-guardian`, `privacy-guardian`
**Porte:** grande

## Objetivo

O lote no papel só aprova com todas as discursivas lançadas, e o registro da validação traz `corrigidas`, `emBranco` e `cega: false`; o aluno lê nível e devolutiva da versão aprovada, sem texto, e o arquivo do titular os traz; o runbook diz como voltar o código.

## Contexto necessário

- `techspec.md` §4 (`meu-diagnostico`), §5.4 ("Aprovar"), §7 (as linhas 62, 64 e a da correção e da resposta), §7c ("Migration e volta")
- `prd.md` RF5, §7
- `cenarios.md` §1 RF5 (o caminho feliz, a pendente, o `meu-diagnostico`), §3 ("Lançamento × aprovação", "Aprovação × lançamento que falta"), §5 (titular, `EXPLAIN`)
- `.claude/rules/10`, `20` (itens 10, 15, 19), `70` (itens 1 e 6), `80`
- Código: `apps/api/src/atividade/correcao/correcao.repository.ts` (`consultaDasPendentes`, `pendentesPorAplicacao`); `apps/api/src/entrega/entrega.service.ts`; `apps/api/src/atividade/minha-atividade/minha-atividade.service.ts`; `docs/runbook.md`, "Voltar o código depois da F6c" (o modelo)

## Subtarefas

- [ ] 8.1 — As pendentes e o `apresentado` com o ramo do papel (§5.4)
- [ ] 8.2 — `GET …/papel/folhas` com `discursivas { lancadas, total }`, pela mesma função das pendentes
- [ ] 8.3 — `meu-diagnostico` no papel com `texto` nulo; o arquivo do titular com as versões aprovadas, sem quem corrigiu
- [ ] 8.4 — `docs/runbook.md`, "Voltar o código depois da F6f": esvaziar os jobs de `gerar_rubrica`, listar (primeiro as aprovadas) e apagar as aplicações do papel com discursiva, os artefatos com `citacao` na discursiva ou de rubrica, as execuções e o consumo de `gerar_rubrica`; o caso que roda o bloco
- [ ] 8.5 — `docs/lgpd.md`: as linhas 62 e 64 e a da correção e da resposta (§7)
- [ ] 8.6 — Testes

## Arquivos previstos

| Arquivo | Novo ou alterado |
|---|---|
| `apps/api/src/atividade/correcao/correcao.repository.ts` | alterado |
| `apps/api/src/atividade/correcao/correcao.service.ts` | alterado |
| `apps/api/src/entrega/entrega.service.ts` | alterado |
| `apps/api/src/atividade/correcao/lote-da-tela.int.test.ts` | alterado |
| `apps/api/src/atividade/minha-atividade/minha-atividade.service.ts` | alterado |
| `apps/api/src/atividade/prova-no-papel/folhas.repository.ts` | alterado |
| `apps/api/src/atividade/prova-no-papel/folhas.int.test.ts` | alterado |
| `apps/api/src/atividade/prova-no-papel/aprovar-no-papel.int.test.ts` | novo |
| `apps/api/test/arquivo-do-titular.int.test.ts` | alterado |
| `apps/api/test/volta-da-f6f.int.test.ts` | novo |
| `docs/runbook.md` | alterado |
| `docs/lgpd.md` | alterado |

## Testes que provam a regra

| Cenário | Tipo | O que prova | O que distingue | Caso |
|---|---|---|---|---|
| §1 RF5 "Mista no papel… o lote aprova" | integração | `corrigidas`, `emBranco` e `cega: false` | uma discursiva em branco | |
| §1 RF5 "Uma discursiva sem lançamento", na API | integração | `podeAprovar` falso, `DISCURSIVAS_PENDENTES` |  | |
| em branco e depois lançada | integração | conta a versão mais nova: 1 corrigida, 0 em branco |  | |
| §1 RF5 o `meu-diagnostico` | integração | a pendente não aparece; a aprovada vem com `texto: null` |  | |
| §1 RF5 as folhas com `discursivas { lancadas, total }` | integração | a mesma conta das pendentes do Aprovar | mutação: contar no service do papel à parte | |
| §3 "Lançamento × aprovação" | integração, ordem forçada | `CONFLITO`; na inversa, a aprovação leva a lançada | as duas ordens | |
| §3 "Aprovação × lançamento que falta" | integração, ordem forçada | a aprovação vê zero pendentes |  | |
| clique duplo em aprovar | integração, `Promise.all` | uma validação no lote do papel |  | |
| o transferido | integração | pendente até lançado, e depois aprova |  | |
| §5 `EXPLAIN` | integração | a escola e a entrega, a escola e a aplicação, na `Index Cond` | a escola fora da estatística | |
| §5 o arquivo do titular | integração | as versões aprovadas, sem autor nem resposta |  | |
| o bloco do runbook | integração | depois dele, nenhuma aplicação do papel com discursiva, artefato com `citacao` ou de rubrica, execução de `gerar_rubrica` | a atividade só objetiva fica | |

## Como testar

- Aprovar: `apps/api/src/atividade/discursiva/aprovar-com-discursiva.int.test.ts › aplicar, responder, encerrar, corrigir e aprovar…` (116) e `› uma discursiva pendente…` (149).
- `EXPLAIN`: `apps/api/src/atividade/correcao/lote-da-tela.int.test.ts › o EXPLAIN da lista da turma desce pelo índice da entrega…` (164), com a escola fora da estatística e a aplicação na `Index Cond`.
- Runbook: o caso da F6c que roda o bloco (`tasks/prd-discursiva-e-redacao/6_task.md`, 6.4).
- Comando: `npx vitest run --project integracao apps/api/src/atividade/prova-no-papel/aprovar-no-papel.int.test.ts apps/api/test/arquivo-do-titular.int.test.ts`.
- Armadilha (retro da F6c, causa 2): a escola fora da estatística.

## Autoconferência

As 13 perguntas do `task-template.md`, respondidas no plano.

## Fora do escopo desta tarefa

As telas (12.0 e 13.0). O parágrafo da proposta `rubrica` no runbook é da 10.0.

## Divergências resolvidas nesta tarefa

Por quem implementa.

## Mutações

Por quem implementa.

## Recomendações sem aplicar

Por quem implementa.
