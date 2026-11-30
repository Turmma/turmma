# Correção — o ESLint varre `.processo/` (ignorada pelo git) e um script temporário da Mesa derruba o portão de outra linha

**Origem:** uso: o portão da linha 3 caiu duas vezes em 30/11 (04:28 e 04:53) por causa de um script temporário em `.processo/ordens/`.
**Subagentes obrigatórios:** `test-engineer`, `revisor-geral`, `tenancy-guardian`, `privacy-guardian`, `conformidade-reviewer`, `infra-guardian`
<!-- O PEDIDO do Orquestrador ditou `test-engineer` e `revisor-geral`. A correção leva 3 arquivos fora de `tasks/` e não toca
     `.github/`, `tools/ci/` nem `tools/processo/`: o `revisor-geral` entra porque o pedido o dita, não pelo limite do passo 5.
     Os outros quatro entram porque `portao-local.ts revisores` os pede: `eslint.config.mjs` e `tools/guardas/` caem no padrão dos
     quatro guardiões (`guardioes-por-caminho.ts`). -->


## Sintoma

`npm run lint` (e, por ele, o portão da tarefa) falha com erro de regra num arquivo de `.processo/ordens/`: a pasta é do time,
fica fora do git (`.gitignore:26`), e o ESLint a percorre como se fosse código do produto. Cada linha tem a sua `.processo/`,
mas o script que a Mesa deixa ali durante uma rodada pode estar presente quando o portão da mesma árvore roda o lint.

## Fora desta correção

Nada: a árvore estava limpa.

## Causa

O bloco `ignores` do `eslint.config.mjs` lista `node_modules`, `dist`, os relatórios do Playwright, as fixtures de violação, `mockups/`
e `.claude/worktrees/`, e não `.processo/`. O `.gitignore` não vale para o ESLint no modo de configuração plana (ele só obedece ao
`ignores` da configuração), então tudo que a pasta guarda em `.ts`, `.mjs` ou `.js` entra no lint. A pasta nasceu depois da lista
(D78) e ninguém a pôs lá: os arquivos que ela guarda eram só texto, e o primeiro script (`.ts`) a quebrou.

## Teste que reproduz

`tools/guardas/guardas.test.ts` › `o lint ignora .processo/, e o que está ao lado dele continua varrido`: vermelho no HEAD
(`.processo/ordens/conferir-rodada.ts` não era ignorado: "expected false to be true"), verde com o ignore. O mesmo caso confere
que os vizinhos de nome parecido (`tools/processo/…`, `tools/processo.ts`, `tasks/processo/…`, `processo/…` sem o ponto) e o
código do produto continuam varridos: o ignore não é largo.

## Correção

`eslint.config.mjs`: `'.processo/**'` entra nos `ignores`, com o motivo em comentário. Duas consequências em
`tools/guardas/filtros-casam.test.ts`, que confere que todo item de `ignores` casa um arquivo da base ou tem exceção nominal com
motivo: `.processo/**` entra em `EXCECOES_NOMINAIS` (a pasta não é versionada, então não casa nada na base), e o mínimo da fonte
`eslint.config.mjs, ignores` passa de 8 para 9, o número de hoje.

## Mutações

--faltando: 0 linhas (1 blocos, 0 motivos)

```mutacao
arquivo: eslint.config.mjs
teste: tools/guardas/guardas.test.ts › o lint ignora .processo/, e o que está ao lado dele continua varrido
       // Sem isto o lint varre o que uma linha deixou ali e derruba o portão de outra.
-      '.processo/**',
```

## Recomendações sem aplicar

Aplicada na rodada 1: o comentário do teste novo repetia o motivo do ignore e ficou só com a data e o sintoma (revisor-geral, 1ª).

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| revisor-geral (1ª) | `'.processo/**'` só vale para a `.processo/` da raiz; se um workspace criar a sua, o padrão passa a ser `'**/.processo/**'` | Recusada: o próprio revisor diz "Não há motivo para mudar agora"; o `.gitignore:26` e o carimbo só põem a pasta na raiz, e `'**/.processo/**'` alargaria o ignore sem caso que o peça |
| privacy-guardian (1ª) | Lembrete: as fotos de `tools/vitrine/` saem só de seed sintético, mesmo fora do git (regra 20, item 17) | Sem mudança de código: a regra já vale e não é alterada por esta correção; fica para a retro |
| conformidade-reviewer (1ª) | O comentário de `.gitignore:24` descreve `.processo/` só como "carimbo do portão local"; alinhar com o comentário novo do `eslint.config.mjs` | `TODO.md`: o `.gitignore` não é arquivo desta correção (aplicar o caducaria todos os revisores por texto), e é só comentário |
| test-engineer (1ª) | O Vitest tem o mesmo buraco: `ignorados` em `vitest.config.ts:13` não inclui `.processo/**`, e os projetos `unidade` e `integracao` coletam `**/*.test.{ts,tsx}`, então um `*.test.ts` deixado em `.processo/` entra no `npm run test` de outra linha | `TODO.md`, para o Orquestrador decidir sobre uma correção própria: muda comportamento em `vitest.config.ts`, que esta correção não toca, e o documento declara o escopo no ESLint |
| test-engineer (1ª) | O mínimo de 9 em `filtros-casam` é só um piso; o teste que prova a regra é o de `guardas.test.ts` | Sem ação: o revisor registra como observação; o teste citado no bloco de "Mutações" já é o que prova |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-11-30 05:41:17 | 2026-11-30 05:41:24 | `tenancy-guardian` | 1 | APROVADO | a4d56c68d8332d077 |
| 2026-11-30 05:41:16 | 2026-11-30 05:41:28 | `revisor-geral` | 1 | APROVADO | af63c134902b91197 |
| 2026-11-30 05:41:18 | 2026-11-30 05:41:33 | `privacy-guardian` | 1 | APROVADO | ac671ac0a0e69c9bc |
| 2026-11-30 05:41:19 | 2026-11-30 05:41:33 | `conformidade-reviewer` | 1 | APROVADO | a1302a858b13c4437 |
| 2026-11-30 05:41:20 | 2026-11-30 05:41:37 | `infra-guardian` | 1 | APROVADO | ace7318acdc2c8a7b |
| 2026-11-30 05:41:15 | 2026-11-30 05:42:07 | `test-engineer` | 1 | APROVADO | aecb1e5c505d898a8 |
| 2026-11-30 05:50:59 | 2026-11-30 05:51:13 | `test-engineer` | 2 | APROVADO | ac40acf720700d97c |
| 2026-11-30 05:51:04 | 2026-11-30 05:51:16 | `revisor-geral` | 2 | APROVADO | aa9b983e7a597afaf |
