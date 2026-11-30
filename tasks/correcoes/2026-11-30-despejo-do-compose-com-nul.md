# Correção — o teste do despejo da falha recusa a linha que chega com bytes NUL entre o prefixo do compose e o carimbo do Docker

**Origem:** esteira run 46470828140 (job integração 1/3, `spec/prova-no-papel`, `dea927b`), `tools/ci/compose.int.test.ts › o despejo da falha sai cruzável`; veio depois da 19.0 e fora do código da F6b.
**Subagentes obrigatórios:** `infra-guardian`, `test-engineer`, `revisor-geral`
<!-- Os guardiões vieram no PEDIDO do Orquestrador. `revisor-geral`: a correção toca `tools/ci/`, que o passo 5 de `corrigir` obriga. -->

## Sintoma

`AssertionError: linha sem carimbo do Docker: "postgres-1  | \u0000\u00002026-11-30T17:17:48.753209733Z 2026-11-30 17:17:48.751 UTC [66] FATAL:  terminating connection due to ad": expected undefined to be defined`
(`tools/ci/compose.int.test.ts:267`). A linha **traz** o prefixo do compose e o carimbo do Docker, inteiros e na ordem certa; entre os
dois ficaram dois bytes NUL. A regex do leitor só aceitava espaço e `|` ali.

## Fora desta correção

Nada: nenhuma tarefa em curso.

Também não entra: descobrir de onde vêm os NULs. Ver "Causa".

## Causa

**O leitor checava mais do que o despejo promete.** O que o despejo da falha promete é o carimbo do Docker logo depois do prefixo
(`ETAPA_DO_LOG_DA_FALHA`, `--timestamps`), que é o que ordena linhas de serviços diferentes. Dois bytes zero entre o prefixo e o
carimbo não tiram nada disso, mas a regex `^(serviço)\s+(?:\|\s+)?(carimbo)\s` não os previa. É a mesma família da correção
`2026-10-24-despejo-sem-barra-do-compose` (esteira 40095652612): a ferramenta de fora entrega, de vez em quando, um byte a mais ou a
menos no prefixo, e o teste ficava vermelho sem que o despejo tivesse perdido a promessa.

**O que não se achou:** por que o `docker compose logs` entregou NULs ali. A linha é a primeira que o Postgres escreve ao ser
derrubado (`FATAL: terminating connection due to administrator command`), o que sugere um arquivo de log do Docker lido logo depois
de uma escrita interrompida (bloco zerado), mas isso é hipótese: não reproduz com o ambiente de pé, e a correção não finge saber
mais do que o log mostra. A mensagem da asserção já usa `JSON.stringify`, então o próximo byte estranho aparece escrito.

## Teste que reproduz

`tools/ci/despejo-da-falha.test.ts › lê a linha da esteira 46470828140, a que chegou com dois NULs entre o prefixo e o carimbo do Docker`
(a linha literal do log da esteira). Vermelho antes (`expected undefined to be 'postgres-1'`), verde depois.

A intermitência em si não se reproduz de forma determinística (ver "Causa"); o que substitui o vermelho do `compose logs` é a linha
literal da esteira como entrada de uma função pura, e a prova da estabilidade do caso de integração abaixo.

O que a tolerância **não** afrouxa, com caso próprio: NULs sem carimbo nenhum depois, NUL depois do começo da mensagem em vez de logo após o prefixo,
e outro byte de controle, o SOH, no lugar do NUL, continuam recusados.

**Estabilidade:** `npx vitest run --project integracao tools/ci/compose.int.test.ts -t "o despejo da falha sai cruzável"`, dez vezes
seguidas: 10 de 10 verdes (30/11/2026, nesta árvore). Prova que o caso não regrediu; não prova que o NUL não volta, e para isso vale
a unidade com a linha literal.

## Correção

- `tools/ci/despejo-da-falha.ts`: a regex ganha `\0*` entre o prefixo e o carimbo. Só o byte NUL é tolerado ali; qualquer outro
  caractere, o carimbo do próprio Postgres, do Redis e do Caddy, e o deslocamento `-03:00`, seguem recusados. O carimbo do Docker
  continua exigido logo depois do prefixo (`T` e `Z` literais).
- `tools/ci/despejo-da-falha.test.ts`: a linha da esteira, e três recusas (NULs sem carimbo; NUL depois do começo da mensagem; outro byte de controle no lugar do NUL).
- `tools/ci/compose.int.test.ts` não muda: a asserção continua exigindo o carimbo do Docker em toda linha.

## Mutações

Sai: a tolerância ao NUL entre o prefixo e o carimbo.

```mutacao
arquivo: tools/ci/despejo-da-falha.ts
teste: tools/ci/despejo-da-falha.test.ts › lê a linha da esteira 46470828140, a que chegou com dois NULs entre o prefixo e o carimbo do Docker
-const PARTIDA = /^([A-Za-z][\w.-]*)\s+(?:\|\s+)?\0*(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?Z)\s/
+const PARTIDA = /^([A-Za-z][\w.-]*)\s+(?:\|\s+)?(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?Z)\s/
```

Sai: a exigência de que o carimbo do Docker venha logo depois do prefixo (qualquer coisa no meio passaria).

```mutacao
arquivo: tools/ci/despejo-da-falha.ts
teste: tools/ci/despejo-da-falha.test.ts › recusa NUL depois do começo da mensagem: o carimbo do Docker não está logo depois do prefixo
-const PARTIDA = /^([A-Za-z][\w.-]*)\s+(?:\|\s+)?\0*(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?Z)\s/
+const PARTIDA = /^([A-Za-z][\w.-]*)\s+(?:\|\s+)?[\s\S]*?(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?Z)\s/
```

Sai: a restrição ao byte NUL (qualquer byte de controle passaria entre o prefixo e o carimbo).

```mutacao
arquivo: tools/ci/despejo-da-falha.ts
teste: tools/ci/despejo-da-falha.test.ts › recusa outro byte de controle, o SOH, no lugar do NUL: só o NUL é tolerado antes do carimbo do Docker
-const PARTIDA = /^([A-Za-z][\w.-]*)\s+(?:\|\s+)?\0*(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?Z)\s/
+const PARTIDA = /^([A-Za-z][\w.-]*)\s+(?:\|\s+)?[\0-\u001f]*(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?Z)\s/
```

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-11-30 19:19:04 | 2026-11-30 19:19:16 | `infra-guardian` | 1 | APROVADO | a6ee53b1d3ba450eb |
| 2026-11-30 19:19:06 | 2026-11-30 19:19:26 | `revisor-geral` | 1 | APROVADO | a372d60222a3718fd |
| 2026-11-30 19:19:05 | 2026-11-30 19:19:46 | `test-engineer` | 1 | APROVADO | a9302e1acb3632aa1 |
| 2026-11-30 19:37:27 | 2026-11-30 19:37:44 | `test-engineer` | 2 | APROVADO | a7e155d31a2f5772f |
| 2026-11-30 19:37:31 | 2026-11-30 19:37:46 | `revisor-geral` | 2 | APROVADO | ab9eaf2069559eca7 |
