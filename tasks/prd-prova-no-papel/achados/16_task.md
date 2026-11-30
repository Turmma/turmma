# Achados das revisões — `tasks/prd-prova-no-papel/16_task.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## tenancy-guardian · 1ª rodada · APROVADO · 2026-11-30 06:56:07 · `tasks/prd-prova-no-papel/16_task.md`

VEREDITO: APROVADO

Tabelas verificadas: nenhuma. A tarefa 16.0 só mexe no frontend, no e2e e na documentação. Não há migration nem mudança em `apps/api` ou `packages`.

Queries verificadas: nenhuma query nova no servidor. As chamadas da tela seguem usando o `PUT` da leitura da folha, que já existia (`readFolha(atividadeAplicadaId, codigo, corpo)` em `apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.tsx:525`). O corpo leva só `marcas` e `substituir`. Nenhum `escolaId` ou `anoLetivoId` vai no corpo ou na query string. Nas mudanças, `escolaId` só aparece nos helpers de preparação do e2e, que gravam direto no banco (`e2e/support/professor/leitura.ts:28-39`), e isso é aceitável. `ApiError.marcas` (`apps/web/src/api/client.ts:107-121`) só lê o envelope do `409 LEITURA_DIFERENTE`, que o servidor já devolvia desde a 5.0 (`apps/api/src/atividade/prova-no-papel/prova-no-papel.service.ts:220`). Ele confere posição e marca e não traz versão nem gabarito. Não há `@Unscoped()`. Não surgem ids novos.

Teste de isolamento: não se aplica a esta tarefa. Ela não cria módulo, endpoint, repository nem tabela, e o isolamento do `PUT` e do `409` continua coberto pelo teste das tarefas de API.

Bloqueantes: nenhum.

Recomendações:
- `apps/web/src/api/client.ts:58`: o construtor de `ApiError` já tem cinco argumentos posicionais (`undefined, undefined, marcas`). Passar a receber um objeto de opções evita trocar um argumento por outro sem perceber quando aparecer o próximo campo.
- O `409` só revela as marcas gravadas a quem o servidor já autorizou para aquela folha. Vale um item no `cenarios.md` dizendo que essa garantia mora no teste de isolamento da 5.0, para a validação não procurá-la nesta tarefa.

## frontend-reviewer · 1ª rodada · APROVADO · 2026-11-30 06:56:09 · `tasks/prd-prova-no-papel/16_task.md`

VEREDITO: APROVADO
Tela vista: sim (12 fotos lidas, 1366 e 360 px). São elas: lista com dúvida, conferência sem escolha e com a D escolhida, folha lida, as duas leituras e a tela antes de escolher fotos. A vitrine fixa não tem prova no papel, então "escola vazia" é a própria tela de leitura antes de escolher fotos, como o prompt já dizia.
Estados: ok.
- Carregando e erro da lista ficam em `LeituraDeFolhas.tsx:608-609`, com `LoadingState` e `ErroDaLista` ("Tentar de novo"). Li só o código; a vitrine não mostra esses dois.
- Vazio: a tela diz "Escolher fotos" e avisa que as fotos têm nome de aluno.
- Com dado: a lista tem "Conferir" e "Ver as duas leituras".
- Dentro das janelas, a conferência tem "Não foi possível salvar. Tente de novo em instantes.", "Escolha uma opção." e o caso do recorte que não veio, em `Conferencia.tsx:9`.
- As duas leituras têm o próprio erro de gravar, em `DuasLeituras.tsx:77`.
- O "Salvando…" aparece em texto e desliga os botões.

Acessibilidade:
- O foco fica preso no `Sheet` e volta a quem abriu, com `focoDeReserva`. Esc e "Fechar" ficam livres mesmo gravando.
- Cada escolha é um `radio` dentro de `fieldset` com `legend` "Questão N", e nenhuma vem marcada de saída.
- O recorte é um `canvas` com `role="img"` e nome "Questão N da folha de <nome>".
- O aviso tem `role="alert"` e é trazido à vista com `scrollIntoView`.
- O estado "diferente" aparece em texto, não só em cor.
- Os botões da linha têm nome acessível com o aluno.

Chromebook fraco:
- O recorte é pintado em `canvas`, nunca vira `toDataURL`, URL ou armazenamento.
- A leitura já ocorre no worker, que vem do chunk separado. O `client.ts` lê as marcas do `409` à mão, sem `zod`, para não aumentar o primeiro carregamento.
- A lista da conferência é de uma folha só, então virtualizar não se aplica.
- Throttling de rede e de CPU não foi medido por mim, porque não rodei o e2e. A tarefa não muda o peso do carregamento inicial.

Celular:
- Em 360 px não vi rolagem horizontal nem texto cortado nas 6 fotos de celular.
- A conferência abre como folha de baixo e tem as seis escolhas em uma coluna. As duas leituras ficam empilhadas, e os botões "Ficar com a anterior" e "Usar a nova" ficam um embaixo do outro.
- Os alvos têm `min-h-11` (44 px): Conferir, Ver as duas leituras, Confirmar, os dois botões de decisão e as escolhas.
- Nada depende de hover ou atalho.
- O e2e `professor-conferencia.spec.ts` cobre os projetos `chromebook` e `celular`, com 44 px, `paginaNaoRola` e `seriousViolations`.
- A linha "Rolam a 1366 × 768" diz "nenhuma", e na foto o painel cabe sem rolar.

Ação oficial protegida: sim.
- A conferência mostra o aluno, o recorte da linha e a questão. A letra só vale depois de "Confirmar", e sem escolha o botão diz "Escolha uma opção." e não manda nada. Só a questão confirmada sai com `conferida: true`.
- Em "Duas leituras", o nome do aluno e as duas leituras lado a lado ficam à vista antes de decidir. "Ficar com a anterior" não manda PUT, e "Usar a nova" manda `substituir`.
- Nada aqui vira nota. A nota continua na aprovação da 9.0 e da 13.0.
- Não há IA na tela, então a marca de IA não se aplica.

Bloqueantes: nenhum.
- Não vi termo técnico, id, chave de tradução ou texto em inglês nas fotos.
- Não vi cor nem componente fora do padrão: `Sheet`, `Button` e os tokens existentes.

Recomendações:
1. `apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.ts:55`: "1 lidas" fica errado no singular. Foto: `professora--lida--computador.png`. Pluralizar ("1 lida"), pois a professora lê isso o tempo todo.
2. `DuasLeituras.tsx:71`: o painel mostra só o aluno. Quando a tela já souber o nome da prova, vale mostrá-lo ao lado do nome do aluno, para quem confere várias folhas seguidas.
3. A foto de "Leitura anterior mantida" não existe na vitrine. Fotografe-a na validação com `--clicar 'text=Ver as duas leituras'` e depois "Ficar com a anterior".
4. A foto da vitrine mostra "Sem câmera. Escolha as fotos das folhas.". Isso é o ambiente do teste, e o código trata a câmera negada ou ausente.

## conformidade-reviewer · 1ª rodada · APROVADO · 2026-11-30 06:56:12 · `tasks/prd-prova-no-papel/16_task.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum nesta tarefa. A 16.0 só mexe na tela. Ela faz dois `PUT /papel/leituras/:codigo`: o de "Confirmar" a última dúvida, com `substituir: false`, e o de "Usar a nova", com `substituir: true`. Os dois gravam respostas da folha, não `Nota`. Os dois saem de um clique da professora. A nota continua passando pelo lote aprovado (D33 e D56, tarefas 9.0 e 17.0), que esta tarefa não toca. Todos com autor humano? sim.

Decisão autônoma sobre aluno: ausente. A leitura da folha é óptica, sem IA (D83 e D89), e nenhuma tela nem regra decide aprovação, reprovação ou encaminhamento.

Aprovação registrada: ok.
- **Só a professora escolhe a letra.** Nenhuma das seis opções vem marcada; a foto `professora--conferencia--computador.png` mostra todas vazias (`Conferencia.tsx:88`). A leitura da máquina na questão em dúvida não aparece como sugestão.
- **Sem o recorte, não há escolha.** O "Confirmar" fica desligado (`Conferencia.tsx:60`), o grupo de opções também (`Conferencia.tsx:121`), e a regra recusa a confirmação sem o recorte (`conferencia-de-folhas.ts:221`). Assim, `conferida: true` só sai quando a professora viu a linha da folha.
- **`conferida: true` só na questão que ela resolveu**, as outras saem `false` (`conferencia-de-folhas.ts:41-53`). "Anulada" só existe como escolha dela, nunca como leitura.
- **Nas duas leituras, a escolha também é dela.** "Ficar com a anterior" não manda nada (`conferencia-de-folhas.ts:120-127`). "Usar a nova" é um clique explícito, e a troca é auditada no servidor (`prova_papel.leitura_substituida`, techspec §5). O 409 de uma folha que a fila mandou não abre o painel sozinho; ele só abre por "Ver as duas leituras".
- A exceção do tutor (D47) não aparece aqui.

Supervisão do tutor: não se aplica. A tarefa não toca o tutor.

Autonomia declarada e visível: não se aplica. Nenhum agente de IA está envolvido; a leitura da folha é determinística.

O que vi nas fotos:
- Nenhuma tela mostra nota, conceito ou sugestão de nota: `professora--conferencia--*`, `professora--conferencia-escolhida--*`, `professora--duas-leituras--*`, `professora--lida--*` e `professora--ler-folhas-com-duvida--*`.
- Nenhuma tela dá a entender que houve IA. Os rótulos de IA não se aplicam, porque não há saída de IA.
- "Fechar" e o Esc ficam livres mesmo enquanto grava (D59), como diz o docblock em `Conferencia.tsx:50`.
- Antes de confirmar, a professora vê o nome do aluno, a questão e a linha da folha.
- Discursiva e redação não aparecem (D55). Não há indicador de professor (D45 e D64). Não há medida de comportamento do aluno (item 7).

Bloqueantes: nenhum.

Recomendações:
1. `DuasLeituras.tsx:75`: quando a "Leitura nova" vem de uma conferência, a letra que a professora escolheu aparece igual às lidas pela máquina. Marcar a questão como "conferida por você" deixaria claro, antes de "Usar a nova", qual parte é escolha dela. É apenas texto.
2. `conferencia-de-folhas.ts:95` descarta o `conferida` ao montar a "nova" para exibição, mas "Usar a nova" manda as marcas com o `conferida` original (`conferencia-de-folhas.ts:103`). Está correto. Vale um caso de teste que prove que uma folha conferida e depois trocada por "Usar a nova" mantém `conferida: true` na questão resolvida, para o registro da validação (D56) não perder essa origem.

Arquivos auditados:
- apps/web/src/areas/professor/prova-no-papel/Conferencia.tsx
- apps/web/src/areas/professor/prova-no-papel/DuasLeituras.tsx
- apps/web/src/areas/professor/prova-no-papel/conferencia-de-folhas.ts
- apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.tsx
- tasks/prd-prova-no-papel/techspec.md
- docs/interface.md

## infra-guardian · 1ª rodada · APROVADO · 2026-11-30 06:56:19 · `tasks/prd-prova-no-papel/16_task.md`

VEREDITO: APROVADO
Caminho quente tocado: nenhum. A tarefa mexe só na tela. O `PUT` da leitura, a trava de linha e o `409` com as marcas são da 5.0 e da 9.0 e não mudaram.
Rate limit: ok. Não há limite novo. Cada `PUT` de "Confirmar" ou de "Usar a nova" sai de um clique do professor, com uma requisição por clique, sem loop e sem repetição automática.
Fila e prioridade: ok. Não há job novo. As folhas sem dúvida continuam passando pela fila de envio da 15.0.
Concorrência: protegida.
- No cliente, `gravando` é marcado antes do `await` em `conferencia-de-folhas.ts:101` e `:187`, e a guarda dele em `:100` e `:221` barra o duplo clique. Os casos `duas confirmações seguidas` e `duas trocas ao mesmo tempo` provam isso.
- `receberLida` não troca as marcas enquanto o `PUT` está no ar (`leitura-de-folhas.ts:255`).
- No servidor, `#save` roda dentro de transação sob `#folhaDoAlunoTravada` (`for update`), e o caminho de `substituir` é auditado.
Índice e paginação: ok. Não há query nova.
Degradação de IA: não se aplica.
Migration: não se aplica.
Métrica e alerta: ok. O contador da leitura do servidor (`countLeitura`, com 'diferente' e 'recusada') já mede o `409`, e não há alerta novo.
Bloqueantes: nenhum.
Recomendações:
- O `PUT` da conferência e o de "Usar a nova" não passam pela fila de envio. Com isso, `429` ou `503` com `Retry-After` viram o erro genérico "Não foi possível salvar…" e não dizem quanto esperar.
  - Arquivos: `apps/web/src/areas/professor/prova-no-papel/conferencia-de-folhas.ts:106` e `:191`.
  - Correção sugerida: usar `ApiError.espera` para desabilitar "Confirmar" e "Usar a nova" pelo tempo que a API pediu. Isso evita que um professor apressado repita os cliques contra o limitador no pico.
- No e2e "Ficar com a anterior" não manda PUT nenhum (`e2e/professor-conferencia.spec.ts`), a ausência é provada com `waitForTimeout(500)`. Funciona, mas é frágil na esteira lenta. Seria melhor fazer depois uma ação que necessariamente gera requisição e contar só até ela.

## privacy-guardian · 1ª rodada · APROVADO · 2026-11-30 06:56:25 · `tasks/prd-prova-no-papel/16_task.md`

VEREDITO: APROVADO

A tarefa 16.0 é só de tela. Não cria campo, tabela, rota nem envio externo, e nenhuma das imagens mostra dado de aluno a quem não deve ver.

**Campos pessoais tocados:** nenhum campo novo foi gravado. A tela agora usa três coisas que já existiam.
- As marcas já gravadas do aluno, que a API devolve no `409 LEITURA_DIFERENTE` desde a 5.0/9.0. Vêm só como letra, branco ou anulada, na posição do caderno, sem versão nem gabarito (`packages/shared/src/atividade/prova-no-papel.ts:47`).
- O recorte RGBA da linha da folha, que fica só na memória da página.
- O nome do aluno, que a lista da turma já mostrava à professora.

**Fora da tabela de dados do docs/lgpd.md:** nada.

**Autorização por objeto:** ok. A tela usa o mesmo `PUT /papel/leituras/<código>` da 9.0, sem rota nova. O `409` só devolve as marcas a quem já pode gravar naquela folha. As fotos confirmam: só a professora da turma vê o nome ("Ana Souza", "Bia Lima"), e o recorte mostra só as bolinhas da linha, sem nome nem código (`professora--conferencia--computador.png`, `professora--duas-leituras--celular.png`).

**Logs:** limpos. Não há `console`, `logger`, `localStorage`, `sessionStorage`, `toDataURL`, `toBlob` nem `createObjectURL` nos arquivos alterados.
- O recorte é pintado por `putImageData` em `canvas` com `role="img"` (`Conferencia.tsx:39-41`).
- `Conferencia.test.tsx:120` prova que o recorte não vira `toDataURL`, `toBlob`, URL de objeto nem `<img>`.
- No e2e, `registrosDoNavegador` (`e2e/support/professor/leitura.ts:90`) confere localStorage, sessionStorage e IndexedDB.
- `encerrar()` e a troca de sessão limpam conferências e trocas. O teste é `conferencia-de-folhas.test.ts:227`.

**Auditoria:** presente onde a regra exige.
- "Usar a nova" manda `substituir: true`, e a API da 9.0 audita em `prova_papel.leitura_substituida`, com o aluno como alvo e sem as letras.
- A escolha do professor vai com `conferida: true` só na questão que ele resolveu (`conferencia-de-folhas.ts:41-53`). É o registro da validação humana (D56) que a 9.0 já grava.
- "Ficar com a anterior" não manda pedido nem muda dado, então não tem o que auditar.

**Envio externo:** nenhum. A leitura é no navegador, sem IA e sem provedor.

**Seed/fixture:** sintético. Nomes inventados ("Ana Souza", "Bia Lima", "Caio Rocha") e fotos geradas por `fotoDaFolha`.

**Pergunta de fechamento:** a tarefa não cria dado novo nem destino novo. O que fica guardado (respostas, `conferida`, troca auditada) é o mesmo da 9.0, que o arquivo do titular já cobre.

**Bloqueantes:** nenhum.

**Recomendações:**
1. Texto da tarefa e código dizem coisas diferentes sobre quando o recorte sai da memória. A tarefa diz que ele é "descartado ao sair da conferência". O código só o descarta quando a folha deixa de esperar escolha (sobe, é lida de novo, é recusada ou a leitura termina). Fechar o painel o mantém, para a professora reabrir. A techspec §9 (b) documenta isso, e continua só em memória. Vale alinhar a frase da `16_task.md` à techspec, para a validação não ler isso como furo.
2. `apps/web/src/api/client.ts:22` e `:175`: o `ApiError` agora carrega marcas de aluno. Hoje nada no front serializa erro para fora. Mas se um dia entrar um coletor de erros (tipo Sentry) ou um handler global, ele mandaria as respostas do aluno junto. Vale escrever isso no docblock do `ApiError`, ou criar uma guarda que proíba serializar o erro inteiro.

## revisor-geral · 1ª rodada · REPROVADO · 2026-11-30 06:57:34 · `tasks/prd-prova-no-papel/16_task.md`

VEREDITO: REPROVADO
Escopo: respeitado
Aderência à Tech Spec: há uma divergência. Os quatro itens da tabela "Divergências resolvidas" estão na `techspec.md` §9, de (a) a (d), mas o da janela aberta pela linha e do estado `mantida` não chegou ao `cenarios.md` §5.
Portão local: carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo)

Bloqueantes:

1. **A divergência da linha e do estado `mantida` não está no `cenarios.md` §5.**
   - **O que mudou e não foi registrado.** Pela 3ª linha da tabela de divergências (`16_task.md:101`), "Conferir" e "Ver as duas leituras" viraram botões da linha da folha. O `409` que a fila mandou só abre as duas leituras quando a pessoa toca no botão. Há um estado novo, "Leitura anterior mantida: <nome>", que conta como lida. Os textos "Escolha uma opção." e "Não foi possível mostrar a linha desta questão. Escolha a foto desta folha de novo." também são novos.
   - **Onde foi registrado.** Tudo isso está na `techspec.md` §9 (a) e (c) e em `docs/interface.md` 1.9. Nas linhas da tabela do `cenarios.md` não está:
     - "Leitura" (`tasks/prd-prova-no-papel/cenarios.md:174`) não tem o estado `mantida`, a frase dele, nem os botões "Conferir" e "Ver as duas leituras".
     - "Conferência" (`cenarios.md:175`) não tem "Escolha uma opção.", o texto de quando falta o recorte, nem a conta "· 1 de 2".
     - "Duas leituras" (`cenarios.md:176`) não diz que a janela abre sozinha só no `409` da confirmação, e pelo botão nos outros casos.
   - **Por que bloqueia.** A 13.0 fez exatamente isso com a linha "Lançar à mão" (commit `b9a669c0`). A validação confere a tela contra o §5, e um estado que só existe na techspec vira divergência lá.
   - **Correção exigida.**
     - Atualizar essas três linhas do `cenarios.md` §5 com os estados e os textos que a tela entrega.
     - Na coluna "Onde está na spec" da 3ª divergência (`16_task.md:101`), citar também o `cenarios.md` §5.

Recomendações:
- **Contagem da linha desatualizada.** A linha da folha com duas dúvidas continua dizendo "Confira 2 questões" depois que a primeira é confirmada. Em `conferencia-de-folhas.ts:223-227`, o desfecho `seguinte` só chama `notificar()`, e `duvidas` fica com o total que o `guardar` gravou (`leitura-de-folhas.ts:277`). Se a pessoa fecha a janela na segunda questão, a linha diz uma contagem que não vale mais. Vale atualizar `duvidas` ou escrever em `interface.md` que o `<n>` é o total.
- **Quando o recorte sai da memória.** O contexto da tarefa (`16_task.md:19`) diz que o recorte "é descartado ao sair da conferência". O código o mantém depois que a pessoa fecha a janela sem confirmar, para ela poder reabrir. A techspec §9 (b) descreve o ciclo certo, mas o documento da tarefa diz o contrário. Vale alinhar o texto da tarefa, para o `privacy-guardian` e a validação não lerem a frase como regra descumprida.
- **Segunda forma de validar as marcas.** `client.ts:107-121` valida as marcas à mão, e o mesmo formato já existe em `marcaGravadaSchema` (`packages/shared`). O motivo do bundle está registrado. Para as duas não se separarem quando a marca mudar, vale um teste de unidade que compare `marcaGravada` com o `marcaGravadaSchema` nos mesmos casos.

## test-engineer · 1ª rodada · APROVADO · 2026-11-30 06:58:36 · `tasks/prd-prova-no-papel/16_task.md`

VEREDITO: APROVADO

**Cenários exigidos:**
- **Caminho feliz:** a folha com uma dúvida é conferida e sobe com `conferida: true` só na questão resolvida. A folha com duas dúvidas confirma uma por vez.
- **Borda:**
  - aluno que saiu da prova (`FOLHA_NAO_E_DESTA_PROVA`), na confirmação e na troca
  - folha lida de novo com a conferência aberta, com e sem dúvida
  - recorte que não veio
  - navegador sem contexto 2D
  - `409` sem marcas ou com marcas malformadas
  - queda de rede (503) e recusa (500) ao confirmar e ao trocar
- **Permissão e conformidade:** só o professor escolhe. Nenhuma opção começa marcada, `anulada` só existe como escolha dele, e sem recorte não há escolha.
- **Isolamento:** a tarefa só mexe na tela. O `PUT` é o da 9.0, que já tem o caso dele.
- **Concorrência:** clique duplo em "Confirmar", duas trocas ao mesmo tempo, `409` atrasado sobre outra folha, troca que termina depois de a janela fechar, quadro da câmera chegando com o `PUT` no ar, leitura encerrada com o `PUT` no ar.
- **Recomeço:** segunda pessoa na mesma aba, erro que não passa para a próxima conferência.

**Cobertos:**
- Todas as linhas da tabela têm caso, e conferi cada nome citado contra os arquivos, inclusive os itens juntados por ponto e vírgula. Também batem com os arquivos os nomes citados nos blocos de mutação (`client.test.ts`, `Conferencia.test.tsx`, `DuasLeituras.test.tsx`, `LeituraDeFolhas.test.tsx`, `conferencia-de-folhas.test.ts`, e2e).
- Toda condição nova do `git diff` tem bloco ou motivo escrito em "Sem bloco": `client.ts`, `Conferencia.tsx`, `DuasLeituras.tsx`, `LeituraDeFolhas.tsx`, `conferencia-de-folhas.ts` e `leitura-de-folhas.ts`. Os motivos fazem sentido. Por exemplo, `encerrada()` na entrada repete o que `encerrar` já limpou, e `posicao === undefined` decorre de `pendente?.faltam[0]`.
- O "Confirmar" duplo e o "Usar a nova" duplo têm teste de verdade em paralelo: a segunda chamada sai com a primeira promessa ainda pendente. O `409` atrasado é testado com a resposta segurada, no jsdom e no e2e com `page.route`. O e2e confere primeiro que o botão "Ver as duas leituras" aparece e só depois nega o diálogo.
- O e2e roda contra a API real, inclusive o `409` com as marcas gravadas em `ateAsDuasLeituras`. Ele checa 44 px, uma coluna a 360 px, lado a lado contra empilhado, `paginaNaoRola`, `seriousViolations` e o armazenamento do navegador (`localStorage`, `sessionStorage` e o conteúdo do IndexedDB).
- Não há `.skip`, teste comentado nem mock que esconda a regra. A rede e o relógio são falsos, e a leitura, a fila e a conferência são as de verdade. Nada chama IA.

**Bloqueantes:** nenhum.

**Recomendações:**
1. **Afirmação de memória sem prova.** O nome do caso `conferencia-de-folhas.test.ts:111` diz "o recorte da primeira já não está na memória", mas nenhuma asserção consegue ver isso. Tirar `pendente.recortes.delete(posicao)` (`conferencia-de-folhas.ts:225`) deixa tudo verde. O descarte por folha está provado (gravada, `diferente`, `fora_da_prova`, `encerrar`); o descarte por questão, não. Ou se expõe a contagem de recortes guardados para o teste, ou se tira a afirmação do nome do caso. Fica para o `privacy-guardian` decidir se isso sobe a bloqueante.
2. **Contradição no documento.** Em "Sem bloco", `16_task.md:895` diz que `pendente === undefined` é redundante. Mas o bloco das linhas 583-588 prova esse termo vermelho em `confirmar`. A redundância só vale em `conferencia()`, e o texto deveria dizer isso.
3. **Dois alunos com o mesmo nome.** "Conferir a folha de <nome>" e "Ver as duas leituras de <nome>" ficam com o mesmo nome acessível para dois homônimos. Falta um caso com duas "Ana Souza" em conferência provando que cada botão abre o recorte da folha certa, já que a escolha é pelo código.
4. **Nome de caso enganoso.** O caso `DuasLeituras.test.tsx:75` se chama "o `409` de gravar a troca", mas a falha da troca é a de "não gravou" (503 ou 500), não um `409`. Convém renomear.
5. **Global sem restaurar.** `Conferencia.test.tsx:123` faz `URL.createObjectURL = vi.fn(...)` e não restaura depois. Melhor usar `vi.stubGlobal` ou um `spyOn` com restauração.

**Para o portão:** rodei os seis arquivos de unidade nesta árvore. Passaram 179 casos e falharam 15. As 15 falhas vêm todas de o `packages/shared/dist` estar velho (compilado em 29/11, sem `LEITURA_DIFERENTE` em `dist/errors/error-code.js`), e nada nelas aponta para o código desta tarefa. Entre elas está um caso da 15.0 que esta tarefa não tocou (`leitura-de-folhas.test.ts:146`). Não reconstruí o `dist` porque não posso alterar arquivo. O portão precisa compilar o `shared` antes de rodar a unidade.

Arquivos auditados:
- tasks/prd-prova-no-papel/16_task.md
- apps/web/src/areas/professor/prova-no-papel/conferencia-de-folhas.ts
- apps/web/src/areas/professor/prova-no-papel/conferencia-de-folhas.test.ts
- apps/web/src/areas/professor/prova-no-papel/Conferencia.tsx
- apps/web/src/areas/professor/prova-no-papel/Conferencia.test.tsx
- apps/web/src/areas/professor/prova-no-papel/DuasLeituras.tsx
- apps/web/src/areas/professor/prova-no-papel/DuasLeituras.test.tsx
- apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.tsx
- apps/web/src/areas/professor/prova-no-papel/LeituraDeFolhas.test.tsx
- apps/web/src/areas/professor/prova-no-papel/leitura-de-folhas.ts
- apps/web/src/api/client.ts
- apps/web/src/api/client.test.ts
- e2e/professor-conferencia.spec.ts
- e2e/support/professor/leitura.ts

## revisor-geral · 2ª rodada · APROVADO · 2026-11-30 07:21:44 · `tasks/prd-prova-no-papel/16_task.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok
Portão local: carimbo válido ("portão local válido para o código atual (typecheck, lint, segredo, dependencias, unidade, alvo)")
Bloqueantes: nenhum

As duas correções da 1ª rodada foram feitas:

1. **`cenarios.md` §5:** as linhas "Leitura", "Conferência" e "Duas leituras (`409`)" agora têm tudo o que foi exigido. Isso inclui o estado `mantida` com a frase dele, os botões "Conferir" e "Ver as duas leituras", "Escolha uma opção.", o texto de quando falta o recorte, "<nome> · <n> de <m>", e a regra de que a janela só abre sozinha no `409` da confirmação. Comparei com o código e os textos batem:
   - `leitura-de-folhas.ts:59` e `:69`
   - `Conferencia.tsx:8-9`, `:56` e `:61`
   - `DuasLeituras.tsx:56` e `:65`
   - `LeituraDeFolhas.tsx:222-230`
   - `LeituraDeFolhas.tsx:395` (a janela das duas leituras abre só pelo desfecho `diferente` da confirmação)
2. **`16_task.md:102`:** a coluna "Onde está na spec" da 3ª divergência agora cita o `cenarios.md` §5 e as três linhas.

O resto do diff não abre problema novo:
- O `it.each` novo em `client.test.ts` compara a validação feita à mão com o `marcaGravadaSchema`, e ganhou linha própria na tabela de testes.
- O docblock de `ApiError.marcas` agora avisa que é dado de aluno.
- O global `URL.createObjectURL` volta ao original no `finally`.
- Dois testes trocaram de nome, sem mudar o que testam.
- O `cenarios.md` ganhou duas notas, em §1 RF11 e em §2, dizendo que o isolamento do `409` já é provado na 5.0.

Recomendações:
- `cenarios.md` §1 RF11, linha nova: diz "integração (5.0)" e põe como mutação "procurar o código só por `codigo`". O caso já existe na 5.0, então a linha é só uma referência e não pede teste novo. Fica mais claro dizer isso na própria linha, para ninguém achar que falta um caso na 16.0.

Arquivos conferidos:
- tasks/prd-prova-no-papel/cenarios.md
- tasks/prd-prova-no-papel/16_task.md
- apps/web/src/api/client.test.ts

## test-engineer · 2ª rodada · APROVADO · 2026-11-30 07:22:33 · `tasks/prd-prova-no-papel/16_task.md`

VEREDITO: APROVADO

Cenários exigidos: os mesmos da 1ª rodada. Nesta rodada conferi os quatro pontos novos: a validação à mão do `client.ts` não se separar do `marcaGravadaSchema`, o `URL.createObjectURL` não vazar entre casos, os dois nomes de caso renomeados deixarem de dizer o que nenhuma asserção mostra, e cada nome citado no documento continuar batendo depois dos renomeios.

Cobertos:
- **Validação do cliente igual à do schema:** `apps/web/src/api/client.test.ts:187-206`. Cada uma das 13 formas tem duas asserções contra o mesmo `valida`: `marcaGravadaSchema.safeParse(item).success` e `erro.marcas !== undefined`. Se o schema mudar (marca nova, outro teto, campo obrigatório novo), a primeira quebra. Se a validação à mão mudar, quebra a segunda. As bordas são as que o `client.ts:110-112` decide: as três marcas válidas, a minúscula, a marca desconhecida, a posição 0, a posição 1.5, a posição acima do teto, a posição escrita como texto, o item sem campo, o item que não é objeto e o item nulo. É uma prova de fato, e não só de que o código rodou.
- **`URL.createObjectURL` sem vazar:** `Conferencia.test.tsx:120-138`. O global é trocado só dentro do caso e volta no `finally`, e é apagado quando antes não existia, que é o caso do jsdom. A asserção agora lê o `vi.fn` local (`criar`), então continua falhando se o recorte virar URL de objeto.
- **Renomeios:**
  - `conferencia-de-folhas.test.ts:111`: o nome novo ("com a imagem dela, e a primeira não se confirma outra vez") tem asserção para cada parte. A imagem está em `recorte: recorteDe(3)` na linha 120, e a recusa da segunda confirmação em `'descartada'` com `envios` vazio, linhas 122-123. A afirmação sobre a memória saiu do nome.
  - `DuasLeituras.test.tsx:75`: o nome não diz mais `409`.
- **Citações depois dos renomeios:** todas continuam batendo, porque citam o começo do nome ou um trecho dele.
  - 16_task.md:58 e o bloco de mutação da linha 614 citam "duas dúvidas: a primeira confirmada…".
  - O bloco da linha 839 cita "DuasLeituras.test.tsx › de gravar a troca diz", trecho que está no nome novo "a falha de gravar a troca diz…".
  - A linha nova da tabela (16_task.md:63) bate com o nome gerado pelo `it.each`.
  - O nome antigo só aparece em achados, ordens e no índice, que são histórico.
- **Mutações:** o `client.ts` só ganhou docblock e o resto do diff é teste ou documento. Não há cláusula nova de produção, então não falta bloco de mutação.
- **Testes rodados:** os quatro arquivos alterados, rodados da raiz (`npx vitest run …`): 118 de 118 verdes. Nenhum `.skip`, nenhum teste comentado, nenhum mock de coisa nossa.

Bloqueantes: nenhum.

Recomendações:
1. 16_task.md:63: a citação `` `apps/web/src/api/client.test.ts › a validação do cliente e o `marcaGravadaSchema` concordam` `` tem crases dentro de um trecho de código, e o Markdown quebra esse trecho em três pedaços. O texto continua batendo com o nome do caso. Basta citar o trecho "a validação do cliente e o" ou usar crase dupla por fora.
2. Rodar o Vitest de dentro de `apps/web` dá 27 casos vermelhos sem motivo real: `ErrorCode.LEITURA_DIFERENTE` e `marcaGravadaSchema` chegam `undefined`. Nesse caminho o `@educa/shared` é resolvido pelo `dist` velho, gerado em 29/11 às 04:20. Da raiz ele usa o `source` e tudo passa, e o portão roda da raiz, então isso não pesa nesta tarefa. Fica para a retro: escrever como rodar o teste isolado, ou reconstruir o `dist`.
3. As recomendações da 1ª rodada que foram para `TODO.md` continuam valendo, entre elas os dois alunos homônimos, cada botão abrindo o recorte da folha certa.
