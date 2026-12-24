# Achados das revisões — `tasks/prd-chat-e-ferramentas-professor/6_task.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## privacy-guardian · 1ª rodada · APROVADO · 2026-12-23 14:23:15 · `tasks/prd-chat-e-ferramentas-professor/6_task.md`

VEREDITO: APROVADO

**Campos pessoais tocados:** nenhum campo novo e nenhuma migration. A tela passa a mostrar o título da conversa do professor, que pode trazer nome de aluno. Mostra também a data da última mensagem (só como grupo do dia) e o ano letivo, quando encerrado.

**Fora da tabela de dados do docs/lgpd.md:** nada. O título está na linha 70, com finalidade, retenção de 12 meses (de 3 a 24 por escola), o limite da troca de nome e "nunca visível à coordenação".

**DTO:** `resumoDaConversaSchema` é estrito, com `id`, `titulo`, `atualizadaEm`, `anoLetivo` e `somenteLeitura`. Não leva dono, mensagem nem execução.

**Autorização por objeto:** ok.
- `ConversaRepository.#daDona()` filtra escola, usuário, agente e conversa não apagada, tudo a partir da sessão.
- O cursor da lista não amplia o escopo.
- A leitura pelo id responde a colega, coordenação, aluno e outra escola igual ao inexistente (404). Na lista, coordenação e aluno recebem 404, e a colega e a outra escola só veem as próprias. Li esses casos em `assistente.int.test.ts` (cerca de 1552 a 1690); não os executei.
- A web não manda escola nem dono. A âncora só existe para o papel professor.

**Troca de pessoa ou de escola na mesma aba:**
- A lista fica só no cache em memória, que `resetQueries` esvazia em `main.tsx`. A API responde `no-store`.
- Há teste de unidade para a resposta atrasada. O e2e cobre a troca de escola e a segunda professora com a API real; li esses casos e não os executei.
- Rodei os testes de unidade de `conversas/` e da casca: 38 passaram.

**Logs:** limpos. Nada novo é logado. O endereço leva só o UUID, e o título da aba é "Conversas", sem o nome da conversa.

**Auditoria:** não se aplica. O professor lê a própria conversa. Apagar sem auditoria já é desvio declarado na Tech Spec §11.

**Envio externo:** nenhum novo. O envio ao Assistente é o mesmo, e a mudança só relê a lista depois do `202`.

**Seed/fixture:** sintético, nos testes e nas fotos.

**Fotos:** li as 21. A professora vê só os próprios títulos e o próprio nome. Não aparece matrícula, nota nem dado de aluno. A escola vazia mostra só a frase do vazio.

**Pergunta de fechamento:** a tarefa não muda a resposta. Não há dado guardado nem destino novo. Continua o limite já declarado no `docs/lgpd.md`: um apelido ou nome parcial de aluno no título escapa da troca de nome.

**Bloqueantes:** nenhum

**Recomendações:**
1. **Título de conversa à vista na tela projetada** (levar ao Joaquim).
   - **O que acontece:** a lista fica na lateral aberta de toda tela da professora a partir de 1024 px, inclusive em Turmas, aba Hoje. `docs/interface.md:430` diz que essa aba é projetada e que "nada nela diz o nome de um aluno".
   - **O risco:** o título nasce das primeiras 44 letras do pedido. Algo como "como ajudar a Maria com…" ficaria à vista da turma ao lado dessa aba. Produzem isso `apps/web/src/areas/professor/conversas/ListaDeConversas.tsx:27-29` e `apps/web/src/components/CascaDaEscola.tsx`, no `div` com `data-ancora-das-conversas`. A foto `professora--professor-nova-conversa--computador.png` mostra a lista fora da tela de conversa.
   - **Por que não bloqueia:** o RF2 pede a lista na lateral, e a Tech Spec §13 já aceita o risco "O título aparece no projetor", com "Renomear" como saída. Essa saída, porém, depende de a professora lembrar antes de projetar.
   - **Sugestão:** não preencher a âncora em Turmas, ou deixar a lista recolhida ali.
2. **Documentar esse risco.** Em `docs/interface.md`, 11.1 e na descrição da aba Hoje, dizer que a lateral aberta mostra títulos e que recolhê-la os esconde. Incluir o caso na lista de furos conhecidos do `docs/lgpd.md`.

## conformidade-reviewer · 1ª rodada · APROVADO · 2026-12-23 14:23:20 · `tasks/prd-chat-e-ferramentas-professor/6_task.md`

VEREDITO: APROVADO

**Caminhos de escrita em Nota:** nenhum nesta tarefa. O diff só toca `apps/web`, `e2e`, `docs` e a spec; não há mudança em `apps/api`, `apps/worker` nem `packages`. Todos com autor humano? Sim, nada mudou.

**Decisão autônoma sobre aluno:** ausente. A lista traz só título, data e ano da conversa da própria professora.

**Aprovação registrada:** ok. A tarefa não cria saída de IA. O título da conversa é um pedaço do que a professora escreveu, nunca texto de modelo (`packages/shared/src/assistente/conversa.ts:103-108`). "Nada chega à turma sem você aprovar" aparece no Início e nas conversas fotografadas, inclusive na de ano encerrado.

**Supervisão do tutor:** ok, não foi tocada. O aluno não tem a lista.

**Autonomia declarada e visível:** sim, não foi alterada.

**O que mais conferi**
- **Conversa do professor fora do alcance da coordenação (item 8):**
  - `listar_conversas` é `nunca` para rede, coordenador e aluno, e `proprio` só para o professor (`packages/shared/src/permissao/matriz.ts:294, 346, 398, 450`).
  - A API responde 404 à coordenação e ao aluno (`apps/api/src/assistente/assistente.int.test.ts:1668`).
  - Na casca, a âncora da lista só existe com `papel === 'professor'`, com teste (`apps/web/src/components/CascaDaEscola.test.tsx:680`).
- **D59:**
  - As conversas seguintes vêm só pelo botão; rolar não carrega.
  - O "Sair" fica à vista, a um clique, na lateral, no trilho a 600 px e na gaveta. Vi isso nas fotos.
- **D55 e D46:** nenhuma nota, conceito ou sugestão nas telas. "Rubrica da redação" é título escrito pela professora.
- **D45 e D64:** nenhum indicador, contagem ou alerta de uso do professor.
- **Selo de IA (item 4a):** está na conversa reaberta pela lista (`professora--conversa-aberta--computador.png`). Na de ano encerrado o código é o mesmo: `AIMessage` sempre assina, sem depender de `encerrada`.
- **Testes:** rodei os testes de unidade da lista, da casca, da navegação e do menu da pessoa: 89 passaram. Não rodei o e2e nem os de integração.

**Bloqueantes:** nenhum.

**Recomendações**
1. **Provar o selo na conversa de ano encerrado.** O "Contexto necessário" da tarefa pede isso.
   - O caso de `apps/web/src/areas/professor/assistente/Conversa.test.tsx:1702` confere só a frase de aviso. O selo é conferido apenas na conversa do ano em curso (`:779`).
   - Basta contar `[data-selo-ia]` por resposta naquele caso.
   - A foto `professora--conversa-de-ano-encerrado--computador.png` está sem mensagem nenhuma, então não mostra o selo. A semente da vitrine deveria ter ao menos uma resposta do Assistente.
2. **"Meus dados" ficou mais escondido na lateral da professora.**
   - A 1366 × 768 ele só aparece depois de rolar. A 1366 × 600 nada indica que há algo abaixo das conversas (`professora--conversa-aberta--1366x600.png`, produzido por `apps/web/src/components/CascaDaEscola.tsx`, bloco `temConversas`).
   - É o caminho dos direitos do titular. Não viola a D59, porque o "Sair" segue fixo e não há menu para abrir, mas vale um sinal de que a lateral continua.

## tenancy-guardian · 1ª rodada · APROVADO · 2026-12-23 14:23:32 · `tasks/prd-chat-e-ferramentas-professor/6_task.md`

VEREDITO: APROVADO

Tabelas verificadas: nenhuma tabela, migration, repository ou endpoint novo (`apps/api` e `packages` sem diff). A lista lê `thread_agente` e `ano_letivo`, as duas com `escolaId`. `thread_agente` tem `anoLetivoId`; a lista cobre todos os anos de propósito (RF4) e filtra por escola e dono.

Queries verificadas:
- `ConversaRepository.consultaDaLista`, `lista` e `resumo`: escola e usuário vêm do contexto autenticado (`#daDona()`), e o join com `ano_letivo` também casa `escola_id`.
- `GET /v1/assistente/conversas`: a query é `strictObject` só com `cursor` e `limite`, então `escolaId` ou `usuarioId` do cliente dá `ENTRADA_INVALIDA`. O cursor leva só data e id de posição e não amplia o escopo.
- No cliente, `conversasQueryOptions` não envia escola nem pessoa. A chave do cache não tem escola, mas `resetQueries` esvazia o cache em toda troca de sessão (`apps/web/src/main.tsx:35`).
- A coordenação e o aluno não montam a âncora nem fazem a leitura, e a API responde 404 a eles.
- Ids em UUID. Nenhuma consulta da camada de rede e nenhum `@Unscoped()` novo.

Teste de isolamento: presente e efetivo.
- **API** (`apps/api/src/assistente/assistente.int.test.ts`, já existente): o caso "no contexto de outra pessoa…" consulta a escola B com o mesmo `usuarioId` da dona e quebra sem a cláusula de escola. Quebra também sem a de dono, pelo caso da colega.
- **Tela** (novo, `e2e/professor-conversas.spec.ts:273` e `:300`): usa a API de verdade na troca de escola, com a leitura de A atrasada, e na troca de pessoa na mesma aba. O teste de unidade "a sessão que troca esvazia a lista" cobre o cache.
- **O que rodei:** as suítes de unidade da lista, da casca e da navegação, com 50 testes passando. O e2e e os testes de integração da API eu só li, não executei.

Bloqueantes: nenhum

Recomendações:
- `apps/web/src/api/chaves-do-professor.ts:8`: a chave da lista, `['assistente', 'conversa', 'lista']`, é a mesma que `conversaDoAssistenteQueryOptions('lista')` gera.
  - **Efeito:** com a lista em cache, `/professor/conversa/lista` lê as páginas da lista como se fossem mensagens, e `mensagensEmOrdem` lança erro (confirmei com uma sonda). A tela deveria responder como a de id inexistente.
  - **Por que não bloqueia:** é um defeito real, mas só ocorre com o endereço digitado à mão, e o dado é sempre da própria pessoa na escola ativa.
  - **Correção sugerida:** um segmento que não possa ser id de conversa, mantendo o prefixo, como `[...CONVERSA_QUERY_KEY, 'lista', 'todas']`, ou validar o UUID na rota.

## test-engineer · 1ª rodada · REPROVADO · 2026-12-23 14:24:35 · `tasks/prd-chat-e-ferramentas-professor/6_task.md`

VEREDITO: REPROVADO

**Cenários exigidos:** as 25 linhas da tabela de testes do `6_task.md`, contando à parte cada item separado por ponto e vírgula. Somam-se a subtarefa 6.5 ("depois de conversa nova, **mensagem**, renomear e apagar") e a linha de contexto sobre o selo de IA.

**Cobertos:** todos, menos os dois dos bloqueantes 2 e 3.
- Os seis arquivos de unidade da tarefa passam: 89 testes.
- `--faltando` devolve 4 linhas, as mesmas do documento, e os motivos escritos se sustentam.
- Não há `.skip`, teste comentado nem provedor pago.
- O recomeço usa a API de verdade, com a leitura da escola A segurada. O toque duplo é testado com a primeira leitura ainda no ar.
- Não rodei os e2e nem reapliquei as mutações. Os e2e foram auditados por leitura.

**Bloqueantes:**

1. **O toque em "Mostrar mais conversas" se perde quando a lista está sendo relida** (`apps/web/src/areas/professor/conversas/ListaDeConversas.tsx:104`).
   - **O que está errado:** com `fetchNextPage({ cancelRefetch: false })`, o toque se junta a qualquer leitura no ar, e não só à da página seguinte. A releitura acontece depois de todo `202`, de resposta, de renomear, de apagar e ao voltar à aba depois de 30 s.
   - **Prova:** sonda com a biblioteca do projeto, em `/tmp/claude-1000/s/523306712904/scratchpad/test-engineer-r1/toque-na-releitura.mjs`. As leituras foram `primeira, primeira`, o cursor nunca foi pedido, `isFetchingNextPage` ficou `false` e restou uma página só.
   - **Efeito:** em rede lenta, a professora toca e nada acontece, nem o "Carregando…". Pela leitura da linha 105, se a releitura trouxer uma conversa nova no topo, o foco pula para ela.
   - **Por que os testes não pegam:** os casos de toque duplo só cobrem a leitura da página seguinte.
   - **Correção:** o toque durante a releitura precisa trazer a página seguinte, sem perder a releitura (por exemplo, esperar a que está no ar e então pedir). O segundo toque continua sem gerar outro pedido. Criar o caso em `ListaDeConversas.test.tsx`: releitura presa, toque, soltar, cursor pedido uma vez e foco na primeira da página nova. Incluir o bloco de mutação.

2. **A mensagem enviada em conversa que já existe não tem teste de que a lista é relida** (`apps/web/src/areas/professor/assistente/Conversa.tsx:112`).
   - **O que está errado:** a troca para `useEnvioDaConversa()` nessa linha não tem caso nem bloco. O único e2e (`e2e/professor-conversas.spec.ts:233`) envia pelo Início, ou seja, por `Home.tsx:25`. A mutação de `memoria-do-professor.ts` também só fica vermelha por esse caminho.
   - **Consequência:** voltar a linha 112 para `sendPedidoDaConversa` não derruba nenhum teste. Nenhum teste de `Conversa.test.tsx` observa a leitura da lista.
   - **Correção:** com duas conversas na lista, enviar na segunda, deixar a execução sem resposta e afirmar que ela sobe para o primeiro lugar sem recarregar. Incluir um bloco que devolva `sendPedidoDaConversa` à linha 112.

3. **"Uma ação cheia" (lateral, trilho, página) não é provada** (`e2e/professor-conversas.spec.ts:147`, `:190` e `:230`).
   - **O que está errado:** `conferirATela(page, 0)` usa `acoesCheias` (`e2e/support/professor/conversa.ts:22`), que conta só `button` dentro de `main`. A ação da lista é "Nova conversa", que é um **link** e, na lateral e na gaveta, fica fora do `main`. Em `/conversas`, com uma conversa só, a lista não desenha botão nenhum.
   - **Consequência:** se "Nova conversa" ganhar a face cheia, os três casos seguem verdes. O comentário da linha 146 afirma o que o teste não mede.
   - **Correção:** contar também os links e olhar a lateral ou a gaveta além do `main`, ou afirmar a cor de fundo de "Nova conversa" nos três lugares. Incluir um bloco que troque `SECONDARY_LINK_CLASSES` por uma face cheia em `ListaDeConversas.tsx:126`.

**Recomendações:**
- **Selo de IA no ano encerrado:** a tarefa pede que ele se mantenha nas mensagens, mas nenhum caso o afirma ali. `Conversa.test.tsx:1703` confere só o aviso geral, e o selo por fala está provado na conversa do ano em curso (`:779`). Não bloqueia porque o desenho da fala não depende de `encerrada`. Basta uma asserção de `[data-selo-ia]` no caso de `:1702` ou em `e2e/professor-conversa-gerir.spec.ts:94`.
- **Foto do ano encerrado:** `.processo/vitrine/professora--conversa-de-ano-encerrado--computador.png` mostra uma conversa sem mensagem, então não serve para conferir o selo. Vale semear uma resposta do Assistente.
- **Parâmetro sem uso:** `minutosAtras`, em `e2e/professor-conversas.spec.ts:25`, nunca é passado. Tirar, ou usar no caso do bloqueante 2.
- **"Arquivos previstos":** lista `itens-da-lateral.tsx` e `e2e/casca-no-celular.spec.ts` como alterados, e nenhum dos dois mudou.

## infra-guardian · 1ª rodada · REPROVADO · 2026-12-23 14:24:38 · `tasks/prd-chat-e-ferramentas-professor/6_task.md`

```
VEREDITO: REPROVADO
Caminho quente tocado: nenhum (só leitura: a tela do professor ganha um GET por abertura e dois por mensagem enviada)
Rate limit: ok
Fila e prioridade: ok (não muda; nada demorado em request)
Concorrência: corrida em apps/web/src/areas/professor/conversas/ListaDeConversas.tsx:104
Índice e paginação: ok (thread_agente_lista_idx, cursor de 30, EXPLAIN com a escola fora da estatística já existe)
Degradação de IA: não se aplica
Migration: não se aplica
Métrica e alerta: ok (rota existente, sem código novo no servidor)
```

**Bloqueantes**

1. `apps/web/src/areas/professor/conversas/ListaDeConversas.tsx:104-105`: o toque em "Mostrar mais conversas" se perde quando coincide com uma releitura da lista.

   **O que está errado**
   - **Toque durante a releitura.** `fetchNextPage({ cancelRefetch: false })` entra em qualquer leitura no ar, e não só na da página seguinte. A página seguinte não é pedida, o botão não muda para "Carregando…" e não aparece erro.
   - **Foco no lugar errado.** `lida.data` é o da releitura, então o foco vai para a conversa que acabou de nascer no topo. Isso contraria `cenarios.md` §3, linha "Lista, mais", e `docs/interface.md` 11.1.
   - **Ordem inversa.** Uma invalidação que chega durante a busca da página seguinte cancela essa busca. O toque também se perde, sem aviso.
   - **Quando acontece.** Esta tarefa cria releituras no `202` e no fim de cada resposta, e a volta à aba depois de 30 s também relê. A releitura refaz todas as páginas carregadas em sequência, então a janela cresce com a rede lenta da escola e com as páginas abertas.

   **Como foi provado**
   - Primeira ordem, no componente real: depois do toque, os pedidos foram `[CAMINHO, CAMINHO]`, sem cursor. O rótulo seguiu "Mostrar mais conversas" e o foco foi para "Nasceu agora". Sonda: `/tmp/claude-1000/s/523306712904/scratchpad/infra-guardian-r1/engolido.test.tsx`.
   - Ordem inversa, só no cliente de consultas, sem a tela: ficou uma página e nenhum erro. Sonda: `sonda.mjs`, na mesma pasta.

   **Correção exigida**
   - O toque dado com a releitura no ar espera ela terminar e então pede a página seguinte, com "Carregando…" desde o toque.
   - A busca da página seguinte cancelada por uma invalidação é refeita, ou a invalidação espera por ela.
   - O segundo toque continua sem gerar outro pedido.
   - O conjunto `antes` é calculado depois da releitura, para o foco ir à primeira conversa da página nova.
   - Só trocar para `cancelRefetch: true` não resolve. Na sonda, a releitura foi cancelada e a conversa recém-criada ficou fora da lista.
   - Dois testes em `ListaDeConversas.test.tsx`, com ordem forçada: invalidação antes do toque e invalidação durante a busca. Cada um confere os cursores pedidos, as linhas na tela e o foco.

**Recomendações**

- Cada mensagem relê a lista duas vezes, com todas as páginas carregadas: 10 páginas dão 20 GETs. Isso gasta o limite por usuário da própria professora. Avaliar reler só a primeira página, ou voltar a ela, no `202` e na conclusão.
- O `carga-login` já exercita `/v1/semana` como leitura de abertura do professor. Incluir ali `GET /v1/assistente/conversas`, ou registrar em `docs/infra.md` por que fica de fora. A consulta é leve e indexada.

Os testes unitários da lista e da casca passaram (69). Não rodei o e2e. Das fotos, abri 7: conversa aberta (computador e 1366×600), ano encerrado, `/conversas` no celular, `/conversas` da escola vazia, a gaveta e o trilho a 900×600.

## revisor-geral · 1ª rodada · REPROVADO · 2026-12-23 14:24:54 · `tasks/prd-chat-e-ferramentas-professor/6_task.md`

VEREDITO: REPROVADO

**Escopo:** respeitado. As sete subtarefas estão feitas e nada invade a 7.0, a 11.0 ou a 15.0.

**Aderência à Tech Spec:** ok. O pé do professor está na `techspec.md` §9 e no `cenarios.md` §7. O vão de 8 px do trilho está declarado como medida, no `6_task.md` e em `docs/interface.md` 11.1.

**Portão local:** carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo).

## Bloqueantes

**1. `apps/web/src/areas/professor/conversas/ListaDeConversas.tsx:101-107`: "Mostrar mais conversas" perde o toque, e o foco pode ir à conversa errada, quando a lista está sendo relida.**

**Causa:** com `fetchNextPage({ cancelRefetch: false })`, o TanStack devolve a promessa de qualquer leitura no ar, não só a da página seguinte. Se a leitura no ar é uma releitura, a página seguinte não é pedida.

**Quando acontece:** em uso normal.
- A lista é relida no `202`, na resposta do Assistente, ao renomear e ao apagar.
- Também é relida ao abrir a gaveta ou `/conversas` com a leitura de mais de 30 s (`staleTime`).
- Com várias páginas carregadas, a releitura lê todas em sequência, e a janela cresce na rede lenta da escola.

**Sonda** com o componente de verdade e uma releitura presa no ar no momento do toque:
- **O toque se perde:** saem só duas chamadas, as duas a `/v1/assistente/conversas`, e nenhuma com `cursor`. O botão segue "Mostrar mais conversas", sem "Carregando…" nem erro.
- **O foco vai ao lugar errado:** se a releitura traz uma conversa nova no topo, o foco pula para ela. O `find(!antes.has)` a toma por "a primeira que chegou". Isso contraria o `cenarios.md` §3 ("o foco vai à primeira conversa nova"), o `docs/interface.md` 11.1 ("a primeira que chegou") e a 6.4.

**Correção exigida:**
- O toque durante uma releitura tem de acabar pedindo a página seguinte, uma vez só, e o foco tem de ir à primeira conversa dessa página.
- O segundo toque durante a leitura da página seguinte continua sem pedir outra vez.
- A releitura não pode se perder. Testei trocar por `if (consulta.isFetchingNextPage) return` com `fetchNextPage()` padrão. A página vem, o foco acerta e os 14 casos atuais passam, mas a releitura é cancelada e a conversa nova não entra na lista.
- Uma saída, que não testei: esperar a releitura no ar terminar, calcular `antes` depois dela e só então pedir a página seguinte.
- Acrescentar um caso em `ListaDeConversas.test.tsx` com a releitura presa e uma conversa nova no topo. Ele confere a chamada com `cursor`, a conversa nova na lista e o foco na primeira da página seguinte. O caso "enquanto as seguintes vêm…" não cobre isso, porque ali a leitura no ar já é a da página seguinte.

## Recomendações

- **`apps/web/src/api/chaves-do-professor.ts:8`:** a chave `[…, 'lista']` tem a mesma forma de `[…, conversaId]`, e `/professor/conversa/lista` lê a entrada da lista. O `tenancy-guardian` já confirmou o defeito. Vale corrigir na mesma rodada, com um segmento que não possa ser id.
- **`6_task.md`, "Arquivos previstos":** `apps/web/src/components/itens-da-lateral.tsx` e `e2e/casca-no-celular.spec.ts` constam como alterados e não têm diff. Tirar as duas linhas.
- **Foto `professora--conversa-de-ano-encerrado--computador.png`:** a conversa não tem mensagem, então não mostra o selo de IA que o "Contexto necessário" pede. Semear uma resposta do Assistente nela.
- **Foto `professora--conversa-aberta--computador.png` (`ListaDeConversas.tsx:131`):** a conversa aberta aparece cortada na borda da lista. Da quinta em diante ela fica fora da vista, sem nada que mostre qual está aberta. Considerar rolar a lista até a que tem `aria-current` ao abrir.

## frontend-reviewer · 1ª rodada · AJUSTES NECESSÁRIOS · 2026-12-23 14:25:10 · `tasks/prd-chat-e-ferramentas-professor/6_task.md`

VEREDITO: AJUSTES NECESSÁRIOS

Tela vista: sim (21 fotos da vitrine, cheia e vazia, e 5 minhas, a 1366 × 657, a 360 × 640 e nos estados de erro e carregando)

Estados: ok. Carregando, vazio, erro e com dado aparecem direito na lateral. A falha na segunda página e o "Tentar de novo" estão no código e nos testes de unidade.

Acessibilidade: ok, pelo código e pelos e2e (não rodei a suíte). As linhas têm 44 px, `aria-current` e grupos rotulados. O foco vai à primeira conversa nova e o anel não é cortado na rolagem. O selo "IA" continua na conversa de ano encerrado, porque `AIMessage` não depende de `encerrada`.

Chromebook fraco: ok. A área da lista vem por `lazy()`, só é lida quando está à vista, traz 30 por vez e só pelo botão. Não precisa de virtualização nesse volume.

Celular: ok. A lista está na gaveta, a barra de baixo segue com quatro lugares e nada da tarefa rola de lado a 360 px.

Ação oficial protegida: sim (a tarefa não cria ação oficial).

Bloqueantes:

1. `apps/web/src/components/CascaDaEscola.tsx:90` e `:109-113`: o nome da professora e o avatar aparecem cortados ao meio no pé da lateral, e o papel some.
   - **Onde se vê:** em toda tela do professor a 1366 × 768. Por exemplo, em `.processo/vitrine/professora--professor-nova-conversa--computador.png`, `professora--professor-conversas--computador.png` e `vazia--professora--professor-conversas--computador.png`. Na vazia há cerca de 150 px em branco logo acima do nome cortado. Também aparece nos estados de erro e carregando.
   - **Medida:** o nome vai de y=662 a 702, e a área que rola termina em y=688.
   - **Causa:** a âncora das conversas fica no mínimo (`min-h-64`), e o bloco da pessoa começa uns 40 px antes do fim da área visível.
   - **O que não muda:** a decisão de o bloco ir para o que rola (`cenarios.md` §7) continua valendo. Ela não prevê fatiá-lo.
   - **Correção exigida:** o fim da área que rola não pode passar pelo meio do bloco da pessoa. A 1366 × 768 ele aparece inteiro ou fica todo abaixo da dobra.
   - **Caminho sugerido:** envolver marca, escola, navegação e âncora num bloco com `min-h-full shrink-0` em janela baixa (`[@media(max-height:1023px)]`). A lista ganha a altura que sobra, o corte cai na divisória e, em janela alta, o pé fica onde estava.
   - **Teste:** um caso em `e2e/professor-conversas.spec.ts` medindo o bloco contra a área que rola, a 768 de altura.

Recomendações:
- **Conversa aberta na lista:** ela não é rolada para dentro da vista (`ListaDeConversas.tsx`, `LinhaDaConversa`). Em `professora--conversa-aberta--computador.png` a linha acesa está pela metade, e a 600 px de altura não aparece.
- **Pista de "há mais abaixo":** com a lista, "Meus dados", "Rever a introdução" e a Aparência ficam fora da vista a 768 e a 657, sem nada que o indique.
- **Gaveta baixa:** a 360 × 640 sobra uma fatia do ícone de "Rever a introdução" acima do "Sair". A correção do bloqueante deve valer também ali.
- **Ícone "Conversas" no trilho:** o fundo azul-claro (`navigation.ts`, `familia: 'azul'`) faz o item parecer selecionado em Início. Outra família de cor resolve.
- **Erro na lateral:** o "Tentar de novo" laranja cheio disputa com a ação principal da tela (regra 50, item 9). Vale uma variante secundária ali.
- **Selo "IA" no ano encerrado:** o caso em `e2e/professor-conversa-gerir.spec.ts:94` não afirma o selo, que o contexto da tarefa pede. A conversa de 2025 da vitrine não tem mensagens, então a foto também não o prova.
- **Teclado:** há até 30 paradas de Tab, ou mais depois de "Mostrar mais", entre "Criados" e "Meus dados" ou "Sair". Vale um atalho para pular a lista.
- **Anterior à tarefa, para registrar:** a 360 px a barra de baixo mostra "FERRAMEN..." (`BarraDeBaixo.tsx`, sem mudança em relação à `develop`).

As minhas fotos e a sonda estão em `/tmp/claude-1000/s/523306712904/scratchpad/frontend-reviewer-r1/`. A sonda só entrou como a professora da vitrine e interceptou a leitura da lista no navegador. Não editei nenhum arquivo do repositório.

## privacy-guardian · 2ª rodada · APROVADO · 2026-12-23 20:11:12 · `tasks/prd-chat-e-ferramentas-professor/6_task.md`

VEREDITO: APROVADO

**Campos pessoais tocados:** nenhum campo novo, migration ou DTO. O diff da rodada só toca `apps/web`, `e2e`, `docs` e a tarefa. A tela continua mostrando o título da conversa da própria professora, que pode trazer nome de aluno.

**Fora da tabela de dados do docs/lgpd.md:** nada. O título está na linha 70, com o aviso de que pode trazer nome de aluno.

**Autorização por objeto:** ok, sem mudança na API.
- **Chave da lista:** agora é `[..., 'lista', 'todas']`, em `apps/web/src/api/chaves-do-professor.ts`. O endereço `/professor/conversa/lista` deixou de ler as páginas da lista como se fossem uma conversa, e há teste disso.
- **Laço de "Mostrar mais"** (`pedirAsSeguintes`, em `ListaDeConversas.tsx`): testei com uma sonda a troca de sessão com a página seguinte da pessoa A ainda no ar. Usei três situações para a pessoa B: sem mais páginas, com mais páginas e com falha na leitura. Nenhum título de A ficou na tela, e o cursor de A não foi pedido de novo.

**Logs:** limpos. Nada novo é logado.

**Auditoria:** não se aplica. A professora lê a própria conversa.

**Envio externo:** nenhum novo.

**Seed/fixture:** sintético, nos testes e nas fotos.

**Fotos:** li as 23. A professora vê só os próprios títulos e o próprio nome. Não aparece matrícula, nota nem dado de aluno. No trilho, os títulos só aparecem na página "Conversas". A escola vazia mostra só a frase do vazio.

**Testes:** rodei as unidades de `conversas/`, da casca e de `Conversa.test.tsx`, e as 137 passaram. O e2e eu só li no diff, não executei.

**Correções da rodada anterior:** nenhuma era exigida. Das minhas recomendações, `docs/interface.md` passou a dizer, na aba Hoje e na 11.1, que a lateral aberta mostra os títulos e que recolhê-la os esconde. Isso confere com o código: sem a lateral aberta não há âncora, e a lista não é lida ali.

**Pergunta de fechamento:** a tarefa não muda a resposta. Não há dado guardado nem destino novo.

**Bloqueantes:** nenhum

**Recomendações:**
1. **Título à vista na tela projetada** (levar ao Joaquim). O risco está documentado e aceito na Tech Spec, mas evitá-lo ainda depende de a professora lembrar de recolher a lateral antes de projetar a aba Hoje. Não preencher a âncora em Turmas, ou deixar a lista recolhida ali, resolveria sem depender dela.
2. **Lista de furos do `docs/lgpd.md` (seção 4).** O caso do título projetado ainda não está lá. Vale incluir, com "recolher a lateral" e "Renomear" como defesas atuais.

## conformidade-reviewer · 2ª rodada · APROVADO · 2026-12-23 20:11:18 · `tasks/prd-chat-e-ferramentas-professor/6_task.md`

VEREDITO: APROVADO

**Caminhos de escrita em Nota:** nenhum nesta tarefa, que não altera `apps/api`, `apps/worker` nem `packages/`. A busca por escrita direta em tabela de nota em `apps`, `packages` e `tools` não achou nenhuma. — todos com autor humano? sim (nenhum caminho novo)
**Decisão autônoma sobre aluno:** ausente
**Aprovação registrada:** ok. A lista só lê e abre conversas. O aviso "Nada chega à turma sem você aprovar" segue no Início e na conversa, no computador e no celular.
**Supervisão do tutor:** ok, a tarefa não toca o Tutor. A conversa listada é a do professor com o Assistente. A API filtra por escola e por dona (`apps/api/src/assistente/conversa.repository.ts:61-71`), e a coordenação e o aluno não têm a lista.
**Autonomia declarada e visível:** sim, sem alteração
**Bloqueantes:** nenhum

**O que conferi no diff da rodada 2**
- **Correções exigidas:** não havia nenhuma da rodada 1. Os arquivos em disco são idênticos ao diff que recebi.
- **D59, uso excessivo:** as conversas seguintes só vêm pelo botão. O laço `pedirAsSeguintes` (`ListaDeConversas.tsx:89-95`) nasce do toque e para quando chega uma página; o teste confirma uma página por toque.
- **D59, sair:** o "Sair" aparece fixo na lateral, na gaveta e no trilho, inclusive a 600 px de altura. Abaixo de 1024 px de altura, "Meus dados" fica depois da dobra na lateral e na gaveta. Chega-se a ele rolando, sem clique a mais.
- **D58, selo "IA":** aparece no Início e na resposta do Assistente nas fotos. Na conversa de ano encerrado, o teste novo cobra os três selos (`Conversa.test.tsx:1708`).
- **D55:** nenhuma foto mostra nota, conceito ou sugestão de nota. "Rubrica da redação" é título de conversa sobre rubrica, que é permitida.
- **Regra 70, itens 8 e 9:** a lista não traz contagem de uso nem indicador de professor.
- **Títulos na tela projetada:** `docs/interface.md` agora diz que o título pode trazer nome de aluno e que recolher a lateral o esconde.
- **Testes:** rodei os de `conversas/` e `Conversa.test.tsx`, e os 118 passaram. Não rodei os e2e.

**Recomendações**
1. A foto `.processo/vitrine/professora--conversa-de-ano-encerrado--computador.png` mostra uma conversa sem mensagens. O selo "IA" nesse estado está provado só pelo teste. Vale dar ao dado sintético da vitrine ao menos uma resposta do Assistente nessa conversa.
2. O aviso de que a lateral mostra os títulos na tela projetada está só na documentação. Vale levá-lo à introdução do professor ou à orientação de uso, porque a professora não lê `docs/interface.md`.

## tenancy-guardian · 2ª rodada · APROVADO · 2026-12-23 20:11:20 · `tasks/prd-chat-e-ferramentas-professor/6_task.md`

VEREDITO: APROVADO

**Tabelas verificadas:** nenhuma tabela nova e nenhuma migration. Sem mudança em `apps/api`, `apps/worker` ou `packages` em relação ao `HEAD`.

**Queries verificadas:**
- **Servidor, `ConversaRepository.lista`:** não mudou. Escola e dono vêm da sessão (`#daDona()`). O cursor do cliente só carrega data e id, e soma-se ao filtro de escopo em vez de substituí-lo.
- **Web, `conversasQueryOptions`:** o cliente manda só `cursor`, sem `escolaId`.
- **Chave da lista:** agora é `['assistente','conversa','lista','todas']`. Continua sob o prefixo invalidado e não coincide com a chave de uma conversa. O `resetQueries` global da troca de sessão a alcança.
- **Laço `pedirAsSeguintes`:** reproduzi o laço numa sonda com a biblioteca instalada, trocando da escola A para a B com o pedido das seguintes no ar. O cursor de A não foi enviado com a sessão de B, nenhum item de A apareceu na lista de B, e o laço terminou. A sonda não monta o componente.

**Teste de isolamento:** presente e efetivo.
- **API:** `apps/api/src/assistente/assistente.int.test.ts:1552`, `:1565` e `:1660` falhariam sem o filtro de escola ou de dono. Não mudaram, e não os executei nesta rodada.
- **Web:** `e2e/professor-conversas.spec.ts` cobre a troca de escola com a leitura de A atrasada e a troca de pessoa na mesma aba, com banco real. Li os casos, sem executá-los.
- **Unidade:** `ListaDeConversas.test.tsx` passou inteiro (19 de 19), incluindo o caso novo da chave da lista.

**Correções exigidas na rodada 1:** nenhuma.

**Bloqueantes:** nenhum

**Recomendações:**
- `apps/web/src/areas/professor/conversas/ListaDeConversas.tsx:87`: na sonda, com o toque em "Mostrar mais conversas" ainda pendente na troca de escola, o laço segue na escola nova e pede a segunda página dela sem ninguém ter tocado. Não vaza nada, porque sessão e cursor são os da escola nova. Vale encerrar o laço quando a consulta for esvaziada.
- `e2e/professor-conversas.spec.ts`, caso "trocada a escola…": cobre só a primeira leitura atrasada. Falta a variante com a segunda página de A no ar durante a troca, que é o caminho que esta rodada mudou.

## frontend-reviewer · 2ª rodada · APROVADO · 2026-12-23 20:12:05 · `tasks/prd-chat-e-ferramentas-professor/6_task.md`

VEREDITO: APROVADO

Tela vista: sim (25 fotos lidas, cheia e vazia)

**Correção da rodada 1: feita.** A 1366 × 768 o nome, o avatar e o papel não aparecem mais cortados. O bloco da pessoa fica todo abaixo da dobra e aparece inteiro quando se rola a lateral (`professora--lateral-rolada-ate-o-fim--computador.png`). Na gaveta a 800 e a 640 de altura acontece o mesmo. O caso pedido está em `e2e/professor-conversas.spec.ts`, medindo a 1100, 768 e 600 px e na gaveta a 360 × 640. Li o teste, mas não o rodei.

**Estados:** ok. Com dado e vazio vistos nas fotos; carregando e erro conferidos pelo código, sem mudança nesta rodada além do rótulo "Carregando…" do botão.

**Acessibilidade:** ok. Depois de "Mostrar mais conversas", o foco vai à primeira conversa da página nova, mesmo com uma releitura no meio. O ícone roxo de "Conversas" no trilho se lê bem, aberto e fechado.

**Chromebook fraco:** ok. Nenhuma dependência nova, e a lista só busca mais pelo botão.

**Celular:** ok. A 360 px não vi rolagem horizontal nem alvo pequeno, e os títulos longos terminam em reticências.

**Ação oficial protegida:** sim. O diff não altera nenhuma ação oficial.

**Bloqueantes:** nenhum.

**Recomendações:**
1. **Faixa estreita acima de 1024 px de altura** (`apps/web/src/components/CascaDaEscola.tsx:88`).
   - Pelas medidas das fotos, a 1024 px o bloco da pessoa cabe com cerca de 1 px de folga, com o nome da escola em duas linhas.
   - Com o nome em três linhas, ou com o seletor de duas escolas mais alto, ele voltaria a ser cortado entre 1024 e cerca de 1050 px.
   - É cálculo, não medição, e não afeta o 1366 × 768. Subir o limite para `max-height:1079px` resolve.
2. **Nada indica que há mais abaixo da dobra.** Na escola vazia a 768 px sobra espaço em branco acima do "Sair" (`vazia--professora--professor-conversas--computador.png`), sem sinal de que "Meus dados" e a Aparência estão mais abaixo. É consequência da decisão registrada; vale olhar na validação.
3. **Foco quando o botão some** (`apps/web/src/areas/professor/conversas/ListaDeConversas.tsx:120-140`). Se a releitura disser que não há mais conversas, o botão sai e o foco cai no `body`. Levar o foco à última conversa da lista.
4. **Pedido com a lista já fechada** (mesmo arquivo, `:99-105`). Pela leitura do código, fechar a gaveta durante "Mostrar mais" cancela o pedido, e o laço o refaz uma vez sem ninguém olhando. O laço termina, mas pode parar quando a lista é desmontada.

## infra-guardian · 2ª rodada · APROVADO · 2026-12-23 20:12:23 · `tasks/prd-chat-e-ferramentas-professor/6_task.md`

```
VEREDITO: APROVADO
Caminho quente tocado: nenhum (só leitura na tela do professor; o diff não toca servidor, fila, IA nem migration)
Rate limit: ok
Fila e prioridade: ok
Concorrência: protegida
Índice e paginação: ok
Degradação de IA: não se aplica
Migration: não se aplica
Métrica e alerta: ok (rota existente, sem código novo no servidor)
Bloqueantes: nenhum
```

**Correções exigidas na 1ª rodada, em `apps/web/src/areas/professor/conversas/ListaDeConversas.tsx:89-127`: todas feitas**

- **Toque com a releitura no ar:** a sonda da 1ª rodada, que falhava, agora passa. O botão diz "Carregando…" desde o toque, os pedidos são `[lista, lista, ?cursor=c1]` e o foco vai para "Segunda pagina".
- **Releitura no meio do pedido:** a página seguinte é pedida de novo e chega. Com quatro invalidações seguidas e dois toques, entrou uma página só.
- **Segundo toque:** não gera outro pedido.
- **`antes`:** é calculado sobre as páginas já relidas.
- **Testes:** os dois exigidos existem e conferem cursores, linhas e foco. Há mais dois, para a releitura que falha e para a lista sem mais páginas.

**O laço novo termina**

- Com a releitura e a página seguinte falhando, ele para em "Tentar de novo", depois da repetição automática de cada leitura.
- Depois do "Sair", `authedRequest` barra a chamada antes da rede (`apps/web/src/api/sessao.ts:522`, conferido só por leitura).

**Recomendações**

1. **Troca de escola com o pedido no ar** (`ListaDeConversas.tsx:89-95`): se a lista continua montada quando o cache é esvaziado, o laço segue na escola nova. Na sonda, ele pediu a segunda página de B sem ninguém tocar e levou o foco para ela. Não há vazamento, porque o token já é o da escola nova. Basta encerrar o laço quando a consulta foi esvaziada.
2. **Desmontagem com o pedido no ar** (mesmo trecho): sair da tela gera mais um GET da mesma página, que antes era só cancelado. Encerrar o laço na desmontagem evita isso.
3. **Da 1ª rodada, ainda aberta:** cada mensagem relê a lista duas vezes, com todas as páginas carregadas. Avaliar reler só a primeira página.
4. **Da 1ª rodada, ainda aberta:** incluir `GET /v1/assistente/conversas` no `carga-login`, ou registrar em `docs/infra.md` por que fica de fora.

Rodei os testes unitários da lista e da casca (43, todos passaram) e as sondas, que estão em `/tmp/claude-1000/s/523306712904/scratchpad/infra-guardian-r2/sonda.test.tsx` e `/tmp/claude-1000/s/523306712904/scratchpad/infra-guardian-r2/engolido.test.tsx`. Não rodei o e2e nem os blocos de mutação. Das fotos, abri duas: `/professor/conversas` no celular e a conversa aberta no computador.

## test-engineer · 2ª rodada · APROVADO · 2026-12-23 20:12:42 · `tasks/prd-chat-e-ferramentas-professor/6_task.md`

VEREDITO: APROVADO

Rodei os 7 arquivos de unidade afetados: 188 testes passaram. Os e2e eu li e não rodei; para eles me apoio no portão da tarefa.

**Correções da rodada 1**

1. **O toque durante a releitura: feita.**
   - `pedirAsSeguintes` espera a leitura que está no ar e só então pede o cursor (`ListaDeConversas.tsx:89-95`).
   - Quatro casos novos cobrem a releitura antes do pedido, durante o pedido, a que falha e a que diz que não há mais páginas. Eles afirmam a sequência exata de chamadas, os títulos em ordem e, quando há página nova, o foco.
   - A conversa que a releitura põe no topo não recebe mais o foco, e há bloco de mutação para isso.
   - Confirmei com sondas fora da árvore. O laço termina com dois toques, com três releituras seguidas, com a sessão trocada no meio, com a gaveta fechada e com falha dupla.
   - Na troca de sessão por `resetQueries`, que é a que o produto usa, nada da pessoa anterior volta ao cache.
2. **Mensagem em conversa que já existe: feita.** O e2e tem duas conversas, envia na segunda e deixa a execução sem resposta, então só o `202` pode fazer a lista ser relida. O bloco devolve `sendPedidoDaConversa` a `Conversa.tsx:112`.
3. **Ação cheia: feita.** `semFaceCheia` mede a cor de fundo do link "Nova conversa" na lateral, na página e na gaveta. As três cores de `FACES_CHEIAS` são as que os outros e2e já usam para essas faces, e o bloco troca a classe pelo laranja.

**Cenários exigidos**
- Caminho feliz da lista e das páginas seguintes.
- Bordas:
  - releitura no meio do pedido;
  - falha na segunda página;
  - ano encerrado;
  - títulos iguais;
  - fronteira do dia em São Paulo.
- Permissão: coordenação e aluno sem a lista e sem a leitura.
- Isolamento: outra escola e outra pessoa na mesma aba.
- Concorrência: toque duplo e releitura simultânea.

**Cobertos:** todos. As cinco linhas novas da tabela têm o teste citado pelo nome, incluindo a chave da lista, o bloco da pessoa e o selo "IA" nas três respostas. Não há `.skip`, teste comentado nem provedor de IA. O recomeço no e2e usa a API de verdade.

**Bloqueantes:** nenhum.
- `!lida.hasNextPage` está sem bloco, mas o motivo escrito se sustenta: a ferramenta recusa bloco que estoura o prazo. O comportamento tem caso próprio (`ListaDeConversas.test.tsx:276`), que não termina sem o termo.

**Recomendações:**
- **Contagem do `--faltando`:** o documento diz "10 linhas", e a ferramenta hoje lista 8. `!lida.hasNextPage` e `itens.length > 0` já não saem na lista. Acertar o número em `6_task.md:133`.
- **Dois toques com a releitura no ar:** a sonda mostra um pedido só, mas nenhum teste da casa cobre a combinação. Basta um segundo clique no caso de `ListaDeConversas.test.tsx:223`.
- **Foco quando o botão some sem página nova:** no caso da linha 276, o botão que tinha o foco sai e nada o recebe. Vale decidir para onde ele vai, por exemplo a última conversa da lista, e afirmar isso no teste.
- **Gaveta fechada com o pedido no ar:** o laço refaz o pedido uma vez, com a lista já fora da tela. É inofensivo, e uma linha no comentário de `pedirAsSeguintes` evitaria a dúvida.

**Arquivos relevantes**
- `apps/web/src/areas/professor/conversas/ListaDeConversas.tsx`
- `apps/web/src/areas/professor/conversas/ListaDeConversas.test.tsx`
- `e2e/professor-conversas.spec.ts`
- `tasks/prd-chat-e-ferramentas-professor/6_task.md`
- Sondas: `/tmp/claude-1000/s/523306712904/scratchpad/test-engineer-r2/laco.mjs` e `/tmp/claude-1000/s/523306712904/scratchpad/test-engineer-r2/desmontada.mjs`

## revisor-geral · 2ª rodada · APROVADO · 2026-12-23 20:13:43 · `tasks/prd-chat-e-ferramentas-professor/6_task.md`

```
VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok
Portão local: carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo)
Bloqueantes: nenhum
```

**Correção exigida na 1ª rodada: feita.** Conferi com uma sonda sobre o componente de verdade e rede falsa:

| Situação | Resultado |
|---|---|
| Vários toques com a releitura no ar, e mais um durante a página seguinte | Um pedido só com `cursor`. A conversa nova entra na lista e o foco vai à primeira da página seguinte |
| Duas páginas na tela, releitura com conversa nova no topo, um toque | Relê as duas, pede só a terceira, e o foco acerta |
| "Tentar de novo" cancelado por uma releitura, com a seguinte falhando depois | O erro volta, o novo toque traz a página e o foco acerta |

Os casos novos de `ListaDeConversas.test.tsx` cobrem o que foi pedido: a releitura presa, a conversa nova no topo, a chamada com `cursor` e o foco. Não rodei o e2e. Nas fotos, a tela entrega o que o RF2 e o `cenarios.md` §3 descrevem, sem nada a mais.

**Recomendações**

1. **`apps/web/src/areas/professor/conversas/ListaDeConversas.tsx:89-95`: o laço sobrevive à troca de sessão e ao fechamento da gaveta.**
   - **Troca de escola ou de pessoa com "Mostrar mais" no ar:** depois do `resetQueries`, o laço pede sozinho a segunda página da lista nova e leva o foco a ela. A sonda registrou as chamadas `L`, `L?cursor=c1`, `L`, `L?cursor=cB`, com o foco em "da B 2".
   - **Lista desmontada com o pedido no ar:** o cancelamento vira mais um pedido. A sonda registrou `L`, `L?cursor=c1`, `L?cursor=c1`.
   - **Por que não bloqueia:** na sonda, nada da sessão anterior apareceu. A janela é estreita, e no segundo caso é um pedido a mais, sem repetição.
   - **Saída:** encerrar o laço quando a lista desmonta ou quando o cache é esvaziado, com um caso de `resetQueries` durante o pedido das seguintes.

2. **`tasks/prd-chat-e-ferramentas-professor/techspec.md` §9, "A lista":** o texto diz que abaixo de 768 px a lista é a página `/conversas`. O `cenarios.md` §3, a 6.2 e o código usam a gaveta. Alinhar a frase.

3. **`apps/web/src/components/CascaDaEscola.tsx`, `div` com `data-ancora-das-conversas`:** a 1366 × 600 só uma conversa aparece inteira antes de rolar a lateral (`professora--conversa-aberta--1366x600.png`). O e2e confere as duas linhas depois de `scrollIntoViewIfNeeded`, então não mostra isso. A 1366 × 657 as duas aparecem. Fica para o `frontend-reviewer` avaliar.

A sonda está em `/tmp/claude-1000/s/523306712904/scratchpad/revisor-geral-r2/sonda.test.tsx`, com a saída em `/tmp/claude-1000/s/523306712904/scratchpad/revisor-geral-r2/saida.txt`.
