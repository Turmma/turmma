# Tarefa 19.0 — O leitor calibrado nas 18 folhas reais, com a taxa declarada e o tempo do RF10

**Funcionalidade:** prova-no-papel · **Depende de:** 4.0, 14.0
**Subagentes obrigatórios:** `privacy-guardian`, `conformidade-reviewer`, `infra-guardian`, `frontend-reviewer`, `tenancy-guardian` (regra 50.1: o Chromebook a N px)
**Porte:** grande

## Objetivo

O leitor passa nas 18 folhas reais: 0 letra errada sem conferência, as boas sem conferência a 3072 px medidas e declaradas,
conferência nas dúvidas das 15 a 18, e o RF10 medido no celular e no Chromebook.

**Decisões do Joaquim, 30/11:** 18 das 24 fotos; a verdade é a letra do papel. Na parada da 19.6
(`19-resolucao.md`): N = 3072. Na retomada (`19-resolucao-2.md`, Orquestrador na delegação): as constantes saem da varredura
da §5.4 e a taxa é a que ela der, sem mínimo; gerador, rasura em X e piso não mudam.

## Contexto necessário

- `techspec.md` §5.4, "Nas fotos reais" e "A resolução" (N = 3072; a varredura das constantes), §13 (as paradas);
  `cenarios.md` §3 "Real"; `prd.md` RF8, RF9, RF10, §7, §8b; regra 40, "probabilística"; regra 20 (repositório público)
- **Da 14.0:** (1) orientação do EXIF antes da redução, foto em pé, Chrome do ChromeOS e do Android; (2) a guarda de EXIF acusa
  também XMP com `GPS` e COM; (3) tinta acima de 0,88 aparece no lote como "em branco"; (4) o comentário de `TINTA_PLENA_EM_RAZAO_DO_PAPEL`

## A retomada depois da 19.6

O leitor da árvore segue. Os vermelhos, antes do commit:

- **A varredura** (§5.4): limite 0,60 a 0,66 (passo 0,01) × fechamento 0 a 0,6 mm (passo 0,05), tinta plena 0,22. Fica a que dá
  0 errada nas reais (3072 e 1280), 0 letra nas 80 a N e o gerado a 1280 verde, com mais boas a 3072 (empate: mais folga). A tabela
  vai a "Divergências resolvidas"; o número, ao RF8 e §9 do PRD, ao `cenarios.md` §3 e à §5.4, no commit da tarefa
- `folhas-reais.test.ts` › "13 das 14": vira ≥ o número medido a 3072, nas fixtures a N; as de 1280 ficam, só com o piso
- `bolinhas.test.ts` › fronteiras: 0,61 dúvida e 0,62 preenchida, lidas de `BOLINHA_PREENCHIDA_DESDE`
- `leitor.test.ts` › lápis fraco: com a tinta plena de 0,22, nos dois lados do limite; tinta clara nunca vira letra
- `marcas-de-canto.test.ts`: os quartetos ganham a razão 182 × 269 e papel em volta, cada caso provando o que provava; um caso
  novo recusa o quarteto fora da razão
- `gerar-foto.fixture.test.ts` › "a fração pedida…": mede a fidelidade do gerador **sem fechamento** (`fracaoEscura` com
  `raioDoFechamento = 0`), tolerâncias de hoje (0,06 e 0,08); a rasura com fechamento fica provada pelas 80 a N

## Subtarefas

- [x] 19.1 — **Parada do Joaquim:** 18 fotos em `~/Documents/turmma-19-folhas/fotos/` (30/11)
- [x] 19.2 — Cada JPEG sem EXIF e recortado na folha, em `leitor/__fixtures__/`, com o JSON das letras e das dúvidas
- [x] 19.3 — Constantes pela varredura da §5.4, nunca abaixo de 0,60; o conjunto gerado segue verde, a 1280 e as 80 a N
- [x] 19.6 — A resolução (parada decidida em 30/11: N = 3072): abrir a 3072, sem ampliar, e as fixtures a N
- [x] 19.4 — RF10 e memória a 3072, medidos (abaixo, "Medidas da 19.4"). O RF10 cabe; a memória passou da linha de 128 MB,
  que era de triagem, e a medida foi aceita (4ª divergência, `19-memoria.md`, 30/11: N = 3072 e a taxa ficam)
- [x] 19.5 — Testes

## Arquivos previstos

| Arquivo | Novo ou alterado |
|---|---|
| `apps/web/src/areas/professor/prova-no-papel/leitor/__fixtures__/` | novo |
| `apps/web/src/areas/professor/prova-no-papel/leitor/` | alterado |
| `apps/web/src/areas/professor/prova-no-papel/leitor/leitor-folha.worker.ts` | alterado |
| `apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.tsx` (só a resolução pedida à câmera) | alterado |

## Testes que provam a regra

| Cenário | Tipo | O que prova | O que distingue | Caso |
|---|---|---|---|---|
| as 18 reais a 1280: 0 errada sem conferência, sem a taxa | unidade | o piso (a) | — | |
| as 18 reais a 3072: 0 letra errada sem conferência (contra a letra do papel) e as boas sem conferência ≥ o número medido | unidade | RF8 e a taxa | — | |
| folha com menos da metade das linhas registradas, marcas e QR lidos | unidade | inteira à conferência | voltar a `nao_lida` | |
| as 80 com dúvida do gerado a N, com as constantes da varredura | unidade | dúvida (a rasura em X) não vira letra a N | fechamento de 0,4 mm com 0,62 | |
| a fração pedida, sem fechamento | unidade | o gerador desenha o que pede | — | |
| escala da abertura: 800 px fica 800, 5712 vai a N | unidade | sem ampliar | `resizeWidth` fixo | |
| pico do worker a 3072, Node e Chromium | medida | declarado (154 a 328 MB, aceito em 30/11) | — | |
| conferência em cada questão de dúvida do JSON (a obrigatória está em 1 das 4 folhas, a 16, não nas 4; a 15, a 17 e a 18 não têm dúvida obrigatória), e as outras da mesma folha | unidade | por questão, não por folha: na folha 16 a 3072 as 8 questões fora de `duvidas` e de `conferenciaAceita` saem iguais ao papel, sem `?`; a 1280 ao menos 6 iguais e nenhuma letra errada | a decisão que manda toda questão à conferência | |
| o conjunto gerado com fundo de blocos escuros do tamanho da marca, fora da folha (20 folhas, 3 fundos) | unidade | nunca letra errada sem conferência; a que não lê vai a "A folha inteira na foto"; dois blocos: 19 das 20 leem | tirar a conferência do ramo da questão sem registro | |
| EXIF de orientação 6 seguido de um APP1 de XMP | unidade | a orientação do EXIF não se apaga | `?? orientacao` virar `?? 1` | |
| a guarda de metadado das fotos: só APP0, DQT, DHT, SOF, DRI e ICC passam | unidade | EXIF, XMP, IPTC, COM e metadado novo reprovam | aceitar qualquer APPn | |
| a amassada lida | unidade | RF9 | — | |
| o conjunto gerado (14.0) depois da calibração | unidade | segue verde | — | |
| a guarda de EXIF com os 18 JPEG | unidade | passa | — | |
| tempo por folha a 3072, foto e câmera: celular intermediário e Chromebook | medida | RF10: 2 s e 4 s | — | |
| o registro local sobre o contorno impresso desenhado: deslocamento recuperado, sem contorno, linha sem contorno, janela de 3 mm, 6 contornos que concordam, a maioria vale | unidade | o registro da 19.0 (`registro-da-linha.test.ts`) | o campo que a maioria acompanha | |
| o fechamento da tinta no disco da bolinha: vão fechado, tinta de fora do disco não fecha, borda da foto | unidade | o fechamento da §5.4 (`bolinhas.test.ts`) | disco de 0,85 do raio | |
| o cabeçalho do JPEG: EXIF que não é Exif, orientação de 1 a 9, quadro progressivo, cortado, lado zero (`dimensoes-da-foto.test.ts`) | unidade | a escala da abertura sem ampliar | — | |
| a marca cortada pelo canto da foto não é marca (`marcas-de-canto.test.ts`) | unidade | o anel de papel em volta | 40% do anel dentro | |

## Como testar

- Os testes do conjunto gerado da 14.0 (`leitor/`), lendo os JPEG com `jpeg-js` no lugar do gerador
- `npx vitest run --project unidade apps/web/src/areas/professor/prova-no-papel/leitor/`
- Sem o EXIF: confira antes do commit com a guarda da 14.0; o repositório é público
- Armadilha: a foto não pode ter rosto, nome real nem nada além da folha sintética

## Autoconferência

As perguntas do modelo (`criar-tasks/task-template.md`).

## Fora do escopo desta tarefa

Mudança do que a tela mostra (o recorte segue 800 × 50; cortando as bolinhas de linha sem registro, é divergência da 16.0).

## Medidas da 19.4 (30/11, nesta máquina, Chromium headless, sem aparelho real)

**A taxa:** 7 das 14 boas sem conferência a 3072 px (4 a 1280), 0 letra errada nas 18 a 3072 e a 1280, com limite de 0,60 e fechamento de 0,25 mm.

**Tempo por folha (RF10), foto inteira de 4284 × 5712, as 18, o mesmo código do worker.** O Chrome **não limita a CPU de um worker** (`Emulation.setCPUThrottlingRate`: "Operation is only
supported for pages, not workers"; a mesma conta no worker levou 94 ms a ×1 e 108 ms a ×4), de modo que o ×4 do perfil do projeto (`e2e/support/profiles.ts`) não alcança o leitor. A medida roda
o bundle do worker (`esbuild`) na thread da página, onde o limite vale, com o escopo do worker no lugar do `globalThis`:

| Perfil | Foto: mediana · pior leitura | Câmera (quadro de 2304 × 3072): mediana · pior leitura | Limite |
|---|---|---|---|
| ×1 | 0,49 s · 0,62 s | 0,32 s · 0,41 s | — |
| ×2 (celular intermediário, aproximado) | 0,89 s · 1,12 s | 0,63 s · 0,81 s | 2 s |
| ×4 (Chromebook de entrada do projeto) | 1,68 s · 2,08 s | 1,28 s · 2,2 s | 4 s |

O ×4 do projeto é também o do "celular de entrada" (`MOBILE_PROFILE`); o limite do RF10 é do celular **intermediário**, e o fator dele não está definido: ×2 é a aproximação desta tabela. Nenhuma medida foi feita em aparelho.

**Memória do worker a 3072 px.** Linha de triagem: 128 MB (§5.4, "A resolução"; §13).

- Node, só o `readFolha` sobre a foto de 2304 × 3072 já em cinza (pico do processo, `VmHWM`, menos o `VmRSS` antes): de 69 a 95 MB; mais a foto decodificada (28 MB de RGBA e 7 MB de cinza): de 104 a 130 MB.
- Chromium, o worker de verdade, um renderer novo por foto (pico de `VmRSS` menos a base com o worker pronto): com a foto já a 3072, de 154 a 180 MB; com a foto inteira de 12 megapixels, **de 303 a 328 MB** (a diferença é o decodificador do navegador, que abre os 4284 × 5712 antes de reduzir).
- Tentado, sem efeito: `Float32Array` no plano suavizado e fechar o bitmap e o canvas logo depois do `getImageData` (de 327 para 317 MB no pior caso); desfeito, para o leitor ser o que a varredura mediu.

**Decisão (30/11, 4ª divergência, `.processo/divergencias/19-memoria.md`): aceitar a medida.** A linha de 128 MB era de triagem;
o pico acima entra no documento (`techspec.md` §5.4, "A resolução") e não para a tarefa. N = 3072 e a taxa (7 das 14, 0 errada)
não mudam; o leitor fica como a varredura mediu (nada do "tentado" volta). A redução de memória e a medida no aparelho vão ao
`TODO.md`, pelo Orquestrador, no fechamento: não são desta tarefa.

## As 18 fotos inteiras, sem recorte (`cenarios.md` §3, "O fundo")

Medidas em 30/11 (rodada 1 da Mesa), com as constantes finais (preenchida desde 0,60, fechamento de 0,25 mm): as 18 fotos de celular e de webcam **inteiras, com o fundo da casa**, reduzidas ao lado maior de 3072 e de 1280
(`jpeg-js` e `readFolha`, o mesmo código do worker; as fotos ficam em `~/Documents/turmma-19-folhas/fotos/`, fora do repositório). **0 letra errada nas 18, a 3072 e a 1280.** Cada célula é "lida" com as questões em
letra/branco sobre as 10 e `?` a conferência:

| Folha | A 3072 | A 1280 |
|---|---|---|
| 01 | lida, 10 de 10 iguais ao papel | lida, 10 de 10 |
| 02 | lida, 10 de 10 | lida, 10 de 10 |
| 03 | lida, 9 de 10 e 1 `?` | **não lida** (A folha inteira na foto: o fundo de colcha completa um quarteto que o QR não confirma) |
| 04 | lida, 8 de 10 e 2 `?` | lida, 7 de 10 e 3 `?` |
| 05 | **não lida** (idem, o fundo de toalha) | **não lida** |
| 06 | lida, 9 de 10 e 1 `?` | lida, 8 de 10 e 2 `?` |
| 07 | lida, 10 de 10 | lida, 8 de 10 e 2 `?` |
| 08 | lida, 9 de 10 e 1 `?` | lida, 7 de 10 e 3 `?` |
| 09 | lida, 7 de 10 e 3 `?` | lida, 7 de 10 e 3 `?` |
| 10 | lida, 7 de 10 e 3 `?` | lida, 2 de 10 e 8 `?` |
| 11 | lida, 9 de 10 e 1 `?` | lida, 8 de 10 e 2 `?` |
| 12 (amassada) | lida, 10 de 10 | lida, 10 de 10 |
| 13 | lida, 10 de 10 | lida, 0 de 10 e 10 `?` (a folha inteira à conferência) |
| 14 | lida, 10 de 10 | lida, 10 de 10 |
| 15 | lida, 10 de 10 | lida, 10 de 10 |
| 16 | lida, 8 de 10 e 2 `?` (a dúvida do papel, a questão 4, e a 3, em que a conferência serve) | lida, 6 de 10 e 4 `?` |
| 17 | lida, 10 de 10 | lida, 10 de 10 |
| 18 | lida, 10 de 10 | lida, 9 de 10 e 1 `?` |

Das 14 boas, **6 saem sem conferência e iguais ao papel a 3072 inteiras** (7 recortadas) e 4 a 1280 (4 recortadas); as duas não lidas (03 a 1280, 05 nas duas) vão ao "A folha inteira na foto" e ao professor, que
refaz a foto. É o que o `cenarios.md` §3 pede para o fundo: o leitor não lê a que não decodifica o QR, e nunca devolve letra errada sem conferência. A medida é de leitura sobre o JPEG reduzido (o `createImageBitmap` do navegador reduz de outro jeito).

**O conjunto gerado com fundo de blocos escuros** (`conjunto-gerado-com-fundo.test.ts`): 20 folhas do conjunto (uma de cada dez), postas num papel maior com blocos escuros do tamanho da marca de canto em volta, fora da folha, em
três fundos: dois blocos que não fazem quarteto (19 das 20 leem como o desenho), o quarteto de blocos maior que o da folha e com a razão dela (nenhuma lê: a procura fica com o quarteto de maior área, o QR não decodifica e
a folha vai a "A folha inteira na foto") e seis blocos perto dos cantos (idem). **0 letra diferente da desenhada sem conferência nos três**, e toda folha que não lê vai a "A folha inteira na foto".

## Divergências resolvidas nesta tarefa

| Divergência | Motivo | Onde está na spec |
|---|---|---|
| O leitor da 14.0 nas fotos reais: marcas de canto, medida da tinta e registro local (`19-leitor-nas-fotos-reais.md`) | desenho | `techspec.md` §5.4, "Nas fotos reais" |
| O registro não chega nas fotos de menos pixels por mm (`19-registro-nao-chega.md`) | desenho | `techspec.md` §5.4, "A resolução" |
| Nenhum N leva as 18 à taxa de 13 das 14 com o gerado verde: N = 3072 e a taxa é a medida (`19-resolucao.md`) | desenho | `techspec.md` §5.4, "A resolução" |
| As constantes decididas põem letra no lugar de dúvida a 3072: varredura de limite × fechamento, e a «fração pedida» sem fechamento (`19-resolucao-2.md`) | desenho | `techspec.md` §5.4, "A resolução"; `cenarios.md` §3 |
| O pico de memória do worker a 3072 px passa da linha de triagem de 128 MB (154 a 328 MB no Chromium): a medida é aceita, N = 3072 e a taxa ficam (`19-memoria.md`) | desenho | `techspec.md` §5.4, "A resolução", §12 e §13; `cenarios.md` §3 |

**A varredura** (limite de preenchida de 0,60 a 0,66 × fechamento de 0 a 0,6 mm, tinta plena 0,22; 91 combinações). Em todas, 0 letra errada nas 18 reais a 3072 e a 1280 e 0 não lida. Cada célula é o número de
boas sem conferência a 3072 (de 14). **Negrito:** passa nas três condições de zero (as reais, as 80 com dúvida do gerado a 3072, o gerado a 1280 verde); `n·80:k`: k letras no lugar de dúvida nas 80 a 3072;
`n·amassada`: a folha amassada (RF9) deixa de ser lida por inteiro. Passam 21; o máximo é 7, em 0,25 e 0,30 mm com 0,60, e fica a de mais folga (0,25 mm: a maior fração medida numa dúvida das 80 é 0,576, e a folga ao limite,
0,024; a de 0,30 mm, 0,008). **Escolhida: 0,60 e 0,25 mm, 7 das 14.**

| fechamento (mm) \ preenchida desde | 0,60 | 0,61 | 0,62 | 0,63 | 0,64 | 0,65 | 0,66 |
|---|---|---|---|---|---|---|---|
| 0 | **5** | **5** | **4** | 4·amassada | 4·amassada | 4·amassada | 3·amassada |
| 0,05 | **5** | **5** | **4** | 4·amassada | 4·amassada | 4·amassada | 3·amassada |
| 0,1 | **5** | **5** | **4** | 4·amassada | 4·amassada | 4·amassada | 3·amassada |
| 0,15 | **5** | **5** | **4** | 4·amassada | 4·amassada | 4·amassada | 3·amassada |
| 0,2 | **5** | **5** | **4** | 4·amassada | 4·amassada | 4·amassada | 3·amassada |
| 0,25 | **7** | **5** | **5** | 5·amassada | 5·amassada | 5·amassada | 4·amassada |
| 0,3 | **7** | **5** | **5** | 5·amassada | 5·amassada | 5·amassada | 4·amassada |
| 0,35 | 9·80:4 | 9·80:3 | 9·80:2 | 8·amassada | 8·amassada | 8·amassada | 4·amassada |
| 0,4 | 9·80:7 | 9·80:6 | 9·80:4 | 8·80:1 | 8·80:1 | 8·80:1 | 4·amassada |
| 0,45 | 9·80:15 | 9·80:14 | 9·80:11 | 9·80:7 | 9·80:7 | 9·80:5 | 6·80:2 |
| 0,5 | 10·80:16 | 10·80:16 | 10·80:14 | 10·80:11 | 10·80:11 | 10·80:9 | 10·80:7 |
| 0,55 | 10·80:24 | 10·80:22 | 10·80:19 | 10·80:15 | 10·80:14 | 10·80:14 | 10·80:12 |
| 0,6 | 11·80:30 | 11·80:26 | 10·80:23 | 10·80:21 | 10·80:20 | 10·80:20 | 10·80:18 |

Mudou junto, nos testes: `bolinhas.test.ts` (a fronteira em 0,59 e 0,60, lida da constante); `folhas-reais.test.ts` (a taxa é 7; o caso "a 1280 as quatro não registram" só passava porque a folha 10 ia toda à conferência por
dúvida, e virou "a 1280 a taxa é menor que a 3072"); `gerar-foto.fixture.test.ts` (a fração pedida, sem fechamento); `leitor.test.ts` (o lápis fraco nos dois lados de 0,60, e a folha com menos da metade das linhas registradas).

## Mutações

--faltando: 93 linhas (74 blocos, 12 motivos)

Sem bloco (o termo, ou a linha, que o `--faltando` lista e que nenhum bloco tira, com o motivo; cada um tem a mutação experimentada, e ela deixou o teste verde):

- `y < 0`, `y >= altura` (`bolinhas.ts`, o disco do fechamento): o pixel fora da imagem em cima ou embaixo é índice negativo ou depois do fim do `Uint8Array`, que lê `undefined` e grava 0 na janela, o mesmo que pular. Só os lados esquerdo e direito vazam para a linha vizinha, e esses têm bloco.
- `fim - inicio < 14` e `if (ifd + 2 > fim) return 1` (`dimensoes-da-foto.ts`): o APP1 curto demais cai, mais adiante, no `entrada + 12 > fim` (que tem bloco e caso: o valor lido do segmento seguinte) ou em zero entradas; o resultado é o mesmo, e a guarda só poupa a leitura.
- `valor >= 1`: a orientação 0 é lida como 0 e não gira (`orientacao >= 5` é falso), igual à 1 que a guarda devolve.
- `medidas === undefined` (`leitor-folha.worker.ts`): sem medidas a escala vale 1, e o `escala >= 1` do mesmo `||` já devolve o bitmap inteiro; o termo existe para o TypeScript estreitar o tipo.
- `h === undefined` (`leitor.ts`): sem homografia o `codigo` é `undefined`, e o `codigo === undefined` do mesmo `||` já continua; o termo estreita o tipo.
- `x === undefined`, `y === undefined` (`registro-da-linha.ts`, `campoDeTres` e `campoDeMinimosQuadrados`): os dois eixos resolvem a mesma matriz, e `undefined` vem junto nos dois; cada termo é redundante com o outro.
- `if (Math.abs(d) < 1e-6) return undefined`: a matriz singular das posições da folha (números inteiros em mm) tem determinante exatamente zero, e a de determinante pequeno e não zero não ocorre; trocar o limite por 1e-300 não muda resposta.
- `const comoLinha = (l: readonly number[] | undefined): Linha3 => [l?.[0] ?? 0, l?.[1] ?? 0, l?.[2] ?? 0]`: o `?? 0` só existe para o `noUncheckedIndexedAccess`; o vetor sempre tem três posições.
- `(seguem.length === seguemDoMelhor.length && soma < restoDoMelhor)`, `soma < restoDoMelhor`: o desempate entre dois campos com o mesmo número de seguidores (pelo menor resto, para o resultado repetir a cada leitura); numa folha real os dois campos de igual apoio seguem o mesmo conjunto, e uma folha desenhada que os separe (as colunas alternadas) cai em outro campo, de mais seguidores. O ramo com mais seguidores e o que troca por resto menor com menos seguidores têm bloco.
- `if (seguemDoMelhor.length < minimo) return undefined`, `const refeito = seguem.length >= minimo ? campoDeMinimosQuadrados(seguem) : undefined`: o mínimo de 6 é conferido de novo, com o mesmo valor, em `concordam.length < ACHADOS_MINIMOS_DO_CAMPO` (que tem bloco e caso), e `concordam` está dentro de `seguem`: com menos de 6 seguidores a folha volta sem registro do mesmo jeito.
- `let volta = 0; volta < 2`, `campo !== undefined; volta += 1`: as duas voltas do reajuste são afinação (a segunda só mexe nos seguidores de borda), e o `campo !== undefined` estreita o tipo: o primeiro campo de mínimos quadrados dos seguidores de um trio não colinear nunca é singular.
- `if (refeito === undefined) break` e `return campo === undefined ? undefined : { campo, seguem: seguemDoMelhor }`: mesma razão, o reajuste só é singular com seguidores colineares, que o trio de partida exclui.

Os blocos rodam na unidade, no arquivo de teste que o cabeçalho diz. O `registro-da-linha.test.ts` é novo desta tarefa: desenha só o contorno impresso de cada bolinha, a 10 px por mm, e prova o registro sem foto real (o que a foto real prova é a taxa, em `folhas-reais.test.ts`).

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/bolinhas.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/bolinhas.test.ts
-if (x < 0 || y < 0 || x >= largura || y >= altura || Math.hypot(x + 0.5 - centro.x, y + 0.5 - centro.y) > raioDoDisco) continue
+if (y < 0 || x >= largura || y >= altura || Math.hypot(x + 0.5 - centro.x, y + 0.5 - centro.y) > raioDoDisco) continue
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/bolinhas.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/bolinhas.test.ts
-if (x < 0 || y < 0 || x >= largura || y >= altura || Math.hypot(x + 0.5 - centro.x, y + 0.5 - centro.y) > raioDoDisco) continue
+if (x < 0 || y < 0 || y >= altura || Math.hypot(x + 0.5 - centro.x, y + 0.5 - centro.y) > raioDoDisco) continue
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/bolinhas.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/bolinhas.test.ts
-if (x < 0 || y < 0 || x >= largura || y >= altura || Math.hypot(x + 0.5 - centro.x, y + 0.5 - centro.y) > raioDoDisco) continue
+if (x < 0 || y < 0 || x >= largura || y >= altura) continue
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/bolinhas.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/bolinhas.test.ts
-if (raioDoFechamento > 0) {
+if (raioDoFechamento < 0) {
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/bolinhas.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/bolinhas.test.ts
-if (x >= 0 && y >= 0 && x < janela.largura && y < janela.altura) tintaTotal += janela.pixels[y * janela.largura + x] as number
+if (y >= 0 && x < janela.largura && y < janela.altura) tintaTotal += janela.pixels[y * janela.largura + x] as number
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/bolinhas.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/bolinhas.test.ts
-if (x >= 0 && y >= 0 && x < janela.largura && y < janela.altura) tintaTotal += janela.pixels[y * janela.largura + x] as number
+if (x >= 0 && y >= 0 && y < janela.altura) tintaTotal += janela.pixels[y * janela.largura + x] as number
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/bolinhas.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/bolinhas.test.ts
-if (x >= 0 && y >= 0 && x < janela.largura && y < janela.altura) tintaTotal += janela.pixels[y * janela.largura + x] as number
+if (x >= 0 && x < janela.largura && y < janela.altura) tintaTotal += janela.pixels[y * janela.largura + x] as number
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/bolinhas.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/bolinhas.test.ts
-if (x >= 0 && y >= 0 && x < janela.largura && y < janela.altura) tintaTotal += janela.pixels[y * janela.largura + x] as number
+if (x >= 0 && y >= 0 && x < janela.largura) tintaTotal += janela.pixels[y * janela.largura + x] as number
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/dimensoes-da-foto.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/dimensoes-da-foto.test.ts
-const u16 = (b: Uint8Array, i: number, pequeno: boolean): number => ((pequeno ? (b[i + 1] as number) * 256 + (b[i] as number) : (b[i] as number) * 256 + (b[i + 1] as number)))
+const u16 = (b: Uint8Array, i: number, pequeno: boolean): number => ((!pequeno ? (b[i + 1] as number) * 256 + (b[i] as number) : (b[i] as number) * 256 + (b[i + 1] as number)))
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/dimensoes-da-foto.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/dimensoes-da-foto.test.ts
-const u32 = (b: Uint8Array, i: number, pequeno: boolean): number => (pequeno ? u16(b, i + 2, true) * 65536 + u16(b, i, true) : u16(b, i, false) * 65536 + u16(b, i + 2, false))
+const u32 = (b: Uint8Array, i: number, pequeno: boolean): number => (!pequeno ? u16(b, i + 2, true) * 65536 + u16(b, i, true) : u16(b, i, false) * 65536 + u16(b, i + 2, false))
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/dimensoes-da-foto.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/dimensoes-da-foto.test.ts
-if (fim - inicio < 14 || exif.some((byte, k) => b[inicio + k] !== byte)) return undefined
+if (fim - inicio < 14) return undefined
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/dimensoes-da-foto.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/dimensoes-da-foto.test.ts
-if (entrada + 12 > fim) return 1
+if (entrada + 12 > fim + 1000) return 1
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/dimensoes-da-foto.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/dimensoes-da-foto.test.ts
-if (u16(b, entrada, pequeno) === ORIENTACAO_DO_EXIF) {
+if (u16(b, entrada, pequeno) !== ORIENTACAO_DO_EXIF) {
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/dimensoes-da-foto.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/dimensoes-da-foto.test.ts
-return valor >= 1 && valor <= 8 ? valor : 1
+return valor >= 1 ? valor : 1
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/dimensoes-da-foto.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/dimensoes-da-foto.test.ts
-const isQuadro = (marca: number): boolean => marca >= 0xc0 && marca <= 0xcf && marca !== 0xc4 && marca !== 0xc8 && marca !== 0xcc
+const isQuadro = (marca: number): boolean => marca <= 0xcf && marca !== 0xc4 && marca !== 0xc8 && marca !== 0xcc
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/dimensoes-da-foto.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/dimensoes-da-foto.test.ts
-const isQuadro = (marca: number): boolean => marca >= 0xc0 && marca <= 0xcf && marca !== 0xc4 && marca !== 0xc8 && marca !== 0xcc
+const isQuadro = (marca: number): boolean => marca >= 0xc0 && marca !== 0xc4 && marca !== 0xc8 && marca !== 0xcc
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/dimensoes-da-foto.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/dimensoes-da-foto.test.ts
-const isQuadro = (marca: number): boolean => marca >= 0xc0 && marca <= 0xcf && marca !== 0xc4 && marca !== 0xc8 && marca !== 0xcc
+const isQuadro = (marca: number): boolean => marca >= 0xc0 && marca <= 0xcf && marca !== 0xc8 && marca !== 0xcc
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/dimensoes-da-foto.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/dimensoes-da-foto.test.ts
-const isQuadro = (marca: number): boolean => marca >= 0xc0 && marca <= 0xcf && marca !== 0xc4 && marca !== 0xc8 && marca !== 0xcc
+const isQuadro = (marca: number): boolean => marca >= 0xc0 && marca <= 0xcf && marca !== 0xc4 && marca !== 0xcc
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/dimensoes-da-foto.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/dimensoes-da-foto.test.ts
-const isQuadro = (marca: number): boolean => marca >= 0xc0 && marca <= 0xcf && marca !== 0xc4 && marca !== 0xc8 && marca !== 0xcc
+const isQuadro = (marca: number): boolean => marca >= 0xc0 && marca <= 0xcf && marca !== 0xc4 && marca !== 0xc8
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/dimensoes-da-foto.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/dimensoes-da-foto.test.ts
-if (i + 9 > bytes.length) return undefined
+if (i + 9 > bytes.length + 1000) return undefined
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/dimensoes-da-foto.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/dimensoes-da-foto.test.ts
-if (largura === 0 || altura === 0) return undefined
+if (altura === 0) return undefined
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/dimensoes-da-foto.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/dimensoes-da-foto.test.ts
-if (largura === 0 || altura === 0) return undefined
+if (largura === 0) return undefined
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/dimensoes-da-foto.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/dimensoes-da-foto.test.ts
-return orientacao >= 5 ? { largura: altura, altura: largura } : { largura, altura }
+return orientacao >= 6 ? { largura: altura, altura: largura } : { largura, altura }
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/dimensoes-da-foto.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/dimensoes-da-foto.test.ts
-if (bytes[0] !== 0xff || bytes[1] !== 0xd8) return undefined
+if (bytes[1] !== 0xd8) return undefined
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/dimensoes-da-foto.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/dimensoes-da-foto.test.ts
-if (bytes[0] !== 0xff || bytes[1] !== 0xd8) return undefined
+if (bytes[0] !== 0xff) return undefined
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/dimensoes-da-foto.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/dimensoes-da-foto.test.ts
-if (bytes[i] !== 0xff) return undefined
+if (bytes[i] !== 0xfe) return undefined
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/dimensoes-da-foto.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/dimensoes-da-foto.test.ts
-if (marca === 0xff) {
+if (marca === 0xfe) {
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/dimensoes-da-foto.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/dimensoes-da-foto.test.ts
-if (marca === MARCA_DE_QUADRO_FIM) return undefined
+if (marca === 0xdb) return undefined
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/dimensoes-da-foto.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/dimensoes-da-foto.test.ts
-if (marca === 0xe1) orientacao = orientacaoDoExif(bytes, i + 4, fim) ?? orientacao
+if (marca === 0xe0) orientacao = orientacaoDoExif(bytes, i + 4, fim) ?? orientacao
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/dimensoes-da-foto.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/dimensoes-da-foto.test.ts › o EXIF com orientação 6 seguido de um APP1 de XMP
-if (marca === 0xe1) orientacao = orientacaoDoExif(bytes, i + 4, fim) ?? orientacao
+if (marca === 0xe1) orientacao = orientacaoDoExif(bytes, i + 4, fim) ?? 1
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/dimensoes-da-foto.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/dimensoes-da-foto.test.ts
-if (isQuadro(marca)) return tamanhoDoQuadro(bytes, i, orientacao)
+if (marca === 0xc0) return tamanhoDoQuadro(bytes, i, orientacao)
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/cabecalho-de-jpeg.fixture.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/dimensoes-da-foto.test.ts
-if (pedido.orientacao !== undefined) {
+if (pedido.orientacao === undefined) {
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/cabecalho-de-jpeg.fixture.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/dimensoes-da-foto.test.ts
-const curto = (n: number): number[] => (pequeno ? dois(n).reverse() : dois(n))
+const curto = (n: number): number[] => (!pequeno ? dois(n).reverse() : dois(n))
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/cabecalho-de-jpeg.fixture.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/dimensoes-da-foto.test.ts
-const longo = (n: number): number[] => (pequeno ? [n, 0, 0, 0] : [0, 0, 0, n])
+const longo = (n: number): number[] => (!pequeno ? [n, 0, 0, 0] : [0, 0, 0, n])
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/cabecalho-de-jpeg.fixture.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/dimensoes-da-foto.test.ts
-const tiff = [...(pequeno ? [0x49, 0x49] : [0x4d, 0x4d]), ...curto(42), ...longo(8), ...curto(1), ...curto(0x0112), ...curto(3), ...longo(1), ...curto(pedido.orientacao), 0, 0, ...longo(0)]
+const tiff = [...(!pequeno ? [0x49, 0x49] : [0x4d, 0x4d]), ...curto(42), ...longo(8), ...curto(1), ...curto(0x0112), ...curto(3), ...longo(1), ...curto(pedido.orientacao), 0, 0, ...longo(0)]
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/leitor-folha.worker.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/leitor-folha.worker.test.ts
-const escala = medidas === undefined ? 1 : escalaDaAbertura(medidas.largura, medidas.altura)
+const escala = medidas !== undefined ? 1 : escalaDaAbertura(medidas.largura, medidas.altura)
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/leitor-folha.worker.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/leitor-folha.worker.test.ts
-if (medidas === undefined || escala >= 1) return createImageBitmap(fonte)
+if (medidas === undefined) return createImageBitmap(fonte)
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/leitor-folha.worker.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/leitor-folha.worker.test.ts
-const original = fonte instanceof Blob ? await openBitmap(fonte) : fonte
+const original = !(fonte instanceof Blob) ? await openBitmap(fonte as Blob) : fonte
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/leitor.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/leitor.test.ts
-const leitura: ResultadoDaQuestao = semRegistro || deslocamento === undefined ? { resultado: 'conferencia' } : decidirQuestao(fracoes)
+const leitura: ResultadoDaQuestao = deslocamento === undefined ? { resultado: 'conferencia' } : decidirQuestao(fracoes)
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/leitor.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/leitor.test.ts
-const leitura: ResultadoDaQuestao = semRegistro || deslocamento === undefined ? { resultado: 'conferencia' } : decidirQuestao(fracoes)
+const leitura: ResultadoDaQuestao = semRegistro ? { resultado: 'conferencia' } : decidirQuestao(fracoes)
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/leitor.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/leitor.test.ts
-if (h === undefined || codigo === undefined) continue
+if (h === undefined) continue
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/conjunto-gerado.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/conjunto-gerado-a-n.test.ts
-const tamanhoDaFoto = (altura: number | undefined): { larguraPx?: number; alturaPx?: number } => (altura === undefined ? {} : { larguraPx: Math.round((altura * 3) / 4), alturaPx: altura })
+const tamanhoDaFoto = (altura: number | undefined): { larguraPx?: number; alturaPx?: number } => (altura !== undefined ? {} : { larguraPx: Math.round((altura as number * 3) / 4), alturaPx: altura })
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/tinta.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/bolinhas.test.ts
-const escolher = maximo ? Math.max : Math.min
+const escolher = !maximo ? Math.max : Math.min
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/tinta.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/bolinhas.test.ts
-const inicio = maximo ? 0 : 255
+const inicio = !maximo ? 0 : 255
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/marcas-de-canto.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/marcas-de-canto.test.ts
-if (Math.max(Math.abs(dx), Math.abs(dy)) < de) continue
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/marcas-de-canto.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/marcas-de-canto.test.ts
-if (x < 0 || y < 0 || x >= largura || y >= altura) continue
+if (y < 0 || x >= largura || y >= altura) continue
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/marcas-de-canto.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/marcas-de-canto.test.ts
-if (x < 0 || y < 0 || x >= largura || y >= altura) continue
+if (x < 0 || x >= largura || y >= altura) continue
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/marcas-de-canto.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/marcas-de-canto.test.ts
-if (x < 0 || y < 0 || x >= largura || y >= altura) continue
+if (x < 0 || y < 0 || y >= altura) continue
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/marcas-de-canto.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/marcas-de-canto.test.ts
-if (x < 0 || y < 0 || x >= largura || y >= altura) continue
+if (x < 0 || y < 0 || x >= largura) continue
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/marcas-de-canto.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/marcas-de-canto.test.ts
-if (isTinta(tinta, y * largura + x)) escuros += 1
+if (isTinta(tinta, y * largura + x)) escuros += 0
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/marcas-de-canto.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/marcas-de-canto.test.ts
-return dentro >= ANEL_MINIMO_DENTRO_DA_FOTO * total && escuros <= TINTA_MAXIMA_NO_ANEL * dentro
+return escuros <= TINTA_MAXIMA_NO_ANEL * dentro
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/marcas-de-canto.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/marcas-de-canto.test.ts
-return dentro >= ANEL_MINIMO_DENTRO_DA_FOTO * total && escuros <= TINTA_MAXIMA_NO_ANEL * dentro
+return dentro >= ANEL_MINIMO_DENTRO_DA_FOTO * total
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/marcas-de-canto.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/marcas-de-canto.test.ts
-return razao >= RAZAO_MINIMA_ENTRE_OS_LADOS && razao <= RAZAO_MAXIMA_ENTRE_OS_LADOS
+return razao <= RAZAO_MAXIMA_ENTRE_OS_LADOS
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/marcas-de-canto.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/marcas-de-canto.test.ts
-return razao >= RAZAO_MINIMA_ENTRE_OS_LADOS && razao <= RAZAO_MAXIMA_ENTRE_OS_LADOS
+return razao >= RAZAO_MINIMA_ENTRE_OS_LADOS
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/marcas-de-canto.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/marcas-de-canto.test.ts
-.filter((bloco) => pareceMarcaDeCanto(bloco, ladoMaior) && rodeadoDePapel(tinta, largura, altura, bloco))
+.filter((bloco) => rodeadoDePapel(tinta, largura, altura, bloco))
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/marcas-de-canto.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/marcas-de-canto.test.ts
-.filter((bloco) => pareceMarcaDeCanto(bloco, ladoMaior) && rodeadoDePapel(tinta, largura, altura, bloco))
+.filter((bloco) => pareceMarcaDeCanto(bloco, ladoMaior))
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/marcas-de-canto.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/marcas-de-canto.test.ts
-if (area > areaDoMelhor && hasAProporcaoDaFolha(ordem)) {
+if (hasAProporcaoDaFolha(ordem)) {
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/marcas-de-canto.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/marcas-de-canto.test.ts
-if (area > areaDoMelhor && hasAProporcaoDaFolha(ordem)) {
+if (area > areaDoMelhor) {
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/registro-da-linha.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/registro-da-linha.test.ts
-return referencia > 0 ? Math.max(0, (referencia - anel) / referencia) : 0
+return referencia > 0 ? Math.max(0, (referencia - anel) / referencia) : 1
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/registro-da-linha.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/registro-da-linha.test.ts
-if (x * x + y * y > JANELA_DO_REGISTRO_MM * JANELA_DO_REGISTRO_MM) continue
+if (x * x + y * y > 4 * JANELA_DO_REGISTRO_MM * JANELA_DO_REGISTRO_MM) continue
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/registro-da-linha.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/registro-da-linha.test.ts
-if (contraste >= CONTRASTE_MINIMO_DO_CONTORNO && (melhor === undefined || contraste > melhor.contraste)) melhor = { bolinha, x, y, contraste }
+if ((melhor === undefined || contraste > melhor.contraste)) melhor = { bolinha, x, y, contraste }
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/registro-da-linha.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/registro-da-linha.test.ts
-if (contraste >= CONTRASTE_MINIMO_DO_CONTORNO && (melhor === undefined || contraste > melhor.contraste)) melhor = { bolinha, x, y, contraste }
+if (contraste >= CONTRASTE_MINIMO_DO_CONTORNO) melhor = { bolinha, x, y, contraste }
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/registro-da-linha.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/registro-da-linha.test.ts
-if (contraste >= CONTRASTE_MINIMO_DO_CONTORNO && (melhor === undefined || contraste > melhor.contraste)) melhor = { bolinha, x, y, contraste }
+if (contraste >= CONTRASTE_MINIMO_DO_CONTORNO && (melhor === undefined)) melhor = { bolinha, x, y, contraste }
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/registro-da-linha.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/registro-da-linha.test.ts
-const trocar = (l: Linha3, k: number, v: number): Linha3 => [k === 0 ? v : l[0], k === 1 ? v : l[1], k === 2 ? v : l[2]]
+const trocar = (l: Linha3, k: number, v: number): Linha3 => [k === 0 ? l[0] : v, k === 1 ? l[1] : v, k === 2 ? l[2] : v]
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/registro-da-linha.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/registro-da-linha.test.ts
-if (campo === undefined) continue
+
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/registro-da-linha.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/registro-da-linha.test.ts
-if (seguem.length > seguemDoMelhor.length || (seguem.length === seguemDoMelhor.length && soma < restoDoMelhor)) {
+if ((seguem.length === seguemDoMelhor.length && soma < restoDoMelhor)) {
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/registro-da-linha.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/registro-da-linha.test.ts
-if (seguem.length > seguemDoMelhor.length || (seguem.length === seguemDoMelhor.length && soma < restoDoMelhor)) {
+if (seguem.length > seguemDoMelhor.length || soma < restoDoMelhor) {
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/registro-da-linha.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/registro-da-linha.test.ts
-if (achado.bolinha === fora) continue
+
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/registro-da-linha.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/registro-da-linha.test.ts
-return achado === undefined ? [] : [achado]
+return achado === undefined ? [] : []
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/registro-da-linha.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/registro-da-linha.test.ts
-if (consenso === undefined) return porLinha.map(() => undefined)
+
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/registro-da-linha.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/registro-da-linha.test.ts
-if (concordam.length < ACHADOS_MINIMOS_DO_CAMPO) return porLinha.map(() => undefined)
+
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/registro-da-linha.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/registro-da-linha.test.ts
-if (!concordam.some((achado) => achado.bolinha.linha === (linha[0] as BolinhaNaFoto).linha)) return undefined
+
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/registro-da-linha.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/registro-da-linha.test.ts
-if (contraste >= CONTRASTE_MINIMO_DO_CONTORNO && (melhor === undefined || contraste > melhor.contraste)) melhor = { bolinha, x, y, contraste }
+if (contraste >= CONTRASTE_MINIMO_DO_CONTORNO && (contraste > melhor.contraste)) melhor = { bolinha, x, y, contraste }
```

```mutacao
arquivo: apps/web/src/areas/professor/prova-no-papel/leitor/leitor.ts
teste: apps/web/src/areas/professor/prova-no-papel/leitor/folhas-reais.test.ts › a conferência vem por questão, não por folha
-const leitura: ResultadoDaQuestao = semRegistro || deslocamento === undefined ? { resultado: 'conferencia' } : decidirQuestao(fracoes)
+const leitura: ResultadoDaQuestao = semRegistro || deslocamento === undefined ? { resultado: 'conferencia' } : { resultado: 'conferencia' }
```

## Recomendações sem aplicar

| Revisor e rodada | Recomendação | Destino ou motivo |
|---|---|---|
| revisor-geral (1ª) | A conta de pixels por mm da homografia aparece três vezes (`escalaDaFolha` em `leitor.ts`, `escalaNoPonto` em `bolinhas.ts`, `escalaEmPxPorMm` em `registro-da-linha.ts`); deixar uma só | `TODO.md` (o Orquestrador, no fechamento): refatoração de três arquivos de produção cujas constantes a varredura acabou de medir; não cabe em poucas linhas |
| frontend-reviewer (1ª) | Câmera a 3072 px esquenta e gasta bateria; medida só em headless; testar em celular intermediário e Chromebook reais | `TODO.md`: a medida em aparelho já está prevista na 4ª divergência (`19-memoria.md`) |
| conformidade-reviewer (1ª) | Com o limite em 0,60, mais folhas saem sem conferência; a aprovação em lote deve mostrar ao professor quais | `TODO.md`, para a tarefa que tocar a tela do lote (regra 50, item 8); esta tarefa não muda o que a tela mostra ("Fora do escopo") |
| tenancy-guardian (1ª) | O `privacy-guardian` olhar as imagens antes do pouso | Feito: o `privacy-guardian` abriu as 36 fotos na 1ª rodada e aprovou |
| privacy-guardian (1ª) | As fotos inteiras ficam em `~/Documents/turmma-19-folhas/fotos/`, fora do repositório; registrar no fechamento que não vão para repositório, issue ou PR | `TODO.md` (o Orquestrador, no fechamento) |
| infra-guardian (1ª) | Foto que não é JPEG, ou JPEG com SOF depois de `BYTES_DO_CABECALHO_DO_JPEG`, abre sem redução (pico de 303 a 328 MB ou mais); entrar no item de redução de memória | `TODO.md`, junto da redução de memória da 4ª divergência |
| infra-guardian (1ª) | Câmera a 3072 o tempo todo pesa em CPU e bateria; juntar à medida em aparelho | `TODO.md`, com a medida em aparelho |
| infra-guardian (1ª) | O RF10 foi medido com CPU emulada; não tratar como cumprido | `TODO.md`: medida pendente em aparelho |
| test-engineer (1ª) | Pico do worker e tempo do RF10 sem guarda automática | `TODO.md`, junto da redução de memória |
| test-engineer (1ª) | Dois casos no worker: o blob que não é JPEG e o JPEG com SOF depois de `BYTES_DO_CABECALHO_DO_JPEG` | O primeiro já existe (`leitor-folha.worker.test.ts`, "o bitmap que já veio com o tamanho que não cabe (um blob que não é JPEG) …"); o segundo vai ao `TODO.md`, com a redução de memória |
| test-engineer (1ª) | `conjunto-gerado-a-n.test.ts` leva uns 2 min na suíte de unidade | Retro da funcionalidade (D86) |
| infra-guardian (2ª) | `conjunto-gerado-com-fundo.test.ts` (`timeout: 300_000`, 3 fundos × 20 folhas) pesa na esteira: medir o tempo e, se pesar, mandá-lo ao grupo lento de `folhas-reais.test.ts` | Retro da funcionalidade (D86), junto do tempo de `conjunto-gerado-a-n.test.ts` da rodada 1 |
| infra-guardian (2ª) | 154 a 328 MB no worker a 3072 px: a medida no aparelho de sala (Chromebook de referência) | `TODO.md` (o Orquestrador, no fechamento), com a medida em aparelho da rodada 1 |
| conformidade-reviewer (2ª) | Citar o "6 das 14 sem conferência a 3072 e 4 a 1280" das fotos inteiras junto do "7 das 14" no RF8 ou na techspec §5.4, para o material da escola não usar só o número das fotos recortadas | `TODO.md` (o Orquestrador, no fechamento): o número está medido em `19_task.md`, na seção "As 18 fotos inteiras"; o texto do RF8 e da §5.4 é do Arquiteto |
| privacy-guardian (2ª) | `folha-real-01.jpg`, borda inferior esquerda, mostra um pedaço de estampa com letras ("RNIA"); pintar de cinza a área fora do quadrilátero das marcas ao gerar a fixture. Não é dado de pessoa | `TODO.md`: não bloqueia, e as fixtures não mudam nesta tarefa |
| test-engineer (2ª) e revisor-geral (2ª) | `conjunto-gerado-com-fundo.test.ts:105` e `:142`: nos fundos "quarteto maior" e "blocos soltos" o mínimo cai em `?? 0`; fixar a medida (`toBe(0)`) ou dizer no nome que o caso prova só o aviso | `TODO.md`; o Validador confere se a mutação "tirar a conferência do ramo da questão sem registro" deixa o arquivo vermelho |
| test-engineer (2ª) | Nenhum teste fixa `LADO_MAIOR_DO_BITMAP_PX === 3072`: um `expect(...).toBe(3072)` junto da taxa | `TODO.md` |
| test-engineer (2ª) | As linhas da tabela para a guarda de metadado declaram uma mutação sobre código de teste, que o `mutacoes.ts` não aplica; escrever na coluna que a prova é o próprio caso negativo | `TODO.md`: texto de tabela, sem efeito na prova |
| revisor-geral (2ª) | Registrar em `19_task.md`, na seção das fotos inteiras, o comando da medida (redução com `ffmpeg` e `readFolha` sobre o JPEG) | `TODO.md` (o Orquestrador, no fechamento) |
| revisor-geral (2ª) | `conjunto-gerado-com-fundo.test.ts:72`: o 0,94 de `ladoDaMarcaPx` é um palpite; derivar o lado da marca da geometria do gerador | `TODO.md`: deixa o bloco exato, sem mudar o que o caso prova |

## Revisões

Preenchida pelo hook `tools/processo/revisoes.ts` quando cada revisor termina. Não edite à mão:
o commit fica bloqueado enquanto um revisor obrigatório não tiver rodada que valha para o código
atual, com APROVADO quando o revisor tem veto.

| Início | Fim | Revisor | Rodada | Veredito | Agente |
|---|---|---|---|---|---|
| 2026-11-30 18:33:31 | 2026-11-30 18:33:50 | `frontend-reviewer` | 1 | APROVADO | abb94114bd2e7cf9f |
| 2026-11-30 18:33:19 | 2026-11-30 18:33:51 | `conformidade-reviewer` | 1 | APROVADO | afd209cce6ac0b2df |
| 2026-11-30 18:33:36 | 2026-11-30 18:33:55 | `tenancy-guardian` | 1 | APROVADO | a123c07820299a0f2 |
| 2026-11-30 18:33:18 | 2026-11-30 18:34:16 | `privacy-guardian` | 1 | APROVADO | ada6efb9414d0ef11 |
| 2026-11-30 18:33:48 | 2026-11-30 18:35:49 | `revisor-geral` | 1 | REPROVADO | a1a762a5c7328c074 |
| 2026-11-30 18:33:25 | 2026-11-30 18:35:54 | `infra-guardian` | 1 | APROVADO | aa838112439acf42e |
| 2026-11-30 18:33:42 | 2026-11-30 18:37:52 | `test-engineer` | 1 | REPROVADO | ac1fe51250fdb4973 |
| 2026-11-30 19:01:16 | 2026-11-30 19:01:27 | `infra-guardian` | 2 | APROVADO | af4b38a8d26bb7437 |
| 2026-11-30 19:01:07 | 2026-11-30 19:01:27 | `conformidade-reviewer` | 2 | APROVADO | ae6622809c5f74987 |
| 2026-11-30 19:00:58 | 2026-11-30 19:01:28 | `privacy-guardian` | 2 | APROVADO | ad88eb1ef5a2571ca |
| 2026-11-30 19:01:25 | 2026-11-30 19:01:38 | `frontend-reviewer` | 2 | APROVADO | abd44b46f757fd308 |
| 2026-11-30 19:01:34 | 2026-11-30 19:01:49 | `tenancy-guardian` | 2 | APROVADO | ab764b409deb4036a |
| 2026-11-30 19:00:38 | 2026-11-30 19:01:55 | `test-engineer` | 2 | APROVADO | abbd4bb5ae43fe4eb |
| 2026-11-30 19:00:49 | 2026-11-30 19:02:24 | `revisor-geral` | 2 | APROVADO | a6e765951059c2360 |
