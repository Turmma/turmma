# Tarefa 16.0 — A lateral começa recolhida em Turmas, e o pedido recusado por tamanho volta inteiro ou não volta

**Funcionalidade:** chat-e-ferramentas-professor · **Depende de:** 15.0
**Subagentes obrigatórios:** `privacy-guardian`, `conformidade-reviewer`, `frontend-reviewer`
**Porte:** grande

## Objetivo

A turma não vê os títulos das conversas quando a professora projeta Turmas. E o texto recusado por tamanho não se perde ao sair e
voltar, nem a frase dele volta sozinha.

## Contexto necessário

- `cenarios.md` §3, as linhas (16.0): trazem o comportamento e os textos exatos
- `techspec.md` §7 ("Tela projetada"), §9 (as duas linhas da 16.0) e §13; `prd.md` RF2, RF7
- `.claude/rules/50`; `docs/interface.md` 1.1, 11.1 e a aba Hoje
- Decisões do Joaquim de 23/12/2026 (`TODO.md`, 6.0 e 7.0)
- Código:
  - `CascaDaEscola.tsx`: `recolhida`, `recolher` e `focarAposTrocar`. A casca não importa a área (`casca-sem-import.test.ts`)
  - `CaixaDoAssistente.tsx`: `recusaTratada` e a marca `recusadoJaDevolvido`; `Conversa.tsx`: `semMotivo` e a falha do pedido; `Home.tsx`: "Voltar ao pedido"

## Subtarefas

- [ ] 16.1 — Em Turmas, a lateral começa recolhida, sem gravar a escolha, com o foco no lugar certo
- [ ] 16.2 — O aviso no passo 4 da introdução, e a promessa no docblock de `textos-da-introducao.ts`
- [ ] 16.3 — A marca passa a dizer "ela já mexeu", com nome novo; o texto e a frase voltam juntos, ou não voltam
- [ ] 16.4 — `/conversa` e "Voltar ao pedido" com a recusa já mexida
- [ ] 16.5 — `docs/lgpd.md` §4, a linha do furo; `docs/interface.md`: a lateral, a aba Hoje e a recusa
- [ ] 16.6 — Testes

## Arquivos previstos

|Arquivo|Novo ou alterado|
|---|---|
|`apps/web/src/paths.ts`|alterado|
|`apps/web/src/paths.test.ts`|alterado|
|`apps/web/src/components/CascaDaEscola.tsx`|alterado|
|`apps/web/src/components/CascaDaEscola.test.tsx`|alterado|
|`apps/web/src/areas/professor/introducao/textos-da-introducao.ts`|alterado|
|`apps/web/src/areas/professor/introducao/textos-da-introducao.test.ts`|alterado|
|`apps/web/src/areas/professor/assistente/CaixaDoAssistente.tsx`|alterado|
|`apps/web/src/areas/professor/assistente/memoria-do-professor.ts`|alterado|
|`apps/web/src/areas/professor/assistente/Conversa.tsx`|alterado|
|`apps/web/src/areas/professor/assistente/Conversa.test.tsx`|alterado|
|`apps/web/src/areas/professor/inicio/Home.tsx`|alterado|
|`apps/web/src/areas/professor/inicio/Home.test.tsx`|alterado|
|`e2e/professor-conversas.spec.ts`|alterado|
|`docs/lgpd.md`|alterado|
|`docs/interface.md`|alterado|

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
|Não mexido, duas voltas|unidade|texto e frase nas duas|segunda volta||
|Uma letra a mais, sair e voltar|unidade|nem texto nem frase|numa conversa com id||
|Passou de 600, encurtou, voltou|unidade|a frase antiga não volta|decisão (c)||
|Usado num cartão|unidade|não volta|sem mudar letra||
|Mexeu só no texto mais novo|unidade|o recusado volta|422 com outro texto||
|Primeira tecla em `/conversa`|unidade|a tela e a frase ficam|endereço igual||
|422 com ela no Início|unidade|o texto no Início e em `/conversa`|sem mexer||
|Mexido, `/conversa` de novo|unidade|vai a Início, sem "Voltar ao pedido"|cartão aberto: fica||
|Apagar; trocar de escola|unidade|a marca sai|marca gravada antes||

## Como testar

- Lateral: `CascaDaEscola.test.tsx › a âncora das conversas só existe na lateral aberta do professor…` usa `ROUTES.turmas` com a lateral aberta: troque o
  endereço dele e ponha Turmas com zero. `casca.spec.ts` está no teto de 800 linhas: o e2e vai em `professor-conversas.spec.ts`.
- E2e que abre Turmas e procura na lateral o seletor de escola ou "Sua conta": `git grep -l "professor/turmas" e2e`; comece por `areas` e `troca-de-escola`.
- Recusa: `Conversa.test.tsx › a recusa que chegou com ela fora da conversa devolve o texto…, uma vez` inverte no fim; em `montada de novo, a caixa não recebe outra
  vez…` a frase some. Início: `Home.test.tsx › "Voltar ao pedido" só com um pedido…`.
- Armadilha: a marca lida ao vivo tira a frase e a tela na primeira tecla; na conversa, leia-a ao montar.
- `npx vitest run --project unidade <arquivo>`; `node tools/ci/e2e.ts --manter-ambiente e2e/professor-conversas.spec.ts`.
- **Telas:** professora: `/professor/turmas` e uma turma, recolhida e aberta; `/professor/bem-vindo`, passo 4; `/professor/conversa` com o recusado de volta.

## Autoconferência

As 13 perguntas do `task-template.md`, no plano.

## Fora do escopo desta tarefa

Esconder os títulos fora de Turmas. Guardar o rascunho da caixa.

## Divergências resolvidas nesta tarefa

Por quem implementa.

## Mutações

Por quem implementa.

## Recomendações sem aplicar

Por quem implementa.
