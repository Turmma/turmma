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
- `docs/interface.md` 1.9 (12.0): conferir contra a tela; diferença vira divergência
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

- [x] 15.1 — A tela de foco, na escola ativa; câmera traseira por `getUserMedia`, parada no `visibilitychange`; "Escolher
  fotos" (`multiple`) com o aviso fixo da galeria; câmera negada leva ao seletor
- [x] 15.2 — O leitor da 14.0 por `import()`; fotos uma por vez, bitmap fechado, URL revogada; nome pela lista
  (`GET /papel/folhas`); código fora dela, "Esta folha não é desta prova." sem chamar a API; com o `import()`, o
  build real passa a emitir `leitor-folha-*.js`, e a entrada de 40 kB em brotli dele entra no `.size-limit.json` (§11; veio
  da 14.5, que só o provou num build de entrada virtual)
- [x] 15.3 — A fila só em memória: até 4 `PUT`, recuo de 10 s dobrando até 60 s, ±20%, no `503` e no `429`; contagens locais;
  sair com conferência pendente confirma
- [x] 15.4 — A rota em `routes.tsx`
- [x] 15.5 — Testes

## Arquivos previstos

| Arquivo | Novo ou alterado |
|---|---|
| `apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.tsx`, `apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.test.tsx` | novos |
| `apps/web/src/areas/professor/prova-no-papel/fila-de-envio.ts`, `apps/web/src/areas/professor/prova-no-papel/fila-de-envio.test.ts` | novos |
| `apps/web/src/areas/professor/routes.tsx` | alterado |
| `e2e/professor-leitura-de-folhas.spec.ts`, `e2e/support/professor/folhas.ts` | novos |
| `.size-limit.json`, `tools/ci/tamanho-web.test.ts` | alterados: a entrada `apps/web/dist/assets/leitor-folha-*.js`, 40 kB, brotli |
| `apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.ts`, `…/leitura-de-folhas.test.ts` | novos: o que a tela faz com a resposta do leitor (nome pela lista, linhas, contagens, dedupe), separado da tela para a regra ter teste sem DOM |
| `apps/web/src/areas/professor/prova-no-papel/api.ts`, `api.test.ts`; `apps/web/src/paths.ts`, `paths.test.ts`; `apps/web/chunk-names.ts`, `chunk-names.test.ts` | alterados: `readFolha`, a tela de foco, o nome do chunk |
| `packages/shared/src/atividade/prova-no-papel.ts` (+ teste), `folhas.repository.ts`, `prova-no-papel.service.ts`, `folhas.int.test.ts`, `contracts.test.ts`, as fixtures de `FolhasResponse` | alterados: `questoes` em `GET /papel/folhas` (Divergências, linha 1) |
| `e2e/support/atividade-db.ts`, `e2e/support/seed.ts`, `leitor/gerar-foto.fixture.ts`, `leitor/folha-desenhada.ts` | alterados: o que o e2e novo precisa (a folha e a reimpressão por SQL, o vínculo encerrado, a foto gerada) |
| `docs/interface.md` (1.9), `techspec.md` (§4, §5.4, §9), `9_task.md` | alterados: a spec depois do que a tarefa achou (Divergências) |

## Testes que provam a regra

| Cenário | Tipo | O que prova | O que distingue | Caso |
|---|---|---|---|---|
| três fotos geradas | e2e | "Lida: <nome>" nas três | nomes diferentes | `e2e/professor-leitura-de-folhas.spec.ts › três fotos: "Lida: <nome>" nas três` |
| duas "Ana Souza" | e2e | o nome pelo `alunoId` da lista | — | `e2e/professor-leitura-de-folhas.spec.ts › duas "Ana Souza": o nome vem do aluno da folha`; `apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.test.ts › duas "Ana Souza" na turma` |
| cada `PUT` só com `marcas` e `substituir` | e2e | RF6 | o corpo conferido | `e2e/professor-leitura-de-folhas.spec.ts › três fotos`; `apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.test.ts › o corpo do PUT tem só` |
| armazenamento do navegador com linha "Não enviada", e depois | e2e | nenhuma chave da prova em `localStorage`, `sessionStorage` e IndexedDB | a API em `503` segura a linha | `e2e/professor-leitura-de-folhas.spec.ts › a API em 503 deixa "Não enviada, tentando de novo"` |
| o aviso da galeria junto do seletor | unidade (tela) | o texto exato | — | `apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.test.tsx › o aviso fixo da galeria está junto do seletor` |
| foto de outra prova | e2e | "Esta folha não é desta prova." e nenhum `PUT` | os `PUT` contados na rede | `e2e/professor-leitura-de-folhas.spec.ts › a foto de outra prova diz` |
| folha com dúvida | unidade (tela) | não sai; "Confira <n> questões" | — | `apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.test.tsx › as contagens locais aparecem`; `apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.test.ts › uma questão em conferência: nenhum PUT` |
| API em `503`, depois volta | e2e | "Não enviada", depois "Lida", sem nova leitura | `page.clock` até o teto do primeiro intervalo | `e2e/professor-leitura-de-folhas.spec.ts › a API em 503 deixa "Não enviada, tentando de novo"`; `apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.test.ts › o 503 deixa a linha` |
| dez folhas, API lenta | unidade (fila) | nunca mais de 4 `PUT` | — | `apps/web/src/areas/professor/prova-no-papel/fila-de-envio.test.ts › dez folhas com a API lenta nunca passam de 4` |
| intervalos 10, 20, 40, 60, 60 s | unidade (fila) | cada um em ±20% | semente fixa | `apps/web/src/areas/professor/prova-no-papel/fila-de-envio.test.ts › os intervalos são 10, 20, 40, 60 e 60 s` |
| duas sementes | unidade (fila) | intervalos diferentes | — | `apps/web/src/areas/professor/prova-no-papel/fila-de-envio.test.ts › duas sementes dão intervalos diferentes` |
| o `429` também recua | unidade (fila) | — | — | `apps/web/src/areas/professor/prova-no-papel/fila-de-envio.test.ts › o 429 também recua` |
| contagens locais | unidade (loja) | lidas, em conferência, não enviadas | uma de cada | `apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.test.ts › lidas, em conferência e não enviadas: uma de cada` |
| foto do transferido | e2e | "Lida: <nome>" e um `PUT` | fora dos ativos | `e2e/professor-leitura-de-folhas.spec.ts › o aluno transferido depois da aplicação` |
| câmera ausente | e2e | "Sem câmera. Escolha as fotos das folhas." e o seletor | o Playwright sem câmera (`getUserMedia` sem dispositivo) | `e2e/professor-leitura-de-folhas.spec.ts › três fotos` |
| câmera negada | unidade (tela) | o mesmo texto e o seletor | a permissão recusada (`getUserMedia` rejeita) | `apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.test.tsx › a câmera negada diz` |
| lista não carregada | unidade (tela) | "Não foi possível carregar a turma…" | — | `apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.test.tsx › a lista que não carregou diz` |
| pedindo câmera; lendo | unidade (tela) | um caso cada | — | `apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.test.tsx › pedindo a câmera, diz`; `apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.test.tsx › o leitor que não responde estoura o prazo` |
| `visibilitychange` | unidade (tela) | as trilhas param | — | `apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.test.tsx › quando a aba sai da frente as trilhas da câmera param` |
| bitmap e URL | unidade (tela) | `close` chamado; a imagem nunca vira URL de objeto (não há `revokeObjectURL` a chamar) | espiados | `apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.test.tsx › um quadro por vez`; `apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.test.tsx › a imagem nunca vira URL de objeto` |
| sair com conferência pendente | e2e | confirma | — | `e2e/professor-leitura-de-folhas.spec.ts › a folha com dúvida não sai`; `apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.test.tsx › com uma folha em conferência, confirma antes` |
| linhas em `aria-live="polite"` | unidade (tela) | — | — | `apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.test.tsx › "Lida: <nome>" nas folhas da lista` |
| "Ler folhas" no painel | e2e | 44 px | `ALVO_DE_TOQUE_PRINCIPAL_PX` | `e2e/professor-leitura-de-folhas.spec.ts › três fotos` (os três botões da tela); o botão do painel é do `e2e/professor-painel-no-papel.spec.ts` (12.0) |
| cabe a 1366 × 768 | e2e | `paginaNaoRola` | com linhas na lista | `e2e/professor-leitura-de-folhas.spec.ts › três fotos` |
| 360 px sem rolagem horizontal | e2e (`celular`) | `paginaNaoRola` | — | `e2e/professor-leitura-de-folhas.spec.ts › três fotos` (no projeto `celular`) |
| `seriousViolations`; foco visível | e2e | — | — | `e2e/professor-leitura-de-folhas.spec.ts › três fotos` |
| `chromebook` com CPU 4× mais lenta | e2e | a leitura termina, sem medir tempo | prazo calculado | `e2e/professor-leitura-de-folhas.spec.ts › três fotos` (no projeto `chromebook`) |
| sair pelo "Voltar" com folha pendente | unidade (tela) + e2e | pergunta antes ("Continuar lendo" fica); sem pendência, volta | folha em conferência | `apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.test.tsx › com uma folha em conferência, "Voltar" pergunta antes`; `e2e/professor-leitura-de-folhas.spec.ts › a folha com dúvida não sai` |
| leitor que não abre | unidade (tela) | "Não foi possível preparar a leitura. Tente de novo." e "Tentar de novo" reabre; enquanto baixa, "Preparando a leitura…" | o `openLeitorDeFolha` que lança | `apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.test.tsx › o leitor que falha ao abrir diz o que fazer` |
| folha recusada pela câmera | unidade (loja) | nenhum PUT novo, com as mesmas marcas ou outras; conta como não enviada | quadros sem foto | `apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.test.ts › a câmera não reenvia a folha recusada` |
| folha recusada pela foto | unidade (loja) | um novo PUT | as mesmas marcas, com foto | `apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.test.ts › a foto escolhida de novo` |
| variação do recuo na fila | unidade (fila) | duas sementes dão dois intervalos; sem semente, o `Math.random` | 0 e 1 no `Math.random` | `apps/web/src/areas/professor/prova-no-papel/fila-de-envio.test.ts › a fila sorteia a variação`; `apps/web/src/areas/professor/prova-no-papel/fila-de-envio.test.ts › sem semente injetada` |
| recomeço: sessão que troca | unidade (tela) | linhas e fila da anterior somem; nenhum `PUT` dela sai depois, passados 120 s | uma "Não enviada" da anterior, o relógio falso andando | `apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.test.tsx › a sessão que troca apaga as linhas e a fila` |
| recomeço: a tela que sai | unidade (tela) | nenhum `PUT` sai depois, e a lista de folhas (nomes e códigos) sai do cache | uma "Não enviada", a tela desmontada | `apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.test.tsx › a tela que sai com a folha` |
| recomeço: quem sai pelo "Sair" | e2e | nenhum `PUT` depois do "Sair", passado o intervalo; a cláusula é provada pelos dois casos de unidade do recomeço, e o e2e não chega a ela, porque a sessão anônima já barra o PUT | uma "Não enviada" | `e2e/professor-leitura-de-folhas.spec.ts › recomeço: quem sai da leitura com uma folha "Não enviada"` |
| recomeço: a mesma folha de novo | e2e | uma linha, não duas | — | `e2e/professor-leitura-de-folhas.spec.ts › duas "Ana Souza": o nome vem do aluno da folha` |
| recomeço: resposta atrasada | e2e | o `PUT` segurado marca a linha dele, não a última | duas folhas no ar | `e2e/professor-leitura-de-folhas.spec.ts › a resposta atrasada marca a linha da folha dela` |
| recomeço: lista recarregada depois de reimprimir | e2e | o código novo lê; o antigo, "Esta folha não é desta prova." | — | `e2e/professor-leitura-de-folhas.spec.ts › a foto de outra prova diz` |
| o teto do leitor no `.size-limit.json` | unidade | §11 | 41 kB em brotli reprova, 40 kB passa; sem `leitor-folha-*.js` no build, "Can't find files" | `tools/ci/tamanho-web.test.ts › o leitor da folha acima de 40 kB`; `tools/ci/tamanho-web.test.ts › sem o arquivo leitor-folha-*.js no build` |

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
| `GET /papel/folhas` devolve `questoes` (inteiro de 1 a `MAXIMO_DE_LINHAS_DA_FOLHA`); a tela monta `geometriaDaFolha(questoes)` com ele e não monta o leitor sem a lista | A tela abre só com o id da aplicação, e o número de linhas da folha não podia vir do endereço: um `?questoes=` editado gravaria parte das respostas sem erro (triagem do Arquiteto 2, opção (a), 29/11) | `techspec.md` §4 (a linha do `GET /papel/folhas`) e §9 "Leitura"; `9_task.md` |
| A foto vai ao worker como `Blob` e o quadro da câmera como `ImageBitmap`: não há URL de objeto a revogar. A subtarefa 15.2 e a linha "bitmap e URL" falavam em "URL revogada"; vale o `close` do bitmap e o teste de que `createObjectURL` nunca é chamado | A imagem nunca precisa de URL (RF6: nada da prova fica no aparelho); revogar o que não existe seria código morto | `techspec.md` §5.4, passo 4 ("sem URL de objeto") |
| Cada leitura tem prazo de 15 s na tela: o worker que não responde vira "Foto <n>: Não foi possível ler esta foto. Escolha outra." e o botão volta | A recomendação (3) da 14.0 para a 15.0 (infra-guardian): o botão não pode ficar preso | `techspec.md` §5.4, passo 4 ("prazo na tela (15 s)") |
| A folha "Não enviada" lida de novo com uma questão em dúvida sai da fila (`descartar`) e a linha fica em conferência | Sem isso o recuo dela dispararia sem marcas (achado ao escrever as mutações da 15.0) | `techspec.md` §9 "Leitura" (`descartar`) |
| "Terminar a leitura", "Sair" e "Voltar" à vista, as contagens locais escritas "<n> lidas · <n> em conferência · <n> não enviadas", e o aviso fixo da galeria junto do seletor | Estavam só no PRD (RF14 e D59); `docs/interface.md` 1.9 ganhou os textos e os botões desta tela | `docs/interface.md` 1.9 (seção da leitura) |
| Os fixtures de e2e `gerar-foto.fixture.ts` e `folha-desenhada.ts` importam `folha.ts` do `packages/shared` por caminho relativo, com `.js` | A guarda do e2e proíbe importar `@educa/*` por nome em tudo que o e2e carrega, e o `tsc` do e2e (nodenext) exige a extensão | `techspec.md` §5.4 ("a foto de teste do e2e") e `docs/interface.md` não citam; é só de teste |
| `jpeg-js` (já em `apps/web`, 0.4.4) passa a constar também no `package.json` da raiz, que é onde o e2e o resolve | O helper `e2e/support/professor/folhas.ts` codifica a foto em JPEG, e o `knip` (`guarda:dependencias`) recusa dependência usada e não declarada onde é usada; mesma versão, sem pacote novo no lock | `techspec.md` §11 (dependências: sem item novo; só a declaração) |
| A folha recusada só volta pela foto escolhida de novo, e a linha diz "Não foi possível salvar. Escolha a foto desta folha de novo." | A câmera reenviava a cada quadro, sem recuo (infra-guardian, r2; diagnóstico do Arquiteto, 30/11) | techspec.md §9 "Leitura"; docs/interface.md 1.9 |
| Os casos de fila e de contagens estão em `fila-de-envio.test.ts` e `leitura-de-folhas.test.ts`, não no arquivo da tela | A fila e a loja têm lógica própria, provada sem DOM; a tabela dizia "unidade (tela)" para elas | a coluna "Caso" desta tarefa |

## Mutações

--faltando: 105 linhas (122 blocos, 5 motivos)

Sem bloco (o termo que o `--faltando` lista e que nenhum bloco tira, com o motivo):

- `eq(artefato.escolaId, atividadeAplicada.escolaId)`, `eq(artefato.anoLetivoId, atividadeAplicada.anoLetivoId)`: o par escola e ano da junção com o artefato é redundante com o `id`: o `artefato.id` é UUID único, e a linha que a junção acha é a mesma com ou sem eles (a aplicação já saiu de `#aplicacaoNoAlcance`, com a escola e o ano do token, e o artefato nasceu na mesma escola e ano). O bloco abaixo tira o `eq(artefato.id, atividadeAplicada.artefatoId)`, que é o que muda a linha achada. O isolamento entre escolas da rota continua em `folhas.int.test.ts`, no caso da lista de outra escola.
- `!pronto`: o botão "Escolher fotos" desligado antes de o leitor abrir e o quadro da câmera que espera o leitor são o mesmo cuidado dito duas vezes: antes de `pronto`, `leitor.current` é `undefined`, e `readFotos` volta pela guarda `aberto === undefined` e o quadro da câmera pela guarda do `proximo`; tirar o `!pronto` não muda nenhuma resposta, só deixa o clique cedo sem efeito em vez de desligado. O `import()` do leitor resolve antes de o primeiro clique do teste, e não há como segurá-lo no jsdom.
- `!vivo`, `aberto === undefined`, `elemento === null`: guardas do quadro da câmera. O `proximo` só roda por um relógio que a limpeza do efeito cancela (`vivo` falso) e que só existe com o leitor aberto (`pronto`) e o vídeo montado; as três guardas só pegam o que o TypeScript já diz que pode faltar (a ref que é `null` ou `undefined`), e tirar uma não muda nenhuma resposta. O quadro que termina depois de a tela sair é descartado pela leitura encerrada.
- `vivo`: o quadro que termina depois de a tela sair chega a `leitura.receber`, e a leitura encerrada (`encerrada`) o ignora (`leitura-de-folhas.test.ts › as linhas somem, nenhum PUT sai depois`); tirar o `vivo` do `if` não muda o que a pessoa vê.
- `if (!vivo) return` do `useLeitor`: o `import()` que resolve depois de a tela sair não abre leitor nenhum. No jsdom o módulo mockado já resolveu antes de a tela poder sair, então não há como reproduzi-lo; o bloco da linha seguinte (`leitor.current = openLeitorDeFolha()`) traz a guarda como contexto e prova a abertura do leitor.

```mutacao
arquivo: apps/api/src/atividade/prova-no-papel/folhas.repository.ts
teste: apps/api/src/atividade/prova-no-papel/folhas.int.test.ts › é o número de questões do artefato de cada aplicação
 .select({ ...COLUNAS_DA_APLICACAO, questoes: sql<number>`jsonb_array_length(${artefato.conteudo} -> 'questoes')` })
 .from(atividadeAplicada)
-.innerJoin(artefato, and(eq(artefato.escolaId, atividadeAplicada.escolaId), eq(artefato.anoLetivoId, atividadeAplicada.anoLetivoId), eq(artefato.id, atividadeAplicada.artefatoId)))
+.innerJoin(artefato, and(eq(artefato.escolaId, atividadeAplicada.escolaId), eq(artefato.anoLetivoId, atividadeAplicada.anoLetivoId), ))
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/fila-de-envio.ts
teste: apps/web/src/areas/professor/prova-no-papel/fila-de-envio.test.ts › a rede que caiu e o prazo estourado também recuam
-if (!(erro instanceof ApiError)) return 'recuar'
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/fila-de-envio.ts
teste: apps/web/src/areas/professor/prova-no-papel/fila-de-envio.test.ts › vai à tela como
-if (erro.codigo === ErrorCode.LEITURA_DIFERENTE) return 'diferente'
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/fila-de-envio.ts
teste: apps/web/src/areas/professor/prova-no-papel/fila-de-envio.test.ts › vai à tela como
-if (erro.codigo === ErrorCode.FOLHA_NAO_E_DESTA_PROVA) return 'fora_da_prova'
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/fila-de-envio.ts
teste: apps/web/src/areas/professor/prova-no-papel/fila-de-envio.test.ts › vai à tela como
-return CODIGOS_QUE_PASSAM_SOZINHOS.has(erro.codigo) ? 'recuar' : 'recusada'
+return 'recuar'
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/fila-de-envio.ts
teste: apps/web/src/areas/professor/prova-no-papel/fila-de-envio.test.ts › nunca passam de 4
-while (!parada && noAr < ENVIOS_AO_MESMO_TEMPO) {
+while (!parada) {
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/fila-de-envio.ts
teste: apps/web/src/areas/professor/prova-no-papel/fila-de-envio.test.ts › a folha que já espera ou já está no ar não entra de novo
-if (chave === undefined) return
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/fila-de-envio.ts
teste: apps/web/src/areas/professor/prova-no-papel/fila-de-envio.test.ts › o 503 recua, a folha fica
-const falhas = (falhasSeguidas.get(chave) ?? 0) + 1
+const falhas = (falhasSeguidas.get(chave) ?? 1) + 1
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/fila-de-envio.ts
teste: apps/web/src/areas/professor/prova-no-papel/fila-de-envio.test.ts › vai à tela como
-if (desfecho !== 'recuar') return terminar(chave, desfecho)
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/fila-de-envio.ts
teste: apps/web/src/areas/professor/prova-no-papel/fila-de-envio.test.ts › a folha que está esperando a vez
-if (estado === 'esperando' || estado === 'enviando') return
+if (estado === 'enviando') return
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/fila-de-envio.ts
teste: apps/web/src/areas/professor/prova-no-papel/fila-de-envio.test.ts › a folha que já espera ou já está no ar não entra de novo
-if (estado === 'esperando' || estado === 'enviando') return
+if (estado === 'esperando') return
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/fila-de-envio.ts
teste: apps/web/src/areas/professor/prova-no-papel/fila-de-envio.test.ts › cancela o relógio
 noAr -= 1
-if (parada) return
 mudar(chave, estado)
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/fila-de-envio.ts
teste: apps/web/src/areas/professor/prova-no-papel/fila-de-envio.test.ts › o envio que falha depois de parar
 noAr -= 1
-if (parada) return
 const falhas = (falhasSeguidas.get(chave) ?? 0) + 1
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/fila-de-envio.ts
teste: apps/web/src/areas/professor/prova-no-papel/fila-de-envio.test.ts › cancela o relógio
 enfileirar: (chave) => {
-if (parada) return
 const estado = estados.get(chave)
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.test.ts › o 503 deixa a linha
-nao_enviada: (linha) => ({ principal: linha.nome ?? '', detalhe: TEXTO_DA_FOLHA_NAO_ENVIADA }),
+nao_enviada: (linha) => ({ principal: '', detalhe: TEXTO_DA_FOLHA_NAO_ENVIADA }),
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.test.ts › uma questão em conferência
-conferir: (linha) => ({ principal: linha.nome ?? '', detalhe: textoDaConferencia(linha.duvidas ?? 0) }),
+conferir: (linha) => ({ principal: '', detalhe: textoDaConferencia(linha.duvidas ?? 0) }),
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.test.ts › o 409 LEITURA_DIFERENTE não recua
-diferente: (linha) => ({ principal: linha.nome ?? '', detalhe: TEXTO_DA_LEITURA_DIFERENTE }),
+diferente: (linha) => ({ principal: '', detalhe: TEXTO_DA_LEITURA_DIFERENTE }),
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.test.ts › a recusa que não passa sozinha
-recusada: (linha) => ({ principal: linha.nome ?? '', detalhe: TEXTO_DA_FOLHA_RECUSADA }),
+recusada: (linha) => ({ principal: '', detalhe: TEXTO_DA_FOLHA_RECUSADA }),
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.test.ts › a foto escolhida leva o número dela
-return TEXTO_POR_ESTADO[linha.estado](linha, linha.foto === undefined ? '' : `Foto ${String(linha.foto)}: `)
+return TEXTO_POR_ESTADO[linha.estado](linha, '')
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.test.ts › marcasDaLeitura devolve `undefined`
-if (questao.leitura.resultado === 'conferencia') return undefined
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.test.ts › o corpo do PUT tem só
-marcas.push({ posicao: questao.posicao, marca: questao.leitura.resultado === 'letra' ? questao.leitura.letra : 'branco', conferida: false })
+marcas.push({ posicao: questao.posicao, marca: 'branco', conferida: false })
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.test.ts › sem a lista, nada é lido
-if (alunos === undefined || !codigoDaFolhaSchema.safeParse(codigo).success) return undefined
+if (!codigoDaFolhaSchema.safeParse(codigo).success) return undefined
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.test.ts › o código fora do formato
-if (alunos === undefined || !codigoDaFolhaSchema.safeParse(codigo).success) return undefined
+if (alunos === undefined) return undefined
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.test.ts › a folha em conferência, lida de novo sem dúvida
-if (existente === undefined) return [{ id, ...nova }, ...semDica]
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.test.ts › a folha lida de novo troca só a linha dela
-return semDica.map((linha) => (linha === existente ? { id: linha.id, ...nova } : linha))
+return semDica.map((linha) => ({ id: linha.id, ...nova }))
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.test.ts › a linha de outra coisa
-const doEnvio = linha.codigo === undefined ? undefined : estadoDe(linha.codigo)
+const doEnvio = linha.codigo === undefined ? 'recusada' : estadoDe(linha.codigo)
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.test.ts › a folha em conferência continua em conferência
-const estado = doEnvio === undefined ? undefined : ESTADO_DA_LINHA_DO_ENVIO[doEnvio]
+const estado = doEnvio === undefined ? 'lida' : ESTADO_DA_LINHA_DO_ENVIO[doEnvio]
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.test.ts › a folha em conferência continua em conferência
-if (estado === undefined || estado === linha.estado) return linha
+if (estado === linha.estado) return linha
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.test.ts › a leitura de uma folha publica uma vez só
-if (estado === undefined || estado === linha.estado) return linha
+if (estado === undefined) return linha
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.test.ts › a leitura de uma folha publica uma vez só
-return mudou ? novas : undefined
+return novas
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.test.ts › o corpo do PUT tem só
 if (marcas === undefined) throw new InvariantException('folha na fila sem marcas')
-await save(codigo, { marcas, substituir: false })
+await save(codigo, { marcas, substituir: true })
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.test.ts › o 503 deixa a linha
-...(agendar === undefined ? {} : { agendar }),
+...{},
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.test.ts › o 503 deixa a linha
-...(sortear === undefined ? {} : { sortear }),
+...{},
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.test.ts › a leitura de uma folha publica uma vez só
-if (novas !== undefined) publish(novas)
+publish(novas ?? linhas)
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.test.ts › duas fotos que não abriram são duas linhas
-if (foto === undefined && linhas[0]?.estado === estado && linhas[0].aviso === aviso) return
+if (linhas[0]?.estado === estado && linhas[0].aviso === aviso) return
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.test.ts › o QR de outra prova
-if (foto === undefined && linhas[0]?.estado === estado && linhas[0].aviso === aviso) return
+if (foto === undefined && linhas[0].aviso === aviso) return
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.test.ts › a dica da câmera é uma só
-if (foto === undefined && linhas[0]?.estado === estado && linhas[0].aviso === aviso) return
+if (foto === undefined && linhas[0]?.estado === estado) return
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.test.ts › a dica da câmera é uma só
-const anteriores = foto === undefined ? linhas.filter((linha) => linha.estado !== 'dica') : linhas
+const anteriores = linhas
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.test.ts › a dica da foto escolhida leva o número dela
-publish([{ id: proximoId++, estado, ...(aviso === undefined ? {} : { aviso }), ...(foto === undefined ? {} : { foto }) }, ...anteriores])
+publish([{ id: proximoId++, estado, ...(foto === undefined ? {} : { foto }) }, ...anteriores])
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.test.ts › duas fotos que não abriram são duas linhas
-publish([{ id: proximoId++, estado, ...(aviso === undefined ? {} : { aviso }), ...(foto === undefined ? {} : { foto }) }, ...anteriores])
+publish([{ id: proximoId++, estado, ...(aviso === undefined ? {} : { aviso }) }, ...anteriores])
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.test.ts › o texto lido do QR que nem tem o formato
-if (nome === undefined) return avisar('fora_da_prova', foto)
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.test.ts › a folha que espera a vaga
-if (doEnvio === 'esperando' || doEnvio === 'enviando' || repetida) return
+if (doEnvio === 'enviando' || repetida) return
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.test.ts › a folha que está no ar, lida de novo com outras marcas, recua
-if (doEnvio === 'esperando' || doEnvio === 'enviando' || repetida) return
+if (doEnvio === 'esperando' || repetida) return
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.test.ts › a mesma folha de novo
-if (doEnvio === 'esperando' || doEnvio === 'enviando' || repetida) return
+if (doEnvio === 'esperando' || doEnvio === 'enviando') return
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.test.ts › uma questão em conferência: nenhum PUT
-if (marcas === undefined) {
+if (false) {
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.test.ts › a folha que recuava e é lida de novo com dúvida
-fila.descartar(codigo)
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.test.ts › lidas, em conferência e não enviadas
-emConferencia: linhas.filter((linha) => linha.estado === 'conferir' || linha.estado === 'diferente').length,
+emConferencia: linhas.filter((linha) => linha.estado === 'diferente').length,
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.test.ts › o 409 LEITURA_DIFERENTE não recua
-emConferencia: linhas.filter((linha) => linha.estado === 'conferir' || linha.estado === 'diferente').length,
+emConferencia: linhas.filter((linha) => linha.estado === 'conferir').length,
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.test.ts › as linhas somem
-if (encerrada || resposta.tipo === 'aguardando') return
+if (resposta.tipo === 'aguardando') return
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.test.ts › não muda nada
-if (encerrada || resposta.tipo === 'aguardando') return
+if (encerrada) return
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.test.ts › a linha diz "Enviando: <nome>"
-if (resposta.tipo === 'lida') return receberLida(resposta.codigo, resposta.questoes, foto)
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.test.ts › a foto que não é imagem diz qual foto foi
-if (resposta.tipo === 'ilegivel') return foto === undefined ? undefined : avisar('ilegivel', foto)
+if (resposta.tipo === 'ilegivel') return avisar('ilegivel', foto)
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.test.tsx › o bitmap que ficou sem resposta é fechado
-if (!(fonte instanceof Blob)) fonte.close()
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.test.tsx › o vídeo ainda sem imagem
-if (video.videoWidth === 0 || video.videoHeight === 0) return undefined
+if (video.videoHeight === 0) return undefined
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.test.tsx › o vídeo ainda sem imagem
-if (video.videoWidth === 0 || video.videoHeight === 0) return undefined
+if (video.videoWidth === 0) return undefined
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.test.tsx › quando a aba sai da frente as trilhas
-for (const trilha of corrente?.getTracks() ?? []) trilha.stop()
+for (const trilha of []) trilha.stop()
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.test.tsx › quando a aba sai da frente as trilhas
-if (video.current !== null) video.current.srcObject = null
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.test.tsx › a câmera que chega depois de a tela sair
-if (!vivo || document.visibilityState === 'hidden') {
+if (document.visibilityState === 'hidden') {
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.test.tsx › a câmera que chega com a aba escondida
-if (!vivo || document.visibilityState === 'hidden') {
+if (!vivo) {
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.test.tsx › pedindo a câmera, diz
-if (video.current !== null) {
+if (false) {
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.test.tsx › a câmera negada diz
-if (vivo) setSituacao('sem_camera')
+if (vivo) setSituacao('ligada')
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.test.tsx › quando a aba sai da frente as trilhas
-if (document.visibilityState === 'hidden') stop()
+if (false) stop()
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.test.tsx › quando a aba sai da frente as trilhas
-else if (corrente === undefined) void open()
+else void open()
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.test.tsx › três fotos: a segunda só abre
 if (!vivo) return
-leitor.current = openLeitorDeFolha()
+leitor.current = undefined
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.test.tsx › com a câmera ainda sendo pedida
-if (!pronto || situacao !== 'ligada') return undefined
+if (!pronto) return undefined
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.test.tsx › o vídeo ainda sem imagem
-if (quadro !== undefined && vivo) leitura.receber(await readComPrazo(aberto, quadro, geometria, 'camera'))
+if (vivo) leitura.receber(await readComPrazo(aberto, quadro, geometria, 'camera'))
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.test.tsx › um quadro por vez
-if (vivo) relogio = setTimeout(() => void proximo(), ESPERA_ENTRE_QUADROS_MS)
+if (false) relogio = setTimeout(() => void proximo(), ESPERA_ENTRE_QUADROS_MS)
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.test.tsx › três fotos: a segunda só abre
-if (aberto === undefined) return
+if (aberto !== undefined) return
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.test.tsx › o aviso do navegador ao fechar a aba
-if (!ligado) return undefined
+if (ligado) return undefined
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.test.tsx › a folha lida é uma frase só
-{detalhe !== undefined && <span className="mt-1 block text-sm text-sutil">{detalhe}</span>}
+{<span className="mt-1 block text-sm text-sutil">{detalhe}</span>}
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.test.tsx › a folha lida é uma frase só
-{detalhe !== undefined && <span className="mt-1 block text-sm text-sutil">{detalhe}</span>}
+{detalhe !== undefined && null}
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.test.tsx › a câmera negada diz
-if (situacao === 'sem_camera') {
+if (false) {
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.test.tsx › pedindo a câmera, diz
-{situacao === 'pedindo' && <PedindoACamera />}
+{<PedindoACamera />}
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.test.tsx › pedindo a câmera, diz
-{situacao === 'pedindo' && <PedindoACamera />}
+{situacao === 'pedindo' && null}
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.test.tsx › o leitor que não responde estoura o prazo
-<Button disabled={!pronto || lendo} onClick={() => entrada.current?.click()} className="min-h-11">
+<Button disabled={!pronto} onClick={() => entrada.current?.click()} className="min-h-11">
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.test.tsx › o leitor que não responde estoura o prazo
-{lendo ? 'Lendo…' : 'Escolher fotos'}
+{'Escolher fotos'}
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.test.tsx › três fotos: a segunda só abre
-const escolhidas = Array.from(evento.target.files ?? [])
+const escolhidas = [] as File[]
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.test.tsx › três fotos: a segunda só abre
-if (escolhidas.length > 0) aoEscolher(escolhidas)
+if (false) aoEscolher(escolhidas)
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.test.tsx › com a saída em curso
-{saindo ? 'Saindo…' : 'Sair'}
+{'Sair'}
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.test.tsx › com uma folha em conferência, confirma antes
-const pendencias = contagens.emConferencia > 0 || contagens.naoEnviadas > 0
+const pendencias = contagens.naoEnviadas > 0
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.test.tsx › a folha "Não enviada"
-const pendencias = contagens.emConferencia > 0 || contagens.naoEnviadas > 0
+const pendencias = contagens.emConferencia > 0
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.test.tsx › sem pendência, "Terminar a leitura" sai sem perguntar
-if (window.history.length > 1) window.history.back()
+if (false) window.history.back()
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.test.tsx › com uma folha em conferência, confirma antes
-const pedirParaSair = (): void => (pendencias ? setConfirmando(true) : terminar())
+const pedirParaSair = (): void => terminar()
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.test.tsx › sem pendência, "Terminar a leitura" sai sem perguntar
-{confirmando && <ConfirmarOFim contagens={contagens} aoConfirmar={terminar} aoFechar={continuarLendo} />}
+{<ConfirmarOFim contagens={contagens} aoConfirmar={terminar} aoFechar={continuarLendo} />}
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.test.tsx › com uma folha em conferência, confirma antes
-{confirmando && <ConfirmarOFim contagens={contagens} aoConfirmar={terminar} aoFechar={continuarLendo} />}
+{confirmando && null}
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.test.tsx › a lista que não carregou diz
-{folhas.isPending && <LoadingState rotulo="Carregando a turma…" />}
+{<LoadingState rotulo="Carregando a turma…" />}
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.test.tsx › carregando, diz que carrega
-{folhas.isPending && <LoadingState rotulo="Carregando a turma…" />}
+{folhas.isPending && null}
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/fila-de-envio.ts
teste: apps/web/src/areas/professor/prova-no-papel/fila-de-envio.test.ts › sem semente injetada
-export function createFilaDeEnvio({ send, agendar = agendarNoRelogio, sortear = Math.random }: PartesDaFila): FilaDeEnvio {
+export function createFilaDeEnvio({ send, agendar = agendarNoRelogio, sortear = () => 0.5 }: PartesDaFila): FilaDeEnvio {
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/fila-de-envio.ts
teste: apps/web/src/areas/professor/prova-no-papel/fila-de-envio.test.ts › a fila sorteia a variação
-}, esperaDoRecuo(falhas, sortear)),
+}, esperaDoRecuo(falhas, () => 0.5)),
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/fila-de-envio.ts
teste: apps/web/src/areas/professor/prova-no-papel/fila-de-envio.test.ts › o relógio do recuo que dispara depois de parar
-while (!parada && noAr < ENVIOS_AO_MESMO_TEMPO) {
+while (noAr < ENVIOS_AO_MESMO_TEMPO) {
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.test.ts › a folha que já tem marcas e é lida de novo
-const repetida = assinaturas.get(codigo) === assinatura && doEnvio !== 'recusada'
+const repetida = doEnvio !== 'recusada'
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.test.ts › a foto escolhida de novo
-const repetida = assinaturas.get(codigo) === assinatura && doEnvio !== 'recusada'
+const repetida = assinaturas.get(codigo) === assinatura
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.test.ts › a câmera não reenvia a folha recusada
-naoEnviadas: linhas.filter((linha) => linha.estado === 'nao_enviada' || linha.estado === 'recusada').length,
+naoEnviadas: linhas.filter((linha) => linha.estado === 'nao_enviada').length,
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.test.tsx › a sessão que troca apaga as linhas e a fila
-const largar = aoTrocarDeSessao(() => nova.encerrar())
+const largar = aoTrocarDeSessao(() => undefined)
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.test.tsx › a tela que sai com a folha
 largar()
-nova.encerrar()
+void nova
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.test.tsx › o leitor que falha ao abrir
-if (vivo) setFalhou(true)
+if (vivo) setFalhou(false)
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.test.tsx › o leitor que falha ao abrir
-setFalhou(false)
+setFalhou(true)
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.test.tsx › o leitor que falha ao abrir
-setTentativa((n) => n + 1)
+setTentativa((n) => n)
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.test.tsx › o leitor que falha ao abrir
-{TEXTO_PREPARANDO_A_LEITURA}
+{''}
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.test.tsx › o leitor que falha ao abrir
-if (falhou) {
+if (false) {
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.test.tsx › o leitor que falha ao abrir
-return pronto ? null : (
+return true ? null : (
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.test.ts › lidas, em conferência e não enviadas
-naoEnviadas: linhas.filter((linha) => linha.estado === 'nao_enviada' || linha.estado === 'recusada').length,
+naoEnviadas: linhas.filter((linha) => linha.estado === 'recusada').length,
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.test.tsx › carregando, diz que carrega
-if (folhas.data !== undefined) return <ComALeitura key={atividadeAplicadaId} atividadeAplicadaId={atividadeAplicadaId} questoes={folhas.data.questoes} alunos={folhas.data.alunos} />
+if (true) return <ComALeitura key={atividadeAplicadaId} atividadeAplicadaId={atividadeAplicadaId} questoes={folhas.data.questoes} alunos={folhas.data.alunos} />
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.test.tsx › pedindo a câmera, diz
-if (folhas.data !== undefined) return <ComALeitura key={atividadeAplicadaId} atividadeAplicadaId={atividadeAplicadaId} questoes={folhas.data.questoes} alunos={folhas.data.alunos} />
+if (folhas.data !== undefined) return null
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.test.tsx › pedindo a câmera, diz
-return leitura === undefined ? null : <DaLeitura leitura={leitura} questoes={questoes} />
+return <DaLeitura leitura={leitura as Leitura} questoes={questoes} />
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.test.tsx › carregando, diz que carrega
-{folhas.isError && <ErroDaLista aoTentarDeNovo={() => void folhas.refetch({ cancelRefetch: false })} />}
+{<ErroDaLista aoTentarDeNovo={() => void folhas.refetch({ cancelRefetch: false })} />}
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.test.tsx › a lista que não carregou diz
-{folhas.isError && <ErroDaLista aoTentarDeNovo={() => void folhas.refetch({ cancelRefetch: false })} />}
+{folhas.isError && null}
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.test.tsx › o "Voltar" confirma
-<Page titulo="Ler folhas" largura="leitura" antes={<Voltar aoVoltar={pedirParaSair} />}>
+<Page titulo="Ler folhas" largura="leitura" antes={<Voltar aoVoltar={terminar} />}>
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.test.tsx › com a lista ainda carregando, "Voltar"
-<Page titulo="Ler folhas" largura="leitura" antes={<Voltar aoVoltar={() => (window.history.length > 1 ? window.history.back() : navegar('/turmas'))} />}>
+<Page titulo="Ler folhas" largura="leitura" antes={<Voltar aoVoltar={() => window.history.back()} />}>
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.test.ts › a câmera não reenvia a folha recusada
-if (doEnvio === 'recusada' && foto === undefined) return
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.test.ts › a câmera não reenvia a folha recusada
-if (doEnvio === 'recusada' && foto === undefined) return
+if (foto === undefined) return
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.test.ts › a foto escolhida de novo
-if (doEnvio === 'recusada' && foto === undefined) return
+if (doEnvio === 'recusada') return
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.test.tsx › "Voltar" sem histórico vai às turmas
-else navegar('/turmas')
+else undefined
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.test.tsx › com a lista ainda carregando, "Voltar"
-<Page titulo="Ler folhas" largura="leitura" antes={<Voltar aoVoltar={() => (window.history.length > 1 ? window.history.back() : navegar('/turmas'))} />}>
+<Page titulo="Ler folhas" largura="leitura" antes={<Voltar aoVoltar={() => (window.history.length > 1 ? window.history.back() : undefined)} />}>
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.test.tsx › a aba que esconde e volta
-if (abrindo) return
+if (abrindo && !abrindo) return
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.tsx
teste: apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.test.tsx › o "Voltar" confirma
 onClick={(evento) => {
-evento.preventDefault()
+void evento
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/api.ts
teste: apps/web/src/areas/professor/prova-no-papel/api.test.ts › readFolha
-return authedRequest(`${doPapel(atividadeAplicadaId)}/leituras/${encodeURIComponent(codigo)}`, leituraResponseSchema, { metodo: 'PUT', corpo })
+return authedRequest(`${doPapel(atividadeAplicadaId)}/leituras/${encodeURIComponent(codigo)}`, leituraResponseSchema, { metodo: 'POST', corpo })
```

```mutacao
arquivo: apps/web/src/paths.ts
teste: apps/web/src/paths.test.ts
-const LEITURA_EM_FOCO = new RegExp(`^${AREA_BASE_PATH.professor}${PROFESSOR_ROUTES.lerFolhas.replace(':atividadeAplicadaId', '[^/]+')}$`)
+const LEITURA_EM_FOCO = new RegExp(`^${AREA_BASE_PATH.professor}${PROFESSOR_ROUTES.lerFolhas.replace(':atividadeAplicadaId', 'nada')}$`)
```

```mutacao
arquivo: apps/web/src/paths.ts
teste: apps/web/src/paths.test.ts
-return TELAS_DE_FOCO.includes(caminho) || PROVA_EM_FOCO.test(caminho) || LEITURA_EM_FOCO.test(caminho)
+return PROVA_EM_FOCO.test(caminho) || LEITURA_EM_FOCO.test(caminho)
```

```mutacao
arquivo: apps/web/src/paths.ts
teste: apps/web/src/paths.test.ts
-return TELAS_DE_FOCO.includes(caminho) || PROVA_EM_FOCO.test(caminho) || LEITURA_EM_FOCO.test(caminho)
+return TELAS_DE_FOCO.includes(caminho) || LEITURA_EM_FOCO.test(caminho)
```

```mutacao
arquivo: apps/web/src/paths.ts
teste: apps/web/src/paths.test.ts
-return TELAS_DE_FOCO.includes(caminho) || PROVA_EM_FOCO.test(caminho) || LEITURA_EM_FOCO.test(caminho)
+return TELAS_DE_FOCO.includes(caminho) || PROVA_EM_FOCO.test(caminho)
```

```mutacao
arquivo: apps/web/src/areas/professor/routes.tsx
teste: e2e/professor-leitura-de-folhas.spec.ts › três fotos
-<Route path={PROFESSOR_ROUTES.lerFolhas}>{(parametros) => <LeituraDeFolhas key={parametros.atividadeAplicadaId} atividadeAplicadaId={parametros.atividadeAplicadaId} />}</Route>
```

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| privacy-guardian (1ª) | A linha 60 de `docs/lgpd.md` fala em "pelo recorte na tela" para a conferência, que é da 16.0 | Tarefa 16.0, que cria o recorte e confere o texto de `docs/lgpd.md` |
| tenancy-guardian (1ª) | `jsonb_array_length` devolve `null` se o `conteudo` vier sem `questoes`; `coalesce` ou guarda no service | `TODO.md`: robustez, não vaza entre escolas, e mexe no contrato de erro da rota |
| tenancy-guardian (1ª) | Caso com artefato da escola B apontado por aplicação da A, por SQL | `TODO.md`: o próprio revisor diz "cobertura extra, não bloqueia" e aceitou a justificativa da seção "Mutações" |
| infra-guardian (1ª) | O recuo ignora o `Retry-After` do `429` | `TODO.md`: muda o comportamento da fila, e o recuo é o da `techspec.md` §5.4 |
| infra-guardian (1ª) | Folha relida com outras marcas enquanto espera sai na hora e zera a contagem de falhas | `TODO.md`: muda o comportamento da fila |
| infra-guardian (1ª) | Recriar o worker depois de um estouro do prazo de 15 s | `TODO.md`: muda o comportamento da leitura |
| conformidade-reviewer (1ª) | `AtividadesDaTurma.tsx:56` e `:58`: na `papel_foto` o painel diz "Os alunos estão respondendo… e o Assistente corrige" | `TODO.md`, com aviso ao Arquiteto: o texto é da 12.0 e está fora do diff desta tarefa; a prova no papel é lida sem IA (D83) |
| conformidade-reviewer (1ª) | A 16.0 (as duas leituras do `409`) passa por esta auditoria: a letra lida só aparece ali | Tarefa 16.0 |
| frontend-reviewer (1ª) | "Terminar a leitura" só confirma com conferência ou "não enviada": contar `enviando` e `lendo` como pendência, ou desligar o botão até a fila esvaziar | `TODO.md`: muda o comportamento do fim da leitura |
| frontend-reviewer (1ª) | A lista de folhas não é virtualizada | Recusada: o revisor diz "não bloqueia", e a lista é limitada pela turma (cerca de 40 linhas) |
| frontend-reviewer (1ª) | Com a câmera ligada e nenhuma folha lida, a tela não diz o que fazer ("Aponte a câmera para o código da folha") | `TODO.md`: texto de tela novo, que é de `docs/interface.md` 1.9 e do Arquiteto |
| revisor-geral (1ª) | `cenarios.md` §5, linha "Leitura", sem os textos novos ("Terminar a leitura?", "As folhas que ainda não foram enviadas ou conferidas precisam ser lidas de novo.", "Continuar lendo", "Foto <n>: …", "Esta folha já foi lida com outras marcas.") | Arquiteto, pelo Orquestrador: `cenarios.md` é dele |
| test-engineer (1ª) | "Recomeço: lista recarregada depois de reimprimir" reimprime antes de abrir a tela; a atualização de `alunosAgora` numa releitura com a tela aberta fica sem teste | `TODO.md`: é um caso de e2e novo, que não cabe em poucas linhas |
| infra-guardian (2ª) | O diálogo de fim ("As folhas que ainda não foram enviadas ou conferidas precisam ser lidas de novo.") deveria dizer como reenviar a folha recusada | Recusada: o diálogo fala da próxima leitura, em que a câmera volta a ler; o caminho da foto fica na linha (diagnóstico da 15.0) |
| privacy-guardian (2ª) | O recomeço por troca de sessão só tem prova de unidade; um caso de e2e com troca de conta de verdade afirmaria que a lista da anterior não aparece | `TODO.md`: cobertura extra, o revisor diz "é cobertura extra" |
| privacy-guardian (2ª) | A frase nova de `docs/interface.md` 1.9 (projeção de sala) pode virar uma linha de risco em `docs/lgpd.md` ou na AIA da prova no papel, ao lado do aviso da galeria (N20) | Arquiteto, pelo Orquestrador: `docs/lgpd.md` e a AIA são dele |
| tenancy-guardian (2ª) | Com a prova encerrada a tela de leitura abre e a leitura enviada volta "Esta folha não é desta prova.", o mesmo texto da folha de outra prova | Arquiteto, pelo Orquestrador: é texto de tela, o revisor diz "para o Arquiteto, não de isolamento" |
| conformidade-reviewer (2ª) | Um teste de unidade de que o "Sair" não abre a confirmação mesmo com folha pendente (D59), hoje só escrito em `docs/interface.md` 1.9 | `TODO.md`: o revisor aprovou, e a regra está no documento |
| frontend-reviewer (2ª) | O `import()` que falha pode ficar guardado por endereço no navegador, e "Tentar de novo" pode não recuperar a rede ruim sem recarregar a página; vale oferecer "Recarregar a página" como segunda saída (o infra-guardian diz o mesmo) | `TODO.md`, e o Validador confere com a rede limitada: muda o comportamento do estado de falha |
| frontend-reviewer (2ª) | Falta um caso de unidade com `import('./leitor/abrir-leitor')` rejeitando; hoje só o `openLeitorDeFolha` lançando está coberto | `TODO.md`: o `.catch` é o mesmo, e o revisor aprovou |
| frontend-reviewer (2ª) | A vitrine não alcança "Preparando a leitura…" nem o estado de falha | Validador (fotografa cada requisito com tela no fim da spec) |
| revisor-geral (2ª) | "Preparando a leitura…", "Não foi possível preparar a leitura. Tente de novo." e o "Sair não pergunta (D59)" só estão no `docs/interface.md` 1.9; faltam em `cenarios.md` §5 e na `techspec.md` §9, onde "sair com conferência pendente confirma" fica ambíguo entre sair da leitura e sair da sessão | Arquiteto, pelo Orquestrador (`cenarios.md` e `techspec.md` §9 são dele), junto com a pendência do `cenarios.md` da rodada 1 |
| revisor-geral (2ª) | Folhas "Enviando" ainda saem sem confirmar pelo "Voltar" e pelo "Terminar" (`fila.stop()` descarta a que espera vaga); o revisor dá mais peso (regra 80, item 6) | `TODO.md` (já anotado na 1ª rodada); o Orquestrador decide se vira tarefa antes do pouso |
| revisor-geral (2ª) | `ComALeitura` devolve `null` enquanto a leitura nasce no efeito: um instante sem `Page` nem "Voltar" | `TODO.md`: o próprio revisor diz "imperceptível na prática" |
| infra-guardian (2ª) | O "Tentar de novo" do `useLeitor` repete o `import()` com a mesma URL; se o e2e mostrar a rejeição guardada, o reenvio precisa de outro caminho | `TODO.md`, junto com a linha do frontend-reviewer acima |
| infra-guardian (3ª) | A câmera pode pular o recuo de uma folha "Não enviada" (estado `recuando`): se o leitor alternar entre duas leituras limpas e diferentes da mesma folha, `fila.enfileirar` manda o `PUT` na hora; aplicar ao `recuando` a regra da recusada (a câmera não reenvia, só a foto) | `TODO.md`: muda o comportamento da fila, e o revisor diz "pouco provável" (a marca duvidosa cai em conferência e o limite de 120 por minuto por usuário segura) |
| frontend-reviewer (3ª) | O painel da prova no papel mostra "0 lidas · 1 faltam": o singular concorda mal; vale "1 falta" (`PainelNoPapel`) | `TODO.md`: o texto é da 12.0 e está fora do diff desta tarefa |
| frontend-reviewer (3ª) | Fotografar na validação a folha recusada com o texto novo, a conferência, o diálogo de fim e a falha do leitor, que a vitrine não alcança | Validador (fotografa cada requisito com tela no fim da spec) |
| conformidade-reviewer (3ª) | Conferir que o `navegar('/turmas')` do "Voltar" leva mesmo à área do professor | Validador; o frontend-reviewer já conferiu pelo código que o caminho é relativo à base da área, como em `Tutor.tsx:34` |
| revisor-geral (3ª) | O `cenarios.md` §5, linha "Leitura", não tem o texto novo "Não foi possível salvar. Escolha a foto desta folha de novo." nem a regra de que a câmera não reenvia a folha recusada | Arquiteto, pelo Orquestrador, junto com a pendência do `cenarios.md` das rodadas 1 e 2 |
| test-engineer (3ª) | O caso "Voltar sem histórico vai às turmas e encerra a leitura" prova que a loja encerra, e não que o Worker fecha; um comentário de uma linha ou desmontar a tela e conferir `leitor.encerrar` evitaria a leitura errada | `TODO.md`: o Worker fechar ao sair já é provado pelo caso da linha 249 de `LeituraDeFolhas.test.tsx` |
| test-engineer (3ª) | Falta um caso de tela, ou de e2e, que mostre a linha recusada com o texto novo e o reenvio pela foto escolhida; hoje só está provado na loja | `TODO.md`: cobertura extra |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-11-29 22:56:36 | 2026-11-29 22:57:30 | `privacy-guardian` | 1 | APROVADO | a8e7f29cc55ad369f |
| 2026-11-29 22:56:52 | 2026-11-29 22:58:00 | `frontend-reviewer` | 1 | AJUSTES NECESSÁRIOS | a27cb9e5a44608df2 |
| 2026-11-29 22:57:16 | 2026-11-29 22:58:01 | `tenancy-guardian` | 1 | APROVADO | a204e2ad60fcfecae |
| 2026-11-29 22:56:44 | 2026-11-29 22:58:22 | `infra-guardian` | 1 | APROVADO | aa3195e4193129eeb |
| 2026-11-29 22:57:24 | 2026-11-29 22:58:26 | `conformidade-reviewer` | 1 | APROVADO | ad508b25b82cc0943 |
| 2026-11-29 22:57:08 | 2026-11-29 23:00:02 | `revisor-geral` | 1 | REPROVADO | a15ac333cbd7270e3 |
| 2026-11-29 22:57:00 | 2026-11-29 23:00:19 | `test-engineer` | 1 | REPROVADO | a7e6df6a0d5c0c727 |
| 2026-11-30 00:04:39 | 2026-11-30 00:05:30 | `privacy-guardian` | 2 | APROVADO | a9960f3134c29e8d3 |
| 2026-11-30 00:05:02 | 2026-11-30 00:05:35 | `tenancy-guardian` | 2 | APROVADO | a0466a618ec54107d |
| 2026-11-30 00:05:13 | 2026-11-30 00:05:54 | `conformidade-reviewer` | 2 | APROVADO | a3ea8637e9faf8e4b |
| 2026-11-30 00:05:26 | 2026-11-30 00:05:58 | `frontend-reviewer` | 2 | APROVADO | a3df72669016ad071 |
| 2026-11-30 00:04:50 | 2026-11-30 00:06:35 | `infra-guardian` | 2 | REPROVADO | a6ddccce93007ffce |
| 2026-11-30 00:05:43 | 2026-11-30 00:07:28 | `revisor-geral` | 2 | APROVADO | a4fb5906f45561964 |
| 2026-11-30 00:05:59 | 2026-11-30 00:09:07 | `test-engineer` | 2 | REPROVADO | aea60eecd1db17316 |
| 2026-11-30 00:44:46 | 2026-11-30 00:45:27 | `privacy-guardian` | 3 | APROVADO | a0b167ce7611fae66 |
| 2026-11-30 00:45:15 | 2026-11-30 00:45:40 | `frontend-reviewer` | 3 | APROVADO | ad798a75c383711b5 |
| 2026-11-30 00:45:03 | 2026-11-30 00:45:49 | `infra-guardian` | 3 | APROVADO | a615ca34acb174455 |
| 2026-11-30 00:45:53 | 2026-11-30 00:46:11 | `tenancy-guardian` | 3 | APROVADO | a6ae5822b30477457 |
| 2026-11-30 00:45:42 | 2026-11-30 00:46:28 | `revisor-geral` | 3 | APROVADO | a5ad7f24dda796531 |
| 2026-11-30 00:46:05 | 2026-11-30 00:46:36 | `conformidade-reviewer` | 3 | APROVADO | a06aea5d2ba340de2 |
| 2026-11-30 00:45:29 | 2026-11-30 00:46:47 | `test-engineer` | 3 | APROVADO | a4d9028f5036a8aa6 |
