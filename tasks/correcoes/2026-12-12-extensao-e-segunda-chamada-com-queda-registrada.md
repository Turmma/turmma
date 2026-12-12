# Correção — `extensao` e `segunda-chamada` ficam vermelhos quando o banco de teste já tem queda registrada

**Origem:** validacao.md de discursiva-e-redacao (rodada 1, C1); item do `TODO.md` "Da correção 2026-12-12-prova-online-com-queda-registrada, fora dela"
**Subagentes obrigatórios:** `infra-guardian`, `test-engineer`, `revisor-geral`, `tenancy-guardian`, `privacy-guardian`, `conformidade-reviewer`

## Sintoma

`apps/api/src/atividade/extensao.int.test.ts`: 3 de 25 vermelhos com uma queda registrada de 30 a 20 minutos atrás.
`apps/api/src/atividade/segunda-chamada.int.test.ts`: passa com uma queda, 2 de 18 vermelhos com várias acumuladas.

## Fora desta correção

nada

## Causa

A regra está certa; o erro é do teste. `indisponibilidade` é global e sem escola, e o limite devolve o tempo de toda
queda registrada que cai dentro da tentativa (regra 80, item 6): a que o banco de teste já tinha valia para as
tentativas fabricadas pelos dois arquivos. Nenhum dos dois tirava a queda do caminho.

- `extensao`: os três casos comparam o limite, a contagem de enviadas ou o número de quedas lidas. O tempo devolvido
  anda o limite, e a queda a mais aparece na leitura. Veio da tarefa 5.0 da avaliacao-e-correcao, que criou o arquivo.
- `segunda-chamada` (investigado antes do remédio): os dois casos vêm da mesma linha do cenário. `montarOriginal` põe o
  Caio com o limite 10 min atrás, para o encerramento gravá-lo como enviado no limite. Com **mais de 10 min** de queda
  somados dentro da tentativa dele, o limite ainda não passou, e ele não é gravado como enviado. Por isso passava com
  uma queda de 10 min (o limite empatava com o instante) e falhava com várias. O arquivo veio da tarefa 9.0 da mesma
  spec, e o `beforeAll` dele só apagava no fim as quedas novas.
- Em "nos repositories, o id certo com a escola trocada…", a única expectativa que caiu é a de `quemEnviou` com o Caio
  (`[ana, caio]`, veio só `[ana]`), no contexto da própria dona. As de escopo, antes dela, passam, e com a correção as
  de depois também: é o tempo devolvido, e não o escopo.

## Teste que reproduz

Os dois arquivos agora semeiam no `beforeAll` a queda já registrada (10 min em `extensao`; duas de 10 min em
`segunda-chamada`), e o vermelho não depende do que o banco tem. Com a queda semeada e sem o `delete` do `beforeEach`,
5 vermelhos e 38 verdes:

- `apps/api/src/atividade/extensao.int.test.ts` › "quem não começou, quem faz…", "lê numa consulta só…", "a queda fechada
  da API dentro da prova anda o limite…"
- `apps/api/src/atividade/segunda-chamada.int.test.ts` › "quem enviou e quem venceu sem enviar…", "nos repositories, o id
  certo com a escola trocada…"

## Correção

Só teste. Nos dois arquivos:

- `guardarOPulso` (`apps/api/test/pulso-global.fixture.ts`) antes de subir a API, e a devolução depois de
  `api.app.close()`. Em `segunda-chamada` ele substitui o guardar e devolver próprio, que não devolvia queda apagada e
  lia o pulso como `Date`.
- A queda semeada no `beforeAll`, e um `beforeEach` que apaga as quedas antes de cada caso. O pulso continua renovado
  antes de cada pedido, como já era.
- `api?.app.close()` no `afterAll` (1ª rodada): com o `beforeAll` falhado antes de a API subir, a devolução ainda roda.
  Nenhum caso roda nessa situação, então não há bloco `mutacao` que a prove; a evidência é a corrida com um `throw` no
  lugar do `subirApi`, nos dois arquivos: com o `?.`, nenhuma queda sobra no banco; sem ele, sobram as 3 semeadas.

Conferência:

- Estabilidade: os dois arquivos juntos, dez vezes seguidas, 43 de 43 nas dez.
- Com três quedas recentes já gravadas no banco antes da rodada, 43 de 43, e as três e o pulso ficaram iguais aos de
  antes (id e instantes).
- Os outros arquivos da prova (`apps/api/src/atividade`, `tutor-trava-da-prova`, `encerrar-provas`), um a um, com quatro
  quedas acumuladas (45–35, 30–20, 15–12 e 4–2 min atrás): só `saida-da-aba.int.test.ts` tem um vermelho de 19, do mesmo
  defeito. Sem queda, passa (19 de 19).

**Fora do que esta correção alcança:** esse caso de `saida-da-aba.int.test.ts`. Está no `TODO.md`.

## Mutações

--faltando: 0 linhas (0 blocos, 0 motivos)

Sem o `delete` do `beforeEach`, a queda semeada devolve o tempo, e cada um dos cinco casos cai na linha do sintoma. A
mutação põe um `select 1` no lugar, para as linhas do arquivo não mudarem (o `falha:` as lê).
O guardar e devolver é o ajudante que já tem os casos e as mutações dele (`pulso-global.int.test.ts`).

```mutacao
arquivo: apps/api/src/atividade/extensao.int.test.ts
teste: apps/api/src/atividade/extensao.int.test.ts › quem não começou, quem faz
falha: expect(Date.parse(doAluno(lido, bia).limiteEm ?? '') - baseDaBia).toBe(10 * MINUTO)
  beforeEach(async () => {
-    await sql('delete from indisponibilidade')
+    await sql('select 1')
  })
```

```mutacao
arquivo: apps/api/src/atividade/extensao.int.test.ts
teste: apps/api/src/atividade/extensao.int.test.ts › lê numa consulta só
falha: expect(daAna.indisponibilidades).toHaveLength(1)
  beforeEach(async () => {
-    await sql('delete from indisponibilidade')
+    await sql('select 1')
  })
```

```mutacao
arquivo: apps/api/src/atividade/extensao.int.test.ts
teste: apps/api/src/atividade/extensao.int.test.ts › a queda fechada da API dentro da prova anda o limite
falha: expect(await participacaoDe(id)).toMatchObject({ iniciaram: 1, enviaram: 1 })
  beforeEach(async () => {
-    await sql('delete from indisponibilidade')
+    await sql('select 1')
  })
```

```mutacao
arquivo: apps/api/src/atividade/segunda-chamada.int.test.ts
teste: apps/api/src/atividade/segunda-chamada.int.test.ts › quem enviou e quem venceu sem enviar
falha: expect(await tentativaDe(original.id, caio)).toMatchObject({ envio: 'limite' })
  beforeEach(async () => {
-    await sql('delete from indisponibilidade')
+    await sql('select 1')
  })
```

```mutacao
arquivo: apps/api/src/atividade/segunda-chamada.int.test.ts
teste: apps/api/src/atividade/segunda-chamada.int.test.ts › nos repositories, o id certo com a escola trocada
falha: quemEnviou(original.id, [ana.usuarioId, caio.usuarioId])
  beforeEach(async () => {
-    await sql('delete from indisponibilidade')
+    await sql('select 1')
  })
```

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| revisor-geral (1ª) | um só ajudante em `pulso-global.fixture.ts` para tirar as quedas do caminho, junto da cláusula de `current_database()` | `TODO.md`, no item de `saida-da-aba`: arquivo que esta correção não toca e mecanismo novo |
| test-engineer (1ª) | o mesmo `afterAll` em `prova-online-aluno.int.test.ts` | `TODO.md`, no item de `saida-da-aba`: arquivo que esta correção não toca |
| test-engineer (1ª), privacy-guardian (1ª) | a correção de `saida-da-aba` usar o mesmo padrão (guardar antes de subir a API, devolver depois de `close()`, semeadura e blocos de mutação) | `TODO.md`, no item de `saida-da-aba` |
| infra-guardian (1ª), conformidade-reviewer (1ª) | fechar o item de `saida-da-aba.int.test.ts` antes da próxima validação | já está no `TODO.md`, com prazo e dono |
| conformidade-reviewer (1ª), privacy-guardian (1ª) | `guardarOPulso` conferir `current_database()` e guarda contra integração em paralelo; ligar a esta correção na retro | já aberto no `TODO.md`; retro de discursiva-e-redacao |
| revisor-geral (2ª), test-engineer (2ª) | `api` é `TestApi`, sem `\| undefined`, e o tipo não mostra que o `?.` do `afterAll` pode ser preciso | `TODO.md`, no item de `saida-da-aba`; o lint e o typecheck do portão passam com o código como está |
| revisor-geral (2ª) | se `api.app.close()` lançar erro, a devolução não roda: `try/finally` no `afterAll` | `TODO.md`, no item de `saida-da-aba`, junto do ajudante único |
| test-engineer (2ª) | registrar a última corrida dos dois arquivos num ambiente com `@educa/core` compilado | não aplicada: o portão da tarefa rodou os dois arquivos, e o `conferir` o dá como válido para o código atual (`alvo`) |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-12-12 13:43:42 | 2026-12-12 13:44:00 | `infra-guardian` | 1 | APROVADO | a8469a5f7cab16a12 |
| 2026-12-12 13:43:46 | 2026-12-12 13:44:01 | `tenancy-guardian` | 1 | APROVADO | a4244ab7339d99e96 |
| 2026-12-12 13:43:47 | 2026-12-12 13:44:05 | `privacy-guardian` | 1 | APROVADO | ab5398766230c05b0 |
| 2026-12-12 13:43:49 | 2026-12-12 13:44:10 | `conformidade-reviewer` | 1 | APROVADO | a79732a7cde3609ca |
| 2026-12-12 13:43:45 | 2026-12-12 13:44:15 | `revisor-geral` | 1 | APROVADO | a725ee3cfb8ec3a7d |
| 2026-12-12 13:43:43 | 2026-12-12 13:45:10 | `test-engineer` | 1 | APROVADO | a09bee22c3cf60a11 |
| 2026-12-12 13:54:46 | 2026-12-12 13:55:01 | `revisor-geral` | 2 | APROVADO | aa3a988aedbfd0d34 |
| 2026-12-12 13:54:44 | 2026-12-12 13:55:07 | `test-engineer` | 2 | APROVADO | aa889330357dc2aaa |
