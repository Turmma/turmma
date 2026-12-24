# Tarefa 16.0 — A lateral começa recolhida em Turmas

**Funcionalidade:** chat-e-ferramentas-professor · **Depende de:** 6.0
**Subagentes obrigatórios:** `privacy-guardian`, `conformidade-reviewer`, `frontend-reviewer`
**Porte:** pequeno

## Objetivo

A turma não vê os títulos das conversas quando a professora projeta Turmas, e a introdução a avisa das outras telas.

## Contexto necessário

- `cenarios.md` §3, as duas linhas (16.0): "Lista, em Turmas" e "Introdução, passo 4", com o texto exato do aviso
- `techspec.md` §7 ("Tela projetada"), §9 ("A lateral em Turmas") e §13; `prd.md` RF2
- `.claude/rules/50`; `docs/interface.md` 11.1 ("Em Turmas, a lateral do professor começa recolhida"), **já escrito** pelo Arquiteto: não o edite, a 15.0
  corre ao lado e mexe nele. O que sair diferente é divergência
- Decisão do Joaquim de 23/12/2026 (`TODO.md`, tarefa 6.0)
- `apps/web/src/components/CascaDaEscola.tsx`: `recolhida`, `recolher` e `focarAposTrocar`. A casca não importa a área
  (`casca-sem-import.test.ts`); `isTelaDeFoco`, em `paths.ts`, é o modelo da função nova

## Subtarefas

- [ ] 16.1 — Em Turmas, a lateral começa recolhida, sem gravar a escolha, com o foco no lugar certo
- [ ] 16.2 — O aviso no passo 4 da introdução, e a promessa no docblock de `textos-da-introducao.ts`
- [ ] 16.3 — `docs/lgpd.md` §4, a linha do furo
- [ ] 16.4 — Testes

## Arquivos previstos

|Arquivo|Novo ou alterado|
|---|---|
|`apps/web/src/paths.ts`|alterado|
|`apps/web/src/paths.test.ts`|alterado|
|`apps/web/src/components/CascaDaEscola.tsx`|alterado|
|`apps/web/src/components/CascaDaEscola.test.tsx`|alterado|
|`apps/web/src/areas/professor/introducao/textos-da-introducao.ts`|alterado|
|`apps/web/src/areas/professor/introducao/textos-da-introducao.test.ts`|alterado|
|`e2e/professor-conversas.spec.ts`|alterado|
|`docs/lgpd.md`|alterado|

## Testes que provam a regra

|Cenário|Tipo|O que prova|O que distingue|Caso|
|---|---|---|---|---|
|Chegar a Turmas pela lateral|e2e|trilho, nenhum título|conversas semeadas, à vista antes||
|Endereço digitado; recarregar|e2e|nenhuma leitura da lista|escolha guardada: aberta||
|Endereços de Turmas|unidade|a lista e uma turma, só elas|`/professor/turmas-x`; `/coordenacao/…`||
|Abrir em Turmas|unidade|fica aberta da lista para uma turma|a âncora nas duas||
|Sair e voltar a Turmas|unidade|recolhida outra vez|aberta antes de sair||
|Escolha guardada|unidade|abrir e recolher ali não a mudam|guardada "sim" e ausente||
|Foco|e2e|no "Turmas" do trilho; na saída, no lugar da lateral|elemento ativo||
|768 a 1023, celular, outros papéis|unidade|nada muda|coordenação com a lateral aberta||
|Aviso do passo 4|unidade, e2e|a frase; cabe em 1366×768|a página não rola||

## Como testar

- `CascaDaEscola.test.tsx › a âncora das conversas só existe na lateral aberta do professor…` usa `ROUTES.turmas` com a lateral aberta: troque o endereço
  dele e ponha Turmas com zero. Confira os outros casos do arquivo que abrem `ROUTES.turmas` em `larga`.
- E2e em `professor-conversas.spec.ts` (`casca.spec.ts` está no teto de 800 linhas). Escolha guardada: copie o jeito de
  `casca.spec.ts › W12: a lateral recolhida fica guardada neste navegador…`.
- E2e que abre Turmas e procura na lateral o seletor de escola ou "Sua conta" pode cair: `git grep -l "professor/turmas" e2e`; comece por `areas` e
  `troca-de-escola`.
- Passo 4 a 1366 × 768: `professor-introducao.spec.ts` já mede; rode-o.
- `npx vitest run --project unidade apps/web/src/components/CascaDaEscola.test.tsx`; `node tools/ci/e2e.ts --manter-ambiente e2e/professor-conversas.spec.ts`.
- **Telas:** professora: `/professor/turmas` e uma turma, recolhida e com "Abrir a lateral"; `/professor/bem-vindo`, passo 4.

## Autoconferência

As 13 perguntas do `task-template.md`, no plano.

## Fora do escopo desta tarefa

Esconder os títulos fora de Turmas. A recusa por tamanho (17.0).

## Divergências resolvidas nesta tarefa

Por quem implementa.

## Mutações

Por quem implementa.

## Recomendações sem aplicar

Por quem implementa.
