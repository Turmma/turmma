# Achados das revisões — `tasks/prd-correcao-e-atencao/11_task.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## tenancy-guardian · 1ª rodada · APROVADO · 2026-12-04 05:55:29 · `tasks/prd-correcao-e-atencao/11_task.md`

VEREDITO: APROVADO
Tabelas verificadas: nenhuma tabela nova. A tarefa não altera `apps/api` nem `packages` (o `git status` não mostra nada ali), e a `contestacao` vem da 8.0.

Queries verificadas: o front chama os endpoints da 8.0 sem passar escopo.
- `apps/web/src/areas/professor/atividades/api/contestacoes.ts` faz `GET /v1/atividades-aplicadas/:id/contestacoes` e `POST /v1/contestacoes/:id/recusar`. O corpo leva só `{ justificativa }`, nada de `escolaId` nem `anoLetivoId`, nem no corpo nem na query string.
- Em `e2e/support/aluno-api.ts`, `contestarPelaApi` manda só `{ questao, alternativa }`.
- Em `e2e/support/atividade-db.ts`, `recusarContestacao` lê a lista e recusa pelo id com o token da professora.
- O `escolaId` de `e2e/aluno-contestacao.spec.ts:47-51` só aparece no preparo do banco sintético, nunca num pedido à API.
- Nenhum `@Unscoped()` novo.

Teste de isolamento: presente e efetivo. Esta tarefa não traz módulo novo de backend; os testes da 8.0 continuam no lugar e sem mudança.
- `apps/api/src/atividade/contestacao/recusa.int.test.ts:435`: o professor de outra escola, o de vínculo encerrado, o de outra disciplina e o aluno recebem `NAO_ENCONTRADO` na lista e na recusa, e nada muda.
- `recusa.int.test.ts:514`: no repository, os ids da escola B no contexto da A não acham nem recusam, inclusive trocando só a escola ou só o ano.
- `apps/api/src/atividade/contestacao/contestacao.int.test.ts:299` e `:328`: os mesmos casos do lado do aluno.

Os testes do repository quebrariam se a cláusula de escola ou de ano saísse.

Bloqueantes: nenhum.

Recomendações:
- `e2e/support/assistente.ts`, na rota `contestacoes` do mock: a lista devolve `this.contestacoes` sem filtrar pelo `atividadeAplicadaId` da URL. Hoje não afeta nada, porque o mock tem uma aplicação por cenário. Mas se um cenário futuro tiver duas aplicações, a tela mostraria contestações de outra aplicação e o e2e não pegaria o erro. Filtrar pela aplicação deixa o mock igual à API.
- `e2e/support/atividade-db.ts`, `recusarContestacao`: a função recusa a primeira da lista sem conferir que ela está `aberta`. Recomendo selecionar pelo estado em vez de confiar na ordem.

## infra-guardian · 1ª rodada · APROVADO · 2026-12-04 05:55:42 · `tasks/prd-correcao-e-atencao/11_task.md`

VEREDITO: APROVADO
Caminho quente tocado: nenhum. A tarefa só mexe na tela da professora e no apoio do e2e. Não há endpoint, migration, fila nem IA novos.
Rate limit: ok. Nenhuma rota nova. A tela usa `GET …/contestacoes` e `POST /v1/contestacoes/:id/recusar`, que já existiam desde a 8.0.
Fila e prioridade: ok. Não se aplica, nada vai para a fila.
Concorrência: protegida. Na tela, o `enviando` em `apps/web/src/areas/professor/atividades/ContestacoesDaQuestao.tsx:116` segura o clique duplo, e há teste para isso ("dois cliques no mesmo instante mandam uma recusa só"). No servidor, o `update` só grava quando a contestação ainda está `aberta`, em `apps/api/src/atividade/contestacao/contestacao.repository.ts:167-176`. Quando chega um pedido depois de outra decisão, a resposta é `CONTESTACAO_JA_DECIDIDA` e a tela relê a lista.
Índice e paginação: ok. A tela lê a lista de uma atividade só, e o repositório a corta em `MAXIMO_DE_CONTESTACOES_POR_APLICACAO` (linha 117). A contagem na lista da turma é uma subquery que começa por `escolaId` e `anoLetivoId` (`atividade-aplicada.repository.ts:128`), e é da 8.0. Não há polling nem `refetchInterval`.
Degradação de IA: não se aplica.
Migration: não se aplica.
Métrica e alerta: ok. Não entrou código novo em caminho quente.
Bloqueantes: nenhum.
Recomendações:
- `apps/web/src/areas/professor/atividades/api/contestacoes.ts:19`: com `gcTime: 0`, cada volta à aba Resumo pede a lista de novo. O custo é baixo, porque o teto é por atividade e só a professora da turma usa essa tela. Se a medida da rajada da manhã mostrar esse GET entre os mais chamados, vale pôr um `staleTime` curto.

## conformidade-reviewer · 1ª rodada · APROVADO · 2026-12-04 05:55:44 · `tasks/prd-correcao-e-atencao/11_task.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum nesta tarefa. A mudança é só de tela e e2e, e nenhuma tabela é gravada direto no banco. As duas escritas que a tela dispara são da professora: `POST /v1/contestacoes/:id/recusar` (da 8.0, com a justificativa dela) e `POST …/gabarito` (da 10.0, a correção do gabarito, que refaz o lote como pendente e pede aprovação de novo). Todos com autor humano? sim.

Decisão autônoma sobre aluno: ausente. "Aceitar" não grava nada: abre o diálogo de corrigir o gabarito com a alternativa do aluno já marcada, e confirmar exige outro clique. A alternativa marcada de antemão vem do aluno, não da IA (`CorrigirGabarito.tsx:256`; o teste `Aprovar.test.tsx` "sem corrigir nada" prova que nenhum POST sai). Na foto `…Aceitar…questão-1--computador-2.png`, o diálogo diz que a turma volta a "para revisar" e que o resultado anterior vale até a nova aprovação.

Aprovação registrada: ok. Nada nesta tarefa é saída de IA: a recusa e a justificativa são escritas pela professora. O diálogo diz "Fica registrado que você recusou, com a data e a hora." (`ContestacoesDaQuestao.tsx:22`). O registro em si é da 8.0, que já foi aprovada. A exceção do tutor (D47) não aparece aqui.

Supervisão do tutor: não se aplica, a tarefa não toca o tutor.

Autonomia declarada e visível: sim, sem mudança. Na foto `…--computador-1.png`, a correção aparece como saída de IA, com "Assistente · correção de objetiva" e o selo "IA", e com "Validação registrada por Professora … · 04/12, 03h22".

Conferido contra a regra 70:
- **Nota (D46/D55):** a seção nova não traz vocabulário de nota. Nas fotos aparece só "marcou D" e "Aceitar"/"Recusar", nada de nota, conceito ou pontuação. O e2e cobra `VOCABULARIO_DE_NOTA` no diálogo e na seção (`e2e/aluno-contestacao.spec.ts:200`, `:204`).
- **Supervisão não é vigilância (item 7):** a contestação aparece com o nome do aluno só para quem corrige o lote daquela aplicação. Na lista da turma vai só a contagem, sem nome (`aprovar.ts:208-213`; foto `professora--professor-turmas-…--computador.png`: "2 contestações abertas"). Não há soma por aluno, ranking nem comparação.
- **Medir o professor (itens 8 e 9):** nenhuma métrica de professor foi criada.
- **Uso induzido e saída (4b):** "Cancelar" e "Recusar" têm o mesmo tamanho, nada começa sozinho e não há contador que estimule uso.
- **Na tela:** a justificativa é orientada para a questão e não para o aluno ("Escreva sobre a questão, não sobre o aluno. O aluno lê o que você escrever.", `ContestacoesDaQuestao.tsx:23`), e a prévia "O aluno vai ler:" mostra o texto como ele vai chegar (fotos `…Recusar…questão-1--computador-2.png` e `…--celular-2.png`).

Bloqueantes: nenhum.

Recomendações:
- `ContestacoesDaQuestao.tsx:55-57`: o botão diz só "Aceitar", mas ele abre a correção do gabarito, que muda o resultado de todos os alunos da questão, e não só do aluno que contestou. O apoio da seção já explica isso ("Aceitar é corrigir o gabarito da questão"). Vale conferir com a professora no piloto se o rótulo engana. Fica para a retro.
- `e2e/support/atividade-db.ts:224-230`: `recusarContestacao` recusa a primeira da lista sem conferir se está `aberta`. Hoje funciona porque a API manda as abertas primeiro. Filtrar por `estado === 'aberta'` deixaria o apoio independente dessa ordem.

Arquivos auditados:
- apps/web/src/areas/professor/atividades/ContestacoesDaQuestao.tsx
- apps/web/src/areas/professor/atividades/api/contestacoes.ts
- apps/web/src/areas/professor/atividades/Aprovar.tsx
- apps/web/src/areas/professor/atividades/CorrigirGabarito.tsx
- apps/web/src/areas/professor/atividades/aprovar.ts
- e2e/aluno-contestacao.spec.ts

## privacy-guardian · 1ª rodada · APROVADO · 2026-12-04 05:55:52 · `tasks/prd-correcao-e-atencao/11_task.md`

VEREDITO: APROVADO

Campos pessoais tocados: o nome do aluno e o id dele, na contestação (`ContestacaoDoProfessor`: id, aluno {id, nome}, questão, alternativa, estado, justificativa, datas), mostrados só ao professor da turma; a justificativa da recusa, que é texto do professor sobre a questão; a contagem `contestacoesAbertas` na lista da turma, sem aluno. A tarefa não cria campo nem migration: é só tela e e2e sobre o contrato da 8.0.

Fora da tabela de dados do docs/lgpd.md: nada. A linha "Contestação de questão" (`docs/lgpd.md:65`) já cobre finalidade, base legal, retenção e quem lê, e diz que a justificativa nunca vai a log nem a auditoria. Nenhum campo proibido para aluno aparece.

Autorização por objeto: ok.
- As duas rotas que a tela usa vêm da 8.0. `GET /v1/atividades-aplicadas/:id/contestacoes` e `POST /v1/contestacoes/:id/recusar` exigem `contestacao.ler` e `contestacao.recusar` como `turma_vinculada`. Na matriz (`packages/shared/src/permissao/matriz.ts:291,342,393,444`), coordenação, rede e aluno estão em `nunca`. Fora do alcance, o service responde `NAO_ENCONTRADO`, inclusive para a contestação já decidida.
- A tela não manda escola, ano nem pessoa: o pedido leva só o id na URL e `{ justificativa }` (`apps/web/src/areas/professor/atividades/api/contestacoes.ts`).
- O DTO é explícito e `strictObject` (`packages/shared/src/atividade/contestacao.ts:70-80`): sem matrícula e sem quem decidiu.
- Nas fotos, o que a tela mostra bate com o DTO. Em `professora--professor-aprovar-…--computador-2.png`, cada linha diz só "Aluno Sintético Caio f757101b · marcou D", sem matrícula. No diálogo de recusa (`…button-name-Recusar-…--computador-1.png`), aparecem aluno, questão e alternativa. Na lista da turma (`professora--professor-turmas-…--computador.png`), aparece "2 contestações abertas", só a contagem e nenhum nome (`apps/web/src/areas/professor/atividades/aprovar.ts:208-213`). O painel da atividade não fala de contestação, e um teste em `AtividadesDaTurma.test.tsx` prova isso.

Logs: limpos. Não há `console.*` nos arquivos novos. A justificativa vai só no corpo do POST, e a prévia "O aluno vai ler:" fica só na tela.

Auditoria: presente onde a regra exige.
- A recusa grava auditoria só com ids, no service da 8.0 (`apps/api/src/atividade/contestacao/contestacao.service.ts:80-87`).
- O "Aceitar" só abre o diálogo de corrigir o gabarito, já auditado na 10.0, com a alternativa já escolhida. Nada é gravado sem o segundo clique: o teste em `Aprovar.test.tsx` confere que não sai nenhum POST.
- Quem lê aqui é o professor da turma, não coordenação nem rede, então essa leitura não pede auditoria.

Envio externo: nenhum. A tela não usa IA e nada vai a provedor.

Seed/fixture: tudo sintético. Os nomes são "Ana Sintética", "Bruno Sintético" e "Aluno Sintético Caio f757101b", e a escola da vitrine é "Colégio sintético da vitrine cheia". A justificativa do e2e fala da questão ("A massa molar da água soma 18 g/mol…"), não do aluno.

Pergunta de fechamento: o código responde. A contestação entra no arquivo do titular (`packages/core/src/titular/leitura-do-titular.ts`). Ela não vai a provedor de IA, e a justificativa não vai a log nem a auditoria. Esta tarefa não abre nenhum caminho novo de saída.

Bloqueantes: nenhum.

Recomendações:
1. Em `e2e/support/assistente.ts:661-663`, a rota simulada `contestacoes` devolve a mesma lista `this.contestacoes` para qualquer aplicação que tenha correção. Ela não confere se a contestação é daquela aplicação. Não vaza nada, porque é só o simulado, mas um teste futuro poderia passar mesmo com o filtro por aplicação quebrado. Vale guardar o `atividadeAplicadaId` em cada item e filtrar por ele.
2. Em `apps/web/src/areas/professor/atividades/ContestacoesDaQuestao.tsx:23`, o aviso "Escreva sobre a questão, não sobre o aluno" é a única barreira contra a professora escrever sobre a pessoa num texto que o aluno lê e que fica guardado. Isso está de acordo com a spec da 8.0. Fica registrado para a retro como candidato a lembrete também na tela do aluno, ou à AIA da correção.
3. O nome do aluno também aparece no `aria-label` dos botões ("Recusar a contestação de …, questão 1"). Para o professor da turma isso é legítimo. Só convém lembrar que esse texto aparece nos nomes de arquivo da vitrine em `.processo/vitrine/`, e esse diretório deve continuar só com dado sintético e fora de qualquer envio externo.

## revisor-geral · 1ª rodada · APROVADO · 2026-12-04 05:56:49 · `tasks/prd-correcao-e-atencao/11_task.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok
Portão local: carimbo válido (typecheck, lint, segredo, dependencias, unidade, alvo)
Bloqueantes: nenhum

O que conferi:
- **Subtarefas.** As quatro (11.1 a 11.4) estão feitas, e o código não entra em outra tarefa. O "Contestar" do aluno continua com a 12.0. Os casos da tela do aluno no e2e estão na tabela de testes desta tarefa, então não contam como escopo invadido.
- **Divergências.** As três declaradas estão no `cenarios.md`: o fluxo em quatro casos está no §4b, e o corte em 500 e as frases novas estão no §4. As frases também estão no `docs/interface.md` 1.4. A `techspec.md` §8 já manda os textos e estados para o `cenarios.md` §4, então nenhuma divergência ficou só no `11_task.md`.
- **Contrato.** Os tipos vêm de `@educa/shared` (`ContestacaoDoProfessor`, `recusarContestacaoRequestSchema`, `contestacoesAbertas`). O limite da recusa, 8 a 500, é o mesmo dos dois lados, e o erro é tipado (`CONTESTACAO_JA_DECIDIDA`).
- **Releitura da lista.** A chave das contestações fica debaixo de `CORRECAO_QUERY_KEY`. Por isso a correção do gabarito (quando se chega pelo "Aceitar") e a recusa relêem a lista junto com o lote.
- **Fotos.** Mostram o que o RF4 e a §8 pedem:
  - a seção "Contestações abertas" separada por questão, com "<nome> · marcou X";
  - "Aceitar" abre "Corrigir o gabarito da questão 1" com D já escolhida e "1 contestação marcou D e será aceita.", e corrigir ainda pede outro clique;
  - "Recusar" abre o diálogo com Aluno, Questão e Marcou no alto, o aviso do campo e o contador "0 de 500";
  - a linha da turma diz "· 2 contestações abertas".
  
  As fotos não mostram nada fora do pedido, nem vocabulário de nota.

Recomendações:
- `apps/web/src/areas/professor/atividades/ContestacoesDaQuestao.tsx:203`: o arquivo tem o nome da peça interna, mas o que a tela importa é `Contestacoes`. Fica mais fácil de achar se o nome do arquivo for o da exportação principal, ou se a peça interna for a única com esse nome.
- `apps/web/src/areas/professor/atividades/CorrigirGabarito.tsx:211` com `escolhaInicial`: se a alternativa da contestação já for o gabarito vigente (corrigido por outra aplicação do mesmo artefato antes de a lista ser relida), o diálogo abre com "Corrigir o gabarito" desligado e nenhuma frase explica o motivo. É caso raro, mas vale uma frase ou um teste.
- `e2e/support/assistente.ts:427`: a rota simulada `contestacoes` devolve `this.contestacoes` sem filtrar pelo `atividadeAplicadaId` da URL (o `tenancy-guardian` também anotou). Hoje não afeta nenhum caso, mas um teste com duas aplicações leria a lista errada.
- `apps/web/src/areas/professor/atividades/ContestacoesDaQuestao.tsx:84`: como `onSuccess` devolve a promessa de `recarregarDepoisDoLote`, o "Recusando…" só sai depois de o lote inteiro ser relido. É de propósito (está no comentário), mas na rede do perfil `chromebook` a espera pode passar a impressão de travado. Vale medir no e2e simulado, com o perfil de rede ligado.

## test-engineer · 1ª rodada · APROVADO · 2026-12-04 05:57:14 · `tasks/prd-correcao-e-atencao/11_task.md`

VEREDITO: APROVADO

**Cenários exigidos**
- **Caminho feliz:** as abertas aparecem por questão, com nome e alternativa marcada. "Aceitar" abre o diálogo da 10.0 com a alternativa do aluno já escolhida, e confirmar continua sendo outro clique. "Recusar" pede justificativa de 8 a 500 caracteres e mostra a prévia. A recusa relê a lista e a linha some. Em Atividades da turma, a linha diz "N contestações abertas" só quando há alguma, no singular quando é uma.
- **Bordas do domínio:** só contestações já respondidas, e o vazio não pode dizer "nenhuma"; duas contestações na mesma questão com alternativas diferentes; nome comprido sem onde quebrar; justificativa só de espaços, com 7, 8, 500 e 501 caracteres; dois alunos com o mesmo nome na mesma questão.
- **Erros e recomeço:** `CONTESTACAO_JA_DECIDIDA` (outro professor ou a correção do gabarito decidiu antes); prazo esgotado ou indisponível, quando não se sabe se salvou; outro erro; resposta que chega depois de o diálogo fechar.
- **Concorrência:** dois cliques no mesmo instante em "Recusar".
- **Permissão e isolamento:** professor de outra escola ou de vínculo encerrado, e coordenação, em `GET …/contestacoes` e em `recusar`. A tela só consome; quem prova é a API da 8.0 (`recusa.int.test.ts`, `gabarito.int.test.ts`, `matriz.test.ts`, `cenarios.md` linhas 77, 78, 82 e 87).
- **Privacidade:** a lista tem nome de aluno e sai da memória com a tela.
- **Fluxo e2e:** o aluno contesta, a professora vê a contagem, a professora recusa, o aluno lê.

**Cobertos**
- Cada linha da tabela "Testes que provam a regra" tem o teste com o nome citado. Conferi um a um, inclusive os itens juntados por ponto e vírgula:
  - `ContestacoesDaQuestao.test.tsx`: lista por questão; aceita e recusada não vêm; agrupamento; os 60 e 61 da lista longa; os quatro estados; os dois vazios; prévia; limites de 7, 8, 500 e 501 com espaços nas pontas; foco; cancelar; `CONTESTACAO_JA_DECIDIDA`; 504 e 503; 404; resposta atrasada que não fecha o diálogo de outro aluno; aviso apagado; vocabulário de nota.
  - `Aprovar.test.tsx`: as duas alternativas do "Aceitar" e o diálogo sem escolha quando aberto pelo resumo.
  - `AtividadesDaTurma.test.tsx`: contagem com `undefined`, 0, 1, 2 e 35, e a linha na tela.
  - e2e: os quatro "o fluxo, contra a API real", os estados da professora, o caber na janela com uma ação cheia e axe, o recomeço e as duas telas do aluno.
- **Clique duplo:** é concorrência de verdade. Os dois `fireEvent.click` caem no mesmo `act`, em `StrictMode`, antes de o botão desligar, e o teste exige uma chamada só.
- **Mutações:** `--faltando` devolve 0 linhas. Cada bloco cai numa cláusula alcançada pelo cenário citado. Exemplos:
  - `void recarregarDepoisDoLote`: o teste exige o diálogo aberto enquanto a releitura está presa.
  - `isJaDecidida` sem o código: o 404 fecharia o diálogo e releria a lista.
  - `?? 0` trocado por `as number`: o caso `undefined` escreveria "undefined contestações".
  - A exceção sem bloco (`erro instanceof ApiError`, que só estreita o tipo) está justificada.
- **`gcTime: 0`:** o e2e prova. Como o `staleTime` padrão é 30 s (`api/query-client.ts:28`), sem o `gcTime: 0` a volta à tela mostraria a lista vazia guardada, e o "Bruno Sintético · marcou D" não apareceria.
- **Testes rodados:** os três arquivos de componente passam, 147 de 147. Não há `.skip`, teste comentado nem provedor de IA. Os mocks são só da rede ou da API simulada, e o fluxo de ponta a ponta usa a API real.
- **O que não rodei:** o e2e. Ele pede o ambiente, e o prazo de metade dos 30 s por caso é cobrado pelo portão da tarefa.

**Bloqueantes:** nenhum.

**Recomendações**
1. **Dois alunos com o mesmo nome na mesma questão** (`ContestacoesDaQuestao.tsx:42`, `:139`): os dois botões ficam com o mesmo nome acessível ("Recusar a contestação de Ana Sintética, questão 2"), e o diálogo mostra só "Aluno: Ana Sintética". O pedido vai para a contestação certa, porque cada botão carrega a sua. Mas quem usa leitor de tela não sabe qual das duas já respondeu. A casa já tem o padrão "(1 de 2)" (`PainelNoPapel.tsx:213`, `Acompanhamento.test.tsx:151`). Sugiro aplicá-lo e criar o teste "dois alunos com o mesmo nome: cada botão e o diálogo dizem de qual, e o pedido leva o id do clicado".
2. **A justificativa digitada não é conferida no servidor** (`e2e/aluno-contestacao.spec.ts:135-146`): no e2e contra a API real, a recusa feita pela tela só confere a lista vazia, e o caso em que o aluno lê usa a recusa feita pela API. Uma leitura de `GET …/contestacoes` no fim, conferindo `justificativa === JUSTIFICATIVA` e `estado === 'recusada'`, fecha a corrente sem carregar tela nenhuma.
3. **"Aceitar" seguido de confirmar:** nenhum teste da 11.0 prova que a contestação aceita sai da lista depois da correção do gabarito. Hoje isso está coberto só de forma indireta: pela chave da lista debaixo da chave da correção, guardada pelo teste "recusada: a lista é relida", e pela releitura da 10.0. Um caso em `Aprovar.test.tsx` ("aceitar e confirmar relê a lista e a linha some") deixaria isso explícito.
4. **`gcTime: 0` sem teste de unidade:** só o e2e o prova. Um teste como o de `alunos-da-turma.test.ts:85` ("sem observador, o cache não guarda nome nenhum") prenderia a regra de privacidade sem depender do navegador.

Arquivos auditados, em :
- tasks/prd-correcao-e-atencao/11_task.md
- apps/web/src/areas/professor/atividades/ContestacoesDaQuestao.tsx
- apps/web/src/areas/professor/atividades/ContestacoesDaQuestao.test.tsx
- apps/web/src/areas/professor/atividades/Aprovar.test.tsx
- apps/web/src/areas/professor/atividades/AtividadesDaTurma.test.tsx
- e2e/aluno-contestacao.spec.ts

## frontend-reviewer · 1ª rodada · AJUSTES NECESSÁRIOS · 2026-12-04 05:57:46 · `tasks/prd-correcao-e-atencao/11_task.md`

VEREDITO: AJUSTES NECESSÁRIOS

Tela vista: sim (19 fotos, cheia e vazia). Foram 15 de "Revisar a correção" (resumo, "Recusar" e "Aceitar"), 2 de Atividades na escola cheia e 2 na vazia. "Revisar a correção" vazia e a seção de contestações vazia não têm foto; conferi pelo código e pelos testes. Não rodei a vitrine nem os testes.

Estados: ok. Com dado e Atividades vazia vistos na foto. Carregando, erro com "Tentar de novo" e os dois vazios das contestações conferidos no código, em `ContestacoesDaQuestao.test.tsx` e em `e2e/aluno-contestacao.spec.ts`. O vazio diz o que vai aparecer ali.

Acessibilidade: ok. Os botões têm nome acessível com aluno e questão, e as listas são nomeadas por questão. O diálogo devolve o foco a quem o abriu, ou à seção quando a linha some. O aviso usa `role="status"`, e o campo tem rótulo, dica e contador.

Chromebook fraco: ok. Acima de 60 linhas há `content-visibility`, e o e2e roda no perfil `chromebook`. A página a 2109 px já rolava antes desta spec (`TODO.md:5205`, `cenarios.md` §4b), e o `prd.md` não tem RF sobre 1366. O diálogo de recusar cabe na janela.

Celular: ok. A 360 px não há rolagem lateral, "Aceitar" e "Recusar" têm o mesmo tamanho e mais de 44 px, e nada depende de hover. O diálogo de recusar mostra os dois botões. O de corrigir o gabarito rola por dentro.

Ação oficial protegida: sim. Nada é gravado sem o segundo clique, e os dois diálogos mostram o que será decidido. O rótulo da alternativa, porém, induz a erro (bloqueante abaixo).

## Bloqueantes

**1. "Marcou" na contestação diz ao professor um fato que pode ser falso.**

Onde:
- `apps/web/src/areas/professor/atividades/ContestacoesDaQuestao.tsx:52` (`· marcou D` na lista)
- o mesmo arquivo, `:141` (linha `Marcou` no diálogo de recusar)

O que está errado:
- A alternativa da contestação é a que o aluno **acha certa** (RF3), e não a que ele respondeu na prova. `apps/api/src/atividade/contestacao/contestacao.service.ts` só exige que ela difira do gabarito do lote.
- Na mesma tela, "Marcou" e "Marcaram" significam a resposta da prova: a coluna do destaque (`Aprovar.tsx:119`, `marcouNaQuestao`) e a tabela "Por questão".
- A foto mostra a contradição. Em `professora--professor-aprovar-01a23fb7-ac8a-7e4a-b6c7-8074fff5d82f--computador-1.png` e `--computador-2.png`, a questão 1 diz "Marcaram … d: 0" e "Em branco 1", e logo abaixo "Aluno Sintético Caio · marcou D".
- O diálogo repete "Marcou D" em `…--button-name-Recusar-a-contestação-de-Aluno-Sintético-Caio-f757101b-questão-1--computador-1.png` e `--celular-1.png`.
- O professor pode concluir que o aluno respondeu D na prova e escrever, sobre essa premissa, uma justificativa que o aluno vai ler.
- O e2e não pega o caso porque o aluno responde A e contesta com A.

Correção exigida:
- Na lista, trocar por uma frase que diga o que o dado é, por exemplo "Caio · acha que a certa é D".
- No resumo do diálogo, trocar o rótulo para "Acha que a certa é".
- Atualizar `ContestacoesDaQuestao.test.tsx` (inclusive as linhas `dt` do diálogo), `e2e/aluno-contestacao.spec.ts:140` e `:181`, `docs/interface.md:290`, o item "Na tela das contestações (11.0)" do `cenarios.md` §4 e os comentários em `ContestacoesDaQuestao.tsx:38` e `:200`.

## Recomendações

1. **Caminho até as contestações (a mais importante).** A lista diz "2 contestações abertas", mas o painel não as menciona, e "Ver a correção" abre em Destaques (`AtividadesDaTurma.tsx:331-334`). As contestações ficam no fim da aba Resumo, a 2109 px no computador e mais fundo no celular. Com contagem maior que zero, vale um link "Responder 2 contestações" para `?aba=resumo`, ou a contagem no rótulo da aba.
2. **Foco depois de "Aceitar".** Depois de corrigir e fechar, a linha some e o foco vai para a situação, no topo (`Aprovar.tsx:530`). Quem ainda tem contestações para responder precisa rolar tudo de novo. Melhor voltar à seção das contestações, como a recusa faz.
3. **Hierarquia dos títulos.** "Questão 1" (`h3`, `t-cartao`, `ContestacoesDaQuestao.tsx:45`) aparece maior que "Contestações abertas" (`h2`), como se vê em `--computador-2.png`.
4. **Caixa das letras.** A tabela mostra o gabarito "a" e "Marcaram a: 0"; a contestação e o diálogo mostram "A" e "D". A tabela já era assim antes; vale padronizar em maiúscula.
5. **Semente da vitrine, fora desta tarefa.** "Acerto médio 3 de 4" e a distribuição com 1 aluno em 3 acertos não batem com "0 de 1" e "Em branco 1" nas quatro questões. Convém conferir a semente antes da validação.

## tenancy-guardian · 2ª rodada · APROVADO · 2026-12-04 06:16:26 · `tasks/prd-correcao-e-atencao/11_task.md`

VEREDITO: APROVADO

Tabelas verificadas: nenhuma tabela nem migration nova nesta rodada. O diff mexe só no frontend, nos auxiliares do e2e, na documentação e na tarefa. O seed do e2e em `e2e/support/atividade-db.ts` filtra `turma` e `disciplina` por `escola_id` e grava `escola_id`/`ano_letivo_id`.

Queries verificadas:
- `GET /v1/atividades-aplicadas/:id/contestacoes` e `POST /v1/contestacoes/:id/recusar`, em `apps/web/src/areas/professor/atividades/api/contestacoes.ts`. Os dois pedidos levam só o id do recurso no caminho e a justificativa no corpo. Não há `escolaId` no corpo nem na query string, e o escopo vem do token.
- O novo `ProfessoraApiClient.contestacoes` lê pela API com o token da professora, sem atalho no banco.
- O mock `AssistenteApiMock` agora filtra as contestações por `atividadeAplicadaId`, como a API faz. A resposta sai sem o campo extra, e os ids seguem UUID (`randomUUID`).

Teste de isolamento: presente e efetivo. Os testes de isolamento do servidor são das tarefas 7.0 e 8.0 e não mudaram. Esta rodada não acrescenta código de servidor, então não precisa de teste novo. O e2e "o fluxo, contra a API real" agora também confere no servidor que a contestação ficou recusada e guardou a justificativa digitada.

Bloqueantes: nenhum.

Recomendações:
- A chave da consulta de contestações (`[...CORRECAO_QUERY_KEY, 'contestacoes', atividadeAplicadaId]`) não inclui a escola ativa. O risco fica contido por três motivos: `gcTime: 0`, agora provado por teste; o id é UUID; e o servidor responde 404 para aplicação de outra escola. Mesmo assim, vale confirmar na retro que a troca de escola ativa limpa o cache do professor por inteiro. É um padrão que já existia, não foi introduzido aqui.

## privacy-guardian · 2ª rodada · APROVADO · 2026-12-04 06:16:31 · `tasks/prd-correcao-e-atencao/11_task.md`

VEREDITO: APROVADO

Esta é a segunda rodada. A primeira foi APROVADO e não exigiu correção, então não havia correção para conferir. Auditei o diff entre as rodadas, o que ele afeta e as fotos refeitas.

**Campos pessoais tocados:** nenhum novo. A tela continua mostrando o nome do aluno e a alternativa da contestação ao professor da turma. Mudou só o texto: "marcou C" virou "acha que a certa é C". Não há migration nem campo novo no contrato.

**Fora da tabela de dados do `docs/lgpd.md`:** nada.

**Autorização por objeto:** ok. O diff não muda nenhuma rota da API.
- O simulador do e2e agora devolve só as contestações da aplicação pedida, como a API real faz (`e2e/support/assistente.ts:302`). Antes, o teste podia ver contestação de outra aplicação sem acusar nada; agora acusaria. O 404 para aplicação sem correção continua igual.
- O novo `ProfessoraApiClient.contestacoes` (`e2e/support/atividade-db.ts:337`) lê pela API real com o token da professora. Não há leitura direta do banco.

**Logs:** limpos. Os arquivos tocados não têm `console` nem `logger`.

**Auditoria:** presente. O diff não muda o registro da recusa nem o da correção de gabarito. O e2e ganhou uma conferência de que a justificativa digitada é a que o servidor guarda, com o estado "recusada" (`e2e/aluno-contestacao.spec.ts:235`).

**Envio externo:** nenhum. A tela não usa IA e nada sai para provedor.

**Seed/fixture:** sintético. O que a foto mostra é sintético: "Aluno Sintético Caio f757101b", "Professora Sintética Helena f757101b", "Colégio sintético da vitrine cheia 345b4b6e". Os testes usam "Ana Sintética" e "Bruno Sintético".

**Fotos da tela:**
- **Resumo, no computador e no celular** (`professora--professor-aprovar-…--computador-2.png`, `…--celular-3.png`): só o professor da turma vê, e vê nome e alternativa contestada. Não aparece matrícula, nota individual nem comparação entre alunos. Quem produz isso é `apps/web/src/areas/professor/atividades/ContestacoesDaQuestao.tsx:151`.
- **Diálogo de recusar** (`…Recusar-a-contestação-de-Aluno-Sintético-Caio-f757101b-questão-1--computador-1.png` e `-2.png`): mostra aluno, questão e "Acha que a certa é". O aviso "Escreva sobre a questão, não sobre o aluno" segue lá.
- **Diálogo de aceitar** (`…Aceitar-…--computador-2.png`): mostra só a contagem, "1 contestação marcou D e será aceita", sem nome.
- **Lista de atividades da turma** (`professora--professor-turmas-01a23fb7-ac67-…--computador.png`): a contagem "2 contestações abertas" é agregada por atividade, sem soma por aluno.
- **Escola vazia** (`vazia--professora--professor-turmas-…--computador.png`): não mostra dado de pessoa.

**Pergunta de fechamento:** o diff não muda o arquivo do titular nem a lista de para onde o dado foi enviado. A contestação segue alcançável pelo caminho que a 1ª rodada já aprovou.

**Bloqueantes:** nenhum.

**Recomendações:**
- O diff traz um ganho: o novo teste em `apps/web/src/areas/professor/atividades/ContestacoesDaQuestao.test.tsx:100-112` prova que a lista com nome de aluno sai do cache da aba quando a tela sai (`gcTime: 0` em `apps/web/src/areas/professor/atividades/api/contestacoes.ts:19`). A tarefa também registrou uma mutação de teste que o confirma.
- Opcional: estender o mesmo tipo de teste de cache às outras consultas que trazem nome de aluno, como o lote de "Revisar a correção". Fica para a retro e não bloqueia.

## conformidade-reviewer · 2ª rodada · APROVADO · 2026-12-04 06:16:41 · `tasks/prd-correcao-e-atencao/11_task.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum novo nesta rodada. O diff mexe em texto ("marcou" virou "acha que a certa é"), em testes e no mock do e2e. O caminho de "Aceitar" grava pela correção do gabarito da 10.0, que já tinha passado. Ele põe a turma de volta em "para revisar", e o resultado anterior vale até a nova aprovação. A foto do diálogo mostra isso, e o novo teste em `Aprovar.test.tsx` simula o servidor devolvendo `entrega.estado: 'pendente'` depois da correção. Todos com autor humano? sim

Decisão autônoma sobre aluno: ausente. Nas fotos de "Aceitar", a alternativa do aluno vem escolhida, mas nada é gravado sem o clique em "Corrigir o gabarito". "Recusar" pede uma justificativa de 8 a 500 caracteres escrita pela professora.

Aprovação registrada: ok. As contestações não usam IA. A correção de objetiva mantém o selo "IA", a "Validação registrada por ... · 04/12, 03h22" e a volta a "para revisar" depois de corrigir o gabarito. O novo teste e2e confere que a justificativa digitada na tela é a que o servidor guarda (`e2e/aluno-contestacao.spec.ts:236`).

Supervisão do tutor: ok. O diff não toca no tutor.

Autonomia declarada e visível: sim. O diff não mexe nisso. Na tela continua o agente "Assistente · correção de objetiva", com o selo IA e a frase "Corrigi pelo gabarito... o resultado só chega aos alunos depois que você aprovar" (`professora--professor-aprovar-...--computador-1.png`).

Outros pontos que conferi:
- **D55:** nenhuma nota, conceito ou sugestão de nota em discursiva ou redação. As telas são só de objetiva.
- **Supervisão sem vigilância (item 7):** a lista agrupa por questão. Não soma contestações por aluno e não compara alunos.
- **Memória da tela:** o novo teste prova que a lista, que tem nome de aluno, sai do cache sem observador (`gcTime: 0`).
- **Professor (itens 8 e 9):** nenhum indicador de professor.
- **Escola vazia:** o estado vazio não diz nada sobre IA.

Bloqueantes: nenhum.

Recomendações:
- O diálogo de corrigir o gabarito, quando aberto por "Aceitar", diz "1 contestação marcou D e será aceita." (`apps/web/src/areas/professor/atividades/aprovar.ts:439`, visível em `.processo/vitrine/professora--professor-aprovar-01a23fb7-ac8a-7e4a-b6c7-8074fff5d82f--button-name-Aceitar-a-contestação-de-Aluno-Sintético-Caio-f757101b-questão-1--computador-2.png`). Nesta rodada a lista passou a dizer "acha que a certa é", justamente para não confundir com a resposta da prova. Alinhar essa frase da 10.0 ao mesmo termo evita a professora ler "marcou" como a resposta que o aluno deu na prova. É questão de texto, não da regra 70.

## frontend-reviewer · 2ª rodada · APROVADO · 2026-12-04 06:17:15 · `tasks/prd-correcao-e-atencao/11_task.md`

VEREDITO: APROVADO

Tela vista: sim (19 fotos lidas, cheia e vazia). São 15 de "Revisar a correção" (resumo, "Recusar" e "Aceitar"), 2 de Atividades na escola cheia e 2 na vazia. "Revisar a correção" na escola vazia e a seção de contestações vazia não têm foto. Nesta rodada auditei só o diff e não rodei testes nem a vitrine.

**Correção exigida na 1ª rodada: feita por inteiro.**
- A lista diz "acha que a certa é D" e "acha que a certa é A", nas fotos do computador e do celular.
- O diálogo de recusar traz a linha "Acha que a certa é".
- `ContestacoesDaQuestao.test.tsx` (inclusive as linhas `dt`), o e2e, `docs/interface.md`, o `cenarios.md` §4 e os dois comentários foram atualizados.
- A 360 px o texto novo quebra em duas linhas, sem cortar nem empurrar os botões.

Estados: ok. Não mudaram desde a 1ª rodada. Os títulos "Questão N", agora menores, ficam abaixo de "Contestações abertas" na hierarquia.

Acessibilidade: ok. Os nomes acessíveis dos botões e das listas não mudaram, e o `h3` continua sendo `h3`.

Chromebook fraco: ok. "Revisar a correção" tem 2105 px a 1366 × 768, e o `prd.md` não cita 1366.

Celular: ok. Não há rolagem lateral, e "Aceitar" e "Recusar" têm o mesmo tamanho e mais de 44 px. O diálogo de recusar mostra os dois botões. O de corrigir o gabarito continua rolando por dentro.

Ação oficial protegida: sim. Os dois diálogos mostram o que será decidido, e nada é gravado sem o segundo clique.

Bloqueantes: nenhum.

**Julgamento dos dois textos que você apontou** (nenhum está neste diff, e nenhum bloqueia a 11.0):

- **Resultado do aluno** (`apps/web/src/areas/aluno/contestacao/contestacao.ts:47`). Este é o mais sério dos dois e tem a mesma ambiguidade que bloqueei na 1ª rodada.
  - O mesmo cartão mostra "Você marcou: …" com a resposta da prova (`apps/web/src/areas/aluno/Atividade.tsx:369`).
  - Logo abaixo vem "o gabarito foi corrigido para a alternativa que você marcou", que se refere à alternativa da contestação.
  - Quem respondeu A e contestou D lê "Você marcou: A", "A resposta é: D" e "corrigido para a alternativa que você marcou".
  - Não reprovo a 11.0 porque o texto é da 12.0, já commitada, e o conserto já está em `TODO.md:5228`.
  - Recomendo não deixá-lo para depois da validação da spec. Sugestão: "Depois, o gabarito foi corrigido para a alternativa que você apontou como certa na contestação.", mudando junto o `cenarios.md` §4.
- **Diálogo do "Aceitar"** (`apps/web/src/areas/professor/atividades/aprovar.ts:439`). Pesa menos, porque quem "marcou" na frase é a contestação, e não o aluno. O diálogo também mostra "Gabarito novo D", e o PRD (RF4) usa o mesmo verbo.

Recomendações:
1. Corrigir o texto do aluno (`contestacao.ts:47`) antes da validação da spec, como acima.
2. Alinhar o vocabulário do diálogo de corrigir o gabarito em `aprovar.ts`, por exemplo "1 contestação aponta D como certa e será aceita.". Vale também para o caso sem nenhuma, o plural, "marcaram outra alternativa" e a frase das outras turmas ("que marcam a resposta").
3. O comentário em `apps/web/src/areas/professor/atividades/CorrigirGabarito.tsx:238` ainda diz "a que o aluno marcou". A subtarefa em `tasks/prd-correcao-e-atencao/11_task.md:26` ainda diz "alternativa marcada".

## test-engineer · 2ª rodada · APROVADO · 2026-12-04 06:17:18 · `tasks/prd-correcao-e-atencao/11_task.md`

VEREDITO: APROVADO

**Cenários exigidos:** Nesta segunda rodada a tarefa fez três coisas novas. A seção tem um novo texto ("<nome> · acha que a certa é C"). Depois de aceitar e confirmar a correção, a aceita sai da lista e a outra fica. A lista, que tem nome de aluno, não fica guardada na memória da aba quando a tela sai (`gcTime: 0`). Também apareceu um ponto novo no fluxo e2e: a justificativa digitada na tela é a que o servidor guarda. O mock do e2e agora só devolve as contestações da atividade pedida, como a API real.

**Cobertos:**
- **Aceitar e confirmar:** `Aprovar.test.tsx` › "aceitar e confirmar relê a lista: a linha da aceita some, e a outra fica". O teste confere que a linha da Ana some e que a do Bruno continua. O bloco que muda a chave da lista para `['contestacoes', id]` atinge mesmo a regra: a correção do gabarito chama `recarregarDepoisDoLote`, que recarrega tudo abaixo de `['correcao']` (`api/atividades.ts:100`). Sem esse prefixo na chave, a lista não é relida e o teste falha.
- **Memória da aba:** `ContestacoesDaQuestao.test.tsx` › "fora da tela a lista não fica guardada (`gcTime: 0`): sem observador, o cache não guarda nome nenhum". Usa o `createQueryClient` de verdade. Com `gcTime: 60_000`, a consulta ficaria no cache e a espera pelo cache vazio falharia. A mutação chega à cláusula.
- **Texto novo:** os testes de componente e os e2e foram atualizados ("acha que a certa é", e "Acha que a certa é" no diálogo de recusar). A foto `professora--…--computador-2.png` mostra o texto como esperado.
- **Fluxo e2e:** `aluno-contestacao.spec.ts:145` lê da API real que a contestação ficou `recusada` com a mesma `JUSTIFICATIVA`. É uma verificação do que o servidor guardou, não só da tela.
- **Tabela de testes:** a linha nova "o que fica na memória" e a cláusula nova da linha "Aceitar" têm teste citado pelo nome. Cada cláusula nova tem o seu bloco de mutação.
- Rodei os dois arquivos de unidade e os 89 testes passaram. Não rodei o e2e. Não há `.skip`, teste comentado nem chamada a provedor de IA no diff. A rodada anterior não exigiu correção.

**Bloqueantes:** nenhum.

**Recomendações:**
- `Aprovar.test.tsx:22`: o mock do gabarito descobre se o pedido é um POST olhando a última chamada registrada (`rede.chamadas.at(-1)`). Funciona porque o registro acontece antes da resposta, mas depende de nada mais ser pedido ao mesmo tempo. Se o `fakeNetwork` passar o método ao responder, o mock fica mais sólido.
- A linha "o fluxo" da tabela cita "os quatro" testes e2e, mas só o da recusa confere o que o servidor guardou. Dá para dizer na linha qual dos quatro faz isso.

## revisor-geral · 2ª rodada · APROVADO · 2026-12-04 06:17:30 · `tasks/prd-correcao-e-atencao/11_task.md`

VEREDITO: APROVADO

Escopo: respeitado

Aderência à Tech Spec: ok. A §8 da `techspec.md` (:199-200) diz só "as abertas, com 'Aceitar' e 'Recusar'". Trocar "marcou" por "acha que a certa é" segue o RF3 do PRD e não muda a arquitetura. A troca já está em `cenarios.md` §4 e em `docs/interface.md`.

Portão local: carimbo válido

Bloqueantes: nenhum.

Conferi as correções da ordem `.processo/ordens/11_task-r1.md` uma a uma, no diff e nas fotos:

1. **O "marcou" saiu.** A lista diz "· acha que a certa é X" (`ContestacoesDaQuestao.tsx:151`). O diálogo de recusar mostra a linha "Acha que a certa é" (`:160`). Os comentários (`:135`, `:169`), os testes (`ContestacoesDaQuestao.test.tsx:79/83/92/122`), o e2e (`aluno-contestacao.spec.ts:230/249`), o `interface.md:290` e o `cenarios.md` §4 acompanham. As fotos confirmam: em `professora--professor-aprovar-…--computador-2.png` aparece "Aluno Sintético Caio f757101b · acha que a certa é D", e em `…--button-name-Recusar-…-questão-1--computador-1.png` aparece "Acha que a certa é D".
2. **A rota simulada agora filtra pela aplicação.** Cada contestação do mock guarda a aplicação de que é, a lista filtra por ela, e a resposta sai sem esse campo, como a API (`e2e/support/assistente.ts:281-283`, `:302-303`).
3. **O apoio do e2e escolhe a contestação aberta** (`estado === 'aberta'`), em vez de recusar a primeira da lista (`e2e/support/atividade-db.ts:347`).
4. **A justificativa digitada na tela agora é conferida no servidor**, pela leitura de `GET …/contestacoes` no fim do fluxo (`aluno-contestacao.spec.ts:235`).
5. **Há teste de que a aceita sai da lista.** "aceitar e confirmar relê a lista" (`Aprovar.test.tsx:1134`) mostra a linha da Ana sumindo e a do Bruno ficando. A rede falsa registra a chamada antes de responder (`render-screen.tsx:68`), então conferir o último método como `POST` funciona. A mutação nova, que tira a chave de baixo de `CORRECAO_QUERY_KEY`, quebraria esse teste: a lista não seria relida.
6. **`gcTime: 0` tem teste de unidade** (`ContestacoesDaQuestao.test.tsx:100-112`), com uma mutação para `60_000` que o quebra.
7. **O título "Questão N" ficou menor que "Contestações abertas"** (`text-sm font-semibold`, `:143`). A foto `computador-2.png` mostra a hierarquia certa.

Recomendações:
- **`tasks/prd-correcao-e-atencao/11_task.md:311-314`:** a seção "Recomendações sem aplicar" está vazia. As 12 linhas da tabela "Sem aplicar" de `.processo/ordens/11_task-r1.md` precisam ser copiadas para lá antes do commit, senão o registro para a validação e a retro se perde. O Implementador não errou: a ordem não pediu a cópia, a falha é da Mesa. Cabe à Mesa garantir a cópia.
- **`tasks/prd-correcao-e-atencao/11_task.md:26`:** a subtarefa 11.1 ainda diz "(nome, alternativa marcada)". Vale alinhar com o novo texto ("a alternativa que o aluno acha certa"), para o documento não repetir o termo que esta rodada corrigiu.
