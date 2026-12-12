# Correção — `saida-da-aba` fica vermelho quando o banco de teste acumulou várias quedas da API

**Origem:** `TODO.md`, "Da correção 2026-12-12-extensao-e-segunda-chamada-com-queda-registrada, fora dela" (validacao.md de discursiva-e-redacao, rodada 1, C1)
**Subagentes obrigatórios:** `infra-guardian`, `test-engineer`, `revisor-geral`, `tenancy-guardian`, `privacy-guardian`, `conformidade-reviewer`

## Sintoma

`apps/api/src/atividade/saida-da-aba.int.test.ts`: com várias quedas acumuladas no banco de teste, 1 vermelho de 19, "a
não avaliativa, a que o aluno ainda não começou, a enviada, a vencida e a encerrada pelo professor são NAO_ENCONTRADO…":
a tentativa vencida aceita a saída (204 no lugar de 404).

## Fora desta correção

nada

## Causa

A regra está certa; o erro é do teste, o mesmo das três correções anteriores. `indisponibilidade` é global e sem escola,
e o limite devolve o tempo de toda queda dentro da tentativa (regra 80, item 6). A tentativa vencida do caso começou há
50 min com o limite 10 min atrás: com mais de 10 min de queda somados, ela não venceu. O arquivo, da tarefa 8.0 da
avaliacao-e-correcao, guardava e apagava no fim só as quedas novas, e nenhum caso tirava as antigas do caminho.

## Teste que reproduz

`apps/api/src/atividade/saida-da-aba.int.test.ts` › "a não avaliativa, a que o aluno ainda não começou…". O `beforeAll`
semeia duas quedas de 10 min (45–35 e 30–20 min atrás), e o vermelho não depende do que o banco tem: só com a semeadura,
1 de 19, na linha do sintoma (204 no lugar de 404).

## Correção

Só teste e o ajudante de teste.

- `apps/api/test/pulso-global.fixture.ts`, o ajudante único:
  - `tirarAsQuedas`, que apaga toda queda, no lugar do `delete from indisponibilidade` escrito em cada arquivo;
  - `guardarOPulso` e `tirarAsQuedas` recusam o banco cujo `current_database()` não é o do banco de teste;
  - `fecharEDevolverOPulso`, o `afterAll`: fecha a API e devolve o pulso num `finally`, também com a API que não subiu;
  - `apiDePe`, a API que o `beforeAll` subiu, para o caso usar.
- `saida-da-aba`: `guardarOPulso` antes de subir a API nos dois `describe`, a queda semeada e o `beforeEach` com
  `tirarAsQuedas` no primeiro. O segundo, do pulso parado, não depende do limite e só passou a guardar e devolver.
- `saida-da-aba`, `prova-online-aluno`, `extensao`, `segunda-chamada` e `resposta-discursiva` (os que usam o ajudante):
  `tirarAsQuedas`, `fecharEDevolverOPulso` e `api` declarado `TestApi | undefined`.

**Limite da conferência do banco.** O banco de desenvolvimento e o de teste têm o mesmo nome, `educa` (`.env.example`,
`POSTGRES_BANCO`), e por dentro do Postgres a porta é a mesma: `current_database()` recusa um banco de outro nome e
**não** separa o compose de teste do de desenvolvimento. O que separa é a URL do pool (`urlDoBancoDeTeste`). Está dito no
comentário do ajudante e no `TODO.md`.

Conferência:

- Estabilidade: `saida-da-aba.int.test.ts` sozinho, dez vezes seguidas, 19 de 19 nas dez.
- Com quatro quedas acumuladas no banco (45–35, 30–20, 15–12 e 4–2 min atrás), os seis arquivos (os cinco e o
  `pulso-global.int.test.ts`) dão 122 de 122, e as quedas e o pulso ficam iguais aos de antes (id e instantes), também
  depois das dez corridas.

## Mutações

--faltando: 0 linhas (0 blocos, 0 motivos)

As do ajudante, uma por cláusula nova:

```mutacao
arquivo: apps/api/test/pulso-global.fixture.ts
teste: apps/api/test/pulso-global.int.test.ts › guardar é recusado
falha: rejects.toThrow(`só se apagam no banco de teste
-  await exigirOBancoDeTeste(banco)
   const quedas = (await banco.query('select id, inicio::text as inicio, fim::text as fim from indisponibilidade')).rows as Array<{ id: string; inicio: string; fim: string }>
```

```mutacao
arquivo: apps/api/test/pulso-global.fixture.ts
teste: apps/api/test/pulso-global.int.test.ts › tirar as quedas é recusado
falha: rejects.toThrow(`só se apagam no banco de teste
-  await exigirOBancoDeTeste(banco)
   await banco.query('delete from indisponibilidade')
```

```mutacao
arquivo: apps/api/test/pulso-global.fixture.ts
teste: apps/api/test/pulso-global.int.test.ts › tirar as quedas apaga todas
falha: expect(await idsDasQuedas()).toEqual([])
-  await banco.query('delete from indisponibilidade')
+  await banco.query('select 1')
```

```mutacao
arquivo: apps/api/test/pulso-global.fixture.ts
teste: apps/api/test/pulso-global.int.test.ts › com o `close` lançando
falha: expect(feitos).toEqual(['devolveu'])
  try {
    await api?.app.close()
-  } finally {
-    await devolver?.()
-  }
+    await devolver?.()
+  } finally {
+  }
```

```mutacao
arquivo: apps/api/test/pulso-global.fixture.ts
teste: apps/api/test/pulso-global.int.test.ts › fecha a API antes de devolver
falha: expect(feitos).toEqual(['fechou', 'devolveu'])
-    await api?.app.close()
+    void api?.app.close()
```

```mutacao
arquivo: apps/api/test/pulso-global.fixture.ts
teste: apps/api/test/pulso-global.int.test.ts › sem a API, que não subiu
falha: expect(fecharEDevolverOPulso(undefined, devolver)).resolves
-    await api?.app.close()
+    await api!.app.close()
```

```mutacao
arquivo: apps/api/test/pulso-global.fixture.ts
teste: apps/api/test/pulso-global.int.test.ts › pedir a API que não subiu
falha: expect(() => apiDePe(undefined)).toThrow
-  if (api === undefined) throw new Error('a API de teste não subiu')
   return api
```

As da ligação de cada arquivo ao ajudante: sem ele, a queda semeada devolve o tempo, e o caso cai na linha do sintoma.

```mutacao
arquivo: apps/api/src/atividade/saida-da-aba.int.test.ts
teste: apps/api/src/atividade/saida-da-aba.int.test.ts › a não avaliativa, a que o aluno ainda não começou
falha: expect(erro(await saida(ana, vencida))).toEqual(NAO_ENCONTRADO)
  beforeEach(async () => {
-    await tirarAsQuedas(bancada.pool)
+    await sql('select 1')
  })
```

```mutacao
arquivo: apps/api/src/atividade/prova-online-aluno.int.test.ts
teste: apps/api/src/atividade/prova-online-aluno.int.test.ts › um minuto antes do limite grava
falha: expect(erro(await rotas.responder(ana, id, 2, 1))).toEqual(TEMPO_ESGOTADO)
  const semQuedaNemLacuna = async () => {
-    await tirarAsQuedas(bancada.pool)
+    await sql('select 1')
```

```mutacao
arquivo: apps/api/src/atividade/extensao.int.test.ts
teste: apps/api/src/atividade/extensao.int.test.ts › quem não começou, quem faz
falha: expect(Date.parse(doAluno(lido, bia).limiteEm ?? '') - baseDaBia).toBe(10 * MINUTO)
  beforeEach(async () => {
-    await tirarAsQuedas(bancada.pool)
+    await sql('select 1')
  })
```

```mutacao
arquivo: apps/api/src/atividade/segunda-chamada.int.test.ts
teste: apps/api/src/atividade/segunda-chamada.int.test.ts › quem enviou e quem venceu sem enviar
falha: expect(await tentativaDe(original.id, caio)).toMatchObject({ envio: 'limite' })
  beforeEach(async () => {
-    await tirarAsQuedas(bancada.pool)
+    await sql('select 1')
  })
```

```mutacao
arquivo: apps/api/src/atividade/discursiva/resposta-discursiva.int.test.ts
teste: apps/api/src/atividade/discursiva/resposta-discursiva.int.test.ts › depois do limite, pelo relógio do banco
falha: 'Texto sintético fora do tempo', 2))).toEqual(TEMPO_ESGOTADO)
  const semQuedaNemLacuna = async () => {
-    await tirarAsQuedas(bancada.pool)
+    await sql('select 1')
```

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| infra-guardian, tenancy-guardian, privacy-guardian, conformidade-reviewer (1ª) | `current_database()` não separa o banco de teste do de desenvolvimento (os dois `educa`); a guarda precisa de nome próprio para o banco de teste | `TODO.md`, "Da correção 2026-12-12-saida-da-aba-com-queda-registrada, fora dela" (já registrado, com dono: a tarefa da guarda contra integração em paralelo) |
| infra-guardian, privacy-guardian, test-engineer (1ª) | `tutor-trava-da-prova` e `embaralhamento` passarem a usar o ajudante | `TODO.md`, mesma seção (já registrado, com dono: a próxima tarefa que tocar um deles) |
| test-engineer (2ª) | o `{} as TestApi` do caso de `apiDePe` não serve se a função passar a ler um campo da API | recusada: o próprio revisor a dá como aceitável, e a função não lê campo nenhum |
| revisor-geral (2ª) | o texto esperado do teste do banco de outro nome usa a mesma fórmula do ajudante | recusada: o revisor diz "Basta como está"; o que prende a regra é o nome `postgres` na mensagem e a única consulta a `current_database()` |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.
| 2026-12-12 14:16:57 | 2026-12-12 14:17:18 | `infra-guardian` | 1 | APROVADO | ad8468200d0ba1953 |
| 2026-12-12 14:17:03 | 2026-12-12 14:17:24 | `tenancy-guardian` | 1 | APROVADO | a293e8015ad422e97 |
| 2026-12-12 14:17:05 | 2026-12-12 14:17:29 | `privacy-guardian` | 1 | APROVADO | a7a5ad03cea3c5c0b |
| 2026-12-12 14:17:07 | 2026-12-12 14:17:33 | `conformidade-reviewer` | 1 | APROVADO | a4f657a3d44a5ce94 |
| 2026-12-12 14:17:01 | 2026-12-12 14:17:33 | `revisor-geral` | 1 | APROVADO | a5d3013aa7eaf7d07 |
| 2026-12-12 14:16:59 | 2026-12-12 14:18:17 | `test-engineer` | 1 | APROVADO | a0029f1429a44d691 |
| 2026-12-12 14:32:29 | 2026-12-12 14:32:59 | `test-engineer` | 2 | APROVADO | af3b2ba0828e2bd7d |
| 2026-12-12 14:32:32 | 2026-12-12 14:32:59 | `revisor-geral` | 2 | APROVADO | ad1d987a2d932f47f |
