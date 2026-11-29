# Tarefa 7.0 — Encerrar corrige cada aluno pelo gabarito da versão dele, e o lote diz como cada resposta entrou

**Funcionalidade:** prova-no-papel · **Depende de:** 6.0
**Subagentes obrigatórios:** `tenancy-guardian`, `conformidade-reviewer`, `infra-guardian`
**Porte:** grande

## Objetivo

`POST /encerrar` na prova no papel encerra com o `set_config`, corrige pela ordem original, conta a anulada como erro e gera
o lote da prova online com a origem por aluno e as contagens no registro da validação.

## Contexto necessário

- `techspec.md` §4 (`/encerrar`, `/correcao`), §5.6, §7b, §7c (ordem das travas)
- `prd.md` RF15, RF16; caso de borda "Função de correção suspensa"
- `cenarios.md` §1 RF15, RF16, c:24 (correção), c:29 (lote), c:37 (correção), c:68, c:74, c:82 (`encerrarProva`);
  §4 "leitura, manual e desfazer × encerrar", "encerrar × leitura"
- `packages/core/src/atividade/encerramento.ts` e `encerramento.repository.ts`; `correcao-de-objetiva.ts`
- `apps/api/src/atividade/correcao/`: `lote.ts`, `correcao.service.ts`

## Subtarefas

- [ ] 7.1 — O encerrar do papel: `FOR UPDATE` na aplicação, o `set_config` na transação, sem quem não tem tentativa
- [ ] 7.2 — `correcao-de-objetiva`: anulada conta respondida e errada; só anuladas não é `em_branco`; fora de "mesma
  alternativa em todas"; `anuladas` por questão
- [ ] 7.3 — `GET /correcao` com `origem: { leitura, conferidas, manual }` na numeração original; `loteApresentado` com
  `{ lidas, conferidas, manuais }`
- [ ] 7.4 — Testes

## Arquivos previstos

| Arquivo | Novo ou alterado |
|---|---|
| `packages/core/src/atividade/encerramento.ts`, `packages/core/src/atividade/encerramento.repository.ts`, `packages/core/src/atividade/encerramento.test.ts` | alterados |
| `packages/core/src/atividade/correcao-de-objetiva.ts`, `packages/core/src/atividade/correcao-de-objetiva.repository.ts`, `packages/core/src/atividade/correcao-de-objetiva.test.ts` | alterados |
| `apps/api/src/atividade/correcao/lote.ts`, `apps/api/src/atividade/correcao/correcao.service.ts`, `apps/api/src/atividade/correcao/correcao.repository.ts` | alterados |
| `apps/api/src/atividade/atividade-aplicada/atividade-aplicada.service.ts` | alterado |
| `apps/api/src/atividade/prova-no-papel/encerrar-no-papel.int.test.ts` | novo |
| `apps/api/test/contracts.test.ts` | alterado |

## Testes que provam a regra

| Cenário | Tipo | O que prova | O que distingue | Caso |
|---|---|---|---|---|
| `encerrarProva` do código novo | integração | encerra com o `set_config` | sem ele, o gatilho da 1.0 recusa | |
| encerrar gera o lote | integração | `loteApresentado` com quem tem tentativa | um aluno sem tentativa fica fora | |
| versões 1 e 2, mesma resposta lógica | integração | mesmos `acertos` e `por_habilidade` | questão **e** alternativa em posições diferentes | |
| lido e manual, mesmas letras | integração | correção idêntica | — | |
| 18 certas, 1 anulada, 1 branco | integração | 18 acertos | — | |
| idem | integração | 1 em branco, não 2 | — | |
| idem | integração | `anuladas` = 1 na questão | — | |
| linha toda vazia | integração | o destaque "em branco" | — | |
| só anuladas | unidade | não é `em_branco` | — | |
| anulada em "mesma alternativa em todas" | unidade | fica fora | todas iguais e uma anulada | |
| `apresentado` com as três contagens | integração | `{ lidas, conferidas, manuais }` | valores diferentes entre si | |
| origem no `GET /correcao` | integração | `conferidas` na numeração original | posições ≠ original | |
| nenhuma soma de origem entre provas | integração | a correção de uma não traz a origem de outra | duas provas do mesmo aluno | |
| `GET /correcao` sem `versao`, `ordem`, `gabarito`, `explicacao` | integração | DTO | — | |
| função suspensa: ler grava | integração | — | — | |
| função suspensa: lançar grava | integração | — | — | |
| função suspensa: encerrar não cria lote | integração | como online | — | |
| leitura × encerrar (o encerrar segura) | integração | `404`; o lote não muda | `WriteBlockTrigger` no UPDATE da aplicação | |
| manual × encerrar | integração | idem | idem | |
| desfazer × encerrar | integração | idem | idem | |
| reimpressão × encerrar | integração | `404` | a §7c vale para toda escrita | |
| encerrar × leitura (a leitura segura o `FOR SHARE`) | integração | o encerrar espera; o aluno entra no lote | a leitura parada no INSERT | |
| encerrar da B, e sem vínculo | integração | `404`, os casos de hoje verdes | — | |

## Como testar

- Lote: `apps/api/src/atividade/correcao/correcao.int.test.ts › traz o lote com o resumo, a distribuição…`
- Suspensa: `e2e/professor-aplicacao.spec.ts › com a correção suspensa pela escola…` (a regra; aqui em integração)
- Destaques: `packages/core/src/atividade/correcao-de-objetiva.test.ts`
- `encerrarAtividade` e `aprovarOLote` (`apps/api/test/atividade.fixture.ts`)
- `npx vitest run --project integracao apps/api/src/atividade/prova-no-papel/encerrar-no-papel.int.test.ts`
- Armadilha: o `EXPLAIN` de `semana-itens.int.test.ts` e do encerrar segue verde (autoconferência 5)

## Autoconferência

As perguntas do modelo (`.claude/skills/criar-tasks/task-template.md`). Na 1: o `.for('update')` não aparece no
`--faltando`; confira à mão.

## Fora do escopo desta tarefa

A tela do lote e "Encerrar e corrigir" (17.0); segunda chamada (9.0); o aluno (10.0).

## Divergências resolvidas nesta tarefa

| Divergência | Motivo | Onde está na spec |
|---|---|---|

## Mutações

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
