# Tarefa 17.0 — O pedido recusado por tamanho volta com a frase, ou não volta nenhum dos dois

**Funcionalidade:** chat-e-ferramentas-professor · **Depende de:** 15.0
**Subagentes obrigatórios:** `privacy-guardian`, `frontend-reviewer`
**Porte:** pequeno

## Objetivo

O texto recusado por tamanho não se perde quando a professora sai e volta sem mexer nele, e a frase da recusa não volta sozinha. Entram também as três respostas do Joaquim à 15.0.

## Contexto necessário

- `cenarios.md` §3, "recusado por tamanho, sair e voltar" (17.0), a linha de cima, com **o texto novo da frase**, e "cartão que já mandou gerar quando chega
  o `202`"; §1, as duas linhas (17.0)
- `techspec.md` §9 ("A recusa por tamanho ao sair e voltar" e "O `202` com o cartão aberto"); `prd.md` RF7
- `docs/interface.md` 1.1, **já escrito**: não o edite; o que sair diferente é divergência
- `.claude/rules/50`
- Decisões do Joaquim: `TODO.md`, tarefa 7.0 (23/12/2026) e 15.0, três primeiros itens (25/12/2026)
- Código, em `apps/web/src/areas/professor/`:
  - `assistente/CaixaDoAssistente.tsx`: `recusaTratada`, e a marca `recusadoJaDevolvido`, gravada hoje quando o texto volta
  - `assistente/Conversa.tsx`: `semMotivo` e a falha do pedido; `inicio/Home.tsx`: "Voltar ao pedido"
  - `assistente/memoria-do-professor.ts`: a marca e `esquecerConversa`; e as duas limpezas de `CONVERSA_NASCIDA`, que hoje valem para
    qualquer conversa
  - `comum/avisos.tsx`: `TEXTO_DO_PEDIDO_ANTERIOR_RECUSADO`

## Subtarefas

- [ ] 17.1 — A marca passa a dizer "ela já mexeu", com nome novo; o texto e a frase voltam juntos, ou não voltam
- [ ] 17.2 — `/conversa` e "Voltar ao pedido" com a recusa já mexida
- [ ] 17.3 — A linha "Abrir a conversa do pedido" só sai por pedido novo ou outro cartão em `/conversa`, ou pelo apagar da conversa do pedido
- [ ] 17.4 — A frase nova do pedido anterior recusado; saem os textos que a chamam de "mais comprida" (o comentário da rolagem e o nome do caso)
- [ ] 17.5 — O comentário de `descricaoDeSoConversar` (`Conversa.tsx`): a proposta sem `tema` que nasce de "sobre isso" vai ao modelo
  (`TODO.md`, tarefa 9.0)
- [ ] 17.6 — Testes

## Arquivos previstos

|Arquivo|Novo ou alterado|
|---|---|
|`apps/web/src/areas/professor/assistente/CaixaDoAssistente.tsx`|alterado|
|`apps/web/src/areas/professor/assistente/memoria-do-professor.ts`|alterado|
|`apps/web/src/areas/professor/assistente/Conversa.tsx`|alterado|
|`apps/web/src/areas/professor/assistente/Conversa.test.tsx`|alterado|
|`apps/web/src/areas/professor/inicio/Home.tsx`|alterado|
|`apps/web/src/areas/professor/inicio/Home.test.tsx`|alterado|
|`apps/web/src/areas/professor/comum/avisos.tsx`|alterado|

## Testes que provam a regra

|Cenário|Tipo|O que prova|O que distingue|Caso|
|---|---|---|---|---|
|Não mexido, duas voltas|unidade|texto e frase nas duas|segunda volta||
|Uma letra a mais, sair e voltar|unidade|nem texto nem frase|numa conversa com id||
|Passou de 600, encurtou, voltou|unidade|a frase antiga não volta|600 cruzado nos dois sentidos||
|Usado num cartão|unidade|não volta|sem mudar letra||
|Mexeu só no texto mais novo|unidade|o recusado volta|422 com outro texto||
|Primeira tecla em `/conversa`|unidade|a tela e a frase ficam|endereço igual||
|422 com ela no Início|unidade|o texto no Início e em `/conversa`|sem mexer||
|Mexido, `/conversa` de novo|unidade|vai a Início, sem "Voltar ao pedido"|cartão aberto: fica||
|Apagar; trocar de escola|unidade|a marca sai|marca gravada antes||
|Pedido enviado em outra conversa|unidade|a linha continua em `/conversa`|na do pedido e numa terceira||
|Cartão aberto em outra conversa|unidade|a linha continua em `/conversa`|outra ferramenta||
|Pedido com o cartão preso e pronto|unidade|corpo sem `conversaId`; abre outra conversa; o cartão fecha|o segundo `202` traz id diferente do primeiro||
|Frase do pedido anterior|unidade|o texto exato, por extenso|literal, não a constante||

## Como testar

- `Conversa.test.tsx › a recusa que chegou com ela fora da conversa devolve o texto quando a caixa monta, uma vez` inverte no fim: sem mexer, volta de novo.
- `… › montada de novo, a caixa não recebe outra vez o texto que já voltou e ela apagou`: a frase, que hoje fica, some.
- `… › depois da recusa, passar de 600 deixa a frase num role="alert" só…` ganha a saída e a volta.
- Apagar: `guardarDaApagada` e `semNadaDaApagada`. Escola: `… › a mesma conta que troca de escola depois da recusa…`.
- Início: `Home.test.tsx › "Voltar ao pedido" só com um pedido ou um cartão esperando…`, com um caso a mais na tabela.
- A linha: monte com `comOCartaoGerando` e `nascer`, copie `… › com a linha à vista, %s a tira`, vá à outra conversa e
  volte como em `… › apagar a conversa do pedido tira a linha…`.
- A frase: o literal está em `… › o que ela escreveu enquanto o pedido estava no ar não é trocado pelo recusado`.
- Armadilha: a marca lida ao vivo tira a frase e a tela na primeira tecla; na conversa, leia-a ao montar.
- `npx vitest run --project unidade apps/web/src/areas/professor/assistente/Conversa.test.tsx`; rode também `e2e/professor-conversa-pedido-longo.spec.ts`, por
  `node tools/ci/e2e.ts --manter-ambiente`.
- **Telas:** professora, `/professor/conversa` com o recusado de volta e a frase, a 1366 e a 360 px.

## Autoconferência

As 13 perguntas do `task-template.md`, no plano.

## Fora do escopo desta tarefa

Guardar o rascunho da caixa. A lateral e a escola ativa em Turmas (16.0 e 18.0).

## Divergências resolvidas nesta tarefa

Por quem implementa.

## Mutações

Por quem implementa.

## Recomendações sem aplicar

Por quem implementa.
