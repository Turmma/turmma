# Tarefa 4.0 — A lista se confere antes de sair, e a seguinte não espera a retro à toa

**Funcionalidade:** specs-em-paralelo · **Depende de:** 5.0
**Subagentes obrigatórios:** `privacy-guardian`, `conformidade-reviewer`
**Porte:** pequeno

## Objetivo

O `criar-tasks` mede se a lista termina larga, e diz se pode gerar as tarefas da seguinte com a atual ainda construindo.

## Contexto necessário

- `techspec.md` §5.5; `prd.md` RF3, RF4, RF15
- `cenarios.md`, parte A (`lista.ts`, `--pode-gerar-tarefas`) e parte E
- `estado.ts`: `lerDependencias` (lê a seção inteira: é o defeito da RF15.4) e a linha 345, das specs sem `retro.md`
- O `distribuir`, de `linhas.ts`; os andares, de `maquina.ts`
- A F7: uma tabela de apoio na seção de dependências prendeu a 9.0
- `.claude/rules/40-testes.md`. Cada id da tabela de testes está no `cenarios.md`, parte B ou C, com a mutação que o derruba

## Subtarefas

- [x] 4.1 — `lista.ts`: três linhas, 145 e 105 min, a cadeia, o arquivo que enfileira, o último terço e `**Fim estreito:**`
- [x] 4.2 — `estado.ts`: `--pode-gerar-tarefas` e só a primeira tabela da seção
- [x] 4.3 — As fixtures: o `tasks.md` e os "Arquivos previstos" da F7 e de `telas-do-professor`, da árvore
- [x] 4.4 — `criar-tasks`: os três comandos, a reserva, a retro que chega depois; o modelo do `tasks.md` com `**Migrations reservadas:**`
- [x] 4.5 — `arquiteto.md`: a espera da retro, o `Arquiteto 2`, `maquina.ts parada` e "que veio no `PEDIDO`"
- [x] 4.6 — Testes

## Arquivos previstos

|Arquivo|Novo ou alterado|
|---|---|
|`tools/processo/lista.ts`|novo|
|`tools/processo/lista.test.ts`|novo|
|`tools/processo/estado.ts`|alterado|
|`tools/processo/estado.test.ts`|alterado|
|`tools/processo/__fixtures__/listas/`|novo|
|`tools/processo/harness/textos-do-criar-tasks.test.ts`|novo|
|`.claude/skills/criar-tasks/SKILL.md`|alterado|
|`.claude/skills/criar-tasks/tasks-template.md`|alterado|
|`.claude/agents/arquiteto.md`|alterado|

## Testes que provam a regra

|Cenário|Tipo|O que prova|O que distingue|Caso|
|---|---|---|---|---|
|RF3.1|unidade|com pendente, pode, com os achados e o `estado.md`|`tasks.md` mais velho na branch de `b`|`estado.test.ts` › com tarefa pendente na atual, no andar dela, parte, e diz onde estão os achados e o estado|
|RF3.2|unidade|toda concluída: recusa|com e sem `retro.md` no andar|`estado.test.ts` › com toda tarefa da atual concluída, recusa, mesmo com o retro.md já no andar dela (os dois lados); com duas outras, uma pronta impede mesmo com a outra construindo, e duas prontas saem as duas, em ordem|
|RF3.3|unidade|pousada sem retro: recusa; com retro: pode|andar apagado|`estado.test.ts` › a atual que pousou e não tem mais andar segura, até o retro.md dela chegar à branch de quem pede; a que pousou segura mesmo com o andar ainda aberto e tarefa pendente nele|
|RF3.4|unidade|retro só na `develop`: recusa|`a` fora do registro|`estado.test.ts` › a atual que pousou e não tem mais andar segura… (o retro.md está só na `develop`, e não há registro)|
|RF3.5|unidade|a F0 não trava|sem `estado.md` nem `retro.md`|`estado.test.ts` › a spec antiga, sem estado.md nem retro.md, não trava, com ou sem outra em construção|
|RF3.6|unidade|sem `tasks.md` não conta|as duas em escrita|`estado.test.ts` › a outra ainda sem tasks.md não conta: duas em escrita não se travam|
|RF4.1|unidade|a seção da retro que chega depois|a frase inteira|`textos-do-criar-tasks.test.ts` › a seção da retro que chega depois diz quando aplicar, a quê, e o que não muda|
|RF15.1|unidade|a F7 é acusada e cita `Conversa.tsx`; `telas-do-professor` passa|as duas fixtures|`lista.test.ts` › a F7 é acusada, com a cadeia, o arquivo que enfileira e as linhas paradas, e a saída diz o que fazer; a de telas-do-professor passa|
|RF15.2|unidade|`**Fim estreito:**` só com motivo|rótulo vazio|`lista.test.ts` › com o motivo escrito, passa e mostra o motivo; o rótulo sem motivo, ou citado no meio de uma frase, não vale|
|RF15.3|unidade|ciclo e dependência que não existe: recusa|dois casos|`lista.test.ts` › ciclo é recusa, com as tarefas que nunca partem; dependência que não está na lista é recusa|
|RF15.4|unidade|a segunda tabela não é dependência|mesma seção|`estado.test.ts` › a tabela de apoio, mais abaixo, não prende a tarefa nem muda o que corre junto|
|RF18.1|unidade|`estado.test.ts` passa como está|—|os casos que já havia em `estado.test.ts`, sem mudança (o diff só acrescenta)|
|Parte E|unidade|os três comandos no `criar-tasks`; no `arquiteto.md`, os dois e "que veio no `PEDIDO`"|os comandos existem|`textos-do-criar-tasks.test.ts` › estão todos nos arquivos; tirar um do arquivo deixa o teste vermelho; os comandos citados existem|
|Parte A|unidade|a saída diz a cadeia, o arquivo e as linhas paradas|números da F7: 1,4 linha|`lista.test.ts` › a F7 é acusada… (a saída inteira, linha a linha); com uma linha parada, em média, passa; com duas, é recusado|

## Como testar

- **Dependências:** `estado.test.ts › só a seção de dependências conta: tabela anterior com o mesmo formato não entra`; a segunda tabela vai depois da primeira
- **Fase, do disco:** `estado.test.ts › lê do disco a validação, a revisão da spec, a retro…` (`repositorio`); para o andar da outra, um `worktree`
- **Simulação:** números conhecidos: F7 dá 1,4 linha parada; `telas-do-professor`, 0,7
- **Texto:** `seguir.test.ts`, `REQUISITOS_DO_TEXTO`
- **Rodar:** `npx vitest run --project unidade tools/processo/lista.test.ts`
- **Armadilha:** a fixture é cópia da árvore, e não exemplo escrito à mão

## Autoconferência

As 13 perguntas do `task-template.md`, respondidas no plano.

## Fora do escopo desta tarefa

O `tempo` e a `retro` (3.0). O passo 11, que manda propor a seguinte (11.0).

## Divergências resolvidas nesta tarefa

|Divergência|Motivo|Onde está na spec|
|---|---|---|
|`telas-do-professor` dá 0,7 linha parada, e não os 0,8 que o "Como testar" trazia (já corrigido lá)|0,7 é o que a simulação dá medindo o último terço em tempo, a conta que chega ao 1,4 da F7; a lista passa nos dois casos|`techspec.md` §5.5; `cenarios.md`, parte A, nota de `lista.ts`|
|O arquivo que enfileira é o que mais tempo segurou tarefa pronta no último terço; no empate, o código vem antes do teste e do documento. A cadeia é somada em tempo, e a lista se mede inteira, sem olhar os `[x]`|A spec pede o arquivo e a cadeia sem dizer a conta|`techspec.md` §5.5; `cenarios.md`, parte A, nota de `lista.ts`|
|Recusas a mais: `lista.ts` sem tarefa na lista ou sem o `N_task.md`; `--pode-gerar-tarefas` sem ler a `develop` ou com a pasta do andar da outra apagada|Sem o dado, a resposta "passa" ou "pode" seria falsa|`techspec.md` §5.5; `cenarios.md`, parte A, nota de `lista.ts`|
|O `criar-tasks` gera os arquivos, confere e só então mostra a lista (antes, mostrava e gerava)|O `lista.ts` lê o `tasks.md` e os `N_task.md`, que precisam existir; o prazo de objeção continua contado do aviso|`techspec.md` §5.5; `cenarios.md`, parte E: pede `lista.ts` antes de mostrar|

## Mutações

`--faltando`: nenhuma linha fica sem bloco, salvo o termo abaixo. `--alternativas`: nenhuma sem bloco.

Sem bloco: `andar === undefined` só estreita o tipo. A spec sem andar vem sempre das pousadas, e o termo `pousada` já a barra.

```mutacao
arquivo: tools/processo/estado.ts
teste: tools/processo/estado.test.ts › a tabela de apoio, mais abaixo, não prende a tarefa nem muda o que corre junto
- const tabela = /^\|.*(?:\n\|.*)*/m.exec(secao)?.[0] ?? ''
+ const tabela = secao
```

```mutacao
arquivo: tools/processo/estado.ts
teste: tools/processo/estado.test.ts › seção sem tabela não tem dependência
- const tabela = /^\|.*(?:\n\|.*)*/m.exec(secao)?.[0] ?? ''
+ const tabela = /^\|.*(?:\n\|.*)*/m.exec(secao)![0]
```

```mutacao
arquivo: tools/processo/estado.ts
teste: tools/processo/estado.test.ts › sem a develop para ler, recusa em vez de achar que ninguém pousou
- if (!arquivos.ok) return null
```

```mutacao
arquivo: tools/processo/estado.ts
teste: tools/processo/estado.test.ts › a spec antiga, sem estado.md nem retro.md, não trava, com ou sem outra em construção
- return new Set([...arquivos.saida.matchAll(/^tasks\/prd-([^/]+)\/estado\.md$/gm)].map((achado) => achado[1] ?? ''))
+ return new Set([...arquivos.saida.matchAll(/^tasks\/prd-([^/]+)\/(?:estado|tasks)\.md$/gm)].map((achado) => achado[1] ?? ''))
```

```mutacao
arquivo: tools/processo/estado.ts
teste: tools/processo/estado.test.ts › a que pousou segura mesmo com o andar ainda aberto e tarefa pendente nele
- if (pousada || andar === undefined) return { impede: `${outra} pousou, e o retro.md dela não está nesta branch` }
+ if (andar === undefined) return { impede: `${outra} pousou, e o retro.md dela não está nesta branch` }
```

```mutacao
arquivo: tools/processo/estado.ts
teste: tools/processo/estado.test.ts › andar cuja pasta sumiu é recusa
- if (!existsSync(andar)) return { impede: `a pasta do andar de ${outra} sumiu (${andar}): rode \`git worktree prune\`` }
```

```mutacao
arquivo: tools/processo/estado.ts
teste: tools/processo/estado.test.ts › a outra ainda sem tasks.md não conta
- const tarefas = lerTarefas(ler(join(pasta, 'tasks.md')) ?? '')
+ const tarefas = lerTarefas(ler(join(pasta, 'tasks.md'))!)
```

```mutacao
arquivo: tools/processo/estado.ts
teste: tools/processo/estado.test.ts › a outra ainda sem tasks.md não conta
- if (tarefas.length === 0) return null
```

```mutacao
arquivo: tools/processo/estado.ts
teste: tools/processo/estado.test.ts › com toda tarefa da atual concluída, recusa
- if (tarefas.every((tarefa) => tarefa.feita)) return { impede: `${outra} concluiu todas as tarefas, e o retro.md dela não está nesta branch` }
```

```mutacao
arquivo: tools/processo/estado.ts
teste: tools/processo/estado.test.ts › sem a develop para ler, recusa em vez de achar que ninguém pousou
- if (pousadas === null) return recusa('a branch develop não se lê, e sem ela não se sabe que spec pousou')
```

```mutacao
arquivo: tools/processo/estado.ts
teste: tools/processo/estado.test.ts › andar de branch que não é de spec não conta
- .filter((andar) => andar.branch.startsWith(PREFIXO_DA_BRANCH_DE_SPEC) && !andar.branch.includes(SUFIXO_DA_LINHA))
+ .filter((andar) => !andar.branch.includes(SUFIXO_DA_LINHA))
```

```mutacao
arquivo: tools/processo/estado.ts
teste: tools/processo/estado.test.ts › a própria spec não se espera, nem o andar de uma linha conta
- .filter((andar) => andar.branch.startsWith(PREFIXO_DA_BRANCH_DE_SPEC) && !andar.branch.includes(SUFIXO_DA_LINHA))
+ .filter((andar) => andar.branch.startsWith(PREFIXO_DA_BRANCH_DE_SPEC))
```

```mutacao
arquivo: tools/processo/estado.ts
teste: tools/processo/estado.test.ts › a própria spec não se espera, nem o andar de uma linha conta
- .filter((outra) => outra !== funcionalidade && !existsSync(join(raiz, 'tasks', `prd-${outra}`, 'retro.md')))
+ .filter((outra) => !existsSync(join(raiz, 'tasks', `prd-${outra}`, 'retro.md')))
```

```mutacao
arquivo: tools/processo/estado.ts
teste: tools/processo/estado.test.ts › a atual que pousou e não tem mais andar segura
- .filter((outra) => outra !== funcionalidade && !existsSync(join(raiz, 'tasks', `prd-${outra}`, 'retro.md')))
+ .filter((outra) => outra !== funcionalidade)
```

```mutacao
arquivo: tools/processo/estado.ts
teste: tools/processo/estado.test.ts › a outra ainda sem tasks.md não conta
- const ditos = semRetro.map((outra) => oQueAOutraDiz(outra, pousadas.has(outra), andares.get(outra))).filter((dito) => dito !== null)
+ const ditos = semRetro.map((outra) => oQueAOutraDiz(outra, pousadas.has(outra), andares.get(outra))) as Exclude<SobreAOutra, null>[]
```

```mutacao
arquivo: tools/processo/estado.ts
teste: tools/processo/estado.test.ts › com tarefa pendente na atual, no andar dela, parte
- const impedem = ditos.flatMap((dito) => ('impede' in dito ? [dito.impede] : []))
+ const impedem = ditos.flatMap((dito) => [(dito as { impede: string }).impede])
```

```mutacao
arquivo: tools/processo/estado.ts
teste: tools/processo/estado.test.ts › com toda tarefa da atual concluída, recusa
- if (impedem.length > 0) return recusa(`o criar-tasks de ${funcionalidade} espera a retro: ${impedem.join('; ')}.`)
```

```mutacao
arquivo: tools/processo/estado.ts
teste: tools/processo/estado.test.ts › com tarefa pendente na atual, no andar dela, parte
- const ateAqui = ditos.flatMap((dito) => ('ateAqui' in dito ? [dito.ateAqui] : []))
+ const ateAqui: string[] = []
```

```mutacao
arquivo: tools/processo/estado.ts
teste: tools/processo/estado.test.ts › como comando, sai 0 quando pode e 1 quando espera ou falta a funcionalidade
- if (argumentos.includes('--pode-gerar-tarefas')) {
+ if (argumentos.includes('--outro')) {
```

```mutacao
arquivo: tools/processo/estado.ts
teste: tools/processo/estado.test.ts › como comando, sai 0 quando pode e 1 quando espera ou falta a funcionalidade
- const resultado = nome === undefined ? recusa('use `estado.ts --pode-gerar-tarefas <funcionalidade>`') : podeGerarTarefas(raiz, nome)
+ const resultado = podeGerarTarefas(raiz, String(nome))
```

```mutacao
arquivo: tools/processo/estado.ts
teste: tools/processo/estado.test.ts › o resumo da sessão continua saindo pelo comando
- } else if (argumentos.includes('--resumo')) process.stdout.write(`${resumo(raiz)}\n`)
+ } else if (argumentos.includes('--outro')) process.stdout.write(`${resumo(raiz)}\n`)
```

```mutacao
arquivo: tools/processo/lista.ts
teste: tools/processo/lista.test.ts › dependência que não está na lista é recusa
- if (falta.length > 0) return `a ${nome(tarefa.numero)} depende de ${falta.map(nome).join(', ')}, que não está na lista`
+ if (falta.length > 99) return `a ${nome(tarefa.numero)} depende de ${falta.map(nome).join(', ')}, que não está na lista`
```

```mutacao
arquivo: tools/processo/lista.ts
teste: tools/processo/lista.test.ts › a F7 é acusada
- const maiorCadeia = (cadeias: readonly Cadeia[]) => cadeias.reduce<Cadeia>((maior, cadeia) => (cadeia.minutos > maior.minutos ? cadeia : maior), { numeros: [], minutos: 0 })
+ const maiorCadeia = (cadeias: readonly Cadeia[]) => cadeias.reduce<Cadeia>((maior, cadeia) => (maior.numeros.length === 0 ? cadeia : maior), { numeros: [], minutos: 0 })
```

```mutacao
arquivo: tools/processo/lista.ts
teste: tools/processo/lista.test.ts › a F7 é acusada
  const tarefa = plano.find((candidata) => candidata.numero === partida.tarefa) as TarefaDaLista
- correndo.push({ tarefa, fim: agora + tarefa.minutos })
+ correndo.push({ tarefa, fim: agora + MINUTOS_POR_PORTE.pequeno })
```

```mutacao
arquivo: tools/processo/lista.ts
teste: tools/processo/lista.test.ts › ciclo é recusa
- if (correndo.length === 0) return `há ciclo nas dependências: ${plano.filter((tarefa) => !feitas.has(tarefa.numero)).map((tarefa) => nome(tarefa.numero)).join(', ')} nunca partem`
+ if (correndo.length === 0) return []
```

```mutacao
arquivo: tools/processo/lista.ts
teste: tools/processo/lista.test.ts › só cita quem está pronta e esperando
- const esperando = plano.filter((tarefa) => !feitas.has(tarefa.numero) && !rodando.includes(tarefa) && tarefa.dependeDe.every((numero) => feitas.has(numero)))
+ const esperando = plano.filter((tarefa) => !rodando.includes(tarefa) && tarefa.dependeDe.every((numero) => feitas.has(numero)))
```

```mutacao
arquivo: tools/processo/lista.ts
teste: tools/processo/lista.test.ts › só cita quem está pronta e esperando
- const esperando = plano.filter((tarefa) => !feitas.has(tarefa.numero) && !rodando.includes(tarefa) && tarefa.dependeDe.every((numero) => feitas.has(numero)))
+ const esperando = plano.filter((tarefa) => !feitas.has(tarefa.numero) && tarefa.dependeDe.every((numero) => feitas.has(numero)))
```

```mutacao
arquivo: tools/processo/lista.ts
teste: tools/processo/lista.test.ts › só cita quem está pronta e esperando
- const esperando = plano.filter((tarefa) => !feitas.has(tarefa.numero) && !rodando.includes(tarefa) && tarefa.dependeDe.every((numero) => feitas.has(numero)))
+ const esperando = plano.filter((tarefa) => !feitas.has(tarefa.numero) && !rodando.includes(tarefa))
```

```mutacao
arquivo: tools/processo/lista.ts
teste: tools/processo/lista.test.ts › a F7 é acusada
- for (const item of correndo) if (item.fim <= agora) feitas.add(item.tarefa.numero)
+ for (const item of correndo) feitas.add(item.tarefa.numero)
  correndo = correndo.filter((item) => item.fim > agora)
```

```mutacao
arquivo: tools/processo/lista.ts
teste: tools/processo/lista.test.ts › quem espera por mexer no contrato compartilhado
- if (seSobrepoem(arquivo, candidato)) comuns.add(arquivo.length >= candidato.length ? arquivo : candidato)
+ comuns.add(arquivo.length >= candidato.length ? arquivo : candidato)
```

```mutacao
arquivo: tools/processo/lista.ts
teste: tools/processo/lista.test.ts › o arquivo que segura é citado no lugar da pasta que o cobre
- if (seSobrepoem(arquivo, candidato)) comuns.add(arquivo.length >= candidato.length ? arquivo : candidato)
+ if (seSobrepoem(arquivo, candidato)) comuns.add(arquivo.length < candidato.length ? arquivo : candidato)
```

```mutacao
arquivo: tools/processo/lista.ts
teste: tools/processo/lista.test.ts › no empate, cita o código, e não o teste dele nem o documento
- const ehTesteOuDocumento = (arquivo: string) => /\.(test|spec)\.|\.md$/.test(arquivo)
+ const ehTesteOuDocumento = (arquivo: string) => /\.md$/.test(arquivo)
```

```mutacao
arquivo: tools/processo/lista.ts
teste: tools/processo/lista.test.ts › no empate, cita o código, e não o teste dele nem o documento
- const ehTesteOuDocumento = (arquivo: string) => /\.(test|spec)\.|\.md$/.test(arquivo)
+ const ehTesteOuDocumento = (arquivo: string) => /\.(test|spec)\./.test(arquivo)
```

```mutacao
arquivo: tools/processo/lista.ts
teste: tools/processo/lista.test.ts › a F7 é acusada
- const duracao = trechos[trechos.length - 1]?.ate ?? 0
+ const duracao = trechos[0]?.ate ?? 0
```

```mutacao
arquivo: tools/processo/lista.ts
teste: tools/processo/lista.test.ts › o arquivo citado é o que segura no último terço
- if (noFim === 0) continue
```

```mutacao
arquivo: tools/processo/lista.ts
teste: tools/processo/lista.test.ts › soma o tempo de cada espera
- for (const arquivo of arquivosEmComum(tarefa, trecho.rodando)) pesos.set(arquivo, (pesos.get(arquivo) ?? 0) + noFim)
+ for (const arquivo of arquivosEmComum(tarefa, trecho.rodando)) pesos.set(arquivo, noFim)
```

```mutacao
arquivo: tools/processo/lista.ts
teste: tools/processo/lista.test.ts › a F7 é acusada
- pesoDoOutro - pesoDoUm || Number(ehTesteOuDocumento(um)) - Number(ehTesteOuDocumento(outro)) || um.localeCompare(outro),
+ Number(ehTesteOuDocumento(um)) - Number(ehTesteOuDocumento(outro)) || um.localeCompare(outro),
```

```mutacao
arquivo: tools/processo/lista.ts
teste: tools/processo/lista.test.ts › no empate, cita o código, e não o teste dele nem o documento
- pesoDoOutro - pesoDoUm || Number(ehTesteOuDocumento(um)) - Number(ehTesteOuDocumento(outro)) || um.localeCompare(outro),
+ pesoDoOutro - pesoDoUm || um.localeCompare(outro),
```

```mutacao
arquivo: tools/processo/lista.ts
teste: tools/processo/lista.test.ts › no empate entre dois arquivos de código, cita o primeiro pelo nome
- pesoDoOutro - pesoDoUm || Number(ehTesteOuDocumento(um)) - Number(ehTesteOuDocumento(outro)) || um.localeCompare(outro),
+ pesoDoOutro - pesoDoUm || Number(ehTesteOuDocumento(um)) - Number(ehTesteOuDocumento(outro)),
```

```mutacao
arquivo: tools/processo/lista.ts
teste: tools/processo/lista.test.ts › a de telas-do-professor passa
- return { paradas: paradas / duracao, enfileira: primeiro?.[0] ?? null }
+ return { paradas: paradas / duracao, enfileira: primeiro![0] }
```

```mutacao
arquivo: tools/processo/lista.ts
teste: tools/processo/lista.test.ts › o rótulo sem motivo, ou citado no meio de uma frase, não vale
- const motivo = new RegExp(`^${ROTULO_DO_FIM_ESTREITO.replace(/\*/g, '\\*')}(.*)$`, 'm').exec(conteudoTasks)?.[1]?.trim()
+ const motivo = new RegExp(`${ROTULO_DO_FIM_ESTREITO.replace(/\*/g, '\\*')}(.*)$`, 'm').exec(conteudoTasks)?.[1]?.trim()
```

```mutacao
arquivo: tools/processo/lista.ts
teste: tools/processo/lista.test.ts › a F7 é acusada
- return motivo === undefined || motivo === '' ? null : motivo
+ return motivo === '' ? null : motivo
```

```mutacao
arquivo: tools/processo/lista.ts
teste: tools/processo/lista.test.ts › o rótulo sem motivo, ou citado no meio de uma frase, não vale
- return motivo === undefined || motivo === '' ? null : motivo
+ return motivo === undefined ? null : motivo
```

```mutacao
arquivo: tools/processo/lista.ts
teste: tools/processo/lista.test.ts › funcionalidade sem tarefa e tarefa sem documento são recusa
- if (doPlano.length === 0) return recusa(`não há tarefa em tasks/prd-${funcionalidade}/tasks.md`)
```

```mutacao
arquivo: tools/processo/lista.ts
teste: tools/processo/lista.test.ts › funcionalidade sem tarefa e tarefa sem documento são recusa
- if (!existsSync(documento)) return recusa(`a ${nome(tarefa.numero)} não tem ${String(tarefa.numero)}_task.md, de onde vêm o porte e os arquivos`)
```

```mutacao
arquivo: tools/processo/lista.ts
teste: tools/processo/lista.test.ts › dependência que não está na lista é recusa
- if (falta !== null) return recusa(falta)
```

```mutacao
arquivo: tools/processo/lista.ts
teste: tools/processo/lista.test.ts › ciclo é recusa
- if (typeof trechos === 'string') return recusa(trechos)
```

```mutacao
arquivo: tools/processo/lista.ts
teste: tools/processo/lista.test.ts › a de telas-do-professor passa
- `Arquivo que enfileira no último terço: ${enfileira ?? 'nenhum'}`,
+ `Arquivo que enfileira no último terço: ${enfileira ?? ''}`,
```

```mutacao
arquivo: tools/processo/lista.ts
teste: tools/processo/lista.test.ts › com uma linha parada, em média, passa; com duas, é recusado
- if (paradas <= LINHAS_PARADAS_TOLERADAS) return { codigo: 0, texto: relatorio.join('\n') }
+ if (paradas < LINHAS_PARADAS_TOLERADAS) return { codigo: 0, texto: relatorio.join('\n') }
```

```mutacao
arquivo: tools/processo/lista.ts
teste: tools/processo/lista.test.ts › com o motivo escrito, passa e mostra o motivo
- if (motivo !== null) return { codigo: 0, texto: [...relatorio, `Fim estreito aceito: ${motivo}`].join('\n') }
```

```mutacao
arquivo: tools/processo/lista.ts
teste: tools/processo/lista.test.ts › sai 0 na lista que passa e 1 na acusada ou sem a funcionalidade
- if (import.meta.filename === process.argv[1]) {
+ if (process.argv[1] === '') {
```

```mutacao
arquivo: tools/processo/lista.ts
teste: tools/processo/lista.test.ts › sai 0 na lista que passa e 1 na acusada ou sem a funcionalidade
- const resultado = funcionalidade === undefined ? recusa('use `lista.ts <funcionalidade>`') : conferirLista(process.cwd(), funcionalidade)
+ const resultado = conferirLista(process.cwd(), String(funcionalidade))
```

```mutacao
arquivo: tools/processo/estado.ts
teste: tools/processo/estado.test.ts › com duas outras, uma pronta impede mesmo com a outra construindo
- if (impedem.length > 0) return recusa(`o criar-tasks de ${funcionalidade} espera a retro: ${impedem.join('; ')}.`)
+ if (impedem.length > 0 && impedem.length === ditos.length) return recusa(`o criar-tasks de ${funcionalidade} espera a retro: ${impedem.join('; ')}.`)
```

```mutacao
arquivo: tools/processo/estado.ts
teste: tools/processo/estado.test.ts › com duas outras, uma pronta impede mesmo com a outra construindo
- if (impedem.length > 0) return recusa(`o criar-tasks de ${funcionalidade} espera a retro: ${impedem.join('; ')}.`)
+ if (impedem.length > 0) return recusa(`o criar-tasks de ${funcionalidade} espera a retro: ${impedem[0]}.`)
```

```mutacao
arquivo: tools/processo/estado.ts
teste: tools/processo/estado.test.ts › com duas outras, uma pronta impede mesmo com a outra construindo
  .filter((outra) => outra !== funcionalidade && !existsSync(join(raiz, 'tasks', `prd-${outra}`, 'retro.md')))
- .sort()
```

```mutacao
arquivo: tools/processo/lista.ts
teste: tools/processo/lista.test.ts › no empate, cita o código, e não o teste dele nem o documento
- const ehTesteOuDocumento = (arquivo: string) => /\.(test|spec)\.|\.md$/.test(arquivo)
+ const ehTesteOuDocumento = (arquivo: string) => /\.(test)\.|\.md$/.test(arquivo)
```

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| revisor-geral (1ª) | "`tools/processo/estado.ts` usa `CLAUDE_PROJECT_DIR` antes do diretório atual. [...] Para `--pode-gerar-tarefas`, o diretório atual é mais seguro, e é o que o `lista.ts` já usa." | `TODO.md`, "Processo e dívida do F0": muda o comportamento do comando; nenhuma tarefa pendente toca o `estado.ts` |
| revisor-geral (1ª) | "O `lista.ts` a simula correndo sozinha, o que pode causar o fim estreito, mas a saída mostra "Arquivo que enfileira: nenhum". Citar essas tarefas na recusa pouparia a procura." | `TODO.md`, "Processo e dívida do F0": muda a saída do comando; nenhuma tarefa pendente toca o `lista.ts` |
| test-engineer (2ª) | "`tools/processo/harness/textos-do-criar-tasks.test.ts:44`: esta asserção ficou redundante, porque a da linha 45 já contém o mesmo trecho. Pode sair." | recusada: sobreposta, e não muda o que o teste prova nem esconde falha |
| revisor-geral (2ª) | "**Frase provisória sem dono.** `.claude/agents/arquiteto.md` agora diz "Para a parada, vale este papel, e não o comando que o `protocolo.md` ainda cita". A frase fica falsa quando a 11.0 trocar o `protocolo.md`, e a 11.0 põe o `arquiteto.md` fora do escopo dela [...]. Anote a retirada na 11.0 ou no `TODO.md`." | `TODO.md`, "Processo e dívida do F0", com dono a 11.0 |
| revisor-geral (2ª) | "**A skill `retro` ainda ensina o comando antigo.** `.claude/skills/retro/SKILL.md:26` manda usar `maestri floor status "Arquiteto 2: …" --state blocked`. [...]" | Tarefa 3.0, que altera o arquivo (`3_task.md`, "Arquivos previstos"; `cenarios.md`, parte E, já pede a troca) |
| revisor-geral (2ª) | "**Texto da recusa com a pasta sumida.** Em `podeGerarTarefas` [...], a saída fica "espera a retro: a pasta do andar de X sumiu…", mas ali não é a retro que falta. Um prefixo neutro, como "não pode sair agora:", serviria aos três motivos." | `TODO.md`, "Processo e dívida do F0": muda a saída do comando; nenhuma tarefa pendente toca o `estado.ts` |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2027-01-02 03:39:24 | 2027-01-02 03:39:47 | `privacy-guardian` | 1 | APROVADO | aa3d8e7e2b828ce73 |
| 2027-01-02 03:39:26 | 2027-01-02 03:39:51 | `conformidade-reviewer` | 1 | APROVADO | a5ea4895268c68518 |
| 2027-01-02 03:39:31 | 2027-01-02 03:40:30 | `revisor-geral` | 1 | APROVADO | a71e4c067aca1b993 |
| 2027-01-02 03:39:29 | 2027-01-02 03:40:50 | `test-engineer` | 1 | APROVADO | aea99f26d7b9a1183 |
| 2027-01-02 03:58:17 | 2027-01-02 03:58:29 | `conformidade-reviewer` | 2 | APROVADO | adffbd7565a01d604 |
| 2027-01-02 03:58:14 | 2027-01-02 03:58:31 | `privacy-guardian` | 2 | APROVADO | a9c4a64f0a38c490d |
| 2027-01-02 03:58:20 | 2027-01-02 03:58:43 | `test-engineer` | 2 | APROVADO | aec672bd7d4347b04 |
| 2027-01-02 03:58:23 | 2027-01-02 03:58:46 | `revisor-geral` | 2 | APROVADO | ae193fe040d51dfd1 |
