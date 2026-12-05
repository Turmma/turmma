# Tarefa 8.0 — Aprovar exige as discursivas corrigidas e as registra, e o aluno lê o resultado

**Funcionalidade:** discursiva-e-redacao · **Depende de:** 7.0
**Subagentes obrigatórios:** `tenancy-guardian`, `conformidade-reviewer`, `infra-guardian`
**Porte:** grande

## Objetivo

O lote só aprova com toda discursiva não vazia corrigida; o registro da validação guarda corrigidas, em branco, cega e quem
corrigiu; as versões pendentes viram aprovadas na mesma transação; e o aluno lê o próprio texto, os níveis e a devolutiva, sem
total, a partir daí.

## Contexto necessário

- `techspec.md` §4 (`aprovar-lote` e `meu-diagnostico`), §5.6 (até "a decisão"; a rejeição do substituto é da 9.0), §7b(d)
- `prd.md` RF15, RF17, §6 (sem `Nota`; o gabarito corrigido muda só as objetivas)
- `cenarios.md` §1 (RF15, menos as linhas de tela; RF17 as linhas de integração e de contrato), §2 (`meu-diagnostico`), §3
  ("Correção × aprovação", "Aprovação × correção que falta", "Aprovar duas vezes")
- `.claude/rules/70` (itens 1, 3 e 6; D56), `80` (item 7), `20` (item 4)
- Código: `apps/api/src/atividade/correcao/correcao.service.ts:130-160` (`aprovarLote` e `loteApresentado`) e `:264-269` (a trava,
  `lockLote` em `correcao.repository.ts:152`); `minha-atividade.service.ts:349` (`meuDiagnostico`)

## Subtarefas

- [ ] 8.1 — `aprovarLote`: aplicação `for key share` e lote `for update` (`lockLote`, sem subir a trava); conta as pendentes
  depois da trava; `DISCURSIVAS_PENDENTES` sem gravar; `apresentado.discursivas = { corrigidas, emBranco, cega, corrigidasPor }`,
  o mesmo que o `GET :id/correcao` monta para o diálogo; `aprovada_em` e `validacao_id` nas pendentes, `where aprovada_em is
  null`, na mesma transação
- [ ] 8.2 — O primeiro lote rejeitado deixa as pendentes para o próximo; com a correção suspensa, as discursivas se corrigem e
  aprovar espera o lote; o gabarito corrigido (F6d) numa mista leva as aprovadas, sem `DISCURSIVAS_PENDENTES`
- [ ] 8.3 — `meu-diagnostico`: `discursivas` da última versão aprovada de cada número (texto, rubrica, nível por critério,
  devolutiva, nome de quem corrigiu, ou sem nome se saiu da escola); nenhum total, soma, média nem percentual; o lote de
  `total = 0` sem resumo de acerto e sem a assinatura da correção por IA
- [ ] 8.4 — Testes

## Arquivos previstos

| Arquivo | Novo ou alterado |
|---|---|
| `apps/api/src/atividade/correcao/correcao.service.ts` | alterado |
| `apps/api/src/atividade/correcao/correcao.repository.ts` | alterado |
| `apps/api/src/atividade/discursiva/correcao-discursiva.repository.ts` | alterado |
| `apps/api/src/atividade/minha-atividade/minha-atividade.service.ts` | alterado |
| `apps/api/src/atividade/minha-atividade/minha-atividade.repository.ts` | alterado |
| `apps/api/src/atividade/discursiva/aprovar-com-discursiva.int.test.ts` | novo |
| `apps/api/src/atividade/discursiva/discursiva-isolamento.int.test.ts` | alterado |
| `apps/api/test/contracts.test.ts` | alterado |

## Testes que provam a regra

| Cenário | Tipo | O que prova | O que distingue | Caso |
|---|---|---|---|---|
| mista inteira: aplicar, responder, encerrar, corrigir, aprovar | integração | RF1 de ponta a ponta na API | | |
| uma discursiva pendente | integração | `DISCURSIVAS_PENDENTES`, nada grava | tirar a conferência do service: o gatilho da 1.0 segura | |
| aprovado | integração | `apresentado.discursivas` com os quatro; dois professores em `corrigidasPor` | `aprovada_em` fora da transação deixa vermelho | |
| `apresentado.cega` | integração | verdadeiro com todas cegas | falso com uma corrigida com o nome à vista | |
| o `GET :id/correcao` e o `apresentado` | integração | os mesmos números | | |
| primeiro lote rejeitado | integração | as pendentes ficam; o lote do novo encerrar as leva; o aluno não lê nada | | |
| correção suspensa | integração | sem lote o professor corrige; aprovar espera | | |
| gabarito corrigido numa mista aprovada | integração | o recorrigido aprova sem `DISCURSIVAS_PENDENTES`; o aluno segue lendo a devolutiva; as contagens do `apresentado` | | |
| `meu-diagnostico` aprovado | integração e contrato | texto, rubrica, níveis, devolutiva, quem corrigiu; nenhum campo de total | o professor que saiu, sem nome | |
| redação só discursiva | contrato | sem acerto nem total, sem a assinatura da IA | | |
| correção × aprovação, nas duas ordens | integração | `CONFLITO`; ou a aprovação leva a editada | quem chega depois espera com `esperarNaTrava` na trava da aplicação; a correção em `for share` deixa vermelho | |
| aprovação × correção que falta | integração | a aprovação espera e vê zero pendente | a correção segura a aplicação `for update`; a aprovação espera no `for key share` | |
| dois cliques em aprovar | integração | uma validação, uma `validacao_id`; o segundo `ENTREGA_JA_DECIDIDA` | | |
| versão 1 aprovada e versão 2 pendente num lote substituto, semeados (`semearLote` com `substituiId`; a validação da 1 antes das respostas, ou com as respostas já corrigidas, pelo gatilho da 1.0) | integração | aprovar marca só a 2; a 1 mantém a `validacao_id` dela | tirar o `aprovada_em is null` deixa vermelho | |
| isolamento de `aprovar-lote` e `meu-diagnostico` (§2) | integração | 404 igual | o colega da mesma turma não lê | |
| a leitura das discursivas de `meu-diagnostico` no contexto da escola A com os ids da B; o ano anterior | integração | nada | tirar o `eq(escolaId)` ou o `eq(anoLetivoId)` deixa vermelho | |

## Como testar

- Aprovar: `apps/api/src/atividade/correcao/substituicao.int.test.ts › dois cliques ao mesmo tempo gravam uma validação…` (200)
  e `› o anterior passa a substituida…` (113).
- Gabarito corrigido: `apps/api/src/atividade/gabarito/gabarito.int.test.ts › com 7A aprovada, 7B pendente e 7C aberta…` (93) e
  `corrigirGabaritoNoBanco` (`apps/api/test/atividade.fixture.ts:257`).
- Suspensa: `apps/api/src/atividade/atividade.int.test.ts:531`. Rejeitar: `apps/api/src/entrega/entrega.int.test.ts:271`.
- Contrato: `apps/api/test/contracts.test.ts › prova-no-papel 10.0: o que o aluno lê do papel…` (464).
- Montagem: `aprovarOLote`, `semearLote` (`apps/api/test/atividade.fixture.ts`).
- Comando: `npx vitest run --project integracao apps/api/src/atividade/discursiva/aprovar-com-discursiva.int.test.ts`.
- Sem tela.

## Autoconferência

As 13 perguntas do modelo (`.claude/skills/criar-tasks/task-template.md`), respondidas no plano antes de codar.

## Fora do escopo desta tarefa

`reabrir` e a rejeição do substituto (9.0); a memória do Tutor e a governança (10.0); as telas (14.0, 15.0).

## Divergências resolvidas nesta tarefa

## Mutações

## Recomendações sem aplicar
