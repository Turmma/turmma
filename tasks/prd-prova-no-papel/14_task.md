# Tarefa 14.0 — O leitor da folha num Web Worker, provado no conjunto gerado

**Funcionalidade:** prova-no-papel · **Depende de:** 1.0
**Subagentes obrigatórios:** `privacy-guardian`, `test-engineer`, `revisor-geral`, `tenancy-guardian`, `conformidade-reviewer`, `infra-guardian`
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

- [x] 14.1 — O leitor puro: cinza, limiar local, os quatro quadrados, homografia, QR no recorte pelo `jsqr`; por bolinha, a
  fração escura do círculo interno, com ≤ 0,15 vazia e ≥ 0,65 preenchida (constante nunca abaixo de 0,60); "A folha inteira
  na foto" e "Mais luz"
- [x] 14.2 — O Web Worker (`createImageBitmap` a 1280 px) e a regra dos dois quadros iguais da câmera
- [x] 14.3 — `generateFotoDeTeste({ codigo, marcas, deformacao, seed })` e as 200 folhas (120 boas, 80 com dúvida), sem dependência nova
- [x] 14.4 — A guarda de EXIF dos JPEG em `leitor/__fixtures__/` (o repositório é público)
- [x] 14.5 — O chunk `leitor-folha-*` por `import()`, fora do primeiro carregamento, com teto de 40 kB provado no build de
  entrada virtual de `apps/web/chunk-names.test.ts`; o desvio da §11 em `docs/arquitetura.md`. A entrada no `.size-limit.json`
  vai para a 15.0, que cria o primeiro `import()` (§11): antes dele o build real não emite o arquivo
- [x] 14.6 — Testes

## Arquivos previstos

| Arquivo | Novo ou alterado |
|---|---|
| `apps/web/package.json`, `package-lock.json` | alterados: `jsqr` 1.4.0 e `jpeg-js` 0.4.4 como dev (vieram da 2.2, que não os instalou: ver "Contexto necessário") |
| `apps/web/src/areas/professor/prova-no-papel/leitor/` | novo |
| `apps/web/chunk-names.ts`, `apps/web/chunk-names.test.ts`, `apps/web/vite.config.ts` | alterados (`nomeDoWorker` e `worker.rolldownOptions.output.entryFileNames`) |
| `docs/arquitetura.md` | alterado |

## Testes que provam a regra

| Cenário | Tipo | O que prova | O que distingue | Caso |
|---|---|---|---|---|
| 200 geradas: nenhuma letra diferente da desenhada sem conferência | unidade | RF8 | o esperado vem do gerador | `conjunto-gerado.test.ts › nenhuma letra diferente da desenhada entra sem conferência, nas 200 folhas` |
| ≥ 90% das 120 boas sem conferência | unidade | a taxa | o limiar de preenchida em 1,0 derruba a taxa (bloco `BOLINHA_PREENCHIDA_DESDE = 1`); o 0,45 derruba os casos de "nenhuma letra" e de "toda bolinha entre 0,2 e 0,55", e não este | `conjunto-gerado.test.ts › ao menos 90% das 120 boas saem sem nenhuma conferência, e todas as 200 leem o código certo` e `› a taxa não vem de questão trivial` |
| toda bolinha entre 0,2 e 0,55, meia-lua inclusa, em conferência | unidade | — | — | `conjunto-gerado.test.ts › toda bolinha entre 0,2 e 0,55, a meia-lua inclusa, e a rasura e as duas marcas vão à conferência`; a composição (120 e 80, quatro formas de dúvida): `› são 120 boas e 80 com dúvida` e `› as 80 com dúvida cobrem as quatro formas` |
| linha toda vazia | unidade | branco, sem conferência | — | `bolinhas.test.ts › linha toda vazia: branco, sem conferência`; na foto, `leitor.test.ts › a folha reta e limpa` (duas questões em branco) |
| duas preenchidas | unidade | conferência | — | `bolinhas.test.ts › duas preenchidas: conferência` e `› uma preenchida e uma em dúvida`; na foto, `leitor.test.ts › a bolinha em dúvida e a rasura vão à conferência` |
| fronteiras das faixas | unidade | 0,15 vazia, 0,16 dúvida, 0,64 dúvida, 0,65 preenchida | os dois lados de cada número | `bolinhas.test.ts › fronteiras: 0,15 é vazia e 0,16 é dúvida; 0,64 é dúvida e 0,65 é preenchida` |
| constante de preenchida | unidade | nunca abaixo de 0,60 | 0,55 derruba | `bolinhas.test.ts › a constante de preenchida nunca fica abaixo de 0,60: a calibração da 19.0 não passa do piso` |
| 15° de inclinação | unidade | lida | — | `leitor.test.ts › 15° de inclinação, para os dois lados: lida` |
| 20% de perspectiva | unidade | lida | sem homografia não lê | `leitor.test.ts › 20% de perspectiva: lida (sem a homografia as bolinhas caem fora do lugar)`; a homografia: `homografia.test.ts › leva cada ponto de origem ao seu destino` |
| sombra em gradiente | unidade | lida | — | `leitor.test.ts › sombra em gradiente: lida, o limiar é local` |
| ruído | unidade | lida | — | `leitor.test.ts › ruído: lido` |
| sem um canto | unidade | "A folha inteira na foto" | — | `leitor.test.ts › sem um canto, em cada um dos quatro: "A folha inteira na foto"`; sem QR, `› as quatro marcas e nenhum QR` |
| escura | unidade | "Mais luz" | — | `leitor.test.ts › foto escura: "Mais luz"; a mesma folha só um pouco mais escura ainda lê` |
| o QR no recorte | unidade | o código da folha gerada | — | `leitor.test.ts › o QR no recorte: o código da folha gerada, e outro código na mesma foto dá outro resultado`; e o JPEG, `foto-em-jpeg.test.ts › o JPEG gerado lê o código e cada questão como foi desenhada, com a compressão do JPEG no meio` |
| dois quadros diferentes | unidade | não emitem leitura | dois iguais emitem | `confirmador-de-quadros.test.ts › dois quadros diferentes não emitem` e `› dois quadros iguais emitem a leitura`; no worker, `processar-pedido.test.ts › câmera: dois quadros diferentes aguardam os dois` |
| o gerador com a mesma semente | unidade | a mesma imagem | duas sementes, imagens diferentes | `gerar-foto.fixture.test.ts › a mesma semente dá a mesma imagem, e duas sementes dão imagens diferentes` |
| a anisotropia recusa o retângulo | unidade | 30 × 20 px (solidez 1,08, área de marca) não é marca; 24 × 22 passa | só a anisotropia o recusa | `marcas-de-canto.test.ts › o retângulo de proporção 3 por 2 não é marca: a anisotropia o recusa, e o quase-quadrado de 24 por 22 passa` |
| lápis fraco | unidade | a bolinha cheia em tinta a 0,5 e a 0,75 do papel vai à conferência; a 0,35 é letra; a 0,9 é branco | o limite de baixo (a 19.0 o confere com folhas reais) | `leitor.test.ts › lápis fraco: a bolinha cheia em tinta a 0,5 ou a 0,75 do papel vai à conferência…` |
| a leitura que lança | unidade | `ilegivel`, e o worker segue de pé | a tela não fica esperando | `processar-pedido.test.ts › a leitura que lança responde ilegível…` |
| câmera: dois quadros no ar | unidade | `aguardando` e depois `lida`, cada um no seu `id` | `Promise.all` | `processar-pedido.test.ts › câmera: dois quadros no ar ao mesmo tempo respondem cada um no seu id…` |
| a foto abre já reduzida | unidade | `createImageBitmap(fonte, { resizeWidth: 1280 })` e o bitmap fechado | a memória do Chromebook | `leitor-folha.worker.test.ts › a foto grande é aberta já reduzida a 1280 px de largura…` |
| o JPEG da fixture se refaz | unidade | o `folha-gerada.jpg` sai igual, byte a byte, do pedido do gabarito | `REFAZER_FIXTURE=1` o regrava | `foto-em-jpeg.test.ts › o JPEG se refaz do pedido do gabarito, byte a byte…` |
| guarda: JPEG com EXIF | unidade | reprova | EXIF depois do APP0 JFIF | `sem-exif-nas-fotos.test.ts › o JPEG com EXIF reprova, também quando o EXIF vem depois do APP0 JFIF (como as fotos de celular)` |
| guarda: quem contorna é acusado | unidade | `.jpeg`, `.JPG` e subpasta | uma fixture por forma | `sem-exif-nas-fotos.test.ts › quem contorna é acusado: `.jpeg`, `.JPG`, subpasta e foto sem extensão` |
| guarda: o vizinho sem EXIF passa | unidade | — | — | `sem-exif-nas-fotos.test.ts › o vizinho sem EXIF passa`; e a pasta real, `› as fotos de verdade de `__fixtures__/`` |
| guarda: a pasta não existe | unidade | reprova, não se cala | — | `sem-exif-nas-fotos.test.ts › a pasta que não existe reprova, e não passa calada` |
| o chunk `leitor-folha-*` existe e cabe em 40 kB | unidade (build) | §11 | a cerca reprova se o chunk sumir | `apps/web/chunk-names.test.ts › quem o importa por import() ganha um arquivo leitor-folha-*.js de até 40 kB em brotli, fora da entrada e do primeiro carregamento`, `› o par da cerca: sem ninguém que o importe, o arquivo leitor-folha-*.js não sai (é o `toHaveLength(1)` do primeiro caso que reprova se ele sumir)` e `› o leitor não leva zod nem o que o `@educa/shared` puxa`; o nome, `› o Web Worker do leitor da folha é leitor-folha-*, fora do glob da entrada` |

## Como testar

- Sem precedente de Web Worker na web: o leitor é função pura testada em Node (`--project unidade`), e o worker só a embrulha
- Nomes de chunk: `apps/web/chunk-names.test.ts`
- `npx vitest run --project unidade apps/web/src/areas/professor/prova-no-papel/leitor/`
- Armadilha: `tools/guardas/tamanho-das-pastas.test.ts` limita 25 arquivos por pasta; as fixtures vão em `__fixtures__/`

## Autoconferência

As perguntas do modelo (`.claude/skills/criar-tasks/task-template.md`). Na 1: cada limiar e a homografia têm bloco; o número
troca de lado na mutação. Na 6: a guarda de EXIF tem as duas linhas fixas.

Respostas do plano (29/11):

1. **Mutação de cada cláusula:** todo `if`, ternário e termo composto do leitor (`bolinhas.ts`, `leitor.ts`, `marcas-de-canto.ts`,
   `homografia.ts`, `imagem.ts`, `cinza-da-folha.ts`, `confirmador-de-quadros.ts`, `processar-pedido.ts`, `abrir-leitor.ts`, o worker) tem bloco ou motivo
   em "Mutações"; cada limiar (0,15, 0,65, 0,60, 90, 1280) troca de número, e as faixas, de lado (`<=` por `<`, `>=` por `>`). O gerador (`folha-desenhada.ts`, `gerar-foto.fixture.ts`, `conjunto-gerado.ts`) também tem bloco por linha, com testes próprios (`folha-desenhada.test.ts`, `gerar-foto.fixture.test.ts`): ele é o
   instrumento da prova, e um desenho errado passaria por "o leitor leu o que o gerador desenhou".
2. **Texto na tela:** a tarefa não tem tela; os avisos "A folha inteira na foto" e "Mais luz" estão em `TEXTO_DO_AVISO`, que a 15.0 mostra
   (nenhum e2e os cita hoje: `grep -rln 'Mais luz' e2e/` vazio).
3. **O que distingue está no teste:** a fronteira dos dois lados (0,15/0,16 e 0,64/0,65); a perspectiva e a rotação são fotos com e sem; a
   guarda de EXIF tem o JPEG com EXIF depois do APP0 e o vizinho sem; a 0,45 e o 0,55 reprovam o conjunto (o piso e o `toBe(0.6)`).
4. **Checagem anterior que responde antes:** o conjunto de 200 lê as questões só depois do QR e das marcas; os casos que reprovam o QR (`semQr`, código
   vazio) param em "A folha inteira na foto" antes das bolinhas, e os das bolinhas usam fotos em que o QR lê (todas as folhas do conjunto leem o
   código, e o teste confere); o dublê do worker lança o erro que o navegador lança (`createImageBitmap` rejeita).
5. **Asserção olha o resultado:** o conjunto compara a leitura com o que o gerador **desenhou**, não com texto de código; o esperado nunca vem do leitor.
   As asserções de ausência (`toBeUndefined` das marcas, "sem conferência") têm o par que mostra o positivo (os quatro quadrados que a procura acha).
6. **Guarda nova:** a guarda de EXIF tem o JPEG com EXIF depois do APP0, `.jpeg`, `.JPG`, subpasta, foto sem extensão, o vizinho sem EXIF (só JFIF, ICC e
   XMP) e a pasta que não existe (reprova); e a pasta real exige ao menos uma foto, para a guarda não olhar o lugar errado. A cerca do chunk
   reprova se o `leitor-folha-*` sumir do build.
7. **Comentário que afirma o que o código não faz:** conferido contra o código; as constantes dizem que a 19.0 calibra (`FOLGA`/`TINTA_PLENA`, 0,15, 0,65, 90),
   e o limite do `OffscreenCanvas` num worker do Safari 15.4 está em "Recomendações sem aplicar" (não é afirmação do código).
8. **Divergência:** a tabela abaixo tem cada uma com o lugar da spec onde o texto foi corrigido (`techspec.md` §5, passo 4, e `cenarios.md` §3), e o `prd.md`
   não diz o contrário (`grep` de "fração escura" e "limiar": só a Tech Spec).
9. **Peça que já existe:** `geometriaDaFolha` (a do PDF) é importada **como tipo** no worker e como valor na tela; o `qrcode-generator` já na web é o do
   gerador; nada do `apps/api` serve (o leitor é do navegador).
10. **Concorrência:** o worker responde por `id`, fora de ordem (`abrir-leitor.test.ts › cada resposta chega a quem a pediu, pelo id, mesmo fora de ordem`); o
    confirmador é de um worker, uma folha por vez: não há corrida de dois pedidos no banco (a tarefa não toca banco).
11. **Isolamento entre escolas:** a tarefa não toca repository nem rota, e não há `escolaId` no leitor (a imagem nunca sai do navegador); a coluna "Caso" da
    tabela tem um caso por linha (a linha "o chunk existe e cabe" tem três).
12. **Guardiões:** `privacy-guardian` (a imagem e o recorte ficam no aparelho; o log não leva nada de pessoa: o leitor não loga; a fixture é sintética, sem EXIF), e o
    `achados/indice.md` da spec lido: nenhuma linha toca o leitor (a 14.0 é a primeira com ele).

## Fora do escopo desta tarefa

A tela de leitura (15.0); as 24 folhas reais e a medida do RF10 (19.0), que calibram as constantes daqui.

## Divergências resolvidas nesta tarefa

| Divergência | Motivo | Onde está na spec |
|---|---|---|
| O Web Worker não importa valor do `@educa/shared`: a tela manda `geometriaDaFolha(linhas)` na mensagem (`PedidoDeLeitura.geometria`) e confere o formato do código do QR e a lista; o leitor devolve o texto do QR | o `@educa/shared` puxa o `zod`: o worker saiu a 51 kB em brotli, acima do teto de 40 kB do arquivo; sem o import de valor, 29,6 kB | `techspec.md` §5, passo 4 ("O worker não importa valor do `@educa/shared`"); a 15.0 deve passar a geometria e conferir o código (`15_task.md`, "Contexto necessário") |
| A "fração escura" é a cobertura média de tinta no círculo (cada pixel vale de 0 a 1, linear entre o papel e a tinta plena a 0,22 do papel), e não a contagem de pixels de um limiar duro | o limiar duro inflava a fração medida em 0,12 a 0,19 (a meia-lua de 0,55 media 0,67 e passava por letra sem conferência) e a quantizava em degraus de pixel; a cobertura linear erra menos de 0,05 | `techspec.md` §5, passo 4 ("a cobertura de tinta de cada pixel"); `cenarios.md` §3 (a taxa e o 0,55) |
| O QR é lido no recorte em até quatro escalas (8, 6 e 10 px por mm com 1,5 mm de margem, e 5 com 3 mm) | o `jsqr` é sensível à escala em que a grade de módulos cai: numa das 200 folhas, a 8 px por mm não lê, e a 5, 6, 10 e 12 leem | `techspec.md` §5, passo 4 ("em até quatro escalas") |
| A questão em conferência volta com o recorte da linha (`QuestaoLida.recorte`, 5 px por mm), e só ela | a conferência (16.0) precisa mostrar a linha ao professor, e a imagem inteira não pode sair do worker; recorte nas outras questões seria imagem de aluno à toa | `techspec.md` §5, passo 4 ("volta com o recorte da linha") |
| A rasura em X do gerador vai de 0,35 a 0,55 de fração, e não de 0,2 | o X com menos de meio milímetro de traço é mais fino que um pixel da foto: é risco, e não rasura; o gerador recusa fração que não sabe desenhar (`esperadoDaQuestao` lança `RangeError`) | `cenarios.md` §3 ("rasura em X, de 0,35 a 0,55") |
| O gerador se chama `generateFotoDeTeste` e mora em `gerar-foto.fixture.ts`; o pedido aceita `semQr` | a guarda D81 de nome de mercado (`verbo-de-mercado`, `nome-de-mercado`) recusa `gerarFotoDeTeste` e `*.fotoDeTeste.ts`: função começa por `generate`, arquivo termina em `.fixture.ts`; `semQr` desenha a folha sem o QR, para provar "A folha inteira na foto" com as quatro marcas e nenhum código | `techspec.md` §5 e §11 (o nome), `cenarios.md` §3 e `15_task.md`, `16_task.md`, `tasks.md` (o nome, já trocados) |
| O teto de 40 kB do `leitor-folha-*` fica provado no build de entrada virtual (`apps/web/chunk-names.test.ts`); a entrada no `.size-limit.json` e os casos de `tools/ci/tamanho-web.test.ts` vão para a 15.0 | o chunk só existe no build real com o primeiro `import()` do leitor, que é da tela da 15.0; sem ele, o `size-limit` real falharia com "Can't find files" (triado pelo Arquiteto como detalhe, opção a) | `techspec.md` §11 (50, item 1); `15_task.md` (15.2, "Arquivos previstos" e "Testes que provam a regra") |

## Mutações

--faltando: 131 linhas (141 blocos, 4 motivos)

Sem bloco (o termo que o `--faltando` lista e que nenhum bloco tira, com o motivo):

- `unica === undefined`, `h !== undefined`: guarda de tipo do TypeScript. Com `preenchidas.length` maior que zero o primeiro valor existe, e `h` só é `undefined` com três pontos alinhados, que `areaConvexa` recusa antes de a homografia ser pedida; tirar o termo não muda nenhuma resposta. O caso singular da homografia está provado em `homografia.test.ts › três pontos alinhados`.
- `razao >= LARGURA_POR_ALTURA_MINIMA`, `razao <= LARGURA_POR_ALTURA_MAXIMA`: otimização de procura. A orientação que não é de folha em pé também tenta o QR, o recorte distorcido não o decodifica e cai na orientação seguinte: a resposta é a mesma, com mais trabalho.
- `v < 0`, `visitado[v] === 1`, `!isTinta(tinta, inicio)`, `visitado[inicio] === 1`, `solidez < SOLIDEZ_MINIMA`: guarda de tipo ou de custo da procura dos blocos. O `-1` do vizinho que sai da imagem é `undefined` em `tinta[-1]`, que não é tinta; o bloco de um pixel que começa em papel ou em pixel já visitado cai no filtro de área mínima; o `visitado[v] === 1` é o que faz a procura terminar quando o vizinho já entrou; a solidez menor que `SOLIDEZ_MINIMA` não existe (o disco, a forma mais compacta, dá 0,955).
- `if (contexto === null) throw new SemCanvasNoWorker()`: o bloco troca a guarda (`contexto !== null`) e fica vermelho, mas a guarda sozinha não se distingue de fora: sem ela o `contexto.drawImage` lança `TypeError` e o processador responde `ilegivel` do mesmo jeito (`leitor-folha.worker.test.ts › o navegador sem canvas 2D no worker responde ilegível`); a guarda dá nome ao erro.

Os blocos rodam na unidade, no arquivo de teste que o cabeçalho diz; o conjunto de 200 folhas (30 s) só roda nos blocos de `conjunto-gerado.ts`. As linhas do gerador (`folha-desenhada.ts`, `gerar-foto.fixture.ts`, `conjunto-gerado.ts`) têm bloco porque o gerador é o instrumento da prova: sem o teste dele, um desenho errado passaria por "o leitor leu o que o gerador desenhou".

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/bolinhas.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/bolinhas.test.ts
-if (fracaoEscura <= BOLINHA_VAZIA_ATE) return 'vazia'
+if (fracaoEscura < BOLINHA_VAZIA_ATE) return 'vazia'
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/bolinhas.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/bolinhas.test.ts
-if (fracaoEscura >= BOLINHA_PREENCHIDA_DESDE) return 'preenchida'
+if (fracaoEscura > BOLINHA_PREENCHIDA_DESDE) return 'preenchida'
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/bolinhas.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/bolinhas.test.ts
-if (classes.includes('duvida')) return { resultado: 'conferencia' }
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/bolinhas.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/bolinhas.test.ts
-const preenchidas = classes.flatMap((classe, i) => (classe === 'preenchida' ? [i] : []))
+const preenchidas = classes.flatMap((classe, i) => (classe === 'vazia' ? [i] : []))
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/bolinhas.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/bolinhas.test.ts
-if (preenchidas.length === 0) return { resultado: 'branco' }
+if (false) return { resultado: 'branco' }
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/bolinhas.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/bolinhas.test.ts
-if (preenchidas.length > 1 || unica === undefined) return { resultado: 'conferencia' }
+if (unica === undefined) return { resultado: 'conferencia' }
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/bolinhas.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/bolinhas.test.ts
-if (dx * dx + dy * dy <= medida * medida) saida.push([dx, dy])
+saida.push([dx, dy])
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/bolinhas.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/bolinhas.test.ts
-if (x >= 0 && y >= 0 && x < largura && y < altura) tintaTotal += tinta[y * largura + x] as number
+if (true && y >= 0 && x < largura && y < altura) tintaTotal += tinta[y * largura + x] as number
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/bolinhas.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/bolinhas.test.ts
-if (x >= 0 && y >= 0 && x < largura && y < altura) tintaTotal += tinta[y * largura + x] as number
+if (x >= 0 && true && x < largura && y < altura) tintaTotal += tinta[y * largura + x] as number
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/bolinhas.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/bolinhas.test.ts
-if (x >= 0 && y >= 0 && x < largura && y < altura) tintaTotal += tinta[y * largura + x] as number
+if (x >= 0 && y >= 0 && true && y < altura) tintaTotal += tinta[y * largura + x] as number
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/bolinhas.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/bolinhas.test.ts
-if (x >= 0 && y >= 0 && x < largura && y < altura) tintaTotal += tinta[y * largura + x] as number
+if (x >= 0 && y >= 0 && x < largura && true) tintaTotal += tinta[y * largura + x] as number
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/constantes.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/bolinhas.test.ts
-export const BOLINHA_VAZIA_ATE = 0.15
+export const BOLINHA_VAZIA_ATE = 0.2
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/constantes.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/bolinhas.test.ts
-export const BOLINHA_PREENCHIDA_DESDE = 0.65
+export const BOLINHA_PREENCHIDA_DESDE = 0.6
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/constantes.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/bolinhas.test.ts
-export const BOLINHA_PREENCHIDA_DESDE = 0.65
+export const BOLINHA_PREENCHIDA_DESDE = 0.55
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/constantes.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/bolinhas.test.ts
-export const PISO_DA_PREENCHIDA = 0.6
+export const PISO_DA_PREENCHIDA = 0.5
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/constantes.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/bolinhas.test.ts
-export const RAIO_DA_MEDIDA_EM_RAZAO_DO_RAIO = 0.6
+export const RAIO_DA_MEDIDA_EM_RAZAO_DO_RAIO = 0.9
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/constantes.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/leitor.test.ts
-export const LUZ_MINIMA_DA_FOLHA = 90
+export const LUZ_MINIMA_DA_FOLHA = 150
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/constantes.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/leitor.test.ts
-export const LUZ_MINIMA_DA_FOLHA = 90
+export const LUZ_MINIMA_DA_FOLHA = 40
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/constantes.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/leitor-folha.worker.test.ts
-export const LADO_MAIOR_DO_BITMAP_PX = 1280
+export const LADO_MAIOR_DO_BITMAP_PX = 2000
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/tinta.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/marcas-de-canto.test.ts
-export const COBERTURA_DE_TINTA = 128
+export const COBERTURA_DE_TINTA = 200
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/marcas-de-canto.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/marcas-de-canto.test.ts
-return [x > 0 ? p - 1 : -1, x < largura - 1 ? p + 1 : -1, y > 0 ? p - largura : -1, y < altura - 1 ? p + largura : -1]
+return [p - 1, x < largura - 1 ? p + 1 : -1, y > 0 ? p - largura : -1, y < altura - 1 ? p + largura : -1]
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/marcas-de-canto.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/marcas-de-canto.test.ts
-return [x > 0 ? p - 1 : -1, x < largura - 1 ? p + 1 : -1, y > 0 ? p - largura : -1, y < altura - 1 ? p + largura : -1]
+return [x > 0 ? p - 1 : -1, p + 1, y > 0 ? p - largura : -1, y < altura - 1 ? p + largura : -1]
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/marcas-de-canto.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/marcas-de-canto.test.ts
-if (v < 0 || !isTinta(tinta, v) || visitado[v] === 1) continue
+if (v < 0 || visitado[v] === 1) continue
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/marcas-de-canto.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/marcas-de-canto.test.ts
falha: toBeUndefined()
-if (bloco.area < minimo || bloco.area > maximo) return false
+if (bloco.area > maximo) return false
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/marcas-de-canto.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/marcas-de-canto.test.ts
falha: toBeUndefined()
-if (bloco.area < minimo || bloco.area > maximo) return false
+if (bloco.area < minimo) return false
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/marcas-de-canto.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/marcas-de-canto.test.ts
falha: toBeUndefined()
-if (solidez < SOLIDEZ_MINIMA || solidez > SOLIDEZ_MAXIMA) return false
+if (solidez < SOLIDEZ_MINIMA) return false
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/marcas-de-canto.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/marcas-de-canto.test.ts
-if (p.x + p.y < (ordenados[primeiro] as Ponto).x + (ordenados[primeiro] as Ponto).y) primeiro = i
+if (p.x + p.y > (ordenados[primeiro] as Ponto).x + (ordenados[primeiro] as Ponto).y) primeiro = i
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/marcas-de-canto.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/marcas-de-canto.test.ts
falha: toBeUndefined()
-if (vetorial === 0 || (sinal !== 0 && Math.sign(vetorial) !== sinal)) return 0
+if ((sinal !== 0 && Math.sign(vetorial) !== sinal)) return 0
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/marcas-de-canto.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/marcas-de-canto.test.ts
falha: toBeUndefined()
-if (vetorial === 0 || (sinal !== 0 && Math.sign(vetorial) !== sinal)) return 0
+if (vetorial === 0) return 0
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/marcas-de-canto.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/marcas-de-canto.test.ts
-if (vetorial === 0 || (sinal !== 0 && Math.sign(vetorial) !== sinal)) return 0
+if (vetorial === 0 || (true && Math.sign(vetorial) !== sinal)) return 0
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/marcas-de-canto.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/marcas-de-canto.test.ts
-if (vetorial === 0 || (sinal !== 0 && Math.sign(vetorial) !== sinal)) return 0
+if (vetorial === 0 || (sinal !== 0 && true)) return 0
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/marcas-de-canto.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/marcas-de-canto.test.ts
falha: toBeUndefined()
-if (Math.max(...areas) > RAZAO_MAXIMA_ENTRE_AREAS * Math.min(...areas)) continue
+if (false) continue
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/marcas-de-canto.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/marcas-de-canto.test.ts
-if (area > areaDoMelhor) {
+if (area < areaDoMelhor) {
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/homografia.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/homografia.test.ts
-if (Math.abs((m[linha] as number[])[coluna] as number) > Math.abs((m[pivo] as number[])[coluna] as number)) pivo = linha
+if (Math.abs((m[linha] as number[])[coluna] as number) < Math.abs((m[pivo] as number[])[coluna] as number)) pivo = linha
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/homografia.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/homografia.test.ts
falha: toBeUndefined()
-if (Math.abs((m[pivo] as number[])[coluna] as number) < 1e-12) return undefined
+if (false) return undefined
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/homografia.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/homografia.test.ts
-if (linha === coluna) continue
+if (false) continue
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/imagem.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/imagem.test.ts
-if (soma >= alvo) return nivel
+if (soma > alvo) return nivel
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/cinza-da-folha.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/cinza-da-folha.test.ts
falha: toThrow(RangeError)
-if (bolinha === undefined) throw new RangeError(`a folha não tem a linha ${String(linha)}`)
+if (false) throw new RangeError(`a folha não tem a linha ${String(linha)}`)
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/leitor.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/leitor.test.ts
-if (lido !== null && lido.data !== '') return lido.data
+if (true && lido.data !== '') return lido.data
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/leitor.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/leitor.test.ts
-if (lido !== null && lido.data !== '') return lido.data
+if (lido !== null && true) return lido.data
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/leitor.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/leitor.test.ts
-const recorte = leitura.resultado === 'conferencia' ? { recorte: recortarDaFolha(imagem, h, faixaDaLinha(geometria, posicao), PX_POR_MM_DO_RECORTE) } : {}
+const recorte = leitura.resultado === 'letra' ? { recorte: recortarDaFolha(imagem, h, faixaDaLinha(geometria, posicao), PX_POR_MM_DO_RECORTE) } : {}
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/leitor.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/leitor.test.ts
-if (luzDoPapel(imagem) < LUZ_MINIMA_DA_FOLHA) return naoLida('mais_luz')
+if (false) return naoLida('mais_luz')
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/leitor.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/leitor.test.ts
-if (marcas === undefined) return naoLida('folha_inteira')
+if (false) return naoLida('folha_inteira')
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/leitor.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/leitor.test.ts
-if (h !== undefined && codigo !== undefined) return { tipo: 'lida', codigo, questoes: readQuestoes(imagem, tinta, h, geometria) }
+if (h !== undefined && true) return { tipo: 'lida', codigo: codigo as string, questoes: readQuestoes(imagem, tinta, h, geometria) }
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/confirmador-de-quadros.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/confirmador-de-quadros.test.ts
falha: toBeUndefined()
-if (leitura.tipo !== 'lida') return undefined
+if (false) return undefined
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/confirmador-de-quadros.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/confirmador-de-quadros.test.ts
falha: toBeUndefined()
-const questoes = leitura.questoes.map((q) => (q.leitura.resultado === 'letra' ? q.leitura.letra : q.leitura.resultado === 'branco' ? '-' : '?'))
+const questoes = leitura.questoes.map((q) => (q.leitura.resultado === 'letra' ? q.leitura.letra : q.leitura.resultado === 'branco' ? '?' : '?'))
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/confirmador-de-quadros.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/confirmador-de-quadros.test.ts
falha: toBeUndefined()
-if (atual === undefined) {
+if (false) {
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/confirmador-de-quadros.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/confirmador-de-quadros.test.ts
falha: toBeUndefined()
-if (atual === this.emitida) return undefined
+if (false) return undefined
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/confirmador-de-quadros.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/confirmador-de-quadros.test.ts
-this.emitida = confirmada ? atual : undefined
+this.emitida = atual
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/confirmador-de-quadros.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/confirmador-de-quadros.test.ts
falha: toBeUndefined()
-return confirmada ? leitura : undefined
+return leitura
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/processar-pedido.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/processar-pedido.test.ts
-return leitura.tipo === 'lida' ? { tipo: 'lida', id, codigo: leitura.codigo, questoes: leitura.questoes } : { tipo: 'nao_lida', id, aviso: leitura.aviso }
+return leitura.tipo !== 'lida' ? { tipo: 'lida', id, codigo: '', questoes: [] } : { tipo: 'nao_lida', id, aviso: 'mais_luz' }
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/processar-pedido.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/processar-pedido.test.ts
-if (pedido.origem === 'foto') return resposta(pedido.id, leitura)
+if (false) return resposta(pedido.id, leitura)
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/processar-pedido.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/processar-pedido.test.ts
-if (confirmada !== undefined) return resposta(pedido.id, confirmada)
+if (false) return resposta(pedido.id, confirmada)
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/processar-pedido.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/processar-pedido.test.ts
-return leitura.tipo === 'lida' ? { tipo: 'aguardando', id: pedido.id } : resposta(pedido.id, leitura)
+return { tipo: 'aguardando', id: pedido.id }
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/abrir-leitor.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/abrir-leitor.test.ts
-trabalhador.postMessage(pedido, fonte instanceof Blob ? [] : [fonte])
+trabalhador.postMessage(pedido, [fonte])
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/leitor-folha.worker.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/leitor-folha.worker.test.ts
falha: not.toHaveBeenCalled()
-const original = fonte instanceof Blob ? await createImageBitmap(fonte, { resizeWidth: LADO_MAIOR_DO_BITMAP_PX, resizeQuality: 'medium' }) : fonte
+const original = await createImageBitmap(fonte as Blob)
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/folha-desenhada.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/gerar-foto.fixture.test.ts
-const cheia = marca.fracao >= FRACAO_DA_BOLINHA_CHEIA && marca.forma === undefined
+const cheia = true && marca.forma === undefined
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/folha-desenhada.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/gerar-foto.fixture.test.ts
falha: toThrow(RangeError)
-const cheia = marca.fracao >= FRACAO_DA_BOLINHA_CHEIA && marca.forma === undefined
+const cheia = marca.fracao >= FRACAO_DA_BOLINHA_CHEIA && true
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/folha-desenhada.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/gerar-foto.fixture.test.ts
-const de = marca.forma === 'rasura' ? RASURA_DESENHADA_DE : DUVIDA_DESENHADA_DE
+const de = marca.forma !== 'rasura' ? RASURA_DESENHADA_DE : DUVIDA_DESENHADA_DE
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/folha-desenhada.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/gerar-foto.fixture.test.ts
-const duvida = marca.fracao >= de && marca.fracao <= DUVIDA_DESENHADA_ATE
+const duvida = true && marca.fracao <= DUVIDA_DESENHADA_ATE
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/folha-desenhada.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/gerar-foto.fixture.test.ts
-const duvida = marca.fracao >= de && marca.fracao <= DUVIDA_DESENHADA_ATE
+const duvida = marca.fracao >= de && true
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/folha-desenhada.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/gerar-foto.fixture.test.ts
-if (!cheia && !duvida) throw new RangeError(`o gerador não desenha a fração ${String(marca.fracao)}`)
+if (true && !duvida) throw new RangeError(`o gerador não desenha a fração ${String(marca.fracao)}`)
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/folha-desenhada.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/gerar-foto.fixture.test.ts
-if (!cheia && !duvida) throw new RangeError(`o gerador não desenha a fração ${String(marca.fracao)}`)
+if (!cheia && true) throw new RangeError(`o gerador não desenha a fração ${String(marca.fracao)}`)
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/folha-desenhada.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/gerar-foto.fixture.test.ts
-if (unica === undefined) return { resultado: 'branco' }
+if (false) return { resultado: 'branco' }
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/folha-desenhada.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/gerar-foto.fixture.test.ts
-return soCheias && questao.length === 1 ? { resultado: 'letra', alternativa: unica.alternativa } : { resultado: 'conferencia' }
+return true && questao.length === 1 ? { resultado: 'letra', alternativa: unica.alternativa } : { resultado: 'conferencia' }
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/folha-desenhada.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/gerar-foto.fixture.test.ts
-return soCheias && questao.length === 1 ? { resultado: 'letra', alternativa: unica.alternativa } : { resultado: 'conferencia' }
+return soCheias && true ? { resultado: 'letra', alternativa: unica.alternativa } : { resultado: 'conferencia' }
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/folha-desenhada.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/gerar-foto.fixture.test.ts
-if (area < f) baixo = s
+if (area > f) baixo = s
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/conjunto-gerado.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/conjunto-gerado.test.ts › são 120 boas
-const grupo = indice < FOLHAS_BOAS_DO_CONJUNTO ? 'boa' : 'duvida'
+const grupo = indice <= FOLHAS_BOAS_DO_CONJUNTO ? 'boa' : 'duvida'
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/conjunto-gerado.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/conjunto-gerado.test.ts › são 120 boas
-if (grupo === 'duvida') {
+if (false) {
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/conjunto-gerado.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/conjunto-gerado.test.ts › as 80 com dúvida cobrem
-if (tipo === 0) return [{ alternativa: primeira, fracao: 1 }, { alternativa: outraAlternativa(primeira, sorteador), fracao: 1 }]
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/conjunto-gerado.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/conjunto-gerado.test.ts › as 80 com dúvida cobrem
-if (tipo === 1) return [fraca()]
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/conjunto-gerado.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/conjunto-gerado.test.ts › as 80 com dúvida cobrem
-if (tipo === 2) return [{ alternativa: primeira, fracao: 1 }, { alternativa: outraAlternativa(primeira, sorteador), fracao: sorteador.entre(DUVIDA_DESENHADA_DE, DUVIDA_DESENHADA_ATE) }]
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/folha-desenhada.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/leitor.test.ts
-export const dentro = (x: number, y: number, r: RetanguloEmMm): boolean => x >= r.x && x < r.x + r.largura && y >= r.y && y < r.y + r.altura
+export const dentro = (x: number, y: number, r: RetanguloEmMm): boolean => x >= r.x && true && y >= r.y && y < r.y + r.altura
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/folha-desenhada.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/leitor.test.ts
-export const dentro = (x: number, y: number, r: RetanguloEmMm): boolean => x >= r.x && x < r.x + r.largura && y >= r.y && y < r.y + r.altura
+export const dentro = (x: number, y: number, r: RetanguloEmMm): boolean => x >= r.x && x < r.x + r.largura && true && y < r.y + r.altura
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/folha-desenhada.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/leitor.test.ts
-export const dentro = (x: number, y: number, r: RetanguloEmMm): boolean => x >= r.x && x < r.x + r.largura && y >= r.y && y < r.y + r.altura
+export const dentro = (x: number, y: number, r: RetanguloEmMm): boolean => x >= r.x && x < r.x + r.largura && y >= r.y && true
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/folha-desenhada.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/leitor.test.ts
-return r <= raio * 1.25 && (a < pintada.espessuraDaRasura / 2 || b < pintada.espessuraDaRasura / 2)
+return r <= raio * 1.25 && true
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/folha-desenhada.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/gerar-foto.fixture.test.ts
-return r <= raio * 1.25 && (a < pintada.espessuraDaRasura / 2 || b < pintada.espessuraDaRasura / 2)
+return r <= raio * 1.25 && (false || b < pintada.espessuraDaRasura / 2)
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/folha-desenhada.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/gerar-foto.fixture.test.ts
-return r <= raio * 1.25 && (a < pintada.espessuraDaRasura / 2 || b < pintada.espessuraDaRasura / 2)
+return r <= raio * 1.25 && (a < pintada.espessuraDaRasura / 2 || false)
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/folha-desenhada.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/gerar-foto.fixture.test.ts
-return r <= raio && dx * pintada.cosAngulo + dy * pintada.senAngulo < pintada.corte
+return true && dx * pintada.cosAngulo + dy * pintada.senAngulo < pintada.corte
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/folha-desenhada.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/leitor.test.ts
-return r <= raio && dx * pintada.cosAngulo + dy * pintada.senAngulo < pintada.corte
+return r <= raio && true
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/folha-desenhada.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/leitor.test.ts
-if (pintada !== undefined && grafiteDaMarca(pintada, dx, dy, r, raio)) return GRAFITE
+if (true && grafiteDaMarca(pintada, dx, dy, r, raio)) return GRAFITE
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/folha-desenhada.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/leitor.test.ts
-if (pintada !== undefined && grafiteDaMarca(pintada, dx, dy, r, raio)) return GRAFITE
+if (pintada !== undefined && true) return GRAFITE
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/folha-desenhada.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/leitor.test.ts
-if (i !== modelo.semCanto && dentro(x, y, geometria.marcasDeCanto[i] as RetanguloEmMm)) return TINTA_IMPRESSA
+if (true && dentro(x, y, geometria.marcasDeCanto[i] as RetanguloEmMm)) return TINTA_IMPRESSA
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/folha-desenhada.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/leitor.test.ts
-if (i !== modelo.semCanto && dentro(x, y, geometria.marcasDeCanto[i] as RetanguloEmMm)) return TINTA_IMPRESSA
+if (i !== modelo.semCanto && true) return TINTA_IMPRESSA
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/folha-desenhada.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/leitor.test.ts
-if (dentro(x, y, geometria.qr)) {
+if (false) {
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/folha-desenhada.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/leitor.test.ts
-if (x >= bx && x < bx + (blocos[i + 2] as number) && y >= by && y < by + (blocos[i + 3] as number)) return true
+if (x >= bx && true && y >= by && y < by + (blocos[i + 3] as number)) return true
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/folha-desenhada.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/leitor.test.ts
-if (x >= bx && x < bx + (blocos[i + 2] as number) && y >= by && y < by + (blocos[i + 3] as number)) return true
+if (x >= bx && x < bx + (blocos[i + 2] as number) && true && y < by + (blocos[i + 3] as number)) return true
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/folha-desenhada.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/leitor.test.ts
-if (x >= bx && x < bx + (blocos[i + 2] as number) && y >= by && y < by + (blocos[i + 3] as number)) return true
+if (x >= bx && x < bx + (blocos[i + 2] as number) && y >= by && true) return true
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/folha-desenhada.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/leitor.test.ts
-if (linha0 < 0 || linha0 >= geometria.linhas) return undefined
+if (false || linha0 >= geometria.linhas) return undefined
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/folha-desenhada.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/leitor.test.ts
-if (linha0 < 0 || linha0 >= geometria.linhas) return undefined
+if (linha0 < 0 || false) return undefined
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/folha-desenhada.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/leitor.test.ts
-if (doQuadro !== undefined) return doQuadro
+if (false) return doQuadro
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/gerar-foto.fixture.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/gerar-foto.fixture.test.ts
-if (!emCimaDoQr) return cinzaDaFolha(modelo, centro.x, centro.y)
+if (false) return cinzaDaFolha(modelo, centro.x, centro.y)
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/gerar-foto.fixture.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/gerar-foto.fixture.test.ts
-const perspectiva = deformacao.perspectiva ?? 0
+const perspectiva = deformacao.perspectiva ?? 0.2
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/gerar-foto.fixture.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/gerar-foto.fixture.test.ts
-const giro = ((deformacao.rotacaoGraus ?? 0) * Math.PI) / 180
+const giro = ((deformacao.rotacaoGraus ?? 5) * Math.PI) / 180
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/gerar-foto.fixture.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/gerar-foto.fixture.test.ts
-const comprimento = horizontal ? largura : altura
+const comprimento = horizontal ? altura : largura
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/gerar-foto.fixture.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/gerar-foto.fixture.test.ts
-const linhas = horizontal ? altura : largura
+const linhas = horizontal ? largura : altura
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/gerar-foto.fixture.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/gerar-foto.fixture.test.ts
-if (k < 0 || k >= comprimento) continue
+if (k >= comprimento) continue
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/gerar-foto.fixture.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/gerar-foto.fixture.test.ts
-if (k < 0 || k >= comprimento) continue
+if (k < 0) continue
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/gerar-foto.fixture.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/gerar-foto.fixture.test.ts
-soma += entrada[horizontal ? linha * largura + k : k * largura + linha] as number
+soma += entrada[horizontal ? k * largura + linha : linha * largura + k] as number
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/gerar-foto.fixture.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/gerar-foto.fixture.test.ts
-saida[horizontal ? linha * largura + i : i * largura + linha] = soma / n
+saida[horizontal ? i * largura + linha : linha * largura + i] = soma / n
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/gerar-foto.fixture.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/gerar-foto.fixture.test.ts
-const sombra = deformacao.sombra ?? 0
+const sombra = deformacao.sombra ?? 0.3
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/gerar-foto.fixture.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/gerar-foto.fixture.test.ts
-const luz = deformacao.luz ?? 1
+const luz = deformacao.luz ?? 0.5
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/gerar-foto.fixture.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/gerar-foto.fixture.test.ts
-const largura = pedido.larguraPx ?? LARGURA_PADRAO_PX
+const largura = pedido.larguraPx ?? 800
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/gerar-foto.fixture.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/gerar-foto.fixture.test.ts
-const altura = pedido.alturaPx ?? ALTURA_PADRAO_PX
+const altura = pedido.alturaPx ?? 1000
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/gerar-foto.fixture.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/gerar-foto.fixture.test.ts
falha: toThrow(RangeError)
-if (inversa === undefined) throw new RangeError('a deformação não forma um quadrilátero')
+if (false) throw new RangeError('a deformação não forma um quadrilátero')
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/gerar-foto.fixture.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/gerar-foto.fixture.test.ts
-const pixels = comRuido(desfocar(bruta, largura, altura, deformacao.desfoque ?? 0), deformacao.ruido ?? 0, sorteador)
+const pixels = comRuido(desfocar(bruta, largura, altura, deformacao.desfoque ?? 1), deformacao.ruido ?? 0, sorteador)
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/gerar-foto.fixture.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/gerar-foto.fixture.test.ts
-const pixels = comRuido(desfocar(bruta, largura, altura, deformacao.desfoque ?? 0), deformacao.ruido ?? 0, sorteador)
+const pixels = comRuido(desfocar(bruta, largura, altura, deformacao.desfoque ?? 0), deformacao.ruido ?? 6, sorteador)
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/folha-desenhada.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/gerar-foto.fixture.test.ts
-for (const marca of questao) pintadas.set(i * 4 + marca.alternativa, pintar(marca, (geometria.bolinhas[0] as BolinhaDaFolha).raio, sorteador))
+for (const marca of questao) pintadas.set(i * 4 + marca.alternativa, pintar(marca, 1, sorteador))
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/folha-desenhada.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/folha-desenhada.test.ts
-return { geometria, modulos: semQr ? [] : modulosDoQr(codigo), semCanto, pintadas, textos: Float64Array.from(blocosDeTexto(geometria).flat()) }
+return { geometria, modulos: modulosDoQr(codigo), semCanto, pintadas, textos: Float64Array.from(blocosDeTexto(geometria).flat()) }
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/folha-desenhada.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/folha-desenhada.test.ts
-if (pintada.rasura) return noXDaRasura(pintada, dx, dy, r, raio)
+if (false) return noXDaRasura(pintada, dx, dy, r, raio)
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/folha-desenhada.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/folha-desenhada.test.ts
-if (pintada.fracao >= FRACAO_DA_BOLINHA_CHEIA) return r <= raio * 0.95
+if (pintada.fracao >= FRACAO_DA_BOLINHA_CHEIA) return r <= raio * 0.5
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/folha-desenhada.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/folha-desenhada.test.ts
-return Math.abs(r - raio) <= TRACO_DO_CONTORNO_MM / 2 ? CONTORNO : undefined
+return undefined
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/folha-desenhada.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/folha-desenhada.test.ts
-return modelo.modulos[linha]?.[coluna] === true ? TINTA_IMPRESSA : PAPEL
+return PAPEL
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/folha-desenhada.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/folha-desenhada.test.ts
-if (Math.floor(x * 1.6) % 5 === 0) return false
+if (false) return false
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/folha-desenhada.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/folha-desenhada.test.ts
-if (noTexto(modelo.textos, x, y)) return GRAFITE
+if (false) return GRAFITE
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/folha-desenhada.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/folha-desenhada.test.ts
-return cinzaDaGrade(modelo, x, y) ?? PAPEL
+return PAPEL
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/confirmador-de-quadros.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/confirmador-de-quadros.test.ts
-this.anterior = confirmada ? undefined : atual
+this.anterior = undefined
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/conjunto-gerado.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/conjunto-gerado.test.ts
-return sorteador.proximo() < 0.15 ? [] : [{ alternativa: letra(sorteador), fracao: 1 }]
+return [{ alternativa: letra(sorteador), fracao: 1 }]
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/conjunto-gerado.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/conjunto-gerado.test.ts
-sombra: sorteador.proximo() < 0.5 ? sorteador.entre(0.1, 0.5) : 0,
+sombra: 0,
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/conjunto-gerado.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/conjunto-gerado.test.ts
-desfoque: sorteador.proximo() < 0.5 ? 1 : 0,
+desfoque: 0,
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/conjunto-gerado.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/conjunto-gerado.test.ts
-if (!questoesDeDuvida.includes(posicao + 1)) questoesDeDuvida.push(posicao + 1)
+questoesDeDuvida.push(posicao + 1)
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/gerar-foto.fixture.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/gerar-foto.fixture.test.ts
-if (raio <= 0) return valores
+if (raio <= 0) return new Float32Array(valores.length)
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/gerar-foto.fixture.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/gerar-foto.fixture.test.ts
-for (let i = 0; i < pixels.length; i += 1) pixels[i] = Math.round((valores[i] as number) + (desvio > 0 ? sorteador.normal() * desvio : 0))
+for (let i = 0; i < pixels.length; i += 1) pixels[i] = Math.round((valores[i] as number) + (desvio > 0 ? sorteador.normal() * desvio : 20))
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/gerar-foto.fixture.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/gerar-foto.fixture.test.ts
-const deformacao = pedido.deformacao ?? {}
+const deformacao = pedido.deformacao ?? { sombra: 0.5 }
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/homografia.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/homografia.test.ts
-return h === undefined ? undefined : (h as unknown as Homografia)
+return undefined
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/leitor-folha.worker.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/leitor-folha.worker.test.ts
-if (contexto === null) throw new SemCanvasNoWorker()
+if (contexto !== null) throw new SemCanvasNoWorker()
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/leitor.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/leitor.test.ts
-const codigo = h === undefined ? undefined : readCodigo(imagem, h, geometria)
+const codigo = undefined
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/folha-desenhada.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/folha-desenhada.test.ts
-export const dentro = (x: number, y: number, r: RetanguloEmMm): boolean => x >= r.x && x < r.x + r.largura && y >= r.y && y < r.y + r.altura
+export const dentro = (x: number, y: number, r: RetanguloEmMm): boolean => true && x < r.x + r.largura && y >= r.y && y < r.y + r.altura
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/folha-desenhada.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/folha-desenhada.test.ts
-export const dentro = (x: number, y: number, r: RetanguloEmMm): boolean => x >= r.x && x < r.x + r.largura && y >= r.y && y < r.y + r.altura
+export const dentro = (x: number, y: number, r: RetanguloEmMm): boolean => x >= r.x && true && y >= r.y && y < r.y + r.altura
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/folha-desenhada.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/folha-desenhada.test.ts
-export const dentro = (x: number, y: number, r: RetanguloEmMm): boolean => x >= r.x && x < r.x + r.largura && y >= r.y && y < r.y + r.altura
+export const dentro = (x: number, y: number, r: RetanguloEmMm): boolean => x >= r.x && x < r.x + r.largura && true && y < r.y + r.altura
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/folha-desenhada.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/folha-desenhada.test.ts
-export const dentro = (x: number, y: number, r: RetanguloEmMm): boolean => x >= r.x && x < r.x + r.largura && y >= r.y && y < r.y + r.altura
+export const dentro = (x: number, y: number, r: RetanguloEmMm): boolean => x >= r.x && x < r.x + r.largura && y >= r.y && true
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/folha-desenhada.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/folha-desenhada.test.ts
-return r <= raio * 1.25 && (a < pintada.espessuraDaRasura / 2 || b < pintada.espessuraDaRasura / 2)
+return true && (a < pintada.espessuraDaRasura / 2 || b < pintada.espessuraDaRasura / 2)
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/folha-desenhada.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/folha-desenhada.test.ts
-if (x >= bx && x < bx + (blocos[i + 2] as number) && y >= by && y < by + (blocos[i + 3] as number)) return true
+if (true && x < bx + (blocos[i + 2] as number) && y >= by && y < by + (blocos[i + 3] as number)) return true
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/folha-desenhada.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/folha-desenhada.test.ts
-if (x < 0 || y < 0 || x >= LARGURA_DA_FOLHA_MM || y >= ALTURA_DA_FOLHA_MM) return MESA
+if (false || y < 0 || x >= LARGURA_DA_FOLHA_MM || y >= ALTURA_DA_FOLHA_MM) return MESA
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/folha-desenhada.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/folha-desenhada.test.ts
-if (x < 0 || y < 0 || x >= LARGURA_DA_FOLHA_MM || y >= ALTURA_DA_FOLHA_MM) return MESA
+if (x < 0 || false || x >= LARGURA_DA_FOLHA_MM || y >= ALTURA_DA_FOLHA_MM) return MESA
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/folha-desenhada.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/folha-desenhada.test.ts
-if (x < 0 || y < 0 || x >= LARGURA_DA_FOLHA_MM || y >= ALTURA_DA_FOLHA_MM) return MESA
+if (x < 0 || y < 0 || false || y >= ALTURA_DA_FOLHA_MM) return MESA
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/folha-desenhada.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/folha-desenhada.test.ts
-if (x < 0 || y < 0 || x >= LARGURA_DA_FOLHA_MM || y >= ALTURA_DA_FOLHA_MM) return MESA
+if (x < 0 || y < 0 || x >= LARGURA_DA_FOLHA_MM || false) return MESA
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/marcas-de-canto.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/marcas-de-canto.test.ts
falha: toBeUndefined()
-return meio + desvio <= ANISOTROPIA_MAXIMA * (meio - desvio)
+return true
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/processar-pedido.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/processar-pedido.test.ts
-let leitura: ResultadoDaLeitura
-try {
-leitura = readFolha(await decodificar(pedido.fonte), pedido.geometria)
-} catch {
-return { tipo: 'ilegivel', id: pedido.id }
-}
+let leitura: ResultadoDaLeitura
+let imagem: ImagemCinza
+try {
+imagem = await decodificar(pedido.fonte)
+} catch {
+return { tipo: 'ilegivel', id: pedido.id }
+}
+leitura = readFolha(imagem, pedido.geometria)
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/constantes.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/conjunto-gerado.test.ts › ao menos 90% das 120 boas
-export const BOLINHA_PREENCHIDA_DESDE = 0.65
+export const BOLINHA_PREENCHIDA_DESDE = 1
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/tinta.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/leitor.test.ts › lápis fraco
-const TINTA_PLENA_EM_RAZAO_DO_PAPEL = 0.22
+const TINTA_PLENA_EM_RAZAO_DO_PAPEL = 0.4
```

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| Implementador, plano | O leitor lê a foto num `OffscreenCanvas` 2D dentro do worker, que o Safari só tem a partir da 16.4, e o alvo do build é `safari15.4` | a calibração da 19.0 e a tela da 15.0 decidem se o fallback (decodificar na thread principal) vale; sem o canvas o worker responde `ilegivel` e a tela cai em "Escolher fotos" |
| privacy-guardian (1ª) e revisor-geral (1ª) | A guarda de EXIF (`sem-exif-nas-fotos.test.ts`) acusa só o APP1 `Exif\0\0`. O XMP (APP1 `http://ns.adobe.com/xap/1.0/`) pode trazer GPS e o segmento COM (`FF FE`) pode trazer texto livre: "Antes das 24 fotos reais da 19.0 entrarem no repositório público, vale acusar também o XMP com `GPS` e o COM, ou exigir que a foto entre reescrita só com JFIF." | `19_task.md`, 19.2 (traz as 24 fotos reais a `__fixtures__/`): mudar a guarda muda o que ela reprova, e a 14.0 não tem foto de celular que a prove; o risco é a localização de quem fotografou, e não dado de aluno |
| conformidade-reviewer (1ª) | `docs/regulacao.md` não fala da prova no papel: "uma linha dizendo que a leitura óptica é determinística (D83) e que a nota passa pela conferência e pelo lote (D33, D56) ajudaria o dossiê de conformidade (D61) a responder à escola." | `TODO.md`: `docs/regulacao.md` não é arquivo desta tarefa; o dossiê (D61) é de outra |
| test-engineer (1ª) | O `--faltando` não lista `return` com comparação booleana (a linha da anisotropia passou sem bloco). | Retro da spec: `tools/processo/mutacoes.ts` não é arquivo desta tarefa; o item 2 cobre a linha |
| tenancy-guardian (2ª) | `15_task.md:27-28`: o texto copiado diz que o repository busca a folha por "`escolaId` do contexto mais o código" e deixou de fora o `anoLetivoId`: "Se a folha estiver ligada a uma avaliação que varia por ano letivo, a 15.0 deve aplicar também o `anoLetivoId` tirado do token." | `15_task.md` (a própria 15.0, que escreve a rota e o repository) |
| revisor-geral (2ª) | `leitor-folha.worker.ts:28`: só `resizeWidth` também amplia a foto com menos de 1280 px de largura; "Vale a 19.0 conferir com foto pequena real. Outra saída é só reduzir quando a origem for maior." | `19_task.md`: as 24 fotos reais medem o RF10; a 14.0 não tem foto de celular que mostre o efeito |
| revisor-geral (2ª) | A 19.0 deveria anotar a ordem entre orientação do EXIF e redimensionamento no Chrome do ChromeOS e do Android, com uma foto em pé de verdade. | `19_task.md`: precisa de foto real em pé |
| revisor-geral (2ª) | O bloco de mutação de `processar-pedido.ts` troca o trecho inteiro pela versão antiga; seria mais legível tirar o `readFolha` do `try`, numa linha. | Recusada: o mutante funciona e é vermelho; só estilo |
| infra-guardian (2ª) | O `resizeWidth` fixo amplia a foto pequena, e a foto em pé abre com mais de 1280 px de altura (1280 × 1707, perto de 8,7 MB). "Se prejudicar, a solução é escolher `resizeWidth` ou `resizeHeight` pelas dimensões." | `19_task.md`, junto com as duas linhas acima |
| infra-guardian (2ª) | O `.then` do listener de `message` em `leitor-folha.worker.ts` continua sem `.catch`; "Hoje nada fora do `try` lança". | `TODO.md`: sem caso que lance hoje; entra se alguém puser código novo fora do `try` |
| privacy-guardian (2ª) | O destino do XMP com GPS e do COM é `19_task.md` 19.2, mas o `19_task.md` não foi alterado: "vale escrever em 19.2 uma de duas coisas: que a guarda passa a acusar também o XMP com `GPS` e o segmento COM, ou que toda foto entra reescrita só com JFIF." | `19_task.md`, 19.2 (acrescentar a linha ao copiar esta tabela, para o destino não ficar só no documento da 14.0) |
| privacy-guardian (2ª) | `foto-em-jpeg.test.ts:91` grava em `__fixtures__/` por variável de ambiente (`REFAZER_FIXTURE=1`); a guarda `sem-exif-nas-fotos.test.ts` precisa continuar cobrindo a pasta. | Recusada: a guarda já lê a pasta real (`› as fotos de verdade de __fixtures__/`) e o conteúdo é sintético |
| conformidade-reviewer (2ª) | O destino `TODO.md` da recomendação sobre `docs/regulacao.md` (rodada 1) não tem a entrada: "(prova-no-papel, 14.0, conformidade-reviewer, 1ª) `docs/regulacao.md`: dizer que a leitura óptica da prova no papel é determinística, sem IA (D83), e que a nota passa pela conferência e pelo lote (D33, D56). Dono: dossiê de conformidade (D61)", na seção "Da prova no papel (F6b)". | `TODO.md`: acrescentar a linha ao copiar esta tabela |
| conformidade-reviewer (2ª) | A tinta acima de 0,88 do papel vira branco sem conferência (`tinta.ts:9`): "Na 19.0, ao calibrar com as folhas reais, vale conferir que a resposta perdida desse jeito aparece ao professor no lote como "em branco", e não some do que ele vê antes de aprovar." | `19_task.md` (calibração com as folhas reais) |
| test-engineer (2ª) | O comentário de `TINTA_PLENA_EM_RAZAO_DO_PAPEL` em `tinta.ts` diz que "de 0,35 a 0,88 do papel" a bolinha cheia vai à conferência, e o caso de `leitor.test.ts` trata 0,35 como letra (o limite fica perto de 0,49). | `19_task.md`, que calibra `tinta.ts` com as folhas reais e reescreve o comentário junto |
| test-engineer (2ª) | Os casos de 0,35 e 0,5 do lápis fraco ficam colados no limiar de 0,65; qualquer calibração na 19.0 obriga a reescrever o teste. | `19_task.md`: avisar no documento da 19.0 |
| test-engineer (2ª) | O bloco de mutação de `processar-pedido.ts` não tem a linha `falha:`. | Recusada: não é obrigatória |
| test-engineer (2ª) | O `--faltando` não lista `return` com comparação booleana. | Retro da spec (já registrada na rodada 1): `tools/processo/mutacoes.ts` não é arquivo desta tarefa |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-11-29 11:27:44 | 2026-11-29 11:28:09 | `tenancy-guardian` | 1 | APROVADO | a91442fc98ee78303 |
| 2026-11-29 11:27:47 | 2026-11-29 11:28:44 | `conformidade-reviewer` | 1 | APROVADO | a076a45dad1cb141b |
| 2026-11-29 11:27:37 | 2026-11-29 11:29:02 | `privacy-guardian` | 1 | APROVADO | abc371f9d09775698 |
| 2026-11-29 11:27:49 | 2026-11-29 11:29:30 | `infra-guardian` | 1 | APROVADO | a09f902358ab94dfc |
| 2026-11-29 11:27:42 | 2026-11-29 11:30:46 | `revisor-geral` | 1 | REPROVADO | a29603cba82a80c71 |
| 2026-11-29 11:27:39 | 2026-11-29 11:33:02 | `test-engineer` | 1 | REPROVADO | a57ceb77f76ab2c45 |
| 2026-11-29 12:00:26 | 2026-11-29 12:00:41 | `tenancy-guardian` | 2 | APROVADO | a117aa45cca84a310 |
| 2026-11-29 12:00:11 | 2026-11-29 12:00:50 | `revisor-geral` | 2 | APROVADO | afecd4dd0bbca5f00 |
| 2026-11-29 12:00:34 | 2026-11-29 12:01:05 | `infra-guardian` | 2 | APROVADO | a041630de2b820a85 |
| 2026-11-29 12:00:21 | 2026-11-29 12:01:07 | `privacy-guardian` | 2 | APROVADO | a170349916ebf6709 |
| 2026-11-29 12:00:30 | 2026-11-29 12:01:08 | `conformidade-reviewer` | 2 | APROVADO | a6692cdbabb80a31f |
| 2026-11-29 12:00:17 | 2026-11-29 12:01:34 | `test-engineer` | 2 | APROVADO | a220dbef6e7b7bf69 |
