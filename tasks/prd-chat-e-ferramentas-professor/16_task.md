# Tarefa 16.0 — A lateral começa recolhida em Turmas

**Funcionalidade:** chat-e-ferramentas-professor · **Depende de:** 6.0
**Subagentes obrigatórios:** `privacy-guardian`, `conformidade-reviewer`, `frontend-reviewer`, `tenancy-guardian`, `infra-guardian`
**Porte:** pequeno

## Objetivo

A turma não vê os títulos das conversas quando a professora projeta Turmas, e a introdução a avisa das outras telas.

## Contexto necessário

- `cenarios.md` §3, as duas linhas (16.0): "Lista, em Turmas" e "Introdução, passo 4", com o texto exato do aviso
- `techspec.md` §7 ("Tela projetada"), §9 ("A lateral em Turmas") e §13; `prd.md` RF2
- `.claude/rules/50`; `docs/interface.md` 11.1 ("Em Turmas, a lateral do professor começa recolhida"), **já escrito** pelo Arquiteto: não o edite, a 15.0
  corre ao lado e mexe nele. O que sair diferente é divergência
- Decisão do Joaquim de 23/12/2026 (`TODO.md`, tarefa 6.0)
- `apps/web/src/components/CascaDaEscola.tsx`: `recolhida`, `recolher` e `focarAposTrocar`. A casca não importa a área
  (`casca-sem-import.test.ts`); `isTelaDeFoco`, em `paths.ts`, é o modelo da função nova

## Subtarefas

- [x] 16.1 — Em Turmas, a lateral começa recolhida, sem gravar a escolha, com o foco no lugar certo
- [x] 16.2 — O aviso no passo 4 da introdução, e a promessa no docblock de `textos-da-introducao.ts`
- [x] 16.3 — `docs/lgpd.md` §4, a linha do furo
- [x] 16.4 — Testes

## Arquivos previstos

|Arquivo|Novo ou alterado|
|---|---|
|`apps/web/src/paths.ts`|alterado|
|`apps/web/src/paths.test.ts`|alterado|
|`apps/web/src/components/CascaDaEscola.tsx`|alterado|
|`apps/web/src/components/CascaDaEscola.test.tsx`|alterado|
|`apps/web/src/areas/professor/introducao/textos-da-introducao.ts`|alterado|
|`apps/web/src/areas/professor/introducao/textos-da-introducao.test.ts`|alterado|
|`e2e/professor-conversas.spec.ts`|alterado|
|`docs/lgpd.md`|alterado|
|`apps/web/src/areas/professor/introducao/BemVindo.tsx`|alterado|
|`apps/web/src/components/AreaErrorBoundary.test.tsx`|alterado|
|`e2e/support/casca.ts`|alterado|

## Testes que provam a regra

|Cenário|Tipo|O que prova|O que distingue|Caso|
|---|---|---|---|---|
|Chegar a Turmas pela lateral|e2e|trilho, nenhum título|conversas semeadas, à vista antes|`e2e/professor-conversas.spec.ts` › pela lateral: o trilho, nenhum título, e o foco vai ao "Turmas" do trilho…|
|Endereço digitado; recarregar|e2e|nenhuma leitura da lista|escolha guardada: aberta|`e2e/professor-conversas.spec.ts` › por endereço digitado e ao recarregar, com a escolha guardada aberta…|
|Endereços de Turmas|unidade|a lista e uma turma, só elas|`/professor/turmas-x`; `/coordenacao/…`|`paths.test.ts` › é verdadeira na lista e numa turma…; é falsa no que só começa parecido…|
|Abrir em Turmas|unidade|fica aberta da lista para uma turma|a âncora nas duas|`CascaDaEscola.test.tsx` › aberta ali, abre no computador sem a gaveta e fica aberta da lista para uma turma|
|Sair e voltar a Turmas|unidade|recolhida outra vez|aberta antes de sair|`CascaDaEscola.test.tsx` › sair de Turmas e voltar: recolhida outra vez|
|Escolha guardada|unidade|abrir e recolher ali não a mudam|guardada "sim" e ausente|`CascaDaEscola.test.tsx` › na lista e numa turma, com a escolha guardada…; abrir e recolher ali não mudam a escolha guardada…; fora de Turmas, recolher e abrir continuam gravando…|
|Foco|e2e|no "Turmas" do trilho; na saída, no lugar da lateral|elemento ativo|`CascaDaEscola.test.tsx` › o foco que estava num lugar da navegação…; o foco num controle que o outro lado não tem…; o toque em recolher ou abrir…; o foco que estava no conteúdo…; o foco guardado de uma troca…; numa tela de foco…. E o e2e da 1ª linha|
|768 a 1023, celular, outros papéis|unidade|nada muda|coordenação com a lateral aberta|`CascaDaEscola.test.tsx` › a coordenação, numa turma dela…; de 768 a 1023 px o trilho abre a lateral por cima… (Turmas); abaixo de 768 px, o professor tem os itens na barra de baixo… (Turmas)|
|Aviso do passo 4|unidade, e2e|a frase; cabe em 1366×768|a página não rola|`textos-da-introducao.test.ts` › o passo 4 avisa…; `BemVindo.test.tsx` desenha cada linha; a página não rolar, `e2e/professor-introducao.spec.ts` › os quatro passos levam ao primeiro lugar… (sem alteração)|

## Como testar

- `CascaDaEscola.test.tsx › a âncora das conversas só existe na lateral aberta do professor…` usa `ROUTES.turmas` com a lateral aberta: troque o endereço
  dele e ponha Turmas com zero. Confira os outros casos do arquivo que abrem `ROUTES.turmas` em `larga`.
- E2e em `professor-conversas.spec.ts` (`casca.spec.ts` está no teto de 800 linhas). Escolha guardada: copie o jeito de
  `casca.spec.ts › W12: a lateral recolhida fica guardada neste navegador…`.
- E2e que abre Turmas e procura na lateral o seletor de escola ou "Sua conta" pode cair: `git grep -l "professor/turmas" e2e`; comece por `areas` e
  `troca-de-escola`.
- Passo 4 a 1366 × 768: `professor-introducao.spec.ts` já mede; rode-o.
- `npx vitest run --project unidade apps/web/src/components/CascaDaEscola.test.tsx`; `node tools/ci/e2e.ts --manter-ambiente e2e/professor-conversas.spec.ts`.
- **Telas:** professora: `/professor/turmas` e uma turma, recolhida e com "Abrir a lateral"; `/professor/bem-vindo`, passo 4.

## Autoconferência

As 13 perguntas do `task-template.md`, no plano.

## Fora do escopo desta tarefa

Esconder os títulos fora de Turmas. A recusa por tamanho (17.0).

## Divergências resolvidas nesta tarefa

Nenhuma.

## Mutações

--faltando: 0 linhas (30 blocos, 1 motivo)

Termo sem bloco: `abertaEmTurmas` (na linha `if (!emTurmas && abertaEmTurmas)`) é a guarda do laço: sem ele a atualização no desenho se repete sem fim e o React lança, o que não é comportamento a provar.

Linha sem bloco: `navegacaoNaPagina.current = null`, na limpeza do `ref`, não tem efeito observável. Ela solta a referência à caixa que saiu da página; sem ela o foco iria a um link já fora da página, onde `focus()` não faz nada.

```mutacao
arquivo: apps/web/src/components/CascaDaEscola.tsx
teste: apps/web/src/components/CascaDaEscola.test.tsx › aberta ali, abre no computador sem a gaveta e fica aberta da lista para uma turma
-  if (!emTurmas && abertaEmTurmas) definirAbertaEmTurmas(false)
+  if (abertaEmTurmas) definirAbertaEmTurmas(false)
```

```mutacao
arquivo: apps/web/src/components/CascaDaEscola.tsx
teste: apps/web/src/components/CascaDaEscola.test.tsx › sair de Turmas e voltar: recolhida outra vez
falha: expect(aberta()).toBe(false)
-  if (!emTurmas && abertaEmTurmas) definirAbertaEmTurmas(false)
```

```mutacao
arquivo: apps/web/src/components/CascaDaEscola.tsx
teste: apps/web/src/components/CascaDaEscola.test.tsx › na lista e numa turma, com a escolha guardada aberta ou recolhida: o trilho, sem o lugar da lista de conversas
-  const recolhidaAgora = emTurmas ? !abertaEmTurmas : recolhida
+  const recolhidaAgora = recolhida
```

```mutacao
arquivo: apps/web/src/components/CascaDaEscola.tsx
teste: apps/web/src/components/CascaDaEscola.test.tsx › na lista e numa turma, com a escolha guardada aberta ou recolhida: o trilho, sem o lugar da lista de conversas
-  const [abertaEmTurmas, definirAbertaEmTurmas] = useState(false)
+  const [abertaEmTurmas, definirAbertaEmTurmas] = useState(true)
```

```mutacao
arquivo: apps/web/src/components/CascaDaEscola.tsx
teste: apps/web/src/components/CascaDaEscola.test.tsx › o foco que estava no conteúdo não é puxado para a navegação
-      if (caixa.contains(comFoco)) focoQueSaiu.current ??= comFoco?.getAttribute('href') ?? ''
+      focoQueSaiu.current ??= comFoco?.getAttribute('href') ?? ''
```

```mutacao
arquivo: apps/web/src/components/CascaDaEscola.tsx
teste: apps/web/src/components/CascaDaEscola.test.tsx › o toque em recolher ou abrir leva ao botão contrário, mesmo quando o navegador deixou o foco num lugar da lateral
-      if (caixa.contains(comFoco)) focoQueSaiu.current ??= comFoco?.getAttribute('href') ?? ''
+      if (caixa.contains(comFoco)) focoQueSaiu.current = comFoco?.getAttribute('href') ?? ''
```

```mutacao
arquivo: apps/web/src/components/CascaDaEscola.tsx
teste: apps/web/src/components/CascaDaEscola.test.tsx › o foco num controle que o outro lado não tem vai ao botão que abre ou recolhe
-      if (caixa.contains(comFoco)) focoQueSaiu.current ??= comFoco?.getAttribute('href') ?? ''
+      if (caixa.contains(comFoco)) focoQueSaiu.current ??= comFoco?.getAttribute('href') ?? null
```

```mutacao
arquivo: apps/web/src/components/CascaDaEscola.tsx
teste: apps/web/src/components/CascaDaEscola.test.tsx › o foco que estava num lugar da navegação vai ao mesmo lugar do trilho, e ao contrário na saída
-    navegacaoNaPagina.current = caixa
```

```mutacao
arquivo: apps/web/src/components/CascaDaEscola.tsx
teste: apps/web/src/components/CascaDaEscola.test.tsx › o toque em recolher ou abrir leva ao botão contrário, mesmo quando o navegador deixou o foco num lugar da lateral
-    focoQueSaiu.current = ''
```

```mutacao
arquivo: apps/web/src/components/CascaDaEscola.tsx
teste: apps/web/src/components/CascaDaEscola.test.tsx › o foco que estava no conteúdo não é puxado para a navegação
-    if (destino === null) return
```

```mutacao
arquivo: apps/web/src/components/CascaDaEscola.tsx
teste: apps/web/src/components/CascaDaEscola.test.tsx › numa tela de foco não há navegação para onde levar o foco, e nada quebra
falha: not.toThrow()
-    const lugares = Array.from(navegacaoNaPagina.current?.querySelectorAll('a') ?? [])
+    const lugares = Array.from(navegacaoNaPagina.current!.querySelectorAll('a'))
```

```mutacao
arquivo: apps/web/src/components/CascaDaEscola.tsx
teste: apps/web/src/components/CascaDaEscola.test.tsx › o foco que estava num lugar da navegação vai ao mesmo lugar do trilho, e ao contrário na saída
-    const mesmoLugar = lugares.find((lugar) => lugar.getAttribute('href') === destino)
+    const mesmoLugar = lugares.find((lugar) => false)
```

```mutacao
arquivo: apps/web/src/components/CascaDaEscola.tsx
teste: apps/web/src/components/CascaDaEscola.test.tsx › o foco que estava num lugar da navegação vai ao mesmo lugar do trilho, e ao contrário na saída
-    ;(mesmoLugar ?? botaoDeAbrir.current ?? botaoDeRecolher.current)?.focus()
+    ;(botaoDeAbrir.current ?? botaoDeRecolher.current)?.focus()
```

```mutacao
arquivo: apps/web/src/components/CascaDaEscola.tsx
teste: apps/web/src/components/CascaDaEscola.test.tsx › o foco num controle que o outro lado não tem vai ao botão que abre ou recolhe
-    ;(mesmoLugar ?? botaoDeAbrir.current ?? botaoDeRecolher.current)?.focus()
+    ;(mesmoLugar ?? botaoDeRecolher.current)?.focus()
```

```mutacao
arquivo: apps/web/src/components/CascaDaEscola.tsx
teste: apps/web/src/components/CascaDaEscola.test.tsx › o foco num controle que o outro lado não tem vai ao botão que abre ou recolhe
-    ;(mesmoLugar ?? botaoDeAbrir.current ?? botaoDeRecolher.current)?.focus()
+    ;(mesmoLugar ?? botaoDeAbrir.current)?.focus()
```

```mutacao
arquivo: apps/web/src/components/CascaDaEscola.tsx
teste: apps/web/src/components/CascaDaEscola.test.tsx › numa tela de foco não há navegação para onde levar o foco, e nada quebra
falha: not.toThrow()
-    ;(mesmoLugar ?? botaoDeAbrir.current ?? botaoDeRecolher.current)?.focus()
+    ;(mesmoLugar ?? botaoDeAbrir.current ?? botaoDeRecolher.current).focus()
```

```mutacao
arquivo: apps/web/src/components/CascaDaEscola.tsx
teste: apps/web/src/components/CascaDaEscola.test.tsx › abrir e recolher ali não mudam a escolha guardada, ausente ou "sim", que volta a valer fora de Turmas
-    if (emTurmas) {
+    if (false) {
```

```mutacao
arquivo: apps/web/src/components/CascaDaEscola.tsx
teste: apps/web/src/components/CascaDaEscola.test.tsx › aberta ali, abre no computador sem a gaveta e fica aberta da lista para uma turma
-      definirAbertaEmTurmas(!valor)
```

```mutacao
arquivo: apps/web/src/components/CascaDaEscola.tsx
teste: apps/web/src/components/CascaDaEscola.test.tsx › abrir e recolher ali não mudam a escolha guardada, ausente ou "sim", que volta a valer fora de Turmas
       definirAbertaEmTurmas(!valor)
-      return
```

```mutacao
arquivo: apps/web/src/components/CascaDaEscola.tsx
teste: apps/web/src/components/CascaDaEscola.test.tsx › a âncora das conversas só existe na lateral aberta do professor
-          {faixa === 'larga' && !recolhidaAgora ? (
+          {!recolhidaAgora ? (
```

```mutacao
arquivo: apps/web/src/components/CascaDaEscola.tsx
teste: apps/web/src/components/CascaDaEscola.test.tsx › na lista e numa turma, com a escolha guardada aberta ou recolhida: o trilho, sem o lugar da lista de conversas
-          {faixa === 'larga' && !recolhidaAgora ? (
+          {faixa === 'larga' ? (
```

```mutacao
arquivo: apps/web/src/components/CascaDaEscola.tsx
teste: apps/web/src/components/CascaDaEscola.test.tsx › o foco que estava num lugar da navegação vai ao mesmo lugar do trilho, e ao contrário na saída
-            <div ref={caixaDaNavegacao} className="sticky top-0 flex h-screen w-64 shrink-0 flex-col self-start border-r-2 border-borda bg-lateral">
+            <div className="sticky top-0 flex h-screen w-64 shrink-0 flex-col self-start border-r-2 border-borda bg-lateral">
```

```mutacao
arquivo: apps/web/src/components/CascaDaEscola.tsx
teste: apps/web/src/components/CascaDaEscola.test.tsx › o foco que estava num lugar da navegação vai ao mesmo lugar do trilho, e ao contrário na saída
-                caixa={caixaDaNavegacao}
```

```mutacao
arquivo: apps/web/src/paths.ts
teste: apps/web/src/paths.test.ts › é verdadeira na lista e numa turma, também com a barra no fim e com maiúscula, que o roteador abre do mesmo jeito
-const TURMAS_DO_PROFESSOR = new RegExp(`^${ROUTES.turmas}(/[^/]+)?/?$`, 'i')
+const TURMAS_DO_PROFESSOR = new RegExp(`^${ROUTES.turmas}/?$`, 'i')
```

```mutacao
arquivo: apps/web/src/paths.ts
teste: apps/web/src/paths.test.ts › é verdadeira na lista e numa turma, também com a barra no fim e com maiúscula, que o roteador abre do mesmo jeito
-const TURMAS_DO_PROFESSOR = new RegExp(`^${ROUTES.turmas}(/[^/]+)?/?$`, 'i')
+const TURMAS_DO_PROFESSOR = new RegExp(`^${ROUTES.turmas}(/[^/]+)?$`, 'i')
```

```mutacao
arquivo: apps/web/src/paths.ts
teste: apps/web/src/paths.test.ts › é verdadeira na lista e numa turma, também com a barra no fim e com maiúscula, que o roteador abre do mesmo jeito
-const TURMAS_DO_PROFESSOR = new RegExp(`^${ROUTES.turmas}(/[^/]+)?/?$`, 'i')
+const TURMAS_DO_PROFESSOR = new RegExp(`^${ROUTES.turmas}(/[^/]+)?/?$`)
```

```mutacao
arquivo: apps/web/src/paths.ts
teste: apps/web/src/paths.test.ts › é falsa no que só começa parecido, num trecho a mais, em outra área e nas outras telas do professor
falha: toBe(false)
-const TURMAS_DO_PROFESSOR = new RegExp(`^${ROUTES.turmas}(/[^/]+)?/?$`, 'i')
+const TURMAS_DO_PROFESSOR = new RegExp(`${ROUTES.turmas}(/[^/]+)?/?$`, 'i')
```

```mutacao
arquivo: apps/web/src/paths.ts
teste: apps/web/src/paths.test.ts › é falsa no que só começa parecido, num trecho a mais, em outra área e nas outras telas do professor
falha: toBe(false)
-const TURMAS_DO_PROFESSOR = new RegExp(`^${ROUTES.turmas}(/[^/]+)?/?$`, 'i')
+const TURMAS_DO_PROFESSOR = new RegExp(`^${ROUTES.turmas}(/[^/]+)?/?`, 'i')
```

```mutacao
arquivo: apps/web/src/areas/professor/introducao/textos-da-introducao.ts
teste: apps/web/src/areas/professor/introducao/textos-da-introducao.test.ts › o passo 4 avisa que a lateral mostra os títulos das conversas, onde ela começa recolhida
-      'A lateral mostra os títulos das suas conversas: em Turmas ela começa recolhida, e nas outras telas recolha antes de projetar.',
```

```mutacao
arquivo: apps/web/src/components/CascaDaEscola.tsx
teste: apps/web/src/components/CascaDaEscola.test.tsx › o foco guardado de uma troca não é usado de novo na seguinte
     if (destino === null) return
-    focoQueSaiu.current = null
```

## Recomendações sem aplicar

Da ordem da 1ª rodada (`.processo/ordens/16_task-r1.md`).

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| frontend-reviewer 1ª (parte do celular da recomendação 1) | A 360 px o aviso continua abaixo da dobra sem encurtar ou reordenar o texto | `TODO.md`, para o Arquiteto: o texto e a ordem são do `cenarios.md` §3 e do `docs/interface.md` 11.1 |
| privacy-guardian 1ª | Quem já passou pela introdução não vê o aviso | `TODO.md`, antes do piloto: levar a frase à orientação de uso do professor |
| conformidade-reviewer, privacy-guardian e revisor-geral 1ª | A vitrine cheia não tem conversa semeada | `TODO.md`: `tools/vitrine/` não é arquivo da tarefa |
| infra-guardian 1ª | `staleTime` maior em `conversasQueryOptions` | `TODO.md`, só se o `GET` das conversas aparecer nas métricas do piloto; muda comportamento de cache em arquivo fora da tarefa |
| frontend-reviewer e tenancy-guardian 1ª | Com o trilho em Turmas, nada na tela diz qual é a escola ativa (regra 50, item 13; D87) | `TODO.md`, para o Arquiteto e o Joaquim levarem à validação: muda o desenho do `docs/interface.md` 11.1; o RF2 pede a lateral recolhida |
| frontend-reviewer 1ª | A 360 px, "FERRAMEN…" e "Colég…" cortados | Já está no `TODO.md`, anterior à tarefa |
| test-engineer 1ª | Comentário desatualizado em `e2e/professor-introducao.spec.ts:56` | `TODO.md`, para a próxima tarefa que tocar o arquivo: fora dos arquivos desta |
| test-engineer e revisor-geral 2ª | Nenhum teste segura a altura nova da região do passo 4: se voltar a `34dvh`, o aviso volta a ficar cortado e tudo continua verde. Medir em `e2e/professor-introducao.spec.ts`, a 1366 × 768, se a terceira linha aparece sem rolar a região, tolerando os cerca de 2 px da faixa | `TODO.md`, junto da decisão do Arquiteto sobre o texto a 360 px |
| frontend-reviewer 2ª | Com menos de 768 px de altura útil (conta do revisor, não medida), o passo 4 rola cerca de 23 px a mais que antes; o revisor não pede mudança | `TODO.md`, no mesmo item do texto do passo 4: se o piloto reclamar, encurtar ou reordenar o texto |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-12-24 03:54:24 | 2026-12-24 03:55:20 | `conformidade-reviewer` | 1 | APROVADO | ac25241b08788c78e |
| 2026-12-24 03:54:17 | 2026-12-24 03:55:22 | `privacy-guardian` | 1 | APROVADO | a996492956e3ac6ec |
| 2026-12-24 03:54:46 | 2026-12-24 03:55:22 | `infra-guardian` | 1 | APROVADO | ac14836067c1feb25 |
| 2026-12-24 03:54:32 | 2026-12-24 03:56:23 | `frontend-reviewer` | 1 | APROVADO | aaed3e07ccfbf7eed |
| 2026-12-24 03:54:53 | 2026-12-24 03:56:29 | `test-engineer` | 1 | APROVADO | a221e5f56595ec396 |
| 2026-12-24 03:55:01 | 2026-12-24 03:56:37 | `revisor-geral` | 1 | APROVADO | ac8341dd84a8dd57e |
| 2026-12-24 03:54:39 | 2026-12-24 04:21:24 | `tenancy-guardian` | 1 | APROVADO | a1563e0be9cfeb699 |
| 2026-12-24 04:41:45 | 2026-12-24 04:42:25 | `privacy-guardian` | 2 | APROVADO | aaa78c9e0086357c0 |
| 2026-12-24 04:41:54 | 2026-12-24 04:42:26 | `conformidade-reviewer` | 2 | APROVADO | abfe6c3ce0496adf7 |
| 2026-12-24 04:42:11 | 2026-12-24 04:42:30 | `tenancy-guardian` | 2 | APROVADO | a870f81f604a6d225 |
| 2026-12-24 04:42:19 | 2026-12-24 04:42:37 | `infra-guardian` | 2 | APROVADO | a22e44295ff7abe7a |
| 2026-12-24 04:42:27 | 2026-12-24 04:43:00 | `test-engineer` | 2 | APROVADO | a9e33f1c2deb1e9ff |
| 2026-12-24 04:42:02 | 2026-12-24 04:43:01 | `frontend-reviewer` | 2 | APROVADO | a88aacb741d15e3ab |
| 2026-12-24 04:42:36 | 2026-12-24 04:43:05 | `revisor-geral` | 2 | APROVADO | ac2828c355389ac75 |
