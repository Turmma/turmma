# Tarefa 15.0 — Tela de leitura: câmera ou fotos, "Lida: <nome>", e a fila de envio com recuo

**Funcionalidade:** prova-no-papel · **Depende de:** 5.0, 12.0, 14.0
**Subagentes obrigatórios:** `privacy-guardian`, `infra-guardian`, `frontend-reviewer`
**Porte:** grande

## Objetivo

"Ler folhas" abre a tela de foco com a câmera ou "Escolher fotos"; cada folha mostra "Lida: <nome>" ou o que fazer; só código
e marcas sobem, com até 4 envios e recuo com variação, e nada da prova fica no aparelho.

## Contexto necessário

- `techspec.md` §5.4 (fotos uma por vez, nome pela lista), §5 "Quando falha", §9 "Leitura"
- `prd.md` RF5, RF6, RF7, RF13, RF14; casos de borda "Câmera negada", "Transferido", "Mesmo nome"
- `cenarios.md` §1 RF5, RF6 (e2e e aviso), RF7 (e2e), RF8 (a folha com dúvida não sai), RF13, c:45 (contagens locais), c:76,
  c:77; §5 "Leitura"; §6
- `docs/interface.md` 1.8 (12.0): conferir contra a tela; diferença vira divergência
- `apps/web/src/paths.ts` (`isTelaDeFoco`, o endereço da 12.0); `apps/web/src/areas/aluno/fila-de-respostas.ts`, o molde
  da fila
- **O leitor da 14.0** (`apps/web/src/areas/professor/prova-no-papel/leitor/abrir-leitor.ts`): `openLeitorDeFolha()` abre o worker
  e `read(fonte, geometria, origem)` lê uma foto (`'foto'`) ou um quadro da câmera (`'camera'`, que só responde com leitura
  depois de dois quadros iguais). **A tela passa `geometriaDaFolha(linhas)`** (do `@educa/shared`: o worker não o importa) e, na
  resposta `lida`, **confere o formato do código** (`codigoDaFolhaSchema`) e o procura na lista de folhas; o leitor só devolve o
  texto do QR. A resposta `ilegivel` é arquivo que o navegador não abriu, e `nao_lida` traz o aviso (`TEXTO_DO_AVISO`). A foto de
  teste do e2e: `generateFotoDeTeste` (`gerar-foto.fixture.ts`) e o conjunto de `conjuntoGerado()`
- **O que a 14.0 deixa para a tela cumprir** (recomendações da rodada 1 dela): (1) o código lido do QR é texto vindo do cliente: a procura vale só dentro da lista
  que `GET /papel/folhas` devolveu, e no `PUT` o repository busca a folha por `escolaId` do contexto mais o código (e o `anoLetivoId` tirado do token, se a folha estiver ligada a uma avaliação que varia por ano letivo); folha de outra escola e código inexistente
  recebem a mesma resposta (404 com o mesmo texto), e o teste de isolamento usa o código de uma folha da escola B com o token da escola A (tenancy-guardian);
  (2) a letra lida sem conferência nunca aparece ao aluno nem entra em resposta corrigida antes do lote aprovado, como a §7b exige (conformidade-reviewer);
  (3) no modo câmera, a tela só manda o próximo quadro depois da resposta do anterior, para os `ImageBitmap` não se acumularem na fila do worker, e o `read` ganha
  um prazo do lado da tela que cai em `ilegivel`, para o botão não ficar preso (infra-guardian)

## Subtarefas

- [ ] 15.1 — A tela de foco, na escola ativa; câmera traseira por `getUserMedia`, parada no `visibilitychange`; "Escolher
  fotos" (`multiple`) com o aviso fixo da galeria; câmera negada leva ao seletor
- [ ] 15.2 — O leitor da 14.0 por `import()`; fotos uma por vez, bitmap fechado, URL revogada; nome pela lista
  (`GET /papel/folhas`); código fora dela, "Esta folha não é desta prova." sem chamar a API; com o `import()`, o
  build real passa a emitir `leitor-folha-*.js`, e a entrada de 40 kB em brotli dele entra no `.size-limit.json` (§11; veio
  da 14.5, que só o provou num build de entrada virtual)
- [ ] 15.3 — A fila só em memória: até 4 `PUT`, recuo de 10 s dobrando até 60 s, ±20%, no `503` e no `429`; contagens locais;
  sair com conferência pendente confirma
- [ ] 15.4 — A rota em `routes.tsx`
- [ ] 15.5 — Testes

## Arquivos previstos

| Arquivo | Novo ou alterado |
|---|---|
| `apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.tsx`, `apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.test.tsx` | novos |
| `apps/web/src/areas/professor/prova-no-papel/fila-de-envio.ts`, `apps/web/src/areas/professor/prova-no-papel/fila-de-envio.test.ts` | novos |
| `apps/web/src/areas/professor/routes.tsx` | alterado |
| `e2e/professor-leitura-de-folhas.spec.ts`, `e2e/support/professor/folhas.ts` | novos |
| `.size-limit.json`, `tools/ci/tamanho-web.test.ts` | alterados: a entrada `apps/web/dist/assets/leitor-folha-*.js`, 40 kB, brotli |

## Testes que provam a regra

| Cenário | Tipo | O que prova | O que distingue | Caso |
|---|---|---|---|---|
| três fotos geradas | e2e | "Lida: <nome>" nas três | nomes diferentes | |
| duas "Ana Souza" | e2e | o nome pelo `alunoId` da lista | — | |
| cada `PUT` só com `marcas` e `substituir` | e2e | RF6 | o corpo conferido | |
| armazenamento do navegador com linha "Não enviada", e depois | e2e | nenhuma chave da prova em `localStorage`, `sessionStorage` e IndexedDB | a API em `503` segura a linha | |
| o aviso da galeria junto do seletor | unidade (tela) | o texto exato | — | |
| foto de outra prova | e2e | "Esta folha não é desta prova." e nenhum `PUT` | os `PUT` contados na rede | |
| folha com dúvida | unidade (tela) | não sai; "Confira <n> questões" | — | |
| API em `503`, depois volta | e2e | "Não enviada", depois "Lida", sem nova leitura | `page.clock` até o teto do primeiro intervalo | |
| dez folhas, API lenta | unidade (tela) | nunca mais de 4 `PUT` | — | |
| intervalos 10, 20, 40, 60, 60 s | unidade (tela) | cada um em ±20% | semente fixa | |
| duas sementes | unidade (tela) | intervalos diferentes | — | |
| o `429` também recua | unidade (tela) | — | — | |
| contagens locais | unidade (tela) | lidas, em conferência, não enviadas | uma de cada | |
| foto do transferido | e2e | "Lida: <nome>" e um `PUT` | fora dos ativos | |
| câmera negada | e2e | "Sem câmera. Escolha as fotos das folhas." e o seletor | permissão negada no Playwright | |
| lista não carregada | unidade (tela) | "Não foi possível carregar a turma…" | — | |
| pedindo câmera; lendo | unidade (tela) | um caso cada | — | |
| `visibilitychange` | unidade (tela) | as trilhas param | — | |
| bitmap e URL | unidade (tela) | `close` e `revokeObjectURL` chamados | espiados | |
| sair com conferência pendente | e2e | confirma | — | |
| linhas em `aria-live="polite"` | unidade (tela) | — | — | |
| "Ler folhas" no painel | e2e | 44 px | `ALVO_DE_TOQUE_PRINCIPAL_PX` | |
| cabe a 1366 × 768 | e2e | `paginaNaoRola` | com linhas na lista | |
| 360 px sem rolagem horizontal | e2e (`celular`) | `paginaNaoRola` | — | |
| `seriousViolations`; foco visível | e2e | — | — | |
| `chromebook` com CPU 4× mais lenta | e2e | a leitura termina, sem medir tempo | prazo calculado | |
| recomeço: segunda pessoa na mesma aba | e2e | linhas e fila da anterior somem; nenhum `PUT` dela sai depois | uma "Não enviada" da anterior | |
| recomeço: a mesma folha de novo | e2e | uma linha, não duas | — | |
| recomeço: resposta atrasada | e2e | o `PUT` segurado marca a linha dele, não a última | duas folhas no ar | |
| recomeço: lista recarregada depois de reimprimir | e2e | o código novo lê; o antigo, "Esta folha não é desta prova." | — | |
| o teto do leitor no `.size-limit.json` | unidade | §11 | 41 kB em brotli reprova, 40 kB passa; sem `leitor-folha-*.js` no build, "Can't find files" | |

## Como testar

- Fila: `apps/web/src/areas/aluno/respostas.test.ts › a gravação que falha NÃO tira a escolha da fila…`
- Armazenamento: `e2e/professor-turmas.spec.ts › o complemento da contestação nunca vai ao endereço, a um registro do navegador…`
- Fotos do e2e: geradas pelo `generateFotoDeTeste` da 14.0, gravadas pelo helper novo `e2e/support/professor/folhas.ts`
- `node tools/ci/e2e.ts --manter-ambiente e2e/professor-leitura-de-folhas.spec.ts`
- Teto do leitor: `tools/ci/tamanho-web.test.ts › declara 150 kB em brotli sobre a entrada sozinha…` (a lista ganha a entrada) e `› sem o chunk ${area}-*.js no build, reprova…` (o molde do "sem o arquivo")
- Telas: `professora`, o painel no papel (12.0), "Ler folhas"; com fotos escolhidas; com a câmera negada

## Autoconferência

As perguntas do modelo (`.claude/skills/criar-tasks/task-template.md`). Na 5: o "nenhum `PUT`" se lê depois do processamento
da foto. Na 10: o salto do relógio espera a tela parar.

## Fora do escopo desta tarefa

A conferência e as duas leituras (16.0); o leitor (14.0).

## Divergências resolvidas nesta tarefa

| Divergência | Motivo | Onde está na spec |
|---|---|---|

## Mutações

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
