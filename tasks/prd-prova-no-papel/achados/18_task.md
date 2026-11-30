# Achados das revisões — `tasks/prd-prova-no-papel/18_task.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## tenancy-guardian · 1ª rodada · APROVADO · 2026-11-30 10:25:57 · `tasks/prd-prova-no-papel/18_task.md`

VEREDITO: APROVADO

Tabelas verificadas: nenhuma. A tarefa não tem migration nem schema novo, e `git diff HEAD -- apps/api packages` sai vazio.

Queries verificadas: nenhuma query nem repository foi alterado. As mudanças são todas no cliente web:
- Em `apps/web/src/api/atividades-do-aluno.ts`, `provaQueryOptions` agora só chama `comecar` quando `precisaComecar` é verdadeiro, e `provaEmFocoQueryOptions` recusa a prova com `modo` `papel_foto`.
- Os endpoints usados já existiam: `GET /v1/atividades-aplicadas/:id/prova`, `POST …/comecar` e `GET …/meu-diagnostico`.
- Nenhum pedido manda `escolaId` no corpo ou na query string. `escolaId` só aparece nos helpers de seed dos dois e2e (`criarAlocacaoDoProfessor`, `confirmarVinculosNoBanco`, `criarAtividadeNoBanco`), que gravam direto no banco e não passam por endpoint.

Teste de isolamento: não se aplica a esta tarefa. Não há módulo, repository nem endpoint novo, então não há cláusula de escopo nova a ser provada. O escopo do backend que esta tela consome é das tarefas anteriores (10.0, 16.0 e 17.0). Um ponto que esta tarefa precisava provar é a troca de aluno na mesma aba sem vazar o resultado do anterior. Isso está coberto em `e2e/aluno-prova-no-papel.spec.ts:184` e `:198`, este com a leitura da Ana segurada por `page.route`.

Os demais itens não mudaram:
- **Resposta de não encontrado:** o `EmptyState` saiu de dentro de `Atividade` para a função `SemAtividade` com o mesmo texto. A tela continua dando a mesma resposta para id inexistente e para id de outra turma.
- **Ids:** nenhum id novo.
- **Camada de rede:** não foi tocada.
- **`@Unscoped()`:** não aparece no diff.

Bloqueantes: nenhum.

Recomendações:
- `apps/web/src/api/atividades-do-aluno.ts`: em `provaQueryOptions`, a `queryKey` não inclui `porta.comecou` nem `porta.modo`, que agora mudam o que a `queryFn` faz. Não há risco de isolamento, porque a chave é por atividade e o cache é do usuário. Incluir os dois campos na chave, ou deixar escrito por que ficam de fora, evita uma entrada em cache que não corresponde à porta.

## infra-guardian · 1ª rodada · APROVADO · 2026-11-30 10:26:04 · `tasks/prd-prova-no-papel/18_task.md`

VEREDITO: APROVADO
Caminho quente tocado: prova (só a tela do aluno; nenhuma rota, query, job ou migration mudou)
Rate limit: ok (não mexe nele; a tarefa não cria rota)
Fila e prioridade: ok (não se aplica; nenhum job novo)
Concorrência: protegida (a tela da prova no papel só lê; o `POST …/comecar` não sai no papel nem na prova online já começada, então a manhã de segunda tem menos escrita, não mais)
Índice e paginação: ok (nenhuma query nova)
Degradação de IA: não se aplica
Migration: não se aplica
Métrica e alerta: ok (nenhum código novo no servidor; `ProvaNoPapel` não consulta a API de tempos em tempos: `provaLidaQueryOptions` continua com `refetchOnWindowFocus: false` e sem `refetchInterval`)
Bloqueantes: nenhum
Recomendações:
- `apps/web/src/api/atividades-do-aluno.ts:202`: o `porta` padrão de `provaQueryOptions` é `{ comecou: false, modo: 'online_objetiva' }`. Hoje os outros pontos que chamam a função (`Atividade.tsx:149`, `:157`, `:510` e `fila-de-respostas.ts:218`) só usam a `queryKey`, então nada quebra. Mas quem chamar `useQuery(provaQueryOptions(id))` sem a porta volta a mandar `comecar` sempre. A sugestão é deixar a `queryKey` numa função própria e tornar `porta` obrigatório no `queryFn`.
- O cenário k6 `infra/k6/prova-online.js` não precisa mudar, porque chama a API direto. Vale anotar na validação que, no navegador, a prova online já começada deixou de mandar um `POST comecar` a cada vez que o aluno reabre a tela. A carga real fica um pouco abaixo da que o cenário mede.

## privacy-guardian · 1ª rodada · APROVADO · 2026-11-30 10:26:06 · `tasks/prd-prova-no-papel/18_task.md`

VEREDITO: APROVADO

Campos pessoais tocados: nenhum campo novo. A tarefa mexe só na tela do aluno e lê contratos que já existiam: `GET …/prova` (`comecou`, `modo`, `janela`, título, questões) e `GET …/meu-diagnostico`, onde `anulada` já existia (`packages/shared/src/atividade/prova.ts:200`). Não há migration, repository, rota nem campo de contrato novo.

Fora da tabela de dados do docs/lgpd.md: nada.

Autorização por objeto: ok, porque a tarefa não cria rota.
- Os 404 do `GET …/prova` e do `comecar` são os da 10.0 e não mudaram.
- A tela trata "não encontrado" de um jeito só (`Atividade.tsx`, `SemAtividade`): "Ela pode ser de outra turma, ou o endereço está errado", sem distinguir os dois casos.
- O recomeço na mesma aba tem teste: a Ana sai, a Bia entra, e a resposta atrasada da Ana não aparece para a Bia (`e2e/aluno-prova-no-papel.spec.ts`, os dois casos de "recomeço").

Logs: limpos. Não há `console` nem log novo no código de produção nem nos specs.

Auditoria: não se aplica. Só o próprio aluno lê o resultado dele. Não há leitura por coordenação ou rede, exportação, alteração de nota, de permissão ou aprovação de saída de IA. O download do PDF no passo 2 do e2e é a impressão de cadernos que já existia (rota da 10.0/16.0), não é exportação nova desta tarefa.

Envio externo: nenhum, e nenhuma chamada a provedor de IA.

Seed/fixture: sintético.
- Os nomes são os de sempre ("Ana Souza", "Bia Lima", "Caio Rocha", "Professora Sintética").
- A matrícula vem de `Date.now()`.
- As fotos da folha são geradas pelo helper sintético da 15.0 (`fotoDaFolha` com `seed`).
- A citação diz "Trecho sintético.".

Pontos de privacidade conferidos e corretos:
- O `<dia>` vem só de `janela.abreEm`, no fuso da escola (`apps/web/src/areas/aluno/atividade.ts`, `rotuloDaProvaNoPapel`). `ProvaNoPapel` recebe só título e janela (`apps/web/src/areas/aluno/ProvaNoPapel.tsx:13-22`). A hora da leitura da folha, a versão do caderno e o relógio do computador não chegam à tela, e há caso de teste com os três diferentes da janela (`Atividade.test.tsx › o dia é o da janela da aplicação…`). Era o achado do `privacy-guardian` da 10.0.
- A origem da leitura (lida, conferida, lançada à mão) e a pista de quem anulou não aparecem para o aluno. O e2e confere a ausência desses textos com a anulada conferida (`e2e/aluno-prova-no-papel.spec.ts`, caso "depois da aprovação"). Era o achado da 17.0.
- A posição mostrada é a do caderno do aluno. A numeração original e a versão não aparecem, e os testes checam isso com uma expressão que usa fronteira de palavra.
- A tela do aluno não grava nada novo: no papel não há `POST comecar`, e a contagem de pedidos prova isso na unidade e no e2e.

Bloqueantes: nenhum.

Recomendações:
1. `apps/web/src/api/atividades-do-aluno.ts`: `provaQueryOptions(id, porta = { comecou: false, modo: 'online_objetiva' })` tem um valor padrão perigoso. Quem chamar no futuro sem passar `porta` numa prova de papel volta a mandar o `POST comecar`. A API recusa com `NAO_ENCONTRADO`, então não vaza nada, mas o melhor é tornar `porta` obrigatório. A invalidação em `Atividade.tsx`, que só usa o `queryKey`, pode ler a chave direto de `PROVA_QUERY_KEY`.
2. O texto da anulada aparece duas vezes: em `ROTULO_DA_ANULADA` (`apps/web/src/areas/aluno/atividade.ts`) e no lado da professora (`aprovar.ts`, `painel-no-papel.ts`). Quando houver um lugar compartilhado entre as áreas, vale levar a constante para `@educa/shared`, para os dois textos não divergirem.

Arquivos relevantes:
- `apps/web/src/areas/aluno/ProvaNoPapel.tsx`
- `apps/web/src/areas/aluno/AntesDeComecar.tsx`
- `apps/web/src/areas/aluno/Atividade.tsx`
- `apps/web/src/areas/aluno/atividade.ts`
- `apps/web/src/api/atividades-do-aluno.ts`
- `e2e/aluno-prova-no-papel.spec.ts`
- `e2e/prova-no-papel-ponta-a-ponta.spec.ts`

Pergunta de fechamento: a tarefa não cria dado guardado nem envio novo. O que o aluno vê aqui sai de tabelas que o arquivo do titular já cobre, então a resposta à secretaria não muda.

Sem fotos da tela, como o prompt avisou. A verificação do que aparece na tela foi feita pelas asserções de texto dos dois specs de e2e.

## conformidade-reviewer · 1ª rodada · APROVADO · 2026-11-30 10:26:28 · `tasks/prd-prova-no-papel/18_task.md`

**VEREDITO: APROVADO**

Caminhos de escrita em Nota: nenhum nesta tarefa. Ela só mexe na tela do aluno, nos e2e e em documentação. Nos dois e2e a aprovação passa pela API com a sessão da professora (`ProfessoraApiClient.encerrarEAprovar` chama `POST /v1/entregas/:id/aprovar-lote`). O caminho feliz confirma na tela "Validação registrada por <professora>". Nenhum seed grava nota direto. Todos com autor humano? sim

Decisão autônoma sobre aluno: ausente

Aprovação registrada: ok. Quem garante que o aluno só vê o resultado depois da aprovação é o servidor, não a tela. Em `apps/api/src/atividade/minha-atividade/minha-atividade.service.ts:207-208`, a prova no papel sem lote aprovado volta como prova não começada. Em `:371` o diagnóstico só sai com lote aprovado. A tela nova só lê o que essas rotas devolvem e não cria atalho. O aluno com folha lida, o ausente e o de lote pendente veem a mesma `ProvaNoPapel`. Nada indica que existe correção esperando, e os testes provam isso: `Atividade.test.tsx` e `e2e/aluno-prova-no-papel.spec.ts › antes da aprovação` e `› o aluno que ficou sem folha lida…`.

Supervisão do tutor: ok. A tarefa não toca o tutor.

Autonomia declarada e visível: sim, sem alteração. A prova no papel não usa IA (D83). Leitura e anulada são atos da professora, e a anulada só existe com `conferida`.

Demais itens:
- **Nota em discursiva ou redação (D55):** não se aplica, a prova é objetiva. Na tela do aluno não aparece nota, conceito nem percentual. Os dois specs e o caso 6 do caminho feliz passam a tela por `VOCABULARIO_DE_NOTA`.
- **Supervisão não é vigilância:** a tela não mostra origem da leitura, hora da leitura, versão do caderno nem "conferida". O `<dia>` vem só de `janela.abreEm` (`apps/web/src/areas/aluno/atividade.ts`, `rotuloDaProvaNoPapel`). A prova no papel não tem "Saiu da aba" nem relógio.
- **Medir o professor:** a tarefa não toca nisso.
- **Testes:** rodei `Atividade.test.tsx`, `atividade.test.ts`, `atividades.test.ts` e `ProvaEmFoco.test.tsx`: 169 casos, todos passaram. Os e2e eu não rodei.

Fotos da tela: indisponíveis, como o prompt avisou. A conferência do que chega à pessoa saiu do código e dos textos que os e2e verificam.

Bloqueantes: nenhum

Recomendações:
1. `apps/web/src/areas/aluno/atividade.ts`, no docblock de `ROTULO_DA_ANULADA`: ele cita "(D55; regra 70)", mas a D55 trata de discursiva e redação. A referência certa é RF17 e D83. A citação errada pode levar alguém a achar que a anulada tem a ver com a proibição de nota em texto do aluno.
2. `e2e/support/atividade-db.ts:229`: o helper aprova o lote com corpo `{}`. O helper já existia e é só de teste, então não bloqueia. Mas o caminho feliz completo (caso 5) é o que prova a validação da D56, com destaques abertos e registro em nome da professora. Vale deixar no docblock do helper que ele não substitui essa prova.

Arquivos auditados:
- apps/web/src/areas/aluno/ProvaNoPapel.tsx
- apps/web/src/areas/aluno/AntesDeComecar.tsx
- apps/web/src/areas/aluno/Atividade.tsx
- apps/web/src/areas/aluno/atividade.ts
- apps/web/src/api/atividades-do-aluno.ts
- e2e/aluno-prova-no-papel.spec.ts
- e2e/prova-no-papel-ponta-a-ponta.spec.ts
- docs/interface.md (§2, item da prova no papel do lado do aluno)

## frontend-reviewer · 1ª rodada · APROVADO · 2026-11-30 10:26:34 · `tasks/prd-prova-no-papel/18_task.md`

VEREDITO: APROVADO
Tela vista: não (as fotos vieram indisponíveis: a vitrine só tem as atividades online corrigidas, e as telas novas só existem nos dois e2e. Revisei pelo código e pelos e2e. A validação deve fotografar `/aluno/atividades/:id` antes e depois da aprovação, a 1366 e a 360 px.)
Estados: ok. Carregando, erro e "atividade não disponível" vêm da porta (`PortaSemDados`) e do `SemAtividade`, extraído sem mudar de comportamento. O estado vazio do aluno sem folha lida é a própria tela "Prova no papel · <dia>", que diz o próximo passo: "O resultado aparece aqui depois que quem dá a aula aprovar a correção." O estado com dado é o diagnóstico com a anulada.
Acessibilidade: ok. O dia vem como título do cartão, que o e2e acha por `getByRole('heading')`. O "Voltar" tem `min-h-11` (44 px). Os dois e2e medem `seriousViolations`. Os status usam texto, não só cor.
Chromebook fraco: ok. A tela nova é só texto, sem imagem nem lista longa, e não faz nenhuma chamada a mais. O `comecar` deixa de sair no papel, o que tira um POST. O caminho feliz roda no perfil `chromebook` (CPU 4× e rede reduzida), em seis casos em série, cada um dentro de metade do prazo.
Celular: ok pelo código e pelo e2e. Não há alvo novo abaixo de 44 px nem nada que dependa de hover. `aluno-prova-no-papel.spec.ts` mede `horizontalOverflow` igual a 0 e altura de alvo de pelo menos 24 px nos dois projetos. A tela de foto da prova continua sendo da professora, então nenhum fluxo do aluno exige o celular. A 1366 × 768 a página não rola (`paginaNaoRola`), e o `prd.md` não tem RF que fale em "1366".
Ação oficial protegida: sim. Não há ação oficial nesta tela. O aluno só vê a correção depois da aprovação da professora, e `comecar` não sai no papel. As mutações exigidas em `18_task.md` cobrem `precisaComecar` e a guarda do `provaEmFocoQueryOptions`.
Bloqueantes: nenhum
Verificado: rodei `vitest` em `Atividade.test.tsx`, `atividade.test.ts`, `ProvaEmFoco.test.tsx` e `atividades.test.ts`, e os 169 casos passaram. Não rodei os e2e. A tela não tem termo técnico nem texto em inglês.
Recomendações:
- `apps/web/src/areas/aluno/Atividade.tsx:67` exporta `VOLTAR` (um elemento JSX) do arquivo do componente, e `ProvaNoPapel.tsx:5` o importa de lá. `AntesDeComecar.tsx:30` mantém uma cópia igual. Seria melhor um módulo pequeno com o elemento, para que as duas telas usem a mesma peça e `ProvaNoPapel` não dependa do componente grande.
- `atividade.ts` (`TEXTO_DA_PROVA_NO_PAPEL`): "na sala" pressupõe que a aplicação foi na escola. Algo como "Esta prova é feita no papel. Não há o que responder aqui." serviria também para a prova aplicada fora da sala.
- Quando a vitrine ganhar a prova no papel (seed com lote aprovado e aluno sem folha lida), as fotos da tela do aluno entram na próxima revisão visual.

## revisor-geral · 1ª rodada · APROVADO · 2026-11-30 10:26:36 · `tasks/prd-prova-no-papel/18_task.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok
Portão local: carimbo válido ("portão local válido para o código atual (typecheck, lint, segredo, dependencias, unidade, alvo)")
Bloqueantes: nenhum

O que conferi:
- **Escopo:** as subtarefas 18.1 a 18.5 estão feitas. A tela que a tarefa entrega é a da §7b e da §9 da Tech Spec ("Aluno"). Não há rota nova nem código que pertença a uma tarefa futura.
- **Arquivos fora da lista prevista:** `AntesDeComecar.tsx`, `atividades-do-aluno.ts` e `atividades.ts` mudaram sem estar na lista. Isso está registrado em `techspec.md` §9 ("A tela do aluno, como construída na 18.0") e não cria regra nova: a Tech Spec já dizia "no lugar de `AntesDeComecar`".
- **Cenários de RF17 da tela do aluno:** cada um tem caso nomeado em `Atividade.test.tsx`, ou nos dois specs de e2e, que o `cenarios.md` exige.
- **Regra 40:** não há `.skip`, `.only`, `any`, `TODO` nem `waitForTimeout` nos arquivos novos ou alterados.
- **Vocabulário (regra 60):** "quem dá a aula" e "Seu resultado" seguem o glossário, e a tela não fala em nota, versão nem leitura.
- **Contrato:** `ProvaAntesDeComecarResponse` é estrito e não tem `versao` nem `lidaEm`. Por isso `ProvaNoPapel`, mesmo recebendo a resposta inteira, não tem como mostrar a leitura nem a versão.

Recomendações:
1. `apps/web/src/api/atividades-do-aluno.ts:202`: o valor padrão `porta = { comecou: false, modo: 'online_objetiva' }` só existe para os quatro lugares que pedem apenas o `queryKey` (`Atividade.tsx:149`, `:157`, `:510` e `fila-de-respostas.ts:218`). Um uso futuro que esquecer a `porta` e usar o `queryFn` chamaria `comecar` sem aviso. Seria melhor uma função `provaQueryKey(id)` separada e a `porta` obrigatória.
2. `apps/web/src/areas/aluno/ProvaNoPapel.tsx:5` importa `VOLTAR` de `Atividade.tsx`, que passou a exportá-lo, mas `AntesDeComecar.tsx:30` mantém outro `VOLTAR`. Ficam duas definições do mesmo link. Vale ter uma só, num módulo próprio, para que a tela nova não dependa do arquivo do componente `Atividade`.
3. `apps/web/src/areas/aluno/atividade.ts` (docstring de `ROTULO_DA_ANULADA`) cita "D55", que trata de discursiva e redação e não da anulada da objetiva. O certo é RF17 e regra 70, item 7.
4. O docblock de `ProvaNoPapel.tsx` e a `techspec.md` §9 (c) dizem que a tela "recebe só o título e a janela", mas ela recebe `ProvaAntesDeComecarResponse` inteira (`antes={dados}`). Na prática não há vazamento, porque o contrato não traz leitura nem versão. Ainda assim, ou o tipo passa a ser `Pick<…, 'titulo' | 'janela'>`, ou a frase muda para dizer o que o código faz.
5. `e2e/prova-no-papel-ponta-a-ponta.spec.ts:109`: `cena.dias` recebe duas vezes o mesmo valor, enquanto o comentário da linha 35 fala em "os dois que ela pode ter". Ou o segundo valor é recalculado depois de aplicar, como faz `aluno-prova-no-papel.spec.ts:58`, ou o campo vira um valor só.

Não houve fotos da tela para conferir: a vitrine não tem prova no papel, e as telas novas só aparecem nos dois specs de e2e. A parte de 360 px, alvos de toque e quatro estados fica com o `frontend-reviewer`.

## test-engineer · 1ª rodada · APROVADO · 2026-11-30 10:28:36 · `tasks/prd-prova-no-papel/18_task.md`

VEREDITO: APROVADO

**Cenários exigidos:**
- **Caminho feliz:** antes da aprovação aparece "Prova no papel · <dia>" sem "Começar". Depois da aprovação, o diagnóstico aparece sem nenhum `POST comecar`. O e2e `chromebook` percorre a prova inteira: aplicar, imprimir, ler três fotos com uma conferência, encerrar, aprovar e a aluna ver.
- **Bordas:**
  - a anulada e o branco no mesmo aluno;
  - a posição com a versão diferente da original;
  - o dia da janela no fuso da escola (02:30 UTC de 25/11 é 24/11);
  - a hora da leitura, a versão e o relógio do computador diferentes da janela;
  - o aluno que perdeu a avaliação (a Bia sem folha lida, depois da aprovação);
  - a online não começada, que continua chamando `comecar`, e a online já começada, que não chama;
  - a rota `/prova` digitada no papel, antes e depois da aprovação;
  - a leitura que volta "aberta, com limite e sem envio", que não vai para a tela de foco.
- **Permissão:** o aluno não alcança a tela de foco nem escreve nada (nenhum POST, nenhum `/tempo`). O 404 de outra turma ou de outra escola é da rota e fica no `prova-no-papel-isolamento.int.test.ts` da 10.0, porque esta tarefa só mexe em tela.
- **Isolamento:** a Ana vê o resultado, sai, e a Bia entra na mesma aba sem ver o resultado da Ana. A leitura da Ana, segurada no caminho e solta depois de a Bia entrar, não troca a tela da Bia.
- **Concorrência:** não se aplica, porque a tela não chama `comecar` no papel. A corrida que existe é a resposta atrasada, e ela tem caso com `page.route` e `gate()`.

**Cobertos:** as 17 linhas da tabela, cada uma com o caso citado pelo nome e todos existentes:
- `Atividade.test.tsx`: os 12 casos do describe da 18.0, mais "a enviada diz quando enviou…" e "a professora encerra com uma escolha ainda no ar…";
- `atividade.test.ts` e `atividades.test.ts`: o rótulo, o fuso e `diaNaEscola`;
- `e2e/aluno-prova-no-papel.spec.ts`: os 6 casos;
- `e2e/prova-no-papel-ponta-a-ponta.spec.ts`: os passos 1 a 6.

Rodei as quatro suítes de unidade da tela do aluno (`Atividade.test.tsx`, `atividade.test.ts`, `atividades.test.ts`, `ProvaEmFoco.test.tsx`): 169 casos verdes, 0 vermelhos. Os e2e não rodei.

A seção "Mutações" confere com o `git diff`:
- os dois termos de `provaEmFocoQueryOptions`;
- os dois de `precisaComecar` e o ponto onde ele é chamado;
- os quatro de `estaEmProva`;
- os dois da porta e os dois ternários dela;
- o rótulo da anulada e o do branco;
- o cartão do fim e a guarda do `Respondendo`;
- o rótulo do dia;
- as linhas movidas para `CartaoDoFim` e `SemAtividade`.

Não achei condição nova sem bloco. Conferi no código os que eu suspeitava que ficassem vermelhos pelo motivo errado, e todos chegam à cláusula:
- `fase = noPapel ? …`: o caso "nunca vai para a tela de foco" usa `estado: 'aberta'`;
- `precisaComecar → !porta.comecou`: o segundo bloco de "a prova online que já começou…" monta o papel com `comecou: false` e conta os POST;
- `perdidas`: o caso novo do encerramento com uma escolha ainda no ar.

Não há `.skip`. A rede falsa só substitui a API, e a API real está nos e2e. Não há IA nesta tarefa.

**Bloqueantes:** nenhum.

**Recomendações:**
1. **O caso "outra janela, outro dia" não mostra outro dia.** Ele está em `apps/web/src/areas/aluno/Atividade.test.tsx:1002`. Com `abreEm` às 02:30 UTC de 25/11 o resultado é 24/11, o mesmo dia de `JANELA_DO_PAPEL`. Ele prova o fuso, mas não que o rótulo segue o `abreEm`.
   - Depois da aprovação, o `aprovadoEm` de `diagnosticoDoPapel` (`:936`) também cai em 24/11.
   - Por isso nenhum caso de tela distingue o dia da janela do dia da aprovação: uma tela que tirasse o dia do diagnóstico passaria.
   - Sugestão: usar uma janela em outro dia (26/11, por exemplo) e, em "o dia é o da janela da aplicação" (`:969`), um `aprovadoEm` num dia diferente.
2. **A tela diz algo falso ao aluno que perdeu a avaliação.** O texto está em `apps/web/src/areas/aluno/atividade.ts:117` e é mostrado em `ProvaNoPapel.tsx:19`.
   - Depois da aprovação, a Bia ainda lê "O resultado aparece aqui depois que quem dá a aula aprovar a correção.", mas o lote já foi aprovado e o resultado dela nunca virá.
   - O e2e "o aluno que ficou sem folha lida…" não confere esse texto, e `docs/interface.md` §2 descreve a mesma tela para o ausente.
   - A tela não consegue saber se o aluno estava ausente, porque o contrato da prova não começada não traz `estado`. Um texto neutro resolve, como "Se você fez a prova, o resultado aparece aqui depois…". Encaminho ao `frontend-reviewer` e ao `conformidade-reviewer`.
3. **O caso da leitura atrasada pode não estar entregando a resposta da Ana.** Em `e2e/aluno-prova-no-papel.spec.ts:211`, `rota.fulfill(...).catch(() => undefined)` provavelmente cai no `catch`, porque a saída da Ana cancela a leitura. Aí a resposta dela nunca chega à página. O caso ainda falharia se a cache não fosse limpa (a leitura da Bia ficaria presa na da Ana), mas vale registrar se o `fulfill` entregou ou foi abortado, para o título não prometer mais do que o caso prova.
4. **O termo `modo === 'online_objetiva'` de `precisaComecar` só é alcançado por um estado montado à mão.** O caso papel com `comecou: false` vai para `ProvaNoPapel` antes de chegar a `Atividade`, então o segundo bloco de "a prova online que já começou…" (`Atividade.test.tsx:1051`) monta `Atividade` direto. Como defesa vale. Na tabela, a linha "lote aprovado: nenhum POST comecar" na verdade prova o `!porta.comecou`, e o texto da linha poderia dizer isso.
5. **Detalhe de texto:** em `e2e/prova-no-papel-ponta-a-ponta.spec.ts:109`, os dois valores de `cena.dias` são iguais, embora o comentário em `:35` fale "nos dois que ela pode ter". Basta um só, ou ajustar o comentário.

## privacy-guardian · 2ª rodada · APROVADO · 2026-11-30 11:00:29 · `tasks/prd-prova-no-papel/18_task.md`

VEREDITO: APROVADO

Esta é a 2ª rodada. Auditei só o diff entre as árvores `b4aec1b1` e `9f21fe5f` e o que ele afeta. A 1ª rodada não deixou correção exigida; o diff aplica as recomendações 1 a 7 da ordem `.processo/ordens/18_task-r1.md`.

Campos pessoais tocados: nenhum novo. A tela da prova no papel continua mostrando só o título e o dia em que a janela abre. No resultado aparecem o nome de quem aprovou e o dia da aprovação, que já eram do contrato.

Fora da tabela de dados do docs/lgpd.md: nada. Não há migration, contrato nem campo novo.

Autorização por objeto: ok. A rodada não mexe em rota nem em leitura da API. Agora a `porta` é obrigatória em `provaQueryOptions` (`apps/web/src/api/atividades-do-aluno.ts:210`). Com isso, quem esquecer de passá-la não volta a mandar o `POST …/comecar` da prova no papel. A chave do cache é só por atividade (`provaQueryKey`, linha 126), e o cache é de quem está na sessão. Confirmei os chamadores: o único que faz a leitura (`Atividade.tsx:480`) passa a `porta`. Os outros três (`Atividade.tsx:142`, `:150` e `:503`, mais `fila-de-respostas.ts:218`) usam só a chave.

Logs: limpos. As peças novas (`VoltarParaTarefas.tsx` e `prova-no-papel/ProvaNoPapel.tsx`) não têm log. A anotação do e2e (`e2e/aluno-prova-no-papel.spec.ts`, "leitura da Ana") só diz se a leitura foi entregue ou abortada, sem dado nenhum.

Auditoria: nada novo que a exija. A rodada não cria exportação, leitura por coordenação ou rede, alteração de nota, alteração de permissão nem aprovação de saída de IA.

Envio externo: nenhum.

Seed/fixture: sintético. As fixtures usam "Professora Sintética", "Trecho sintético.", UUIDs de teste e datas fixas; os alunos do e2e são Ana, Bia e Caio, todos de teste.

Recomendações da 1ª rodada, conferidas:
- **`porta` obrigatória e `provaQueryKey`:** feito.
- **Um só "Voltar para Tarefas":** feito, em `VoltarParaTarefas.tsx`. A tela da prova no papel não depende mais de `Atividade.tsx`.
- **Tipo da tela da prova no papel:** agora é `Pick<ProvaAntesDeComecarResponse, 'titulo' | 'janela'>` (`prova-no-papel/ProvaNoPapel.tsx`). O compilador passa a recusar a tela que tentar ler a hora da leitura ou a versão do caderno, então o comentário e a Tech Spec §9 (c) dizem a verdade.
- **Comentário de `ROTULO_DA_ANULADA`:** agora cita RF8, RF17 e D83, no lugar da D55.
- **Dia da janela contra o dia da aprovação:** o teste em `Atividade.test.tsx` usa uma aprovação em 28/11 com a janela em 24/11, e janelas em 26/11 e 27/11. Uma tela que tirasse o dia do diagnóstico quebraria o teste.
- **Leitura atrasada da Ana e `cena.dia`:** ajustados nos dois specs de e2e.

Fecho: a rodada não tira nada da resposta à secretaria. O que o sistema guarda sobre o aluno e para onde foi não mudou, e a tela recebe menos do que antes.

Bloqueantes: nenhum.

Recomendações:
- O "Anulada (conta como erro)" escrito em três arquivos já está no `TODO.md`, para ir ao `@educa/shared`.
- O aluno ausente lê, depois da aprovação, que o resultado ainda vai aparecer. Já está no `TODO.md` para o Arquiteto. Não vaza dado, mas promete ao menor um resultado que nunca chega; vale decidir o texto antes do piloto.

Não vi fotos da tela: a vitrine ainda não tem prova no papel. A tela foi conferida pelo código e pelos dois specs de e2e.

## conformidade-reviewer · 2ª rodada · APROVADO · 2026-11-30 11:00:32 · `tasks/prd-prova-no-papel/18_task.md`

VEREDITO: APROVADO

A 2ª rodada não tinha correção a conferir: a 1ª foi APROVADA sem bloqueante. Auditei o diff da ordem `.processo/ordens/18_task-r1.md` (itens 1 a 7) e o que ele afeta. As mudanças só reorganizam código da tela do aluno. Nenhuma toca nota, saída de IA, tutor, agente ou indicador de professor. Não houve fotos da tela, porque a vitrine não tem prova no papel; o item visual ficou no `TODO.md` para o Validador.

Caminhos de escrita em Nota: nenhum novo nesta rodada; o diff só muda tela e cache do cliente. Todos com autor humano? sim, nada mudou desde a 1ª rodada.
Decisão autônoma sobre aluno: ausente
Aprovação registrada: ok. Na prova no papel, o resultado só aparece ao aluno depois que a professora aprova o lote. A tela "antes da aprovação" (`apps/web/src/areas/aluno/prova-no-papel/ProvaNoPapel.tsx`) mostra só título, dia da janela e o texto de espera. Agora o tipo dela aceita só `titulo` e `janela` (`Pick`), então nem a versão do caderno nem a hora da leitura chegam a ela.
Supervisão do tutor: ok, não foi tocado.
Autonomia declarada e visível: sim, não foi tocada.

O que conferi no diff:
- `provaQueryOptions` (`apps/web/src/api/atividades-do-aluno.ts:210`) agora exige `porta`. A única chamada que sobrou (`Atividade.tsx:480`) a passa. Os outros lugares usam só `provaQueryKey(id)` para gravar no cache e invalidar (`Atividade.tsx`, `fila-de-respostas.ts`). Por isso nenhum caminho volta a mandar `comecar` para a prova no papel sem querer.
- O docblock de `ROTULO_DA_ANULADA` (`apps/web/src/areas/aluno/atividade.ts:113`) deixou de citar D55 e regra 70 e passou a citar RF8, RF17 e D83, o que está certo. "Anulada (conta como erro)" registra a decisão da professora na conferência e é mostrado depois da aprovação. Não é saída de IA nem nota proposta.
- `VoltarParaTarefas.tsx` é só um link de navegação, sem texto que leve a usar mais o produto.
- Nada no diff ou nos arquivos novos tem nota, conceito ou sugestão de nota em discursiva ou redação, nem inferência emocional ou medida de comportamento do aluno. Nada mede o professor.
- Os testes novos (o dia vindo de `abreEm` e não do diagnóstico, as janelas de 26/11 e 27/11, e a leitura atrasada da Ana com anotação do que aconteceu) reforçam que a tela não mostra dado de leitura nem dado de outro aluno.

Bloqueantes: nenhum

Recomendações:
- O aluno ausente, depois da aprovação, ainda lê que o resultado "aparece aqui depois que quem dá a aula aprovar", e esse resultado nunca virá. Não fere a regra 70, mas a tela promete algo falso. O item está no `TODO.md` com o Arquiteto como dono, e convém decidir antes do piloto.
- O texto "na sala" de `TEXTO_DA_PROVA_NO_PAPEL` também está no `TODO.md`. Fica sem efeito de conformidade.

Arquivos relevantes:
- .processo/ordens/diff-18_task-r2.txt
- apps/web/src/api/atividades-do-aluno.ts
- apps/web/src/areas/aluno/prova-no-papel/ProvaNoPapel.tsx
- apps/web/src/areas/aluno/atividade.ts

## frontend-reviewer · 2ª rodada · APROVADO · 2026-11-30 11:00:34 · `tasks/prd-prova-no-papel/18_task.md`

VEREDITO: APROVADO
Tela vista: não. A vitrine não tem prova no papel, então não há foto das telas novas. Revisei pelo diff da rodada 2 e pelo código da árvore, e a tela será vista na validação. A tela do aluno já saiu pelo spec de e2e. A lista `Rolam` está vazia.
Estados: ok. Carregando, erro e não encontrada seguem em `SemAtividade` e `PortaSemDados`, que só trocaram o link de voltar. A prova no papel antes da aprovação é a tela de espera, com texto que diz o que acontece. Depois da aprovação é o resultado.
Acessibilidade: ok. `VoltarParaTarefas.tsx` é uma peça só, com `min-h-11` (44 px), ícone `aria-hidden` e texto "Voltar para Tarefas". As três telas (atividade, "Antes de começar" e prova no papel) usam o mesmo link, então não há mais versão divergente.
Chromebook fraco: ok. A rodada não mexe em lista nem imagem. A prova no papel não manda `comecar`, e `provaQueryOptions` passou a exigir `porta`. Conferi na árvore que o único chamador fora do módulo da API, `Atividade.tsx:480`, passa a porta. Não sobrou nenhum uso de `VOLTAR`.
Celular: ok. Tela de texto simples, com o link a 44 px. A rodada não traz mudança de layout.
Ação oficial protegida: sim. A tela do aluno só lê, não há ação oficial nela. A aprovação do lote é do professor e não mudou nesta rodada.

Correções da rodada anterior: as sete ordens (itens 1 a 7) foram feitas.
- `provaQueryKey(id)` existe, e `porta` é obrigatória em `provaQueryOptions`.
- Existe um só `VoltarParaTarefas.tsx`.
- `ProvaNoPapel.tsx` foi para `areas/aluno/prova-no-papel/` e recebe `Pick<…, 'titulo' | 'janela'>`.
- O docblock de `ROTULO_DA_ANULADA` foi ajustado.
- O caso do dia usa duas janelas (26/11 e 27/11 em São Paulo, com UTC de 28/11) e dá `28/11` como data da aprovação, o que prova que o rótulo vem de `abreEm`.
- O caso da leitura atrasada anota se a página recebeu a resposta ou a abortou.
- `cena.dia` é um só valor.

Bloqueantes: nenhum.

Recomendações (já registradas no `TODO.md`, sem aplicar):
- `TEXTO_DA_PROVA_NO_PAPEL` diz "na sala", e a prova aplicada fora da sala não é "na sala".
- O aluno ausente, depois da aprovação, lê "O resultado aparece aqui depois que quem dá a aula aprovar a correção.", e o resultado dele nunca virá. Esta e a de cima são decisão de texto do Arquiteto e mexem em `docs/interface.md` §2. Decidir as duas juntas.
- Quando a vitrine ganhar a prova no papel, fotografar a tela do aluno antes e depois da aprovação. A semente é `tools/vitrine/escola.ts`.
- Levar `ROTULO_DA_ANULADA` para `@educa/shared`.

## infra-guardian · 2ª rodada · APROVADO · 2026-11-30 11:01:00 · `tasks/prd-prova-no-papel/18_task.md`

VEREDITO: APROVADO
Caminho quente tocado: prova (só a tela do aluno; nada muda na API, na fila, na IA ou na migration)
Rate limit: ok (a rodada não toca a API)
Fila e prioridade: ok (não se aplica)
Concorrência: protegida. `provaQueryKey(id)` gera a mesma chave de antes, `[...PROVA_QUERY_KEY, id]`. Por isso a fila de respostas (`apps/web/src/areas/aluno/fila-de-respostas.ts:218`) continua gravando o "Resposta salva" na mesma entrada do cache que a tela lê. A resposta salva por item, que é idempotente, não mudou.
Índice e paginação: ok (não se aplica)
Degradação de IA: não se aplica
Migration: não se aplica
Métrica e alerta: ok (não se aplica)
Bloqueantes: nenhum

Conferi as sete correções pedidas na ordem da 1ª rodada (`.processo/ordens/18_task-r1.md`):
- **`porta` obrigatória e `provaQueryKey(id)`:** feito. O único lugar que chama `provaQueryOptions` (`apps/web/src/areas/aluno/Atividade.tsx:480`) passa a `porta`. Os outros três lugares, que só precisam da chave, usam `provaQueryKey`. Sem o valor padrão de antes, nenhum caminho volta a mandar `POST …/comecar` sem querer, e isso alivia a carga da manhã de segunda. O `tsc --noEmit` do `apps/web` passa limpo.
- **Um só `VoltarParaTarefas.tsx`:** feito. Não sobrou nenhum `VOLTAR` em uso.
- **`ProvaNoPapel.tsx` em `areas/aluno/prova-no-papel/`, recebendo `Pick<…, 'titulo' | 'janela'>`:** feito.
- **Docblock de `ROTULO_DA_ANULADA`:** feito.
- **Casos do dia (26/11 e a virada de 27/11 para 28/11), com `aprovadoEm` diferente da janela:** feitos.
- **Caso da leitura atrasada:** feito. O e2e agora anota se a página recebeu ou abortou a leitura atrasada.
- **`cena.dia` único:** feito.

Recomendações:
- Fica a recomendação da 1ª rodada, já registrada no `TODO.md`: anotar na validação da F6b que a prova online já começada não manda mais `POST …/comecar` ao reabrir a tela. Por isso a carga real fica um pouco abaixo do cenário `infra/k6/prova-online.js`.

## revisor-geral · 2ª rodada · APROVADO · 2026-11-30 11:01:06 · `tasks/prd-prova-no-papel/18_task.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok. A lista nova de arquivos fora do previsto (`fila-de-respostas.ts`, `VoltarParaTarefas.tsx` e a pasta `prova-no-papel/`) está registrada na `techspec.md` §9, "A tela do aluno, como construída na 18.0", e na tabela de divergências do `18_task.md`. A arquitetura não muda, então o `cenarios.md` não precisa de nada.
Portão local: carimbo válido (typecheck, lint, segredo, dependências, unidade, alvo)
Bloqueantes: nenhum

As sete recomendações da ordem `.processo/ordens/18_task-r1.md` foram feitas:
1. `provaQueryOptions` agora exige a `porta`, sem valor padrão (`apps/web/src/api/atividades-do-aluno.ts:210`), e a chave saiu para `provaQueryKey(id)`. As quatro chamadas que só querem a chave (`Atividade.tsx`, duas em `Respondendo` e uma no efeito de `encerradaNoServidor`, e `fila-de-respostas.ts:218`) já usam `provaQueryKey`. O único `useQuery(provaQueryOptions(…))` que sobrou passa a porta (`Atividade.tsx:480`).
2. O link "Voltar para Tarefas" é uma peça só, `apps/web/src/areas/aluno/VoltarParaTarefas.tsx`, usada pelas três telas. Não sobrou `VOLTAR` em `Atividade.tsx` nem em `AntesDeComecar.tsx`.
3. O comentário de `ROTULO_DA_ANULADA` cita RF8, RF17 e D83. Conferi no `prd.md`: a RF8 define a anulada ("conta como erro") e a RF17 trata do que o aluno vê depois da aprovação.
4. `ProvaNoPapel` recebe `Pick<ProvaAntesDeComecarResponse, 'titulo' | 'janela'>`, e o docblock e a Tech Spec dizem isso. O arquivo foi para `areas/aluno/prova-no-papel/` por causa da trava de tamanho de pasta.
5. O teste da janela agora prova o dia da janela, e não só o fuso: uma janela em 26/11 e outra em 27/11 no horário da escola, conferindo que 24/11 não aparece. No caso "o dia é o da janela", o `aprovadoEm` é 28/11, e o rótulo continua 24/11 enquanto 28/11 aparece na tela. Uma tela que tirasse o dia do diagnóstico agora falha.
6. O caso da leitura atrasada da Ana registra numa anotação se a página recebeu a resposta ou a abortou, e o título promete só o que o caso prova.
7. `cena.dias` virou `cena.dia`, um valor só, e o comentário diz por quê.

As três mutações novas, ligadas às chamadas de `provaQueryKey` que gravam no cache ou invalidam a leitura, estão em "Mutações" (35 blocos, nenhum faltando). A tabela "Sem aplicar" foi copiada para "Recomendações sem aplicar" do `18_task.md`, e o `TODO.md` ganhou as cinco linhas que ela manda para lá.

Recomendações:
- `apps/web/src/areas/aluno/Atividade.test.tsx`, caso "outra janela, outro dia": as duas janelas rodam num `for` com `cleanup()` no fim de cada volta. Se a primeira falhar, a mensagem não diz qual janela foi. Dá para usar `it.each`, ou pôr o `dia` na mensagem do `expect`.
- `apps/web/src/api/atividades-do-aluno.ts`, docblock de `provaQueryKey`: está numa linha só, muito longa. Quebrar em linhas como os docblocks vizinhos facilita a leitura.

## test-engineer · 2ª rodada · APROVADO · 2026-11-30 11:01:17 · `tasks/prd-prova-no-papel/18_task.md`

VEREDITO: APROVADO

**Cenários exigidos** (os mesmos da 1ª rodada; nesta audito só o diff e o que ele afeta):
- Sem mudança de comportamento:
  - `provaQueryOptions` agora exige a `porta`, e quem só quer a chave usa `provaQueryKey(id)`.
  - O link de voltar virou uma peça só, `VoltarParaTarefas`.
  - `ProvaNoPapel` mudou de pasta e só recebe título e janela.
- Itens 5 a 7 da ordem: os testes passam a provar que o dia mostrado vem do `abreEm` da janela, e não da aprovação nem de outro campo. O e2e passa a dizer o que de fato prova.

**Cobertos:**
- **Item 1.** O valor padrão da `porta` saiu.
  - O único chamador de `provaQueryOptions` é `Atividade.tsx:480`, e ele passa a `porta`. O compilador recusa quem a esquecer.
  - Os três lugares que só gravam ou invalidam a chave (`Atividade.tsx` duas vezes e `fila-de-respostas.ts`) usam `provaQueryKey`.
  - Cada um tem o seu bloco em "Mutações" (35 blocos, 0 linhas faltando).
  - Os três blocos novos esvaziam o efeito (`(lida) => lida`, `if (false)`, `(prova) => prova`) e deixam o arquivo compilando. Por isso o vermelho vem de um caso que rodou, e não de erro de carga.
- **Item 2.** Não sobrou nenhum `VOLTAR` em `apps/web/src`. As três telas importam `apps/web/src/areas/aluno/VoltarParaTarefas.tsx`.
- **Item 3.** O comentário de `ROTULO_DA_ANULADA` agora cita RF8, RF17 e D83, e não mais a D55.
- **Item 4.** `ProvaNoPapel` recebe `Pick<…, 'titulo' | 'janela'>`, e o docblock e a Tech Spec §9 (c) dizem o mesmo.
- **Item 5.** Este é o ganho real da rodada, em `Atividade.test.tsx`:
  - No caso "o dia é o da janela", a aprovação passa a ser em 28/11. O caso confere que 28/11 aparece na tela e que o título é exatamente "Prova no papel · 24/11". Uma tela que tirasse o dia do diagnóstico agora falha.
  - "Outra janela, outro dia" usa 26/11, o que prova que o rótulo segue o `abreEm`.
  - O mesmo caso usa 02:30 UTC de 28/11, que no fuso da escola é 27/11, o que prova o fuso. Ele também confere que o 24/11 das outras fixtures não aparece.
- **Item 6.** O caso da Ana registra numa anotação se a resposta segurada chegou à página ou foi abortada, e o título não promete mais do que isso.
- **Item 7.** `cena.dia` é um valor só, calculado do mesmo `agora - 60 min` que o passo 1 digita em "Abre em" (`prova-no-papel-ponta-a-ponta.spec.ts:109` e `:116`). A asserção do passo 6 compara o título exato.
- **Execução:** `npx vitest run apps/web/src/areas/aluno/Atividade.test.tsx` passou, 49 de 49.
- **Sem problemas:** não há `.skip`, teste comentado nem mock que esconda a regra. Nada no diff toca IA nem cria operação concorrente nova.

**Bloqueantes:** nenhum.

**Recomendações:**
1. `e2e/aluno-prova-no-papel.spec.ts`, caso da leitura atrasada da Ana: a anotação registra o caminho, mas o caso passa nos dois.
   - Se a página sempre aborta a leitura da Ana, o caminho "a resposta chega depois de a Bia estar na tela" nunca roda.
   - O que sustenta a regra é a asserção sobre a tela da Bia, e ela vale nos dois casos.
   - Vale o Validador olhar a anotação em algumas execuções da esteira. Se for sempre "abortada", basta o título dizer só isso.
2. `provaQueryKey` não tem caso próprio. Está coberto pelos três blocos de mutação que passam por ela, então não precisa de teste unitário.
