# Correção — no celular, a turma que chega sobe as linhas de Eu, e o toque em "Privacidade" abre "Ajustes"

**Origem:** esteira run 49185124239 em `bfa67bd`: job e2e 10/13, `[celular] e2e/meus-dados.spec.ts:204` (ficou em `/aluno/eu`, `toHaveURL` da linha 103, 20 s).
**Subagentes obrigatórios:** `privacy-guardian`, `frontend-reviewer`, `infra-guardian`, `test-engineer`, `revisor-geral`, `tenancy-guardian`, `conformidade-reviewer`
<!-- Os três guardiões vieram no PEDIDO do Orquestrador; `test-engineer` é de toda correção; `revisor-geral`, porque são mais de 5 arquivos; os dois últimos, porque o comando `revisores` do portão os exige pelo caminho. -->

## Sintoma

O `tap()` em "Privacidade" termina, e a página continua em `/aluno/eu`. No traço (`traco-do-e2e-10`), a foto da página na falha tem o diálogo **"Ajustes" aberto**: o toque caiu na linha de baixo.

## Fora desta correção

Nada: a árvore estava limpa (o pedido diz "Arquivos da tarefa em curso: nenhum").

## Causa

**A tela.** Em Eu do aluno (`apps/web/src/areas/aluno/Eu.tsx`), o "Carregando a sua turma…" era um cartão no miolo, **acima** de "Como estou indo" e das linhas da conta, e a turma, quando chegava,
ia para a linha de apoio do título. O cartão sumia e tudo abaixo subia: 62 px a 360 px e 72 px no computador (medido pelo teste novo). Cada linha da conta tem 66 px.

No traço da esteira: o `tap()` calculou o ponto em `(180, 414)`, com "Privacidade" de 382 a 446; a resposta de `/v1/minha-turma` chegou entre o ponto e o toque; o ponto passou a ser da linha
"Ajustes", que abriu o diálogo. O Playwright não repete o toque, e a falha só aparece no `toHaveURL`. É defeito da tela, não do teste: o aluno no celular, numa rede lenta, perde o toque do mesmo
jeito, e uma linha abaixo, em "Rever a introdução", o vizinho é o "Sair". Vem da tela do aluno (telas-do-aluno-e-primeiro-acesso, 2.0, quando a turma foi para a linha de apoio), e não da tarefa em curso.

## Teste que reproduz

`e2e/aluno-eu.spec.ts › as linhas da conta não saem do lugar quando a turma chega: o toque que já saiu em "Privacidade" não cai em "Ajustes"`: segura a resposta de `/v1/minha-turma`, espera
"Como estou indo" responder, mede o `y` de "Privacidade", solta a resposta e exige o mesmo `y`.

- Vermelho (`node tools/ci/e2e.ts --manter-ambiente e2e/aluno-eu.spec.ts`, sem a correção): 2 falhas, 12 passaram. `[chromebook]` `Expected: 310`, `Received: 238`; `[celular]` `Expected: 382`, `Received: 320`.
- Verde com a correção (o mesmo comando, mais `meus-dados`, `minha-turma` e `tamanho-da-letra`): 82 passaram, nos dois projetos.
- Estabilidade: o caso que caiu (`[celular] meus-dados`, "a coordenação registra o acesso…") sozinho, `--repeat-each 10`: 10 de 10; `aluno-eu` e `meus-dados` com `--repeat-each 3 --workers 2`: 138 de 138.

## Correção

- `apps/web/src/areas/aluno/Eu.tsx`: o carregando da turma vai para a **linha de apoio do título**, onde a turma aparece, com `role="status"`; abaixo de 768 px a linha ocupa desde o começo as duas que a
  turma costuma tomar (`max-md:min-h-[2lh]`). O miolo não ganha nem perde bloco quando a turma chega. O erro e o "sem turma" continuam no miolo, e a ordem da tela é a mesma.
- `apps/web/src/components/ui/Page.tsx`: `descricao` passa de `string` a `ReactNode`, para a linha levar o `role` e a altura. Ganha a linha no catálogo (`docs/interface.md` 10.2).
- `e2e/meus-dados.spec.ts`: os dois toques em "Privacidade" passam por `tocarEmPrivacidade`, que espera a tela de Eu assentar, como o `sairPelaLinha` de `tamanho-da-letra.spec.ts` já faz. É para o
  que sobra da mesma família e está em "Fica de fora": "Como estou indo" ainda **desce** as linhas quando chega.
- `apps/web/src/areas/aluno/Eu.test.tsx`: a região de status não fica na linha depois que a turma chega.
- `docs/interface.md` e a `techspec.md` das telas do aluno dizem onde o carregando fica.

Mesmo padrão, conferido: os specs que tocam numa linha de Eu logo depois de navegar são `meus-dados`, `minha-turma`, `tamanho-da-letra`, `aluno-eu` e `aluno-introducao` (237). O salto que derrubou
este caso é o da turma, e a tela corrigida o tira de todos. Nas outras telas do aluno o carregando não sobe para o cabeçalho.

**Fica de fora:** o que chega mais alto que o carregando ainda desce as linhas ("Como estou indo", "Conta da escola" e o erro da turma), e a linha de apoio com mais de duas linhas a 360 px (nome de
escola longo), ou mais de uma num tablet, as desce cerca de 20 px. Resolver pede mudar a ordem da tela, que contraria a `docs/interface.md`: decisão do Joaquim, no `TODO.md`.

### Depois da rodada 1 (ordem `.processo/ordens/2026-12-13-meus-dados-celular-fica-no-eu-r1.md`)

- **RF20 com a "Conta da escola" (item 1, defeito anterior a este diff, da tarefa 15.0 de acesso-e-convites):** `ContaDaEscola.tsx` põe o cartão em duas colunas a partir de 1024 px (título e frase à esquerda, botão
  à direita, 10 px de respiro em cima e embaixo): de 166 px para cerca de 70. O desenho do `docs/interface.md` é o mesmo (cartão, título, frase e botão). Com dois provedores os botões ficam na coluna da direita; a largura deles depende da fonte, e nenhum caso mede esse desenho.
  - Vermelho antes: com o provedor e as descrições inteiras da BNCC (EM13CNT103 e 105, as da vitrine), `scrollHeight` 848 > 768. Verde depois, nesta máquina, e a vitrine passa a dizer "Nenhuma tela rola a 1366 × 768".
  - O caso que ficou no e2e usa descrições curtas: com as longas a folga é de poucos pixels, e a fonte do sistema da esteira quebraria o caso sozinha. Ele exige o botão ao lado da frase, o cartão com até
    100 px e a página dentro de 768. O caso "com a seção e duas tarefas corrigidas" de `conta-da-escola-no-eu.spec.ts` (provedor e uma habilidade por tarefa) já existia, e a ordem não o contava.
    O limite com descrição longa vai ao `TODO.md`.
- Comentário de `descricao` em `Page.tsx` reescrito (item 2); limites registrados aqui, no `TODO.md` e no `docs/interface.md` (itens 3 e 4).
- `Eu.test.tsx`: no erro, o cabeçalho sem linha de apoio (item 5); o carregando dentro do `header` e fora da região "Eu" (item 6).

### Depois da rodada 2 (ordem `…-r2.md` e o diagnóstico do Arquiteto)

- **Causa:** a grade do cartão dava lugar explícito só ao bloco dos botões, que é condicional. No "Conta da escola ligada" ele não existe, e o posicionamento automático punha a frase na coluna 2, ao lado do título.
  O único caso que media o desenho montava o estado sem resultado. É regressão da resposta à rodada 1, e não defeito anterior.
- **Correção:** título, frase e aviso num `div` só, primeiro filho da grade, e os botões sem classe de posição. Sai o `row-span-3`, que com dois provedores afastava o título da frase.
- **Prova:** o caso "a volta do provedor" de `conta-da-escola-no-eu.spec.ts` mede, na janela larga, título, frase e aviso empilhados na mesma coluna.
- O comentário do componente deixa de afirmar o que acontece com dois provedores, que nenhum caso prova. `Eu.test.tsx` afirma que o cabeçalho existe antes de afirmar que não tem linha de apoio.
  `docs/interface.md` diz onde fica o aviso.

### Depois da rodada 3 (o "Correção exigida" do `frontend-reviewer`, 3ª, destravado pelo Joaquim)

- **Causa:** ligada a conta, o cartão mostrava o convite para ligar e o aviso de que ligou, um embaixo do outro: cerca de 92 px, contra 72 no normal, e Eu media 788 px a 1366 × 768 com as descrições longas da vitrine (RF20).
- **Correção:** com `resultado === 'ligada'`, a frase "Ligue a conta da escola…" não é mostrada, em nenhuma largura, e o aviso toma o lugar dela. Comentário do componente e `docs/interface.md` dizem o mesmo.
- **Prova:** o caso "a volta do provedor" exige a frase fora da tela e, na janela larga, o aviso embaixo do título e o cartão com até 80 px; `ContaDaEscola.test.tsx` exige a frase ausente. A vitrine com `?ligacao=ligada` passa a
  dizer "Nenhuma tela rola a 1366 × 768". Com `?ligacao=conflito` segue em 784 px: a recomendação de estender aos outros avisos não era exigência, e está no `TODO.md`.

### Depois da rodada 4 (ordem `…-r4.md`)

- **Causa:** o mesmo da rodada 3 nas outras três voltas: o convite junto do aviso punha o cartão acima de 80 px, e Eu media 784 px (`conflito` e `provedor`) e 804 px (`recusada`, com o aviso em duas linhas) a 1366 × 768.
- **Correção:** o convite só aparece sem resultado; a `recusada` passa a oferecer "Tentar de novo" (com os dois provedores, "Tentar de novo com a conta …"), como o `provedor`, e a mensagem cabe em uma linha.
- **Prova:** `ContaDaEscola.test.tsx` exige o convite ausente nas três voltas e o rótulo novo na `recusada`; `conta-da-escola-no-eu.spec.ts` exige, nas três, o convite fora da tela e, na janela larga, o cartão com até 80 px.

### Depois da rodada 5 (ordem `…-r5.md`)

- `tasks/prd-acesso-e-convites/cenarios.md`, linha "Conta da escola em Eu": o "Tentar de novo" vale também na conta que não é da escola, como a tela faz desde a rodada 4.
- `ContaDaEscola.test.tsx`: o caso dos dois provedores passa a rodar também na volta `recusada`.
- `TODO.md`: os limites que a ordem mandou registrar (dois provedores sem medida, `recusada` por sessão que acabou, limite de pedidos no início da ligação).

## Mutações

--faltando: 0 linhas (16 blocos, 1 motivos)

```mutacao
arquivo: apps/web/src/areas/aluno/Eu.tsx
teste: e2e/aluno-eu.spec.ts › as linhas da conta não saem do lugar quando a turma chega: o toque que já saiu em "Privacidade" não cai em "Ajustes"
projeto: celular
falha: .toBe(antes.y)
-      <span role={minhaTurma.isPending ? 'status' : undefined} className="block max-md:min-h-[2lh]">
+      <span role={minhaTurma.isPending ? 'status' : undefined} className="block">
```

```mutacao
arquivo: apps/web/src/areas/aluno/Eu.tsx
teste: e2e/aluno-eu.spec.ts › as linhas da conta não saem do lugar quando a turma chega: o toque que já saiu em "Privacidade" não cai em "Ajustes"
falha: .toBe(antes.y)
-    if (!minhaTurma.isError) return null
+    if (minhaTurma.isPending) return <p className="p-4">Aguarde</p>
+    if (!minhaTurma.isError) return null
```

```mutacao
arquivo: apps/web/src/areas/aluno/Eu.tsx
teste: apps/web/src/areas/aluno/Eu.test.tsx › com dado: a turma, a série por extenso e a escola na linha de apoio do título
falha: name: 'Tentar de novo' })).toBeNull()
-    if (!minhaTurma.isError) return null
+    if (minhaTurma.isPending) return null
```

```mutacao
arquivo: apps/web/src/areas/aluno/Eu.tsx
teste: apps/web/src/areas/aluno/Eu.test.tsx › com erro de rede na turma
-    if (minhaTurma.error instanceof ApiError && minhaTurma.error.codigo === ErrorCode.NAO_ENCONTRADO)
+    if (minhaTurma.error instanceof ApiError)
```

```mutacao
arquivo: apps/web/src/areas/aluno/Eu.tsx
teste: apps/web/src/areas/aluno/Eu.test.tsx › com erro de rede na turma
falha: querySelector('p')).toBeNull()
-    if (minhaTurma.isError) return undefined
+    if (minhaTurma.isError) return <span>erro</span>
```

```mutacao
arquivo: apps/web/src/areas/aluno/ContaDaEscola.tsx
teste: e2e/aluno-eu.spec.ts › com a "Conta da escola", o cartão dela fica deitado na janela larga
falha: toBeGreaterThan(frase.x + frase.width - 1)
-    <section aria-labelledby="titulo-conta-da-escola" className="flex min-w-0 flex-col gap-3 rounded-cartao border-2 border-borda bg-superficie p-4 lg:grid lg:grid-cols-[minmax(18rem,1fr)_auto] lg:items-center lg:gap-x-4 lg:gap-y-0 lg:py-2.5">
+    <section aria-labelledby="titulo-conta-da-escola" className="flex min-w-0 flex-col gap-3 rounded-cartao border-2 border-borda bg-superficie p-4 lg:py-2.5">
```

```mutacao
arquivo: apps/web/src/areas/aluno/ContaDaEscola.tsx
teste: e2e/conta-da-escola-no-eu.spec.ts › a volta do provedor
falha: o aviso abaixo do título, e não ao lado
-      <div className="flex min-w-0 flex-col gap-3 lg:gap-0">
         <h2 id="titulo-conta-da-escola" className="font-medium">
           Conta da escola
         </h2>
         {resultado === undefined && <p className="t-apoio text-apoio">Ligue a conta da escola e entre por ela, sem digitar a matrícula.</p>}
         {resultado !== undefined && (
           <p role={resultado === 'ligada' ? 'status' : 'alert'} className={resultado === 'ligada' ? 'font-medium' : 't-apoio text-erro'}>
             {mensagemDaLigacao(resultado)}
           </p>
         )}
-      </div>
```

```mutacao
arquivo: apps/web/src/areas/aluno/Eu.tsx
teste: apps/web/src/areas/aluno/Eu.test.tsx › com dado: a turma, a série por extenso e a escola na linha de apoio do título
falha: closest('[role="status"]')).toBeNull()
-      <span role={minhaTurma.isPending ? 'status' : undefined} className="block max-md:min-h-[2lh]">
+      <span role="status" className="block max-md:min-h-[2lh]">
```

```mutacao
arquivo: apps/web/src/areas/aluno/Eu.tsx
teste: apps/web/src/areas/aluno/Eu.test.tsx › carregando: o título, os dois rótulos do carregamento
-        {minhaTurma.isPending ? 'Carregando a sua turma…' : `${minhaTurma.data.turma.nome} · ${nomeDaSerie(minhaTurma.data.serie)} · ${minhaTurma.data.escola.nome}`}
+        {minhaTurma.data === undefined ? '' : `${minhaTurma.data.turma.nome} · ${nomeDaSerie(minhaTurma.data.serie)} · ${minhaTurma.data.escola.nome}`}
```

```mutacao
arquivo: apps/web/src/areas/aluno/ContaDaEscola.tsx
teste: apps/web/src/areas/aluno/ContaDaEscola.test.tsx › com um provedor: o título, o botão
falha: queryByRole('alert')).toBeNull()
-        {resultado !== undefined && (
+        {(
```

```mutacao
arquivo: apps/web/src/areas/aluno/ContaDaEscola.tsx
teste: apps/web/src/areas/aluno/ContaDaEscola.test.tsx › `ligada`: "Conta da escola ligada" num status
-        {resultado !== undefined && (
-          <p role={resultado === 'ligada' ? 'status' : 'alert'} className={resultado === 'ligada' ? 'font-medium' : 't-apoio text-erro'}>
-            {mensagemDaLigacao(resultado)}
-          </p>
-        )}
+        {resultado !== undefined && null}
```

```mutacao
arquivo: apps/web/src/areas/aluno/ContaDaEscola.tsx
teste: e2e/conta-da-escola-no-eu.spec.ts › a volta do provedor
falha: getByText('Ligue a conta da escola')).toHaveCount(0)
-        {resultado === undefined && <p className="t-apoio text-apoio">Ligue a conta da escola e entre por ela, sem digitar a matrícula.</p>}
+        <p className="t-apoio text-apoio">Ligue a conta da escola e entre por ela, sem digitar a matrícula.</p>
```

```mutacao
arquivo: apps/web/src/areas/aluno/ContaDaEscola.tsx
teste: apps/web/src/areas/aluno/ContaDaEscola.test.tsx › com um provedor: o título, o botão
falha: getByText('Ligue a conta da escola'
-        {resultado === undefined && <p className="t-apoio text-apoio">Ligue a conta da escola e entre por ela, sem digitar a matrícula.</p>}
+        {resultado === undefined && null}
```

```mutacao
arquivo: apps/web/src/areas/aluno/ContaDaEscola.tsx
teste: apps/web/src/areas/aluno/ContaDaEscola.test.tsx › `conflito`: o aviso num alerta que diz o próximo passo
falha: queryByText('Ligue a conta da escola'
-        {resultado === undefined && <p className="t-apoio text-apoio">Ligue a conta da escola e entre por ela, sem digitar a matrícula.</p>}
+        {resultado !== 'ligada' && <p className="t-apoio text-apoio">Ligue a conta da escola e entre por ela, sem digitar a matrícula.</p>}
```

```mutacao
arquivo: apps/web/src/areas/aluno/ContaDaEscola.tsx
teste: apps/web/src/areas/aluno/ContaDaEscola.test.tsx › `recusada`: o aviso num alerta que diz o próximo passo
falha: name: rotulo })).toBeTruthy()
-    const deNovo = resultado === 'provedor' || resultado === 'recusada'
+    const deNovo = resultado === 'provedor'
```

```mutacao
arquivo: apps/web/src/areas/aluno/ContaDaEscola.tsx
teste: apps/web/src/areas/aluno/ContaDaEscola.test.tsx › `provedor`: o aviso da queda do provedor e o botão vira
falha: name: 'Tentar de novo' })).toBeTruthy()
-    const deNovo = resultado === 'provedor' || resultado === 'recusada'
+    const deNovo = resultado === 'recusada'
```

- `minhaTurma.error instanceof ApiError`: é o estreitamento de tipo que já existia (a linha só mudou de indentação); tirá-lo não muda o que a tela faz, e quem o cobra é o `tsc`.

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| infra-guardian 1ª; test-engineer 1ª | Um atributo no DOM que diga que Eu terminou de carregar, para `tocarEmPrivacidade` não depender do texto "Carregando" | `TODO.md`, no item novo desta correção: muda o contrato da tela (junta o estado de três leituras). Momento: a próxima tarefa que mexer em Eu |
| infra-guardian 1ª | Quando o item das linhas que descem for resolvido, o caso de rede lenta entra no teste de carga da tela do aluno | `TODO.md`, no mesmo item |
| conformidade-reviewer 1ª | Incluir o "Sair" no teste de posição estável quando a ordem da tela for decidida | `TODO.md`, no mesmo item |
| conformidade-reviewer 1ª | A linha "Sair" do miolo aparece parcialmente coberta pela barra de baixo no primeiro quadro, a 360 px; deixada para o `frontend-reviewer` decidir se o miolo precisa de folga | Recusada: o `frontend-reviewer` (1ª) leu as quatro fotos e deu o celular como ok; o próprio `conformidade-reviewer` diz que a linha se alcança rolando e que o "SAIR" do topo está visível |
| frontend-reviewer 2ª | Não mostrar "Ligue a conta da escola…" depois de ligada | Tinha ido ao `TODO.md`; aplicada depois, na rodada 3, que passou a exigi-la |
| frontend-reviewer 2ª | Com `?ligacao=conflito` e descrições longas a página mede 784 px: a mensagem poderia ocupar o lugar da frase a partir de 1024 px | Tinha ido ao `TODO.md`; aplicada depois, na rodada 4, em toda largura |
| test-engineer 2ª | Mutação que leve o carregando para o miolo, citando o caso de unidade | Recusada: o próprio revisor diz que o RF17 não exige mais, e a mutação 2 já prova a regressão pelo e2e |
| test-engineer 2ª | A folga de poucos pixels com descrições longas, tratada junto do item das linhas que descem | Já está no `TODO.md`, nos dois itens desta correção |
| test-engineer 2ª | No celular, `botao.y > frase.y` passaria antes do diff | Recusada: o próprio revisor a dá como aceitável, e quem prova a correção é o ramo do computador |
| infra-guardian 2ª | Os dois pontos adiados (linhas que descem; folga com descrição longa) | Já estão no `TODO.md`, com dono e momento |
| conformidade-reviewer 2ª | Se a tela um dia mostrar devolutiva do Tutor ou do Assistente, o selo de IA vem junto | Sem ação: o próprio revisor diz "nada a corrigir agora", e a D58 já cobra o selo |
| `revisor-geral` 4ª | `TODO.md`: trazer as três medidas (784, 804 e 784 px) dos avisos que rolam | Absorvida pelo item 1 da ordem da rodada 4: os três estados deixaram de rolar |
| `test-engineer` 4ª (1) | `ContaDaEscola.test.tsx`: afirmar que a frase continua visível em `conflito`, `recusada` e `provedor` | Recusada: a ordem exigiu o contrário (convite ausente nos três); o próprio revisor previu que a asserção mudaria de sentido |
| `test-engineer` 4ª (2) | O limite de 80 px está a uns 10 px da altura medida e depende da fonte | Sem mudança: é aviso para quando o caso cair na esteira; fica registrado em `achados/` |
| `revisor-geral` 5ª | O título do caso e2e não diz que no projeto `celular` os 80 px não são medidos | Recusada: o título já diz "o cartão não cresce na janela larga" |
| `test-engineer` 5ª (2) | Um bloco de mutação para o limite de 80 px das três voltas | `TODO.md`, na entrada de Eu em 1366 × 768: a cláusula já está provada por unidade |
| `test-engineer` 5ª (3) | O e2e não confere o rótulo "Tentar de novo" na `recusada` | `TODO.md`, na mesma entrada: o rótulo está provado por unidade |
| `frontend-reviewer` 5ª | Com os dois provedores o cartão iria a uns 120 px e Eu rolaria (cálculo, sem medida; vale também sem resultado) | `TODO.md`, na mesma entrada; medir na próxima tarefa que mexer em Eu |
| `infra-guardian` 5ª | Confirmar que o início da ligação segue limitado por usuário e por escola | `TODO.md`; momento: a próxima tarefa que mexer no ponto de entrada da ligação |
| `revisor-geral` 6ª | `tasks/prd-acesso-e-convites/15_task.md:70`: acrescentar a `recusada` na linha que cita o caso dos dois provedores | Recusada: o caso citado segue existindo com o mesmo nome, e o documento é o registro do que a tarefa 15.0 provou |
| `test-engineer` 6ª | Mutação do limite de 80 px e rótulo da `recusada` no e2e; mensagem própria para a sessão que acabou; teste do limite de pedidos no início da ligação | Já no `TODO.md`, pelas entradas da rodada 5 |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-12-14 00:14:59 | 2026-12-14 00:15:12 | `infra-guardian` | 1 | APROVADO | a392e10359dc05f31 |
| 2026-12-14 00:14:54 | 2026-12-14 00:15:13 | `privacy-guardian` | 1 | APROVADO | a563181b82760aa27 |
| 2026-12-14 00:15:07 | 2026-12-14 00:15:16 | `tenancy-guardian` | 1 | APROVADO | ac17d34b0eda3350f |
| 2026-12-14 00:15:10 | 2026-12-14 00:15:32 | `conformidade-reviewer` | 1 | APROVADO | a71eed547d1ad8d6a |
| 2026-12-14 00:15:05 | 2026-12-14 00:15:35 | `revisor-geral` | 1 | APROVADO | a699d43dc00cdfc54 |
| 2026-12-14 00:14:56 | 2026-12-14 00:16:16 | `frontend-reviewer` | 1 | AJUSTES NECESSÁRIOS | a95d38ecafb9da8bd |
| 2026-12-14 00:15:02 | 2026-12-14 00:16:24 | `test-engineer` | 1 | APROVADO | a9b0ebba546abbb9a |
| 2026-12-14 00:47:48 | 2026-12-14 00:48:07 | `privacy-guardian` | 2 | APROVADO | a0782fec412fe1326 |
| 2026-12-14 00:47:59 | 2026-12-14 00:48:10 | `infra-guardian` | 2 | APROVADO | ae8c3668c3adbc1c9 |
| 2026-12-14 00:48:10 | 2026-12-14 00:48:20 | `tenancy-guardian` | 2 | APROVADO | aaa82dfd8cecf5213 |
| 2026-12-14 00:48:13 | 2026-12-14 00:48:35 | `conformidade-reviewer` | 2 | APROVADO | a7b429fdf90e7b4e6 |
| 2026-12-14 00:48:02 | 2026-12-14 00:48:51 | `test-engineer` | 2 | APROVADO | a186d46a93cebe30a |
| 2026-12-14 00:48:06 | 2026-12-14 00:48:52 | `revisor-geral` | 2 | REPROVADO | ab277c268783c2247 |
| 2026-12-14 00:47:55 | 2026-12-14 00:49:11 | `frontend-reviewer` | 2 | AJUSTES NECESSÁRIOS | a2784aaed8ee61728 |
| 2026-12-14 01:40:14 | 2026-12-14 01:40:21 | `infra-guardian` | 3 | APROVADO | a32dec5e631184f21 |
| 2026-12-14 01:40:03 | 2026-12-14 01:40:25 | `privacy-guardian` | 3 | APROVADO | a43912e090800088b |
| 2026-12-14 01:40:32 | 2026-12-14 01:40:38 | `tenancy-guardian` | 3 | APROVADO | a2a4339688e3ae70f |
| 2026-12-14 01:40:36 | 2026-12-14 01:40:57 | `conformidade-reviewer` | 3 | APROVADO | afda7f7b9d68e1fd1 |
| 2026-12-14 01:40:27 | 2026-12-14 01:40:58 | `revisor-geral` | 3 | APROVADO | a4cec35d538d69d5b |
| 2026-12-14 01:40:19 | 2026-12-14 01:40:59 | `test-engineer` | 3 | APROVADO | a4748dd13f8b5036b |
| 2026-12-14 01:40:10 | 2026-12-14 01:41:04 | `frontend-reviewer` | 3 | AJUSTES NECESSÁRIOS | a0d86ca2bc3d54698 |
| 2026-12-14 08:59:00 | 2026-12-14 08:59:16 | `privacy-guardian` | 4 | APROVADO | aa77c525c40c0e693 |
| 2026-12-14 08:59:17 | 2026-12-14 08:59:26 | `infra-guardian` | 4 | APROVADO | a44d2febe78ce0dd4 |
| 2026-12-14 08:59:37 | 2026-12-14 08:59:47 | `tenancy-guardian` | 4 | APROVADO | ab59c10d37e4f60a4 |
| 2026-12-14 08:59:30 | 2026-12-14 08:59:54 | `revisor-geral` | 4 | APROVADO | a28e74bb9632322a6 |
| 2026-12-14 08:59:23 | 2026-12-14 08:59:58 | `test-engineer` | 4 | APROVADO | aa4cc5c00e43dc140 |
| 2026-12-14 08:59:43 | 2026-12-14 09:00:04 | `conformidade-reviewer` | 4 | APROVADO | a52e2eca5557824f0 |
| 2026-12-14 08:59:10 | 2026-12-14 09:00:28 | `frontend-reviewer` | 4 | AJUSTES NECESSÁRIOS | a0749968cb0e61e08 |
| 2026-12-14 09:34:40 | 2026-12-14 09:34:59 | `privacy-guardian` | 5 | APROVADO | a8dffdc9c91143419 |
| 2026-12-14 09:34:57 | 2026-12-14 09:35:05 | `infra-guardian` | 5 | APROVADO | abdd1b124f5098452 |
| 2026-12-14 09:35:16 | 2026-12-14 09:35:25 | `tenancy-guardian` | 5 | APROVADO | a475b834f65b14878 |
| 2026-12-14 09:34:51 | 2026-12-14 09:35:41 | `frontend-reviewer` | 5 | APROVADO | a39829b1f477136bb |
| 2026-12-14 09:35:22 | 2026-12-14 09:35:43 | `conformidade-reviewer` | 5 | APROVADO | ad189835bfbefa7c7 |
| 2026-12-14 09:35:03 | 2026-12-14 09:35:44 | `test-engineer` | 5 | APROVADO | a17ea094d6a7c4ba3 |
| 2026-12-14 09:35:09 | 2026-12-14 09:35:59 | `revisor-geral` | 5 | REPROVADO | a3195c32d6c371758 |
| 2026-12-14 10:09:04 | 2026-12-14 10:09:24 | `test-engineer` | 6 | APROVADO | a7c1e31951a875526 |
| 2026-12-14 10:09:13 | 2026-12-14 10:09:30 | `revisor-geral` | 6 | APROVADO | acfc90f8464090c0b |
