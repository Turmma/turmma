# Tarefa 5.0 — Duas specs criam migration sem que nenhuma se perca

**Funcionalidade:** specs-em-paralelo · **Depende de:** 1.0, 6.0
**Subagentes obrigatórios:** `tenancy-guardian`, `privacy-guardian`, `conformidade-reviewer`, `infra-guardian`
**Porte:** grande

## Objetivo

Cada spec gera migration na faixa dela. A que o banco já migrado pularia calada fica vermelha, e o `juntar` a põe depois das que chegaram.

## Contexto necessário

- `techspec.md` §5.2 (menos a defesa 2 e a 3, da 8.0), §6, §12; `prd.md` RF9, §6
- `cenarios.md`, parte A (`migrations.ts`, "O `when`", "O que conta como refazer"); parte E
- `.claude/rules/80-infra-e-carga.md`
- `packages/core/src/db/migrate.ts`; `packages/core/drizzle.config.ts`; `meta/_journal.json`
- `reserva.ts` (1.0): a leitura das faixas. O driver `documento` e o `prepare`, da 6.0. Nada aqui altera `packages/core/drizzle/`
- `.claude/rules/40-testes.md`. Cada id da tabela de testes está no `cenarios.md`, parte B ou C, com a mutação que o derruba

## Subtarefas

- [x] 5.1 — `migrations.ts`: a reserva, `gerar` (o `db:gerar`), `conferir` e `juntar`
- [x] 5.2 — As que chegaram vêm do `prevId` da primeira própria, e não do merge-base
- [x] 5.3 — `-- soma: <objeto> de <migration>`, citando a última; em restrição e gatilho, com a tabela
- [x] 5.4 — A guarda do diário em `tools/guardas/`; o driver do `_journal.json`
- [x] 5.5 — `docs/guia-do-desenvolvedor.md` e `README.md`: a reserva, o `juntar`, as três linhas e as duas specs
- [x] 5.6 — Testes

## Arquivos previstos

|Arquivo|Novo ou alterado|
|---|---|
|`tools/processo/migrations.ts`|novo|
|`tools/processo/migrations.test.ts`|novo|
|`tools/processo/migrations.int.test.ts`|novo|
|`packages/core/src/db/juntar-migrations.int.test.ts`|novo|
|`tools/guardas/diario-de-migrations.ts`|novo|
|`tools/guardas/diario-de-migrations.test.ts`|novo|
|`tools/processo/git-hooks/juncao-de-documento.ts`|alterado|
|`tools/processo/harness/instalacao.test.ts`|alterado|
|`.gitattributes`|alterado|
|`package.json`|alterado|
|`docs/guia-do-desenvolvedor.md`|alterado|
|`README.md`|alterado|

## Testes que provam a regra

|Cenário|Tipo|O que prova|O que distingue|Caso|
|---|---|---|---|---|
|RF9.1|unidade|cinco vermelhos do diário|um diário por condição|`diario-de-migrations.test.ts › RF9.1`: "when menor no fim", "número repetido, e número menor", "entrada sem .sql", "prevId que não é o id anterior", "o último snapshot sem a tabela que o código tem…"; o diário de verdade em "o último snapshot é o esquema do código"|
|RF9.2|unidade|faixa cruzada, abaixo da última, ausente|três casos|`migrations.test.ts › RF9.2`: "a faixa cruzada com a de outra spec é recusada…", "sem reserva, a faixa cruzada entre duas outras specs…", "a faixa alcançada pela develop e cruzada sai com os dois problemas", "a faixa que a develop alcançou é recusada…", "sem reserva e com tarefa que prevê migration é recusa…"|
|RF9.3|integração|próximo número; sem spec; esgotada; saída 0 sem gerar|quatro casos|`migrations.int.test.ts › RF9.3`: "numa spec, e na linha dela…", "sem spec, dá o maior mais um…", "a reserva usada até o fim…", "sem mudança no esquema…; com o prevId repetido…"|
|RF9.4|processo|o driver põe as da `develop` antes|falha: conflito|`migrations.int.test.ts › RF9.4`: "no merge da develop, as entradas de quem chega ficam antes…", "a mesma entrada mudada dos dois jeitos é conflito…", "o diário que não se lê é conflito…"|
|RF9.5|integração (banco)|pulada; depois do `juntar`, aplicada|**duas** próprias, `when` menor|`juntar-migrations.int.test.ts`: "as duas próprias de when menor são puladas e a guarda acusa; depois do juntar são aplicadas, e a da outra não roda de novo"|
|RF9.6|integração|`db:gerar` diz que não há mudança|sem colisão de `prevId`|`migrations.int.test.ts › RF9.6`: "a guarda passa, o último snapshot tem as tabelas das duas, e o db:gerar diz que não há mudança"|
|RF9.7|unidade|o `juntar` recusa|um caso por tipo de objeto|`migrations.test.ts › RF9.7`: "%s refeito pelas duas, sem -- soma:" (restrição, índice, função, gatilho), "…com alteração sem commit", "a própria que já está na develop do GitHub…"|
|RF9.8|unidade|`-- soma:` certa passa|anterior, outro objeto, outra tabela|`migrations.test.ts › RF9.8`: "a certa passa", "recusa %s" (uma anterior, outro objeto, o mesmo nome noutra tabela, sem a linha, sem a tabela, no meio de outra)|
|RF9.9|processo|acha as que chegaram num merge de verdade|`DROP` e `RENAME`|`migrations.int.test.ts › RF9.9`: "o juntar as acha pelo prevId e recusa a função removida e o índice renomeado que a própria refaz, sem mudar nada"|
|RF9.10|unidade|pula a faixa da outra|sem spec|`migrations.test.ts`: "RF9.10: sem spec, pula a faixa que outra spec reservou acima da develop"; no `gerar`, `migrations.int.test.ts`: "sem spec, dá o maior mais um, e pula a faixa…"|
|guarda: alvo|unidade|o diário que não existe, ou a pasta vazia, reprova|—|`diario-de-migrations.test.ts`: "o diário que não existe, e a pasta vazia, reprovam"|
|guarda: contorno|unidade|`.sql` fora do diário e snapshot sem entrada são acusados|um caso por forma|`diario-de-migrations.test.ts`: "o .sql fora do diário é acusado", "o snapshot sem entrada é acusado"|
|Parte A|unidade|o `when` nunca no futuro; lista onde o nome antigo aparece; acerta a reserva|relógio dado|`migrations.test.ts`: "as próprias vão depois das que chegaram, com when, id e prevId novos…", "diz onde o nome antigo aparece…, e acerta a linha da reserva"; o relógio dado em `migrations.int.test.ts`: "o when é o do relógio, ou o último mais 1 ms…"|
|Parte E|unidade|`migrations.ts juntar` no guia e no `README.md`, em `migrations.test.ts`|o comando existe|`migrations.test.ts › parte E`: "o %s cita o comando inteiro"|

## Como testar

- **Banco só do teste:** `packages/core/src/db/migracao-conversas.int.test.ts` (`pastaAte`, o banco `scratch`); o que muda: a pasta leva o diário montado, e o caso olha `drizzle.__drizzle_migrations`
- **Merge real:** `hook-git.int.test.ts › o merge limpo de outra linha, sem marca, passa…` (`repositorio`)
- **Guarda com fixture:** `tools/guardas/gitleaks.int.test.ts`; para a lista no disco, `tabelas-do-nucleo.test.ts`
- **`drizzle-kit`:** rode sobre uma pasta copiada, nunca sobre `packages/core/drizzle/`
- **Rodar:** `npx vitest run --project processo tools/processo/migrations.int.test.ts`; a RF9.5, `--project integracao`
- **Armadilha:** o `drizzle-kit` sai 0 quando acusa a colisão de `prevId`

## Autoconferência

Plano: `migrations.ts` (os três comandos), a guarda do diário (também usada pelo comando), o modo `diario` do driver, o
`.gitattributes`, o `prepare`, o `db:gerar`, o guia, o `README.md` e os testes da tabela.

1. **Mutação:** os blocos de "Mutações".
2. **Texto na tela:** não há tela. As recusas saem no terminal e são conferidas pelo texto.
3. **Segundo dado:** reserva vizinha e cruzada; o `-- soma:` certo e o de outra migration, objeto ou tabela; `when` menor e igual;
   relógio à frente e atrás; própria antes e depois da `develop`; o driver com mudança de um lado, dos dois igual e diferente.
4. **Checagem anterior:** cada recusa do `juntar` é conferida pelo texto dela, e não só pelo código de saída.
5. **Resultado:** o que se lê é o disco depois do comando (arquivos, diário, snapshot, `tasks.md`) e, na RF9.5, a tabela do
   migrador num banco de verdade.
6. **Guarda nova:** o diário ausente e a pasta vazia reprovam; `.sql` e snapshot fora do diário são acusados. Quem troca o
   driver ou não roda o `prepare` cai no merge comum, com conflito à vista.
7. **Comentário:** conferido contra o código; os limites da leitura do SQL estão no cabeçalho do `migrations.ts`.
8. **Divergência:** as de "Divergências resolvidas", escritas na `techspec.md` e no `cenarios.md`.
9. **Peça que já existe:** `reserva.ts` (faixas), `quadro.ts` (git e recusa), `maquina.ts` (andares), `linhas.ts` (arquivos
   previstos), o `drizzle-kit` para gerar, o driver da 6.0 (D81).
10. **Concorrência:** os comandos rodam num checkout por vez e gravam só nele; a faixa de cada spec é o que separa duas gerações.
11. **Isolamento e casos:** sem query de produto. A coluna "Caso" diz o de cada linha.
12. **Guardiões:** sem tabela, rota, coluna nem dado de pessoa; nada em `packages/core/drizzle/` muda. Regra 20: fixtures
    sintéticas. Regra 70: sem IA. Regra 80: nada em produção; o que a tarefa protege é a migration que o banco pularia calado.
    `achados/indice.md`: lido antes.
13. **Número:** nenhum.

## Fora do escopo desta tarefa

O banco contra código e o banco do ambiente (8.0). O `trazer` (7.0): na RF9.9 o merge é do git. A reserva no `criar-tasks` (4.0).

## Divergências resolvidas nesta tarefa

|Divergência|Motivo|Onde está na spec|
|---|---|---|
|`packages/core/drizzle.config.ts`, fora dos arquivos previstos, passa a listar o esquema sem os `.test.ts`|O `db:gerar` já quebrava antes da tarefa: o `drizzle-kit` carregava um teste da pasta do esquema (item do `TODO.md`, fechado)|`techspec.md` §5.2; `cenarios.md`: não descreve|
|Branch de spec sem reserva é recusada pelo `db:gerar`|Sem faixa não há número que não arrisque colidir com o da outra spec|`techspec.md` §5.2; `cenarios.md` parte A (`gerar`) e RF9.3|
|O `juntar` recusa também sem `develop` ou `origin/develop`, com a `develop` não trazida e com `prevId` fora do diário dela|Sem isso não se sabe o que foi publicado nem o que chegou|`cenarios.md` parte A (`juntar`)|
|Própria já depois da `develop` e fora das outras faixas mantém o número|Renumerar o que não precisa quebra o teste e o documento que o citam|`techspec.md` §5.2; `cenarios.md`, "O número que fica"|
|`CREATE` sem `OR REPLACE` e todo `DROP` contam como refazer; SQL concatenado e restrição dentro do `CREATE TABLE`, não|É o que se lê do texto; contar a mais só pede uma linha `-- soma:`|`cenarios.md`, "O que conta como refazer"|
|A guarda exige também o `idx` igual ao número do nome|O `drizzle-kit` tira o próximo número do `idx`|`techspec.md` §5.2; `cenarios.md` RF9.1|

## Mutações

`--faltando`: nenhuma linha nova de produção com condição fica sem bloco. `--alternativas`: nenhuma sem bloco.

```mutacao
arquivo: tools/guardas/diario-de-migrations.ts
teste: tools/guardas/diario-de-migrations.test.ts › tem número e when crescentes
- export const numeroDe = (tag: string): number => Number(/^(\d{4})_/.exec(tag)?.[1])
+ export const numeroDe = (tag: string): number => Number(tag.slice(0, 1))
```

```mutacao
arquivo: tools/guardas/diario-de-migrations.ts
teste: tools/guardas/diario-de-migrations.test.ts › entrada sem snapshot
- return existsSync(caminho) ? (JSON.parse(readFileSync(caminho, 'utf8')) as Snapshot) : null
+ return JSON.parse(readFileSync(caminho, 'utf8')) as Snapshot
```

```mutacao
arquivo: tools/guardas/diario-de-migrations.ts
teste: tools/guardas/diario-de-migrations.test.ts › idx que não é o número do nome
- if (numero !== entrada.idx) problemas.push(`${entrada.tag}: o número do nome não é o \`idx\` ${String(entrada.idx)}`)
```

```mutacao
arquivo: tools/guardas/diario-de-migrations.ts
teste: tools/guardas/diario-de-migrations.test.ts › entrada sem .sql
- if (!existsSync(join(pasta, `${entrada.tag}.sql`))) problemas.push(`${entrada.tag}: falta o .sql`)
```

```mutacao
arquivo: tools/guardas/diario-de-migrations.ts
teste: tools/guardas/diario-de-migrations.test.ts › entrada sem snapshot
- if (snapshot === null) problemas.push(`${entrada.tag}: falta o snapshot`)
```

```mutacao
arquivo: tools/guardas/diario-de-migrations.ts
teste: tools/guardas/diario-de-migrations.test.ts › o diário certo passa
- if (anterior === undefined) return problemas
```

```mutacao
arquivo: tools/guardas/diario-de-migrations.ts
teste: tools/guardas/diario-de-migrations.test.ts › número repetido, e número menor
- if (numero <= numeroDe(anterior.tag)) problemas.push(`${entrada.tag}: número repetido ou menor que o de ${anterior.tag}`)
```

```mutacao
arquivo: tools/guardas/diario-de-migrations.ts
teste: tools/guardas/diario-de-migrations.test.ts › when igual
- if (entrada.when <= anterior.when) problemas.push(`${entrada.tag}: \`when\` que não passa o de ${anterior.tag}; o banco já migrado a pularia`)
```

```mutacao
arquivo: tools/guardas/diario-de-migrations.ts
teste: tools/guardas/diario-de-migrations.test.ts › entrada sem snapshot
- if (snapshot !== null && snapshot.prevId !== idAnterior) problemas.push(`${entrada.tag}: o \`prevId\` não é o \`id\` do snapshot de ${anterior.tag}`)
+ if (snapshot.prevId !== idAnterior) problemas.push(`${entrada.tag}: o \`prevId\` não é o \`id\` do snapshot de ${anterior.tag}`)
```

```mutacao
arquivo: tools/guardas/diario-de-migrations.ts
teste: tools/guardas/diario-de-migrations.test.ts › o diário certo passa
- if (snapshot !== null && snapshot.prevId !== idAnterior) problemas.push(`${entrada.tag}: o \`prevId\` não é o \`id\` do snapshot de ${anterior.tag}`)
+ if (snapshot !== null) problemas.push(`${entrada.tag}: o \`prevId\` não é o \`id\` do snapshot de ${anterior.tag}`)
```

```mutacao
arquivo: tools/guardas/diario-de-migrations.ts
teste: tools/guardas/diario-de-migrations.test.ts › o diário certo passa
- ...readdirSync(pasta).filter((arquivo) => arquivo.endsWith('.sql') && !sqls.has(arquivo)).map((arquivo) => `${arquivo}: .sql fora do diário`),
+ ...readdirSync(pasta).filter((arquivo) => !sqls.has(arquivo)).map((arquivo) => `${arquivo}: .sql fora do diário`),
```

```mutacao
arquivo: tools/guardas/diario-de-migrations.ts
teste: tools/guardas/diario-de-migrations.test.ts › o diário certo passa
- ...readdirSync(pasta).filter((arquivo) => arquivo.endsWith('.sql') && !sqls.has(arquivo)).map((arquivo) => `${arquivo}: .sql fora do diário`),
+ ...readdirSync(pasta).filter((arquivo) => arquivo.endsWith('.sql')).map((arquivo) => `${arquivo}: .sql fora do diário`),
```

```mutacao
arquivo: tools/guardas/diario-de-migrations.ts
teste: tools/guardas/diario-de-migrations.test.ts › o diário certo passa
- ...readdirSync(join(pasta, 'meta')).filter((arquivo) => arquivo.endsWith('_snapshot.json') && !snapshots.has(arquivo)).map((arquivo) => `meta/${arquivo}: snapshot sem entrada no diário`),
+ ...readdirSync(join(pasta, 'meta')).filter((arquivo) => !snapshots.has(arquivo)).map((arquivo) => `meta/${arquivo}: snapshot sem entrada no diário`),
```

```mutacao
arquivo: tools/guardas/diario-de-migrations.ts
teste: tools/guardas/diario-de-migrations.test.ts › o diário certo passa
- ...readdirSync(join(pasta, 'meta')).filter((arquivo) => arquivo.endsWith('_snapshot.json') && !snapshots.has(arquivo)).map((arquivo) => `meta/${arquivo}: snapshot sem entrada no diário`),
+ ...readdirSync(join(pasta, 'meta')).filter((arquivo) => arquivo.endsWith('_snapshot.json')).map((arquivo) => `meta/${arquivo}: snapshot sem entrada no diário`),
```

```mutacao
arquivo: tools/guardas/diario-de-migrations.ts
teste: tools/guardas/diario-de-migrations.test.ts › o diário que não existe
- if (!existsSync(caminhoDoDiario(pasta))) return [`o diário não existe: ${caminhoDoDiario(pasta)}`]
```

```mutacao
arquivo: tools/guardas/diario-de-migrations.ts
teste: tools/guardas/diario-de-migrations.test.ts › o diário que não existe
- if (entries.length === 0) return [`o diário está vazio: ${caminhoDoDiario(pasta)}`]
```

```mutacao
arquivo: tools/guardas/diario-de-migrations.ts
teste: tools/guardas/diario-de-migrations.test.ts › o esquema se carrega do src
- export const ambienteDoDrizzle = (): NodeJS.ProcessEnv => ({ ...process.env, NODE_OPTIONS: `${process.env['NODE_OPTIONS'] ?? ''} --conditions=source`.trim() })
+ export const ambienteDoDrizzle = (): NodeJS.ProcessEnv => ({ ...process.env, NODE_OPTIONS: `${process.env['NODE_OPTIONS'] } --conditions=source`.trim() })
```

```mutacao
arquivo: tools/guardas/diario-de-migrations.ts
teste: tools/processo/migrations.int.test.ts › sem mudança no esquema
- stdio: stdio === 'inherit' ? 'inherit' : ['ignore', 'pipe', 'pipe'],
+ stdio: 'inherit',
```

```mutacao
arquivo: tools/guardas/diario-de-migrations.ts
teste: tools/processo/migrations.int.test.ts › o argumento que o drizzle-kit não aceita
- return `${feito.stdout ?? ''}${feito.stderr ?? ''}`
+ return `${feito.stdout ?? ''}`
```

```mutacao
arquivo: tools/guardas/diario-de-migrations.ts
teste: tools/processo/migrations.int.test.ts › o esquema que o drizzle-kit não lê
- if (gerado === null) throw new Error(`o drizzle-kit não leu o esquema do código:\n${saidaDoKit.slice(-2000)}`)
```

```mutacao
arquivo: tools/guardas/diario-de-migrations.ts
teste: tools/guardas/diario-de-migrations.test.ts › o diário que não existe
- const gravado = ultima === undefined ? null : lerSnapshot(pasta, numeroDe(ultima.tag))
+ const gravado = lerSnapshot(pasta, numeroDe((ultima as Entrada).tag))
```

```mutacao
arquivo: tools/guardas/diario-de-migrations.ts
teste: tools/guardas/diario-de-migrations.test.ts › o diário que não existe
- if (gravado === null) return ['o diário não tem último snapshot']
```

```mutacao
arquivo: tools/guardas/diario-de-migrations.ts
teste: tools/guardas/diario-de-migrations.test.ts › o último snapshot é o esquema do código
- .filter((chave) => !ignoradas.has(chave) && !isDeepStrictEqual(gravado[chave], doCodigo[chave]))
+ .filter((chave) => !isDeepStrictEqual(gravado[chave], doCodigo[chave]))
```

```mutacao
arquivo: tools/guardas/diario-de-migrations.ts
teste: tools/guardas/diario-de-migrations.test.ts › o último snapshot é o esquema do código
- .filter((chave) => !ignoradas.has(chave) && !isDeepStrictEqual(gravado[chave], doCodigo[chave]))
+ .filter((chave) => !ignoradas.has(chave))
```

```mutacao
arquivo: tools/guardas/diario-de-migrations.ts
teste: tools/guardas/diario-de-migrations.test.ts › a chave que só um lado tem
- if (chave !== 'tables') return [chave]
```

```mutacao
arquivo: tools/guardas/diario-de-migrations.ts
teste: tools/guardas/diario-de-migrations.test.ts › o último snapshot sem a tabela que o código tem
- .filter((tabela) => !isDeepStrictEqual(a[tabela], b[tabela]))
```

```mutacao
arquivo: packages/core/drizzle.config.ts
teste: tools/guardas/diario-de-migrations.test.ts › o último snapshot é o esquema do código
- .filter((arquivo) => arquivo.endsWith('.ts') && !arquivo.endsWith('.test.ts'))
+ .filter((arquivo) => arquivo.endsWith('.ts'))
```

```mutacao
arquivo: tools/processo/git-hooks/juncao-de-documento.ts
teste: tools/processo/migrations.int.test.ts › a mesma mudança feita pelos dois lados
- if (n !== d && n !== b && d !== b) throw new Error(`a entrada ${tag} do diário mudou dos dois lados`)
+ if (n !== b && d !== b) throw new Error(`a entrada ${tag} do diário mudou dos dois lados`)
```

```mutacao
arquivo: tools/processo/git-hooks/juncao-de-documento.ts
teste: tools/processo/migrations.int.test.ts › a entrada que um lado renomeou
- if (n !== d && n !== b && d !== b) throw new Error(`a entrada ${tag} do diário mudou dos dois lados`)
+ if (n !== d && d !== b) throw new Error(`a entrada ${tag} do diário mudou dos dois lados`)
```

```mutacao
arquivo: tools/processo/git-hooks/juncao-de-documento.ts
teste: tools/processo/migrations.int.test.ts › a entrada que um lado mudou e o outro não
- if (n !== d && n !== b && d !== b) throw new Error(`a entrada ${tag} do diário mudou dos dois lados`)
+ if (n !== d && n !== b) throw new Error(`a entrada ${tag} do diário mudou dos dois lados`)
```

```mutacao
arquivo: tools/processo/git-hooks/juncao-de-documento.ts
teste: tools/processo/migrations.int.test.ts › a entrada que um lado renomeou
- const vale = n === b ? d : n
+ const vale = n
```

```mutacao
arquivo: tools/processo/git-hooks/juncao-de-documento.ts
teste: tools/processo/migrations.int.test.ts › a entrada que um lado renomeou
- return vale === undefined ? [] : [JSON.parse(vale) as { tag: string }]
+ return [JSON.parse(vale as string) as { tag: string }]
```

```mutacao
arquivo: tools/processo/git-hooks/juncao-de-documento.ts
teste: tools/processo/juncao-de-documento.int.test.ts › os dois alteram a mesma linha
- return trechos.some((trecho) => typeof trecho !== 'string') || marcadas.size > 0
+ return marcadas.size > 0
```

```mutacao
arquivo: tools/processo/git-hooks/juncao-de-documento.ts
teste: tools/processo/juncao-de-documento.int.test.ts › o mesmo título de seção inserido
- return trechos.some((trecho) => typeof trecho !== 'string') || marcadas.size > 0
+ return trechos.some((trecho) => typeof trecho !== 'string')
```

```mutacao
arquivo: tools/processo/git-hooks/juncao-de-documento.ts
teste: tools/processo/migrations.int.test.ts › a entrada que um lado renomeou
- if (tipo === 'diario') writeFileSync(daqui, juntarDiarios(base, daqui, deLa))
+ if (!tipo) writeFileSync(daqui, juntarDiarios(base, daqui, deLa))
```

```mutacao
arquivo: tools/processo/git-hooks/juncao-de-documento.ts
teste: tools/processo/juncao-de-documento.int.test.ts › os dois alteram a mesma linha
- else process.exitCode = juntarDocumentos(base, daqui, deLa, tamanho) ? 1 : 0
+ else process.exitCode = 0
```

```mutacao
arquivo: tools/processo/git-hooks/juncao-de-documento.ts
teste: tools/processo/migrations.int.test.ts › a mesma entrada mudada dos dois jeitos
- return conteudo.at(-1) === 10 ? [conteudo] : [conteudo, Buffer.from('\n')]
+ return [conteudo]
```

```mutacao
arquivo: tools/processo/migrations.ts
teste: tools/processo/migrations.test.ts › vai até a última própria
- const faixaEmTexto = ({ de, ate }: FaixaDeMigrations) => (de === ate ? quatro(de) : `${quatro(de)} a ${quatro(ate)}`)
+ const faixaEmTexto = ({ de, ate }: FaixaDeMigrations) => `${quatro(de)} a ${quatro(ate)}`
```

```mutacao
arquivo: tools/processo/migrations.ts
teste: tools/processo/migrations.int.test.ts › sem spec, dá o maior mais um
- return branch.startsWith(PREFIXO_DA_BRANCH_DE_SPEC) ? String(branch.slice(PREFIXO_DA_BRANCH_DE_SPEC.length).split(SUFIXO_DA_LINHA)[0]) : ''
+ return String(branch.slice(PREFIXO_DA_BRANCH_DE_SPEC.length).split(SUFIXO_DA_LINHA)[0])
```

```mutacao
arquivo: tools/processo/migrations.ts
teste: tools/processo/migrations.test.ts › a spec sem tasks.md nenhum
- return existsSync(caminho) ? lerReserva(readFileSync(caminho, 'utf8'), caminho) : null
+ return lerReserva(readFileSync(caminho, 'utf8'), caminho)
```

```mutacao
arquivo: tools/processo/migrations.ts
teste: tools/processo/migrations.test.ts › a própria que já está depois fica com o número
- reservasDosAndares(andaresDoGit(raiz)).filter((reserva) => reserva.funcionalidade !== funcionalidade)
+ reservasDosAndares(andaresDoGit(raiz)).filter(() => true)
```

```mutacao
arquivo: tools/processo/migrations.ts
teste: tools/processo/migrations.test.ts › em diante, um bloco de
- if (cruzada === undefined) return de
```

```mutacao
arquivo: tools/processo/migrations.ts
teste: tools/processo/migrations.test.ts › não se sabe o que foi publicado
- return lido.ok ? (JSON.parse(lido.saida) as Diario).entries : null
+ return (JSON.parse(lido.saida) as Diario).entries
```

```mutacao
arquivo: tools/processo/migrations.ts
teste: tools/processo/migrations.int.test.ts › numa spec, e na linha dela
- escreverDiario(pasta, { ...diario, entries: diario.entries.map((entrada) => (entrada.tag === nova.tag ? { ...entrada, idx: numero, tag, when } : entrada)) })
+ escreverDiario(pasta, { ...diario, entries: diario.entries.map((entrada) => ({ ...entrada, idx: numero, tag, when })) })
```

```mutacao
arquivo: tools/processo/migrations.ts
teste: tools/processo/migrations.int.test.ts › sem mudança no esquema
- if (saida.includes('No schema changes')) return { codigo: 0, texto: 'Nenhuma mudança no esquema: nada a gerar.' }
```

```mutacao
arquivo: tools/processo/migrations.ts
teste: tools/processo/migrations.int.test.ts › sem spec, dá o maior mais um
- if (funcionalidade === '') return primeiroLivre(seguinte, 1, reservasDasOutras(raiz, funcionalidade))
```

```mutacao
arquivo: tools/processo/migrations.ts
teste: tools/processo/migrations.int.test.ts › a spec sem reserva no tasks.md
- if (reserva === null) {
+ if (reserva === undefined) {
  return recusa(`a spec ${funcionalidade} não reservou número de migration: escreva no tasks.md dela, por exemplo, \`**Migrations reservadas:** 0083 a 0085\`.`)
```

```mutacao
arquivo: tools/processo/migrations.ts
teste: tools/processo/migrations.int.test.ts › a reserva usada até o fim
- if (numero <= reserva.ate) return numero
+ return numero
```

```mutacao
arquivo: tools/processo/migrations.ts
teste: tools/processo/migrations.int.test.ts › a spec sem reserva no tasks.md
- if (typeof numero !== 'number') return numero
```

```mutacao
arquivo: tools/processo/migrations.ts
teste: tools/processo/migrations.int.test.ts › aparece no terminal
- rodarDrizzle(raiz, argumentos, opcoes.saidaDoDrizzle ?? 'inherit')
+ rodarDrizzle(raiz, argumentos, 'pipe')
```

```mutacao
arquivo: tools/processo/migrations.ts
teste: tools/processo/migrations.int.test.ts › numa spec, e na linha dela
- const nova = lerDiario(pasta).entries.find((entrada) => !antes.some((velha) => velha.tag === entrada.tag))
+ const nova = lerDiario(pasta).entries.find((entrada) => entrada.idx === 0)
```

```mutacao
arquivo: tools/processo/migrations.ts
teste: tools/processo/migrations.int.test.ts › sem mudança no esquema
- if (nova === undefined) return semArquivoNovo(raiz, argumentos)
```

```mutacao
arquivo: tools/processo/migrations.ts
teste: tools/processo/migrations.int.test.ts › o when é o do relógio
- const agora = opcoes.agora?.() ?? Date.now()
+ const agora = Date.now()
```

```mutacao
arquivo: tools/processo/migrations.ts
teste: tools/processo/migrations.int.test.ts › o when é o do relógio
- const tag = renumerarGerada(pasta, nova, numero, Math.max(agora, maiorWhen(antes) + 1))
+ const tag = renumerarGerada(pasta, nova, numero, agora)
```

```mutacao
arquivo: tools/processo/migrations.ts
teste: tools/processo/migrations.test.ts › a spec sem tasks.md nenhum
- if (!existsSync(pasta)) return []
```

```mutacao
arquivo: tools/processo/migrations.ts
teste: tools/processo/migrations.test.ts › sem reserva e com tarefa que prevê migration
- if (reserva === null) {
+ if (reserva === undefined) {
  return [...cruzadas, ...tarefasComMigration(raiz, funcionalidade).map((tarefa) => `${tarefa} prevê migration, e o tasks.md não reserva número`)]
```

```mutacao
arquivo: tools/processo/migrations.ts
teste: tools/processo/migrations.test.ts › a spec sem tasks.md nenhum
- const ultima = Math.max(...REFS_DA_DEVELOP.map((ref) => maiorNumero(diarioNaRef(raiz, ref) ?? [])))
+ const ultima = Math.max(...REFS_DA_DEVELOP.map((ref) => maiorNumero(diarioNaRef(raiz, ref) as Entrada[])))
```

```mutacao
arquivo: tools/processo/migrations.ts
teste: tools/processo/migrations.test.ts › a faixa que a develop alcançou
- if (reserva.de > ultima) return cruzadas
+ return cruzadas
```

```mutacao
arquivo: tools/processo/migrations.ts
teste: tools/processo/migrations.test.ts › a faixa que a develop alcançou
- return problemas.length === 0 ? { codigo: 0, texto: 'Diário e reservas de migration certos.' } : recusa(`\n- ${problemas.join('\n- ')}`)
+ return { codigo: 0, texto: 'Diário e reservas de migration certos.' }
```

```mutacao
arquivo: tools/processo/migrations.ts
teste: tools/processo/migrations.test.ts › comentário de linha
- .replace(/'(?:[^']|'')*'|"[^"]*"|--[^\n]*|\/\*[\s\S]*?\*\//g, (trecho) => {
+ .replace(/'(?:[^']|'')*'|"[^"]*"|\/\*[\s\S]*?\*\//g, (trecho) => {
```

```mutacao
arquivo: tools/processo/migrations.ts
teste: tools/processo/migrations.test.ts › a instrução inteira num texto
- if (trecho.startsWith("'")) return trecho.replaceAll(';', ' ')
```

```mutacao
arquivo: tools/processo/migrations.ts
teste: tools/processo/migrations.test.ts › comentário de bloco
- return trecho.startsWith('"') ? trecho : ' '
+ return trecho
```

```mutacao
arquivo: tools/processo/migrations.ts
teste: tools/processo/migrations.test.ts › função trocada, com o esquema
- return ultimo.startsWith('"') ? ultimo.slice(1, -1) : ultimo.toLowerCase()
+ return ultimo
```

```mutacao
arquivo: tools/processo/migrations.ts
teste: tools/processo/migrations.test.ts › restrição derrubada com IF EXISTS
- const grupos = (texto: string, padrao: string): string[][] => [...texto.matchAll(new RegExp(padrao, 'gi'))].map((achado) => achado.slice(1))
+ const grupos = (texto: string, padrao: string): string[][] => [...texto.matchAll(new RegExp(padrao, 'g'))].map((achado) => achado.slice(1))
```

```mutacao
arquivo: tools/processo/migrations.ts
teste: tools/processo/migrations.test.ts › restrição de domínio
- if (tabela === undefined) return []
```

```mutacao
arquivo: tools/processo/migrations.ts
teste: tools/processo/migrations.test.ts › a certa passa
- const somas = (sql: string): Set<string> => new Set([...sql.matchAll(/^-- soma: (\S+) de (\S+?)(?:\.sql)?[ \t]*\r?$/gm)].map((achado) => `${String(achado[1])} de ${String(achado[2])}`))
+ const somas = (sql: string): Set<string> => new Set([...sql.matchAll(/^-- soma: (\S+) de (\S+?)[ \t]*\r?$/gm)].map((achado) => `${String(achado[1])} de ${String(achado[2])}`))
```

```mutacao
arquivo: tools/processo/migrations.ts
teste: tools/processo/migrations.test.ts › o que a própria refaz e nenhuma que chegou refez
- return de === undefined || declaradas.has(`${objeto} de ${de}`) ? [] : [`${tag}.sql precisa da linha "-- soma: ${objeto} de ${de}"`]
+ return declaradas.has(`${objeto} de ${de}`) ? [] : [`${tag}.sql precisa da linha "-- soma: ${objeto} de ${de}"`]
```

```mutacao
arquivo: tools/processo/migrations.ts
teste: tools/processo/migrations.test.ts › a certa passa
- return de === undefined || declaradas.has(`${objeto} de ${de}`) ? [] : [`${tag}.sql precisa da linha "-- soma: ${objeto} de ${de}"`]
+ return de === undefined ? [] : [`${tag}.sql precisa da linha "-- soma: ${objeto} de ${de}"`]
```

```mutacao
arquivo: tools/processo/migrations.ts
teste: tools/processo/migrations.test.ts › com alteração sem commit
- if (tenta(raiz, 'status', '--porcelain', '--', PASTA_DAS_MIGRATIONS).saida !== '') {
+ if (!PASTA_DAS_MIGRATIONS) {
```

```mutacao
arquivo: tools/processo/migrations.ts
teste: tools/processo/migrations.test.ts › não se sabe o que foi publicado
- if (daDevelop === null || noGitHub === null) {
+ if (noGitHub === null) {
```

```mutacao
arquivo: tools/processo/migrations.ts
teste: tools/processo/migrations.test.ts › não se sabe o que foi publicado
- if (daDevelop === null || noGitHub === null) {
+ if (daDevelop === null) {
```

```mutacao
arquivo: tools/processo/migrations.ts
teste: tools/processo/migrations.test.ts › a develop que ainda não foi trazida
- if (faltam.length > 0) return recusa(`a develop tem ${faltam.map((entrada) => entrada.tag).join(', ')}, que não está aqui: traga a develop antes.`)
```

```mutacao
arquivo: tools/processo/migrations.ts
teste: tools/processo/migrations.test.ts › já está na develop do GitHub
- const publicadas = proprias.filter((entrada) => noGitHub.some((publicada) => publicada.tag === entrada.tag))
+ const publicadas = proprias.filter(() => false)
```

```mutacao
arquivo: tools/processo/migrations.ts
teste: tools/processo/migrations.test.ts › já está na develop do GitHub
- if (publicadas.length > 0) return recusa(`${publicadas.map((entrada) => entrada.tag).join(', ')} já está na develop do GitHub, e o que foi publicado não se renumera. Atualize a develop daqui.`)
```

```mutacao
arquivo: tools/processo/migrations.ts
teste: tools/processo/migrations.test.ts › sem própria e com a reserva alcançada
- if (primeira === undefined) return { pasta, diario, daDevelop, proprias, chegaram: [] }
```

```mutacao
arquivo: tools/processo/migrations.ts
teste: tools/processo/migrations.test.ts › gerada sobre um snapshot que a develop não tem
- const base = daDevelop.findIndex((entrada) => snapshotDe(pasta, entrada).id === prevId)
+ const base = daDevelop.findIndex(() => true)
```

```mutacao
arquivo: tools/processo/migrations.ts
teste: tools/processo/migrations.test.ts › gerada sobre um snapshot que a develop não tem
- if (base === -1) return recusa(`a ${primeira.tag} foi gerada sobre um snapshot que não está no diário da develop: confira o \`prevId\` dela.`)
```

```mutacao
arquivo: tools/processo/migrations.ts
teste: tools/processo/migrations.test.ts › sem própria e com a reserva alcançada
- const ficam = atuais.length > 0 && atuais.every((numero) => numero > ultima && !outras.some((outra) => seCruzam(outra, { de: numero, ate: numero })))
+ const ficam = atuais.every((numero) => numero > ultima && !outras.some((outra) => seCruzam(outra, { de: numero, ate: numero })))
```

```mutacao
arquivo: tools/processo/migrations.ts
teste: tools/processo/migrations.test.ts › as próprias vão depois das que chegaram
- const ficam = atuais.length > 0 && atuais.every((numero) => numero > ultima && !outras.some((outra) => seCruzam(outra, { de: numero, ate: numero })))
+ const ficam = atuais.length > 0
```

```mutacao
arquivo: tools/processo/migrations.ts
teste: tools/processo/migrations.test.ts › as próprias vão depois das que chegaram
- const ficam = atuais.length > 0 && atuais.every((numero) => numero > ultima && !outras.some((outra) => seCruzam(outra, { de: numero, ate: numero })))
+ const ficam = atuais.length > 0 && atuais.every((numero) => !outras.some((outra) => seCruzam(outra, { de: numero, ate: numero })))
```

```mutacao
arquivo: tools/processo/migrations.ts
teste: tools/processo/migrations.test.ts › a própria na faixa de outra spec é renumerada
- const ficam = atuais.length > 0 && atuais.every((numero) => numero > ultima && !outras.some((outra) => seCruzam(outra, { de: numero, ate: numero })))
+ const ficam = atuais.length > 0 && atuais.every((numero) => numero > ultima)
```

```mutacao
arquivo: tools/processo/migrations.ts
teste: tools/processo/migrations.test.ts › a reserva nova pula a faixa da outra spec
- const largura = Math.max(reserva === null ? 0 : reserva.ate - reserva.de + 1, atuais.length)
+ const largura = atuais.length
```

```mutacao
arquivo: tools/processo/migrations.ts
teste: tools/processo/migrations.test.ts › as próprias vão depois das que chegaram
- const numeros = ficam ? atuais : atuais.map((_, indice) => de + indice)
+ const numeros = atuais
```

```mutacao
arquivo: tools/processo/migrations.ts
teste: tools/processo/migrations.test.ts › sem spec, pula a faixa
- if (reserva === null || reserva.de > ultima) return { numeros, reserva: null }
+ if (reserva.de > ultima) return { numeros, reserva: null }
```

```mutacao
arquivo: tools/processo/migrations.ts
teste: tools/processo/migrations.test.ts › sem nada que chegou
- if (reserva === null || reserva.de > ultima) return { numeros, reserva: null }
+ if (reserva === null) return { numeros, reserva: null }
```

```mutacao
arquivo: tools/processo/migrations.ts
teste: tools/processo/migrations.test.ts › a reserva que a develop alcançou sobe
- const nova = ficam ? { de: Math.min(...numeros), ate: Math.max(reserva.ate, ...numeros) } : { de, ate: de + largura - 1 }
+ const nova = { de, ate: de + largura - 1 }
```

```mutacao
arquivo: tools/processo/migrations.ts
teste: tools/processo/migrations.test.ts › acerta a linha da reserva
- writeFileSync(caminho, readFileSync(caminho, 'utf8').replace(/^(\*\*Migrations reservadas:\*\*).*$/m, `$1 ${faixaEmTexto(faixa)}`))
+ writeFileSync(caminho, readFileSync(caminho, 'utf8').replace(/^sem-linha$/m, `$1 ${faixaEmTexto(faixa)}`))
```

```mutacao
arquivo: tools/processo/migrations.ts
teste: tools/processo/migrations.test.ts › só a última leva o esquema do código
- const conteudo = indice === plano.proprias.length - 1 ? { ...doCodigo, _meta: velho._meta } : velho
+ const conteudo = { ...doCodigo, _meta: velho._meta }
```

```mutacao
arquivo: tools/processo/migrations.ts
teste: tools/processo/migrations.test.ts › a própria que já está depois fica com o número
- if (nomes.length === 0) return []
```

```mutacao
arquivo: tools/processo/migrations.ts
teste: tools/processo/migrations.test.ts › mais próprias que a largura da reserva
- return achado.ok ? achado.saida.split('\n') : []
+ return achado.saida.split('\n')
```

```mutacao
arquivo: tools/processo/migrations.ts
teste: tools/processo/migrations.test.ts › a develop que ainda não foi trazida
- if ('codigo' in plano) return plano
```

```mutacao
arquivo: tools/processo/migrations.ts
teste: tools/processo/migrations.test.ts › refeito pelas duas
- if (faltam.length > 0) return recusa(`uma migration daqui refaz o que uma que chegou refez. Some as duas no SQL e declare:\n- ${faltam.join('\n- ')}`)
```

```mutacao
arquivo: tools/processo/migrations.ts
teste: tools/processo/migrations.test.ts › sem spec, pula a faixa
- const acertarReserva = () => (reserva === null ? [] : [gravarReserva(raiz, reserva)])
+ const acertarReserva = () => [gravarReserva(raiz, reserva as Reserva)]
```

```mutacao
arquivo: tools/processo/migrations.ts
teste: tools/processo/migrations.test.ts › a própria na faixa de outra spec é renumerada
- const mudaNumero = plano.proprias.some((entrada, indice) => numeroDe(entrada.tag) !== numeros[indice])
+ const mudaNumero = false
```

```mutacao
arquivo: tools/processo/migrations.ts
teste: tools/processo/migrations.test.ts › a própria que já está depois fica com o número
- if (plano.chegaram.length === 0 && !mudaNumero) return { codigo: 0, texto: ['Nada a juntar nas migrations.', ...acertarReserva()].join('\n') }
+ if (!mudaNumero) return { codigo: 0, texto: ['Nada a juntar nas migrations.', ...acertarReserva()].join('\n') }
```

```mutacao
arquivo: tools/processo/migrations.ts
teste: tools/processo/migrations.test.ts › a própria na faixa de outra spec é renumerada
- if (plano.chegaram.length === 0 && !mudaNumero) return { codigo: 0, texto: ['Nada a juntar nas migrations.', ...acertarReserva()].join('\n') }
+ if (plano.chegaram.length === 0) return { codigo: 0, texto: ['Nada a juntar nas migrations.', ...acertarReserva()].join('\n') }
```

```mutacao
arquivo: tools/processo/migrations.ts
teste: tools/processo/migrations.int.test.ts › a guarda passa
- const refeitas = refazer(plano, numeros, (opcoes.snapshot ?? snapshotDoCodigo)(raiz))
+ const refeitas = refazer(plano, numeros, (opcoes.snapshot as (raiz: string) => Snapshot)(raiz))
```

```mutacao
arquivo: tools/processo/migrations.ts
teste: tools/processo/migrations.test.ts › a própria que já está depois fica com o número
- const renomeadas = refeitas.filter(({ antiga, nova }) => antiga.tag !== nova.tag)
+ const renomeadas = refeitas.filter(() => true)
```

```mutacao
arquivo: tools/processo/migrations.ts
teste: tools/processo/migrations.test.ts › a própria que já está depois fica com o número
- `Juntadas depois da develop: ${refeitas.map(({ antiga, nova }) => (antiga.tag === nova.tag ? nova.tag : `${antiga.tag} → ${nova.tag}`)).join(', ')}.`,
+ `Juntadas depois da develop: ${refeitas.map(({ antiga, nova }) => `${antiga.tag} → ${nova.tag}`).join(', ')}.`,
```

```mutacao
arquivo: tools/processo/migrations.ts
teste: tools/processo/migrations.test.ts › a própria que já está depois fica com o número
- ...(citacoes.length === 0 ? [] : ['O nome antigo ainda aparece em:', ...citacoes]),
+ ...['O nome antigo ainda aparece em:', ...citacoes],
```

```mutacao
arquivo: tools/processo/migrations.ts
teste: tools/processo/migrations.int.test.ts › o gerar pela linha de comando leva os argumentos
- if (comando === 'gerar') return gerar(raiz, resto)
```

```mutacao
arquivo: tools/processo/migrations.ts
teste: tools/processo/migrations.test.ts › conferir e juntar chegam
- if (comando === 'conferir') return conferir(raiz)
```

```mutacao
arquivo: tools/processo/migrations.ts
teste: tools/processo/migrations.test.ts › conferir e juntar chegam
- if (comando === 'juntar') return juntar(raiz)
```

```mutacao
arquivo: tools/processo/migrations.ts
teste: tools/processo/migrations.test.ts › chamado pela linha de comando
- if (import.meta.filename === process.argv[1]) {
+ if (!import.meta.filename) {
```

```mutacao
arquivo: tools/processo/migrations.ts
teste: tools/processo/migrations.test.ts › refeito pelas duas
- return new Set(instrucoes(sql).flatMap((instrucao) => [...restricoes(instrucao), ...indicesEFuncoes(instrucao), ...gatilhos(instrucao)]))
+ return new Set(instrucoes(sql).flatMap((instrucao) => [...indicesEFuncoes(instrucao), ...gatilhos(instrucao)]))
```

```mutacao
arquivo: tools/processo/migrations.ts
teste: tools/processo/migrations.test.ts › refeito pelas duas
- return new Set(instrucoes(sql).flatMap((instrucao) => [...restricoes(instrucao), ...indicesEFuncoes(instrucao), ...gatilhos(instrucao)]))
+ return new Set(instrucoes(sql).flatMap((instrucao) => [...restricoes(instrucao), ...gatilhos(instrucao)]))
```

```mutacao
arquivo: tools/processo/migrations.ts
teste: tools/processo/migrations.test.ts › refeito pelas duas
- return new Set(instrucoes(sql).flatMap((instrucao) => [...restricoes(instrucao), ...indicesEFuncoes(instrucao), ...gatilhos(instrucao)]))
+ return new Set(instrucoes(sql).flatMap((instrucao) => [...restricoes(instrucao), ...indicesEFuncoes(instrucao)]))
```

```mutacao
arquivo: tools/processo/migrations.ts
teste: tools/processo/migrations.test.ts › as próprias vão depois das que chegaram
- nova: { ...antiga, idx: numero, tag, when: when + 1 + indice },
+ nova: { ...antiga, idx: numero, tag, when: antiga.when },
```

```mutacao
arquivo: tools/processo/migrations.ts
teste: tools/processo/migrations.int.test.ts › a guarda passa
- snapshot: { ...conteudo, id, prevId },
+ snapshot: { ...conteudo, id },
```

```mutacao
arquivo: tools/processo/migrations.ts
teste: tools/processo/migrations.int.test.ts › o juntar as acha pelo prevId
- return { pasta, diario, daDevelop, proprias, chegaram: daDevelop.slice(base + 1) }
+ return { pasta, diario, daDevelop, proprias, chegaram: [] }
```

```mutacao
arquivo: tools/processo/migrations.ts
teste: tools/processo/migrations.int.test.ts › o juntar as acha pelo prevId
- ...grupos(instrucao, String.raw`\bDROP\s+(?:INDEX|FUNCTION)\s+(?:CONCURRENTLY\s+)?${SE_EXISTE}${NOME}`),
```

```mutacao
arquivo: tools/processo/migrations.ts
teste: tools/processo/migrations.int.test.ts › o juntar as acha pelo prevId
- ...grupos(instrucao, String.raw`\bALTER\s+(?:INDEX|FUNCTION)\s+${SE_EXISTE}${NOME}\s*(?:\([^)]*\))?\s*RENAME\s+TO\s+${NOME}`),
```

```mutacao
arquivo: tools/processo/git-hooks/juncao-de-documento.ts
teste: tools/processo/migrations.int.test.ts › no merge da develop
- const entries = [...new Set([...noDeles.keys(), ...noNosso.keys()])].flatMap((tag) => {
+ const entries = [...new Set([...noNosso.keys(), ...noDeles.keys()])].flatMap((tag) => {
```

```mutacao
arquivo: tools/processo/migrations.ts
teste: tools/processo/migrations.test.ts › vale a última da
- const REFS_DA_DEVELOP = ['develop', 'origin/develop'] as const
+ const REFS_DA_DEVELOP = ['origin/develop'] as const
```

```mutacao
arquivo: tools/processo/migrations.ts
teste: tools/processo/migrations.test.ts › vale a última da
- const REFS_DA_DEVELOP = ['develop', 'origin/develop'] as const
+ const REFS_DA_DEVELOP = ['develop'] as const
```

```mutacao
arquivo: tools/processo/migrations.ts
teste: tools/processo/migrations.test.ts › sem reserva e com tarefa que prevê migration
- .filter((arquivo) => lerArquivosPrevistos(readFileSync(join(pasta, arquivo), 'utf8')).some((caminho) => caminho.includes('drizzle/')))
+ .filter((arquivo) => lerArquivosPrevistos(readFileSync(join(pasta, arquivo), 'utf8')).some(() => true))
```

```mutacao
arquivo: tools/processo/migrations.ts
teste: tools/processo/migrations.test.ts › com ponto e vírgula num texto
- .replace(/'(?:[^']|'')*'|"[^"]*"|--[^\n]*|\/\*[\s\S]*?\*\//g, (trecho) => {
+ .replace(/"[^"]*"|--[^\n]*|\/\*[\s\S]*?\*\//g, (trecho) => {
```

```mutacao
arquivo: tools/processo/migrations.ts
teste: tools/processo/migrations.test.ts › que não é comentário
- .replace(/'(?:[^']|'')*'|"[^"]*"|--[^\n]*|\/\*[\s\S]*?\*\//g, (trecho) => {
+ .replace(/'(?:[^']|'')*'|--[^\n]*|\/\*[\s\S]*?\*\//g, (trecho) => {
```

```mutacao
arquivo: tools/processo/migrations.ts
teste: tools/processo/migrations.test.ts › comentário de bloco
- .replace(/'(?:[^']|'')*'|"[^"]*"|--[^\n]*|\/\*[\s\S]*?\*\//g, (trecho) => {
+ .replace(/'(?:[^']|'')*'|"[^"]*"|--[^\n]*/g, (trecho) => {
```

```mutacao
arquivo: tools/processo/migrations.ts
teste: tools/processo/migrations.test.ts › restrição criada
- const NOME = String.raw`((?:"[^"]+"|\w+)(?:\.(?:"[^"]+"|\w+))?)`
+ const NOME = String.raw`((?:\w+)(?:\.(?:"[^"]+"|\w+))?)`
```

```mutacao
arquivo: tools/processo/migrations.ts
teste: tools/processo/migrations.test.ts › função criada
- const NOME = String.raw`((?:"[^"]+"|\w+)(?:\.(?:"[^"]+"|\w+))?)`
+ const NOME = String.raw`((?:"[^"]+")(?:\.(?:"[^"]+"|\w+))?)`
```

```mutacao
arquivo: tools/processo/migrations.ts
teste: tools/processo/migrations.test.ts › restrição criada
- ...grupos(instrucao, String.raw`\b(?:ADD|DROP)\s+CONSTRAINT\s+${SE_EXISTE}${NOME}`),
+ ...grupos(instrucao, String.raw`\b(?:DROP)\s+CONSTRAINT\s+${SE_EXISTE}${NOME}`),
```

```mutacao
arquivo: tools/processo/migrations.ts
teste: tools/processo/migrations.test.ts › restrição derrubada
- ...grupos(instrucao, String.raw`\b(?:ADD|DROP)\s+CONSTRAINT\s+${SE_EXISTE}${NOME}`),
+ ...grupos(instrucao, String.raw`\b(?:ADD)\s+CONSTRAINT\s+${SE_EXISTE}${NOME}`),
```

```mutacao
arquivo: tools/processo/migrations.ts
teste: tools/processo/migrations.test.ts › função derrubada
- ...grupos(instrucao, String.raw`\bDROP\s+(?:INDEX|FUNCTION)\s+(?:CONCURRENTLY\s+)?${SE_EXISTE}${NOME}`),
+ ...grupos(instrucao, String.raw`\bDROP\s+(?:INDEX)\s+(?:CONCURRENTLY\s+)?${SE_EXISTE}${NOME}`),
```

```mutacao
arquivo: tools/processo/migrations.ts
teste: tools/processo/migrations.test.ts › índice derrubado
- ...grupos(instrucao, String.raw`\bDROP\s+(?:INDEX|FUNCTION)\s+(?:CONCURRENTLY\s+)?${SE_EXISTE}${NOME}`),
+ ...grupos(instrucao, String.raw`\bDROP\s+(?:FUNCTION)\s+(?:CONCURRENTLY\s+)?${SE_EXISTE}${NOME}`),
```

```mutacao
arquivo: tools/processo/migrations.ts
teste: tools/processo/migrations.test.ts › função renomeada
- ...grupos(instrucao, String.raw`\bALTER\s+(?:INDEX|FUNCTION)\s+${SE_EXISTE}${NOME}\s*(?:\([^)]*\))?\s*RENAME\s+TO\s+${NOME}`),
+ ...grupos(instrucao, String.raw`\bALTER\s+(?:INDEX)\s+${SE_EXISTE}${NOME}\s*(?:\([^)]*\))?\s*RENAME\s+TO\s+${NOME}`),
```

```mutacao
arquivo: tools/processo/migrations.ts
teste: tools/processo/migrations.test.ts › índice renomeado
- ...grupos(instrucao, String.raw`\bALTER\s+(?:INDEX|FUNCTION)\s+${SE_EXISTE}${NOME}\s*(?:\([^)]*\))?\s*RENAME\s+TO\s+${NOME}`),
+ ...grupos(instrucao, String.raw`\bALTER\s+(?:FUNCTION)\s+${SE_EXISTE}${NOME}\s*(?:\([^)]*\))?\s*RENAME\s+TO\s+${NOME}`),
```

```mutacao
arquivo: tools/processo/migrations.ts
teste: tools/processo/migrations.test.ts › função trocada, com o esquema
- const NOME = String.raw`((?:"[^"]+"|\w+)(?:\.(?:"[^"]+"|\w+))?)`
+ const NOME = String.raw`((?:"[^"]+"|\w+)(?:\.(?:\w+))?)`
```

```mutacao
arquivo: tools/processo/migrations.ts
teste: tools/processo/migrations.test.ts › no esquema public
- const NOME = String.raw`((?:"[^"]+"|\w+)(?:\.(?:"[^"]+"|\w+))?)`
+ const NOME = String.raw`((?:"[^"]+"|\w+)(?:\.(?:"[^"]+"))?)`
```

Da ordem da rodada 1. A ordem das próprias e das que ficam no diário (item 1: os `sort` saíram):

```mutacao
arquivo: tools/processo/migrations.ts
teste: tools/processo/migrations.test.ts › as próprias vão depois das que chegaram
- const proprias = diario.entries.filter((entrada) => !doDaDevelop.has(entrada.tag))
+ const proprias = diario.entries.filter(() => true)
```

```mutacao
arquivo: tools/processo/migrations.ts
teste: tools/processo/migrations.test.ts › as próprias vão depois das que chegaram
- escreverDiario(plano.pasta, { ...plano.diario, entries: [...plano.daDevelop, ...refeitas.map((refeita) => refeita.nova)] })
+ escreverDiario(plano.pasta, { ...plano.diario, entries: refeitas.map((refeita) => refeita.nova) })
```

A faixa cruzada nos três retornos do `conferir` (item 2):

```mutacao
arquivo: tools/processo/migrations.ts
teste: tools/processo/migrations.test.ts › a faixa cruzada entre duas outras specs
- return [...cruzadas, ...tarefasComMigration(raiz, funcionalidade).map((tarefa) => `${tarefa} prevê migration, e o tasks.md não reserva número`)]
+ return [...tarefasComMigration(raiz, funcionalidade).map((tarefa) => `${tarefa} prevê migration, e o tasks.md não reserva número`)]
```

```mutacao
arquivo: tools/processo/migrations.ts
teste: tools/processo/migrations.test.ts › sai com os dois problemas
- return [...cruzadas, `a reserva ${faixaEmTexto(reserva)} está abaixo da última da develop (${quatro(ultima)}): rode \`node tools/processo/migrations.ts juntar\``]
+ return [`a reserva ${faixaEmTexto(reserva)} está abaixo da última da develop (${quatro(ultima)}): rode \`node tools/processo/migrations.ts juntar\``]
```

RF9.5, no banco (item 4: tirar o ajuste do `when`, e refazer só a última):

```mutacao
arquivo: tools/processo/migrations.ts
teste: packages/core/src/db/juntar-migrations.int.test.ts › as duas próprias de when menor
- nova: { ...antiga, idx: numero, tag, when: when + 1 + indice },
+ nova: { ...antiga, idx: numero, tag },
```

```mutacao
arquivo: tools/processo/migrations.ts
teste: packages/core/src/db/juntar-migrations.int.test.ts › as duas próprias de when menor
- nova: { ...antiga, idx: numero, tag, when: when + 1 + indice },
+ nova: { ...antiga, idx: numero, tag, when: indice === plano.proprias.length - 1 ? when + 1 + indice : antiga.when },
```

RF9.8 (aceitar qualquer declaração; comparar sem a tabela):

```mutacao
arquivo: tools/processo/migrations.ts
teste: tools/processo/migrations.test.ts › recusa uma anterior
- return de === undefined || declaradas.has(`${objeto} de ${de}`) ? [] : [`${tag}.sql precisa da linha "-- soma: ${objeto} de ${de}"`]
+ return de === undefined || declaradas.size > 0 ? [] : [`${tag}.sql precisa da linha "-- soma: ${objeto} de ${de}"`]
```

```mutacao
arquivo: tools/processo/migrations.ts
teste: tools/processo/migrations.test.ts › o mesmo nome noutra tabela
- .map((restricao) => `${nome(tabela)}.${nome(restricao)}`)
+ .map((restricao) => nome(restricao))
```

```mutacao
arquivo: tools/processo/migrations.ts
teste: tools/processo/migrations.test.ts › gatilho criado
- ([gatilho, tabela]) => `${nome(tabela)}.${nome(gatilho)}`,
+ ([gatilho]) => nome(gatilho),
```

A leitura do SQL, forma a forma (item 4):

```mutacao
arquivo: tools/processo/migrations.ts
teste: tools/processo/migrations.test.ts › restrição renomeada
- ...grupos(instrucao, String.raw`\bRENAME\s+CONSTRAINT\s+${NOME}\s+TO\s+${NOME}`),
```

```mutacao
arquivo: tools/processo/migrations.ts
teste: tools/processo/migrations.test.ts › índice criado
- ...grupos(instrucao, String.raw`\bCREATE\s+(?:UNIQUE\s+)?INDEX\s+(?:CONCURRENTLY\s+)?${SE_EXISTE}${NOME}\s+ON\b`),
```

```mutacao
arquivo: tools/processo/migrations.ts
teste: tools/processo/migrations.test.ts › função criada
- ...grupos(instrucao, String.raw`\bCREATE\s+(?:OR\s+REPLACE\s+)?FUNCTION\s+${NOME}`),
```

```mutacao
arquivo: tools/processo/migrations.ts
teste: tools/processo/migrations.test.ts › gatilho criado
- const criados = grupos(instrucao, String.raw`\bCREATE\s+(?:OR\s+REPLACE\s+)?(?:CONSTRAINT\s+)?TRIGGER\s+${NOME}[\s\S]*?\bON\s+${NOME}`)
+ const criados: string[][] = []
```

```mutacao
arquivo: tools/processo/migrations.ts
teste: tools/processo/migrations.test.ts › gatilho derrubado
- const derrubados = grupos(instrucao, String.raw`\bDROP\s+TRIGGER\s+${SE_EXISTE}${NOME}\s+ON\s+${NOME}`)
+ const derrubados: string[][] = []
```

```mutacao
arquivo: tools/processo/migrations.ts
teste: tools/processo/migrations.test.ts › gatilho renomeado
- const renomeados = grupos(instrucao, String.raw`\bALTER\s+TRIGGER\s+${NOME}\s+ON\s+${NOME}\s+RENAME\s+TO\s+${NOME}`)
+ const renomeados: string[][] = []
```

O `git fetch` do `juntar` (item 4) e o "sair 0 no erro" do driver (item 10):

```mutacao
arquivo: tools/processo/migrations.ts
teste: tools/processo/migrations.test.ts › origin/develop daqui atrasada
- tenta(raiz, 'fetch', '-q', 'origin', 'develop')
```

```mutacao
arquivo: tools/processo/git-hooks/juncao-de-documento.ts
teste: tools/processo/migrations.int.test.ts › o diário que não se lê é conflito
- process.exitCode = 1
+ process.exitCode = 0
```

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| revisor-geral 1ª (1) e infra-guardian 1ª (1) | `DROP INDEX`/`DROP FUNCTION` com lista: ler todos os nomes, com um caso por tipo | `TODO.md`: muda o que o `juntar` recusa; nenhuma migration de hoje usa a forma, e o limite entra no cabeçalho (item 5) |
| revisor-geral 1ª (1) e infra-guardian 1ª (1) | citar o limite da lista também no `cenarios.md`, "O que conta como refazer" | recusada: o `cenarios.md` diz o que a tarefa deve contar, e escrever o limite lá baixaria o critério; o limite fica no cabeçalho e no `TODO.md` |
| revisor-geral 1ª (3) e infra-guardian 1ª (2) | reserva acima da `develop` com número antigo: a renumeração pode sair da reserva (`max(reserva.de, ultima + 1)`), ou avisar na saída do `juntar` | `TODO.md`: muda a numeração ou a saída do comando |
| infra-guardian 2ª (1) | `docs/guia-do-desenvolvedor.md`: `docker compose down --volumes` apaga o banco, a fila e o storage de desenvolvimento que outro checkout usa (o `compose.yaml` fixa `name: educa`); o mesmo vale para o `EDUCA_BANCO_NOVO=1` com o mesmo número de ambiente de teste. "Basta uma frase: confira antes se outro checkout está usando" | `TODO.md`: veio depois da primeira ordem, de revisor que aprovou |
| test-engineer 2ª | `tools/processo/migrations.ts:287-289`: um caso com as duas próprias invertidas no diário provaria direto que o `juntar` recusa; hoje a prova vem só do `prevId` inexistente | `TODO.md`: veio depois da primeira ordem, de revisor que aprovou |
| revisor-geral 2ª (1) | `tools/processo/migrations.ts:287-288`: o comentário diz que fora da ordem do diário o `juntar` recusa, e a recusa só olha o `prevId` da primeira própria. "Escrever 'se a primeira estiver fora dela', ou conferir o encadeamento de todas as próprias antes de juntar" | `TODO.md`: veio depois da primeira ordem, de revisor que aprovou |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2027-01-01 14:46:05 | 2027-01-01 14:46:22 | `privacy-guardian` | 1 | APROVADO | a8cb25ba88700a364 |
| 2027-01-01 14:46:07 | 2027-01-01 14:46:33 | `conformidade-reviewer` | 1 | APROVADO | aa39f716734bead0c |
| 2027-01-01 14:46:02 | 2027-01-01 14:46:58 | `tenancy-guardian` | 1 | APROVADO | a4c8c0c63260da782 |
| 2027-01-01 14:46:15 | 2027-01-01 14:47:11 | `revisor-geral` | 1 | APROVADO | a787156c2e89d7e24 |
| 2027-01-01 14:46:10 | 2027-01-01 14:47:39 | `infra-guardian` | 1 | APROVADO | ac04436ae18c21951 |
| 2027-01-01 14:46:13 | 2027-01-01 14:48:20 | `test-engineer` | 1 | REPROVADO | a2d294f81058a6734 |
| 2027-01-01 15:14:35 | 2027-01-01 15:14:46 | `conformidade-reviewer` | 2 | APROVADO | a3c01c2f88667ac29 |
| 2027-01-01 15:14:31 | 2027-01-01 15:14:50 | `privacy-guardian` | 2 | APROVADO | a8c4059c4de6e8d9e |
| 2027-01-01 15:14:28 | 2027-01-01 15:15:12 | `tenancy-guardian` | 2 | APROVADO | ada0bb944d5b67ffe |
| 2027-01-01 15:14:38 | 2027-01-01 15:15:28 | `infra-guardian` | 2 | APROVADO | ae86b962775661dfd |
| 2027-01-01 15:14:47 | 2027-01-01 15:15:33 | `test-engineer` | 2 | APROVADO | aecd9a9b098788e72 |
| 2027-01-02 02:23:58 | 2027-01-02 02:24:34 | `revisor-geral` | 2 | APROVADO | a43c51fd7020a648a |
