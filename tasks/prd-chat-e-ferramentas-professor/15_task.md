# Tarefa 15.0 — O cartão aberto em `/conversa` não se perde quando a conversa do pedido nasce

**Funcionalidade:** chat-e-ferramentas-professor · **Depende de:** 10.0
**Subagentes obrigatórios:** `privacy-guardian`, `conformidade-reviewer`, `frontend-reviewer`
**Porte:** pequeno

## Objetivo

Quando chega o `202` do pedido, a professora não perde de vista o cartão que está gerando nem o que digitou. E a linha do
que foi criado traz um aviso que vale em todo estado do artefato.

## Contexto necessário

- `techspec.md` §9 ("O `202` com o cartão aberto em `/conversa`"); `prd.md` RF2
- `cenarios.md` §3: "cartão aberto em Início", "cartão que já mandou gerar quando chega o `202`" e "linha do que o cartão gerou"
- Decisão do Joaquim de 23/12/2026 (`TODO.md`, "tarefa 14.0, fora dela"). Troca a 1ª linha de "Divergências" do `14_task.md`
- `.claude/rules/50`; `docs/interface.md` 1.1
- Código, em `apps/web/src/areas/professor/assistente/`:
  - `memoria-do-professor.ts`, `guardarNaConversa`: decide se o cartão passa, e grava `CONVERSA_NASCIDA` nos dois casos
  - `Conversa.tsx`, o `useLayoutEffect` que chama `aoNascer`: hoje troca o endereço sempre que há `nascida`
  - A perda do digitado: o cartão sai do lugar `CONVERSA_NOVA` num desenho, e a tela só lê o da conversa no seguinte; entre os dois ele desmonta

## Subtarefas

- [ ] 15.1 — O cartão que já mandou gerar segura o endereço: a linha com "Abrir a conversa do pedido"; fechado o cartão, a troca acontece
- [ ] 15.2 — O cartão que ainda não mandou gerar passa à conversa que nasce sem remontar, com o digitado
- [ ] 15.3 — O aviso da linha do artefato: "Feito pela IA: revise antes de usar com a turma."; `git grep "É um rascunho"` em `apps/`, `e2e/` e `docs/`, cada ocorrência trocada, e o docblock de `ArtefatoNaConversa.tsx`
- [ ] 15.4 — `docs/interface.md` 1.1: o parágrafo da geração do cartão ("ele fica onde nasceu"), o do endereço que muda no `202` e o do aviso
- [ ] 15.5 — Testes

## Arquivos previstos

|Arquivo|Novo ou alterado|
|---|---|
|`apps/web/src/areas/professor/assistente/memoria-do-professor.ts`|alterado|
|`apps/web/src/areas/professor/assistente/Conversa.tsx`|alterado|
|`apps/web/src/areas/professor/assistente/Conversa.test.tsx`|alterado|
|`apps/web/src/areas/professor/assistente/ArtefatoNaConversa.tsx`|alterado|
|`e2e/professor-conversa.spec.ts`|alterado|
|`e2e/professor-conversa-geracao.spec.ts`|alterado|
|`docs/interface.md`|alterado|

## Testes que provam a regra

|Cenário|Tipo|O que prova|O que distingue|Caso|
|---|---|---|---|---|
|`202` com o cartão gerando|e2e|o endereço segue `/conversa`, com o "Gerando…" à vista|a linha e o link aparecem||
|`202` com o resultado no cartão|unidade|não troca|etapa `concluida`||
|`202` com a geração em falha|unidade|não troca; "Tentar de novo" segue no cartão|etapa `falhou`||
|Foco no `202`|e2e|continua dentro do cartão|elemento ativo antes e depois||
|Link da linha|e2e|leva à conversa do pedido|id do `202`||
|Link da linha|e2e|44 px|altura medida||
|"Editar os campos"|unidade|a tela fica, com a linha|geração já esquecida, cartão aberto||
|Fechar o cartão|unidade|o endereço vira o da conversa, por `replace`|histórico sem entrada nova||
|Fechar o cartão|unidade|o foco vai à caixa|elemento ativo||
|`202` com ela em Início|unidade|"Voltar ao pedido" leva ao cartão, com a linha|o `202` chega fora de `/conversa`||
|Pedido novo; outro cartão|unidade|a linha some|um caso para cada||
|Digitado na Rubrica|unidade|o enunciado continua no campo depois da troca|cartão sem gerar||
|Digitado na Atividade|unidade|o tema continua no campo|valor diferente do inicial||
|Gerar depois de passar|unidade|sai com o `conversaId` novo|o mesmo cartão, sem remontar||
|Aviso do artefato|unidade|a frase nova, só com link|linha com id e sem id||
|1366×768|e2e|a página não rola|a linha e o cartão gerando||
|360 px|e2e|nada rola de lado|a linha e o cartão||
|Uma ação cheia; `VOCABULARIO_DE_NOTA`; axe|e2e|regras 50 e 70|com a linha à vista||
|Segunda pessoa|e2e|não vê a linha nem o cartão da primeira|`202` atrasado, já lido||

## Como testar

- Não trocar: `Conversa.test.tsx › o cartão que já mandou gerar em /conversa fica lá quando a conversa nasce: …`; o caso afirma a troca de hoje, e inverte.
- Digitado: `… › o cartão aberto em /conversa enquanto o pedido espera o 202 passa com ele à conversa que nasce`; digite **antes** de `presas.liberar`. O
  `[conversa]` do `useCallback` de `useGeracaoDaFerramenta`, sem mutação na 14.0 porque o cartão remontava, passa a ter: ponha o bloco.
- Fora de `/conversa`: `… › o 202 que chega depois de ela sair não muda o endereço, …`.
- Recomeço: `e2e/professor-conversa.spec.ts › a segunda professora, na mesma aba, …`, com `soltarEEsperarO202Lido`; o cartão manda gerar antes de sair.
- Medidas: `conferirATela`, no mesmo spec.
- Caminho provável da 15.2, lido e não executado: enquanto há `nascida` e o lugar `CONVERSA_NOVA` está sem cartão, a tela lê o cartão da `nascida`.
- `npx vitest run --project unidade apps/web/src/areas/professor/assistente/Conversa.test.tsx`; `node tools/ci/e2e.ts --manter-ambiente e2e/professor-conversa.spec.ts`.
- **Telas:** professora, `/professor/conversa` com a linha e o cartão "Gerando…"; `/professor/conversa/:id` com a linha do artefato.

## Autoconferência

As 13 perguntas do `task-template.md`, respondidas no plano.

## Fora do escopo desta tarefa

Ligar à conversa o que o cartão de `/conversa` gerou: continua sem `conversaId`. Limite de geração por professora (só acompanhar no piloto).

## Divergências resolvidas nesta tarefa

Por quem implementa.

## Mutações

Por quem implementa.

## Recomendações sem aplicar

Por quem implementa.
