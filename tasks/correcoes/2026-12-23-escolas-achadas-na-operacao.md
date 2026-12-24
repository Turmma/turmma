# Correção — dois casos da operação dependiam das escolas que outros casos deixavam no banco do e2e

**Origem:** esteira run 51456775491 (`67f9c2b`, `spec/chat-e-ferramentas-professor`), jobs `e2e 5/14` (chromebook) e `e2e 12/14` (celular).
**Subagentes obrigatórios:** `tenancy-guardian`, `test-engineer`, `revisor-geral`, `privacy-guardian`, `conformidade-reviewer`, `infra-guardian`
<!-- `tenancy-guardian`, `test-engineer` e `revisor-geral` vieram no PEDIDO do Orquestrador; os outros três, do `portao-local.ts revisores`, pelos arquivos alterados. -->

## Sintoma

`e2e/operacao-funcoes.spec.ts:324` ("com a escola escolhida: três linhas por função…"), nos dois projetos: a lista "Escolas achadas" fica
com 3 botões, e não 5, em 5 s (linha 118, `buscaComAchadasNaoRola`). O mesmo vermelho está nas execuções 51388638239 (`29dd30f1`) e
51411243026 (`74c44391`). A de `897e09a` (51359489997) foi verde.

## Fora desta correção

Nada.

## Causa

Veio da tarefa 7.0 (`ee96912b`), e não da correção `2026-12-23-nome-nfc-nfd-na-eliminacao`: a execução de `29dd30f1` já falha e não contém
o commit `47654d40` (`git merge-base --is-ancestor`).

O caso digita "Escola" e espera 5 achadas, mas semeava **uma** escola. As outras vinham do que os outros specs tinham no banco do e2e,
que é um só. A busca lê a primeira página de 25 por nome e filtra no navegador, e a esteira roda o e2e em 14 fatias. A 7.0 criou
`e2e/professor-conversa-pedido-longo.spec.ts` (4 casos por projeto), o que moveu a divisão das fatias: conferido com
`playwright test --list`, o caso passou da 9ª para a 5ª posição das fatias 5 e 12, com um caso de `operacao-escolas` antes dele em vez de
cinco. Nessa hora o banco tem menos de 5 escolas com "Escola" no nome. O código da tela e o da API não têm defeito.

**Mesmo padrão** (caso que conta com escola que outro deixou na lista, que é de todas): só as telas da operação leem essa lista, e rodei
cada um dos seis specs dela sozinho em banco novo. Um segundo caso caiu: o W7 de `e2e/operacao-escolas.spec.ts`, que não semeava escola e,
no fim, voltava à primeira página real esperando pelo menos um nome (linha 284). Os casos de antes dele no arquivo apagam o que semeiam. O
"com dado" dele também passava vazio. Ele ainda não tinha ficado vermelho na esteira.
Os outros passaram em banco novo: `operacao-funcoes` (54, o arquivo três vezes com dois trabalhadores), `operacao-uso` (30),
`operacao-convite-coordenacao` (18), `operacao-convite` (18) e `operacao` (32). Fora dos seis, `e2e/aparencia.spec.ts` (linha 249) e
`e2e/roteiro-da-demonstracao.spec.ts` (linha 136) também entram em `/operacao`: li os dois, o primeiro não afirma nada sobre escolas e o
segundo cria a própria escola e a procura pelo nome. Depois da correção, o W7 sozinho passou 20 de 20 (dez por
projeto) e o caso das Funções, 20 de 20.

## Teste que reproduz

`e2e/operacao-funcoes.spec.ts` › "com a escola escolhida: três linhas por função, cada botão só no que existe, a da coordenação só leitura;
sem rolagem a 1366 × 768 e a 360 px", rodado sozinho sobre banco novo (`docker compose -p educa-teste-2 down --volumes`).
E `e2e/operacao-escolas.spec.ts` › "W7: carregando, vazio que convida, erro com \"Tentar de novo\" e com dado; e o Nova escola sem rede", no
arquivo sobre banco novo, com um trabalhador (`chromebook`).

## Correção

Só os dois specs. O caso das Funções passa a semear as escolas que a busca tem de achar: a que ele já usava e mais cinco, semeadas antes dela (a escolhida é a primeira das seis na ordem por nome), antes de abrir a aba (a primeira
página é lida ali e fica no cache). São seis, uma a mais que as cinco da caixa: o `toHaveCount(5)` segue igual e passa a provar o corte da
tela em qualquer banco. Antes, num banco com exatamente cinco, tirar o corte não o deixaria vermelho. Os nomes começam por dígitos
(`nomeQueVemPrimeiro`), na frente de toda escola sem eles, e o `afterEach` as apaga. Nada do que o caso afirmava saiu. Nenhum código de
produção mudou.

O W7 passa a semear uma escola logo antes da primeira leitura real da lista (o carregando, o vazio e o 503 são respostas simuladas), e o
`afterEach` a apaga. Ganhou uma asserção: a escola semeada está na resposta que a tela desenha, para o "com dado" não voltar a comparar
lista vazia com lista vazia.

## Mutações

--faltando: 0 linhas (2 blocos, 0 motivos)

Só os specs mudaram. O primeiro bloco prova que o 5 das asserções é o corte da tela; o segundo, que o W7 fica vermelho se a escola semeada
não vem na lista.

```mutacao
arquivo: apps/web/src/operacao/pages/Funcoes.tsx
teste: e2e/operacao-funcoes.spec.ts › com a escola escolhida: três linhas por função, cada botão só no que existe, a da coordenação só leitura; sem rolagem a 1366 × 768 e a 360 px
falha: toHaveCount(5)
-        {achadas.slice(0, ESCOLAS_MOSTRADAS_NA_BUSCA).map((escola) => (
+        {achadas.map((escola) => (
```

```mutacao
arquivo: apps/api/src/operacao/painel/painel.service.ts
teste: e2e/operacao-escolas.spec.ts › W7: carregando, vazio que convida, erro com "Tentar de novo" e com dado; e o Nova escola sem rede
falha: toContain(semeada.id)
-      itens: lida.itens.map(({ coordenacao, orcamento, ...escola }) => ({
+      itens: lida.itens.slice(1).map(({ coordenacao, orcamento, ...escola }) => ({
```

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| test-engineer 1ª, revisor-geral 1ª | Registrar em `e2e/support/painel.ts` a conta das escolas que ficam na frente na ordem por nome | `TODO.md`: `painel.ts` não é tocado por esta correção |
| test-engineer 1ª | Caso com seis escolas em `apps/web/src/operacao/pages/Funcoes.test.tsx` que prove o corte em cinco sem banco | `TODO.md`: o arquivo não é tocado por esta correção, e o corte já está provado no e2e, com a mutação do documento |
| revisor-geral 1ª | Usar em `operacao-escolas` o mesmo ajudante `umaEscolaNoBanco()` de `operacao-uso` | `TODO.md`: o ajudante mora em `e2e/operacao-uso.spec.ts`, que esta correção não toca |
| revisor-geral 2ª | Dizer se as execuções "20 de 20" foram repetidas no código atual, ou registrar a contagem nova | Recusada como mudança: fica registrado aqui que o texto das contagens é o da 1ª rodada e não diz se foram repetidas depois da nova ordem da semeadura e da asserção do W7 |
| revisor-geral 2ª | Separar em duas frases a da seção "Correção" que junta dois "antes" e dois parênteses | Recusada: só redação do documento da correção, sem mudar o que ele afirma |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-12-24 01:11:47 | 2026-12-24 01:12:05 | `privacy-guardian` | 1 | APROVADO | aac958d2fa9adcdf3 |
| 2026-12-24 01:11:49 | 2026-12-24 01:12:06 | `conformidade-reviewer` | 1 | APROVADO | a1b92c749c2b543cd |
| 2026-12-24 01:11:43 | 2026-12-24 01:12:18 | `tenancy-guardian` | 1 | APROVADO | a55933395c862c29f |
| 2026-12-24 01:11:50 | 2026-12-24 01:12:23 | `infra-guardian` | 1 | APROVADO | a33e266a11fee18a0 |
| 2026-12-24 01:11:44 | 2026-12-24 01:12:32 | `test-engineer` | 1 | APROVADO | a6cf760e0209a5f48 |
| 2026-12-24 01:11:46 | 2026-12-24 01:12:44 | `revisor-geral` | 1 | APROVADO | aab2fc171e302ce6c |
| 2026-12-24 02:14:59 | 2026-12-24 02:15:27 | `test-engineer` | 2 | APROVADO | afdbd18f14179e6cc |
| 2026-12-24 02:15:02 | 2026-12-24 02:15:28 | `revisor-geral` | 2 | APROVADO | a0cb1d3d84f845c9f |
