# Correção — as linhas da conta, em Eu do aluno, descem quando "Como estou indo", a Conta da escola ou o aviso da turma chegam

**Origem:** uso (P1 da retro da F6f, 16/12/2026; `TODO.md`, itens "As linhas da conta, em Eu do aluno, ainda descem…" e "Três tocadores da linha de Eu"). Desenho do Arquiteto 2: `.processo/ordens/desenho-de-eu.md` (checkout do térreo, só leitura).
**Subagentes obrigatórios:** `frontend-reviewer`, `test-engineer`, `revisor-geral`, `tenancy-guardian`, `privacy-guardian`, `conformidade-reviewer`, `infra-guardian`
<!-- Os três primeiros vieram no PEDIDO do Orquestrador; os quatro últimos entram porque `portao-local.ts revisores` os traz como obrigatórios pelo caminho (a tela do aluno, a regra 70, item 4b, e os e2e). Mudam
     `apps/web/src/areas/aluno/Eu.tsx` e `Eu.test.tsx`, quatro specs de e2e (`aluno-eu`, `minha-turma`, `tamanho-da-letra`, `meus-dados`), `e2e/support/casca.ts`, `docs/interface.md` e `TODO.md`:
     passa de 5 arquivos fora de `tasks/`, e por isso o `revisor-geral` consta. -->

## Sintoma

As quatro linhas da conta de Eu (Privacidade, Ajustes, Rever a introdução, Sair) ficam **abaixo** de "Como estou indo", da Conta da escola e do aviso da turma. Cada um desses chega depois da tela
(uma leitura própria) e é mais alto que o que ocupava o lugar, e as linhas descem: o toque que já saiu cai na linha vizinha de cima (esteira de 13/12: "Privacidade" abria "Ajustes"; esteira 49651385356:
"Sair" foi a `/aluno/bem-vindo`). Também descem cerca de 20 px quando a turma, a série e a escola passam de duas linhas a 360 px, e **sobem** quando a leitura da turma falha, porque `linhaDaTurma` devolvia
`undefined` e o cabeçalho perdia a linha de apoio.

## Fora desta correção

Nada: o pedido diz "Arquivos da tarefa em curso: nenhum".

## Causa

Ordem da tela: `Eu.tsx` põe, em ordem, o aviso da turma, `ComoEstouIndo`, `ContaDaEscola` e `LinhasDaConta`. Nenhum dos três primeiros tem altura conhecida antes da resposta (vazio, erro, uma tarefa, várias,
habilidades de descrição longa; a Conta da escola nasce do nada, porque `ContaDaEscola` devolve `null` até a leitura dos provedores chegar). Reservar altura não fecha, pelos três motivos do desenho do Arquiteto
(altura final desconhecida, duas outras fontes acima das linhas, e o 1366 × 768 que já cabe sem folga): fecha mudar a ordem, de modo que **acima das linhas fique só o que tem altura fixa**.

A linha de apoio do título é a única coisa variável acima das linhas: reservava duas linhas só abaixo de 768 px (`max-md:min-h-[2lh]`), sem corte (turma longa passa de duas linhas), com uma linha no tablet sem reserva,
e sumia no erro da turma.

Os três tocadores do e2e (`sairPelaLinhaDeEu`, `tocarEmPrivacidade`, `aluno-introducao.spec.ts:237`) esperavam o último "Carregando…" sair, ou não esperavam nada: contornavam a tela, e não eram regra dela.

**O mesmo padrão no repositório** (as linhas de Eu tocadas ou medidas logo depois de abrir): `e2e/meus-dados.spec.ts` (`tocarEmPrivacidade`, dois usos), `e2e/support/casca.ts` (`sairPelaLinhaDeEu`: `minha-turma.spec.ts`,
`tamanho-da-letra.spec.ts`, e os que passam por ele), `e2e/aluno-introducao.spec.ts:237` ("Rever a introdução"), `e2e/aluno-eu.spec.ts` (medições). Todos passam a valer com a tela parada desde o primeiro quadro.

## Teste que reproduz

`e2e/aluno-eu.spec.ts › Eu: as linhas da conta não saem do lugar`, nos projetos `chromebook` e `celular` (**vermelho antes, verde depois**: 8 de 8 caíram com a tela antiga, e 8 de 8 passaram com a nova):

1. `com a turma, "Como estou indo" e a Conta da escola chegando por último, o y e a altura das quatro linhas são os mesmos`: as três leituras presas (a turma, a memória e os provedores), a escola com nome de
   duas a quatro linhas, duas tarefas com quatro habilidades a rever (uma de descrição longa) e a Conta da escola com os dois provedores; cada leitura solta na sua vez, e o `y` e a altura das quatro linhas conferidos depois de cada uma.
   Antes: caiu já em "depois da Conta da escola" (as linhas desceram).
2. `com a leitura da turma e a de "Como estou indo" falhando, os dois "Tentar de novo" aparecem e as linhas ficam onde estavam` (503 nas duas).
3. `o aluno sem turma no ano: o aviso chega e as linhas ficam onde estavam` (404 `NAO_ENCONTRADO` da API de verdade).
4. `com as três leituras presas e "Carregando…" na tela, o toque no "Sair" da linha leva a /entrar: sair nunca depende de leitura, D59` (antes caía na espera do ajudante).

Os dois casos que provavam o ajudante e afirmavam que o toque **não saía** com a leitura presa (`minha-turma.spec.ts` e `tamanho-da-letra.spec.ts`) saem: o caso 4 é o inverso deles, vira regra da tela, e os dois cabiam nele (a turma presa e a memória presa
estão entre as três). A unidade (`Eu.test.tsx`) prova a ordem no DOM, o aviso da turma depois das linhas, a Conta da escola entre as linhas e "Como estou indo", e a linha de apoio presente (vazia e `aria-hidden`) no erro e no sem turma. A altura não se prova na unidade (jsdom não mede): é do e2e.

Tempo (máquina carregada, quatro specs juntos): os quatro casos novos levaram de 8,9 s a 10,6 s, abaixo dos 15 s do portão.

## Correção

- `apps/web/src/areas/aluno/Eu.tsx`: a ordem passa a ser título → `LinhasDaConta` → `ContaDaEscola` → aviso da turma → `ComoEstouIndo`; a linha de apoio (`linhaDaTurma`) existe em todo estado, com altura presa (`h-[2lh]` com corte em duas linhas abaixo de
  1024 px, `lg:h-[1lh]` com corte em uma a partir dele; o corte é só visual), e no erro e no sem turma fica vazia e `aria-hidden`. JSDoc de `Eu` e de `linhaDaTurma` reescritos.
- `e2e/support/casca.ts` e `e2e/meus-dados.spec.ts`: `sairPelaLinhaDeEu` e `tocarEmPrivacidade` deixam de esperar o último "Carregando…" (a posição é estável por desenho). `e2e/aluno-introducao.spec.ts:237` ("Rever a introdução") já não esperava, e passa a ser seguro: não mudou.
- `e2e/aluno-eu.spec.ts`: os quatro casos novos, no lugar do caso `as linhas da conta não saem do lugar quando a turma chega…`, que só prendia a turma e soltava "Como estou indo" antes de medir.
- `e2e/minha-turma.spec.ts`, `e2e/tamanho-da-letra.spec.ts`: saem os dois casos que provavam o ajudante (substituídos pelo caso 4).
- `apps/web/src/areas/aluno/Eu.test.tsx`: a ordem nova e a linha de apoio.
- `docs/interface.md` (os três trechos do desenho) e `TODO.md` (os dois itens fecham). Nenhuma decisão nova: a D59 e a D72 já cobrem.
- Sem o atributo de "Eu terminou de carregar" que o `TODO.md` aventava: com as linhas paradas desde o primeiro quadro, ele seria estado de tela sem usuário.

Custo para o Joaquim saber: a 360 px, "Como estou indo" começa abaixo das quatro linhas (o título dele ainda está na primeira dobra de 360 × 640; as tarefas rolam). O `TODO.md` do 1366 × 768 sem folga não muda: a altura total é a mesma.

## Mutações

--faltando: 0 linhas (9 blocos, 0 motivos)

```mutacao
arquivo: apps/web/src/areas/aluno/Eu.tsx
teste: e2e/aluno-eu.spec.ts › com a turma, "Como estou indo" e a Conta da escola chegando por último, o `y` e a altura das quatro linhas são os mesmos
        {/* A ordem é a regra da tela: o que tem altura fixa vem antes do que depende de leitura, e nada que chega depois mexe nas linhas da conta. */}
-        <LinhasDaConta aoAbrirAjustes={() => definirAjustesAbertos(true)} />
-        <ContaDaEscola />
-        {avisoDaTurma()}
        <ComoEstouIndo />
+        <LinhasDaConta aoAbrirAjustes={() => definirAjustesAbertos(true)} />
+        <ContaDaEscola />
+        {avisoDaTurma()}
```

```mutacao
arquivo: apps/web/src/areas/aluno/Eu.tsx
teste: apps/web/src/areas/aluno/Eu.test.tsx › com um provedor liberado, a "Conta da escola" vem logo abaixo das linhas e antes de "Como estou indo"
        {/* A ordem é a regra da tela: o que tem altura fixa vem antes do que depende de leitura, e nada que chega depois mexe nas linhas da conta. */}
-        <LinhasDaConta aoAbrirAjustes={() => definirAjustesAbertos(true)} />
        <ContaDaEscola />
+        <LinhasDaConta aoAbrirAjustes={() => definirAjustesAbertos(true)} />
        {avisoDaTurma()}
```

```mutacao
arquivo: apps/web/src/areas/aluno/Eu.tsx
teste: apps/web/src/areas/aluno/Eu.test.tsx › o aluno sem turma no ano: o texto de hoje numa região de status, sem "Tentar de novo" nem erro de rede, e "Como estou indo" segue, vazio
        {/* A ordem é a regra da tela: o que tem altura fixa vem antes do que depende de leitura, e nada que chega depois mexe nas linhas da conta. */}
-        <LinhasDaConta aoAbrirAjustes={() => definirAjustesAbertos(true)} />
-        <ContaDaEscola />
        {avisoDaTurma()}
+        <LinhasDaConta aoAbrirAjustes={() => definirAjustesAbertos(true)} />
+        <ContaDaEscola />
        <ComoEstouIndo />
```

```mutacao
arquivo: apps/web/src/areas/aluno/Eu.tsx
teste: e2e/aluno-eu.spec.ts › com a turma, "Como estou indo" e a Conta da escola chegando por último, o `y` e a altura das quatro linhas são os mesmos
projeto: celular
-      <span role={minhaTurma.isPending ? 'status' : undefined} aria-hidden={minhaTurma.isError ? true : undefined} className="line-clamp-2 h-[2lh] lg:line-clamp-1 lg:h-[1lh]">
+      <span role={minhaTurma.isPending ? 'status' : undefined} aria-hidden={minhaTurma.isError ? true : undefined} className="max-md:min-h-[2lh]">
```

```mutacao
arquivo: apps/web/src/areas/aluno/Eu.tsx
teste: e2e/aluno-eu.spec.ts › com a leitura da turma e a de "Como estou indo" falhando, os dois "Tentar de novo" aparecem e as linhas ficam onde estavam
projeto: celular
-  function linhaDaTurma() {
+  function linhaDaTurma() {
+    if (minhaTurma.isError) return undefined
    const texto = minhaTurma.isPending ? 'Carregando a sua turma…' : minhaTurma.isError ? '' : `${minhaTurma.data.turma.nome} · ${nomeDaSerie(minhaTurma.data.serie)} · ${minhaTurma.data.escola.nome}`
```

```mutacao
arquivo: apps/web/src/areas/aluno/Eu.tsx
teste: apps/web/src/areas/aluno/Eu.test.tsx › com erro de rede na turma: o alerta com "Tentar de novo", e o "Sair" continua ao alcance
-      <span role={minhaTurma.isPending ? 'status' : undefined} aria-hidden={minhaTurma.isError ? true : undefined} className="line-clamp-2 h-[2lh] lg:line-clamp-1 lg:h-[1lh]">
+      <span role={minhaTurma.isPending ? 'status' : undefined} className="line-clamp-2 h-[2lh] lg:line-clamp-1 lg:h-[1lh]">
```

```mutacao
arquivo: e2e/support/casca.ts
teste: e2e/aluno-eu.spec.ts › com as três leituras presas e "Carregando…" na tela, o toque no "Sair" da linha leva a /entrar: sair nunca depende de leitura, D59
  const principal = page.getByRole('main')
-  await activate(principal.getByRole('button', { name: 'Sair' }), hasTouch)
+  await expect(principal.getByText(/^Carregando/)).toHaveCount(0, { timeout: SIGN_IN_TIMEOUT_MS })
+  await activate(principal.getByRole('button', { name: 'Sair' }), hasTouch)
```

```mutacao
arquivo: apps/web/src/areas/aluno/Eu.tsx
teste: apps/web/src/areas/aluno/Eu.test.tsx › carregando: o título, os dois rótulos do carregamento e as duas linhas, e nenhuma turma nem tarefa ainda
  function linhaDaTurma() {
-    const texto = minhaTurma.isPending ? 'Carregando a sua turma…' : minhaTurma.isError ? '' : `${minhaTurma.data.turma.nome} · ${nomeDaSerie(minhaTurma.data.serie)} · ${minhaTurma.data.escola.nome}`
+    const texto = minhaTurma.isError ? '' : minhaTurma.isPending ? '' : `${minhaTurma.data.turma.nome} · ${nomeDaSerie(minhaTurma.data.serie)} · ${minhaTurma.data.escola.nome}`
```

```mutacao
arquivo: apps/web/src/areas/aluno/Eu.tsx
teste: apps/web/src/areas/aluno/Eu.test.tsx › com erro de rede na turma: o alerta com "Tentar de novo", e o "Sair" continua ao alcance
  function linhaDaTurma() {
-    const texto = minhaTurma.isPending ? 'Carregando a sua turma…' : minhaTurma.isError ? '' : `${minhaTurma.data.turma.nome} · ${nomeDaSerie(minhaTurma.data.serie)} · ${minhaTurma.data.escola.nome}`
+    const texto = minhaTurma.isPending ? 'Carregando a sua turma…' : minhaTurma.isError ? 'Não deu' : `${minhaTurma.data.turma.nome} · ${nomeDaSerie(minhaTurma.data.serie)} · ${minhaTurma.data.escola.nome}`
```

## Recomendações sem aplicar

Da ordem de correção da 1ª rodada (`.processo/ordens/2026-12-16-linhas-da-conta-em-eu-descem-r1.md`); os seis itens baratos foram aplicados, e cada destino "`TODO.md`" está em "Da correção 2026-12-16-linhas-da-conta-em-eu-descem, fora dela".

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| frontend-reviewer (1ª) | Nome da escola cortado com reticências quando é muito longo ou a letra está ampliada; pôr o nome completo onde quebre linha | `TODO.md` (dono: Joaquim; momento: próxima tarefa que mexer em Eu). Muda a tela, não é barata |
| frontend-reviewer (1ª) | A 360 px "Como estou indo" começa abaixo da dobra; a validação mede se o aluno acha | Custo já registrado no documento ("Custo para o Joaquim saber") e em `docs/interface.md`; fica para a validação |
| conformidade-reviewer (1ª) | Quando o F9 trouxer "o que o Tutor lembra" para Eu (D66, regra 70, item 4d), conferir se o caminho de ver e contestar continua fácil de achar no celular | `TODO.md`, no item do F9 que toca Eu (a tarefa futura que mexe no arquivo) |
| conformidade-reviewer (1ª), revisor-geral (1ª) | O caso de unidade da altura só relê nomes de classe; o revisor-geral quer reduzi-lo a "o texto inteiro fica no DOM" | Recusada, com o motivo do test-engineer (1ª): "Na largura `lg`, só a classe protege o `lg:h-[1lh]` … quem pega é o caso de unidade que lê `className`". Tirar a leitura de classe desprotege o `lg:`. Fica como está |
| revisor-geral (1ª) | Seletor `closest('header')?.querySelector('p > span')` em `Eu.test.tsx` (linhas 186 e 199) depende de como `Page` monta a descrição; usar `data-testid` ou papel | `TODO.md`: trocar o seletor pede atributo ou papel no DOM de produção, e muda `Eu.tsx` e a `Page`, não é barata |
| test-engineer (1ª) | Sem e2e entre 768 e 1023 px (a linha de apoio reserva duas linhas); um caso a 800 px ou uma mutação só da parte `lg:` | `TODO.md` (dono: Joaquim; momento: próxima tarefa que mexer em Eu): é caso de e2e novo, não é barata |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-12-16 23:54:22 | 2026-12-16 23:54:46 | `frontend-reviewer` | 1 | APROVADO | a8b4f89d636ab8d4d |
| 2026-12-16 23:54:32 | 2026-12-16 23:54:48 | `tenancy-guardian` | 1 | APROVADO | a1af602664c1ae08a |
| 2026-12-16 23:54:41 | 2026-12-16 23:54:58 | `infra-guardian` | 1 | APROVADO | aa6a6b7822d8a2143 |
| 2026-12-16 23:54:35 | 2026-12-16 23:55:03 | `privacy-guardian` | 1 | APROVADO | ab8b2b66e3ed4f29b |
| 2026-12-16 23:54:38 | 2026-12-16 23:55:06 | `conformidade-reviewer` | 1 | APROVADO | ac91c68d364031eed |
| 2026-12-16 23:54:28 | 2026-12-16 23:55:23 | `revisor-geral` | 1 | APROVADO | ab5732f8a4b8ead83 |
| 2026-12-16 23:54:25 | 2026-12-16 23:55:59 | `test-engineer` | 1 | APROVADO | a8aa93fc4d07e54a0 |
| 2026-12-17 00:42:57 | 2026-12-17 00:43:17 | `revisor-geral` | 2 | APROVADO | af0fe527ce229f6a8 |
| 2026-12-17 00:42:49 | 2026-12-17 00:43:43 | `test-engineer` | 2 | APROVADO | a78fd4ac786d089af |
