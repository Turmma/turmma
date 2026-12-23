# Tarefa 14.0 — O que o professor gera fica na conversa em que ele pediu

**Funcionalidade:** chat-e-ferramentas-professor · **Depende de:** 4.0, 5.0
**Subagentes obrigatórios:** `privacy-guardian`, `conformidade-reviewer`, `frontend-reviewer`
**Porte:** grande

## Objetivo

O cartão gera na conversa dele, e a conversa reaberta mostra o que foi criado, com o link. A geração de uma conversa não aparece em outra nem na
página Ferramentas.

## Contexto necessário

- `techspec.md` §4 (o parágrafo do `artefato_gerado` e do `GET /assistente/conversa`), §9 ("A conversa"); `prd.md` RF2, §7
- `cenarios.md` §3: "duas conversas" (a geração), "cartão aberto em Início" e "artefato de turma sem vínculo"
- **Da 2.0:** o `conversaId?` da resposta do `GET /assistente/conversa` sai com a rota
- `.claude/rules/50`; `docs/interface.md` 1.1 e 1.2
- Código: `memoria-do-professor.ts` (o docblock de `CICLO_DA_FERRAMENTA` diz que cartão e Ferramentas "olham o mesmo lugar": deixa de
  valer), `ferramentas/`, `api/ciclo-de-execucao.ts:103` (gerar artefato não relê a conversa)

## Subtarefas

- [ ] 14.1 — A geração por conversa, em `createTabStore`; a página Ferramentas tem a dela
- [ ] 14.2 — O cartão manda o `conversaId`; o de Início gera sem ele. Levar ao `docs/runbook.md` a ordem de subida da `techspec.md` §7c (`worker-ia` novo antes da API e da web), porque é aqui que a web passa a enviar o `conversaId` (da 4.0)
- [ ] 14.3 — Gerar relê a conversa; `artefato_gerado` com o link para a folha em Criados, ou "Você não acompanha mais esta turma." Junto do link, dizer que o material é um rascunho para o professor revisar (`conformidade-reviewer`, 4.0)
- [ ] 14.4 — Sai `GET /assistente/conversa` (rota, contrato, testes); `git grep` do caminho em `apps/`, `packages/`, `e2e/`, `docs/`, cada ocorrência trocada ou justificada
- [ ] 14.5 — `docs/interface.md` 1.1 e 1.2
- [ ] 14.6 — Testes

## Arquivos previstos

|Arquivo|Novo ou alterado|
|---|---|
|`apps/web/src/areas/professor/assistente/`|alterado|
|`apps/web/src/areas/professor/ferramentas/`|alterado|
|`apps/web/src/api/ciclo-de-execucao.ts`|alterado|
|`packages/shared/src/assistente/conversa.ts`|alterado|
|`packages/shared/src/index.ts`|alterado|
|`packages/shared/src/permissao/matriz.ts`|alterado|
|`apps/api/src/assistente/`|alterado|
|`apps/api/src/atividade/discursiva/sentinela.int.test.ts`|alterado|
|`apps/api/test/volta-da-f6f.int.test.ts`|alterado|
|`e2e/support/assistente.ts`|alterado|
|`e2e/professor-conversa.spec.ts`|alterado|
|`e2e/professor-ferramentas.spec.ts`|alterado|
|`docs/interface.md`|alterado|
|`docs/mvp-contratos.md`|alterado|

## Testes que provam a regra

|Cenário|Tipo|O que prova|O que distingue|Caso|
|---|---|---|---|---|
|Cartão aberto em A|e2e|gera na conversa|corpo com o id de A||
|Mesma ferramenta em A e B|e2e|A "Gerando…", B formulário|dois ids||
|Página Ferramentas|unidade|geração só dela|outra em curso na conversa||
|`artefato_gerado`|unidade|link; sem id, "Você não acompanha mais esta turma."|os dois na mesma conversa||
|Gerar em A e reabrir|unidade|o artefato aparece|menos de 30 s||
|Sai `GET /assistente/conversa`|integração|404, fora da matriz|professora com conversa||
|1366×768|e2e|a página não rola|cartão com resultado e `artefato_gerado`||
|360 px|e2e|nada rola de lado|título comprido do artefato||
|Uma ação cheia; `VOCABULARIO_DE_NOTA`; axe|e2e|regras 50 e 70|com link e sem link||
|Segunda pessoa|e2e|não vê a geração da primeira|resposta atrasada, já lida||
|Mesma conversa de novo|unidade|a geração terminada não volta|A, B, A||
|Troca de escola|e2e|a geração some|202 de A chega em B||

## Como testar

- Geração e recomeço: `e2e/professor-ferramentas.spec.ts › recomeço: o cartão aberto pela conversa começa em branco na segunda pessoa, …`, com o 202 preso; afirme a
  ausência só depois de `data-202-lido`.
- Peças: `CartaoDeFerramenta.test.tsx`, `CartaoDaRubrica.test.tsx` e `Ferramenta.test.tsx`: revejam o reset de `CICLO_DA_FERRAMENTA`.
- Rota que sai: `assistente.int.test.ts` lê por ela em :50 e :225-280, `sentinela.int.test.ts:92` e `volta-da-f6f.int.test.ts:194` também; troque pela leitura por id.
- Diálogo aberto: não se aplica.
- Comando: `node tools/ci/e2e.ts --manter-ambiente e2e/professor-ferramentas.spec.ts`.
- **Telas:** professora, `/professor/conversa/:id` com o cartão "Gerando…" e com o artefato; `/professor/ferramentas`, "Atividade".

## Autoconferência

As 13 perguntas do `task-template.md`, respondidas no plano.

## Fora do escopo desta tarefa

A Adaptação levar `conversaId` (rota própria). Ano encerrado (10.0).

## Divergências resolvidas nesta tarefa

Por quem implementa.

## Mutações

Por quem implementa.

## Recomendações sem aplicar

Por quem implementa.
