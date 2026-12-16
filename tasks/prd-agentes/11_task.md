# Tarefa 11.0 — Quem pediu vê a mensagem do limite, onde pediu

**Funcionalidade:** agentes · **Depende de:** 7.0, 8.0
**Subagentes obrigatórios:** `conformidade-reviewer`, `frontend-reviewer`
**Porte:** pequeno

## Objetivo

A execução que termina em `LIMITE_DA_EXECUCAO` aparece, sem código nem termo técnico: na ferramenta e na conversa do professor,
"Não deu para terminar este pedido. Tente de novo, com um pedido menor."; no Tutor do aluno, a mensagem de quando o Tutor não
consegue responder (a de `IA_INDISPONIVEL`); no resumo do Analista, "Não deu para gerar o resumo agora. Tente de novo em
instantes.". Tentar de novo é pedido novo.

## Contexto necessário

- `techspec.md` §9 ("Limite"), §5 "Limite" item 6
- `prd.md` RF6, §7 (o turno do Tutor no meio da aula)
- `cenarios.md` §1 (RF6, a linha "Telas"), §5 ("Mensagens")
- `.claude/rules/50` (item 12), `70` (item 4b), `80` (item 4: nunca erro cru para o aluno)
- Código: `apps/web/src/api/ciclo-de-execucao.ts:118` (`aparenciaDaFalha`: o código novo cai em `explicada`, com a mensagem do
  catálogo); `apps/web/src/areas/aluno/tutor.ts` (`pausaDoErro` e a falha da pergunta); `apps/web/src/areas/coordenacao/governanca/textos-da-governanca.ts:211`
  (`falhaDoResumo`)
- Da 8.0: `LIMITE_DA_EXECUCAO` já está em `ErrorCode` e em `MENSAGENS_DE_ERRO`, com o texto da ferramenta. Da 7.0: a pausa do Tutor
  já diz "suspensa nesta escola"

## Subtarefas

- [ ] 11.1 — O Tutor trata `LIMITE_DA_EXECUCAO` como a falha do modelo (o texto de `IA_INDISPONIVEL`, com "Tente de novo"), e não como pausa
- [ ] 11.2 — `falhaDoResumo` devolve o texto do Analista, repetível
- [ ] 11.3 — A ferramenta e a conversa mostram a mensagem do catálogo; "Tentar de novo" manda pedido novo
- [ ] 11.4 — `docs/interface.md`, as três mensagens
- [ ] 11.5 — Testes

## Arquivos previstos

| Arquivo | Novo ou alterado |
|---|---|
| `apps/web/src/areas/aluno/tutor.ts` | alterado |
| `apps/web/src/areas/aluno/tutor.test.ts` | alterado |
| `apps/web/src/areas/coordenacao/governanca/textos-da-governanca.ts` | alterado |
| `apps/web/src/areas/coordenacao/governanca/textos-da-governanca.test.ts` | alterado |
| `apps/web/src/areas/coordenacao/governanca/Analista.test.tsx` | alterado |
| `apps/web/src/areas/professor/ferramentas/Ferramenta.test.tsx` | alterado |
| `apps/web/src/areas/professor/assistente/Conversa.test.tsx` | alterado |
| `docs/interface.md` | alterado |

## Testes que provam a regra

| Cenário | Tipo | O que prova | O que distingue | Caso |
|---|---|---|---|---|
| ferramenta cortada no limite | unidade de tela | "Não deu para terminar este pedido…" | `IA_INDISPONIVEL` mostra outra | |
| conversa do Assistente cortada | unidade de tela | a mesma mensagem | | |
| Tutor cortado | unidade | a mensagem de `IA_INDISPONIVEL` | "pedido menor" não aparece ao aluno | |
| resumo do Analista cortado | unidade | "Não deu para gerar o resumo agora…" | `repetivel: true` | |
| as quatro mensagens | unidade | sem código, sem gritar nem culpar | `/[A-Z]{3,}_/` | |
| "Tentar de novo" depois do corte | unidade de tela | pedido novo | a chave difere da primeira | |
| conversa e Tutor, erro servido pela rota | e2e | a mensagem no lugar da falha | | |
| não se aplicam | — | 1366 e 360 além do e2e; estados; recomeço; concorrência; log | | |

## Como testar

- Tutor: `apps/web/src/areas/aluno/tutor.test.ts › a falha do modelo deixa a pergunta com "Tente de novo"…; nenhuma mostra código`.
- Analista: `Analista.test.tsx › erro: diz o que fazer, "Tentar de novo" lê outra vez…`, com a execução `falhou` no código novo.
- Ferramenta e conversa: `Ferramenta.test.tsx › erro: a mensagem do catálogo, sem o código…` e `Conversa.test.tsx › erro: a mensagem do
  catálogo, sem o código…`.
- Comando: `npx vitest run --project unidade apps/web/src/areas/aluno/tutor.test.ts`.
- Telas: `aluno`, o Tutor com a pergunta cortada; `professora`, a ferramenta e a conversa com a execução cortada; `coordenacao`, o
  Analista com o resumo cortado.

## Autoconferência

As 13 perguntas do `task-template.md`, respondidas no plano.

## Fora do escopo desta tarefa

O que o servidor grava e devolve (9.0).

## Divergências resolvidas nesta tarefa

Por quem implementa.

## Mutações

Por quem implementa.

## Recomendações sem aplicar

Por quem implementa.
