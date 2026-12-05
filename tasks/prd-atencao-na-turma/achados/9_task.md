# Achados das revisões — `tasks/prd-atencao-na-turma/9_task.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## tenancy-guardian · 1ª rodada · APROVADO · 2026-12-04 20:55:28 · `tasks/prd-atencao-na-turma/9_task.md`

VEREDITO: APROVADO

Tabelas verificadas: nenhuma tabela nova nem migration nesta tarefa. A semente `e2e/support/atencao-db.ts` grava `artefato`, `atividade_aplicada`, `entrega`, `tentativa_atividade`, `resposta_atividade`, `correcao`, `validacao_do_lote`, `turma` e `vinculo`, e todas recebem `escola_id` e `ano_letivo_id`. Os dois `update` (de `entrega` e de `vinculo`) filtram por `escola_id`. Os nomes são inventados ("Sintética/Sintético"). Todos os ids são UUID, gerados pelo banco ou por `randomUUID`.

Queries verificadas:
- `apps/web/src/areas/professor/turmas/api/atencao.ts`: `GET /v1/turmas/:id/atencao` leva só o `turmaId`. Nada de `escolaId` no corpo nem na query string. A chave inclui o `turmaId` e o `gcTime` é 0.
- O endpoint e o repository de `apps/api/src/atividade/atencao/` vêm da tarefa 3.0 e não mudaram nesta. O escopo pelo token e a guarda `turma_vinculada`, que devolve 404 também para turma de outra escola, foram aprovados lá. Não reauditei.
- As consultas de `tools/vitrine/escola.ts` e `tools/vitrine/escola.int.test.ts` são só de ferramenta e de teste, e filtram por `escola_id`.
- Não há consulta de rede nem `@Unscoped()` no diff.

Teste de isolamento: presente e efetivo. O isolamento no servidor está em `apps/api/src/atividade/atencao/atencao-isolamento.int.test.ts`, da tarefa 3.0, e não mudou. Nesta tarefa ele foi estendido à tela por três testes:
- `e2e/professor-sino.spec.ts`: a segunda professora, na mesma aba, não vê a marca da primeira nem na tela nem no cache.
- `e2e/professor-turma-alunos.spec.ts`, "resposta atrasada": a atenção da primeira turma não chega à segunda nem fica no cache.
- A mutação documentada na tarefa, que tira o `turmaId` da chave, derruba o caso "cada turma lê a sua".

Bloqueantes: nenhum.

Recomendações:
- `tools/vitrine/escola.int.test.ts`, consulta `daProfessora` (no caso novo "a turma com 'Precisam de atenção'…"): é a única consulta nova sem `u.escola_id = $n`; ela filtra só por e-mail e turma. Vale acrescentar o filtro, para seguir o padrão das outras consultas do arquivo. Não abre vazamento, porque é teste.
- `tools/vitrine/escola.ts` agora importa a semente de `e2e/support/`. Se a vitrine passar a rodar fora do ambiente de teste, convém mover a semente compartilhada para um módulo de ferramenta, para que a vitrine não dependa do diretório de e2e.

## infra-guardian · 1ª rodada · APROVADO · 2026-12-04 20:55:33 · `tasks/prd-atencao-na-turma/9_task.md`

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
- Na linha 218 de `apps/web/src/areas/professor/turmas/AlunosDaTurma.tsx`, a chamada `void atencao.refetch()` usa o padrão `cancelRefetch: true`. Se já houver uma leitura de `/atencao` em andamento, ela é cancelada e começa outra. A releitura da lista, duas linhas acima, usa `{ cancelRefetch: false }`. Usar o mesmo nas duas evita um pedido a mais quando a aprovação do lote e a confirmação da senha acontecem quase juntas.
- Esta tarefa não cria o `GET /v1/turmas/:id/atencao`, que veio da tarefa 3.0. Mas é aqui que a tela passa a chamá-lo toda vez que a aba Alunos abre, e também quando a janela volta ao foco depois de 30 s (`staleTime` padrão, com `gcTime: 0`). Vale incluir essa rota no cenário de carga do professor na próxima revisão do teste de carga. Assim o custo da consulta por turma fica medido com a escola cheia.

Esta tarefa só mexe na tela e na semente. A tela faz uma leitura de `/v1/turmas/:id/atencao` com cancelamento ao sair da aba (`signal`) e sem guardar a resposta depois. O resto é semente sintética para o e2e e a vitrine, fora do código de produção. Não há chamada de modelo, fila, migration, estado no servidor nem gravação concorrente. Nos e2e, o resto da casca é simulado com `mockAssistenteApi`, e nenhum teste chama provedor pago. O controle de acesso, o escopo e o índice do endpoint ficaram na tarefa 3.0 e não foram auditados de novo aqui.

## privacy-guardian · 1ª rodada · APROVADO · 2026-12-04 20:55:36 · `tasks/prd-atencao-na-turma/9_task.md`

VEREDITO: APROVADO

A tarefa mexe só na tela, nos testes e na semente. Não cria campo pessoal, migration, log, envio externo nem endpoint. A tela lê o `GET /v1/turmas/:id/atencao` que a tarefa 3.0 entregou.

**Campos pessoais tocados:** a tela mostra o nome do aluno e os motivos. Os motivos são o acerto por habilidade da BNCC ("3 de 8, em 2 atividades") e o título da atividade não enviada. O contrato é fechado (`z.strictObject`, em `packages/shared/src/atividade/atencao.ts:42-53`) e só traz `alunoId`, `nome`, `motivos[]` e `truncada`. Não vem matrícula, média, nota, posição nem dado de comportamento. As fotos confirmam: nome e motivo em texto, sem matrícula e sem ranking. Isso aparece só para a professora da turma (`professora--…--computador.png`, `…--celular-1.png`, `…--Carla-Sintética--computador.png`).

**Fora da tabela de dados do docs/lgpd.md:** nada. A "atenção" é calculada na hora e não é gravada (`apps/api/src/atividade/atencao/atencao.service.ts:79`). Ela sai de correções aprovadas e entregas, que já estão mapeadas.

**Autorização por objeto:** ok.
- Na API (3.0), só lê quem é professor com vínculo `confirmado` na turma, e só as disciplinas dele ali. Turma de outro professor, de outra escola ou inexistente responde o mesmo `NAO_ENCONTRADO` (`atencao.service.ts:76-77`, `atencao-isolamento.int.test.ts`).
- Na tela, a chave da consulta leva a turma (`['desempenho','atencao',turmaId]`).
- Uma resposta que chega atrasada, de outra turma, não aparece. Isso está provado no e2e "resposta atrasada" e no teste de unidade que confere que a leitura é abortada.
- A segunda professora na mesma aba não herda nada da primeira: nem na tela, nem no cache (`e2e/professor-sino.spec.ts`).

**Logs:** limpos. Nenhum `console` ou `logger` em `api/atencao.ts`, `AlunosDaTurma.tsx`, `e2e/support/atencao-db.ts` ou `tools/vitrine/escola.ts`.

**Auditoria:** dispensada. A professora lê dado da própria turma, e a regra 20, item 10, só exige auditoria na leitura pela coordenação ou pela rede. A leitura nova também não exporta, não altera nota, não altera permissão e não aprova saída de IA.

**Envio externo:** nenhum.

**Seed/fixture:** sintético.
- Os nomes são "Ana/Bruno/Carla/Davi/Elisa Sintética(o)".
- As atividades e os enunciados são inventados ("Enunciado sintético…", "Trecho sintético do material").
- As escolas e as turmas levam sufixo aleatório.
- A habilidade vem da carga oficial da BNCC, que é pública.

**Outros pontos conferidos:**
- **Cache e navegador:** os nomes não ficam guardados depois que a aba sai (`gcTime: 0`, em `apps/web/src/areas/professor/turmas/api/atencao.ts:15`, com teste e mutação). A tela não grava nada no navegador.
- **Mensagem de erro:** o `ErrorState` ganhou a prop `mensagem` (`apps/web/src/components/states/ErrorState.tsx:494`). Ela só troca o texto do catálogo por um texto fixo, sem dado do aluno e sem stack trace.
- **Aluno transferido:** ele sai da lista. O e2e prova isso contra a API real, e o aluno que sai com o diálogo da senha provisória aberto faz a atenção ser lida de novo.
- **Pergunta de fechamento:** responde. Como nada novo é gravado, o arquivo do titular continua cobrindo correções e entregas, que são a origem dos motivos. Também não existe envio novo para registrar.

**Bloqueantes:** nenhum.

**Recomendações:**
1. O motivo `nao_enviou` traz `atividadeId` e `encerradaEm`, que esta tela não usa. Se a ficha da tarefa 10.0 também não usar, vale tirar do contrato (`packages/shared/src/atividade/atencao.ts:44`).
2. A vitrine (`tools/vitrine/escola.ts:519`) passou a importar a semente do e2e (`e2e/support/atencao-db.ts`). Uma frase no cabeçalho de `atencao-db.ts` dizendo que a semente deve continuar sintética, por servir aos dois, evitaria que alguém pusesse ali um caso "realista" para depurar.
3. O título "Precisam de atenção" e a ausência de rótulo de comportamento (`docs/lgpd.md:248`, D57) são assunto do `conformidade-reviewer`. Pela minha regra estão ok: a frase da regra e cada motivo falam só de acerto e de entrega.

## conformidade-reviewer · 1ª rodada · APROVADO · 2026-12-04 20:55:46 · `tasks/prd-atencao-na-turma/9_task.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: não há tabela `nota`. O que vale como nota é a `correcao` de um lote aprovado. Esta tarefa só a grava por um caminho novo, a semente sintética `e2e/support/atencao-db.ts:163-189`, que roda no e2e e na vitrine. Ela grava a `correcao`, a `validacao_do_lote` com `confirmada_por = professoraId` (o registro de validação da D56) e a `entrega` aprovada com `decidida_por` = professora, tudo na mesma transação. Todos com autor humano? sim

Decisão autônoma sobre aluno: ausente. "Precisam de atenção" segue uma regra fixa da D88 e não usa IA: menos da metade de acerto numa habilidade, em ao menos 2 atividades e 4 questões, ou atividade encerrada sem envio. A seção só mostra um fato à professora da turma. Não há ação automática, não há classificação de "em risco", não há aprovação nem encaminhamento. A frase da regra e a origem dos números ("Das correções aprovadas nas suas disciplinas.") aparecem na tela, como a D88 pede (`textos-da-atencao.ts:10`).

Aprovação registrada: ok. Nenhuma saída de IA nova chega ao aluno. Os números vêm só de correção de objetiva em lote aprovado, ou seja, já passaram pela aprovação humana registrada.

Supervisão do tutor: ok. A tarefa não toca no tutor.

Autonomia declarada e visível: sim. A tarefa não cria agente nem muda a autonomia de nenhum.

O que conferi nas fotos:
- **Na escola cheia** (`...--computador.png`, `...--Carla-Sintética--computador.png`, `...--celular-1.png`) aparecem Bruno com os dois motivos ("Abaixo da metade em EF07MA01: 3 de 8, em 2 atividades" e "Não enviou: Prova de frações"), Carla com um e Davi com um, em ordem de nome. Não há cor de erro, número de posição, média, nota ou conceito. Ana, que está em dia, e Elisa, a transferida, ficam fora. Quem produz isso é `AlunosDaTurma.tsx:450-466`.
- **Na escola vazia** (`vazia--...--Ninguém-precisa-de-atenção-agora--computador.png` e `vazia--...--celular.png`) aparece "Ninguém precisa de atenção agora" com a regra em cima, sem tom de alarme (`AlunosDaTurma.tsx:443`).
- **Regra 70, item 7 (supervisão não é vigilância):** os motivos são só acerto por habilidade e entrega. Não há tempo, navegação, comportamento nem inferência emocional.
- **Testes:** o de componente prova que não sai nenhuma classe `erro` ou `vermelho` (`AlunosDaTurma.test.tsx`). O e2e prova que não aparece `VOCABULARIO_DE_NOTA` nem `PALAVRAS_DE_RANKING` contra a API real.
- **Itens 8 e 9 (medir o professor, recusar a ferramenta):** fora do escopo. Nada mede professor.

Bloqueantes: nenhum

Recomendações:
- `e2e/support/atencao-db.ts:174-189`: a semente aprova o lote direto no banco e não grava a linha de `auditoria` da aprovação. As sementes que já existiam (`governanca.ts`) fazem o mesmo. Na vitrine, quem abrir a auditoria da escola cheia não vai achar essas três aprovações. Vale gravar a auditoria pela mesma porta da aprovação real, ou anotar que essa semente não serve para demonstrar a auditoria. É o mesmo aviso que `governanca.ts:323` já dá para a suspensão.
- Na foto `professora--...--computador.png` (1366 × 768, primeira dobra) só cabem o título e a regra de "Precisam de atenção". A lista fica abaixo, depois de "Acesso dos alunos" e "Pedidos de nome". Isso não fere a regra 70. Fica para o `frontend-reviewer` decidir se a ordem das seções atende o objetivo da D88 de a professora ver logo quem precisa.

## frontend-reviewer · 1ª rodada · APROVADO · 2026-12-04 20:56:17 · `tasks/prd-atencao-na-turma/9_task.md`

VEREDITO: APROVADO

Tela vista: sim (8 fotos lidas, cheia e vazia; computador e celular). Não tirei fotos extras. Carregando e erro conferi pelo código e pela leitura dos testes, que não rodei.

Estados: ok.
- **Com dado:** lista em ordem de nome, com cada motivo escrito, sem cor de erro, posição ou média.
- **Vazio:** "Ninguém precisa de atenção agora", com a frase do que vai aparecer ali, sem pedido de desculpas.
- **Carregando e erro:** são próprios da seção e não tiram "Por aluno" da tela. O erro diz o que fazer e tem "Tentar de novo". A releitura que falha mantém a lista.

Acessibilidade: a seção tem título ligado por `aria-labelledby`, lista com nome acessível e uma sublista "Motivos de <nome>" por aluno. O único controle novo é o "Tentar de novo", um `Button` com alvo de 44 px. O caso e2e de 360 px roda a checagem de violação grave. O foco depois da nova tentativa está na recomendação 3.

Chromebook fraco: há uma leitura a mais por abertura da aba, sem imagem nem animação. A API corta em 200 alunos, e a turma típica não pede virtualização. Nenhuma tela das fotos rola a 1366 × 768, só o painel da aba, como a Tech Spec prevê.

Celular: em 360 px não há rolagem horizontal nem texto cortado na seção, e os motivos quebram dentro do cartão. O e2e cobre um título comprido sem espaço, medindo a página e o painel. A barra inferior no meio de `celular-1` e da foto vazia no celular é efeito da captura de página inteira com barra fixa.

Ação oficial protegida: sim. A seção é só leitura e a tarefa não cria nem altera ação oficial.

Bloqueantes: nenhum.

Recomendações (arquivos em ``):

1. `apps/web/src/areas/professor/turmas/AlunosDaTurma.tsx:258` mostra uma linha por motivo, sem teto por aluno. Quem faltou a muitas atividades, sem estar marcado como transferido, vira um bloco de dezenas de "Não enviou" e empurra os colegas e a tabela para longe, principalmente no celular. Vale mostrar os primeiros e "e mais N", com o resto na ficha (10.0). Como o RF1 pede o motivo escrito, é decisão de produto.

2. `apps/web/src/areas/professor/turmas/AlunosDaTurma.tsx:234`, com `apps/web/src/components/states/ErrorState.tsx:32`: a `mensagem` própria substitui a do catálogo em qualquer erro. Em `RespostaForaDoContrato`, a orientação útil é atualizar a página, e "Tentar de novo" não resolve. Vale manter a mensagem do catálogo nesse caso.

3. `apps/web/src/areas/professor/turmas/AlunosDaTurma.tsx:233-234`: ao acionar "Tentar de novo", o erro sai da tela com o botão focado, e o foco fica sem destino. Vale levá-lo ao título da seção, que a 10.0 também vai usar como reserva ao fechar a ficha.

4. `apps/web/src/areas/professor/turmas/textos-da-atencao.ts:11-12`: na turma sem nenhuma correção aprovada (foto `vazia--...--Ninguém-precisa-de-atenção-agora--computador.png`), "Ninguém precisa de atenção agora" pode soar como "está tudo bem" quando ainda não há dado. Um texto para esse caso, com o próximo passo (aprovar a primeira correção), seria mais claro. Exige mudar `cenarios.md` §4.

5. Na foto `professora--professor-turmas-01a2437a-02de-76c4-9880-5336ca5c2693--computador.png` (em `.processo/vitrine/`), a primeira dobra a 1366 × 768 mostra só o título e a regra de "Precisam de atenção". Os nomes ficam abaixo de duas caixas vazias, "Sem acesso ativo" e "Nenhum pedido esperando". A posição segue a especificação, mas vale avaliar caixas vazias mais baixas ou a seção mais acima quando tiver dado.

6. `apps/web/src/areas/professor/turmas/textos-da-atencao.ts:21`: o motivo mostra só o código `EF07MA01`, como o RF1 fixa. O contrato já traz a descrição da habilidade, e a ficha (10.0) deveria mostrá-la.

7. Fora desta tarefa: no celular a casca corta o rótulo "FERRAMEN..." na barra inferior e o nome da escola no topo.

## revisor-geral · 1ª rodada · APROVADO · 2026-12-04 20:56:24 · `tasks/prd-atencao-na-turma/9_task.md`

**VEREDITO: APROVADO**

**Escopo:** respeitado. As subtarefas 9.1 a 9.6 estão feitas. O nome do aluno aparece em texto, sem o botão nem a ficha, que ficam para a 10.0. A mudança em `e2e/professor-sino.spec.ts` e a nova prop do `ErrorState` estão fora dos arquivos previstos, mas cada uma está justificada na tabela de divergências.

**Aderência à Tech Spec:** ok. As seis divergências do `9_task.md` também estão na `techspec.md`, §9 ("Fixado na 9.0"), e no `cenarios.md`, §4 ("Na lista (9.0, …)") e §4b:
- a chave `['desempenho', 'atencao', turmaId]` com `gcTime: 0`;
- a prop `mensagem` no `ErrorState`;
- o texto do vazio e a linha do corte;
- a confirmação da senha provisória que relê a atenção;
- a terceira lista e a turma de Matemática na vitrine;
- o recomeço da segunda professora dentro do caso do sino, e os e2e que simulam a casca (`mockAssistenteApi`).

A nova linha de `docs/interface.md` 10.2 acompanha a prop `mensagem`.

Nas fotos, a tela entrega o que a §9 pede:
- a frase da regra sob o título;
- um item por aluno, em ordem de nome;
- cada motivo em texto ("Abaixo da metade em EF07MA01: 3 de 8, em 2 atividades"; "Não enviou: Prova de frações");
- nenhuma cor de erro, posição ou média;
- a seção fica acima de "Por aluno";
- o transferido não aparece;
- o vazio diz "Ninguém precisa de atenção agora", com o convite.

Na escola cheia aparecem os dois motivos em Bruno, como a armadilha da F6d pedia conferir.

**Portão local:** carimbo válido ("portão local válido para o código atual (typecheck, lint, segredo, dependencias, unidade, alvo)").

**Bloqueantes:** nenhum.

**Recomendações:**
1. Em `apps/web/src/areas/professor/turmas/AlunosDaTurma.tsx:234`, o `ErrorState` da atenção chama `leitura.refetch()` sem `{ cancelRefetch: false }` e sem `tentando={leitura.isFetching}`. Os outros três `ErrorState` do mesmo arquivo (linhas 153, 169 e 204) passam os dois. Hoje o segundo clique em "Tentar de novo" cancela a releitura que já está no ar, e a professora não vê "Tentando de novo…". O melhor é seguir o padrão do arquivo.
2. Em `e2e/support/atencao-db.ts:209`, se o `update` do vínculo não acha a linha, `encerrado.rows[0]?.criado_por` chega `undefined` ao `insert`. Aí o erro que aparece é um `not null` do banco, e não a razão de verdade. Melhor checar e lançar com a mensagem certa, como o helper `id` já faz.
3. Em `e2e/support/atencao-db.ts:212`, o `as unknown as TurmaComAtencao` esconde do compilador um papel que falte em `ALUNOS`. Um objeto montado com as cinco chaves explícitas dispensa o cast.
4. Em `tools/vitrine/escola.int.test.ts:48`, o novo filtro `t.nome = $3` faz o teste deixar de provar que a professora da vitrine tem só a turma esperada. Agora que ela tem duas, vale ter uma asserção que conte as turmas dela, as duas esperadas.
5. Na foto `.processo/vitrine/vazia--professora--professor-turmas-01a2437a-03e0-729b-b1b4-95558be50d5c--celular.png`, a barra de navegação de baixo aparece no meio da página. Pode ser só efeito da captura da página inteira, mas a confirmação é do `frontend-reviewer`.

## test-engineer · 1ª rodada · APROVADO · 2026-12-04 20:57:03 · `tasks/prd-atencao-na-turma/9_task.md`

VEREDITO: APROVADO

**Cenários exigidos**
- **Caminho feliz:** quem precisa de atenção aparece na ordem da API, cada motivo em texto, com a regra escrita e sem cor de erro.
- **Bordas do domínio:**
  - aluno transferido depois das listas;
  - aluno que não enviou uma atividade encerrada;
  - aluno com os dois motivos;
  - lista cortada no teto de 200 (`truncada`);
  - aluno que sai da turma com a confirmação da senha provisória aberta;
  - aprovação de lote, que muda quem aparece;
  - resposta atrasada da turma anterior;
  - releitura que falha com a lista já na tela.
- **Estados:** carregando, vazio, erro com "Tentar de novo", com dado.
- **Permissão e isolamento:**
  - turma de outra escola, de outro professor ou com vínculo pendente: a aba nem é montada;
  - a segunda professora na mesma aba não herda nada da primeira;
  - o isolamento da rota `/atencao` foi feito na API, em tarefa anterior (`apps/api/src/atividade/atencao/atencao-isolamento.int.test.ts`).
- **Tela:** 360 × 800 sem rolagem de lado, 1366 × 768 com a página parada, sem violação grave de acessibilidade.
- **Vitrine:** semente coerente, com o endereço no resumo.

**Cobertos**
Todas as linhas da tabela "Testes que provam a regra" têm teste citado pelo nome e existente, inclusive os itens juntados por ponto e vírgula:
- **Textos:** `textos-da-atencao.test.ts`, com 3 casos.
- **Componente:** `AlunosDaTurma.test.tsx`, com 10 casos novos e o teste das rotas lidas atualizado.
- **Erro com mensagem própria:** `estados.test.tsx`, 1 caso novo.
- **e2e:** `e2e/professor-turma-alunos.spec.ts`, 3 casos novos; o recomeço da segunda professora entrou no caso que já existia em `e2e/professor-sino.spec.ts`.
- **Vitrine:** `tools/vitrine/escola.int.test.ts` e `tools/vitrine/escola.test.ts`.

Rodei `npx vitest run --project unidade` sobre `apps/web/src/areas/professor/turmas/`, `estados.test.tsx` e `tools/vitrine/escola.test.ts`: 20 arquivos, 327 testes, todos verdes.

Conferi a seção "Mutações" contra o `git diff`. Cada cláusula nova de `atencao.ts`, `AlunosDaTurma.tsx`, `textos-da-atencao.ts`, `ErrorState.tsx` e `tools/vitrine/escola.ts` tem bloco, e o vermelho de cada um vem pelo motivo certo:
- trocar a ordem pela de nome derruba o "com dado", porque a fixture manda Caio antes de Ana de propósito;
- tirar a turma da chave derruba o "cada turma lê a sua";
- tirar `gcTime: 0` deixa os nomes no cache, e o teste confere com `findAll`;
- tirar o `signal` derruba o teste do aborto, que espia o `fetch`;
- a aprovação do lote é provada chamando a função real `recarregarDepoisDoLote`, sem simular a invalidação.

A exceção declarada (`leitura.data !== undefined`) é coberta pelos dois blocos vizinhos.

Não há `.skip` nem teste comentado. O `vi.stubGlobal` do teste do aborto é desfeito no `afterEach` do `setupScreen`. Nenhum mock de código nosso esconde a regra: no e2e, a atenção vem sempre da API real com semente no banco, e o `mockAssistenteApi` não atende `/atencao`. A tarefa não chama IA. A tela só lê, então não há operação dupla que peça teste de concorrência.

A foto da vitrine (`.processo/vitrine/professora--professor-turmas-01a2437a-02de-76c4-9880-5336ca5c2693--Carla-Sintética--computador.png`) mostra Bruno com os dois motivos, Carla e Davi, e não mostra Ana nem Elisa. A armadilha da F6d, o lote de 1 aluno, não se repetiu.

**Bloqueantes:** nenhum.

**Recomendações**
1. **Cache no caso "resposta atrasada"** (`e2e/professor-turma-alunos.spec.ts:327`): o `expect.poll(...).not.toContain(marca)` passa já na primeira leitura, logo depois de `abrir()`, antes de a resposta segurada terminar ou cair. Por isso o "nem fica no cache" não prova nada além do instante da leitura. A proteção vem da unidade (gcTime, aborto e chave por turma, cada um com mutação provada), então não bloqueia. Para provar no e2e, esperar o pedido segurado terminar ou falhar (`page.waitForEvent('requestfinished' | 'requestfailed')`, filtrando `/atencao`) antes de ler o cache. O caso da linha 215 tem o mesmo padrão.
2. **Turma alheia** (`e2e/professor-turma-alunos.spec.ts:362-383`): o caso pode também afirmar que nenhum pedido a `/atencao` saiu e que não há chave com `atencao` no cache. Hoje isso só vale porque a aba não é montada.
3. **Dois alunos com o mesmo nome na atenção** (`AlunosDaTurma.test.tsx`): falta um caso no componente com dois itens de mesmo `nome` e `alunoId` diferentes, mostrando os dois. Ele protege a `key={aluno.alunoId}` de virar `key={aluno.nome}`, e o caso de borda é do domínio.
4. **Filtro novo em `tools/vitrine/escola.int.test.ts:48`:** o `t.nome = $3` fez o teste antigo deixar de provar que a professora tinha só aquela turma. Faz sentido, porque agora ela tem duas, mas vale dizer no nome do caso que ele afirma o vínculo na turma de Química, não a exclusividade.

## test-engineer · 2ª rodada · APROVADO · 2026-12-05 01:02:44 · `tasks/prd-atencao-na-turma/9_task.md`

VEREDITO: APROVADO

Cenários exigidos (rodada nova, só o diff desde a 1ª rodada, 310e62a9..41e59e68):
- dois alunos com o mesmo nome em "Precisam de atenção": os dois aparecem, cada um com o seu motivo, e a chave é o id do aluno, não o nome
- resposta atrasada da lista e da atenção da primeira turma: a leitura do cache só acontece depois que o pedido segurado termina ou falha
- turma de outra pessoa: nenhum pedido a `/atencao` sai e o cache não guarda consulta da atenção dessa turma
- controle positivo: na turma da professora, o vigia vê o pedido de atenção e o cache tem uma consulta dela
- semente da vitrine: a professora tem exatamente duas turmas, e o vínculo de Matemática é procurado só na escola da vitrine
- semente da atenção: se não achar o vínculo do transferido para encerrar, ela falha alto

Cobertos:
- `AlunosDaTurma.test.tsx` › "dois alunos com o mesmo nome na atenção…". Rodei isolado e passou. O bloco de mutação novo (`key={aluno.nome}`, com falha esperada em `'same key'`) está declarado, e a seção "Mutações" foi de 30 para 31 blocos. É a única linha de produção tocada no diff, então não há cláusula nova sem bloco.
- `e2e/professor-turma-alunos.spec.ts`:
  - `fimDoPedido` (linhas 223/227 e 343/347) é armado depois de o pedido sair e antes de ele ser solto. Isso fecha a corrida em que a leitura do cache podia acontecer antes de a resposta chegar ou cair. O prazo se prova pelo evento do pedido, não por folga da máquina.
  - O caso das três turmas alheias ganhou as asserções sobre `/atencao` nas linhas 397–398. O controle positivo (linhas 295–296) mostra que o vigia e o filtro do cache enxergam a atenção quando ela existe. Sem ele, as asserções vazias passariam mesmo com o vigia quebrado.
- `tools/vitrine/escola.int.test.ts`:
  - linhas 55–64: a contagem das turmas da professora, que fecha a recomendação da 1ª rodada sobre o nome do caso
  - linhas 186–187: o filtro `u.escola_id` na consulta da disciplina
- `e2e/support/atencao-db.ts`: o `throw` quando o vínculo do transferido não aparece, e o retorno tipado por papel no lugar do `as unknown as`.

Bloqueantes: nenhum. Não há `.skip`, teste comentado, mock que esconda a regra nem chamada a provedor de IA.

Recomendações:
- `apps/web/src/areas/professor/turmas/AlunosDaTurma.test.tsx:793,802`: o `vi.spyOn(console, 'error')` só é desfeito no fim do caso. Se uma asserção anterior falhar, o espião fica ativo nos casos seguintes. Melhor usar `vi.restoreAllMocks()` num `afterEach`, ou `try/finally`.
- Ainda no mesmo caso: a prova da chave depende do texto do aviso do React (`'same key'`). Se uma versão nova do React mudar a frase, o caso passa sem provar nada. Uma asserção que dependa do comportamento, como reordenar os dois na releitura e conferir que cada motivo segue o seu aluno, não dependeria do texto.
- `e2e/professor-turma-alunos.spec.ts:110`: no `Promise.race` dos dois `waitForEvent`, o evento que não acontece continua esperando até o fim do caso. O padrão já existe em `e2e/professor-prova.spec.ts:229`, então fica só o registro.
- `e2e/support/atencao-db.ts:192`: o comentário já diz que a semente aprova sem a linha de `auditoria`. Fica a recomendação de nenhum teste de auditoria passar a usar essa semente.

Arquivos auditados:
- apps/web/src/areas/professor/turmas/AlunosDaTurma.test.tsx
- e2e/professor-turma-alunos.spec.ts
- e2e/support/atencao-db.ts
- tools/vitrine/escola.int.test.ts
- tasks/prd-atencao-na-turma/9_task.md

## revisor-geral · 2ª rodada · APROVADO · 2026-12-05 01:02:46 · `tasks/prd-atencao-na-turma/9_task.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok
Portão local: carimbo válido ("portão local válido para o código atual (typecheck, lint, segredo, dependencias, unidade, alvo)")
Bloqueantes: nenhum

O que conferi nesta rodada:
- **O que mudou:** o diff desde a rodada aprovada mexe em testes, no e2e, na semente, no `TODO.md` e no documento da tarefa. O código de produção não mudou. A árvore atual bate com o snapshot `41e59e68`.
- **Chave da lista:** o novo caso de nome repetido em `AlunosDaTurma.test.tsx:792` vale contra o código. A lista usa `key={aluno.alunoId}` em `AlunosDaTurma.tsx:255`, e o bloco de mutação novo registrado no `9_task.md` cobre essa chave.
- **e2e:** o `fimDoPedido` é chamado antes de o pedido sair do ar, o que resolve a corrida em que a leitura do cache passava antes de a resposta chegar ou cair. O caso positivo prova que o vigia `daAtencao` enxerga o pedido; com isso, o "vazio" do caso da turma alheia (linhas 397–398) passa a provar alguma coisa.
- **Semente (`e2e/support/atencao-db.ts`):** o `POR_PAPEL` com `satisfies` tira o `as unknown as` e amarra os papéis ao tipo. A falha explícita quando o vínculo do transferido não é achado substitui o `criado_por` que podia chegar `undefined`. A ordem de `Object.values` é a mesma da matrícula, então o índice do transferido continua certo.
- **Recomendações adiadas:** as que foram para a 10.0 tocam o arquivo e o comportamento dela. As que foram para o `TODO.md` têm dono e motivo. Nenhuma divergência ficou só no `N_task.md`.
- **Fotos:**
  - **Escola cheia:** "Precisam de atenção" mostra Bruno, Carla e Davi em ordem de nome, com o motivo escrito. Ana, que está em dia, e Elisa, a transferida, ficam fora. Não aparece nota, ranking nem rótulo de comportamento.
  - **Escola vazia:** mostra "Ninguém precisa de atenção agora" com o próximo passo.
  - **Clique em "Carla Sintética":** não abre nada. Está certo para esta tarefa, porque o nome como botão e a ficha ficam para a 10.0.

Recomendações:
- `e2e/professor-turma-alunos.spec.ts:295`: `expect(lista.daAtencao).toEqual([turma.turmaId])` exige exatamente um pedido. Uma releitura legítima, ao voltar o foco à janela ou ao remontar, faria o caso falhar sem defeito. Para o papel de controle, `toContain(turma.turmaId)` basta.
- `e2e/support/atencao-db.ts`: o comentário que diz que a aprovação vai direto ao banco, sem auditoria, está bom. Vale repetir esse aviso no cabeçalho da semente, para quem a usar na vitrine e não ler o miolo.
