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
- **O que a 14.0 deixa para esta calibração** (recomendações da rodada 2 dela): (1) o `createImageBitmap` do worker usa só `resizeWidth: 1280`: confira com foto pequena
  real (a de menos de 1280 px de largura é ampliada) e com foto em pé de verdade, no Chrome do ChromeOS e do Android, a ordem entre a orientação do EXIF e a redução; a foto em pé
  abre com 1280 × 1707 (uns 8,7 MB), e a saída, se prejudicar, é escolher `resizeWidth` ou `resizeHeight` pelas dimensões, ou só reduzir quando a origem for maior;
  (2) a guarda de EXIF (`sem-exif-nas-fotos.test.ts`) acusa só o APP1 `Exif`: o XMP com `GPS` e o segmento COM também podem trazer localização e texto livre, e antes das 24 fotos
  entrarem no repositório público (19.2) a guarda passa a acusá-los, ou toda foto entra reescrita só com JFIF; (3) a tinta acima de 0,88 do papel vira branco sem conferência:
  confira que a resposta perdida assim aparece ao professor no lote como "em branco"; (4) o comentário de `TINTA_PLENA_EM_RAZAO_DO_PAPEL` em `tinta.ts` diz de 0,35 a 0,88, e o
  limite real da conferência fica perto de 0,49; a calibração o reescreve, e os casos de lápis fraco de `leitor.test.ts` (0,35 e 0,5 colados no limiar de 0,65) mudam junto com ela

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
