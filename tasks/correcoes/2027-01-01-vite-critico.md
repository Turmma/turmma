# Correção — o `npm audit` com as dependências de desenvolvimento acusa crítico no `vite` 8.3.5 e no `cross-spawn`, e high no `ws`, no `undici` e no `parse5`

**Origem:** uso: `npm audit` sem `--omit=dev`, anotado na correção `2026-12-27-ws-alta-no-audit`. Decisão do Joaquim: corrigir agora.
**Subagentes obrigatórios:** `test-engineer`, `infra-guardian`, `revisor-geral`, `tenancy-guardian`, `privacy-guardian`, `conformidade-reviewer`
<!-- `test-engineer`, `infra-guardian` e `revisor-geral` vieram no PEDIDO do Orquestrador; os outros três são os que
     `portao-local.ts revisores` pede nesta árvore. -->

## Sintoma

`npm audit` (com dev) termina com 2 críticos, 4 high e 19 moderados:

| Pacote no lock | Gravidade | Alerta | Corrigido em |
|---|---|---|---|
| `vite` 8.3.5 | crítica | GHSA-p4f5-76q4-ffq7 (servidor de desenvolvimento exposto na rede permite execução remota) | 8.3.7 |
| `cross-spawn` 7.0.6 | crítica | GHSA-ghv9-86vm-4v8m, GHSA-m6qr-m48x-3xhh, GHSA-w3gc-668g-rf8f | 7.1.1 |
| `ws` 8.21.3 (cópia `dev`) | high | os cinco até o 8.23.3 | 8.23.4 |
| `engine.io-client` 6.6.6 | high | só pelo `ws` que ele pede | 6.6.9 |
| `undici` 8.11.2 | high | GHSA-xjj6-f33q-929c e outros | 8.12.2 |
| `parse5` 8.0.1 | high | GHSA-wp8c-jm64-5g84 | 8.1.1 |

A imagem `web` (`infra/docker/servico.Dockerfile`, estágio `web`) instala o `vite` e o `ws` (roda `npm ci` sem `--omit=dev`),
mas **não serve pelo servidor de desenvolvimento**: o `CMD` é `vite preview`, e o alerta do `vite` limita o alcance ao servidor de
desenvolvimento exposto na rede (`--host` ou `server.host`). O `tools/ci/dockerfile.test.ts` já prende o `CMD` da `web`. Nenhum
script do `apps/web` sobe o servidor de desenvolvimento.

## Fora desta correção

nada

## Causa

Alertas publicados depois das versões fixadas. Não é falha de uma tarefa. A guarda da esteira (`guarda:dependencias`) olha só
produção (`--omit=dev`) e por isso não acusava. O `vite` é declarado exato na raiz e no `apps/web`; os outros quatro chegam sem
declaração, e só o lock guardava a versão velha: `cross-spawn` (pelo `eslint`, em `^7.0.6`), `undici` e `parse5` (pelo `jsdom`, em
`^8.10.2` e `^8.0.1`) e `engine.io-client` (pelo `socket.io-client` 4.8.3, em `~6.6.1`; a 6.6.9, de 11/12, passou a pedir
`ws ^8.23.0`).

## Teste que reproduz

`tools/ci/dependencias.test.ts` › `o lock fixa todo <pacote> em <mínimo> ou mais`, nas linhas `ws`, `vite`, `cross-spawn`, `undici` e
`parse5` (a do `engine.io`, que já passava, entrou na mesma tabela). Os cinco vermelhos com o lock do HEAD
(por exemplo `node_modules/vite 8.3.5 no lock: o alerta GHSA-p4f5-76q4-ffq7 vale abaixo de 8.3.7`), verdes com o lock novo. O
`npm audit --audit-level=high` **com** dev é a prova de ponta a ponta: código 1 antes, código 0 depois. Os casos leem só o lock, sem
rede: impedem a volta da versão alertada, e não descobrem alerta novo.

## Correção

- `vite` 8.3.5 → 8.3.8 na raiz e no `apps/web` (a última de correção da mesma série; a 8.4 não é necessária). Com ela sobem o
  `rolldown` 1.2.15 → 1.2.19 (e os binários dele), o `postcss`, o `source-map-js`, o `@oxc-project/types` e o `@napi-rs/wasm-runtime`.
  Entra no lock um pacote novo, o `@rolldown/binding-wasm32-wasi`, com três `@emnapi` aninhados (dois deles beta): é opcional, de
  desenvolvimento e só para `cpu: wasm32`, e não se instala na máquina, na esteira nem na imagem (x64).
- Só no lock, dentro das faixas que já eram pedidas: `ws` de dev 8.21.3 → 8.23.4 (por `engine.io-client` 6.6.9), `cross-spawn`
  7.1.2, `undici` 8.14.1, `parse5` 8.1.1 (com `entities` 9.0.0, que ele pede).
- O lock passa a ter **um** `ws`, o do topo, marcado como de produção: as duas cópias aninhadas em 8.23.4 somem. O caso que já
  prendia o `ws` deixa de filtrar a cópia `dev`, como o item do `TODO.md` pedia.

Conferido depois:

- `npm audit` (com dev): nenhum alto nem crítico, restam 19 moderados; `--audit-level=high` sai com código 0, com e sem `--omit=dev`.
- `npm run build`: verde. `npx size-limit`: os sete tetos com folga.
- A imagem `web` serve por `vite preview`, não pelo servidor de desenvolvimento (ver "Sintoma").
- Imagem `web` reconstruída e de pé: o processo 1 é `vite preview`, `vite` 8.3.8 e um só `ws`, 8.23.4; `/@vite/client` devolve o
  `index.html` (não há servidor de desenvolvimento). `components-gallery`, `entrar` e `professor-leitura-de-folhas` (o Web Worker do
  leitor): 66 de 66.

A guarda da esteira continua em `--omit=dev`: mudar o que ela cobra não é desta correção.

## Mutações

--faltando: 0 linhas (0 blocos, 0 motivos)

Os seis primeiros blocos põem no lock uma versão alertada de cada pacote da tabela; os três últimos tiram um termo de `copiasNoLock`
e põem nela o filtro da cópia `dev`.

```mutacao
arquivo: package-lock.json
teste: tools/ci/dependencias.test.ts › o lock fixa todo engine.io em 6.6.12
   "node_modules/engine.io": {
-      "version": "6.6.13",
+      "version": "6.6.11",
```

```mutacao
arquivo: package-lock.json
teste: tools/ci/dependencias.test.ts › o lock fixa todo ws em 8.23.4
   "node_modules/ws": {
-      "version": "8.23.4",
+      "version": "8.23.3",
```

```mutacao
arquivo: package-lock.json
teste: tools/ci/dependencias.test.ts › o lock fixa todo vite em 8.3.7
   "node_modules/vite": {
-      "version": "8.3.8",
+      "version": "8.3.6",
```

```mutacao
arquivo: package-lock.json
teste: tools/ci/dependencias.test.ts › o lock fixa todo cross-spawn em 7.1.1
   "node_modules/cross-spawn": {
-      "version": "7.1.2",
+      "version": "7.1.0",
```

```mutacao
arquivo: package-lock.json
teste: tools/ci/dependencias.test.ts › o lock fixa todo undici em 8.12.2
   "node_modules/undici": {
-      "version": "8.14.1",
+      "version": "8.12.1",
```

```mutacao
arquivo: package-lock.json
teste: tools/ci/dependencias.test.ts › o lock fixa todo parse5 em 8.1.1
   "node_modules/parse5": {
-      "version": "8.1.1",
+      "version": "8.1.0",
```

```mutacao
arquivo: tools/ci/dependencias.test.ts
teste: tools/ci/dependencias.test.ts › olha a cópia do topo e a aninhada
-  Object.entries(pacotes).filter(([chave]) => chave === `node_modules/${nome}` || chave.endsWith(`/node_modules/${nome}`))
+  Object.entries(pacotes).filter(([chave]) => chave.endsWith(`/node_modules/${nome}`))
```

```mutacao
arquivo: tools/ci/dependencias.test.ts
teste: tools/ci/dependencias.test.ts › olha a cópia do topo e a aninhada
-  Object.entries(pacotes).filter(([chave]) => chave === `node_modules/${nome}` || chave.endsWith(`/node_modules/${nome}`))
+  Object.entries(pacotes).filter(([chave]) => chave === `node_modules/${nome}`)
```

```mutacao
arquivo: tools/ci/dependencias.test.ts
teste: tools/ci/dependencias.test.ts › olha a cópia do topo e a aninhada
-  Object.entries(pacotes).filter(([chave]) => chave === `node_modules/${nome}` || chave.endsWith(`/node_modules/${nome}`))
+  Object.entries(pacotes).filter(([chave, pacote]) => pacote.dev !== true && (chave === `node_modules/${nome}` || chave.endsWith(`/node_modules/${nome}`)))
```

## Recomendações sem aplicar

Nenhuma: a ordem da rodada 1 mandou aplicar todas.

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2027-01-01 10:43:53 | 2027-01-01 10:44:05 | `tenancy-guardian` | 1 | APROVADO | ab457c7b400c3478a |
| 2027-01-01 10:43:49 | 2027-01-01 10:44:13 | `test-engineer` | 1 | APROVADO | aa0909c9a35af888d |
| 2027-01-01 10:43:54 | 2027-01-01 10:44:15 | `privacy-guardian` | 1 | APROVADO | aaabe6142b945ab71 |
| 2027-01-01 10:43:56 | 2027-01-01 10:44:22 | `conformidade-reviewer` | 1 | APROVADO | aa0de72c8a9bb2071 |
| 2027-01-01 10:43:51 | 2027-01-01 10:44:24 | `revisor-geral` | 1 | APROVADO | a5428ce6097105a51 |
| 2027-01-01 10:43:50 | 2027-01-01 10:44:46 | `infra-guardian` | 1 | APROVADO | af72b17f6af608e26 |
| 2027-01-01 10:54:46 | 2027-01-01 10:55:01 | `test-engineer` | 2 | APROVADO | a2086409f5ab1aaf4 |
| 2027-01-01 10:54:48 | 2027-01-01 10:55:03 | `revisor-geral` | 2 | APROVADO | a235b00f6dbc70773 |
