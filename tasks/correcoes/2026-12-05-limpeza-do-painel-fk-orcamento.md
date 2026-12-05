# Correção — a limpeza do painel do e2e quebra na FK do orçamento de IA quando a medida do worker grava no meio dela

**Origem:** esteira run 47497247386 (e2e 10/12, `spec/atencao-na-turma` em `4006f70f`), depois da tarefa 7.0 desta spec
**Subagentes obrigatórios:** `test-engineer`, `infra-guardian`, `tenancy-guardian`, `revisor-geral`, `privacy-guardian`, `conformidade-reviewer`
<!-- Os três primeiros vieram no PEDIDO do Orquestrador; os outros três, `portao-local.ts revisores` apontou pelo caminho dos arquivos. -->

## Sintoma
`e2e/operacao-escolas.spec.ts:595` (celular, "recomeço: reabrir o diálogo sorteia outro id…") cai na limpeza (`afterEach` →
`removerPainel`, `e2e/support/painel.ts:244`):
`update or delete on table "escola" violates foreign key constraint "orcamento_ia_do_mes_escola_id_escola_id_fk" on table "orcamento_ia_do_mes"`.
A limpeza já chama `apagarDadosDasEscolas`, que apaga essa tabela.

## Fora desta correção
nada: o pedido veio sem arquivos da tarefa em curso.

## Causa
Corrida entre a limpeza e a medida do orçamento de IA. A `OrcamentoGauge` (`apps/worker/src/orcamento-gauge.ts`, no worker-lote do
ambiente de teste) lista **todas** as escolas ao subir e a cada 5 min, e regrava o `orcamento_ia_do_mes` de cada uma
(`regravarRetrato`, o único `insert` da tabela no produto). A limpeza rodava em autocommit: apagava o `orcamento_ia_do_mes`, depois as
outras tabelas com FK para a escola, as contas e só então a escola. A medida que chega a uma escola semeada nesse intervalo grava a linha
de novo, e o `delete from escola` cai na FK. Na execução 47497247386 o worker-lote subiu às 08:09:21 UTC e o erro foi às 08:24:42, perto
dos 15 min, o que bate com uma volta da medida (o log do worker não registra a volta: é dedução pelo relógio).

Não é da tarefa 7.0 nem de outra desta spec. A medida é da camada-ia (tarefa 4.0), e a corrida ficou aberta na correção
`2026-11-21-limpeza-do-e2e-com-orcamento-do-mes`, cuja tabela "Recomendações sem aplicar" a registrou: "Só vira trabalho se a falha
intermitente na FK voltar". Voltou.

## Teste que reproduz
`tools/ci/painel-do-e2e.int.test.ts`, dois casos novos, um por removedor:

- `removerPainel não cai na FK quando a medida do orçamento grava numa escola semeada no meio da limpeza…`
- `removerEscolaSemConvite não cai na FK quando a medida do orçamento grava na escola no meio da limpeza`

A janela da corrida é forçada, sem relógio: uma conexão segura (`for update`) uma linha que a limpeza só apaga depois do orçamento (uma
conta do painel; na escola sem convite, um usuário que o caso cria), o teste espera a limpeza parar nela (`pg_blocking_pids`), manda de
outra conexão o `insert … on conflict do update` do retrato, espera esse `insert` terminar ou parar na trava, e solta. Cada caso exige
que a limpeza termine, que o `insert` de fora falhe com `23503` (a escola já não existe) e que nada da escola sobre.

A escola medida está **sem retrato** quando a limpeza começa (o caso confere antes). Na primeira versão do teste ela já tinha um, e as
mutações da força e da posição da trava ficaram verdes no portão: o `on conflict` do `insert` de fora esperava pela própria linha que a
transação apagou, sem trava nenhuma na escola. Com a linha lá, basta a transação; sem ela (escola recém-semeada, que a medida vê pela
primeira vez, e qualquer tabela filha sem linha a disputar), só a trava segura.

**Vermelho antes** (limpeza do HEAD): os dois casos caem com a mensagem da esteira,
`update or delete on table "escola" violates foreign key constraint "orcamento_ia_do_mes_escola_id_escola_id_fk"`, e o `insert` de fora
`gravou`. **Verde depois:** 5 de 5 no arquivo (com o caso que a ordem da 1ª rodada trouxe), e o arquivo rodado sozinho dez vezes
seguidas: 10 de 10 com 5 de 5.

No e2e, os dois specs que usam a limpeza (`operacao-escolas` e `operacao-uso`): 54 de 54 verdes. O caso que caiu na esteira
(`operacao-escolas.spec.ts:595`, celular), sozinho, `--repeat-each 10 --workers 1`: 10 de 10.

Um terceiro caso, `removerPainel que falha no fim devolve o erro e desfaz tudo…`, entrou com a ordem da 1ª rodada, junto do `catch`
da transação: o `delete from rede` recebe um id que o Postgres recusa (`22P02`), e o caso exige o erro de volta, as 30 escolas e o
retrato do orçamento ainda lá; depois apaga o painel de verdade.

## Correção
Só `e2e/support/painel.ts` e o teste; o produto não muda (a medida está certa em gravar o retrato de toda escola que existe).
`removerComAsEscolasTravadas`, nova, abre uma transação, trava as linhas das escolas a remover (`select … for update`) **antes** de
apagar qualquer coisa, roda `apagarDadosDasEscolas` e o resto, e confirma. A conferência da FK de um `insert` numa tabela filha pede a
linha da escola (`for key share`), que conflita com o `for update`: quem chega no meio espera o fim da limpeza e falha por a escola não
existir; quem já estava gravando termina antes de a trava sair, e a linha é apagada junto. Se algo falhar, ela faz `rollback` e devolve
o erro. `removerPainel` e `removerEscolaSemConvite` passam por ela. Na medida, a escola que falha fica sem série naquela volta e gera o aviso com intervalo (`escola-gauge.ts`).

Não escolhida: repetir a limpeza ao pegar o erro da FK. Estreita a janela sem fechá-la, e esconderia FK que a limpeza não sabe apagar.

Limite: um trabalho do worker que, numa transação, segure uma linha filha da escola semeada e depois insira outra filha dela fecharia um
ciclo com a limpeza, e o Postgres abortaria um dos dois (`40P01`). A medida do orçamento não abre esse caso: grava com um `insert` só.
Nenhum foi visto; antes desta correção a mesma ordem de eventos já podia terminar na FK.

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| revisor-geral (1ª) | Guardar o pid da conexão da limpeza e esperar por ele, em vez de contar quantas conexões o `segurador` bloqueia (`painel-do-e2e.int.test.ts:103`) | Recusada: a conexão da limpeza é aberta dentro dos removedores (`comBanco`, `e2e/support/painel.ts`), e o teste só recebe `() => Promise<void>`; ter o pid mudaria o contrato do apoio. O próprio revisor julga o caso improvável hoje, porque a linha segurada é uma conta ou um usuário criado pelo teste |
| infra-guardian (1ª) | Anotar a condição do `40P01` junto da `OrcamentoGauge` ou no texto da correção de 21/11 | Recusada: os dois lugares estão fora dos arquivos desta correção, e a condição já está escrita no "Limite" da seção "Correção" deste documento |
| test-engineer (1ª) | O ciclo com `40P01` descrito em "Limite" não tem teste | Retro, como o revisor indicou: só vira trabalho se algum trabalho do worker passar a gravar duas linhas filhas da escola na mesma transação |
| revisor-geral (2ª), test-engineer (2ª) | Ignorar o erro do próprio `rollback` (`.catch(() => {})`) para o erro original não sumir quando a conexão cai (`e2e/support/painel.ts:255`) | Recusada: só acontece com a conexão caindo, num apoio de teste (o test-engineer julga improvável), e a limpeza continua falhando alto |
| revisor-geral (2ª), test-engineer (2ª) | `try/finally` no caso `removerPainel que falha no fim…`, para o `removerPainel` de verdade rodar mesmo com asserção vermelha (`tools/ci/painel-do-e2e.int.test.ts:167-180`) | Recusada: o resíduo é sintético, no banco de teste, e só aparece com o caso vermelho |
| test-engineer (2ª) | Um `expect` antes do `removerPainel` quebrado, ou documentar junto de `painel.ts:262` que o `delete from rede` precisa ser a última instrução | Recusada: o comentário do próprio caso já registra essa dependência, como o revisor aponta |

## Mutações

--faltando: 0 linhas (7 blocos, 1 motivos)

Correção só de apoio de teste (`e2e/support`), que o `--faltando` não lê como produção. Os blocos cobrem a transação, a força da trava, a
posição dela (antes de apagar), a confirmação, o erro que sobe depois da falha e a fiação de cada removedor (um bloco para cada um).

Sem bloco: o `await banco.query('rollback')`. Sem ele o resultado é o mesmo, porque o `end` da conexão (`comBanco`) vem logo depois e
desfaz a transação aberta; a linha deixa a intenção escrita (item 2 da ordem da 1ª rodada). O que o caso prova é que nada sai pela
metade e que o erro sobe.

```mutacao
arquivo: e2e/support/painel.ts
teste: tools/ci/painel-do-e2e.int.test.ts › removerPainel não cai na FK quando a medida do orçamento grava
falha: expect(fim).toEqual
-    await banco.query('begin')
     try {
```

```mutacao
arquivo: e2e/support/painel.ts
teste: tools/ci/painel-do-e2e.int.test.ts › removerPainel que falha no fim devolve o erro e desfaz tudo
falha: rejects.toMatchObject
     await banco.query('rollback')
-      throw erro
```

```mutacao
arquivo: e2e/support/painel.ts
teste: tools/ci/painel-do-e2e.int.test.ts › removerPainel não cai na FK quando a medida do orçamento grava
falha: expect(fim).toEqual
-  await removerComAsEscolasTravadas(escolas, async (banco) => {
+  await comBanco(async (banco) => {
+    await apagarDadosDasEscolas(banco, escolas)
     await banco.query('delete from conta where id = any($1::uuid[])', [painel.contas])
```

```mutacao
arquivo: e2e/support/painel.ts
teste: tools/ci/painel-do-e2e.int.test.ts › removerPainel não cai na FK quando a medida do orçamento grava
falha: expect(fim).toEqual
-    await banco.query('select 1 from escola where id = any($1::uuid[]) for update', [escolas])
+    await banco.query('select 1 from escola where id = any($1::uuid[]) for no key update', [escolas])
```

```mutacao
arquivo: e2e/support/painel.ts
teste: tools/ci/painel-do-e2e.int.test.ts › removerEscolaSemConvite não cai na FK quando a medida do orçamento grava
falha: expect(fim).toEqual
-    await banco.query('select 1 from escola where id = any($1::uuid[]) for update', [escolas])
     await apagarDadosDasEscolas(banco, escolas)
+    await banco.query('select 1 from escola where id = any($1::uuid[]) for update', [escolas])
```

```mutacao
arquivo: e2e/support/painel.ts
teste: tools/ci/painel-do-e2e.int.test.ts › removerPainel não cai na FK quando a medida do orçamento grava
falha: expect(fim).toEqual
     await apagarOResto(banco)
-    await banco.query('commit')
```

```mutacao
arquivo: e2e/support/painel.ts
teste: tools/ci/painel-do-e2e.int.test.ts › removerEscolaSemConvite não cai na FK quando a medida do orçamento grava
falha: expect(fim).toEqual
-  await removerComAsEscolasTravadas([escola.id], async (banco) => {
+  await comBanco(async (banco) => {
+    await apagarDadosDasEscolas(banco, [escola.id])
     await banco.query('delete from escola where id = $1', [escola.id])
```

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-12-05 07:10:55 | 2026-12-05 07:11:11 | `infra-guardian` | 1 | APROVADO | a3b3f34c43c31a1f9 |
| 2026-12-05 07:10:56 | 2026-12-05 07:11:12 | `tenancy-guardian` | 1 | APROVADO | ab7e3044fdc6178a0 |
| 2026-12-05 07:11:00 | 2026-12-05 07:11:15 | `conformidade-reviewer` | 1 | APROVADO | a9e8fd393edb039ac |
| 2026-12-05 07:10:58 | 2026-12-05 07:11:15 | `privacy-guardian` | 1 | APROVADO | a01067289e92e2289 |
| 2026-12-05 07:10:57 | 2026-12-05 07:11:32 | `revisor-geral` | 1 | APROVADO | a4ab9bf79151f6b92 |
| 2026-12-05 07:10:54 | 2026-12-05 07:11:56 | `test-engineer` | 1 | APROVADO | a001c7f67a02eefd7 |
| 2026-12-05 07:28:57 | 2026-12-05 07:29:20 | `revisor-geral` | 2 | APROVADO | a7311d131c02f94a7 |
| 2026-12-05 07:28:41 | 2026-12-05 07:29:27 | `test-engineer` | 2 | APROVADO | a4cec186e87d969fe |
