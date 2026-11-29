# Tarefa 5.0 — A leitura grava pelo código, com origem e autor; ler de novo não duplica, e a troca é auditada

**Funcionalidade:** prova-no-papel · **Depende de:** 4.0
**Subagentes obrigatórios:** `tenancy-guardian`, `privacy-guardian`, `conformidade-reviewer`
**Porte:** grande

## Objetivo

`PUT …/papel/leituras/:codigo` grava as marcas, levadas da posição do caderno à numeração original, com origem e
`registrada_por` da sessão; as cinco recusas têm a mesma resposta, e a leitura diferente pede `substituir`, que é auditado.

## Contexto necessário

- `techspec.md` §3 (marcas), §4 (`leituras`), §5.5, §6, §7 (auditoria, log), §7b, §7c (ordem das travas, métrica)
- `prd.md` RF6, RF7, RF8, RF11; §6
- `cenarios.md` §1 RF6 (schema), RF7, RF8 (API), RF11, c:21, c:24, c:49, c:75, c:84, c:85, c:87; §2; §4 "leitura × leitura",
  "reimpressão antes da leitura", "leitura antes da reimpressão"
- `apps/api/src/atividade/minha-atividade/ordem-da-prova.ts`: a conversão da ordem embaralhada
- `packages/core/src/auditoria/acoes.ts`: a ação nova, na lista por alvo (D85)

## Subtarefas

- [ ] 5.1 — A rota, com o alcance da 3.0: `FOR SHARE` na aplicação, `FOR UPDATE` na folha ativa; o código procurado com a
  escola do contexto e a aplicação da rota
- [ ] 5.2 — Gravação: tentativa `envio = 'papel'`, iniciada e enviada; origem `leitura` ou `conferida`; branco e anulada
- [ ] 5.3 — Mesmas marcas por posição (sem contar `conferida`): nada muda; outras: `409 LEITURA_DIFERENTE` com as gravadas na
  posição do caderno; com `substituir`, troca e audita `prova_papel.leitura_substituida`, sem letras
- [ ] 5.4 — Métrica `prova_papel.leitura` por resultado; log só com ids
- [ ] 5.5 — Testes

## Arquivos previstos

| Arquivo | Novo ou alterado |
|---|---|
| `apps/api/src/atividade/prova-no-papel/prova-no-papel.controller.ts`, `apps/api/src/atividade/prova-no-papel/prova-no-papel.service.ts` | alterados |
| `apps/api/src/atividade/prova-no-papel/respostas-do-papel.repository.ts`, `apps/api/src/atividade/prova-no-papel/marcas.ts`, `apps/api/src/atividade/prova-no-papel/marcas.test.ts` | novos |
| `apps/api/src/atividade/prova-no-papel/leituras.int.test.ts` | novo |
| `apps/api/src/atividade/prova-no-papel/prova-no-papel-isolamento.int.test.ts`, `apps/api/test/contracts.test.ts` | alterados |
| `packages/core/src/auditoria/acoes.ts` | alterado |

## Testes que provam a regra

| Cenário | Tipo | O que prova | O que distingue | Caso |
|---|---|---|---|---|
| caminho feliz | integração | `{ alunoId }`; tentativa `papel`, iniciada e enviada | — | |
| posição do caderno → numeração original | integração | questão e alternativa convertidas | versão com as duas fora da original | |
| `conferida: true` grava `conferida`; `false`, `leitura` | integração | a origem | as duas na mesma folha | |
| branco | integração | `alternativa` nula com origem | — | |
| `anulada` com `conferida: false` | integração | `400` | com `true` passa | |
| duas "Ana Souza" | integração | cada código, o `alunoId` certo | o mesmo nome | |
| `200` e `409` sem `versao`, `ordem`, `gabarito`, `explicacao` | integração | DTO | — | |
| as cinco recusas: código de outra prova, de outra turma do professor, da B com a aplicação da A, substituído, de prova encerrada | integração | `404` de corpo idêntico ao do inexistente, um caso cada | o corpo inteiro comparado; vínculo nas duas turmas; a encerrada por SQL com `set_config` | |
| o mesmo `PUT` duas vezes | integração | `200` nas duas, uma tentativa | — | |
| outra letra sem `substituir` | integração | `409` com as marcas na posição do caderno, iguais às do primeiro | posição ≠ numeração original | |
| outra letra com `substituir` | integração | troca e audita, aluno como alvo, sem letras | — | |
| mesmas marcas, `conferida` diferente | integração | `200`, nada muda, nem a origem | — | |
| mesmas marcas com `substituir: true` | integração | nenhuma auditoria | — | |
| segundo professor da turma e da disciplina lê | integração | `registrada_por` é ele | o corpo traz outro id | |
| transferido depois da prova | integração | grava pela folha ativa; a turma nova não vê a tentativa | vínculo encerrado | |
| saiu antes do dia, com folha | integração | grava | — | |
| virada do ano | integração | `404` | — | |
| métrica e log da leitura | unidade; integração | rótulos `escola_id` e resultado; log sem nome, código nem marcas | o código de 12 caracteres não cabe num UUID | |
| leitura × leitura, letras diferentes | integração | a segunda `409` com as da primeira; uma tentativa | `WriteBlockTrigger` no INSERT da tentativa | |
| leitura × leitura, mesmas letras | integração | duas `200`, uma tentativa | idem | |
| reimpressão antes da leitura | integração | o código antigo `404`, nada gravado | a reimpressão parada no UPDATE da folha | |
| leitura antes da reimpressão | integração | a reimpressão vale; a tentativa fica | a leitura parada no INSERT | |
| aplicação da B; os três vínculos; sem ano em curso | integração | `404`, um caso cada | — | |
| coordenação | integração | `403` | — | |

## Como testar

- Idempotência e `409`: `apps/api/src/atividade/atividade.int.test.ts › a resposta é gravada de forma idempotente…`
- Ordem embaralhada: `apps/api/src/atividade/embaralhamento.int.test.ts › sorteio fixo, dois alunos…`
- Auditoria por alvo: `apps/api/src/atividade/prova-online.int.test.ts › +25%, +50% e +100%…` (a auditoria sem o dado)
- `npx vitest run --project integracao apps/api/src/atividade/prova-no-papel/leituras.int.test.ts`
- Armadilha (item 10(d)): o padrão de `esperarNaTrava` sem `for update`

## Autoconferência

As perguntas do modelo (`.claude/skills/criar-tasks/task-template.md`). Na 4: o `404` da encerrada precisa de folha ativa e
código certo, senão cai antes pela folha.

## Fora do escopo desta tarefa

Manual e desfazer (6.0), que reaproveitam a gravação e a comparação desta; o `FOR SHARE` contra o encerrar (7.0); a
conferência na tela (16.0).

## Divergências resolvidas nesta tarefa

| Divergência | Motivo | Onde está na spec |
|---|---|---|

## Mutações

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
