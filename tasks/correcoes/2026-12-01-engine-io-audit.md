# Correção — a esteira da develop cai no `npm audit` pelo `engine.io` 6.6.10 (GHSA-v775-f652-7rv6)

**Origem:** esteira run 46624655195 em `48d38d27` (pouso da F6b), job `verificar`, etapa "dependência de produção com vulnerabilidade grave (npm audit)".
**Subagentes obrigatórios:** `test-engineer`, `infra-guardian`, `revisor-geral`
<!-- Os guardiões vieram no PEDIDO do Orquestrador: `test-engineer` (de toda correção) e `infra-guardian`. O `revisor-geral` entra
     porque a correção altera `tools/ci/dependencias.test.ts` (passo 5 de `corrigir`: toca `tools/ci/`). -->

## Sintoma

`npm audit --audit-level=high --omit=dev` termina com código 1: `engine.io <6.6.12`, severidade **high**, "Socket.IO: Engine.IO DoS via
unhandled upgrade error" (GHSA-v775-f652-7rv6). O pacote chega por `socket.io@4.8.3`, dependência de `apps/realtime` (o modo sala), e o
lock o fixava em 6.6.10.

## Fora desta correção

Nada: a árvore estava limpa.

## Causa

O alerta é posterior à última vez que o lock foi tocado (F6b, `16ce53c3`): o `engine.io` não é declarado por nenhum `package.json` do
repositório, vem de `socket.io` (`"engine.io": "~6.6.0"`), e o lock guardava a 6.6.10. A faixa `~6.6.0` já aceita a 6.6.12 e a 6.6.13
(corrigidas), então basta subir o lock; nenhum `package.json` muda, nem a guarda do `npm audit` (`tools/ci/etapas-de-guarda.ts`). Não é falha
de uma tarefa: o advisory nasceu depois, e a esteira o achou no primeiro push dela depois da publicação.

## Teste que reproduz

`tools/ci/dependencias.test.ts` › `engine.io do modo sala, fora do alerta GHSA-v775-f652-7rv6 › o lock fixa todo engine.io, o do topo e cópia aninhada, em 6.6.12 ou mais`
(percorre toda chave do lock que é `node_modules/engine.io` ou termina em `/node_modules/engine.io`), mais `a comparação de versão: <versão> no mínimo de
6.6.12 é <esperado>`, cinco casos na fronteira (6.6.11 e 6.5.99 recusadas; 6.6.12, 6.7.0 e 7.0.0 aceitas) para o auxiliar `versaoNoMinimo`.
Vermelho com o `package-lock.json` do HEAD (`node_modules/engine.io 6.6.10 no lock: o alerta vale até 6.6.11`) e verde com o lock novo. O próprio
`npm audit --audit-level=high --omit=dev` é a prova de ponta a ponta (código 1 antes, `found 0 vulnerabilities` depois), mas precisa da rede e
da base de advisories; o caso lê só o lock e roda na unidade.

## Correção

`npm update engine.io --package-lock-only`, seguido de `npm install` para a árvore local seguir o lock. O diff é só o `package-lock.json`:
`engine.io` 6.6.10 → 6.6.13 e o `ws` que ele traz, que passa a pedir `^8.23.0` (entrada própria `node_modules/engine.io/node_modules/ws`,
8.23.1; o `ws` 8.21.3 da raiz continua para o `socket.io-client` e o `socket.io-adapter`). `socket.io` segue em 4.8.3 e nenhum `package.json`
foi tocado. A guarda do `npm audit` continua como estava.

## Mutações

--faltando: 0 linhas (0 blocos, 0 motivos)

A correção não acrescenta linha de código com condição fora de teste: o diff é o lock e o caso de teste. Os três blocos abaixo provam as cláusulas
do caso: o topo da árvore vulnerável, a cópia aninhada vulnerável (ordem 1) e a fronteira 6.6.11 / 6.6.12 no lock (ordem 2).

```mutacao
arquivo: package-lock.json
teste: tools/ci/dependencias.test.ts › o lock fixa todo engine.io
   "node_modules/engine.io": {
-      "version": "6.6.13",
+      "version": "6.6.10",
```

```mutacao
arquivo: package-lock.json
teste: tools/ci/dependencias.test.ts › o lock fixa todo engine.io
-    "node_modules/engine.io-client": {
+    "node_modules/engine.io-client/node_modules/engine.io": { "version": "6.6.10" },
+    "node_modules/engine.io-client": {
```

```mutacao
arquivo: package-lock.json
teste: tools/ci/dependencias.test.ts › o lock fixa todo engine.io
   "node_modules/engine.io": {
-      "version": "6.6.13",
+      "version": "6.6.11",
```

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| test-engineer (1ª), 3 | Os testes do modo sala (`apps/realtime/test/*.int.test.ts`) não rodam no portão desta correção; olhar a esteira antes de dar por fechada | Já respondida pelo `infra-guardian` (1ª): `system.int.test.ts` e `metrics.int.test.ts` passaram, 42 de 42, com o `engine.io` 6.6.13 e o `ws` 8.23.1. A esteira roda os mesmos testes no push; nada a mudar no código |
| test-engineer (1ª), 4 | Decidir na retro se caso de lock, um por advisory, fica ou se o `npm audit` da esteira basta | Retro (D86): pauta, sem mudança de código nesta correção |
| infra-guardian (1ª), 1 | Duas versões do `ws` na árvore (8.23.1 dentro do `engine.io`, 8.21.3 na raiz); juntar quando o `socket.io-adapter` aceitar `^8.23` | Não é defeito e depende de versão do `socket.io-adapter` que não existe hoje; `TODO.md`, na próxima subida do `socket.io` |
| infra-guardian (1ª), 2 | O caso novo prende só este alerta, não substitui o `npm audit`; não precisa virar padrão para cada alerta | Não é ação: o comentário do teste já diz isso. Recusada, sem destino |
| revisor-geral (2ª) | O texto do documento citava a mensagem de falha antiga (`engine.io 6.6.10 no lock: ...`); hoje ela começa pela chave do lock | Aplicada no commit: a citação do "Teste que reproduz" agora traz `node_modules/engine.io 6.6.10 no lock: ...`. Só texto, sem caducar rodada |
| revisor-geral (2ª) | `tools/ci/dependencias.test.ts:63-64`: `a/b/c` e `x/y/z` dizem menos que `maior/menor/correcao` | Só legibilidade, em auxiliar de teste que as duas rodadas aprovaram; recusada, sem destino |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-12-01 08:22:30 | 2026-12-01 08:22:48 | `revisor-geral` | 1 | APROVADO | a03cbd169927f2646 |
| 2026-12-01 08:22:29 | 2026-12-01 08:22:58 | `test-engineer` | 1 | APROVADO | a42684b9672d9a78c |
| 2026-12-01 08:22:30 | 2026-12-01 08:23:26 | `infra-guardian` | 1 | APROVADO | a7c1bf05a49fc8bff |
| 2026-12-01 08:42:44 | 2026-12-01 08:43:01 | `revisor-geral` | 2 | APROVADO | a7b8e4b4665301a73 |
| 2026-12-01 08:42:41 | 2026-12-01 08:43:11 | `test-engineer` | 2 | APROVADO | acb557658eed6e0bf |
