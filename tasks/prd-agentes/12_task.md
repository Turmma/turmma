# Tarefa 12.0 — Operação, aba Funções: suspender e retomar, numa escola ou em todas

**Funcionalidade:** agentes · **Depende de:** 4.0
**Subagentes obrigatórios:** `conformidade-reviewer`, `frontend-reviewer`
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

- [ ] 12.1 — A rota, o item na casca e o título da aba
- [ ] 12.2 — A lista em todas e, com escola escolhida, as três linhas; cada botão só no que existe (retomar só o que a Turmma
  suspendeu); a da coordenação, só leitura
- [ ] 12.3 — Os diálogos de suspender e de retomar: a abrangência com o número de escolas, o efeito, o motivo por
  `NOME_DO_MOTIVO_DA_TURMMA`; anúncio, foco devolvido e 429 como no Orçamento
- [ ] 12.4 — Os quatro estados; no celular, cartões
- [ ] 12.5 — `docs/interface.md` (a Operação passa a ter três abas)
- [ ] 12.6 — Testes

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
| a aba Funções | e2e `chromebook` e `celular` | as 7 funções, estado em todas | uma suspensa em todas | |
| cancelar a confirmação | e2e | não suspende | contagem no banco antes e depois | |
| o motivo | e2e | da lista, em português | a chave não aparece | |
| confirmação em todas | e2e | função, efeito e número de escolas | duas ou mais escolas; número da API | |
| confirmação de retomar | e2e | diz o que volta | | |
| escola escolhida pela busca | e2e | três linhas por função | as três vigentes na mesma função | |
| botões com escola escolhida | e2e | só no que existe; nenhum na da coordenação | | |
| suspender e retomar | e2e | anúncio; foco no botão da função | | |
| 429 ao confirmar | unidade de tela | a mensagem no diálogo aberto | | |
| clique duplo em confirmar | e2e | uma suspensão só | pedidos contados na rota | |
| chaves de motivo e função | e2e | nenhuma na tela (§5/105) | busca no texto da página | |
| `/operacao/funcoes` sem sessão | e2e | vai à entrada, sem mostrar nada | | |
| item "Funções" na casca | unidade de tela | rota e título | | |
| estados da tela | unidade de tela e e2e | carregando, erro, com dado; busca vazia só lida | | |
| outro operador na mesma aba | e2e | não vê escola nem diálogo do primeiro | | |
| a mesma escola escolhida de novo | e2e | não prende a tela nem duplica a leitura | | |
| A e depois B, leitura de A segurada | e2e | a de A não aparece em B | ausência afirmada depois de A chegar | |
| `NAO_ENCONTRADO` com o diálogo aberto | e2e | fica nele; relê; não volta ao reabrir | | |
| 1366 × 768, escola escolhida | e2e | `paginaNaoRola` | três linhas em todas as funções | |
| 360 px | e2e `celular` | cartões; nada rola de lado; alvos de 44 px | | |
| axe nos estados | e2e | sem violação | | |
| não se aplicam | — | concorrência (servidor, 3.0 e 4.0); log | | |

## Como testar

- Diálogo: `e2e/operacao-escolas.spec.ts › W8: criar rede e escola só com Tab e Enter, com o foco preso no diálogo e devolvido a quem o
  abriu` e `› W10 na tela: … o 429 com a espera…`; `DialogoDoOrcamento.test.tsx`.
- Estados: `e2e/operacao-uso.spec.ts › W7: carregando, vazio com o link para Escolas, erro com "Tentar de novo" e com dado, com axe em
  todos`; recomeço: `e2e/operacao-escolas.spec.ts › recomeço: reabrir o diálogo sorteia outro id; sair e entrar outro operador na aba…`.
- Página que não rola: `› RF23: no Chromebook a página não rola e a lista rola por dentro…`.
- Peças: `entrarNaOperacao`, `criarOperadorComSegundoFator` (`e2e/support/operacao-screen.ts`, `operacao.ts`).
- Comando: `node tools/ci/e2e.ts --manter-ambiente e2e/operacao-funcoes.spec.ts`.
- Armadilha: a suspensão em todas fica no banco do e2e e alcança outros specs; retome-a no fim do caso.
- Telas: `operacao`, `/operacao/funcoes` (sem escola; com escola escolhida; diálogo de suspender em todas aberto).

## Autoconferência

As 13 perguntas do `task-template.md`, respondidas no plano.

## Fora do escopo desta tarefa

As rotas (3.0, 4.0). A coluna "Paradas no limite" do Uso (10.0).

## Divergências resolvidas nesta tarefa

Por quem implementa.

## Mutações

Por quem implementa.

## Recomendações sem aplicar

Por quem implementa.
