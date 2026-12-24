# Achados das revisões — `tasks/prd-chat-e-ferramentas-professor/15_task.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## conformidade-reviewer · 1ª rodada · APROVADO · 2026-12-24 03:20:59 · `tasks/prd-chat-e-ferramentas-professor/15_task.md`

VEREDITO: **APROVADO**

**Caminhos de escrita em Nota:** nenhum criado ou alterado. O diff só mexe em `apps/web`, `e2e`, `docs` e `tasks`, sem API, job, seed, migration ou importação. Todos com autor humano? sim: nada mudou nesse ponto, e não reauditei os caminhos que já existiam.

**Decisão autônoma sobre aluno:** ausente.

**Aprovação registrada:** ok. O fluxo de aprovação não mudou. A linha do artefato diz "Feito pela IA: revise antes de usar com a turma." em qualquer estado (`ArtefatoNaConversa.tsx:42`), conforme a decisão do Joaquim de 23/12/2026. A exceção da D47 não foi estendida a outro agente.

**Supervisão do tutor:** ok, a tarefa não toca o Tutor.

**Autonomia declarada e visível:** sim, sem alteração. Nenhum agente ou nível novo.

**O que conferi na regra 70**
- **Saída marcada como IA:** a linha do artefato mantém "Assistente de ensino" e o selo "IA", inclusive na turma que ela não acompanha mais (`mesa15--5-conversa-linha-do-artefato--computador.png`). A linha "O pedido que você enviou abriu uma conversa…" não tem assinatura de agente, e está certo: quem fala é a tela, não a IA (`Conversa.tsx:68`).
- **Aviso permanente:** "O Assistente é uma IA e pode errar · Nada chega à turma sem você aprovar" aparece em todas as fotos com a caixa de pedido.
- **Discursiva e redação (D46, D55):** nenhuma foto ou texto novo traz nota, conceito ou sugestão de nota. A frase da recusa fala da rubrica do enunciado, nunca do texto do aluno. O e2e novo confere `VOCABULARIO_DE_NOTA` com a linha à vista.
- **Sair não é mais difícil que entrar (D59):**
  - O cartão que segura o endereço não prende a professora: o link de saída está à vista, e "Cancelar" leva à conversa.
  - No diálogo de apagar, "Cancelar" e "Apagar" têm o mesmo tamanho.
  - Nada começa sozinho.
- **Conversa do professor (D45):** a marca nova fica só na memória da aba. O e2e da segunda professora cobre o cartão que gerava e a linha. Nada vai à coordenação, e não há métrica nova.
- **Prazo ao apagar:** "nas próximas noites" não promete um prazo que o expurgo pode não cumprir.

**Testes e buscas**
- `Conversa.test.tsx`: 126 de 126 passaram.
- "É um rascunho" e "na próxima noite" não aparecem mais em `apps`, `e2e`, `docs` e `packages`.
- Não rodei os e2e; li apenas o código deles.

**Bloqueantes:** nenhum.

**Recomendações**
- As fotos não mostram a linha do pedido junto de um cartão com o resultado pronto: a `mesa15--2` saiu com a geração recusada. O caso está coberto em unidade (`o 202 que chega com o resultado no cartão…`). Vale uma foto na validação, porque é ali que a professora vê o material da IA antes de aprovar.
- Em `mesa15--5-conversa-linha-do-artefato--celular.png`, a caixa fixa cobre o aviso "Feito pela IA…" do artefato com link. Parece efeito da captura de página inteira. Confira na validação, rolando a 360 px, que o aviso e o botão "Abrir em Criados" aparecem juntos.

## revisor-geral · 1ª rodada · APROVADO · 2026-12-24 03:21:27 · `tasks/prd-chat-e-ferramentas-professor/15_task.md`

VEREDITO: APROVADO

**Escopo:** respeitado. As subtarefas 15.1 a 15.7 estão feitas e os arquivos alterados são os previstos, mais `techspec.md` e `cenarios.md`, pelas divergências.

**Aderência à Tech Spec:** ok. As duas divergências do `15_task.md` (apagar a conversa do pedido esquece a marca; com o foco no cartão, a tela não rola) estão na `techspec.md` §9 e no `cenarios.md` §3. Os textos da tela e das fotos batem com o `cenarios.md` §3 e com o RF7.

**Portão local:** carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo).

**Bloqueantes:** nenhum.

**Recomendações:**
1. **A linha some por ação feita em outra conversa.**
   - **Onde:** `apps/web/src/areas/professor/assistente/memoria-do-professor.ts:97` e `:190`. Os dois pontos limpam `CONVERSA_NASCIDA` em qualquer conversa, não só em `/conversa`.
   - **O que acontece:** a professora clica em "Abrir a conversa do pedido" e lá manda outro pedido ou abre um cartão. Ao voltar por "Voltar ao pedido", o cartão de `/conversa` está aberto, mas sem a linha. Ao fechá-lo, ela vai ao Início, e não à conversa que nasceu.
   - **Por que não bloqueia:** o `cenarios.md` diz "Pedido novo, outro cartão aberto (...) tira a linha", sem dizer em qual conversa, e ela continua na lista. Constatei lendo o código; não há teste desse caminho.
   - **Sugestão:** decidir na spec se vale só para `/conversa`. Se valer, limpar a marca apenas quando o pedido sai sem `conversaId` ou o cartão abre em `CONVERSA_NOVA`, com um teste.
2. **`doPedidoAnterior` é verdadeiro sem haver recusa.**
   - **Onde:** `apps/web/src/areas/professor/assistente/Conversa.tsx:145`.
   - **O que acontece:** sem pedido nenhum, a comparação é `undefined === undefined`. Hoje isso não aparece na tela, porque a frase depende de `pendente.erro`, mas o nome mente e o valor é dependência do efeito de rolagem (linha 230).
   - **Sugestão:** exigir `recusaDoAnterior !== undefined`.
3. **Linha sem quebra na documentação.** Em `docs/interface.md`, seção 1.1, o trecho "Com o foco dentro do cartão, o que muda na conversa…" e a linha do aviso "Feito pela IA…" passam da largura do resto do arquivo.

## frontend-reviewer · 1ª rodada · APROVADO · 2026-12-24 03:22:15 · `tasks/prd-chat-e-ferramentas-professor/15_task.md`

VEREDITO: APROVADO

Tela vista: sim (24 fotos lidas, cheia e vazia)

Estados: ok. Vazio visto nas fotos de Conversas e do Início, e com dado nas demais. Carregando e erro de leitura da conversa conferidos pelo código (`LoadingState` e `ErrorState` em `Conversa.tsx`), sem mudança nesta tarefa.

Acessibilidade:
- "Abrir a conversa do pedido" é um link com nome claro, e a linha entra dentro da região `role="log"`, que a anuncia.
- O foco fica no cartão quando chega o `202`, segundo o código e o e2e.
- As recusas por tamanho saem em `role="alert"`.
- O diálogo de apagar mostra o que sai e o que fica, com os dois botões do mesmo tamanho.

Chromebook fraco: ok. Não há imagem, lista nem animação nova, e nenhuma tela passa da janela a 1366 × 768. Não testei com throttling.

Celular: ok nas fotos a 360 px, sem rolagem horizontal nas telas desta tarefa. O link tem 44 px, e o e2e novo confere a altura. A linha do artefato com link fica atrás da caixa na foto de página inteira do celular, então a frase nova eu só vi no computador.

Ação oficial protegida: sim. O apagar pede confirmação, e a linha do artefato agora diz "Feito pela IA: revise antes de usar com a turma."

Bloqueantes: nenhum.

Rodei `Conversa.test.tsx`: 126 de 126 passaram. Não rodei o e2e.

Os caminhos abaixo partem de ``.

Recomendações:
1. **Pedido seguinte com o cartão preso em `/conversa`** (`apps/web/src/areas/professor/assistente/Conversa.tsx`, `startNestaConversa`). Com o resultado pronto, a caixa volta a aceitar texto. O que ela enviar dali vai sem `conversaId` e abre outra conversa, não a do link logo acima. Uma continuação do assunto perde o contexto, e antes desta tarefa a tela já estaria na conversa que nasceu. A spec só diz que um pedido novo tira a linha, então vale o Joaquim confirmar se é isso mesmo.
2. **Frase do pedido anterior** (`apps/web/src/areas/professor/comum/avisos.tsx`, `TEXTO_DO_PEDIDO_ANTERIOR_RECUSADO`):
   - "resuma o texto" fala de um texto que não está mais na tela.
   - "texto novo entra pela coordenação" vem logo depois de "O que você escreveu depois continua na caixa", e pode parecer que é o texto da caixa que vai para a coordenação.
   - A redação é decisão de 23/12, por isso não bloqueia.
3. **Fora do diff:** "FERRAMEN..." na barra de baixo e o nome da escola cortado no topo aparecem nas fotos do celular. São defeitos da casca, anteriores à tarefa e já registrados no `TODO.md` (linhas 1893, 1967, 3058 e 5314).

## test-engineer · 1ª rodada · REPROVADO · 2026-12-24 03:23:00 · `tasks/prd-chat-e-ferramentas-professor/15_task.md`

VEREDITO: REPROVADO

O bloqueante é um só e está no documento: falta um bloco de mutação. Não peço mudança de código nem teste novo.

**Cenários exigidos:** as 26 linhas da tabela "Testes que provam a regra", com cada item separado por ponto e vírgula contado sozinho, mais as linhas (15.0) do `cenarios.md`.

**Cobertos:** todos têm teste citado pelo nome e com asserção sobre o resultado.
- **Caminho feliz e bordas:** cobertos o `202` com o cartão gerando, com resultado, em falha e sem gerar. Também o `202` com ela no Início, o texto novo acima de 600 antes e depois do 422, e o recusado que volta.
- **Isolamento:** a segunda professora na mesma aba, em e2e. O teste espera o `202` ser lido antes de afirmar ausência. O `irPara` navega sem recarregar, então a memória da aba está mesmo em prova.
- **Permissão:** artefato sem id não mostra link nem aviso.
- **Fora de ordem:** o `202` é segurado e solto pelo teste, sem depender de máquina folgada.
- **Proibições:** não há `.skip`, teste comentado, provedor pago nem mock que esconda a regra.
- **O que rodei:** `Conversa.test.tsx` passou, 126 de 126. Não rodei os e2e; li o código deles e os ajudantes. As buscas por "É um rascunho" e "na próxima noite" em `apps`, `e2e` e `docs` voltam vazias.

**Bloqueantes:**

1. **Cláusula nova sem bloco de mutação, com motivo falso.**
   - **Onde:** `apps/web/src/areas/professor/assistente/CaixaDoAssistente.tsx:61`, `if (chaveEnvio !== undefined) avisar?.(chaveEnvio)`. O motivo está em `tasks/prd-chat-e-ferramentas-professor/15_task.md:126`.
   - **O que está errado:** o documento diz que, sem o `if`, "a tela fica igual". Isso vale para `aoManterOutroTexto`, mas não para `aoDizerARecusa`, que passa pelo mesmo `useAvisoDaRecusa`. Quando ela apaga o excesso, `recusaDitaAqui` vira `undefined`. Sem o `if`, a marca some e a recusa volta a ser anunciada na conversa.
   - **Como confirmei:** tirei o `if` só em memória, sem tocar na árvore. Falhou 1 de 126, `depois da recusa, passar de 600 deixa a frase num role="alert" só, o da caixa, e apagar o excesso não a traz de volta`, em `Conversa.test.tsx:2247`.
   - **Correção exigida:** apagar o motivo da linha 126, pôr o bloco abaixo e acertar a contagem da linha 122 para 28 blocos e 1 motivo.

   ```mutacao
   arquivo: apps/web/src/areas/professor/assistente/CaixaDoAssistente.tsx
   teste: apps/web/src/areas/professor/assistente/Conversa.test.tsx › passar de 600 deixa a frase num
   falha: toBeNull()
   - if (chaveEnvio !== undefined) avisar?.(chaveEnvio)
   + avisar?.(chaveEnvio)
   ```

**Recomendações:**

- **Dependência sem efeito observável:** em `Conversa.tsx:208`, tirar `seguraOEndereco` da lista do `useLayoutEffect` deixa os 126 testes verdes (mesma sonda). Ao fechar o cartão, `semMotivo` muda junto e o efeito roda do mesmo jeito. Vale uma linha em "Sem bloco" dizendo que ela existe pela regra de dependências do hook. O `--faltando` não a lista.
- **Apagar pela tela:** o caso `apagar a conversa do pedido tira a linha…` (`Conversa.test.tsx:1092`) chama `esquecerConversa` direto. A ligação com o "Apagar" (`GerirConversa.tsx:159`) não é exercitada com a linha à vista.
- **360 px com "Gerando…":** o e2e mede os 360 px só depois de a geração falhar. No estado gerando, a largura medida é a do projeto (`chromebook` ou `celular`). Repetir `horizontalOverflow` a 360 px antes de `api.falhar` fecharia os dois estados.

Arquivos relevantes:
- apps/web/src/areas/professor/assistente/CaixaDoAssistente.tsx
- apps/web/src/areas/professor/assistente/Conversa.tsx
- apps/web/src/areas/professor/assistente/Conversa.test.tsx
- e2e/professor-conversa-geracao.spec.ts
- tasks/prd-chat-e-ferramentas-professor/15_task.md
- /tmp/claude-1000/s/970056458396/scratchpad/test-engineer-r1/sonda.config.mjs (a sonda; `SONDA=aviso` e `SONDA=deps`)

## conformidade-reviewer · 2ª rodada · APROVADO · 2026-12-24 04:08:58 · `tasks/prd-chat-e-ferramentas-professor/15_task.md`

VEREDITO: **APROVADO**

**Caminhos de escrita em Nota:** nenhum criado ou alterado. O diff só mexe em `apps/web`, `e2e`, `docs` e `tasks`. Uma busca por `lancadaPor`, `Nota.aprovar` e inserção em `Nota` no código, fora dos testes, só achou os comentários de `packages/shared/src/importacao/contratos.ts:12-15`. Todos com autor humano? sim, porque a busca não achou caminho de escrita.

**Decisão autônoma sobre aluno:** ausente.

**Aprovação registrada:** ok, o fluxo não mudou. A exceção da D47 continua só no Tutor.

**Supervisão do tutor:** ok, a tarefa não toca o Tutor.

**Autonomia declarada e visível:** sim, sem alteração.

**O que conferi desde a 1ª rodada**
- **Correções exigidas:** não havia nenhuma.
- **`apps/web/src/areas/professor/assistente/Conversa.tsx:145`:** `doPedidoAnterior` agora só vale quando houve recusa. A falha do envio seguinte, como o limite de IA da escola, aparece com a frase dela, e há teste novo para isso. Não toca a regra 70.
- **Teste de apagar:** agora passa pela tela, com o diálogo de confirmação.
- **`docs/interface.md`:** só mudou a quebra das linhas.
- **Testes:** `Conversa.test.tsx` passou, 127 de 127. Não rodei os e2e.

**Fotos (24 lidas, computador e celular, cheia e vazia)**
- **Saída marcada como IA:** a linha do artefato traz "Assistente de ensino", o selo "IA" e "Feito pela IA: revise antes de usar com a turma." (`mesa15--5-conversa-linha-do-artefato--computador.png`, `ArtefatoNaConversa.tsx:42`).
- **Linha "O pedido que você enviou abriu uma conversa…":** não tem assinatura de agente, e está certo, porque quem fala é a tela.
- **Aviso permanente:** "O Assistente é uma IA e pode errar · Nada chega à turma sem você aprovar" aparece em toda foto com a caixa de pedido.
- **Discursiva e redação (D55):** nenhuma nota, conceito ou sugestão de nota. "Discursivas" no cartão é a quantidade de questões a gerar, e a rubrica é do enunciado, não do texto do aluno.
- **Sair não é mais difícil que entrar (D59):** o link para a conversa e o "Cancelar" ficam disponíveis, e no diálogo de apagar os dois botões têm o mesmo tamanho.
- **Conversa do professor (D45):** nada novo vai à coordenação, e não há métrica nova.

**Bloqueantes:** nenhum.

**Recomendações** (as duas vêm da 1ª rodada e seguem abertas)
- Nenhuma foto mostra a linha do pedido junto de um cartão com o resultado pronto. A `mesa15--2-linha-e-cartao-com-o-desfecho` é de uma geração recusada. Vale olhar esse caso na validação, porque é ali que a professora vê o material da IA antes de aprovar.
- Em `mesa15--5-conversa-linha-do-artefato--celular.png`, a caixa e a navegação fixas cobrem o aviso "Feito pela IA…" do artefato com link. Parece efeito da captura de página inteira. Confira na validação, rolando a 360 px, que o aviso e "Abrir em Criados" aparecem juntos.

## infra-guardian · 2ª rodada · APROVADO · 2026-12-24 04:09:03 · `tasks/prd-chat-e-ferramentas-professor/15_task.md`

VEREDITO: **APROVADO**

Caminho quente tocado: nenhum. A tarefa só mexe em `apps/web`, `e2e`, `docs` e `tasks`, sem API, fila, IA nem migration.
Rate limit: ok, sem mudança. Nenhuma requisição, repetição automática ou releitura nova sai da tela.
Fila e prioridade: ok, sem mudança.
Concorrência: protegida. Cada recusa continua presa ao `chaveEnvio` do pedido. O `202` de um pedido já substituído não grava a marca da conversa.
Índice e paginação: não se aplica, nenhuma query nova.
Degradação de IA: ok. O diff da rodada muda só `Conversa.tsx:145`, que agora exige `recusaDoAnterior !== undefined`. O teste novo prova que um 429 `IA_ORCAMENTO_ESGOTADO`, vindo depois de uma recusa por tamanho, mostra a mensagem dele, e não a do pedido anterior.
Migration: não se aplica.
Métrica e alerta: ok, nenhum caminho novo no servidor.

Bloqueantes: nenhum.

Recomendações:
- Em `mesa15--7-recusa-na-conversa--celular.png`, a frase do pedido anterior não aparece: a caixa fixa cobre o trecho abaixo da resposta. Pode ser só efeito da captura de página inteira. Vale conferir a 360 px na validação, porque é essa frase que explica a recusa.

**O que conferi:** nada tinha sido exigido na rodada anterior, então audito só o diff e o que ele afeta. Rodei `Conversa.test.tsx` e passaram 127 de 127. Não rodei os e2e, só li o trecho deles que mudou. Das fotos, abri duas: `mesa15--2-linha-e-cartao-com-o-desfecho--computador.png` e `mesa15--7-recusa-na-conversa--celular.png`.

Arquivos relevantes:
- apps/web/src/areas/professor/assistente/Conversa.tsx
- apps/web/src/areas/professor/assistente/Conversa.test.tsx
- .processo/vitrine/mesa15--7-recusa-na-conversa--celular.png

## frontend-reviewer · 2ª rodada · APROVADO · 2026-12-24 04:09:27 · `tasks/prd-chat-e-ferramentas-professor/15_task.md`

VEREDITO: APROVADO

Tela vista: sim (24 fotos lidas, cheia e vazia). Os estados com 202 segurado, 422 simulado e linhas de artefato acrescentadas são os da Mesa, montados no navegador.

Estados: ok. Aparecem o "Gerando…", a falha com a ação a tomar, o vazio que convida (`/professor/conversas` e Início da escola vazia) e o dado. O carregando não sai em foto e não foi tocado por este diff.

Acessibilidade: ok. "Abrir a conversa do pedido" tem 44 px na foto e o e2e mede a altura, o foco da caixa é visível, as recusas usam `role="alert"`, e a confirmação de apagar diz o que se perde.

Chromebook fraco: nada novo de carga neste diff.

Celular: nenhuma rolagem horizontal nas fotos de 360 px. O e2e passou a medir isso também no estado "Gerando…".

Ação oficial protegida: sim. O diálogo de apagar mostra o título, que não dá para desfazer e que o que foi criado continua em Criados.

Bloqueantes: nenhum.

O diff desde a 1ª rodada não muda nada do que se vê:
- **`Conversa.tsx:145`:** a condição nova só difere da antiga quando não há pedido, e nesse caso a frase não é desenhada.
- **Testes de componente:** rodei `Conversa.test.tsx`, com 127 testes passando. Isso inclui o teste novo da falha do envio seguinte e o de apagar pela tela.
- **`docs/interface.md`:** só quebra de linha.
- **E2e:** não rodei; li só o diff.

Recomendações:
- **Frase coberta pela caixa a 360 px** (`mesa15--4-recusa-e-texto-novo-acima-de-600--celular.png`, `apps/web/src/areas/professor/assistente/Conversa.tsx:230`): quando o texto novo também passa de 600, a caixa cresce e cobre o fim da frase do pedido anterior. O `docs/interface.md` diz que as duas ficam à vista.
  - Pelo código, a página rola até o resto; não conferi isso no navegador.
  - O efeito de rolagem não roda de novo quando a caixa cresce. Vale rolar também nesse caso, ou ajustar a frase do documento.
- **Fora desta tarefa:** a 360 px, a barra de baixo corta "Ferramentas" em "FERRAMEN…", em quase todas as fotos de celular. É da casca do professor, e vale um achado próprio.

`/professor/conversas` rola a 824 px na escola cheia. Não é achado, porque o `prd.md` da spec não cita 1366 e a tela é uma lista paginada.

## revisor-geral · 2ª rodada · APROVADO · 2026-12-24 04:09:34 · `tasks/prd-chat-e-ferramentas-professor/15_task.md`

VEREDITO: APROVADO

**Escopo:** respeitado. As subtarefas 15.1 a 15.7 estão feitas. O diff desta rodada só aplica os seis itens da ordem de correção, sem comportamento novo e sem arquivo fora do previsto.

**Aderência à Tech Spec:** ok. As duas divergências do `15_task.md` estão na `techspec.md` §9 e no `cenarios.md` §3. Os textos das fotos novas batem com o `cenarios.md` §3, e a escola vazia cai no estado esperado.

**Portão local:** carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo).

**Itens da ordem r1**, todos conferidos no código e no documento (não rodei testes):
1. O bloco de mutação do `if (chaveEnvio !== undefined)` entrou, e o motivo falso saiu.
2. `doPedidoAnterior` agora exige `recusaDoAnterior !== undefined` (`Conversa.tsx:145`), com caso e bloco novos para a falha do envio seguinte.
3. As linhas do `docs/interface.md` 1.1 foram quebradas.
4. O motivo da dependência `seguraOEndereco` está em "Sem bloco".
5. O apagar com a linha à vista passa pelo botão e pelo diálogo da tela, para as duas conversas.
6. Os 360 px são medidos com "Gerando…" e com a geração em falha.

**Bloqueantes:** nenhum.

**Recomendações:**
1. **"Sem aplicar" da ordem r1 ainda não está na árvore.**
   - **Onde:** `tasks/prd-chat-e-ferramentas-professor/15_task.md:339-341` diz "nenhuma", e o `TODO.md` não mudou. A ordem `.processo/ordens/15_task-r1.md` traz seis linhas, cinco com destino `TODO.md`.
   - **Por que não bloqueia:** o processo manda copiar a tabela depois da aprovação.
   - **O que fazer:** levar as linhas aos dois arquivos no mesmo commit.
2. **A linha some por ação feita em outra conversa (repetida da 1ª rodada).**
   - **Onde:** `apps/web/src/areas/professor/assistente/memoria-do-professor.ts:97` e `:190` limpam `CONVERSA_NASCIDA` seja qual for a conversa do pedido ou do cartão.
   - **Situação:** já está na ordem, com destino `TODO.md`, como pergunta de spec.

## test-engineer · 2ª rodada · APROVADO · 2026-12-24 04:09:41 · `tasks/prd-chat-e-ferramentas-professor/15_task.md`

VEREDITO: APROVADO

**Correção exigida na 1ª rodada: feita.** Está em `tasks/prd-chat-e-ferramentas-professor/15_task.md`.
- O motivo falso sobre `if (chaveEnvio !== undefined) avisar?.(chaveEnvio)` saiu.
- O bloco exigido está nas linhas 331-337. O teste citado chega à cláusula: sem o `if`, a recusa volta à conversa e `expect(screen.queryByRole('alert')).toBeNull()` falha (`Conversa.test.tsx:2255`).
- A linha 122 diz 29 blocos e 3 motivos, e contei os mesmos números. São 29, e não os 28 que pedi, porque entrou mais um bloco, o de `doPedidoAnterior`.

**Cenários exigidos (diff entre as rodadas):**
- A recusa dita na caixa não volta a ser anunciada na conversa.
- A falha do envio seguinte não usa a frase do pedido anterior.
- Apagar a conversa do pedido tira a linha, e apagar outra a mantém.
- Nada rola de lado a 360 px, com o cartão gerando e em falha.
- O recomeço pela segunda professora continua coberto.

**Cobertos:** todos.
- **Falha do envio seguinte:** `a falha do envio seguinte é a dela, e não a frase do pedido anterior` (`Conversa.test.tsx:2301`) prova o termo `ciclo?.chaveEnvio === recusaDoAnterior`. O bloco dele fica vermelho pelo motivo certo.
- **Apagar:** `apagar a conversa do pedido tira a linha…` (`Conversa.test.tsx:1088`) agora passa pela tela, e não por `esquecerConversa` direto. Os dois blocos que o citam continuam valendo.
- **360 px:** `professor-conversa-geracao.spec.ts` mede os dois estados.
- **Motivo de `recusaDoAnterior !== undefined`:** verdadeiro. Sem ciclo não há `pendente`, e `marcaDoFim` já muda com a etapa, então nem a frase nem a rolagem dependem do termo.
- **Motivo de `seguraOEndereco` na lista do efeito:** verdadeiro. Procurei um caminho em que a conversa que nasceu já tivesse cartão ao fechar o de `/conversa`, o que deixaria `semMotivo` igual. Não há: `openCartaoNaConversa` apaga `CONVERSA_NASCIDA` em qualquer conversa.
- **Execução:** `Conversa.test.tsx` passou, 127 de 127. No diff não há `.skip`, teste comentado nem provedor pago.

Não rodei os e2e, o `--faltando` nem as mutações. Os e2e e os blocos eu conferi por leitura.

**Bloqueantes:** nenhum

**Recomendações:**
- Acrescentar à tabela "Testes que provam a regra" do `15_task.md` a linha do caso novo, "a falha do envio seguinte é a dela". Hoje ele só aparece em "Mutações".
