# Achados das revisões — `tasks/prd-agentes/11_task.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## conformidade-reviewer · 1ª rodada · APROVADO · 2026-12-17 18:58:09 · `tasks/prd-agentes/11_task.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum nesta tarefa. O diff mexe só em texto de falha no front, em testes, em e2e e em documentos. Nenhum repository, job, seed, importação ou webhook foi alterado. Todos com autor humano? sim, e a tarefa não abre caminho novo.

Decisão autônoma sobre aluno: ausente. O corte por limite no Tutor (`apps/web/src/areas/aluno/tutor.ts:117-118`) só escolhe a mensagem e o botão "Tentar de novo". Não mexe em trajetória, sinal, alerta nem registro sobre o aluno.

Aprovação registrada: ok. Nenhuma saída de IA passou a chegar a alguém sem passar pela aprovação. Nos quatro pontos, o corte é uma falha, e nada é entregue. O "Tentar de novo" do Analista (`apps/web/src/areas/coordenacao/governanca/Analista.tsx:102-105`) apenas faz um pedido novo com chave nova. A exceção da D47 continua só no Tutor.

Supervisão do tutor: ok.
- Repetir a pergunta depois do corte é um pedido novo, que passa pelo servidor. Escopo, política da turma, registro e freio diário (D38) continuam valendo nele.
- O e2e (`e2e/aluno-tutor.spec.ts:404-415`) mostra que a pergunta repetida fica gravada outra vez na conversa: aparece três vezes. Por isso nada some do que o professor vê.
- A foto `.processo/vitrine/aluno--aluno-tutor--computador.png` e a da escola vazia no celular mantêm o aviso "Quem dá a aula acompanha como você usa o Tutor."
- Item 4b (nada induz uso, sair não fica mais difícil): o botão de repetir só age quando o aluno clica. Nada é repetido sozinho, e ele não vem com recompensa nem insistência. O aluno também não recebe o código do erro nem uma frase que o culpe (`tutor.test.ts`, caso novo, linhas 132-148).

Autonomia declarada e visível: sim, sem mudança nesta tarefa. Na foto `.processo/vitrine/coordenacao--coordenacao-analista--computador.png`, o Analista aparece com o selo "IA" e explica em português comum o que faz e o que não faz ("Só avisa a coordenação: nunca contata professor nem família"). Na conversa do professor no celular (`professora--professor-conversa--celular.png`) aparece "O Assistente é uma IA e pode errar · Nada chega à turma sem você aprovar".

Itens 7, 8 e 9: o diff não traz inferência emocional, medição de navegação ou de tempo ocioso, ranking de professor nem métrica de adoção. A conversa do professor continua fora do alcance da coordenação.

D46/D55: não há campo, tela ou prompt de nota em discursiva ou redação.

Bloqueantes: nenhum.

Recomendações:
1. `docs/interface.md:2878` descreve `data-falha-do-resumo="repetivel"`, mas o código grava `data-falha-do-resumo=""` (`apps/web/src/areas/coordenacao/governanca/Analista.tsx:103`). Esse mesmo contêiner também envolve a falha que não é repetível, a `explicada`. Convém alinhar o documento ao código, ou dar ao atributo o valor de `falha.repetivel`. A forma da tela fica com o `frontend-reviewer`. Pela regra 70, não bloqueia.
2. As fotos não mostram o estado de corte, como o próprio prompt avisa. O que a pessoa recebe nesse estado foi conferido pelos testes de unidade e pelos e2e citados (`Ferramenta.test.tsx`, `Conversa.test.tsx`, `Analista.test.tsx`, `tutor.test.ts`, `e2e/professor-conversa.spec.ts`, `e2e/aluno-tutor.spec.ts`), não por imagem. Fica registrado para a validação.

Arquivos relevantes:
- `apps/web/src/areas/aluno/tutor.ts`
- `apps/web/src/areas/coordenacao/governanca/Analista.tsx`
- `apps/web/src/areas/coordenacao/governanca/textos-da-governanca.ts`
- `docs/interface.md`

## frontend-reviewer · 1ª rodada · APROVADO · 2026-12-17 18:58:12 · `tasks/prd-agentes/11_task.md`

VEREDITO: APROVADO
Tela vista: sim (16 fotos lidas, cheia e vazia). São as do aluno no Tutor, as da professora em Ferramentas e Conversa, e as da coordenação no Analista, cada uma em 1366 px e 360 px. Os estados novos só existem no código, como o prompt avisou.
Estados: ok. Carregando, vazio, erro e com dado ficam como estavam. A tarefa só acrescenta o ramo de erro do corte, conferido no código.
- Os vazios das fotos convidam e dizem o próximo passo: "Nenhuma atividade para pedir ajuda agora… Quando houver uma, ela aparece aqui", "Nenhuma conversa ainda… Escreva um pedido" e "Nenhum resumo gerado ainda" com o botão "Gerar resumo".
- A página do Analista não é vazia em branco nem na escola vazia.

Acessibilidade:
- A mensagem do corte do Analista usa `role="alert"` em `Analista.tsx:106`, e o botão "Tentar de novo" é o `Button` de sempre, acessível pelo teclado e com rótulo.
- A ferramenta e a conversa já usam `role="alert"` em `avisos.tsx:95`, e o Tutor usa `data-falha-do-tutor`.
- Não vi contraste novo: o texto do corte do Analista usa `text-pendente` sobre `bg-pendente-cx`, par que já existia no mesmo bloco.

Chromebook fraco: sem impacto. Só entra texto e um botão; não há lista, imagem nem upload novos.

Celular:
- Nas fotos de 360 px não há rolagem horizontal, nem corte, nem texto sobreposto.
- O "Tentar de novo" do Analista é `Button` secundário no tamanho `principal` padrão (44 px), com `min-w-0` e `break-words` no texto.
- A barra inferior sobre o conteúdo nas fotos celulares de Ferramentas e Analista é efeito da captura de página inteira, não defeito. Essas telas não mudaram.
- "Rolam a 1366 × 768: nenhuma", então não há RF de "cabe na tela" violado.

Ação oficial protegida: sim. A tarefa não toca aprovação, nota nem exportação.

Mensagens, conferidas no código e na `docs/interface.md`:
- Ferramenta e conversa mostram "Não deu para terminar este pedido. Tente de novo, com um pedido menor.", sem código.
- O Tutor usa o texto de `IA_INDISPONIVEL` (`tutor.ts:117-118`), com "Tentar de novo" e sem "pedido menor". O aluno não vê erro cru.
- O Analista usa "Não deu para gerar o resumo agora. Tente de novo em instantes." (`textos-da-governanca.ts`), com botão de pedido novo.
- Português correto, sem termo técnico e sem culpa.
- O `QueueAlert` genérico só aparece na falha que passa sozinha, que tem `texto` vazio (`Analista.tsx:99-101`).
- Os testes citados na tarefa cobrem o texto e a chave nova, e os e2e cobrem a rota.

Bloqueantes: nenhum

Recomendações:
1. `docs/interface.md` (bloco novo "O pedido que parou no limite da execução") diz `data-falha-do-resumo="repetivel"`. O código em `Analista.tsx:103` põe `data-falha-do-resumo=""`, e os testes só checam a presença do atributo. Alinhar o texto ao código, ou o código ao texto.
2. No Analista, a falha só aparece em `role="alert"` quando o servidor devolve o erro. Vale checar no e2e que o foco não se perde ao clicar em "Tentar de novo", porque o botão some com a falha. Não bloqueia.

## privacy-guardian · 1ª rodada · APROVADO · 2026-12-17 18:58:16 · `tasks/prd-agentes/11_task.md`

VEREDITO: APROVADO

Campos pessoais tocados: nenhum. A tarefa só muda no frontend o texto que aparece quando uma execução é cortada no limite (`LIMITE_DA_EXECUCAO`), em quatro lugares: o Tutor, o resumo do Analista, a ferramenta e a conversa do professor. Não mexe em migration, schema, DTO de saída, repository nem rota.

Fora da tabela de dados do docs/lgpd.md: nada, porque não entra campo novo.

Autorização por objeto: ok. Nenhuma rota nova ou alterada. Os testes usam `GET /v1/execucoes/:id`, `/v1/analista/gerar` e `/v1/tutor/mensagens`, que já existiam, sem mudar a autorização de nenhuma.

Logs: limpos. Não há `console` nem `logger` em `apps/web/src/areas/aluno/tutor.ts`, `apps/web/src/areas/coordenacao/governanca/Analista.tsx` nem em `apps/web/src/areas/coordenacao/governanca/textos-da-governanca.ts`.

Auditoria: não se aplica. A tarefa não lê dado de aluno pela coordenação ou pela rede, não exporta, não altera nota nem permissão, não aprova saída de IA.

Envio externo: nada novo. No Tutor e no Analista, "Tentar de novo" depois do corte manda um pedido novo, com chave nova, pelo mesmo caminho de antes (`retry` e `comecarEnvio`). Esse caminho já gera uma execução própria para cada envio e passa pela porta de IA de sempre. Na ferramenta e na conversa não há botão, então não sai envio automático.

Erro sem código nem stack: ok. As quatro frases são fixas, sem código, sem dado de pessoa e sem conteúdo. Os testes conferem a ausência de `/[A-Z]{3,}_/` e de `LIMITE_DA_EXECUCAO` na tela inteira (`document.body`, e `main` no e2e), e o Tutor e o Analista também conferem que "pedido menor" não aparece.

Fotos da tela: a vitrine só tem as telas em estado normal. Em `.processo/vitrine/coordenacao--coordenacao-analista--computador.png` a tela é agregada, sem nome de aluno nem de professor, e o nominal só abre pelo botão com finalidade registrada. Em `.processo/vitrine/aluno--aluno-tutor--celular.png` aparecem só atividades sintéticas. O estado de falha não foi fotografado, e o texto dele está provado por teste de tela e por e2e.

Seed/fixture: sintético. As fixtures novas usam ids gerados (`id(801)`, `id(950)`), textos de exemplo ("Reagente limitante", "como acho a massa molar?") e escolas e pessoas chamadas "sintético/sintética".

Pergunta de fechamento: a tarefa não muda o que o sistema guarda sobre o aluno nem para onde isso vai. A resposta continua sendo a do arquivo do titular e das execuções, que já existiam.

Bloqueantes: nenhum.

Recomendações:
- O e2e `e2e/aluno-tutor.spec.ts:621` deixa claro que cada "Tentar de novo" grava a pergunta do aluno outra vez: a mesma pergunta fica três vezes na conversa. Já era assim antes. Mas o corte agora também oferece tentar de novo, e uma pergunta que sempre bate no limite pode ser gravada e mandada ao provedor várias vezes. Vale registrar na retro se a pergunta que falhou deve ser gravada só uma vez. Também vale confirmar que cada repetição aparece no arquivo do titular como envio separado.

## revisor-geral · 1ª rodada · APROVADO · 2026-12-17 18:58:39 · `tasks/prd-agentes/11_task.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok. As quatro divergências (o `Analista.tsx` alterado, nenhum "Tentar de novo" na ferramenta e na conversa, o ramo próprio do Tutor em `falhaDaPergunta`, e os dois e2e fora dos arquivos previstos) estão registradas em `tasks/prd-agentes/techspec.md:111`, em "Ao implementar a 11.0" (a) a (d), e no `cenarios.md` §5, nas linhas "Corte, Tentar de novo" e "Corte, pela rota". As três frases batem com a techspec §9 ("Limite"). O "pedido novo, com `chaveEnvio` nova" do item 6 do "Limite" em §5 está coberto: o `retry` depois de `falhou` com `execucaoId` sorteia chave nova (`apps/web/src/api/ciclo-de-execucao.ts:42`).
Portão local: carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo)
Bloqueantes: nenhum
Recomendações:
- `docs/interface.md:2878` documenta `data-falha-do-resumo="repetivel"`, mas o código grava `data-falha-do-resumo=""` (`apps/web/src/areas/coordenacao/governanca/Analista.tsx:103`). Além disso, o mesmo contêiner também envolve as falhas que não repetem (`LIMITE_EXCEDIDO`, `FUNCAO_SUSPENSA`, orçamento). O documento deve trazer o atributo sem valor e dizer que ele vale para toda falha com texto. Do jeito que está, um teste futuro escrito a partir do `interface.md` vai procurar um seletor que não existe.
- Na mesma linha, "Nenhuma das quatro frases" deveria ser "três". A ferramenta e a conversa usam a mesma frase, e são quatro lugares, não quatro frases.
- `apps/web/src/areas/coordenacao/governanca/Analista.tsx:100`: a escolha entre o `QueueAlert` e o texto próprio depende de `texto === ''`, um sentinela implícito de `falhaDoResumo`. Um campo explícito no retorno (por exemplo `aviso: 'fila' | 'texto'`) deixaria a regra legível sem precisar abrir a outra função. A própria tarefa já reconhece que o termo `falha.repetivel` dessa condição não decide nada.
- Fora desta tarefa: `techspec.md` tem o parágrafo "Ao implementar a 5.0" duplicado (linhas 113 e 114), em duas versões que se contradizem ("A Turmma retoma e avisa a escola" numa, removido na outra). O problema já existia antes desta tarefa. Fica para quem fechar a spec.

## infra-guardian · 1ª rodada · APROVADO · 2026-12-17 18:59:02 · `tasks/prd-agentes/11_task.md`

VEREDITO: APROVADO
Caminho quente tocado: tutor (só a tela do aluno; nada muda no servidor, na fila nem no gateway)
Rate limit: ok. O "Tentar de novo" do Tutor e o do Analista saem como `POST` novo e passam pelo `IaRequestRateLimit`, com teto por pessoa (12/min) e por escola (120/min), nunca por IP (`apps/api/src/assistente/ai-request-rate-limit.ts`).
Fila e prioridade: ok. Nada mudou.
Concorrência: protegida. O botão só aparece com `etapa === 'falhou'`, e `retry` devolve `undefined` fora dessa etapa, então o clique duplo não gera um segundo pedido. Esse caso já tem teste em `ciclo-de-execucao.test.ts`.
Índice e paginação: ok. Nenhuma query nova.
Degradação de IA: ok. O aluno recebe a frase de `IA_INDISPONIVEL` com "Tentar de novo", nunca o código nem a mensagem crua. O e2e prova isso pela rota.
Migration: não se aplica
Métrica e alerta: ok para esta tarefa. Nenhum código novo no servidor.
Bloqueantes: nenhum

Recomendações:
1. O comentário de `PASSAGEIROS` ficou falso. Em `packages/shared/src/tutor/passageiros.ts:7-9`, ele diz que "a tela não deve oferecer 'Tentar de novo'" no `LIMITE_DA_EXECUCAO`. Mas o Tutor agora oferece, em `apps/web/src/areas/aluno/tutor.ts:118`. O mesmo vale para a frase "a tela não oferece 'Tentar de novo'" em `tasks/prd-agentes/techspec.md:88` (8.0 (h)). O item 7 da autoconferência da tarefa diz que esse comentário "já diz" isso, o que contradiz o código novo. Basta acertar os dois textos: a exceção vale para a ferramenta e a conversa, não para o Tutor nem para o Analista.
2. O retry do Tutor depois do corte tem custo que vale acompanhar. Cada "Tentar de novo" cria uma execução nova, com orçamento próprio de até R$ 0,22, e a pergunta cortada não conta no freio diário nem no pacote (RF6). Hoje o único freio para um aluno repetindo a mesma pergunta é o teto de 12 pedidos por minuto. Na prática o corte do Tutor vem de provedor recusando (o pior caminho tem 4 passos e não tem modelo menor), e aí o caso é igual ao `IA_INDISPONIVEL`, que já tem retry. Por isso não bloqueia. Quando a RF7 criar o contador `ia.execucao.no_limite{escola,tarefa}` e o alerta dele, o parágrafo do runbook deve dizer que, no Tutor, os cortes podem se multiplicar com o retry do aluno. Hoje não há nada sobre `no_limite` em `docs/runbook.md`.
3. Com o retry no corte, o Analista pode abrir uma execução nova de até R$ 40,04 a cada clique. O limite por pessoa segura o volume. Ainda assim, vale a 9.0 ou a RF7 confirmar que o corte do Analista não se repete sempre igual com a mesma entrada, porque aí cada retry só gastaria de novo.

## test-engineer · 1ª rodada · APROVADO · 2026-12-17 18:59:49 · `tasks/prd-agentes/11_task.md`

VEREDITO: APROVADO

**Cenários exigidos:**
- **Caminho feliz:** quando a execução para no limite, cada tela mostra a mensagem de quem lê. A ferramenta e a conversa mostram a do catálogo; o Tutor, a de `IA_INDISPONIVEL`; o Analista, a dele.
- **Bordas:**
  - O aluno não vê "pedido menor".
  - O Analista não usa o aviso genérico da fila.
  - A falha que passa sozinha (`IA_INDISPONIVEL`) continua com o aviso da fila na ferramenta, na conversa e no Analista.
  - `LIMITE_EXCEDIDO` no Analista não oferece "Tentar de novo".
  - O corte não é pausa do Tutor.
  - Nenhuma mensagem tem código, ponto de exclamação ou culpa.
- **Pedido novo:** "Tentar de novo" (Tutor e Analista) e gerar de novo (ferramenta) saem com chave diferente da primeira.
- **Pela rota (e2e):** a conversa e o Tutor recebem o `falhou LIMITE_DA_EXECUCAO`.
- **Permissão e isolamento:** não se aplicam. A tarefa não toca repository, rota nem dado novo.
- **Concorrência:** o clique duplo em "Tentar de novo" já é coberto pelo `retry`, que só age a partir de `falhou` (`ciclo-de-execucao.test.ts:103`). O botão novo do Analista usa o mesmo `repetir`.

**Cobertos:**
- **As linhas da tabela:** cada uma tem o seu caso, citado pelo nome. Os nomes batem com os casos, inclusive o do e2e `professor-conversa.spec.ts:181`.
- **Os testes de unidade:** rodei os cinco arquivos com `npx vitest run --project unidade`, mais o `Tutor.test.tsx`, que o filtro também pegou. Foram 6 arquivos e 112 casos verdes; os casos novos rodaram, conferi no relatório verbose.
- **As mutações:** os 13 blocos correspondem às cláusulas novas do `git diff`. Pela leitura do teste citado, cada um fica vermelho por asserção, não por erro de carga:
  - em `tutor.ts`, o `if` tirado faz o corte cair em `explicada`, e o laço com `toEqual` quebra;
  - em `tutor.ts`, o `tipo: 'explicada'` quebra o `toEqual(falhaDaPergunta(IA_INDISPONIVEL))`;
  - em `Analista.tsx`, sem `falha.texto === ''` o corte vai para o `QueueAlert`, e `[data-aviso-fila]` e o texto do alerta quebram;
  - em `Analista.tsx`, o `true &&` no botão é pego pelo caso de `LIMITE_EXCEDIDO`;
  - em `Analista.tsx`, com o `onClick` vazio o resumo nunca chega e o `waitFor` vence o prazo.
- **Os dois termos sem bloco:** `{falha !== undefined &&` e `falha.repetivel` dentro de `falha.repetivel && falha.texto === ''`. O motivo dado para cada um se sustenta: `falhaDoResumo` só devolve texto vazio com `repetivel: true` (`textos-da-governanca.ts:233`).
- **Ausências checadas depois da positiva:** o "Tentar de novo" ausente e o `[data-aviso-fila]` nulo só são olhados depois de a mensagem estar na tela. Nenhum `expect` fica dentro de `if`.
- **O resto:** nenhum `.skip`, nenhum teste comentado. Nenhum mock esconde a regra: a rede falsa devolve o `GET /v1/execucoes/:id` com `falhou` pelo caminho de produção. Nada chama provedor de IA.

**Bloqueantes:** nenhum.

**Recomendações:**
1. **Atributo diferente entre doc e código.** `docs/interface.md:2878` diz `data-falha-do-resumo="repetivel"`, mas `Analista.tsx:103` grava `data-falha-do-resumo=""`. Além disso, esse `div` também envolve as falhas que não se repetem (`LIMITE_EXCEDIDO`, função suspensa, orçamento). Um e2e futuro que siga o doc com `[data-falha-do-resumo="repetivel"]` não vai achar nada. Corrigir o doc para o atributo sem valor, ou gravar o valor de verdade (`repetivel` ou `final`) e testá-lo. Cabe ao `frontend-reviewer` decidir.
2. **A chave nova do Tutor não é provada na tela.** O `retry` chamado direto em `tutor.test.ts:135` testa a função compartilhada, e isso já está em `ciclo-de-execucao.test.ts:97`. Se o botão do Tutor reenviasse com a mesma chave, nada desta tarefa ficaria vermelho. Uma linha resolve: em `e2e/aluno-tutor.spec.ts:410`, comparar o `chaveEnvio` do 3º pedido com o do 2º, como `professor-conversa.spec.ts:229` já faz. Outra opção é um caso em `Tutor.test.tsx` com `falhou LIMITE_DA_EXECUCAO`, no molde do "cortada na espera (7.0)".
3. **"Como testar" aponta para os casos errados.** A seção do `11_task.md` (linhas 65-68) cita os casos antigos de erro de leitura ("erro: a mensagem do catálogo, sem o código…", "erro: diz o que fazer, "Tentar de novo" lê outra vez…"), e nenhum deles exercita o corte. Trocar pelos casos novos da tabela.
4. **O e2e do Tutor pode passar pela falha velha.** Em `e2e/aluno-tutor.spec.ts:406-407`, nada afirma que a falha anterior (`IA_INDISPONIVEL`) saiu da tela antes de `falharNoTutor('LIMITE_DA_EXECUCAO')`. Como o texto é o mesmo, o `toContainText` poderia passar com a falha antiga ainda lá. Hoje não passa, porque o `retry` troca a etapa na hora. Mesmo assim, um `await expect(falha).toHaveCount(0)` logo depois do `poll(...).toBe(2)` fecha essa porta.

Arquivos:
- tasks/prd-agentes/11_task.md
- apps/web/src/areas/coordenacao/governanca/Analista.tsx
- docs/interface.md
- e2e/aluno-tutor.spec.ts
- apps/web/src/areas/aluno/tutor.test.ts

## revisor-geral · 2ª rodada · APROVADO · 2026-12-17 19:12:37 · `tasks/prd-agentes/11_task.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok
Portão local: carimbo válido (typecheck, lint, segredo, dependências, unidade e alvo valem para o código atual)
Bloqueantes: nenhum

As seis correções da ordem `.processo/ordens/11_task-r1.md` foram aplicadas:

1. **Atributo do resumo falhado.** O `docs/interface.md` agora descreve `data-falha-do-resumo` sem valor, "em toda falha do resumo que traz texto próprio". Isso bate com `apps/web/src/areas/coordenacao/governanca/Analista.tsx:103`, que só deixa de pôr o contêiner quando a falha é repetível e não traz texto.
2. **"Quatro frases".** Virou "Nenhuma das três frases", com a explicação de que a ferramenta e a conversa usam a mesma frase.
3. **Techspec, 8.0 (h).** Agora diz que a ferramenta e a conversa não oferecem "Tentar de novo" e que o Tutor e o Analista oferecem, com chave nova. Não contradiz mais a 11.0 (b).
4. **Chave nova no e2e do Tutor.** `e2e/aluno-tutor.spec.ts:414-415` compara a `chaveEnvio` do terceiro pedido com a do segundo. Se a chave sumisse do corpo, os dois valores seriam `undefined` e o teste falharia, então a asserção não passa pelo motivo errado.
5. **Falha velha no e2e do Tutor.** `e2e/aluno-tutor.spec.ts:405` confere que a falha anterior saiu da tela (`toHaveCount(0)`) antes de provocar o corte.
6. **"Como testar".** A seção cita os casos novos. Conferi que cada nome existe:
   - `tutor.test.ts:120`
   - `Analista.test.tsx:133`
   - `textos-da-governanca.test.ts:165`
   - `Ferramenta.test.tsx:235`
   - `Conversa.test.tsx:158`

A tabela "Sem aplicar" da ordem foi copiada para "Recomendações sem aplicar" do `11_task.md`. O `TODO.md` ganhou três linhas, cada uma com dono e destino:
- o comentário de `PASSAGEIROS`
- o parágrafo duplicado da 5.0 na techspec
- o foco do botão "Tentar de novo" no Analista

A ordem pedia duas linhas. A terceira, do foco, também está na tabela "Sem aplicar" com destino `TODO.md`.

Recomendações: nenhuma nova.

Arquivos conferidos:
- .processo/ordens/diff-11-r2.patch
- apps/web/src/areas/coordenacao/governanca/Analista.tsx
- e2e/aluno-tutor.spec.ts
- tasks/prd-agentes/11_task.md
- tasks/prd-agentes/techspec.md
- docs/interface.md

## test-engineer · 2ª rodada · APROVADO · 2026-12-17 19:12:42 · `tasks/prd-agentes/11_task.md`

VEREDITO: APROVADO

**Cenários exigidos.** Nesta rodada eram as quatro recomendações minhas da 1ª rodada, conferidas contra o diff `.processo/ordens/diff-11-r2.patch`:
1. O atributo `data-falha-do-resumo` tem de estar igual no documento e no código.
2. O e2e do Tutor tem de provar que o 3º pedido sai com uma chave diferente da do 2º.
3. O e2e do Tutor tem de provar que a falha anterior saiu da tela antes do corte.
4. A seção "Como testar" tem de citar os casos que exercitam o corte.

**Cobertos: os quatro.**
- **(1)** `docs/interface.md:2878` agora descreve o atributo sem valor, presente em toda falha do resumo que traz texto próprio. Isso bate com `apps/web/src/areas/coordenacao/governanca/Analista.tsx:103` (`data-falha-do-resumo=""`) e com o que `Analista.test.tsx:154` e `:192` procuram (`[data-falha-do-resumo]`). A troca de "quatro frases" por "três" também entrou.
- **(2)** `e2e/aluno-tutor.spec.ts:414-415` compara o `chaveEnvio` do 3º pedido com o do 2º, como `professor-conversa.spec.ts:229` já faz. A asserção não passa por engano:
  - se o botão reenviasse com a mesma chave, `not.toBe` fica vermelho;
  - se o corpo perdesse o campo, os dois seriam `undefined` e também fica vermelho;
  - `aluno-tutor.spec.ts:226` já prova que a chave é um UUID.
- **(3)** `aluno-tutor.spec.ts:405` (`await expect(falha).toHaveCount(0)`) fica entre o `poll(...).toBe(2)` e `falharNoTutor('LIMITE_DA_EXECUCAO')`. O teste não passa por acaso: em `apps/web/src/areas/aluno/tutor.ts:158`, a falha só aparece enquanto `ciclo.etapa === 'falhou'`, e o reenvio tira o ciclo dessa etapa. Se a falha velha ficasse na tela, o caso falharia. Assim, o `toContainText` da linha 409 só pode estar lendo a falha do corte.
- **(4)** A seção "Como testar" de `tasks/prd-agentes/11_task.md` cita seis casos. Procurei cada nome em `apps/web/src` e os seis existem:
  - `tutor.test.ts:112` e `:120`
  - `Analista.test.tsx:133`
  - `textos-da-governanca.test.ts:165`
  - `Ferramenta.test.tsx:235`
  - `Conversa.test.tsx:158`

**Mutações.** O diff não toca código de produção (`apps/*/src` nem `packages/*/src`). Não há cláusula nova, então não falta bloco de mutação.

**Proibidos.** Nenhum `.skip`, nenhum teste comentado, nenhum mock que esconda a regra. O e2e usa a API simulada (`api.falharNoTutor` e `api.responderNoTutor`), sem provedor pago.

**Prazo.** O caso alterado continua com `test.slow()`. As duas linhas novas não esperam nada além do que o caso já esperava. Não rodei o e2e isolado (precisa da stack de pé); quem confere se ele cabe em metade do prazo é o portão.

Bloqueantes: nenhum.

Recomendações:
- O e2e prova a chave nova só entre o 2º e o 3º pedido. Entre o 1º e o 2º, depois da falha do modelo (`IA_INDISPONIVEL`), fica sem prova. O comportamento é o mesmo e não é desta tarefa; pode entrar numa próxima que toque o arquivo.
- Já estão no `TODO.md` e não pedem ação nesta rodada: o foco depois de "Tentar de novo" no Analista, e o comentário de `PASSAGEIROS` em `packages/shared/src/tutor/passageiros.ts`.
