# Tarefa 14.0 — O leitor da folha num Web Worker, provado no conjunto gerado

**Funcionalidade:** prova-no-papel · **Depende de:** 1.0
**Subagentes obrigatórios:** `privacy-guardian`
**Porte:** grande

## Objetivo

Um leitor determinístico, sem IA, recebe uma imagem e devolve o código do QR e, por questão, a letra, o branco ou a dúvida;
endireita a folha pelas marcas e diz o que fazer quando não lê. Provado em 200 folhas geradas com semente fixa.

## Contexto necessário

- `techspec.md` §5.4, §9 "Leitura" (o Web Worker e o chunk), §11 (50, item 1; D81), §12
- `prd.md` RF8, RF9; §6 ("Sem IA na leitura")
- `cenarios.md` §1 RF8 e RF9 (leitor), c:29 (leitor), c:89; §3 "Gerado"
- `packages/shared/src/atividade/folha.ts` (2.0): a geometria que o PDF (4.0) também usa
- **Dependências do `apps/web`, que a 2.0 não instalou** (o knip, em `tools/guardas/knip.test.ts`, recusa dependência declarada sem uso, e nada na 2.0 as importa): `npm install -w apps/web --save-exact jsqr@1.4.0`, e `npm install -w apps/web --save-exact --save-dev jpeg-js@0.4.4`. O `qrcode-generator` já está na web. `apps/web/package.json` e `package-lock.json` entram nos "Arquivos previstos" desta tarefa
- `.claude/rules/40-testes.md`, "Testar coisa que é probabilística"
- `docs/referencias/f6b/`: o modelo da folha

## Subtarefas

- [ ] 14.1 — O leitor puro: cinza, limiar local, os quatro quadrados, homografia, QR no recorte pelo `jsqr`; por bolinha, a
  fração escura do círculo interno, com ≤ 0,15 vazia e ≥ 0,65 preenchida (constante nunca abaixo de 0,60); "A folha inteira
  na foto" e "Mais luz"
- [ ] 14.2 — O Web Worker (`createImageBitmap` a 1280 px) e a regra dos dois quadros iguais da câmera
- [ ] 14.3 — `gerarFotoDeTeste({ marcas, deformacao, seed })` e as 200 folhas (120 boas, 80 com dúvida), sem dependência nova
- [ ] 14.4 — A guarda de EXIF dos JPEG em `leitor/__fixtures__/` (o repositório é público)
- [ ] 14.5 — O chunk `leitor-folha-*` por `import()`, fora do primeiro carregamento, com teto de 40 kB no `.size-limit.json`;
  o desvio da §11 em `docs/arquitetura.md`
- [ ] 14.6 — Testes

## Arquivos previstos

| Arquivo | Novo ou alterado |
|---|---|
| `apps/web/package.json`, `package-lock.json` | alterados: `jsqr` 1.4.0 e `jpeg-js` 0.4.4 como dev (vieram da 2.2, que não os instalou: ver "Contexto necessário") |
| `apps/web/src/areas/professor/prova-no-papel/leitor/` | novo |
| `apps/web/chunk-names.ts`, `apps/web/chunk-names.test.ts` | alterados |
| `.size-limit.json`, `tools/ci/tamanho-web.test.ts` | alterados |
| `docs/arquitetura.md` | alterado |

## Testes que provam a regra

| Cenário | Tipo | O que prova | O que distingue | Caso |
|---|---|---|---|---|
| 200 geradas: nenhuma letra diferente da desenhada sem conferência | unidade | RF8 | o esperado vem do gerador | |
| ≥ 90% das 120 boas sem conferência | unidade | a taxa | preenchida em 0,45 derruba | |
| toda bolinha entre 0,2 e 0,55, meia-lua inclusa, em conferência | unidade | — | — | |
| linha toda vazia | unidade | branco, sem conferência | — | |
| duas preenchidas | unidade | conferência | — | |
| fronteiras das faixas | unidade | 0,15 vazia, 0,16 dúvida, 0,64 dúvida, 0,65 preenchida | os dois lados de cada número | |
| constante de preenchida | unidade | nunca abaixo de 0,60 | 0,55 derruba | |
| 15° de inclinação | unidade | lida | — | |
| 20% de perspectiva | unidade | lida | sem homografia não lê | |
| sombra em gradiente | unidade | lida | — | |
| ruído | unidade | lida | — | |
| sem um canto | unidade | "A folha inteira na foto" | — | |
| escura | unidade | "Mais luz" | — | |
| o QR no recorte | unidade | o código da folha gerada | — | |
| dois quadros diferentes | unidade | não emitem leitura | dois iguais emitem | |
| o gerador com a mesma semente | unidade | a mesma imagem | duas sementes, imagens diferentes | |
| guarda: JPEG com EXIF | unidade | reprova | EXIF depois do APP0 JFIF | |
| guarda: quem contorna é acusado | unidade | `.jpeg`, `.JPG` e subpasta | uma fixture por forma | |
| guarda: o vizinho sem EXIF passa | unidade | — | — | |
| guarda: a pasta não existe | unidade | reprova, não se cala | — | |
| o chunk `leitor-folha-*` existe e cabe em 40 kB | unidade (build) | §11 | a cerca reprova se o chunk sumir | |

## Como testar

- Sem precedente de Web Worker na web: o leitor é função pura testada em Node (`--project unidade`), e o worker só a embrulha
- Teto do bundle: `tools/ci/tamanho-web.test.ts › declara 150 kB em brotli sobre a entrada sozinha…`
- Nomes de chunk: `apps/web/chunk-names.test.ts`
- `npx vitest run --project unidade apps/web/src/areas/professor/prova-no-papel/leitor/`
- Armadilha: `tools/guardas/tamanho-das-pastas.test.ts` limita 25 arquivos por pasta; as fixtures vão em `__fixtures__/`

## Autoconferência

As perguntas do modelo (`.claude/skills/criar-tasks/task-template.md`). Na 1: cada limiar e a homografia têm bloco; o número
troca de lado na mutação. Na 6: a guarda de EXIF tem as duas linhas fixas.

## Fora do escopo desta tarefa

A tela de leitura (15.0); as 24 folhas reais e a medida do RF10 (19.0), que calibram as constantes daqui.

## Divergências resolvidas nesta tarefa

| Divergência | Motivo | Onde está na spec |
|---|---|---|

## Mutações

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
