# Correção — o `EXPLAIN` do acompanhamento da prova escolhe o índice do vínculo pelo que o banco acumulou

**Origem:** portão da 1.0 de `correcao-e-atencao` (divergência de portão, `portao-1.0-r4.log`): `apps/api/src/atividade/extensao.int.test.ts`, o caso do `EXPLAIN`, cai sobre o banco que as outras suítes deixaram.
**Subagentes obrigatórios:** `test-engineer`, `infra-guardian`, `tenancy-guardian`, `privacy-guardian`, `conformidade-reviewer`
<!-- `infra-guardian` veio no PEDIDO do Orquestrador; o `test-engineer` é de toda correção; os outros três vieram do `portao-local.ts revisores`, que lista quem o caminho pede. -->

**Sem mutação:** só mudou arquivo de teste (`apps/api/src/atividade/extensao.int.test.ts`); nenhum código de produção, nenhuma migration, nenhum índice.

## Sintoma

`npx vitest run --project integracao apps/api/src/atividade/extensao.int.test.ts -t EXPLAIN`, sobre o banco de teste acumulado, cai em:

```
AssertionError: vinculo: Sort > Limit > Seq Scan pulso_da_api > Nested Loop > … > Hash Join > Index Scan vinculo vinculo_ativo_unico ((escola_id = …) AND (ano_letivo_id = …) AND (usuario_id = …)) > Hash > Index Scan atividade_aplicada … > Index Scan vinculo vinculo_ativo_unico ((escola_id = …) AND (ano_letivo_id = …)) > … : expected undefined to be defined
```

O vínculo entra pelo `vinculo_ativo_unico`, só por escola e ano (a turma fica como filtro), e o teste exigia o `vinculo_turma_idx`. Falha igual em duas execuções seguidas, com a 1.0 na árvore (reproduzido antes de ela sair) e sem ela.

## Fora desta correção

Nada: a 1.0 (44 arquivos) foi guardada fora da árvore antes da correção e volta depois (`.processo/ordens/explain-extensao-com-a-1.0-fora.md`).

## Causa

Empate de custo do planejador, o mesmo da `2026-11-28-extensao-explain-banco-acumulado`, agora no vínculo, e não defeito da consulta nem do índice. A consulta é `aplicação LEFT JOIN vínculo`, e a turma vem da **linha da aplicação**, não de uma constante: o planejador não tem como entrar pelo `(escola, ano, turma)` sem um laço aninhado parametrizado, e escolhe entre isso e ler os vínculos de `(escola, ano)` e filtrar a turma depois (`Hash Right Join` com o `vinculo_ativo_unico`, ou o mesmo índice por dentro do laço). A escola do teste tem duas turmas (a da prova e a `outraTurma` da fixture), com poucos alunos: as duas estratégias custam o mesmo, e o desempate sai das estatísticas da tabela, isto é, do que as outras suítes deixaram. Com o `hash` e o `merge` desligados o plano continuou no `vinculo_ativo_unico` (o laço aninhado também empata), o que confirma que não é questão do método de junção. Uma escola de verdade tem dezenas de turmas, e é aí que o `vinculo_turma_idx` custa muito menos. O teste planejava um caso que a produção não tem.

## Teste que reproduz

`apps/api/src/atividade/extensao.int.test.ts › a extensão de tempo e o acompanhamento da prova › acompanhar › o EXPLAIN da consulta do repository entra pelos índices: …` — o próprio teste: vermelho antes da mudança (duas execuções com a 1.0 na árvore e duas sem ela, sobre o banco acumulado) e verde depois.

**Estabilidade (teste intermitente):** o caso rodado sozinho **dez vezes seguidas** sobre o banco acumulado: 10 de 10 verdes. O arquivo inteiro (24 casos): verde sobre o acumulado e com `EDUCA_BANCO_NOVO=1`.

**Limite da estabilidade:** os 10 de 10 valem para o tamanho de hoje do banco de teste. O volume só desfaz o empate se a escola do teste entrar entre os valores mais comuns do `vinculo` depois do `analyze`: com uns 7 a 9 alunos confirmados por turma, são perto de 300 vínculos. Se a tabela de vínculos do banco acumulado crescer até a amostra do `analyze` mal pegar essas linhas, o empate pode voltar. Não foi provado sob carga; fica o registro para a retro.

## Correção

Só o teste. Dentro da transação que o `finally` já desfaz (`rollback`), antes do `analyze` e do `EXPLAIN`, a escola ganha as outras turmas que ela tem na produção: **40 turmas** (cópias da turma da prova, com nome `Turma de volume n`) e, em cada uma, o vínculo `confirmado` dos mesmos alunos da turma. A turma da prova passa a ser um quarenta e um avos dos vínculos da escola, e a escolha de índice deixa de ser empate. Nada fica no banco. O `analyze` passa a incluir a `turma`.

- O volume só prova se existe: `semearTurmasDoVolume` devolve `[rowCount das turmas, vínculos >= 40]` e o `expect` do volume (`...volumeDeTurmas`) exige `[40, true]`, para o empate não voltar calado se a turma ficar sem aluno confirmado. Os vínculos vão só para as turmas que o próprio caso criou (os ids vêm do `returning id` do primeiro `insert`, e não de um nome).
- A prova não afrouxa e **exige mais**: a tabela de índices continua pedindo o `vinculo_turma_idx` para o `vinculo` e nenhuma varredura sequencial, e o caso passa a exigir que a condição desse índice leve `escola_id`, `ano_letivo_id` e `turma_id` (antes só o nome do índice).
- O caso continua sem pedir banco novo: o volume independe do que as outras suítes deixaram.

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| test-engineer (1ª) | "A conferência `(vinculos.rowCount ?? 0) >= 40` é frouxa: ela aceita um único aluno confirmado. Se quiserem que o volume seja exato, podem conferir 40 vezes o número de confirmados da turma da prova." | Recusada. O revisor a deixa como opcional ("se quiserem"). Conferir o número exato acopla o caso ao tamanho da fixture de alunos, e o caso de turma sem aluno confirmado já fica coberto: o vínculo copia os alunos confirmados da turma, e com zero deles o `expect` do volume, que exige 40 turmas e ao menos 40 vínculos, falha. |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.
| 2026-12-01 19:06:24 | 2026-12-01 19:06:39 | `privacy-guardian` | 1 | APROVADO | a47de961d28c94040 |
| 2026-12-01 19:06:23 | 2026-12-01 19:06:41 | `tenancy-guardian` | 1 | APROVADO | aacf60f89bfbafb49 |
| 2026-12-01 19:06:25 | 2026-12-01 19:06:41 | `conformidade-reviewer` | 1 | APROVADO | af5151b05f3a9ea77 |
| 2026-12-01 19:06:22 | 2026-12-01 19:06:47 | `infra-guardian` | 1 | APROVADO | a90a756f4f4a2548c |
| 2026-12-01 19:06:21 | 2026-12-01 19:07:16 | `test-engineer` | 1 | APROVADO | acfcea29a6089f62a |
| 2026-12-01 19:18:02 | 2026-12-01 19:18:33 | `test-engineer` | 2 | APROVADO | a1eccbf5ccbba98b5 |
