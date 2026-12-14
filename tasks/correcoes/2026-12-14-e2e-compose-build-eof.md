# Correção — a subida do compose do job de e2e perde o daemon do Docker no meio do `up --build`, e a fatia cai antes do Playwright

**Origem:** esteira run 49249627180 (commit 0b0c7f6, job `e2e 2/13`)
**Subagentes obrigatórios:** `test-engineer`, `infra-guardian`, `revisor-geral`, `tenancy-guardian`, `privacy-guardian`, `conformidade-reviewer`
<!-- Quem dita os guardiões é o Orquestrador, no pedido, e a Mesa confere a linha contra os arquivos alterados:
     quem corrige não escolhe quem o audita. test-engineer é obrigatório em toda correção, marcado ou não. `revisor-geral`, quando a correção passa
     do limite do passo 5: marque-o aqui. -->

## Sintoma
A etapa "subir o ambiente completo" (`up --detach --build --wait`, de `tools/ci/prazo-do-e2e.ts`) falhou com
`target realtime-2: failed to receive status: rpc error: code = Unavailable desc = error reading from server: EOF`, 9 s depois
de o build começar, e o Playwright da fatia não rodou.

## Fora desta correção
nada

## Causa
A mesma da correção `2026-12-14-infra-compose-build-eof`, que só alcançou o `up` dos testes de infra
(`composeAssincronoOuFalha`): o `up --build` perde a conexão com o daemon do Docker do runner. A etapa do job de e2e roda o
`docker` direto (`etapaCompose`, `tools/ci/compose.ts`) e não repetia nada. A correção anterior a conferiu e a deixou de fora
("a etapa que falha encerra o job"): o que ela encerra é uma fatia da esteira por um tropeço do runner.

**O que o log desta execução não prova:** um reinício do daemon. Não havia contêiner de pé para registrar desligamento, o
`logs` e o `down` responderam cerca de 100 ms depois do EOF, e o `needrestart` do `playwright install --with-deps` não
reiniciou o Docker (50 s antes, adiou o `dbus` e o `networkd-dispatcher`). A assinatura é a da execução 49221189998; repetir
o `up` cobre a queda da conexão com ou sem reinício. A causa é do runner, e não de tarefa da spec.

## Teste que reproduz
`tools/ci/subida-do-compose.test.ts` › `a subida do e2e que perde o daemon é repetida, e o Playwright roda depois dela`,
com a lista de etapas do `ci:e2e` (`etapasDoE2e`), a linha de erro da execução 49249627180 e só o `spawn` falso. Vermelho
antes: 5 casos (repetição do e2e, a espera, o daemon que não volta, a subida da infra, e a saída no log, que antes não
passava pelo processo); os 3 que proíbem repetir passavam, e são provados pelas mutações.

## Correção
- A regra saiu de `tools/testes/compose.ts` para `tools/ci/daemon-perdido.ts` (`subirComODaemonDeVolta`), com o mesmo padrão
  de falha, as mesmas 5 repetições e a mesma espera de 5 s. `composeAssincronoOuFalha` a usa e continua religando a infra
  antes de repetir.
- `etapaCompose` passa toda etapa `up` por essa regra (`Etapa.rodar`, `tools/ci/executar.ts`): o `up --build` do e2e e o
  `up` da infra de `ci:integracao` e `ci:infra`. Repete o próprio comando, sem a subida da infra antes: a do e2e sobe o
  ambiente inteiro, e a outra é a própria infra. A saída continua no log, na hora, e também é guardada para a regra ler.
- As demais etapas (`logs`, `down`) seguem com a saída direto no log, sem repetição.

**O que continua provado:** `failed to solve`, serviço `unhealthy` e qualquer outra falha saem vermelhos na primeira
tentativa, com o código dela; o Playwright nunca é repetido; daemon que não volta sai vermelho depois das repetições.

**Na máquina:** a etapa `up` passa a escrever por um `pipe`, e o compose mostra o progresso em linhas corridas, e não no
painel do terminal.

**O que não cobre:** queda do daemon durante o Playwright ou no meio de um caso de infra (só repetindo o teste, o que
afrouxaria a prova), e os `up --build` de `infra/scripts/carga*.ts`, que não rodam na esteira. `TODO.md`, "Infra e operação".

Também não cobre o **tempo da fatia** com a subida repetida: no pior caso a etapa do e2e faz 6 `up --build` e espera 25 s
entre eles, e o orçamento de `tools/ci/prazo-do-e2e.ts` (`MINUTOS_FIXOS_DO_E2E = 4`) conta uma subida só. Com o EOF caindo
em segundos, como nas duas execuções, não pesa; se a queda vier no fim de um build longo, a fatia pode chegar perto do
`timeout-minutes` do job. Nenhum teste mede esse tempo.

## Mutações

--faltando: 0 linhas

```mutacao
arquivo: tools/ci/daemon-perdido.ts
teste: tools/ci/subida-do-compose.test.ts › a subida do e2e que perde o daemon é repetida, e o Playwright roda depois dela
-const DAEMON_PERDIDO = /^target \S+: failed to receive status: rpc error: code = Unavailable|Cannot connect to the Docker daemon/m
+const DAEMON_PERDIDO = /Cannot connect to the Docker daemon/m
```

```mutacao
arquivo: tools/ci/daemon-perdido.ts
teste: tools/testes/compose.test.ts › daemon que ainda não voltou gasta outra volta, sem tentar a subida sem a infra
-const DAEMON_PERDIDO = /^target \S+: failed to receive status: rpc error: code = Unavailable|Cannot connect to the Docker daemon/m
+const DAEMON_PERDIDO = /^target \S+: failed to receive status: rpc error: code = Unavailable/m
```

```mutacao
arquivo: tools/ci/daemon-perdido.ts
teste: tools/testes/compose.test.ts › a frase do daemon no meio de uma linha do log não repete a subida
falha: toEqual([SUBIR_TUDO])
-const DAEMON_PERDIDO = /^target \S+: failed to receive status: rpc error: code = Unavailable|Cannot connect to the Docker daemon/m
+const DAEMON_PERDIDO = /target \S+: failed to receive status: rpc error: code = Unavailable|Cannot connect to the Docker daemon/m
```

```mutacao
arquivo: tools/ci/daemon-perdido.ts
teste: tools/testes/compose.test.ts › subida que passou não se repete, mesmo com a frase na saída
falha: toEqual([SUBIR_TUDO])
-    if (resultado.codigo === 0 || argumentos[0] !== 'up' || !DAEMON_PERDIDO.test(resultado.saida)) break
+    if (argumentos[0] !== 'up' || !DAEMON_PERDIDO.test(resultado.saida)) break
```

```mutacao
arquivo: tools/ci/daemon-perdido.ts
teste: tools/testes/compose.test.ts › comando que não é `up` não se repete
falha: toEqual([['stop', 'api-1']])
-    if (resultado.codigo === 0 || argumentos[0] !== 'up' || !DAEMON_PERDIDO.test(resultado.saida)) break
+    if (resultado.codigo === 0 || !DAEMON_PERDIDO.test(resultado.saida)) break
```

```mutacao
arquivo: tools/ci/daemon-perdido.ts
teste: tools/ci/subida-do-compose.test.ts › build quebrado de verdade fica vermelho na primeira tentativa, com o código dele, e o Playwright não roda
falha: toEqual([SUBIR_TUDO])
-    if (resultado.codigo === 0 || argumentos[0] !== 'up' || !DAEMON_PERDIDO.test(resultado.saida)) break
+    if (resultado.codigo === 0 || argumentos[0] !== 'up') break
```

```mutacao
arquivo: tools/ci/daemon-perdido.ts
teste: tools/ci/subida-do-compose.test.ts › espera 5 s antes de repetir
falha: toHaveLength(1)
-    await new Promise((resolver) => setTimeout(resolver, ESPERA_PELO_DAEMON_MS))
```

```mutacao
arquivo: tools/ci/daemon-perdido.ts
teste: tools/ci/subida-do-compose.test.ts › daemon que não volta fica vermelho depois das cinco repetições, com o código da última
falha: toBe(3)
-  for (let volta = 1; volta <= TENTATIVAS_COM_O_DAEMON_PERDIDO; volta++) {
+  for (let volta = 1; volta < TENTATIVAS_COM_O_DAEMON_PERDIDO; volta++) {
```

```mutacao
arquivo: tools/ci/daemon-perdido.ts
teste: tools/testes/compose.test.ts › o build que perde o daemon religa a infra e repete a subida
-    if (antesDeRepetir !== null) {
+    if (antesDeRepetir === undefined) {
```

```mutacao
arquivo: tools/ci/daemon-perdido.ts
teste: tools/testes/compose.test.ts › daemon que ainda não voltou gasta outra volta, sem tentar a subida sem a infra
falha: toEqual([SUBIR_TUDO, SUBIR_A_INFRA, SUBIR_A_INFRA, SUBIR_TUDO])
-      if (resultado.codigo !== 0) continue
```

```mutacao
arquivo: tools/ci/daemon-perdido.ts
teste: tools/testes/compose.test.ts › subida repetida que falha estoura com o comando pedido, e não com o da infra
     }
-    comando = argumentos
```

```mutacao
arquivo: tools/testes/compose.ts
teste: tools/testes/compose.test.ts › daemon que não volta estoura depois das voltas, com a saída da última
-  if (codigo !== 0) {
+  if (codigo === -1) {
```

```mutacao
arquivo: tools/ci/compose.ts
teste: tools/ci/subida-do-compose.test.ts › comando que não é `up` não é repetido, mesmo com a frase na saída
falha: stdio: 'inherit'
-  if (argumentos[0] !== 'up') return etapa
```

```mutacao
arquivo: tools/ci/compose.ts
teste: tools/ci/subida-do-compose.test.ts › a subida do e2e que perde o daemon é repetida, e o Playwright roda depois dela
-      saida += parte.toString()
```

```mutacao
arquivo: tools/ci/compose.ts
teste: tools/ci/subida-do-compose.test.ts › o que o compose escreve continua no log do job, cada um no seu canal
-      destino.write(parte)
```

```mutacao
arquivo: tools/ci/compose.ts
teste: tools/ci/subida-do-compose.test.ts › `docker` que não nasce continua sendo falha
falha: toBe(127)
-    processo.on('error', () => resolver({ codigo: 127, saida }))
+    processo.on('error', () => resolver({ codigo: 0, saida }))
```

```mutacao
arquivo: tools/ci/compose.ts
teste: tools/ci/subida-do-compose.test.ts › `docker` morto por sinal continua sendo falha
falha: toBe(1)
-    processo.on('close', (codigo) => resolver({ codigo: codigo ?? 1, saida }))
+    processo.on('close', (codigo) => resolver({ codigo: codigo ?? 0, saida }))
```

```mutacao
arquivo: tools/ci/executar.ts
teste: tools/ci/subida-do-compose.test.ts › a subida do e2e que perde o daemon é repetida, e o Playwright roda depois dela
-  if (etapa.rodar !== undefined) return etapa.rodar()
```

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| revisor-geral (1ª), infra-guardian (1ª) | `tools/ci/executar.ts`: etapa com `rodar` ignora `comando`, `argumentos` e `ambiente` sem avisar (união no tipo, ou erro em `rodarEtapa`) | `TODO.md`, "Infra e operação": as duas saídas mudam o contrato de `Etapa` ou o comportamento de `rodarEtapa`, e hoje nenhuma etapa leva `rodar` e `ambiente` juntos |
| revisor-geral (1ª), infra-guardian (1ª) | `composeNoLog` guarda em memória a saída inteira do `up --build`; guardar só o fim, ou testar linha a linha | `TODO.md`, "Infra e operação", se o build ficar verboso: os dois dizem que hoje o tamanho é aceitável, e a troca muda o que a regra lê |
| conformidade-reviewer (1ª) | Queda do daemon durante o Playwright: tratar na triagem como infra, não como regressão de conformidade | Sem mudança no código: é orientação de triagem, e a falta de cobertura durante o Playwright já está em `TODO.md`, "Infra e operação" |
| `revisor-geral` (2ª) | A limitação do tempo da fatia está só no documento; merece uma linha em `TODO.md`, "Infra e operação", para quem mexer em `tools/ci/prazo-do-e2e.ts` a encontrar | `TODO.md`, "Infra e operação" |
| `test-engineer` (2ª) | "espera 25 s entre eles" dá a entender 25 s a cada intervalo; dizer "5 s antes de cada repetição, 25 s ao todo" | Recusada: recomendação de revisor que aprovou, depois da primeira ordem. O total está certo, e a espera de 5 s por repetição já está escrita na seção "Correção" do documento |
| `test-engineer` (2ª) | A linha da asserção nova em `tools/ci/subida-do-compose.test.ts` passa de 150 colunas; quebrar em duas | Recusada: recomendação de revisor que aprovou, depois da primeira ordem. É só formatação, e o lint do portão passa |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-12-14 09:41:36 | 2026-12-14 09:41:44 | `tenancy-guardian` | 1 | APROVADO | a192f88fe4dc127fd |
| 2026-12-14 09:41:38 | 2026-12-14 09:41:48 | `conformidade-reviewer` | 1 | APROVADO | a9f6a973eb55e07b2 |
| 2026-12-14 09:41:37 | 2026-12-14 09:41:49 | `privacy-guardian` | 1 | APROVADO | a8fedcb7ab29e08d9 |
| 2026-12-14 09:41:34 | 2026-12-14 09:42:11 | `revisor-geral` | 1 | APROVADO | aabde1222e37c5968 |
| 2026-12-14 09:41:31 | 2026-12-14 09:42:16 | `test-engineer` | 1 | APROVADO | adbdacacf6e131086 |
| 2026-12-14 09:41:33 | 2026-12-14 09:42:47 | `infra-guardian` | 1 | APROVADO | a030376f4a9e48896 |
| 2026-12-14 10:17:36 | 2026-12-14 10:18:02 | `test-engineer` | 2 | APROVADO | ac5e320558a7a9352 |
| 2026-12-14 10:17:52 | 2026-12-14 10:18:05 | `revisor-geral` | 2 | APROVADO | aba1cc095b8127360 |
