# Correção — o `npm audit` da esteira cai pelo `ws` 8.23.1 de produção, com alertas high até o 8.23.3

**Origem:** portão local da correção `2026-12-27-trava-por-ambiente` (suíte `dependencias`, `npm audit --audit-level=high --omit=dev`), com o `package-lock.json` igual ao do HEAD.
**Subagentes obrigatórios:** `test-engineer`, `infra-guardian`, `revisor-geral`, `tenancy-guardian`, `privacy-guardian`, `conformidade-reviewer`
<!-- `test-engineer` e `infra-guardian` vieram no PEDIDO do Orquestrador; o `revisor-geral`, por tocar `tools/ci/` (passo 5 de
     `corrigir`). `tenancy-guardian`, `privacy-guardian` e `conformidade-reviewer` são os que `portao-local.ts revisores` pede nesta
     árvore, que leva também os arquivos de "Fora desta correção". -->

## Sintoma

`npm audit --audit-level=high --omit=dev` termina com código 1: `ws 8.0.0 - 8.23.3`, severidade **high**, nas cópias
`node_modules/engine.io/node_modules/ws` e `node_modules/socket.io-adapter/node_modules/ws`. A esteira acusaria o mesmo no próximo
push.

## Fora desta correção

Os arquivos da correção `2026-12-27-trava-por-ambiente`, que está em curso nesta árvore (lista do PEDIDO do Orquestrador). Ficam na
árvore, não entram na revisão nem no commit desta:

- `README.md`, `TODO.md`, `docs/guia-do-desenvolvedor.md`
- `tools/ci/fila-de-carga.ts`, `tools/ci/fixtures/toma-a-trava.ts`
- `tools/processo/portao-local.ts`, `tools/processo/portao-local.test.ts`, `tools/processo/sequencia-do-portao.ts`
- `tools/testes/integracao.setup.ts`, `tools/testes/integracao.setup.test.ts`, `tools/testes/trava-do-ambiente.ts`, `tools/testes/trava-do-ambiente.test.ts`
- `tasks/correcoes/2026-12-27-trava-por-ambiente.md`

## Causa

Advisories posteriores à correção `2026-12-01-ws-audit`, que levou o `ws` do modo sala a 8.23.1: as versões 8.23.2 a 8.23.4 saíram de
09/12 a 18/12, e os alertas high valem até o 8.23.3 (os de faixa mais alta são GHSA-8862-65x6-997w e GHSA-25qv-j4h4-x525). Não é falha de uma tarefa.

O `ws` não é declarado por nenhum `package.json`: o `engine.io` 6.6.13 e o `socket.io-adapter` 2.5.9 o pedem em `^8.23.0`, faixa que
já alcança o 8.23.4. Só o lock guardava a versão velha; não precisa de override nem de subir o `socket.io`.

Mesmo padrão: o lock tem três cópias do `ws`. As duas de produção são as desta correção. A terceira, `node_modules/ws` 8.21.3, é marcada
`dev` no lock (`engine.io-client`, que o pede em `~8.21.0`), fica fora do `--omit=dev` e já está no `TODO.md` (Infra e operação,
`2026-12-01-ws-audit`). Ela chega a uma imagem: a `web` roda `npm ci` sem `--omit=dev` (`infra/docker/servico.Dockerfile`, linha
104) e a leva, só como cliente; é o item "A imagem `web` leva o `ws` 8.21.3" do mesmo `TODO.md`, com dono. O `npm audit` **sem** `--omit=dev` acusa também crítico e high em dependências de desenvolvimento (`vite`,
`cross-spawn`, `undici`, `parse5`): a guarda da esteira não os olha e eles ficam fora desta correção.

## Teste que reproduz

`tools/ci/dependencias.test.ts` › `ws do modo sala, fora dos alertas high até o 8.23.3 › o lock fixa todo ws de produção, o do topo e
cópia aninhada, em 8.23.4 ou mais`. Vermelho com o lock do HEAD (`node_modules/engine.io/node_modules/ws 8.23.1 no lock: os alertas
valem até 8.23.3`), verde com o lock novo. O `npm audit --audit-level=high --omit=dev` é a prova de ponta a ponta (código 1 antes,
código 0 depois).

## Correção

`npm update ws --package-lock-only` e `npm ci`. No `package-lock.json`, só as duas cópias de produção sobem de 8.23.1 para 8.23.4
(`version`, `resolved`, `integrity`). Nenhum `package.json` muda, nem a guarda (`tools/ci/etapas-de-guarda.ts`). No teste que já
prendia a versão do `ws`, o mínimo passa de 8.23.0 para 8.23.4.

Conferido depois:

- `npm audit --audit-level=high --omit=dev`: código 0, restam 3 moderados (`cron-parser` e `semver`, sob o `bullmq`).
- `npm run guarda:dependencias`: verde (audit e knip).
- Integração do `apps/realtime`, que sobe o `socket.io` do servidor com o `ws` novo, no ambiente de teste 3: 26 de 26.

## Mutações

--faltando: 0 linhas (0 blocos, 0 motivos)

A contagem é a das linhas desta correção. O comando, que lê a árvore inteira, lista 11 linhas, todas em arquivos de "Fora desta
correção" (`portao-local.ts`, `sequencia-do-portao.ts`, `integracao.setup.ts`, `trava-do-ambiente.ts`): os blocos e os motivos
delas são os do documento da `trava-por-ambiente`.

A correção não acrescenta linha de código com condição fora de teste: o diff é o lock e o caso de teste. Os blocos provam as
cláusulas do caso: cada cópia de produção de volta à última versão alertada, e a constante nos dois lados da fronteira.

```mutacao
arquivo: package-lock.json
teste: tools/ci/dependencias.test.ts › o lock fixa todo ws de produção
   "node_modules/engine.io/node_modules/ws": {
-      "version": "8.23.4",
+      "version": "8.23.3",
```

```mutacao
arquivo: package-lock.json
teste: tools/ci/dependencias.test.ts › o lock fixa todo ws de produção
   "node_modules/socket.io-adapter/node_modules/ws": {
-      "version": "8.23.4",
+      "version": "8.23.3",
```

```mutacao
arquivo: tools/ci/dependencias.test.ts
teste: tools/ci/dependencias.test.ts › a comparação de versão: 8.23.3 no mínimo de 8.23.4 é false
falha: toBe(esperado)
-const VERSAO_CORRIGIDA_DO_WS = '8.23.4'
+const VERSAO_CORRIGIDA_DO_WS = '8.23.3'
```

```mutacao
arquivo: tools/ci/dependencias.test.ts
teste: tools/ci/dependencias.test.ts › a comparação de versão: 8.23.4 no mínimo de 8.23.4 é true
-const VERSAO_CORRIGIDA_DO_WS = '8.23.4'
+const VERSAO_CORRIGIDA_DO_WS = '8.23.5'
```

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| test-engineer (1ª) | `TODO.md:5312` ainda diz que o `ws` dentro do `engine.io` está em 8.23.1; atualizar para 8.23.4 | `TODO.md`, item do `engine-io-audit`. O arquivo está em "Fora desta correção": a linha vai no commit que já o leva |
| infra-guardian (1ª) | Registrar com dono os 3 alertas moderados sob o `bullmq` (`cron-parser` GHSA-r9w7-75q6-r884, `semver` GHSA-rfgr-cjwv-66j6); a correção só vem pelo `bullmq` 6.9.13, fora da faixa declarada | `TODO.md` (Infra e operação), como correção própria. Mesmo commit do item acima |
| revisor-geral (1ª) | `tools/ci/dependencias.test.ts` repete "8.23.4" e "8.23.3" nos textos em vez de montá-los com `VERSAO_CORRIGIDA_DO_WS` | Recusada: o título do `it.each` é o que os blocos de mutação 3 e 4 citam em `teste:` (rodado com `-t`); montado pela constante, a mutação que troca a constante trocaria o nome e o bloco não acharia caso. O resto é só rótulo, já recusado na `2026-12-01-ws-audit` |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2027-01-01 03:27:16 | 2027-01-01 03:27:23 | `tenancy-guardian` | 1 | APROVADO | a328361097f297d1e |
| 2027-01-01 03:27:19 | 2027-01-01 03:27:32 | `conformidade-reviewer` | 1 | APROVADO | a75f5c7a87b621a14 |
| 2027-01-01 03:27:11 | 2027-01-01 03:27:32 | `test-engineer` | 1 | APROVADO | a1a6e133068ea456c |
| 2027-01-01 03:27:14 | 2027-01-01 03:27:33 | `revisor-geral` | 1 | APROVADO | ac0cd7ff62d29d075 |
| 2027-01-01 03:27:17 | 2027-01-01 03:27:34 | `privacy-guardian` | 1 | APROVADO | a13c65b8219528625 |
| 2027-01-01 03:27:13 | 2027-01-01 03:27:34 | `infra-guardian` | 1 | APROVADO | a35e457f84252a883 |
