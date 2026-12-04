# Correção — a API de verdade do teste da borda deixava uma queda no banco, e o "parado 40 min" a somava ao limite

**Origem:** teste intermitente: `apps/api/src/atividade/pulso/pulso.int.test.ts` › "parado 40 min e de volta…" caiu 1 vez na suíte de integração inteira (§ "Estabilidade" de `tasks/correcoes/2026-12-04-explain-com-volume-na-juncao.md`).
**Subagentes obrigatórios:** `test-engineer`, `infra-guardian`, `tenancy-guardian`, `privacy-guardian`, `conformidade-reviewer`
<!-- `infra-guardian` e `tenancy-guardian` vieram do PEDIDO do Orquestrador; `test-engineer` é de toda correção; os outros dois, do `portao-local.ts revisores`, que lista quem o caminho pede. -->

## Sintoma

Numa passada da suíte de integração inteira, sobre o banco acumulado, 4777 de 4778:

```
AssertionError: expected 1796408488801 to be 1796407996516 // Object.is equality
 ❯ apps/api/src/atividade/pulso/pulso.int.test.ts:133:33
    expect(fechada.getTime()).toBe(base.getTime() + duracao)
```

O limite da tentativa veio 492 285 ms além da queda semeada. O arquivo sozinho passa (15 de 15).

## Fora desta correção

Nada.

## Causa

`apps/api/test/rate-limit.int.test.ts`, no `describe` "pela borda (Caddy) com as duas APIs do compose", sobe `api-1` e `api-2`: o `main.ts` de verdade, no banco de teste. O primeiro pulso do contêiner grava como `indisponibilidade` o tempo desde o último pulso que o banco tinha (o que o arquivo anterior deixou), e a linha **fica** depois do `compose stop`. O arquivo não devolvia o pulso nem as quedas, ao contrário dos outros que escrevem nas duas tabelas, que são globais.

O "parado 40 min" lê as quedas que terminam depois do começo da tentativa (50 min atrás) e somava essa. Cair ou não depende da ordem dos arquivos, que o Vitest tira do cache de durações: cai quando o "pulso" roda menos de 50 min depois do "rate-limit" e nenhum arquivo no meio apaga as quedas recentes (`encerrar-provas` e `prova-online-aluno` apagam).

Como foi achado, nesta ordem:

| O que rodou | Resultado |
|---|---|
| Os 12 arquivos de integração que citam `indisponibilidade` ou o pulso, com um gatilho de rastro no banco de teste (schema `zz_diag`, já removido) | 258 de 258; 5167 linhas gravadas, 5167 apagadas: nenhum deles deixa linha |
| A suíte de integração inteira, com o mesmo rastro, na fila de carga | 232 arquivos, 4780 de 4780. Uma queda de 1128,5 s (17:51:11 → 18:09:59) gravada pelo `PULSAR` dentro do `rate-limit.int.test.ts`, por dois processos pulsando de 10 em 10 s, ficou no banco até o `encerrar-provas` (18:24:06) apagá-la; o "pulso" rodou às 18:32, e por isso passou |
| Reprodução: pulso posto 492 s atrás, `rate-limit.int.test.ts -t 'pela borda'`, e depois `pulso.int.test.ts -t 'parado 40 min'` | a borda passa (3 de 3) e deixa uma queda de 502,2 s; o "parado 40 min" cai na mesma linha 133, com `1796424337016` contra `1796423834847`: 502 169 ms a mais, o tamanho da queda deixada |

A queda de 492 285 ms da passada original não está mais no banco (arquivos posteriores a apagaram); o que a liga a esta causa é a reprodução acima, com a mesma asserção e o mesmo mecanismo.

## Teste que reproduz

`apps/api/src/atividade/pulso/pulso.int.test.ts › parado 40 min e de volta`: o caso passa a semear, ele mesmo, a queda que outro processo deixa (8 min, no meio da prova). Vermelho antes da mudança, num banco sem sobra: `expected 1796424383596 to be 1796423903596`, 480 000 ms, a queda semeada. Verde depois.

**Estabilidade (teste intermitente):** o caso rodado sozinho dez vezes seguidas, na versão final: 10 de 10 verdes. A cadeia que falhava (pulso 492 s atrás, o `rate-limit.int.test.ts` inteiro, e o "parado 40 min"): 21 de 21, **zero** quedas no banco depois da borda, o pulso de volta ao microssegundo que tinha, e o caso verde. Os três arquivos alterados, inteiros, no portão: 39 de 39.

## Correção

Só teste e bancada de teste; nenhum código de produção. A produção está certa: a lacuna que o contêiner grava é, para a API, queda de verdade.

- **Quem sujava.** `apps/api/test/pulso-global.fixture.ts` (`guardarOPulso`): guarda as quedas e o pulso, e a devolução apaga as quedas que não existiam e volta o pulso, com os microssegundos. O `describe` da borda no `rate-limit.int.test.ts` guarda **antes** do `up` e devolve **depois** do `stop`. Isso vale para todo arquivo que roda depois dele, e não só o do pulso.
- **Quem caía.** O "parado 40 min" apaga, antes de medir, as quedas que a leitura dele veria (`fim > iniciadaEm`), como `encerrar-provas` e `prova-online-aluno` já fazem com as recentes. Cobre o que vem de fora da integração: o `test:e2e` e o `test:infra` também sobem a API de verdade no mesmo banco, e a integração rodada sozinha depois deles acumula (regra 40).
- O comentário do topo do `pulso.int.test.ts` dizia que o arquivo devolve as duas tabelas ao que eram; passou a dizer o que ele faz.

`apps/api/test/pulso-global.int.test.ts` prova a devolução com o `PulsoRepository`, a instrução que o contêiner roda. O uso no teste da borda é conferido pela leitura do `describe` da borda no arquivo (a ordem guardar, subir, parar, devolver): um caso irmão não enxergaria o `afterAll` do `describe` quando a mutação roda só ele.

**Limites.**

- Os outros casos que somam quedas ao limite sem limpar antes (em `saida-da-aba`, `extensao`, `segunda-chamada`, por exemplo) ficam cobertos dentro da integração pela devolução da borda, mas não contra a sobra de um `test:e2e` ou `test:infra` rodado menos de uma hora antes no mesmo banco. O portão e a esteira começam a integração com banco vazio. Registrado no `TODO.md`.
- A devolução não roda se o processo do Vitest for morto no meio do `describe` da borda; a defesa do caso do pulso continua valendo.

## Mutações

--faltando: 0 linhas (8 blocos, 0 motivos)

Nenhum código de produção mudou; os blocos provam as cláusulas novas da bancada e dos testes.

```mutacao
arquivo: apps/api/src/atividade/pulso/pulso.int.test.ts
teste: apps/api/src/atividade/pulso/pulso.int.test.ts › parado 40 min e de volta
falha: expect(fechada.getTime()).toBe(base.getTime() + duracao)
-      await sql('delete from indisponibilidade where fim > $1', [iniciadaEm])
+      // sem tirar as quedas que o banco já tinha
```

```mutacao
arquivo: apps/api/test/pulso-global.fixture.ts
teste: apps/api/test/pulso-global.int.test.ts › o pulso de verdade com o banco parado há 8 min
falha: expect(await idsDasQuedas()).toEqual(quedasAntes)
-    await banco.query('delete from indisponibilidade where id <> all($1::uuid[])', [quedas.map(({ id }) => id)])
+    void quedas
```

```mutacao
arquivo: apps/api/test/pulso-global.fixture.ts
teste: apps/api/test/pulso-global.int.test.ts › o pulso de verdade com o banco parado há 8 min
falha: expect(await idsDasQuedas()).toEqual(quedasAntes)
-    await banco.query('delete from indisponibilidade where id <> all($1::uuid[])', [quedas.map(({ id }) => id)])
+    await banco.query('delete from indisponibilidade where $1::uuid[] is not null', [quedas.map(({ id }) => id)])
```

```mutacao
arquivo: apps/api/test/pulso-global.fixture.ts
teste: apps/api/test/pulso-global.int.test.ts › o pulso de verdade com o banco parado há 8 min
falha: expect(await ultimoEm()).toBe(pulsoAntes)
-    for (const { ultimo_em } of pulsos) await banco.query('update pulso_da_api set ultimo_em = $1::timestamptz', [ultimo_em])
+    void pulsos
```

```mutacao
arquivo: apps/api/test/rate-limit.int.test.ts
teste: apps/api/test/pulso-global.int.test.ts › o teste da borda guarda o pulso antes de subir as APIs do compose
falha: expect(posicoes).not.toContain(-1)
-    await devolverOPulso?.()
+    void devolverOPulso
```

```mutacao
arquivo: apps/api/test/rate-limit.int.test.ts
teste: apps/api/test/pulso-global.int.test.ts › o teste da borda guarda o pulso antes de subir as APIs do compose
falha: expect(posicoes).toEqual(
     redis.disconnect()
+    await devolverOPulso?.()
     // Derruba só o que este arquivo subiu: os outros testes de integração não contam com eles de pé.
     await composeAssincronoOuFalha('stop', 'borda', 'api-1', 'api-2', 'realtime-1', 'realtime-2')
-    await devolverOPulso?.()
```

```mutacao
arquivo: apps/api/test/rate-limit.int.test.ts
teste: apps/api/test/pulso-global.int.test.ts › o teste da borda guarda o pulso antes de subir as APIs do compose
falha: expect(posicoes).not.toContain(-1)
-    devolverOPulso = await guardarOPulso(sessoes.pool)
+    // sem guardar
```

A guarda fora do `describe` da borda não vale: sem o recorte, o caso que a põe antes dele cai.

```mutacao
arquivo: apps/api/test/pulso-global.int.test.ts
teste: apps/api/test/pulso-global.int.test.ts › a guarda posta antes do describe da borda não conta
falha: expect(posicoes[0]).toBe(-1)
-    const borda = arquivo.slice(arquivo.indexOf("describe('pela borda"))
+    const borda = arquivo
```

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| infra-guardian 1ª, tenancy-guardian 1ª | Com `pulso_da_api` vazia ao guardar, a devolução apagar a linha que o contêiner criou | Recusada: muda o comportamento da bancada para um estado que não ocorre ao guardar. A migration `0068_prova_online.sql` semeia a linha única (test-engineer 1ª), e o `afterAll` do `pulso.int.test.ts` a reinsere. O limite fica no comentário (ponto 3) |
| infra-guardian 1ª | A ordem conferida por `indexOf` fica vermelha se a chamada do `compose` for reformatada | Recusada: o próprio revisor a deu por "aceito como limite declarado; vale reavaliar se o trecho mudar" |
| infra-guardian 1ª | Ao tratar a sobra de `test:e2e` e `test:infra`, usar a mesma `guardarOPulso` | `TODO.md`: o item desta correção já cita `guardarOPulso` |
| privacy-guardian 1ª | A pendência do `test:e2e` e do `test:infra` não é assunto da regra 20; fica para o dono | `TODO.md`: já registrada (dono no ponto 4) |
| test-engineer 1ª | Listar a sobra de `test:e2e` e `test:infra` em "Fora desta correção" | Recusada: essa seção é a lista dos arquivos da tarefa em curso, na correção no meio de uma tarefa (`.claude/skills/corrigir/SKILL.md`), e não o que ficou fora do escopo. Isso está em "Limites" e no `TODO.md` |
| test-engineer 2ª | "`apps/api/test/pulso-global.int.test.ts:53`: o recorte vai do `describe('pela borda` até o fim do arquivo. Hoje ele é o último `describe`, e o comentário em `:51` diz isso. Se alguém puser um `describe` depois dele com outra chamada a `guardarOPulso` ou a `devolverOPulso`, essa chamada contaria como sendo da borda. Vale cortar também no `describe(` seguinte, ou ter um caso que confira que a borda continua sendo o último." | `TODO.md`, sob "Da correção 2026-12-04-pulso-parado-40-min-intermitente, fora dela" |
| test-engineer 2ª | "O caso em `:63` testa a própria função de leitura, com texto montado no teste, e não o arquivo real. Isso basta como prova do recorte, mas é bom saber que a garantia sobre o rate-limit vem do caso em `:57`." | Recusada: é informação, sem mudança pedida; o próprio revisor diz que "isso basta como prova do recorte" |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-12-04 18:57:59 | 2026-12-04 18:58:14 | `conformidade-reviewer` | 1 | APROVADO | a31efa27318878722 |
| 2026-12-04 18:57:56 | 2026-12-04 18:58:15 | `tenancy-guardian` | 1 | APROVADO | a6ec0429301c432d7 |
| 2026-12-04 18:57:57 | 2026-12-04 18:58:18 | `privacy-guardian` | 1 | APROVADO | ac520d5bd03d260f1 |
| 2026-12-04 18:57:54 | 2026-12-04 18:58:22 | `infra-guardian` | 1 | APROVADO | ade5f3a166aa20939 |
| 2026-12-04 18:57:53 | 2026-12-04 18:59:41 | `test-engineer` | 1 | APROVADO | a1b07738a5739390d |
| 2026-12-04 19:18:35 | 2026-12-04 19:19:00 | `test-engineer` | 2 | APROVADO | ad7254163b0eea683 |
