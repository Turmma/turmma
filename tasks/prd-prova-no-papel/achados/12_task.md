# Achados das revisões — `tasks/prd-prova-no-papel/12_task.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## tenancy-guardian · 1ª rodada · APROVADO · 2026-11-29 18:47:17 · `tasks/prd-prova-no-papel/12_task.md`

VEREDITO: APROVADO

Tabelas verificadas: nenhuma tabela nova nem migration. A tarefa só mexe no cliente web, no e2e e na documentação. Os fixtures em `e2e/support/seed.ts` (`colocarAlunosNaTurmaNoBanco`) e em `e2e/support/atividade-db.ts` (`encerrarNoBanco`) gravam `usuario` e `vinculo` com `escola_id` e `ano_letivo_id`, e o `ano_letivo_id` vem da própria turma. O UPDATE da prova encerrada filtra por `escola_id` e `id`.

Queries verificadas: a tarefa não cria repository, consulta nem rota. O cliente novo em `apps/web/src/areas/professor/prova-no-papel/api.ts` chama três rotas que já existiam desde a 4.0:
- `GET …/papel/folhas`
- `POST …/papel/folhas/:alunoId/reimpressao`, com corpo vazio
- `GET …/papel/cadernos.pdf?alunoId=`

Nenhuma delas manda `escolaId` no corpo ou na query. O `alunoId` da query é conferido pela API contra a turma da aplicação: `prova-no-papel.controller.ts:30` responde `404` para aluno de fora, igual ao do id inexistente. O isolamento dessas rotas já tem teste da 4.0 em `apps/api/src/atividade/prova-no-papel/prova-no-papel-isolamento.int.test.ts`: outra escola, outra turma, vínculo encerrado e escola sem ano letivo respondem `404`, o mesmo do inexistente. Os ids vão por `encodeURIComponent` e nenhum nome de aluno entra na URL. Nada usa `@Unscoped()`.

Teste de isolamento: presente e efetivo. Não há escopo novo no servidor. No cliente, o e2e `e2e/professor-painel-no-papel.spec.ts:243` troca para uma professora de outra escola na mesma aba, segura a resposta das folhas dela e confere que "Ana Souza", aluna da primeira escola, não aparece nem durante o carregamento. Esse teste quebraria em dois casos:
- se a pessoa da sessão saísse da `queryKey` (`api.ts`, `quemEstaNaSessao()?.usuarioId`);
- se o `gcTime: 0` saísse.

Bloqueantes: nenhum.

Recomendações:
- `e2e/support/seed.ts` (`colocarAlunosNaTurmaNoBanco`): cada chamada cria uma conta e uma "Coordenação sintética" nova na escola, e o spec a chama várias vezes. Vale reaproveitar uma coordenadora por escola, para a massa de teste não acumular coordenações falsas.
- `e2e/support/atividade-db.ts` (`encerrarNoBanco`): o `set_config('educa.encerra_papel', 'sim', false)` vale para a sessão inteira, não só para a transação. Hoje não causa problema porque `comBanco` abre uma conexão por chamada. Se esse helper passar a usar um pool, troque para `true` (só a transação), para a marca não sobrar em outra consulta.

## frontend-reviewer · 1ª rodada · APROVADO · 2026-11-29 18:47:22 · `tasks/prd-prova-no-papel/12_task.md`

VEREDITO: APROVADO

Tela vista: não. O prompt traz `Fotos da tela: indisponíveis`, porque a vitrine não tem prova no papel aplicada e o painel só abre por uma. Revisei pelo código e pelo spec `e2e/professor-painel-no-papel.spec.ts`, que mede 360 px, alvos de toque, foco e axe com 45 alunos. Não rodei o e2e nem os testes de unidade, e a validação precisa ver a tela. Nenhum RF do PRD declara que a tela cabe a 1366. A regra de "só o miolo rola" vem do `docs/interface.md` 1.7, e o spec a mede em `e2e/professor-painel-no-papel.spec.ts:139-160`, com `paginaNaoRola` e o miolo rolando por dentro.

Estados: ok.
- Carregando: `LoadingState` em `PainelNoPapel.tsx:54`.
- Erro: "Não foi possível carregar as folhas. Tente de novo." com "Tentar de novo". Aparece só sem leitura (`PainelNoPapel.tsx:55`), então a releitura que falha deixa a última lista.
- Vazio: "Imprima os cadernos e, depois da prova, leia as folhas." (`PainelNoPapel.tsx:117-121`). A turma sem alunos diz "Esta turma ainda não tem alunos."
- Com dado: contagens e um cartão por aluno.
- O erro do PDF, o `429` por motivo e o de gravar estão em português e dizem o que fazer (`painel-no-papel.ts:6-13`).

Acessibilidade:
- A situação de cada aluno é texto ("Sem folha", "Falta ler", "Lida", "Lançada à mão"), nunca só cor. O selo repete o texto.
- Cada botão de linha leva o aluno no nome acessível ("Reimprimir a folha de Ana Souza").
- O foco volta à linha quando o botão sai dela (`PainelNoPapel.tsx:151-155`) e vai ao `focoDeReserva` quando o diálogo fecha.
- Erros usam `role="alert"`, e "Gerando o PDF…" e as contagens usam `role="status"`.
- O spec roda `seriousViolations` e confere o foco visível no teclado.

Chromebook fraco:
- A lista sai da memória com o painel (`gcTime: 0`), a releitura é de 15 s e só com a prova aberta e a janela à vista.
- O PDF é gerado no servidor e baixado pela sessão, sem imagem no cliente.
- A lista não é virtualizada, mas a turma tem no máximo dezenas de alunos (o spec usa 45).
- Não vi teste com throttling de rede e de CPU para esta tela; fica para a validação.

Celular:
- O layout usa `flex-wrap`, `min-w-0` e `break-words`, e o spec mede `horizontalOverflow` a 360 px nos dois projetos.
- "Imprimir cadernos" e "Ler folhas" têm 44 px (`min-h-11`). Os botões `compacto` das linhas têm 44 px abaixo de 768 px e 36 px no computador, acima do mínimo de 24 px.
- Nada depende de hover. O fluxo não exige celular: a leitura das folhas é da tarefa 15.0.

Ação oficial protegida: sim.
- "Reimprimir" abre `ConfirmDialog` de família `perigo`, com aluno e prova no resumo e o efeito "A folha atual de <nome> deixa de valer." (`PainelNoPapel.tsx:170-190`).
- O POST só sai ao confirmar. O diálogo guarda o aluno de quando abriu, então a releitura da lista não o troca. Há trava contra clique duplo e o erro de gravar fica dentro do diálogo.
- "Imprimir caderno", para quem ainda não tem folha, cria a primeira sem confirmação. Aceito: não invalida nada e é reversível.
- O código da folha nunca aparece na tela, e nada fala em nota, versão ou ordem (D55).

Bloqueantes: nenhum.

Recomendações:
1. `PainelNoPapel.tsx:117-121`: com a prova encerrada e nada lido, o convite ainda diz "…depois da prova, leia as folhas." Nessa tela não há "Ler folhas" nem ação de linha, porque a API recusa a leitura (RF12). O convite deveria ou sumir, ou dizer algo que a professora possa fazer (por exemplo, só imprimir). Hoje não há teste para esse caso (encerrada com nada lido).
2. `PainelNoPapel.tsx:83`: "Imprimir cadernos" desligado não diz por quê. Quando `haFolhaParaImprimir` é falso, uma linha curta evita a dúvida do botão cinza.
3. `PainelNoPapel.tsx:107` e `impressao-no-papel.ts:30-34`: se a reimpressão grava e o PDF falha, a tela diz "Não foi possível gerar o PDF. Tente de novo." mas a folha antiga já deixou de valer. Para baixar de novo o caderno só daquele aluno, o único caminho é "Reimprimir" (outro código) ou "Imprimir cadernos" (todos). Vale um texto que diga que a folha nova já existe, ou um "Baixar de novo" por aluno.
4. `docs/interface.md` 1.9: diz que o botão de cada cartão "tem 24 px". No código ele é `compacto`, com 44 px no celular e 36 px no computador, então a frase subestima. O spec só confere o mínimo de 24 px.
5. Sem virtualização da lista: sem problema com 45 alunos, mas vale registrar o limite assumido, caso apareça turma maior.

Arquivos lidos:
- `apps/web/src/areas/professor/prova-no-papel/PainelNoPapel.tsx`
- `apps/web/src/areas/professor/prova-no-papel/impressao-no-papel.ts`
- `apps/web/src/areas/professor/prova-no-papel/painel-no-papel.ts`
- `apps/web/src/areas/professor/prova-no-papel/api.ts`
- `e2e/professor-painel-no-papel.spec.ts`
- `apps/web/src/components/ui/button-variants.ts`
- o diff de `AtividadesDaTurma.tsx`, `paths.ts`, `client.ts`, `artefatos.ts` e `docs/interface.md`.

## privacy-guardian · 1ª rodada · APROVADO · 2026-11-29 18:47:24 · `tasks/prd-prova-no-papel/12_task.md`

VEREDITO: APROVADO

A tarefa 12.0 só mexe no frontend e na documentação. Não cria campo, tabela, rota nem consulta. A API que o painel usa (`GET …/papel/folhas`, `POST …/reimpressao`, `GET …/cadernos.pdf`) é da 4.0 e foi auditada lá. Não houve foto da tela, então a rodada seguiu pelo código, pelo `PainelNoPapel.test.tsx` e pelo `e2e/professor-painel-no-papel.spec.ts`.

Campos pessoais tocados: o nome do aluno, o `alunoId` e a situação da folha, todos só lidos na tela do professor da turma. O código da folha chega ao navegador pelo contrato da 4.0 (`folhaNaListaSchema.codigo`), mas não é mostrado. O `PainelNoPapel.test.tsx:202` confere que o painel não traz o código (`ABCDEFGHJK`) nem as palavras versão, nota, conceito ou pontuação.

Fora da tabela de dados do docs/lgpd.md: nenhum, porque a tarefa não cria campo.

Autorização por objeto: ok. Os três caminhos levam só UUID (o da aplicação e o do aluno, em `api.ts:14`, `:36` e `:44`). A escola, o ano e a pessoa vêm do token, e é a API da 4.0 que confere o `alunoId` contra a turma. Do lado do cliente:
- A chave da consulta leva a pessoa da sessão e a aplicação (`api.ts:25`), com `gcTime: 0` (`api.ts:27`).
- O e2e prova que a segunda pessoa na mesma aba não vê a lista da anterior (`professor-painel-no-papel.spec.ts:243`, `:273` e `:276`).
- O e2e prova também que a resposta atrasada de outra prova não troca a lista.

Logs: limpos. Não há `console.*`, `localStorage` nem `sessionStorage` nos arquivos novos. O nome do aluno só aparece no JSX e no `aria-label` (`PainelNoPapel.tsx:134` e `:140`), nunca em URL.

Auditoria: não se aplica a esta tarefa. O professor lendo a própria turma não exige auditoria, e a reimpressão grava pela API da 4.0. A tarefa não cria exportação, alteração de nota, alteração de permissão nem aprovação de saída de IA.

Envio externo: nenhum. A tarefa não envia nada para fora e não usa IA. O PDF vem pela sessão, com o token no cabeçalho e nunca na URL (`artefatos.ts`, `baixarPdf`). O arquivo vai direto para download, sem ficar guardado na aplicação. O e2e confirma que o pedido dos cadernos sai sem parâmetro (`spec.ts`, `new URL(pdf.url()).search` vazio).

Erro: curto e em português. O `motivo` do `PDF_OCUPADO` só é aceito se for um dos três valores previstos (`artefatos.ts`, `MOTIVOS_DO_PDF_OCUPADO.find`), e o teste prova que um motivo desconhecido é descartado (`assistente-e-entregas.test.ts`, o caso do "envelope com um código que o catálogo não conhece").

Seed/fixture: sintético. Os nomes são inventados (Ana Souza, Bia Lima, Caio Rocha, "Fantasma Antigo"). Os alunos novos de `colocarAlunosNaTurmaNoBanco` (`e2e/support/seed.ts`) não têm credencial, contato nem nascimento. A coordenadora da fixture usa e-mail `@educa.invalid`. O `encerrarNoBanco` (`e2e/support/atividade-db.ts`) só põe a marca do gatilho no banco de teste.

Pergunta de fechamento: a tarefa não cria dado guardado nem destino novo, então o que o sistema guarda sobre um aluno e para onde foi não muda. A resposta segue na 4.0 (folha e reimpressão) e no arquivo do titular.

Bloqueantes: nenhum.

Recomendações:
1. O `docs/interface.md` 1.9 diz que "o código da folha nunca aparece na tela", mas ele vai inteiro ao navegador do professor em `folhaNaListaSchema.codigo` (`packages/shared/src/atividade/prova-no-papel.ts:68`), e o painel não usa. Se a tela de leitura (15.0) também não precisar dele, vale avaliar com o dono da 4.0 tirar o `codigo` da lista: menos dado exposto, aplicando o mínimo da regra 20. Do jeito que está, só o e2e o usa, para provar que o código mudou depois da reimpressão.
2. O PDF baixado tem o nome dos alunos e fica no computador do professor. Isso é próprio de imprimir, mas a tela não avisa nada. A leitura (15.0) já terá o aviso "Apague-as do aparelho…". Vale considerar uma linha parecida perto de "Imprimir cadernos", ou registrar a decisão de não ter.
3. As tarefas 13.0, 15.0, 16.0 e 17.0 e o `tasks.md` ainda citam a seção "1.8" da interface, que foi escrita como 1.9. A própria tarefa registra isso para o Orquestrador corrigir.

## conformidade-reviewer · 1ª rodada · APROVADO · 2026-11-29 18:47:32 · `tasks/prd-prova-no-papel/12_task.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum nesta tarefa. A tarefa só mexe na tela e no apoio do e2e. O painel faz dois pedidos de escrita, `POST …/papel/folhas/:alunoId/reimpressao` (`apps/web/src/areas/professor/prova-no-papel/api.ts:36`) e o download dos cadernos em PDF. Nenhum dos dois toca em `Nota`. O apoio do e2e grava em quatro tabelas: `usuario`, `vinculo` e `conta` (`e2e/support/seed.ts:594-608`), e `atividade_aplicada.estado` (`e2e/support/atividade-db.ts:107-113`). Nenhuma delas é `Nota` ou `Correcao`. Todos com autor humano? Não se aplica: não há caminho novo.

Decisão autônoma sobre aluno: ausente. O painel só mostra a situação da folha (Sem folha, Falta ler, Lida, Lançada à mão) e as contagens. Não há sugestão de aprovação, reprovação nem encaminhamento.

Aprovação registrada: ok. Nada nesta tarefa é saída de IA. A prova no papel não usa IA (D83, D89), e a seção 1.9 de `docs/interface.md` diz isso. O único ato que tem efeito, reimprimir, é feito pelo professor depois de uma confirmação que mostra o que vai acontecer: "A folha atual de <nome> deixa de valer.", com o aluno e a prova no resumo (`apps/web/src/areas/professor/prova-no-papel/PainelNoPapel.tsx:170-191`).

Supervisão do tutor: ok. A tarefa não toca no tutor.

Autonomia declarada e visível: sim. Nenhum agente foi criado ou alterado, então a declaração atual continua valendo.

Os outros itens:
- **Item 7 (supervisão não é vigilância):** o painel não mostra tempo, navegação nem comportamento. A lista vai em ordem de nome, nunca por situação, e por isso não vira ranking (`apps/web/src/areas/professor/atividades/prova-online.ts:293-297`).
- **Item 8 (D55, sem nota proposta):** a tela não mostra nota, conceito, pontuação nem acertos. O e2e confere isso com `VOCABULARIO_DE_NOTA` sobre o texto do painel (`e2e/professor-painel-no-papel.spec.ts:83`).
- **Item 9 (medir o professor):** nenhum indicador de professor, nenhuma tela da coordenação.
- **Regra 4b (D59):** nada induz uso. A releitura de 15 s só acontece com a prova aberta e a janela à vista (`refetchIntervalInBackground: false`, `PainelNoPapel.tsx:238`).

Fotos da tela: não vieram. A vitrine não tem prova no papel aplicada, então esta rodada se baseia no código e no `e2e/professor-painel-no-papel.spec.ts`. Não pude conferir como a tela chega ao professor.

Bloqueantes: nenhum.

Recomendações:
- `apps/web/src/areas/professor/prova-no-papel/PainelNoPapel.tsx:233` e `apps/web/src/areas/professor/prova-no-papel/painel-no-papel.ts:5` justificam "não fala em nota" pela D55. A D55 trata de discursiva e redação, e a prova no papel é objetiva. Quem a protege é a D7/D56, a nota só existe depois da validação humana no lote (17.0), junto com a D83. Vale trocar a citação para que ninguém leia a D55 como se valesse para a objetiva.
- A seção 1.9 de `docs/interface.md` diz que "Trocar é auditado" nas duas leituras (16.0). Quando a 16.0 e a 17.0 forem feitas, a auditoria precisa responder também "quem conferiu a leitura", e não só "quem aprovou a nota". Isso é o registro da validação da D56 na trilha do papel. Fica para a revisão dessas tarefas.

## infra-guardian · 1ª rodada · APROVADO · 2026-11-29 18:47:52 · `tasks/prd-prova-no-papel/12_task.md`

VEREDITO: APROVADO
Caminho quente tocado: prova (só a tela da professora; esta tarefa não cria rota, consulta, fila nem migration)
Rate limit: ok. O `429` de PDF dos três limites da 4.0 (instância, usuário e escola) chega à tela pelo `motivo` e não é repetido sozinho. A mutação não tem retry, e `shouldRetry` em `apps/web/src/api/query-client.ts` não repete o `429`.
Fila e prioridade: ok. Não se aplica: nenhum job novo.
Concorrência: protegida. No cliente, a trava por `useRef` em `impressao-no-papel.ts` vale antes de o botão desligar, e o caso "o clique duplo em confirmar manda um pedido só" (`PainelNoPapel.test.tsx:361`) a prova. No servidor, a reimpressão da 4.0 roda em transação com `for share` e `for update` e usa `ON CONFLICT … DO NOTHING` (`prova-no-papel.service.ts:80`).
Índice e paginação: ok. Não há query nova. A lista das folhas é limitada à turma (até cerca de 45 alunos) e não pede paginação.
Degradação de IA: não se aplica
Migration: não se aplica
Métrica e alerta: ok. Não há código novo no servidor.
Bloqueantes: nenhum
Recomendações:
- A releitura de 15 s do `GET …/papel/folhas` (`apps/web/src/areas/professor/prova-no-papel/PainelNoPapel.tsx:238`) é carga nova e contínua enquanto a prova está aberta. Ela para com a aba escondida (`refetchIntervalInBackground: false`). Quando a prova no papel entrar no cenário de carga (provavelmente na 15.0 ou na 17.0), essa releitura deve entrar junto, com o número de painéis abertos por escola que se espera.
- O PDF dos cadernos é gerado dentro do request (`prova-no-papel.controller.ts:25`, tarefa 4.0), protegido pelos três limites. Não é diff desta tarefa e não reauditei. Se a validação da spec não tiver o registro de que o infra-guardian aceitou isso na 4.0, vale conferir lá, porque o item 2 deste roteiro trata geração de PDF em request como reprovação.
- `encerrarNoBanco` (`e2e/support/atividade-db.ts`) liga a marca `educa.encerra_papel` para a sessão inteira (`set_config(..., false)`). Hoje não vaza, porque cada `comBanco` abre e fecha a própria conexão. Se o helper passar a usar um pool, a marca ficaria ligada para os testes seguintes. Usar `true` dentro de uma transação deixa isso explícito.

## revisor-geral · 1ª rodada · APROVADO · 2026-11-29 18:47:57 · `tasks/prd-prova-no-papel/12_task.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok. As seis divergências estão no `12_task.md` e no §9 da `techspec.md`, e as que mudam cenário (onde o painel fica, o que rola, a releitura de 15 s) estão também no `cenarios.md` §6.
Portão local: carimbo válido (typecheck, lint, segredo, dependências, unidade, alvo)
Bloqueantes: nenhum

O que conferi: as cinco subtarefas foram feitas. "Encerrar e corrigir", lançar à mão e a tela de leitura ficaram fora, como pede a seção "Fora do escopo". O link "Ler folhas" aponta para uma rota que ainda não tem tela; a 12.3 pede exatamente isso, e a divergência está registrada. A 1.9 do `docs/interface.md` descreve as telas de outras tarefas, mas marca cada bloco com a tarefa que o constrói. O `motivo` do `PDF_OCUPADO` entra num conjunto fechado vindo do `@educa/shared`. O pedido de PDF ficou genérico (`baixarPdf`) em vez de ganhar um segundo jeito de pedir. Não há `any`, `.skip` nem `TODO`.

Recomendações:
1. `e2e/professor-painel-no-papel.spec.ts:114`: o comentário se contradiz no meio da frase ("As duas homônimas com folha são a Ana de antes e... a nova não tem folha."). Reescreva o comentário. No mesmo caso, só uma das duas "Ana Souza" tem "Reimprimir", então o e2e não prova "o pedido é da clicada" entre duas que poderiam ser clicadas. A prova real dessa regra é o caso de unidade `PainelNoPapel.test.tsx` › "dois alunos com o mesmo nome…". Vale ajustar o título do e2e ou dar folha às duas.
2. `apps/web/src/areas/professor/prova-no-papel/PainelNoPapel.tsx:108`: se a reimpressão falha e a pessoa clica em "Cancelar", "Não foi possível salvar…" passa do diálogo para o lado da lista, porque `reimprimir.isError` continua verdadeiro e `reimprimindo` volta a `undefined`. A 1.9 diz isso, mas é um erro que a pessoa já dispensou e que reaparece. Fica para o `frontend-reviewer` julgar se o `aoFechar` deve chamar `reimprimir.reset()`.
3. O `tasks.md` (linha 75) e as tarefas 13.0, 15.0, 16.0 e 17.0 ainda citam a seção como "1.8". O relatório da tarefa avisa; o Orquestrador precisa trocar para 1.9 antes de a 13.0 partir.
4. `apps/web/src/areas/professor/prova-no-papel/impressao-no-papel.ts:51`: `openReimpressao` é o único verbo em inglês numa API em português (`refazerAFolha`, `imprimirTodos`, `definirReimprimindo`). A guarda `verbo-de-mercado` forçou o nome, mas vale conferir se `refazerAFolha` e `imprimirTodos` não caem na mesma guarda depois, para a convenção da X8 não ficar pela metade.

## test-engineer · 1ª rodada · APROVADO · 2026-11-29 18:50:09 · `tasks/prd-prova-no-papel/12_task.md`

VEREDITO: APROVADO

**Cenários exigidos:**
- **Caminho feliz:** as contagens "<n> lidas · <n> faltam", a lista com as quatro situações em texto, "Imprimir cadernos", "Ler folhas" só com a prova aberta, e "Imprimir caderno" ou "Reimprimir" por aluno.
- **Estados:** carregando; vazio "Imprima os cadernos…"; o erro só aparece sem leitura nenhuma; a releitura que falha mantém a lista; a turma sem alunos.
- **PDF:** gerando; `429` do usuário, da escola e da instância; erro comum.
- **Bordas do domínio:** dois alunos com o mesmo nome; aluno que entrou na turma depois da aplicação (fica "Sem folha"); aluno que sai da turma com a confirmação aberta; ninguém com folha ativa; turma de 45 alunos.
- **Permissão:** com a prova encerrada não há reimprimir nem "Ler folhas", e a API recusa.
- **Isolamento do lado do cliente:** a chave leva a aplicação e a pessoa da sessão; `gcTime: 0`; segunda pessoa na mesma aba.
- **Concorrência:** clique duplo em confirmar, com a gravação segurada; resposta atrasada de outra prova; lista relida com a confirmação aberta.
- **Tela:** 360 px; 1366 × 768; alvo de 44 e 24 px medido; foco; axe; vocabulário sem nota e sem versão.

**Cobertos:** todas as 24 linhas da tabela têm o seu teste, citado pelo nome e existente.
- Rodei os três arquivos de unidade da tarefa mais `AtividadesDaTurma.test.tsx` e `assistente-e-entregas.test.ts`: 207 casos verdes, e nenhum `.skip`.
- Conferi os 60 blocos de mutação contra o `git diff`. Cada um tira um termo, e o teste citado lê o resultado. A justificativa dos três termos sem mutante em `artefatos.ts:120` se sustenta, e a escolha por `modo` na aba tem bloco.
- O clique duplo é concorrência de verdade: dois `click()` no mesmo `act` com a gravação segurada, e a asserção é um POST só.
- Nenhum teste usa IA. Os mocks são só de rede, e em `api.test.ts` da sessão, para variar a pessoa. Nenhum esconde a regra.

**Bloqueantes:** nenhum.

**Recomendações:**
1. **Contagens com números iguais.** `apps/web/src/areas/professor/prova-no-papel/PainelNoPapel.test.tsx:161-166`: o título diz "lidas e faltam diferentes", mas a lista dá 2 lidas e 2 faltam, então trocar os dois números não derruba esse caso. A regra continua provada: o `painel-no-papel.test.ts` usa 3 e 7, e na releitura de 15 s a tela mostra "0 lidas · 2 faltam". Tire o Fábio ou acrescente mais um "falta", para o teste provar o que o título diz.
2. **Segunda pessoa na mesma aba.** `e2e/professor-painel-no-papel.spec.ts:243-277`: a segunda professora é de outra escola e abre outra prova. Como a chave já muda pela aplicação, e a lista sai da memória com o painel e no "Sair", o e2e passaria mesmo sem a pessoa na chave. Hoje só o `api.test.ts` prova a pessoa, pelo formato da chave. Um caso mais forte: uma segunda pessoa que alcança a mesma prova.
3. **Resposta atrasada de outra prova.** `e2e/professor-painel-no-papel.spec.ts:195`: a leitura antiga provavelmente é cancelada quando o painel troca de prova, e o `performance.getEntriesByType` pode contar um pedido cancelado como "chegou". O caso prova menos do que o comentário diz. Vale saber se a resposta segurada chega mesmo à página, ou dizer que o que protege a lista é o cancelamento.
4. **Duas "Ana Souza" no e2e.** `e2e/professor-painel-no-papel.spec.ts:105-137`: a segunda Ana entra depois da aplicação, sem folha, e então só uma das duas tem "Reimprimir". A distinção completa entre as duas fica com a unidade (`PainelNoPapel.test.tsx:345`). O comentário da linha 114 está truncado ("…e... a nova não tem folha") e precisa ser reescrito.
5. **Comentário invertido.** `PainelNoPapel.test.tsx:435`: o Caio novo vem depois do original na ordem de desempate pelo id, e é o novo que vira "(2 de 2)", não o clicado. A asserção está certa; só o comentário inverte.
6. **Clique duplo em "Imprimir cadernos".** `apps/web/src/areas/professor/prova-no-papel/impressao-no-papel.ts:46-49`: `imprimirTodos` não tem trava. Dois cliques no mesmo instante mandam dois pedidos de PDF; o limite do servidor responde o segundo com `429`, sem dano a dado, mas o comentário do hook diz que nenhum botão aceita outro clique. Ou ponha a mesma trava, ou corrija o comentário, com um caso de dois cliques no mesmo `act`.
7. **Seletor do painel que rola.** `e2e/professor-painel-no-papel.spec.ts:147`: `painel.locator('[tabindex="0"]').first()` pega qualquer elemento com `tabindex="0"`. Um seletor próprio do miolo do painel seria mais firme. Errar aqui deixa o teste vermelho, não falso verde.
8. **Ordem dos casos em `textoDoErroDoPdf`.** `painel-no-papel.test.ts:18-20`: na mutação que tira o `instanceof`, o caso fica vermelho por `TypeError` no `undefined`, antes de chegar ao objeto parecido com o envelope. Pôr esse objeto antes do `undefined` faz o caso cair pela asserção.

## revisor-geral · 2ª rodada · APROVADO · 2026-11-29 19:20:16 · `tasks/prd-prova-no-papel/12_task.md`

VEREDITO: APROVADO

Escopo: respeitado

Aderência à Tech Spec: ok. Esta rodada só mexe em comentários, testes, no apoio do e2e e numa frase de `docs/interface.md`. Nada muda na arquitetura nem no contrato.

Portão local: carimbo válido. Os oito arquivos fora de `tasks/` na árvore são iguais aos de `26fe80c9`, a versão que a rodada anterior conferiu.

Bloqueantes: nenhum.

As nove recomendações da ordem `.processo/ordens/12_task-r1.md` foram aplicadas.
1. `e2e/support/atividade-db.ts`, `encerrarNoBanco`: agora usa `begin`, `set_config(..., true)` e `commit`. Se o update falhar, o `comBanco` fecha a conexão e a transação aberta é descartada.
2. `docs/interface.md` 1.9: diz que o botão do cartão é o `compacto` e que o e2e mede o mínimo de 24 px.
3. `PainelNoPapel.tsx` e `painel-no-papel.ts`: os comentários citam D7 e D56 no lugar da D55.
4. `e2e/professor-painel-no-papel.spec.ts`: o título e o comentário do caso das duas "Ana Souza" dizem que só uma tem folha. A distinção entre as duas homônimas fica com o teste de unidade.
5. `PainelNoPapel.test.tsx`: com a TURMA, mais Fábio ('lida') e Gil ('falta'), a conta dá 2 lidas e 3 faltam. Trocar os dois números agora derruba o caso.
6. Comentário do segundo "Caio Rocha": está certo. O novo tem id 9, que vem depois do id 3 do clicado.
7. `painel-no-papel.test.ts`: o objeto parecido com o erro da API vem antes do `undefined`, então a mutação cai pela asserção.
8. `impressao-no-papel.ts`: o comentário do hook admite que "Imprimir cadernos" não tem a trava. O comportamento não mudou, e a ordem permitia esse caminho.
9. Caso da resposta atrasada: o `try/catch` grava `desfecho`, o título diz "é entregue ou cancelado" e a espera usa o `desfecho`.

A tabela "Sem aplicar" foi copiada para "Recomendações sem aplicar" em `tasks/prd-prova-no-papel/12_task.md`.

Recomendações:
- `docs/interface.md` 1.9 (item "O PDF"): continua dizendo "nenhum botão de imprimir aceita outro clique". O comentário de `apps/web/src/areas/professor/prova-no-papel/impressao-no-papel.ts:17-19` agora admite o clique duplo em "Imprimir cadernos". Vale alinhar o documento ao comentário, ou pôr no `imprimirTodos` a mesma trava do "Reimprimir".
- A ordem 8 sugeria um caso de dois cliques no mesmo `act`. Ele não foi escrito, então nada prova a frase nova do comentário, de que dois cliques mandam dois pedidos. Fica como cobertura extra.
- `e2e/professor-painel-no-papel.spec.ts` (catch do `rota.fulfill`): o Playwright pode concluir o `fulfill` sem erro mesmo com o pedido já cancelado. Nesse caso o `desfecho` diz 'entregue' sem ter sido entregue. O caso continua correto, porque o título aceita os dois desfechos. Só não vale ler o valor de `desfecho` como diagnóstico.

## test-engineer · 2ª rodada · APROVADO · 2026-11-29 19:22:19 · `tasks/prd-prova-no-papel/12_task.md`

VEREDITO: APROVADO

Cenários exigidos: os nove itens da ordem `.processo/ordens/12_task-r1.md`. A rodada 1 foi aprovada e nenhuma correção foi exigida, então audito só o diff `43ec6e7d..26fe80c9` e o que ele afeta.

Cobertos:
1. **`encerrarNoBanco`** (`e2e/support/atividade-db.ts:110-114`): agora tem `begin`, `set_config(..., true)`, o update e `commit`. A marca vale só para a transação. Feito.
2. **`docs/interface.md` 1.9**: o botão do cartão é descrito como "`compacto` (nunca abaixo de 24 px, que o e2e mede)". Isso bate com o que o e2e mede. Feito.
3. **Citação da D55 trocada por D7 e D56** em `PainelNoPapel.tsx` e `painel-no-papel.ts`. Só muda o comentário. Feito.
4. **e2e das duas "Ana Souza"**: o título agora diz "(só uma com folha)". O comentário deixou de se contradizer e manda para o caso de unidade quem prova o pedido de quem foi clicado. Feito.
5. **Contagens**: com o aluno 7 ("falta"), a lista passa a ter 2 lidas e 3 faltam. O helper `lista()` (`PainelNoPapel.test.tsx:46-48`) deriva `contagens` dos alunos, então a asserção `'2 lidas · 3 faltam'` agora distingue as duas contagens. O bloco de Mutações que troca lidas por faltam cita `painel-no-papel.test.ts` e não este caso, então não é afetado. Feito.
6. **Comentário do "Caio Rocha"**: o clicado é o `aluno(3)` (id 103) e o novo é o `aluno(9)` (id 109). Com o desempate por id, é o novo que vira "(2 de 2)", como o comentário agora diz. Feito.
7. **Ordem das asserções em `painel-no-papel.test.ts:16-21`**: o objeto parecido com o envelope agora vem antes do `undefined`. A mutação que tira o `instanceof` (bloco em `12_task.md:406-411`) passa a cair pela asserção, e não por `TypeError`. Feito.
8. **Docblock de `useImpressaoNoPapel`**: agora diz que "Imprimir cadernos" não tem trava e que o segundo pedido recebe `429`. O comportamento não mudou, então nenhum bloco de mutação novo é exigido. Feito.
9. **Resposta atrasada no e2e**: o título e o comentário agora dizem "entregue ou cancelado". Ver a recomendação 1 sobre o `catch`.

Rodei `PainelNoPapel.test.tsx`, `painel-no-papel.test.ts` e `api.test.ts` a partir da raiz: 3 arquivos e 33 casos verdes. Rodando a partir de `apps/web`, os arquivos do leitor falham por `@educa/shared` não resolvido. É do ambiente, e não desta tarefa.

Bloqueantes: nenhum.

Recomendações:
1. **O `catch` do e2e nunca roda.** Em `e2e/professor-painel-no-papel.spec.ts:179-189`, o `catch` que grava `desfecho = 'cancelada'` não roda no Chromium. No Playwright instalado (`node_modules/playwright-core/lib/coreBundle.js:36515-36527` e `35917-35926`), o `Fetch.fulfillRequest` passa por `catchDisallowedErrors`, que engole o erro de pedido cancelado. Só relança status inválido e header inseguro. Então `desfecho` fica `'entregue'` mesmo quando o painel cancelou o pedido, e o comentário da linha 187 descreve um caminho que não acontece. O item 9 pedia saber o que acontece de fato com a resposta segurada, e isso continua sem resposta. Duas saídas:
   - tirar o try/catch e dizer que o poll espera o `fulfill` terminar;
   - ou observar o desfecho na página, por exemplo `page.on('requestfailed')` para aquela URL.
   - Não bloqueia: a linha 70 da tabela também cita `api.test.ts` › "a chave leva a aplicação", que tem mutação provada.
2. **As asserções negativas passam cedo demais.** No mesmo caso, linhas 203-205, o `not.toContainText('Fantasma Antigo')` passa já na primeira leitura. Ele corre logo depois de o `fulfill` resolver no Node, possivelmente antes de a página processar a resposta. Se a lista velha entrasse alguns milissegundos depois, o caso ainda ficaria verde. O mesmo vale para o `toBeVisible` da "Ana Souza" logo em seguida. Isso já existia antes, com a contagem do `performance`, e o diff não piorou. Esperar um sinal da página antes da asserção negativa tornaria o caso uma prova de verdade, por exemplo a entrada no `performance` com `responseEnd` seguida de um `requestAnimationFrame`, ou o `requestfailed`.
3. **Duas frases dizem "nenhum botão aceita outro clique".** Em `docs/interface.md` 1.9, a linha do PDF diz "enquanto baixa, … nenhum botão de imprimir aceita outro clique". É verdade depois que o botão desliga. Para casar com o docblock novo do hook, a frase poderia admitir o clique duplo no mesmo instante em "Imprimir cadernos", respondido com `429`.
