# Tarefa 9.0 — Rever a correção depois de aprovar, e o substituto rejeitado descarta

**Funcionalidade:** discursiva-e-redacao · **Depende de:** 8.0
**Subagentes obrigatórios:** `tenancy-guardian`, `conformidade-reviewer`, `infra-guardian`
**Porte:** grande

## Objetivo

Depois da aprovação, o professor muda a correção de um aluno com `reabrir`: nasce a versão seguinte, pendente, num lote que
espera uma validação nova, e o aluno segue lendo a aprovada; rejeitar esse lote substituto descarta as versões pendentes, com
auditoria, e nada rejeitado chega ao aluno.

## Contexto necessário

- `techspec.md` §2 (a linha de `entrega.service.ts`), §5.5 (depois da primeira aprovação), §5.6 (a rejeição), §5.7, §7
  ("Auditoria")
- `prd.md` RF16, RF14 (a em branco sem correção)
- `cenarios.md` §1 (RF16, as seis linhas de integração; RF14/RF16), §3 ("Reabrir duas vezes", "Reabrir dois alunos", "Reabrir ×
  gabarito corrigido", "Rejeição × reabertura", "Aprovar × rejeitar o substituto")
- `revisao-spec.md`, rodada 4: a aprovação para depois do `lockLote`, e o vermelho do mutante é 40P01
- `.claude/rules/70` (itens 1, 3, 6), `80` (item 7), `20` (item 10)
- Código: `apps/api/src/entrega/entrega.service.ts:51` (`decidir`) e `entrega.repository.ts:102`; `createLote` com
  `substituiId` em `packages/core/src/atividade/correcao-de-objetiva.repository.ts`; o recálculo do gabarito corrigido em
  `apps/api/src/atividade/gabarito/gabarito.service.ts`

## Subtarefas

- [ ] 9.1 — `reabrir: true` no `PUT` da 7.0: aplicação `for update`; a versão seguinte (ou a 1, na em branco sem correção),
  pendente; com lote pendente (outra reabertura, o gabarito corrigido), junta-se a ele; senão, `createLote` com `substituiId` e as
  objetivas recorrigidas iguais; auditoria `correcao_discursiva.reaberta`, por alvo, sem texto
- [ ] 9.2 — `EntregaService.decidir` de um lote de correção: aplicação `for key share`, lote `for update`; no substituto, apaga
  as pendentes (função em `packages/core/src/atividade/`) com auditoria `correcao_discursiva.descartada`, e decide; o primeiro
  lote rejeitado não apaga nada
- [ ] 9.3 — Testes

## Arquivos previstos

| Arquivo | Novo ou alterado |
|---|---|
| `apps/api/src/atividade/discursiva/correcao-discursiva.service.ts` | alterado |
| `apps/api/src/atividade/discursiva/correcao-discursiva.repository.ts` | alterado |
| `apps/api/src/entrega/entrega.service.ts` | alterado |
| `packages/core/src/atividade/descarte-de-discursiva.ts` | novo |
| `packages/core/src/atividade/correcao-de-objetiva.repository.ts` | alterado |
| `packages/core/src/index.ts` | alterado |
| `apps/api/src/atividade/discursiva/rever-correcao.int.test.ts` | novo |

## Testes que provam a regra

| Cenário | Tipo | O que prova | O que distingue | Caso |
|---|---|---|---|---|
| aprovado, `PUT` sem `reabrir` | integração | `CONFLITO` | | |
| com `reabrir` | integração | versão 2 pendente, lote pendente com `substituiId`, a auditoria; o aluno lê a 1 | atualizar a 1 no lugar deixa vermelho | |
| a versão da reabertura | integração | `cega = false` | a da correção cega antes de revelar era verdadeiro | |
| reaprovado | integração | o anterior `substituida`, duas validações, o aluno lê a 2, as objetivas iguais; a versão 1 mantém a `validacao_id` e o `aprovada_em` da primeira | | |
| primeiro lote rejeitado (sem substituto) | integração | as pendentes ficam | apagar em toda rejeição deixa vermelho | |
| em branco sem correção, depois da aprovação | integração | sem `reabrir`, `CONFLITO`; com, versão 1 num lote pendente | | |
| rejeitar o substituto | integração | a 2 apagada, `correcao_discursiva.descartada`; o aluno lê a 1 | | |
| depois disso, reabrir outro aluno | integração | o lote novo aprova só a versão nova dele | o `meu-diagnostico` lendo pelo lote mais novo deixa vermelho | |
| reabrir duas vezes, o primeiro segurando a aplicação | integração | uma versão 2, um lote novo | o segundo esperado com `esperarNaTrava`; sem trava, vermelho | |
| reabrir dois alunos, um na trava | integração | um lote pendente, as duas versões; a aprovação marca as duas | | |
| reabrir × gabarito corrigido, nas duas ordens | integração | um lote pendente só | 23505 é o vermelho da mutação | |
| rejeição × reabertura, nas duas ordens | integração | lote novo sem a descartada; ou as duas descartadas | estado final: nenhuma pendente presa a lote rejeitado | |
| aprovar × rejeitar o substituto, nas duas ordens | integração | `ENTREGA_JA_DECIDIDA` e a 2 aprovada; ou recusada, a 2 apagada, sem validação nova | a aprovação parada depois do `lockLote` | |
| a auditoria das duas ações | integração | por alvo, sem texto nem devolutiva | | |

## Como testar

- Substituição: `apps/api/src/atividade/correcao/substituicao.int.test.ts › o anterior passa a substituida…` (113), `› a ordem dos
  update…` (182) e `› duas correções antes de reaprovar: um pendente só…` (348).
- Gabarito: `apps/api/src/atividade/gabarito/gabarito-corridas.int.test.ts`, para as duas ordens com a trava.
- Corridas: `WriteBlockTrigger` e `esperarNaTrava` (`apps/api/test/write-block-trigger.ts`); parar a aprovação depois do
  `lockLote` com o `WriteBlockTrigger` no `update` de `correcao_discursiva`. O padrão do `esperarNaTrava` não contém `for update`
  (pergunta 10, item d).
- Montagem: `semearLote`, `aprovarOLote`, `corrigirGabaritoNoBanco` (`apps/api/test/atividade.fixture.ts`).
- Comando: `npx vitest run --project integracao apps/api/src/atividade/discursiva/rever-correcao.int.test.ts`; rode o arquivo cinco
  vezes antes da rodada.
- Sem tela.

## Autoconferência

As 13 perguntas do modelo (`.claude/skills/criar-tasks/task-template.md`), respondidas no plano antes de codar.

## Fora do escopo desta tarefa

"Rever correção" na tela (14.0); o arquivo do titular com as versões (10.0).

## Divergências resolvidas nesta tarefa

## Mutações

## Recomendações sem aplicar
