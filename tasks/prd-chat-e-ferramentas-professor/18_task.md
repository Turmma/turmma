# Tarefa 18.0 — Em Turmas, com a lateral recolhida, o topo diz a escola ativa

**Funcionalidade:** chat-e-ferramentas-professor · **Depende de:** 16.0
**Subagentes obrigatórios:** `tenancy-guardian`, `frontend-reviewer`, `privacy-guardian`, `conformidade-reviewer`, `infra-guardian`
**Porte:** pequeno

## Objetivo

Quem dá aula em duas escolas sabe em qual está sem abrir a lateral, na tela que se projeta.

## Contexto necessário

- `cenarios.md` §3, "Turmas, escola ativa" (18.0), e "Lista, em Turmas" (16.0); §1, a linha (18.0)
- `techspec.md` §9 ("A escola ativa em Turmas"); `prd.md` RF2
- `docs/interface.md` 11.1 ("Em Turmas com o trilho, o topo diz a escola ativa"), **já escrito** pelo Arquiteto: não o edite. O que sair diferente é divergência
- `.claude/rules/50`, item 13; `.claude/rules/10`; D87
- Decisão do Joaquim de 25/12/2026 (`TODO.md`, tarefa 16.0)
- `apps/web/src/components/CascaDaEscola.tsx`: `emTurmas`, `recolhidaAgora`, `faixa` e a âncora do sino, no `conteudo`
- `apps/web/src/components/SeletorDeEscola.tsx`: o caso de uma escola só, o modelo do texto ("Escola: " só para o leitor de tela)

## Subtarefas

- [x] 18.1 — O nome da escola ativa na fileira do sino, em Turmas, com o trilho
- [x] 18.2 — Testes

## Arquivos previstos

|Arquivo|Novo ou alterado|
|---|---|
|`apps/web/src/components/CascaDaEscola.tsx`|alterado|
|`apps/web/src/components/CascaDaEscola.test.tsx`|alterado|
|`e2e/troca-de-escola.spec.ts`|alterado|

## Testes que provam a regra

|Cenário|Tipo|O que prova|O que distingue|Caso|
|---|---|---|---|---|
|Lista e uma turma, com o trilho|unidade|o nome no `<main>`|a ativa é a segunda de `acessos`|`CascaDaEscola.test.tsx` › `na lista e numa turma, com o trilho no computador, o nome da escola ativa`|
|Uma escola só|unidade|o nome aparece|`acessos` com um|`… › com uma escola só, o nome aparece`|
|Abrir a lateral ali|unidade|o nome sai do `<main>`|recolher o traz de volta|`… › abrir a lateral ali tira o nome do `<main>`, e recolher o traz de volta`|
|De 768 a 1023 px|unidade|o nome aparece|largura `media`|`… › de 768 a 1023 px o nome aparece`|
|Abaixo de 768 px|unidade|uma vez só, na barra de topo|largura `estreita`|`… › abaixo de 768 px o nome está uma vez só, na barra de topo`|
|Fora de Turmas, recolhida por escolha|unidade|nenhum nome no `<main>`|escolha guardada "sim"|`… › fora de Turmas, com a lateral recolhida por escolha`|
|Coordenação numa turma dela, com o trilho|unidade|nenhum nome no `<main>`|largura `media`|`… › a coordenação, numa turma dela, com o trilho`|
|Leitor de tela|unidade|"Escola: " antes do nome; não é botão nem link||`… › o leitor de tela ouve "Escola: " antes do nome`|
|Abrir e recolher a lateral|unidade|a âncora do sino é o mesmo elemento|comparar o nó|`… › abrir e recolher a lateral não troca o elemento da âncora do sino`|
|Sem sino|unidade|a fileira vazia não ocupa lugar no `<main>`|papel sem sino|`… › sem sino nem nome, a fileira não ocupa lugar no `<main>``|
|Trocar de A para B|e2e|em Turmas, o nome de B, e o de A em lugar nenhum|o de A visto em Turmas antes|`troca-de-escola.spec.ts` › `depois da troca para B, nenhuma requisição leva o token de A` (W3)|
|Outra pessoa, de outra escola, na mesma aba|unidade|o nome da escola dela|`/v1/eu` com outra escola; sem ele, nenhum nome|`… › outra pessoa, de outra escola, na mesma aba`|
|Nome comprido|e2e|uma linha, com reticências; a fileira na altura do sino; a página não rola|nome de 80 letras, 1366 × 768|`troca-de-escola.spec.ts` › `nome de 80 letras: uma linha só`|

## Como testar

- Unidade: o `describe` "em Turmas a lateral do professor começa recolhida", em `CascaDaEscola.test.tsx`, já tem `abrirDoProfessor`, `UMA_TURMA` e `clicar`.
  `respostaEu` responde sempre a mesma escola e `acessos` vazio: dê a ela os dois. Outra pessoa: `… › a troca de pessoa como a aplicação faz, de A por ninguém…`.
- E2e: estenda o caso W3 de `troca-de-escola.spec.ts`, que já vai a Turmas nas duas escolas. No projeto `celular` o nome está na barra de topo.
- No W3, a entrada em A passou da tela para a API (`entrarPelaApiSemMedirAPrimeiraCarga`), abrindo na mesma Nova conversa: o caso levava de 16 a 18 s, acima dos 15 s do portão, e a entrada não é o assunto dele. A troca continua pela tela, e a escolha da escola no login segue nos outros casos do arquivo.
- Nome comprido: responda o `/v1/eu` com `page.route`; a rolagem, com `paginaNaoRola` (`e2e/support/coordenacao.ts`).
- Armadilhas: `a âncora do sino › abaixo de 768 px…` exige que o pai da âncora seja o `<main>`: com uma fileira em volta, troque por `closest('main')`. O `<main>` tem
  `gap-6`: fileira vazia ali desce o conteúdo do aluno, que não tem sino.
- `npx vitest run --project unidade apps/web/src/components/CascaDaEscola.test.tsx`; `node tools/ci/e2e.ts --manter-ambiente e2e/troca-de-escola.spec.ts`; rode também
  `e2e/professor-sino.spec.ts`.
- **Telas:** professora: `/professor/turmas` e uma turma, a 1366, 800 e 360 px; a primeira também com "Abrir a lateral".

## Autoconferência

As 13 perguntas do `task-template.md`, no plano.

## Fora do escopo desta tarefa

A escola ativa fora de Turmas (`TODO.md`, para a validação). Trocar de escola sem abrir a lateral. A recusa por tamanho (17.0).

## Divergências resolvidas nesta tarefa

nenhuma.

## Mutações

`--faltando`: 2 linhas (19 blocos, 1 motivo). As duas são o termo `(` de `faixa !== 'estreita' && (` e de `escolaNoTopo !== undefined && (`: é a abertura do JSX, e não uma condição; a condição de cada linha tem o bloco que a troca por `{(`.

```mutacao
arquivo: apps/web/src/components/CascaDaEscola.tsx
teste: apps/web/src/components/CascaDaEscola.test.tsx › de 768 a 1023 px, fora de Turmas e sem escolha de recolher, é o trilho
falha: 'Recolher a lateral' })).toBeNull()
-   const lateralNaPagina = faixa === 'larga' && !recolhidaAgora
+   const lateralNaPagina = !recolhidaAgora
```

```mutacao
arquivo: apps/web/src/components/CascaDaEscola.tsx
teste: apps/web/src/components/CascaDaEscola.test.tsx › na lista e numa turma, com a escolha guardada aberta ou recolhida
-   const lateralNaPagina = faixa === 'larga' && !recolhidaAgora
+   const lateralNaPagina = faixa === 'larga'
```

```mutacao
arquivo: apps/web/src/components/CascaDaEscola.tsx
teste: apps/web/src/components/CascaDaEscola.test.tsx › fora de Turmas, com a lateral recolhida por escolha, não há nome no `<main>`
falha: not.toContain(ESCOLA.nome)
-   const escolaNoTopo = emTurmas && !lateralNaPagina ? dados?.escola.nome : undefined
+   const escolaNoTopo = !lateralNaPagina ? dados?.escola.nome : undefined
```

```mutacao
arquivo: apps/web/src/components/CascaDaEscola.tsx
teste: apps/web/src/components/CascaDaEscola.test.tsx › abrir a lateral ali tira o nome do `<main>`, e recolher o traz de volta
falha: not.toContain(ESCOLA.nome)
-   const escolaNoTopo = emTurmas && !lateralNaPagina ? dados?.escola.nome : undefined
+   const escolaNoTopo = emTurmas ? dados?.escola.nome : undefined
```

```mutacao
arquivo: apps/web/src/components/CascaDaEscola.tsx
teste: apps/web/src/components/CascaDaEscola.test.tsx › na lista e numa turma, com o trilho no computador, o nome da escola ativa
-   const escolaNoTopo = emTurmas && !lateralNaPagina ? dados?.escola.nome : undefined
+   const escolaNoTopo = emTurmas && !lateralNaPagina ? dados?.acessos[0]?.escolaNome : undefined
```

```mutacao
arquivo: apps/web/src/components/CascaDaEscola.tsx
teste: apps/web/src/components/CascaDaEscola.test.tsx › abaixo de 768 px o nome está uma vez só, na barra de topo
falha: not.toContain(ESCOLA.nome)
-       {faixa !== 'estreita' && (
+       {(
```

```mutacao
arquivo: apps/web/src/components/CascaDaEscola.tsx
teste: apps/web/src/components/CascaDaEscola.test.tsx › sem sino nem nome, a fileira não ocupa lugar
falha: toHaveLength(1)
-           {escolaNoTopo !== undefined && (
+           {(
```

```mutacao
arquivo: apps/web/src/components/CascaDaEscola.tsx
teste: apps/web/src/components/CascaDaEscola.test.tsx › na lista e numa turma, com a escolha guardada aberta ou recolhida
-           {lateralNaPagina ? (
+           {faixa === 'larga' ? (
```

```mutacao
arquivo: apps/web/src/components/CascaDaEscola.tsx
teste: apps/web/src/components/CascaDaEscola.test.tsx › o leitor de tela ouve "Escola: " antes do nome
falha: has('sr-only')
-               <span className="sr-only">Escola: </span>
+               <span>Escola: </span>
```

```mutacao
arquivo: apps/web/src/components/CascaDaEscola.tsx
teste: apps/web/src/components/CascaDaEscola.test.tsx › o leitor de tela ouve "Escola: " antes do nome
falha: classe).toBe(true)
-             <p className="t-apoio -mb-1 min-w-0 truncate font-bold">
+             <p className="t-apoio -mb-1 min-w-0 font-bold">
```

```mutacao
arquivo: apps/web/src/components/CascaDaEscola.tsx
teste: apps/web/src/components/CascaDaEscola.test.tsx › sem sino nem nome, a fileira não ocupa lugar
falha: toEqual(['contents'])
-       <div className={escolaNoTopo === undefined ? 'contents' : 'flex items-center gap-3'}>
+       <div className={'flex items-center gap-3'}>
```

```mutacao
arquivo: apps/web/src/components/CascaDaEscola.tsx
teste: apps/web/src/components/CascaDaEscola.test.tsx › com o nome, a caixa vira a fileira
falha: classe).toBe(true)
-       <div className={escolaNoTopo === undefined ? 'contents' : 'flex items-center gap-3'}>
+       <div className={'contents'}>
```

```mutacao
arquivo: apps/web/src/components/CascaDaEscola.tsx
teste: apps/web/src/components/CascaDaEscola.test.tsx › abrir e recolher a lateral não troca o elemento da âncora do sino
falha: toBe(ancora)
-       <div className={escolaNoTopo === undefined ? 'contents' : 'flex items-center gap-3'}>
+       <div key={String(escolaNoTopo)} className={escolaNoTopo === undefined ? 'contents' : 'flex items-center gap-3'}>
```

```mutacao
arquivo: apps/web/src/components/CascaDaEscola.tsx
teste: apps/web/src/components/CascaDaEscola.test.tsx › abaixo de 768 px a âncora está na barra do topo
falha: classe}`).toBe(true)
-           <div ref={definirAncora} data-ancora-do-sino="" className="-mb-2 ml-auto flex shrink-0 empty:hidden" />
+           <div ref={definirAncora} data-ancora-do-sino="" className="ml-auto flex shrink-0 empty:hidden" />
```

```mutacao
arquivo: apps/web/src/components/CascaDaEscola.tsx
teste: apps/web/src/components/CascaDaEscola.test.tsx › sem sino nem nome, a fileira não ocupa lugar
falha: has('empty:hidden')
-           <div ref={definirAncora} data-ancora-do-sino="" className="-mb-2 ml-auto flex shrink-0 empty:hidden" />
+           <div ref={definirAncora} data-ancora-do-sino="" className="-mb-2 ml-auto flex shrink-0" />
```

```mutacao
arquivo: apps/web/src/components/CascaDaEscola.tsx
teste: apps/web/src/components/CascaDaEscola.test.tsx › abaixo de 768 px a âncora está na barra do topo, e acima, no conteúdo
falha: classe}`).toBe(true)
-           <div ref={definirAncora} data-ancora-do-sino="" className="-mb-2 ml-auto flex shrink-0 empty:hidden" />
+           <div ref={definirAncora} data-ancora-do-sino="" className="-mb-2 flex shrink-0 empty:hidden" />
```

```mutacao
arquivo: apps/web/src/components/CascaDaEscola.tsx
teste: apps/web/src/components/CascaDaEscola.test.tsx › abaixo de 768 px a âncora está na barra do topo, e acima, no conteúdo
falha: classe}`).toBe(true)
-           <div ref={definirAncora} data-ancora-do-sino="" className="-mb-2 ml-auto flex shrink-0 empty:hidden" />
+           <div ref={definirAncora} data-ancora-do-sino="" className="-mb-2 ml-auto flex empty:hidden" />
```

```mutacao
arquivo: apps/web/src/components/CascaDaEscola.tsx
teste: apps/web/src/components/CascaDaEscola.test.tsx › aberta em Turmas a lateral e a janela reduzida
falha: depois de reduzir
-   const escolaNoTopo = emTurmas && !lateralNaPagina ? dados?.escola.nome : undefined
+   const escolaNoTopo = emTurmas && recolhidaAgora ? dados?.escola.nome : undefined
```

```mutacao
arquivo: apps/web/src/components/CascaDaEscola.tsx
teste: apps/web/src/components/CascaDaEscola.test.tsx › o leitor de tela ouve "Escola: " antes do nome
falha: classe).toBe(true)
-             <p className="t-apoio -mb-1 min-w-0 truncate font-bold">
+             <p className="t-apoio min-w-0 truncate font-bold">
```

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| frontend-reviewer (1ª) | Nome cortado na barra de topo a 360 px ("Colég...") | `TODO.md`, já registrado no item "Sino da coordenação, restos da rodada 2" ("nome da escola cortado no celular"), para a validação. É da moldura do celular, anterior a esta tarefa; o RF2 e o objetivo desta tarefa tratam do topo de Turmas com a lateral recolhida, na tela que se projeta, e o `docs/interface.md` 11.1 mantém a barra de topo abaixo de 768 px |
| revisor-geral (2ª) | "**Comentário incompleto:** em `apps/web/src/components/CascaDaEscola.tsx:354-355`, o texto diz que "a margem negativa fica na âncora", mas agora o nome também tem uma (`-mb-1`, linha 359). Falta dizer que ela compensa a da âncora, para o nome e o botão do sino ficarem centrados. Sem isso, alguém pode tirá-la achando que sobra." | `TODO.md`, uma linha, para a próxima mudança em `CascaDaEscola.tsx`. O revisor aprovou na 2ª rodada, e recomendação dele não abre ordem nova (`revisar-tarefa`, passo 4). A classe tem bloco de mutação e o e2e mede os centros |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-12-25 02:33:12 | 2026-12-25 02:33:42 | `tenancy-guardian` | 1 | APROVADO | a1a14f719ac9c9c03 |
| 2026-12-25 02:33:31 | 2026-12-25 02:33:56 | `infra-guardian` | 1 | APROVADO | ab9edd3a3fe61522b |
| 2026-12-25 02:33:26 | 2026-12-25 02:33:58 | `conformidade-reviewer` | 1 | APROVADO | ab757b89235bd01b4 |
| 2026-12-25 02:33:21 | 2026-12-25 02:33:58 | `privacy-guardian` | 1 | APROVADO | a46e18df8ea49ff9e |
| 2026-12-25 02:33:40 | 2026-12-25 02:34:21 | `revisor-geral` | 1 | APROVADO | aa94d50544fab18b4 |
| 2026-12-25 02:33:17 | 2026-12-25 02:34:30 | `frontend-reviewer` | 1 | APROVADO | a6cd8a7f1dbe10c34 |
| 2026-12-25 02:33:35 | 2026-12-25 02:34:45 | `test-engineer` | 1 | APROVADO | a2f99ad06f184d8d0 |
| 2026-12-25 02:54:22 | 2026-12-25 02:54:45 | `tenancy-guardian` | 2 | APROVADO | a19110f34695d2b56 |
| 2026-12-25 02:54:34 | 2026-12-25 02:54:58 | `privacy-guardian` | 2 | APROVADO | ad64924342491d2dc |
| 2026-12-25 02:54:45 | 2026-12-25 02:54:59 | `infra-guardian` | 2 | APROVADO | a5702e52bb2677ee0 |
| 2026-12-25 02:54:28 | 2026-12-25 02:55:03 | `frontend-reviewer` | 2 | APROVADO | a37ea954aae1e6b8a |
| 2026-12-25 02:54:39 | 2026-12-25 02:55:08 | `conformidade-reviewer` | 2 | APROVADO | a6c16093e691276d8 |
| 2026-12-25 02:54:50 | 2026-12-25 02:55:28 | `test-engineer` | 2 | APROVADO | abc5d7e332d2f718b |
| 2026-12-25 02:54:56 | 2026-12-25 02:55:39 | `revisor-geral` | 2 | APROVADO | a5908801ad104295d |
