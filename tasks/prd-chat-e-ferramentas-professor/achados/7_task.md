# Achados das revisões — `tasks/prd-chat-e-ferramentas-professor/7_task.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## tenancy-guardian · 1ª rodada · APROVADO · 2026-12-23 12:40:30 · `tasks/prd-chat-e-ferramentas-professor/7_task.md`

VEREDITO: APROVADO

**Tabelas verificadas:** nenhuma tabela, coluna ou migration nova. As que o fluxo toca (`thread_agente`, `mensagem_agente`, `execucao_agente`) não mudaram de estrutura.

**Queries verificadas:** nenhuma query nova ou alterada no diff. Reli só as que o caminho alterado usa.
- **`ConversaRepository`** (`propria`, `anteriores`, `perguntaDaChave`, `create`, `saveDoUsuario`, `saveDoAgente`): escola e dono vêm da sessão, com ano letivo nas gravações.
- **Turnos anteriores:** o corte em 600 caracteres (`proposta.command.ts:18`) age só sobre o que `anteriores` já devolveu com escopo.
- **`POST /v1/assistente/mensagens`:** o contrato continua `strictObject`, então `escolaId` no corpo é recusado. O diff só tira o `.max` e normaliza o texto em NFC.
- **Recusa por tamanho** (`assistente.service.ts:167`): vem antes de qualquer busca de conversa ou turma. O 422 é igual para id próprio, alheio ou inexistente, e não revela existência.
- **Contador novo:** o rótulo vem de `requireEscolaId()`, só com a escola, sem professor nem texto. O painel do Grafana soma por `escola_id` e não chega a dado individual.
- **Memória da aba no web:** o pedido recusado fica em `createTabStore`, que esvazia na troca de sessão. Um 422 atrasado é ignorado (`recusarEnvio`).
- **`@Unscoped()`:** nenhum uso novo. **Id:** segue UUID.

**Teste de isolamento:** presente e efetivo. Conferi por leitura, sem rodar a suíte.
- Não há módulo nem repository novo. Os casos que já existem em `assistente.int.test.ts` (linhas 308 a 365 e 875 a 897) cobrem o envio e a leitura. O contexto cruzado (escola B com o usuário da dona) quebra se a cláusula de escola sair.
- O caso novo do contador exige os atributos exatos `{ escola_id }` e falha sem o rótulo.
- O caso "antes também da turma e da conversa" falha se a recusa passar para depois das buscas.
- O e2e novo troca de escola e de professora na mesma aba e confere a caixa limpa.

**Bloqueantes:** nenhum

**Recomendações:**
- `apps/api/src/assistente/assistente.int.test.ts`, caso "antes também da turma e da conversa": hoje usa só `randomUUID()`. Acrescentar a turma e a conversa reais de outra escola provaria que a resposta é a mesma quando o registro existe.

## conformidade-reviewer · 1ª rodada · APROVADO · 2026-12-23 12:40:54 · `tasks/prd-chat-e-ferramentas-professor/7_task.md`

```
VEREDITO: APROVADO
Caminhos de escrita em Nota: nenhum. A tabela `nota` não existe no schema, e um teste garante isso
  (mvp-tables.int.test.ts:1260). O diff não toca correção nem lote. — todos com autor humano? sim (nada escreve)
Decisão autônoma sobre aluno: ausente
Aprovação registrada: ok (o fluxo não mudou; a recusa por tamanho não produz saída de IA)
Supervisão do tutor: ok (a caixa do Tutor segue sem contador nem frase, com o limite dela, provado em PromptInput.test.tsx)
Autonomia declarada e visível: sim (o diff não a altera)
Bloqueantes: nenhum
Recomendações: duas, abaixo
```

**O que conferi**

- **D55 no turno cortado em 600.** Era o ponto de maior risco. `d55.ts:271` também usa 600 como limite do pedido de rubrica, então um turno antigo cortado passa a "caber" nele.
  - Rodei uma sonda com três casos: pedido de correção no fim do texto, rubrica pedida antes do texto e acento decomposto.
  - Nos três, o turno do professor segue como texto colado e não vai ao modelo. A conferência da saída continua armada, e "e aí, ficou bom?" continua recusado.
- **Recusa antes de tudo.** `assistente.service.ts:167` recusa antes do limite por usuário, da execução, da gravação e do modelo. A redação colada de 900 caracteres deixa de chegar ao provedor pelo chat.
- **D45 e D64.** O contador e o painel levam só `escola_id`, sem professor, sem texto e sem alerta.
- **Fotos.** O selo "IA" e "Nada chega à turma sem você aprovar" continuam nas telas de computador. Nenhuma foto sugere nota ou conceito, e "Sair" não ficou mais longe.
- **Testes que rodei.** Passaram 558 testes de unidade e os 8 de integração de "a mensagem longa". Não rodei o e2e.

**Recomendações**

1. **O atalho do Início contorna a recusa (já existia antes desta tarefa).**
   - **Caminho:** com mais de 600 caracteres na caixa, os atalhos "Atividade" e "Plano de aula" continuam ligados (`CaixaDoAssistente.tsx`, em `AtalhosDeFerramenta`; foto `.processo/ordens/fotos-7/inicio-601--computador.png`). `iniciaisDoPedido` (`ferramentas.ts:296`) põe os primeiros 300 caracteres como tema.
   - **Risco:** uma redação colada pode virar tema de uma tarefa que declara `levaTextoDeAluno: false` (`gerar-atividade-objetiva.ts:352`, `gerar-plano-de-aula.ts:100`). A frase nova, "use o formulário da ferramenta", torna esse caminho mais provável.
   - **Por que não bloqueia:** o diff não o criou, o professor ainda precisa confirmar em "Gerar" e a saída não julga texto.
   - **Sugestão:** acima do limite, abrir o cartão com o tema em branco, como o PRD §7 já prevê para texto colado, e registrar isso na 9.0.
2. **Falta um teste direto do corte em `d55.test.ts`.** O caso atual usa um texto de 1.500 sem pedido de rubrica. Vale um turno antigo que comece com "monta uma rubrica…" e, cortado em exatos 600, continue fora do modelo. Ele protege a coincidência dos dois limites de 600 quando a 9.0 mexer nas regras.

## revisor-geral · 1ª rodada · REPROVADO · 2026-12-23 12:41:06 · `tasks/prd-chat-e-ferramentas-professor/7_task.md`

VEREDITO: REPROVADO

**Escopo:** respeitado

**Aderência à Tech Spec:** ok. As divergências de NFC, do nome da função e dos 112 px estão na `techspec.md` e no `cenarios.md`. A quarta, o arquivo de e2e, não muda regra.

**Portão local:** carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo)

**Bloqueantes:**

1. **O pedido com acento decomposto aparece duas vezes na conversa.**
   - **Onde:** `apps/web/src/areas/professor/assistente/conversa.ts:43`, causado por `packages/shared/src/assistente/conversa.ts:109`.
   - **O que está errado:** esta tarefa passou a gravar o texto em NFC, mas a tela guarda no ciclo o texto como foi digitado ou colado (`textoDoPedido` só apara as pontas). Quando o texto vem decomposto, `ultima.texto === ciclo.pedido.texto` dá falso, e a tela desenha a mensagem gravada e, abaixo dela, o pedido "no ar". Antes da 7.0 os dois textos eram iguais, então é regressão desta tarefa. Ela contraria o "Nada aparece duas vezes" do próprio comentário da função.
   - **Quando acontece:**
     - Em conversa nova, assim que o `202` dá o endereço e a conversa é lida, durante todo o "Preparando a resposta…".
     - Se a execução falhar, a duplicata fica na tela.
   - **Prova:** rodei `pendenteNaConversa` com o texto que sai do `mensagemAoAssistenteRequestSchema`. "equação" em NFC devolve `{"pensando":true}`. A mesma palavra em NFD devolve `{"pedido":"equação","pensando":true}`, e o mesmo ocorre com `etapa: 'falhou'`. A sonda está em `/tmp/claude-1000/s/571114399509/scratchpad/revisor-geral-r1/sonda.ts`.
   - **Correção exigida:**
     - Fazer a tela comparar na mesma forma em que o servidor grava. Pode ser normalizando o pedido do Assistente para NFC antes de entrar no ciclo, ou normalizando os dois lados da comparação. A pergunta ao Tutor não deve mudar.
     - Acrescentar caso em `Conversa.test.tsx` com pedido decomposto e a conversa lida em NFC, esperando uma única bolha com a execução no ar e com a execução que falhou.
     - Incluir o bloco de mutação correspondente.

**Recomendações:**

- **O texto recusado pode voltar mais de uma vez.** Em `apps/web/src/areas/professor/assistente/CaixaDoAssistente.tsx:70-78`, o "uma vez" vale só enquanto a caixa está montada, porque `devolvida` é estado local e o ciclo que falhou continua na memória da aba. Se ela apaga o texto, sai e volta, ele reaparece. No Início ele reaparece sem a frase que explica. Guardar a marca junto do ciclo resolve; senão, ajustar o comentário.
- **A mesma frase pode aparecer em dois alertas.** Depois de um 422 forçado, se ela passa de 600 na caixa, ficam na tela o `FalhaDoPedido` da conversa e o aviso da caixa, os dois em `role="alert"`.
- **Nome antigo na lista de tarefas.** `tasks/prd-chat-e-ferramentas-professor/tasks.md:104,107` ainda diz `contarCaracteres`; o nome agora é `countCaracteresDoPedido`.

## frontend-reviewer · 1ª rodada · APROVADO · 2026-12-23 12:41:58 · `tasks/prd-chat-e-ferramentas-professor/7_task.md`

VEREDITO: APROVADO

Tela vista: sim (14 fotos: as 10 do pedido e 4 das minhas sondas), cheia e vazia. A escola vazia só foi vista no Início sem texto digitado, onde a caixa é igual à da cheia.

Estados: ok. Carregando e erro não aparecem na vitrine, e li os dois no código. A recusa 422 do servidor mostra a frase em `role="alert"`, devolve o texto à caixa e não oferece "Tentar de novo" com o mesmo pedido. A escola vazia convida e não se desculpa.

Acessibilidade: ok.
- O campo tem rótulo, `aria-invalid` e `aria-describedby` apontando para o contador e a frase.
- A região `polite` só muda em 500, 550 e 600, e a frase entra em `role="alert"`.
- O Enter é recusado acima de 600 e o foco fica na caixa.
- O excesso aparece em texto, não só em cor.
- O campo do Tutor continua com `maxlength`.

Chromebook fraco: ok. A contagem por tecla é linear e não faz chamada de rede. A 1366 × 768, o Início e a conversa não rolam com 550 ou 601 caracteres, nem com 601 feitos de muitas quebras de linha na conversa (medido).

Celular: ok a 360 px.
- Não há rolagem horizontal.
- O "Enviar" continua à mão.
- O e2e novo `e2e/professor-conversa-pedido-longo.spec.ts` confere o alvo de 44 px. Li o spec e não o rodei.
- Nas fotos `conversa-601--celular.png` e `inicio-601--celular.png`, o que aparece cortado é a posição de rolagem. O restante se alcança rolando.

Ação oficial protegida: sim. A tarefa não cria ação oficial, e o aviso de IA continua sob a caixa.

Bloqueantes: nenhum.

Recomendações:
1. **A caixa cobre a conversa em telefone baixo** (`apps/web/src/areas/professor/assistente/Conversa.tsx:347`, `apps/web/src/components/ui/ai/PromptInput.tsx:192`).
   - Acima de 600, a barra presa passa a ter cerca de 535 px.
   - A 360 × 800, as mensagens ainda se alcançam rolando.
   - A 360 × 640, elas não ficam visíveis enquanto o texto está longo, e a caixa passa por cima do cabeçalho. Foto: `/tmp/claude-1000/s/571114399509/scratchpad/frontend-reviewer-r1/conversa-601-640-fim.png`.
   - Apagar o excesso resolve. Para evitar, dá para soltar a barra abaixo de `md` enquanto passa do limite (`max-md:static` no `StickyFooter`) ou baixar o teto do campo no celular.
2. **O texto devolvido pode voltar depois de apagado** (`apps/web/src/areas/professor/assistente/CaixaDoAssistente.tsx`, estado `devolvida`).
   - A marca de "já devolvi" vive no componente.
   - Se a professora apaga o texto, sai de `/conversa` e volta com a falha ainda no ciclo, o pedido recusado reaparece.
   - Guardar a marca na memória da aba resolve. Na prática é raro, porque a tela e o servidor contam com a mesma função.
3. **Ferramenta escolhida no menu com texto longo**: com Atividade ou Plano de aula escolhido na conversa e mais de 600 caracteres, o "Enviar" fica desligado, embora a frase sugira usar o formulário da ferramenta. A professora precisa apagar o texto antes de abrir o cartão. Vale conferir se é o que se quer.

Minha sonda está em `/tmp/claude-1000/s/571114399509/scratchpad/frontend-reviewer-r1/sonda.mjs`. Ela entrou como a professora sintética e criou uma conversa na escola cheia da vitrine. Não editei arquivo do repositório.

## llm-integrator · 1ª rodada · APROVADO · 2026-12-23 12:42:11 · `tasks/prd-chat-e-ferramentas-professor/7_task.md`

VEREDITO: APROVADO

**Perfis usados:** `rapido` (`propor_ferramenta`, sem mudança). A tarefa não adiciona chamada de modelo, e a mensagem longa é recusada antes do limite por usuário, da execução e do modelo.

**Custo estimado por professor/mês:**
- A Tech Spec §8 estima R$ 0,15 a R$ 0,25 para 40 propostas por mês. Não há medida nova com modelo real.
- O pior caso de uma passagem, ao preço-teto (16.500 tokens de entrada e 800 de saída), é R$ 0,039 por chamada, ou R$ 1,58 em 40 chamadas. Antes, com 18.300 de entrada, era R$ 1,72.
- O teto por execução caiu de R$ 0,28 para R$ 0,25.
- O custo por aluno é zero, porque a ferramenta é só do professor.

**Prompt versionado:** sim (`2026-12-14.1`, inalterado)

**Validação de schema:** sim. Entrada e saída são validadas, e o 600 da tarefa é contado igual ao do servidor.

**Aprovação humana no caminho:** não se aplica

**Bloqueantes:** nenhum

**O que conferi**
- Nenhum SDK de provedor entrou, e o caminho de timeout, retry e registro de consumo não mudou.
- Os testes de unidade de `core/ia`, `core/conformidade`, `shared/assistente` e `core/telemetry` passaram (2034). Os de `tools/ia` e das amostras da D55 também (398).
- Não rodei integração nem e2e.
- Nenhuma mensagem ou turno das amostras de avaliação, nem dos lotes retidos da D55, passa de 600, então a medida paga não será recusada pelo esquema novo. Medi só os tamanhos, sem exibir conteúdo.

**Recomendações**

1. `apps/api/src/assistente/proposta.command.ts:18`: o corte em 600 pega também as respostas novas do Assistente, e não só as antigas.
   - A saída pode ter até 8.000 caracteres. No turno seguinte o modelo vê só o começo da própria resposta, sem marca de corte, e um "explica o último ponto" perde o contexto. Antes o corte era em 2.000.
   - A spec pede 600 por turno, por isso não bloqueia. Vale levar à validação e à avaliação da D37.
   - Opções: marcar o corte com "…" dentro dos 600, ou dar um teto maior ao turno do assistente. A segunda exige mudar a spec e recalcular os tetos.

2. `proposta.command.ts:18` e `packages/core/src/conformidade/d55.ts:634`: o corte acontece antes de a regra da D55 ler os turnos.
   - Num turno antigo do professor com mais de 600, um pedido de julgamento no fim deixa de ser visto pela conferência do "só conversar".
   - Não há vazamento: o turno cortado ainda conta como texto colado e não vai ao modelo. Só a recusa fixa pode virar uma resposta do modelo, e apenas em conversa antiga.
   - A 9.0 mexe nessa regra, e convém que ela não dependa do fim de um turno antigo.

3. `proposta.command.ts:57`: uma execução aceita pela versão anterior, com 601 a 2.000 caracteres e ainda pendente no deploy, falha no gateway com `IA_ENTRADA_INVALIDA`. A janela é mínima com deploy fora do horário letivo. No máximo, vale uma linha no runbook.

## infra-guardian · 1ª rodada · REPROVADO · 2026-12-23 12:43:06 · `tasks/prd-chat-e-ferramentas-professor/7_task.md`

```
VEREDITO: REPROVADO
Caminho quente tocado: IA (POST /v1/assistente/mensagens, no processo da API que atende login, prova e sala)
Rate limit: ok (por usuário e por escola; a recusa por tamanho não gasta o teto de IA, como pede o RF7, e segue sob o limite geral de 120 por minuto por usuário)
Fila e prioridade: ok (a recusa vem antes do agendador; a fila `ferramenta` não mudou)
Concorrência: protegida (a recusa não grava nada; o envio aceito segue com a chave e a transação de antes)
Índice e paginação: ok (nenhuma query nova)
Degradação de IA: ok (o gateway não mudou; os tetos caíram para 16.500 tokens e 250.000 micros)
Migration: não se aplica
Métrica e alerta: ok (contador só com `escola_id`, painel 81 sem sobreposição, sem alerta)
Bloqueantes: 1, abaixo
Recomendações: 2, abaixo
```

## Bloqueante

**`packages/shared/src/assistente/conversa.ts:109`: a normalização roda sobre texto sem limite e trava o event loop da API.**

```ts
texto: z.string().trim().normalize('NFC').min(1),
```

**O que está errado.** O contrato perdeu o `.max(2000)` e ganhou o `normalize('NFC')`. A normalização roda no pipe, sobre o corpo inteiro, antes de `#exigirNoTamanho` e do limite de pedidos de IA. O custo é quadrático quando o texto tem marcas combinantes fora de ordem (`'a' + U+0301 × n + U+0323 × n`).

Medi com o `mensagemAoAssistenteRequestSchema` real, em Node 22:

| Corpo | Event loop parado no schema |
|---|---|
| 16 KB | 29 ms |
| 64 KB | 563 ms |
| 99 KB (passa no limite de 100 KB da rota) | 1.280 ms |
| 200 KB | 4.879 ms |

- **Uma conta basta.** Uma conta de professor, dentro dos 120 pedidos por minuto (`LIMITE_REQ_USUARIO_MIN`), gera cerca de 150 s de CPU por minuto. As duas instâncias da API somam 120 s, então elas param para as dez escolas.
- **Sem `Content-Length` é pior.** O limite de 100 KB só confere o cabeçalho, como diz o comentário de `apps/api/src/configure-app.ts`. O corpo em pedaços vai até 1 MB. Com 1 MB, minha sonda do `normalize` não terminou em 100 s.
- **É regressão desta tarefa.** O contrato anterior não normalizava e recusava pelo `length`, em menos de 0,01 ms.
- **Regra violada:** 80, item 3 (uma escola não degrada outra).

**Correção exigida:**
1. Não normalizar texto acima de um teto bruto em unidades UTF-16, conferido por `length` antes do `normalize`. Isso vale no schema e em `countCaracteresDoPedido`, que o serviço chama logo depois.
2. O teto não pode recusar pedido legítimo. Pelo Unicode do Node 22, um ponto NFC vem de no máximo 6 unidades decompostas, então 600 caracteres cabem em 3.600 unidades. Um teto entre 3.600 e 6.000 serve: o pior caso com 4.800 unidades custou 10 ms.
3. O texto acima do teto continua como `MENSAGEM_LONGA_DEMAIS` (422), contado na métrica, e não como `ENTRADA_INVALIDA`.
4. Teste com o texto adversarial perto de 100 KB, provando a recusa sem normalizar. De preferência, verificar que o `normalize` não é chamado, em vez de medir tempo. Manter o caso dos 600 com acento decomposto e acrescentar a mutação que tira o teto.

## Recomendações

- **Execução pendente na hora do deploy** (`apps/api/src/assistente/proposta.command.ts`, `preparar`): a mensagem de 601 a 2.000 caracteres aceita pela API antiga e ainda na fila falha no worker novo com `IA_ENTRADA_INVALIDA`, porque só os turnos anteriores são cortados. A janela é curta e o deploy é fora do horário letivo. Vale registrar no procedimento de deploy que a fila `propor_ferramenta` precisa estar em 0, como o runbook já pede na volta.
- **Corpo sem `Content-Length`** (`apps/api/src/configure-app.ts`): o limite de 100 KB não vale para corpo em pedaços em nenhuma rota. Isso é anterior a esta tarefa e cabe em trabalho próprio.

## O que rodei

- Os 8 arquivos de teste de unidade e de peça afetados passaram (450 testes).
- Não rodei as suítes de integração, de infra nem e2e; essas eu só li.
- As sondas estão em `/tmp/claude-1000/s/571114399509/scratchpad/infra-guardian-r1/schema.mts`, `/tmp/claude-1000/s/571114399509/scratchpad/infra-guardian-r1/nfc.mjs` e `/tmp/claude-1000/s/571114399509/scratchpad/infra-guardian-r1/exp.mjs`. A primeira roda com `node --import /tmp/claude-1000/s/571114399509/scratchpad/infra-guardian-r1/hook.mjs`.

## test-engineer · 1ª rodada · REPROVADO · 2026-12-23 12:43:50 · `tasks/prd-chat-e-ferramentas-professor/7_task.md`

```
VEREDITO: REPROVADO
Cenários exigidos: as 26 linhas da tabela "Testes que provam a regra", mais a consequência na tela da divergência "o pedido é gravado em NFC"
Cobertos: as 26 linhas, cada uma com teste citado pelo nome que existe e prova a regra. Falta a consequência do NFC na tela.
Bloqueantes: 1, abaixo
Recomendações: 6, abaixo
```

## Bloqueante

**1. A gravação em NFC não tem teste do lado da tela, e lá a regra quebra.**

O `revisor-geral` já apontou o defeito nesta rodada. Eu o confirmei lendo o código e cobro aqui o teste que falta.

- **Onde:** `apps/web/src/areas/professor/assistente/conversa.ts:43`. A causa é a tarefa ter passado a normalizar em `packages/shared/src/assistente/conversa.ts:109`.
- **O que está errado:**
  - O servidor agora grava o texto em NFC. A tela guarda no ciclo o texto como foi colado, porque `textoDoPedido` (`prompt-input.ts:11`) só apara as pontas.
  - Com acento decomposto, `ultima.texto === ciclo.pedido.texto` dá falso. O pedido aparece duas vezes: a mensagem gravada e a cópia "no ar". Se a execução falhar, a cópia fica.
  - Antes da 7.0 os dois textos eram iguais, então é regressão desta tarefa.
- **Por que nenhum teste pega:** no web, o único caso com pedido decomposto é o do contador (`PromptInput.test.tsx:197`). Nenhum caso de `Conversa.test.tsx` nem de e2e envia texto decomposto e lê a conversa de volta.
- **Correção exigida:**
  - Comparar na mesma forma em que o servidor grava, sem mudar a pergunta ao Tutor.
  - Criar caso em `Conversa.test.tsx` com o pedido decomposto e a conversa lida em NFC. Ele deve esperar uma única fala com a execução no ar e uma única com a execução que falhou.
  - Incluir o bloco de mutação da cláusula nova.

## O que conferi

- **Mutações contra o diff:** toda cláusula nova tem bloco. O `--faltando` lista só dois `(` de JSX, já explicados no documento. Pela leitura, cada bloco chega à cláusula que cita.
- **Asserções:** são sobre resultado. As ausências de gravação são contadas por escola depois de `fila.ociosa()`, e o "nada sai na rede" é seguido do envio que sai.
- **Desvios:** não há `.skip`, `.only` nem teste comentado. A IA é sempre o adaptador falso ou um modelo de teste.
- **Concorrência:** a recusa não grava nada, então não há corrida no banco. Na tela, o 422 que volta atrasado tem caso próprio.
- **Isolamento e permissão:** não há repository nem rota nova. O rótulo do contador é conferido por escola, e a troca de escola e de pessoa está no e2e.
- **Testes que rodei:** os 436 de unidade dos sete arquivos principais passaram. Os 130 de `assistente.int.test.ts` passaram na última rodada. Não rodei o e2e, só li.

**Falhas na integração que não são da tarefa.** Em duas das cinco rodadas houve vermelho: um caso novo na primeira e quatro na terceira, três deles antigos.
- **Causa provável:** a tabela `job_registro` é única no banco de teste. Quando dois revisores rodam a suíte juntos, o despachante de um publica o job do outro.
- **O que sustenta isso:** a `conformidade-reviewer` rodou os mesmos casos nesta rodada, e o arquivo inteiro passou depois. Não capturei o cruzamento no momento da falha.

## Recomendações

1. **Texto devolvido mais de uma vez.** `CaixaDoAssistente.tsx:70-78`: a marca `devolvida` é local. Se ela apaga o texto, sai e volta, ele reaparece. O caso "o texto volta uma vez só" não desmonta a caixa. Vale guardar a marca junto do ciclo e testar a remontagem, ou corrigir o comentário.
2. **Texto recusado que se perde.** Se ela escreveu outra coisa com o pedido no ar, o recusado não volta à caixa nem fica na conversa. O teste confere só que o novo texto fica. É raro, mas convém decidir e registrar.
3. **Dois alertas iguais.** Depois do 422, passar de 600 na caixa mostra a mesma frase duas vezes em `role="alert"`. O e2e da segunda professora passa por esse estado e confere só o contador.
4. **Mensagem em NFC de ponta a ponta.** A gravação em NFC só é provada no contrato (`assistente.test.ts`). Um caso de integração que envie decomposto e leia a conversa provaria o motivo da divergência.
5. **Isolamento com registro real.** O caso "antes também da turma e da conversa" usa só `randomUUID()`. Usar a turma e a conversa reais de outra escola provaria a mesma resposta quando o registro existe.
6. **Suíte de IA em paralelo.** Vale isolar os jobs por bancada na `fila-de-ia.fixture.ts`, ou não rodar a integração em dois revisores ao mesmo tempo. Fica para a retro.

**Arquivos relevantes:**
- `apps/web/src/areas/professor/assistente/conversa.ts`
- `apps/web/src/areas/professor/assistente/Conversa.test.tsx`
- `apps/web/src/areas/professor/assistente/CaixaDoAssistente.tsx`
- `apps/web/src/components/ui/ai/prompt-input.ts`
- `packages/shared/src/assistente/conversa.ts`
- `apps/api/test/fila-de-ia.fixture.ts`

## privacy-guardian · 1ª rodada · APROVADO · 2026-12-23 12:44:53 · `tasks/prd-chat-e-ferramentas-professor/7_task.md`

VEREDITO: APROVADO

**Campos pessoais tocados:** nenhum campo novo. A tarefa mexe no texto da conversa do professor (`mensagem_agente.conteudo`), que pode citar aluno. Ela reduz o que se guarda e o que se envia, porque acima de 600 caracteres nada é gravado.

**Fora da tabela de dados do `docs/lgpd.md`:** nada. A linha 70 já declara "a mensagem acima de 600 caracteres recusada, sem ser gravada (7.0)", com finalidade e retenção.

**Autorização por objeto:** ok.
- A recusa por tamanho vem antes de olhar turma e conversa (`assistente.service.ts:167`). Turma alheia e conversa inexistente recebem o mesmo 422, então a resposta não confirma a existência de nada.
- A escola do contador vem do contexto autenticado.

**Logs:** limpos.
- O 422 leva só código, frase fixa e id da requisição.
- O teste com sentinela varre log, resposta e atributos de métrica. Ele não é vazio, porque exige `http.erro` no log.
- A métrica leva só `escola_id`, nunca o professor.

**Auditoria:** não exigida aqui. Não há leitura por coordenação, exportação, nota, permissão nem aprovação.

**Envio externo:** diminui.
- A mensagem e cada turno anterior vão com no máximo 600 caracteres.
- O turno antigo e longo do professor continua reconhecido como texto colado depois do corte (o limiar é 160) e não vai ao modelo.
- O registro da execução e do consumo não mudou.

**Seed/fixture:** sintético, inclusive nas dez fotos. Elas mostram só a professora sintética, a escola e a turma, sem nome de aluno nem matrícula.

**Aparelho compartilhado:** ok.
- O texto recusado volta à caixa pela memória da aba, que se esvazia ao trocar de sessão.
- Um 422 atrasado não reescreve nada depois da troca (`recusarEnvio` ignora ciclo ausente).
- O e2e tem casos de segunda professora e de troca de escola. Eu os li, mas não os rodei.

**Pergunta de fechamento:** a tarefa não muda a resposta. O pedido recusado não deixa conteúdo guardado nem envio a declarar.

**Bloqueantes:** nenhum.

**Recomendações:** nenhuma sobre o código.

**O que rodei**
- **Unidade:** os 5 arquivos que escolhi passaram, 356 testes.
- **Integração:** rodei só os 8 casos da mensagem longa, em 20 rodadas, e 7 delas falharam. As falhas foram em "a mensagem de 1.500 gravada antes do limite…" e "o turno longo do Assistente…".
- **Causa provável das falhas:** duas execuções da mesma suíte ao mesmo tempo neste checkout. O banco de teste é um só, e uma bancada pode rodar o job da outra contra o modelo dela.
    - Nas 8 rodadas em que fotografei os processos, as 2 falhas tinham outra execução da suíte em curso do começo ao fim.
    - As 5 rodadas sem outra execução passaram.
- **Efeito nos outros revisores:** minhas rodadas podem ter causado falhas iguais nas deles. Falha desses dois casos nesta rodada deve ser repetida com a suíte sozinha antes de contar como defeito.

## infra-guardian · 2ª rodada · APROVADO · 2026-12-23 13:29:55 · `tasks/prd-chat-e-ferramentas-professor/7_task.md`

```
VEREDITO: APROVADO
Caminho quente tocado: IA (POST /v1/assistente/mensagens, no processo da API)
Rate limit: ok (por usuário e por escola; a recusa por tamanho segue sob o limite geral por usuário)
Fila e prioridade: ok (recusa antes do agendador; nada mudou na fila)
Concorrência: protegida (a recusa não grava nada; o envio aceito segue com a chave e a transação de antes)
Índice e paginação: ok (nenhuma query nova)
Degradação de IA: ok (o gateway não mudou nesta rodada)
Migration: não se aplica
Métrica e alerta: ok (contador só com escola_id; sem alerta novo)
Bloqueantes: nenhum
Recomendações: 2, abaixo
```

## Correções exigidas na 1ª rodada

1. **Teto antes do `normalize`: feito.** `normalizeTextoDoPedido` confere `length` contra 4.800 unidades. O schema e `countCaracteresDoPedido` usam essa função. Medi com o schema real, em Node 22 e com texto adversarial:

   | Texto (unidades UTF-16) | Schema | Contagem |
   |---|---|---|
   | 4.799 (pior caso abaixo do teto) | 11,1 ms | 0,1 ms |
   | 48.001 (96 KB) | 0,1 ms | 2,0 ms |
   | 500.001 (1 MB) | 0,6 ms | 40,6 ms |

   Sem o teto, só o `normalize` do texto de 96 KB levou 1.370 ms nesta máquina.
2. **Pedido legítimo continua passando: feito.** O pior ponto NFC vem de 6 unidades, então 600 caracteres cabem em 3.600. Acima do teto, a contagem é sempre de pelo menos 2.401 pontos de código, então nada longo escapa da recusa.
3. **`MENSAGEM_LONGA_DEMAIS` contada na métrica: feito.** O teste de integração confere o 422, o corpo só com o código e o contador em 1.
4. **Teste adversarial e mutações: feito.** Há caso de unidade e de integração que espiam o `normalize`, o caso dos 600 com acento decomposto e as mutações do teto. Não rodei as mutações, só as li.

O resto do diff não abre risco de carga. A tela compara o pedido na mesma forma, com o mesmo teto. `cortarEmCaracteres` só recebe texto já gravado e com limite.

## Recomendações (já feitas na 1ª rodada, sem registro no documento da tarefa)

- **Execução pendente no deploy** (`apps/api/src/assistente/proposta.command.ts`): uma mensagem de 601 a 2.000 caracteres aceita pela versão anterior e ainda na fila falha no worker novo com `IA_ENTRADA_INVALIDA`. Vale uma linha no procedimento de deploy pedindo a fila `propor_ferramenta` em 0.
- **Corpo sem `Content-Length`** (`apps/api/src/configure-app.ts`): o limite de 100 KB não vale para corpo em pedaços, em nenhuma rota. É anterior a esta tarefa e cabe em trabalho próprio.

## O que rodei

- **Unidade:** `assistente.test.ts` de `packages/shared`, 46 testes, todos passaram.
- **Integração:** 5 casos de `assistente.int.test.ts` escolhidos por filtro de nome (tamanho e acento), todos passaram. Não rodei o arquivo inteiro.
- **Não rodei:** e2e, infra e o teste novo de `Conversa.test.tsx`, que só li.
- **Sondas:** `/tmp/claude-1000/s/571114399509/scratchpad/infra-guardian-r2/s.mts` e `/tmp/claude-1000/s/571114399509/scratchpad/infra-guardian-r2/m.mjs`.

## revisor-geral · 2ª rodada · APROVADO · 2026-12-23 13:30:02 · `tasks/prd-chat-e-ferramentas-professor/7_task.md`

VEREDITO: APROVADO

**Escopo:** respeitado

**Aderência à Tech Spec:** ok. As mudanças desta rodada (teto bruto de 4.800 unidades e comparação do pedido na mesma forma em que é gravado) estão na `techspec.md` §5, item 1, no `cenarios.md` §7 e no `7_task.md`.

**Portão local:** carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo)

**Correções exigidas na 1ª rodada:** as três foram feitas. Conferi por leitura, sem rodar os testes de novo.
- **Comparação na mesma forma:** `apps/web/src/areas/professor/assistente/conversa.ts:43` compara com `normalizeTextoDoPedido`, a mesma função que o contrato usa ao gravar. A pergunta ao Tutor não mudou (`apps/web/src/areas/aluno/tutor.ts:153`).
- **Casos de teste:** `Conversa.test.tsx`, "o pedido com o acento escrito à parte", cobre a execução no ar e a que falhou. A espera só termina com uma única bolha na forma gravada. Por isso o caso não passa antes de a conversa ser lida, nem com o pedido duplicado.
- **Mutação:** o bloco está no `7_task.md`. Com a comparação antiga, o caso quebra.

**Bloqueantes:** nenhum

**Recomendações:**
- **Recomendações da 1ª rodada fora do documento.** `tasks/prd-chat-e-ferramentas-professor/7_task.md`, em "Recomendações sem aplicar", diz "nenhuma". A ordem `.processo/ordens/7_task-r1.md` traz 12 linhas em "Sem aplicar", várias com destino `TODO.md` ou 9.0, e o `TODO.md` não foi alterado nesta árvore. É preciso copiar a tabela e levar as linhas ao `TODO.md` antes do commit, senão elas se perdem.
- **Subtarefas desmarcadas.** As subtarefas 7.1 a 7.7 seguem com `[ ]` no `7_task.md` e no `tasks.md`, embora estejam implementadas. Marcar no fechamento.
- **Arquivos previstos desatualizados.** A tabela do `7_task.md` ainda lista `e2e/professor-conversa.spec.ts` e `Conversa.tsx`, que não mudaram. Faltam nela `conversa.ts`, `prompt-input.ts`, `task.ts` e `e2e/professor-conversa-pedido-longo.spec.ts`.

## test-engineer · 2ª rodada · APROVADO · 2026-12-23 13:30:04 · `tasks/prd-chat-e-ferramentas-professor/7_task.md`

VEREDITO: APROVADO

**Correção exigida na 1ª rodada, conferida:**
- **Comparação na forma gravada:** feita em `apps/web/src/areas/professor/assistente/conversa.ts:43`, com `normalizeTextoDoPedido`. É a mesma função que o contrato aplica antes de gravar. A pergunta ao Tutor não mudou.
- **Casos na tela:** `Conversa.test.tsx:1925-1945`, um com a execução no ar e outro com a que falhou. O pedido vai decomposto e a conversa volta em NFC. A asserção exige a lista exata de falas, `[GRAVADO]`. Sem a cláusula, a lista teria duas falas e o teste falharia.
- **Bloco de mutação:** presente, com o código antigo como mutação e o caso certo citado.

**Cenários exigidos nesta rodada (diff e o que ele afeta):**
- pedido decomposto uma vez só na tela, nos dois estados
- gravação em NFC de ponta a ponta
- teto bruto de 4.800 unidades, no limite e logo acima
- texto adversarial perto de 100 KB
- recusa por tamanho antes da turma e da conversa de outra escola

**Cobertos:** todos.
- **Tabela da tarefa:** as três linhas novas têm teste citado pelo nome.
- **Mutações:** cada cláusula nova do diff tem bloco (sem o teto, `>=` no lugar de `>`, teto de 6.000 e de 3.000, contrato sem NFC, comparação antiga).
- **Texto adversarial:** o teste confere que `normalize` não recebe texto longo, sem depender de tempo de máquina. O `spyOn` só observa, não esconde a regra.
- **Isolamento:** o caso agora usa turma e conversa reais de outra escola, além de ids inexistentes.
- **Proibidos:** nenhum `.skip`, teste comentado ou provedor pago no diff.
- **Concorrência:** o diff não cria operação nova que exija teste em paralelo, porque a recusa não grava nada.

**O que rodei:**
- Unidade (`Conversa.test.tsx`, `assistente.test.ts`, `PromptInput.test.tsx`): 163 passaram.
- Integração ("a mensagem longa"): 10 passaram.
- Não rodei os e2e nem repeti as mutações.
- Das fotos, abri só `conversa-601--computador.png` e `inicio-601--celular.png`. Nas duas aparecem o contador, a frase e o "Enviar" desabilitado.

Bloqueantes: nenhum

Recomendações:
- **Caixa montada de novo:** o comentário em `CaixaDoAssistente.tsx:70-72` agora diz que ela recebe o texto recusado outra vez, e nenhum caso de `Conversa.test.tsx` prova isso. Vale um caso que receba a recusa, saia da conversa e volte.
- **Status no caso de outra escola:** `assistente.int.test.ts:1797-1805` confere só o corpo. Falta o `status` 422, como nos casos vizinhos.

Arquivos relevantes:
- apps/web/src/areas/professor/assistente/conversa.ts
- apps/web/src/areas/professor/assistente/Conversa.test.tsx
- apps/web/src/areas/professor/assistente/CaixaDoAssistente.tsx
- apps/api/src/assistente/assistente.int.test.ts
- packages/shared/src/assistente/conversa.ts
- packages/shared/src/assistente/assistente.test.ts
- tasks/prd-chat-e-ferramentas-professor/7_task.md

## privacy-guardian · 2ª rodada · APROVADO · 2026-12-23 13:30:29 · `tasks/prd-chat-e-ferramentas-professor/7_task.md`

VEREDITO: APROVADO

A 1ª rodada não deixou correção exigida. Auditei o diff desde ela e o que ele afeta.

**Campos pessoais tocados:** nenhum campo novo. O texto da conversa do professor (`mensagem_agente.conteudo`), que pode citar aluno, agora só é passado para NFC até 4.800 unidades. Acima disso segue como veio e é recusado com 422, sem ser gravado.

**Fora da tabela de dados do `docs/lgpd.md`:** nada. A linha 70 já cobre a conversa e a recusa acima de 600 caracteres.

**Autorização por objeto:** ok. O teste novo usa turma e conversa reais de outra escola, e a resposta é o mesmo 422 dado para ids que não existem. A recusa vem antes de qualquer busca.

**Logs:** limpos. O diff não cria log, e o caso com sentinela segue passando. O contador e o painel levam só `escola_id`.

**Auditoria:** não exigida aqui. Não há leitura por coordenação, exportação, nota, permissão nem aprovação de saída de IA.

**Envio externo:** nenhum novo. A mensagem e cada turno anterior seguem limitados a 600 caracteres, e o registro da execução não mudou.

**Seed/fixture:** sintético, nos testes e nas dez fotos. As fotos mostram só a professora, a escola e a turma sintéticas, sem nome de aluno nem matrícula.

**Aparelho compartilhado:** ok. O comentário corrigido em `CaixaDoAssistente.tsx` confere com o código: a caixa montada de novo, vazia, recebe outra vez o texto recusado. Ele fica só na memória da aba, que se esvazia a cada troca de sessão (`tab-store.ts`).

**Pergunta de fechamento:** a tarefa não muda a resposta. O pedido recusado não deixa conteúdo guardado nem envio a declarar.

**Bloqueantes:** nenhum

**Recomendações:**
- **A troca de nome da eliminação não normaliza o nome.** `padraoDoNome` (`packages/core/src/titular/troca-de-nome.ts:99`) usa o nome como está no cadastro, e não achei normalização para NFC na importação.
  - **Efeito desta tarefa:** a conversa nova fica em NFC, o que melhora o caso comum, de cadastro também em NFC. Se o nome foi cadastrado com o acento à parte, a troca não o acha na conversa.
  - **Por que não bloqueia:** a falha já existia para texto digitado normalmente, e esta tarefa não toca esse arquivo.
  - **Sugestão:** em tarefa própria, procurar o nome nas formas NFC e NFD, com um caso de teste para cada uma.

**O que rodei:**
- **Integração:** os 10 casos selecionados pelo filtro "a mensagem longa" passaram.
- **Unidade:** os 46 testes de `assistente.test.ts` e 53 de `Conversa.test.tsx` (filtro "pedido") passaram.
- **Sonda:** uma comparação simples de texto confirmou que as formas NFC e NFD do mesmo nome não casam. Não rodei a eliminação em si.
- **Não rodei:** o e2e, que só li.

## llm-integrator · 2ª rodada · APROVADO · 2026-12-23 13:30:35 · `tasks/prd-chat-e-ferramentas-professor/7_task.md`

VEREDITO: APROVADO

**Perfis usados:** `rapido` (`propor_ferramenta`). O diff não muda perfil, prompt, esquema de saída, tetos nem adaptador, e não adiciona chamada de modelo.

**Custo estimado por professor/mês:** igual ao da 1ª rodada, sem medida nova com modelo real.
- A Tech Spec §8 estima R$ 0,15 a R$ 0,25 para 40 propostas por mês.
- No pior caso, ao preço-teto, são R$ 0,039 por chamada, ou R$ 1,58 em 40 chamadas.
- O teto por execução é de R$ 0,25.
- O custo por aluno é zero, porque a ferramenta é só do professor.

**Prompt versionado:** sim (inalterado)

**Validação de schema:** sim. A tarefa de IA segue contando os 600 como o servidor, por `countCaracteresDoPedido`.

**Aprovação humana no caminho:** não se aplica

**Bloqueantes:** nenhum

**O que conferi no diff**
- **O teto de 4.800 unidades não recusa pedido legítimo.** Em todo o Unicode do Node, um ponto em NFC vem de no máximo 6 unidades decompostas, então 600 pontos cabem em 3.600.
- **Nada fora de NFC é gravado nem chega ao modelo.** Acima de 4.800 unidades, o texto é sempre recusado. Abaixo disso, é normalizado e tem no máximo 1.200 unidades quando aceito, dentro do pior valor declarado ao teto de tokens.
- **O custo de normalizar está limitado.** O pior texto adversarial de 4.799 unidades custou 11 ms.
- **O código em `apps` e `packages` é o da árvore do diff (`1dce4cc`).**
- **Testes:** os de unidade de `shared/assistente`, `teto-de-entrada`, `limite-da-execucao`, `numeros` e `consumo` passaram (323). Não rodei integração, e2e nem as mutações.

**Recomendações**
1. As três da 1ª rodada continuam no código. Estão em `tasks/prd-chat-e-ferramentas-professor/achados/7_task.md`:
   - o turno longo do Assistente é cortado em 600 sem marca de corte;
   - a regra da D55 lê o turno já cortado;
   - uma execução pendente no deploy, com 601 a 2.000 caracteres, falha no gateway.
2. A seção "Recomendações sem aplicar" de `tasks/prd-chat-e-ferramentas-professor/7_task.md` ainda diz "nenhuma". Antes do commit, a Mesa precisa dar destino a essas três.

## conformidade-reviewer · 2ª rodada · APROVADO · 2026-12-23 13:30:35 · `tasks/prd-chat-e-ferramentas-professor/7_task.md`

```
VEREDITO: APROVADO
Caminhos de escrita em Nota: nenhum no diff — todos com autor humano? sim (nada escreve)
Decisão autônoma sobre aluno: ausente
Aprovação registrada: ok (o fluxo não mudou; a recusa por tamanho não produz saída de IA)
Supervisão do tutor: ok (o diff da rodada não toca o Tutor; a caixa dele segue com o próprio limite, sem contador nem frase)
Autonomia declarada e visível: sim (o diff não a altera)
Bloqueantes: nenhum
Recomendações: duas, repetidas da 1ª rodada, abaixo
```

**O que mudou desde a 1ª rodada e o que conferi**

- **Teto bruto de 4.800 unidades antes da normalização** (`packages/shared/src/assistente/conversa.ts`, `normalizeTextoDoPedido`). Não abre caminho até o modelo: mais de 4.800 unidades UTF-16 são pelo menos 2.401 caracteres. A recusa em `assistente.service.ts` continua antes do limite por usuário, da execução, da gravação e do provedor.
- **D55.** As regras de `propor-ferramenta.ts` não mudaram nesta rodada. O pedido de julgamento segue recusado sem modelo, o texto colado de turno anterior segue fora do envio e a conferência da saída continua armada.
- **Pedido no ar comparado em NFC** (`apps/web/src/areas/professor/assistente/conversa.ts`). Só evita a fala duplicada. Não muda autoria, selo de IA nem aprovação.
- **D45 e D64.** O contador e o painel do Grafana levam só `escola_id`, sem professor, sem texto e sem alerta.
- **Fotos.** Vi as 10.
  - O selo "IA" aparece nas telas de início e na conversa do computador. Na foto da conversa no celular, a resposta ficou fora do recorte.
  - "Nada chega à turma sem você aprovar" aparece em todas as de computador e nas de celular sem texto digitado. Com 550 ou 601 caracteres no celular, o rodapé fica fora do recorte.
  - Nenhuma foto sugere nota ou conceito, e "Sair" continua à vista.
- **Testes que rodei.** Passaram 493 de unidade (contrato, D55, tetos, guarda da discursiva, conversa e caixa) e 11 de integração do Assistente, filtrados pela mensagem longa. Não rodei o e2e.

**Recomendações (nenhuma bloqueia; seguem sem aplicar, embora a tarefa registre "nenhuma" em "Recomendações sem aplicar")**

1. **O atalho do Início contorna a recusa; isso já existia antes desta tarefa.**
   - Com mais de 600 caracteres, "Atividade" e "Plano de aula" continuam ligados (`CaixaDoAssistente.tsx`; foto `.processo/ordens/fotos-7/inicio-601--computador.png`). O começo do texto vira o tema do cartão.
   - Uma redação colada pode chegar assim a uma tarefa que declara `levaTextoDeAluno: false`.
   - Sugestão: acima do limite, abrir o cartão com o tema em branco, e registrar isso na 9.0.
2. **Falta um caso em `packages/core/src/conformidade/d55.test.ts` para o turno cortado em exatos 600 caracteres que começa com pedido de rubrica.** O limite do pedido e o `CARACTERES_DE_UM_PEDIDO_DE_RUBRICA` (`d55.ts`) são ambos 600. O caso protege essa coincidência quando as regras mudarem.

## frontend-reviewer · 2ª rodada · APROVADO · 2026-12-23 13:31:07 · `tasks/prd-chat-e-ferramentas-professor/7_task.md`

VEREDITO: APROVADO
Tela vista: sim (10 fotos lidas, cheia e vazia; a escola vazia só no Início)

Estados: ok. O diff não mexe em carregando, vazio, erro nem com dado. Na escola vazia, o Início convida com a caixa e os atalhos.

Acessibilidade: ok. O campo mantém o rótulo, o contador, o `role="alert"` e o foco. A marcação não mudou desde a rodada anterior.

Chromebook fraco: ok. O texto acima de 4.800 unidades não é mais normalizado a cada tecla. A 1366 × 768 o Início com 601 caracteres não rola, e nenhuma tela está na lista `Rolam`.

Celular: ok, com a ressalva já conhecida da recomendação 1. Nas fotos a 360 px não há rolagem lateral nem texto cortado fora da rolagem do próprio campo. O "Enviar" e o seletor de turma estão visíveis.

Ação oficial protegida: sim. Nada oficial passa por esta caixa, e acima de 600 caracteres o "Enviar" fica desligado.

Correções da rodada 1 que tocam a tela:
- **Pedido com acento duplicado (item 2):** foi feito. `apps/web/src/areas/professor/assistente/conversa.ts:43` compara na mesma forma em que o servidor grava. A pergunta ao Tutor não mudou, e há casos para a execução no ar e para a que falhou.
- **Comentário sobre o texto devolvido (item 5):** foi ajustado em `CaixaDoAssistente.tsx` e descreve o que o código faz.
- **Testes:** rodei `Conversa.test.tsx` e `assistente.test.ts`, e os 147 passaram. Não rodei o e2e.

Bloqueantes: nenhum.

Recomendações:
1. **Conversa a 360 px acima de 600 caracteres (já apontada na rodada 1):** em `.processo/ordens/fotos-7/conversa-601--celular.png`, a barra presa toma quase a tela. As mensagens e o "O Assistente é uma IA e pode errar" ficam fora da vista, e a borda de baixo da caixa encosta na navegação. O layout não mudou neste diff. A ordem de correção mandou o item para o `TODO.md`, mas uma busca por termos dele não o achou lá. Vale conferir que foi registrado antes de fechar a tarefa, junto com os outros itens de "Sem aplicar".
2. **Número sem separador de milhar:** em `apps/web/src/components/ui/ai/PromptInput.tsx:212`, uma colagem grande aparece como "48001 de 600 caracteres". `contagem.caracteres.toLocaleString('pt-BR')` segue o formato local.
