# Tarefa 7.0 — Pousa uma de cada vez, com a soma verde

**Funcionalidade:** specs-em-paralelo · **Depende de:** 1.0, 6.0
**Subagentes obrigatórios:** `privacy-guardian`, `infra-guardian`
**Porte:** grande

## Objetivo

Uma spec ou avulsa só valida e pousa com a `develop` nova dentro dela e a esteira verde sobre a soma, e com a vez na mão.

## Contexto necessário

- `techspec.md` §5.4, §7, §7c; `prd.md` RF10, RF11, §7
- `cenarios.md`, parte A (`pouso.ts` e "Em todos"), parte C e parte E
- `esteira.ts`: `situacaoDoFechamento`, `execucoesDoGh`, `ehSoDocumento`; não o altere (a 9.0 altera)
- `portao.ts`: `lerCarimbo`, para o GitHub fora do ar
- `sobATrava`, de `quadro.ts`, e `comAMaquina`, da 1.0. A ordem é Q antes de M
- `reserva.ts` (1.0), para a faixa cruzada; o `migrations.ts` é da 5.0 e não entra aqui
- `.claude/rules/40-testes.md`. Cada id da tabela de testes está no `cenarios.md`, parte B ou C, com a mutação que o derruba

## Subtarefas

- [x] 7.1 — `trazer`: recusas, merge, `--abort` no conflito (código 4) e no teto, e as linhas que entraram em `docs/lgpd.md`
- [x] 7.2 — `validar` e `--fim`; `conferir`, na spec e em `correcao/`
- [x] 7.3 — `pegar`, que confere de novo com a vez; `soltar <dona> [--pousou]`, de qualquer checkout
- [x] 7.4 — O passo 8 (os seis comandos no lugar do merge à mão) e `validar/SKILL.md`
- [x] 7.5 — Testes

## Arquivos previstos

|Arquivo|Novo ou alterado|
|---|---|
|`tools/processo/pouso.ts`|novo|
|`tools/processo/pouso.test.ts`|novo|
|`tools/processo/pouso.int.test.ts`|novo|
|`tools/processo/gh-de-teste.ts`|novo|
|`tools/processo/harness/textos-do-pouso.test.ts`|novo|
|`.claude/skills/seguir/passos/8-validacao-e-pouso.md`|alterado|
|`.claude/skills/validar/SKILL.md`|alterado|
|`tools/processo/andares-de-teste.ts`|alterado (`andaresDoPouso`; `naFila` exportada)|
|`tools/processo/maquina.ts`|alterado (`lerRegistro` exportada, para o `pegar` dizer o motivo antes da trava)|
|`tools/processo/estado.ts`|alterado (`rodadaQueVale`, que o `lerValidacao` e o `conferir` usam)|

## Testes que provam a regra

|Cenário|Tipo|O que prova|O que distingue|Caso|
|---|---|---|---|---|
|RF6.24|unidade|`soltar` sem `--pousou` não grava `pousada`; com ela, grava|o registro antes e depois|`pouso.test.ts` › sem `--pousou` a spec não fica pousada; com ele, e o commit na develop, fica|
|RF9.17|unidade|`D` repetido: recusa no `conferir`|títulos diferentes|`pouso.test.ts` › recusa a D repetida com outro título, e aceita a mesma linha duas vezes|
|RF10.1|unidade|seis recusas do `conferir`|uma por condição|`pouso.test.ts` › recusa quando a develop local andou; › recusa quando só a develop do GitHub andou; › recusa a esteira vermelha, rodando e sem execução no último commit com código; › recusa a spec sem validação|
|RF10.2|unidade|sem GitHub: `trazer` segue, `conferir` pede o carimbo|com e sem carimbo|`pouso.test.ts` › sem o GitHub, traz e avisa que a esteira não foi conferida; › sem o GitHub, pede o portão completo começado depois do último código; › sem o GitHub, o portão vale com documento commitado depois dele, e não com código alterado depois dele|
|RF10.3|unidade|`validar` sem a `develop`: recusa|—|`pouso.test.ts` › recusa sem a develop no HEAD, e não toma a vez|
|RF10.4|unidade|a vez vale entre spec e avulsa|os dois sentidos|`pouso.test.ts` › a vez da spec recusa a avulsa, a da avulsa recusa a spec, e a correção não pede validação|
|RF10.5|processo|`--pousou` no térreo, sem o andar|fora da `develop`; sem a vez|`pouso.int.test.ts` › o `soltar --pousou` roda no térreo, com o andar já desfeito; `pouso.test.ts` › só a dona solta a vez|
|RF10.7|processo|avulsa traz a `develop` vermelha; a spec não|documento novo na `develop`|`pouso.int.test.ts` › com a develop vermelha e um documento novo, a avulsa traz, fica verde e pousa; a spec segue recusada|
|RF10.8|unidade|apaga só as reservas da dona|reserva da outra|`pouso.test.ts` › o `--pousou` marca só a dona e apaga só as reservas de decisão da dona; a desistência não apaga nenhuma|
|RF10.9|unidade|documento sobre código verde: traz|último commit de documento|`pouso.test.ts` › traz com o último commit da develop só de documento, sobre código verde|
|RF10.10|unidade|com código recebido, exige verde|correndo e verde|`pouso.test.ts` › a spec que recebeu código da develop espera a esteira verde sobre a soma|
|RF10.11|unidade|uma spec só: como hoje|correndo|`pouso.test.ts` › a spec que não recebeu código da develop parte sem esperar a esteira|
|RF10.12|unidade|a vez da outra; `--fim` libera|—|`pouso.test.ts` › a vez da outra recusa desde quando, e só o `--fim` da dona a libera|
|RF10.13|unidade|quando manda validar de novo|código dela, alheio, documento|`pouso.test.ts` › manda validar de novo quando a develop trouxe código em arquivo da spec; › não manda validar de novo quando veio só o arquivo alheio ou o documento; › manda validar de novo quando a develop renomeou e alterou um arquivo da spec; › manda validar de novo quando a develop altera, depois da validação, o arquivo da spec que renomeou antes; › com o arquivo da spec renomeado antes da validação, o alheio que só uma das develop tem não pede outra; › manda validar de novo quando a resolução à mão fica com o arquivo da develop que a spec só tinha renomeado; › manda validar de novo pelo código que só a develop do GitHub tem; › sem o GitHub, manda validar de novo pelo código que só a develop local tem|
|RF10.14|unidade|`b` pousa antes: `a` traz|`a` é a atual|`pouso.test.ts` › b pousa primeiro: a é recusada até trazer a develop|
|RF10.15|processo|sete recusas do `trazer`|árvore e HEAD como estavam|`pouso.int.test.ts` › recusa a esteira da develop (vermelha, rodando, sem execução); › recusa a árvore suja; › recusa sem o driver; › o conflito sai com o código 4; › recusa a soma que passa do teto|
|RF10.16|unidade|o passo 8 cita os comandos, na ordem|cada um|`textos-do-pouso.test.ts` › o pouso no passo 8: tem os comandos, na ordem (o passo 10 é da 11.0)|
|RF11.5|processo|imprime o mapa; nada se não mudou|os dois casos|`pouso.int.test.ts` › traz, e imprime as linhas que entraram no mapa de docs/lgpd.md; › não imprime o mapa quando ele não mudou|
|C5|processo|avulsa e spec pedem a vez|—|`pouso.int.test.ts` › C5: a avulsa e a spec pedem a vez do pouso, e só uma recebe|
|C6|processo|`pegar` e `validar` em dobro|—|`pouso.int.test.ts` › C6: duas specs pedem a vez do pouso; › C6: duas specs pedem o Validador|
|C8|processo|pouso entre o `conferir` e o `pegar`|o `gh` falso para no sinal|`pouso.int.test.ts` › C8: a outra pousa entre o `conferir` e a vez, e a vez não fica|
|C12|processo|`trazer` e encontro|o HEAD tem os dois|`pouso.int.test.ts` › espera o encontro que está com o quadro, e o HEAD fica com os dois|
|Parte A|unidade|cada recusa e efeito de `pouso.ts`, com a faixa cruzada|`pegar` de novo regrava|`pouso.test.ts` inteiro; › recusa a faixa de migration cruzada; › pegar grava o commit, e pedido de novo pela mesma dona confere e regrava; › com o registro da máquina ilegível, o pegar recusa e não grava nada; › a correção avulsa recusa a D repetida, a faixa cruzada e a develop que andou, como a spec|
|Parte E|unidade|`pouso.ts validar` na skill `validar`|o comando existe|`textos-do-pouso.test.ts` › o pouso em `validar/SKILL.md`; › os comandos citados existem no pouso.ts|

## Como testar

- **`gh`:** a saída real recortada em `__fixtures__/esteira/`, servida por um `gh` falso no `PATH` (`gh-de-teste.ts`, que a 12.0 também usa), como o `npm` de `linhas.test.ts › sem lock novo: npm run typecheck…`
- **Situação da esteira:** `esteira.test.ts › o verde de um commit só de documento posterior ao código vale…`
- **Merge e origem:** `andaresComOrigem`, em `andares-de-teste.ts`
- **Corridas:** a trava segurada pelo teste (parte C); C8 e C12 com arquivo-sinal
- **Rodar:** `npx vitest run --project processo tools/processo/pouso.int.test.ts`
- **Armadilhas:** a fixture sai sem login nem e-mail; em cada recusa, afirme o motivo

## Autoconferência

As 13 perguntas do `task-template.md`, respondidas no plano.

## Fora do escopo desta tarefa

O passo 10 (11.0). O aviso de vez presa no quadro (3.0) e o `--tirar` (1.0). O driver (6.0).

## Divergências resolvidas nesta tarefa

| Divergência | Motivo | Onde está na spec |
|---|---|---|
| Sem o GitHub, o carimbo do portão completo só vale se começou depois do último commit com código | Com a árvore limpa, o carimbo tirado antes do merge valeria, e ele não provou a soma | `techspec.md` §5.4; `cenarios.md` §A, comandos (`validar` e `conferir`) |
| O `trazer` junta a `develop` local e a do GitHub quando uma não contém a outra, e recusa na spec (a avulsa avisa) a local com código que não foi para o GitHub | As duas podem ter trabalho, e código não enviado não rodou em esteira nenhuma | `techspec.md` §5.4; `cenarios.md` §A, comandos (`trazer`) |
| O `trazer` volta ao commit de antes (`git reset --hard`) em vez do `merge --abort`, e confere o teto da base também depois do merge | O `--abort` não desfaz o primeiro merge quando o conflito é no segundo; o avanço simples não passa pelo `pre-merge-commit` | `techspec.md` §5.4; `cenarios.md: não descreve` o comando do git (o RF10.15 pede a árvore e o HEAD como estavam, e vale) |
| O `conferir` decide a revalidação pela linha "Commit validado" da mesma rodada do veredito, e recusa a validação sem ela | É o único registro do que o Validador viu; a rodada de uma tarefa no topo não vale | `techspec.md` §5.4; `cenarios.md` §A, comandos (`conferir`) |
| O `validar` recusa a correção avulsa | A vez do Validador é de uma funcionalidade, e a avulsa não se valida | `techspec.md` §5.4; `cenarios.md` §A, comandos (`validar`) |

## Mutações

--faltando: 127 linhas (109 blocos, 18 motivos)

Os dois números do parêntese são linhas do `--faltando`: as cobertas por bloco e as cobertas por motivo. A seção tem 160 blocos,
porque há bloco para o que ele não lista (a trava, a segunda conferência, a leitura sob a trava, as gravações do registro).

Motivos. Termos sem bloco em `pouso.ts`, todos só estreitamento de tipo (sem eles o comportamento é o mesmo):

- `carimbo === null`: o `avaliarCarimbo` já recusa o carimbo ausente
- `codigo === undefined`: só um histórico de 200 commits sem código nenhum chega a ele
- `validado === undefined`: o `rev-parse` de `existe` já recusa o que não é commit
- `vez.commit === null`: o `--is-ancestor` de um commit ausente já falha

As 14 linhas de `andares-de-teste.ts` e `gh-de-teste.ts` são o preparo dos casos: sem cada uma, é o caso que a usa que cai, e
não há cláusula de produto a provar nelas.

Sobrevivem à mutação e não pedem teste, porque o resultado é o mesmo sem elas:

- `--no-renames` no `git diff` de `arquivosDaSpec`: o nome antigo já vem dos commits. Fica para ler tudo do mesmo jeito
- `diferemDe[0] ?? []`: só estreitamento de tipo; o `developForaDoHead` já recusou sem a `develop`
- `--no-merges` no `git log` de `arquivosDaSpec`: o log não lista arquivo de merge
- `--merges` e `foraDaDevelop` no `rev-list` de `trazidoDaDevelop`: o commit a mais não tem pai fora da `develop`, e sai vazio;
  só poupam leitura

```mutacao
arquivo: tools/processo/pouso.ts
teste: tools/processo/pouso.test.ts › a spec que não recebeu código da develop parte
-const linhasDe = (texto: string) => texto.split('\n').filter((linha) => linha !== '')
+const linhasDe = (texto: string) => texto.split('\n')
```

```mutacao
arquivo: tools/processo/pouso.ts
teste: tools/processo/pouso.test.ts › recusam a branch feature/x
-if (branch.startsWith(PREFIXO_DA_BRANCH_DE_SPEC) && !branch.includes(SUFIXO_DA_LINHA)) {
+if (!branch.includes(SUFIXO_DA_LINHA)) {
```

```mutacao
arquivo: tools/processo/pouso.ts
teste: tools/processo/pouso.test.ts › recusam a branch spec/exemplo--l1
-if (branch.startsWith(PREFIXO_DA_BRANCH_DE_SPEC) && !branch.includes(SUFIXO_DA_LINHA)) {
+if (branch.startsWith(PREFIXO_DA_BRANCH_DE_SPEC)) {
```

```mutacao
arquivo: tools/processo/pouso.ts
teste: tools/processo/pouso.test.ts › a correção avulsa não se valida
-if (branch.startsWith(PREFIXO_DA_BRANCH_DE_CORRECAO)) return { branch, dona: branch.slice(PREFIXO_DA_BRANCH_DE_CORRECAO.length), tipo: 'avulsa' }
+if (branch.startsWith('nunca/')) return { branch, dona: branch.slice(PREFIXO_DA_BRANCH_DE_CORRECAO.length), tipo: 'avulsa' }
```

```mutacao
arquivo: tools/processo/pouso.ts
teste: tools/processo/pouso.test.ts › com o HEAD solto
-return recusa(`este comando roda em spec/<funcionalidade> ou em correcao/<slug>, e aqui é ${branch || 'um HEAD solto'}.`)
+return recusa(`este comando roda em spec/<funcionalidade> ou em correcao/<slug>, e aqui é ${branch}.`)
```

```mutacao
arquivo: tools/processo/pouso.ts
teste: tools/processo/pouso.test.ts › traz com o último commit da develop só de documento
-if (!soDocumento) break
+if (commits.length === 1) break
```

```mutacao
arquivo: tools/processo/pouso.ts
teste: tools/processo/pouso.test.ts › recusa a esteira vermelha
-const commit = curto(situacao.commit?.sha ?? '')
+const commit = ''
```

```mutacao
arquivo: tools/processo/pouso.ts
teste: tools/processo/pouso.test.ts › a spec pronta pode pousar
-env: opcoes.ambiente ?? process.env,
+env: process.env,
```

```mutacao
arquivo: tools/processo/pouso.ts
teste: tools/processo/pouso.test.ts › sem o GitHub, pede o portão completo
-if (execucoes === null) return { tipo: 'sem-github' }
+if (execucoes === null) return { tipo: 'verde' }
```

```mutacao
arquivo: tools/processo/pouso.ts
teste: tools/processo/pouso.test.ts › sem o GitHub, pede o portão completo
 } catch {
-return null
+return []
```

```mutacao
arquivo: tools/processo/pouso.ts
teste: tools/processo/pouso.test.ts › a spec pronta pode pousar
-if (situacao.tipo === 'verde') return { tipo: 'verde' }
+if (situacao.tipo === 'verde') return { tipo: 'sem-github' }
```

```mutacao
arquivo: tools/processo/pouso.ts
teste: tools/processo/pouso.test.ts › a develop local com código não enviado entra com o aviso
-if (noGithub.tipo !== 'verde') return noGithub
+if (noGithub.tipo === 'sem-verde') return noGithub
```

```mutacao
arquivo: tools/processo/pouso.ts
teste: tools/processo/pouso.test.ts › traz com o último commit da develop só de documento
-if (comCodigo === undefined) return noGithub
+if (comCodigo === 'nunca') return noGithub
```

```mutacao
arquivo: tools/processo/pouso.ts
teste: tools/processo/pouso.test.ts › o portão da tarefa não vale pelo completo
-if (carimbo === null || avaliarCarimbo(carimbo, SUITES_DO_PORTAO_COMPLETO, alteracoes, lerInstantaneos(raiz)[CHAVE_DO_PORTAO]) !== null) return false
+if (carimbo === null) return false
```

```mutacao
arquivo: tools/processo/pouso.ts
teste: tools/processo/pouso.test.ts › pede o portão completo começado depois do último código
-return codigo === undefined || Date.parse(carimbo.inicio) >= Number(git(raiz, 'log', '-1', '--format=%ct', codigo.sha)) * 1000
+return codigo === undefined || carimbo !== undefined
```

```mutacao
arquivo: tools/processo/pouso.ts
teste: tools/processo/pouso.test.ts › a spec pronta pode pousar
-if (esteira.tipo === 'verde') return null
+if (esteira.tipo === 'verde') return ''
```

```mutacao
arquivo: tools/processo/pouso.ts
teste: tools/processo/pouso.test.ts › recusa a esteira vermelha
-if (esteira.tipo === 'sem-verde') return esteira.motivo
+if (esteira.tipo === 'sem-verde') return null
```

```mutacao
arquivo: tools/processo/pouso.ts
teste: tools/processo/pouso.test.ts › pede o portão completo começado depois do último código
-if (portaoCompletoVale(raiz)) return null
+if (!portaoCompletoVale(raiz)) return null
```

```mutacao
arquivo: tools/processo/pouso.ts
teste: tools/processo/pouso.test.ts › o `gh` que não responde no prazo
-timeout: opcoes.prazoDoGhMs ?? PRAZO_DO_GH_MS,
+timeout: PRAZO_DO_GH_MS,
```

```mutacao
arquivo: tools/processo/pouso.ts
teste: tools/processo/pouso.test.ts › o `gh` que não responde no prazo
 env: opcoes.ambiente ?? process.env,
-timeout: opcoes.prazoDoGhMs ?? PRAZO_DO_GH_MS,
```

```mutacao
arquivo: tools/processo/pouso.ts
teste: tools/processo/pouso.test.ts › sem a branch develop, recusa
-if (!existe(raiz, DEVELOP)) return 'não há a branch develop neste repositório.'
+if (!existe(raiz, DEVELOP)) return null
```

```mutacao
arquivo: tools/processo/pouso.ts
teste: tools/processo/pouso.test.ts › a spec pronta pode pousar
 if (!existe(raiz, DEVELOP)) return 'não há a branch develop neste repositório.'
-const fora = REFS_DA_DEVELOP.filter((ref) => existe(raiz, ref) && !contem(raiz, ref))
+const fora = REFS_DA_DEVELOP.filter((ref) => existe(raiz, ref))
```

```mutacao
arquivo: tools/processo/pouso.ts
teste: tools/processo/pouso.test.ts › sem a develop do GitHub conhecida, o conferir olha só a local
 if (!existe(raiz, DEVELOP)) return 'não há a branch develop neste repositório.'
-const fora = REFS_DA_DEVELOP.filter((ref) => existe(raiz, ref) && !contem(raiz, ref))
+const fora = REFS_DA_DEVELOP.filter((ref) => !contem(raiz, ref))
```

```mutacao
arquivo: tools/processo/pouso.ts
teste: tools/processo/pouso.test.ts › a spec pronta pode pousar
-if (fora.length === 0) return null
+if (fora.length === 99) return null
```

```mutacao
arquivo: tools/processo/pouso.ts
teste: tools/processo/pouso.test.ts › o código que veio antes da validação não pede outra
-const desdeQuando = desde === undefined ? [] : [`^${desde}`]
+const desdeQuando = []
```

```mutacao
arquivo: tools/processo/pouso.ts
teste: tools/processo/pouso.test.ts › o merge de uma linha não é código recebido
-if (!pais.some(daDevelop)) return []
+if (pais.length === 0) return []
```

```mutacao
arquivo: tools/processo/pouso.ts
teste: tools/processo/pouso.test.ts › traz com o último commit da develop só de documento
-const fora = REFS_DA_DEVELOP.filter((ref) => existe(raiz, ref) && !contem(raiz, ref))
+const fora = REFS_DA_DEVELOP.filter((ref) => existe(raiz, ref))
 if (fora.length < 2) return fora
```

```mutacao
arquivo: tools/processo/pouso.ts
teste: tools/processo/pouso.test.ts › sem a develop do GitHub conhecida, o trazer olha só a local
-const fora = REFS_DA_DEVELOP.filter((ref) => existe(raiz, ref) && !contem(raiz, ref))
+const fora = REFS_DA_DEVELOP.filter((ref) => !contem(raiz, ref))
 if (fora.length < 2) return fora
```

```mutacao
arquivo: tools/processo/pouso.ts
teste: tools/processo/pouso.test.ts › a develop do GitHub à frente da local
-if (fora.length < 2) return fora
+if (fora.length < 3) return fora
```

```mutacao
arquivo: tools/processo/pouso.ts
teste: tools/processo/pouso.test.ts › a develop do GitHub à frente da local
-if (contem(raiz, DEVELOP, DEVELOP_DO_GITHUB)) return [DEVELOP_DO_GITHUB]
+if (contem(raiz, DEVELOP, DEVELOP_DO_GITHUB)) return fora
```

```mutacao
arquivo: tools/processo/pouso.ts
teste: tools/processo/pouso.test.ts › a develop local à frente da do GitHub só com documento
-return contem(raiz, DEVELOP_DO_GITHUB, DEVELOP) ? [DEVELOP] : fora
+return fora
```

```mutacao
arquivo: tools/processo/pouso.ts
teste: tools/processo/pouso.int.test.ts › recusa a árvore suja
-if (git(raiz, 'status', '--porcelain') !== '') return 'a árvore não está limpa. Faça o commit antes de trazer a develop.'
+if (git(raiz, 'status', '--porcelain') === 'nunca') return 'a árvore não está limpa. Faça o commit antes de trazer a develop.'
```

```mutacao
arquivo: tools/processo/pouso.ts
teste: tools/processo/pouso.int.test.ts › recusa sem o merge.documento.driver
-if (semDriver.length === 0) return null
+if (semDriver.length >= 0) return null
```

```mutacao
arquivo: tools/processo/pouso.ts
teste: tools/processo/pouso.int.test.ts › recusa a soma que passa do teto
falha: toEqual(antes)
-const desfazer = () => git(raiz, 'reset', '--hard', '--quiet', antes)
+const desfazer = () => antes
```

```mutacao
arquivo: tools/processo/pouso.ts
teste: tools/processo/pouso.int.test.ts › o conflito sai com o código 4
-if (juncao.ok) continue
+if (juncao) continue
```

```mutacao
arquivo: tools/processo/pouso.ts
teste: tools/processo/pouso.int.test.ts › o merge que o git recusa sem conflito
-if (emConflito === '') return recusa(`o merge da ${ref} falhou, e nada mudou:\n${juncao.saida}`)
+if (emConflito === 'nunca') return recusa(`o merge da ${ref} falhou, e nada mudou:\n${juncao.saida}`)
```

```mutacao
arquivo: tools/processo/pouso.ts
teste: tools/processo/pouso.int.test.ts › recusa a soma que passa do teto
-if (teto === null) return null
+if (teto !== 'nunca') return null
```

```mutacao
arquivo: tools/processo/pouso.ts
teste: tools/processo/pouso.int.test.ts › imprime as linhas que entraram no mapa
-.filter((linha) => linha.startsWith('+') && !linha.startsWith('+++'))
+.filter((linha) => !linha.startsWith('+++'))
```

```mutacao
arquivo: tools/processo/pouso.ts
teste: tools/processo/pouso.int.test.ts › imprime as linhas que entraram no mapa
-.filter((linha) => linha.startsWith('+') && !linha.startsWith('+++'))
+.filter((linha) => linha.startsWith('+'))
```

```mutacao
arquivo: tools/processo/pouso.ts
teste: tools/processo/pouso.int.test.ts › imprime as linhas que entraram no mapa
-.filter((linha) => linha.trim() !== '')
+
```

```mutacao
arquivo: tools/processo/pouso.ts
teste: tools/processo/pouso.int.test.ts › não imprime o mapa quando ele não mudou
falha: not.toContain('Linhas que entraram')
-return entraram.length === 0 ? [] : [`Linhas que entraram em ${DOCUMENTO_DA_LGPD}:`, ...entraram]
+return [`Linhas que entraram em ${DOCUMENTO_DA_LGPD}:`, ...entraram]
```

```mutacao
arquivo: tools/processo/pouso.ts
teste: tools/processo/pouso.int.test.ts › recusa a árvore suja
-if (impedido !== null) return recusa(impedido)
+if (impedido === 'nunca') return recusa(impedido)
```

```mutacao
arquivo: tools/processo/pouso.ts
teste: tools/processo/pouso.test.ts › sem buscar a develop do GitHub, avisa
-const buscarComAviso = (raiz: string) => (buscarDevelop(raiz) ? [] : [AVISO_SEM_FETCH])
+const buscarComAviso = (raiz: string) => (buscarDevelop(raiz) ? [] : [])
```

```mutacao
arquivo: tools/processo/pouso.ts
teste: tools/processo/pouso.test.ts › traz com o último commit da develop só de documento
-if (refs.length === 0) return { codigo: 0, texto: ['A develop já está no HEAD: nada a trazer.', ...avisos].join('\n') }
+if (refs.length === 99) return { codigo: 0, texto: ['A develop já está no HEAD: nada a trazer.', ...avisos].join('\n') }
```

```mutacao
arquivo: tools/processo/pouso.ts
teste: tools/processo/pouso.test.ts › sem o GitHub, traz e avisa
-if (esteira.tipo === 'sem-github') avisos.push('AVISO: o GitHub não respondeu, e a esteira da develop não foi conferida.')
+if (esteira.tipo === 'verde') avisos.push('AVISO: o GitHub não respondeu, e a esteira da develop não foi conferida.')
```

```mutacao
arquivo: tools/processo/pouso.ts
teste: tools/processo/pouso.int.test.ts › recusa a esteira da develop vermelha
-if (esteira.tipo === 'sem-verde') {
+if (esteira.tipo === 'sem-github') {
```

```mutacao
arquivo: tools/processo/pouso.ts
teste: tools/processo/pouso.int.test.ts › recusa a esteira da develop vermelha
-if (alvo.tipo === 'spec') return recusa(`${esteira.motivo}. A develop só entra na spec verde.`)
+if (alvo.tipo === 'avulsa') return recusa(`${esteira.motivo}. A develop só entra na spec verde.`)
```

```mutacao
arquivo: tools/processo/pouso.ts
teste: tools/processo/pouso.int.test.ts › o conflito sai com o código 4
-if (falhou !== null) return falhou
+if (falhou === undefined) return falhou
```

```mutacao
arquivo: tools/processo/pouso.ts
teste: tools/processo/pouso.test.ts › o trazer busca a develop do GitHub antes de olhar
 if (impedido !== null) return recusa(impedido)
-const avisos = buscarComAviso(raiz)
+const avisos: string[] = []
```

```mutacao
arquivo: tools/processo/pouso.ts
teste: tools/processo/pouso.int.test.ts › o conflito sai com o código 4
-const juncao = tenta(raiz, 'merge', '--no-edit', ref)
+const juncao = { ok: true, saida: '' }
```

```mutacao
arquivo: tools/processo/pouso.ts
teste: tools/processo/pouso.int.test.ts › o conflito sai com o código 4
falha: toEqual(antes)
 const emConflito = git(raiz, 'diff', '--name-only', '--diff-filter=U')
-desfazer()
```

```mutacao
arquivo: tools/processo/pouso.ts
teste: tools/processo/pouso.int.test.ts › recusa a soma que passa do teto
falha: toEqual(antes)
 if (teto === null) return null
-desfazer()
```

```mutacao
arquivo: tools/processo/pouso.ts
teste: tools/processo/pouso.int.test.ts › imprime as linhas que entraram no mapa
-const texto = [`Entrou em ${alvo.branch}: ${refs.join(' e ')}. Faça o push e espere a esteira.`, ...entrouNaLgpd(raiz, antes), ...avisos]
+const texto = [`Entrou em ${alvo.branch}: ${refs.join(' e ')}. Faça o push e espere a esteira.`, ...avisos]
```

```mutacao
arquivo: tools/processo/pouso.ts
teste: tools/processo/pouso.test.ts › sem o GitHub, traz e avisa
-const texto = [`Entrou em ${alvo.branch}: ${refs.join(' e ')}. Faça o push e espere a esteira.`, ...entrouNaLgpd(raiz, antes), ...avisos]
+const texto = [`Entrou em ${alvo.branch}: ${refs.join(' e ')}. Faça o push e espere a esteira.`, ...entrouNaLgpd(raiz, antes)]
```

```mutacao
arquivo: tools/processo/pouso.ts
teste: tools/processo/pouso.int.test.ts › recusa sem o merge.diario.driver
-const DRIVERS_DE_MERGE = ['merge.documento.driver', 'merge.diario.driver']
+const DRIVERS_DE_MERGE = ['merge.documento.driver']
```

```mutacao
arquivo: tools/processo/pouso.ts
teste: tools/processo/pouso.int.test.ts › recusa sem o merge.documento.driver
-const DRIVERS_DE_MERGE = ['merge.documento.driver', 'merge.diario.driver']
+const DRIVERS_DE_MERGE = ['merge.diario.driver']
```

```mutacao
arquivo: tools/processo/pouso.ts
teste: tools/processo/pouso.test.ts › a vez da outra recusa desde quando
 registro.validacao = { dona: alvo.dona, desde: vez?.desde ?? agora(), commit: git(raiz, 'rev-parse', 'HEAD') }
-gravar()
```

```mutacao
arquivo: tools/processo/pouso.ts
teste: tools/processo/pouso.test.ts › a vez da outra recusa desde quando
-registro.validacao = null
 gravar()
```

```mutacao
arquivo: tools/processo/pouso.ts
teste: tools/processo/pouso.test.ts › a vez da outra recusa desde quando
 registro.validacao = null
-gravar()
```

```mutacao
arquivo: tools/processo/pouso.ts
teste: tools/processo/pouso.test.ts › pegar grava o commit
 registro.pouso = depois.codigo === 0 ? { ...vez, commit } : null
-gravar()
```

```mutacao
arquivo: tools/processo/pouso.ts
teste: tools/processo/pouso.int.test.ts › a vez solta enquanto a segunda conferência roda
 registro.pouso = { dona: alvo.dona, desde: vez?.desde ?? agora(), commit: null }
-gravar()
```

```mutacao
arquivo: tools/processo/pouso.ts
teste: tools/processo/pouso.test.ts › sem `--pousou` a spec não fica pousada
-registro.pouso = null
 gravar()
```

```mutacao
arquivo: tools/processo/pouso.ts
teste: tools/processo/pouso.test.ts › sem `--pousou` a spec não fica pousada
 registro.pouso = null
-gravar()
```

```mutacao
arquivo: tools/processo/pouso.ts
teste: tools/processo/pouso.test.ts › recusam a branch feature/x
 export async function trazer(raiz: string, opcoes: OpcoesDoPouso = {}): Promise<Resultado> {
 const alvo = alvoDe(raiz)
-if ('codigo' in alvo) return alvo
```

```mutacao
arquivo: tools/processo/pouso.ts
teste: tools/processo/pouso.test.ts › recusam a branch feature/x
 export function conferir(raiz: string, opcoes: OpcoesDoPouso = {}): Resultado {
 const alvo = alvoDe(raiz)
-if ('codigo' in alvo) return alvo
```

```mutacao
arquivo: tools/processo/pouso.ts
teste: tools/processo/pouso.test.ts › recusam a branch feature/x
 export async function validar(raiz: string, opcoes: OpcoesDoPouso = {}): Promise<Resultado> {
 const alvo = alvoDe(raiz)
-if ('codigo' in alvo) return alvo
```

```mutacao
arquivo: tools/processo/pouso.ts
teste: tools/processo/pouso.test.ts › a correção avulsa traz sem esperar a trava
-if (alvo.tipo === 'avulsa') return trazerComOQuadro(raiz, alvo, opcoes)
+if (alvo.tipo === 'nunca') return trazerComOQuadro(raiz, alvo, opcoes)
```

```mutacao
arquivo: tools/processo/pouso.ts
teste: tools/processo/pouso.int.test.ts › espera o encontro que está com o quadro
-return sobATrava(raiz, opcoes, () => trazerComOQuadro(raiz, alvo, opcoes))
+return trazerComOQuadro(raiz, alvo, opcoes)
```

```mutacao
arquivo: tools/processo/pouso.ts
teste: tools/processo/pouso.test.ts › a spec pronta pode pousar
-if (!documento.ok) return null
+if (!documento.ok) return ''
```

```mutacao
arquivo: tools/processo/pouso.ts
teste: tools/processo/pouso.test.ts › recusa a D repetida
-for (const [, numero = '', titulo = ''] of documento.saida.matchAll(/^\*\*D(\d+) — (.*)$/gm)) {
+for (const [, numero = '', titulo = ''] of documento.saida.matchAll(/^\*\*D(\d+) — (nunca)$/gm)) {
```

```mutacao
arquivo: tools/processo/pouso.ts
teste: tools/processo/pouso.test.ts › recusa a D repetida
-if (anterior !== undefined && anterior !== titulo) return `a D${numero} aparece duas vezes em ${DOCUMENTO_DAS_DECISOES}, com títulos diferentes.`
+if (anterior !== titulo) return `a D${numero} aparece duas vezes em ${DOCUMENTO_DAS_DECISOES}, com títulos diferentes.`
```

```mutacao
arquivo: tools/processo/pouso.ts
teste: tools/processo/pouso.test.ts › recusa a D repetida
-if (anterior !== undefined && anterior !== titulo) return `a D${numero} aparece duas vezes em ${DOCUMENTO_DAS_DECISOES}, com títulos diferentes.`
+if (anterior !== undefined) return `a D${numero} aparece duas vezes em ${DOCUMENTO_DAS_DECISOES}, com títulos diferentes.`
```

```mutacao
arquivo: tools/processo/pouso.ts
teste: tools/processo/pouso.test.ts › a spec pronta pode pousar
-if (cruzada === undefined) return null
+if (cruzada === undefined) return ''
```

```mutacao
arquivo: tools/processo/pouso.ts
teste: tools/processo/pouso.test.ts › a spec pronta pode pousar
-const validacao = documento.ok ? lerValidacao(documento.saida) : null
+const validacao = null
```

```mutacao
arquivo: tools/processo/pouso.ts
teste: tools/processo/pouso.test.ts › recusa a faixa de migration cruzada
-return (erro as Error).message
+return null
```

```mutacao
arquivo: tools/processo/pouso.ts
teste: tools/processo/pouso.test.ts › recusa a spec sem validação
-if (validacao === null || validacao.veredito === 'REPROVADA' || (validacao.veredito === 'APROVADA COM RESSALVAS' && !validacao.ressalvasAceitas)) {
+if (validacao.veredito === 'REPROVADA' || (validacao.veredito === 'APROVADA COM RESSALVAS' && !validacao.ressalvasAceitas)) {
```

```mutacao
arquivo: tools/processo/pouso.ts
teste: tools/processo/pouso.test.ts › o veredito "REPROVADA
-if (validacao === null || validacao.veredito === 'REPROVADA' || (validacao.veredito === 'APROVADA COM RESSALVAS' && !validacao.ressalvasAceitas)) {
+if (validacao === null || (validacao.veredito === 'APROVADA COM RESSALVAS' && !validacao.ressalvasAceitas)) {
```

```mutacao
arquivo: tools/processo/pouso.ts
teste: tools/processo/pouso.test.ts › o veredito "APROVADA COM RESSALVAS
-if (validacao === null || validacao.veredito === 'REPROVADA' || (validacao.veredito === 'APROVADA COM RESSALVAS' && !validacao.ressalvasAceitas)) {
+if (validacao === null || validacao.veredito === 'REPROVADA') {
```

```mutacao
arquivo: tools/processo/pouso.ts
teste: tools/processo/pouso.test.ts › a spec pronta pode pousar
-if (validacao === null || validacao.veredito === 'REPROVADA' || (validacao.veredito === 'APROVADA COM RESSALVAS' && !validacao.ressalvasAceitas)) {
+if (validacao === null || validacao.veredito === 'REPROVADA' || (!validacao.ressalvasAceitas)) {
```

```mutacao
arquivo: tools/processo/pouso.ts
teste: tools/processo/pouso.test.ts › o veredito "APROVADA COM RESSALVAS
-if (validacao === null || validacao.veredito === 'REPROVADA' || (validacao.veredito === 'APROVADA COM RESSALVAS' && !validacao.ressalvasAceitas)) {
+if (validacao === null || validacao.veredito === 'REPROVADA' || (validacao.veredito === 'APROVADA COM RESSALVAS')) {
```

```mutacao
arquivo: tools/processo/pouso.ts
teste: tools/processo/pouso.test.ts › o commit validado é o da rodada da funcionalidade
-const commitValidado = (documento: string) => /^\*\*Commit validado:\*\* `?([0-9a-f]{7,40})/m.exec(rodadaQueVale(documento) ?? '')?.[1]
+const commitValidado = (documento: string) => /^\*\*Commit validado:\*\* `?([0-9a-f]{7,40})/m.exec(documento)?.[1]
```

```mutacao
arquivo: tools/processo/pouso.ts
teste: tools/processo/pouso.test.ts › a spec pronta pode pousar
-const commitValidado = (documento: string) => /^\*\*Commit validado:\*\* `?([0-9a-f]{7,40})/m.exec(rodadaQueVale(documento) ?? '')?.[1]
+const commitValidado = (documento: string) => /^\*\*Nunca:\*\* `?([0-9a-f]{7,40})/m.exec(rodadaQueVale(documento) ?? '')?.[1]
```

```mutacao
arquivo: tools/processo/pouso.ts
teste: tools/processo/pouso.test.ts › cujo commit validado não se acha
-if (validado === undefined || !existe(raiz, validado)) return `o ${caminho} não diz um "Commit validado" que exista aqui.`
+if (validado === undefined) return `o ${caminho} não diz um "Commit validado" que exista aqui.`
```

```mutacao
arquivo: tools/processo/pouso.ts
teste: tools/processo/pouso.test.ts › não manda validar de novo quando veio só apps/api/alheio.ts
-const mexidos = new Set(trazidoDaDevelop(raiz, validado).filter((arquivo) => dela.has(arquivo) && !ehSoDocumento([arquivo])))
+const mexidos = new Set(trazidoDaDevelop(raiz, validado).filter((arquivo) => !ehSoDocumento([arquivo])))
```

```mutacao
arquivo: tools/processo/pouso.ts
teste: tools/processo/pouso.test.ts › o documento que a spec também mudou
-const mexidos = new Set(trazidoDaDevelop(raiz, validado).filter((arquivo) => dela.has(arquivo) && !ehSoDocumento([arquivo])))
+const mexidos = new Set(trazidoDaDevelop(raiz, validado).filter((arquivo) => dela.has(arquivo)))
```

```mutacao
arquivo: tools/processo/pouso.ts
teste: tools/processo/pouso.test.ts › a spec pronta pode pousar
-if (mexidos.size === 0) return null
+if (mexidos.size === 99) return null
```

```mutacao
arquivo: tools/processo/pouso.ts
teste: tools/processo/pouso.test.ts › recusa quando a develop local andou
-developForaDoHead(raiz) ??
```

```mutacao
arquivo: tools/processo/pouso.ts
teste: tools/processo/pouso.test.ts › recusa a esteira vermelha
-somaSemVerde(raiz, alvo.branch, opcoes) ??
```

```mutacao
arquivo: tools/processo/pouso.ts
teste: tools/processo/pouso.test.ts › recusa a D repetida
-decisaoRepetida(raiz) ??
```

```mutacao
arquivo: tools/processo/pouso.ts
teste: tools/processo/pouso.test.ts › recusa a faixa de migration cruzada
-faixaCruzada(raiz) ??
```

```mutacao
arquivo: tools/processo/pouso.ts
teste: tools/processo/pouso.test.ts › a vez da spec recusa a avulsa
-(alvo.tipo === 'spec' ? semValidacaoQueValha(raiz, alvo.dona) : null)
+(semValidacaoQueValha(raiz, alvo.dona))
```

```mutacao
arquivo: tools/processo/pouso.ts
teste: tools/processo/pouso.test.ts › recusa a spec sem validação
-(alvo.tipo === 'spec' ? semValidacaoQueValha(raiz, alvo.dona) : null)
+(null)
```

```mutacao
arquivo: tools/processo/pouso.ts
teste: tools/processo/pouso.test.ts › recusa a spec sem validação
-if (motivo !== null) return recusa(motivo)
+if (motivo === 'nunca') return recusa(motivo)
```

```mutacao
arquivo: tools/processo/pouso.ts
teste: tools/processo/pouso.test.ts › a correção avulsa não se valida
-if (alvo.tipo !== 'spec') return recusa('a vez do Validador é de uma spec: a correção avulsa não se valida.')
+if (alvo.tipo === 'nunca') return recusa('a vez do Validador é de uma spec: a correção avulsa não se valida.')
```

```mutacao
arquivo: tools/processo/pouso.ts
teste: tools/processo/pouso.test.ts › recusa sem a develop no HEAD, e não toma a vez
-if (fora !== null) return recusa(fora)
+if (fora === 'nunca') return recusa(fora)
```

```mutacao
arquivo: tools/processo/pouso.ts
teste: tools/processo/pouso.test.ts › a spec que não recebeu código da develop parte sem esperar a esteira
-const vermelho = ehSoDocumento(trazidoDaDevelop(raiz)) ? null : somaSemVerde(raiz, alvo.branch, opcoes)
+const vermelho = somaSemVerde(raiz, alvo.branch, opcoes)
```

```mutacao
arquivo: tools/processo/pouso.ts
teste: tools/processo/pouso.test.ts › espera a esteira verde sobre a soma
-const vermelho = ehSoDocumento(trazidoDaDevelop(raiz)) ? null : somaSemVerde(raiz, alvo.branch, opcoes)
+const vermelho = null
```

```mutacao
arquivo: tools/processo/pouso.ts
teste: tools/processo/pouso.test.ts › espera a esteira verde sobre a soma
-if (vermelho !== null) return recusa(`${vermelho}. A spec recebeu código da develop, e a validação é sobre a soma.`)
+if (vermelho === 'nunca') return recusa(`${vermelho}. A spec recebeu código da develop, e a validação é sobre a soma.`)
```

```mutacao
arquivo: tools/processo/pouso.ts
teste: tools/processo/pouso.test.ts › o validar busca a develop
 if (alvo.tipo !== 'spec') return recusa('a vez do Validador é de uma spec: a correção avulsa não se valida.')
-const avisos = buscarComAviso(raiz)
+const avisos: string[] = []
```

```mutacao
arquivo: tools/processo/pouso.ts
teste: tools/processo/pouso.test.ts › o conferir busca a develop
 if ('codigo' in alvo) return alvo
-const avisos = buscarComAviso(raiz)
+const avisos: string[] = []
 return comAvisos(julgarPouso(raiz, alvo, opcoes), avisos)
```

```mutacao
arquivo: tools/processo/pouso.ts
teste: tools/processo/pouso.test.ts › a vez da outra recusa desde quando
-if (outra !== null) return recusa(`o Validador está com ${outra.dona} desde ${outra.desde}.`)
+if (outra === undefined) return recusa(`o Validador está com ${outra.dona} desde ${outra.desde}.`)
```

```mutacao
arquivo: tools/processo/pouso.ts
teste: tools/processo/pouso.test.ts › a vez da outra recusa desde quando
-registro.validacao = { dona: alvo.dona, desde: vez?.desde ?? agora(), commit: git(raiz, 'rev-parse', 'HEAD') }
+registro.validacao = { dona: alvo.dona, desde: agora(), commit: git(raiz, 'rev-parse', 'HEAD') }
```

```mutacao
arquivo: tools/processo/pouso.ts
teste: tools/processo/pouso.test.ts › a vez da outra recusa desde quando
-if (registro.validacao?.dona !== funcionalidade) return recusa(`o Validador não está com ${funcionalidade}.`)
+if (registro.validacao === undefined) return recusa(`o Validador não está com ${funcionalidade}.`)
```

```mutacao
arquivo: tools/processo/pouso.ts
teste: tools/processo/pouso.int.test.ts › duas specs pedem o Validador
+const antesDaTrava = lerRegistro(caminhoDoRegistro(raiz))?.validacao ?? null
 return comAMaquina(raiz, opcoes, ({ registro, gravar }) => {
-const vez = registro.validacao
+const vez = antesDaTrava
```

```mutacao
arquivo: tools/processo/pouso.ts
teste: tools/processo/pouso.test.ts › a spec que não recebeu código da develop parte
-const vezDeOutra = (vez: Vez | null, dona: string) => (vez === null || vez.dona === dona ? null : vez)
+const vezDeOutra = (vez: Vez | null, dona: string) => (vez.dona === dona ? null : vez)
```

```mutacao
arquivo: tools/processo/pouso.ts
teste: tools/processo/pouso.test.ts › pegar grava o commit
-const vezDeOutra = (vez: Vez | null, dona: string) => (vez === null || vez.dona === dona ? null : vez)
+const vezDeOutra = (vez: Vez | null, dona: string) => (vez === null ? null : vez)
```

```mutacao
arquivo: tools/processo/pouso.ts
teste: tools/processo/pouso.test.ts › o motivo é a vez
-const vista = vezDeOutra(lerRegistro(caminhoDoRegistro(raiz))?.pouso ?? null, alvo.dona)
+const vista = vezDeOutra(null, alvo.dona)
```

```mutacao
arquivo: tools/processo/pouso.ts
teste: tools/processo/pouso.test.ts › o motivo é a vez
-if (vista !== null) return pousoDeOutra(vista)
+if (vista === undefined) return pousoDeOutra(vista)
```

```mutacao
arquivo: tools/processo/pouso.ts
teste: tools/processo/pouso.test.ts › não tira a vez que a dona já tinha
-if (antes.codigo !== 0) return antes
+if (antes.codigo === 99) return antes
```

```mutacao
arquivo: tools/processo/pouso.ts
teste: tools/processo/pouso.int.test.ts › duas specs pedem a vez do pouso
-if (outra !== null) return pousoDeOutra(outra)
+if (outra === undefined) return pousoDeOutra(outra)
```

```mutacao
arquivo: tools/processo/pouso.ts
teste: tools/processo/pouso.test.ts › pegar grava o commit
-registro.pouso = { dona: alvo.dona, desde: vez?.desde ?? agora(), commit: null }
+registro.pouso = { dona: alvo.dona, desde: agora(), commit: null }
```

```mutacao
arquivo: tools/processo/pouso.ts
teste: tools/processo/pouso.int.test.ts › duas specs pedem a vez do pouso
-if (tomada.codigo !== 0) return tomada
+if (tomada.codigo === 99) return tomada
```

```mutacao
arquivo: tools/processo/pouso.ts
teste: tools/processo/pouso.int.test.ts › duas specs pedem a vez do pouso
+const antesDaTrava = lerRegistro(caminhoDoRegistro(raiz))?.pouso ?? null
 const tomada = await comAMaquina(raiz, opcoes, ({ registro, gravar }) => {
-const vez = registro.pouso
+const vez = antesDaTrava
```

```mutacao
arquivo: tools/processo/pouso.ts
teste: tools/processo/pouso.int.test.ts › a vez solta enquanto a segunda conferência roda
-if (vez?.dona !== alvo.dona) return recusa('a vez do pouso foi solta enquanto a conferência rodava. Peça de novo.')
+if (vez === undefined) return recusa('a vez do pouso foi solta enquanto a conferência rodava. Peça de novo.')
```

```mutacao
arquivo: tools/processo/pouso.ts
teste: tools/processo/pouso.int.test.ts › C8
-const depois = conferir(raiz, opcoes)
+const depois = antes
```

```mutacao
arquivo: tools/processo/pouso.ts
teste: tools/processo/pouso.int.test.ts › C8
falha: toBeNull()
-registro.pouso = depois.codigo === 0 ? { ...vez, commit } : null
+registro.pouso = { ...vez, commit }
```

```mutacao
arquivo: tools/processo/pouso.ts
teste: tools/processo/pouso.int.test.ts › C8
-if (depois.codigo !== 0) return depois
+if (depois.codigo === 99) return depois
```

```mutacao
arquivo: tools/processo/pouso.ts
teste: tools/processo/pouso.test.ts › sem `--pousou` a spec não fica pousada
-const pousou = opcoes.pousou ?? false
+const pousou = opcoes.pousou ?? true
```

```mutacao
arquivo: tools/processo/pouso.ts
teste: tools/processo/pouso.test.ts › busca a develop do GitHub antes de conferir o commit
-if (pousou) buscarDevelop(raiz)
+if (!pousou) buscarDevelop(raiz)
```

```mutacao
arquivo: tools/processo/pouso.ts
teste: tools/processo/pouso.test.ts › só a dona solta a vez
-if (vez?.dona !== dona) return recusa(`a vez do pouso não é de ${dona}.`)
+if (vez === undefined) return recusa(`a vez do pouso não é de ${dona}.`)
```

```mutacao
arquivo: tools/processo/pouso.ts
teste: tools/processo/pouso.test.ts › sem `--pousou` a spec não fica pousada
-if (pousou) {
+if (!pousou) {
```

```mutacao
arquivo: tools/processo/pouso.ts
teste: tools/processo/pouso.test.ts › sem `--pousou` a spec não fica pousada
-if (vez.commit === null || !contem(raiz, vez.commit, DEVELOP_DO_GITHUB)) {
+if (vez.commit === null) {
```

```mutacao
arquivo: tools/processo/pouso.ts
teste: tools/processo/pouso.test.ts › sem `--pousou` a spec não fica pousada
-registro.specs = registro.specs.map((spec) => (spec.funcionalidade === dona ? { ...spec, pousada: true } : spec))
+registro.specs = registro.specs
```

```mutacao
arquivo: tools/processo/pouso.ts
teste: tools/processo/pouso.test.ts › apaga só as reservas de decisão da dona
-registro.decisoes = registro.decisoes.filter((item) => item.funcionalidade !== dona)
+registro.decisoes = registro.decisoes.filter((item) => item.numero < 0)
```

```mutacao
arquivo: tools/processo/pouso.ts
teste: tools/processo/pouso.test.ts › a spec não fica pousada; com ele, e o commit na develop, fica
-return { codigo: 0, texto: pousou ? `${dona} pousou, e a vez está livre.` : `${dona} soltou a vez do pouso sem pousar.` }
+return { codigo: 0, texto: `${dona} soltou a vez do pouso sem pousar.` }
```

```mutacao
arquivo: tools/processo/pouso.ts
teste: tools/processo/pouso.test.ts › comando desconhecido
 } catch {
-return recusa(USO)
+return { codigo: 0, texto: '' }
 }
```

```mutacao
arquivo: tools/processo/pouso.ts
teste: tools/processo/pouso.test.ts › a linha de comando chama o comando pedido
-if (comando === 'trazer') return trazer(raiz, opcoes)
+if (comando === 'x') return trazer(raiz, opcoes)
```

```mutacao
arquivo: tools/processo/pouso.ts
teste: tools/processo/pouso.test.ts › a linha de comando chama o comando pedido
-if (comando === 'validar') return lidos.values.fim === undefined ? validar(raiz, opcoes) : validarFim(raiz, lidos.values.fim, opcoes)
+if (comando === 'validar') return validar(raiz, opcoes)
```

```mutacao
arquivo: tools/processo/pouso.ts
teste: tools/processo/pouso.test.ts › a linha de comando chama o comando pedido
-if (comando === 'conferir') return conferir(raiz, opcoes)
+if (comando === 'x') return conferir(raiz, opcoes)
```

```mutacao
arquivo: tools/processo/pouso.ts
teste: tools/processo/pouso.test.ts › a linha de comando chama o comando pedido
-if (comando === 'pegar') return pegar(raiz, opcoes)
+if (comando === 'x') return pegar(raiz, opcoes)
```

```mutacao
arquivo: tools/processo/pouso.ts
teste: tools/processo/pouso.test.ts › comando desconhecido
-if (comando === 'soltar' && dona !== undefined) return soltar(raiz, dona, { ...opcoes, pousou: lidos.values.pousou ?? false })
+if (dona !== undefined) return soltar(raiz, dona, { ...opcoes, pousou: lidos.values.pousou ?? false })
```

```mutacao
arquivo: tools/processo/pouso.ts
teste: tools/processo/pouso.test.ts › comando desconhecido
-if (comando === 'soltar' && dona !== undefined) return soltar(raiz, dona, { ...opcoes, pousou: lidos.values.pousou ?? false })
+if (comando === 'soltar') return soltar(raiz, String(dona), { ...opcoes, pousou: lidos.values.pousou ?? false })
```

```mutacao
arquivo: tools/processo/pouso.ts
teste: tools/processo/pouso.int.test.ts › duas specs pedem a vez do pouso
-if (import.meta.filename === process.argv[1]) {
+if (process.argv[1] === 'nunca') {
```

```mutacao
arquivo: tools/processo/estado.ts
teste: tools/processo/estado.test.ts › vale o primeiro veredito do arquivo
-return rodadas.find((rodada) => VEREDITO_DA_VALIDACAO.test(rodada)) ?? null
+return null
```

```mutacao
arquivo: tools/processo/estado.ts
teste: tools/processo/estado.test.ts › a rodada de escopo de tarefa não vale como veredito da funcionalidade
-const achado = VEREDITO_DA_VALIDACAO.exec(rodadaQueVale(conteudo) ?? '')
+const achado = VEREDITO_DA_VALIDACAO.exec(conteudo)
```

```mutacao
arquivo: tools/processo/pouso.ts
teste: tools/processo/pouso.test.ts › manda validar de novo quando a develop renomeou e alterou um arquivo da spec
-return nossos.flatMap((nosso) => linhasDe(git(raiz, 'diff', '--no-renames', '--name-only', nosso, merge)))
+return nossos.flatMap((nosso) => linhasDe(git(raiz, 'diff', '--name-only', nosso, merge)))
```

```mutacao
arquivo: tools/processo/pouso.ts
teste: tools/processo/pouso.test.ts › o código que a spec renomeou para documento continua pedindo esteira
-return linhasDe(git(raiz, 'show', '--diff-merges=first-parent', '--no-renames', '--name-only', '--format=', sha))
+return linhasDe(git(raiz, 'show', '--diff-merges=first-parent', '--name-only', '--format=', sha))
```

```mutacao
arquivo: tools/processo/pouso.ts
teste: tools/processo/pouso.test.ts › a spec que recebeu código da develop espera a esteira verde sobre a soma
-return linhasDe(git(raiz, 'show', '--diff-merges=first-parent', '--no-renames', '--name-only', '--format=', sha))
+return linhasDe(git(raiz, 'show', '--no-renames', '--name-only', '--format=', sha))
```

```mutacao
arquivo: tools/processo/pouso.ts
teste: tools/processo/pouso.int.test.ts › com a develop vermelha e um documento novo
-somaSemVerde(raiz, alvo.branch, opcoes) ??
+(alvo.tipo === 'spec' ? somaSemVerde(raiz, alvo.branch, opcoes) : null) ??
```

```mutacao
arquivo: tools/processo/pouso.ts
teste: tools/processo/pouso.test.ts › o merge só de documento sobre o código verde vale
-for (const linha of linhasDe(git(raiz, 'log', '--first-parent', '-200', '--format=%H%x09%s', ref))) {
+for (const linha of linhasDe(git(raiz, 'log', '-200', '--format=%H%x09%s', ref))) {
```

```mutacao
arquivo: tools/processo/pouso.ts
teste: tools/processo/pouso.test.ts › sem a develop do GitHub conhecida, o conferir olha só a local
-const foraDaDevelop = (raiz: string) => REFS_DA_DEVELOP.filter((ref) => existe(raiz, ref)).map((ref) => `^${ref}`)
+const foraDaDevelop = (raiz: string) => REFS_DA_DEVELOP.map((ref) => `^${ref}`)
```

```mutacao
arquivo: tools/processo/pouso.ts
teste: tools/processo/pouso.test.ts › não manda validar de novo quando veio só apps/api/alheio.ts
-const nossos = pais.filter((pai) => !daDevelop(pai))
+const nossos = pais
```

```mutacao
arquivo: tools/processo/pouso.ts
teste: tools/processo/pouso.test.ts › o conferir e o validar respondem com o aviso
-const comAvisos = (resultado: Resultado, avisos: readonly string[]): Resultado => ({ ...resultado, texto: [resultado.texto, ...avisos].join('\n') })
+const comAvisos = (resultado: Resultado, avisos: readonly string[]): Resultado => resultado
```

```mutacao
arquivo: tools/processo/estado.ts
teste: tools/processo/estado.test.ts › a rodada de escopo de tarefa não vale como veredito da funcionalidade
-const rodadas = conteudo.split(new RegExp(`^(?=${escaparTexto(TITULO_DA_RODADA_DA_VALIDACAO)})`, 'm')).filter((rodada) => !ESCOPO_DE_TAREFA.test(rodada))
+const rodadas = conteudo.split(new RegExp(`^(?=${escaparTexto(TITULO_DA_RODADA_DA_VALIDACAO)})`, 'm'))
```

```mutacao
arquivo: tools/processo/pouso.ts
teste: tools/processo/pouso.test.ts › o arquivo da spec que renomeou antes
-return new Set([...nosCommits, ...noHead])
+return new Set(nosCommits)
```

```mutacao
arquivo: tools/processo/pouso.ts
teste: tools/processo/pouso.test.ts › manda validar de novo quando a develop renomeou e alterou um arquivo da spec
-return new Set([...nosCommits, ...noHead])
+return new Set(noHead)
```

```mutacao
arquivo: tools/processo/pouso.ts
teste: tools/processo/pouso.test.ts › o arquivo da develop que a spec só tinha renomeado
-const nosCommits = linhasDe(git(raiz, 'log', '--no-merges', '--no-renames', '--format=', '--name-only', 'HEAD', ...foraDaDevelop(raiz)))
+const nosCommits = linhasDe(git(raiz, 'log', '--no-merges', '--format=', '--name-only', 'HEAD', ...foraDaDevelop(raiz)))
```

```mutacao
arquivo: tools/processo/pouso.ts
teste: tools/processo/pouso.test.ts › o alheio que só uma das develop tem
-const noHead = (diferemDe[0] ?? []).filter((arquivo) => diferemDe.every((nomes) => nomes.includes(arquivo)))
+const noHead = (diferemDe[0] ?? []).filter((arquivo) => diferemDe.some((nomes) => nomes.includes(arquivo)))
```

```mutacao
arquivo: tools/processo/pouso.ts
teste: tools/processo/pouso.test.ts › sem a develop do GitHub conhecida, o conferir olha só a local
-const diferemDe = REFS_DA_DEVELOP.filter((ref) => existe(raiz, ref)).map((ref) => linhasDe(git(raiz, 'diff', '--no-renames', '--name-only', ref, 'HEAD')))
+const diferemDe = REFS_DA_DEVELOP.map((ref) => linhasDe(git(raiz, 'diff', '--no-renames', '--name-only', ref, 'HEAD')))
```

```mutacao
arquivo: tools/processo/pouso.ts
teste: tools/processo/pouso.test.ts › a spec que recebeu só documento parte sem a esteira
-const vermelho = ehSoDocumento(trazidoDaDevelop(raiz)) ? null : somaSemVerde(raiz, alvo.branch, opcoes)
+const vermelho = trazidoDaDevelop(raiz).length === 0 ? null : somaSemVerde(raiz, alvo.branch, opcoes)
```

```mutacao
arquivo: tools/processo/pouso.ts
teste: tools/processo/pouso.test.ts › a correção avulsa recusa a D repetida
-developForaDoHead(raiz) ??
+(alvo.tipo === 'spec' ? developForaDoHead(raiz) : null) ??
```

```mutacao
arquivo: tools/processo/pouso.ts
teste: tools/processo/pouso.test.ts › a correção avulsa recusa a D repetida
-decisaoRepetida(raiz) ??
+(alvo.tipo === 'spec' ? decisaoRepetida(raiz) : null) ??
```

```mutacao
arquivo: tools/processo/pouso.ts
teste: tools/processo/pouso.test.ts › a correção avulsa recusa a D repetida
-faixaCruzada(raiz) ??
+(alvo.tipo === 'spec' ? faixaCruzada(raiz) : null) ??
```

```mutacao
arquivo: tools/processo/pouso.ts
teste: tools/processo/pouso.test.ts › pelo código que só a develop do GitHub tem
-const daDevelop = (pai: string) => REFS_DA_DEVELOP.some((ref) => contem(raiz, pai, ref))
+const daDevelop = (pai: string) => contem(raiz, pai, DEVELOP)
```

```mutacao
arquivo: tools/processo/pouso.ts
teste: tools/processo/pouso.test.ts › pelo código que só a develop local tem
-const daDevelop = (pai: string) => REFS_DA_DEVELOP.some((ref) => contem(raiz, pai, ref))
+const daDevelop = (pai: string) => contem(raiz, pai, DEVELOP_DO_GITHUB)
```

```mutacao
arquivo: tools/processo/pouso.ts
teste: tools/processo/pouso.test.ts › a develop local que juntou a do GitHub à mão
-const porEnviar = linhasDe(git(raiz, 'rev-list', '--no-merges', DEVELOP, `^${DEVELOP_DO_GITHUB}`))
+const porEnviar = linhasDe(git(raiz, 'rev-list', DEVELOP, `^${DEVELOP_DO_GITHUB}`))
```

```mutacao
arquivo: tools/processo/pouso.ts
teste: tools/processo/pouso.test.ts › o portão vale com documento commitado depois dele
-const alteracoes = alteracoesDeCodigo(raiz, arquivosAlterados(raiz))
+const alteracoes = alteracoesDeCodigo(raiz, [])
```

```mutacao
arquivo: tools/processo/pouso.ts
teste: tools/processo/pouso.test.ts › o portão vale com documento commitado depois dele
-return codigo === undefined || Date.parse(carimbo.inicio) >= Number(git(raiz, 'log', '-1', '--format=%ct', codigo.sha)) * 1000
+return codigo === undefined || Date.parse(carimbo.inicio) >= Number(git(raiz, 'log', '-1', '--format=%ct', 'HEAD')) * 1000
```

```mutacao
arquivo: tools/processo/pouso.ts
teste: tools/processo/pouso.test.ts › marca só a dona
-registro.specs = registro.specs.map((spec) => (spec.funcionalidade === dona ? { ...spec, pousada: true } : spec))
+registro.specs = registro.specs.map((spec) => ({ ...spec, pousada: true }))
```

```mutacao
arquivo: tools/processo/pouso.ts
teste: tools/processo/pouso.test.ts › a desistência não apaga nenhuma
-if (pousou) {
+registro.decisoes = registro.decisoes.filter((item) => item.funcionalidade !== dona)
+if (pousou) {
```

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| revisor-geral (1ª), infra-guardian (1ª) | O `git fetch` não tem prazo e, no `trazer` da spec, roda com a trava do quadro na mão | `TODO.md`: muda o comportamento do `fetch` e pede caso com remoto que pendura; nenhuma tarefa por vir toca o `pouso.ts` |
| revisor-geral (1ª) | Sem GitHub, o carimbo é comparado com a data do commit, e não com a hora em que ele chegou à branch (lido no código, não reproduzido) | `TODO.md`: muda a regra declarada em `techspec.md` §5.4 ("se o portão começou depois do último commit com código") |
| revisor-geral (1ª) | O `conferir` não acusa código da própria spec commitado depois do "Commit validado" | `TODO.md`: aviso novo. Lidos RF10, `techspec.md` §5.4 e `prd.md` §7, a revalidação cobrada do comando é a do merge da `develop`; o código próprio está na regra de `validar/SKILL.md` |
| infra-guardian (1ª) | A vez é comparada só pelo nome: `spec/exemplo` e `correcao/exemplo` têm a mesma dona | `TODO.md`: muda o formato do registro (`techspec.md`: a vez guarda `dona`) ou o que o `alvoDe` aceita; o slug das correções é datado |
| infra-guardian (1ª) | O `HEAD` gravado na vez é lido depois do `conferir` | `TODO.md`: recusa nova, com caso de concorrência próprio |
| infra-guardian (2ª) | O `pegar` que dá certo descarta o aviso de falha do `fetch` (`pouso.ts`, o texto de sucesso do `pegar`) | `TODO.md`: revisor aprovou, e a recomendação fica fora da 2ª ordem; `techspec.md` §5.4 pede o aviso no `conferir` e no `validar` |
| infra-guardian (2ª) | O `soltar --pousou` ignora a falha do `fetch` e pode recusar com "faça o push antes" quando o problema é a rede (lido no código, não reproduzido) | `TODO.md`: revisor aprovou, e a recomendação fica fora da 2ª ordem |
| revisor-geral (3ª) | `tasks/prd-specs-em-paralelo/cenarios.md:150` (RF10.13): a linha não cita a renomeação; vale acrescentar "pelo nome de então e pelo de agora" e a mutação "contar só os nomes dos commits" | `TODO.md` (dono: Arquiteto, que escreve o `cenarios.md`): o revisor aprovou, e a regra já está em `techspec.md` §5.4 |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2027-01-02 04:08:02 | 2027-01-02 04:08:27 | `privacy-guardian` | 1 | APROVADO | ae42fa3779b36bdea |
| 2027-01-02 04:08:09 | 2027-01-02 04:09:38 | `revisor-geral` | 1 | REPROVADO | a741ffc152d28c3eb |
| 2027-01-02 04:08:04 | 2027-01-02 04:11:16 | `infra-guardian` | 1 | APROVADO | a9f46c493f48c7717 |
| 2027-01-02 04:08:07 | 2027-01-02 04:14:56 | `test-engineer` | 1 | REPROVADO | ac54df524c98321d7 |
| 2027-01-02 04:41:19 | 2027-01-02 04:41:32 | `privacy-guardian` | 2 | APROVADO | aa943f953f96cef9e |
| 2027-01-02 04:41:22 | 2027-01-02 04:41:57 | `infra-guardian` | 2 | APROVADO | accc7ee845a41b9de |
| 2027-01-02 04:41:36 | 2027-01-02 04:42:43 | `revisor-geral` | 2 | REPROVADO | aa4e8bbec447261fc |
| 2027-01-02 04:41:30 | 2027-01-02 04:44:46 | `test-engineer` | 2 | REPROVADO | aefb6cbb38b325e79 |
| 2027-01-02 05:34:53 | 2027-01-02 05:35:02 | `privacy-guardian` | 3 | APROVADO | a41713a6bbf85fafe |
| 2027-01-02 05:34:56 | 2027-01-02 05:35:35 | `infra-guardian` | 3 | APROVADO | ac75911f7c8541b97 |
| 2027-01-02 05:35:03 | 2027-01-02 05:35:52 | `test-engineer` | 3 | APROVADO | a52be2dbc9f15f217 |
| 2027-01-02 05:35:11 | 2027-01-02 05:36:00 | `revisor-geral` | 3 | APROVADO | a80a89951fef009c2 |
