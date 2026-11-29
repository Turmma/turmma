# Achados das revisões — `tasks/prd-prova-no-papel/14_task.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## tenancy-guardian · 1ª rodada · APROVADO · 2026-11-29 11:28:09 · `tasks/prd-prova-no-papel/14_task.md`

VEREDITO: APROVADO

Tabelas verificadas: nenhuma. A tarefa não cria migration nem schema e não mexe em `apps/api` ou `packages/core`.

Queries verificadas: nenhuma. Não há repository, endpoint nem chamada à API. Em `apps/web/src/areas/professor/prova-no-papel/leitor/`, não aparece `fetch`, `/api`, `useQuery`, `escolaId`, `anoLetivoId`, `localStorage`, `sessionStorage` nem `indexedDB`. O worker só troca `postMessage` com a própria página (`leitor-folha.worker.ts:44`, `abrir-leitor.ts:36`). Os textos alterados (`techspec.md`, `15_task.md`, `16_task.md`, `cenarios.md`, `docs/arquitetura.md`) não mudam escopo, endpoint nem tabela. O que mudam são só o formato do código e a busca do código na lista que `GET /papel/folhas` devolve.

Teste de isolamento: não se aplica. A tarefa não tem dado de escola, não tem consulta e não tem rota, então não há escopo que um teste precise provar.

Bloqueantes: nenhum

Recomendações:
- Na 15.0 e na 16.0, o código lido do QR é texto vindo do cliente. A procura dele tem de valer só dentro da lista que `GET /papel/folhas` devolveu, com escopo de escola e de ano letivo tirado do token. Quando houver envio ao servidor, o repository tem de buscar a folha por `escolaId` do contexto mais o código. Folha de outra escola e código inexistente precisam receber a mesma resposta, 404 com o mesmo texto. Para isso, o teste de isolamento deve usar o código de uma folha da escola B com o token da escola A.
- O auditor desta tarefa é o `privacy-guardian`. A fixture `__fixtures__/folha-gerada.jpg` e o `folha-gerada.json` usam código sintético (`JPEG7K2M9QX4`) e não têm EXIF. Quanto ao isolamento entre escolas, não há o que acrescentar.

## conformidade-reviewer · 1ª rodada · APROVADO · 2026-11-29 11:28:44 · `tasks/prd-prova-no-papel/14_task.md`

VEREDITO: APROVADO

A tarefa 14.0 não grava nada, não chama IA e não toma decisão sobre o aluno. Ela entrega um leitor de folha que roda no navegador: recebe a foto e devolve o código do QR e, para cada questão, a letra, o branco ou o pedido de conferência. A letra lida não vira nota aqui. Ela segue o caminho já descrito na `techspec.md` §7b: a conferência, onde só o professor transforma dúvida em marca, e depois a aprovação do lote (D33, D56). Nenhuma das 9 verificações traz bloqueante.

Caminhos de escrita em Nota: nenhum nesta tarefa — todos com autor humano? sim, por falta de caminho
- Nada no leitor grava em `Nota` nem chama a API.
- A busca por `nota`, `fetch(`, `localStorage`, `indexedDB` e `console.` na pasta do leitor não achou nada.
- A tarefa não mexe em repository, rota, job nem seed.

Decisão autônoma sobre aluno: ausente
- O leitor só classifica a bolinha: vazia até 0,15, preenchida a partir de 0,65, dúvida entre as duas.
- A regra de nunca adivinhar está em `bolinhas.ts:24-32`: qualquer dúvida, ou duas preenchidas, vai à conferência.
- O teste `conjunto-gerado.test.ts › nenhuma letra diferente da desenhada entra sem conferência, nas 200 folhas` cobre isso, e o valor esperado vem do gerador, não do leitor.
- O piso de 0,60 (`constantes.ts`, `PISO_DA_PREENCHIDA`) impede que a calibração da 19.0 deixe uma meia-lua passar por letra.
- Aprovação e reprovação do aluno não aparecem em nenhum lugar.

Aprovação registrada: ok
- O leitor não produz saída de IA (D83: sem IA na leitura; `constantes.ts:1-4` diz que ele é determinístico).
- A aprovação humana do que ele lê está na conferência (16.0) e no lote (D33, D56), sem mudança nesta tarefa.
- A exceção do tutor (D47) não aparece.

Supervisão do tutor: ok
- A tarefa não toca o tutor.

Autonomia declarada e visível: sim
- Não há agente novo: o leitor não é agente de IA e não pede nível.
- A `techspec.md` §7b classifica a prova no papel como "Alto risco, sem modelo" (AIA §1.10).

Os outros pontos da lista:
- **Auditoria (item 6):** não se aplica, porque não há saída de IA para registrar. As ações auditadas da spec (`prova_papel.leitura_substituida`, `respostas_desfeitas`) são de tarefas posteriores.
- **Supervisão não é vigilância (item 7):** o leitor não mede tempo, navegação nem comportamento, e não infere estado emocional. As `fracoes` por bolinha dizem só quanto da bolinha está pintado, não descrevem o aluno.
- **D46 e D55:** a prova é objetiva, sem discursiva nem redação, e nenhum campo sugere nota.
- **Medir o professor (D45, item 9):** nenhuma métrica de professor.

Bloqueantes: nenhum

Recomendações:
- `apps/web/src/areas/professor/prova-no-papel/leitor/__fixtures__/folha-gerada.json:2`: o campo `comoFoiFeita` ainda diz `gerarFotoDeTeste`, mas a função foi renomeada para `generateFotoDeTeste`. Basta trocar o texto, para quem auditar a fixture achar a função certa.
- `tasks/prd-prova-no-papel/15_task.md` e 16.0: ao ligar o leitor à tela, vale conferir que a letra lida sem conferência nunca aparece ao aluno nem entra em resposta corrigida antes do lote aprovado. A §7b já exige isso ("as rotas do aluno ficam mudas ... até o lote aprovado"). É o ponto em que a regra 70 volta a valer para este fluxo.
- `docs/regulacao.md` não fala da prova no papel. Não precisa por enquanto, porque não há IA na leitura, mas uma linha dizendo que a leitura óptica é determinística (D83) e que a nota passa pela conferência e pelo lote (D33, D56) ajudaria o dossiê de conformidade (D61) a responder à escola.

## privacy-guardian · 1ª rodada · APROVADO · 2026-11-29 11:29:02 · `tasks/prd-prova-no-papel/14_task.md`

VEREDITO: APROVADO

**Campos pessoais tocados:** a imagem da folha de resposta e o recorte da linha em conferência. Os dois ficam só na memória do Web Worker e da página. Nenhum campo novo vai para banco, storage, log, armazenamento do navegador ou API. O código do QR é opaco e o leitor só devolve o texto dele.

**Fora da tabela de dados do docs/lgpd.md:** nada. A imagem e o recorte já estão na linha 60 de `docs/lgpd.md`: retenção "nenhuma", só na memória da página, e "a dúvida é conferida na hora, pelo recorte na tela" (D89). Também batem com o N20 de `docs/aia/correcao-de-objetiva.md`. O recorte cobre só a faixa da linha, 10 mm de altura, do número às bolinhas (`cinza-da-folha.ts:35-41`), sem o cabeçalho com o nome. Só a questão em conferência ganha recorte (`leitor.ts:90`), e `leitor.test.ts:103` prova o positivo e o negativo.

**Autorização por objeto:** não se aplica. A tarefa não cria rota, repository nem query. Quem confere o código do QR contra a lista de folhas da prova é a tela da 15.0 (`GET /papel/folhas`), e isso está registrado em `15_task.md`. A autorização desse endpoint será auditada lá.

**Logs:** limpos. O leitor não chama `console`, `fetch`, `sendBeacon`, `localStorage`, `sessionStorage`, `indexedDB`, `caches` nem `WebSocket`. O erro do worker vira a resposta `ilegivel`, sem conteúdo nenhum.

**Auditoria:** nenhuma ação desta tarefa exige registro. Não há leitura por coordenação ou rede, exportação, nota, permissão nem saída de IA. A leitura é determinística e não usa IA (D83).

**Envio externo:** nenhum. O `jsqr` roda no navegador. O build prova que ele só existe no arquivo do worker, sem chunk de JS que o leve (`chunk-names.test.ts`). Nada vai à rede e nada entra em `ExecucaoAgente` porque não há IA.

**Seed/fixture:** sintético. `__fixtures__/folha-gerada.jpg` sai do gerador com semente fixa. Ele não desenha nome nem dado de pessoa, e o código `JPEG7K2M9QX4` é inventado. Li os marcadores do arquivo: só SOI, APP0 JFIF, DQT, SOF0 e DHT, sem APP1/EXIF. A guarda `sem-exif-nas-fotos.test.ts` passa, assim como `processar-pedido.test.ts` e `leitor.test.ts` (27 testes verdes).

**Ciclo de vida da imagem:** o worker fecha o `ImageBitmap` de entrada no `finally` (`leitor-folha.worker.ts:24-38`), e `leitor-folha.worker.test.ts:90,131,141` prova isso. O quadro da câmera vai na lista de transferência (`abrir-leitor.ts:36`). Revogar a URL do Blob é trabalho da 15.0 e já está previsto lá.

**Pergunta de fechamento:** a tarefa não guarda nada sobre o aluno e não envia nada a lugar nenhum. A resposta do sistema sobre o aluno não muda.

**Bloqueantes:** nenhum.

**Recomendações:**
1. `apps/web/src/areas/professor/prova-no-papel/leitor/sem-exif-nas-fotos.test.ts:21-35`: a guarda acusa só o APP1 `Exif\0\0`. O XMP (APP1 `http://ns.adobe.com/xap/1.0/`) pode trazer GPS (`exif:GPSLatitude`) em foto editada ou exportada, e o segmento COM (`FF FE`) pode trazer texto livre. Antes das 24 fotos reais da 19.0 entrarem no repositório público, vale acusar também o XMP com `GPS` e o COM, ou exigir que a foto entre reescrita só com JFIF. O risco é a localização de quem fotografou, não dado de aluno, e por isso não bloqueia.
2. `apps/web/src/areas/professor/prova-no-papel/leitor/__fixtures__/folha-gerada.json:2`: o campo `comoFoiFeita` ainda cita `gerarFotoDeTeste`, que agora se chama `generateFotoDeTeste`.
3. Para a 15.0 e a 16.0: o `recorte` (RGBA) chega à thread principal por `postMessage`. Convém exigir lá que ele seja descartado ao sair da conferência e que nunca vire `toDataURL` em atributo, URL ou armazenamento do navegador. O `15_task.md` cobre as fotos, mas não diz isso do recorte.

## infra-guardian · 1ª rodada · APROVADO · 2026-11-29 11:29:30 · `tasks/prd-prova-no-papel/14_task.md`

VEREDITO: APROVADO
Caminho quente tocado: nenhum. Todo o código roda no navegador do professor, num Web Worker. A tarefa não tem request, fila, banco, chamada de IA nem migration. Os 106 testes da pasta `leitor/` passam.
Rate limit: ok. A tarefa não cria rota nem limite novo.
Fila e prioridade: ok. Nada vai para a fila. A leitura é CPU do aparelho do professor, que não divide nada com as outras escolas às 10h.
Concorrência: protegida. Não há banco. O worker responde pelo `id`, também fora de ordem, e isso está testado (`abrir-leitor.test.ts`).
Índice e paginação: ok. Não há query.
Degradação de IA: não se aplica. A leitura não usa IA (RF8 e RF9).
Migration: não se aplica.
Métrica e alerta: ok. Não há código novo no servidor e nenhum alerta novo.
Bloqueantes: nenhum.
Recomendações:
- `apps/web/src/areas/professor/prova-no-papel/leitor/processar-pedido.ts:115`: o `readFolha` roda fora do `try`. Se ele lançar (por exemplo, o `RangeError` de `faixaDaLinha` em `cinza-da-folha.ts:37`, quando a geometria não bate), a promessa de `leitor-folha.worker.ts:86` rejeita sem tratamento. Nada volta à tela, e a rejeição sem tratamento num worker não dispara o `error` que o `falhar` de `abrir-leitor.ts:29` escuta. A leitura fica pendurada, ao contrário do que diz o comentário da linha 104 ("nunca exceção que some no worker"). Só acontece com geometria inconsistente, por isso não bloqueia. Mesmo assim, vale pôr o `readFolha` dentro do `try`, responder `ilegivel` e acrescentar o caso ao `processar-pedido.test.ts`.
- Para a 15.0: no modo câmera, a tela precisa mandar o próximo quadro só depois da resposta do anterior. Sem isso, num Chromebook lento os `ImageBitmap` se acumulam na fila de mensagens do worker. O `read` também não tem prazo: um prazo do lado da tela, que caia em `ilegivel`, evita que o botão fique preso.

## revisor-geral · 1ª rodada · REPROVADO · 2026-11-29 11:30:46 · `tasks/prd-prova-no-papel/14_task.md`

VEREDITO: REPROVADO

Escopo: respeitado. O leitor, o worker, o gerador, as 200 folhas, a guarda de EXIF e o chunk com teto provado no build de entrada virtual estão feitos. A entrada no `.size-limit.json` passou para a 15.0, e isso está registrado na `techspec.md` §11 e no `15_task.md` (15.2, "Arquivos previstos" e "Testes"). O `recorte` em `QuestaoLida` atende o RF8, que já pede ao professor o recorte da linha. Nada da tela foi adiantado.

Aderência à Tech Spec: divergência na §5, passo 4 ("`createImageBitmap` a 1280 px").

Portão local: carimbo válido (typecheck, lint, segredo, dependências, unidade, alvo).

Bloqueantes:

1. **A foto é aberta no tamanho original, não a 1280 px.** O problema está em `apps/web/src/areas/professor/prova-no-papel/leitor/leitor-folha.worker.ts:26`, e o comentário errado nas linhas 21 a 23.
   - A §5, passo 4, pede `createImageBitmap` a 1280 px.
   - O código chama `createImageBitmap(fonte)` sem `resizeWidth` nem `resizeHeight`. A foto de 12 megapixels é aberta inteira, uns 48 MB em RGBA, e só depois o `OffscreenCanvas` a reduz para 1280.
   - O comentário diz o contrário: "a foto de 12 megapixels do celular não passa disso na memória do Chromebook". Diz também que "o bitmap de entrada e o intermediário são fechados", mas não existe bitmap intermediário: só o original é fechado.
   - É uma divergência da Tech Spec, decidida em silêncio, justo na propriedade que o número 1280 garante: a memória no Chromebook de referência.
   - Correção exigida, uma das duas:
     - (a) abrir já reduzido, com `createImageBitmap(fonte, { resizeWidth | resizeHeight, resizeQuality })`, e manter o teste do worker provando o tamanho;
     - (b) manter o caminho atual, mas corrigir o comentário e registrar a divergência. Ela entra na `techspec.md` §5, passo 4: a foto abre no tamanho original, uma por vez, e é reduzida a 1280 no canvas. E ganha uma linha na tabela "Divergências resolvidas nesta tarefa" do `14_task.md`.

Recomendações:

- **Erro na leitura deixa a tela esperando para sempre.** Em `processar-pedido.ts:26` e `leitor-folha.worker.ts:43`, só a abertura da imagem tem `try`. Se `readFolha` lançar (o `jsqr`, ou o `RangeError` de `faixaDaLinha`), a promessa rejeita, o `void` some com o erro e nenhuma resposta volta. O `read()` de `abrir-leitor.ts` fica pendente, e a fila "uma foto por vez" da 15.0 trava. Responder `ilegivel` também nesse caso.
- **Comentários que falam do `.size-limit.json` como se a entrada já existisse:** `chunk-names.ts` ("Tem teto próprio de 40 kB no `.size-limit.json`", e o JSDoc de `LEITOR_DA_FOLHA`, "que o `.size-limit.json` mede por este nome") e `chunk-names.test.ts` ("o do `.size-limit.json`"). Hoje isso só é verdade no teste de build. Dizer que a entrada chega na 15.0.
- **Nome antigo na fixture:** `__fixtures__/folha-gerada.json`, em `comoFoiFeita`, ainda diz `gerarFotoDeTeste`. Também não há no repositório o script que gera de novo o `folha-gerada.jpg` a partir do pedido.
- **Divergência de 960 × 1280 mal apontada:** a tabela aponta para `cenarios.md` §3, que não fala dela. Não é divergência de nada escrito na spec, porque a spec não fixa o tamanho do gerador. Tirar da tabela ou corrigir o lugar.
- **Fora da guarda de EXIF:** o XMP também pode levar GPS (`exif:GPSLatitude`), e a guarda o deixa passar de propósito. Vale perguntar ao `privacy-guardian` se as 24 fotos reais da 19.0 devem ser recusadas com XMP de posição.
- **Lápis fraco não é desenhado:** o gerador só desenha a dúvida pela forma (meia-lua e X), sempre no mesmo grafite. A cobertura linear, que é o motivo da divergência da "fração escura", não é exercitada com lápis claro em bolinha cheia. Só o conjunto real da 19.0 cobre isso.

## test-engineer · 1ª rodada · REPROVADO · 2026-11-29 11:33:02 · `tasks/prd-prova-no-papel/14_task.md`

VEREDITO: REPROVADO

**Cenários exigidos:**
- **Caminho feliz:** a folha reta e limpa sai com o código do QR e, em cada questão, a letra ou o branco que o gerador desenhou.
- **Bordas do domínio:**
  - prova fotografada torta (15° para os dois lados), com 20% de perspectiva, de cabeça para baixo ou deitada;
  - sombra em gradiente, ruído e desfoque;
  - foto sem um dos quatro cantos, foto escura, folha sem QR, QR sem texto, imagem sem folha;
  - duas marcas na mesma questão, meia-lua de 0,2 a 0,55, rasura em X, marca fraca ou lápis fraco (PRD RF8 e a tabela de bordas do PRD);
  - as fronteiras 0,15/0,16 e 0,64/0,65, e o piso de 0,60.
- **Taxa declarada:** nas 200 folhas geradas, nenhuma letra errada entra sem conferência, e ao menos 90% das 120 boas saem sem conferência.
- **Privacidade:** o recorte vai só nas questões em conferência, o worker fecha o bitmap, e a guarda reprova JPEG com EXIF.
- **Concorrência:** respostas do worker fora de ordem, os dois quadros iguais da câmera, e um quadro que não lê no meio do par.
- **Permissão e isolamento:** não se aplicam. A tarefa não tem rota nem repository, a imagem não sai do navegador e não há `escolaId`. Isso fica para a 15.0.

**Cobertos:** cada linha da tabela "Testes que provam a regra" tem o seu caso, citado pelo nome, e todos existem.
- Rodei `npx vitest run --project unidade .../leitor/`: 15 arquivos e 106 casos verdes, em 48 s.
- Rodei `npx vitest run apps/web/chunk-names.test.ts -t leitor`: 4 casos verdes, com três builds de verdade.
- O `--faltando` do documento não lista nenhuma linha sem bloco.
- Não há `.skip`, `.only`, teste comentado, `console`, `fetch` nem `localStorage` na pasta.
- Não há chamada de IA: o leitor é determinístico e os testes usam fotos geradas com semente fixa.
- O esperado vem sempre do desenho, nunca do leitor.
- A homografia distingue o mapa projetivo do afim (o centro vai a 3,75, e não a 5).

**Bloqueantes:**
1. **A regra da anisotropia não tem teste que chegue a ela.**
   - O caso `apps/web/src/areas/professor/prova-no-papel/leitor/marcas-de-canto.test.ts:92` ("o traço comprido ... a anisotropia o recusa") desenha um traço de 96 × 6 px. A solidez dele é perto de 8,0, bem acima de `SOLIDEZ_MAXIMA` (1,2).
   - Por isso ele é recusado em `marcas-de-canto.ts:84`, antes de chegar à regra da anisotropia em `marcas-de-canto.ts:87` (`return meio + desvio <= ANISOTROPIA_MAXIMA * (meio - desvio)`).
   - Trocar essa linha por `return true` deixa o caso verde. A regra só decide em blocos com proporção entre uns 1,27 e 1,86, e nenhum caso tem um bloco assim.
   - A linha também não tem bloco em "Mutações". O `--faltando` não a lista porque é um `return` com comparação, e não um `if` ou ternário. A resposta 1 da autoconferência ("todo termo composto tem bloco") não cobre esse caso.
   - **Correção exigida:**
     - trocar o traço por um retângulo de uns 30 × 20 px (solidez de uns 1,08, anisotropia de uns 2,25) e esperar `toBeUndefined()`;
     - pôr ao lado o par que passa, um quase-quadrado de 24 × 22 px, que deve dar `toBeDefined()`;
     - acrescentar o bloco `-return meio + desvio <= ANISOTROPIA_MAXIMA * (meio - desvio)` / `+return true`, com `falha: toBeUndefined()`, citando esse caso.

**Recomendações:**
- **Marca fraca (PRD RF8 e a borda "Lápis fraco ou caneta clara: conferência").** Nenhum teste da 14.0 desenha uma bolinha inteira com tinta clara. A "fraca" do conjunto é a meia-lua, com grafite pleno.
  - O comentário de `tinta.ts:9` diz que o lápis claro "vai à conferência, e não vira branco". Pela cobertura linear, isso só vale até uns 0,88 do cinza do papel. Um traço mais claro que isso mede no máximo 0,15 e vira branco sem conferência.
  - Sugiro um caso em `leitor.test.ts` com a tinta a 0,5 e a 0,75 do papel, esperando conferência. O limite de baixo deve ir escrito para a 19.0, que tem 3 folhas reais de lápis fraco.
- **A coluna "O que distingue" da linha "≥ 90% das 120 boas" diz que "preenchida em 0,45 derruba".** Não derruba esse caso: as boas só têm frações perto de 1 e de 0, e quem cai com 0,45 são os casos "nenhuma letra" e "toda bolinha entre 0,2 e 0,55". O que derruba a taxa é um limiar alto. Sugiro um bloco `BOLINHA_PREENCHIDA_DESDE = 0.98` citando `conjunto-gerado.test.ts › ao menos 90%`, para provar que a taxa pode ficar vermelha.
- **O nome do caso em `marcas-de-canto.test.ts:161`** ("a foto de cabeça para baixo") não corresponde ao que ele faz: não gira nada, só acrescenta um ponto de 1 px. A orientação de cabeça para baixo de verdade está em `leitor.test.ts`.
- **O comentário de `marcas-de-canto.ts:22` está invertido.** Ele diz "uma bolinha cheia, 3,3 vezes uma marca", mas a marca de canto é que tem umas 3,3 vezes a área da bolinha. O nome do caso em `marcas-de-canto.test.ts:100` repete o erro.
- **`__fixtures__/folha-gerada.json`:** o campo `comoFoiFeita` ainda cita `gerarFotoDeTeste`, o nome antigo. Também falta escrever como o JPEG se refaz.
- **Concorrência da câmera:** `processar-pedido.test.ts` só manda os quadros em sequência, com `await`. Um caso com dois quadros no ar ao mesmo tempo (`Promise.all`) ainda deve dar `aguardando` e depois `lida`. Isso deixaria o contrato pronto para a 15.0, que vai mandar quadros sem esperar a resposta.
- **O caso "a cerca" de `chunk-names.test.ts`** passa sozinho, sem provar nada. Quem de fato reprova se o `leitor-folha-*.js` sumir é o `toHaveLength(1)` do primeiro caso. O nome poderia dizer isso.
- **O `--faltando`** não lista `return` com comparação booleana. Cabe uma nota na retro sobre `tools/processo/mutacoes.ts`.

Arquivos citados (todos em ``):
- `apps/web/src/areas/professor/prova-no-papel/leitor/marcas-de-canto.ts`
- `apps/web/src/areas/professor/prova-no-papel/leitor/marcas-de-canto.test.ts`
- `apps/web/src/areas/professor/prova-no-papel/leitor/tinta.ts`
- `apps/web/src/areas/professor/prova-no-papel/leitor/__fixtures__/folha-gerada.json`
- `tasks/prd-prova-no-papel/14_task.md`

## tenancy-guardian · 2ª rodada · APROVADO · 2026-11-29 12:00:41 · `tasks/prd-prova-no-papel/14_task.md`

VEREDITO: APROVADO

Tabelas verificadas: nenhuma. O diff da rodada 2 não traz migration nem schema, e não toca `apps/api` nem `packages/core`.

Queries verificadas: nenhuma. As mudanças de código ficam só no leitor do navegador, em `apps/web/src/areas/professor/prova-no-papel/leitor/`:
- `leitor-folha.worker.ts` passou a usar `createImageBitmap` com `resizeWidth`.
- `processar-pedido.ts` agora põe o `readFolha` dentro do `try`.
- `marcas-de-canto.ts` e `tinta.ts` só mudaram comentários.
- Há testes e fixtures novos, e mudaram comentários em `apps/web/chunk-names.ts` e `apps/web/chunk-names.test.ts`.

Nada disso chama a API (`fetch`, `useQuery`), lê `escolaId` ou `anoLetivoId`, nem grava no armazenamento do navegador. O texto novo em `tasks/prd-prova-no-papel/15_task.md` passa para a 15.0 a recomendação de isolamento da rodada 1. O texto novo em `tasks/prd-prova-no-papel/16_task.md` trata do recorte e da conferência, e nenhum dos dois muda escopo, rota ou tabela.

Teste de isolamento: não se aplica. Não há dado de escola, consulta nem endpoint nesta tarefa.

Correções exigidas na rodada 1: nenhuma, então não havia nada a conferir.

Bloqueantes: nenhum

Recomendações:
- `tasks/prd-prova-no-papel/15_task.md:27-28`: o texto copiado da recomendação diz que o repository busca a folha por "`escolaId` do contexto mais o código", e deixou de fora o `anoLetivoId`, que a recomendação da rodada 1 incluía. Se a folha estiver ligada a uma avaliação que varia por ano letivo, a 15.0 deve aplicar também o `anoLetivoId` tirado do token. O texto também deve dizer isso, para quem implementar não ler como se bastasse o `escolaId`.

## revisor-geral · 2ª rodada · APROVADO · 2026-11-29 12:00:50 · `tasks/prd-prova-no-papel/14_task.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok
Portão local: carimbo válido

**Correção exigida na 1ª rodada: feita, pela opção (a).**
- Em `apps/web/src/areas/professor/prova-no-papel/leitor/leitor-folha.worker.ts:28` a foto agora abre já reduzida, com `createImageBitmap(fonte, { resizeWidth: LADO_MAIOR_DO_BITMAP_PX, resizeQuality: 'medium' })`. É o que a `techspec.md` pede no §5, passo 4 ("`createImageBitmap` a 1280 px").
- O comentário das linhas 20 a 26 agora descreve o caminho real.
- O teste em `apps/web/src/areas/professor/prova-no-papel/leitor/leitor-folha.worker.test.ts` mostra que a foto abre uma vez só e já com o redimensionamento, e que o bitmap aberto é fechado.
- A mutação do `14_task.md` foi refeita sobre a linha nova.

**O resto do diff não abre problema.**
- O `processar-pedido.ts` agora põe o `readFolha` dentro do `try`. Se a leitura der erro, a resposta é `ilegivel` e o worker não cai. Tem teste e mutação para isso.
- Os testes novos têm entrada na tabela de cenários: anisotropia, lápis fraco, dois quadros da câmera ao mesmo tempo e o JPEG da fixture refeito byte a byte.
- Saiu da tabela de divergências a linha "960 × 1280", que apontava para o lugar errado, como o achado da 1ª rodada pedia. A spec não fixa o tamanho do gerador.
- As recomendações dos guardiões foram para a 15.0 e a 16.0 como texto de contexto, sem código adiantado.
- Os comentários de `chunk-names.ts` e `chunk-names.test.ts` foram corrigidos e não dizem mais que a entrada no `.size-limit.json` já existe. Ela chega com a 15.0, como diz a divergência registrada.

Bloqueantes: nenhum

Recomendações:
1. `apps/web/src/areas/professor/prova-no-papel/leitor/leitor-folha.worker.ts:28`: só `resizeWidth`, sem olhar o tamanho de origem, também amplia a foto com menos de 1280 px de largura. Antes ela não era ampliada. Não estoura memória, mas muda a entrada do leitor nesse caso. Vale a 19.0 conferir com foto pequena real. Outra saída é só reduzir quando a origem for maior.
2. A 19.0 deveria anotar a ordem entre orientação do EXIF e redimensionamento no Chrome do ChromeOS e do Android, com uma foto em pé de verdade. Nos dois casos a memória fica limitada, mas o comentário afirma uma ordem que nenhum teste mostra.
3. O bloco de mutação do `processar-pedido.ts` no `14_task.md` (linhas 413 a 430 do diff) troca o trecho inteiro pela versão antiga. Funciona como mutante, mas é mais difícil de ler que uma linha só, por exemplo tirar o `readFolha` do `try`.

## infra-guardian · 2ª rodada · APROVADO · 2026-11-29 12:01:05 · `tasks/prd-prova-no-papel/14_task.md`

VEREDITO: APROVADO
Caminho quente tocado: nenhum. O diff da rodada 2 mexe só no código do navegador (o Web Worker do leitor), em testes, em comentários e em textos de tarefa. Não há request, fila, banco, IA nem migration.
Rate limit: ok. Nenhuma rota ou limite novo.
Fila e prioridade: ok. Nada vai à fila.
Concorrência: protegida. O novo caso `processar-pedido.test.ts › câmera: dois quadros no ar ao mesmo tempo` prova que cada resposta volta no seu `id` com `Promise.all`. Rodei `processar-pedido.test.ts` e `leitor-folha.worker.test.ts`: 15 de 15 verdes.
Índice e paginação: ok. Não há query.
Degradação de IA: não se aplica.
Migration: não se aplica.
Métrica e alerta: ok. Nada novo no servidor e nenhum alerta novo.
Bloqueantes: nenhum.

As duas recomendações da minha rodada 1 foram atendidas:
- Em `apps/web/src/areas/professor/prova-no-papel/leitor/processar-pedido.ts`, o `readFolha` agora roda dentro do `try` e, se lançar, responde `ilegivel`. O caso `a leitura que lança responde ilegível…` prova isso, e o bloco de mutação está registrado.
- Em `tasks/prd-prova-no-papel/15_task.md`, o envio do próximo quadro da câmera só depois da resposta do anterior e o prazo do `read` do lado da tela ficaram registrados como obrigação da tela.

O `createImageBitmap(fonte, { resizeWidth: 1280, resizeQuality: 'medium' })`, em `apps/web/src/areas/professor/prova-no-papel/leitor/leitor-folha.worker.ts`, deixa de abrir a foto de 12 megapixels inteira, uns 48 MB em RGBA, no Chromebook.

Recomendações:
- `leitor-folha.worker.ts`, na abertura da foto: o `resizeWidth` fixo também amplia a foto com menos de 1280 px de largura, e a foto gravada em pé abre com mais de 1280 px de altura (uns 1280 × 1707, perto de 8,7 MB). Nenhuma das duas coisas é problema de carga. Vale a 19.0 conferir com as fotos reais se ampliar a foto pequena prejudica a leitura. Se prejudicar, a solução é escolher `resizeWidth` ou `resizeHeight` pelas dimensões, lidas antes da abertura.
- O `.then` do listener de `message`, em `leitor-folha.worker.ts`, continua sem `.catch`. Hoje nada fora do `try` lança, mas um `.catch` que responda `ilegivel` fecharia o caso de vez.

## privacy-guardian · 2ª rodada · APROVADO · 2026-11-29 12:01:07 · `tasks/prd-prova-no-papel/14_task.md`

VEREDITO: APROVADO

Esta segunda rodada audita só o diff `203c3de9..fdc6a527` (15 arquivos fora de `achados/`) e o que ele afeta. A primeira rodada não exigiu correção, então não havia correção a conferir. Das três recomendações que fiz lá, duas foram atendidas e uma foi apenas encaminhada.

Campos pessoais tocados: nenhum campo novo. Continuam só a imagem da folha e o recorte da linha em conferência, os dois apenas na memória do worker e da página, como antes. A mudança no worker reduz a foto já na abertura, com `createImageBitmap(fonte, { resizeWidth: 1280, resizeQuality: 'medium' })` em `leitor-folha.worker.ts:28`. Com isso existe um bitmap só, e ele continua sendo fechado no `finally`. O caso novo `leitor-folha.worker.test.ts › a foto grande é aberta já reduzida…` prova essas duas coisas.

Fora da tabela de dados do docs/lgpd.md: nada. A imagem e o recorte seguem cobertos pela linha 60 (retenção "nenhuma", D89).

Autorização por objeto: não se aplica. Não há rota, repository nem query. O cuidado com o código do QR na 15.0 ficou escrito em `15_task.md`, item (1): busca por `escolaId` do contexto e 404 igual para folha de outra escola e para código inexistente.

Logs: limpos. Na pasta `leitor/`, fora dos testes, não há `console`, `fetch`, `localStorage`, `sessionStorage`, `indexedDB`, `toDataURL` nem `sendBeacon`. Quando a leitura lança erro, a resposta agora é `{ tipo: 'ilegivel', id }`, sem conteúdo (`processar-pedido.ts:21-25`), e o erro não aparece no corpo.

Auditoria: não exigida. Não há leitura por coordenação ou rede, exportação, nota, permissão nem saída de IA.

Envio externo: nenhum. O leitor é determinístico, roda no navegador e não usa IA (D83), então não há `ExecucaoAgente` a registrar.

Seed/fixture: sintético.
- O `folha-gerada.jpg` não mudou entre os dois commits. Li os marcadores do arquivo: só APP0 JFIF, DQT, SOF0, DHT e SOS, sem APP1/EXIF, sem XMP e sem COM.
- O teste novo, `foto-em-jpeg.test.ts › o JPEG se refaz do pedido do gabarito, byte a byte`, refaz o arquivo pelo gerador com o `jpeg-js`, que não grava EXIF. Ele só regrava a fixture quando `REFAZER_FIXTURE=1`. Fora disso, só compara.
- O caso `lápis fraco` de `leitor.test.ts` trabalha sobre fotos geradas.
- Rodei `foto-em-jpeg`, `processar-pedido`, `leitor-folha.worker` e `sem-exif-nas-fotos`: 23 casos verdes.

Recomendações da 1ª rodada:
- Atendida: o nome em `folha-gerada.json:2`, que agora diz `generateFotoDeTeste`, com a instrução para refazer o arquivo.
- Atendida: o descarte do recorte, sem `toDataURL` em atributo, URL ou armazenamento, ficou exigido em `16_task.md:19-20`.
- Encaminhada, não atendida: o XMP com GPS e o segmento COM na guarda de EXIF.

Pergunta de fechamento: a tarefa não guarda nada sobre o aluno e não envia nada a lugar nenhum. A resposta do sistema sobre o aluno não muda.

Bloqueantes: nenhum.

Recomendações:
1. `tasks/prd-prova-no-papel/14_task.md`, tabela "Recomendações sem aplicar": o destino da recomendação do XMP/COM é `19_task.md` 19.2, mas o `19_task.md` não foi alterado. A linha 19.2 e a 54 falam só de EXIF. Antes das 24 fotos reais entrarem no repositório público, que é o caso aqui, vale escrever em 19.2 uma de duas coisas: que a guarda passa a acusar também o XMP com `GPS` e o segmento COM, ou que toda foto entra reescrita só com JFIF.
2. `foto-em-jpeg.test.ts:91`: um teste que grava em `__fixtures__/` por variável de ambiente pode acabar no CI ou na máquina de alguém com a variável ligada. Não é risco de dado, porque o conteúdo é sintético. Mesmo assim, vale lembrar que a guarda `sem-exif-nas-fotos.test.ts` também confere o arquivo regravado, e que ela precisa continuar cobrindo essa pasta.

## conformidade-reviewer · 2ª rodada · APROVADO · 2026-11-29 12:01:08 · `tasks/prd-prova-no-papel/14_task.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum nesta rodada. O diff não toca repository, rota, job, seed, importação nem webhook, e na pasta `leitor/` não há `nota`, `fetch(`, `localStorage` nem `console.`. Todos com autor humano? sim, porque não existe caminho.

Decisão autônoma sobre aluno: ausente. As mudanças do diff fazem o leitor mandar mais casos ao professor, nunca menos:
- `processar-pedido.ts:19-25` agora responde `ilegivel` também quando a leitura falha, e não só quando a abertura da imagem falha.
- O novo caso de lápis fraco (`leitor.test.ts`, "lápis fraco") manda à conferência a bolinha cheia em tinta a 0,5 e a 0,75 do papel.
- A tinta a 0,9 do papel ainda sai como branco sem conferência. É limite físico do leitor, já declarado em `tinta.ts:9` e deixado para a 19.0 calibrar com as folhas reais. Não é decisão sobre o aluno.

A letra lida continua seguindo o caminho conferência, depois lote, depois aprovação (D33, D56), sem mudança.

Aprovação registrada: ok. O leitor não produz saída de IA (D83). Minha recomendação da 1ª rodada sobre a letra lida não chegar ao aluno antes do lote virou requisito em dois lugares:
- `tasks/prd-prova-no-papel/15_task.md:27-32`, item (2);
- `tasks/prd-prova-no-papel/16_task.md:19-20`: só a letra que o professor confirma vira resposta corrigida.

A exceção do tutor (D47) não aparece.

Supervisão do tutor: ok. Não é tocado.

Autonomia declarada e visível: sim. Não há agente novo, e o leitor continua classificado como "Alto risco, sem modelo" (`techspec.md` §7b).

Os outros pontos da lista:
- **Auditoria (item 6):** não se aplica, porque não há saída de IA.
- **Vigilância (item 7):** o leitor não mede tempo, navegação nem comportamento.
- **Discursiva e redação (D46, D55):** não se aplicam, porque a prova é objetiva e nenhum campo sugere nota.
- **Medir o professor (D45, item 9):** não há métrica de professor.

Correções exigidas na rodada anterior: nenhuma. Das minhas três recomendações, duas foram feitas e uma não:
- **Nome na fixture:** feito. O `comoFoiFeita` agora cita `generateFotoDeTeste` e diz como refazer o JPEG (`__fixtures__/folha-gerada.json:2`).
- **Letra lida antes do lote:** feito, nos dois arquivos citados acima.
- **Linha sobre a prova no papel em `docs/regulacao.md`:** não feito. O `14_task.md` marca o destino como `TODO.md`, mas não há essa entrada no `TODO.md` (procurei por "14.0", "leitura óptica" e "determinística", e o diff não mexe no `TODO.md`).

Bloqueantes: nenhum

Recomendações:
- **Entrada que falta no `TODO.md`:** o `tasks/prd-prova-no-papel/14_task.md`, na tabela "Recomendações sem aplicar" (linha do conformidade-reviewer), aponta o `TODO.md` como destino, mas a entrada não existe. Basta acrescentar a linha "(prova-no-papel, 14.0, conformidade-reviewer, 1ª) `docs/regulacao.md`: dizer que a leitura óptica da prova no papel é determinística, sem IA (D83), e que a nota passa pela conferência e pelo lote (D33, D56). Dono: dossiê de conformidade (D61)", na seção "Da prova no papel (F6b)", para a recomendação não se perder.
- **Lápis muito claro sai como branco:** a tinta acima de 0,88 do papel vira branco sem conferência (`tinta.ts:9`). Na 19.0, ao calibrar com as folhas reais, vale conferir que a resposta perdida desse jeito aparece ao professor no lote como "em branco", e não some do que ele vê antes de aprovar.

Arquivos relevantes:
- `.processo/ordens/diff-14-r2.txt`
- `apps/web/src/areas/professor/prova-no-papel/leitor/processar-pedido.ts`
- `apps/web/src/areas/professor/prova-no-papel/leitor/tinta.ts`
- `tasks/prd-prova-no-papel/14_task.md`
- `tasks/prd-prova-no-papel/15_task.md`
- `tasks/prd-prova-no-papel/16_task.md`
- `TODO.md`

## test-engineer · 2ª rodada · APROVADO · 2026-11-29 12:01:34 · `tasks/prd-prova-no-papel/14_task.md`

VEREDITO: APROVADO

A única correção que eu tinha exigido foi feita e funciona: a regra da anisotropia agora tem um teste que só ela faz passar. Rodei os 5 arquivos de teste alterados nesta rodada e os 46 casos passaram. Não alterei nenhum arquivo.

Cenários exigidos:
- A anisotropia recusa o retângulo e aceita o quase-quadrado. Era a correção da rodada 1.
- A leitura que lança erro responde `ilegivel`, e o worker continua de pé.
- No modo câmera, dois quadros em processamento ao mesmo tempo respondem cada um no seu id.
- A foto já abre reduzida a 1280 px.
- A bolinha em lápis fraco cai na faixa certa (letra, conferência ou branco).
- A fixture JPEG se refaz igual, byte a byte.
- A linha da taxa de 90% passou a citar a mutação que realmente a derruba.

Cobertos:
- **Anisotropia** (`marcas-de-canto.test.ts:92`). Conferi as contas.
  - O retângulo de 30 × 20 px passa no tamanho (área 600 px, dentro de 10 a 2304 na foto de 400 px), na solidez (cerca de 1,08) e na razão entre áreas (600 contra 576). Só a anisotropia o recusa: cerca de 2,25 contra o limite de 1,6.
  - Com `return true` em `marcas-de-canto.ts:87`, as quatro peças viram quarteto e o `toBeUndefined()` falha. O bloco está declarado com `falha: toBeUndefined()`.
  - O par de 24 × 22 px tem anisotropia de cerca de 1,19 e solidez perto de 1,0, e dá `toBeDefined()`. O traço de 96 × 6 px passou a dizer, corretamente, que é a solidez que o recusa.
- **Leitura que lança** (`processar-pedido.test.ts:254`). A geometria vazia faz o `readFolha` lançar erro, e a resposta é exatamente `{ tipo: 'ilegivel', id: 1 }`. O pedido seguinte sai `lida`. A mutação que tira a leitura de dentro do `try` faz a promessa ser rejeitada, então o caso falharia.
- **Câmera concorrente** (`processar-pedido.test.ts:261`). Os dois pedidos rodam de fato em paralelo, com `Promise.all`. O primeiro responde `aguardando` no id 1, e o segundo responde `lida` no id 2, com o código certo.
- **Foto reduzida** (`leitor-folha.worker.test.ts:103`). O teste confere que a foto foi aberta com `{ resizeWidth: 1280, resizeQuality: 'medium' }`, que o canvas saiu com 1280 × 960 e que o bitmap foi fechado. O bloco de mutação já existente foi atualizado para a linha nova.
- **Lápis fraco** (`leitor.test.ts:179`). Cobre as tintas a 0,2, 0,35, 0,5, 0,75 e 0,9 do cinza do papel. A mutação `TINTA_PLENA_EM_RAZAO_DO_PAPEL = 0.4` empurra a de 0,5 para letra (cobertura de cerca de 0,83), e o caso fica vermelho.
- **Taxa de 90%**. O bloco `BOLINHA_PREENCHIDA_DESDE = 1` derruba a taxa, e a linha da tabela agora explica por que o 0,45 não a derrubava.
- **JPEG da fixture** (`foto-em-jpeg.test.ts:85`). Confere o arquivo byte a byte contra o que o pedido do gabarito gera, e o `REFAZER_FIXTURE=1` é o jeito documentado de regravá-lo.
- Cada linha nova da tabela de testes de `14_task.md` cita o caso pelo nome, e os nomes batem com os testes. Não há `.skip`, nem mock que esconda a regra, nem provedor de IA.

Bloqueantes: nenhum.

Recomendações:
- **O comentário de `tinta.ts:303` contradiz o teste.** Ele diz que "de 0,35 a 0,88 do papel" a bolinha cheia vai à conferência. Já o `leitor.test.ts` trata 0,35 como letra, e pela conta linear o limite fica perto de 0,49 (a 0,5, a cobertura é de cerca de 0,64, logo abaixo do limiar de 0,65). Vale alinhar o comentário com o caso.
- **Os casos de 0,35 e 0,5 do lápis fraco ficam colados no limiar de 0,65.** São determinísticos, então não oscilam de uma rodada para outra. Mas qualquer calibração na 19.0 vai obrigar a reescrever esse teste, e vale avisar isso no documento da 19.0.
- O bloco de mutação de `processar-pedido.ts` não tem a linha `falha:`. Não é obrigatório, mas diria qual asserção fica vermelha, por exemplo `toEqual`.
- Fica a recomendação já registrada da 1ª rodada: o `--faltando` não lista `return` com comparação booleana.

Arquivos auditados:
- apps/web/src/areas/professor/prova-no-papel/leitor/marcas-de-canto.test.ts
- apps/web/src/areas/professor/prova-no-papel/leitor/marcas-de-canto.ts
- apps/web/src/areas/professor/prova-no-papel/leitor/processar-pedido.ts
- apps/web/src/areas/professor/prova-no-papel/leitor/processar-pedido.test.ts
- apps/web/src/areas/professor/prova-no-papel/leitor/leitor.test.ts
- apps/web/src/areas/professor/prova-no-papel/leitor/tinta.ts
- apps/web/src/areas/professor/prova-no-papel/leitor/leitor-folha.worker.test.ts
- apps/web/src/areas/professor/prova-no-papel/leitor/foto-em-jpeg.test.ts
- tasks/prd-prova-no-papel/14_task.md
