# Tarefa 18.0 — Em Turmas, com a lateral recolhida, o topo diz a escola ativa

**Funcionalidade:** chat-e-ferramentas-professor · **Depende de:** 16.0
**Subagentes obrigatórios:** `tenancy-guardian`, `frontend-reviewer`
**Porte:** pequeno

## Objetivo

Quem dá aula em duas escolas sabe em qual está sem abrir a lateral, na tela que se projeta.

## Contexto necessário

- `cenarios.md` §3, "Turmas, escola ativa" (18.0), e "Lista, em Turmas" (16.0); §1, a linha (18.0)
- `techspec.md` §9 ("A escola ativa em Turmas"); `prd.md` RF2
- `docs/interface.md` 11.1 ("Em Turmas com o trilho, o topo diz a escola ativa"), **já escrito** pelo Arquiteto: não o edite. O que sair diferente é divergência
- `.claude/rules/50`, item 13; `.claude/rules/10`; D87
- Decisão do Joaquim de 25/12/2026 (`TODO.md`, tarefa 16.0)
- `apps/web/src/components/CascaDaEscola.tsx`: `emTurmas`, `recolhidaAgora`, `faixa` e a âncora do sino, no `conteudo`
- `apps/web/src/components/SeletorDeEscola.tsx`: o caso de uma escola só, o modelo do texto ("Escola: " só para o leitor de tela)

## Subtarefas

- [ ] 18.1 — O nome da escola ativa na fileira do sino, em Turmas, com o trilho
- [ ] 18.2 — Testes

## Arquivos previstos

|Arquivo|Novo ou alterado|
|---|---|
|`apps/web/src/components/CascaDaEscola.tsx`|alterado|
|`apps/web/src/components/CascaDaEscola.test.tsx`|alterado|
|`e2e/troca-de-escola.spec.ts`|alterado|

## Testes que provam a regra

|Cenário|Tipo|O que prova|O que distingue|Caso|
|---|---|---|---|---|
|Lista e uma turma, com o trilho|unidade|o nome no `<main>`|a ativa é a segunda de `acessos`||
|Uma escola só|unidade|o nome aparece|`acessos` com um||
|Abrir a lateral ali|unidade|o nome sai do `<main>`|recolher o traz de volta||
|De 768 a 1023 px|unidade|o nome aparece|largura `media`||
|Abaixo de 768 px|unidade|uma vez só, na barra de topo|largura `estreita`||
|Fora de Turmas, recolhida por escolha|unidade|nenhum nome no `<main>`|escolha guardada "sim"||
|Coordenação numa turma dela, com o trilho|unidade|nenhum nome no `<main>`|largura `media`||
|Leitor de tela|unidade|"Escola: " antes do nome; não é botão nem link|||
|Abrir e recolher a lateral|unidade|a âncora do sino é o mesmo elemento|comparar o nó||
|Sem sino|unidade|a fileira vazia não ocupa lugar no `<main>`|papel sem sino||
|Trocar de A para B|e2e|em Turmas, o nome de B, e o de A em lugar nenhum|o de A visto em Turmas antes||
|Outra pessoa, de outra escola, na mesma aba|unidade|o nome da escola dela|`/v1/eu` com outra escola; sem ele, nenhum nome||
|Nome comprido|e2e|uma linha, com reticências; a fileira na altura do sino; a página não rola|nome de 80 letras, 1366 × 768||

## Como testar

- Unidade: o `describe` "em Turmas a lateral do professor começa recolhida", em `CascaDaEscola.test.tsx`, já tem `abrirDoProfessor`, `UMA_TURMA` e `clicar`.
  `respostaEu` responde sempre a mesma escola e `acessos` vazio: dê a ela os dois. Outra pessoa: `… › a troca de pessoa como a aplicação faz, de A por ninguém…`.
- E2e: estenda o caso W3 de `troca-de-escola.spec.ts`, que já vai a Turmas nas duas escolas. No projeto `celular` o nome está na barra de topo.
- Nome comprido: responda o `/v1/eu` com `page.route`; a rolagem, com `paginaNaoRola` (`e2e/support/coordenacao.ts`).
- Armadilhas: `a âncora do sino › abaixo de 768 px…` exige que o pai da âncora seja o `<main>`: com uma fileira em volta, troque por `closest('main')`. O `<main>` tem
  `gap-6`: fileira vazia ali desce o conteúdo do aluno, que não tem sino.
- `npx vitest run --project unidade apps/web/src/components/CascaDaEscola.test.tsx`; `node tools/ci/e2e.ts --manter-ambiente e2e/troca-de-escola.spec.ts`; rode também
  `e2e/professor-sino.spec.ts`.
- **Telas:** professora: `/professor/turmas` e uma turma, a 1366, 800 e 360 px; a primeira também com "Abrir a lateral".

## Autoconferência

As 13 perguntas do `task-template.md`, no plano.

## Fora do escopo desta tarefa

A escola ativa fora de Turmas (`TODO.md`, para a validação). Trocar de escola sem abrir a lateral. A recusa por tamanho (17.0).

## Divergências resolvidas nesta tarefa

Por quem implementa.

## Mutações

Por quem implementa.

## Recomendações sem aplicar

Por quem implementa.
