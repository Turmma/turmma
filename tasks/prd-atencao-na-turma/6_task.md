# Tarefa 6.0 — A ficha do aluno: as contestações e os tetos

**Funcionalidade:** atencao-na-turma · **Depende de:** 5.0
**Subagentes obrigatórios:** `tenancy-guardian`, `privacy-guardian`, `conformidade-reviewer`
**Porte:** grande

## Objetivo

A ficha passa a trazer as contestações do aluno nas atividades da professora (o caminho de contestação do RF2 e da D88),
e cada lista dela tem teto, cortado depois dos motivos, com `truncada`.

## Contexto necessário

- `techspec.md` §4 (contestação, tetos), §5 passo 1 (fato (e)), §7
- `prd.md` RF2, RF5
- `cenarios.md` §1 (RF2: contestações e tetos), §2
- `.claude/rules/10`, `20` (itens 4 e 9), `70` (item 6)
- `docs/lgpd.md`, a linha da contestação (~65): quem lê, e o que nunca sai (justificativa, quem decidiu)
- `situacaoDaContestacao` (`packages/core/src/atividade/situacao-da-contestacao.ts`) e
  `apps/api/src/atividade/contestacao/contestacao.repository.ts` (como a F6d lê a contestação)
- `apps/api/src/atividade/atencao/` (3.0 a 5.0): o fato (b) e o `ficha.service.ts`

## Subtarefas

- [ ] 6.1 — Fato (e) no `atencao.repository.ts`: as contestações do aluno **nas aplicações do fato (b)**, com atividade,
  questão, a alternativa que o aluno acha certa, `situacao` (por `situacaoDaContestacao`) e datas; sem `justificativa`
  nem `decidida_por`; com o escopo
- [ ] 6.2 — Tetos no `ficha.service.ts`, cortados **depois** dos motivos: 60 habilidades por código; as 200 atividades
  mais recentes em cada habilidade e em `entregas[]`; 700 contestações, as abertas primeiro e depois as decididas mais
  recentes; `truncada`
- [ ] 6.3 — Testes

## Arquivos previstos

| Arquivo | Novo ou alterado |
|---|---|
| `apps/api/src/atividade/atencao/atencao.repository.ts` | alterado |
| `apps/api/src/atividade/atencao/ficha.service.ts` | alterado |
| `apps/api/src/atividade/atencao/ficha.int.test.ts` | alterado |
| `apps/api/src/atividade/atencao/atencao-isolamento.int.test.ts` | alterado |

## Testes que provam a regra

| Cenário | Tipo | O que prova | O que distingue | Caso |
|---|---|---|---|---|
| contestação aceita com recorrigido pendente | integração | `situacao: 'aceita_esperando'` | | |
| contestação recusada | integração | sem `justificativa` nem `decidida_por` no corpo | a justificativa existe no banco | |
| contestação do mesmo aluno em outra turma | integração | não aparece | mata ler contestação de outra turma | |
| contestação em atividade de outra professora da turma (outra disciplina) | integração | não aparece (RF5) | a professora das duas disciplinas vê | |
| sem contestação | integração | `contestacoes: []` | | |
| 202 atividades, uma habilidade com 201; a entrega mais antiga é um `nao_enviou`; o aluno abaixo da metade nas 201, a mais antiga inclusive | integração | as 200 mais recentes em `entregas[]` e na habilidade, `truncada`, os dois motivos iguais aos de `/atencao` (`atividades` = 201) | mata tirar o `limit`; ficar com as mais antigas; cortar antes dos motivos | |
| 61 habilidades semeadas fora da ordem do código | integração | as 60 primeiras por código, `truncada` | mata habilidades por id ou por inserção | |
| 701 contestações, as abertas as mais antigas | integração | todas as abertas, depois as decididas mais recentes, `truncada` | mata ordenar sem as abertas primeiro; ficar com as decididas mais antigas | |
| fato (e) com a escola ou o ano trocados | integração | nada | `segunda-chamada.int.test.ts:425` | |
| a contestação no log | integração | nenhuma justificativa nem alternativa (regra 20, item 9) | sai se não houver log novo | |

## Como testar

- Contestação: `apps/api/src/atividade/contestacao/contestacao.int.test.ts` (o aluno contesta pela rota) e
  `recusa.int.test.ts` (a recusa com justificativa); a aceita pela correção do gabarito (`corrigirGabaritoNoBanco`).
- Teto das 700 com as abertas: `recusa.int.test.ts:613` ("com mais contestações que o teto…"), o mesmo desenho.
- Tetos de atividade e habilidade: `prova-no-papel/folhas.int.test.ts:250`; semeie por SQL, com datas separadas por construção.
- Comando: `npx vitest run --project integracao apps/api/src/atividade/atencao/ficha.int.test.ts`.
- Sem tela.

## Autoconferência

As 13 perguntas do modelo (`.claude/skills/criar-tasks/task-template.md`), respondidas no plano antes de codar.

## Fora do escopo desta tarefa

A tela das contestações na ficha (10.0).

## Divergências resolvidas nesta tarefa

## Mutações

## Recomendações sem aplicar
