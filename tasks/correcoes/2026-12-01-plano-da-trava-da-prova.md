# Correção — o `EXPLAIN` da trava da prova entra pelo artefato quando a escola do teste tem poucos artefatos

**Origem:** esteira run 46789490901 (`gh run view 46789490901 --log-failed`), job `integração 1/3`, em `9fe88d7`: `apps/api/src/tutor/tutor-trava-da-prova.int.test.ts`, o caso da latência (regra 80, item 10). Veio da tarefa 8.0 (`734cde21`, "O Tutor da turma trava só no dia e no horário da prova no papel"), que mexeu na consulta e no caso.
**Subagentes obrigatórios:** `test-engineer`, `revisor-geral`, `infra-guardian`, `tenancy-guardian`, `privacy-guardian`, `conformidade-reviewer`
<!-- `test-engineer`, `revisor-geral`, `infra-guardian` e `tenancy-guardian` vieram do PEDIDO do Orquestrador; `privacy-guardian` e `conformidade-reviewer` vieram do `portao-local.ts revisores`, que lista quem o caminho pede. -->

**Sem mutação:** só mudou arquivo de teste (`apps/api/src/tutor/tutor-trava-da-prova.int.test.ts`); nenhum código de produção, nenhuma migration, nenhum índice.

## Sintoma

O caso `a latência (regra 80, item 10) › a consulta principal de cada turno … desce pela turma, no índice da atividade aplicada, e não varre a tabela` cai em:

```
AssertionError: Merge Join > Merge Join > Sort > Nested Loop > Index Scan artefato artefato_escola_ano_id_unico ((escola_id = …) AND (ano_letivo_id = …)) > Index Scan atividade_aplicada atividade_aplicada_artefato_idx ((escola_id = …) AND (artefato_id = artefato.id)) > Index Scan tentativa_atividade … > Index Scan convocado_da_segunda_chamada … : expected undefined to be defined
```

O plano entra pelo `artefato` (só por escola e ano) e desce à aplicação pelo `atividade_aplicada_artefato_idx`, que não leva a turma; o caso exige o índice da aplicação com `escola_id` e `turma_id`. Reproduzido na máquina, sobre o banco acumulado: `npx vitest run --project integracao apps/api/src/tutor/tutor-trava-da-prova.int.test.ts -t "desce pela turma"` fica vermelho com a mesma mensagem.

## Fora desta correção

Nada.

## Causa

Empate de custo do planejador, o mesmo da `2026-12-01-explain-extensao`, agora no `artefato`, e não defeito da consulta nem dos índices. O caso semeia 4000 aplicações dentro de uma transação desfeita (`rollback`), com `artefato_id` aleatório, e **nenhum artefato**: a escola do teste tem só os artefatos que as outras suítes e a fixture criaram. Com o `artefato` quase vazio para aquela escola e ano, entrar por ele (poucas linhas) e ir às aplicações pelo `atividade_aplicada_artefato_idx` custa menos que descer pela turma, e o planejador escolhe isso; a escolha depende do que o banco acumulou (por isso o job da esteira, que começa vazio, caiu). A escola de verdade tem as duas tabelas cheias, e é aí que a turma (uma em quarenta) vence. O teste planejava um caso que a produção não tem.

## Teste que reproduz

`apps/api/src/tutor/tutor-trava-da-prova.int.test.ts › o Tutor travado por aluno durante a prova › a latência (regra 80, item 10) › a consulta principal de cada turno …` — o próprio teste: vermelho antes da mudança (a saída acima) e verde depois.

**Estabilidade (teste intermitente):** o caso rodado sozinho **dez vezes seguidas** sobre o banco acumulado: 10 de 10 verdes. O arquivo inteiro (30 casos) com `EDUCA_BANCO_NOVO=1`: verde.

## Correção

Só o teste. Dentro da transação que o `finally` já desfaz, a escola ganha também os **4000 artefatos** que as 4000 aplicações citam (uma única instrução com `with`: gera os ids, insere os artefatos e as aplicações apontando para eles), e o `analyze` passa a incluir o `artefato`. Cada artefato nasce na turma da sua aplicação (uma em quarenta é a do teste), como numa escola real. O volume só prova se existe: o `expect` exige as duas contagens (4000 artefatos e 4000 aplicações) antes de ler o plano. O comentário diz que o `analyze` dentro da transação desfeita deixa as estimativas das duas tabelas maiores até o próximo autovacuum. Nada fica no banco. A prova não afrouxa: continua exigindo o índice da aplicação com a turma e nenhuma varredura sequencial dela.

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| revisor-geral (2ª) | Linha 483 do teste: "maiores que a real" deveria ser "maiores que as reais" | Sem aplicar: só redação de comentário, e quem aprovou não reabre ciclo. Corrigível na próxima vez que o arquivo for tocado. |
| revisor-geral (2ª) | A seção "Causa" descreve o teste antes da correção no presente ("nenhum artefato"); dizer "semeava" | Sem aplicar: o título e a "Origem" já situam o antes; só redação. |
| test-engineer (2ª) | "Recomendações sem aplicar" dizia "Nenhuma ainda."; poderia dizer "Nenhuma" | Substituída por esta tabela. |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-12-01 23:36:27 | 2026-12-01 23:36:42 | `tenancy-guardian` | 1 | APROVADO | a1567ee847f09e3fc |
| 2026-12-01 23:36:28 | 2026-12-01 23:36:43 | `privacy-guardian` | 1 | APROVADO | aed51d70a604c8019 |
| 2026-12-01 23:36:24 | 2026-12-01 23:36:50 | `revisor-geral` | 1 | APROVADO | a29560daa4de78d33 |
| 2026-12-01 23:36:29 | 2026-12-01 23:36:50 | `conformidade-reviewer` | 1 | APROVADO | ab151556d06d1c12d |
| 2026-12-01 23:36:26 | 2026-12-01 23:36:53 | `infra-guardian` | 1 | APROVADO | abf48445a016e1e75 |
| 2026-12-01 23:36:23 | 2026-12-01 23:37:13 | `test-engineer` | 1 | APROVADO | a06a8d6a89a89ccbe |
| 2026-12-01 23:47:04 | 2026-12-01 23:47:19 | `revisor-geral` | 2 | APROVADO | adf93c7a4ff0edfba |
| 2026-12-01 23:47:02 | 2026-12-01 23:47:32 | `test-engineer` | 2 | APROVADO | a5a0f6a6f9b39516c |
