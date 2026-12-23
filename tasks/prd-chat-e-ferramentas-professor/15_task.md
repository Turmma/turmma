# Tarefa 15.0 — O cartão aberto em `/conversa` não se perde quando a conversa do pedido nasce

**Funcionalidade:** chat-e-ferramentas-professor · **Depende de:** 10.0
**Subagentes obrigatórios:** `privacy-guardian`, `conformidade-reviewer`, `frontend-reviewer`
**Porte:** pequeno

## Objetivo

No `202` do pedido, a professora não perde o cartão que está gerando nem o que digitou, e o aviso do artefato vale em todo
estado. Entram o prazo dito ao apagar e a recusa por tamanho com outro texto na caixa.

## Contexto necessário

- `techspec.md` §9; `prd.md` RF2, RF7; `.claude/rules/50`; `docs/interface.md` 1.1
- `cenarios.md` §3, as linhas (15.0): trazem os textos exatos
- Decisões do Joaquim de 23/12/2026 (`TODO.md`, 14.0, 10.0, 7.0). A da 14.0 troca a 1ª linha de "Divergências" do `14_task.md`
- Código, em `apps/web/src/areas/professor/assistente/`:
  - `memoria-do-professor.ts`, `guardarNaConversa`: decide se o cartão passa
  - `Conversa.tsx`, o `useLayoutEffect` que chama `aoNascer`: hoje troca o endereço sempre
  - O digitado se perde porque o cartão sai de `CONVERSA_NOVA` num desenho e a tela lê o da conversa no seguinte: ele desmonta

## Subtarefas

- [ ] 15.1 — O cartão que já mandou gerar segura o endereço, com a linha e o link, até ela o fechar
- [ ] 15.2 — O cartão sem gerar passa à conversa que nasce sem remontar, com o digitado
- [ ] 15.3 — O aviso da linha do artefato; `git grep "É um rascunho"` em `apps/`, `e2e/` e `docs/`, e o docblock de `ArtefatoNaConversa.tsx`
- [ ] 15.4 — O diálogo de apagar: "nas próximas noites"; `git grep "na próxima noite"` nas mesmas pastas
- [ ] 15.5 — Recusa por tamanho com outro texto na caixa: ele fica, e a frase, constante junto de `FalhaDoPedido`, fala do pedido anterior
- [ ] 15.6 — `docs/interface.md` 1.1: geração do cartão, endereço no `202`, aviso, apagar e a recusa da 15.5 (o limite de 600 é da 9.0)
- [ ] 15.7 — Testes

## Arquivos previstos

|Arquivo|Novo ou alterado|
|---|---|
|`apps/web/src/areas/professor/assistente/memoria-do-professor.ts`|alterado|
|`apps/web/src/areas/professor/assistente/Conversa.tsx`|alterado|
|`apps/web/src/areas/professor/assistente/Conversa.test.tsx`|alterado|
|`apps/web/src/areas/professor/assistente/ArtefatoNaConversa.tsx`|alterado|
|`apps/web/src/areas/professor/assistente/CaixaDoAssistente.tsx`|alterado|
|`apps/web/src/areas/professor/assistente/GerirConversa.tsx`|alterado|
|`apps/web/src/areas/professor/comum/avisos.tsx`|alterado|
|`e2e/professor-conversa.spec.ts`|alterado|
|`e2e/professor-conversa-geracao.spec.ts`|alterado|
|`e2e/professor-conversa-gerir.spec.ts`|alterado|
|`docs/interface.md`|alterado|

## Testes que provam a regra

|Cenário|Tipo|O que prova|O que distingue|Caso|
|---|---|---|---|---|
|`202` com o cartão gerando|e2e|segue em `/conversa`, com "Gerando…"|a linha e o link||
|`202` com o resultado no cartão|unidade|não troca|etapa `concluida`||
|`202` com a geração em falha|unidade|não troca; "Tentar de novo" no cartão|etapa `falhou`||
|Foco no `202`|e2e|continua no cartão|elemento ativo||
|Link da linha|e2e|abre a conversa do pedido|id do `202`||
|Link da linha|e2e|44 px|altura||
|"Editar os campos"|unidade|a tela fica, com a linha|geração esquecida||
|Fechar o cartão|unidade|endereço da conversa, por `replace`|histórico||
|Fechar o cartão|unidade|foco na caixa|elemento ativo||
|`202` com ela em Início|unidade|"Voltar ao pedido": cartão e linha|fora de `/conversa`||
|Pedido novo; outro cartão|unidade|a linha some|um caso cada||
|Digitado na Rubrica|unidade|o enunciado continua|sem gerar||
|Digitado na Atividade|unidade|o tema continua|diferente do inicial||
|Gerar depois de passar|unidade|`conversaId` novo|sem remontar||
|Aviso do artefato|unidade|frase nova, só com link|com id e sem id||
|1366×768|e2e|a página não rola|linha e cartão gerando||
|360 px|e2e|nada rola de lado|linha e cartão||
|Uma ação cheia; `VOCABULARIO_DE_NOTA`; axe|e2e|regras 50 e 70|linha à vista||
|Segunda pessoa|e2e|sem linha nem cartão|`202` atrasado, já lido||
|Diálogo de apagar|unidade, e2e|"nas próximas noites"|texto inteiro||
|422 com outro texto na caixa|unidade|ele fica; frase do anterior|caixa vazia: o recusado volta, frase do RF7||
|O texto novo passa de 600|unidade|duas frases: conversa e caixa|antes e depois do 422||
|Enviar o texto novo|unidade|a frase do anterior sai|segundo envio aceito||
|Sair e voltar depois do 422|unidade|o recusado volta, com a frase do RF7|caixa vazia||

## Como testar

- Não trocar: `Conversa.test.tsx › o cartão que já mandou gerar em /conversa fica lá…`; o caso inverte.
- Digitado: `… › o cartão aberto em /conversa enquanto o pedido espera o 202 passa…`; digite **antes** de `presas.liberar`. Mutação
  nova: `[conversa]` no `useCallback` de `useGeracaoDaFerramenta`.
- Fora de `/conversa`: `… › o 202 que chega depois de ela sair…`.
- Recomeço: `e2e/professor-conversa.spec.ts › a segunda professora, na mesma aba, …`, com `soltarEEsperarO202Lido`; o cartão gera antes de sair. Medidas: `conferirATela`.
- Recusa: `Conversa.test.tsx › o que ela escreveu enquanto o pedido estava no ar…`; a frase esperada muda. Parta da correção
  `2026-12-23-recusa-por-tamanho-na-caixa`: o caso dela `a recusa que chega com a caixa já acima de 600…` passa a dois alertas. O recusado que
  já voltou e ela apagou não muda a frase.
- 15.2, caminho não executado: com `CONVERSA_NOVA` sem cartão, a tela lê o da `nascida`.
- `npx vitest run --project unidade apps/web/src/areas/professor/assistente/Conversa.test.tsx`; `node tools/ci/e2e.ts --manter-ambiente e2e/professor-conversa.spec.ts`.
- **Telas:** professora, `/professor/conversa` com a linha e "Gerando…", e com a frase do pedido anterior; `/professor/conversa/:id`: linha do artefato e diálogo de apagar.

## Autoconferência

As 13 perguntas do `task-template.md`, no plano.

## Fora do escopo desta tarefa

Ligar à conversa o que o cartão de `/conversa` gerou; limite de geração por professora.

## Divergências resolvidas nesta tarefa

Por quem implementa.

## Mutações

Por quem implementa.

## Recomendações sem aplicar

Por quem implementa.
