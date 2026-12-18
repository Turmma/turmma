# Achados das revisões — `tasks/prd-agentes/12_task.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## tenancy-guardian · 1ª rodada · APROVADO · 2026-12-17 23:34:05 · `tasks/prd-agentes/12_task.md`

VEREDITO: APROVADO

Tabelas verificadas: nenhuma nova e nenhuma migration. A tarefa mexe só na web (`apps/web/src/operacao/…`), no e2e e na documentação. `suspensao_pela_turmma` e `suspensao_de_funcao` aparecem só nos helpers de teste em `e2e/support/operacao.ts`.

Queries verificadas:
- `GET /v1/operacao/funcoes`, `GET /v1/operacao/escolas/:id/funcoes` e os quatro `POST …/suspender|retomar` em `apps/web/src/operacao/api/funcoes.ts`. Todos passam pela sessão do operador (`operadorAuthedRequest`). O id da escola vai no caminho de uma rota da Operação, que é transversal por desenho (D76) e já existia nas tarefas 3.0 e 4.0. Nenhuma rota de escola recebe `escolaId` no corpo ou na query. O corpo leva só `{ motivo }` ou `{}`.
- `GET /v1/operacao/escolas?pagina=&ordem=nome` para a busca. O filtro por nome roda no navegador, sobre as páginas já lidas.
- Cache: as chaves começam por `operacao` e incluem o `escolaId` (`funcoesDaEscolaQueryOptions`). O cliente de consultas é próprio da área e se esvazia inteiro quando a sessão do operador termina ou muda de dono (`apps/web/src/operacao/routes.tsx:36-38`).
- SQL dos helpers do e2e (`e2e/support/operacao.ts:160-202`, `e2e/support/painel.ts:238-266`): só para teste, com dado sintético (e-mail `.invalid`). Não vira código de produção.

Teste de isolamento: não se aplica. A tarefa não traz repository, query de servidor, tabela nem endpoint novo. O escopo do servidor nas rotas da Operação vem das tarefas 3.0 e 4.0, que não mudaram aqui. Também não há `@Unscoped()` novo.

Bloqueantes: nenhum.

Recomendações:
- `apps/web/src/operacao/pages/Funcoes.test.tsx`: falta um caso que prove a garantia descrita em `funcoes.ts`. O caso seria: com a escola A escolhida, a pessoa troca para a B antes de a leitura de A voltar. A resposta de A não pode aparecer na B, e a escrita feita em A não pode trocar a linha da B. Hoje só existe o caso de "escolher a mesma escola de novo".

## conformidade-reviewer · 1ª rodada · APROVADO · 2026-12-17 23:34:15 · `tasks/prd-agentes/12_task.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum. A tarefa só mexe no frontend da Operação (aba Funções), sem rota, job, seed nem importação que grave `Nota`. Todos com autor humano? Não se aplica, porque a tarefa não cria nenhum caminho.

Decisão autônoma sobre aluno: ausente. A tela suspende e retoma funções de IA. Nada nela decide aprovação, reprovação ou encaminhamento de aluno.

Aprovação registrada: ok. O fluxo de aprovação não mudou. O efeito que a confirmação mostra é o `EFEITO_DA_SUSPENSAO` da Governança, só mudado de lugar, sem mudança de texto (`apps/web/src/efeito-da-suspensao.ts`), e mantém as exceções da decisão 14:
- a correção que espera o professor só pode ser rejeitada enquanto durar a suspensão;
- o mesmo vale para a versão adaptada, e a obrigação de adaptar continua sendo da escola;
- o encaminhamento de assunto delicado (D36) e o aviso de que o aluno precisa de um adulto não param.

Supervisão do tutor: ok. A tarefa não toca o tutor. O efeito de suspender o Tutor diz que o encaminhamento continua e que o professor continua sendo avisado.

Autonomia declarada e visível: sim.
- A coordenação continua vendo, em `Agentes.tsx:224-227`, a suspensão da Turmma com data, motivo em português e o aviso de que só a Turmma retoma.
- A suspensão feita pela coordenação aparece na Operação só para leitura, sem botão e sem autor (`apps/web/src/operacao/pages/Funcoes.tsx:192-201`). A Operação não consegue derrubar o controle da escola (D9, D60), o que também se vê na foto `operacao--escola-com-as-tres-suspensoes--computador.png`.
- A auditoria da escola registra o ato como "Turmma", sem o apelido de quem operou. O apelido aparece só para o operador ("Suspensa por operador-do-e2e"), o que é compatível com a D76.
- A guarda `tools/guardas/suspensao-sem-autor.test.ts` e `apps/web/src/operacao/textos-das-funcoes.test.ts` passam (118 testes), rodados por mim.

Fotos da tela: nenhuma mostra saída de IA, nota, conceito, sugestão de nota, dado de aluno ou professor, nem indicador de professor. O cabeçalho mantém "A operação não vê dado de aluno nem de professor". Motivo e efeito aparecem em português comum, sem chave, e confirmar fica depois de Cancelar (D59). Os itens 7, 8 e 9 da regra 70 não são atingidos.

Bloqueantes: nenhum.

Recomendações:
1. `apps/web/src/operacao/components/DialogoDaFuncao.tsx:112`: a dica do motivo diz "Fica na auditoria de cada escola afetada" também na suspensão de uma escola só, como mostra a foto `operacao--dialogo-suspender-nesta-escola--celular.png`. O resto do diálogo já distingue "de cada escola" e "da escola" (`avisoDaSuspensao`). Vale fazer a dica variar com a abrangência, para o motivo registrado na auditoria ser descrito sem ambiguidade.
2. `apps/web/src/operacao/pages/Funcoes.tsx:197`: "Sem motivo registrado." na linha da coordenação está correto, já que o motivo da escola é opcional. Vale confirmar com o produto se a Operação deve ler isso como lacuna da AIA (procedimento de suspensão, D60). Não bloqueia.
3. `e2e/operacao-funcoes.spec.ts`: a suspensão "em todas" vale para o banco inteiro. Se outros arquivos e2e que dependem dessas funções rodarem em paralelo, podem pegar a função suspensa e falhar de vez em quando. Fica para o `test-engineer`, para confirmar o isolamento entre arquivos, além do `afterEach` e da execução em série dentro do projeto.

## infra-guardian · 1ª rodada · APROVADO · 2026-12-17 23:34:17 · `tasks/prd-agentes/12_task.md`

VEREDITO: APROVADO
Caminho quente tocado: nenhum
Rate limit: ok
Fila e prioridade: ok
Concorrência: protegida
Índice e paginação: ok
Degradação de IA: não se aplica
Migration: não se aplica
Métrica e alerta: ok
Bloqueantes: nenhum

O diff mexe só no `apps/web`, no `e2e` e em documentação. Nada muda em `apps/api`, `apps/worker`, `packages/core`, `packages/shared`, migration ou deploy. A tela é da Operação, usada pela equipe Turmma, e não é aberta por professor nem por aluno às 10h de segunda. As rotas que ela chama são das tarefas 3.0 e 4.0, que já têm rate limit, idempotência e auditoria e ficam fora desta tarefa.

- **Concorrência:** o clique duplo sai como um pedido só, por `useSingleSubmit` em `apps/web/src/operacao/components/DialogoDaFuncao.tsx:40`. O servidor também aguenta pedido repetido, porque suspender o que já está suspenso devolve a função como está. O caso está coberto em e2e, com os pedidos contados na rota e as suspensões contadas no banco.
- **Paginação:** a busca lê as escolas 25 por página, só quando a pessoa pede "Ler mais escolas". A chave da consulta de cada escola leva o id dela, então a resposta da escola A não aparece na tela da B. Não há leitura periódica nem `refetchInterval`.
- **429:** fica dentro do diálogo aberto, com a espera, e o mesmo botão tenta de novo. Um teste de unidade cobre isso.
- **Trava em `e2e/support/painel.ts`:** é só do ambiente de teste. Conferi que nenhum código de produção apaga escola (não há `delete from escola` em `apps/api`, `apps/worker` nem `packages/core`), então a falha de FK que ela evita não acontece em produção.

Recomendações:
- O "N escolas" na confirmação de "em todas" vem do `total` da primeira página guardada no cache. Se uma escola nascer enquanto a aba está aberta, o número fica atrás. Vale invalidar `['operacao','escolas','busca-das-funcoes']` ao abrir o diálogo de "em todas", ou mostrar o número que o servidor devolver depois da escrita.
- Para a retro, sobre a rota da 4.0: o `insert … select` sobre `escola` grava uma linha de auditoria por escola. Uma escola criada durante a suspensão em todas não recebe essa linha, mesmo ficando coberta pela suspensão. Isso deve ser registrado (ou receber teste) antes de existir caminho de produção que apague escola, como a eliminação no fim de contrato.

## privacy-guardian · 1ª rodada · APROVADO · 2026-12-17 23:34:25 · `tasks/prd-agentes/12_task.md`

**VEREDITO: APROVADO**

A tarefa 12.0 só mexe no frontend da Operação. Ela não cria campo, rota, tabela nem envio. Eu li o diff e o contrato que a tela consome, conferi as fotos e procurei log, armazenamento local e parâmetro de URL. Não rodei a suíte de testes.

**Campos pessoais tocados:** só o apelido do operador Turmma (`suspensaPor`), mostrado na linha "Suspensa por …" em `apps/web/src/operacao/pages/Funcoes.tsx:186`. Além dele, aparecem o nome da escola (que não é dado de pessoa) e, da suspensão pela coordenação, só a data e o motivo. Nenhum dado de aluno ou de professor chega à tela. O contrato estrito em `packages/shared/src/operacao/funcoes.ts` impede que a suspensão pela coordenação traga quem suspendeu, e a tela respeita isso: `EstadoDaCoordenacao` não mostra autor.

**Fora da tabela de dados do docs/lgpd.md:** nada. O apelido na `suspensao_pela_turmma` está em `docs/lgpd.md:113`, e na auditoria em `docs/lgpd.md:115`, com finalidade e retenção. A regra "o apelido não sai para a escola" vale na tela: a confirmação diz que a auditoria da escola registra "Turmma", sem o apelido (`textos-das-funcoes.ts`, `avisoDaSuspensao` e `avisoDaRetomada`).

**Autorização por objeto:** ok. A tela usa as rotas da 3.0 e da 4.0, sem rota nova. Cada leitura em cache leva o id da escola na chave (`api/funcoes.ts`, `funcoesDaEscolaQueryOptions`), e o cache inteiro da operação é esvaziado quando a sessão muda de dono. Isso está provado: no e2e, outro operador na mesma aba não vê a escola do anterior, e no teste de unidade a leitura de A que chega depois não aparece em B. A escola escolhida é estado da tela e não vai para a URL nem para o `localStorage`.

**Logs:** limpos. Os arquivos novos não têm `console` nem logger. A falha vira texto em português por `falhaDaFuncao`, e o `NAO_ENCONTRADO` dá o mesmo texto para escola que não existe e para suspensão que já saiu.

**Auditoria:** presente. Suspender e retomar gravam auditoria no servidor (3.0 e 4.0, uma linha por escola em "em todas"). A tela só lê o estado de funções, que não é dado de aluno, então essa leitura não exige auditoria.

**Envio externo:** nenhum. Os únicos pedidos são para a nossa API, e o corpo do suspender leva só o motivo, que é de lista fechada.

**Seed/fixture:** sintético. Em `e2e/support/operacao.ts`, o apelido é `e2e-…`, o e-mail do operador está em `@turmma.invalid` e o da coordenação em `@educa.invalid`, e o nome da coordenação é "Coordenação Sintética …". As fotos mostram "Operadora sintética", "Escola sintética do convite …" e "operador-do-e2e".

**Fotos:** conferi `operacao--escola-com-as-tres-suspensoes--computador.png`, `operacao--dialogo-suspender-em-todas--computador.png` e `operacao--busca-com-achadas--computador.png`, em `.processo/vitrine/`. Os outros quadros não abri. Nos três aparecem só o nome da escola, o motivo em português, a data e o apelido do operador. A coordenação aparece sem autor, e não há nome, matrícula, nota nem conversa.

**Pergunta de fechamento:** responde. A tarefa não cria dado sobre aluno nem envio, então não muda o que o arquivo do titular já responde. A `suspensao_pela_turmma` não tem pessoa da escola e fica fora do arquivo do titular, como `docs/lgpd.md:113` registra.

**Bloqueantes:** nenhum.

**Recomendações:**
1. As peças do e2e (`suspenderEmTodasNoBanco`, `suspenderPelaCoordenacaoNoBanco`, `retomarEmTodasNoBanco` em `e2e/support/operacao.ts:160-201`) escrevem na `suspensao_de_funcao` e na `suspensao_pela_turmma` direto no banco, sem passar pela auditoria. Hoje isso só serve para preparar o teste. Um comentário dizendo que elas não substituem o caminho auditado e não podem virar script de operação deixaria isso claro.
2. Lembrete para a retro: a linha "em todas" da `suspensao_pela_turmma` (com `escola_id` nulo) leva o apelido do operador e nenhuma rotina a apaga. A dívida já está em `TODO.md` e em `docs/lgpd.md:113`. Esta tarefa a deixa visível na tela, mas não a piora.

## frontend-reviewer · 1ª rodada · AJUSTES NECESSÁRIOS · 2026-12-17 23:35:14 · `tasks/prd-agentes/12_task.md`

VEREDITO: AJUSTES NECESSÁRIOS
Tela vista: sim (25 fotos lidas, todas com dado; não veio foto da escola vazia, e esse estado foi conferido pelo código)
Estados: ok (carregando, vazio, erro e com dado, na busca e nas duas listas; carregando e erro conferidos pelo código)
Acessibilidade: campo com rótulo, botões com nome que inclui a função e foco devolvido depois de suspender ou retomar. Falha ao escolher a escola e ao voltar para todas, quando o foco se perde (bloqueante 4).
Chromebook fraco: são 7 cartões e páginas de 25 escolas, sem necessidade de virtualização. Não medi com throttling. O layout a 1366 × 768 falha (bloqueantes 1 e 2).
Celular: ok. Não há rolagem lateral a 360 px, os cartões empilham, os alvos têm tamanho suficiente e o diálogo rola por dentro.
Ação oficial protegida: sim quanto à confirmação, à função, à abrangência, ao efeito e ao motivo. A identificação da escola é insuficiente (bloqueante 3).

Bloqueantes:

1. **A página rola a 1366 × 768 quando a busca tem resultados (930 px).**
   - Foto: `.processo/vitrine/operacao--busca-com-achadas--computador.png`
   - Código: `apps/web/src/operacao/pages/Funcoes.tsx:94` e `apps/web/src/operacao/components/ScrollableList.tsx:59`
   - O que está errado: o `docs/interface.md`, neste mesmo diff, diz que a partir de 768 px a lista rola por dentro e a página não. O comentário em `Funcoes.tsx:41` também promete isso. As cinco escolas achadas empurram a lista até o mínimo de 160 px, e a página passa da janela.
   - Correção: fazer as achadas caberem, por exemplo numa caixa de altura limitada com rolagem própria, ou sobreposta à lista. No `e2e/operacao-funcoes.spec.ts`, chamar `paginaNaoRola` também com o termo digitado, sem escola escolhida e com escola escolhida. Hoje só a linha 260 mede, e sem termo.

2. **Com a escola escolhida, a 1366 × 768, a lista fica com cerca de 166 px e os botões de ação não aparecem.**
   - Foto: `.processo/vitrine/operacao--escola-com-as-tres-suspensoes--computador.png`
   - Código: `apps/web/src/operacao/pages/Funcoes.tsx:139-163` e `:397`
   - O que está errado: o cartão "Escola escolhida", o campo, a dica de duas frases, o "Ler mais" e o título, que repete o nome da escola, ocupam a janela. Com suspensões vigentes, nenhum "Suspender" ou "Retomar" está à vista. O operador tem de rolar dentro de uma fresta.
   - Correção: compactar o topo quando há escola escolhida (juntar o cartão da escola à busca ou recolher a busca em "Trocar escola", tirar a dica e não repetir o nome). No e2e, afirmar a 1366 × 768, com as três suspensões, que os botões do primeiro cartão estão visíveis na janela (`toBeInViewport`).

3. **A rede da escola não aparece para quem enxerga.**
   - Foto: `.processo/vitrine/operacao--dialogo-suspender-nesta-escola--computador.png`, e também a da busca.
   - Código: `apps/web/src/operacao/pages/Funcoes.tsx:99` e `:45-48`, e `apps/web/src/operacao/textos-das-funcoes.ts:69`
   - O que está errado: a rede só existe em `sr-only` no botão da achada. O nome da escola não é único (só o `slug` é). Duas escolas homônimas de redes diferentes ficam idênticas na lista, na escola escolhida e na confirmação, e o operador pode suspender a função na escola errada.
   - Correção: mostrar a rede no botão da achada, guardá-la em `EscolaEscolhida` e dizê-la na tela e na "Abrangência" ("Só na escola X, da rede Y"), com um teste de duas escolas de mesmo nome.

4. **O foco do teclado cai no `body` ao escolher a escola e ao voltar para todas.**
   - Código: `apps/web/src/operacao/pages/Funcoes.tsx:157-160` e `:80` / `:368-371`
   - O que está errado: o botão focado sai do DOM nos dois casos (a lista de achadas some ao limpar o termo, e o cartão da escola some). Quem usa teclado ou leitor de tela recomeça do topo da página, sem saber que a escola mudou (regra 50, item 11). Vi isso pelo código, porque as fotos não mostram.
   - Correção: levar o foco a um alvo estável, como o título "Funções na escola X" (com `tabIndex={-1}`) ao escolher e o campo de busca ao voltar. Provar com `toBeFocused` na unidade ou no e2e.

Recomendações:
- `apps/web/src/operacao/components/DialogoDaFuncao.tsx:112`: numa escola só, a dica ainda diz "de cada escola afetada".
- `apps/web/src/operacao/pages/Funcoes.tsx:277` e `:302`: uma releitura que falha depois de suspender troca a lista já carregada pelo erro. Usar `data === undefined`, como na busca.
- Mesmo arquivo, `:129`: se o "Ler mais" falha, o "Tentar de novo" relê as páginas carregadas em vez de pedir a seguinte.
- Mesmo arquivo, `:176`: o vazio poderia ter o link para Escolas, como na aba Uso.
- Os botões das escolas achadas saem em caixa alta, e a escola escolhida em caixa normal.
- A busca só olha as páginas já lidas. A divergência está registrada, mas com muitas escolas pede filtro no servidor.
- Fora deste diff: no seletor de aparência da barra, o texto "Sistema" passa da caixa selecionada nas duas larguras (`apps/web/src/components/Aparencia.tsx`). Vale uma correção à parte.

## revisor-geral · 1ª rodada · REPROVADO · 2026-12-17 23:35:22 · `tasks/prd-agentes/12_task.md`

VEREDITO: REPROVADO
Escopo: respeitado
Aderência à Tech Spec: divergência em `e2e/support/painel.ts` (a trava `semEscolaSendoApagada`), que só o `12_task.md` registra
Portão local: carimbo válido (typecheck, lint, segredo, dependências, unidade, alvo)

Bloqueantes:
1. `tasks/prd-agentes/12_task.md:109`: a quinta divergência só existe no documento da tarefa. A tarefa mudou `e2e/support/painel.ts`, um arquivo de apoio compartilhado com outros specs: criou uma trava consultiva, que o caso pega exclusiva (`semEscolaSendoApagada`), e passou a pegar a mesma trava compartilhada em `removerComAsEscolasTravadas`. Esse arquivo não está nos "Arquivos previstos" da tarefa, e a `techspec.md` §9, em "Ao implementar a 12.0" (linhas 163–175), não fala dele. O item (b) lista os arquivos fora do previsto e deixa `painel.ts` de fora. A coluna "Onde está na spec" da linha 109 só cita o `cenarios.md` ("não descreve"), sem apontar lugar nenhum da Tech Spec. A regra diz que divergência registrada só no `N_task.md` é bloqueante.
   **Correção exigida:** pôr na `techspec.md` §9, em "Ao implementar a 12.0", um item (e) com a trava e o motivo: o `insert … select` sobre `escola` da rota da 4.0 cai na FK quando outra limpeza do e2e apaga uma escola no meio, e em produção escola não se apaga. Incluir `e2e/support/painel.ts` na lista do item (b) e atualizar a coluna "Onde está na spec" da linha 109.

Recomendações:
- `apps/web/src/operacao/textos.ts:89`: `textoDoErroDaOperacao = textoDaFalha` cria um terceiro nome para a mesma função. O mapa `tools/renomear/mapas/10.json:906` dá como destino `errorText`, que já existe em `apps/web/src/components/error-text.ts`. O apelido está declarado na Tech Spec, então não é divergência silenciosa. Mesmo assim, é um segundo jeito de chamar a mesma coisa, criado para escapar da guarda `restos`. Vale levar à retro: ou ensinar ao mapa onde o nome é permitido, ou usar o nome de destino.
- A foto `.processo/vitrine/operacao--busca-com-achadas--computador.png` mostra a página rolando a 1366 × 768 (930 px) quando a busca acha escolas. O comentário em `apps/web/src/operacao/pages/Funcoes.tsx:41` diz que as achadas não empurram a lista para fora da janela, e o `docs/interface.md` que a tarefa escreveu diz que a partir de 768 px a página não rola. A tela não faz nenhuma das duas coisas. O e2e só confere `paginaNaoRola` com a escola escolhida. O assunto é do `frontend-reviewer`; aqui vai só para o texto bater com a tela.
- A mesma foto mostra a lista de funções muito baixa com a escola escolhida, a 1366 × 768: cabe só um cartão (`operacao--escola-com-as-tres-suspensoes--computador.png`). O assunto também é do `frontend-reviewer`.
- `apps/web/src/operacao/pages/Funcoes.tsx`: a confirmação de "em todas" usa o `total` da primeira página (`Funcoes.tsx:346`), e o "Lidas N de M" usa o da última (`Funcoes.tsx:138`). As duas escolhas estão documentadas, mas podem mostrar números diferentes na mesma tela quando há escola criada entre uma leitura e outra. Seria melhor usar uma fonte só.
- `apps/web/src/operacao/pages/Funcoes.tsx:411`: o `NAO_ENCONTRADO` ao suspender numa escola que já não existe relê as funções, mas a lista de escolas e a escola escolhida ficam como estavam. É aceitável no recorte (em produção escola não se apaga), e fica o registro.

## test-engineer · 1ª rodada · REPROVADO · 2026-12-17 23:37:02 · `tasks/prd-agentes/12_task.md`

VEREDITO: REPROVADO

Cenários exigidos:
- **Caminho feliz:**
  - em todas: as sete funções, suspender com motivo da lista, anúncio, foco, retomar;
  - com escola escolhida: três linhas, cada botão só no que existe.
- **Bordas reais:**
  - cancelar com o motivo já escolhido;
  - a suspensão que já saiu (`NAO_ENCONTRADO`) com o diálogo aberto;
  - a escola que não existe mais;
  - retomar na escola com outra suspensão ainda em vigor (em todas, da escola, da coordenação);
  - A e depois B com a leitura de A segurada;
  - a mesma escola escolhida de novo;
  - a busca sem acento e sem caixa;
  - a escola fora das páginas lidas e "Ler mais";
  - o número de escolas ainda não chegou;
  - o 429 e o 503.
- **Permissão:** sem sessão; a linha da coordenação sem botão.
- **Isolamento:** o operador seguinte na mesma aba não vê a escola nem o diálogo do anterior; a resposta de A não aparece em B.
- **Concorrência:** clique duplo em confirmar. A concorrência no servidor é da 3.0 e da 4.0.

Cobertos:
- Rodei os 5 arquivos de unidade: 58 de 58 passaram.
- `node tools/processo/mutacoes.ts --faltando` não acusa nenhuma linha nova com condição sem bloco.
- Os blocos que conferi ficam vermelhos pelo motivo certo, inclusive o do `focoDeReserva`, que cai no `tabindex` do `body`.
- Não há `.skip` e não há IA envolvida.
- Cada linha da tabela tem o seu caso citado, menos as duas metades apontadas nos bloqueantes 2 e 3.

Bloqueantes:

1. **O e2e suspende em todas as escolas funções que outros specs usam ao mesmo tempo.** Afeta `e2e/operacao-funcoes.spec.ts:16-17`, `:42-53`, `:171`, `:232` e `:333`.
   - O comentário diz que as funções escolhidas são "as duas que nenhum outro spec usa". Isso é falso:
     - a função `resumo_e_alerta` (chromebook) é a do "Gerar resumo" de `e2e/analista.spec.ts:142`;
     - a função `classificacao_do_material` (celular) é a do "Reclassificar" de `e2e/material-classificacao.spec.ts:253`, que responde `FUNCAO_SUSPENSA` (`apps/api/src/material/material.service.ts:618`), e é também a da cobertura (`classificacaoSuspensa`, `:745`).
   - A suspensão de `escola_id` nulo vale para toda escola (`packages/core/src/ia/suspensao.repository.ts:56`), e `playwright.config.ts:28` roda tudo com `fullyParallel: true`.
   - Na esteira, esses specs falham sempre que caem na janela em que a função está suspensa. Nos casos de `:232` e `:333` a janela é o caso inteiro.
   - Correção exigida: ou uma trava consultiva no padrão de `semEscolaSendoApagada` (compartilhada nos specs que usam essas funções, exclusiva enquanto a suspensão em todas está vigente), ou um projeto Playwright próprio que rode depois dos outros, ou funções que nenhum spec exercite (provado por busca), com o comentário corrigido.

2. **"Cancelar não suspende" é testado sem motivo escolhido, então não distingue nada.** Afeta `e2e/operacao-funcoes.spec.ts:139-155` e `apps/web/src/operacao/pages/Funcoes.test.tsx:333-339`.
   - Sem motivo, até um Cancelar ligado a `aoConfirmar` não mandaria pedido, porque o `isMotivoDaTurmma` de `DialogoDaFuncao.tsx:73` barra. A contagem no banco antes e depois passaria do mesmo jeito.
   - Correção exigida: escolher o motivo (o botão de confirmar já ligado) antes de tocar em Cancelar, nos dois testes.

3. **"Outro operador … nem diálogo do primeiro" tem uma asserção que sempre passa.** Afeta `e2e/operacao-funcoes.spec.ts:372-397`.
   - O primeiro operador nunca abre diálogo, então o `toHaveCount(0)` de `:396` não prova nada. É um item da linha da tabela juntado a outro, e fica sem teste.
   - Correção exigida: o primeiro operador abre a confirmação (por exemplo, "Suspender nesta escola") e sai com ela aberta, pelo "Sair" do aviso de inatividade dentro do diálogo, com `page.clock`, como em `e2e/operacao-escolas.spec.ts:716-722`. Depois, afirmar que o segundo operador não vê diálogo nem escola.

4. **O aviso de inatividade dentro da confirmação das Funções não tem teste.** Afeta `apps/web/src/operacao/components/DialogoDaFuncao.tsx:63` e `:95`.
   - A `DialogoDaFuncao` não passa pela `DialogoDaOperacao`: ela chama `useRegistrarDialogoDaOperacao()` e passa `rodape={<AvisoNoDialogo />}` à mão.
   - Se eu tiro qualquer uma das duas, tudo fica verde. Mas o aviso fica inerte atrás do diálogo modal, e o operador não consegue continuar a sessão nem sair por ele.
   - O `ConfirmDialog.test.tsx` só prova que o `rodape` passa adiante, não que a Funções o usa e se registra. Para a `DialogoDaOperacao` existe o caso `e2e/operacao-escolas.spec.ts:657`.
   - Correção exigida: um caso com `page.clock.fastForward('00:27:30')` e a confirmação das Funções aberta, que afirme a região "Aviso de inatividade" dentro do `alertdialog` e só uma na página. Pode ser o mesmo caso do bloqueante 3.

Recomendações:
- O nome do primeiro caso de e2e (`:118`) termina com "suspender anuncia e devolve o foco, e retomar diz o que volta", que ele não faz: esse é o caso seguinte. Encurtar para o que ele prova.
- A unidade "o clique duplo em confirmar manda um pedido só" usa `userEvent.dblClick`, cujo segundo clique cai no botão já desligado. Ela não chega ao `useSingleSubmit`; quem prova a trava é o e2e (dois `click()` na mesma tarefa). Vale dizer isso no caso, ou dar os dois cliques por `fireEvent` na mesma tarefa.
- `test.describe.configure({ mode: 'serial' })` pula os casos seguintes quando um falha, e um vermelho esconde o estado dos outros. Se o bloqueante 1 for resolvido por trava ou por projeto próprio, avaliar se o modo `serial` ainda é necessário.
- Em `Funcoes.test.tsx:539`, `queryByRole('alert')?.textContent ?? ''` aceita tanto "sem alerta" quanto "alerta vazio". Afirmar um dos dois, como o e2e faz em `:355`.

Arquivos: `e2e/operacao-funcoes.spec.ts`, `apps/web/src/operacao/pages/Funcoes.test.tsx`, `apps/web/src/operacao/components/DialogoDaFuncao.tsx`, `tasks/prd-agentes/12_task.md`

## tenancy-guardian · 2ª rodada · APROVADO · 2026-12-18 00:35:47 · `tasks/prd-agentes/12_task.md`

VEREDITO: APROVADO

Tabelas verificadas: nenhuma tabela ou migration nova desde a rodada 1. O diff não mexe em `apps/api` nem em `packages`. A única escrita nova no banco é a função auxiliar de e2e `retomarNaEscolaNoBanco` (`e2e/support/operacao.ts:613`). Ela atualiza `suspensao_pela_turmma` filtrando por `escola_id` e `funcao`, serve só para montar o cenário do teste, e o próprio arquivo avisa que ela não pode virar script de operação.

Queries verificadas: o cliente da API (`apps/web/src/operacao/api/funcoes.ts`) não mudou desde a rodada aprovada. `apps/web/src/operacao/pages/Funcoes.tsx` continua lendo `/v1/operacao/funcoes` e `/v1/operacao/escolas/:id/funcoes`, que são rotas do papel operador já auditadas na rodada 1. A escola escolhida agora carrega também o nome da rede, mas isso só aparece na tela e nas confirmações; ela continua sendo estado local da tela e não entra em nenhum corpo de pedido. Nenhum endpoint passou a aceitar `escolaId` no corpo ou na query string.

Teste de isolamento: presente e efetivo. O caso "outro operador na mesma aba não vê a escola nem a confirmação do primeiro" (`e2e/operacao-funcoes.spec.ts`) foi ampliado: agora também cobre o diálogo de confirmação aberto pelo primeiro operador. O novo teste "a escrita feita em A com o pedido no ar não troca a linha de B" (`apps/web/src/operacao/pages/Funcoes.test.tsx:142`) segura a releitura de B. Assim, se uma resposta de A caísse em B, nada a apagaria antes da asserção, e o teste quebraria.

Bloqueantes: nenhum.

Recomendações:
- Hoje é o comentário de `e2e/support/operacao.ts:602` que garante que as funções que escrevem direto no banco, sem auditoria, fiquem só no e2e. Uma guarda que proíba importar `e2e/support` fora de `e2e/` deixaria isso travado por teste e não só por texto.

## conformidade-reviewer · 2ª rodada · APROVADO · 2026-12-18 00:35:56 · `tasks/prd-agentes/12_task.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum nesta rodada. O diff só mexe na tela de Funções da Operação, nos textos dela, em `docs/interface.md`, nas travas do e2e e na Tech Spec. Todos com autor humano? Sim, porque nenhum caminho novo foi criado.

Decisão autônoma sobre aluno: ausente.

Aprovação registrada: ok. Nenhuma saída de IA nova chega ao aluno. A confirmação de suspender ou retomar continua explícita, com motivo obrigatório da lista fechada, e "Cancelar" não manda pedido. Esse caso de cancelar agora é testado com o motivo já escolhido e o botão de confirmar ligado, em `apps/web/src/operacao/pages/Funcoes.test.tsx:406-416`.

Supervisão do tutor: ok, nada muda. O e2e passa a suspender `sinais_para_o_professor` de verdade no banco de teste, sob trava exclusiva, e o passo do roteiro que grava o sinal corre com a trava compartilhada (`e2e/roteiro-da-demonstracao.spec.ts:626-632`). Isso só afeta o teste, e o passo continua afirmando que o sinal chega.

Autonomia declarada e visível: sim. As fotos mostram:
- as sete funções em português, sem a chave técnica;
- o efeito da suspensão como a escola o lê ("o que está esperando o professor continua podendo ser aprovado ou rejeitado por ele");
- a linha "Pela coordenação" só como texto e sem atribuir a suspensão a ninguém ("Sem motivo registrado. Esta tela só mostra: a escola retoma a dela.").

Bloqueantes: nenhum.

O que conferi no diff (`git diff 028c60de..dcc3eeca`; os arquivos de app, e2e e docs da árvore de trabalho são iguais aos do `dcc3eeca`):
- **Auditoria (item 6):** a dica do motivo agora acompanha a abrangência. Em todas as escolas diz "Fica na auditoria de cada escola afetada", e numa escola só diz "Fica na auditoria da escola" (`apps/web/src/operacao/textos-das-funcoes.ts:38-41`). O texto bate com o aviso do diálogo e tem teste (`textos-das-funcoes.test.ts:47-50`, `Funcoes.test.tsx:113-114`). Fotos `operacao-r2--dialogo-suspender-em-todas--computador.png` e `operacao-r2--dialogo-suspender-nesta-escola--computador.png`.
- **Escolas de mesmo nome:** a rede aparece na lista de achadas, embaixo do título e na abrangência da confirmação ("Só na escola X, da rede Y", em `textos-das-funcoes.ts:80-82`). Com isso a pessoa sabe em qual escola a suspensão vai valer antes de confirmar. Foto `operacao-r2--busca-duas-homonimas--computador.png`, teste em `Funcoes.test.tsx:100-115`.
- **Nada de aluno ou professor na tela:** o selo "A operação não vê dado de aluno nem de professor" continua. Não há ranking, contagem por professor nem dado nominal (itens 8 e 9).
- **Nota e devolutiva (D46/D55):** nenhum campo, texto ou prompt sobre nota ou devolutiva em discursiva ou redação.
- **Testes que saíram do diff:** os `expect` removidos de `e2e/operacao-funcoes.spec.ts` foram só reindentados para dentro de `comAFuncaoReservada`. A asserção de que o banco guardou o motivo (`{ motivo: 'erro_recorrente', retomada: false }`) continua.

Recomendações:
1. `e2e/support/operacao.ts:160-175`: `retomarNaEscolaNoBanco`, assim como `suspenderEmTodasNoBanco` e `retomarEmTodasNoBanco`, grava suspensão direto no banco sem auditoria. Hoje isso só está documentado num comentário. Vale uma guarda que impeça `e2e/support/` de ser importado fora de `e2e/` (ou por script de `tools/`), para que o atalho nunca vire caminho de operação.
2. A dica "a coordenação o lê na Governança" fala do motivo da suspensão, mas não deixa claro que ele é lido sem o apelido do operador. O aviso logo acima já diz isso, então não há erro, só uma redundância que poderia ser unificada num texto só.

Arquivos relevantes:
- apps/web/src/operacao/pages/Funcoes.tsx
- apps/web/src/operacao/textos-das-funcoes.ts
- apps/web/src/operacao/components/DialogoDaFuncao.tsx
- e2e/support/operacao.ts
- e2e/support/painel.ts

## privacy-guardian · 2ª rodada · APROVADO · 2026-12-18 00:36:17 · `tasks/prd-agentes/12_task.md`

**VEREDITO: APROVADO**

Esta rodada só mexeu no frontend da Operação e nos testes e2e. Nenhuma migration, rota ou consulta à API mudou, e nada novo é logado.

Campos pessoais tocados: nenhum. A novidade é o nome da **rede** ao lado do nome da escola: na escola achada pela busca, embaixo do título e na abrangência da confirmação ("Só na escola X, da rede Y"). Nome de escola e de rede é dado da instituição, não da pessoa. Ele já vinha no DTO `EscolaDoPainel`, que a lista da Operação usa desde a 1ª rodada (`escola.rede.nome`). A escola escolhida fica só no estado React da tela (`apps/web/src/operacao/pages/Funcoes.tsx:248-252`). Não vai para localStorage, sessionStorage, URL nem log; procurei esses usos e não achei nenhum.

Fora da tabela de dados do docs/lgpd.md: nada.

Autorização por objeto: ok. Nenhuma rota nova. O isolamento da leitura e da escrita entre a escola A e a escola B continua garantido pela chave da consulta, e um teste novo prova isso: "a escrita feita em A com o pedido no ar não troca a linha de B" (`Funcoes.test.tsx:142-162`).

Logs: limpos. Não há `console.*` nem log novo no diff.

Auditoria: presente. O registro da suspensão e da retomada continua nas rotas da 4.0 e não foi tocado. A dica do motivo agora diz certo onde ele fica: "na auditoria de cada escola afetada" quando a suspensão vale para todas, "na auditoria da escola" quando vale para uma (`textos-das-funcoes.ts:568-571`).

Envio externo: nenhum.

Seed/fixture: sintético. As fotos mostram só "Escola sintética do convite …", "Rede sintética do convite …", "Operadora sintética 8fab96" e "operador-do-e2e".

Fotos (`.processo/vitrine/operacao-r2--*`): nenhuma tela mostra dado de aluno ou de professor. A linha "Pela coordenação" mostra só o estado e "Sem motivo registrado". Não aparece o nome de quem suspendeu na escola, nem nas fotos da escola com as três suspensões (`--computador.png`, `--celular--1.png`). Os diálogos, de suspender e de retomar, em todas as escolas ou numa, mostram função, abrangência, efeito e o aviso de que a auditoria registra "Turmma", sem o apelido de quem operou. O único apelido na tela é o do operador, que só a própria Operação lê, como já era na 1ª rodada.

Bloqueantes: nenhum.

Recomendações:
- `e2e/support/operacao.ts:642-646`: o `retomarNaEscolaNoBanco` novo, assim como os que já existiam, escreve em `suspensao_pela_turmma` direto no banco, sem auditoria. O comentário das linhas 631-632 diz que isso é só para o e2e. Vale conferir se alguma guarda já impede `apps/` e `tools/` de importar `e2e/support`. Se não houver, criar uma, para que isso nunca vire script de operação.

Arquivos auditados: `apps/web/src/operacao/pages/Funcoes.tsx`, `apps/web/src/operacao/components/DialogoDaFuncao.tsx`, `apps/web/src/operacao/textos-das-funcoes.ts`, `e2e/support/operacao.ts`, `e2e/support/painel.ts` e as fotos em `.processo/vitrine/`. Os arquivos da tarefa na árvore de trabalho estão iguais aos do commit `dcc3eecadc2b3eb606fae6b6532f7b95866c32d5`.

## infra-guardian · 2ª rodada · APROVADO · 2026-12-18 00:36:30 · `tasks/prd-agentes/12_task.md`

```
VEREDITO: APROVADO
Caminho quente tocado: nenhum
Rate limit: ok
Fila e prioridade: ok
Concorrência: protegida
Índice e paginação: ok
Degradação de IA: não se aplica
Migration: não se aplica
Métrica e alerta: ok
Bloqueantes: nenhum
Recomendações:
- e2e/operacao-funcoes.spec.ts: o `test.describe.configure({ mode: 'serial' })` saiu. Os casos de um mesmo projeto passam a correr em paralelo, e o `afterEach` do caso vermelho retoma `adaptacao` em todas as escolas, no banco inteiro do e2e. Hoje nenhum spec suspende `adaptacao` em todas, então isso não quebra nada. Vale um comentário no `FUNCAO_NA_ESCOLA` dizendo que ela não pode ser suspensa em todas por nenhum outro spec, para quem acrescentar um caso depois não esbarrar nisso.
- e2e/support/painel.ts: a nova trava por função entra antes da trava de apagar escola. Hoje nenhum caminho pega as duas na ordem inversa, então não há ciclo. Vale registrar essa ordem na doc de `comATrava`, para que nenhum caso futuro pegue a trava da escola antes da da função e trave o e2e.
- tasks/prd-agentes/techspec.md (e): a auditoria de "em todas" é gravada com um `insert … select` sobre `escola`, uma linha por escola, dentro do request. Essa parte não muda nesta rodada e já foi aprovada na 1ª. Com dez escolas isso não pesa; deve voltar à revisão quando a migração trouxer muito mais escolas.
```

Nesta rodada, o código que vai para produção mudou só no frontend: a disposição da busca, os textos com o nome da rede, o foco e o vazio com "Ir para Escolas". Esses arquivos estão em `apps/web/src/operacao/pages/Funcoes.tsx`, `.../components/DialogoDaFuncao.tsx` e `.../textos-das-funcoes.ts`.

- **API e leitura das escolas:** nenhuma rota, chamada ou chave de consulta nova. A lista de escolas continua paginada de 25 em 25.
- **Clique duplo:** a trava do envio segura o segundo clique, e o teste com os dois cliques na mesma tarefa prova isso.
- **Resposta atrasada:** quando a escrita feita na escola A chega depois de a pessoa passar para a B, a linha da B não muda. Há teste de unidade para esse caso.
- **Travas consultivas e escrita direta no banco:** estão só em `e2e/support/`, sem auditoria e com comentário dizendo que servem só para preparar o caso do e2e.
- **Provedor pago:** nenhum teste novo chama.

Na 1ª rodada não houve correção exigida, então não havia correção a conferir.

## frontend-reviewer · 2ª rodada · AJUSTES NECESSÁRIOS · 2026-12-18 00:37:07 · `tasks/prd-agentes/12_task.md`

VEREDITO: AJUSTES NECESSÁRIOS

Tela vista: sim (32 fotos lidas, todas com dado). Não há foto do estado vazio, que na Operação é o sistema sem nenhuma escola. Ele foi conferido pelo código e pelo teste de unidade. Também rodei uma sonda de teclado no `apps/web/dist`, com a API simulada.

**Correções da 1ª rodada: as quatro foram feitas.**
1. A página não rola mais com a busca aberta. O e2e chama `paginaNaoRola` com o termo digitado, sem e com escola escolhida.
2. Com as três suspensões, os dois botões do primeiro cartão aparecem a 1366 × 768, e o e2e afirma isso com `toBeInViewport`.
3. A rede aparece na achada, sob o título e na "Abrangência". Há teste com duas escolas de mesmo nome.
4. O foco vai ao título ao escolher a escola e ao campo ao voltar, com `toBeFocused` na unidade e no e2e.

A correção 1 trouxe o bloqueante abaixo.

Estados: ok (carregando, erro, vazio com "Ir para Escolas" e com dado)

Acessibilidade: o foco do teclado some atrás da caixa das achadas (bloqueante 1). Rótulo, papéis, foco depois de escolher e de agir estão ok.

Chromebook fraco: ok. A página não rola a 1366 × 768, a busca mostra no máximo cinco achadas e lê de 25 em 25.

Celular: ok. Sem rolagem lateral nas fotos de 360 px, botões de 44 px e nada que dependa de hover. Os diálogos rolam por dentro.

Ação oficial protegida: sim. A confirmação diz função, abrangência com número de escolas ou escola e rede, efeito e auditoria. O motivo é obrigatório e o confirmar fica desligado sem ele.

**Bloqueantes**

1. **`apps/web/src/operacao/pages/Funcoes.tsx:82`, `:139-145` e `:149-175`: o foco do teclado fica invisível atrás das achadas (regra 50, item 11; WCAG 2.4.11).**
   - A caixa é `absolute z-10` sobre a lista e só fecha quando o termo é apagado. Sair dela com Tab não a fecha.
   - Na sonda a 1366 × 768, depois de "Ler mais escolas", o Tab leva a botões totalmente cobertos. São eles "Ver todas as escolas", "Suspender em todas as escolas" e "Suspender nesta escola" (nenhum dos 5 pontos medidos fica visível).
   - Quem usa teclado não vê onde está, e um Enter troca a abrangência ou abre a suspensão às cegas.
   - Fotos: `/tmp/claude-1000/s/511355966150/scratchpad/frontend-reviewer-r2/foco-com-escola-7.png` e `foco-com-escola-10.png`. A sonda é `sonda.mjs`, na mesma pasta.
   - A mesma sobreposição aparece em `.processo/vitrine/operacao-r2--busca-com-escola-escolhida--computador.png`, onde a caixa cobre o título e "Ver todas as escolas".
   - **Correção exigida:**
     - Fechar a caixa quando o foco sai do bloco da busca, por `onBlur` no contêiner com `relatedTarget` fora dele, e reabrir no `onFocus`.
     - Fazer o Escape fechar a caixa também com o foco numa achada. Hoje ele só limpa o termo com o foco no campo.
     - Não usar apenas CSS `focus-within`: em navegador que não foca botão no clique, a caixa sumiria antes de o clique chegar.
     - Provar no e2e `chromebook`: com o termo digitado, dar Tab até passar de "Ler mais escolas" e afirmar que a lista "Escolas achadas" não está mais visível e que o elemento focado não está coberto.

**Recomendações**
- `Funcoes.tsx:82`: com `md:max-h-[40vh]`, a quinta achada fica cortada ao meio, e nas fotos das achadas "Ler mais" fica escondido na rolagem interna. Há espaço na janela para cerca de `55vh`.
- Os anúncios de sucesso (`anuncioDaSuspensao` e `anuncioDaRetomada`, chamados em `Funcoes.tsx:431`) dizem só o nome da escola. Com homônimas, convém dizer a rede também.
- Fora do escopo desta tarefa: no cabeçalho, "Sistema" passa da borda da opção selecionada do seletor de aparência, nas duas larguras.

## revisor-geral · 2ª rodada · REPROVADO · 2026-12-18 00:37:31 · `tasks/prd-agentes/12_task.md`

VEREDITO: REPROVADO
Escopo: respeitado
Aderência à Tech Spec: divergência em `techspec.md` §9, "Ao implementar a 12.0", item (d). O texto diz que cada projeto suspende "uma função que um spec só usa" (`resumo_e_alerta`, do `analista.spec.ts`, e `sinais_para_o_professor`, do roteiro). O código mostra que há outros specs usando essas duas funções.
Portão local: carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo)

**Correção exigida na rodada anterior:** feita. A `techspec.md` §9 tem agora o item (e) com a trava `semEscolaSendoApagada` e o motivo (o `insert … select` sobre `escola` cai na FK; em produção escola não se apaga). `e2e/support/painel.ts` está na lista de (b), e a linha do `12_task.md` aponta para "(e)".

Bloqueantes:

1. A trava de (d) deixa de fora dois passos de outros specs, e a suspensão "em todas" desta tarefa pode derrubá-los quando rodam em paralelo. O `playwright.config.ts:28` usa `fullyParallel: true`, e todo spec roda nos dois projetos.
   - **Primeiro passo:** `e2e/a3-a4-professor.spec.ts:60` faz um turno real do Tutor pela API ("me dá a resposta da questão 1"). Na linha `:164`, o caso espera o sinal "Pediu a resposta pronta…". Com `sinais_para_o_professor` suspensa, esse sinal não nasce (`apps/api/src/tutor/turno.command.ts:247`). O caso do projeto `celular` em `e2e/operacao-funcoes.spec.ts` suspende justamente essa função em todas as escolas, e o turno do `a3-a4` não passa por `comAFuncaoEmUso`.
   - **Segundo passo:** `e2e/roteiro-da-demonstracao.spec.ts:714` clica "Gerar resumo" sem `comAFuncaoEmUso('resumo_e_alerta')`. O caso do projeto `chromebook` suspende essa função em todas as escolas.
   - **Efeito:** o resultado depende de quem roda junto, ou seja, a falha é intermitente em specs que não são desta tarefa. A frase de (d), repetida no `12_task.md` e no topo de `e2e/operacao-funcoes.spec.ts:16-19`, afirma algo que o código desmente.
   - **Correção exigida:**
     - envolver em `comAFuncaoEmUso('sinais_para_o_professor', …)` o turno de `a3-a4-professor.spec.ts:59-60`, até o sinal estar gravado;
     - envolver em `comAFuncaoEmUso('resumo_e_alerta', …)` o "Gerar resumo" de `roteiro-da-demonstracao.spec.ts:714-716`, até o resumo aparecer;
     - procurar com `grep` qualquer outro spec que dependa dessas duas funções ativas;
     - corrigir o texto de (d) na `techspec.md`, a linha correspondente do `12_task.md` e o comentário do spec para listar todos os specs e passos que pegam a trava compartilhada. Esses arquivos tocados entram na lista de (b).

Recomendações:
- `apps/web/src/operacao/pages/Funcoes.tsx:128`: o `reduce` que só devolve o último `total` ficaria mais legível como `paginas.at(-1)?.total ?? 0`.
- `apps/web/src/operacao/pages/Funcoes.tsx:389` usa o `total` da primeira página, e a linha `:128` usa o da última. São duas fontes para o mesmo número. Vale usar a mesma nos dois lugares, para a confirmação de "em todas" e o "Lidas N de M" não divergirem quando uma escola nascer entre uma leitura e outra.
- As fotos (`operacao-r2--escola-com-as-tres-suspensoes--computador.png`, `operacao-r2--busca-duas-homonimas--computador.png`, `operacao-r2--dialogo-suspender-nesta-escola--computador.png`) mostram a rede na achada, no título e na abrangência, e a dica do motivo variando conforme a abrangência. Isso está de acordo com o `docs/interface.md`. A `cenarios.md` §5 não tem a linha das escolas homônimas: vale registrar.

Arquivos citados:
- e2e/a3-a4-professor.spec.ts
- e2e/roteiro-da-demonstracao.spec.ts
- e2e/operacao-funcoes.spec.ts
- e2e/support/painel.ts
- tasks/prd-agentes/techspec.md
- tasks/prd-agentes/12_task.md
- apps/web/src/operacao/pages/Funcoes.tsx

## test-engineer · 2ª rodada · REPROVADO · 2026-12-18 00:38:49 · `tasks/prd-agentes/12_task.md`

VEREDITO: REPROVADO

**Cenários exigidos:** os da rodada 1 e as quatro correções exigidas:
1. A suspensão em todas no e2e não pode derrubar outro spec que esteja rodando junto.
2. "Cancelar" só prova algo com o motivo já escolhido.
3. Outro operador na mesma aba não vê o diálogo nem a escola do primeiro operador, que sai pelo "Sair" do aviso de inatividade.
4. O aviso de inatividade aparece dentro da confirmação das Funções, e só uma vez na página.

E os cenários novos desta rodada: duas escolas com o mesmo nome distinguidas pela rede, o foco no título ao escolher a escola e no campo ao voltar, o topo que encolhe com a escola escolhida, a escrita em A com o pedido no ar que não troca a linha de B, e "Ir para Escolas" no estado vazio.

**Cobertos:**
- **Correção 2:** feita nos dois testes. `Funcoes.test.tsx` › "cancelar não manda nada" escolhe o motivo e afirma o confirmar ligado antes de tocar em Cancelar. O e2e faz o mesmo em `e2e/operacao-funcoes.spec.ts:168-172`.
- **Correções 3 e 4:** feitas num caso só, em `e2e/operacao-funcoes.spec.ts:399-432`. Ele usa `page.clock.install` e `fastForward('00:27:30')`, afirma a região "Aviso de inatividade" dentro do `alertdialog` e uma só na página, e sai pelo "Sair" do aviso. Depois afirma que o segundo operador não vê diálogo nem escola. É o padrão de `operacao-escolas.spec.ts:668-720`.
- **Clique duplo:** a unidade agora dá os dois `click()` no mesmo `act`, então quem segura o segundo é a trava do envio. O e2e conta os pedidos na rota e confere uma suspensão só no banco.
- **Cenários novos:** cada um tem caso na unidade e bloco de mutação no documento. Isso vale para a rede (nas achadas, sob o título e na abrangência), a dica do motivo por abrangência, o foco, o topo encolhido, a escrita em A/B, o `if (termo === '')`, os dois termos de `!comEscolha && escolas.hasNextPage`, `escolas.isError` e `escolhida !== undefined`.
- **Execução:** rodei `Funcoes.test.tsx` e `textos-das-funcoes.test.ts`: 47 de 47 verdes.

**Bloqueantes:**

1. **A correção 1 foi feita pela metade.** A busca desmente a premissa de que cada função é usada por um spec só, e há dois passos sem trava que quebram quando correm junto do caso que suspende.
   - **`e2e/roteiro-da-demonstracao.spec.ts:714`:** o roteiro clica em "Gerar resumo" e espera `[data-resumo-do-analista]` na linha 716. Isso usa a `resumo_e_alerta`, a mesma função que o caso do `chromebook` suspende em todas (`e2e/operacao-funcoes.spec.ts:41`). O passo não está em `comAFuncaoEmUso`. O roteiro roda nos dois projetos, e `fullyParallel` está ligado. Se esse passo cair durante "em todas: suspender anuncia…" ou "com a escola escolhida: três linhas…", o resumo não nasce e o roteiro fica vermelho. O wrapper que entrou no roteiro (linha 772) só protege a `sinais_para_o_professor`.
   - **`e2e/a3-a4-professor.spec.ts:60`:** `perguntarAoTutorPelaApi` faz o turno real do Tutor. O sinal `resposta_pronta` só é gravado se a `sinais_para_o_professor` não estiver suspensa (`apps/api/src/tutor/turno.command.ts:285`), e a linha 164 afirma "Pediu a resposta pronta na questão 1…". Essa é a função que o caso do `celular` suspende em todas. O passo também não está em `comAFuncaoEmUso`.
   - **Correção exigida:**
     - Envolver `roteiro-da-demonstracao.spec.ts:714-716` em `comAFuncaoEmUso('resumo_e_alerta', …)`, até o resumo estar à vista.
     - Envolver `a3-a4-professor.spec.ts:60` em `comAFuncaoEmUso('sinais_para_o_professor', …)`.
     - Corrigir o comentário de `e2e/operacao-funcoes.spec.ts:16-19` e a linha de divergência do `12_task.md` (linha 108), que dizem "um spec só".
     - Registrar a busca que prova que nenhum outro spec exercita essas duas funções. Hoje ela acha o roteiro, além do `analista.spec.ts`, para o resumo, e o `a3-a4-professor.spec.ts`, além do roteiro, para os sinais.

**Recomendações:**
- **`e2e/operacao-funcoes.spec.ts:79-81`:** com o caso vermelho, o `afterEach` retoma a função do projeto em todas sem pegar a trava. Desde que o `serial` saiu, um caso do mesmo projeto pode estar com ela suspensa legitimamente nessa hora. Um vermelho (o de "Cancelar", por exemplo) derruba o vizinho em cascata. Faça a retomada dentro de `comAFuncaoReservada`, ou só quando o caso vermelho for o que reservou a função.
- **Prazo estourado dentro de `comAFuncaoReservada`:** o `finally` não roda, e a conexão do `comBanco` pode seguir aberta com a trava exclusiva até o worker morrer. Os passos com `comAFuncaoEmUso` dos outros specs ficariam esperando até o prazo deles. Vale um `lock_timeout` ou um `pg_try_advisory_lock` com espera limitada.
- **`12_task.md:72`:** cita o caso pelo nome antigo ("…não vê a escola escolhida pelo primeiro"). O nome atual é "outro operador na mesma aba não vê a escola nem a confirmação do primeiro, que sai pelo aviso de inatividade de dentro dela".
- **`12_task.md:108`:** diz que "os casos de um projeto correm em série", mas o `test.describe.configure({ mode: 'serial' })` foi removido. Quem serializa agora é a trava.

Não alterei nenhum arquivo.

## tenancy-guardian · 3ª rodada · APROVADO · 2026-12-18 01:28:30 · `tasks/prd-agentes/12_task.md`

VEREDITO: APROVADO

Tabelas verificadas: nenhuma tabela nova nem alterada entre as rodadas 2 e 3. Desde `aaf0076e` também não há mudança em `apps/api` nem em `packages/`. A tabela `suspensao_pela_turmma`, auditada na rodada 2, não foi tocada.

Queries verificadas:
- **Código de produção:** nenhuma query de repository mudou. A única mudança de produção é de tela, em `apps/web/src/operacao/pages/Funcoes.tsx`: a caixa da busca abre e fecha pelo foco e pelo Escape, o total passa a vir da última página lida e a abrangência passa direto para o anúncio. Nada disso envia `escolaId` novo no corpo nem na query string, e nada amplia leitura.
- **Escritas globais retiradas:** `e2e/support/painel.ts` e `e2e/support/operacao.ts` deixaram de gravar e retomar `suspensao_pela_turmma` com `escola_id is null`. A trava consultiva saiu junto. Agora nenhum spec grava estado que valha para todas as escolas do banco do e2e.
- **Escrita numa escola:** continua real e presa à escola do próprio caso (`retomarNaEscolaNoBanco(escola.id, …)` em `e2e/operacao-funcoes.spec.ts:437`).

Teste de isolamento: presente e efetivo.
- A rota "em todas" saiu do e2e e é simulada no navegador (`emTodasSoNaTela`, `e2e/operacao-funcoes.spec.ts:71`). A resposta simulada passa pelo contrato de `packages/shared`.
- A prova no servidor fica nos testes de integração, que não mudaram desde a rodada 2: `apps/api/test/operacao-funcoes-em-todas.int.test.ts` e `apps/api/test/operacao-funcoes.int.test.ts`.
- A simulação não tira cobertura de isolamento, porque o e2e nunca foi o teste que provava o escopo dessa rota.

Correções exigidas na rodada 2: nenhuma, então não havia o que conferir.

Bloqueantes: nenhum.

Recomendações:
- Em `e2e/operacao-funcoes.spec.ts:71`, a rota simulada responde 200 a qualquer POST de suspender ou retomar "em todas", sem conferir o corpo. Se a tela passar a mandar um campo a mais (por exemplo `escolaId`), o e2e não percebe. Vale afirmar, sobre o `corpos` já capturado, que o corpo enviado tem só o que o contrato prevê (o motivo).

## conformidade-reviewer · 3ª rodada · APROVADO · 2026-12-18 01:28:30 · `tasks/prd-agentes/12_task.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum nesta rodada. O diff desde a 2ª rodada não toca em `Nota`, em correção nem em seed de nota. Todos com autor humano? Sim, sem mudança desde a rodada aprovada.
Decisão autônoma sobre aluno: ausente
Aprovação registrada: ok. A suspensão e a retomada são atos humanos do operador e seguem auditados em cada escola. O diálogo continua dizendo que "o que está esperando o professor continua podendo ser aprovado ou rejeitado por ele" (`operacao-r3--dialogo-suspender-em-todas--computador.png`, `operacao-r3--dialogo-suspender-nesta-escola--celular.png`).
Supervisão do tutor: ok, sem mudança nesta rodada.
Autonomia declarada e visível: sim, sem mudança. O efeito da suspensão é o mesmo texto que a escola lê em Agentes, e o selo de "Pela coordenação" diz que a escola retoma a dela (`operacao-r3--escola-com-as-tres-suspensoes--computador.png`).
Bloqueantes: nenhum

**O que olhei nesta rodada** (diff `dcc3eeca..aaf0076e`; a árvore de trabalho confere com `aaf0076e` nos arquivos de código, e2e e docs):
- **`apps/web/src/operacao/pages/Funcoes.tsx`**: a caixa das achadas agora abre e fecha com o foco e fecha no Escape, e `CAIXA_DAS_ACHADAS` passou a `55vh`. O anúncio recebe a abrangência inteira, com a rede.
  - Nada disso toca em saída de IA, nota, aluno ou professor.
  - As telas continuam sem dado de aluno ou de professor, e a frase "A operação não vê dado de aluno nem de professor" aparece em todas as fotos.
- **`apps/web/src/operacao/textos-das-funcoes.ts`**: os anúncios numa escola passam a dizer a rede ("…na escola X, da rede Y."). O texto continua sem atribuir a suspensão a ninguém fora da Operação. Para a escola, o autor é "Turmma", sem apelido, como dizem os diálogos nas fotos.
- **`e2e/operacao-funcoes.spec.ts`** e **`e2e/support/operacao.ts`**: o e2e não grava mais a suspensão em todas. Esse caminho é interceptado com `emTodasSoNaTela` (`e2e/operacao-funcoes.spec.ts:71`), e a resposta passa pelo contrato de `packages/shared`.
  - Para a regra 70, a prova que importa é a da auditoria em cada escola, e ela continua na integração: `apps/api/test/operacao-funcoes-em-todas.int.test.ts:94-136` cobre a auditoria por escola e a global, o tudo ou nada e a falha injetada na auditoria. O que a regra exige continua com teste.
  - As duas buscas da parte A do diagnóstico (`.processo/ordens/diagnostico-12.md`) não acham nada. Os únicos acessos do e2e a `suspensao_pela_turmma` são escritas presas a uma escola. Assim, nenhuma suspensão global muda o Painel, o Hoje do professor ou o turno do Tutor de outros specs.
- **`docs/interface.md`**, **`techspec.md` §9 (d), (e) e (f)** e **`cenarios.md`**: estão de acordo com o código, sem nada que toque a regra 70.

**Fotos** (`.processo/vitrine/operacao-r3--*`): li as das funções com uma suspensa em todas, da escola com as três suspensões, dos diálogos de suspender em todas, retomar em todas e suspender nesta escola (celular), do anúncio, da busca com homônimas e da busca fechada pelo Tab.
- Nenhuma mostra nota, conceito ou sugestão de nota.
- Nenhuma tem conteúdo gerado por IA sem rótulo, nem dado de aluno ou de professor.
- O efeito da suspensão está em português comum.
- "Cancelar" está ao lado de confirmar, com o mesmo peso, e nada induz ao uso.

Recomendações:
- Na tela, a escrita em todas agora só é exercitada contra a rota interceptada. Fica registrado na validação que a ligação real da tela com o servidor nesse caminho depende da unidade e da integração. O efeito chega à escola pelo selo da Governança, coberto em `e2e/agentes.spec.ts` com suspensão numa escola só. Não bloqueia: a auditoria exigida pela regra 70 está provada no servidor.

## test-engineer · 3ª rodada · APROVADO · 2026-12-18 01:30:01 · `tasks/prd-agentes/12_task.md`

VEREDITO: APROVADO

Cenários exigidos:
- **Parte A, o e2e não grava estado global.**
  - Nenhum caso grava a suspensão em todas.
  - O "em todas" na tela passa por uma rota trocada que respeita o contrato de `packages/shared`.
  - O Cancelar não manda nenhum pedido de escrita.
  - Suspender e retomar em todas mandam o corpo certo e anunciam com o foco no lugar.
  - As três linhas com a escola escolhida aparecem com a suspensão "em todas" só na tela e as outras duas reais, na escola do caso.
  - As travas de `comAFuncaoEmUso` e afins saíram, e `analista.spec.ts`, `roteiro-da-demonstracao.spec.ts` e `support/painel.ts` voltaram ao HEAD.
- **Parte B, a caixa das achadas como popup.**
  - O Tab que sai da caixa a fecha.
  - O Tab do campo para a primeira achada mantém a caixa, e o Enter escolhe.
  - O Escape numa achada fecha a caixa, devolve o foco ao campo e guarda o termo.
  - O primeiro Escape no campo fecha sem apagar o termo; com a caixa fechada, ou sem termo, vale o Escape do navegador.
  - O foco que volta de fora reabre a caixa.
  - O "Ler mais", que se desliga ao ser acionado, não fecha a caixa.
  - No navegador de verdade, o elemento focado não fica coberto (os quatro pontos medidos com `elementFromPoint`).
- **Itens 4, 7 e 8 da rodada 2.**
  - O anúncio de uma ação numa escola diz também a rede.
  - O nome do caso "outro operador…" na tabela bate com o teste.
  - O total vem de `paginas.at(-1)?.total`, e as duas linhas novas entraram em `cenarios.md`.

Cobertos:
- **Os três comandos da prova da parte A, rodados por mim.**
  - O primeiro grep não acha nada.
  - O segundo grep acha só escritas e leituras com `escola_id = $1` ou `values ($1`, em `e2e/support/governanca.ts:343` e `:350` e em `e2e/support/operacao.ts:162`. Sobra um comentário em `e2e/support/governanca.ts:336`, que fala da suspensão "só nesta escola". O filtro do diagnóstico não o tira, mas ele não é escrita global.
  - O `git diff --stat HEAD` dos três arquivos sai vazio.
- **Nenhum spec chama a rota em todas sem trocar a resposta.** Procurei `operacao/funcoes` e "Suspender/Retomar em todas" em todo o `e2e/`. Os únicos usos estão em `e2e/operacao-funcoes.spec.ts`, e todos passam por `emTodasSoNaTela` ou pela rota que conta e aborta (`:216-222`).
- **A rota em todas tem prova real no servidor.** `apps/api/test/operacao-funcoes-em-todas.int.test.ts` cobre o efeito no pedido, a auditoria por escola, o tudo ou nada, a corrida (`:338`), o 429, o log e a resposta com no-store (`:531`). O e2e pode trocar a resposta na rota sem esconder a regra.
- **Mutações.** Cada cláusula nova de `Funcoes.tsx` tem o seu bloco:
  - `if (!aberta) return null`;
  - o `contains` de `deFora`;
  - `if (!deFora(evento)) return`;
  - o `disabled`;
  - a troca para `definirAberta(false)`;
  - o `tabIndex`;
  - as três condições de `aoTeclar`;
  - o `preventDefault`;
  - o `focus` do campo;
  - os dois lados do `onFocus`;
  - o `definirAberta(true)` do `onChange`;
  - o `total`.

  Também têm bloco o texto com a rede em `textos-das-funcoes.ts` e o anúncio com `alvo.abrangencia`. Os dois `instanceof` sem bloco têm a justificativa escrita, e ela confere: `contains(null)` já devolve `false`, e só os botões da caixa se desligam. O bloco que caiu (a linha da `abrangencia`) foi junto com o código apagado. Nenhuma mutação cita caso de e2e, e nenhuma depende de `suspensoesEmTodasNoBanco`.
- **Tabela da tarefa.** A linha nova da caixa das achadas cita os seis casos de unidade pelo nome, e o e2e por `caixaDasAchadasFechaComOFoco`. A linha "cancelar a confirmação" passou a dizer "nenhum pedido de escrita na rota".
- **Unidade.** Rodei `npx vitest run apps/web/src/operacao/pages/Funcoes.test.tsx apps/web/src/operacao/textos-das-funcoes.test.ts`: 53 de 53 passam.
- **Proibidos.** Não há `.skip`, teste comentado nem provedor de IA no diff. A rede falsa da unidade troca só a borda HTTP e não esconde a regra.

Bloqueantes: nenhum.

Recomendações:
1. `e2e/operacao-funcoes.spec.ts:242`: o `expect(escritas).toBe(0)` é lido logo depois de duas esperas na tela. Se um Cancelar ligado à confirmação disparasse o pedido com atraso, o contador ainda poderia estar em 0. A asserção é frágil só contra essa regressão, porque o caso verde não tem corrida. Para fechar a janela, esperar algo que só acontece depois do Cancelar (por exemplo `page.waitForTimeout` curto ou `expect.poll` com prazo) antes de ler `escritas`. A unidade `cancelar não manda nada` já cobre a regra.
2. `.processo/ordens/diagnostico-12.md`: o "esperado: nada" do segundo comando não vale ao pé da letra, porque o comentário de `e2e/support/governanca.ts:336` aparece. Vale corrigir o filtro, ou a expectativa no relatório, para quem repetir a prova não achar que ela falhou.
3. `apps/web/src/operacao/pages/Funcoes.test.tsx:91`: o caso do "Ler mais" simula com `fireEvent.focusOut` o que o Chromium faz. O comentário já diz isso, e o e2e `chromebook` prova no navegador real. Se a máquina da CI um dia rodar só a unidade, esse ramo fica provado só por simulação.

## revisor-geral · 3ª rodada · APROVADO · 2026-12-18 01:30:11 · `tasks/prd-agentes/12_task.md`

VEREDITO: APROVADO

Escopo: respeitado

Aderência à Tech Spec: ok. O diagnóstico do Arquiteto trocou a estratégia do e2e. Essa troca está registrada no item (d) da §9 da `techspec.md` e na 4ª linha de divergência do `12_task.md`. O item (e) antigo saiu. Entraram (e), a caixa das achadas como popup, e (f), a rede no anúncio. Os dois aparecem também no `12_task.md`, no `cenarios.md` §5 e no `docs/interface.md`.

Portão local: carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo).

Bloqueantes: nenhum.

O que conferi:
- **Parte A do diagnóstico, que substitui a minha correção da 2ª rodada.** As três buscas da prova dão o resultado esperado:
  - não sobra no `e2e/` nenhuma trava nem escrita com `escola_id` nulo;
  - a única linha que fala de `suspensao_pela_turmma` é um comentário em `e2e/support/governanca.ts:336`, arquivo que esta tarefa não altera;
  - `painel.ts`, `analista.spec.ts` e `roteiro-da-demonstracao.spec.ts` voltaram ao estado do `HEAD`, e o `a3-a4-professor.spec.ts` não foi tocado.
- **`emTodasSoNaTela`.** Valida a resposta pelo contrato de `packages/shared`. O caso "Cancelar" agora conta e aborta o pedido de escrita, o que prova mais do que contar linhas no banco. As escritas numa escola continuam reais e presas à escola do caso.
- **Parte B, a caixa das achadas.** Fecha quando o foco sai do bloco da busca. O Escape tem `preventDefault`, fecha, guarda o termo e devolve o foco ao campo. O foco que volta de fora reabre a caixa. O `tabIndex={-1}` segue o padrão de `CitationChip`. O caso do botão que se desliga ("Ler mais", "Tentar de novo") foi tratado e registrado em (e). As fotos `operacao-r3--busca-fechada-pelo-tab--computador.png` e `operacao-r3--busca-com-escola-escolhida--computador.png` mostram isso.
- **Itens 3, 4, 7 e 8 da ordem da 2ª rodada.** Todos foram aplicados:
  - 3: a caixa passou para `55vh`;
  - 4: o anúncio diz a rede, como mostra `operacao-r3--anuncio-da-suspensao--computador.png`;
  - 7: a tabela cita o caso pelo nome atual;
  - 8: `paginas.at(-1)?.total` no lugar do `reduce`, e a linha das escolas homônimas em `cenarios.md`.
- **Mutações.** Os blocos que apontavam para linhas apagadas saíram, e as novas cláusulas da caixa têm bloco.

Recomendações:
- A 5ª linha de divergência do `12_task.md`, a da caixa das achadas (linha 110), aponta para a linha "Operação · Funções, a busca" do `cenarios.md` §5. Já existe uma linha própria para isso, "Operação · Funções, a caixa das achadas". A referência deve apontar para ela.
- Depois de "Ler mais escolas", o foco fica no contêiner da caixa (`tabIndex={-1}`), e não num botão. Funciona, mas quem usa teclado não vê onde o foco está. A forma de mostrar isso é com o `frontend-reviewer`.

Arquivos relevantes:
- apps/web/src/operacao/pages/Funcoes.tsx
- e2e/operacao-funcoes.spec.ts
- tasks/prd-agentes/12_task.md
- tasks/prd-agentes/techspec.md

## frontend-reviewer · 3ª rodada · AJUSTES NECESSÁRIOS · 2026-12-18 01:30:16 · `tasks/prd-agentes/12_task.md`

VEREDITO: AJUSTES NECESSÁRIOS
Tela vista: sim (35 fotos, todas da escola cheia; o estado "nenhuma escola" não tem foto e foi conferido pelo código). Também rodei duas sondas na web de teste com a API simulada, sem gravar nada no banco.

Estados: ok (carregando e erro conferidos por código e e2e; vazio por código).

Acessibilidade: a correção da 2ª rodada foi feita. No computador, o Tab que passa de "Ler mais escolas" fecha a caixa e o foco cai em um elemento visível. "Ler mais" não a fecha, o Escape devolve o foco ao campo e Shift+Tab a reabre. Resta a recomendação 1.

Chromebook fraco: nenhuma leitura nova. A busca continua paginada em 25, e a lista tem só sete funções.

Celular: as fotos não mostram corte nem rolagem lateral. A correção do foco, porém, criou um defeito de toque (bloqueante abaixo).

Ação oficial protegida: sim. Os diálogos mostram função, abrangência, efeito e motivo, e o anúncio agora diz a rede.

**Bloqueantes:**

1. **No celular, o primeiro toque num botão de função se perde quando há um termo na busca** (`apps/web/src/operacao/pages/Funcoes.tsx:140` e `:162-166`).
   - **O que acontece:** abaixo de 768 px a caixa das achadas fica no fluxo da página, e não sobreposta. Ao tocar num botão abaixo dela, o campo perde o foco, a caixa sai do DOM, tudo sobe e o clique não chega ao botão.
   - **Medido a 360 × 800 com toque:**
     - Com achadas, o botão "Suspender em todas as escolas" foi de y=378 para y=-131 e o diálogo não abriu. No lugar do dedo ficaram os botões de outras funções.
     - Com "nenhuma escola achada", ele foi de 378 para 258 e o diálogo também não abriu.
     - Sem termo, o diálogo abre com um toque.
   - **Origem:** é regressão desta rodada. O mesmo vale para "Retomar", para "Ver todas as escolas" e para uma janela estreita no computador.
   - **Fotos:** em `/tmp/claude-1000/s/232007985041/scratchpad/frontend-reviewer-r3/`, `celular-termo-com-achadas-antes-do-toque.png` e `celular-termo-com-achadas-depois-do-toque.png`. A sonda é `sonda.mjs`, na mesma pasta.
   - **Correção exigida:**
     - Fechar a caixa só onde ela cobre algo, isto é, a partir de 768 px. O jeito mais simples é tirar o `if (!aberta) return null` e usar `className={aberta ? CAIXA_DAS_ACHADAS : `${CAIXA_DAS_ACHADAS} md:hidden`}`.
     - Os testes de unidade passam a conferir a classe, porque o jsdom não aplica o CSS. Os blocos de "Mutações" que citam essa linha mudam junto. No e2e do `chromebook`, `getByRole` já ignora o que está escondido.
     - Acrescentar no e2e um caso `celular`: com o termo digitado, um único toque em "Suspender nesta escola" abre o diálogo. Hoje `caixaDasAchadasFechaComOFoco` só roda no computador (`e2e/operacao-funcoes.spec.ts:355`), por isso o defeito passou.
     - Ajustar a frase em `docs/interface.md`, na `techspec.md` §9 (e) e no comentário de `Funcoes.tsx:78-82`: o fechamento vale a partir de 768 px.

**Recomendações:**

1. No Tab pela lista a 1366 × 768, alguns botões param sob o rodapé fixo "7 funções", com só a borda de cima à vista (`coberto-Escola-11.png`, na pasta das sondas). Não ficam totalmente escondidos, e o comportamento vem do `ScrollableList`, anterior a esta tarefa. Um `md:scroll-pb-12` na região de `apps/web/src/operacao/components/ScrollableList.tsx` resolve também para Escolas e Uso.

## revisor-geral · 4ª rodada · APROVADO · 2026-12-18 07:43:33 · `tasks/prd-agentes/12_task.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok
Portão local: carimbo válido (typecheck, lint, segredo, dependências, unidade, alvo)
Bloqueantes: nenhum

**O que esta rodada mudou.** Abaixo de 768 px, a caixa das achadas deixou de sair da tela quando "fecha". Agora fechar só acrescenta a classe `md:hidden` (`apps/web/src/operacao/pages/Funcoes.tsx:144`). A decisão está escrita nos três lugares exigidos: `techspec.md` §9 (e), `cenarios.md` §5 e a tabela de divergências do `12_task.md`, com o motivo "rodada 3".

**As provas.**
- A unidade de tela confere a classe que fecha a caixa. Confere também que ela não recebe `hidden`, ou seja, que segue no documento.
- O e2e `celular` ganhou `umToqueComOTermoAbreODialogo`. Ele desliga a ancoragem de rolagem e prova que um toque só, com o termo digitado, abre o diálogo de "Suspender nesta escola".
- O alvo da mutação `if (termo === '')` foi corrigido para um teste que existe e cobre esse ramo (`Funcoes.test.tsx:331`).

**As fotos confirmam o comportamento.**
- `.processo/vitrine/operacao-r4--busca-fechada-pelo-tab--computador.png`: a 1366 px a caixa some e a lista aparece no lugar.
- `.processo/vitrine/operacao-r4--busca-depois-do-tab--celular.png`: a 360 px as achadas ficam no fluxo e o foco está em "Ver todas as escolas".

Não há nada além do que a tarefa pede.

Recomendações:
- Abaixo de 768 px, o primeiro Escape no campo ainda chama `preventDefault` e marca a caixa como fechada, mas na tela nada muda. Quem usa teclado no celular aperta Escape e não vê efeito. Vale fazer o Escape seguir o comportamento do navegador quando a caixa não tem como fechar, ou registrar isso como aceito.
- No comentário de `ResultadoDaBusca` (`Funcoes.tsx:103`), a linha nova passa da largura das vizinhas. Quebrar a linha deixa a leitura igual à do resto do arquivo.
- No e2e, a folha de estilo injetada com `overflow-anchor: none !important` vale para a página inteira até o fim do caso. Se outro passo for incluído depois de `umToqueComOTermoAbreODialogo`, ele roda sem ancoragem. Vale anotar isso no helper, ou deixar a injeção como último passo do caso no celular.

## test-engineer · 4ª rodada · APROVADO · 2026-12-18 07:44:16 · `tasks/prd-agentes/12_task.md`

VEREDITO: APROVADO

Esta é a 4ª rodada. Auditei só o diff entre as rodadas 3 e 4 e o que ele afeta. Você não tinha exigido correção minha. A correção da rodada 3 veio do `frontend-reviewer`: no celular, o primeiro toque num botão de função se perdia quando havia um termo na busca.

O que mudou: a caixa das achadas não sai mais da página quando fecha. Fechar passou a ser só esconder a partir de 768 px (`md:hidden`, em `apps/web/src/operacao/pages/Funcoes.tsx:144`). Abaixo de 768 px ela continua no fluxo da página e não fecha.

Cenários exigidos:
- A partir de 768 px, o Tab que sai da busca fecha a caixa, e o Escape também fecha, guarda o termo e devolve o foco ao campo.
- O foco que volta de fora reabre a caixa, e o "Ler mais" acionado dentro dela não a fecha.
- Abaixo de 768 px, a caixa fechada continua na página e sem a classe `hidden`, para nada subir debaixo do dedo.
- No `celular`, com o termo digitado, um único toque em "Suspender nesta escola" abre o diálogo.
- Com escola escolhida e sem termo, a caixa não aparece: a mutação de `if (termo === '')` foi apontada para outro teste.

Cobertos:
- **Testes de unidade** em `apps/web/src/operacao/pages/Funcoes.test.tsx`. Rodei o arquivo e os 41 casos passam. Como o jsdom não aplica CSS, os casos agora conferem a classe da caixa: `fechada()` lê `md:hidden`, e o caso "o Tab que sai da caixa a fecha" afirma também que não há `hidden`. Se a caixa sumir da página, `fechada()` dá `undefined`, e tanto `toBe(true)` quanto `toBe(false)` falham. Ou seja, voltar ao `return null` antigo deixa a unidade vermelha.
- **Mutações:** a linha nova tem bloco nos dois sentidos, um tirando o `md:hidden` e outro acrescentando `hidden`. Os blocos que citavam o `if (!aberta) return null`, que não existe mais, foram reescritos. A mutação de `if (termo === '')` agora aponta para "escolhida a escola, o topo encolhe". Ela faz esse teste falhar: a caixa ficaria na página, mesmo escondida, e as afirmações de ausência de "Lidas " e de "Ler mais escolas" (linhas 338 e 339) ficariam vermelhas. O `mutacoes.ts --faltando` responde "Nenhuma linha nova de produção com condição fica sem bloco".
- **e2e** em `e2e/operacao-funcoes.spec.ts`. O novo `umToqueComOTermoAbreODialogo` roda no projeto `celular` e toca em "Conversa e ferramentas". Essa função tem "Suspender nesta escola", porque a suspensa no caso é "Adaptação". O teste confere o título do diálogo e o nome da escola e depois cancela, então não grava nada.
  - Ele desliga a ancoragem de rolagem (`overflow-anchor`), que no Chromium compensaria o deslocamento e esconderia o defeito.
  - O defeito que ele cobre foi medido a 360 × 800 com toque pelo `frontend-reviewer` na rodada 3: o diálogo não abria.
- **Documentos:** a linha da tabela de testes do documento da tarefa, a de `cenarios.md` §5, a de `techspec.md` §9 (e) e a de `docs/interface.md` dizem a mesma coisa e citam os testes pelo nome.
- **Foto:** `.processo/vitrine/operacao-r4--busca-depois-do-tab--celular.png` mostra que, a 360 px, depois do Tab as achadas continuam à vista.

Bloqueantes: nenhum.

Recomendações:
1. Não há registro de que `umToqueComOTermoAbreODialogo` tenha ficado vermelho com o código antigo. Hoje a prova de que ele pega o defeito vem só da medição do `frontend-reviewer` na rodada 3. A unidade já prova a cláusula, mas vale anotar nos achados uma rodada do e2e no código antigo.
2. A unidade confere a falta de `hidden` só pelo nome da classe. Algo como `max-md:hidden` passaria pela unidade, e só o e2e do `celular` pegaria. Aceitável, porque o e2e existe e roda no portão. Fica anotado para a retro.

## frontend-reviewer · 4ª rodada · APROVADO · 2026-12-18 07:46:58 · `tasks/prd-agentes/12_task.md`

VEREDITO: APROVADO
Tela vista: sim (36 fotos lidas; operador, sem variante de escola vazia; o vazio foi conferido pelo código, que não mudou nesta rodada)
Estados: ok. Carregando, erro, vazio e com dado continuam em `BuscaDaEscola` e na página, sem mudança neste diff.
Acessibilidade: ok. A partir de 768 px, o foco que sai da busca fecha a caixa e o focado não fica coberto. Voltar o foco reabre, e o Escape fecha e guarda o termo.
Chromebook fraco: ok. Nada novo de rede, peso ou lista neste diff, e nenhuma tela passa de 1366 × 768.
Celular: ok. O toque com termo digitado abre o diálogo de primeira, sem rolagem horizontal, e o alvo tem 44 px.
Ação oficial protegida: sim. Os diálogos mostram função, abrangência, efeito e motivo antes de confirmar.
Bloqueantes: nenhum.

**A correção exigida na 3ª rodada foi feita.**
- `apps/web/src/operacao/pages/Funcoes.tsx:144` esconde a caixa só com `md:hidden`, sem tirá-la da página.
- Os testes de unidade conferem a classe, e os blocos de mutação acompanham.
- O e2e ganhou `umToqueComOTermoAbreODialogo` no projeto `celular`.
- `docs/interface.md`, `techspec.md` §9 (e) e o comentário do componente dizem que o fechamento vale a partir de 768 px.

**Conferi com uma sonda própria** no `apps/web/dist` atual, que já traz a correção, com a API simulada e a ancoragem de rolagem desligada.
- **A 360 px (toque) e a 767 px:** com achadas ou com "nenhuma escola achada", um toque só em "Suspender" ou "Retomar" em todas as escolas abre o diálogo. O mesmo vale para os botões "nesta escola". O botão não se desloca.
- **"Ver todas as escolas":** nas duas larguras, um toque só volta para a lista geral.
- **A 768 e 1366 px:** a caixa fica sobre a lista, o Tab que sai dela a esconde e o foco que volta a reabre.

A sonda é `/tmp/claude-1000/s/232007985041/scratchpad/frontend-reviewer-r4/sonda.mjs`. Não rodei o e2e nem os testes de unidade, e não editei nada no repositório.

Recomendações:
1. **Seletor de aparência no cabeçalho:** a palavra "Sistema" passa da borda do botão marcado, a 1366 e a 360 px (por exemplo em `operacao-r4--funcoes-sem-suspensao--computador.png`). O componente é `apps/web/src/components/Aparencia.tsx`, que esta tarefa não alterou, por isso não bloqueia. Vale registrar para a retro.
2. **Escape em janela estreita:** abaixo de 768 px, o primeiro Escape não muda nada visível, e só o segundo apaga o termo (`Funcoes.tsx:170`). No telefone não há tecla Escape, então o efeito só aparece em janela estreita no computador.
