# Correção — a guarda de quem escreve na entrega não conhece a escrita da recorreção no `core`

**Origem:** esteira run 46809863442 (`gh run view 46809863442 --log-failed`), job `integração 1/3`: `apps/api/src/entrega/entrega.int.test.ts:370`, o caso "fora de teste, só a rota de decidir chega ao repository que decide". Veio da tarefa 4.0 (`4c9111a2`, "Faz o \"Corrigir de novo\" recorrigir o lote pelo gabarito efetivo").
**Subagentes obrigatórios:** `test-engineer`, `conformidade-reviewer`, `tenancy-guardian`, `privacy-guardian`, `infra-guardian`
<!-- `conformidade-reviewer` e `tenancy-guardian` vieram do PEDIDO do Orquestrador; `test-engineer` é obrigatório em toda correção; `privacy-guardian` e `infra-guardian` vieram do `portao-local.ts revisores`, que lista quem o caminho pede. -->

Só muda arquivo de teste (`apps/api/src/entrega/entrega.int.test.ts`): nenhum código de produção, nenhuma migration. A cláusula nova do teste tem o seu bloco em "Mutações".

## Sintoma

```
FAIL |integracao| apps/api/src/entrega/entrega.int.test.ts > entregas > só uma pessoa decide > fora de teste, só a rota de decidir chega ao repository que decide: nenhum job, agendador ou execução o chama
AssertionError: expected [ Array(1) ] to deeply equal []
+   "packages/core/src/atividade/correcao-de-objetiva.repository.ts",
 ❯ apps/api/src/entrega/entrega.int.test.ts:370
```

Na esteira, 1 falha em 1486 casos do job.

## Fora desta correção

Nada.

## Causa

A tarefa 4.0 criou `CorrecaoDeObjetivaRepository.recalcularLote`, que faz `.update(entrega)` em `packages/core/src/atividade/correcao-de-objetiva.repository.ts`. O lugar é o do desenho: a Tech Spec põe o `corrigirLote` em `packages/core/src/atividade` (seção 2), e o pendente desatualizado é recalculado no lugar (seção 5.2); a rotina do worker que encerra a prova vencida roda o mesmo miolo e não importa `apps/api`. A guarda é uma lista fechada por pasta (só `apps/api/src/entrega/` e `apps/api/src/atividade/`) e não foi atualizada na 4.0: o arquivo de teste não estava entre os alvos do portão da tarefa.

Não há defeito de produção: a escrita grava só `gabarito`, e só no lote `pendente` (o `where` repete o estado). Não toca `estado`, `decidida_por` nem `decidida_em`.

## Teste que reproduz

`apps/api/src/entrega/entrega.int.test.ts › fora de teste, só a rota de decidir chega ao repository que decide: nenhum job, agendador ou execução o chama` — o próprio teste. Vermelho antes da mudança (a saída acima, reproduzida na máquina com `npx vitest run --project integracao apps/api/src/entrega/entrega.int.test.ts -t "só a rota de decidir"`) e verde depois.

## Correção

Só o teste. A lista do que escreve na entrega fora das duas pastas da API passa a ser exatamente um arquivo, o repository da correção de objetiva no `core` (`toEqual([doNucleo])`, não um prefixo de pasta: outro arquivo do `core`, do worker ou do despachante continua reprovando). E, para a entrada na lista não abrir o que a guarda protege, o caso passa a exigir que o arquivo escreva na entrega **uma vez só** e que o `.set` seja **só** `gabarito: [...gabarito]`: um segundo `update`, um campo a mais (`estado`, `decididaPor`) ou um `.set` com variável reprovam.

## Mutações

`--faltando`: 0 linhas (1 blocos, 0 motivos). O diff só altera o arquivo de teste.

A cláusula nova: o repository do `core` passando a aprovar o lote junto com o recálculo.

```mutacao
arquivo: packages/core/src/atividade/correcao-de-objetiva.repository.ts
teste: apps/api/src/entrega/entrega.int.test.ts › fora de teste, só a rota de decidir chega ao repository que decide: nenhum job, agendador ou execução o chama
falha: toEqual(['gabarito: [...gabarito]'])
-      .set({ gabarito: [...gabarito] })
+      .set({ gabarito: [...gabarito], estado: 'aprovada' })
```

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| `tenancy-guardian` 1ª, `privacy-guardian` 1ª, `infra-guardian` 1ª, `conformidade-reviewer` 1ª, `test-engineer` 1ª | A guarda de quem escreve na entrega só acha o texto literal `.update(entrega)`: não pega alias (`update(schema.entrega)`, `const e = entrega`, `import { entrega as lote }`), `.update( entrega )` com espaço, `sql` cru / `db.execute` com `update entrega` (o `infra-guardian` sugere o padrão `/update\s+"?entrega"?\b/iu`), nem `.insert(entrega)` com `estado: 'aprovada'` (o `createLote` do `core` conta com o default `pendente`); alternativa: provar no banco que o lote nasce `pendente` sem autor de decisão | `TODO.md`, e fica para a retro e a validação: limite anterior a esta correção; cada padrão novo é cláusula nova de guarda, com mutação própria, e não é o defeito que a esteira apontou |
| `test-engineer` 1ª | Confirmar que algum teste da 4.0 cobre o filtro `estado = 'pendente'` do `recalcularLote`, e criar se não houver | Recusada: já coberto por `apps/api/src/atividade/correcao/recorrecao.int.test.ts`, caso "`recalcularLote` só recalcula o pendente da aplicação pedida, no contexto da dona: escola, ano, aplicação, id e estado errados lançam, e nada muda" (o `aprovadoDeX` lança, e lotes e correções ficam como antes) |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-12-02 03:26:15 | 2026-12-02 03:26:30 | `tenancy-guardian` | 1 | APROVADO | aa2455988e3d63a4a |
| 2026-12-02 03:26:16 | 2026-12-02 03:26:35 | `privacy-guardian` | 1 | APROVADO | a3ff7f38d938f81ee |
| 2026-12-02 03:26:17 | 2026-12-02 03:26:50 | `infra-guardian` | 1 | APROVADO | ac7acb2a203064a22 |
| 2026-12-02 03:26:14 | 2026-12-02 03:26:55 | `conformidade-reviewer` | 1 | APROVADO | a992dc143d50808f9 |
| 2026-12-02 03:26:13 | 2026-12-02 03:27:01 | `test-engineer` | 1 | APROVADO | aa697f6738531e964 |
| 2026-12-02 03:37:47 | 2026-12-02 03:38:05 | `test-engineer` | 2 | APROVADO | acfa1f804985c5893 |
