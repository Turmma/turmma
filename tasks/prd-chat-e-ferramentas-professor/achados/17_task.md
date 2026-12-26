# Achados das revisões — `tasks/prd-chat-e-ferramentas-professor/17_task.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## conformidade-reviewer · 1ª rodada · APROVADO · 2026-12-25 02:05:11 · `tasks/prd-chat-e-ferramentas-professor/17_task.md`

```
VEREDITO: APROVADO
```

A tarefa mexe só em estado de tela da professora, em `apps/web/src/areas/professor/`. Não altera nenhum arquivo de `apps/api`, `apps/worker` ou `packages`. Rodei `Conversa.test.tsx` e `Home.test.tsx`: 169 testes passaram. Não rodei o e2e nem as mutações.

**Caminhos de escrita em Nota:** nenhum tocado pela tarefa. Não achei escrita em `Nota` no código. `lancadaPor` só aparece em comentário de `packages/shared/src/importacao/contratos.ts:12-15`. **Todos com autor humano?** Sim, porque não há caminho aberto.

**Decisão autônoma sobre aluno:** ausente.

**Aprovação registrada:** ok. Nenhum fluxo de aprovação mudou.
- O recusado volta à caixa como texto da professora, sem envio nem geração automática. Ela precisa enviar de novo.
- "Nada chega à turma sem você aprovar" aparece em todos os estados fotografados.

**Supervisão do tutor:** ok, não tocada. A exceção da D47 não foi estendida a outro agente.

**Autonomia declarada e visível:** sim, sem mudança.

**Outros pontos da regra 70:**
- **D55:** nenhum campo, texto ou tela sugere nota ou correção de discursiva. A frase nova do pedido anterior (`comum/avisos.tsx`) só informa o tamanho.
- **D35 e RF3:** o texto da caixa continua sem chegar à Adaptação nem à Rubrica (`iniciaisDoPedido`), e há teste para as duas.
- **D59:** nada induz uso. O "Voltar ao pedido" some quando não há a que voltar, e "Sair" segue à vista.
- **Item 8:** a marca "ela já mexeu" guarda só a `chaveEnvio`, na memória da aba. Sai ao apagar a conversa e ao trocar de escola, não vai ao servidor e não vira indicador de uso da professora.
- **Selo de IA:** o "IA" aparece no Início e na resposta do Assistente. As frases de recusa são da tela e não levam assinatura do agente, o que está certo.
- **Comentário de `descricaoDeSoConversar`:** agora descreve também a proposta que nasce de "sobre isso", como a 9.0 pediu.

**Bloqueantes:** nenhum.

**Recomendações:**
1. **Ampliar o item novo do `TODO.md` (17.0) sobre a frase escondida a 360 px.** O item fala de recusado "de perto de 600 caracteres" e do "fim da frase". Na foto `.processo/vitrine/mesa17--8-conversa-com-id-depois-de-sair-e-voltar--celular.png`, o recusado tem três linhas. Mesmo assim, a frase inteira e as fontes da resposta da IA não aparecem.
   - A foto é de página inteira, então parte disso pode ser da captura. Vale conferir no navegador.
   - A rolagem ao fim fica no `useEffect` com `scrollIntoView({ block: 'end' })`, em `apps/web/src/areas/professor/assistente/Conversa.tsx`.
   - A avaliação visual cabe ao `frontend-reviewer`. Registro aqui porque a fonte é parte de como a saída de IA chega à professora.

## test-engineer · 1ª rodada · APROVADO · 2026-12-25 02:05:28 · `tasks/prd-chat-e-ferramentas-professor/17_task.md`

VEREDITO: APROVADO

Rodei `Conversa.test.tsx` e `Home.test.tsx`: 169 casos, todos verdes. Não rodei `e2e/professor-conversa-pedido-longo.spec.ts`, que este diff não altera; só o li. As mutações eu conferi por leitura contra o diff, sem aplicá-las. Das fotos, abri duas (a 7 no computador e a 5 no celular), e as duas batem com o cenário.

**Cenários exigidos:** as 13 linhas da tabela do documento e as linhas (17.0) de `cenarios.md`, §1 e §3.
- **Caminho feliz:** o recusado não mexido volta com a frase, a cada saída e volta.
- **Bordas:**
  - uma letra a mais; apagar tudo; passar de 600 e encurtar;
  - usar num cartão; mexer só no texto mais novo; a recusa de um segundo envio;
  - o 422 que chega com ela no Início; a primeira tecla com a tela aberta;
  - o cartão preso e a linha "Abrir a conversa do pedido".
- **Permissão:** não se aplica. O diff não toca API, consulta nem matriz.
- **Isolamento:** a troca de escola na mesma aba leva o pedido e a marca.

**Cobertos:** todos, cada um com o caso citado pelo nome.
- **As linhas com vários itens têm um caso por item.**
  - "Usado num cartão" tem quatro casos: menu, atalho, Adaptação e Rubrica.
  - "Apagar; trocar de escola" tem dois, com a marca gravada antes e lida depois.
  - Pedido e cartão "em outra conversa" rodam na conversa do pedido e numa terceira.
  - "Mexido, `/conversa` de novo" tem três.
- **As asserções são de resultado:** valor da caixa, texto exato do alerta, último endereço, corpo enviado e estado da memória da aba. A frase nova está por extenso no teste, e não pela constante.
- **Mutações:**
  - `--faltando` não lista nenhuma linha sem bloco, e a contagem de 27 blocos e 2 motivos confere.
  - Em cada bloco, o caso citado chega à cláusula e cai pela regra.
  - Os dois motivos sem bloco são estreitamento de tipo e procedem.
- **Testes invertidos ou renomeados:** seguem a regra nova e não perderam asserção que ainda valesse. O caso da troca de escola ganhou a tecla que grava a marca; sem ela, a última asserção passaria à toa.
- **Proibidos:** não há `.skip`, teste comentado, provedor pago nem mock que esconda a regra. Só a rede é falsa.
- **Concorrência:** o que existe aqui é a ordem de chegada da resposta. Ela é provada com respostas seguradas e liberadas pelo teste, sem depender de carga da máquina.

**Bloqueantes:** nenhum.

**Recomendações:**
1. `cenarios.md:63` lista "gravar a marca quando o texto volta" como mutação que derruba o cenário, e o documento não tem bloco para ela. O teste a pega, porque a volta 1 de `a recusa que chegou com ela fora da conversa…` acharia a caixa vazia. Um bloco que grave a marca junto do `definirTexto(recusa.pedido.texto)` (`CaixaDoAssistente.tsx:108`) registraria a prova da mudança central da tarefa.
2. A regra diz "Atividade e Plano de aula", e os dois casos de "usado num cartão" só usam a Atividade. O caminho é o mesmo (`iniciais.tema`). Um `it.each` com as duas ferramentas cobriria a frase inteira da spec.
3. O comentário de `comORecusadoNoInicio` (`Conversa.test.tsx:2268`) diz "O atalho do Início, com o recusado…", mas o auxiliar monta o Início e não aciona atalho nenhum. Ajustar o texto.

Arquivos relevantes:
- apps/web/src/areas/professor/assistente/Conversa.test.tsx
- apps/web/src/areas/professor/inicio/Home.test.tsx
- apps/web/src/areas/professor/assistente/CaixaDoAssistente.tsx
- tasks/prd-chat-e-ferramentas-professor/17_task.md
- tasks/prd-chat-e-ferramentas-professor/cenarios.md

## revisor-geral · 1ª rodada · REPROVADO · 2026-12-25 02:06:02 · `tasks/prd-chat-e-ferramentas-professor/17_task.md`

VEREDITO: REPROVADO
Escopo: respeitado
Aderência à Tech Spec: divergência do comportamento em `techspec.md` §9 ("A recusa por tamanho ao sair e voltar": uma marca só decide o texto e a frase), pelo bloqueante abaixo. As duas divergências declaradas no `17_task.md` estão na `techspec.md` §9 e no `cenarios.md` §3.
Portão local: carimbo válido

## Bloqueantes

**1. `apps/web/src/areas/professor/assistente/Conversa.tsx:140`: a frase da recusa volta sem o texto.**

`mexidaAoMontar` é lida uma vez, com a `chave` do momento em que a tela monta. Mas a `TelaDaConversa` troca de `chave` sem remontar: em `/conversa`, quando a conversa nasce, `aoNascer` leva ao endereço dela com a mesma `key`. A marca guardada continua sendo a de `CONVERSA_NOVA`, enquanto o ciclo passa a ser o da conversa A. A caixa lê a marca certa, de A, e não devolve o texto. A conversa não a enxerga e mostra a frase. É o caso que o título da tarefa, o RF7 e o `docs/interface.md` 1.1 proíbem: "não voltam nem ele nem a frase".

Caminho pela tela:
1. Em `/conversa`, o cartão já gerou e segura o endereço, com a linha "Abrir a conversa do pedido".
2. Ela abre a conversa A pelo link e envia um pedido, que volta com 422.
3. Ela muda uma letra do recusado e sai.
4. Ela volta a `/conversa`, toca em "Editar os campos" e em "Cancelar".
5. O endereço vira o de A, com a frase do RF7 em `role="alert"` e a caixa vazia.

A 17.3 abriu esse caminho: antes, o envio em A apagava `CONVERSA_NASCIDA`, e fechar o cartão não levava a A.

Reproduzi numa cópia da árvore. No mesmo teste, sair e voltar direto a A dá frase ausente e caixa vazia, como deve. Pelo cartão, a frase aparece e a caixa fica vazia. A sonda está em `/tmp/claude-1000/s/502733320128/scratchpad/revisor-geral-r1/sonda.txt`.

Correção exigida:
- Reler a marca quando a `chave` da tela muda, sem passar a lê-la ao vivo, porque a primeira tecla não pode tirar a frase.
- Testar esse caminho em `Conversa.test.tsx`, com o bloco de mutação que volta à leitura única.

Na cópia, guardar `{ chave, mexida }` no estado e ajustá-lo no desenho quando a `chave` muda deixou a sonda verde, junto com os outros casos de `Conversa.test.tsx` e `Home.test.tsx` (170 de 170).

## Recomendações

- **`docs/interface.md` 1.1 e a seção do Início (linhas 190 e 2800-2801), dono Arquiteto:** falta dizer que o "Voltar ao pedido" sai na primeira tecla no recusado, no Início. O texto atual diz que "com a tela aberta, nada disso some na primeira tecla". A divergência só está na `techspec.md` e no `cenarios.md`, porque a tarefa proibia editar o arquivo.
- **`Conversa.tsx:37-39`:** o comentário novo admite que a proposta de "sobre isso" vai ao modelo, mas a professora ainda lê "o texto colado continua sem ser lido". A tarefa pedia só o comentário. O rótulo não tem item próprio no `TODO.md`; vale registrar.
- **`mesa17--8-conversa-com-id-depois-de-sair-e-voltar--celular.png` (`Conversa.tsx:234-239`):** a 360 px, a frase inteira não aparece na foto, e o recusado ali é curto. O item novo do `TODO.md` fala só do fim da frase, com texto perto de 600 caracteres. Pode ser efeito da captura de página inteira com a barra presa. Conferir na janela real e, se for verdade, ampliar o item.
- **`apps/web/src/areas/professor/comum/avisos.tsx:68`:** o comentário diz que "o texto recusado não volta", mas ele volta quando ela sai e entra de novo. Dizer "não volta enquanto a tela está aberta".

## frontend-reviewer · 1ª rodada · APROVADO · 2026-12-25 02:06:18 · `tasks/prd-chat-e-ferramentas-professor/17_task.md`

VEREDITO: APROVADO

Tela vista: sim (30 fotos lidas, 16 da escola cheia e 14 da vazia, mais 2 capturas minhas na janela de 360 × 800), cheia e vazia

Estados: ok. A tarefa não mexe em carregando, vazio ou erro de leitura. A recusa por tamanho, a volta sem mexer, o `/conversa` já mexido indo ao Início e a frase do pedido anterior aparecem como o `docs/interface.md` descreve. Rodei `Conversa.test.tsx` e `Home.test.tsx`: 169 passaram. Não rodei o e2e.

Acessibilidade: a frase segue em `role="alert"`, o foco volta à caixa e é visível nas fotos, e "Voltar ao pedido" tem 44 px no celular.

Chromebook fraco: a mudança não acrescenta pedido de rede nem peso de desenho. Não medi com throttling.

Celular: sem rolagem horizontal a 360 px (medido), e os alvos visíveis têm o tamanho certo.
- A foto `mesa17--8-...--celular.png` parece esconder a frase atrás da caixa, mas é efeito da captura de página inteira.
- Na janela real, ao voltar à conversa, a frase fica inteira (178 a 370 px) e a barra da caixa começa em 402 px.

Ação oficial protegida: sim (a tarefa não tem ação oficial).

Bloqueantes: nenhum

Recomendações:
1. **O Início pula enquanto ela digita no computador** (`apps/web/src/areas/professor/inicio/Home.tsx:149-156`).
   - Na primeira tecla no recusado, o link sai e o grupo, posicionado pela grade 1fr/2fr, desce cerca de 12 px, caixa junto. Nas fotos `mesa17--2` e `mesa17--5`, o topo da caixa vai de 275 para 287 px.
   - Sugestão: reservar a altura da linha no `<p>` (`min-h-11 md:min-h-9`) enquanto `ciclo !== undefined`.
2. **O `docs/interface.md:190-191` ainda diz "Com a tela aberta, nada disso some na primeira tecla".** No Início, o "Voltar ao pedido" sai já na primeira tecla. A divergência está no `techspec.md` §9 e no `cenarios.md`, e falta a mesma ressalva no `interface.md`.
3. **A frase da recusa continua acima do cartão** quando ela envia o recusado com Atividade ou Plano de aula escolhidos, até sair da tela. Vi isso só pelo código (`CaixaDoAssistente.tsx:164-169` não limpa o ciclo), e já era assim antes. Se o "enviar" do cenário inclui esse caso, falta tirá-la.
4. **Na hora da recusa, a 360 px, a barra cobre 8 px do pé do bloco da frase.** É só o preenchimento e nenhum texto é cortado, porque a caixa cresce depois de a tela rolar.

As capturas e o script da medição estão em `/tmp/claude-1000/s/502733320128/scratchpad/frontend-reviewer-r1/` (`sonda.mjs`, `a-recusa-na-hora.png`, `b-volta-sem-mexer.png`). A sonda simulou o 422 na rede e não alterou nenhum arquivo do repositório.

## conformidade-reviewer · 2ª rodada · APROVADO · 2026-12-25 02:43:48 · `tasks/prd-chat-e-ferramentas-professor/17_task.md`

VEREDITO: APROVADO

**Caminhos de escrita em Nota:** nenhum nesta tarefa — todos com autor humano? sim. O diff de código só toca `apps/web/src/areas/professor/{assistente,comum,inicio}`: não há API, worker, seed, importação nem migration. Não reauditei os caminhos que já existiam.
**Decisão autônoma sobre aluno:** ausente. A tarefa trata do texto que a própria professora escreveu e que a API recusou por tamanho.
**Aprovação registrada:** ok. Nenhum fluxo de aprovação mudou, e nenhuma saída de IA nova chega ao aluno. O recusado volta à caixa e só sai se ela enviar.
**Supervisão do tutor:** ok, não tocada.
**Autonomia declarada e visível:** sim, sem mudança de nível. O selo "IA" aparece ao lado do Assistente no Início e na resposta da conversa com id. "O Assistente é uma IA e pode errar · Nada chega à turma sem você aprovar" está nas 30 fotos.

**O que conferi nesta rodada**
- **Correções exigidas na 1ª:** nenhuma, então não havia o que cobrar.
- **Marca relida quando a conversa nasce sem remontar a tela** (`Conversa.tsx`, `useMexidaAoEntrar`): é memória da aba e guarda só a `chaveEnvio`. Não vai ao servidor, não vira indicador e não mede o professor (itens 8 e 9 da regra 70). Os dois casos novos provam o mexido e o não mexido; li os testes, não os rodei.
- **Altura reservada do "Voltar ao pedido"** (`Home.tsx`): só layout. Não induz uso nem dificulta sair: "Sair" e "Nova conversa" continuam à vista, e o link some quando não há a que voltar.
- **Adaptação e Rubrica:** continuam sem receber o texto da caixa, o que preserva a D35.
- **D55 nas fotos:** nenhuma nota, conceito, devolutiva ou sugestão de nota. A frase da recusa cita rubrica de enunciado próprio, que é critério antes da aplicação e é permitido.
- **Frase do pedido anterior** (fotos `mesa17r2--7-*` e `vazia--mesa17r2--7-*`): diz o que houve e que o texto novo dela continua na caixa.
- **Minha recomendação da 1ª rodada** (a frase a 360 px na conversa com id): aceito a recusa. O `frontend-reviewer` mediu na janela real, e a foto `mesa17r2--8-…--celular.png` é captura de página inteira.

**Bloqueantes:** nenhum

**Recomendações:**
- Priorizar o item já aberto no `TODO.md` sobre a proposta que nasce de "sobre isso". Em `apps/web/src/areas/professor/assistente/Conversa.tsx`, `descricaoDeSoConversar` diz "o texto colado continua sem ser lido", mas nesse caso o "Só conversar" vai ao modelo. É anterior à tarefa e não bloqueia, mas é uma frase imprecisa sobre o que a IA lê.

## frontend-reviewer · 2ª rodada · APROVADO · 2026-12-25 02:44:07 · `tasks/prd-chat-e-ferramentas-professor/17_task.md`

VEREDITO: APROVADO
Tela vista: sim (30 fotos lidas, cheia e vazia: 8 estados na cheia e 7 na vazia, no computador e no celular)
Estados: ok. Com dado e vazio foram vistos nas fotos. Carregando e erro, conferidos pelo código, não mudaram neste diff. A recusa por tamanho e a do pedido anterior aparecem com a frase inteira e dizem o que fazer.
Acessibilidade: ok. O foco continua visível na caixa (fotos 1, 3, 4, 6, 7 e 8), e o diff não muda rótulo, ordem de teclado nem contraste.
Chromebook fraco: sem pedido de rede novo, lista ou imagem. O diff acrescenta um estado local em `Conversa.tsx` e uma classe em `Home.tsx`. Não medi com throttling. Nenhuma das telas rola a 1366 × 768.
Celular: ok. Não há rolagem horizontal a 360 px (medi 0 na conversa), e "Voltar ao pedido" continua com 44 px.
Ação oficial protegida: sim (o diff não toca ação oficial)
Bloqueantes: nenhum
Recomendações: nenhuma nova. As da 1ª rodada estão no `TODO.md` ou recusadas com motivo na `17_task.md`.

O que conferi no diff:
- **Foto 8 no celular:** a frase da recusa não aparece nela, mas é efeito da captura de página inteira. Na janela real de 360 × 800, ao voltar e na segunda volta, a frase ocupa de 178 a 370 px e a barra presa começa em 402 px. Na hora da recusa a barra cobre 8 px do pé do bloco, como na 1ª rodada.
- **Linha do "Voltar ao pedido" (`Home.tsx`):** a altura reservada é a mesma do link, 44 px no celular e 36 px do `md` para cima. Nas fotos 2 e 5 a caixa fica na mesma posição com e sem o link.
- **`useMexidaAoEntrar` (`Conversa.tsx`):** pelo código, a marca é relida quando a conversa nasce sem remontar a tela. Esse caso não está nas fotos, e há teste novo para ele, que li no diff e não rodei.
- **Foto 4 da escola vazia:** o ponto no meio do texto é do roteiro de foto, como você avisou.

Não editei nada na árvore. A sonda desta rodada e as três capturas estão em `/tmp/claude-1000/s/502733320128/scratchpad/frontend-reviewer-r2/`.

## test-engineer · 2ª rodada · APROVADO · 2026-12-25 02:44:07 · `tasks/prd-chat-e-ferramentas-professor/17_task.md`

VEREDITO: APROVADO

**Cenários exigidos (2ª rodada, só o diff desde a 1ª e o que ele afeta):**
- A conversa que nasce sem remontar a tela relê a marca da própria conversa: com a recusa mexida, não traz texto nem frase; com a não mexida, traz os dois.
- O recusado usado num cartão não volta, em Atividade e em Plano de aula, pelo menu com o enviar e pelo atalho do Início.
- A linha do "Voltar ao pedido" guarda a altura quando há pedido, continua guardando depois da primeira tecla, e não guarda quando não há pedido.
- Os cenários da 1ª rodada continuam cobertos: duas voltas sem mexer, uma letra a mais, passar de 600 e encurtar, 422 com ela no Início, apagar, troca de escola, e a linha com pedido ou cartão em outra conversa.
- Permissão: a tarefa não cria caminho novo.
- Isolamento: a parte que toca escola é a memória da aba, provada por `a mesma conta que troca de escola depois da recusa…`, que agora grava a marca antes da troca.

**Cobertos:** todos.
- **Execução:** rodei `Conversa.test.tsx` e `Home.test.tsx`: 174 de 174 passaram. Não há `.skip`, `.only` nem `.todo` nos dois arquivos. Não rodei o e2e `professor-conversa-pedido-longo.spec.ts`; por busca, ele não cita o nome antigo da marca nem a frase do pedido anterior.
- **Tabela de testes:** as duas linhas novas e a de "Usado num cartão" têm caso com o nome citado e asserção sobre o resultado (valor da caixa, texto da frase, endereço, região do cartão).
- **Mutações novas (conferidas por leitura contra o diff):**
  - Sem a releitura por `chave` em `useMexidaAoEntrar`, a marca fica a de `/conversa`, a recusa de A volta a contar, e o teste cai na asserção da frase. É o motivo certo.
  - Gravar a marca quando o texto volta derruba `… e de novo enquanto ela não mexe`.
  - Tirar a reserva de altura, ou deixá-la sempre ligada, derruba um teste em cada sentido.
  - Os blocos com o nome trocado (`mexidaAoEntrar`, `usado num cartão de Atividade…`) batem com o código e com o título atual do caso.
- **IA e simulação:** nenhum provedor de IA é chamado. A rede falsa simula só a resposta da API, não a regra testada.
- **Concorrência:** o diff não cria operação nova. A corrida entre o 422 e o texto novo é testada com a resposta presa e liberada no meio da digitação.

**Bloqueantes:** nenhum.

**Recomendações:**
- `apps/web/src/areas/professor/assistente/Conversa.test.tsx:2409`: o teste da altura olha só a classe `min-h-11`. O `md:min-h-9`, do computador, não tem asserção, e que a caixa não muda de lugar só se vê na janela real. Quando o e2e do pedido longo for mexido, vale comparar ali a posição da caixa antes e depois da primeira tecla, a 360 e a 1366 px.
