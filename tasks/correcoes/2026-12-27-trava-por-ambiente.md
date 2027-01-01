# Correção — duas corridas da integração no mesmo ambiente de teste se cruzam

**Origem:** retro da F7 (`tasks/prd-chat-e-ferramentas-professor/retro.md`), M2; `TODO.md`, "Da retrospectiva da F7", 2º item.
**Subagentes obrigatórios:** `revisor-geral`, `test-engineer`, `infra-guardian`, `tenancy-guardian`, `privacy-guardian`, `conformidade-reviewer`
<!-- Quem dita os guardiões é o Orquestrador, no pedido, e a Mesa confere a linha contra os arquivos alterados. -->

## Sintoma

Revisores rodando a integração ao mesmo tempo, na mesma pilha de teste, veem de 2 a 21 falhas que somem quando cada um roda
sozinho. O despachante de uma corrida pega o job da outra em `job_registro`.

## Fora desta correção

nada

## Causa

`tools/testes/integracao.setup.ts`, o `globalSetup` da integração e da infra, não sabe de outra corrida: as duas sobem o mesmo
projeto compose e escrevem no mesmo banco e no mesmo Redis. O `fileParallelism: false` do `vitest.config.ts` só vale dentro de
uma corrida. A fila de carga (`tools/ci/fila-de-carga.ts`) só cobre o portão, o e2e e o encontro: o `npx vitest run` digitado
não passa por ela. E com `EDUCA_BANCO_NOVO=1` a segunda corrida derrubaria o banco da primeira (`down --volumes`).

## Teste que reproduz

- `tools/testes/integracao.setup.test.ts` › "subirInfra: a trava do ambiente de teste" (6 casos vermelhos antes da mudança no
  `globalSetup`).
- `tools/testes/trava-do-ambiente.test.ts` › "a segunda corrida no mesmo ambiente diz que espera e só entra depois de a
  primeira sair", contra o `flock` de verdade.
- A evidência do sintoma, com o `globalSetup` do HEAD: duas corridas juntas no ambiente 3, sobre
  `assistente.int.test.ts` e `slots.int.test.ts` (155 casos, que sozinhos passam), deram **29 e 15 falhas** (a primeira
  medição, interrompida, deu 11 e 13).

## Correção

- `tools/testes/trava-do-ambiente.ts` (novo): uma trava `flock` por projeto compose, em `/tmp/<projeto>-integracao.lock`. Quem
  segura é um `flock` com um `cat` preso à entrada que a corrida escreve: sai no `soltar` ou quando o processo morre de
  qualquer jeito. A segunda corrida diz que espera, e depois quanto esperou. Quem já roda por dentro de quem tem a trava
  passa (a segunda `globalSetup` da mesma corrida e as corridas das mutações): a variável leva o pid do dono, e só vale se o
  `/proc/locks` confirma que ele segura aquela trava.
- `tools/testes/integracao.setup.ts`: toma a trava antes do primeiro `docker` (o `down` do banco novo derrubaria o banco da
  outra), solta na hora se a subida falha, e devolve o `soltar` como encerramento do `globalSetup`. Vale para os projetos
  `integracao` e `infra`.
- `tools/processo/portao-local.ts`: com mutação de integração ou de infra, o portão toma a trava antes de todas. A mutada tem
  prazo curto (no mínimo 60 s), e a espera contaria nele: a mutação seria recusada como se o teste travasse.
- `tools/ci/fila-de-carga.ts`: só exporta o `inodeDaTrava`, que a trava nova reusa.
- `README.md` e `docs/guia-do-desenvolvedor.md`: uma corrida por vez em cada ambiente.
- A trava não cobre o ambiente inteiro: o e2e, a vitrine, o `down` de `ci:integracao` e `ci:infra` e o `stop` dos workers do
  portão ficam fora (`TODO.md`, "Da correção trava-por-ambiente").

### Quanto a rodada alonga

Ambiente 3, banco limpo, `assistente.int.test.ts` e `slots.int.test.ts` (155 casos):

| Cenário | Antes | Depois |
|---|---|---|
| uma corrida sozinha | 45,7 s, 155 passam | 48,6 s, 155 passam |
| duas juntas, no mesmo ambiente | 143,0 s, com 29 e 15 falhas | 89,1 s, 155 passam nas duas; a segunda espera 43 a 45 s |

- Com o ambiente livre o custo é o de subir um processo.
- A segunda corrida espera a duração inteira da primeira; com N corridas, a última espera a soma das anteriores. Neste
  conjunto o par terminou antes do que em paralelo, porque a disputa alongava as duas. Não medi com a integração inteira.
- O `npm run test` junta unidade e integração numa corrida, e o `globalSetup` roda antes dos testes: segura o ambiente do
  começo ao fim, a unidade incluída (conferido com um caso de unidade que olha a trava).
- Quem precisa rodar ao mesmo tempo usa outro número de ambiente (`EDUCA_AMBIENTE_TESTE`).

### Conferido com o Vitest de verdade

- `kill -9` na corrida que segura: os processos filhos dela saem em menos de 1 s, e a que esperava pega a vez em 0,5 s.
- `SIGINT` na que espera: ela sai e não fica `flock` na fila.
- Corrida vermelha: sai 1 e a trava fica livre.

Depois da 1ª rodada, os casos que esperam outra corrida soltam a trava por sinal do teste, e não por tempo, e o Ctrl-C em quem
espera tem caso. `trava-do-ambiente.test.ts` rodado sozinho dez vezes seguidas: 10 de 10 verdes.

## Mutações

--faltando: 11 linhas (25 blocos, 3 motivos)

Sem bloco:

- `argumentos[0] ?? ''`, linha que já existia e só mudou de recuo, no texto do erro do compose.
- `dono.stdin.on('error', () => {})`, em `esperarAVez`: é necessária (numa cópia sem ela, o `test-engineer` viu 2 exceções não
  tratadas em 30 tentativas com a trava que não abre), mas o teste só a pegaria às vezes.
- `dono.once('error', rejeitar)`, em `esperarAVez`: só dispara se o `flock` sumir entre a sondagem e o `spawn`.

```mutacao
arquivo: tools/testes/trava-do-ambiente.ts
teste: tools/testes/trava-do-ambiente.test.ts › a trava que não abre é erro
-    return false
+    throw new Error('sem o catch')
```

```mutacao
arquivo: tools/processo/portao-local.ts
teste: tools/processo/portao-local.test.ts › espera a outra corrida antes da primeira mutação
falha: toContain(ESPERANDO)
-  if (mutacaoNoAmbiente(lerMutacoes(textoDoDocumento).mutacoes)) await tomarTravaDoAmbiente(arquivoDaTrava(PROJETO_TESTE))
```

```mutacao
arquivo: tools/processo/portao-local.ts
teste: tools/processo/portao-local.test.ts › a mutação de unidade não espera por ambiente nenhum
falha: not.toContain(ESPERANDO)
-  if (mutacaoNoAmbiente(lerMutacoes(textoDoDocumento).mutacoes)) await tomarTravaDoAmbiente(arquivoDaTrava(PROJETO_TESTE))
+  await tomarTravaDoAmbiente(arquivoDaTrava(PROJETO_TESTE))
```

```mutacao
arquivo: tools/processo/sequencia-do-portao.ts
teste: tools/processo/portao-local.test.ts › integração e infra rodam no compose de teste
-  return mutacoes.some((mutacao) => ['integracao', 'infra'].includes(tipoDoTeste(mutacao.teste) ?? ''))
+  return mutacoes.some((mutacao) => ['integracao'].includes(tipoDoTeste(mutacao.teste) ?? ''))
```

```mutacao
arquivo: tools/testes/integracao.setup.ts
teste: tools/testes/integracao.setup.test.ts › toma a trava deste ambiente antes de qualquer
falha: not.toHaveBeenCalled
-  const soltar = await tomarTravaDoAmbiente(arquivoDaTrava(PROJETO_TESTE))
+  const soltar = tomarTravaDoAmbiente(arquivoDaTrava(PROJETO_TESTE))
```

```mutacao
arquivo: tools/testes/integracao.setup.ts
teste: tools/testes/integracao.setup.test.ts › solta a trava quando a subida falha
-    await soltar()
```

```mutacao
arquivo: tools/testes/integracao.setup.ts
teste: tools/testes/integracao.setup.test.ts › o que solta é o encerramento da corrida
   }
-  return soltar
+  return async () => {}
```

```mutacao
arquivo: tools/testes/integracao.setup.ts
teste: tools/testes/integracao.setup.test.ts › solta a trava quando a subida falha
-      if (resultado.status !== 0) {
+      if (resultado.status === 99) {
```

```mutacao
arquivo: tools/testes/integracao.setup.ts
teste: tools/testes/integracao.setup.test.ts › na integração recusa com worker de pé
-    if (projeto?.name !== NOME_DO_PROJETO_DA_INFRA) recusarJobDePe({ ps: listarServicosDePe, servicosDeJob: servicosDeJob(), docker: ['docker', ...ARGUMENTOS_COMPOSE] })
```

```mutacao
arquivo: tools/testes/trava-do-ambiente.ts
teste: tools/testes/trava-do-ambiente.test.ts › um arquivo por ambiente de teste
-  return process.env[VARIAVEL_DO_ARQUIVO_DA_TRAVA] ?? `/tmp/${projeto}-integracao.lock`
+  return `/tmp/${projeto}-integracao.lock`
```

```mutacao
arquivo: tools/testes/trava-do-ambiente.ts
teste: tools/testes/trava-do-ambiente.test.ts › o dono herdado que não segura esta trava
-    return donosDoTravamento(readFileSync('/proc/locks', 'utf8'), inodeDaTrava(caminho)).has(dono)
+    return dono > 0
```

```mutacao
arquivo: tools/testes/trava-do-ambiente.ts
teste: tools/testes/trava-do-ambiente.test.ts › a mesma corrida que pede de novo passa
-  if (jaEstaPorDentro(caminho)) return nadaASoltar
```

```mutacao
arquivo: tools/testes/trava-do-ambiente.ts
teste: tools/testes/trava-do-ambiente.test.ts › a trava que não abre é erro
-    dono.once('exit', (codigo, sinal) => rejeitar(new Error(`Não foi possível tomar a trava do ambiente de teste em ${caminho}: o flock saiu com ${String(codigo ?? sinal)}.`)))
+    dono.once('exit', (codigo, sinal) => rejeitar(new Error(`Não foi possível tomar a trava do ambiente de teste em ${caminho}: o flock saiu com ${String(sinal)}.`)))
```

```mutacao
arquivo: tools/testes/trava-do-ambiente.ts
teste: tools/testes/trava-do-ambiente.test.ts › a segunda corrida no mesmo ambiente diz que espera
-    dono.stdout.once('data', () => resolver())
+    resolver()
```

```mutacao
arquivo: tools/testes/trava-do-ambiente.ts
teste: tools/testes/trava-do-ambiente.test.ts › sem o flock na máquina
-  if (sondagem.error) {
+  if (sondagem.signal) {
```

```mutacao
arquivo: tools/testes/trava-do-ambiente.ts
teste: tools/testes/trava-do-ambiente.test.ts › a trava que não abre é erro
falha: not.toContain(ESPERANDO)
-  const ocupada = sondagem.status === 1
+  const ocupada = sondagem.status !== 0
```

```mutacao
arquivo: tools/testes/trava-do-ambiente.ts
teste: tools/testes/trava-do-ambiente.test.ts › a segunda corrida no mesmo ambiente diz que espera
-  if (ocupada) {
+  if (!ocupada) {
```

```mutacao
arquivo: tools/testes/trava-do-ambiente.ts
teste: tools/testes/trava-do-ambiente.test.ts › a segunda corrida no mesmo ambiente diz que espera
-  if (ocupada) process.stdout.write(`\n✓ a vez do ambiente de teste chegou depois de ${String(Math.round((Date.now() - inicio) / 1000))} s.\n`)
```

```mutacao
arquivo: tools/testes/trava-do-ambiente.ts
teste: tools/testes/trava-do-ambiente.test.ts › com o ambiente livre não fala de espera
falha: not.toContain('a vez do ambiente')
-  if (ocupada) process.stdout.write(`\n✓ a vez do ambiente de teste chegou depois de ${String(Math.round((Date.now() - inicio) / 1000))} s.\n`)
+  process.stdout.write(`\n✓ a vez do ambiente de teste chegou depois de ${String(Math.round((Date.now() - inicio) / 1000))} s.\n`)
```

```mutacao
arquivo: tools/testes/trava-do-ambiente.ts
teste: tools/testes/trava-do-ambiente.test.ts › a corrida aberta por dentro
-  process.env[VARIAVEL_DO_DONO_DA_TRAVA] = String(dono.pid)
```

```mutacao
arquivo: tools/testes/trava-do-ambiente.ts
teste: tools/testes/trava-do-ambiente.test.ts › o dono que morre antes da hora
     dono.stdin.end()
-    await saiu
+    await once(dono, 'exit')
```

```mutacao
arquivo: tools/testes/trava-do-ambiente.ts
teste: tools/testes/trava-do-ambiente.test.ts › a corrida que acaba sem chamar
-  dono.stdout.destroy()
```

```mutacao
arquivo: tools/testes/trava-do-ambiente.ts
teste: tools/testes/trava-do-ambiente.test.ts › a corrida que acaba sem chamar
-  dono.unref()
```

```mutacao
arquivo: tools/testes/trava-do-ambiente.ts
teste: tools/testes/trava-do-ambiente.test.ts › o `soltar` só volta depois de o dono sair
-    dono.ref()
```

```mutacao
arquivo: tools/testes/trava-do-ambiente.ts
teste: tools/testes/trava-do-ambiente.test.ts › o `soltar` solta na hora
-    dono.stdin.end()
```

## Onde parou

01/01/2027: o portão da tarefa ficou vermelho em `guarda:dependencias` (`npm audit`: `ws` 8.x, gravidade alta, sob `engine.io` e
`socket.io-adapter`), com `package.json` e `package-lock.json` iguais ao HEAD. Divergência `portão` enviada ao Orquestrador. Tipos,
lint e segredo passaram; a unidade, o teste do hook e as mutações não chegaram a rodar no portão (as 24 mutações foram conferidas
à parte, todas vermelhas). Falta: portão, rodada na Mesa e commit.

01/01/2027, retomada: o `ws` foi resolvido pela correção `2026-12-27-ws-alta-no-audit` (`79533bae`, nesta branch). O portão da
tarefa passou (tipos, lint, segredo, dependências, unidade inteira com 14523 casos, o teste do hook com 52 e as 24 mutações
vermelhas). Falta: rodada na Mesa e commit. O `TODO.md` leva também as linhas daquela correção, e o corpo do commit tem de
dizer isso (ordem da 1ª rodada, item 4).

1ª rodada: reprovada só pelo `test-engineer`; ordem `.processo/ordens/2026-12-27-trava-por-ambiente-r1.md` aplicada, portão da
tarefa verde (14524 casos de unidade, 52 do hook, 25 mutações vermelhas). Falta: 2ª rodada e commit.

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| revisor-geral, 1ª | Abrir o dono da trava com `detached: true` | Recusada: muda como o dono é aberto, que é comportamento. Aplicada a alternativa do próprio revisor, o limite no cabeçalho (item 2) |
| infra-guardian, 1ª | Tomar a trava em `executarTestesComInfra`, do `up` ao `down` | `TODO.md` (item 6): muda comportamento, em `tools/ci/compose.ts`, que esta correção não toca |
| infra-guardian, 1ª | Tomar a trava antes de parar os workers no portão | `TODO.md` (item 6): muda a ordem dos passos do portão |
| revisor-geral, 2ª | O corpo do commit diz que as linhas do `ws` e do `bullmq` no `TODO.md` são da correção `2026-12-27-ws-alta-no-audit` | Corpo do commit: não muda arquivo |
| revisor-geral, 2ª | O `up` de `executarTestesComInfra` também roda fora da trava | `TODO.md`, item já registrado na 1ª rodada, que pede a trava "do `up` ao `down`": tratar os dois juntos |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2027-01-01 03:49:57 | 2027-01-01 03:50:12 | `privacy-guardian` | 1 | APROVADO | a7928c9a407fc658a |
| 2027-01-01 03:49:55 | 2027-01-01 03:50:20 | `tenancy-guardian` | 1 | APROVADO | a6e3a79d57cf1c5b7 |
| 2027-01-01 03:49:59 | 2027-01-01 03:50:28 | `conformidade-reviewer` | 1 | APROVADO | a58fd94662b92074a |
| 2027-01-01 03:49:49 | 2027-01-01 03:50:41 | `revisor-geral` | 1 | APROVADO | a342ed728257ded15 |
| 2027-01-01 03:49:51 | 2027-01-01 03:51:04 | `test-engineer` | 1 | REPROVADO | a69c69a81c6fcd7c0 |
| 2027-01-01 03:49:53 | 2027-01-01 03:51:05 | `infra-guardian` | 1 | APROVADO | ae03b0e2646f6abaa |
| 2027-01-01 04:04:42 | 2027-01-01 04:04:49 | `tenancy-guardian` | 2 | APROVADO | a299ac251e8c2fd0e |
| 2027-01-01 04:04:45 | 2027-01-01 04:04:54 | `privacy-guardian` | 2 | APROVADO | ad0dc7ac8f7da0b7a |
| 2027-01-01 04:04:36 | 2027-01-01 04:04:58 | `revisor-geral` | 2 | APROVADO | a88c0f9b28d1fb461 |
| 2027-01-01 04:04:49 | 2027-01-01 04:05:00 | `conformidade-reviewer` | 2 | APROVADO | aa005825b146d527a |
| 2027-01-01 04:04:39 | 2027-01-01 04:05:04 | `infra-guardian` | 2 | APROVADO | a1ea398b81dda5a57 |
| 2027-01-01 04:04:32 | 2027-01-01 04:05:06 | `test-engineer` | 2 | APROVADO | a851f249fd89e0f58 |
