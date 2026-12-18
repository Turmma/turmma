# Tarefa 12.0 — Operação, aba Funções: suspender e retomar, numa escola ou em todas

**Funcionalidade:** agentes · **Depende de:** 4.0
**Subagentes obrigatórios:** `conformidade-reviewer`, `frontend-reviewer`, `tenancy-guardian`, `privacy-guardian`, `infra-guardian`
**Porte:** grande

## Objetivo

A casca da Operação ganha a aba Funções (`/operacao/funcoes`): as sete funções com o estado em todas as escolas; com uma escola
escolhida, três linhas por função (em todas, nesta escola, pela coordenação, só leitura). Suspender e retomar abrem confirmação
com a função, a abrangência (em todas, com quantas escolas), o efeito ou o que volta a funcionar, e o motivo da lista, em
português.

## Contexto necessário

- `techspec.md` §4 (as rotas da Operação, prontas na 3.0 e na 4.0), §9 ("Operação, aba Funções" e "Medidas")
- `prd.md` RF8, RF10, §4 (Operação Turmma), §6 (motivo de lista fechada)
- `cenarios.md` §5 (Operação · Funções; Motivos)
- `.claude/rules/50` (itens 2a, 5, 8, 11, 12), `70` (item 5)
- Revisão da spec, rodada 2: os estados de carregando, vazio e erro desta aba ficaram para esta tarefa
- Código: `apps/web/src/operacao/paths.ts`, `routes.tsx`, `components/CascaDaOperacao.tsx:17` (a navegação), `document-title.ts`;
  `apps/web/src/operacao/components/DialogoDoOrcamento.tsx` e `DialogoDaOperacao.tsx` (confirmação, anúncio, foco, 429);
  `apps/web/src/areas/coordenacao/governanca/Agentes.tsx` e `textos-da-governanca.ts` (`EFEITO_DA_SUSPENSAO`, o mesmo efeito);
  `apps/web/src/operacao/pages/Escolas.tsx` (a lista e a busca de escolas)

## Subtarefas

- [x] 12.1 — A rota, o item na casca e o título da aba
- [x] 12.2 — A lista em todas e, com escola escolhida, as três linhas; cada botão só no que existe (retomar só o que a Turmma
  suspendeu); a da coordenação, só leitura
- [x] 12.3 — Os diálogos de suspender e de retomar: a abrangência com o número de escolas, o efeito, o motivo por
  `NOME_DO_MOTIVO_DA_TURMMA`; anúncio, foco devolvido e 429 como no Orçamento
- [x] 12.4 — Os quatro estados; no celular, cartões
- [x] 12.5 — `docs/interface.md` (a Operação passa a ter três abas)
- [x] 12.6 — Testes

## Arquivos previstos

| Arquivo | Novo ou alterado |
|---|---|
| `apps/web/src/operacao/paths.ts` | alterado |
| `apps/web/src/operacao/routes.tsx` | alterado |
| `apps/web/src/operacao/document-title.ts` | alterado |
| `apps/web/src/operacao/components/CascaDaOperacao.tsx` | alterado |
| `apps/web/src/operacao/components/CascaDaOperacao.test.tsx` | alterado |
| `apps/web/src/operacao/api/funcoes.ts` | novo |
| `apps/web/src/operacao/pages/Funcoes.tsx` | novo |
| `apps/web/src/operacao/pages/Funcoes.test.tsx` | novo |
| `apps/web/src/operacao/components/DialogoDaFuncao.tsx` | novo |
| `e2e/operacao-funcoes.spec.ts` | novo |
| `e2e/support/operacao.ts` | alterado |
| `docs/interface.md` | alterado |

## Testes que provam a regra

| Cenário | Tipo | O que prova | O que distingue | Caso |
|---|---|---|---|---|
| a aba Funções | e2e `chromebook` e `celular` | as 7 funções, estado em todas | uma suspensa em todas | `e2e/operacao-funcoes.spec.ts` › em todas: as sete funções, cancelar não suspende, o motivo em português; unidade: `Funcoes.test.tsx` › carrega, e mostra as sete funções com o estado em todas; só a suspensa traz "Retomar" |
| cancelar a confirmação | e2e | não suspende | nenhum pedido de escrita na rota, com o motivo escolhido | `e2e/operacao-funcoes.spec.ts` › em todas: as sete funções, cancelar não suspende, o motivo em português (os pedidos de escrita contados e abortados na rota); unidade: `Funcoes.test.tsx` › cancelar não manda nada, e a lista segue como estava |
| o motivo | e2e | da lista, em português | a chave não aparece | `e2e/operacao-funcoes.spec.ts` › em todas: as sete funções, cancelar não suspende, o motivo em português; unidade: `Funcoes.test.tsx` › suspender em todas: diz a função, a abrangência com o número de escolas da API, o efeito e o motivo em português |
| confirmação em todas | e2e | função, efeito e número de escolas | duas ou mais escolas; número da API | `e2e/operacao-funcoes.spec.ts` › em todas: as sete funções, cancelar não suspende, o motivo em português (o número é o `total` da API); unidade: `Funcoes.test.tsx` › suspender em todas: diz a função… (37 escolas) e `textos-das-funcoes.test.ts` › a abrangência da confirmação |
| confirmação de retomar | e2e | diz o que volta | | `e2e/operacao-funcoes.spec.ts` › em todas: suspender anuncia e devolve o foco, e retomar diz o que volta; unidade: `Funcoes.test.tsx` › retomar diz o que volta a funcionar, não pede motivo… |
| escola escolhida pela busca | e2e | três linhas por função | as três vigentes na mesma função | `e2e/operacao-funcoes.spec.ts` › com a escola escolhida: três linhas por função, cada botão só no que existe, a da coordenação só leitura; sem rolagem a 1366 × 768 e a 360 px; unidade: `Funcoes.test.tsx` › as três vigentes na mesma função… e a busca (acha pelo nome, sem acento nem caixa; a que não está entre as lidas) |
| botões com escola escolhida | e2e | só no que existe; nenhum na da coordenação | | `e2e/operacao-funcoes.spec.ts` › com a escola escolhida: três linhas por função… (a mesma do cenário acima); unidade: `Funcoes.test.tsx` › as três vigentes na mesma função… |
| suspender e retomar | e2e | anúncio; foco no botão da função | | `e2e/operacao-funcoes.spec.ts` › em todas: suspender anuncia e devolve o foco, e retomar diz o que volta; unidade (o anúncio e a troca da linha): `Funcoes.test.tsx` › suspender manda o motivo…, a resposta troca só a linha da função em todas…, a retomada na escola com … ainda em vigor…, escolher a mesma escola de novo depois de suspender não apaga o anúncio |
| 429 ao confirmar | unidade de tela | a mensagem no diálogo aberto | | `Funcoes.test.tsx` › o 429 diz em quantos minutos tentar de novo dentro do diálogo aberto, e o mesmo botão tenta de novo |
| clique duplo em confirmar | e2e | uma suspensão só | pedidos contados na rota | `e2e/operacao-funcoes.spec.ts` › o clique duplo em confirmar manda um pedido só, e uma suspensão; unidade: `Funcoes.test.tsx` › o clique duplo em confirmar manda um pedido só |
| chaves de motivo e função | e2e | nenhuma na tela (§5/105) | busca no texto da página | `e2e/operacao-funcoes.spec.ts` › em todas: suspender anuncia e devolve o foco, e retomar diz o que volta (a busca no texto da página, com a função suspensa); unidade: `Funcoes.test.tsx` › a suspensa mostra desde quando, por quê (em português, sem a chave) e quem… |
| `/operacao/funcoes` sem sessão | e2e | vai à entrada, sem mostrar nada | | `e2e/operacao-funcoes.spec.ts` › sem sessão, o endereço das Funções leva à entrada da operação, sem ler nada |
| item "Funções" na casca | unidade de tela | rota e título | | `CascaDaOperacao.test.tsx` › o item Funções (agentes, 12.0) › o link leva a /operacao/funcoes… e › a navegação tem Escolas, Uso e Funções…; `Funcoes.test.tsx` › o título da aba do navegador é "Funções · Operação Turmma"; e2e `e2e/operacao.spec.ts` (a barra de cima nas três abas) |
| estados da tela | unidade de tela e e2e | carregando, erro, com dado; busca vazia só lida | | `Funcoes.test.tsx` › carrega, e mostra as sete funções…; o erro 503 fica dentro da tela…; o erro da lista de escolas fica dentro da tela…; o erro da leitura da escola fica dentro da tela…; sem nenhuma escola no sistema, o vazio convida…; a que não está entre as lidas diz isso…; `e2e/operacao-funcoes.spec.ts` › carregando, erro com "Tentar de novo" e com dado, com axe em cada um |
| outro operador na mesma aba | e2e | não vê escola nem diálogo do primeiro | | `e2e/operacao-funcoes.spec.ts` › outro operador na mesma aba não vê a escola nem a confirmação do primeiro, que sai pelo aviso de inatividade de dentro dela |
| a mesma escola escolhida de novo | e2e | não prende a tela nem duplica a leitura | | `e2e/operacao-funcoes.spec.ts` › A e depois B com a leitura de A segurada… (a mesma escola de novo não lê outra vez); unidade: `Funcoes.test.tsx` › escolher a mesma escola de novo não muda a tela nem lê as funções dela outra vez |
| A e depois B, leitura de A segurada | e2e | a de A não aparece em B | ausência afirmada depois de A chegar | `e2e/operacao-funcoes.spec.ts` › A e depois B com a leitura de A segurada: a de A chega e não aparece em B…; unidade: `Funcoes.test.tsx` › A e depois B, com a leitura de A segurada: a de A chega depois e não aparece em B |
| `NAO_ENCONTRADO` com o diálogo aberto | e2e | fica nele; relê; não volta ao reabrir | | `e2e/operacao-funcoes.spec.ts` › a suspensão que já saiu: o diálogo fica com o aviso, a lista é lida de novo e o botão de confirmar sai; reabrir traz um diálogo limpo; unidade: `Funcoes.test.tsx` › NAO_ENCONTRADO fica no diálogo com o texto da ação… e › a escola que já não existe… (o foco vai ao aviso da tela) |
| 1366 × 768, escola escolhida | e2e | `paginaNaoRola` | três linhas em todas as funções | `e2e/operacao-funcoes.spec.ts` › com a escola escolhida: três linhas por função… sem rolagem a 1366 × 768 e a 360 px |
| 360 px | e2e `celular` | cartões; nada rola de lado; alvos de 44 px | | `e2e/operacao-funcoes.spec.ts` (projeto `celular`) › com a escola escolhida: três linhas por função… sem rolagem a 1366 × 768 e a 360 px |
| axe nos estados | e2e | sem violação | | `e2e/operacao-funcoes.spec.ts` › carregando, erro com "Tentar de novo" e com dado, com axe em cada um; e › com a escola escolhida… (axe com a escola escolhida) |
| a caixa das achadas e o foco | e2e `chromebook` e `celular` e unidade de tela | no `celular`, com o termo digitado, um toque em "Suspender nesta escola" abre o diálogo; a partir de 768 px, o Tab que sai fecha e o focado não fica coberto; "Ler mais" não fecha; Escape fecha, guarda o termo e devolve o foco; o foco de volta reabre | os quatro pontos do focado com `elementFromPoint` | `e2e/operacao-funcoes.spec.ts` › com a escola escolhida: três linhas por função… (`caixaDasAchadasFechaComOFoco` e `umToqueComOTermoAbreODialogo`); unidade: `Funcoes.test.tsx` › o Tab do campo para a primeira achada mantém a caixa…, o Tab que sai da caixa a fecha, o Escape numa achada fecha…, o primeiro Escape no campo fecha sem apagar o termo…, fechada pelo Tab…, o "Ler mais" que se desliga… |
| não se aplicam | — | concorrência (servidor, 3.0 e 4.0); log | | |

## Como testar

- Diálogo: `e2e/operacao-escolas.spec.ts › W8: criar rede e escola só com Tab e Enter, com o foco preso no diálogo e devolvido a quem o
  abriu` e `› W10 na tela: … o 429 com a espera…`; `DialogoDoOrcamento.test.tsx`.
- Estados: `e2e/operacao-uso.spec.ts › W7: carregando, vazio com o link para Escolas, erro com "Tentar de novo" e com dado, com axe em
  todos`; recomeço: `e2e/operacao-escolas.spec.ts › recomeço: reabrir o diálogo sorteia outro id; sair e entrar outro operador na aba…`.
- Página que não rola: `› RF23: no Chromebook a página não rola e a lista rola por dentro…`.
- Peças: `entrarNaOperacao`, `criarOperadorComSegundoFator` (`e2e/support/operacao-screen.ts`, `operacao.ts`).
- Comando: `node tools/ci/e2e.ts --manter-ambiente e2e/operacao-funcoes.spec.ts`.
- Armadilha: a suspensão em todas vale para o banco inteiro do e2e e alcança outros specs; o e2e não a grava (`emTodasSoNaTela`).
- Telas: `operacao`, `/operacao/funcoes` (sem escola; com escola escolhida; diálogo de suspender em todas aberto).

## Autoconferência

As 13 perguntas do `task-template.md`, respondidas no plano.

## Fora do escopo desta tarefa

As rotas (3.0, 4.0). A coluna "Paradas no limite" do Uso (10.0).

## Divergências resolvidas nesta tarefa

| Divergência | Motivo | Onde está na spec |
|---|---|---|
| A busca da escola é **no navegador**, sobre as páginas lidas, com "Ler mais escolas" e "Lidas N de M" (a Tech Spec diz "a lista de `GET /v1/operacao/escolas`, com busca por nome") | a lista é estrita (só `pagina` e `ordem`, 25 por página) e não filtra por nome; filtrar no servidor é rota nova, fora desta tarefa (as rotas são da 3.0 e da 4.0). O "N escolas" da confirmação de "em todas" é o `total` da primeira página, e o botão de "em todas" fica desligado até ele chegar | `techspec.md` §9, "Ao implementar a 12.0" (a); `cenarios.md` §5 (a linha "Operação · Funções, a busca") |
| Arquivos fora dos "Arquivos previstos": `operacao/textos-das-funcoes.ts` e o teste dele, `apps/web/src/efeito-da-suspensao.ts` (`textos-da-governanca.ts` o reexporta), `ConfirmDialog.tsx` e o teste dele, `DialogoDaOperacao.tsx`, `textos.ts` (o nome `textoDoErroDaOperacao`), `api/funcoes.test.ts`, `e2e/operacao.spec.ts`; `document-title.ts` **não** muda | `textoDaFalha` é nome de mapa de renomeação aplicado, e `tools/renomear/restos.test.ts` o recusa em arquivo novo (só libera os que o mapa classificou); a confirmação usa o `ConfirmDialog`, porque `perigo-cheio.test.ts` proíbe um botão cheio de perigo fora dele, e ele ganhou `rodape` para levar o aviso de inatividade; `chunk-names.test.ts` proíbe o chunk da operação de importar de `areas/coordenacao/`, e o efeito de suspender (o mesmo que a escola lê) foi para um módulo sem área; o caso da barra de cima de `operacao.spec.ts` percorria as duas abas; `useOperacaoPageTitle` já recebe o nome da aba | `techspec.md` §9, "Ao implementar a 12.0" (b); `cenarios.md`: não descreve (são arquivos de apoio, e nenhum cenário muda) |
| No "A e depois B" a leitura de A, segurada, é **abortada** pelo TanStack quando a tela deixa de a observar; o e2e espera o pedido de A terminar (chegando ou abortado) e só então afirma que A não aparece em B | a tabela pede "ausência afirmada depois de A chegar", e o navegador não deixa a resposta de A chegar; o isolamento está na chave da consulta (que leva o id da escola), e a unidade o prova com a rede falsa, em que a resposta de A chega depois | `techspec.md` §9, "Ao implementar a 12.0" (c); `cenarios.md` §5 (a linha "Operação · Funções") |
| No e2e nenhum caso grava a suspensão em todas: no servidor ela vale para todas as escolas do banco do e2e, que todos os specs usam em paralelo, e muda telas de outros specs (o aviso do Painel da coordenação, o selo do Hoje do professor, o sinal do turno do Tutor). Onde a tela precisa dela, a escrita e o `emTodas` da leitura são trocados na rota, com o contrato de `packages/shared` (`funcaoDaOperacaoResponseSchema`); a rota em todas está provada na integração (`operacao-funcoes-em-todas.int.test.ts`). A escrita numa escola é real, na escola do próprio caso. | a suspensão gravada de verdade criava dependentes em outros specs que nenhuma busca fechava (rodadas 1 e 2); `playwright.config.ts` roda com `fullyParallel` | `techspec.md` §9, "Ao implementar a 12.0" (d); `cenarios.md`: não descreve (é preparo do ambiente do e2e, e nenhum cenário muda) |
| A partir de 768 px a caixa das achadas fecha quando o foco sai dela e no Escape, e o "Ler mais" acionado nela não a fecha; abaixo disso ela não fecha | a caixa fica por cima da lista, e o foco do teclado andava coberto atrás dela (rodada 2); o botão que se desliga perde o foco sem destino no Chromium; no celular ela está no fluxo da página, e tirá-la perdia o primeiro toque num botão (rodada 3) | `techspec.md` §9, "Ao implementar a 12.0" (e); `cenarios.md` §5 (a linha "Operação · Funções, a caixa das achadas") |
| O anúncio de uma ação numa escola diz também a rede | o nome da escola se repete entre redes | `techspec.md` §9, "Ao implementar a 12.0" (f); `cenarios.md` §5 (a linha "Operação · Funções, escolas de mesmo nome") |

## Mutações

Cada bloco é uma cláusula nova do diff, com o caso que fica vermelho sem ela; os blocos foram rodados um a um antes do portão
(trecho que sai, trecho que entra, teste que cai). As telas das duas abas não mudam de estrutura: a cláusula de layout
(`md:grid-cols-3`) está provada na unidade pela classe, e o espaço de verdade (`paginaNaoRola`, 360 px, 44 px, axe) é do e2e, que
roda no portão. Duas cláusulas têm leitura própria: no `confirmar` do `DialogoDaFuncao`, o `else if (isMotivoDaTurmma(motivo))` é a
segunda cerca atrás do botão desligado por `impedido` (a tela não alcança o ramo sem motivo), e por isso o bloco derruba o que o ramo
**manda** (o motivo escolhido, e não um fixo); a mesma cláusula, com o corpo do pedido, é provada pelo caso que escolhe `erro_recorrente`.

```mutacao
arquivo: apps/web/src/components/ui/overlays/ConfirmDialog.tsx
teste: apps/web/src/components/ui/overlays/ConfirmDialog.test.tsx › com `rodape`, o conteúdo fica dentro do diálogo
-<Dialog titulo={titulo} aoFechar={aoFechar} focoInicial={inicio} papel="alertdialog" descritoPor={idDaDescricao} {...(focoDeReserva === undefined ? {} : { focoDeReserva })} {...(rodape === undefined ? {} : { rodape })}>
+<Dialog titulo={titulo} aoFechar={aoFechar} focoInicial={inicio} papel="alertdialog" descritoPor={idDaDescricao} {...(focoDeReserva === undefined ? {} : { focoDeReserva })}>
```

```mutacao
arquivo: apps/web/src/operacao/api/funcoes.ts
teste: apps/web/src/operacao/api/funcoes.test.ts › é a rota das funções da escola
-export const caminhoDasFuncoesDaEscola = (escolaId: string): string => `${CAMINHO_DAS_ESCOLAS}/${encodeURIComponent(escolaId)}/funcoes`
+export const caminhoDasFuncoesDaEscola = (escolaId: string): string => `${CAMINHO_DAS_ESCOLAS}/${encodeURIComponent(escolaId)}/funcao`
```

```mutacao
arquivo: apps/web/src/operacao/api/funcoes.ts
teste: apps/web/src/operacao/api/funcoes.test.ts › é a rota das funções da escola
-export const caminhoDasFuncoesDaEscola = (escolaId: string): string => `${CAMINHO_DAS_ESCOLAS}/${encodeURIComponent(escolaId)}/funcoes`
+export const caminhoDasFuncoesDaEscola = (escolaId: string): string => `${CAMINHO_DAS_ESCOLAS}/${escolaId}/funcoes`
```

```mutacao
arquivo: apps/web/src/operacao/api/funcoes.ts
teste: apps/web/src/operacao/api/funcoes.test.ts › há página seguinte enquanto
-return ultima.pagina * ESCOLAS_POR_PAGINA < ultima.total && ultima.pagina < MAXIMA_PAGINA_DO_PAINEL ? ultima.pagina + 1 : undefined
+return ultima.pagina < MAXIMA_PAGINA_DO_PAINEL ? ultima.pagina + 1 : undefined
```

```mutacao
arquivo: apps/web/src/operacao/api/funcoes.ts
teste: apps/web/src/operacao/api/funcoes.test.ts › não passa da página mais alta
-return ultima.pagina * ESCOLAS_POR_PAGINA < ultima.total && ultima.pagina < MAXIMA_PAGINA_DO_PAINEL ? ultima.pagina + 1 : undefined
+return ultima.pagina * ESCOLAS_POR_PAGINA < ultima.total ? ultima.pagina + 1 : undefined
```

```mutacao
arquivo: apps/web/src/operacao/api/funcoes.ts
teste: apps/web/src/operacao/pages/Funcoes.test.tsx › suspender manda o motivo
-`${alvo.tipo === 'todas' ? CAMINHO_DAS_FUNCOES : caminhoDasFuncoesDaEscola(alvo.id)}/${encodeURIComponent(chave)}/${acao}`
+`${alvo.tipo !== 'todas' ? CAMINHO_DAS_FUNCOES : caminhoDasFuncoesDaEscola(alvo.id)}/${encodeURIComponent(chave)}/${acao}`
```

```mutacao
arquivo: apps/web/src/operacao/api/funcoes.ts
teste: apps/web/src/operacao/pages/Funcoes.test.tsx › suspender manda o motivo
-if (alvo.tipo === 'todas') return { tipo: 'todas', funcao: await operadorAuthedRequest(caminho, lidoPeloContrato(funcaoDaOperacaoResponseSchema), { metodo: 'POST', corpo }) }
+if (alvo.tipo !== 'todas') return { tipo: 'todas', funcao: await operadorAuthedRequest(caminho, lidoPeloContrato(funcaoDaOperacaoResponseSchema), { metodo: 'POST', corpo }) }
```

```mutacao
arquivo: apps/web/src/operacao/api/funcoes.ts
teste: apps/web/src/operacao/api/funcoes.test.ts › a lista que não está em cache
-return atual === undefined ? undefined : { funcoes: atual.funcoes.map((funcao) => (funcao.chave === nova.chave ? nova : funcao)) }
+return false ? undefined : { funcoes: atual.funcoes.map((funcao) => (funcao.chave === nova.chave ? nova : funcao)) }
```

```mutacao
arquivo: apps/web/src/operacao/api/funcoes.ts
teste: apps/web/src/operacao/api/funcoes.test.ts › troca só a função da chave
-return atual === undefined ? undefined : { funcoes: atual.funcoes.map((funcao) => (funcao.chave === nova.chave ? nova : funcao)) }
+return atual === undefined ? undefined : { funcoes: atual.funcoes.map((funcao) => (funcao.chave !== nova.chave ? nova : funcao)) }
```

```mutacao
arquivo: apps/web/src/operacao/components/DialogoDaFuncao.tsx
teste: apps/web/src/operacao/pages/Funcoes.test.tsx › na escola: o pedido vai à rota da escola
-const alvoDaApi = (abrangencia: AbrangenciaDaFuncao): AlvoDaFuncao => (abrangencia.tipo === 'todas' ? { tipo: 'todas' } : { tipo: 'escola', id: abrangencia.id })
+const alvoDaApi = (abrangencia: AbrangenciaDaFuncao): AlvoDaFuncao => (abrangencia.tipo !== 'todas' ? { tipo: 'todas' } : { tipo: 'escola', id: abrangencia.id })
```

```mutacao
arquivo: apps/web/src/operacao/components/DialogoDaFuncao.tsx
teste: apps/web/src/operacao/pages/Funcoes.test.tsx › retomar diz o que volta
-pedido.acao === 'retomar'
+pedido.acao !== 'retomar'
 ? retomarFuncaoNaOperacao(alvoDaApi(alvo.abrangencia), alvo.funcao.chave)
```

```mutacao
arquivo: apps/web/src/operacao/components/DialogoDaFuncao.tsx
teste: apps/web/src/operacao/pages/Funcoes.test.tsx › NAO_ENCONTRADO fica no diálogo
-if (falhaDaFuncao(acao, erro).listaMudou) aoNaoEncontrar()
+if (!falhaDaFuncao(acao, erro).listaMudou) aoNaoEncontrar()
```

```mutacao
arquivo: apps/web/src/operacao/components/DialogoDaFuncao.tsx
teste: apps/web/src/operacao/pages/Funcoes.test.tsx › o 429 diz em quantos minutos
-const falha = mutacao.isError ? falhaDaFuncao(acao, mutacao.error) : undefined
+const falha = !mutacao.isError ? falhaDaFuncao(acao, mutacao.error) : undefined
```

```mutacao
arquivo: apps/web/src/operacao/components/DialogoDaFuncao.tsx
teste: apps/web/src/operacao/pages/Funcoes.test.tsx › retomar diz o que volta
-if (!suspender) enviar({ acao: 'retomar' })
+if (suspender) enviar({ acao: 'retomar' })
```

```mutacao
arquivo: apps/web/src/operacao/components/DialogoDaFuncao.tsx
teste: apps/web/src/operacao/pages/Funcoes.test.tsx › suspender manda o motivo
-else if (isMotivoDaTurmma(motivo)) enviar({ acao: 'suspender', motivo })
+else if (isMotivoDaTurmma(motivo)) enviar({ acao: 'suspender', motivo: 'incidente' })
```

```mutacao
arquivo: apps/web/src/operacao/components/DialogoDaFuncao.tsx
teste: apps/web/src/operacao/pages/Funcoes.test.tsx › suspender em todas: diz a função
-familia={suspender ? 'perigo' : 'oficial'}
+familia={suspender ? 'oficial' : 'perigo'}
```

```mutacao
arquivo: apps/web/src/operacao/components/DialogoDaFuncao.tsx
teste: apps/web/src/operacao/pages/Funcoes.test.tsx › cancelar não manda nada
-rotuloDeCancelar={listaAtualizada ? 'Fechar' : 'Cancelar'}
+rotuloDeCancelar={listaAtualizada ? 'Cancelar' : 'Fechar'}
```

```mutacao
arquivo: apps/web/src/operacao/components/DialogoDaFuncao.tsx
teste: apps/web/src/operacao/pages/Funcoes.test.tsx › NAO_ENCONTRADO fica no diálogo
-impedido={listaAtualizada || (suspender && !isMotivoDaTurmma(motivo))}
+impedido={(suspender && !isMotivoDaTurmma(motivo))}
```

```mutacao
arquivo: apps/web/src/operacao/components/DialogoDaFuncao.tsx
teste: apps/web/src/operacao/pages/Funcoes.test.tsx › suspender em todas: diz a função
-impedido={listaAtualizada || (suspender && !isMotivoDaTurmma(motivo))}
+impedido={listaAtualizada}
```

```mutacao
arquivo: apps/web/src/operacao/components/DialogoDaFuncao.tsx
teste: apps/web/src/operacao/pages/Funcoes.test.tsx › retomar diz o que volta
-impedido={listaAtualizada || (suspender && !isMotivoDaTurmma(motivo))}
+impedido={listaAtualizada || (!isMotivoDaTurmma(motivo))}
```

```mutacao
arquivo: apps/web/src/operacao/components/DialogoDaFuncao.tsx
teste: apps/web/src/operacao/pages/Funcoes.test.tsx › suspender em todas: diz a função
-impedido={listaAtualizada || (suspender && !isMotivoDaTurmma(motivo))}
+impedido={listaAtualizada || (suspender)}
```

```mutacao
arquivo: apps/web/src/operacao/components/DialogoDaFuncao.tsx
teste: apps/web/src/operacao/pages/Funcoes.test.tsx › o 429 diz em quantos minutos
-{...(falha === undefined ? {} : { falha: falha.texto })}
+{...({})}
```

```mutacao
arquivo: apps/web/src/operacao/components/DialogoDaFuncao.tsx
teste: apps/web/src/operacao/pages/Funcoes.test.tsx › a escola que já não existe
-{...(focoDeReserva === undefined ? {} : { focoDeReserva })}
```

```mutacao
arquivo: apps/web/src/operacao/components/DialogoDaFuncao.tsx
teste: apps/web/src/operacao/pages/Funcoes.test.tsx › retomar diz o que volta
-{suspender && <CampoDoMotivo motivo={motivo} aoMudar={definirMotivo} emTodas={alvo.abrangencia.tipo === 'todas'} />}
+{<CampoDoMotivo motivo={motivo} aoMudar={definirMotivo} emTodas={alvo.abrangencia.tipo === 'todas'} />}
```

```mutacao
arquivo: apps/web/src/operacao/components/DialogoDaFuncao.tsx
teste: apps/web/src/operacao/pages/Funcoes.test.tsx › suspender em todas: diz a função
-{suspender && <CampoDoMotivo motivo={motivo} aoMudar={definirMotivo} emTodas={alvo.abrangencia.tipo === 'todas'} />}
+{suspender && null}
```

```mutacao
arquivo: apps/web/src/operacao/components/DialogoDaFuncao.tsx
teste: apps/web/src/operacao/pages/Funcoes.test.tsx › duas escolas de mesmo nome se distinguem
-emTodas={alvo.abrangencia.tipo === 'todas'} />}
+emTodas={alvo.abrangencia.tipo !== 'todas'} />}
```

```mutacao
arquivo: apps/web/src/operacao/pages/Funcoes.tsx
teste: apps/web/src/operacao/pages/Funcoes.test.tsx › acha pelo nome, sem acento
-return texto.normalize('NFD').replaceAll(/\p{M}/gu, '').toLocaleLowerCase('pt-BR').trim()
+return texto.normalize('NFD').toLocaleLowerCase('pt-BR').trim()
```

```mutacao
arquivo: apps/web/src/operacao/pages/Funcoes.tsx
teste: apps/web/src/operacao/pages/Funcoes.test.tsx › a que não está entre as lidas
-{achadas.length === 0 ? TEXTO_DA_BUSCA_SEM_ACHADOS : textoDasEscolasAchadas(achadas.length, ESCOLAS_MOSTRADAS_NA_BUSCA)}
+{achadas.length !== 0 ? TEXTO_DA_BUSCA_SEM_ACHADOS : textoDasEscolasAchadas(achadas.length, ESCOLAS_MOSTRADAS_NA_BUSCA)}
```

```mutacao
arquivo: apps/web/src/operacao/pages/Funcoes.tsx
teste: apps/web/src/operacao/pages/Funcoes.test.tsx › a que não está entre as lidas
-{escolas.hasNextPage && (
+{false && (
```

```mutacao
arquivo: apps/web/src/operacao/pages/Funcoes.tsx
teste: apps/web/src/operacao/pages/Funcoes.test.tsx › a que não está entre as lidas
-{escolas.isFetchingNextPage ? 'Lendo…' : 'Ler mais escolas'}
+{false ? 'Lendo…' : 'Ler mais escolas'}
```

```mutacao
arquivo: apps/web/src/operacao/pages/Funcoes.tsx
teste: apps/web/src/operacao/pages/Funcoes.test.tsx › escolhida a escola, o topo encolhe
-if (termo === '') {
+if (false) {
```

```mutacao
arquivo: apps/web/src/operacao/pages/Funcoes.tsx
teste: apps/web/src/operacao/pages/Funcoes.test.tsx › acha pelo nome, sem acento
-if (termo === '') {
+if (true) {
```

```mutacao
arquivo: apps/web/src/operacao/pages/Funcoes.tsx
teste: apps/web/src/operacao/pages/Funcoes.test.tsx › escolhida a escola, o topo encolhe
-{!comEscolha && escolas.hasNextPage && leitura}
+{escolas.hasNextPage && leitura}
```

```mutacao
arquivo: apps/web/src/operacao/pages/Funcoes.tsx
teste: apps/web/src/operacao/pages/Funcoes.test.tsx › acha pelo nome, sem acento
-{!comEscolha && escolas.hasNextPage && leitura}
+{!comEscolha && leitura}
```

```mutacao
arquivo: apps/web/src/operacao/pages/Funcoes.tsx
teste: apps/web/src/operacao/pages/Funcoes.test.tsx › a que não está entre as lidas
-{!comEscolha && escolas.hasNextPage && leitura}
+{!comEscolha && escolas.hasNextPage && null}
```

```mutacao
arquivo: apps/web/src/operacao/pages/Funcoes.tsx
teste: apps/web/src/operacao/pages/Funcoes.test.tsx › o erro da lista de escolas fica dentro da tela
-const erro = escolas.isError && <ErroDaOperacao erro={escolas.error} aoTentarDeNovo={() => void escolas.refetch()} tentando={escolas.isFetching} />
+const erro = <ErroDaOperacao erro={escolas.error} aoTentarDeNovo={() => void escolas.refetch()} tentando={escolas.isFetching} />
```

```mutacao
arquivo: apps/web/src/operacao/pages/Funcoes.tsx
teste: apps/web/src/operacao/pages/Funcoes.test.tsx › a leitura de "Ler mais" que falha
-const erro = escolas.isError && <ErroDaOperacao erro={escolas.error} aoTentarDeNovo={() => void escolas.refetch()} tentando={escolas.isFetching} />
+const erro = escolas.isError && null
```

```mutacao
arquivo: apps/web/src/operacao/pages/Funcoes.tsx
teste: apps/web/src/operacao/pages/Funcoes.test.tsx › carrega, e mostra
-{escolhida !== undefined && <p className="text-sm break-words text-apoio">{textoDaRede(escolhida.rede)}</p>}
+{<p className="text-sm break-words text-apoio">{textoDaRede(escolhida.rede)}</p>}
```

```mutacao
arquivo: apps/web/src/operacao/pages/Funcoes.tsx
teste: apps/web/src/operacao/pages/Funcoes.test.tsx › duas escolas de mesmo nome se distinguem
-{escolhida !== undefined && <p className="text-sm break-words text-apoio">{textoDaRede(escolhida.rede)}</p>}
+{escolhida !== undefined && null}
```

```mutacao
arquivo: apps/web/src/operacao/pages/Funcoes.tsx
teste: apps/web/src/operacao/pages/Funcoes.test.tsx › "Ver todas as escolas" volta
-{escolhida !== undefined && (
+{true && (
```

```mutacao
arquivo: apps/web/src/operacao/pages/Funcoes.tsx
teste: apps/web/src/operacao/pages/Funcoes.test.tsx › "Ver todas as escolas" volta
-{escolhida !== undefined && (
+{false && (
```

```mutacao
arquivo: apps/web/src/operacao/pages/Funcoes.tsx
teste: apps/web/src/operacao/pages/Funcoes.test.tsx › carrega, e mostra
-if (escolas.isPending) return <LoadingState rotulo="Carregando as escolas…" />
+if (false) return <LoadingState rotulo="Carregando as escolas…" />
```

```mutacao
arquivo: apps/web/src/operacao/pages/Funcoes.tsx
teste: apps/web/src/operacao/pages/Funcoes.test.tsx › o erro da lista de escolas fica dentro da tela
-if (escolas.data === undefined) return <ErroDaOperacao erro={escolas.error} aoTentarDeNovo={() => void escolas.refetch()} tentando={escolas.isFetching} />
+if (false) return <ErroDaOperacao erro={escolas.error} aoTentarDeNovo={() => void escolas.refetch()} tentando={escolas.isFetching} />
```

```mutacao
arquivo: apps/web/src/operacao/pages/Funcoes.tsx
teste: apps/web/src/operacao/pages/Funcoes.test.tsx › sem nenhuma escola no sistema
-if (escolas.data.pages[0]?.total === 0) {
+if (false) {
```

```mutacao
arquivo: apps/web/src/operacao/pages/Funcoes.tsx
teste: apps/web/src/operacao/pages/Funcoes.test.tsx › carrega, e mostra
-if (suspensao === null) return <StatusBadge familia="ok">{semSuspensao}</StatusBadge>
+if (suspensao !== null) return <StatusBadge familia="ok">{semSuspensao}</StatusBadge>
```

```mutacao
arquivo: apps/web/src/operacao/pages/Funcoes.tsx
teste: apps/web/src/operacao/pages/Funcoes.test.tsx › as três vigentes na mesma função
-if (suspensao === null) return <StatusBadge familia="ok">{SEM_SUSPENSAO_DA_COORDENACAO}</StatusBadge>
+if (suspensao !== null) return <StatusBadge familia="ok">{SEM_SUSPENSAO_DA_COORDENACAO}</StatusBadge>
```

```mutacao
arquivo: apps/web/src/operacao/pages/Funcoes.tsx
teste: apps/web/src/operacao/pages/Funcoes.test.tsx › as três vigentes na mesma função
-<p className="text-sm break-words text-apoio">{suspensao.motivo === null ? 'Sem motivo registrado.' : `Motivo: ${NOME_DO_MOTIVO_DE_SUSPENSAO[suspensao.motivo]}.`}</p>
+<p className="text-sm break-words text-apoio">{suspensao.motivo !== null ? 'Sem motivo registrado.' : `Motivo: ${NOME_DO_MOTIVO_DE_SUSPENSAO[suspensao.motivo]}.`}</p>
```

```mutacao
arquivo: apps/web/src/operacao/pages/Funcoes.tsx
teste: apps/web/src/operacao/pages/Funcoes.test.tsx › as três vigentes na mesma função
-{acao !== undefined && (
+{(
```

```mutacao
arquivo: apps/web/src/operacao/pages/Funcoes.tsx
teste: apps/web/src/operacao/pages/Funcoes.test.tsx › as três vigentes na mesma função
-<ul className={`mt-3 grid min-w-0 gap-4 ${tresLinhas ? 'md:grid-cols-3' : ''}`}>{children}</ul>
+<ul className={`mt-3 grid min-w-0 gap-4 ${!tresLinhas ? 'md:grid-cols-3' : ''}`}>{children}</ul>
```

```mutacao
arquivo: apps/web/src/operacao/pages/Funcoes.tsx
teste: apps/web/src/operacao/pages/Funcoes.test.tsx › carrega, e mostra
-const tipo = suspensao === null ? 'suspender' : 'retomar'
+const tipo = suspensao !== null ? 'suspender' : 'retomar'
```

```mutacao
arquivo: apps/web/src/operacao/pages/Funcoes.tsx
teste: apps/web/src/operacao/pages/Funcoes.test.tsx › enquanto o número de escolas não chegou
-return escolas === undefined ? undefined : (tipo) => aoAcionar(tipo, { funcao, abrangencia: { tipo: 'todas', escolas }, linha: 'em-todas' })
+return false ? undefined : (tipo) => aoAcionar(tipo, { funcao, abrangencia: { tipo: 'todas', escolas }, linha: 'em-todas' })
```

```mutacao
arquivo: apps/web/src/operacao/pages/Funcoes.tsx
teste: apps/web/src/operacao/pages/Funcoes.test.tsx › carrega, e mostra
-if (funcoes.isPending) return <LoadingState rotulo="Carregando as funções…" />
+if (false) return <LoadingState rotulo="Carregando as funções…" />
```

```mutacao
arquivo: apps/web/src/operacao/pages/Funcoes.tsx
teste: apps/web/src/operacao/pages/Funcoes.test.tsx › o erro 503 fica dentro da tela
 if (funcoes.isPending) return <LoadingState rotulo="Carregando as funções…" />
-if (funcoes.isError) return <ErroDaOperacao erro={funcoes.error} aoTentarDeNovo={() => void funcoes.refetch()} tentando={funcoes.isFetching} />
+if (false) return <ErroDaOperacao erro={funcoes.error} aoTentarDeNovo={() => void funcoes.refetch()} tentando={funcoes.isFetching} />
```

```mutacao
arquivo: apps/web/src/operacao/pages/Funcoes.tsx
teste: apps/web/src/operacao/pages/Funcoes.test.tsx › A e depois B
-if (funcoes.isPending) return <LoadingState rotulo="Carregando as funções da escola…" />
+if (false) return <LoadingState rotulo="Carregando as funções da escola…" />
```

```mutacao
arquivo: apps/web/src/operacao/pages/Funcoes.tsx
teste: apps/web/src/operacao/pages/Funcoes.test.tsx › o erro da leitura da escola fica dentro da tela
 if (funcoes.isPending) return <LoadingState rotulo="Carregando as funções da escola…" />
-if (funcoes.isError) return <ErroDaOperacao erro={funcoes.error} aoTentarDeNovo={() => void funcoes.refetch()} tentando={funcoes.isFetching} />
+if (false) return <ErroDaOperacao erro={funcoes.error} aoTentarDeNovo={() => void funcoes.refetch()} tentando={funcoes.isFetching} />
```

```mutacao
arquivo: apps/web/src/operacao/pages/Funcoes.tsx
teste: apps/web/src/operacao/pages/Funcoes.test.tsx › carrega, e mostra
-const abertura = aberta?.alvo === undefined ? undefined : { tipo: aberta.tipo, numero: aberta.numero, alvo: aberta.alvo }
+const abertura = false ? undefined : { tipo: aberta.tipo, numero: aberta.numero, alvo: aberta.alvo }
```

```mutacao
arquivo: apps/web/src/operacao/pages/Funcoes.tsx
teste: apps/web/src/operacao/pages/Funcoes.test.tsx › escolher a mesma escola de novo depois de suspender
-if (escola.id === escolhida?.id) {
+if (false) {
```

```mutacao
arquivo: apps/web/src/operacao/pages/Funcoes.tsx
teste: apps/web/src/operacao/pages/Funcoes.test.tsx › a resposta troca só a linha da função em todas
-if (alterada.tipo === 'todas') cliente.setQueryData(funcoesDaOperacaoQueryOptions.queryKey, (atual) => trocarFuncaoNaLista(atual, alterada.funcao))
+if (alterada.tipo !== 'todas') cliente.setQueryData(funcoesDaOperacaoQueryOptions.queryKey, (atual) => trocarFuncaoNaLista(atual, alterada.funcao))
```

```mutacao
arquivo: apps/web/src/operacao/pages/Funcoes.tsx
teste: apps/web/src/operacao/pages/Funcoes.test.tsx › a resposta troca só a linha da função em todas
-if (alterada.tipo === 'todas') cliente.setQueryData(funcoesDaOperacaoQueryOptions.queryKey, (atual) => trocarFuncaoNaLista(atual, alterada.funcao))
+if (alterada.tipo === 'todas') undefined
```

```mutacao
arquivo: apps/web/src/operacao/pages/Funcoes.tsx
teste: apps/web/src/operacao/pages/Funcoes.test.tsx › a retomada na escola sem outra suspensão em vigor
-const livre = alterada.tipo === 'escola' && alterada.funcao.emTodas === null && alterada.funcao.naEscola === null && alterada.funcao.pelaCoordenacao === null
+const livre = alterada.tipo !== 'escola' && alterada.funcao.emTodas === null && alterada.funcao.naEscola === null && alterada.funcao.pelaCoordenacao === null
```

```mutacao
arquivo: apps/web/src/operacao/pages/Funcoes.tsx
teste: apps/web/src/operacao/pages/Funcoes.test.tsx › a retomada na escola com a de todas as escolas ainda em vigor
-const livre = alterada.tipo === 'escola' && alterada.funcao.emTodas === null && alterada.funcao.naEscola === null && alterada.funcao.pelaCoordenacao === null
+const livre = alterada.tipo === 'escola' && alterada.funcao.naEscola === null && alterada.funcao.pelaCoordenacao === null
```

```mutacao
arquivo: apps/web/src/operacao/pages/Funcoes.tsx
teste: apps/web/src/operacao/pages/Funcoes.test.tsx › a retomada na escola com a da escola ainda em vigor
-const livre = alterada.tipo === 'escola' && alterada.funcao.emTodas === null && alterada.funcao.naEscola === null && alterada.funcao.pelaCoordenacao === null
+const livre = alterada.tipo === 'escola' && alterada.funcao.emTodas === null && alterada.funcao.pelaCoordenacao === null
```

```mutacao
arquivo: apps/web/src/operacao/pages/Funcoes.tsx
teste: apps/web/src/operacao/pages/Funcoes.test.tsx › a retomada na escola com a da coordenação ainda em vigor
-const livre = alterada.tipo === 'escola' && alterada.funcao.emTodas === null && alterada.funcao.naEscola === null && alterada.funcao.pelaCoordenacao === null
+const livre = alterada.tipo === 'escola' && alterada.funcao.emTodas === null && alterada.funcao.naEscola === null
```

```mutacao
arquivo: apps/web/src/operacao/pages/Funcoes.tsx
teste: apps/web/src/operacao/pages/Funcoes.test.tsx › suspender manda o motivo
-definirAnuncio(tipo === 'suspender' ? anuncioDaSuspensao(nome, alvo.abrangencia) : anuncioDaRetomada(nome, alvo.abrangencia, livre))
+definirAnuncio(tipo !== 'suspender' ? anuncioDaSuspensao(nome, alvo.abrangencia) : anuncioDaRetomada(nome, alvo.abrangencia, livre))
```

```mutacao
arquivo: apps/web/src/operacao/pages/Funcoes.tsx
teste: apps/web/src/operacao/pages/Funcoes.test.tsx › "Ver todas as escolas" volta
-{escolhida === undefined ? 'Funções em todas as escolas' : `Funções na escola ${escolhida.nome}`}
+{escolhida !== undefined ? 'Funções em todas as escolas' : `Funções na escola ${escolhida.nome}`}
```

```mutacao
arquivo: apps/web/src/operacao/pages/Funcoes.tsx
teste: apps/web/src/operacao/pages/Funcoes.test.tsx › carrega, e mostra
-{escolhida === undefined ? <FuncoesEmTodas escolas={total} aoAcionar={dialogo.open} /> : <FuncoesDaEscola key={escolhida.id} escola={escolhida} escolas={total} aoAcionar={dialogo.open} />}
+{escolhida !== undefined ? <FuncoesEmTodas escolas={total} aoAcionar={dialogo.open} /> : <FuncoesDaEscola key={escolhida.id} escola={escolhida} escolas={total} aoAcionar={dialogo.open} />}
```

```mutacao
arquivo: apps/web/src/operacao/pages/Funcoes.tsx
teste: apps/web/src/operacao/pages/Funcoes.test.tsx › cancelar não manda nada
-{abertura !== undefined && (
+{true && (
```

```mutacao
arquivo: apps/web/src/operacao/textos-das-funcoes.ts
teste: apps/web/src/operacao/textos-das-funcoes.test.ts › diz uma escola no singular
-const achou = achadas === 1 ? '1 escola achada' : `${achadas.toLocaleString('pt-BR')} escolas achadas`
+const achou = achadas === 2 ? '1 escola achada' : `${achadas.toLocaleString('pt-BR')} escolas achadas`
```

```mutacao
arquivo: apps/web/src/operacao/textos-das-funcoes.ts
teste: apps/web/src/operacao/textos-das-funcoes.test.ts › diz uma escola no singular
-return achadas > mostradas ? `${achou}. Aparecem as ${String(mostradas)} primeiras: digite mais do nome.` : `${achou}.`
+return achadas < mostradas ? `${achou}. Aparecem as ${String(mostradas)} primeiras: digite mais do nome.` : `${achou}.`
```

```mutacao
arquivo: apps/web/src/operacao/textos-das-funcoes.ts
teste: apps/web/src/operacao/textos-das-funcoes.test.ts › em todas diz quantas escolas
-return abrangencia.tipo === 'todas' ? `Em todas as escolas (${formatQuantity(abrangencia.escolas, 'escola', 'escolas')})` : `Só na escola ${abrangencia.nome}, da rede ${abrangencia.rede}`
+return abrangencia.tipo !== 'todas' ? `Em todas as escolas (${formatQuantity(abrangencia.escolas, 'escola', 'escolas')})` : `Só na escola ${abrangencia.nome}, da rede ${abrangencia.rede}`
```

```mutacao
arquivo: apps/web/src/operacao/textos-das-funcoes.ts
teste: apps/web/src/operacao/textos-das-funcoes.test.ts › suspender em todas leva o efeito
-return emTodas ? `${EFEITO_DA_SUSPENSAO[chave]}${A_ESCOLA_CRIADA_DEPOIS}` : EFEITO_DA_SUSPENSAO[chave]
+return !emTodas ? `${EFEITO_DA_SUSPENSAO[chave]}${A_ESCOLA_CRIADA_DEPOIS}` : EFEITO_DA_SUSPENSAO[chave]
```

```mutacao
arquivo: apps/web/src/operacao/textos-das-funcoes.ts
teste: apps/web/src/operacao/textos-das-funcoes.test.ts › retomar diz o que volta
-if (abrangencia.tipo === 'todas') {
+if (abrangencia.tipo !== 'todas') {
```

```mutacao
arquivo: apps/web/src/operacao/textos-das-funcoes.ts
teste: apps/web/src/operacao/textos-das-funcoes.test.ts › o aviso da auditoria
 export function avisoDaSuspensao(emTodas: boolean): string {
-const onde = emTodas ? 'de cada escola' : 'da escola'
+const onde = !emTodas ? 'de cada escola' : 'da escola'
```

```mutacao
arquivo: apps/web/src/operacao/textos-das-funcoes.ts
teste: apps/web/src/operacao/textos-das-funcoes.test.ts › o aviso da auditoria
 export function avisoDaRetomada(emTodas: boolean): string {
-const onde = emTodas ? 'de cada escola' : 'da escola'
+const onde = !emTodas ? 'de cada escola' : 'da escola'
```

```mutacao
arquivo: apps/web/src/operacao/textos-das-funcoes.ts
teste: apps/web/src/operacao/textos-das-funcoes.test.ts › o resto
-if (erro instanceof ApiError && erro.codigo === ErrorCode.NAO_ENCONTRADO) return { texto: acao === 'retomar' ? TEXTO_DA_SUSPENSAO_QUE_JA_SAIU : TEXTO_DA_ESCOLA_QUE_NAO_EXISTE, listaMudou: true }
+if (erro.codigo === ErrorCode.NAO_ENCONTRADO) return { texto: acao === 'retomar' ? TEXTO_DA_SUSPENSAO_QUE_JA_SAIU : TEXTO_DA_ESCOLA_QUE_NAO_EXISTE, listaMudou: true }
```

```mutacao
arquivo: apps/web/src/operacao/textos-das-funcoes.ts
teste: apps/web/src/operacao/textos-das-funcoes.test.ts › o resto
-if (erro instanceof ApiError && erro.codigo === ErrorCode.NAO_ENCONTRADO) return { texto: acao === 'retomar' ? TEXTO_DA_SUSPENSAO_QUE_JA_SAIU : TEXTO_DA_ESCOLA_QUE_NAO_EXISTE, listaMudou: true }
+if (erro instanceof ApiError) return { texto: acao === 'retomar' ? TEXTO_DA_SUSPENSAO_QUE_JA_SAIU : TEXTO_DA_ESCOLA_QUE_NAO_EXISTE, listaMudou: true }
```

```mutacao
arquivo: apps/web/src/operacao/textos-das-funcoes.ts
teste: apps/web/src/operacao/textos-das-funcoes.test.ts › NAO_ENCONTRADO muda a lista
-if (erro instanceof ApiError && erro.codigo === ErrorCode.NAO_ENCONTRADO) return { texto: acao === 'retomar' ? TEXTO_DA_SUSPENSAO_QUE_JA_SAIU : TEXTO_DA_ESCOLA_QUE_NAO_EXISTE, listaMudou: true }
+if (erro instanceof ApiError && erro.codigo === ErrorCode.NAO_ENCONTRADO) return { texto: acao !== 'retomar' ? TEXTO_DA_SUSPENSAO_QUE_JA_SAIU : TEXTO_DA_ESCOLA_QUE_NAO_EXISTE, listaMudou: true }
```

```mutacao
arquivo: apps/web/src/operacao/textos-das-funcoes.ts
teste: apps/web/src/operacao/textos-das-funcoes.test.ts › suspender diz onde
-return abrangencia.tipo === 'todas' ? `A função "${nome}" está suspensa em todas as escolas.` : `A função "${nome}" está suspensa na escola ${abrangencia.nome}, da rede ${abrangencia.rede}.`
+return abrangencia.tipo !== 'todas' ? `A função "${nome}" está suspensa em todas as escolas.` : `A função "${nome}" está suspensa na escola ${abrangencia.nome}, da rede ${abrangencia.rede}.`
```

```mutacao
arquivo: apps/web/src/operacao/textos-das-funcoes.ts
teste: apps/web/src/operacao/textos-das-funcoes.test.ts › retomar em todas diz
-if (abrangencia.tipo === 'todas') return `A suspensão da função "${nome}" em todas as escolas foi retomada. Onde outra suspensão a segura, ela segue suspensa.`
+if (abrangencia.tipo !== 'todas') return `A suspensão da função "${nome}" em todas as escolas foi retomada. Onde outra suspensão a segura, ela segue suspensa.`
```

```mutacao
arquivo: apps/web/src/operacao/textos-das-funcoes.ts
teste: apps/web/src/operacao/textos-das-funcoes.test.ts › retomar numa escola só diz
-return livre ? `A função "${nome}" voltou a funcionar ${onde}.` : `A suspensão da Turmma na função "${nome}" foi retomada ${onde}, mas outra suspensão ainda a segura.`
+return !livre ? `A função "${nome}" voltou a funcionar ${onde}.` : `A suspensão da Turmma na função "${nome}" foi retomada ${onde}, mas outra suspensão ainda a segura.`
```

```mutacao
arquivo: apps/web/src/operacao/textos-das-funcoes.ts
teste: apps/web/src/operacao/textos-das-funcoes.test.ts › a confirmação de suspender
-if (acao === 'suspender') {
+if (acao !== 'suspender') {
```

```mutacao
arquivo: apps/web/src/operacao/pages/Funcoes.tsx
teste: apps/web/src/operacao/pages/Funcoes.test.tsx › a que não está entre as lidas
-{escolas.hasNextPage && (
-<Button variante="secundario" onClick={() => void escolas.fetchNextPage()} disabled={escolas.isFetchingNextPage}>
-{escolas.isFetchingNextPage ? 'Lendo…' : 'Ler mais escolas'}
-</Button>
-)}
+{escolas.hasNextPage && null}
```

```mutacao
arquivo: apps/web/src/operacao/pages/Funcoes.tsx
teste: apps/web/src/operacao/pages/Funcoes.test.tsx › as três vigentes na mesma função
-{acao !== undefined && (
-<Button variante="secundario" {...{ [ATRIBUTO_DA_ACAO]: `${funcao.chave}:${linha}` }} onClick={acao.aoAcionar} disabled={acao.desligada} className="mt-1">
-{acao.rotulo}
-<span className="sr-only"> da função {funcao.nome}</span>
-</Button>
-)}
+{acao !== undefined && null}
```

```mutacao
arquivo: apps/web/src/operacao/pages/Funcoes.tsx
teste: apps/web/src/operacao/pages/Funcoes.test.tsx › cancelar não manda nada
-{abertura !== undefined && (
-<DialogoDaFuncao
-key={abertura.numero}
-acao={abertura.tipo}
-alvo={abertura.alvo}
-aoFechar={dialogo.close}
-focoDeReserva={() => avisos.current?.focus()}
-aoConcluir={(alterada) => {
-concluir(alterada, abertura.tipo, abertura.alvo)
-dialogo.closeSeAinda(abertura)
-}}
-aoNaoEncontrar={() => void cliente.invalidateQueries({ queryKey: FUNCOES_QUERY_KEY })}
-/>
-)}
+{abertura !== undefined && null}
```

```mutacao
arquivo: apps/web/src/operacao/textos-das-funcoes.ts
teste: apps/web/src/operacao/textos-das-funcoes.test.ts › em todas diz que fica na auditoria de cada escola
-const onde = emTodas ? 'de cada escola afetada' : 'da escola'
+const onde = !emTodas ? 'de cada escola afetada' : 'da escola'
```

```mutacao
arquivo: apps/web/src/operacao/pages/Funcoes.tsx
teste: apps/web/src/operacao/pages/Funcoes.test.tsx › escolhida a escola, o topo encolhe
-{...(comEscolha ? {} : { dica: DICA_DA_BUSCA_DE_ESCOLA })}
+{...(false ? {} : { dica: DICA_DA_BUSCA_DE_ESCOLA })}
```

```mutacao
arquivo: apps/web/src/operacao/pages/Funcoes.tsx
teste: apps/web/src/operacao/pages/Funcoes.test.tsx › escolhida a escola, o topo encolhe
-{...(comEscolha ? {} : { dica: DICA_DA_BUSCA_DE_ESCOLA })}
+{...(true ? {} : { dica: DICA_DA_BUSCA_DE_ESCOLA })}
```

```mutacao
arquivo: apps/web/src/operacao/pages/Funcoes.tsx
teste: apps/web/src/operacao/pages/Funcoes.test.tsx › sem nenhuma escola no sistema
-acao={{ rotulo: TEXTO_SEM_ESCOLA_NAS_FUNCOES.link, aoAcionar: () => navegar(INICIO_DA_OPERACAO) }}
+
```

```mutacao
arquivo: apps/web/src/operacao/pages/Funcoes.tsx
teste: apps/web/src/operacao/pages/Funcoes.test.tsx › o foco vai ao título ao escolher
-titulo.current?.focus()
 return
+return
```

```mutacao
arquivo: apps/web/src/operacao/pages/Funcoes.tsx
teste: apps/web/src/operacao/pages/Funcoes.test.tsx › o foco vai ao título ao escolher
-focarDepois.current = () => titulo.current?.focus()
+
```

```mutacao
arquivo: apps/web/src/operacao/pages/Funcoes.tsx
teste: apps/web/src/operacao/pages/Funcoes.test.tsx › o foco vai ao título ao escolher
-focarDepois.current = () => campo.current?.focus()
+
```

```mutacao
arquivo: apps/web/src/operacao/pages/Funcoes.tsx
teste: apps/web/src/operacao/pages/Funcoes.test.tsx › o foco vai ao título ao escolher
-<h2 ref={titulo} tabIndex={-1}
+<h2 ref={titulo}
```

```mutacao
arquivo: apps/web/src/operacao/pages/Funcoes.tsx
teste: apps/web/src/operacao/pages/Funcoes.test.tsx › a escrita feita em A com o pedido no ar
-else cliente.setQueryData(funcoesDaEscolaQueryOptions(alterada.escolaId).queryKey, (atual) => trocarFuncaoNaLista(atual, alterada.funcao))
+else cliente.setQueriesData<never>({ queryKey: FUNCOES_QUERY_KEY }, (atual) => (atual === undefined ? atual : (trocarFuncaoNaLista(atual, alterada.funcao) as never)))
```

```mutacao
arquivo: apps/web/src/operacao/pages/Funcoes.tsx
teste: apps/web/src/operacao/pages/Funcoes.test.tsx › a que não está entre as lidas
-const total = paginas.at(-1)?.total ?? 0
+const total = 0
```

```mutacao
arquivo: apps/web/src/operacao/pages/Funcoes.tsx
teste: apps/web/src/operacao/pages/Funcoes.test.tsx › o Tab que sai da caixa a fecha
falha: expect(fechada()).toBe(true)
-<div ref={caixa} tabIndex={-1} className={aberta ? CAIXA_DAS_ACHADAS : `${CAIXA_DAS_ACHADAS} md:hidden`}>
+<div ref={caixa} tabIndex={-1} className={CAIXA_DAS_ACHADAS}>
```

```mutacao
arquivo: apps/web/src/operacao/pages/Funcoes.tsx
teste: apps/web/src/operacao/pages/Funcoes.test.tsx › o Tab que sai da caixa a fecha
falha: expect(caixaDasAchadas()?.classList.contains('hidden')).toBe(false)
-<div ref={caixa} tabIndex={-1} className={aberta ? CAIXA_DAS_ACHADAS : `${CAIXA_DAS_ACHADAS} md:hidden`}>
+<div ref={caixa} tabIndex={-1} className={aberta ? CAIXA_DAS_ACHADAS : `${CAIXA_DAS_ACHADAS} md:hidden hidden`}>
```

```mutacao
arquivo: apps/web/src/operacao/pages/Funcoes.tsx
teste: apps/web/src/operacao/pages/Funcoes.test.tsx › o Tab que sai da caixa a fecha
falha: expect(fechada()).toBe(true)
-return !(evento.relatedTarget instanceof Node) || !evento.currentTarget.contains(evento.relatedTarget)
+return !(evento.relatedTarget instanceof Node)
```

```mutacao
arquivo: apps/web/src/operacao/pages/Funcoes.tsx
teste: apps/web/src/operacao/pages/Funcoes.test.tsx › o Tab do campo para a primeira achada mantém a caixa
-if (!deFora(evento)) return
+if (false) return
```

```mutacao
arquivo: apps/web/src/operacao/pages/Funcoes.tsx
teste: apps/web/src/operacao/pages/Funcoes.test.tsx › o Tab que sai da caixa a fecha
falha: expect(fechada()).toBe(true)
-if (evento.target instanceof HTMLButtonElement && evento.target.disabled) caixa.current?.focus()
+if (evento.target instanceof HTMLButtonElement) caixa.current?.focus()
```

```mutacao
arquivo: apps/web/src/operacao/pages/Funcoes.tsx
teste: apps/web/src/operacao/pages/Funcoes.test.tsx › o "Ler mais" que se desliga ao ser acionado
-if (evento.target instanceof HTMLButtonElement && evento.target.disabled) caixa.current?.focus()
-else definirAberta(false)
+definirAberta(false)
```

```mutacao
arquivo: apps/web/src/operacao/pages/Funcoes.tsx
teste: apps/web/src/operacao/pages/Funcoes.test.tsx › o "Ler mais" que se desliga ao ser acionado
-<div ref={caixa} tabIndex={-1} className={aberta ? CAIXA_DAS_ACHADAS : `${CAIXA_DAS_ACHADAS} md:hidden`}>
+<div ref={caixa} className={aberta ? CAIXA_DAS_ACHADAS : `${CAIXA_DAS_ACHADAS} md:hidden`}>
```

```mutacao
arquivo: apps/web/src/operacao/pages/Funcoes.tsx
teste: apps/web/src/operacao/pages/Funcoes.test.tsx › o Tab do campo para a primeira achada mantém a caixa
-if (evento.key !== 'Escape' || !aberta || termo === '') return
+if (!aberta || termo === '') return
```

```mutacao
arquivo: apps/web/src/operacao/pages/Funcoes.tsx
teste: apps/web/src/operacao/pages/Funcoes.test.tsx › o primeiro Escape no campo fecha sem apagar o termo
falha: toBe(true)
-if (evento.key !== 'Escape' || !aberta || termo === '') return
+if (evento.key !== 'Escape' || termo === '') return
```

```mutacao
arquivo: apps/web/src/operacao/pages/Funcoes.tsx
teste: apps/web/src/operacao/pages/Funcoes.test.tsx › o primeiro Escape no campo fecha sem apagar o termo
falha: toBe(true)
-if (evento.key !== 'Escape' || !aberta || termo === '') return
+if (evento.key !== 'Escape' || !aberta) return
```

```mutacao
arquivo: apps/web/src/operacao/pages/Funcoes.tsx
teste: apps/web/src/operacao/pages/Funcoes.test.tsx › o primeiro Escape no campo fecha sem apagar o termo
-evento.preventDefault()
 definirAberta(false)
```

```mutacao
arquivo: apps/web/src/operacao/pages/Funcoes.tsx
teste: apps/web/src/operacao/pages/Funcoes.test.tsx › o Escape numa achada fecha
-definirAberta(false)
-campo.current?.focus()
+definirAberta(false)
```

```mutacao
arquivo: apps/web/src/operacao/pages/Funcoes.tsx
teste: apps/web/src/operacao/pages/Funcoes.test.tsx › o Escape numa achada fecha
falha: expect(fechada()).toBe(true)
-if (deFora(evento)) definirAberta(true)
+if (true) definirAberta(true)
```

```mutacao
arquivo: apps/web/src/operacao/pages/Funcoes.tsx
teste: apps/web/src/operacao/pages/Funcoes.test.tsx › fechada pelo Tab, o clique de volta no campo reabre
-if (deFora(evento)) definirAberta(true)
+if (false) definirAberta(true)
```

```mutacao
arquivo: apps/web/src/operacao/pages/Funcoes.tsx
teste: apps/web/src/operacao/pages/Funcoes.test.tsx › o Escape numa achada fecha
falha: expect(fechada()).toBe(false)
   definirTermo(evento.target.value)
-  definirAberta(true)
```

Sem bloco, na caixa das achadas: `!(evento.relatedTarget instanceof Node)` é o que dá tipo ao `contains` (sem ele `contains(null)` já
devolve `false`, e o comportamento é o mesmo); `evento.target instanceof HTMLButtonElement` é o que dá tipo ao `disabled` (só os
botões da caixa se desligam).

## Recomendações sem aplicar

Tabela da Mesa (`.processo/ordens/12_task-r4.md`), que reúne as das quatro rodadas. Três linhas com destino `TODO.md` não foram para lá, por já não valerem: a ordem das travas em `comATrava` (a trava saiu na rodada 3); o comentário em `FUNCAO_NA_ESCOLA` (nenhum caso grava a suspensão em todas, e o topo do spec o diz); e afirmar o corpo do POST interceptado (o caso já o afirma, por `corpos`).

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| conformidade-reviewer 1ª | Confirmar com o produto se "Sem motivo registrado." na linha da coordenação é lacuna da AIA (D60) | `TODO.md`: pergunta de produto, o revisor diz que não bloqueia |
| infra-guardian 1ª | Atualizar o "N escolas" da confirmação de "em todas" (invalidar a busca ao abrir, ou mostrar o número do servidor) | `TODO.md`: muda comportamento; a Tech Spec §9, "Ao implementar a 12.0" (a), declara o `total` da primeira página |
| revisor-geral 1ª | Uma fonte só para o total da confirmação e do "Lidas N de M" | `TODO.md`, junto com a linha acima: mesmo motivo |
| infra-guardian 1ª | Escola criada durante a suspensão em todas não recebe linha de auditoria (rota da 4.0) | `TODO.md`, para a retro: a rota é da 4.0, fora desta tarefa |
| privacy-guardian 1ª | A linha "em todas" leva o apelido do operador e nenhuma rotina a apaga | Já está em `TODO.md` e em `docs/lgpd.md`: a tarefa não a piora |
| frontend-reviewer 1ª | Releitura que falha depois de suspender troca a lista carregada pelo erro (`data === undefined`) | `TODO.md`: muda comportamento |
| frontend-reviewer 1ª | "Tentar de novo" depois de "Ler mais" falho relê as páginas em vez de pedir a seguinte | `TODO.md`: muda comportamento |
| frontend-reviewer 1ª | A busca só olha as páginas lidas; com muitas escolas pede filtro no servidor | `TODO.md`: rota nova, fora da tarefa (divergência declarada, Tech Spec §9 (a)) |
| frontend-reviewer 1ª | Botões das achadas em caixa alta, escola escolhida em caixa normal | Recusada: caixa alta é o rótulo de botão do sistema (`docs/interface.md`, `t-rotulo`) |
| frontend-reviewer 1ª | "Sistema" passa da caixa no seletor de aparência (`Aparencia.tsx`) | `TODO.md`, correção à parte: fora deste diff |
| revisor-geral 1ª | `textoDoErroDaOperacao` é um terceiro nome para a mesma função | `TODO.md`, para a retro: o nome está declarado na Tech Spec §9 (b) |
| revisor-geral 1ª | `NAO_ENCONTRADO` em escola que já não existe não atualiza a lista nem a escolhida | Recusada: o próprio revisor diz que é aceitável no recorte (em produção escola não se apaga) |
| tenancy-guardian, conformidade-reviewer, privacy-guardian 2ª | Guarda que proíba importar `e2e/support` fora de `e2e/` (as peças escrevem suspensão sem auditoria) | `TODO.md`: guarda nova em `tools/`, e os três aprovaram |
| conformidade-reviewer 2ª | Unificar a dica do motivo com o aviso logo acima | Recusada: o próprio revisor diz que não há erro, só redundância |
| infra-guardian 2ª | Comentar em `FUNCAO_NA_ESCOLA` que ela não pode ser suspensa em todas por outro spec | `TODO.md`: recomendação de quem aprovou, depois da primeira ordem |
| infra-guardian 2ª | Registrar a ordem das duas travas na doc de `comATrava` | `TODO.md`: idem |
| infra-guardian 2ª | Rever o `insert … select` de auditoria dentro do request quando houver muito mais escolas | `TODO.md`: rota da 4.0, fora desta tarefa |
| revisor-geral 2ª | Uma fonte só para o total da confirmação e do "Lidas N de M" | `TODO.md`, já na tabela da rodada 1: muda comportamento e a Tech Spec §9 (a) declara o `total` da primeira página |
| frontend-reviewer 2ª | "Sistema" passa da borda no seletor de aparência | `TODO.md`, já na tabela da rodada 1: fora deste diff |
| test-engineer 1ª | Avaliar se o modo `serial` ainda é necessário | Sem efeito: `e2e/operacao-funcoes.spec.ts` não tem mais modo `serial` |
| tenancy-guardian 3ª | Afirmar o corpo do POST interceptado de "em todas" | `TODO.md`: recomendação de quem aprovou, depois da primeira ordem |
| conformidade-reviewer 3ª | A escrita em todas pela tela só é exercitada contra a rota interceptada; fica registrado na validação | `TODO.md`, para a validação da spec |
| test-engineer 3ª | Esperar antes de ler `escritas` no caso do Cancelar | `TODO.md`: recomendação de quem aprovou; a unidade `cancelar não manda nada` já cobre a regra |
| test-engineer 3ª | Corrigir a expectativa do 2º grep do `diagnostico-12.md` | Recusada: é arquivo de trabalho fora do git, e a prova já foi conferida na rodada 3 |
| test-engineer 3ª | O ramo do "Ler mais" é simulado com `focusOut` na unidade | Recusada: não pede mudança, e o e2e `chromebook` prova no navegador |
| revisor-geral 3ª | A linha da divergência da caixa aponta a linha errada do `cenarios.md` | Aplicada na rodada 4 |
| revisor-geral 3ª | Depois de "Ler mais escolas" o foco fica no contêiner da caixa, sem marca visível | `TODO.md`: o `frontend-reviewer` não exigiu nas rodadas 3 e 4 |
| frontend-reviewer 3ª | `md:scroll-pb-12` em `operacao/components/ScrollableList.tsx` | `TODO.md`: anterior a esta tarefa e vale também para Escolas e Uso; o revisor aprovou na 4ª sem repetir |
| revisor-geral 4ª; frontend-reviewer 4ª | Abaixo de 768 px o 1º Escape não muda nada visível | `TODO.md`: muda comportamento; no telefone não há tecla Escape |
| revisor-geral 4ª | Linha longa no comentário de `ResultadoDaBusca` | `TODO.md`, na próxima tarefa que tocar `Funcoes.tsx`: mexer agora caduca o `revisor-geral` |
| revisor-geral 4ª | Anotar que `overflow-anchor: none` vale até o fim do caso no e2e | `TODO.md`: recomendação de quem aprovou; mexer no spec caduca `test-engineer` e `revisor-geral` |
| test-engineer 4ª | Registrar o e2e do toque vermelho no código antigo | Recusada: o pedido da rodada 4 do Implementador informa que ficou vermelho, e a cláusula tem bloco de mutação |
| test-engineer 4ª | A unidade confere a falta de `hidden` só pelo nome da classe | `TODO.md`, para a retro: o e2e `celular` cobre |
| frontend-reviewer 4ª | "Sistema" passa da borda no seletor de aparência (`Aparencia.tsx`) | `TODO.md`, já na tabela da rodada 1 |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-12-17 23:33:33 | 2026-12-17 23:34:05 | `tenancy-guardian` | 1 | APROVADO | a1c1d4169ab12da29 |
| 2026-12-17 23:33:20 | 2026-12-17 23:34:15 | `conformidade-reviewer` | 1 | APROVADO | a45cd3b380434739c |
| 2026-12-17 23:33:45 | 2026-12-17 23:34:17 | `infra-guardian` | 1 | APROVADO | a87cc8e0e24a5b267 |
| 2026-12-17 23:33:39 | 2026-12-17 23:34:25 | `privacy-guardian` | 1 | APROVADO | adad5755b82ba226f |
| 2026-12-17 23:33:26 | 2026-12-17 23:35:14 | `frontend-reviewer` | 1 | AJUSTES NECESSÁRIOS | ae3fd95d677d3fe3f |
| 2026-12-17 23:33:58 | 2026-12-17 23:35:22 | `revisor-geral` | 1 | REPROVADO | ab0bc442fad6d12ec |
| 2026-12-17 23:33:51 | 2026-12-17 23:37:02 | `test-engineer` | 1 | REPROVADO | af206b7962ce416de |
| 2026-12-18 00:35:24 | 2026-12-18 00:35:47 | `tenancy-guardian` | 2 | APROVADO | a79a143e31699da6b |
| 2026-12-18 00:35:06 | 2026-12-18 00:35:56 | `conformidade-reviewer` | 2 | APROVADO | a30290d0a6c2d5c2e |
| 2026-12-18 00:35:32 | 2026-12-18 00:36:17 | `privacy-guardian` | 2 | APROVADO | acea104613dd43af9 |
| 2026-12-18 00:35:40 | 2026-12-18 00:36:30 | `infra-guardian` | 2 | APROVADO | a9819baec6a819c12 |
| 2026-12-18 00:35:16 | 2026-12-18 00:37:07 | `frontend-reviewer` | 2 | AJUSTES NECESSÁRIOS | a071344f408dd44fa |
| 2026-12-18 00:35:59 | 2026-12-18 00:37:31 | `revisor-geral` | 2 | REPROVADO | a2a1d2befeb14b218 |
| 2026-12-18 00:35:50 | 2026-12-18 00:38:49 | `test-engineer` | 2 | REPROVADO | a79582f0463ac483f |
| 2026-12-18 01:28:02 | 2026-12-18 01:28:30 | `tenancy-guardian` | 3 | APROVADO | af495d50e3c1e3775 |
| 2026-12-18 01:27:44 | 2026-12-18 01:28:30 | `conformidade-reviewer` | 3 | APROVADO | a7d306fe0ae2f5786 |
| 2026-12-18 01:28:16 | 2026-12-18 01:28:43 | `infra-guardian` | 3 | APROVADO | a9bc71682d2fb7567 |
| 2026-12-18 01:28:10 | 2026-12-18 01:28:59 | `privacy-guardian` | 3 | APROVADO | ac1d112006fdabee5 |
| 2026-12-18 01:28:27 | 2026-12-18 01:30:01 | `test-engineer` | 3 | APROVADO | ae9e6104aacbb030a |
| 2026-12-18 01:28:38 | 2026-12-18 01:30:11 | `revisor-geral` | 3 | APROVADO | aacb98e30d9501d49 |
| 2026-12-18 01:27:55 | 2026-12-18 01:30:16 | `frontend-reviewer` | 3 | AJUSTES NECESSÁRIOS | acb76674341937313 |
| 2026-12-18 07:42:33 | 2026-12-18 07:42:44 | `tenancy-guardian` | 4 | APROVADO | adfe10e8f1f77a807 |
| 2026-12-18 07:42:29 | 2026-12-18 07:42:44 | `conformidade-reviewer` | 4 | APROVADO | a282cd32e3335408b |
| 2026-12-18 07:42:49 | 2026-12-18 07:43:00 | `infra-guardian` | 4 | APROVADO | a684a0d71ec1c276b |
| 2026-12-18 07:42:50 | 2026-12-18 07:43:03 | `privacy-guardian` | 4 | APROVADO | af194ecb56db2a11b |
| 2026-12-18 07:43:18 | 2026-12-18 07:43:33 | `revisor-geral` | 4 | APROVADO | a43e4d7fcf10ad4d3 |
| 2026-12-18 07:44:01 | 2026-12-18 07:44:16 | `test-engineer` | 4 | APROVADO | a145cf7d26178fd17 |
| 2026-12-18 07:42:41 | 2026-12-18 07:46:58 | `frontend-reviewer` | 4 | APROVADO | a2d00a3274b270217 |
