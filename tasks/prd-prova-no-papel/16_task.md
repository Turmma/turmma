# Tarefa 16.0 — Conferência da dúvida e as duas leituras do `409`

**Funcionalidade:** prova-no-papel · **Depende de:** 15.0
**Subagentes obrigatórios:** `privacy-guardian`, `conformidade-reviewer`, `frontend-reviewer`
**Porte:** pequeno

## Objetivo

A folha com dúvida abre a conferência com o recorte da linha, e só o professor escolhe a letra, "Em branco" ou "Anulada";
a folha já lida com outras marcas mostra as duas leituras, e "Usar a nova" manda `substituir`.

## Contexto necessário

- `techspec.md` §5.4, §7b (a conferência é a validação humana), §9 "Leitura"
- `prd.md` RF8, RF11
- `cenarios.md` §1 RF11 (e2e); §5 "Conferência", "Duas leituras"; §6
- `docs/interface.md` 1.9 (12.0): conferir contra a tela; diferença vira divergência
- `apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.tsx` e `fila-de-envio.ts` (15.0)
- **O recorte da 14.0** (`QuestaoLida.recorte`, RGBA, chega à thread principal por `postMessage`): é descartado ao sair da conferência e nunca vira `toDataURL` em
  atributo, URL ou armazenamento do navegador (privacy-guardian); e a letra que o professor confirma é a única que vira resposta corrigida (conformidade-reviewer)

## Subtarefas

- [ ] 16.1 — `Conferencia`: o recorte com nome acessível, as seis escolhas e "Confirmar"; a questão escolhida vai com
  `conferida: true`, as outras `false`
- [ ] 16.2 — `DuasLeituras`: "Esta folha já foi lida com outras marcas.", lado a lado (empilhadas a 360 px), "Ficar com a
  anterior" e "Usar a nova"
- [ ] 16.3 — Testes

## Arquivos previstos

| Arquivo | Novo ou alterado |
|---|---|
| `apps/web/src/areas/professor/prova-no-papel/Conferencia.tsx`, `apps/web/src/areas/professor/prova-no-papel/Conferencia.test.tsx` | novos |
| `apps/web/src/areas/professor/prova-no-papel/DuasLeituras.tsx`, `apps/web/src/areas/professor/prova-no-papel/DuasLeituras.test.tsx` | novos |
| `apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.tsx` | alterado |
| `e2e/professor-conferencia.spec.ts` | novo |

## Testes que provam a regra

| Cenário | Tipo | O que prova | O que distingue | Caso |
|---|---|---|---|---|
| o recorte e as seis escolhas | unidade (tela) | os textos do §5 | — | |
| confirmar | unidade (tela) | `conferida: true` só na questão conferida | duas questões, uma conferida | |
| nome do recorte | unidade (tela) | "Questão 7 da folha de <nome>" | — | |
| foco preso e devolvido ao fechar | e2e | — | — | |
| erro ao confirmar | unidade (tela) | "Não foi possível salvar…" | — | |
| depois do `409`, as duas leituras | e2e | "Esta folha já foi lida com outras marcas." | as marcas do `409` na posição do caderno | |
| "Usar a nova" | e2e | o `PUT` leva `substituir: true` | — | |
| "Ficar com a anterior" | e2e | nenhum `PUT` | contado na rede | |
| botões da conferência | e2e | 44 px, cada um | `ALVO_DE_TOQUE_PRINCIPAL_PX` | |
| 360 px: conferência em uma coluna; as duas leituras empilhadas | e2e (`celular`) | um caso cada | — | |
| 360 px sem rolagem horizontal | e2e (`celular`) | `paginaNaoRola` | — | |
| cabe a 1366 × 768 | e2e | `paginaNaoRola` | com a conferência aberta | |
| `seriousViolations` | e2e | — | — | |
| recomeço: falha com a conferência aberta | e2e | o erro sai ao abrir a próxima | — | |
| recomeço: a próxima conferência | e2e | o recorte e a escolha da anterior não sobram | duas folhas com dúvida | |
| recomeço: segunda pessoa | e2e | nada da anterior | — | |
| recomeço: o `409` atrasado | e2e | não abre as duas leituras sobre outra folha | `page.route` | |

## Como testar

- O helper de fotos da 15.0 (`e2e/support/professor/folhas.ts`) com uma folha de meia-lua (`generateFotoDeTeste`, 14.0)
- Foco preso: `apps/web/src/areas/professor/atividades/Estender.test.tsx`
- `node tools/ci/e2e.ts --manter-ambiente e2e/professor-conferencia.spec.ts`
- Telas: `professora`, "Ler folhas", uma foto com dúvida (a conferência) e a mesma folha com outras marcas (as duas leituras)

## Autoconferência

As perguntas do modelo (`.claude/skills/criar-tasks/task-template.md`). Na 3: duas questões na folha, senão `conferida` em
todas passa.

## Fora do escopo desta tarefa

A calibração do que vai à conferência (19.0).

## Divergências resolvidas nesta tarefa

| Divergência | Motivo | Onde está na spec |
|---|---|---|

## Mutações

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
