# Tarefa 6.0 — Encerrar com discursivas: total zero, em branco e as pendentes por questão

**Funcionalidade:** discursiva-e-redacao · **Depende de:** 5.0
**Subagentes obrigatórios:** `tenancy-guardian`, `conformidade-reviewer`, `infra-guardian`
**Porte:** pequeno

## Objetivo

Encerrar uma atividade com discursiva produz o lote como hoje (a redação, com `total = 0`), o destaque `em_branco` olha a prova
inteira, e `GET :id/correcao` diz quantas discursivas esperam o professor em cada questão; o runbook diz como voltar o código.

## Contexto necessário

- `techspec.md` §4 (a última frase: `discursivasPendentes`), §5.4, §7c ("Migration e volta")
- `prd.md` RF11, RF14, §6 (o diagnóstico por habilidade segue só das objetivas)
- `cenarios.md` §1 (RF2 "redação à mão… `total = 0`", RF11 as duas linhas, RF14, RF15 "correção suspensa", o lado do
  encerramento), §3 ("Texto × encerramento", o lado das pendências)
- `.claude/rules/70` (2a: nada de IA sobre o texto; a contagem é do sistema), `80` (itens 8 e 9)
- Código: `packages/core/src/atividade/correcao-de-objetiva.ts:122-132` (`em_branco` hoje: "nenhuma questão respondida");
  `packages/core/src/atividade/encerramento.ts`; `apps/api/src/atividade/correcao/correcao.service.ts` (o `GET :id/correcao`);
  `docs/runbook.md`, "Voltar o código depois da correcao-e-atencao 5.0" (o modelo da seção e do caso)

## Subtarefas

- [ ] 6.1 — O encerramento corrige as objetivas como hoje; sem objetiva, a `correcao` nasce com `total = 0` e `por_habilidade`
  vazio
- [ ] 6.2 — `em_branco` (D33) só quando a prova inteira está em branco: objetivas sem resposta **e** toda discursiva sem linha ou
  só com espaços
- [ ] 6.3 — `discursivasPendentes` por número em `GET :id/correcao`, numa consulta agregada (`count … group by numero`) sobre o
  índice `(escola, aplicação, numero)`: resposta não vazia sem correção pendente nem aprovada. A em branco e quem não abriu a
  prova não contam
- [ ] 6.4 — `docs/runbook.md`, "Voltar o código depois da F6c (rollback)": o bloco que apaga antes as atividades com
  discursiva e os lotes de `total = 0`, a conferência por contagem, e o caso que roda o bloco
- [ ] 6.5 — Testes

## Arquivos previstos

| Arquivo | Novo ou alterado |
|---|---|
| `packages/core/src/atividade/correcao-de-objetiva.ts` | alterado |
| `packages/core/src/atividade/correcao-de-objetiva.test.ts` | alterado |
| `packages/core/src/atividade/encerramento.ts` | alterado |
| `packages/core/src/atividade/encerramento.repository.ts` | alterado |
| `packages/core/src/index.ts` | alterado |
| `apps/api/src/atividade/correcao/correcao.service.ts` | alterado |
| `apps/api/src/atividade/correcao/correcao.repository.ts` | alterado |
| `apps/api/src/atividade/discursiva/encerrar-com-discursiva.int.test.ts` | novo |
| `docs/runbook.md` | alterado |

## Testes que provam a regra

| Cenário | Tipo | O que prova | O que distingue | Caso |
|---|---|---|---|---|
| redação à mão aplicada e encerrada | integração | `correcao` com `total = 0`, `por_habilidade` vazio | sem `em_branco` com a redação escrita | |
| a mesma redação deixada em branco | integração | `em_branco` | só espaços conta como branco | |
| mista com as objetivas em branco e uma discursiva escrita | integração | sem `em_branco` | com as discursivas vazias, `em_branco` | |
| 30 alunos, 5 em branco na discursiva 4 | integração | `discursivasPendentes = {4: 25, 5: …}` | a em branco não é pendente | |
| aluno que abriu a prova e não tocou na 5 | integração | fora das pendentes | o que não abriu fica fora | |
| uma correção pendente e uma aprovada (inseridas no banco) | integração | a contagem baixa com cada uma | | |
| transferido depois de escrever | integração | o texto confirmado entra nas pendências da turma de origem | ler a turma atual do aluno deixa vermelho | |
| texto × encerramento, o texto primeiro | integração | o encerramento o conta nas pendências | | |
| `correcao_de_objetiva` suspensa | integração | encerra sem lote, as pendentes aparecem | | |
| a consulta das pendentes | integração | `EXPLAIN` do `.toSQL()` usa o índice pela escola, com a escola fora da estatística | | |
| o bloco do runbook | integração | depois dele, nenhum artefato com `discursivas` nem `correcao` de `total = 0` | a atividade só objetiva fica | |
| isolamento das pendentes: escola B, ano anterior | integração | 404 igual em `GET :id/correcao` | | |
| a consulta das pendentes no contexto da escola A com os ids da B; o ano anterior | integração | nada | tirar o `eq(escolaId)` ou o `eq(anoLetivoId)` deixa vermelho | |

## Como testar

- Em branco: `packages/core/src/atividade/correcao-de-objetiva.test.ts › a prova sem resposta nenhuma é destacada como em
  branco…` (109).
- Suspensa: `apps/api/src/atividade/atividade.int.test.ts › com a função de correção suspensa, a atividade encerra e nada é
  corrigido…` (531).
- Runbook e caso: `apps/api/src/atividade/correcao/substituicao.int.test.ts`, `describe('voltar o código depois da 5.0')` (498),
  que lê o bloco SQL do runbook pelo comentário com o nome.
- `EXPLAIN`: `apps/api/test/semana-itens.int.test.ts` (`consultasDosItens`), sem `analyze` depois de semear (pergunta 5).
- Montagem: `apps/api/test/atividade.fixture.ts` (`encerrarAtividade`, `alunosComSessao`); o texto, pela rota da 5.0.
- Comando: `npx vitest run --project integracao apps/api/src/atividade/discursiva/encerrar-com-discursiva.int.test.ts`.
- Sem tela.

## Autoconferência

As 13 perguntas do modelo (`.claude/skills/criar-tasks/task-template.md`), respondidas no plano antes de codar.

## Fora do escopo desta tarefa

Ler e corrigir as respostas (7.0); aprovar com as pendentes (8.0); a fala da entrega e a fila do início na tela (14.0).

## Divergências resolvidas nesta tarefa

## Mutações

## Recomendações sem aplicar
