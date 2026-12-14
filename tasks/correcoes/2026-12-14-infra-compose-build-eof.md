# Correção — o daemon do Docker do runner reinicia no meio da subida, e as quatro suítes de infra da fatia caem

**Origem:** esteira run 49221189998 (commit 7f712c5, job `infra 3/3`)
**Subagentes obrigatórios:** `test-engineer`, `infra-guardian`, `revisor-geral`, `tenancy-guardian`, `privacy-guardian`, `conformidade-reviewer`
<!-- Quem dita os guardiões é o Orquestrador, no pedido, e a Mesa confere a linha contra os arquivos alterados:
     quem corrige não escolhe quem o audita. test-engineer é obrigatório em toda correção, marcado ou não. `revisor-geral`, quando a correção passa
     do limite do passo 5: marque-o aqui. -->

## Sintoma
`docker compose up --detach --build --wait …` (`beforeAll` do `alertas.int.test.ts`) falhou com
`target despachante-2: failed to receive status: rpc error: code = Unavailable desc = error reading from server: EOF`, e as
quatro suítes da fatia caíram (`ECONNREFUSED 127.0.0.1:25442`, o Postgres).

## Fora desta correção
nada

## Causa
O daemon do Docker do runner reiniciou no meio da suíte. No log do job, às 05:42:28, o Postgres, o storage e os dois Redis
recebem o desligamento no mesmo décimo de segundo, sem nenhum comando do compose para isso. Dali vêm as duas falhas: o
`build` perde a conexão com o daemon (o EOF), e os contêineres ficam parados, porque nenhum tem `restart`; os três
arquivos seguintes não sobem a infra (ela é do `tools/ci/compose.ts`, uma vez, antes da suíte) e encontram a porta fechada.
O reinício é inferido dos logs dos serviços: o log do daemon do runner não vem no job. A causa é do runner, e não de
tarefa da spec.

## Teste que reproduz
`tools/testes/compose.test.ts` › `composeAssincronoOuFalha: o daemon do Docker que cai no meio da subida`, com a linha de
erro da execução 49221189998 e o `docker` falso (só o `spawn`). Vermelho antes: 3 casos (os da nova tentativa); os três
que proíbem repetir são provados pelas mutações. Estabilidade: 10 execuções seguidas do
arquivo sozinho, cada uma com os 14 casos verdes.
Os três últimos guardiões e o `revisor-geral` entraram porque o caminho `tools/testes/` os pede no hook.

## Correção
`composeAssincronoOuFalha` (`tools/testes/compose.ts`), por onde toda suíte de `infra/test` sobe com `--build`, repete o
`up` quando a falha é a perda do daemon (`failed to receive status: … Unavailable` do build, ou `Cannot connect to the
Docker daemon`), até 5 vezes, com 5 s antes de cada uma. Antes de repetir, sobe de novo `SERVICOS_INFRA`: a `api-1` não
declara os Redis nem o storage em `depends_on`, e é essa volta que impede a cascata nos arquivos seguintes. Nenhuma
asserção muda, e o que o teste prova continua igual: build quebrado (`failed to solve`), serviço `unhealthy` e comando
que não é `up` estouram na primeira tentativa. O erro nomeia o último comando que saiu: se é a infra religada que falha
(um `unhealthy`, por exemplo), é o `up` dela que aparece, e não o pedido.

**O que não cobre:** reinício do daemon fora de um `up` por essa função (no meio de um caso, entre dois arquivos, ou dentro
do `recriarDoZero`) continua vermelho. No meio de um caso, só repetindo o caso, o que afrouxaria a prova. E, quando o
daemon cai num `up` feito no meio de um caso, a nova volta religa toda a `SERVICOS_INFRA`, inclusive o serviço que o caso
parou de propósito (o `redis-fila` em `infra/test/jobs.int.test.ts`, o `redis-cache` no ensaio de alertas): só acontece com
o daemon caído, mas pode mudar sem aviso o estado que o caso montou.

**O mesmo padrão, conferido:** `up --build` aparece também em `tools/ci/prazo-do-e2e.ts` (etapa do e2e) e em
`infra/scripts/carga*.ts`. Não são teste que deixa outro arquivo sem infra: a etapa que falha encerra o job ou o cenário
com o erro do build. Não mudam. `composeOuFalha` (síncrono) não faz `--build` em nenhum uso.

## Mutações

--faltando: 5 linhas (12 blocos, 0 motivos)

As 5 linhas (o regex `DAEMON_PERDIDO`, os três termos do `if` que sai do laço e o `if (resultado.codigo !== 0) continue`)
são cobertas pelos blocos abaixo: rodada sobre este documento, a ferramenta não lista nenhuma.

```mutacao
arquivo: tools/testes/compose.ts
teste: tools/testes/compose.test.ts › o build que perde o daemon religa a infra e repete a subida
-const DAEMON_PERDIDO = /^target \S+: failed to receive status: rpc error: code = Unavailable|Cannot connect to the Docker daemon/m
+const DAEMON_PERDIDO = /Cannot connect to the Docker daemon/m
```

```mutacao
arquivo: tools/testes/compose.ts
teste: tools/testes/compose.test.ts › daemon que ainda não voltou gasta outra volta, sem tentar a subida sem a infra
-const DAEMON_PERDIDO = /^target \S+: failed to receive status: rpc error: code = Unavailable|Cannot connect to the Docker daemon/m
+const DAEMON_PERDIDO = /^target \S+: failed to receive status: rpc error: code = Unavailable/m
```

```mutacao
arquivo: tools/testes/compose.ts
teste: tools/testes/compose.test.ts › subida que passou não se repete, mesmo com a frase na saída
falha: toEqual([SUBIR_TUDO])
-    if (resultado.codigo === 0 || argumentos[0] !== 'up' || !DAEMON_PERDIDO.test(resultado.saida)) break
+    if (argumentos[0] !== 'up' || !DAEMON_PERDIDO.test(resultado.saida)) break
```

```mutacao
arquivo: tools/testes/compose.ts
teste: tools/testes/compose.test.ts › comando que não é `up` não se repete
falha: toEqual([['stop', 'api-1']])
-    if (resultado.codigo === 0 || argumentos[0] !== 'up' || !DAEMON_PERDIDO.test(resultado.saida)) break
+    if (resultado.codigo === 0 || !DAEMON_PERDIDO.test(resultado.saida)) break
```

```mutacao
arquivo: tools/testes/compose.ts
teste: tools/testes/compose.test.ts › build quebrado de verdade estoura na primeira tentativa
falha: toEqual([SUBIR_TUDO])
-    if (resultado.codigo === 0 || argumentos[0] !== 'up' || !DAEMON_PERDIDO.test(resultado.saida)) break
+    if (resultado.codigo === 0 || argumentos[0] !== 'up') break
```

```mutacao
arquivo: tools/testes/compose.ts
teste: tools/testes/compose.test.ts › daemon que ainda não voltou gasta outra volta, sem tentar a subida sem a infra
falha: toEqual([SUBIR_TUDO, SUBIR_A_INFRA, SUBIR_A_INFRA, SUBIR_TUDO])
-    if (resultado.codigo !== 0) continue
```

```mutacao
arquivo: tools/testes/compose.ts
teste: tools/testes/compose.test.ts › o build que perde o daemon religa a infra e repete a subida
-    comando = ['up', '--detach', '--wait', ...SERVICOS_INFRA]
+    comando = argumentos
```

```mutacao
arquivo: tools/testes/compose.ts
teste: tools/testes/compose.test.ts › daemon que não volta estoura depois das voltas, com a saída da última
-  for (let volta = 1; volta <= TENTATIVAS_COM_O_DAEMON_PERDIDO; volta++) {
+  for (let volta = 1; volta < TENTATIVAS_COM_O_DAEMON_PERDIDO; volta++) {
```

```mutacao
arquivo: tools/testes/compose.ts
teste: tools/testes/compose.test.ts › cada volta espera 5 s antes de chamar o `docker` de novo
falha: toEqual([SUBIR_TUDO])
-    await new Promise((resolver) => setTimeout(resolver, ESPERA_PELO_DAEMON_MS))
```

```mutacao
arquivo: tools/testes/compose.ts
teste: tools/testes/compose.test.ts › infra religada que falha por outro motivo estoura com o comando dela, sem repetir a subida pedida
-    throw new Error(`docker compose ${comando.join(' ')} falhou:\n${resultado.saida}`)
+    throw new Error(`docker compose ${argumentos.join(' ')} falhou:\n${resultado.saida}`)
```

```mutacao
arquivo: tools/testes/compose.ts
teste: tools/testes/compose.test.ts › subida repetida que falha estoura com o comando pedido, e não com o da infra
     if (resultado.codigo !== 0) continue
-    comando = argumentos
```

```mutacao
arquivo: tools/testes/compose.ts
teste: tools/testes/compose.test.ts › a frase do daemon no meio de uma linha do log não repete a subida
falha: toEqual([SUBIR_TUDO])
-const DAEMON_PERDIDO = /^target \S+: failed to receive status: rpc error: code = Unavailable|Cannot connect to the Docker daemon/m
+const DAEMON_PERDIDO = /target \S+: failed to receive status: rpc error: code = Unavailable|Cannot connect to the Docker daemon/m
```

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| `infra-guardian` (1ª) | Item no `TODO.md`: reinício do daemon fora de um `up` por essa função continua sem cobertura | `TODO.md`, seção "Infra e operação" (já registrado) |
| `infra-guardian` (1ª) | Conferir os timeouts de `metricas`, `jobs`, `alerta-da-eliminacao` e `alerta-de-classificacao-atrasada` | Recusada: conferido pela Mesa, nada a mudar. Os `beforeAll` com `up --build` por essa função têm 900_000 em `metricas`, `jobs`, `borda` e nos `alerta-*` |
| `privacy-guardian` (1ª) | A mensagem de erro repete a saída inteira; conferir o log de healthcheck se um dia um contêiner subir com seed no `--wait` | Recusada: a saída inteira no erro já existia antes desta correção, o seed é sintético (regra 20, item 17) e o próprio revisor a dá como inofensiva hoje |
| `test-engineer` (2ª) | Os blocos de `compose.ts:52`, `:71`, `:74`, do erro em `:78` e do laço não têm a linha `falha:` | Recusada: o próprio revisor confirma que "hoje todos caem pelo motivo certo", e a linha é opcional no formato (`tools/processo/mutacoes.ts`) |
| `test-engineer` (2ª) | "Vermelho antes: 3 casos" ainda fala da primeira versão; dizer que os casos novos são provados pelos blocos | Recusada: a contagem é do vermelho antes da correção, que continua sendo de 3 casos, e cada caso novo está nomeado num bloco de "Mutações" |
| `revisor-geral` (3ª) | A linha `--faltando: 5 linhas (12 blocos, 0 motivos)` e a frase logo abaixo parecem dizer o contrário uma da outra; dizer que a linha é a saída sem os blocos, ou tirá-la | Recusada: recomendação de revisor que aprovou, depois da primeira ordem. É só redação do documento da correção, e a frase logo abaixo já explica as 5 linhas e os blocos que as cobrem |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-12-14 08:12:07 | 2026-12-14 08:12:15 | `tenancy-guardian` | 1 | APROVADO | a145b98d5f665bec6 |
| 2026-12-14 08:12:08 | 2026-12-14 08:12:22 | `privacy-guardian` | 1 | APROVADO | a0a8d46c21de96be9 |
| 2026-12-14 08:12:09 | 2026-12-14 08:12:23 | `conformidade-reviewer` | 1 | APROVADO | aaf21442d53011c1c |
| 2026-12-14 08:12:04 | 2026-12-14 08:12:28 | `infra-guardian` | 1 | APROVADO | a817e8bb4bd4e918d |
| 2026-12-14 08:12:05 | 2026-12-14 08:12:52 | `revisor-geral` | 1 | APROVADO | a7163baa4d28c17d5 |
| 2026-12-14 08:12:03 | 2026-12-14 08:12:54 | `test-engineer` | 1 | REPROVADO | a69fbb521a775cca3 |
| 2026-12-14 08:31:03 | 2026-12-14 08:31:09 | `tenancy-guardian` | 2 | APROVADO | a633ab182c90f02d0 |
| 2026-12-14 08:31:05 | 2026-12-14 08:31:16 | `privacy-guardian` | 2 | APROVADO | a079a7176cfdb708a |
| 2026-12-14 08:31:07 | 2026-12-14 08:31:17 | `conformidade-reviewer` | 2 | APROVADO | aa1e63a103ee9f122 |
| 2026-12-14 08:30:59 | 2026-12-14 08:31:17 | `infra-guardian` | 2 | APROVADO | a6ce23337c852ee7d |
| 2026-12-14 08:31:01 | 2026-12-14 08:31:35 | `revisor-geral` | 2 | REPROVADO | a02b2ac224f7abd3e |
| 2026-12-14 08:30:57 | 2026-12-14 08:31:50 | `test-engineer` | 2 | APROVADO | adb6fef037d27ab65 |
| 2026-12-14 08:41:37 | 2026-12-14 08:41:57 | `revisor-geral` | 3 | APROVADO | a9adf48eafb3a2e0d |
