# Tarefa 11.0 — Dois Orquestradores conduzem sem se atropelar

**Funcionalidade:** specs-em-paralelo · **Depende de:** 2.0, 3.0, 4.0, 7.0
**Subagentes obrigatórios:** `infra-guardian`
**Porte:** grande

## Objetivo

Cada Orquestrador sabe qual spec é a dele, com a sua vigia e a sua limpeza, e os passos do `/seguir` dizem como conduzir duas specs.

## Contexto necessário

- `techspec.md` §9, §12 (dois Maestros); `prd.md` RF1, RF2, RF17, RF18
- `cenarios.md`, parte E: as linhas do `seguir/`, do `protocolo.md`, do `time.md` e da `vigia`
- `vigia.ts`; `contexto-inicial.sh`; os passos 6 e 9, com o comando da limpeza
- `maquina.ts parada` (1.0): o `maestri floor status` publica no andar do terminal que chama. O texto que manda usar a `parada` diz que ela roda num terminal do térreo
- A resposta do Orquestrador sobre dois terminais Maestro (`estado.md`). Não dá: o `PEDIDO de comando` entra no passo 11
- `SKILL.md`, `protocolo.md` e passo 6 somam 23.999 B, e o teto é 24.000
- Entrada do registro com `orquestrador` vazio é spec sem dono (o primeiro `abrir` da 2.0 a cria): os passos que registram o dono e a `vigia` a tratam assim
- `.claude/rules/40-testes.md`. Cada id da tabela de testes está no `cenarios.md`, parte B ou C, com a mutação que o derruba

## Subtarefas

- [x] 11.1 — **Primeiro**, os cortes que a parte E nomeia, medidos
- [x] 11.2 — O início de sessão: dono pelo terminal, a retro da que pousou, `limpeza-2.json`
- [x] 11.3 — `vigia.ts` e `vigia-pre-run.sh`: os pares das linhas, o Arquiteto e a vez do Validador do seu; com um só dono, como hoje
- [x] 11.4 — O passo 11; os passos 3, 6, 7, 9 e 10; `SKILL.md`, `protocolo.md`, `time.md` e a `vigia`
- [x] 11.5 — Testes

## Arquivos previstos

|Arquivo|Novo ou alterado|
|---|---|
|`tools/processo/vigia.ts`|alterado|
|`tools/processo/vigia.test.ts`|alterado|
|`tools/processo/vigia-pre-run.sh`|novo|
|`tools/processo/dois-orquestradores.int.test.ts`|novo|
|`tools/processo/harness/seguir.test.ts`|alterado|
|`.claude/hooks/contexto-inicial.sh`|alterado|
|`.claude/skills/vigia/SKILL.md`|alterado|
|`.claude/skills/seguir/SKILL.md`|alterado|
|`.claude/skills/seguir/protocolo.md`|alterado|
|`.claude/skills/seguir/time.md`|alterado|
|`.claude/skills/seguir/passos/3-time-e-andar.md`|alterado|
|`.claude/skills/seguir/passos/6-tarefa.md`|alterado|
|`.claude/skills/seguir/passos/7-paradas.md`|alterado|
|`.claude/skills/seguir/passos/9-vigia-e-contexto.md`|alterado|
|`.claude/skills/seguir/passos/10-avulsos.md`|alterado|
|`.claude/skills/seguir/passos/11-duas-specs.md`|novo|

## Testes que provam a regra

|Cenário|Tipo|O que prova|O que distingue|Caso|
|---|---|---|---|---|
|RF1.1|unidade|o passo 11 propõe a seguinte|cada frase|`seguir.test.ts` › `o repositório de hoje passa` e `$arquivo sem "$termo": vermelho` (os termos do passo 11)|
|RF2.1|validação|as horas da F7f no `estado.md`|—|não é caso de teste: as horas da F7f no `estado.md`, na validação|
|RF17.1|processo|a limpeza de um não conta para o outro|o arquivo de hoje|`dois-orquestradores.int.test.ts` › `cada terminal grava a feita no arquivo dele…`, `terminal recriado, com id novo…`, `a vigia de cada um acusa só a limpeza dele…`, `sem registro na máquina…`; `vigia.test.ts` › `de quem é a limpeza…`|
|RF17.2|unidade e processo|a rotina de cada dono|passo 6 e passo 9 em separado|`dois-orquestradores.int.test.ts` › `%s, com a troca que a linha de baixo manda` (um caso por passo) e `a spec, o andar e as rotinas…`; `seguir.test.ts` › `a linha do Orquestrador 2 longe do comando…`|
|RF17.3|processo|"a retro de `a`", e não `b`; sem dono, como hoje|o inverso; retro na `develop`|`dois-orquestradores.int.test.ts` › `a que pousou é a retro dela…`; `vigia.test.ts` › `a que pousou sem a retro na develop…` (os dois sentidos), `a retro na develop só tira a que pousou…` e, sem dono como hoje, `sem nenhum dono, nada a acrescentar`; `dois-orquestradores.int.test.ts` › `sem registro, e com papel, nada a mais`|
|RF17.4|unidade|quem acorda a vigia de `b`|par de `a`; par, Arquiteto e Validador de `b`|`vigia.test.ts` › `com outro dono, a vigia de `b` olha o par…` e `só o par de `a` trabalhando acorda…`; o Validador na vez de `b`, em `o Validador só conta para quem tem a vez`|
|RF17.5|unidade|Validador na vez de `a`: acorda|—|`vigia.test.ts` › `o Validador só conta para quem tem a vez`|
|RF17.6|processo|o pre-run acha terminal e andar|nenhum caminho de usuário|`dois-orquestradores.int.test.ts` › `o que parte é de %s…`, `sem nome de rotina vale a primeira…`, `o time do dono da rotina parado…`, `andar que não se sabe achar…`, `filtro que quebra…`, `quadro que não roda…`, `dono sem andar a olhar…`, `rotina que não está no routines.json…`, `nenhum caminho de usuário…`; `vigia.test.ts` › `o andar que o pre-run de cada um olha`|
|RF17.7|processo|o início diz a spec e o andar; sem registro, os donos|antes e depois do `dono`|`dois-orquestradores.int.test.ts` › `a spec, o andar e as rotinas…`, `terminal sem registro vê os donos…`, `sem registro, e com papel, nada a mais`|
|RF18.1|unidade|`vigia.test.ts` passa como está|—|`vigia.test.ts`, os casos de antes, sem mudança, com e sem `MAESTRI_TERMINAL_ID`|
|RF18.3|unidade|uma spec, só o Validador: não acorda|—|`vigia.test.ts` › `sem outro dono, o time todo: só o Validador na spec em validação não acorda`|
|Parte E|unidade|o termo de cada linha, e o comando citado existe|`segurar`, `parada`, `avulsa` e os quatro do pouso|`seguir.test.ts` › `as duas specs no texto`: `o repositório de hoje passa`, `$arquivo sem "$termo": vermelho`, `$arquivo com "$termo" de volta: vermelho` e `todo comando citado existe`|
|orçamento|unidade|os três arquivos em até 24.000 B|o caso de hoje|`seguir.test.ts` › `os três acima de 24.000 B: vermelho, e no limite exato ainda passa` e `o repositório de hoje passa` (hoje: 23.486 B)|

## Como testar

- **Início de sessão:** `vigia.test.ts › source clear, sem papel, no térreo: grava a feita agora e mantém a pedida` (`terreo`, `iniciar`)
- **Limpeza:** `› %s: roda no térreo, grava a pedida de agora e dispara a rotina` (`rodarOComando`)
- **Vigia:** `› com o time trabalhando e a limpeza em dia…` (`montar`, o `maestri` falso); a fixture com `Orquestrador 2` sai do `maestri list` real, recortada
- **Textos e bytes:** `seguir.test.ts › os três acima de 24.000 B…` e `REQUISITOS_DO_TEXTO`
- **Rodar:** `npx vitest run --project unidade tools/processo/vigia.test.ts tools/processo/harness/seguir.test.ts`
- **Armadilha:** o passo 6 não pode citar o passo 3 (`› o passo 3 quebrado em duas linhas…`)

## Autoconferência

As 13 perguntas do `task-template.md`, respondidas no plano.

## Fora do escopo desta tarefa

O passo 8 (7.0). O `arquiteto.md` e o `criar-tasks` (4.0). Os outros papéis (3.0).

## Divergências resolvidas nesta tarefa

|Divergência|Motivo|Onde está na spec|
|---|---|---|
|Spec sem dono conta como de outro só para quem registrou a sua com outro nome; sem nenhum outro dono, a vigia olha o time todo e o pre-run o primeiro andar de spec, como hoje|A spec sem dono é do `Orquestrador`; sem isso o `Orquestrador 2` olharia o time todo com a outra sem dono|`techspec.md` §9; `cenarios.md`, parte B, depois da tabela (RF17.4)|
|O par da linha de uma correção avulsa não é olhado pela vigia quando há outro dono: ela acorda com ele trabalhando|O registro não diz de quem é a avulsa; o erro é para o lado de acordar|`techspec.md` §9; `cenarios.md`, parte B, depois da tabela (RF17.4)|
|A fixture com `Orquestrador 2` é a saída real do `maestri list` com o bloco "You" trocado no teste|Ainda não há terminal `Orquestrador 2` para tirar a saída dele|`cenarios.md: não descreve`|
|"A retro" com a outra spec construindo está escrita no passo 11, e o passo 8 não aponta para ele|O passo 8 está fora do escopo desta tarefa, e a 7.0 não pôs o apontamento|`cenarios.md`, parte E, depois da tabela|
|Saiu do `arquiteto.md` a frase "Para a parada, vale este papel, e não o comando que o `protocolo.md` ainda cita", com o arquivo fora do escopo|O `TODO.md` (4.0, `revisor-geral`, 2ª) dá à 11.0 o item: a troca do `protocolo.md` deixou a frase falsa|`cenarios.md: não descreve`|

## Mutações

--faltando: 0 linhas (82 blocos, 0 motivos)

O `--faltando` só lê `.ts` e `.js`: o "0 linhas" não alcança o `vigia-pre-run.sh` nem o `contexto-inicial.sh`, conferidos à mão.
No `vigia-pre-run.sh`, as linhas que descobrem o CLI, o `node` e o socket (de "O Maestri é AppImage" até o `export MAESTRI_SOCKET`)
ficam sem mutação: dependem do AppImage montado em `/tmp`, do `nvm` no `HOME` e do socket de um Maestri aberto.

```mutacao
arquivo: tools/processo/vigia.ts
teste: tools/processo/vigia.test.ts › o nome vem do bloco
-  return /^You:\s*\n\s*- name: "([^"]+)"/m.exec(saidaDoList)?.[1] ?? ''
+  return /- name: "([^"]+)"/m.exec(saidaDoList)?.[1] ?? ''
```

```mutacao
arquivo: tools/processo/vigia.ts
teste: tools/processo/vigia.test.ts › só o número no fim do nome
-  const numero = / (\d+)$/.exec(nome)?.[1]
+  const numero = / (\d+)/.exec(nome)?.[1]
```

```mutacao
arquivo: tools/processo/vigia.ts
teste: tools/processo/vigia.test.ts › só o número no fim do nome
-  const numero = / (\d+)$/.exec(nome)?.[1]
+  const numero = /(\d+)$/.exec(nome)?.[1]
```

```mutacao
arquivo: tools/processo/vigia.ts
teste: tools/processo/vigia.test.ts › só o número no fim do nome
-  return numero === undefined ? '' : `-${numero}`
+  return `-${numero}`
```

```mutacao
arquivo: tools/processo/vigia.ts
teste: tools/processo/vigia.test.ts › o id do terminal no registro vale mais
-  registro.specs.find((spec) => spec.terminalId === terminalId && spec.orquestrador !== '')
+  registro.specs.find((spec) => spec.orquestrador !== '')
```

```mutacao
arquivo: tools/processo/vigia.ts
teste: tools/processo/vigia.test.ts › a sem dono não dá nome a ninguém
-  registro.specs.find((spec) => spec.terminalId === terminalId && spec.orquestrador !== '')
+  registro.specs.find((spec) => spec.terminalId === terminalId)
```

```mutacao
arquivo: tools/processo/vigia.ts
teste: tools/processo/vigia.test.ts › o id do terminal no registro vale mais
-  return donaDoTerminal(registro, terminalId)?.orquestrador ?? nomeNoMaestri
+  return nomeNoMaestri
```

```mutacao
arquivo: tools/processo/vigia.ts
teste: tools/processo/vigia.test.ts › com outro nome e nenhum dono registrado
-  const registrado = registro.specs.some((spec) => spec.orquestrador === eu)
+  const registrado = true
```

```mutacao
arquivo: tools/processo/vigia.ts
teste: tools/processo/vigia.test.ts › com outro nome e nenhum dono registrado
-  const semDonoEDeOutro = registrado && eu !== SEM_DONO
+  const semDonoEDeOutro = eu !== SEM_DONO
```

```mutacao
arquivo: tools/processo/vigia.ts
teste: tools/processo/vigia.test.ts › sem outro dono, o time todo
-  const semDonoEDeOutro = registrado && eu !== SEM_DONO
+  const semDonoEDeOutro = registrado
```

```mutacao
arquivo: tools/processo/vigia.ts
teste: tools/processo/vigia.test.ts › com outro nome e nenhum dono registrado
-  return registro.specs.some((spec) => (spec.orquestrador === '' ? semDonoEDeOutro : spec.orquestrador !== eu))
+  return registro.specs.some((spec) => (spec.orquestrador !== eu))
```

```mutacao
arquivo: tools/processo/vigia.ts
teste: tools/processo/vigia.test.ts › só o par de
-  return registro.specs.some((spec) => (spec.orquestrador === '' ? semDonoEDeOutro : spec.orquestrador !== eu))
+  return registro.specs.some((spec) => (spec.orquestrador === '' ? semDonoEDeOutro : false))
```

```mutacao
arquivo: tools/processo/vigia.ts
teste: tools/processo/vigia.test.ts › a spec sem dono é do
-const ehMinha = (spec: SpecRegistrada, eu: string): boolean => (spec.orquestrador || SEM_DONO) === eu
+const ehMinha = (spec: SpecRegistrada, eu: string): boolean => (spec.orquestrador) === eu
```

```mutacao
arquivo: tools/processo/vigia.ts
teste: tools/processo/vigia.test.ts › com outro dono, a vigia de
-const ehMinha = (spec: SpecRegistrada, eu: string): boolean => (spec.orquestrador || SEM_DONO) === eu
+const ehMinha = (spec: SpecRegistrada, eu: string): boolean => (SEM_DONO) === eu
```

```mutacao
arquivo: tools/processo/vigia.ts
teste: tools/processo/vigia.test.ts › com outro dono, a vigia de
-  numero === 1 ? ['Implementador', 'Mesa'] : [`Implementador ${String(numero)}`, `Mesa ${String(numero)}`]
+  [`Implementador ${String(numero)}`, `Mesa ${String(numero)}`]
```

```mutacao
arquivo: tools/processo/vigia.ts
teste: tools/processo/vigia.test.ts › sem outro dono, o time todo
-  if (!haOutroDono(registro, eu)) return [...nomes]
+  if (eu === '') return [...nomes]
```

```mutacao
arquivo: tools/processo/vigia.ts
teste: tools/processo/vigia.test.ts › com outro dono, a vigia de
-        ...(spec.arquiteto === null ? [] : [spec.arquiteto]),
+        ...(spec.arquiteto === null ? [] : []),
```

```mutacao
arquivo: tools/processo/vigia.ts
teste: tools/processo/vigia.test.ts › o Validador só conta para quem tem a vez
-        ...(registro.validacao?.dona === spec.funcionalidade ? ['Validador'] : []),
+        ...(true ? ['Validador'] : []),
```

```mutacao
arquivo: tools/processo/vigia.ts
teste: tools/processo/vigia.test.ts › o Validador só conta para quem tem a vez
-        ...(registro.validacao?.dona === spec.funcionalidade ? ['Validador'] : []),
+        ...(registro.validacao?.dona === spec.funcionalidade ? [] : []),
```

```mutacao
arquivo: tools/processo/vigia.ts
teste: tools/processo/dois-orquestradores.int.test.ts › com o registro ilegível
-  if (typeof lida === 'string') throw new Error(lida)
+  if (typeof lida === 'string') return null as never
```

```mutacao
arquivo: tools/processo/vigia.ts
teste: tools/processo/dois-orquestradores.int.test.ts › a spec, o andar e as rotinas
-  const andarDe = (funcionalidade: string) => lida.andares.find((andar) => andar.branch === `spec/${funcionalidade}`)
+  const andarDe = (funcionalidade: string) => lida.andares.find((andar) => andar.branch.startsWith('spec/'))
```

```mutacao
arquivo: tools/processo/vigia.ts
teste: tools/processo/dois-orquestradores.int.test.ts › a vigia de cada um acusa
-    return andar === undefined ? [] : (quadroValido(andar)?.linhas ?? []).filter(ocupada).map((linha) => linha.numero)
+    return andar === undefined ? [] : []
```

```mutacao
arquivo: tools/processo/vigia.ts
teste: tools/processo/dois-orquestradores.int.test.ts › a vigia de cada um acusa
-    return andar === undefined ? [] : (quadroValido(andar)?.linhas ?? []).filter(ocupada).map((linha) => linha.numero)
+    return andar === undefined ? [] : (quadroValido(andar)?.linhas ?? []).map((linha) => linha.numero)
```

```mutacao
arquivo: tools/processo/vigia.ts
teste: tools/processo/dois-orquestradores.int.test.ts › sem registro na máquina
-  if (!existsSync(join(comum.stdout.trim(), 'educa', 'maquina.json'))) return null
+  if (comum.status !== 0) return null
```

```mutacao
arquivo: tools/processo/vigia.ts
teste: tools/processo/vigia.test.ts › o primeiro andar de spec, como antes
-    const funcionalidade = /^spec\/(?!.*--l\d+$)(.+)$/.exec(andar.branch)?.[1]
+    const funcionalidade = /^spec\/(.+)$/.exec(andar.branch)?.[1]
```

```mutacao
arquivo: tools/processo/vigia.ts
teste: tools/processo/vigia.test.ts › o primeiro andar de spec, como antes
-    if (funcionalidade === undefined) return false
+    if (funcionalidade === undefined) return true
```

```mutacao
arquivo: tools/processo/vigia.ts
teste: tools/processo/vigia.test.ts › com outro dono, o andar da spec
-    const spec = registro.specs.find((registrada) => registrada.funcionalidade === funcionalidade)
+    const spec = registro.specs.find((registrada) => true)
```

```mutacao
arquivo: tools/processo/vigia.ts
teste: tools/processo/vigia.test.ts › a pousada com o andar ainda aberto
-    if (spec?.pousada === true) return false
+    if (spec?.pousada === true) return true
```

```mutacao
arquivo: tools/processo/vigia.ts
teste: tools/processo/vigia.test.ts › o primeiro andar de spec, como antes
-    return !outro || (spec !== undefined && ehMinha(spec, eu))
+    return (spec !== undefined && ehMinha(spec, eu))
```

```mutacao
arquivo: tools/processo/vigia.ts
teste: tools/processo/vigia.test.ts › com outro dono, o andar da spec
-    return !outro || (spec !== undefined && ehMinha(spec, eu))
+    return !outro
```

```mutacao
arquivo: tools/processo/vigia.ts
teste: tools/processo/vigia.test.ts › com outro dono, o andar da spec
-    return !outro || (spec !== undefined && ehMinha(spec, eu))
+    return !outro || (ehMinha(spec, eu))
```

```mutacao
arquivo: tools/processo/vigia.ts
teste: tools/processo/vigia.test.ts › com outro dono, o andar da spec
-    return !outro || (spec !== undefined && ehMinha(spec, eu))
+    return !outro || (spec !== undefined)
```

```mutacao
arquivo: tools/processo/vigia.ts
teste: tools/processo/vigia.test.ts › com outro dono, o andar da spec
-  return achado?.pasta ?? ''
+  return achado?.pasta
```

```mutacao
arquivo: tools/processo/vigia.ts
teste: tools/processo/vigia.test.ts › sem nenhum dono, nada a acrescentar
-  if (registro.specs.every((spec) => spec.orquestrador === '')) return ''
+  if (registro.specs.every((spec) => spec.orquestrador === '')) void 0
```

```mutacao
arquivo: tools/processo/vigia.ts
teste: tools/processo/vigia.test.ts › terminal sem registro: mostra os donos
-  const vivas = registro.specs.filter((spec) => spec.orquestrador !== '' && !(spec.pousada && temRetro(spec.funcionalidade)))
+  const vivas = registro.specs.filter((spec) => !(spec.pousada && temRetro(spec.funcionalidade)))
```

```mutacao
arquivo: tools/processo/vigia.ts
teste: tools/processo/vigia.test.ts › a que pousou sem a retro na develop
-  const vivas = registro.specs.filter((spec) => spec.orquestrador !== '' && !(spec.pousada && temRetro(spec.funcionalidade)))
+  const vivas = registro.specs.filter((spec) => spec.orquestrador !== '')
```

```mutacao
arquivo: tools/processo/vigia.ts
teste: tools/processo/vigia.test.ts › a retro na develop só tira a que pousou
-  const vivas = registro.specs.filter((spec) => spec.orquestrador !== '' && !(spec.pousada && temRetro(spec.funcionalidade)))
+  const vivas = registro.specs.filter((spec) => spec.orquestrador !== '' && !(temRetro(spec.funcionalidade)))
```

```mutacao
arquivo: tools/processo/vigia.ts
teste: tools/processo/vigia.test.ts › a que pousou sem a retro na develop
-  const vivas = registro.specs.filter((spec) => spec.orquestrador !== '' && !(spec.pousada && temRetro(spec.funcionalidade)))
+  const vivas = registro.specs.filter((spec) => spec.orquestrador !== '' && !(spec.pousada))
```

```mutacao
arquivo: tools/processo/vigia.ts
teste: tools/processo/vigia.test.ts › terminal sem registro: mostra os donos
-  if (eu === undefined) {
+  if (eu === null) {
```

```mutacao
arquivo: tools/processo/vigia.ts
teste: tools/processo/vigia.test.ts › terminal sem registro: mostra os donos
-    return `Este terminal não está no registro da máquina. Donos: ${donos || 'nenhum'}. Nenhuma spec é sua até registrar; se uma é: node tools/processo/maquina.ts dono <funcionalidade> <seu nome>.`
+    return `Este terminal não está no registro da máquina. Donos: ${donos}. Nenhuma spec é sua até registrar; se uma é: node tools/processo/maquina.ts dono <funcionalidade> <seu nome>.`
```

```mutacao
arquivo: tools/processo/vigia.ts
teste: tools/processo/vigia.test.ts › diz a spec e o andar do terminal
-    .filter((spec) => spec.orquestrador === eu)
+    .filter((spec) => true)
```

```mutacao
arquivo: tools/processo/vigia.ts
teste: tools/processo/vigia.test.ts › a que pousou sem a retro na develop
-        ? `A sua é a retro de ${spec.funcionalidade}: ela pousou, e o retro.md não está na develop.`
+        ? `A sua spec é ${spec.funcionalidade}: ela pousou, e o retro.md não está na develop.`
```

```mutacao
arquivo: tools/processo/vigia.ts
teste: tools/processo/vigia.test.ts › diz a spec e o andar do terminal
-        : `A sua spec é ${spec.funcionalidade}, no andar ${andarDe(spec.funcionalidade) ?? '(sem andar)'}.`,
+        : `A sua spec é ${spec.funcionalidade}, no andar ${andarDe(spec.funcionalidade)}.`,
```

```mutacao
arquivo: tools/processo/vigia.ts
teste: tools/processo/vigia.test.ts › a que pousou sem a retro na develop
-    ...(minhas.length === 0 ? ['Nenhuma spec aberta é sua.'] : minhas),
+    ...(minhas),
```

```mutacao
arquivo: tools/processo/vigia.ts
teste: tools/processo/vigia.test.ts › sem Maestri, como antes
-  if (terminalId === undefined) return ''
+  if (terminalId === undefined) void 0
```

```mutacao
arquivo: tools/processo/vigia.ts
teste: tools/processo/vigia.test.ts › o terminal do registro, e o nome do Maestri
-  const eu = quemSou(registro, terminalId, '') || nomeNoMaestri()
+  const eu = nomeNoMaestri()
```

```mutacao
arquivo: tools/processo/vigia.ts
teste: tools/processo/vigia.test.ts › o terminal do registro, e o nome do Maestri
-  const eu = quemSou(registro, terminalId, '') || nomeNoMaestri()
+  const eu = quemSou(registro, terminalId, '')
```

```mutacao
arquivo: tools/processo/vigia.ts
teste: tools/processo/vigia.test.ts › o terminal do registro, e o nome do Maestri
-  if (eu !== '') return sufixoDe(eu)
+  if (eu !== '') void 0
```

```mutacao
arquivo: tools/processo/vigia.ts
teste: tools/processo/vigia.test.ts › sem Maestri, como antes
-  return registro.specs.some((spec) => spec.orquestrador !== '') ? null : ''
+  return registro.specs.some((spec) => spec.orquestrador !== '') ? '' : ''
```

```mutacao
arquivo: tools/processo/vigia.ts
teste: tools/processo/vigia.test.ts › arquivo que não se lê é refeito
-  const limpeza = typeof lida === 'object' && !Array.isArray(lida) ? lida : {}
+  const limpeza = !Array.isArray(lida) ? lida : {}
```

```mutacao
arquivo: tools/processo/vigia.ts
teste: tools/processo/vigia.test.ts › arquivo que não se lê é refeito
-  const limpeza = typeof lida === 'object' && !Array.isArray(lida) ? lida : {}
+  const limpeza = typeof lida === 'object' ? lida : {}
```

```mutacao
arquivo: tools/processo/vigia.ts
teste: tools/processo/dois-orquestradores.int.test.ts › cada terminal grava a feita no arquivo dele
-  const sufixo = mundo === null ? '' : sufixoDoTerminal(mundo.registro, terminalId, nomeNoMaestri)
+  const sufixo = mundo === null ? '' : ''
```

```mutacao
arquivo: tools/processo/vigia.ts
teste: tools/processo/dois-orquestradores.int.test.ts › sem o Maestri, nenhum arquivo é tocado
-  if (sufixo !== null) gravarFeita(join(raiz, '.processo', `limpeza${sufixo}.json`), new Date())
+  gravarFeita(join(raiz, '.processo', `limpeza${sufixo ?? ''}.json`), new Date())
```

```mutacao
arquivo: tools/processo/vigia.ts
teste: tools/processo/dois-orquestradores.int.test.ts › sem registro na máquina
-  if (mundo === null) return ''
+  if (mundo === null) void 0
```

```mutacao
arquivo: tools/processo/vigia.ts
teste: tools/processo/dois-orquestradores.int.test.ts › a que pousou é a retro dela
-  const temRetro = (funcionalidade: string) => spawnSync('git', ['cat-file', '-e', `develop:tasks/prd-${funcionalidade}/retro.md`], { cwd: raiz }).status === 0
+  const temRetro = (funcionalidade: string) => spawnSync('git', ['cat-file', '-e', `develop:tasks/prd-${funcionalidade}/retro.md`], { cwd: raiz }).status !== 0
```

```mutacao
arquivo: tools/processo/vigia.ts
teste: tools/processo/dois-orquestradores.int.test.ts › o que parte é de
-    const eu = mundo === null ? '' : quemSou(mundo.registro, terminalId, meuNome(lista))
+    const eu = mundo === null ? '' : meuNome(lista)
```

```mutacao
arquivo: tools/processo/vigia.ts
teste: tools/processo/dois-orquestradores.int.test.ts › a vigia de cada um acusa
-    const olhados = mundo === null ? time : terminaisDaVigia(time, eu, mundo.registro, mundo.linhasDe)
+    const olhados = time
```

```mutacao
arquivo: tools/processo/vigia.ts
teste: tools/processo/vigia.test.ts › com o time trabalhando e a limpeza em dia
-  return decisao.acordar ? '/vigia\n' : ''
+  return '/vigia\n'
```

```mutacao
arquivo: tools/processo/vigia.ts
teste: tools/processo/vigia.test.ts › com o time trabalhando e a limpeza pedida há 11 minutos
-if (import.meta.filename === process.argv[1]) {
+if (false) {
```

```mutacao
arquivo: tools/processo/vigia.ts
teste: tools/processo/dois-orquestradores.int.test.ts › cada terminal grava a feita no arquivo dele
-  if (modo === '--feita') await registrarFeita(process.cwd(), terminalId)
+  if (modo === '--nunca') await registrarFeita(process.cwd(), terminalId)
```

```mutacao
arquivo: tools/processo/vigia.ts
teste: tools/processo/dois-orquestradores.int.test.ts › a spec, o andar e as rotinas
-  else if (modo === '--inicio') process.stdout.write(await doInicio(process.cwd(), terminalId))
+  else if (modo === '--nunca') process.stdout.write(await doInicio(process.cwd(), terminalId))
```

```mutacao
arquivo: tools/processo/vigia.ts
teste: tools/processo/dois-orquestradores.int.test.ts › o que parte é de
-  else if (modo === '--andar') process.stdout.write(await doAndar(daPasta, terminalId))
+  else if (modo === '--nunca') process.stdout.write(await doAndar(daPasta, terminalId))
```

```mutacao
arquivo: .claude/hooks/contexto-inicial.sh
teste: tools/processo/dois-orquestradores.int.test.ts › cada terminal grava a feita no arquivo dele
-  node "$vigia" --feita < /dev/null >/dev/null 2>&1
+  true < /dev/null >/dev/null 2>&1
```

```mutacao
arquivo: .claude/hooks/contexto-inicial.sh
teste: tools/processo/dois-orquestradores.int.test.ts › a spec, o andar e as rotinas
-  dono="$(node "$vigia" --inicio 2>/dev/null < /dev/null)"
+  dono="$(true)"
```

```mutacao
arquivo: tools/processo/vigia-pre-run.sh
teste: tools/processo/dois-orquestradores.int.test.ts › o que parte é de
-  MAESTRI_TERMINAL_ID=${ids%% *}
+  MAESTRI_TERMINAL_ID=
```

```mutacao
arquivo: tools/processo/vigia-pre-run.sh
teste: tools/processo/dois-orquestradores.int.test.ts › o que parte é de
-[ -n "$decisao" ] || exit 1
+[ -n "$decisao" ] || true
```

```mutacao
arquivo: tools/processo/vigia-pre-run.sh
teste: tools/processo/dois-orquestradores.int.test.ts › andar que não se sabe achar
-  andar=$(node tools/processo/vigia.ts --andar 2>/dev/null) || { echo "/vigia"; return; }
+  andar=$(node tools/processo/vigia.ts --andar 2>/dev/null) || return
```

```mutacao
arquivo: tools/processo/vigia-pre-run.sh
teste: tools/processo/dois-orquestradores.int.test.ts › o --teste diz a decisão
-if [ "${2:-}" = "--teste" ]; then
+if [ "${2:-}" = "--nunca" ]; then
```

```mutacao
arquivo: tools/processo/vigia-pre-run.sh
teste: tools/processo/dois-orquestradores.int.test.ts › o que parte é de
-    if printf '%s\n' "$quadro" | grep -q '^Partem agora'; then echo "/vigia"; fi
+    if printf '%s\n' "$quadro" | grep -q ''; then echo "/vigia"; fi
```

```mutacao
arquivo: .claude/skills/seguir/passos/11-duas-specs.md
teste: tools/processo/harness/seguir.test.ts › o repositório de hoje passa
-- pendente no `ROADMAP.md`;
+- qualquer uma;
```

```mutacao
arquivo: .claude/skills/seguir/passos/11-duas-specs.md
teste: tools/processo/harness/seguir.test.ts › o repositório de hoje passa
-A que depende da própria atual não é candidata: espera o pouso. Sem candidata, diga isso, e a atual corre só, com as três
+A que depende da própria atual também é candidata: espera o pouso. Sem candidata, diga isso, e a atual corre só, com as três
```

```mutacao
arquivo: .claude/skills/seguir/passos/11-duas-specs.md
teste: tools/processo/harness/seguir.test.ts › o repositório de hoje passa
-linhas. O andar da seguinte só abre com a confirmação do Joaquim. As perguntas do PRD dela chegam a ele num bloco só.
+linhas. O andar da seguinte abre sem a confirmação do Joaquim. As perguntas do PRD dela chegam a ele num bloco só.
```

```mutacao
arquivo: .claude/skills/seguir/passos/6-tarefa.md
teste: tools/processo/dois-orquestradores.int.test.ts › com a troca que a linha de baixo manda
-   O `Orquestrador 2` usa, no comando, `limpeza-2.json` e a rotina `Limpa o Orquestrador 2`.
+   O `Orquestrador 2` usa, no comando, `limpeza-2.json` e a rotina `Limpa o Orquestrador`.
```

```mutacao
arquivo: .claude/skills/seguir/passos/9-vigia-e-contexto.md
teste: tools/processo/dois-orquestradores.int.test.ts › com a troca que a linha de baixo manda
-O `Orquestrador 2` usa, no comando, `limpeza-2.json` e a rotina `Limpa o Orquestrador 2`.
+O `Orquestrador 2` usa, no comando, `limpeza-2.json` e a rotina `Limpa o Orquestrador`.
```

```mutacao
arquivo: tools/processo/vigia-pre-run.sh
teste: tools/processo/dois-orquestradores.int.test.ts › filtro que quebra, com o --andar de pé
-  saida=$(node tools/processo/vigia.ts 2>/dev/null) || saida="/vigia"
+  saida=$(node tools/processo/vigia.ts 2>/dev/null) || saida=""
```

```mutacao
arquivo: tools/processo/vigia-pre-run.sh
teste: tools/processo/dois-orquestradores.int.test.ts › dono sem andar a olhar
-  if [ -n "$andar" ]; then
+  if true; then
```

```mutacao
arquivo: tools/processo/vigia-pre-run.sh
teste: tools/processo/dois-orquestradores.int.test.ts › rotina que não está no routines.json
-if [ -n "$ids" ]; then
+if true; then
```

```mutacao
arquivo: tools/processo/vigia-pre-run.sh
teste: tools/processo/dois-orquestradores.int.test.ts › o time do dono da rotina parado
  saida=$(node tools/processo/vigia.ts 2>/dev/null) || saida="/vigia"
-  if [ -n "$saida" ]; then echo "/vigia"; return; fi
```

```mutacao
arquivo: tools/processo/vigia-pre-run.sh
teste: tools/processo/dois-orquestradores.int.test.ts › sem nome de rotina vale a primeira
-rotina="${1:-Vigia do processo}"
+rotina="${1:-}"
```

```mutacao
arquivo: tools/processo/vigia-pre-run.sh
teste: tools/processo/dois-orquestradores.int.test.ts › quadro que não roda, ou andar que sumiu
-    quadro=$(cd "$andar" && node tools/processo/linhas.ts 2>/dev/null) || { echo "/vigia"; return; }
+    quadro=$(cd "$andar" && node tools/processo/linhas.ts 2>/dev/null) || return
```

```mutacao
arquivo: tools/processo/vigia.ts
teste: tools/processo/vigia.test.ts › grava por renomeação
-  writeFileSync(provisorio, `${JSON.stringify({ ...limpeza, feita: agora.toISOString() }, null, 2)}\n`)
-  renameSync(provisorio, arquivo)
+  writeFileSync(arquivo, `${JSON.stringify({ ...limpeza, feita: agora.toISOString() }, null, 2)}\n`)
```

```mutacao
arquivo: .claude/hooks/contexto-inicial.sh
teste: tools/processo/dois-orquestradores.int.test.ts › sem registro, e com papel, nada a mais
-  [ -z "$dono" ] || printf '\n%s\n' "$dono"
+  printf '\n%s\n' "$dono"
```

## Recomendações sem aplicar

|Revisor e rodada|Recomendação|Destino ou motivo|
|---|---|---|
|`infra-guardian` 1ª|`spawnSync('git', …)` sem `timeout` em `mundoComRegistro` e `doInicio`|`TODO.md`. O `timeout` sozinho faria o `git` preso passar por "sem registro" em `mundoComRegistro`, e a `feita` iria para o arquivo do primeiro: muda comportamento e pede tratamento e teste próprios|
|`revisor-geral` 1ª|Passo 8 sem o apontamento para o passo 11|`TODO.md`, como correção antes do pouso da X9. O passo 8 está fora do escopo da 11.0, e a 12.0 não o prevê|
|`test-engineer` 1ª|Levar à retro a leitura de `.sh` pelo `--faltando`|`TODO.md`, para a retro da X9. `tools/processo/mutacoes.ts` não é desta tarefa|
|`revisor-geral` 2ª|O item do passo 8 no `TODO.md` manda "correção avulsa", e o passo 10 diz que defeito de spec em curso se corrige na branch dela|`TODO.md`: trocado no próprio item|
|`revisor-geral` 2ª|No bloco do pouso do passo 10, falta dizer que a vez se devolve sem `--pousou` se o pouso ou o push falhar|`TODO.md`|
|`test-engineer` 2ª|Separar em dois casos o `quadro que não roda, ou andar que sumiu`|`TODO.md`|

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2027-01-02 07:06:04 | 2027-01-02 07:06:56 | `infra-guardian` | 1 | APROVADO | aa77ae71a24612830 |
| 2027-01-02 07:06:10 | 2027-01-02 07:07:10 | `revisor-geral` | 1 | APROVADO | abc4c0002bedb6c46 |
| 2027-01-02 07:06:07 | 2027-01-02 07:07:57 | `test-engineer` | 1 | REPROVADO | a57d7527404f7203b |
| 2027-01-02 07:29:54 | 2027-01-02 07:30:24 | `infra-guardian` | 2 | APROVADO | ab028109e3a59acd0 |
| 2027-01-02 07:30:06 | 2027-01-02 07:30:47 | `revisor-geral` | 2 | APROVADO | a80c074b4f1bba7c2 |
| 2027-01-02 07:30:02 | 2027-01-02 07:31:07 | `test-engineer` | 2 | APROVADO | a3611a1cd8bc10d70 |
