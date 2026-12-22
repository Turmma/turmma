# Tarefa 5.0 — Cada conversa abre no próprio endereço, com o pedido e o cartão dela

**Funcionalidade:** chat-e-ferramentas-professor · **Depende de:** 12.0
**Subagentes obrigatórios:** `privacy-guardian`, `conformidade-reviewer`, `frontend-reviewer`
**Porte:** grande

## Objetivo

O pedido feito em Início abre `/professor/conversa/:id`, e a conversa reaberta traz as mensagens e propostas dela. O pedido no ar e o
cartão de uma nunca aparecem em outra.

## Contexto necessário

- `techspec.md` §9 ("A conversa", "Textos desmentidos"), §7c ("Erro que não diz se gravou"); `prd.md` RF1, RF2
- `cenarios.md` §3: as linhas "Conversa nova", "Início" e, de "Conversa", duas conversas (pedido e cartão), aba, carregando e não
  encontrada
- `.claude/rules/50`; `docs/interface.md` 1.1 e 11.5
- Código: `memoria-do-professor.ts`, `Conversa.tsx`, `Home.tsx`, `CaixaDoAssistente.tsx`, `api/tab-store.ts`,
  `api/ciclo-de-execucao.ts`
- **Da 2.0:** o `conversaId` do `202` guardado com a `chaveEnvio` e o lido do `GET /assistente/conversa` são provisórios (`techspec.md` §9, "Até a 5.0"): saem, trocados pelo endereço
- A geração (`CICLO_DA_FERRAMENTA`) e o `conversaId` no gerar são da 14.0. A API não muda aqui: corre ao lado da 3.0 e da 4.0

## Subtarefas

- [ ] 5.1 — `/conversa/:id` e `/conversa` (a que não nasceu), com a troca de endereço no `202`; sem pedido nem cartão, Início
- [ ] 5.2 — O ciclo do pedido e o cartão por conversa, em `createTabStore`
- [ ] 5.3 — A leitura pelo id e os estados; a aba sempre "Conversa com o Assistente", o `h1` à vista com o título
- [ ] 5.4 — "Voltar ao pedido" em Início; saem "Nenhuma conversa ainda" e "Abrir a conversa com o Assistente": `git grep` dos dois em `apps/`, `e2e/`, `docs/`, cada ocorrência trocada ou justificada
- [ ] 5.5 — `paths.ts:15,248`, `Home.tsx:100`, `routes.tsx:43`; `docs/interface.md:109-112`, `:1323`, `:2534` (o `h1` só para leitor de tela) e 1.1
- [ ] 5.6 — O passo 2 do roteiro da demonstração contra `e2e/roteiro-da-demonstracao.spec.ts`
- [ ] 5.7 — Testes

## Arquivos previstos

|Arquivo|Novo ou alterado|
|---|---|
|`apps/web/src/areas/professor/assistente/`|alterado|
|`apps/web/src/areas/professor/inicio/Home.tsx`|alterado|
|`apps/web/src/areas/professor/inicio/Home.test.tsx`|alterado|
|`apps/web/src/areas/professor/routes.tsx`|alterado|
|`apps/web/src/areas/titulo-das-telas.test.tsx`|alterado|
|`apps/web/src/api/chaves-do-professor.ts`|alterado|
|`apps/web/src/api/ciclo-de-execucao.ts`|alterado|
|`apps/web/src/paths.ts`|alterado|
|`e2e/support/assistente.ts`|alterado|
|`e2e/support/professor-flow.ts`|alterado|
|`e2e/professor-conversa.spec.ts`|alterado|
|`e2e/professor-ferramentas.spec.ts`|alterado|
|`e2e/professor-lugares.spec.ts`|alterado|
|`e2e/professor-sino.spec.ts`|alterado|
|`docs/interface.md`|alterado|
|`docs/roteiro-da-demonstracao.md`|alterado|

## Testes que provam a regra

|Cenário|Tipo|O que prova|O que distingue|Caso|
|---|---|---|---|---|
|Enviar em Início|e2e|§3 pedido no ar: "pensando" em `/conversa`|foco na caixa, 202 preso||
|Chega o 202|e2e|endereço vira `/conversa/:id`|`history.length` igual||
|202 depois de sair|e2e|não navega; o pedido passa à conversa nascida|"Voltar ao pedido" some||
|Segundo pedido antes do 202|unidade|o primeiro não toma o lugar|duas chaves, 202 invertidos||
|Falha antes do 202|unidade|"Tentar de novo", pedido à vista|mesma `chaveEnvio`||
|Falha depois do 202|unidade|"Tentar de novo" continua na conversa do `202`|chave nova, mesma `conversaId`; nenhuma conversa a mais||
|Pedido do Início recusado antes do `202` (da 2.0, `frontend-reviewer`)|unidade|há caminho de volta à conversa anterior, sem novo pedido nem recarga|a anterior escondida pelo pedido recusado||
|Pedido com a conversa carregando ou em erro (da 2.0, `revisor-geral` e `frontend-reviewer`)|unidade|a caixa não abre outra conversa em silêncio|`GET` preso; `GET` com erro||
|`CONVERSA_DE_ANO_ENCERRADO` (da 2.0, `frontend-reviewer`)|unidade|a frase "comece uma nova" vem com a ação de começar|envio em conversa de ano encerrado||
|Cartão aberto em Início|e2e|fica em `/conversa` e gera|corpo sem `conversaId`||
|`/conversa` sem nada|e2e|vai a Início, foco na caixa|recarregar; "Cancelar"||
|"Voltar ao pedido"|unidade|só com pedido ou cartão|sem os dois, nenhum link||
|Pedido e cartão em A, abre B|e2e|B livre|A guarda, ao voltar||
|Carregando; erro|unidade|os textos do §3|nova leitura traz a conversa||
|Não encontrada|e2e|alheia, apagada, inexistente: "Começar uma nova"|três telas iguais||
|Envio com `NAO_ENCONTRADO`|unidade|relê antes de trocar a tela|turma perdida: frase de hoje||
|Aba e `h1`|e2e|aba fixa; `h1` com o título|título com nome inventado||
|1366×768|e2e|a página não rola|conversa longa e cartão||
|360 px|e2e|nada rola de lado|título de 80 letras||
|Uma ação cheia; `VOCABULARIO_DE_NOTA`; axe|e2e|regras 50 e 70|em cada estado||
|Segunda pessoa|e2e|não vê o pedido nem o cartão|resposta atrasada, já lida||
|Mesma conversa de novo|e2e|nada duplica|A, Início, A||
|Troca de escola|e2e|conversa e cartão somem|202 de A chega em B||

## Como testar

- Fluxo e recomeço: `e2e/professor-conversa.spec.ts › o pedido aparece na hora, o Assistente pensa, …` e `› recomeço do pedido de rubrica: …`; afirme a
  ausência só depois de `data-202-lido`.
- Histórico: `e2e/professor-artefato.spec.ts › recomeço: o endereço com a aba abre nela, …`.
- Falhas: `Conversa.test.tsx › erro: a mensagem do catálogo, …`, com `memoryLocation`.
- Apoio: `mockAssistenteApi` ganha as rotas por id e a `conversaId` nos 202.
- Mudam: os casos de `professor-conversa`, `professor-ferramentas:560`, `professor-sino:252`, `Conversa.test.tsx`, `Home.test.tsx:146`; o
  `professor-lugares:70` passaria sem provar, porque `/conversa` leva a Início.
- Comando: `node tools/ci/e2e.ts --manter-ambiente e2e/professor-conversa.spec.ts`; rode também `a2-assistente` e `roteiro-da-demonstracao`.
- Diálogo aberto: não se aplica (10.0).
- **Telas:** professora, `/professor/nova-conversa`, "Enviar"; o atalho "Atividade"; `/professor/conversa/:id`.

## Autoconferência

As 13 perguntas do `task-template.md`, respondidas no plano.

## Fora do escopo desta tarefa

A geração por conversa e o artefato (14.0). Renomear, apagar e ano encerrado (10.0). A lista (6.0).

## Divergências resolvidas nesta tarefa

Por quem implementa.

## Mutações

Por quem implementa.

## Recomendações sem aplicar

Por quem implementa.
