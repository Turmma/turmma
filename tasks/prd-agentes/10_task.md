# Tarefa 10.0 — A Operação vê as execuções paradas no limite, e o alerta tem runbook

**Funcionalidade:** agentes · **Depende de:** 1.0, 9.0
**Subagentes obrigatórios:** `tenancy-guardian`, `infra-guardian`, `frontend-reviewer`, `privacy-guardian`, `conformidade-reviewer`
**Porte:** grande

## Objetivo

`GET /v1/operacao/uso` traz, por escola, `noLimite: { hoje, mes, porTarefa }` contado pelo dia de São Paulo, e a aba Uso mostra
"Paradas no limite" ("0 hoje · 0 no mês") na tabela e no cartão, com "Ver por tarefa"; o alerta dispara quando
`ia.execucao.no_limite` sobe acima de zero em 15 min, com o parágrafo do runbook.

## Contexto necessário

- `techspec.md` §3 (o índice de `execucao_agente`), §4 (a linha do `uso`), §7c ("Métrica e alerta"), §9 ("Operação, Uso")
- `prd.md` RF7, §9 (a primeira métrica)
- `cenarios.md` §1 (RF7: contagem, fuso, alerta), §2 ("sem ano letivo", a parte do Uso), §5 (Uso)
- `.claude/rules/10` (item 9), `80` (itens 8 e 10), `50` (itens 2a e 5)
- Código: `apps/api/src/operacao/painel/painel.repository.ts:359` (`uso`, `@Unscoped`) e `painel.service.ts:170` (o `agora` e a
  referência); `packages/shared/src/operacao/painel.ts`; `apps/web/src/operacao/pages/Uso.tsx`; um alerta da pasta
  `infra/grafana/alertas/` (`ia-pedido-acima-do-teto.yaml`) e a entrada dele no `docs/runbook.md`
- O `EXPLAIN` da consulta nova vem do `.toSQL()` do repository, com o volume da escola na transação desfeita e o índice parcial da
  `0079` na `Index Cond` (`apps/api/test/painel-uso-ia.plano.int.test.ts` é o molde)

## Subtarefas

- [x] 10.1 — A contagem no `PainelRepository.uso`, pelo índice parcial; o contrato estrito com `noLimite`, e a escola sem ano em curso
  vem com zeros
- [x] 10.2 — A aba Uso: a coluna e o cartão "Paradas no limite", "Ver por tarefa" com o nome da tarefa em português
- [x] 10.3 — `infra/grafana/alertas/ia-execucao-no-limite.yaml` e a entrada no `docs/runbook.md` (ver o Uso por tarefa; concentrado numa
  tarefa, suspender pela aba Funções; conferir troca de modelo, prompt ou preço)
- [x] 10.4 — `docs/interface.md`, a aba Uso
- [x] 10.5 — Testes

## Arquivos previstos

| Arquivo | Novo ou alterado |
|---|---|
| `apps/api/src/operacao/painel/painel.repository.ts` | alterado |
| `apps/api/src/operacao/painel/painel.service.ts` | alterado |
| `apps/api/test/painel-leitura.int.test.ts` | alterado |
| `apps/api/test/painel-uso-ia.plano.int.test.ts` | alterado |
| `apps/api/test/contracts.test.ts` | alterado |
| `packages/shared/src/operacao/painel.ts` | alterado |
| `packages/shared/src/operacao/painel.test.ts` | alterado |
| `apps/web/src/operacao/pages/Uso.tsx` | alterado |
| `apps/web/src/operacao/pages/Uso.test.tsx` | alterado |
| `e2e/operacao-uso.spec.ts` | alterado |
| `e2e/support/painel.ts` | alterado |
| `infra/grafana/alertas/ia-execucao-no-limite.yaml` | novo |
| `docs/runbook.md` | alterado |
| `docs/interface.md` | alterado |

## Testes que provam a regra

| Cenário | Tipo | O que prova | O que distingue | Caso |
|---|---|---|---|---|
| dia 15; A com cortes hoje, no mês e no anterior | integração | `hoje = 2`, `mes = 3` | começo do mês e mês passado | `painel-leitura.int.test.ts` › "no dia 15, A tem 2 hoje e 3 no mês e B, 1…" |
| `falhou` com outro código e `concluida`, em A | integração | não contam | `IA_INDISPONIVEL` hoje | `painel-leitura.int.test.ts` › "no dia 15, A tem 2 hoje e 3 no mês e B, 1…" |
| B com uma cortada hoje | integração | B `hoje = 1`; A não muda | | `painel-leitura.int.test.ts` › "no dia 15, A tem 2 hoje e 3 no mês e B, 1…" |
| `porTarefa` | integração | hoje e mês de cada tarefa | duas tarefas, contagens diferentes | `painel-leitura.int.test.ts` › "no dia 15, A tem 2 hoje e 3 no mês e B, 1…" |
| empate no mês em `porTarefa` | integração | saem na ordem do nome | parada em outra ordem | `painel-leitura.int.test.ts` › "tarefas com o mesmo número no mês saem na ordem do nome…" |
| cortes às 23h50 e 00h10 de São Paulo | integração | dias diferentes | mesmo dia em UTC | `painel-leitura.int.test.ts` › "o dia e o mês são os de São Paulo, pelo relógio do serviço…" |
| classificação cortada | integração | aparece em `porTarefa` | sem pessoa nem ano letivo | `painel-leitura.int.test.ts` › "no dia 15, A tem 2 hoje e 3 no mês e B, 1…" |
| escola sem ano em curso | integração | `noLimite` com zeros, presente | | `painel-leitura.int.test.ts` › "escola sem ano em curso traz `noLimite` com zeros…" |
| relógio do serviço, não `now()` do banco | integração | | cortes num ano futuro | `painel-leitura.int.test.ts` › "o dia e o mês são os de São Paulo, pelo relógio do serviço…" |
| `EXPLAIN` do `.toSQL()` da contagem | integração | índice parcial; escola e `concluida_em` na `Index Cond` | volume conferido antes; `analyze` | `painel-uso-ia.plano.int.test.ts` › "`uso()`: as paradas no limite de cada escola da página…" |
| contrato do Uso com `noLimite` | `contracts.test.ts` | estrito, sem pessoa | | `contracts.test.ts` › "camada-ia 5.0: `GET /v1/operacao/uso`…"; `shared/operacao/painel.test.ts` › "a resposta do uso é estrita…" |
| alerta `ia-execucao-no-limite.yaml` | guarda | entrada no runbook | | `alerta-tem-runbook.test.ts` › "no repositório, cada arquivo…" |
| expressão do alerta | unidade | série da 9.0; escola e tarefa; aumento > 0 em 15 min | | `infra/test/alertas.test.ts` › "são as das Tech Specs…" |
| alerta com um corte e com zero | integração | dispara só com um; volta a normal | | `alerta-da-execucao-no-limite.int.test.ts` › "um corte dispara o alerta…" e "volta ao normal 15 min depois…" |
| "0 hoje · 0 no mês" | e2e `chromebook` e `celular` | na tabela e no cartão de 360 px | uma escola com cortes, outra sem | `operacao-uso.spec.ts` › "Paradas no limite: a escola com cortes e a sem…" |
| "Ver por tarefa" | e2e | nome em português | a chave não aparece | `operacao-uso.spec.ts` › "Paradas no limite: a escola com cortes e a sem…" |
| "Paradas no limite" | unidade de tela | os números da API, tabela e cartão | | `Uso.test.tsx` › "na tabela, os números são os da API…" e "no celular, o cartão diz os mesmos números…" |
| 1366 × 768 e 360 px, linha expandida | e2e | `paginaNaoRola`; no computador, a região "Uso por escola" com `scrollWidth - clientWidth` 0; nada rola de lado | mais de uma tarefa expandida | `operacao-uso.spec.ts` › "Paradas no limite: a escola com cortes e a sem…" |
| números grandes | e2e | inteiros na linha | | `operacao-uso.spec.ts` › "IA 14.4: chamadas, tokens, reais…" |
| estados da tela | unidade de tela | carregando, vazio, erro, com dado | `porTarefa` vazio | `Uso.test.tsx` › "carrega e mostra a tabela…", "o 503 mostra…", "sem escola nenhuma…" e "na tabela, os números são os da API…" (a sem parada) |
| troca de página ou lista recarregada | unidade de tela | a expansão não passa a outra escola | | `Uso.test.tsx` › "abrir as tarefas de uma escola não abre as da outra", "na lista recarregada em outra ordem, o aberto segue a escola…" e "na troca de página, o aberto não passa…" |
| outro operador na mesma aba | e2e | não vê a expansão do primeiro | | `operacao-uso.spec.ts` › "Paradas no limite: o segundo operador na mesma aba…" |
| a leitura do gasto se mede (`TODO.md`, da 8.0) | unidade | uma duração por leitura, a falha por tarefa, série em zero | dá certo, lança e sem execução | `llm-gateway.test.ts` › "a leitura do gasto se mede…"; `infra/test/painel.test.ts` › toda métrica com painel |
| não se aplicam | — | mesma entrada e resposta atrasada (sem leitura nova); concorrência; log | | |

## Como testar

- Contagem: `apps/api/test/painel-leitura.int.test.ts › no dia 15, A tem 2 hoje e 3 no mês e B, 1…`, o fuso em
  `› o dia e o mês são os de São Paulo, pelo relógio do serviço…`, o desempate em `› tarefas com o mesmo número no mês saem na ordem do nome…` e, sem ano,
  `› escola sem ano em curso traz `noLimite` com zeros…`.
- Tela: `Uso.test.tsx › no computador, o dia e o mês de referência estão no cabeçalho…`; e2e
  `e2e/operacao-uso.spec.ts › IA 14.4: chamadas, tokens, reais… ficam inteiros na linha, a 360 e a 1366 px…` e
  `› "Ver meses" abre os 12 meses da escola da linha…` (o expandir com o foco devolvido).
- Alerta: `tools/guardas/alerta-tem-runbook.test.ts › no repositório, cada arquivo de \`infra/grafana/alertas/\` tem entrada…`.
- Comando: `node tools/ci/e2e.ts --manter-ambiente e2e/operacao-uso.spec.ts`.
- Armadilha: o banco de teste tem execuções de outras suítes; filtre pelas escolas que o caso criou, nunca pela lista inteira.
- Telas: `operacao`, `/operacao/uso` (`apps/web/src/operacao/paths.ts:12`), com uma escola com paradas e outra sem; "Ver por tarefa"
  aberto.

## Autoconferência

As 13 perguntas do `task-template.md`:

1. Mutações: a seção abaixo, um bloco por condição da consulta, do contrato, da tela, das métricas e da expressão do alerta.
2. Texto novo ("Paradas no limite", "Ver por tarefa", os nomes das tarefas): `grep` em `e2e/` só acha o spec desta tarefa; "Classificação do material" também aparece em `e2e/operacao-funcoes.spec.ts`, na aba Funções, que não mudou.
3. Segundo dado: B junto de A, o mês anterior, o outro código, a concluída, o dia seguinte, o mês seguinte, a escola sem parada ao lado da com.
4. Nenhuma checagem antes: a rota é a do operador, já coberta; os casos leem pelo `PainelService`.
5. As asserções olham o que o operador vê (número, nome, estado do botão, estado do alerta); o `EXPLAIN` roda o `.toSQL()` de `usoDaPaginaSql`.
6. Guarda nova: nenhuma; a de "alerta tem runbook" ganhou o arquivo nas listas fechadas dela.
7. Comentários e runbook conferidos contra o código (nomes de métrica, evento, funções e o "Reclassificar").
8. Divergências: a tabela abaixo.
9. Peças reusadas: `faixaDoDia`/`faixaDoMes`, o índice da 1.0, `FUNCOES`/`TAREFAS_DE_IA`, `SECONDARY_BUTTON_CLASSES`, `apagarDadosDasEscolas`, o `promtool` da imagem.
10. Concorrência: não se aplica (só leitura; nenhuma operação nova que escreva).
11. Isolamento: `where x.escola_id = e.id`, com o caso de A e B e o bloco que o tira.
12. Guardiões: tenancy (correlação pela escola na consulta `@Unscoped`, já justificada), infra (índice, métricas, alerta, runbook), frontend (quatro estados, 360 px, 24 px, `aria-expanded`), privacy (só número e nome de tarefa; o contrato é estrito), conformidade (nada sobre pessoa).
13. Nenhum número de spec novo medido.

## Fora do escopo desta tarefa

O contador (9.0). A aba Funções (12.0).

## Divergências resolvidas nesta tarefa

| Divergência | Motivo | Onde está na spec (`techspec.md` §, id do `cenarios.md`, documento da seção 11) |
|---|---|---|
| A leitura do gasto (`daExecucao`) ganhou histograma de duração e contador de falha, com dois painéis e sem alerta, que o `10_task.md` não cita | o pedido do Orquestrador: o `TODO.md` (agentes, 8.0 e 9.0) deu o item à 10.0 | `techspec.md` §5, "Ao implementar a 10.0", (d); `cenarios.md` §1, a linha RF2 "A leitura do gasto se mede" |
| O alerta não é só o `increase` em 15 min: soma a série que não existia há 15 min | a série nasce no primeiro corte, e o `increase()` não conta o primeiro ponto (`TODO.md`, agentes, 9.0) | `techspec.md` §5, "Ao implementar a 10.0", (b); `cenarios.md` §1, a linha RF7 "O alerta dispara no primeiro corte" |
| "Ver por tarefa" abre dentro da própria célula (e do cartão), e não numa linha a mais da tabela, como o "expande a linha" da §9 pode ser lido | com a tabela rolada de lado, o que abriu fica à vista; a linha cresce junto | `techspec.md` §5, "Ao implementar a 10.0", (e); `cenarios.md: não descreve` |

## Mutações

--faltando: 8 linhas (25 blocos, 2 motivos)

Cada bloco foi aplicado, com o teste isolado, e deu vermelho (`node tools/processo/mutacoes.ts`, pelo portão).

```mutacao
arquivo: apps/api/src/operacao/painel/painel.repository.ts
teste: apps/api/test/painel-leitura.int.test.ts › no dia 15, A tem 2 hoje
-       no_limite.por_tarefa as "noLimitePorTarefa",
+       '[]'::jsonb as "noLimitePorTarefa",
```

```mutacao
arquivo: apps/api/src/operacao/painel/painel.repository.ts
teste: apps/api/test/painel-leitura.int.test.ts › no dia 15, A tem 2 hoje
-       select coalesce(jsonb_agg(jsonb_build_object('tarefa', t.tarefa, 'hoje', t.hoje, 'mes', t.mes) order by t.mes desc, t.tarefa), '[]'::jsonb) as por_tarefa
+       select coalesce(jsonb_agg(jsonb_build_object('tarefa', t.tarefa, 'hoje', t.hoje, 'mes', t.mes) order by t.tarefa), '[]'::jsonb) as por_tarefa
```

```mutacao
arquivo: apps/api/src/operacao/painel/painel.repository.ts
teste: apps/api/test/painel-leitura.int.test.ts › escola sem ano em curso traz
-       select coalesce(jsonb_agg(jsonb_build_object('tarefa', t.tarefa, 'hoje', t.hoje, 'mes', t.mes) order by t.mes desc, t.tarefa), '[]'::jsonb) as por_tarefa
+       select coalesce(jsonb_agg(jsonb_build_object('tarefa', t.tarefa, 'hoje', t.hoje, 'mes', t.mes) order by t.mes desc, t.tarefa), '[{"tarefa":"turno_do_tutor","hoje":0,"mes":0}]'::jsonb) as por_tarefa
```

```mutacao
arquivo: apps/api/src/operacao/painel/painel.repository.ts
teste: apps/api/test/painel-leitura.int.test.ts › no dia 15, A tem 2 hoje
-         select x.tarefa, count(*)::int as mes, (count(*) filter (where x.concluida_em >= ${hoje.inicio} and x.concluida_em < ${hoje.fim}))::int as hoje
+         select x.tarefa, count(*)::int as mes, (count(*) filter (where x.concluida_em < ${hoje.fim}))::int as hoje
```

```mutacao
arquivo: apps/api/src/operacao/painel/painel.repository.ts
teste: apps/api/test/painel-leitura.int.test.ts › o dia e o mês são os de São Paulo
-         select x.tarefa, count(*)::int as mes, (count(*) filter (where x.concluida_em >= ${hoje.inicio} and x.concluida_em < ${hoje.fim}))::int as hoje
+         select x.tarefa, count(*)::int as mes, (count(*) filter (where x.concluida_em >= ${hoje.inicio}))::int as hoje
```

```mutacao
arquivo: apps/api/src/operacao/painel/painel.repository.ts
teste: apps/api/test/painel-leitura.int.test.ts › no dia 15, A tem 2 hoje
-         where x.escola_id = e.id
+         where x.escola_id is not null
```

```mutacao
arquivo: apps/api/src/operacao/painel/painel.repository.ts
teste: apps/api/test/painel-uso-ia.plano.int.test.ts › as paradas no limite de cada escola da página
-         where x.escola_id = e.id
+         where x.escola_id::text = e.id::text
```

```mutacao
arquivo: apps/api/src/operacao/painel/painel.repository.ts
teste: apps/api/test/painel-leitura.int.test.ts › no dia 15, A tem 2 hoje
-           and x.erro = 'LIMITE_DA_EXECUCAO'
+           and x.erro is not null
```

```mutacao
arquivo: apps/api/src/operacao/painel/painel.repository.ts
teste: apps/api/test/painel-leitura.int.test.ts › no dia 15, A tem 2 hoje
            and x.erro = 'LIMITE_DA_EXECUCAO'
-           and x.concluida_em >= ${mes.inicio}
```

```mutacao
arquivo: apps/api/src/operacao/painel/painel.repository.ts
teste: apps/api/test/painel-leitura.int.test.ts › o dia e o mês são os de São Paulo
            and x.concluida_em >= ${mes.inicio}
-           and x.concluida_em < ${mes.fim}
```

```mutacao
arquivo: apps/api/src/operacao/painel/painel.repository.ts
teste: apps/api/test/painel-leitura.int.test.ts › no dia 15, A tem 2 hoje
-   return { hoje: porTarefa.reduce((soma, tarefa) => soma + tarefa.hoje, 0), mes: porTarefa.reduce((soma, tarefa) => soma + tarefa.mes, 0), porTarefa }
+   return { hoje: porTarefa.reduce((soma, tarefa) => soma + tarefa.mes, 0), mes: porTarefa.reduce((soma, tarefa) => soma + tarefa.mes, 0), porTarefa }
```

```mutacao
arquivo: apps/api/src/operacao/painel/painel.repository.ts
teste: apps/api/test/painel-leitura.int.test.ts › no dia 15, A tem 2 hoje
-   return { hoje: porTarefa.reduce((soma, tarefa) => soma + tarefa.hoje, 0), mes: porTarefa.reduce((soma, tarefa) => soma + tarefa.mes, 0), porTarefa }
+   return { hoje: porTarefa.reduce((soma, tarefa) => soma + tarefa.hoje, 0), mes: porTarefa.reduce((soma, tarefa) => soma + tarefa.hoje, 0), porTarefa }
```

```mutacao
arquivo: apps/api/src/operacao/painel/painel.repository.ts
teste: apps/api/test/painel-leitura.int.test.ts › no dia 15, A tem 2 hoje
-         noLimite: paradasNoLimite(linha.noLimitePorTarefa),
+         noLimite: paradasNoLimite([]),
```

```mutacao
arquivo: packages/shared/src/operacao/painel.ts
teste: packages/shared/src/operacao/painel.test.ts › a resposta do uso é estrita
-   noLimite: paradasNoLimiteDoPainelSchema,
+   noLimite: paradasNoLimiteDoPainelSchema.optional(),
```

```mutacao
arquivo: packages/shared/src/operacao/painel.ts
teste: packages/shared/src/operacao/painel.test.ts › a resposta do uso é estrita
-   porTarefa: z.array(z.strictObject({ tarefa: z.enum(TAREFAS_DE_IA), hoje: contagemSchema, mes: contagemSchema })).max(TAREFAS_DE_IA.length),
+   porTarefa: z.array(z.strictObject({ tarefa: z.enum(TAREFAS_DE_IA), hoje: contagemSchema, mes: contagemSchema })),
```

```mutacao
arquivo: packages/shared/src/operacao/painel.ts
teste: packages/shared/src/operacao/painel.test.ts › a resposta do uso é estrita
-   porTarefa: z.array(z.strictObject({ tarefa: z.enum(TAREFAS_DE_IA), hoje: contagemSchema, mes: contagemSchema })).max(TAREFAS_DE_IA.length),
+   porTarefa: z.array(z.strictObject({ tarefa: z.string(), hoje: contagemSchema, mes: contagemSchema })).max(TAREFAS_DE_IA.length),
```

```mutacao
arquivo: apps/web/src/operacao/components/ParadasNoLimite.tsx
teste: apps/web/src/operacao/pages/Uso.test.tsx › na tabela, os números são os da API
-       {noLimite.porTarefa.length > 0 && (
+       {noLimite.porTarefa.length >= 0 && (
```

```mutacao
arquivo: apps/web/src/operacao/components/ParadasNoLimite.tsx
teste: apps/web/src/operacao/pages/Uso.test.tsx › na tabela, os números são os da API
-         <button type="button" aria-expanded={aberta} aria-controls={id} onClick={() => definirAberta(!aberta)} className={`${SECONDARY_BUTTON_CLASSES} mt-1 gap-1 whitespace-nowrap`}>
+         <button type="button" aria-expanded={aberta} aria-controls={id} onClick={() => definirAberta(true)} className={`${SECONDARY_BUTTON_CLASSES} mt-1 gap-1 whitespace-nowrap`}>
```

```mutacao
arquivo: apps/web/src/operacao/components/ParadasNoLimite.tsx
teste: apps/web/src/operacao/pages/Uso.test.tsx › na tabela, os números são os da API
-       <ul id={id} hidden={!aberta} className="mt-2 flex flex-col gap-1 font-normal">
+       <ul id={id} hidden={false} className="mt-2 flex flex-col gap-1 font-normal">
```

```mutacao
arquivo: packages/core/src/ia/llm-gateway.ts
teste: packages/core/src/ia/llm-gateway.test.ts › a leitura do gasto se mede
        const tipo = pedido.tarefa.nome
-       this.falhasDaLeituraDoGasto?.add(1, { tarefa: tipo })
```

```mutacao
arquivo: packages/core/src/ia/llm-gateway.ts
teste: packages/core/src/ia/llm-gateway.test.ts › a leitura do gasto se mede
      } finally {
-       this.duracaoDaLeituraDoGasto?.record((performance.now() - inicioDaLeitura) / 1_000)
```

```mutacao
arquivo: packages/core/src/ia/llm-gateway.ts
teste: packages/core/src/ia/llm-gateway.test.ts › a leitura do gasto se mede
    for (const tarefa of TAREFAS_DE_IA) pedidosAcimaDoTeto.add(0, { tarefa })
-   for (const tarefa of TAREFAS_DE_IA) falhasDaLeituraDoGasto.add(0, { tarefa })
```

```mutacao
arquivo: infra/grafana/alertas/ia-execucao-no-limite.yaml
teste: infra/test/alerta-da-execucao-no-limite.int.test.ts › volta ao normal 15 min depois
-               expr: 'sum by (escola_id, tarefa) ((increase(ia_execucao_no_limite_total[15m]) > 0) or (ia_execucao_no_limite_total unless ia_execucao_no_limite_total offset 15m))'
+               expr: 'sum by (escola_id, tarefa) (increase(ia_execucao_no_limite_total[15m]) > 0)'
```

```mutacao
arquivo: apps/api/src/operacao/painel/painel.repository.ts
teste: apps/api/test/painel-leitura.int.test.ts › tarefas com o mesmo número no mês
-       select coalesce(jsonb_agg(jsonb_build_object('tarefa', t.tarefa, 'hoje', t.hoje, 'mes', t.mes) order by t.mes desc, t.tarefa), '[]'::jsonb) as por_tarefa
+       select coalesce(jsonb_agg(jsonb_build_object('tarefa', t.tarefa, 'hoje', t.hoje, 'mes', t.mes) order by t.mes desc, t.tarefa desc), '[]'::jsonb) as por_tarefa
```

```mutacao
arquivo: apps/web/src/operacao/pages/Uso.tsx
teste: apps/web/src/operacao/pages/Uso.test.tsx › na lista recarregada em outra ordem
-             <tr key={escola.id} className="h-16 border-b-2 border-borda last:border-b-0">
+             <tr key={escolas.indexOf(escola)} className="h-16 border-b-2 border-borda last:border-b-0">
```

Sem bloco, na moldura: o `relative` da tabela e o `ml-auto` do cartão são classes de leiaute, sem condição. O `relative` é provado pelo e2e "Paradas no limite: a escola com cortes e a sem…", que no computador ficou vermelho antes dele (a região sobrava 940 px).

Sem bloco, na consulta: `left join lateral (`, `from (`, `from execucao_agente as x`, `group by x.tarefa`, `) as t` e `) as no_limite on true` são a estrutura do SQL, e tirar qualquer uma deixa a consulta inválida (erro, e não asserção); o que ela lê e correlaciona está nos blocos acima (`where x.escola_id = e.id`, as faixas e o código).
Sem bloco, na tela: a classe `rotate-180` do `ChevronDown` é enfeite (`aria-hidden`); quem diz que abriu é o `aria-expanded`, e a lista, o `hidden`, com bloco. O termo `(` da linha do `&&` é a abertura do JSX, e não uma condição.

## Recomendações sem aplicar

Da ordem da 1ª rodada (`.processo/ordens/10_task-r1.md`), como está; as linhas com destino `TODO.md` estão lá, em "Da agentes, tarefa 10.0".

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| `tenancy-guardian` 1ª | O módulo do painel já tem três `Unscoped(`; levar à retro se a leitura entre escolas deveria ficar num ponto único (regra 10, item 9) | `TODO.md`, para a retro: vem de antes desta tarefa |
| `privacy-guardian` 1ª | O `summary` do alerta leva o `escola_id` à notificação do Grafana; se a notificação sair para canal de terceiro, confirmar que ele pode receber o id (vale também para os alertas da 9.0) | `TODO.md`: não há ação enquanto não houver canal de terceiro |
| `infra-guardian` 1ª | A falha da leitura do gasto (`ia.gasto.leitura_falhas`) só tem painel; conferir se o alerta de banco fora ou de erro da IA já cobre e, se não, registrar um alerta próprio com parágrafo no runbook | `TODO.md`: a falta de alerta é a divergência registrada da tarefa; o registro diz o que conferir |
| `infra-guardian` 1ª | O `EXPLAIN` só roda com `vacuum (analyze)`; a asserção cobre só os nós que usam o índice | Recusada: o revisor diz "está correto hoje. Fica como observação, sem ação exigida" |
| `conformidade-reviewer` 1ª | Se "Resposta do Tutor" nesta contagem um dia chegar à coordenação, o texto precisa dizer que é falha técnica, não uso nem dificuldade do aluno | `TODO.md`: hoje a tela é só do operador (D76) |
| `revisor-geral` 1ª | A tabela "Tarefa na aba Uso → Função" do `docs/runbook.md` repete `FUNCAO_DA_TAREFA_DE_IA` e `NOME_DA_TAREFA_DE_IA` e pode ficar desatualizada | `TODO.md`, para quem acrescentar a próxima tarefa de IA |

Da 2ª rodada (`.processo/ordens/10_task-r2.md`), como está.

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| `infra-guardian`, `revisor-geral` e `test-engineer` 2ª | `ultimaAvaliacao`, em `infra/test/alerta-da-execucao-no-limite.int.test.ts`, lê o `json()` sem conferir `resposta.ok`: com o Grafana em erro, a falha aparece como erro de leitura | `TODO.md`: quem tocar o teste do alerta |
| `frontend-reviewer` 2ª | Com a tabela rolada à direita, o nome da escola sai da vista; fixar a primeira coluna (`sticky left-0` com fundo) no `<th scope="row">` e no cabeçalho "Escola", em `apps/web/src/operacao/pages/Uso.tsx` | `TODO.md`: quem mexer na tabela do Uso |
| `frontend-reviewer` 2ª | "Sistema" passa da borda do botão marcado no seletor de aparência | Já está no `TODO.md` (l. 6102, citada pelo revisor): anterior a esta tarefa |
| `test-engineer` 2ª | O bloco do desempate troca `t.tarefa` por `desc` e não o remove; um segundo bloco que apague `, t.tarefa` mostraria se o teste pega, e se não pegar, uma quarta tarefa ajudaria | `TODO.md`: quem mexer na contagem do Uso |
| `test-engineer` 2ª | A chave `escola.id` do `<li>` dos cartões no celular não tem caso: o teste novo só renderiza a tabela | `TODO.md`: quem mexer nos cartões do Uso |
| `revisor-geral` 2ª | As fotos `uso-ver-por-tarefa--computador.png` e `uso-ver-por-tarefa-rolada-a-direita--computador.png` são iguais | Recusada: é da foto da Mesa, e não do código da tarefa |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-12-18 09:07:21 | 2026-12-18 09:07:48 | `tenancy-guardian` | 1 | APROVADO | a72639a062af74e1e |
| 2026-12-18 09:07:40 | 2026-12-18 09:08:12 | `privacy-guardian` | 1 | APROVADO | abc08febca1d757de |
| 2026-12-18 09:07:28 | 2026-12-18 09:08:19 | `infra-guardian` | 1 | APROVADO | af9ded1f7a91b1bab |
| 2026-12-18 09:07:46 | 2026-12-18 09:08:20 | `conformidade-reviewer` | 1 | APROVADO | a1492fa4033388a93 |
| 2026-12-18 09:07:34 | 2026-12-18 09:09:35 | `frontend-reviewer` | 1 | AJUSTES NECESSÁRIOS | a89794fb607d3d52e |
| 2026-12-18 09:07:59 | 2026-12-18 09:09:40 | `revisor-geral` | 1 | APROVADO | ac97bd4e04e4b9174 |
| 2026-12-18 09:07:53 | 2026-12-18 09:09:45 | `test-engineer` | 1 | APROVADO | ac003520b94e0944c |
| 2026-12-18 09:36:05 | 2026-12-18 09:36:19 | `tenancy-guardian` | 2 | APROVADO | a43db7a7c956005af |
| 2026-12-18 09:36:12 | 2026-12-18 09:36:30 | `infra-guardian` | 2 | APROVADO | ac99bed7330af4988 |
| 2026-12-18 09:36:30 | 2026-12-18 09:36:54 | `privacy-guardian` | 2 | APROVADO | af25fb91f2dbb5d29 |
| 2026-12-18 09:36:37 | 2026-12-18 09:37:02 | `conformidade-reviewer` | 2 | APROVADO | aa2cf714564d3e176 |
| 2026-12-18 09:36:23 | 2026-12-18 09:37:09 | `frontend-reviewer` | 2 | APROVADO | af9e44e30695d4788 |
| 2026-12-18 09:36:51 | 2026-12-18 09:37:29 | `revisor-geral` | 2 | APROVADO | a02b0804e5c316496 |
| 2026-12-18 09:36:44 | 2026-12-18 09:38:06 | `test-engineer` | 2 | APROVADO | a8a95f2bc898433e5 |
