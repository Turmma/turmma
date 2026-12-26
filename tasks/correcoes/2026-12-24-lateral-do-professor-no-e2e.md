# Correção — o e2e dos lugares do professor lia o texto do item aceso, que no trilho de Turmas sai duas vezes

**Origem:** esteira runs 51539302375 (`9f9e7268`) e 51570544356 (`7ec08f2b`)
**Subagentes obrigatórios:** `test-engineer`, `revisor-geral`, `frontend-reviewer`, `tenancy-guardian`, `privacy-guardian`, `conformidade-reviewer`, `infra-guardian`

## Sintoma

`e2e/professor-lugares.spec.ts:19`, projeto `chromebook`, fatia 6/14, 186 casos verdes e este vermelho nas duas execuções:

```
Error: expect(locator).toHaveText(expected) failed
Locator:  getByRole('navigation', { name: 'Seções', exact: true }).locator('[aria-current="page"]')
Expected: "Turmas"
Received: "TurmasTurmas"
```

A execução 51516843625 (`a8b2511d`) passou.

## Fora desta correção

nada

## Causa

Veio da tarefa 16.0 (`56d10580`, a lateral do professor começa recolhida em Turmas), e não da 15.0 (`8f8321d7`, que não toca a
casca). Em `/professor/turmas` e numa turma, a partir de 1024 px, a casca passou a desenhar o trilho, onde o item leva o rótulo duas
vezes no DOM: o `sr-only`, que dá o nome ao link, e a dica `aria-hidden`, escondida até o mouse ou o teclado chegar
(`apps/web/src/components/itens-da-lateral.tsx`). O `toHaveText` lê o `textContent`, com as duas. O produto está certo (RF2, 16.0): o
nome acessível do item continua "Turmas". O teste é que media o texto. No `celular` os itens ficam na barra de baixo, e por isso só
o `chromebook` caiu.

O portão da 16.0 não pegou: o spec não foi alterado por ela e nenhum texto saiu da web.

**Mesmo padrão.** `grep` em `e2e/` por `toHaveText`, `toContainText` e `aria-current` sobre os links de `Seções` e da lateral.
Só o `toHaveText` de um link lê o texto em dobro; as asserções de `aria-current` conferem o atributo ou a contagem. Conferidos, pela
leitura da tela em que cada `toHaveText` roda, e nenhum no trilho de Turmas:

- professora, no Início: `professor-lugares.spec.ts:32`, `areas.spec.ts` (177 e, em "Sua conta", 184) e `casca.spec.ts:395` (360 px);
- professora, na gaveta a 900 px, no Início: `casca.spec.ts:578`;
- professora, a 360 px, na barra de baixo: `casca-no-celular.spec.ts:85` e `professor-conversas.spec.ts:231`;
- professora, fora de Turmas: `meus-dados.spec.ts:358`;
- aluno: `areas.spec.ts:319`, `casca-no-celular.spec.ts:183`, `meus-dados.spec.ts:305` e `escola-e-vinculos.spec.ts:207`;
- coordenação: `areas.spec.ts` (423 e 618) e `casca-no-celular.spec.ts:219`.

A esteira não apontou nenhum deles nas duas execuções. Só caiu a linha 60 de antes da correção.

## Teste que reproduz

`e2e/professor-lugares.spec.ts` › a lateral tem Início, Ferramentas e Turmas, e "Seu time" com o Assistente… (`chromebook`)

## Correção

Uma linha de `e2e/professor-lugares.spec.ts`: `toHaveText('Turmas')` passou a `toHaveAccessibleName('Turmas')`, com o motivo em
comentário. O nome acessível é o que o trilho e a lateral aberta têm igual. O localizador continua o dos itens com
`aria-current`, e em modo estrito o matcher exige um só: dois itens acesos, ou nenhum, seguem vermelhos. Nenhum código de produção
mudou.

Vermelho antes, no spec sem mudança e isolado: `chromebook` com `Received: "TurmasTurmas"`, `celular` verde. Depois: o spec inteiro
dez vezes seguidas em cada projeto (`--repeat-each=10`), 20 de 20.

## Mutações

`--faltando: 0 linhas (2 blocos, 0 motivos)`

O item do trilho com outro nome:

```mutacao
arquivo: apps/web/src/components/itens-da-lateral.tsx
teste: e2e/professor-lugares.spec.ts › a lateral tem Início, Ferramentas e Turmas
falha: toHaveAccessibleName('Turmas')
-            <span className="sr-only">{item.rotulo}</span>
+            <span className="sr-only">Aulas</span>
```

Outro item aceso junto, só no trilho:

```mutacao
arquivo: apps/web/src/components/itens-da-lateral.tsx
teste: e2e/professor-lugares.spec.ts › a lateral tem Início, Ferramentas e Turmas
falha: toHaveAccessibleName('Turmas')
-        aria-current={aqui ? 'page' : undefined}
+        aria-current={aqui || trilho ? 'page' : undefined}
```

## Recomendações sem aplicar

nenhuma

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-12-24 22:17:17 | 2026-12-24 22:17:35 | `tenancy-guardian` | 1 | APROVADO | abf25f3e3520af633 |
| 2026-12-24 22:17:20 | 2026-12-24 22:17:37 | `privacy-guardian` | 1 | APROVADO | af0e673117f27d81e |
| 2026-12-24 22:17:26 | 2026-12-24 22:17:41 | `infra-guardian` | 1 | APROVADO | a87feb92e8d23d0f2 |
| 2026-12-24 22:17:14 | 2026-12-24 22:17:42 | `frontend-reviewer` | 1 | APROVADO | a73577e06aa3ef635 |
| 2026-12-24 22:17:23 | 2026-12-24 22:17:44 | `conformidade-reviewer` | 1 | APROVADO | a7dcdceaaa0c6213c |
| 2026-12-24 22:17:10 | 2026-12-24 22:17:48 | `revisor-geral` | 1 | APROVADO | a7cdd08d36bf5b0ff |
| 2026-12-24 22:17:07 | 2026-12-24 22:18:14 | `test-engineer` | 1 | APROVADO | a2e1cb07418cddc14 |
