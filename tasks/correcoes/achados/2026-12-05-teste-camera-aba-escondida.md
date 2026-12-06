# Achados das revisões — `tasks/correcoes/2026-12-05-teste-camera-aba-escondida.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## infra-guardian · 1ª rodada · APROVADO · 2026-12-05 23:46:23 · `tasks/correcoes/2026-12-05-teste-camera-aba-escondida.md`

VEREDITO: APROVADO
Caminho quente tocado: nenhum
Rate limit: ok (não se aplica: a correção só muda um teste de unidade do front)
Fila e prioridade: ok (não se aplica)
Concorrência: protegida (não se aplica: nenhuma escrita nem endpoint)
Índice e paginação: ok (não se aplica: nenhuma consulta)
Degradação de IA: não se aplica
Migration: não se aplica
Métrica e alerta: ok (não se aplica: nenhum código de produção mudou)
Bloqueantes: nenhum
Recomendações:
- Em `apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.test.tsx`, `maquinaCarregada()` substitui `document.createElement` e `globalThis.setTimeout` dentro do caso. Esses espiões não vazam para outros casos porque o `afterEach` da linha 110 chama `vi.restoreAllMocks()`. Se o helper for copiado para outro arquivo, ele só deve ser usado onde existir esse `restoreAllMocks`. Senão, o atraso no `setTimeout` com zero passa a valer em todos os casos seguintes.

## conformidade-reviewer · 1ª rodada · APROVADO · 2026-12-05 23:46:26 · `tasks/correcoes/2026-12-05-teste-camera-aba-escondida.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum nesta correção. A mudança fica só no teste e não toca produção, API, job, seed nem importação. Todos com autor humano? Sim, porque o diff não cria nenhum caminho novo.
Decisão autônoma sobre aluno: ausente.
Aprovação registrada: ok. Nenhum fluxo novo de saída de IA. A tela de leitura das folhas é a F6b, sem IA (D83 e D89).
Supervisão do tutor: ok. O diff não toca o tutor.
Autonomia declarada e visível: sim. O diff não mexe em agente nem em governança.

Bloqueantes: nenhum.

O que foi conferido:
- O diff tem um arquivo só, `apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.test.tsx` (48 linhas entram, 8 saem). O produto (`LeituraDeFolhas.tsx`) não muda.
- Nenhuma asserção saiu nem ficou mais fraca. As mudanças são três:
  - A variável `liberar`, que começava como função vazia, foi trocada por `holdCamera()`, que só volta depois de a tela ter chamado `getUserMedia`.
  - `maquinaCarregada()` entrou em três casos.
  - No caso da aba escondida, a aba só esconde depois do pedido da câmera.
- Os espiões de `document.createElement` e `globalThis.setTimeout` que `maquinaCarregada()` cria são desfeitos pelo `vi.restoreAllMocks()` no `afterEach` (linha 110). Por isso a carga simulada não passa para os outros casos.
- Nada no diff toca nota, conceito, devolutiva de discursiva ou redação (D55), indicador de professor (D45 e D64), nem medição de comportamento do aluno. A câmera continua pedida pela tela do professor, para ler a folha.

Fotos da tela: não vieram (a tela exige prova aplicada no papel). Para a regra 70 não fazem falta: nada visível mudou.

Recomendações:
- Os helpers misturam idiomas: `holdCamera` está em inglês e o resto do arquivo em português (`maquinaCarregada`, `pronto`, `montar`). Um nome como `segurarCamera` seria mais coerente. Não bloqueia.

## privacy-guardian · 1ª rodada · APROVADO · 2026-12-05 23:46:26 · `tasks/correcoes/2026-12-05-teste-camera-aba-escondida.md`

VEREDITO: APROVADO

A correção mexe só no arquivo de teste. Nenhuma linha de produção, schema, migration, DTO, rota, log ou chamada externa mudou. Li o diff de `apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.test.tsx` (48 linhas entram, 8 saem) e o documento `tasks/correcoes/2026-12-05-teste-camera-aba-escondida.md`.

Campos pessoais tocados: nenhum. O diff só traz o `holdCamera()` e o `maquinaCarregada()` e troca o jeito de segurar a câmera em quatro casos. Nenhum fixture de aluno novo ou alterado.
Fora da tabela de dados do docs/lgpd.md: nada.
Autorização por objeto: não se aplica, porque nenhuma rota ou repository mudou.
Logs: limpos. Não há `console` nem `logger` no diff.
Auditoria: não se aplica, porque nenhuma ação que exige auditoria foi tocada.
Envio externo: nenhum.
Seed/fixture: sintético. Os fluxos de câmera são objetos vazios (`{ getTracks: () => [] }`), e o fixture de aluno da linha 57 não mudou.
Bloqueantes: nenhum.

Isto importa para a regra 20: os casos corrigidos provam que a câmera é desligada quando o fluxo chega com a aba escondida ou depois de a tela sair (`faixa.stop`). Se essa prova falhasse, a câmera do professor ficaria ligada sem ele ver, apontada para folhas que têm o nome dos alunos. Nenhuma asserção foi retirada nem enfraquecida. Os dois blocos de mutação sobre `LeituraDeFolhas.tsx` (o `document.visibilityState === 'hidden'` e o `!vivo`) mostram que os casos ainda caem quando o produto deixa de soltar a câmera. A nova espera falha com mensagem explícita quando a tela ainda não pediu a câmera, o que fecha a perda silenciosa que causava a intermitência. Os espiões em `document.createElement` e `setTimeout` são desfeitos pelo `vi.restoreAllMocks()` do `afterEach` (linha 110), então nada vaza para outros casos.

Fotos da tela: indisponíveis, conforme o prompt. Não muda nada aqui, porque a tela não foi alterada.

Recomendações:
- O nome `holdCamera` está em inglês, enquanto o resto do arquivo usa português (`maquinaCarregada`, `pronto`, `entradaDeFotos`). Algo como `segurarCamera` ficaria no padrão. É só nome e não bloqueia.

## revisor-geral · 1ª rodada · APROVADO · 2026-12-05 23:46:31 · `tasks/correcoes/2026-12-05-teste-camera-aba-escondida.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok (a correção mexe só em um teste da tela de leitura das folhas e não toca a arquitetura nem a 3.0 de `discursiva-e-redacao`)
Portão local: carimbo válido ("portão local válido para o código atual (typecheck, lint, segredo, dependencias, unidade, alvo)")
Bloqueantes: nenhum

O que conferi:
- **O diff só mexe no teste.** Ele está em `apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.test.tsx`; `LeituraDeFolhas.tsx` não mudou.
- **A causa no documento bate com o código.** Antes, `liberar` nascia como função vazia. Quando o teste seguia antes de a tela pedir a câmera, a entrega se perdia sem aviso. Agora `holdCamera()` (linhas 143-151) só devolve quem entrega depois que a tela já chamou `getUserMedia`. Se a tela não pediu, o teste falha com "a tela ainda não pediu a câmera".
- **Nenhuma asserção saiu ou ficou mais fraca.** Nos quatro casos tocados as asserções são as mesmas de antes.
- **No caso da aba escondida, a aba agora esconde depois do pedido** (linha 294), que é o que o título promete.
- **O que `maquinaCarregada()` troca volta ao fim de cada caso.** Ela substitui `document.createElement` e `setTimeout`, e o `vi.restoreAllMocks()` do `afterEach` (linha 110) devolve os dois.
- **As mutações do produto apontam para a linha certa.** As duas citam `if (!vivo || document.visibilityState === 'hidden')`, em `LeituraDeFolhas.tsx:88`, e com elas os casos corrigidos ainda provam as duas condições que soltam a câmera atrasada.

Recomendações:
- `LeituraDeFolhas.test.tsx:143`: o nome `holdCamera` está em inglês, num arquivo cujos auxiliares próprios estão em português (`montar`, `pronto`, `entradaDeFotos`, `maquinaCarregada`). Um nome como `segurarCamera` segue o arquivo (regra 60, item 1).
- `LeituraDeFolhas.test.tsx:140-141`: o comentário do `holdCamera` é uma linha muito longa e repete a "Causa" do documento. Basta uma frase: "só volta depois de a tela pedir a câmera".
- No documento da correção, o bloco de mutação do caso "com a câmera ligada e nenhuma linha" é o único sem a linha `falha:`. Com ela, dá para ver qual asserção fica vermelha.
- `maquinaCarregada()` deixa a CPU ocupada de propósito (`gastar`), o que custa uns 35 ms em cada um dos três casos. Hoje é aceitável. Se mais arquivos precisarem disso, vale levar o auxiliar para os utilitários de teste do `apps/web`, para não surgir uma segunda versão.

## test-engineer · 1ª rodada · APROVADO · 2026-12-05 23:47:02 · `tasks/correcoes/2026-12-05-teste-camera-aba-escondida.md`

VEREDITO: APROVADO

Cenários exigidos (esta correção mexe só no teste, não toca escola, permissão nem concorrência):
- **Chegada com a aba escondida:** a câmera chega com a aba escondida, as trilhas são soltas e a tela continua em "Pedindo a câmera…".
- **Câmera depois de sair:** a câmera chega depois de a tela sair e as trilhas são soltas (`!vivo`).
- **Pedindo e depois ligada:** primeiro a tela diz "Pedindo a câmera…", depois mostra o vídeo com o fluxo certo.
- **Dica sem linhas:** com a câmera ligada e nenhuma linha, aparece a dica, e a primeira linha da lista a tira.
- **Independência da carga:** os casos não podem depender de a máquina estar folgada. O teste só pode entregar a câmera depois que a tela a pediu.

Cobertos:
- **Os quatro casos usam `holdCamera()`** (`apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.test.tsx:143-151`). A espera só volta depois que a tela chama `getUserMedia`. Se o pedido não sai, ela falha com "a tela ainda não pediu a câmera". Acabou a função vazia que engolia a entrega sem avisar.
- **A carga simulada fica nos três casos que caíam** (`maquinaCarregada()`, `:158-173`). Ela simula a máquina lenta sem precisar dela, e é desfeita pelo `vi.restoreAllMocks()` do `afterEach` (`:110`).
- **O caso da aba escondida continua provando a cláusula** (`:287-301`). Agora a aba esconde depois do pedido, como o título diz. A linha 88 de `LeituraDeFolhas.tsx` relê `visibilityState` depois do `await`, então a mudança não enfraquece o caso. O bloco que tira `document.visibilityState === 'hidden'` o deixa vermelho em `faixa.stop`.
- **O caso da tela que sai não depende mais de o efeito rodar na desmontagem** (`:274-285`). O bloco que tira `!vivo` o deixa vermelho.
- **Nenhuma asserção saiu nem ficou mais fraca.** Não há `.skip`, teste comentado nem mock que esconda a regra. Não há IA nem provedor envolvido.
- **Rodei o arquivo inteiro: 54 de 54 verdes.** Rodei de novo só os casos de câmera: 13 de 13 verdes.
- **Não há código de produção no diff.** Os cinco blocos de mutação batem com o trecho atual do arquivo, e `falha:` é opcional em `tools/processo/mutacoes.ts:33`.

Bloqueantes: nenhum.

Recomendações:
1. **Pôr `falha:` no terceiro bloco de mutação** ("com a câmera ligada e nenhuma linha"). É o único dos cinco sem essa linha. O certo é citar `expect(await screen.findByText('Aponte a câmera para uma folha inteira, com o código à vista.')).toBeTruthy()`, para o portão recusar um vermelho por outro motivo.
2. **Provar a segunda metade do título da aba escondida** (`LeituraDeFolhas.test.tsx:287`, "a tela segue pedindo até a aba voltar"). O caso nunca volta a aba nem confere o novo pedido nem a saída de "Pedindo a câmera…". O caso de `:258` cobre o novo pedido só em parte, porque nele a câmera já estava ligada. O problema já existia antes desta correção. Vale um passo a mais: aba `visible`, `visibilitychange`, e conferir que `pedirCamera` foi chamado duas vezes.
3. **A carga simulada depende do agendador do React.** `maquinaCarregada()` só reproduz a corrida enquanto o React agenda o efeito como faz hoje no jsdom (fatia de 5 ms, relógio de zero). Se isso mudar, ela para de reproduzir sem avisar. Os casos continuam certos por causa do `holdCamera`, mas perdem a prova de que aguentam a carga. Vale uma linha no comentário dizendo isso.
4. **Nome em inglês num arquivo em português.** `holdCamera` está ao lado de `maquinaCarregada`, `montar` e `pronto`. Para seguir a regra 60.1, algo como `segurarCamera`.

Arquivos relevantes:
- apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.test.tsx
- apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.tsx
- tasks/correcoes/2026-12-05-teste-camera-aba-escondida.md

## frontend-reviewer · 1ª rodada · APROVADO · 2026-12-05 23:47:02 · `tasks/correcoes/2026-12-05-teste-camera-aba-escondida.md`

VEREDITO: APROVADO

Tela vista: não. O estado com dado e o da escola vazia não foram vistos, porque a vitrine não tem prova aplicada no papel. Tentei uma vez com um id inexistente e li 2 fotos da escola cheia, ambas só do estado de erro. A correção não altera nenhum arquivo de produto, então não há tela nova a julgar. Nas duas fotos, em 1366 px e em 360 px, não há rolagem horizontal nem texto cortado, a mensagem diz o que fazer e "Voltar" e "Tentar de novo" estão à vista:
- `.processo/vitrine/professora--professor-ler-folhas-00000000-0000-7000-8000-000000000000--computador.png`
- `.processo/vitrine/professora--professor-ler-folhas-00000000-0000-7000-8000-000000000000--celular.png`

Estados: ok, conferidos pelo código e pelos testes. Carregando, erro da lista, pedindo a câmera, câmera ligada sem folha, sem câmera e com linhas seguem cobertos. Nenhuma asserção saiu nem enfraqueceu no diff. O arquivo de teste passou na minha corrida, 54 de 54. Não repeti a estabilidade sob carga nem as mutações do documento.

Acessibilidade: sem mudança no produto. Os testes tocados seguem afirmando o texto de "Pedindo a câmera…" e a dica de apontar a câmera.

Chromebook fraco: a corrida corrigida está no teste. Em `LeituraDeFolhas.tsx:81-103`, a câmera que chega com a aba escondida ou com a tela já fechada tem as trilhas paradas. O `finally` libera o novo pedido quando a aba volta. A mudança no teste espera o pedido real de `getUserMedia` antes de entregar o fluxo, o que corresponde à ordem em que o navegador age.

Celular: sem mudança no produto.

Ação oficial protegida: sim. Nada nesse caminho foi tocado.

Bloqueantes: nenhum.

Recomendações (arquivo `apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.test.tsx`):
- **Volta da aba (`:287-300`, anterior a esta correção):** o título promete "a tela segue pedindo até a aba voltar", mas o caso não faz a aba voltar. Acrescentar `visible` com `visibilitychange` e afirmar o segundo pedido de câmera e o fim de "Pedindo a câmera…". Isso provaria que o professor não fica preso nesse texto depois de trocar de aba enquanto a câmera abre. O caso de `:690` só cobre a ida e volta com o pedido ainda pendente.
- **Relógio simulado (`:166-171`):** o substituto de `setTimeout` em `maquinaCarregada()` repassa só `feito` e `ms` e descarta os argumentos extras. Repassar `...args` evita surpresa se alguma biblioteca os usar.
- **Alcance da simulação (`:152-172`):** ela depende da fatia de 5 ms do React e do relógio de zero. Uma atualização de dependência pode deixá-la sem efeito sem nenhum teste avisar. A garantia de fato é o `holdCamera()`, então não convém tratar `maquinaCarregada()` como prova permanente.

## test-engineer · 2ª rodada · APROVADO · 2026-12-06 00:00:31 · `tasks/correcoes/2026-12-05-teste-camera-aba-escondida.md`

VEREDITO: APROVADO

**Cenários exigidos:** nesta rodada, só o que o diff mudou. É uma correção só de teste, sem linha de produção nova.
- No caso da aba escondida, a câmera que chega com a aba escondida é solta e a tela segue em "Pedindo a câmera…". Quando a aba volta, a câmera é pedida de novo e "Pedindo a câmera…" sai. Isso é a segunda metade do título, apontada na 1ª rodada como recomendação.
- `maquinaCarregada()` agora repassa ao `setTimeout` de verdade os argumentos extras que recebe.
- O comentário de `maquinaCarregada()` passou a dizer que ela depende de como o React agenda o efeito hoje.

**Cobertos:**
- **A aba que volta.** O caso está em `apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.test.tsx:301-304`. O teste afirma sobre o resultado: o segundo pedido da câmera e o fim de "Pedindo a câmera…". O `expect(pedirCamera).toHaveBeenCalledTimes(2)` pode ser conferido logo depois do `act`, porque `open()` chama `getUserMedia` antes do primeiro `await` (`LeituraDeFolhas.tsx:83-87`). O `abrindo` volta a `false` no `finally` (`:101`) depois que a primeira chegada sai pelo `return` de `:90`, então o segundo `open()` não é barrado.
- **Os dois blocos de mutação novos.** Conferi os dois contra o código. Os dois caem pelo motivo certo e na asserção declarada.
  - `corrente === undefined` virando `corrente !== undefined` (`LeituraDeFolhas.tsx:106`): com a aba de volta, a câmera não é pedida de novo, e o caso cai em `toHaveBeenCalledTimes(2)`.
  - Tirar `setSituacao('ligada')` (`:97`): a tela fica em "Pedindo a câmera…" e o caso cai no `waitFor` final. A asserção anterior, na linha 300 do teste, continua passando com essa mutação, então o vermelho vem mesmo da linha declarada.
- **`maquinaCarregada()`.** O repasse dos argumentos em `LeituraDeFolhas.test.tsx:168-169` corrige um defeito latente do falso, que perdia argumentos de quem usasse `setTimeout(fn, ms, arg)`. A asserção de nenhum caso enfraqueceu.
- **O bloco que ganhou a linha `falha:`** no caso "com a câmera ligada e nenhuma linha" bate com a asserção real em `LeituraDeFolhas.test.tsx:228`.
- **Execução.** Rodei `npx vitest run` no arquivo uma vez: 54 de 54 verdes. Não há `.skip`, teste comentado nem mock que esconda a regra. O mock é só da câmera do navegador (`getUserMedia`), que fica fora do sistema.

**Bloqueantes:** nenhum.

**Recomendações:**
- Em `LeituraDeFolhas.test.tsx:304`, depois que "Pedindo a câmera…" sai, valeria afirmar que o fluxo novo está no `video.srcObject` e que a trilha dele não foi parada. Isso separa "religou de fato" de "só mudou o texto".
- O título citado nos blocos de mutação ("a câmera que chega com a aba escondida é solta na hora") é só o começo do título real do caso. Funciona se o `mutacoes.ts` casar por trecho do título, como os blocos da 1ª rodada já fazem. Citar o título inteiro evita ambiguidade se um dia surgir outro caso com o mesmo começo.

## revisor-geral · 2ª rodada · APROVADO · 2026-12-06 00:00:34 · `tasks/correcoes/2026-12-05-teste-camera-aba-escondida.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok. É correção de teste e não muda produção; o diff desta rodada só toca o teste e o documento da correção.
Portão local: carimbo válido. Cobre typecheck, lint, segredo, dependências, unidade e alvo, e vale para o código atual.
Bloqueantes: nenhum

O que conferi nesta rodada (o diff desde e143c0fa):

- **A segunda metade do título agora tem prova.** O caso da aba escondida, em `apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.test.tsx:301-304`, mostra a aba de novo, confere o segundo pedido da câmera e espera "Pedindo a câmera…" sair.
  - A checagem `toHaveBeenCalledTimes(2)` logo depois do `act` síncrono está certa. Em `LeituraDeFolhas.tsx:81-87`, `open()` chega ao `getUserMedia` antes do primeiro `await`, e o `abrindo` já voltou a `false` no `finally` da chegada anterior, que acontece dentro do `await act`.
  - As duas mutações novas atingem linhas que existem: `LeituraDeFolhas.tsx:106` (`corrente === undefined`) e `:97` (`setSituacao('ligada')`).
  - O carimbo vale para a árvore atual.
- **O repasse de argumentos no `setTimeout` falso (`:168-169`)** corrige um defeito latente do dublê: os argumentos extras eram descartados.
- **O documento registra o limite de `maquinaCarregada()`**: ela depende de como o React agenda o efeito hoje. A mesma ressalva está no comentário do teste e no documento, e os casos ficam garantidos pelo `holdCamera()`.

Recomendações:
- Os blocos de mutação citam o caso como `a câmera que chega com a aba escondida é solta na hora`, mas o título agora segue com ", e a tela segue pedindo até a aba voltar". Hoje funciona porque o `-t` do vitest casa por trecho do nome. Ainda assim, se a frase inicial for reescrita algum dia, as quatro mutações desse caso passam a não rodar caso nenhum. Vale citar o título inteiro.
- O comentário de `maquinaCarregada()` (`:154-157`) explica bem o limite, mas ficou longo. Uma linha com o que ela simula e o aviso de que depende do agendamento do React bastaria.
