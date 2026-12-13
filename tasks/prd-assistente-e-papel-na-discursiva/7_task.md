# Tarefa 7.0 — O professor lança, por aluno, o nível e a devolutiva das discursivas do papel

**Funcionalidade:** assistente-e-papel-na-discursiva · **Depende de:** 6.0
**Subagentes obrigatórios:** `tenancy-guardian`, `privacy-guardian`, `conformidade-reviewer`
**Porte:** grande

## Objetivo

Na aplicação no papel encerrada, `GET …/papel/alunos/:alunoId/discursivas` mostra as discursivas do aluno do lote com a versão mais nova, e o `PUT …/:numero` grava níveis e devolutiva pelo mesmo núcleo do `corrigir` da F6c, com `reabrir`, suspensão e lote substituto.

## Contexto necessário

- `techspec.md` §4 (as duas rotas, `FUNCAO_SUSPENSA`, `no-store`), §5.4 ("Lançar"), §6, §7
- `prd.md` RF5, §7
- `cenarios.md` §1 RF5 (lançamento, `NIVEL_INVALIDO`, `reabrir`, suspensão, o contrato do `GET`, `recusarNoPapel`), §1 "Borda" (o lançamento não olha `conversa_e_ferramentas`), §2 (`GET` e `PUT`, o transferido), §3 ("Lançamento duplo", "Reabrir no papel × reabrir"), §4 (a guarda)
- `.claude/rules/10`, `20` (itens 4, 5, 6, 9), `70` (itens 1 e 2a)
- Código: `apps/api/src/atividade/discursiva/correcao-discursiva.service.ts` (`corrigir`, F6c §5.5 e §5.7), `resposta-discursiva.service.ts` (`recusarNoPapel`); `tools/guardas/discursiva-fora-da-ia.ts`

## Subtarefas

- [ ] 7.1 — O núcleo do `corrigir` extraído, com o aluno pelo id, `cega = false` e `niveis` nulo como em branco; o caminho online segue igual
- [ ] 7.2 — As duas rotas, só na encerrada, aluno do lote e número de discursiva; o resto é o `404`
- [ ] 7.3 — A guarda aceita `prova-no-papel/` importando `atividade/discursiva/`
- [ ] 7.4 — Testes

## Arquivos previstos

| Arquivo | Novo ou alterado |
|---|---|
| `apps/api/src/atividade/discursiva/correcao-discursiva.service.ts` | alterado |
| `apps/api/src/atividade/discursiva/correcao-discursiva.repository.ts` | alterado |
| `apps/api/src/atividade/prova-no-papel/discursivas-do-papel.controller.ts` | novo |
| `apps/api/src/atividade/prova-no-papel/discursivas-do-papel.service.ts` | novo |
| `apps/api/src/atividade/prova-no-papel/prova-no-papel.module.ts` | alterado |
| `apps/api/src/atividade/prova-no-papel/discursiva-no-papel.int.test.ts` | novo |
| `apps/api/src/atividade/prova-no-papel/prova-no-papel-isolamento.int.test.ts` | alterado |
| `apps/api/src/atividade/discursiva/resposta-discursiva.int.test.ts` | alterado |
| `tools/guardas/discursiva-fora-da-ia.ts` | alterado |
| `tools/guardas/discursiva-fora-da-ia.test.ts` | alterado |

## Testes que provam a regra

| Cenário | Tipo | O que prova | O que distingue | Caso |
|---|---|---|---|---|
| §1 RF5 o `GET`, caminho feliz | integração | `toEqual` da §4; sem `ref` nem semente; `no-store` | sem lançamento, `correcao` ausente | |
| §1 RF5 o `PUT` | integração | `no-store`; `niveis: null` é em branco |  | |
| §1 RF5 "Lançamento antes de encerrar…" | integração | o `404` do inexistente | `numero` de objetiva | |
| §1 RF5 `NIVEL_INVALIDO` e a devolutiva acima do teto | integração | a validação no caminho do papel |  | |
| §1 RF5 o `reabrir` | integração | `CONFLITO` sem ele; versão 2, lote substituto; o `GET` mostra a 2 com `aprovada: false` | o aluno lê a 1 | |
| §1 RF5 `correcao_de_objetiva` suspensa | integração | `FUNCAO_SUSPENSA` sem lote pendente; com o substituto, junta-se |  | |
| §1 RF5 "aluno com tentativa escreve a discursiva 4" | integração | `recusarNoPapel`: `404` antes e depois de encerrar |  | |
| §2 o `GET` e o `PUT`; o transferido | integração | o mesmo `404`; o transferido vale pela correção | a escola tirada do repository fica vermelha | |
| duas disciplinas na turma | integração | o colega só de Matemática recebe `404` na aplicação de Português | vínculo na turma sem a disciplina | |
| homônimos | integração | dois "Ana Souza" no lote: o `PUT` num id não toca o outro |  | |
| §3 "Lançamento duplo"; "Reabrir no papel × reabrir" | integração, trava | uma pendente com a devolutiva da segunda; um lote substituto | as duas na trava | |
| §4 a guarda; §5 o log do lançamento | unidade e integração | `artefato/` segue recusado; só ids, sem devolutiva | quem contorna é acusado; a guarda reprova sem o alvo | |
| §1 "Borda", o lançamento | integração | segue com `conversa_e_ferramentas` suspensa |  | |

## Como testar

- Núcleo e reabrir: `apps/api/src/atividade/discursiva/correcao-discursiva.int.test.ts` e `rever-correcao.int.test.ts › reabrir sem lote pendente é recusado sem gravar nada (FUNCAO_SUSPENSA)…` (336).
- Transferido: `apps/api/src/atividade/prova-no-papel/lancamento.int.test.ts › o transferido depois da prova…` (470).
- Isolamento: `prova-no-papel-isolamento.int.test.ts`; todo id da escola B lido no contexto da A.
- Comando: `npx vitest run --project integracao apps/api/src/atividade/prova-no-papel/discursiva-no-papel.int.test.ts apps/api/src/atividade/discursiva/` e `npx vitest run tools/guardas/discursiva-fora-da-ia.test.ts`.
- Armadilha (retro da F6c, causa 1): a extração não muda o caminho online; a guarda nova leva as duas linhas fixas (quem contorna, o alvo que some).

## Autoconferência

As 13 perguntas do `task-template.md`, respondidas no plano.

## Fora do escopo desta tarefa

A aprovação, as folhas com `discursivas { lancadas, total }` e o aluno (8.0). A tela (12.0). As linhas do `docs/lgpd.md` do papel são da 8.0.

## Divergências resolvidas nesta tarefa

Por quem implementa.

## Mutações

Por quem implementa.

## Recomendações sem aplicar

Por quem implementa.
