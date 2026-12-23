# Correção — o caso que varre o histórico do próprio repositório com o gitleaks estoura os 60 s na esteira

**Origem:** esteira run 51228544336 (commit `927eea1`, job `integração 1/3`), `tools/guardas/gitleaks.int.test.ts › o histórico do próprio repositório passa`. Apareceu com a 3.0.
**Subagentes obrigatórios:** `infra-guardian`, `privacy-guardian`, `revisor-geral`, `test-engineer`, `tenancy-guardian`, `conformidade-reviewer`
<!-- Os quatro primeiros vieram no PEDIDO; `tenancy-guardian` e `conformidade-reviewer` são os que `portao-local.ts revisores` liga a `tools/guardas/`. -->

## Sintoma

```
FAIL  integracao  tools/guardas/gitleaks.int.test.ts > gitleaks com o .gitleaks.toml do projeto > o histórico do próprio repositório passa
Error: Test timed out in 60000ms.
 ❯ tools/guardas/gitleaks.int.test.ts:305:3
```

O job `integração` faz checkout de um commit só (`fetch-depth: 1` no log da execução): na esteira o caso lia **1 commit**, a árvore versionada inteira como um diff, e não o histórico. Quem lê o histórico é o job `verificar` (`fetch-depth: 0`), que na mesma execução passou pela guarda `segredo`, sem prazo por caso: `2046 commits scanned`, `scanned ~134429541 bytes (134.43 MB) in 54.6s`.

## Fora desta correção

nada

## Causa

O caso rodava o gitleaks sobre o repositório de verdade dentro de um prazo fixo (os 60 s do projeto `integracao`). O trabalho cresce com o repositório e o tempo dele depende da CPU: no checkout raso da integração, é a árvore versionada que passa do prazo. Medido nesta máquina em 23/12/2026, num clone de um commit só do `927eea1` (`1 commits scanned`, 121,59 MB), limitando o contêiner:

| CPUs | Duração |
|---|---|
| 12 | 17,6 s |
| 2 | 62,1 s |
| 1 | 121 s |

Num clone completo, como o da máquina de desenvolvimento, o mesmo caso crescia também com o número de commits: sobre 2050 commits (134,5 MB), 13,8 s com 12 CPUs, 55,8 s com 2, 78,7 s com 1,5 e 118 s com 1.

Há um segundo defeito no mesmo caso. Num andar do Maestri o `.git` é um arquivo que aponta para fora da pasta montada, e o caso chamava `argumentosGitleaks` sem o gitdir da árvore. O gitleaks imprimia `fatal: not a git repository`, `0 commits scanned` e saía com 0: o caso passava em 3 s sem ler commit nenhum. A guarda do portão local já tinha sido corrigida para isso em 09/10/2026 (`tools/ci/etapas-do-segredo.ts`); o caso, não.

**O caso era redundante.** O histórico do repositório de verdade já é varrido, sem prazo por caso, em dois lugares: na esteira, pela guarda `segredo` do `npm run ci:verificar` (job `verificar`, `fetch-depth: 0`), e antes de todo commit de tarefa e de correção, pelo `guarda:segredo` do portão local, que passa o gitdir do andar.

**Mesmo padrão:** procurados os testes que varrem ou percorrem o histórico do repositório de verdade (`varrer(raizRepositorio)`, `argumentosGitleaks(raizRepositorio)`, `cwd: raizRepositorio` com `git log` ou `rev-list`): só este. Os outros `git log`/`rev-list` dos testes são sobre repositório temporário.

## Teste que reproduz

Não se reproduz de forma determinística no Vitest: o vermelho depende da CPU da máquina e do tamanho do repositório, e no andar o caso nem o lia. A evidência que substitui o vermelho é o log da run 51228544336 (acima) e a tabela da "Causa", em que a mesma varredura de um commit passa dos 60 s com 2 CPUs.

## Correção

O caso que varria o repositório de verdade saiu (`tools/guardas/gitleaks.int.test.ts`). O que ele queria garantir fica em dois casos que não dependem do tamanho do histórico nem da máquina:

- `tools/ci/scripts.test.ts › a guarda de segredo da esteira varre o histórico inteiro da raiz`: a lista inteira de argumentos da etapa é escrita à mão no teste, para reprovar outra pasta montada, um `GIT_DIR` a mais antes da imagem ou um `--log-opts` depois dela.
- `tools/guardas/gitleaks.int.test.ts › num andar, que é uma árvore de trabalho do git, a guarda do portão local varre o histórico`: repositório temporário com um segredo commitado e apagado, `git worktree add`, e a etapa de `etapasDoSegredo` rodada no gitleaks de verdade tem de reprovar. É a garantia que o caso antigo não dava no andar.

Nenhum código de produção nem de guarda mudou.

Estabilidade: cada um dos dois casos novos rodado sozinho dez vezes seguidas, 10 de 10 verdes (o do andar leva menos de 1 s; o repositório dele tem dois commits).

Nome de caso citado em `teste:` não leva parênteses: o `-t` do Vitest o lê como expressão regular, nenhum caso roda e a mutação aparece como "continuou verde".

A guarda da esteira continua crescendo com o histórico (54,6 s na run citada), dentro do job `verificar`, que leva uns 7 min de um teto de 15.

## Mutações

--faltando: 0 linhas (5 blocos, 0 motivos)

Sem o gitdir da árvore, o gitleaks lê 0 commits e sai verde no andar.

```mutacao
arquivo: tools/ci/etapas-do-segredo.ts
teste: tools/guardas/gitleaks.int.test.ts › num andar, que é uma árvore de trabalho do git, a guarda do portão local varre o histórico
falha: expect(codigo, saida).toBe(1)
-  const historico = argumentosGitleaks(raiz, arvoreDeTrabalho(raiz))
+  const historico = argumentosGitleaks(raiz)
```

Histórico cortado nos argumentos do gitleaks.

```mutacao
arquivo: tools/ci/etapas-de-guarda.ts
teste: tools/ci/scripts.test.ts › a guarda de segredo da esteira varre o histórico inteiro da raiz
falha: expect(etapaSegredos.argumentos).toEqual([
-    '/repo/.gitleaks.toml',
+    '/repo/.gitleaks.toml',
+    '--log-opts=-n 50',
```

A guarda da esteira montando outra pasta que não a raiz.

```mutacao
arquivo: tools/ci/etapas-de-guarda.ts
teste: tools/ci/scripts.test.ts › a guarda de segredo da esteira varre o histórico inteiro da raiz
falha: expect(etapaSegredos.argumentos).toEqual([
-  argumentos: argumentosGitleaks(raizRepositorio),
+  argumentos: argumentosGitleaks(`${raizRepositorio}tools`),
```

Um `GIT_DIR` a mais antes da imagem desviando a varredura.

```mutacao
arquivo: tools/ci/etapas-de-guarda.ts
teste: tools/ci/scripts.test.ts › a guarda de segredo da esteira varre o histórico inteiro da raiz
falha: expect(etapaSegredos.argumentos).toEqual([
-    'GIT_CONFIG_COUNT=1',
+    'GIT_CONFIG_COUNT=1',
+    '--env',
+    'GIT_DIR=/repo/outro',
```

O segredo na saída da varredura do andar.

```mutacao
arquivo: tools/ci/etapas-de-guarda.ts
teste: tools/guardas/gitleaks.int.test.ts › num andar, que é uma árvore de trabalho do git, a guarda do portão local varre o histórico
falha: expect(saida).not.toContain(token)
-    '--redact',
```

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| test-engineer 1ª | Acompanhar os 119 MB da árvore versionada, que parecem pesar mais na guarda `segredo` que o número de commits | `TODO.md`, uma linha (o revisor pediu para não ampliar esta correção) |
| infra-guardian 1ª | A guarda `segredo` da esteira não avisa quando fica lenta (54,6 s; job `verificar` em uns 7 min de 15) | `TODO.md`, na mesma linha ou ao lado da de cima; há folga hoje |
| revisor-geral 1ª | `ci:verificar` rodado à mão num andar: `etapaSegredos` não passa o gitdir e pode sair verde com "0 commits scanned" (lido no código, não executado) | `TODO.md`, uma linha com dono: mexe em guarda que esta correção não altera e muda comportamento |
| revisor-geral 2ª | O comentário de `tools/ci/scripts.test.ts:182-183` diz que o `GIT_DIR` a mais e o `--log-opts` "passariam em todo caso de fixture"; para um `GIT_DIR` dentro de `argumentosGitleaks` não procede (lido no código, não executado). Sugestão: limitar a frase ao corte do histórico | `TODO.md`, uma linha com dono: ajustar quando outra mudança tocar o arquivo |
| test-engineer 2ª e revisor-geral 2ª | Linha 56 do documento: trocar "continua crescendo com o histórico" por "com o repositório" | Recusada: a guarda da esteira lê o histórico inteiro e cresce com ele; o peso da árvore versionada já está na "Causa" e no `TODO.md`. O `test-engineer` disse que não justifica outra rodada |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-12-23 03:13:53 | 2026-12-23 03:14:14 | `tenancy-guardian` | 1 | APROVADO | a7bc666340da2d9ae |
| 2026-12-23 03:13:54 | 2026-12-23 03:14:18 | `conformidade-reviewer` | 1 | APROVADO | a05706cad5e925543 |
| 2026-12-23 03:13:49 | 2026-12-23 03:14:32 | `privacy-guardian` | 1 | APROVADO | a2cf5bc78d8c2d076 |
| 2026-12-23 03:13:51 | 2026-12-23 03:16:18 | `test-engineer` | 1 | APROVADO | a518dff17a4ec0f48 |
| 2026-12-23 03:13:50 | 2026-12-23 03:18:09 | `revisor-geral` | 1 | APROVADO | ac325715a38ead656 |
| 2026-12-23 03:13:47 | 2026-12-23 03:19:20 | `infra-guardian` | 1 | APROVADO | a21f003135b929e86 |
| 2026-12-23 03:55:41 | 2026-12-23 03:56:15 | `test-engineer` | 2 | APROVADO | aa5d3a3f358e18525 |
| 2026-12-23 03:55:38 | 2026-12-23 03:56:18 | `revisor-geral` | 2 | APROVADO | a082bc08417a8e29c |
