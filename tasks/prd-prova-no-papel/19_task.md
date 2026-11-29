# Tarefa 19.0 — O leitor calibrado nas 24 folhas reais, com a taxa declarada e o tempo do RF10

**Funcionalidade:** prova-no-papel · **Depende de:** 4.0, 14.0
**Subagentes obrigatórios:** `privacy-guardian`
**Porte:** pequeno

## Objetivo

O leitor passa nas 24 folhas que o Joaquim imprime, preenche e fotografa: nenhuma letra errada sem conferência, ao menos 13
das 14 boas sem conferência, e o tempo por folha do RF10 medido no celular e no Chromebook.

## Contexto necessário

- `techspec.md` §5.4 (as faixas, calibradas, nunca abaixo de 0,60), §12, §13
- `prd.md` RF8, RF9 (amassada), RF10; §8b
- `cenarios.md` §3 "Real"
- `.claude/rules/40-testes.md`, "Testar coisa que é probabilística"; `.claude/rules/20` (o repositório é público)
- `apps/web/src/areas/professor/prova-no-papel/leitor/` (14.0)

## Subtarefas

- [ ] 19.1 — **Parada do Joaquim:** o PDF de uma turma sintética (4.0) impresso, preenchido e fotografado: 14 boas (6 retas no
  celular, 3 tortas, 2 com sombra, 1 amassada, 2 na webcam) e 10 com dúvida (3 com duas marcas, 3 com lápis fraco, 2 com meia
  bolinha, 2 com rasura). Quem implementa gera o PDF, entrega o caminho e espera as fotos
- [ ] 19.2 — Cada JPEG sem EXIF e recortado na folha, em `leitor/__fixtures__/`, com o JSON das letras e das questões de dúvida
- [ ] 19.3 — Calibração das constantes, se precisar, nunca abaixo de 0,60; o conjunto gerado (14.0) segue verde
- [ ] 19.4 — A medida do RF10 na coluna "Caso", com o aparelho
- [ ] 19.5 — Testes

## Arquivos previstos

| Arquivo | Novo ou alterado |
|---|---|
| `apps/web/src/areas/professor/prova-no-papel/leitor/__fixtures__/` | novo |
| `apps/web/src/areas/professor/prova-no-papel/leitor/` | alterado |

## Testes que provam a regra

| Cenário | Tipo | O que prova | O que distingue | Caso |
|---|---|---|---|---|
| as 24 reais: nenhuma letra errada sem conferência | unidade | RF8 | — | |
| ≥ 13 das 14 boas sem conferência | unidade | a taxa | — | |
| conferência em cada questão de dúvida do JSON, nas 10 | unidade | por questão, não por folha | — | |
| a amassada lida | unidade | RF9 | — | |
| o conjunto gerado (14.0) depois da calibração | unidade | segue verde | — | |
| a guarda de EXIF com os 24 JPEG | unidade | passa | — | |
| tempo por folha no celular intermediário | medida | até 2 s | — | |
| tempo no Chromebook de referência | medida | até 4 s | — | |

## Como testar

- Os testes do conjunto gerado da 14.0 (`leitor/`), lendo os JPEG com `jpeg-js` no lugar do gerador
- `npx vitest run --project unidade apps/web/src/areas/professor/prova-no-papel/leitor/`
- Sem o EXIF: confira antes do commit com a guarda da 14.0; o repositório é público
- Armadilha: a foto não pode ter rosto, nome real nem nada além da folha sintética

## Autoconferência

As perguntas do modelo (`.claude/skills/criar-tasks/task-template.md`). Na 1: a constante calibrada tem o bloco nos dois lados
da fronteira.

## Fora do escopo desta tarefa

Qualquer mudança de tela.

## Divergências resolvidas nesta tarefa

| Divergência | Motivo | Onde está na spec |
|---|---|---|

## Mutações

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
