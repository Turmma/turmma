# Tarefa 6.0 — "Marcar presente" na prova só discursiva, e o lote só com quem veio

**Funcionalidade:** assistente-e-papel-na-discursiva · **Depende de:** 5.0
**Subagentes obrigatórios:** `tenancy-guardian`, `infra-guardian`, `privacy-guardian`
**Porte:** grande

## Objetivo

Na prova no papel sem objetiva, o lançamento à mão com `marcas: []` cria a tentativa do aluno presente e o `DELETE` a desfaz; encerrada, o lote tem só os presentes.

## Contexto necessário

- `techspec.md` §3 (`marcas: []`), §4 (o `PUT …/respostas`), §5.4 ("Presença sem objetiva"), §7c
- `prd.md` RF5, §7 (quem faltou)
- `cenarios.md` §1 RF5 ("Redação no papel", "`marcas: []` numa prova com objetiva"), §2 (`PUT …/respostas`), §3 ("Presença × encerrar", "Presença dupla", "Desfazer × encerrar")
- `.claude/rules/10`, `80` (nenhuma resposta se perde)
- Código: `apps/api/src/atividade/prova-no-papel/prova-no-papel.service.ts` (o lançamento à mão e o `DELETE`), `respostas-do-papel.repository.ts`; `encerrar-no-papel.int.test.ts`
- Da 1.0: o contrato já aceita `marcas: []`, e `ProvaNoPapelService.lancar` a recusa em **qualquer** prova; ponha a condição "só sem objetiva". O `questoes` de `folhasResponseSchema` já aceita 0, e `discursivas?` já está em `folhaNaListaSchema`

## Subtarefas

- [ ] 6.1 — `marcas: []` só sem objetiva (`ENTRADA_INVALIDA` na prova com objetiva); cria a tentativa sem autor; o `DELETE` desfaz
- [ ] 6.2 — O encerramento leva ao lote só quem tem tentativa
- [ ] 6.3 — Testes, com as três corridas em ordem forçada

## Arquivos previstos

| Arquivo | Novo ou alterado |
|---|---|
| `apps/api/src/atividade/prova-no-papel/prova-no-papel.service.ts` | alterado |
| `apps/api/src/atividade/prova-no-papel/respostas-do-papel.repository.ts` | alterado |
| `apps/api/src/atividade/prova-no-papel/lancamento.int.test.ts` | alterado |
| `apps/api/src/atividade/prova-no-papel/encerrar-no-papel.int.test.ts` | alterado |
| `apps/api/src/atividade/prova-no-papel/presenca-no-papel.int.test.ts` | novo |

## Testes que provam a regra

| Cenário | Tipo | O que prova | O que distingue | Caso |
|---|---|---|---|---|
| §1 RF5 "Redação no papel: Marcar presente" | integração | a tentativa nasce; o lote só com os presentes, e aprova | 3 alunos, um faltou | |
| §1 RF5 "`marcas: []` numa prova com objetiva" | integração | `ENTRADA_INVALIDA`, nada gravado |  | |
| o `DELETE` | integração | marca, desfaz e encerra: fora do lote; marcar de novo dá uma tentativa |  | |
| §3 "Presença × encerrar" | integração, ordem forçada | `404` depois do encerrar; na inversa, entra no lote | as duas ordens | |
| §3 "Desfazer × encerrar" | integração, ordem forçada | `404` depois do encerrar; na inversa, sai do lote | as duas ordens | |
| §3 "Presença dupla" | integração, `Promise.all` | uma tentativa | as transações abertas juntas | |
| §2 `marcas: []` | integração | os casos da F6b rodados com `marcas: []` | o ramo novo, não o antigo | |
| borda: aluno de outra turma; o que entrou depois da aplicação | integração | `404` |  | |
| §1 "Borda", a presença | integração | segue com `conversa_e_ferramentas` suspensa |  | |

## Como testar

- Lançamento: `apps/api/src/atividade/prova-no-papel/lancamento.int.test.ts › sem tentativa: 204, a tentativa papel já iniciada e enviada…` (163) e `› o corpo fora do contrato é 400…` (210).
- Corridas: `apps/api/test/write-block-trigger.ts` (`esperarNaTrava`), uma direção por caso; o encerramento de `encerrar-no-papel.int.test.ts`.
- Comando: `npx vitest run --project integracao apps/api/src/atividade/prova-no-papel/presenca-no-papel.int.test.ts`.
- Armadilha: a corrida se prova pelo efeito (uma tentativa, não duas), e a espera não casa o texto que a mutação tira.

## Autoconferência

As 13 perguntas do `task-template.md`, respondidas no plano.

## Fora do escopo desta tarefa

O lançamento das discursivas (7.0). A tela (11.0). A linha 64 do `docs/lgpd.md` é da 8.0.

## Divergências resolvidas nesta tarefa

Por quem implementa.

## Mutações

Por quem implementa.

## Recomendações sem aplicar

Por quem implementa.
