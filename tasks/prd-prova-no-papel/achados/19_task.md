# Achados das revisões — `tasks/prd-prova-no-papel/19_task.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## frontend-reviewer · 1ª rodada · APROVADO · 2026-11-30 18:33:50 · `tasks/prd-prova-no-papel/19_task.md`

VEREDITO: APROVADO
Tela vista: não. O prompt traz `Fotos da tela: indisponíveis`. A vitrine não tem prova no papel aplicada, e `/professor/ler-folhas/<id>` exige o id e a câmera. Revisei pelo código e pelo diff, e não tentei o comando `foto`. A única mudança em `LeituraDeFolhas.tsx` é a resolução pedida à câmera, sem pixel, texto ou componente novo. A tela será vista na validação.
Estados: ok. O diff não toca os estados que já existiam: "Pedindo a câmera…", câmera ligada, sem câmera/negada e o vazio "Aponte a câmera para uma folha inteira, com o código à vista.". O `width` entra como `ideal`, não `exact`, então não cria erro novo de câmera. O teste do pedido à câmera foi atualizado em `LeituraDeFolhas.test.tsx:176`.
Acessibilidade: não muda. Não há rótulo, foco, contraste ou alvo de toque alterado no diff.
Chromebook fraco: sem bloqueante.
- O laço lê um quadro e só agenda o próximo quando a leitura acaba (`LeituraDeFolhas.tsx:173,176`). Os quadros de 3072 px não se acumulam.
- A fonte do bitmap é fechada (`LeituraDeFolhas.tsx:57`), e o quadro é reduzido antes de cruzar para o worker (`LeituraDeFolhas.tsx:64-65`).
- O RF10 medido no perfil ×4 do projeto (Chromebook de entrada) deu 2,2 s no pior quadro de câmera, para o limite de 4 s (`19_task.md`, "Medidas da 19.4").
- A memória do worker passou da linha de triagem de 128 MB, com pico de 154 a 328 MB. Isso foi aceito pela 4ª divergência de 30/11, está declarado e não é achado novo.
Celular: sem mudança de layout, então nada que cause rolagem horizontal ou mude alvo de toque. Não há hover nem atalho no diff. O pedido `facingMode: environment` com `width` ideal é só uma preferência, e o aparelho entrega o que tem.
Ação oficial protegida: sim, por não se aplicar. A mudança não aprova, publica nem exporta nada. A leitura continua indo para a conferência.
Bloqueantes: nenhum.
Recomendações:
- `LeituraDeFolhas.tsx:87`: pedir 3072 px ao fluxo ao vivo pode esquentar e gastar bateria no celular, e a medida de tempo foi feita só em headless, sem aparelho (`19_task.md:107`). Vale o professor tentar num celular intermediário e num Chromebook real antes da validação. O `TODO.md` já ficou de registrar isso.
- `LeituraDeFolhas.tsx:87`: o mesmo valor `LADO_DO_QUADRO_PX` serve ao `width` pedido à câmera e ao teto do bitmap. Hoje é intencional, mas a cada nova mudança de N o pedido à câmera muda junto, e o teste em `LeituraDeFolhas.test.tsx:176` tem `3072` escrito à mão. Importar `LADO_MAIOR_DO_BITMAP_PX` no teste evitaria o descompasso.

## conformidade-reviewer · 1ª rodada · APROVADO · 2026-11-30 18:33:51 · `tasks/prd-prova-no-papel/19_task.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum novo nesta tarefa. O diff mexe só em `apps/web` (o leitor determinístico, o worker e o tamanho pedido à câmera) e nos documentos da spec. Não muda nada em `apps/api`, `packages/core`, schema, job, seed ou importação. O leitor entrega a letra por questão, e a nota continua nascendo só da aprovação em lote do professor (D33, D56), num fluxo que esta tarefa não toca. Todos com autor humano? sim

Decisão autônoma sobre aluno: ausente

Aprovação registrada: ok. Não há saída de IA aqui: o leitor é determinístico e não usa IA (D83, `apps/web/src/areas/professor/prova-no-papel/leitor/constantes.ts:3`). A leitura sem conferência continua passando pelo lote que o professor aprova. A calibração deixa o leitor mais conservador onde importa:
- a linha sem registro vai à conferência, e a folha com menos da metade das linhas registradas vai inteira (`leitor/leitor.ts:96-103`);
- o rabisco que mede como rasura em X não vira letra sozinho (`prd.md`, RF8 e §8b).

Supervisão do tutor: não se aplica (a tarefa não toca o tutor)

Autonomia declarada e visível: não se aplica. Não há agente novo nem mudança de nível; o leitor está fora dos três agentes da D32.

Itens 7, 8 e 9:
- **Item 7:** sem inferência sobre o aluno. O leitor mede tinta na bolinha, mais nada.
- **Item 8 (D55):** sem nota em discursiva ou redação. A prova no papel é só objetiva.
- **Item 9:** nenhuma métrica por professor. A §9 do PRD continua "por escola, nunca por professor".

Fotos: não houve, pelo motivo dado no prompt, e o diff confirma: em `LeituraDeFolhas.tsx` só mudam a constante `LADO_DO_QUADRO_PX` e o `width: { ideal }` do `getUserMedia`, nenhum pixel novo na tela. Abri a fixture `apps/web/src/areas/professor/prova-no-papel/leitor/__fixtures__/folha-real-15.jpg`: folha sintética ("Aluno 15", "Turma: Sintética"), sem rosto, sem nota e sem conceito.

Bloqueantes: nenhum

Recomendações:
- **Folhas sem conferência:** com o limite de preenchida em 0,60 (antes 0,65), mais folhas entram no lote sem conferência. Hoje só a aprovação em lote, que esta tarefa não altera, impede que uma letra mal lida chegue à nota, e convém que ela mostre ao professor quais folhas saíram sem conferência. Isso cabe ao `frontend-reviewer`, pela regra 50 item 8, na tarefa que tocar essa tela.
- **Texto do RF8:** a taxa "7 das 14, sem mínimo" é medida em Chromium headless, não em aparelho. Vale deixar isso no texto do RF8 e não só na task, para quem montar o dossiê de conformidade (D61) não citar a taxa como garantia.

Arquivos auditados:
- apps/web/src/areas/professor/prova-no-papel/leitor/leitor.ts
- apps/web/src/areas/professor/prova-no-papel/leitor/constantes.ts
- apps/web/src/areas/professor/prova-no-papel/leitor/leitor-folha.worker.ts
- apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.tsx
- tasks/prd-prova-no-papel/prd.md
- tasks/prd-prova-no-papel/19_task.md

## tenancy-guardian · 1ª rodada · APROVADO · 2026-11-30 18:33:55 · `tasks/prd-prova-no-papel/19_task.md`

VEREDITO: APROVADO
Tabelas verificadas: nenhuma. A tarefa não tem migration nem schema novo. Nada mudou em `apps/api`, `packages/core`, `packages/shared` ou no Drizzle.
Queries verificadas: nenhuma. A tarefa não mexe em repository, endpoint, `fetch`/`useQuery`/`useMutation` nem `@Unscoped()`. Procurei `escolaId` e `anoLetivoId` no diff e não aparecem. A mudança fica no leitor da folha, que roda no navegador: abertura do bitmap em 3072 px, `dimensoes-da-foto.ts`, `registro-da-linha.ts`, marcas de canto, bolinhas e tinta. Em `apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.tsx` mudou só a resolução pedida à câmera, que agora é `LADO_MAIOR_DO_BITMAP_PX`.
Teste de isolamento: não se aplica. Não entra nenhum módulo, rota ou tabela nova, e o escopo de leitura e gravação da folha continua o de antes. Não há cláusula de escopo nova a provar.
Bloqueantes: nenhum
Recomendações:
- `apps/web/src/areas/professor/prova-no-papel/leitor/__fixtures__/folhas-reais.json` e as 18 fotos `folha-real-NN.jpg` (mais `__fixtures__/a-3072/`) vão para um repositório público. O manifesto diz que a turma é sintética, que as fotos foram recortadas e que estão sem metadados. Mesmo assim, vale o `privacy-guardian` olhar as imagens antes do pouso, para confirmar que não aparece nome, assinatura ou código de pessoa real no cabeçalho da folha. Isso é da regra 20, não do isolamento.

## privacy-guardian · 1ª rodada · APROVADO · 2026-11-30 18:34:16 · `tasks/prd-prova-no-papel/19_task.md`

VEREDITO: APROVADO

Campos pessoais tocados: nenhum. A tarefa não cria migration, DTO, endpoint, log nem envio. O que muda é a resolução em que o worker abre a foto (3072 px) e a resolução pedida à câmera. A foto continua lida no navegador e o bitmap é fechado depois da leitura (D89), em `apps/web/src/areas/professor/prova-no-papel/leitor/leitor-folha.worker.ts`. Nos arquivos de produção do `leitor/` não há `fetch`, armazenamento local nem `console`.

Fora da tabela de dados do docs/lgpd.md: nada.

Autorização por objeto: não se aplica, porque a tarefa não tem rota nem consulta.

Logs: limpos.

Auditoria: não se aplica, porque a tarefa não faz nenhuma ação que a regra 20.10 lista.

Envio externo: nenhum. A leitura é local e sem IA (D83).

Seed/fixture: sintético. Abri as 36 fotos como imagem: as 18 a 1280 em `__fixtures__/` e as 18 a 3072 em `__fixtures__/a-3072/`. Todas trazem "Nome: Aluno NN", "Turma: Sintética" e "Prova: Turma sintética 19 (calibração)". Não há rosto, nome real nem escrita à mão além das bolinhas. O QR leva um código opaco que é o mesmo do `codigo` no JSON. Percorri os segmentos dos 37 JPEG: só há APP0, DQT, DHT e SOF, sem EXIF, XMP nem COM. A guarda `sem-exif-nas-fotos.test.ts` agora exige pelo menos 37 fotos e passa a acusar também XMP com GPS e COM. O `folhas-reais.json` só tem código, letras, recorte e anotações. O campo `nota` dele é uma observação do roteiro, não uma nota de aluno.

Bloqueantes: nenhum.

Recomendações:
1. **Texto do JSON.** O `comoFoiFeita` de `__fixtures__/folhas-reais.json` diz que "a foto inteira (com o fundo da casa) não entra". Mas o recorte de cerca de 11 mm além das marcas deixa aparecer faixas do fundo: estampa de tecido nas folhas 01 e 04 (`a-3072/folha-real-01.jpg`, canto esquerdo e borda direita) e uma caneta nas 06 e 17. Não é dado de pessoa, mas o texto deveria dizer "recortada na folha, com bordas do fundo onde a folha está torta", ou o recorte deveria ser mais justo.
2. **A guarda de metadado.** `sem-exif-nas-fotos.test.ts` só reprova o que conhece: EXIF, XMP com GPS e COM. Se ela aceitasse só uma lista fixa de segmentos (APP0, DQT, DHT, SOF, DRI, ICC), também pegaria IPTC/APP13 e qualquer metadado novo de fabricante que entrar depois.
3. **As fotos originais.** As fotos inteiras, com o fundo da casa, ficam em `~/Documents/turmma-19-folhas/fotos/`, fora do repositório. Vale registrar no fechamento que elas não vão para o repositório, nem para issue ou PR.

Pergunta de fechamento: a tarefa não grava nada sobre aluno e não envia nada para fora. A resposta à secretaria segue igual à que já existia, pelo arquivo do titular.

## revisor-geral · 1ª rodada · REPROVADO · 2026-11-30 18:35:49 · `tasks/prd-prova-no-papel/19_task.md`

VEREDITO: REPROVADO

Escopo: incompleto

Aderência à Tech Spec: divergência em `cenarios.md` §3, "O fundo". O cenário pede duas entregas que nem o `19_task.md` nem o código trazem.

Portão local: carimbo válido ("portão local válido para o código atual (typecheck, lint, segredo, dependencias, unidade, alvo)").

Bloqueantes:

1. **`tasks/prd-prova-no-papel/cenarios.md`, parágrafo "O fundo" de §3 (incluído nesta árvore)**
   - O texto diz que a 19.0 "lê também as 18 **sem recorte**, fora do repositório, e escreve o resultado folha a folha no documento da tarefa". Diz também que "o conjunto gerado ganha folhas com **fundo de blocos escuros** do tamanho da marca, perto dos cantos", e que nelas o leitor acha as quatro marcas certas, ou não lê, ou manda a folha inteira à conferência, nunca uma letra errada.
   - A §5.4 da Tech Spec ("A resolução") pede o mesmo: "0 letra errada sem conferência a todo N, recortada e inteira".
   - Nenhuma das duas entregas existe:
     - (a) O `19_task.md` não tem o resultado das 18 inteiras. A única medida delas está em `.processo/divergencias/19-resolucao.md`, seção "As fotos inteiras". A pasta `.processo` está no `.gitignore`, e a medida foi feita com as constantes antigas (preenchida desde 0,62, fechamento de 0,4 mm, 9 de 14). Com as constantes que ficaram (0,60 e 0,25 mm), ninguém conferiu nem registrou 0 letra errada nas fotos inteiras. Esse limite é mais baixo, então é justamente o caso em que a conferência importa. A tomada de tempo da 19.4 rodou as fotos inteiras, mas não diz nada sobre letras erradas.
     - (b) Nenhuma folha gerada tem fundo de blocos escuros. `gerar-foto.fixture.ts` e `conjunto-gerado.ts` não desenham fundo. A tabela de testes do `19_task.md` também não tem esse cenário. O caso de `marcas-de-canto.test.ts:142` é uma imagem desenhada à mão sobre `acharMarcasDeCanto`, não o `readFolha` sobre folhas do conjunto gerado.
   - **Correção exigida:**
     - Rodar as 18 inteiras com as constantes finais. Escrever no `19_task.md` o resultado folha a folha: lida, não lida ou inteira à conferência, e as letras erradas, que precisam ser 0 a 3072 e a 1280.
     - Para as folhas geradas com fundo escuro, há dois caminhos:
       - entregar as folhas e o caso de teste, e acrescentar a linha na tabela "Testes que provam a regra";
       - ou registrar a divergência, que tira o cenário do `cenarios.md` e da `techspec.md`, com a decisão de quem pode decidir, e acrescentar a linha em "Divergências resolvidas".

Recomendações:

- `tasks/prd-prova-no-papel/techspec.md`, passo 4 da §5.4: o texto ainda diz "2048 ou mais desde a 19.0" e "≥ 0,65 preenchida". O bullet "Medida da tinta" também diz "≥ 0,65". Os valores que ficaram são 3072 e 0,60.
- `19_task.md`, parágrafo "O que falta: 19.5, …, e a Mesa": está desatualizado, porque a seção "Mutações" e a linha da divergência já existem. Tirar.
- A conta de pixels por mm a partir da homografia aparece três vezes:
  - `escalaDaFolha` em `leitor.ts`;
  - `escalaNoPonto` em `bolinhas.ts`;
  - `escalaEmPxPorMm` em `registro-da-linha.ts`.

  Deixar uma só, exportada, por exemplo em `homografia.ts`.
- `marcas-de-canto.ts`: os limites 0,5 e 0,85 de `RAZAO_MINIMA/MAXIMA_ENTRE_OS_LADOS` são constantes de calibração. Ficariam melhor em `constantes.ts`, junto das outras desta tarefa.

## infra-guardian · 1ª rodada · APROVADO · 2026-11-30 18:35:54 · `tasks/prd-prova-no-papel/19_task.md`

VEREDITO: APROVADO
Caminho quente tocado: nenhum. A mudança fica toda no cliente: o Web Worker do leitor e a resolução pedida à câmera. Nenhuma rota, fila, job, query, migration ou chamada de modelo muda, e o que chega ao servidor continua igual.
Rate limit: ok. A tarefa não muda nada no servidor, e as leituras continuam uma de cada vez por professor (`await` em sequência em `LeituraDeFolhas.tsx:193`, num worker só).
Fila e prioridade: ok, não se aplica, porque a leitura não passa por job.
Concorrência: protegida. Há um worker por tela, as fotos são lidas uma depois da outra e a resposta volta pelo `id` (`leitor/abrir-leitor.ts`). A tarefa não cria nenhuma escrita nova no servidor.
Índice e paginação: ok, não se aplica, porque a tarefa não traz query nova.
Degradação de IA: não se aplica. O leitor é determinístico e não usa IA (D83).
Migration: não se aplica.
Métrica e alerta: ok. A tarefa não põe código de servidor no caminho quente. O RF10 e o pico de memória foram medidos e declarados na 19.4, e a memória acima da linha de triagem foi aceita pelo Joaquim (`19-memoria.md`).
Bloqueantes: nenhum.
Recomendações:
- **Foto que não é JPEG, ou JPEG com o cabeçalho depois dos 256 kB.** Em `apps/web/src/areas/professor/prova-no-papel/leitor/leitor-folha.worker.ts` (função `openBitmap`), a foto que não é JPEG (HEIC convertido, PNG de captura de tela) ou o JPEG cujo SOF fica depois de `BYTES_DO_CABECALHO_DO_JPEG` é aberto sem redução. Nesse caso o pico no Chromebook fica no caso medido de 303 a 328 MB ou acima dele. Vale incluir esse caminho no item de redução de memória que vai ao `TODO.md`. Uma opção é recusar ou reduzir em duas etapas quando o arquivo passa de um tamanho.
- **Câmera a 3072 px o tempo todo.** Em `apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.tsx:87`, o fluxo pede `width: { ideal: 3072 }` sem parar, e cada quadro custa de 1,28 a 2,2 s no Chromebook ×4. Isso pesa em CPU e bateria do aparelho do professor numa turma de 35 folhas. Junte isso à medida em aparelho real que já está pendente no `TODO.md`.
- **O RF10 foi medido com CPU emulada.** A medida rodou em Chromium headless com a CPU limitada por emulação, e o ×2 do "celular intermediário" é uma aproximação. Continue registrando isso como medida pendente em aparelho, sem tratar como RF10 cumprido.

Rodei a suíte da pasta `prova-no-papel` (projeto `unidade`): 29 arquivos e 392 testes passaram.

Arquivos relevantes:
- `apps/web/src/areas/professor/prova-no-papel/leitor/leitor-folha.worker.ts`
- `apps/web/src/areas/professor/prova-no-papel/leitor/dimensoes-da-foto.ts`
- `apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.tsx`
- `tasks/prd-prova-no-papel/19_task.md`

## test-engineer · 1ª rodada · REPROVADO · 2026-11-30 18:37:52 · `tasks/prd-prova-no-papel/19_task.md`

VEREDITO: REPROVADO

Cenários exigidos:
- Caminho feliz: as 18 folhas reais a 3072 px dão 0 letra errada e a taxa declarada (pelo menos 7 das 14 boas sem conferência).
- O piso a 1280 px: 0 letra errada, sem exigir a taxa.
- Bordas do domínio: foto torta, com sombra, amassada, tirada na webcam; dúvida real no papel (duas bolinhas cheias, círculo rabiscado, borrão de caneta); lápis fraco; folha com menos da metade das linhas registradas; foto de 12 MP com o EXIF que a gira; foto menor que 3072 (não pode ser ampliada); JPEG com cabeçalho fora do padrão.
- Permissão e isolamento: não se aplicam. O leitor roda no navegador e as fixtures são sintéticas, sem dado de escola.
- Privacidade: os 36 JPEG sem EXIF, sem XMP com GPS e sem COM, porque o repositório é público.
- Concorrência: não se aplica, o worker atende um pedido por vez.

Cobertos (rodei a pasta `leitor/` e `LeituraDeFolhas.test.tsx`: 20 arquivos e 210 testes, todos verdes; o `--faltando` lista 7 linhas, todas com motivo no documento):
- As 18 a 1280 e a 3072, com 0 errada, o código do QR e a amassada lida por inteiro: `folhas-reais.test.ts:88-118`.
- A taxa de pelo menos 7 e "a 1280 menos que a 3072": `folhas-reais.test.ts:120-143`.
- Menos da metade registrada vai inteira à conferência, e a fronteira 8 de 16 também está provada: `leitor.test.ts:135` e `:144`.
- As 80 do gerado a N: `conjunto-gerado-a-n.test.ts`.
- A fração pedida, sem fechamento: `gerar-foto.fixture.test.ts`.
- 800 fica 800 e 5712 vai a 3072: `leitor-folha.worker.test.ts`.
- O gerado da 14.0 segue verde.
- A guarda de EXIF, com pelo menos 37 fotos: `sem-exif-nas-fotos.test.ts`.
- O registro local: `registro-da-linha.test.ts`.
- O fechamento: `bolinhas.test.ts`.
- O cabeçalho do JPEG: `dimensoes-da-foto.test.ts`.
- A marca cortada pelo canto e o quarteto fora da razão da folha: `marcas-de-canto.test.ts`.
- O lápis fraco nos dois lados de 0,60: `leitor.test.ts:168` e `:177`.
- A câmera pedida a 3072: `LeituraDeFolhas.test.tsx:176`.

Bloqueantes:

1. **Bug: um segundo APP1 apaga a orientação do EXIF.**
   - Onde: `apps/web/src/areas/professor/prova-no-papel/leitor/dimensoes-da-foto.ts:68`.
   - O erro: `if (marca === 0xe1) orientacao = orientacaoDoExif(...)` roda para todo APP1. A foto de celular costuma trazer o APP1 do Exif e, logo depois, um APP1 de XMP (foto em movimento, HDR, Samsung e Pixel). Para o XMP, `orientacaoDoExif` devolve 1 e apaga o 6 que veio antes.
   - O efeito: o worker (`leitor-folha.worker.ts`, `openBitmap`) pede `resizeWidth`/`resizeHeight` com largura e altura trocadas, e a foto em pé chega esticada (3072 × 2304 em vez de 2304 × 3072). A razão entre os lados do quarteto vai de cerca de 0,68 para cerca de 0,9, acima do `RAZAO_MAXIMA_ENTRE_OS_LADOS` de 0,85. A folha vira "A folha inteira na foto" no caminho mais comum, a foto de celular.
   - Nenhum teste cobre isso: `dimensoes-da-foto.test.ts:37` só monta um APP1 sozinho, e as fixtures reais já estão sem metadado.
   - Correção exigida: só o APP1 que começa com `Exif\0\0` muda `orientacao`; o que não é Exif mantém a orientação anterior. Por exemplo, `orientacaoDoExif` devolve `undefined` quando não é Exif, e a linha 68 só grava quando o valor vem. Entra um caso em `dimensoes-da-foto.test.ts`, "EXIF com orientação 6 seguido de um APP1 de XMP: largura e altura trocadas", com o bloco ` ```mutacao ` correspondente no documento.

2. **O teste não prova a metade "não por folha" da linha da tabela.**
   - Onde: `apps/web/src/areas/professor/prova-no-papel/leitor/folhas-reais.test.ts:108`.
   - O erro: a linha da tabela "conferência em cada questão de dúvida do JSON, nas 4 (15 a 18) | por questão, não por folha" aponta para este teste. Só que `outras` descarta todo `resultado === '?'`, e só a folha 16 tem questão em `duvidas` (o próprio teste, na linha 76, prova que é uma questão só). Um leitor que mandasse a folha 16 inteira à conferência passaria. A metade "não por folha" não falharia se a regra fosse removida.
   - Correção exigida: na folha 16 a 3072, afirmar que as questões fora de `duvidas` e de `conferenciaAceita` saem iguais ao papel, sem `?`. Se alguma for à conferência por motivo legítimo, afirmar pelo menos o número medido de letras do papel nessa folha, de modo que a folha inteira em `?` reprove. Ajustar também o texto da linha da tabela: a dúvida obrigatória do JSON está em 1 das 4 folhas, não nas 4.

Recomendações:
- **Pico do worker e tempo do RF10:** são medidas declaradas, sem guarda automática. Vale registrar no TODO, junto da redução de memória já prevista, que nada impede regressão até a medida no aparelho.
- **Faltam dois casos no worker:** um blob que não é JPEG (PNG) e um JPEG maior que `BYTES_DO_CABECALHO_DO_JPEG` antes do SOF. Os dois abrem a foto inteira, o que pesa justamente na memória já acima da linha de triagem.
- **Tempo da suíte de unidade:** `conjunto-gerado-a-n.test.ts` leva uns 2 min. Fica para a retro avaliar se esse arquivo vai para uma suíte própria.

## infra-guardian · 2ª rodada · APROVADO · 2026-11-30 19:01:27 · `tasks/prd-prova-no-papel/19_task.md`

VEREDITO: APROVADO
Caminho quente tocado: nenhum. A rodada 2 mexe só no leitor que roda no Web Worker do navegador, em testes e em documentos. Não muda rota, fila, IA, migration nem deploy. A câmera continua pedindo `width: { ideal: LADO_MAIOR_DO_BITMAP_PX }`, ainda 3072, e só deixou de usar o número escrito direto.
Rate limit: ok, sem rota nova nem alterada
Fila e prioridade: ok, sem job novo
Concorrência: protegida. O diff não traz escrita nova no servidor. O envio da leitura e a idempotência do RF11 não mudaram desde a rodada 1.
Índice e paginação: ok, sem query nova
Degradação de IA: não se aplica. A leitura não usa IA (D83).
Migration: não se aplica
Métrica e alerta: ok, sem código novo no servidor
Bloqueantes: nenhum
Recomendações:
- `apps/web/src/areas/professor/prova-no-papel/leitor/conjunto-gerado-com-fundo.test.ts:112`: o teste tem `timeout: 300_000` e roda 3 fundos × 20 folhas, cada uma uma imagem de 960 × 1280 com 400 px de borda, pela suíte de unidade. Vale medir quanto tempo ele soma à esteira e, se pesar, mandá-lo ao mesmo grupo lento de `folhas-reais.test.ts`. Isso afeta a esteira, não a sala.
- Rodar o leitor a 3072 px pesa no aparelho: 154 a 328 MB no worker, conforme a 19_task. Isso não toca o servidor nem a manhã de segunda. A medida no aparelho de sala (Chromebook de referência) continua indo ao `TODO.md` no fechamento, como a tarefa já registra.

## conformidade-reviewer · 2ª rodada · APROVADO · 2026-11-30 19:01:27 · `tasks/prd-prova-no-papel/19_task.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum nesta rodada. O diff não toca `Nota`, `lancadaPor`, a API, um job, um seed nem uma importação. Ele muda só o leitor da folha no navegador e os testes dele. Todos com autor humano? sim, nada mudou desde a rodada 1.

Decisão autônoma sobre aluno: ausente.

Aprovação registrada: ok. Pela D83, não há IA na prova no papel. O leitor devolve uma letra, "em branco" ou "conferência", e a dúvida vai ao professor, questão por questão. O diff reforça isso de três formas:
- `apps/web/src/areas/professor/prova-no-papel/leitor/conjunto-gerado-com-fundo.test.ts` usa três fundos e exige zero letras diferentes da desenhada sem conferência. Quando a folha não é lida, ela só pode ir a "A folha inteira na foto".
- `apps/web/src/areas/professor/prova-no-papel/leitor/folhas-reais.test.ts`, nas linhas 108 a 114, aceita `?` nas outras questões da folha 16 a 1280 px. Isso só manda mais coisa à conferência; letra errada continua reprovando.
- Entrou a mutação que mandaria todas as questões à conferência, e ela está registrada em `19_task.md`.

Supervisão do tutor: não se aplica. A tarefa não toca o tutor.

Autonomia declarada e visível: sim, sem mudança. Nenhum agente foi tocado.

Bloqueantes: nenhum.

Recomendações:
- A recomendação da rodada 1 foi aplicada. Em `tasks/prd-prova-no-papel/prd.md`, linha 60, o RF8 agora diz que a taxa de 7 das 14 foi medida em Chromium headless, não em aparelho, e que não é garantia nem promessa comercial (D61).
- A nova medida das fotos inteiras, com o fundo da casa, ficou só em `19_task.md`: 6 das 14 saem sem conferência a 3072 px e 4 a 1280 px. Vale citar esse número junto do "7 das 14" no RF8, ou na seção "A resolução" (§5.4) da techspec. Assim, qualquer material para a escola que fale da taxa não usa só o número das fotos recortadas. É texto e não bloqueia.

Não houve fotos da tela. A única mudança em `apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.test.tsx` troca o 3072 fixo pela constante `LADO_MAIOR_DO_BITMAP_PX`, sem texto novo na tela.

## privacy-guardian · 2ª rodada · APROVADO · 2026-11-30 19:01:28 · `tasks/prd-prova-no-papel/19_task.md`

VEREDITO: APROVADO

Campos pessoais tocados: nenhum. Esta rodada mexe no leitor da folha (as constantes de razão saíram de `marcas-de-canto.ts` para `constantes.ts`, e a orientação do EXIF continua valendo quando um XMP vem depois dele), nos testes, no texto `comoFoiFeita` e nos documentos da tarefa. Não há migration, rota, DTO nem campo novo. A tela só passou a pedir à câmera a resolução de `LADO_MAIOR_DO_BITMAP_PX` em vez do número 3072 escrito direto, então não aparece pixel novo.

Fora da tabela de dados do docs/lgpd.md: nada.

Autorização por objeto: ok. Esta rodada não mexe em rota nem em repository.

Logs: limpos. Nenhum log foi acrescentado.

Auditoria: presente. Esta rodada não tem ação que a exija.

Envio externo: nenhum. A foto continua sendo lida só no navegador (D89), e `dimensoesDoJpeg` lê o cabeçalho sem guardar nada.

Seed/fixture: sintético.
- Os 36 JPEGs de `__fixtures__/` não mudaram desde a rodada 1 (o diff de `*.jpg` sai vazio).
- Abri `folha-real-01.jpg` para conferir: mostra "Aluno 01", "Turma: Sintética" e "Turma sintética 19 (calibração)". Na borda aparece só a estampa da colcha, sem pessoa nem documento.
- As fotos inteiras, com o fundo da casa, continuam fora do repositório, como diz o novo `comoFoiFeita`.
- A guarda `sem-exif-nas-fotos.test.ts` agora tem uma lista fixa do que pode passar: APP0, DQT, DHT, SOF, DRI e o perfil de cor ICC. Qualquer outro segmento reprova, inclusive EXIF, XMP com ou sem GPS, IPTC, comentário (COM), MPF e APPn de fabricante. Ela percorre a pasta inteira, com `a-3072/`, e exige ao menos 37 fotos. Rodei `sem-exif-nas-fotos.test.ts` e `dimensoes-da-foto.test.ts`: 20 de 20 passaram.

As duas recomendações da rodada 1 foram aplicadas:
- **Texto `comoFoiFeita`:** agora diz que o recorte deixa bordas do fundo da casa onde a folha está torta (a colcha nas 01 e 04, a caneta nas 06 e 17).
- **Guarda de metadado:** trocou a busca de metadado conhecido pela lista fixa do que pode passar.

Bloqueantes: nenhum.

Recomendações:
- Na borda inferior esquerda de `apps/web/src/areas/professor/prova-no-papel/leitor/__fixtures__/folha-real-01.jpg` aparece um pedaço de estampa com letras ("RNIA"). Não é dado de titular nem de aluno, mas o repositório é público. Se quiserem zerar o rastro doméstico, pintem de cinza a área fora do quadrilátero das marcas ao gerar a fixture; o leitor não lê essa área. Não bloqueia.

Arquivos auditados:
- .processo/ordens/diff-19-r2.patch
- apps/web/src/areas/professor/prova-no-papel/leitor/sem-exif-nas-fotos.test.ts
- apps/web/src/areas/professor/prova-no-papel/leitor/dimensoes-da-foto.ts
- apps/web/src/areas/professor/prova-no-papel/leitor/__fixtures__/folhas-reais.json

## frontend-reviewer · 2ª rodada · APROVADO · 2026-11-30 19:01:38 · `tasks/prd-prova-no-papel/19_task.md`

VEREDITO: APROVADO
Tela vista: não (a vitrine não tem prova no papel aplicada, e `/professor/ler-folhas/<id>` exige o id e a câmera. Revisei pelo código e pelo diff.)
Estados: ok. O diff não toca nenhum estado. Carregando ("Pedindo a câmera…"), vazio ("Aponte a câmera para uma folha inteira, com o código à vista.") e erro seguem como na rodada 1.
Acessibilidade: sem mudança. `LeituraDeFolhas.tsx` não tem alteração de marcação nesta rodada, e o texto e o foco ficam como estavam.
Chromebook fraco: sem regressão. A mudança no leitor é de lógica, não de custo. `dimensoes-da-foto.ts` agora mantém a orientação do Exif quando o APP1 seguinte é XMP, o que corrige o caso de foto de celular. A câmera pede `LADO_MAIOR_DO_BITMAP_PX` (3072), o mesmo valor de antes, e é esse o valor que o teste confere.
Celular: sem mudança de layout. `LeituraDeFolhas.tsx` não aparece no diff desta rodada. Se há alteração no arquivo, ela vem da rodada 1, já aprovada. O diff mexe só em leitor, testes e documentos.
Ação oficial protegida: sim, sem mudança. Esta rodada não altera nada de nota nem de aprovação.
Bloqueantes: nenhum.
Recomendações: nenhuma nova. A recomendação da rodada 1 foi aplicada: o teste da câmera em `apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.test.tsx:177` importa `LADO_MAIOR_DO_BITMAP_PX`. A tela precisa ser vista na validação, já que não houve foto.

## test-engineer · 2ª rodada · APROVADO · 2026-11-30 19:01:55 · `tasks/prd-prova-no-papel/19_task.md`

VEREDITO: APROVADO

Cenários exigidos (rodada 2: as duas correções exigidas, mais o que o diff mexeu):
- Correção 1: um EXIF com orientação 6 seguido de um APP1 de XMP mantém a orientação.
- Correção 2: na folha 16, a conferência vem por questão, não pela folha inteira. O texto da linha da tabela também precisava mudar.
- Também afetados pelo diff: a guarda de metadado, que passou a aceitar só uma lista fixa de segmentos; o conjunto gerado com fundo de blocos escuros, que é novo; e o pedido de resolução à câmera.

Cobertos:
- **Correção 1, feita.** Em `apps/web/src/areas/professor/prova-no-papel/leitor/dimensoes-da-foto.ts`, o APP1 que não é Exif agora devolve `undefined`, e o laço guarda a orientação que já tinha (`?? orientacao`).
  - O teste novo em `dimensoes-da-foto.test.ts`, "o EXIF com orientação 6 seguido de um APP1 de XMP…", prova as duas ordens: Exif antes do XMP e XMP antes do Exif. A asserção é sobre largura e altura trocadas.
  - Só passa se o recorte `slice(2, -19)` realmente separa o APP1 do Exif. Se separasse errado, a orientação não seria lida e o resultado sairia 5712 × 4284.
  - O bloco ```mutacao `?? 1` está no documento e chega à cláusula: com o Exif antes do XMP, a orientação volta a 1 e o teste fica vermelho.
  - Os dois blocos antigos foram atualizados para o texto novo da linha.
- **Correção 2, feita.** Em `apps/web/src/areas/professor/prova-no-papel/leitor/folhas-reais.test.ts`, o teste "a conferência vem por questão, não por folha" agora exige:
  - as 8 questões da folha 16 fora de `duvidas` (4) e de `conferenciaAceita` (3);
  - nenhuma letra errada;
  - 8 de 8 iguais ao papel a 3072, portanto sem `?`, e ao menos 6 a 1280.
  - Mandar a folha inteira à conferência reprova nas duas escalas. O bloco de mutação novo em `leitor.ts:103` cita a linha que existe na árvore.
  - O texto da linha da tabela em `19_task.md` ficou certo: a dúvida obrigatória está em 1 das 4 folhas, a 16. Conferi no JSON: a 15 e a 18 não têm dúvida, e a 17 só tem `conferenciaAceita`.
- **Guarda de metadado** (`sem-exif-nas-fotos.test.ts`). A lista fixa tem casos que passam (APP0, ICC, DQT, DHT, SOF0, SOF2, DRI) e casos que reprovam (EXIF, XMP com e sem GPS, COM, IPTC, APP15 de fabricante, APP2 que não é ICC). As fotos reais seguem exigindo ao menos 37 arquivos.
- **Rodei:**
  - `dimensoes-da-foto`, `sem-exif-nas-fotos` e `folhas-reais`: 33 de 33 verdes.
  - `conjunto-gerado-com-fundo` e `LeituraDeFolhas`: 57 de 57 verdes.
- Não há `.skip` nem mock que esconda a regra, e nada chama provedor de IA. Esta rodada não tem operação concorrente.

Bloqueantes: nenhum.

Recomendações:
1. `conjunto-gerado-com-fundo.test.ts:105`: dois dos três fundos têm mínimo 0 lidas. Neles, `expect(erradas).toEqual([])` passa sem verificar nada quando nenhuma folha lê, e só a asserção sobre os avisos (`folha_inteira`) prova alguma coisa. Vale fixar o número medido (0) ou dizer no nome que o caso prova só o aviso. A linha da tabela em `19_task.md` lista a mutação "tirar a conferência do ramo da questão sem registro" para este teste, mas não há bloco ```mutacao que a cite. Como não é cláusula nova de produção, não bloqueia; fica para a validação conferir se essa mutação deixa este arquivo vermelho.
2. `LeituraDeFolhas.test.tsx:177`: trocar o literal `3072` pela constante faz o teste provar que a câmera pede o mesmo lado do bitmap, mas já nenhum teste fixa `LADO_MAIOR_DO_BITMAP_PX === 3072`. Se a constante cair para 1280, a taxa de 7 das 14 em `folhas-reais` continua medida na pasta `a-3072/`, que não depende da constante. Vale um `expect(LADO_MAIOR_DO_BITMAP_PX).toBe(3072)` junto da taxa.
3. As linhas novas da tabela para a guarda de metadado ("aceitar qualquer APPn") declaram uma mutação sobre código de teste, que o `mutacoes.ts` não aplica. Vale escrever na coluna que a prova é o próprio caso negativo ("o XMP… reprovam").

## revisor-geral · 2ª rodada · APROVADO · 2026-11-30 19:02:24 · `tasks/prd-prova-no-papel/19_task.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok
Portão local: carimbo válido (`portão local válido para o código atual (typecheck, lint, segredo, dependencias, unidade, alvo)`)
Bloqueantes: nenhum

As duas correções exigidas na 1ª rodada foram feitas.

1. **(a) As 18 fotos inteiras estão em `tasks/prd-prova-no-papel/19_task.md`**, na seção "As 18 fotos inteiras, sem recorte", folha a folha, a 3072 e a 1280, com as constantes finais (0,60 e 0,25 mm).
   - Refiz a medida por conta própria. Reduzi as 18 fotos de `~/Documents/turmma-19-folhas/fotos/` com `ffmpeg` (`scale` ao lado maior, `flags=area`) e passei pelo `readFolha` com `jpeg-js`. O resultado bate com a tabela do documento em cada folha:
     - a 3072, só a 05 não é lida;
     - a 1280, a 03 e a 05 não são lidas, e a 13 vai inteira à conferência (10 `?`);
     - todo código lido do QR é o certo;
     - **0 letra errada** nas duas escalas;
     - 6 das 14 boas saem sem conferência a 3072 e 4 a 1280.
   - Isso também confirma a frase da techspec §5.4 "0 letra errada sem conferência a todo N, recortada e inteira".
2. **(b) Fundo de blocos escuros feito.** O teste novo é `apps/web/src/areas/professor/prova-no-papel/leitor/conjunto-gerado-com-fundo.test.ts`: 20 folhas e 3 fundos, com blocos do tamanho da marca perto dos cantos e fora da folha.
   - Ele exige nenhuma letra diferente da desenhada sem conferência, e que toda folha não lida vá a `folha_inteira`.
   - A linha correspondente está em "Testes que provam a regra" no `19_task.md`.
   - O teste segue o `cenarios.md` §3, "O fundo": "acha as quatro marcas certas, não lê ou manda a folha inteira à conferência".

O resto do diff fica dentro da tarefa:
- a orientação do EXIF não se perde mais quando um APP1 de XMP vem depois dele;
- a guarda de metadado das fotos passou a aceitar só uma lista fixa de segmentos;
- `RAZAO_*` foi para `constantes.ts`;
- a techspec §5.4 foi corrigida para 3072 e 0,60;
- o RF8 do PRD ganhou a ressalva de que a medida foi feita em Chromium headless, não em aparelho;
- o caso da folha 16 foi apertado: a 3072, as 8 outras questões saem iguais ao papel.

Nada disso puxa trabalho de tarefa futura.

Recomendações:
- `conjunto-gerado-com-fundo.test.ts:105` e `:142`: nos fundos "quarteto maior" e "blocos soltos", o mínimo cai no `?? 0`, então `lidas >= 0` sempre passa. Nesses dois fundos o caminho "lida" nunca é testado. Declare a medida exata (`toBe(0)`) para que uma mudança no leitor apareça.
- `19_task.md`, seção das fotos inteiras: registre o comando da medida, a redução com `ffmpeg` e o `readFolha` sobre o JPEG. Assim ela pode ser refeita sem adivinhar, como o `comoFoiFeita` já faz para as fixtures.
- `conjunto-gerado-com-fundo.test.ts:72`: o 0,94 de `ladoDaMarcaPx` é um palpite. Derivar o lado da marca da geometria do gerador deixaria o tamanho do bloco exato.
