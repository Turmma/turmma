# Tarefa 9.0 — A esteira calcula as fatias do e2e e o prazo do exame de segredo

**Funcionalidade:** specs-em-paralelo · **Depende de:** nenhuma
**Subagentes obrigatórios:** `privacy-guardian`, `infra-guardian`
**Porte:** pequeno

## Objetivo

Acrescentar caso de e2e, ou commit, não pede mais mudar número à mão no `ci.yml`.

## Contexto necessário

- `techspec.md` §7c ("A esteira", `medir`), §12 (matriz); `prd.md` RF13, RF14
- `.claude/rules/80-infra-e-carga.md`
- `tools/ci/prazo-do-e2e.ts`; `esteira.ts` (`FATIAS_DO_E2E`, `prefixoDoJobDeE2e`, `ultimaComE2eVerde`); `tools/ci/esteira.test.ts`, que confere o YAML
- O job `verificar` precisa do `medir`; o histórico inteiro já vem no `checkout` dele
- Divide o `package.json` com a 5.0 e a 6.0: não corre ao lado delas
- `.claude/rules/40-testes.md`. Cada id da tabela de testes está no `cenarios.md`, parte B ou C, com a mutação que o derruba

## Subtarefas

- [x] 9.1 — A premissa da §12: `fromJSON` da saída de outro job na matriz, provada na esteira da linha **depois do commit e antes do relatório** ("Prova na esteira", abaixo). Fica `[ ]` na Mesa e no commit da tarefa. Se falhar, a lista volta ao YAML, e o `medir` a confere
- [x] 9.2 — `medir.ts` e o script `ci:medir`: casos, fatias e minutos; histórico raso reprova
- [x] 9.3 — `ci.yml`: o job `medir`, a matriz, `strategy.job-total` e o `timeout-minutes`
- [x] 9.4 — `esteira.ts`: o total lido do nome dos jobs, e não da lista fixa; execução sem e2e não é verde
- [x] 9.5 — `docs/runbook.md`, "Esteira vermelha no e2e": o cálculo no lugar da lista de onde mudar
- [x] 9.6 — Testes

## Arquivos previstos

|Arquivo|Novo ou alterado|
|---|---|
|`tools/ci/medir.ts`|novo|
|`tools/ci/medir.test.ts`|novo|
|`tools/ci/esteira.test.ts`|alterado|
|`tools/processo/esteira.ts`|alterado|
|`tools/processo/esteira.test.ts`|alterado|
|`.github/workflows/ci.yml`|alterado|
|`package.json`|alterado|
|`docs/runbook.md`|alterado|

## Testes que provam a regra

|Cenário|Tipo|O que prova|O que distingue|Caso|
|---|---|---|---|---|
|RF13.1|unidade|2.660 dão 14; 2.661 dão 15; zero reprova|nenhuma fatia passa de 197|`tools/ci/medir.test.ts` › "2.660 casos dão 14 fatias e 2.661 dão 15", "suíte sem caso, ou contagem que não é um inteiro, reprova", "em nenhuma conta uma fatia passa de 197 casos"|
|RF13.2|unidade|a matriz vem do `medir`; nenhum número fixo|`/14` no nome e no `--shard`|`tools/ci/esteira.test.ts` › "RF13.2: a matriz do e2e vem do medir", "o medir entrega as saídas que o script escreve"|
|RF13.3|unidade|censo com 15; a que falta; sem e2e não é verde|três casos|`tools/processo/esteira.test.ts` › "RF13.3: a execução com 15 fatias tem as 15 lidas", "RF13.3: a fatia que falta numa execução de 15 é acusada", "RF13.3: execução sem job de e2e nunca é verde"|
|RF14.4|unidade|2.623 dão 16; 4.000 dão 17; raso reprova|commits de todas as refs|`tools/ci/medir.test.ts` › "2.623 commits dão 16 min e 4.000 dão 17", "conta os commits de todas as refs", "histórico raso reprova"|
|só leitura|unidade|o job novo só lê, sem segredo, e só chama `npm ci` e `ci:medir`|os casos de hoje do YAML, com o job na lista|`tools/ci/esteira.test.ts` › "tem os jobs medir, verificar", "só pede leitura do conteúdo", "não usa segredo", "o checkout não deixa o token do GitHub"|
|Parte E|unidade|`medir.ts` no runbook, em `medir.test.ts`|o comando existe|`tools/ci/medir.test.ts` › "a seção do e2e cita o ci:medir", "a seção do verificar e a linha dos scripts da esteira no README", "pergunta os casos ao Playwright e os commits ao git"|

## Como testar

- **YAML:** `tools/ci/esteira.test.ts › o e2e roda em fatias que não se cancelam…` e `› o teto do e2e cobre a suíte que existe…` (`casosDoE2e`, que já conta os casos); mudam a origem do total e a lista de jobs
- **Censo:** `tools/processo/esteira.test.ts › fatia sem artefato sai 2 e diz qual…` e `› o job de e2e pulado ou cancelado não vale pela fatia…`
- **Contagem de commits:** repositório temporário com duas refs, como o `repositorio` de `conferir-entregas.test.ts`
- **Rodar:** `npx vitest run --project unidade tools/ci/medir.test.ts`
- **Armadilha:** `every` de lista vazia é verdadeiro
- **Prova na esteira**, depois do push do commit da tarefa: `gh workflow run esteira --ref spec/specs-em-paralelo--l1`. Prova quando o `medir` passa, os jobs `e2e 1/<n>` a `e2e <n>/<n>` nascem com o `<n>` do log dele e o `verificar` começa. Então `gh run cancel <id>`: a suíte inteira roda no push do encontro. O número da execução vai aqui e na §12, com a 9.1 `[x]`, num commit só de documento. Falhou: correção nesta linha, antes do encontro. **Provada em 02/01/2027**, execução [53285798837](https://github.com/Turmma/turmma/actions/runs/53285798837) sobre o `84f36120`: o `medir` passou com `fatias=[1..14]` e `minutos-do-verificar=16`, nasceram os jobs `e2e 1/14` a `e2e 14/14`, o `verificar` começou e a execução foi cancelada. O `e2e 7/14` caiu antes do cancelamento, na construção da imagem do `despachante` (`npm ci` com `ECONNRESET`, rede), antes de qualquer teste

## Autoconferência

As 13 perguntas do `task-template.md`, respondidas no plano.

## Fora do escopo desta tarefa

As fatias de unidade, integração e infra (fora de escopo no PRD). O caso lento (10.0). O `tools/ci/prazo-do-e2e.ts`, com o texto do aviso (8.0).

## Divergências resolvidas nesta tarefa

|Divergência|Motivo|Onde está na spec|
|---|---|---|
|Também mudam a linha dos `ci:*` do `README.md`, a seção "Esteira vermelha no `verificar` ou na unidade" do `docs/runbook.md` e a lista de quem declara o próprio prazo em `tools/ci/unidade-sob-carga.test.ts`, que não estavam nos arquivos previstos|Os dois documentos diziam catorze fatias fixas e teto de 15 min no `verificar`; o `medir.test.ts` sobe processo|`techspec.md` §7c; `cenarios.md`, parte E|
|A prova do `fromJSON` da matriz na esteira (9.1) passa de antes da Mesa para depois do push do commit da tarefa, na branch da linha e antes do encontro. A 9.1 fica `[ ]` na Mesa e no commit da tarefa (aceita pelo Arquiteto)|Rodar o `ci.yml` novo no GitHub pede o commit antes da revisão, e o hook o recusa|`techspec.md` §12; `cenarios.md: não descreve`|

## Mutações

`--faltando`: 13 linhas (13 blocos, 0 motivos). `--alternativas`: nenhuma sem bloco. Os blocos do `ci.yml` e os de número não saem de nenhuma das duas.

```mutacao
arquivo: tools/ci/medir.ts
teste: tools/ci/medir.test.ts › suíte sem caso, ou contagem que não é um inteiro, reprova em vez de dar uma matriz vazia
falha: toThrow('não há o que repartir')
-   if (!Number.isInteger(casos) || casos < 1) throw new Error(`o e2e tem ${String(casos)} casos: não há o que repartir em fatias`)
+   if (casos < 1) throw new Error(`o e2e tem ${String(casos)} casos: não há o que repartir em fatias`)
```

```mutacao
arquivo: tools/ci/medir.ts
teste: tools/ci/medir.test.ts › suíte sem caso, ou contagem que não é um inteiro, reprova em vez de dar uma matriz vazia
falha: toThrow('não há o que repartir')
-   if (!Number.isInteger(casos) || casos < 1) throw new Error(`o e2e tem ${String(casos)} casos: não há o que repartir em fatias`)
+   if (!Number.isInteger(casos)) throw new Error(`o e2e tem ${String(casos)} casos: não há o que repartir em fatias`)
```

```mutacao
arquivo: tools/ci/medir.ts
teste: tools/ci/medir.test.ts › pergunta os casos ao Playwright e os commits ao git, e acrescenta as duas saídas ao GITHUB_OUTPUT
-   const total = /^Total: (\d+) tests? in \d+ files?$/m.exec(lista)?.[1]
+   const total = /^Total: (\d+) tests? in \d+ files?$/.exec(lista)?.[1]
```

```mutacao
arquivo: tools/ci/medir.ts
teste: tools/ci/medir.test.ts › reprova com a lista sem o total, sem escrever saída nenhuma
falha: toContain(mensagem)
-   if (total === undefined) throw new Error('o `playwright test --list` não disse o total de casos')
```

```mutacao
arquivo: tools/ci/medir.ts
teste: tools/ci/medir.test.ts › histórico raso reprova: a conta sairia pequena e o prazo, curto
falha: toThrow('histórico raso')
-   if (git('rev-parse', '--is-shallow-repository') !== 'false') {
+   if (git('rev-parse', '--is-shallow-repository') === 'nunca') {
```

```mutacao
arquivo: tools/ci/medir.ts
teste: tools/ci/medir.test.ts › conta os commits de todas as refs, como o gitleaks varre, e não só os do HEAD
-   return Number(git('rev-list', '--all', '--count'))
+   return Number(git('rev-list', 'HEAD', '--count'))
```

```mutacao
arquivo: tools/ci/medir.ts
teste: tools/ci/medir.test.ts › pergunta os casos ao Playwright e os commits ao git, e acrescenta as duas saídas ao GITHUB_OUTPUT
- if (import.meta.filename === process.argv[1]) {
+ if (import.meta.filename === 'nunca') {
```

```mutacao
arquivo: tools/ci/medir.ts
teste: tools/ci/medir.test.ts › fora da esteira, sem GITHUB_OUTPUT, só escreve no log
falha: toBe(0)
-   if (saidaDoJob !== undefined) appendFileSync(saidaDoJob, linhas)
+   appendFileSync(saidaDoJob as string, linhas)
```

```mutacao
arquivo: tools/ci/medir.ts
teste: tools/ci/medir.test.ts › pergunta os casos ao Playwright e os commits ao git, e acrescenta as duas saídas ao GITHUB_OUTPUT
falha: antes=1
-   if (saidaDoJob !== undefined) appendFileSync(saidaDoJob, linhas)
+   if (saidaDoJob !== undefined) appendFileSync(saidaDoJob, linhas, { flag: 'w' })
```

```mutacao
arquivo: tools/ci/medir.ts
teste: tools/ci/medir.test.ts › em nenhuma conta uma fatia passa de 197 casos, que é o que cabe em 60% do teto do job
falha: toBeLessThanOrEqual(197)
- const CASOS_POR_FATIA_DO_E2E = 190
+ const CASOS_POR_FATIA_DO_E2E = 198
```

```mutacao
arquivo: tools/ci/medir.ts
teste: tools/ci/medir.test.ts › 2.660 casos dão 14 fatias e 2.661 dão 15, numeradas de 1 ao total
falha: ate(15)
-   return Array.from({ length: Math.ceil(casos / CASOS_POR_FATIA_DO_E2E) }, (_, posicao) => posicao + 1)
+   return Array.from({ length: Math.max(1, Math.floor(casos / CASOS_POR_FATIA_DO_E2E)) }, (_, posicao) => posicao + 1)
```

```mutacao
arquivo: tools/ci/medir.ts
teste: tools/ci/medir.test.ts › 2.623 commits dão 16 min e 4.000 dão 17; o minuto a mais entra no primeiro commit que passa de mil
-   return MINUTOS_DO_VERIFICAR_SEM_O_HISTORICO + Math.ceil((commits * MILISSEGUNDOS_DO_GITLEAKS_POR_COMMIT) / 60_000)
+   return MINUTOS_DO_VERIFICAR_SEM_O_HISTORICO + Math.round((commits * MILISSEGUNDOS_DO_GITLEAKS_POR_COMMIT) / 60_000)
```

```mutacao
arquivo: tools/processo/esteira.ts
teste: tools/processo/esteira.test.ts › RF13.3: execução sem job de e2e nunca é verde, nem com o job pulado porque a matriz não nasceu
falha: ensaio do e2e
- const NOME_DO_JOB_DE_E2E = /^e2e \d+\/(\d+) /
+ const NOME_DO_JOB_DE_E2E = /e2e \d+\/(\d+) /
```

```mutacao
arquivo: tools/processo/esteira.ts
teste: tools/processo/esteira.test.ts › RF13.3: execução sem job de e2e nunca é verde, nem com o job pulado porque a matriz não nasceu
falha: ensaio do e2e
-   const total = Math.max(0, ...jobs.map((job) => Number(NOME_DO_JOB_DE_E2E.exec(job.name)?.[1] ?? 0)))
+   const total = Math.max(0, ...jobs.map((job) => Number(NOME_DO_JOB_DE_E2E.exec(job.name)?.[1] ?? 1)))
```

```mutacao
arquivo: tools/processo/esteira.ts
teste: tools/processo/esteira.test.ts › RF13.3: execução sem job de e2e nunca é verde, nem com o job pulado porque a matriz não nasceu
falha: JSON.stringify(jobs)
-     fatias.length > 0 &&
```

```mutacao
arquivo: tools/processo/esteira.ts
teste: tools/processo/esteira.test.ts › RF13.3: a fatia que falta numa execução de 15 é acusada, pelo artefato e pelo job
falha: semAUltima
-     fatias.every((fatia) => jobs.some((job) => job.name.startsWith(prefixoDoJobDeE2e(fatia, fatias.length)) && job.conclusion === 'success'))
+     fatias.every((fatia) => jobs.some((job) => job.conclusion === 'success'))
```

```mutacao
arquivo: tools/processo/esteira.ts
teste: tools/processo/esteira.test.ts › RF13.3: a fatia que falta numa execução de 15 é acusada, pelo artefato e pelo job
falha: fatia === 15 ? 'failure'
-     fatias.every((fatia) => jobs.some((job) => job.name.startsWith(prefixoDoJobDeE2e(fatia, fatias.length)) && job.conclusion === 'success'))
+     fatias.every((fatia) => jobs.some((job) => job.name.startsWith(prefixoDoJobDeE2e(fatia, fatias.length))))
```

```mutacao
arquivo: tools/processo/esteira.ts
teste: tools/processo/esteira.test.ts › RF13.3: execução sem job de e2e nunca é verde, nem com o job pulado porque a matriz não nasceu
falha: JSON.stringify(jobs)
-     if (e2eVerde(jobs, fatias)) return { execucao, foraDoE2e: jobsSemPassar(jobs), fatias }
+     return { execucao, foraDoE2e: jobsSemPassar(jobs), fatias }
```

```mutacao
arquivo: tools/processo/esteira.ts
teste: tools/processo/esteira.test.ts › RF13.3: a execução com 15 fatias tem as 15 lidas, pelo total que está no nome dos jobs dela
falha: toEqual(ate(15))
-     const fatias = fatiasDoE2eNosJobs(jobs)
+     const fatias = Array.from({ length: 14 }, (_, posicao) => posicao + 1)
```

```mutacao
arquivo: .github/workflows/ci.yml
teste: tools/ci/esteira.test.ts › RF13.2: a matriz do e2e vem do medir, e o total do nome e do --shard é o tamanho dela: nenhum número fixo
falha: job?.name
-     name: e2e ${{ matrix.fatia }}/${{ strategy.job-total }} (compose completo e Playwright)
+     name: e2e ${{ matrix.fatia }}/14 (compose completo e Playwright)
```

```mutacao
arquivo: .github/workflows/ci.yml
teste: tools/ci/esteira.test.ts › RF13.2: a matriz do e2e vem do medir, e o total do nome e do --shard é o tamanho dela: nenhum número fixo
falha: expect(comandos)
-       - run: npm run ci:e2e -- --shard=${{ matrix.fatia }}/${{ strategy.job-total }}
+       - run: npm run ci:e2e -- --shard=${{ matrix.fatia }}/14
```

```mutacao
arquivo: .github/workflows/ci.yml
teste: tools/ci/esteira.test.ts › RF13.2: a matriz do e2e vem do medir, e o total do nome e do --shard é o tamanho dela: nenhum número fixo
falha: strategy?.matrix
-         fatia: ${{ fromJSON(needs.medir.outputs.fatias) }}
+         fatia: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14]
```

```mutacao
arquivo: .github/workflows/ci.yml
teste: tools/ci/esteira.test.ts › o medir entrega as saídas que o script escreve, com o histórico inteiro, e o verificar tira dele o prazo
falha: PRAZO_DO_VERIFICAR
-     timeout-minutes: ${{ fromJSON(needs.medir.outputs.minutos-do-verificar) }}
+     timeout-minutes: 15
```

```mutacao
arquivo: .github/workflows/ci.yml
teste: tools/ci/esteira.test.ts › o medir entrega as saídas que o script escreve, com o histórico inteiro, e o verificar tira dele o prazo
falha: toEqual([0])
-           # Histórico inteiro: o prazo do `verificar` sai do número de commits, e checkout raso reprova aqui.
-           fetch-depth: 0
```

```mutacao
arquivo: .github/workflows/ci.yml
teste: tools/ci/esteira.test.ts › o medir entrega as saídas que o script escreve, com o histórico inteiro, e o verificar tira dele o prazo
falha: medir.outputs
-       fatias: ${{ steps.medir.outputs.fatias }}
+       fatia: ${{ steps.medir.outputs.fatias }}
```

```mutacao
arquivo: .github/workflows/ci.yml
teste: tools/ci/esteira.test.ts › o medir entrega as saídas que o script escreve, com o histórico inteiro, e o verificar tira dele o prazo
falha: verificar.needs
      name: verificar (tipos, lint e guardas, segredo, dependências, git hook)
-     needs: medir
```

```mutacao
arquivo: .github/workflows/ci.yml
teste: tools/ci/esteira.test.ts › RF13.2: a matriz do e2e vem do medir, e o total do nome e do --shard é o tamanho dela: nenhum número fixo
falha: job?.needs
      name: e2e ${{ matrix.fatia }}/${{ strategy.job-total }} (compose completo e Playwright)
-     needs: medir
```

```mutacao
arquivo: .github/workflows/ci.yml
teste: tools/ci/esteira.test.ts › o medir entrega as saídas que o script escreve, com o histórico inteiro, e o verificar tira dele o prazo
falha: passo.id === 'medir'
-       - id: medir
+       - id: outro
```

```mutacao
arquivo: .github/workflows/ci.yml
teste: tools/ci/esteira.test.ts › o medir entrega as saídas que o script escreve, com o histórico inteiro, e o verificar tira dele o prazo
falha: medir.outputs
-       minutos-do-verificar: ${{ steps.medir.outputs.minutos-do-verificar }}
```

```mutacao
arquivo: docs/runbook.md
teste: tools/ci/medir.test.ts › a seção do verificar e a linha dos scripts da esteira no README dizem que os números são calculados, e não fixos
falha: aparecem pulados
- é calculado pelo `medir` (`tools/ci/medir.ts`): 13 min mais o exame de segredo, que cresce com o histórico (16 em janeiro de 2027). Com o `medir` vermelho, o `verificar` e o e2e aparecem pulados, e o defeito está no log dele.
+ é calculado pelo `medir` (`tools/ci/medir.ts`): 13 min mais o exame de segredo, que cresce com o histórico (16 em janeiro de 2027).
```

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| revisor-geral 1ª, infra-guardian 1ª, test-engineer 1ª | Provar a matriz por `fromJSON` na esteira antes do encontro e registrar o número; conferir o `<n>` dos jobs contra o log do `medir` e o prazo do `verificar` | Subtarefa 9.1 desta tarefa, "Prova na esteira": depois do push do commit, como a divergência aceita prevê |
| infra-guardian 1ª | Conferir na mesma execução que, com o `medir` vermelho, o e2e aparece pulado e a execução fica vermelha | Subtarefa 9.1: só é observável se o `medir` falhar; a "Prova na esteira" não força a falha |
| revisor-geral 1ª, infra-guardian 1ª | O aviso de `tools/ci/prazo-do-e2e.ts` ainda manda acrescentar fatias | Tarefa 8.0, subtarefa 8.4, que já manda tirar esse texto (conferido no `8_task.md`). Fora do escopo da 9.0 |
| revisor-geral 1ª | Citar em `tools/ci/medir.ts` a execução em que os 13 min e os 0,06 s por commit foram medidos | `TODO.md`: o documento da tarefa e a `techspec.md` §7c não registram essa execução, e não há origem a citar hoje. Anotar para a recalibragem |
| infra-guardian 1ª | Limite superior de sanidade em `minutosDoVerificar` (30 min, por exemplo) | `TODO.md`: muda o comportamento do script (um teto novo sobre o prazo que o RF14 manda calcular do tamanho do repositório), não cabe como ajuste desta rodada |
| revisor-geral 1ª | "Recomendações sem aplicar" com o texto de modelo | Atendida ao copiar esta tabela para o documento |
| test-engineer 2ª | A frase nova da seção do e2e em `docs/runbook.md`, sobre os jobs pulados com o `medir` vermelho, não tem asserção em `tools/ci/medir.test.ts` | Recusada: é texto de apoio, e a seção do `verificar` já tem a prova equivalente (palavras do revisor). A parte E do `cenarios.md` pede o aviso dos jobs pulados na linha do `verificar` e do README, não na do e2e |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2027-01-02 06:49:09 | 2027-01-02 06:49:45 | `revisor-geral` | 1 | APROVADO | ade5a809108606156 |
| 2027-01-02 06:49:03 | 2027-01-02 06:49:50 | `privacy-guardian` | 1 | APROVADO | ac3d9e65f78448f6a |
| 2027-01-02 06:49:05 | 2027-01-02 06:50:07 | `infra-guardian` | 1 | APROVADO | a07b4b135f902a67f |
| 2027-01-02 06:49:07 | 2027-01-02 06:50:17 | `test-engineer` | 1 | APROVADO | ab62f9194cd6de12c |
| 2027-01-02 07:37:17 | 2027-01-02 07:37:29 | `privacy-guardian` | 2 | APROVADO | a3cdc0e041819a27f |
| 2027-01-02 07:37:26 | 2027-01-02 07:37:44 | `revisor-geral` | 2 | APROVADO | a5d99eaba73cc2b62 |
| 2027-01-02 07:37:20 | 2027-01-02 07:38:01 | `infra-guardian` | 2 | APROVADO | ac838e53f6f47bd6f |
| 2027-01-02 07:37:23 | 2027-01-02 07:38:10 | `test-engineer` | 2 | APROVADO | a6b9b8258b4db06bd |
