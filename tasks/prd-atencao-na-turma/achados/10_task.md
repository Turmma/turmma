# Achados das revisões — `tasks/prd-atencao-na-turma/10_task.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## tenancy-guardian · 1ª rodada · APROVADO · 2026-12-05 05:32:33 · `tasks/prd-atencao-na-turma/10_task.md`

VEREDITO: APROVADO

Tabelas verificadas: nenhuma tabela nova nem migration nesta tarefa. A única mudança fora do `apps/web` é em `e2e/support/atencao-db.ts`: a semente agora devolve o `transferidoId`, e os inserts dela continuam com `escola_id` e `ano_letivo_id`.

Queries verificadas: esta tarefa não traz repository, query nem endpoint novos. O cliente novo em `apps/web/src/areas/professor/turmas/api/ficha.ts` chama `GET /v1/turmas/:id/alunos/:alunoId/ficha` só com `turmaId` e `alunoId` no caminho. Não manda `escolaId` no corpo nem na query string. Conferi o endpoint, que é da tarefa 5.0/6.0, em `apps/api/src/atividade/atencao/atencao.controller.ts:25-29`: recebe apenas os dois `@Param` validados por `IdPipe`, com a escola e o ano vindos do token. Os ids continuam UUID. O aluno aberto fica no estado da página, fora do endereço e do armazenamento do navegador. A troca de escola no seletor fecha a ficha via `aoTrocarDeSessao` (`AlunosDaTurma.tsx:126`, D87). A consulta usa `gcTime: 0`. Não há `@Unscoped()` nem leitura da camada rede.

Teste de isolamento: presente e efetivo. Os testes de servidor são anteriores a esta tarefa e continuam valendo, em `apps/api/src/atividade/atencao/atencao-isolamento.int.test.ts:257-321`:
- turma da escola B lida pelo token da A;
- `alunoId` de outra escola ou de outra turma;
- vínculo pendente, contestado ou encerrado.

Todos esses casos respondem o mesmo `NAO_ENCONTRADO`, e as leituras no repository com ids de B no contexto de A não acham nada. Do lado da tela, o caso de recomeço em `e2e/professor-sino.spec.ts:268-273` agora abre e fecha uma ficha antes da troca de professora. O caso da turma alheia em `e2e/professor-turma-alunos.spec.ts` ficou como estava.

Bloqueantes: nenhum

Recomendações:
- `e2e/professor-turma-alunos.spec.ts:298`: o controle do caso da turma alheia passou de `toEqual([turma.turmaId])` para `toContain(turma.turmaId)`. O controle continua provando que o vigia vê o pedido, mas a troca não tem justificativa escrita. Registrar por que a leitura de `/atencao` passou a sair mais de uma vez, ou voltar ao `toEqual`.
- Falta um e2e que abra a ficha com um `alunoId` de outra escola ou de outra turma pela tela. Ele confirmaria que o "não encontrado" aparece dentro do `Sheet` sem revelar que o aluno existe. O servidor já cobre esse caso, então fica como cobertura extra.

## infra-guardian · 1ª rodada · APROVADO · 2026-12-05 05:32:33 · `tasks/prd-atencao-na-turma/10_task.md`

VEREDITO: APROVADO
Caminho quente tocado: nenhum
Rate limit: ok
Fila e prioridade: ok
Concorrência: protegida
Índice e paginação: ok
Degradação de IA: não se aplica
Migration: não se aplica
Métrica e alerta: ok
Bloqueantes: nenhum
Recomendações:
- `apps/web/src/areas/professor/turmas/api/ficha.ts:13-15`: com `gcTime: 0` e a releitura padrão do TanStack ao voltar o foco à janela, cada vez que a ficha é reaberta ou a aba volta ao foco sai um novo `GET /v1/turmas/:id/alunos/:alunoId/ficha`. No uso de um professor por turma isso é pouco. Ainda assim, convém registrar no cenário de carga, quando a ficha entrar nele, quantas leituras se espera por professor por minuto. Os tetos que a 6.0 pôs na consulta (`atencao.controller.ts:25`) já limitam o custo de cada leitura.
- Como o assunto da 10.0 é a ficha, seria bom o e2e da ficha (`e2e/professor-turma-alunos.spec.ts`) conferir que abrir e fechar várias vezes não deixa leituras em paralelo. Hoje o `cancelRefetch: false` cobre só o botão "Tentar de novo".

A tarefa só mexe no `apps/web` e no `e2e`. Ela não cria rota, migration, job, chamada de modelo nem estado no servidor. A ficha usa o endpoint que veio na 6.0, faz uma leitura cada vez que é aberta, não fica repetindo a consulta sozinha e não grava nada. Por isso os itens de concorrência, fila, índice e IA não têm o que auditar nesta tarefa.

## privacy-guardian · 1ª rodada · APROVADO · 2026-12-05 05:32:43 · `tasks/prd-atencao-na-turma/10_task.md`

VEREDITO: APROVADO

A tarefa 10.0 só mexe na web. Ela mostra a ficha que a API já entregava desde as tarefas 5.0 e 6.0. Não cria campo novo, rota, tabela, log, envio de IA nem exportação.

**Campos pessoais tocados:** nenhum campo novo. A tela passa a mostrar o que `fichaDoAlunoResponseSchema` já trazia (`packages/shared/src/atividade/atencao.ts:94`), que é um `strictObject` com estes campos:
- id e nome do aluno;
- `saiuDaTurma` e `desde`;
- por habilidade, acertos e total;
- entregas, com situação, envio e correção;
- motivos de atenção;
- contestações, com título, questão, alternativa, situação e datas.

A contestação não traz texto livre do aluno.

**Fora da tabela de dados do docs/lgpd.md:** nada.

**Autorização por objeto:** ok, e não mudou nesta tarefa.
- A rota `GET /v1/turmas/:id/alunos/:alunoId/ficha` (`apps/api/src/atividade/atencao/atencao.controller.ts:25`) exige a guarda `turma_vinculada` e vínculo confirmado na turma (`ficha.service.ts:118`). Coordenação e aluno levam o mesmo 404.
- Na web, a ficha guarda o `turmaId` em que foi aberta e fecha quando a aba muda de turma (`apps/web/src/areas/professor/turmas/AlunosDaTurma.tsx:128`). Assim, ela não pede o aluno de uma turma na outra.

**Logs:** limpos. Os arquivos novos e o diff de `AlunosDaTurma.tsx` não têm `console` nem logger.

**Auditoria:** não se aplica. Aqui é o professor lendo um aluno da própria turma, e a regra 20, item 10, exige auditoria na leitura feita pela coordenação ou pela rede.

**Envio externo:** nenhum.

**Seed/fixture:** sintético. `e2e/support/atencao-db.ts` só passa a devolver o `transferidoId` de um aluno sintético.

**Fotos da tela:** em todas as fotos, cheia e vazia, computador e celular, só aparece dado sintético.
- O conteúdo é a escola "Colégio sintético da vitrine", os alunos "Ana/Bruno/Carla/Davi Sintético(a)" e "Aluno Sintético Téo d50f8268", e a professora "Professora Sintética Helena".
- A ficha aparece só para a professora da turma.
- Não há média, colega, Tutor, matrícula nem nota. O que aparece são acertos de correção aprovada, por exemplo "EF07MA01: 3 de 8".
- Exemplos olhados: `.processo/vitrine/professora--...-Bruno-Sintético-nth-0--computador.png` e `.processo/vitrine/vazia--...-Téo-d50f8268--celular.png`.

**Exposição no navegador (regra 50, item 7):**
- O aluno aberto fica no estado da página, nunca no endereço (`AlunosDaTurma.tsx:92`).
- `gcTime: 0` tira a ficha do cache quando ela fecha (`apps/web/src/areas/professor/turmas/api/ficha.ts:16`).
- `aoTrocarDeSessao` fecha a ficha quando a escola ou a pessoa muda (`AlunosDaTurma.tsx:126`).
- O e2e confere três coisas: o endereço não muda, nada vai a `localStorage` ou `sessionStorage`, e a ficha sai do cache ao fechar (`e2e/professor-turma-alunos.spec.ts`, primeiro caso da ficha). O `professor-sino.spec.ts` confere que a segunda professora na mesma aba não herda nada.
- A web não expõe o `QueryClient` no `window`. O e2e o acha pela árvore do React (`e2e/support/query-cache.ts`).

**Erro:** `ErrorState` aparece dentro do painel, com o texto padrão e sem nenhum dado no corpo. Quando a releitura falha, os números velhos saem da tela.

**Pergunta de fechamento:** a resposta não muda com esta tarefa. A ficha só monta dados que já estavam guardados, não cria nada que ainda não esteja no arquivo do titular e não envia nada para fora.

**Bloqueantes:** nenhum.

**Recomendações:**
- O botão "Abrir a ficha de <nome>" põe o nome do aluno no nome acessível do botão e no título do painel. Está certo para o professor da turma. Não reaproveitar `NomeQueAbreAFicha` em tela de coordenação ou de rede sem rever a matriz de visibilidade.
- Não há foto da ficha do aluno transferido ("Saiu da turma"). Ela só é provada pelo e2e e pelo teste de componente. Se a vitrine passar a chegar a ela, vale juntar a foto para confirmar que a tela mostra só o nome e "Saiu da turma".

## conformidade-reviewer · 1ª rodada · APROVADO · 2026-12-05 05:32:44 · `tasks/prd-atencao-na-turma/10_task.md`

VEREDITO: APROVADO
Caminhos de escrita em Nota: nenhum nesta tarefa. A ficha só lê, por `GET /v1/turmas/:id/alunos/:alunoId/ficha` em `apps/web/src/areas/professor/turmas/api/ficha.ts:12-14`. O diff não cria nenhum caminho de escrita em `Nota`, nem por interface, job, seed, importação ou webhook. Todos com autor humano? Sim, porque não há escrita nova.
Decisão autônoma sobre aluno: ausente. "Por que está em atenção" mostra os dois motivos de fato da D88, com o critério escrito. Não há conclusão, encaminhamento nem sugestão. A contestação aparece como fato, com texto neutro, sem cor de pendência ou de erro e sem frase que sugira consequência. Isso cumpre o que a 6.0 exigiu (`FichaDoAluno.tsx:169-180`, `textos-da-atencao.ts:95-114`).
Aprovação registrada: ok. A ficha não mostra nada que a IA tenha gerado. Os números vêm só de correção aprovada, como diz a linha da origem no alto. A correção que ainda não foi aprovada aparece como "Sem resultado: a correção espera a sua aprovação", sem número e sem nada que antecipe o resultado (`textos-da-atencao.ts:84-88`, `ficha.service.ts:71`). Isso respeita a D33 e a D56.
Supervisão do tutor: ok. O Tutor não aparece na tela, e o teste `FichaDoAluno.test.tsx:344-351` prova que não há Tutor, média, colega, nota, conceito nem pontuação no painel. O e2e `professor-turma-alunos.spec.ts:382` confere o `VOCABULARIO_DE_NOTA` com a ficha aberta.
Autonomia declarada e visível: não se aplica. Nenhum agente entra nesta tarefa e nada muda na governança.
Bloqueantes: nenhum.

O que vi nas fotos:
- Nas fichas de Bruno e de Ana (`P--button-name-Abrir-a-ficha-de-Bruno-Sintético-nth-0--computador.png` e as das contestações de Bruno e de Ana) só há acertos ("3 de 8", "Prova de frações, 05/12: 4 de 4"), envio e "Correção aprovada". Não há nota, conceito, média, posição nem comparação com colegas.
- A tabela "Por aluno" (`P--alunos-em-ordem-de-nome--computador.png`) segue em ordem de nome, sem controle de ordenação.
- A escola vazia (`V--button-name-Abrir-a-ficha-de-Aluno-Sintético-Téo-d50f8268-dialog-text-contesta-i-nth-1--celular.png`) diz "Sem correção aprovada nas suas disciplinas", sem "0 de 0".
- Nenhuma foto mostra inferência de humor, atenção ou comportamento do aluno (regra 70, item 7) nem métrica sobre o professor (item 8).
- Não há conteúdo que começa sozinho nem caminho de saída mais longo que o de entrada: o "Fechar" fica sempre visível no alto do painel (D59).

Recomendações:
1. `apps/web/src/areas/professor/turmas/textos-da-atencao.ts:52`: o título "Por que está em atenção" aparece também na ficha de quem não está em atenção, como mostra a foto de Téo na escola vazia, e soa como afirmação sobre o aluno. Não chega a ser rótulo nem inferência, por isso não bloqueia. Um título neutro, como "Motivos de atenção", acompanharia melhor o vazio "Nenhum motivo de atenção agora" (linha 53).
2. `apps/web/src/areas/professor/turmas/FichaDoAluno.test.tsx:349`: a expressão regular que proíbe vocabulário poderia incluir `aprovado|reprovado|recupera` no sentido de trajetória do aluno. Hoje "Correção aprovada" passaria e precisaria de exceção, então isso fica como cobertura extra para a validação.

Arquivos auditados:
- apps/web/src/areas/professor/turmas/FichaDoAluno.tsx
- apps/web/src/areas/professor/turmas/api/ficha.ts
- apps/web/src/areas/professor/turmas/textos-da-atencao.ts
- apps/web/src/areas/professor/turmas/AlunosDaTurma.tsx
- packages/shared/src/atividade/atencao.ts (contrato, só leitura)
- docs/interface.md (1.7, a ficha)

## frontend-reviewer · 1ª rodada · APROVADO · 2026-12-05 05:33:36 · `tasks/prd-atencao-na-turma/10_task.md`

VEREDITO: APROVADO

Tela vista: sim (24 fotos lidas, em 1366 px e 360 px, cheia e vazia). A ficha de quem saiu da turma não tem foto; conferi pelo código (`FichaDoAluno.tsx:70`) e pelo texto do e2e. Não rodei testes nem throttling nesta revisão.

Estados: ok.
- Com dado e vazio (cada seção diz o que não há) aparecem nas fotos.
- Carregando e erro, com "Tentar de novo", conferi pelo código (`FichaDoAluno.tsx:61-63`) e pelos nomes dos casos listados na tarefa.
- A releitura que falha tira os números.

Acessibilidade: ok pelo código.
- O nome é um `button` de 44 px com nome acessível "Abrir a ficha de <nome>".
- O `Sheet` é modal, prende o foco, fecha por Esc e por "Fechar" de 44 px.
- Os títulos seguem h2 e h3, e as listas têm rótulo.
- Ao fechar, o foco volta ao nome, com reserva no título da seção e depois em "Acesso dos alunos".
- O e2e tem um caso de axe com a ficha aberta.

Chromebook fraco: ok.
- É uma leitura só, abortada ao trocar de aluno, com `gcTime: 0`.
- A ficha vai no pedaço preguiçoso da aba.
- As listas têm teto, mas não são virtualizadas; no volume real de um aluno isso não pesa.

Celular: ok.
- Em 360 px a folha de baixo não tem corte nem rolagem lateral nas fotos.
- Textos longos quebram dentro do painel.
- Nada depende de hover.
- Nenhuma tela passa da janela em 1366 × 768. O PRD não traz RF de altura.

Ação oficial protegida: sim (a ficha é só leitura e não cria ação oficial).

Bloqueantes: nenhum.

Recomendações (caminhos a partir de ``):

1. **Foco no Safari e no iPhone** (`apps/web/src/areas/professor/turmas/AlunosDaTurma.tsx:267`). É inferência pelo código, não testei. O Safari não foca o botão no clique, então `useModalDialog` não saberia quem abriu. Ao fechar, o foco iria ao título da seção e a página poderia saltar numa lista longa. Chamar `evento.currentTarget.focus()` no `onClick`, antes de `aoAbrir`, resolve.
2. **Placar partido em 360 px** (`textos-da-atencao.ts:69`, foto da ficha de Bruno no celular). "lista 1, 05/12: 1 / de 4" quebra no meio do número. Usar espaço não separável em "1 de 4".
3. **Título contra o conteúdo** (`textos-da-atencao.ts:52`, ficha de Ana e de Téo). "Por que está em atenção" seguido de "Nenhum motivo de atenção agora" soa contraditório. "Atenção" serviria aos dois casos. O texto atual está fixado na spec.
4. **Linha da origem num caso de borda** (`textos-da-atencao.ts:51`). Ela diz "desde que o aluno entrou na turma", mas a techspec §4 ("Fixado na 5.0") diz que o acerto não é cortado pelo `desde`. Para quem saiu e voltou, a frase fica imprecisa sobre "Por habilidade". Vale a Mesa decidir o texto, pois o RF2 pede dizer de onde vem cada número.
5. **Ficha que descobre a saída do aluno** (`FichaDoAluno.tsx:70`). Quando ela responde "Saiu da turma" para um nome vindo de "Precisam de atenção", as listas por trás não são relidas. A senha provisória já faz essa releitura.
6. **Cabeçalho do painel com nome longo** (`apps/web/src/components/ui/overlays/Sheet.tsx:67`, peça já existente). Não há respiro vertical. Com o nome em duas linhas (foto de Téo no celular) já fica justo, e com três o texto deve encostar nas bordas. Um `py-2` resolve.
7. **Fora desta tarefa**: em 360 px a barra de baixo mostra "FERRAMEN..." e o topo corta o nome da escola ("Colég..."). Vale registrar para a casca.

## revisor-geral · 1ª rodada · APROVADO · 2026-12-05 05:33:38 · `tasks/prd-atencao-na-turma/10_task.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok
Portão local: carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo)
Bloqueantes: nenhum

**Escopo.** As subtarefas 10.1 a 10.6 estão feitas, e Hoje (11.0) não foi tocado. Três coisas ficaram fora dos arquivos previstos, e as três estão registradas na `techspec.md` §9 ("Fixado na 10.0") e no `cenarios.md` §4 e §4b, não só no `10_task.md`:
- o `refDoTitulo` em `Page.tsx`;
- o `formatDayAndMonth` em `format.ts`;
- o foco e o `cancelRefetch` em "Precisam de atenção", que eram recomendações da 9.0.

**Tech Spec.** A implementação segue a spec:
- a chave é `['desempenho','ficha',turmaId,alunoId]`, com `gcTime: 0`;
- o aluno aberto fica no `useState` da aba, nunca no endereço;
- trocar de sessão fecha a ficha (`aoTrocarDeSessao`, D87), e trocar de turma também, com o `setState` durante a renderização, em `AlunosDaTurma.tsx:128`. Ele não chega a montar a ficha com a turma nova;
- ao fechar, o foco volta ao nome, depois ao título da seção e por último ao título "Acesso dos alunos";
- a releitura que falha tira os números (`FichaDoAluno.tsx:63`).

**Fotos.** As fotos batem com a §9 e com o `docs/interface.md` 1.7, e usam os nomes do glossário:
- as quatro seções aparecem em ordem, com a linha da origem e "Prova de frações, 05/12: 4 de 4";
- a contestação aparece em texto neutro;
- na escola vazia, cada seção diz o que não há, sem "0 de 0";
- não há média, colegas, Tutor nem palavra de nota.

A ficha do transferido não tem foto, como o prompt avisa. Ela fica coberta pelo caso e2e com os acertos simulados (`e2e/professor-turma-alunos.spec.ts:398`), e essa escolha também está registrada na spec.

Recomendações:
- `apps/web/src/areas/professor/turmas/api/ficha.ts:12-16`: com `gcTime: 0` e a releitura padrão quando a janela volta ao foco, cada volta à aba com a ficha aberta lê a ficha de novo. O `infra-guardian` já registrou isso, e vale decidir explicitamente se é o que se quer (`refetchOnWindowFocus`).
- `apps/web/src/areas/professor/turmas/FichaDoAluno.tsx:60`: o `div` com `tabIndex={-1}` fica dentro do miolo do `Sheet`, que já tem `tabIndex={0}` (`Sheet.tsx:75`). São dois alvos de foco aninhados para a mesma região. Daria para levar o foco do "Tentar de novo" ao miolo do próprio `Sheet` e tirar o segundo.
- `apps/web/src/areas/professor/turmas/FichaDoAluno.tsx:80`: o apoio "Atividades desde que entrou na turma, em 05/12." repete o "desde que o aluno entrou na turma" da linha da origem, logo acima. Deixe só a data, ou só uma das duas frases.
- `tasks/prd-atencao-na-turma/10_task.md:103-105`: a linha "--faltando: 0 linhas (57 blocos, 0 motivos)" aparece duas vezes, e a seção "Recomendações sem aplicar" ficou vazia no fim.
- `docs/interface.md`: o parágrafo da ficha termina sem ponto ("…ou a turma fecha a ficha").

## test-engineer · 1ª rodada · APROVADO · 2026-12-05 05:34:06 · `tasks/prd-atencao-na-turma/10_task.md`

VEREDITO: APROVADO

**Cenários exigidos:**
- **Caminho feliz:** o nome abre a ficha nas duas seções, no mesmo `Sheet`, e o endereço não muda.
- **Estados:** carregando, com dado, erro e vazio, este nas três formas: sem motivo, sem entrega e sem contestação.
- **Casos de borda do domínio:**
  - aluno transferido ("Saiu da turma", sem número);
  - prova no papel, com envio sem hora;
  - aluno que faltou ("Não enviou");
  - entrega ainda aberta;
  - sem correção aprovada, sem "0 de 0";
  - questão sem habilidade;
  - corte por teto (`truncada`);
  - nota alterada depois de lançada: a aprovação do lote relê a ficha aberta, e a releitura que falha tira os números velhos;
  - dois alunos com o mesmo nome na atenção.
- **Recomeço:** abrir outro aluno com a leitura do primeiro ainda a caminho; a segunda professora na mesma aba; a escola trocada no seletor (D87); outra turma na aba.
- **Foco ao fechar:** volta ao nome; sem o nome, ao título da seção; sem a seção, ao título "Acesso dos alunos". Nunca ao `body`.
- **Concorrência:** clique duplo em "Tentar de novo" deve dar um pedido só, nas duas seções.
- **Regra 20:** nada no endereço, no `localStorage`, no `sessionStorage`, nem no cache depois de fechar.
- **Vocabulário:** sem média, colegas, Tutor, nota nem posição.
- **Tela:** 360 × 800 e 1366 × 768 sem rolagem de lado, alvos de 44 px e só o painel rola; acessibilidade.
- **Isolamento:** é da API (5.0, `ficha.int.test.ts` e `atencao-isolamento.int.test.ts`). Na tela, o que cabe é não pedir o aluno de uma turma na outra.

**Cobertos:**
- **Tabela de testes:** cada linha tem o seu caso, citado pelo nome. Conferi que todos existem:
  - 16 casos em `apps/web/src/areas/professor/turmas/FichaDoAluno.test.tsx`;
  - 3 novos em `apps/web/src/areas/professor/turmas/AlunosDaTurma.test.tsx` (escola trocada, foco do "Tentar de novo", releitura da senha provisória);
  - 5 casos em `e2e/professor-turma-alunos.spec.ts`, contando os de 360 × 800 e 1366 × 768;
  - o trecho novo em `e2e/professor-sino.spec.ts`.
- **Os itens juntados por ponto e vírgula** também têm cada um o seu teste: a linha "com dado" (4 casos), a linha "fechar" (4 casos) e a linha da escola e da turma trocadas (2 casos).
- **Mutações:** 57 blocos e `--faltando: 0`. Contra o `git diff`, cada cláusula nova tem o seu bloco, cada um apontando para um teste que chega a ela:
  - `ficha.turmaId !== turmaId`;
  - `aoTrocarDeSessao`;
  - os três ramos de `focoDeReserva`;
  - `apoio === undefined`, `desde === null`, `decididaEm === null` e `correcao === null`;
  - o `?? EXPLICACAO_SEM_HABILIDADE`;
  - `cancelRefetch` nos dois "Tentar de novo";
  - `signal`, `gcTime: 0` e o prefixo da chave;
  - o `tabIndex` do `refDoTitulo`;
  - `formatDayAndMonth`.
- **Concorrência de verdade:** os dois cliques em "Tentar de novo" vão juntos, dentro de um mesmo `act` e com a resposta segurada, e o teste exige 3 chamadas (uma nova só). Em "Precisam de atenção", a releitura no ar mais a da senha provisória dão 2 chamadas.
- **Asserções:** todas sobre o resultado: texto exato, ordem, chave no cache, caminho pedido, `AbortSignal.aborted`, `document.activeElement` e `history.length`.
- **O que não há:** `.skip`, teste comentado, mock de coisa nossa escondendo a regra, ou chamada de IA. A rede é falsa por caminho, e a aba, o painel e o cliente de consultas são os de verdade.
- **Os e2e da ficha** leem a API real, sobre a semente sintética.
- **Rodei** `FichaDoAluno.test.tsx`, `AlunosDaTurma.test.tsx` e `format.test.ts`: 79 de 79 verdes.

**Bloqueantes:** nenhum.

**Recomendações:**
1. **Homônimos na ficha.** Falta um caso com dois alunos de mesmo nome, em que o segundo nome abre a ficha do segundo id. Hoje o id vem direto da linha e o risco é baixo, mas o caso é do domínio. Os dois botões também ficam com o mesmo nome acessível ("Abrir a ficha de Ana Sintética"), o que é assunto para o `frontend-reviewer`.
2. **Largura do alvo do nome.** `professor-turma-alunos.spec.ts:716` mede só a altura do nome (`.height >= 44`). A largura mínima (`min-w-11`) fica sem prova; vale medir `Math.min(width, height)`, como no "Fechar" (linha 722).
3. **Nome do caso de recomeço.** O caso "recomeço: abrir outro aluno com a ficha do primeiro a caminho" (`FichaDoAluno.test.tsx:485`) fecha a primeira ficha antes de abrir a segunda; com o `Sheet` modal não há outro jeito. O nome poderia dizer "fechada a ficha do primeiro ainda a caminho".
4. **Linha citada no sino.** A tabela cita `professor-sino.spec.ts:251`, mas o trecho novo está na linha 268. O nome do caso está certo.
5. **`click()` no projeto `celular`.** Os e2e novos de `professor-turma-alunos.spec.ts` usam `click()` direto. No mesmo projeto, o caso do sino usa `activate(…, hasTouch)`. Vale padronizar.
6. **Asserção do foco no "Tentar de novo".** Em `FichaDoAluno.test.tsx:370`, `painel().contains(document.activeElement)` aceitaria o foco no botão "Fechar". Comparar com o miolo (`[data-painel-miolo]` ou o `div` com `tabIndex=-1`) seria mais preciso. A mutação provada já garante que o foco não cai no `body`.

## privacy-guardian · 2ª rodada · APROVADO · 2026-12-05 06:12:25 · `tasks/prd-atencao-na-turma/10_task.md`

VEREDITO: APROVADO

Esta é a 2ª rodada. Auditei o diff `803955ff..52045e2a` (`.processo/ordens/10_task-r2.diff`) e as fotos refeitas. A 1ª rodada não deixou correção exigida, então não havia nada para conferir. Nesta rodada só mudou a web: o texto de três frases da ficha, o foco no clique do Safari, um espaço fixo em "1 de 4", três testes e os e2e passando a usar `activate(…, hasTouch)`. Nenhuma rota, tabela, migration, log, exportação ou envio para IA foi criado.

**Campos pessoais tocados:** nenhum campo novo. A ficha continua mostrando o que o `fichaDoAlunoResponseSchema` já entregava. Mudaram três textos fixos em `apps/web/src/areas/professor/turmas/textos-da-atencao.ts`:
- a linha de origem (linha 51);
- a frase de quando não há entrega (linha 57);
- o espaço fixo em "1 de 4" (linhas 68-73).

A linha de origem nova, "Das correções aprovadas nas suas disciplinas nesta turma, neste ano letivo", descreve melhor o que a API devolve. A techspec §4 ("Fixado na 5.0", linhas 76-78) diz que o acerto não é cortado pelo `desde`. A frase antiga prometia um corte que não existe. A nova descreve o recorte real, o que ajuda a cumprir o RF2 de dizer de onde vem cada número.

**Fora da tabela de dados do docs/lgpd.md:** nada.

**Autorização por objeto:** ok, e não mudou nesta rodada.
- O id continua vindo da linha clicada, nunca do endereço nem do que a pessoa digita.
- O caso novo "dois alunos com o mesmo nome", em `apps/web/src/areas/professor/turmas/FichaDoAluno.test.tsx`, prova que o segundo nome pede `caminhoDaFicha(outraAna)`, ou seja, abre pelo id e não pelo nome. Isso elimina o risco de um homônimo abrir a ficha de outro aluno.
- Do lado do servidor, a cobertura continua com `atencao-isolamento.int.test.ts` e a guarda `turma_vinculada`.

**Logs:** limpos. O diff de `AlunosDaTurma.tsx:264-277` (o `open` que chama `evento.currentTarget.focus()`) e o de `textos-da-atencao.ts` não têm `console` nem logger.

**Auditoria:** não se aplica. É a professora da turma lendo um aluno dela. A regra 20, item 10, exige auditoria na leitura pela coordenação ou pela rede.

**Envio externo:** nenhum.

**Seed/fixture:** sintético. No teste novo, `outraAna` é `{ usuarioId: id(4), nome: ANA.nome }`, sintético. O e2e continua usando a semente sintética de `e2e/support/atencao-db.ts`, sem mudança nesta rodada.

**Fotos da tela:** li três delas: a ficha de Bruno no computador, a ficha de Ana rolada no celular e a ficha de Téo no celular, na escola vazia.
- Só aparece dado sintético: "Colégio sintético da vitrine", "Bruno/Ana Sintético(a)", "Aluno Sintético Téo d50f8268" e "Professora Sintética Helena".
- A ficha aparece só para a professora da turma, sem matrícula, média, colega, Tutor nem nota.
- A linha de origem nova aparece nas fotos e sai de `textos-da-atencao.ts:51`.
- Na escola vazia, "Nenhuma atividade das suas disciplinas desde então" aparece logo abaixo de "Atividades desde que entrou na turma, em 05/12.", então o "então" tem a que se referir. Sai de `textos-da-atencao.ts:57`.
- Nada da ficha vai para o endereço: a URL das fotos é só `?aba=alunos`.

**Exposição no navegador:** sem mudança. Continuam valendo `gcTime: 0`, o aluno guardado no estado da página e o e2e que confere o endereço, o `localStorage`, o `sessionStorage` e o cache depois de fechar. Esse e2e agora roda também com toque, por `activate`.

**Pergunta de fechamento:** a resposta não muda. A ficha só monta o que já está guardado e consta do arquivo do titular, e não envia nada para fora.

**Bloqueantes:** nenhum.

**Recomendações:**
- O caso do Safari em `FichaDoAluno.test.tsx` imita o clique sem foco com `fireEvent.click`. É uma aproximação aceitável. Se houver projeto WebKit no Playwright, vale um e2e de fechar a ficha nele para confirmar o comportamento real. É assunto do `frontend-reviewer` ou do `test-engineer`, não da regra 20.

## conformidade-reviewer · 2ª rodada · APROVADO · 2026-12-05 06:12:34 · `tasks/prd-atencao-na-turma/10_task.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum nesta rodada. O diff só muda textos de tela, a volta do foco ao fechar a ficha, testes, e2e e documentos. A ficha continua só lendo de `GET /v1/turmas/:id/alunos/:alunoId/ficha`. Todos com autor humano? Sim, porque não há escrita nova.

Decisão autônoma sobre aluno: ausente. Nas fotos refeitas, as fichas de Bruno, Ana e Téo mostram os motivos da D88 como fato, com o critério escrito. Não há conclusão, encaminhamento nem sugestão. A contestação aparece como texto neutro.

Aprovação registrada: ok. A ficha não mostra nada gerado por IA. A linha da origem mudou para "Das correções aprovadas nas suas disciplinas nesta turma, neste ano letivo" (`apps/web/src/areas/professor/turmas/textos-da-atencao.ts:51`). Conferi no código que a frase diz a verdade. `AtencaoRepository.acertos` (`apps/api/src/atividade/atencao/atencao.repository.ts:147-161`) filtra por `entrega.estado = 'aprovada'`, pela turma, pelo ano em curso e pelas disciplinas da professora. Correção pendente continua sem número.

Supervisão do tutor: ok. O Tutor não aparece na ficha, e nada nesta rodada toca o tutor.

Autonomia declarada e visível: não se aplica. Nenhum agente entra e a governança não muda.

Bloqueantes: nenhum.

O que conferi no diff:
- **Foco no Safari** (`apps/web/src/areas/professor/turmas/AlunosDaTurma.tsx:268-272`): o clique agora foca o botão antes de abrir a ficha. Isso é acessibilidade e não toca a regra 70.
- **"1 de 4" sem quebra** (`textos-da-atencao.ts:68-74`): o número usa espaço que não quebra. É formato e não muda o que o número quer dizer. A foto `P--button-name-Abrir-a-ficha-de-Bruno-Sintético-nth-0--celular-1.png` ainda mostra o "1 de 4" sozinho na linha de baixo, mas inteiro.
- **Testes novos** (`apps/web/src/areas/professor/turmas/FichaDoAluno.test.tsx`): o caso de dois alunos com o mesmo nome prova que a ficha abre pelo id certo, sem mostrar dado de um aluno no lugar do outro. O caso do Safari prova a volta do foco. Os dois mantêm a ficha sem vocabulário de nota.
- **E2e** (`e2e/professor-turma-alunos.spec.ts`): o caso com a ficha aberta continua checando `VOCABULARIO_DE_NOTA`.

O que vi nas fotos:
- `.processo/vitrine/professora--professor-turmas-01a24508-4df8-74e9-ba3d-68aebae7d16a--button-name-Abrir-a-ficha-de-Bruno-Sintético-nth-0--computador.png`, a versão dela rolada até "Contestações" e a ficha de Ana no computador: só acertos ("3 de 8", "Prova de frações, 05/12: 4 de 4"), "Enviou", "Correção aprovada", "Não enviou" e "Nenhuma contestação". Não há nota, conceito, média, posição nem colegas.
- `.processo/vitrine/vazia--professora--professor-turmas-01a24508-4ede-7bdd-af8c-92afb7b47b6a--button-name-Abrir-a-ficha-de-Aluno-Sintético-Téo-d50f8268-dialog-text-contesta-i-nth-1--celular.png`: cada seção vazia diz o que não há ("Sem correção aprovada nas suas disciplinas", "Nenhuma atividade das suas disciplinas desde então"), sem "0 de 0".
- Nenhuma foto mostra inferência de humor ou comportamento do aluno (item 7) nem métrica sobre o professor (item 8). O "Fechar" fica sempre visível no alto do painel (D59).

Recomendações:
- `apps/web/src/areas/professor/turmas/textos-da-atencao.ts:52`: a ficha de quem não está em atenção continua com o título "Por que está em atenção" (fotos de Téo e de Ana). Já está no `TODO.md`, com o Arquiteto como dono, e segue não bloqueando.

## infra-guardian · 2ª rodada · APROVADO · 2026-12-05 06:12:38 · `tasks/prd-atencao-na-turma/10_task.md`

VEREDITO: APROVADO
Caminho quente tocado: nenhum
Rate limit: ok
Fila e prioridade: ok
Concorrência: protegida
Índice e paginação: ok
Degradação de IA: não se aplica
Migration: não se aplica
Métrica e alerta: ok
Bloqueantes: nenhum

A rodada anterior não exigiu correção. Esta rodada muda só a tela e os testes: textos, o foco no clique do Safari, o espaço que não quebra em "1 de 4", o caso de dois alunos com o mesmo nome, o `activate` no e2e e a documentação. Ela não cria rota, query, job, migration nem chamada de modelo. O `apps/web/src/areas/professor/turmas/api/ficha.ts` não mudou: cada abertura da ficha ainda faz uma leitura só, com `gcTime: 0` e o `signal` que cancela a leitura ao fechar.

Recomendações:
- `e2e/professor-turma-alunos.spec.ts:244-246`: o comentário novo diz que voltar o foco à janela ou remontar a aba lê `/atencao` outra vez. Vale levar esse fato ao item do `TODO.md` sobre o `refetchOnWindowFocus`, que hoje fala só da ficha. Quando a aba Alunos entrar no cenário de carga, as leituras esperadas por professor precisam contar `/atencao` e a ficha juntas.
- O item do `TODO.md` sobre `AtencaoRepository.acertos` continua aberto. Com estatística velha, essa consulta leva cerca de 900 ms, contra o `statement_timeout` de 2 s, e a ficha também a usa. Ele ainda precisa de dono com data antes do piloto.

## frontend-reviewer · 2ª rodada · APROVADO · 2026-12-05 06:12:59 · `tasks/prd-atencao-na-turma/10_task.md`

VEREDITO: APROVADO
Tela vista: sim (24 fotos lidas, em 1366 px e 360 px, cheia e vazia). A ficha de quem saiu da turma não tem foto; conferi pelo código (`FichaDoAluno.tsx:70`). As fotos batem com a árvore, que é igual ao commit `52045e2a` nos arquivos revisados.

Estados: ok.
- Com dado e vazio aparecem nas fotos. Na escola vazia, cada seção diz o que não há, sem "0 de 0".
- O texto novo "Nenhuma atividade das suas disciplinas desde então" lê bem sob "Atividades desde que entrou na turma, em 05/12.".
- Carregando e erro, com "Tentar de novo", conferi pelo código (`FichaDoAluno.tsx:61-63`).

Acessibilidade: ok.
- O nome agora recebe o foco no clique antes de abrir o painel (`AlunosDaTurma.tsx:270`), com caso de componente para o clique do Safari. Não testei em Safari real.
- O teste do foco no "Tentar de novo" passou a exigir o conteúdo do painel.
- O e2e mede largura e altura do nome (44 px).
- Rodei `FichaDoAluno.test.tsx` e `AlunosDaTurma.test.tsx`: 73 de 73 passaram. Não rodei o e2e.

Chromebook fraco: ok. O diff não muda leitura, cache nem lista. Não rodei throttling de rede ou de CPU.

Celular: ok.
- Em 360 px não há rolagem lateral nem corte nas fotos.
- "3 de 4" nas linhas de atividade já não se parte entre duas linhas.
- Os e2e da ficha passaram a tocar em vez de clicar quando o projeto tem toque.
- Nenhuma tela passa da janela em 1366 × 768, e o PRD não traz requisito de altura.

Ação oficial protegida: sim. A ficha é só leitura.

Rodada anterior: não havia bloqueante. Das minhas recomendações:
- O foco no Safari foi aplicado.
- A linha da origem foi corrigida na tela, em `docs/interface.md`, na `techspec.md` e no `cenarios.md`. Não achei o texto antigo "desde que o aluno entrou na turma" em `apps/web/src`, `e2e`, `docs`, nem no PRD, na Tech Spec ou nos cenários.
- A quebra do placar foi aplicada nas linhas de atividade.
- As demais estão registradas no `TODO.md`.

Bloqueantes: nenhum.

Recomendações:
1. **A quebra do placar ainda acontece na linha do motivo.** Na ficha de Bruno em 360 px aparece "Abaixo da metade em EF07MA01: 3 de / 8, em 2 atividades". A foto é `.processo/vitrine/professora--professor-turmas-01a24508-4df8-74e9-ba3d-68aebae7d16a--button-name-Abrir-a-ficha-de-Bruno-Sintético-nth-0--celular-1.png`.
   - O texto sai de `apps/web/src/areas/professor/turmas/textos-da-atencao.ts:37`.
   - Usar o mesmo `ESPACO_FIXO` (linha 69) ali e no título "EF07MA01: 3 de 8" (`FichaDoAluno.tsx:143`). Nada fica cortado, por isso não bloqueia.

## revisor-geral · 2ª rodada · APROVADO · 2026-12-05 06:13:26 · `tasks/prd-atencao-na-turma/10_task.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok
Portão local: carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo)
Bloqueantes: nenhum

**O que conferi nesta rodada.** A 1ª rodada não exigiu correção, então auditei só o diff `803955ff..52045e2a` e o que ele afeta.

- **Divergência do texto da origem.** A linha passou a "nesta turma, neste ano letivo", e o vazio das entregas passou a "desde então". A mudança está registrada nos quatro lugares exigidos: a `techspec.md` §9 (as duas passagens), o `cenarios.md` §4 (linha "Ficha, com dado" e "Na ficha (10.0…)"), o `docs/interface.md` 1.7 e a tabela de divergências do `10_task.md`. Não ficou só no `N_task.md`.
- **O texto novo é verdadeiro.** Em `apps/api/src/atividade/atencao/ficha.service.ts:148`, o acerto vem de `fatos.acertos(turmaId, …)` e não é cortado pelo `desde`, como diz a §4 "Fixado na 5.0". O "desde então" sempre tem a que se referir: o `desde` só é nulo para quem saiu da turma (`packages/shared/src/atividade/atencao.ts:93-97`), e essa ficha não mostra a seção "O que enviou" (`FichaDoAluno.tsx:70`).
- **Foco no Safari** (`AlunosDaTurma.tsx:268-277`). O botão chama `currentTarget.focus()` antes de abrir. O caso novo usa `fireEvent.click`, um clique sem foco, e tem um bloco de mutação que o derruba quando a linha do foco sai.
- **Espaço que não quebra em "1 de 4".** Conferido no teste com `\u00A0`. No e2e a expressão usa `\s`, que também casa com esse espaço. Uma mutação cobre a troca pelo espaço comum.
- **Recomendações do test-engineer da 1ª rodada, todas atendidas:**
  - caso com dois alunos de mesmo nome (`FichaDoAluno.test.tsx:200-215`);
  - o alvo do nome agora mede a largura e a altura (`Math.min`);
  - o caso de recomeço foi renomeado;
  - a citação do sino passou para a linha 268;
  - os e2e usam `activate(…, hasTouch)`;
  - a asserção do foco no "Tentar de novo" agora compara com o miolo do painel.
- **Recomendação do tenancy-guardian.** O `toContain` agora tem a justificativa escrita (`e2e/professor-turma-alunos.spec.ts:297-298`).
- **Recomendações que não foram aplicadas.** Cada uma tem destino no `TODO.md` (seção da 10.0) ou recusa com motivo na tabela do `10_task.md`. Nenhuma ficou só no `N_task.md`.
- **Fotos.**
  - Ficha de Bruno a 360 px (`P--button-name-Abrir-a-ficha-de-Bruno-Sintético-nth-0--celular-1.png`): mostra a linha nova da origem, e "1 de 4" e "2 de 4" ficam inteiros na linha de baixo, sem se partir.
  - Ficha de Téo na escola vazia (`V--button-name-Abrir-a-ficha-de-Aluno-Sintético-Téo-d50f8268-dialog-text-contesta-i-nth-1--computador.png`): mostra "Atividades desde que entrou na turma, em 05/12." e, logo abaixo, "Nenhuma atividade das suas disciplinas desde então".
  - Nas duas, os nomes são os do glossário, e não aparece nota, média, colega nem Tutor.

Recomendações:
- `apps/web/src/areas/professor/turmas/AlunosDaTurma.tsx:274`: a função local se chama `open`, um nome em inglês num componente com nomes em português. `abrir` leria melhor.
- `textos-da-atencao.ts:68`: o comentário do `ESPACO_FIXO` repete o que a constante já diz. O porquê já está no teste (`FichaDoAluno.test.tsx`), então o comentário pode sair.

## test-engineer · 2ª rodada · APROVADO · 2026-12-05 06:14:15 · `tasks/prd-atencao-na-turma/10_task.md`

VEREDITO: APROVADO

Cenários exigidos (2ª rodada: o diff desde a 1ª e o que ele afeta):
- O nome em "Por aluno" com dois alunos de mesmo nome: o segundo botão abre a ficha do segundo id.
- O clique que não foca o botão (Safari): ao fechar, o foco volta ao nome, e não ao título da seção.
- "Tentar de novo" na ficha: o foco vai exatamente ao miolo do painel, e não ao "Fechar" nem ao `body`.
- Os textos novos: a linha da origem "…nesta turma, neste ano letivo", o vazio "…desde então", e o acerto "1 de 4" com espaço que não quebra (a 360 px).
- No e2e, o projeto `celular` com toque (`activate(…, hasTouch)`), o alvo do nome com 44 px de largura e de altura, e o controle da turma alheia com `toContain`, agora com o motivo escrito.

Cobertos:
- **Mutações.** As cláusulas novas do diff têm o seu bloco, cada um no teste que chega a elas:
  - `evento.currentTarget.focus()` (mutado para `void evento`) → "no clique que não foca o botão, o do Safari…";
  - `ESPACO_FIXO` no `join` (mutado para `' '`) → "com dado: … com cada atividade da habilidade". O texto esperado leva `\u00A0`, então o espaço comum falha;
  - `ORIGEM_DA_FICHA` e `TEXTO_SEM_ENTREGA` (de volta ao texto antigo) → os casos "com dado" e "sem motivo, sem entrega e sem contestação", que conferem o texto exato.
  
  O bloco antigo do `blur` saiu junto com a linha que ele mutava, e a conta fecha: 57 − 1 + 4 = 60, com `--faltando: 0`.
- **O caso do Safari** (`FichaDoAluno.test.tsx:441`) falha pelo motivo certo. Primeiro confere que o foco está no `body`. Depois `fireEvent.click` entrega o clique sem focar o botão. Ao fechar, ele exige `document.activeElement === nome`. Sem o `focus()`, o foco iria ao título da seção pelo `focoDeReserva`.
- **A asserção do foco no "Tentar de novo"** (`FichaDoAluno.test.tsx:387`) agora compara com o `div[tabindex="-1"]` do miolo. É a minha recomendação 6 da 1ª rodada, feita.
- **A tabela de testes da tarefa.** As duas linhas novas (homônimos e Safari) citam o caso pelo nome. A linha de recomeço foi renomeada junto com o caso, e a citação `professor-sino.spec.ts:268` foi corrigida. As recomendações 1, 2, 3, 4 e 5 da 1ª rodada estão feitas.
- **O e2e.** O `\s` da expressão regular aceita o espaço que não quebra (`\u00A0`). `activate` usa `tap()` com `hasTouch`. O alvo do nome é medido com `Math.min(width, height)`.
- **Sem `.skip`, sem mock que esconda a regra, sem IA.** Rodei `FichaDoAluno.test.tsx`, `AlunosDaTurma.test.tsx` e `format.test.ts` pela configuração da raiz: 81 de 81 verdes. Rodados de dentro de `apps/web`, o `format.test.ts` falha, porque o fuso `TZ: 'Asia/Tokyo'` só está no `vitest.config.ts` da raiz. É do ambiente, não da tarefa.

Bloqueantes: nenhum.

Recomendações:
1. **O caso dos homônimos só pega uma das formas de "abrir pelo nome"** (`apps/web/src/areas/professor/turmas/FichaDoAluno.test.tsx:203`).
   - A API devolve `[outraAna, ANA]`, e `ordemDeNome` desempata pelo id. Na tabela, `ANA` (id 3) vem antes de `outraAna` (id 4), e por isso `nomes[1]` é `outraAna`.
   - Uma regressão que procure o aluno pelo nome nas linhas da tabela (`linhas.find`) abre `ANA`, e o teste falha.
   - Uma que procure na lista crua da API (`lidos.find`) acha `outraAna` primeiro, e o teste passa sem ver o defeito.
   - Correção: inverter a ordem da semente para `[ANA, outraAna]`, ou clicar nos dois botões e exigir os dois ids pedidos.
2. **Falta o homônimo em "Precisam de atenção".** O caso cobre só "Por aluno" (`emAtencao()` vazio). Um caso igual na lista de atenção, que tem o seu próprio `aoAbrirAFicha(aluno.alunoId, …)` (`AlunosDaTurma.tsx:319`), fecharia a outra porta de entrada.

Arquivos auditados:
- .processo/ordens/10_task-r2.diff
- apps/web/src/areas/professor/turmas/AlunosDaTurma.tsx
- apps/web/src/areas/professor/turmas/alunos-da-turma.ts
- apps/web/src/areas/professor/turmas/FichaDoAluno.test.tsx
- e2e/support/professor-flow.ts
