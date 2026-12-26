# Achados das revisões — `tasks/prd-chat-e-ferramentas-professor/5_task.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## tenancy-guardian · 1ª rodada · APROVADO · 2026-12-23 04:23:54 · `tasks/prd-chat-e-ferramentas-professor/5_task.md`

VEREDITO: APROVADO

**Tabelas verificadas:** nenhuma tabela nova nem migration; a árvore de trabalho não toca `apps/api` nem `packages`. Conferi as que a tela passa a ler por id:
- `thread_agente` e `mensagem_agente` têm `escola_id`, `ano_letivo_id` e id UUID.
- O `insert` novo de `e2e/support/seed.ts` grava os dois campos de escopo.

**Queries verificadas:**
- **Leitura por id** (`GET /v1/assistente/conversas/:id/mensagens`, que a web passa a usar): `resumo` e `anteriores`, em `apps/api/src/assistente/conversa.repository.ts`, filtram por escola, dono, agente e não apagada, com escola e usuário vindos da sessão. A leitura sem filtro de ano é decisão da spec (RF4), e o ano sai só como dado da conversa.
- **Envio:** o `conversaId` que vem do endereço passa por `propria`, com o mesmo filtro de dono. Conversa alheia responde `NAO_ENCONTRADO`, inclusive a de ano encerrado.
- **Entrada do cliente:** o contrato recusa `escolaId` e `usuarioId` no corpo e na query. A web não manda nenhum dos dois.
- **Memória da aba e cache:** o ciclo, o cartão, `CONVERSA_NASCIDA` e `ENVIOS_DA_SESSAO` estão em `createTabStore`, esvaziado na troca de sessão ou de escola. O cache de consultas passa por `resetQueries` no mesmo evento. O `202` atrasado da sessão anterior não grava nada, porque a chave dele já saiu.
- **Resposta igual:** alheia, apagada e inexistente dão a mesma tela, sem título nem caixa.
- **Camada de rede e `@Unscoped()`:** nada novo.

**Teste de isolamento:** presente e efetivo. Concluí isso pela leitura; não rodei as suítes.
- **API** (`apps/api/src/assistente/assistente.int.test.ts`, linhas 1181, 1194 e 1300): sem `escolaId` em `#daDona()`, quebra o caso da escola B com o usuário da dona. Sem `usuarioId`, quebra o da colega.
- **Web, unidade** (`apps/web/src/areas/professor/assistente/Conversa.test.tsx`, linha 780): quebra sem a guarda de `ENVIOS_DA_SESSAO`.
- **Web, e2e** (`e2e/professor-conversa.spec.ts`): cobre a troca de escola e a segunda professora na mesma aba com o `202` atrasado, e compara contra a API real a conversa da colega, a apagada e a inexistente.

**Bloqueantes:** nenhum

**Recomendações:**
- Em `e2e/professor-conversa.spec.ts`, no caso "a conversa da colega, a apagada e a que nunca existiu dão a mesma tela", incluir uma conversa de outra escola. Hoje só a API prova esse caso; na tela, ele não aparece.

## conformidade-reviewer · 1ª rodada · APROVADO · 2026-12-23 04:24:00 · `tasks/prd-chat-e-ferramentas-professor/5_task.md`

```
VEREDITO: APROVADO
Caminhos de escrita em Nota: nenhum. Não há tabela, insert nem update de `Nota` no repositório, só a reserva comentada em packages/shared/src/importacao/contratos.ts:12-15; a tarefa não toca API, job nem webhook, e a mudança no seed de e2e grava só uma conversa vazia — todos com autor humano? sim (não há escrita)
Decisão autônoma sobre aluno: ausente
Aprovação registrada: ok (fluxo de aprovação não muda; a frase "Nada chega à turma sem você aprovar" segue sob a caixa em Início e na conversa)
Supervisão do tutor: ok (não tocada)
Autonomia declarada e visível: sim (catálogo de funções não muda; suspensão continua com aviso, caixa e menu desligados)
Bloqueantes: nenhum
Recomendações:
  1. e2e/professor-conversa.spec.ts, caso "carregando e em erro, a tela não rola, não fala de nota…": no estado "carregando" só o axe é conferido; VOCABULARIO_DE_NOTA roda só depois do erro. Chamar conferirATela também no carregando, ou ajustar o nome do caso e a linha "em cada estado" da 5_task.md.
```

**O que conferi**

- **Conversa do professor fora do alcance da coordenação (item 8):**
  - A tela passou a ler `GET /v1/assistente/conversas/:id/mensagens`.
  - `apps/api/src/assistente/assistente.int.test.ts:1289-1300` cobre colega, coordenação, aluno e outra escola: a leitura pelo id responde igual ao inexistente. Li o teste, não o rodei.
  - No e2e, a conversa da colega, a apagada e a inexistente dão a mesma tela.
  - A aba do navegador nunca leva o título da conversa.
- **D55:** nenhum campo, texto ou prompt novo sugere nota, conceito ou pré-correção. O "Só conversar" na rubrica continua sem montar a rubrica no chat.
- **D18 e D59:**
  - As duas opções da proposta têm o mesmo peso, no computador e no celular.
  - Nas fotos do celular, "Só conversar" aparece atrás da caixa na captura de página inteira. Na foto anterior da mesma tela em uso, `conversa-proposta-360.png`, as duas opções estão à vista. O e2e também confere isso, na linha 347.
  - As mensagens anteriores só vêm por botão.
  - "Cancelar" e "Começar uma nova" levam ao Início em um toque.
- **Nada é gerado sozinho:** a troca de endereço no `202` não gera nem aplica nada. O cartão só gera no clique em "Gerar", e a repetição de um pedido só acontece no "Tentar de novo".
- **Troca de sessão:** o pedido, o cartão e o `202` atrasado de uma professora não chegam à seguinte.
- **Fotos:** nas 12 da lista, o Início e as respostas trazem o Assistente com avatar, função e selo "IA". Não há palavra de nota nem indicador de professor.
- **Testes:** rodei os testes de unidade de `assistente` e `inicio`, com 168 de 168 verdes. Não rodei o e2e nem a integração da API.

## privacy-guardian · 1ª rodada · APROVADO · 2026-12-23 04:24:08 · `tasks/prd-chat-e-ferramentas-professor/5_task.md`

VEREDITO: APROVADO

**Campos pessoais tocados:** nenhum campo novo, nenhuma migration e nenhuma mudança na API. A tela passa a mostrar o título da conversa do professor no `h1`. O pedido no ar e o cartão ficam só na memória da aba, um por conversa.

**Fora da tabela de dados do `docs/lgpd.md`:** nenhum. A linha 70 já traz o título ("pode trazer nome de aluno"), as mensagens, a finalidade e a retenção.

**Autorização por objeto:** ok.
- `GET /v1/assistente/conversas/:id/mensagens` filtra por escola, dona, agente e não apagada, tudo a partir da sessão (`apps/api/src/assistente/conversa.repository.ts`, `#daDona()` e `resumo()`).
- Conversa da colega, apagada e inexistente respondem `NAO_ENCONTRADO`, e o e2e compara o texto das três telas.
- A foto da conversa inexistente não mostra título nem caixa de pedido.

**Logs:** limpos. O diff não acrescenta log, `localStorage` nem `sessionStorage`. O endereço leva só o UUID, e a aba diz sempre "Conversa com o Assistente", sem o título.

**Auditoria:** não se aplica. A professora lê a própria conversa, sem exportação, nota, permissão nem aprovação.

**Envio externo:** nenhum caminho novo. O corpo do `POST` é o de antes, com o `conversaId` opaco da conversa aberta, e o registro em `execucao_agente` não muda.

**Seed/fixture:** sintético. `criarConversaNoBanco` usa títulos inventados, e as fotos mostram só escolas e professoras sintéticas.

**Troca de pessoa e de escola no mesmo computador:**
- Os mapas por conversa são `createTabStore`, esvaziados em toda troca de sessão.
- O `202` atrasado é descartado porque a chave do envio já não está em `ENVIOS_DA_SESSAO` (`apps/web/src/areas/professor/assistente/memoria-do-professor.ts`, `guardarNaConversa`).
- Há teste de unidade para isso, e e2e para a segunda professora e para a troca de escola, com a ausência conferida só depois de o `202` ser lido.

**Pergunta de fechamento:** a tarefa não muda o que se guarda nem para onde vai, então a resposta do código continua a mesma. A conversa do professor segue fora do arquivo do aluno, como o `docs/lgpd.md` já declara.

**O que rodei:** os testes de unidade de `assistente`, `inicio` e `titulo-das-telas`, a partir da raiz, com 202 de 202 verdes. Não rodei o e2e nem os testes de integração: li o código dos dois. Li as 12 fotos.

**Bloqueantes:** nenhum.

**Recomendações:**
- **`CONVERSA_NOVA = 'nova'` pode coincidir com o endereço:** em `/professor/conversa/nova`, o parâmetro vira a mesma chave da conversa que não nasceu (`memoria-do-professor.ts` e `Conversa.tsx`, `const chave = conversaId ?? CONVERSA_NOVA`). Só alcança o pedido da própria pessoa, então não vaza. Um valor que não caiba na URL, ou aceitar só UUID na rota, fecha o caso.
- **O título, agora em destaque, vem do começo do pedido:** se a professora escrever o nome de um aluno, ele aparece grande na tela, talvez projetada em sala. O campo "Tema" do cartão já avisa "Não escreva nome nem condição de aluno", e a caixa de pedido não avisa. Vale avaliar o mesmo aviso ali, junto da 10.0 (renomear).

## infra-guardian · 1ª rodada · APROVADO · 2026-12-23 04:24:42 · `tasks/prd-chat-e-ferramentas-professor/5_task.md`

```
VEREDITO: APROVADO
Caminho quente tocado: IA, só no cliente web. O diff não toca apps/api, worker, packages nem infra
Rate limit: ok. O Início não espera mais o pedido anterior; o POST segue limitado a 12/min por usuário e 120/min por escola, sem limite por IP (apps/api/src/assistente/ai-request-rate-limit.ts)
Fila e prioridade: ok, não mudou
Concorrência: protegida. O toque duplo no Início manda um POST só (Conversa.test.tsx:796); o reenvio do envio não aceito usa a mesma chaveEnvio (:807); os 202 fora de ordem e depois da troca de sessão têm teste
Índice e paginação: ok. A leitura por id já existia (12.0), com 50 mensagens por página e índice (escola_id, thread_id, id); mensagens anteriores só por botão
Degradação de IA: ok. Falha, limite e suspensão viram aviso na conversa, com o pedido à vista e "Tentar de novo" quando cabe
Migration: não se aplica. A rota antiga GET /v1/assistente/conversa continua na API, então a web antiga aberta durante o deploy segue funcionando
Métrica e alerta: ok, sem código novo no servidor
Bloqueantes: nenhum
Recomendações:
1. apps/web/src/areas/professor/inicio/Home.tsx:26: um pedido novo do Início apaga o ciclo do anterior. Se o POST do anterior falhar depois disso (429, 503, queda de rede), recusarEnvio (apps/web/src/api/execucoes.ts:88) o ignora, porque a chave já é outra: o texto some sem aviso nem "Tentar de novo". Só o caminho do 202 atrasado está coberto. Guardar o envio recusado ou avisar que ele não foi, com teste do segundo pedido seguido da recusa do primeiro.
2. apps/web/src/areas/professor/assistente/conversa.ts:39: o "pensando" e a consulta da execução dependem só da memória da aba. Quem recarrega /conversa/:id com a execução em curso vê a pergunta sem resposta, sem "pensando" e sem nova leitura programada. A limitação vem de antes, mas o endereço próprio torna a recarga mais provável. Tratar a última mensagem do usuário sem resposta como execução em curso, em tarefa própria.
3. infra/k6/justica-entre-escolas.js:501 (salaProposta): o cenário faz o POST e consulta a execução, mas não lê GET /v1/assistente/conversas/:id/mensagens, que a tela chama quando a conversa nasce e de novo quando a execução conclui. Incluir as duas leituras.
```

Rodei os testes de unidade de `assistente/`, `inicio/` e `ciclo-de-execucao`: 187 de 187 passaram. Não rodei o e2e nem o teste de carga.

## revisor-geral · 1ª rodada · APROVADO · 2026-12-23 04:25:14 · `tasks/prd-chat-e-ferramentas-professor/5_task.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok. A única divergência declarada (a conversa rola por dentro) está em `techspec.md` §9, em `cenarios.md` §3 e em `docs/interface.md`. A geração por conversa, renomear, apagar, a lista e a saída de `GET /assistente/conversa` ficaram para as tarefas delas. Nas fotos, os textos, os nomes e o título no `h1` batem com a spec.
Portão local: carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo)
Bloqueantes: nenhum

Recomendações:

1. **Pedido do Início substituído e depois recusado some sem aviso.**
   - Onde: `apps/web/src/areas/professor/inicio/Home.tsx:22-30`.
   - O que acontece: o segundo pedido esvazia o lugar do primeiro (`lugar.guardar(undefined)`). Se o `POST` do primeiro for recusado (429, 503, rede), `recusarEnvio` ignora a resposta porque a chave já é outra. O texto dele não fica em tela nenhuma.
   - Na spec: `cenarios.md` §3 só cobre o caso em que o `202` do primeiro chega. O docblock diz que o anterior "nasce na dele", o que não vale quando ele é recusado.
   - O que fazer: declarar a perda como aceita em `cenarios.md` ou avisar no Início, e acertar o docblock.

2. **A chave `'nova'` divide o espaço com o id que vem do endereço.**
   - Onde: `apps/web/src/areas/professor/assistente/memoria-do-professor.ts:20` e `Conversa.tsx:95`.
   - O que acontece: `/professor/conversa/nova`, digitado, lê o ciclo e o cartão da conversa que ainda não nasceu. Hoje não faz mal, porque a API responde `NAO_ENCONTRADO` e a tela mostra "Esta conversa não existe mais.".
   - O que fazer: usar uma chave que não possa vir do endereço.

3. **`FOCAR_A_CAIXA` pode ficar pendente.**
   - Onde: `Home.tsx:33-41`.
   - O que acontece: se a professora chega ao Início sem turma confirmada, o pedido de foco não é consumido. Ele rouba o foco numa visita posterior, quando a caixa existir.
   - O que fazer: apagar a marca ao sair do Início.

4. **A tabela "Arquivos previstos" do `5_task.md` não bate com a árvore.**
   - Previstos e não alterados: `chaves-do-professor.ts`, `ciclo-de-execucao.ts` e `e2e/support/professor-flow.ts`.
   - Alterados e não listados: `components/ui/Page.tsx`, `e2e/support/seed.ts` e `e2e/a2-assistente.spec.ts`.
   - O que fazer: acertar a lista, que orienta a 14.0 e a 10.0.

## frontend-reviewer · 1ª rodada · APROVADO · 2026-12-23 04:25:57 · `tasks/prd-chat-e-ferramentas-professor/5_task.md`

VEREDITO: APROVADO

Tela vista: sim (17 fotos lidas, cheia e vazia). São as 12 listadas e mais 5 `conversa-*.png` da mesma pasta. Essas 5 são anteriores à última edição de `Conversa.tsx`, e usei-as só como complemento.

Estados: ok.
- Carregando ("Carregando a conversa…") e erro (com "Tentar de novo") foram conferidos pelo código e pelo diff do e2e.
- O vazio de `/conversa` vai ao Início com o foco na caixa.
- "Esta conversa não existe mais." convida a começar outra. Id fora do formato cai na mesma tela, pelo `IdPipe`.

Acessibilidade:
- O foco acompanha o cartão, a caixa e o botão da tela de conversa não encontrada.
- A área que rola é alcançável pelo teclado.
- O `h1` mostra o título e a aba não o leva.
- A IA assina com o selo "IA".
- A exceção é o foco no "Voltar ao pedido" com pedido falho (recomendação 5).

Chromebook fraco:
- Nenhuma tela rola a página a 1366 × 768.
- As mensagens antigas vêm só por botão.
- O diff da web não traz dependência nova.
- Não rodei o e2e nem o throttling.

Celular: sem rolagem de lado nas fotos a 360 px, e a ação principal tem 44 px ou mais. O título de 80 letras a 360 px está coberto pelo e2e. Nenhum fluxo exige o celular.

Ação oficial protegida: sim. A tarefa não cria ação oficial, e "Nada chega à turma sem você aprovar" segue à vista.

Bloqueantes: nenhum.

Recomendações (caminhos a partir de `apps/web/src/areas/professor/`):

1. **Cartão no computador** (`assistente/Conversa.tsx:277`): o `scroll-mt-20` deixa 80 px acima do cartão dentro da área que rola, e "Gerar atividade" fica fora da vista a 1366 × 768 (foto `conversa-cartao-1366.png`). Usar `scroll-mt-20 md:scroll-mt-0`. Pela conta das medidas, o botão passa a aparecer quase inteiro, mas não testei.
2. **Janela baixa** (`assistente/Conversa.tsx:226-228`): a rolagem interna depende só da largura. Em celular deitado (844 × 390), pela conta das classes, as mensagens ficam com cerca de 96 px. Condicionar também à altura.
3. **Conversa sem caminho de volta** (`inicio/Home.tsx:125-129`): até a lista da 6.0, quem sai de `/conversa/:id` só volta pelo histórico do navegador. O mesmo vale se o `202` chegar depois de a professora ter saído. A spec não deve ir para a `develop` sem a 6.0. A 360 × 740, "Voltar ao pedido" também fica abaixo da dobra.
4. **Pedido perdido em silêncio** (`inicio/Home.tsx:25-28`): se um segundo pedido substitui o primeiro e o primeiro é recusado antes do `202`, o texto some sem aviso. É caso raro.
5. **Foco no "Voltar ao pedido"** (`assistente/Conversa.tsx:175` e `190-194`): com pedido falho e sem cartão, o foco cai no `body`. Levá-lo à caixa.
6. **"Ver mensagens anteriores" que falha** (`assistente/Conversa.tsx:232-236`): o botão volta ao normal sem dizer nada. Já era assim antes.
7. **Caixa desligada no celular** (`assistente/Conversa.tsx:296-304`): com o cartão aberto, a caixa, o aviso e a barra de baixo tomam quase metade da tela. Recolher a caixa nesse estado. Já era assim antes.
8. **Geração por ferramenta**: duas conversas com a mesma ferramenta ainda dividem o "Gerando…" e o resultado. A tarefa deixa isso para a 14.0, então só registro para não se perder.

## test-engineer · 1ª rodada · REPROVADO · 2026-12-23 04:26:20 · `tasks/prd-chat-e-ferramentas-professor/5_task.md`

VEREDITO: REPROVADO

Os dois bloqueantes são lacunas de teste e se corrigem sem mexer no código de produção. Os 4 arquivos de unidade da tarefa passam (114 testes). Não rodei o e2e: li o código dele e confiei no carimbo do portão.

**Cenários exigidos:** as 23 linhas da tabela do `5_task.md`, mais caminho feliz, bordas, permissão, isolamento e concorrência.

**Cobertos:**
- **Tabela:** 22 das 23 linhas têm caso com asserção sobre o resultado. A exceção é a linha 77 (bloqueante 1).
- **Permissão:** a conversa da colega, a apagada e a inexistente dão a mesma tela, contra a API real.
- **Isolamento:** a troca de escola e a segunda professora na mesma aba, com o `202` atrasado já lido antes de afirmar a ausência.
- **Concorrência:** dois pedidos no ar com os `202` nas duas ordens, e o toque duplo no "Enviar".
- **Qualidade dos testes:** não há `.skip`, teste comentado nem provedor pago. O simulado da API não esconde a regra, porque o `a2-assistente` prova o endereço contra a API de verdade.
- **Mutações:** os 60 blocos batem com o diff e os motivos declarados se sustentam. A exceção é o bloqueante 2.

**Bloqueantes:**

1. **Linha 77 da tabela ("Uma ação cheia; `VOCABULARIO_DE_NOTA`; axe", "em cada estado") sem prova em dois estados.** O caso é `e2e/professor-conversa.spec.ts:648-662`.
   - **Carregando:** a linha 658 só confere o axe. O título do caso promete também que a tela "não rola" e "não fala de nota", e nada disso é afirmado ali.
   - **Falha do pedido** (`cenarios.md` §3, "falha antes do `202`"): nenhum caso confere os três itens com o aviso e o "Tentar de novo" à vista. No caso "os quatro estados", o axe roda antes da falha e depois que ela sai.
   - **Correção exigida, carregando:** afirmar `acoesCheias` igual a 0, a ausência de `VOCABULARIO_DE_NOTA` e a página parada. O `conferirATela` não serve inteiro, porque o `paginaNaoRola` recusa a tela em "Carregando". Meça a sobra direto.
   - **Correção exigida, falha:** chamar `conferirATela` com o aviso visível, com o número certo de ações cheias.

2. **Regra nova sem teste, sem bloco de mutação e sem motivo escrito.** Fica em `apps/web/src/areas/professor/assistente/memoria-do-professor.ts:72-75`: "o 'está demorando' conta dela, e não do `202`".
   - A tarefa passou a montar o ciclo `esperando` em `guardarNaConversa`, fora do `aceitarEnvio`, que tem teste para isso.
   - **Prova:** troquei `desde` por `0` só na memória do Vitest, sem tocar na árvore, e os 168 testes de `assistente/` e `inicio/` passaram. Com essa troca, "Ainda preparando a resposta" apareceria logo que o `202` chegasse, em todo pedido. Nenhum e2e olha esse texto na conversa.
   - A mesma sonda, tirando `CONVERSA_NASCIDA.guardar(conversaId)`, deixou 6 testes vermelhos, então ela funciona.
   - **Correção exigida:** um caso com relógio falso em `Conversa.test.tsx`. O `202` chega depois de parte do prazo. O aviso não aparece antes de `LIMIAR_DA_DEMORA_MS` contado do envio, e aparece ao completá-lo. Junto, o bloco de mutação que troca `desde` pela hora do `202`.

**Recomendações:**
- **"Só conversar" com o `conversaId` do endereço:** o `techspec.md` §9 promete isso, mas o caso de unidade que o provava saiu nesta tarefa. Trocar `startNestaConversa` por `iniciar` em `Conversa.tsx:200` deixa a unidade toda verde. Pela leitura, a recarga em `a2-assistente.spec.ts:159-161` pegaria o erro. Basta afirmar o corpo do `POST` no caso de `Conversa.test.tsx:374`.
- **Consulta da execução que falha depois do `202`:** falta um caso em que "Tentar de novo" manda a mesma chave e continua na conversa nascida.
- **Primeiro pedido recusado depois de o segundo tomar o lugar dele:** hoje a falha some sem aviso. Vale um caso que fixe o comportamento esperado.
- **Conversa de outra escola:** somar ao caso das três telas iguais (`e2e/professor-conversa.spec.ts:685`).
- **"Arquivos previstos" do `5_task.md`:** cita `chaves-do-professor.ts`, `ciclo-de-execucao.ts` e `professor-flow.ts`, que não mudaram. Omite `Page.tsx`, `e2e/support/seed.ts` e `e2e/a2-assistente.spec.ts`, que mudaram.

Arquivos a mexer:
- `e2e/professor-conversa.spec.ts`
- `apps/web/src/areas/professor/assistente/Conversa.test.tsx`
- `tasks/prd-chat-e-ferramentas-professor/5_task.md`

Sonda usada: `/tmp/claude-1000/s/815956742276/scratchpad/test-engineer-r1/sonda.config.mjs` (rodar com `SONDA=desde`, `SONDA=soConversar` ou `SONDA=controle`).

## privacy-guardian · 2ª rodada · APROVADO · 2026-12-23 05:10:33 · `tasks/prd-chat-e-ferramentas-professor/5_task.md`

VEREDITO: APROVADO

Auditei o diff da 2ª rodada, o código que ele afeta e as 14 fotos. Não executei nenhum teste: o que digo dos casos vem da leitura. Os arquivos em `apps`, `e2e`, `docs`, `packages` e o `TODO.md` estão idênticos à versão auditada (`0ee1822d`). A 1ª rodada não exigiu correções.

**Campos pessoais tocados:** nenhum novo. A tela mostra à própria professora o título e as mensagens das conversas dela. O pedido no ar e o cartão ficam só na memória da aba (`createTabStore`), que a troca de sessão esvazia. O endereço leva só o id, nunca o título.

**Fora da tabela de dados do docs/lgpd.md:** nada. O diff não traz migration, coluna nem coleta nova.

**Autorização por objeto:** ok.
- O diff não muda a API. A leitura continua em `GET /v1/assistente/conversas/:id/mensagens`, com a escola e a dona vindas do token.
- O caso e2e agora compara quatro telas: a conversa da colega, a de outra escola, a apagada e a inexistente. Ele exige o mesmo texto em todas, o que cobre "não encontrado" igual a "sem permissão".
- `CONVERSA_NOVA = ''` (`apps/web/src/areas/professor/assistente/memoria-do-professor.ts:22`) fecha um furo pequeno. Antes, abrir `/conversa/nova` alcançava o pedido guardado da conversa que ainda não nasceu. Há teste e mutação declarada para isso.

**Logs:** limpos. O diff não acrescenta nenhum log.

**Auditoria:** não há ação nova que exija registro. A professora lê a própria conversa, sem leitura pela coordenação, exportação ou mudança de nota.

**Envio externo:** nada novo. "Tentar de novo" depois de falhar a consulta da execução repete a mesma `chaveEnvio`, na conversa que já nasceu.

**Seed/fixture:** sintético. `criarConversaNoBanco` (`e2e/support/seed.ts`) usa títulos inventados.

**Fotos:**
- Os únicos nomes à vista são os da própria professora e da escola, ambos sintéticos. Não aparece nome, matrícula, nota nem conteúdo de aluno, com a escola cheia ou vazia.
- A conversa inexistente mostra só "Esta conversa não existe mais." e "Começar uma nova", sem título nem dona.

**Pergunta de fechamento:** o diff não cria lugar novo de armazenamento nem destino novo de envio, então não muda a resposta do sistema ao pedido do titular.

**Bloqueantes:** nenhum.

**Recomendações:**
- **Aviso na caixa de pedido:** continua valendo a recomendação da 1ª rodada, já registrada no `TODO.md` para avaliar junto da 10.0. O campo "Tema" do cartão diz "Não escreva nome nem condição de aluno", mas a caixa do Assistente não diz (`professora--professor-nova-conversa--computador.png` e `professora--professor-conversa-01a2a1c7-7f90-7402-a4b7-fc2510ec9fb7--computador.png`, em `.processo/vitrine/`). O começo do pedido vira o título grande da conversa. Quando fizer, use a mesma frase do cartão, que já inclui a condição do aluno; o item do `TODO.md` só fala em nome.

## conformidade-reviewer · 2ª rodada · APROVADO · 2026-12-23 05:10:40 · `tasks/prd-chat-e-ferramentas-professor/5_task.md`

```
VEREDITO: APROVADO
Caminhos de escrita em Nota: nenhum criado nem alterado pelo diff. As mudanças são só de web, teste e documento. — todos com autor humano? sim, no que a tarefa toca (o resto do repositório não foi reauditado nesta rodada)
Decisão autônoma sobre aluno: ausente
Aprovação registrada: ok (fluxo inalterado; a geração continua dependendo do clique da professora em "Gerar atividade", e nenhuma saída chega à turma por este caminho)
Supervisão do tutor: ok (não tocada)
Autonomia declarada e visível: sim (declaração e tela do coordenador não mudaram)
Bloqueantes: nenhum
Recomendações: nenhuma nova
```

**Rodada 2.** A rodada anterior não exigiu correção. Auditei o diff e confirmei que `apps`, `packages`, `e2e` e `docs` estão iguais à árvore dele. Não rodei os testes.

**O que o diff afeta na regra 70**
- **Conversa só da professora (item 8):**
  - `CONVERSA_NOVA` passou a ser `''` em `apps/web/src/areas/professor/assistente/memoria-do-professor.ts:22`. Com isso, o endereço `/conversa/nova` não alcança mais o pedido guardado, e há teste para isso.
  - O e2e agora inclui a conversa de outra escola entre as que dão a mesma tela de "não existe".
- **Nada roda sozinho:** a mudança de foco em `Conversa.tsx:176` e em `Home.tsx` só move o cursor, sem enviar nem repetir pedido. "Tentar de novo" e "Só conversar" continuam sendo clique da professora.
- **D55:** nenhum campo, texto ou prompt de nota, conceito ou devolutiva foi acrescentado. O e2e passou a checar `VOCABULARIO_DE_NOTA` também nos estados de carregando e de pedido recusado.

**O que as 14 fotos mostram**
- A fala do Assistente aparece assinada, com função e selo "IA".
- O aviso "O Assistente é uma IA e pode errar · Nada chega à turma sem você aprovar" está em todas as telas com caixa de pedido.
- "Usar a ferramenta" e "Só conversar" têm o mesmo peso visual (D59), e "Cancelar" fica ao lado de "Gerar atividade" no cartão.
- Não há nota, conceito nem sugestão de nota em nenhuma delas. "Discursivas" no cartão é a quantidade de questões a gerar, não correção.
- O formulário pede para não escrever nome nem condição de aluno.
- A tela da conversa inexistente não revela se ela é de outra pessoa.

O aviso de "não escreva nome de aluno" na caixa de pedido já está no `TODO.md`, para a 10.0. É assunto do `privacy-guardian` e não bloqueia pela regra 70.

## infra-guardian · 2ª rodada · APROVADO · 2026-12-23 05:11:04 · `tasks/prd-chat-e-ferramentas-professor/5_task.md`

VEREDITO: APROVADO
Caminho quente tocado: IA (só o cliente web do Assistente; `apps/api`, `apps/worker`, `apps/realtime`, `packages`, `infra`, `.github` e `compose.yaml` sem alteração)
Rate limit: ok (nenhum limite novo ou alterado; o diff não acrescenta requisição automática)
Fila e prioridade: ok (nenhum job novo ou alterado)
Concorrência: protegida (repetir depois da falha na consulta reusa a mesma `chaveEnvio`, agora com teste e mutação; com pedido no ar na mesma conversa, `comecarEnvio` não manda outro)
Índice e paginação: ok (nenhuma query nova; as mensagens seguem paginadas por `?antes=`)
Degradação de IA: ok (falha antes ou depois do `202` vira aviso com "Tentar de novo", nunca erro cru; o "está demorando" conta do envio)
Migration: não se aplica
Métrica e alerta: ok (nenhum código de servidor novo)
Bloqueantes: nenhum
Recomendações: nenhuma nova. As três da 1ª rodada estão no `TODO.md`, com motivo no `5_task.md`:
- pedido do Início substituído e depois recusado some sem aviso
- recarregar `/conversa/:id` com a execução em curso não mostra "pensando" nem relê
- `infra/k6/justica-entre-escolas.js` não lê `GET /assistente/conversas/:id/mensagens`

Conferência: auditei o diff desde a 1ª rodada, que não tinha correção exigida. `CONVERSA_NOVA = ''` não gera chamada, porque a leitura fica desligada sem `conversaId`. Rodei `Conversa.test.tsx` e `Home.test.tsx`: 74 testes passaram. Não rodei o e2e.

## test-engineer · 2ª rodada · APROVADO · 2026-12-23 05:11:26 · `tasks/prd-chat-e-ferramentas-professor/5_task.md`

VEREDITO: APROVADO

Auditei o diff desde a 1ª rodada e o que ele afeta. A árvore atual é igual à do diff em `apps`, `e2e`, `packages`, `tools` e `docs`. Rodei `assistente/` e `inicio/`: 175 testes em 8 arquivos, todos verdes. Não rodei o e2e. Os casos dele eu li, e a prova de execução é a do portão da tarefa.

**Cenários exigidos (correções da 1ª rodada):**
1. Linha "Uma ação cheia; `VOCABULARIO_DE_NOTA`; axe", nos estados carregando e falha do pedido.
2. "Está demorando" contado do envio, com relógio falso e bloco de mutação.

**Cobertos:**
- **Carregando** (`e2e/professor-conversa.spec.ts:664-671`): com o `GET` preso, o caso agora afirma:
  - sobra lateral 0;
  - a página parada a partir de 768 px;
  - 0 ações cheias;
  - nenhuma palavra de nota;
  - axe limpo.

  As três afirmações novas (página parada, ações cheias, palavra de nota) têm bloco de mutação próprio, com a `falha:` apontando a asserção certa.
- **Falha antes do `202`** (`e2e/professor-conversa.spec.ts:676-683`): `conferirATela(page, 0)` roda com o "Tentar de novo" do aviso visível. O bloco em `QueueAlert.tsx` deixa o botão cheio e exige o vermelho em `toBe(cheias)`.
- **"Está demorando"** (`Conversa.test.tsx`, caso `o "está demorando" conta de quando o pedido saiu, e não do 202`):
  - O `202` chega faltando 5 s para o limiar. O aviso não existe 1 ms antes dele e existe ao completá-lo.
  - O caso pega os dois erros: `desde` igual a `0` cai na primeira asserção, e a hora do `202` cai na segunda. O bloco de mutação existe.
- **Regras novas desta rodada**, todas com linha na tabela, caso citado pelo nome e bloco de mutação:
  - `/conversa/nova` não alcança o pedido que não nasceu;
  - foco na caixa ao voltar ao pedido falho, com um bloco para cada um dos três termos da condição;
  - pedido de foco do Início que não sobra para a visita seguinte;
  - cartão que abre no topo do que rola;
  - "Só conversar" com o `conversaId` do endereço;
  - repetição com a mesma `chaveEnvio` quando a consulta da execução falha.
- **Isolamento:** a conversa de outra escola entrou no caso das telas iguais, com dado criado no banco. São quatro telas comparadas pelo texto inteiro.
- **Permissão e concorrência:** seguem cobertas como na 1ª rodada (conversa da colega, segunda professora na mesma aba, dois pedidos com os `202` invertidos).
- **Proibidos:** nenhum `.skip`, `.only`, `.todo` ou `.fixme` nos arquivos de teste da tarefa. Nenhum teste chama provedor pago.

**Bloqueantes:** nenhum.

**Recomendações:**
- `apps/web/src/areas/professor/assistente/Conversa.test.tsx`, caso do `/conversa/nova`: a limpeza `cicloDaConversa('nova').guardar(undefined)` é a última linha do caso e não roda se uma asserção falhar antes. Fica mais seguro pôr `'nova'` na lista `CONVERSAS`, que o `beforeEach` já limpa.
- O pedido do Início substituído por outro e recusado antes do `202` continua sem caso que fixe o esperado. Está no `TODO.md` com dono e motivo. O teste deve nascer junto com o desenho do aviso.

## revisor-geral · 2ª rodada · APROVADO · 2026-12-23 05:11:45 · `tasks/prd-chat-e-ferramentas-professor/5_task.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok. A única divergência declarada, a conversa que rola por dentro, está em `techspec.md` §9, em `cenarios.md` §3 e em `docs/interface.md`. As 14 fotos batem com a spec nos textos, no título no `h1` e na tela "Esta conversa não existe mais.".
Portão local: carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo)
Bloqueantes: nenhum

Minhas quatro recomendações da 1ª rodada:
- **Chave da conversa nova:** corrigida. `CONVERSA_NOVA` é vazia, e `/conversa/nova` não alcança o pedido guardado.
- **`FOCAR_A_CAIXA` pendente:** corrigida. A marca sai da memória na chegada ao Início, com teste de duas visitas.
- **"Arquivos previstos":** corrigida. A lista bate com a árvore.
- **Pedido do Início substituído e depois recusado:** o docblock foi acertado, e a perda sem aviso foi para o `TODO.md` com dono e motivo.

Recomendações:
1. **Comentário repetido.** Em `apps/web/src/areas/professor/assistente/Conversa.tsx`, as linhas 171 e 175 dizem a mesma coisa sobre quem volta ao pedido que falhou. Deixe na 175 só o que falta na 171: por que o cartão aberto fica de fora (`cartao === undefined`).
2. **Frase da spec mais ampla que o código.** `techspec.md` §9 ("A conversa à vista é a do endereço") diz que o "Tentar de novo" de uma conversa envia o `conversaId` dela.
   - Quando a consulta da execução falha depois do `202`, o pedido que saiu do Início é repetido com a mesma `chaveEnvio` e sem `conversaId` (`Conversa.tsx:137-140`).
   - O comportamento está certo, porque a chave repetida devolve a mesma conversa, e há teste. Falta uma frase na §9 com essa exceção, que a 14.0 vai ler.

## frontend-reviewer · 2ª rodada · APROVADO · 2026-12-23 05:12:15 · `tasks/prd-chat-e-ferramentas-professor/5_task.md`

VEREDITO: APROVADO

Tela vista: sim. Li as 14 fotos da vitrine (escola cheia e vazia) e 5 capturas de uma sonda ao vivo a 360 e 1366 px, com os estados de carregamento e de falha do envio. As capturas estão em `/tmp/claude-1000/s/815956742276/scratchpad/frontend-reviewer-r2/`.

Estados: ok.
- Carregando: "Carregando a conversa…", com a caixa à vista.
- Vazio: conversa inexistente oferece "Começar uma nova".
- Erro: envio recusado mostra o que fazer e o botão "Tentar de novo".
- Com dado: proposta, cartão e conversa.

Acessibilidade: ok.
- Ao voltar por "Voltar ao pedido" com o envio falho, o foco fica na caixa (`TEXTAREA`), nos dois tamanhos.
- Ao abrir o cartão, o foco vai para a seção da ferramenta.
- A conversa inexistente leva o foco à única ação.

Chromebook fraco: o diff desde a 1ª rodada não acrescenta dependência, imagem nem lista. A 1366 × 768 nenhuma página rola. Não refiz medição com throttling de rede ou CPU.

Celular: ok a 360 px.
- Sem rolagem horizontal.
- As duas opções da proposta aparecem inteiras acima da barra.
- O cartão abre pelo começo.
- "Tentar de novo" tem 44 px e fica acima da caixa.

Ação oficial protegida: sim. O diff não cria ato oficial. O cartão só gera depois do "sim" e com o formulário à vista.

Bloqueantes: nenhum. A 1ª rodada não exigiu correções. As três mudanças de tela desde então não mostraram regressão:
- o foco no pedido falho;
- o `md:scroll-mt-0` do cartão;
- o foco do Início sem turma confirmada, que conferi só pelo código e pelo teste.

Recomendações:
1. `apps/web/src/areas/professor/assistente/Conversa.tsx:227` e `:278`: a 1366 × 768, numa conversa com título, "Gerar atividade" abre meio coberto. O botão vai de 565 a 609 px e a barra começa em 590. A área rola e o Tab traz o botão à vista, por isso não bloqueia. A foto é `professora--professor-conversa-01a2a1c7-7f90-7402-a4b7-fc2510ec9fb7--button-name-Usar-a-ferramenta-Atividade--computador.png`, em `.processo/vitrine/`.
2. `e2e/professor-conversa.spec.ts:499`: `oCartaoAbreNoTopo` usa só `toBeLessThanOrEqual(8)`, então passa também se o cartão rolar além do topo (valor negativo). Comparar o valor absoluto fecha a brecha.
3. Fora desta tarefa, na casca: a 360 px a barra de baixo mostra "FERRAMEN…" e o topo corta o nome da escola em "Colég…".
