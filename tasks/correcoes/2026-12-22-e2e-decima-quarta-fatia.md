# Correção — com os 20 casos de e2e da 5.0 de `chat-e-ferramentas-professor` a suíte vai a 2576 e a maior das 13 fatias passa do teto de 197 casos

**Origem:** pedido do Orquestrador em 22/12/2026, no teste `tools/ci/esteira.test.ts › o teto do e2e cobre a suíte que existe`, com o remédio do `docs/runbook.md`, "Esteira vermelha no e2e", e o precedente de `tasks/correcoes/2026-12-06-e2e-decima-terceira-fatia.md`.
**Subagentes obrigatórios:** `infra-guardian`, `privacy-guardian`, `revisor-geral`, `test-engineer`, `tenancy-guardian`, `conformidade-reviewer`
<!-- `infra-guardian`, `privacy-guardian`, `revisor-geral` e `test-engineer` vieram no PEDIDO do Orquestrador. `revisor-geral` entra também pela regra do passo 5 de `corrigir`: a correção toca `.github/` (`ci.yml`) e `tools/processo/` (`esteira.ts`). `tenancy-guardian` e `conformidade-reviewer` entram porque `portao-local.ts revisores` lê a árvore inteira, com os arquivos da 5.0 (seção "Fora desta correção"), e não porque esta correção toque tenant ou conformidade: o que há para auditar aqui é só `.github/`, `tools/processo/esteira.ts`, `README.md`, `docs/runbook.md` e este documento. -->

## Sintoma

Com os e2e da 5.0 na árvore, `npx playwright test --list` conta 2576 casos (o HEAD exportado sozinho conta 2556), a maior das treze fatias fica com 199, uns 28 min no runner, acima dos 27 min (60% do teto de 45): `tools/ci/esteira.test.ts › o teto do e2e cobre a suíte que existe, fatia a fatia e com folga` reprova.

## Fora desta correção

Os arquivos da 5.0 de `chat-e-ferramentas-professor` ficam na árvore e não entram na revisão nem no commit desta correção:

```
apps/web/src/areas/professor/assistente/CaixaDoAssistente.tsx
apps/web/src/areas/professor/assistente/Conversa.test.tsx
apps/web/src/areas/professor/assistente/Conversa.tsx
apps/web/src/areas/professor/assistente/api/assistente-e-entregas.test.ts
apps/web/src/areas/professor/assistente/api/assistente.ts
apps/web/src/areas/professor/assistente/memoria-do-professor.ts
apps/web/src/areas/professor/inicio/Home.test.tsx
apps/web/src/areas/professor/inicio/Home.tsx
apps/web/src/areas/professor/routes.tsx
apps/web/src/areas/titulo-das-telas.test.tsx
apps/web/src/components/ui/Page.tsx
apps/web/src/paths.ts
docs/interface.md
docs/roteiro-da-demonstracao.md
e2e/a2-assistente.spec.ts
e2e/professor-conversa.spec.ts
e2e/professor-ferramentas.spec.ts
e2e/professor-lugares.spec.ts
e2e/professor-sino.spec.ts
e2e/support/assistente.ts
e2e/support/seed.ts
tasks/prd-chat-e-ferramentas-professor/5_task.md
tasks/prd-chat-e-ferramentas-professor/cenarios.md
tasks/prd-chat-e-ferramentas-professor/techspec.md
```

## Causa

**Da suíte, não de uma tarefa.** O Playwright reparte os casos por contagem e o teste mede, por fatia, `4 min fixos + casos × 7 s` contra 60% do `timeout-minutes` de 45 (27 min; em casos, 197 por fatia, 2561 no total em treze). O HEAD sozinho tem 2556 casos: 197 na maior fatia, no limite. A 5.0 soma 20 e a maior passa a 199. O remédio não é subir o `timeout-minutes` nem baixar as constantes de `tools/ci/prazo-do-e2e.ts`: o runbook diz que é acrescentar a fatia. O total de fatias está escrito em quatro lugares: a matriz, o `name` do job e o `--shard` do passo em `.github/workflows/ci.yml`, e `FATIAS_DO_E2E` em `tools/processo/esteira.ts`, que o censo lê.

## Teste que reproduz

`tools/ci/esteira.test.ts › o teto do e2e cobre a suíte que existe, fatia a fatia e com folga`: vermelho antes (rodado isolado em 22/12/2026 com a árvore da 5.0: "a fatia 1 de 13 do e2e tem 199 casos, uns 28 min", `expected 28 to be less than or equal to 27`), verde depois. Nenhum teste novo: é ele a regra, e a correção muda o que ele lê.

**Portão:** o primeiro (madrugada de 23/12/2026) ficou vermelho em 4 casos de `e2e/professor-ferramentas.spec.ts` (linhas 198, 285, 374 e 499), só no projeto `celular`: a entrada ou a tela não montou no prazo (15 a 20 s). O spec é da 5.0, fora desta correção. Rodado sozinho em seguida, passou 32 de 32; o segundo portão passou os 88 casos de e2e. A causa não foi provada: a máquina estava com carga perto de 11 quando o spec rodou sozinho, com outras linhas trabalhando.

## Correção

`.github/workflows/ci.yml`, job `e2e`: a matriz passa de `[1 … 13]` para `[1 … 14]`, e o `/13` do `name` do job e do passo `npm run ci:e2e -- --shard=${{ matrix.fatia }}/13` passa a `/14`. `tools/processo/esteira.ts`: `FATIAS_DO_E2E` ganha o 14. `docs/runbook.md` ("Esteira vermelha no e2e") e `README.md` (a linha do `npm run ci:e2e`) deixam de dizer treze e `<i>/13`: dizem catorze e `<i>/14`; o runbook acrescenta a data e a conta da décima quarta (2556 casos no HEAD, 2576 com a 5.0: 199 por fatia em treze, uns 28 min, acima de 27; 184 em catorze, uns 26 min) e a margem até a décima quinta (2758 casos no total em catorze fatias, 182 a mais que os 2576 de hoje). Nada mais muda no job: o teto de cada fatia continua 45 min, o `fail-fast` continua `false`, o artefato do traço continua um por fatia (`traco-do-e2e-<i>`).

O que a décima quarta fatia custa: um job a mais por push (uns 4 min fixos de preparo, compose e navegador). Cada push passa de 22 para 23 jobs (1 `verificar`, 2 de unidade, 3 de integração, 3 de infra, 14 de e2e). Se o plano do GitHub da organização limitar a 20 jobs simultâneos (o plano não foi conferido), parte já espera na fila, e a fatia nova aumenta essa espera.

Avisos para o relatório ao Orquestrador: o push de um commit que altera `.github/workflows/` exige o escopo `workflow` no token do gh; se houver proteção de branch exigindo `e2e N/13`, a lista troca para `1/14` a `14/14` (configuração fora do repositório); depois do merge, os jobs das execuções antigas se chamam `e2e <i>/13` e não contam como verdes (`prefixoDoJobDeE2e` procura `e2e <i>/14 `), então o censo responde `sem-verde`, com código de saída 2, até a primeira execução verde com catorze (passageiro, sem defeito); o item (e) do `TODO.md` (X3, validação) ainda diz "treze fatias" e "2561 casos": é do Orquestrador; os 4 vermelhos de `e2e/professor-ferramentas.spec.ts` (linhas 198, 285, 374 e 499, só no `celular`) do primeiro portão ficaram sem causa provada (parágrafo "Portão", acima): são da 5.0 e não bloqueiam esta correção, mas o `docs/runbook.md` ("Esteira vermelha no e2e", regra 40, D52) manda tratar como defeito o vermelho que não reproduz, e por isso o caso precisa ir à 5.0 ou ao `TODO.md`, com esta evidência, antes do commit da 5.0.

## Mutações

`--faltando`: 72 linhas (0 blocos, 1 motivo). Motivo: as 72 são de `apps/`, dos arquivos da 5.0 listados em "Fora desta correção"; o diff desta correção não acrescenta linha de produção com condição.

Cada bloco desfaz um dos quatro lugares em que o total de fatias está escrito.

**Nota sobre o primeiro bloco (a matriz):** o vermelho por `toBeLessThanOrEqual(limite)` depende dos e2e da 5.0 estarem na árvore. Com a correção commitada sozinha, o HEAD tem 2556 casos: voltar a matriz para 13 dá 197 por fatia, no limite e não acima dele, e esse teste não fica vermelho por esse motivo. A cláusula continua protegida nesse estado, porque os testes dos outros três blocos pegam a divergência com o `/14`.

```mutacao
arquivo: .github/workflows/ci.yml
teste: tools/ci/esteira.test.ts › o teto do e2e cobre a suíte que existe
falha: toBeLessThanOrEqual(limite)
-        fatia: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14]
+        fatia: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13]
```

```mutacao
arquivo: .github/workflows/ci.yml
teste: tools/ci/esteira.test.ts › tem os jobs verificar, unidade, integracao, infra e e2e
-      - run: npm run ci:e2e -- --shard=${{ matrix.fatia }}/14
+      - run: npm run ci:e2e -- --shard=${{ matrix.fatia }}/13
```

```mutacao
arquivo: .github/workflows/ci.yml
teste: tools/ci/esteira.test.ts › o e2e roda em fatias que não se cancelam
-    name: e2e ${{ matrix.fatia }}/14 (compose completo e Playwright)
+    name: e2e ${{ matrix.fatia }}/13 (compose completo e Playwright)
```

```mutacao
arquivo: tools/processo/esteira.ts
teste: tools/ci/esteira.test.ts › o relatório do censo sobe também na execução verde
-export const FATIAS_DO_E2E = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14] as const
+export const FATIAS_DO_E2E = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13] as const
```

## Recomendações sem aplicar

Da 1ª rodada (`.processo/ordens/2026-12-22-e2e-decima-quarta-fatia-r1.md`):

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| `revisor-geral` 1ª, `test-engineer` 1ª, `infra-guardian` 1ª | `TODO.md:1957`, item (e), ainda diz "treze fatias" e "2561 casos" | `TODO.md`, pelo Orquestrador: já está nos avisos do documento |
| `revisor-geral` 1ª | A margem de 182 casos encolhe a cada spec; a fatia calculada pela conta evitaria repetir a correção | Já está aberto em `TODO.md:3417` (F4, retro, M4) |
| `tenancy-guardian` 1ª, `conformidade-reviewer` 1ª, `test-engineer` 1ª | `tools/ci/scripts.test.ts:364` e `:371` usam `--shard=2/13` como exemplo | A próxima tarefa ou correção que tocar `tools/ci/scripts.test.ts`: o arquivo está fora desta correção, e o valor é de exemplo, sem efeito na cobertura |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-12-23 00:30:24 | 2026-12-23 00:31:14 | `revisor-geral` | 1 | APROVADO | aaa36c76a2a804d87 |
| 2026-12-23 00:30:23 | 2026-12-23 00:31:25 | `privacy-guardian` | 1 | APROVADO | a6a13f970e7cec975 |
| 2026-12-23 00:30:28 | 2026-12-23 00:31:29 | `tenancy-guardian` | 1 | APROVADO | a2229c27ccb2874b4 |
| 2026-12-23 00:30:29 | 2026-12-23 00:31:35 | `conformidade-reviewer` | 1 | APROVADO | a2fe512baa3249071 |
| 2026-12-23 00:30:26 | 2026-12-23 00:31:48 | `test-engineer` | 1 | APROVADO | a6fbf230a814412d8 |
| 2026-12-23 00:30:21 | 2026-12-23 00:31:49 | `infra-guardian` | 1 | APROVADO | a8de8cd7f4eed8197 |
