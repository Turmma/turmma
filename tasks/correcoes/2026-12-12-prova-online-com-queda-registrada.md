# Correção — dois casos da prova online do aluno ficam vermelhos quando o banco de teste já tem uma queda registrada

**Origem:** validacao.md de discursiva-e-redacao (rodada 1, C1); item do `TODO.md` "Da correção 2026-12-12-tempo-esgotado-com-queda-registrada, fora dela"
**Subagentes obrigatórios:** `infra-guardian`, `test-engineer`, `revisor-geral`, `tenancy-guardian`, `privacy-guardian`, `conformidade-reviewer`

## Sintoma

`apps/api/src/atividade/prova-online-aluno.int.test.ts`, 2 de 26: "um minuto antes do limite grava; depois dele é
TEMPO_ESGOTADO…" (200 no lugar de 503) e "a lista conta como vencida a tentativa em andamento sem extensão…", quando o
banco de teste já tem uma queda registrada de 30 a 20 minutos atrás.

## Fora desta correção

nada

## Causa

A regra está certa; o erro é do teste. Os dois casos fabricam a tentativa com `iniciada_em` 41 minutos atrás e o limite já
passado (`posicionar(id, ana, -41, …)`), e o limite devolve o tempo de toda queda registrada que cai dentro da tentativa
(regra 80, item 6). `indisponibilidade` é global e sem escola: a queda que o banco de teste já tinha valia para a
tentativa fabricada. O `pulsar()` só renovava o pulso, e o `beforeAll` guardava os ids das quedas para o `afterAll` apagar
as novas, sem que nenhum caso as tirasse do caminho. Veio da tarefa 3.0 da avaliacao-e-correcao, que criou o arquivo; o
caso que apagava as quedas das últimas 3 h sem devolvê-las é da 6.0 da mesma spec.

## Teste que reproduz

`apps/api/src/atividade/prova-online-aluno.int.test.ts` › "um minuto antes do limite grava…" e "a lista conta como vencida a tentativa…". Os dois agora começam por
`comQuedaJaRegistrada`, que semeia uma queda antiga (de 30 a 20 minutos atrás) e neutraliza, e o vermelho não depende do que
o banco tem. Com a queda semeada e sem a neutralização: 2 vermelhos e 24 verdes (200 no lugar de `TEMPO_ESGOTADO`;
`em_andamento` no lugar de `enviada`).

## Correção

Só teste, ajudante de teste e um comentário de configuração.

- `guardarOPulso` (`apps/api/test/pulso-global.fixture.ts`) passa a devolver também as quedas **apagadas**, com o mesmo id e os microssegundos (`insert …
  on conflict do nothing`, depois de tirar as novas). É o ajudante que já existia para quem sobe a API de verdade, e não um
  segundo. Ganhou os casos "a queda apagada depois de guardar volta…" e "sem nenhuma queda na hora de guardar…", e o
  comentário dele diz que coluna nova na tabela precisa entrar na devolução.
- As três cópias do guardar e devolver passam a usá-lo: `prova-online-aluno.int.test.ts` e os dois blocos de
  `resposta-discursiva.int.test.ts` (o "com o pulso parado" apagava só as quedas novas e lia o pulso como `Date`). A
  devolução vem depois de `api.app.close()`.
- `prova-online-aluno.int.test.ts`: `semQuedaNemLacuna` no lugar de `pulsar`, em todo caso; o que apagava as quedas das
  últimas 3 h usa o mesmo, e o `afterAll` as devolve. Sai o `delete` solto do caso da queda de 5 min.
- `vitest.config.ts`: a nota de quem paralelizar a integração, junto do `fileParallelism: false`.
- A sentinela do texto da discursiva fora do log e do corpo do erro não mudou.

Conferência:

- `prova-online-aluno`, `resposta-discursiva` e `pulso-global` juntos: 53 de 53. `rate-limit.int.test.ts`, que usa o
  ajudante e sobe a API de verdade: 21 de 21.
- Estabilidade: `prova-online-aluno.int.test.ts` sozinho dez vezes seguidas, 26 de 26 nas dez, com uma queda antiga no
  banco antes; depois das dez, as quedas (id e instantes) e o pulso estavam iguais aos de antes.

**Fora do que esta correção alcança, visto ao conferir:** `extensao.int.test.ts` tem o mesmo defeito (3 vermelhos de 25 com
uma queda), e `segunda-chamada.int.test.ts` teve 2 vermelhos com várias acumuladas. Estão no `TODO.md`.

## Mutações

--faltando: 0 linhas (0 blocos, 0 motivos)

Sem a neutralização, a queda antiga devolve o tempo; sem a reinserção, a queda apagada não volta; sem o `on conflict`, a
que não foi apagada quebra a devolução; lida como `Date`, a queda volta sem os microssegundos; sem tirar as novas quando não
havia nenhuma, a que apareceu depois fica.

```mutacao
arquivo: apps/api/test/pulso-global.fixture.ts
teste: apps/api/test/pulso-global.int.test.ts › sem nenhuma queda na hora de guardar, a devolução tira a que apareceu depois
falha: expect(await idsDasQuedas()).toEqual([])
-    await banco.query('delete from indisponibilidade where id <> all($1::uuid[])', [ids])
+    await banco.query('delete from indisponibilidade where id = any($1::uuid[])', [ids])
```

```mutacao
arquivo: apps/api/src/atividade/prova-online-aluno.int.test.ts
teste: apps/api/src/atividade/prova-online-aluno.int.test.ts › um minuto antes do limite grava
  const semQuedaNemLacuna = async () => {
-    await sql('delete from indisponibilidade')
    await sql('update pulso_da_api set ultimo_em = now()')
```

```mutacao
arquivo: apps/api/src/atividade/prova-online-aluno.int.test.ts
teste: apps/api/src/atividade/prova-online-aluno.int.test.ts › a lista conta como vencida a tentativa em andamento sem extensão
  const semQuedaNemLacuna = async () => {
-    await sql('delete from indisponibilidade')
    await sql('update pulso_da_api set ultimo_em = now()')
```

```mutacao
arquivo: apps/api/test/pulso-global.fixture.ts
teste: apps/api/test/pulso-global.int.test.ts › a queda apagada depois de guardar volta
    await banco.query('delete from indisponibilidade where id <> all($1::uuid[])', [ids])
-    await banco.query('insert into indisponibilidade (id, inicio, fim) select * from unnest($1::uuid[], $2::timestamptz[], $3::timestamptz[]) on conflict (id) do nothing', [
-      ids,
-      quedas.map(({ inicio }) => inicio),
-      quedas.map(({ fim }) => fim),
-    ])
```

```mutacao
arquivo: apps/api/test/pulso-global.fixture.ts
teste: apps/api/test/pulso-global.int.test.ts › o pulso de verdade com o banco parado há 8 min grava uma queda
-    await banco.query('insert into indisponibilidade (id, inicio, fim) select * from unnest($1::uuid[], $2::timestamptz[], $3::timestamptz[]) on conflict (id) do nothing', [
+    await banco.query('insert into indisponibilidade (id, inicio, fim) select * from unnest($1::uuid[], $2::timestamptz[], $3::timestamptz[])', [
      ids,
```

```mutacao
arquivo: apps/api/test/pulso-global.fixture.ts
teste: apps/api/test/pulso-global.int.test.ts › a queda apagada depois de guardar volta
-  const quedas = (await banco.query('select id, inicio::text as inicio, fim::text as fim from indisponibilidade')).rows as Array<{ id: string; inicio: string; fim: string }>
+  const quedas = (await banco.query('select id, inicio, fim from indisponibilidade')).rows as Array<{ id: string; inicio: string; fim: string }>
```

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| privacy-guardian (1ª) | `guardarOPulso` conferir `current_database()` contra o banco de teste e recusar se for outro | `TODO.md`, na seção "Da correção 2026-12-12-prova-online-com-queda-registrada, fora dela": é cláusula nova no ajudante (muda o que ele faz), com teste e mutação próprios |
| infra-guardian (1ª), tenancy-guardian (1ª) | guarda que falhe se a integração rodar em paralelo, ou fora do banco de teste, no lugar da nota em `vitest.config.ts` | `TODO.md`, mesma seção: mecanismo novo, fora de uma correção só de teste que já deixou a nota |
| test-engineer (1ª) | estender a `prova-online-aluno` e `resposta-discursiva` a guarda da ordem "guardar antes de subir, devolver depois de parar" | recusada: o revisor a condiciona a "se um dia ela passar a pulsar", e ele mesmo conferiu que a API em processo não pulsa (só o `main.ts` liga o `PulsoService`) |
| os seis (1ª) | `extensao.int.test.ts` e `segunda-chamada.int.test.ts` têm o mesmo defeito; corrigir antes da próxima validação | `TODO.md`, item já aberto. Acrescentar ali o que dois revisores pediram para essa correção própria: `guardarOPulso` antes de subir a API e devolução depois de `api.app.close()` (`privacy-guardian`); investigar a causa em `segunda-chamada` antes do remédio (`infra-guardian`) e confirmar que "nos repositories, o id certo com a escola trocada…" falha só pelo tempo devolvido e não por escopo (`conformidade-reviewer`) |
| revisor-geral (2ª) | mutação mais estreita no caso da tabela vazia (pular o `delete` quando `ids` está vazio), em vez da que inverte a cláusula | recusada: o próprio revisor diz que "a que está registrada vale, só é mais larga do que a frase descreve" |
| test-engineer (2ª) | deixar uma linha no caso "a professora encerrando…" dizendo por que ele começa sem queda | recusada: a retirada do comentário foi pedida na 1ª rodada (`revisor-geral` e `test-engineer`), e o motivo está no docstring de `semQuedaNemLacuna` |
| test-engineer (2ª) | o caso novo de `pulso-global` depende da ordem dos anteriores para ter o que apagar | recusada: o revisor diz que não muda o resultado e que "fica só como registro" |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-12-12 12:48:45 | 2026-12-12 12:49:07 | `infra-guardian` | 1 | APROVADO | a91f5920dfbcd4afb |
| 2026-12-12 12:48:50 | 2026-12-12 12:49:08 | `tenancy-guardian` | 1 | APROVADO | a77dafd071f37a419 |
| 2026-12-12 12:48:52 | 2026-12-12 12:49:12 | `privacy-guardian` | 1 | APROVADO | a5913df9dba11ff78 |
| 2026-12-12 12:48:53 | 2026-12-12 12:49:17 | `conformidade-reviewer` | 1 | APROVADO | a42e69c907034b12c |
| 2026-12-12 12:48:48 | 2026-12-12 12:49:22 | `revisor-geral` | 1 | APROVADO | a5170ea5cdffeff87 |
| 2026-12-12 12:48:47 | 2026-12-12 12:50:13 | `test-engineer` | 1 | APROVADO | af0847edef27c8f8e |
| 2026-12-12 13:02:40 | 2026-12-12 13:03:04 | `revisor-geral` | 2 | APROVADO | ae0c8a15c4f3b1011 |
| 2026-12-12 13:02:28 | 2026-12-12 13:03:09 | `test-engineer` | 2 | APROVADO | a40b2cf50fc767c6b |
