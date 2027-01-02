# Correção — os casos de `ci:e2e` de `scripts.test.ts` só passam em máquina com o Postgres de teste de pé

**Origem:** esteira run 53278781334 (`e093cbe`, job `unidade 2/2`), da tarefa 8.0 de specs-em-paralelo (`1b667411`)
**Subagentes obrigatórios:** `revisor-geral`, `test-engineer`, `infra-guardian`
<!-- Quem dita os guardiões é o Orquestrador, no pedido, e a Mesa confere a linha contra os arquivos alterados:
     quem corrige não escolhe quem o audita. test-engineer é obrigatório em toda correção, marcado ou não. `revisor-geral`, quando a correção passa
     do limite do passo 5: marque-o aqui. -->

## Sintoma

Cinco casos de `tools/ci/scripts.test.ts`, `scripts ci:* reais`, caem na esteira: `ci:e2e` sai com 1 em vez de 0, e
`expected -1 to be greater than 3` (o Playwright nunca é chamado). Na máquina, passam.

## Fora desta correção

Nada.

## Causa

A tarefa 8.0 pôs em `etapasDoE2e` a etapa "banco do ambiente", que roda **dentro do processo** do `e2e.ts` (`rodar`) e
chama `prepararBancoDoAmbiente`. O `docker` dela é o de imitação do teste, mas a leitura das migrations abre conexão `pg`
de verdade, que não há comando no PATH para trocar. O job de unidade não tem Postgres: a conexão é recusada, a etapa
devolve 1 e o script para antes do `up`. Na máquina, o Postgres do ambiente de teste (porta 25442) fica de pé entre
corridas, e por isso o portão da 8.0 passou.

Pela mesma etapa o teste alcançava mais duas coisas da máquina: o registro (a vez do Validador de outra spec o
reprovaria) e, pela trava de `executarComATravaDoAmbiente`, o `/tmp/educa-teste-integracao.lock` de verdade (com a
integração de outro checkout no ambiente 0, os casos esperariam até o prazo de 60 s).

Os casos vermelhos de propósito de `ci:e2e` passavam na esteira pelo motivo errado: saíam vermelhos no banco, e não no
que cada um quebrava.

**Mesmo padrão** (teste que roda o script real com comandos de imitação), conferidos com o arquivo e sem rede:
`e2e-trava.test.ts` (cai no `npx`, antes do banco, e já usa trava e fila próprias), `fila-de-carga.test.ts` (o `e2e.ts`
fica na fila e é morto antes da primeira etapa), `subida-do-compose.test.ts`, `prazo-do-e2e.test.ts` e
`integracao.setup.test.ts` (já trocam o módulo do banco por `vi.mock`). `integracao.ts`, `infra.ts`, `unidade.ts`,
`verificar.ts`, `dependencias.ts` e `segredo.ts` não importam o módulo do banco.

## Teste que reproduz

`tools/ci/scripts.test.ts` › `ci:e2e roda o Playwright, sai vermelho quando ele falha e ainda derruba o compose`.

Vermelho sem depender do que está de pé: o caso passou a exigir a chamada da imitação do banco, com a trava do teste,
antes do `up`. E o vermelho da esteira se reproduz na máquina com
`unshare -rn npx vitest run --project unidade tools/ci/scripts.test.ts` (rede sem nada escutando): antes, os mesmos cinco
casos, nas mesmas linhas.

## Correção

Só o teste. O processo de cada script é aberto com `--import` de um módulo escrito na pasta temporária, que carrega no
lugar de `banco-do-ambiente.ts` uma imitação que registra a chamada, como as dos outros comandos: é o `vi.mock` dos testes
irmãos, para processo filho. A imitação diz se a trava do ambiente está tomada, e `rodarScript` passa a dar ao script um
arquivo de trava da própria pasta (`EDUCA_TRAVA_DO_AMBIENTE`). O módulo de verdade continua provado por
`banco-do-ambiente.test.ts` e `.int.test.ts`, e o e2e da esteira o roda contra o Postgres dele.

## Mutações

--faltando: 0 linhas (6 blocos, 0 motivos)

A imitação fora do processo do script (volta o módulo de verdade, e o verde passa a depender do Postgres da máquina):

```mutacao
arquivo: tools/ci/scripts.test.ts
teste: tools/ci/scripts.test.ts › ci:e2e roda o Playwright, sai vermelho quando ele falha e ainda derruba o compose
falha: toContain(BANCO_CONFERIDO)
-   const resultado = spawnSync(process.execPath, ['--import', pathToFileURL(imitacaoDoBanco).href, join('tools/ci', script), ...argumentos], {
+   const resultado = spawnSync(process.execPath, [join('tools/ci', script), ...argumentos], {
```

O script com a trava de verdade do ambiente na mão, e não a do caso:

```mutacao
arquivo: tools/ci/scripts.test.ts
teste: tools/ci/scripts.test.ts › ci:e2e roda o Playwright, sai vermelho quando ele falha e ainda derruba o compose
falha: toContain(BANCO_CONFERIDO)
-       [VARIAVEL_DO_ARQUIVO_DA_TRAVA]: join(diretorio, 'ambiente.lock'),
```

O banco conferido depois do `up`, que é o que a asserção de ordem segura no script de verdade:

```mutacao
arquivo: tools/ci/prazo-do-e2e.ts
teste: tools/ci/scripts.test.ts › ci:e2e roda o Playwright, sai vermelho quando ele falha e ainda derruba o compose
falha: toBeGreaterThan(verde.chamadas.indexOf(BANCO_CONFERIDO))
-     etapaDoBancoDoAmbiente(escrever),
    etapaCompose('subir o ambiente completo', 'up', '--detach', '--build', '--wait'),
+     etapaDoBancoDoAmbiente(escrever),
```

A imitação casada com outro arquivo (o módulo do banco de verdade volta a carregar):

```mutacao
arquivo: tools/ci/scripts.test.ts
teste: tools/ci/scripts.test.ts › ci:e2e roda o Playwright, sai vermelho quando ele falha e ainda derruba o compose
falha: toContain(BANCO_CONFERIDO)
- const MODULO_DO_BANCO = pathToFileURL(realpathSync(join(raizRepositorio, 'tools/ci/banco-do-ambiente.ts'))).href
+ const MODULO_DO_BANCO = pathToFileURL(realpathSync(join(raizRepositorio, 'tools/ci/banco-do-ambiente.test.ts'))).href
```

O vermelho do teto que vem de uma etapa anterior ao `size-limit`:

```mutacao
arquivo: tools/ci/scripts.test.ts
teste: tools/ci/scripts.test.ts › ci:e2e mede o teto do bundle depois do build da web e antes do Playwright, e sai vermelho quando ele estoura
falha: toContain('npx size-limit')
-     const vermelho = rodarScript('e2e.ts', 'npx size-limit')
+     const vermelho = rodarScript('e2e.ts', 'npm run build -w @educa/web')
```

O banco conferido antes do teto do bundle:

```mutacao
arquivo: tools/ci/prazo-do-e2e.ts
teste: tools/ci/scripts.test.ts › ci:e2e mede o teto do bundle depois do build da web e antes do Playwright, e sai vermelho quando ele estoura
falha: 'banco do ambiente')).toBe(-1)
-     { nome: 'teto do bundle da web', comando: 'npx', argumentos: ['size-limit'] },
-     etapaDoBancoDoAmbiente(escrever),
+     etapaDoBancoDoAmbiente(escrever),
+     { nome: 'teto do bundle da web', comando: 'npx', argumentos: ['size-limit'] },
```

## Recomendações sem aplicar

Nenhuma: as quatro da ordem da rodada 1 foram aplicadas.

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2027-01-02 07:53:51 | 2027-01-02 07:54:14 | `infra-guardian` | 1 | APROVADO | afc7bfef4fb553173 |
| 2027-01-02 07:53:50 | 2027-01-02 07:54:28 | `test-engineer` | 1 | APROVADO | a41df1291ba8d8bcf |
| 2027-01-02 07:53:49 | 2027-01-02 07:54:36 | `revisor-geral` | 1 | APROVADO | ab8ef7057a4cab47d |
| 2027-01-02 08:03:18 | 2027-01-02 08:03:39 | `revisor-geral` | 2 | APROVADO | af548b2cdd9218d3e |
| 2027-01-02 08:03:20 | 2027-01-02 08:03:40 | `test-engineer` | 2 | APROVADO | a4b8ef268a2c06e45 |
