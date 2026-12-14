# Achados das revisões — `tasks/prd-assistente-e-papel-na-discursiva/9_task.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## privacy-guardian · 1ª rodada · APROVADO · 2026-12-14 04:08:34 · `tasks/prd-assistente-e-papel-na-discursiva/9_task.md`

VEREDITO: APROVADO

Campos pessoais tocados: nenhum campo novo de pessoa. Do lado da professora, o cartão Rubrica manda turma e disciplina, formato, enunciado, gênero, critérios, níveis e os nomes dos níveis. Nenhum deles é dado de aluno. Os três avisos fixos dizem que ali não entra texto de aluno, e a API recusa o pedido de juízo com `422 JULGAMENTO_DE_TEXTO_DE_ALUNO`, sem criar execução (rota vinda da tarefa 4.0, `apps/api/src/artefato/ferramentas.controller.ts:28`). A `citacao` da discursiva é página e trecho do material da escola, não dado de pessoa.

Fora da tabela de dados do docs/lgpd.md: nada. A tarefa só mexe em tela; nenhuma migration nem coluna nova.

Autorização por objeto: ok. A tela não decide escopo. A lista de turmas vem de `meusVinculosQueryOptions`, só com vínculo confirmado na escola ativa (D87, `apps/web/src/areas/professor/ferramentas/CartaoDaRubrica.tsx:360-368`). O `PUT` das discursivas só devolve a `citacao` que já estava gravada (`editor-de-discursivas.ts:122` e `:261`), e a API recusa uma página que o artefato não cite.

Logs: limpos. Não há `console.*`, `localStorage` nem `sessionStorage` nos arquivos novos ou alterados. O pedido fica só na memória da aba (`CICLO_DA_FERRAMENTA.rubrica`, `apps/web/src/api/tab-store.ts:9-23`) e é apagado quando a sessão acaba ou muda de dono. Quem usa o mesmo computador da escola depois não encontra o enunciado da anterior, e o e2e de recomeço cobre isso. O texto da conversa também não chega ao cartão: ele abre só com a turma (`CaixaDoAssistente.tsx:76`, `ferramentas.ts`, `iniciais` só com `turma`).

Auditoria: presente. Nenhuma ação nova a auditar no front. Gerar a rubrica entra na entrega pendente e no registro da execução pela rota da 4.0, já auditada. Nada aqui lê dado de aluno, exporta, mexe em nota ou em permissão.

Envio externo: só o enunciado e os parâmetros da rubrica, escritos pela professora, vão a `POST /v1/ferramentas/rubrica/gerar`. Daí em diante passam pela porta de IA e ficam registrados em `ExecucaoAgente` no backend (tarefa 4.0, fora deste diff). Nenhum nome, matrícula ou texto de aluno sai da tela.

Seed/fixture: sintético. `rubricaSintetica` (`e2e/support/assistente.ts:586`) usa "Critério sintético N" e enunciados inventados. As fotos mostram "Colégio sintético da vitrine", "Professora Sintética Helena 2088b9df" e turmas com sufixo aleatório.

Fotos da tela, olhadas pela regra 20:
- `/professor/ferramentas`, `/professor/ferramentas/rubrica` (com e sem a recusa por campo vazio), `/professor/criados` e o artefato de rubrica não mostram nenhum dado de aluno. Aparecem só turma, disciplina e o conteúdo da professora.
- A aba de atividades da turma (`professora--professor-turmas-01a27294-…--computador.png`) mostra só contagem agregada ("2 de 4 alunos enviaram"), sem nome.

Bloqueantes: nenhum.

Recomendações:
- O aviso "Aqui não é lugar de texto de aluno" é só texto. O que de fato barra é a recusa do `422` no backend, que pega pedido de juízo e não o texto de aluno colado como "enunciado". Vale registrar na AIA ou na retro se a detecção da 4.0 deve também identificar texto de aluno colado e não só o pedido de nota.
- Fora da minha regra, para o `frontend-reviewer` e a vitrine:
  - `professora--professor-criados--Questão-discursiva-de-Química-nth-1--celular-2.png` tem só 360 × 42 px e está em branco.
  - A aba de atividades mostra "5 de 4 alunos enviaram" em `professora--professor-turmas-01a27294-4242-7687-93af-ef3305347aa5--computador.png`, o que parece seed incoerente.

Pergunta de fechamento: esta tarefa não cria dado de aluno nem envio novo. O que o sistema guarda sobre um aluno e para onde foi continua respondido pelo que já existia (arquivo do titular, `ExecucaoAgente`).

## conformidade-reviewer · 1ª rodada · APROVADO · 2026-12-14 04:08:59 · `tasks/prd-assistente-e-papel-na-discursiva/9_task.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum nesta tarefa. O diff mexe só em `apps/web`, `packages/shared` (a constante `FERRAMENTAS` e o nome "Atividade"), `docs`, `e2e` e `tools`. Não toca API, core, worker, seed nem migration. Todos com autor humano? Sim, nada mudou.

Decisão autônoma sobre aluno: ausente.

Aprovação registrada: ok.
- **Rubrica e discursivas da Atividade:** são saída de IA e chegam ao aluno só pela aplicação que a professora faz. Essa aplicação é auditada (`atividade.aplicada`, `packages/core/src/auditoria/acoes.ts:784`), é o mesmo caminho da Atividade objetiva, e está declarada em `docs/interface.md` ("a aprovação registrada dela (regra 70, item 3) é a aplicação feita pela professora").
- **O que a tela diz:** "Só vai à turma quando você escolher 'Aplicar à turma'" (`apps/web/src/areas/professor/ferramentas/ferramentas.ts`, `COMO_VAI_SAIR.rubrica`), visível em `professora--professor-ferramentas-rubrica--computador.png`.
- **Exceção do tutor:** não foi estendida a nenhum outro agente.

Supervisão do tutor: ok, fora do escopo e sem alteração.

Autonomia declarada e visível: sim.
- `packages/shared/src/time/funcoes.ts:35-41`: a função `conversa_e_ferramentas` está no nível 1. O texto de "faz sozinha" já nomeia a "rubrica" e diz "Não corige nem dá nota a texto de aluno". O de "espera aprovação" diz "Nada vai ao aluno: o que sai é rascunho do professor até ele aplicar". Os dois estão em português comum.

Conferência da D55 e do item 2a nas fotos e no código:
- **Três avisos fixos no cartão:** "não é lugar de texto de aluno"; "A IA monta a rubrica. Ela não corrige, não avalia nem dá nota"; "Leia a rubrica antes de aplicar". Estão em `apps/web/src/areas/professor/ferramentas/formulario-da-rubrica.ts:19-23` e aparecem nas fotos da escola cheia e da vazia, no computador e no celular.
- **Texto da caixa de pedido:** não chega ao enunciado da Rubrica, que recebe só a turma (`ferramentas.ts`, `iniciaisDoPedido`; `CaixaDoAssistente.tsx:76`). Assim, texto de aluno colado na conversa não vira pedido de rubrica.
- **Pedido de juízo:** é recusado com `422 JULGAMENTO_DE_TEXTO_DE_ALUNO`, com a frase fixa em `role="alert"` e sem o código. Isso está provado em `CartaoDaRubrica.test.tsx:444` e em `e2e/professor-ferramentas.spec.ts:495-514`.
- **Nenhum vocabulário de nota** no resultado nem no artefato: `e2e/professor-ferramentas.spec.ts:531` e `e2e/professor-artefato.spec.ts:363` checam com `VOCABULARIO_DE_NOTA`.
- **Artefato gerado:** leva a assinatura "Assistente · conversa e ferramentas" com o selo "IA", e a orientação "Revise a rubrica antes de aplicar. A correção é sua: o Assistente não corrige nem sugere nível". Isso aparece em `professora--professor-criados--Questão-discursiva-de-Química-nth-0--computador.png` e `--nth-1--computador.png`. O selo vem da assinatura do artefato, e a orientação de `apps/web/src/areas/professor/artefatos/editor-de-discursivas.ts:347`.
- **Descritores de nível da rubrica gerada** (por exemplo, "Inicial: O texto ainda não apresenta o que este critério pede"): são critérios definidos antes da aplicação, e não juízo sobre texto de aluno. Ficam dentro do permitido pela D55.
- **Itens 7 e 9 (vigilância e medir o professor):** nada nesta tarefa toca nesses assuntos.

Bloqueantes: nenhum.

Recomendações:
1. Em `/professor/criados` (`professora--professor-criados--computador.png`), a rubrica gerada aparece como "Atividade", sem marca de IA na linha. O selo só aparece com o documento aberto. Uma marca discreta na lista ajudaria a separar o que foi gerado do que foi escrito à mão. Vale para todos os artefatos, não só para a Rubrica, então fica para a retro.
2. A dica "Pode ser um número, como 120" em "Nomes dos níveis" (`apps/web/src/areas/professor/ferramentas/CartaoDaRubrica.tsx:133`) é legítima: a escala é escrita pela professora e já estava em `docs/interface.md:742`. Mas um nível em número fica perto de pontuação, e isso merece atenção na tarefa que mostrar a rubrica na correção. O que garante a regra ali é a IA nunca atribuir nível a uma resposta.
3. A recusa do pedido de juízo depende só do detector da API (tarefa 4.0). Os testes desta tarefa simulam o `422`. Convém que a validação confira, no e2e de ponta a ponta, uma recusa real vinda do servidor.

## infra-guardian · 1ª rodada · APROVADO · 2026-12-14 04:09:03 · `tasks/prd-assistente-e-papel-na-discursiva/9_task.md`

VEREDITO: APROVADO
Caminho quente tocado: IA, só pelo lado da tela. A tarefa liga o cartão Rubrica ao `POST /v1/ferramentas/rubrica/gerar` que já existe. `git diff --stat` não mostra nenhuma mudança em `apps/api`, `apps/worker`, `apps/despachante`, `apps/realtime` ou `packages/core`.
Rate limit: ok. O limite por usuário e por escola é o da rota de ferramentas, da tarefa 4.0, e nada mudou nele. A tela trata o `429 LIMITE_EXCEDIDO` com `Retry-After` sem mostrar o código, e o teste "o limite de pedidos (429 com Retry-After)" em `CartaoDaRubrica.test.tsx` cobre esse caso.
Fila e prioridade: ok. A geração entra na fila `ferramenta`, a interativa, pela rota da 4.0. A tela consulta `GET /v1/execucoes/:id` pelo ciclo que todas as ferramentas já usam (`intervaloDaConsulta`). A consulta para quando a execução termina e para quando a pessoa sai da tela.
Concorrência: protegida. O clique duplo gera um `POST` só, com uma `chaveEnvio`, porque `iniciar` grava o pedido como enviado antes de devolver. O teste "clique duplo em \"Gerar\": um POST só, com uma chaveEnvio" em `CartaoDaRubrica.test.tsx` prova isso.
Índice e paginação: ok. Não há query nova. A tela lê os vínculos por `useInfiniteQuery`, que já é paginado, e lê o `time`.
Degradação de IA: ok. A falha na saída do modelo (`IA_SAIDA_INVALIDA`), a função suspensa no meio do caminho, o `429` e a demora (`QueueAlert`) aparecem com texto próprio e sem código cru, e cada caso tem teste de tela.
Migration: não se aplica.
Métrica e alerta: ok. Não há código novo de servidor no caminho quente, nem alerta novo.
Bloqueantes: nenhum.
Recomendações:
- `apps/web/src/areas/professor/ferramentas/CartaoDaRubrica.tsx:346`. Depois do `429`, o "Pedir de novo" de `FalhaDoPedido` fica disponível na hora e não espera o `Retry-After`. O servidor continua barrando, mas às 10h cada toque antecipado é mais um `429` na API. Vale desabilitar o botão até o prazo do `Retry-After` passar, no componente comum, para todas as ferramentas.
- `apps/web/src/api/execucoes.ts:96`. `repetir` sorteia uma `chaveEnvio` nova. Depois de uma falha de rede cuja resposta se perdeu, o servidor pode já ter aceitado o primeiro pedido, e o "Tentar de novo" cria uma segunda execução. O código é anterior a esta tarefa e vale para todas as ferramentas. Fica registrado para a retro, sem bloquear: reaproveitar a chave quando a falha foi de transporte.

## revisor-geral · 1ª rodada · REPROVADO · 2026-12-14 04:10:45 · `tasks/prd-assistente-e-papel-na-discursiva/9_task.md`

VEREDITO: REPROVADO
Escopo: respeitado
Aderência à Tech Spec: divergência em `EditorDeDiscursivas.tsx`, na regra de quando aparece "Rubrica sem página do material"
Portão local: carimbo válido

Bloqueantes:

1. `apps/web/src/areas/professor/artefatos/EditorDeDiscursivas.tsx:607` (com `:99-103`). A tela decide que uma discursiva foi gerada pela IA olhando só o artefato: `geradaPorIa={artefato.escritoAMao !== true}`. Toda discursiva sem `citacao` dentro de um artefato gerado passa então a dizer "Rubrica sem página do material".
   - **Onde quebra.** A atividade gerada sem discursiva tem "Acrescentar discursiva" (`editor-de-discursivas.ts:355`, caminho da F6c 11.0). O próprio formulário de edição também tem esse botão. A discursiva que a professora escreve ali sai sem `citacao`, e a leitura mostra a frase da IA embaixo de uma rubrica que é dela.
   - **Atinge dado que já existe.** Toda atividade gerada antes da F6f que recebeu discursiva escrita à mão passa a mostrar a frase.
   - **Contradiz o texto que a tarefa gravou.** Em `docs/interface.md` 1.10 está: "A escrita à mão não diz nem uma coisa nem outra." A Tech Spec §8 ("O que a atividade fixou") também diz que a discursiva gerada na atividade tem sempre a página citada. Logo, numa atividade com objetivas, discursiva sem `citacao` é sempre escrita à mão, e o código põe nela a frase de falta de página que a IA deixou.
   - **Correção exigida.**
     - Mostrar a frase só onde a discursiva pode ter vindo do modelo sem página, isto é, o artefato do cartão Rubrica (`questoes: []`). Na atividade com objetivas ela não aparece.
     - No artefato do cartão que ganhou discursiva acrescentada à mão, a tela não tem como separar a gerada da escrita, porque o conteúdo não guarda a origem. Esse resto vai à `techspec.md` §9 e ao `cenarios.md` §6 como divergência declarada (ou sobe ao Joaquim). Não fica decidido em silêncio.
     - Teste de tela novo: artefato gerado com objetivas, "Acrescentar discursiva", salvar, e a leitura sem "Rubrica sem página do material". Ele precisa falhar com o código de hoje.

Recomendações:
- `apps/web/src/areas/professor/artefatos/editor-de-discursivas.ts:347`: a frase `APOIO_COM_DISCURSIVA` agora diz "Revise a rubrica antes de aplicar. … o Assistente não corrige…" também na atividade escrita à mão (`escritoAMao`), onde não houve Assistente. Vale escolher o texto pela origem do artefato.
- `apps/web/src/areas/professor/assistente/CaixaDoAssistente.tsx:76`: o menu da caixa da Conversa passou a abrir o cartão Rubrica. É consequência do catálogo único (D18) e não invade a proposta da 10.0, mas o RF/cenário que cobre isso não aparece na tabela de divergências. Vale uma linha no `cenarios.md` §6 (Conversa) dizendo que a entrada pelo menu entrou na 9.0.
- `CartaoDaRubrica.tsx:302` e `:335`: quando o cartão volta a abrir com a geração no ar ou pronta, o resumo do pedido recolhido sai vazio (o `resumo` mora em `useState`). Está declarado no comentário do `PedidoRecolhido`. Fica registrado para a 10.0, que abre o mesmo cartão pela proposta.

Arquivos citados:
- apps/web/src/areas/professor/artefatos/EditorDeDiscursivas.tsx
- apps/web/src/areas/professor/artefatos/editor-de-discursivas.ts
- docs/interface.md
- tasks/prd-assistente-e-papel-na-discursiva/techspec.md
- tasks/prd-assistente-e-papel-na-discursiva/cenarios.md

## test-engineer · 1ª rodada · APROVADO · 2026-12-14 04:11:16 · `tasks/prd-assistente-e-papel-na-discursiva/9_task.md`

VEREDITO: APROVADO

**Cenários exigidos:**
- **Ferramentas › Rubrica:**
  - caminho feliz: discursiva com o essencial e redação com gênero;
  - borda: teto de 1.200/600 ao trocar o formato, a redação sem gênero, sete critérios, critério vazio ou repetido ignorando acento, nomes de nível "todos ou nenhum", nomes numéricos "0" a "200", tirar o primeiro critério;
  - permissão: suspensa pela coordenação (no início e no meio do caminho com 409) e a escola ativa (D87);
  - recusa do pedido de juízo (422) em `role="alert"` com o foco nela;
  - estados: carregando, vazio, erro, gerando, demorando, pronto;
  - falhas: `IA_SAIDA_INVALIDA` e 429 com `Retry-After`;
  - clique duplo;
  - recomeço com segunda pessoa e resposta atrasada da primeira;
  - 1366 × 768 com a rubrica 6 × 6, 360 px e alvos de 44 px.
- **Atividade:** "Discursivas" de 0 a 3, o aviso do peso, o limite que passa e o que é recusado, e o campo que não vai quando é zero.
- **Artefato:** com página, sem página e escrita à mão.
- **Editor:** o `PUT` com `citacao` e sem ela.
- **RF3:** a caixa não vira enunciado, nem pelo menu nem pelo atalho do Início.
- **"Atividade objetiva":** `grep` vazio.
- **Isolamento:** a tarefa é só de tela. O isolamento está na API, em `apps/api/src/artefato/ferramentas-rubrica.int.test.ts` ("quem alcança (regra 10)", tarefa 4.0). O servidor recusa uma `citacao` que o artefato não cita: `apps/api/src/artefato/discursiva-a-mao.int.test.ts:171-210`.

**Cobertos:** todos os itens da tabela "Testes que provam a regra". Cada nome citado existe em:
- `apps/web/src/areas/professor/ferramentas/CartaoDaRubrica.test.tsx`
- `CartaoDeFerramenta.test.tsx` e `ferramentas.test.ts`
- `Artefato.test.tsx`, `ConteudoDoArtefato.test.tsx` e `EditorDeDiscursivas.test.tsx`
- `Conversa.test.tsx` e `Home.test.tsx`
- `e2e/professor-ferramentas.spec.ts` e `e2e/professor-artefato.spec.ts`

O que conferi:
- `npx vitest run` nas pastas de ferramentas e artefatos, no `Conversa.test.tsx` e em `components/ui/ai/`: 28 arquivos, 411 testes, todos passaram.
- `node tools/processo/mutacoes.ts --faltando`: nenhuma linha sem bloco. A justificativa das três condições sem bloco se confirma: o caso "o peso" cobra a frase genérica com 21 questões, e os dois `typeof` só estreitam o tipo.
- Li os blocos de mutação contra o diff. Cada um ataca a cláusula pelo cenário certo. O bloco que remove o desvio da Rubrica em `CartaoDeFerramenta.tsx` deixa o teste vermelho porque o formulário "Rubrica" não aparece, que é o motivo certo.
- Nenhum `.skip`, `.only`, `as any` ou teste comentado.
- Rede falsa em toda a unidade e API simulada no e2e: nenhum provedor de IA é chamado.
- `grep -rn "Atividade objetiva" apps/web/src e2e` volta vazio.

**Bloqueantes:** nenhum.

**Recomendações:**
1. **Clique duplo** (`CartaoDaRubrica.test.tsx:389-401`): o segundo `fireEvent.submit` cai num `<form>` que já saiu do DOM, porque o estado vira "gerando" na hora. O teste prova que um POST só sai, que é o que o cenário pede. Mas ele não chega a exercitar uma segunda submissão com o formulário ainda na tela. A idempotência por `chaveEnvio` com chamadas em paralelo é da API (`ferramentas-rubrica.int.test.ts:357`). Vale um comentário no teste dizendo isso.
2. **Recomeço no e2e** (`e2e/professor-ferramentas.spec.ts:384-391`): a ausência é conferida logo depois de `waitForResponse`. Isso mostra que a resposta chegou à rede, não que a tela já a processou. O tempo das três asserções do Playwright antes de `consultasDeExecucao` deve bastar para o teste quebrar sem a proteção, mas depende desse tempo. Seria mais firme esperar um sinal positivo de que o 202 foi descartado antes de afirmar a ausência.
3. **Nome do teste D87** (`CartaoDaRubrica.test.tsx:128`): o nome diz "na escola da sessão", mas o teste só prova o filtro por vínculo confirmado. A escola ativa é garantida pela API em `/v1/meus-vinculos`. Melhor ajustar o nome ou citar o teste de integração que prova isso.
4. **Resumo do pedido perdido** (`CartaoDaRubrica.test.tsx:418-430`): o teste fixa que o cartão reaberto durante a geração mostra só "Rubrica". O resumo (turma, formato, níveis) mora num `useState` e se perde ao desmontar. O motor das outras ferramentas tira esse resumo do pedido guardado no ciclo. Dá para fazer o mesmo aqui com `ciclo.pedido.parametros` e o rótulo da turma, e aí o teste passaria a cobrar o resumo inteiro.
5. **Professor com duas disciplinas na mesma turma:** não há caso no cartão Rubrica, só turmas diferentes com disciplinas diferentes. Cabe um caso com duas opções da mesma turma em "Turma e disciplina", conferindo que o `disciplinaId` enviado é o escolhido. A parte da Conversa fica com a 10.0.
6. **`IA_SAIDA_INVALIDA`** (`CartaoDaRubrica.test.tsx:485`): o teste afirma que o código não aparece e que "Tentar de novo" existe, mas não afirma a frase mostrada. Uma asserção sobre o texto do catálogo deixaria o teste mais forte.

## frontend-reviewer · 1ª rodada · AJUSTES NECESSÁRIOS · 2026-12-14 04:11:42 · `tasks/prd-assistente-e-papel-na-discursiva/9_task.md`

VEREDITO: AJUSTES NECESSÁRIOS

**Tela vista:** sim, 36 fotos, com a escola cheia e a vazia. São as 29 do pedido e 7 minhas (Início, menu "Ferramenta" e cartão Rubrica dentro da conversa), estas só na escola cheia.

**Estados:** ok. Carregando, vazio, erro, com dado e função suspensa estão em `CartaoDaRubrica.tsx` e têm teste. Carregando e erro conferi só pelo código.

**Acessibilidade:** os campos têm rótulo e os grupos têm `fieldset` com legenda. O envio incompleto leva o foco ao primeiro campo que falta, e a recusa sai em `role="alert"`. O problema é o foco no cartão aberto pela conversa (bloqueante 2).

**Chromebook fraco:** não há imagem, lista longa nem dependência nova. O catálogo não rola a página a 1366 × 768, e o formulário da Rubrica rola por dentro.

**Celular:** não vi rolagem lateral a 360 px, e a ação principal tem 44 px. Não rodei o e2e.

**Ação oficial protegida:** sim. Gerar só cria o documento em Criados; aplicar à turma continua sendo um passo separado.

## Bloqueantes

**1. Descrições cortadas nos quatro cartões do catálogo**
- **Onde:** `apps/web/src/areas/professor/ferramentas/Ferramentas.tsx:43` (`line-clamp-3`) e `ferramentas.ts:76` e `:84`.
- **O que se vê:** o texto termina em "a partir do materia...", "o...", "discursivas co..." e "que você escreve...".
  - A da Atividade e a da Rubrica foram escritas nesta tarefa, e a Rubrica perde justamente "A correção é sua".
  - As de Plano de aula e Adaptação já cortavam antes, com a mesma largura de cartão.
  - O texto inteiro só aparece no `title`, que depende de hover.
- **Fotos:**
  - `.processo/vitrine/professora--professor-ferramentas--computador.png`
  - `.processo/vitrine/professora--professor-ferramentas--celular.png`
- **Correção:** tirar o `line-clamp-3` e o `title` (há espaço: os cartões acabam perto de 480 px de 768), ou encurtar as quatro descrições até caberem.
  - No e2e, afirmar que nenhuma descrição é cortada (`scrollHeight <= clientHeight`) a 1366 e a 360, mantendo o `paginaNaoRola`.
  - Se o limite de linhas sair, ajustar o "até três linhas" do `docs/interface.md`.

**2. O cartão Rubrica aberto pela conversa aparece já rolado até o fim**
- **Onde:** `apps/web/src/areas/professor/assistente/Conversa.tsx:84` (`fim.current?.scrollIntoView({ block: 'end' })`, também disparado por `ferramentaDoCartao`) e `:99`.
- **O que se vê:** o cartão é bem mais alto que a janela (a página vai a 1540 px). A professora escolhe "Rubrica" no menu e cai do meio para o fim do formulário. Ficam acima da tela o título, os três avisos fixos (inclusive "não é lugar de texto de aluno"), a turma, o formato e o enunciado obrigatório. Acontece a 1366 e a 360, e o foco vai a uma seção cujo topo está fora da tela.
- **Fotos** (a posição da lateral e do topo presos mostra onde a rolagem parou):
  - `.processo/vitrine/professora--professor-conversa--button-name-Ferramenta-menuitemradio-name-Rubrica--computador.png`
  - `.processo/vitrine/professora--professor-conversa--button-name-Ferramenta-menuitemradio-name-Rubrica--celular-1.png`
- **Correção:** quando o cartão abre, rolar até o começo dele (`scrollIntoView({ block: 'start' })` na seção, com `scroll-mt` para o topo preso do celular, e `focus({ preventScroll: true })`). A rolagem até o fim continua só para mensagem nova.
  - No e2e, depois de abrir a Rubrica pelo menu, afirmar `toBeInViewport` no título e no primeiro aviso, nos dois projetos.

## Recomendações

- `CartaoDaRubrica.tsx:164`: a legenda "O que será avaliado por você" fica colada nos dois cartões de opção, porque o `gap` do flex não vale para `legend`. Uma margem embaixo resolve.
- `apps/api/src/artefato/rubrica.command.ts:20`: duas rubricas da mesma disciplina saem com o mesmo título e, a 360 px, viram "Questão discursiva de ...". Vale incluir o começo do enunciado.
- O menu "Ferramenta" a 1366 mostra só até Adaptação; Atividade e Rubrica pedem rolar dentro do menu, sem indicação clara.
- Fora do diff: a aba Atividades do 7ºA mostra "5 de 4 alunos enviaram" (texto montado em `apps/web/src/areas/professor/atividades/aprovar.ts:333`). Não apurei se é o dado da vitrine ou um bug na contagem, e vale conferir.
- Fora do diff: Criados passa da janela a 1366 × 768 (798 px), e a conversa também rola com o cartão de Adaptação (864 px). Nenhum dos dois entrou como achado desta tarefa.

## conformidade-reviewer · 2ª rodada · APROVADO · 2026-12-14 05:53:37 · `tasks/prd-assistente-e-papel-na-discursiva/9_task.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum nesta rodada. O diff `92651d76..93f63d12` mexe só em `apps/web`, `docs`, `e2e` e nos documentos da tarefa. Não toca API, core, worker, seed, migration nem webhook. Todos com autor humano? Sim, nada mudou desde a 1ª rodada aprovada.

Decisão autônoma sobre aluno: ausente.

Aprovação registrada: ok. Não há fluxo novo de saída de IA. A rubrica gerada continua chegando ao aluno só pela aplicação que a professora faz, o mesmo caminho auditado da 1ª rodada. A exceção do tutor (D47) não aparece em nenhum outro agente.

Supervisão do tutor: ok, fora do escopo do diff.

Autonomia declarada e visível: sim, sem mudança. A função `conversa_e_ferramentas` continua no nível 1.

Conferência da D55 e do item 2a nesta rodada:
- **Texto que orienta a professora:** em `apps/web/src/areas/professor/artefatos/editor-de-discursivas.ts:177-180` e `:188-191`, a atividade escrita à mão deixou de citar o Assistente ("Revise a rubrica antes de aplicar. A correção é sempre sua."). A gerada continua dizendo "o Assistente não corrige nem sugere nível". Os dois textos estão de acordo com a D55, e o teste em `EditorDeDiscursivas.test.tsx` cobre os dois.
- **"Rubrica sem página do material":** a frase agora só sai no artefato do cartão Rubrica, o que não tem objetiva (`isSoRubrica`, `editor-de-discursivas.ts:164`; `ConteudoDoArtefato.tsx:187-188`). Assim a tela deixa de dizer que a IA não achou página numa discursiva que a professora escreveu. Isso corrige o achado do revisor da Tech Spec na 1ª rodada, e o novo teste de tela prova a correção.
- **Resumo do pedido recolhido:** em `CartaoDaRubrica.tsx:288-294`, ele é lido do pedido que saiu e tem só turma, formato e número de níveis. Não aparece nota nem vocabulário de nota.
- **Rolagem e foco do cartão na conversa** (`Conversa.tsx:97-104`) **e descrição sem corte no catálogo** (`Ferramentas.tsx:43-46`): são só de tela, sem efeito na regra 70. A descrição inteira da Rubrica agora mostra "A correção é sua" sem depender de passar o mouse, o que ajuda a transparência.
- **Fotos:**
  - `professora--professor-ferramentas-rubrica--Gerar-rubrica--computador.png` e `professora--professor-conversa--button-name-Ferramenta-menuitemradio-name-Rubrica--computador.png` mostram os três avisos fixos, entre eles "A IA monta a rubrica. Ela não corrige, não avalia nem dá nota".
  - `professora--professor-criados--Questão-discursiva-de-Química-nth-0--computador.png`, `--nth-1--computador.png` e `--nth-0--celular-1.png` mostram o selo "IA" na assinatura do Assistente e a rubrica só com níveis descritivos ("Inicial", "Em desenvolvimento", "Adequado", "Consolidado"). Não há nota, conceito nem sugestão de nível sobre texto de aluno.
  - `professora--professor-ferramentas--computador.png` mostra a Rubrica descrita por inteiro, terminando em "A correção é sua."

Bloqueantes: nenhum.

Recomendações:
1. **Escrita à mão dentro do artefato do cartão Rubrica.** Ali, a discursiva que a professora acrescenta fica sob a assinatura "Assistente · IA" e diz "Rubrica sem página do material", porque o conteúdo não guarda de onde veio cada discursiva. A tarefa declara isso como resto conhecido em `techspec.md` §8 e `cenarios.md` §6. Não viola a regra 70: o risco seria o contrário, saída de IA sem rótulo. Mas uma marca de origem em cada discursiva deixaria a auditoria "o que a IA gerou" precisa no nível da questão, e não só do artefato. Fica para a retro ou para a tarefa que tocar a estrutura da discursiva.
2. **Fotos "celular-2" quase vazias.** `professora--professor-criados--Questão-discursiva-de-Química-nth-0--celular-2.png` (360 × 66) e `--nth-1--celular-2.png` (360 × 42) só têm a sobra do fim da página. Não escondem nada da regra 70, porque o conteúdo inteiro está na `celular-1`. Fica como nota para a vitrine.
3. **Herdadas da 1ª rodada, sem mudança:**
   - Na lista de Criados, nada marca o que é IA.
   - A dica "Pode ser um número, como 120" nos nomes de nível precisa de atenção na tarefa que levar a rubrica para a correção.

Arquivos relevantes:
- .processo/ordens/9_task-r2.diff
- apps/web/src/areas/professor/artefatos/editor-de-discursivas.ts
- apps/web/src/areas/professor/artefatos/ConteudoDoArtefato.tsx
- apps/web/src/areas/professor/artefatos/EditorDeDiscursivas.tsx
- apps/web/src/areas/professor/ferramentas/CartaoDaRubrica.tsx
- apps/web/src/areas/professor/assistente/Conversa.tsx

## privacy-guardian · 2ª rodada · APROVADO · 2026-12-14 05:53:49 · `tasks/prd-assistente-e-papel-na-discursiva/9_task.md`

VEREDITO: APROVADO

Esta foi a 2ª rodada. Na 1ª rodada nenhuma correção foi exigida. Revi o diff `92651d76..93f63d12` e as telas que ele afeta. O diff mexe só no frontend, nos docs e em testes, sem API, migration nem log.

Campos pessoais tocados: nenhum. O diff só reorganiza o que a tela mostra:
- **Resumo do pedido recolhido:** agora é lido do ciclo guardado na memória da aba (`resumoDoCiclo`, em `apps/web/src/areas/professor/ferramentas/CartaoDaRubrica.tsx:288-294`). Mostra só turma, disciplina, formato e número de níveis, nada de aluno. Esse armazenamento já tinha passado na 1ª rodada: o ciclo some quando a sessão acaba ou muda de dono, e o e2e com a segunda pessoa continua provando que o enunciado da primeira não aparece para ela (`e2e/professor-ferramentas.spec.ts:596-609`).
- **"Rubrica sem página do material":** passa a aparecer só no artefato sem objetiva (`isSoRubrica`, `apps/web/src/areas/professor/artefatos/editor-de-discursivas.ts:337-341`). Muda só o texto da tela.
- **Descrição do catálogo:** sem limite de linhas. Muda só o texto da tela.
- **Rolagem do cartão na conversa:** o cartão abre pelo começo. Ver abaixo.

Fora da tabela de dados do docs/lgpd.md: nada.

Autorização por objeto: ok. O diff não traz rota nem leitura nova. O teste do D87 só ganhou outro nome: quem prende os vínculos à escola da sessão é a API (`/v1/meus-vinculos`), e a tela só filtra pelo estado do vínculo.

Logs: limpos. O diff não tem `console.*`, `localStorage` nem `sessionStorage`.

Auditoria: nenhuma ação nova a auditar. Gerar a rubrica e aplicar a atividade seguem pelos caminhos já auditados na tarefa 4.0.

Envio externo: nenhum novo. O corpo do `POST /v1/ferramentas/rubrica/gerar` não mudou: leva enunciado e parâmetros escritos pela professora, e a geração fica registrada em `ExecucaoAgente` no backend. O teste novo de duas disciplinas na mesma turma prova que vão o `turmaId` e o `disciplinaId` escolhidos, e nenhum dado de aluno.

Seed/fixture: sintético. As fotos mostram "Colégio sintético da vitrine cheia", "Professora Sintética Helena 2088b9df", turmas com sufixo aleatório e enunciados de Química inventados. Os testes usam vínculos e textos fictícios.

Fotos da tela, olhadas pela regra 20:
- **Ponto da 1ª rodada resolvido.** Na foto `professora--professor-conversa--button-name-Ferramenta-menuitemradio-name-Rubrica--computador.png`, o cartão agora abre com o título e os três avisos à vista, inclusive "Aqui não é lugar de texto de aluno". Isso vem de `apps/web/src/areas/professor/assistente/Conversa.tsx:97-100` (`scrollIntoView({ block: 'start' })`, foco com `preventScroll`). O e2e prova com `toBeInViewport` no título e no primeiro aviso (`e2e/professor-ferramentas.spec.ts:579-581`). Para a regra 20 é uma melhora: o aviso fica à vista antes do campo de enunciado.
- **Ferramentas, Rubrica, Criados e os dois artefatos de discursiva**, no computador e no celular: só turma, disciplina, o nome sintético da professora e conteúdo escrito por ela. Nenhum nome, matrícula, resposta ou nota de aluno.
- **Turma 7ºA, aba "Hoje":** só o estado vazio dos sinais e o botão "Ver o uso do Tutor por aluno". Nada nominal na tela.

Pergunta de fechamento: esta rodada não cria dado de aluno nem envio novo. O que o sistema guarda sobre um aluno, e para onde isso foi, continua respondido pelo arquivo do titular e por `ExecucaoAgente`, sem mudança.

Bloqueantes: nenhum.

Recomendações:
- **Detecção de texto de aluno colado (vem da 1ª rodada, ainda aberta):** o aviso "não é lugar de texto de aluno" é só texto, e o `422 JULGAMENTO_DE_TEXTO_DE_ALUNO` pega o pedido de nota, não um texto de aluno colado como enunciado. Vale levar à AIA ou à retro.
- **"5 de 4 alunos enviaram" (vem da 1ª rodada):** a conferência continua pendente. Esta rodada fotografou só a aba "Hoje" da turma, então não deu para conferir de novo. Vale apurar se é o dado da vitrine ou um bug de contagem em `apps/web/src/areas/professor/atividades/aprovar.ts:333`.

## infra-guardian · 2ª rodada · APROVADO · 2026-12-14 05:53:59 · `tasks/prd-assistente-e-papel-na-discursiva/9_task.md`

VEREDITO: APROVADO
Caminho quente tocado: nenhum
Rate limit: ok
Fila e prioridade: ok
Concorrência: protegida
Índice e paginação: ok
Degradação de IA: ok
Migration: não se aplica
Métrica e alerta: ok
Bloqueantes: nenhum
Recomendações:
- `e2e/professor-ferramentas.spec.ts:551-558` troca `Response.prototype.json` na página para saber quando a tela já leu o 202. Isso funciona, mas a afirmação passa a depender de como o cliente lê a resposta. Se o cliente deixar de ler por `.json()`, o atributo `data-202-lido` nunca aparece e o teste falha por tempo esgotado, sem dizer o motivo. Vale deixar isso dito no comentário, ou trocar por um marcador que a própria tela exponha.
- O resto declarado sobre a frase "Rubrica sem página do material" já está registrado no `cenarios.md` §6 e no `techspec.md`. A frase também aparece na discursiva escrita à mão quando ela é acrescentada ao artefato do cartão Rubrica, porque o conteúdo não guarda de onde veio cada discursiva. Se um dia o conteúdo passar a guardar a origem, a regra `isSoRubrica` (`apps/web/src/areas/professor/artefatos/editor-de-discursivas.ts:164`) deve ser revista. Não afeta carga.

Esta rodada mudou só tela, teste e documento. Nada mudou em `apps/api` nem em `packages`: nenhuma rota, query, fila, migration ou chamada de modelo.

O clique duplo em "Gerar" continua mandando um POST só. A idempotência por `chaveEnvio` com pedidos em paralelo é provada na API, em `apps/api/src/artefato/ferramentas-rubrica.int.test.ts:359-365`: são quatro pedidos simultâneos e uma execução gravada.

A falha do provedor mostra ao professor o aviso de fila ("Não foi possível responder agora." e "Tente de novo em instantes."), sem o código cru do erro. Isso está coberto em `CartaoDaRubrica.test.tsx`.

A rodada anterior aprovou sem correções exigidas, então não havia nada pendente para conferir.

## frontend-reviewer · 2ª rodada · APROVADO · 2026-12-14 05:54:02 · `tasks/prd-assistente-e-papel-na-discursiva/9_task.md`

VEREDITO: APROVADO

Tela vista: sim (33 fotos lidas, das escolas cheia e vazia)

Estados: ok. O vazio e o "com dado" conferi nas fotos. Carregando e erro não aparecem na vitrine; conferi na rodada anterior e o diff não os muda.

Acessibilidade: o cartão aberto pela conversa recebe o foco sem rolar de novo, e o "Cancelar" continua devolvendo o foco à caixa. A legenda "O que será avaliado por você" ganhou respiro.

Chromebook fraco: não há imagem, lista longa nem dependência nova. A 1366 × 768 o catálogo cabe na janela. A conversa com o cartão aberto rola por desenho, agora descrito em `docs/interface.md`. Criados (798 px) passa da janela pela quantidade de documentos; o layout não mudou nesta rodada e o PRD não cita 1366.

Celular: nas telas do diff não há rolagem horizontal nem descrição cortada a 360 px, e a ação principal continua com 44 px ou mais. Não rodei o e2e.

Ação oficial protegida: sim. Gerar só cria o documento em Criados, e aplicar à turma é um passo separado.

As duas correções exigidas foram feitas:

1. **Descrições do catálogo:** as quatro aparecem inteiras a 1366 e a 360. O `line-clamp-3` e o `title` saíram, `docs/interface.md` foi ajustado, e o e2e cobra que nenhuma descrição seja cortada, mantendo o `paginaNaoRola`.
2. **Cartão Rubrica pela conversa:** abre pelo começo, com o nome e os três avisos à vista nos dois tamanhos. A rolagem até o fim ficou só para mensagem nova, e o e2e cobra o título e o primeiro aviso dentro da janela.

O restante do diff também não traz problema de tela:

- **"Rubrica sem página do material":** só aparece no artefato do cartão Rubrica.
- **Orientação do editor:** a atividade escrita à mão deixou de citar o Assistente.
- **Resumo do pedido:** ele se mantém quando o cartão reabre durante a geração.

Bloqueantes: nenhum.

Recomendações (nenhuma é deste diff):

- A 360 px, a barra de baixo corta o rótulo para "FERRAMEN..." (`apps/web/src/components/BarraDeBaixo.tsx`). Aparece em todas as fotos de celular e merece correção própria.
- No celular, a caixa de pedido presa (desligada enquanto o cartão está no formulário) e a barra de baixo deixam cerca de 400 dos 800 px para o cartão Rubrica. Vale encolher a caixa nesse estado.
- Continuam valendo da rodada anterior os títulos iguais e cortados das rubricas em Criados e o "5 de 4 alunos enviaram", que não apurei.

## revisor-geral · 2ª rodada · APROVADO · 2026-12-14 05:55:06 · `tasks/prd-assistente-e-papel-na-discursiva/9_task.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok
Portão local: carimbo válido (typecheck, lint, segredo, dependências, unidade, alvo)

Bloqueantes: nenhum.

A correção exigida na 1ª rodada foi feita nos três itens:
- **A frase só no artefato do cartão Rubrica.** "Rubrica sem página do material" agora depende de `isSoRubrica`, que é verdadeiro quando a atividade não tem objetiva (`editor-de-discursivas.ts:164`). Isso vale na leitura, com `escritoAMao !== true && isSoRubrica(conteudo)` (`editor-de-discursivas.ts:203`, chegando em `EditorDeDiscursivas.tsx:607`), e no resumo (`ConteudoDoArtefato.tsx:188`). Na atividade com objetivas, a frase não aparece mais.
- **O resto ficou declarado nos três lugares.** A discursiva escrita à mão que entra no artefato do cartão também mostra a frase. Isso está no `techspec.md` §9 (linhas 292-295), no `cenarios.md` §6 ("Rubrica sem página do material") e na tabela de divergências do `9_task.md`. O `docs/interface.md` 1.10 foi ajustado para dizer o mesmo.
- **O teste novo falha com o código antigo.** É `EditorDeDiscursivas.test.tsx`, "a discursiva escrita à mão na atividade gerada não diz…". Conferi as peças: `artefato({ objetivas: 2 })` não tem `escritoAMao` e `discursiva()` (linha 54) não tem `citacao`. Com o `geradaPorIa` antigo, a frase apareceria e o teste ficaria vermelho.

O resto do diff fecha os bloqueantes do `frontend-reviewer` e recomendações da 1ª rodada, sem passar do escopo:
- o catálogo deixou de cortar as descrições;
- o cartão aberto pela conversa aparece pelo começo;
- o resumo do pedido agora vem do ciclo, e não de `useState`;
- a orientação do editor muda conforme o artefato seja escrito à mão ou gerado.

As fotos confirmam:
- Ferramentas mostra as quatro descrições inteiras e a página não rola.
- Na Conversa, o cartão Rubrica abre com o título e os três avisos à vista.
- No artefato do cartão aberto em Criados, a frase aparece no lugar certo, sem objetiva.

O tree atual só difere do snapshot revisado em arquivos que o hook escreveu.

Recomendações:
- `apps/web/src/areas/professor/artefatos/EditorDeDiscursivas.tsx:100`: o comentário de `dizSemPagina` ainda descreve o critério antigo ("Um modelo escreveu o documento…"). Ele deveria dizer que a frase sai só no artefato do cartão Rubrica gerado.
- `apps/web/src/areas/professor/artefatos/ConteudoDoArtefato.tsx:188`: o resumo usa só `isSoRubrica` e não olha `escritoAMao`. Hoje isso está certo, porque o `resumido` só é usado por `ResultadoDaFerramenta.tsx:61`, que mostra sempre um artefato gerado. Se o resumo passar a ser usado em outro lugar, vale passar o mesmo `dizSemPagina` da vista em vez de calcular de novo.
- `e2e/professor-ferramentas.spec.ts:596-603`: o e2e troca `Response.prototype.json` dentro da página para saber que o 202 foi lido. Funciona, mas é frágil. Um marcador exposto pela própria tela (um `data-*` quando o descarte acontece) seria mais firme e mais fácil de ler.

Arquivos relevantes:
- apps/web/src/areas/professor/artefatos/editor-de-discursivas.ts
- apps/web/src/areas/professor/artefatos/EditorDeDiscursivas.tsx
- apps/web/src/areas/professor/artefatos/ConteudoDoArtefato.tsx
- apps/web/src/areas/professor/artefatos/EditorDeDiscursivas.test.tsx
- tasks/prd-assistente-e-papel-na-discursiva/techspec.md
- tasks/prd-assistente-e-papel-na-discursiva/cenarios.md

## test-engineer · 2ª rodada · APROVADO · 2026-12-14 05:55:25 · `tasks/prd-assistente-e-papel-na-discursiva/9_task.md`

VEREDITO: APROVADO

Cenários exigidos (rodada nova: auditei só o diff `92651d76..93f63d12` e o que ele afeta):
- **"Rubrica sem página do material".** Pede-se o caminho feliz e as bordas, porque foi a correção do revisor-geral:
  - artefato gerado pelo cartão Rubrica, com e sem página;
  - discursiva escrita à mão acrescentada a uma atividade gerada com objetivas;
  - artefato escrito à mão;
  - o resumo na resposta da conversa, com objetivas e sem objetivas.
- **Orientação do editor pela origem.** Gerada, escrita à mão, e sem discursiva.
- **Cartão aberto na Conversa.** Pelo menu, ele abre pelo começo e o foco não rola a tela. Quem chega com o cartão já pedido também o vê pelo começo depois de a conversa ser lida. Fechado, nada rola.
- **Resumo do pedido recolhido.** Lido do ciclo, e não do `useState`, ao reabrir o cartão com a geração no ar.
- **Professor com duas disciplinas na mesma turma.** Vão o `disciplinaId` e o resumo da disciplina escolhida.
- **Descrições do catálogo.** Nenhuma é cortada.
- **Recomeço no e2e.** A ausência só se afirma depois de a tela ler o corpo do 202.
- **As 6 recomendações da minha 1ª rodada.**

Cobertos:
- **Rubrica sem página:**
  - `EditorDeDiscursivas.test.tsx` › "a discursiva escrita à mão na atividade gerada não diz…". Afirma a ausência depois do PUT e da volta à leitura.
  - `ConteudoDoArtefato.test.tsx` › "no artefato do cartão Rubrica, sem objetiva…".
  - "o resumo mostra cada discursiva…", ajustado: com objetivas, a discursiva sem página não diz a frase.
  - `Artefato.test.tsx`: os três casos de antes.
  - O artefato usado nesses testes é `rubrica()`, só com rubrica e sem objetiva. Com isso os blocos `dizSemPagina` (sem `escritoAMao`, sem `isSoRubrica`, sem `citacao === undefined`, e `&& null`) ficam vermelhos pelo motivo certo.
- **Orientação pela origem:** "o artefato à mão não leva a assinatura" e "a atividade gerada que ganhou discursiva" afirmam as duas frases exatas, e há bloco para cada lado do ternário.
- **Conversa:**
  - Os dois testes de "o cartão que abre é mostrado pelo começo" anotam cada `scrollIntoView` com o alvo e o `block`. O original volta no `afterEach` (`Conversa.test.tsx:108-112`).
  - O espião de `focus` confere `preventScroll: true` só para a região.
  - "fechado, nada rola" pega a volta de `ferramentaDoCartao` às dependências da rolagem até o fim.
  - Há bloco para cada uma das quatro cláusulas.
  - No e2e, `toBeInViewport` sobre o título e sobre o primeiro aviso.
- **Resumo do ciclo:** "o cartão que volta a abrir…" agora cobra o resumo inteiro. "duas disciplinas na mesma turma" escolhe a segunda opção, de modo que o `find` por prefixo da turma daria a outra disciplina. Há bloco para os três pontos de `resumoDoCiclo`.
- **Sem pedido, sem separador:** o caso passou para `pecas-revestidas.test.tsx` › "sem o pedido na mão…", e o bloco do `SchemaForm` foi redirecionado para ele.
- **Catálogo:** o e2e confere `scrollHeight > clientHeight` e `clientHeight === 0` nas 4 descrições, com o bloco que repõe o `line-clamp-3`.
- **Recomeço:** a marca `data-202-lido` é posta depois do `json()`, de um `requestAnimationFrame` e de um `setTimeout`. É um sinal positivo, e não depende do tempo da máquina.
- **Minhas recomendações 1 a 6:** todas feitas. São o comentário no clique duplo, o sinal no recomeço, o nome do D87, o resumo vindo do ciclo, as duas disciplinas e a frase do `IA_SAIDA_INVALIDA` no `data-aviso-fila`.
- **Seção "Mutações":** cada cláusula nova ou alterada do diff tem bloco (126 blocos, `--faltando: 0`). Só `scroll-mt-20` e `mb-2` ficam sem bloco, e são classes de CSS.
- **Execução:** `npx vitest run` em `Conversa.test.tsx`, `artefatos/`, `ferramentas/` e `pecas-revestidas.test.tsx` deu 16 arquivos e 308 testes, todos verdes.
- **Higiene:** nenhum `.skip`, `.only` ou teste comentado. Só rede falsa e API simulada, sem provedor de IA.

Bloqueantes: nenhum.

Recomendações:
1. **Tabela "Testes que provam a regra".** Em `tasks/prd-assistente-e-papel-na-discursiva/9_task.md`, nenhuma linha cita os testes da Conversa:
   - `Conversa.test.tsx` › "aberto pelo menu, a tela para no começo do cartão…" e "quem chega com o cartão já pedido…";
   - o `toBeInViewport` de `e2e/professor-ferramentas.spec.ts`.

   A entrada pelo menu entrou na 9.0 pelo `cenarios.md` §6. Vale uma linha "Conversa › cartão pelo menu", e citar "duas disciplinas na mesma turma…" na linha "§6 Ferramentas › Rubrica".
2. **Coluna de teste no `cenarios.md` §6.** A linha "Conversa" cita só `a2-assistente.spec.ts`, mas a prova de abrir pelo começo está em `professor-ferramentas.spec.ts` e em `Conversa.test.tsx`.
3. **Dependência do e2e de recomeço.** Em `e2e/professor-ferramentas.spec.ts:596-606`, a marca `data-202-lido` depende de a tela ler o 202 por `Response.prototype.json`. Se o cliente HTTP passar a usar `.text()`, o teste estoura o prazo em vez de passar em falso, o que é seguro. Ainda assim, um comentário dizendo isso evita alguém "consertar" o prazo.
4. **O resto declarado não tem teste.** No artefato do cartão Rubrica, a discursiva escrita à mão também diz a frase. Está registrado como divergência no `cenarios.md`, no `techspec.md` e no `docs/interface.md`. Quando o conteúdo passar a guardar a origem de cada discursiva, o teste que o fixe entra junto.

Arquivos auditados:
- .processo/ordens/9_task-r2.diff
- apps/web/src/areas/professor/assistente/Conversa.test.tsx
- apps/web/src/areas/professor/artefatos/EditorDeDiscursivas.test.tsx
- apps/web/src/areas/professor/artefatos/ConteudoDoArtefato.test.tsx
- apps/web/src/areas/professor/artefatos/Artefato.test.tsx
- apps/web/src/areas/professor/ferramentas/CartaoDaRubrica.test.tsx
- e2e/professor-ferramentas.spec.ts
- tasks/prd-assistente-e-papel-na-discursiva/9_task.md
