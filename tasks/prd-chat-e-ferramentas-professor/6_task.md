# Tarefa 6.0 — A lateral lista as conversas do professor

**Funcionalidade:** chat-e-ferramentas-professor · **Depende de:** 10.0
**Subagentes obrigatórios:** `privacy-guardian`, `conformidade-reviewer`, `frontend-reviewer`, `tenancy-guardian`, `infra-guardian`
**Porte:** grande

## Objetivo

O professor vê as próprias conversas da escola ativa, agrupadas por dia, e abre qualquer uma: na lateral, em `/professor/conversas` pelo
trilho, ou pela gaveta do celular.

## Contexto necessário

- `techspec.md` §9 ("A lista"); `cenarios.md` §7; `prd.md` RF2, RF4
- `cenarios.md` §3: as linhas "Lista" e "Todas"; §1, o agrupamento (6.0)
- `.claude/rules/50`; `docs/interface.md` 1, 9.4 e 11.1
- A conversa reaberta pela lista, inclusive a de ano encerrado, mantém o selo de IA nas mensagens do agente (regra 70, item 4a; recomendação
  do `conformidade-reviewer` na 12.0)
- `apps/web/src/areas/navigation.ts`, o guia do topo: a casca é da entrada e **não importa a área nem usa `import()`**
  (`casca-sem-import.test.ts`). Copie o sino: a casca desenha uma âncora vazia (`sino-anchor-context.ts`) e a área a preenche por
  `createPortal`
- "Conversas" não entra em `NAVIGATION`: seriam cinco lugares, e a barra de baixo sumiria (`MAXIMO_NA_BARRA`). O trilho não rola: a
  pilha inteira cabe em 600 px de altura

## Subtarefas

- [x] 6.1 — `ListaDeConversas`, com os quatro estados e os grupos pelo dia de `America/Sao_Paulo`
- [x] 6.2 — Na lateral a ≥ 1024 px, rolando por dentro, com "Nova conversa" no alto e o pé com "Sair" à vista; na gaveta abaixo de 768 px
- [x] 6.3 — O item "Conversas" no trilho, e a página `/conversas`
- [x] 6.4 — "Mostrar mais conversas", só por botão; a falha mantém as carregadas
- [x] 6.5 — A lista relida depois de conversa nova, mensagem, renomear e apagar: a chave dela começa por `CONVERSA_QUERY_KEY`
- [x] 6.6 — `docs/interface.md` 1 e 11.1
- [x] 6.7 — Testes

## Arquivos previstos

|Arquivo|Novo ou alterado|
|---|---|
|`apps/web/src/areas/professor/conversas/`|novo|
|`apps/web/src/areas/professor/routes.tsx`|alterado|
|`apps/web/src/areas/navigation.ts`|alterado|
|`apps/web/src/areas/navigation.test.ts`|alterado|
|`apps/web/src/api/chaves-do-professor.ts`|alterado|
|`apps/web/src/paths.ts`|alterado|
|`apps/web/src/components/conversas/conversas-anchor-context.ts`|novo (em subpasta: `components/` chegou ao teto de 25 arquivos, D81)|
|`apps/web/src/components/CascaDaEscola.tsx`|alterado|
|`apps/web/src/components/CascaDaEscola.test.tsx`|alterado|
|`apps/web/src/components/casca-sem-import.test.ts`|alterado|
|`e2e/professor-conversas.spec.ts`|novo|
|`e2e/support/assistente.ts`|alterado|
|`e2e/casca.spec.ts`|alterado|
|`apps/web/src/areas/professor/assistente/Conversa.test.tsx` (o selo "IA" na de ano encerrado)|alterado|
|`e2e/aparencia.spec.ts`|alterado|
|`e2e/meus-dados.spec.ts`|alterado|
|`docs/interface.md`|alterado|
|`apps/web/src/areas/professor/assistente/Conversa.tsx`, `memoria-do-professor.ts` e `inicio/Home.tsx` (o envio relê a lista, 6.5)|alterado|
|`apps/web/src/components/MenuDaPessoa.tsx` e `.test.tsx` (o pé em duas peças)|alterado|
|`e2e/support/casca.ts`, `e2e/support/professor/conversa.ts` e `e2e/professor-conversa-gerir.spec.ts` (apoio dos casos)|alterado|

## Testes que provam a regra

|Cenário|Tipo|O que prova|O que distingue|Caso|
|---|---|---|---|---|
|23h30 em São Paulo|unidade|RF2: é "Hoje"|dia seguinte em UTC|`grupos.test.ts › 23h30 em São Paulo é "Hoje"…`|
|Fronteira de 1 dia|unidade|"Hoje" e "Ontem"|23h59 e 00h00 locais|`grupos.test.ts › a fronteira de 1 dia…`|
|Fronteira de 7 dias|unidade|"Últimos 7 dias" e "Mais antigas"|os dois lados|`grupos.test.ts › a fronteira de 7 dias…`|
|Os grupos|unidade|os quatro nomes; grupo sem conversa não aparece|um grupo vazio|`grupos.test.ts › os quatro nomes…`|
|"Nova conversa"|e2e|leva a Início|de dentro de uma conversa|`e2e › só a aberta tem `aria-current`…`|
|Ano encerrado|unidade|"2026" por escrito|outra, do ano em curso|`ListaDeConversas.test.tsx › a de ano encerrado…`|
|Conversa aberta|e2e|só ela com `aria-current`|duas de mesmo título|`e2e › só a aberta tem `aria-current`…`|
|Carregando|unidade|o texto do §3|leitura presa|`ListaDeConversas.test.tsx › carregando…`|
|Vazia|unidade|o texto do §3|sem erro junto|`ListaDeConversas.test.tsx › vazia…`|
|Erro|unidade|"Tentar de novo" traz a lista|segunda leitura boa|`ListaDeConversas.test.tsx › erro…`|
|"Mostrar mais conversas"|e2e|vêm as 30 seguintes, um pedido só|60; dois toques|`e2e › 60 conversas: rolar não carrega…`|
|O botão|e2e|44 px|altura medida|`e2e › 60 conversas: rolar não carrega…`|
|Foco|e2e|vai à primeira nova|a 31ª|`e2e › 60 conversas: rolar não carrega…`|
|Rolar até o fim|e2e|não carrega (D59)|pedidos contados|`e2e › 60 conversas: rolar não carrega…`|
|Falha na segunda página|unidade|as 30 ficam; "Tentar de novo" no lugar|nova tentativa, mesmo cursor|`ListaDeConversas.test.tsx › a falha da segunda página…`|
|60 conversas a 1366×768|e2e|rola por dentro; página não|"Sair" à vista|`e2e › na lateral, 60 conversas rolam por dentro…`|
|Janela baixa|e2e|mínimo de duas linhas|600 px de altura|`e2e › na lateral, 60 conversas rolam por dentro…`|
|Trilho|e2e|"Conversas" leva a `/conversas`|nome acessível; "Sair" à vista a 600 px, com a marca em 44 px|`e2e › no trilho, "Conversas" leva a `/conversas`…`|
|Abaixo de 768 px|e2e|chega pela gaveta|barra ainda com 4 lugares|`e2e › a 360 px a lista está na gaveta…`|
|`/conversas` a ≥ 1024 px|e2e|a mesma lista|sem segunda leitura|`e2e › no trilho, "Conversas" leva a `/conversas`…`|
|Coordenação e aluno|unidade|sem lista nem leitura|rede contada|`CascaDaEscola.test.tsx › a âncora das conversas só existe…`|
|Enviar, renomear, apagar|e2e|a lista muda sem recarregar|menos de 30 s|`e2e › a conversa nova entra na lista…`|
|360 px|e2e|nada rola de lado|título de 80 letras|`e2e › a 360 px a lista está na gaveta…`|
|Uma ação cheia; `VOCABULARIO_DE_NOTA`; axe|e2e|regras 50 e 70|lateral, trilho, página; "Nova conversa" sem face cheia|`e2e › na lateral…`, `› no trilho…` e `› a 360 px…`|
|Releitura no meio de "Mostrar mais"|unidade|o toque não se perde, a releitura também não, e o foco vai à primeira da página nova|releitura antes e durante o pedido, que falha, e sem mais páginas|`ListaDeConversas.test.tsx › o toque com a releitura no ar…`, `› a releitura que chega no meio do pedido…`, `› a releitura no ar que falha…` e `› se a releitura diz que não há mais…`|
|Mensagem em conversa que já existe|e2e|sobe ao primeiro lugar sem recarregar (6.5)|execução sem resposta|`e2e › a mensagem numa conversa que já existe…`|
|Chave da lista|unidade|a conversa de id "lista" não lê as páginas da lista (regra 10, item 6)|a chave de um segmento|`ListaDeConversas.test.tsx › a chave da lista não é a de conversa nenhuma…`|
|O bloco da pessoa|e2e|inteiro à vista ou inteiro abaixo da dobra, nunca cortado|1100, 768 e 600 px; gaveta a 360 × 640|`e2e › na lateral, 60 conversas…` e `› a 360 px…`|
|Selo "IA" na de ano encerrado|unidade|regra 70, item 4a|as três respostas|`Conversa.test.tsx › só se lê…`|
|Recomeço|e2e|segunda pessoa e outra escola não veem a lista|leitura de A chega depois|`e2e › trocada a escola…` e `› quem sai e outra professora entra…`|

## Como testar

- Fuso: `semana.test.ts › hoje é o do fuso da escola, …`, relógio fixo.
- Páginas e foco: `Criados.test.tsx › com mais páginas por ler, …`; `e2e/professor-criados.spec.ts › com dado: a lista em páginas, …`.
- "Sair" a 600 px: `conferirOSair`, `e2e/casca.spec.ts:738`. Página: `paginaNaoRola`.
- Recomeço: `e2e/troca-de-escola.spec.ts › resposta atrasada: …`; `Criados.test.tsx › a sessão que troca esvazia a lista: …`. Mesma entrada: reabrir `/conversas`. Diálogo: não se aplica.
- Apoio: `mockAssistenteApi` com `GET /assistente/conversas`.
- Armadilha: frontend 1ª (só por botão).
- `node tools/ci/e2e.ts --manter-ambiente e2e/casca.spec.ts`.
- **Telas:** professora, qualquer página a 1366; `/professor/conversas` a 900 e 360.
- `CascaDaEscola.test.tsx:211`: a casca só lê a sessão; quem lê a lista é a área. Rode também `casca.spec.ts` (:458, :514, :564, :738), `troca-de-escola.spec.ts:91`, `professor-criados.spec.ts:211`.

## Autoconferência

As 13 perguntas do `task-template.md`, respondidas no plano.

Frases novas que afirmam um fato, e o que as conferiu:

- "com 12 px a marca encolheria de 44 para 28 px": o bloco de mutação do trilho devolve o vão antigo, e o caso falha com `Expected: 44, Received: 28`
- "com o pé inteiro fixo, nenhuma conversa aparecia a 1366 × 768": o caso das 60 conversas, antes da mudança do pé, falhava com "Mostrar mais conversas" fora da janela
- "sem o termo `!lida.hasNextPage` o laço de `pedirAsSeguintes` não termina": tirado o termo à mão, `timeout -s KILL 45 npx vitest run … -t "se a releitura diz que não há mais"` saiu com 137 (morto pelo relógio), sem o prazo do Vitest correr

## Fora do escopo desta tarefa

Buscar, fixar e mover conversa (P05, P06).

## Divergências resolvidas nesta tarefa

|O que mudou|Por quê|Onde está na spec (`cenarios.md`, `techspec.md`)|
|---|---|---|
|Do pé do professor, fixo fica só o "Sair" (lateral e gaveta): a pessoa, "Sua conta" e a Aparência vêm depois da lista, no que rola, na mesma ordem e sem menu para abrir. Os outros papéis não mudam|a 1366 × 768 o pé inteiro fixo não deixava nenhuma conversa à vista (desenho; triada pelo Arquiteto 2 como detalhe)|`techspec.md` §9, "A lista"; `cenarios.md` §7, "O pé do professor (6.0)"; `docs/interface.md` 11.1|
|`aparencia` e `meus-dados` medem a ordem depois de rolar até o item, e o W12 da casca passa pelas conversas no Tab e confere o anel de tudo que rola|o pé do professor deixou de estar inteiro à vista|`cenarios.md` §7, "O pé do professor (6.0)"|
|Abaixo de 1024 px de altura, o bloco da pessoa começa inteiro depois da dobra; em janela alta, fica no pé|a 1366 × 768 a dobra passava pelo meio do nome e do avatar (rodada 1)|`cenarios.md: não descreve` (a ordem e o que é fixo não mudam); `docs/interface.md` 11.1|
|O toque em "Mostrar mais" com a lista sendo relida espera a releitura e pede a página seguinte|o toque se perdia, e o foco podia ir à conversa errada (rodada 1)|`cenarios.md` §3, "Lista, mais" (o foco vai à primeira que chegou), sem texto novo|
|O trilho usa 8 px de vão, em vez de 12|o item "Conversas" precisa caber em 600 px de altura sem espremer a marca (com 12, ela cai de 44 para 28 px)|`cenarios.md: não descreve` (é medida, não regra)|

## Mutações

`--faltando`: 10 linhas (58 blocos, 10 motivos)

- **Sem bloco, com motivo:**
  - `paraFocar.current === undefined`: sem a guarda a busca é por `data-conversa="undefined"`, que não acha linha, e a de baixo devolve
  - `if (!link) return`: só vale quando o cache avisa a tela depois de o pedido resolver, o que o teste não controla
  - `lida.data?.pages.length ?? 0`, `consulta.data?.pages.length ?? 0` e `.data?.pages ?? []` (três linhas): o botão só existe com uma página lida
  - `!lida.hasNextPage`: sem o termo, o laço de `pedirAsSeguintes` não termina quando a releitura diz que não há mais (cada volta resolve sem rede, e o
    prazo do Vitest não chega a correr), e a ferramenta recusa o bloco que estoura o prazo. O caso "se a releitura diz que não há mais" cobre o
    comportamento
  - `itens.length > 0`: condição que já existia, só reindentada dentro do bloco de cima da lateral
  - `(` (três linhas: a de `itens.length`, a da âncora e a de `temConversas &&`): abertura do JSX, e não condição

```mutacao
arquivo: apps/web/src/areas/professor/conversas/grupos.ts
teste: apps/web/src/areas/professor/conversas/grupos.test.ts › 23h30
- const parte = (tipo: Intl.DateTimeFormatPartTypes): number => Number(partes.find((lida) => lida.type === tipo)?.value)
+ const parte = (tipo: Intl.DateTimeFormatPartTypes): number => Number(partes.find((lida) => true)?.value)
```

```mutacao
arquivo: apps/web/src/areas/professor/conversas/grupos.ts
teste: apps/web/src/areas/professor/conversas/grupos.test.ts › a data à frente
- if (diasAtras < 1) return 'Hoje'
+ if (diasAtras === 0) return 'Hoje'
```

```mutacao
arquivo: apps/web/src/areas/professor/conversas/grupos.ts
teste: apps/web/src/areas/professor/conversas/grupos.test.ts › a fronteira de 1 dia
- if (diasAtras === 1) return 'Ontem'
+ if (false) return 'Ontem'
```

```mutacao
arquivo: apps/web/src/areas/professor/conversas/grupos.ts
teste: apps/web/src/areas/professor/conversas/grupos.test.ts › a fronteira de 7 dias
- return diasAtras <= DIAS_DOS_ULTIMOS ? 'Últimos 7 dias' : 'Mais antigas'
+ return diasAtras < DIAS_DOS_ULTIMOS ? 'Últimos 7 dias' : 'Mais antigas'
```

```mutacao
arquivo: apps/web/src/areas/professor/conversas/grupos.ts
teste: apps/web/src/areas/professor/conversas/grupos.test.ts › a fronteira de 7 dias
- grupos.set(nome, [...(grupos.get(nome) ?? []), conversa])
+ grupos.set(nome, [conversa])
```

```mutacao
arquivo: apps/web/src/areas/professor/conversas/grupos.ts
teste: apps/web/src/areas/professor/conversas/grupos.test.ts › 23h30
- const FUSO_DA_ESCOLA = 'America/Sao_Paulo'
+ const FUSO_DA_ESCOLA = 'UTC'
```

```mutacao
arquivo: apps/web/src/areas/professor/conversas/api/conversas.ts
teste: apps/web/src/areas/professor/conversas/ListaDeConversas.test.tsx › a falha da segunda página
- queryFn: ({ pageParam, signal }) => authedGet(pageParam === undefined ? CAMINHO : `${CAMINHO}?cursor=${encodeURIComponent(pageParam)}`, conversasDoAssistenteResponseSchema, signal),
+ queryFn: ({ pageParam, signal }) => authedGet(true ? CAMINHO : `${CAMINHO}?cursor=${encodeURIComponent(pageParam)}`, conversasDoAssistenteResponseSchema, signal),
```

```mutacao
arquivo: apps/web/src/areas/professor/conversas/api/conversas.ts
teste: apps/web/src/areas/professor/conversas/ListaDeConversas.test.tsx › a conversa que subiu
- return [...new Map(paginas.flatMap((pagina) => pagina.conversas).map((conversa) => [conversa.id, conversa])).values()]
+ return paginas.flatMap((pagina) => pagina.conversas)
```

```mutacao
arquivo: apps/web/src/areas/professor/conversas/ListaDeConversas.tsx
teste: apps/web/src/areas/professor/conversas/ListaDeConversas.test.tsx › só a conversa do endereço
- const aberta = caminho === destino
+ const aberta = false
```

```mutacao
arquivo: apps/web/src/areas/professor/conversas/ListaDeConversas.tsx
teste: apps/web/src/areas/professor/conversas/ListaDeConversas.test.tsx › só a conversa do endereço
- <Link to={destino} onClick={fechar} aria-current={aberta ? 'page' : undefined} className={`${FORMA_DA_CONVERSA} ${aberta ? CONVERSA_ABERTA : CONVERSA_FECHADA}`}>
+ <Link to={destino} onClick={fechar} aria-current={aberta ? 'page' : undefined} className={`${FORMA_DA_CONVERSA} ${CONVERSA_FECHADA}`}>
```

```mutacao
arquivo: apps/web/src/areas/professor/conversas/ListaDeConversas.tsx
teste: apps/web/src/areas/professor/conversas/ListaDeConversas.test.tsx › o toque numa conversa
- <Link to={destino} onClick={fechar} aria-current={aberta ? 'page' : undefined} className={`${FORMA_DA_CONVERSA} ${aberta ? CONVERSA_ABERTA : CONVERSA_FECHADA}`}>
+ <Link to={destino} aria-current={aberta ? 'page' : undefined} className={`${FORMA_DA_CONVERSA} ${aberta ? CONVERSA_ABERTA : CONVERSA_FECHADA}`}>
```

```mutacao
arquivo: apps/web/src/areas/professor/conversas/ListaDeConversas.tsx
teste: apps/web/src/areas/professor/conversas/ListaDeConversas.test.tsx › a de ano encerrado
- {conversa.somenteLeitura && <span className="t-apoio shrink-0 text-sutil">{conversa.anoLetivo.ano}</span>}
+ {true && <span className="t-apoio shrink-0 text-sutil">{conversa.anoLetivo.ano}</span>}
```

```mutacao
arquivo: apps/web/src/areas/professor/conversas/ListaDeConversas.tsx
teste: apps/web/src/areas/professor/conversas/ListaDeConversas.test.tsx › a de ano encerrado
- {conversa.somenteLeitura && <span className="t-apoio shrink-0 text-sutil">{conversa.anoLetivo.ano}</span>}
+ {conversa.somenteLeitura && <span className="t-apoio shrink-0 text-sutil"></span>}
```

```mutacao
arquivo: apps/web/src/areas/professor/conversas/ListaDeConversas.tsx
teste: apps/web/src/areas/professor/conversas/ListaDeConversas.test.tsx › carregando
- if (consulta.isPending) return <LoadingState rotulo="Carregando as conversas…" />
+ if (false) return <LoadingState rotulo="Carregando as conversas…" />
```

```mutacao
arquivo: apps/web/src/areas/professor/conversas/ListaDeConversas.tsx
teste: apps/web/src/areas/professor/conversas/ListaDeConversas.test.tsx › a releitura que falha
falha: queryByRole('button', { name: 'Tentar de novo' })
- if (consulta.data === undefined)
+ if (consulta.isError)
```

```mutacao
arquivo: apps/web/src/areas/professor/conversas/ListaDeConversas.tsx
teste: apps/web/src/areas/professor/conversas/ListaDeConversas.test.tsx › cada grupo é uma lista
falha: queryByText('Suas conversas com o Assistente aparecem aqui')).toBeNull
- if (!vazia) return null
+ if (false) return null
```

```mutacao
arquivo: apps/web/src/areas/professor/conversas/ListaDeConversas.tsx
teste: apps/web/src/areas/professor/conversas/ListaDeConversas.test.tsx › enquanto as seguintes vêm
- if (buscando) return 'Carregando…'
+ if (false) return 'Carregando…'
```

```mutacao
arquivo: apps/web/src/areas/professor/conversas/ListaDeConversas.tsx
teste: apps/web/src/areas/professor/conversas/ListaDeConversas.test.tsx › a falha da segunda página
- return consulta.isFetchNextPageError ? 'Tentar de novo' : 'Mostrar mais conversas'
+ return false ? 'Tentar de novo' : 'Mostrar mais conversas'
```

```mutacao
arquivo: apps/web/src/areas/professor/conversas/ListaDeConversas.tsx
teste: apps/web/src/areas/professor/conversas/ListaDeConversas.test.tsx › vazia
falha: queryByRole('alert')).toBeNull
- if (!consulta.hasNextPage) return null
+ if (false) return null
```

```mutacao
arquivo: apps/web/src/areas/professor/conversas/ListaDeConversas.tsx
teste: apps/web/src/areas/professor/conversas/ListaDeConversas.test.tsx › a falha da segunda página
- {consulta.isFetchNextPageError ? 'Não foi possível carregar mais conversas.' : ''}
+ {false ? 'Não foi possível carregar mais conversas.' : ''}
```

```mutacao
arquivo: apps/web/src/areas/professor/conversas/ListaDeConversas.tsx
teste: apps/web/src/areas/professor/conversas/ListaDeConversas.test.tsx › a falha da segunda página
- link.focus()
+ void link
```

```mutacao
arquivo: apps/web/src/areas/professor/conversas/ListaDeConversas.tsx
teste: apps/web/src/areas/professor/conversas/ListaDeConversas.test.tsx › enquanto as seguintes vêm
- const lida = await consulta.fetchNextPage({ cancelRefetch: false })
+ const lida = await consulta.fetchNextPage()
```

```mutacao
arquivo: apps/web/src/areas/professor/conversas/ListaDeConversas.tsx
teste: apps/web/src/areas/professor/conversas/ListaDeConversas.test.tsx › carregando
- const conversas = conversasDasPaginas(consulta.data?.pages ?? [])
+ const conversas = conversasDasPaginas(consulta.data!.pages)
```

```mutacao
arquivo: apps/web/src/areas/professor/conversas/ListaDeConversas.tsx
teste: apps/web/src/areas/professor/conversas/ListaDeConversas.test.tsx › o toque numa conversa
- <Link to={PROFESSOR_ROUTES.novaConversa} onClick={fechar} className={`${SECONDARY_LINK_CLASSES} shrink-0 gap-2`}>
+ <Link to={PROFESSOR_ROUTES.novaConversa} className={`${SECONDARY_LINK_CLASSES} shrink-0 gap-2`}>
```

```mutacao
arquivo: apps/web/src/areas/professor/conversas/ListaDeConversas.tsx
teste: e2e/professor-conversas.spec.ts › na lateral, 60 conversas
- <div ref={lista} data-lista-de-conversas="" className={`flex min-w-0 flex-col gap-3 ${naLateral ? '-m-1.5 min-h-0 flex-1 overflow-y-auto p-1.5' : ''}`}>
+ <div ref={lista} data-lista-de-conversas="" className={`flex min-w-0 flex-col gap-3 ${false ? '-m-1.5 min-h-0 flex-1 overflow-y-auto p-1.5' : ''}`}>
```

```mutacao
arquivo: apps/web/src/areas/professor/conversas/ConversasNaLateral.tsx
teste: apps/web/src/areas/professor/conversas/ListaDeConversas.test.tsx › sem âncora
- if (ancora === null) return null
+ if (false) return null
```

```mutacao
arquivo: apps/web/src/components/CascaDaEscola.tsx
teste: apps/web/src/components/CascaDaEscola.test.tsx › a âncora das conversas só existe
- {temConversas && ancoraDasConversas !== undefined && (
+ {temConversas && true && (
```

```mutacao
arquivo: apps/web/src/components/CascaDaEscola.tsx
teste: apps/web/src/components/CascaDaEscola.test.tsx › a âncora das conversas só existe
- {temConversas && ancoraDasConversas !== undefined && (
+ {temConversas && false && (
```

```mutacao
arquivo: apps/web/src/components/CascaDaEscola.tsx
teste: apps/web/src/components/CascaDaEscola.test.tsx › a âncora das conversas só existe
- {temConversas && ancoraDasConversas !== undefined && (
+ {true && ancoraDasConversas !== undefined && (
```

```mutacao
arquivo: apps/web/src/components/CascaDaEscola.tsx
teste: e2e/professor-conversas.spec.ts › na lateral, 60 conversas
- <div ref={ancoraDasConversas} data-ancora-das-conversas="" className="flex min-h-64 flex-1 basis-0 flex-col border-t-2 border-borda pt-3 empty:hidden" />
+ <div ref={ancoraDasConversas} data-ancora-das-conversas="" className="flex flex-1 basis-0 flex-col border-t-2 border-borda pt-3 empty:hidden" />
```

```mutacao
arquivo: apps/web/src/components/CascaDaEscola.tsx
teste: apps/web/src/components/CascaDaEscola.test.tsx › a âncora das conversas entra
- const soNoTrilho = dados === undefined ? [] : SO_NO_TRILHO[dados.papel]
+ const soNoTrilho = [] as readonly NavItem[]
```

```mutacao
arquivo: apps/web/src/components/CascaDaEscola.tsx
teste: apps/web/src/components/CascaDaEscola.test.tsx › a âncora das conversas só existe
- const temConversas = dados?.papel === 'professor'
+ const temConversas = true
```

```mutacao
arquivo: apps/web/src/components/CascaDaEscola.tsx
teste: apps/web/src/components/CascaDaEscola.test.tsx › a âncora das conversas só existe
- ancoraDasConversas={gavetaAberta ? definirAncoraDasConversas : undefined}
+ ancoraDasConversas={definirAncoraDasConversas}
```

```mutacao
arquivo: apps/web/src/components/CascaDaEscola.tsx
teste: apps/web/src/components/CascaDaEscola.test.tsx › a âncora das conversas só existe
- {temConversas && (
+ {(
```

```mutacao
arquivo: apps/web/src/components/CascaDaEscola.tsx
teste: apps/web/src/components/CascaDaEscola.test.tsx › a âncora das conversas só existe
- {temConversas ? (
+ {false ? (
```

```mutacao
arquivo: apps/web/src/components/CascaDaEscola.tsx
teste: e2e/professor-conversas.spec.ts › no trilho, "Conversas" leva
- <div className="sticky top-0 z-10 flex h-screen w-22 shrink-0 flex-col items-center gap-2 self-start border-r-2 border-borda bg-lateral py-2">
+ <div className="sticky top-0 z-10 flex h-screen w-22 shrink-0 flex-col items-center gap-3 self-start border-r-2 border-borda bg-lateral py-3">
```

```mutacao
arquivo: apps/web/src/areas/professor/routes.tsx
teste: e2e/professor-conversas.spec.ts › só a aberta tem
- <ConversasNaLateral />
+ <></>
```

```mutacao
arquivo: apps/web/src/components/CascaDaEscola.tsx
teste: apps/web/src/components/CascaDaEscola.test.tsx › a âncora das conversas entra
- <ListaDeItens itens={soNoTrilho} rotulo={NOME_DO_SO_NO_TRILHO} trilho />
+ <ListaDeItens itens={[]} rotulo={NOME_DO_SO_NO_TRILHO} trilho />
```

```mutacao
arquivo: apps/web/src/areas/professor/conversas/api/conversas.ts
teste: apps/web/src/areas/professor/conversas/ListaDeConversas.test.tsx › a falha da segunda página
- getNextPageParam: (ultima) => ultima.proximo,
+ getNextPageParam: () => undefined,
```

```mutacao
arquivo: apps/web/src/areas/professor/conversas/ListaDeConversas.tsx
teste: e2e/professor-conversas.spec.ts › a 360 px a lista está na gaveta
- <span title={conversa.titulo} className="t-apoio min-w-0 flex-1 truncate">
+ <span title={conversa.titulo} className="t-apoio min-w-0 flex-1">
```

```mutacao
arquivo: apps/web/src/areas/professor/conversas/ListaDeConversas.tsx
teste: apps/web/src/areas/professor/conversas/ListaDeConversas.test.tsx › cada grupo é uma lista
- <ul aria-labelledby={idDoNome} className="flex min-w-0 flex-col gap-1">
+ <ul className="flex min-w-0 flex-col gap-1">
```

```mutacao
arquivo: apps/web/src/components/MenuDaPessoa.tsx
teste: apps/web/src/components/MenuDaPessoa.test.tsx › desliga o botão sem trocar o lugar
- const rotulo = saindo ? 'Saindo…' : 'Sair'
+ const rotulo = false ? 'Saindo…' : 'Sair'
```

```mutacao
arquivo: apps/web/src/components/MenuDaPessoa.tsx
teste: apps/web/src/components/MenuDaPessoa.test.tsx › no trilho, só ícones
- {trilho ? (
+ {false ? (
```

```mutacao
arquivo: apps/web/src/components/MenuDaPessoa.tsx
teste: apps/web/src/components/MenuDaPessoa.test.tsx › o pé mostra as iniciais
- const iniciais = nome === undefined ? '' : iniciaisDe(nome)
+ const iniciais = ''
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/memoria-do-professor.ts
teste: e2e/professor-conversas.spec.ts › a conversa nova entra na lista
- void cliente.invalidateQueries({ queryKey: CONVERSAS_QUERY_KEY })
+ void cliente
```

```mutacao
arquivo: apps/web/src/api/chaves-do-professor.ts
teste: e2e/professor-conversas.spec.ts › a conversa nova entra na lista
- export const CONVERSAS_QUERY_KEY = [...CONVERSA_QUERY_KEY, 'lista', 'todas'] as const
+ export const CONVERSAS_QUERY_KEY = ['lista-de-conversas'] as const
```

```mutacao
arquivo: apps/web/src/api/chaves-do-professor.ts
teste: apps/web/src/areas/professor/conversas/ListaDeConversas.test.tsx › a chave da lista não é a de conversa nenhuma
- export const CONVERSAS_QUERY_KEY = [...CONVERSA_QUERY_KEY, 'lista', 'todas'] as const
+ export const CONVERSAS_QUERY_KEY = [...CONVERSA_QUERY_KEY, 'lista'] as const
```

```mutacao
arquivo: apps/web/src/areas/professor/assistente/Conversa.tsx
teste: e2e/professor-conversas.spec.ts › a mensagem numa conversa que já existe
- const { ciclo, demorando, start: iniciar, repetir } = useExecutionLifecycle(cicloDaConversa(chave), useEnvioDaConversa())
+ const { ciclo, demorando, start: iniciar, repetir } = useExecutionLifecycle(cicloDaConversa(chave), (pedido: PedidoDaConversa, chaveEnvio: string) => import('./memoria-do-professor').then((memoria) => memoria.sendPedidoDaConversa(pedido, chaveEnvio)))
```

```mutacao
arquivo: apps/web/src/areas/professor/conversas/ListaDeConversas.tsx
teste: e2e/professor-conversas.spec.ts › na lateral, 60 conversas
- <Link to={PROFESSOR_ROUTES.novaConversa} onClick={fechar} className={`${SECONDARY_LINK_CLASSES} shrink-0 gap-2`}>
+ <Link to={PROFESSOR_ROUTES.novaConversa} onClick={fechar} className="flex min-h-11 shrink-0 items-center gap-2 bg-laranja">
```

```mutacao
arquivo: apps/web/src/areas/professor/conversas/ListaDeConversas.tsx
teste: apps/web/src/areas/professor/conversas/ListaDeConversas.test.tsx › o toque com a releitura no ar
- const lida = await consulta.fetchNextPage({ cancelRefetch: false })
+ const lida = await consulta.fetchNextPage()
```

```mutacao
arquivo: apps/web/src/areas/professor/conversas/ListaDeConversas.tsx
teste: apps/web/src/areas/professor/conversas/ListaDeConversas.test.tsx › a releitura que chega no meio do pedido
- if (trouxe || lida.isFetchNextPageError || !lida.hasNextPage) return lida
+ return lida
```

```mutacao
arquivo: apps/web/src/areas/professor/conversas/ListaDeConversas.tsx
teste: apps/web/src/areas/professor/conversas/ListaDeConversas.test.tsx › o toque com a releitura no ar
- if (trouxe || lida.isFetchNextPageError || !lida.hasNextPage) return lida
+ if (lida.isFetchNextPageError || !lida.hasNextPage) return lida
```

```mutacao
arquivo: apps/web/src/areas/professor/conversas/ListaDeConversas.tsx
teste: apps/web/src/areas/professor/conversas/ListaDeConversas.test.tsx › a falha da segunda página
- if (trouxe || lida.isFetchNextPageError || !lida.hasNextPage) return lida
+ if (trouxe || !lida.hasNextPage) return lida
```

```mutacao
arquivo: apps/web/src/areas/professor/conversas/ListaDeConversas.tsx
teste: apps/web/src/areas/professor/conversas/ListaDeConversas.test.tsx › a releitura no ar que falha
- if (trouxe || lida.isFetchNextPageError || !lida.hasNextPage) return lida
+ if (trouxe || lida.isError || !lida.hasNextPage) return lida
```

```mutacao
arquivo: apps/web/src/areas/professor/conversas/ListaDeConversas.tsx
teste: apps/web/src/areas/professor/conversas/ListaDeConversas.test.tsx › a falha da segunda página
- definirBuscando(false)
+ void 0
```

```mutacao
arquivo: apps/web/src/areas/professor/conversas/ListaDeConversas.tsx
teste: apps/web/src/areas/professor/conversas/ListaDeConversas.test.tsx › o toque com a releitura no ar
- const antes = new Set(conversasDasPaginas(paginas.slice(0, paginasNaTela)).map((conversa) => conversa.id))
+ const antes = new Set(conversasDasPaginas(paginas.slice(0, 0)).map((conversa) => conversa.id))
```

```mutacao
arquivo: apps/web/src/components/CascaDaEscola.tsx
teste: e2e/professor-conversas.spec.ts › na lateral, 60 conversas
- <div className="flex shrink-0 grow flex-col gap-3 [@media(max-height:1023px)]:min-h-full">
+ <div className="flex shrink-0 grow flex-col gap-3">
```

```mutacao
arquivo: apps/web/src/components/CascaDaEscola.tsx
teste: e2e/professor-conversas.spec.ts › na lateral, 60 conversas
- <div className="flex shrink-0 grow flex-col gap-3 [@media(max-height:1023px)]:min-h-full">
+ <div className="flex min-h-full shrink-0 grow flex-col gap-3">
```

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| `privacy-guardian` 1ª e 2ª | Não preencher a âncora em Turmas, ou deixar a lista recolhida ali (título à vista na tela projetada); "levar ao Joaquim" | `TODO.md`, decisão do Joaquim. Muda comportamento: o RF2 pede a lista na lateral e a `techspec.md` §13 aceita o risco "O título aparece no projetor" |
| `privacy-guardian` 1ª e 2ª | Incluir o título projetado na lista de furos do `docs/lgpd.md` (seção 4) | `TODO.md`, junto da linha acima (arquivo que a tarefa não toca) |
| `conformidade-reviewer` 2ª | Avisar a professora, na introdução ou na orientação de uso, que a lateral mostra os títulos na tela projetada | `TODO.md`, junto das duas linhas acima |
| `conformidade-reviewer` 1ª, `frontend-reviewer` 1ª e 2ª | Sinal de que há mais abaixo da dobra ("Meus dados" e Aparência fora da vista) | `TODO.md`: elemento novo de tela; olhar na validação |
| `conformidade-reviewer` 1ª e 2ª, `test-engineer` 1ª, `revisor-geral` 1ª | Semear na vitrine uma resposta do Assistente na conversa de ano encerrado | `TODO.md`: `tools/vitrine/` não é da tarefa; o selo está provado por teste |
| `tenancy-guardian` 2ª, `infra-guardian` 2ª, `revisor-geral` 2ª, `frontend-reviewer` 2ª, `test-engineer` 2ª | O laço de `pedirAsSeguintes` segue depois de a lista desmontar ou o cache ser esvaziado (na troca de escola, pede a 2ª página da nova sem toque); encerrar o laço, com caso de `resetQueries` e variante no e2e com a 2ª página no ar | `TODO.md`: sem vazamento nas sondas; muda o comportamento, com teste próprio |
| `frontend-reviewer` 2ª, `test-engineer` 2ª | Foco vai ao `body` quando o botão some sem página nova | `TODO.md`: comportamento novo, com teste próprio |
| `test-engineer` 2ª | Caso com dois toques com a releitura no ar (`ListaDeConversas.test.tsx:223`) | `TODO.md`: a sonda mostra um pedido só |
| `test-engineer` 2ª | O documento diz "10 linhas" no `--faltando`, e a ferramenta lista 8 (`6_task.md:133`) | Recusada: a contagem só informa, e quem conta é a ferramenta |
| `frontend-reviewer` 2ª | Subir o limite para `max-height:1079px` (`CascaDaEscola.tsx:88`): com o nome da escola em três linhas o bloco da pessoa pode ser cortado entre 1024 e 1050 px | `TODO.md`: cálculo do revisor, não medição; não afeta 1366 × 768 |
| `revisor-geral` 2ª | A 1366 × 600 só uma conversa aparece inteira antes de rolar a lateral | `TODO.md`: a 1366 × 657 as duas aparecem |
| `revisor-geral` 2ª | A `techspec.md` §9 diz que abaixo de 768 px a lista é a página `/conversas`; `cenarios.md` §3, a 6.2 e o código usam a gaveta | `TODO.md`: alinhar a frase |
| `frontend-reviewer` 1ª, `revisor-geral` 1ª | Rolar a lista até a conversa aberta (`aria-current`) | `TODO.md`: comportamento novo, com teste próprio |
| `frontend-reviewer` 1ª | "Tentar de novo" da lateral em variante secundária | `TODO.md`: o `ErrorState` é peça compartilhada, sem variante, e a tarefa não o toca |
| `frontend-reviewer` 1ª | Atalho de teclado para pular a lista | `TODO.md`: elemento novo de tela |
| `frontend-reviewer` 1ª | "FERRAMEN..." na barra de baixo a 360 px | `TODO.md`: anterior à tarefa (`BarraDeBaixo.tsx`, sem diff) |
| `infra-guardian` 1ª e 2ª | Reler só a primeira página no `202` e na conclusão | `TODO.md`: muda o comportamento da releitura |
| `infra-guardian` 1ª e 2ª | Incluir `GET /v1/assistente/conversas` no `carga-login`, ou registrar em `docs/infra.md` por que fica de fora | `TODO.md`: nenhum dos dois arquivos é da tarefa |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-12-23 14:22:08 | 2026-12-23 14:23:15 | `privacy-guardian` | 1 | APROVADO | af868c122da69ebb8 |
| 2026-12-23 14:22:15 | 2026-12-23 14:23:20 | `conformidade-reviewer` | 1 | APROVADO | a58ccdeaa26bb5a76 |
| 2026-12-23 14:22:29 | 2026-12-23 14:23:32 | `tenancy-guardian` | 1 | APROVADO | aa6368193bc433ba9 |
| 2026-12-23 14:22:43 | 2026-12-23 14:24:35 | `test-engineer` | 1 | REPROVADO | a62a44ba4bb39748e |
| 2026-12-23 14:22:36 | 2026-12-23 14:24:38 | `infra-guardian` | 1 | REPROVADO | acd7138948c77fb15 |
| 2026-12-23 14:22:50 | 2026-12-23 14:24:54 | `revisor-geral` | 1 | REPROVADO | ac104ae8d7a869bef |
| 2026-12-23 14:22:22 | 2026-12-23 14:25:10 | `frontend-reviewer` | 1 | AJUSTES NECESSÁRIOS | ae4404e1c0c96f8ad |
| 2026-12-23 20:10:07 | 2026-12-23 20:11:12 | `privacy-guardian` | 2 | APROVADO | a3b8275de8ad21f5c |
| 2026-12-23 20:10:16 | 2026-12-23 20:11:18 | `conformidade-reviewer` | 2 | APROVADO | a88b583ade11bb2a3 |
| 2026-12-23 20:10:36 | 2026-12-23 20:11:20 | `tenancy-guardian` | 2 | APROVADO | aac8e6c0a064aae35 |
| 2026-12-23 20:10:27 | 2026-12-23 20:12:05 | `frontend-reviewer` | 2 | APROVADO | a9b2b63effef38c3b |
| 2026-12-23 20:10:48 | 2026-12-23 20:12:23 | `infra-guardian` | 2 | APROVADO | aee2e17ac153cf7a9 |
| 2026-12-23 20:11:03 | 2026-12-23 20:12:42 | `test-engineer` | 2 | APROVADO | a2b03e27e02693255 |
| 2026-12-23 20:11:16 | 2026-12-23 20:13:43 | `revisor-geral` | 2 | APROVADO | a0669cb46521a902f |
