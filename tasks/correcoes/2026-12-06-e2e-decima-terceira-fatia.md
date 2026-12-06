# Correção — com `e2e/aluno-discursiva.spec.ts` (20 casos) a suíte do e2e vai a 2384 e cada uma das 12 fatias passa do teto de 197 casos

**Origem:** portão da 12.0 de `discursiva-e-redacao`, no teste `tools/ci/esteira.test.ts › o teto do e2e cobre a suíte que existe`; pedido do Orquestrador em 06/12/2026, com o remédio do `docs/runbook.md`, "Esteira vermelha no e2e", e o precedente de `tasks/correcoes/2026-11-28-e2e-decima-segunda-fatia.md`.
**Subagentes obrigatórios:** `infra-guardian`, `privacy-guardian`, `revisor-geral`, `test-engineer`, `tenancy-guardian`, `conformidade-reviewer`
<!-- Os quatro vieram no PEDIDO do Orquestrador. `revisor-geral` entra também pela regra do passo 5 de `corrigir`: a correção toca `.github/` (`ci.yml`) e `tools/processo/` (`esteira.ts`). `privacy-guardian` entra por caminho (`.github/`). test-engineer é obrigatório em toda correção. A correção não toca `apps/` nem `packages/`. `tenancy-guardian` e `conformidade-reviewer` entram porque `portao-local.ts revisores` lê a árvore inteira, com os arquivos da 12.0 de `apps/web` (seção "Fora desta correção"), e não porque esta correção toque tenant ou conformidade: o que há para auditar aqui é só `.github/`, `tools/processo/esteira.ts`, `README.md`, `docs/runbook.md` e este documento. -->

## Sintoma

Com o spec da 12.0 na árvore, a suíte do Playwright passa de 2364 casos commitados para 2384 (`npx playwright test --list`, dois projetos; `e2e/aluno-discursiva.spec.ts` tem 20, 10 em cada projeto), e a maior das doze fatias fica com 199 casos, uns 28 min no runner, acima dos 27 min (60% do teto de 45): `tools/ci/esteira.test.ts › o teto do e2e cobre a suíte que existe, fatia a fatia e com folga` reprova.

## Fora desta correção

Os arquivos da 12.0 de `discursiva-e-redacao` ficam na árvore e não entram na revisão nem no commit desta correção:

```
apps/web/src/api/atividades-do-aluno.ts
apps/web/src/api/espelho-da-fila.test.ts
apps/web/src/api/espelho-da-fila.ts
apps/web/src/areas/aluno/Atividade.tsx
apps/web/src/areas/aluno/ProvaEmFoco.test.tsx
apps/web/src/areas/aluno/ProvaEmFoco.tsx
apps/web/src/areas/aluno/atividade.test.ts
apps/web/src/areas/aluno/atividade.ts
apps/web/src/areas/aluno/fila-de-respostas.ts
docs/interface.md
docs/lgpd.md
e2e/support/aluno.ts
packages/shared/src/atividade/prova.ts
packages/shared/src/index.ts
tasks/prd-discursiva-e-redacao/12_task.md
tasks/prd-discursiva-e-redacao/cenarios.md
tasks/prd-discursiva-e-redacao/techspec.md
apps/web/src/areas/aluno/discursiva/RespostaDiscursiva.test.tsx
apps/web/src/areas/aluno/discursiva/RespostaDiscursiva.tsx
apps/web/src/areas/aluno/discursiva/resposta-discursiva.test.ts
apps/web/src/areas/aluno/discursiva/resposta-discursiva.ts
e2e/aluno-discursiva.spec.ts
```

Na retomada de 06/12/2026 o Orquestrador mandou consertar, **só nos arquivos da 12.0** e fora desta revisão e deste commit, os dois vermelhos do portão da unidade que eles causavam: os quatro arquivos novos de resposta discursiva foram para `apps/web/src/areas/aluno/discursiva/` (`tools/guardas/tamanho-das-pastas.test.ts`, 25 arquivos de produção por pasta), os imports de `Atividade.tsx`, `ProvaEmFoco.tsx` e `fila-de-respostas.ts` e os caminhos de `12_task.md` seguiram, e `erroDaApi`, `Relogio` e o literal `'Tema'` saíram dos arquivos (`apiError`, `Clock`, `/^Tema$/`; `tools/renomear/restos.test.ts`).

## Causa

**Da suíte, não de uma tarefa.** O Playwright reparte os casos por contagem e o teste mede, por fatia, `4 min fixos + casos × 7 s` contra 60% do `timeout-minutes` de 45 (27 min; em casos, 197 por fatia, 2364 no total em doze). O HEAD sozinho tem 2364 casos: 197 na maior fatia, uns 27 min, no limite. A 12.0 soma 20 e a maior passa a 199, uns 28 min. O remédio não é subir o `timeout-minutes` nem baixar as constantes de `tools/ci/prazo-do-e2e.ts`: o runbook diz que é acrescentar a fatia. O total de fatias está escrito em quatro lugares: a matriz, o `name` do job e o `--shard` do passo em `.github/workflows/ci.yml`, e `FATIAS_DO_E2E` em `tools/processo/esteira.ts`, que o censo lê.

## Teste que reproduz

`tools/ci/esteira.test.ts › o teto do e2e cobre a suíte que existe, fatia a fatia e com folga`: vermelho antes (rodado isolado em 06/12/2026 com a árvore da 12.0, a fatia 1 de 12 acima do limite de 27 min), verde depois. Nenhum teste novo: é ele a regra, e a correção muda o que ele lê.

## Correção

`.github/workflows/ci.yml`, job `e2e`: a matriz passa de `[1 … 12]` para `[1 … 13]`, e o `/12` do `name` do job e do passo `npm run ci:e2e -- --shard=${{ matrix.fatia }}/12` passa a `/13`. `tools/processo/esteira.ts`: `FATIAS_DO_E2E` ganha o 13. `docs/runbook.md` ("Esteira vermelha no e2e") e `README.md` (a linha do `npm run ci:e2e`) deixam de dizer doze e `<i>/12`: dizem treze e `<i>/13`; o runbook acrescenta a data e a conta da décima terceira (2364 casos no HEAD, 2384 com a 12.0: 199 por fatia em doze, uns 28 min, acima de 27; 184 em treze, uns 26 min) e a margem até a décima quarta (2561 casos no total em treze fatias, 177 a mais que os 2384 de hoje). O runbook é lido pela guarda `alerta-tem-runbook`, e por isso conta como código. Nada mais muda no job: o teto de cada fatia continua 45 min, o `fail-fast` continua `false`, o artefato do traço continua um por fatia (`traco-do-e2e-<i>`).

O que a décima terceira fatia custa: um job a mais por push (uns 4 min fixos de preparo, compose e navegador).

Avisos para o relatório ao Orquestrador: o push de um commit que altera `.github/workflows/` exige o escopo `workflow` no token do gh; se houver proteção de branch exigindo `e2e N/12`, a lista troca para `1/13` a `13/13` (configuração fora do repositório); depois do merge, a última execução verde terá só doze artefatos de censo e o censo responde "incompleto" com a fatia 13 faltando, até a primeira execução verde com treze (passageiro, sem defeito); o item (e) do `TODO.md` (X3, validação) ainda diz "doze fatias" e "2364 casos": é do Orquestrador.

## Mutações

Cada bloco desfaz um dos quatro lugares em que o total de fatias está escrito.

**Nota sobre o primeiro bloco (a matriz):** o vermelho por `toBeLessThanOrEqual(limite)` depende de `e2e/aluno-discursiva.spec.ts`, da 12.0, estar na árvore. Com a correção commitada sozinha, o HEAD tem 2364 casos: voltar a matriz para 12 dá 197 por fatia, uns 27 min, no limite e não acima dele, e esse teste não fica vermelho por esse motivo. A cláusula continua protegida nesse estado, porque os testes dos outros três blocos pegam a divergência com o `/13`.

```mutacao
arquivo: .github/workflows/ci.yml
teste: tools/ci/esteira.test.ts › o teto do e2e cobre a suíte que existe
falha: toBeLessThanOrEqual(limite)
-        fatia: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13]
+        fatia: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]
```

```mutacao
arquivo: .github/workflows/ci.yml
teste: tools/ci/esteira.test.ts › tem os jobs verificar, unidade, integracao, infra e e2e
-      - run: npm run ci:e2e -- --shard=${{ matrix.fatia }}/13
+      - run: npm run ci:e2e -- --shard=${{ matrix.fatia }}/12
```

```mutacao
arquivo: .github/workflows/ci.yml
teste: tools/ci/esteira.test.ts › o e2e roda em fatias que não se cancelam
-    name: e2e ${{ matrix.fatia }}/13 (compose completo e Playwright)
+    name: e2e ${{ matrix.fatia }}/12 (compose completo e Playwright)
```

```mutacao
arquivo: tools/processo/esteira.ts
teste: tools/ci/esteira.test.ts › o relatório do censo sobe também na execução verde
-export const FATIAS_DO_E2E = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13] as const
+export const FATIAS_DO_E2E = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] as const
```

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-12-06 07:46:49 | 2026-12-06 07:47:03 | `privacy-guardian` | 1 | APROVADO | a3fae7b957624768b |
| 2026-12-06 07:47:00 | 2026-12-06 07:47:12 | `tenancy-guardian` | 1 | APROVADO | a28b14f5f17ae3875 |
| 2026-12-06 07:46:52 | 2026-12-06 07:47:20 | `revisor-geral` | 1 | APROVADO | a97d5cb53a9517ddb |
| 2026-12-06 07:47:04 | 2026-12-06 07:47:21 | `conformidade-reviewer` | 1 | APROVADO | aa977a4ff5e153d40 |
| 2026-12-06 07:46:45 | 2026-12-06 07:47:23 | `infra-guardian` | 1 | APROVADO | a7772a9093e03949f |
| 2026-12-06 07:46:56 | 2026-12-06 07:47:56 | `test-engineer` | 1 | APROVADO | a4d50a30d2bbfab17 |
