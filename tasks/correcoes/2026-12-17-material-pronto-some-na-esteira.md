# Correção — a tela Material abre com uma leitura presa na rede do navegador, e o e2e desiste antes de a tela se recuperar

**Origem:** esteira run `50170972102` (commit `0b521e3`), `e2e/material.spec.ts:555` [celular]: a linha "Capítulo pronto" não
mostrou "Pronto · 12 páginas" em 20 s. Pedido do Orquestrador em 17/12/2026.
**Subagentes obrigatórios:** `frontend-reviewer`, `test-engineer`, `revisor-geral`, `tenancy-guardian`, `privacy-guardian`, `conformidade-reviewer`, `infra-guardian`
<!-- Os três primeiros vieram no PEDIDO do Orquestrador. Os outros quatro são os que `portao-local.ts revisores` pede pelos arquivos de `e2e/`. -->

## Sintoma

```
Error: expect(locator).toBeVisible() failed
Locator: getByRole('main')…filter({ hasText: 'Capítulo pronto' }).getByText('Pronto · 12 páginas')
Timeout: 20000ms · element(s) not found          at e2e/material.spec.ts:562
```

193 casos passaram. O `error-context.md` mostra o `main` com `status: Carregando os materiais…` e `status: Carregando o resumo…`.

## Fora desta correção

Nada: o pedido veio sem arquivos da tarefa em curso.

## Causa

**Não é regressão da tarefa 11.0.** O `5140c71c` não toca a tela Material, o cliente da API nem os specs dela.

**O que o traço mostra** (`traco-do-e2e-10`, lido nesta correção): o `GET /v1/materiais` respondeu 200 em 16 ms. O
`/v1/materiais/resumo`, o `/v1/disciplinas` e o `/v1/series` receberam o cabeçalho (200) e **nunca o corpo** até o fim do caso. A
tela espera os materiais **e** as disciplinas, e ficou em "Carregando os materiais…".

**Por que as leituras saíram na rede lenta:** `abrirMaterial` devolvia a rede do perfil quando o título "Escola" aparecia. O título
é da moldura; o pedaço da tela Material e as leituras dela vêm depois, e saíram já com a rede lenta de volta. É a família da trava da
rede do navegador sob a rede do perfil (`2026-11-15-e2e-pedidos-do-titular`). A causa dentro do Chromium continua **sem prova**.

**Por que o caso caiu, se a tela se recupera:** o cliente larga a leitura aos 20 s (`PRAZOS_DA_CHAMADA_MS.leitura`) e o TanStack
Query repete 1 s depois. O caso esperava os mesmos 20 s e desistia antes. Conferido segurando a primeira leitura sem recarga: a lista
apareceu, e o caso levou 23 s nos dois projetos. **O produto se comporta como deve, e não muda.**

**Mesmo padrão** (a função de abertura da tela Material que devolve a rede lenta no título): os seis `e2e/material*.spec.ts`, todos
alcançados por esta correção. `abrirMaterial` (`material`, `material-painel`, `material-classificacao`, `material-resumo`),
`abrirMaterialPeloEndereco`, `abrirCobertura` e `abrirLicencas`.

**Fora do alcance:** (1) os specs das outras telas, que também abrem por `abrirPelaApiSemMedirAPrimeiraCarga`: não foram conferidos,
e cada tela precisa dizer qual é o conteúdo dela. Foi para o `TODO.md`. (2) A leitura que sai depois da abertura, por um clique dentro
do caso ou pelo login da segunda pessoa, continua na rede do perfil, como antes: é o que esses casos percorrem.

## Teste que reproduz

`e2e/material-painel.spec.ts` › `a abertura recarrega uma vez e devolve a tela com a lista lida`: a rota segura a primeira
leitura das disciplinas e não a responde. O caso **não afirma** que a espera corre antes de a rede lenta voltar: isso é da estrutura
do código (`aguardar` de `abrirPelaApiSemMedirAPrimeiraCarga`).

**Vermelho antes** nos dois projetos (a lista não estava na tela quando a abertura devolveu). O caso nasceu em `material.spec.ts` e
mudou de arquivo porque lá passava do limite de 800 linhas do lint; o vermelho no arquivo novo é o primeiro bloco de mutação.
**Verde depois** e estável: 20 de 20 (`--repeat-each=10`, os dois projetos, `--workers=2`), de 7,0 a 7,5 s.

Os dois casos de `e2e/guardas.spec.ts` (`a espera das leituras da tela…`) provam cada linha do ajudante com uma página servida pela
rota.

## Correção

Só e2e muda.

- `e2e/support/coordenacao.ts`: `esperarAsLeiturasDaTela(page, conteudo)` espera o conteúdo da tela e nenhum "Carregando…" no
  `main`, dentro de `esperarATela`: a leitura que trava mesmo assim ganha a recarga de sempre, com a anotação e o aviso da esteira.
- As funções de abertura dos seis specs a chamam antes de a rede do perfil voltar: as leituras da primeira carga deixam de sair na
  rede lenta, que é o que o ajudante de carga já diz não medir.
- `leituraSegurada`: os dois casos que seguram uma leitura de propósito na abertura (`os estados sem dado…` e `o "Enviar material"
  não sai do lugar…`) abrem sem a espera.

- O caso `sem licença…`, que abre com `aguardar` próprio, espera "Nenhum material ainda" pelo mesmo ajudante: o conteúdo segue
  exigido, e agora também nenhum "Carregando…" (o resumo e as séries) antes de a rede lenta voltar.
- **Endereço que abre o painel modal** (`abrirMaterialPeloEndereco` com `?material=`), conferido numa página mínima com `showModal`
  e o `<dialog>` dentro do `main`, como o `Sheet` do produto: o Playwright continua achando o `main` e o `status` de dentro do
  diálogo (contagem 1). A espera não fica vazia e alcança o "Carregando os capítulos…" do painel; nada mudou.

Nenhuma asserção de regra saiu nem mudou, e nenhum caso ganhou prazo maior.

## Mutações

--faltando: 0 linhas (0 blocos, 0 motivos)

```mutacao
arquivo: e2e/material-painel.spec.ts
teste: e2e/material-painel.spec.ts › a abertura recarrega uma vez e devolve a tela com a lista lida
falha: getByText('Pronto · 12 páginas').count()).toBe(1)
-    await esperarAsLeiturasDaTela(page, lista(page))
```

```mutacao
arquivo: e2e/support/coordenacao.ts
teste: e2e/guardas.spec.ts › espera o conteúdo que ainda não montou, mesmo sem nenhum Carregando… na tela
falha: expect(await lista(page).count()).toBe(1)
-    await expect(conteudo).toBeVisible({ timeout })
```

```mutacao
arquivo: e2e/support/coordenacao.ts
teste: e2e/guardas.spec.ts › com o conteúdo montado, espera o Carregando… do `main` sumir
falha: expect(await page.getByRole('main').getByRole('status').count()).toBe(0)
-    await expect(carregando).toHaveCount(0, { timeout })
```

**Sem mutação** de produção: nenhum arquivo de `apps/*/src` nem de `packages/*/src` mudou.

## Recomendações sem aplicar

Rodada 1 (`.processo/ordens/2026-12-17-material-pronto-some-na-esteira-r1.md`):

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| revisor-geral (1ª) | `PRAZO_DA_ABERTURA_TRAVADA_MS = 5_000`: a carga depois da recarga tem só 5 s; folga pequena no runner da esteira | `TODO.md`. O próprio revisor condiciona: "Se cair, convém subir o prazo da segunda espera, mantendo o da primeira curto" |
| test-engineer (1ª) | As outras cinco chamadas de `esperarAsLeiturasDaTela` não têm mutação | Recusada: o revisor não pede mudança ("fica só como registro para a retro"); o mecanismo está provado pelos três blocos |
| infra-guardian (1ª) | Medir em produção quantas leituras o cliente larga pelo prazo de 20 s e quanto a tela leva para carregar | `TODO.md`, para a validação |
| infra-guardian (1ª) | Levar a espera para o `loadUnthrottled`, corrigindo todas as telas de uma vez | Já está como alternativa no item do `TODO.md`; fazer agora alcançaria specs fora desta correção |
| frontend-reviewer (1ª) | No celular, o nome da escola no topo vira "Colég..." (já existia) | `TODO.md`: esta correção não toca `apps/web` |
| frontend-reviewer (1ª) | "Séries atribuídas na migração", em `ResumoDoMaterial.tsx`, usa termo pouco claro para a coordenação (já existia) | `TODO.md`: esta correção não toca `apps/web` |

Rodada 2 (`.processo/ordens/2026-12-17-material-pronto-some-na-esteira-r2.md`):

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| revisor-geral (2ª) | No caso "sem licença", o prazo deixou de ser `SIGN_IN_TIMEOUT_MS` (20 s) e passou a ser o da espera da tela de `esperarATela`, que recarrega a página; o documento poderia dizer isso | Sem mudança: esta linha já deixa o fato registrado no documento |
| revisor-geral (2ª) | Linha em branco no meio da lista de "Correção" do documento separa os dois itens novos dos anteriores | Recusada: cosmético, como o próprio revisor diz |
| test-engineer (2ª) | A conferência do painel modal (`<dialog>` com `showModal` dentro do `main`) está escrita no documento, mas não virou teste; um terceiro caso em `e2e/guardas.spec.ts`, com a mesma página mínima, guardaria isso | `TODO.md`: o revisor não bloqueia, porque não é cláusula nova desta correção |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-12-17 23:53:22 | 2026-12-17 23:53:41 | `tenancy-guardian` | 1 | APROVADO | a79e25102da99a09b |
| 2026-12-17 23:53:28 | 2026-12-17 23:53:52 | `privacy-guardian` | 1 | APROVADO | ad8a6de6b02a39c6e |
| 2026-12-17 23:53:41 | 2026-12-17 23:53:57 | `infra-guardian` | 1 | APROVADO | a5d658e5fa72ba0e4 |
| 2026-12-17 23:53:34 | 2026-12-17 23:54:03 | `conformidade-reviewer` | 1 | APROVADO | a999297c4817f6fa2 |
| 2026-12-17 23:53:04 | 2026-12-17 23:54:07 | `frontend-reviewer` | 1 | APROVADO | a7c7928ba1b1999d9 |
| 2026-12-17 23:53:16 | 2026-12-17 23:54:19 | `revisor-geral` | 1 | APROVADO | abe03b8e6773d5760 |
| 2026-12-17 23:53:10 | 2026-12-17 23:54:46 | `test-engineer` | 1 | APROVADO | a6b3029c294080437 |
| 2026-12-18 00:07:52 | 2026-12-18 00:08:20 | `revisor-geral` | 2 | APROVADO | a35518ec8c2663f0b |
| 2026-12-18 00:07:45 | 2026-12-18 00:08:23 | `test-engineer` | 2 | APROVADO | aa8880059f373461d |
