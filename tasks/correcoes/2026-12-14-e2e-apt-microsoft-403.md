# Correção — a instalação do navegador do job de e2e cai quando um repositório de terceiro da imagem do runner recusa o `apt-get update`

**Origem:** esteira run 49281450555 (commit daa1c46, job `e2e 2/13`)
**Subagentes obrigatórios:** `test-engineer`, `infra-guardian`, `revisor-geral`
<!-- Quem dita os guardiões é o Orquestrador, no pedido, e a Mesa confere a linha contra os arquivos alterados:
     quem corrige não escolhe quem o audita. test-engineer é obrigatório em toda correção, marcado ou não. `revisor-geral`, quando a correção passa
     do limite do passo 5: marque-o aqui. -->

## Sintoma
A etapa "navegador do Playwright" (`playwright install --with-deps chromium`, de `tools/ci/prazo-do-e2e.ts`) falhou antes dos
testes: `https://packages.microsoft.com/ubuntu/24.04/prod noble InRelease  403 Forbidden`, `Failed to install browsers`,
código 100.

## Fora desta correção
nada

## Causa
A imagem do runner traz o repositório `packages.microsoft.com/ubuntu/24.04/prod` em `/etc/apt/sources.list.d`. O
`--with-deps` começa por um `apt-get update`, que sai com erro quando qualquer repositório configurado recusa o índice,
mesmo um de que nada se instala. A queda é do runner, e não de tarefa da spec: as outras fatias da mesma execução leram o
repositório e passaram.

Numa fatia verde da mesma execução, o `--with-deps` instalou 9 pacotes (fontes) e atualizou 10 (`dbus`, `libasound`,
`libcups`): todos do Ubuntu. Por isso ele não sai: sem ele as fontes faltariam, e o que o e2e mede de tela mudaria.

Mesmo padrão no repositório: é o único uso de apt (`git grep` por `apt-get`, `with-deps`, `install-deps` e `apk add`).

## Teste que reproduz
`tools/ci/scripts.test.ts` › `ci:e2e no runner do GitHub instala o navegador com o repositório da Microsoft fora do ar:
só o do Ubuntu fica no apt`. Roda o `e2e.ts` de verdade, com `npm`, `npx`, `docker` e `sudo` de imitação: o `sudo` aplica o
comando numa pasta temporária no lugar de `sources.list.d`, e o `npx` sai com 100 enquanto ela tiver arquivo de terceiro.
Vermelho antes (código 100 no lugar de 0), verde depois.

## Correção
- `tools/ci/prazo-do-e2e.ts`: no runner do GitHub, antes de "navegador do Playwright", a etapa "apt do runner só com o
  Ubuntu" apaga de `sources.list.d` tudo que não é `ubuntu.sources` (no 24.04 é nele que a imagem deixa o repositório do
  Ubuntu: `configure-apt-sources.sh` de `actions/runner-images`), e lista no log o que apagou.
- `tools/ci/e2e.ts`: a etapa só entra com `GITHUB_ACTIONS=true`, e não com `CI=true`, que se liga à mão: na máquina de
  quem desenvolve ela apagaria os repositórios dele.
- `tools/ci/scripts.test.ts`: `sudo` de imitação, e a máquina em que o script acha que está escrita no teste, e não
  herdada.

A lógica fica em `tools/ci` porque o workflow só chama `npm ci` e `npm run ci:*` (`tools/ci/esteira.test.ts`).

**O que continua provado:** o `--with-deps` e os pacotes dele são os mesmos; nenhum caso, projeto, prazo ou fatia muda; a
etapa que falha deixa a fatia vermelha, sem seguir para o navegador.

**O que não cobre:** queda do próprio repositório do Ubuntu; e uma imagem futura que o guarde com outro nome em
`sources.list.d`, caso em que a instalação falha vermelha, sem achar os pacotes. A prova no runner é a esteira do push.

## Mutações

--faltando: 0 linhas (7 blocos, 0 motivos)

```mutacao
arquivo: tools/ci/prazo-do-e2e.ts
teste: tools/ci/scripts.test.ts › ci:e2e no runner do GitHub instala o navegador com o repositório da Microsoft fora do ar: só o do Ubuntu fica no apt
-    ...(noRunnerDoGithub ? [APT_DO_RUNNER_SO_COM_O_UBUNTU] : []),
```

```mutacao
arquivo: tools/ci/prazo-do-e2e.ts
teste: tools/ci/scripts.test.ts › fora do runner do GitHub, mesmo com CI=true, ci:e2e não usa sudo nem mexe no apt de quem desenvolve
falha: toBe(false)
-    ...(noRunnerDoGithub ? [APT_DO_RUNNER_SO_COM_O_UBUNTU] : []),
+    APT_DO_RUNNER_SO_COM_O_UBUNTU,
```

```mutacao
arquivo: tools/ci/e2e.ts
teste: tools/ci/scripts.test.ts › fora do runner do GitHub, mesmo com CI=true, ci:e2e não usa sudo nem mexe no apt de quem desenvolve
falha: toBe(false)
-const noRunnerDoGithub = process.env['GITHUB_ACTIONS'] === 'true'
+const noRunnerDoGithub = naEsteira
```

```mutacao
arquivo: tools/ci/prazo-do-e2e.ts
teste: tools/ci/scripts.test.ts › ci:e2e no runner do GitHub instala o navegador com o repositório da Microsoft fora do ar: só o do Ubuntu fica no apt
-  argumentos: ['find', '/etc/apt/sources.list.d', '-mindepth', '1', '-maxdepth', '1', '!', '-name', 'ubuntu.sources', '-print', '-delete'],
+  argumentos: ['find', '/etc/apt/sources.list.d', '-mindepth', '1', '-maxdepth', '1', '-print', '-delete'],
```

```mutacao
arquivo: tools/ci/prazo-do-e2e.ts
teste: tools/ci/scripts.test.ts › ci:e2e no runner do GitHub instala o navegador com o repositório da Microsoft fora do ar: só o do Ubuntu fica no apt
-  argumentos: ['find', '/etc/apt/sources.list.d', '-mindepth', '1', '-maxdepth', '1', '!', '-name', 'ubuntu.sources', '-print', '-delete'],
+  argumentos: ['find', '/etc/apt/sources.list.d', '-mindepth', '1', '-maxdepth', '1', '-type', 'f', '!', '-name', 'ubuntu.sources', '-print', '-delete'],
```

```mutacao
arquivo: tools/ci/prazo-do-e2e.ts
teste: tools/ci/scripts.test.ts › ci:e2e no runner do GitHub instala o navegador com o repositório da Microsoft fora do ar: só o do Ubuntu fica no apt
falha: toContain('microsoft-prod.list')
-  argumentos: ['find', '/etc/apt/sources.list.d', '-mindepth', '1', '-maxdepth', '1', '!', '-name', 'ubuntu.sources', '-print', '-delete'],
+  argumentos: ['find', '/etc/apt/sources.list.d', '-mindepth', '1', '-maxdepth', '1', '!', '-name', 'ubuntu.sources', '-delete'],
```

```mutacao
arquivo: tools/ci/executar.ts
teste: tools/ci/scripts.test.ts › ci:e2e sai vermelho quando não consegue tirar os repositórios, e não segue para o navegador
falha: not.toBe(0)
-    if (codigo !== 0) break
```

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| `revisor-geral` 1ª e `infra-guardian` 1ª | `etapasDoE2e` com objeto de opções no lugar dos argumentos por posição (`e2e.ts:18`) | Próxima mudança que acrescentar parâmetro em `etapasDoE2e`: muda a assinatura e chamadas em testes que esta correção não toca |
| `revisor-geral` 1ª | Linha em `prazo-do-e2e.test.ts` com `etapasDoE2e([], 45, true, undefined, true)` | Recusada: arquivo que a correção não toca, e a posição da etapa do apt já é provada pelo teste de processo de `scripts.test.ts`, como o próprio revisor registra |
| `revisor-geral` 1ª | Linha no runbook, "Esteira vermelha no e2e", sobre o `403` de repositório de terceiro | Próxima tarefa ou correção que tocar `docs/runbook.md`: arquivo que esta não toca |
| `infra-guardian` 1ª | Teste em `esteira.test.ts` prendendo o `runs-on` do e2e ao `ubuntu.sources` | Recusada: arquivo que a correção não toca; o risco está em "O que não cobre" e a falha deixa a fatia vermelha |
| `infra-guardian` 1ª | Conferir no log da fatia que a lista apagada tem o `microsoft-prod.list` e não tem o `ubuntu.sources` | Não é mudança de código: conferir no log da esteira do push desta correção |
| `test-engineer` 1ª | Subpasta em `pastaDoAptDoRunner()` para cobrir `-maxdepth 1` | Recusada: com subpasta não vazia, o `-delete` com `-maxdepth 1` falha ("Diretório não vazio", conferido numa pasta temporária); cobrir o caso pede decidir um comportamento, e a imagem do runner não traz subpasta conhecida ali |
| `test-engineer` 1ª | Checar que `ubuntu.sources` existe antes do `find`, com mensagem própria | Recusada: muda comportamento; o caso está declarado em "O que não cobre" e fica vermelho |
| `revisor-geral` 2ª | Conferir na saída também `azure-cli.sources` e `terceiro-por-atalho.list` | Próxima mudança que tocar esse caso de `scripts.test.ts`: de quem aprovou, depois da primeira ordem; o `-print` já tem asserção e mutação |
| `revisor-geral` 2ª | No comentário de `NO_RUNNER`, trocar "eles não a conferem" por algo que diga que o `sudo` de imitação não faz nada | Próxima mudança que tocar o comentário: de quem aprovou, depois da primeira ordem; o comentário já diz que a chamada "não faz nada" |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-12-14 10:54:15 | 2026-12-14 10:54:53 | `revisor-geral` | 1 | APROVADO | a5e6c2048ef3f88ad |
| 2026-12-14 10:54:14 | 2026-12-14 10:55:10 | `infra-guardian` | 1 | APROVADO | a402b5366865e2818 |
| 2026-12-14 10:54:13 | 2026-12-14 10:55:37 | `test-engineer` | 1 | APROVADO | a37bb2c9fc4251f64 |
| 2026-12-14 11:04:37 | 2026-12-14 11:04:51 | `revisor-geral` | 2 | APROVADO | ae20c0f13d932ef22 |
| 2026-12-14 11:04:28 | 2026-12-14 11:04:58 | `test-engineer` | 2 | APROVADO | ab9c8c653767f69d4 |
