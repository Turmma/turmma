# Correção — com a máquina carregada, o caso RF8 de `scripts.test.ts` passa dos 5 s e derruba a unidade do portão

**Origem:** teste intermitente, no portão local (unidade), sob carga da máquina
**Subagentes obrigatórios:** `test-engineer`, `revisor-geral`, `infra-guardian`, `tenancy-guardian`, `privacy-guardian`, `conformidade-reviewer`
<!-- Quem dita os guardiões é o Orquestrador, no pedido, e a Mesa confere a linha contra os arquivos alterados:
     quem corrige não escolhe quem o audita. test-engineer é obrigatório em toda correção, marcado ou não. `revisor-geral`, quando a correção passa
     do limite do passo 5: marque-o aqui. -->

## Sintoma
`tools/ci/scripts.test.ts`, "RF8: o script do portão de cada guarda existe no package.json e roda as etapas da lista"
(linha 185), cai em `Error: Test timed out in 5000ms` com a máquina carregada.

## Fora desta correção
nada

## Causa
É o prazo, e não a regra: o caso sobe um `node` por script que roda (quatro no RF8, e o `segredo.ts` ainda chama o `git`
no repositório de verdade), e o `describe` não declarava prazo, ficando nos 5 s do padrão do Vitest. Com a máquina livre o
caso leva 287 ms; sob cota de CPU, 2,7 s a 15% e 6,2 s a 7%. O defeito é do arquivo inteiro: a 7% caíam **7 dos 31
casos**, e o primeiro a cair, a 15%, é o da fatia do `ci:infra` (linha 226), que sobe sete processos.

## O mesmo padrão no repositório
O padrão é o teste de unidade que sobe processo (`node`, `git`, `bash`, `npm`, build ou lint) dentro dos 5 s do padrão.

- Busca: os arquivos de teste, fora os de integração e e2e, que citam `child_process`, `spawn`, `execFileSync`, `Worker`,
  `vite` ou `ESLint`. Medidos com a máquina livre, um trabalhador.
- Na cota de 7% (a que derruba o RF8), um escopo por arquivo: os casos entre 250 ms e 5 s livres, de 29 arquivos (216
  casos). O corte de 250 ms foi para a rodada caber no tempo, e **não garante** que o caso abaixo dele não chegue a 5 s: nos
  216, a cota multiplicou o tempo livre por 12 na mediana, por 23 em um de cada dez e por até 73 (seis arquivos em paralelo).
  Os casos abaixo de 250 ms livres não foram escolhidos para a rodada. Os de 5 s ou mais livres já declaram prazo.
- **Caíram 49 casos em 10 arquivos**, além do `scripts.test.ts`: `conferir-entregas`, `esteira`, `filtros-casam`,
  `guardas`, `aviso-de-sessao`, `hook-portao`, `linhas`, `mutacoes`, `portao-local` e `revisoes`.
- Passaram na cota: `camadas`, `knip`, `runbook-tipo-do-log`, `tabelas-do-nucleo`, `tamanho-web`, `chunk-names`,
  `revisoes-nao-se-perdem`, `trava`, `vigia`, `conferir`, `aplicar`, `restos`, `npx-sem-instalar`, `pdf-do-artefato`,
  `architecture`, `catraca`, `duracao-do-e2e`, `executar` e `fila-de-carga`.
- O `revisoes.test.ts` foi rodado depois **inteiro** na cota: o filtro tinha deixado de fora casos de 6 s livres com prazo
  de 30 s ou 60 s, e três passaram de 60 s (63 a 71 s).
- **Não rodados na cota:** os casos de 5 s ou mais com a máquina livre dos outros arquivos (`catraca`, `restos`, `guardas`,
  `esteira`, `camadas`). Todos têm prazo declarado, de 60 s a 600 s, e nenhum foi citado como intermitente.

## Teste que reproduz
- Determinístico: `tools/ci/unidade-sob-carga.test.ts` › `tools/ci/scripts.test.ts › scripts ci:* reais`. A guarda já
  exige prazo próprio, de 30 s no mínimo, de quem sobe processo, e o `scripts.test.ts` não estava na lista. Com o arquivo
  na lista e sem o prazo: `expected null not to be null`.
- Sob cota: `systemd-run --user --scope -q -p CPUQuota=7% npx vitest run --project unidade tools/ci/scripts.test.ts
  --maxWorkers=1`. Antes, `Test timed out in 5000ms` no RF8 (6 202 ms) e em mais seis; depois, 31 de 31.

## Correção
Só arquivos de teste. Nenhuma asserção saiu; um limite de relógio mudou, explicado abaixo.

- **`{ timeout: 60_000 }` no `describe`** de cada um dos casos que caíram pelos 5 s, o mesmo dos outros que sobem processo:
  `scripts`, `conferir-entregas`, `esteira`, `filtros-casam`, `guardas` (tamanho com catraca), `aviso-de-sessao`,
  `hook-portao` (quatro, um deles sem queda, com casos a 3,6 s na cota), `linhas`, `mutacoes` (dois), `portao-local` e
  `revisoes`. No `portao-local` o `describe` leva 120 s, porque o processo filho dele já tem 60 s. O prazo é o de um travamento. O que os
  casos provam segue igual.
- **`revisoes.test.ts`:** três casos que sobem o portão várias vezes foram a 180 s, e um quarto perdeu o prazo próprio, de
  30 s, para herdar os 60 s do `describe`.
- **`mutacoes.test.ts`, "a espera até o SIGKILL é a injetada":** o limite de relógio passou de `< 3_000` para `< 5_500` (na
  cota deu 3 500). Ele separa a espera injetada (300 ms) da do padrão (5 s): com a do padrão a corrida não volta antes de
  5 500 ms (500 de prazo mais 5 000 de espera), então `< 5_500` separa as duas do mesmo jeito, e a folga a mais é só da
  partida do Node. A segunda mutação abaixo prova que o caso continua vermelho com a espera do padrão.
- **`unidade-sob-carga.test.ts`:** os `describe` entram em `QUEM_SOBE_PROCESSO` e os três casos de 180 s em
  `CASOS_COM_PRAZO_PROPRIO`: tirar o prazo fica vermelho em qualquer máquina. Um caso novo exige, no `portao-local`, prazo
  de `describe` maior que o do processo filho.

O `spawnSync` bloqueia o processo, e o prazo do Vitest só é conferido quando o caso volta: script travado de verdade não é
interrompido por ele, nem antes nem depois desta correção.

## Estabilidade
`scripts.test.ts` sozinho, **dez vezes seguidas**: 31 de 31 em todas. O RF8 sozinho a 7% de um núcleo, dez vezes: passou
em todas, entre 7,0 e 8,1 s. Depois da correção, os casos que tinham caído passam na mesma cota.

## Mutações
--faltando: 0 linhas (4 blocos, 0 motivos)

```mutacao
arquivo: tools/ci/scripts.test.ts
teste: tools/ci/unidade-sob-carga.test.ts › scripts.test.ts
falha: not.toBeNull()
-describe('scripts ci:* reais', { timeout: 60_000 }, () => {
+describe('scripts ci:* reais', () => {
```

```mutacao
arquivo: tools/processo/hook-portao.test.ts
teste: tools/ci/unidade-sob-carga.test.ts › o hook do portão que não carrega
falha: not.toBeNull()
-describe('o hook do portão que não carrega bloqueia o Bash', { timeout: 60_000 }, () => {
+describe('o hook do portão que não carrega bloqueia o Bash', () => {
```

```mutacao
arquivo: tools/processo/portao-local.test.ts
teste: tools/ci/unidade-sob-carga.test.ts › maior que o do processo filho
falha: toBeGreaterThan(numero(doFilho
-  describe('o portão local como processo, num repositório de teste', { timeout: 120_000 }, () => {
+  describe('o portão local como processo, num repositório de teste', { timeout: 60_000 }, () => {
```

```mutacao
arquivo: tools/processo/mutacoes.ts
teste: tools/processo/mutacoes.test.ts › a espera até o SIGKILL é a injetada
falha: toBeLessThan(5_500)
-        [...process.execArgv, supervisor, MARCA_DO_SUPERVISOR, String(prazoMs), String(opcoes.esperaAteSigkillMs ?? ESPERA_ATE_SIGKILL_MS), ...aRestaurar, '--', ...(relatorio?.comando ?? comando)],
+        [...process.execArgv, supervisor, MARCA_DO_SUPERVISOR, String(prazoMs), String(ESPERA_ATE_SIGKILL_MS), ...aRestaurar, '--', ...(relatorio?.comando ?? comando)],
```

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| revisor-geral (1ª), test-engineer (2ª) | `{ timeout: 60_000 }` nos `describe` de `tools/processo/vigia.test.ts` (4,1 a 4,2 s na cota) e inclusão em `QUEM_SOBE_PROCESSO` | `TODO.md`: arquivo que a correção não toca, e nenhum caso dele caiu na cota |
| infra-guardian (1ª) | `timeout` no `spawnSync` dos ajudantes que ainda não o passam | `TODO.md`: o revisor pede em trabalho próprio |
| revisor-geral (1ª) | Guarda que derive `QUEM_SOBE_PROCESSO` de quem chama `spawnSync` ou `execFileSync` | `TODO.md`: o revisor pede em trabalho próprio |
| test-engineer (2ª) | Se o limite `< 5_500` voltar a cair, conferir o argumento de espera passado ao supervisor, e não subir o número | Recusada como mudança agora: só vale para uma queda futura; fica em `tasks/correcoes/achados/` |
| test-engineer (3ª), revisor-geral (2ª) | O documento diz "A segunda mutação abaixo" e, com os dois blocos novos, ela é a quarta; citar pelo arquivo (`tools/processo/mutacoes.ts`) | Recusada: redação; o bloco se identifica pela linha `arquivo: tools/processo/mutacoes.ts`, e a prova não muda |
| revisor-geral (2ª) | O item do `vigia.test.ts` no `TODO.md` atribui os 4,1 a 4,2 s aos três `describe`; foram dois casos, nenhum do `describe` da linha 403, e os três seguem sem prazo | `TODO.md`: ressalva registrada no próprio item |
| revisor-geral (2ª) | A guarda acha o prazo do processo filho só se `encoding: 'utf8',` vier na linha antes de `timeout` (`tools/ci/unidade-sob-carga.test.ts`) | Recusada: o revisor diz que falha para o lado seguro e não bloqueia |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-12-22 14:08:52 | 2026-12-22 14:08:59 | `tenancy-guardian` | 1 | APROVADO | aa56d7297e599c6ca |
| 2026-12-22 14:08:55 | 2026-12-22 14:09:04 | `privacy-guardian` | 1 | APROVADO | ae6cd6e79678435b0 |
| 2026-12-22 14:08:57 | 2026-12-22 14:09:13 | `conformidade-reviewer` | 1 | APROVADO | adc81bf6368bb99b7 |
| 2026-12-22 14:08:50 | 2026-12-22 14:11:23 | `infra-guardian` | 1 | APROVADO | a8542cc046d6ace79 |
| 2026-12-22 14:08:46 | 2026-12-22 14:12:34 | `test-engineer` | 1 | SEM VEREDITO | a3fdbb60fcd9e1981 |
| 2026-12-22 14:08:48 | 2026-12-22 14:15:16 | `revisor-geral` | 1 | APROVADO | a63b90ca97281b936 |
| 2026-12-22 14:16:55 | 2026-12-22 14:17:35 | `test-engineer` | 2 | APROVADO | a3fdbb60fcd9e1981 |
| 2026-12-22 14:27:07 | 2026-12-22 14:27:33 | `test-engineer` | 3 | APROVADO | a66706b0e33c31b2a |
| 2026-12-22 14:27:10 | 2026-12-22 14:27:37 | `revisor-geral` | 2 | APROVADO | ae587187a8df033c8 |
