# Tarefa 3.0 — O PDF leva as discursivas e a rubrica, sem o aviso de IA no que foi escrito à mão

**Funcionalidade:** discursiva-e-redacao · **Depende de:** 2.0
**Subagentes obrigatórios:** `conformidade-reviewer`, `infra-guardian`
**Porte:** pequeno

## Objetivo

O "Exportar em PDF" do artefato leva cada discursiva com enunciado, habilidade, limite e rubrica, e a redação com tema, gênero e
texto motivador; o artefato escrito à mão sai sem o aviso "gerado por inteligência artificial", e o PDF do pior caso fica
dentro do tempo da requisição.

## Contexto necessário

- `techspec.md` §3 (conteúdo e numeração), §7b(d), §7c (linha "PDF"), §9 ("Escrever à mão" e o editor, para o que o professor vê)
- `prd.md` RF1, RF2, RF4
- `cenarios.md` §1 (a linha "§7b(d)", o lado do PDF)
- `.claude/rules/70` (4a: o aviso de IA vale para o que a IA gerou), `80` (item 4: nada demorado em request)
- Código: `apps/api/src/artefato/pdf-do-artefato.ts` — `AVISO_DE_IA_NO_PDF` (22), `AVISO_DE_IA_NO_RASCUNHO` e `escreverAtividade` (208); como
  o artefato à mão é marcado na resposta da 2.0 (é o mesmo sinal que decide o aviso aqui)

## Subtarefas

- [ ] 3.1 — `escreverAtividade` escreve as discursivas depois das objetivas, com o número da §3 (`questoes.length + índice + 1`);
  a rubrica como tabela de critérios e níveis; a redação com tema, gênero e texto motivador; nunca espaço de resposta com nota
- [ ] 3.2 — O aviso de IA: o artefato à mão sai sem ele; o gerado com discursivas acrescentadas segue com o de hoje; o rascunho
  da adaptada segue com o dele
- [ ] 3.3 — A medida: 20 discursivas com rubricas 6 × 6 e os textos no teto, com o tempo do caso de 20 objetivas
- [ ] 3.4 — Testes

## Arquivos previstos

| Arquivo | Novo ou alterado |
|---|---|
| `apps/api/src/artefato/pdf-do-artefato.ts` | alterado |
| `apps/api/src/artefato/pdf-do-artefato.test.ts` | alterado |

## Testes que provam a regra

| Cenário | Tipo | O que prova | O que distingue | Caso |
|---|---|---|---|---|
| mista de 3 objetivas e 2 discursivas | unidade | as discursivas saem como 4 e 5, com a rubrica | o texto extraído do PDF, não a chamada | |
| redação à mão com texto motivador | unidade | tema, gênero, motivador e rubrica | a redação sem motivador não escreve a linha | |
| artefato à mão | unidade | sem `AVISO_DE_IA_NO_PDF` em página nenhuma | o gerado com discursiva acrescentada tem o aviso | |
| rubrica com nível "120" | unidade | o nome numérico sai como texto, sem soma | | |
| 20 discursivas, rubricas 6 × 6, textos no teto | unidade | abaixo do teto do caso de 20 objetivas | as constantes finais | |
| sem dado de pessoa | unidade | os metadados seguem sem autor | | |

## Como testar

- Copie `apps/api/src/artefato/pdf-do-artefato.test.ts › a atividade de 20 questões sai bem abaixo de dois segundos…` (59) para a
  medida, e `› não tem de onde tirar nome de pessoa…` (116) para os metadados. O texto do PDF é lido como nesses casos.
- Conteúdo de teste: `conteudoDeTeste` em `apps/api/test/atividade.fixture.ts` (29), com `discursivas` acrescentadas.
- Comando: `npx vitest run apps/api/src/artefato/pdf-do-artefato.test.ts`.
- A medida fica no teste (pergunta 13 da autoconferência), não no plano.
- Sem tela.

## Autoconferência

As 13 perguntas do modelo (`.claude/skills/criar-tasks/task-template.md`), respondidas no plano antes de codar.

## Fora do escopo desta tarefa

A rota do PDF e a autorização (já existem); o botão na tela (11.0 não muda o "Exportar em PDF").

## Divergências resolvidas nesta tarefa

## Mutações

## Recomendações sem aplicar
