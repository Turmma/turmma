# Correção — o `esperarNaTrava` conta a chamada parada no gatilho de teste como se fosse a segunda, e a corrida roda em sequência sem saber

**Origem:** retrospectiva da F11 (`TODO.md`, "Da retrospectiva da F11", P3); achado do `test-engineer` na 4.0 de `agentes`
**Subagentes obrigatórios:** `test-engineer`, `infra-guardian`, `revisor-geral`, `tenancy-guardian`, `privacy-guardian`, `conformidade-reviewer`

## Sintoma

Nas corridas que param a primeira chamada num `WriteBlockTrigger` e esperam a segunda com `esperarNaTrava(pool, padrao)`, a espera
termina antes de a segunda chegar ao banco. O teste solta o gatilho, as duas rodam uma depois da outra, e o caso passa sem provar a
corrida (regra 80, item 7).

## Fora desta correção

nada

## Causa

O gatilho de teste para a escrita com `pg_advisory_xact_lock_shared`, e o `pg_stat_activity` mostra essa espera como
`wait_event_type = 'Lock'` (`wait_event = 'advisory'`), com a consulta da própria escrita. Como a primeira e a segunda chamada rodam a
mesma consulta, o padrão casa com a primeira, e `quantos = 1` já está satisfeito.

## Teste que reproduz

`apps/api/test/write-block-trigger.int.test.ts` › `só a parada no gatilho não conta; a segunda, esperando a linha dela, é a única contada`.
Vermelho antes (`expected 1 to be +0`: a chamada parada no gatilho era contada), verde depois. Os outros dois casos do arquivo
guardam o outro lado: a trava consultiva do código continua contando, e quem já passou pelo gatilho solto (e ainda tem a trava dele
até o fim da transação) também.
O arquivo rodou sozinho dez vezes seguidas: 10 de 10.

## Correção

`contarNaTrava`, nova em `apps/api/test/write-block-trigger.ts` e usada por `esperarNaTrava`, deixa de fora o backend que **espera**
a trava consultiva de classe `CLASSE_DA_PARADA` (a do `WriteBlockTrigger`). O `TODO.md` sugeria ignorar todo `wait_event = 'advisory'`:
isso esconderia a segunda chamada que espera numa trava consultiva do código (convite da escola, vínculo da aula), e há corridas que
esperam exatamente nela. Para a chamada parada no gatilho já existe o `esperarParadas`.

**Os seis usos do `TODO.md`** (`operacao-funcoes.int.test.ts:545` e `painel-escrita.int.test.ts:167, :192, :255, :790, :813`) pedem
um, e passam com o ajudante corrigido: a segunda chamada de fato chega à trava. Não mudaram.

**Mesmo padrão.** Rodados os 74 arquivos `*.int.test.ts` que chamam `esperarNaTrava`: 35 esperas pediam 2 contando a chamada parada
como uma delas, e passaram a pedir 1, com o comentário acertado. Os outros usos com 2 (`introducao`, `contestacao` :405,
`acesso-da-turma` :643, `gravar-planilha-alunos`, `desligamento-pela-planilha`) têm duas esperas de verdade e não mudaram.
Os contadores escritos à mão no próprio teste, fora do ajudante, foram conferidos nos arquivos com `WriteBlockTrigger`: os de
`gabarito-corridas`, `contestacao` e `recusa` já pedem 2; os de `recorrecao`, `substituicao`, `virada-do-ano`,
`ativacao-under-lock`, `prova-online-aluno` e `material-envio-orfao` têm padrão que não casa com a instrução parada no gatilho.

Depois da troca, os 27 arquivos que tinham caído, mais o teste do ajudante, passaram (28 arquivos, 863 casos). Entre eles
`expurgo-da-escola`, cujo caso do lote com cascata, que não usa o ajudante, tinha estourado os 60 s na primeira rodada.

## Mutações

--faltando: 0 linhas (4 blocos, 0 motivos)

O ajudante é código de teste, fora do que o `--faltando` lê; os quatro blocos cobrem a cláusula nova. Sem bloco,
`l.locktype = 'advisory'` e `l.objsubid = 2`: só a distinguem de outro tipo de trava que tivesse o mesmo número.

```mutacao
arquivo: apps/api/test/write-block-trigger.ts
teste: apps/api/test/write-block-trigger.int.test.ts › só a parada no gatilho não conta; a segunda, esperando a linha dela, é a única contada
falha: contarNaTrava(pool, PADRAO)).toBe(0)
-        and not exists (select 1 from pg_locks l where l.pid = a.pid and not l.granted and l.locktype = 'advisory' and l.classid = $2 and l.objsubid = 2)`,
+        and not exists (select 1 from pg_locks l where l.pid = a.pid and not l.granted and l.locktype = 'advisory' and l.classid = $2 and l.objsubid = 2 and false)`,
```

```mutacao
arquivo: apps/api/test/write-block-trigger.ts
teste: apps/api/test/write-block-trigger.int.test.ts › a trava consultiva que não é a do gatilho conta: a segunda chamada pode esperar numa trava do código
falha: await esperarNaTrava(pool, `%as ${tabela}%`)
-        and not exists (select 1 from pg_locks l where l.pid = a.pid and not l.granted and l.locktype = 'advisory' and l.classid = $2 and l.objsubid = 2)`,
+        and not exists (select 1 from pg_locks l where l.pid = a.pid and not l.granted and l.locktype = 'advisory' and (l.classid = $2 or true) and l.objsubid = 2)`,
```

```mutacao
arquivo: apps/api/test/write-block-trigger.ts
teste: apps/api/test/write-block-trigger.int.test.ts › quem já passou pelo gatilho solto e espera noutra trava conta: ainda ter a trava do gatilho não é estar parado nele
falha: await esperarNaTrava(pool, `%depois_${tabela}%`)
-        and not exists (select 1 from pg_locks l where l.pid = a.pid and not l.granted and l.locktype = 'advisory' and l.classid = $2 and l.objsubid = 2)`,
+        and not exists (select 1 from pg_locks l where l.pid = a.pid and (not l.granted or true) and l.locktype = 'advisory' and l.classid = $2 and l.objsubid = 2)`,
```

```mutacao
arquivo: apps/api/test/write-block-trigger.ts
teste: apps/api/test/write-block-trigger.int.test.ts › só a parada no gatilho não conta; a segunda, esperando a linha dela, é a única contada
falha: await esperarNaTrava(pool, PADRAO)
-        and not exists (select 1 from pg_locks l where l.pid = a.pid and not l.granted and l.locktype = 'advisory' and l.classid = $2 and l.objsubid = 2)`,
+        and not exists (select 1 from pg_locks l where not l.granted and l.locktype = 'advisory' and l.classid = $2 and l.objsubid = 2)`,
```

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| revisor-geral (1ª) | `.claude/skills/criar-tasks/task-template.md:202-203`, item 10 (b), ainda diz que "`esperarNaTrava` conta também quem segura a trava". Sugestão: dizer que a parada no gatilho não conta (para ela há o `esperarParadas`), que se pede só o número de chamadas na fila, e que os contadores escritos à mão continuam contando a parada | `TODO.md`: a correção não toca o template do processo. Registre a entrada com o texto da recomendação |
| revisor-geral (1ª), infra-guardian (1ª), test-engineer (1ª) | Contadores à mão em `contestacao.int.test.ts:111`, `recusa.int.test.ts:598` e `gabarito-corridas.int.test.ts:46` ainda contam a parada no gatilho; migrar para `contarNaTrava`, pedindo 1 | `TODO.md`, para a próxima tarefa que tocar esses arquivos: estão corretos e comentados, a troca muda como três corridas esperam (não é só texto) e o `gabarito-corridas` não é desta correção |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-12-22 11:32:19 | 2026-12-22 11:32:33 | `tenancy-guardian` | 1 | APROVADO | a3964e4900c709a74 |
| 2026-12-22 11:32:24 | 2026-12-22 11:32:35 | `privacy-guardian` | 1 | APROVADO | a7d1184b4d4adef0e |
| 2026-12-22 11:32:28 | 2026-12-22 11:32:50 | `conformidade-reviewer` | 1 | APROVADO | a321c3b1aa274349a |
| 2026-12-22 11:32:15 | 2026-12-22 11:33:00 | `revisor-geral` | 1 | APROVADO | aaa2fdad69f5b3c60 |
| 2026-12-22 11:32:10 | 2026-12-22 11:33:14 | `infra-guardian` | 1 | APROVADO | a012fd2589c7650c8 |
| 2026-12-22 11:32:05 | 2026-12-22 11:33:54 | `test-engineer` | 1 | APROVADO | abe7e34ba0d05ec60 |
| 2026-12-22 11:58:40 | 2026-12-22 11:58:53 | `revisor-geral` | 2 | APROVADO | a5201ae01a5dce09c |
