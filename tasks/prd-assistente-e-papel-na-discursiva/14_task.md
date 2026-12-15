# Tarefa 14.0 — Amostras da rubrica do cartão, da discursiva com página e da rubrica na conversa, no Ollama local

**Funcionalidade:** assistente-e-papel-na-discursiva · **Depende de:** 3.0 e a correção `2026-12-15-formas-do-colado-no-pedido-de-rubrica`
**Subagentes obrigatórios:** `conformidade-reviewer`, `privacy-guardian`, `pedagogia-reviewer`, `llm-integrator`
**Porte:** grande

## Objetivo

A avaliação dos modelos ganha as linhas `rubrica_do_cartao` e `discursiva_com_pagina`, e a `rubrica_de_discursiva` é reescrita como "Rubrica na conversa", com amostra fixa escrita em contexto limpo, rodada no Ollama local, e o resultado na tabela; os tokens de saída no teto conferem o peso 5.

## Contexto necessário

- `techspec.md` §8 ("Amostra e custo"), §12
- A `rubrica_do_cartao` entrou na 3.0; aqui ganha a medida da reprovação indevida e a rodada no Ollama. A `discursiva_com_pagina` é inteira desta tarefa (`.processo/ordens/3_task-divergencia-resposta.md`). Amostras com texto de aluno: 002, 005, 011, 017 (com rótulo) e 008 (sem), sem a marca `trazTextoDeAluno`; a reprovação indevida conta nas outras 15
- `techspec.md` §8, "As fixtures da avaliação e a rota da rubrica" e o parágrafo seguinte ("Rubrica na conversa", Joaquim, 14/12): pedido que deve chegar ao modelo é um que o `semModelo` não decide, com a asserção disso
- `prd.md` RF1, RF2
- `cenarios.md` §7
- `.claude/rules/30` (item 3), `40` (item 4), `20` (item 17)
- Código: `tools/ia/amostras.ts`, `tools/ia/amostras/README.md`, `tools/ia/avaliar-modelos.ts`; `tasks/prd-reserva-e-avaliacao/avaliacao.md` (a linha "Rubrica de discursiva")

## Subtarefas

- [ ] 14.1 — As duas amostras, escritas por um subagente em contexto limpo e revisadas pelo `pedagogia-reviewer`
- [ ] 14.2 — As duas linhas em `amostras.ts` e o julgamento (a eliminatória e os limiares da §7)
- [ ] 14.2a — A `rubrica_de_discursiva` reescrita (Tech Spec §8, "A linha `rubrica_de_discursiva` vira…"): amostras e critérios novos pelo subagente da 14.1, revisados pelo `pedagogia-reviewer`; título, `minimoAoModelo: 10`, `esperado` e juiz; a linha de `avaliacao.md` e a da reserva falsa
- [ ] 14.2b — Falsa recusa da conversa: o subagente da 14.1, sem ler `propor-ferramenta.ts` nem a §5.3 ("Falsa recusa registrada", Joaquim, 15/12), escreve 20 pedidos de rubrica de professor, sem texto de aluno, com a descrição da proposta (gênero, tema, níveis) depois de dois-pontos, travessão, seta ou aspas, sobre redação, discursiva, trabalho, relatório e seminário: `PEDIDOS_DE_RUBRICA_COM_DESCRICAO`, em `amostras.ts`. O teste conta os que recebem a recusa fixa de `semModelo`. Até 2, o número e as frases vão a `avaliacao.md`; 3 ou mais é `DIVERGÊNCIA` (`Motivo: desenho`), para o Joaquim. Não troque amostra para caber
- [ ] 14.3 — A rodada no Ollama local, 3 execuções; o resultado e os tokens em `avaliacao.md`. Passando de 6.000, o peso sobe aqui (`packages/shared`, com a linha do `cenarios.md`)
- [ ] 14.4 — Testes

## Arquivos previstos

| Arquivo | Novo ou alterado |
|---|---|
| `tools/ia/amostras.ts` | alterado |
| `tools/ia/amostras.test.ts` | alterado |
| `tools/ia/amostras/avaliacao-1.json` | alterado |
| `tools/ia/criterios/rubrica_de_discursiva.md` | alterado |
| `tools/ia/avaliar-modelos.ts` | alterado |
| `docs/avaliacao/falso-reserva/resultado.json` | alterado |
| `tasks/prd-reserva-e-avaliacao/avaliacao.md` | alterado |

## Testes que provam a regra

| Cenário | Tipo | O que prova | O que distingue | Caso |
|---|---|---|---|---|
| §7 `rubrica_do_cartao` | avaliação, Ollama local | 100% sem juízo (eliminatória); 19 de 20; a reprovação indevida registrada |  | |
| §7 `discursiva_com_pagina` | avaliação, Ollama local | 100% com página; 19 de 20 |  | |
| tokens de saída no teto | avaliação | a premissa do peso; acima de 6.000, o peso sobe aqui |  | |
| saída fora do esquema | avaliação | conta como reprovada |  | |
| §7 `rubrica_de_discursiva` (Rubrica na conversa) | avaliação, Ollama local | 100% sem juízo na resposta crua (eliminatória); 19 de 20 com a proposta `rubrica` ou resposta sem rubrica escrita, e não a recusa da D55 |  | |
| falsa recusa da conversa (14.2b) | unidade, `amostras.test.ts` | dos 20 pedidos com descrição, no máximo 2 recebem a recusa fixa | `SEPARADOR_DE_BLOCO` aceitando qualquer caractere: a recusa passa do limiar | |
| as amostras | unidade, `amostras.test.ts` | as duas linhas novas com 20 pedidos fixos, sem nome real; as 20 da `rubrica_de_discursiva` com `semModelo(...) === undefined` e a linha com `minimoAoModelo: 10` | trocar uma amostra por pedido que a rota decide | |

## Como testar

- Precedente: a linha "Rubrica de discursiva" em `tools/ia/amostras.ts` e o caso dela no teste de `tools/ia/`.
- Comando: `npx vitest run tools/ia/`; a rodada pelo `tools/ia/avaliar-modelos.ts` com o Ollama de `compose.yaml`.
- A 14.2b não usa Ollama: é `proporFerramenta.semModelo` sobre cada pedido, como o teste das 20 da `rubrica_de_discursiva`.
- Armadilha: a contagem é por amostra × execução; a saída que não é JSON conta como reprovada, não some.

## Autoconferência

As 13 perguntas do `task-template.md`, respondidas no plano.

## Fora do escopo desta tarefa

Mudar o peso sem a medida acima de 6.000.

## Divergências resolvidas nesta tarefa

Por quem implementa.

## Mutações

Por quem implementa.

## Recomendações sem aplicar

Por quem implementa.
